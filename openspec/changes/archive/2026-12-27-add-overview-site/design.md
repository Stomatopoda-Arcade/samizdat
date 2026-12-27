# Design

## Context

- The brand exists as `assets/logo/icon.svg` (the key and jester's cap), the outlined wordmark in `assets/itch/cover.svg`, and the palette and key badges in `src/print/style.ts`. The app's own UI theme (`src/ui/theme.ts`) is a neutral light/dark theme with a blue accent and is not the brand, so the site doesn't use it.
- Printed documents use DejaVu Sans Mono, installed from `dejavu-fonts-ttf` as TTF only: regular and bold are about 340 KB each. It has the four suit symbols.
- The demo set `sets/demo/set.json` has two Characters and one Ace per suit and no card art. Its Characters set no base stats, so each is 0 Attack / 1 Defense.
- The repo's Expo web target (`npm run web`) is the app itself and is unrelated to this site.

## Goals / Non-Goals

**Goals:**
- Diagrams that are a pure function of scroll position, so scrolling back, jumping and reloading need no special handling.
- One authored state, the final one, that serves no-JavaScript, reduced motion and short screens alike.
- Files a contributor can open and edit with no toolchain.

**Non-Goals:**
- Teaching the game. When a detail needs explaining, leave it out of the diagram rather than add text.
- Sharing code with the app or the PDF renderer. The site copies a handful of constants, and tests compare them with their source.
- Pixel parity with the app's card view.

## Decisions

### 1. Hand-written files in `site/`, no framework or build
`index.html`, `style.css`, `script.js`, `fonts/` and `favicon.svg`. All URLs are relative. The script is a classic script, not a module, because browsers refuse to load modules from `file://`.

*Alternatives:* An Expo Router web page would ship the React Native runtime for a static document and mix the site into the app. A static site generator adds a toolchain for one page. `docs/` as the folder would mix it with the Markdown docs.

### 2. Sticky scenes, with steps computed from scroll position
Each animated scene is a tall `<section>` holding a `position: sticky` stage one screen high (`100svh`, so a phone's collapsing address bar doesn't resize it). The section adds roughly 60 % of a screen of scrolling per step. A passive `scroll` listener, throttled with `requestAnimationFrame`, computes `progress = clamp(-rect.top / (rect.height - stageHeight), 0, 1)` and `step = min(steps - 1, floor(progress * steps))`. When the step changes, the script updates the scene, and CSS transitions of 300–500 ms draw the movement between states.

Steps rather than continuous scrubbing: a diagram is never left half-way between two states when the reader stops, and each step can be read as a still picture.

*Alternatives:* CSS scroll-driven animations (`animation-timeline`) need a fallback for browsers without them, meaning two mechanisms to test, and can't easily express changing dice values. GSAP ScrollTrigger is heavier than this needs and its license isn't an open source one, which sits badly in a GPL repository. `IntersectionObserver` alone reports entering and leaving, not progress within a scene.

### 3. Final state in the HTML, steps as ranges
An element that comes and goes has `data-show="2-4"`, the steps when it is visible, or `data-show="2-"` for "from 2 on". An element that moves or changes style is matched in CSS by the scene's `data-step`. The script toggles the class `on` for each `data-show` element. The HTML is authored with `on` already set on exactly the elements visible at the last step, so without the script the page is already correct. A test recomputes this from the ranges, so the two can't disagree.

Changing numbers, such as Attack, Defense and HP, are stacked elements with adjoining ranges rather than text the script writes.

### 4. When the page doesn't animate
The script, loaded in the `<head>`, adds `animated` to `<html>` only when `prefers-reduced-motion` is `no-preference`. Tall sections, sticky stages and transitions all sit under that class. After layout, on resize and once fonts load, the script measures each scene. On a short screen the diagram first shrinks, down to 14.5rem tall, where its text is still about 11 px. If the scene is still taller than the stage, it gets `static`, which returns it to normal height and its last step. This covers landscape phones and enlarged text without guessing breakpoints. A change to the motion setting while the page is open is applied immediately.

### 5. Inline SVG diagrams
Each diagram is an inline SVG in the HTML, with shared `<symbol>`s for the D20, the key badge and the logo on the card backs. Cards are plain rectangles with their own text. All use a 360-unit-wide viewBox with text no smaller than 15 units, which stays above 11 px on a 320 px phone with 24 px side margins. Text sits above the diagram on narrow screens and beside it from 900 px.

Each SVG is `role="img"` with an `aria-label` describing the whole sequence. That makes its contents presentational, so step changes aren't announced.

*Alternatives:* canvas has no styling, scaling or no-script fallback. Separate SVG files can't be styled by the page's step.

### 6. Look
- Sections alternate between key face with ink text and press red for the title and winning scenes; ink fills the last. Scene headings carry a numbered round key badge, as in the rules PDF.
- Contrast, measured: ink on key face 14.9, muted ink on key face 6.3, key face on red 4.6, white on red 5.3, ring on ink 11.6. Red on key ring (3.6) and red on ink (3.3) are below 4.5, so red text appears only on white and key face.
- Movement echoes the brand: the title key presses down and the wordmark strikes one letter at a time; cards slide and turn over. The title animation plays once on load, with the final state as its base style.
- The wordmark is the outlined path group from `cover.svg`, so it needs no extra font.

### 7. Fonts
Copy `DejaVuSansMono.ttf` and `DejaVuSansMono-Bold.ttf` unchanged with the package's `LICENSE`, and load them with `font-display: swap`, falling back to `ui-monospace, Menlo, Consolas, monospace`. Together they are about 670 KB, within the 1 MB budget.

*Alternative:* subsetting to WOFF2 would cut this to tens of kilobytes but needs a new font tool and a step to rerun whenever the text gains a character. Worth doing later if load time matters; nothing else would change.

### 8. The example, scene by scene
One example runs through the page, using the demo set. Each scene has at most four steps.

| Scene | Steps |
| --- | --- |
| Your deck | Nine ordinary playing cards → Joker becomes the Leader, Ink Chemist → face cards become Night Courier ♠, Kitchen Poet ♥, Paper Smuggler ♦, Street Crier ♣ → Aces become Midnight Edition, Hidden Shelter, Paper Stockpile, Barricade |
| Summon | Empty space → J♠ brings out Night Courier, Tier 1 → Q♠, Tier 2 → K♠, Tier 3 |
| Power up | Night Courier at 0 Attack / 1 Defense → 4♠, Attack 1 → 7♠, Defense 2 → A♠, Midnight Edition: "Draw two cards.", then Attack 2, Defense 3 |
| Recruit | Empty spaces and the deck → 8♠ 8♥ 8♣, "Three of a kind" → Q♥ comes out of the deck into the hand → the three 8s are shuffled into the deck |
| Fight | Night Courier (Attack 3) faces a Leader on 20 → unblocked, 20 to 17 → a later attack, Street Crier blocks → Street Crier is defeated, Leader still on 17 |
| Win | 20 → 13 → 6 → 0 |

The diagrams simplify but stay legal:
- Ink Chemist leads because its leader ability doesn't change stats. The Typesetter's would add 1 Defense to Night Courier and need explaining.
- Cards appear one after another without saying how many can be played in a turn. The copy must not suggest they all fall in one turn.
- Street Crier blocks with 1 Attack / 2 Defense and Night Courier has 3 Defense, so only the blocker is defeated.
- What the scenes leave out, such as Night Courier drawing cards when it hits or interrupt Aces going face down, is left to the rules.

### 9. Tests
`scripts/__tests__/site.test.ts` loads the page in `jsdom` and checks: scene order and headings; demo card names, suits and ability text against `set.json`; logo shapes against `icon.svg` and colours against `PALETTE`; authored final state against `data-show` ranges; step selection by stubbing section positions; no external resource URLs and no storage, network or analytics calls in the script; word count; and total size. `jsdom` is already in `node_modules` indirectly and is declared so the test doesn't rely on that.

Layout, movement and contrast in context are checked by eye in browsers, as jsdom does no layout.

## Risks / Trade-offs

- [A rules change makes a scene wrong] → Accepted without an automatic check. The page shows only the game's basic ideas, which rarely change, and a test on the rules version would fail on every small rules edit. The README asks for a reread when one of those basics changes.
- [Simplifying misleads someone into thinking they know the rules] → The last scene says that the rules have the rest, and the rules are its main link.
- [Tall sticky sections feel slow] → At most four steps per scene and about 60 % of a screen each; adjust the one CSS variable after trying it on a phone.
- [Sticky positioning silently fails if an ancestor gets `overflow: hidden`] → Prevent sideways overflow in the diagrams themselves; the browser check covers every scene.
- [Large fonts on slow connections] → Text shows at once in a fallback monospace face, then swaps.
- [The repository rule "never add networking code" is read as covering the site] → The site has none; it only has ordinary links.

## Migration Plan

Nothing to migrate. Publishing is copying `site/` to a static host, and rollback is removing it. GitHub Pages can't serve a folder called `site/` straight from a branch: it would need a small Actions workflow, which is left until a host is chosen.

## Open Questions

- Where the site will be hosted. It affects only a later deployment step and the social preview metadata, both out of scope here.
