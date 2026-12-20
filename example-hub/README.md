# example hub (planned format)

this folder shows the **planned** hub format from [docs/hub-design.md](../docs/hub-design.md).
the app does **not** read it yet. it is here so people (and AI agents) can see the shape and give feedback.

the idea: one plain folder is the truth. agents and people read and write small markdown files in it.
the board is only a window onto the folder.

```
example-hub/
  AGENTS.md            # the manual every agent reads first
  focus.md             # the main thing we're working on, and why
  agents.md            # known agents and what they may touch
  agents/<id>/state.json   # each agent's own read marker
  projects/example/
    project.md         # project info and gate rules
    notes.md           # living notes (human + agent)
    tasks/*.md         # one file per task, yaml header on top
    claims/            # a claim file exists only while a task is claimed
  messages/yyyy/mm/dd/*.md # one file per message, never edited
  receipts/yyyy-mm-dd.jsonl # one json line per agent action, append only
  memory/              # durable decisions and team words
```
