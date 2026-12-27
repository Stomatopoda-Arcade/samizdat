# Tasks

## 1. Page foundation

- [x] 1.1 Add `jsdom` as a devDependency and create `site/index.html`, `site/style.css` and `site/script.js` with eight empty scenes in spec order, each but the title with a numbered key-badge heading. Add `scripts/__tests__/site.test.ts` checking scene order, a single `h1` and a heading per scene. Verify that `npx jest scripts/__tests__/site.test.ts` passes.
- [x] 1.2 Copy DejaVu Sans Mono regular and bold with their `LICENSE` into `site/fonts/`, and define the palette, type scale and light, red and ink section styles (Design 6, 7). Verify with tests that the CSS uses only the spec's colours and that `site/` totals under 1 MB.
- [x] 1.3 Add the logo and wordmark as inline SVG and `site/favicon.svg`. Verify with a test that the logo's shapes and colours match `assets/logo/icon.svg` and the wordmark paths match `assets/itch/cover.svg`.
- [x] 1.4 Add tests that every `src`, stylesheet, font and icon URL is relative and exists, and that the script uses no network, cookie or storage API. Verify that they pass and that adding a remote font URL makes them fail.

## 2. Scroll engine

- [x] 2.1 Implement sticky scenes, progress-to-step calculation and `data-show` toggling in `site/script.js` (Design 2, 3). Verify with tests that stubbed section positions give the first, middle and last steps, that going back gives the same steps, and that the correct step is set on load.
- [x] 2.2 Add the reduced-motion and too-tall fallbacks, reacting to resize, font loading and a changed motion setting (Design 4). Verify with tests that reduced motion leaves out the `animated` class and that a scene taller than its stage becomes static at its last step.
- [x] 2.3 Add a test that the elements authored with `on` are exactly those whose `data-show` range includes their scene's last step. Verify that it fails when one `on` is removed.

## 3. Scenes

- [x] 3.1 Draw the playing cards, Character cards, D20 and key badge in SVG, with the D20 and badge as shared symbols. Verify by eye in a browser at 320 px and 1280 px wide that all text is legible.
- [x] 3.2 Build the title scene with its one-time key press and wordmark animation and the scroll cue. Verify in a browser that everything fits the first screen at 320 × 568 and 1280 × 800.
- [x] 3.3 Build the deck scene (Design 8) with its text and `aria-label`. Verify with a test that every example card's name, suit and ability text on the page matches `sets/demo/set.json` and that the Leader isn't one of the four Characters.
- [x] 3.4 Build the summon and power up scenes. Verify with a test that walks the steps: one, two and three face cards show 1, 2 and 3 tiers, and Attack / Defense reads 0/1, 1/1, 1/2 and 2/3.
- [x] 3.5 Build the fight and win scenes. Verify with a test that the Leader's HP reads 20, 17, 17, 17 and then 20, 13, 6, 0, and that the win message shows at the last step.
- [x] 3.6 Build the recruit scene. Verify with a test that three 8s are shown, then a Queen of one of their suits, and that only the Queen remains at the last step.

## 4. Closing scene and documentation

- [x] 4.1 Build the "play it" scene, with the full rules as the main link and links to the releases page, the House Rules set, `docs/set-format/README.md` and the repository on GitHub. Verify with a test for the five addresses, and that both linked files exist in the repository.
- [x] 4.2 Edit the copy so it reads as an overview of the game, and check that nothing contradicts `docs/rules.md`. Verify that a test counts 250 words or fewer and that each scene has one or two sentences.
- [x] 4.3 Add a "Website" section to `README.md`: open `site/index.html` to view it, copy `site/` to any static host to publish it, and reread it if the game's basics change. Verify that the steps work as written.

## 5. Integration checks

- [x] 5.1 In Firefox and Safari, scroll the whole page down and up at 320 × 568, 390 × 844, 667 × 375, 768 × 1024 and 1440 × 900. Verify no sideways scrolling, overlap or clipped content, and report any browser that couldn't be checked, including Chrome and real phones.
- [x] 5.2 Verify in a browser that with reduced motion on, and separately with JavaScript off, all eight scenes show their complete final state with no extra scrolling distance.
- [x] 5.3 Serve the repository root with a local static server, open `/site/` and scroll to the end with the network panel open. Verify that every request goes to the local host and succeeds, then open the file directly from disk and verify that it behaves the same.
- [x] 5.4 Tab through the page and inspect its accessibility tree. Verify visible focus on every link, one description per diagram, and at least 4.5:1 contrast for every text and background pair used.
- [x] 5.5 Verify that `npm run lint`, `npx tsc --noEmit` and `npm test` pass.
