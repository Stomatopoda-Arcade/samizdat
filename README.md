# Samizdat

Samizdat is a companion app for a physical card game played with standard playing cards. It is a card library, a rules and deck reference, and a duel ledger. It never runs or enforces gameplay: the cards stay on the table.

## Offline, no accounts

- The app makes no network requests: no servers, no accounts, no analytics, no crash reporting, no update checks.
- Your Samizdat ID (a display name and an Ed25519 keypair) is created on your device. The private key stays in the device's secure storage and leaves it only inside a passphrase-encrypted backup file that you export yourself.
- Players exchange data with each other by scanning QR codes.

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

### Release builds

Set `SAMIZDAT_RELEASE=1` when building a release. On Android this removes the `INTERNET` permission, so the operating system enforces the no-network rule. Development builds keep it because the Metro dev server needs it.

## License

[GPL-3.0-or-later](LICENSE).
