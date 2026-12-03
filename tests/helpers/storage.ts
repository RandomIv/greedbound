// Stand-ins for the browser's localStorage, so save.ts can be tested in Node.

export class MemoryStorage implements Storage {
  private data = new Map<string, string>();

  get length(): number {
    return this.data.size;
  }

  clear(): void {
    this.data.clear();
  }

  getItem(key: string): string | null {
    return this.data.has(key) ? this.data.get(key)! : null;
  }

  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }

  setItem(key: string, value: string): void {
    this.data.set(key, String(value));
  }
}

/** Storage that throws on every call, like a browser in private mode or with storage blocked. */
export class BlockedStorage implements Storage {
  get length(): number {
    throw new Error('storage blocked');
  }

  clear(): void {
    throw new Error('storage blocked');
  }

  getItem(): string | null {
    throw new Error('storage blocked');
  }

  key(): string | null {
    throw new Error('storage blocked');
  }

  removeItem(): void {
    throw new Error('storage blocked');
  }

  setItem(): void {
    throw new Error('storage blocked');
  }
}
