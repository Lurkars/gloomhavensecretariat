import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterSpecialAction, CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { MonsterType } from 'src/app/game/model/data/MonsterType';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { GameState } from 'src/app/game/model/Game';
import { Monster } from 'src/app/game/model/Monster';
import { MonsterEntity } from 'src/app/game/model/MonsterEntity';
import { ObjectiveContainer } from 'src/app/game/model/ObjectiveContainer';
import { ObjectiveEntity } from 'src/app/game/model/ObjectiveEntity';
import { Scenario } from 'src/app/game/model/Scenario';
import { Summon, SummonColor } from 'src/app/game/model/Summon';

// RoundManager implements the round/turn progression rules. `drawAvailable()` is fully covered
// below. Per-character special action logic is delegated to SpecialActionsManager (covered in its
// own spec) — fixtures below deliberately use generic names/editions ('test-char', 'bandit-guard')
// so none of those branches fire, letting the tests isolate the generic figure-activation/
// round-progression state machine instead.
// Collaborator managers whose own next()/draw() implementations are covered (or explicitly out of
// scope) in their own specs are mocked here so failures point at RoundManager's own orchestration.

function buildCharacter(name: string, edition: string = 'gh'): Character {
  const data = Object.assign(new CharacterData(), {
    name,
    edition,
    stats: [new CharacterStat(1, 10)]
  });
  return new Character(data, 1);
}

function buildMonster(name: string, edition: string = 'gh'): Monster {
  const data = Object.assign(new MonsterData(), { name, edition });
  return new Monster(data, 1);
}

function buildMonsterEntity(monster: Monster, number: number = 1): MonsterEntity {
  return new MonsterEntity(number, MonsterType.normal, monster);
}

function buildSummon(): Summon {
  return new Summon('summon-uuid', 'test-summon', '1', 1, 1, SummonColor.blue);
}

