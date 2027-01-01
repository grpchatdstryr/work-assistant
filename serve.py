#!/usr/bin/env python3
"""work assistant local server.

serves the app (app/index.html) on this computer only, and saves every change the app makes
as plain markdown files in a folder, so you (and any AI working in this repo)
can read them, diff them and edit them.

    python3 serve.py              # mac / linux
    py serve.py                   # windows
    python3 serve.py --port 8765 --data ./data

python 3.8+ standard library only. no packages. it goes online for one thing only: when you press
"check for updates", it asks github for the newest version, through git. nothing from your boards is sent.
it listens on 127.0.0.1 only, so other computers can't reach it.

files it writes (default ./data next to this file). AGENTS.md explains them:
    data/INDEX.md                               one line per card. read this first.
    data/boards/<board>/board.md                one board: name, settings, description
    data/boards/<board>/cards/<title>--<id>.md  one card: frontmatter + markdown body
    data/boards/<board>/people/<person-id>.md   one person on that board: name, role, notes
    data/boards/<board>/inbox/<id>.md           one quick inbox note on that board
    data/boards/<board>/reports/<name>.md       what-i-did reports you saved for that board
    data/reports/<name>.md                      what-i-did reports for all boards
    data/settings.json                          app settings (theme, panels, filters, ...)
    data/trash/                                 deleted cards and boards. the app can put a board back
    data/backup/                                old json boards, kept after moving to markdown
"""

import argparse
import datetime
import hashlib
import http.server
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
import time
from urllib.parse import urlsplit, unquote

ROOT = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(ROOT, "app")  # the page: index.html, css/, js/, fonts/. only this folder is served
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,80}\Z")
DAY_RE = re.compile(r"^\d{4}-\d{2}-\d{2}\Z")
MAX_BODY = 8 * 1024 * 1024  # 8 MB per request is plenty for a board
MARK = "X-Work-Assistant"
# what the page may load: its own files only, nothing from the web, and no other page may show it in a frame.
# the same rules as the desktop app (src-tauri/tauri.conf.json)
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; "
       "frame-src 'none'; frame-ancestors 'none'")
LOCK = threading.Lock()  # one write at a time
REPO = "https://github.com/grpchatdstryr/work-assistant.git"  # where new versions come from. public, so no login
# a zip from github has no .git folder, so github writes the commit in here when it makes the zip
# (.gitattributes, export-subst). in a git clone this stays as it is
ZIP_COMMIT = "$Format:%H$"
COMMIT_RE = re.compile(r"^[0-9a-f]{40}$")

COLUMNS = ["backlog", "ready", "progress", "blocked", "review", "done"]
COLUMN_NAMES = {"backlog": "backlog", "ready": "ready", "progress": "in progress",
                "blocked": "blocked", "review": "in review", "done": "done"}
STATUS_ALIASES = {"in progress": "progress", "in-progress": "progress", "doing": "progress",
                  "wip": "progress", "in review": "review", "in-review": "review",
                  "todo": "backlog", "to do": "backlog", "to-do": "backlog", "complete": "done",
                  "completed": "done", "finished": "done"}
TIME_KEYS = {"created", "updated", "doneAt", "archivedAt", "at"}
# card fields left out of the file when they hold their default, and put back when read
CARD_DEFAULTS = {"summary": "", "why": "", "goal": "", "done": "", "next": "", "blockers": "", "review": "",
                 "handoff": "", "trail": "",
                 "due": "", "energy": "", "tmr": "", "blockedWas": "", "owner": "Unassigned",
                 "from": "Lead", "to": "Unassigned", "tags": [], "people": [], "staleMark": False, "later": False}
CARD_ORDER = ["id", "title", "status", "priority", "tags", "people", "due", "summary", "why", "next",
              "blockers", "energy", "owner", "from", "to", "created", "updated", "doneAt"]
BOARD_ORDER = ["id", "name", "created", "theme"]
# body sections of a card. text before the first one is the card's goal / context.
SECTIONS = [("handoff", "## handoff"), ("done", "## done when"), ("review", "## review"), ("trail", "## trail")]
SECTION_ALIASES = {"## done when": "done", "## done": "done", "## review": "review",
                   "## review details": "review", "## context": "goal", "## goal": "goal",
                   "## goal / context": "goal", "## handoff": "handoff", "## trail": "trail"}
# each board also keeps small one-file items in its folder: kind -> the field kept in the body
KINDS = {"people": "notes", "inbox": "text"}
KIND_ORDER = {"people": ["id", "name", "role"], "inbox": ["id", "at"]}


# ---------------------------------------------------------------- frontmatter
# a small, forgiving reader and writer for the yaml subset these files use:
#   key: plain text | "json string" | 'single' | 12 | true | null | [a, b] | {"json": 1}
#   key:            followed by "  - item" lines (a list)
#   key: |          followed by indented lines (multi-line text)
# anything fancier is kept as plain text instead of breaking the card.

NUM_RE = re.compile(r"^-?\d+(\.\d+)?([eE][-+]?\d+)?$")
KEY_RE = re.compile(r"^([A-Za-z_][A-Za-z0-9_ -]*?)\s*:(?:\s+(.*))?$")
RESERVED = {"true", "false", "null", "~", "yes", "no", "on", "off", ""}


def plain_ok(s, in_list=False):
    """can this string be written without quotes and read back the same?"""
    if s != s.strip() or "\n" in s or "\r" in s or s.lower() in RESERVED or NUM_RE.match(s):
        return False
    if s[0] in "-?:,[]{}#&*!|>'\"%@`" or ": " in s or " #" in s or s.endswith(":"):
        return False
    if in_list and any(c in s for c in ",[]{}"):
        return False
    return True


def ms_to_iso(v):
    try:
        return datetime.datetime.fromtimestamp(v / 1000).astimezone().isoformat(timespec="seconds")
    except (OverflowError, OSError, ValueError):
        return None


def iso_to_ms(s):
    if not isinstance(s, str) or not re.match(r"^\d{4}-\d{2}-\d{2}[T ]\d", s):
        return None
    try:
        d = datetime.datetime.fromisoformat(s.strip().replace("Z", "+00:00"))
        if d.tzinfo is None:
            d = d.astimezone()  # no offset written: this computer's local time
        return int(round(d.timestamp() * 1000))
    except (ValueError, OverflowError, OSError):  # not a date, or one this computer can't count with (year 1)
        return None


def enc(key, v):
    if key in TIME_KEYS and isinstance(v, (int, float)) and not isinstance(v, bool) and 1e11 < v < 1e14:
        iso = ms_to_iso(v)
        if iso:
            return iso
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return json.dumps(v)
    if isinstance(v, str):
        return v if plain_ok(v) else json.dumps(v, ensure_ascii=False)
    if isinstance(v, list) and all(isinstance(x, str) for x in v):
        return "[" + ", ".join(x if plain_ok(x, True) else json.dumps(x, ensure_ascii=False) for x in v) + "]"
    return json.dumps(v, ensure_ascii=False, sort_keys=True)  # json is valid yaml (flow style)


