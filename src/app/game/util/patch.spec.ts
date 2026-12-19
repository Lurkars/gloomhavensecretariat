import { applyPatch, createPatch, PatchConfig, PatchError, PatchOperation } from 'src/app/game/util/patch';

const config: PatchConfig = {
  ignore: [['revision']],
  untested: [['seed']],
  atomic: [['deck']],
  additive: [['counters', '*', 'value']],
  identities: [
    { pattern: ['items'], fields: [['id']] },
    { pattern: ['items', '*', 'tags'], fields: [['name']] },
    { pattern: ['counters'], fields: [['id']] }
  ],
  groups: [
    [['turn'], ['items', '*', 'active']],
    [
      ['items', '$', 'a'],
      ['items', '$', 'b']
    ]
  ]
};

function doc(): any {
  return {
    revision: 1,
    seed: 1,
    turn: 1,
    name: 'game',
    deck: { current: 0, cards: ['a', 'b', 'c'] },
    list: [1, 2, 3],
    items: [
      { id: 'x', health: 5, active: false, a: 1, b: 1, tags: [{ name: 'poison' }] },
      { id: 'y', health: 7, active: false, a: 1, b: 1, tags: [] }
    ],
    counters: [{ id: 'c', value: 1 }]
  };
}

function change(base: any, mutate: (value: any) => void): any {
  const value = JSON.parse(JSON.stringify(base));
  mutate(value);
  return value;
}

function patch(base: any, update: any, target: any = base): PatchOperation[] {
  const result = createPatch(base, update, target, config);
  expect(result.conflicts).toEqual([]);
  return result.patch;
}

describe('createPatch', () => {
  it('creates nothing for equal documents and ignored fields', () => {
    const base = doc();
    expect(
      patch(
        base,
        change(base, (value) => (value.revision = 5))
      )
    ).toEqual([]);
  });

  it('tests the old value before replacing a field', () => {
    const base = doc();
    expect(
      patch(
        base,
        change(base, (value) => (value.name = 'other'))
      )
    ).toEqual([
      { op: 'test', path: '/name', value: 'game' },
      { op: 'replace', path: '/name', value: 'other' }
    ]);
  });

  it('replaces untested fields without a test', () => {
    const base = doc();
    expect(
      patch(
        base,
        change(base, (value) => (value.seed = 2))
      )
    ).toEqual([{ op: 'replace', path: '/seed', value: 2 }]);
  });

  it('adds and removes object members', () => {
    const base = doc();
    const update = change(base, (value) => {
      value.marker = 'a';
      delete value.name;
    });
    expect(applyPatch(base, patch(base, update))).toEqual(update);
  });

  it('adds changed members the target does not know', () => {
    const base = doc();
    const target = change(base, (value) => delete value.name);
    const update = change(base, (value) => (value.name = 'other'));
    expect(patch(base, update, target)).toEqual([{ op: 'add', path: '/name', value: 'other' }]);
    expect(
      patch(
        base,
        change(base, (value) => (value.turn = 2)),
        target
      )
    ).not.toContainEqual(expect.objectContaining({ path: '/name' }));
  });

  it('replaces defaults of the target the base does not know', () => {
    const base = doc();
    const target = change(base, (value) => (value.marker = ''));
    const update = change(base, (value) => (value.marker = 'a'));
    expect(patch(base, update, target)).toEqual([
      { op: 'test', path: '/marker', value: '' },
      { op: 'replace', path: '/marker', value: 'a' }
    ]);
  });

  it('replaces atomic values and arrays without identity as a whole', () => {
    const base = doc();
    const update = change(base, (value) => {
      value.deck.current = 1;
      value.list.push(4);
    });
    expect(patch(base, update)).toEqual([
      { op: 'test', path: '/deck', value: base.deck },
      { op: 'replace', path: '/deck', value: update.deck },
      { op: 'test', path: '/list', value: [1, 2, 3] },
      { op: 'replace', path: '/list', value: [1, 2, 3, 4] }
    ]);
  });

  it('matches entries by identity and ignores their order', () => {
    const base = doc();
    expect(
      patch(
        base,
        change(base, (value) => value.items.reverse())
      )
    ).toEqual([]);
  });

  it('resolves entries in the target and tests their identity', () => {
    const base = doc();
    const update = change(base, (value) => (value.items[1].health = 6));
    const target = change(base, (value) => value.items.reverse());
    expect(patch(base, update, target)).toEqual([
      { op: 'test', path: '/items/0/id', value: 'y' },
      { op: 'test', path: '/items/0/health', value: 7 },
      { op: 'replace', path: '/items/0/health', value: 6 }
    ]);
  });

  it('adds and removes entries by identity', () => {
    const base = doc();
    const update = change(base, (value) => {
      value.items.splice(0, 1);
      value.items.push({ id: 'z', health: 1, tags: [] });
      value.items[0].tags.push({ name: 'wound' });
    });
    const result = applyPatch(base, patch(base, update));
    expect(result.items.map((item: any) => item.id)).toEqual(['y', 'z']);
    expect(result.items[0].tags).toEqual([{ name: 'wound' }]);
  });

  it('merges changes of different fields onto the target', () => {
    const base = doc();
    const other = change(base, (value) => (value.items[1].health = 3));
    const update = change(base, (value) => (value.items[0].health = 2));
    const result = applyPatch(other, patch(base, update, other));
    expect(result.items.map((item: any) => item.health)).toEqual([2, 3]);
  });

  it('reports conflicts of the same field', () => {
    const base = doc();
    const other = change(base, (value) => (value.items[0].health = 3));
    const update = change(base, (value) => (value.items[0].health = 2));
    expect(createPatch(base, update, other, config).conflicts.length).toBe(1);
  });

  it('accepts the same change of another client', () => {
    const base = doc();
    const update = change(base, (value) => (value.items[0].health = 2));
    expect(patch(base, update, update)).toEqual([]);
  });

  it('removes entries changed in the target', () => {
    const base = doc();
    const other = change(base, (value) => (value.items[0].health = 3));
    const update = change(base, (value) => value.items.splice(0, 1));
    const operations = patch(base, update);
    expect(operations).toEqual([
      { op: 'test', path: '/items/0/id', value: 'x' },
      { op: 'remove', path: '/items/0' }
    ]);
    expect(applyPatch(other, operations).items.map((item: any) => item.id)).toEqual(['y']);
  });

  it('reports conflicts of entries removed in the target', () => {
    const base = doc();
    const other = change(base, (value) => value.items.splice(0, 1));
    const update = change(base, (value) => (value.items[0].health = 2));
    expect(createPatch(base, update, other, config).conflicts.length).toBe(1);
  });

  it('adds the difference of additive values', () => {
    const base = doc();
    const other = change(base, (value) => (value.counters[0].value = 2));
    const update = change(base, (value) => (value.counters[0].value = 3));
    expect(applyPatch(other, patch(base, update, other)).counters[0].value).toBe(4);
  });

  it('tests every path of a group when one of them changes', () => {
    const base = doc();
    const update = change(base, (value) => (value.items[0].active = true));
    const operations = patch(base, update);
    expect(operations).toContainEqual({ op: 'test', path: '/turn', value: 1 });
    expect(operations).toContainEqual({ op: 'test', path: '/items/1/active', value: false });

    const other = change(base, (value) => (value.items[1].active = true));
    expect(createPatch(base, update, other, config).conflicts.length).toBe(1);
    expect(() => applyPatch(other, operations)).toThrow(PatchError);
  });

  it('binds groups to the changed entry', () => {
    const base = doc();
    const update = change(base, (value) => (value.items[0].a = 2));
    const operations = patch(base, update);
    expect(operations).toContainEqual({ op: 'test', path: '/items/0/b', value: 1 });
    expect(operations).not.toContainEqual({ op: 'test', path: '/items/1/b', value: 1 });
  });

  it('treats arrays with duplicate identities as a whole', () => {
    const base = doc();
    base.items[1].id = 'x';
    const update = change(base, (value) => (value.items[1].health = 1));
    expect(patch(base, update).filter((operation) => operation.op === 'replace')).toEqual([
      { op: 'replace', path: '/items', value: update.items }
    ]);
  });
});

