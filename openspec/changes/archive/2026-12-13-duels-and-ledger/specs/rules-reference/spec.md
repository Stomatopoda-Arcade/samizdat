# Spec Delta

## Purpose

Changes the bundled rules' definition of free play: each deck uses cards from a single set, so that every duel's QR codes stay small enough to scan reliably.

## MODIFIED Requirements

### Requirement: Agreed rules clarifications
The bundled rules SHALL state that: playing an Ace uses that turn's Energy play; a deck is one Leader, one Character per suit and one Ace per suit with no Character repeated, Leader included; the Leader contributes only its leader ability; duels compare set content hashes; in free play each deck uses cards from a single set, from any universe, and the two players' sets may differ.

#### Scenario: Ace timing question
- **WHEN** a player looks up whether an Ace and an Energy card can both be played in one turn
- **THEN** the rules state that playing an Ace uses that turn's Energy play

#### Scenario: Free play deck sets
- **WHEN** a player looks up which cards a free-play duel deck may use
- **THEN** the rules state that all of a deck's cards come from one set, of any universe, and that the opponent may use a different set
