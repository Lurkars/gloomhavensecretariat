// version of the data format (game, settings), older data gets migrated by src/app/game/migration
export const DATA_VERSION = 1;

export function isCurrentData(model: any): boolean {
  return !!model && typeof model.version === 'number' && model.version >= DATA_VERSION;
}
