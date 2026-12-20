# Spec Delta

## ADDED Requirements

### Requirement: Suit counters stop at 6
A suit's Attack value and Defense value SHALL NOT go above 6, the rules' cap on a Character's total Attack and total Defense. Stepping a value up at 6 SHALL leave it at 6.

#### Scenario: Attack at the cap
- **WHEN** the Spades counter shows `6/2` and the user taps the Spades Attack control
- **THEN** the Spades counter still shows `6/2`

#### Scenario: Defense at the cap
- **WHEN** the Hearts counter shows `1/6` and the user taps the Hearts Defense control
- **THEN** the Hearts counter still shows `1/6`

#### Scenario: Stepping down from the cap
- **WHEN** the Clubs counter shows `6/6` and the user steps the Clubs Attack value down
- **THEN** the Clubs counter shows `5/6`

### Requirement: Saved suit values above 6 are limited
When the app loads saved counters with a suit value above 6, it SHALL show that value as 6.

#### Scenario: Counters saved before the cap
- **WHEN** the saved Diamonds counter is `8/3` and the app is reopened
- **THEN** the Diamonds counter shows `6/3`
