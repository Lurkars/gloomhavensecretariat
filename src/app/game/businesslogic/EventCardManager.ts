import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { BuildingModel } from 'src/app/game/model/Building';
import { Character } from 'src/app/game/model/Character';
import { AttackModifierType } from 'src/app/game/model/data/AttackModifier';
import { Condition, ConditionName } from 'src/app/game/model/data/Condition';
import {
  EventCard,
  EventCardAttack,
  EventCardCondition,
  EventCardConditionType,
  EventCardEffect,
  EventCardEffectType,
  EventCardIdentifier,
  EventCardResult
} from 'src/app/game/model/data/EventCard';
import { AdditionalIdentifier } from 'src/app/game/model/data/Identifier';
import { ItemData, ItemFlags } from 'src/app/game/model/data/ItemData';
import { LootType } from 'src/app/game/model/data/Loot';
import { PersonalQuestAutotrackType } from 'src/app/game/model/data/PersonalQuest';
import { TreasureData, TreasureRewardType } from 'src/app/game/model/data/RoomData';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { EntityValueFunction } from 'src/app/game/model/Entity';
import { Game } from 'src/app/game/model/Game';
import { GameScenarioModel } from 'src/app/game/model/Scenario';

export const EventCardApplyEffects: EventCardEffectType[] = [
  EventCardEffectType.additionally,
  EventCardEffectType.and,
  EventCardEffectType.battleGoal,
  EventCardEffectType.campaignSticker,
  EventCardEffectType.campaignStickerMap,
  EventCardEffectType.campaignStickerReplace,
  EventCardEffectType.checkbox,
  EventCardEffectType.drawAnotherEvent,
  EventCardEffectType.drawEvent,
  EventCardEffectType.event,
  EventCardEffectType.eventReturn,
  EventCardEffectType.eventsToTop,
  EventCardEffectType.experience,
  EventCardEffectType.globalAchievement,
  EventCardEffectType.gold,
  EventCardEffectType.goldAdditional,
  EventCardEffectType.inspiration,
  EventCardEffectType.loseBattleGoal,
  EventCardEffectType.loseExperience,
  EventCardEffectType.loseGold,
  EventCardEffectType.loseGoldOne,
  EventCardEffectType.loseMorale,
  EventCardEffectType.loseProsperity,
  EventCardEffectType.loseReputation,
  EventCardEffectType.loseReputationFaction,
  EventCardEffectType.loseResource,
  EventCardEffectType.morale,
  EventCardEffectType.partyAchievement,
  EventCardEffectType.prosperity,
  EventCardEffectType.removeEvent,
  EventCardEffectType.reputation,
  EventCardEffectType.reputationFaction,
  EventCardEffectType.reputationAdditional,
  EventCardEffectType.resource,
  EventCardEffectType.scenarioCondition,
  EventCardEffectType.scenarioDamage,
  EventCardEffectType.scenarioSingleMinus1,
  EventCardEffectType.sectionWeek,
  EventCardEffectType.sectionWeeks,
  EventCardEffectType.sectionWeekSeasonFinal,
  EventCardEffectType.sectionWeeksSeason,
  EventCardEffectType.soldier,
  EventCardEffectType.soldiers,
  EventCardEffectType.townGuardDeckCard,
  EventCardEffectType.townGuardDeckCardRemove,
  EventCardEffectType.townGuardDeckCardRemovePermanently,
  EventCardEffectType.townGuardDeckCards,
  EventCardEffectType.traitExperience,
  EventCardEffectType.traitScenarioCondition,
  EventCardEffectType.traitScenarioDamage,
  EventCardEffectType.unlockEnvelope,
  EventCardEffectType.unlockScenario,
  EventCardEffectType.unlockScenarioGroup,
  EventCardEffectType.upgradeBuilding,
  EventCardEffectType.wreckBuilding
];

export type EventDistributionValues = Partial<Record<string, number>>;

export class EventDistribution {
  receive: { character: Character; values: EventDistributionValues }[] = [];
  receiveParty: EventDistributionValues = {};
  spend: { character: Character; values: EventDistributionValues }[] = [];
  spendParty: EventDistributionValues = {};
  itemsReceive: { item: ItemData; character: Character }[] = [];
  itemsConsume: { item: ItemData; character: Character }[] = [];
  itemsLose: { item: ItemData; character: Character }[] = [];
}

export class EventCardManager {
  game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  getEventTypesForEdition(edition: string): string[] {
    return gameManager.editionManager.editionData
      .filter((e) => gameManager.editionManager.isEditionRelevant(e.edition, edition, true))
      .flatMap((e) => e.events)
      .flatMap((event) => event.type)
      .filter((type, index, self) => index === self.indexOf(type));
  }

  getEventCardsForEdition(edition: string, type: string): EventCard[] {
    return gameManager.editionManager.editionData
      .filter((e) => gameManager.editionManager.isEditionRelevant(e.edition, edition, true))
      .flatMap((e) => e.events)
      .filter(
        (card, i, self) => card.edition === edition || !self.some((other) => other.cardId === card.cardId && other.edition === edition)
      )
      .filter((card) => card.type === type)
      .sort((a, b) => (a.cardId < b.cardId ? -1 : 1));
  }

  getEventCardForEdition(edition: string, type: string, cardId: string): EventCard | undefined {
    return gameManager.editionManager.editionData
      .filter((e) => gameManager.editionManager.isEditionRelevant(e.edition, edition, true))
      .flatMap((e) => e.events)
      .filter(
        (card, i, self) =>
          card.type === type && (card.edition === edition || !self.some((other) => other.cardId === cardId && other.edition === edition))
      )
      .find((card) => card.cardId === cardId);
  }

  buildPartyDeck(edition: string, type: string) {
    const campaignData = gameManager.campaignManager.campaignData(edition);

    if (campaignData && campaignData.events && campaignData.events[type]) {
      this.buildEventDeck(type, campaignData.events[type]);
    }
  }

