# duel-handshake Specification

## Purpose

Starts a duel between two nearby players with no network: a two-scan, signed QR exchange that shares each player's identity and deck, checks their sets against each other, and gives both phones the same duel id.

## Requirements

### Requirement: Host a duel
From the Duel tab, with no duel active, the user SHALL be able to host a duel by choosing one of their complete single-set decks: a complete deck whose nine cards all come from one set. The app SHALL then show an offer QR code containing their public key, display name, a fresh random nonce, the deck's nine card references, the id, version and content hash of the deck's set, and the host's signature over all of it.

#### Scenario: Host with a complete deck
- **WHEN** the user chooses Host and selects a complete deck
- **THEN** an offer QR is shown along with a prompt to have the opponent scan it

#### Scenario: Only complete decks
- **WHEN** the user chooses Host
- **THEN** incomplete decks are not selectable

#### Scenario: Mixed-set deck
- **WHEN** the user chooses Host or Join and has a complete deck with cards from more than one set
- **THEN** that deck is shown as unavailable, with a message that a duel deck must use cards from a single set

#### Scenario: Fresh nonce each time
- **WHEN** the user hosts twice with the same deck
- **THEN** the two offers carry different nonces

### Requirement: Join a duel
With no duel active, the user SHALL be able to join by choosing one of their complete single-set decks and scanning the host's offer QR. The joiner's set MAY differ from the host's. After verifying the offer, the app SHALL show an accept QR containing the joiner's public key, display name, nonce, deck references, the id, version and content hash of the deck's set, a hash of the exact offer it answers, and the joiner's signature.

#### Scenario: Valid offer
- **WHEN** the joiner scans a validly signed offer
- **THEN** the joiner's phone shows the accept QR and opens the duel session

#### Scenario: Tampered or unsigned offer
- **WHEN** the joiner scans an offer whose signature does not verify
- **THEN** the offer is rejected with an invalid-code message and no duel starts

#### Scenario: Players use different sets
- **WHEN** the host's deck comes from one set and the joiner's from another
- **THEN** the handshake completes normally

#### Scenario: Not a Samizdat code
- **WHEN** the joiner scans a QR code that is not a Samizdat duel payload
- **THEN** the app says the code is not a Samizdat duel code and keeps scanning

#### Scenario: Scanning yourself
- **WHEN** a user scans an offer signed with their own key
- **THEN** it is rejected with a message that you cannot duel yourself

### Requirement: Complete the handshake
After showing the offer, the host SHALL scan the joiner's accept QR. The host's app SHALL accept it only if its signature verifies and it answers the host's current offer; then the duel becomes active on the host's phone.

#### Scenario: Matching accept
- **WHEN** the host scans an accept that answers their current offer
- **THEN** the duel session opens on the host's phone

#### Scenario: Accept for another offer
- **WHEN** the host scans an accept answering a different offer
- **THEN** it is rejected with a message that it belongs to a different duel

### Requirement: Shared duel id
Both phones SHALL derive the same duel id from the exact signed offer and accept, so that neither player alone chooses it.

#### Scenario: Same id on both phones
- **WHEN** a handshake completes
- **THEN** the duel id shown on both phones is identical

### Requirement: Set comparison
For each set the opponent's deck uses, the app SHALL report whether it is installed with the same content hash, installed with a different version or content, or not installed. Differences SHALL be shown as warnings and SHALL NOT block the duel.

#### Scenario: Same sets
- **WHEN** both players have identical content hashes for every set used
- **THEN** the duel shows no set warnings

#### Scenario: Opponent set not installed
- **WHEN** the opponent's deck uses a set the user does not have
- **THEN** the duel starts with a warning naming the set and version, and those opponent cards appear as unavailable references

#### Scenario: Different version installed
- **WHEN** the user has a different version of a set the opponent uses
- **THEN** the duel starts with a warning that card text may differ, and opponent cards are shown from the local version

### Requirement: Payload versioning and size
Duel QR payloads SHALL carry a Samizdat marker and a payload version, and SHALL fit a single QR code that phone cameras scan reliably. Payloads with a newer version than the app supports SHALL be rejected with a message to update. An offer or accept that lists more than one set SHALL be rejected as an invalid code.

#### Scenario: Newer payload
- **WHEN** the user scans a duel payload with a newer version
- **THEN** the app asks the user to update and does not start a duel

#### Scenario: Offer with several sets
- **WHEN** the user scans an offer whose deck lists more than one set
- **THEN** it is rejected with an invalid-code message and no duel starts

### Requirement: Cancel before completion
Either player SHALL be able to cancel a handshake that has not completed on their phone; cancelling SHALL leave no active duel and no ledger entry on that phone.

#### Scenario: Host cancels
- **WHEN** the host cancels while showing the offer
- **THEN** the Duel tab returns to its idle state and the ledger is unchanged
