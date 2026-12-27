# Proposal

## Why

Someone who hears about Samizdat has only the full rules or one README paragraph to go on. Neither quickly shows what a duel looks like. A single page that plays through the main ideas as you scroll gives people a feel for the game and a reason to read the rules. It is an overview: it doesn't teach the whole game or replace the rules.

## What Changes

- **A one-page static website** in a new `site/` folder, read by scrolling from top to bottom. Eight short scenes each get one idea across, with a sentence or two and, between the title and the closing scene, a diagram that animates with the scroll:
  1. **Title:** a dueling card game played with ordinary playing cards.
  2. **Your deck:** those playing cards stand in for a Leader, Characters and Aces.
  3. **Summon:** face cards bring a Character out, and more of them make it stronger.
  4. **Power up:** number cards add Attack or Defense, and Aces trigger a one-off effect, then add one of each.
  5. **Recruit:** three matching number cards trade for a face card from the deck.
  6. **Fight:** one attack gets through and one is blocked.
  7. **Win:** the opposing Leader falls from 20 to 0.
  8. **Play it:** the rules have the rest, with links to them, the app, the House Rules set and making your own set.
- **Existing branding:** the logo, wordmark, palette and typewriter face already used by the icon and the printed documents.
- **Real cards as examples**, taken from the bundled Underground Press demo set.
- **Works for everyone:** phone and desktop, reduced motion, keyboard and screen reader, and without JavaScript.
- **Private like the app:** the page loads nothing from other hosts, sets no cookies and has no analytics.
- A README section on viewing and publishing the site.

**Out of scope:**
- Choosing a host, a domain or a deployment workflow. The result is a folder that any static host can serve.
- Social preview images and other metadata that need the final public address.
- Teaching someone to play. Setup, turn order, action limits, the board layout, dice, the stat cap, interrupts and other details are left to the rules, which the page links to.
- A playable demo, or any simulation of the game that the reader controls.
- Translations, a dark theme, and more than one page.
- Any change to the mobile app, its web target, the rules or the demo set.

## Capabilities

### New Capabilities
- `overview-site`: the public one-page introduction to the game: the ideas it shows, how its diagrams respond to scrolling, its branding, accessibility and privacy.

### Modified Capabilities

None. The app's no-network requirement (`app-shell`) covers the app, which this change doesn't touch.

## Impact

- New `site/` folder: one HTML page, one stylesheet, one script, two font files with their license, and a favicon. No build step.
- New test `scripts/__tests__/site.test.ts`, with `jsdom` declared as a devDependency (it is already installed indirectly).
- `README.md`: a short section on the site.
- Nothing is added to the app bundle or its dependencies.
