import { existsSync, readdirSync } from 'fs';
import { labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { Settings } from 'src/app/game/model/Settings';
import { ghsHasLabelKey, ghsHelpActionLinked, ghsHelpTopicUntranslated, ghsLoadHelpLabels } from 'src/app/ui/help/help-labels';
import { ghsHelpTopic, ghsHelpTopicKeys, helpActions, helpCategories, helpTopics } from 'src/app/ui/help/help-topics';
import { applyPlaceholder } from 'src/app/ui/helper/label';
import de from 'src/assets/locales/de.json';
import en from 'src/assets/locales/en.json';
import helpDe from 'src/assets/locales/help/de.json';
import helpEn from 'src/assets/locales/help/en.json';
import { describe, expect, it, vi } from 'vitest';

const strings = function (value: any): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  return value && typeof value === 'object' ? Object.values(value).flatMap((child) => strings(child)) : [];
};

const keys = function (value: any, path: string = ''): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    child && typeof child === 'object' ? keys(child, path + key + '.') : [(path + key).replace(/\.$/, '')]
  );
};

const mockHelpFetch = function (files: Record<string, any>) {
  return vi.spyOn(window, 'fetch').mockImplementation((input: RequestInfo | URL) => {
    const file = Object.keys(files).find((name) => input.toString().endsWith('/help/' + name + '.json'));
    return Promise.resolve(
      file
        ? ({ ok: true, json: () => Promise.resolve(structuredClone(files[file])) } as Response)
        : ({ ok: false, json: () => Promise.reject(new Error('not found')) } as Response)
    );
  });
};

