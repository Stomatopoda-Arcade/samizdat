# Proposal

## Why

Samizdat has no app yet. Every later feature (set import, deck building, QR duels, the ledger) needs a running app shell and a cryptographic player identity: duel handshakes and match records are signed with the player's key. Building the foundation and identity first gives later changes a stable base and fixes the identity format before any signed data depends on it.

## What Changes

- Scaffold a new Expo (React Native, TypeScript) app named Samizdat in the repository, with the Node version pinned via `.nvmrc`, a GPL-3.0-or-later license, unit testing and local SQLite storage.
- Add the app shell: tab navigation with Library, Decks, Duel, Ledger, Rules and Profile sections. Tabs for features delivered in later changes show a placeholder.
- On first launch, require the user to create a **Samizdat ID**: they enter a display name and the app generates an Ed25519 keypair on the device. The private key never leaves secure storage except inside an encrypted backup.
- Show the Samizdat ID (display name and public key fingerprint) on the Profile tab and let the user edit the display name.
- Add **encrypted backup export and import**: a single versioned file containing the identity (and, once later changes add them, the ledger and other user data), encrypted with a user-chosen passphrase. Importing a backup on a fresh install restores the identity.
- Guarantee the app makes no network requests.

## Capabilities

### New Capabilities
- `app-shell`: App launch, first-run gating, primary navigation sections and the offline-only guarantee.
- `player-identity`: Creating, storing, displaying and editing the player's Samizdat ID and keypair, and signing and verifying data with it.
- `data-backup`: Encrypted, passphrase-protected, versioned export and import of the user's data.

### Modified Capabilities
None. This is the first change.

## Out of Scope

- Universe and set catalogs, set import, card display.
- Deck builder.
- Duel handshake, opponent reference and settlement QR flows.
- Ledger records (the backup format reserves a section for them; no records exist yet).
- Rules viewer content (the tab exists as a placeholder).
- Universe ledgers, points, reward trees and unlocks.
- Multiple identities per device, key rotation and identity revocation.
- Cloud sync or any network-based backup.

## Impact

- New project: `package.json`, Expo config, `app/` routes, `src/` modules, `.nvmrc`, `LICENSE`.
- New dependencies: Expo SDK packages (`expo-router`, `expo-sqlite`, `expo-secure-store`, `expo-crypto`, `expo-file-system`, `expo-document-picker`, `expo-sharing`), `@noble/curves`, `@noble/hashes`, `@noble/ciphers`, `zod`, `zustand`, `jest-expo`.
- The identity key format and the backup file format become compatibility contracts for later changes and for other players' devices.
