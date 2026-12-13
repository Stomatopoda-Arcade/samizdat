# app-shell Specification

## Purpose

Defines how the Samizdat app launches, gates first use behind identity creation, organizes its primary sections, and guarantees fully offline operation.

## Requirements

### Requirement: First launch requires a Samizdat ID
The app SHALL show the identity setup flow, and no other section, whenever no Samizdat ID exists on the device. The setup flow SHALL let the user create a new ID or restore one from a backup.

#### Scenario: Fresh install
- **WHEN** the user opens the app for the first time
- **THEN** the identity setup flow is shown with options to create a new ID or restore from a backup
- **AND** the primary navigation is not reachable

#### Scenario: Identity already exists
- **WHEN** the user opens the app and a Samizdat ID exists on the device
- **THEN** the app opens directly to the primary navigation

### Requirement: Primary navigation sections
Once a Samizdat ID exists, the app SHALL provide primary navigation to six sections: Library, Decks, Duel, Ledger, Rules and Profile. A section whose feature is not yet available SHALL show a placeholder stating that it is not available yet.

#### Scenario: Navigating between sections
- **WHEN** the user selects any of the six sections
- **THEN** that section is shown and the other sections stay reachable

#### Scenario: Section not yet built
- **WHEN** the user opens a section whose feature is not yet available
- **THEN** a placeholder screen is shown instead of an error

### Requirement: Fully offline operation
The app SHALL work with no network connection and SHALL NOT make network requests, including analytics, crash reporting, update checks or remote asset loading.

#### Scenario: Airplane mode
- **WHEN** the device has no network connectivity
- **THEN** every available feature works the same as with connectivity

#### Scenario: No outbound traffic
- **WHEN** the app is used normally while network traffic is monitored
- **THEN** the app makes no outbound network requests

### Requirement: Local data persists across restarts
Data the user creates SHALL be stored on the device and SHALL still be there after the app is closed or the device restarts.

#### Scenario: Restart after setup
- **WHEN** the user creates a Samizdat ID, closes the app fully and reopens it
- **THEN** the same Samizdat ID is shown and the setup flow does not appear
