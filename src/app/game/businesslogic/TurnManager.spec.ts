import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { MonsterType } from 'src/app/game/model/data/MonsterType';
import { Monster } from 'src/app/game/model/Monster';
import { MonsterEntity } from 'src/app/game/model/MonsterEntity';
import { ObjectiveContainer } from 'src/app/game/model/ObjectiveContainer';
import { Summon, SummonColor } from 'src/app/game/model/Summon';

// toggleFigure itself is covered through RoundManager.spec and FigureNext.spec, this spec covers the dispatch per figure type

function buildCharacter(): Character {
  return new Character(Object.assign(new CharacterData(), { name: 'brute', edition: 'gh', stats: [new CharacterStat(1, 10)] }), 1);
}

function buildMonster(): Monster {
  return new Monster(Object.assign(new MonsterData(), { name: 'guard', edition: 'gh' }), 1);
}

describe('TurnManager', () => {
  const turnManager = gameManager.turnManager;
  let activeStandees: boolean;

  beforeEach(() => {
    activeStandees = settingsManager.settings.activeStandees;
    settingsManager.settings.activeStandees = false;
    gameManager.game.figures = [];
  });

  afterEach(() => {
    vi.restoreAllMocks();
    settingsManager.settings.activeStandees = activeStandees;
    gameManager.game.figures = [];
  });

  describe('nextFigureUndoInfos', () => {
    it('describes the next step of each figure type', () => {
      vi.spyOn(gameManager.characterManager, 'toggleActiveUndoInfos').mockReturnValue(['setActive', 'brute']);
      const monster = buildMonster();
      const objective = new ObjectiveContainer('objective');
      objective.name = 'Objective';

      expect(turnManager.nextFigureUndoInfos(buildCharacter())).toEqual(['setActive', 'brute']);
      expect(turnManager.nextFigureUndoInfos(monster)).toEqual(['setActive', 'data.monster.guard']);
      monster.active = true;
      expect(turnManager.nextFigureUndoInfos(monster)).toEqual(['unsetActive', 'data.monster.guard']);
      expect(turnManager.nextFigureUndoInfos(objective)).toEqual(['setActive', 'Objective']);
      objective.title = 'Title';
      expect(turnManager.nextFigureUndoInfos(objective)).toEqual(['setActive', 'Title']);
    });

    it('describes the next active standee', () => {
      settingsManager.settings.activeStandees = true;
      const monster = buildMonster();
      const entity = new MonsterEntity(2, MonsterType.elite, monster);
      const nextActiveStandee = vi.spyOn(gameManager.monsterManager, 'nextActiveStandee').mockReturnValue(entity);

      expect(turnManager.nextFigureUndoInfos(monster, true)).toEqual(['setEntityActive', 'data.monster.guard', 'monster.elite', 2]);
      expect(nextActiveStandee).toHaveBeenCalledWith(monster, true);
    });
  });

  describe('toggleNextFigure', () => {
    it('toggles characters through the character manager', () => {
      const toggleActive = vi.spyOn(gameManager.characterManager, 'toggleActive').mockReturnValue(true);
      const character = buildCharacter();
      turnManager.toggleNextFigure(character);
      expect(toggleActive).toHaveBeenCalledWith(character);
    });

    it('steps through the active standees of a monster', () => {
      settingsManager.settings.activeStandees = true;
      const monster = buildMonster();
      const entity = new MonsterEntity(1, MonsterType.normal, monster);
      vi.spyOn(gameManager.monsterManager, 'nextActiveStandee').mockReturnValue(entity);
      const stepActiveStandee = vi.spyOn(gameManager.monsterManager, 'stepActiveStandee').mockImplementation(() => undefined);
      const toggleFigure = vi.spyOn(turnManager, 'toggleFigure').mockImplementation(() => undefined);

      turnManager.toggleNextFigure(monster);
      expect(stepActiveStandee).toHaveBeenCalledWith(monster, entity, false);
      expect(toggleFigure).not.toHaveBeenCalled();
    });

    it('toggles monsters without standee step and reactivates the standees on reverse', () => {
      settingsManager.settings.activeStandees = true;
      const monster = buildMonster();
      vi.spyOn(gameManager.monsterManager, 'nextActiveStandee').mockReturnValue(undefined);
      const activateStandees = vi.spyOn(gameManager.monsterManager, 'activateStandees').mockImplementation(() => undefined);
      const toggleFigure = vi.spyOn(turnManager, 'toggleFigure').mockImplementation(() => undefined);

      turnManager.toggleNextFigure(monster);
      expect(activateStandees).not.toHaveBeenCalled();
      turnManager.toggleNextFigure(monster, true);
      expect(activateStandees).toHaveBeenCalledWith(monster);
      expect(toggleFigure).toHaveBeenCalledTimes(2);
    });

    it('deactivates the summons of the active character on reverse', () => {
      vi.spyOn(turnManager, 'toggleFigure').mockImplementation(() => undefined);
      const character = buildCharacter();
      character.active = true;
      const summon = new Summon('uuid', 'summon', 'cardId', 1, 1, SummonColor.blue);
      summon.active = true;
      character.summons = [summon];
      const objective = new ObjectiveContainer('objective');
      gameManager.game.figures = [character, objective];

      turnManager.toggleNextFigure(objective);
      expect(summon.active).toBe(true);
      turnManager.toggleNextFigure(objective, true);
      expect(summon.active).toBe(false);
    });
  });
});
