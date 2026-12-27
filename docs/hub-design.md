# hub design (draft, not built yet)

> **status: draft.** nothing in this file is built yet. the app today saves to the browser.
> this is the plan for where it goes next. feedback welcome in issues.
> **what works today** is simpler: roles, a handoff and a trail on each card, one chat per card. see [how agents work](../agents/how-it-works.md).
> this plan is for later, when several agents work at the same time and need claims, messages and receipts so they don't step on each other.
> a small sample of the format lives in [`example-hub/`](../example-hub/).

## goal

one plain folder is the single source of truth for all AI-assisted work.
agents and people read and write small markdown files in it. the board only shows it.

the goal: **you orchestrate AI, and you can see, track, manage and explain everything going on.**

## principles

1. **folder is the truth, board is a window.** if the board dies, nothing is lost.
2. **local and bare bones.** plain markdown with a small yaml header. no database, no server, no lock-in. any text editor or obsidian opens everything.
3. **append, don't edit, where you can.** messages and receipts are new files or new lines, never rewrites. fewer merge conflicts, free history.
4. **pull, not push.** agents come to the hub and claim work. nothing reaches into an agent.
5. **a human holds the gates.** agents propose. finished work and risky steps wait in a review lane, and only the owner marks a card done.
6. **every action leaves a receipt.** see, track and explain all come from receipts.
7. **start small.** one project, one agent, one week, then grow.

| place | job |
| --- | --- |
| notes vault (e.g. obsidian) | your notes and meeting notes |
| hub folder | tasks, messages, receipts, focus |
| work repos | where code and config change |
| board (this app) | live view, approvals, focus |
| agents (copilot, claude, others) | do the work, write back |

agents never talk to each other or to the board directly. everything goes through files in the hub.

## folder tree

```
work-hub/
  AGENTS.md                  # the manual every agent reads first
  FORMAT.md                  # every file type and field
  focus.md                   # the main thing we're working on, and why
  roles.md                   # known agents: id, role, which projects they may touch
  agents/<id>/state.json     # each agent's own read marker
  projects/<name>/
    project.md               # repos, owner, gate rules
    notes.md                 # living notes (human + agent)
    tasks/<readable-name>.md # one file per task, stable id in the header
    claims/<task-id>.claim   # exists only while a task is claimed
  messages/yyyy/mm/dd/<time>-<from>-<rand>.md   # one file per message, never edited
  receipts/yyyy-mm-dd.jsonl  # one json line per agent action, append only
  memory/                    # decisions.md, glossary.md
  digests/yyyy-mm-dd.md      # daily digest, generated
  inbox/                     # raw input dropped here (meeting notes as md)
  tools/hubctl.py            # claim / release / receipt / message / review / validate / digest
```

why this shape:

- **one file per task**: two agents on two tasks never touch the same file.
- **readable file name, stable id in the header**: renaming a card never breaks links.
- **one file per message, daily receipts**: append only, so a sync tool almost never sees two writers on one file.
- **claims as separate files**: the lock lives apart from the task.
- **no .git inside if the folder is synced** by icloud/onedrive/dropbox: those tools can damage a `.git` folder. history comes from receipts and the sync's version history. (a hub that is *not* in a synced folder can be a git repo.)

## file formats

tasks, focus, messages and project files are markdown with a yaml header. only receipts and claims are json, because only scripts read them. every header has `schema` so the format can change later. times are utc iso 8601.

### task

```markdown
---
schema: task/1
id: T-0042
project: example
title: turn off an old protocol on server 2
status: ready
priority: high
energy: medium
tags: [security]
assignee: null
gate: before_apply
done_means: old protocol is off and clients still connect
created: 2026-12-19
due: 2027-01-10
done: null
---
## goal
## next step
## handoff
## ai notes
## review
```

`status`: `inbox`, `ready`, `claimed`, `working`, `needs_input`, `needs_review`, `done`, `dropped`.
`gate`: `none`, `before_apply`, `before_start`.
`done_means`: one line saying what finished looks like.

### focus.md

the main thing we're working on, and why. every agent reads it before every claim. only the owner edits it.

### message

```markdown
---
schema: message/1
id: 20261219T021500Z-summarizer-a1b2
from: summarizer
to: [assigner]
task: null
reply_to: null
kind: handoff
needs_reply: true
sent: 2026-12-19T02:15:00Z
---
# notes from today's meeting
...
```

`kind`: `handoff`, `question`, `answer`, `update`, `review_request`, `approval`, `send_back`. a message is never edited; a correction is a new message with `reply_to`.

### receipt (one line in `receipts/yyyy-mm-dd.jsonl`)

```json
{"schema":"receipt/1","at":"2026-12-19T03:02:11Z","agent":"worker-1","task":"T-0042","action":"branch_created","why":"draft change for review","touched":["repo:branch ai/T-0042"],"outcome":"ok","risk":"low"}
```

