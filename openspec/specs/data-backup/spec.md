# data-backup Specification

## Purpose

Lets a player protect against losing their device by exporting their Samizdat ID and personal data to a single passphrase-encrypted file and restoring it on any device, with no network involved.

## Requirements

### Requirement: Export encrypted backup
From the Profile section the user SHALL be able to export a backup file containing their Samizdat ID (keypair and display name) and every other user-data section the app holds, except set drafts. The file SHALL be handed to the operating system's share/save sheet; the app SHALL NOT upload it anywhere.

#### Scenario: Successful export
- **WHEN** the user chooses export and enters a valid passphrase twice
- **THEN** a backup file is produced and the system share/save sheet opens with it

#### Scenario: Passphrase mismatch
- **WHEN** the two passphrase entries do not match
- **THEN** no file is produced and the user is asked to re-enter them

### Requirement: Passphrase strength minimum
The export passphrase SHALL be at least 12 characters. The app SHALL warn that a forgotten passphrase cannot be recovered.

#### Scenario: Short passphrase
- **WHEN** the user enters a passphrase shorter than 12 characters
- **THEN** export is blocked and the minimum length is shown

### Requirement: Backup confidentiality and integrity
The backup file SHALL be encrypted with authenticated encryption using a key derived from the passphrase by a memory-hard key derivation function with a random per-file salt. Without the passphrase the file SHALL reveal nothing but its format marker, version and encryption parameters, and any modification SHALL be detected.

#### Scenario: Contents unreadable without passphrase
- **WHEN** the backup file is inspected without the passphrase
- **THEN** neither the display name, the public key nor the private key can be read from it

#### Scenario: Tampered file
- **WHEN** any byte of the encrypted payload is altered and the file is imported with the right passphrase
- **THEN** import fails with an error that the file is damaged or was modified, and no data changes

#### Scenario: Same data, different files
- **WHEN** the same data is exported twice with the same passphrase
- **THEN** the two files differ

### Requirement: Versioned, extensible backup format
The backup file SHALL carry a format marker and a format version. The decrypted contents SHALL be organized into named sections, with identity required. Importing SHALL ignore sections it does not recognize, and SHALL reject files whose format version is newer than the app supports.

#### Scenario: Unknown section
- **WHEN** a backup containing an extra section this app version does not know is imported
- **THEN** the known sections are restored and the unknown section is ignored without error

#### Scenario: Newer format version
- **WHEN** a backup with a format version newer than the app supports is imported
- **THEN** import is refused with a message to update the app, and no data changes

#### Scenario: Not a Samizdat backup
- **WHEN** the user picks a file without the Samizdat backup format marker
- **THEN** import is refused with a message that the file is not a Samizdat backup

### Requirement: Import backup
The user SHALL be able to import a backup file, from the identity setup flow or from the Profile section, by choosing the file and entering its passphrase. A successful import SHALL restore the identity so the same fingerprint is shown. Import SHALL be all-or-nothing.

#### Scenario: Restore on a fresh install
- **WHEN** on a fresh install the user imports a backup with the correct passphrase
- **THEN** the backed-up Samizdat ID is restored with the same display name and fingerprint, and the user lands in the primary navigation

#### Scenario: Wrong passphrase
- **WHEN** the user enters the wrong passphrase
- **THEN** import fails with a wrong-passphrase-or-damaged-file message and no data changes

#### Scenario: Restored key still signs
- **WHEN** data is signed after a restore
- **THEN** it verifies with the public key the ID had before the backup

### Requirement: Set drafts are not backed up
The backup SHALL NOT contain set drafts or their images. The export screen SHALL say so when the user has drafts, and SHALL say that released sets are kept safe by saving their set file. Importing a backup SHALL leave the drafts on the device unchanged.

#### Scenario: Exporting with drafts
- **WHEN** the user opens the export screen with at least one set draft on the device
- **THEN** the screen says that set drafts are not in the backup

#### Scenario: Importing with drafts on the device
- **WHEN** the user imports a backup on a device that has set drafts
- **THEN** the drafts are still there afterwards

#### Scenario: Recovering a released set
- **WHEN** the user moves to a new device, imports a set file they released earlier and opens it as a new release
- **THEN** they can keep working on the set, with the same set id and card ids
