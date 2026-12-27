# overview-site Specification

## Purpose

Introduces newcomers to Samizdat on a single web page, where scrolling plays through short animated diagrams of the main ideas. It is an overview that leads to the rules, not a replacement for them.

## Requirements

### Requirement: Single scrolling page
The site SHALL be one page read by scrolling vertically, with these scenes in order: title, your deck, summon, power up, recruit, fight, win, and play it. Scrolling SHALL never be locked, redirected or snapped by the page.

#### Scenario: Reading top to bottom
- **WHEN** a visitor scrolls from the top of the page to the bottom
- **THEN** they pass the eight scenes in order without following a link or pressing a button

#### Scenario: Scrolling fast
- **WHEN** a visitor flings or drags the scrollbar past several scenes
- **THEN** the page moves with them at the browser's normal speed and shows the scene they stop at in its correct state

### Requirement: An overview, not a tutorial
The page SHALL present itself as an overview and SHALL NOT claim to be the rules or enough to play from. Each scene SHALL get across one idea in one or two sentences, and the page's visible text, leaving out text inside diagrams, SHALL total no more than 250 words.

#### Scenario: Word count
- **WHEN** the words of the page's visible text outside diagrams are counted
- **THEN** there are 250 or fewer

#### Scenario: Wanting the details
- **WHEN** a visitor finishes the page and wants to know how to play
- **THEN** the last scene tells them that the full rules cover the rest and links to them

### Requirement: Scroll-driven diagrams
Every scene between the title and the last SHALL have a diagram of at most four steps. It SHALL advance according to how far the visitor has scrolled through its scene, and SHALL stay in view until its last step has been shown. The step shown SHALL depend only on the scroll position.

#### Scenario: Scrolling forward
- **WHEN** a visitor scrolls down through the summon scene
- **THEN** the diagram stays on screen while its cards are played one after another, and scrolls away only after the last

#### Scenario: Scrolling back
- **WHEN** a visitor scrolls back up through a scene
- **THEN** its diagram steps back through the same states in reverse

#### Scenario: Arriving mid-page
- **WHEN** the page is opened or reloaded at a position partway through a scene
- **THEN** the diagram shows the step for that position without the visitor scrolling first

### Requirement: Title scene
The title scene SHALL show the logo, the `samizdat` wordmark, one sentence saying that Samizdat is a two-player dueling card game played with standard playing cards, and a cue to scroll.

#### Scenario: First screen
- **WHEN** a visitor opens the page on a phone or a desktop
- **THEN** the logo, wordmark, sentence and scroll cue are all visible before scrolling

### Requirement: Deck scene
The scene SHALL show ordinary playing cards turning into the parts of a deck they stand in for: the Joker into the Leader, face cards into Characters, and Aces into Aces with their own effects.

#### Scenario: Cards revealed
- **WHEN** a visitor reaches the last step of the scene
- **THEN** one Leader, four Characters and four Aces are shown with the playing cards that stand in for them

### Requirement: Summon scene
The scene SHALL show one face card bringing out its suit's Character, and further face cards of that suit making the Character stronger.

#### Scenario: Growing stronger
- **WHEN** a visitor scrolls through the scene
- **THEN** a J, Q and K of one suit are played in turn, and the Character gains an ability tier with each

### Requirement: Power up scene
The scene SHALL show an even number card raising a Character's Attack, an odd number card raising its Defense, and an Ace triggering a one-off effect and then raising both by 1.

#### Scenario: Numbers follow the cards
- **WHEN** a number card is played in the diagram
- **THEN** the Character's Attack rises by 1 for an even card, or its Defense rises by 1 for an odd card

#### Scenario: Ace stays after its effect
- **WHEN** the Ace is played in the diagram
- **THEN** its effect is shown, and the Character's Attack and Defense each rise by 1

### Requirement: Recruit scene
The scene SHALL show three matching number cards being traded for a face card from the deck, and SHALL say that this is done instead of playing a number card and works with three of a kind or a same-suit run of three.

#### Scenario: Three of a kind
- **WHEN** a visitor scrolls through the scene
- **THEN** three number cards of one rank are shown, a face card of one of their suits moves from the deck to the hand, and the three cards go into the deck

### Requirement: Fight scene
The scene SHALL show an unblocked attack damaging the opposing Leader, and a blocked attack in which the Characters fight each other and the Leader is unharmed.

#### Scenario: Unblocked attack
- **WHEN** the attack is not blocked in the diagram
- **THEN** the opposing Leader's HP drops by the attacker's Attack

#### Scenario: Blocked attack
- **WHEN** the attack is blocked in the diagram
- **THEN** the blocker takes the damage and the opposing Leader's HP doesn't change

