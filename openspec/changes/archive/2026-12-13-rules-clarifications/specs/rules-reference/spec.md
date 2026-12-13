# Spec Delta

## MODIFIED Requirements

### Requirement: Agreed rules clarifications
The bundled rules SHALL state that: Aces are played only during your own Main phase and playing an Ace uses that turn's Energy play; a deck is one Leader, one Character per suit and one Ace per suit with no Character repeated, Leader included; the Leader contributes only its leader ability; duels compare set content hashes; in free play each deck uses cards from a single set, from any universe, and the two players' sets may differ.

#### Scenario: Ace timing question
- **WHEN** a player looks up whether an Ace and an Energy card can both be played in one turn
- **THEN** the rules state that playing an Ace uses that turn's Energy play

#### Scenario: No Aces on the opponent's turn
- **WHEN** a player looks up whether they can play an Ace during their opponent's turn
- **THEN** the rules state that Aces are played only during your own Main phase

#### Scenario: Free play deck sets
- **WHEN** a player looks up which cards a free-play duel deck may use
- **THEN** the rules state that all of a deck's cards come from one set, of any universe, and that the opponent may use a different set

### Requirement: Character stats and defeat
The bundled rules SHALL state that Character base Attack/Defense is set per card and defaults to 0 Attack / 1 Defense; that a Character whose total Defense is 0 is defeated immediately; and that otherwise a Character is defeated when it has taken damage greater than or equal to its total Defense this turn.

#### Scenario: Default stats
- **WHEN** a player looks up a Character's stats when its card gives none
- **THEN** the rules state it has 0 Attack and 1 Defense

#### Scenario: Zero-Defense Character
- **WHEN** a player looks up what happens to a Character summoned with 0 total Defense
- **THEN** the rules state it is defeated immediately

#### Scenario: Zero damage
- **WHEN** a Character with 1 or more total Defense is blocked by a Character with 0 Attack
- **THEN** the rules state it takes no damage and is not defeated

## ADDED Requirements

### Requirement: Leader HP cap
The bundled rules SHALL state that a Leader can't have more than 20 HP, and that HP gained beyond 20 is lost.

#### Scenario: Healing at full HP
- **WHEN** a player looks up what happens when their Leader at 20 HP regains 1 HP
- **THEN** the rules state the Leader stays at 20 HP

### Requirement: Leader is not a board Character
The bundled rules SHALL state that when a card or rule refers to or counts "your Characters", it doesn't include your Leader.

#### Scenario: Counting Characters
- **WHEN** a player with a Leader and two Characters in play looks up whether they have three or more Characters
- **THEN** the rules state they have two, because the Leader isn't counted

### Requirement: Blocking assignments
The bundled rules SHALL state that each blocker blocks one attacker unless a card says otherwise; that damage is divided as its player chooses when an attacker has several blockers or a blocker blocks several attackers; and that a blocked attacker deals no damage to the opposing Leader even if all its blockers leave combat.

#### Scenario: Several blockers
- **WHEN** a player looks up how a 3-Attack attacker blocked by two Characters deals damage
- **THEN** the rules state its player divides the 3 damage between the blockers as they choose

#### Scenario: Blocker removed
- **WHEN** a player looks up whether an attacker whose only blocker left combat damages the Leader
- **THEN** the rules state it stays blocked and deals no damage to the Leader

### Requirement: Damage and effect durations
The bundled rules SHALL state that "combat" means the Combat phase; that damage on a Character lasts until end of turn and the Character is defeated when that damage is at least its total Defense; and what "until end of combat", "until end of turn" and "until your next turn" mean.

#### Scenario: Damage wears off
- **WHEN** a player looks up whether damage on a surviving Character carries into the next turn
- **THEN** the rules state that damage is removed at end of turn

#### Scenario: Until your next turn
- **WHEN** a player looks up how long an effect lasting "until your next turn" applies
- **THEN** the rules state it lasts through the opponent's turn and ends at the start of your next turn

### Requirement: Spent Aces are Energy cards
The bundled rules SHALL state that an Ace in the Energy row counts as an Energy card of its suit, and that playing an Ace counts as playing an Energy card of its suit.

#### Scenario: Counting Energy cards
- **WHEN** a player looks up whether a spent Ace counts for "each Diamonds Energy card"
- **THEN** the rules state it does

### Requirement: Start of turn timing
The bundled rules SHALL state that effects that happen "at the start of your turn" happen before the Ready phase.

#### Scenario: Start of turn draw
- **WHEN** a player looks up whether a start-of-turn draw happens before the Draw phase
- **THEN** the rules state start-of-turn effects happen before the Ready phase, so before the Draw phase

### Requirement: Zero Defense is final
The bundled rules SHALL state that a Character with 0 total Defense is defeated immediately and that no ability can prevent that defeat.

#### Scenario: Replacement effect at 0 Defense
- **WHEN** a player looks up whether an ability that replaces being defeated saves a Character with 0 total Defense
- **THEN** the rules state it doesn't, and the Character is defeated
