"""Makes tools/letters.json: outlines of the letters the badges use, from fonts/*.woff2. Only needed
again for another font or other letters. Needs: pip install fonttools brotli"""
import json
import os

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USED = {"bold": ("rajdhani-700.woff2", "0123456789,+.& ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_#/()"),
        "semi": ("rajdhani-600.woff2", " ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-&#")}
out = {}
for name, (file, chars) in USED.items():
    font = TTFont(os.path.join(ROOT, "fonts", file))
    glyphs, cmap, one = font.getGlyphSet(), font.getBestCmap(), {}
    for c in chars:
        pen = SVGPathPen(glyphs, ntos=lambda v: "%g" % round(v))
        g = glyphs[cmap[ord(c)]]
        g.draw(pen)
        one[c] = {"w": g.width, "d": pen.getCommands()}
    out[name] = {"em": font["head"].unitsPerEm, "glyphs": one}
with open(os.path.join(ROOT, "tools", "letters.json"), "w", encoding="utf-8", newline="\n") as f:
    json.dump(out, f, indent=0, sort_keys=True)
    f.write("\n")