def split_flow(s):
    """split "a, 'b, c', \"d\"" on commas that are not inside quotes."""
    out, cur, q, i = [], "", None, 0
    while i < len(s):
        c = s[i]
        if q:
            cur += c
            if c == "\\" and q == '"' and i + 1 < len(s):
                cur += s[i + 1]
                i += 1
            elif c == q:
                q = None
        elif c in "\"'" and not cur.strip():
            q, cur = c, cur + c
        elif c == ",":
            out.append(cur)
            cur = ""
        else:
            cur += c
        i += 1
    out.append(cur)
    return out


HALF_RE = re.compile(r"\\u[dD][89abAB][0-9a-fA-F]{2}\\u[dD][c-fC-F][0-9a-fA-F]{2}|\\(u[dD][89a-fA-F][0-9a-fA-F]{2})|\\.", re.S)


def whole(s):
    """json text where half an emoji (cut by a length limit) is a replacement mark: half of one can't be written to a file"""
    return HALF_RE.sub(lambda m: "\ufffd" if m.group(1) else m.group(0), s)


def no_json(x):
    raise ValueError("not a number json can hold: " + x)


def small_float(x):
    v = float(x)
    return v if abs(v) != float("inf") else no_json(x)


def dec(s):
    s = s.strip()
    if not s:
        return None
    if s[0] in "\"[{":
        try:
            return json.loads(whole(s), parse_constant=no_json, parse_float=small_float)
        except (ValueError, RecursionError):
            if s.startswith("[[") and s.endswith("]]"):  # a link to another card, written without quotes: text
                return s
            if s[0] == "[" and s.endswith("]"):  # [a, b, "c, d"] written by hand
                return [dec(x) for x in split_flow(s[1:-1]) if x.strip()]
            if s[0] == '"' and s.endswith('"') and len(s) > 1:
                return s[1:-1]
            return s
    if s[0] == "'" and s.endswith("'") and len(s) > 1:
        return s[1:-1].replace("''", "'")
    low = s.lower()
    if low == "true":
        return True
    if low == "false":
        return False
    if low in ("null", "~"):
        return None
    if NUM_RE.match(s) and len(s) < 300:
        v = float(s) if ("." in s or "e" in low) else int(s)
        return s if abs(v) == float("inf") else v
    return s


def parse_md(text):
    """markdown text -> (fields dict, body text, warnings list). never raises."""
    warns = []
    text = text.lstrip("\ufeff").replace("\r\n", "\n").replace("\r", "\n")
    lines = text.split("\n")
    if not lines or lines[0].strip() != "---":
        return {}, text.strip("\n"), warns
    end = None
    for i in range(1, len(lines)):
        if lines[i].strip() in ("---", "..."):
            end = i
            break
    if end is None:
        raise ValueError("the frontmatter starts with --- but never ends with ---")
    fields, i, fm = {}, 0, lines[1:end]
    while i < len(fm):
        line = fm[i]
        i += 1
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        m = KEY_RE.match(line)
        if not m or line[0] in " \t":
            warns.append("skipped a line it could not read: " + line.strip()[:60])
            continue
        key, raw = m.group(1).strip(), (m.group(2) or "")
        if raw.strip() in ("|", "|-", ">", ">-"):  # multi-line text
            block = []
            while i < len(fm) and (fm[i].startswith((" ", "\t")) or not fm[i].strip()):
                block.append(fm[i].strip())
                i += 1
            joiner = "\n" if raw.strip().startswith("|") else " "
            fields[key] = joiner.join(block).strip()
        elif not raw.strip():  # maybe a "- item" list below
            items = []
            while i < len(fm) and re.match(r"^\s*-\s", fm[i] + " "):
                items.append(dec(fm[i].strip()[1:]))
                i += 1
            fields[key] = items if items else None
        else:
            fields[key] = dec(raw)
    body = "\n".join(lines[end + 1:]).strip("\n")
    return fields, body, warns


def build_md(fields, order, body):
    keys = [k for k in order if k in fields] + sorted(k for k in fields if k not in order)
    out = ["---"]
    for k in keys:
        out.append("%s: %s" % (k, enc(k, fields[k])))
    out.append("---")
    text = "\n".join(out) + "\n"
    if body:
        text += "\n" + body.strip("\n") + "\n"
    return text


def slug(s, n=60):
    s = re.sub(r"[^a-z0-9]+", "-", str(s or "").lower()).strip("-")
    return s[:n].strip("-")


def safe_id(s):
    s = str(s or "")
    return s if ID_RE.match(s) else (slug(s, 80) or "x")


def file_ok(name):
    """windows can't make a file or folder called con, aux, nul, com1... so those get a dash"""
    return name + "-" if re.match(r"^(con|prn|aux|nul|com\d|lpt\d)$", name, re.I) else name


# ---------------------------------------------------------------- cards and boards

def times_in(d):
    for k in TIME_KEYS:
        if k in d:
            ms = iso_to_ms(d[k])
            if ms is not None:
                d[k] = ms
    return d


def card_to_md(t):
    f = {k: v for k, v in t.items() if k not in ("board", "goal", "handoff", "done", "review", "trail", "high", "med", "low")}
    pr = "high" if t.get("high") else "medium" if t.get("med") is True else "low" if t.get("low") is True else ""
    if pr:
        f["priority"] = pr
    for k, d in CARD_DEFAULTS.items():
        if k in f and (f[k] == d or f[k] is None):
            del f[k]
    body = ""
    for key, head in [("goal", "")] + SECTIONS:
        v = str(t.get(key) or "").strip()
        if not v:
            continue
        if any(SECTION_ALIASES.get(line.strip().lower()) for line in v.split("\n")):
            f[key] = v  # it has a line that looks like a section heading: keep it whole, up top
            continue
        body += ("\n\n" if body else "") + (head + "\n\n" if head else "") + v
    return build_md(f, CARD_ORDER, body)


def md_to_card(text, fallback_id):
    f, body, warns = parse_md(text)
    t = times_in(dict(f))
    # body: text before a known "## section" line is the goal, then each section
    parts = {"goal": [], "handoff": [], "done": [], "review": [], "trail": []}
    cur = "goal"
    for line in body.split("\n"):
        k = SECTION_ALIASES.get(line.strip().lower())
        if k:
            cur = k
            continue
        parts[cur].append(line)
    if not f.get("title"):  # no title in the frontmatter: use a "# heading" or the file name
        for j, line in enumerate(parts["goal"]):
            if line.startswith("# "):
                t["title"] = line[2:].strip()
                del parts["goal"][j]
                break
    for k, v in parts.items():
        text = "\n".join(v).strip("\n")
        if text or not isinstance(t.get(k), str):
            t[k] = text
    t["id"] = str(t["id"]) if t.get("id") not in (None, "") else fallback_id
    t["title"] = str(t.get("title") or fallback_id.replace("-", " "))
    st = str(t.get("status") or "backlog").strip().lower()
    st = STATUS_ALIASES.get(st, st)
    if st not in COLUMNS:
        warns.append('status "%s" is not a column, so it shows in backlog' % st)
        st = "backlog"
    t["status"] = st
    pr = str(t.pop("priority", "") or "").strip().lower()
    t["high"], t["med"], t["low"] = pr == "high", pr in ("medium", "med"), pr == "low"
    for k, d in CARD_DEFAULTS.items():
        if t.get(k) is None:
            t[k] = list(d) if isinstance(d, list) else d
    for k in ("tags", "people"):
        v = t[k]
        if isinstance(v, str):
            v = [x.strip() for x in v.split(",")]
        t[k] = [str(x).strip() for x in v if str(x).strip()] if isinstance(v, list) else []
    t["tags"] = [x.lower() for x in t["tags"]]
    return t, warns


