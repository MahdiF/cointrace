#!/usr/bin/env -S uv run --script
# /// script
# dependencies = ["pillow"]
# ///
"""Rebuild the coin faces: images/coins/<id>.webp (round, 192px) and js/coins.js (each coin's brand color).

  uv run scripts/coin-faces.py          add faces for coins that are new to CoinGecko's top 250
  uv run scripts/coin-faces.py --all    redo every face

The site also works for a coin with no face here: js/enamel.js prepares it in the browser.
"""
import collections, colorsys, concurrent.futures, io, json, math, os, re, sys, urllib.request
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FACES, TABLE = os.path.join(ROOT, "images/coins"), os.path.join(ROOT, "js/coins.js")
API = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1"
N, K = 192, 4

# Brands whose real color the picker below misses.
COLOR = {"ripple": "#23292F", "stellar": "#16181C", "solana": "#9945FF", "litecoin": "#7F8388", "open-usd": "#3A0A24",
         "hyperliquid": "#0B3B34", "bittensor": "#16181C", "ethereum": "#627EEA"}
SQUARE = {"societe-generale-forge-eurcv"}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read()


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def hexed(c): return "#%02X%02X%02X" % tuple(int(v) for v in c)
def mean(ps): return tuple(sum(k) / len(ps) for k in zip(*ps))


def lum(c):
    f = lambda v: v / 255 / 12.92 if v / 255 <= .03928 else ((v / 255 + .055) / 1.055) ** 2.4
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2])


MASK = Image.new("L", (N * K, N * K), 0)
ImageDraw.Draw(MASK).ellipse((0, 0, N * K - 1, N * K - 1), fill=255)
MASK = MASK.resize((N, N), Image.LANCZOS)


def face(cid, raw):
    """One logo file in, one round face and its brand color out."""
    im = Image.open(io.BytesIO(raw)).convert("RGBA")
    im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 24 else 0).getbbox())
    n = max(im.size)
    sq = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    sq.paste(im, ((n - im.width) // 2, (n - im.height) // 2))
    im = sq.resize((N, N), Image.LANCZOS)
    A, P = im.getchannel("A").load(), im.load()

    ring = [(int(95.5 + 86 * math.cos(t * math.pi / 36)), int(95.5 + 86 * math.sin(t * math.pi / 36))) for t in range(72)]
    corners = sum(A[x, y] > 200 for x, y in ((4, 4), (187, 4), (4, 187), (187, 187)))
    cover = sum(A[x, y] > 200 for x, y in ring) / 72
    kind = "square" if corners >= 3 or cid in SQUARE else "disc" if cover > .93 else "glyph"

    px = [P[x, y][:3] for x in range(0, N, 3) for y in range(0, N, 3) if P[x, y][3] > 200]
    hues = collections.defaultdict(list)
    for p in px:
        h, s, v = colorsys.rgb_to_hsv(*[k / 255 for k in p])
        if s > .28 and v > .25: hues[int(h * 18)].append((s * v, p))
    color = "#1A1B1E"  # no hue to speak of: the site strikes it in plain steel
    if sum(map(len, hues.values())) / max(1, len(px)) > .05:
        top = sorted(max(hues.values(), key=lambda v: sum(a for a, _ in v)), reverse=True)
        color = hexed(mean([p for _, p in top[:max(4, len(top) // 2)]]))
    color = COLOR.get(cid, color)

    if kind == "glyph":  # a bare symbol: seat it on a plate it reads against
        out = Image.new("RGBA", (N, N), (255, 255, 255, 255) if lum(mean(px)) < .55 else (22, 24, 28, 255))
        g = im.resize((int(N * .70),) * 2, Image.LANCZOS)
        out.alpha_composite(g, ((N - g.width) // 2,) * 2)
    else:  # fill to the rim with its own edge color; symbols that are holes in the disc become white
        edge = mean([P[x, y][:3] for x, y in ring if A[x, y] > 200] or [mean(px)])
        out = Image.new("RGBA", (N, N), tuple(int(v) for v in edge) + (255,))
        inner = [A[x, y] < 128 for x in range(N) for y in range(N) if (x - 95.5) ** 2 + (y - 95.5) ** 2 < (N * .36) ** 2]
        if sum(inner) / len(inner) > .02:
            r = int(N * .06) if kind == "disc" else 0
            ImageDraw.Draw(out).ellipse((r, r, N - 1 - r, N - 1 - r), fill=(255, 255, 255, 255))
        out.alpha_composite(im)
    out.putalpha(MASK)
    out.save(os.path.join(FACES, cid + ".webp"), quality=90, method=6)
    return color


def main():
    os.makedirs(FACES, exist_ok=True)
    known = {}
    if os.path.exists(TABLE) and "--all" not in sys.argv:
        known = json.loads(re.search(r"\{.*\}", open(TABLE).read(), re.S).group())
        known = {k: v for k, v in known.items() if os.path.exists(os.path.join(FACES, k + ".webp"))}
    todo = [c for c in json.loads(get(API)) if c["id"] not in known and re.fullmatch(r"[a-z0-9._-]+", c["id"])]
    with concurrent.futures.ThreadPoolExecutor(12) as pool:
        raws = list(pool.map(lambda c: get(c["image"]), todo))
    for c, raw in zip(todo, raws):
        try: known[c["id"]] = face(c["id"], raw)
        except Exception as e: print("skipped", c["id"], e)
    rows = ",\n".join('  %s: "%s"' % (json.dumps(k), known[k]) for k in sorted(known))
    with open(TABLE, "w") as f:
        f.write("// Made by scripts/coin-faces.py: coins with a prepared face in images/coins, and each one's brand color.\n"
                "window.COINS = {\n" + rows + "\n};\n")
    print(len(todo), "added,", len(known), "faces")


main()
