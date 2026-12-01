import {
  LEGACY_ATTACK_MODIFIER_IDS,
  LEGACY_CHARACTER_TAGS,
  LEGACY_LOOT_CARDS,
  LEGACY_LOOT_VALUES,
  LEGACY_METAL_LOOT_CARD_ID,
  LEGACY_MONSTER_NAMES,
  LEGACY_RPG_ACTIVE_TALENT_ROWS,
  METAL_LOOT_CARD_ID,
  PERSONAL_QUEST_SCENARIO_CONCLUDED,
  RPG_ACTIVE_TALENT_ROWS,
  RPG_TALENT_ROWS
} from 'src/app/game/migration/LegacyData';
import { MigrationContext } from 'src/app/game/migration/MigrationContext';

// all steps work on plain JSON (game models as stored, sent or exported) and mutate it in place

export function migrateGameModel(model: any, ctx: MigrationContext): any {
  if (!model || typeof model !== 'object') {
    return model;
  }
  ctx.seed(model.seed);
  migrateObjectives(model, ctx);
  migrateMonsterNames(model, ctx);
  migrateScenarioRules(model, ctx);
  migrateFinish(model.finish, ctx);
  migrateLoot(model, ctx);
  migrateUnlockedCharacters(model, ctx);

  [model.monsterAttackModifierDeck, model.allyAttackModifierDeck].forEach((deck) => migrateAttackModifierDeck(deck, ctx));

  (model.characters || []).forEach((character: any) => {
    migrateSummons(character, ctx);
    migrateCharacterModel(character, ctx);
  });

  partiesOf(model).forEach((party) => migrateParty(party, model, ctx));

  migrateSpecialItems(model, ctx);
  (model.characters || []).forEach((character: any) => removeLegacyTags(character));
  partiesOf(model).forEach((party) =>
    [party.characters, party.availableCharacters, party.retirements].forEach((characters) =>
      (characters || []).forEach((character: any) => removeLegacyTags(character))
    )
  );
  return model;
}

export function migrateCharacterModel(character: any, ctx: MigrationContext): any {
  if (!character || typeof character !== 'object') {
    return character;
  }
  character.tags = Array.isArray(character.tags) ? character.tags : [];
  migrateAttackModifierDeck(character.attackModifierDeck, ctx);
  migratePersonalQuestScenarioChain(character, ctx);
  migrateBlinkblade(character, ctx);
  migrateRpgTalents(character, ctx);
  return character;
}

export function removeLegacyTags(character: any) {
  if (character && Array.isArray(character.tags)) {
    character.tags = character.tags.filter((tag: string) => !LEGACY_CHARACTER_TAGS.includes(tag));
  }
}

function partiesOf(model: any): any[] {
  const parties: any[] = [];
  if (model.party && typeof model.party === 'object') {
    parties.push(model.party);
  }
  (model.parties || []).forEach((party: any) => {
    if (party && typeof party === 'object' && !parties.includes(party)) {
      parties.push(party);
    }
  });
  return parties;
}

function partyCharacters(party: any): any[] {
  return [...(party.characters || []), ...(party.availableCharacters || []), ...(party.retirements || [])].filter(
    (character) => character && typeof character === 'object'
  );
}

// objectives were replaced by objective containers with entities (until 2024-03)
function migrateObjectives(model: any, ctx: MigrationContext) {
  if (!Array.isArray(model.objectives)) {
    return;
  }
  model.objectiveContainers = model.objectiveContainers || [];
  model.figures = model.figures || [];
  model.objectives.forEach((objective: any) => {
    if (!objective) {
      return;
    }
    const uuid = objective.uuid || ctx.uuid();
    const escort = !!objective.escort;
    const maxHealth = !isNaN(+objective.maxHealth) ? +objective.maxHealth : objective.health || 1;
    const number = typeof objective.id === 'number' && objective.id > 0 ? objective.id : 1;
    model.objectiveContainers.push({
      uuid,
      marker: objective.marker || '',
      title: objective.title || '',
      name: objective.name || '',
      escort,
      entities: [
        {
          uuid: ctx.uuid(),
          number,
          marker: objective.marker || '',
          dead: !!objective.exhausted || objective.health <= 0,
          active: !!objective.active,
          dormant: false,
          health: typeof objective.health === 'number' ? objective.health : maxHealth,
          maxHealth,
          entityConditions: objective.entityConditions || [],
          immunities: objective.immunities || [],
          markers: objective.markers || [],
          tags: objective.tags || [],
          extraActions: [],
          extraActionsPersistent: []
        }
      ],
      level: objective.level || 0,
      off: !!objective.off,
      active: !!objective.active,
      health: objective.maxHealth !== undefined ? objective.maxHealth : 7,
      initiative: typeof objective.initiative === 'number' ? objective.initiative : 99,
      objectiveId: objective.objectiveId,
      additionalObjectiveId: undefined,
      amDeck: undefined,
      actions: undefined
    });
    const figureId = (escort ? 'escort' : 'objective') + '-' + uuid;
    const index = model.figures.indexOf(objective.uuid);
    if (objective.uuid && index !== -1) {
      model.figures[index] = figureId;
    } else {
      model.figures.push(figureId);
    }
    ctx.change('objective', objective.name || objective.title || uuid);
  });
  delete model.objectives;
}

