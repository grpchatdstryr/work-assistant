# contributing

thanks for looking. this is a small, bare-bones project on purpose. read [docs/philosophy.md](docs/philosophy.md) first: every button earns its spot.

## how the code is laid out

- `index.html` is the whole app: css, html and one script. no build step, no framework, no dependencies.
- inside the script, the **storage adapter** block (search for `storage adapter`) is the only code that touches saved data. the screen code calls `put()`, `drop()` and `boot()` and never cares where data lives.
  - `BrowserStore`: localStorage in your browser. used when you open the file or host it.
  - `ClaudeStore`: claude.ai page storage, used only when the page runs inside claude.
  - `ServerStore`: json files in `data/`, used when `serve.py` serves the page on 127.0.0.1. `serve.py` is python standard library only.
  - the planned markdown folder (see [docs/hub-design.md](docs/hub-design.md)) will be one more store with the same four parts.
- `fonts/` holds the two fonts so nothing loads from outside.

## the repo and the claude artifact

the app is developed live as a claude.ai artifact (a hosted page) and released here.

- **the artifact is where building and testing happen.** new features land there first.
- **this repo is the stable snapshot.** about once a day the artifact's code is copied into `index.html`, checked to run with no claude (open the file, add a card, reload), then committed.
- **if someone changes the repo directly**, that change is copied back into the artifact first, so the two never drift.
- the same `index.html` runs in both places: the storage adapter picks claude's storage when it is there and the browser's otherwise. when republishing the artifact from this repo, publish the `fonts/` folder with it.

## before you send a change

1. open `index.html` straight from disk (no server) and check: make a board, add a card, drag it, reload. it must all still be there.
2. check the browser console: no errors, no requests to outside servers.
3. check a phone width (about 390px) and dark and light mode.
4. no secrets, no personal data, no real tasks in code, tests or screenshots.
5. no two file names that differ only by case (like `AGENTS.md` and `agents.md`). they clash on mac and windows. this prints nothing when it's fine:
   ```sh
   git ls-files | tr '[:upper:]' '[:lower:]' | sort | uniq -d
   ```

## bugs and ideas

open an issue. say what you did, what you expected and what happened. a screenshot helps.
