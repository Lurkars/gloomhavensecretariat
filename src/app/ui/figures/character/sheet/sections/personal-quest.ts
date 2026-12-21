import { Dialog } from '@angular/cdk/dialog';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, OnInit } from '@angular/core';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { PERSONAL_QUEST_SCENARIO_CONCLUDED } from 'src/app/game/businesslogic/PersonalQuestManager';
import { PersonalQuest } from 'src/app/game/model/data/PersonalQuest';
import { EntityValueFunction } from 'src/app/game/model/Entity';
import { PersonalQuestViewDialog } from 'src/app/ui/figures/character/sheet/personal-quest-card/personal-quest-view-dialog';
import { PersonalQuestDrawDialog } from 'src/app/ui/figures/character/sheet/personal-quest-draw-dialog';
import { CharacterRetirementDialog } from 'src/app/ui/figures/character/sheet/retirement-dialog';
import { CharacterSheetSection } from 'src/app/ui/figures/character/sheet/sections/section';
import { TrialDialogComponent } from 'src/app/ui/figures/trials/dialog/trial-dialog';
import { HelpButtonComponent } from 'src/app/ui/help/help-button';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { GhsRangePipe } from 'src/app/ui/helper/Pipes';
import { PointerInputDirective } from 'src/app/ui/helper/pointer-input';
import { ghsDialogClosingHelper } from 'src/app/ui/helper/Static';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';

@Component({
  imports: [
    HelpButtonComponent,
    NgClass,
    NgTemplateOutlet,
    GhsLabelDirective,
    GhsRangePipe,
    GhsTooltipDirective,
    PointerInputDirective,
    TrackUUIDPipe
  ],
  selector: 'ghs-character-sheet-personal-quest',
  templateUrl: 'personal-quest.html',
  styleUrls: ['../../../sheet.scss', './personal-quest.scss']
})
export class CharacterSheetPersonalQuestComponent extends CharacterSheetSection implements OnInit {
  private dialog = inject(Dialog);
  private ghsManager = inject(GhsManager);

  readonly fh = input<boolean>(false);

  EntityValueFunction = EntityValueFunction;
  personalQuest: PersonalQuest | undefined;
  retireEnabled: boolean = false;

  constructor() {
    super();
    this.ghsManager.uiChangeEffect(() => {
      if (gameManager.game.scenario) {
        this.retireEnabled = false;
      } else if (this.personalQuest) {
        this.refreshPersonalQuestRetireState();
      } else {
        this.retireEnabled = true;
      }
    });
  }

  ngOnInit(): void {
    if (this.character.progress.personalQuest) {
      this.personalQuest = gameManager.personalQuestManager.personalQuestByCard(
        gameManager.editionManager.currentEdition(),
        this.character.progress.personalQuest
      );
      if (!this.character.progress.personalQuestProgress) {
        this.character.progress.personalQuestProgress = [];
      }
    }

    if (!gameManager.game.scenario) {
      if (this.personalQuest) {
        this.refreshPersonalQuestRetireState(!gameManager.personalQuestManager.retirementDismissed(this.character));
      } else {
        this.retireEnabled = true;
      }
    }
  }

  setPersonalQuest(event: any) {
    if (this.character.progress.personalQuest !== event.target.value) {
      gameManager.stateManager.before('setPQ', this.characterName, event.target.value);
      gameManager.personalQuestManager.setPersonalQuest(this.character, event.target.value);
      this.personalQuest = gameManager.personalQuestManager.personalQuestByCard(
        gameManager.editionManager.currentEdition(),
        this.character.progress.personalQuest
      );
      if (this.personalQuest) {
        this.retireEnabled = this.personalQuest.requirements.every((_, i) => this.personalQuestRequirementFulfilled(i));
      }

      gameManager.stateManager.after();
    }
  }
  setPersonalQuestProgress(index: number, input: number | any) {
    let value: number = 0;
    if (typeof input === 'number') {
      value = input;
    } else {
      value = +input.target.value;
    }

    if (this.character.progress.personalQuestProgress[index] === value) {
      value--;
    }

    this.applyPersonalQuestProgress(index, value);
  }

