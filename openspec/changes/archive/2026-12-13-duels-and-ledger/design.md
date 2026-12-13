# Design

## Context

Builds on:
- `foundation-and-identity`: Ed25519 signing over domain-separated deterministic CBOR, fingerprints, the backup section registry.
- `set-library`: card references and set content hashes.
- `deck-builder-and-rules`: `evaluateDeck` and the `DeckReference` component.

See proposal.md for motivation and specs/ for behavior. The QR payloads and ledger entries are read by other players' app versions, so their formats are long-lived contracts.

## Goals / Non-Goals

**Goals:**
- The whole protocol is pure functions over bytes. An end-to-end test can then run two simulated phones through handshake and settlement with no UI or camera.
- Payloads stay small enough to scan reliably from one phone screen to another.
- Every rejection the specs call for is a typed error with a clear message.

**Non-Goals:**
- Protection against a dishonest player editing their own device, or against one player grinding nonces to influence the duel id. Neither matters without stakes.
- Animated or multi-part QR codes.

## Decisions

### Payload envelope
- Every QR carries the text `SZ1:` followed by the base64url encoding (`@scure/base`) of CBOR `{t: <type>, v: 1, b: <body>, s: <sig>}`. The types are `offer`, `accept`, `result` and `countersign`.
  - The signature covers `cbor(["samizdat/v1/duel-<type>", body])`, so a signature for one type can never be valid as another.
  - The `SZ1:` prefix lets the scanner reject non-Samizdat codes before decoding.
  - A `v` higher than the app supports produces an "update the app" error.
- Alternative considered: Base45 in QR alphanumeric mode, which is about 20% denser. Rejected because it needs a less-established dependency, and the payloads below already fit easily.

### Single-set duel decks
- In free play, a deck can be used in a duel only if all nine of its cards come from one set. The two players' sets may differ, including across universes. The deck builder still saves decks that mix sets; the duel deck picker lists them as unavailable with the reason.
- Why: payload size. Measured during implementation, an accept for a deck at the set-format limits (64-character set id and version, 32-character card ids, a 32-character display name of 4-byte characters) is:

  | Deck | Offer | Accept | QR (accept) |
  |---|---|---|---|
  | Typical (demo-sized ids) | 392 B / 527 chars | 437 B / 587 chars | v19 at M, v17 at L |
  | One set, every field at its limit | 764 B / 1,023 chars | 809 B / 1,083 chars | v27 at M, v23 at L |
  | Nine sets, every field at its limit | 1,964 B / 2,623 chars | 2,009 B / 2,683 chars | doesn't fit at M; v38 at L |

  With mixed decks the worst case needed a QR at version 38, too dense to scan reliably from one phone screen to another. With single-set decks every payload stays under 1.2 KB, so codes render at level M.
- Alternatives considered: refusing only decks whose payload exceeds a budget (an unpredictable rule for players); Base45 in alphanumeric mode (about 20% denser, still version 35 or so at L); tightening the set-format id and version limits (a breaking change to the set format).
- Universe play, planned for later, can relax or replace this rule with its own payload version.

### Payload bodies
- **offer:** `{pk, name, nonce(16B), sets: [[setId, version, hash16]], deck: [[setIdx, cardId] × 9]}`. Deck slot order is fixed: Leader, then the Spades, Hearts, Diamonds and Clubs Characters, then the Spades, Hearts, Diamonds and Clubs Aces. Set hashes are truncated to 16 bytes, which is plenty for an equality check. In `v: 1`, `sets` holds exactly one entry and every `setIdx` is 0; parsers reject any other count as malformed. The list form is kept so a later payload version can allow more than one set without changing the body's shape. Sizes are in the table above.
- **accept:** the same fields as the offer, plus `offerHash = sha256(offer QR bytes)`.
- **result:** `{duelId, winner: pk, loser: pk, ts}`. The timestamp is informational only, since phone clocks can't be trusted.
- **countersign:** `{resultHash}`, signed by the loser. The winner verifies it with the loser's public key from the handshake.
- **duel id:** `sha256(cbor(["samizdat/v1/duel-id", offerBytes, acceptBytes]))`, first 16 bytes. Displayed in base32 groups, like fingerprints. Both phones hold both payloads, so both compute the same value, and both nonces feed into it.
- QR codes are drawn with `react-native-qrcode-svg` at error-correction level M, falling back to L for payloads over 1.2 KB. With single-set decks no `v: 1` payload reaches that size; the fallback stays as a safeguard. Scanning uses `expo-camera`'s `CameraView` with QR-only scanner settings, plus a camera-permission flow that points to Settings if access is denied.