  buildPartyDecks(edition: string) {
    if (!this.game.party.eventDecks || !Object.keys(this.game.party.eventDecks).length) {
      const campaignData = gameManager.campaignManager.campaignData(edition);
      if (campaignData.events) {
        Object.keys(campaignData.events).forEach((eventType) => {
          if (campaignData.events[eventType] && campaignData.events[eventType].length) {
            this.buildPartyDeck(edition || gameManager.editionManager.currentEdition(), eventType);
            console.debug('Build ' + eventType + ' Event Deck');
          }
        });

        if (this.game.party.eventDecks && Object.keys(this.game.party.eventDecks).length) {
          this.game.party.scenarios
            .filter((s) => gameManager.editionManager.isEditionRelevant(s.edition, edition, true))
            .map((s) => gameManager.scenarioManager.getScenario(s.index, s.edition, s.group))
            .forEach((scenarioData) => this.buildPartyDecksScenarioHelper(scenarioData));

          this.game.party.conclusions
            .filter((s) => gameManager.editionManager.isEditionRelevant(s.edition, edition, true))
            .map((s) => gameManager.scenarioManager.getSection(s.index, s.edition, s.group, true))
            .forEach((scenarioData) => this.buildPartyDecksScenarioHelper(scenarioData));

          this.game.unlockedCharacters
            .map((unlock) => gameManager.editionManager.getCharacterData(unlock.split(':')[1], unlock.split(':')[0]))
            .forEach((characterData) => this.addEvents(characterData.unlockEvent));

          this.game.party.retirements
            .map((c) => gameManager.editionManager.getCharacterData(c.name, c.edition))
            .forEach((characterData) => this.addEvents(characterData.retireEvent));

          const treasures = gameManager.editionManager.editionData
            .filter(
              (editionData) => editionData.treasures && gameManager.editionManager.isEditionRelevant(editionData.edition, edition, true)
            )
            .flatMap((editionData) =>
              editionData.treasures.map((treasure, i) => new TreasureData(treasure, i + 1 + editionData.treasureOffset || 0))
            );

          this.game.party.treasures.forEach((id) => {
            if (gameManager.editionManager.isEditionRelevant(id.edition, edition, true)) {
              const treasure = treasures.find((treasureData) => treasureData.index === +id.name);
              if (treasure && treasure.rewards) {
                treasure.rewards.forEach((reward) => {
                  if (reward.type === TreasureRewardType.event) {
                    if (typeof reward.value === 'string' && reward.value.split('-').length > 1) {
                      this.addEvent(reward.value.split('-')[0], reward.value.split('-')[1], true);
                    }
                  }
                });
              }
            }
          });

          console.debug('Built event decks');
        }
      }
    }
  }

  buildPartyDecksScenarioHelper(scenarioData: ScenarioData | undefined) {
    if (scenarioData && scenarioData.rewards) {
      if (scenarioData.rewards.events) {
        scenarioData.rewards.events.forEach((event) => {
          this.addEventReward(event, scenarioData.edition, true);
        });
      }

      if (scenarioData.rewards.returnEvents) {
        scenarioData.rewards.returnEvents.forEach((event) => {
          this.returnEventReward(event, scenarioData.edition);
        });
      }

      if (scenarioData.rewards.removeEvents) {
        scenarioData.rewards.removeEvents.forEach((event) => {
          if (event.split(':').length > 1) {
            this.removeEvent(event.split(':')[0], event.split(':')[1]);
          }
        });
      }

      if (scenarioData.rewards.eventDecks) {
        scenarioData.rewards.eventDecks.forEach((eventDeck) => this.addEventRangeReward(eventDeck, scenarioData.edition));
      }
    }
  }

  // event deck reward like 'city:C-29|C-35', adds all events from start to end
  addEventRangeReward(eventDeck: string, edition: string) {
    const [type, range] = eventDeck.split(':');
    const [start, end] = (range || '').split('|');
    const events = this.getEventCardsForEdition(edition, type);
    const startEvent = events.find((event) => event.cardId === start);
    const endEvent = events.find((event) => event.cardId === end);
    if (startEvent && endEvent) {
      this.buildEventDeck(
        type,
        events.slice(events.indexOf(startEvent), events.indexOf(endEvent) + 1).map((event) => event.cardId)
      );
    } else {
      console.warn('Could not find start and end for: ' + eventDeck);
    }
  }

  buildEventDeck(type: string, cardIds: string[]) {
    cardIds.forEach((cardId) => this.addEvent(type, cardId));
  }

  applyDistribution(distribution: EventDistribution) {
    distribution.receive.forEach((entry) => this.distributeCharacter(entry.character, entry.values, 1));
    this.distributeParty(distribution.receiveParty, 1);
    distribution.spend.forEach((entry) => this.distributeCharacter(entry.character, entry.values, -1));
    this.distributeParty(distribution.spendParty, -1);

    distribution.itemsReceive.forEach((entry) => gameManager.itemManager.grantItem(entry.item, entry.character));

    distribution.itemsConsume.forEach((entry) => {
      const item = entry.item;
      let equipped = entry.character.progress.equippedItems.find(
        (identifier) => identifier.name === '' + item.id && identifier.edition === item.edition
      );
      if (!equipped) {
        equipped = new AdditionalIdentifier(item.id, item.edition);
        entry.character.progress.equippedItems.push(equipped);
      }
      equipped.tags = equipped.tags || [];
      if (!equipped.tags.includes(ItemFlags.consumed)) {
        equipped.tags.push(ItemFlags.consumed);
      }
    });

    distribution.itemsLose.forEach((entry) => gameManager.itemManager.removeItem(entry.item, entry.character));
  }

  private distributeCharacter(character: Character, values: EventDistributionValues, sign: number) {
    Object.keys(values).forEach((type) => {
      const amount = (values[type] || 0) * sign;
      if (!amount) {
        return;
      }
      if (type === 'gold') {
        character.progress.gold = Math.max(0, character.progress.gold + amount);
      } else if (type === 'experience') {
        character.progress.experience = Math.max(0, character.progress.experience + amount);
      } else {
        const lootType = type as LootType;
        character.progress.loot[lootType] = Math.max(0, (character.progress.loot[lootType] || 0) + amount);
      }
    });
  }

  private distributeParty(values: EventDistributionValues, sign: number) {
    Object.keys(values).forEach((type) => {
      const amount = (values[type] || 0) * sign;
      if (amount && type !== 'gold' && type !== 'experience') {
        const lootType = type as LootType;
        this.game.party.loot[lootType] = Math.max(0, (this.game.party.loot[lootType] || 0) + amount);
      }
    });
  }

  changeCharacterValue(
    characters: Character[],
    type: 'experience' | 'gold' | 'battleGoals' | 'resource',
    value: number,
    lootType: LootType | undefined = undefined
  ) {
    characters.forEach((character) => {
      switch (type) {
        case 'experience':
          character.progress.experience = Math.max(0, character.progress.experience + value);
          break;
        case 'gold':
          character.progress.gold = Math.max(0, character.progress.gold + value);
          if (value > 0) {
            gameManager.personalQuestManager.trackPersonalQuestProgress(character, PersonalQuestAutotrackType.gold, undefined, value);
          }
          break;
        case 'battleGoals':
          character.progress.battleGoals = Math.max(0, character.progress.battleGoals + value);
          if (value > 0) {
            gameManager.personalQuestManager.trackPersonalQuestProgress(
              character,
              PersonalQuestAutotrackType.battleGoals,
              undefined,
              value
            );
          }
          break;
        case 'resource':
          if (lootType) {
            character.progress.loot[lootType] = Math.max(0, (character.progress.loot[lootType] || 0) + value);
          }
          break;
      }
    });
  }

