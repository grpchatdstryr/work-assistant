# security notes

work assistant is built to be boring and safe to run at work. what it does and doesn't do:

## the app (app/: index.html, css/, js/)

- **no outside requests.** no cdn, no analytics, no fonts from the web. everything it needs ships in this repo.
- **your text is shown as text.** card text, names and markdown are escaped before they reach the page. links only become clickable for `http`, `https` and `obsidian` addresses.
- **where it saves:** opened as a file or hosted, in this browser's local storage. inside claude, in claude's page storage. with `serve.py`, in files in `data/`.

## the local server (serve.py)

- **python standard library only.** no packages to install, nothing downloaded.
- **this computer only.** it listens on `127.0.0.1`. other computers on the network can't reach it, and it refuses requests whose `Host` isn't `127.0.0.1` or `localhost` (this blocks dns rebinding tricks).
- **writes only from the app.** every write needs a custom header and a json body, and a web page from any other site is refused. a random site you visit can't change your files.
- **writes stay inside `data/`.** board, card, person and inbox ids are checked against a short safe pattern, file names are made from safe characters only, and report names are cleaned, so no request can write outside the folder.
- **not served:** `data/` itself, `serve.py`, dot files and folders (like `.git` and `.env`), and folder listings.
- **locked-down page.** the browser is told to run only the app's own files, load nothing from the web, and never show the app inside another site's page.
- **never half-written files.** each file is written to a temp file and swapped in.
- **nothing is lost by accident.** deleted cards and boards go to `data/trash/`. the app can put a board back: only one that is listed in the trash, and never on top of a board you have. files the app can't read are skipped and named, never overwritten.
- **out of git.** `data/` is in `.gitignore`, so your boards, people and reports are never pushed.

## for AI assistants working in the repo

- read [AGENTS.md](../AGENTS.md). never put passwords, keys or secrets in a card.
- an AI edits the same plain files you do. the app picks up its changes within seconds and never overwrites a change it hasn't seen.
