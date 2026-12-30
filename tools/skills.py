#!/usr/bin/env python3
"""the slash commands (skills) that let an AI work with your board, for claude code and github copilot.

one source: agents/skills/*.md. this script turns each one into the two files the tools read:
  .claude/skills/<name>/SKILL.md        claude code: /wa-new, /wa-search, ...
  .github/prompts/<name>.prompt.md      github copilot in vs code: the same /wa-new, /wa-search, ...
it also puts agents/how-it-works.md into app/js/guide.js, so the app's "how agents work" page is always the same text.

    python3 tools/skills.py build                 rebuild this repo's copies (after you change agents/skills/)
    python3 tools/skills.py check                 fails if this repo's copies are out of date
    python3 tools/skills.py install <project>     add the commands to another project, plus the AGENTS.md
                [--board-folder <path>] [--board <name>]   block that says where your board is
                [--coordinator <session name>]             and which session sends this project work, if any
    python3 tools/skills.py install --user        add the commands for every project on this computer

python standard library only.
"""
import json
import os
import platform
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "agents", "skills")
GITHUB = "https://github.com/grpchatdstryr/work-assistant/blob/main/agents/"
START, END = "<!-- work-assistant:start -->", "<!-- work-assistant:end -->"


def sources():
    """name -> (frontmatter dict, body). _basics.md is added to every command."""
    out = {}
    for f in sorted(os.listdir(SRC)):
        if not f.endswith(".md") or f.startswith("_"):
            continue
        text = open(os.path.join(SRC, f), encoding="utf-8").read()
        m = re.match(r"---\n(.*?)\n---\n(.*)$", text, re.S)
        if not m:
            raise SystemExit("agents/skills/%s needs a --- frontmatter block on top" % f)
        meta = {}
        for line in m.group(1).splitlines():
            k, _, v = line.partition(":")
            v = v.strip()
            meta[k.strip()] = json.loads(v) if v.startswith('"') else v
        if not meta.get("description"):
            raise SystemExit("agents/skills/%s needs a description" % f)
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
    foot = "<!-- made by tools/skills.py from agents/skills/%s.md in the work assistant repo. change that file, not this one. -->" % name
    text = "\n\n".join(x for x in (body, basics, foot) if x) + "\n"
    q = json.dumps
    hint = ("argument-hint: %s\n" % q(meta["argument-hint"])) if meta.get("argument-hint") else ""
    return {
        ".claude/skills/%s/SKILL.md" % name:
            "---\nname: %s\ndescription: %s\n%s---\n\n%s" % (name, q(meta["description"]), hint, text),
        ".github/prompts/%s.prompt.md" % name:
            "---\ndescription: %s\n%sagent: agent\n---\n\n%s" % (q(meta["description"]), hint, text),
    }


def all_files():
    srcs = sources()
    out = {}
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


def tracking_block(board_folder, board, coordinator=None):
    return "\n".join(x for x in [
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
        coordinator and "- coordinator: %s   (message it when you finish or need an answer)" % coordinator,
        "- commands: /wa-help lists them all (/wa-inbox, /wa-work, /wa-check, /wa-coordinate, /wa-new, /wa-search, /wa-update, /wa-done, /wa-today, /wa-draft, /wa-polish)",
        END,
    ] if x is not None) + "\n"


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
    """where claude code and vs code look for commands that work in every project"""
    home = os.path.expanduser("~")
    s = platform.system()
    if s == "Darwin":
        code = os.path.join(home, "Library", "Application Support", "Code", "User", "prompts")
    elif s == "Windows":
        code = os.path.join(os.environ.get("APPDATA", os.path.join(home, "AppData", "Roaming")), "Code", "User", "prompts")
    else:
        code = os.path.join(home, ".config", "Code", "User", "prompts")
    return os.path.join(home, ".claude", "skills"), code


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
        opts, pos, i = {}, [], 0
        while i < len(rest):
            if rest[i] in ("--board-folder", "--board", "--coordinator") and i + 1 < len(rest):
                opts[rest[i]] = rest[i + 1]
                i += 2
            elif rest[i] == "--user":
                opts["--user"] = True
                i += 1
            else:
                pos.append(rest[i])
                i += 1
        if opts.get("--user"):
            claude, code = user_dirs()
            for p, t in files.items():
                if p.startswith(".claude/skills/"):
                    write(os.path.join(claude, p[len(".claude/skills/"):]), t)
                else:
                    write(os.path.join(code, p[len(".github/prompts/"):]), t)
            print("added the /wa- commands for every project:\n  claude code: %s\n  vs code:     %s" % (claude, code))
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
            write(os.path.join(proj, p), t)
        print("added %d command files to %s (.claude/skills/ and .github/prompts/)" % (len(files), proj))
        bf = opts.get("--board-folder")
        if bf:
            bf = os.path.abspath(os.path.expanduser(bf))
            if not os.path.isdir(bf):
                print("note: %s isn't a folder on this computer. check the path in AGENTS.md." % bf)
        am = os.path.join(proj, "AGENTS.md")
        old = open(am, encoding="utf-8").read() if os.path.exists(am) else ""
        keep = lambda key: (re.search(r"^- %s: (?!<)(.+?)(?:   \(.*\))?$" % key, old[old.find(START):], re.M) or [None, None])[1] if START in old else None
        bf, board = bf or keep("board folder"), opts.get("--board") or keep("board")  # keep what's already filled in
        what = add_block(am, tracking_block(bf, board, opts.get("--coordinator") or keep("coordinator")))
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
