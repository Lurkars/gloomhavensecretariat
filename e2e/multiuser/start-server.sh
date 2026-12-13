#!/usr/bin/env bash
# Starts a throwaway public ghs-server for the multi-user tests, its home folder is a fresh temp folder.
#
#   start-server.sh PORT [RELEASE]   RELEASE: tag of a released server (e.g. v1.4.0), otherwise the jar below
#   GHS_SERVER_JAR  ghs-server jar (default: newest local build in ../ghs-server/target, otherwise the latest release)
#   GHS_JAVA        java 17+ binary (default: java)
set -euo pipefail

PORT="$1"
RELEASE="${2:-}"
CACHE="node_modules/.cache/ghs-server"

download() {
  local jar="$CACHE/$(basename "$1")"
  if [ ! -f "$jar" ]; then
    mkdir -p "$CACHE"
    curl -fsSL -o "$jar.tmp" "$1" && mv "$jar.tmp" "$jar"
  fi
  echo "$jar"
}

if [ -n "$RELEASE" ]; then
  JAR="$(download "https://github.com/Lurkars/ghs-server/releases/download/$RELEASE/ghs-server-$RELEASE.jar")"
else
  JAR="${GHS_SERVER_JAR:-$(ls -t ../ghs-server/target/ghs-server-v*.jar 2>/dev/null | grep -v -- '-sources\|-javadoc' | head -1 || true)}"
  if [ -z "$JAR" ]; then
    JAR="$(download "$(curl -fsSL https://api.github.com/repos/Lurkars/ghs-server/releases/latest |
      grep -o '"browser_download_url": *"[^"]*/ghs-server-v[^"/-]*\.jar"' | grep -o 'https://[^"]*')")"
  fi
fi
echo "ghs-server: $JAR" >&2

HOME_DIR="$(mktemp -d -t ghs-e2e-XXXXXX)"
mkdir -p "$HOME_DIR/.ghs"
cat > "$HOME_DIR/.ghs/application.properties" <<PROPERTIES
server.port=$PORT
ghs-server.public=true
ghs-server.gameCodesDump=false
ghs-server.lastestClientOnStartup=false
ghs-server.checkOnStartup=false
ghs-server.defaultClientSettings=false
management.server.port=-1
PROPERTIES
trap 'rm -rf "$HOME_DIR"' EXIT

"${GHS_JAVA:-java}" -Duser.home="$HOME_DIR" -Djava.awt.headless=true -jar "$JAR"
