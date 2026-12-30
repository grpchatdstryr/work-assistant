---
name: wa-help
description: "list the work assistant slash commands, with one line and an example each"
---

# help: the work assistant commands

show the person this list, as it is. then ask which one they want, or answer their question about one.
if they typed a command name after `/wa-help`, explain just that one in two or three lines.

**start here**

| command | what it does | example |
| --- | --- | --- |
| `/wa-help` | list the work assistant slash commands, with one line and an example each | `/wa-help` |
| `/wa-onboard` | set up work assistant in this project, so you track your work on the person's board | `/wa-onboard` |

**your board**

| command | what it does | example |
| --- | --- | --- |
| `/wa-check` | check finished work against the card's "done when", as the checker. passes it to the person or sends it back with what's missing | `/wa-check send the signup numbers` |
| `/wa-coordinate` | be the coordinator. sends work to each project's own agent session, answers their questions, and tells you what's ready | `/wa-coordinate ask the website agent to fix the signup page` |
| `/wa-done` | finish a work assistant card. writes the review notes and moves it to review, for the person to check | `/wa-done switch card` |
| `/wa-inbox` | sort a collected note, a pasted message or the board's inbox into cards, as the assigner. finds what's yours, what changed, and what's unclear | `/wa-inbox <paste what your collector found>` |
| `/wa-new` | make a new card on the work assistant board from a short description | `/wa-new renew the ssl cert before jan, high` |
| `/wa-search` | find cards on the work assistant board by words, person, tag, column or due date | `/wa-search @mike blocked` |
| `/wa-today` | show what's on the person's plate today on the work assistant board | `/wa-today` |
| `/wa-update` | update a work assistant card, move it to another column, or add notes, blockers or a next step | `/wa-update switch card: ordered it, next is install` |
| `/wa-work` | do the work on one card, as the worker. reads the card first and updates its handoff before stopping | `/wa-work send the signup numbers` |

**writing, every day**

| command | what it does | example |
| --- | --- | --- |
| `/wa-draft` | draft a teams message or an outlook email in the person's voice, ready to copy and send | `/wa-draft email to mike: need the po by friday` |
| `/wa-polish` | fix grammar and tighten the person's text, keeping their meaning and voice | `/wa-polish shorter: <your text>` |

for a whole chat in one role, pick an agent instead: `wa-coordinator`, `wa-assigner`, `wa-worker` or `wa-checker`.

all of them work in claude code and github copilot. the board ones stay on the one board this project uses.

<!-- made by tools/skills.py from agents/skills/wa-help.md in the work assistant repo. change that file, not this one. -->
