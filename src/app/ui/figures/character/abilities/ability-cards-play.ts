import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, OnInit } from '@angular/core';
import { InteractiveAction } from 'src/app/game/businesslogic/ActionsManager';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { AbilityCardHalf, AbilityCardPile, AbilityCardPlay, CharacterAbilityCards } from 'src/app/game/model/CharacterAbilityCards';
import { AbilityCard } from 'src/app/game/model/data/AbilityCard';
import { Action, ActionType, ActionValueType } from 'src/app/game/model/data/Action';
import { Element } from 'src/app/game/model/data/Element';
import { GameState } from 'src/app/game/model/Game';
import { AbilityCardComponent } from 'src/app/ui/figures/ability-card/ability-card';
import { AbilityCardDialogComponent } from 'src/app/ui/figures/ability-card/ability-card-dialog';
import { ElementChoiceComponent } from 'src/app/ui/figures/actions/interactive/element-choice';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { GhsRangePipe } from 'src/app/ui/helper/Pipes';
import { PointerInputDirective } from 'src/app/ui/helper/pointer-input';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';

type MoveTarget = { pile: AbilityCardPile; bottom: boolean; label: string; icon: string };
type MoveTargets = { left: MoveTarget[]; center: MoveTarget[]; right: MoveTarget[] };

const noSelection: InteractiveAction[] = [];

@Component({
  imports: [
    NgClass,
    NgTemplateOutlet,
    GhsLabelDirective,
    GhsTooltipDirective,
    PointerInputDirective,
    GhsRangePipe,
    AbilityCardComponent,
    ElementChoiceComponent
  ],
  selector: 'ghs-ability-cards-play',
  templateUrl: 'ability-cards-play.html',
  styleUrls: ['./ability-cards-dialog.scss', './ability-cards-play.scss']
})
export class AbilityCardsPlayComponent implements OnInit {
  private dialog = inject(Dialog);
  private dialogRef = inject(DialogRef);
  private ghsManager = inject(GhsManager);

  readonly character = input.required<Character>();

  abilityCards: AbilityCard[] = [];
  cards: CharacterAbilityCards | undefined;
  chooseHand: boolean = false;
  handSelection: number[] = [];
  handCandidates: number[] = [];
  handSize: number = 0;
  draw: boolean = false;
  handEditable: boolean = false;
  canShortRest: boolean = false;
  canRerollShortRest: boolean = false;
  longRestPending: boolean = false;
  mustRest: boolean = false;
  canDeclareLongRest: boolean = false;
  longResting: boolean = false;
  longRestCard: number | undefined;
  shortRestLost: number | undefined;
  selecting: boolean = false;
  selection: number[] = [];
  selectionDirty: boolean = false;
  selectedView: number[] = [];
  handView: number[] = [];
  emptySlots: number = 0;
  playing: boolean = false;
  plays: AbilityCardPlay[] = [];
  playArgs: string[] = [];
  defaultTopActions: Action[] = [new Action(ActionType.attack, 2)];
  defaultBottomActions: Action[] = [new Action(ActionType.move, 2)];
  moveTargets: Record<number, MoveTargets> = {};
  // card actions applied with the played halves on the own turn
  interactive: boolean = false;
  cardSelections: Record<string, InteractiveAction[]> = {};
  wildKey: string | undefined;
  wildIndex: number | undefined;
  wildBottom: boolean = false;
  wildAction: InteractiveAction | undefined;
  wildOptions: Element[] = [];
  wildElements: Record<string, string[]> = {};
  slotMarkers: Record<number, string[]> = {};
  ActionValueType = ActionValueType;
  prompt: string = '';
  promptArgs: (string | number)[] = [];

  constructor() {
    this.ghsManager.uiChangeEffect(() => this.update());
  }

  ngOnInit(): void {
    const character = this.character();
    this.chooseHand =
      !character.abilityCards ||
      (gameManager.characterAbilityManager.handEditable(character) && !gameManager.characterAbilityManager.handComplete(character));
    this.handSelection = gameManager.characterAbilityManager.defaultHand(character);
    this.update();
    this.choosePlay();
  }

