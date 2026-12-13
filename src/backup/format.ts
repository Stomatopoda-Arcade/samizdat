import { xchacha20poly1305 } from '@noble/ciphers/chacha.js';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { randomBytes } from '@noble/hashes/utils.js';
import { base64 } from '@scure/base';
import { z } from 'zod';

import { decodeCanonical, encodeCanonical, type CborValue } from '@/crypto/encoding';

import {
  DamagedBackupError,
  NotABackupError,
  UnsupportedBackupVersionError,
  WeakPassphraseError,
  WrongPassphraseOrDamagedError,
} from './errors';

export const BACKUP_FORMAT = 'samizdat-backup';
export const BACKUP_VERSION = 1;
export const BACKUP_FILE_EXTENSION = '.samizdat-backup';
export const MIN_PASSPHRASE_LENGTH = 12;

export interface ScryptParams {
  N: number;
  r: number;
  p: number;
}

/** Default KDF cost: N=2^17 (128 MiB). Stored per file, so it can change without a format bump. */
export const DEFAULT_SCRYPT_PARAMS: ScryptParams = { N: 2 ** 17, r: 8, p: 1 };

const SALT_LENGTH = 16;
const NONCE_LENGTH = 24;
const KEY_LENGTH = 32;

// Bounds stop a crafted header from demanding unbounded memory or time before the
// AEAD check can reject it.
const isPowerOfTwo = (n: number) => (n & (n - 1)) === 0;

const bytes = (length: number) =>
  z
    .string()
    .transform((value, ctx) => {
      try {
        return base64.decode(value);
      } catch {
        ctx.addIssue({ code: 'custom', message: 'invalid base64' });
        return z.NEVER;
      }
    })
    .refine((value) => length < 0 || value.length === length, `expected ${length} bytes`);

const envelopeSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  kdf: z.object({
    name: z.literal('scrypt'),
    N: z
      .number()
      .int()
      .min(2 ** 10)
      .max(2 ** 20)
      .refine(isPowerOfTwo),
    r: z.number().int().min(1).max(16),
    p: z.number().int().min(1).max(4),
    salt: bytes(SALT_LENGTH),
  }),
  cipher: z.object({
    name: z.literal('xchacha20poly1305'),
    nonce: bytes(NONCE_LENGTH),
  }),
  ciphertext: bytes(-1),
});

type Envelope = z.infer<typeof envelopeSchema>;

/** Plaintext: named sections. Unknown sections are carried but ignored by importers. */
export type BackupSections = Record<string, CborValue>;

export interface KdfProgress {
  onProgress?: (fraction: number) => void;
}

export interface EncryptOptions extends KdfProgress {
  scrypt?: ScryptParams;
}

/** The header that is authenticated as associated data: everything except the ciphertext. */
function associatedData(header: Omit<Envelope, 'ciphertext'>): Uint8Array {
  return encodeCanonical({
    format: header.format,
    version: header.version,
    kdf: { ...header.kdf, salt: base64.encode(header.kdf.salt) },
    cipher: { ...header.cipher, nonce: base64.encode(header.cipher.nonce) },
  });
}

async function deriveKey(
  passphrase: string,
  salt: Uint8Array,
  params: ScryptParams,
  onProgress?: (fraction: number) => void,
): Promise<Uint8Array> {
  return scryptAsync(passphrase.normalize('NFC'), salt, {
    N: params.N,
    r: params.r,
    p: params.p,
    dkLen: KEY_LENGTH,
    onProgress,
  });
}

export function checkPassphrase(passphrase: string): string | null {
  return Array.from(passphrase).length < MIN_PASSPHRASE_LENGTH
    ? `The passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters.`
    : null;
}

/** Encrypts sections into the JSON backup file text. A fresh salt and nonce are drawn each time. */
export async function encryptBackup(
  sections: BackupSections,
  passphrase: string,
  options: EncryptOptions = {},
): Promise<string> {
  const weak = checkPassphrase(passphrase);
  if (weak) throw new WeakPassphraseError(weak);

  const params = options.scrypt ?? DEFAULT_SCRYPT_PARAMS;
  const header = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    kdf: { name: 'scrypt', ...params, salt: randomBytes(SALT_LENGTH) },
    cipher: { name: 'xchacha20poly1305', nonce: randomBytes(NONCE_LENGTH) },
  } as const;

  const key = await deriveKey(passphrase, header.kdf.salt, params, options.onProgress);
  const plaintext = encodeCanonical({ sections });
  const ciphertext = xchacha20poly1305(key, header.cipher.nonce, associatedData(header)).encrypt(
    plaintext,
  );
  key.fill(0);
  plaintext.fill(0);

  return JSON.stringify(
    {
      format: header.format,
      version: header.version,
      kdf: { ...header.kdf, salt: base64.encode(header.kdf.salt) },
      cipher: { ...header.cipher, nonce: base64.encode(header.cipher.nonce) },
      ciphertext: base64.encode(ciphertext),
    },
    null,
    2,
  );
}

/** Reads the readable header and checks it is a backup this app can open. */
export function parseEnvelope(fileText: string): Envelope {
  let raw: unknown;
  try {
    raw = JSON.parse(fileText);
  } catch {
    throw new NotABackupError();
  }
  if (
    typeof raw !== 'object' ||
    raw === null ||
    (raw as { format?: unknown }).format !== BACKUP_FORMAT
  ) {
    throw new NotABackupError();
  }
  const version = (raw as { version?: unknown }).version;
  if (typeof version === 'number' && Number.isInteger(version) && version > BACKUP_VERSION) {
    throw new UnsupportedBackupVersionError();
  }
  const parsed = envelopeSchema.safeParse(raw);
  if (!parsed.success) throw new DamagedBackupError();
  return parsed.data;
}

/** Decrypts a backup file. Throws a BackupError with a user-facing message on any failure. */
export async function decryptBackup(
  fileText: string,
  passphrase: string,
  options: KdfProgress = {},
): Promise<BackupSections> {
  const envelope = parseEnvelope(fileText);
  const { ciphertext, ...header } = envelope;
  const key = await deriveKey(passphrase, header.kdf.salt, header.kdf, options.onProgress);

  let plaintext: Uint8Array;
  try {
    plaintext = xchacha20poly1305(key, header.cipher.nonce, associatedData(header)).decrypt(
      ciphertext,
    );
  } catch {
    throw new WrongPassphraseOrDamagedError();
  } finally {
    key.fill(0);
  }

  let decoded: CborValue;
  try {
    decoded = decodeCanonical(plaintext);
  } catch {
    throw new DamagedBackupError();
  }
  const sections = z
    .object({ sections: z.record(z.string(), z.custom<CborValue>()) })
    .safeParse(decoded);
  if (!sections.success) throw new DamagedBackupError();
  return sections.data.sections;
}
