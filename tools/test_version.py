#!/usr/bin/env python3
"""checks the release numbers: python3 tools/test_version.py"""
import sys

sys.dont_write_bytecode = True
import version as v

fails = []


def check(got, want, what):
    if got != want:
        fails.append("%s: %r, not %r" % (what, got, want))


nxt = lambda names, y=2027, m=1: v.word(v.next_number(names, y, m))
OLD = ["v0.2.9", "v0.2.13", "v0.2.18", "0.4.4"]
check(nxt(OLD), "27.1.1", "the first one")
check(nxt(OLD + ["v27.1.1"]), "27.1.2", "the second one this month")
check(nxt(OLD + ["v27.1.9", "v27.1.10", "v27.1.11"]), "27.1.12", "over ten")
check(nxt(OLD + ["v27.1.12"], m=2), "27.2.1", "a new month")
check(nxt(OLD + ["v27.12.3"], 2028, 1), "28.1.1", "a new year")
check(nxt(OLD + ["v27.1.1", "27.1.2"]), "27.1.3", "the plugin took one")
check(nxt(OLD + ["v27.1.2", "27.1.2"]), "27.1.3", "both had the same one")
check(nxt(OLD + ["v27.1.3-test.9", "nightly", "v27.1", "v27.1.4.1", "x27.1.8"]), "27.1.1", "only real release names count")
try:
    nxt(["v27.3.1"])
    fails.append("a number lower than the newest release must stop the build")
except SystemExit:
    pass

TAGS = {"v0.2.18": "old", "v27.1.1": "one"}
plan = lambda tags=TAGS, others=(), head="new", main=True, has=lambda c: True: v.plan(tags, others, head, main, 45, 2027, 1, has)
check(plan(), ("27.1.2", True, ""), "a merge to main is a release")
check(plan(others=["27.1.2"]), ("27.1.3", True, ""), "and skips the plugin's number")
check(plan(main=False), ("27.1.2-test.45", False, ""), "claude/daily is a test build")
check(plan(head="one")[:2], ("27.1.2-test.45", False), "the same code twice is not a second release")
check(plan(has=lambda c: c != "one")[:2], ("27.1.2-test.45", False), "older code never goes out over a newer release")
check(plan(tags={}), ("27.1.1", True, ""), "no releases yet")


def key(s):  # the order of semver, the one "update now" goes by: a name with a - ranks below the same one without
    a, _, b = s.partition("-test.")
    return tuple(int(x) for x in a.split(".")), not b, int(b or 0)


order = ["0.2.18", "27.1.1-test.20", "27.1.1", "27.1.2-test.21", "27.1.2-test.22", "27.1.2", "27.1.12", "27.2.1", "28.1.1"]
check(sorted(reversed(order), key=key), order, "every build ranks above the one before it")

print("FAILED\n" + "\n".join(fails) if fails else "ok")
sys.exit(1 if fails else 0)
