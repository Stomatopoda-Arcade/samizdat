# Tasks

## 1. Project scaffold

- [x] 1.1 Add `.nvmrc` pinned to `26`; verify `nvm use` selects Node 26 LTS
- [x] 1.2 Create the Expo TypeScript app with expo-router in the repo root using `create-expo-app` (default template, example screens removed), set app name/slug to `samizdat`; verify `npx expo start` boots and `npx tsc --noEmit` passes with `strict: true`
- [x] 1.3 Add `LICENSE` (GPL-3.0-or-later full text), set `"license": "GPL-3.0-or-later"` in `package.json`, and add a short `README.md` (what the app is, offline/no-accounts stance, nvm + run instructions); verify the README commands run as written
- [x] 1.4 Configure ESLint (Expo config + Prettier) with `no-restricted-globals`/`no-restricted-imports` banning `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource` in `app/` and `src/`; verify `npm run lint` passes and fails on a deliberate `fetch()` in a scratch file
- [x] 1.5 Configure `jest-expo` with a `npm test` script; verify a trivial test passes
- [x] 1.6 Convert to `app.config.ts` and block `android.permission.INTERNET` for release builds only; verify `npx expo config --type prebuild` shows the permission blocked when the release env flag is set and present otherwise

## 2. Local storage

- [x] 2.1 Implement `src/db` with `expo-sqlite`, an ordered migration list applied via `PRAGMA user_version`, and migration 1 creating the single-row `profile` table; verify unit tests cover fresh-install migration and re-running migrations as a no-op
- [x] 2.2 Implement a `src/identity` secure-storage wrapper over `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`) for the seed; verify unit tests with a mocked store cover save, read, delete

## 3. Crypto primitives

- [x] 3.1 Add `@noble/curves`, `@noble/hashes`, `@noble/ciphers`, `@scure/base`, `cborg`, `expo-crypto`; add the `getRandomValues` polyfill loaded first from the root entry; verify `@noble` random helpers work in the running app and in Jest
- [x] 3.2 Implement `src/crypto/encoding`: deterministic CBOR encode/decode and domain-separated signing bytes `cbor([domain, payload])`; verify tests show map key order does not change output bytes and that different domains produce different bytes
- [x] 3.3 Implement `src/crypto/sign`: keypair from seed, sign, verify; verify tests pass the RFC 8032 Ed25519 test vector, a round trip, tampered-payload failure and wrong-key failure
- [x] 3.4 Implement `src/crypto/fingerprint` (SHA-256 → first 10 bytes → base32 → `XXXX-XXXX-XXXX-XXXX`); verify tests show a fixed key yields a fixed expected fingerprint

## 4. Identity

- [x] 4.1 Implement the identity service: create (validate name, generate seed via `expo-crypto`, store seed then profile row), load, rename, and orphaned-seed cleanup when no profile row exists; verify unit tests cover each display-name rule (trim, empty, 32-char limit), rename keeps the fingerprint, and orphan cleanup
- [x] 4.2 Add the zustand identity store and root-layout gate redirecting to `(onboarding)` when no ID exists; verify manually on a fresh install that only onboarding is reachable and, after restart with an ID, the app opens to tabs
- [x] 4.3 Build onboarding screens: welcome (create new / restore from backup), create-ID form with inline validation errors; verify manually that the create flow lands in the tabs and invalid names show the spec'd messages
- [x] 4.4 Build the `(tabs)` layout with Library, Decks, Duel, Ledger, Rules, Profile; non-Profile tabs show a "not available yet" placeholder; verify manually every tab is reachable
- [x] 4.5 Build the Profile screen: display name, fingerprint, rename, and a prompt to export a backup if none has been exported; verify manually the private key appears nowhere and rename updates the display

## 5. Encrypted backup

- [x] 5.1 Implement `src/backup/format`: envelope zod schema, section registry, scrypt (`scryptAsync`) key derivation, XChaCha20-Poly1305 with CBOR-encoded header as associated data; verify tests cover round trip, wrong passphrase, tampered ciphertext, tampered header (KDF params), unknown section ignored, newer version refused, missing format marker refused, and two exports differing
- [x] 5.2 Register the `identity` section exporter/importer; implement all-or-nothing import (decrypt + validate first, SQLite transaction, seed write, rollback on failure); verify tests with mocked storage show a failing seed write leaves the prior identity intact
- [x] 5.3 Build the export UI in Profile (passphrase + confirm, 12-char minimum, unrecoverable-passphrase warning, progress while deriving) writing to cache, opening `expo-sharing`, then deleting the temp file; verify manually on iOS and Android that the share sheet receives a `.samizdat-backup` file
- [x] 5.4 Build the import UI reachable from onboarding and Profile (`expo-document-picker`, passphrase, replace-identity confirmation when an ID exists, spec'd error messages); verify manually that a backup exported on one device restores the same name and fingerprint on a fresh install of another
- [x] 5.5 Benchmark scrypt N=2^17 on the lowest-end available Android device; if derivation exceeds ~5 s or fails, set the default to N=2^16 and record the result in design.md; verify by timing export on that device

## 6. Integration checks

- [x] 6.1 Run `npm run lint`, `npx tsc --noEmit` and `npm test`; verify all pass
- [x] 6.2 With the device in airplane mode, run the full create → rename → export → reinstall → import flow on iOS and Android; verify each step works and the fingerprint survives the round trip
- [x] 6.3 Monitor device traffic (proxy or OS network log) during the flow on a release build; verify no outbound requests from the app
