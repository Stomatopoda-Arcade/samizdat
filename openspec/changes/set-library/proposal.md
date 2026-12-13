# Proposal

## Why

Samizdat cards exist only as data that players and set creators supply. Before anyone can build a deck or show an opponent their abilities, the app needs a defined set format, a safe way to install sets shared as zip files, and a library to browse universes, sets and cards. The set format also becomes the contract for every community set creator, so it has to be pinned down early.

## What Changes

- Define the **Samizdat set format, version 1**: a zip file containing a `set.json` manifest plus optional card frame and card art images. The manifest declares the set's identity and version, the universe it belongs to, and its Characters and Aces.
- Character cards carry a suit, optional base Attack/Defense (default 0 Attack / 1 Defense), three tiered abilities, a leader ability, tags and flavor text. Ace cards carry a suit, an effect and timing text, tags and flavor text.
- Sets must be suit-balanced: every suit has the same number of Characters, and every suit has the same number of Aces.
- Each installed set has a **content hash** that doesn't depend on how the zip was packed. Other devices use it to confirm they have the identical set.
- **Set import**: pick a zip from device storage, validate it fully, and install, upgrade or replace it. Malformed or malicious archives are rejected safely.
- **Library tab**: browse universes, the sets in each universe and the cards in each set. View full card details with frame and art, and search cards by name or tag across all installed sets.
- Remove an installed set.
- Ship a bundled **demo set** so the app is usable out of the box. Publish set-format documentation, a JSON Schema and a validate-and-pack script for set creators.

Depends on `foundation-and-identity` (app shell, storage).

## Capabilities

### New Capabilities
- `set-format`: The versioned set file format, card data model, validation rules and content hash that every set and every device must agree on.
- `set-import`: Installing, upgrading, replacing and removing sets from zip files on the device, including safety limits.
- `card-library`: Browsing and searching installed universes, sets and cards, and viewing card details.

### Modified Capabilities
None.

## Out of Scope

- Deck building, duels, ledger (later changes).
- Reward trees, unlock state and card ownership: every installed card is usable.
- Downloading sets from the internet or any in-app set store. Sets arrive as files only (AirDrop, Nearby Share, messaging, file managers).
- Signed or verified set authorship.
- Rich text or markup in card text.
- An in-app set editor.
- Exporting installed sets back out as zips.

## Impact

- New modules for set parsing, validation, hashing and installation, plus Library routes.
- New SQLite migrations for universes, sets and cards. Set assets are stored under the app's document directory.
- New dependencies: `fflate` (unzip), `expo-asset` (bundled demo set). Existing `zod`, `@noble/hashes`, `cborg` and `expo-document-picker` are reused.
- New creator-facing docs in `docs/set-format/` (spec, JSON Schema, example set) and an `npm run set:pack` script.
- The set format, card reference form (`setId/cardId`) and content hash become compatibility contracts for decks and duel QR payloads.
