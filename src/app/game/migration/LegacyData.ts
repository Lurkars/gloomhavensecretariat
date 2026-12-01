// Snapshots of data the migrations rely on, copied so they never change together with the current implementation.

// tags which marked already migrated characters
export const LEGACY_CHARACTER_TAGS = [
  'blinkblade-identity-migration',
  'fh-pq-581-migration',
  'pq-scenario-chain-migration',
  'fh-special-items-migration'
];

// renamed monsters (< 0.43)
export const LEGACY_MONSTER_NAMES: Record<string, string> = {
  'ancient-artillery-133': 'ancient-artillery-section-133',
  'the-husk-66': 'the-husk-section-66',
  'the-husk-128': 'the-husk-section-128',
  'frozen-corpse-65': 'frozen-corpse-scenario-65',
  'living-bones-65': 'living-bones-scenario-65',
  'snow-imp-65': 'snow-imp-scenario-65',
  'cave-bear-54': 'cave-bear-scenario-54',
  'cultist-78': 'cultist-scenario-78',
  'cultist-89': 'cultist-scenario-89',
  'prime-demon-36': 'prime-demon-scenario-36',
  'vermling-raider-22': 'vermling-raider-scenario-22',
  'giant-viper-21': 'giant-viper-scenario-21',
  'rat-monstrosity-16-1': 'rat-monstrosity-scenario-16-1',
  'rat-monstrosity-16-2': 'rat-monstrosity-scenario-16-2',
  'stone-golem-22': 'stone-golem-scenario-22'
};

// renamed attack modifier card ids (town guard deck)
export const LEGACY_ATTACK_MODIFIER_IDS: Record<string, string> = {
  success: 'tg-success',
  wreck: 'tg-wreck',
  'scenario-reward-55-0': 'fh-tg-add-plus50-algox',
  'scenario-reward-56-0': 'fh-tg-add-plus50',
  'scenario-reward-57-0': 'fh-tg-add-plus50',
  'scenario-reward-58-0': 'fh-tg-add-plus50-unfettered',
  'scenario-reward-59-0': 'fh-tg-add-plus50-unfettered',
  'scenario-reward-60-0': 'fh-tg-add-plus50-lurkers',
  'conclusion-reward-50.2-0': 'fh-tg-add-plus20'
};

// loot cards without ids: [type, cardId, value4P, value3P, value2P]
export const LEGACY_LOOT_CARDS: [string, number, number, number, number][] = [
  ...Array.from({ length: 12 }, (v, i): [string, number, number, number, number] => ['money', 1361 + i, 1, 1, 1]),
  ...Array.from({ length: 6 }, (v, i): [string, number, number, number, number] => ['money', 1373 + i, 2, 2, 2]),
  ['money', 1379, 3, 3, 3],
  ['money', 1380, 3, 3, 3],
  ...['arrowvine', 'axenut', 'corpsecap', 'flamefruit', 'rockroot', 'snowthistle'].flatMap(
    (type, i): [string, number, number, number, number][] => [
      [type, 1381 + i * 2, 1, 1, 1],
      [type, 1382 + i * 2, 1, 1, 1]
    ]
  ),
  ...(
    [
      ['hide', [1393, 1394, 1395, 1396, 1397, 1398, 1399, 1400]],
      ['lumber', [1401, 1402, 1403, 1404, 1405, 1406, 1407, 1408]],
      ['metal', [1409, 1410, 1411, 1412, 1413, 1414, 1415, 1416]]
    ] as [string, number[]][]
  ).flatMap(([type, ids]): [string, number, number, number, number][] =>
    ids.map((id, i): [string, number, number, number, number] => [type, id, 1, i < 3 ? 2 : 1, i < 6 ? 2 : 1])
  ),
  ['random_item', 1417, 1, 1, 1],
  ['special1', 1418, 1, 1, 1],
  ['special2', 1419, 1, 1, 1]
];

// the first metal card had the id of the last lumber card
export const LEGACY_METAL_LOOT_CARD_ID = 1408;
export const METAL_LOOT_CARD_ID = 1409;

// old loot value strings of enhancement cards
export const LEGACY_LOOT_VALUES: Record<string, [number, number, number]> = {
  '%game.loot.player.3-4% +1/%game.loot.player.2% +2': [1, 1, 2],
  '%game.loot.player.4% +1/%game.loot.player.2-3% +2': [1, 2, 2]
};

export const LEGACY_SETTINGS_DISABLED: Record<string, string> = {
  disableAnimations: 'animations',
  disableArtwork: 'artwork',
  disableColumns: 'columns',
  disableDragFigures: 'dragFigures',
  disablePinchZoom: 'pinchZoom',
  disabledTurnConfirmation: 'turnConfirmation',
  disableSortFigures: 'sortFigures',
  disableStandees: 'standees',
  disableWakeLock: 'wakeLock'
};

export const PERSONAL_QUEST_SCENARIO_CONCLUDED = 1 << 10;

// RPG talents were stored as 2 active + 2 passive rows, now 3 active + 4 passive
export const LEGACY_RPG_ACTIVE_TALENT_ROWS = 2;
export const RPG_ACTIVE_TALENT_ROWS = 3;
export const RPG_TALENT_ROWS = 7;
