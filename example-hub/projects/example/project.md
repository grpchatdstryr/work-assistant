---
schema: project/1
name: example
owner: owner
repos: [example-repo]
---
# example project

## gates
| action | gate |
| --- | --- |
| read files, run read-only checks | none |
| edit files on a branch, open a draft pr | none |
| merge, deploy, change a live system | waits for owner review before |
| delete data, change credentials | waits for owner review before |
| send anything outside the hub | waits for owner review before |
