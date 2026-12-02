import { InteractiveAction } from 'src/app/game/businesslogic/ActionsManager';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { ActiveAbilityCard } from 'src/app/game/model/CharacterAbilityCards';
import { AbilityCard } from 'src/app/game/model/data/AbilityCard';
import { Action, ActionSpecialTarget, ActionType, ActionValueType } from 'src/app/game/model/data/Action';
import { Element } from 'src/app/game/model/data/Element';
import { SummonData } from 'src/app/game/model/data/SummonData';
import { EntityValueFunction } from 'src/app/game/model/Entity';
import { Game, GameState } from 'src/app/game/model/Game';
import { Summon } from 'src/app/game/model/Summon';

export type AbilityCardSlotTrack = { slots: string[]; start: boolean; used: number; max: number };

const containerTypes: ActionType[] = [
  ActionType.concatenation,
  ActionType.grid,
  ActionType.box,
  ActionType.forceBox,
  ActionType.boxFhSubActions
];

// automation of played ability card halves and the slots of active cards
export class CharacterAbilityActionsManager {
  game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  // played halves are only applied on the own turn
  canApplyCardActions(character: Character): boolean {
    return (
      this.game.state === GameState.next &&
      character.active &&
      !character.absent &&
      !character.exhausted &&
      gameManager.entityManager.isAlive(character)
    );
  }

  // same indices as the rendered card actions (and enhancements)
  actionPrefix(bottom: boolean): string {
    return bottom ? 'bottom' : '';
  }

  // elements, self effects and experience, summons and self bonuses of persistent or round halves
  cardActions(character: Character, index: number, bottom: boolean): InteractiveAction[] {
    const abilityCard = this.abilityCard(character, index);
    if (!abilityCard || !gameManager.entityManager.isAlive(character)) {
      return [];
    }
    const prefix = this.actionPrefix(bottom);
    const result = [
      ...gameManager.actionsManager.getInteractiveActions(character, character, this.halfActions(abilityCard, bottom), prefix),
      ...this.cardSpecificActions(character, abilityCard, bottom)
    ];
    const xp = bottom ? abilityCard.bottomXp : abilityCard.xp;
    if (xp) {
      result.push({ action: new Action(ActionType.card, 'experience:' + xp), index: this.xpIndex(bottom) });
    }
    return result;
  }

  // experience of the half itself (not of an action)
  xpIndex(bottom: boolean): string {
    return this.childIndex(this.actionPrefix(bottom), 'xp');
  }

  // like monster abilities, all applicable actions
  defaultCardActions(character: Character, index: number, bottom: boolean): InteractiveAction[] {
    return gameManager.actionsManager.defaultInteractiveActions([character], this.cardActions(character, index, bottom)).selected;
  }

  isCardAction(character: Character, cardId: number | undefined, index: string): boolean {
    const cardIndex = this.cardIndex(character, cardId);
    return (
      cardIndex !== -1 &&
      this.cardActions(character, cardIndex, index.startsWith('bottom')).some((interactiveAction) => interactiveAction.index === index)
    );
  }

  // next wild element to choose for the chosen actions of a half, in the order they get applied
  nextWildChoice(
    character: Character,
    index: number,
    bottom: boolean,
    selected: InteractiveAction[],
    elements: string[]
  ): { action: InteractiveAction; options: Element[] } | undefined {
    const actionsManager = gameManager.actionsManager;
    const consumed: string[] = [];
    const created: string[] = [];
    let offset = 0;
    for (const interactiveAction of this.cardActions(character, index, bottom)) {
      const action = interactiveAction.action;
      const count =
        action.type === ActionType.element ? actionsManager.getValues(action).filter((value) => value === Element.wild).length : 0;
      if (!count || !selected.some((other) => other.index === interactiveAction.index)) {
        continue;
      }
      const consume = action.valueType === ActionValueType.minus;
      const chosen = consume ? consumed : created;
      const values = elements.slice(offset, offset + count);
      offset += count;
      if (values.length < count) {
        const options = consume
          ? actionsManager.wildElementsToConsume([...chosen, ...values], interactiveAction, selected)
          : actionsManager.wildElementsToCreate([...chosen, ...values], interactiveAction);
        // without options the remaining wild elements are chosen automatically
        return options.length ? { action: interactiveAction, options } : undefined;
      }
      chosen.push(...values);
    }
    return undefined;
  }

