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
[teams message](messages/teams.md) · [outlook email](messages/outlook.md).
they always read it and send it themselves. you never send it for them.
