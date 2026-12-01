import { BuildingModel, GardenModel } from 'src/app/game/model/Building';
import { GameCharacterModel } from 'src/app/game/model/Character';
import { GameAttackModifierDeckModel } from 'src/app/game/model/data/AttackModifier';
import { ConditionName } from 'src/app/game/model/data/Condition';
import { EventCardIdentifier } from 'src/app/game/model/data/EventCard';
import { CountIdentifier, Identifier } from 'src/app/game/model/data/Identifier';
import { Loot, LootType } from 'src/app/game/model/data/Loot';
import { OutpostAttackModel } from 'src/app/game/model/data/OutpostAttack';
import { PetIdentifier } from 'src/app/game/model/data/PetCard';
import { GameScenarioModel } from 'src/app/game/model/Scenario';

export class Party {
  id: number = 0;
  name: string = '';
  edition: string | undefined;
  conditions: ConditionName[] = [];
  battleGoalEditions: string[] = [];
  filteredBattleGoals: Identifier[] = [];
  filteredItems: Identifier[] = [];
  location: string = '';
  notes: string = '';
  achievementsList: string[] = [];
  reputation: number = 0;
  prosperity: number = 0;
  scenarios: GameScenarioModel[] = [];
  conclusions: GameScenarioModel[] = [];
  casualScenarios: GameScenarioModel[] = [];
  manualScenarios: GameScenarioModel[] = [];
  campaignMode: boolean = false;
  globalAchievementsList: string[] = [];
  treasures: Identifier[] = [];
  donations: number = 0;
  players: string[] = [];
  characters: GameCharacterModel[] = [];
  availableCharacters: GameCharacterModel[] = [];
  retirements: GameCharacterModel[] = [];
  unlockedItems: CountIdentifier[] = [];
  unlockedCharacters: string[] = [];
  level: number = 1;
  levelCalculation: boolean = true;
  levelAdjustment: number = 0;
  bonusAdjustment: number = 0;
  ge5Player: boolean = true;
  playerCount: number = -1;
  solo: boolean = false;
  envelopeB: boolean = false;
  eventDecks: Partial<Record<string, string[]>> = {};
  eventCards: EventCardIdentifier[] = [];

  // FH
  weeks: number = 0;
  weekSections: Partial<Record<number, string[]>> = {};
  loot: Partial<Record<LootType, number>> = {};
  randomItemLooted: GameScenarioModel[] = [];
  inspiration: number = 0;
  defense: number = 0;
  soldiers: number = 0;
  morale: number = 0;
  townGuardPerks: number = 0;
  townGuardPerkSections: string[] = [];
  campaignStickers: string[] = [];
  townGuardDeck: GameAttackModifierDeckModel | undefined;
  outpostAttack: OutpostAttackModel | undefined;
  buildings: BuildingModel[] = [];
  pets: PetIdentifier[] = [];
  specialItems: Identifier[] = [];

  lootDeckEnhancements: Loot[] = [];
  lootDeckFixed: LootType[] = [];
  lootDeckSections: string[] = [];

  trials: number = -1;
  garden: GardenModel | undefined;

  // GH2E
  factionReputation: Partial<Record<string, number>> = {};
  factionUnlocks: string[] = [];
  imbuement: number = 0;
}
