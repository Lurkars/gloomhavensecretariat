import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { Character } from 'src/app/game/model/Character';
import { CharacterSheetComponent } from 'src/app/ui/figures/character/sheet/character-sheet';
import { HelpButtonComponent } from 'src/app/ui/help/help-button';
import { PointerInputDirective } from 'src/app/ui/helper/pointer-input';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';

@Component({
  imports: [NgClass, GhsTooltipDirective, PointerInputDirective, CharacterSheetComponent, HelpButtonComponent],
  selector: 'ghs-character-sheet-dialog',
  templateUrl: 'character-sheet-dialog.html',
  styleUrls: ['./character-sheet-dialog.scss']
})
export class CharacterSheetDialog {
  dialogRef = inject(DialogRef);

  settingsManager: SettingsManager = settingsManager;

  data: { character: Character; viewOnly: boolean; forceEdit: boolean } = inject(DIALOG_DATA);
}
