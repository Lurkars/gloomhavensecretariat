import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { EditionData } from 'src/app/game/model/data/EditionData';
import { ScenarioData, ScenarioRewards } from 'src/app/game/model/data/ScenarioData';
import { GameScenarioModel } from 'src/app/game/model/Scenario';

// isCurrent/isSuccess/isBlocked/isLocked and the requirements are covered by ScenarioManager.spec

function scenario(index: string, overrides: Partial<ScenarioData> = {}): ScenarioData {
  return Object.assign(new ScenarioData(), { edition: 'gh', index, parentSections: undefined }, overrides);
}

function rewards(calendarSection: string[]): ScenarioRewards {
  return Object.assign(new ScenarioRewards(), { calendarSection });
}

describe('ScenarioRequirementsManager', () => {
  const requirementsManager = gameManager.scenarioRequirementsManager;
  let scenarios: ScenarioData[];

  beforeEach(() => {
    settingsManager.settings.editions = ['gh'];
    gameManager.game.party.campaignMode = false;
    gameManager.game.party.scenarios = [];
    gameManager.game.party.conclusions = [];
    scenarios = [
      scenario('1', { unlocks: ['2'] }),
      scenario('2', { unlocks: ['3'], rewards: rewards(['20.1-2']) }),
      scenario('3'),
      scenario('4', { requires: [['3']] }),
      scenario('5'),
      scenario('6'),
      scenario('7', { unlocks: ['8'] }),
      scenario('8', { unlocks: ['7'] })
    ];
    const sections = [
      scenario('10.1', { conclusion: true, parent: '3', unlocks: ['5'] }),
      scenario('20.1', { conclusion: true, unlocks: ['6'] })
    ];
    gameManager.editionManager.editionData = [new EditionData('gh', [], [], [], scenarios, sections, [])];
  });

  afterEach(() => {
    gameManager.editionManager.editionData = [];
    gameManager.game.party.campaignMode = false;
  });

  function indices(list: ScenarioData[]): string[] {
    return list.map((scenarioData) => scenarioData.index);
  }

  it('checks completed and not completed scenarios', () => {
    gameManager.game.party.scenarios = [new GameScenarioModel('1', 'gh')];
    expect(requirementsManager.scenarioRequirementMet('1', scenarios[3])).toBe(true);
    expect(requirementsManager.scenarioRequirementMet('!1', scenarios[3])).toBe(false);
    expect(requirementsManager.scenarioRequirementMet('2', scenarios[3])).toBe(false);
    expect(requirementsManager.scenarioRequirementMet('!2', scenarios[3])).toBe(true);
  });

  describe('getPredecessors', () => {
    it('follows the unlocks back to the first scenario', () => {
      expect(indices(requirementsManager.getPredecessors(scenarios[2]))).toEqual(['1', '2']);
    });

    it('uses required scenarios as predecessor', () => {
      expect(indices(requirementsManager.getPredecessors(scenarios[3]))).toEqual(['1', '2', '3']);
    });

    it('finds the scenario of an unlocking conclusion by its parent or calendar section', () => {
      expect(indices(requirementsManager.getPredecessors(scenarios[4]))).toEqual(['1', '2', '3']);
      expect(indices(requirementsManager.getPredecessors(scenarios[5]))).toEqual(['1', '2']);
    });

    it('stops on cyclic unlocks', () => {
      expect(indices(requirementsManager.getPredecessors(scenarios[6]))).toEqual(['8']);
    });

    it('only follows successful scenarios in campaign mode', () => {
      gameManager.game.party.campaignMode = true;
      gameManager.game.party.scenarios = [new GameScenarioModel('1', 'gh')];
      expect(indices(requirementsManager.getPredecessors(scenarios[2]))).toEqual([]);
      expect(indices(requirementsManager.getPredecessors(scenarios[1]))).toEqual(['1']);
      expect(indices(requirementsManager.getPredecessors(scenarios[2], true))).toEqual(['1', '2']);
    });

    describe('event cards', () => {
      function eventCard(cardId: string, effect: object): object {
        return { cardId, edition: 'gh', type: 'road', options: [{ label: 'A', outcomes: [{ effects: [effect] }] }] };
      }

      beforeEach(() => {
        scenarios.push(
          scenario('11', { rewards: Object.assign(new ScenarioRewards(), { events: ['road:R-2|R-1'] }) }),
          scenario('12'),
          scenario('13'),
          scenario('14')
        );
        const sections = [
          ...gameManager.editionManager.editionData[0].sections,
          scenario('11.1', { parent: '3', rewards: Object.assign(new ScenarioRewards(), { events: ['road:R-3'] }) }),
          scenario('30.1', { conclusion: true, unlocks: ['13'] })
        ];
        gameManager.editionManager.editionData = [
          Object.assign(new EditionData('gh', [], [], [], scenarios, sections, []), {
            events: [
              eventCard('R-1', { type: 'unlockScenario', values: ['12'] }),
              eventCard('R-3', { type: 'and', values: [{ type: 'sectionWeeks', values: ['30.1', 2] }] }),
              eventCard('R-4', { type: 'unlockScenario', values: ['14'] })
            ]
          })
        ];
      });

      it('uses the scenario adding the unlocking event card', () => {
        expect(indices(requirementsManager.getPredecessors(scenarios[9]))).toEqual(['11']);
      });

      it('follows calendar sections of event cards added by a section', () => {
        expect(indices(requirementsManager.getPredecessors(scenarios[10]))).toEqual(['1', '2', '3']);
      });

      it('has no predecessor for event cards of the initial decks', () => {
        expect(indices(requirementsManager.getPredecessors(scenarios[11]))).toEqual([]);
      });

      it('only uses successful scenarios in campaign mode', () => {
        gameManager.game.party.campaignMode = true;
        expect(indices(requirementsManager.getPredecessors(scenarios[9]))).toEqual([]);
        gameManager.game.party.scenarios = [new GameScenarioModel('11', 'gh')];
        expect(indices(requirementsManager.getPredecessors(scenarios[9]))).toEqual(['11']);
      });

      it('lists the scenarios unlocked by the added event cards', () => {
        const sections = gameManager.editionManager.editionData[0].sections;
        expect(indices(requirementsManager.eventUnlocks(scenarios[8]))).toEqual(['12']);
        expect(indices(requirementsManager.eventUnlocks(sections.find((section) => section.index === '11.1')!))).toEqual(['13']);
        expect(indices(requirementsManager.eventUnlocks(scenarios[0]))).toEqual([]);
      });
    });

    it('follows all scenarios for a campaign party when all are requested', () => {
      // with an initial scenario, the scenarios of a campaign are filtered to the available ones
      scenarios[0].initial = true;
      gameManager.game.party.campaignMode = true;
      expect(indices(requirementsManager.getPredecessors(scenarios[2], true))).toEqual(['1', '2']);
      expect(indices(requirementsManager.getPredecessors(scenarios[4], true))).toEqual(['1', '2', '3']);
    });

    it('only follows completed conclusions in campaign mode', () => {
      gameManager.game.party.campaignMode = true;
      gameManager.game.party.scenarios = ['1', '2', '3'].map((index) => new GameScenarioModel(index, 'gh'));
      expect(indices(requirementsManager.getPredecessors(scenarios[4]))).toEqual([]);
      gameManager.game.party.conclusions = [new GameScenarioModel('10.1', 'gh')];
      expect(indices(requirementsManager.getPredecessors(scenarios[4]))).toEqual(['1', '2', '3']);
    });
  });
});
