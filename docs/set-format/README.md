# Samizdat set format, version 1

A **set** is a group of Character and Ace cards that players install in the Samizdat app. Sets
belong to a **universe**. In free play, a duel deck uses cards from one set, and each player may
choose a different set from any universe. This page is for set
creators: it describes the file format, the rules a set must meet and how to pack and share it.

The machine-readable definition is [`set.schema.json`](set.schema.json) (JSON Schema, draft
2020-12), generated from the same schema the app uses. A complete example lives in
[`example/`](example/). For advice on designing Characters that are easy to play from memory, see
[Writing Character cards](writing-characters.md).

## Archive layout

A set is a `.zip` file:

```
my-set.zip
├── set.json            required, at the root of the archive
├── frames/spades.png   optional: any paths you like, as long as set.json references them
└── art/lamplighter.webp
```

- `set.json` must be at the root of the archive, not inside a folder.
- Images are included at exactly the paths `set.json` gives (paths are case-sensitive).
- Files `set.json` doesn't reference are ignored.

## `set.json`

Unknown fields are rejected, so a typo such as `"basedefense"` is reported instead of silently
ignored. New fields will arrive with a new `formatVersion`.

### Set

| Field | Required | Rules |
| --- | --- | --- |
| `format` | yes | Always `"samizdat-set"`. |
| `formatVersion` | yes | Always `1` for this version of the format. Apps reject versions newer than they support. |
| `id` | yes | Lowercase letters, digits, `.` and `-`; at most 64 characters. Never change it: it identifies the set on every device. Prefix it with your universe, such as `myuniverse.core`. |
| `version` | yes | A [semantic version](https://semver.org) such as `1.0.0`. Raise it for every release. |
| `name` | yes | At most 48 characters, one line. |
| `description` | no | At most 1000 characters. |
| `authors` | no | Up to 16 names of at most 64 characters each. |
| `license` | no | At most 64 characters, for example an [SPDX identifier](https://spdx.org/licenses/) such as `CC-BY-SA-4.0`. |
| `universe` | yes | The universe the set belongs to (below). |
| `frames` | no | One frame image per suit: `{ "spades": "...", "hearts": "...", "diamonds": "...", "clubs": "..." }`, each optional. |
| `characters` | yes | The set's Character cards (below). |
| `aces` | yes | The set's Ace cards (below). |
| `$schema` | no | A hint for editors, such as `"./set.schema.json"`. Ignored by the app. |

### Universe

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | Same rules as a set id. Every set that declares the same universe id is listed under that universe. |
| `name` | yes | At most 48 characters. |
| `description` | no | At most 1000 characters. |

When sets disagree about a universe's name or description, the app shows the one from the most
recently installed set.

### Character cards

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | Lowercase letters, digits and `-`; at most 32 characters; unique within the set, across Characters and Aces. |
| `name` | yes | At most 48 characters, one line. |
| `suit` | yes | `"spades"`, `"hearts"`, `"diamonds"` or `"clubs"`. |
| `baseAttack` | no | Whole number from 0 to 6. Defaults to **0**. |
| `baseDefense` | no | Whole number from 1 to 6. Defaults to **1**. A Character can't start at 0 Defense: the rules would defeat it as soon as it is summoned. |
| `abilities` | yes | `{ "tier1": ability, "tier2": ability, "tier3": ability }`, all three required. |
| `leader` | yes | The leader ability. |
| `tags` | no | Up to 8 tags of at most 24 characters. Players can search by tag. |
| `flavor` | no | At most 300 characters. |
| `image` | no | Path of the card's art in the archive. |

An **ability** is `{ "name": "...", "text": "..." }`: the name at most 48 characters, the text at
most 600.

[Writing Character cards](writing-characters.md) suggests how to choose base stats and write
abilities so a set stays easy to learn.

### Ace cards

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | As for Characters; shares the same namespace. |
| `name` | yes | At most 48 characters. |
| `suit` | yes | As for Characters. |
| `effect` | yes | `{ "text": "..." }` with an optional `"name"`; text at most 600 characters. |
| `timing` | no | When the Ace can be played, at most 600 characters. The rules recognise three timings: "Your Main Phase." (the default, also used when `timing` is left out), and the two interrupt windows "When an opposing Character attacks." and "After blockers are declared.". See Interrupts in the game rules. |
| `tags`, `flavor`, `image` | no | As for Characters. |

#### Designing interrupt Aces

An Ace whose timing names an interrupt window is played on the opponent's turn and costs no
action: it goes face down afterwards, and its +1 Attack / +1 Defense only arrive when its owner
spends an Energy action to flip it. Because the effect itself is close to free, keep interrupt
effects narrow:

- Limit them to one combat or one Character, for example "until end of combat" or "Choose an
  attacking Character."
- Make them defensive or a combat trick: extra Defense for blockers, damage prevention.
- Keep card draw, extra Energy plays and other card advantage on Main-phase Aces.

### Text

All text is plain text. Markup such as `**bold**` or `<b>bold</b>` is shown exactly as written.
Descriptions, ability, effect, timing and flavor texts may contain line breaks (`\n`); names,
tags and authors are single lines. Control characters other than line breaks and tabs aren't
allowed. Lengths count UTF-16 code units, so an emoji may count as two characters.

## Rules beyond single fields

`set.json` can pass the JSON Schema and still be rejected for these:

- **Unique card ids**: no two cards in a set, Character or Ace, may share an id.
- **Suit balance**: a set has at least one Character and at least one Ace; every suit has the
  same number of Characters as every other suit, and the same number of Aces. For example,
  2 Characters and 1 Ace in each suit.
- **Images exist**: every referenced image must be in the archive.

`npm run set:pack` and the app check all of these and list every problem at once.

## Images

- PNG, JPEG or WebP, identified by content: a text file renamed `.png` is rejected.
- At most 5 MiB each.
- **Frames** are drawn behind the whole card, which is portrait at 5:7 like a playing card;
  750 × 1050 pixels is a good size. Leave the middle transparent so text stays
  readable in light and dark mode. Without a frame, the app draws a default frame in the
  suit's colour.
- **Art** fills a landscape 4:3 box across the top of the card, under its name, as in trading
  card games; 1200 × 900 pixels is a good size. Art of another shape is cropped around its
  centre to fit. Without art, the app shows the suit symbol.
- Keep the whole set small: players share sets over AirDrop, Nearby Share and messaging apps.

## Limits

The app rejects archives that are larger than 50 MiB, contain more than 500 entries, expand to
more than 100 MiB in total, or contain any absolute path, `..` path segment or link.

## Card references

Decks and duels refer to a card as `<setId>/<cardId>`, such as `example.first-set/lamplighter`.
The reference doesn't include the set version, so **keep card ids stable** across releases:
renaming a card's id breaks every deck that uses it. You can change everything else about a
card in a new version.

## Content hash

Each set has a content hash, so two players can confirm they have exactly the same set. It is
computed from `set.json` and the referenced files only:

```
content hash = sha256( cbor( [ [path, sha256(file bytes)], ... ] ) )
```

The list holds one `[path, digest]` pair per file (`set.json` plus every referenced image),
sorted by path, with each digest as a 32-byte CBOR byte string. It is encoded as deterministic
CBOR ([RFC 8949 §4.2.1](https://www.rfc-editor.org/rfc/rfc8949#section-4.2.1)). The hash is
written in lowercase hex; the app shows its first 12 characters.

The hash doesn't depend on zip compression, file order or unreferenced files, but any change to
`set.json`, even whitespace, or to an image changes it.

## Installing over an existing set

Only one version of a set id is installed at a time. When a player imports a set they already
have:

- the same content hash: nothing to do;
- a higher `version`: offered as an upgrade;
- a lower `version`, or the same version with different content: the app warns and replaces only
  after the player confirms.

So **raise `version` whenever you change anything**; otherwise players who already have the set
are warned that its contents differ.

## Building a set in the app

You don't need a computer to make a set. **Library → Set builder** has forms for the set, its
universe and every card, and writes the same `.zip` this page describes. The rest of this page is
for sets written by hand, but its rules apply to both.

- **Drafts** are saved on your device as you type, and can be unfinished. The builder lists what
  is still missing and opens the card to fix. Drafts aren't part of the encrypted backup: to keep
  a set safe, release it and save the file somewhere else too.
- **Ids** are made for you from the names, with a random ending. They never change when you
  rename something, so players' decks keep their cards.
- **Up to 8 Characters and 8 Aces per suit.** This is the builder's limit, not the format's. A
  copied set that has more keeps them in its draft, but can't be released until you remove the
  extra cards.
- **Images** are your own: choose card art and suit frames from your photos or files. The app
  shrinks them (art to 1200 pixels on its longest side, frames to 1050), saves them as WebP and
  removes details stored in a photo, such as its location. It has no drawing tools.
- **Release and share** checks the draft, installs the release in your own Library and opens the
  share sheet with the zip. Each release needs a higher version than the last.
- **Export PDF**, on any installed set's page and after a release, makes the same print sheet as
  `set:pack` (see [Printing a set](#printing-a-set)) in A4 or US Letter. It lists any characters
  the PDF can't show before you share it.
- **Releases aren't signed.** The author names are only text, and nothing in the file proves who
  wrote it.

To work on a set you made with `set:pack`, import its zip, open the set in the Library and choose
**Edit a copy → Start a new release**. The set keeps its ids, so your next release replaces it.
**Start a new set** makes a separate set from the same cards instead. That works with any
installed set, but ask its authors before you share your version.

## Packing a set

From a checkout of the Samizdat repository (Node.js as pinned in `.nvmrc`):

```sh
npm install
npm run set:pack -- path/to/my-set                     # writes my-set.zip, my-set.pdf and my-set/README.md
npm run set:pack -- path/to/my-set --out my-set.zip
```

The folder must contain `set.json` and the images it references. The script validates the set
with the app's own rules, prints every problem it finds, and writes a reproducible zip containing
only `set.json` and the referenced files. Packing the same folder twice gives byte-identical
zips. It prints the content hash the app will show. It also writes a setlist and a print
sheet of the set's cards (see below). An invalid set writes nothing.

## Printing a set

Players who'd rather not use a phone at the table can print the set instead. The app exports the
print sheet described here from any installed set's page: **Export PDF**. `set:pack` writes
two files: a **setlist**, `README.md` in the set's folder, and a full **print sheet**,
`my-set.pdf`, next to the zip and with the same name. Both start with the set's details and list
its cards in the same order:

- the set's name, version, universe and short content hash, so players can check the sheet
  matches the set in the app, plus the description, authors and license if the set has them;
- every card, grouped by suit (Spades, Hearts, Diamonds, Clubs), Characters first, then Aces,
  each in `set.json` order.

The setlist gives only each card's name and whether it's a Character or an Ace. It isn't added
to the zip. Packing again updates it, but a `README.md` you wrote yourself is never replaced:
`set:pack` warns you and leaves it alone.

The PDF print sheet adds the rest:

- for a Character: suit, base Attack and Defense (defaults filled in), Tier 1–3 abilities,
  leader ability, tags and flavor;
- for an Ace: suit, timing ("Your Main Phase." when `timing` is left out), effect, tags and
  flavor.

Text appears exactly as written in `set.json`: markup such as `**bold**` isn't applied, and
line breaks are kept.

The PDF is styled after the Samizdat logo: typewriter type, ink on white pages, a red accent.
Besides the card text, it has:

- **Card previews.** Each card's entry shows the card's art box beside its text: the art (or
  the suit symbol) cropped to 4:3, with no frame and no text. Each entry, with its preview,
  stays on one page when it fits.
- **A cut-out sheet.** The last pages tile every card at standard playing-card size,
  63.5 × 88.9 mm (2.5 × 3.5 in), nine to a page, with cut marks around the edges. Each card
  shows its frame, its name, and its art box across the top. Centred beneath the art come
  its tags, then for Characters the names of their Tier 1–3 and leader abilities (their text
  stays in the entries), and for Aces their effect name and full effect text. A Character's
  base Attack and Defense are in the bottom-right corner, written as `2/3`.
  Print these pages at **100 % / actual size**, not "fit to page", or the cards come out too
  small.

Frames and art in PNG, JPEG and WebP all print. Images are scaled to about 300 dpi at card
size, so large art doesn't bloat the PDF.

Options:

```sh
npm run set:pack -- path/to/my-set --paper letter      # US Letter PDF (the default is A4)
npm run set:pack -- path/to/my-set --no-print          # only the zip
```

The PDF can show the suit symbols and Latin, Greek and Cyrillic letters. Characters it can't
show, such as emoji, appear as empty boxes in the PDF: `set:pack` lists each card and field
affected, and still packs the set. The setlist keeps any in the set's details and
card names.

## Sharing a set

Samizdat never downloads anything. Send the `.zip` file directly: AirDrop, Nearby Share, a
messaging app, email or a USB cable all work. The recipient saves it to their device, opens
**Library → Import a set** and chooses the file.

## Example

[`example/set.json`](example/set.json):

```json
{
  "$schema": "../set.schema.json",
  "format": "samizdat-set",
  "formatVersion": 1,
  "id": "example.first-set",
  "version": "1.0.0",
  "name": "My First Set",
  "description": "An example set for the Samizdat set format documentation.",
  "authors": [
    "Your Name"
  ],
  "license": "CC-BY-4.0",
  "universe": {
    "id": "example",
    "name": "Example Universe"
  },
  "characters": [
    {
      "id": "lamplighter",
      "name": "Lamplighter",
      "suit": "spades",
      "abilities": {
        "tier1": {
          "name": "Lamplight",
          "text": "The Lamplighter gets +1 Defense while it is not exhausted."
        },
        "tier2": {
          "name": "Lamplight II",
          "text": "The Lamplighter gets another +1 Defense while it is not exhausted (+2 in total)."
        },
        "tier3": {
          "name": "Lamplight III",
          "text": "The Lamplighter gets another +1 Defense while it is not exhausted (+3 in total)."
        }
      },
      "leader": {
        "name": "In Charge",
        "text": "Your Spades Characters get +1 Attack."
      }
    },
    {
      "id": "letter-writer",
      "name": "Letter Writer",
      "suit": "hearts",
      "abilities": {
        "tier1": {
          "name": "Dear Friend",
          "text": "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals 1 extra damage until end of turn."
        },
        "tier2": {
          "name": "Dear Friend II",
          "text": "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals another 1 extra damage until end of turn (2 in total)."
        },
        "tier3": {
          "name": "Dear Friend III",
          "text": "When you play an Energy card in a column other than the Letter Writer's, the Character in that column deals another 1 extra damage until end of turn (3 in total)."
        }
      },
      "leader": {
        "name": "In Charge",
        "text": "Your Hearts Characters get +1 Attack."
      },
      "tags": [
        "writer"
      ],
      "flavor": "Dear friend,\nthe weather is fine."
    },
    {
      "id": "pawnbroker",
      "name": "Pawnbroker",
      "suit": "diamonds",
      "abilities": {
        "tier1": {
          "name": "Collateral",
          "text": "The Pawnbroker gets +1 Attack for each Character your opponent has in play."
        },
        "tier2": {
          "name": "Collateral II",
          "text": "The Pawnbroker gets another +1 Attack for each Character your opponent has in play (+2 each in total)."
        },
        "tier3": {
          "name": "Collateral III",
          "text": "The Pawnbroker gets another +1 Attack for each Character your opponent has in play (+3 each in total)."
        }
      },
      "leader": {
        "name": "In Charge",
        "text": "Your Diamonds Characters get +1 Attack."
      }
    },
    {
      "id": "porter",
      "name": "Porter",
      "suit": "clubs",
      "baseAttack": 2,
      "baseDefense": 2,
      "abilities": {
        "tier1": {
          "name": "Heavy Load",
          "text": "Energy cards in the Porter's column, odd or even, don't change its Attack or Defense. Instead, when you play an Energy card in Clubs, draw a card."
        },
        "tier2": {
          "name": "Heavy Load II",
          "text": "When you play an Energy card in Clubs, draw another card (2 in total)."
        },
        "tier3": {
          "name": "Heavy Load III",
          "text": "When you play an Energy card in Clubs, draw another card (3 in total)."
        }
      },
      "leader": {
        "name": "In Charge",
        "text": "Your Clubs Characters get +1 Attack."
      }
    }
  ],
  "aces": [
    {
      "id": "night-watch",
      "name": "Night Watch",
      "suit": "spades",
      "timing": "Your Main Phase.",
      "effect": {
        "text": "Draw a card."
      }
    },
    {
      "id": "care-package",
      "name": "Care Package",
      "suit": "hearts",
      "timing": "Your Main Phase.",
      "effect": {
        "text": "Draw a card."
      }
    },
    {
      "id": "hidden-ledger",
      "name": "Hidden Ledger",
      "suit": "diamonds",
      "timing": "Your Main Phase.",
      "effect": {
        "text": "Draw a card."
      }
    },
    {
      "id": "shoulder-to-shoulder",
      "name": "Shoulder to Shoulder",
      "suit": "clubs",
      "timing": "After blockers are declared.",
      "effect": {
        "name": "Brace",
        "text": "Your blocking Characters get +1 Defense until end of combat."
      }
    }
  ]
}
```
