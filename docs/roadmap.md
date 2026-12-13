# Samizdat Roadmap

The order in which work is planned and applied. No dates: each step starts when the one before it is archived.

Each step is an [OpenSpec](../openspec/) change. To work on one:

1. Review the change in `openspec/changes/<change>/` (proposal, specs, design, tasks).
2. Apply it (implement its tasks).
3. Verify and archive it, which merges its specs into `openspec/specs/`.
4. Move on to the next step.

## Phase 1: MVP (free play)

Apply these strictly in this order. Each one depends on everything above it.

| Order | Change | Delivers | Status |
|---|---|---|---|
| 1 | `foundation-and-identity` | Expo app scaffold, tab shell, offline guarantee, Samizdat ID (Ed25519), encrypted backup export and import | Archived |
| 2 | `set-library` | Set zip format v1, safe import, upgrade and removal, Library tab, card search, bundled demo set, set-creator docs and `set:pack` script | Planned |
| 3 | `deck-builder-and-rules` | Singleton deck builder, at-the-table deck reference, Rules tab built from a rewritten `docs/rules.md` | Planned |
| 4 | `duels-and-ledger` | QR duel handshake, duel session (both decks), QR settlement with unconfirmed fallback, hash-chained ledger and verification | Planned |

The MVP is done when all four are archived and a full two-phone duel works in airplane mode, from handshake through settlement to a ledger verified after a backup restore.

## Phase 2: Universe play

Planned, not yet specified. Order is provisional.

| Order | Feature | Notes |
|---|---|---|
| 5 | Universe ledgers and points | Duels where both decks come from one universe count toward that universe's ledger and earn points. Points can only be spent in the universe that earned them. Free play stays as it is. Uses the ledger's reserved `mode` and `universe` fields. |
| 6 | Reward trees and unlocks | Four trees per set, one per suit, with fixed tier and unlock rules shared by every set. Set creators only choose where cards sit. Needs set format v2 (tree placement) and card ownership in the deck builder for universe play. |

## Open decisions

Questions we've chosen to leave for later. Resolve each before the step that needs it.

- **Backup key derivation speed (before first release).** Exporting or importing a backup takes about 90 s on a Pixel 9a, because scrypt runs in pure JS. Likely fix: native scrypt (`react-native-quick-crypto`), which means moving from Expo Go to development builds. No format change is needed. See `foundation-and-identity` design, Open Questions.
- **Cards per suit in a set.** Set format v1 only requires every suit to have equal counts. A fixed number may come with reward trees (step 6).

## Decided

Rules decisions already made, applied in the `docs/rules.md` rewrite (step 3).

- **Character default stats:** 0 Attack / 1 Defense. A Character with 0 total Defense is defeated immediately.
- **Energy split:** even cards (2, 4, 6, 8, 10) give +1 Attack and odd cards (3, 5, 7, 9) give +1 Defense, so a fully built column with its Ace reaches 6 / 6. Revisit after playtesting if games feel too swingy.

## Candidates

Ideas deliberately left out of the MVP. Not committed to and not ordered.

- Upgrading an unconfirmed duel to confirmed later.
- Sharing decks between players outside a duel.
- Exporting an installed set back to a zip, to pass it on.
- Signed set authorship.
- Rules translations.
- Tracking in-game state (HP, tiers) in the app.