  changeSupplyResource(lootType: LootType, value: number) {
    this.game.party.loot[lootType] = (this.game.party.loot[lootType] || 0) + value;
  }

  applyRandomItem(item: ItemData | undefined) {
    if (item) {
      gameManager.itemManager.setItemUnlocked(item, true);
    } else if (gameManager.fhRules()) {
      this.game.party.inspiration += 1;
    }
  }

  applyRandomScenario(scenarioData: ScenarioData | undefined, section: boolean = false) {
    if (scenarioData) {
      const model = new GameScenarioModel(scenarioData.index, scenarioData.edition, scenarioData.group);
      if (section) {
        this.game.party.conclusions.push(model);
      } else {
        this.game.party.manualScenarios.push(model);
      }
    } else if (gameManager.fhRules()) {
      this.game.party.inspiration += 1;
    }
  }

  addEvents(events: string | undefined, newOnly: boolean = true) {
    (events || '')
      .split('|')
      .filter((event) => !!event)
      .forEach((event) => {
        if (event.split(':').length > 1) {
          this.addEvent(event.split(':')[0], event.split(':')[1], newOnly);
        } else {
          this.addEvent('city', event, newOnly);
          this.addEvent('road', event, newOnly);
        }
      });
  }

  shuffleEvents(type: string) {
    gameManager.randomManager.shuffle(this.game.party.eventDecks[type] || []);
  }

  /**
   * card ids of an event reward, either a single card ('type:cardId') or a range of cards ('type:fromCardId|toCardId')
   */
  eventRewardCardIds(event: string, edition: string): { type: string; cardIds: string[] } | undefined {
    if (event.split(':').length < 2) {
      return undefined;
    }
    const type = event.split(':')[0];
    const cards = event.split(':')[1];
    if (!cards.includes('|')) {
      return { type, cardIds: [cards] };
    }
    const events = this.getEventCardsForEdition(edition, type).map((eventCard) => eventCard.cardId);
    const from = events.indexOf(cards.split('|')[0]);
    const to = events.indexOf(cards.split('|')[1]);
    if (from === -1 || to === -1 || from > to) {
      console.warn('Could not find ' + type + ' Events ' + cards + ' for Edition ' + edition);
      return { type, cardIds: [] };
    }
    return { type, cardIds: events.slice(from, to + 1) };
  }

  addEventReward(event: string, edition: string, newOnly: boolean = false) {
    const reward = this.eventRewardCardIds(event, edition);
    if (reward) {
      reward.cardIds.forEach((cardId) => this.addEvent(reward.type, cardId, newOnly));
    }
  }

  // return (already drawn) cards of an event reward to the deck
  returnEventReward(event: string, edition: string) {
    const reward = this.eventRewardCardIds(event, edition);
    if (reward) {
      reward.cardIds.forEach((cardId) => this.returnEvent(reward.type, cardId));
    }
  }

  seasonalEventType(type: string): string {
    return (Math.max(this.game.party.weeks, 0) % 20 < 10 ? 'summer-' : 'winter-') + type;
  }

  eventDeck(type: string): string[] {
    return this.game.party.eventDecks[type] || [];
  }

  canAddEvent(type: string, cardId: string): boolean {
    return (
      !!this.getEventCardForEdition(this.game.edition || gameManager.editionManager.currentEdition(), type, cardId) &&
      !this.eventDeck(type).includes(cardId)
    );
  }

  addEvent(type: string, cardId: string, newOnly: boolean = false) {
    const edition = this.game.edition || gameManager.editionManager.currentEdition();
    const eventCard = this.getEventCardForEdition(edition, type, cardId);
    if (eventCard !== undefined) {
      if (!this.game.party.eventDecks[type]) {
        this.game.party.eventDecks[type] = [];
      }

      if (
        !this.game.party.eventDecks[type].includes(cardId) &&
        (!newOnly ||
          !this.game.party.eventCards.find(
            (e) => e.type === eventCard.type && e.cardId === eventCard.cardId && e.edition === eventCard.edition
          ))
      ) {
        this.game.party.eventDecks[type].push(cardId);
        this.shuffleEvents(type);
      }
    } else {
      console.warn('Could not find ' + type + ' Event ' + cardId + 'for Edition ' + edition);
    }
  }

  returnEvent(type: string, cardId: string) {
    if (!this.game.party.eventDecks[type]) {
      this.game.party.eventDecks[type] = [];
    }
    this.removeEvent(type, cardId);
    this.game.party.eventDecks[type].push(cardId);
  }

  canRemoveEvent(type: string, cardId: string): boolean {
    return this.eventDeck(type).includes(cardId);
  }

  removeEvent(type: string, cardId: string) {
    if (!this.game.party.eventDecks[type]) {
      this.game.party.eventDecks[type] = [];
    }

    const index = this.game.party.eventDecks[type].indexOf(cardId);
    if (index !== -1) {
      this.game.party.eventDecks[type].splice(index, 1);
    }
  }

  canInsertEvent(type: string, cardId: string, index: number): boolean {
    return this.canAddEvent(type, cardId) && Number.isInteger(index) && index >= 0 && index <= this.eventDeck(type).length;
  }

  insertEvent(type: string, cardId: string, index: number): boolean {
    if (!this.canInsertEvent(type, cardId, index)) {
      return false;
    }
    if (!this.game.party.eventDecks[type]) {
      this.game.party.eventDecks[type] = [];
    }
    this.game.party.eventDecks[type].splice(index, 0, cardId);
    return true;
  }

  canMoveEvent(type: string, from: number, to: number): boolean {
    const length = this.eventDeck(type).length;
    return Number.isInteger(from) && Number.isInteger(to) && from >= 0 && from < length && to >= 0 && to < length;
  }

  moveEvent(type: string, from: number, to: number): boolean {
    if (!this.canMoveEvent(type, from, to)) {
      return false;
    }
    const deck = this.eventDeck(type);
    const cardId = deck.splice(from, 1)[0];
    deck.splice(to, 0, cardId);
    return true;
  }

  canMarkEventDrawn(index: number = -1): boolean {
    return Number.isInteger(index) && index >= -1 && index <= this.game.party.eventCards.length;
  }

