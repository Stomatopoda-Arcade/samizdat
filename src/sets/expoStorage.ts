import { Directory, File, Paths } from 'expo-file-system';

import type { SetStorage } from './storage';

const root = () => new Directory(Paths.document, 'sets');

function ensureRoot(): Directory {
  const dir = root();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

/** Set storage in the app's document directory. */
export const expoSetStorage: SetStorage = {
  async list() {
    return ensureRoot()
      .list()
      .map((entry) => entry.name);
  },
  async exists(dir) {
    return new Directory(root(), dir).exists;
  },
  async createDir(dir) {
    new Directory(ensureRoot(), dir).create();
  },
  async writeFile(dir, path, bytes) {
    const file = new File(root(), dir, ...path.split('/'));
    file.create({ intermediates: true, overwrite: true });
    await file.write(bytes);
  },
  async rename(from, to) {
    new Directory(root(), from).rename(to);
  },
  async remove(dir) {
    const target = new Directory(root(), dir);
    if (target.exists) target.delete();
  },
  fileUri(dir, path) {
    return new File(root(), dir, ...path.split('/')).uri;
  },
};
