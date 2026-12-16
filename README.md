# Stellarlink

An offline-first tracker for plural systems: keep track of your members,
who is fronting, your fronting/journal history, and notes — entirely on
your own devices. No accounts, no servers, no sync. Available for desktop
(Electron) and mobile (Expo / React Native); both apps share the same
domain logic in `src/domain.js`.

## Requirements

- Node.js 20 or newer
- npm (bundled with Node)

## Run the desktop app

```sh
npm install
npm start
```

### PowerShell note (Windows)

If `npm` fails with "running scripts is disabled on this system", either
run commands through `npm.cmd` (e.g. `npm.cmd run lint`) or allow scripts
for your user account once:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

## Run the mobile app

From the repository root:

```sh
npm run start:mobile
```

…or from the `mobile/` directory (after a one-time `npm install` there):

```sh
cd mobile
npm install
npm start
```

The mobile app runs through Expo for iOS and Android. Open it with Expo Go
or a development build.

## Scripts

| Command                   | What it does                                                |
| ------------------------- | ----------------------------------------------------------- |
| `npm start`               | Run the desktop app in development (Electron + Vite)        |
| `npm run start:mobile`    | Start the mobile app via Expo                               |
| `npm test`                | Run the domain test suite (`node --test`)                   |
| `npm run test:components` | Run the component tests (Vitest + RTL + jsdom)              |
| `npm run test:e2e`        | Package, then run the Playwright Electron tests (`e2e/`)    |
| `npm run test:e2e:run`    | Run the Playwright tests against the last package build     |
| `npm run lint`            | Lint + format check (`oxlint`, `oxfmt --check`)             |
| `npm run lint:fix`        | Auto-fix lint/format issues                                 |
| `npm run package`         | Build the unpackaged desktop app (`electron-forge package`) |
| `npm run make`            | Build distributable installers (`electron-forge make`)      |
| `npm run release`         | Publish a release build (`electron-forge release`)          |

## Privacy and backups

All data is saved locally on your device (localStorage on desktop,
AsyncStorage on mobile). There are no servers or accounts, no analytics,
and no network sync — nothing is shared anywhere. An optional PIN app lock
is available in Settings, but it is a convenience lock only: your data is
stored unencrypted at rest, so device lock and filesystem protections apply.

Backups are written in plain text; don't share your backups with people you
don't trust, and don't import backups from people you don't trust. You can
also import a Simply Plural JSON export (members + fronting history) on
either platform.

## Project layout

- `src/domain.js` — shared, framework-free domain layer (state shape,
  validation, migration, fronting/journal/tag operations). Used by both apps.
- `src/designTokens.js` — shared color/radius/spacing tokens.
- `src/renderer.jsx` — desktop UI shell; screens' components live in
  `src/components/`, styles in `src/styles/*.css` (imported in cascade
  order by the renderer — change those files, not `src/index.css`).
- `src/main.js` — Electron main process (window, menu, downloads, hardening).
- `mobile/App.js` — mobile UI (Expo); styles in `mobile/styles.js`.
- `icon-design/` — icon brief, candidates, and the approved master SVG.

## Development

Run the tests and lint before committing:

```sh
npm test
npm run lint
```

Both must pass. The desktop renderer also builds standalone with
`npx vite build`.