  markEventDrawn(eventCard: EventCard, index: number = -1): boolean {
    if (!this.canMarkEventDrawn(index)) {
      return false;
    }
    const checks = this.lastEventCardResult(eventCard.edition, eventCard.type, eventCard.cardId)?.checks || [];
    const identifier = new EventCardIdentifier(eventCard.cardId, eventCard.edition, eventCard.type, -1, [], [...checks], false, false);
    if (index < 0) {
      this.game.party.eventCards.push(identifier);
    } else {
      this.game.party.eventCards.splice(index, 0, identifier);
    }
    return true;
  }

  canRemoveDrawnEvent(identifier: EventCardIdentifier): boolean {
    return this.game.party.eventCards.includes(identifier);
  }

  removeDrawnEvent(identifier: EventCardIdentifier): boolean {
    if (!this.canRemoveDrawnEvent(identifier)) {
      return false;
    }
    this.game.party.eventCards.splice(this.game.party.eventCards.indexOf(identifier), 1);
    return true;
  }

  canSetDrawnEventResult(identifier: EventCardIdentifier, result: EventCardResult): boolean {
    const integers = (values: number[]) => (values || []).every((value) => Number.isInteger(value) && value >= 0);
    return (
      this.canRemoveDrawnEvent(identifier) &&
      Number.isInteger(result.selected) &&
      result.selected >= -1 &&
      integers(result.subSelections) &&
      (result.checks || []).every((value) => value === undefined || value === null || (Number.isInteger(value) && value >= 0)) &&
      typeof result.attack === 'boolean'
    );
  }

  setDrawnEventResult(identifier: EventCardIdentifier, result: EventCardResult): boolean {
    if (!this.canSetDrawnEventResult(identifier, result)) {
      return false;
    }
    identifier.selected = result.selected;
    identifier.subSelections = [...(result.subSelections || [])];
    identifier.checks = [...(result.checks || [])];
    identifier.attack = result.attack;
    return true;
  }

  canCancelEventDraw(): boolean {
    return !!this.game.eventDraw;
  }

  cancelEventDraw(): boolean {
    if (!this.canCancelEventDraw()) {
      return false;
    }
    this.game.eventDraw = undefined;
    return true;
  }

  canDrawNewEvent(type: string, cardId: string): boolean {
    return this.eventDeck(type).includes(cardId) && this.eventDeck(type).length > 1;
  }

  drawNewEvent(type: string, cardId: string): string | undefined {
    if (!this.canDrawNewEvent(type, cardId)) {
      return undefined;
    }
    this.removeEvent(type, cardId);
    this.addEvent(type, cardId);
    return this.eventDeck(type)[0];
  }

  canAcceptEvent(eventCard: EventCard, selected: number, apply: boolean = true): boolean {
    return Number.isInteger(selected) && selected >= -1 && selected < eventCard.options.length && (selected !== -1 || !apply);
  }

  acceptEvent(
    eventCard: EventCard,
    selected: number,
    subSelections: number[],
    checks: number[],
    attack: boolean,
    apply: boolean = true
  ): (EventCardEffect | EventCardCondition | EventCardAttack)[] | undefined {
    if (!this.canAcceptEvent(eventCard, selected, apply)) {
      return undefined;
    }
    this.game.eventDraw = undefined;
    return this.applyEvent(
      eventCard,
      selected,
      subSelections,
      checks,
      this.game.scenario !== undefined && gameManager.roundManager.firstRound,
      attack,
      apply
    );
  }

  resetEventDeck(edition: string, type: string) {
    if (this.game.party.eventDecks[type]) {
      this.game.party.eventDecks[type] = [];
      this.game.party.eventCards = this.game.party.eventCards.filter((value) => value.edition !== edition || value.type !== type);
    }
    this.buildPartyDeck(edition, type);
  }

  applyEvent(
    eventCard: EventCard,
    selected: number,
    subSelections: number[],
    checks: number[],
    scenario: boolean,
    attack: boolean,
    apply: boolean
  ): (EventCardEffect | EventCardCondition | EventCardAttack)[] {
    const results: (EventCardEffect | EventCardCondition | EventCardAttack)[] = [];
    const option = eventCard.options[selected];
    const storedChecks = this.lastEventCardResult(eventCard.edition, eventCard.type, eventCard.cardId)?.checks || [];
    const allChecks = this.mergeChecks(storedChecks, checks || []);
    const newChecks = allChecks.map((value, index) => Math.max(0, value - (storedChecks[index] || 0)));
    let returnToDeck = false;
    let removeFromDeck = ['fh', 'jotl', 'gh2e', 'cs', 'toa'].includes(eventCard.edition); // default to remove from deck for JOTL, FH, GH2E, CS and ToA
    if (option) {
      if (option.removeFromDeck) {
        removeFromDeck = true;
      } else if (option.returnToDeck) {
        returnToDeck = true;
      } else if (option.outcomes && subSelections) {
        subSelections.forEach((selection) => {
          const outcome = option.outcomes[selection];
          if (outcome) {
            if (outcome.removeFromDeck) {
              removeFromDeck = true;
            } else if (outcome.returnToDeck) {
              returnToDeck = true;
            }
          }
        });
      }

      if (settingsManager.settings.eventsApply && apply) {
        results.push(...this.applyEventOutcomes(eventCard, selected, subSelections, newChecks, false));

        if (scenario) {
          results.push(...this.applyEventOutcomes(eventCard, selected, subSelections, newChecks, true));
        }

        if (attack && !results.some((value) => value instanceof EventCardEffect && value.type === EventCardEffectType.skipThreat)) {
          eventCard.options
            .filter((option) => !option.label && option.outcomes)
            .forEach((option) => {
              option.outcomes.forEach((outcome) => {
                if (outcome.attack) {
                  results.push(this.resolveAttack(eventCard, outcome.attack));
                  if (outcome.effects) {
                    results.push(...this.applyEffects(eventCard, outcome.effects, newChecks, scenario));
                  }
                  if (outcome.attack.effects) {
                    results.push(...this.applyEffects(eventCard, outcome.attack.effects, newChecks, scenario));
                  }
                }
              });
            });
        }
      }
    }

    if (!returnToDeck && ['fh'].includes(eventCard.edition)) {
      returnToDeck = eventCard.options.some(
        (o) => !o.label && (o.returnToDeck || (!!o.outcomes && o.outcomes.some((outcome) => outcome.returnToDeck)))
      );
    }

    if (!returnToDeck && !removeFromDeck) {
      if (apply && !option) {
        console.warn('Apply event without valid selection', eventCard, selected, subSelections);
      } else {
        console.warn('No remove or return for event', eventCard, selected, subSelections);
      }
    } else if (returnToDeck) {
      this.returnEvent(eventCard.type, eventCard.cardId);
    } else {
      this.removeEvent(eventCard.type, eventCard.cardId);
    }

    this.game.party.eventCards.push(
      new EventCardIdentifier(eventCard.cardId, eventCard.edition, eventCard.type, selected, subSelections, allChecks, attack, !scenario)
    );

    return results;
  }

