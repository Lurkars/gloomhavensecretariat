import { NgClass } from '@angular/common';
import { Component, forwardRef, inject, input, model, OnChanges, OnInit, output } from '@angular/core';
import { InteractiveAction } from 'src/app/game/businesslogic/ActionsManager';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { Character } from 'src/app/game/model/Character';
import { AbilityCard } from 'src/app/game/model/data/AbilityCard';
import { Action, ActionType, ActionValueType } from 'src/app/game/model/data/Action';
import { Monster } from 'src/app/game/model/Monster';
import { ABILITY_CARD_SLOTS, AbilityCardSlots } from 'src/app/ui/figures/ability-card/ability-card-slots';
import { ActionsComponent } from 'src/app/ui/figures/actions/actions';
import { InteractiveActionsComponent } from 'src/app/ui/figures/actions/interactive/interactive-actions';
import { CardRevealDirective } from 'src/app/ui/helper/CardReveal';
import { applyPlaceholder, GhsLabelDirective } from 'src/app/ui/helper/label';
import { PointerInputDirective } from 'src/app/ui/helper/pointer-input';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';

@Component({
  imports: [
    NgClass,
    GhsLabelDirective,
    CardRevealDirective,
    ActionsComponent,
    InteractiveActionsComponent,
    PointerInputDirective,
    GhsTooltipDirective
  ],
  selector: 'ghs-ability-card',
  templateUrl: './ability-card.html',
  styleUrls: ['./ability-card.scss'],
  providers: [{ provide: ABILITY_CARD_SLOTS, useExisting: forwardRef(() => AbilityCardComponent) }]
})
export class AbilityCardComponent implements OnInit, OnChanges, AbilityCardSlots {
  private ghsManager = inject(GhsManager);

  readonly inputAbilityCard = input<AbilityCard>(undefined, { alias: 'abilityCard' });
  get abilityCard(): AbilityCard | undefined {
    return this.inputAbilityCard();
  }

  readonly inputAbilityCards = input<AbilityCard[]>([], { alias: 'abilityCards' });
  get abilityCards(): AbilityCard[] {
    return this.inputAbilityCards();
  }

  readonly inputMonster = input<Monster>(undefined, { alias: 'monster' });
  get monster(): Monster | undefined {
    return this.inputMonster();
  }

  readonly inputCharacter = input<Character>(undefined, { alias: 'character' });
  get character(): Character | undefined {
    return this.inputCharacter();
  }

  readonly flipped = input<boolean>(false);
  readonly reveal = input<boolean>(false);
  readonly relative = input<boolean>(false);
  readonly interactiveAbilities = input<boolean>(false);
  readonly statsCalculation = input<boolean>(true);
  readonly activeActions = input<'top' | 'bottom' | false>(false);
  readonly inactiveActions = input<'top' | 'bottom' | false>(false);
  readonly selectableActions = input<boolean>(false);
  readonly topActions = input<Action[]>();
  readonly bottomActions = input<Action[]>();
  readonly revealedChanged = output<boolean>();
  // marked slots like items, undefined without slots
  readonly slotsMarked = input<string[] | undefined>(undefined);
  readonly slotsBottom = input<boolean>(false);
  readonly slotsInteractive = input<boolean>(false);
  readonly clickedSlot = output<number>();
  slotIndices: string[] = [];

  gameManager: GameManager = gameManager;
  settingsManager: SettingsManager = settingsManager;
  ActionValueType = ActionValueType;

  deckLabel: string = '';
  abilityIndex: number = -1;
  abilityLabel: string = '';
  identityColor: string | undefined;
  identityIcon: string = '';
  identityInitiatives: { identity: number; initiative: number; icon: string; color: string }[] = [];
  shieldStats: boolean = false;
  fh: boolean = false;
  xpInteractive: boolean = false;
  bottomXpInteractive: boolean = false;

  interactiveActions = model<InteractiveAction[]>([]);
  interactiveBottomActions = model<InteractiveAction[]>([]);

  constructor() {
    this.ghsManager.uiChangeEffect(() => this.update());
  }

  ngOnInit() {
    this.update();
  }

  ngOnChanges(): void {
    this.update();
  }

