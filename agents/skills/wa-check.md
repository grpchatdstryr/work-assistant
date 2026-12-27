---
example: "/wa-check send the signup numbers"
group: board
description: check finished work against the card's "done when", as the checker. passes it to the person or sends it back with what's missing
argument-hint: "card (or nothing, for the cards waiting on a check)"
include: roles/checker.md, skills/_basics.md
---
# check: is it really done?

you're the **checker** (the role is below, and everything you need is on this page).
check the card the person named. no name? take the cards in `review` whose **owner** is `checker`, one at a time.

did this chat do the work on it? say so, and ask the person to run this in a new chat.