function migrateMonsterNames(model: any, ctx: MigrationContext) {
  (model.monsters || []).forEach((monster: any) => {
    const name = monster && LEGACY_MONSTER_NAMES[monster.name];
    if (name) {
      const index = (model.figures || []).indexOf(monster.edition + '-' + monster.name);
      if (index !== -1) {
        model.figures[index] = monster.edition + '-' + name;
      }
      ctx.change('monsterName', monster.name, name);
      monster.name = name;
    }
  });
}

function migrateSummons(character: any, ctx: MigrationContext) {
  (character.summons || []).forEach((summon: any) => {
    if (summon && !summon.uuid) {
      summon.uuid = ctx.uuid();
      ctx.change('summonUuid', character.name, summon.name);
    }
  });
}

function migrateScenarioRules(model: any, ctx: MigrationContext) {
  if ('disgardedScenarioRules' in model) {
    if ((!model.discardedScenarioRules || !model.discardedScenarioRules.length) && (model.disgardedScenarioRules || []).length) {
      model.discardedScenarioRules = model.disgardedScenarioRules;
      ctx.change('discardedScenarioRules');
    }
    delete model.disgardedScenarioRules;
  }
}

function migrateAttackModifierDeck(deck: any, ctx: MigrationContext) {
  if (!deck || typeof deck !== 'object') {
    return;
  }
  if (Array.isArray(deck.cards)) {
    deck.cards = deck.cards.map((id: string) => {
      if (LEGACY_ATTACK_MODIFIER_IDS[id]) {
        ctx.change('attackModifierId', id, LEGACY_ATTACK_MODIFIER_IDS[id]);
        return LEGACY_ATTACK_MODIFIER_IDS[id];
      }
      return id;
    });
  }
  if ('disgarded' in deck) {
    if ((!deck.discarded || !deck.discarded.length) && (deck.disgarded || []).length) {
      deck.discarded = deck.disgarded;
      ctx.change('discardedAttackModifiers');
    }
    delete deck.disgarded;
  }
}

function migrateFinish(finish: any, ctx: MigrationContext) {
  if (finish && typeof finish === 'object' && 'calenderSectionManual' in finish) {
    if ((!finish.calendarSectionManual || !finish.calendarSectionManual.length) && (finish.calenderSectionManual || []).length) {
      finish.calendarSectionManual = finish.calenderSectionManual;
      ctx.change('calendarSectionManual');
    }
    delete finish.calenderSectionManual;
  }
}

function migrateLoot(model: any, ctx: MigrationContext) {
  const holders = [model, ...partiesOf(model)];
  holders.forEach((holder) => {
    (holder.lootDeckEnhancements || []).forEach((loot: any) => {
      if (loot && loot.value && loot.type !== 'special1' && loot.type !== 'special2') {
        if (!isNaN(+loot.value)) {
          loot.value4P = +loot.value;
          loot.value3P = +loot.value;
          loot.value2P = +loot.value;
        } else if (LEGACY_LOOT_VALUES[loot.value]) {
          [loot.value4P, loot.value3P, loot.value2P] = LEGACY_LOOT_VALUES[loot.value];
        } else {
          ctx.change('lootValueUnknown', loot.value);
          return;
        }
        ctx.change('lootValue', loot.type, loot.value);
        loot.value = undefined;
      }
    });
  });
  const decks: any[][] = holders.map((holder) => holder.lootDeckEnhancements).filter((cards) => Array.isArray(cards));
  if (model.lootDeck && Array.isArray(model.lootDeck.cards)) {
    decks.push(model.lootDeck.cards);
  }
  decks.forEach((cards) => {
    metalLootCardId(cards, ctx);
    lootCardIds(cards, ctx);
  });
}