  mergeChecks(stored: number[], checks: number[]): number[] {
    return Array.from({ length: Math.max(stored.length, checks.length) }, (_, index) => Math.max(stored[index] || 0, checks[index] || 0));
  }

  lastEventCardResult(edition: string, type: string, cardId: string): EventCardIdentifier | undefined {
    for (let i = this.game.party.eventCards.length - 1; i >= 0; i--) {
      const identifier = this.game.party.eventCards[i];
      if (identifier.cardId === cardId && identifier.type === type && identifier.edition === edition) {
        return identifier;
      }
    }
    return undefined;
  }

  resolveAttack(eventCard: EventCard, attack: EventCardAttack): EventCardAttack {
    if (!attack.attackValueX || typeof attack.attackValue !== 'string' || !attack.attackValue.includes('X')) {
      return attack;
    }

    const [type, factor] = attack.attackValueX.split(':');
    let x = 0;
    if (type === 'checks') {
      const previous = this.lastEventCardResult(eventCard.edition, eventCard.type, eventCard.cardId);
      const checked = attack.effects
        ? (attack.effects as (string | EventCardEffect)[]).reduce(
            (sum, effect, index) =>
              sum +
              (typeof effect === 'object' && effect.type === EventCardEffectType.checkbox && previous && previous.checks
                ? previous.checks[index] || 0
                : 0),
            0
          )
        : 0;
      x = checked * (factor ? +factor : 1);
    } else if (type === 'defense') {
      x = this.game.party.defense || 0;
    } else {
      console.warn('Unknown attack value variable: ' + attack.attackValueX, eventCard);
      return attack;
    }

    const resolved = Object.assign(
      new EventCardAttack(
        attack.attackValue,
        attack.targetNumber,
        attack.target,
        attack.targetDescription,
        attack.narrative,
        attack.effects
      ),
      attack
    );
    resolved.attackValue = EntityValueFunction(attack.attackValue.replaceAll('X', '(' + x + ')'));
    return resolved;
  }

  eventOutpostAttack(type: string, cardId: string): { attack: EventCardAttack; effects: EventCardEffect[] } | undefined {
    let identifier: EventCardIdentifier | undefined;
    for (let i = this.game.party.eventCards.length - 1; i >= 0 && !identifier; i--) {
      const eventCard = this.game.party.eventCards[i];
      if (eventCard.type === type && eventCard.cardId === cardId) {
        identifier = eventCard;
      }
    }
    const eventCard = identifier && identifier.attack ? this.getEventCardForEdition(identifier.edition, type, cardId) : undefined;
    if (!identifier || !eventCard) {
      return undefined;
    }
    const isEffect = (effect: string | EventCardEffect): effect is EventCardEffect => typeof effect === 'object';
    const option = eventCard.options[identifier.selected];
    const subSelections = identifier.subSelections || [];
    const selectedEffects = (option && option.outcomes ? option.outcomes : [])
      .filter((outcome, index) => !outcome.condition || subSelections.includes(index))
      .flatMap((outcome) => outcome.effects || [])
      .filter(isEffect);
    if (selectedEffects.some((effect) => effect.type === EventCardEffectType.skipThreat)) {
      return undefined;
    }
    const outcome = eventCard.options
      .filter((value) => !value.label && value.outcomes)
      .flatMap((value) => value.outcomes)
      .find((value) => !!value.attack);
    if (!outcome || !outcome.attack) {
      return undefined;
    }
    const effects = [
      ...selectedEffects,
      ...(outcome.effects || []).filter(isEffect),
      ...((outcome.attack.effects || []) as (string | EventCardEffect)[]).filter(isEffect)
    ];
    return {
      attack: this.resolveAttack(eventCard, outcome.attack),
      effects: effects.filter((effect) => [EventCardEffectType.outpostAttack, EventCardEffectType.outpostTarget].includes(effect.type))
    };
  }

  applyEventOutcomes(
    eventCard: EventCard,
    selected: number,
    subSelections: number[] = [],
    checks: number[],
    scenario: boolean = false
  ): (EventCardEffect | EventCardCondition)[] {
    const results: (EventCardEffect | EventCardCondition)[] = [];
    const option = eventCard.options[selected];
    // apply effects
    if (option && option.outcomes) {
      option.outcomes.forEach((outcome, i) => {
        if (!outcome.condition || (subSelections && subSelections.includes(i))) {
          if (outcome.condition) {
            const conditionResult = this.applyCondition(outcome.condition);
            if (conditionResult) {
              results.push(conditionResult);
            }
          }
          if (outcome.effects) {
            results.push(...this.applyEffects(eventCard, outcome.effects, checks, scenario));
          }
        }
      });
    }

    return results;
  }

  applicableEffect(effect: EventCardEffect): boolean {
    if (
      settingsManager.settings.fhShareResources &&
      [EventCardEffectType.collectiveResource, EventCardEffectType.loseCollectiveResource].includes(effect.type)
    ) {
      return true;
    }

    return EventCardApplyEffects.includes(effect.type);
  }

  applyEffects(
    eventCard: EventCard,
    effects: (string | EventCardEffect)[],
    checks: number[],
    scenario: boolean
  ): (EventCardEffect | EventCardCondition)[] {
    const results: (EventCardEffect | EventCardCondition)[] = [];
    effects.forEach((effect, i) => {
      if (typeof effect === 'string') {
        if (!scenario) {
          results.push(new EventCardEffect(EventCardEffectType.custom, [effect]));
        }
      } else {
        if (this.applicableEffect(effect) && (!effect.condition || this.resolvableCondition(effect.condition))) {
          let characters = gameManager.characterManager.getActiveCharacters();
          if (effect.condition) {
            const conditionResult = this.applyCondition(effect.condition);
            if (conditionResult) {
              results.push(conditionResult);
            }

            if (typeof effect.condition !== 'string' && effect.condition.type === EventCardConditionType.character) {
              characters = characters.filter((c) => (effect.condition as EventCardCondition).values.includes(c.name));
            }
          }

          if (effect.type === EventCardEffectType.and || effect.type === EventCardEffectType.additionally) {
            if (!scenario) {
              results.push(
                ...this.applyEffects(
                  eventCard,
                  effect.values.filter((e) => typeof e !== 'number' && typeof e !== 'string'),
                  checks,
                  scenario
                )
              );
            }
          } else if (scenario) {
            this.applyScenarioEffect(effect, characters);
          } else {
            this.applyCampaignEffect(eventCard, effect, characters, checks, i, results, scenario);
          }
        } else if (effect.type !== EventCardEffectType.noEffect) {
          if (!scenario) {
            results.push(effect);
          }
          if (effect.type !== EventCardEffectType.outpostAttack && effect.type !== EventCardEffectType.outpostTarget) {
            console.warn('Missing implementation for applying effect', effect, scenario);
          }
        }
      }
    });

    return results;
  }

