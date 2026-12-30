# track your work: use the board from another project

the idea: you open a code project in vs code (or any editor with an AI agent).
the agent does the work in that project, and tracks it on your work assistant board while it goes.
you watch the board, and nothing gets lost in a chat window.

## the quick way (1 minute)

from the work assistant repo, run:

```sh
python3 tools/skills.py install ~/code/my-project --board-folder ~/work-assistant/data --board work
```

that adds the `/wa-` commands and [the agents you can pick](README.md#agents-you-can-pick) to the project (for claude code and github copilot), writes the task tracking
block into its `AGENTS.md`, and makes sure claude code reads it. leave out `--board-folder` and `--board`
and the agent asks you when you run `/wa-onboard`. a file of your own with the same name is never replaced, it tells you instead.

want them in every project at once? `python3 tools/skills.py install --user`, then run `/wa-onboard`
once in each project.

still do step 1 below, so the agent can see the board folder.

## set it up by hand (about 5 minutes)

**1. let the agent see your board folder.**
the board is a folder of markdown files: `data/` next to `serve.py`, or the folder you picked in the mac app.

in vs code: **file → add folder to workspace…** and pick that folder. now the agent can read and edit
both your project and your board. (save it with **file → save workspace as…** so it stays.)

**2. tell the agent about it.** paste this into your project's agent instructions file.
most agents read `AGENTS.md` at the top of the project. claude code reads `CLAUDE.md`.
github copilot also reads `.github/copilot-instructions.md`. one of them is enough.

```markdown
## task tracking

my tasks for this project live on my work assistant board, not in this repo.

- board folder: <your board folder>          (like ~/work-assistant/data)
- board: <board name>                        (only use this board)
- before you start: read `<board folder>/INDEX.md`, then the card for this work.
  no card yet? make one. the format is in the work assistant AGENTS.md:
  https://github.com/grpchatdstryr/work-assistant/blob/main/AGENTS.md
- read the card before you start. update its `## handoff` and `next` before you stop. one chat per card.
- while you work, follow the worker role:
  https://github.com/grpchatdstryr/work-assistant/blob/main/agents/roles/worker.md
- write card text the way this guide says:
  https://github.com/grpchatdstryr/work-assistant/blob/main/agents/writing.md
- when you finish, put your work in `review`. i move it to done.
- what you write in this project (files, comments, commits, branches, pull requests) is about the work itself. never who handed what to whom, or which agent did it. that goes on the card.
```

fill in the `<...>` lines. if your agent can't open web links, copy the `agents/` folder
from this repo next to your board folder and point at those files instead.

## more than one project? add a coordinator

one more session, that you talk to instead of all of them. it passes work to each project's agent and tells you what's ready.

1. set up each project as above, and give its session a clear name, like "website agent".
2. open one more session on your work assistant folder, name it "work assistant coordinator", and pick the agent `wa-coordinator` (or type `/wa-coordinate`).
3. tell it which session works on which project. it keeps that list in `roles.md` in your board's folder, not in the projects. its messages say who to answer.

then say what you want in the coordinator's chat. it needs an AI tool that can send messages between sessions.
the rules, the messages and the limits: [roles/coordinator.md](roles/coordinator.md).

## what it looks like day to day

you: "fix the login timeout bug"

the agent:
1. reads `INDEX.md`, finds the card "fix the login timeout", sets it to `progress`
2. does the work in your project, keeping the card's `next` step current
3. if it's stuck, sets the card to `blocked` with a one-line reason, and asks you
4. when done, writes `## review` (what changed, how it was tested, the commit) and moves the card to `review`
5. a second chat checks it against "done when" (the agent `wa-checker`, or `/wa-check`), then it's yours to look at

more than one AI, or asks coming in from everywhere? see [how agents work with your board](how-it-works.md).

you see each step on the board within a few seconds, without asking.

## good to know

- **one board per project** keeps it simple. tell the agent the board name so it never wanders.
- **the app must be running** (`serve.py` or the mac app) to see changes live. the files work either way.
- **the project stays about the project.** agents write what changed and why. who handed what to whom, which agent did it, what they said to each other: that's on the card, never in the project's files, commits or pull requests.
- **want no work assistant files in a project at all?** `install --user` puts the commands and agents in your own folders instead. (copilot shows the agents that way, but not yet every command.) then give the agent the board folder and board in the chat, or keep the block in a file git leaves out.
- **the agent never needs secrets in cards.** if it asks to write one there, say no.
