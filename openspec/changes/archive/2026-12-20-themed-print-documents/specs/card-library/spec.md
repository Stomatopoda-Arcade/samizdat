# Spec Delta

## ADDED Requirements

### Requirement: Card art box
The card view SHALL show a card's art in a 4:3 landscape box across the card's width, under its name and kind, cropped to fill the box without stretching. When the card has no art, the box SHALL show the suit symbol in the suit's colour.

#### Scenario: Portrait art
- **WHEN** a card's art is a portrait image
- **THEN** it fills the 4:3 box with its top and bottom cropped and its proportions kept

#### Scenario: No art
- **WHEN** a card has no art
- **THEN** its art box shows the suit symbol
