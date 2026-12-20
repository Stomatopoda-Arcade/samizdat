# Spec Delta

## MODIFIED Requirements

### Requirement: Character cards
A Character card SHALL have an id unique within the set (lowercase letters, digits and `-`, at most 32 characters), a name, a suit (spades, hearts, diamonds or clubs), Tier 1, Tier 2 and Tier 3 abilities, and a leader ability, each ability having a name and text. It MAY have base Attack (integer 0–6, default 0) and base Defense (integer 1–6, default 1), tags, flavor text and an art image.

#### Scenario: Base stats omitted
- **WHEN** a Character omits base Attack and base Defense
- **THEN** it is treated as 0 Attack and 1 Defense

#### Scenario: Base Defense below 1 rejected
- **WHEN** a Character sets base Defense to 0
- **THEN** validation fails with an error that base Defense must be at least 1

#### Scenario: Base stat above 6 rejected
- **WHEN** a Character sets base Attack or base Defense to 7
- **THEN** validation fails with an error that the stat must be at most 6

#### Scenario: Base stats at the cap
- **WHEN** a Character sets base Attack to 6 and base Defense to 6
- **THEN** the Character is accepted

#### Scenario: Missing tier ability
- **WHEN** a Character is missing any of its three tier abilities or its leader ability
- **THEN** the set is rejected naming the card and the missing ability
