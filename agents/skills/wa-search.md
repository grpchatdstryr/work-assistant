---
example: "/wa-search @mike blocked"
group: board
description: find cards on the work assistant board by words, person, tag, column or due date
argument-hint: "words, @person, #tag, column or due"
---
# search: find cards

the person typed what they're looking for after the command.

## steps

1. find the board folder and the board (see the basics below).
2. **start with `INDEX.md`.** one line per card: column, priority, title, due date, people and file.
   many searches end here: a column (`blocked`), a person (`@mike-jones`), `high`, `overdue`.
3. **not enough?** search inside the card files of that board (title, summary, notes, tags).
   `grep -ril "<words>" "<board folder>/boards/<board>/cards"` works well.
4. **answer as a short list,** best match first, at most 10:

   ```
   - [in progress] upgrade the core switch (due dec 30) · mike
   - [backlog] check the floor 3 wifi
   ```
   say how many more there are, if any. nothing found? say so, and what you searched.
5. only open a card's file when the person picks one, or asks for details.

stay on the one board unless the person asks to search all boards.
