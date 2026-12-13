# deck-builder Specification

## Purpose

Lets players assemble and maintain decks (a Leader, one Character per suit and one Ace per suit) all from one installed set chosen for the deck, enforcing the set, composition and singleton rules a deck needs to be used in a duel.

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

### Requirement: Deck set
Every deck SHALL belong to one set, of any universe, and all of its cards SHALL come from that set. Creating a deck SHALL require choosing one of the installed sets first; the deck SHALL be created with that set and saved with it. When no sets are installed, the app SHALL NOT create a deck and SHALL say that a set must be installed first.

#### Scenario: Choose a set for a new deck
- **WHEN** the user taps New deck and chooses set `demo.core`
- **THEN** an empty deck belonging to `demo.core` is created and opened

#### Scenario: Cancel set choice
- **WHEN** the user taps New deck and backs out without choosing a set
- **THEN** no deck is created

#### Scenario: No sets installed
- **WHEN** the user taps New deck and no sets are installed
- **THEN** no deck is created, and the app says a set must be installed before building a deck

### Requirement: Only the deck's set in slots
A deck slot SHALL only be filled with a card from the deck's set. Saving a card from any other set into a slot SHALL be refused.

#### Scenario: Card from another set refused
- **WHEN** a card from set `demo.extra` is saved into a slot of a deck belonging to `demo.core`
- **THEN** the save is refused and the slot is unchanged

### Requirement: Change a deck's set
The deck editor SHALL show the deck's set and universe and SHALL let the user change the deck's set to another installed set. If any slot holds a card, the change SHALL require confirmation and SHALL empty every slot; if every slot is empty, it SHALL apply without confirmation.

#### Scenario: Change the set of a deck with cards
- **WHEN** the user changes a deck with filled slots from `demo.core` to `demo.extra` and confirms
- **THEN** the deck belongs to `demo.extra` and all nine slots are empty

#### Scenario: Cancel changing the set
- **WHEN** the user starts changing the set of a deck with filled slots and does not confirm
- **THEN** the deck's set and slots are unchanged

#### Scenario: Change the set of an empty deck
- **WHEN** the user changes the set of a deck whose slots are all empty
- **THEN** the deck belongs to the new set without a confirmation

### Requirement: Cards from another set
A slot holding a card whose set is not the deck's set SHALL be shown as from the wrong set, with its card reference, whether or not that card is installed. The deck SHALL be incomplete until the slot is emptied or refilled. Such slots SHALL NOT be emptied automatically.

#### Scenario: Existing mixed-set deck
- **WHEN** a deck belonging to `demo.core` has its Clubs Character slot holding `demo.extra/mole`
- **THEN** the Clubs slot is shown as from the wrong set with `demo.extra/mole`, and the deck is marked incomplete

#### Scenario: Replace the wrong-set card
- **WHEN** the user refills that slot with a `demo.core` Clubs Character and every other slot is valid
- **THEN** the deck is complete

### Requirement: Deck set not installed
When a deck's set is not installed, the deck SHALL still show its set id, marked as not installed. Its filled slots SHALL show as missing and no cards SHALL be offered for its slots until the set is installed or the deck's set is changed.

#### Scenario: Deck set removed
- **WHEN** the set a deck belongs to is removed
- **THEN** the deck shows that its set is not installed, the picker offers no cards, and the deck is incomplete

#### Scenario: Deck set reinstalled
- **WHEN** that set is installed again
- **THEN** the deck shows the set by name and its slots resolve again

### Requirement: Decks saved before deck sets
A deck saved before decks had a set, whether on the device or in a backup, SHALL be given the set used by the most of its filled slots, ties going to the earliest slot in display order (Leader, then Spades, Hearts, Diamonds, Clubs Characters, then Aces in the same suit order). Its slots SHALL be kept as they were. A deck with no filled slots SHALL have no set until the user chooses one.

#### Scenario: Mixed deck upgraded
- **WHEN** a deck with five `demo.core` cards and four `demo.extra` cards is upgraded
- **THEN** it belongs to `demo.core`, and its four `demo.extra` slots are shown as from the wrong set

#### Scenario: Tie goes to the Leader's set
- **WHEN** a deck with only a `demo.extra` Leader and a `demo.core` Spades Character is upgraded
- **THEN** it belongs to `demo.extra`

#### Scenario: Empty deck without a set
- **WHEN** the user opens a deck that has no set and no cards
- **THEN** the editor asks them to choose a set before any slot can be filled

#### Scenario: Older backup restored
- **WHEN** a backup made before decks had a set is imported
- **THEN** each restored deck gets its set by the same rule, and its slots are as they were in the backup

### Requirement: Drafts and completeness
Decks SHALL be saved as the user edits them, even when incomplete. A deck SHALL be complete only when it has a set and all nine slots hold installed cards from that set that satisfy the composition and singleton rules; only complete decks are eligible for duels.

#### Scenario: Incomplete deck
- **WHEN** a deck has its Clubs Ace slot empty
- **THEN** it is saved, marked incomplete, and the empty slot is indicated

#### Scenario: Complete single-set deck
- **WHEN** all nine slots of a deck belonging to `demo.core` hold installed `demo.core` cards that satisfy the composition and singleton rules
- **THEN** the deck is complete

### Requirement: Cards no longer installed
A deck slot referencing a card whose set was removed, or whose id no longer exists after a set upgrade, SHALL be shown as missing with its card reference, and the deck SHALL be incomplete until the slot is refilled or the card is reinstalled.

#### Scenario: Set removed
- **WHEN** the set providing a deck's Leader is removed
- **THEN** the deck shows the Leader slot as missing `<setId>/<cardId>` and is marked incomplete

#### Scenario: Set reinstalled
- **WHEN** the removed set is installed again with that card id
- **THEN** the slot resolves to the card and the deck is complete again

### Requirement: Manage decks
The Decks tab SHALL list all decks with name, Leader, completeness and the deck's set and universe, and SHALL let the user create, rename, duplicate and delete decks; deletion SHALL require confirmation. A duplicated deck SHALL belong to the same set as the original.

#### Scenario: Duplicate deck
- **WHEN** the user duplicates a deck
- **THEN** a new deck with the same set, the same slots and a distinguishable name is created

#### Scenario: Delete deck
- **WHEN** the user deletes a deck and confirms
- **THEN** the deck is removed from the list

#### Scenario: Deck set shown in list
- **WHEN** the Decks tab lists a deck belonging to `demo.core`
- **THEN** the row shows the name of set `demo.core` and of its universe

### Requirement: Card picker for the deck's set
When filling a slot, the user SHALL be able to browse the eligible cards of the deck's set, search them by name or tag, and view a card's full detail before choosing it. The picker SHALL NOT offer cards from any other set.

#### Scenario: Picker shows only the deck's set
- **WHEN** the user fills a slot of a deck belonging to `demo.core` while `demo.extra` is also installed
- **THEN** only eligible `demo.core` cards are offered

#### Scenario: Search within the set
- **WHEN** the user searches the picker by a tag
- **THEN** only eligible cards of the deck's set with that tag are shown
