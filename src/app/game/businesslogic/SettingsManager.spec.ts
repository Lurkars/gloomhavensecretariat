import { gameManager, labelManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { EditionData } from 'src/app/game/model/data/EditionData';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { Settings } from 'src/app/game/model/Settings';

// SettingsManager also covers init()/loadSettings()/apply() (DOM/fetch/IndexedDB-backed I/O)
// and the label-loading pipeline. This spec sticks to the small, clearly-scoped pure/near-pure
// helpers: setSettings, the spoiler/edition list helpers, isObject/merge,
// getEditionByUrl, and the label lookup helpers.

describe('SettingsManager', () => {
  beforeEach(() => {
    settingsManager.settings = new Settings();
    gameManager.editionManager.editionData = [];
  });

  describe('loadEditionData', () => {
    afterEach(() => {
      vi.restoreAllMocks();
      gameManager.editionManager.failedEditionDataUrls = [];
    });

    it('tracks edition data urls that failed to load until they load', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => {});
      vi.spyOn(labelManager, 'loadEditionLabel').mockImplementation(() => {});
      const fetchSpy = vi.spyOn(window, 'fetch').mockRejectedValue(new Error('offline'));
      expect(await gameManager.editionManager.loadEditionData('./assets/data/fh.json')).toBeUndefined();
      expect(await gameManager.editionManager.loadEditionData('./assets/data/fh.json')).toBeUndefined();
      expect(gameManager.editionManager.failedEditionDataUrls).toEqual(['./assets/data/fh.json']);

      fetchSpy.mockResolvedValue({ ok: true, json: () => Promise.resolve({ edition: 'fh' }) } as Response);
      expect((await gameManager.editionManager.loadEditionData('./assets/data/fh.json'))?.edition).toBe('fh');
      expect(gameManager.editionManager.failedEditionDataUrls).toEqual([]);
    });
  });

  describe('updateLocale / initHelp', () => {
    const response = (data: any) => ({ ok: true, json: () => Promise.resolve(data) }) as Response;

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('keeps the labels of the latest locale update when an older one finishes later', async () => {
      let resolveOld: (value: Response) => void = () => {};
      vi.spyOn(window, 'fetch').mockImplementation((input: RequestInfo | URL) =>
        input.toString().endsWith('/de.json')
          ? new Promise<Response>((resolve) => (resolveOld = resolve))
          : Promise.resolve(response({ help: 'Help' }))
      );

      const old = settingsManager.updateLocale('de');
      await settingsManager.updateLocale('en');
      labelManager.merge(labelManager.label, true, { help: { topic: { undo: { '': 'Undo' } } } });
      resolveOld(response({ help: 'Hilfe' }));
      await old;

      expect(labelManager.label.help.topic.undo['']).toBe('Undo');
      expect(labelManager.getLabel('help')).toBe('Help');
    });

    it('loads the settings and labels for the help without edition data and game', async () => {
      vi.spyOn(storageManager, 'init').mockRejectedValue(new Error('no storage'));
      vi.spyOn(storageManager, 'read').mockRejectedValue(new Error('no storage'));
      const stateInit = vi.spyOn(gameManager.stateManager, 'init');
      const fetchSpy = vi
        .spyOn(window, 'fetch')
        .mockImplementation((input: RequestInfo | URL) =>
          Promise.resolve(
            input.toString().endsWith('/en.json')
              ? response({ help: 'Help' })
              : ({ ok: false, json: () => Promise.reject(new Error('not found')) } as Response)
          )
        );

      await settingsManager.initHelp();

      expect(labelManager.getLabel('help')).toBe('Help');
      expect(fetchSpy.mock.calls.map(([input]) => input.toString()).filter((url) => url.includes('/assets/data/'))).toEqual([]);
      expect(gameManager.editionManager.editionData).toEqual([]);
      expect(stateInit).not.toHaveBeenCalled();
    });
  });

  describe('apply maxLog / maxUndo', () => {
    it('does not allow a log shorter than the undo history', async () => {
      settingsManager.settings.maxUndo = 100;
      settingsManager.settings.maxLog = 50;
      await settingsManager.apply('maxLog', 50);
      expect(settingsManager.settings.maxLog).toBe(100);
    });

    it('raises the log length together with the undo history', async () => {
      settingsManager.settings.maxLog = 1000;
      settingsManager.settings.maxUndo = 2000;
      await settingsManager.apply('maxUndo', 2000);
      expect(settingsManager.settings.maxLog).toBe(2000);
    });

    it('accepts -1 as unlimited log and normalizes other negative values to it', async () => {
      settingsManager.settings.maxUndo = 100;
      settingsManager.settings.maxLog = -1;
      await settingsManager.apply('maxLog', -1);
      expect(settingsManager.settings.maxLog).toBe(-1);
      await settingsManager.apply('maxUndo', 100);
      expect(settingsManager.settings.maxLog).toBe(-1);
      settingsManager.settings.maxLog = -5;
      await settingsManager.apply('maxLog', -5);
      expect(settingsManager.settings.maxLog).toBe(-1);
    });

    it('keeps a longer log untouched', async () => {
      settingsManager.settings.maxUndo = 100;
      settingsManager.settings.maxLog = 500;
      await settingsManager.apply('maxUndo', 100);
      expect(settingsManager.settings.maxLog).toBe(500);
    });
  });

  describe('setSettings', () => {
    it('fills in default editions when none are set', () => {
      const settings = new Settings();
      settings.editions = [];
      settingsManager.setSettings(settings);
      expect(settingsManager.settings.editions).toEqual(settingsManager.defaultEditions);
    });

    it('sorts spoilers case-insensitively', () => {
      const settings = new Settings();
      settings.spoilers = ['banana', 'Apple', 'cherry'];
      settingsManager.setSettings(settings);
      expect(settingsManager.settings.spoilers).toEqual(['Apple', 'banana', 'cherry']);
    });
  });

  describe('addSpoiler / removeSpoiler / removeAllSpoilers', () => {
    it('adds a spoiler once and keeps the list sorted', () => {
      settingsManager.addSpoiler('zebra');
      settingsManager.addSpoiler('apple');
      expect(settingsManager.settings.spoilers).toEqual(['apple', 'zebra']);
    });

    it('does not add a duplicate spoiler', () => {
      settingsManager.addSpoiler('zebra');
      settingsManager.addSpoiler('zebra');
      expect(settingsManager.settings.spoilers).toEqual(['zebra']);
    });

    it('removeSpoiler drops an existing entry', () => {
      settingsManager.settings.spoilers = ['a', 'b'];
      settingsManager.removeSpoiler('a');
      expect(settingsManager.settings.spoilers).toEqual(['b']);
    });

    it('removeAllSpoilers clears the list', () => {
      settingsManager.settings.spoilers = ['a', 'b'];
      settingsManager.removeAllSpoilers();
      expect(settingsManager.settings.spoilers).toEqual([]);
    });
  });

  describe('addEdition / removeEdition', () => {
    it('adds an edition once', () => {
      settingsManager.settings.editions = [];
      settingsManager.addEdition('gh');
      settingsManager.addEdition('gh');
      expect(settingsManager.settings.editions).toEqual(['gh']);
    });

    it('removes an edition', () => {
      settingsManager.settings.editions = ['gh', 'fh'];
      settingsManager.removeEdition('gh');
      expect(settingsManager.settings.editions).toEqual(['fh']);
    });
  });

  describe('forteller links', () => {
    const fhData = (forteller: string | undefined) =>
      new EditionData('fh', [], [], [], [Object.assign(new ScenarioData(), { index: '1', edition: 'fh', forteller })], [], []);

    it('reduces a pasted node link to the campaign link', () => {
      settingsManager.setFortellerLink('fh', ' https://forteller.gg/play/frosthaven/abc123/RbvYcRDNbBIseOVVtfjkGj?x=1 ');
      expect(settingsManager.settings.fortellerLinks['fh']).toBe('https://forteller.gg/play/frosthaven/abc123');
    });

    it('removes the link when cleared', () => {
      settingsManager.setFortellerLink('fh', 'https://forteller.gg/play/frosthaven/abc123/');
      expect(settingsManager.settings.fortellerLinks['fh']).toBe('https://forteller.gg/play/frosthaven/abc123');
      settingsManager.setFortellerLink('fh', '  ');
      expect(settingsManager.settings.fortellerLinks['fh']).toBeUndefined();
    });

    it('builds node links only with campaign link and node id', () => {
      expect(gameManager.editionManager.fortellerLink('fh', 'node')).toBeUndefined();
      settingsManager.settings.fortellerLinks = { fh: 'https://forteller.gg/play/frosthaven/abc123' };
      expect(gameManager.editionManager.fortellerLink('fh', undefined)).toBeUndefined();
      expect(gameManager.editionManager.fortellerLink('gh', 'node')).toBeUndefined();
      expect(gameManager.editionManager.fortellerLink('fh', 'node')).toBe('https://forteller.gg/play/frosthaven/abc123/node');
    });

    it('detects editions with forteller data', () => {
      gameManager.editionManager.editionData = [fhData(undefined)];
      expect(gameManager.editionManager.hasForteller('fh')).toBe(false);
      gameManager.editionManager.editionData = [fhData('node')];
      expect(gameManager.editionManager.hasForteller('fh')).toBe(true);
      expect(gameManager.editionManager.hasForteller('gh')).toBe(false);
      gameManager.editionManager.editionData.push(new EditionData('gh', [], [], [], [], [], []));
      settingsManager.settings.editions = ['fh', 'gh'];
      expect(gameManager.editionManager.fortellerEditions()).toEqual(['fh']);
    });
  });

  describe('automaticTheme', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    function fhStyleCalls(edition: string, previousEdition: string | undefined): unknown[] {
      settingsManager.settings.automaticTheme = true;
      settingsManager.settings.theme = 'modern';
      const set = vi.spyOn(settingsManager, 'set').mockResolvedValue();
      settingsManager.automaticTheme(edition, previousEdition);
      const calls = set.mock.calls.filter((call) => call[0] === 'fhStyle').map((call) => call[1]);
      set.mockRestore();
      return calls;
    }

    it('enables fh style for fh, gh2e and rpg', () => {
      expect(fhStyleCalls('fh', 'gh')).toEqual([true]);
      expect(fhStyleCalls('gh2e', 'gh')).toEqual([true]);
      expect(fhStyleCalls('rpg', 'gh')).toEqual([true]);
    });

    it('disables fh style when leaving rpg for a non fh style edition', () => {
      expect(fhStyleCalls('gh', 'rpg')).toEqual([false]);
    });

    it('leaves fh style untouched between non fh style editions', () => {
      expect(fhStyleCalls('jotl', 'gh')).toEqual([]);
    });
  });

  describe('isObject', () => {
    it('is true for plain objects, false for arrays/null/primitives', () => {
      expect(labelManager.isObject({})).toBe(true);
      expect(labelManager.isObject([])).toBe(false);
      expect(labelManager.isObject(null)).toBeFalsy();
      expect(labelManager.isObject('x')).toBe(false);
    });
  });

  describe('merge', () => {
    it('merges nested objects and concatenates duplicate array values into a set', () => {
      const target = { a: 1, list: [1, 2], nested: { x: 1 } };
      const result = labelManager.merge(target, false, { a: 2, list: [2, 3], nested: { y: 2 } });
      expect(result.a).toEqual(1); // overwrite=false keeps existing scalar
      expect(result.list).toEqual([1, 2, 3]);
      expect(result.nested).toEqual({ x: 1, y: 2 });
    });

    it('overwrites scalars when overwrite is true', () => {
      const target = { a: 1 };
      const result = labelManager.merge(target, true, { a: 2 });
      expect(result.a).toEqual(2);
    });

    it('returns target unchanged when there are no sources', () => {
      const target = { a: 1 };
      expect(labelManager.merge(target, true)).toBe(target);
    });
  });

  describe('getEditionByUrl', () => {
    it('returns the matching edition data url', () => {
      gameManager.editionManager.editionData = [Object.assign(new EditionData('gh', [], [], [], [], [], []), { url: 'gh.json' })];
      expect(gameManager.editionManager.getEditionByUrl('gh.json')).toEqual('gh.json');
    });

    it('is an empty string when no edition matches the url', () => {
      expect(gameManager.editionManager.getEditionByUrl('missing.json')).toEqual('');
    });
  });

  describe('emptyLabel', () => {
    it('renders the key alone when there are no args', () => {
      expect(labelManager.emptyLabel('some.key', [])).toEqual('some.key');
    });

    it('appends bracketed args when present', () => {
      expect(labelManager.emptyLabel('some.key', ['a', 'b'])).toEqual('some.key &#91;a,b&#93;');
    });
  });

  describe('labelExists', () => {
    it('is true for a string leaf value found via dotted path', () => {
      const from = { game: { title: 'Gloomhaven' } };
      expect(labelManager.labelExists('game.title', false, from)).toBe(true);
    });

    it('is false for a missing path', () => {
      const from = { game: { title: 'Gloomhaven' } };
      expect(labelManager.labelExists('game.missing', false, from)).toBe(false);
    });

    it('requires includeObject to accept a plain nested object without a "" entry', () => {
      const from = { game: { nested: { deeper: 'x' } } };
      expect(labelManager.labelExists('game.nested', false, from)).toBeFalsy();
      expect(labelManager.labelExists('game.nested', true, from)).toBe(true);
    });
  });

  describe('insertLabelArguments', () => {
    it('substitutes {index} placeholders with the given args', () => {
      expect(labelManager.insertLabelArguments('Hello {0}, you have {1} items', ['world', '5'], false)).toEqual(
        'Hello world, you have 5 items'
      );
    });

    it('leaves the label unchanged when there are no matching placeholders', () => {
      expect(labelManager.insertLabelArguments('Hello world', ['unused'], false)).toEqual('Hello world');
    });
  });
});
