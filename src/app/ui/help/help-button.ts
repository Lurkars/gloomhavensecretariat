import { Dialog } from '@angular/cdk/dialog';
import { Component, inject, input, signal } from '@angular/core';
import { GhsManager } from 'src/app/game/businesslogic/GhsManager';
import { settingsManager } from 'src/app/game/businesslogic/Managers';
import { ghsOpenHelp } from 'src/app/ui/help/open-help';
import { GhsTooltipDirective } from 'src/app/ui/helper/tooltip/tooltip';

@Component({
  imports: [GhsTooltipDirective],
  selector: 'ghs-help-button',
  template: `@if (visible()) {
    <img class="help-button ghs-svg ignore-denied" src="./assets/images/help.svg" [ghs-tooltip]="'help'" (click)="openHelp($event)" />
  }`,
  styles: `
    :host {
      display: contents;
    }

    .help-button {
      cursor: pointer;
      flex-shrink: 0;
      align-self: center;
      width: auto;
      height: calc(var(--ghs-unit) * 2.5 * var(--ghs-dialog-factor));
      margin: 0 calc(var(--ghs-unit) * 0.5 * var(--ghs-dialog-factor));
      vertical-align: middle;
      filter: var(--ghs-filter-white);

      &:hover {
        filter: var(--ghs-filter-gray);
      }
    }

    :host-context(.dialog-invert) .help-button {
      filter: none;

      &:hover {
        filter: var(--ghs-filter-gray);
      }
    }
  `
})
export class HelpButtonComponent {
  private dialog = inject(Dialog);
  private ghsManager = inject(GhsManager);

  readonly topic = input.required<string>();
  readonly open = input<boolean>(false);

  visible = signal(settingsManager.settings.helpIcons);

  constructor() {
    this.ghsManager.uiChangeEffect(() => this.visible.set(settingsManager.settings.helpIcons));
  }

  openHelp(event: Event) {
    event.stopPropagation();
    ghsOpenHelp(this.dialog, this.topic(), this.open());
  }
}
