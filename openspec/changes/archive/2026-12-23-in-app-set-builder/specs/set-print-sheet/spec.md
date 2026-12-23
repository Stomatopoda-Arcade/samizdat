# Spec Delta

## ADDED Requirements

### Requirement: Export the PDF print sheet from the app
The user SHALL be able to export the PDF print sheet of any installed set from the set's page, whether it was imported, bundled with the app or released from the builder. The release screen SHALL also offer it for a draft's latest release while that release is installed. The PDF SHALL have the same content and layout as the one the pack command writes for the same set and paper size, including the cut-out sheet. The Markdown setlist SHALL NOT be offered in the app.

#### Scenario: Imported set
- **WHEN** the user opens a set they imported and exports its PDF
- **THEN** the share sheet opens with a `.pdf` file showing the installed version and content hash

#### Scenario: Demo set
- **WHEN** the user opens the demo set's page
- **THEN** exporting its PDF is offered

#### Scenario: Export after a release
- **WHEN** the author releases a set and exports its PDF
- **THEN** the share sheet opens with a `.pdf` file showing the release's version and content hash

#### Scenario: Draft edited since
- **WHEN** the author edits a draft after releasing it and exports the PDF
- **THEN** the PDF shows the released cards, not the later edits

#### Scenario: Never released
- **WHEN** a draft has no installed release
- **THEN** its release screen doesn't offer a PDF

### Requirement: Paper size in the app
The app SHALL let the user choose A4 or US Letter for the exported PDF, starting with A4.

#### Scenario: US Letter
- **WHEN** the user chooses US Letter and exports
- **THEN** the PDF's pages are US Letter size

### Requirement: PDF export is separate from the set
The PDF SHALL be a separate file that is never added to the set zip. A failed PDF export SHALL show an error and SHALL NOT affect the installed set. The app SHALL NOT keep the PDF after sharing it.

#### Scenario: Export fails
- **WHEN** the PDF can't be made
- **THEN** an error is shown, and the set stays installed. A release can still be shared

### Requirement: Unprintable characters are reported in the app
Before sharing a PDF, the app SHALL name each card and field that has characters the PDF can't show, and SHALL still let the user export it.

#### Scenario: Emoji in a card
- **WHEN** an installed card's flavor text has an emoji and the user exports the PDF
- **THEN** the app names the card, the field and the character, and the user can continue
