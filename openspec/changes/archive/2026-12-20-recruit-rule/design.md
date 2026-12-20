# Design

## Context

`docs/rules.md` is the single source of the game rules. `npm run rules:build` turns it into `assets/rules/rules.json`, which the Rules tab renders. Each `##` heading becomes a section, and `## Quick Reference` is the quick reference screen. The rules version is display-only. See proposal.md for why the change is wanted, and `specs/rules-reference/spec.md` for the exact rules the text has to state.

Each suit has 9 number cards (2–10), one Ace and three face cards. Face cards are interchangeable within a suit, because each one just adds a tier, so a recruit search names a suit, not a rank.

## Goals / Non-Goals

**Goals:**
- Recruit is described clearly enough to settle disputes at the table, including how it interacts with the demo set's abilities.

**Non-Goals:**
- Changes to the renderer, the rules build script, the set format or card text.

## Decisions

**Recruit uses the Energy action.** If Recruit were free, a player could fetch the exact face card they need every turn. If it used the Character action, a player would give up this turn's summon to get a face card for next turn, and almost nobody would use it. Using the Energy action means a player gives up 3 cards and that turn's Energy play to get one face card. They can still play that card the same turn with their Character action. Recruiting stops a player from missing a summon, but it never lets them summon faster.

**3 of a kind and same-suit straights, not pairs or mixed-suit straights.** We simulated random sets of number cards to see how often each combination turns up:

| Cards available | Pair | 3 of a kind | Straight, any suits | Straight, one suit |
|---|---|---|---|---|
| 7 (opening hand) | 61% | 5% | 34% | 4% |
| 10 | 88% | 17% | 65% | 13% |
| 14 | 99% | 43% | 89% | 34% |

- **Pairs** turn up in most hands, so recruiting with them would happen almost every turn.
- **Mixed-suit straights** are about 7 times as common as 3 of a kind. With the any-suit reward they would make 3 of a kind pointless.
- **3 of a kind and same-suit straights** are about equally rare from hand (5% and 4%). So the straight gets only a slightly better reward: any suit, against 1 of 3.

The simulation deals cards at random. On the board, Energy rows are sorted by suit, so same-suit straights come together more often there. A field straight means draining one column to build another, which is a fair trade.

**No Aces and no face cards.** If a spent Ace could be shuffled back, a player could draw it and play its event again. That's the biggest exploit risk. Using face cards would mean pulling apart a built-up Character to fetch another. Leaving both out also settles whether an Ace is high or low in a straight: it can't be part of one.

**Recruiting isn't playing an Energy card.** This keeps the demo set's play-Energy triggers (Kitchen Poet, Dock Foreman) from firing on a recruit, which would make recruiting a free extra trigger. For the same reason, the Ace that grants "up to two additional Energy cards this turn" gives extra Energy card plays, not extra recruits. Without that rule, the Ace would allow up to three recruits in a turn.

**Search first, then shuffle once.** The player reveals the 3 cards, searches, then puts the 3 cards into the deck and shuffles. Shuffling them in before the search wouldn't change the result, because the search finds only face cards and the 3 cards are always number cards. It would only add a second shuffle.

**Reveal everything, and allow a recruit that finds nothing.** The game is offline, so revealing is how an opponent can check a recruit. Recruiting with no matching face card left is allowed but finds nothing. That way the rule never needs a "can't recruit" check, and it can't be used just to look through the deck for free.

**Where it goes in `docs/rules.md`.** A `### Recruit` subsection under Turn Sequence, after the list of actions, since recruiting is a use of the Energy action. The Energy action bullet gets one clause pointing to it. The Quick Reference adds a `Recruit:` line under the actions block, keeping the `Label:` style the tests match on.

**Rules version 1.4.0 → 1.5.0.** This adds gameplay, so it gets a minor bump, the same as earlier rules additions.

## Risks / Trade-offs

- [The cost (3 cards and the Energy action) is too high, and nobody recruits] → The first change to try in playtesting is making Recruit not use the Energy action. That is a one-line rules change.
- [Players reach Tier 3 too reliably] → Add a once-per-suit-per-duel limit after playtesting.
- [The Dock Foreman's Energy cards give no stats, so they cost nothing to recruit with] → Accepted. This synergy suits a Leader built around playing Energy, and each Clubs Energy card has already dealt its damage.
- [The Paper Smuggler loses Defense when Diamonds Energy is recruited away] → Intended. That's the cost of recruiting from the board.
- [`rules.json` drifts from `docs/rules.md`] → Regenerate with `npm run rules:build`. The build test checks that the bundle matches.
