import { gameManager, labelManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { initManagers } from 'src/app/game/businesslogic/ManagersInit';
import { Game } from 'src/app/game/model/Game';
import { Settings } from 'src/app/game/model/Settings';
import { afterEach, beforeEach, vi } from 'vitest';

initManagers();

// Tests run non-isolated and share the manager singletons, so start every test from a clean state.
beforeEach(() => {
  Object.assign(gameManager.game, new Game());
  Object.assign(settingsManager.settings, new Settings());
  gameManager.editionManager.editionData = [];
  gameManager.editionManager.failedEditionDataUrls = [];
  labelManager.label = {};
  labelManager.trustedData = new Set();
  storageManager.db = undefined;
  gameManager.historyManager.log = [];
  document.body.className = '';

  Object.assign(gameManager.stateManager, {
    undos: [],
    redos: [],
    undoLockStart: 0,
    undoLockEnd: 0,
    undoLocks: 0,
    updateBlocked: false,
    storageBlocked: false,
    missingEditions: [],
    permissions: undefined,
    lastAction: 'update',
    errorLog: []
  });
  Object.assign(gameManager.serverSyncManager, {
    ws: undefined,
    serverError: '',
    permissionBackup: undefined,
    connectionTries: 0,
    serverVersion: '',
    automaticTheme: true,
    gameReceived: false
  });
  Object.assign(gameManager.roundManager, { firstRound: false, working: false });
  Object.assign(gameManager.trialsManager, {
    available: false,
    trialsAvailable: false,
    favorsAvailable: false,
    trialsEnabled: false,
    favorsEnabled: false,
    apply: false
  });
  Object.assign(gameManager.challengesManager, { available: false, enabled: false, apply: false });
  Object.assign(gameManager.imbuementManager, { enabled: false, available: false, imbuement: false });
  Object.assign(gameManager.buildingsManager, { petsEnabled: false, gardenEnabled: false, distillAvailable: false });
  gameManager.campaignManager.pendingWeekSections = [];
  gameManager.randomManager.previewOutsideChanges = false;
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