function metalLootCardId(cards: any[], ctx: MigrationContext) {
  cards.forEach((loot) => {
    if (loot && loot.type === 'metal' && loot.cardId === LEGACY_METAL_LOOT_CARD_ID) {
      loot.cardId = METAL_LOOT_CARD_ID;
      ctx.change('lootCardIdMetal', LEGACY_METAL_LOOT_CARD_ID, METAL_LOOT_CARD_ID);
    }
  });
}

function lootCardIds(cards: any[], ctx: MigrationContext) {
  cards.forEach((loot) => {
    if (loot && !loot.cardId) {
      const card = LEGACY_LOOT_CARDS.find(
        ([type, cardId, value4P, value3P, value2P]) =>
          type === loot.type &&
          value4P === loot.value4P &&
          value3P === loot.value3P &&
          value2P === loot.value2P &&
          !cards.some((existing) => existing && existing.cardId === cardId)
      );
      if (card) {
        loot.cardId = card[1];
        ctx.change('lootCardId', loot.type, card[1]);
      } else {
        ctx.change('lootCardIdUnknown', loot.type);
      }
    }
  });
}

function migrateUnlockedCharacters(model: any, ctx: MigrationContext) {
  if (!Array.isArray(model.unlockedCharacters)) {
    return;
  }
  const edition = model.edition || (model.party && model.party.edition);
  model.unlockedCharacters = model.unlockedCharacters.map((unlock: string) => {
    if (typeof unlock === 'string' && !unlock.includes(':')) {
      const characterData = ctx.character(unlock, edition);
      if (characterData) {
        ctx.change('unlockedCharacter', unlock, characterData.edition + ':' + characterData.name);
        return characterData.edition + ':' + characterData.name;
      }
      ctx.change('unlockedCharacterUnknown', unlock);
    }
    return unlock;
  });
}

function migrateParty(party: any, model: any, ctx: MigrationContext) {
  migrateAchievements(party, 'achievements', 'achievementsList', 'partyAchievements', ctx);
  migrateAchievements(party, 'globalAchievements', 'globalAchievementsList', 'globalAchievements', ctx);

  if (Array.isArray(party.campaignStickers)) {
    party.campaignStickers = party.campaignStickers
      .filter((sticker: string) => !!sticker)
      .map((sticker: string) => {
        const key = ctx.labelKey('campaignSticker', sticker);
        if (key !== sticker) {
          ctx.change('campaignSticker', sticker, key);
        }
        return key;
      });
  }

  migrateRandomScenarios(party, ctx);
  migrateAttackModifierDeck(party.townGuardDeck, ctx);
  migrateEventCards(party, model, ctx);

  partyCharacters(party).forEach((character) => migrateCharacterModel(character, ctx));
}

function migrateAchievements(
  party: any,
  textKey: string,
  listKey: string,
  category: 'partyAchievements' | 'globalAchievements',
  ctx: MigrationContext
) {
  if (typeof party[textKey] === 'string' && party[textKey]) {
    party[listKey] = [...(party[listKey] || []), ...party[textKey].split('\n')];
    ctx.change(listKey, party.name || '');
  }
  if (textKey in party) {
    delete party[textKey];
  }
  if (Array.isArray(party[listKey])) {
    party[listKey] = party[listKey]
      .filter((value: string) => !!value)
      .map((value: string) => {
        const lost = value.startsWith('!');
        const achievement = lost ? value.slice(1) : value;
        const key = ctx.labelKey(category, achievement);
        if (key !== achievement) {
          ctx.change(category, achievement, key);
        }
        return (lost ? '!' : '') + key;
      });
  }
}

// FH random scenarios were stored as manual scenarios, now the random section is stored as conclusion
function migrateRandomScenarios(party: any, ctx: MigrationContext) {
  if (!Array.isArray(party.manualScenarios)) {
    return;
  }
  party.conclusions = party.conclusions || [];
  const randomSections = ctx.sections('fh').filter((section) => section.edition === 'fh' && section.random && section.unlocks);
  party.manualScenarios = party.manualScenarios.filter((scenario: any) => {
    if (!scenario || scenario.edition !== 'fh' || scenario.group || scenario.custom) {
      return true;
    }
    const conclusion = randomSections.find((section) => section.unlocks.includes(scenario.index));
    if (
      conclusion &&
      !party.conclusions.some(
        (model: any) => model.edition === conclusion.edition && model.group === conclusion.group && model.index === conclusion.index
      )
    ) {
      party.conclusions.push({ index: '' + conclusion.index, edition: conclusion.edition, group: conclusion.group });
      ctx.change('randomScenario', scenario.index, conclusion.index);
      return false;
    }
    return true;
  });
}

