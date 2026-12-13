# Design

## Context

The repository has no code yet, only the game rules (`samizdat-rules.md`), app notes (`samizdat-app.md`) and the OpenSpec setup. Node 26 LTS is installed through nvm. See proposal.md for motivation and specs/ for the required behavior. Two formats decided here outlive this change: the identity key and signing encoding, which later changes use for QR handshakes and signed match records, and the backup file.

## Goals / Non-Goals

**Goals:**
- A runnable Expo app on iOS and Android with a project layout that later changes extend without restructuring.
- Every crypto primitive comes from an audited library. Our own code only composes them.
- A signing encoding that is deterministic across devices and compact enough for QR payloads later.
- A backup format that later changes extend by adding sections, with no version bump.

**Non-Goals:**
- Hardware-backed signing (Secure Enclave or StrongBox keys). Ed25519 is not supported there, and the key must be exportable for backup anyway.
- Biometric unlock of the app.
- Web or desktop targets.

## Decisions

### Project and tooling
- **Expo (managed workflow, TypeScript strict, expo-router)**, created with `create-expo-app` on the current SDK. Every dependency below works in Expo Go, so a custom dev client isn't needed yet. Alternative considered: bare React Native CLI. Rejected because it means more native upkeep for no gain.
- **Layout:** `app/` holds expo-router routes, including an `(onboarding)` group and a `(tabs)` group. `src/` holds feature modules: `src/crypto`, `src/identity`, `src/backup`, `src/db`, `src/ui`. Route files stay thin; logic lives in `src/` so it can be unit-tested without rendering.
- **Gating:** the root layout reads identity state and redirects to `(onboarding)` when there's no ID. That meets the first-launch requirement with a single check.
- `.nvmrc` pins `26` (the current LTS line). Package manager is npm. ESLint uses the Expo config plus Prettier. Tests use `jest-expo`. Licensed GPL-3.0-or-later, with the `LICENSE` file and the `license` field in `package.json`.
- State: `zustand` holds in-memory identity state. Validation uses `zod`.

### Storage
- **`expo-sqlite`** stores structured data. Migrations are an ordered list applied by checking `PRAGMA user_version`, so later changes just append migrations. This change creates a `profile` table with a single row: display name, public key, created time, and when a backup was last exported (or restored from), which drives the Profile backup prompt.
- **`expo-secure-store`** holds the 32-byte Ed25519 seed under a single key, set to `WHEN_UNLOCKED_THIS_DEVICE_ONLY`. That keeps the key out of iCloud and device-transfer backups, so the encrypted backup is the only way the key leaves the device.
- **Orphaned key handling:** iOS Keychain items survive an app uninstall, while SQLite data does not. On launch, if SQLite has no profile, any leftover seed is deleted before onboarding. As a result, "no profile row" reliably means "no ID".

### Keys and signing
- **Ed25519 via `@noble/curves`.** The seed is 32 bytes from `expo-crypto`'s `getRandomValues`, and the public key is derived with `ed25519.getPublicKey`. The `@noble` libraries are audited, pure JS and run on Hermes. Alternative considered: `react-native-quick-crypto`. Rejected for now because it adds a native module and isn't needed at these data sizes.
- **A small polyfill** installs `globalThis.crypto.getRandomValues`, backed by `expo-crypto`, before any `@noble` import, because `@noble` uses it for its own randomness.
- **Canonical encoding: deterministic CBOR** (RFC 8949 §4.2.1) using `cborg`, which is widely used in the IPFS ecosystem. Signed bytes are `cbor([domain, payload])`, where `domain` is a string like `"samizdat/v1/<purpose>"`. The domain prefix means a signature made for one purpose can't be reused for another. Alternative considered: canonical JSON (RFC 8785). Rejected because CBOR is more compact, which matters for QR capacity in the duel changes, and it handles bytes natively.
- **Fingerprint:** SHA-256 of the public key (`@noble/hashes`), first 10 bytes, encoded in RFC 4648 base32 (`@scure/base`). That gives 16 characters, shown as `ABCD-EFGH-JKLM-NPQR`. 80 bits is plenty for comparing by eye, and base32 avoids confusable characters and case.

