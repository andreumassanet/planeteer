#!/bin/sh
# Paints the title picture, layer by layer, with the running game: `pnpm dev`, then scripts/build-title.sh [url].
# Writes public/title/{far,near,plane}.webp.
cd "$(dirname "$0")/.." || exit 1
mkdir -p public/title
scripts/shot.sh --url "${1:-http://localhost:5173}/?at=37.8206,-122.457,60,265,19.1" --size 1600x900 --timeout 100000 --wait 2500 \
  --eval "game.ready()" --eval "$(cat scripts/title.js)" --eval "title.far()" --eval "title.near()" --eval "title.plane()" | grep '^"UklGR' | {
  for name in far near plane; do IFS= read -r line && printf '%s' "$line" | tr -d '"' | base64 -d > "public/title/$name.webp"; done
}
ls -l public/title
