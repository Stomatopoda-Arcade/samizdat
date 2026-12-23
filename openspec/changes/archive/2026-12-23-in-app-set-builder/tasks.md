# Tasks

Read the Expo SDK 58 docs for each Expo API before using it (AGENTS.md). Load nvm before running `npm` or `npx`.

## 1. Roadmap and dependencies

- [x] 1.1 Update `docs/roadmap.md`: put `in-app-set-builder` first in the hand-to-hand table and `signed-set-authorship` second. The builder row says it exports unsigned sets. The signing row says it signs releases from the builder and from `set:pack`. Verify by reading the table and checking that the rest of the file agrees with it.
- [x] 1.2 Add `expo-image-picker` and `expo-image-manipulator` with `npx expo install`, and configure the picker plugin in `app.config.ts` as in design.md (no microphone permission, one shared camera text). Verify that `npx expo-doctor` passes, and that `npx expo config --type introspect` shows `CAMERA` still allowed and `RECORD_AUDIO` not requested on Android.

## 2. Draft model and storage

- [x] 2.1 Add `MAX_CARDS_PER_SUIT` to `src/sets/schema.ts`, and `src/builder/ids.ts` for set, universe and card ids. Verify with unit tests: ids pass the format's rules, two calls with one name differ, and names that are very long or have no Latin letters work. Verify that `set.schema.json` is unchanged with the existing docs test.
- [x] 2.2 Add `src/builder/draft.ts`: the draft type, creating a draft, adding, editing and removing cards, changing suit, the 8-per-suit guard and `toManifest`. Verify with unit tests, including that a filled-in draft passes `validateManifest`, and that empty optional fields and default stats are left out.
- [x] 2.3 Add migration 7 (`set_drafts`) and `src/builder/repository.ts` (list, get, save, delete, record a release). Verify with tests on a migrated test database, including upgrading from version 6 and rejecting a second draft with the same set id.
- [x] 2.4 Give `SetStorage` a `readFile`, turn `expoSetStorage` into a factory for a named root folder, and add draft storage with launch-time cleanup of folders without a draft. Verify with tests that set cleanup never touches drafts, that draft cleanup keeps drafts in use, and that the existing installer tests pass.
- [x] 2.5 Add the open-draft store with debounced, serialized saves and flushing. Verify with fake-timer tests: quick edits make one save, a flush saves at once, saves never overlap, and a failed save reports an error and keeps the edit.

## 3. Copies and checks

- [x] 3.1 Add `src/builder/copy.ts`: copy an installed set to a draft as a new release or a new set, open an existing draft for the same set id, and refuse a new release of the demo set. Verify with tests for each scenario in "Start from an installed set" and "One draft per set", including that a failed copy leaves no draft.
- [x] 3.2 Add `src/builder/check.ts`: `checkDraft` with mapped locations and labels, and the set size check. Verify with tests for missing text, unbalanced suits, no cards, 9 cards in a suit and a ready draft, and that no raw manifest path appears for any schema field.

## 4. Images

- [x] 4.1 Add `src/builder/images.ts`: choose from photos or files, re-encode as in design.md, check the type and size, and delete the temporary files. Verify with tests using mocked pickers and manipulator: cancelling, an unreadable file, an oversized result, and different size limits for art and frames.
- [x] 4.2 Add setting, replacing and removing card art and suit frames on a draft, deleting the old file after the save. Verify with tests that a replaced image is gone, and that a failed save keeps the old image and its reference.
- [x] 4.3 Build the frames screen and a reusable image field with "Choose from photos", "Choose from files" and "Remove". Verify with component tests for each action and for the error text.
- [x] 4.4 On an iPhone and an Android phone (done by the user: there are no simulators here), choose a geotagged HEIC or JPEG photo and a transparent PNG frame. Verify with `exiftool` on the stored or released images that they are WebP without location, camera or date tags, at most 1200 px, and that the frame is still transparent. If one platform fails, apply the fallback in design.md.

## 5. Editor screens

