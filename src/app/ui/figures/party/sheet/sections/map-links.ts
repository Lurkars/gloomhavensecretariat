import { Component, input } from '@angular/core';
import { PartySheetSection } from 'src/app/ui/figures/party/sheet/section';
import { HelpButtonComponent } from 'src/app/ui/help/help-button';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';

@Component({
  imports: [GhsTooltipDirective, HelpButtonComponent],
  selector: 'ghs-party-sheet-map-links',
  templateUrl: 'map-links.html',
  styleUrls: ['./map-links.scss']
})
export class PartySheetMapLinksComponent extends PartySheetSection {
  readonly helpTopic = input<string>('partySheet');
  worldMap: boolean = false;

  override update(): void {
    this.worldMap = this.hasWorldMap();
  }
}
