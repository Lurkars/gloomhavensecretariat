import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { gameManager, labelManager } from 'src/app/game/businesslogic/Managers';
import { HelpComponent } from 'src/app/ui/help/help';
import { ghsHelpActionLinked, ghsLoadHelpLabels } from 'src/app/ui/help/help-labels';
import { ghsHelpTopic, helpActions, HelpTopic, helpTopics } from 'src/app/ui/help/help-topics';
import { HelpDialogData } from 'src/app/ui/help/open-help';
import en from 'src/assets/locales/en.json';
import helpEn from 'src/assets/locales/help/en.json';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const render = async function (fixture: ComponentFixture<HelpComponent>) {
  fixture.detectChanges();
  await vi.waitFor(() => expect(fixture.componentInstance.loaded()).toBe(true));
  fixture.detectChanges();
  await fixture.whenStable();
};

const createHelp = async function (data: HelpDialogData | undefined) {
  const close = vi.fn();
  TestBed.configureTestingModule({
    imports: [HelpComponent],
    providers: data
      ? [
          { provide: DialogRef, useValue: { close } },
          { provide: DIALOG_DATA, useValue: data }
        ]
      : []
  });
  const fixture = TestBed.createComponent(HelpComponent);
  await render(fixture);
  return { fixture, element: fixture.nativeElement as HTMLElement, close };
};

const topicWithOpen = async function (linked: boolean): Promise<HelpTopic> {
  await ghsLoadHelpLabels();
  const topic = helpTopics.find((topic) => topic.open && ghsHelpActionLinked(topic.id, topic.open.label) === linked);
  if (!topic) {
    throw new Error('no topic with ' + (linked ? 'a linked' : 'an unlinked') + ' action');
  }
  return topic;
};

describe('HelpComponent', () => {
  beforeEach(() => {
    labelManager.label = structuredClone(en);
    vi.spyOn(window, 'fetch').mockImplementation((input: RequestInfo | URL) =>
      Promise.resolve(
        input.toString().endsWith('/help/en.json')
          ? ({ ok: true, json: () => Promise.resolve(structuredClone(helpEn)) } as Response)
          : ({ ok: false, json: () => Promise.reject(new Error('not found')) } as Response)
      )
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the topic of the dialog data with all its paragraphs', async () => {
    const { element } = await createHelp({ topic: 'undo' });
    const topic = ghsHelpTopic('undo')!;
    expect(element.querySelector('h1')!.textContent).toBe(helpEn.help.topic.undo['']);
    expect(element.querySelectorAll('.paragraph').length).toBe(topic.paragraphs.length);
  });

  it('shows keys in the texts as kbd elements', async () => {
    const { element } = await createHelp({ topic: 'undo' });
    expect([...element.querySelectorAll('.paragraph kbd')].map((kbd) => kbd.textContent)).toContain('Ctrl');
  });

  it('shows the overview with all categories without a topic', async () => {
    const { element } = await createHelp({});
    expect(element.querySelector('h1')).toBeNull();
    expect(element.querySelectorAll('a.topic').length).toBe(helpTopics.length);
  });

  describe('actions', () => {
    it('links the mentioned menus in the dialog and opens them without closing the help', async () => {
      const { element, close } = await createHelp({ topic: 'firstScenario' });
      const link = element.querySelector<HTMLElement>('.paragraph [data-help-action]')!;
      const action = vi.spyOn(helpActions[link.getAttribute('data-help-action')!], 'action').mockResolvedValue(undefined);
      expect(element.querySelector('.help')!.classList).toContain('actions');

      link.click();

      expect(action).toHaveBeenCalledTimes(1);
      expect(close).not.toHaveBeenCalled();
    });

    it('ignores the links in the standalone help', async () => {
      const { fixture, element } = await createHelp(undefined);
      fixture.componentInstance.select('firstScenario');
      fixture.detectChanges();
      await fixture.whenStable();
      const link = element.querySelector<HTMLElement>('.paragraph [data-help-action]')!;
      const action = vi.spyOn(helpActions[link.getAttribute('data-help-action')!], 'action').mockResolvedValue(undefined);
      expect(element.querySelector('.help')!.classList).not.toContain('actions');

      link.click();

      expect(action).not.toHaveBeenCalled();
    });

    it('shows the open button only if the texts do not link the same menu', async () => {
      const linked = await createHelp({ topic: (await topicWithOpen(true)).id });
      expect(linked.element.querySelector('a.open')).toBeNull();

      TestBed.resetTestingModule();
      const topic = await topicWithOpen(false);
      const unlinked = await createHelp({ topic: topic.id });
      const action = vi.spyOn(topic.open!, 'action').mockResolvedValue(undefined);

      unlinked.element.querySelector<HTMLElement>('a.open')!.click();

      expect(action).toHaveBeenCalledTimes(1);
      expect(unlinked.close).not.toHaveBeenCalled();
    });

    it('hides the open button if the help was opened from that menu', async () => {
      const { element } = await createHelp({ topic: (await topicWithOpen(false)).id, open: false });
      expect(element.querySelector('a.open')).toBeNull();
    });
  });

  it('selects the next topic and emits the change', async () => {
    const { fixture, element } = await createHelp({ topic: 'introduction' });
    const changes: (string | undefined)[] = [];
    fixture.componentInstance.topicChange.subscribe((id) => changes.push(id));

    element.querySelector<HTMLElement>('a.next')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance.topic()!.id).toBe(ghsHelpTopic('introduction')!.next);
    expect(changes).toEqual([ghsHelpTopic('introduction')!.next]);
  });

  describe('search', () => {
    const search = async function (fixture: ComponentFixture<HelpComponent>, filter: string) {
      fixture.componentInstance.filter.set(filter);
      fixture.detectChanges();
      await fixture.whenStable();
    };

    it('lists only the matching topics and marks the term in their titles', async () => {
      const { fixture, element } = await createHelp({});
      await search(fixture, 'UNDO');

      const topics = [...element.querySelectorAll('a.topic')];
      expect(topics.length).toBeGreaterThan(0);
      expect(topics.length).toBeLessThan(helpTopics.length);
      const marks = [...element.querySelectorAll('mark.help-mark')].map((mark) => mark.textContent);
      expect(marks.length).toBeGreaterThan(0);
      marks.forEach((mark) => expect(mark!.toLowerCase()).toBe('undo'));
    });

    it('shows no result for an unknown term', async () => {
      const { fixture, element } = await createHelp({});
      await search(fixture, 'no help text contains this');
      expect(element.querySelectorAll('a.topic').length).toBe(0);
      expect(element.querySelector('.no-result')).not.toBeNull();
    });

    it('marks the term in the selected topic and keeps the marks after game updates', async () => {
      const { fixture, element } = await createHelp({});
      await search(fixture, 'undo');
      fixture.componentInstance.select('undo');
      fixture.detectChanges();
      await fixture.whenStable();
      const count = element.querySelectorAll('.paragraph mark.help-mark').length;
      expect(count).toBeGreaterThan(0);

      gameManager.triggerUiChange();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(element.querySelectorAll('.paragraph mark.help-mark').length).toBe(count);
      expect(element.querySelector('mark.help-mark mark')).toBeNull();
    });

    it('removes the marks when the search is cleared', async () => {
      const { fixture, element } = await createHelp({});
      await search(fixture, 'undo');
      await search(fixture, '');
      expect(element.querySelector('mark.help-mark')).toBeNull();
    });
  });
});
