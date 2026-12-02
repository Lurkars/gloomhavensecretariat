import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { gameManager } from 'src/app/game/businesslogic/Managers';
import { ScenarioData } from 'src/app/game/model/data/ScenarioData';
import { PartySheetSection } from 'src/app/ui/figures/party/sheet/section';
import { CampaignScenarioData, campaignScenarioData, maxScenario } from 'src/app/ui/figures/party/sheet/sections/campaign-scenarios';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';

@Component({
  imports: [NgClass, GhsLabelDirective, GhsTooltipDirective, TrackUUIDPipe],
  selector: 'ghs-party-campaign-conclusions',
  templateUrl: 'campaign-conclusions.html',
  styleUrls: ['../../../sheet.scss', './campaign-conclusions.scss']
})
export class PartyCampaignConclusionsComponent extends PartySheetSection {
  data: CampaignScenarioData = new CampaignScenarioData();
  manualConclusions: boolean = false;
  maxScenario = maxScenario;

  get scenarioEditions(): string[] {
    return this.data.scenarioEditions;
  }

  get conclusions(): Record<string, ScenarioData[]> {
    return this.data.conclusions;
  }

  override update(): void {
    this.data = campaignScenarioData(this.party, this.edition());
    this.manualConclusions =
      (this.edition() &&
        gameManager.editionManager.sectionData(this.edition()).find((sectionData) => sectionData.conclusion && !sectionData.parent) !==
          undefined) ||
      false;
  }

  selectFinishConclusion(indexElement: HTMLInputElement, force: boolean = false) {
    const index: string = indexElement.value;
    indexElement.classList.add('error');
    const conclusion = gameManager.editionManager
      .sectionData(this.edition() || gameManager.editionManager.currentEdition())
      .find((sectionData) => sectionData.index === index);
    if (conclusion) {
      indexElement.classList.remove('error');
      if (
        force ||
        !this.party.conclusions.find(
          (value) => value.edition === conclusion.edition && value.group === conclusion.group && value.index === conclusion.index
        )
      ) {
        indexElement.value = '';
        this.finishConclusion(index, force);
      } else {
        indexElement.classList.add('warning');
      }
    }
  }
}
