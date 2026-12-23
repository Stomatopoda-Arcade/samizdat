# set-builder Specification

## Purpose

Lets players write their own Samizdat sets on the device, from the universe down to each card's art, and see what still has to be fixed before the set can be released.

## Requirements

### Requirement: Set drafts list
The Library SHALL lead to a list of the author's set drafts, whether or not any set is installed. Each draft SHALL show its name, its card count, the version last released from it, if any, and whether it has problems to fix.

#### Scenario: No drafts yet
- **WHEN** the user opens the set builder with no drafts
- **THEN** the screen explains what a set is and offers to start one

#### Scenario: Drafts are not library sets
- **WHEN** the user has a draft that was never released
- **THEN** its cards do not appear in Library browsing, card search or the deck builder

### Requirement: Start a set from scratch
The user SHALL be able to start a draft by giving a set name and either naming a new universe or choosing the universe of an installed set or another draft. The draft's authors SHALL start with the user's display name, which the user can change or remove.

#### Scenario: New universe
- **WHEN** the user starts a set named "Harbour Nights" in a new universe named "Harbour"
- **THEN** an empty draft opens with that name and universe, and the user's display name as its author

#### Scenario: Existing universe
- **WHEN** the user starts a set and chooses the universe of an installed set
- **THEN** the released set is listed under that same universe

### Requirement: Generated ids
The app SHALL generate the ids of new sets, universes and cards, valid under the set format and containing a random part. An id SHALL NOT change when the name of its set, universe or card changes.

#### Scenario: Two authors, same name
- **WHEN** two authors each start a set named "Core" in a new universe named "Noir"
- **THEN** the two sets have different set ids and different universe ids

#### Scenario: Renamed card
- **WHEN** the author renames a released card and releases the set again
- **THEN** decks that use the card still resolve to it

#### Scenario: Name without Latin letters
- **WHEN** the user starts a set named "Ночь"
- **THEN** the draft is created with a valid set id

### Requirement: Start from an installed set
From an installed set's page the user SHALL be able to start a draft holding all of its details, cards and images. The user SHALL choose between a new release of that set, which keeps its set id, and a new set, which gets a new set id. Card ids and the universe SHALL be kept in both cases. The installed set SHALL NOT change until a release.

#### Scenario: New release
- **WHEN** the user opens installed set version 1.2.0 as a new release
- **THEN** the draft has the same set id, and 1.2.0 counts as its last released version

#### Scenario: New set
- **WHEN** the user opens an installed set as a new set
- **THEN** the user is asked for its name, the draft has a new set id and no released version, and the original authors and license are kept with the user's display name added to the authors

#### Scenario: Not the author
- **WHEN** the user is choosing between a new release and a new set
- **THEN** the screen says a new release is meant for sets they wrote, and that it replaces the installed set on the devices of players who import it

#### Scenario: Demo set
- **WHEN** the user starts a draft from the bundled demo set
- **THEN** only a new set is offered

### Requirement: One draft per set
The app SHALL hold at most one draft for a set id.

#### Scenario: Draft already exists
- **WHEN** the user opens an installed set as a new release and a draft with its set id exists
- **THEN** the existing draft opens unchanged and no second draft is created

### Requirement: Drafts are saved automatically
Every edit to a draft SHALL be saved on the device without a save action, including incomplete or invalid values. A draft SHALL still be there after the app is closed or the device restarts.

#### Scenario: App closed mid-edit
- **WHEN** the author types an ability's text, switches to another app and the system closes Samizdat
- **THEN** the text is there when the author opens the draft again

#### Scenario: Invalid value kept
- **WHEN** the author clears a card's name and leaves the card
- **THEN** the draft keeps the card with no name and lists the missing name as a problem

#### Scenario: Save fails
- **WHEN** an edit can't be written to the device
- **THEN** the author is told that it was not saved, and the edit stays on screen

### Requirement: Edit set details
The author SHALL be able to edit a draft's name, description, authors and license, and its universe's name and description.

#### Scenario: Authors
- **WHEN** the author adds a second author and removes the first
- **THEN** the draft lists only the second author

### Requirement: Edit cards
The author SHALL be able to add, edit and remove Characters and Aces, and to change a card's suit. Every card field the set format defines SHALL be editable, except the card id. Removing a card SHALL ask for confirmation.

#### Scenario: New Character
- **WHEN** the author adds a Character in Hearts
- **THEN** it starts with 0 Attack, 1 Defense and empty name and abilities, and is listed under Hearts

#### Scenario: Base stats stay in range
- **WHEN** the author sets a Character's base stats
- **THEN** only whole numbers from 0 to 6 for Attack and from 1 to 6 for Defense can be entered

