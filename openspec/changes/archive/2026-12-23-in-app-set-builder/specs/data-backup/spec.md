# Spec Delta

## MODIFIED Requirements

### Requirement: Export encrypted backup
From the Profile section the user SHALL be able to export a backup file containing their Samizdat ID (keypair and display name) and every other user-data section the app holds, except set drafts. The file SHALL be handed to the operating system's share/save sheet; the app SHALL NOT upload it anywhere.

#### Scenario: Successful export
- **WHEN** the user chooses export and enters a valid passphrase twice
- **THEN** a backup file is produced and the system share/save sheet opens with it

#### Scenario: Passphrase mismatch
- **WHEN** the two passphrase entries do not match
- **THEN** no file is produced and the user is asked to re-enter them

## ADDED Requirements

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
