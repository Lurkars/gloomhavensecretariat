import { gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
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
    serverSyncManager.automaticTheme = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    gameManager.stateManager.permissions = undefined;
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

    it('keeps snapshots beyond the revision', () => {
      gameManager.stateManager.undos = [snapshot(1)];
      serverSyncManager.onMessage(messageEvent({ type: 'game-undo', payload: snapshot(2), revision: 2 }));
      expect(revisions(gameManager.stateManager.undos)).toEqual([1]);
      expect(revisions(gameManager.stateManager.redos)).toEqual([4]);
    });
  });

  describe('send', () => {
    afterEach(() => {
      serverSyncManager.ws = undefined;
      settingsManager.settings.serverCode = undefined;
    });

    it('sends the message for the own game code only when connected', () => {
      const send = vi.fn();
      serverSyncManager.ws = { readyState: WebSocket.OPEN, send: send } as unknown as WebSocket;
      expect(serverSyncManager.send('ping')).toBe(false);

      settingsManager.settings.serverCode = 'code';
      expect(serverSyncManager.send('ping', { payload: 1 })).toBe(true);
      expect(JSON.parse(send.mock.calls[0][0])).toEqual({ code: 'code', type: 'ping', payload: 1 });
    });

    it('sends settings of restricted codes only with the settings permission', () => {
      const serverSettings = settingsManager.settings.serverSettings;
      const send = vi.fn();
      serverSyncManager.ws = { readyState: WebSocket.OPEN, send: send } as unknown as WebSocket;
      settingsManager.settings.serverCode = 'code';
      settingsManager.settings.serverSettings = true;
      try {
        expect(serverSyncManager.canSendSettings()).toBe(true);

        gameManager.stateManager.permissions = new Permissions();
        expect(serverSyncManager.canSendSettings()).toBe(false);
        serverSyncManager.sendSettings();
        expect(send).not.toHaveBeenCalled();

        gameManager.stateManager.permissions.settings = true;
        serverSyncManager.sendSettings();
        expect(JSON.parse(send.mock.calls[0][0]).type).toBe('settings');
      } finally {
        settingsManager.settings.serverSettings = serverSettings;
      }
    });
  });

  it('loads undo and redo of other clients as server models', () => {
    const model = JSON.parse(JSON.stringify(new Game().toModel()));
    serverSyncManager.onMessage(messageEvent({ type: 'game-undo', payload: model }));
    serverSyncManager.onMessage(messageEvent({ type: 'game-redo', payload: model }));
    expect(fromModel).toHaveBeenCalledTimes(2);
    expect(fromModel.mock.calls.every((call: any[]) => call[1] === true)).toBe(true);
  });
});