  private applyScenarioEffect(effect: EventCardEffect, characters: Character[]) {
    switch (effect.type) {
      case EventCardEffectType.scenarioCondition:
      case EventCardEffectType.traitScenarioCondition: {
        if (effect.values) {
          let values = effect.values;
          if (effect.type === EventCardEffectType.traitScenarioCondition) {
            values = values.slice(1);
          }
          values
            .filter((value) => typeof value === 'string')
            .forEach((value) => {
              const condition = value.split(':')[0] as ConditionName;
              if (condition !== ConditionName.bless && condition !== ConditionName.curse) {
                characters
                  .filter((c) => effect.type === EventCardEffectType.scenarioCondition || c.traits.some((t) => t === effect.values[0]))
                  .forEach((c) => {
                    gameManager.conditionManager.addCondition(c, c, new Condition(condition));
                  });
              } else if (condition === ConditionName.curse || condition == ConditionName.bless) {
                const count = value.split(':')[1] ? +value.split(':')[1] : 1;
                for (let i = 0; i < count; i++) {
                  characters
                    .filter((c) => effect.type === EventCardEffectType.scenarioCondition || c.traits.some((t) => t === effect.values[0]))
                    .forEach((c) => {
                      gameManager.attackModifierManager.addModifierByType(c.attackModifierDeck, AttackModifierType[condition]);
                    });
                }
              }
            });
        }
        break;
      }
      case EventCardEffectType.scenarioDamage: {
        const damage = +effect.values[0];
        if (damage) {
          characters.forEach((c) => {
            gameManager.entityManager.changeHealth(c, c, -damage, true);
          });
        }
        break;
      }
      case EventCardEffectType.traitScenarioDamage: {
        const damage = +effect.values[1];
        if (damage) {
          characters
            .filter((c) => c.traits.some((t) => t === effect.values[0]))
            .forEach((c) => {
              gameManager.entityManager.changeHealth(c, c, -damage, true);
            });
        }
        break;
      }
      case EventCardEffectType.scenarioSingleMinus1:
        const minus1 = +effect.values[0];
        if (minus1) {
          for (let i = 0; i < minus1; i++) {
            characters.forEach((c) => {
              gameManager.attackModifierManager.addModifierByType(c.attackModifierDeck, AttackModifierType.minus1extra);
            });
          }
        }
        break;
    }
  }

