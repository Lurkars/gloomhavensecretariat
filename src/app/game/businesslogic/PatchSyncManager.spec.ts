import { gameManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { MAX_PATCH_OPERATIONS } from 'src/app/game/businesslogic/PatchSyncManager';
import { Game, GameModel } from 'src/app/game/model/Game';
import { AdditionalIdentifier } from 'src/app/game/model/data/Identifier';

function messageEvent(message: any): any {
  return { data: JSON.stringify(message) };
}

describe('PatchSyncManager', () => {
  const serverSyncManager = gameManager.serverSyncManager;
  const patchSync = gameManager.patchSyncManager;
  let sent: any[];

  function serverGame(revision: number, mutate: (model: any) => void = () => {}): GameModel {
    const model = JSON.parse(JSON.stringify(new Game().toModel()));
    model.revision = revision;
    model.revisionOffset = 0;
    model.round = 1;
    model.level = 1;
    model.solo = false;
    model.entitiesCounter = [{ identifier: { name: 'bandit-guard', edition: 'gh', type: 'monster' }, total: 2, killed: 0 }];
    mutate(model);
    return model;
  }

  async function localChange(change: () => void) {
    gameManager.stateManager.before('test');
    change();
    await gameManager.stateManager.after(0);
  }

  function lastSent(): any {
    return sent[sent.length - 1];
  }

  function connect(capabilities: string[] = ['game-patch']) {
    patchSync.connecting();
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(10), capabilities: capabilities }));
    sent = [];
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
      sent.push(JSON.parse(data));
    });
    serverSyncManager.ws = Object.create(WebSocket.prototype);
    gameManager.stateManager.undos = [];
    gameManager.stateManager.redos = [];
    gameManager.stateManager.permissions = undefined;
    gameManager.historyManager.log = [];
    serverSyncManager.automaticTheme = false;
    serverSyncManager.serverError = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    patchSync.disconnected();
    serverSyncManager.ws = undefined;
    document.body.className = '';
  });

  it('sends changes as patches once the server announces it', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));

    expect(sent.map((message) => message.type)).toEqual(['game-patch']);
    expect(lastSent()).toMatchObject({ kind: 'game', seq: 1, gameRevision: 11, undoinfo: ['test'] });
    expect(lastSent().payload).toEqual([
      { op: 'test', path: '/level', value: 1 },
      { op: 'replace', path: '/level', value: 3 }
    ]);
  });

  it('sends changes with too many operations as whole game', async () => {
    connect();
    await localChange(() => {
      for (let i = 0; i <= MAX_PATCH_OPERATIONS; i++) {
        gameManager.game.entitiesCounter.push({ identifier: new AdditionalIdentifier('m' + i, 'gh', 'monster'), total: 1, killed: 0 });
      }
    });
    expect(sent.map((message) => message.type)).toEqual(['game', 'request-game']);
    expect(lastSent().payload).toBeUndefined();
  });

  it('sends whole games to servers without patches', async () => {
    connect([]);
    await localChange(() => (gameManager.game.level = 3));
    expect(sent.map((message) => message.type)).toEqual(['game']);
  });

  it('keeps own unanswered changes when a game of another client arrives', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));

    serverSyncManager.onMessage(
      messageEvent({ type: 'game', payload: serverGame(11, (model) => (model.solo = true)), undoinfo: ['other'] })
    );
    expect(gameManager.game.solo).toBe(true);
    expect(gameManager.game.level).toBe(3);
    expect(gameManager.game.revision).toBe(12);

    serverSyncManager.onMessage(messageEvent({ type: 'game-patch-ack', seq: 1, revision: 12 }));
    expect(patchSync.pendingCount()).toBe(0);
    expect(gameManager.game.revision).toBe(12);

    await localChange(() => (gameManager.game.level = 4));
    expect(lastSent().payload).toEqual([
      { op: 'test', path: '/level', value: 3 },
      { op: 'replace', path: '/level', value: 4 }
    ]);
  });

  it('keeps the server game unchanged until own changes are answered', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));
    await localChange(() => (gameManager.game.level = 4));

    serverSyncManager.onMessage(messageEvent({ type: 'game-patch-ack', seq: 1, revision: 11 }));
    serverSyncManager.onMessage(messageEvent({ type: 'game-patch-ack', seq: 2, revision: 12 }));
    expect(sent.map((message) => message.type)).toEqual(['game-patch', 'game-patch']);

    await localChange(() => (gameManager.game.level = 5));
    expect(lastSent().payload).toEqual([
      { op: 'test', path: '/level', value: 4 },
      { op: 'replace', path: '/level', value: 5 }
    ]);
  });

  it('rebases a rejected change onto the server game', async () => {
    connect();
    await localChange(() => (gameManager.game.entitiesCounter[0].killed += 1));

    const server = serverGame(11, (model) => (model.entitiesCounter[0].killed = 1));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: server, rejected: true, seq: 1, reason: 'conflict' }));

    expect(gameManager.game.entitiesCounter[0].killed).toBe(2);
    expect(serverSyncManager.serverError).toBe('');
    expect(lastSent()).toMatchObject({ type: 'game-patch', seq: 2 });
    expect(lastSent().payload).toContainEqual({ op: 'replace', path: '/entitiesCounter/0/killed', value: 2 });
  });

  it('accepts a rejected change another client made the same way', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));
    serverSyncManager.onMessage(
      messageEvent({ type: 'game', payload: serverGame(11, (model) => (model.level = 3)), rejected: true, seq: 1, reason: 'conflict' })
    );

    expect(gameManager.game.level).toBe(3);
    expect(serverSyncManager.serverError).toBe('');
    expect(sent.length).toBe(1);
  });

  it('keeps an unanswered change on screen when a rejection arrives before its own', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));
    await localChange(() => (gameManager.game.solo = true));
    // the server game lacks a field both patches expect, so the server rejects both
    const server = serverGame(10, (model) => (model.solo = undefined));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: server, rejected: true, seq: 1, reason: 'conflict' }));

    expect(gameManager.game.level).toBe(3);
    expect(gameManager.game.solo).toBe(true);
    expect(serverSyncManager.serverError).toBe('');
  });

  it('shows the rejection of a conflicting change', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));

    serverSyncManager.onMessage(
      messageEvent({ type: 'game', payload: serverGame(11, (model) => (model.level = 4)), rejected: true, seq: 1, reason: 'conflict' })
    );

    expect(gameManager.game.level).toBe(4);
    expect(serverSyncManager.serverError).toBe('server.rejected');
    expect(sent.map((message) => message.type)).toEqual(['game-patch']);
  });

  it('does not take a rejection after a game of another client for an older game', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));
    const other = serverGame(11, (model) => (model.level = 4));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: other, undoinfo: ['other'] }));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: other, rejected: true, seq: 1, reason: 'conflict' }));

    expect(gameManager.game.level).toBe(4);
    expect(gameManager.game.revision).toBe(11);
    expect(storageManager.addBackup).not.toHaveBeenCalled();
  });

  it('does not rebase changes without permission', async () => {
    connect();
    await localChange(() => (gameManager.game.entitiesCounter[0].killed += 1));
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: serverGame(10), rejected: true, seq: 1, reason: 'permission' }));

    expect(gameManager.game.entitiesCounter[0].killed).toBe(0);
    expect(sent.length).toBe(1);
  });

  it('requests the server game on errors while patches are unanswered', async () => {
    connect();
    await localChange(() => (gameManager.game.level = 3));
    serverSyncManager.onMessage(messageEvent({ type: 'error', message: 'something failed' }));

    expect(patchSync.pendingCount()).toBe(0);
    expect(lastSent().type).toBe('request-game');

    await localChange(() => (gameManager.game.level = 4));
    expect(sent.slice(-2).map((message) => message.type)).toEqual(['game', 'request-game']);
  });

  it('sends the whole game after a game that needed migration', async () => {
    patchSync.connecting();
    const legacy: any = serverGame(10);
    delete legacy.version;
    serverSyncManager.onMessage(messageEvent({ type: 'game', payload: legacy, capabilities: ['game-patch'] }));
    await vi.waitFor(() => expect(patchSync.enabled).toBe(true));
    sent = [];

    await localChange(() => (gameManager.game.level = 3));
    expect(sent.map((message) => message.type)).toEqual(['game', 'request-game']);
  });
});
