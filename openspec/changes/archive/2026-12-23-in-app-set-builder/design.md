# Design

## Context

See proposal.md for motivation and `specs/` for behavior. What the approach builds on:

- `packSet(readFile)` (`src/sets/pack.ts`) already validates a manifest plus its images, builds a reproducible zip and reads it back with the importer. It has no Node dependencies, so it runs in the app.
- `validateManifest` (`src/sets/validate.ts`) returns every problem as a `SetIssue` with a field path such as `characters[3].abilities.tier2.text`, and copes with incomplete input.
- `installSet` and `commitSetImport` install atomically. `SetStorage` abstracts the `sets/` folder and has an in-memory version for tests.
- `cleanUpSetStorage` deletes every directory in `sets/` that no installed set references, so drafts can't live there.
- Zipping, SHA-256 and inflating are pure JS on the UI thread. scrypt in pure JS already takes about 90 s on a Pixel 9a, so the cost of large images matters.
- The app uses `expo-camera` for QR scanning, and Android release builds block the `INTERNET` permission.

## Goals / Non-Goals

**Goals:**
- One set of rules: the builder checks, packs and installs with the code that import and `set:pack` use.
- Leave one clear place where `signed-set-authorship` adds a signature.

**Non-Goals:**
- A general form library or image pipeline.
- Changing the output of `set:pack`. The bundled demo zip must stay byte-identical.

## Decisions

### A draft is an unfinished manifest plus a folder of images

A draft is stored as JSON shaped like `set.json`, but with every string allowed to be empty. Its images sit in `drafts/<draftId>/` at the archive paths that the JSON references. Releasing is then: tidy the JSON, write `set.json`, call `packSet`. Copying an installed set is the reverse.

Migration 7 adds:

```sql
CREATE TABLE set_drafts (
  id TEXT PRIMARY KEY,
  set_id TEXT NOT NULL UNIQUE,
  draft_json TEXT NOT NULL,
  released_version TEXT,
  released_hash TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
```

`UNIQUE` on `set_id` enforces one draft per set. `released_version` and `released_hash` describe the latest release, or the installed set that a new-release draft was copied from.

*Alternative: a table per draft card.* More code and migrations, for queries nobody needs. A draft has at most 64 cards and is always loaded whole.

`src/builder/draft.ts` holds the draft type and pure functions: create, copy, edit, and `toManifest(draft, version)`. `toManifest` leaves out empty optional fields and base stats that equal the defaults, as the format docs advise. It drops `$schema`.

### Ids are generated once and never change

Set and universe ids are a slug of the first name plus 6 random characters, such as `harbour-nights-7k2f9x`. A name with no usable letters falls back to `set-…` or `universe-…`. Card ids are `character-` or `ace-` plus 8 random characters. All use lowercase letters and digits from `expo-crypto`'s random bytes.

The random part matters because the format has no registry: without it, two authors who both name a set "Core" would overwrite each other's sets on other players' devices. Fixing card ids at creation means the id also serves as the draft's own key for navigation, and renaming never breaks a deck.

*Alternative: ids the author types.* The format docs need several paragraphs to explain what not to do with them. A phone form shouldn't.

### Copies come from the installed folder

"Edit a copy" on the set page opens a small screen with the two choices. The copy reads the installed manifest and copies its referenced files byte for byte into a new draft folder, then inserts the row. If it is interrupted, the leftover folder is removed at the next launch, like `cleanUpSetStorage` does for sets.

Until signing exists, the app can't tell who wrote a set. The screen says what a new release does and leaves the choice to the user. This gives nobody new powers: anyone can already edit a zip and repack it. `signed-set-authorship` can later restrict "new release" to the key that signed the set. The demo set only allows a new set, because the app upgrades the demo id by itself at launch.

`SetStorage` gains `readFile`, and `expoSetStorage` becomes a factory taking the root folder name, used for both `sets` and `drafts`.

### One open draft in a store, saved as you type

