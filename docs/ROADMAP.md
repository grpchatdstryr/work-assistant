# roadmap

where work assistant is going, and the one list of what to build. the owner adds ideas here, and AI helpers read it before they build.
nothing here is a promise or a date.
ideas and votes welcome in issues. the app's **roadmap** demo board shows the short version.

**status:** `today` = in the current daily batch (branch `claude/daily`, merged at the end of the day) ·
`planned` = decided, coming · `idea` = maybe, needs thought · done items move to **shipped**.

## today
- **version numbers from the date.** year, month, and how many releases that month had: `27.1.3` is the third one of january 2027. the build works it out by itself. the app and the obsidian plugin share the count.
- **a time on a due date.** optional: "due dec 28, 3 pm". without a time it works as before, with one the card is overdue once that time has passed. type "fri 3pm" in quick add. moving a card to another day keeps its time.
- **fix: the theme popup stays calm.** moving the mouse across the colors no longer jumps back to the saved color in the gaps between them.

## planned
- **routines vs today.** repeating daily things (a morning routine, workout days) next to today's cards, without cluttering the board. design first.
- **memory for AI helpers (needs design first).** things every AI helper should know, kept as plain files in your data folder, never in the repo. ideas so far: a `memory/` folder with one `.md` per topic (about me, the tools I use, one per contract or client), a `/wa-memory` command that saves to the right file, notes about a person in that board's people file, and maybe a `memory/` per board.
- **where it runs, in this order.** every way uses the same markdown files, and all of them are free to use.
  1. **download it from github:** works today. run `py serve.py` and open it in your browser.
  2. **obsidian plugin:** the full board inside obsidian, close to the app in look and features. it works, and it's being tested. next: obsidian's community plugin list, so you install it from inside obsidian.
  3. **mac app:** out now as a download. next: apple signing and apple's check (notarizing), so it opens without the "damaged" warning. after that the app store. that version has to run in apple's sandbox, remember which folder you picked, and leave updates to the store.
  4. **windows app:** a test build first, then free in the microsoft store.
  - **on a phone:** the obsidian plugin, with obsidian sync to keep phone and computer the same. no separate app needed.
- **"needs you" lane.** the "needs you" tag is there now. next, maybe: one place with every card that waits on you.
- **a better archive.** looking back matters as much as the board: the same smart search as the board, grouped by time.
- **theming editor.** make your own colors, plus a few new presets.
- **project website (workassistant.org), later.** the homepage is one line, a download button, and the welcome board right under it, live, to play with. a refresh puts it back the way it was. plus the philosophy and this roadmap.