describe('RoundManager', () => {
  const roundManager = gameManager.roundManager;

  beforeEach(() => {
    gameManager.game.figures = [];
    gameManager.game.state = GameState.draw;
    gameManager.game.scenario = undefined;
    gameManager.game.round = 0;
    gameManager.game.elementBoard = [];
    gameManager.game.challengeDeck.active = true;
    settingsManager.settings.initiativeRequired = true;
    settingsManager.settings.sortFigures = false;
    settingsManager.settings.scenarioRules = false;
    settingsManager.settings.moveElements = false;
    settingsManager.settings.removeUnusedMonster = false;
    settingsManager.settings.automaticEndRound = false;
    settingsManager.settings.automaticFirstFigure = true;
    gameManager.roundManager.firstRound = false;
    gameManager.roundManager.working = false;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('drawAvailable', () => {
    it('is false when there are no figures', () => {
      gameManager.game.figures = [];
      expect(gameManager.roundManager.drawAvailable()).toBe(false);
    });

    it('is true whenever the state is already "next", regardless of initiative', () => {
      gameManager.game.state = GameState.next;
      gameManager.game.figures = [buildCharacter('brute')];
      expect(gameManager.roundManager.drawAvailable()).toBe(true);
    });

    it('is true in draw state once every figure has set initiative (monsters always count)', () => {
      gameManager.game.state = GameState.draw;
      const monster = buildMonster('bandit-guard');
      const character = buildCharacter('brute');
      character.initiative = 30;
      gameManager.game.figures = [monster, character];
      expect(gameManager.roundManager.drawAvailable()).toBe(true);
    });

    it('is false in draw state when a character has not set initiative yet', () => {
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('brute');
      character.initiative = 0; // getInitiative() -> 0 - 0.9 = -0.9, not > 0
      gameManager.game.figures = [character];
      expect(gameManager.roundManager.drawAvailable()).toBe(false);
    });

    it('treats an exhausted or absent character as having initiative for draw purposes', () => {
      gameManager.game.state = GameState.draw;
      const exhausted = buildCharacter('brute');
      exhausted.initiative = 0;
      exhausted.exhausted = true;
      gameManager.game.figures = [exhausted];
      expect(gameManager.roundManager.drawAvailable()).toBe(true);

      const absent = buildCharacter('spellweaver');
      absent.initiative = 0;
      absent.absent = true;
      gameManager.game.figures = [absent];
      expect(gameManager.roundManager.drawAvailable()).toBe(true);
    });

    it('ignores missing initiative when initiativeRequired is disabled', () => {
      settingsManager.settings.initiativeRequired = false;
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('brute');
      character.initiative = 0;
      gameManager.game.figures = [character];
      expect(gameManager.roundManager.drawAvailable()).toBe(true);
    });

    it('requires objective containers to have initiative too, unless initiativeRequired is disabled', () => {
      gameManager.game.state = GameState.draw;
      settingsManager.settings.initiativeRequired = true;
      const objective = new ObjectiveContainer('uuid-1');
      objective.initiative = -100; // getInitiative() = -100 + 0.9, not > 0
      gameManager.game.figures = [objective];
      expect(gameManager.roundManager.drawAvailable()).toBe(false);

      settingsManager.settings.initiativeRequired = false;
      expect(gameManager.roundManager.drawAvailable()).toBe(true);
    });
  });

  describe('round state predicates', () => {
    afterEach(() => {
      settingsManager.settings.turnConfirmation = false;
    });

    it('reports missing initiatives of alive, present characters only', () => {
      const character = buildCharacter('test-char');
      gameManager.game.figures = [character];
      expect(gameManager.roundManager.missingInitiative()).toBe(true);
      character.absent = true;
      expect(gameManager.roundManager.missingInitiative()).toBe(false);
      character.absent = false;
      settingsManager.settings.initiativeRequired = false;
      expect(gameManager.roundManager.missingInitiative()).toBe(false);
    });

    it('ignores active absent characters and requires turn confirmation only with condition handling', () => {
      const character = buildCharacter('test-char');
      character.active = true;
      character.absent = true;
      gameManager.game.figures = [character];
      expect(gameManager.roundManager.hasActiveFigure()).toBe(false);
      character.absent = false;
      expect(gameManager.roundManager.hasActiveFigure()).toBe(true);
      settingsManager.settings.turnConfirmation = true;
      settingsManager.settings.expireConditions = true;
      expect(gameManager.roundManager.turnConfirmationPending()).toBe(true);
      expect(gameManager.roundManager.nextBlocked()).toBe(true);
    });

    it('blocks draw while challenge cards can still be drawn and the reminder is enabled', () => {
      settingsManager.settings.initiativeRequired = false;
      settingsManager.settings.fhChallengesReminder = true;
      gameManager.challengesManager.enabled = true;
      gameManager.game.figures = [buildCharacter('test-char')];
      const canDrawCard = vi.spyOn(gameManager.challengesManager, 'canDrawCard').mockReturnValue(true);
      expect(gameManager.roundManager.challengesPending()).toBe(true);
      expect(gameManager.roundManager.drawBlocked()).toBe(true);
      settingsManager.settings.fhChallengesReminder = false;
      expect(gameManager.roundManager.challengesPending()).toBe(false);
      settingsManager.settings.fhChallengesReminder = true;
      gameManager.challengesManager.enabled = false;
      expect(gameManager.roundManager.challengesPending()).toBe(false);
      gameManager.challengesManager.enabled = true;
      canDrawCard.mockReturnValue(false);
      expect(gameManager.roundManager.challengesPending()).toBe(false);
      gameManager.challengesManager.enabled = false;
    });

    it('reminds of battle goals before the first round, with tracking only while a goal is missing', () => {
      settingsManager.settings.initiativeRequired = false;
      settingsManager.settings.battleGoals = false;
      settingsManager.settings.battleGoalsReminder = true;
      settingsManager.settings.alwaysBattleGoalsReminder = false;
      const character = buildCharacter('test-char');
      character.battleGoal = true;
      gameManager.game.figures = [character];
      gameManager.roundManager.firstRound = true;
      gameManager.game.scenario = new Scenario(new ScenarioData());
      expect(gameManager.roundManager.battleGoalsPending()).toBe(false);
      settingsManager.settings.alwaysBattleGoalsReminder = true;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(true);
      expect(gameManager.roundManager.drawBlocked()).toBe(true);
      gameManager.game.scenario = undefined;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(false);
      gameManager.game.scenario = new Scenario(new ScenarioData());
      settingsManager.settings.battleGoals = true;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(false);
      character.battleGoal = false;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(true);
      character.absent = true;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(false);
      character.absent = false;
      settingsManager.settings.battleGoalsReminder = false;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(false);
      settingsManager.settings.battleGoalsReminder = true;
      gameManager.roundManager.firstRound = false;
      expect(gameManager.roundManager.battleGoalsPending()).toBe(false);
      settingsManager.settings.battleGoals = false;
      settingsManager.settings.alwaysBattleGoalsReminder = false;
    });

    it('fails the scenario once no character is alive and nothing is active', () => {
      const character = buildCharacter('test-char');
      gameManager.game.figures = [character];
      expect(gameManager.roundManager.scenarioFailed()).toBe(false);
      character.exhausted = true;
      expect(gameManager.roundManager.scenarioFailed()).toBe(true);
      expect(gameManager.roundManager.drawBlocked()).toBe(true);
      gameManager.game.figures = [];
      expect(gameManager.roundManager.scenarioFailed()).toBe(false);
      expect(gameManager.roundManager.drawBlocked()).toBe(true);
    });
  });

  describe('nextRound / endAllTurns', () => {
    it('ends every turn without turn confirmation before advancing the game state', () => {
      settingsManager.settings.turnConfirmation = false;
      gameManager.game.state = GameState.next;
      const toggleFigure = vi.spyOn(gameManager.turnManager, 'toggleFigure').mockImplementation((figure) => {
        figure.off = true;
      });
      const nextGameState = vi.spyOn(roundManager, 'nextGameState').mockImplementation(() => {});
      const character = buildCharacter('test-char');
      character.initiative = 10;
      gameManager.game.figures = [character];
      gameManager.roundManager.nextRound();
      expect(toggleFigure).toHaveBeenCalledWith(character, true);
      expect(nextGameState).toHaveBeenCalled();
    });

    it('endAllTurns runs afterTurn for every figure', () => {
      const afterTurn = vi.spyOn(gameManager.turnManager, 'afterTurn').mockImplementation(() => {});
      gameManager.game.figures = [buildCharacter('a'), buildCharacter('b')];
      gameManager.roundManager.endAllTurns();
      expect(afterTurn).toHaveBeenCalledTimes(2);
    });
  });

  describe('nextGameState', () => {
    beforeEach(() => {
      gameManager.challengesManager.enabled = false;
      gameManager.challengesManager.apply = false;
      gameManager.trialsManager.favorsEnabled = false;
      gameManager.trialsManager.apply = false;
      vi.spyOn(gameManager.entityManager, 'next').mockImplementation(() => {});
      vi.spyOn(gameManager.characterManager, 'next').mockImplementation(() => {});
      vi.spyOn(gameManager.characterManager, 'draw').mockImplementation(() => {});
      vi.spyOn(gameManager.monsterManager, 'next').mockImplementation(() => {});
      vi.spyOn(gameManager.monsterManager, 'draw').mockImplementation(() => {});
      vi.spyOn(gameManager.objectiveManager, 'next').mockImplementation(() => {});
      vi.spyOn(gameManager.objectiveManager, 'draw').mockImplementation(() => {});
      vi.spyOn(gameManager.attackModifierManager, 'next').mockImplementation(() => {});
      vi.spyOn(gameManager.attackModifierManager, 'firstRound').mockImplementation(() => {});
      vi.spyOn(gameManager.lootManager, 'firstRound').mockImplementation(() => {});
      vi.spyOn(gameManager.scenarioRulesManager, 'cleanActiveScenarioRules').mockImplementation(() => {});
      vi.spyOn(gameManager.roundManager, 'sortFigures').mockImplementation(() => {});
    });

    it('flips state from next to draw, delegates to the per-manager next() hooks, and clears figure.active', () => {
      gameManager.game.state = GameState.next;
      const character = buildCharacter('test-char');
      character.active = true;
      gameManager.game.figures = [character];

      gameManager.roundManager.nextGameState();

      expect(gameManager.game.state).toBe(GameState.draw);
      expect(character.active).toBe(false);
      expect(gameManager.entityManager.next).toHaveBeenCalled();
      expect(gameManager.characterManager.next).toHaveBeenCalled();
      expect(gameManager.monsterManager.next).toHaveBeenCalled();
      expect(gameManager.objectiveManager.next).toHaveBeenCalled();
      expect(gameManager.attackModifierManager.next).toHaveBeenCalled();
    });

    it('stays in draw state when drawAvailable() is false and force is not set', () => {
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('test-char');
      character.initiative = 0;
      gameManager.game.figures = [character];

      gameManager.roundManager.nextGameState();

      expect(gameManager.game.state).toBe(GameState.draw);
      expect(gameManager.game.round).toBe(0);
      expect(gameManager.characterManager.draw).not.toHaveBeenCalled();
    });

    it('advances draw to next, increments the round, and delegates to the per-manager draw() hooks once drawAvailable', () => {
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('test-char');
      character.initiative = 5;
      gameManager.game.figures = [character];

      gameManager.roundManager.nextGameState();

      expect(gameManager.game.state).toBe(GameState.next);
      expect(gameManager.game.round).toBe(1);
      expect(gameManager.characterManager.draw).toHaveBeenCalled();
      expect(gameManager.monsterManager.draw).toHaveBeenCalled();
      expect(gameManager.objectiveManager.draw).toHaveBeenCalled();
    });

    it('force=true advances draw to next even though drawAvailable() would otherwise be false', () => {
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('test-char');
      character.initiative = 0;
      gameManager.game.figures = [character];

      gameManager.roundManager.nextGameState(true);

      expect(gameManager.game.state).toBe(GameState.next);
      expect(gameManager.game.round).toBe(1);
    });

    it('runs firstRound setup (attack modifier/loot firstRound, scenario auto-creation, closing the challenge deck) only when firstRound is true', () => {
      gameManager.roundManager.firstRound = true;
      gameManager.game.state = GameState.draw;
      gameManager.game.scenario = undefined;
      gameManager.game.challengeDeck.active = true;
      gameManager.game.figures = [];

      gameManager.roundManager.nextGameState(true);

      expect(gameManager.attackModifierManager.firstRound).toHaveBeenCalled();
      expect(gameManager.lootManager.firstRound).toHaveBeenCalled();
      expect(gameManager.game.scenario).toBeDefined();
      expect(gameManager.game.challengeDeck.active).toBe(false);
    });

    it('does not run firstRound setup when the firstRound flag is false', () => {
      gameManager.roundManager.firstRound = false;
      gameManager.game.state = GameState.draw;
      gameManager.game.figures = [];

      gameManager.roundManager.nextGameState();

      expect(gameManager.attackModifierManager.firstRound).not.toHaveBeenCalled();
      expect(gameManager.lootManager.firstRound).not.toHaveBeenCalled();
    });

    it('removes off, entity-less, non-manually-added monsters when removeUnusedMonster is enabled', () => {
      settingsManager.settings.removeUnusedMonster = true;
      const monster = buildMonster('bandit-guard');
      monster.off = true;
      monster.entities = [];
      gameManager.game.state = GameState.next;
      gameManager.game.figures = [monster];
      const removeSpy = vi.spyOn(gameManager.monsterManager, 'removeMonster').mockImplementation(() => {});

      gameManager.roundManager.nextGameState();

      expect(removeSpy).toHaveBeenCalledWith(monster);
    });

    it('keeps a manually-added empty monster even when removeUnusedMonster is enabled', () => {
      settingsManager.settings.removeUnusedMonster = true;
      const monster = buildMonster('bandit-guard');
      monster.off = true;
      monster.entities = [];
      monster.tags = ['addedManually'];
      gameManager.game.state = GameState.next;
      gameManager.game.figures = [monster];
      const removeSpy = vi.spyOn(gameManager.monsterManager, 'removeMonster').mockImplementation(() => {});

      gameManager.roundManager.nextGameState();

      expect(removeSpy).not.toHaveBeenCalled();
    });

    it('auto-activates the first gameplay figure once drawAvailable, when automaticFirstFigure/initiativeRequired allow it', () => {
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('test-char');
      character.initiative = 5;
      gameManager.game.figures = [character];
      const toggleSpy = vi.spyOn(gameManager.turnManager, 'toggleFigure').mockImplementation(() => {});

      gameManager.roundManager.nextGameState();

      expect(toggleSpy).toHaveBeenCalledWith(character, true);
    });

    it('does not auto-activate a figure when automaticFirstFigure and initiativeRequired are both disabled', () => {
      settingsManager.settings.automaticFirstFigure = false;
      settingsManager.settings.initiativeRequired = false;
      gameManager.game.state = GameState.draw;
      const character = buildCharacter('test-char');
      character.initiative = 5;
      gameManager.game.figures = [character];
      const toggleSpy = vi.spyOn(gameManager.turnManager, 'toggleFigure').mockImplementation(() => {});

      gameManager.roundManager.nextGameState();

      expect(toggleSpy).not.toHaveBeenCalled();
    });

    it('sets working=true synchronously and resets it to false after a tick', async () => {
      gameManager.game.state = GameState.draw;
      gameManager.game.figures = [];

      gameManager.roundManager.nextGameState();

      expect(gameManager.roundManager.working).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 5));
      expect(gameManager.roundManager.working).toBe(false);
    });
  });

  describe('beforeTurn', () => {
    it('turns a figure back on and deactivates its monster entities', () => {
      const monster = buildMonster('bandit-guard');
      const entity = buildMonsterEntity(monster);
      entity.active = true;
      monster.entities = [entity];
      monster.off = true;
      monster.active = false;

      gameManager.turnManager.beforeTurn(monster);

      expect(monster.off).toBe(false);
      expect(entity.active).toBe(false);
    });

    it('resets an active summon back to inactive when activeSummons is enabled', () => {
      settingsManager.settings.activeSummons = true;
      const character = buildCharacter('test-char');
      character.off = true;
      const summon = buildSummon();
      summon.active = true;
      character.summons = [summon];

      gameManager.turnManager.beforeTurn(character);

      expect(summon.active).toBe(false);
    });

    it('always clears figure.active at the end', () => {
      const character = buildCharacter('test-char');
      character.active = true;
      character.off = false;

      gameManager.turnManager.beforeTurn(character);

      expect(character.active).toBe(false);
    });
  });

  describe('turn', () => {
    it('marks the figure active', () => {
      const character = buildCharacter('test-char');
      character.active = false;

      gameManager.turnManager.turn(character);

      expect(character.active).toBe(true);
    });

    it('activates all alive, non-newly-summoned monster entities when none is already active', () => {
      const monster = buildMonster('bandit-guard');
      const e1 = buildMonsterEntity(monster, 1);
      const e2 = buildMonsterEntity(monster, 2);
      monster.entities = [e1, e2];

      gameManager.turnManager.turn(monster);

      expect(e1.active).toBe(true);
      expect(e2.active).toBe(true);
    });

    it('does not touch monster entity activation when one entity is already active', () => {
      const monster = buildMonster('bandit-guard');
      const e1 = buildMonsterEntity(monster, 1);
      const e2 = buildMonsterEntity(monster, 2);
      e1.active = true;
      e2.active = false;
      monster.entities = [e1, e2];

      gameManager.turnManager.turn(monster);

      expect(e1.active).toBe(true);
      expect(e2.active).toBe(false);
    });

    it('ends the turn immediately (delegates to toggleFigure) for a character with no alive entities', () => {
      const character = buildCharacter('test-char');
      character.health = 0;
      const toggleSpy = vi.spyOn(gameManager.turnManager, 'toggleFigure').mockImplementation(() => {});

      gameManager.turnManager.turn(character);

      expect(toggleSpy).toHaveBeenCalledWith(character);
    });
  });

  describe('afterTurn', () => {
    it('marks the figure off and inactive', () => {
      const character = buildCharacter('test-char');
      character.off = false;
      character.active = true;

      gameManager.turnManager.afterTurn(character);

      expect(character.off).toBe(true);
      expect(character.active).toBe(false);
    });

    it('deactivates and marks off every monster entity', () => {
      const monster = buildMonster('bandit-guard');
      const e1 = buildMonsterEntity(monster, 1);
      const e2 = buildMonsterEntity(monster, 2);
      e1.active = true;
      e2.active = true;
      monster.entities = [e1, e2];
      monster.off = false;

      gameManager.turnManager.afterTurn(monster);

      expect(e1.active).toBe(false);
      expect(e1.off).toBe(true);
      expect(e2.active).toBe(false);
      expect(e2.off).toBe(true);
    });

    it('skips entity deactivation when the figure was already off', () => {
      const monster = buildMonster('bandit-guard');
      const e1 = buildMonsterEntity(monster, 1);
      e1.active = true;
      e1.off = false;
      monster.entities = [e1];
      monster.off = true;

      gameManager.turnManager.afterTurn(monster);

      // guarded body skipped: entity untouched, figure stays off/inactive
      expect(e1.active).toBe(true);
      expect(monster.off).toBe(true);
      expect(monster.active).toBe(false);
    });

    it('advances a bb-elite monster to its next ability and keeps it on for an extra activation', () => {
      const monster = buildMonster('bandit-guard');
      monster.editionRules = 'bb';
      monster.tags = ['bb-elite'];
      monster.abilities = ['a1', 'a2', 'a3'] as any;
      monster.ability = 0;
      monster.off = false;

      gameManager.turnManager.afterTurn(monster);

      expect(monster.tags).toContain('roundAction-bb-elite');
      expect(monster.ability).toBe(1);
      expect(monster.off).toBe(false);
    });

    it('wraps the bb-elite ability index back to 0 once it reaches the end of the abilities list', () => {
      const monster = buildMonster('bandit-guard');
      monster.editionRules = 'bb';
      monster.tags = ['bb-elite'];
      monster.abilities = ['a1', 'a2'] as any;
      monster.ability = 1;
      monster.off = false;

      gameManager.turnManager.afterTurn(monster);

      expect(monster.ability).toBe(0);
    });
  });

  describe('toggleFigure', () => {
    it('activates the given figure when nothing else is active', () => {
      const figure1 = buildCharacter('test-char');
      const figure2 = buildCharacter('test-char2');
      gameManager.game.figures = [figure1, figure2];

      gameManager.turnManager.toggleFigure(figure1);

      expect(figure1.active).toBe(true);
      expect(figure1.off).toBe(false);
    });

    it('logs an error and makes no changes for a figure that is not part of game.figures', () => {
      const figure1 = buildCharacter('test-char');
      gameManager.game.figures = [figure1];
      const foreign = buildCharacter('other-char');
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      gameManager.turnManager.toggleFigure(foreign);

      expect(errorSpy).toHaveBeenCalledWith('Invalid figure');
      expect(foreign.active).toBe(false);
    });

    it("ends the active figure's turn and activates the next gameplay figure in order", () => {
      const figure1 = buildCharacter('test-char');
      const figure2 = buildCharacter('test-char2');
      figure1.active = true;
      gameManager.game.figures = [figure1, figure2];

      gameManager.turnManager.toggleFigure(figure1);

      expect(figure1.active).toBe(false);
      expect(figure1.off).toBe(true);
      expect(figure2.active).toBe(true);
    });

    it('skips a non-escort objective container without an objectiveId while advancing to the next figure', () => {
      const figure1 = buildCharacter('test-char');
      const objective = new ObjectiveContainer('uuid-1'); // no identifier -> skipObjective() is true
      objective.entities = [new ObjectiveEntity('entity-1', 1, objective, undefined)]; // gives it a live entity so it is a gameplayFigure candidate
      const figure2 = buildCharacter('test-char2');
      figure1.active = true;
      gameManager.game.figures = [figure1, objective, figure2];

      gameManager.turnManager.toggleFigure(figure1);

      expect(figure2.active).toBe(true);
      expect(objective.off).toBe(true);
    });

    it('does not advance to the next figure while the character has an active, non-afterTurn summon still to resolve', () => {
      settingsManager.settings.activeSummons = true;
      const figure1 = buildCharacter('test-char');
      const figure2 = buildCharacter('test-char2');
      figure1.active = true;
      const summon = buildSummon();
      summon.active = true;
      summon.afterTurn = false;
      figure1.summons = [summon];
      gameManager.game.figures = [figure1, figure2];

      gameManager.turnManager.toggleFigure(figure1);

      expect(figure1.active).toBe(true);
      expect(figure2.active).toBe(false);
    });

    it('automatically starts the next round when automaticEndRound is enabled and every figure has finished', () => {
      settingsManager.settings.automaticEndRound = true;
      gameManager.game.state = GameState.next;
      const figure1 = buildCharacter('test-char');
      figure1.active = true;
      gameManager.game.figures = [figure1];
      const nextGameStateSpy = vi.spyOn(roundManager, 'nextGameState').mockImplementation(() => {});

      gameManager.turnManager.toggleFigure(figure1);

      expect(nextGameStateSpy).toHaveBeenCalled();
    });

    it('does not auto-end the round when automaticEndRound is disabled', () => {
      settingsManager.settings.automaticEndRound = false;
      gameManager.game.state = GameState.next;
      const figure1 = buildCharacter('test-char');
      figure1.active = true;
      gameManager.game.figures = [figure1];
      const nextGameStateSpy = vi.spyOn(roundManager, 'nextGameState').mockImplementation(() => {});

      gameManager.turnManager.toggleFigure(figure1);

      expect(nextGameStateSpy).not.toHaveBeenCalled();
    });
  });

  describe('resetScenario', () => {
    it('removes expiring special actions via SpecialActionsManager and keeps the others', () => {
      const character = buildCharacter('demolitionist', 'jotl');
      character.specialActions = [
        new CharacterSpecialAction('mech', 0, false, true, false, false, undefined, undefined),
        new CharacterSpecialAction('permanent', 0, false, false, false, false, undefined, undefined)
      ];
      character.tags = ['mech', 'permanent', 'new-character'];
      character.maxHealth = 15;
      character.health = 12;
      gameManager.game.figures = [character];
      const removeSpecialActionSpy = vi.spyOn(gameManager.specialActionsManager, 'removeSpecialAction');

      gameManager.roundManager.resetScenario();

      expect(removeSpecialActionSpy).toHaveBeenCalledTimes(1);
      expect(removeSpecialActionSpy).toHaveBeenCalledWith(character, character, 'mech');
      expect(character.tags).toEqual(['permanent']);
      expect(character.maxHealth).toBe(10);
      expect(character.health).toBe(10);
    });
  });
});

