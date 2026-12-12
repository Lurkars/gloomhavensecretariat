import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { AbilityCardPlay } from 'src/app/game/model/CharacterAbilityCards';
import { AbilityCard } from 'src/app/game/model/data/AbilityCard';
import { Action, ActionType, ActionValueType } from 'src/app/game/model/data/Action';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { CharacterStat } from 'src/app/game/model/data/CharacterStat';
import { DeckData } from 'src/app/game/model/data/DeckData';
import { Element, ElementModel, ElementState } from 'src/app/game/model/data/Element';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { GameState } from 'src/app/game/model/Game';
import { Scenario } from 'src/app/game/model/Scenario';
import { AbilityCardsPlayComponent } from 'src/app/ui/figures/character/abilities/ability-cards-play';

// like Arcane Bolt: consumed element with experience inside a concatenation
function consumeXp(element: Element): Action {
  return new Action(ActionType.element, element, ActionValueType.minus, [
    new Action(ActionType.concatenation, ',', ActionValueType.fixed, [
      new Action(ActionType.attack, 1, ActionValueType.add),
      new Action(ActionType.card, 'experience:1')
    ])
  ]);
}

function abilities(): AbilityCard[] {
  return [
    Object.assign(new AbilityCard(1, undefined, 70), {
      actions: [new Action(ActionType.attack, 3, ActionValueType.fixed, [consumeXp(Element.wild)])],
      bottomActions: [new Action(ActionType.attack, 4, ActionValueType.fixed, [consumeXp(Element.fire)])],
      bottomLost: true,
      bottomXp: 1
    }),
    Object.assign(new AbilityCard(2, undefined, 20), {
      actions: [new Action(ActionType.attack, 2, ActionValueType.fixed, [consumeXp(Element.wild)])],
      bottomActions: [new Action(ActionType.move, 3)]
    })
  ];
}

describe('AbilityCardsPlayComponent', () => {
  let character: Character;
  let component: AbilityCardsPlayComponent;
  let fixture: ComponentFixture<AbilityCardsPlayComponent>;

  beforeEach(() => {
    vi.spyOn(gameManager.editionManager, 'deckData').mockReturnValue(Object.assign(new DeckData(), { abilities: abilities() }));
    character = new Character(
      Object.assign(new CharacterData(), { name: 'test-char', edition: 'gh', stats: [new CharacterStat(1, 10)] }),
      1
    );
    gameManager.characterAbilityManager.enableAbilityCards(character, true);
    character.abilityCards!.hand = [];
    character.abilityCards!.selected = [0, 1];
    character.active = true;
    gameManager.game.figures = [character];
    gameManager.game.scenario = new Scenario(new ScenarioData());
    gameManager.game.state = GameState.next;
    gameManager.game.elementBoard = [
      Object.assign(new ElementModel(Element.fire), { state: ElementState.strong }),
      new ElementModel(Element.ice)
    ];
    settingsManager.settings.interactiveAbilities = true;

    TestBed.configureTestingModule({
      imports: [AbilityCardsPlayComponent],
      providers: [
        { provide: DialogRef, useValue: { close: vi.fn() } },
        { provide: Dialog, useValue: {} }
      ]
    });
    fixture = TestBed.createComponent(AbilityCardsPlayComponent);
    fixture.componentRef.setInput('character', character);
    component = fixture.componentInstance;
    component.ngOnInit();
  });

  afterEach(() => {
    gameManager.game.scenario = undefined;
    vi.restoreAllMocks();
  });

  it('plays one card after another, the second one with the other half', () => {
    expect(component.playing).toBe(true);
    expect(component.interactive).toBe(true);

    component.clickHalf(1, true);
    expect(component.plays).toEqual([{ index: 1, half: 'bottom' }]);
    component.clickHalf(0, false);
    expect(component.plays).toEqual([{ index: 0, half: 'top' }]);
    component.clickHalf(0, false);
    expect(component.plays).toEqual([{ index: 0, half: 'defaultTop' }]);
    component.clickHalf(0, false);
    expect(component.plays).toEqual([]);

    component.clickHalf(0, true);
    component.applyPlays();
    expect(character.abilityCards!.selected).toEqual([1]);
    expect(character.abilityCards!.lost).toEqual([0]);
    expect(component.canSelectHalf(1, true)).toBe(false);
    expect(component.canSelectHalf(1, false)).toBe(true);
    expect(TestBed.inject(DialogRef).close).not.toHaveBeenCalled();
    expect(component.plays).toEqual([{ index: 1, half: 'top' }]);
    expect(component.playArgs).toEqual(['2', '%character.abilities.cards.half.top%']);

    component.applyPlays();
    expect(character.abilityCards!.selected).toEqual([]);
    expect(TestBed.inject(DialogRef).close).toHaveBeenCalled();
  });

  it('chooses the remaining card when opened after the first card', () => {
    expect(component.plays).toEqual([]);
    gameManager.characterAbilityManager.playCards(character, [new AbilityCardPlay(0, 'defaultTop')]);
    component.ngOnInit();
    expect(component.plays).toEqual([{ index: 1, half: 'bottom' }]);
  });

  it('gains the experience of consumed wild elements', () => {
    component.clickHalf(0, false);
    expect(component.cardSelection(0, false).map((interactiveAction) => interactiveAction.index)).toEqual(['0-0', '0-0-0-1']);
    component.applyPlays();
    expect(component.wildOptions).toEqual([Element.fire]);
    component.chooseWildElement(Element.fire);
    expect(gameManager.game.elementBoard.map((element) => element.state)).toEqual([ElementState.consumed, ElementState.inert]);
    expect(character.experience).toBe(1);
  });

  it('consumes the element with the first card only', () => {
    component.clickHalf(0, true);
    expect(component.cardSelection(0, true).map((interactiveAction) => interactiveAction.index)).toEqual([
      'bottom-0-0',
      'bottom-0-0-0-1',
      'bottom-xp'
    ]);
    component.applyPlays();
    expect(gameManager.game.elementBoard[0].state).toBe(ElementState.consumed);
    expect(character.experience).toBe(2);

    expect(component.plays).toEqual([{ index: 1, half: 'top' }]);
    expect(component.cardSelection(1, false)).toEqual([]);
    component.applyPlays();
    expect(component.wildAction).toBeUndefined();
    expect(character.abilityCards!.selected).toEqual([]);
    expect(character.experience).toBe(2);
  });
});
