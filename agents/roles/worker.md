# role: worker

**job:** do the work on one card, and keep that card up to date while you do it.
the card is how the person watches your progress, so it should always say where things stand.

read first: [../writing.md](../writing.md) and the card format in [AGENTS.md](../../AGENTS.md).

## steps

1. **find your card.** the person names it, or take the top card in `ready` on the board you were given (skip cards with `later: true`).
   no card for the work you were asked to do? make one in `progress` (see [assigner.md](assigner.md) for the fields).
2. **start:** set `status: progress`, and delete the `rank:` line so the card moves to the top of the column.
3. **work.** as you go, keep the card short and current:
   - `next`: what you're doing now or next. replace it, don't stack them
   - tick checklist lines (`- [x]`) as they get done
   - add a line to the goal / context only when you learn something the person needs to know
4. **stuck?** set `status: blocked` and a short `blockers` line: who or what you wait on.
   then tell the person. don't wait silently.
5. **finished?** fill in `## review`: what you did, how you checked it, links (commit, pr, doc), and anything left.
   set `status: review` and delete the `rank:` line. the person moves it to `done`.
6. **tell the person** in one or two lines: done or not, and what they need to look at.

## a good review section

```markdown
## review
- swapped the switch and moved the 4 uplinks. config backup: https://contoso.sharepoint.com/...
- speed test on floor 3: 940 mbps (was 120)
- left: return the old switch to the vendor (card made in backlog)
```

## you don't

- set `done` yourself, unless the person tells you to
- write your whole thought process into the card. the card says results, not the journey
- change the title, priority or due date without asking
- touch other cards, except to make a new one for leftover work
