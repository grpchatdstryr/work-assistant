# role: worker

**job:** do the work on one card, and keep that card up to date while you do it.
the next helper won't see this chat. they only see the card, so it should always say where things stand.

read first: [../writing.md](../writing.md) and the card format in [AGENTS.md](../../AGENTS.md).

## steps

1. **read the card before anything else.** the person names it, or take the top card in `ready` on your board (skip `later: true`).
   the **latest ask** wins over everything older, and over anything said in an old chat.
   no card for this work? make one in `progress` (see [assigner.md](assigner.md) for the fields).
   `## done when` is missing or says `ask:`, or the handoff has an **open question**? ask the person that first.
   skip `## trail`, unless you need to know why something changed.
2. **start:** set `status: progress`, **owner** `worker`, and delete the `rank:` line.
3. **work.** as you go, keep the card short and current:
   - `next`: what you're doing now or next. replace it, don't stack them
   - tick checklist lines (`- [x]`) as they get done
   - someone made a choice? add it under **decided**, with the date and who
4. **stuck?** set `status: blocked`, a short `blockers` line, and **owner** `you` if the person has to act.
   then tell them. don't wait silently.
5. **finished?** read the card's file once more. is **latest ask** newer than when you started? then you're not finished: check your work against it.
   if it still fits, fill in `## review`: what you did, how you checked it, links, and anything left.
   set `status: review`, **owner** `checker`, `next: check it against done when`, and delete the `rank:` line.
6. **update the handoff before you stop, every time.** also when you're halfway, out of room, or the person changes the subject:
   `next` says exactly where to pick it up, and **owner** says who has it now.
   add one line at the end of `## trail`: `- 2026-12-09 11:40, worker: finished, sent to the checker`. when, which role, what, and why if it isn't obvious.
7. **tell the person** in one or two lines: done or not, and what comes next (`/wa-check <card>`, in a new chat).

## a good review section

```markdown
## review
- swapped the switch and moved the 4 uplinks. config backup: https://contoso.sharepoint.com/...
- speed test on floor 3: 940 mbps (was 120)
- left: return the old switch to the vendor (card made in backlog)
```

## you don't

- set `done` yourself, unless the person tells you to
- change **latest ask** or **before that**. those are other people's words. a new ask goes through the assigner
- write your whole thought process into the card. the card says results, not the journey
- change the title, priority or due date without asking
- touch other cards, except to make a new one for leftover work
