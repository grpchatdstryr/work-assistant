#!/usr/bin/env python3
"""quick checks for serve.py's markdown files. standard library only, no server needed.

    python3 tools/test_serve.py

prints ok when everything round-trips. run it after you change serve.py.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from urllib.error import HTTPError, URLError

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import serve  # noqa: E402

fails = []


def check(cond, what):
    if not cond:
        fails.append(what)


# a card with tricky text survives a trip through its file
card = {"id": "t1", "title": "fix: the vpn #2", "status": "progress", "high": False, "med": True, "low": False,
        "tags": ["work", "a,b"], "people": ["mike-jones"], "summary": "123", "why": "so: the team #1 stays online", "goal": "notes\n\n- [ ] one",
        "done": "it works", "review": "", "next": "call isp", "due": "2026-12-24", "created": 1766340349000,
        "rank": 0.5, "archived": False, "extra": {"a": [1, 2]}}
back, warns = serve.md_to_card(serve.card_to_md(card), "x")
for k, v in card.items():
    check(back.get(k) == v, "card field %s: %r became %r" % (k, v, back.get(k)))
check(serve.card_to_md(back) == serve.card_to_md(card), "writing a card twice gives the same file")

# the parts AI helpers use: handoff and trail keep their own place, in this order, and an old card stays the same file
ai = dict(card, handoff='- **owner:** worker\n- **latest ask:** 2026-12-08, dana: "by week"', review="ok",
          trail="- 2026-12-08 16:20, assigner: ask changed (dana)")
text = serve.card_to_md(ai)
check([text.index(h) for h in ("## handoff", "## done when", "## review", "## trail")] ==
      sorted(text.index(h) for h in ("## handoff", "## done when", "## review", "## trail")), "card sections in order")
back = serve.md_to_card(text, "x")[0]
check(all(back[k] == ai[k] for k in ("goal", "handoff", "done", "review", "trail")), "handoff and trail round trip")
check("handoff" not in serve.card_to_md(card) and "trail" not in serve.card_to_md(card), "a card without them gets no new lines")
tmpl = open(os.path.join(os.path.dirname(serve.__file__), "agents", "card-template.md"), encoding="utf-8").read()
c, w = serve.md_to_card(tmpl, "t")
check(not w and c["status"] == "backlog" and "owner" in c["handoff"] and c["done"] and c["trail"], "agents/card-template.md is a good card")

# a goal that has a line looking like a section heading stays whole
odd = dict(card, goal="a\n## done when\nb")
check(serve.md_to_card(serve.card_to_md(odd), "x")[0]["goal"] == "a\n## done when\nb", "goal with a heading line")

# hand-written files: block lists, aliases, no id, no frontmatter
hand = "---\ntitle: by hand\nstatus: In Progress\npriority: High\ntags:\n  - Work\n  - urgent\n---\nbody\n\n## Done when\nx\n"
c, _ = serve.md_to_card(hand, "by-hand")
check(c["status"] == "progress" and c["high"] and c["tags"] == ["work", "urgent"], "hand-written card fields")
check(c["id"] == "by-hand" and c["goal"] == "body" and c["done"] == "x", "hand-written card id and body")
c, _ = serve.md_to_card("# just a title\n\nsome notes", "f")
check(c["title"] == "just a title" and c["goal"] == "some notes", "file with no frontmatter")
try:
    serve.md_to_card("---\ntitle: x\nno end", "f")
    check(False, "unclosed frontmatter should be refused")
except ValueError:
    pass

# a store in a temp folder: save, read back, delete to trash, index
tmp = tempfile.mkdtemp()
try:
    st = serve.Store(tmp)
    code, v = st.save_board("b1", {"name": "Work / Q1", "desc": "about"}, [dict(card, board="b1")], None)
    check(code == 200 and os.path.isdir(os.path.join(tmp, "boards", "work-q1", "cards")), "board folder made")
    doc, v2 = st.load_board("b1")
    check(v2 == v and doc["board"]["desc"] == "about" and doc["tasks"][0]["title"] == card["title"], "board reads back")
    check(st.save_board("b1", {"name": "x"}, [], "stale")[0] == 409, "stale write refused")
    st.save_board("b1", {"name": "Work / Q1"}, [], v)
    check(os.listdir(os.path.join(tmp, "boards", "work-q1", "cards")) == [], "removed card leaves the board")
    check(any(os.scandir(os.path.join(tmp, "trash"))), "removed card is kept in trash")
    doc, v = st.load_board("b1")
    st.save_board("b1", dict(doc["board"], people=[{"id": "ann", "name": "Ann", "role": "pm", "notes": "hi"}],
                             inbox=[{"id": "i1", "text": "call ann", "at": 1766340349000}]), [], v)
    b = st.load_board("b1")[0]["board"]
    check(b["people"][0]["role"] == "pm" and b["people"][0]["file"] == "boards/work-q1/people/ann.md", "person round trip")
    check(b["inbox"][0]["text"] == "call ann" and b["inbox"][0]["at"] == 1766340349000, "inbox note round trip")
    check("people" not in open(os.path.join(tmp, "boards", "work-q1", "board.md")).read(), "board.md leaves people to their files")
    st.refresh_index(force=True)
    idx = open(os.path.join(tmp, "INDEX.md")).read()
    check("ann = Ann, pm" in idx and "1 unsorted note" in idx, "INDEX.md lists people and inbox per board")
    # a card an AI writes with no rank shows at the top of its column, not in the middle
    doc, v = st.load_board("b1")
    st.save_board("b1", doc["board"], [{"id": "a", "title": "old a", "status": "backlog", "rank": -500},
                                       {"id": "b", "title": "old b", "status": "backlog", "rank": 2000}], v)
    cdir = os.path.join(tmp, "boards", "work-q1", "cards")
    with open(os.path.join(cdir, "from-ai.md"), "w") as fh:
        fh.write("---\ntitle: from ai\nstatus: backlog\ncreated: 2026-12-22T10:00:00Z\n---\n")
    with open(os.path.join(cdir, "older-ai.md"), "w") as fh:
        fh.write("---\ntitle: older ai\nstatus: backlog\ncreated: 2026-12-21T10:00:00Z\n---\n")
    st.cache.clear()
    order = [t["title"] for t in sorted(st.load_board("b1")[0]["tasks"], key=lambda t: t["rank"])]
    check(order == ["from ai", "older ai", "old a", "old b"], "unranked cards go on top, newest first: %r" % order)
    # a deleted board goes to trash/ and comes back whole, never over another board, never from outside trash/
    os.makedirs(os.path.join(tmp, "boards", "work-q1", "reports"))
    open(os.path.join(tmp, "boards", "work-q1", "reports", "r.md"), "w").close()
    code, key = st.delete_board("b1", None)
    check(code == 200 and "b1" not in st.folders() and [b["key"] for b in st.list_trash()] == [key], "deleted board is listed")
    st.save_board("b2", {"name": "Work Q1"}, [{"id": "z", "title": "keep me"}], None)
    check(st.restore_board(key) == (200, "b1") and st.list_trash() == [], "board comes back")
    check(os.path.isfile(os.path.join(tmp, "boards", "work-q1-2", "reports", "r.md")), "with every file in it")
    check(st.load_board("b2")[0]["tasks"][0]["title"] == "keep me", "the board that took its name is untouched")
    for bad in ("", "..", "../boards/work-q1", key, "/etc", key + "/../../../boards/work-q1"):
        check(st.restore_board(bad)[0] == 404, "restore refuses %r" % bad)
finally:
    shutil.rmtree(tmp)

# one odd or locked file never hides the others, and never makes a second copy of a board
tmp = tempfile.mkdtemp()
real_open = open
held = set()


def fake_open(path, *a, **kw):
    if not isinstance(path, int) and os.path.basename(str(path)) in held:
        raise PermissionError(13, "held by another program", path)
    return real_open(path, *a, **kw)


try:
    st = serve.Store(tmp)
    st.save_board("b1", {"name": "Con"}, [{"id": "t1", "title": "one"}, {"id": "t2", "title": "two"}], "none")
    folder = os.path.join(tmp, "boards", "con-")
    cards = os.path.join(folder, "cards")
    check(os.path.isdir(folder), "a board called con gets a folder windows can make")
    for name, line in (("inf", "rank: 1e999"), ("nan", "extra: [NaN]"), ("deep", "extra: " + "[" * 5000), ("half", 'summary: "a \\ud83d b"'),
                       ("pair", 'summary: "\\ud83d\\ude00"'), ("year", "created: 0001-01-01T00:00:00")):
        with open(os.path.join(cards, name + ".md"), "w") as fh:
            fh.write("---\ntitle: %s\n%s\n---\n" % (name, line))
    doc, v = st.load_board("b1")
    json.dumps(doc, allow_nan=False).encode("utf-8")
    by = {t["title"]: t for t in doc["tasks"]}
    check(len(by) == 8, "odd values are kept as text: %s" % sorted(by))
    check(by["half"]["summary"] == "a \ufffd b" and by["pair"]["summary"] == "\U0001f600", "half an emoji becomes a mark, a whole one stays")
    serve.open = fake_open  # like windows, when onedrive or a virus scan has the file
    held.update(["board.md", "one--t1.md"])
    st.cache.clear()
    check(list(st.folders()) == ["b1"], "a locked board.md is still the same board")
    doc2, v2 = st.load_board("b1")
    check("error" in doc2 and v2 != v, "and it says so")
    check(st.save_board("b1", {"name": "Con"}, [], v)[0] == 409, "a save on top of a locked board is refused")
    held.discard("board.md")
    doc2, v2 = st.load_board("b1")
    check(len(doc2["tasks"]) == 7 and any("can't be opened" in w for w in doc2["warnings"]), "only the locked card is missing")
    st.save_board("b1", doc2["board"], doc2["tasks"], v2)
    held.clear()
    check(len(st.load_board("b1")[0]["tasks"]) == 8, "saving the others never touched it")
    # a broken board.md (someone is editing it) doesn't turn into a new board either
    good = real_open(os.path.join(folder, "board.md")).read()
    real_open(os.path.join(folder, "board.md"), "w").write("---\nid: b1\nno end")
    check(list(st.folders()) == ["b1"] and os.listdir(st.boards) == ["con-"], "a broken board.md keeps its id")
    real_open(os.path.join(folder, "board.md"), "w").write(good)
    # a card file that can't be read is kept, also when a card with its name is saved
    real_open(os.path.join(cards, "one--t1.md"), "w").write("---\nmine, half typed")
    doc, v = st.load_board("b1")
    st.save_board("b1", doc["board"], doc["tasks"] + [{"id": "t1", "title": "one"}], v)
    kept = [f for r, _, fs in os.walk(os.path.join(tmp, "trash")) for f in fs if "half typed" in real_open(os.path.join(r, f)).read()]
    check(kept == ["one--t1.md"] and any(t["id"] == "t1" for t in st.load_board("b1")[0]["tasks"]), "the unreadable file is in the trash: %s" % kept)
finally:
    serve.__dict__.pop("open", None)
    shutil.rmtree(tmp, ignore_errors=True)

# which version this folder is, and what "check for updates" says. a real little git repo, and a pretend github
tmp, root, zipc = tempfile.mkdtemp(), serve.ROOT, serve.ZIP_COMMIT


def g(*args):
    subprocess.run(["git", "-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false"]
                   + list(args), check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def hub(newest="v0.2.13", compare=None, fail=None):
    """github's answers. compare: its status word, or an http code. fail: an error for every question"""
    asked = []

    def ask(path):
        asked.append(path)
        if fail:
            raise fail
        if path == "releases/latest":
            return {"tag_name": newest}
        if isinstance(compare, int):
            raise HTTPError("u", compare, "no", {}, None)
        return {"status": compare, "ahead_by": 3, "behind_by": 2 if compare in ("behind", "diverged") else 0}
    ask.asked = asked
    return ask