def rank_new_on_top(tasks):
    """a card with no rank (made by hand or by an AI) goes to the top of its column, newest first.
    nothing is written here: the rank is saved the next time the app saves the board."""
    num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
    for col in COLUMNS:
        cards = [t for t in tasks if t["status"] == col]
        new = [t for t in cards if not num(t.get("rank"))]
        if not new:
            continue
        ranks = [t["rank"] for t in cards if num(t.get("rank"))]
        top = min(ranks) if ranks else 0
        new.sort(key=lambda t: (-(t["created"] if num(t.get("created")) else 0), t["file"]))
        for i, t in enumerate(new):
            t["rank"] = top - 1000 * (len(new) - i)


def board_to_md(b):
    f = {k: v for k, v in b.items() if k not in ("desc", "folder") + tuple(KINDS) and v is not None}
    return build_md(f, BOARD_ORDER, (b.get("desc") or "").strip())


def md_to_board(text, fallback_id):
    f, body, warns = parse_md(text)
    b = times_in(dict(f))
    b["id"] = str(b["id"]) if b.get("id") not in (None, "") else fallback_id
    b["name"] = str(b.get("name") or fallback_id)
    b["desc"] = body.strip()
    if isinstance(b.get("today"), str):
        b["today"] = [x.strip() for x in b["today"].split(",") if x.strip()]
    return b, warns


def dump_json(obj):
    """stable, pretty json so git diffs read well."""
    return (json.dumps(obj, indent=2, sort_keys=True, ensure_ascii=False) + "\n").encode("utf-8")


def ver(data):
    return hashlib.sha256(data).hexdigest()[:16]


