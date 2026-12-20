import { Editional } from 'src/app/game/model/data/Editional';
import { Identifier } from 'src/app/game/model/data/Identifier';
import { LootDeckConfig, LootType } from 'src/app/game/model/data/Loot';
import { ObjectiveData } from 'src/app/game/model/data/ObjectiveData';
import { RoomData } from 'src/app/game/model/data/RoomData';
import { ScenarioFigureRule, ScenarioRule } from 'src/app/game/model/data/ScenarioRule';
import { Spoilable } from 'src/app/game/model/data/Spoilable';
import { WorldMapCoordinates, WorldMapOverlay } from 'src/app/game/model/data/WorldMap';
import { GameScenarioModel } from 'src/app/game/model/Scenario';

export class ScenarioData implements Editional, Spoilable {
  name: string = '';
  index: string = '';
  errata: string = '';
  coordinates: WorldMapCoordinates | undefined;
  unlocks: string[] = [];
  blocks: string[] = [];
  requires: string[][] = [];
  requirements: ScenarioRequirement[] = [];
  links: string[] = [];
  forcedLinks: string[] = [];
  group: string | undefined;
  flowChartGroup: string | undefined;
  monsters: string[] = [];
  allies: string[] = [];
  allied: string[] = [];
  drawExtra: string[] = [];
  objectives: ObjectiveData[] = [];
  rooms: RoomData[] = ([] = []);
  marker: string = '';
  rules: ScenarioRule[] = [];
  initial: boolean = false;
  random: boolean = false;
  solo: string | undefined;
  allyDeck: boolean = false;
  eventType: string | undefined;
  lootDeckConfig: LootDeckConfig = {};
  parent: string | undefined;
  parentSections: string[][] = [];
  blockedSections: string[] = [];
  resetRound: 'visible' | 'visibleKeep' | 'hidden' | 'hiddenKeep' | undefined; // "Keep" suffix will reset even rounds to round 2 instead of round 1
  rewards: ScenarioRewards | undefined;
  retirement: string = '';
  conclusion: boolean = false;
  repeatable: boolean = false;
  named: boolean = false;
  hideIndex: boolean = false;
  complexity: number = 0;
  level: number | undefined;
  overlays: ScenarioOverlay[] = [];
  spotlight: boolean = false;
  recaps: ScenarioRecap[] = [];
  forteller: string | undefined;

  // from Editional
  edition: string = '';

  // from Spoilable
  spoiler: boolean = false;

  constructor(scenarioData: ScenarioData | undefined = undefined) {
    if (scenarioData) {
      this.name = scenarioData.name;
      this.errata = scenarioData.errata;
      this.index = scenarioData.index;
      this.unlocks = scenarioData.unlocks;
      this.blocks = scenarioData.blocks;
      this.requires = scenarioData.requires;
      this.requirements = scenarioData.requirements || [];
      this.links = scenarioData.links;
      this.forcedLinks = scenarioData.forcedLinks;
      this.group = scenarioData.group;
      this.flowChartGroup = scenarioData.flowChartGroup;
      this.monsters = scenarioData.monsters;
      this.allies = scenarioData.allies;
      this.allied = scenarioData.allied;
      this.drawExtra = scenarioData.drawExtra;
      this.objectives = scenarioData.objectives;
      this.rooms = scenarioData.rooms;
      this.marker = scenarioData.marker;
      this.rules = scenarioData.rules;
      this.initial = scenarioData.initial;
      this.random = scenarioData.random;
      this.solo = scenarioData.solo;
      this.allyDeck = scenarioData.allyDeck;
      this.lootDeckConfig = scenarioData.lootDeckConfig;
      this.parent = scenarioData.parent;
      this.parentSections = scenarioData.parentSections;
      this.blockedSections = scenarioData.blockedSections;
      this.resetRound = scenarioData.resetRound;
      this.rewards = scenarioData.rewards;
      this.retirement = scenarioData.retirement;
      this.conclusion = scenarioData.conclusion;
      this.repeatable = scenarioData.repeatable;
      this.edition = scenarioData.edition;
      this.spoiler = scenarioData.spoiler;
      this.named = scenarioData.named;
      this.hideIndex = scenarioData.hideIndex;
      this.complexity = scenarioData.complexity;
      this.level = scenarioData.level;
      this.overlays = scenarioData.overlays;
      this.spotlight = scenarioData.spotlight;
      this.recaps = scenarioData.recaps;
      this.forteller = scenarioData.forteller;
    }
  }
}

export class ScenarioRecap {
  type: 'scenario' | 'section' | 'event' | 'other' | undefined;
  value: string | undefined;
}

export class ScenarioRequirement {
  global: string[] | undefined;
  party: string[] | undefined;
  buildings: string[] | undefined;
  campaignSticker: string[] | undefined;
  puzzle: string[] | undefined;
  characters: string[] | undefined;
  // character traits of present characters, '!' for no present character with this trait
  traits: string[] | undefined;
  scenarios: string[][] | undefined;
}

