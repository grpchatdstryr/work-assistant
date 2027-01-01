# desktop app (mac)

the same app, as a real mac app. you pick one folder (iCloud Drive, OneDrive, or the repo's `data/` folder)
and every board and card is saved there as markdown files, exactly like `serve.py` writes them.
no python, no server. the only thing that goes online: the app asks github if a newer version exists.

`serve.py` keeps working the same way. two ways, same files:

| way | when |
|---|---|
| `python3 serve.py` + browser | work laptop, or anywhere you can't install apps |
| the mac app | your own mac. pick a folder once, then just open it |

you build the app yourself on your mac, once. it takes about 15 minutes the first time, mostly waiting.

## build it (first time)

1. **open Terminal** (cmd space, type terminal, enter).
2. **install apple's build tools.** paste this, press enter, click install in the box that pops up:
   ```sh
   xcode-select --install
   ```
   if it says "already installed", good, go on.
3. **install rust.** paste this, press enter, then press enter again for the default choice:
   ```sh
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```
   when it's done, **close Terminal and open a new one** (so it finds rust).
4. **install the tauri tool.** this one takes a few minutes:
   ```sh
   cargo install tauri-cli --version "^2" --locked
   ```
5. **go to your copy of the repo.** change the path to where yours is:
   ```sh
   cd ~/code/work-assistant
   ```
6. **build the app.** about 5 minutes the first time, faster after:
   ```sh
   cargo tauri build
   ```
7. **find the app.** it lands here:
   ```
   src-tauri/target/release/bundle/macos/Work Assistant.app
   ```
   drag it into your **Applications** folder. there's also a `.dmg` in `src-tauri/target/release/bundle/dmg/` if you want to give it to a friend.
8. **open it.** pick your folder in the box that shows up. done.

## first open: "can't be opened" warning

the app is not signed by apple (that costs $99 a year). an app you built yourself usually opens fine.
an app you got from someone else (or downloaded) gets blocked the first time. fix, once:

- **right-click** the app → **Open** → **Open**.
- still blocked? System Settings → Privacy & Security → scroll down → **Open Anyway**.

your mac may also ask if Work Assistant can use files in iCloud Drive or Documents. say **allow**.

## update it later

**the easy way: update now.** a few seconds after the app opens, it asks github for a newer version.
if there is one, a quiet note shows at the bottom left: **new version 27.1.3 ready**. click **update now**.
the app downloads it, checks its signature, swaps itself and restarts. after the restart a note says which version you're on. **later** hides the note until the next version.
any time: the logo menu → **check for updates** (it also shows the version you have), or the app menu (**Work Assistant**) → **Check for Updates…**.

your cards are safe: they live in your folder, not in the app. an update never touches them.

one catch: an app from before the updater (0.1.0) can't update itself. install the newest one by hand once
(see "or let github build it" below). after that, update now does it.

**by hand, if you build it yourself:**

```sh
cd ~/code/work-assistant
git pull
cargo tauri build
```

then drag the new `Work Assistant.app` into Applications again (replace).

### how updates are made (repo owner)

- merge to `main` → the **mac app** workflow builds, signs the update and makes a github release, like `v27.1.3`
  with `work-assistant-mac.dmg`, `work-assistant.app.tar.gz` and `latest.json`. the app reads
  `releases/latest/download/latest.json`.
- **the number is the date:** year, month, and how many releases that month had. `27.1.3` is the third one of january 2027,
  the first one in february is `27.2.1`. nobody sets it: `tools/version.py` counts the release tags while building.
  `python3 tools/version.py` shows the next one (`git fetch --tags` first). the month is the month in UTC, so a release late
  on the last evening of a month can get the next month's number.
- the obsidian plugin shares the count, so the same number means they belong together. a release of only one takes the next
  number, and the other skips it. releasing both? the app first, then the plugin with the number the app got.
- a second merge in the same month gets the next number. the same code twice, or older code, makes no second release.
- pushes to `claude/daily` build a test `.dmg` too (Actions tab), but make no release. it's called `27.1.3-test.45`: the next number,
  then the build's own count. that ranks below `27.1.3`, so a mac with a test build still gets the real one from **update now**.
- the `version` in `src-tauri/tauri.conf.json` is only for an app you build yourself.
- the update is signed with a private key that lives only in a repo secret. the public half is in `tauri.conf.json`
  (`plugins.updater.pubkey`). the app refuses any update the key didn't sign. this is separate from apple signing, and free.
- **make the key once, on your own computer:** `cargo tauri signer generate -w ~/.tauri/work-assistant.key`.
  it makes two files. the `.pub` one is the public half: put its text in `tauri.conf.json` (`plugins.updater.pubkey`).
  the other is the private half: it never leaves your computer except into the repo secret, and never goes in the repo.
- **set the secret once:** repo on github → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
  name `TAURI_SIGNING_PRIVATE_KEY`, value: the whole text of the private key file. if you gave the key a password, add it
  as a second secret, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`. if the key is lost, make a new pair the same way, swap both
  halves, then everyone installs the next build by hand once. builds made with an older public key need that too.
- no secret → the build still works and the `.dmg` is still a download, there's just no release and no update.

## using it

- **Folder menu → Choose Another Folder** (cmd shift O): switch folders. board settings (board menu) show the folder you're in, and can switch it too. your boards stay where they are: nothing is moved, copied or deleted. what you just changed is saved first, and the page is locked while you pick.
- **Folder menu → Show Folder**: open the folder in Finder.
- **export** in board settings (board menu) saves into `exports/` inside your folder.
- links in cards open in your normal browser.
- iCloud tip: right-click your folder in Finder → **Keep Downloaded**, so your mac never has to fetch cards first.
- the app and `serve.py` can share one folder (point the app at the repo's `data/`). close one before using the other, so they don't both write at the same time.

## how it works (for the curious)

- `src-tauri/` is the wrapper. `src/main.rs` is about 300 lines: a folder picker, and 7 tiny file commands
  (read, write, list, exists, remove, move, make folder). every path is checked to stay inside your folder.
- `capabilities/main.json` allows the window those 7 commands, the picker, and `update_check` / `update_install`. nothing else: no shell, no web, no other files.
- updates use tauri's updater plugin, in rust. `app/js/update.js` shows the note. in the browser the same file shows the version and "check for updates" for `serve.py`, which only looks when you press it and never updates by itself.
- `app/js/folder.js` is a copy of `serve.py`'s file logic in javascript. the app talks to it the same way it talks to `serve.py`.
- `tools/test_folder.js` runs `serve.py` and `app/js/folder.js` side by side and checks they write the exact same files.
  run it after changing either one: `node tools/test_folder.js`.
- the app is built from the `app/` folder only, the same files the browser loads. `serve.py`, `docs/` and `data/` stay out.

## not yet

- iPhone app: needs an apple developer account. later.
- windows: should work (`cargo tauri build` on a windows pc), not tried yet.
- updates for intel macs: the github build is apple silicon (arm64) only.

## or let github build it

every time app files change on `main`, github builds the mac app for you (free for public repos).
easiest: the repo's **Releases** page (right side on github) → the newest one → **work-assistant-mac.dmg**.
or: **Actions** → **mac app** → the newest run → download **work-assistant-mac-...** at the bottom (test builds from `claude/daily` are here too, unzip first).
open the `.dmg`, drag the app to Applications. it's a download, so use the right-click → Open trick above the first time.
you can also start a build by hand there: **Run workflow**.