  update() {
    if (this.monster) {
      const deck =
        this.monster.statEffect && this.monster.statEffect.deck && !this.monster.statEffect.deck.startsWith(this.monster.name)
          ? this.monster.statEffect.deck
          : this.monster.deck
            ? this.monster.deck
            : this.monster.name;
      this.deckLabel = 'data.deck.' + deck;
      if (deck === labelManager.getLabel(this.deckLabel)) {
        this.deckLabel = 'data.monster.' + deck;
      }
    } else if (this.character) {
      const deck = this.character.deck ? this.character.deck : this.character.name;
      this.deckLabel = 'data.deck.' + deck;
      if (deck === labelManager.getLabel(this.deckLabel)) {
        this.deckLabel = 'data.character.' + this.character.edition + '.' + deck;
      }
    }
    this.abilityIndex = -1;
    this.abilityLabel = '';
    this.identityColor = undefined;
    this.identityIcon = '';
    this.identityInitiatives = [];
    if (this.abilityCard) {
      this.abilityIndex = this.getAbilityIndex(this.abilityCard);
      this.abilityLabel = this.getAbilityLabel(this.abilityCard);
      const identityInitiative = this.abilityCard.identityInitiative;
      if (this.character && identityInitiative) {
        const characterName = this.character.name;
        this.identityInitiatives = identityInitiative.map((initiative, identity) => ({
          identity: identity,
          initiative: initiative,
          icon: gameManager.characterManager.characterIdentityIcon(characterName, identity),
          color: gameManager.characterManager.characterIdentityColor(characterName, identity)
        }));
      }
      if (this.character && this.abilityCard.identity !== undefined && this.character.identities.length > this.abilityCard.identity) {
        this.identityIcon = gameManager.characterManager.characterIdentityIcon(this.character.name, this.abilityCard.identity);
        const identityColor = this.character.identityColors[this.abilityCard.identity];
        if (identityColor && identityColor !== this.character.color) {
          this.identityColor = identityColor;
        }
      }
    }
    this.slotIndices =
      this.abilityCard && this.character && this.slotsMarked()
        ? gameManager.characterAbilityActionsManager.cardSlotIndices(this.abilityCard, this.slotsBottom())
        : [];
    this.fh = (this.character && gameManager.editionManager.isEditionRelevant(this.character.edition, 'fh')) || false;
    this.xpInteractive = this.updateXpInteractive(false);
    this.bottomXpInteractive = this.updateXpInteractive(true);
    this.shieldStats = settingsManager.settings.calculateShieldStats;
  }

  getAbilityIndex(abilityCard: AbilityCard): number {
    if (this.abilityCards && this.abilityCards.length > 0) {
      return this.abilityCards.indexOf(abilityCard);
    } else if (this.monster) {
      return gameManager.editionManager.abilityCards(this.monster).indexOf(abilityCard);
    }
    return -1;
  }

  getAbilityLabel(abilityCard: AbilityCard): string {
    let label = abilityCard.name || '';

    if (label) {
      label = 'data.ability.' + label;
    } else {
      label = this.deckLabel;
    }

    return applyPlaceholder(labelManager.getLabel(label));
  }

  onChange(revealed: boolean) {
    if (this.abilityCard) {
      this.abilityCard.revealed = revealed;
    }
    this.revealedChanged.emit(revealed);
  }

  cardSlot(actionIndex: string): number {
    return this.slotIndices.indexOf(actionIndex);
  }

  cardSlotMarker(slot: number): string {
    return (this.slotsMarked() || [])[slot] || '';
  }

  cardSlotsInteractive(): boolean {
    return this.slotsInteractive();
  }

  clickCardSlot(slot: number) {
    this.clickedSlot.emit(slot);
  }

  cardXpInteractive(bottom: boolean): boolean {
    return bottom ? this.bottomXpInteractive : this.xpInteractive;
  }

  private updateXpInteractive(bottom: boolean): boolean {
    return (
      !!this.character &&
      !!this.abilityCard &&
      this.interactiveHalf(bottom) &&
      gameManager.characterAbilityActionsManager.isCardAction(
        this.character,
        this.abilityCard.cardId,
        gameManager.characterAbilityActionsManager.xpIndex(bottom)
      )
    );
  }

  cardXpHighlighted(bottom: boolean): boolean {
    const index = gameManager.characterAbilityActionsManager.xpIndex(bottom);
    return (bottom ? this.interactiveBottomActions() : this.interactiveActions()).some(
      (interactiveAction) => interactiveAction.index === index
    );
  }

  toggleCardXp(bottom: boolean, event: PointerEvent) {
    if (!this.abilityCard || !this.cardXpInteractive(bottom)) {
      return;
    }
    const xp = bottom ? this.abilityCard.bottomXp : this.abilityCard.xp;
    const index = gameManager.characterAbilityActionsManager.xpIndex(bottom);
    const interactiveActions = bottom ? this.interactiveBottomActions : this.interactiveActions;
    interactiveActions.set(
      this.cardXpHighlighted(bottom)
        ? interactiveActions().filter((interactiveAction) => interactiveAction.index !== index)
        : [...interactiveActions(), { action: new Action(ActionType.card, 'experience:' + xp), index }]
    );
    event.preventDefault();
    event.stopPropagation();
  }

  // character cards are only interactive for the played half
  interactiveHalf(bottom: boolean): boolean {
    return this.interactiveAbilities() && (!this.character || this.inactiveActions() !== (bottom ? 'bottom' : 'top'));
  }
}
