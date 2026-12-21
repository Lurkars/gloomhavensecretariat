import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { gameManager, labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Character } from 'src/app/game/model/Character';
import { CharacterData } from 'src/app/game/model/data/CharacterData';
import { FigureError, FigureErrorType } from 'src/app/game/model/data/FigureError';
import { MonsterData } from 'src/app/game/model/data/MonsterData';
import { Monster } from 'src/app/game/model/Monster';
import { ObjectiveContainer } from 'src/app/game/model/ObjectiveContainer';
import { GameScenarioModel } from 'src/app/game/model/Scenario';
import { Summon, SummonColor } from 'src/app/game/model/Summon';
import { escapeHtml } from 'src/app/game/util/text';
import { MonsterImageComponent } from 'src/app/ui/figures/monster/cards/image';
import { applyPlaceholder, GhsLabelDirective } from 'src/app/ui/helper/label';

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
  value: string = '';
  args: (string | number | boolean)[] = [];
}

async function renderLabel(value: string, args: (string | number | boolean)[] = []): Promise<{ value: HTMLElement; args: HTMLElement }> {
  TestBed.configureTestingModule({ imports: [LabelHostComponent] });
  const fixture = TestBed.createComponent(LabelHostComponent);
  fixture.componentInstance.value = value;
  fixture.componentInstance.args = args;
  fixture.detectChanges();
  await fixture.whenStable();
  return { value: fixture.nativeElement.querySelector('#value'), args: fixture.nativeElement.querySelector('#args') };
}

describe('escaped user text in labels', () => {
  const name = '<img src=x onerror=alert(1)>';
  let label: any;
  let trustedData: Set<string>;

  beforeEach(() => {
    label = labelManager.label;
    trustedData = labelManager.trustedData;
    labelManager.label = { test: { html: 'a<br>b', arg: 'x {0}' }, data: { monster: {} } };
    labelManager.trustedData = new Set();
  });

  afterEach(() => {
    labelManager.label = label;
    labelManager.trustedData = trustedData;
  });

  it('keeps labels and escapes unknown keys', () => {
    expect(labelManager.getLabel('test.html')).toEqual('a<br>b');
    expect(labelManager.getLabel(name)).toEqual(escapeHtml(name));
    expect(labelManager.getLabel('data.monster.' + name)).toEqual(escapeHtml(name));
    expect(labelManager.getLabel('unknown.' + name, [], true, true)).toEqual(escapeHtml('unknown.' + name));
  });

  it('does not resolve keys below a string label to string properties', () => {
    labelManager.label = { help: 'Help' };
    expect(labelManager.getLabel('help.search')).toEqual('search');
    expect(labelManager.getLabel('help.length')).toEqual('length');
  });

  it('escapes arguments unless they are inserted as they are', () => {
    expect(labelManager.getLabel('test.arg', [name])).toEqual('x ' + escapeHtml(name));
    expect(labelManager.getLabel('test.arg', ['test.html'])).toEqual('x a<br>b');
    expect(labelManager.getLabel('test.arg', ['<b>b</b>'], false)).toEqual('x <b>b</b>');
  });

  it('keeps HTML of edition data, but not of its labels', () => {
    labelManager.trustEditionData({ scenarios: [{ rules: [{ note: 'note<br>text' }] }], label: { en: { other: '<i>other</i>' } } });
    expect(labelManager.getLabel('note<br>text')).toEqual('note<br>text');
    expect(labelManager.getLabel('<i>other</i>')).toEqual(escapeHtml('<i>other</i>'));
  });

  it('shows synced text as text', async () => {
    const { value, args } = await renderLabel(name + 'Party <3', [name]);
    expect(value.querySelector('img')).toBeNull();
    expect(value.textContent).toEqual(name + 'Party <3');
    expect(args.querySelector('img')).toBeNull();
  });

  it('shows synced figure names of title infos as text', async () => {
    const monster = new Monster(Object.assign(new MonsterData(), { name, edition: 'gh' }), 1);
    const character = new Character(Object.assign(new CharacterData(), { name, edition: name }), 1);
    const summon = new Summon('', name, '', 1, 1, SummonColor.blue);
    const objective = new ObjectiveContainer('');
    objective.name = name;
    const { args } = await renderLabel('', [
      ...gameManager.entityManager.titleInfo(undefined, monster),
      ...gameManager.entityManager.titleInfo(summon, character),
      ...gameManager.entityManager.titleInfo(undefined, objective)
    ]);
    expect(args.querySelector('img[onerror]')).toBeNull();
    expect(args.textContent!.split(name).length).toBeGreaterThan(3);
  });

  it('shows custom texts of conclusions as text without placeholders', () => {
    const conclusions = gameManager.game.party.conclusions;
    const custom = name + '%data.overlayCustomText.fh:1%';
    gameManager.game.party.conclusions = [new GameScenarioModel('1', 'fh', undefined, false, custom)];
    try {
      const output = applyPlaceholder('%data.overlayCustomText.fh:1%');
      expect(output).not.toContain('<img');
      expect(output).toContain(escapeHtml(name));
      expect(output).toContain('&#37;data.overlayCustomText.fh:1&#37;');
    } finally {
      gameManager.game.party.conclusions = conclusions;
    }
  });
});

describe('escaped synced figure names', () => {
  const name = '<img src=x onerror=alert(1)>';

  it('shows synced monster names as text', async () => {
    const artwork = settingsManager.settings.artwork;
    settingsManager.settings.artwork = false;
    try {
      TestBed.configureTestingModule({ imports: [MonsterImageComponent] });
      const fixture = TestBed.createComponent(MonsterImageComponent);
      fixture.componentRef.setInput('monster', new Monster(Object.assign(new MonsterData(), { name, edition: 'gh' }), 1));
      fixture.detectChanges();
      await fixture.whenStable();
      const element: HTMLElement = fixture.nativeElement.querySelector('.name');
      expect(element.querySelector('img')).toBeNull();
      expect(element.textContent).toContain(name);
    } finally {
      settingsManager.settings.artwork = artwork;
    }
  });
});
