---
example: "/wa-new renew the ssl cert before jan, high"
group: board
description: make a new card on the work assistant board from a short description
argument-hint: "what needs doing"
---
# new: make a card

the person typed what needs doing after the command. turn it into one clear card on their board.

## steps

1. find the board folder and the board (see the basics below). read `INDEX.md`.
2. **check for a twin.** if a card already covers this, say so and offer to update it instead.
3. **write the card** as a new file in `<board folder>/boards/<board>/cards/`.
   name it after the title, lowercase, words joined by `-`, like `order-the-replacement-switch.md`.
   - `title`: verb first, under 8 words
   - `status`: `backlog`, unless they said it's ready, started or blocked
   - `summary`: one line, what and why
   - `next`: one small first step
   - `created`: now, with the time zone offset
   - `why`: one sentence on the result it's for, only when the person said it ("so audit passes")
   - add `priority`, `due`, `people` or `tags` only when the person said so. a time for `due` too: only when they named one.
     people must be ids from that board's `people/` folder
   - body: a short goal / context, and `## done when` if you can tell what done looks like
   - an AI will work on it, or someone asked for it? add `## handoff` with **owner** and **latest ask** (their exact words, with when, who and where)
   - no `rank`: the new card shows at the top of its column
4. **reply in one line:** the title, the column, and the file.

## example

"/wa-new renew the ssl cert before jan, high" →

```markdown
---
title: renew the ssl certificate
status: backlog
priority: high
due: 2026-12-31
summary: it runs out in january
next: find out which site it's for and when it runs out
created: 2026-12-22T09:05:00-05:00
---
```
