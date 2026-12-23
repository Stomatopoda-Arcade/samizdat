# set-release Specification

## Purpose

Turns a finished set draft into a versioned Samizdat set that the author can play with and pass on to other players as a set file, without a computer or a network connection.

## Requirements

### Requirement: Only valid drafts are released
The app SHALL release a draft only when it has no problems. A released file SHALL be a valid set that any device running the app can import without errors.

#### Scenario: Draft with problems
- **WHEN** the author tries to release a draft that has problems
- **THEN** nothing is released and the problems are listed

#### Scenario: Another player imports it
- **WHEN** another player imports a released file
- **THEN** it passes validation and shows the author's text, stats and images

#### Scenario: Too large
- **WHEN** a draft's images make the file larger than the import limits allow
- **THEN** nothing is released and the author is told the set is too large

### Requirement: Release versions
Each release SHALL have a semantic version chosen by the author, higher than the draft's last released version and higher than the installed version of the same set, if any. The app SHALL suggest 1.0.0 for a first release, and the next minor version after the higher of those two otherwise.

#### Scenario: First release
- **WHEN** the author releases a new set for the first time
- **THEN** version 1.0.0 is suggested

#### Scenario: Next release
- **WHEN** the author releases a draft last released as 1.2.3
- **THEN** 1.3.0 is suggested, and the author can change it to 1.2.4 or 2.0.0

#### Scenario: Version not raised
- **WHEN** the author enters 1.2.0 for a draft last released as 1.2.3
- **THEN** the release is blocked with a message that the version must be higher than 1.2.3

### Requirement: Release summary
Before releasing, the app SHALL show the set's name, version, universe, authors, license and card counts by suit, and SHALL say that the listed authors are visible to everyone who receives the set. It SHALL NOT claim that a release proves who wrote it.

#### Scenario: Author checks the names
- **WHEN** the author opens the release screen of a draft that lists their display name as an author
- **THEN** the name is shown with a note that everyone who receives the set can see it

### Requirement: Releasing installs the set
A release SHALL be installed in the author's Library, replacing any installed version of the same set. When decks on the device use cards that the release no longer has, the app SHALL say how many and ask for confirmation first. A failed or cancelled release SHALL leave the draft, its last released version and the installed set unchanged.

#### Scenario: First release
- **WHEN** the author releases a new set
- **THEN** it appears in the Library under its universe and can be chosen for a deck

#### Scenario: A removed card is in a deck
- **WHEN** the author releases a version without a card that one of their decks uses
- **THEN** the app says that 1 deck will lose cards, and releases only after the author confirms

#### Scenario: Install fails
- **WHEN** the release can't be installed
- **THEN** an error is shown, the previous version stays installed, and the same version number can be tried again

### Requirement: Share a release
After a release, the app SHALL hand the set zip to the operating system's share sheet, with a file name made from the set's name and version. The app SHALL NOT upload it anywhere, and SHALL NOT keep the temporary file after sharing.

#### Scenario: Share sheet opens
- **WHEN** a release of "Harbour Nights" version 1.0.0 succeeds
- **THEN** the share sheet opens with a `.zip` file whose name contains the set's name and 1.0.0

#### Scenario: Share sheet closed
- **WHEN** the author closes the share sheet without sending the file
- **THEN** the release still counts, and the set stays installed

### Requirement: Share the latest release again
The author SHALL be able to share a draft's latest release again while that release is installed, even when the draft has changed since. The file SHALL have the same content hash as the release.

#### Scenario: Draft edited since
- **WHEN** the author edits a draft after releasing 1.0.0 and shares the latest release
- **THEN** the file is version 1.0.0 without the later edits, with the same content hash as before

#### Scenario: Release no longer installed
- **WHEN** the author has removed the released set from the Library
- **THEN** sharing it again is not offered, and the draft can still be released as a new version

### Requirement: Releases don't include private data
A released file SHALL contain only the set's manifest and the images it references. It SHALL NOT contain the user's Samizdat ID, public key or fingerprint, nor unused images from the draft.

#### Scenario: Replaced art
- **WHEN** the author replaces a card's art and releases the set
- **THEN** the released file contains only the new image

#### Scenario: Author names removed
- **WHEN** the author removes every author name and releases the set
- **THEN** nothing the app adds to the file identifies them
