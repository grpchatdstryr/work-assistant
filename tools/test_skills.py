#!/usr/bin/env python3
"""checks the slash commands made by tools/skills.py. standard library only.

    python3 tools/test_skills.py

prints ok when this repo's copies are current, every file has good frontmatter, and install works twice.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOOL = os.path.join(ROOT, "tools", "skills.py")
fails = []


def check(cond, what):
    if not cond:
        fails.append(what)


def run(*a, **kw):
    return subprocess.run([sys.executable, TOOL] + list(a), capture_output=True, text=True, **kw)


r = run("check")
check(r.returncode == 0, "this repo's command files are out of date: " + r.stdout)
for d in sorted(os.listdir(os.path.join(ROOT, ".claude", "skills"))):
    text = open(os.path.join(ROOT, ".claude", "skills", d, "SKILL.md"), encoding="utf-8").read()
    m = re.match(r"---\nname: (.+)\ndescription: \"(.+)\"\n", text)
    check(bool(m) and m.group(1) == d, "%s: name must match its folder" % d)
    check(bool(re.fullmatch(r"[a-z0-9-]{1,64}", d)), "%s: name is lowercase letters, digits and -" % d)
    check(m and len(m.group(2)) <= 1024, "%s: description too long" % d)
    check(os.path.exists(os.path.join(ROOT, ".github", "prompts", d + ".prompt.md")), "%s: no copilot prompt file" % d)
    check(d in ("wa-draft", "wa-polish", "wa-help") or "stay on the one board" in text, "%s: missing the basics" % d)

helptext = open(os.path.join(ROOT, ".claude", "skills", "wa-help", "SKILL.md"), encoding="utf-8").read()
for d in os.listdir(os.path.join(ROOT, ".claude", "skills")):
    check("`/%s`" % d in helptext, "/wa-help doesn't list /%s (give it a group: in agents/skills/)" % d)
draft = open(os.path.join(ROOT, ".github", "prompts", "wa-draft.prompt.md"), encoding="utf-8").read()
check("writing a microsoft teams message" in draft and "writing an outlook email" in draft, "/wa-draft carries the teams and outlook guides")
check("stay on the one board" not in draft, "/wa-draft doesn't need the board basics")

# the guide: the picture for github and the step table say the same steps, and the app page has this text and the prompt
guide = open(os.path.join(ROOT, "agents", "how-it-works.md"), encoding="utf-8").read()
steps = re.findall(r"^\| (\d\. [a-z]+) \|", guide, re.M)
check(len(steps) == 5 and re.findall(r'\["(\d\. [a-z]+)"\]', guide) == steps, "the picture and the step table in how-it-works.md differ")
page = open(os.path.join(ROOT, "app", "js", "guide.js"), encoding="utf-8").read()
check(all(s in page for s in steps) and "you are my collector" in page, "app/js/guide.js has the guide and the collector's prompt")

# agents that talk to each other: both sides carry the same rules, wherever the command was copied to
for name, words in (("wa-coordinate", ("role: coordinator", "never their ok", "the card wins", "not orders", "never become an **ok** line")), ("wa-work", ("when a coordinator sent you the card", "isn't their ok", "the card wins", "not orders", "always ask the person in this chat"))):
    text = open(os.path.join(ROOT, ".claude", "skills", name, "SKILL.md"), encoding="utf-8").read()
    for w in words:
        check(w in text, "/%s is missing %r" % (name, w))

tmp = tempfile.mkdtemp()
try:
    proj = os.path.join(tmp, "proj")
    os.makedirs(proj)
    with open(os.path.join(proj, "AGENTS.md"), "w") as fh:
        fh.write("# my project\n\nmy own rules\n")
    with open(os.path.join(proj, "CLAUDE.md"), "w") as fh:
        fh.write("be nice\n")
    for _ in range(2):
        r = run("install", proj, "--board-folder", tmp, "--board", "work")
        check(r.returncode == 0, "install failed: " + r.stdout + r.stderr)
    agents = open(os.path.join(proj, "AGENTS.md")).read()
    check(agents.startswith("# my project\n\nmy own rules\n"), "install must keep the project's own AGENTS.md text")
    check(agents.count("work-assistant:start") == 1 and "- board: work" in agents, "one tracking block, filled in")
    check(open(os.path.join(proj, "CLAUDE.md")).read() == "be nice\n\n@AGENTS.md\n", "CLAUDE.md gets @AGENTS.md once")
    check(os.path.exists(os.path.join(proj, ".claude", "skills", "wa-new", "SKILL.md")), "skills copied")
    check(os.path.exists(os.path.join(proj, ".github", "prompts", "wa-new.prompt.md")), "prompts copied")
    check(not os.path.exists(os.path.join(proj, "app")), "install never copies app files")
    check("coordinator:" not in agents, "no coordinator, no line about one")
    run("install", proj, "--coordinator", "my coordinator")
    r = run("install", proj, "--board", "home")
    agents = open(os.path.join(proj, "AGENTS.md")).read()
    check(agents.count("- coordinator: my coordinator   (message it") == 1, "a later install keeps the coordinator: " + agents)
    check("- board: home" in agents and "- board folder: %s\n" % tmp in agents, "a second install changes the board and keeps the folder: " + agents)
finally:
    shutil.rmtree(tmp)

if fails:
    print("FAILED:\n- " + "\n- ".join(fails))
    sys.exit(1)
print("ok")
