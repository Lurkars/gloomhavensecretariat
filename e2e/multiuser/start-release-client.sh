#!/usr/bin/env bash
# Serves a released web client for the compatibility tests.
#
#   start-release-client.sh PORT RELEASE   RELEASE: tag of a released client (e.g. v1.4.0)
set -euo pipefail

PORT="$1"
RELEASE="$2"
DIR="node_modules/.cache/ghs-client/$RELEASE"

if [ ! -f "$DIR/index.html" ]; then
  mkdir -p "$DIR"
  curl -fsSL -o "$DIR.zip" "https://github.com/Lurkars/gloomhavensecretariat/releases/download/$RELEASE/gloomhavensecretariat-$RELEASE.zip"
  unzip -q -o "$DIR.zip" -d "$DIR"
  rm "$DIR.zip"
fi
echo "ghs client: $DIR" >&2

exec python3 -m http.server "$PORT" --bind 127.0.0.1 --directory "$DIR"