### Duel state machine
- `src/duel/machine.ts` defines the states: `idle → hosting(offer) → active` for the host and `idle → active(accept)` for the joiner. From `active`, the winner moves to `awaiting-countersign(result)` and then `idle`, writing a ledger entry. The loser moves through `confirming(result)` and then `idle`, writing a ledger entry and showing the countersign QR. `active` can also move to `idle` by abandoning (no entry) or by recording unconfirmed (entry written).
- Migration 4 adds a single-row `active_duel` table holding the state, role, the raw offer, accept and result bytes, and a frozen snapshot of both decks: references plus set ids, versions and hashes. Persisting the raw bytes means a restart never loses information needed to re-show a code or verify a scan.
- "Frozen" decks store references, not card text. Card text is resolved from installed sets when the screen renders. If the user removes a set mid-duel, the slot shows as missing, which matches how decks behave elsewhere.
- Opponent decks are checked with `evaluateDeck` for display only. An invalid opponent deck produces a warning, not a rejection, consistent with free play's honor system.

### Ledger
- Migration 4 also adds `ledger_entries(seq PK, duel_id UNIQUE, body BLOB, hash, prev_hash, owner_sig, outcome, status, opponent_pk, opponent_name, recorded_at)`.
  - `body` is the canonical CBOR entry: `{v:1, seq, prev, mode:"free-play", universe:null, duelId, outcome, status, me, opponent:{pk,name}, decks:{mine,theirs}, sets:{mine,theirs}, offer, accept, result?, countersign?, recordedAt}`.
  - `hash = sha256(body)`, and `owner_sig = sign("samizdat/v1/ledger-entry", hash)`.
  - The genesis `prev` is 32 zero bytes.
  - The other columns are a denormalized copy for listing and totals.
- `duel_id UNIQUE` enforces one entry per duel. Appends run in a transaction that reads the current head, so `seq` and `prev` can't race.
- `verifyLedger()` walks entries in order:
  1. Recomputes each hash and checks the `prev` link.
  2. Verifies the owner signature.
  3. For confirmed entries, verifies the winner's result signature and the loser's countersignature against the embedded payloads.
  4. Checks that the denormalized columns match the body.

  It stops at the first failure and reports the reason. Step 4 is how an outcome edited directly in the database is caught.
- The `ledger` backup section exports bodies, hashes and signatures as they are. After restore, `verifyLedger` passes because the identity is restored alongside the ledger.
- Totals are SQL counts over the denormalized columns: wins (confirmed, win), losses (confirmed, loss) and unconfirmed (any outcome).

### UI
- **Duel tab (idle):** Host and Join actions, which open a deck picker limited to complete decks.
- **Duel tab (active):** a header with the opponent's name and fingerprint and the duel id, set warnings, a You/Opponent switch over `DeckReference`, an overflow menu (show accept code, abandon, record unconfirmed), and a "Report result → I won / Scan result" action. `expo-keep-awake` is active while the tab is focused.
- **Ledger tab:** totals header, a newest-first list, the entry detail screen (with "show countersignature" on confirmed losses), and a "verify ledger" action.

## Risks / Trade-offs

- [Dense QR codes may scan poorly on low-end cameras or dim screens] → Duel decks are single-set, bodies are kept compact (truncated hashes), and the UI tells players to raise screen brightness. The worst case is 809 bytes (QR version 27 at M); check it scans on real devices.
- [Players who built mixed-set decks can't duel with them] → The picker explains why such decks are unavailable, and the deck builder keeps them so players can copy and adjust them.
- [The joiner considers the duel active before the host scans the accept] → The accept code can be re-shown from the active duel. If the host never scans it, the joiner can abandon.
- [Settlement can end half-done, for example the loser recorded a confirmed loss but the winner never scanned] → The countersign QR can be re-shown from the loser's ledger entry. If the winner gives up, they can record an unconfirmed win.
- [A future change to the payload format would break older apps] → Every payload carries `v`. Newer apps should keep accepting `v:1` and emit it when the other side is older; that's decided in the change that introduces `v:2`.

## Open Questions

None.
