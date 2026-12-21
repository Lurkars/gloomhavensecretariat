import { DatePipe, NgClass } from '@angular/common';
import { ChangeDetectorRef, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { GameManager } from 'src/app/game/businesslogic/GameManager';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { GameClockTimestamp } from 'src/app/game/model/Game';
import { HelpButtonComponent } from 'src/app/ui/help/help-button';
import { GhsLabelDirective } from 'src/app/ui/helper/label';
import { GhsDurationLabelPipe } from 'src/app/ui/helper/Pipes';
import { PointerInputDirective } from 'src/app/ui/helper/pointer-input';
import { TrackUUIDPipe } from 'src/app/ui/helper/trackUUID';

@Component({
  imports: [HelpButtonComponent, NgClass, GhsLabelDirective, PointerInputDirective, GhsDurationLabelPipe, TrackUUIDPipe, DatePipe],
  selector: 'ghs-game-clock-dialog',
  templateUrl: 'game-clock.html',
  styleUrls: ['./game-clock.scss']
})
export class GameClockDialogComponent implements OnInit {
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);

  gameManager: GameManager = gameManager;
  settingsManager: SettingsManager = settingsManager;
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  gameClock: GameClockTimestamp[] = [];
  current: number | undefined;
  total: number = 0;
  currentIntervall: any;

  constructor() {
    this.more();
  }

  ngOnInit(): void {
    this.currentIntervall = setInterval(() => this.update(), 1000);
    this.destroyRef.onDestroy(() => {
      if (this.currentIntervall) {
        clearInterval(this.currentIntervall);
      }
    });
  }

  update() {
    this.current =
      this.gameClock.length && !this.gameClock[0].clockOut ? (new Date().getTime() - this.gameClock[0].clockIn) / 1000 : undefined;
    this.total = gameManager.game.gameClock.length
      ? gameManager.game.gameClock
          .map((value) => ((value.clockOut || new Date().getTime()) - value.clockIn) / 1000)
          .reduce((a, b) => a + b, 0)
      : 0;
    this.cdr.markForCheck();
  }

  more() {
    if (this.gameClock.length < gameManager.game.gameClock.length) {
      this.gameClock = gameManager.game.gameClock.slice(0, this.gameClock.length + 10);
    }
    this.update();
  }

  merge(index: number) {
    if (gameManager.gameClockManager.canMergeGameClock(index)) {
      gameManager.stateManager.before('gameClock.merge');
      gameManager.gameClockManager.mergeGameClock(index);
      this.gameClock = gameManager.game.gameClock.slice(0, this.gameClock.length - 1);
      this.update();
      gameManager.stateManager.after();
    }
  }

  toggleGameClock() {
    gameManager.stateManager.before('gameClock.' + (this.current ? 'clockOut' : 'clockIn'));
    gameManager.gameClockManager.toggleGameClock();
    this.gameClock = gameManager.game.gameClock.slice(0, this.gameClock.length + (this.current ? 1 : 0));
    this.update();
    gameManager.stateManager.after();
  }
}