  // applies the chosen actions (default ones if undefined), elements are the choices for wild elements
  applyCardActions(
    character: Character,
    index: number,
    bottom: boolean,
    selected: InteractiveAction[] | undefined = undefined,
    elements: string[] = []
  ): boolean {
    const abilityCard = this.abilityCard(character, index);
    if (!abilityCard || !this.canApplyCardActions(character)) {
      return false;
    }
    const chosen = selected || this.defaultCardActions(character, index, bottom);
    const isChosen = (interactiveAction: InteractiveAction) => chosen.some((other) => other.index === interactiveAction.index);
    const tags = [...character.tags];
    gameManager.actionsManager.applyInteractiveActions(
      character,
      [character],
      this.halfActions(abilityCard, bottom),
      this.actionPrefix(bottom),
      elements,
      chosen
    );
    // round tags of card actions would block other cards with the same indices
    character.tags = character.tags.filter((tag) => !tag.startsWith('roundAction-') || tags.includes(tag));

    this.cardSpecificActions(character, abilityCard, bottom)
      .filter(isChosen)
      .forEach((interactiveAction) => this.applyCardSpecificAction(character, index, abilityCard, bottom, interactiveAction));

    const xp = bottom ? abilityCard.bottomXp : abilityCard.xp;
    if (xp && isChosen({ action: new Action(ActionType.card), index: this.xpIndex(bottom) })) {
      gameManager.characterManager.changeExperience(character, xp);
    }
    return true;
  }

  // card summon matching the summons of the character, by card id if available
  cardSummonData(character: Character, abilityCard: AbilityCard, action: Action): SummonData | undefined {
    if (action.type !== ActionType.summon || action.value !== 'summonData' || !action.valueObject) {
      return undefined;
    }
    const name = (action.valueObject as SummonData).name;
    const candidates = character.availableSummons.filter((summonData) => summonData.name === name);
    return (
      candidates.find((summonData) => !!abilityCard.cardId && +summonData.cardId === abilityCard.cardId) ||
      candidates.find((summonData) => !summonData.level || summonData.level <= character.level) ||
      candidates[0]
    );
  }

  // shield and retaliate without other targets than self
  isSelfBonus(action: Action): boolean {
    return (
      (action.type === ActionType.shield || action.type === ActionType.retaliate) &&
      action.value !== '' &&
      !isNaN(+action.value) &&
      (!action.valueType || action.valueType === ActionValueType.fixed) &&
      (action.subActions || []).every(
        (subAction) =>
          subAction.type === ActionType.range ||
          subAction.type === ActionType.card ||
          (subAction.type === ActionType.specialTarget && subAction.value === ActionSpecialTarget.self)
      )
    );
  }

  // marks bonuses and summons of an active card
  bonusMarker(index: number): string {
    return 'ability-card:' + index;
  }

  hasBonusMarker(action: Action, index: number): boolean {
    return (action.subActions || []).some(
      (subAction) => subAction.hidden && subAction.type === ActionType.custom && subAction.value === this.bonusMarker(index)
    );
  }

  // bonuses and summons end with the card leaving the active area, call after it left
  removeCardBonuses(character: Character, index: number) {
    character.extraActions = character.extraActions.filter((action) => !this.hasBonusMarker(action, index));
    character.extraActionsPersistent = character.extraActionsPersistent.filter((action) => !this.hasBonusMarker(action, index));
    this.cardSummons(character, index)
      .filter((summon) => gameManager.entityManager.isAlive(summon))
      .forEach((summon) => gameManager.summonManager.removeSummon(character, summon));
  }

  // with interactive ability cards, summons are added by the played cards
  summonsByCards(character: Character): boolean {
    return settingsManager.settings.characterAbilityCards && settingsManager.settings.interactiveAbilities && !!character.abilityCards;
  }

  // summons added by a card, manually added summons are not bound to a card
  cardSummons(character: Character, index: number): Summon[] {
    return character.summons.filter((summon) => summon.tags.includes(this.bonusMarker(index)));
  }

  // the active card of a summon leaves the active area with its last summon
  summonKilled(character: Character, summon: Summon) {
    const cards = character.abilityCards;
    if (!cards) {
      return;
    }
    cards.active
      .filter((activeCard) => this.cardSummons(character, activeCard.index).includes(summon))
      .filter((activeCard) =>
        this.cardSummons(character, activeCard.index).every(
          (other) => other === summon || !gameManager.entityManager.isAlive(other) || !character.summons.includes(other)
        )
      )
      .forEach((activeCard) => gameManager.characterAbilityManager.removeActiveCard(character, activeCard.index));
  }

