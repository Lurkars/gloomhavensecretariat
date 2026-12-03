import { gameManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { EditionData } from 'src/app/game/model/data/EditionData';
import { Identifier } from 'src/app/game/model/data/Identifier';
import { LootType } from 'src/app/game/model/data/Loot';
import { RoomData, TreasureReward } from 'src/app/game/model/data/RoomData';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { GameScenarioModel, Scenario } from 'src/app/game/model/Scenario';

function buildCharacter(name: string = 'brute'): Character {
  const character = new Character(Object.assign(new CharacterData(), { name, edition: 'gh', stats: [new CharacterStat(1, 10)] }), 1);
  character.treasures = [];
  return character;
}

function room(roomNumber: number, treasures: ('G' | number)[]): RoomData {
  return Object.assign(new RoomData(), { roomNumber, treasures });
}

describe('TreasureManager', () => {
  const treasureManager = gameManager.treasureManager;
  let character: Character;

  beforeEach(() => {
    character = buildCharacter();
    gameManager.game.figures = [character];
    gameManager.game.party.treasures = [];
    gameManager.game.party.manualScenarios = [];
    gameManager.game.party.scenarios = [];
    gameManager.game.party.campaignStickers = [];
    gameManager.game.party.achievementsList = [];
    gameManager.game.party.weekSections = {};
    gameManager.game.party.weeks = 3;
    vi.spyOn(gameManager.personalQuestManager, 'trackPersonalQuestProgress').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    gameManager.game.figures = [];
    gameManager.editionManager.editionData = [];
  });

  describe('scenario treasure strings', () => {
    it('parses numbered, looted and goal treasures', () => {
      expect(treasureManager.parseScenarioTreasure(7)).toEqual({ goal: false, goalIndex: -1, number: 7 });
      expect(treasureManager.parseScenarioTreasure('7:gold-15')).toEqual({ goal: false, goalIndex: -1, number: 7 });
      expect(treasureManager.parseScenarioTreasure('G-2')).toEqual({ goal: true, goalIndex: 2, number: NaN });
    });

    it('reads the reward results of a looted treasure', () => {
      expect(treasureManager.treasureRewardsFromString('7')).toEqual([]);
      expect(treasureManager.treasureRewardsFromString('7:12+data.items.x|33:a')).toEqual([['12', 'data.items.x'], ['33:a']]);
    });

    it('only removes treasures the character has', () => {
      character.treasures = [7, 'G-1'];
      expect(treasureManager.canRemoveScenarioTreasure(character, 7)).toBe(true);
      expect(treasureManager.canRemoveScenarioTreasure(character, 'G-1')).toBe(true);
      expect(treasureManager.canRemoveScenarioTreasure(character, 8)).toBe(false);
    });
  });

  describe('applyTreasureReward', () => {
    it('adds gold, experience, battle goals and loot', () => {
      const gold = character.progress.gold;
      const experience = character.progress.experience;
      const battleGoals = character.progress.battleGoals;
      const loot = character.loot;

      ['gold:15', 'experience:10', 'battleGoal:1', 'loot:2'].forEach((reward) =>
        treasureManager.applyTreasureReward(character, new TreasureReward(reward), 'gh')
      );

      expect(character.progress.gold).toBe(gold + 15);
      expect(character.progress.experience).toBe(experience + 10);
      expect(character.progress.battleGoals).toBe(battleGoals + 1);
      expect(character.loot).toBe(loot + 2);
      expect(gameManager.personalQuestManager.trackPersonalQuestProgress).toHaveBeenCalledTimes(2);
    });

    it('adds resources', () => {
      character.progress.loot = { [LootType.lumber]: 1 };
      treasureManager.applyTreasureReward(character, new TreasureReward('resource:lumber-2+hide-1'), 'fh');
      expect(character.progress.loot).toEqual({ [LootType.lumber]: 3, [LootType.hide]: 1 });
    });

    it('changes the health through the entity manager', () => {
      const changeHealth = vi.spyOn(gameManager.entityManager, 'changeHealth').mockImplementation(() => undefined);
      treasureManager.applyTreasureReward(character, new TreasureReward('damage:3'), 'gh');
      treasureManager.applyTreasureReward(character, new TreasureReward('heal:2'), 'gh');
      expect(changeHealth.mock.calls.map((call) => call[2])).toEqual([-3, 2]);
    });

    it('updates the campaign', () => {
      treasureManager.applyTreasureReward(character, new TreasureReward('calendarSection:11.1-2'), 'fh');
      treasureManager.applyTreasureReward(character, new TreasureReward('campaignSticker:sticker'), 'fh');
      treasureManager.applyTreasureReward(character, new TreasureReward('partyAchievement:achievement'), 'fh');
      expect(gameManager.game.party.weekSections[5]).toEqual(['11.1']);
      expect(gameManager.game.party.campaignStickers).toEqual(['sticker']);
      expect(gameManager.game.party.achievementsList).toEqual(['achievement']);
    });

    it('unlocks a scenario only once', () => {
      treasureManager.applyTreasureReward(character, new TreasureReward('scenario:52'), 'gh');
      treasureManager.applyTreasureReward(character, new TreasureReward('scenario:52'), 'gh');
      gameManager.game.party.scenarios = [new GameScenarioModel('53', 'gh')];
      treasureManager.applyTreasureReward(character, new TreasureReward('scenario:53'), 'gh');
      expect(gameManager.game.party.manualScenarios.map((model) => model.index)).toEqual(['52']);
    });
  });

  describe('lootTreasure', () => {
    beforeEach(() => {
      gameManager.editionManager.editionData = [
        Object.assign(new EditionData('gh', [], [], [], [], [], []), { treasures: ['gold:10', 'experience:5|gold:1'], treasureOffset: 10 })
      ];
    });

    it('applies the rewards of the treasure with the edition offset', () => {
      const gold = character.progress.gold;
      const experience = character.progress.experience;
      treasureManager.lootTreasure(character, 11, 'gh');
      expect(character.progress.experience).toBe(experience + 5);
      expect(character.progress.gold).toBe(gold + 1);
    });

    it('ignores invalid treasure indices', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const gold = character.progress.gold;
      expect(treasureManager.lootTreasure(character, 20, 'gh')).toEqual([]);
      expect(character.progress.gold).toBe(gold);
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe('getTreasures', () => {
    function scenario(): Scenario {
      const scenario = new Scenario(
        Object.assign(new ScenarioData(), { edition: 'gh', index: '1', rooms: [room(1, [3, 'G']), room(2, [4])] })
      );
      scenario.revealedRooms = [1];
      return scenario;
    }

    it('lists the treasures of revealed rooms or all rooms', () => {
      const section = new Scenario(Object.assign(new ScenarioData(), { edition: 'gh', index: '1.1', rooms: [room(3, [5])] }));
      section.revealedRooms = [3];
      expect(treasureManager.getTreasures(scenario(), [section])).toEqual([3, 'G', 5]);
      expect(treasureManager.getTreasures(scenario(), [], false, true)).toEqual([3, 'G', 4]);
    });

    it('lists only unlooted treasures', () => {
      character.treasures = ['G-1'];
      gameManager.game.party.treasures = [new Identifier('3', 'gh')];
      expect(treasureManager.getTreasures(scenario(), [], true, true)).toEqual([4]);
    });

    it('lists all treasures of a scenario and its sections', () => {
      vi.spyOn(gameManager.scenarioManager, 'getSections').mockReturnValue([
        Object.assign(new ScenarioData(), { edition: 'gh', index: '1.1', rooms: [room(3, [5])] })
      ]);
      expect(treasureManager.getAllTreasures(scenario())).toEqual([3, 'G', 4, 5]);
    });
  });
});
