#!/usr/bin/env bash
# Renders the Discord brand art to PNG at 2x with headless Microsoft Edge (Windows, Git Bash).
#   bash tools/discord/brand/render.sh
set -euo pipefail
cd "$(dirname "$0")"
edge="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"

render() { # name width height
  "$edge" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --user-data-dir="$(cygpath -w "${TMPDIR:-/tmp}/tg-edge-render")" --virtual-time-budget=5000 --window-size="$2,$3" \
    --screenshot="$(cygpath -w "$PWD/$1.png")" "file:///$(cygpath -m "$PWD/$1.html")"
}

render banner 960 540
render invite-splash 960 540