#### Scenario: Removing a card
- **WHEN** the author removes a card and confirms
- **THEN** the card and its art are gone from the draft

### Requirement: Ace timing choices
For an Ace's timing the builder SHALL offer the three timings the rules recognize ("Your Main Phase.", "When an opposing Character attacks." and "After blockers are declared."), and SHALL also accept custom text. New Aces SHALL start with "Your Main Phase.".

#### Scenario: Interrupt Ace
- **WHEN** the author chooses "After blockers are declared." for an Ace
- **THEN** the released card has exactly that timing text

#### Scenario: Custom timing in a copied set
- **WHEN** a draft is started from a set with an Ace whose timing is "During combat."
- **THEN** that text is kept and shown as custom timing

### Requirement: Set size limit
The builder SHALL limit each suit to 8 Characters and 8 Aces. It SHALL NOT let the author add a card to, or move a card into, a suit that is full for that card type.

#### Scenario: Suit is full
- **WHEN** Spades has 8 Characters
- **THEN** the author can't add a ninth Spades Character and is told the limit, but can still add a Spades Ace

#### Scenario: Copied set is over the limit
- **WHEN** a draft is started from an installed set with 9 Characters in every suit
- **THEN** all of its cards are kept, and going over the limit is listed as a problem until each suit has at most 8

### Requirement: Choose images
The author SHALL be able to set, replace and remove one art image per card and one frame image per suit, chosen from the device's photos or files. The app SHALL NOT offer image editing. Without a chosen image, the card SHALL look as it does in the Library without art or a frame.

#### Scenario: Add art
- **WHEN** the author chooses a photo as a card's art
- **THEN** the card's preview shows it in the art box, centred and cropped to fit as in the Library

#### Scenario: Frame with a transparent middle
- **WHEN** the author chooses a PNG frame with a transparent middle for Clubs
- **THEN** every Clubs card in the draft shows the frame, and the transparent area stays transparent

#### Scenario: Picker cancelled
- **WHEN** the author closes the picker without choosing anything
- **THEN** the draft is unchanged

#### Scenario: Unreadable image
- **WHEN** the author chooses a file that can't be read as an image
- **THEN** an error is shown and the current image is kept

### Requirement: Chosen images are cleaned and shrunk
The app SHALL re-encode every image the author chooses in a format the set format accepts, scaled down when it is larger than cards need, with its proportions kept. The stored image SHALL NOT contain the original's metadata, such as location, camera or date. The original file SHALL NOT be changed.

#### Scenario: Photo with a location
- **WHEN** the author chooses a photo that records where it was taken
- **THEN** the image in the draft and in every release holds no location, camera or date information

#### Scenario: Large photo
- **WHEN** the author chooses a 12-megapixel HEIC photo as art
- **THEN** it is stored as an accepted image type, no more than 1200 pixels on its longest side

### Requirement: Card preview
While editing a card, the author SHALL be able to see it as the Library would show it, with its current text, art and frame.

#### Scenario: Preview an unfinished card
- **WHEN** the author previews a Character with a name but no abilities yet
- **THEN** the card is shown with its name and placeholders for the missing abilities

### Requirement: Problems shown while editing
The builder SHALL check drafts against the same rules as set import, plus the set size limit. Each problem SHALL be described in terms of the card and field as the author sees them. A draft's page SHALL list all of its problems, each leading to the place to fix it, and a card's editor SHALL show that card's problems beside their fields.

#### Scenario: Missing ability text
- **WHEN** a Character named "Night Courier" has no Tier 2 text
- **THEN** the draft lists a problem naming "Night Courier" and "Tier 2 text", and choosing it opens that card

#### Scenario: Unbalanced suits
- **WHEN** a draft has 2 Characters in Spades and 1 in every other suit
- **THEN** the draft lists a problem showing the number of Characters in each suit

#### Scenario: Nothing to fix
- **WHEN** a draft meets every rule
- **THEN** its page says it is ready to release

### Requirement: Text length limits
Fields with a length limit in the set format SHALL NOT accept more text than the limit, and long text fields SHALL show how much of the limit is used.

#### Scenario: Ability text at the limit
- **WHEN** the author has typed 600 characters of ability text
- **THEN** no more can be typed and the field shows 600 of 600

### Requirement: Delete a draft
The user SHALL be able to delete a draft after confirmation. Its cards and images SHALL be removed from the device. A set already released from it SHALL stay installed.

#### Scenario: Delete after release
- **WHEN** the user deletes a draft whose set was released
- **THEN** the draft is gone, and the released set is still in the Library

#### Scenario: Never released
- **WHEN** the user asks to delete a draft that was never released
- **THEN** the confirmation says that the draft can't be recovered
