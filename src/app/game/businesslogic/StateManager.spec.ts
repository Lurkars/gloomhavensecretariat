import { commandManager, gameManager, labelManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { MAX_ERROR_LOG, MAX_ERROR_LOG_LENGTH } from 'src/app/game/businesslogic/StateManager';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { EditionData } from 'src/app/game/model/data/EditionData';
import { Game, GameModel } from 'src/app/game/model/Game';
import { effectiveRevision, LogEntry } from 'src/app/game/model/LogEntry';
import { Permissions } from 'src/app/game/model/Permissions';
import { GameScenarioModel } from 'src/app/game/model/Scenario';

// StateManager backs the game's undo/redo stack, local persistence and websocket sync.
// These tests focus on the pure bookkeeping logic (before/after pairing, undo/redo stack
// mechanics) with storage and network side-effects mocked out.

function buildCharacter(name: string, edition: string = 'gh'): Character {
  const data = Object.assign(new CharacterData(), {
    name,
    edition,
    stats: [new CharacterStat(1, 10)]
  });
  return new Character(data, 1);
}

describe('StateManager', () => {
  const stateManager = gameManager.stateManager;

  beforeEach(() => {
    vi.spyOn(storageManager, 'writeGameModel').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'addBackup').mockImplementation(() => undefined as any);
    vi.spyOn(gameManager, 'triggerUiChange').mockImplementation(() => undefined);

    gameManager.game.figures = [];
    gameManager.game.revision = 0;
    gameManager.game.revisionOffset = 0;
    gameManager.game.party.retirements = [];

    stateManager.undos = [];
    stateManager.redos = [];
    gameManager.historyManager.log = [];
    gameManager.serverSyncManager.ws = undefined;
    stateManager.permissions = undefined;
    stateManager.updateBlocked = false;
    stateManager.lastAction = 'update';
    stateManager.undoLockEnd = 0;
    document.body.className = '';
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.className = '';
    labelManager.label = {};
    settingsManager.settings.serverCode = undefined;
    settingsManager.settings.serverSettings = false;
  });

  describe('buildWsUrl', () => {
    it('builds a simple url without a path', () => {
      expect(gameManager.serverSyncManager.buildWsUrl('ws://', 'example.com', 8080)).toEqual('ws://example.com:8080');
    });

    it('builds a url preserving a sub-path', () => {
      expect(gameManager.serverSyncManager.buildWsUrl('wss://', 'example.com/ghs', 443)).toEqual('wss://example.com:443/ghs');
    });

    it('joins multiple path segments', () => {
      expect(gameManager.serverSyncManager.buildWsUrl('ws://', 'example.com/a/b', 80)).toEqual('ws://example.com:80/a/b');
    });
  });

  describe('wsState', () => {
    it('returns -99 when server is not configured', () => {
      expect(gameManager.serverSyncManager.wsState()).toEqual(-99);
    });
  });

  describe('hasUndo / hasRedo', () => {
    it('is false for empty stacks', () => {
      expect(stateManager.hasUndo()).toBe(false);
      expect(stateManager.hasRedo()).toBe(false);
    });

    it('is true once entries exist', () => {
      stateManager.undos.push(gameManager.game.toModel());
      stateManager.redos.push(gameManager.game.toModel());
      expect(stateManager.hasUndo()).toBe(true);
      expect(stateManager.hasRedo()).toBe(true);
    });
  });

  describe('before / addToUndo', () => {
    it('pushes a new undo snapshot with the given label', () => {
      stateManager.before('undoLabel', 'arg1', 2);
      expect(stateManager.undos.length).toEqual(1);
      expect(gameManager.historyManager.log[gameManager.historyManager.log.length - 1].info).toEqual(['undoLabel', 'arg1', '2']);
      expect(gameManager.historyManager.undoInfo(0)).toEqual(['undoLabel', 'arg1', '2']);
    });

    it('advances a previewed seed inside the new undo step', async () => {
      const randomManager = gameManager.randomManager;
      vi.spyOn(stateManager, 'saveLocal').mockImplementation(() => {});
      randomManager.previewOutsideChanges = true;
      try {
        randomManager.endChange();
        gameManager.game.seed = 42;
        const preview = randomManager.shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
        expect(gameManager.game.seed).toBe(42);

        stateManager.before('label');
        expect(stateManager.undos[stateManager.undos.length - 1].seed).toBe(42);
        expect(gameManager.game.seed).not.toBe(42);
        const committed = gameManager.game.seed;
        randomManager.next();
        expect(gameManager.game.seed).not.toBe(committed);

        await stateManager.after(0);
        const seed = gameManager.game.seed;
        expect(randomManager.shuffle([1, 2, 3, 4, 5, 6, 7, 8])).not.toEqual(preview);
        expect(gameManager.game.seed).toBe(seed);
      } finally {
        randomManager.previewOutsideChanges = false;
        randomManager.endChange();
      }
    });

    it('adds the working class to body', () => {
      stateManager.before('someLabel');
      expect(document.body.classList.contains('working')).toBe(true);
    });

    it('clears the redo stack on a new mutation', () => {
      stateManager.redos.push(gameManager.game.toModel());
      expect(stateManager.hasRedo()).toBe(true);
      stateManager.before('label');
      expect(stateManager.hasRedo()).toBe(false);
    });

    it('accumulates multiple undo entries across successive before() calls', () => {
      stateManager.before('first');
      stateManager.before('second');
      stateManager.before('third');
      expect(stateManager.undos.length).toEqual(3);
      expect(gameManager.historyManager.log.map((entry) => entry.info[0])).toEqual(['first', 'second', 'third']);
    });

    it('caps undo stack length at maxUndo (capped at 50 without a real db)', () => {
      const originalMaxUndo = settingsManager.settings.maxUndo;
      settingsManager.settings.maxUndo = 3;
      try {
        stateManager.before('a');
        stateManager.before('b');
        stateManager.before('c');
        stateManager.before('d');
        expect(stateManager.undos.length).toEqual(3);
      } finally {
        settingsManager.settings.maxUndo = originalMaxUndo;
      }
    });
  });

  describe('revertLastUndo', () => {
    it('discards the most recent undo entry without touching earlier ones', () => {
      stateManager.before('first');
      stateManager.before('second');
      expect(stateManager.undos.length).toEqual(2);

      stateManager.revertLastUndo();

      expect(stateManager.undos.length).toEqual(1);
      expect(gameManager.historyManager.log.length).toEqual(1);
      expect(gameManager.historyManager.log[0].info[0]).toEqual('first');
    });

    it('restores the redo stack and trimmed undos of the reverted step', () => {
      const originalMaxUndo = settingsManager.settings.maxUndo;
      settingsManager.settings.maxUndo = 2;
      try {
        stateManager.before('a');
        stateManager.before('b');
        const undos = [...stateManager.undos];
        const redo = new Game().toModel();
        stateManager.redos = [redo];

        stateManager.before('failing');
        expect(stateManager.redos).toEqual([]);
        stateManager.revertLastUndo();

        expect(stateManager.undos).toEqual(undos);
        expect(stateManager.redos).toEqual([redo]);
      } finally {
        settingsManager.settings.maxUndo = originalMaxUndo;
      }
    });

    it('removes the working/server-sync classes and triggers a ui change', () => {
      document.body.classList.add('working');
      document.body.classList.add('server-sync');
      stateManager.before('label');

      stateManager.revertLastUndo();

      expect(document.body.classList.contains('working')).toBe(false);
      expect(document.body.classList.contains('server-sync')).toBe(false);
      expect(gameManager.triggerUiChange).toHaveBeenCalled();
    });
  });

  describe('clearUndos / clearRedos', () => {
    it('clearUndos empties the undo stack but keeps the log', () => {
      stateManager.before('a');
      stateManager.before('b');
      stateManager.clearUndos();
      expect(stateManager.undos.length).toEqual(0);
      expect(gameManager.historyManager.log.length).toEqual(2);
      expect(gameManager.historyManager.undoInfo(0)).toEqual([]);
    });

    it('clearRedos empties the redo stack', () => {
      stateManager.redos.push(gameManager.game.toModel(), gameManager.game.toModel());
      stateManager.clearRedos();
      expect(stateManager.redos.length).toEqual(0);
      expect(stateManager.hasRedo()).toBe(false);
    });
  });

  describe('undo lock', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    function checkpoints() {
      gameManager.game.party.location = 'first-location';
      stateManager.before('checkpoint');
      gameManager.game.party.location = 'second-location';
      stateManager.before('checkpoint');
      gameManager.game.party.location = 'third-location';
      stateManager.undo(false);
    }

    it('holds back undo and redo of the player until the lock ends', () => {
      vi.useFakeTimers();
      checkpoints();
      stateManager.lockUndo(1000);

      expect(stateManager.canUndo()).toBe(false);
      expect(stateManager.canRedo()).toBe(false);
      expect(stateManager.undoPermission).toBe(false);
      expect(stateManager.redoPermission).toBe(false);
      stateManager.undo();
      stateManager.redo();
      stateManager.fixedUndo(1);
      expect(gameManager.game.party.location).toBe('second-location');

      vi.advanceTimersByTime(1000);
      expect(stateManager.canUndo()).toBe(true);
      expect(stateManager.undoPermission).toBe(true);
      expect(stateManager.redoPermission).toBe(true);
      expect(gameManager.triggerUiChange).toHaveBeenCalled();
    });

    it('extends the lock with each new lock', () => {
      vi.useFakeTimers();
      checkpoints();
      stateManager.lockUndo(1000);
      vi.advanceTimersByTime(800);
      stateManager.lockUndo(1000);
      vi.advanceTimersByTime(800);
      expect(stateManager.canUndo()).toBe(false);
      vi.advanceTimersByTime(200);
      expect(stateManager.canUndo()).toBe(true);
    });

    it('still reverts an own change the server refused', () => {
      checkpoints();
      stateManager.lockUndo(1000);
      stateManager.undo(false);
      expect(gameManager.game.party.location).toBe('first-location');
      stateManager.redo(false);
      expect(gameManager.game.party.location).toBe('second-location');
    });
  });

  describe('undo / redo (fixedUndo / fixedRedo)', () => {
    it('undo() moves the current state to redos and restores the previous game state', () => {
      gameManager.game.party.location = 'first-location';
      stateManager.before('checkpoint'); // snapshot with 'first-location'

      gameManager.game.party.location = 'second-location';

      stateManager.undo(false);

      expect(gameManager.game.party.location).toEqual('first-location');
      expect(stateManager.undos.length).toEqual(0);
      expect(stateManager.redos.length).toEqual(1);
      expect(stateManager.lastAction).toEqual('undo');
    });

    it('redo() restores the state that was undone', () => {
      gameManager.game.party.location = 'first-location';
      stateManager.before('checkpoint');
      gameManager.game.party.location = 'second-location';

      stateManager.undo(false);
      expect(gameManager.game.party.location).toEqual('first-location');

      stateManager.redo(false);
      expect(gameManager.game.party.location).toEqual('second-location');
      expect(stateManager.redos.length).toEqual(0);
      expect(stateManager.undos.length).toEqual(1);
    });

    it('does nothing when there is nothing to undo', () => {
      expect(stateManager.undos.length).toEqual(0);
      stateManager.undo(false);
      expect(stateManager.redos.length).toEqual(0);
    });

    it('does nothing when there is nothing to redo', () => {
      expect(stateManager.redos.length).toEqual(0);
      stateManager.redo(false);
      expect(stateManager.undos.length).toEqual(0);
    });

    it('fixedUndo can jump back multiple steps at once', () => {
      gameManager.game.party.location = 'loc-1';
      stateManager.before('c1');
      gameManager.game.party.location = 'loc-2';
      stateManager.before('c2');
      gameManager.game.party.location = 'loc-3';
      stateManager.before('c3');
      gameManager.game.party.location = 'loc-4';

      stateManager.fixedUndo(3, false);

      expect(gameManager.game.party.location).toEqual('loc-1');
      expect(stateManager.undos.length).toEqual(0);
      expect(stateManager.redos.length).toEqual(3);
    });
  });

  describe('log', () => {
    async function change(label: string) {
      stateManager.before(label);
      gameManager.game.party.location = label;
      await stateManager.after(0);
    }

    it('records an update entry bound to the effective revision of the undo snapshot', async () => {
      gameManager.game.revision = 10;
      gameManager.game.revisionOffset = 4;
      await change('a');
      expect(gameManager.historyManager.log.length).toBe(1);
      expect(gameManager.historyManager.log[0].type).toBe('update');
      expect(gameManager.historyManager.log[0].revision).toBe(6);
      expect(gameManager.historyManager.log[0].revision).toBe(stateManager.undos[0].revision - stateManager.undos[0].revisionOffset);
      expect(gameManager.historyManager.log[0].party).toBe(gameManager.game.party.id);
      expect(gameManager.historyManager.log[0].timestamp).toBeGreaterThan(0);
    });

    it('labels undo and redo snapshots from the log while undoing and redoing', async () => {
      await change('a');
      await change('b');
      await change('c');
      expect([0, 1, 2].map((i) => gameManager.historyManager.undoInfo(i)[0])).toEqual(['a', 'b', 'c']);

      stateManager.undo();
      expect(gameManager.historyManager.undoInfo(1)[0]).toBe('b');
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('c');
      expect(gameManager.historyManager.log[gameManager.historyManager.log.length - 1]).toMatchObject({
        type: 'undo',
        info: ['c'],
        length: 1
      });

      stateManager.undo();
      expect(gameManager.historyManager.undoInfo(0)[0]).toBe('a');
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('b');
      expect(gameManager.historyManager.redoInfo(1)[0]).toBe('c');

      stateManager.redo();
      expect(gameManager.historyManager.undoInfo(1)[0]).toBe('b');
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('c');
      expect(gameManager.historyManager.log[gameManager.historyManager.log.length - 1]).toMatchObject({
        type: 'redo',
        info: ['b'],
        length: 1
      });
      expect(gameManager.game.party.location).toBe('b');
    });

    it('links a new change after an undo instead of the undone one', async () => {
      await change('a');
      await change('b');
      stateManager.undo();
      await change('x');
      expect(gameManager.historyManager.undoInfo(0)[0]).toBe('a');
      expect(gameManager.historyManager.undoInfo(1)[0]).toBe('x');
      expect(stateManager.hasRedo()).toBe(false);
    });

    it('logs a multi-step undo as a single entry with length and target revision', async () => {
      await change('a');
      await change('b');
      await change('c');
      stateManager.fixedUndo(3);
      const entry = gameManager.historyManager.log[gameManager.historyManager.log.length - 1];
      expect(entry).toMatchObject({ type: 'undo', info: ['c'], length: 3, revision: 3, target: 0 });
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('a');
      expect(gameManager.historyManager.redoInfo(2)[0]).toBe('c');
    });

    it('does not link entries of an older game with overlapping revisions to newer snapshots', async () => {
      await change('old');
      // an older revision gets loaded (e.g. another server game)
      gameManager.game.revision = 0;
      await change('new');
      expect(gameManager.historyManager.undoInfo(1)[0]).toBe('new');
      expect(gameManager.historyManager.undoInfo(0)[0]).toBe('old');
    });

    it('exposes links from log entries to the snapshots', async () => {
      await change('a');
      await change('b');
      stateManager.undo();
      const links = gameManager.historyManager.history().links;
      expect(links.get(gameManager.historyManager.log[0])).toEqual({ type: 'undo', index: 0 });
      expect(links.get(gameManager.historyManager.log[1])).toEqual({ type: 'redo', index: 0 });
      expect(links.get(gameManager.historyManager.log[2])).toBeUndefined();
    });

    it('keeps the log when undo snapshots are trimmed and trims the log to maxLog', async () => {
      const maxUndo = settingsManager.settings.maxUndo;
      const maxLog = settingsManager.settings.maxLog;
      settingsManager.settings.maxUndo = 2;
      settingsManager.settings.maxLog = 4;
      try {
        for (const label of ['a', 'b', 'c', 'd', 'e']) {
          await change(label);
        }
        expect(stateManager.undos.length).toBe(2);
        expect(gameManager.historyManager.log.map((entry) => entry.info[0])).toEqual(['b', 'c', 'd', 'e']);
        expect(gameManager.historyManager.undoInfo(0)[0]).toBe('d');
      } finally {
        settingsManager.settings.maxUndo = maxUndo;
        settingsManager.settings.maxLog = maxLog;
      }
    });

    it('never trims the log with maxLog -1', async () => {
      const maxUndo = settingsManager.settings.maxUndo;
      const maxLog = settingsManager.settings.maxLog;
      settingsManager.settings.maxUndo = 1;
      settingsManager.settings.maxLog = -1;
      try {
        for (const label of ['a', 'b', 'c', 'd']) {
          await change(label);
        }
        expect(stateManager.undos.length).toBe(1);
        expect(gameManager.historyManager.log.map((entry) => entry.info[0])).toEqual(['a', 'b', 'c', 'd']);
      } finally {
        settingsManager.settings.maxUndo = maxUndo;
        settingsManager.settings.maxLog = maxLog;
      }
    });

    it('stores no log with maxLog 0', async () => {
      const maxLog = settingsManager.settings.maxLog;
      settingsManager.settings.maxLog = 0;
      try {
        await change('a');
        expect(gameManager.historyManager.log.length).toBe(0);
        expect(stateManager.undos.length).toBe(1);
        expect(gameManager.historyManager.undoInfo(0)).toEqual([]);
      } finally {
        settingsManager.settings.maxLog = maxLog;
      }
    });

    it('sends the info of the matching log entry to the server', async () => {
      const send = vi.fn();
      gameManager.serverSyncManager.setSocket({ readyState: WebSocket.OPEN, send } as unknown as WebSocket, 'code');
      await change('a');
      await change('b');
      expect(JSON.parse(send.mock.calls[1][0])).toMatchObject({ type: 'game', undoinfo: ['b'] });
      stateManager.undo();
      expect(JSON.parse(send.mock.calls[2][0])).toMatchObject({ type: 'game-undo', undoinfo: ['b'], undolength: 1 });
      stateManager.redo();
      expect(JSON.parse(send.mock.calls[3][0])).toMatchObject({ type: 'game-redo', undoinfo: ['b'] });
    });

    it('sends only revision and play time for game updates', async () => {
      const send = vi.fn();
      gameManager.serverSyncManager.setSocket({ readyState: WebSocket.OPEN, send } as unknown as WebSocket, 'code');
      await change('a');
      gameManager.game.playSeconds = 42;
      await stateManager.after(1, false, 0, 'game-update');
      const message = JSON.parse(send.mock.calls[send.mock.calls.length - 1][0]);
      expect(message.type).toBe('game-update');
      expect(message.payload).toEqual({ revision: gameManager.game.revision, playSeconds: 42 });
    });

    it('does not back up on game updates', async () => {
      const autoBackup = settingsManager.settings.autoBackup;
      const backup = vi.spyOn(stateManager, 'autoBackup').mockResolvedValue(undefined);
      try {
        settingsManager.settings.autoBackup = 1;
        await stateManager.after(1, false, 0, 'game-update');
        expect(backup).not.toHaveBeenCalled();
        await change('a');
        expect(backup).toHaveBeenCalledTimes(1);
      } finally {
        settingsManager.settings.autoBackup = autoBackup;
      }
    });

    it('logs an undo received from the server', async () => {
      await change('a');
      await change('b');
      const model = stateManager.undos[1];
      gameManager.serverSyncManager.onMessage({
        data: JSON.stringify({ type: 'game-undo', payload: model, revision: 1, undoinfo: ['b'], undolength: 1 })
      });
      const entry = gameManager.historyManager.log[gameManager.historyManager.log.length - 1];
      expect(entry).toMatchObject({ type: 'undo', server: true, info: ['serverSync', 'b'], revision: 2, target: 1 });
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('b');
    });

    it('displays server infos as a single resolved argument', () => {
      vi.spyOn(labelManager, 'getLabel').mockImplementation((key: string, args: string[] = []) => key + ':' + args.join(','));
      expect(gameManager.historyManager.displayInfo(new LogEntry('update', 0, ['serverSync', 'setInitiative', 'brute', '50']))).toEqual([
        'serverSync',
        'state.info.setInitiative:brute,'
      ]);
      expect(
        gameManager.historyManager.displayInfo(new LogEntry('update', 0, ['serverSync', 'setInitiative', 'brute', '50']), false)
      ).toEqual(['serverSync', 'state.info.setInitiative:brute,50']);
      expect(gameManager.historyManager.displayInfo(new LogEntry('update', 0, ['serverSync']))).toEqual(['serverSync', '']);
      expect(gameManager.historyManager.displayInfo(undefined)).toEqual([]);
    });

    it('clearLog keeps only entries linked to undo/redo snapshots', async () => {
      await change('a');
      await change('b');
      stateManager.undo();
      stateManager.clearUndos();
      gameManager.historyManager.clearLog();
      expect(gameManager.historyManager.log.map((entry) => entry.info[0])).toEqual(['b']);
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('b');
    });

    it('never trims entries linked to undo/redo snapshots', async () => {
      const maxUndo = settingsManager.settings.maxUndo;
      const maxLog = settingsManager.settings.maxLog;
      settingsManager.settings.maxUndo = 3;
      settingsManager.settings.maxLog = 3;
      try {
        await change('a');
        await change('b');
        await change('c');
        // undo/redo entries take log slots as well
        stateManager.undo();
        stateManager.redo();
        expect(gameManager.historyManager.log.length).toBe(5);
        expect([0, 1, 2].map((i) => gameManager.historyManager.undoInfo(i)[0])).toEqual(['a', 'b', 'c']);
        await change('d');
        expect(gameManager.historyManager.undoInfo(0)[0]).toBe('b');
        expect(gameManager.historyManager.log[0].info[0]).toBe('b');
      } finally {
        settingsManager.settings.maxUndo = maxUndo;
        settingsManager.settings.maxLog = maxLog;
      }
    });
  });

  describe('automatic changes', () => {
    async function change(label: string) {
      stateManager.before(label);
      gameManager.game.party.location = label;
      await stateManager.after(0);
    }

    it('keeps the redo history and the undo/redo position', async () => {
      await change('a');
      await change('b');
      stateManager.undo();
      const revision = gameManager.game.revision;
      const effective = gameManager.game.revision - gameManager.game.revisionOffset;

      stateManager.beforeAutomatic('gameClock.automaticGameClockOut');
      await stateManager.afterAutomatic(0);

      expect(stateManager.redos.length).toBe(1);
      expect(stateManager.undos.length).toBe(1);
      expect(stateManager.lastAction).toBe('automatic');
      expect(gameManager.game.revision).toBe(revision + 1);
      expect(gameManager.game.revision - gameManager.game.revisionOffset).toBe(effective);
      expect(gameManager.historyManager.log[gameManager.historyManager.log.length - 1]).toMatchObject({
        type: 'automatic',
        info: ['gameClock.automaticGameClockOut']
      });
      expect(gameManager.historyManager.undoInfo(0)[0]).toBe('a');
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('b');

      stateManager.redo();
      expect(gameManager.game.party.location).toBe('b');
      expect(gameManager.historyManager.undoInfo(1)[0]).toBe('b');
    });

    it('syncs the change with a higher revision but without undo info', async () => {
      const send = vi.fn();
      gameManager.serverSyncManager.setSocket({ readyState: WebSocket.OPEN, send } as unknown as WebSocket, 'code');
      await change('a');
      stateManager.beforeAutomatic('gameClock.automaticGameClockOut');
      await stateManager.afterAutomatic(0);
      const message = JSON.parse(send.mock.calls[1][0]);
      expect(message.type).toBe('game');
      expect(message.undoinfo).toBeUndefined();
      expect(message.payload.revision).toBe(2);
    });
  });

  describe('after', () => {
    it('advances the game revision by revisionChange', async () => {
      gameManager.game.revision = 5;
      await stateManager.after(0, false, 2);
      expect(gameManager.game.revision).toEqual(7);
    });

    it('persists the game locally via storageManager', async () => {
      await stateManager.after(0);
      expect(storageManager.writeGameModel).toHaveBeenCalled();
    });

    it('sets lastAction back to update and triggers a ui change when timeout is 0', async () => {
      stateManager.lastAction = 'undo';
      await stateManager.after(0);
      expect(stateManager.lastAction).toEqual('update');
      expect(gameManager.triggerUiChange).toHaveBeenCalled();
    });

    it('removes the working/server-sync classes', async () => {
      document.body.classList.add('working');
      document.body.classList.add('server-sync');
      await stateManager.after(0);
      expect(document.body.classList.contains('working')).toBe(false);
      expect(document.body.classList.contains('server-sync')).toBe(false);
    });
  });

  describe('updatePermissions', () => {
    it('grants undo/redo permission when there are no server permissions', () => {
      stateManager.undos.push(gameManager.game.toModel());
      stateManager.permissions = undefined;
      stateManager.updatePermissions();
      expect(stateManager.undoPermission).toBe(true);
    });

    it('denies undo/redo permission while update is blocked and permissions are set', () => {
      stateManager.undos.push(gameManager.game.toModel());
      stateManager.permissions = new Permissions();
      stateManager.updateBlocked = true;
      stateManager.updatePermissions();
      expect(stateManager.undoPermission).toBe(false);
    });

    it('grants character permission for a specific character when listed', () => {
      const character = buildCharacter('brute');
      gameManager.game.figures.push(character);

      const permissions = new Permissions();
      permissions.characters = false;
      permissions.character = [{ name: 'brute', edition: 'gh' } as any];
      stateManager.permissions = permissions;

      stateManager.updatePermissions();

      expect(stateManager.characterPermissions['brute|gh']).toBe(true);
    });

    it('denies character permission for characters not listed', () => {
      const character = buildCharacter('brute');
      gameManager.game.figures.push(character);

      const permissions = new Permissions();
      permissions.characters = false;
      permissions.character = [];
      stateManager.permissions = permissions;

      stateManager.updatePermissions();

      expect(stateManager.characterPermissions['brute|gh']).toBe(false);
    });
  });

  describe('onMessage', () => {
    beforeEach(() => {
      gameManager.serverSyncManager.gameReceived = false;
    });

    it('applies an incoming "game" payload, saves locally and clears any prior server error', () => {
      gameManager.serverSyncManager.automaticTheme = false; // skip the edition-driven theme-detection branch
      gameManager.serverSyncManager.serverError = 'previous error';
      const model = gameManager.game.toModel();
      model.revision = 5;

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'game', payload: model }) });

      expect(gameManager.game.revision).toBe(5);
      expect(gameManager.serverSyncManager.serverError).toBe('');
      expect(storageManager.writeGameModel).toHaveBeenCalled();
    });

    it('catches malformed JSON, logs it and records the raw payload as the server error', () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      gameManager.serverSyncManager.onMessage({ data: 'not-json' });

      expect(stateManager.errorLog).toContain('not-json');
      expect(gameManager.serverSyncManager.serverError).toBe('not-json');
      expect(errorSpy).toHaveBeenCalled();
    });

    it('keeps only the latest errors and truncates long messages', () => {
      stateManager.errorLog = [];
      for (let i = 0; i < MAX_ERROR_LOG + 5; i++) {
        stateManager.logError('error ' + i);
      }
      expect(stateManager.errorLog.length).toBe(MAX_ERROR_LOG);
      expect(stateManager.errorLog[0]).toBe('error 5');

      stateManager.logError('x'.repeat(MAX_ERROR_LOG_LENGTH * 2));
      expect(stateManager.errorLog[MAX_ERROR_LOG - 1].length).toBe(MAX_ERROR_LOG_LENGTH + 3);
      stateManager.errorLog = [];
    });

    it('keeps message and stack of errors for the export', () => {
      stateManager.errorLog = [];
      stateManager.logError(new Error('boom'));
      const exported = JSON.parse(JSON.stringify(stateManager.errorLog));
      expect(typeof exported[0]).toBe('string');
      expect(exported[0]).toContain('boom');
      expect(exported[0]).toContain('StateManager.spec');
      stateManager.errorLog = [];
    });

    it('applies a "permissions" payload and refreshes derived permission state', () => {
      const permissions = new Permissions();
      permissions.characters = true;
      gameManager.serverSyncManager.serverError = 'previous error';
      const updateSpy = vi.spyOn(stateManager, 'updatePermissions');

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'permissions', payload: permissions }) });

      expect(stateManager.permissions?.characters).toBe(true);
      expect(updateSpy).toHaveBeenCalled();
      expect(gameManager.serverSyncManager.serverError).toBe('');
    });

    it('clears permissions when the "permissions" payload is empty', () => {
      stateManager.permissions = new Permissions();

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'permissions', payload: undefined }) });

      expect(stateManager.permissions).toBeUndefined();
    });

    it('undoes the last action on a "Permission(s) missing" error while lastAction is "update"', () => {
      stateManager.lastAction = 'update';
      const undoSpy = vi.spyOn(stateManager, 'undo').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'error', message: 'Permission(s) missing for X' }) });

      expect(undoSpy).toHaveBeenCalledWith(false);
      expect(gameManager.serverSyncManager.serverError).toContain('Permission(s) missing');
    });

    it('redoes instead when a permission error arrives while lastAction is "undo"', () => {
      stateManager.lastAction = 'undo';
      const redoSpy = vi.spyOn(stateManager, 'redo').mockImplementation(() => {});
      vi.spyOn(console, 'warn').mockImplementation(() => {});

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'error', message: 'Permission(s) missing for Y' }) });

      expect(redoSpy).toHaveBeenCalledWith(false);
    });

    it('requests the game instead of reverting on "invalid revision", the server games already replaced the change', () => {
      stateManager.lastAction = 'update';
      const undoSpy = vi.spyOn(stateManager, 'undo').mockImplementation(() => {});
      const sendSpy = vi.spyOn(gameManager.serverSyncManager, 'send').mockReturnValue(true);
      vi.spyOn(console, 'warn').mockImplementation(() => {});

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'error', message: 'invalid revision' }) });

      expect(undoSpy).not.toHaveBeenCalled();
      expect(sendSpy).toHaveBeenCalledWith('request-game');
    });

    it('requests a game-update via after() on "requestUpdate"', () => {
      const afterSpy = vi.spyOn(stateManager, 'after').mockImplementation(async () => {});
      gameManager.serverSyncManager.serverError = 'previous error';

      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'requestUpdate' }) });

      expect(afterSpy).toHaveBeenCalledWith(1, false, 0, 'game-update');
      expect(gameManager.serverSyncManager.serverError).toBe('');
    });

    it('triggers a ui change for an unrecognized message type', () => {
      gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'something-unknown' }) });

      expect(gameManager.triggerUiChange).toHaveBeenCalledWith(false);
    });

    it('does not throw for a "ping" message', () => {
      vi.spyOn(console, 'debug').mockImplementation(() => {});
      expect(() => gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'ping' }) })).not.toThrow();
    });

    it('executes a remote command when the game is server-authoritative', () => {
      gameManager.game.server = true;
      const executeSpy = vi.spyOn(commandManager, 'execute').mockImplementation(() => {});

      gameManager.serverSyncManager.onMessage({
        data: JSON.stringify({ type: 'remoteCommand', payload: { id: 'round.state', parameters: [] } })
      });

      expect(executeSpy).toHaveBeenCalledWith('round.state', true);
    });

    it('ignores a remote command when the game is not server-authoritative and not forced', () => {
      gameManager.game.server = false;
      const executeSpy = vi.spyOn(commandManager, 'execute').mockImplementation(() => {});

      gameManager.serverSyncManager.onMessage({
        data: JSON.stringify({ type: 'remoteCommand', payload: { id: 'round.state', parameters: [], force: false } })
      });

      expect(executeSpy).not.toHaveBeenCalled();
    });
  });

  describe('disconnect', () => {
    it('closes an open websocket and clears permissions', () => {
      const close = vi.fn();
      gameManager.serverSyncManager.ws = { readyState: WebSocket.OPEN, close } as any;
      stateManager.permissions = new Permissions();
      const updateSpy = vi.spyOn(stateManager, 'updatePermissions');

      gameManager.serverSyncManager.disconnect();

      expect(close).toHaveBeenCalled();
      expect(stateManager.permissions).toBeUndefined();
      expect(updateSpy).toHaveBeenCalled();
    });

    it('does not attempt to close an already-closed websocket', () => {
      const close = vi.fn();
      gameManager.serverSyncManager.ws = { readyState: WebSocket.CLOSED, close } as any;

      gameManager.serverSyncManager.disconnect();

      expect(close).not.toHaveBeenCalled();
    });

    it('is a no-op (no throw) when there is no websocket at all', () => {
      gameManager.serverSyncManager.ws = undefined;
      expect(() => gameManager.serverSyncManager.disconnect()).not.toThrow();
    });
  });

  describe('onOpen', () => {
    it('resets connection bookkeeping, restores the backed-up permissions and requests the game state', () => {
      settingsManager.settings.serverCode = 'code1';
      settingsManager.settings.serverSettings = false;
      gameManager.serverSyncManager.connectionTries = 3;
      stateManager.updateBlocked = true;
      gameManager.serverSyncManager.permissionBackup = new Permissions();
      const send = vi.fn();
      const ws = { readyState: WebSocket.OPEN, send } as any;
      gameManager.serverSyncManager.setSocket(ws, 'code1');
      const updateSpy = vi.spyOn(stateManager, 'updatePermissions');

      gameManager.serverSyncManager.onOpen({ target: ws } as any);

      expect(gameManager.serverSyncManager.connectionTries).toBe(0);
      expect(stateManager.updateBlocked).toBe(false);
      expect(stateManager.permissions).toBe(gameManager.serverSyncManager.permissionBackup);
      expect(send).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(send.mock.calls[0][0]);
      expect(sentMessage.type).toBe('request-game');
      expect(updateSpy).toHaveBeenCalled();
      expect(gameManager.triggerUiChange).toHaveBeenCalledWith(false);
    });

    it('also requests settings when serverSettings is enabled', () => {
      settingsManager.settings.serverCode = 'code1';
      settingsManager.settings.serverSettings = true;
      const send = vi.fn();
      const ws = { readyState: WebSocket.OPEN, send } as any;
      gameManager.serverSyncManager.setSocket(ws, 'code1');

      gameManager.serverSyncManager.onOpen({ target: ws } as any);

      expect(send).toHaveBeenCalledTimes(2);
      const secondMessage = JSON.parse(send.mock.calls[1][0]);
      expect(secondMessage.type).toBe('request-settings');
    });

    it('does nothing when the socket is not actually open', () => {
      settingsManager.settings.serverCode = 'code1';
      const send = vi.fn();
      const ws = { readyState: WebSocket.CONNECTING, send } as any;

      gameManager.serverSyncManager.onOpen({ target: ws } as any);

      expect(send).not.toHaveBeenCalled();
    });
  });

  describe('onClose / onError', () => {
    it('onClose marks the game as disconnected and resets permissions', () => {
      gameManager.game.server = true;
      stateManager.updateBlocked = false;
      gameManager.serverSyncManager.serverVersion = '1.2.3';
      const updateSpy = vi.spyOn(stateManager, 'updatePermissions');

      gameManager.serverSyncManager.onClose({} as any);

      expect(gameManager.game.server).toBe(false);
      expect(stateManager.updateBlocked).toBe(true);
      expect(gameManager.serverSyncManager.serverVersion).toBe('');
      expect(stateManager.permissions).toEqual(new Permissions());
      expect(updateSpy).toHaveBeenCalled();
      expect(gameManager.triggerUiChange).toHaveBeenCalledWith(false);
    });

    it('onError marks the game as disconnected and resets permissions', () => {
      gameManager.game.server = true;
      stateManager.updateBlocked = false;

      gameManager.serverSyncManager.onError({} as any);

      expect(gameManager.game.server).toBe(false);
      expect(stateManager.updateBlocked).toBe(true);
      expect(stateManager.permissions).toEqual(new Permissions());
    });
  });
});