class Store:
    def __init__(self, folder):
        self.dir = os.path.abspath(folder)
        self.boards = os.path.join(self.dir, "boards")
        self.settings = os.path.join(self.dir, "settings.json")
        for sub in ("boards", "reports"):
            os.makedirs(os.path.join(self.dir, sub), exist_ok=True)
        self.cache = {}  # path -> (mtime, size, bytes)
        self.index_key = None
        self.last_files = {}
        self.ids = {}  # board folder -> its id, for when board.md can't be read for a moment
        self.write(os.path.join(self.dir, "README.md"), DATA_README.encode("utf-8"), only_if_changed=True)
        self.migrate_json()
        self.migrate_shared_items()
        self.refresh_index()

    # ---------- plain file helpers
    def read(self, path):
        """file bytes, or None when it isn't there. cached by modified time and size, so polling stays cheap.
        a file another program holds (onedrive, a virus scan) is tried for half a second, then it's an OSError: never "gone"."""
        try:
            st = os.stat(path)
        except (FileNotFoundError, NotADirectoryError):
            self.cache.pop(path, None)
            return None
        c = self.cache.get(path)
        if c and c[0] == st.st_mtime_ns and c[1] == st.st_size:
            return c[2]
        for i in range(10):
            try:
                with open(path, "rb") as f:
                    data = f.read()
                break
            except FileNotFoundError:
                return None
            except PermissionError:
                if i == 9:
                    raise
                time.sleep(0.05)
        self.cache[path] = (st.st_mtime_ns, st.st_size, data)
        return data

    def write(self, path, data, only_if_changed=False):
        """write to a temp file next to it, then swap it in, so a file is never half written."""
        if only_if_changed and self.read(path) == data:
            return
        folder = os.path.dirname(path)
        os.makedirs(folder, exist_ok=True)
        fd, tmp = tempfile.mkstemp(prefix=".tmp-", suffix=".part", dir=folder)
        try:
            with os.fdopen(fd, "wb") as f:
                f.write(data)
                f.flush()
                os.fsync(f.fileno())
            for i in range(10):  # windows: another program (onedrive, an editor) may hold the file
                try:
                    os.replace(tmp, path)
                    break
                except PermissionError:
                    if i == 9:
                        raise
                    time.sleep(0.05)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)
        self.cache.pop(path, None)

    def trash(self, path):
        """deleted files go to data/trash/<date>/ instead of being gone for good."""
        day = datetime.date.today().isoformat()
        dest = os.path.join(self.dir, "trash", day)
        os.makedirs(dest, exist_ok=True)
        name = os.path.basename(path)
        target = os.path.join(dest, name)
        n = 2
        while os.path.exists(target):
            target = os.path.join(dest, "%s-%d%s" % (os.path.splitext(name)[0], n, os.path.splitext(name)[1]))
            n += 1
        shutil.move(path, target)
        self.cache.pop(path, None)

    @staticmethod
    def md_files(folder):
        try:
            names = os.listdir(folder)
        except (FileNotFoundError, NotADirectoryError):
            return []
        return sorted(n for n in names if n.endswith(".md") and not n.startswith("."))

    # ---------- boards
    def folders(self):
        """board id -> board folder. a folder counts as a board when it has a board.md."""
        out = {}
        os.makedirs(self.boards, exist_ok=True)  # someone may have deleted it while the server runs
        for name in sorted(os.listdir(self.boards)):
            path = os.path.join(self.boards, name)
            if name.startswith(".") or not os.path.isdir(path):
                continue
            try:
                raw = self.read(os.path.join(path, "board.md"))
                if raw is None:
                    continue
                parse_md(raw.decode("utf-8"))
                self.ids[path] = self.board_id(raw, name)
            except (OSError, ValueError):  # locked or broken right now: it's still the same board
                raw = b""
            out.setdefault(self.ids.get(path) or self.board_id(raw, name), path)
        return out

    @staticmethod
    def board_id(raw, name):
        """the id written in a board.md, or one made from its folder name."""
        try:
            f, _, _ = parse_md(raw.decode("utf-8"))
            if f.get("id") not in (None, "") and ID_RE.match(str(f["id"])):
                return str(f["id"])
        except (ValueError, UnicodeDecodeError):
            pass
        return safe_id(name)

    def folder_version(self, folder):
        h = hashlib.sha256()
        rels = ["board.md"] + ["cards/" + n for n in self.md_files(os.path.join(folder, "cards"))]
        for kind in KINDS:
            rels += [kind + "/" + n for n in self.md_files(os.path.join(folder, kind))]
        for rel in rels:
            try:
                raw = self.read(os.path.join(folder, rel))
            except OSError:
                raw = b"\xff can't be opened"
            if raw is not None:
                h.update(rel.encode("utf-8") + b"\0" + raw + b"\0")
        return h.hexdigest()[:16]

    def scan_cards(self, folder):
        """every card file in a board folder -> list of (file name, card or None, warnings)."""
        out = []
        for name in self.md_files(os.path.join(folder, "cards")):
            stem = name[:-3]
            fallback = stem.rsplit("--", 1)[1] if "--" in stem else stem
            try:
                raw = self.read(os.path.join(folder, "cards", name))
                if raw is None:
                    continue
                card, warns = md_to_card(raw.decode("utf-8"), safe_id(fallback))
                out.append((name, card, warns))
            except Exception as e:  # whatever is wrong with one card, the others still show
                out.append((name, None, ["can't be opened right now" if isinstance(e, OSError) else str(e)]))
        return out

    def load_board(self, bid, folder=None):
        folder = folder or self.folders().get(bid)
        if not folder:
            return None, None
        rel = os.path.relpath(folder, self.dir).replace(os.sep, "/")
        warnings = []
        try:
            board, w = md_to_board(self.read(os.path.join(folder, "board.md")).decode("utf-8"), bid)
            warnings += ["%s/board.md: %s" % (rel, x) for x in w]
        except (ValueError, AttributeError, OSError) as e:
            why = "another program has it open" if isinstance(e, OSError) else "it's gone" if isinstance(e, AttributeError) else e
            return {"error": "%s/board.md can't be read: %s" % (rel, why)}, self.folder_version(folder)
        board["id"] = bid
        board["folder"] = rel
        for kind in KINDS:  # people and inbox notes of this board
            items, w = self.scan_items(folder, kind)
            board[kind] = [dict(d, file="%s/%s" % (rel, d["file"])) for d in items]
            warnings += ["%s/%s" % (rel, x) for x in w]
        tasks, seen = [], set()
        for name, card, w in self.scan_cards(folder):
            warnings += ["%s/cards/%s: %s" % (rel, name, x) for x in w]
            if card is None:
                warnings.append("%s/cards/%s was skipped until it is fixed" % (rel, name))
                continue
            if card["id"] in seen:
                warnings.append("%s/cards/%s has the same id as another card, so it was skipped" % (rel, name))
                continue
            seen.add(card["id"])
            card["board"] = bid
            card["file"] = "%s/cards/%s" % (rel, name)
            tasks.append(card)
        rank_new_on_top(tasks)
        doc = {"board": board, "tasks": tasks}
        if warnings:
            doc["warnings"] = warnings[:20]
        return doc, self.folder_version(folder)

    def new_folder(self, board):
        base = file_ok(slug(board.get("name")) or "board")
        name, n = base, 2
        while os.path.exists(os.path.join(self.boards, name)):
            name, n = "%s-%d" % (base, n), n + 1
        return os.path.join(self.boards, name)

    def save_board(self, bid, board, tasks, if_match):
        """write a board. returns (status, version). only card files that changed are touched."""
        folders = self.folders()
        folder = folders.get(bid)
        have = self.folder_version(folder) if folder else "none"
        if if_match and if_match != have:
            return 409, have
        if not folder:
            folder = self.new_folder(board)
        board = {k: v for k, v in board.items() if k not in ("id", "folder")}
        board["id"] = bid
        self.write(os.path.join(folder, "board.md"), board_to_md(board).encode("utf-8"), only_if_changed=True)
        for kind in KINDS:
            if isinstance(board.get(kind), list):
                self.save_items(folder, kind, board[kind])
        cards_dir = os.path.join(folder, "cards")
        os.makedirs(cards_dir, exist_ok=True)
        on_disk = {}  # card id -> file name (only files that could be read)
        for name, card, _ in self.scan_cards(folder):
            if card is not None:
                on_disk.setdefault(card["id"], name)
        keep, files = set(), {}
        rel = os.path.relpath(folder, self.dir).replace(os.sep, "/")
        for t in tasks:
            if not isinstance(t, dict) or not t.get("id"):
                continue
            t = {k: v for k, v in t.items() if k not in ("board", "file")}
            tid = str(t["id"])
            data = card_to_md(t).encode("utf-8")
            want = "%s--%s.md" % (slug(t.get("title"), 50) or "card", safe_id(tid))
            old = on_disk.get(tid)
            name = old if old and (old == want or old[:-3] == safe_id(tid)) else want
            path = os.path.join(cards_dir, name)
            if old and old != name:  # title changed: the file follows it. renamed, never deleted first
                if os.path.exists(path):
                    name, path = old, os.path.join(cards_dir, old)
                else:
                    os.rename(os.path.join(cards_dir, old), path)
                    self.cache.pop(os.path.join(cards_dir, old), None)
            elif not old and os.path.exists(path):  # a file with this name that could not be read: keep it, in the trash
                self.trash(path)
                on_disk = {k: v for k, v in on_disk.items() if v != name}
            self.write(path, data, only_if_changed=True)
            keep.add(name)
            files[tid] = "%s/cards/%s" % (rel, name)
        for tid, name in on_disk.items():
            if name not in keep and os.path.exists(os.path.join(cards_dir, name)):
                self.trash(os.path.join(cards_dir, name))
        self.refresh_index(force=True)
        self.last_files = {"board": rel, "cards": files}
        return 200, self.folder_version(folder)

    def delete_board(self, bid, if_match):
        """move a board's folder to trash/<date>/. returns (status, version on a clash, else its key in the trash)."""
        folder = self.folders().get(bid)
        if not folder:
            return 200, None
        have = self.folder_version(folder)
        if if_match and if_match != have:
            return 409, have
        day = datetime.date.today().isoformat()
        dest = os.path.join(self.dir, "trash", day, "board-" + os.path.basename(folder))
        n = 2
        while os.path.exists(dest):
            dest, n = dest.rstrip("-0123456789") + "-%d" % n, n + 1
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        shutil.move(folder, dest)
        self.cache.clear()
        self.refresh_index(force=True)
        return 200, day + "/" + os.path.basename(dest)

    # ---------- deleted boards: trash/<date>/board-<folder>/
    def trashed(self):
        """key -> board folder in the trash, newest day first. a key is "<date>/board-<folder>"."""
        out, top = {}, os.path.join(self.dir, "trash")
        days = os.listdir(top) if os.path.isdir(top) else []
        for day in sorted((d for d in days if DAY_RE.match(d)), reverse=True):
            folder = os.path.join(top, day)
            if os.path.islink(folder) or not os.path.isdir(folder):
                continue
            for name in sorted(os.listdir(folder)):
                path = os.path.join(folder, name)
                if name.startswith("board-") and not os.path.islink(path) and os.path.isfile(os.path.join(path, "board.md")):
                    out[day + "/" + name] = path
        return out

    def list_trash(self):
        out = []
        for key, path in self.trashed().items():
            name = key.split("/", 1)[1][6:]
            try:
                f, _, _ = parse_md((self.read(os.path.join(path, "board.md")) or b"").decode("utf-8"))
                name = str(f.get("name") or name)
            except (ValueError, UnicodeDecodeError):
                pass  # still listed, under its folder's name
            out.append({"key": key, "name": name, "day": key[:10], "cards": len(self.md_files(os.path.join(path, "cards")))})
        return out

    def restore_board(self, key):
        """move a deleted board back. only a folder trashed() lists can come back, so a key is never used as a path.
        nothing is overwritten: a taken folder name gets a number, and a board or card that is already here stops it."""
        src = self.trashed().get(key)
        if not src:
            return 404, "that board is not in the trash any more"
        name = os.path.basename(src)[6:] or "board"
        bid, live = self.board_id(self.read(os.path.join(src, "board.md")) or b"", name), self.folders()
        if bid in live:
            return 409, "that board is already here"
        ids = {c["id"] for _, c, _ in self.scan_cards(src) if c is not None}
        if any(c is not None and c["id"] in ids for f in live.values() for _, c, _ in self.scan_cards(f)):
            return 409, "some of its cards are already on another board"
        dest, n = os.path.join(self.boards, name), 2
        while os.path.lexists(dest):
            dest, n = os.path.join(self.boards, "%s-%d" % (name, n)), n + 1
        shutil.move(src, dest)
        self.cache.clear()
        self.refresh_index(force=True)
        return 200, bid

    def versions(self):
        return {bid: self.folder_version(f) for bid, f in self.folders().items()}

    # ---------- people and inbox: one small file each, inside the board's folder
    def scan_items(self, folder, kind):
        """people/ or inbox/ of one board -> (list of items, warnings). each item knows its file name."""
        out, warnings, seen = [], [], set()
        for name in self.md_files(os.path.join(folder, kind)):
            try:
                raw = self.read(os.path.join(folder, kind, name))
                if raw is None:
                    continue
                f, body, w = parse_md(raw.decode("utf-8"))
            except Exception as e:
                why = "can't be opened right now" if isinstance(e, OSError) else e
                warnings.append("%s/%s: %s, so it was skipped" % (kind, name, why))
                continue
            d = times_in(dict(f))
            d["id"] = str(d["id"]) if ID_RE.match(str(d.get("id") or "")) else safe_id(name[:-3])
            if d["id"] in seen:
                warnings.append("%s/%s has the same id as another file, so it was skipped" % (kind, name))
                continue
            seen.add(d["id"])
            if kind == "people" and not d.get("name") and body.startswith("# "):  # "# Mike Jones" as the name
                first, _, body = body.partition("\n")
                d["name"] = first[2:].strip()
            d[KINDS[kind]] = body.strip()
            d["file"] = "%s/%s" % (kind, name)
            warnings += ["%s/%s: %s" % (kind, name, x) for x in w]
            out.append(d)
        return out, warnings

    def save_items(self, folder, kind, items):
        """write one board's people or inbox list: changed files only. people that leave go to trash."""
        on_disk = {d["id"]: d["file"].split("/", 1)[1] for d in self.scan_items(folder, kind)[0]}
        keep = set()
        for doc in items:
            if not isinstance(doc, dict) or not ID_RE.match(str(doc.get("id") or "")):
                continue
            iid = str(doc["id"])
            f = {k: v for k, v in doc.items() if k not in (KINDS[kind], "file", "board") and v not in (None, "")}
            text = build_md(f, KIND_ORDER[kind], str(doc.get(KINDS[kind]) or ""))
            name = on_disk.get(iid) or file_ok(iid) + ".md"  # an AI may have named the file differently: keep its name
            self.write(os.path.join(folder, kind, name), text.encode("utf-8"), only_if_changed=True)
            keep.add(name)
        for name in on_disk.values():
            path = os.path.join(folder, kind, name)
            if name not in keep and os.path.exists(path):
                if kind == "inbox":
                    os.remove(path)
                    self.cache.pop(path, None)
                else:
                    self.trash(path)

    # ---------- people and inbox from before they were per board (data/people/, data/inbox/)
    def migrate_shared_items(self):
        """inbox notes go to the board they came from. a person goes to every board whose cards link them,
        or the oldest board when none do. the old folders move to data/backup/."""
        olds = {k: os.path.join(self.dir, k) for k in KINDS if self.md_files(os.path.join(self.dir, k))}
        folders = self.folders()
        if not olds or not folders:
            return
        docs = {bid: self.load_board(bid, f)[0] for bid, f in folders.items()}
        docs = {bid: d for bid, d in docs.items() if d and not d.get("error")}
        if not docs:
            return
        first = min(docs, key=lambda b: (docs[b]["board"].get("created") or 0) if isinstance(docs[b]["board"].get("created"), (int, float)) else 0)
        for kind, path in olds.items():
            items, _ = self.scan_items(self.dir, kind)
            for d in items:
                d.pop("file", None)
                if kind == "inbox":
                    targets = [d.get("board")] if d.get("board") in docs else [first]
                else:
                    targets = [bid for bid, doc in docs.items() if any(d["id"] in (t.get("people") or []) for t in doc["tasks"])] or [first]
                for bid in targets:
                    b = docs[bid]["board"]
                    lst = [x for x in b.get(kind, []) if x.get("id") != d["id"]]
                    b[kind] = lst + [{k: v for k, v in d.items() if k != "board"}]
                    print("  moved %s %s to board %s" % ("person" if kind == "people" else "inbox note", d["id"], b.get("name")))
            for bid in docs:
                self.save_items(folders[bid], kind, docs[bid]["board"].get(kind, []))
            dest = os.path.join(self.dir, "backup", "%s-shared-%s" % (kind, datetime.datetime.now().strftime("%Y%m%d-%H%M%S")))
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            shutil.move(path, dest)
        self.cache.clear()

    # ---------- settings
    def load_settings(self):
        raw = self.read(self.settings)
        if raw is None:
            return {}, None
        try:
            d = json.loads(raw.decode("utf-8"))
            return (d if isinstance(d, dict) else {}), ver(raw)
        except (ValueError, UnicodeDecodeError):
            return {}, ver(raw)

    # ---------- the old json boards (before markdown): move them over once, keep a backup
    def migrate_json(self):
        olds = [n for n in sorted(os.listdir(self.boards)) if n.endswith(".json") and not n.startswith(".")]
        if not olds:
            return
        backup = os.path.join(self.dir, "backup", "json-" + datetime.datetime.now().strftime("%Y%m%d-%H%M%S"))
        for name in olds:
            path = os.path.join(self.boards, name)
            try:
                with open(path, "rb") as fh:
                    doc = json.loads(fh.read().decode("utf-8"))
                board, tasks = doc.get("board") or {}, doc.get("tasks") or []
                if not isinstance(board, dict) or not isinstance(tasks, list):
                    raise ValueError("not a board file")
            except (ValueError, UnicodeDecodeError, AttributeError) as e:
                print("  could not move %s to markdown (%s). it stays where it is." % (name, e))
                continue
            bid = safe_id(name[:-5])
            if bid not in self.folders():
                self.save_board(bid, board, tasks, None)
            os.makedirs(backup, exist_ok=True)
            shutil.move(path, os.path.join(backup, name))
            print("  moved board %s to markdown files (old json kept in %s)" % (name, os.path.relpath(backup, self.dir)))

    # ---------- INDEX.md: one short file an AI reads first
    def refresh_index(self, force=False):
        key = tuple(sorted(self.versions().items()))
        if not force and key == self.index_key:
            return
        self.index_key = key
        self.write(os.path.join(self.dir, "INDEX.md"), self.build_index().encode("utf-8"), only_if_changed=True)

    def build_index(self):
        now = int(time.time() * 1000)
        L = ["# work assistant index", "",
             "made by serve.py, rebuilt after every change. don't edit it: edit the card files.",
             "one line per card: [column] priority title (due) (later) people -> file. archived cards are only counted.",
             "a card's id is the part after -- in its file name. (later) = the person said not now, leave it alone.",
             "file paths are relative to this folder. AGENTS.md at the repo root explains the format.", ""]
        for bid, folder in sorted(self.folders().items(), key=lambda x: x[1]):
            doc, _ = self.load_board(bid, folder)
            if not doc or doc.get("error"):
                L += ["## board: %s (can't be read, fix board.md)" % os.path.basename(folder), ""]
                continue
            b = doc["board"]
            L.append("## board: %s  (%s/)" % (b.get("name"), b.get("folder")))
            arch, done_old = 0, []
            for col in COLUMNS:
                cards = [t for t in doc["tasks"] if t["status"] == col]
                live = []
                for t in cards:
                    archived = t.get("archived") is True or (
                        t.get("archived") is not False and col == "done" and isinstance(t.get("doneAt"), (int, float))
                        and now - t["doneAt"] > 7 * 864e5)
                    if archived:
                        arch += 1
                    else:
                        live.append(t)
                live.sort(key=lambda t: (t.get("rank") if isinstance(t.get("rank"), (int, float)) else 0))
                if col == "done" and len(live) > 15:
                    done_old, live = live[15:], live[:15]
                for t in live:
                    pr = " !high" if t.get("high") else " !medium" if t.get("med") else " !low" if t.get("low") else ""
                    due = " (due %s)" % t["due"] if t.get("due") else ""
                    ltr = " (later)" if t.get("later") is True and col != "done" else ""
                    ppl = " @" + " @".join(t["people"]) if t.get("people") else ""
                    L.append("- [%s]%s %s%s%s%s -> %s" % (COLUMN_NAMES[col], pr, t["title"], due, ltr, ppl,
                                                         t["file"][len(b["folder"]) + 1:]))
            extra = []
            if done_old:
                extra.append("%d more done cards" % len(done_old))
            if arch:
                extra.append("%d archived cards" % arch)
            if extra:
                L.append("- not listed: " + ", ".join(extra))
            people = sorted(b.get("people") or [], key=lambda p: str(p.get("name") or p["id"]).lower())
            if people:
                L.append("- people (people/): " + "; ".join("%s = %s%s" % (p["id"], p.get("name") or p["id"],
                         (", " + str(p["role"])) if p.get("role") else "") for p in people))
            n = len(b.get("inbox") or [])
            if n:
                L.append("- inbox (inbox/): %d unsorted note%s" % (n, "" if n == 1 else "s"))
            if doc.get("warnings"):
                L.append("- problems: " + "; ".join(doc["warnings"][:5]))
            L.append("")
        return "\n".join(L)