  private applyPersonalQuestProgress(index: number, value: number) {
    if (!gameManager.personalQuestManager.canSetProgress(this.character, index, value)) {
      return;
    }
    gameManager.stateManager.before('setPQProgress', this.characterName, index + 1, value);
    gameManager.personalQuestManager.setProgress(this.character, index, value);
    gameManager.stateManager.after();

    if (!gameManager.game.scenario) {
      this.refreshPersonalQuestRetireState(true);
    }
  }

  refreshPersonalQuestRetireState(openDialog: boolean = false) {
    const retiredEnabled = this.retireEnabled;
    if (this.personalQuest) {
      this.retireEnabled = this.personalQuest.requirements.every((_, i) => this.personalQuestRequirementFulfilled(i));
    }

    if (
      openDialog &&
      !retiredEnabled &&
      this.retireEnabled &&
      settingsManager.settings.applyRetirement &&
      gameManager.game.party.campaignMode
    ) {
      this.retire(false, true);
    }
  }
  personalQuestAutotrackSupported(): boolean {
    return (
      !!this.personalQuest &&
      this.personalQuest.requirements.some((requirement, i) =>
        gameManager.personalQuestManager.personalQuestAutotrackSupported(this.personalQuest!, i)
      )
    );
  }
  personalQuestRequirementAutotracked(index: number): boolean {
    return (
      this.character.progress.personalQuestAutotrack &&
      !!this.personalQuest &&
      gameManager.personalQuestManager.personalQuestAutotrackSupported(this.personalQuest, index)
    );
  }
  togglePersonalQuestAutotrack() {
    const autotrack = !this.character.progress.personalQuestAutotrack;
    if (gameManager.personalQuestManager.canSetAutotrack(this.character, autotrack)) {
      gameManager.stateManager.before(autotrack ? 'setPQAutotrack' : 'unsetPQAutotrack', this.characterName);
      gameManager.personalQuestManager.setAutotrack(this.character, autotrack);
      gameManager.stateManager.after();
    }
  }
  drawPersonalQuest() {
    this.dialog
      .open(PersonalQuestDrawDialog, {
        panelClass: ['dialog'],
        data: this.character
      })
      .closed.subscribe({
        next: (cardId) => {
          if (typeof cardId === 'string' && cardId) {
            this.setPersonalQuest({ target: { value: cardId } });
          }
        }
      });
  }
  openPersonalQuestCard() {
    if (this.personalQuest) {
      this.dialog.open(PersonalQuestViewDialog, {
        panelClass: ['fullscreen-panel'],
        disableClose: true,
        data: this.personalQuest
      });
    }
  }
  getPersonalQuestCount(i: number): number {
    if (!this.personalQuest || i < 0 || i >= this.personalQuest.requirements.length) {
      return 0;
    }
    return gameManager.personalQuestManager.personalQuestRequirementCount(this.character, this.personalQuest, i);
  }
  isPersonalQuestCheckboxChecked(index: number, bit: number): boolean {
    return (this.character.progress.personalQuestProgress[index] & (1 << bit)) !== 0;
  }
  setPersonalQuestCheckboxProgress(index: number, bit: number) {
    this.setPersonalQuestProgress(index, this.character.progress.personalQuestProgress[index] ^ (1 << bit));
  }
  retire(force: boolean = false, dialogOnly: boolean = false) {
    if (force || this.retireEnabled) {
      if (settingsManager.settings.applyRetirement && gameManager.game.party.campaignMode) {
        this.dialog
          .open(CharacterRetirementDialog, {
            panelClass: ['dialog'],
            data: this.character
          })
          .closed.subscribe({
            next: (retired) => {
              const dialogRef = this.dialogRef();
              if (retired) {
                if (dialogRef) {
                  ghsDialogClosingHelper(dialogRef);
                }
              } else if (gameManager.personalQuestManager.canDismissRetirement(this.character)) {
                gameManager.stateManager.before('dismissRetirement', this.characterName);
                gameManager.personalQuestManager.dismissRetirement(this.character);
                gameManager.stateManager.after();
              }
            }
          });
      } else if (!dialogOnly) {
        const dialogRef = this.dialogRef();
        if (dialogRef) {
          ghsDialogClosingHelper(dialogRef);
        }
        gameManager.stateManager.before(this.character.progress.retired ? 'setRetired' : 'unsetRetired', this.characterName);
        gameManager.retirementManager.retireCharacter(this.character);
        gameManager.stateManager.after();
      }
    }
  }
  personalQuestRequirementUnlocked(index: number): boolean {
    return (
      this.personalQuest !== undefined &&
      this.personalQuest.requirements[index] !== undefined &&
      this.personalQuest.requirements[index].requires &&
      this.personalQuest.requirements[index].requires.every((requireIndex) => this.personalQuestRequirementFulfilled(requireIndex - 1))
    );
  }

