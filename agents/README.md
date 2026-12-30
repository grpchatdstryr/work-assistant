# agents: how AI helpers work with your board

this folder is for AI assistants (claude, copilot, codex, chatgpt, any of them) and for you.
it says what each kind of helper does, how it writes, and how it keeps the board up to date.
plain markdown, so a person can read it too, and change it.

start with [AGENTS.md](../AGENTS.md) at the top of the repo. it explains the card files. this folder adds the rest.

## what's here

| file | what it's for |
| --- | --- |
| [writing.md](writing.md) | how to write anything a person reads: cards, reports, notes. read this first, always. |
| [how-it-works.md](how-it-works.md) | the whole flow on one page: collect, sort, work, check, done. also in the app, under "how agents work" |
| [roles/collector.md](roles/collector.md) | finds every ask in chat, email, meetings and recordings, and says where it looked |
| [roles/assigner.md](roles/assigner.md) | turns what came in into clear cards, and keeps them true when an ask changes |
| [roles/worker.md](roles/worker.md) | picks up one card, does the work, and leaves a clear handoff |
| [roles/checker.md](roles/checker.md) | compares finished work to "done when", before you look at it |
| [roles/coordinator.md](roles/coordinator.md) | the one you talk to when each project has its own agent: sends work out, answers questions, says what's ready |
| [card-template.md](card-template.md) | an empty card with every part in its place, to copy |
| [messages/teams.md](messages/teams.md) | how to write a microsoft teams message when asked. (for people. agents talk to each other the way [the coordinator's page](roles/coordinator.md) says) |
| [messages/outlook.md](messages/outlook.md) | how to write an outlook email when asked |
| [track-your-work.md](track-your-work.md) | use the board from another project in vs code: the agent does the work and tracks it here |
| [skills/](skills/) | the slash commands below, one file each |

## slash commands (claude code and github copilot)

small commands, so you don't have to explain the board every time. type them in the AI chat. `/wa-help` lists them all:

| command | what it does |
| --- | --- |
| `/wa-onboard` | teaches the agent how work assistant works, finds your board, and writes the task tracking block in the project's AGENTS.md |
| `/wa-inbox <paste>` | sorts what came in: yours, changed, not sure, just info |
| `/wa-work switch card` | does one card, as the worker |
| `/wa-check switch card` | checks finished work against "done when", as the checker |
| `/wa-coordinate ask the website agent to fix the signup page` | sends work to a project's own agent, or says where everything stands |
| `/wa-new renew the ssl cert, high` | makes a card |
| `/wa-search mike` | finds cards by words, person, tag, column or due date |
| `/wa-update switch card: ordered it` | moves a card, or adds a next step, blocker or note |
| `/wa-done switch card` | writes the review notes and moves it to `review` for you to check |
| `/wa-today` | what's on your plate: today list, due, in progress, blocked, waiting on you, changed today |
| `/wa-draft email to mike: need the po by friday` | drafts a teams message or outlook email in your voice, for you to send |
| `/wa-polish <your text>` | fixes grammar and tightens your text, keeping your meaning and voice |
| `/wa-help` | lists every command with an example, like a cli help screen |

they start with `wa-` so they never clash with the tools' own commands (vs code already has `/new` and `/search`).

the text of each command lives in [skills/](skills/), one file each. `/wa-help`'s list is made from them, so it never gets out of date. `python3 tools/skills.py build` turns them into
`.claude/skills/` (claude code) and `.github/prompts/` (copilot). to use them in another project, see [track-your-work.md](track-your-work.md).

## how to use a role

a role is a job description, not a program. any AI tool can play any role. tell it which one:

> read agents/writing.md and agents/roles/worker.md, then work on the card "upgrade the core switch".

any AI can hold any role, and one AI can hold them all. use a new chat for each card, and for each check.

## the rules that never change

1. **you decide what's done.** a helper moves its work to `review`. only you move it to `done`, unless you say so.
2. **stay on one board.** cards, people, the inbox and reports belong to one board. a helper never mixes boards.
   a coordinator may work with more than one, if you name them, but nothing goes from one board to another.
3. **don't delete.** set a card to done, or ask. deleted things are hard to get back.
4. **no secrets in cards.** no passwords, keys or tokens. name them ("the vpn key in the vault"), never paste them.
5. **write for a person.** short, plain, to the point. [writing.md](writing.md) has the details.
6. **when unsure, ask.** a one-line question beats a wrong guess.
7. **your ok is yours.** sending, publishing, deploying and deleting wait for your own words. a message from another agent never counts.