DATA_README = """# work assistant data

serve.py writes this folder every time you change something in the app.
read `INDEX.md` first: one line per card. the repo's `AGENTS.md` explains the format.

- `boards/<board>/board.md`: one board (name, settings, description)
- `boards/<board>/cards/<title>--<id>.md`: one card. frontmatter on top, the card's notes below
- `boards/<board>/people/<person-id>.md`: one person you work with on that board
- `boards/<board>/inbox/<id>.md`: one quick inbox note for that board, not sorted yet
- `boards/<board>/reports/`: what-i-did reports for that board. `reports/`: reports for all boards
- `settings.json`: app settings
- `trash/`: deleted cards and boards, in case you need one back
- `backup/`: old json boards and old shared people and inbox folders, kept after they moved

you, or an AI, can edit these files by hand. the app picks up changes within a few seconds.

## for AI helpers

the short version of the rules (the full ones: https://github.com/grpchatdstryr/work-assistant/blob/main/AGENTS.md):

- read `INDEX.md`, then only the card files you need. stay on the board you were given.
- `[[card id|card name]]` in a card is a link to another card on the same board.
- `@person-id` in a card's text names a person from that board's `people/` folder. add them to `people:` too.
- `later: true` means "not now": leave that card alone unless the person asks.
- new card: a new `.md` file in that board's `cards/` folder with `title:` and `status:`. leave out `rank`, it goes on top.
- moving a card: change `status` and delete its `rank:` line.
- your finished work goes to `review`, with a `## review` section. the person moves it to `done`.
- read a card before you start. update its `## handoff` and `next` before you stop, and add a line at the end of `## trail`.
- never delete files, never write secrets, never edit `INDEX.md`.
- write like a helpful teammate: short, plain, to the point.
  https://github.com/grpchatdstryr/work-assistant/blob/main/agents/writing.md
"""


