#!/usr/bin/env python3
"""the number of the next release: year.month.count, like 27.1.3 = the third release of january 2027.

    python3 tools/version.py         show the next number
    python3 tools/version.py build   what the mac app workflow asks: this build's number, and if it may be a release

nobody sets the number. it's worked out from the release tags github already has, so it can't be forgotten or used twice.
the app and the obsidian plugin share one count: a release of only one takes the next number, and the other skips it.
releasing both? the app first, then give the plugin the same number. the month is the month in UTC.
a test build is the next number with -test and the build's own count: 27.1.3-test.45. that ranks below 27.1.3,
so "update now" still offers the real one."""
import os
import re
import subprocess
import sys
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PLUGIN = "https://github.com/grpchatdstryr/work-assistant-obsidian.git"  # public, so no login
NAME = re.compile(r"^v?(\d{1,9})\.(\d{1,9})\.(\d{1,9})$")  # v27.1.3 here, 27.1.3 in the plugin (obsidian wants it without the v)


def num(name):
    m = NAME.match(name)
    return tuple(int(x) for x in m.groups()) if m else None


def word(v):
    return "%d.%d.%d" % v


def next_number(names, year, month):
    """one more than this month's highest. names: every release tag, of the app and the plugin"""
    used = [v for v in map(num, names) if v]
    v = (year % 100, month, 1 + max([x[2] for x in used if x[:2] == (year % 100, month)] or [0]))
    if used and max(used) > v:
        raise SystemExit("%s is out already, and that's higher than %s. is the clock right?" % (word(max(used)), word(v)))
    return v


def plan(mine, others, head, main, run, year, month, has):
    """(number, is it a release, why not). mine: {tag: commit} of the app, others: the plugin's tags,
    has(commit): is that commit in what's being built"""
    nxt = word(next_number(list(mine) + list(others), year, month))
    test = "%s-test.%d" % (nxt, run)
    if not main:
        return test, False, ""
    done = {num(t): c for t, c in mine.items() if num(t)}
    if head in done.values():
        return test, False, "this exact code is out already, as %s" % word(max(v for v in done if done[v] == head))
    if done and not has(done[max(done)]):
        return test, False, "%s is newer than this code, so this can't go out on top of it" % word(max(done))
    return nxt, True, ""


def git(*args, cwd=ROOT):
    return subprocess.run(("git",) + args, cwd=cwd, capture_output=True, text=True, timeout=60,
                          env=dict(os.environ, GIT_TERMINAL_PROMPT="0"))


def app_tags():
    """{tag: commit}. a tag with a message points at a commit too, that's the first of the two"""
    r = git("for-each-ref", "refs/tags", "--format=%(refname:strip=2) %(*objectname) %(objectname)")
    if r.returncode:
        raise SystemExit("git can't read the tags here: " + r.stderr.strip())
    return {x.split()[0]: x.split()[1] for x in r.stdout.splitlines()}


def plugin_tags():
    """the plugin's tags, or None when github doesn't answer"""
    try:
        r = git("ls-remote", "--tags", "--refs", "--", PLUGIN, cwd=os.sep)  # from outside, so this repo's login isn't sent along
    except (OSError, subprocess.SubprocessError):
        return None
    return None if r.returncode else [x.split("refs/tags/", 1)[1] for x in r.stdout.splitlines() if "refs/tags/" in x]


def main(args):
    now, tags, others = time.gmtime(), app_tags(), plugin_tags()
    say = "::warning::" if args[:1] == ["build"] else ""
    if others is None:
        print(say + "couldn't read the plugin's releases, so only the app's are counted", file=sys.stderr)
    if args[:1] != ["build"]:
        print(word(next_number(list(tags) + (others or []), now.tm_year, now.tm_mon)))
        return
    v, release, why = plan(tags, others or [], git("rev-parse", "HEAD").stdout.strip(), os.environ.get("GITHUB_REF") == "refs/heads/main",
                           int(os.environ.get("GITHUB_RUN_NUMBER") or 0), now.tm_year, now.tm_mon,
                           lambda c: git("merge-base", "--is-ancestor", c, "HEAD").returncode == 0)
    if why:
        print("::warning::no release from this build: " + why, file=sys.stderr)
    print("v=%s\nrelease=%s" % (v, "true" if release else "false"))


if __name__ == "__main__":
    main(sys.argv[1:])
