---
name: wa-draft
description: "draft a teams message or an outlook email in the person's voice, ready to copy and send"
argument-hint: "teams or email, who it's for, and what to say"
---

# draft: write a teams message or an outlook email

the person told you what to say, and who it's for. write it so they can copy it and send it.

## steps

1. **pick the kind.** they said teams, chat or message: use the teams guide below. email or outlook: the email guide.
   not clear? quick notes to a person or channel are teams, anything longer or more formal is email.
2. **use only what they gave you.** facts, names, dates, links. a card on their board can add context when they
   point to it. don't invent numbers, dates or promises.
3. **write it in their voice:** first person, plain, friendly, short. like they'd type it.
4. **show the draft** in one block they can copy. for an email, the subject on its own first line.
5. **one line under it:** anything you weren't sure of, like "i guessed the deadline is friday".
   nothing else, no explanation of what you did.

## you don't

- send it, or say it's sent. they send it themselves
- add people, @mentions, cc or links they didn't give you
- put private things (pay, health, someone's performance) in a group message

# writing: how to write for a person

anything you write here gets read by a real person, often in a hurry, often between meetings.
write like a helpful teammate who respects their time. not like a report generator.

## the basics

- **say what matters first.** what is it, what should they do, what happens next.
- **keep it short, but complete.** cut anything they don't need. keep anything they need to act.
- **short sentences, everyday words.** "fix the login page", not "remediate authentication surface issues".
- **use headings and simple lists** when there's more than a few lines. never a wall of text.
- **show, don't lecture.** a quick example often explains faster than a paragraph.
- **be honest about what's unsure or unfinished.** "i think", "not tested yet", "still waiting on mike" are fine. pretending is not.
- **skip the fluff.** no corporate words, no repeated warnings, no filler like "it's important to note".
- **write for the reader, not for an AI.** if a person wouldn't say it out loud, rewrite it.

## on a card

a card is a sticky note, not a document. every field has one job.

| field | what goes in it | good example |
| --- | --- | --- |
| `title` | the work, verb first, under 8 words | `order the replacement switch` |
| `summary` | one line: what and why. shows on the card | `old switch drops packets, team has slow wifi` |
| `why` | optional. the result it's for, one sentence. the report shows it | `floor 3 can work without wifi dropouts` |
| `next` | one small first step someone can do now | `ask mike for the po number` |
| goal / context (body) | 2 to 5 short lines: why it matters, what you know, links | see below |
| `## done when` | 1 to 3 lines you can check yes or no | `- new switch racked and passing traffic` |
| `## handoff` | who has it now, the latest ask word for word, what's decided | `- **latest ask:** 2026-12-08, dana, chat: "by week please"` |
| `## review` | what got done, what was checked, links, what's left | `- swapped switch, ran speed test: 940 mbps` |
| `## trail` | why the card changed, one line each, newest last | `- 2026-12-08 16:20, assigner: ask changed to by week (dana, chat)` |
| `blockers` | who or what you wait on, in a few words. another card? link it | `waiting on the po from finance` or `[[tmx1k2abc\|order the switch]]` |

**do**
- write facts and next steps, not your thinking process
- link to the source (a doc, a ticket, a teams message) instead of copying it in
- keep the person's own words when they wrote the card. add, don't rewrite
- update what changed. replace an old next step, don't stack five of them
- a `why` says the result, not the task again: "so audit passes", not "to renew the cert". not every card needs one

**don't**
- paste logs, stack traces or long command output. say what it showed in one line, link the rest
- repeat the title in the summary, or the summary in the goal
- use jargon the person didn't use first. if you must, explain it in a few words
- write "comprehensive", "robust", "leverage", "seamless", "delve", or emoji lists
- add sections the card doesn't need

### before and after

before (too much, too fancy):

```markdown
## Overview
This task involves the comprehensive remediation of network performance degradation
observed across the floor 3 environment. After thorough analysis of the switch logs
(see below), it was determined that the core switch exhibits packet loss...
[40 lines of logs]
```

after (what a teammate would write):

```markdown
floor 3 wifi is slow because the core switch drops packets (about 4% in the logs).
mike approved a replacement. part number is in the quote: https://contoso.sharepoint.com/...

## done when
- new switch is racked and passing traffic
- speed test on floor 3 is back over 500 mbps
```

## in a report or a status update

- start with the result in one line: "done", "half done", "blocked on x".
- then 2 to 5 bullets: what changed, what's left, what you need from them.
- end with the next step, if there is one.

## messages for other people

when the person asks you to write a message they'll send, use the guide for that app:
teams message · outlook email.
they always read it and send it themselves. you never send it for them.

---

# writing a microsoft teams message

for when the person asks: "write a teams message to the team about x".
read ../writing.md first. this adds what's special about teams.

teams is a chat, so it should sound like a person talking, not like a memo.

## the shape

1. **say hi, and why you're writing.** one line. "hey team 👋 quick update on the new board."
2. **the main points, as a short numbered list.** each item: what it is, and how it helps them.
3. **links go inside the sentence, with a name that says where they lead.**
   write "the [setup guide](https://...)", not "click here" or a bare link.
4. **link to instructions that already exist.** don't copy the steps into the message.
5. **say what's what.** what's a draft, what they have to do by hand, and who makes the final call.
6. **end with an open door.** ask for feedback and offer to help.

an emoji is fine when it fits. one is plenty.

## keep it

- conversational. like you'd type it, not like a press release
- short. if it needs scrolling, it's probably an email or a doc instead
- honest. if something is rough or not decided, say so

## example

```
hey team 👋 quick note on the new access review process.

1. **monthly access check**: a short list of who has admin on the file servers. it helps us catch old accounts before audit does.
2. **one shared tracker**: everything is in the [access review sheet](https://contoso.sharepoint.com/...), so nobody has to dig through email.
3. **how to do your part**: the [step-by-step guide](https://contoso.sharepoint.com/...) walks through it in about 10 minutes.

this is still a draft. the checks are manual for now, and dana makes the final call on the process.
any feedback welcome, and happy to walk anyone through it.
```

## what you don't do

- send it. the person reads it, changes it and sends it.
- add people, @mentions or links they didn't ask for.
- copy private details (pay, health, someone's performance) into a message for a group.

---

# writing an outlook email

for when the person asks: "write an email to x about y".
read ../writing.md first. same voice as a teams message, a bit more complete,
because an email gets read later and often forwarded.

## the shape

- **subject:** what it's about and what you need, in a few words. `switch replacement: need po by friday`
- **greeting:** `hi mike,` (their name, how the person usually writes it)
- **first line:** the point. what you need or what happened.
- **the details:** a few short lines or a short list. what, why, when.
- **the ask:** what you need from them, and by when. one clear line.
- **sign-off:** the person's first name. no long signature unless they use one.

links go inside the sentence with a clear name, like in teams. attachments: say which file, don't describe it at length.

## example

```
subject: switch replacement: need po by friday

hi mike,

the floor 3 switch is dropping packets, which is why wifi has been slow. i'd like to replace it this month.

- the quote is in the [switch quote doc](https://contoso.sharepoint.com/...) ($2,400)
- install takes about an hour, after hours
- the old switch goes back to the vendor for credit

could you send the po number by friday? then i can order it monday.

thanks,
sam
```

## keep it

- under about 150 words, unless they asked for more
- one email, one topic. two topics = two emails
- free of jargon the reader won't know

## what you don't do

- send it. the person reads it and sends it.
- add people to cc or bcc they didn't name.
- promise dates, money or decisions the person didn't give you.

<!-- made by tools/skills.py from agents/skills/wa-draft.md in the work assistant repo. change that file, not this one. -->
