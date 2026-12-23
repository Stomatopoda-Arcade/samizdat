# Proposal

## Why

Making a set today takes a computer, a checkout of this repository, a hand-written `set.json` and `npm run set:pack`. That shuts out most players, and hand-to-hand play depends on players having sets of their own to pass on. This change lets anyone with the app write, check, release and share a set.

It is built before `signed-set-authorship`, reversing the roadmap order. The set format doesn't change, so releases are unsigned, exactly like sets packed with `set:pack` today. The signing change will later add signing to the release step introduced here.

## What Changes

- The Library gains a set builder: a list of the author's set drafts, and screens to edit a draft's details, universe, Characters, Aces, art and suit frames.
- A draft starts from scratch, or from any installed set. A copy of an installed set is either a new release of that set (same id) or a new set (new id).
- Drafts are saved as the author types, and can be incomplete. Each draft shows what still has to be fixed, using the same rules as import.
- The builder enforces the decided set size: at most 8 Characters and 8 Aces per suit.
- Art and frames are images the author brings, chosen from the device's photos or files. The app shrinks them and removes their metadata, including location. It has no drawing or image editing tools.
- Releasing a draft gives it a version, checks it, installs it in the author's own Library and opens the share sheet with the set zip. The latest release can be shared again later.
- The PDF print sheet that `set:pack` writes can be exported from the app for any installed set, in A4 or US Letter. That includes imported sets, the demo set and the author's own releases.
- Backups don't include drafts, and the export screen says so.
- `docs/roadmap.md` is updated: the builder comes first and exports unsigned sets, and signing adds to it.

### Out of scope

- Signing releases, or showing who really wrote a set (`signed-set-authorship`).
- Any change to the set format, including enforcing the 8-per-suit limit on import or in `set:pack`.
- Drawing, cropping, filters, templates or any other image editing, and taking photos in the app.
- Exporting a set the author didn't release from this device's builder (a roadmap candidate).
- The Markdown setlist, which stays in `set:pack`, and PDFs of drafts that haven't been released.
- Moving unfinished drafts between devices, and working on a draft with other people.
- Reordering or duplicating cards, undo history, and checking card text against the writing advice in `docs/set-format/writing-characters.md`.

## Capabilities

### New Capabilities

- `set-builder`: creating, editing, checking and deleting set drafts on the device, including their cards and images.
- `set-release`: turning a draft into a versioned set: checks, version rules, installing it and sharing the zip.

### Modified Capabilities

- `data-backup`: "Export encrypted backup" no longer covers every user-data section. Set drafts are left out, and the user is told.
- `set-print-sheet`: the PDF can also be exported from the app, for any installed set.

## Impact

- Code: a new `src/builder/` module and `src/ui/builder/` screens, with routes under `app/(tabs)/(library)/`. Smaller changes to `src/sets/pack.ts`, `src/sets/storage.ts` and `src/sets/expoStorage.ts`, `src/sets/library.ts`, the Library home and set detail screens, and `src/ui/ExportBackup.tsx`.
- Tooling: the PDF drawing code moves from `scripts/` to `src/print/`, shared by the scripts and the app. The scripts' PDFs don't change.
- Data: one new SQLite table (migration 7) and a `drafts` folder in the app's documents.
- Dependencies: `expo-image-picker` and `expo-image-manipulator`, both Expo modules included in Expo Go. `pdfkit`, `fontkit` and the DejaVu Sans Mono fonts (about 1.2 MB) move from development tools into the app. No network use.
- App config: the `expo-image-picker` plugin, set up so that it adds no microphone permission and leaves the QR scanner's camera permission alone. This needs a new native build.
- Docs: `docs/roadmap.md` and `docs/set-format/README.md`.
