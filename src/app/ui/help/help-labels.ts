import { labelManager, settingsManager } from 'src/app/game/businesslogic/Managers';
import { ghsHelpTopicKeys, helpActions, helpTopics } from 'src/app/ui/help/help-topics';

let loadedFor: any = undefined;
let untranslatedTopics: string[] = [];

const fetchHelpLabels = async function (locale: string): Promise<any> {
  try {
    const response = await fetch('./assets/locales/help/' + locale + '.json');
    return response.ok ? await response.json() : {};
  } catch {
    return {};
  }
};

export const ghsHasLabelKey = function (data: any, key: string): boolean {
  let value = data;
  for (const part of key.split('.')) {
    value = value && typeof value === 'object' ? value[part] : undefined;
  }
  if (value && typeof value === 'object') {
    value = value[''];
  }
  return typeof value === 'string' && value.length > 0;
};

// help labels are not part of the locale files loaded on startup, they are fetched when the help is opened
export const ghsLoadHelpLabels = async function (): Promise<void> {
  if (loadedFor && loadedFor === labelManager.label) {
    return;
  }

  const locale = settingsManager.settings.locale;
  const defaultLocale = settingsManager.defaultLocale;
  const label = locale !== defaultLocale ? await fetchHelpLabels(locale) : {};
  const defaultLabel = await fetchHelpLabels(defaultLocale);

  // a topic is shown completely in the default locale instead of mixing languages per paragraph
  untranslatedTopics = [];
  if (locale !== defaultLocale) {
    helpTopics.forEach((topic) => {
      if (!ghsHelpTopicKeys(topic).every((key) => ghsHasLabelKey(label, key))) {
        untranslatedTopics.push(topic.id);
        if (label.help && label.help.topic) {
          delete label.help.topic[topic.id];
        }
      }
    });
  }

  labelManager.merge(labelManager.label, true, label);
  labelManager.merge(labelManager.label, false, defaultLabel);
  linkHelpActions(labelManager.label.help && labelManager.label.help.topic);
  loadedFor = labelManager.label;
};

// mentions of a menu or dialog in the paragraphs (not the titles) become links, the help opens them in the app
const linkHelpActions = function (topics: any) {
  Object.values(topics || {}).forEach((topic: any) =>
    Object.keys(topic || {})
      .filter((key) => key && typeof topic[key] === 'string' && !topic[key].includes('data-help-action'))
      .forEach(
        (key) =>
          (topic[key] = topic[key].replace(/%([\w.]+)%/g, (match: string, label: string) =>
            helpActions[label] ? '<a class="help-action" data-help-action="' + label + '">' + match + '</a>' : match
          ))
      )
  );
};

export const ghsHelpActionLinked = function (topicId: string, label: string): boolean {
  const topic = labelManager.label.help && labelManager.label.help.topic && labelManager.label.help.topic[topicId];
  return (
    !!topic &&
    Object.keys(topic).some((key) => key && typeof topic[key] === 'string' && topic[key].includes('data-help-action="' + label + '"'))
  );
};

export const ghsHelpTopicUntranslated = function (id: string): boolean {
  return untranslatedTopics.includes(id);
};
