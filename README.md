# work assistant

a calm kanban board for tracking your work and handing tasks between you and AI assistants.
one html file. no account, no install. your data stays on your device.

![the welcome board in dark mode](screenshots/board-dark.png)

## run it

**option 1: just open it.** download or clone this repo and double-click `app/index.html`. that's it.

```sh
git clone https://github.com/grpchatdstryr/work-assistant.git
cd work-assistant
open app/index.html    # mac. on windows: start app\index.html. on linux: xdg-open app/index.html
```

**option 2: save to real files (best for working with AI).** run the tiny local server from the repo folder. it needs only python 3, no packages.

```sh
python3 serve.py       # mac and linux
py serve.py            # windows
```

then open http://127.0.0.1:8765/. every change you make saves right away as plain markdown files in `data/` inside the repo, one file per card, so an AI working in this folder can read and edit your boards:

- `data/INDEX.md`: one line per card. an AI reads this first, then opens only the cards it needs
- `data/boards/<board>/cards/<title>--<id>.md`: one card, with a few `key: value` lines on top and your notes below
- `data/boards/<board>/people/`, `inbox/`, `reports/`: that board's people, quick inbox notes and saved reports. everything belongs to one board
- `data/settings.json`: theme, panels and other settings

[AGENTS.md](AGENTS.md) explains the format for AI assistants. edits made to those files (by you or an AI) show up in the app within a few seconds, with a small "refreshed" note. a file the app can't read is skipped and named, never deleted, and deleted cards go to `data/trash/`. the server listens on this computer only (`127.0.0.1`), goes online only when you press **check for updates**, and `data/` is in `.gitignore`, so your boards are never pushed to github. options: `--port 9000`, `--data path/to/folder`. board settings (board menu) show which folder it uses. stop it with `ctrl c`. the first time, anything this browser already saved at that address moves into the files, and boards saved as json by an older `serve.py` move to markdown by themselves (the json is kept in `data/backup/`). boards from another copy come over with export and import.

**get a newer version:** the logo menu → **check for updates**. it shows the version you have, asks github for the newest one (through git, no login needed), and if there is one, shows the commands to run (`git pull`, then start the server again). it never updates by itself, and your boards in `data/` stay as they are. the number is the date: `27.1.3` is the third release of january 2027. `27.1.3 +8` means that one plus 8 changes made after it.

**option 3: the mac app.** build a real mac app from this repo and pick a folder (iCloud Drive, OneDrive, or `data/`). it saves the same markdown files as `serve.py`, with no python and no server. step by step, about 15 minutes the first time: [docs/desktop-app.md](docs/desktop-app.md).

**option 4: host it.** put the `app/` folder on any static host (cloudflare pages, github pages, netlify, a usb stick). there is no server code and no build step.

**option 5: run it in claude.** ask your Claude: "publish app/index.html with the css, js and fonts folders next to it, from github.com/grpchatdstryr/work-assistant, as an artifact." (or make one file first with `python3 tools/onefile.py` and publish that with the fonts folder.) you get your own copy, and your boards save inside Claude. demo boards don't load there on their own: `ctrl k` → load demo boards. catches: your Claude needs to be able to publish artifacts, and someone else's artifact link opens read-only, so make your own.

the first time you open it, you get two small demo boards: **welcome**, where every card shows one feature by using it, and the **roadmap**. clear them with **start fresh** in board settings or `ctrl k` (with undo). bring them back any time: `ctrl k` → load demo boards. your own boards are never touched.

## where your data lives

- opened as a file or hosted: in your browser's local storage, on this device only. nothing is sent anywhere.
- run with `serve.py`: in markdown files in the repo's `data/` folder (kept out of git).
- the app makes no outside requests. fonts ship in `app/fonts/`.
- **back it up:** board menu → board settings → export gives you one json file per board. import brings it back.
- clearing your browser data deletes your boards, so export first.

## what it does