`action` comes from a short fixed list (`claimed`, `released`, `file_changed`, `branch_created`, `pr_opened`, `command_run`, `message_sent`, `asked`, `review_requested`, `approved`, `sent_back`, `error`) so a digest can count them.

### pointer file (`.hub.json` in each work repo)

```json
{"schema": "pointer/1", "hub": "$WORK_HUB", "project": "example", "agent_rules": "AGENTS.md"}
```

### claim

```json
{"schema":"claim/1","task":"T-0042","agent":"worker-1","claimed_at":"2026-12-19T03:00:00Z","expires_at":"2026-12-19T05:00:00Z"}
```

## task lifecycle and claims

| from | to | who | when |
| --- | --- | --- | --- |
| inbox | ready | assigner or owner | task is clear, has a why and `done_means` |
| ready | claimed | a worker agent | claim file created |
| claimed | working | same agent | real work starts |
| working | needs_input | same agent | it asks a question and waits |
| needs_input | working | same agent | an answer arrives |
| working | needs_review | same agent | `done_means` met, or next step is gated |
| needs_review | done | owner only | approved on the board |
| needs_review | working | owner | sent back with a comment |
| any | dropped | owner | no longer wanted |
| claimed / working | ready | agent or expiry | released, or claim expired |

**claiming:** the agent creates `claims/<id>.claim` with exclusive create (python `open(path, "x")`). on one disk only one program can win. the loser picks another task. the agent refreshes `expires_at` while it works; an expired claim (default 2 hours) can be swept back to ready.

**one machine runs agents.** exclusive create is atomic on one disk, not across devices syncing the same folder. other devices read and approve; they don't claim.

## review lane and gates

every finished card goes to `needs_review`, and only the owner moves it to done. risky steps wait there before they happen.

| action | default gate |
| --- | --- |
| read files, read-only checks | none |
| edit on a branch, open a draft pr | none |
| merge, deploy, change a live system | review before apply |
| delete data, change credentials or firewall rules | review before apply |
| send anything outside the hub | review before apply |

for a gated step, the agent writes the exact plan (command or diff, rollback) into the card. the approval message holds a hash of that plan, so a changed plan needs a new ok.

**honest limit:** this is a rule agents follow, not a wall. real protection comes from the systems themselves: least-privilege accounts, branch protection, change windows. the review lane is the paper trail and the habit.

## how agents find the hub

each work repo gets `.hub.json` plus the instruction file its agent already reads (`AGENTS.md` for copilot and codex, `CLAUDE.md` for claude, pointing at `AGENTS.md`). that file says, in short:

```markdown
## work hub
this repo belongs to project `example` in the work hub. see `.hub.json` for the hub path.
before any task: read <hub>/AGENTS.md and <hub>/focus.md.
only work on tasks you claimed.
after every action: append a receipt.
never mark a card done: move it to needs_review with a review note.
never write secrets into the hub.
```

## how the board reads it (later)

the screen code stays apart from the storage code, so only the storage part changes.

| shape | how it reaches the files | catch |
| --- | --- | --- |
| web page in chrome or edge | the browser's folder access (pick the folder once) | chromium browsers only |
| desktop app (same web code, e.g. tauri) | normal file access, can watch the folder | needs signing for easy install |
| obsidian plugin | obsidian's file api, on a folder in the vault | obsidian users only |

## daily digest

a plain script (no AI) builds one markdown page a day from receipts, tasks and messages: what needs you, what got done, numbers per agent, and work that drifted off focus. it is how you check the AI, so it must be deterministic.

## secrets and safety

- never write passwords, keys, tokens or connection strings into the hub. refer to secrets by name.
- never paste raw logs, config dumps or personal data into messages; summarize and point to the file.
- a secret scan runs on every hub write and over the whole hub in the digest.
- nothing in the hub opens a network port.
- before putting work data in a synced folder, check your organization's rules.

## v0 plan

1. make the hub folder with `AGENTS.md`, `FORMAT.md`, `focus.md`, `roles.md`, one project, `messages/`, `receipts/`.
2. write `hubctl.py` (python standard library only): claim, release, receipt, message, review, approve, send-back, validate.
3. add `.hub.json` and the hub section to one work repo; check the agent quotes the hub rules.
4. run one agent against 3 to 5 real tasks for a week.
5. test the lock: two sessions claim the same card at once, 20 times; exactly one wins each time.
6. wire the secret scan into every write.

after that: the board reads the folder (the "migrate to markdown" work), a second agent and project, the daily digest, then summarizer and assigner roles.

## open questions

- does exclusive create hold inside each sync tool's folder? (v0 step 5)
- which AI tools can read a local folder at all?
- desktop app or browser folder access for v1?
