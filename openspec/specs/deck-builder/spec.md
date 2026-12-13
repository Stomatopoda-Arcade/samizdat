# deck-builder Specification

## Purpose

Lets players assemble and maintain decks (a Leader, one Character per suit and one Ace per suit) from any installed cards, enforcing the composition and singleton rules a deck needs to be used in a duel.

## Requirements

### Requirement: Deck composition
A deck SHALL have a name (1–40 characters after trimming) and nine slots: one Leader slot holding any Character; one Character slot per suit (Spades, Hearts, Diamonds, Clubs) holding a Character of that suit; and one Ace slot per suit holding an Ace of that suit.

#### Scenario: Suit slot accepts only its suit
- **WHEN** the user fills the Hearts Character slot
- **THEN** only Hearts Characters are offered

#### Scenario: Leader from any suit
- **WHEN** the user fills the Leader slot
- **THEN** Characters of every suit are offered

### Requirement: Singleton decks
A deck SHALL NOT contain the same Character card in more than one slot, including the Leader slot. Cards already used in a deck SHALL NOT be offered for its other slots.

#### Scenario: Leader cannot also be a suit Character
- **WHEN** the Spades slot holds Character `demo.core/typesetter`
- **THEN** that Character is not offered for the Leader slot

#### Scenario: Swapping frees the card
- **WHEN** the user replaces the Leader with a different Character
- **THEN** the previous Leader is offered again for its suit slot

### Requirement: Mixing sets and universes
A deck SHALL be allowed to combine cards from any installed sets and universes.

#### Scenario: Cross-universe deck
- **WHEN** the user picks a Leader from one universe and suit Characters from another
- **THEN** the deck is saved and is complete once all slots are filled

### Requirement: Drafts and completeness
Decks SHALL be saved as the user edits them, even when incomplete. A deck SHALL be complete only when all nine slots hold installed cards that satisfy the composition and singleton rules; only complete decks are eligible for duels.

#### Scenario: Incomplete deck
- **WHEN** a deck has its Clubs Ace slot empty
- **THEN** it is saved, marked incomplete, and the empty slot is indicated

### Requirement: Cards no longer installed
A deck slot referencing a card whose set was removed, or whose id no longer exists after a set upgrade, SHALL be shown as missing with its card reference, and the deck SHALL be incomplete until the slot is refilled or the card is reinstalled.

#### Scenario: Set removed
- **WHEN** the set providing a deck's Leader is removed
- **THEN** the deck shows the Leader slot as missing `<setId>/<cardId>` and is marked incomplete

#### Scenario: Set reinstalled
- **WHEN** the removed set is installed again with that card id
- **THEN** the slot resolves to the card and the deck is complete again

### Requirement: Manage decks
The Decks tab SHALL list all decks with name, Leader, completeness and the universes they use, and SHALL let the user create, rename, duplicate and delete decks; deletion SHALL require confirmation.

#### Scenario: Duplicate deck
- **WHEN** the user duplicates a deck
- **THEN** a new deck with the same slots and a distinguishable name is created

#### Scenario: Delete deck
- **WHEN** the user deletes a deck and confirms
- **THEN** the deck is removed from the list

### Requirement: Card picker
When filling a slot, the user SHALL be able to browse eligible cards filtered by universe and set and search them by name or tag, and view a card's full detail before choosing it.

#### Scenario: Filter picker by universe
- **WHEN** the user filters the picker to one universe
- **THEN** only eligible cards from that universe are shown
