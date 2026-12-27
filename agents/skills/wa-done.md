---
example: "/wa-done switch card"
group: board
description: finish a work assistant card. writes the review notes and moves it to review, for the person to check
argument-hint: "card, and what got done"
---
# done: hand a card back for review

you (or the person) finished the work on a card. it goes to `review`, not `done`:
the person checks it and moves it to `done` themselves.

## steps

1. find the card (`INDEX.md`, then the file). ask if more than one matches.
2. **fill in `## review`** with 2 to 5 short lines:
   - what got done
   - how it was checked (a test, a screenshot, someone said it works)
   - links: commit, pull request, doc, message
   - anything left, and where it went (a new card in backlog, if there's real work left)
3. tick the `## done when` lines that are met. say which ones aren't.
   no `why` line yet, and the work clearly shows what it was for? suggest one sentence to the person
   ("why: floor 3 can work without dropouts") and add it if they say yes. don't make one up.
4. set `status: review`, delete the `rank:` line, clear `next` and `blockers`.
   the card has a `## handoff`? set **owner** to `checker` (or `you`, if nobody checks this one), and add a line at the end of `## trail`.
5. **reply in one or two lines:** done or not quite, and what the person should look at.

## a good review

```markdown
## review
- swapped the switch and moved the 4 uplinks. config backup: https://contoso.sharepoint.com/...
- speed test on floor 3: 940 mbps (was 120)
- left: return the old switch to the vendor (new card in backlog)
```

the person said "mark it done" or "move it to done"? then you may set `status: done`.
