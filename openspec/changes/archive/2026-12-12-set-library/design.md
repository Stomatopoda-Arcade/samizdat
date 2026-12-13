# Design

## Context

Builds on `foundation-and-identity`: Expo app, `src/` module layout, SQLite with ordered migrations, deterministic CBOR (`cborg`) and `@noble/hashes`. See proposal.md for motivation and specs/ for behavior. The set format is the first contract third parties will write against, so it has to be stable and documented.

## Goals / Non-Goals

**Goals:**
- One validation implementation shared by the app and the creator CLI, so a set that packs cleanly always imports cleanly.
- Hostile zip files can't damage the device's data or the app.
- Fast library browsing and search over hundreds of cards.

**Non-Goals:**
- Streaming or background import of very large sets. The size caps keep imports to a few seconds.
- Image resizing or caching beyond what React Native's image component already does.

## Decisions

### Manifest shape (format version 1)
```json
{
  "format": "samizdat-set", "formatVersion": 1,
  "id": "demo.underground-press", "version": "1.0.0",
  "name": "...", "description": "...", "authors": ["..."], "license": "CC-BY-SA-4.0",
  "universe": { "id": "demo", "name": "...", "description": "..." },
  "frames": { "spades": "frames/spades.png", "hearts": "...", "diamonds": "...", "clubs": "..." },
  "characters": [{
    "id": "typesetter", "name": "...", "suit": "spades",
    "baseAttack": 0, "baseDefense": 1, "tags": ["..."], "flavor": "...", "image": "art/typesetter.webp",
    "abilities": {
      "tier1": { "name": "...", "text": "..." },
      "tier2": { "name": "...", "text": "..." },
      "tier3": { "name": "...", "text": "..." }
    },
    "leader": { "name": "...", "text": "..." }
  }],
  "aces": [{
    "id": "...", "name": "...", "suit": "hearts",
    "timing": "...", "effect": { "name": "...", "text": "..." },
    "tags": [], "flavor": "...", "image": "..."
  }]
}
```
- **A strict `zod` schema** (`src/sets/schema.ts`) is the single source of truth. Unknown keys are rejected in format version 1 so typos surface. Later fields (such as a reward-tree position) arrive in a later `formatVersion`. Alternative considered: passing unknown keys through. Rejected because silent typos in a creator's file are worse than a clear error.
- `zod`'s built-in JSON Schema export generates `docs/set-format/set.schema.json`, so editors can validate `set.json` as the creator types.
- Validation returns **every error found**, each with its path (`characters[3].abilities.tier2.text`), not just the first. Creators fix everything in one pass.

### Unzip and safety
- **`fflate`** (pure JS, widely used) reads the archive. Entries are listed from the central directory first. Paths and declared sizes are checked against the limits before any data is decompressed, and the running uncompressed total is enforced during decompression, because declared sizes can lie. Alternative considered: `react-native-zip-archive`. Rejected because it's a native module that extracts straight to disk, giving less control before anything is written.
- Only `set.json` and referenced paths are decompressed. Each image type is detected from its first bytes (PNG, JPEG or WebP signature).
- **Atomic install:**
  1. Write files to `documentDirectory/sets/.staging-<uuid>/`.
  2. In one SQLite transaction, replace the set's rows and point them at the final directory.
  3. Rename the staging directory to `sets/<setId>@<hash12>/`, then delete the old version's directory.

  On launch, any leftover `.staging-*` directories and directories not referenced in the database are deleted. Naming the directory after the hash means a failed upgrade never overwrites the live version's files.

### Content hash
- `sha256(cbor([[path, sha256(bytes)], ...]))` over `set.json` plus referenced files, sorted by path, using deterministic CBOR. This makes the hash independent of compression and archive order, as the spec requires. The hex digest is stored, and the first 12 hex characters are shown in the UI.

### Storage model
- Migration 2 adds three tables:
  - `universes(id, name, description)`
  - `sets(id, version, name, universe_id, content_hash, manifest_json, dir, installed_at)`
  - `cards(set_id, card_id, kind, suit, name, tags_text, json)`
- The `cards` table is denormalized for listing and search; `json` holds the full validated card. Search is a `LIKE` match on name and tags. At expected sizes (hundreds to low thousands of cards) full-text search isn't needed.
- Universe name and description come from the **most recently installed** set that declares the universe. That's a simple, predictable rule for when sets disagree.

### Card rendering
- A shared `CardView` component (in `src/ui/card/`) is used by the Library and later by deck and duel reference screens. It shows the suit frame image if present, otherwise a built-in default frame with suit color and symbol, then the art, name, stats and ability blocks. Text renders through plain `<Text>`, so markup is never interpreted.

### Demo set and creator tooling
- The demo set's source lives in `sets/demo/` (manifest plus simple frame images, original content). A build step zips it into `assets/sets/demo.zip`, which is bundled with `expo-asset`. On first run after identity setup, it's installed through the normal importer, which also exercises that code path.
- `scripts/set-pack.ts` (run with `npm run set:pack -- <dir>`) uses the same schema and hashing modules under Node. It validates a folder, prints every error, writes a reproducible zip and prints the content hash.
- `docs/set-format/README.md` documents the format, limits, image guidance (portrait 5:7, for example 750×1050) and how to share sets.

## Risks / Trade-offs

- [Decompressing up to 100 MiB in JS memory on low-end phones] → Limits are checked before decompression, and only referenced files are inflated, one at a time. The caps can be lowered if testing shows memory pressure.
- [Rejecting unknown keys makes format evolution stricter] → Intentional. New fields mean a new `formatVersion`, and the app accepts every version up to the one it supports.
- [Universe metadata can change when another set is installed] → Accepted. It's cosmetic; universe identity is its id.
- [Reading a picked file as base64 then converting to bytes doubles memory briefly] → Use `expo-file-system`'s byte-array file API where available. Otherwise accept it, since the cap is 50 MiB.

## Open Questions

- The exact demo set content (names, ability text, art style). This doesn't affect the format or the code paths.
