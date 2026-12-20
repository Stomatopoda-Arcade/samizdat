# Spec Delta

## MODIFIED Requirements

### Requirement: Turn quick reference
The Rules tab SHALL provide a quick reference summarizing the turn sequence (Ready, Draw, Main 1, Combat, Main 2, with the once-per-turn actions shared across both Main phases) and combat resolution in a single screen.

#### Scenario: Open quick reference
- **WHEN** the user opens the quick reference
- **THEN** the turn phases and their once-per-turn limits are shown on one screen

#### Scenario: Both Main phases shown
- **WHEN** the user opens the quick reference
- **THEN** it shows Main 1 before Combat and Main 2 after Combat

#### Scenario: Actions named in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it lists 1 Energy action and 1 Character action, and doesn't call them plays

#### Scenario: Recruit in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it lists Recruit as a use of the Energy action, with 3 of a kind and a same-suit straight of 3 as the combinations that qualify

## ADDED Requirements

### Requirement: Recruit uses the Energy action
The bundled rules SHALL state that a player may Recruit during their own Main phase, that recruiting uses that turn's Energy action, and that only the turn's Energy action can be used to recruit, not extra Energy plays granted by an ability.

#### Scenario: Recruit and play Energy
- **WHEN** a player who recruited in Main 1 looks up whether they can play a number card as Energy in Main 2
- **THEN** the rules state they can't, because recruiting used their Energy action

#### Scenario: Recruit and summon in the same turn
- **WHEN** a player looks up whether they can summon the face card they just recruited
- **THEN** the rules state they can, using their Character action that turn

#### Scenario: Extra Energy plays
- **WHEN** a player with extra Energy plays from an ability looks up whether they can recruit with one of them
- **THEN** the rules state they can't

#### Scenario: Recruit after playing an Ace
- **WHEN** a player who played an Ace this turn looks up whether they can recruit
- **THEN** the rules state they can't, because the Ace used their Energy action

### Requirement: Recruit combinations
The bundled rules SHALL state that recruiting needs 3 number cards (2–10), taken from the player's hand, their Energy rows, or both, that form either 3 of a kind (3 cards of the same rank) or a straight (3 cards of the same suit with consecutive ranks).

#### Scenario: Mixing hand and field
- **WHEN** a player looks up whether they can recruit with two 7s from their hand and a 7 from an Energy row
- **THEN** the rules state they can

#### Scenario: Same-suit straight
- **WHEN** a player looks up whether a 4, 5 and 6 of Hearts can be used to recruit
- **THEN** the rules state they can, as a straight

#### Scenario: Mixed-suit straight
- **WHEN** a player looks up whether a 4 of Hearts, 5 of Spades and 6 of Hearts can be used to recruit
- **THEN** the rules state they can't, because a straight's cards must all share a suit

#### Scenario: Pair
- **WHEN** a player looks up whether two cards of the same rank can be used to recruit
- **THEN** the rules state they can't, because recruiting needs 3 cards

### Requirement: Recruit excludes Aces and face cards
The bundled rules SHALL state that Aces in hand, spent Aces and face cards (J, Q, K) can't be used to recruit.

#### Scenario: Spent Ace in a straight
- **WHEN** a player looks up whether a spent Ace, a 2 and a 3 of the same suit can be used to recruit
- **THEN** the rules state they can't, because Aces can't be used to recruit

#### Scenario: Face cards as 3 of a kind
- **WHEN** a player looks up whether three Kings can be used to recruit
- **THEN** the rules state they can't, because only number cards can be used to recruit

### Requirement: Recruit search
The bundled rules SHALL state that after revealing the 3 cards, the player searches their deck for one face card, reveals it and puts it in their hand, then puts the 3 revealed cards into their deck and shuffles it once. For 3 of a kind the face card is of one of the 3 cards' suits. For a straight it can be of any suit.

#### Scenario: 3 of a kind search
- **WHEN** a player recruits with the 8 of Spades, 8 of Hearts and 8 of Clubs
- **THEN** the rules state they may search for a face card of Spades, Hearts or Clubs, but not Diamonds

#### Scenario: Straight search
- **WHEN** a player recruits with the 3, 4 and 5 of Diamonds
- **THEN** the rules state they may search for a face card of any suit

#### Scenario: Only face cards
- **WHEN** a player looks up whether they can recruit an Ace or a number card
- **THEN** the rules state they can search only for a face card (J, Q, K)

#### Scenario: Both cards revealed
- **WHEN** a player recruits
- **THEN** the rules state they reveal the 3 cards they use and the face card they find to their opponent

#### Scenario: One shuffle
- **WHEN** a player looks up when to shuffle during a recruit
- **THEN** the rules state they shuffle once, after the search, with the 3 revealed cards put into the deck

### Requirement: Recruit with no match
The bundled rules SHALL state that a player may recruit even if no matching face card is left in their deck; the 3 cards are still shuffled in and the player finds nothing.

#### Scenario: No face card left
- **WHEN** a player recruits with a straight and their deck has no face cards left
- **THEN** the rules state the player finds nothing, and the 3 cards are still shuffled into the deck

### Requirement: Recruiting is not playing an Energy card
The bundled rules SHALL state that recruiting doesn't count as playing an Energy card, and that Energy cards taken from an Energy row to recruit stop giving their stats as soon as they leave it.

#### Scenario: Play-Energy trigger
- **WHEN** a player with an ability that triggers "when you play an Energy card" recruits
- **THEN** the rules state the ability doesn't trigger

#### Scenario: Stats from field cards
- **WHEN** a player recruits with the 2 and 4 of Spades from their Spades Energy row and a third card
- **THEN** the rules state their Spades Character loses the +2 Attack those cards gave