describe('RoundManager initiative', () => {
  const roundManager = gameManager.roundManager;

  beforeEach(() => {
    gameManager.game.state = GameState.draw;
    settingsManager.settings.initiativeRequired = true;
  });

  afterEach(() => vi.restoreAllMocks());

  it('validates and clamps initiatives', () => {
    expect(gameManager.roundManager.validInitiative(0)).toBe(true);
    expect(gameManager.roundManager.validInitiative(100)).toBe(false);
    expect(gameManager.roundManager.clampInitiative(120)).toBe(99);
    gameManager.game.state = GameState.next;
    expect(gameManager.roundManager.validInitiative(0)).toBe(false);
    expect(gameManager.roundManager.clampInitiative(-5)).toBe(1);
    settingsManager.settings.initiativeRequired = false;
    expect(gameManager.roundManager.validInitiative(0)).toBe(true);
    expect(gameManager.roundManager.clampInitiative(-5)).toBe(0);
  });

  it('sets initiative and long rest of characters', () => {
    const character = buildCharacter('brute');
    vi.spyOn(gameManager.specialActionsManager, 'keepInitiativeOnLongRest').mockReturnValue(false);
    gameManager.roundManager.setInitiative(character, 99);
    expect(character.longRest).toBe(true);
    expect(character.initiativeVisible).toBe(true);
    gameManager.roundManager.setInitiative(character, 30);
    expect(character.longRest).toBe(false);

    gameManager.roundManager.setLongRest(character, true);
    expect(character.initiative).toBe(99);
    expect(character.longRest).toBe(true);
    gameManager.roundManager.setLongRest(character, false);
    expect(character.longRest).toBe(false);
    expect(character.initiative).toBe(99);
  });

  it('keeps the initiative on long rest when allowed', () => {
    const character = buildCharacter('brute');
    vi.spyOn(gameManager.specialActionsManager, 'keepInitiativeOnLongRest').mockReturnValue(true);
    gameManager.roundManager.setInitiative(character, 30);
    gameManager.roundManager.setLongRest(character, true);
    expect(character.initiative).toBe(30);
    expect(character.longRest).toBe(true);
    gameManager.roundManager.setInitiative(character, 40);
    expect(character.longRest).toBe(true);
    gameManager.roundManager.setInitiative(character, 0);
    expect(character.longRest).toBe(false);
  });

  it('sorts figures when changing initiative during the round', () => {
    const objective = new ObjectiveContainer('uuid', undefined);
    const sortFigures = vi.spyOn(gameManager.roundManager, 'sortFigures').mockImplementation(() => {});
    gameManager.roundManager.setInitiative(objective, 20);
    expect(sortFigures).not.toHaveBeenCalled();
    gameManager.game.state = GameState.next;
    gameManager.roundManager.setInitiative(objective, 25);
    expect(objective.initiative).toBe(25);
    expect(sortFigures).toHaveBeenCalledWith(objective);
  });

  it('blocks the next round like the footer unless forced', () => {
    gameManager.game.state = GameState.draw;
    const drawBlocked = vi.spyOn(roundManager, 'drawBlocked').mockReturnValue(true);
    const nextGameState = vi.spyOn(roundManager, 'nextGameState').mockImplementation(() => {});
    expect(gameManager.roundManager.nextRound()).toBe(false);
    expect(nextGameState).not.toHaveBeenCalled();
    expect(gameManager.roundManager.nextRound(true)).toBe(true);
    drawBlocked.mockReturnValue(false);
    expect(gameManager.roundManager.canNextRound()).toBe(true);
    gameManager.game.state = GameState.next;
    vi.spyOn(roundManager, 'nextBlocked').mockReturnValue(true);
    expect(gameManager.roundManager.canNextRound()).toBe(false);
    vi.restoreAllMocks();
  });

  it('rejects initiatives out of range and 0 during the round when initiative is required', () => {
    const objective = new ObjectiveContainer('uuid', undefined);
    objective.initiative = 10;
    expect(gameManager.roundManager.setInitiative(objective, 100)).toBe(false);
    gameManager.game.state = GameState.next;
    const initiativeRequired = settingsManager.settings.initiativeRequired;
    settingsManager.settings.initiativeRequired = true;
    expect(gameManager.roundManager.setInitiative(objective, 0)).toBe(false);
    expect(objective.initiative).toBe(10);
    settingsManager.settings.initiativeRequired = false;
    expect(gameManager.roundManager.setInitiative(objective, 0)).toBe(true);
    settingsManager.settings.initiativeRequired = initiativeRequired;
  });
});
