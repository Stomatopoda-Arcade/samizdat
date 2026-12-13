# player-identity Specification

## Purpose

Gives each player a self-generated, account-free Samizdat ID: a display name bound to an Ed25519 keypair that later features use to sign and verify duel data exchanged between devices.

## Requirements

### Requirement: Create a Samizdat ID
The app SHALL let the user create a Samizdat ID by entering a display name. Creating the ID SHALL generate a new Ed25519 keypair on the device from a cryptographically secure random source, with no network access.

#### Scenario: Successful creation
- **WHEN** the user enters a valid display name and confirms
- **THEN** a new keypair is generated, the ID is saved, and the user lands in the primary navigation

#### Scenario: Two installs never share keys
- **WHEN** two separate installs each create a Samizdat ID with the same display name
- **THEN** the two IDs have different public keys and different fingerprints

### Requirement: Display name rules
A display name SHALL be trimmed of leading and trailing whitespace and SHALL be 1 to 32 characters long after trimming. Display names are not unique; the fingerprint distinguishes players.

#### Scenario: Empty name rejected
- **WHEN** the user submits a display name that is empty or only whitespace
- **THEN** the ID is not created and the user is told a name is required

#### Scenario: Name too long
- **WHEN** the user submits a display name longer than 32 characters after trimming
- **THEN** the ID is not created and the user is told the limit

### Requirement: One identity per device
The device SHALL hold at most one Samizdat ID at a time. Creating a new ID while one exists SHALL NOT be offered; replacing it is only possible by restoring a backup, after explicit confirmation.

#### Scenario: Restore over an existing ID
- **WHEN** the user restores a backup containing a different ID while an ID already exists
- **THEN** the app warns that the current ID will be replaced and proceeds only after the user confirms

### Requirement: Private key protection
The private key SHALL be kept in the platform's secure key storage. It SHALL NOT be displayed, written to plain files or logs, or shared over QR, and SHALL only leave secure storage inside an encrypted backup.

#### Scenario: Profile never reveals the private key
- **WHEN** the user views every screen of the Profile section
- **THEN** the public key fingerprint is visible and the private key is never shown

### Requirement: Public key fingerprint
Each Samizdat ID SHALL have a fingerprint derived deterministically from its public key alone, shown in a short human-readable form so two players can compare it by eye.

#### Scenario: Same key, same fingerprint
- **WHEN** the fingerprint of a public key is computed on two different devices
- **THEN** both devices show the identical fingerprint

#### Scenario: Profile display
- **WHEN** the user opens the Profile section
- **THEN** the display name and fingerprint are shown together

### Requirement: Edit display name
The user SHALL be able to change their display name at any time, following the display name rules. Changing it SHALL NOT change the keypair or fingerprint.

#### Scenario: Rename
- **WHEN** the user changes their display name to a valid new name
- **THEN** the new name is shown and the fingerprint is unchanged

### Requirement: Sign and verify data
The app SHALL be able to sign data with the user's private key and verify signatures from any Samizdat ID given its public key, using Ed25519 over a canonical byte encoding so that signatures made on one device verify on any other.

#### Scenario: Valid signature
- **WHEN** data signed by one Samizdat ID is verified with that ID's public key on another device
- **THEN** verification succeeds

#### Scenario: Tampered data
- **WHEN** any byte of signed data is changed and it is verified again
- **THEN** verification fails

#### Scenario: Wrong key
- **WHEN** a signature is verified with a different Samizdat ID's public key
- **THEN** verification fails
