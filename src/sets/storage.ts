/**
 * A folder of directories, each holding the files of one set. Installed sets have a directory per
 * version, named `<setId>@<hash12>`, under the sets folder; drafts have one each, named by draft
 * id, under the drafts folder. Names given to these methods are directory names inside the folder;
 * paths are validated archive paths inside a directory.
 */
export interface SetStorage {
  /** Directory names currently in the folder. */
  list(): Promise<string[]>;
  exists(dir: string): Promise<boolean>;
  /** Creates an empty directory. */
  createDir(dir: string): Promise<void>;
  /** Writes a file, creating intermediate directories. */
  writeFile(dir: string, path: string, bytes: Uint8Array): Promise<void>;
  /** A file's bytes, or null if it doesn't exist. */
  readFile(dir: string, path: string): Promise<Uint8Array | null>;
  /** Deletes a file. Missing files are ignored. */
  removeFile(dir: string, path: string): Promise<void>;
  /** Renames a directory inside the folder. */
  rename(from: string, to: string): Promise<void>;
  /** Deletes a directory and its contents. Missing directories are ignored. */
  remove(dir: string): Promise<void>;
  /** A URI for displaying a file, such as an image. */
  fileUri(dir: string, path: string): string;
}
