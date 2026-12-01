import { ElementModel } from 'src/app/game/model/data/Element';
import { AdditionalIdentifier } from 'src/app/game/model/data/Identifier';
import { MonsterStatEffect } from 'src/app/game/model/data/MonsterStat';
import { ObjectiveData } from 'src/app/game/model/data/ObjectiveData';
import { MonsterStandeeData } from 'src/app/game/model/data/RoomData';
import { GameScenarioModel } from 'src/app/game/model/Scenario';

export class ScenarioRule {
  round: string;
  start: boolean = false;
  always: boolean = false;
  alwaysApply: boolean = false;
  alwaysApplyTurn: 'turn' | 'after' | false = false;
  once: boolean = false;
  requiredRooms: number[] = [];
  requiredRules: ScenarioRuleIdentifier[] = [];
  disablingRules: ScenarioRuleIdentifier[] = [];
  requiredScenarios: GameScenarioModel[] = [];
  requiredGlobalAchievements: string[] = [];
  note: string = '';
  noteTop: string = '';
  rooms: number[] = [];
  sections: string[] = [];
  figures: ScenarioFigureRule[] = [];
  spawns: MonsterSpawnData[] = [];
  objectiveSpawns: ObjectiveSpawnData[] = [];
  elements: ElementModel[] = [];
  elementTrigger: ElementModel[] = [];
  disableRules: ScenarioRuleIdentifier[] = [];
  treasures: number | string | ('G' | number)[] = [];
  randomDungeon: RandomDungeonRule | undefined;
  statEffects: StatEffectRule[] = [];
  finish: 'won' | 'lost' | 'round' | undefined = undefined;
  reverseInitiative: boolean = false;
  active: boolean = false;

  constructor(round: string) {
    this.round = round;
  }
}

export class MonsterSpawnData {
  monster: MonsterStandeeData;
  count: string | number;
  marker: string;
  summon: boolean;
  manual: boolean;
  manualMin: number;
  manualMax: number;

  constructor(monsterSpawnData: MonsterSpawnData) {
    this.monster = monsterSpawnData.monster as MonsterStandeeData;
    this.count = monsterSpawnData.count || 1;
    this.marker = monsterSpawnData.marker || '';
    this.summon = monsterSpawnData.summon || false;
    this.manual = monsterSpawnData.manual || false;
    this.manualMin = monsterSpawnData.manualMin || 0;
    this.manualMax = monsterSpawnData.manualMax || 0;
  }
}

export class ObjectiveSpawnData {
  objective: ObjectiveData;
  count: string | number;
  marker: string;
  summon: boolean;
  manual: boolean;
  manualMin: number;
  manualMax: number;

  constructor(objectiveSpawnData: ObjectiveSpawnData) {
    this.objective = objectiveSpawnData.objective;
    this.count = objectiveSpawnData.count || '';
    this.marker = objectiveSpawnData.marker || '';
    this.summon = objectiveSpawnData.summon || false;
    this.manual = objectiveSpawnData.manual || false;
    this.manualMin = objectiveSpawnData.manualMin || 0;
    this.manualMax = objectiveSpawnData.manualMax || 0;
  }
}

export class ScenarioFigureRule {
  identifier: ScenarioFigureRuleIdentifier | undefined = undefined;
  identifierRef: number | undefined = undefined;
  type: ScenarioFigureRuleTypes = 'present';
  value: string = '';
  scenarioEffect: boolean = false;
}

export type ScenarioFigureRuleTypes =
  | 'present'
  | 'dead'
  | 'killed'
  | 'initiative'
  | 'gainCondition'
  | 'loseCondition'
  | 'losePermanentCondition'
  | 'permanentCondition'
  | 'damage'
  | 'setHp'
  | 'heal'
  | 'discard'
  | 'toggleOff'
  | 'toggleOn'
  | 'transfer'
  | 'transferEntities'
  | 'remove'
  | 'removeEntity'
  | 'amAdd'
  | 'amRemove'
  | 'setAbility'
  | 'removeAbility'
  | 'drawAbility'
  | 'shuffleAbilities'
  | 'discardAbilityToBottom'
  | 'dormant'
  | 'activate'
  | 'onTurn'
  | 'afterTurn'
  | 'toggleAfterTurnSummon'
  | 'killLowest'
  | 'exhausted'
  | 'shareHp'
  | 'unshareHp';

export const HiddenScenarioFigureRuleTypes: ScenarioFigureRuleTypes[] = [
  'present',
  'dead',
  'killed',
  'exhausted',
  'initiative',
  'onTurn',
  'afterTurn'
];

export class ScenarioFigureRuleIdentifier extends AdditionalIdentifier {
  hp: string | undefined;
  health: string | undefined;
  conditions: string[] | undefined;
  number: string | undefined;
  identity: number | undefined;
  personalQuest: string | undefined;
}

export class RandomDungeonRule {
  monsterCount: number = 3;
  monsterCards: string[] | undefined;
  dungeonCount: number = 3;
  dungeonCards: string[] | undefined;
  initial: boolean = true;
}

export class StatEffectRule {
  identifier: ScenarioFigureRuleIdentifier;
  reference: ScenarioFigureRule | undefined = undefined;
  statEffect: MonsterStatEffect;
  note: string;

  constructor(
    identifier: ScenarioFigureRuleIdentifier,
    reference: ScenarioFigureRule | undefined,
    statEffect: MonsterStatEffect,
    note: string
  ) {
    this.identifier = identifier;
    this.reference = reference;
    this.statEffect = statEffect;
    this.note = note;
  }
}

export class ScenarioRuleIdentifier {
  edition: string = '';
  scenario: string = '';
  group: string | undefined;
  index: number = -1;
  section: boolean = false;
}
