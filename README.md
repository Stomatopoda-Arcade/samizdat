# Samizdat

Samizdat is a two-player dueling card game system played in person with standard playing cards. Each player brings a deck of a Leader, four Characters and four Aces, and their playing cards stand in for them: face cards summon and upgrade Characters, number cards power them up, and Aces trigger one-off effects. The first player to reduce the opposing Leader from 20 HP to 0 wins. The full rules are in [`docs/rules.md`](docs/rules.md).

The game is completely open: anyone can build their own sets, with their own cards, art and rules, and share them with other players. See [Making your own set](#making-your-own-set).

This is the companion app for the game. It is a card library, a rules and deck reference, and a duel ledger. It never runs or enforces gameplay: the cards stay on the table.

Download the Android app (APK) and a printable PDF of the rules from the [GitHub releases page](https://github.com/Stomatopoda-Arcade/samizdat/releases).

## Offline, no accounts

- The app makes no network requests: no servers, no accounts, no analytics, no crash reporting, no update checks.
- Your Samizdat ID (a display name and an Ed25519 keypair) is created on your device. The private key stays in the device's secure storage and leaves it only inside a passphrase-encrypted backup file that you export yourself.
- Players exchange data with each other by scanning QR codes.

## How a duel works in the app

Both players need a Samizdat ID and a complete deck whose nine cards all come from **one set**. The two players may use different sets. Decks that mix sets can still be built and saved, but they can't be used in a duel: keeping each deck to one set keeps the duel codes small enough to scan reliably.

**Start the duel (two scans):**

1. One player opens the **Duel** tab, taps **Host a duel** and picks a deck. Their phone shows an offer code.
2. The other player taps **Join a duel**, picks a deck and scans the offer. Their phone shows a code back and opens the duel.
3. The host taps **Scan their code** and scans it. The duel opens on the host's phone too.

Both phones now show the same duel id, the opponent's name and fingerprint, and a You/Opponent switch over both decks' abilities. If the two phones have different versions of a set, or one lacks a set, the duel shows a warning; it still goes ahead. The duel survives closing the app, and the screen stays on while it is open. If the host missed the joiner's code, the joiner can show it again from the duel.

**Settle it (two scans):**

1. The winner taps **I won**. Their phone shows a signed result code.
2. The loser taps **I lost: scan their result**, scans it and confirms. Their phone records a confirmed loss and shows a countersignature code.
3. The winner taps **Scan their countersignature**. Their phone records a confirmed win.

If the loser missed step 3, they can show the countersignature again from that duel in their **Ledger**. If the other player can't or won't take part, either player can **Record without the other player** (as an unconfirmed win or loss), or **Abandon** the duel, which records nothing.

**Ledger:** the Ledger tab shows confirmed wins, confirmed losses and unconfirmed duels, every duel's details, and a **Verify ledger** check that confirms every entry's hash chain and signatures. The ledger is included in the encrypted backup.

No network is involved at any step: everything passes between the phones as QR codes.

## Making your own set

**Library → Set builder** makes a set on your phone: write the Characters and Aces, add your own card art and frames, then share the set as a file that other players import. Any installed set can also be exported as a printable PDF, with cards to cut out. You can also write a set by hand on a computer. Both are described in [the set format docs](docs/set-format/README.md).

## Development

Node is managed with [nvm](https://github.com/nvm-sh/nvm) and pinned in `.nvmrc`.

```sh
nvm install        # first time only
nvm use
npm install
npm start          # Expo dev server; open in Expo Go or a simulator
```

Checks:

```sh
npm run lint
npx tsc --noEmit
npm test
```

### Printing the rules

The game rules live in [`docs/rules.md`](docs/rules.md). To print them:

```sh
npm run rules:pdf                      # writes dist/samizdat-rules.pdf (A4)
npm run rules:pdf -- --paper letter    # US Letter
npm run rules:pdf -- --out rules.pdf   # somewhere else
```

The PDF uses the same parser as the app's Rules tab, so it always matches the rules version the
app shows. It isn't committed: run the command again after changing `docs/rules.md`. Set
creators get a printable sheet of their cards from `npm run set:pack`; see
[the set format docs](docs/set-format/README.md#printing-a-set).

### Website

[`site/`](site) is a one-page introduction to the game with diagrams that play as you scroll. It
shows newcomers how a duel works and links to the full rules. It is plain HTML, CSS and
JavaScript with no build step:

- **View it:** open `site/index.html` in a browser.
- **Publish it:** pushing a change in `site/` to `main` publishes it to GitHub Pages with
  [this workflow](.github/workflows/site.yml). The repository's Pages source must be set to
  **GitHub Actions**. The folder also works on any other static web host.
- **Keep it right:** it shows only the game's basics, so most rules changes don't affect it. If one
  of those basics changes, reread the page and update it.

### Release builds

Set `SAMIZDAT_RELEASE=1` when building a release. On Android this removes the `INTERNET` permission, so the operating system enforces the no-network rule. Development builds keep it because the Metro dev server needs it.

## License

[GPL-3.0-or-later](LICENSE).