def says(**kw):
    ask = hub(**kw)
    r = serve.check_updates(ask)
    return r.get("error") or r["state"], r.get("own"), len(ask.asked)


try:
    serve.ROOT = tmp
    m = serve.my_version()
    check((m["version"], m["commit"], m["how"]) == ("", "", "zip"), "no git: the version is not known, and it says so")
    check(says() == ("unknown", 0, 1), "no git: never says newest")
    serve.ZIP_COMMIT = "a" * 40
    check(says(compare="identical")[0] == "newest" and says(compare="ahead")[0] == "behind", "a zip knows its commit")
    if shutil.which("git"):
        g("init", "-q", "-b", "main")
        g("commit", "-q", "--allow-empty", "-m", "one")
        check(serve.my_version()["commit"] not in ("", "a" * 40) and serve.my_version()["version"] == "", "a clone with no release yet")
        g("tag", "v0.2.13")
        m = serve.my_version()
        check((m["version"], m["after"], m["branch"], m["how"]) == ("0.2.13", 0, "main", "git"), "on a release: %r" % m)
        check(says() == ("newest", 0, 1), "newest: one question to github")
        check(says(newest="v0.2.16", compare="ahead") == ("behind", 0, 2), "behind")
        g("commit", "-q", "--allow-empty", "-m", "two")
        check(serve.my_version()["after"] == 1 and says() == ("ahead", 1, 1), "ahead of the newest release")
        check(says(newest="v0.2.16", compare="diverged") == ("behind", 2, 2), "behind, with own changes")
        check(says(newest="v0.2.16", compare="behind") == ("ahead", 2, 2), "has it, but the tag was never fetched")
        check(says(newest="v0.2.16", compare=404)[0] == "unknown", "a commit github never saw: can't tell")
        check(says(newest="v0.2.16", compare="new word")[0] == "unknown", "a status it doesn't know: can't tell")
        check(says(newest="v0.2.16", compare=403)[0] == "busy", "too many checks, on the second question")
    check(says(fail=URLError("no net"))[0] == "offline" and says(fail=TimeoutError())[0] == "offline", "offline or too slow")
    check(says(fail=URLError("CERTIFICATE_VERIFY_FAILED"))[0] == "cert", "certificate problem has its own words")
    check(says(fail=HTTPError("u", 429, "no", {}, None))[0] == "busy" and says(fail=HTTPError("u", 500, "no", {}, None))[0] == "odd", "github says no")
    check(says(newest="<b>1</b>")[0] == "odd" and says(newest=None)[0] == "odd" and says(fail=ValueError("not json"))[0] == "odd", "a strange answer")
finally:
    serve.ROOT, serve.ZIP_COMMIT = root, zipc
    shutil.rmtree(tmp, ignore_errors=True)

if fails:
    print("FAILED:\n- " + "\n- ".join(fails))
    sys.exit(1)
print("ok")
