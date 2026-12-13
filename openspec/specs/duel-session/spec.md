# duel-session Specification

## Purpose

Supports a duel in progress at the table: shows both players' decks and abilities, keeps the duel available across app restarts, and lets a player end it by settlement or abandonment.

## Requirements

### Requirement: Both decks at the table
While a duel is active, the Duel tab SHALL show the opponent's display name and fingerprint, any set warnings, and a switch between "You" and "Opponent" views, each in the deck reference layout.

#### Scenario: View opponent abilities
- **WHEN** the user switches to the Opponent view
- **THEN** the opponent's Leader ability and each suit's Character abilities and Ace are shown

#### Scenario: Opponent card unavailable locally
- **WHEN** an opponent card's set is not installed
- **THEN** its slot shows the card reference and the set name and version it needs

### Requirement: Decks are frozen for the duel
The duel SHALL show the decks as they were exchanged in the handshake, even if the user later edits or deletes their own deck.

#### Scenario: Edit own deck mid-duel
- **WHEN** the user edits the deck they are dueling with during an active duel
- **THEN** the duel's "You" view still shows the cards exchanged in the handshake

### Requirement: Duel persists
An active duel SHALL survive closing and reopening the app, and only one duel SHALL be active at a time.

#### Scenario: Restart mid-duel
- **WHEN** the app is closed and reopened during an active duel
- **THEN** the Duel tab reopens to that duel with both decks

#### Scenario: Hosting while active
- **WHEN** a duel is active
- **THEN** hosting and joining a new duel are unavailable until it is settled or abandoned

### Requirement: Re-show the accept code
On the joiner's phone, the active duel SHALL offer to show the accept QR again until the duel is settled, so the host can scan it if they missed it.

#### Scenario: Host missed the scan
- **WHEN** the joiner reopens the accept code from the active duel
- **THEN** the same accept QR is shown and the host can complete the handshake with it

### Requirement: Keep screen awake
The screen SHALL stay awake while the duel session is in view.

#### Scenario: Long turn
- **WHEN** the duel session is on screen with no touches past the device's auto-lock time
- **THEN** the screen stays on

### Requirement: Abandon a duel
The user SHALL be able to abandon the active duel after confirmation; abandoning SHALL end the duel on that phone without creating a ledger entry.

#### Scenario: Abandon
- **WHEN** the user abandons the active duel and confirms
- **THEN** the Duel tab returns to idle and the ledger is unchanged
