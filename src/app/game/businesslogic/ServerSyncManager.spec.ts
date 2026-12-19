import { commandManager, gameManager, labelManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { createTestCharacter, resetTestGame } from 'src/app/game/commands/commandsTestHelpers';
import { DATA_VERSION } from 'src/app/game/model/DataVersion';
import { Game, GameModel } from 'src/app/game/model/Game';
import { Permissions } from 'src/app/game/model/Permissions';

function legacyGameModel(): any {
  const model: any = JSON.parse(JSON.stringify(new Game().toModel()));
  delete model.version;
  model.revision = 5;
  model.lootDeckEnhancements = [{ type: 'metal', cardId: 1408, value4P: 1, value3P: 2, value2P: 2 }];
  return model;
}

function messageEvent(message: any): any {
  return { data: JSON.stringify(message) };
}

describe('ServerSyncManager', () => {
  const serverSyncManager = gameManager.serverSyncManager;
  let fromModel: any;

  beforeEach(() => {
    vi.spyOn(storageManager, 'writeGameModel').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'addBackup').mockImplementation(() => undefined as any);
    vi.spyOn(gameManager, 'triggerUiChange').mockImplementation(() => undefined);
    fromModel = vi.spyOn(gameManager.game, 'fromModel').mockImplementation(() => undefined);
    gameManager.game.revision = 0;
    gameManager.game.revisionOffset = 0;
    gameManager.stateManager.undos = [];
    gameManager.stateManager.redos = [];
    gameManager.stateManager.permissions = undefined;
    gameManager.stateManager.undoLockEnd = 0;
    serverSyncManager.automaticTheme = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    gameManager.stateManager.permissions = undefined;
    gameManager.stateManager.undoLockEnd = 0;
    document.body.className = '';
  });

  it('migrates games of older clients before loading them', async () => {
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: legacyGameModel() }));

    await vi.waitFor(() => expect(fromModel).toHaveBeenCalled());
    const model: GameModel = fromModel.mock.calls[0][0];
    expect(model.version).toBe(DATA_VERSION);
    expect(model.lootDeckEnhancements[0].cardId).toBe(1409);
    expect(fromModel.mock.calls[0][1]).toBe(true);
  });

  it('keeps the message order while migrating', async () => {
    const order: string[] = [];
    fromModel.mockImplementation(() => order.push('game'));
    const permissions = new Permissions();
    vi.spyOn(gameManager.stateManager, 'updatePermissions').mockImplementation(() => {
      if (gameManager.stateManager.permissions) {
        order.push('permissions');
      }
    });

    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: legacyGameModel() }));
    serverSyncManager.onMessage(messageEvent({ type: 'permissions', payload: permissions }));
    expect(order).toEqual([]);

    await vi.waitFor(() => expect(order).toEqual(['game', 'permissions']));
    // queued messages which are no games are not migrated
    expect(gameManager.stateManager.permissions).toEqual(permissions);
  });

  it('loads current games without migration', () => {
    const model = JSON.parse(JSON.stringify(new Game().toModel()));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: model }));
    expect(fromModel).toHaveBeenCalledWith(model, true);
  });

  describe('undo and redo of other clients', () => {
    function snapshot(revision: number): GameModel {
      const model = new Game().toModel();
      model.revision = revision;
      model.revisionOffset = 0;
      return model;
    }

    function revisions(models: GameModel[]): number[] {
      return models.map((model) => model.revision);
    }

    beforeEach(() => {
      vi.spyOn(gameManager.historyManager, 'addServerLog').mockImplementation(() => undefined);
      vi.spyOn(gameManager.stateManager, 'saveStorage').mockResolvedValue(undefined);
      vi.spyOn(gameManager.game, 'toModel').mockImplementation(() => snapshot(gameManager.game.revision));
      gameManager.game.revision = 4;
    });

    it('moves the undone snapshots onto the redo stack', () => {
      gameManager.stateManager.undos = [snapshot(1), snapshot(2), snapshot(3)];
      serverSyncManager.onMessage(messageEvent({ type: 'game-undo', payload: snapshot(2), revision: 2 }));
      expect(revisions(gameManager.stateManager.undos)).toEqual([1]);
      expect(revisions(gameManager.stateManager.redos)).toEqual([4, 3]);
    });

    it('moves the redone snapshots onto the undo stack', () => {
      gameManager.game.revision = 1;
      gameManager.stateManager.redos = [snapshot(4), snapshot(3), snapshot(2)];
      serverSyncManager.onMessage(messageEvent({ type: 'game-redo', payload: snapshot(3), revision: 3 }));
      expect(revisions(gameManager.stateManager.redos)).toEqual([4]);
      expect(revisions(gameManager.stateManager.undos)).toEqual([1, 2]);
    });

    it('locks undo and redo when another client changes what they do', () => {
      gameManager.stateManager.undos = [snapshot(1), snapshot(2), snapshot(3)];
      serverSyncManager.onMessage(messageEvent({ type: 'game-undo', payload: snapshot(2), revision: 2 }));
      expect(gameManager.stateManager.undoLocked()).toBe(true);
    });

    it('locks undo and redo for a change of another client', () => {
      serverSyncManager.onMessage(messageEvent({ type: 'game', payload: snapshot(5), undoinfo: ['changeHP', '-2'] }));
      expect(gameManager.stateManager.undos.length).toBe(1);
      expect(gameManager.stateManager.undoLocked()).toBe(true);
    });

    it('does not lock for a game that leaves undo and redo as they are', () => {
      serverSyncManager.onMessage(messageEvent({ type: 'game', payload: snapshot(4) }));
      expect(gameManager.stateManager.undoLocked()).toBe(false);
    });

    it('keeps snapshots beyond the revision', () => {
      gameManager.stateManager.undos = [snapshot(1)];
      serverSyncManager.onMessage(messageEvent({ type: 'game-undo', payload: snapshot(2), revision: 2 }));
      expect(revisions(gameManager.stateManager.undos)).toEqual([1]);
      expect(revisions(gameManager.stateManager.redos)).toEqual([4]);
    });
  });

  describe('send', () => {
    class FakeWebSocket {
      static instances: FakeWebSocket[] = [];
      readyState: number = WebSocket.CONNECTING;
      sent: { code: string; type: string; [key: string]: unknown }[] = [];
      onopen: ((ev: unknown) => void) | undefined;
      onmessage: ((ev: unknown) => void) | undefined;
      onclose: ((ev: unknown) => void) | undefined;
      onerror: ((ev: unknown) => void) | undefined;

      constructor(public url: string) {
        FakeWebSocket.instances.push(this);
      }

      send(data: string) {
        this.sent.push(JSON.parse(data));
      }

      close() {
        this.readyState = WebSocket.CLOSED;
      }

      open() {
        this.readyState = WebSocket.OPEN;
        this.onopen?.({ target: this });
      }
    }

    let server: { url: string | undefined; port: number | undefined; code: string | undefined; settings: boolean };

    beforeEach(() => {
      server = {
        url: settingsManager.settings.serverUrl,
        port: settingsManager.settings.serverPort,
        code: settingsManager.settings.serverCode,
        settings: settingsManager.settings.serverSettings
      };
      FakeWebSocket.instances = [];
      serverSyncManager.ws = undefined;
      vi.stubGlobal('WebSocket', Object.assign(FakeWebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 }));
      vi.spyOn(gameManager.stateManager, 'saveStorage').mockResolvedValue(undefined);
      resetTestGame();
      gameManager.game.figures.push(createTestCharacter(1));
      settingsManager.settings.serverUrl = 'localhost';
      settingsManager.settings.serverPort = 8080;
      settingsManager.settings.serverSettings = false;
    });

    afterEach(() => {
      serverSyncManager.disconnect();
      serverSyncManager.ws = undefined;
      vi.unstubAllGlobals();
      settingsManager.settings.serverUrl = server.url;
      settingsManager.settings.serverPort = server.port;
      settingsManager.settings.serverCode = server.code;
      settingsManager.settings.serverSettings = server.settings;
      resetTestGame();
    });

    it('sends the message for the game code of the connection only when connected', () => {
      expect(serverSyncManager.send('ping')).toBe(false);

      settingsManager.settings.serverCode = 'code';
      serverSyncManager.connect();
      const ws = FakeWebSocket.instances[0];
      expect(serverSyncManager.send('ping')).toBe(false);

      ws.open();
      ws.sent = [];
      expect(serverSyncManager.send('ping', { payload: 1 })).toBe(true);
      expect(ws.sent).toEqual([{ code: 'code', type: 'ping', payload: 1 }]);
    });

    it('sends settings of restricted codes only with the settings permission', () => {
      settingsManager.settings.serverCode = 'code';
      settingsManager.settings.serverSettings = true;
      serverSyncManager.connect();
      const ws = FakeWebSocket.instances[0];
      ws.open();
      ws.sent = [];
      gameManager.stateManager.permissions = undefined;
      expect(serverSyncManager.canSendSettings()).toBe(true);

      gameManager.stateManager.permissions = new Permissions();
      expect(serverSyncManager.canSendSettings()).toBe(false);
      serverSyncManager.sendSettings();
      expect(ws.sent).toEqual([]);

      gameManager.stateManager.permissions.settings = true;
      serverSyncManager.sendSettings();
      expect(ws.sent[0].type).toBe('settings');
    });

    it('does not send local settings like the server code or backup credentials', () => {
      const settings = settingsManager.settings;
      const autoBackupUrl = settings.autoBackupUrl;
      const editionDataUrls = settings.editionDataUrls;
      try {
        settings.serverCode = 'code';
        settings.serverSettings = true;
        settings.autoBackupUrl = {
          url: 'https://backup',
          method: 'POST',
          fileUpload: false,
          username: 'user',
          password: 'secret',
          authorization: 'token'
        };
        settings.editionDataUrls = ['https://custom'];
        serverSyncManager.connect();
        const ws = FakeWebSocket.instances[0];
        ws.open();
        ws.sent = [];
        gameManager.stateManager.permissions = undefined;

        serverSyncManager.sendSettings();
        const payload = ws.sent[0]['payload'] as Record<string, unknown>;
        expect(payload['serverCode']).toBeUndefined();
        expect(payload['autoBackupUrl']).toBeUndefined();
        expect(payload['zoom']).toBeUndefined();
        expect(payload['pendingEditionDataUrls']).toBeUndefined();
        expect(payload['editionDataUrls']).toEqual(['https://custom']);
        expect(payload['excludeEditionDataUrls']).toBeDefined();
        expect(payload['locale']).toBe(settings.locale);
        expect(settings.serverCode).toBe('code');
        expect(settings.autoBackupUrl!.password).toBe('secret');
      } finally {
        settings.autoBackupUrl = autoBackupUrl;
        settings.editionDataUrls = editionDataUrls;
      }
    });

    it('does not reconnect automatically with a code the server rejected', () => {
      const autoconnect = settingsManager.settings.serverAutoconnect;
      try {
        settingsManager.settings.serverAutoconnect = true;
        settingsManager.settings.serverCode = 'wrong';
        serverSyncManager.connect();
        const ws = FakeWebSocket.instances[0];
        ws.open();
        ws.onmessage!({ target: ws, data: JSON.stringify({ type: 'error', message: "Invalid game code 'wrong'" }) });
        expect(ws.readyState).toBe(WebSocket.CLOSED);

        serverSyncManager.sendPing();
        serverSyncManager.autoConnect();
        expect(FakeWebSocket.instances.length).toBe(1);

        settingsManager.settings.serverCode = 'other';
        serverSyncManager.autoConnect();
        expect(FakeWebSocket.instances.length).toBe(2);

        settingsManager.settings.serverCode = 'wrong';
        serverSyncManager.connect();
        expect(FakeWebSocket.instances.length).toBe(3);
      } finally {
        settingsManager.settings.serverAutoconnect = autoconnect;
      }
    });

    // gloomhavensecretariat#907
    it('keeps sending for the joined code after the code field changes without reconnecting', () => {
      settingsManager.settings.serverCode = 'group-p';
      serverSyncManager.connect();
      const ws = FakeWebSocket.instances[0];
      ws.open();
      expect(ws.sent.map((message) => message.code)).toEqual(['group-p']);

      // the code field of the server menu saves the setting on change, without reconnecting
      settingsManager.settings.serverCode = 'group-q';
      commandManager.execute('character.hp', false, 1, -1);

      const games = ws.sent.filter((message) => message.type === 'game');
      expect(games.length).toBe(1);
      expect(ws.sent.map((message) => message.code)).not.toContain('group-q');
      expect(games[0].code).toBe('group-p');
    });

    it('sends for the new code after reconnecting', () => {
      settingsManager.settings.serverCode = 'group-p';
      serverSyncManager.connect();
      FakeWebSocket.instances[0].open();

      settingsManager.settings.serverCode = 'group-q';
      serverSyncManager.connect();
      const ws = FakeWebSocket.instances[1];
      ws.open();
      commandManager.execute('character.hp', false, 1, -1);
      expect(ws.sent.map((message) => message.code)).toEqual(['group-q', 'group-q']);
      expect(FakeWebSocket.instances[0].sent.length).toBe(1);
    });
  });

  it('loads undo and redo of other clients as server models', () => {
    const model = JSON.parse(JSON.stringify(new Game().toModel()));
    serverSyncManager.onMessage(messageEvent({ type: 'game-undo', payload: model }));
    serverSyncManager.onMessage(messageEvent({ type: 'game-redo', payload: model }));
    expect(fromModel).toHaveBeenCalledTimes(2);
    expect(fromModel.mock.calls.every((call: any[]) => call[1] === true)).toBe(true);
  });

  it('keeps edition data urls of server settings local and does not load them', async () => {
    const settings = settingsManager.settings;
    const serverSettings = settings.serverSettings;
    const editionDataUrls = settings.editionDataUrls;
    const excludeEditionDataUrls = settings.excludeEditionDataUrls;
    const loadEditionData = vi.spyOn(gameManager.editionManager, 'loadEditionData').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'write').mockResolvedValue(undefined);
    try {
      settings.serverSettings = true;
      settings.editionDataUrls = ['./assets/data/gh.json'];
      settings.excludeEditionDataUrls = ['https://excluded'];
      const payload = JSON.parse(JSON.stringify(settings));
      payload.editionDataUrls = ['https://custom', './assets/data/gh.json', 'https://excluded', 'https://custom', 1];
      payload.excludeEditionDataUrls = [];

      serverSyncManager.onMessage(messageEvent({ type: 'settings', payload }));

      await vi.waitFor(() => expect(settingsManager.settings.pendingEditionDataUrls).toEqual(['https://custom']));
      expect(settingsManager.settings.editionDataUrls).toEqual(['./assets/data/gh.json']);
      expect(settingsManager.settings.excludeEditionDataUrls).toEqual(['https://excluded']);
      expect(loadEditionData).not.toHaveBeenCalled();
    } finally {
      settingsManager.settings = settings;
      settings.serverSettings = serverSettings;
      settings.editionDataUrls = editionDataUrls;
      settings.excludeEditionDataUrls = excludeEditionDataUrls;
      settingsManager.settings.pendingEditionDataUrls = [];
    }
  });
});

