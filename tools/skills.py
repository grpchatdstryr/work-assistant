#!/usr/bin/env python3
"""the slash commands and the agents that let an AI work with your board, for claude code and github copilot.

the commands: one source, agents/skills/*.md. this script turns each one into the two files the tools read:
  .claude/skills/<name>/SKILL.md        claude code: /wa-new, /wa-search, ...
  .github/prompts/<name>.prompt.md      github copilot in vs code: the same /wa-new, /wa-search, ...
the agents: agents/custom/*.md says what each one may use, and agents/roles/ is the role itself. they become:
  .claude/agents/<name>.md              claude code: claude --agent wa-checker
  .github/agents/<name>.agent.md        github copilot: pick wa-checker in the agent list
                                        (it reads both folders. same file name = one agent, and .github wins)
it also puts agents/how-it-works.md into app/js/guide.js, so the app's "how agents work" page is always the same text.

    python3 tools/skills.py build                 rebuild this repo's copies (after you change agents/skills/)
    python3 tools/skills.py check                 fails if this repo's copies are out of date
    python3 tools/skills.py install <project>     add commands and agents to another project, plus the AGENTS.md
                [--board-folder <path>] [--board <name>]   block that says where your board is
    python3 tools/skills.py install --user        add commands and agents for every project on this computer

install only replaces files this script made before. a file of your own with the same name stays, and it says so.

python standard library only.
"""
import json
import os
import platform
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "agents", "skills")
CUSTOM = os.path.join(ROOT, "agents", "custom")
MADE = "<!-- made by tools/skills.py from agents/"  # the line at the end of every file made here. install only replaces files that have it
GITHUB = "https://github.com/grpchatdstryr/work-assistant/blob/main/agents/"
START, END = "<!-- work-assistant:start -->", "<!-- work-assistant:end -->"


def sources(folder=SRC):
    """name -> (frontmatter dict, body). _basics.md is added to every command."""
    out = {}
    where = "agents/" + os.path.basename(folder)
    for f in sorted(os.listdir(folder)):
        if not f.endswith(".md") or f.startswith("_"):
            continue
        text = open(os.path.join(folder, f), encoding="utf-8").read()
        m = re.match(r"---\n(.*?)\n---\n(.*)$", text, re.S)
        if not m:
            raise SystemExit("%s/%s needs a --- frontmatter block on top" % (where, f))
        meta = {}
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":")
            v = v.strip()
            meta[k.strip()] = json.loads(v) if v.startswith('"') else v
        if not meta.get("description"):
            raise SystemExit("%s/%s needs a description" % (where, f))
        out[f[:-3]] = (meta, m.group(2).strip())
    return out


def extras(meta):
    """what goes under the command's own text: the board basics, unless include: names other agents/ files (or none)"""
    inc = meta.get("include", "skills/_basics.md")
    if inc == "none":
        return ""
    parts = []
    for rel in [x.strip() for x in inc.split(",") if x.strip()]:
        text = open(os.path.join(ROOT, "agents", rel), encoding="utf-8").read().strip()
        # links between agents/ files don't work inside a copied command: keep the words, drop the target
        text = re.sub(r"\[([^\]]+)\]\((?!https?:)[^)]*\)", r"\1", text)
        parts.append(text)
    return "\n\n---\n\n".join(parts)


GROUPS = [("setup", "start here"), ("board", "your board"), ("writing", "writing, every day")]


def help_table(srcs):
    L = []
    for g, title in GROUPS:
        rows = [(n, m) for n, (m, _) in srcs.items() if m.get("group") == g]
        if not rows:
            continue
        L += ["**%s**" % title, "", "| command | what it does | example |", "| --- | --- | --- |"]
        L += ["| `/%s` | %s | `%s` |" % (n, m["description"], m.get("example", "/" + n)) for n, m in rows]
        L.append("")
    return "\n".join(L).strip()


def files_for(name, meta, body, basics):
    """the two files for one command: {relative path: text}"""
    foot = MADE + "skills/%s.md in the work assistant repo. change that file, not this one. -->" % name
    text = "\n\n".join(x for x in (body, basics, foot) if x) + "\n"
    q = json.dumps
    hint = ("argument-hint: %s\n" % q(meta["argument-hint"])) if meta.get("argument-hint") else ""
    return {
        ".claude/skills/%s/SKILL.md" % name:
            "---\nname: %s\ndescription: %s\n%s---\n\n%s" % (name, q(meta["description"]), hint, text),
        ".github/prompts/%s.prompt.md" % name:
            "---\ndescription: %s\n%sagent: agent\n---\n\n%s" % (q(meta["description"]), hint, text),
    }


