// Reads the members of one object and fails on any member that the conversion does not place, so
// that nothing is dropped without notice.

export type Json = Record<string, unknown>;

/** A member of the input that has no place in the output. */
export class ConversionError extends Error {}

export class Reader {
  readonly #used = new Set<string>();
  readonly value: Json;
  readonly path: string;

  constructor(value: Json, path: string) {
    this.value = value;
    this.path = path;
  }

  /** Reads a member and marks it as placed. */
  get<T = unknown>(key: string): T | undefined {
    this.#used.add(key);
    return this.value[key] as T | undefined;
  }

  /** Reads a member that must be there. */
  need<T = unknown>(key: string): T {
    const value = this.get<T>(key);
    if (value === undefined) throw new ConversionError(`${this.path}: "${key}" is missing`);
    return value;
  }

  /** Reads an array member, or an empty array. */
  list(key: string): Json[] {
    return (this.get<Json[]>(key) ?? []) as Json[];
  }

  /** Reads an object member. */
  child(key: string): Reader | undefined {
    const value = this.get<Json>(key);
    return value === undefined ? undefined : new Reader(value, `${this.path}/${key}`);
  }

  /** Readers of the items of an array member. */
  children(key: string): Reader[] {
    return this.list(key).map((item, index) => new Reader(item, `${this.path}/${key}/${index}`));
  }

  /** Fails on a member that was not read, and returns the extensions (x- members). */
  done(): Json {
    const extensions: Json = {};
    for (const [key, value] of Object.entries(this.value)) {
      if (key.startsWith('x-')) extensions[key] = value;
      else if (!this.#used.has(key)) {
        throw new ConversionError(`${this.path}/${key}: has no place in the other format`);
      }
    }
    return extensions;
  }

  /** Like done, for an object whose extensions have no place either. */
  close(): void {
    const extensions = this.done();
    const first = Object.keys(extensions)[0];
    if (first !== undefined) {
      throw new ConversionError(`${this.path}/${first}: has no place in the other format`);
    }
  }
}

/** An object of the defined members, in the order given; empty arrays are kept. */
export function compact(members: Json): Json {
  const result: Json = {};
  for (const [key, value] of Object.entries(members)) {
    if (value !== undefined) result[key] = value;
  }
  return result;
}

/** A non-empty array, or undefined. */
export function nonEmpty<T>(items: T[]): T[] | undefined {
  return items.length === 0 ? undefined : items;
}
