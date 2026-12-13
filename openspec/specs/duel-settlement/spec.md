# duel-settlement Specification

## Purpose

Ends a duel with a result both players signed, exchanged by QR with no network, and lets a player still record the duel as unconfirmed when the other player won't or can't countersign.

## Requirements

### Requirement: Winner declares the result
During an active duel, the user SHALL be able to declare that they won. The app SHALL then show a result QR containing the duel id, winner and loser public keys, a timestamp and the winner's signature.

#### Scenario: Declare win
- **WHEN** the user declares they won the active duel
- **THEN** a result QR is shown with a prompt for the opponent to scan it

### Requirement: Loser countersigns
The loser SHALL be able to scan the result QR. The app SHALL verify the winner's signature, that the duel id matches the active duel and that the result names the scanning user as the loser, then ask the user to confirm the loss. On confirmation the app SHALL countersign the result, record a confirmed loss in the ledger, end the duel and show a countersignature QR.

#### Scenario: Confirm loss
- **WHEN** the loser scans a valid result and confirms
- **THEN** a confirmed loss is recorded, the duel ends and the countersignature QR is shown

#### Scenario: Decline
- **WHEN** the loser scans a valid result and declines
- **THEN** nothing is recorded and the duel stays active

#### Scenario: Result for another duel
- **WHEN** the scanned result carries a different duel id than the active duel
- **THEN** it is rejected with a message that it belongs to a different duel

#### Scenario: Players disagree
- **WHEN** the scanned result names the scanning user as the winner
- **THEN** it is rejected with a message that both players claim the same outcome

### Requirement: Winner records confirmed win
After showing the result, the winner SHALL be able to scan the countersignature QR. The app SHALL verify it countersigns the winner's own result, then record a confirmed win in the ledger and end the duel.

#### Scenario: Confirmed win
- **WHEN** the winner scans the loser's valid countersignature
- **THEN** a confirmed win is recorded and the duel ends

#### Scenario: Countersignature for another result
- **WHEN** the winner scans a countersignature over a different result
- **THEN** it is rejected and the winner can keep scanning

### Requirement: Both phones agree on confirmed results
A confirmed duel SHALL be recorded on both phones with the same duel id, outcome, winner signature and loser countersignature.

#### Scenario: Matching records
- **WHEN** a settlement completes on both phones
- **THEN** each ledger holds an entry with the same duel id, the same winner and loser and both signatures, one as a win and one as a loss

### Requirement: Unconfirmed results
During an active duel, or while waiting for the other player's scan, the user SHALL be able to end the duel by recording it as unconfirmed, stating whether they won or lost. The entry SHALL carry only the user's own signature and SHALL be marked unconfirmed.

#### Scenario: Loser refuses to countersign
- **WHEN** the winner has shown the result, the loser does not countersign, and the winner records the duel as unconfirmed
- **THEN** an unconfirmed win is recorded and the duel ends on the winner's phone

#### Scenario: Concede without exchange
- **WHEN** a player records the active duel as an unconfirmed loss
- **THEN** an unconfirmed loss is recorded and the duel ends on that phone
