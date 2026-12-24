import { Dialog } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { gameManager } from 'src/app/game/businesslogic/Managers';
import { Settings } from 'src/app/game/model/Settings';
import { SubMenu } from 'src/app/ui/header/menu/sub-menu';

export interface HelpTopicOpen {
  label: string;
  action: (dialog: Dialog, overlay: Overlay) => Promise<unknown>;
}

export interface HelpTopic {
  // labels are `help.topic.<id>` (title) and `help.topic.<id>.<paragraph>`, one key per paragraph keeps translation updates small
  id: string;
  category: string;
  paragraphs: string[];
  settings?: (keyof Settings & string)[];
  editions?: string[];
  related?: string[];
  next?: string;
  open?: HelpTopicOpen;
  images?: HelpImage[];
}

// screenshots in src/assets/images/help/<file>.webp, created by `npm run help:screenshots`, shown after a paragraph or on top
export interface HelpImage {
  file: string;
  after?: string;
}

export const helpCategories: string[] = [
  'start',
  'scenario',
  'decks',
  'campaign',
  'characters',
  'monsters',
  'frosthaven',
  'multiplayer',
  'data',
  'settings',
  'reference',
  'tips'
];

const openMenu = function (subMenu: SubMenu, label: string): HelpTopicOpen {
  return {
    label,
    action: (dialog, overlay) =>
      import('src/app/ui/header/menu/menu').then((m) =>
        m.ghsOpenMainMenu(dialog, overlay, document.querySelector('ghs-header .menu-button'), subMenu)
      )
  };
};

const openPartySheet = function (label: string, campaign: boolean = false): HelpTopicOpen {
  return {
    label,
    action: (dialog) =>
      import('src/app/ui/figures/party/party-sheet-dialog').then((m) =>
        dialog.open(m.PartySheetDialogComponent, {
          panelClass: ['dialog-invert'],
          data: campaign ? { campaign: true } : { partySheet: true }
        })
      )
  };
};

const openEntitiesMenu = function (label: string, eventMenu: boolean): HelpTopicOpen {
  return {
    label,
    action: (dialog) =>
      import('src/app/ui/figures/entities-menu/entities-menu-dialog').then((m) =>
        dialog.open(m.EntitiesMenuDialogComponent, { panelClass: ['dialog'], data: { eventMenu } })
      )
  };
};

const fullscreen = { panelClass: ['fullscreen-panel', 'no-dialog-animations'], backdropClass: ['fullscreen-backdrop'] };

const openDialog = function (label: string, load: (dialog: Dialog) => Promise<unknown>): HelpTopicOpen {
  return { label, action: (dialog) => load(dialog) };
};

