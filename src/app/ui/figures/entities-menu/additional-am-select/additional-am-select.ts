import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { NgClass } from '@angular/common';
import { Component, HostListener, inject } from '@angular/core';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { gameManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { AttackModifierType } from 'src/app/game/model/data/AttackModifier';
import { escapeHtml } from 'src/app/game/util/text';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { ghsDialogClosingHelper, ghsDialogConfirmKey } from 'src/app/ui/helper/Static';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';

@Component({
  imports: [NgClass, GhsLabelDirective, TrackUUIDPipe],
  selector: 'ghs-additional-am-select-dialog',
  templateUrl: './additional-am-select.html',
  styleUrls: ['./additional-am-select.scss']
})
export class AdditionalAMSelectDialogComponent {
  dialogRef = inject(DialogRef);
  private dialog = inject(Dialog);

  gameManager: GameManager = gameManager;
  escapeHtml = escapeHtml;
  selected: number = 0;
  characters: Character[];
  type: AttackModifierType;

  data: { characters: Character[]; type: AttackModifierType } = inject(DIALOG_DATA);

  constructor() {
    this.characters = this.data.characters;
    this.type = this.data.type;
  }

  toggleSelect(index: number) {
    if (this.selected === index) {
      this.selected = -1;
    } else {
      this.selected = index;
    }
  }

  close(result: number | undefined = undefined) {
    ghsDialogClosingHelper(this.dialogRef, result);
  }

  @HostListener('document:keydown', ['$event'])
  keydown(event: KeyboardEvent) {
    if (ghsDialogConfirmKey(event, this.dialog, this.dialogRef)) {
      if (this.selected !== -1) {
        this.close(this.selected);
      }
      event.preventDefault();
      event.stopPropagation();
    }
  }
}
