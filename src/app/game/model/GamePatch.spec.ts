import { gameManager } from 'src/app/game/businesslogic/Managers';
import {
  createTestCharacter,
  createTestMonster,
  createTestMonsterEntity,
  createTestSummon,
  resetTestGame
} from 'src/app/game/commands/commandsTestHelpers';
import { ConditionName, EntityCondition } from 'src/app/game/model/data/Condition';
import { Element, ElementState } from 'src/app/game/model/data/Element';
import { AdditionalIdentifier } from 'src/app/game/model/data/Identifier';
import { createGamePatch, plainModel } from 'src/app/game/model/GamePatch';
import { applyPatch, PatchError } from 'src/app/game/util/patch';

function change(base: any, mutate: (model: any) => void): any {
  const model = JSON.parse(JSON.stringify(base));
  mutate(model);
  return model;
}

function entity(model: any, number: number): any {
  return model.monsters[0].entities.find((value: any) => value.number === number);
}

describe('GamePatch', () => {
  let base: any;

  beforeEach(() => {
    resetTestGame();
    const character = createTestCharacter(1);
    createTestCharacter(2);
    createTestSummon(character);
    const monster = createTestMonster();
    createTestMonsterEntity(monster, 1);
    createTestMonsterEntity(monster, 2).entityConditions.push(new EntityCondition(ConditionName.poison));
    createTestMonsterEntity(monster, 3);
    gameManager.game.entitiesCounter = [{ identifier: new AdditionalIdentifier('testmonster', 'test', 'monster'), total: 3, killed: 0 }];
    base = plainModel(gameManager.game.toModel());
  });

  it('applies the patch of a change onto the same state', () => {
    const update = change(base, (model) => {
      model.round = 2;
      entity(model, 1).health = 1;
      entity(model, 2).entityConditions = [];
      model.monsters[0].entities = model.monsters[0].entities.filter((value: any) => value.number !== 3);
      model.characters[0].summons[0].health = 2;
      model.elementBoard.find((value: any) => value.type === Element.fire).state = ElementState.strong;
    });
    const { patch, conflicts } = createGamePatch(base, update);
    expect(conflicts).toEqual([]);
    expect(createGamePatch(applyPatch(base, patch), update).patch).toEqual([]);
  });

  it('creates no patch when only the order of standees changed', () => {
    const update = change(base, (model) => model.monsters[0].entities.reverse());
    expect(createGamePatch(base, update).patch).toEqual([]);
  });

  it('merges crossing changes of different figures on the server', () => {
    const updateA = change(base, (model) => (entity(model, 1).health = 2));
    const updateB = change(base, (model) => (model.characters[1].health = 4));

    const server = applyPatch(base, createGamePatch(base, updateA).patch);
    const merged = applyPatch(server, createGamePatch(base, updateB).patch);

    expect(entity(merged, 1).health).toBe(2);
    expect(merged.characters[1].health).toBe(4);
  });

  it('resolves standees in the server state when the local order differs', () => {
    const server = change(base, (model) => model.monsters[0].entities.reverse());
    const update = change(base, (model) => (entity(model, 1).health = 2));
    const merged = applyPatch(server, createGamePatch(base, update, server).patch);
    expect(entity(merged, 1).health).toBe(2);
    expect(entity(merged, 3).health).toBe(entity(base, 3).health);
  });

  it('rejects crossing changes of the same value and reports them on rebase', () => {
    const updateA = change(base, (model) => (entity(model, 1).health = 2));
    const updateB = change(base, (model) => (entity(model, 1).health = 3));

    const server = applyPatch(base, createGamePatch(base, updateA).patch);
    expect(() => applyPatch(server, createGamePatch(base, updateB).patch)).toThrow(PatchError);
    expect(createGamePatch(base, updateB, server).conflicts.length).toBeGreaterThan(0);
  });

  it('merges conditions of different standees and rejects the same condition twice', () => {
    const wound = (model: any, number: number) => entity(model, number).entityConditions.push({ name: ConditionName.wound, value: 1 });
    const updateA = change(base, (model) => wound(model, 1));
    const server = applyPatch(base, createGamePatch(base, updateA).patch);

    const merged = applyPatch(
      server,
      createGamePatch(
        base,
        change(base, (model) => wound(model, 3)),
        server
      ).patch
    );
    expect(entity(merged, 1).entityConditions.length).toBe(1);
    expect(entity(merged, 3).entityConditions.length).toBe(1);

    const same = change(base, (model) => {
      wound(model, 1);
      entity(model, 1).entityConditions[0].value = 2;
    });
    expect(createGamePatch(base, same, server).conflicts.length).toBeGreaterThan(0);
  });

  it('counts kills of both clients', () => {
    const kill = (model: any) => (model.entitiesCounter[0].killed += 1);
    const server = applyPatch(base, createGamePatch(base, change(base, kill)).patch);
    const merged = applyPatch(server, createGamePatch(base, change(base, kill), server).patch);
    expect(merged.entitiesCounter[0].killed).toBe(2);
  });

  it('rejects crossing draws from the same deck, but not from different decks', () => {
    const drawMonster = (model: any) => (model.monsterAttackModifierDeck.current += 1);
    const drawCharacter = (model: any) => (model.characters[0].attackModifierDeck.current += 1);

    const server = applyPatch(base, createGamePatch(base, change(base, drawMonster)).patch);
    expect(() => applyPatch(server, createGamePatch(base, change(base, drawMonster)).patch)).toThrow(PatchError);
    expect(applyPatch(server, createGamePatch(base, change(base, drawCharacter)).patch).characters[0].attackModifierDeck.current).toBe(
      base.characters[0].attackModifierDeck.current + 1
    );
  });

  it('rejects crossing turn changes of different figures', () => {
    const server = applyPatch(
      base,
      createGamePatch(
        base,
        change(base, (model) => (model.characters[0].active = true))
      ).patch
    );
    const turn = createGamePatch(
      base,
      change(base, (model) => (model.monsters[0].active = true))
    );
    expect(() => applyPatch(server, turn.patch)).toThrow(PatchError);
  });

  it('keeps the seed of the latest change without a test', () => {
    const server = applyPatch(
      base,
      createGamePatch(
        base,
        change(base, (model) => (model.seed = 1))
      ).patch
    );
    const merged = applyPatch(
      server,
      createGamePatch(
        base,
        change(base, (model) => (model.seed = 2))
      ).patch
    );
    expect(merged.seed).toBe(2);
  });

  it('ignores bookkeeping fields', () => {
    const update = change(base, (model) => {
      model.revision = 99;
      model.revisionOffset = 3;
      model.playSeconds = 1000;
      model.server = true;
    });
    expect(createGamePatch(base, update).patch).toEqual([]);
  });

  it('does not test display state the server does not keep', () => {
    const server = change(base, (model) =>
      model.characters.forEach((character: any) => {
        delete character.initiativeVisible;
        delete character.fullView;
      })
    );
    const update = change(base, (model) => {
      model.characters[0].initiative = 10;
      model.characters[0].initiativeVisible = true;
      model.characters[0].fullView = true;
    });
    const { patch, conflicts } = createGamePatch(base, update, server);
    expect(conflicts).toEqual([]);
    expect(patch.filter((operation) => operation.op !== 'test' || !operation.path.match(/^\/characters\/0\/(edition|name)$/))).toEqual([
      { op: 'test', path: '/characters/0/initiative', value: 0 },
      { op: 'replace', path: '/characters/0/initiative', value: 10 }
    ]);
    expect(() => applyPatch(server, patch)).not.toThrow();
  });
});