// menus and dialogs the help texts can open, keyed by the label that names them: every mention of the label in a help text links to it
export const helpActions: Record<string, HelpTopicOpen> = {
  'menu.main': openMenu(SubMenu.main, 'menu.main'),
  campaign: openMenu(SubMenu.campaign, 'campaign'),
  settings: openMenu(SubMenu.settings, 'settings'),
  datamanagement: openMenu(SubMenu.datamanagement, 'datamanagement'),
  'datamanagement.editionDataUrls': openMenu(SubMenu.editions, 'datamanagement.editionDataUrls'),
  'server.menu.connect': openMenu(SubMenu.server, 'server.menu.connect'),
  about: openMenu(SubMenu.about, 'about'),
  'scenario.set': openMenu(SubMenu.scenario, 'scenario.set'),
  section: openMenu(SubMenu.section, 'section'),
  'character.add': openMenu(SubMenu.character_add, 'character.add'),
  'character.remove': openMenu(SubMenu.character_remove, 'character.remove'),
  'monster.add': openMenu(SubMenu.monster_add, 'monster.add'),
  'monster.remove': openMenu(SubMenu.monster_remove, 'monster.remove'),
  'objective.add': openMenu(SubMenu.objective_add, 'objective.add'),
  'objective.remove': openMenu(SubMenu.objective_remove, 'objective.remove'),
  'entities.event.entities': openEntitiesMenu('entities.event.entities', false),
  'scenario.eventEffects': openEntitiesMenu('scenario.eventEffects', true),
  'campaign.party': openPartySheet('campaign.party'),
  'campaign.sheet': openPartySheet('campaign.sheet', true),
  'campaign.map': openDialog('campaign.map', (dialog) =>
    import('src/app/ui/figures/party/world-map/world-map').then((m) =>
      dialog.open(m.WorldMapComponent, { ...fullscreen, data: { edition: gameManager.game.edition } })
    )
  ),
  'scenario.chart': openDialog('scenario.chart', (dialog) =>
    import('src/app/ui/figures/party/scenario-chart/scenario-chart').then((m) =>
      dialog.open(m.ScenarioChartDialogComponent, { ...fullscreen, data: { edition: gameManager.game.edition } })
    )
  ),
  'campaign.items': openDialog('campaign.items', (dialog) =>
    import('src/app/ui/figures/items/dialog/items-dialog').then((m) =>
      dialog.open(m.ItemsDialogComponent, { panelClass: ['dialog'], data: { edition: gameManager.game.edition } })
    )
  ),
  'campaign.enhancements': openDialog('campaign.enhancements', (dialog) =>
    import('src/app/ui/figures/character/abilities/enhancements/enhancement-dialog').then((m) =>
      dialog.open(m.EnhancementDialogComponent, { panelClass: ['dialog'] })
    )
  ),
  'campaign.battleGoals': openDialog('campaign.battleGoals', (dialog) =>
    import('src/app/ui/figures/battlegoal/setup/battlegoal-setup').then((m) =>
      dialog.open(m.BattleGoalSetupDialog, { panelClass: ['dialog'] })
    )
  ),
  'game.events.deck.setup': openDialog('game.events.deck.setup', (dialog) =>
    import('src/app/ui/figures/event/deck/event-card-deck').then((m) =>
      dialog.open(m.EventCardDeckComponent, { panelClass: ['dialog'], data: { edition: gameManager.game.edition } })
    )
  )
};