A zustand store holds the open draft. Editor screens change it through one `edit(fn)` function and never write to SQLite themselves, so two screens in the stack can't overwrite each other. Saves are debounced by 500 ms and run one at a time. They are flushed when a field loses focus, when a screen closes, when the app goes to the background, and before a picker or a release opens. A failed save shows an error, and the next edit tries again.

Flushing before the picker also covers Android ending the activity while the picker is open: the author loses only that image choice.

### Problems come from the import validator

`checkDraft` runs `validateManifest(toManifest(draft, '0.0.0'))` and adds the 8-per-suit check. It then maps each issue path to a place in the builder: the card id, the field, and a label such as "Night Courier: Tier 2 text". Raw paths are never shown. An issue with no known mapping is still listed with its raw path, so nothing blocks a release without being shown.

The limit is a new constant, `MAX_CARDS_PER_SUIT = 8`, in `src/sets/schema.ts`, but the schema doesn't use it. `docs/roadmap.md` says to add it to the format before `carbon-copies`. Until then, enforcing it on import would reject sets that are valid today.

Text inputs use `maxLength` from `LIMITS`. Both count UTF-16 units.

### Images: two system pickers and one re-encode

- **Photos:** `expo-image-picker`'s `launchImageLibraryAsync`, without `allowsEditing` or `exif`, and with `shouldDownloadFromNetwork` left off. It needs no permission request.
- **Files:** the existing `expo-document-picker` with `type: 'image/*'`. Transparent frames are usually saved as files, and Photos isn't reachable from the iOS file picker, so both are needed.

Every chosen image goes through `expo-image-manipulator`: decode within 1200 × 1200 for art or 1050 × 1050 for frames (`maxWidth` and `maxHeight` keep the memory use down), then save as WebP. Smaller images are not enlarged. WebP keeps transparency and is much smaller than PNG. Re-encoding pixels is also what removes EXIF data, including location. The result is checked with `sniffImage` and the 5 MiB limit before it is stored.

Each stored image gets a new random file name (`art/<random>.webp`, `frames/<random>.webp`), so replacing one never shows a stale cached picture. The old file is deleted after the draft is saved. `packSet` only includes referenced files, so a leftover can't end up in a release.

*Alternatives:* storing the original file would leak location data and produce huge sets. Cropping to 4:3 in the app is image editing, which is out of scope: the card view already crops around the centre.

Images copied from an installed set are kept as they are. They were already shared.

### Image picker plugin must not break the QR scanner

`expo-image-picker`'s config plugin adds `RECORD_AUDIO` by default, and `cameraPermission: false` would block `CAMERA` on Android, which `expo-camera` needs. So the plugin is configured with `microphonePermission: false` and with `cameraPermission` set to the same string the `expo-camera` plugin uses. Both read it from one constant in `app.config.ts`.

### Release: pack, confirm, install, record, share

`src/builder/release.ts` runs these steps in order:

1. Flush the draft, then check it and the version (`compareVersions`).
2. Pack with `packSet`.
3. Compare with the installed set. If decks would lose cards, ask for confirmation, as import does.
4. Install with `commitSetImport`.
5. Save `released_version` and `released_hash`.
6. Write the zip to the cache folder, open the share sheet, delete the file.

Failure before step 4 finishes changes nothing. Failure in step 6 leaves a finished release that can be shared again. Signing later goes between steps 1 and 2.

Two additions to `packSet` avoid slow, repeated work on the phone:

- It takes an option to store images uncompressed (level 0), since WebP and JPEG don't shrink further. `set:pack` keeps level 9, so its zips don't change.
- It returns the `LoadedSet` it already read back, so installing doesn't unzip and hash everything again. `prepareSetImport` is split so that it accepts one.

### Sharing the latest release again uses the installed copy

The installed folder already holds the release's exact `set.json` and images. If the installed set's hash equals `released_hash`, the app packs that folder again. The content hash covers only those files, so it is the same. Keeping a copy of every released zip would double the storage for no gain.

