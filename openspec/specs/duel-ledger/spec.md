# duel-ledger Specification

## Purpose

Keeps each player's history of duels on their own phone as an append-only, hash-chained, signed record, and shows win, loss and unconfirmed totals with full duel details.

## Requirements

### Requirement: Append-only entries
Each settled duel SHALL add exactly one ledger entry, and the app SHALL offer no way to edit or delete entries. Each entry SHALL record the duel id, mode (`free-play`), a reserved universe field (empty in free play), outcome (win or loss), status (confirmed or unconfirmed), the opponent's public key and display name, both decks' card references and set versions, the signed result data, and the time recorded.

#### Scenario: One entry per duel
- **WHEN** a duel is settled or recorded as unconfirmed
- **THEN** exactly one entry with that duel id is added

#### Scenario: Duplicate duel id
- **WHEN** an entry for a duel id already exists and another settlement for the same duel id is attempted
- **THEN** no second entry is added

### Requirement: Hash chain and owner signature
Each entry SHALL include the hash of the previous entry (a fixed genesis value for the first) and its own hash over its contents, and SHALL be signed by the device owner's Samizdat ID.

#### Scenario: Chain links
- **WHEN** a second entry is added
- **THEN** its previous-hash equals the first entry's hash

### Requirement: Verify the ledger
The Ledger tab SHALL offer a check that recomputes every entry hash, checks every previous-hash link, verifies every owner signature, and verifies the winner and loser signatures on confirmed entries, reporting either success or the first entry that fails and why.

#### Scenario: Intact ledger
- **WHEN** the user runs the check on an unmodified ledger
- **THEN** the app reports the ledger is intact with the number of entries checked

#### Scenario: Modified entry
- **WHEN** an entry's stored outcome was changed outside the app and the check runs
- **THEN** the app reports that entry as failing its hash check

### Requirement: Totals
The Ledger tab SHALL show the number of confirmed wins, confirmed losses and unconfirmed duels, for free play.

#### Scenario: Mixed history
- **WHEN** the ledger has 3 confirmed wins, 2 confirmed losses, 1 unconfirmed win and 1 unconfirmed loss
- **THEN** the totals show 3 wins, 2 losses and 2 unconfirmed

### Requirement: Duel history and detail
The Ledger tab SHALL list entries newest first with date, opponent name and fingerprint, outcome and status. Opening an entry SHALL show all of its recorded data, with both decks' cards shown by name when installed and by reference otherwise.

#### Scenario: Open an entry
- **WHEN** the user opens a ledger entry
- **THEN** the date, opponent, outcome, status, duel id, both decks and set versions are shown

### Requirement: Re-show countersignature
A confirmed-loss entry SHALL be able to show its countersignature QR again, so the winner can still complete their side of the settlement.

#### Scenario: Winner missed the scan
- **WHEN** the loser opens their confirmed-loss entry and shows the countersignature again
- **THEN** the winner can scan it and record a confirmed win

### Requirement: Ledger in backups
The ledger SHALL be included in the encrypted backup, and after restore it SHALL pass the verification check with the restored identity.

#### Scenario: Restore and verify
- **WHEN** a backup is restored on a fresh install and the user runs the ledger check
- **THEN** the same entries are listed and the ledger is reported intact
