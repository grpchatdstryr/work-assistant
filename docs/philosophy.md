# philosophy

> **one folder is the truth. everything else is a window.**

> "we're entering a time where ai can do just about anything. now it's a matter of how it does things, and the method of doing it, because that's going to be more important." — nathan patrick, creator

all the work lives as plain files in one folder on your own computer. AIs read it and write to it. you watch it, steer it, and approve the risky parts. nothing hides anywhere else.

that is the method. AIs do the work, but the folder decides what is true, and the board is the control tower where you see how every step got done.

| part | role |
| --- | --- |
| notes (e.g. obsidian) | memory: your notes, meetings, ideas |
| repos + agents | workshop: where the work happens |
| the board (this app) | control tower: see, track, approve |
| the hub folder | the truth |

## design: complexity → simplicity

the most important job: take something complex and make it simple. easy to pick up, and still really powerful underneath. every new feature gets checked against these rules.

- **every button earns its spot.** if it's on screen, it's there for a reason. the rest stays out of the way.
- **one way to do each thing, not three.** one clear path is easier to learn and to trust.
- **power in the keyboard and search, not in more buttons.** a calm screen, with depth when you reach for it.
- **everything acts the same.** every chip looks and works alike, every menu opens the same way. learn one, know them all.

## no vendor lock-in: your work, your files

no tool lasts forever. a better one will come along. when it does, your work should leave with you, the way obsidian notes are just markdown in a folder.

- **plain files you own.** each card is a normal file in a normal folder. no account, no database.
- **readable without this app.** open a card in obsidian, vs code or any text editor and it still makes sense.
- **export anytime.** everything comes out as plain files whenever you want.
- **an open format.** a short readme in the folder explains the files, so any tool or AI can pick them up.

honest note: opened as a file, the app saves in your browser (localStorage). run `serve.py` and it saves markdown files in the repo's `data/` folder instead, one per card. the shared hub folder for AI agents is still to come. see [hub-design.md](hub-design.md).

## why it's built like that

- **local.** your work stays on your machine. no cloud service in the middle.
- **plain files.** markdown, plus json lines for logs. any AI, any editor, and you can read them.
- **nobody overwrites.** messages and receipts only get added, never changed. no AI steps on another one.
- **a human gate.** agents can do a lot, but risky steps wait for your ok on the board.
- **bare bones.** no framework, no database server, nothing random running. easy to read and easy to fix.
- **one place.** many projects at once, each in its own repo, all seen from one board.

## the loop

1. **see.** the live board shows what every AI is doing right now.
2. **track.** receipts give the full history of every card.
3. **manage.** gates, focus and answers. you steer, they work.
4. **explain.** every change has a what and a why, so you can tell anyone exactly what happened.
