export type PatchOperation = { op: 'test' | 'add' | 'replace'; path: string; value: any } | { op: 'remove'; path: string };

// tokens of a key path: object keys, identities of matched array entries or indices of other arrays
// '*' matches any token, '$' within a group matches any token but the same one in every path of the group
export type PatchPattern = string[];

export type PatchIdentity = { pattern: PatchPattern; fields: string[][] };

export type PatchConfig = {
  ignore: PatchPattern[];
  untested: PatchPattern[];
  atomic: PatchPattern[];
  additive: PatchPattern[];
  identities: PatchIdentity[];
  groups: PatchPattern[][];
};

export type PatchResult = { patch: PatchOperation[]; conflicts: string[] };

export class PatchError extends Error {}

const isObject = (value: any): boolean => value !== null && typeof value === 'object' && !Array.isArray(value);

const escapeToken = (token: string): string => token.replace(/~/g, '~0').replace(/\//g, '~1');

const unescapeToken = (token: string): string => token.replace(/~1/g, '/').replace(/~0/g, '~');

export function toPointer(path: string[]): string {
  return path.map((token) => '/' + escapeToken(token)).join('');
}

export function deepEqual(a: any, b: any): boolean {
  if (a === b) {
    return true;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((value, index) => deepEqual(value, b[index]));
  }
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && deepEqual(a[key], b[key]));
  }
  return false;
}

function fieldValue(value: any, field: string[]): any {
  return field.reduce((current, key) => (isObject(current) ? current[key] : undefined), value);
}

class PatchBuilder {
  private readonly tests: PatchOperation[] = [];
  private readonly operations: PatchOperation[] = [];
  private readonly conflicts: string[] = [];
  private readonly changed: string[][] = [];

  constructor(private readonly config: PatchConfig) {}

  build(base: any, update: any, target: any): PatchResult {
    this.diff(base, update, target, [], []);
    this.groupTests(base, target);
    const patch: PatchOperation[] = [];
    const seen = new Set<string>();
    [...this.tests, ...this.operations].forEach((operation) => {
      const key = JSON.stringify(operation);
      if (operation.op !== 'test' || !seen.has(key)) {
        seen.add(key);
        patch.push(operation);
      }
    });
    return { patch, conflicts: this.conflicts };
  }

  private matches(pattern: PatchPattern, keyPath: string[], prefix: boolean = false): boolean {
    if (prefix ? keyPath.length < pattern.length : keyPath.length !== pattern.length) {
      return false;
    }
    return pattern.every((token, index) => token === '*' || token === '$' || token === keyPath[index]);
  }

  private matchesAny(patterns: PatchPattern[], keyPath: string[]): boolean {
    return patterns.some((pattern) => this.matches(pattern, keyPath));
  }

  private identity(keyPath: string[]): PatchIdentity | undefined {
    return this.config.identities.find((identity) => this.matches(identity.pattern, keyPath));
  }

  private identities(value: any, keyPath: string[]): Map<string, number> | undefined {
    const identity = this.identity(keyPath);
    if (!identity || !Array.isArray(value)) {
      return undefined;
    }
    const ids = new Map<string, number>();
    for (let index = 0; index < value.length; index++) {
      const fields = identity.fields.map((field) => fieldValue(value[index], field));
      if (!isObject(value[index]) || fields.some((field) => field === undefined)) {
        return undefined;
      }
      const id = JSON.stringify(fields);
      if (ids.has(id)) {
        return undefined;
      }
      ids.set(id, index);
    }
    return ids;
  }

  private equivalent(a: any, b: any, keyPath: string[]): boolean {
    if (a === b) {
      return true;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) {
        return false;
      }
      const aIds = this.identities(a, keyPath);
      const bIds = this.identities(b, keyPath);
      if (aIds && bIds) {
        return [...aIds].every(([id, index]) => bIds.has(id) && this.equivalent(a[index], b[bIds.get(id)!], [...keyPath, id]));
      }
      return a.every((value, index) => this.equivalent(value, b[index], [...keyPath, '' + index]));
    }
    if (isObject(a) && isObject(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      return [...keys].every(
        (key) => this.matchesAny(this.config.ignore, [...keyPath, key]) || this.equivalent(a[key], b[key], [...keyPath, key])
      );
    }
    return false;
  }

  private change(keyPath: string[], ...operations: PatchOperation[]) {
    this.operations.push(...operations);
    this.changed.push(keyPath);
  }

