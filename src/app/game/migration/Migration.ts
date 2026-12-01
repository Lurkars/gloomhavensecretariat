import { migrateCharacterModel, migrateGameModel, removeLegacyTags } from 'src/app/game/migration/GameMigration';
import { MigrationChange, MigrationContext, MigrationOptions } from 'src/app/game/migration/MigrationContext';
import { migrateSettingsModel } from 'src/app/game/migration/SettingsMigration';
import { MigrationStorage, normalizeDataDump, undoInfosToLog } from 'src/app/game/migration/StorageMigration';

// data version written by the migrations, data without version (or older) gets migrated
export const MIGRATION_VERSION = 1;

export type MigrationType = 'dump' | 'game' | 'settings' | 'character' | 'unknown';

export type MigrationResult = { type: MigrationType; data: any; changes: MigrationChange[]; migrated: boolean };

export function isCurrent(model: any): boolean {
  return !!model && typeof model === 'object' && typeof model.version === 'number' && model.version >= MIGRATION_VERSION;
}

export function detectType(data: any): MigrationType {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return 'unknown';
  }
  if (typeof data.revision === 'number') {
    return 'game';
  }
  if (typeof data.zoom === 'number') {
    return 'settings';
  }
  if (
    ['game', 'settings', 'undo', 'redo'].some((key) => key in data || 'ghs-' + key in data) ||
    Object.keys(data).some((key) => /^ghs-(game-backup|undo|redo)-\d+$/.test(key))
  ) {
    return 'dump';
  }
  if (typeof data.name === 'string' && typeof data.edition === 'string' && 'level' in data && ('progress' in data || 'health' in data)) {
    return 'character';
  }
  return 'unknown';
}

export function migrateGame(model: any, ctx: MigrationContext): any {
  if (!model || typeof model !== 'object' || isCurrent(model)) {
    return model;
  }
  migrateGameModel(model, ctx);
  model.version = MIGRATION_VERSION;
  return model;
}

export function migrateSettings(settings: any, ctx: MigrationContext): any {
  if (!settings || typeof settings !== 'object' || isCurrent(settings)) {
    return settings;
  }
  migrateSettingsModel(settings, ctx);
  settings.version = MIGRATION_VERSION;
  return settings;
}

// characters carry no version, the legacy tags tell which migrations were already applied
export function migrateCharacter(character: any, ctx: MigrationContext): any {
  migrateCharacterModel(character, ctx);
  removeLegacyTags(character);
  return character;
}

// game backups are kept as they are, they get migrated when imported
export function migrateDataDump(dump: any, ctx: MigrationContext): any {
  const result = normalizeDataDump(dump);
  if (result.settings) {
    migrateSettings(result.settings, ctx);
    if (ctx.options.events === undefined) {
      ctx.options.events = !!result.settings.events;
    }
  }
  const undos: any[] = result.undo || [];
  const redos: any[] = result.redo || [];
  const undoInfos: any[] = result['undo-infos'] || [];
  if (undoInfos.length && (!result.log || !result.log.length)) {
    result.log = undoInfosToLog(undoInfos, undos, redos, result.game);
    ctx.change('log', result.log.length);
  }
  delete result['undo-infos'];

  if (result.game) {
    migrateGame(result.game, ctx);
  }
  undos.forEach((model) => migrateGame(model, ctx));
  redos.forEach((model) => migrateGame(model, ctx));
  return result;
}

export function migrate(data: any, editionData: any[], options: MigrationOptions = {}): MigrationResult {
  const ctx = new MigrationContext(editionData, options);
  const type = detectType(data);
  const input = JSON.stringify(data);
  let result = data;
  switch (type) {
    case 'dump':
      result = migrateDataDump(data, ctx);
      break;
    case 'game':
      result = migrateGame(data, ctx);
      break;
    case 'settings':
      result = migrateSettings(data, ctx);
      break;
    case 'character':
      result = migrateCharacter(data, ctx);
      break;
  }
  return { type, data: result, changes: ctx.changes, migrated: type !== 'unknown' && JSON.stringify(result) !== input };
}

const LEGACY_LOCAL_STORAGE = /^ghs-(game|settings|undo|redo|undo-infos)(-\d+)?$|^ghs-game-backup-\d+$/;

function legacyLocalStorageKeys(): string[] {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && LEGACY_LOCAL_STORAGE.test(key)) {
      keys.push(key);
    }
  }
  return keys;
}

async function readStore(storage: MigrationStorage, store: string, single: boolean): Promise<any> {
  try {
    return single ? await storage.read(store, 'default') : await storage.readAll(store);
  } catch {
    return undefined;
  }
}

/**
 * Migrate the browser storage in place: data of the former local storage (if IndexedDB is used) is moved into the IndexedDB,
 * settings, game and undo/redo snapshots are migrated and undo infos get converted into the log.
 * Returns the original data, the original game (if migrated) as backup or undefined if nothing had to be migrated.
 */
export async function migrateBrowserStorage(
  storage: MigrationStorage,
  indexedDB: boolean,
  editionData: any[],
  options: MigrationOptions = {}
): Promise<{ original: any; backup: any; changes: MigrationChange[] } | undefined> {
  const legacyKeys = indexedDB ? legacyLocalStorageKeys() : [];
  const original: any = {};
  for (const store of ['game', 'settings', 'undo', 'redo', 'log', 'undo-infos']) {
    const value = await readStore(storage, store, store === 'game' || store === 'settings');
    if (value !== undefined && value !== null) {
      original[store] = value;
    }
  }
  legacyKeys.forEach((key) => {
    original[key] = localStorage.getItem(key);
  });

  const undoInfos = original['undo-infos'] || original['ghs-undo-infos'];
  if (
    !legacyKeys.length &&
    (!original.game || isCurrent(original.game)) &&
    (!original.settings || isCurrent(original.settings)) &&
    (!Array.isArray(undoInfos) || !undoInfos.length)
  ) {
    return undefined;
  }

  const ctx = new MigrationContext(editionData, options);
  const normalized = normalizeDataDump(JSON.parse(JSON.stringify(original)));
  const backup = normalized.game && !isCurrent(normalized.game) ? JSON.parse(JSON.stringify(normalized.game)) : undefined;
  const result = migrateDataDump(normalized, ctx);

  if (result.settings) {
    await storage.write('settings', 'default', result.settings);
  }
  if (result.game) {
    await storage.write('game', 'default', result.game);
  }
  for (const store of ['undo', 'redo']) {
    if (result[store]) {
      await storage.writeArray(store, result[store]);
    }
  }
  if (result.log && ctx.changes.some((change) => change.key === 'log')) {
    await storage.writeArray('log', result.log);
  }
  if (indexedDB) {
    for (const backup of result['game-backup'] || []) {
      await storage.write('game-backup', undefined, backup);
    }
    await storage.clear('undo-infos');
    legacyKeys.forEach((key) => localStorage.removeItem(key));
  } else if (original['undo-infos']) {
    await storage.clear('undo-infos');
  }

  return { original, backup, changes: ctx.changes };
}
