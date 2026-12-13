import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ConnectionPositionPair } from '@angular/cdk/overlay';
import { Capacitor } from '@capacitor/core';
import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Spoilable } from 'src/app/game/model/data/Spoilable';
import { Entity } from 'src/app/game/model/Entity';
import { Figure } from 'src/app/game/model/Figure';

export function ghsUnit(): number {
  return (
    +window
      .getComputedStyle(document.body)
      .getPropertyValue('--ghs-width')
      .replace(/[^\d\+]/g, '') / +window.getComputedStyle(document.body).getPropertyValue('--ghs-factor')
  );
}

export function ghsHasSpoilers(items: Spoilable[], multiple: boolean = false): boolean {
  if (multiple) {
    return items.filter((spoilable) => spoilable.spoiler && !settingsManager.settings.spoilers.includes(spoilable.name)).length > 1;
  }
  return items.some((spoilable) => spoilable.spoiler && !settingsManager.settings.spoilers.includes(spoilable.name));
}

export function ghsIsSpoiled(spoilable: Spoilable): boolean {
  return (
    !spoilable.spoiler || settingsManager.settings.spoilers.includes('[ALL]') || settingsManager.settings.spoilers.includes(spoilable.name)
  );
}

export function ghsNotSpoiled(items: Spoilable[]): Spoilable[] {
  return items.filter((spoilable) => !ghsIsSpoiled(spoilable));
}

export function ghsTextSearch(target: string, search: string, match: boolean = false): boolean {
  if (match) {
    return target.toLowerCase() === search.toLowerCase();
  }

  return search.split(' ').every((part) => target.toLowerCase().indexOf(part.toLowerCase()) !== -1);
}

export function ghsValueSign(value: number, empty: boolean = false): string {
  if (value > 0) {
    return '+' + value;
  } else if (empty && value === 0) {
    return '-';
  } else {
    return '' + value;
  }
}

export function ghsDurationLabel(value: number, totalHours: boolean = false): string {
  let seconds = Math.floor(value);
  const days = Math.floor(seconds / 86400);
  seconds -= days * 86400;
  const hours = Math.floor(seconds / 3600);
  seconds -= hours * 3600;
  const minutes = Math.floor(seconds / 60);
  seconds -= minutes * 60;

  let label = labelManager.getLabel(
    'duration.' + ((days && 'days') || (hours && 'hours') || (minutes && 'minutes') || 'seconds'),
    [seconds, minutes, hours, days].map((value) => '' + value),
    false
  );

  if (totalHours) {
    label = labelManager.getLabel('duration.totalHours', [label, (value / 3600).toFixed(1)]);
  }

  return label;
}

export function ghsInputFullScreenCheck(): void {
  if (Capacitor.isNativePlatform()) {
    return;
  }
  if (settingsManager.settings.fullscreen && !!document.fullscreenElement) {
    if (!!document.exitFullscreen) {
      document.exitFullscreen();
    }
    document.body.classList.add('fullscreen');
  }
  window.addEventListener('focus', ghsInputFullScreenCheckListener, true);
}

export function ghsInputFullScreenCheckListener() {
  if (Capacitor.isNativePlatform()) {
    return;
  }
  setTimeout(() => {
    if (settingsManager.settings.fullscreen && !!!document.fullscreenElement) {
      try {
        if (!!document.body.requestFullscreen) {
          document.body.requestFullscreen();
        }
      } catch {}
      document.body.classList.remove('fullscreen');
    }
    window.removeEventListener('focus', ghsInputFullScreenCheckListener, true);
  });
}

export function ghsFilterInputFocus(): boolean {
  return (
    !window.document.activeElement ||
    (window.document.activeElement.tagName !== 'INPUT' &&
      window.document.activeElement.tagName !== 'SELECT' &&
      window.document.activeElement.tagName !== 'TEXTAREA')
  );
}

/**
 * Whether a keydown event should confirm the given dialog: Enter (without modifiers) with keyboard shortcuts enabled,
 * no input focused and the dialog being the topmost open dialog.
 */
export function ghsDialogConfirmKey(event: KeyboardEvent, dialog: Dialog, dialogRef: DialogRef): boolean {
  return (
    settingsManager.settings.keyboardShortcuts &&
    event.key === 'Enter' &&
    !event.repeat &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.shiftKey &&
    ghsFilterInputFocus() &&
    dialog.openDialogs[dialog.openDialogs.length - 1] === dialogRef
  );
}

export function ghsCompactPortrait(): boolean {
  return (
    settingsManager.settings.automaticAttackModifierFullscreen &&
    settingsManager.settings.portraitMode &&
    (window.innerWidth < 800 || window.innerHeight < 400)
  );
}

export function ghsModulo(n: number, m: number): number {
  return ((n % m) + m) % m;
}

