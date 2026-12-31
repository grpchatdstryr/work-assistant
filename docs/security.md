# security notes

work assistant is built to be boring and safe to run at work. what it does and doesn't do:

## the app (app/: index.html, css/, js/)

- **no outside requests from the page.** no cdn, no analytics, no fonts from the web. everything it needs ships in this repo.
- **your text is shown as text.** card text, names and markdown are escaped before they reach the page. links only become clickable for `http`, `https` and `obsidian` addresses.
- **where it saves:** opened as a file or hosted, in this browser's local storage. inside claude, in claude's page storage. with `serve.py`, in files in `data/`.

## the local server (serve.py)

- **python standard library only.** no packages to install, nothing downloaded.
- **online for one thing: check for updates.** only when you press it in the logo menu, never by itself. it runs `git ls-remote` on this project's public https address, which answers with the names of the releases. comparing them with what you have happens on your computer. like any web request, github sees your internet address. nothing from your boards is sent, not even which version you have. nothing is downloaded or changed: you run the update yourself.
  it asks without a login: your saved git passwords and tokens are switched off for this one question, and it never pops up a sign-in. no answer in 20 seconds? it stops.
  "git could not check that it is really github" means git couldn't verify github's certificate, so it stops there. does `git pull` work in this folder? then your git may be set to skip that check. this button never skips it.
  no git on this computer? then it says so, and gives you the download page instead.
- **no password.** other programs on this computer, and other people logged in to it, could reach it while it runs. on a shared computer, stop it when you're done.
- **one folder per page.** if you start the server again with another folder, a page that's still open can't save into it.
- **this computer only.** it listens on `127.0.0.1`. other computers on the network can't reach it, and it refuses requests whose `Host` isn't `127.0.0.1` or `localhost` (this blocks dns rebinding tricks).
- **writes only from the app.** every write needs a custom header and a json body, and a web page from any other site is refused. a random site you visit can't change your files.
- **writes stay inside `data/`.** board, card, person and inbox ids are checked against a short safe pattern, file names are made from safe characters only, and report names are cleaned, so no request can write outside the folder.
- **not served:** `data/` itself, `serve.py`, dot files and folders (like `.git` and `.env`), and folder listings.
- **locked-down page.** the browser is told to run only the app's own files, load nothing from the web, and never show the app inside another site's page.
- **never half-written files.** each file is written to a temp file and swapped in.
- **nothing is lost by accident.** a file that another program has open for a moment, or that's broken, never counts as deleted, and never hides the others. deleted cards and boards go to `data/trash/`. the app can put a board back: only one that is listed in the trash, and never on top of a board you have. files the app can't read are skipped and named, never overwritten.
- **out of git.** `data/` is in `.gitignore`, so your boards, people and reports are never pushed.

## for AI assistants working in the repo

- read [AGENTS.md](../AGENTS.md). never put passwords, keys or secrets in a card.
- an AI edits the same plain files you do. the app picks up its changes within seconds and never overwrites a change it hasn't seen.