describe('StateManager revertLastUndo', () => {
  const stateManager = gameManager.stateManager;

  beforeEach(() => {
    vi.spyOn(storageManager, 'writeGameModel').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'removeLast').mockResolvedValue(undefined);
    vi.spyOn(gameManager, 'triggerUiChange').mockImplementation(() => undefined);
    gameManager.game.figures = [];
    stateManager.undos = [];
    stateManager.redos = [];
    gameManager.historyManager.log = [];
    labelManager.label = { data: { partyAchievements: {}, globalAchievements: {} } };
  });

  afterEach(() => {
    vi.restoreAllMocks();
    labelManager.label = {};
  });

  it('restores the game from the discarded snapshot', () => {
    gameManager.game.round = 1;
    gameManager.game.seed = 42;
    const revision = gameManager.game.revision;
    stateManager.before('test');

    gameManager.game.round = 5;
    gameManager.game.seed = 7;
    stateManager.revertLastUndo();

    expect(gameManager.game.round).toEqual(1);
    expect(gameManager.game.seed).toEqual(42);
    expect(gameManager.game.revision).toEqual(revision);
    expect(stateManager.undos.length).toEqual(0);
  });
});

describe('StateManager server error regressions', () => {
  const stateManager = gameManager.stateManager;
  let character: Character;
  let animations: boolean;
  let animationSpeed: number;
  let autoBackup: number;

  beforeEach(async () => {
    vi.spyOn(storageManager, 'writeGameModel').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    vi.spyOn(storageManager, 'append').mockResolvedValue(undefined as any);
    vi.spyOn(storageManager, 'addBackup').mockImplementation(() => undefined as any);
    vi.spyOn(gameManager, 'triggerUiChange').mockImplementation(() => undefined);
    animations = settingsManager.settings.animations;
    animationSpeed = settingsManager.settings.animationSpeed;
    autoBackup = settingsManager.settings.autoBackup;
    settingsManager.settings.autoBackup = 0;
    labelManager.label = { data: { partyAchievements: {}, globalAchievements: {} } };
    stateManager.undos = [];
    stateManager.redos = [];
    gameManager.historyManager.log = [];
    gameManager.serverSyncManager.ws = undefined;
    stateManager.permissions = undefined;
    stateManager.lastAction = 'update';
    gameManager.game.revision = 0;
    gameManager.game.revisionOffset = 0;
    character = buildCharacter('brute');
    gameManager.game.figures = [character];
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    settingsManager.settings.animations = animations;
    settingsManager.settings.animationSpeed = animationSpeed;
    settingsManager.settings.autoBackup = autoBackup;
    labelManager.label = {};
    document.body.className = '';
    gameManager.game.figures = [];
  });

  async function changes() {
    stateManager.before('a');
    character.health = 9;
    await stateManager.after(0);
    stateManager.before('b');
    character.health = 8;
    await stateManager.after(0);
  }

  function permissionError() {
    gameManager.serverSyncManager.onMessage({ data: JSON.stringify({ type: 'error', message: 'Permission(s) missing' }) });
  }

  it('reverts a rejected redo by undoing it', async () => {
    settingsManager.settings.animations = false;
    await changes();
    stateManager.undo();
    stateManager.undo();
    stateManager.redo();
    expect(character.health).toBe(9);

    permissionError();

    expect(character.health).toBe(10);
  });

  it('reverts a rejected undo by redoing it, even after the animation timeout', async () => {
    vi.useFakeTimers();
    settingsManager.settings.animations = true;
    settingsManager.settings.animationSpeed = 1;
    await changes();
    stateManager.undo();
    expect(character.health).toBe(9);
    vi.advanceTimersByTime(50);

    permissionError();

    expect(character.health).toBe(8);
  });

  it('an unsynced undo restores the effective revision of the snapshot', async () => {
    await changes();
    const snapshot = effectiveRevision(stateManager.undos[stateManager.undos.length - 1]);

    stateManager.undo(false);

    expect(effectiveRevision(gameManager.game)).toBe(snapshot);
  });

  it('an unsynced redo restores the effective revision of the snapshot', async () => {
    await changes();
    stateManager.undo();
    const snapshot = effectiveRevision(stateManager.redos[stateManager.redos.length - 1]);

    stateManager.redo(false);

    expect(effectiveRevision(gameManager.game)).toBe(snapshot);
  });

  it('synced undo and redo keep the effective revisions of the snapshots', async () => {
    await changes();
    const undoSnapshot = effectiveRevision(stateManager.undos[stateManager.undos.length - 1]);
    stateManager.undo();
    expect(effectiveRevision(gameManager.game)).toBe(undoSnapshot);
    const redoSnapshot = effectiveRevision(stateManager.redos[stateManager.redos.length - 1]);
    stateManager.redo();
    expect(effectiveRevision(gameManager.game)).toBe(redoSnapshot);
  });
});