# ---------- which version is this, and is there a newer one
def git_exe():
    """where git is, or "". a mac without the developer tools has a stand-in at /usr/bin/git that only pops up an
    install window, so that one counts as no git"""
    exe = shutil.which("git") or ""
    if exe == "/usr/bin/git" and sys.platform == "darwin":
        try:
            if subprocess.run(["/usr/bin/xcode-select", "-p"], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                              stderr=subprocess.DEVNULL, timeout=10).returncode:
                return ""
        except (OSError, subprocess.SubprocessError):
            return ""
    return exe


def git(*args):
    """a read-only git question about this folder. "" when there is no git here, or it can't say"""
    exe = git_exe() if os.path.exists(os.path.join(ROOT, ".git")) else ""
    if not exe:
        return ""
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    try:
        r = subprocess.run([exe, "-C", ROOT] + list(args), stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                           stderr=subprocess.DEVNULL, timeout=10, env=env)
    except (OSError, subprocess.SubprocessError):
        return ""
    return r.stdout.decode("utf-8", "replace").strip() if r.returncode == 0 else ""


def self_hash():
    try:
        with open(os.path.abspath(__file__), "rb") as f:
            return hashlib.sha256(f.read()).hexdigest()
    except OSError:
        return ""


STARTED = self_hash()


def my_version():
    """what this folder holds. every release is a git tag (v27.1.3: year, month, count), so: the last release in here, and how many
    changes came after it. version is "" when git doesn't know, commit is "" when nothing does. never a guess."""
    m = re.match(r"^v(\d+\.\d+\.\d+)-(\d+)-g([0-9a-f]{40})$",
                 git("describe", "--tags", "--long", "--abbrev=40", "--match", "v[0-9]*"))
    out = {"version": m.group(1) if m else "", "after": int(m.group(2)) if m else 0,
           "commit": m.group(3) if m else git("rev-parse", "HEAD"), "branch": "",
           "how": "git" if os.path.exists(os.path.join(ROOT, ".git")) else "zip"}
    if COMMIT_RE.match(out["commit"]):
        out["branch"] = git("rev-parse", "--abbrev-ref", "HEAD")
    else:
        out.update(commit=ZIP_COMMIT if out["how"] == "zip" and COMMIT_RE.match(ZIP_COMMIT) else "")
    out["restart"] = self_hash() != STARTED  # serve.py changed since it was started: the old one still runs
    return out


class NoAnswer(Exception):
    """github didn't answer. the word says why: nogit, offline, cert, busy or odd"""


