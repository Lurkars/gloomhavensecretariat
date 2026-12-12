import { Dialog } from '@angular/cdk/dialog';
import { Component, inject } from '@angular/core';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { gameManager } from 'src/app/game/businesslogic/Managers';
import { escapeHtml } from 'src/app/game/util/text';
import { PartySheetDialogComponent } from 'src/app/ui/figures/party/party-sheet-dialog';
import { GhsLabelDirective } from 'src/app/ui/helper/label';

@Component({
  imports: [GhsLabelDirective],
  selector: 'ghs-party-sheet',
  templateUrl: 'party-sheet.html',
  styleUrls: ['./party-sheet.scss']
})
export class PartySheetComponent {
  private dialog = inject(Dialog);

  gameManager: GameManager = gameManager;

  partyName(): string {
    return gameManager.game.party.name ? escapeHtml(gameManager.game.party.name) : 'party.sheet';
  }

  open(): void {
    this.dialog.open(PartySheetDialogComponent, {
      panelClass: ['dialog-invert']
    });
  }
}
