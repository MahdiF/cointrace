#!/bin/bash
# Ship the site to cointrace.cloco.bz (Caddy on the box). Only a clean, pushed HEAD ships.
set -euo pipefail
cd "$(dirname "$0")/.."
HOST=cointrace.cloco.bz
FILES=(index.html js style images favicons)   # an allowlist: nothing else in the repo is ever public

REMOTE=$(git remote get-url origin)
echo "$REMOTE $(git branch --show-current) $(git rev-parse --short HEAD)"
case "$REMOTE" in *MahdiF/cointrace*) ;; *) echo "FAIL: wrong repo"; exit 1;; esac
[ -z "$(git status --porcelain)" ] || { echo "FAIL: the working tree is dirty; commit first"; exit 1; }
git fetch -q
[ "$(git rev-parse HEAD)" = "$(git rev-parse '@{u}')" ] || { echo "FAIL: HEAD is not its pushed branch; push or pull first"; exit 1; }

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
git archive HEAD "${FILES[@]}" | tar -x -C "$TMP"
rsync -az --delete --exclude .DS_Store --exclude '._*' "$TMP"/ cloco:/srv/caddy/sites/cointrace/

# --resolve: a Mac that looked the name up too early caches "no such host" for a while.
IP=$(dig +short "$HOST" @1.1.1.1 | grep -E '^[0-9]' | head -1)
code() { curl -s -m 20 --resolve "$HOST:443:$IP" -o /dev/null -w '%{http_code}' "https://$HOST$1"; }
for p in / /js/habibi.js /js/coins.js /style/main.css /images/coins/bitcoin.webp /images/share.png /favicons/icon-light.png; do [ "$(code $p)" = 200 ] || { echo "FAIL: $p"; exit 1; }; done
for p in /.git/config /CLAUDE.md; do [ "$(code $p)" = 404 ] || { echo "FAIL: $p is public"; exit 1; }; done
echo "Live: https://$HOST (the page itself can stay cached for up to 5 minutes)"
