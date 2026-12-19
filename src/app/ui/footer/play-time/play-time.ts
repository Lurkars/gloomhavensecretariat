import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { gameManager, soundboardManager } from 'src/app/game/businesslogic/Managers';
import { GameState } from 'src/app/game/model/Game';

const waitingSteps = [300, 600, 840, 1020, 1140, 1200];

export function formatPlayTime(playSeconds: number): string {
  const hours = Math.floor(playSeconds / 3600);
  const minutes = Math.floor((playSeconds % 3600) / 60);
  const seconds = Math.floor(playSeconds % 60);
  let time = hours > 0 ? hours + 'h ' : '';
  if (minutes > 0) {
    time += (time && minutes < 10 ? '0' : '') + minutes + 'm ';
  }
  return time + (time && seconds < 10 ? '0' : '') + seconds + 's';
}

@Component({
  selector: 'ghs-play-time',
  template: `@if (visible()) {
    {{ time() }}
  }`
})
export class PlayTimeComponent {
  readonly visible = input<boolean>(false);
  readonly time = signal('');

  constructor() {
    const interval = setInterval(() => this.tick(), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(interval));
  }

  tick() {
    const game = gameManager.game;
    game.playSeconds++;
    this.time.set(formatPlayTime(game.playSeconds));

    if (Date.now() - gameManager.stateManager.lastSaveTimestamp > 30000) {
      gameManager.stateManager.saveLocal();
    }

    if (
      gameManager.lootManager.easter &&
      !!game.scenario &&
      game.state === GameState.draw &&
      !gameManager.roundManager.firstRound &&
      game.playSeconds >= 300 &&
      (waitingSteps.includes(game.playSeconds) || (game.playSeconds > waitingSteps[waitingSteps.length - 1] && game.playSeconds % 60 === 0))
    ) {
      soundboardManager.play('waiting');
    }
  }
}
