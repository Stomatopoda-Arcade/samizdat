# Proposal

## Why

With sets installed, players need to assemble the loadout they bring to a duel (a Leader, four suit Characters and four Aces) and read it at the table while playing with physical cards. They also need the game rules in the app, available offline, including the clarifications agreed since the original rules draft.

## What Changes

- **Deck builder** in the Decks tab:
  - Create, rename, duplicate and delete decks.
  - A deck has one Leader (any Character), one Character per suit and one Ace per suit.
  - Decks are singleton: no Character appears twice, and that includes the Leader.
  - Cards may come from any installed sets and universes (free play).
  - Incomplete decks can be saved as drafts.
  - Decks whose cards are no longer installed are flagged.
- **Deck reference view**: a large-text, at-the-table layout of a deck. It shows the Leader's leader ability, and each suit column's Character with base stats and Tier 1–3 abilities, along with that suit's Ace. Any card can be tapped for full detail. The screen stays awake while open. The duel change reuses this layout to show the opponent's deck.
- **Rules reference** in the Rules tab: the full Samizdat rules bundled with the app and readable offline, with a table of contents, a turn-sequence quick reference and the rules version.
- **Rules clarifications** folded into the bundled rules text:
  - Base stats are optional and default to 0 Attack / 1 Defense. A Character with 0 total Defense is defeated immediately; otherwise defeat needs damage ≥ total Defense.
  - Even Energy cards give +1 Attack and odd Energy cards give +1 Defense (swapped from the original draft).
  - Playing an Ace uses up the turn's Energy play.
  - Deck composition and the singleton rule.
  - The Leader uses only its leader ability.
  - Duels compare set content hashes, not universe hashes.
  - Free play allows mixing universes.
- Decks are included in the encrypted backup.

Depends on `foundation-and-identity` and `set-library`.

## Capabilities

### New Capabilities
- `deck-builder`: Creating, editing and validating decks under the composition and singleton rules, and handling cards that are no longer installed.
- `deck-reference`: The at-the-table view of a deck's Leader, suit Characters and Aces.
- `rules-reference`: The bundled, versioned game rules and quick reference.

### Modified Capabilities
None. (`data-backup` already requires every user-data section to be exported; decks register as a section without changing that requirement.)

## Out of Scope

- Sharing decks between players (as QR or files) outside of a duel.
- Deck statistics, recommendations or legality beyond the composition and singleton rules.
- Card ownership or unlock limits: every installed card is usable.
- Tracking in-game state (HP, tiers played, energy) in the app.
- Rules translations, and per-universe rule variants.

## Impact

- New SQLite migration for decks. New Decks and Rules routes. The shared `CardView` is reused.
- New `docs/rules.md` as the canonical rules source, replacing `samizdat-rules.md` with cleaned-up text and the clarifications. It's bundled into the app at build time.
- New dependencies: `marked` (Markdown lexer for the rules) and `expo-keep-awake`.
- The deck data model becomes the source of the loadout sent in duel handshakes.