### Requirement: Win scene
The scene SHALL show the opposing Leader's HP falling from 20 to 0 on a twenty-sided die, and say that this wins the duel.

#### Scenario: Leader falls
- **WHEN** a visitor reaches the last step of the scene
- **THEN** the die shows 0 and the win is announced

### Requirement: Next steps
The last scene SHALL point to the full rules as the way to learn the game, and SHALL link to the rules, the GitHub releases page for the Android app and printable rules, the House Rules set's releases page, the guide to making a set, and the source repository. It SHALL say that anyone can make and share a set.

#### Scenario: Learning to play
- **WHEN** a visitor reaches the last scene
- **THEN** the link to the full rules is the most prominent link

#### Scenario: Getting the app
- **WHEN** a visitor follows the app link
- **THEN** they arrive at the project's GitHub releases page

### Requirement: Accurate to the rules
Every statement, number and diagram state on the page SHALL agree with `docs/rules.md`, and every example card's name, suit and ability text SHALL match the bundled demo set. The page MAY leave rules out, but SHALL NOT contradict them.

#### Scenario: Example card
- **WHEN** a named card is shown on the page
- **THEN** its name, suit and any ability or effect text shown are those of that card in the demo set

### Requirement: Samizdat branding
The page SHALL use the existing logo geometry, the lowercase `samizdat` wordmark, a monospace typewriter face, and the palette press red `#C8321E`, ink `#1C1A17`, muted ink `#5A554D`, key ring `#D9D3C5`, key face `#F3EDDF` and white. It SHALL use no other hues, and red SHALL mark Hearts and Diamonds.

#### Scenario: Recognisably the same project
- **WHEN** a visitor compares the page with the app icon and the rules PDF
- **THEN** the logo, colours, typeface and round key badges match

### Requirement: Small and large screens
The page SHALL be usable from 320 CSS pixels wide upwards, in portrait and landscape, with no horizontal scrolling and with each scene's text and diagram fitting on screen together while the diagram animates. Where a screen is too short for both, the scene SHALL be shown unanimated in its final state.

#### Scenario: Small phone
- **WHEN** the page is viewed at 320 × 568
- **THEN** nothing is cut off, nothing overlaps, and the page doesn't scroll sideways

#### Scenario: Phone in landscape
- **WHEN** the page is viewed at 667 × 375
- **THEN** every scene's text and complete diagram can be read by scrolling

### Requirement: Reduced motion
When the visitor's system asks for reduced motion, the page SHALL show every diagram in its final state as ordinary content, with no scroll-driven or looping movement and no extra scrolling distance.

#### Scenario: Reduced motion on
- **WHEN** a visitor with reduced motion turned on opens the page
- **THEN** every scene shows its complete diagram and text, and nothing moves except the page itself

### Requirement: Works without JavaScript
With JavaScript unavailable, the page SHALL show all of its text and every diagram in its final state.

#### Scenario: Script blocked
- **WHEN** the page is opened with JavaScript turned off
- **THEN** all eight scenes are readable and no diagram is blank or stuck in its first state

### Requirement: Accessible content
The page SHALL have one top-level heading, a heading per scene, and a text description of what each diagram shows. Text SHALL have a contrast ratio of at least 4.5:1, information SHALL NOT be carried by colour alone, and links SHALL be reachable by keyboard with a visible focus outline.

#### Scenario: Screen reader
- **WHEN** a screen reader user reads the page in order
- **THEN** they hear each scene's heading, text and one description of its diagram, and not the diagram's individual parts or step changes

#### Scenario: Keyboard only
- **WHEN** a visitor presses Tab through the page
- **THEN** every link receives a visible focus outline in reading order

### Requirement: No third-party requests or tracking
The page SHALL load every resource from its own folder, SHALL make no requests to other hosts, and SHALL store nothing on the visitor's device and collect no analytics. Links to other sites SHALL open only when followed.

#### Scenario: Network monitored
- **WHEN** the page is loaded and scrolled to the end while network traffic is monitored
- **THEN** every request goes to the host serving the page

### Requirement: Static and portable
The site SHALL be plain files that work with no server-side code and no build step, from the root of a domain, from a subfolder, or opened directly from disk. All of its files together SHALL total no more than 1 MB.

#### Scenario: Opened from disk
- **WHEN** a contributor opens the page's HTML file in a browser from a clone of the repository
- **THEN** it looks and animates as it does when hosted

#### Scenario: Hosted in a subfolder
- **WHEN** the folder is served at an address such as `/samizdat/`
- **THEN** its fonts, styles, script and icon all load