### Backup
- **File:** a UTF-8 JSON envelope with the extension `.samizdat-backup`:
  ```json
  { "format": "samizdat-backup", "version": 1,
    "kdf": { "name": "scrypt", "N": 131072, "r": 8, "p": 1, "salt": "<b64>" },
    "cipher": { "name": "xchacha20poly1305", "nonce": "<b64>" },
    "ciphertext": "<b64>" }
  ```
  The envelope minus `ciphertext`, encoded with deterministic CBOR, is passed to the cipher as associated data. Any edit to the KDF parameters or the version therefore fails authentication. JSON keeps the header readable, so a file can be recognized without decrypting it.
- **KDF: scrypt from `@noble/hashes`**, run with `scryptAsync` so the UI stays responsive. It's memory-hard and fast enough in pure JS. The parameters are stored per file, so they can be raised later without a format change. Alternative considered: Argon2id. It's also in `@noble/hashes`, but much slower in pure JS on Hermes, which would push parameters below a useful level.
- **AEAD: XChaCha20-Poly1305 from `@noble/ciphers`.** It uses a random 24-byte nonce and a random 16-byte salt for every export, which is why two exports of the same data differ.
- **Plaintext:** `{ "sections": { "identity": {...}, ... } }`, encoded as deterministic CBOR so byte values such as the seed are stored natively. The identity section holds the display name, seed and created time; the public key is derived from the seed on import.
- **Header bounds:** before deriving a key, import rejects KDF parameters outside N 2^10–2^20 (power of two), r 1–16 and p 1–4, so a crafted file can't demand unbounded memory. A section registry maps each name to an exporter and an importer, all validated with `zod`. Later changes, starting with the ledger, register new sections. Import ignores sections it doesn't recognize.
- **All-or-nothing import:**
  1. Decrypt and validate every known section in memory.
  2. Write all SQLite changes in one transaction.
  3. Write the seed to secure storage.
  4. If the secure-store write fails, roll back to the previous seed and database state.

  Nothing is written until decryption and validation succeed.
- **I/O:** export writes to the cache directory, opens `expo-sharing`, then deletes the temp file. Import uses `expo-document-picker`.

### Offline guarantee
- No library that does networking is installed. That excludes `expo-updates`, analytics and crash reporters.
- An ESLint `no-restricted-globals` / `no-restricted-imports` rule bans `fetch`, `XMLHttpRequest`, `WebSocket` and `EventSource` in `src/` and `app/`.
- Android release builds set `blockedPermissions: ["android.permission.INTERNET"]` in `app.config.ts`, so the operating system enforces the rule. Development builds keep that permission because Metro needs it.

## Risks / Trade-offs

- [scrypt with N=2^17 (128 MiB) could be slow or run out of memory on low-end Android] → Benchmark on the oldest available device during implementation. If it fails, drop to N=2^16, which stays memory-hard. The parameters are per file, so older backups still import.
- [The seed exists in JS memory during signing] → Accepted. The platform keystore has no Ed25519 support, and the threat model has no anti-cheat. The seed is never logged or persisted outside secure storage.
- [Uninstalling the app loses the ID unless the user has a backup] → The Profile screen nudges the user to export a backup after the ID is created. Automatic backup isn't possible offline.
- [GPL code on Apple's App Store is legally awkward] → Not a blocker now. The project owner can publish their own code there. Decide on contributor terms before accepting outside contributions.
- [Some Expo SDK packages could add network calls, for example dev tooling] → Only affects development. Release behavior is covered by the Android permission block, the lint rule and a manual traffic check before release.

## Open Questions

- **Final scrypt parameters (deferred to before release).** Benchmark (task 5.5): exporting with N=2^17 took about 90 s on a Pixel 9a, against 0.4 s for the same derivation in Node, so pure-JS scrypt is about 200× slower on Hermes. Dropping to N=2^16 would still take about 45 s, so the planned fallback doesn't meet the ~5 s target. Reaching it in pure JS needs about N=2^13 (8 MiB), which weakens backups considerably. The likely fix is native scrypt (for example `react-native-quick-crypto`), which ends Expo Go support and requires development builds. N=2^17 stays the default for now, because the app is not being released yet. Neither option changes the backup format: parameters are stored per file, and older backups keep importing.
