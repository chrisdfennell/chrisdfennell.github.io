"""Draws the number badges of the GitHub profile (img/badges/*.svg) from data/stats.json.

They used to come from shields.io; GitHub's picture server often gave up waiting for it. These are
plain files on this site. The letters are Rajdhani outlines (tools/letters.json, made from the
site's own fonts by tools/letters.py), because a picture in a README can't load a font.
Runs right after tools/stats.py in the workflow, or by hand:

    python tools/badges.py
"""
import json
import os
import sys
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "img", "badges")
INK, FROND, BLOOM, DEEP, MIST = "#0E1C16", "#96C96E", "#F2C94C", "#4F9A50", "#CFD8C8"
# What Pickets is made of and runs on: (file, bold, beside it, color).
PICKETS = [("net", ".NET 8", "C#", FROND), ("wpf", "WPF", "desktop app", FROND), ("windows", "Windows", "10 & 11", BLOOM),
           ("arch", "x64 & ARM64", "PCs", BLOOM), ("license", "MIT", "license", DEEP)]
SMALL = ["Pickets", "LabbyTwo", "Skein", "lumina", "ballast-windows"]


def letters():
    with open(os.path.join(ROOT, "tools", "letters.json"), encoding="utf-8") as f:
        return json.load(f)


def write(font, text, x, baseline, size, color):
    """The text as one path, and where it ends."""
    k, d = size / font["em"], []
    for c in text:
        g = font["glyphs"][c]
        if g["d"]:
            d.append('<path transform="translate(%.2f %.2f) scale(%.5f %.5f)" d="%s"/>' % (x, baseline, k, -k, g["d"]))
        x += g["w"] * k
    return '<g fill="%s">%s</g>' % (color, "".join(d)), x


def badge(f, number, label, color, big):
    """A dark plate with a stem on its left, the number in color and what it counts beside it."""
    h, size, small, pad = (40, 27, 16.5, 15) if big else (24, 17, 13.5, 10)
    base = h / 2 + size * 0.325
    a, x = write(f["bold"], number, pad, base, size, color)
    b, x = write(f["semi"], label, x + (8 if big else 5), base - (0 if big else 0.4), small, MIST)
    w = round(x + pad - 2)
    r = 7 if big else 5
    number, label = escape(number), escape(label)
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" role="img" aria-label="%s %s">'
            '<title>%s %s</title><clipPath id="p"><rect width="%d" height="%d" rx="%d"/></clipPath>'
            '<g clip-path="url(#p)"><rect width="%d" height="%d" fill="%s"/><rect width="%s" height="%d" fill="%s"/></g>%s%s</svg>\n'
            % (w, h, w, h, number, label, number, label, w, h, r, w, h, INK, "5" if big else "3.5", h, color, a, b))


def all_badges(stats, f):
    n = "{:,}".format
    out = {"downloads": badge(f, n(stats["total"]), "downloads", FROND, True)}
    if stats.get("garmin_installs") is not None:
        g = n(stats["garmin_installs"]) + "+"
        out["garmin"] = badge(f, g, "Garmin installs", BLOOM, True)
        out["garmin-small"] = badge(f, g, "installs", BLOOM, False)
    if stats.get("pickets_stars") is not None:
        out["pickets-stars"] = badge(f, n(stats["pickets_stars"]), "Pickets stars", BLOOM, True)
    out["dtm-mods"] = badge(f, n(stats["dtm_repos"]), "DTM Mods repos", DEEP, True)
    for name in SMALL:
        if name in stats["repos"]:
            out[name.lower()] = badge(f, n(stats["repos"][name]), "downloads", FROND, False)
    for file, bold, beside, color in PICKETS:
        out["pickets-" + file] = badge(f, bold, beside, color, False)
    if stats.get("pickets_stars") is not None:
        out["pickets-stars-small"] = badge(f, n(stats["pickets_stars"]), "stars", BLOOM, False)
    now = stats.get("pickets") or {}
    if now.get("release"):
        out["pickets-release"] = badge(f, now["release"], "newest release", FROND, False)
    if now.get("issues") is not None:
        out["pickets-issues"] = badge(f, n(now["issues"]), "open issue" + ("" if now["issues"] == 1 else "s"), MIST, False)
    return out


def main():
    with open(os.path.join(ROOT, "data", "stats.json"), encoding="utf-8") as f:
        stats = json.load(f)
    os.makedirs(OUT, exist_ok=True)
    made = all_badges(stats, letters())   # a number that couldn't be counted keeps its last badge
    for name, svg in made.items():
        with open(os.path.join(OUT, name + ".svg"), "w", encoding="utf-8", newline="\n") as f:
            f.write(svg)
    print("%d badges" % len(made))
    return 0


if __name__ == "__main__":
    sys.exit(main())
