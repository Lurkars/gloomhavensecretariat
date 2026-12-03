import { gameManager } from 'src/app/game/businesslogic/Managers';
import { AbilityCard } from 'src/app/game/model/data/AbilityCard';
import { DeckData } from 'src/app/game/model/data/DeckData';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { Monster } from 'src/app/game/model/Monster';

// deck lookups are mocked: monsters share the deck given by their deck name (or their name)
const decks: Record<string, DeckData> = {
  guard: new DeckData('gh', 'guard', false, [new AbilityCard(1), new AbilityCard(2), new AbilityCard(3)]),
  archer: new DeckData('gh', 'archer', false, [new AbilityCard(4), new AbilityCard(5)])
};

function buildMonster(name: string, deck: string): Monster {
  const monster = new Monster(Object.assign(new MonsterData(), { name, edition: 'gh', deck }), 1);
  monster.abilities = [0, 1, 2];
  return monster;
}

describe('MonsterAbilityManager', () => {
  const monsterAbilityManager = gameManager.monsterAbilityManager;
  let guardA: Monster;
  let guardB: Monster;
  let archer: Monster;

  beforeEach(() => {
    vi.spyOn(gameManager.editionManager, 'deckData').mockImplementation((figure) => decks[(figure as Monster).deck]);
    guardA = buildMonster('bandit-guard', 'guard');
    guardB = buildMonster('city-guard', 'guard');
    archer = buildMonster('bandit-archer', 'archer');
    gameManager.game.figures = [guardA, archer, guardB];
  });

  afterEach(() => {
    vi.restoreAllMocks();
    gameManager.game.figures = [];
  });

  it('finds all monsters sharing the ability deck', () => {
    expect(monsterAbilityManager.sameDeckMonsters(guardA)).toEqual([guardA, guardB]);
    expect(monsterAbilityManager.sameDeckMonsters(archer)).toEqual([archer]);
  });

  it('finds another monster of the same deck, which does not draw extra', () => {
    expect(monsterAbilityManager.getSameDeckMonster(guardA)).toBe(guardB);
    guardB.drawExtra = true;
    expect(monsterAbilityManager.getSameDeckMonster(guardA)).toBeUndefined();
    expect(monsterAbilityManager.getSameDeckMonster(archer)).toBeUndefined();
  });

  it('removes and restores ability cards for the whole deck', () => {
    monsterAbilityManager.removeAbility(guardA, 0);
    expect([guardA.abilities, guardB.abilities, archer.abilities]).toEqual([
      [1, 2],
      [1, 2],
      [0, 1, 2]
    ]);

    monsterAbilityManager.restoreAbility(guardB, decks['guard'].abilities[0]);
    expect([guardA.abilities, guardB.abilities, archer.abilities]).toEqual([
      [0, 1, 2],
      [0, 1, 2],
      [0, 1, 2]
    ]);
  });
});