  update() {
    const character = this.character();
    const characterAbilityManager = gameManager.characterAbilityManager;
    this.abilityCards = gameManager.editionManager.deckData(character).abilities;
    this.cards = character.abilityCards;
    this.handSize = characterAbilityManager.handSize(character);
    this.draw = gameManager.game.state === GameState.draw;
    this.handEditable = characterAbilityManager.handEditable(character);
    // without scenario only the hand can be chosen
    const scenario = !!gameManager.game.scenario;
    this.chooseHand = (this.chooseHand || !scenario) && (!this.cards || this.handEditable);
    const available = characterAbilityManager.availableAbilityCards(character);
    this.handCandidates = [...available, ...this.handSelection.filter((index) => !available.includes(index))];
    this.canShortRest = scenario && characterAbilityManager.canShortRest(character);
    this.canRerollShortRest = scenario && characterAbilityManager.canRerollShortRest(character);
    this.canDeclareLongRest = scenario && characterAbilityManager.canDeclareLongRest(character);
    this.longResting = this.longResting && this.canDeclareLongRest;
    // choosing the card to lose, either declaring a long rest now or on the turn of an already declared one
    this.longRestPending =
      scenario &&
      !this.chooseHand &&
      !!this.cards &&
      (this.longResting || (character.longRest && this.cards.discard.length >= 2 && !this.cards.selected.length));
    if (!this.longRestPending || (this.longRestCard !== undefined && !characterAbilityManager.canLongRest(character, this.longRestCard))) {
      this.longRestCard = undefined;
    }
    // not enough cards to play two, resting is required
    this.mustRest =
      scenario &&
      !this.chooseHand &&
      !this.longRestPending &&
      !!this.cards &&
      this.draw &&
      !character.longRest &&
      !character.exhausted &&
      this.cards.hand.length + this.cards.selected.length < 2;
    this.selecting =
      scenario &&
      !this.chooseHand &&
      !this.mustRest &&
      !this.longRestPending &&
      !!this.cards &&
      this.draw &&
      !character.longRest &&
      !character.exhausted &&
      !character.absent;
    if (this.cards && (!this.selecting || !this.selectionDirty)) {
      this.selection = this.selecting ? characterAbilityManager.defaultSelection(character) : [...this.cards.selected];
      this.selectionDirty = false;
    }
    this.playing = scenario && !this.chooseHand && !!this.cards && !this.draw && this.cards.selected.length > 0 && !character.longRest;
    this.plays = this.playing && this.cards ? this.plays.filter((play) => this.cards!.selected.includes(play.index)) : [];
    this.interactive =
      this.playing &&
      settingsManager.settings.interactiveAbilities &&
      gameManager.characterAbilityActionsManager.canApplyCardActions(character);
    this.updateCardSelections();
    this.updateSlotMarkers();
    this.updateMoveTargets();
    this.updateSelection();
  }

  // direct moves to the other piles, active only for persistent or round halves
  updateMoveTargets() {
    const character = this.character();
    const cards = this.cards;
    this.moveTargets = {};
    if (!cards || this.chooseHand) {
      return;
    }
    const characterAbilityManager = gameManager.characterAbilityManager;
    const canMove = (index: number) => (target: MoveTarget) =>
      characterAbilityManager.canMoveCard(character, index, target.pile, target.bottom);
    [...cards.hand, ...cards.selected, ...this.activeIndices(), ...cards.discard, ...cards.lost].forEach((index) => {
      const abilityCard = this.abilityCards[index];
      const center: MoveTarget[] = [{ pile: 'hand', bottom: false, label: 'hand', icon: 'recover' }];
      if (abilityCard) {
        [false, true].forEach((bottom) => {
          const activeType = characterAbilityManager.activeType(abilityCard, bottom);
          if (activeType) {
            center.push({ pile: 'active', bottom, label: bottom ? 'activeBottom' : 'activeTop', icon: activeType });
          }
        });
      }
      this.moveTargets[index] = {
        left: [{ pile: 'discard', bottom: false, label: 'discard', icon: 'discard' } as MoveTarget].filter(canMove(index)),
        center: center.filter(canMove(index)),
        right: [{ pile: 'lost', bottom: false, label: 'lost', icon: 'lost' } as MoveTarget].filter(canMove(index))
      };
    });
  }