describe('StateManager saveStorage regressions', () => {
  const stateManager = gameManager.stateManager;

  afterEach(() => {
    vi.restoreAllMocks();
    stateManager.storageBlocked = false;
    stateManager.undos = [];
    stateManager.redos = [];
  });

  it('a save requested while another save runs writes the latest state afterwards', async () => {
    let release: () => void = () => {};
    const written: number[] = [];
    vi.spyOn(storageManager, 'writeArray').mockImplementation(async (store: string, objects: any[]) => {
      if (store === 'undo') {
        written.push(objects.length);
        if (written.length === 1) {
          await new Promise<void>((resolve) => (release = resolve));
        }
      }
    });
    stateManager.undos = [{} as any];
    stateManager.redos = [];

    const first = stateManager.saveStorage();
    stateManager.undos = [{} as any, {} as any];
    await stateManager.saveStorage();
    release();
    await first;

    expect(written).toEqual([1, 2]);
    expect(stateManager.storageBlocked).toBe(false);
  });

  it('stops a running save once storage gets blocked and keeps the block', async () => {
    let release: () => void = () => {};
    const stores: string[] = [];
    vi.spyOn(storageManager, 'writeArray').mockImplementation(async (store: string) => {
      stores.push(store);
      if (stores.length === 1) {
        await new Promise<void>((resolve) => (release = resolve));
      }
    });

    const running = stateManager.saveStorage();
    await stateManager.saveStorage();
    stateManager.storageBlocked = true;
    release();
    await running;

    expect(stores).toEqual(['undo']);
    expect(stateManager.storageBlocked).toBe(true);
  });

  it('appends a new undo snapshot instead of rewriting the stores', async () => {
    const db = storageManager.db;
    storageManager.db = {} as any;
    const writeArray = vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    const append = vi.spyOn(storageManager, 'append').mockResolvedValue(undefined);
    const trim = vi.spyOn(storageManager, 'trim').mockResolvedValue(undefined);
    const clear = vi.spyOn(storageManager, 'clear').mockResolvedValue(undefined);
    vi.spyOn(gameManager.historyManager, 'addLog').mockImplementation(() => undefined);
    const maxUndo = settingsManager.settings.maxUndo;
    settingsManager.settings.maxUndo = 2;
    try {
      stateManager.undos = [{ revision: 1 } as any, { revision: 2 } as any];
      stateManager.redos = [{ revision: 5 } as any];

      stateManager.addToUndo(['test']);
      await vi.waitFor(() => expect(clear).toHaveBeenCalledWith('redo'));

      expect(writeArray).not.toHaveBeenCalled();
      expect(append).toHaveBeenCalledTimes(1);
      expect(append.mock.calls[0][0]).toBe('undo');
      expect(append.mock.calls[0][1]).toBe(stateManager.undos[1]);
      expect(trim).toHaveBeenCalledWith('undo', 2, []);
      expect(stateManager.undos.length).toBe(2);
    } finally {
      settingsManager.settings.maxUndo = maxUndo;
      storageManager.db = db;
    }
  });

  it('does not save while storage is blocked on purpose', async () => {
    const write = vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    stateManager.storageBlocked = true;

    await stateManager.saveStorage();

    expect(write).not.toHaveBeenCalled();
  });
});