export class ScenarioRewards {
  globalAchievements: string[] = [];
  partyAchievements: string[] = [];
  lostPartyAchievements: string[] = [];
  campaignSticker: string[] = [];
  envelopes: string[] = [];
  gold: number = 0;
  experience: number = 0;
  collectiveGold: number = 0;
  reputation: number = 0;
  prosperity: number = 0;
  perks: number = 0;
  battleGoals: number = 0;
  soldiers: number = 0;
  items: string[] = [];
  chooseItem: string[][] = [];
  chooseLocation: string[] = [];
  itemDesigns: string[] = [];
  events: string[] = [];
  eventDecks: string[] = [];
  removeEvents: string[] = [];
  returnEvents: string[] = [];
  itemBlueprints: string[] = [];
  randomItemBlueprint: number = 0;
  randomItemBlueprints: string = '';
  randomItemDesign: number = 0;
  randomItemDesigns: string = '';
  randomItem: string = '';
  removeItem: string[] = [];
  characterRetirement: string = '';
  characterRetirementSkipEvents: string = '';
  randomItems: string = '';
  morale: number | string = '';
  inspiration: number | string = '';
  resources: { type: LootType; value: number | string }[] = [];
  collectiveResources: { type: LootType; value: number | string }[] = [];
  calendarSection: string[] = [];
  calendarSectionConditional: string[] = [];
  calendarSectionManual: { section: string; hint: string }[] = [];
  calendarIgnore: boolean = false;
  skipEvent: boolean = false;
  lootDeckCards: number[] = [];
  removeLootDeckCards: number[] = [];
  townGuardAm: string[] = [];
  unlockCharacter: string = '';
  chooseUnlockCharacter: string[] = [];
  lootingGold: number | string | undefined = undefined;
  custom: string = '';
  ignoredBonus: string[] = [];
  overlaySticker: WorldMapOverlay | undefined = undefined;
  overlayCampaignSticker: WorldMapOverlay | undefined = undefined;
  overlayCustomText: WorldMapOverlay | undefined = undefined;
  pet: string | undefined = undefined;
  repeatScenario: boolean = false;
  reputationFactions: string[] = [];
  factionUnlock: string = '';
  randomSideScenario: boolean = false;
  hints: ScenarioRewardHints | undefined = undefined;
  valueMapping: Record<string, ScenarioFigureRule> | undefined = undefined;
}

export class ScenarioRewardHints {
  globalAchievements: string[] = [];
  partyAchievements: string[] = [];
  lostPartyAchievements: string[] = [];
  campaignSticker: string[] = [];
  envelopes: string[] = [];
  gold: string = '';
  experience: string = '';
  collectiveGold: string = '';
  reputation: string = '';
  prosperity: string = '';
  perks: string = '';
  battleGoals: string = '';
  soldiers: string = '';
  items: string[] = [];
  chooseItem: string[] = [];
  chooseLocation: string[] = [];
  itemDesigns: string[] = [];
  events: string[] = [];
  eventDecks: string[] = [];
  removeEvents: string[] = [];
  returnEvents: string[] = [];
  itemBlueprints: string[] = [];
  randomItemBlueprint: string = '';
  randomItemDesign: string = '';
  removeItem: string[] = [];
  characterRetirement: string = '';
  characterRetirementSkipEvents: string = '';
  randomItem: string = '';
  randomItems: string = '';
  morale: string = '';
  inspiration: string = '';
  resources: string[] = [];
  collectiveResources: string[] = [];
  calendarSection: string[] = [];
  calendarSectionConditional: string[] = [];
  lootDeckCards: string[] = [];
  removeLootDeckCards: string[] = [];
  townGuardAm: string[] = [];
  unlockCharacter: string = '';
  chooseUnlockCharacter: string[] = [];
  overlaySticker: string = '';
  overlayCampaignSticker: string = '';
  overlayCustomText: string = '';
  reputationFactions: string[] = [];
  randomSideScenario: string = '';
  pet: string = '';
}

export class ScenarioFinish {
  conclusion: GameScenarioModel | undefined;
  success: boolean = false;
  battleGoals: number[] = [];
  collectiveGold: number[] = [];
  collectiveResources: Partial<Record<LootType, number>>[] = [];
  items: number[][] = [];
  chooseLocation: string | undefined;
  chooseUnlockCharacter: string | undefined;
  challenges: number = 0;
  calendarSectionConditional: boolean[] = [];
  calendarSectionManual: number[] = [];
  randomItem: Identifier | undefined = undefined;
  randomItemIndex: number = -1;
  randomItems: (Identifier | undefined)[] = [];
  randomItemBlueprints: number[] = [];
  randomItemDesigns: number[] = [];
  randomSideScenario: Identifier | undefined = undefined;
  trials: boolean[] = [];
  overlayCustomText: string = '';
}

export class ScenarioOverlay {
  type: 'obstacle' | 'difficultTerrain' | 'hazardousTerrain' | 'trap' | 'treasure' | 'loot' | undefined;
  value: string = '';
  count: number = 1;
  values: (string | number | boolean)[] = [];
  marker: string = '';
}

export function sameScenario(
  a: { edition: string; group?: string; index: string } | undefined,
  b: { edition: string; group?: string; index: string } | undefined
): boolean {
  return !!a && !!b && a.edition === b.edition && a.group === b.group && a.index === b.index;
}
