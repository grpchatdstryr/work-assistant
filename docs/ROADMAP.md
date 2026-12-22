# roadmap

where work assistant is going. features only. nothing here is a promise or a date.
ideas and votes welcome in issues. the app's **roadmap** demo board shows the short version.

**status:** `today` = in the current daily batch (branch `claude/daily`, merged at the end of the day) ·
`planned` = decided, coming · `idea` = maybe, needs thought · done items move to **shipped**.

## today
- **update now (mac app).** the app checks github for a newer signed version, shows a quiet note, and updates itself with one click. also: app menu → check for updates.

## planned
- **routines vs today.** repeating daily things (a morning routine, workout days) next to today's cards, without cluttering the board. design first.
- **obsidian plugin.** use the board inside obsidian, on the same markdown files.
- **AI-friendly cards.** a "done means" line, handoff notes and AI notes on each card, so an AI knows the rules. only you mark work done.
- **"needs you" review lane.** a place for work an AI finished that waits on your ok.
- **board and tag descriptions.** a line or two that says what a board or tag is for (helps people and AIs).
- **tag autofill.** pick existing tags as you type.
- **swipe to close on phones.** pull a popup down to close it.
- **theming editor.** make your own colors, plus a few new presets.
- **project website (workassistant.org).** a live demo, the philosophy, a download, and this roadmap.

## idea
- **iPhone app, step 1.** the same app on iPhone, saving to its own folder on the phone.
- **iPhone app, step 2.** sync that folder through iCloud Drive, so phone and mac share cards.
- **calendar (ICS).** read-only: see your meetings next to your tasks.
- **someday board.** a calm place for "not now, maybe later" ideas, away from the real boards.
- **image attachments.** drop a picture or screenshot on a card.
- **activity grid.** a little grid of days showing when work got done.
- **hub folder for AI agents.** one shared folder where agents claim cards, leave receipts and wait for your ok. see [hub-design.md](hub-design.md).
- **repeating tasks.** daily or weekly cards that come back by themselves.
- **daily digest.** a plain page each morning: what's done, what's stuck, what needs you.
- **phone "today" screen.** a simple today view made for phones.
- **easier first open on mac.** ad-hoc signing in the build, so right-click → Open works without the "damaged" warning.
- **build upkeep.** bump `actions/checkout` and `actions/upload-artifact` to the newest versions (node 20 warning).
- **windows app.** should build already, not tried yet.

## shipped
- mac desktop app: pick a folder, same markdown files as `serve.py` (github builds the `.dmg`)
- tasks as markdown files (one `.md` per card, with `serve.py`)
- people, quick inbox and reports belong to one board each
- a quick inbox on each board
- AGENTS.md and data/INDEX.md, so an AI gets oriented in one short read
- people on each board, linked to cards
- "what I did" report
- today only button
- smart search (tag, priority, energy, due date)
- blocked reason
- zoomable timeline
- focus mode and wins
- weekly review, parking lot
- markdown in cards, with checkboxes
- command palette and keyboard shortcuts
- four dark themes and a light mode
- the app is built from the `app/` folder only, the same files the browser loads. `serve.py`, `docs/` and `data/` stay out.

<!-- for AI assistants: this file is the feature list for work assistant. when the owner asks for a feature by end of day,
add it under "today" and build it on claude/daily. when a batch merges to main, move its items to "shipped".
features only: no personal details, no private notes. the file is public. -->