describe('ServerSyncManager rejected updates', () => {
  const serverSyncManager = gameManager.serverSyncManager;
  let sent: { type: string; revision: number | undefined; round: number | undefined }[];

  function serverGame(revision: number, round: number): GameModel {
    const model = JSON.parse(JSON.stringify(new Game().toModel()));
    model.revision = revision;
    model.revisionOffset = 0;
    model.round = round;
    return model;
  }

  async function localChange(round: number) {
    gameManager.stateManager.before('setRound', '' + round);
    gameManager.game.round = round;
    await gameManager.stateManager.after(0);
  }

  beforeEach(() => {
    vi.spyOn(storageManager, 'writeGameModel').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'write').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'append').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'removeLast').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'trim').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'clear').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'addBackup').mockImplementation(() => undefined as any);
    vi.spyOn(gameManager, 'triggerUiChange').mockImplementation(() => undefined);
    vi.spyOn(serverSyncManager, 'connected').mockReturnValue(true);
    sent = [];
    vi.spyOn(WebSocket.prototype, 'send').mockImplementation(function (data: any) {
      const message = JSON.parse(data);
      sent.push({ type: message.type, revision: message.payload?.revision, round: message.payload?.round });
    });
    serverSyncManager.ws = Object.create(WebSocket.prototype);
    gameManager.game.fromModel(serverGame(10, 1));
    gameManager.stateManager.undos = [];
    gameManager.stateManager.redos = [];
    gameManager.stateManager.permissions = undefined;
    gameManager.historyManager.log = [];
    serverSyncManager.automaticTheme = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    serverSyncManager.ws = undefined;
    document.body.className = '';
  });

  it('keeps the newer games of the server and requests the game on a stale update', async () => {
    await localChange(50);
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(11, 2), undoinfo: ['nextRound', '1'] }));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(12, 3), undoinfo: ['nextRound', '2'] }));
    serverSyncManager.onMessage(messageEvent({ type: 'error', message: 'invalid revision' }));

    expect(gameManager.game.round).toBe(3);
    expect(gameManager.game.revision).toBe(12);
    expect(sent.map((message) => message.type)).toEqual(['game', 'request-game']);
  });

  it('keeps the newer games of the server without undo info', async () => {
    await localChange(50);
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(11, 2) }));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(12, 3) }));
    serverSyncManager.onMessage(messageEvent({ type: 'error', message: 'invalid revision' }));

    expect(gameManager.game.round).toBe(3);
  });

  it('applies the server state of a crossed update and shows the rejection until the next game', async () => {
    await localChange(50);
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(11, 2), undoinfo: ['nextRound', '1'] }));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(11, 2), rejected: true }));

    expect(gameManager.game.round).toBe(2);
    expect(gameManager.game.revision).toBe(11);
    expect(serverSyncManager.serverError).toBe('server.rejected');

    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(12, 3), undoinfo: ['nextRound', '2'] }));
    expect(serverSyncManager.serverError).toBe('');
  });

  it('renders undo infos of other clients as text', () => {
    const label = labelManager.label;
    labelManager.label = { state: { info: { setTitle: 'Title {0}' } } };
    try {
      serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(11, 2), undoinfo: ['setTitle', '<img onerror="x">'] }));
      const entry = gameManager.historyManager.log[gameManager.historyManager.log.length - 1];
      expect(gameManager.historyManager.displayInfo(entry)).toEqual(['serverSync', 'Title &lt;img onerror="x"&gt;']);
    } finally {
      labelManager.label = label;
    }
  });

  it('reverts a change without permission if no game was received in the meantime', async () => {
    await localChange(50);
    serverSyncManager.onMessage(messageEvent({ type: 'error', message: 'Permission(s) missing: round' }));

    expect(gameManager.game.round).toBe(1);
    expect(sent.map((message) => message.type)).toEqual(['game']);
  });
});
