# Tasks

## 1. Protocol (pure)

- [x] 1.1 Implement the payload envelope codec (`SZ1:` prefix, base64url, CBOR `{t, v, b, s}`, per-type signing domain) with typed errors (not-samizdat, newer-version, bad-signature, malformed); verify unit tests for each error and a round trip of each type
- [x] 1.2 Implement offer and accept builders and parsers (indexed set list, 16-byte set hashes, fixed nine-slot order, fresh 16-byte nonce, `offerHash`) and the duel id derivation; verify tests show both sides derive the same id, the nonce differs per offer, a self-signed offer is rejected, and an accept for another offer is rejected
- [x] 1.3 Implement result and countersign builders and parsers with checks (duel id matches, scanner is the named loser, countersign matches our result hash, signed by the opponent's key); verify tests for confirm, wrong duel, both-claim-win and a foreign countersign
- [x] 1.4 Implement set comparison (same, different version or content, not installed) from an offer's set list against installed sets; verify unit tests for all three outcomes
- [x] 1.5 Write an end-to-end protocol test simulating two phones through handshake and settlement; verify both produce the same duel id and matching confirmed entries
- [x] 1.6 Measure encoded size for a typical deck and the worst case under set-format limits, and record the numbers in design.md; verify the single-set worst case stays under 1.2 KB of QR text and renders as a QR at level M
- [x] 1.7 Restrict offers and accepts to single-set decks: builders refuse a deck using more than one set, parsers reject a payload listing more than one set as malformed, and a helper tells whether a deck is single-set; verify unit tests for each, and that two different sets still complete a handshake

## 2. Ledger

- [x] 2.1 Add SQLite migration 4 (`active_duel`, `ledger_entries` with `duel_id UNIQUE`); verify migration tests from v3
- [x] 2.2 Implement transactional append (canonical CBOR body, hash, prev link with a zero genesis, owner signature, denormalized columns); verify tests for chaining, duplicate-duel rejection and concurrent append ordering
- [x] 2.3 Implement `verifyLedger` (hash, prev link, owner signature, result and countersign signatures on confirmed entries, denormalized columns match the body), reporting the first failure; verify tests that tamper with the body, a column, a signature and the link each fail at the right entry
- [x] 2.4 Implement totals queries; verify the spec's mixed-history example yields 3, 2 and 2
- [x] 2.5 Register the `ledger` backup section; verify a backup round-trip test followed by `verifyLedger` passes

## 3. Duel state and session

- [x] 3.1 Implement the duel state machine with persistence to `active_duel` (hosting, active, awaiting-countersign, confirming, idle) and frozen deck snapshots; verify unit tests for every transition, including abandon (no entry) and record-unconfirmed (entry)
- [x] 3.2 Build the QR display component (level M with L fallback, brightness hint) and the scanner screen (`expo-camera`, QR-only, permission request and denied state pointing to Settings, inline errors that keep scanning); verify manually on iOS and Android including permission denial
- [x] 3.3 Build the idle Duel tab (Host and Join with a picker where only complete single-set decks are selectable, and mixed-set decks are shown as unavailable with the reason) and the host and join flows; verify manually with two phones that the handshake completes and cancelling leaves the Duel tab idle
- [x] 3.4 Build the active duel screen (opponent name, fingerprint, duel id, set warnings, You/Opponent switch over `DeckReference` with unavailable-card slots, keep-awake, show accept code, abandon); verify manually that it survives an app restart and that editing your own deck mid-duel doesn't change the duel view

## 4. Settlement and ledger UI

- [x] 4.1 Build settlement screens: winner "I won" → result QR → scan countersign; loser scan result → confirm or decline → countersign QR; record unconfirmed (won or lost) with confirmation; verify manually with two phones for a confirmed duel, a declined result and an unconfirmed win
- [x] 4.2 Build the Ledger tab: totals, newest-first history (date, opponent and fingerprint, outcome, status), entry detail with decks by name or reference and set versions, and "show countersignature" on confirmed losses; verify manually that a winner who missed the scan completes using the re-shown code
- [x] 4.3 Add the "verify ledger" action with success (entry count) and failure (entry and reason) results; verify manually on an intact ledger and on a debug build with a hand-edited entry

## 5. Integration checks

- [x] 5.1 Run lint, typecheck and tests; verify all pass
- [x] 5.2 With two phones (one iOS, one Android) in airplane mode, run: handshake with identical sets → confirmed settlement; handshake where one phone lacks a set → unconfirmed result; then export a backup, restore it on a fresh install and verify the ledger; verify every step matches the specs
- [x] 5.3 Update the README with a "How a duel works in the app" section; verify the documented steps match the built flow
- [x] 5.4 Change the free-play definition to single-set decks in `docs/rules.md` (and rebuild `assets/rules/rules.json`), `docs/set-format/README.md` and the project context in `openspec/config.yaml`; verify the rules build test checks the new wording
