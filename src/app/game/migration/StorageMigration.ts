export interface MigrationStorage {
  read<T>(store: string, key: string): Promise<T>;
  readAll<T>(store: string): Promise<T[]>;
  write(store: string, key: string | undefined, object: any): Promise<void>;
  writeArray(store: string, objects: any[]): Promise<void>;
  clear(store: string): Promise<void>;
}

export const DUMP_STORES = ['game', 'settings', 'undo', 'redo', 'log', 'undo-infos', 'game-backup'];

function effectiveRevision(model: any): number {
  return (model && (model.revision || 0) - (model.revisionOffset || 0)) || 0;
}

/**
 * Convert the former undo infos into log entries.
 * Layout of the undo infos: one per undo snapshot (oldest first), followed by one per redo snapshot (next redo first).
 * Missing infos were padded at the front, they become entries without info to keep the snapshots linked.
 */
export function undoInfosToLog(undoInfos: any[], undos: any[], redos: any[], game: any): any[] {
  const length = undos.length + redos.length;
  const infos: any[] =
    undoInfos.length >= length ? undoInfos.slice(undoInfos.length - length) : [...new Array(length - undoInfos.length), ...undoInfos];
  return infos.map((value, index) => {
    const info: any[] = Array.isArray(value) ? value : [];
    let revision: number;
    if (index < undos.length) {
      revision = effectiveRevision(undos[index]);
    } else {
      const redo = index - undos.length;
      revision = redo === 0 ? effectiveRevision(game) : effectiveRevision(redos[redos.length - redo]);
    }
    return {
      type: 'update',
      revision,
      info: info.map((entry) => '' + entry),
      timestamp: 0,
      party: undefined,
      edition: undefined,
      server: info[0] === 'serverSync',
      target: undefined,
      length: undefined
    };
  });
}

function parse(value: any): any {
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

/**
 * Normalize a data dump into the store layout of the current IndexedDB ('game', 'settings', 'undo', ...).
 * Supports dumps of the IndexedDB, of the former local storage ('ghs-game', chunked 'ghs-undo-1', ...) and mixtures.
 */
export function normalizeDataDump(dump: any): any {
  const result: any = {};
  const known = (key: string) =>
    DUMP_STORES.some((store) => key === store || key === 'ghs-' + store || new RegExp('^(ghs-)?' + store + '-\\d+$').test(key));

  Object.keys(dump || {}).forEach((key) => {
    if (!known(key)) {
      result[key] = dump[key];
    }
  });

  const value = (store: string) => parse(dump['ghs-' + store] !== undefined ? dump['ghs-' + store] : dump[store]);
  const chunks = (store: string) =>
    Object.keys(dump || {})
      .map((key) => {
        const match = new RegExp('^(ghs-)?' + store + '-(\\d+)$').exec(key);
        return match ? { index: +match[2], value: parse(dump[key]) } : undefined;
      })
      .filter((chunk) => !!chunk)
      .sort((a, b) => a!.index - b!.index)
      .map((chunk) => chunk!.value);

  ['game', 'settings'].forEach((store) => {
    if (value(store) !== undefined) {
      result[store] = value(store);
    }
  });

  ['undo', 'redo', 'log', 'undo-infos'].forEach((store) => {
    const base = value(store);
    const list = [...(Array.isArray(base) ? base : []), ...chunks(store).flatMap((chunk) => (Array.isArray(chunk) ? chunk : []))];
    if (base !== undefined || list.length) {
      result[store] = list;
    }
  });

  const backup = value('game-backup');
  const backups = [...(Array.isArray(backup) ? backup : []), ...chunks('game-backup')];
  if (backup !== undefined || backups.length) {
    result['game-backup'] = backups;
  }

  return result;
}