  selectionKey(index: number, bottom: boolean): string {
    return index + '-' + (bottom ? 'bottom' : 'top');
  }

  isInteractivePlay(play: AbilityCardPlay): boolean {
    return this.interactive && (play.half === 'top' || play.half === 'bottom');
  }

  interactivePlay(index: number): boolean {
    return this.plays.some((play) => play.index === index && this.isInteractivePlay(play));
  }

  // keeps the chosen actions of unchanged plays, defaults for new ones
  updateCardSelections() {
    const selections: Record<string, InteractiveAction[]> = {};
    this.plays
      .filter((play) => this.isInteractivePlay(play))
      .forEach((play) => {
        const bottom = play.half === 'bottom';
        const key = this.selectionKey(play.index, bottom);
        selections[key] =
          this.cardSelections[key] || gameManager.characterAbilityActionsManager.defaultCardActions(this.character(), play.index, bottom);
      });
    this.cardSelections = selections;
    const play = this.plays[0];
    this.playArgs = play ? [this.cardLabel(play.index), '%character.abilities.cards.half.' + play.half + '%'] : [];
    Object.keys(this.wildElements)
      .filter((key) => !selections[key])
      .forEach((key) => delete this.wildElements[key]);
    this.wildAction = undefined;
    this.wildKey = undefined;
    this.wildIndex = undefined;
  }

  cardSelection(index: number, bottom: boolean): InteractiveAction[] {
    return this.cardSelections[this.selectionKey(index, bottom)] || noSelection;
  }

  setCardSelection(index: number, bottom: boolean, selection: InteractiveAction[]) {
    const key = this.selectionKey(index, bottom);
    if (this.cardSelections[key]) {
      this.cardSelections[key] = selection;
      delete this.wildElements[key];
      this.wildAction = undefined;
      this.wildKey = undefined;
      this.wildIndex = undefined;
    }
  }

  // next wild element to choose of the played halves
  updateWildChoice(): boolean {
    this.wildKey = undefined;
    this.wildIndex = undefined;
    this.wildAction = undefined;
    this.wildOptions = [];
    for (const play of this.plays.filter((play) => this.isInteractivePlay(play))) {
      const bottom = play.half === 'bottom';
      const key = this.selectionKey(play.index, bottom);
      const choice = gameManager.characterAbilityActionsManager.nextWildChoice(
        this.character(),
        play.index,
        bottom,
        this.cardSelections[key] || [],
        this.wildElements[key] || []
      );
      if (choice) {
        this.wildKey = key;
        this.wildIndex = play.index;
        this.wildBottom = bottom;
        this.wildAction = choice.action;
        this.wildOptions = choice.options;
        return true;
      }
    }
    return false;
  }

  chooseWildElement(element: Element) {
    if (this.wildKey) {
      this.wildElements[this.wildKey] = [...(this.wildElements[this.wildKey] || []), element];
    }
    this.applyPlays();
  }

  // active cards with slots, marked like item slots
  updateSlotMarkers() {
    this.slotMarkers = {};
    if (this.cards) {
      this.cards.active.forEach((activeCard) => {
        if (gameManager.characterAbilityActionsManager.slotTrack(this.character(), activeCard.index)) {
          this.slotMarkers[activeCard.index] = gameManager.characterAbilityActionsManager.slotMarkers(this.character(), activeCard.index);
        }
      });
    }
  }

  clickSlot(index: number, slot: number) {
    const characterAbilityActionsManager = gameManager.characterAbilityActionsManager;
    const track = characterAbilityActionsManager.slotTrack(this.character(), index);
    const used = characterAbilityActionsManager.slotTarget(this.character(), index, slot);
    if (!track || !characterAbilityActionsManager.canSetSlots(this.character(), index, used)) {
      return;
    }
    gameManager.stateManager.before(
      used > track.used ? 'character.useCardSlot' : 'character.revertCardSlot',
      this.characterName(),
      this.cardName(index)
    );
    characterAbilityActionsManager.setSlots(this.character(), index, used);
    gameManager.stateManager.after();
  }