### The PDF uses the same renderer as `set:pack`

pdfkit has a browser build with no Node built-ins (it uses `fflate` and `fontkit`), so the drawing code moves from `scripts/` to `src/print/` and both sides call it. What differs is passed in:

| | `set:pack` | App |
| --- | --- | --- |
| Fonts | Read from `node_modules` | Bundled assets |
| Logo | Read from `assets/` | The same SVG as text in the code, checked by a test, as Android release builds can't bundle an SVG to read |
| Images to PNG or JPEG at print size | `sharp` | `expo-image-manipulator` |
| pdfkit build | Node | Browser |

pdfkit is loaded only when a PDF is exported, so it doesn't slow the app's start. The PDF is drawn from the installed set's manifest and images, so it works the same for imported sets, the demo set and the author's own releases, and never shows a draft's later edits.

Exporting has its own screen, `print/[setId]`, with the paper size, the warning about unprintable characters and the export button. The set page and the release screen both open it, so there is one implementation.

*Alternative: `expo-print`,* which turns HTML into a PDF. It would need a second layout in HTML and CSS that could drift from the first, and page breaks and margins depend on each platform's web view.

### Screens

Routes in the Library stack, kept thin like the existing ones:

| Route | Screen |
| --- | --- |
| `drafts/index` | Draft list, "New set" |
| `drafts/new` | Set name and universe |
| `drafts/[draftId]/index` | Draft page: problems, cards by suit with an add button per type, links to the rest |
| `drafts/[draftId]/details` | Set and universe details |
| `drafts/[draftId]/frames` | Frame per suit |
| `drafts/[draftId]/card/[cardId]` | Card editor, with a preview using `CardView` |
| `drafts/[draftId]/release` | Summary, version, release, share again, link to the PDF export |
| `print/[setId]` | PDF export of an installed set, opened from its page or the release screen |
| `copy/[setId]` | New release or new set |

`CardView` takes a finished `Card`, so the preview fills empty names and texts with placeholders. `CardView` itself doesn't change.

## Risks / Trade-offs

- [Unfinished drafts are lost with the phone, because backups leave them out and only valid drafts can be exported] → A deliberate choice. The export screen says so, and any released set can be reopened from its file.
- [Someone releases over another author's set and passes it on] → Already possible with `set:pack`. The copy screen explains it, the release screen makes no claim about who wrote the set, and signing fixes it next.
- [Packing 64 cards with art freezes the screen for several seconds] → Images are small WebPs and stored uncompressed, and hashing happens once per release. The busy state is shown before the work starts. Task 6.4 measures it on a device.
- [WebP encoding or metadata removal differs between iOS and Android] → The docs list WebP for both platforms. Task 4.4 checks real output from both with `exiftool`. If WebP fails on one, fall back to JPEG for art and PNG for frames there; the format accepts both.
- [Writing long ability text on a phone is slow] → Autosave means it can be done in pieces. Authors with a computer still have `set:pack`.
- [Library upgrades from other players' files can overtake a draft, so the installed version is newer than the draft] → The version check compares against the installed version too.

- [pdfkit doesn't run in Hermes, or is too slow for a large set] → Task 7.1 tries it on a device before the rest of the PDF work. Done on 2026-12-23 in a development build: a one-page trial with all four fonts took about 2 seconds and opened correctly. Each image is embedded once per PDF, however many cards use it, to keep large sets fast. Task 7.5 measures a full set. If it fails, stop and decide with the user. Don't switch to a second layout unasked.

## Device checks

On 2026-12-23 the user confirmed the four checks on real phones: images (4.4), releasing a 64-card set (6.4), exporting its PDF (7.5) and the two-phone run (9.2). The times for 6.4 and 7.5 were not recorded.

## Migration Plan

Migration 7 only adds a table. Existing sets, decks and backups are untouched. An older app version refuses a database from a newer one, as it does today. The new native modules mean a new build is needed for installed copies; Expo Go already includes both.
