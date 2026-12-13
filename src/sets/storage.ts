/**
 * Where installed set files live: one directory per installed set version, named
 * `<setId>@<hash12>`, under a single sets folder. Names given to these methods are directory
 * names inside that folder; paths are validated archive paths inside a directory.
 */
export interface SetStorage {
  /** Directory names currently in the sets folder. */
  list(): Promise<string[]>;
  exists(dir: string): Promise<boolean>;
  /** Creates an empty directory. */
  createDir(dir: string): Promise<void>;
  /** Writes a file, creating intermediate directories. */
  writeFile(dir: string, path: string, bytes: Uint8Array): Promise<void>;
  /** Renames a directory inside the sets folder. */
  rename(from: string, to: string): Promise<void>;
  /** Deletes a directory and its contents. Missing directories are ignored. */
  remove(dir: string): Promise<void>;
  /** A URI for displaying a file, such as an image. */
  fileUri(dir: string, path: string): string;
}
