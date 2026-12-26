# Cointrace redesign lab: shared brief

Five divergent directions for one app screen. Mockups only; the winner gets rebuilt for real in the site.

## The product (checked against `js/habibi.js`, 2026-12-26)

- **Cointrace**: a static, one-page crypto price tracker. No accounts, no ads. It is a tool, not a landing page:
  **no hero, no tagline, no CTA, no feature sections, no testimonials.** The coins are the page.
- Shows the **top 100 coins by market cap**, in USD, from CoinGecko.
- Per coin: rank, name, symbol, price, 24h change %, and on demand market cap, 24h volume, circulating supply.
- **Search** by name or symbol ( `/` focuses it, Esc clears it).
- **Favorites**: star a coin, filter to starred only.
- **Light and dark theme**, following the system, with a toggle.
- Prices refresh every 60 seconds; the page shows how fresh they are.

## Text budget (the client's explicit ask: "minimal amount of text")

- All fixed interface copy together, coin data aside: **at most 12 visible words**. The name "Cointrace" counts.
- No headings that explain, no instructions, no captions, no footer sentence. Icons with `aria-label`s instead of labels.
- Freshness is shown as a clock time from the data's newest `last_updated` (or a mark), never a sentence.
- Never fake movement: this is a still snapshot, so don't invent ticking prices or a "live" claim.

## Data (use this, never a live API: the viewer loads all five at once)

`fetch('../assets/coins.json')` → array of 100, sorted by rank:
`{id, symbol, name, image, current_price, market_cap, market_cap_rank, total_volume, high_24h, low_24h, price_change_percentage_24h, circulating_supply, last_updated, spark}`
- `image` is a ready relative path to a ~50px local logo (`../assets/coins/…`): never draw it larger than ~36 CSS px.
- `spark` is 42 points covering the last 7 days, oldest first.
- Real extremes to survive: prices from $0.00000131 to $49,289; 24h change from -14.47% to +10.82%, many near 0
  (stablecoins); names up to "Invesco Short Duration US Government Securities Fund"; only 30 of 100 are up today;
  Bitcoin's market cap dwarfs the rest (use a sqrt or log scale where size encodes it).
- Price format: ≥1000 no decimals with commas; 1 to 1000 two decimals; 0.01 to 1 four decimals; below that enough
  digits to show 3 significant figures, never scientific notation. Big numbers compact ($992B). Tabular figures.
- Change always carries a sign and a shape or position, never color alone. Use a true minus sign (−).

## Brand DNA (required in every direction)

The mark is **two overlapping discs**: a black disc in front, a cyan `#78E9FF` disc behind it, offset down and to the
right. A coin and the trace it leaves. See `assets/cointrace_logo.svg` (a script wordmark whose i-dot is that mark).
Every direction uses the two-disc mark as its logo and carries the idea into the design somewhere real. Cyan `#78E9FF`
appears in every direction, at whatever volume the direction calls for. In dark theme the front disc turns light.
The product name is "Cointrace", one word, capital C.

## Required behavior (all must really work)

1. All 100 coins reachable. 2. Search filters live, with a wordless or two-word empty state. 3. Star toggles and a
starred-only filter, saved in `localStorage` under `cointrace-lab-favs`. 4. Theme toggle, saved under a key unique to
your file; both themes fully designed, not an inversion. 5. Opening a coin reveals market cap, volume, supply and its
7-day trace. 6. Deep state isn't needed.

## The contract

**The file.** ONE self-contained HTML file in `variants/`: CSS and JS inline, no frameworks, no CDN JS. Fonts may load
from Google Fonts or Fontshare `<link>`. Other assets only by relative path inside the lab (`../assets/…`). Every visual
decision (colors, type, spacing, radii) is a CSS custom property on `:root`, used through `var()`.

**Floors.** Generous whitespace. Responsive 390 → 1600px with **no horizontal scroll at any width** (`overflow-x: clip`
on body). Text contrast AA in both themes. Targets ≥44px, inputs ≥16px font. Keyboard-accessible with a visible,
designed focus ring. No console errors. Insert coin names with `textContent`. The viewer shows a small floating pill at
the bottom center: keep essential fixed controls out of the bottom 72px. Phone is a first-class layout, not a squeeze:
nothing may depend on hover.

**Keys.** The viewer owns ← → 1-6 R H. Don't bind them outside a focused text field. Never auto-focus anything.

**Canvas.** If you use it: paint one frame at init even when `document.hidden`, handle devicePixelRatio, pause while
hidden, one static frame under reduced motion, and keep an accessible DOM list of the same coins (real buttons).

**Motion.** Every press answers: `:active` → `scale(0.97)` over 160ms. Enter/exit on `cubic-bezier(0.23, 1, 0.32, 1)`;
travel across the screen on `cubic-bezier(0.77, 0, 0.175, 1)`; never `ease-in`. UI under 300ms, exits faster than
entries. Animate `transform` and `opacity` (SVG stroke drawing is fine). At most one kinetic moment, tied to the brand,
played once, under 1.2s, and the page is readable before it ends. Hovers behind `@media (hover: hover) and (pointer:
fine)`. Reduced motion keeps fades, drops movement.

## Quality bar

Judged by a product designer with a sharp eye who flips between all five full screen. It must feel like a finished
product from a top studio: exact alignment, considered spacing at every width, real empty/open/focus states. No emoji,
no stock gradients, no glass cards, no purple, no generic dashboard. Take the direction's one idea all the way.
