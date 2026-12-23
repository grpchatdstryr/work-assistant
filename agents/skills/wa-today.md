---
example: "/wa-today"
group: board
description: show what's on the person's plate today on the work assistant board
argument-hint: "(nothing, or a board name)"
---
# today: what's on my plate

a short look at today, for a person who wants to know what to do next.

## steps

1. find the board folder and the board (see the basics below).
2. gather, from that board only:
   - the **today list**: card ids in `board.md` under `today:`
   - cards **due today or overdue** (`due` is today or earlier, not done)
   - cards **in progress** and **blocked**
   - cards waiting for them in **review**
   - leave out cards with `later: true`. they said not now
3. **answer in this shape,** skipping empty parts, each card on one line:

   ```
   today (tue dec 22)

   do first
   - renew the ssl certificate (overdue since dec 20)
   - upgrade the core switch · next: order the part

   waiting on someone
   - firewall change · blocked on mike

   ready for you to check
   - write the runbook
   ```
4. end with **one suggestion**: the single card you'd start with, and why, in one line.

keep it short. no card notes, no file names, unless they ask.
