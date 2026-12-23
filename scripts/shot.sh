#!/bin/sh
# One headless Chrome at a time on this machine: every screenshot waits its turn here.
# scripts/shot.sh --url http://localhost:5199/ --size 1280x720 --wait 3000 --eval "game.stats" --shot out.png --log
exec flock "${TMPDIR:-/tmp}/planeteer-shot.lock" node "$(dirname "$0")/shot.mjs" "$@"
