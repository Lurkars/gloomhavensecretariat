import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { gameManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { FigureError, FigureErrorType } from 'src/app/game/model/data/FigureError';
import { escapeHtml } from 'src/app/game/util/text';
import { GhsLabelDirective } from 'src/app/ui/helper/label';

describe('escapeHtml', () => {
  it('escapes angle brackets', () => {
    expect(escapeHtml('<img src="x" onerror="alert(1)"> <3 & co')).toEqual('&lt;img src="x" onerror="alert(1)"&gt; &lt;3 & co');
  });

  it('changes nothing when escaping twice', () => {
    expect(escapeHtml(escapeHtml('<b>'))).toEqual(escapeHtml('<b>'));
  });

  it('keeps character names plain text and escapes figure errors', () => {
    const character = new Character(new CharacterData(), 1);
    character.name = 'brute';
    character.edition = 'gh';
    character.title = '<b>Brute</b> <3';
    const identities = settingsManager.settings.characterIdentities;
    settingsManager.settings.characterIdentities = false;
    try {
      expect(gameManager.characterManager.characterName(character)).toEqual('<b>Brute</b> <3');
    } finally {
      settingsManager.settings.characterIdentities = identities;
    }
    expect(new FigureError(FigureErrorType.unknown, 'character', '<img>').args).toEqual(['character', '&lt;img&gt;']);
  });
});

@Component({
  imports: [GhsLabelDirective],
  template: `<span id="value" [ghs-label]="value"></span><span id="args" [ghs-label]="'unknown.label'" [ghs-label-args]="args"></span>`
})
class LabelHostComponent {
  value = '';
  args: string[] = [];
}

describe('escaped user text in labels', () => {
  it('shows angle brackets as text', async () => {
    TestBed.configureTestingModule({ imports: [LabelHostComponent] });
    const fixture = TestBed.createComponent(LabelHostComponent);
    fixture.componentInstance.value = escapeHtml('<img src="x" onerror="window.alert(1)">Party <3');
    fixture.componentInstance.args = [escapeHtml('<img src="x" onerror="window.alert(1)">')];
    fixture.detectChanges();
    await fixture.whenStable();
    const value: HTMLElement = fixture.nativeElement.querySelector('#value');
    const args: HTMLElement = fixture.nativeElement.querySelector('#args');
    expect(value.querySelector('img')).toBeNull();
    expect(value.textContent).toEqual('<img src="x" onerror="window.alert(1)">Party <3');
    expect(args.querySelector('img')).toBeNull();
  });
});