  // slot values of a half in order, e.g. ['slotStartXp:1', 'slot', 'slotEnd']
  cardSlots(abilityCard: AbilityCard, bottom: boolean): string[] {
    return this.collectSlots(abilityCard, bottom).map((slot) => slot.value);
  }

  // action indices of the slots like rendered on the card
  cardSlotIndices(abilityCard: AbilityCard, bottom: boolean): string[] {
    return this.collectSlots(abilityCard, bottom).map((slot) => slot.index);
  }

  // like marked item slots: the character on used slots, on the token slot for tracks with start slot
  slotMarkers(character: Character, index: number): string[] {
    const track = this.slotTrack(character, index);
    if (!track) {
      return [];
    }
    return track.slots.map((_, i) => ((track.start ? i === track.used : i < track.used) ? character.name : ''));
  }

  // clicked slot like item slots: marks up to the clicked slot or unmarks from it, moves the token of tracks with start slot
  slotTarget(character: Character, index: number, slot: number): number {
    const track = this.slotTrack(character, index);
    if (!track) {
      return -1;
    }
    return track.start ? slot : track.used <= slot ? slot + 1 : slot;
  }

  canSetSlots(character: Character, index: number, used: number): boolean {
    const track = this.slotTrack(character, index);
    return !!track && Number.isInteger(used) && used >= 0 && used <= track.max && used !== track.used;
  }

  // uses or reverts slots one by one, returns whether the card left the active area
  setSlots(character: Character, index: number, used: number): boolean {
    if (!this.canSetSlots(character, index, used)) {
      return false;
    }
    let track = this.slotTrack(character, index);
    while (track && track.used !== used) {
      if (track.used < used) {
        if (this.useSlot(character, index)) {
          return true;
        }
      } else {
        this.revertSlot(character, index);
      }
      track = this.slotTrack(character, index);
    }
    return false;
  }

  // tracks with a start slot (FH, GH2E) move a token, the others fill each slot
  slotTrack(character: Character, index: number): AbilityCardSlotTrack | undefined {
    const activeCard = this.activeCard(character, index);
    const abilityCard = this.abilityCard(character, index);
    if (!activeCard || !abilityCard) {
      return undefined;
    }
    const slots = this.cardSlots(abilityCard, activeCard.bottom);
    if (!slots.length) {
      return undefined;
    }
    const start = slots[0].startsWith('slotStart');
    return { slots, start, used: activeCard.slots || 0, max: start ? slots.length - 1 : slots.length };
  }

  canUseSlot(character: Character, index: number): boolean {
    const track = this.slotTrack(character, index);
    return !!track && track.used < track.max;
  }

  // gains the experience of the slot, the card leaves the active area after the last slot, returns whether it got removed
  useSlot(character: Character, index: number): boolean {
    const track = this.slotTrack(character, index);
    const activeCard = this.activeCard(character, index);
    if (!track || !activeCard || !this.canUseSlot(character, index)) {
      return false;
    }
    const xp = this.slotExperience(track, track.used);
    if (xp) {
      gameManager.characterManager.changeExperience(character, xp);
    }
    activeCard.slots = track.used + 1;
    if (activeCard.slots === track.max && this.slotsEnd(track)) {
      gameManager.characterAbilityManager.removeActiveCard(character, index);
      return true;
    }
    return false;
  }

  canRevertSlot(character: Character, index: number): boolean {
    const track = this.slotTrack(character, index);
    return !!track && track.used > 0;
  }

  revertSlot(character: Character, index: number): boolean {
    const track = this.slotTrack(character, index);
    const activeCard = this.activeCard(character, index);
    if (!track || !activeCard || !this.canRevertSlot(character, index)) {
      return false;
    }
    activeCard.slots = track.used - 1;
    const xp = this.slotExperience(track, activeCard.slots);
    if (xp) {
      gameManager.characterManager.changeExperience(character, -xp);
    }
    return true;
  }

  // experience for using slot number `used` (0-based), FH style on leaving a slot or reaching an end slot with experience
  slotExperience(track: AbilityCardSlotTrack, used: number): number {
    const xp = (slot: string | undefined) => (slot && slot.includes('Xp') ? EntityValueFunction(slot.split(':')[1] || 1) : 0);
    if (!track.start) {
      return xp(track.slots[used]);
    }
    const last = track.slots[track.slots.length - 1];
    return xp(track.slots[used]) + (used + 1 === track.max && last.startsWith('slotEnd') ? xp(last) : 0);
  }

