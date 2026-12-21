# contributing

thanks for looking. this is a small, bare-bones project on purpose. read [docs/philosophy.md](docs/philosophy.md) first: every button earns its spot.

## how the code is laid out

- `app/index.html` is the page. everything the page loads lives in `app/`: the styles in `app/css/app.css` and the code in small files in `app/js/` (the map is in [AGENTS.md](AGENTS.md)). plain `<script>` tags, no build step, no framework, no dependencies.
- `app/js/storage.js` is the only code that touches saved data. the screen code calls `put()`, `drop()` and `boot()` and never cares where data lives. a board's people and inbox are lists on the board, saved with it.
  - `BrowserStore`: localStorage in your browser. used when you open the file or host it.
  - `ClaudeStore`: claude.ai page storage, used only when the page runs inside claude.
  - `ServerStore`: markdown files in `data/` (one per card), used when `serve.py` serves the page on 127.0.0.1. `serve.py` is python standard library only. it turns the files into the same board shape the other stores use.
- `app/fonts/` holds the two fonts so nothing loads from outside.

## the repo and the claude artifact

the app is developed live as a claude.ai artifact (a hosted page) and released here.

- **the artifact is where building and testing happen.** new features land there first.
- **this repo is the stable snapshot.** about once a day the artifact's code is copied into `app/index.html`, checked to run with no claude (open the file, add a card, reload), then committed.
- **if someone changes the repo directly**, that change is copied back into the artifact first, so the two never drift.
- the same code runs in both places: the storage adapter picks claude's storage when it is there and the browser's otherwise. when republishing the artifact from this repo, publish `app/index.html` with the `css/`, `js/` and `fonts/` folders next to it, or make one file with `python3 tools/onefile.py` and publish that with `fonts/`.

## before you send a change

1. open `app/index.html` straight from disk (no server) and check: make a board, add a card, drag it, reload. it must all still be there. then do the same with `python3 serve.py` and look at the files in `data/`. if you changed `serve.py`, run `python3 tools/test_serve.py`.
2. check the browser console: no errors, no requests to outside servers.
3. check a phone width (about 390px) and dark and light mode.
4. no secrets, no personal data, no real tasks in code, tests or screenshots.
5. no two file names that differ only by case (like `AGENTS.md` and `agents.md`). they clash on mac and windows. this prints nothing when it's fine:
   ```sh
   git ls-files | tr '[:upper:]' '[:lower:]' | sort | uniq -d
   ```

## bugs and ideas

open an issue. say what you did, what you expected and what happened. a screenshot helps.