  private applyCampaignEffect(
    eventCard: EventCard,
    effect: EventCardEffect,
    characters: Character[],
    checks: number[],
    i: number,
    results: (EventCardEffect | EventCardCondition)[],
    scenario: boolean
  ) {
    switch (effect.type) {
      case EventCardEffectType.battleGoal: {
        const battleGoalValue = +effect.values[0];
        characters.forEach((c) => {
          c.progress.battleGoals += battleGoalValue;
          if (battleGoalValue > 0) {
            gameManager.personalQuestManager.trackPersonalQuestProgress(
              c,
              PersonalQuestAutotrackType.battleGoals,
              undefined,
              battleGoalValue
            );
          }
        });
        break;
      }
      case EventCardEffectType.campaignSticker:
        this.game.party.campaignStickers.push(...effect.values.filter((v) => typeof v === 'string'));
        break;
      case EventCardEffectType.campaignStickerMap: {
        const section = gameManager.scenarioManager.getSection(effect.values[0] as string, eventCard.edition, undefined, true);
        if (section) {
          this.game.party.conclusions.push(new GameScenarioModel(section.index, section.edition, section.group));
        }
        break;
      }
      case EventCardEffectType.campaignStickerReplace:
        {
          const replaceIndex = this.game.party.campaignStickers.indexOf(effect.values[1] as string);
          if (replaceIndex !== -1) {
            this.game.party.campaignStickers.splice(replaceIndex, 1);
          }
          this.game.party.campaignStickers.push(effect.values[0] as string);
        }
        break;
      case EventCardEffectType.checkbox:
        if (checks[i] && !!effect.values && effect.values.length) {
          if (!scenario) {
            results.push(
              ...this.applyEffects(
                eventCard,
                effect.values.filter((e): e is string | EventCardEffect => typeof e !== 'number' && e !== ''),
                checks,
                scenario
              )
            );
          }
        }
        break;
      case EventCardEffectType.collectiveResource:
        if (settingsManager.settings.fhShareResources) {
          const type = effect.values[1] as LootType;
          this.game.party.loot[type] = (this.game.party.loot[type] || 0) + +effect.values[0];
        }
        break;
      case EventCardEffectType.drawAnotherEvent:
      case EventCardEffectType.drawEvent:
        this.game.eventDraw = effect.values && effect.values[0] ? (effect.values[0] as string) : eventCard.type;
        break;
      case EventCardEffectType.event:
      case EventCardEffectType.eventReturn:
        this.addEvent(effect.values[0] as string, effect.values[1] as string);
        break;
      case EventCardEffectType.eventsToTop: {
        const deck = this.game.party.eventDecks[effect.values[0] as string];
        const card = deck ? deck.find((cardId) => effect.values.includes(cardId)) : undefined;
        if (deck && card) {
          const index = deck.indexOf(card);
          deck.splice(index, 1);
          deck.unshift(card);
        }
        break;
      }
      case EventCardEffectType.experience:
        characters.forEach((c) => {
          c.progress.experience += +effect.values[0];
        });
        break;
      case EventCardEffectType.globalAchievement:
        this.game.party.globalAchievementsList.push(...effect.values.filter((v) => typeof v === 'string'));
        break;
      case EventCardEffectType.gold:
      case EventCardEffectType.goldAdditional: {
        const goldValue = +effect.values[0];
        characters.forEach((c) => {
          c.progress.gold += goldValue;
          if (goldValue > 0) {
            gameManager.personalQuestManager.trackPersonalQuestProgress(c, PersonalQuestAutotrackType.gold, undefined, goldValue);
          }
        });
        break;
      }
      case EventCardEffectType.inspiration:
        this.game.party.inspiration += +effect.values[0];
        break;
      case EventCardEffectType.loseBattleGoal:
        characters.forEach((c) => {
          c.progress.battleGoals -= +effect.values[0];
          if (c.progress.battleGoals < 0) {
            c.progress.battleGoals = 0;
          }
        });
        break;
      case EventCardEffectType.loseCollectiveResource:
        if (settingsManager.settings.fhShareResources) {
          const type = effect.values[1] as LootType;
          this.game.party.loot[type] = Math.max(0, (this.game.party.loot[type] || 0) - +effect.values[0]);
        }
        break;
      case EventCardEffectType.loseExperience:
        characters.forEach((c) => {
          c.progress.experience -= +effect.values[0];
          if (c.progress.experience < 0) {
            c.progress.experience = 0;
          }
        });
        break;
      case EventCardEffectType.loseGold:
        characters.forEach((c) => {
          c.progress.gold -= +effect.values[0];
          if (c.progress.gold < 0) {
            c.progress.gold = 0;
          }
        });
        break;
      case EventCardEffectType.loseGoldOne:
        characters.forEach((c) => {
          c.progress.gold -= +effect.values[0];
          if (c.progress.gold < 1) {
            c.progress.gold = 1;
          }
        });
        break;
      case EventCardEffectType.loseResource: {
        const loseType = effect.values[1] as LootType;
        characters.forEach((c) => {
          c.progress.loot[loseType] = Math.max(0, (c.progress.loot[loseType] || 0) - +effect.values[0]);
        });
        break;
      }
      case EventCardEffectType.loseMorale:
        gameManager.campaignManager.changeMorale(-effect.values[0]);
        break;
      case EventCardEffectType.loseProsperity:
        gameManager.campaignManager.changeProsperity(-effect.values[0]);
        break;
      case EventCardEffectType.loseReputation:
        gameManager.campaignManager.changeReputation(-effect.values[0]);
        break;
      case EventCardEffectType.loseReputationFaction:
        gameManager.campaignManager.changeFactionReputation(effect.values[0] as string, -effect.values[1]);
        break;
      case EventCardEffectType.morale:
        gameManager.campaignManager.changeMorale(+effect.values[0]);
        break;
      case EventCardEffectType.removeEvent:
        this.removeEvent(effect.values[0] as string, effect.values[1] as string);
        break;
      case EventCardEffectType.reputation:
      case EventCardEffectType.reputationAdditional:
        gameManager.campaignManager.changeReputation(effect.values[0] as number);
        break;
      case EventCardEffectType.reputationFaction:
        gameManager.campaignManager.changeFactionReputation(effect.values[0] as string, effect.values[1] as number);
        break;
      case EventCardEffectType.resource:
        characters.forEach((c) => {
          c.progress.loot[effect.values[1] as LootType] = (c.progress.loot[effect.values[1] as LootType] || 0) + +effect.values[0];
        });
        break;
      case EventCardEffectType.partyAchievement:
        this.game.party.achievementsList.push(...effect.values.filter((v) => typeof v === 'string'));
        break;
      case EventCardEffectType.prosperity:
        gameManager.campaignManager.changeProsperity(+effect.values[0]);
        break;
      case EventCardEffectType.scenarioCondition:
      case EventCardEffectType.scenarioDamage:
      case EventCardEffectType.scenarioSingleMinus1:
        break;
      case EventCardEffectType.sectionWeek:
      case EventCardEffectType.sectionWeeks: {
        const week = this.game.party.weeks + (effect.values[1] ? +effect.values[1] : 1);
        const section = effect.values[0] as string;
        this.game.party.weekSections[week] = [...(this.game.party.weekSections[week] || []), section];
        break;
      }
      case EventCardEffectType.sectionWeekSeasonFinal: {
        const section = effect.values[0] as string;
        const season = effect.values[1] as string;
        const isSummer = Math.max(this.game.party.weeks, 0) % 20 < 10;
        let week = 0;
        if (isSummer) {
          week = Math.floor(this.game.party.weeks / 10) + (season === 'summer' ? 3 : 2);
        } else {
          week = Math.floor(this.game.party.weeks / 10) + (season === 'winter' ? 3 : 2);
        }
        this.game.party.weekSections[week * 10] = [...(this.game.party.weekSections[week * 10] || []), section];
        break;
      }
      case EventCardEffectType.sectionWeeksSeason: {
        const section = effect.values[0] as string;
        const season = effect.values[2] as string;
        let week = this.game.party.weeks + (effect.values[1] ? +effect.values[1] : 1);
        const summer = Math.max(week, 0) % 20 < 10;
        if ((summer && season === 'summer') || (!summer && season === 'winter')) {
          week = week - (Math.max(week, 0) % 20) + +effect.values[3] + 20;
        }
        this.game.party.weekSections[week] = [...(this.game.party.weekSections[week] || []), section];
        break;
      }
      case EventCardEffectType.soldier:
      case EventCardEffectType.soldiers:
        this.game.party.soldiers += +(effect.values[0] || 1);
        if (this.game.party.soldiers > 10) {
          this.game.party.soldiers = 10;
        }
        break;
      case EventCardEffectType.townGuardDeckCard:
      case EventCardEffectType.townGuardDeckCards: {
        if (this.game.party.townGuardDeck) {
          const count = effect.values[1] ? +effect.values[1] : 1;
          for (let i = 0; i < count; i++) {
            this.game.party.townGuardDeck.cards = [...this.game.party.townGuardDeck.cards, effect.values[0] as string];
            this.game.party.townGuardDeck.current = -1;
            gameManager.randomManager.shuffle(this.game.party.townGuardDeck.cards);
          }
        }
        break;
      }
      case EventCardEffectType.townGuardDeckCardRemove:
      case EventCardEffectType.townGuardDeckCardRemovePermanently: {
        if (this.game.party.townGuardDeck) {
          const card = this.game.party.townGuardDeck.cards.find((value) => value === (effect.values[0] as string));
          if (card) {
            this.game.party.townGuardDeck.cards.splice(this.game.party.townGuardDeck.cards.indexOf(card), 1);
          }
        }
        break;
      }
      case EventCardEffectType.traitExperience: {
        characters
          .filter((c) => c.traits.some((t) => t === effect.values[0]))
          .forEach((c) => {
            c.progress.experience += +effect.values[1];
          });
        break;
      }
      case EventCardEffectType.traitScenarioCondition:
      case EventCardEffectType.traitScenarioDamage:
        break;
      case EventCardEffectType.unlockEnvelope: {
        if (eventCard.edition === 'fh') {
          const building = gameManager.campaignManager
            .campaignData(eventCard.edition)
            .buildings.find((building) => building.id === effect.values[0]);
          if (building) {
            if (this.game.party.buildings.find((model) => model.name === building.name) === undefined) {
              this.game.party.buildings.push(new BuildingModel(building.name, 0));
            }
          } else {
            console.warn('Building not found to apply event effect', effect, scenario);
            if (!scenario) {
              results.push(effect);
            }
          }
        } else {
          console.warn('Building not found to apply event effect', effect, scenario);
          if (!scenario) {
            results.push(effect);
          }
        }
        break;
      }
      case EventCardEffectType.unlockScenario:
      case EventCardEffectType.unlockScenarioGroup: {
        const index = effect.values[0] as string;
        const group = effect.values[1] ? (effect.values[1] as string) : '';
        this.game.party.manualScenarios.push(new GameScenarioModel(index, eventCard.edition, group));
        break;
      }
      case EventCardEffectType.upgradeBuilding: {
        const building = this.game.party.buildings.find((model) => model.name === (effect.values[0] as string));
        if (building) {
          if (building.level >= +effect.values[1]) {
            gameManager.campaignManager.changeMorale(+effect.values[2]);
          } else {
            building.level += 1;
          }
        } else {
          console.warn('Building not found to apply event effect', effect, scenario);
          if (!scenario) {
            results.push(effect);
          }
        }
        break;
      }
      case EventCardEffectType.wreckBuilding: {
        const buildingName = effect.values[0] as string;
        const building = this.game.party.buildings.find((value) => value.name === buildingName);
        if (building) {
          building.state = 'wrecked';
        }
        break;
      }
      default:
        if (!scenario) {
          results.push(effect);
        }
        break;
    }
  }

