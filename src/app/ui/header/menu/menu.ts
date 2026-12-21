import { Dialog, DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ConnectionPositionPair, Overlay } from '@angular/cdk/overlay';
import { NgClass, SlicePipe } from '@angular/common';
import { Component, ElementRef, inject, OnInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { Character } from 'src/app/game/model/Character';
import { sameIdentifier } from 'src/app/game/model/data/Identifier';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { ObjectiveData } from 'src/app/game/model/data/ObjectiveData';
import { GameState } from 'src/app/game/model/Game';
import { Monster } from 'src/app/game/model/Monster';
import { ObjectiveContainer } from 'src/app/game/model/ObjectiveContainer';
import { AboutMenuComponent } from 'src/app/ui/header/menu/about/about';
import { CampaignMenuComponent } from 'src/app/ui/header/menu/campaign/campaign';
import { CharacterMenuComponent } from 'src/app/ui/header/menu/character/character';
import { DatamanagementMenuComponent } from 'src/app/ui/header/menu/datamanagement/datamanagement';
import { SettingsDebugMenuComponent } from 'src/app/ui/header/menu/debug/debug';
import { KeyboardShortcutsComponent } from 'src/app/ui/header/menu/keyboard-shortcuts/keyboard-shortcuts';
import { MonsterMenuComponent } from 'src/app/ui/header/menu/monster/monster';
import { ScenarioMenuComponent } from 'src/app/ui/header/menu/scenario/scenario';
import { SectionMenuComponent } from 'src/app/ui/header/menu/section/section';
import { ServerMenuComponent } from 'src/app/ui/header/menu/server/server';
import { SettingsMenuComponent } from 'src/app/ui/header/menu/settings/settings';
import { SubMenu } from 'src/app/ui/header/menu/sub-menu';
import { UndoDialogComponent } from 'src/app/ui/header/menu/undo/dialog';
import { HelpButtonComponent } from 'src/app/ui/help/help-button';
import { ghsOpenHelp } from 'src/app/ui/help/open-help';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { ghsDialogClosingHelper, ghsHasSpoilers, ghsIsSpoiled, ghsNotSpoiled, ghsUndoLockStyle } from 'src/app/ui/helper/Static';
import { TabClickDirective } from 'src/app/ui/helper/tabclick';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';
import { FeedbackDialogComponent } from 'src/app/ui/tools/feedback/feedback-dialog';
import { environment } from 'src/environments/environment';

export const ghsOpenMainMenu = function (
  dialog: Dialog,
  overlay: Overlay,
  origin: ElementRef | Element | null,
  subMenu: SubMenu = SubMenu.main,
  standalone: boolean = false
) {
  return dialog.open(MainMenuComponent, {
    panelClass: ['dialog'],
    data: { subMenu, standalone },
    maxWidth: '90vw',
    positionStrategy: origin
      ? overlay
          .position()
          .flexibleConnectedTo(origin)
          .withPositions([new ConnectionPositionPair({ originX: 'end', originY: 'top' }, { overlayX: 'start', overlayY: 'top' })])
          .withDefaultOffsetX(10)
      : undefined
  });
};

@Component({
  imports: [
    NgClass,
    SlicePipe,
    RouterModule,
    GhsLabelDirective,
    GhsTooltipDirective,
    TabClickDirective,
    TrackUUIDPipe,
    AboutMenuComponent,
    CampaignMenuComponent,
    CharacterMenuComponent,
    DatamanagementMenuComponent,
    SettingsDebugMenuComponent,
    MonsterMenuComponent,
    ScenarioMenuComponent,
    SectionMenuComponent,
    ServerMenuComponent,
    SettingsMenuComponent,
    HelpButtonComponent
  ],
  selector: 'ghs-main-menu',
  templateUrl: 'menu.html',
  styleUrls: ['./menu.scss']
})
export class MainMenuComponent implements OnInit {
  private dialogRef = inject(DialogRef);
  private dialog = inject(Dialog);
  private swUpdate = inject(SwUpdate);
  private ghsManager = inject(GhsManager);

  gameManager: GameManager = gameManager;
  undoLockStyle = ghsUndoLockStyle;
  settingsManager: SettingsManager = settingsManager;
  GameState = GameState;
  SubMenu = SubMenu;
  active: SubMenu = SubMenu.main;
  helpTopics: Partial<Record<SubMenu, string>> = {
    [SubMenu.scenario]: 'setScenario',
    [SubMenu.section]: 'sections',
    [SubMenu.monster_add]: 'monsterStats',
    [SubMenu.monster_remove]: 'monsterStats',
    [SubMenu.character_add]: 'addCharacters',
    [SubMenu.character_remove]: 'addCharacters',
    [SubMenu.objective_add]: 'objectives',
    [SubMenu.objective_remove]: 'objectives',
    [SubMenu.settings]: 'settingsOverview',
    [SubMenu.debug]: 'tools',
    [SubMenu.server]: 'server',
    [SubMenu.datamanagement]: 'exportImport',
    [SubMenu.editions]: 'editionData',
    [SubMenu.about]: 'about',
    [SubMenu.campaign]: 'campaignMenu'
  };
  standalone: boolean = false;
  branded = environment.branded;
  hasSpoilers = ghsHasSpoilers;
  isSpoiled = ghsIsSpoiled;
  notSpoiled = ghsNotSpoiled;
  WebSocket = WebSocket;

  undoInfo: string[] = [];
  undoOffset: number = 0;
  redoInfo: string[] = [];
  isUpdateAvailable: boolean = false;

  data: { subMenu: SubMenu; standalone: boolean } = inject(DIALOG_DATA);

  constructor() {
    this.ghsManager.uiChangeEffect(() => this.update());
    this.active = this.data.subMenu;
    this.standalone = this.data.standalone;
    this.dialogRef.overlayRef.hostElement.style.zIndex = '999';
    if (this.dialogRef.overlayRef.backdropElement) {
      this.dialogRef.overlayRef.backdropElement.style.zIndex = '999';
    }
  }

  ngOnInit(): void {
    this.update();
  }

  close() {
    ghsDialogClosingHelper(this.dialogRef);
  }

  update() {
    const undos = gameManager.stateManager.undos;
    const redos = gameManager.stateManager.redos;
    if (undos.length > 0) {
      this.undoInfo = gameManager.historyManager.undoInfo(undos.length - 1, gameManager.game.state === GameState.draw);
      this.undoOffset =
        gameManager.game.revision -
        (gameManager.game.revisionOffset || 0) -
        (undos[undos.length - 1].revision - (undos[undos.length - 1].revisionOffset || 0)) -
        1;
    } else {
      this.undoInfo = [];
      this.undoOffset = 0;
    }
    this.redoInfo = redos.length > 0 ? gameManager.historyManager.redoInfo(0) : [];

    this.isUpdateAvailable = gameManager.stateManager.hasUpdate;
  }

  openUndoDialog(event: any) {
    this.dialog.open(UndoDialogComponent, {
      panelClass: ['dialog']
    });
    this.close();
    event.preventDefault();
    event.stopPropagation();
  }

  setActive(active: SubMenu) {
    this.active = active;
  }

  characters(): Character[] {
    return gameManager.game.figures
      .filter((figure) => {
        return figure instanceof Character;
      })
      .map((figure) => {
        return figure as Character;
      })
      .sort((a, b) => {
        const aName = gameManager.characterManager.characterName(a).toLowerCase();
        const bName = gameManager.characterManager.characterName(b).toLowerCase();
        if (aName > bName) {
          return 1;
        }
        if (aName < bName) {
          return -1;
        }
        return 0;
      });
  }

  objectives(): ObjectiveContainer[] {
    return gameManager.game.figures
      .filter((figure) => {
        return figure instanceof ObjectiveContainer;
      })
      .map((figure) => {
        return figure as ObjectiveContainer;
      })
      .sort((a, b) => {
        const aName = (
          a.title ? a.title : labelManager.getLabel(a.name ? 'data.objective.' + a.name : a.escort ? 'escort' : 'objective')
        ).toLowerCase();
        const bName = (
          b.title ? b.title : labelManager.getLabel(b.name ? 'data.objective.' + b.name : b.escort ? 'escort' : 'objective')
        ).toLowerCase();
        if (aName > bName) {
          return 1;
        }
        if (aName < bName) {
          return -1;
        }

        return 0;
      });
  }

  monsters(): Monster[] {
    return gameManager.game.figures
      .filter((figure) => {
        return figure instanceof Monster;
      })
      .map((figure) => {
        return figure as Monster;
      })
      .sort((a, b) => {
        const aName = labelManager.getLabel('data.monster.' + a.name).toLowerCase();
        const bName = labelManager.getLabel('data.monster.' + b.name).toLowerCase();
        if (aName > bName) {
          return 1;
        }
        if (aName < bName) {
          return -1;
        }
        return 0;
      });
  }

  removeCharacter(character: Character) {
    gameManager.stateManager.before('removeChar', gameManager.characterManager.characterName(character));
    gameManager.characterManager.removeCharacter(character);
    if (this.characters().length === 0) {
      this.close();
    }
    gameManager.stateManager.after();
  }

  removeAllCharacters() {
    gameManager.stateManager.before('removeAllChars');
    gameManager.characterManager.removeAllCharacters();
    this.close();
    gameManager.stateManager.after();
  }

  addObjectiveContainer(escort: boolean = false) {
    gameManager.stateManager.before('addObjective' + (escort ? '.escort' : ''));
    const objectiveContainer = gameManager.objectiveManager.addObjective(new ObjectiveData('', escort ? 3 : 7, escort));
    gameManager.objectiveManager.addObjectiveEntity(objectiveContainer);
    this.close();
    gameManager.stateManager.after();
  }

  removeObjective(objective: ObjectiveContainer) {
    gameManager.stateManager.before('removeObjective', objective.title || objective.name);
    gameManager.objectiveManager.removeObjective(objective);
    if (this.objectives().length === 0) {
      this.close();
    }
    gameManager.stateManager.after();
  }

  removeAllObjectives() {
    gameManager.stateManager.before('removeAllObjectives');
    gameManager.objectiveManager.removeAllObjectives();
    this.close();
    gameManager.stateManager.after();
  }

  removeMonster(monster: Monster) {
    gameManager.stateManager.before('removeMonster', 'data.monster.' + monster.name);
    gameManager.monsterManager.removeMonster(monster);
    if (this.monsters().length === 0) {
      this.close();
    }
    gameManager.stateManager.after();
  }

  removeAllMonsters(unused: boolean = false) {
    gameManager.stateManager.before('removeAllMonster');
    gameManager.monsterManager.removeAllMonsters(unused);
    this.close();
    gameManager.stateManager.after();
  }

  hasAllMonster() {
    return gameManager.editionManager
      .monstersData()
      .every((monsterData) =>
        gameManager.game.figures.some((figure) => figure instanceof MonsterData && sameIdentifier(figure, monsterData))
      );
  }

  hasUnusedMonster() {
    return (
      gameManager.game.figures.find((figure) => {
        return figure instanceof Monster && figure.entities.every((monsterEntity) => !gameManager.entityManager.isAlive(monsterEntity));
      }) !== undefined &&
      gameManager.game.figures.find((figure) => {
        return figure instanceof Monster && figure.entities.some((monsterEntity) => gameManager.entityManager.isAlive(monsterEntity));
      }) !== undefined
    );
  }

  updateApplication(force: boolean = false): void {
    if (this.isUpdateAvailable || force) {
      if ((window as any).electron && gameManager.stateManager.hasUpdate) {
        (window as any).electron.quitAndInstall();
      } else if (this.swUpdate.isEnabled) {
        this.swUpdate.activateUpdate().then(() => {
          this.clearAndRefresh();
        });
      } else {
        this.clearAndRefresh();
      }
    }
  }

  async clearAndRefresh() {
    if ('caches' in window) {
      const keyList = await caches.keys();
      await Promise.all(keyList.map(async (key) => await caches.delete(key)));
    }
    window.location.reload();
  }

  feedbackDialog() {
    this.dialog.open(FeedbackDialogComponent, {
      panelClass: ['dialog']
    });
    this.close();
  }

  helpDialog() {
    ghsOpenHelp(this.dialog);
    this.close();
  }

  keyboardShourtcutsDialog() {
    this.dialog.open(KeyboardShortcutsComponent, {
      panelClass: ['dialog']
    });
    this.close();
  }
}