export function ghsClamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function ghsDialogClosingHelper(dialogRef: DialogRef, result: any = undefined) {
  if (
    settingsManager.settings.animations &&
    !!dialogRef.overlayRef.overlayElement &&
    !dialogRef.overlayRef.overlayElement.classList.contains('no-dialog-animations')
  ) {
    dialogRef.overlayRef.overlayElement.classList.add('dialog-closing');
    if (dialogRef.overlayRef.hostElement && dialogRef.overlayRef.hostElement.getElementsByClassName('dialog-close-button')[0]) {
      dialogRef.overlayRef.hostElement.getElementsByClassName('dialog-close-button')[0].classList.add('closing');
    }
    if (dialogRef.overlayRef.backdropElement) {
      dialogRef.overlayRef.backdropElement.classList.add('backdrop-closing');
    }
    setTimeout(() => {
      gameManager.triggerUiChange(false);
      dialogRef.close(result);
    }, 250);
  } else {
    gameManager.triggerUiChange(false);
    dialogRef.close(result);
  }
}

export function ghsDefaultDialogPositions(defaultDirection: 'right' | 'left' | 'center' = 'right'): ConnectionPositionPair[] {
  const factor_x = 1.5;
  const factor_y = 3;

  const right = [
    // top right
    new ConnectionPositionPair(
      { originX: 'end', originY: 'top' },
      { overlayX: 'start', overlayY: 'top' },
      ghsUnit() * factor_x,
      ghsUnit() * -factor_y
    ),

    // center right
    new ConnectionPositionPair({ originX: 'end', originY: 'center' }, { overlayX: 'start', overlayY: 'center' }),

    // bottom right
    new ConnectionPositionPair(
      { originX: 'end', originY: 'bottom' },
      { overlayX: 'start', overlayY: 'bottom' },
      ghsUnit() * factor_x,
      ghsUnit() * factor_y
    )
  ];

  const left = [
    // top left
    new ConnectionPositionPair(
      { originX: 'start', originY: 'top' },
      { overlayX: 'end', overlayY: 'top' },
      ghsUnit() * -factor_x,
      ghsUnit() * -factor_y
    ),

    // center left
    new ConnectionPositionPair({ originX: 'start', originY: 'center' }, { overlayX: 'end', overlayY: 'center' }),

    // bottom left
    new ConnectionPositionPair(
      { originX: 'start', originY: 'bottom' },
      { overlayX: 'end', overlayY: 'bottom' },
      ghsUnit() * -factor_x,
      ghsUnit() * factor_y
    )
  ];

  const center = [
    // center top
    new ConnectionPositionPair({ originX: 'center', originY: 'bottom' }, { overlayX: 'center', overlayY: 'top' }, 0, ghsUnit() * factor_y),

    // center center
    new ConnectionPositionPair({ originX: 'center', originY: 'center' }, { overlayX: 'center', overlayY: 'center' }),

    // center bottom
    new ConnectionPositionPair({ originX: 'center', originY: 'top' }, { overlayX: 'center', overlayY: 'bottom' }, 0, ghsUnit() * -factor_y)
  ];

  switch (defaultDirection) {
    case 'right':
      return [...right, ...left, ...center];
    case 'left':
      return [...left, ...right, ...center];
    case 'center':
      return [...center, ...left, ...right];
  }
}

export const downloadBlob = function (blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const downloadButton = document.createElement('a');
  downloadButton.setAttribute('href', url);
  downloadButton.setAttribute('download', filename);
  // Safari requires the anchor to be in the document before the click is dispatched.
  document.body.appendChild(downloadButton);
  downloadButton.click();
  document.body.removeChild(downloadButton);
  // Revoking synchronously cancels the download in Safari, it has not read the blob yet.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

export const downloadJson = function (data: unknown, filename: string): void {
  downloadBlob(new Blob([JSON.stringify(data)], { type: 'application/json' }), filename);
};

export const downloadJsonString = function (json: string, filename: string): void {
  downloadBlob(new Blob([json], { type: 'application/json' }), filename);
};

export function ghsRemoveDeadEntities(entities: { entity: Entity; figure: Figure }[]) {
  if (!gameManager.entityManager.deadEntities(entities).length) {
    return;
  }
  if (!settingsManager.settings.animations) {
    gameManager.entityManager.removeDeadEntities(entities);
    return;
  }
  gameManager.triggerUiChange(false);
  setTimeout(async () => {
    if (gameManager.entityManager.deadEntities(entities).length) {
      gameManager.stateManager.beforeAutomatic('removeDeadEntities');
      gameManager.entityManager.removeDeadEntities(entities);
      await gameManager.stateManager.afterAutomatic();
    }
  }, 1500 * settingsManager.settings.animationSpeed);
}

export function ghsUndoLockStyle(): Record<string, string> | null {
  const stateManager = gameManager.stateManager;
  if (!stateManager.undoLocked()) {
    return null;
  }
  return {
    'animation-name': 'ghs-lock-' + (stateManager.undoLocks % 2),
    'animation-duration': stateManager.undoLockEnd - stateManager.undoLockStart + 'ms',
    'animation-delay': stateManager.undoLockStart - Date.now() + 'ms'
  };
}
