#!/usr/bin/env python3
"""make a single-file copy of the app: app/index.html with css/ and js/ put inline.

you don't need this to run the app. it's for places that want one html file,
like publishing it as a claude artifact or emailing it to yourself.

    python3 tools/onefile.py                 # writes work-assistant-onefile.html
    python3 tools/onefile.py out.html

the app/fonts/ folder still has to sit next to the file (it is written into app/) for the nice fonts.
python standard library only.
"""
import os
import re
import sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app")


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "work-assistant-onefile.html")
    with open(os.path.join(ROOT, "index.html"), encoding="utf-8") as f:
        html = f.read()

    def css(m):
        with open(os.path.join(ROOT, m.group(1)), encoding="utf-8") as f:
            return "<style>" + f.read().replace("url(../fonts/", "url(fonts/") + "</style>"

    def js(m):
        with open(os.path.join(ROOT, m.group(1)), encoding="utf-8") as f:
            return "<script>\n" + f.read().replace("</script", "<\\/script") + "</script>"

    html = re.sub(r'<link rel="stylesheet" href="(css/[a-z0-9_-]+\.css)">', lambda m: css(m), html)
    html = re.sub(r'<script src="(js/[a-z0-9_-]+\.js)"></script>', lambda m: js(m), html)
    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    print("wrote " + out)


if __name__ == "__main__":
    main()
