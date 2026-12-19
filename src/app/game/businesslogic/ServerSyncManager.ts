import { commandManager, gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { isCurrentData } from 'src/app/game/model/DataVersion';
import { Game, GameModel } from 'src/app/game/model/Game';
import { effectiveRevision } from 'src/app/game/model/LogEntry';
import { Permissions } from 'src/app/game/model/Permissions';
import { localSettings, Settings } from 'src/app/game/model/Settings';

const sharedLocalSettings = ['editionDataUrls', 'excludeEditionDataUrls'];

export class ServerSyncManager {
  game: Game;
  ws: WebSocket | undefined;
  serverError: string = '';
  permissionBackup: Permissions | undefined;
  connectionTries: number = 0;
  serverVersion: string = '';
  automaticTheme: boolean = true;
  gameReceived: boolean = false;
  private pendingMigration: Promise<void> | undefined;
  private wsCodes = new WeakMap<WebSocket, string>();
  private rejectedCode: string | undefined;

  constructor(game: Game) {
    this.game = game;
  }

  initServer() {
    if (settingsManager.settings.serverUrl && settingsManager.settings.serverPort && settingsManager.settings.serverCode) {
      if (settingsManager.settings.serverAutoconnect) {
        this.connect();
      } else {
        gameManager.stateManager.updateBlocked = true;
        gameManager.stateManager.permissions = new Permissions();
        gameManager.stateManager.updatePermissions();
      }
    }
  }

  buildWsUrl(protocol: string, serverUrl: string, port: number | string) {
    const urls = serverUrl.split('/');
    const url = urls[0];
    let path: string = '';
    if (urls.length > 1) {
      path = '/' + urls.splice(1, urls.length + 1).join('/');
    }
    path = protocol + url + ':' + (port + '') + path;
    return path;
  }

  connect() {
    if (
      !gameManager.stateManager.missingEditions.length &&
      settingsManager.settings.serverUrl &&
      settingsManager.settings.serverPort &&
      settingsManager.settings.serverCode
    ) {
      this.disconnect();
      this.connectionTries++;
      this.automaticTheme = true;
      const protocol = settingsManager.settings.serverWss ? 'wss://' : 'ws://';
      const url = this.buildWsUrl(protocol, settingsManager.settings.serverUrl, settingsManager.settings.serverPort);
      if (settingsManager.settings.logServerMessages) console.debug('WS preparing ' + url);
      this.setSocket(new WebSocket(url), settingsManager.settings.serverCode);
    }
  }

  setSocket(ws: WebSocket, code: string) {
    this.wsCodes.set(ws, code);
    this.ws = ws;
    ws.onmessage = (ev) => this.onMessage(ev);
    ws.onopen = (ev) => this.onOpen(ev);
    // a replaced socket closes late, after the new one may be connected already
    ws.onclose = (ev) => ws === this.ws && this.onClose(ev);
    ws.onerror = (ev) => ws === this.ws && this.onError(ev);
  }

  disconnect() {
    gameManager.stateManager.permissions = undefined;
    gameManager.stateManager.updatePermissions();
    if (this.ws && this.ws.readyState !== WebSocket.CLOSED) {
      if (settingsManager.settings.logServerMessages) console.debug(`WS closing`);
      this.ws.close();
    }
  }

  onMessage(ev: any): any {
    let message: any;
    try {
      message = JSON.parse(ev.data);
    } catch (e) {
      this.onMessageError(ev, e);
      return;
    }

    // games of older clients get migrated first, following messages have to wait to keep the order
    if (this.pendingMigration || this.needsMigration(message)) {
      const pending = (this.pendingMigration || Promise.resolve())
        .then(() => (this.needsMigration(message) ? this.migrateMessage(message) : undefined))
        .then(() => this.handleMessage(message, ev));
      this.pendingMigration = pending;
      pending.finally(() => {
        if (this.pendingMigration === pending) {
          this.pendingMigration = undefined;
        }
      });
      return;
    }

    this.handleMessage(message, ev);
  }

  needsMigration(message: any): boolean {
    return ['game', 'game-undo', 'game-redo'].includes(message?.type) && !!message.payload && !isCurrentData(message.payload);
  }

  async migrateMessage(message: any) {
    try {
      const [{ migrateGame }, { MigrationContext }] = await Promise.all([
        import('src/app/game/migration/Migration'),
        import('src/app/game/migration/MigrationContext')
      ]);
      const ctx = new MigrationContext(gameManager.editionManager.editionData, { events: settingsManager.settings.events });
      message.payload = migrateGame(message.payload, ctx);
      message.migrated = true;
      if (ctx.changes.length) {
        console.info('Migrated game from server', ctx.changes);
      }
    } catch (error) {
      console.error('Migration of game from server failed', error);
    }
  }

  handleMessage(message: any, ev: any) {
    try {
      gameManager.stateManager.updateBlocked = false;

      if (message.serverVersion) {
        this.serverVersion = message.serverVersion;
      }

      if (settingsManager.settings.logServerMessages) console.debug('WS received ' + message.type, ev);
      switch (message.type) {
        case 'game':
          this.lockingUndo(() => this.onGameMessage(message));
          break;
        case 'game-undo':
          this.lockingUndo(() => this.onGameHistoryMessage(message, true));
          break;
        case 'game-redo':
          this.lockingUndo(() => this.onGameHistoryMessage(message, false));
          break;
        case 'game-patch-ack':
          if (!gameManager.patchSyncManager.acknowledged(message.seq, message.revision)) {
            this.send('request-game');
          }
          this.serverError = '';
          break;
        case 'game-update':
          const gameUpdate: GameModel = message.payload as GameModel;
          if (this.game.revision === gameUpdate.revision) {
            this.syncStart();
            this.game.playSeconds = gameUpdate.playSeconds;
            this.game.server = gameUpdate.server;
            gameManager.stateManager.saveLocal();
            gameManager.triggerUiChange(true);
            this.syncEnd();
            this.serverError = '';
          }
          break;
        case 'requestUpdate':
          gameManager.stateManager.after(1, false, 0, 'game-update');
          this.serverError = '';
          break;
        case 'settings':
          this.onSettingsMessage(message);
          break;
        case 'permissions':
          gameManager.stateManager.permissions = (message.payload as Permissions) || undefined;
          this.permissionBackup =
            (gameManager.stateManager.permissions && JSON.parse(JSON.stringify(gameManager.stateManager.permissions))) || undefined;
          gameManager.stateManager.updatePermissions();
          this.serverError = '';
          break;
        case 'ping':
          console.debug('Received ping answer...');
          break;
        case 'remoteCommand':
          if (message.payload && (this.game.server || message.payload.force)) {
            console.debug('remoteCommand:', message.payload);
            commandManager.execute(message.payload.id, true, ...(message.payload.parameters || []));
          }
          break;
        case 'error':
          this.onErrorMessage(message, ev);
          break;
        default:
          gameManager.triggerUiChange(false);
      }
    } catch (e) {
      this.onMessageError(ev, e);
    }
  }

  onMessageError(ev: any, e: unknown) {
    gameManager.stateManager.logError(ev.data);
    this.serverError = ev.data;
    console.error('[GHS] ' + ev.data, e);
    window.document.body.classList.remove('working', 'server-sync');
  }

  // show the sync state while a message is applied
  private syncStart(working: boolean = true) {
    window.document.body.classList.add(...(working ? ['working', 'server-sync'] : ['server-sync']));
  }

  private syncEnd(working: boolean = true) {
    setTimeout(() => {
      window.document.body.classList.remove(...(working ? ['working', 'server-sync'] : ['server-sync']));
    }, 1);
  }

  private lockingUndo(handle: () => void) {
    const stateManager = gameManager.stateManager;
    const top = () => [stateManager.undos.length, stateManager.redos.length, stateManager.undos.at(-1), stateManager.redos.at(-1)];
    const before = top();
    handle();
    if (top().some((value, index) => value !== before[index])) {
      stateManager.lockUndo();
    }
  }

  onGameMessage(message: any) {
    this.gameReceived = true;
    this.rejectedCode = undefined;
    this.syncStart();
    const patchSync = gameManager.patchSyncManager;
    patchSync.start(message);
    const rejected = message.rejected && message.seq !== undefined ? patchSync.rejected(message.seq) : undefined;
    const gameModel: GameModel = patchSync.received(message.payload as GameModel, !!message.migrated);

    if (this.automaticTheme && !!gameModel.edition) {
      this.automaticTheme = false;
      settingsManager.automaticTheme(gameModel.edition, this.game.edition);
    }

    // a rejection answers an own change, so the own revision may be ahead
    if (!message.rejected && this.game.revision > gameModel.revision) {
      gameManager.stateManager.before();
      storageManager.addBackup(this.game.toModel());
      console.warn('An older revision was loaded from server, created a backup of previous state.');
      gameManager.stateManager.saveLocal();
      gameManager.stateManager.before('serverSyncEmpty');
    }
    const undoinfo = message.undoinfo;
    if (undoinfo) {
      if (undoinfo.length > 0 && undoinfo[0] === 'serverSync') {
        gameManager.stateManager.before('serverSync', ...undoinfo.slice(1));
      } else if (effectiveRevision(this.game) < effectiveRevision(gameModel)) {
        gameManager.stateManager.before('serverSync', ...undoinfo);
      }
    }

    this.game.fromModel(gameModel, true);
    patchSync.applied();

    let rebased = false;
    if (rejected && message.reason !== 'permission') {
      const rebase = patchSync.rebase(rejected);
      if (rebase) {
        this.game.fromModel(rebase.model, true);
        patchSync.applied();
        if (rebase.message) {
          this.send(rebase.message.type, rebase.message);
        }
        rebased = true;
      }
    }

    gameManager.stateManager.saveLocal();
    gameManager.triggerUiChange(true);
    this.syncEnd();
    if (message.rejected && !rebased) {
      console.warn('[GHS] Last change was rejected by server, applied current server state.');
    }
    this.serverError = message.rejected && !rebased ? 'server.rejected' : '';
  }

  // undo (or redo) of another client, the own undo and redo stacks follow it
  onGameHistoryMessage(message: any, undo: boolean) {
    this.gameReceived = true;
    this.syncStart();
    const gameModel: GameModel = gameManager.patchSyncManager.received(message.payload as GameModel, !!message.migrated);
    gameManager.historyManager.addServerLog(undo ? 'undo' : 'redo', gameModel, message);

    const stateManager = gameManager.stateManager;
    const from = undo ? stateManager.undos : stateManager.redos;
    const to = undo ? stateManager.redos : stateManager.undos;
    const direction = undo ? -1 : 1;

    if (message.revision !== undefined) {
      const revision = message.revision || 0;
      // snapshots between the current game and the revision move to the other stack
      const passed = (model: GameModel) => (effectiveRevision(model) - revision) * direction < 0;
      let count = 0;
      let next = from.pop();
      while (next && passed(next)) {
        to.push(next);
        count++;
        next = from.pop();
      }
      // the snapshot of the revision gets replaced by the received game, a snapshot beyond it stays
      if (next && effectiveRevision(next) !== revision) {
        from.push(next);
      }
      to.splice(to.length - count, 0, this.game.toModel());
    } else {
      to.push(this.game.toModel());
      const next = from[from.length - 1];
      if (next && effectiveRevision(next) === effectiveRevision(this.game) + direction) {
        from.pop();
      }
    }

    this.game.fromModel(gameModel, true);
    gameManager.patchSyncManager.applied();
    stateManager.saveLocal();
    stateManager.saveStorage();
    gameManager.triggerUiChange(true);
    this.syncEnd();
    this.serverError = '';
  }

  onSettingsMessage(message: any) {
    this.syncStart(false);
    if (settingsManager.settings.serverSettings) {
      // no settings on server, store own settings first
      if (!message.payload) {
        this.sendSettings();
      } else {
        const settings: Settings = message.payload as Settings;
        gameManager.editionManager.setPendingEditionDataUrls(settings.editionDataUrls);
        // keep local
        localSettings.forEach((setting) => {
          settings[setting] = settingsManager.settings[setting];
        });

        settings.serverCode = settingsManager.settings.serverCode;

        settingsManager.setSettings(Object.assign(new Settings(), settings));
        storageManager.write('settings', 'default', settingsManager.settings);
      }
    }
    this.syncEnd(false);
    this.serverError = '';
  }

  onErrorMessage(message: any, ev: any) {
    console.warn('[GHS] Error: ', message);
    const text: string = message.message || '';
    // own patches without answer may or may not be applied, the server game tells
    const resync = gameManager.patchSyncManager.pendingCount() > 0;
    if (resync) {
      gameManager.patchSyncManager.resync();
    }
    if (resync || text.startsWith('invalid revision') || (text.startsWith('Permission(s) missing') && this.gameReceived)) {
      this.send('request-game');
    } else if (text.startsWith('Permission(s) missing')) {
      if (gameManager.stateManager.lastAction === 'redo' || gameManager.stateManager.lastAction === 'update') {
        gameManager.stateManager.undo(false);
      } else if (gameManager.stateManager.lastAction === 'undo') {
        gameManager.stateManager.redo(false);
      }
    }
    if (text.startsWith('Invalid game code')) {
      this.rejectedCode = (ev.target && this.wsCodes.get(ev.target)) || settingsManager.settings.serverCode;
      console.warn('Disconnect...');
      ev.target?.close();
    }
    this.serverError = JSON.stringify(message);
    window.document.body.classList.remove('working', 'server-sync');
  }

  onOpen(ev: Event) {
    if (settingsManager.settings.logServerMessages) console.debug('WS opened', ev);
    const ws = ev.target as WebSocket;
    if (this.connected(ws)) {
      this.connectionTries = 0;
      gameManager.stateManager.updateBlocked = false;
      gameManager.stateManager.permissions = this.permissionBackup;
      gameManager.patchSyncManager.connecting();
      this.send('request-game', { payload: this.game.toModel() }, ws);
      if (settingsManager.settings.serverSettings) {
        this.send('request-settings', {}, ws);
      }
      gameManager.stateManager.updatePermissions();
      gameManager.triggerUiChange(false);
    }
  }

  onClose(ev: Event) {
    if (settingsManager.settings.logServerMessages) console.debug('WS closed', ev);
    this.onDisconnect();
  }

  onError(ev: Event) {
    if (settingsManager.settings.logServerMessages) console.debug('WS error', ev);
    this.onDisconnect();
  }

  private onDisconnect() {
    this.game.server = false;
    gameManager.patchSyncManager.disconnected();
    gameManager.stateManager.updateBlocked = true;
    this.serverVersion = '';
    gameManager.stateManager.permissions = new Permissions();
    gameManager.stateManager.updatePermissions();
    gameManager.triggerUiChange(false);
  }

  connected(ws: WebSocket | undefined = this.ws): ws is WebSocket {
    return !!ws && ws.readyState === WebSocket.OPEN && !!this.wsCodes.get(ws);
  }

  connectedCode(): string | undefined {
    const ws = this.ws;
    return this.connected(ws) ? this.wsCodes.get(ws) : undefined;
  }

  // sends a message for the game code the socket joined with, false if not connected
  send(type: string, data: Record<string, unknown> = {}, ws: WebSocket | undefined = this.ws): boolean {
    if (!this.connected(ws)) {
      return false;
    }
    if (settingsManager.settings.logServerMessages) console.debug('WS sending ' + type);
    ws.send(JSON.stringify({ code: this.wsCodes.get(ws), type: type, ...data }));
    return true;
  }

  requestSettings() {
    if (settingsManager.settings.serverSettings) {
      this.send('request-settings');
    }
  }

  // restricted game codes need the settings permission to change the shared settings
  canSendSettings(): boolean {
    const permissions = gameManager.stateManager.permissions;
    return settingsManager.settings.serverSettings && (!permissions || permissions.settings);
  }

  sendSettings() {
    if (this.canSendSettings()) {
      const payload: Settings = { ...settingsManager.settings };
      localSettings
        .filter((setting) => !sharedLocalSettings.includes(setting))
        .forEach((setting) => {
          delete payload[setting];
        });
      this.send('settings', { payload });
    }
  }

  sendPermissions(code: string, permissions: Permissions | undefined) {
    this.send('permissions', { payload: { permissions: permissions, code: code } });
  }

  sendPing() {
    if (settingsManager.settings.serverUrl && settingsManager.settings.serverPort && settingsManager.settings.serverCode) {
      if (!this.send('ping') && this.reconnectAllowed()) {
        this.connect();
      }
    }
  }

  autoConnect() {
    if (settingsManager.settings.serverAutoconnect && this.wsState() !== WebSocket.OPEN && this.reconnectAllowed()) {
      this.connect();
    }
  }

  private reconnectAllowed(): boolean {
    return !this.rejectedCode || this.rejectedCode !== settingsManager.settings.serverCode;
  }

  wsState(): number {
    if (settingsManager.settings.serverUrl && settingsManager.settings.serverPort && settingsManager.settings.serverCode) {
      return (this.ws && this.ws.readyState) || -1;
    } else {
      return -99;
    }
  }
}
