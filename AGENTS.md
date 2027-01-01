# AGENTS.md: a map for AI assistants

you're an AI working in this repo. read this file first, then only the files your task needs.
it's short on purpose, so you spend as few tokens as possible getting oriented.

**before you write anything a person will read** (card text, a report, a message), read [agents/writing.md](agents/writing.md).
if the person gave you a role (collector, assigner, worker, checker, coordinator), read its file in [agents/roles/](agents/roles/).
**what you write in a project** (files, comments, commits, branches, pull requests) is about the work itself, never about who handed what to whom. that goes on the card.
**two rules for every card:** read it before you start, and update its `## handoff` and `next` before you stop. the next helper can't see your chat.
the whole flow is on one page: [agents/how-it-works.md](agents/how-it-works.md).
[agents/README.md](agents/README.md) lists them all, plus how to track work from another project in vs code.
the roles are also real agents to pick in claude code and copilot (`wa-coordinator`, `wa-assigner`, `wa-worker`, `wa-checker`). you're running as one? stay in that role.
there are slash commands too (`/wa-help` lists them: board ones like `/wa-inbox`, `/wa-work`, `/wa-check`, `/wa-coordinate` and `/wa-today`, and writing ones, `/wa-draft` and `/wa-polish`): their text is in `agents/skills/`.

## 1. if your job is the user's work (cards, people, inbox)

the data lives in `data/` (made by `serve.py`, kept out of git). start here:

1. read `data/INDEX.md`. one line per card: column, priority, title, due date, people, and the card's file.
   it's rebuilt by `serve.py` after every change, so it's always current while the server runs.
2. open only the card files you need.
3. edit the files directly. the app shows your change within a few seconds.

```
data/
  INDEX.md                                  one line per card. read this first. never edit it.
  boards/<board>/board.md                   a board: name and settings on top, its description below
  boards/<board>/cards/<title>--<id>.md     one card
  boards/<board>/people/<person-id>.md      one person on this board: name, role, notes
  boards/<board>/inbox/<id>.md              one unsorted note in this board's quick inbox
  boards/<board>/inbox/sorted/              notes that were sorted into cards. the app doesn't show them. skip them
  boards/<board>/reports/                   what-i-did reports for this board
  reports/                                  what-i-did reports for all boards
  settings.json                             app settings. leave it alone
  trash/  backup/                           deleted things and old json boards. ignore them (the app can put a deleted board back)
```

### a card file

```markdown
---
id: tmx1k2abc
title: upgrade the core switch
status: progress
priority: high
tags: [network, q1]
people: [mike-jones]
due: 2026-12-24
summary: one short line shown on the card
why: the result this is for, in one line (optional)
next: order the replacement
blockers: waiting on the po
created: 2026-12-21T09:05:00-05:00
updated: 2026-12-21T13:40:00-05:00
---

goal and context, in markdown. this text is the card's main notes.

- [ ] checklists work
- [x] like this

## handoff

- **owner:** worker
- **latest ask:** 2026-12-21 08:50, mike, chat: "can you get that switch replaced this week?"
- **before that:** 2026-12-18 15:10, mike, email: "can you look at the switch sometime?"
- **decided:** 2026-12-21, same model as before (mike, chat)

## done when

what "finished" looks like.

## review

results, links, what was checked.

## trail

- 2026-12-21 09:05, assigner: ask changed to replace it this week (mike, chat 08:50)
```

- keep the sections in this order. each one is optional. a line that starts with `## handoff`, `## done when`, `## review` or `## trail` begins it.
- **handoff:** what the next helper needs. **owner** is who has the card now: `assigner`, `worker`, `checker`, `coordinator`, or `you` (the person). the card shows it.
  **latest ask** is the newest exact words, with when, who and where. older ones move to **before that**.
- **trail:** why the card changed, one line each, newest last: `- <date time>, <role>: <what>, <why>`. the app adds one when the person moves a card that has a trail.
  the daily summary is made from these lines. you don't need to read them to do the work.