  private diff(base: any, update: any, target: any, keyPath: string[], path: string[]) {
    if (this.matchesAny(this.config.ignore, keyPath) || this.equivalent(base, update, keyPath)) {
      return;
    }
    if (!this.matchesAny(this.config.atomic, keyPath)) {
      if (isObject(base) && isObject(update) && isObject(target)) {
        const keys = new Set([...Object.keys(base), ...Object.keys(update)]);
        keys.forEach((key) => this.diffMember(base[key], update[key], target[key], [...keyPath, key], [...path, key]));
        return;
      }
      if (Array.isArray(base) && Array.isArray(update) && Array.isArray(target)) {
        const baseIds = this.identities(base, keyPath);
        const updateIds = this.identities(update, keyPath);
        const targetIds = this.identities(target, keyPath);
        if (baseIds && updateIds && targetIds) {
          this.diffIdentities(base, update, target, baseIds, updateIds, targetIds, keyPath, path);
          return;
        }
      }
    }
    this.replace(base, update, target, keyPath, path);
  }

  private diffMember(base: any, update: any, target: any, keyPath: string[], path: string[]) {
    if (this.matchesAny(this.config.ignore, keyPath)) {
      return;
    }
    if (base === undefined) {
      if (target === undefined) {
        this.change(keyPath, { op: 'add', path: toPointer(path), value: update });
      } else if (!this.equivalent(target, update, keyPath)) {
        // a default of the target (e.g. added by the server), which this change replaces
        this.change(keyPath, { op: 'test', path: toPointer(path), value: target }, { op: 'replace', path: toPointer(path), value: update });
      }
    } else if (update === undefined) {
      if (target !== undefined) {
        if (this.equivalent(target, base, keyPath)) {
          this.change(keyPath, { op: 'test', path: toPointer(path), value: target }, { op: 'remove', path: toPointer(path) });
        } else {
          this.conflict(keyPath, path);
        }
      }
    } else if (target === undefined) {
      // members unknown to the target (e.g. a server without the field) are added as they are
      if (!this.equivalent(base, update, keyPath)) {
        this.change(keyPath, { op: 'add', path: toPointer(path), value: update });
      }
    } else {
      this.diff(base, update, target, keyPath, path);
    }
  }

  private diffIdentities(
    base: any[],
    update: any[],
    target: any[],
    baseIds: Map<string, number>,
    updateIds: Map<string, number>,
    targetIds: Map<string, number>,
    keyPath: string[],
    path: string[]
  ) {
    const removals: number[] = [];
    baseIds.forEach((baseIndex, id) => {
      const updateIndex = updateIds.get(id);
      const targetIndex = targetIds.get(id);
      if (updateIndex === undefined) {
        if (targetIndex !== undefined) {
          removals.push(targetIndex);
        }
      } else if (!this.equivalent(base[baseIndex], update[updateIndex], [...keyPath, id])) {
        if (targetIndex === undefined) {
          this.conflict([...keyPath, id], path);
        } else {
          const start = this.operations.length;
          this.diff(base[baseIndex], update[updateIndex], target[targetIndex], [...keyPath, id], [...path, '' + targetIndex]);
          if (this.operations.length > start) {
            this.operations.splice(start, 0, ...this.identityTests(target[targetIndex], keyPath, [...path, '' + targetIndex]));
          }
        }
      }
    });

    removals
      .sort((a, b) => b - a)
      .forEach((targetIndex) => {
        const elementPath = [...path, '' + targetIndex];
        this.change(keyPath, ...this.identityTests(target[targetIndex], keyPath, elementPath), {
          op: 'remove',
          path: toPointer(elementPath)
        });
      });

    updateIds.forEach((updateIndex, id) => {
      if (baseIds.has(id)) {
        return;
      }
      const targetIndex = targetIds.get(id);
      if (targetIndex === undefined) {
        this.change(keyPath, { op: 'add', path: toPointer([...path, '-']), value: update[updateIndex] });
      } else if (!this.equivalent(target[targetIndex], update[updateIndex], [...keyPath, id])) {
        this.conflict([...keyPath, id], [...path, '' + targetIndex]);
      }
    });
  }

  private identityTests(element: any, keyPath: string[], path: string[]): PatchOperation[] {
    const identity = this.identity(keyPath);
    return identity
      ? identity.fields.map((field) => ({ op: 'test', path: toPointer([...path, ...field]), value: fieldValue(element, field) }))
      : [];
  }

  private replace(base: any, update: any, target: any, keyPath: string[], path: string[]) {
    const pointer = toPointer(path);
    if (this.matchesAny(this.config.untested, keyPath)) {
      this.change(keyPath, { op: target === undefined ? 'add' : 'replace', path: pointer, value: update });
    } else if (target !== undefined && this.equivalent(base, target, keyPath)) {
      this.change(keyPath, { op: 'test', path: pointer, value: target }, { op: 'replace', path: pointer, value: update });
    } else if (
      this.matchesAny(this.config.additive, keyPath) &&
      typeof base === 'number' &&
      typeof update === 'number' &&
      typeof target === 'number'
    ) {
      this.change(keyPath, { op: 'test', path: pointer, value: target }, { op: 'replace', path: pointer, value: target + update - base });
    } else if (target === undefined || !this.equivalent(target, update, keyPath)) {
      this.conflict(keyPath, path);
    }
  }