def ask_github(url=REPO, wait=20):
    """the names github has (release tags, and main) and the commit of each: {"refs/tags/v0.2.13": "c853..."}.
    git asks over https, the way it would for a stranger: no login, no saved password, no question on the screen.
    git's own proxy and certificate settings do count, and it always checks that it's really github."""
    exe = git_exe()
    if not exe:
        raise NoAnswer("nogit")
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_") or k in ("GIT_SSL_CAINFO", "GIT_SSL_CAPATH")}
    env.update(LC_ALL="C", GIT_TERMINAL_PROMPT="0", GIT_ASKPASS="", SSH_ASKPASS="", GCM_INTERACTIVE="never",
               GIT_ALLOW_PROTOCOL=url.split(":")[0])
    conf = ["credential.helper=", "core.askPass=",
            "url.%s.insteadOf=%s" % (url, url),  # a setting that turns github links into ssh ones doesn't touch this one
            "http.%s.sslVerify=true" % url, "http.%s.extraHeader=" % url]
    cmd = [exe] + [x for c in conf for x in ("-c", c)] + ["ls-remote", "--", url, "refs/tags/v*", "refs/heads/main"]
    # git starts a helper that does the talking. the answers go to files, and both get stopped when it takes too long:
    # a pipe would stay open as long as the helper lives
    apart = {"creationflags": 0x08000000} if os.name == "nt" else {"start_new_session": True}  # no window, no terminal to ask in
    with tempfile.TemporaryFile() as out, tempfile.TemporaryFile() as err:
        try:
            p = subprocess.Popen(cmd, cwd=ROOT, stdin=subprocess.DEVNULL, stdout=out, stderr=err, env=env, **apart)
        except OSError:
            raise NoAnswer("nogit")
        try:
            code = p.wait(wait)
        except subprocess.TimeoutExpired:
            stop_all(p)
            raise NoAnswer("offline")
        out.seek(0)
        err.seek(0)
        said, why = out.read(1024 * 1024).decode("utf-8", "replace"), err.read(65536).decode("utf-8", "replace").lower()
    if code:
        for word, signs in (("cert", ("certificate", "schannel", "sec_e_", "crypt_e_", "ssl_connect")),
                            ("busy", ("error: 403", "error: 429")),
                            ("odd", ("returned error:", "not found", "could not read username", "authentication failed"))):
            if any(x in why for x in signs):
                raise NoAnswer(word)
        raise NoAnswer("offline")
    return {name: commit for commit, _, name in (line.partition("\t") for line in said.splitlines()) if COMMIT_RE.match(commit)}


def stop_all(p):
    """stop a program and what it started"""
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/F", "/T", "/PID", str(p.pid)], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                           stderr=subprocess.DEVNULL, timeout=10, creationflags=0x08000000)
        else:
            os.killpg(p.pid, signal.SIGKILL)
    except (OSError, subprocess.SubprocessError):
        pass
    p.kill()
    p.wait()


def check_updates(ask=ask_github):
    """only runs when the person presses "check for updates". state: newest, ahead, behind, or unknown (can't tell).
    the github build makes the tag and the release together, so the highest tag is the newest release.
    everything after that one question is worked out in this folder. what you have is never sent."""
    me = my_version()
    try:
        names = ask()
    except NoAnswer as e:
        return dict(me, error=str(e))
    tags = {}
    for name, commit in names.items():  # "^{}" is the commit a tag with a message points at. it wins over the tag itself
        m = re.match(r"^refs/tags/v(\d{1,9})\.(\d{1,9})\.(\d{1,9})(\^\{\})?$", name)
        if m and (m.group(4) or name + "^{}" not in names):
            tags[tuple(int(x) for x in m.group(1, 2, 3))] = commit
    if not tags:
        return dict(me, error="odd")
    word = lambda v: "%d.%d.%d" % v
    top = max(tags)
    tip, mine = tags[top], me["commit"]
    out = dict(me, newest=word(top), state="unknown", own=0)
    count = lambda *a: int(git("rev-list", "--count", *a) or 0)
    if me["version"] == out["newest"]:
        out.update(state="ahead" if me["after"] else "newest", own=me["after"])
    elif mine and mine == tip:
        out["state"] = "newest"
    elif mine and me["how"] == "git":
        if git("cat-file", "-t", tip) == "commit":  # the release is in this folder's history, or on another branch here
            has = git("merge-base", tip, mine) == tip
            out.update(state="ahead" if has else "behind", own=count(mine, "^" + tip))
        elif git("rev-parse", "--is-shallow-repository") == "false":  # git never saw it, so it can't be in what you have
            out["state"] = "behind"
    elif mine:  # a zip knows its commit, and nothing about the ones before it
        old = [v for v in tags if tags[v] == mine]
        if old:
            out.update(state="behind", version=word(max(old)))
        elif mine == names.get("refs/heads/main"):  # releases are made from main, so main has the newest one
            out["state"] = "newest"
    return out