- `status` is the column: `backlog`, `ready`, `progress`, `blocked`, `review`, `done`.
- `priority`: `high`, `medium` or `low`. leave it out for normal.
- `later: true` means the person said "not now". the card shows gray. leave it alone: don't pick it up, mark it stale or bring it up, unless they ask. leave the line out for a normal card. (`staleMark: true` is different: it got old and needs a look.)
- `why` is optional: the outcome the work is for, one sentence ("so floor 3 can work without dropouts"). the what-i-did report shows it next to each finished card, so the report reads as results, not a task list. fill it only from what the person said or what the work clearly shows.
- `people` lists person ids: the file names in the same board's `people/` folder, without `.md`.
- **links to other cards:** `[[card id|card name]]`, like `[[tmx1k2abc|upgrade the core switch]]`, in any text field or in the notes. the id is what counts (the part after `--` in the card's file name). the app shows the card's name as it is now, and the other card lists who links to it. same board only. use it for "blocked on that card" and "part of this goal". the person may also give you a bare id: find the file whose name ends in it.
- **people in text:** `@person-id`, like `ask @mike-jones for the po`. the app shows their name and opens them on a click. only people in that board's `people/` folder count, any other `@` stays plain text. put them in the card's `people:` list too (the app does that itself, a file you edit by hand needs it).
- times are dates with a time and offset. `due` is different: a plain date (`2026-12-24`), or with a time only when one matters (`2026-12-24T15:00`: 24 hour clock, the person's own time, no offset).
  no time: it's overdue when the day is over. with a time: once that time has passed. moving it to another day? keep the time.
- fields left out get their empty default. keys you don't know (like `energy`, `doneAt`) are the app's: keep them as they are. `rank` is the card's place in its column (lower is higher up).
- text before the first of those headings is the goal / context.

### rules for editing

- **change a card:** edit its file. keep the frontmatter between the two `---` lines.
- **move a card:** change `status`, and delete its `rank:` line so it lands at the top of the new column. to move it to another board, move the file into that board's `cards/` folder. people belong to one board, so add any people it links to that board's `people/` folder too.
- **everything is per board:** cards, people, the inbox and reports all live inside a board's folder. one person who works on two boards has a file in each.
- **boards:** a folder with a `board.md` (at least `name:`) and a `cards/` folder. the folder name is set when the board is made and stays when the board is renamed.
- **new card:** add a `.md` file in a board's `cards/` folder with at least `title:` and `status:`. no id needed: the file name becomes its id. leave out `rank`: a card with no rank shows at the top of its column (newest `created` first), and the app gives it one the next time it saves.
- **finished:** set `status: review` and fill in `## review`. the user moves it to `done` unless they told you to.
- **delete:** don't. set `status: done`, or ask the user. the app keeps deleted files in `data/trash/`.
- **never edit `data/INDEX.md`**; it's rebuilt for you. never put passwords, keys or secrets in a card.
- a file the app can't read is skipped (not deleted) and named in a "heads up" line in the app and in `INDEX.md`. fix the file and it comes back.
- a value that starts with a link goes in quotes: `blockers: "[[tmx1k2abc|upgrade the core switch]]"`.
- plain values are fine (`title: fix the vpn`). quote a value that has `: ` or ` #` in it, or starts with a symbol: `title: "fix: the vpn"`.

## 2. if your job is the app's code

no build step, no framework, no packages. plain files you can open and read:

```
app/              everything the page loads. the paths below are inside it:
index.html        the page: html only. loads the css and js files below, in order
css/app.css       every style, in sections marked with comments
css/agents.css    the styles for js/agents.js
js/first.js       tiny, runs before the page is drawn: last time's colors, so a refresh doesn't flash blue
js/folder.js      desktop app only: serve.py's file logic in javascript (keep the two in step)
js/core.js        helpers, settings, dates, theme, toast
js/icons.js       tag icons and their search words (data only, big: skip it unless you're changing icons)
js/storage.js     where data is saved: browser, claude, or serve.py. put(), drop(), boot()
js/board.js       render(): the board, columns, cards, demo boards, board menu, search, drag, today list
js/panels.js      the board's quick inbox, parking lot, wins, timeline popup, archive, tag colors, tooltips
js/editor.js      popups, markdown, the card editor, export and import
js/text.js        links between cards ([[ ]]), @people, the pick list at the cursor, bold and italic keys
js/quickadd.js    quick add: one line parsed into a card
js/views.js       weekly review, shortcuts, themes, command palette, philosophy page
js/people.js      a board's people (b.people): list, popup, the people box in the card editor
js/report.js      what i did report
js/agents.js      the AI side: how agents work page, who has a card, the trail, daily summary
js/guide.js       the text of the how agents work page. made from agents/how-it-works.md by tools/skills.py build, never edit it
js/main.js        starts the app
js/update.js      the version and "check for updates" in the logo menu. mac app: "update now" too (loaded last)

the repo root:
serve.py          the local server: serves app/, reads and writes data/ as markdown, answers "check for updates"
tools/onefile.py  makes a one-file copy of the app (for a claude artifact)
tools/test_serve.py  quick checks for serve.py's file format: python3 tools/test_serve.py
tools/test_folder.js checks js/folder.js writes the same files as serve.py: node tools/test_folder.js
tools/test_dates.js  checks due dates and times, and quick add's dates: node tools/test_dates.js
tools/version.py  the next release number (year.month.count), from the release tags. the mac build asks it. nobody sets it by hand
tools/test_version.py  checks that: python3 tools/test_version.py
src-tauri/        the mac desktop app wrapper (rust). docs/desktop-app.md explains it
docs/             philosophy, roadmap, hub design, security notes
agents/           for AI helpers: how the flow works, how to write, roles (collector, assigner, worker, checker, coordinator), teams and outlook messages
CLAUDE.md         points claude code at this file
.claude/skills/   claude code slash commands  } both made from agents/skills/ by tools/skills.py build.
.github/prompts/  copilot slash commands      } change agents/skills/, then run it. never edit these by hand.
.claude/agents/   claude code agents          } the same, made from agents/custom/ (what each may use)
.github/agents/   copilot agents              } and agents/roles/ (the role itself)
```

- the files are plain `<script>` tags sharing one global scope. a file may use functions from any other file inside functions, but code that runs at load time can only use what earlier files define.
- a new popup: `open(html, size)` with an `h2`, and its buttons in `bar(left, right)`. the X, esc, focus and phone layout come with it (see the top of `js/editor.js`).
- the screen code never talks to storage directly: it calls `put()` and `drop()`. a board's people and inbox are lists on the board (`b.people`, `b.inbox`), saved with it.
- open only the file you need. `grep` for a function name before reading a whole file.
- changed `agents/skills/`, `agents/custom/`, `agents/roles/`, `agents/card-template.md` or `agents/how-it-works.md`? run `python3 tools/skills.py build`, then `python3 tools/test_skills.py`.
- before you finish: run `python3 tools/test_serve.py` and `node tools/test_folder.js` if you touched `serve.py` or `js/folder.js` (a change to the file format goes in both). open `app/index.html` from disk and with `serve.py`, make a board, add a card, reload, and check the console for errors. see `CONTRIBUTING.md`.
