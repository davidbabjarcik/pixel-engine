#!/bin/bash
# Zbalí prenosné verzie pre Windows a Mac s pribaleným Node.js (nič netreba inštalovať).
# Použitie: tools/package.sh [verzia-node]   výstup: dist/pixel-engine-<verzia>-win.zip, -mac.zip
set -euo pipefail
cd "$(dirname "$0")/.."
NODEV="${1:-v26.14.0}"
VER="$(node -p "require('./package.json').version")"
CACHE="${PXENG_CACHE:-$HOME/.cache/pixel-engine-node}"
mkdir -p "$CACHE" dist
cd "$CACHE"
[ -f "SHASUMS256-$NODEV.txt" ] || curl -sSfo "SHASUMS256-$NODEV.txt" "https://nodejs.org/dist/$NODEV/SHASUMS256.txt"
for f in "node-$NODEV-win-x64.zip" "node-$NODEV-darwin-arm64.tar.gz" "node-$NODEV-darwin-x64.tar.gz"; do
  [ -f "$f" ] || curl -sSfO "https://nodejs.org/dist/$NODEV/$f"
  grep " $f\$" "SHASUMS256-$NODEV.txt" | sha256sum -c - >/dev/null
done
cd - >/dev/null
FILES="fixtures server.js engine.js net.js presets.js presets-builtin.js config.js devices.js core.js package.json public README.md CHANGELOG.md test.js"
build() { # $1 = win|mac
  local T; T="$(mktemp -d)"; local D="$T/pixel-engine"; mkdir -p "$D/runtime"
  cp -r $FILES "$D/"
  if [ "$1" = win ]; then
    cp start.bat odkaz-na-plochu.bat "$D/"
    unzip -q "$CACHE/node-$NODEV-win-x64.zip" -d "$T/n"
    mkdir -p "$D/runtime/win-x64"; cp "$T/n/node-$NODEV-win-x64/node.exe" "$T/n/node-$NODEV-win-x64/LICENSE" "$D/runtime/win-x64/"
  else
    cp start.command "$D/"; chmod +x "$D/start.command"
    for a in arm64 x64; do
      mkdir -p "$T/n$a" "$D/runtime/darwin-$a"; tar -xzf "$CACHE/node-$NODEV-darwin-$a.tar.gz" -C "$T/n$a"
      cp "$T/n$a/node-$NODEV-darwin-$a/bin/node" "$T/n$a/node-$NODEV-darwin-$a/LICENSE" "$D/runtime/darwin-$a/"
    done
  fi
  echo "$NODEV" > "$D/runtime/NODE_VERSION"
  rm -f "dist/pixel-engine-$VER-$1.zip"
  if command -v zip >/dev/null; then (cd "$T" && zip -qry - pixel-engine) > "dist/pixel-engine-$VER-$1.zip"
  else python tools/zipdir.py "$T" pixel-engine "dist/pixel-engine-$VER-$1.zip"; fi
  rm -rf "$T"; echo "dist/pixel-engine-$VER-$1.zip"
}
build win; build mac