- [x] 5.1 Add the draft list and new-set screens and routes, and a "Set builder" button in the Library, including when it is empty. Verify with router tests: starting a set in a new and in an existing universe, the display name as author, and drafts not appearing in search or in the deck builder's set list.
- [x] 5.2 Add the draft page (problems, cards by suit, add and delete) and the details screen. Verify with router tests that choosing a problem opens the right card, that adding is blocked at 8 per suit with the limit shown, and that deleting asks first and leaves a released set installed.
- [x] 5.3 Add the card editor: all Character and Ace fields, stat steppers, timing choices with custom text, tags, length counters, inline problems, removal, and a preview through `CardView` with placeholders. Verify with component tests for each field type and for previewing an unfinished card.
- [x] 5.4 Add "Edit a copy" to the set page and the copy screen, with the text explaining what a new release does. Verify with router tests for both choices, the demo set, and an existing draft.

## 6. Release and sharing

- [x] 6.1 Extend `packSet` with the option to store images uncompressed and with the `LoadedSet` in its result, and let `prepareSetImport` accept a loaded set. Verify that the existing pack tests pass with the demo zip byte-identical, and with a new test that both compression settings give the same content hash.
- [x] 6.2 Add `src/builder/release.ts` with version suggestion and checks, and the release steps in design.md. Verify with tests: suggestions after 1.2.3 and with a newer installed version, a blocked version, a draft with problems, an install failure that changes nothing, unused images left out, and a released zip that `readSetArchive` accepts.
- [x] 6.3 Add the release screen and sharing (file name from set name and version, temporary file deleted), and sharing the latest release again. Verify with tests that an edited draft shares its last release with the same hash, that it isn't offered once the set is removed, and that losing deck cards asks for confirmation.
- [x] 6.4 On the slowest phone available (done by the user), release a set with 64 cards that all have art. Verify that the busy state shows, that it finishes without a crash, and record the time in design.md. If it takes more than 15 seconds, raise it before archiving.

## 7. PDF print sheet

- [x] 7.1 Move the fonts, `pdfkit` and `fontkit` into the app's dependencies and draw a small PDF with the shared fonts using pdfkit's browser build. Verify that a production bundle builds with `npx expo export`, and on a real phone (done by the user) that the PDF opens with the right fonts. If it doesn't work, stop and ask.
- [x] 7.2 Move the drawing code to `src/print/`, with fonts, logo and image conversion passed in, and have `set:pack` and `rules:pdf` use it. Verify that the existing print tests pass and that both scripts' PDFs look the same as before.
- [x] 7.3 Add the app's side: bundled fonts and logo, and image conversion with `expo-image-manipulator` that keeps transparency. Verify with tests that sizes and formats match those of `scripts/print-images.ts`.
- [x] 7.4 Add the PDF export screen for any installed set (`print/[setId]`), with the paper size and the warning about unprintable characters, opened by "Export PDF" on the set page and the release screen. Verify with router tests for each scenario in `specs/set-print-sheet/spec.md`.
- [x] 7.5 On the slowest phone available (done by the user), export the PDF of a 64-card set with art. Verify that it matches `set:pack`'s PDF of the same set, and record the time in design.md. If it takes more than 60 seconds, raise it before archiving.

## 8. Backup notice and docs

- [x] 8.1 Say on the export screen that set drafts aren't in the backup, when there are any. Verify with a component test with and without drafts, and a test that importing a backup leaves drafts in place.
- [x] 8.2 Add "Building a set in the app" to `docs/set-format/README.md`: what the builder does, generated ids, the 8-per-suit limit, image handling, unsigned releases, exporting the PDF of any installed set, and moving a `set:pack` set into the app. Mention the builder in `README.md`. Verify that the docs tests pass and by reading both.

## 9. Final checks

- [x] 9.1 Run `npm run lint`, `npx tsc --noEmit` and `npm test`. Verify that all pass, and that no networking code was added.
- [x] 9.2 On two phones in airplane mode (done by the user): build a small set, release it, send it by AirDrop or Quick Share, import it on the other phone and duel with it. Then release a new version and import it as an upgrade. Verify that decks keep their cards, and that QR scanning still works in a release build.
