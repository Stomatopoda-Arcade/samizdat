# Samizdat Roadmap

The order in which work is planned and applied. No dates: each step starts when the one before it is archived.

Each step is an [OpenSpec](../openspec/) change. To work on one:

1. Review the change in `openspec/changes/<change>/` (proposal, specs, design, tasks).
2. Apply it (implement its tasks).
3. Verify and archive it, which merges its specs into `openspec/specs/`.
4. Move on to the next step.

## MVP (free play) — Complete

Applied in this order. Each one depends on everything above it.

| Order | Change | Delivers | Status |
|---|---|---|---|
| 1 | `foundation-and-identity` | Expo app scaffold, tab shell, offline guarantee, Samizdat ID (Ed25519), encrypted backup export and import | Completed |
| 2 | `set-library` | Set zip format v1, safe import, upgrade and removal, Library tab, card search, bundled demo set, set-creator docs and `set:pack` script | Completed |
| 3 | `deck-builder-and-rules` | Singleton deck builder, at-the-table deck reference, Rules tab built from a rewritten `docs/rules.md` | Completed |
| 4 | `duels-and-ledger` | QR duel handshake, duel session (both decks), QR settlement with unconfirmed fallback, hash-chained ledger and verification | Completed |

The MVP is done when all four are archived and a full two-phone duel works in airplane mode, from handshake through settlement to a ledger verified after a backup restore.

## Follow-up changes — Complete

Applied after the MVP, from playtesting and rules review.

| Change | Delivers | Status |
|---|---|---|
| `second-main-phase` | Turn sequence Ready → Draw → Main 1 → Combat → Main 2, with each action once per turn across both Main phases | Completed |
| `opening-hand-and-actions` | Who goes first, 7-card opening hands, mulligan, first player skips their first draw; "plays" renamed to "actions" | Completed |
| `single-set-decks` | Each deck belongs to one set, chosen when it is created; migration for existing decks | Completed |
| `rules-clarifications` | Rules gaps found by reviewing the demo set: HP cap, Ace timing, spent Aces as Energy, combat terms, effect durations, consistent wording | Completed |
| `add-play-counters` | Counters screen in the Duel tab: Leader HP and per-suit Attack/Defense, saved on the device | Completed |

## Open decisions

Questions we've chosen to leave for later. Resolve each before the step that needs it.

- **Backup key derivation speed (before first release).** Exporting or importing a backup takes about 90 s on a Pixel 9a, because scrypt runs in pure JS. Likely fix: native scrypt (`react-native-quick-crypto`), which means moving from Expo Go to development builds. No format change is needed. See `foundation-and-identity` design, Open Questions.
- **Cards per suit in a set.** Set format v1 only requires every suit to have equal counts.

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
- Tracking Character tiers in the app. Leader HP and Attack/Defense are covered by the Counters (`add-play-counters`).
