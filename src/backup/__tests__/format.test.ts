import { base64 } from '@scure/base';

import {
  DamagedBackupError,
  NotABackupError,
  UnsupportedBackupVersionError,
  WeakPassphraseError,
  WrongPassphraseOrDamagedError,
} from '../errors';
import {
  DEFAULT_SCRYPT_PARAMS,
  decryptBackup,
  encryptBackup,
  type BackupSections,
} from '../format';

const FAST = { N: 2 ** 10, r: 8, p: 1 };
const PASS = 'correct horse battery staple';
const seed = Uint8Array.from({ length: 32 }, (_, i) => i);
const sections: BackupSections = {
  identity: { displayName: 'Ada Lovelace', seed, createdAt: 1700000000000 },
};

const encrypt = (s = sections, pass = PASS) => encryptBackup(s, pass, { scrypt: FAST });

function edit(fileText: string, change: (json: Record<string, any>) => void): string {
  const json = JSON.parse(fileText);
  change(json);
  return JSON.stringify(json);
}

describe('backup format', () => {
  it('round trips with the default KDF parameters', async () => {
    const file = await encryptBackup(sections, PASS);
    const json = JSON.parse(file);
    expect(json.format).toBe('samizdat-backup');
    expect(json.version).toBe(1);
    expect(json.kdf).toMatchObject({ name: 'scrypt', ...DEFAULT_SCRYPT_PARAMS });
    expect(json.cipher.name).toBe('xchacha20poly1305');
    await expect(decryptBackup(file, PASS)).resolves.toEqual(sections);
  });

  it('reports KDF progress', async () => {
    const progress: number[] = [];
    await encryptBackup(sections, PASS, { scrypt: FAST, onProgress: (p) => progress.push(p) });
    expect(progress.length).toBeGreaterThan(0);
  });

  it('reveals nothing but the header without the passphrase', async () => {
    const file = await encrypt();
    expect(file).not.toContain('Ada');
    expect(file).not.toContain(base64.encode(seed));
    expect(Object.keys(JSON.parse(file)).sort()).toEqual(
      ['cipher', 'ciphertext', 'format', 'kdf', 'version'].sort(),
    );
  });

  it('fails with the wrong passphrase', async () => {
    const file = await encrypt();
    await expect(decryptBackup(file, 'not the passphrase')).rejects.toThrow(
      WrongPassphraseOrDamagedError,
    );
  });

  it('detects a tampered ciphertext', async () => {
    const file = edit(await encrypt(), (json) => {
      const bytes = base64.decode(json.ciphertext);
      bytes[5] ^= 0x01;
      json.ciphertext = base64.encode(bytes);
    });
    await expect(decryptBackup(file, PASS)).rejects.toThrow(
      'Wrong passphrase, or the file is damaged or was modified.',
    );
  });

  it.each([
    ['N', (j: any) => (j.kdf.N = 2 ** 11)],
    ['r', (j: any) => (j.kdf.r = 9)],
    ['p', (j: any) => (j.kdf.p = 2)],
    ['salt', (j: any) => (j.kdf.salt = base64.encode(new Uint8Array(16)))],
    ['nonce', (j: any) => (j.cipher.nonce = base64.encode(new Uint8Array(24)))],
  ])('detects a tampered header (%s)', async (_, change) => {
    const file = edit(await encrypt(), change);
    await expect(decryptBackup(file, PASS)).rejects.toThrow(WrongPassphraseOrDamagedError);
  });

  it('refuses KDF parameters outside safe bounds without deriving', async () => {
    const file = edit(await encrypt(), (j) => (j.kdf.N = 2 ** 30));
    await expect(decryptBackup(file, PASS)).rejects.toThrow(DamagedBackupError);
  });

  it('carries unknown sections through decryption', async () => {
    const file = await encrypt({ ...sections, future: { anything: [1, 2, 3] } });
    await expect(decryptBackup(file, PASS)).resolves.toHaveProperty('future', {
      anything: [1, 2, 3],
    });
  });

  it('refuses a newer format version', async () => {
    const file = edit(await encrypt(), (j) => (j.version = 2));
    await expect(decryptBackup(file, PASS)).rejects.toThrow(UnsupportedBackupVersionError);
  });

  it.each([
    ['missing format marker', (j: any) => delete j.format],
    ['wrong format marker', (j: any) => (j.format = 'something-else')],
  ])('refuses a file with a %s', async (_, change) => {
    const file = edit(await encrypt(), change);
    await expect(decryptBackup(file, PASS)).rejects.toThrow(NotABackupError);
  });

  it.each(['', 'not json', '[]', 'null', '{"hello":"world"}'])(
    'refuses non-backup file %j',
    async (text) => {
      await expect(decryptBackup(text, PASS)).rejects.toThrow('not a Samizdat backup');
    },
  );

  it('produces different files for the same data and passphrase', async () => {
    const a = JSON.parse(await encrypt());
    const b = JSON.parse(await encrypt());
    expect(a.kdf.salt).not.toBe(b.kdf.salt);
    expect(a.cipher.nonce).not.toBe(b.cipher.nonce);
    expect(a.ciphertext).not.toBe(b.ciphertext);
  });

  it('refuses passphrases under 12 characters', async () => {
    await expect(encrypt(sections, '12345678901')).rejects.toThrow(WeakPassphraseError);
    await expect(encrypt(sections, '123456789012')).resolves.toEqual(expect.any(String));
  });
});
