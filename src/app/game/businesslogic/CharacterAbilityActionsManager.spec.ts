import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { ActiveAbilityCard } from 'src/app/game/model/CharacterAbilityCards';
import { AbilityCard } from 'src/app/game/model/data/AbilityCard';
import { Action, ActionSpecialTarget, ActionType, ActionValueType } from 'src/app/game/model/data/Action';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { Condition, ConditionName } from 'src/app/game/model/data/Condition';
import { DeckData } from 'src/app/game/model/data/DeckData';
import { Element, ElementModel, ElementState } from 'src/app/game/model/data/Element';
import { Enhancement } from 'src/app/game/model/data/Enhancement';
import { SummonData } from 'src/app/game/model/data/SummonData';
import { GameState } from 'src/app/game/model/Game';
import { SummonColor } from 'src/app/game/model/Summon';

function self(): Action {
  return new Action(ActionType.specialTarget, ActionSpecialTarget.self);
}

function card(value: string): Action {
  return new Action(ActionType.card, value);
}

function slots(...values: string[]): Action {
  return new Action(ActionType.concatenation, '', ActionValueType.fixed, values.map(card));
}

// 0: elements, experience and damage, 1: round shield / persistent retaliate, 2: persistent summon, 3: GH slots, 4: FH slots, 5: FH slots without end, 6: identities, 7: wild elements
function abilities(): AbilityCard[] {
  return [
    Object.assign(new AbilityCard(), {
      cardId: 1,
      actions: [
        new Action(ActionType.attack, 3, ActionValueType.fixed, [
          new Action(ActionType.element, Element.fire, ActionValueType.minus, [card('experience:1')])
        ]),
        new Action(ActionType.element, Element.ice),
        card('experience:2')
      ],
      bottomActions: [
        new Action(ActionType.sufferDamage, 2),
        new Action(ActionType.condition, ConditionName.strengthen, ActionValueType.fixed, [self()])
      ],
      bottomXp: 1
    }),
    Object.assign(new AbilityCard(), {
      cardId: 2,
      round: true,
      actions: [
        new Action(ActionType.shield, 1),
        new Action(ActionType.shield, 2, ActionValueType.fixed, [new Action(ActionType.specialTarget, ActionSpecialTarget.allies)])
      ],
      bottomPersistent: true,
      bottomActions: [new Action(ActionType.retaliate, 2, ActionValueType.fixed, [new Action(ActionType.range, 3)]), slots('slot', 'slot')]
    }),
    Object.assign(new AbilityCard(), {
      cardId: 3,
      persistent: true,
      actions: [
        new Action(ActionType.summon, 'summonData', ActionValueType.fixed, [], true),
        new Action(ActionType.summon, 'summonData', ActionValueType.fixed, [], true)
      ]
    }),
    Object.assign(new AbilityCard(), { cardId: 4, persistent: true, actions: [slots('slot', 'slotXp:1', 'slot')] }),
    Object.assign(new AbilityCard(), {
      cardId: 5,
      persistent: true,
      lost: true,
      actions: [slots('slotStartXp:1', 'slot', 'slotXpFh:1', 'slotEndXp:2')]
    }),
    Object.assign(new AbilityCard(), { cardId: 6, persistent: true, actions: [slots('slotStart', 'slotXpFh:1', 'slot')] }),
    Object.assign(new AbilityCard(), {
      cardId: 7,
      actions: [new Action(ActionType.identity, 0, ActionValueType.fixed, [card('experience:1')])],
      bottomActions: [
        new Action(ActionType.concatenation, '', ActionValueType.fixed, [
          new Action(ActionType.heal, 2, ActionValueType.fixed, [self()]),
          new Action(ActionType.identity, 1, ActionValueType.fixed, [new Action(ActionType.condition, ConditionName.regenerate)])
        ])
      ]
    }),
    Object.assign(new AbilityCard(), {
      cardId: 8,
      actions: [
        new Action(ActionType.element, Element.wild, ActionValueType.minus),
        new Action(ActionType.element, Element.wild, ActionValueType.minus)
      ],
      bottomActions: [new Action(ActionType.element, Element.air + ':' + Element.wild)]
    }),
    Object.assign(new AbilityCard(), { cardId: 9, persistent: true, actions: [slots('slotStart')] })
  ];
}

