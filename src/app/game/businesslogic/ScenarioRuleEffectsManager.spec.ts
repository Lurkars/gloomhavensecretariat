import { gameManager } from 'src/app/game/businesslogic/Managers';
import { createTestMonster, createTestMonsterEntity, resetTestGame } from 'src/app/game/commands/commandsTestHelpers';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import {
  ScenarioFigureRule,
  ScenarioFigureRuleIdentifier,
  ScenarioRule,
  ScenarioRuleIdentifier
} from 'src/app/game/model/data/ScenarioRule';
import { SHARED_HP_TAG } from 'src/app/game/model/Entity';
import { Scenario } from 'src/app/game/model/Scenario';

function figureRule(type: 'shareHp' | 'unshareHp', name: string, value: string = ''): ScenarioFigureRule {
  return Object.assign(new ScenarioFigureRule(), {
    type,
    value,
    identifier: new ScenarioFigureRuleIdentifier(name, 'test', 'monster')
  });
}

function applyRule(rule: ScenarioRule) {
  gameManager.game.scenario = new Scenario(Object.assign(new ScenarioData(), { edition: 'test', index: '1', rules: [rule] }));
  const identifier = Object.assign(new ScenarioRuleIdentifier(), { edition: 'test', scenario: '1', index: 0, section: false });
  gameManager.scenarioRuleEffectsManager.applyRule(rule, identifier);
}

describe('ScenarioRuleEffectsManager', () => {
  beforeEach(() => resetTestGame());

  describe('shared hit points', () => {
    it('links entities and sets them to the lowest current hit points', () => {
      const a = createTestMonsterEntity(createTestMonster('boss-a'), 1);
      const b = createTestMonsterEntity(createTestMonster('boss-b'), 1);
      a.health = 5;
      b.health = 3;

      applyRule(Object.assign(new ScenarioRule('true'), { figures: [figureRule('shareHp', 'boss-a|boss-b', 'boss')] }));

      expect(a.tags).toContain(SHARED_HP_TAG + 'boss');
      expect(b.tags).toContain(SHARED_HP_TAG + 'boss');
      expect(a.health).toBe(3);
      expect(b.health).toBe(3);
    });

    it('keeps linked entities in sync on every health change until unshared', () => {
      const a = createTestMonsterEntity(createTestMonster('boss-a'), 1);
      const monsterB = createTestMonster('boss-b');
      const b = createTestMonsterEntity(monsterB, 1);
      applyRule(Object.assign(new ScenarioRule('true'), { figures: [figureRule('shareHp', 'boss-a|boss-b')] }));

      gameManager.entityManager.changeHealth(b, monsterB, -2);
      expect(a.health).toBe(3);

      applyRule(Object.assign(new ScenarioRule('true'), { figures: [figureRule('unshareHp', 'boss-a|boss-b')] }));
      expect(a.tags.some((tag) => tag.startsWith(SHARED_HP_TAG))).toBe(false);

      gameManager.entityManager.changeHealth(b, monsterB, -1);
      expect(b.health).toBe(2);
      expect(a.health).toBe(3);
    });

    it('kills all linked entities together', () => {
      const monsterA = createTestMonster('boss-a');
      const a = createTestMonsterEntity(monsterA, 1);
      const b = createTestMonsterEntity(createTestMonster('boss-b'), 1);
      applyRule(Object.assign(new ScenarioRule('true'), { figures: [figureRule('shareHp', 'boss-a|boss-b')] }));

      gameManager.entityManager.changeHealth(a, monsterA, -10);
      expect(a.dead).toBe(true);
      expect(b.dead).toBe(true);
    });
  });

  describe('stat effect references', () => {
    it('replaces X in action values with the reference value', () => {
      const boss = createTestMonster('boss-a');
      createTestMonsterEntity(boss, 1);
      const minions = createTestMonster('minion');
      createTestMonsterEntity(minions, 1);
      createTestMonsterEntity(minions, 2);

      applyRule(
        Object.assign(new ScenarioRule('true'), {
          statEffects: [
            {
              identifier: new ScenarioFigureRuleIdentifier('boss-a', 'test', 'monster'),
              reference: Object.assign(new ScenarioFigureRule(), {
                type: 'killed',
                value: '3',
                identifier: new ScenarioFigureRuleIdentifier('minion', 'test', 'monster')
              }),
              statEffect: { actions: [{ type: 'shield', value: '[Math.max(0,X)]' }] },
              note: ''
            }
          ]
        })
      );

      expect(boss.statEffect?.actions?.[0].value).toBe('[Math.max(0,1)]');
    });
  });
});