  moveCard(index: number, target: MoveTarget) {
    if (!gameManager.characterAbilityManager.canMoveCard(this.character(), index, target.pile, target.bottom)) {
      return;
    }
    gameManager.stateManager.before(
      'character.moveCard',
      this.characterName(),
      this.cardName(index),
      '%character.abilities.cards.move.' + target.label + '%'
    );
    gameManager.characterAbilityManager.moveCard(this.character(), index, target.pile, target.bottom);
    gameManager.stateManager.after();
  }

  updateSelection() {
    const cards = this.cards;
    this.selectedView = cards ? (this.selecting ? this.selection : cards.selected) : [];
    this.handView = cards
      ? this.selecting
        ? [...cards.hand, ...cards.selected].filter((index) => !this.selection.includes(index))
        : cards.hand
      : [];
    this.emptySlots = this.selecting ? Math.max(0, 2 - this.selection.length) : 0;
    this.updatePrompt();
  }

  updatePrompt() {
    const character = this.character();
    this.prompt = '';
    this.promptArgs = [];
    if (this.chooseHand) {
      this.prompt = this.handSelection.length < this.handSize ? 'chooseHand' : 'handComplete';
      this.promptArgs = [this.handSelection.length, this.handSize];
    } else if (!this.cards || character.exhausted) {
      return;
    } else if (this.longRestPending) {
      this.prompt = 'longRest';
    } else if (this.draw && character.longRest) {
      this.prompt = 'longRestDeclared';
    } else if (this.mustRest) {
      this.prompt = 'mustRest';
    } else if (this.selecting && this.emptySlots) {
      this.prompt = this.canDeclareLongRest ? 'selectCardsOrRest' : 'selectCards';
      this.promptArgs = [this.selection.length];
    } else if (this.selecting) {
      this.prompt = 'cardsSelected';
      this.promptArgs = [gameManager.characterAbilityManager.cardInitiative(character, this.selection[0])];
    } else if (this.cards.selected.length) {
      this.prompt = this.interactive ? 'playCardsInteractive' : 'playCards';
    }
  }

  characterName(): string {
    return gameManager.characterManager.characterName(this.character(), true, true);
  }

  cardName(index: number): string {
    const abilityCard = this.abilityCards[index];
    return abilityCard ? abilityCard.name || '' + (abilityCard.cardId || '') : '';
  }

  cardLabel(index: number): string {
    const abilityCard = this.abilityCards[index];
    return abilityCard && abilityCard.name ? '%data.ability.' + abilityCard.name + '%' : this.cardName(index);
  }

  changeHand() {
    this.handSelection = gameManager.characterAbilityManager.defaultHand(this.character());
    this.chooseHand = true;
    this.update();
  }

  canToggleSelection(index: number): boolean {
    return (
      this.handSelection.includes(index) || gameManager.characterAbilityManager.canSetHand(this.character(), [...this.handSelection, index])
    );
  }

  toggleSelection(index: number) {
    if (this.handSelection.includes(index)) {
      this.handSelection = this.handSelection.filter((value) => value !== index);
    } else if (this.canToggleSelection(index)) {
      this.handSelection = [...this.handSelection, index];
    }
    this.updatePrompt();
  }

  canApplyHand(): boolean {
    return this.handSelection.length > 0 && gameManager.characterAbilityManager.canSetHand(this.character(), this.handSelection);
  }

  applyHand() {
    if (!this.canApplyHand()) {
      return;
    }
    const cards = this.cards;
    const unchanged =
      !!cards && cards.hand.length === this.handSelection.length && this.handSelection.every((index) => cards.hand.includes(index));
    if (!unchanged) {
      gameManager.stateManager.before('character.setHand', this.characterName(), this.handSelection.length);
      gameManager.characterAbilityManager.setHand(this.character(), this.handSelection);
      gameManager.stateManager.after();
    }
    this.chooseHand = false;
    this.update();
    // continue with choosing the cards for the round
    if (!this.selecting) {
      this.close();
    }
  }