function migrateEventCards(party: any, model: any, ctx: MigrationContext) {
  (party.eventCards || []).forEach((value: any) => {
    if (value && !('attack' in value)) {
      const eventCard = ctx.anyEventCard(value.edition, value.type, value.cardId);
      value.attack =
        (eventCard &&
          eventCard.options &&
          eventCard.options.some((option: any) => option.outcomes && option.outcomes.some((outcome: any) => outcome.attack))) ||
        false;
    }
  });

  if (ctx.options.events && party.campaignMode && (!party.eventDecks || !Object.keys(party.eventDecks).length)) {
    buildEventDecks(party, model, ctx);
  }
}

// campaigns started before event decks existed get decks built from campaign progress
function buildEventDecks(party: any, model: any, ctx: MigrationContext) {
  const edition = party.edition || model.edition;
  const campaign = edition && ctx.campaign(edition);
  if (!campaign || !campaign.events) {
    return;
  }
  party.eventDecks = {};
  party.eventCards = party.eventCards || [];

  const addEvent = (type: string, cardId: string, newOnly: boolean = false) => {
    const eventCard = ctx.eventCard(edition, type, cardId);
    if (!eventCard) {
      return;
    }
    const deck: string[] = (party.eventDecks[type] = party.eventDecks[type] || []);
    if (
      !deck.includes(cardId) &&
      (!newOnly ||
        !party.eventCards.some(
          (card: any) => card.type === eventCard.type && card.cardId === eventCard.cardId && card.edition === eventCard.edition
        ))
    ) {
      deck.push(cardId);
    }
  };
  const removeEvent = (type: string, cardId: string) => {
    const deck: string[] = (party.eventDecks[type] = party.eventDecks[type] || []);
    if (deck.includes(cardId)) {
      deck.splice(deck.indexOf(cardId), 1);
    }
  };
  const rewardCardIds = (event: string, rewardEdition: string): { type: string; cardIds: string[] } | undefined => {
    const [type, cards] = event.split(':');
    if (!cards) {
      return undefined;
    }
    if (!cards.includes('|')) {
      return { type, cardIds: [cards] };
    }
    const events = ctx.eventCards(rewardEdition, type).map((card) => card.cardId);
    const from = events.indexOf(cards.split('|')[0]);
    const to = events.indexOf(cards.split('|')[1]);
    return { type, cardIds: from === -1 || to === -1 || from > to ? [] : events.slice(from, to + 1) };
  };
  const addEvents = (events: string | undefined) =>
    (events || '')
      .split('|')
      .filter((event) => !!event)
      .forEach((event) => {
        if (event.includes(':')) {
          addEvent(event.split(':')[0], event.split(':')[1], true);
        } else {
          addEvent('city', event, true);
          addEvent('road', event, true);
        }
      });
  const applyRewards = (scenarioData: any) => {
    const rewards = scenarioData && scenarioData.rewards;
    if (!rewards) {
      return;
    }
    (rewards.events || []).forEach((event: string) => {
      const reward = rewardCardIds(event, scenarioData.edition);
      (reward ? reward.cardIds : []).forEach((cardId) => addEvent(reward!.type, cardId, true));
    });
    (rewards.returnEvents || []).forEach((event: string) => {
      const reward = rewardCardIds(event, scenarioData.edition);
      (reward ? reward.cardIds : []).forEach((cardId) => {
        removeEvent(reward!.type, cardId);
        party.eventDecks[reward!.type].push(cardId);
      });
    });
    (rewards.removeEvents || []).forEach((event: string) => {
      if (event.includes(':')) {
        removeEvent(event.split(':')[0], event.split(':')[1]);
      }
    });
    (rewards.eventDecks || []).forEach((eventDeck: string) => {
      const reward = rewardCardIds(eventDeck, scenarioData.edition);
      (reward ? reward.cardIds : []).forEach((cardId) => addEvent(reward!.type, cardId));
    });
  };

  Object.keys(campaign.events).forEach((type) => (campaign.events[type] || []).forEach((cardId: string) => addEvent(type, cardId)));

  const editions = ctx.relevantEditions(edition);
  (party.scenarios || [])
    .filter((scenario: any) => scenario && editions.includes(scenario.edition))
    .forEach((scenario: any) => applyRewards(ctx.scenario(scenario.index, scenario.edition, scenario.group)));
  (party.conclusions || [])
    .filter((conclusion: any) => conclusion && editions.includes(conclusion.edition))
    .forEach((conclusion: any) => applyRewards(ctx.section(conclusion.index, conclusion.edition, conclusion.group)));
  (model.unlockedCharacters || []).forEach((unlock: string) => {
    const [unlockEdition, name] = unlock.split(':');
    const characterData = name ? ctx.character(name, unlockEdition) : undefined;
    addEvents(characterData && characterData.unlockEvent);
  });
  (party.retirements || []).forEach((retirement: any) => {
    const characterData = retirement && ctx.character(retirement.name, retirement.edition);
    addEvents(characterData && characterData.retireEvent);
  });
  const treasures = ctx.treasures(edition);
  (party.treasures || []).forEach((identifier: any) => {
    if (identifier && editions.includes(identifier.edition)) {
      const treasure = treasures.find((value) => value.index === +identifier.name);
      (treasure ? treasure.rewards.split('|') : [])
        .filter((reward) => reward.startsWith('event:'))
        .map((reward) => reward.slice('event:'.length).split('-'))
        .filter((parts) => parts.length > 1)
        .forEach(([type, cardId]) => addEvent(type, cardId, true));
    }
  });

  Object.keys(party.eventDecks).forEach((type) => ctx.shuffle(party.eventDecks[type]));
  ctx.change('eventDecks', party.name || '');
}