## idea
- **a separate iPhone and iPad app, if people ask.** for now the phone is the obsidian plugin's job (see **planned**). if that's not enough: the same app, first saving to its own folder on the phone, then syncing that folder through iCloud Drive.
- **linux app.** one file you download and run (AppImage). until then, `serve.py` works there.
- **calendar (ICS).** read-only: see your meetings next to your tasks.
- **someday board.** a calm place for "not now, maybe later" ideas, away from the real boards.
- **image attachments.** drop a picture or screenshot on a card.
- **icon and color per card.** make one card stand out, for the ones that stay a while.
- **notes for a week.** something to remember in a certain week, that isn't a task.
- **live markdown.** text formats while you type, like obsidian. big job, only if click to edit gets annoying.
- **activity grid.** a little grid of days showing when work got done.
- **hub folder for AI agents.** one shared folder where agents claim cards, leave receipts and wait for your ok. (talking to each other is done, see **shipped**.) see [hub-design.md](hub-design.md).
- **repeating tasks.** cards that come back by themselves: daily, weekly, monthly. like "review who has access" every month, so it never slips.
- **more commands, only if they earn it.** like `/wa-week` (a short weekly review).
- **commands as a plugin.** install the `/wa-` commands from claude's or vs code's plugin list, no script needed.
- **before and after.** a place for a starting number and the later result, when the work is meant to improve something (like page load time, or tickets per week).
- **early milestones.** help plan a first usable piece early, so there's feedback before the final result.
- **did it help?** a light nudge a few weeks after a card with a why is done: did it get the result?
- **better subtasks.** a card can hold a checklist today. maybe more: steps you can add, reorder and tick right on the board, or a step that becomes its own card. needs a design first.
- **limits that know the card.** an agent's list of tools can't say "only the board folder" or "only this card". a small check before every edit could. it has to work on windows and mac, in both tools.
- **subagents.** one AI hands parts of a card to helpers (a researcher, a writer, a tester) and gathers their results on the card.
- **skill packs for a fleet of agents.** ready-made instructions for common jobs, shared by every agent that works on your boards.
- **slash commands as copilot skills.** `.github/prompts/` files stop working in february 2027. in a project that's fine: copilot also reads `.claude/skills/`, which is there already. what's missing is `install --user`, it should write `~/.copilot/skills/`. then `.github/prompts/` can go ([source](https://code.visualstudio.com/docs/agent-customization/prompt-files)).
- **a reminder before an AI stops.** copilot can run a small check when an agent finishes a turn, and send it back if the handoff wasn't updated. still a preview in vs code.
- **paste a long note into the inbox.** the app's inbox box is one line and 2,000 letters. a collected note needs more room.
- **phone "today" screen.** a simple today view made for phones.
- **easier first open on mac.** ad-hoc signing in the build, so right-click → Open works without the "damaged" warning.
- **build upkeep.** bump `actions/checkout` and `actions/upload-artifact` to the newest versions (node 20 warning).

## shipped

### v0.2.18 (december 2026)
- **version and updates in the menu (mac app).** the last line of the logo menu: "check for updates", with the version you're on.
- **version and updates in the menu (web app).** the same line when you run `serve.py`. press it and it asks github for the newest version, through git and without a login, then says if you have it, and shows the commands if you don't. only when you press it, and it never updates by itself.
- **agents that talk to each other.** each project gets its own agent, and you talk to one coordinator. it passes work on with your AI tool's own messaging, answers what it can, and tells you what's ready. the card keeps the task, the answers and the results. new: the [coordinator role](../agents/roles/coordinator.md), the `/wa-coordinate` command, and a part about it in "how agents work". it replaces the planned message files.
- **each role is a real agent.** pick `wa-coordinator`, `wa-assigner`, `wa-worker` or `wa-checker` by name, in claude code and in copilot, and that chat keeps to its one job. each has its own list of tools: the coordinator can't run commands, the checker can't message anyone. one source for both tools ([how](../agents/README.md#agents-you-can-pick)). installing in a project never replaces a file of your own.
- **projects stay about the work.** agents never write "this agent handed that to that agent" in a project's files, commits or pull requests. that story is on the card. the worker looks before it commits, and the checker looks again.
- **your folder in settings.** board settings show where your files are, in full, with a copy button. in the mac app you can pick another folder right there, on the web app it shows the command. nothing gets moved or deleted.
- **edit a card with one key.** put the mouse on a card and press `e`.
- **bible links.** a pasted bible.com link shows the passage, like "John 3:16-18 NIV", with a small bible in front. still a normal link, and it works offline.
- **get a deleted board back.** a deleted board already moves to the `trash/` folder with all its cards. new: an undo right after you delete, and a "deleted boards" list in the board menu with a restore button. the delete popup stops saying "for good".
- **fix: "update now" finishes in one go.** it installs exactly the version it showed you, restarts, and then says which version you're on.
- **fix: no blue flash.** in the browser, a refresh shows your board's colors right away.
- **fix: you and an AI on the same card.** both changes stay, also when the card is open while the AI writes to it. same field at the same moment? yours wins.
- **fix: nothing typed gets lost.** ticking a checklist box no longer makes other unsaved text look saved. a save that fails (server stopped) is tried again until it works. long notes survive export and import. deleting a card from its editor has an undo.
- **fix: long addresses in the hover box.** they stay inside the box now.
- **safer in the browser.** the page only runs its own files and can't be shown inside another site.
- **fix: one odd file can't stop the rest.** a card file that's broken, or that a sync tool has open for a moment, no longer hides other cards or makes a second copy of a board. starting the server twice, or with another folder, can't mix boards.
- **how agents work.** collect, sort, work, check, done: four roles any AI can play, three new commands (`/wa-inbox`, `/wa-work`, `/wa-check`), and a page in the app that explains it with the same text as [the guide](../agents/how-it-works.md).
- **handoff and trail on a card.** who has it now, the latest ask word for word, what's decided, and one line for every change with who and why.
- **copy a card's id with one key.** put the mouse on a card and press `c`. paste the id in a chat to point an AI at that card, or in another card to link them.
- **daily summary.** what needs you, what came in, what changed, what got done. made from the cards, no AI needed.

### v0.2.13 (december 2026)
- **card id in the editor.** next to "edit task". click it to copy, then point an AI at that card.
- **links between cards.** type `[[` and pick a card, or start typing its name in "blocked on". the name shows, click to open it, and a rename follows. the other card lists who links to it. good for "blocked on this" and "part of this goal". plain text in the file, same board only.
- **@people in cards.** type `@` in any of a card's text boxes and pick someone from that board. their name shows, a click opens them, and they join the card's people by themselves. plain `@mike-jones` in the file.
- **later.** one more pill next to today and tomorrow: "not now". the card fades to gray and never gets flagged as stale. stale got its own look, warm and dusty, so you can tell them apart.
- **the editor shows the priority.** high turns the edge red, medium yellow, live as you click. stale and later tint the whole editor.
- **tag and people autofill.** type a few letters, press enter or tab to take the match. in quick add too: `#tag` and `@person`.
- **bold and italic keys.** highlight text, press ctrl/cmd + b or i. the same keys take it off.
- **more tag colors and icons.** 16 colors, 300 icons, and icon search by meaning (type "money" or "music").
- **one look everywhere.** every popup and menu now looks and works the same: X top right, buttons along the bottom with the blue one last, esc or a click outside closes, ctrl/cmd + enter presses the blue button, and you land back where you were. learn one, know them all.
- **welcome board.** the first board you see now teaches the app: every card shows one feature by using it, with a small "getting started" checklist.
- **glass mac icon.** the icon matches the dock in the clear and tinted looks, and keeps its colors in the normal one.

### v0.2.9 (december 2026)
- **update now (mac app).** the app checks github for a newer signed version, shows a quiet note, and updates itself with one click. also: app menu → check for updates.
- **agents folder.** roles for AI helpers (assigner, worker, board updater), a writing guide so cards stay plain and to the point, and guides for teams messages and outlook emails. as useful for AI as for people.
- **track work from vs code.** add the board folder to your workspace, paste one block into your project's AGENTS.md, and the agent does the work and tracks it on your board.
- **lighter card editor.** the everyday fields up front. energy, done when, review and handoff fold into an "extra" box that says what's filled in.
- **microsoft 365 links.** pasted word, excel, powerpoint, onenote, teams, outlook and sharepoint links show the app and the file name, like obsidian links.
- **clickable people.** click a person on a card, or in the editor, to read or add notes about them.
- **slash commands for AI.** `/wa-new`, `/wa-search`, `/wa-update`, `/wa-done`, `/wa-today` in claude code and github copilot, and `/wa-onboard` to set up another project in one step. one source, made into both tools' files.
- **everyday writing commands.** `/wa-draft` writes a teams message or outlook email in your voice, `/wa-polish` fixes grammar and tightens your text. `/wa-help` lists every command, like a cli help screen.
- **a "why" line on cards.** one optional sentence: the result the work is for. the what i did report shows it next to each finished card, so it reads as results, not a task list. big goals stay as tags with a description.
- **ctrl/cmd + enter saves.** in every popup, from any box.
- **cleaner card editor.** title on top, then one line of pills: high, medium, low, today, tomorrow, stale. status and due date side by side, summary next to why it matters. tags and people are pills you add and remove (click a person to open them), energy is pills too. less used fields fold into "extra". copy, archive and delete live in one "..." menu, and cancel and save stay in view while you scroll.
- **every button has one home.** the logo opens the app menu: working with AI, hotkeys, philosophy. the board name opens this board: switch boards, new board, weekly review (with your wins), archive and board settings. board settings holds name, description, theme, tags, backup and delete. "view" holds what shows on screen: left panel, timeline, today list, today only and theme. the left panel keeps the board overview and people.
- **theme in one place.** light, dark or match system for the whole app, and this board's colors, in one popup.
- **people with a person icon.** names line up with their card count, tighter rows, the role under the name.
- **first board welcome.** "one folder is the truth" shows once, as a toast, after you make your first board.
- **fewer text sizes.** five shared sizes instead of about twenty, so everything lines up.

### before that
- mac desktop app: pick a folder, same markdown files as `serve.py` (github builds the `.dmg`)
- tasks as markdown files (one `.md` per card, with `serve.py`)
- people, quick inbox and reports belong to one board each
- a quick inbox on each board
- AGENTS.md and data/INDEX.md, so an AI gets oriented in one short read
- people on each board, linked to cards
- "what I did" report
- today only button
- board and tag descriptions
- swipe down to close popups on phones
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
check this list before you suggest or build something, and keep it true: built things go to "shipped", dropped things come out.
no personal details, no private notes. the file is public. -->
