---
example: "/wa-update switch card: ordered it, next is install"
group: board
description: update a work assistant card, move it to another column, or add notes, blockers or a next step
argument-hint: "card, then what changed"
---
# update: change a card

the person named a card and said what changed. like "switch card: ordered it, waiting on delivery".

## steps

1. find the card: the board's `INDEX.md` first, then the file. more than one match? ask which.
2. **change only what they said:**
   - **move it:** set `status`, and delete the `rank:` line so it lands at the top of the new column
   - **next step:** replace `next` with the new one. don't stack old ones
   - **blocked:** `status: blocked` and a one-line `blockers:` (who or what you wait on).
     waiting on another card? link it: `"[[card id|card name]]"`
   - **later / not now:** `later: true`. **back on:** delete that line
   - **unblocked:** clear `blockers`, and move it back where it was going
   - **notes:** add a short line to the goal / context, or to `## review` for results. keep their words
   - **checklist:** tick lines with `- [x]`
   - **priority, due, people, tags:** only when they asked
3. set `updated` to now, if the card has that field.
4. **reply in one line:** what changed on which card.

## don't

- set `done`. finished work goes to `review` (see `/wa-done`). only the person moves cards to done
- rewrite the person's text, or touch other cards
