# play-counters Specification

## Purpose

Gives each player manual counters on their own phone for each suit's Character's Attack/Defense and their Leader's HP, as an optional alternative to tracking them physically. The counters are aids only and never enforce gameplay.

## Requirements

### Requirement: Open counters from the Duel tab
The Duel tab SHALL offer a way to open the Counters screen both when no duel is in progress and during an active duel session. No deck, handshake or duel SHALL be needed to use the counters.

#### Scenario: Counters without a duel
- **WHEN** no duel is in progress and the user opens Counters from the Duel tab
- **THEN** the Counters screen is shown with the four suit counters and the Leader counter

#### Scenario: Counters during a duel
- **WHEN** a duel is active and the user opens Counters from the duel session
- **THEN** the Counters screen is shown, and going back returns to the duel session

### Requirement: Suit Attack/Defense counters
The Counters screen SHALL show one counter for each suit (♠ Spades, ♥ Hearts, ♦ Diamonds, ♣ Clubs). Each counter holds an Attack value and a Defense value, shown as `Attack/Defense` (for example `2/1`). Each starts at 0 Attack and 1 Defense (`0/1`), the default stats of a Character whose card gives none.

#### Scenario: Fresh suit counters
- **WHEN** the counters are fresh
- **THEN** every suit counter shows `0/1`

### Requirement: Suit counters count up
For each suit, the user SHALL be able to add 1 to the Attack value or to the Defense value separately, with one tap on that value's main control.

#### Scenario: Even Energy card played
- **WHEN** the Hearts counter shows `0/1` and the user taps the Hearts Attack control
- **THEN** the Hearts counter shows `1/1` and the other suits are unchanged

#### Scenario: Spent Ace
- **WHEN** the Clubs counter shows `1/1` and the user taps both the Clubs Attack and Defense controls
- **THEN** the Clubs counter shows `2/2`

### Requirement: Suit counter correction
For each suit value, the user SHALL be able to subtract 1 with a separate, secondary control, to correct a mistake. A suit value SHALL NOT go below 0.

#### Scenario: Undo a mis-tap
- **WHEN** the Spades counter shows `2/1` and the user steps the Spades Attack value down
- **THEN** the Spades counter shows `1/1`

#### Scenario: Floor at zero
- **WHEN** the Diamonds counter shows `0/1` and the user steps its Defense value down twice
- **THEN** the Diamonds counter shows `0/0`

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

### Requirement: Leader HP counter
The Counters screen SHALL show a Leader HP counter that starts at 20. Its main control SHALL subtract 1, and a separate, secondary control SHALL add 1. The value SHALL stay between 0 and 20.

#### Scenario: Leader takes damage
- **WHEN** the Leader counter shows 20 and the user taps its main control three times
- **THEN** the Leader counter shows 17

#### Scenario: Healing at full HP
- **WHEN** the Leader counter shows 20 and the user steps it up
- **THEN** it stays 20

#### Scenario: Leader at zero
- **WHEN** the Leader counter shows 0 and the user taps its main control
- **THEN** it stays 0

### Requirement: Leader at zero is informational only
When the Leader counter reaches 0, the Counters screen SHALL show that the Leader is defeated, and SHALL NOT end the duel, record a result or change the ledger.

#### Scenario: Leader reaches zero during a duel
- **WHEN** a duel is active and the Leader counter is stepped down to 0
- **THEN** the Counters screen shows that the Leader is defeated, and the duel stays active until the players report a result

### Requirement: Reset counters
The user SHALL be able to reset all counters after confirming. Resetting SHALL set every suit counter to `0/1` and the Leader counter to 20.

#### Scenario: Reset confirmed
- **WHEN** the user chooses Reset and confirms
- **THEN** every suit counter shows `0/1` and the Leader counter shows 20

#### Scenario: Reset cancelled
- **WHEN** the user chooses Reset and cancels
- **THEN** every counter keeps its value

### Requirement: Counters are saved on the device
Counter values SHALL be saved on the device as they change and SHALL survive closing and reopening the app. The same set of counters SHALL be used with and without a duel.

#### Scenario: Restart mid-game
- **WHEN** the Leader counter shows 12 and Spades shows `2/1`, and the app is closed and reopened
- **THEN** the Counters screen still shows Leader 12 and Spades `2/1`

#### Scenario: Practice values carry into a duel view
- **WHEN** the user changes counters with no duel, then opens Counters from an active duel that started earlier
- **THEN** the same values are shown

### Requirement: New duel resets counters
When a duel starts on this phone, the counters SHALL reset to fresh values: every suit `0/1` and the Leader 20. A duel starts for the joiner when they join, and for the host when they complete the handshake. Ending, settling or abandoning a duel SHALL NOT change the counters.

#### Scenario: Joining a duel
- **WHEN** the counters hold values from an earlier game and the user joins a duel
- **THEN** the counters show every suit `0/1` and the Leader 20

#### Scenario: Host completes the handshake
- **WHEN** the host scans the joiner's accept code and the duel becomes active
- **THEN** the host's counters show every suit `0/1` and the Leader 20

#### Scenario: Cancelled hosting
- **WHEN** the host starts hosting and then cancels before the handshake completes
- **THEN** the counters are unchanged

### Requirement: Screen stays awake on counters
The screen SHALL stay awake while the Counters screen is in view.

#### Scenario: Long opponent turn
- **WHEN** the Counters screen is on screen with no touches past the device's auto-lock time
- **THEN** the screen stays on

### Requirement: Counters are local and offline
Counters SHALL track only this player's own board, SHALL be stored only on this device, and SHALL NOT be exchanged with the opponent or included in backups.

#### Scenario: Offline use
- **WHEN** the device is in airplane mode and the user changes a counter
- **THEN** the change works and is saved

#### Scenario: Backup excludes counters
- **WHEN** the user exports a backup and restores it on another device
- **THEN** that device's counters are not changed by the restore
