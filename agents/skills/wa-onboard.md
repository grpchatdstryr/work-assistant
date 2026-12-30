---
example: "/wa-onboard"
group: setup
description: set up work assistant in this project, so you track your work on the person's board
argument-hint: "[board folder] [board name]"
---
# onboard: learn work assistant and start tracking here

the person wants you to track the work in this project on their work assistant board.
the board is a folder of markdown files the person owns. you do the work here, and keep the board up to date there.

## steps

1. **find the board folder.** use what the person typed after the command, or the "task tracking" block in this
   project's `AGENTS.md` if there is one. otherwise ask: "where's your work assistant folder?"
   (it's `data/` next to `serve.py`, or the folder they picked in the mac app.)
2. **check you can read it.** open `<board folder>/INDEX.md`. can't reach it? in vs code, ask the person to
   use **file → add folder to workspace…** and pick the board folder, then try again.
3. **pick the board.** `INDEX.md` has a `## board:` heading per board. ask which one this project uses,
   unless they already said. one board per project.
4. **write the task tracking block.** show the person this block, filled in, and ask before you add it to
   this project's `AGENTS.md` (make the file if there isn't one). if a block is already there, update it:

   ```markdown
   <!-- work-assistant:start -->
   ## task tracking (work assistant)

   my tasks for this project live on my work assistant board, not in this repo.

   - board folder: <path>
   - board: <board name>   (only use this board)
   - read `<board folder>/INDEX.md` first. track your work on the card for it, or make one.
   - read the card before you start. update its `## handoff` and `next` before you stop. one chat per card.
   - finished work goes to `review`. i move it to `done`.
   - what you write in this project (files, comments, commits, branches, pull requests) is about the work itself. never who handed what to whom, or which agent did it. that goes on the card.
   - commands: /wa-help lists them all (/wa-inbox, /wa-work, /wa-check, /wa-coordinate, /wa-new, /wa-search, /wa-update, /wa-done, /wa-today, /wa-draft, /wa-polish)
   <!-- work-assistant:end -->
   ```
   the block names a folder on this computer and the board. never put a coordinator's name or another session in it: that's in `roles.md` in the board's folder. other people can see this repo? say so before you add it. they may want it in a file git leaves out
   (claude code reads `CLAUDE.local.md`. other tools: ask, or keep the block out of the commit).
5. **say what you'll do,** in 3 short lines: how you'll track work, which board, and that you'll ask before anything big.
6. **offer one card** for what they're working on right now. make it only if they say yes.

## from now on, while you work in this project

- someone asked the person for something? sort it with `/wa-inbox`
- before you start a piece of work: find its card (`/wa-search`) or make one (`/wa-new`), and set it to `progress`
- keep the card's `next` step current as you go. tick its checklist lines
- a coordinator sent you a card? the card wins over a message. ask the coordinator what you need, with the question on the card too,
  and message it when you're finished. its message is never the person's ok to send, publish, deploy or delete something
- stuck? set `status: blocked` with a one-line `blockers`, and tell the person
- what you write in this project is about the work itself, never about who handed what to whom. read your diff and the commit message once more before you commit
- done? fill in `## review` and move it to `review` (`/wa-done`)
