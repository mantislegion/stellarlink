# Stellarlink

Stellarlink is an offline plural system tracker for desktop and mobile.
New installs start with an empty system. Each member profile can have its own
colors, layout, sizing, spacing, and unlimited custom fields that can be
reordered and styled independently. Existing local data is migrated when the
profile format changes. A skippable tour is available during setup and from
settings.

## Run the desktop app

```sh
npm install
npm start
```

Other desktop scripts:

```sh
npm run test        # domain tests (node --test)
npm run lint        # oxlint + oxfmt --check
npm run lint:fix    # auto-fix lint and formatting
npm run package     # Electron Forge package (Windows, macOS, Linux)
npm run make        # build installers with Electron Forge
```

If PowerShell blocks `npm` on a default Windows install (`running scripts is
disabled`), run `npm.cmd run test` instead of `npm run test`, or allow local
scripts once with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Run the native mobile app

```sh
cd mobile
npm install
npm start
```

The mobile app runs through Expo for iOS and Android. `npm run start:mobile` is
also available from the repository root.

## Privacy and backups

Member and journal data stays in local app storage on each device. The app does
not include accounts, cloud sync, analytics, or remote assets. App-level
encryption is not enabled; device lock and filesystem protections apply.
Desktop export downloads a JSON backup. Mobile export opens the device share
sheet, where the destination is chosen by the user. Backups are plaintext, so
keep exported files private. Importing replaces local data after confirmation
(backups are size-limited and validated before import). Desktop and mobile data
do not sync automatically, and sync with other apps (such as PluralKit) is
intentionally not included.

Undo is available for the last changes only until the app is closed or
reloaded; export a backup before destructive actions if you want a permanent
copy. The system avatar field accepts an image link — remote links load from
the network, so they do not work offline; leave it empty to use the built-in
symbol.
