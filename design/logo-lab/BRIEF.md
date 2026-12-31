# Cointrace logo lab: shared brief

Five new logo options for **Cointrace** (cointrace.cloco.bz), a one-page crypto price tracker. The owner just picked the
site's new design, **Enamel**, and asked for "a few options for updating the logo". Mockups only.

## Product facts (never invent claims)
- Shows the top 100 coins by market cap in USD; no accounts, no ads, almost no words.
- **Enamel**, the design the logo will live in: `../recognition-lab/variants/01-enamel.html` (READ-ONLY). Each coin is a
  physical disc: its real full-color logo as the face, a milled rim in its own color, one crisp offset disc behind it (the
  trace it casts), light from the top left. Tap a coin and it flips over to show its week as a line, plus its numbers.
  A starred coin's trace turns cyan.
- Its palette. Light: ground `#eae3d6` (warm putty), ink `#1f1c18`, second ink `#5e564b`. Dark: ground `#22211f`, ink
  `#f5f1ea`. Brand cyan `#78e9ff`, the same in both themes. Its one typeface: **Gabarito** (Google Fonts, 400 to 800).
- The name is exactly **Cointrace**: one word, capital C. No tagline.
- The header is quiet: the mark at 32px beside the name at 25px. A hundred loud coin logos sit right below it, so **the
  mark must not look like one more coin in the tray**, and it needs only two colors.

## Today's logo (the thing to beat): `assets/current.png`, `assets/cointrace_logo.svg`
Two flat overlapping discs: a black one in front, a cyan `#78e9ff` one behind it, offset down and right: a coin and the
trace it leaves. In the wordmark that pair is the dot of the i in a heavy black script. **Why the mark works:** two solid
shapes, two flat colors, no thin strokes, clear at 16px, and it says the name. **Its weaknesses:** it could belong to
anyone (a generic pair of circles), the front disc is a blank, and the script fights the new design's geometric type.
Borrow the principle (few solid shapes, a literal idea of coin + trace). Unless your direction says so, not the form.

## The specimen sheet (build ALL of it, in this order)
The only prose is one rationale line under the hero, at most 20 words; every other text is a label of at most 4 words. A
specimen from a top identity studio, not a landing page. Use Enamel's ground, inks and Gabarito.
1. **HERO**: the mark at about 200px, nothing competing (it may animate, see Motion).
2. **LOCKUP**: mark + "Cointrace" wordmark, large, on the light ground and on the dark one. Optically aligned and sized
   (cap height, not bounding boxes). The wordmark is part of the design: draw or adjust Gabarito's letters where your
   idea calls for it, and say how it is spaced.
3. **SIZE LADDER**: 128 / 64 / 32 / 24 / 16 px on one baseline, labeled, static. A two-size system shows both forms.
4. **FAVICON TEST**: 16px and 32px in realistic browser-tab chips on a LIGHT strip and a DARK strip. Class the strips
   `strip light` and `strip dark`, each chip `tab` (a pixel checker finds them by these names). If the mark has strokes or
   gaps, print the effective device px of the thinnest one.
5. **APP ICON**: on a light and a dark home-screen tile, at about 60px and 120px, with real margins.
6. **REVERSED**: white out of a solid brand tile, white on near-black, one color black on white. One-color versions must
   still say the idea without cyan.
7. **IN CONTEXT**: Enamel's real header at true scale (mark 32px, name 25px, search slot, icons) with one row of six coins
   under it, light and dark, plus the same on a phone. Real coin faces: `../assets/{bitcoin,ethereum,solana,dogecoin,
   ripple,cardano,chainlink,litecoin}.webp` (round 192px faces). Copy Enamel's coin CSS closely enough to be honest.
8. **CONSTRUCTION**: the mark over its geometric grid in a hairline, behind an in-page toggle button.

## The mark contract
1. **One JS builder draws the mark from one `params` object** at the top of the script, a comment per entry: every radius,
   weight, gap, angle and count is a named param. That one builder feeds EVERY instance on the page.
2. **Unique element ids per instance** (clipPaths, masks, gradients): suffix with a counter.
3. **Small sizes are designed states, not scaled ones**: an honest redrawn small form where the mark needs one, shown in
   the ladder. Below about 20px, fewer elements beats thicker ones.
4. Set stroke and fill from JS or CSS, never `var()` in an SVG presentation attribute. Prefer solid shapes to strokes.
5. The kept mark becomes two files in flat color, so: no filters, blurs, shadows or raster images inside the mark.
6. Self-contained HTML, CSS and JS inline; Gabarito by Google Fonts `<link>`; no frameworks. Every visual value a CSS
   custom property. Responsive 390 to 1600px with no horizontal scroll (`overflow-x: clip` on body). No console errors.
   Targets at least 44px. Never auto-focus. A small floating pill covers the bottom center 72px: keep it clear.
7. A mark class that sets `color` on itself overrides the tile's color and vanishes when reversed: check the reversed tiles.

## The favicon spec (measured)
1.0px at 16px is the failure zone: it splits across two pixel rows and renders gray. Floor 1.25px, target 1.40px for any
stroke AND any gap at 16px. Dark tab strips need more weight than light, or a lifted color. Black on a dark strip
disappears: the front shape turns light there. The most important test of all is the 16px favicon on BOTH strips.

## Motion (hero only)
Idle about 4s, ONE movement of about 1.4s, settle on the designed still form. Calm; a logo, never a spinner. Paint one
frame at init even when `document.hidden`; pause while hidden; clamp any per-frame time step to 50ms; one static frame
under `prefers-reduced-motion`. Easing `cubic-bezier(0.77, 0, 0.175, 1)` for travel, `cubic-bezier(0.23, 1, 0.32, 1)` for
settling. Presses answer with `scale(0.97)` over 160ms. The rest of the page is still.

## It must NOT read as
a generic pair of circles or a Venn diagram · Mastercard · a Bitcoin or "B" coin · a dollar sign · a stock-app arrow or a
bar chart · a pie chart · a moon or eclipse · a toggle switch · a record or CD · a wifi/RSS icon · a map pin · an eye ·
the Copilot, Circle or Coinbase "C". Defeat these by structure, not by explanation.

## Work rules
Write ONLY your one file in `variants/`. No other file in the repo, no git, no servers, no browser tools. DO look at your
work before you finish: run headless Chrome from Bash and read the PNG, writing only inside your own scratch folder
`<scratch>/logo-NN/` (NN = your number):
`"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --mute-audio --hide-scrollbars
--allow-file-access-from-files --user-data-dir=<your folder>/chrome --screenshot=<your folder>/a.png
--window-size=1440,3600 --virtual-time-budget=4000 file://<your file>`. Look at 1440 and 390 wide, and crop and enlarge
the real 16px chips (Python PIL is installed). Iterate on the DRAWING at least three times: most first drawings of a mark
are merely acceptable. Judged by a product designer with a sharp eye who flips between all five.

Final message, five bullets: the mark in one line · its two axes, 2 to 4 words each · when it wins (one line) · its cost
(one honest line) · anything unfinished or any misreading you still see at 16px.