export const helpTopics: HelpTopic[] = [
  {
    id: 'introduction',
    category: 'start',
    paragraphs: ['what', 'does', 'own', 'help'],
    related: ['boxToApp', 'editions', 'yourData'],
    next: 'firstScenario'
  },
  {
    id: 'firstScenario',
    category: 'start',
    paragraphs: ['intro', 'steps', 'hints', 'start'],
    images: [{ file: 'welcome', after: 'intro' }],
    related: ['screen', 'controls', 'boxToApp'],
    next: 'screen',
    open: openMenu(SubMenu.campaign, 'campaign')
  },
  {
    id: 'screen',
    category: 'start',
    paragraphs: ['header', 'board', 'footer', 'menu'],
    images: [{ file: 'screen' }, { file: 'menu', after: 'menu' }],
    related: ['controls', 'entitiesMenu', 'amDeck'],
    next: 'controls'
  },
  {
    id: 'controls',
    category: 'start',
    paragraphs: ['click', 'double', 'drag', 'zoom'],
    settings: ['pressDoubleClick', 'dragValues', 'scrollWheelValues', 'pinchZoom'],
    related: ['keyboard', 'tips']
  },
  { id: 'undo', category: 'start', paragraphs: ['undo', 'dialog', 'server'], related: ['connectionState'] },
  { id: 'boxToApp', category: 'start', paragraphs: ['intro', 'table'], related: ['firstScenario', 'screen'] },
  {
    id: 'editions',
    category: 'start',
    paragraphs: ['welcome', 'change', 'campaignMode'],
    related: ['campaignMenu', 'editionData', 'editionNotes'],
    open: openMenu(SubMenu.campaign, 'campaign')
  },
  {
    id: 'yourData',
    category: 'start',
    paragraphs: ['local', 'incognito', 'backup'],
    related: ['exportImport', 'backups', 'server'],
    open: openMenu(SubMenu.datamanagement, 'datamanagement')
  },
  {
    id: 'addCharacters',
    category: 'scenario',
    paragraphs: ['add', 'locked', 'retire'],
    related: ['absent', 'personalQuest', 'unlocksSpoilers'],
    open: openMenu(SubMenu.character_add, 'character.add')
  },
  {
    id: 'setScenario',
    category: 'scenario',
    paragraphs: ['choose', 'setup', 'more'],
    settings: ['scenarioRules', 'scenarioRulesAutoapply', 'addAllMonsters'],
    related: ['scenarioLevel', 'sections', 'mapChart'],
    open: openMenu(SubMenu.scenario, 'scenario.set')
  },
  {
    id: 'scenarioLevel',
    category: 'scenario',
    paragraphs: ['level', 'solo'],
    images: [{ file: 'level', after: 'level' }],
    settings: ['alwaysFhSolo'],
    related: ['editionNotes']
  },
  {
    id: 'sections',
    category: 'scenario',
    paragraphs: ['rooms', 'menu'],
    images: [{ file: 'footer', after: 'rooms' }],
    settings: ['scenarioRooms', 'automaticStandees', 'treasures'],
    related: ['scenarioDialog', 'monsterStats'],
    open: openMenu(SubMenu.section, 'section')
  },
  {
    id: 'initiative',
    category: 'scenario',
    paragraphs: ['set', 'hidden', 'draw'],
    images: [{ file: 'initiative', after: 'set' }],
    settings: ['initiativeRequired', 'initiativeRoundConfirm'],
    related: ['turns', 'abilityCards', 'otherDevices']
  },
  {
    id: 'turns',
    category: 'scenario',
    paragraphs: ['active', 'order', 'next', 'hints'],
    settings: ['automaticFirstFigure', 'automaticEndRound', 'turnConfirmation', 'roundClock', 'sortFigures'],
    related: ['initiative', 'elements', 'finishScenario']
  },
  {
    id: 'entityMenu',
    category: 'scenario',
    paragraphs: ['open', 'content', 'board'],
    images: [{ file: 'entity-menu', after: 'open' }],
    settings: ['characterShieldRetaliate', 'standeeShieldRetaliate', 'activeStandees', 'expireConditions', 'applyConditions'],
    related: ['entitiesMenu', 'characterBoard', 'keyboard']
  },
  {
    id: 'characterBoard',
    category: 'scenario',
    paragraphs: ['values', 'buttons', 'fullview'],
    images: [{ file: 'character' }],
    settings: ['damageHP', 'damageHPToggle', 'characterFullView', 'characterHandSize', 'playerNumber'],
    related: ['characterSheet', 'summons', 'amDeck', 'specialActions']
  },
  {
    id: 'entitiesMenu',
    category: 'scenario',
    paragraphs: ['entities', 'effects'],
    images: [{ file: 'entities-menu', after: 'entities' }],
    settings: ['entitiesMenu'],
    related: ['entityMenu', 'events', 'fhOutpostAttack'],
    open: openEntitiesMenu('entities.event.entities', false)
  },
  {
    id: 'summons',
    category: 'scenario',
    paragraphs: ['add', 'turns'],
    images: [{ file: 'summons', after: 'add' }],
    settings: ['summons', 'activeSummons', 'passiveSummons'],
    related: ['characterBoard', 'abilityCards']
  },
  {
    id: 'absent',
    category: 'scenario',
    paragraphs: ['what', 'rewards'],
    settings: ['hideAbsent'],
    related: ['addCharacters', 'finishScenario']
  },
  { id: 'elements', category: 'scenario', paragraphs: ['round', 'between'], settings: ['moveElements'], related: ['monsterAbilities'] },
  {
    id: 'objectives',
    category: 'scenario',
    paragraphs: ['add', 'use'],
    related: ['monsterStats'],
    open: openMenu(SubMenu.objective_add, 'objective.add')
  },
  {
    id: 'abilityCards',
    category: 'scenario',
    paragraphs: ['enable', 'play', 'more'],
    images: [{ file: 'ability-cards', after: 'play' }],
    settings: ['characterAbilityCards', 'interactiveAbilities', 'applyLongRest'],
    related: ['initiative', 'enhancements', 'summons']
  },
  {
    id: 'scenarioDialog',
    category: 'scenario',
    paragraphs: ['open', 'content', 'recap'],
    images: [{ file: 'scenario-dialog', after: 'open' }],
    related: ['sections', 'finishScenario', 'monsterAbilities']
  },
  {
    id: 'finishScenario',
    category: 'scenario',
    paragraphs: ['finish', 'summary', 'apply', 'stats'],
    images: [{ file: 'scenario-summary', after: 'summary' }],
    settings: ['scenarioRewards', 'scenarioStats', 'backupHint'],
    related: ['scenarioDialog', 'absent', 'battleGoals', 'globalCampaign']
  },
  {
    id: 'amDeck',
    category: 'decks',
    paragraphs: ['monster', 'character', 'bless', 'dialog'],
    images: [{ file: 'am-deck', after: 'dialog' }],
    settings: [
      'amAdvantage',
      'characterAttackModifierDeck',
      'characterAttackModifierDeckPermanent',
      'characterAttackModifierDeckActiveBottom',
      'alwaysFhAdvantage',
      'amAdvantageHouseRule'
    ],
    related: ['perks', 'lootDeck']
  },
  {
    id: 'lootDeck',
    category: 'decks',
    paragraphs: ['what', 'draw', 'dialog'],
    images: [{ file: 'loot-deck', after: 'dialog' }],
    settings: ['lootDeck', 'applyLoot', 'alwaysLootApplyDialog', 'applyLootRandomItem', 'alwaysLootDeck'],
    related: ['amDeck', 'fhSheet']
  },
  {
    id: 'campaignMenu',
    category: 'campaign',
    paragraphs: ['menu', 'multiple'],
    related: ['globalCampaign', 'partySheet', 'editions'],
    open: openMenu(SubMenu.campaign, 'campaign')
  },
  {
    id: 'globalCampaign',
    category: 'campaign',
    paragraphs: ['what', 'open', 'scenarios', 'contents', 'setting'],
    settings: ['partySheet'],
    related: ['partySheet', 'mapChart', 'personalQuest', 'statistics'],
    open: openPartySheet('party.campaign.manage', true)
  },
  {
    id: 'statistics',
    category: 'campaign',
    paragraphs: ['record', 'open'],
    settings: ['scenarioStats'],
    related: ['finishScenario', 'globalCampaign', 'characterSheet'],
    open: openPartySheet('party.campaign.manage', true)
  },
  {
    id: 'partySheet',
    category: 'campaign',
    paragraphs: ['open', 'gh'],
    images: [{ file: 'party-sheet', after: 'open' }],
    settings: ['partySheet'],
    related: ['globalCampaign', 'gh2eSheet', 'fhSheet'],
    open: openPartySheet('campaign.party')
  },
  {
    id: 'gh2eSheet',
    category: 'campaign',
    paragraphs: ['sheet', 'imbuement'],
    editions: ['gh2e'],
    related: ['partySheet', 'editionNotes'],
    open: openPartySheet('campaign.party')
  },
  {
    id: 'events',
    category: 'campaign',
    paragraphs: ['types', 'draw', 'decks'],
    settings: ['events', 'eventsApply', 'eventsDraw', 'eventsDrawReminder'],
    related: ['entitiesMenu', 'fhOutpostAttack', 'forteller'],
    open: helpActions['game.events.deck.setup']
  },
  {
    id: 'forteller',
    category: 'campaign',
    paragraphs: ['what', 'setup', 'use'],
    editions: ['gh', 'fh'],
    related: ['scenarioDialog', 'sections', 'events'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'mapChart',
    category: 'campaign',
    paragraphs: ['open', 'map', 'popup', 'chart', 'campaign'],
    images: [
      { file: 'world-map', after: 'map' },
      { file: 'fh-world-map', after: 'map' },
      { file: 'scenario-popup', after: 'popup' },
      { file: 'flow-chart', after: 'chart' }
    ],
    related: ['globalCampaign', 'setScenario'],
    open: helpActions['campaign.map']
  },
  {
    id: 'items',
    category: 'campaign',
    paragraphs: ['list', 'buy', 'slots'],
    images: [{ file: 'items', after: 'list' }],
    settings: ['characterItems', 'characterItemsApply', 'characterItemsShareHouseRule', 'drawRandomItem'],
    related: ['characterSheet', 'fhCrafting'],
    open: helpActions['campaign.items']
  },
  {
    id: 'characterSheet',
    category: 'characters',
    paragraphs: ['open', 'content', 'lock'],
    images: [
      { file: 'character-sheet', after: 'open' },
      { file: 'fh-character-sheet', after: 'lock' }
    ],
    settings: ['characterSheet'],
    related: ['perks', 'personalQuest', 'items', 'enhancements']
  },
  { id: 'perks', category: 'characters', paragraphs: ['count', 'deck'], related: ['battleGoals', 'amDeck', 'characterSheet'] },
  {
    id: 'battleGoals',
    category: 'characters',
    paragraphs: ['draw', 'check'],
    images: [{ file: 'battle-goals', after: 'draw' }],
    settings: ['battleGoals', 'battleGoalsReminder', 'alwaysBattleGoalsReminder', 'battleGoalsFh'],
    related: ['perks', 'finishScenario']
  },
  {
    id: 'enhancements',
    category: 'characters',
    paragraphs: ['cards', 'enhance', 'calc'],
    settings: ['alwaysEnableEnhancements', 'alwaysFhEnhancements', 'temporaryEnhancements'],
    related: ['abilityCards', 'characterSheet'],
    open: helpActions['campaign.enhancements']
  },
  {
    id: 'personalQuest',
    category: 'characters',
    paragraphs: ['quest', 'retire', 'trials'],
    settings: ['applyRetirement'],
    related: ['characterSheet', 'globalCampaign', 'addCharacters']
  },
  { id: 'specialActions', category: 'characters', paragraphs: ['what', 'examples'], related: ['characterBoard', 'entityMenu'] },
  {
    id: 'monsterStats',
    category: 'monsters',
    paragraphs: ['standees', 'name', 'remove'],
    images: [{ file: 'monster' }],
    settings: ['stats', 'showExpandedStatCard', 'standees', 'randomStandees', 'automaticStandees', 'automaticStandeesDialog', 'eliteFirst'],
    related: ['monsterAbilities', 'entityMenu', 'sections'],
    open: openMenu(SubMenu.monster_add, 'monster.add')
  },
  {
    id: 'monsterAbilities',
    category: 'monsters',
    paragraphs: ['draw', 'interactive', 'deck', 'random'],
    images: [{ file: 'monster-abilities', after: 'deck' }],
    settings: ['abilities', 'abilityReveal', 'calculate', 'monsterInitativeRange', 'interactiveAbilities', 'combineInteractiveAbilities'],
    related: ['monsterStats', 'elements', 'scenarioDialog']
  },
  {
    id: 'fhSheet',
    category: 'frosthaven',
    paragraphs: ['sheet', 'resources', 'printing'],
    images: [{ file: 'fh-sheet', after: 'sheet' }],
    settings: ['fhShareResources'],
    related: ['fhBuildings', 'fhCalendar', 'fhTownGuard', 'partySheet'],
    open: openPartySheet('campaign.party')
  },
  {
    id: 'fhBuildings',
    category: 'frosthaven',
    paragraphs: ['list', 'build', 'garden'],
    images: [{ file: 'buildings', after: 'list' }],
    settings: ['applyBuildingRewards', 'fhGarden', 'fhPets'],
    related: ['fhSheet', 'fhCrafting', 'fhOutpostAttack']
  },
  {
    id: 'fhCalendar',
    category: 'frosthaven',
    paragraphs: ['weeks', 'sections'],
    settings: ['automaticPassTime', 'automaticWeekSections'],
    related: ['fhSheet', 'events']
  },
  {
    id: 'fhOutpostAttack',
    category: 'frosthaven',
    paragraphs: ['start', 'attack'],
    related: ['fhTownGuard', 'fhBuildings', 'events'],
    open: openEntitiesMenu('scenario.eventEffects', true)
  },
  {
    id: 'fhTownGuard',
    category: 'frosthaven',
    paragraphs: ['list'],
    related: ['fhOutpostAttack', 'fhSheet'],
    open: openPartySheet('campaign.party')
  },
  { id: 'fhCrafting', category: 'frosthaven', paragraphs: ['craft', 'brew'], related: ['items', 'fhBuildings'] },
  {
    id: 'fhExtras',
    category: 'frosthaven',
    paragraphs: ['challenges', 'trials', 'crossover'],
    settings: ['fhChallenges', 'fhChallengesApply', 'fhChallengesReminder', 'fhTrials', 'fhTrialsApply'],
    related: ['personalQuest', 'editionData']
  },
  {
    id: 'server',
    category: 'multiplayer',
    paragraphs: ['what', 'connect', 'code'],
    images: [{ file: 'server', after: 'connect' }],
    related: ['connectionState', 'permissions', 'otherDevices', 'selfHosting'],
    open: openMenu(SubMenu.server, 'server.menu.connect')
  },
  {
    id: 'connectionState',
    category: 'multiplayer',
    paragraphs: ['icon', 'prevented', 'conflict'],
    related: ['server', 'undo'],
    open: openMenu(SubMenu.server, 'server.menu.connect')
  },
  {
    id: 'permissions',
    category: 'multiplayer',
    paragraphs: ['create', 'use'],
    related: ['server', 'otherDevices'],
    open: openMenu(SubMenu.server, 'server.menu.connect')
  },
  {
    id: 'otherDevices',
    category: 'multiplayer',
    paragraphs: ['pages', 'initiative'],
    images: [{ file: 'initiative-page', after: 'initiative' }],
    settings: ['characterFullView', 'standaloneInitiativeAutomatic'],
    related: ['server', 'permissions', 'initiative']
  },
  {
    id: 'selfHosting',
    category: 'multiplayer',
    paragraphs: ['host', 'details', 'editionData'],
    related: ['server', 'backups', 'editionData']
  },
  {
    id: 'exportImport',
    category: 'data',
    paragraphs: ['export', 'move', 'reset'],
    settings: ['serverExportCode'],
    related: ['backups', 'yourData', 'server'],
    open: openMenu(SubMenu.datamanagement, 'datamanagement')
  },
  {
    id: 'backups',
    category: 'data',
    paragraphs: ['game', 'auto', 'migration'],
    settings: ['backupHint'],
    related: ['exportImport', 'selfHosting'],
    open: openMenu(SubMenu.datamanagement, 'datamanagement')
  },
  {
    id: 'editionData',
    category: 'data',
    paragraphs: ['manage', 'own', 'missing', 'warning'],
    related: ['editions', 'tools', 'selfHosting'],
    open: openMenu(SubMenu.editions, 'datamanagement.editionDataUrls')
  },
  {
    id: 'unlocksSpoilers',
    category: 'data',
    paragraphs: ['unlocks', 'spoilers'],
    related: ['addCharacters', 'setScenario'],
    open: openMenu(SubMenu.datamanagement, 'datamanagement')
  },
  {
    id: 'settingsOverview',
    category: 'settings',
    paragraphs: ['tabs', 'language', 'presets', 'sync'],
    images: [{ file: 'settings', after: 'tabs' }],
    related: ['settingsAutomation', 'settingsCharacters', 'settingsMonsters', 'settingsEditionRules', 'display', 'settingsInterface'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'settingsAutomation',
    category: 'settings',
    paragraphs: ['intro', 'turns', 'rewards'],
    settings: [
      'automaticFirstFigure',
      'automaticEndRound',
      'applyLongRest',
      'expireConditions',
      'activeApplyConditions',
      'moveElements',
      'scenarioRewards',
      'treasuresLoot',
      'drawRandomItem',
      'drawRandomScenario',
      'automaticUnlocking'
    ],
    related: ['turns', 'finishScenario', 'events', 'settingsOverview'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'settingsCharacters',
    category: 'settings',
    paragraphs: ['board', 'permanent', 'rules'],
    settings: [
      'characterTraits',
      'hideCharacterHP',
      'hideCharacterLoot',
      'hideCharacterXP',
      'characterCompact',
      'characterSheetCompact',
      'characterIdentities',
      'characterIdentityHint',
      'characterSortIndex',
      'characterItemsPermanent',
      'characterItemsPermanentActive',
      'characterAttackModifierDeckPermanentActive',
      'automaticAttackModifierFullscreen',
      'battleGoalsCharacter'
    ],
    related: ['characterBoard', 'characterSheet', 'items', 'amDeck'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'settingsMonsters',
    category: 'settings',
    paragraphs: ['monsters', 'values', 'cards', 'decks'],
    settings: [
      'monsters',
      'calculateStats',
      'calculateShieldStats',
      'calculateAdvantageStats',
      'showFullAbilityCard',
      'showExpandedAbilityCard',
      'abilityNumbers',
      'hideStats',
      'standeeStats',
      'removeUnusedMonster',
      'monsterAttackModifierDeck',
      'allyAttackModifierDeck'
    ],
    related: ['monsterStats', 'monsterAbilities', 'amDeck'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'settingsEditionRules',
    category: 'settings',
    paragraphs: ['intro', 'fh', 'gh2e', 'bb', 'house'],
    settings: [
      'fhGhItems',
      'fhGh2eItems',
      'unlockEnvelopeBuildings',
      'alwaysAllyAttackModifierDeck',
      'alwaysHazardousTerrain',
      'gh2eFhItems',
      'gh2eImbuement',
      'gh2eImbuementKeep',
      'alwaysGh2eImbuement',
      'gh2eForceFactionEnvelopes',
      'bbChars',
      'bbAm',
      'bbStandeeLimit'
    ],
    related: ['editionNotes', 'fhExtras', 'gh2eSheet', 'forteller'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'display',
    category: 'settings',
    paragraphs: ['theme', 'layout', 'size', 'board', 'css'],
    settings: [
      'automaticTheme',
      'fhStyle',
      'artwork',
      'animations',
      'statAnimations',
      'characterAttackModifierAnimate',
      'columns',
      'columnsForce',
      'autoscroll',
      'wakeLock',
      'portraitMode'
    ],
    related: ['settingsOverview', 'settingsInterface', 'keyboard']
  },
  {
    id: 'settingsInterface',
    category: 'settings',
    paragraphs: ['turns', 'hints', 'errata'],
    settings: ['turnConfirmation', 'initiativeRoundConfirm', 'hints', 'tooltips', 'helpIcons', 'errata'],
    related: ['tips', 'display', 'settingsPreferences']
  },
  {
    id: 'settingsPreferences',
    category: 'settings',
    paragraphs: ['controls', 'undo', 'debug', 'soundboard'],
    settings: ['pressDoubleClick', 'dragFigures', 'dragValues', 'scrollWheelValues'],
    related: ['controls', 'undo', 'tools', 'about'],
    open: openMenu(SubMenu.settings, 'settings')
  },
  {
    id: 'keyboard',
    category: 'reference',
    paragraphs: ['intro', 'table', 'menu', 'mainMenu'],
    settings: ['keyboardShortcuts'],
    related: ['controls', 'entityMenu']
  },
  {
    id: 'gameClock',
    category: 'reference',
    paragraphs: ['clock', 'round'],
    settings: ['gameClock', 'automaticGameClock', 'gameClockMerge', 'automaticGameClockFocus', 'roundClock'],
    related: ['turns']
  },
  { id: 'tools', category: 'reference', paragraphs: ['list'], related: ['editionData', 'otherDevices'] },
  {
    id: 'editionNotes',
    category: 'reference',
    paragraphs: ['gh', 'fh', 'others', 'solo'],
    related: ['editions', 'gh2eSheet', 'fhSheet', 'rpg']
  },
  {
    id: 'rpg',
    category: 'reference',
    paragraphs: ['intro', 'speed', 'actions', 'sheet', 'powers', 'summons', 'conditions'],
    editions: ['rpg'],
    images: [
      { file: 'rpg-monster', after: 'actions' },
      { file: 'rpg-sheet', after: 'sheet' }
    ],
    settings: ['activeStandees', 'characterTraits'],
    related: ['editionNotes', 'monsterAbilities', 'characterSheet', 'entityMenu', 'summons'],
    open: openMenu(SubMenu.monster_add, 'monster.add')
  },
  {
    id: 'about',
    category: 'reference',
    paragraphs: ['updates', 'install', 'feedback'],
    related: ['exportImport'],
    open: openMenu(SubMenu.about, 'about')
  },
  { id: 'tips', category: 'tips', paragraphs: ['list'], settings: ['hints', 'tooltips'], related: ['controls', 'keyboard'] },
  {
    id: 'faq',
    category: 'tips',
    paragraphs: [
      'absent',
      'stored',
      'lost',
      'move',
      'initiative',
      'envelope',
      'shop',
      'perks',
      'calendar',
      'sticker',
      'prevented',
      'missingData'
    ],
    related: ['absent', 'yourData', 'exportImport', 'otherDevices', 'addCharacters', 'connectionState', 'editionData', 'fhCalendar']
  }
];

export const ghsHelpTopicAvailable = function (topic: HelpTopic): boolean {
  return !topic.editions || !gameManager.game.edition || topic.editions.includes(gameManager.game.edition);
};

export const ghsHelpTopic = function (id: string | undefined | null): HelpTopic | undefined {
  return id ? helpTopics.find((topic) => topic.id === id) : undefined;
};

export const ghsHelpTopicKeys = function (topic: HelpTopic): string[] {
  return ['help.topic.' + topic.id, ...topic.paragraphs.map((paragraph) => 'help.topic.' + topic.id + '.' + paragraph)];
};
