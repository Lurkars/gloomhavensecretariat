import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass } from '@angular/common';
import { ChangeDetectorRef, Component, inject, input, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { gameManager, settingsManager, storageManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { EditionData } from 'src/app/game/model/data/EditionData';
import { GameModel } from 'src/app/game/model/Game';
import { Settings } from 'src/app/game/model/Settings';
import { SettingMenuComponent } from 'src/app/ui/header/menu/settings/setting/setting';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { downloadJson, ghsInputFullScreenCheck } from 'src/app/ui/helper/Static';
import { TabClickDirective } from 'src/app/ui/helper/tabclick';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';

@Component({
  imports: [NgClass, DragDropModule, RouterLink, GhsLabelDirective, TabClickDirective, TrackUUIDPipe, SettingMenuComponent],
  selector: 'ghs-datamanagement-menu',
  templateUrl: 'datamanagement.html',
  styleUrls: ['../menu.scss', 'datamanagement.scss']
})
export class DatamanagementMenuComponent implements OnInit {
  private ghsManager = inject(GhsManager);

  private cdr = inject(ChangeDetectorRef);

  readonly editionsOnly = input<boolean>(false);

  settingsManager: SettingsManager = settingsManager;
  gameManager: GameManager = gameManager;
  backups: number = 0;
  ghsInputFullScreenCheck = ghsInputFullScreenCheck;
  confirm: string = '';
  working: string = '';

  async ngOnInit() {
    try {
      const backups = await storageManager.readAll<GameModel>('game-backup');
      if (backups && backups.length > 0) {
        this.backups = backups.length;
      }
      this.cdr.markForCheck();
    } catch {
      this.backups = 0;
      this.cdr.markForCheck();
    }
  }

  async addEditionDataUrl(target: any) {
    if (target.value) {
      target.classList.remove('error');
      target.disabled = true;
      const success = await gameManager.editionManager.addEditionDataUrl(target.value);

      if (success) {
        target.value = '';
        target.disabled = false;
        this.settingsManager.addEdition(success.edition);
      } else {
        setTimeout(() => {
          target.classList.add('error');
          target.disabled = false;
        }, 1);
      }
    }
  }

  removeEditionDataUrl(editionDataUrl: string): void {
    if (editionDataUrl) {
      gameManager.editionManager.removeEditionDataUrl(editionDataUrl);
    }
  }

  async acceptEditionDataUrl(editionDataUrl: string) {
    if (settingsManager.settings.pendingEditionDataUrls.includes(editionDataUrl)) {
      const success = await gameManager.editionManager.addEditionDataUrl(editionDataUrl);
      if (success) {
        this.settingsManager.addEdition(success.edition);
        this.ghsManager.triggerUiChange();
      }
    }
  }

  dismissEditionDataUrl(editionDataUrl: string) {
    gameManager.editionManager.dismissPendingEditionDataUrl(editionDataUrl);
  }

  async toggleEdition(editionData: EditionData) {
    if (this.settingsManager.settings.editions.includes(editionData.edition)) {
      this.settingsManager.removeEdition(editionData.edition);
    } else {
      this.settingsManager.addEdition(editionData.edition);
      await gameManager.editionManager.loadEditionData(editionData.url, true);
      this.ghsManager.triggerUiChange();
    }
  }

  drop(event: CdkDragDrop<number>) {
    moveItemInArray(settingsManager.settings.editionDataUrls, event.previousIndex, event.currentIndex);
    moveItemInArray(gameManager.editionManager.editionData, event.previousIndex, event.currentIndex);
    settingsManager.storeSettings();
  }

  hasDefaultEditionData(): boolean {
    return gameManager.editionManager.defaultEditionDataUrls.every((editionDataUrl) =>
      settingsManager.settings.editionDataUrls.includes(editionDataUrl)
    );
  }

  addSpoiler(target: any): void {
    if (target.value) {
      settingsManager.addSpoiler(target.value);
      target.value = '';
    }
  }

  removeSpoiler(spoiler: string): void {
    if (spoiler) {
      settingsManager.removeSpoiler(spoiler);
    }
  }

  addUnlock(target: any): void {
    if (target.value) {
      let characterName: string = target.value;
      let edition = '';
      if (characterName.includes(':')) {
        edition = target.value.split(':')[0];
        characterName = target.value.split(':')[1];
      }
      target.classList.remove('error');
      target.disabled = true;
      let characterData = gameManager.editionManager.getCharacterData(
        characterName,
        edition || gameManager.editionManager.currentEdition()
      );
      if (!characterData) {
        characterData = gameManager.editionManager.getCharacterData(characterName);
      }
      if (characterData && !gameManager.game.unlockedCharacters.includes(characterData.edition + ':' + characterData.name)) {
        gameManager.stateManager.before('unlockChar', 'data.character.' + characterData.edition + '.' + characterData.name);
        gameManager.characterManager.unlockCharacter(characterData.edition, characterData.name);
        gameManager.stateManager.after();
        target.value = '';
        target.disabled = false;
      } else {
        setTimeout(() => {
          target.classList.add('error');
          target.disabled = false;
        }, 1);
      }
    }
  }

  removeUnlock(characterName: string): void {
    if (characterName.split(':').length > 1) {
      const characterData = gameManager.editionManager.getCharacterData(characterName.split(':')[1], characterName.split(':')[0]);
      if (characterName && gameManager.game.unlockedCharacters.includes(characterName) && characterData) {
        gameManager.stateManager.before('unlockChar', 'data.character.' + characterData.edition + '.' + characterData.name);
        gameManager.characterManager.lockCharacter(characterName.split(':')[0], characterName.split(':')[1]);
        gameManager.stateManager.after();
      }
    }
  }

  removeAllUnlocks() {
    gameManager.stateManager.before('removeAllUnlocks');
    gameManager.characterManager.lockAllCharacters();
    gameManager.stateManager.after();
  }

  cancelConfirm() {
    this.confirm = '';
  }

  async exportGame() {
    try {
      const gameModel = await storageManager.readGameModel();
      if (gameModel) {
        downloadJson(gameModel, 'ghs-game' + (gameModel.party.name ? '_' + gameModel.party.name : '') + '.json');
      }
    } catch {
      console.warn('No game found');
    }
  }

  async exportLatestBackup() {
    try {
      const backups = await storageManager.readAll<GameModel>('game-backup');
      if (backups && backups.length > 0) {
        const backup = backups[backups.length - 1];
        downloadJson(backup, 'ghs-game' + (backup.party.name ? '_' + backup.party.name : '') + '-rev' + backup.revision + '.json');
      }
    } catch {
      console.warn('No backup found');
    }
  }

  async exportAllBackups() {
    try {
      const backups = await storageManager.readAll<GameModel>('game-backup');
      if (backups && backups.length > 0) {
        backups.forEach((backup) => {
          downloadJson(backup, 'ghs-game' + (backup.party.name ? '_' + backup.party.name : '') + '-rev' + backup.revision + '.json');
        });
      }
    } catch {
      console.warn('No backups found');
    }
  }

  deleteBackups() {
    if (this.confirm !== 'deleteBackups') {
      this.confirm = 'deleteBackups';
    } else {
      storageManager.clear('game-backup');
      this.backups = 0;
    }
  }

  importFileCheck(event: any) {
    event.target.classList.remove('warning');
    event.target.parentElement.classList.remove('warning');
    if (this.confirm !== 'importFile') {
      setTimeout(() => {
        this.confirm = 'importFile';
        this.cdr.markForCheck();
      }, 100);
    } else {
      ghsInputFullScreenCheck();
    }
  }

  importFile(inputEvent: any) {
    this.working = 'importFile';
    inputEvent.target.parentElement.classList.remove('warning');
    const reader = new FileReader();
    try {
      reader.addEventListener('load', async (event: any) => {
        const data = await this.migrate(JSON.parse(event.target.result));
        if (typeof data.revision === 'number') {
          this.importGame(Object.assign(new GameModel(), data));
        } else if (typeof data.zoom === 'number') {
          this.importSettings(Object.assign(new Settings(), data));
        } else if ((data.game && data.settings) || (typeof data === 'object' && data['ghs-game'] && data['ghs-settings'])) {
          this.importDataDump(data);
        } else {
          inputEvent.target.parentElement.classList.add('warning');
        }
        this.working = '';
      });

      if (inputEvent.target.files.length > 0) {
        reader.readAsText(inputEvent.target.files[0]);
        inputEvent.target.value = '';
      }
    } catch (e: any) {
      console.warn(e);
      inputEvent.target.parentElement.classList.add('warning');
      this.working = '';
    }
  }

  // data of older versions gets migrated, the migration is loaded only if needed
  async migrate(data: any): Promise<any> {
    const { migrate } = await import('src/app/game/migration/Migration');
    return migrate(data, gameManager.editionManager.editionData, { events: settingsManager.settings.events }).data;
  }

  importGame(gameModel: GameModel) {
    gameManager.stateManager.before('loadGameFromFile');
    gameManager.importGame(gameModel);
    gameManager.stateManager.after();
  }

  resetGame(): void {
    if (this.confirm !== 'resetGame') {
      this.confirm = 'resetGame';
    } else {
      gameManager.stateManager.reset();
      gameManager.stateManager.after();
      window.location.reload();
    }
  }

  async exportSettings() {
    try {
      const settings = await storageManager.read<Settings>('settings', 'default');
      if (settings) {
        downloadJson(storageManager.exportableSettings(settings), 'ghs-settings.json');
      }
    } catch {
      console.warn('No settings found');
    }
  }

  async importSettings(settings: Settings) {
    gameManager.editionManager.importEditionDataUrls(settings);
    settingsManager.settings = settings;
    await settingsManager.applyInitial();
    await storageManager.write('settings', 'default', settingsManager.settings);
  }

  resetSettings(): void {
    if (this.confirm !== 'resetSettings') {
      this.confirm = 'resetSettings';
    } else {
      settingsManager.reset();
      window.location.reload();
    }
  }

  async exportDataDump() {
    await gameManager.stateManager.autoBackup('ghs-data-dump-' + new Date().toISOString() + '.json', true);
  }

  async importDataDump(data: any) {
    gameManager.stateManager.errorLog = data.errorLog || [];
    const keys = Object.keys(data);
    let success = false;
    // the log describes the current undo history, so it must not be kept for imported undo snapshots
    if (!keys.some((key) => key === 'log' || key === 'ghs-log')) {
      await storageManager.clear('log');
    }
    for (let i = 0; i < keys.length; i++) {
      const origKey = keys[i];
      const key = origKey.startsWith('ghs-') ? origKey.replace('ghs-', '') : origKey;
      if (key === 'game') {
        await storageManager.write('game', 'default', data[origKey]);
        success = true;
      } else if (key === 'settings') {
        if (data[origKey] && typeof data[origKey] === 'object') {
          gameManager.editionManager.importEditionDataUrls(data[origKey]);
        }
        await storageManager.write('settings', 'default', data[origKey]);
      } else if (key === 'undo') {
        await storageManager.writeArray('undo', data[origKey]);
      } else if (key === 'redo') {
        await storageManager.writeArray('redo', data[origKey]);
      } else if (key === 'log') {
        await storageManager.writeArray('log', data[origKey]);
      } else if (key === 'game-backup') {
        await storageManager.writeArray('game-backup', data[origKey]);
      }
    }
    if (success) {
      window.location.reload();
    }
  }

  async clearAllData() {
    if (this.confirm !== 'clearAllData') {
      this.confirm = 'clearAllData';
    } else {
      try {
        console.warn('clear storage');
        gameManager.stateManager.storageBlocked = true;
        await storageManager.clear();
        console.info('Reload...');
        window.location.reload();
      } catch {
        gameManager.stateManager.storageBlocked = false;
        console.error('Could clear storage');
      }
    }
  }
}