  personalQuestRequirementFulfilled(index: number): boolean {
    return (
      !!this.personalQuest && gameManager.personalQuestManager.personalQuestRequirementFulfilled(this.character, this.personalQuest, index)
    );
  }

  isScenarioChain(index: number): boolean {
    return !!this.personalQuest && gameManager.personalQuestManager.isScenarioChainRequirement(this.personalQuest.requirements[index]);
  }

  isScenarioChainConcluded(index: number): boolean {
    return gameManager.personalQuestManager.personalQuestRequirementConcluded(this.character, index);
  }

  // checked box per completed chain scenario, plus one open box as long as the chain is not concluded
  scenarioChainBoxes(index: number): number {
    return this.getPersonalQuestCount(index) + (this.isScenarioChainConcluded(index) ? 0 : 1);
  }

  setScenarioChainCount(index: number, box: number) {
    const count = this.getPersonalQuestCount(index);
    const value = box + 1 === count ? box : box + 1;
    this.applyPersonalQuestProgress(index, value | (this.isScenarioChainConcluded(index) ? PERSONAL_QUEST_SCENARIO_CONCLUDED : 0));
  }

  toggleScenarioChainConcluded(index: number) {
    this.applyPersonalQuestProgress(index, (this.character.progress.personalQuestProgress[index] || 0) ^ PERSONAL_QUEST_SCENARIO_CONCLUDED);
  }
  openTrial() {
    if (this.character.progress.trial) {
      this.dialog.open(TrialDialogComponent, {
        panelClass: ['fullscreen-panel'],
        data: {
          edition: this.character.progress.trial.edition,
          trial: +this.character.progress.trial.name
        }
      });
    }
  }
  setTrial(event: any) {
    event.target.classList.add('error');
    let trial = +event.target.value;
    if (settingsManager.settings.fhSecondEdition) {
      trial = gameManager.trialsManager.cardIdSecondPrinting(trial);
    }
    if (!this.character.progress.trial || this.character.progress.trial.name !== '' + trial) {
      if (gameManager.trialsManager.trialCardExists(trial)) {
        event.target.classList.remove('error');
        event.target.classList.add('warning');
        if (gameManager.trialsManager.canSetTrial(this.character, trial)) {
          gameManager.stateManager.before('setTrial', this.characterName, event.target.value);
          gameManager.trialsManager.setTrial(this.character, trial);
          event.target.classList.remove('warning');
          gameManager.stateManager.after();
        } else if (this.character.progress.trial) {
          trial = settingsManager.settings.fhSecondEdition
            ? gameManager.trialsManager.cardIdSecondPrinting(+this.character.progress.trial.name)
            : +this.character.progress.trial.name;
          event.target.value = trial;
        }
      }
    }
  }
}
