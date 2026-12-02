import { NgClass } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { settingsManager } from 'src/app/game/businesslogic/Managers';
import { SettingsManager } from 'src/app/game/businesslogic/SettingsManager';
import { Element } from 'src/app/game/model/data/Element';
import { PointerInputDirective } from 'src/app/ui/helper/pointer-input';

@Component({
  imports: [NgClass, PointerInputDirective],
  selector: 'ghs-element-choice',
  templateUrl: './element-choice.html',
  styleUrls: ['./element-choice.scss']
})
export class ElementChoiceComponent {
  readonly consume = input<boolean>(false);
  readonly options = input<Element[]>([]);
  readonly chosen = output<{ element: Element; event: PointerEvent }>();

  settingsManager: SettingsManager = settingsManager;

  choose(event: PointerEvent, element: Element) {
    this.chosen.emit({ element, event });
    event.preventDefault();
    event.stopPropagation();
  }
}