  canApplySelection(): boolean {
    return (
      this.selecting &&
      !!this.cards &&
      this.selection.join() !== this.cards.selected.join() &&
      gameManager.characterAbilityManager.canSelectCards(this.character(), this.selection)
    );
  }

  applySelection() {
    if (!this.canApplySelection()) {
      return;
    }
    gameManager.stateManager.before(
      'character.selectCards',
      this.characterName(),
      this.selection.map((index) => this.cardName(index)).join(', ')
    );
    gameManager.characterAbilityManager.selectCards(this.character(), this.selection);
    gameManager.stateManager.after();
    this.close();
  }

  startLongRest() {
    this.longResting = true;
    this.shortRestLost = undefined;
    this.update();
  }

  cancelLongRest() {
    if (this.longResting) {
      this.longResting = false;
      this.update();
    } else {
      this.close();
    }
  }

  activeIndices(): number[] {
    return this.cards ? this.cards.active.map((activeCard) => activeCard.index) : [];
  }

  chooseLongRestCard(index: number) {
    this.longRestCard = this.longRestCard === index ? undefined : index;
  }

  canApplyLongRest(): boolean {
    return this.longRestCard !== undefined && gameManager.characterAbilityManager.canLongRest(this.character(), this.longRestCard);
  }

  applyLongRest() {
    if (!this.canApplyLongRest() || this.longRestCard === undefined) {
      return;
    }
    gameManager.stateManager.before('character.longRestCard', this.characterName(), this.cardName(this.longRestCard));
    gameManager.characterAbilityManager.longRest(this.character(), this.longRestCard);
    gameManager.stateManager.after();
    this.longResting = false;
    this.close();
  }

  disable() {
    gameManager.stateManager.before('character.abilityCardsDisable', this.characterName());
    gameManager.characterAbilityManager.enableAbilityCards(this.character(), false);
    gameManager.stateManager.after();
    this.changeHand();
  }

  close() {
    this.dialogRef.close();
  }

  clickHand(index: number) {
    if (this.selecting && this.selection.length < 2) {
      this.selection = [...this.selection, index];
      this.selectionDirty = true;
      this.updateSelection();
    } else {
      this.openDialog(index);
    }
  }

  clickSelected(index: number, event: any = undefined) {
    const container = this.playing && event && event.target && event.target.closest && event.target.closest('.ability-actions-container');
    if (container) {
      this.clickHalf(index, !!container.querySelector('.ability-bottom-actions'));
    } else if (this.selecting) {
      this.selection = this.selection.filter((value) => value !== index);
      this.selectionDirty = true;
      this.updateSelection();
    } else {
      this.openDialog(index);
    }
  }

  switchSelection() {
    this.selection = [...this.selection].reverse();
    this.selectionDirty = true;
    this.updateSelection();
  }

  private sideHalf(bottom: boolean, isDefault: boolean): AbilityCardHalf {
    return bottom ? (isDefault ? 'defaultBottom' : 'bottom') : isDefault ? 'defaultTop' : 'top';
  }

  playedHalf(index: number, bottom: boolean): AbilityCardHalf | undefined {
    const play = this.plays.find((value) => value.index === index);
    return play && (play.half === 'bottom' || play.half === 'defaultBottom') === bottom ? play.half : undefined;
  }

  inactiveHalf(index: number): 'top' | 'bottom' | false {
    return !this.canSelectHalf(index, false) ? 'top' : !this.canSelectHalf(index, true) ? 'bottom' : false;
  }

  activeHalf(index: number): 'top' | 'bottom' | false {
    const play = this.plays.find((value) => value.index === index);
    return play ? (play.half === 'bottom' || play.half === 'defaultBottom' ? 'bottom' : 'top') : false;
  }

