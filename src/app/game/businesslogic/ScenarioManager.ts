import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { sameIdentifier } from 'src/app/game/model/data/Identifier';
import { LootDeckConfig } from 'src/app/game/model/data/Loot';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { MonsterType } from 'src/app/game/model/data/MonsterType';
import { ScenarioObjectiveIdentifier } from 'src/app/game/model/data/ObjectiveData';
import { MonsterStandeeData, RoomData } from 'src/app/game/model/data/RoomData';
import { sameScenario, ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { EntityValueFunction } from 'src/app/game/model/Entity';
import { Game, GameState } from 'src/app/game/model/Game';
import { Monster } from 'src/app/game/model/Monster';
import { MonsterEntity } from 'src/app/game/model/MonsterEntity';
import { GameScenarioModel, Scenario } from 'src/app/game/model/Scenario';

export class ScenarioManager {
  game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  createScenario(): Scenario {
    return new Scenario(new ScenarioData(), [], [], true);
  }

  ensureScenario() {
    if (!this.game.scenario) {
      this.setScenario(this.createScenario());
    }
  }

  randomScenarioSections(edition: string): ScenarioData[] {
    return gameManager.editionManager.sectionData(edition).filter((sectionData) => sectionData.group === 'randomMonsterCard');
  }

  setRandomScenario(edition: string) {
    const shuffledSections = gameManager.randomManager.shuffle(this.randomScenarioSections(edition));
    if (shuffledSections.length < 3) {
      return;
    }
    const scenario = this.createScenario();
    scenario.name = '%scenario.random%';
    scenario.additionalSections = shuffledSections.slice(0, 3).map((sectionData) => sectionData.index);
    this.setScenario(undefined);
    this.setScenario(scenario);
    this.addSection(shuffledSections[0]);
  }

  getScenario(index: string, edition: string, group: string | undefined): ScenarioData | undefined {
    return gameManager.editionManager
      .scenarioData(edition)
      .find((scenarioData) => scenarioData.index === index && scenarioData.edition === edition && scenarioData.group === group);
  }

  getSection(index: string, edition: string, group: string | undefined, conlusionOnly: boolean = false): ScenarioData | undefined {
    return gameManager.editionManager
      .sectionData(edition)
      .find(
        (sectionData) =>
          sectionData.index === index &&
          sectionData.edition === edition &&
          sectionData.group === group &&
          (!conlusionOnly || sectionData.conclusion)
      );
  }

  canSelectScenario(scenarioData: ScenarioData, force: boolean = false): boolean {
    return (
      !gameManager.scenarioRequirementsManager.isCurrent(scenarioData) &&
      (force || !gameManager.scenarioRequirementsManager.isLocked(scenarioData))
    );
  }

  selectScenario(scenarioData: ScenarioData, linked: boolean = false, force: boolean = false): boolean {
    if (!this.canSelectScenario(scenarioData, force)) {
      return false;
    }
    this.setScenario(new Scenario(scenarioData), linked);
    return true;
  }

  canSetCustomScenario(custom: boolean): boolean {
    return typeof custom === 'boolean' && custom !== (!!this.game.scenario && this.game.scenario.custom);
  }

  setCustomScenario(custom: boolean): boolean {
    if (!this.canSetCustomScenario(custom)) {
      return false;
    }
    this.setScenario(custom ? this.createScenario() : undefined);
    return true;
  }

  canSetCustomScenarioName(name: string): boolean {
    return typeof name === 'string' && !!this.game.scenario && this.game.scenario.custom;
  }

  setCustomScenarioName(name: string): boolean {
    if (!this.game.scenario || !this.canSetCustomScenarioName(name)) {
      return false;
    }
    this.game.scenario.name = name;
    return true;
  }

  canRevealRoom(roomData: RoomData): boolean {
    return !!this.game.scenario && !(this.game.scenario.revealedRooms || []).includes(roomData.roomNumber);
  }

  revealRoom(roomData: RoomData, scenarioData: ScenarioData, section: boolean = false): boolean {
    if (!this.canRevealRoom(roomData)) {
      return false;
    }
    this.openRoom(roomData, scenarioData, section);
    return true;
  }

  resetScenario() {
    gameManager.roundManager.resetScenario();
    if (this.game.scenario) {
      this.setScenario(this.game.scenario, true);
    }
  }

  setScenario(scenario: Scenario | undefined, linked: boolean = false) {
    this.game.scenario = scenario
      ? new Scenario(scenario, scenario.revealedRooms, scenario.additionalSections, scenario.custom)
      : undefined;
    if (scenario && !scenario.custom) {
      const scenarioData = gameManager.editionManager.scenarioData().find((scenarioData) => sameScenario(scenarioData, scenario));
      if (!scenarioData) {
        console.error('Could not find scenario data!');
        return;
      }
      gameManager.roundManager.resetScenario();
      this.applyScenarioData(scenarioData, false, linked);

      if (settingsManager.settings.scenarioRules) {
        gameManager.scenarioRulesManager.addScenarioRules(true);
      }
    } else if (!scenario) {
      gameManager.roundManager.resetScenario();
    }

    gameManager.stateManager.standeeDialogCanceled = false;
  }

  addSection(section: ScenarioData) {
    if (!this.game.sections.some((value) => sameScenario(value, section))) {
      this.applyScenarioData(section, true);
      if (settingsManager.settings.scenarioRules && section.rules) {
        const roundStart = this.game.state === GameState.draw;
        section.rules.forEach((rule, index) => {
          if ((!rule.alwaysApply || !settingsManager.settings.scenarioRulesAutoapply) && (!rule.start || rule.always || roundStart)) {
            gameManager.scenarioRulesManager.addScenarioRule(section, rule, index, true, roundStart);
          }
        });

        gameManager.scenarioRulesManager.filterDisabledScenarioRules();
      }
      this.game.sections.push(new Scenario(section, []));

      gameManager.stateManager.standeeDialogCanceled = false;
    }
  }

  applyScenarioData(scenarioData: ScenarioData, section: boolean = false, linked: boolean = false) {
    gameManager.stateManager.standeeDialogCanceled = true;
    this.applyScenarioRooms(scenarioData, section);

    if (settingsManager.settings.addAllMonsters) {
      this.getMonsters(new Scenario(scenarioData), true).forEach((monster) => {
        if (!this.game.figures.find((figure) => figure instanceof MonsterData && sameIdentifier(figure, monster))) {
          gameManager.monsterManager.addMonster(monster, this.game.level);
        }
      });
    }

    this.applyScenarioSolo(scenarioData);

    if (scenarioData.lootDeckConfig) {
      const lootDeckConfig: LootDeckConfig = JSON.parse(JSON.stringify(scenarioData.lootDeckConfig));
      this.game.lootDeckFixed.forEach((lootType) => {
        lootDeckConfig[lootType] = 1;
      });
      gameManager.lootManager.apply(this.game.lootDeck, lootDeckConfig);
    }

    if (scenarioData.resetRound) {
      const offset =
        scenarioData.resetRound.endsWith('Keep') &&
        ((this.game.state === GameState.next && this.game.round % 2 === 0) ||
          (this.game.state === GameState.draw && this.game.round % 2 === 1))
          ? 1
          : 0;
      if (scenarioData.resetRound === 'visible' || scenarioData.resetRound === 'visibleKeep') {
        this.game.roundResets.push(this.game.round + (this.game.state === GameState.draw ? 0 : -1) - offset);
      } else {
        this.game.roundResetsHidden.push(this.game.round + (this.game.state === GameState.draw ? 0 : -1) - offset);
      }
      this.game.round = (this.game.state === GameState.draw ? 0 : 1) + offset;
    }

    if (gameManager.bbRules() && scenarioData.level) {
      this.game.figures.forEach((figure) => {
        if (figure instanceof Character && scenarioData.level) {
          gameManager.characterManager.setLevel(figure, scenarioData.level);
        }
      });
    }

    if (settingsManager.settings.partySheet && settingsManager.settings.events && scenarioData.eventType && !linked) {
      let type = scenarioData.eventType;

      if (scenarioData.edition === 'fh' && (type === 'road' || type === 'outpost')) {
        type = (Math.max(this.game.party.weeks, 0) % 20 < 10 ? 'summer-' : 'winter-') + type;
      }

      this.game.eventDraw = type;
    }

    this.applyScenarioEvents();

    if (settingsManager.settings.removeUnusedMonster) {
      this.game.figures
        .filter(
          (figure) => figure instanceof Monster && figure.off && figure.entities.length === 0 && !figure.tags.includes('addedManually')
        )
        .forEach((figure) => {
          gameManager.monsterManager.removeMonster(figure as Monster);
        });
    }
  }

  private applyScenarioRooms(scenarioData: ScenarioData, section: boolean) {
    if (!settingsManager.settings.scenarioRooms || !scenarioData.rooms || scenarioData.rooms.length === 0) {
      if (scenarioData.monsters) {
        scenarioData.monsters.forEach((name) => this.addScenarioMonster(name, scenarioData, section));
      }

      if (scenarioData.objectives) {
        scenarioData.objectives.forEach((objectiveData, index) => {
          const objectiveIdentifier: ScenarioObjectiveIdentifier = {
            edition: scenarioData.edition,
            scenario: scenarioData.index,
            group: scenarioData.group,
            section: section,
            index: index
          };
          const objectiveContainer = gameManager.objectiveManager.addObjective(objectiveData, undefined, objectiveIdentifier);
          gameManager.objectiveManager.addObjectiveEntity(objectiveContainer);
        });
      }
    } else {
      scenarioData.rooms
        .filter((roomData) => roomData.initial)
        .forEach((roomData) => {
          this.openRoom(roomData, scenarioData, section);
        });

      if (scenarioData.monsters) {
        const monsters = this.game.figures.filter((figure) => figure instanceof Monster).map((figure) => figure as Monster);
        scenarioData.monsters.forEach((name) => {
          const monsterName = name.split(':')[0];
          const monsterData = gameManager.editionManager
            .monstersData(scenarioData.edition)
            .find((monsterData) => monsterData.name === monsterName);
          if (monsterData && !monsters.find((existing) => existing.name === monsterData.name)) {
            monsters.push(new Monster(monsterData));
          }
        });

        scenarioData.monsters.forEach((name) => {
          const monsterName = name.split(':')[0];
          const isRoom =
            settingsManager.settings.automaticStandees &&
            scenarioData.rooms &&
            scenarioData.rooms.some(
              (roomData) => roomData.monster && roomData.monster.some((standee) => standee.name.split(':')[0] === monsterName)
            );

          const spawns = gameManager.monsterManager.getSpawnMonsters(monsters);

          const isSpawn = settingsManager.settings.interactiveAbilities && spawns.find((monsterData) => monsterData.name === monsterName);

          const isRule =
            settingsManager.settings.scenarioRules &&
            this.getRuleMonster(new Scenario(scenarioData)).find((monsterData) => monsterData.name === monsterName);

          if (!isRoom && !isSpawn && !isRule) {
            this.addScenarioMonster(name, scenarioData, section);
          }
        });
      }
    }
  }

  private applyScenarioSolo(scenarioData: ScenarioData) {
    if (scenarioData.solo) {
      if (!scenarioData.spotlight) {
        this.game.figures.forEach((figure) => {
          if (figure instanceof Character) {
            if (figure.name !== scenarioData.solo || figure.edition !== scenarioData.edition) {
              figure.absent = true;
            } else {
              figure.absent = false;
            }
          }
        });
      }

      if (
        !this.game.figures.some(
          (figure) => figure instanceof Character && figure.name === scenarioData.solo && figure.edition === scenarioData.edition
        )
      ) {
        const characterData = gameManager.editionManager
          .charactersData()
          .find((characterData) => characterData.name === scenarioData.solo && characterData.edition === scenarioData.edition);
        if (characterData) {
          gameManager.characterManager.addCharacter(characterData, 5);
        } else {
          console.error("Solo Scenario Character not found: '" + scenarioData.solo + "' (" + scenarioData.name + ')');
        }
      }
    }
  }

  private applyScenarioEvents() {
    if (
      settingsManager.settings.partySheet &&
      settingsManager.settings.events &&
      settingsManager.settings.eventsApply &&
      this.game.party.eventCards
    ) {
      this.game.party.eventCards
        .filter((e) => e.scenarioApply)
        .forEach((e) => {
          const eventCard = gameManager.eventCardManager.getEventCardForEdition(e.edition, e.type, e.cardId);
          if (eventCard && e.selected !== -1) {
            const option = eventCard.options[e.selected];
            if (option && option.outcomes) {
              option.outcomes.forEach((outcome, i) => {
                if (outcome.effects && (!e.subSelections || e.subSelections.length === 0 || e.subSelections.includes(i))) {
                  gameManager.eventCardManager.applyEffects(
                    eventCard,
                    outcome.effects.filter((e) => typeof e !== 'string'),
                    e.checks,
                    true
                  );
                }
              });
            }

            if (e.attack) {
              const attackOption = eventCard.options.find(
                (option) => !!option.outcomes && option.outcomes.some((outcome) => !!outcome.attack && !!outcome.attack.effects)
              );
              if (attackOption) {
                const outcome = attackOption.outcomes.find((outcome) => !!outcome.attack && !!outcome.attack.effects);
                if (outcome && outcome.attack) {
                  gameManager.eventCardManager.applyEffects(
                    eventCard,
                    outcome.attack.effects.filter((e) => typeof e !== 'string'),
                    e.checks,
                    true
                  );
                }
              }
            }
          }
          e.scenarioApply = false;
        });
    }
  }

  openRoom(roomData: RoomData, scenarioData: ScenarioData, section: boolean) {
    gameManager.stateManager.standeeDialogCanceled = false;
    if (this.game.scenario) {
      this.game.scenario.revealedRooms = this.game.scenario.revealedRooms || [];
      this.game.scenario.revealedRooms.push(roomData.roomNumber);
    }

    this.openRoomMonsters(roomData, scenarioData, section);

    this.openRoomObjectives(roomData, scenarioData, section);
  }

  private openRoomMonsters(roomData: RoomData, scenarioData: ScenarioData, section: boolean) {
    if (roomData.monster) {
      const entities: MonsterEntity[] = [];
      // boss / elite first
      roomData.monster.forEach((monsterStandeeData) => {
        const type = this.roomStandeeType(monsterStandeeData);

        if (type === MonsterType.boss || type === MonsterType.elite) {
          entities.push(...this.applyRoomSpawn(scenarioData, monsterStandeeData, type, section));
        }
      });

      // normal
      roomData.monster.forEach((monsterStandeeData) => {
        const type = this.roomStandeeType(monsterStandeeData);

        if (type === MonsterType.normal) {
          entities.push(...this.applyRoomSpawn(scenarioData, monsterStandeeData, type, section));
        }
      });

      if (this.game.state === GameState.next) {
        this.game.figures.forEach((figure) => {
          if (
            figure instanceof Monster &&
            gameManager.editionManager.isEditionRelevant(scenarioData.edition, figure.edition) &&
            figure.entities.some((entity) => entities.includes(entity))
          ) {
            figure.active = figure.active || !this.game.figures.some((other) => other.active);
            figure.entities.forEach((entity) => {
              if (entities.includes(entity)) {
                entity.active =
                  figure.active || this.game.figures.some((other, index, self) => other.active && index > self.indexOf(figure));
                entity.revealed = true;
              }
            });
          }
        });
      }

      gameManager.specialActionsManager.revealMonsterEntities(entities);
    }
  }

  // room objectives are given as number, 'number:count' or 'number-marker'
  private openRoomObjectives(roomData: RoomData, scenarioData: ScenarioData, section: boolean) {
    (roomData.objectives || []).forEach((value) => {
      let id = 0;
      let count = 1;
      let marker: string | undefined = undefined;
      if (typeof value === 'number') {
        id = value;
      } else if (typeof value === 'string' && value.includes(':')) {
        const split = value.split(':');
        id = +split.splice(0, 1);
        count = EntityValueFunction(split.join(':'));
      } else if (typeof value === 'string' && value.includes('-')) {
        const split = value.split('-');
        id = +split[0];
        marker = split[1];
        if (!marker) {
          return;
        }
      }

      if (!(id > 0) || !(count > 0)) {
        return;
      }

      const objectiveIdentifier: ScenarioObjectiveIdentifier = {
        edition: scenarioData.edition,
        scenario: scenarioData.index,
        group: scenarioData.group,
        section: section,
        index: id - 1
      };
      const objective = gameManager.objectiveManager.objectiveDataByObjectiveIdentifier(objectiveIdentifier);
      if (objective) {
        const objectiveContainer = gameManager.objectiveManager.addObjective(objective, undefined, objectiveIdentifier);
        for (let i = 0; i < count; i++) {
          gameManager.objectiveManager.addObjectiveEntity(objectiveContainer, undefined, undefined, marker);
        }
      }
    });
  }

  // room standees without any type are normal
  private roomStandeeType(standee: MonsterStandeeData): MonsterType | undefined {
    if (!standee.type && !standee.player2 && !standee.player3 && !standee.player4) {
      return MonsterType.normal;
    }
    return gameManager.monsterManager.standeeType(standee);
  }

  // ally, allied and draw extra of a scenario monster, sections also use the ones of the scenario
  private scenarioMonsterFlags(
    scenarioData: ScenarioData,
    name: string,
    section: boolean
  ): { isAlly: boolean; isAllied: boolean; drawExtra: boolean } {
    const monsterName = name.split(':')[0];
    const scenario = this.game.scenario;
    const listed = (list: 'allies' | 'allied' | 'drawExtra') =>
      (scenarioData[list] || []).includes(monsterName) || (section && !!scenario && (scenario[list] || []).includes(monsterName));
    return { isAlly: listed('allies'), isAllied: listed('allied'), drawExtra: listed('drawExtra') };
  }

  private addScenarioMonster(name: string, scenarioData: ScenarioData, section: boolean) {
    const monster = gameManager.monsterManager.addMonsterByName(name, scenarioData.edition);
    if (monster) {
      Object.assign(monster, this.scenarioMonsterFlags(scenarioData, name, section));
    }
  }

  applyRoomSpawn(scenarioData: ScenarioData, monsterStandeeData: MonsterStandeeData, type: MonsterType, section: boolean): MonsterEntity[] {
    const entities: MonsterEntity[] = [];
    const { isAlly, isAllied, drawExtra } = this.scenarioMonsterFlags(scenarioData, monsterStandeeData.name, section);
    const monster = gameManager.monsterManager.addMonsterByName(monsterStandeeData.name, scenarioData.edition);
    if (monster) {
      if (settingsManager.settings.standees || !monster.entities.find((entity) => entity.type === type)) {
        const entity = gameManager.monsterManager.spawnMonsterEntity(monster, type, isAlly, isAllied, drawExtra);
        if (entity) {
          if (monsterStandeeData.marker) {
            entity.marker = monsterStandeeData.marker;
          }
          if (monsterStandeeData.tags) {
            entity.tags = monsterStandeeData.tags;
          }
          if (monsterStandeeData.health) {
            entity.health = EntityValueFunction(monsterStandeeData.health);
          }
          if (monsterStandeeData.number) {
            entity.number = monsterStandeeData.number;
          }
          entities.push(entity);
          if (entity.marker || entity.tags.length > 0) {
            gameManager.entityCounterManager.addEntityCount(monster, entity);
          }
        }
      }
    }
    if (monster && monster.editionRules === 'bb') {
      if (entities.length && entities.every((entity) => entity.type === MonsterType.elite) && !monster.tags.includes('bb-elite')) {
        monster.tags.push('bb-elite');
      } else {
        monster.tags = monster.tags.filter((tag) => tag !== 'bb-elite');
      }
    }

    return entities;
  }

  scenarioRunning(): boolean {
    return this.game.state !== GameState.draw || this.game.round > 0;
  }

  hasScenarios(): boolean {
    const editions = this.game.edition
      ? gameManager.editionManager.relevantEditions(this.game.edition, true, false)
      : gameManager.editionManager.editionData.map((editionData) => editionData.edition);
    return editions.some((edition) => this.scenarioData(edition, true).length > 0);
  }

  hasSections(conclusions: boolean = false): boolean {
    const editions = this.game.edition
      ? gameManager.editionManager.relevantEditions(this.game.edition, true, false)
      : settingsManager.settings.editions;
    return gameManager.editionManager.editionData.some(
      (editionData) =>
        editions.includes(editionData.edition) &&
        settingsManager.settings.editions.includes(editionData.edition) &&
        editionData.sections &&
        editionData.sections.some((sectionData) => sectionData.edition === editionData.edition && (conclusions || !sectionData.conclusion))
    );
  }

  scenarioData(edition: string | undefined, all: boolean = false): ScenarioData[] {
    const scenarios = gameManager.editionManager.editionData
      .filter((editionData) => settingsManager.settings.editions.includes(editionData.edition))
      .map((editionData) => editionData.scenarios)
      .flat();

    if (!edition) {
      return scenarios;
    }

    if (all || !this.game.party.campaignMode || !scenarios.some((scenarioData) => scenarioData.initial)) {
      return scenarios.filter((scenarioData) => scenarioData.edition === edition);
    }

    const successSet = new Set(this.game.party.scenarios.map((m) => `${m.edition}:${m.group ?? ''}:${m.index}`));

    const scenarioMap = new Map<string, ScenarioData>();
    scenarios.forEach((s) => scenarioMap.set(`${s.edition}:${s.group ?? ''}:${s.index}`, s));

    const manualSet = new Set(this.game.party.manualScenarios.map((m) => `${m.edition}:${m.group ?? ''}:${m.index}`));

    const unlockedSet = new Set<string>();
    this.game.party.scenarios.forEach((identifier) => {
      const scenario = scenarioMap.get(`${identifier.edition}:${identifier.group ?? ''}:${identifier.index}`);
      if (scenario && scenario.edition === edition && scenario.unlocks) {
        scenario.unlocks.forEach((idx) => unlockedSet.add(`${scenario.group ?? ''}:${idx}`));
      }
    });

    const sectionDataByEdition = new Map<string, ScenarioData[]>();
    this.game.party.conclusions.forEach((identifier) => {
      if (!sectionDataByEdition.has(identifier.edition)) {
        sectionDataByEdition.set(identifier.edition, gameManager.editionManager.sectionData(identifier.edition));
      }
      const conclusionSection = sectionDataByEdition.get(identifier.edition)!.find((sectionData) => sameScenario(sectionData, identifier));
      if (conclusionSection && conclusionSection.edition === edition && conclusionSection.unlocks) {
        conclusionSection.unlocks.forEach((idx) => unlockedSet.add(`${conclusionSection.group ?? ''}:${idx}`));
      }
    });

    return scenarios.filter((scenarioData) => {
      if (scenarioData.edition !== edition) {
        return false;
      }

      if (successSet.has(`${scenarioData.edition}:${scenarioData.group ?? ''}:${scenarioData.index}`)) {
        return true;
      }

      if (manualSet.has(`${scenarioData.edition}:${scenarioData.group ?? ''}:${scenarioData.index}`)) {
        return true;
      }

      const unlocked = unlockedSet.has(`${scenarioData.group ?? ''}:${scenarioData.index}`);
      let requires: boolean = !scenarioData.requires || scenarioData.requires.length === 0;

      if (!requires) {
        requires = scenarioData.requires.some((requires) =>
          requires.every((index) => {
            const finishedScenarios = this.game.party.scenarios.filter(
              (model) => model.index === index && gameManager.editionManager.isEditionRelevant(scenarioData.edition, model.edition)
            );

            if (finishedScenarios.length > 1) {
              finishedScenarios.filter((model) => model.group === scenarioData.group);
            }

            if (finishedScenarios.length > 1) {
              finishedScenarios.filter((model) => model.edition === scenarioData.edition);
            }

            return finishedScenarios.length > 0;
          })
        );
      }

      return (unlocked || scenarioData.initial) && requires;
    });
  }

  getSections(scenario: ScenarioData): ScenarioData[] {
    return gameManager.editionManager
      .sectionData()
      .filter(
        (sectionData) =>
          sectionData.edition === scenario.edition && sectionData.parent === scenario.index && sectionData.group === scenario.group
      );
  }

  availableSections(includeConclusions: boolean = false, includeActive: boolean = false): ScenarioData[] {
    if (!this.game.scenario) {
      return [];
    }

    const sections = this.getSections(this.game.scenario)
      .filter(
        (sectionData) =>
          // filter conclusion
          (!sectionData.conclusion || includeConclusions) &&
          // filter already active
          (includeActive ||
            !this.game.sections.find(
              (active) =>
                active.edition === sectionData.edition && active.index === sectionData.index && active.parent === sectionData.parent
            )) &&
          // match parent sections
          (!sectionData.parentSections ||
            sectionData.parentSections.some((parentSections) =>
              parentSections.every((parentSection) => this.game.sections.find((active) => active.index === parentSection))
            )) &&
          // filter blocked
          !this.game.sections.find(
            (active) =>
              active.edition === sectionData.edition && sectionData.blockedSections && sectionData.blockedSections.includes(active.index)
          )
      )
      .sort(this.sortScenarios);

    const additionalSections = this.game.scenario.additionalSections
      .map(
        (index) =>
          this.game.scenario &&
          gameManager.editionManager
            .sectionData(this.game.scenario.edition, true)
            .find((sectionData) => sectionData.group === 'randomMonsterCard' && sectionData.index === index)
      )
      .filter(
        (sectionData) =>
          sectionData && !this.game.sections.find((active) => active.edition === sectionData.edition && active.index === sectionData.index)
      )
      .map((sectionData) => sectionData as ScenarioData);

    return [...additionalSections, ...sections];
  }

  getMonsters(scenario: Scenario, sections: boolean = false, custom: boolean = false): MonsterData[] {
    const monsters: MonsterData[] = [];
    if (custom) {
      monsters.push(...this.game.figures.filter((figure) => figure instanceof Monster).map((figure) => new MonsterData(figure as Monster)));
    } else {
      monsters.push(...this.getScenarioMonster(scenario, sections));
      monsters.push(...this.getRuleMonster(scenario, sections));
    }
    monsters.push(...gameManager.monsterManager.getSpawnMonsters(monsters));
    return monsters;
  }

  getScenarioMonster(scenario: Scenario, allSections: boolean = false): MonsterData[] {
    const data: ScenarioData[] = [];

    data.push(scenario);
    data.push(
      ...gameManager.editionManager
        .sectionData(scenario.edition)
        .filter(
          (sectionData) =>
            sectionData.group === scenario.group &&
            sectionData.parent === scenario.index &&
            (allSections || this.game.sections.find((section) => sameScenario(section, sectionData)) !== undefined)
        )
    );

    if (scenario.additionalSections) {
      data.push(
        ...gameManager.editionManager
          .sectionData(scenario.edition, true)
          .filter(
            (sectionData) =>
              scenario.additionalSections.includes(sectionData.index) &&
              (allSections || this.game.sections.find((section) => sameScenario(section, sectionData)) !== undefined)
          )
      );
    }

    const monsters: MonsterData[] = [];
    data.forEach((scenario) => {
      if (scenario.monsters) {
        scenario.monsters.forEach((name) => {
          const monster = gameManager.editionManager
            .monstersData()
            .find(
              (monsterData) =>
                monsterData.name === name.split(':')[0] &&
                gameManager.editionManager.isEditionRelevant(scenario.edition, monsterData.edition)
            );
          if (monster && !monsters.includes(monster)) {
            monsters.push(monster);
          }
        });
      }
    });

    return monsters;
  }

  getRuleMonster(scenario: Scenario, sections: boolean = false): MonsterData[] {
    const data: ScenarioData[] = [];

    data.push(scenario);
    if (sections) {
      data.push(
        ...gameManager.editionManager
          .sectionData(scenario.edition)
          .filter((sectionData) => sectionData.group === scenario.group && sectionData.parent === scenario.index)
      );

      if (scenario.additionalSections) {
        data.push(
          ...gameManager.editionManager
            .sectionData(scenario.edition, true)
            .filter((sectionData) => scenario.additionalSections.includes(sectionData.index))
        );
      }
    }

    const monsters: MonsterData[] = [];
    data.forEach((scenario) => {
      if (scenario.rules) {
        scenario.rules.forEach((rule) => {
          if (rule.spawns) {
            rule.spawns.forEach((spawn) => {
              const monster = gameManager.editionManager
                .monstersData()
                .find(
                  (monsterData) =>
                    monsterData.name === spawn.monster.name.split(':')[0] &&
                    gameManager.editionManager.isEditionRelevant(scenario.edition, monsterData.edition)
                );
              if (monster && !monsters.includes(monster)) {
                monsters.push(monster);
              }
            });
          }
        });
      }
    });

    return monsters;
  }

  sortScenarios(a: ScenarioData, b: ScenarioData): number {
    if (a.conclusion !== b.conclusion) {
      return a.conclusion ? 1 : -1;
    }

    if (!isNaN(+a.index) && !isNaN(+b.index)) {
      return +a.index - +b.index;
    }

    const aMatch = a.index.match(/(\d+)/);
    const bMatch = b.index.match(/(\d+)/);

    if (aMatch && bMatch) {
      return +aMatch[0] - +bMatch[0];
    }

    return a.index.toLowerCase() < b.index.toLowerCase() ? -1 : 1;
  }

  openRooms(initial: boolean = false): RoomData[] {
    if (!this.game.scenario || !this.game.scenario.rooms) {
      return [];
    }

    return this.game.scenario.rooms.filter(
      (roomData) => this.game.scenario && this.game.scenario.revealedRooms.includes(roomData.roomNumber) && (initial || !roomData.initial)
    );
  }

  closedRooms(): RoomData[] {
    if (!this.game.scenario || !this.game.scenario.rooms) {
      return [];
    }

    return this.game.scenario.rooms.filter(
      (roomData) =>
        this.game.scenario &&
        !this.game.scenario.revealedRooms.includes(roomData.roomNumber) &&
        this.openRooms(true).some((openRoomData) => openRoomData.rooms && openRoomData.rooms.includes(roomData.roomNumber))
    );
  }

  drawRandomScenario(edition: string): ScenarioData | undefined {
    return this.drawRandomScenariosBatch(edition, 1)[0];
  }

  drawRandomScenariosBatch(edition: string, count: number): ScenarioData[] {
    return gameManager.randomManager
      .shuffle(
        gameManager.editionManager
          .scenarioData(edition)
          .filter(
            (scenarioData) =>
              scenarioData.random &&
              !this.game.party.manualScenarios.find(
                (scenarioModel) => sameScenario(scenarioModel, scenarioData) && !scenarioModel.custom
              ) &&
              !gameManager.scenarioRequirementsManager.isSuccess(scenarioData)
          )
      )
      .slice(0, count);
  }

  drawRandomScenarioSection(edition: string): ScenarioData | undefined {
    return this.drawRandomScenarioSectionsBatch(edition, 1)[0];
  }

  drawRandomScenarioSectionsBatch(edition: string, count: number): ScenarioData[] {
    return gameManager.randomManager
      .shuffle(
        gameManager.editionManager
          .sectionData(edition)
          .filter(
            (scenarioData) =>
              scenarioData.conclusion &&
              scenarioData.random &&
              !this.game.party.conclusions.find((scenarioModel) => sameScenario(scenarioModel, scenarioData) && !scenarioModel.custom) &&
              !this.game.party.scenarios.find((scenarioModel) => sameScenario(scenarioModel, scenarioData) && !scenarioModel.custom)
          )
      )
      .slice(0, count);
  }

  scenarioUndoArgs(scenario: Scenario | undefined = undefined): string[] {
    scenario = scenario || this.game.scenario;
    if (!scenario) {
      return ['', '', ''];
    }

    return [scenario.index, this.scenarioTitle(scenario), scenario.custom ? 'scenario.custom' : 'data.edition.' + scenario.edition];
  }

  canAddManualScenario(scenarioData: ScenarioData): boolean {
    return !this.scenarioData(scenarioData.edition, false).some((available) => sameScenario(available, scenarioData));
  }

  addManualScenario(scenarioData: ScenarioData): boolean {
    if (!this.canAddManualScenario(scenarioData)) {
      return false;
    }

    this.game.party.manualScenarios.push(new GameScenarioModel(scenarioData.index, scenarioData.edition, scenarioData.group));
    return true;
  }

  // scenarios of the given indices which can be added and the indices without any scenario
  manualScenarios(edition: string, group: string | undefined, indices: string[]): { scenarios: ScenarioData[]; failed: string[] } {
    const available = this.scenarioData(edition, true).filter((scenarioData) => scenarioData.group === group);
    const scenarios: ScenarioData[] = [];
    const failed: string[] = [];

    indices
      .map((index) => index.trim())
      .filter((index) => index.length > 0)
      .forEach((index) => {
        const exact = available.find((scenarioData) => scenarioData.index === index);
        // expand plain indices (e.g. "23") into their lettered sub-scenario variants (e.g. "23A", "23B")
        const matches = exact
          ? [exact]
          : available.filter(
              (scenarioData) =>
                scenarioData.index.substring(0, scenarioData.index.length - 1) === index &&
                scenarioData.index.substring(scenarioData.index.length - 1).match(/[A-B]/)
            );

        if (matches.length === 0) {
          failed.push(index);
          return;
        }

        matches
          .filter((scenarioData) => !scenarios.includes(scenarioData) && this.canAddManualScenario(scenarioData))
          .forEach((scenarioData) => scenarios.push(scenarioData));
      });

    return { scenarios, failed };
  }

  manualScenariosUndoArgs(scenarios: ScenarioData[]): string[] {
    if (scenarios.length === 1) {
      return ['addManualScenario', ...this.scenarioUndoArgs(new Scenario(scenarios[0]))];
    }
    return [
      'addManualScenarios',
      scenarios.map((scenarioData) => '#' + scenarioData.index).join(', '),
      'data.edition.' + scenarios[0].edition
    ];
  }

  scenarioTitle(scenarioData: ScenarioData | undefined, section: boolean = false): string {
    if (!scenarioData) {
      return section ? 'section' : 'scenario';
    }
    const label =
      'data.' +
      (section ? 'section.title.' : 'scenario.title.') +
      scenarioData.edition +
      '.' +
      (scenarioData.group ? scenarioData.group + '-' : '') +
      scenarioData.index.replaceAll('.', '-');

    if (labelManager.labelExists(label)) {
      return label;
    }

    return section ? '%game.section:' + scenarioData.index + '%' : '#' + scenarioData.index;
  }

  scenarioDataForModel(model: GameScenarioModel): ScenarioData | undefined {
    if (model.isCustom) {
      const scenarioData = new ScenarioData();
      scenarioData.name = model.custom;
      return scenarioData;
    }

    const scenarioData = gameManager.editionManager.scenarioData().find((scenarioData) => sameScenario(scenarioData, model));
    if (!scenarioData) {
      console.warn('Invalid scenario data:', model);
      return undefined;
    }

    return JSON.parse(JSON.stringify(scenarioData));
  }

  unresolvedScenarioData(model: GameScenarioModel): ScenarioData {
    return Object.assign(new ScenarioData(), { index: model.index, edition: model.edition, group: model.group });
  }

  sectionDataForModel(model: GameScenarioModel): ScenarioData | undefined {
    const sectionData = gameManager.editionManager.sectionData().find((sectionData) => sameScenario(sectionData, model));
    if (!sectionData) {
      console.warn('Invalid section data:', model);
      return undefined;
    }

    return JSON.parse(JSON.stringify(sectionData));
  }

  toModel(
    scenarioData: ScenarioData,
    revealedRooms: number[],
    additionalSections: string[],
    custom: boolean = false,
    customName: string = ''
  ): GameScenarioModel {
    return new GameScenarioModel(
      scenarioData.index,
      scenarioData.edition,
      scenarioData.group,
      custom,
      customName,
      JSON.parse(JSON.stringify(revealedRooms)),
      JSON.parse(JSON.stringify(additionalSections))
    );
  }
}
