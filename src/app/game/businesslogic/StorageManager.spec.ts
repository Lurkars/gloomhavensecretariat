import { gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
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

    it('includes the error log', async () => {
      gameManager.stateManager.errorLog = ['error'];
      try {
        expect((await storageManager.datadump())['errorLog']).toEqual(['error']);
      } finally {
        gameManager.stateManager.errorLog = [];
      }
    });

    it('removes server code and backup credentials unless exporting the server code is enabled', async () => {
      const autoBackupUrl = {
        url: 'https://backup',
        method: 'POST',
        fileUpload: false,
        username: 'user',
        password: 'secret',
        authorization: 'token'
      };
      localStorage.setItem('ghs-settings', JSON.stringify({ serverCode: 'code', autoBackupUrl }));
      const serverExportCode = settingsManager.settings.serverExportCode;
      try {
        settingsManager.settings.serverExportCode = true;
        expect((await storageManager.datadump())['ghs-settings']).toEqual({ serverCode: 'code', autoBackupUrl });

        settingsManager.settings.serverExportCode = false;
        const settings = (await storageManager.datadump())['ghs-settings'];
        expect(settings.serverCode).toEqual('');
        expect(settings.autoBackupUrl.url).toEqual('https://backup');
        expect(settings.autoBackupUrl.username).toEqual('user');
        expect(settings.autoBackupUrl.password).toBeUndefined();
        expect(settings.autoBackupUrl.authorization).toBeUndefined();
      } finally {
        settingsManager.settings.serverExportCode = serverExportCode;
      }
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