describe('help topics', () => {
  it('has unique ids', () => {
    const ids = helpTopics.map((topic) => topic.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('has all topic labels in en and de', () => {
    helpTopics.forEach((topic) =>
      ghsHelpTopicKeys(topic).forEach((key) => {
        expect(ghsHasLabelKey(helpEn, key), 'en: ' + key).toBe(true);
        expect(ghsHasLabelKey(helpDe, key), 'de: ' + key).toBe(true);
      })
    );
  });

  it('lists every paragraph of the help file in its topic', () => {
    expect(helpTopics.map((topic) => topic.id).sort()).toEqual(Object.keys(helpEn.help.topic).sort());
    helpTopics.forEach((topic) =>
      expect(topic.paragraphs, topic.id).toEqual(Object.keys((helpEn.help.topic as any)[topic.id]).filter((key) => key !== ''))
    );
  });

  it('has labelled categories for all topics', () => {
    helpCategories.forEach((category) => {
      expect(ghsHasLabelKey(helpEn, 'help.category.' + category), 'en: ' + category).toBe(true);
      expect(ghsHasLabelKey(helpDe, 'help.category.' + category), 'de: ' + category).toBe(true);
      expect(
        helpTopics.some((topic) => topic.category === category),
        category
      ).toBe(true);
    });
    helpTopics.forEach((topic) => expect(helpCategories, topic.id).toContain(topic.category));
  });

  it('keeps de in sync with en', () => {
    expect(keys(helpDe).sort()).toEqual(keys(helpEn).sort());
  });

  it('places screenshots after paragraphs of the topic and has all files', () => {
    const files = helpTopics.flatMap((topic) =>
      (topic.images || []).map((image) => {
        if (image.after) {
          expect(topic.paragraphs, topic.id + ': ' + image.file).toContain(image.after);
        }
        expect.soft(existsSync('src/assets/images/help/' + image.file + '.webp'), image.file).toBe(true);
        return image.file + '.webp';
      })
    );
    expect(new Set(files).size).toBe(files.length);
    expect(readdirSync('src/assets/images/help').sort()).toEqual([...files].sort());
  });

  it('references existing settings and topics', () => {
    const settings = new Settings();
    helpTopics.forEach((topic) => {
      (topic.settings || []).forEach((setting) => expect(setting in settings, topic.id + ': ' + setting).toBe(true));
      (topic.related || []).forEach((id) => expect(ghsHelpTopic(id), topic.id + ': ' + id).toBeDefined());
      if (topic.next) {
        expect(ghsHelpTopic(topic.next), topic.id + ': next ' + topic.next).toBeDefined();
      }
    });
  });

  it('references existing app labels', () => {
    [
      [helpEn, en],
      [helpDe, de]
    ].forEach(([help, base]) =>
      strings(help)
        .flatMap((text) => Array.from(text.matchAll(/%([\w.]+)%/g)).map((match) => match[1]))
        .filter((key) => !key.startsWith('game.') && !key.startsWith('data.'))
        .forEach((key) => expect(ghsHasLabelKey(base, key) || ghsHasLabelKey(help, key), key).toBe(true))
    );
  });

  it('renders only existing images and labels', () => {
    [
      [helpEn, en],
      [helpDe, de]
    ].forEach(([help, base]) => {
      labelManager.label = structuredClone(base);
      labelManager.merge(labelManager.label, true, structuredClone(help));
      strings(help).forEach((text) => {
        const html = applyPlaceholder(text);
        Array.from(html.matchAll(/src="\.\/([^"]+)"/g)).forEach((match) =>
          expect.soft(existsSync('src/' + match[1]), match[1] + ' in ' + text.slice(0, 60)).toBe(true)
        );
        Array.from(text.matchAll(/%([\w.]+)%/g)).forEach(([placeholder, key]) =>
          expect
            .soft(applyPlaceholder(placeholder) !== labelManager.getLabel(key) || !!labelManager.labelExists(key), placeholder)
            .toBe(true)
        );
      });
    });
  });
});

describe('ghsLoadHelpLabels', () => {
  it('names every help action with an app label', () => {
    Object.entries(helpActions).forEach(([key, action]) => {
      expect(ghsHasLabelKey(en, key), key).toBe(true);
      expect(action.label, key).toBe(key);
    });
  });

  it('links the menus and dialogs mentioned in the paragraphs, but not in the titles', async () => {
    labelManager.label = {};
    mockHelpFetch({ en: helpEn });

    await ghsLoadHelpLabels();

    const steps = labelManager.label.help.topic.firstScenario.steps;
    expect(steps).toContain('<a class="help-action" data-help-action="character.add">%character.add%</a>');
    expect(steps).toContain('<a class="help-action" data-help-action="campaign">%campaign%</a>');
    expect(steps).not.toContain('data-help-action="round.draw"');
    expect(labelManager.label.help.topic.firstScenario['']).toBe(helpEn.help.topic.firstScenario['']);
    expect(ghsHelpActionLinked('firstScenario', 'campaign')).toBe(true);
    expect(ghsHelpActionLinked('settingsAutomation', 'settings')).toBe(false);
  });

  it('merges the help labels and keeps the existing help label', async () => {
    labelManager.label = { help: 'Help' };
    mockHelpFetch({ en: helpEn });

    await ghsLoadHelpLabels();

    expect(labelManager.getLabel('help')).toBe('Help');
    expect(labelManager.getLabel('help.topic.globalCampaign')).toBe(helpEn.help.topic.globalCampaign['']);
    expect(ghsHelpTopicUntranslated('globalCampaign')).toBe(false);
  });

  it('shows an incomplete topic completely in the default locale', async () => {
    settingsManager.settings.locale = 'de';
    const partial = structuredClone(helpDe) as any;
    delete partial.help.topic.globalCampaign.scenarios;
    const fetchSpy = mockHelpFetch({ de: partial, en: helpEn });

    await ghsLoadHelpLabels();

    expect(ghsHelpTopicUntranslated('globalCampaign')).toBe(true);
    expect(labelManager.getLabel('help.topic.globalCampaign.what')).toBe(helpEn.help.topic.globalCampaign.what);
    expect(labelManager.getLabel('help.back')).toBe(helpDe.help.back);

    await ghsLoadHelpLabels();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('falls back to the default locale without a help file', async () => {
    settingsManager.settings.locale = 'fr';
    mockHelpFetch({ en: helpEn });

    await ghsLoadHelpLabels();

    expect(ghsHelpTopicUntranslated('globalCampaign')).toBe(true);
    expect(labelManager.getLabel('help.topic.globalCampaign')).toBe(helpEn.help.topic.globalCampaign['']);
  });
});
