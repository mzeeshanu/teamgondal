#!/usr/bin/env bash
# Renders the Discord brand art to PNG at 2x with headless Microsoft Edge (Windows, Git Bash).
#   bash tools/discord/brand/render.sh
set -euo pipefail
cd "$(dirname "$0")"
edge="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"

render() { # source.html output.png width height scale [#hash]
  rm -f "$2"
  "$edge" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor="$5" \
    --user-data-dir="$(cygpath -w "${TMPDIR:-/tmp}/tg-edge-render")" --virtual-time-budget=5000 --window-size="$3,$4" \
    --screenshot="$(cygpath -w "$2")" "file:///$(cygpath -m "$PWD/$1")${6:-}"
  # Edge can hand off to a background process and return before the file is written.
  for _ in $(seq 1 60); do [ -s "$2" ] && break; sleep 0.5; done
  [ -s "$2" ] || { echo "render failed: $2" >&2; exit 1; }
  sleep 1
  echo "rendered $2"
}

render banner.html "$PWD/banner.png" 960 540 2
render invite-splash.html "$PWD/invite-splash.png" 960 540 2

# The website's social preview (Open Graph and Twitter), 1200x630.
web=../../../apps/web/src/app
render banner.html "$(cd "$web" && pwd)/opengraph-image.png" 960 504 1.25 "#og"
cp "$web/opengraph-image.png" "$web/twitter-image.png"
