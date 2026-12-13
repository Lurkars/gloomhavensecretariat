import { GameModel } from 'src/app/game/model/Game';
import { createPatch, PatchConfig, PatchResult } from 'src/app/game/util/patch';

const conditions = [['name']];

export const gamePatchConfig: PatchConfig = {
  // display state of each client, the server does not keep it
  ignore: [
    ['revision'],
    ['revisionOffset'],
    ['playSeconds'],
    ['server'],
    ['serverPing'],
    ['characters', '*', 'initiativeVisible'],
    ['characters', '*', 'fullView']
  ],
  untested: [['seed']],
  atomic: [
    ['monsterAttackModifierDeck'],
    ['allyAttackModifierDeck'],
    ['characters', '*', 'attackModifierDeck'],
    ['lootDeck'],
    ['challengeDeck'],
    ['party', 'townGuardDeck'],
    ['parties', '*', 'townGuardDeck']
  ],
  additive: [
    ['entitiesCounter', '*', 'total'],
    ['entitiesCounter', '*', 'killed']
  ],
  identities: [
    { pattern: ['characters'], fields: [['edition'], ['name']] },
    { pattern: ['monsters'], fields: [['edition'], ['name']] },
    { pattern: ['objectiveContainers'], fields: [['uuid']] },
    { pattern: ['monsters', '*', 'entities'], fields: [['number']] },
    { pattern: ['objectiveContainers', '*', 'entities'], fields: [['uuid']] },
    { pattern: ['characters', '*', 'summons'], fields: [['uuid']] },
    { pattern: ['characters', '*', 'entityConditions'], fields: conditions },
    { pattern: ['characters', '*', 'summons', '*', 'entityConditions'], fields: conditions },
    { pattern: ['monsters', '*', 'entities', '*', 'entityConditions'], fields: conditions },
    { pattern: ['objectiveContainers', '*', 'entities', '*', 'entityConditions'], fields: conditions },
    { pattern: ['elementBoard'], fields: [['type']] },
    { pattern: ['entitiesCounter'], fields: [['identifier']] },
    { pattern: ['parties'], fields: [['id']] },
    { pattern: ['party', 'characters'], fields: [['edition'], ['name']] },
    { pattern: ['parties', '*', 'characters'], fields: [['edition'], ['name']] }
  ],
  groups: [
    [
      ['state'],
      ['round'],
      ['roundResets'],
      ['roundResetsHidden'],
      ['figures'],
      ['characters', '*', 'active'],
      ['characters', '*', 'off'],
      ['characters', '*', 'summons', '*', 'active'],
      ['characters', '*', 'summons', '*', 'afterTurnActive'],
      ['monsters', '*', 'active'],
      ['monsters', '*', 'off'],
      ['monsters', '*', 'entities', '*', 'active'],
      ['monsters', '*', 'entities', '*', 'off'],
      ['objectiveContainers', '*', 'active'],
      ['objectiveContainers', '*', 'off'],
      ['objectiveContainers', '*', 'entities', '*', 'active']
    ],
    [
      ['monsters', '$', 'ability'],
      ['monsters', '$', 'abilities'],
      ['monsters', '$', 'revealedAbilities'],
      ['monsters', '$', 'lastDraw'],
      ['monsters', '$', 'drawExtra'],
      ['monsters', '$', 'abilityVisible']
    ],
    [['lootDeck'], ['lootDeckEnhancements'], ['lootDeckFixed'], ['lootDeckSections']],
    [
      ['scenario'],
      ['sections'],
      ['scenarioRules'],
      ['appliedScenarioRules'],
      ['discardedScenarioRules'],
      ['activeScenarioRules'],
      ['finish'],
      ['eventDraw']
    ]
  ]
};

export function plainModel(model: GameModel): any {
  return JSON.parse(JSON.stringify(model));
}

export function createGamePatch(base: GameModel, update: GameModel, target: any = undefined): PatchResult {
  const plainBase = plainModel(base);
  return createPatch(plainBase, plainModel(update), target === undefined ? plainBase : target, gamePatchConfig);
}
