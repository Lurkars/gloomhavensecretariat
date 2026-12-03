export class Identifier {
  name: string = '';
  edition: string = '';

  constructor(name: string | number, edition: string) {
    this.name = '' + name;
    this.edition = edition;
  }
}

export class CountIdentifier extends Identifier {
  count: number;

  constructor(name: string | number, edition: string, count: number = -1) {
    super(name, edition);
    this.count = count;
  }
}

export class AdditionalIdentifier extends Identifier {
  type: 'all' | 'character' | 'characterWithSummon' | 'objective' | 'monster' | 'enemies' | 'allies' | undefined;
  marker: string | undefined;
  tags: string[] | undefined;

  constructor(
    name: string | number,
    edition: string,
    type: 'all' | 'character' | 'characterWithSummon' | 'objective' | 'monster' | 'enemies' | 'allies' | undefined = undefined,
    marker: string | undefined = undefined,
    tags: string[] | undefined = undefined
  ) {
    super(name, edition);
    this.type = type;
    this.marker = marker;
    this.tags = tags;
  }

  equals(other: AdditionalIdentifier): boolean {
    return this.edition === other.edition && this.marker === other.marker && this.name === other.name && this.type === other.type;
  }
}

export function sameIdentifier(
  a: { name?: string; edition?: string } | undefined,
  b: { name?: string; edition?: string } | undefined
): boolean {
  return !!a && !!b && a.name === b.name && a.edition === b.edition;
}