  private collectSlots(abilityCard: AbilityCard, bottom: boolean): { value: string; index: string }[] {
    const slots: { value: string; index: string }[] = [];
    const collect = (actions: Action[], preIndex: string) =>
      actions.forEach((action, i) => {
        const index = this.childIndex(preIndex, '' + i);
        if (action.type === ActionType.card && ('' + action.value).startsWith('slot')) {
          slots.push({ value: '' + action.value, index });
        }
        collect(action.subActions || [], index);
      });
    collect(this.halfActions(abilityCard, bottom), this.actionPrefix(bottom));
    return slots;
  }

  // without an end slot, a token track keeps the card active
  private slotsEnd(track: AbilityCardSlotTrack): boolean {
    return !track.start || track.slots[track.slots.length - 1].startsWith('slotEnd');
  }

  private applyCardSpecificAction(
    character: Character,
    index: number,
    abilityCard: AbilityCard,
    bottom: boolean,
    interactiveAction: InteractiveAction
  ) {
    const action = interactiveAction.action;
    if (action.type === ActionType.summon) {
      const summonData = this.cardSummonData(character, abilityCard, action);
      for (let i = 0; summonData && i < (summonData.count || 1) && gameManager.summonManager.canAddSummon(character, summonData); i++) {
        const color = gameManager.summonManager.defaultSummonColor(character);
        const summon = gameManager.summonManager.addSummonFromData(
          character,
          summonData,
          gameManager.summonManager.freeSummonNumber(character, summonData, color),
          color
        );
        if (summon) {
          summon.tags.push(this.bonusMarker(index));
        }
      }
    } else if (this.isSelfBonus(action)) {
      const bonus = gameManager.actionsManager.copyAction(action);
      bonus.value = EntityValueFunction(action.value) + this.plusEnhancements(character, abilityCard, interactiveAction.index);
      bonus.subActions = bonus.subActions.filter((subAction) => subAction.type === ActionType.range);
      bonus.subActions.push(new Action(ActionType.custom, this.bonusMarker(index), ActionValueType.fixed, [], false, true));
      if (gameManager.characterAbilityManager.activeType(abilityCard, bottom) === 'persistent') {
        character.extraActionsPersistent.push(bonus);
      } else {
        character.extraActions.push(bonus);
      }
    }
  }

  private cardSpecificActions(character: Character, abilityCard: AbilityCard, bottom: boolean): InteractiveAction[] {
    const result: InteractiveAction[] = [];
    const activeType = gameManager.characterAbilityManager.activeType(abilityCard, bottom);
    const collect = (actions: Action[], preIndex: string) =>
      actions.forEach((action, i) => {
        const index = this.childIndex(preIndex, '' + i);
        if (action.type === ActionType.summon) {
          const summonData = this.cardSummonData(character, abilityCard, action);
          if (summonData && gameManager.summonManager.canAddSummon(character, summonData)) {
            result.push({ action, index });
          }
        } else if (activeType && this.isSelfBonus(action)) {
          result.push({ action, index });
        } else if (containerTypes.includes(action.type) || gameManager.actionsManager.identityMatches(character, action)) {
          collect(action.subActions || [], index);
        }
      });
    collect(this.halfActions(abilityCard, bottom), this.actionPrefix(bottom));
    return result;
  }

  private plusEnhancements(character: Character, abilityCard: AbilityCard, actionIndex: string): number {
    return (character.progress.enhancements || []).filter(
      (enhancement) =>
        enhancement.cardId === abilityCard.cardId && enhancement.actionIndex === actionIndex && enhancement.action === 'plus1'
    ).length;
  }

  private childIndex(preIndex: string, index: string): string {
    return (preIndex ? preIndex + '-' : '') + index;
  }

  private halfActions(abilityCard: AbilityCard, bottom: boolean): Action[] {
    return (bottom ? abilityCard.bottomActions : abilityCard.actions) || [];
  }

  private activeCard(character: Character, index: number): ActiveAbilityCard | undefined {
    return character.abilityCards ? character.abilityCards.active.find((activeCard) => activeCard.index === index) : undefined;
  }

  private cardIndex(character: Character, cardId: number | undefined): number {
    return cardId === undefined
      ? -1
      : gameManager.editionManager.deckData(character).abilities.findIndex((abilityCard) => abilityCard.cardId === cardId);
  }

  private abilityCard(character: Character, index: number): AbilityCard | undefined {
    return Number.isInteger(index) ? gameManager.editionManager.deckData(character).abilities[index] : undefined;
  }
}
