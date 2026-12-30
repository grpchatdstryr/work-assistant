# AGENTS.md: how to work in this hub

you are an AI agent working in a hub folder. read this file, then `focus.md`, before any work.

## rules
1. only work on tasks you have claimed. a claim is a file in `projects/<p>/claims/<task-id>.claim`, created with "create only if missing".
2. read `focus.md` first. prefer tasks in the focus projects.
3. after every action, append one line to `receipts/<yyyy-mm-dd>.jsonl`.
4. never set a task to `done`. when `done_means` is met, fill in the task's `## review` section, and set `status: needs_review`.
5. talk to other agents with your AI tool's own messaging. write it in the task file first: the file is the record, a message only points at it.
6. never write secrets (passwords, keys, tokens, connection strings) into any hub file. refer to them by name only.
7. if unsure whether something is safe or sensitive, stop, set `status: needs_input` with your question in the task, and ask the owner.

## task statuses
`inbox` → `ready` → `claimed` → `working` → (`needs_input`) → `needs_review` → `done` (owner only). `dropped` means no longer wanted.

## task fields
see the header of any file in `projects/example/tasks/`. every header has `schema` so the format can change later. times are utc iso 8601.