def agent_files(name, meta, body, role):
    """the two files for one agent: {relative path: text}. no tools line in a file = every tool.
    a tools line is a real limit in both tools: what isn't on it isn't there. the text below it is only an instruction."""
    foot = MADE + "custom/%s.md and agents/roles/ in the work assistant repo. change those files, not this one. -->" % name
    text = "\n\n".join(x for x in (body, role, foot) if x) + "\n"
    head = "---\nname: %s\ndescription: %s\n" % (name, json.dumps(meta["description"]))
    claude, copilot = meta.get("claude-tools"), meta.get("copilot-tools")
    return {
        ".claude/agents/%s.md" % name:
            head + ("tools: %s\n" % claude if claude else "") + "---\n\n" + text,
        ".github/agents/%s.agent.md" % name:
            head + ("tools: %s\n" % json.dumps([x.strip() for x in copilot.split(",")]) if copilot else "")
            + ("disable-model-invocation: true\n" if meta.get("start") == "person" else "") + "---\n\n" + text,
    }


def all_files():
    srcs = sources()
    out = {}
    for name, (meta, body) in sources(CUSTOM).items():
        out.update(agent_files(name, meta, body, extras(meta)))
    for name, (meta, body) in srcs.items():
        body = body.replace("{{commands}}", help_table(srcs))
        out.update(files_for(name, meta, body, extras(meta)))
    return out


def guide_file():
    """the app's "how agents work" page: the text of agents/how-it-works.md, plus the collector's prompt to copy.
    the page can't read agents/ (only app/ is served and shipped), so the text goes in as a js file."""
    read = lambda rel: open(os.path.join(ROOT, "agents", rel), encoding="utf-8").read()
    # links to files next to the guide only work on github: point them there
    guide = re.sub(r"\]\((?!https?:)([^)]+)\)", r"](%s\1)" % GITHUB, read("how-it-works.md")).strip()
    prompt = re.search(r"```text\n(.*?)\n```", read("roles/collector.md"), re.S).group(1)
    js = ("/* made by tools/skills.py from agents/how-it-works.md and agents/roles/collector.md. change those files, not this one. */\n"
          "const GUIDE=%s;\n" % json.dumps({"text": guide, "collector": prompt}, ensure_ascii=False, indent=1))
    return {"app/js/guide.js": js}


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else None
    if old == text:
        return False
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text)
    return True


def put(path, text, kept):
    """write() for somebody's own folders: a file that wasn't made by this script stays as it is, and lands on the kept list"""
    if os.path.lexists(path):
        try:
            ours = MADE in open(path, encoding="utf-8").read()
        except (OSError, UnicodeDecodeError):
            ours = False
        if not ours:
            kept.append(path)
            return False
    return write(path, text)


def say_kept(kept):
    if kept:
        print("left alone, because you have your own file with that name:\n- " + "\n- ".join(kept))


def tracking_block(board_folder, board):
    return "\n".join([
        START,
        "## task tracking (work assistant)",
        "",
        "my tasks for this project live on my work assistant board, not in this repo.",
        "",
        "- board folder: %s" % (board_folder or "<path, run /wa-onboard to fill this in>"),
        "- board: %s   (only use this board)" % (board or "<board name>"),
        "- read `<board folder>/INDEX.md` first. track your work on the card for it, or make one.",
        "- read the card before you start. update its `## handoff` and `next` before you stop. one chat per card.",
        "- finished work goes to `review`. i move it to `done`.",
        "- what you write in this project (files, comments, commits, branches, pull requests) is about the work itself. never who handed what to whom, or which agent did it. that goes on the card.",
        "- commands: /wa-help lists them all (/wa-inbox, /wa-work, /wa-check, /wa-coordinate, /wa-new, /wa-search, /wa-update, /wa-done, /wa-today, /wa-draft, /wa-polish)",
        END,
    ]) + "\n"


def add_block(path, block):
    """put the block in a markdown file, or replace the one already there. returns what happened."""
    old = open(path, encoding="utf-8").read() if os.path.exists(path) else ""
    if START in old and END in old:
        new = old[:old.index(START)] + block.rstrip("\n") + old[old.index(END) + len(END):]
        what = "updated"
    else:
        new = (old.rstrip("\n") + "\n\n" if old.strip() else "") + block
        what = "added to" if old else "made"
    if new == old:
        return "already up to date:"
    write(path, new)
    return what


