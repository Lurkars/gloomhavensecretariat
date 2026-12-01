import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { detectType, migrate, migrateBrowserStorage, MIGRATION_VERSION } from 'src/app/game/migration/Migration';
import { MigrationStorage, normalizeDataDump, undoInfosToLog } from 'src/app/game/migration/StorageMigration';
import { DATA_VERSION } from 'src/app/game/model/DataVersion';
import { Game } from 'src/app/game/model/Game';

const CONCLUDED = 1 << 10;

function editionData(): any[] {
  return [
    {
      edition: 'fh',
      extends: [],
      characters: [
        { name: 'blinkblade', edition: 'fh', identities: ['fast', 'slow'] },
        { name: 'drifter', edition: 'fh', unlockEvent: 'summer-road:SR-02' }
      ],
      items: [
        { id: 245, edition: 'fh', specialFh: 'A' },
        { id: 1, edition: 'fh' }
      ],
      personalQuests: [
        {
          cardId: '581',
          requirements: [{ counter: 5, checkbox: ['a', 'b', 'c', 'd', 'e', 'f'] }]
        },
        {
          cardId: '582',
          requirements: [{ counter: 1 }, { counter: 1, autotrack: 'scenario:10|11' }]
        }
      ],
      sections: [{ index: '26.4', edition: 'fh', random: true, unlocks: ['111'] }],
      scenarios: [{ index: '1', edition: 'fh', rewards: { events: ['summer-road:SR-03'] } }],
      events: [
        { cardId: 'SR-01', edition: 'fh', type: 'summer-road', options: [{ outcomes: [{ attack: {} }] }] },
        { cardId: 'SR-02', edition: 'fh', type: 'summer-road', options: [] },
        { cardId: 'SR-03', edition: 'fh', type: 'summer-road', options: [] }
      ],
      campaign: { events: { 'summer-road': ['SR-01'] } },
      label: {
        en: { partyAchievements: { 'first-steps': 'First Steps' }, campaignSticker: { 'blue-well': 'Blue Well' } },
        de: { partyAchievements: { 'first-steps': 'Erste Schritte' } }
      }
    }
  ];
}

function legacyGame(): any {
  return {
    revision: 5,
    revisionOffset: 0,
    edition: 'fh',
    seed: 42,
    figures: ['fh-blinkblade', 'fh-frozen-corpse-65', 'objective-uuid'],
    characters: [
      {
        name: 'blinkblade',
        edition: 'fh',
        identity: 0,
        tags: [],
        summons: [{ name: 'summon', uuid: undefined }],
        attackModifierDeck: { current: -1, cards: ['minus1'], disgarded: [0], revealed: [] },
        progress: {
          personalQuest: '581',
          personalQuestProgress: [3],
          items: [
            { name: '245', edition: 'fh' },
            { name: '1', edition: 'fh' }
          ]
        }
      }
    ],
    monsters: [{ name: 'frozen-corpse-65', edition: 'fh', entities: [] }],
    objectives: [{ uuid: 'objective-uuid', id: 2, name: 'Altar', health: 3, maxHealth: 5, escort: false, initiative: 99 }],
    disgardedScenarioRules: [{ edition: 'fh', scenario: '1', index: 0, section: false }],
    monsterAttackModifierDeck: { current: -1, cards: ['success'], disgarded: [], revealed: [] },
    finish: { calenderSectionManual: [1, 2] },
    lootDeck: { current: -1, cards: [{ type: 'money', value4P: 3, value3P: 3, value2P: 3 }] },
    lootDeckEnhancements: [{ type: 'hide', value: '%game.loot.player.3-4% +1/%game.loot.player.2% +2' }],
    unlockedCharacters: ['drifter'],
    party: {
      id: 0,
      name: 'Party',
      edition: 'fh',
      campaignMode: true,
      achievements: 'First Steps\nunknown',
      achievementsList: ['!Erste Schritte'],
      campaignStickers: ['Blue Well'],
      manualScenarios: [{ index: '111', edition: 'fh' }],
      conclusions: [],
      scenarios: [{ index: '1', edition: 'fh' }],
      eventCards: [{ edition: 'fh', type: 'summer-road', cardId: 'SR-01' }],
      retirements: [
        {
          name: 'banner-spear',
          edition: 'fh',
          tags: ['fh-pq-581-migration', 'pq-scenario-chain-migration'],
          progress: { personalQuest: '582', personalQuestProgress: [1, 1] }
        }
      ],
      townGuardDeck: { current: -1, cards: ['wreck', 'scenario-reward-55-0'], discarded: [], revealed: [] }
    }
  };
}

