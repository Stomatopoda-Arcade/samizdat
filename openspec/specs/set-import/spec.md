# set-import Specification

## Purpose

Installs, upgrades, replaces and removes Samizdat sets from zip files on the device, safely rejecting malformed or malicious archives and never touching the network.

## Requirements

### Requirement: Import a set from a file
From the Library the user SHALL be able to choose a zip file from device storage. The app SHALL validate the whole archive against the set format before installing anything, and SHALL show a summary (set name, version, universe, card counts by suit) to confirm before installing.

#### Scenario: Valid set
- **WHEN** the user picks a valid set zip and confirms the summary
- **THEN** the set is installed and appears in the Library under its universe

#### Scenario: Invalid set
- **WHEN** the user picks a zip that fails validation
- **THEN** nothing is installed and every validation error found is listed with the card or field it concerns

### Requirement: Archive safety limits
Import SHALL reject archives over 50 MiB, whose total uncompressed size exceeds 100 MiB, that contain more than 500 entries, or any referenced image over 5 MiB. Archive entry paths that are absolute, contain `..` segments or are links SHALL be rejected. No file SHALL be written outside the set's own storage location.

#### Scenario: Path traversal
- **WHEN** an archive contains an entry named `../../evil.png`
- **THEN** the archive is rejected and no files are written

#### Scenario: Zip bomb
- **WHEN** an archive under 50 MiB would expand beyond 100 MiB
- **THEN** the archive is rejected without fully expanding it

### Requirement: Installing an already-installed set
When the imported set id is already installed, the app SHALL compare versions and content hashes: identical content SHALL be reported as already installed; a higher version SHALL be offered as an upgrade; a lower version, or the same version with different content, SHALL require explicit confirmation to replace. Only one version of a set id SHALL be installed at a time.

#### Scenario: Same content
- **WHEN** the user imports a set whose id and content hash match the installed set
- **THEN** the app reports it is already installed and changes nothing

#### Scenario: Upgrade
- **WHEN** the user imports version 1.1.0 of a set while 1.0.0 is installed and confirms
- **THEN** 1.1.0 replaces 1.0.0

#### Scenario: Same version, different content
- **WHEN** the user imports a set with the installed version number but a different content hash
- **THEN** the app warns that the contents differ and replaces only after confirmation

### Requirement: Import is atomic
A failed or cancelled import SHALL leave the previously installed state unchanged, including any earlier version of the same set.

#### Scenario: Failure during upgrade
- **WHEN** an upgrade fails partway through writing files
- **THEN** the previous version remains installed and fully usable

### Requirement: Remove a set
The user SHALL be able to remove an installed set after confirmation, deleting its cards and files. A universe with no remaining sets SHALL no longer be listed.

#### Scenario: Remove last set of a universe
- **WHEN** the user removes the only installed set of a universe
- **THEN** the set and the universe disappear from the Library

### Requirement: Bundled demo set
The app SHALL include a demo set that is installed on first launch through the same import path, can be removed, and can be reinstalled from the Library. When the demo set is still installed and the app bundles a higher version of it, the app SHALL upgrade it at launch; a removed demo set SHALL stay removed.

#### Scenario: Out of the box
- **WHEN** a user completes identity setup on a fresh install
- **THEN** the demo set is listed in the Library

#### Scenario: Bundled demo upgraded
- **WHEN** the demo set is installed and the app launches bundling a higher version of it
- **THEN** the installed demo set is upgraded to the bundled version

#### Scenario: Reinstall demo
- **WHEN** the user has removed the demo set and chooses to reinstall it
- **THEN** the demo set is installed again