def user_dirs():
    """where claude code and copilot look for commands and agents that work in every project: {our folder: their folder}"""
    home = os.path.expanduser("~")
    s = platform.system()
    if s == "Darwin":
        code = os.path.join(home, "Library", "Application Support", "Code", "User", "prompts")
    elif s == "Windows":
        code = os.path.join(os.environ.get("APPDATA", os.path.join(home, "AppData", "Roaming")), "Code", "User", "prompts")
    else:
        code = os.path.join(home, ".config", "Code", "User", "prompts")
    return {
        ".claude/skills/": os.path.join(home, ".claude", "skills"),
        ".github/prompts/": code,
        ".claude/agents/": os.path.join(home, ".claude", "agents"),
        ".github/agents/": os.path.join(os.environ.get("COPILOT_HOME") or os.path.join(home, ".copilot"), "agents"),
    }


def main(argv):
    if not argv or argv[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    cmd, rest = argv[0], argv[1:]
    files = all_files()
    if cmd in ("build", "check"):
        files.update(guide_file())  # this repo only, never part of an install
    if cmd == "build":
        n = sum(write(os.path.join(ROOT, p), t) for p, t in files.items())
        print("%d files written, %d already up to date" % (n, len(files) - n))
        return 0
    if cmd == "check":
        bad = [p for p, t in files.items()
               if not os.path.exists(os.path.join(ROOT, p)) or open(os.path.join(ROOT, p), encoding="utf-8").read() != t]
        if bad:
            print("out of date (run python3 tools/skills.py build):\n- " + "\n- ".join(bad))
            return 1
        print("ok")
        return 0
    if cmd == "install":
        opts, pos, i, kept = {}, [], 0, []
        while i < len(rest):
            if rest[i] in ("--board-folder", "--board") and i + 1 < len(rest):
                opts[rest[i]] = rest[i + 1]
                i += 2
            elif rest[i] == "--user":
                opts["--user"] = True
                i += 1
            else:
                pos.append(rest[i])
                i += 1
        if opts.get("--user"):
            dirs = user_dirs()
            for p, t in files.items():
                ours = next(d for d in dirs if p.startswith(d))
                put(os.path.join(dirs[ours], *p[len(ours):].split("/")), t, kept)
            print("added for every project:\n  commands: %s\n            %s\n  agents:   %s\n            %s" % tuple(dirs.values()))
            say_kept(kept)
            print("in each project, run /wa-onboard once so the agent knows which board to use.")
            return 0
        if len(pos) != 1 or not os.path.isdir(pos[0]):
            print("give the project folder: python3 tools/skills.py install <project folder>")
            return 2
        proj = os.path.abspath(pos[0])
        if proj == ROOT:
            print("this is the work assistant repo: use  python3 tools/skills.py build")
            return 2
        for p, t in files.items():
            put(os.path.join(proj, p), t, kept)
        print("added the commands and agents to %s (%d files, in .claude/ and .github/)" % (proj, len(files) - len(kept)))
        say_kept(kept)
        bf = opts.get("--board-folder")
        if bf:
            bf = os.path.abspath(os.path.expanduser(bf))
            if not os.path.isdir(bf):
                print("note: %s isn't a folder on this computer. check the path in AGENTS.md." % bf)
        am = os.path.join(proj, "AGENTS.md")
        old = open(am, encoding="utf-8").read() if os.path.exists(am) else ""
        keep = lambda key: (re.search(r"^- %s: (?!<)(.+?)(?:   \(.*\))?$" % key, old[old.find(START):], re.M) or [None, None])[1] if START in old else None
        bf, board = bf or keep("board folder"), opts.get("--board") or keep("board")  # keep what's already filled in
        what = add_block(am, tracking_block(bf, board))
        print("%s AGENTS.md: the task tracking block" % what)
        print("note: it names your board folder. other people can see that repo? leave the block out of the commit.")
        cl = os.path.join(proj, "CLAUDE.md")
        if not os.path.exists(cl):
            write(cl, "@AGENTS.md\n")
            print("made CLAUDE.md, so claude code reads AGENTS.md too")
        elif "AGENTS.md" not in open(cl, encoding="utf-8").read():
            with open(cl, "a", encoding="utf-8", newline="\n") as fh:
                fh.write("\n@AGENTS.md\n")
            print("added @AGENTS.md to CLAUDE.md, so claude code reads it too")
        if not bf or not board:
            print("next: open the project in your AI tool and run /wa-onboard to pick the board.")
        return 0
    print("unknown command %r. try: build, check, install" % cmd)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
