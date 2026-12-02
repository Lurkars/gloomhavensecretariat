import { ChangeDetectorRef, effect, inject, Injectable, untracked } from '@angular/core';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';

@Injectable({
  providedIn: 'root'
})
export class GhsManager {
  gameManager: GameManager = gameManager;
  settingsManager: SettingsManager = settingsManager;

  private _pendingCdrs = new Set<ChangeDetectorRef>();
  private _markForCheckScheduled = false;
  private _afterMarkForCheck: (() => void)[] = [];

  constructor() {
    effect(() => {
      gameManager.uiChangeSignal();
      untracked(() => this.onUiChangeUpdate());
    });
  }

  private onUiChangeUpdate(): void {
    gameManager.entityCounterManager.checkEntitiesKilled();
    if (gameManager.game.levelCalculation) {
      gameManager.levelManager.calculateScenarioLevel();
    }
    if (settingsManager.settings.scenarioRules) {
      gameManager.scenarioRulesManager.addScenarioRulesAlways();
      gameManager.scenarioRulesManager.applyScenarioRulesAlways();
    }
    gameManager.roundManager.firstRound =
      gameManager.game.round === 0 && gameManager.game.roundResets.length === 0 && gameManager.game.roundResetsHidden.length === 0;
    gameManager.buildingsManager.update();
    gameManager.challengesManager.update();
    gameManager.trialsManager.update();
    gameManager.enhancementsManager.update();
    gameManager.imbuementManager.update();
    gameManager.lootManager.update();

    // StateManager permissions update
    if (!settingsManager.settings.serverUrl || !settingsManager.settings.serverPort || !settingsManager.settings.serverCode) {
      gameManager.stateManager.permissions = undefined;
      gameManager.stateManager.updateBlocked = false;
    }
    gameManager.stateManager.updatePermissions();
  }

  triggerUiChange(fromServer: boolean = false) {
    gameManager.triggerUiChange(fromServer);
  }

  // runs after the pending markForCheck of ui change effects, so the next render already contains their updates
  afterMarkForCheck(callback: () => void): void {
    this._afterMarkForCheck.push(callback);
    this._flushMarkForCheck();
  }

  private _scheduleMarkForCheck(cdr: ChangeDetectorRef): void {
    this._pendingCdrs.add(cdr);
    this._flushMarkForCheck();
  }

  private _flushMarkForCheck(): void {
    if (!this._markForCheckScheduled) {
      this._markForCheckScheduled = true;
      setTimeout(() => {
        this._markForCheckScheduled = false;
        this._pendingCdrs.forEach((c) => {
          try {
            c.markForCheck();
          } catch {}
        });
        this._pendingCdrs.clear();
        const callbacks = this._afterMarkForCheck;
        this._afterMarkForCheck = [];
        callbacks.forEach((callback) => callback());
      }, 0);
    }
  }

  uiChangeEffect(callback: (fromServer: boolean) => void): void {
    const cdr = inject(ChangeDetectorRef);
    effect(() => {
      gameManager.uiChangeSignal();
      const fromServer = gameManager.uiChangeFromServer();
      untracked(() => callback(fromServer));
      this._scheduleMarkForCheck(cdr);
    });
  }
}
