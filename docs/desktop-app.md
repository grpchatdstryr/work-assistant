# desktop app (mac)

the same app, as a real mac app. you pick one folder (iCloud Drive, OneDrive, or the repo's `data/` folder)
and every board and card is saved there as markdown files, exactly like `serve.py` writes them.
no python, no server, nothing goes online.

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

```sh
cd ~/code/work-assistant
git pull
cargo tauri build
```

then drag the new `Work Assistant.app` into Applications again (replace). your cards are safe: they live in your folder, not in the app.

## using it

- **Folder menu → Choose Another Folder** (cmd shift O): switch folders.
- **Folder menu → Show Folder**: open the folder in Finder.
- **export** in the board menu saves into `exports/` inside your folder.
- links in cards open in your normal browser.
- iCloud tip: right-click your folder in Finder → **Keep Downloaded**, so your mac never has to fetch cards first.
- the app and `serve.py` can share one folder (point the app at the repo's `data/`). close one before using the other, so they don't both write at the same time.

## how it works (for the curious)

- `src-tauri/` is the wrapper. `src/main.rs` is about 300 lines: a folder picker, and 7 tiny file commands
  (read, write, list, exists, remove, move, make folder). every path is checked to stay inside your folder.
- `capabilities/main.json` allows the window those 7 commands and the picker. nothing else: no shell, no web, no other files.
- `js/folder.js` is a copy of `serve.py`'s file logic in javascript. the app talks to it the same way it talks to `serve.py`.
- `tools/test_folder.js` runs `serve.py` and `js/folder.js` side by side and checks they write the exact same files.
  run it after changing either one: `node tools/test_folder.js`.
- the build copies only the app's own files (`index.html`, `css/`, `js/`, `fonts/`, icons) into the app. `serve.py`, `docs/` and `data/` stay out.

## not yet

- iPhone app: needs an apple developer account. later.
- windows: should work (`cargo tauri build` on a windows pc), not tried yet.
- auto updates: none. you rebuild when you want the new version.

## or let github build it

every time app files change on `main`, github builds the mac app for you (free for public repos).
open the repo on github → **Actions** → **mac app** → the newest run → download **work-assistant-mac** at the bottom.
unzip it, open the `.dmg`, drag the app to Applications. it's a download, so use the right-click → Open trick above the first time.
you can also start a build by hand there: **Run workflow**.
