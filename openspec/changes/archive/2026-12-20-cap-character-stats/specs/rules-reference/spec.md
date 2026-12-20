# Spec Delta

## ADDED Requirements

### Requirement: Character stat cap
The bundled rules SHALL state that a Character's total Attack and total Defense can't go above 6. Each total SHALL be the lesser of 6 and the sum of its base stat, its Energy and every other effect, recalculated whenever any of these change, so bonuses above 6 aren't lost while they last.

#### Scenario: Full column plus a Leader bonus
- **WHEN** a player looks up the total Attack of a Character with 6 Attack from Energy while their Leader gives their Characters +1 Attack
- **THEN** the rules state its total Attack is 6

#### Scenario: Losing Energy above the cap
- **WHEN** a player looks up the total Attack of that Character after they recruit with one of its even Energy cards
- **THEN** the rules state its total Attack is still 6, because the sum is now 6

#### Scenario: Defense above the cap
- **WHEN** a player looks up whether a Character with 6 total Defense survives 6 damage, while an effect gives it +2 Defense
- **THEN** the rules state it is defeated, because its total Defense is 6

### Requirement: Extra damage
The bundled rules SHALL define extra damage as damage an effect adds to the damage a Character deals. Extra damage SHALL NOT be Attack, SHALL NOT be tracked on the Character's dice and SHALL NOT be limited by the stat cap.

#### Scenario: Extra damage above the cap
- **WHEN** a player looks up how much damage an unblocked Character with 6 total Attack and 3 extra damage deals to the opposing Leader
- **THEN** the rules state it deals 9 damage

#### Scenario: Extra damage defeats a blocker
- **WHEN** a player looks up whether a Character with 6 total Defense is defeated by an attacker with 5 total Attack and 1 extra damage against it
- **THEN** the rules state it takes 6 damage and is defeated

### Requirement: No extra damage without damage
The bundled rules SHALL state that a Character that deals no damage, such as one with 0 total Attack, deals no extra damage.

#### Scenario: Zero Attack with extra damage
- **WHEN** a player looks up how much damage a Character with 0 total Attack and 2 extra damage deals
- **THEN** the rules state it deals no damage

### Requirement: Dividing extra damage
The bundled rules SHALL state that a Character that divides its damage among several Characters adds its extra damage once, to one of them its player chooses.

#### Scenario: Attacker with two blockers
- **WHEN** a player looks up how an attacker with 3 total Attack and 1 extra damage, blocked by two Characters, deals damage
- **THEN** the rules state its player divides the 3 damage between the blockers and adds the 1 extra damage to one of them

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

#### Scenario: Stat cap in the quick reference
- **WHEN** the user opens the quick reference
- **THEN** it states that total Attack and total Defense can't go above 6, and that extra damage isn't Attack and isn't limited by the cap

### Requirement: Dice and app counters for tracking
The bundled rules SHALL list, in Required Supplies, one D20 per player for Leader HP and eight D6 per player, two per Character, for its Attack and Defense. They SHALL state that the app's Counters can be used instead of any of these dice, and that a Character with 0 Attack can be tracked with its Defense die alone.

#### Scenario: Checking supplies
- **WHEN** a player reads Required Supplies
- **THEN** it lists 1 D20 per player for Leader HP and 8 D6 per player, 2 for each Character's Attack and Defense

#### Scenario: Playing without dice
- **WHEN** a player looks up whether they need dice
- **THEN** the rules state that the Counters in the app's Duel tab can be used instead of dice

#### Scenario: Tracking a Character's stats
- **WHEN** a player looks up how to track a Character's total Attack and Defense
- **THEN** the rules state they can use 2 D6 on the Character or that suit's counter in the app

#### Scenario: Tracking 0 Attack
- **WHEN** a player looks up how to show 0 Attack, which a D6 can't show
- **THEN** the rules state they can leave the Attack die off and track the Character with its Defense die alone
