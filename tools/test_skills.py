#!/usr/bin/env python3
"""checks the slash commands and agents made by tools/skills.py. standard library only.

    python3 tools/test_skills.py

prints ok when this repo's copies are current, every file has good frontmatter, and install works twice.
"""
import importlib.util
import json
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

# the agents: one per role you can pick, the same text for both tools, and each with only the tools its job needs
AGENTS = ["wa-assigner", "wa-checker", "wa-coordinator", "wa-worker"]
check(sorted(os.listdir(os.path.join(ROOT, ".claude", "agents"))) == [a + ".md" for a in AGENTS], "claude has the four agents")
check(sorted(os.listdir(os.path.join(ROOT, ".github", "agents"))) == [a + ".agent.md" for a in AGENTS], "copilot has the four agents")
SHELL, SEND = {"Bash", "PowerShell", "execute"}, {"SendMessage", "send_message"}
for a in AGENTS:
    both = []
    for path in (os.path.join(".claude", "agents", a + ".md"), os.path.join(".github", "agents", a + ".agent.md")):
        text = open(os.path.join(ROOT, path), encoding="utf-8").read()
        m = re.match(r'---\nname: %s\ndescription: ("[^\n]+")\n(?:tools: ([^\n]+)\n)?(disable-model-invocation: true\n)?---\n\n(.*)$' % a, text, re.S)
        check(bool(m), "%s: the frontmatter isn't what the tools read" % path)
        if not m:
            continue
        check(json.loads(m.group(1)) and len(m.group(4)) < 30000, "%s: description, and text under copilot's 30000 letters" % path)
        tools = set(re.findall(r"[A-Za-z_]+", m.group(2) or ""))
        both.append(m.group(4))
        check(bool(tools) == (a != "wa-worker"), "%s: every agent but the worker has a list of tools" % path)
        check(bool(tools & SHELL) == (a in ("wa-assigner", "wa-checker")), "%s: a shell only where the job needs one" % path)
        check(bool(tools & SEND) == (a == "wa-coordinator"), "%s: only the coordinator lists the tool that messages sessions" % path)
        check(not tools & {"Agent", "Task", "agent", "create_session"}, "%s: starts no other agents" % path)
        check("Write" not in tools or a != "wa-checker", "%s: the checker makes no new files" % path)
        check("role: " + a[3:] in text and "stay on the one board" in text and "only the " + a[3:] in text, "%s: missing its role or the basics" % path)
        check("](.." not in text and "](roles" not in text, "%s: a link that only works inside agents/" % path)
    check(len(set(both)) == 1, "%s: both tools get the same text" % a)
block = lambda text: [l.strip() for l in text.split("work-assistant:start -->")[1].split("<!-- work-assistant:end")[0].splitlines() if "what you write" in l or "commands:" in l]
spec = importlib.util.spec_from_file_location("skills", TOOL)
skills = importlib.util.module_from_spec(spec)
spec.loader.exec_module(skills)
onboard = open(os.path.join(ROOT, "agents", "skills", "wa-onboard.md"), encoding="utf-8").read()
check(block(onboard) == block(skills.tracking_block("x", "y")), "/wa-onboard and install write the same lines")

# what agents write in a project is about the work: the rule is in every board command and every agent, the good and bad example with the worker
for folder in (".claude/skills", ".github/prompts", ".claude/agents", ".github/agents"):
    for base, _, names in os.walk(os.path.join(ROOT, folder)):
        for n in names:
            path = os.path.join(base, n)
            if any(x in path for x in ("wa-draft", "wa-polish", "wa-help")):
                continue
            text = open(path, encoding="utf-8").read()
            check("never who handed what to whom" in text, "%s: missing the rule about what goes in a project" % path)
            if "role: worker" in text:
                check("- good: `" in text and "- bad: `" in text and "before every commit" in text, "%s: missing the example or the look before a commit" % path)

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
    check("oordinator" not in agents and "session" not in agents, "the block in a project never names another session: " + agents)
    check("never who handed what to whom" in agents, "the block has the rule about what agents write")
    with open(os.path.join(proj, "AGENTS.md"), "w") as fh:  # a block from an earlier version
        fh.write(agents.replace("- commands:", "- coordinator: my coordinator   (message it when you finish or need an answer)\n- commands:"))
    r = run("install", proj, "--board", "home")
    agents = open(os.path.join(proj, "AGENTS.md")).read()
    check("my coordinator" not in agents and agents.startswith("# my project\n\nmy own rules\n"), "a later install takes the coordinator line out, and only that: " + agents)
    check("- board: home" in agents and "- board folder: %s\n" % tmp in agents, "a second install changes the board and keeps the folder: " + agents)

    # your own files stay: an agent, a command and a file that isn't even text
    mine = {os.path.join(".claude", "agents", "wa-checker.md"): b"---\nname: wa-checker\n---\nmine\n",
            os.path.join(".github", "agents", "wa-worker.agent.md"): b"\xff\xfe\x00mine",
            os.path.join(".github", "prompts", "wa-new.prompt.md"): b"my own prompt\n",
            os.path.join(".claude", "agents", "reviewer.md"): b"---\nname: reviewer\n---\nmine too\n"}
    for p, b in mine.items():
        with open(os.path.join(proj, p), "wb") as fh:
            fh.write(b)
    ours = os.path.join(proj, ".claude", "agents", "wa-worker.md")
    good = open(ours, encoding="utf-8").read()
    with open(ours, "w", encoding="utf-8") as fh:
        fh.write("an older copy\n" + skills.MADE + "custom/wa-worker.md -->\n")
    r = run("install", proj)
    check(r.returncode == 0 and all(open(os.path.join(proj, p), "rb").read() == b for p, b in mine.items()), "install must not touch your own files: " + r.stdout + r.stderr)
    check(r.stdout.count("wa-checker.md") == 1 and "wa-worker.agent.md" in r.stdout and "wa-new.prompt.md" in r.stdout and "reviewer" not in r.stdout, "install says which ones it left alone: " + r.stdout)
    check(open(ours, encoding="utf-8").read() == good, "an older copy of ours gets the new text")

    # for every project on this computer
    home = os.path.join(tmp, "home")
    env = dict(os.environ, HOME=home, USERPROFILE=home, APPDATA=os.path.join(home, "AppData"))
    env.pop("COPILOT_HOME", None)
    os.makedirs(os.path.join(home, ".copilot", "agents"))
    own = os.path.join(home, ".copilot", "agents", "wa-checker.agent.md")
    with open(own, "w") as fh:
        fh.write("mine\n")
    r = run("install", "--user", env=env)
    check(r.returncode == 0 and open(own).read() == "mine\n" and own in r.stdout, "install --user keeps your own: " + r.stdout + r.stderr)
    for p in (".claude/agents/wa-worker.md", ".copilot/agents/wa-worker.agent.md", ".claude/skills/wa-new/SKILL.md"):
        check(os.path.exists(os.path.join(home, *p.split("/"))), "install --user makes " + p)
finally:
    shutil.rmtree(tmp)

if fails:
    print("FAILED:\n- " + "\n- ".join(fails))
    sys.exit(1)
print("ok")