class Handler(http.server.SimpleHTTPRequestHandler):
    store = None
    port = 0
    server_version = "work-assistant"
    sys_version = ""
    timeout = 30  # a request that never finishes is dropped
    # said here, because on windows other programs can change what python thinks these are, and then the page won't load
    extensions_map = {"": "application/octet-stream", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
                      ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon",
                      ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain; charset=utf-8"}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=APP, **kw)

    # ---------- safety checks
    def host_ok(self):
        host = (self.headers.get("Host") or "").lower()
        return host in ("127.0.0.1:%d" % self.port, "localhost:%d" % self.port)

    def origin_ok(self):
        origin = self.headers.get("Origin")
        if origin is None:
            return True
        return origin.lower() in ("http://127.0.0.1:%d" % self.port, "http://localhost:%d" % self.port)

    def send_json(self, code, obj):
        data = json.dumps(obj, ensure_ascii=False).encode("utf-8", "replace")
        try:
            self.send_response(code)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Cache-Control", "no-store")
            self.send_header(MARK, "1")
            self.end_headers()
            self.wfile.write(data)
        except ConnectionError:
            pass  # the page was closed or reloaded before the answer

    def read_body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > MAX_BODY:
            raise ValueError("body missing or too big")
        return json.loads(whole(self.rfile.read(n).decode("utf-8")))

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("X-Frame-Options", "DENY")
        if not getattr(self, "path", "").startswith("/api/"):
            self.send_header("Cache-Control", "no-cache")  # ask again each time, so a git pull never mixes old and new files
        super().end_headers()

    def log_message(self, fmt, *args):
        if "/api/versions" in (self.path or ""):
            return  # the app checks every few seconds, keep the window quiet
        sys.stderr.write("  %s\n" % (fmt % args))

    def guard(self):
        if not self.host_ok():
            self.send_error(403, "only http://127.0.0.1 or http://localhost")
            return False
        # the page says which folder it was opened on. started again with another --data? then nothing it still holds may land there
        want = self.headers.get(MARK + "-Folder")
        if want is not None and unquote(want) != self.store.dir:
            self.send_json(412, {"error": "the server uses another folder now", "data": self.store.dir})
            return False
        return True

    # ---------- static files
    def do_GET(self):
        if not self.guard():
            return
        path = unquote(urlsplit(self.path).path)
        if path == "/api/version" and self.headers.get(MARK) == "1":
            return self.send_json(200, my_version())
        if path.startswith("/api/"):
            return self.locked(self.api_get, path)
        if self.may_serve(path):
            return super().do_GET()

    def do_HEAD(self):
        if self.guard() and self.may_serve(unquote(urlsplit(self.path).path)):
            return super().do_HEAD()

    def may_serve(self, path):
        parts = [p for p in path.replace("\\", "/").split("/") if p]
        # no dotfiles (.git, .env), no server code, no data folder over http (any letter case: windows)
        if any(p.startswith(".") for p in parts) or (parts and parts[0].lower() in ("serve.py", "data", "__pycache__")) \
                or "\0" in path or (path != "/" and os.path.isdir(self.translate_path(path))):  # and no folder listings
            self.send_error(404)
            return False
        return True

    def locked(self, fn, *a):
        """one at a time. whatever goes wrong is an answer the app can show, and it tries a save again"""
        with LOCK:
            try:
                return fn(*a)
            except ValueError as e:
                code, msg = 400, str(e)
            except Exception as e:
                code, msg = 500, "%s: %s" % (type(e).__name__, e)
                sys.stderr.write("  %s\n" % msg)
        self.send_json(code, {"error": msg})

    def list_directory(self, path):
        self.send_error(404)
        return None

    # ---------- api: read
    def api_get(self, path):
        st = self.store
        if self.headers.get(MARK) != "1":
            return self.send_json(400, {"error": "missing %s header" % MARK})
        if path == "/api/settings":
            try:
                s, v = st.load_settings()
            except OSError:  # held by another program right now: start with the normal look
                s, v = {}, "?"
            fresh = v is None and not st.folders()
            return self.send_json(200, {"settings": s, "fresh": fresh, "data": st.dir})
        if path == "/api/versions":
            _, sv = st.load_settings()
            st.refresh_index()  # keeps INDEX.md current when an AI edits cards by hand
            return self.send_json(200, {"boards": st.versions(), "settings": sv})
        if path == "/api/boards":
            out = []
            for bid, folder in st.folders().items():
                doc, v = st.load_board(bid, folder)
                if doc is not None:
                    out.append({"id": bid, "doc": doc, "version": v})
            return self.send_json(200, {"boards": out})
        if path == "/api/trash":
            return self.send_json(200, {"boards": st.list_trash()})
        m = re.match(r"^/api/board/([^/]+)$", path)
        if m:
            if not ID_RE.match(m.group(1)):
                return self.send_json(400, {"error": "bad board id"})
            doc, v = st.load_board(m.group(1))
            if doc is None:
                return self.send_json(404, {"error": "no such board"})
            return self.send_json(200, {"id": m.group(1), "doc": doc, "version": v})
        return self.send_json(404, {"error": "unknown"})

    # ---------- api: write
    def write_guard(self):
        if not self.guard():
            return False
        if not self.origin_ok() or self.headers.get(MARK) != "1":
            self.send_json(403, {"error": "writes only from this app on this computer"})
            return False
        if self.command != "DELETE" and "application/json" not in (self.headers.get("Content-Type") or ""):
            self.send_json(415, {"error": "json only"})
            return False
        return True

    def do_PUT(self):
        if not self.write_guard():
            return
        try:
            self.body = self.read_body()  # before the lock, so a slow one doesn't hold up the rest
        except (ValueError, RecursionError) as e:
            return self.send_json(400, {"error": "bad request: %s" % str(e)[:200]})
        self.locked(self.put_locked, unquote(urlsplit(self.path).path))

    def body_json(self):
        return self.body

    def put_locked(self, path):
        st = self.store
        if path == "/api/settings":
            body = self.body_json()
            changes = body.get("set") if isinstance(body, dict) else None
            if not isinstance(changes, dict):
                raise ValueError("expected {set: {key: value}}")
            cur, _ = st.load_settings()
            for k, v in changes.items():
                if v is None:
                    cur.pop(str(k), None)
                else:
                    cur[str(k)] = str(v)
            data = dump_json(cur)
            st.write(st.settings, data)
            return self.send_json(200, {"version": ver(data)})
        m = re.match(r"^/api/board/([^/]+)$", path)
        if m:
            bid = m.group(1)
            if not ID_RE.match(bid):
                raise ValueError("bad board id")
            body = self.body_json()
            if not isinstance(body, dict) or not isinstance(body.get("tasks"), list) or not isinstance(body.get("board"), dict):
                raise ValueError("expected {board: {...}, tasks: [...]}")
            code, v = st.save_board(bid, body["board"], body["tasks"], self.headers.get("If-Match"))
            if code == 409:
                return self.send_json(409, {"error": "changed on disk", "version": v})
            return self.send_json(200, {"version": v, "files": st.last_files})
        if path == "/api/trash":  # put a deleted board back
            body = self.body_json()
            key = body.get("restore") if isinstance(body, dict) else None
            if not isinstance(key, str):
                raise ValueError("expected {restore: key}")
            code, out = st.restore_board(key)
            return self.send_json(code, {"id": out} if code == 200 else {"error": out})
        if path == "/api/report":
            body = self.body_json()
            name = slug(body.get("name") if isinstance(body, dict) else "", 80)
            text = body.get("text") if isinstance(body, dict) else None
            if not name or not isinstance(text, str):
                raise ValueError("expected {name, text}")
            folder = st.folders().get(str(body.get("board") or "")) if ID_RE.match(str(body.get("board") or "")) else None
            base = folder or st.dir  # one board's report goes in its folder, an all-boards report in data/reports/
            p = os.path.join(base, "reports", name + ".md")
            st.write(p, text.encode("utf-8"))
            return self.send_json(200, {"file": os.path.relpath(p, st.dir).replace(os.sep, "/")})
        return self.send_json(404, {"error": "unknown"})

    def do_DELETE(self):
        if not self.write_guard():
            return
        self.locked(self.delete_locked, unquote(urlsplit(self.path).path))

    def delete_locked(self, path):
        m = re.match(r"^/api/board/([^/]+)$", path)
        if not m:
            return self.send_json(404, {"error": "unknown"})
        if not ID_RE.match(m.group(1)):
            return self.send_json(400, {"error": "bad board id"})
        code, v = self.store.delete_board(m.group(1), self.headers.get("If-Match"))
        return self.send_json(code, {"version": None, "trash": v} if code == 200 else {"error": "changed on disk", "version": v})

    def do_POST(self):
        if urlsplit(self.path).path != "/api/update":
            return self.send_error(405)
        if self.write_guard():  # only this app may make it go online. no LOCK: saving goes on while github answers
            self.send_json(200, check_updates())


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"  # on windows this would let two servers share one port, each with its own folder


def main():
    for out in (sys.stdout, sys.stderr):
        if hasattr(out, "reconfigure"):
            out.reconfigure(errors="replace")  # a folder name the terminal can't show is no reason to stop
    ap = argparse.ArgumentParser(description="work assistant: serve the app and save everything as markdown files")
    ap.add_argument("--port", type=int, default=8765, help="port on 127.0.0.1 (default 8765)")
    ap.add_argument("--data", default=os.path.join(ROOT, "data"), help="folder for the files (default ./data)")
    a = ap.parse_args()

    sys.dont_write_bytecode = True
    Handler.store = Store(a.data)
    Handler.port = a.port
    try:
        httpd = Server(("127.0.0.1", a.port), Handler)
    except OSError as e:
        print("could not start on port %d: %s" % (a.port, e))
        print("is work assistant already running? stop that one first (ctrl c), or use another port: --port %d" % (a.port + 1))
        sys.exit(1)

    def keep_index_fresh():  # an AI may edit cards while the app is closed: rebuild INDEX.md every few seconds
        while True:
            time.sleep(5)
            try:
                with LOCK:
                    Handler.store.refresh_index()
            except Exception as e:  # never stop the server over this
                sys.stderr.write("  could not update INDEX.md: %s\n" % e)
    threading.Thread(target=keep_index_fresh, daemon=True).start()
    url = "http://127.0.0.1:%d/" % a.port
    print("work assistant is running at %s" % url)
    print("saving to %s" % Handler.store.dir)
    print("only this computer can open it. press ctrl c to stop.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nstopped.")


if __name__ == "__main__":
    main()