// FH special items were stored as character items, now they belong to the party
function migrateSpecialItems(model: any, ctx: MigrationContext) {
  const party = model.party;
  if (!party || (model.edition || party.edition) !== 'fh') {
    return;
  }
  (model.characters || []).forEach((character: any) => {
    if (!character || !character.progress || (character.tags || []).includes('fh-special-items-migration')) {
      return;
    }
    const items: any[] = character.progress.items || [];
    const specialItems = items.filter((value) => {
      const itemData = value && ctx.item(value.name, value.edition);
      return !!itemData && !!itemData.specialFh && itemData.specialFh.length;
    });
    if (specialItems.length) {
      character.progress.items = items.filter((value) => !specialItems.includes(value));
      party.specialItems = party.specialItems || [];
      party.specialItems.push(...specialItems);
      ctx.change('specialItems', character.name, specialItems.map((value) => value.name).join(', '));
    }
  });
}

// progress of scenario requirements had counter semantics (all were counter 1), now chain semantics
function migratePersonalQuestScenarioChain(character: any, ctx: MigrationContext) {
  const progress = character.progress;
  if (!progress || !progress.personalQuest || character.tags.includes('pq-scenario-chain-migration')) {
    return;
  }
  const personalQuest = ctx.personalQuest(character.edition, progress.personalQuest);
  if (!personalQuest) {
    return;
  }
  progress.personalQuestProgress = progress.personalQuestProgress || [];
  (personalQuest.requirements || []).forEach((requirement: any, i: number) => {
    const value = progress.personalQuestProgress[i] || 0;
    const scenarioChain = !!requirement && typeof requirement.autotrack === 'string' && requirement.autotrack.split(':')[0] === 'scenario';
    if (scenarioChain && value > 0 && value < PERSONAL_QUEST_SCENARIO_CONCLUDED) {
      progress.personalQuestProgress[i] = value | PERSONAL_QUEST_SCENARIO_CONCLUDED;
      ctx.change('personalQuestScenarioChain', character.name, progress.personalQuest);
    }
  });
}

// identities of the Blinkblade were swapped
function migrateBlinkblade(character: any, ctx: MigrationContext) {
  if (character.edition !== 'fh' || character.name !== 'blinkblade' || character.tags.includes('blinkblade-identity-migration')) {
    return;
  }
  const characterData = ctx.character('blinkblade', 'fh');
  const identities = (characterData && characterData.identities && characterData.identities.length) || 2;
  character.identity = ((character.identity || 0) + 1) % identities;
  ctx.change('blinkblade', character.title || character.name);
}

function migrateRpgTalents(character: any, ctx: MigrationContext) {
  const talents = character.progress && character.progress.rpg && character.progress.rpg.talents;
  if (Array.isArray(talents) && talents.length > LEGACY_RPG_ACTIVE_TALENT_ROWS && talents.length < RPG_TALENT_ROWS) {
    talents.splice(
      LEGACY_RPG_ACTIVE_TALENT_ROWS,
      0,
      ...Array.from({ length: RPG_ACTIVE_TALENT_ROWS - LEGACY_RPG_ACTIVE_TALENT_ROWS }, () => ({
        gained: false,
        prepared: false,
        name: '',
        initiative: '',
        bonus: '',
        primary: '',
        secondary: ''
      }))
    );
    ctx.change('rpgTalents', character.title || character.name);
  }
}
