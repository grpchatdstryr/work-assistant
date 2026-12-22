# agents: how AI helpers work with your board

this folder is for AI assistants (claude, copilot, codex, chatgpt, any of them) and for you.
it says what each kind of helper does, how it writes, and how it keeps the board up to date.
plain markdown, so a person can read it too, and change it.

start with [AGENTS.md](../AGENTS.md) at the top of the repo. it explains the card files. this folder adds the rest.

## what's here

| file | what it's for |
| --- | --- |
| [writing.md](writing.md) | how to write anything a person reads: cards, reports, notes. read this first, always. |
| [roles/assigner.md](roles/assigner.md) | turns notes, asks and meeting scraps into clear cards |
| [roles/worker.md](roles/worker.md) | picks up one card, does the work, and tracks it on the card as it goes |
| [roles/board-updater.md](roles/board-updater.md) | keeps the board true: moves cards, writes short review notes, spots stale work |
| [messages/teams.md](messages/teams.md) | how to write a microsoft teams message when asked |
| [messages/outlook.md](messages/outlook.md) | how to write an outlook email when asked |
| [track-your-work.md](track-your-work.md) | use the board from another project in vs code: the agent does the work and tracks it here |
| [skills/](skills/) | the slash commands below, one file each |

## slash commands (claude code and github copilot)

small commands, so you don't have to explain the board every time. type them in the AI chat. `/wa-help` lists them all:

| command | what it does |
| --- | --- |
| `/wa-onboard` | teaches the agent how work assistant works, finds your board, and writes the task tracking block in the project's AGENTS.md |
| `/wa-new renew the ssl cert, high` | makes a card |
| `/wa-search mike` | finds cards by words, person, tag, column or due date |
| `/wa-update switch card: ordered it` | moves a card, or adds a next step, blocker or note |
| `/wa-done switch card` | writes the review notes and moves it to `review` for you to check |
| `/wa-today` | what's on your plate: today list, due, in progress, blocked, waiting on you |
| `/wa-draft email to mike: need the po by friday` | drafts a teams message or outlook email in your voice, for you to send |
| `/wa-polish <your text>` | fixes grammar and tightens your text, keeping your meaning and voice |
| `/wa-help` | lists every command with an example, like a cli help screen |

they start with `wa-` so they never clash with the tools' own commands (vs code already has `/new` and `/search`).

the text of each command lives in [skills/](skills/), one file each. `/wa-help`'s list is made from them, so it never gets out of date. `python3 tools/skills.py build` turns them into
`.claude/skills/` (claude code) and `.github/prompts/` (copilot). to use them in another project, see [track-your-work.md](track-your-work.md).

## how to use a role

a role is a job description, not a program. any AI tool can play any role. tell it which one:

> read agents/writing.md and agents/roles/worker.md, then work on the card "upgrade the core switch".

one helper can switch roles in one chat. you don't need three separate AIs.

## the rules that never change

1. **you decide what's done.** a helper moves its work to `review`. only you move it to `done`, unless you say so.
2. **stay on one board.** cards, people, the inbox and reports belong to one board. a helper never mixes boards.
3. **don't delete.** set a card to done, or ask. deleted things are hard to get back.
4. **no secrets in cards.** no passwords, keys or tokens. name them ("the vpn key in the vault"), never paste them.
5. **write for a person.** short, plain, to the point. [writing.md](writing.md) has the details.
6. **when unsure, ask.** a one-line question beats a wrong guess.
