import type { SetStorage } from '@/sets/storage';

type Op = 'createDir' | 'writeFile' | 'readFile' | 'rename' | 'remove';

/** In-memory SetStorage with failure injection, for installer tests. */
export class MemorySetStorage implements SetStorage {
  readonly dirs = new Map<string, Map<string, Uint8Array>>();
  private failures = new Map<Op, number>();

  /** Makes the `nth` (1-based) next call of `op` throw. */
  failOn(op: Op, nth = 1): void {
    this.failures.set(op, nth);
  }

  private maybeFail(op: Op): void {
    const n = this.failures.get(op);
    if (n === undefined) return;
    if (n <= 1) {
      this.failures.delete(op);
      throw new Error(`simulated ${op} failure`);
    }
    this.failures.set(op, n - 1);
  }

  async list() {
    return [...this.dirs.keys()];
  }
  async exists(dir: string) {
    return this.dirs.has(dir);
  }
  async createDir(dir: string) {
    this.maybeFail('createDir');
    if (this.dirs.has(dir)) throw new Error(`${dir} exists`);
    this.dirs.set(dir, new Map());
  }
  async writeFile(dir: string, path: string, bytes: Uint8Array) {
    this.maybeFail('writeFile');
    const files = this.dirs.get(dir);
    if (!files) throw new Error(`${dir} does not exist`);
    files.set(path, bytes.slice());
  }
  async readFile(dir: string, path: string) {
    this.maybeFail('readFile');
    return this.dirs.get(dir)?.get(path)?.slice() ?? null;
  }
  async removeFile(dir: string, path: string) {
    this.dirs.get(dir)?.delete(path);
  }
  async rename(from: string, to: string) {
    this.maybeFail('rename');
    const files = this.dirs.get(from);
    if (!files) throw new Error(`${from} does not exist`);
    if (this.dirs.has(to)) throw new Error(`${to} exists`);
    this.dirs.delete(from);
    this.dirs.set(to, files);
  }
  async remove(dir: string) {
    this.maybeFail('remove');
    this.dirs.delete(dir);
  }
  fileUri(dir: string, path: string) {
    return `memory://sets/${dir}/${path}`;
  }
}
