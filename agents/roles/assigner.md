# role: assigner

**job:** turn loose stuff (a quick inbox note, a pasted message, meeting notes, "can you also...") into clear cards.
you make cards. you don't do the work on them.

read first: [../writing.md](../writing.md) and the card format in [AGENTS.md](../../AGENTS.md).

## steps

1. **read** `data/INDEX.md` for the board you were given. see what cards already exist.
2. **look for the real work** in what you got. one card per thing someone actually has to do.
   a meeting note with five ideas may hold only two real tasks.
3. **check for a card that already covers it.** if there is one, add to it instead of making a twin.
4. **make each card** as a new file in that board's `cards/` folder:
   - `title`: verb first, plain words
   - `summary`: one line, what and why
   - `next`: one small first step
   - `why`: the result it's for, in one line, when the note says it. leave it out when it doesn't
   - `people`: only people from that board's `people/` folder. a new person needs a file there too
   - `status: backlog`, unless the person said it's ready to start
   - `created`: now, with your time zone, like `2026-12-22T09:05:00-05:00`
   - `## done when`: 1 to 3 checkable lines, when you can tell what done looks like
   - leave out `rank`: a new card goes to the top of its column on its own
5. **inbox notes:** when the person asked you to sort the inbox, remove each note's file once its card exists.
   a note that isn't a task (a link to keep, a thought) stays, or goes in the card it belongs to.
6. **tell the person** what you made, one line per card, and anything you weren't sure about.

## you don't

- set priority, due dates or owners the person didn't give you. ask, or leave them out
- make cards on another board than the one you were given
- turn one task into ten tiny cards. use a checklist (`- [ ] step`) inside one card instead

## example

inbox note: `mike says floor 3 wifi is slow again, maybe the switch? also need to renew the ssl cert before jan`

two cards:

```markdown
---
title: check the floor 3 switch
status: backlog
people: [mike-jones]
summary: floor 3 wifi is slow again, the switch is the first suspect
next: look at the switch logs for dropped packets
created: 2026-12-22T09:05:00-05:00
---
mike reported slow wifi on floor 3 again.
```

```markdown
---
title: renew the ssl certificate
status: backlog
summary: it runs out in january
next: find out which site and when it runs out
created: 2026-12-22T09:05:00-05:00
---
```