  applyCondition(condition: string | EventCardCondition): EventCardCondition | undefined {
    if (typeof condition !== 'string') {
      switch (condition.type) {
        case EventCardConditionType.and:
          condition.values
            .filter((c) => typeof c !== 'number')
            .forEach((c) => {
              this.applyCondition(c);
            });
          return condition;
        case EventCardConditionType.building:
        case EventCardConditionType.campaignSticker:
        case EventCardConditionType.character:
        case EventCardConditionType.moraleGT:
        case EventCardConditionType.moraleLT:
        case EventCardConditionType.otherwise:
        case EventCardConditionType.reputationGT:
        case EventCardConditionType.reputationLT:
        case EventCardConditionType.reputationFactionGT:
        case EventCardConditionType.season:
        case EventCardConditionType.seasonLT:
        case EventCardConditionType.traits:
          break;
        default:
          console.warn('Missing implementation for applying condition', condition);
          return condition;
      }
    }
    return undefined;
  }

  resolvableCondition(condition: string | EventCardCondition): boolean {
    if (typeof condition === 'string') {
      return true;
    }
    const characters = gameManager.characterManager.getActiveCharacters();
    switch (condition.type) {
      case EventCardConditionType.and:
        return condition.values && condition.values.every((value) => typeof value !== 'number' && this.resolvableCondition(value));
      case EventCardConditionType.building:
        return (
          condition.values &&
          condition.values.every(
            (value) =>
              typeof value === 'string' &&
              this.game.party.buildings &&
              this.game.party.buildings.find((model) => model.level && model.name === value)
          )
        );
      case EventCardConditionType.campaignSticker:
        return this.game.party.campaignStickers.includes(condition.values[0] as string);
      case EventCardConditionType.character:
        return condition.values && characters.some((c) => condition.values.includes(c.name));
      case EventCardConditionType.moraleGT:
        return condition.values && typeof condition.values[0] === 'number' && this.game.party.morale > condition.values[0];
      case EventCardConditionType.moraleLT:
        return condition.values && typeof condition.values[0] === 'number' && this.game.party.morale < condition.values[0];
      case EventCardConditionType.otherwise:
        return true;
      case EventCardConditionType.reputationGT:
        return condition.values && typeof condition.values[0] === 'number' && this.game.party.reputation > condition.values[0];
      case EventCardConditionType.reputationLT:
        return condition.values && typeof condition.values[0] === 'number' && this.game.party.reputation < condition.values[0];
      case EventCardConditionType.reputationFactionGT:
        return (
          condition.values &&
          typeof condition.values[0] === 'string' &&
          typeof condition.values[1] === 'number' &&
          (this.game.party.factionReputation[condition.values[0]] || 0) > condition.values[1]
        );
      case EventCardConditionType.season:
        return Math.max(this.game.party.weeks, 0) % 20 < 10 ? condition.values[0] === 'summer' : condition.values[0] === 'winter';
      case EventCardConditionType.seasonLT:
        if (condition.values[0] === 'summer') {
          return Math.max(this.game.party.weeks + +condition.values[1], 0) % 20 < 10;
        } else if (condition.values[0] === 'winter') {
          return Math.max(this.game.party.weeks + +condition.values[1], 0) % 20 >= 10;
        }
        return false;
      case EventCardConditionType.traits:
        return (
          condition.values &&
          characters.some(
            (c) => c.traits.some((trait) => condition.values.includes(trait)) || condition.values.includes(c.characterClass as string)
          )
        );
      case EventCardConditionType.traitsAll:
        return (
          condition.values &&
          condition.values.every((trait) =>
            characters.some((c) => !c.traits.includes(trait as string) || (c.characterClass as string) === (trait as string))
          )
        );
      case EventCardConditionType.payGold:
        return (
          condition.values && characters.every((c) => typeof condition.values[0] === 'number' && c.progress.gold >= condition.values[0])
        );
      case EventCardConditionType.payCollectiveGold:
        return (
          condition.values &&
          typeof condition.values[0] === 'number' &&
          characters.length > 0 &&
          characters.map((c) => c.progress.gold).reduce((a, b) => a + b) >= condition.values[0]
        );
      case EventCardConditionType.payCollectiveGoldConditional:
        return condition.values && condition.values.some((value) => typeof value !== 'number' && this.resolvableCondition(value));
      case EventCardConditionType.payCollectiveGoldReputationGT:
        return (
          condition.values &&
          typeof condition.values[0] === 'number' &&
          typeof condition.values[1] === 'number' &&
          characters.length > 0 &&
          characters.map((c) => c.progress.gold).reduce((a, b) => a + b) >= condition.values[0] &&
          this.game.party.reputation > condition.values[1]
        );
      case EventCardConditionType.payCollectiveGoldReputationLT:
        return (
          condition.values &&
          typeof condition.values[0] === 'number' &&
          typeof condition.values[1] === 'number' &&
          characters.length > 0 &&
          characters.map((c) => c.progress.gold).reduce((a, b) => a + b) >= condition.values[0] &&
          this.game.party.reputation < condition.values[1]
        );
      case EventCardConditionType.loseCollectiveResource:
      case EventCardConditionType.payCollectiveItem:
      default:
        return false;
    }
  }
}