- six columns: backlog, ready, in progress, blocked, in review, done
- a zoomable timeline of due dates (1 week to 1 year). a due date can have a time, if it matters
- a **today** list, plus a **today only** button that hides the rest of the board
- priority (high, medium, low), energy, tags with colors and icons, next step, blocked reason
- **later**: gray out a card you don't want to think about now
- links between cards: type `[[`, pick a card. rename it and the link follows
- `@` in a card names a person: pick them, they join the card, click the name to open them
- quick add, a quick inbox on each board (press `b`), parking lot for ideas, command palette
- people on each board: who you work with, a line on each, linked to cards
- a **what i did** report for any dates, ready to copy or save for your boss
- markdown in cards, with tickable checkboxes
- focus mode, weekly review, wins, archive
- copy: a card as plain text, to paste into any AI assistant, a chat or an email
- a bible.com link shows its passage, like "John 3:16-18 NIV"
- deleted a board? undo it, or get it back from **deleted boards** in the board menu (with `serve.py` and the mac app)
- microsoft 365 links (word, excel, powerpoint, teams, outlook, sharepoint) show the app and the file name, like obsidian links
- **asks from everywhere, one board:** your AI helpers collect, sort, do and check the work, and hand it to each other on the card ([how agents work](agents/how-it-works.md), also in the app)
- each card can show who has it now, the latest ask word for word, and a trail of why it changed
- a **daily summary**: what needs you, what came in, what changed, what got done. made from your cards, no AI needed
- AI helpers: an [agents/](agents/) folder with roles (collector, assigner, worker, checker, and a coordinator for more than one project), a writing guide, and teams and outlook message guides. an AI in vs code can do the work in your project and track it on your board ([how](agents/track-your-work.md))
- agents to pick by name in claude code and github copilot: `wa-coordinator`, `wa-assigner`, `wa-worker` and `wa-checker`. each has one job and its own list of tools ([how](agents/README.md#agents-you-can-pick))
- slash commands for claude code and github copilot: `/wa-inbox`, `/wa-work`, `/wa-check`, `/wa-coordinate`, `/wa-new`, `/wa-search`, `/wa-update`, `/wa-done`, `/wa-today`, `/wa-onboard` to set up another project, `/wa-draft` and `/wa-polish` for everyday writing, and `/wa-help` to list them
- dark mode first (four themes), light mode, works on phones

## keyboard shortcuts

| key | does |
| --- | --- |
| `ctrl k` / `cmd k` | command palette: do anything by typing |
| `n` | quick add a task |
| `b` | inbox: dump a thought, sort it later |
| `p` | park an idea, focus stays put |
| `/` or `ctrl f` | search or filter |
| `t` | show or hide the timeline |
| `?` | all shortcuts |
| `d` | move the card under the mouse to done (with undo) |
| `a` | archive it (with undo) |
| `shift d` | delete it (with undo) |
| `c` | copy its id, to point an AI or another card at it |
| `e` | edit it (`enter` works too, on a card you tabbed to) |
| `alt + arrows` | move it to another column, or up and down |
| `ctrl b` / `ctrl i` (`cmd` on mac) | in a card's notes: bold, italic. again to undo |
| `[[` | in a card: link another card on this board |
| `@` | in a card: name a person on this board |
| `esc` | close |

## philosophy

**one folder is the truth. everything else is a window.**
your work, your files: plain formats, no lock-in, nothing random running.
read the short version in [docs/philosophy.md](docs/philosophy.md).

## roadmap

the full list lives in **[docs/ROADMAP.md](docs/ROADMAP.md)**. the short version:

- **now:** how agents work (collect, sort, work, check), a coordinator for more than one project agent, a daily summary, your folder in settings, version and "check for updates" in the menu, bible links, getting a deleted board back, a smoother "update now"
- **next:** the obsidian plugin in obsidian's own list (also the way to a phone), the mac app signed by apple, a windows app (same files everywhere), routines next to today's cards, a better archive, custom themes
- **maybe later:** a separate iphone and ipad app, linux, calendar, image attachments, repeating tasks, [a shared folder for AI agents](docs/hub-design.md) (draft, sample in [example-hub/](example-hub/))
- **just shipped:** links between cards, @people, the "later" pill, one look for every popup, the welcome board

got an idea? open an issue.

## repo layout

```
app/              the whole page: everything the browser and the mac app load
  index.html      the page. loads css/app.css and the small files in js/
  css/, js/       the app, split so a change touches only the file it needs (map in AGENTS.md)
  fonts/          bundled fonts (SIL open font license)
  favicon.*, apple-touch-icon.png, og-image.png   icons and the link preview image
  desktop/        the mac app's first-run "choose your folder" page
serve.py          optional local server: serves app/, saves everything as markdown files in data/
src-tauri/        the mac desktop app wrapper (docs/desktop-app.md)
AGENTS.md         read-me-first for AI assistants: the data format and the code map
agents/           for AI helpers: writing guide, roles, teams and outlook message guides
.claude/, .github/   the slash commands and agents, made from agents/ by tools/skills.py
tools/onefile.py  makes a one-file copy of the app, for places that want one file
screenshots/      images for this readme (sample data only)
docs/             philosophy, roadmap, hub design draft, github social preview
example-hub/      sample of the planned folder format
CONTRIBUTING.md   how the code is laid out, how changes flow
```

## security

short version: your boards never leave your computer. the only thing that goes online is the check for updates. details in [docs/security.md](docs/security.md).

## license

[MIT](LICENSE) © 2026 nathan patrick
