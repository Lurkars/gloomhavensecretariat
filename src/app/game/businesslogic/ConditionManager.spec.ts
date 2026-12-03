import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { Condition, ConditionName, EntityCondition, EntityConditionState } from 'src/app/game/model/data/Condition';
import { AdditionalIdentifier } from 'src/app/game/model/data/Identifier';

function buildCharacter(): Character {
  const data = Object.assign(new CharacterData(), { name: 'brute', edition: 'gh', stats: [new CharacterStat(1, 10)] });
  const character = new Character(data, 1);
  character.health = 10;
  return character;
}

describe('ConditionManager', () => {
  const conditionManager = gameManager.conditionManager;
  let activeApplyConditionsAuto: ConditionName[];

  beforeEach(() => {
    activeApplyConditionsAuto = settingsManager.settings.activeApplyConditionsAuto;
    settingsManager.settings.activeApplyConditionsAuto = [ConditionName.ward];
    gameManager.game.figures = [];
  });

  afterEach(() => {
    settingsManager.settings.activeApplyConditionsAuto = activeApplyConditionsAuto;
    gameManager.game.figures = [];
  });

  describe('applyConditionsTurn', () => {
    it('applies wound damage', () => {
      const character = buildCharacter();
      character.entityConditions.push(new EntityCondition(ConditionName.wound));

      conditionManager.applyConditionsTurn(character, character);

      expect(character.health).toBe(9);
    });

    it('applies ward to wound damage within the same state change', () => {
      const character = buildCharacter();
      character.entityConditions.push(new EntityCondition(ConditionName.wound, 3));
      character.entityConditions.push(new EntityCondition(ConditionName.ward));

      conditionManager.applyConditionsTurn(character, character);

      // ward halves the damage, rounded down
      expect(character.health).toBe(9);
      expect(character.entityConditions.find((condition) => condition.name === ConditionName.ward)?.expired).toBe(true);
    });
  });

  function names(character: Character): string[] {
    return character.entityConditions.filter((condition) => !condition.expired).map((condition) => condition.name);
  }

  describe('immunities', () => {
    it('only accepts known conditions', () => {
      expect(conditionManager.canSetImmunity(ConditionName.stun)).toBe(true);
      expect(conditionManager.canSetImmunity(ConditionName.invalid)).toBe(false);
      expect(conditionManager.canSetImmunity('unknown')).toBe(false);
    });

    it('prevents immune conditions', () => {
      const character = buildCharacter();
      expect(conditionManager.setImmunity([character], ConditionName.stun, true)).toBe(true);
      conditionManager.addCondition(character, character, new Condition(ConditionName.stun));
      expect(names(character)).toEqual([]);

      conditionManager.setImmunity([character], ConditionName.stun, false);
      conditionManager.addCondition(character, character, new Condition(ConditionName.stun));
      expect(names(character)).toEqual([ConditionName.stun]);
    });
  });

  describe('manual conditions', () => {
    it('only allows conditions of entities', () => {
      expect(conditionManager.canAddManualCondition(new Condition(ConditionName.stun))).toBe(true);
      expect(conditionManager.canAddManualCondition(new Condition(ConditionName.bless))).toBe(false);
      expect(conditionManager.canAddManualCondition(new Condition(ConditionName.invalid))).toBe(false);
    });

    it('turns muddle into strengthen with the item', () => {
      const character = buildCharacter();
      expect(conditionManager.manualCondition(character, new Condition(ConditionName.muddle)).name).toBe(ConditionName.muddle);
      character.progress.equippedItems = [new AdditionalIdentifier('108', 'gh')];
      expect(conditionManager.manualCondition(character, new Condition(ConditionName.muddle)).name).toBe(ConditionName.strengthen);
    });
  });

  describe('addCondition', () => {
    it('replaces a condition by its upgrade', () => {
      const character = buildCharacter();
      conditionManager.addCondition(character, character, new Condition(ConditionName.wound));
      conditionManager.addCondition(character, character, new Condition(ConditionName.wound_x, 2));
      expect(names(character)).toEqual([ConditionName.wound_x]);

      conditionManager.addCondition(character, character, new Condition(ConditionName.wound));
      expect(names(character)).toEqual([ConditionName.wound_x]);
    });

    it('stacks stackable conditions', () => {
      const character = buildCharacter();
      conditionManager.addCondition(character, character, new Condition(ConditionName.chill));
      conditionManager.addCondition(character, character, new Condition(ConditionName.chill, 2));
      expect(character.entityConditions.map((condition) => [condition.name, condition.value])).toEqual([[ConditionName.chill, 3]]);
    });

    it('lets safeguard prevent a negative condition', () => {
      const character = buildCharacter();
      conditionManager.addCondition(character, character, new Condition(ConditionName.safeguard));
      conditionManager.addCondition(character, character, new Condition(ConditionName.stun));
      expect(names(character)).toEqual([]);
    });
  });

  describe('condition values', () => {
    it('only sets values of stacking or upgrade conditions', () => {
      expect(conditionManager.canSetConditionValue(ConditionName.chill, 2)).toBe(true);
      expect(conditionManager.canSetConditionValue(ConditionName.wound_x, 2)).toBe(true);
      expect(conditionManager.canSetConditionValue(ConditionName.stun, 2)).toBe(false);
      expect(conditionManager.canSetConditionValue(ConditionName.chill, -1)).toBe(false);
      expect(conditionManager.canSetConditionValue(ConditionName.chill, 1.5)).toBe(false);
    });

    it('sets, lowers and removes the value', () => {
      const character = buildCharacter();
      const value = () => character.entityConditions.find((condition) => condition.name === ConditionName.chill)?.value;
      conditionManager.setConditionValue(character, character, ConditionName.chill, 4);
      expect(value()).toBe(4);
      conditionManager.setConditionValue(character, character, ConditionName.chill, 1);
      expect(value()).toBe(1);
      conditionManager.setConditionValue(character, character, ConditionName.chill, 0);
      expect(value()).toBeUndefined();
    });
  });

  describe('expire and restore', () => {
    it('counts chill down and up again', () => {
      const character = buildCharacter();
      character.entityConditions.push(new EntityCondition(ConditionName.chill, 2));
      const chill = character.entityConditions[0];

      conditionManager.expireConditions(character, character);
      expect([chill.value, chill.expired]).toEqual([1, false]);
      conditionManager.expireConditions(character, character);
      expect([chill.value, chill.expired]).toEqual([1, true]);

      conditionManager.restoreConditions(character);
      expect([chill.value, chill.expired]).toEqual([1, false]);
      conditionManager.restoreConditions(character);
      expect([chill.value, chill.expired]).toEqual([2, false]);
    });

    it('expires conditions in expire state and restores them', () => {
      const character = buildCharacter();
      const stun = new EntityCondition(ConditionName.stun);
      stun.state = EntityConditionState.expire;
      const muddle = new EntityCondition(ConditionName.muddle);
      character.entityConditions.push(stun, muddle);

      conditionManager.expireConditions(character, character);
      expect([stun.expired, muddle.expired]).toEqual([true, false]);
      conditionManager.restoreConditions(character);
      expect(stun.expired).toBe(false);
    });
  });

  describe('after turn conditions', () => {
    afterEach(() => vi.restoreAllMocks());

    it('applies bane after the next turn and reverts it', () => {
      const character = buildCharacter();
      const changeHealth = vi.spyOn(gameManager.entityManager, 'changeHealth').mockImplementation((entity, figure, value) => {
        entity.health += value;
      });
      vi.spyOn(gameManager.entityManager, 'checkHealth').mockImplementation(() => undefined);
      character.health = 20;
      const bane = new EntityCondition(ConditionName.bane);
      character.entityConditions.push(bane);

      conditionManager.applyConditionsAfter(character, character);
      expect([bane.state, bane.expired, character.health]).toEqual([EntityConditionState.turn, false, 20]);

      conditionManager.applyConditionsAfter(character, character);
      expect(changeHealth).toHaveBeenCalledWith(character, character, -10, true);
      expect([bane.expired, character.health]).toEqual([true, 10]);

      conditionManager.unapplyConditionsAfter(character, character);
      expect([bane.expired, character.health]).toEqual([false, 20]);
    });
  });

  describe('remove and reduce', () => {
    it('removes conditions with the same permanence only', () => {
      const character = buildCharacter();
      conditionManager.addCondition(character, character, new Condition(ConditionName.stun), true);
      conditionManager.removeCondition(character, character, new Condition(ConditionName.stun));
      expect(names(character)).toEqual([ConditionName.stun]);
      conditionManager.removeCondition(character, character, new Condition(ConditionName.stun), true);
      expect(names(character)).toEqual([]);
    });

    it('counts stackable conditions down and removes immunity placeholders', () => {
      const character = buildCharacter();
      const bless = new EntityCondition(ConditionName.bless, 2);
      const stun = new EntityCondition(ConditionName.stun);
      character.entityConditions.push(bless, stun);

      conditionManager.reduceCondition(character, character, bless);
      conditionManager.reduceCondition(character, character, stun);
      expect(character.entityConditions.map((condition) => [condition.name, condition.value])).toEqual([[ConditionName.bless, 1]]);

      character.immunities = [ConditionName.poison];
      conditionManager.reduceCondition(character, character, new EntityCondition(ConditionName.poison));
      expect(character.immunities).toEqual([]);
    });

    it('declines heal and shield', () => {
      const character = buildCharacter();
      const heal = new EntityCondition(ConditionName.heal, 2);
      heal.highlight = true;
      conditionManager.declineApplyCondition(character, character, heal);
      expect([heal.highlight, heal.expired]).toEqual([false, true]);
    });
  });
});
