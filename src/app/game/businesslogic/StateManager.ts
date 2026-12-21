import { gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import type { PatchKind } from 'src/app/game/businesslogic/PatchSyncManager';
import { Character } from 'src/app/game/model/Character';
import { sameIdentifier } from 'src/app/game/model/data/Identifier';
import { Game, GameModel } from 'src/app/game/model/Game';
import { effectiveRevision, LogEntry } from 'src/app/game/model/LogEntry';
import { Monster } from 'src/app/game/model/Monster';
import { Permissions } from 'src/app/game/model/Permissions';
import { downloadJson } from 'src/app/ui/helper/Static';

export const UNDO_LOCK = 750;
export const MAX_ERROR_LOG = 100;
export const MAX_ERROR_LOG_LENGTH = 10000;

export class StateManager {
  game: Game;
  permissions: Permissions | undefined;

  undos: GameModel[] = [];
  redos: GameModel[] = [];

  lastSaveTimestamp: number;

  hasUpdate: boolean = false;
  installPrompt: any = null;

  lastAction: 'update' | 'undo' | 'redo' | 'automatic' = 'update';
  private undoRevert: { redos: GameModel[]; trimmed: GameModel[] } | undefined;
  updateBlocked: boolean = false;
  errorLog: any[] = [];
  backupError: number | undefined;
  gameOffsetWarning: boolean = true;
  standeeDialogCanceled: boolean = false;
  keyboardSelecting: 's' | 'w' | false = false;
  keyboardSelect: number = -1;

  undoPermission: boolean = false;
  redoPermission: boolean = false;
  undoLockStart: number = 0;
  undoLockEnd: number = 0;
  undoLocks: number = 0;
  private undoLockTimeout: any;
  characterPermissions: Record<string, boolean> = {};
  monsterPermissions: Record<string, boolean> = {};

  wakeLock: any = null;
  scenarioSummary: boolean = false;

  storageBlocked: boolean = false;
  missingEditions: string[] = [];
  private missingEditionsModel: GameModel | undefined;
  private storageSaving: boolean = false;
  private storageFull: boolean = false;
  private storageUndoAppends: { snapshot: GameModel; keep: number }[] = [];
  private storageRedoClear: boolean = false;
  autoBackupTimeout: any = null;

  ready: boolean = false;

  constructor(game: Game) {
    this.game = game;
    this.lastSaveTimestamp = new Date().getTime();
  }

  logError(error: any) {
    // errors are exported as JSON, which drops their message and stack
    if (error instanceof Error) {
      error = error.stack && error.stack.includes(error.message) ? error.stack : [error.toString(), error.stack].filter(Boolean).join('\n');
    }
    this.errorLog.push(
      typeof error === 'string' && error.length > MAX_ERROR_LOG_LENGTH ? error.substring(0, MAX_ERROR_LOG_LENGTH) + '...' : error
    );
    if (this.errorLog.length > MAX_ERROR_LOG) {
      this.errorLog.splice(0, this.errorLog.length - MAX_ERROR_LOG);
    }
  }

  async init(tool: boolean = false) {
    try {
      const gameModel = await storageManager.readGameModel();
      gameModel.server = false;
      this.missingEditions = tool ? [] : this.missingEditionData(gameModel);
      if (this.missingEditions.length) {
        this.missingEditionsModel = gameModel;
      } else {
        this.game.fromModel(gameModel);
      }
    } catch {
      if (!tool) {
        storageManager.writeGameModel(this.game.toModel());
      }
    }

    this.updateBlocked = false;
    gameManager.randomManager.previewOutsideChanges = !tool;

    if (!this.missingEditions.length) {
      gameManager.serverSyncManager.initServer();
    }

    await this.loadStorage();

    this.ready = true;
    gameManager.triggerUiChange(false);
  }

  // editions used by the stored game whose data failed to load, loading it would drop everything depending on that data
  missingEditionData(model: GameModel): string[] {
    if (!gameManager.editionManager.failedEditionDataUrls.length) {
      return [];
    }
    const editions = [
      model.edition,
      ...(model.characters || []).map((character) => character.edition),
      ...(model.monsters || []).map((monster) => monster.edition),
      model.scenario?.edition,
      ...(model.sections || []).map((section) => section.edition)
    ];
    return editions.filter(
      (edition, index): edition is string =>
        !!edition &&
        editions.indexOf(edition) === index &&
        !gameManager.editionManager.editionData.some((editionData) => editionData.edition === edition)
    );
  }

  loadWithMissingEditions() {
    const model = this.missingEditionsModel;
    if (!model) {
      return;
    }
    this.missingEditions = [];
    this.missingEditionsModel = undefined;
    this.game.fromModel(model);
    this.updatePermissions();
    gameManager.serverSyncManager.initServer();
    gameManager.triggerUiChange(false);
  }

  async install() {
    if (this.installPrompt) {
      this.installPrompt.prompt();
      await gameManager.stateManager.installPrompt.userChoice;
      this.installPrompt = null;
    }
  }

  async loadStorage() {
    this.undos = await this.readArray<GameModel>('undo');
    this.redos = await this.readArray<GameModel>('redo');
    gameManager.historyManager.log = await this.readArray<LogEntry>('log');
    gameManager.historyManager.historyVersion++;
    this.updatePermissions();
  }

  async readArray<T>(store: string): Promise<T[]> {
    try {
      return (await storageManager.readAll<T>(store)) || [];
    } catch {
      return [];
    }
  }

  async saveStorage() {
    this.clearPendingStorage();
    this.storageFull = true;
    await this.processStorage();
  }

  private saveUndoSnapshot(snapshot: GameModel, keep: number, clearRedo: boolean) {
    if (!storageManager.db) {
      this.saveStorage();
      return;
    }
    this.storageUndoAppends.push({ snapshot: snapshot, keep: keep });
    this.storageRedoClear = this.storageRedoClear || clearRedo;
    this.processStorage();
  }

  private clearPendingStorage() {
    this.storageFull = false;
    this.storageUndoAppends = [];
    this.storageRedoClear = false;
  }

  private async processStorage() {
    if (this.storageBlocked || this.missingEditions.length) {
      this.clearPendingStorage();
      return;
    }
    if (this.storageSaving) {
      return;
    }
    this.storageSaving = true;
    try {
      while (!this.storageBlocked && (this.storageFull || this.storageUndoAppends.length || this.storageRedoClear)) {
        if (this.storageFull) {
          this.clearPendingStorage();
          const redos = [...this.redos];
          await storageManager.writeArray('undo', [...this.undos]);
          if (this.storageBlocked) {
            break;
          }
          await storageManager.writeArray('redo', redos);
        } else {
          const appends = this.storageUndoAppends;
          const clearRedo = this.storageRedoClear;
          this.storageUndoAppends = [];
          this.storageRedoClear = false;
          for (const append of appends) {
            await storageManager.append('undo', append.snapshot, []);
          }
          if (appends.length) {
            await storageManager.trim('undo', appends[appends.length - 1].keep, []);
          }
          if (clearRedo) {
            await storageManager.clear('redo');
          }
        }
      }
    } catch (error) {
      console.error('Failed to save undo/redo storage:', error);
      throw error;
    } finally {
      if (this.storageBlocked) {
        this.clearPendingStorage();
      }
      this.storageSaving = false;
    }
  }

  forceUpdateState() {
    gameManager.stateManager.updateBlocked = false;
    gameManager.stateManager.permissions = gameManager.serverSyncManager.permissionBackup;
    gameManager.stateManager.updatePermissions();
    gameManager.triggerUiChange(false);
  }

  reset() {
    storageManager.addBackup(this.game.toModel());
    const revision = this.game.revision;
    // reset in place, all managers share this game instance
    Object.assign(this.game, new Game());
    this.game.revision = revision;
    storageManager.clear('game');
    storageManager.clear('undo');
    storageManager.clear('redo');
    storageManager.clear('log');
    this.undos = [];
    this.redos = [];
    gameManager.historyManager.log = [];
    gameManager.historyManager.historyVersion++;
  }

  saveLocal(): GameModel | undefined {
    if (this.missingEditions.length) {
      return undefined;
    }
    const model = this.game.toModel();
    storageManager.writeGameModel(model);
    this.lastSaveTimestamp = new Date().getTime();
    return model;
  }

  updatePermissions() {
    this.undoPermission =
      this.hasUndo() && (!this.permissions || !this.updateBlocked) && !this.missingEditions.length && !this.undoLocked();
    this.redoPermission =
      this.hasRedo() && (!this.permissions || !this.updateBlocked) && !this.missingEditions.length && !this.undoLocked();
    this.characterPermissions = {};

    this.game.figures.forEach((figure) => {
      if (figure instanceof Character) {
        this.characterPermissions[figure.name + '|' + figure.edition] =
          !this.permissions ||
          (this.permissions && (this.permissions.characters || this.permissions.character.some((value) => sameIdentifier(value, figure))));
      }
    });

    if (this.game.party.retirements) {
      this.game.party.retirements.forEach((model) => {
        this.characterPermissions[model.name + '|' + model.edition] =
          !this.permissions ||
          (this.permissions && (this.permissions.characters || this.permissions.character.some((value) => sameIdentifier(value, model))));
      });
    }

    this.monsterPermissions = {};
    this.game.figures.forEach((figure) => {
      if (figure instanceof Monster) {
        this.monsterPermissions[figure.name + '|' + figure.edition] =
          !this.permissions ||
          (this.permissions && (this.permissions.monsters || this.permissions.monster.some((value) => sameIdentifier(value, figure))));
      }
    });
  }

  before(...info: (string | number | boolean)[]) {
    window.document.body.classList.add('working');
    const undoInfo = (info && info.map((value) => '' + value)) || [];
    this.addToUndo(undoInfo);
    gameManager.browserHistoryManager.push(undoInfo);
    gameManager.randomManager.beginChange();
  }

  /**
   * Start an automatic change done in background (e.g. auto. clock out), must be finished with `afterAutomatic()`.
   * No undo snapshot is created, so the redo history is kept. The change only gets logged.
   */
  beforeAutomatic(...info: (string | number | boolean)[]) {
    window.document.body.classList.add('working');
    gameManager.historyManager.addLog(gameManager.historyManager.createLog('automatic', (info && info.map((value) => '' + value)) || []));
    gameManager.randomManager.beginChange();
  }

  /** finish an automatic change: persist and sync it, without changing the effective revision (undo/redo position) */
  async afterAutomatic(timeout: number = 1) {
    this.game.revisionOffset += 1;
    const after = this.after(timeout);
    this.lastAction = 'automatic';
    await after;
  }

  async after(
    timeout: number = 1,
    autoBackup: boolean = false,
    revisionChange: number = 1,
    type: string = 'game',
    revision: number = 0,
    undolength: number = 1
  ) {
    gameManager.randomManager.endChange();
    this.undoRevert = undefined;
    this.lastAction = type === 'game-undo' ? 'undo' : type === 'game-redo' ? 'redo' : 'update';
    if (type !== 'game-update') {
      gameManager.serverSyncManager.gameReceived = false;
    }
    this.game.revision += revisionChange;
    const model = this.saveLocal();
    if (gameManager.serverSyncManager.connected()) {
      window.document.body.classList.add('server-sync');
      const lastEntry: LogEntry | undefined = gameManager.historyManager.log[gameManager.historyManager.log.length - 1];
      let undoInfo: string[] | undefined;
      if (
        lastEntry &&
        ((type === 'game' && lastEntry.type === 'update') ||
          (type === 'game-undo' && lastEntry.type === 'undo') ||
          (type === 'game-redo' && lastEntry.type === 'redo'))
      ) {
        undoInfo = lastEntry.info;
      }

      const data = { undoinfo: undoInfo, revision: revision, undolength: undolength };
      const patchMessage = type !== 'game-update' ? gameManager.patchSyncManager.createMessage(type as PatchKind, data, model) : undefined;
      if (type === 'game-update') {
        // the server only takes the play time of game updates
        gameManager.serverSyncManager.send(type, {
          payload: { revision: this.game.revision, playSeconds: this.game.playSeconds },
          ...data
        });
      } else if (patchMessage) {
        gameManager.serverSyncManager.send(patchMessage.type, patchMessage);
      } else if (patchMessage === undefined) {
        gameManager.serverSyncManager.send(type, { payload: model || this.game.toModel(), ...data });
        if (gameManager.patchSyncManager.enabled) {
          // the mirror of the server game is rebuilt from the answer
          gameManager.serverSyncManager.send('request-game');
        }
      }
    }

    if (
      autoBackup ||
      (settingsManager.settings.autoBackup > 0 &&
        revisionChange !== 0 &&
        (this.game.revision + this.game.revisionOffset) % settingsManager.settings.autoBackup === 0)
    ) {
      await this.autoBackup();
    }

    if (timeout && settingsManager.settings.animations) {
      setTimeout(() => {
        gameManager.triggerUiChange(false);
        window.document.body.classList.remove('working', 'server-sync');
      }, timeout * settingsManager.settings.animationSpeed);
    } else {
      gameManager.triggerUiChange(false);
      window.document.body.classList.remove('working', 'server-sync');
    }
  }

  async autoBackup(filename: string = '', forceDownload: boolean = false) {
    if (this.autoBackupTimeout) {
      return;
    }

    if (this.storageBlocked || this.storageSaving) {
      this.autoBackupTimeout = setTimeout(() => {
        this.autoBackupTimeout = null;
        this.autoBackup();
      }, 100);
    } else {
      window.document.body.classList.add('working', 'server-sync');
      try {
        const datadump: any = await storageManager.datadump();
        if (!filename) {
          filename = 'ghs-autobackup-' + new Date().toISOString() + '.json';
        }

        if (!forceDownload && settingsManager.settings.autoBackupUrl && settingsManager.settings.autoBackupUrl.url) {
          try {
            this.backupError = undefined;
            const xhr = new XMLHttpRequest();
            let url = settingsManager.settings.autoBackupUrl.url;
            url = url.replaceAll('{FILENAME}', filename);
            const windowsFilename = filename.replace(/[\\/:*?"<>|]/g, '_');
            url = url.replaceAll('{WINDOWS_FILENAME}', windowsFilename);
            xhr.open(
              settingsManager.settings.autoBackupUrl.method,
              url,
              true,
              settingsManager.settings.autoBackupUrl.username,
              settingsManager.settings.autoBackupUrl.password
            );

            let data: string | FormData = JSON.stringify(datadump);
            if (settingsManager.settings.autoBackupUrl.fileUpload) {
              data = new FormData();
              data.append(filename, new File([JSON.stringify(datadump)], filename, { type: 'application/json' }));
            } else {
              xhr.setRequestHeader('Content-Type', 'application/json');
            }

            if (settingsManager.settings.autoBackupUrl.authorization) {
              xhr.setRequestHeader('Authorization', settingsManager.settings.autoBackupUrl.authorization);
            }

            xhr.send(data);

            xhr.addEventListener('error', (event) => {
              this.backupError = -1;
              console.warn('Could not post autobackup', settingsManager.settings.autoBackupUrl, event);
            });

            xhr.addEventListener('readystatechange', () => {
              if (xhr.readyState === XMLHttpRequest.DONE) {
                if (xhr.status >= 400) {
                  this.backupError = xhr.status;
                  console.warn('Could not post autobackup', settingsManager.settings.autoBackupUrl, xhr.status, xhr.responseText);
                }
              }
            });
          } catch (error) {
            this.backupError = -1;
            console.warn('Could not post autobackup', settingsManager.settings.autoBackupUrl, error);
          }
        } else {
          downloadJson(datadump, filename);
        }
      } catch {
        console.warn('Could not create autobackup');
      }
      window.document.body.classList.remove('working', 'server-sync');
    }
  }

  addToUndo(info: string[]) {
    const snapshot = this.game.toModel();
    this.undos.push(snapshot);
    const maxUndos = storageManager.db ? settingsManager.settings.maxUndo : Math.min(settingsManager.settings.maxUndo, 50);
    const trimmed = this.undos.length > maxUndos ? this.undos.splice(0, this.undos.length - maxUndos) : [];
    this.undoRevert = { redos: this.redos, trimmed: trimmed };

    if (this.redos.length > 5) {
      storageManager.addBackup(this.redos[0]);
    }

    const clearRedo = this.redos.length > 0;
    this.redos = [];

    gameManager.historyManager.addLog(gameManager.historyManager.createLog('update', info, info.length > 0 && info[0] === 'serverSync'));

    this.saveUndoSnapshot(snapshot, this.undos.length, clearRedo);
  }

  revertLastUndo() {
    gameManager.randomManager.endChange();
    const snapshot = this.undos.splice(this.undos.length - 1, 1)[0];
    if (this.undoRevert) {
      this.undos.unshift(...this.undoRevert.trimmed);
      this.redos = this.undoRevert.redos;
      this.undoRevert = undefined;
    }
    if (snapshot) {
      const revision = this.game.revision;
      const revisionOffset = this.game.revisionOffset;
      this.game.fromModel(snapshot);
      this.game.revision = revision;
      this.game.revisionOffset = revisionOffset;
    }
    const lastEntry = gameManager.historyManager.log[gameManager.historyManager.log.length - 1];
    if (lastEntry && lastEntry.type === 'update') {
      gameManager.historyManager.log.pop();
      storageManager.removeLast('log', gameManager.historyManager.log).catch((error) => console.error('Failed to save log:', error));
    }
    gameManager.historyManager.historyVersion++;
    window.document.body.classList.remove('working', 'server-sync');
    this.saveStorage();
    gameManager.triggerUiChange(false);
  }

  hasUndo(): boolean {
    return this.undos.length > 0;
  }

  lockUndo(duration: number = UNDO_LOCK) {
    this.undoLockStart = Date.now();
    this.undoLockEnd = this.undoLockStart + duration;
    this.undoLocks++;
    clearTimeout(this.undoLockTimeout);
    this.undoLockTimeout = setTimeout(() => {
      this.updatePermissions();
      gameManager.triggerUiChange(false);
    }, duration);
    this.updatePermissions();
  }

  undoLocked(): boolean {
    return Date.now() < this.undoLockEnd;
  }

  canUndo(undolength: number = 1): boolean {
    return undolength > 0 && undolength <= this.undos.length && !this.missingEditions.length && !this.undoLocked();
  }

  canRedo(redolength: number = 1): boolean {
    return redolength > 0 && redolength <= this.redos.length && !this.missingEditions.length && !this.undoLocked();
  }

  undo(sync: boolean = true) {
    this.fixedUndo(1, sync);
  }

  fixedUndo(undolength: number, sync: boolean = true) {
    if (sync ? this.canUndo(undolength) : undolength > 0 && undolength <= this.undos.length && !this.missingEditions.length) {
      window.document.body.classList.add('working');
      const entry = gameManager.historyManager.history().undo[this.undos.length - 1];
      gameManager.historyManager.addLog(
        gameManager.historyManager.createLog(
          'undo',
          entry ? entry.info : [],
          false,
          effectiveRevision(this.undos[this.undos.length - undolength]),
          undolength
        )
      );
      this.redos.push(this.game.toModel());
      const revision = this.game.revision;
      const revisionOffset = this.game.revisionOffset + undolength - 1;
      const undos = this.undos.splice(this.undos.length - undolength, undolength);
      for (let i = undos.length - 1; i > 0; i--) {
        this.redos.push(undos[i]);
      }
      const gameModel: GameModel = undos[0];
      this.game.fromModel(gameModel);
      this.game.revision = revision;
      // after() increases the revision by one when syncing
      this.game.revisionOffset = revisionOffset + (sync ? 2 : 1);
      this.saveStorage();
      if (sync) {
        this.after(1, false, 1, 'game-undo', undos[0].revision - (undos[0].revisionOffset || 0), undolength);
      } else {
        this.saveLocal();
        gameManager.triggerUiChange(false);
      }
      this.lastAction = 'undo';
    }
  }

  hasRedo(): boolean {
    return this.redos.length > 0;
  }

  redo(sync: boolean = true) {
    this.fixedRedo(1, sync);
  }

  fixedRedo(redolength: number, sync: boolean = true) {
    if (sync ? this.canRedo(redolength) : redolength > 0 && redolength <= this.redos.length && !this.missingEditions.length) {
      window.document.body.classList.add('working');
      const entry = gameManager.historyManager.history().redo[redolength - 1];
      gameManager.historyManager.addLog(
        gameManager.historyManager.createLog(
          'redo',
          entry ? entry.info : [],
          false,
          effectiveRevision(this.redos[this.redos.length - redolength]),
          redolength
        )
      );
      this.undos.push(this.game.toModel());
      const revision = this.game.revision;
      const revisionOffset = this.game.revisionOffset - redolength + 1;
      const redos = this.redos.splice(this.redos.length - redolength, redolength);
      for (let i = redos.length - 1; i > 0; i--) {
        this.undos.push(redos[i]);
      }
      const gameModel: GameModel = redos[0];
      this.game.fromModel(gameModel);
      this.game.revision = revision;
      // after() increases the revision by one when syncing
      this.game.revisionOffset = revisionOffset - (sync ? 0 : 1);
      this.saveStorage();
      if (sync) {
        this.after(1, false, 1, 'game-redo', redos[0].revision - (redos[0].revisionOffset || 0), redolength);
      } else {
        this.saveLocal();
        gameManager.triggerUiChange(false);
      }
      this.lastAction = 'redo';
    }
  }

  clearUndos() {
    this.undos = [];
    gameManager.historyManager.historyVersion++;
    this.saveStorage();
  }

  clearRedos() {
    this.redos = [];
    gameManager.historyManager.historyVersion++;
    this.saveStorage();
  }
}
