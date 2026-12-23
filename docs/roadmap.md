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

Goal: give players a reason to go out and find each other. The cards you can play spread only by meeting other players in person, the way samizdat spread through carbon copies passed hand to hand. Applied in this order. Each step's OpenSpec change is written when the step is next.

| Order | Change | Delivers | Status |
|---|---|---|---|
| 1 | `in-app-set-builder` | Players build a set inside the app: universe, Characters, Aces, abilities, stats, art and frames, checked against the set format as they go. The app exports each release as an unsigned set zip to pass on, and the PDF print sheet of any installed set, so a set author needs no computer or `set:pack` | Completed |
| 2 | `signed-set-authorship` | A set carries its author's public key. The author's key signs releases, both from the in-app builder and from `set:pack`, so the app can tell the real author from anyone else | Planned |
| 3 | `starter-set` | One starter set comes with the app, and every player can use all of its cards. New players build their first decks from it in the deck builder, so they can duel on day one. Starter cards have no lineage and can't be copied. Every player gets the same cards, so a new ID gains nothing | Planned |
| 4 | `held-cards-and-lineage` | Separates *knowing* a set (the zip, which still spreads freely) from *holding* its cards. Held cards are signed copies, each with its generation and the signed result of the duel it was copied in. Each card's generation goes inside the signed offer and accept, and every ledger entry keeps the raw signed offer and accept, so the opponent's own signature covers the cards and generations they played. The deck builder uses only held cards and the starter set | Planned |
| 5 | `author-originals` | The set author issues generation-zero copies in person, signed to a specific player's fingerprint, with a print run the author chooses for each card | Planned |
| 6 | `carbon-copies` | After a settled duel, a player copies the opponent's whole deck (all 9 cards) as signed next-generation copies, so they can play the set straight away. Only confirmed duels give copies: an unconfirmed duel lacks the loser's signature. The copy needs no new QR data. In the handshake each player signs their own deck, both players sign the result, and the confirmed duel's ledger entry is the proof of where the copies came from. Starting a set is easy; finding its last cards means meeting the players whose decks hold them. Later generations can look visibly fainter | Planned |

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
- **Carbon copy rules (before `carbon-copies`).** Does the winner copy, the loser copy, or both? Can a player copy a card they already hold, to get a lower generation? Must a card be in the copying player's own deck before they can pass it on?

## Decided

Rules decisions already made. The first two were applied in the `docs/rules.md` rewrite (step 3).

- **Character default stats:** 0 Attack / 1 Defense. A Character with 0 total Defense is defeated immediately.
- **Energy split:** even cards (2, 4, 6, 8, 10) give +1 Attack and odd cards (3, 5, 7, 9) give +1 Defense, so a fully built column with its Ace reaches 6 / 6. Revisit after playtesting if games feel too swingy.
- **Set size:** a set has at most 8 Characters and 8 Aces per suit, 64 cards in all, with equal counts in every suit. A deck holds one Character and one Ace of each suit, and `carbon-copies` copies a whole deck, so an author can seed every card of a set in 8 duels. Set format v1 only requires equal counts per suit: add the limit before `carbon-copies`, and enforce it in `in-app-set-builder`.
- **Proof of a copy:** a copy is backed only by the duel it came from: the result signed by both players, plus the opponent's signed offer or accept, which lists their cards and generations. The duel id is derived from the offer and accept, which ties that deck to the result. Both are kept in the copying player's ledger. Earlier hops are not kept or checked, so forgery by a player with several IDs is accepted. The handshake adds only each card's generation (about 9 bytes for a deck), so a deck can mix cards from any number of sources and still fit in one QR.
- **Generation cap:** 255, the most one byte holds. The author's originals are generation 0, and each copy is one generation higher, up to 255. Copies of a generation-255 card are also generation 255. The cap only limits the number: cards can be copied without limit.
- **Fading:** later generations fade the card's art, frame and suit color along a curve from 100% at generation 0 to 50% at generation 255: opacity = 100% − 6.25% × log2(generation + 1). Each doubling of the generation fades the card by the same amount, so early generations are clearly different and the fade continues all the way to the cap (gen 1: 94%, gen 3: 88%, gen 7: 81%, gen 15: 75%, gen 63: 63%, gen 255: 50%). Main text fades to no less than 60% and secondary text does not fade, so ability text stays readable (WCAG AA, 4.5:1, in light mode). Fade each layer separately rather than the whole card.

## Candidates

Ideas deliberately left out of the MVP. Not committed to and not ordered.

- Upgrading an unconfirmed duel to confirmed later.
- Sharing decks between players outside a duel.
- Exporting an installed set by another author back to a zip, to pass it on. Sets you build yourself are exported by `in-app-set-builder`.
- Rules translations.
- Tracking Character tiers in the app. Leader HP and Attack/Defense are covered by the Counters (`add-play-counters`).
