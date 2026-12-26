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

```
js/habibi.js    - All application logic (API calls, DOM manipulation, formatting)
style/main.css  - Styling with responsive grid (5/2/1 columns by viewport)
index.html      - Entry point with Google Analytics integration
```

### Data Flow

1. `init()` sets the theme, loads favorites, then calls `fetchData()`
2. `fetchData()` shows cached coins first, then calls CoinGecko (`/api/v3/coins/markets`, top 100 by market cap, USD)
3. `loadCoins()` / `addCurrency()` build one card per coin; `refreshData()` updates them every 60 seconds
4. A 429 backs off (5 s, doubling to 5 min) and keeps showing cached prices

## Deploy

`bash scripts/deploy.sh` ships `index.html`, `js`, `style`, `images` and `favicons` from a clean, pushed `HEAD` to the
box (static files behind Caddy). `git push` does not deploy.

## External Services

- **CoinGecko API v3** - prices (no key; rate limited)
- **Google Analytics** - configured in index.html
