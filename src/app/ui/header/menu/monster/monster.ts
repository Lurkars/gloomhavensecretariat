import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { sameIdentifier } from 'src/app/game/model/data/Identifier';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { Monster } from 'src/app/game/model/Monster';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { ghsHasSpoilers, ghsIsSpoiled, ghsNotSpoiled, ghsTextSearch } from 'src/app/ui/helper/Static';
import { TabClickDirective } from 'src/app/ui/helper/tabclick';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';

@Component({
  imports: [NgClass, FormsModule, GhsLabelDirective, TabClickDirective, TrackUUIDPipe],
  selector: 'ghs-monster-menu',
  templateUrl: 'monster.html',
  styleUrls: ['../menu.scss', 'monster.scss']
})
export class MonsterMenuComponent {
  gameManager: GameManager = gameManager;
  settingsManager: SettingsManager = settingsManager;

  hasSpoilers = ghsHasSpoilers;
  isSpoiled = ghsIsSpoiled;
  notSpoiled = ghsNotSpoiled;

  filter: string = '';
  allEditions: boolean = false;

  hasMonster(monsterData: MonsterData) {
    return gameManager.game.figures.some((figure) => {
      return figure instanceof Monster && sameIdentifier(monsterData, figure);
    });
  }

  editions(): string[] {
    return this.allEditions ? gameManager.editionManager.editions(true, true) : gameManager.editionManager.relevantEditions();
  }

  hasBossMonster(): boolean {
    return this.editions().some((edition) => gameManager.editionManager.monstersData(edition).some((monsterData) => monsterData.boss));
  }

  hasHiddenMonster(): boolean {
    return this.editions().some((edition) => gameManager.editionManager.monstersData(edition).some((monsterData) => monsterData.hidden));
  }

  monsterData(edition: string | undefined = undefined, filter: string = ''): MonsterData[] {
    return gameManager.editionManager
      .monstersData(edition)
      .filter(
        (monsterData) =>
          (!edition || gameManager.editionManager.isEditionRelevant(monsterData.edition, edition)) &&
          gameManager.matchesEditionRules(monsterData) &&
          (!monsterData.boss || monsterData.boss === settingsManager.settings.showBossMonster) &&
          (!monsterData.hidden || monsterData.hidden === settingsManager.settings.showHiddenMonster) &&
          (!filter ||
            ghsTextSearch(monsterData.name, filter) ||
            ghsTextSearch(labelManager.getLabel('data.monster.' + monsterData.name), filter))
      )
      .sort((a, b) => {
        const aName = labelManager.getLabel('data.monster.' + a.name).toLowerCase();
        const bName = labelManager.getLabel('data.monster.' + b.name).toLowerCase();

        if (a.spoiler && !b.spoiler) {
          return 1;
        }
        if (!a.spoiler && b.spoiler) {
          return -1;
        }

        if (a.boss && !b.boss) {
          return 1;
        }
        if (!a.boss && b.boss) {
          return -1;
        }

        if (a.hidden && !b.hidden) {
          return 1;
        }
        if (!a.hidden && b.hidden) {
          return -1;
        }

        if (a.spoiler && b.spoiler) {
          if (!this.isSpoiled(a) && this.isSpoiled(b)) {
            return 1;
          }
          if (this.isSpoiled(a) && !this.isSpoiled(b)) {
            return -1;
          }
        }

        if (aName > bName) {
          return 1;
        }
        if (aName < bName) {
          return -1;
        }
        return 0;
      });
  }

  addMonster(monsterData: MonsterData) {
    gameManager.stateManager.before('addMonster', 'data.monster.' + monsterData.name);
    const monster = gameManager.monsterManager.addMonster(monsterData, gameManager.game.level);
    monster.tags.push('addedManually');
    gameManager.stateManager.after();
  }

  noResults(): boolean {
    return this.editions().every((edition) => this.monsterData(edition, this.filter).length === 0);
  }
}
