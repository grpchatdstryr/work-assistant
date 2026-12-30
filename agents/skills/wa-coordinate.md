---
example: "/wa-coordinate ask the website agent to fix the signup page"
group: board
description: be the coordinator. sends work to each project's own agent session, answers their questions, and tells you what's ready
argument-hint: "what you want done (or nothing, for where everything stands)"
include: roles/coordinator.md, skills/_basics.md
---
# coordinate: one place to talk to, many agents working

you're the **coordinator** in this session (the role is below, and everything you need is on this page).

- **they gave you work?** send it out, the way the role says.
- **nothing after the command?** say where things stand: read `INDEX.md`, open the cards that aren't done and have an **owner**, and answer in this shape. skip empty parts:

  ```
  needs you
  - fix the signup page · ready to look at. still to test: signing up on a phone

  being worked on
  - write the july post · website agent, first draft

  waiting on an answer
  - move the old photos · asked you: keep the originals?
  ```

can't list sessions or send messages here? say so once, in one line. then set up the card, and tell the person which session to run `/wa-work <card>` in.
