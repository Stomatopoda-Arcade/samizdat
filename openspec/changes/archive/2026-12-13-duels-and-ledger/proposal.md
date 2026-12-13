# Proposal

## Why

The app exists to support real-world duels: before play, both players need to lock in a duel and see each other's Leader and suit abilities. After play, the result needs to be recorded on both phones in a way both players signed, with no internet. This change delivers the QR handshake, the at-the-table duel screen, the QR settlement and the local ledger, completing the MVP.

## What Changes

- **Duel handshake (two scans):**
  1. Player A picks a complete single-set deck and shows a signed offer QR: their Samizdat ID, a nonce, the deck's nine card references and the version and content hash of each set it uses.
  2. Player B picks a deck, scans the offer and shows a signed accept QR that commits to A's offer.
  3. A scans it. Both phones derive the same `duel_id`.

  Mismatched or missing sets are shown as warnings, not blockers.
- **Single-set decks in free play:** a deck can be used in a duel only if all nine of its cards come from one set. The two players' sets may differ, and may come from different universes. The deck builder still saves decks that mix sets, but the duel deck picker shows them as unavailable and says why. This keeps every duel QR code small enough to scan reliably (see design.md). The free-play definition in the bundled rules, the set-format docs and the project context changes to match.
- **Duel session:** while a duel is active, the Duel tab shows both decks in the deck reference layout ("You" and "Opponent"), the opponent's name and fingerprint, and any set warnings. The duel survives app restarts. One duel is active at a time, and it can be abandoned.
- **Duel settlement (two scans):**
  1. The winner shows a signed result QR.
  2. The loser scans it, confirms and shows a countersignature QR.
  3. The winner scans that.

  Both phones then record the duel as confirmed. If either side can't complete the exchange, the player can record the duel as **unconfirmed**.
- **Ledger:**
  - An append-only, hash-chained local record of duels in free play mode, each entry signed by the device owner.
  - The Ledger tab shows totals (wins, losses, unconfirmed), a duel history and entry details.
  - A record can show its countersignature QR again.
  - A "verify ledger" check confirms the chain and every signature.
- The ledger is included in the encrypted backup.

Depends on `foundation-and-identity`, `set-library` and `deck-builder-and-rules`.

## Capabilities

### New Capabilities
- `duel-handshake`: The QR offer and accept exchange that binds two players, their decks and their set versions into a shared duel id.
- `duel-session`: The active duel's at-the-table view of both decks, its lifecycle, persistence and abandonment.
- `duel-settlement`: The QR exchange that produces a result signed by both players, and the unconfirmed fallback.
- `duel-ledger`: The local, append-only, hash-chained record of duels, its totals, history and integrity check.

### Modified Capabilities
- `rules-reference`: The bundled rules define free play as each deck using cards from a single set, instead of allowing a deck to mix sets and universes.

## Out of Scope

- Universe ledgers, points, rewards and unlocks. Entries carry `mode: free-play` and a reserved universe field only.
- Upgrading an unconfirmed entry to confirmed later.
- Draws, multi-player duels and tournaments.
- Deciding who goes first. That happens at the table.
- Tracking HP, turns or in-game state.
- Exchanging duels or ledgers over Bluetooth, NFC or a network.
- Anti-cheat, or detecting a player who edits their own device data.
- Editing or deleting ledger entries.

## Impact

- New modules: `src/duel` (payload codecs, handshake and settlement state machines) and `src/ledger` (chain, verification). New Duel and Ledger tab screens.
- New SQLite migration for the active duel and ledger entries. A `ledger` backup section.
- `docs/rules.md` (and the generated `assets/rules/rules.json`), `docs/set-format/README.md` and the project context in `openspec/config.yaml` change their definition of free play.
- New dependencies: `expo-camera` (QR scanning), `react-native-qrcode-svg` with `react-native-svg` (QR display). `@noble/*`, `cborg`, `@scure/base` and `expo-keep-awake` are reused.
- The QR payload formats and the ledger entry format become compatibility contracts between app versions on different players' phones.