  // the other half of a card with a played half is disabled
  canSelectHalf(index: number, bottom: boolean): boolean {
    const active = this.activeHalf(index);
    return (
      (!active || active === (bottom ? 'bottom' : 'top')) &&
      gameManager.characterAbilityManager.canPlayCards(this.character(), [new AbilityCardPlay(index, this.sideHalf(bottom, false))])
    );
  }

  // cycles half, default action of the half and nothing, cards are played one after another
  clickHalf(index: number, bottom: boolean) {
    if (!this.cards || !this.canSelectHalf(index, bottom)) {
      return;
    }
    const half = this.playedHalf(index, bottom);
    this.plays = half === 'defaultTop' || half === 'defaultBottom' ? [] : [new AbilityCardPlay(index, this.sideHalf(bottom, !!half))];
    this.updateCardSelections();
  }

  // the remaining card is chosen with its only possible half
  choosePlay() {
    const remaining = this.playing && gameManager.characterAbilityManager.remainingPlay(this.character());
    this.plays = remaining ? [remaining] : [];
    this.updateCardSelections();
  }

  // double click on the disabled half switches sides
  doubleClickSelected(index: number, event: any = undefined) {
    const container = this.playing && event && event.target && event.target.closest && event.target.closest('.ability-actions-container');
    if (container && container.classList.contains('inactive') && this.plays.some((play) => play.index === index)) {
      this.switchSides();
    } else {
      this.openDialog(index);
    }
  }

  // swaps top and bottom of all chosen halves, default actions are reset
  switchSides() {
    const plays = this.plays.map((play) => {
      const bottom = play.half === 'bottom' || play.half === 'defaultBottom';
      return new AbilityCardPlay(play.index, this.sideHalf(!bottom, false));
    });
    if (gameManager.characterAbilityManager.canPlayCards(this.character(), plays)) {
      this.plays = plays;
      this.updateCardSelections();
    }
  }

  canApplyPlays(): boolean {
    return this.playing && gameManager.characterAbilityManager.canPlayCards(this.character(), this.plays);
  }

  applyPlays() {
    if (!this.canApplyPlays() || (this.interactive && this.updateWildChoice())) {
      return;
    }
    const character = this.character();
    const interactivePlays = this.plays.filter((play) => this.isInteractivePlay(play));
    gameManager.stateManager.before(
      'character.playCards',
      this.characterName(),
      this.plays.map((play) => this.cardName(play.index) + ' (%character.abilities.cards.half.' + play.half + '%)').join(', ')
    );
    gameManager.characterAbilityManager.playCards(character, this.plays);
    interactivePlays.forEach((play) => {
      const bottom = play.half === 'bottom';
      const key = this.selectionKey(play.index, bottom);
      gameManager.characterAbilityActionsManager.applyCardActions(
        character,
        play.index,
        bottom,
        this.cardSelections[key] || [],
        this.wildElements[key] || []
      );
    });
    gameManager.stateManager.after();
    this.cardSelections = {};
    this.wildElements = {};
    this.wildAction = undefined;
    this.wildKey = undefined;
    this.wildIndex = undefined;
    if (this.cards && !this.cards.selected.length) {
      this.close();
    } else {
      this.choosePlay();
    }
  }

  shortRest() {
    if (!this.canShortRest) {
      return;
    }
    gameManager.stateManager.before('character.shortRest', this.characterName());
    this.shortRestLost = gameManager.characterAbilityManager.shortRest(this.character());
    gameManager.stateManager.after();
  }

  continueShortRest() {
    this.shortRestLost = undefined;
    if (this.character().exhausted) {
      this.close();
    }
  }

  rerollShortRest() {
    if (!this.canRerollShortRest) {
      return;
    }
    gameManager.stateManager.before('character.rerollShortRest', this.characterName());
    this.shortRestLost = gameManager.characterAbilityManager.rerollShortRest(this.character());
    gameManager.stateManager.after();
  }

  openDialog(index: number) {
    const abilityCard = this.abilityCards[index];
    if (abilityCard) {
      this.dialog.open(AbilityCardDialogComponent, {
        panelClass: ['fullscreen-panel'],
        disableClose: true,
        data: { abilityCard: abilityCard, character: this.character() }
      });
    }
  }
}