describe('applyPatch', () => {
  it('does not change the document', () => {
    const base = doc();
    applyPatch(base, [{ op: 'replace', path: '/name', value: 'x' }]);
    expect(base.name).toBe('game');
  });

  it('fails on failed tests and missing paths', () => {
    const base = doc();
    expect(() => applyPatch(base, [{ op: 'test', path: '/name', value: 'x' }])).toThrow(PatchError);
    expect(() => applyPatch(base, [{ op: 'replace', path: '/missing', value: 1 }])).toThrow(PatchError);
    expect(() => applyPatch(base, [{ op: 'remove', path: '/items/5' }])).toThrow(PatchError);
    expect(() => applyPatch(base, [{ op: 'add', path: '/missing/key', value: 1 }])).toThrow(PatchError);
  });

  it('escapes and unescapes keys', () => {
    expect(applyPatch({ 'a/b': { '~c': 1 } }, [{ op: 'replace', path: '/a~1b/~0c', value: 2 }])).toEqual({ 'a/b': { '~c': 2 } });
  });

  it('changes the document in place if asked to', () => {
    const base = doc();
    const result = applyPatch(base, [{ op: 'replace', path: '/name', value: 'x' }], true);
    expect(result).toBe(base);
    expect(base.name).toBe('x');
  });

  it('does not reach prototypes', () => {
    expect(() => applyPatch({}, [{ op: 'add', path: '/__proto__/polluted', value: 1 }])).toThrow(PatchError);
    expect(() => applyPatch({}, [{ op: 'add', path: '/constructor/prototype/polluted', value: 1 }])).toThrow(PatchError);
    expect(() => applyPatch({ a: {} }, [{ op: 'add', path: '/a/__proto__', value: { polluted: 1 } }])).toThrow(PatchError);
    expect(() => applyPatch({}, [{ op: 'remove', path: '/toString' }])).toThrow(PatchError);
    expect(({} as any).polluted).toBeUndefined();
  });
});
