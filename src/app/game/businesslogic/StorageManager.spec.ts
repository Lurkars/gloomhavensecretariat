import { storageManager } from 'src/app/game/businesslogic/Managers';
import { DATA_VERSION } from 'src/app/game/model/DataVersion';

// StorageManager wraps IndexedDB with a localStorage fallback. This spec covers the localStorage fallback.

describe('StorageManager', () => {
  beforeEach(() => {
    storageManager.db = undefined;
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('datadump', () => {
    it('keeps values which are no JSON instead of failing the whole dump', async () => {
      localStorage.setItem('ghs-game', JSON.stringify({ revision: 3 }));
      localStorage.setItem('other-key', 'plain text');

      const datadump = await storageManager.datadump();

      expect(datadump['ghs-game']).toEqual({ revision: 3 });
      expect(datadump['other-key']).toEqual('plain text');
    });
  });

  describe('hasLegacyData', () => {
    it('detects stored data without (current) data version', async () => {
      expect(await storageManager.hasLegacyData()).toBe(false);
      localStorage.setItem('ghs-game', JSON.stringify({ revision: 3, version: DATA_VERSION }));
      localStorage.setItem('ghs-settings', JSON.stringify({ zoom: 100, version: DATA_VERSION }));
      expect(await storageManager.hasLegacyData()).toBe(false);
      localStorage.setItem('ghs-game', JSON.stringify({ revision: 3 }));
      expect(await storageManager.hasLegacyData()).toBe(true);
    });

    it('detects undo infos of older versions', async () => {
      localStorage.setItem('ghs-undo-infos', JSON.stringify([['a']]));
      expect(await storageManager.hasLegacyData()).toBe(true);
    });
  });
});
