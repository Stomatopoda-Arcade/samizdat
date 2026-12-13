/** User-facing backup errors. Their messages are shown as-is. */
export class BackupError extends Error {
  override name = 'BackupError';
}

export class NotABackupError extends BackupError {
  override name = 'NotABackupError';
  constructor() {
    super('This file is not a Samizdat backup.');
  }
}

export class UnsupportedBackupVersionError extends BackupError {
  override name = 'UnsupportedBackupVersionError';
  constructor() {
    super('This backup was made by a newer version of Samizdat. Update the app to import it.');
  }
}

/** Authenticated decryption failed: the two causes cannot be told apart, by design. */
export class WrongPassphraseOrDamagedError extends BackupError {
  override name = 'WrongPassphraseOrDamagedError';
  constructor() {
    super('Wrong passphrase, or the file is damaged or was modified.');
  }
}

export class DamagedBackupError extends BackupError {
  override name = 'DamagedBackupError';
  constructor() {
    super('This backup is damaged or was modified.');
  }
}

export class WeakPassphraseError extends BackupError {
  override name = 'WeakPassphraseError';
}