describe('CharacterAbilityActionsManager', () => {
  const manager = gameManager.characterAbilityActionsManager;
  let character: Character;
  let deck: AbilityCard[];

  beforeEach(() => {
    deck = abilities();
    deck[2].actions[0].valueObject = Object.assign(new SummonData(), { name: 'wolf', count: 2 });
    deck[2].actions[1].valueObject = Object.assign(new SummonData(), { name: 'bear' });
    vi.spyOn(gameManager.editionManager, 'deckData').mockReturnValue(Object.assign(new DeckData(), { abilities: deck }));
    character = new Character(
      Object.assign(new CharacterData(), { name: 'test-char', edition: 'gh', stats: [new CharacterStat(1, 10)] }),
      1
    );
    character.health = 8;
    character.active = true;
    gameManager.characterAbilityManager.enableAbilityCards(character, true);
    gameManager.game.figures = [character];
    gameManager.game.state = GameState.next;
    gameManager.game.elementBoard = [
      Object.assign(new ElementModel(Element.fire), { state: ElementState.strong }),
      new ElementModel(Element.ice)
    ];
  });

  afterEach(() => vi.restoreAllMocks());

  const indices = (interactiveActions: { index: string }[]) => interactiveActions.map((interactiveAction) => interactiveAction.index);

  it('applies only on the own turn', () => {
    expect(manager.canApplyCardActions(character)).toBe(true);
    character.active = false;
    expect(manager.canApplyCardActions(character)).toBe(false);
    expect(manager.applyCardActions(character, 0, false)).toBe(false);
    character.active = true;
    gameManager.game.state = GameState.draw;
    expect(manager.canApplyCardActions(character)).toBe(false);
  });

  it('collects the card actions, all applicable by default', () => {
    expect(indices(manager.cardActions(character, 0, false))).toEqual(['0-0', '0-0-0', '1', '2']);
    expect(indices(manager.defaultCardActions(character, 0, false))).toEqual(['0-0', '0-0-0', '1', '2']);
    expect(indices(manager.cardActions(character, 0, true))).toEqual(['bottom-0', 'bottom-1', 'bottom-xp']);
    expect(manager.isCardAction(character, 1, '0-0-0')).toBe(true);
    expect(manager.isCardAction(character, 1, 'bottom-1')).toBe(true);
    expect(manager.isCardAction(character, 1, '0')).toBe(false);
    expect(manager.isCardAction(character, 99, '1')).toBe(false);
  });

  it('applies elements, experience and self effects', () => {
    expect(manager.applyCardActions(character, 0, false)).toBe(true);
    expect(gameManager.game.elementBoard.map((element) => element.state)).toEqual([ElementState.consumed, ElementState.new]);
    expect(character.experience).toBe(3);
    expect(character.tags).toEqual([]);

    expect(manager.applyCardActions(character, 0, true)).toBe(true);
    expect(character.health).toBe(6);
    expect(gameManager.conditionManager.hasCondition(character, new Condition(ConditionName.strengthen))).toBe(true);
    expect(character.experience).toBe(4);
  });

  it('applies chosen actions only, also consumed elements with their sub actions', () => {
    const chosen = manager.cardActions(character, 0, false).filter((interactiveAction) => interactiveAction.index !== '1');
    expect(manager.applyCardActions(character, 0, false, chosen)).toBe(true);
    expect(gameManager.game.elementBoard.map((element) => element.state)).toEqual([ElementState.consumed, ElementState.inert]);
    expect(character.experience).toBe(3);
  });

  it('adds self bonuses of round and persistent halves until the card leaves the active area', () => {
    expect(indices(manager.cardActions(character, 1, false))).toEqual(['0']);
    character.progress.enhancements = [new Enhancement(2, 'bottom-0', 0, 'plus1')];
    const cards = character.abilityCards!;
    cards.active = [new ActiveAbilityCard(1, true)];
    expect(manager.applyCardActions(character, 1, true)).toBe(true);
    expect(character.extraActionsPersistent.length).toBe(1);
    const retaliate = character.extraActionsPersistent[0];
    expect(retaliate.type).toBe(ActionType.retaliate);
    expect(retaliate.value).toBe(3);
    expect(retaliate.subActions[0]).toEqual(new Action(ActionType.range, 3));
    expect(manager.hasBonusMarker(retaliate, 1)).toBe(true);
    expect(gameManager.actionsManager.calcActionHints(character, character)[0].value).toBe(3);

    expect(manager.applyCardActions(character, 1, false)).toBe(true);
    expect(character.extraActions.map((action) => [action.type, action.value])).toEqual([[ActionType.shield, 1]]);

    expect(gameManager.characterAbilityManager.removeActiveCard(character, 1)).toBe('discard');
    expect(character.extraActionsPersistent).toEqual([]);
    expect(character.extraActions).toEqual([]);
  });

  it('summons the matching summons of the character', () => {
    character.availableSummons = [
      Object.assign(new SummonData(), { name: 'wolf', cardId: '099', count: 2 }),
      Object.assign(new SummonData(), { name: 'wolf', cardId: '003', count: 2 })
    ];
    expect(manager.cardSummonData(character, deck[2], deck[2].actions[0])!.cardId).toBe('003');
    expect(manager.cardSummonData(character, deck[2], deck[2].actions[1])).toBeUndefined();
    expect(indices(manager.cardActions(character, 2, false))).toEqual(['0']);

    expect(manager.applyCardActions(character, 2, false)).toBe(true);
    expect(character.summons.map((summon) => [summon.name, summon.cardId, summon.number, summon.color])).toEqual([
      ['wolf', '003', 1, SummonColor.blue],
      ['wolf', '003', 2, SummonColor.blue]
    ]);
    expect(manager.cardActions(character, 2, false)).toEqual([]);
  });

  it('fills slots with experience and removes the card after the last one', () => {
    const cards = character.abilityCards!;
    expect(manager.slotTrack(character, 3)).toBeUndefined();
    cards.active = [new ActiveAbilityCard(3, false)];
    expect(manager.slotTrack(character, 3)).toEqual({ slots: ['slot', 'slotXp:1', 'slot'], start: false, used: 0, max: 3 });
    expect(manager.canRevertSlot(character, 3)).toBe(false);
    expect(manager.useSlot(character, 3)).toBe(false);
    expect(manager.useSlot(character, 3)).toBe(false);
    expect(character.experience).toBe(1);
    expect(manager.revertSlot(character, 3)).toBe(true);
    expect(character.experience).toBe(0);
    expect(manager.useSlot(character, 3)).toBe(false);
    expect(manager.useSlot(character, 3)).toBe(true);
    expect(cards.active).toEqual([]);
    expect(cards.discard).toEqual([3]);
    expect(character.experience).toBe(1);
  });

  it('moves the token of start tracks with experience on leaving a slot, the card leaves with the token leaving the last slot', () => {
    const cards = character.abilityCards!;
    cards.active = [new ActiveAbilityCard(4, false), new ActiveAbilityCard(5, false)];
    expect(manager.slotTrack(character, 4)!.max).toBe(4);
    expect(manager.useSlot(character, 4)).toBe(false);
    expect(character.experience).toBe(1);
    expect(manager.useSlot(character, 4)).toBe(false);
    expect(character.experience).toBe(1);
    expect(manager.useSlot(character, 4)).toBe(false);
    expect(character.experience).toBe(2);
    expect(manager.slotMarkers(character, 4)).toEqual(['', '', '', 'test-char']);
    expect(manager.useSlot(character, 4)).toBe(true);
    expect(character.experience).toBe(4);
    expect(cards.lost).toEqual([4]);

    expect(manager.useSlot(character, 5)).toBe(false);
    expect(manager.useSlot(character, 5)).toBe(false);
    expect(character.experience).toBe(5);
    expect(manager.useSlot(character, 5)).toBe(true);
    expect(cards.active).toEqual([]);
    expect(cards.discard).toEqual([5]);
  });

  it('removes single slot cards when the token leaves the slot', () => {
    const cards = character.abilityCards!;
    cards.active = [new ActiveAbilityCard(8, false)];
    expect(manager.slotMarkers(character, 8)).toEqual(['test-char']);
    expect(manager.slotTarget(character, 8, 0)).toBe(1);
    expect(manager.setSlots(character, 8, 1)).toBe(true);
    expect(cards.active).toEqual([]);
    expect(cards.discard).toEqual([8]);
  });

  it('sets slots like item slots, the token advances when clicked and moves to other slots', () => {
    const cards = character.abilityCards!;
    cards.active = [new ActiveAbilityCard(3, false), new ActiveAbilityCard(4, false)];
    expect(manager.cardSlotIndices(deck[3], false)).toEqual(['0-0', '0-1', '0-2']);
    expect(manager.slotMarkers(character, 3)).toEqual(['', '', '']);
    expect(manager.slotTarget(character, 3, 1)).toBe(2);
    expect(manager.setSlots(character, 3, 2)).toBe(false);
    expect(manager.slotMarkers(character, 3)).toEqual(['test-char', 'test-char', '']);
    expect(character.experience).toBe(1);
    expect(manager.slotTarget(character, 3, 0)).toBe(0);
    expect(manager.canSetSlots(character, 3, 2)).toBe(false);
    expect(manager.setSlots(character, 3, 0)).toBe(false);
    expect(character.experience).toBe(0);

    expect(manager.slotMarkers(character, 4)).toEqual(['test-char', '', '', '']);
    expect(manager.slotTarget(character, 4, 0)).toBe(1);
    expect(manager.slotTarget(character, 4, 3)).toBe(3);
    expect(manager.setSlots(character, 4, 3)).toBe(false);
    expect(manager.slotMarkers(character, 4)).toEqual(['', '', '', 'test-char']);
    expect(character.experience).toBe(2);
    expect(manager.slotTarget(character, 4, 1)).toBe(1);
    expect(manager.setSlots(character, 4, 1)).toBe(false);
    expect(manager.slotMarkers(character, 4)).toEqual(['', 'test-char', '', '']);
    expect(character.experience).toBe(1);
    expect(manager.setSlots(character, 4, 3)).toBe(false);
    expect(manager.slotTarget(character, 4, 3)).toBe(4);
    expect(manager.setSlots(character, 4, 4)).toBe(true);
    expect(character.experience).toBe(4);
    expect(cards.lost).toEqual([4]);
  });

  it('links summons and their active card', () => {
    character.availableSummons = [Object.assign(new SummonData(), { name: 'wolf', cardId: '003', count: 2, health: 3 })];
    const cards = character.abilityCards!;
    cards.active = [new ActiveAbilityCard(2, false)];
    expect(manager.applyCardActions(character, 2, false)).toBe(true);
    const [first, second] = character.summons;
    expect(manager.cardSummons(character, 2)).toEqual([first, second]);
    gameManager.entityManager.killEntity(first, character);
    expect(cards.active.length).toBe(1);
    gameManager.entityManager.changeHealth(second, character, -second.health);
    expect(second.dead).toBe(true);
    expect(cards.active).toEqual([]);
    expect(cards.discard).toEqual([2]);
    expect(character.summons).toEqual([first, second]);

    character.summons = [];
    cards.discard = [];
    cards.active = [new ActiveAbilityCard(2, false)];
    expect(manager.applyCardActions(character, 2, false)).toBe(true);
    expect(character.summons.length).toBe(2);
    gameManager.characterAbilityManager.moveCard(character, 2, 'lost');
    expect(character.summons).toEqual([]);
    expect([cards.discard, cards.lost, cards.active]).toEqual([[], [2], []]);

    cards.lost = [];
    cards.active = [new ActiveAbilityCard(2, false)];
    manager.applyCardActions(character, 2, false);
    expect(gameManager.characterAbilityManager.removeActiveCard(character, 2)).toBe('discard');
    expect(character.summons).toEqual([]);
    expect([cards.discard, cards.lost, cards.active]).toEqual([[2], [], []]);

    cards.discard = [0, 1];
    cards.active = [new ActiveAbilityCard(2, false)];
    manager.applyCardActions(character, 2, false);
    expect(gameManager.characterAbilityManager.longRest(character, 2, true)).toBe(true);
    expect(character.summons).toEqual([]);
    expect(cards.lost).toEqual([2]);

    cards.active = [new ActiveAbilityCard(2, false)];
    manager.applyCardActions(character, 2, false);
    gameManager.characterAbilityManager.resetAbilityCards(character);
    expect(character.summons).toEqual([]);
  });

  it('does not bind manually added summons to a card', () => {
    const summonData = Object.assign(new SummonData(), { name: 'wolf', cardId: '003', count: 2, health: 3 });
    character.availableSummons = [summonData];
    const cards = character.abilityCards!;
    cards.active = [new ActiveAbilityCard(2, false)];
    const manual = gameManager.summonManager.addSummonFromData(character, summonData, 1, SummonColor.blue)!;
    expect(manager.cardSummons(character, 2)).toEqual([]);
    gameManager.entityManager.killEntity(manual, character);
    expect(cards.active.length).toBe(1);

    const alive = gameManager.summonManager.addSummonFromData(character, summonData, 2, SummonColor.blue)!;
    gameManager.characterAbilityManager.moveCard(character, 2, 'discard');
    expect(character.summons).toContain(alive);
  });

  it('adds summons by cards only with interactive ability cards', () => {
    const { characterAbilityCards, interactiveAbilities } = settingsManager.settings;
    onTestFinished(() => {
      Object.assign(settingsManager.settings, { characterAbilityCards, interactiveAbilities });
    });
    settingsManager.settings.characterAbilityCards = true;
    settingsManager.settings.interactiveAbilities = true;
    expect(manager.summonsByCards(character)).toBe(true);
    settingsManager.settings.interactiveAbilities = false;
    expect(manager.summonsByCards(character)).toBe(false);
    settingsManager.settings.interactiveAbilities = true;
    settingsManager.settings.characterAbilityCards = false;
    expect(manager.summonsByCards(character)).toBe(false);
    settingsManager.settings.characterAbilityCards = true;
    character.abilityCards = undefined;
    expect(manager.summonsByCards(character)).toBe(false);
  });

  it('chooses each wild element of a half in order', () => {
    gameManager.game.elementBoard = [Element.fire, Element.ice, Element.air, Element.earth].map((element) =>
      Object.assign(new ElementModel(element), {
        state: element === Element.fire || element === Element.ice ? ElementState.strong : ElementState.inert
      })
    );
    const selected = manager.cardActions(character, 7, false);
    const choice = (elements: string[]) => manager.nextWildChoice(character, 7, false, selected, elements);
    expect(choice([])).toEqual({ action: selected[0], options: [Element.fire, Element.ice] });
    expect(choice([Element.ice])).toEqual({ action: selected[1], options: [Element.fire] });
    expect(choice([Element.ice, Element.fire])).toBeUndefined();
    expect(manager.nextWildChoice(character, 7, false, [selected[1]], [])).toEqual({
      action: selected[1],
      options: [Element.fire, Element.ice]
    });

    manager.applyCardActions(character, 7, false, selected, [Element.ice, Element.fire]);
    expect(gameManager.game.elementBoard.map((element) => element.state)).toEqual([
      ElementState.consumed,
      ElementState.consumed,
      ElementState.inert,
      ElementState.inert
    ]);

    const bottom = manager.cardActions(character, 7, true);
    expect(manager.nextWildChoice(character, 7, true, bottom, [])!.options).toEqual([Element.fire, Element.ice, Element.earth]);
    manager.applyCardActions(character, 7, true, bottom, [Element.earth]);
    expect(gameManager.game.elementBoard.map((element) => element.state)).toEqual([
      ElementState.consumed,
      ElementState.consumed,
      ElementState.new,
      ElementState.new
    ]);
  });

  it('only uses actions of the current identity, also conditions of the heal', () => {
    character.health = 10;
    expect(indices(manager.cardActions(character, 6, false))).toEqual(['0-0']);
    expect(manager.cardActions(character, 6, true)).toEqual([]);
    character.identity = 1;
    expect(manager.cardActions(character, 6, false)).toEqual([]);
    expect(indices(manager.cardActions(character, 6, true))).toEqual(['bottom-0-0']);
    expect(manager.applyCardActions(character, 6, true)).toBe(true);
    expect(gameManager.conditionManager.hasCondition(character, new Condition(ConditionName.regenerate))).toBe(true);
  });
});
