# how agents work with your board

people ask you for things in many places: chat, email, meetings, recordings. asks change, and some were never yours.
your AI helpers turn all that into cards, do the work, and hand it to each other without losing anything.

**the card remembers, not the AI.** an AI forgets old chats, but it can always read a file.
so everything the next helper needs is on the card.

```mermaid
flowchart LR
  A["1. collect"] --> B["2. sort"] --> C["3. work"] --> D["4. check"] --> E["5. done"]
  D -- "not yet" --> C
  E -. "a new ask, or a change" .-> A
```

## step by step

| step | you | your folder | your AI |
| --- | --- | --- | --- |
| 1. collect | run the [collector's prompt](roles/collector.md), and copy its note | nothing changes yet | **collector**: copies out every ask, with the exact line, who, when and where, and lists the places it looked |
| 2. sort | type `/wa-inbox` and paste the note | cards get made or updated. the note is kept in `inbox/sorted/` | **assigner**: puts every item in one of four piles, and tells you what's yours now |
| 3. work | new chat: `/wa-work` and the card's name | the card moves to in progress, and its handoff stays current | **worker**: reads the card first, does the work, updates the handoff before it stops |
| 4. check | new chat: `/wa-check` and the card's name | the card says pass, or what's missing | **checker**: compares the work to "done when", line by line |
| 5. done | look at it, and move it to done | the card is in done | nothing. only you do this one |

no AI today? do any step by hand. it's the same cards and the same files.

## quick or deep

the collector has two speeds. **quick** gets what's new since last time. **deep** is for "everything about this", when you can't miss anything:
it goes one place and one week at a time, then searches again with other words until nothing new turns up.

both end with a **coverage list**: every place, how many items, and what it couldn't open. no AI can prove it saw everything.
the list shows you the gaps, so you can check them.

## the four piles

the assigner puts everything the collector found in one of these:

- **yours:** someone asked you, and there's a line that says so. it becomes a card.
- **changed:** you already have the card, and the ask moved. the newest ask goes on top, the old one stays under it with its date.
- **not sure:** nobody clearly asked you, or two people disagree. it waits in your inbox with one short question to send.
- **just info:** good to know, nothing to do. no card. it stays in the saved note, with where it came from.

no line to quote? then it's "not sure", never "yours". the same ask from chat, email and a recording is one card that lists all three.
you also get a short message to check back with the person who asked. you send it, never the AI.

## the handoff

six things, always in the same place on the card:

| what | where on the card |
| --- | --- |
| the goal | the text on top |
| who has it now | `## handoff`, **owner** |
| the latest ask, with its date | `## handoff`, **latest ask** (older ones under it) |
| what's been decided | `## handoff`, **decided** |
| what done means | `## done when` |
| the next step | `next` |

```markdown
collecting signups is only useful if the team can see them go up or down.

## handoff
- **owner:** worker
- **latest ask:** 2026-12-08 14:10, dana, chat: "by week please, and just the last two months"
- **before that:** 2026-12-03 09:30, dana, email: "can you send me signups by month?"
- **decided:** 2026-12-08, only count confirmed signups (dana, chat)

## done when
- one row per week for the last two months
- only confirmed signups are counted
```

under all that sits the **trail**: one line per change, with when, who and why. open it when you wonder "why did this move?".

two rules make it work: **read the card before you start, update the handoff before you stop.**
and one habit: **one chat per card.** long old chats are where things get lost. (a project's own agent can take card after card, if it reads each card fresh.)

## when the ask changes

run steps 1 and 2 again. the assigner puts the new ask on top, keeps the old one with its date, and adds a trail line that says who said it.
work already started? the card's next step says stop, and what to look at again.

## many projects, one place to talk

each project can have its own agent. then you don't want to run between chats: you talk to one, the **coordinator**, and it passes the work on.

```text
you  <->  coordinator  <->  project agents
               |                  |
               +--- your board ---+
```

1. you say: "ask the website agent to fix the signup page".
2. the coordinator writes the ask on a card, finds that project's session, and sends it a short message.
3. the website agent works in its project, and keeps its card up to date.
4. it needs an answer? it asks the coordinator. an answer that's written down somewhere, it gets. for anything else, the coordinator asks you.
5. finished? it writes what changed and what it checked on the card, then tells the coordinator.
6. the coordinator tells you what's ready to look at, and what still needs testing.

they send the messages with **your AI tool's own messaging** between sessions. the card keeps the task, the answers and the results, so a message that comes late, or never, loses nothing.
sending, publishing, deploying and deleting still wait for your ok, in your own words. another agent's message never counts as yours.
who handed what to whom stays on the card. in the project itself (files, commits, pull requests) they only write about the work.

start it with `/wa-coordinate`. how a project joins, the messages, and what it can't do: [the coordinator's page](roles/coordinator.md).

## your day in one look

**daily summary** (in the app: `ctrl k`, type "daily") shows what needs you, what came in, what changed and what got done. it reads your cards, so it costs no AI.
in a chat, `/wa-today` tells you the same.

## who plays which role

a role is a job, not a product. any AI can hold any role, and one AI can hold them all (a new chat for each).

| role | what it needs |
| --- | --- |
| collector | can see your chat, email and meetings |
| assigner | can edit your board's folder |
| worker | can edit your board's folder, and the files the work is in |
| checker | the same as the worker, in its own chat |
| coordinator | can edit your board's folder, and send messages to your other AI sessions. only for more than one project agent |

**in claude code and copilot they're real agents.** pick `wa-coordinator`, `wa-assigner`, `wa-worker` or `wa-checker`, and that chat keeps to its one job.
each has its own list of tools: the coordinator can't run commands, for example. how to pick one, and what the limits do and don't stop: [agents you can pick](README.md#agents-you-can-pick).

write down who plays what in `roles.md` in your board's folder, with their names if you gave them any. the coordinator keeps its list of project sessions there too.

## set it up once

1. let your AI see your board's folder: [track your work](track-your-work.md), about 5 minutes.
2. save the [collector's prompt](roles/collector.md) in the AI that can see your messages.
3. try it with one real day, and read what it made before you trust it.

no `/wa-` commands in your tool? say it in words: "read agents/roles/assigner.md, then sort this note".
an AI that can't open your folder at all can still help: open the card, **…**, **copy as text**, and paste it in.
