// Lookups on raw edition data for the migration steps. Intentionally independent from the game model classes and managers,
// so the migrations keep working on old data no matter how the current implementation changes.

export type MigrationChange = { key: string; args: string[] };

export type MigrationOptions = {
  // build missing event decks for campaigns (settings.events)
  events?: boolean;
};

export type LabelCategory = 'partyAchievements' | 'globalAchievements' | 'campaignSticker';

export class MigrationContext {
  editionData: any[];
  options: MigrationOptions;
  changes: MigrationChange[] = [];
  private randomState: number = 0;
  private labelCache: Partial<Record<LabelCategory, { key: string; values: string[] }[]>> = {};

  constructor(editionData: any[] = [], options: MigrationOptions = {}) {
    this.editionData = editionData || [];
    this.options = options;
  }

  change(key: string, ...args: (string | number | undefined)[]) {
    this.changes.push({ key, args: args.map((arg) => (arg === undefined ? '' : '' + arg)) });
  }

  seed(seed: number | undefined) {
    this.randomState = typeof seed === 'number' && isFinite(seed) ? seed >>> 0 : 0;
  }

  // mulberry32, deterministic for the same input
  random(): number {
    this.randomState = (this.randomState + 0x6d2b79f5) >>> 0;
    let t = this.randomState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  uuid(): string {
    const hex = Array.from({ length: 32 }, () => Math.floor(this.random() * 16).toString(16));
    hex[12] = '4';
    hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
    const value = hex.join('');
    return value.slice(0, 8) + '-' + value.slice(8, 12) + '-' + value.slice(12, 16) + '-' + value.slice(16, 20) + '-' + value.slice(20);
  }

  shuffle<T>(array: T[]): T[] {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  edition(edition: string | undefined): any | undefined {
    return this.editionData.find((editionData) => editionData && editionData.edition === edition);
  }

  relevantEditions(edition: string | undefined): string[] {
    if (!edition) {
      return this.editionData.map((editionData) => editionData.edition);
    }
    const editions: string[] = [];
    const add = (value: string) => {
      const editionData = this.edition(value);
      if (editionData && !editions.includes(value)) {
        editions.push(value);
        (editionData.extends || []).forEach((other: string) => add(other));
      }
    };
    add(edition);
    this.editionData
      .filter(
        (editionData) =>
          editionData.type === 'content' && (!editionData.extends || !editionData.extends.length || editionData.extends.includes(edition))
      )
      .forEach((editionData) => {
        if (!editions.includes(editionData.edition)) {
          editions.push(editionData.edition);
        }
      });
    return editions;
  }

  private relevantData(edition: string | undefined): any[] {
    const editions = this.relevantEditions(edition);
    return this.editionData.filter((editionData) => editions.includes(editionData.edition));
  }

  character(name: string, edition: string | undefined = undefined): any | undefined {
    const characters = this.editionData.flatMap((editionData) => editionData.characters || []);
    return (
      characters.find((characterData) => characterData.name === name && (!edition || characterData.edition === edition)) ||
      characters.find((characterData) => characterData.name === name)
    );
  }

  item(id: string | number, edition: string): any | undefined {
    const itemId = isNaN(+id) ? id : +id;
    return this.editionData
      .flatMap((editionData) => editionData.items || [])
      .find((itemData) => itemData && itemData.id === itemId && itemData.edition === edition);
  }

  scenario(index: string, edition: string, group: string | undefined): any | undefined {
    return this.relevantData(edition)
      .flatMap((editionData) => editionData.scenarios || [])
      .find((scenarioData) => scenarioData.index === index && scenarioData.edition === edition && scenarioData.group === group);
  }

  sections(edition: string): any[] {
    return this.relevantData(edition).flatMap((editionData) => editionData.sections || []);
  }

  section(index: string, edition: string, group: string | undefined): any | undefined {
    return this.sections(edition).find(
      (sectionData) => sectionData.index === index && sectionData.edition === edition && sectionData.group === group
    );
  }

  personalQuest(edition: string, cardId: string): any | undefined {
    return this.relevantData(edition)
      .flatMap((editionData) => editionData.personalQuests || [])
      .find((pq) => pq.cardId === cardId || pq.cardId === '0' + cardId || pq.altId === cardId || pq.altId === '0' + cardId);
  }

  campaign(edition: string): any | undefined {
    const own = this.edition(edition);
    if (own && own.campaign) {
      return own.campaign;
    }
    return this.relevantData(edition)
      .map((editionData) => editionData.campaign)
      .find((campaign) => !!campaign);
  }

  eventCards(edition: string, type: string): any[] {
    return this.relevantData(edition)
      .flatMap((editionData) => editionData.events || [])
      .filter(
        (card, i, self) => card.edition === edition || !self.some((other) => other.cardId === card.cardId && other.edition === edition)
      )
      .filter((card) => card.type === type)
      .sort((a, b) => (a.cardId < b.cardId ? -1 : 1));
  }

  eventCard(edition: string, type: string, cardId: string): any | undefined {
    return this.eventCards(edition, type).find((card) => card.cardId === cardId);
  }

  anyEventCard(edition: string, type: string, cardId: string): any | undefined {
    return (
      this.eventCard(edition, type, cardId) ||
      this.editionData
        .flatMap((editionData) => editionData.events || [])
        .find((card) => card.edition === edition && card.type === type && card.cardId === cardId)
    );
  }

  treasures(edition: string): { index: number; rewards: string }[] {
    return this.relevantData(edition).flatMap((editionData) =>
      (editionData.treasures || []).map((rewards: string, i: number) => ({ index: i + 1 + (editionData.treasureOffset || 0), rewards }))
    );
  }

  // localized names of all locales (incl. spoiler labels) per label key
  labels(category: LabelCategory): { key: string; values: string[] }[] {
    if (!this.labelCache[category]) {
      const result: Record<string, string[]> = {};
      this.editionData.forEach((editionData) => {
        [editionData.label, editionData.labelSpoiler].forEach((labels) => {
          Object.values(labels || {}).forEach((localeLabel: any) => {
            const values = localeLabel && localeLabel[category];
            if (values && typeof values === 'object') {
              Object.keys(values).forEach((key) => {
                const value = typeof values[key] === 'string' ? values[key] : values[key] && values[key][''];
                if (typeof value === 'string') {
                  result[key] = result[key] || [];
                  result[key].push(value.toLowerCase());
                }
              });
            }
          });
        });
      });
      this.labelCache[category] = Object.keys(result).map((key) => ({ key, values: result[key] }));
    }
    return this.labelCache[category] || [];
  }

  labelKey(category: LabelCategory, value: string): string {
    const labels = this.labels(category);
    if (labels.some((label) => label.key === value)) {
      return value;
    }
    const lower = value.toLowerCase();
    const label = labels.find((label) => label.values.includes(lower));
    return label ? label.key : value;
  }
}
