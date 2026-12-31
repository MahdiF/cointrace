# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Cointrace is a static cryptocurrency price tracker website. No build system, no frameworks - just vanilla HTML, CSS, and JavaScript.

**Live site:** https://cointrace.cloco.bz (since 2026-12-26; cointrace.co 301s here until its registration lapses on 2027-01-01)

## Development

Since this is a static site with no build process:
- Open `index.html` directly in a browser, or
- Use any local server (e.g., `python3 -m http.server 8000`)

No npm, no dependencies, no compilation required.

## Architecture

The design is **Enamel**: every coin is a physical disc, its real logo as the face, that flips over to show its week and
numbers. Explored in `design/recognition-lab/` (variant 1); `design/` never ships.

```
index.html            - Markup, theme set before paint
js/habibi.js          - All logic: prices, coins, search, stars, the flip
js/coins.js           - Generated: which coins have a prepared face, and each one's brand color
images/coins/*.webp   - Generated: round 192px logo faces for the top 250
style/main.css        - Everything visual, as custom properties on :root; every coin measure hangs off --d
favicons/             - The logo as icons: one tab icon per theme, home-screen icons, the manifest
images/share.png      - The sharing image (source: design/logo-lab/kept/share.html, 1200x630)
scripts/coin-faces.py - Rebuilds the two generated parts (`uv run scripts/coin-faces.py` adds new coins)
```

**When `js/` or `style/` changes, raise its `?v=` in `index.html`**, or browsers and Cloudflare keep the old file.

The logo is **Flip** (`design/logo-lab/`, variant 2): `kept/mark.svg` from 32px up, `kept/mark-small.svg` below. The
header holds the same paths inline. The page has exactly one tab icon link, made by the script in `<head>` and repointed by
`js/habibi.js` when the theme changes; don't add another.

### Data flow (bottom of `js/habibi.js`)

1. Cached coins show at once; with no cache, 24 empty traces wait
2. `refresh()` asks CoinGecko (`/api/v3/coins/markets`, top 100, USD) every 60 seconds while the tab is visible; the
   7-day prices (`sparkline=true`, the heavy part) only every 30 minutes
3. `show()` updates numbers in place. Coins change order only on load or when the tab comes back, never under a finger
4. Any failure, CoinGecko's 429 included, waits 5 s, doubling to 5 min, and keeps the
   last prices up with a dot beside the time
5. A coin with no prepared face gets one drawn in the browser by `strike()`

Saved in the browser: `cointrace-favorites`, `cointrace-theme`, `cointrace-cache`.

## Deploy

`bash scripts/deploy.sh` ships `index.html`, `js`, `style`, `images` and `favicons` from a clean, pushed `HEAD` to the
box (static files behind Caddy). `git push` does not deploy.

## External Services

- **CoinGecko API v3** - prices (no key; rate limited; the footer credit is required)
- No analytics: the old Google tag (dead since 2023) was removed on 2026-12-31