describe('StateManager missing edition data', () => {
  const stateManager = gameManager.stateManager;
  let editionData: EditionData[];

  function storedModel(): GameModel {
    const model = new Game().toModel();
    model.edition = 'gh';
    model.scenario = new GameScenarioModel('20', 'fh', undefined, false, '', [1]);
    return model;
  }

  beforeEach(() => {
    editionData = gameManager.editionManager.editionData;
    gameManager.editionManager.editionData = [
      Object.assign(new EditionData('gh', [], [], [], [], [], []), { url: './assets/data/gh.json' })
    ];
    gameManager.editionManager.failedEditionDataUrls = ['./assets/data/fh.json'];
    vi.spyOn(storageManager, 'readAll').mockResolvedValue([]);
    vi.spyOn(gameManager, 'triggerUiChange').mockImplementation(() => undefined);
    labelManager.label = { data: { partyAchievements: {}, globalAchievements: {} } };
    gameManager.game.scenario = undefined;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    gameManager.editionManager.editionData = editionData;
    gameManager.editionManager.failedEditionDataUrls = [];
    labelManager.label = {};
    settingsManager.settings.serverUrl = undefined;
    settingsManager.settings.serverPort = undefined;
    settingsManager.settings.serverCode = undefined;
    stateManager.missingEditions = [];
    gameManager.game.scenario = undefined;
    gameManager.randomManager.previewOutsideChanges = false;
  });

  it('only reports editions of the game whose data failed to load', () => {
    const model = storedModel();
    model.sections = [new GameScenarioModel('20.1', 'fh', undefined, false, '', [])];
    expect(stateManager.missingEditionData(model)).toEqual(['fh']);
    gameManager.editionManager.failedEditionDataUrls = [];
    expect(stateManager.missingEditionData(model)).toEqual([]);
  });

  it('holds back the stored game without saving or connecting until loading anyway', async () => {
    vi.spyOn(storageManager, 'readGameModel').mockResolvedValue(storedModel());
    const writeGame = vi.spyOn(storageManager, 'writeGameModel').mockResolvedValue(undefined);
    const writeArray = vi.spyOn(storageManager, 'writeArray').mockResolvedValue(undefined);
    const connect = vi.spyOn(gameManager.serverSyncManager, 'connect').mockImplementation(() => undefined);
    settingsManager.settings.serverUrl = 'localhost';
    settingsManager.settings.serverPort = 8080;
    settingsManager.settings.serverCode = 'code';
    settingsManager.settings.serverAutoconnect = true;

    await stateManager.init();
    expect(stateManager.missingEditions).toEqual(['fh']);
    expect(gameManager.game.scenario).toBeUndefined();
    expect(connect).not.toHaveBeenCalled();

    stateManager.saveLocal();
    await stateManager.saveStorage();
    expect(writeGame).not.toHaveBeenCalled();
    expect(writeArray).not.toHaveBeenCalled();

    stateManager.loadWithMissingEditions();
    expect(stateManager.missingEditions).toEqual([]);
    expect(gameManager.game.scenario?.index).toBe('20');
    expect(connect).toHaveBeenCalled();
  });

  it('loads the stored game when no edition data failed to load', async () => {
    gameManager.editionManager.failedEditionDataUrls = [];
    vi.spyOn(storageManager, 'readGameModel').mockResolvedValue(storedModel());

    await stateManager.init();
    expect(stateManager.missingEditions).toEqual([]);
    expect(gameManager.game.scenario?.index).toBe('20');
  });
});