describe('Migration', () => {
  it('migrates to the data version of the app', () => {
    expect(MIGRATION_VERSION).toBe(DATA_VERSION);
  });

  describe('detectType', () => {
    it('detects games, settings, characters and data dumps', () => {
      expect(detectType({ revision: 1 })).toBe('game');
      expect(detectType({ zoom: 100 })).toBe('settings');
      expect(detectType({ game: {}, settings: {} })).toBe('dump');
      expect(detectType({ 'ghs-game': '{}', 'ghs-undo-1': '[]' })).toBe('dump');
      expect(detectType({ name: 'brute', edition: 'gh', level: 1, progress: {} })).toBe('character');
      expect(detectType([])).toBe('unknown');
      expect(detectType({ foo: 'bar' })).toBe('unknown');
    });
  });

  describe('settings', () => {
    it('migrates renamed and inverted settings', () => {
      const result = migrate(
        {
          zoom: 100,
          disableAnimations: true,
          disableArtwork: false,
          serverPassword: 'secret',
          combineSummonAction: false,
          treasuresLootItem: false,
          treasuresLootScenario: true,
          fhStyle: true
        },
        []
      );
      expect(result.type).toBe('settings');
      expect(result.data).toEqual({
        zoom: 100,
        animations: false,
        serverCode: 'secret',
        combineInteractiveAbilities: false,
        drawRandomItem: false,
        fhStyle: true,
        theme: 'fh',
        version: MIGRATION_VERSION
      });
    });

    it('keeps current settings untouched', () => {
      const settings = { zoom: 100, disableAnimations: true, version: MIGRATION_VERSION };
      const result = migrate(settings, []);
      expect(result.migrated).toBe(false);
      expect(result.data).toEqual({ zoom: 100, disableAnimations: true, version: MIGRATION_VERSION });
    });
  });

  describe('game', () => {
    it('migrates all legacy game state', () => {
      const result = migrate(legacyGame(), editionData(), { events: true });
      const model = result.data;
      expect(result.type).toBe('game');
      expect(result.migrated).toBe(true);
      expect(model.version).toBe(MIGRATION_VERSION);

      // objectives
      expect(model.objectives).toBeUndefined();
      expect(model.objectiveContainers.length).toBe(1);
      expect(model.objectiveContainers[0]).toMatchObject({ uuid: 'objective-uuid', name: 'Altar', health: 5 });
      expect(model.objectiveContainers[0].entities[0]).toMatchObject({ number: 2, health: 3, maxHealth: 5 });
      expect(model.figures).toEqual(['fh-blinkblade', 'fh-frozen-corpse-scenario-65', 'objective-objective-uuid']);
      expect(model.monsters[0].name).toBe('frozen-corpse-scenario-65');

      // renamed fields and ids
      expect(model.disgardedScenarioRules).toBeUndefined();
      expect(model.discardedScenarioRules.length).toBe(1);
      expect(model.monsterAttackModifierDeck.cards).toEqual(['tg-success']);
      expect(model.party.townGuardDeck.cards).toEqual(['tg-wreck', 'fh-tg-add-plus50-algox']);
      expect(model.finish).toEqual({ calendarSectionManual: [1, 2] });
      expect(model.unlockedCharacters).toEqual(['fh:drifter']);

      // loot
      expect(model.lootDeck.cards[0].cardId).toBe(1379);
      expect(model.lootDeckEnhancements[0]).toMatchObject({ value4P: 1, value3P: 1, value2P: 2, cardId: 1396, value: undefined });

      // characters
      const character = model.characters[0];
      expect(character.summons[0].uuid).toBeTruthy();
      expect(character.attackModifierDeck.discarded).toEqual([0]);
      expect(character.attackModifierDeck.disgarded).toBeUndefined();
      expect(character.progress.personalQuestProgress).toEqual([3]);
      expect(character.identity).toBe(1);
      expect(character.tags).toEqual([]);
      expect(character.progress.items).toEqual([{ name: '1', edition: 'fh' }]);
      expect(model.party.specialItems).toEqual([{ name: '245', edition: 'fh' }]);

      // retired character was migrated before, only the tags get removed
      expect(model.party.retirements[0].progress.personalQuestProgress).toEqual([1, 1]);
      expect(model.party.retirements[0].tags).toEqual([]);

      // party
      expect(model.party.achievements).toBeUndefined();
      expect(model.party.achievementsList).toEqual(['!first-steps', 'first-steps', 'unknown']);
      expect(model.party.campaignStickers).toEqual(['blue-well']);
      expect(model.party.manualScenarios).toEqual([]);
      expect(model.party.conclusions).toEqual([{ index: '26.4', edition: 'fh', group: undefined }]);
      expect(model.party.eventCards[0].attack).toBe(true);
      // SR-01 drawn before, SR-02 unlocked by character, SR-03 scenario reward
      expect([...model.party.eventDecks['summer-road']].sort()).toEqual(['SR-01', 'SR-02', 'SR-03']);
    });

    it('is deterministic', () => {
      expect(JSON.stringify(migrate(legacyGame(), editionData(), { events: true }).data)).toEqual(
        JSON.stringify(migrate(legacyGame(), editionData(), { events: true }).data)
      );
    });

    it('migrates scenario chain progress of personal quests without the migration tag', () => {
      const model = legacyGame();
      model.characters[0].progress = { personalQuest: '582', personalQuestProgress: [1, 1] };
      const result = migrate(model, editionData());
      expect(result.data.characters[0].progress.personalQuestProgress).toEqual([1, 1 | CONCLUDED]);
    });

    it('corrects the id of the first metal loot card', () => {
      const model = legacyGame();
      model.lootDeck.cards = [
        { type: 'lumber', cardId: 1408, value4P: 1, value3P: 1, value2P: 1 },
        { type: 'metal', cardId: 1408, value4P: 1, value3P: 2, value2P: 2 },
        { type: 'metal', value4P: 1, value3P: 2, value2P: 2 }
      ];
      model.party.lootDeckEnhancements = [{ type: 'metal', cardId: 1408, value4P: 1, value3P: 2, value2P: 2 }];
      const result = migrate(model, editionData());
      expect(result.data.lootDeck.cards.map((loot: any) => loot.cardId)).toEqual([1408, 1409, 1410]);
      expect(result.data.party.lootDeckEnhancements[0].cardId).toBe(1409);
    });

    it('builds no event decks unless enabled', () => {
      const result = migrate(legacyGame(), editionData(), { events: false });
      expect(result.data.party.eventDecks).toBeUndefined();
    });

    it('migrates the legacy RPG talent layout', () => {
      const model = { revision: 1, characters: [{ name: 'test', edition: 'rpg', tags: [], progress: { rpg: { talents: [] } } }] };
      const names = ['active1', 'active2', 'passive1', 'passive2'];
      model.characters[0].progress.rpg.talents = names.map((name) => ({ name })) as any;
      const result = migrate(model, []);
      expect(result.data.characters[0].progress.rpg.talents.map((power: any) => power.name)).toEqual([
        'active1',
        'active2',
        '',
        'passive1',
        'passive2'
      ]);
    });

    it('keeps current games untouched', () => {
      const model = legacyGame();
      model.version = MIGRATION_VERSION;
      const result = migrate(model, editionData());
      expect(result.migrated).toBe(false);
      expect(result.data.objectives).toBeDefined();
    });

    it('can be loaded by the app', () => {
      settingsManager.settings.gameClockMerge = false;
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const game = new Game();
      const model = Object.assign(new Game().toModel(), migrate(legacyGame(), editionData()).data);
      model.party = Object.assign(JSON.parse(JSON.stringify(new Game().party)), model.party);
      expect(() => game.fromModel(model)).not.toThrow();
      expect(game.party.achievementsList).toEqual(['!first-steps', 'first-steps', 'unknown']);
      vi.restoreAllMocks();
    });
  });

  describe('character', () => {
    it('migrates an exported character', () => {
      const character = legacyGame().characters[0];
      character.level = 1;
      const result = migrate(character, editionData());
      expect(result.type).toBe('character');
      expect(result.data.identity).toBe(1);
      expect(result.data.progress.personalQuestProgress).toEqual([3]);
      expect(result.data.tags).toEqual([]);
    });
  });

  describe('undo infos', () => {
    const snapshot = (revision: number, revisionOffset: number = 0) => ({ revision, revisionOffset }) as any;

    it('binds undo infos to the revisions of the undo/redo snapshots', () => {
      const undos = [snapshot(1), snapshot(4, 2)];
      const redos = [snapshot(5), snapshot(4)];
      const log = undoInfosToLog([['a'], ['b'], ['c'], ['d']], undos, redos, { revision: 3, revisionOffset: 0 });
      expect(log.map((entry) => [entry.revision, entry.info[0]])).toEqual([
        [1, 'a'],
        [2, 'b'],
        [3, 'c'],
        [4, 'd']
      ]);
      expect(log.every((entry) => entry.type === 'update' && !entry.timestamp)).toBe(true);

      gameManager.game.revision = 3;
      gameManager.stateManager.undos = undos;
      gameManager.stateManager.redos = redos;
      gameManager.historyManager.log = log;
      expect(gameManager.historyManager.undoInfo(0)[0]).toBe('a');
      expect(gameManager.historyManager.undoInfo(1)[0]).toBe('b');
      expect(gameManager.historyManager.redoInfo(0)[0]).toBe('c');
      expect(gameManager.historyManager.redoInfo(1)[0]).toBe('d');
      gameManager.stateManager.undos = [];
      gameManager.stateManager.redos = [];
      gameManager.historyManager.log = [];
    });

    it('handles padded (missing) and surplus infos and marks server infos', () => {
      const undos = [snapshot(1), snapshot(2)];
      expect(undoInfosToLog([['b']], undos, [], { revision: 3, revisionOffset: 0 }).map((e) => [e.revision, e.info])).toEqual([
        [1, []],
        [2, ['b']]
      ]);
      const log = undoInfosToLog([['x'], [], ['serverSync', 'c']], undos, [], { revision: 3, revisionOffset: 0 });
      expect(log.length).toBe(2);
      expect(log[0]).toMatchObject({ revision: 1, info: [] });
      expect(log[1]).toMatchObject({ revision: 2, server: true, info: ['serverSync', 'c'] });
    });
  });

  describe('data dump', () => {
    it('normalizes local storage dumps with chunks', () => {
      const dump = normalizeDataDump({
        'ghs-game': JSON.stringify({ revision: 2 }),
        'ghs-undo': JSON.stringify([{ revision: 0 }]),
        'ghs-undo-1': JSON.stringify([{ revision: 1 }]),
        'ghs-game-backup-1': JSON.stringify({ revision: 0 }),
        errorLog: []
      });
      expect(dump).toEqual({
        game: { revision: 2 },
        undo: [{ revision: 0 }, { revision: 1 }],
        'game-backup': [{ revision: 0 }],
        errorLog: []
      });
    });

    it('migrates settings, game and undo snapshots and converts undo infos into the log', () => {
      const result = migrate(
        {
          game: { revision: 2, disgardedScenarioRules: [] },
          settings: { zoom: 100, disableColumns: true },
          undo: [{ revision: 1 }],
          'undo-infos': [['a'], ['b']],
          'game-backup': [{ revision: 0 }]
        },
        []
      );
      expect(result.type).toBe('dump');
      expect(result.data.game).toEqual({ revision: 2, version: MIGRATION_VERSION });
      expect(result.data.settings).toMatchObject({ columns: false, version: MIGRATION_VERSION });
      expect(result.data.undo).toEqual([{ revision: 1, version: MIGRATION_VERSION }]);
      expect(result.data.log.map((entry: any) => entry.info)).toEqual([['b']]);
      expect(result.data['undo-infos']).toBeUndefined();
      expect(result.data['game-backup']).toEqual([{ revision: 0 }]);
    });
  });

  describe('browser storage', () => {
    function fakeStorage(stores: Record<string, any>): MigrationStorage {
      return {
        read: async (store: string) => stores[store],
        readAll: async (store: string) => stores[store] || [],
        write: async (store: string, key: string | undefined, object: any) => {
          if (key) {
            stores[store] = object;
          } else {
            stores[store] = [...(stores[store] || []), object];
          }
        },
        writeArray: async (store: string, objects: any[]) => {
          stores[store] = objects;
        },
        clear: async (store: string) => {
          delete stores[store];
        }
      };
    }

    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it('does nothing for current data', async () => {
      const stores = { game: { revision: 1, version: MIGRATION_VERSION }, settings: { zoom: 100, version: MIGRATION_VERSION } };
      expect(await migrateBrowserStorage(fakeStorage(stores), true, [])).toBeUndefined();
    });

    it('migrates stored data in place and returns the original game as backup', async () => {
      const stores: Record<string, any> = {
        game: { revision: 2, disgardedScenarioRules: [] },
        undo: [{ revision: 1 }],
        'undo-infos': [['a']]
      };
      const result = await migrateBrowserStorage(fakeStorage(stores), true, []);
      expect(result?.backup).toEqual({ revision: 2, disgardedScenarioRules: [] });
      expect(stores['game']).toEqual({ revision: 2, version: MIGRATION_VERSION });
      expect(stores['undo']).toEqual([{ revision: 1, version: MIGRATION_VERSION }]);
      expect(stores['log'].map((entry: any) => entry.info)).toEqual([['a']]);
      expect(stores['undo-infos']).toBeUndefined();
    });

    it('moves data of the former local storage into the IndexedDB', async () => {
      localStorage.setItem('ghs-game', JSON.stringify({ revision: 3 }));
      localStorage.setItem('ghs-settings', JSON.stringify({ zoom: 100 }));
      localStorage.setItem('ghs-game-backup-1', JSON.stringify({ revision: 1 }));
      const stores: Record<string, any> = {};
      await migrateBrowserStorage(fakeStorage(stores), true, []);
      expect(stores['game']).toEqual({ revision: 3, version: MIGRATION_VERSION });
      expect(stores['settings']).toMatchObject({ zoom: 100, version: MIGRATION_VERSION });
      expect(stores['game-backup']).toEqual([{ revision: 1 }]);
      expect(localStorage.getItem('ghs-game')).toBeNull();
      expect(localStorage.getItem('ghs-game-backup-1')).toBeNull();
    });
  });
});
