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
| `recruit-rule` | Recruit: use your Energy action to trade 3 of a kind or a same-suit straight of 3 number cards for a face card from your deck | Completed |

## Next: hand-to-hand play — Planned

Goal: give players a reason to go out and find each other. The cards you can play spread only by meeting other players in person, the way samizdat spread through carbon copies passed hand to hand. Applied in this order. The OpenSpec changes are not written yet.

| Order | Change | Delivers | Status |
|---|---|---|---|
| 1 | `signed-set-authorship` | A set carries its author's public key. The author's key signs releases, so the app can tell the real author from anyone else | Planned |
| 2 | `starter-decks` | Every new player gets the same fixed starter deck (or picks from a few fixed ones), so they can duel on day one. Starter cards have no lineage and can't be copied. Nothing is random, so a new ID gains nothing | Planned |
| 3 | `held-cards-and-lineage` | Separates *knowing* a set (the zip, which still spreads freely) from *holding* its cards. Held cards are signed copies, each with a lineage of who passed it to whom and its generation. The deck builder uses only held cards and starter cards | Planned |
| 4 | `author-originals` | The set author issues generation-zero copies in person, signed to a specific player's fingerprint, with a print run the author chooses for each card | Planned |
| 5 | `carbon-copies` | After a settled duel, a player copies one card from the opponent's deck as a signed next-generation copy. Later generations can look visibly fainter | Planned |

Later in this direction, not ordered:

- **Titles:** a named title held by one player. A player takes it by beating the holder, and its history of holders is signed into both players' ledgers.
- **Dead drops:** printable signed QR leaflets that players leave in real places. Scanning one gives a fragment, and duelling the leaflet's author later gives a bonus.
- **Your web:** the ledger shown as people you've met, counting distinct opponents rather than wins, with friend-of-a-friend hints exchanged during duels.
- **Gatherings:** one phone hosts a meeting that attendees scan into, with quick formats such as a gauntlet or king of the hill.
- **Every player is an origin:** each player is generation zero of one card, chosen from their key. Prestige comes from how far copies of it reach through other people, not from holding it. Add this only if author-issued originals seed too slowly.

Constraints for every change in this direction:

- **Fake players:** IDs are free and the app is offline, so a lone player with two phones can't be stopped. Value must come from other people (lineage, reach, title history), never from anything one person can collect alone.
- **QR size:** lineage and history grow over time. Send hashes and the last few hops, not full chains.

## Open decisions

Questions we've chosen to leave for later. Resolve each before the step that needs it.

- **Backup key derivation speed (before first release).** Exporting or importing a backup takes about 90 s on a Pixel 9a, because scrypt runs in pure JS. Likely fix: native scrypt (`react-native-quick-crypto`), which means moving from Expo Go to development builds. No format change is needed. See `foundation-and-identity` design, Open Questions.
- **Cards per suit in a set.** Set format v1 only requires every suit to have equal counts.
- **Carbon copy rules (before `carbon-copies`).** Does the winner copy, the loser copy, or both? Can a player copy a card they already hold, to get a lower generation? Must a card be in the copying player's own deck before they can pass it on?

## Decided

Rules decisions already made, applied in the `docs/rules.md` rewrite (step 3).

- **Character default stats:** 0 Attack / 1 Defense. A Character with 0 total Defense is defeated immediately.
- **Energy split:** even cards (2, 4, 6, 8, 10) give +1 Attack and odd cards (3, 5, 7, 9) give +1 Defense, so a fully built column with its Ace reaches 6 / 6. Revisit after playtesting if games feel too swingy.

## Candidates

Ideas deliberately left out of the MVP. Not committed to and not ordered.

- Upgrading an unconfirmed duel to confirmed later.
- Sharing decks between players outside a duel.
- Exporting an installed set back to a zip, to pass it on.
- Rules translations.
- Tracking Character tiers in the app. Leader HP and Attack/Defense are covered by the Counters (`add-play-counters`).