describe('StateManager reset and server handlers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    settingsManager.settings.serverUrl = undefined;
    settingsManager.settings.serverPort = undefined;
    settingsManager.settings.serverCode = undefined;
    gameManager.serverSyncManager.ws = undefined;
  });

  it('resets the shared game in place', () => {
    vi.spyOn(storageManager, 'addBackup').mockImplementation(() => undefined as any);
    vi.spyOn(storageManager, 'clear').mockResolvedValue(undefined as any);
    const game = gameManager.game;
    game.revision = 7;
    game.round = 3;
    game.playSeconds = 100;
    gameManager.stateManager.reset();
    expect(gameManager.stateManager.game).toBe(game);
    expect(gameManager.scenarioManager.game).toBe(game);
    expect(game.revision).toBe(7);
    expect(game.round).toBe(0);
    expect(game.playSeconds).toBe(0);
  });

  it('calls the websocket handlers on the manager', () => {
    const sockets: any[] = [];
    vi.stubGlobal(
      'WebSocket',
      Object.assign(
        function (this: any) {
          sockets.push(this);
        },
        { OPEN: 1, CLOSED: 3 }
      )
    );
    settingsManager.settings.serverUrl = 'localhost';
    settingsManager.settings.serverPort = 8080;
    settingsManager.settings.serverCode = 'code';
    const manager = gameManager.serverSyncManager;
    manager.connect();
    const onMessage = vi.spyOn(manager, 'onMessage').mockImplementation(function (this: any) {
      expect(this).toBe(manager);
    });
    sockets[0].onmessage({ data: '{}' });
    expect(onMessage).toHaveBeenCalled();
  });
});