  private conflict(keyPath: string[], path: string[]) {
    this.conflicts.push(toPointer(keyPath.length ? keyPath : path));
  }

  private groupTests(base: any, target: any) {
    this.config.groups.forEach((group) => {
      const bindings = new Set<string>();
      this.changed.forEach((keyPath) =>
        group
          .filter((pattern) => this.matches(pattern, keyPath, true))
          .forEach((pattern) => {
            const index = pattern.indexOf('$');
            bindings.add(index === -1 ? '' : keyPath[index]);
          })
      );
      bindings.forEach((binding) =>
        group.forEach((pattern) =>
          this.expand(
            base,
            target,
            pattern.map((token) => (token === '$' && binding ? binding : token)),
            [],
            []
          )
        )
      );
    });
  }

  private expand(base: any, target: any, pattern: string[], keyPath: string[], path: string[]) {
    if (base === undefined || target === undefined) {
      return;
    }
    if (pattern.length === 0) {
      if (this.equivalent(base, target, keyPath)) {
        this.tests.push({ op: 'test', path: toPointer(path), value: target });
      } else {
        this.conflict(keyPath, path);
      }
      return;
    }
    const [token, ...rest] = pattern;
    const any = token === '*' || token === '$';
    if (Array.isArray(base) && Array.isArray(target)) {
      const baseIds = this.identities(base, keyPath);
      const targetIds = this.identities(target, keyPath);
      if (baseIds && targetIds) {
        baseIds.forEach((baseIndex, id) => {
          const targetIndex = targetIds.get(id);
          if ((any || token === id) && targetIndex !== undefined) {
            const elementPath = [...path, '' + targetIndex];
            this.tests.push(...this.identityTests(target[targetIndex], keyPath, elementPath));
            this.expand(base[baseIndex], target[targetIndex], rest, [...keyPath, id], elementPath);
          }
        });
      } else if (base.length === target.length) {
        base.forEach((value, index) => {
          if (any || token === '' + index) {
            this.expand(value, target[index], rest, [...keyPath, '' + index], [...path, '' + index]);
          }
        });
      } else {
        this.conflict(keyPath, path);
      }
    } else if (isObject(base) && isObject(target)) {
      (any ? Object.keys(base) : [token]).forEach((key) => this.expand(base[key], target[key], rest, [...keyPath, key], [...path, key]));
    }
  }
}

export function createPatch(base: any, update: any, target: any, config: PatchConfig): PatchResult {
  return new PatchBuilder(config).build(base, update, target);
}

export function applyPatch<T>(document: T, patch: PatchOperation[], inPlace: boolean = false): T {
  const result: any = { root: inPlace ? document : JSON.parse(JSON.stringify(document)) };
  patch.forEach((operation) => {
    const tokens = operation.path === '' ? [] : operation.path.substring(1).split('/').map(unescapeToken);
    if (tokens.includes('__proto__')) {
      throw new PatchError('invalid path: ' + operation.path);
    }
    const parentTokens = ['root', ...tokens];
    const key = parentTokens.pop()!;
    const parent = parentTokens.reduce((current, token) => {
      if (current === null || typeof current !== 'object' || !Object.hasOwn(current, token)) {
        throw new PatchError('path not found: ' + operation.path);
      }
      return current[token];
    }, result);
    if (parent === null || typeof parent !== 'object') {
      throw new PatchError('path not found: ' + operation.path);
    }
    const index = Array.isArray(parent) ? (key === '-' ? parent.length : Number(key)) : -1;
    if (Array.isArray(parent) && (!/^(0|[1-9][0-9]*|-)$/.test(key) || index > parent.length)) {
      throw new PatchError('invalid index: ' + operation.path);
    }
    const exists = Array.isArray(parent) ? index < parent.length : Object.hasOwn(parent, key);
    switch (operation.op) {
      case 'test':
        if (!exists || !deepEqual(parent[key], operation.value)) {
          throw new PatchError('test failed: ' + operation.path);
        }
        break;
      case 'add':
        if (Array.isArray(parent)) {
          parent.splice(index, 0, JSON.parse(JSON.stringify(operation.value)));
        } else {
          parent[key] = JSON.parse(JSON.stringify(operation.value));
        }
        break;
      case 'replace':
        if (!exists) {
          throw new PatchError('path not found: ' + operation.path);
        }
        parent[key] = JSON.parse(JSON.stringify(operation.value));
        break;
      case 'remove':
        if (!exists) {
          throw new PatchError('path not found: ' + operation.path);
        }
        if (Array.isArray(parent)) {
          parent.splice(index, 1);
        } else {
          delete parent[key];
        }
        break;
    }
  });
  return result.root;
}
