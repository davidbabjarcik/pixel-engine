#!/bin/bash
# Pixel Engine pre Mac: dvojklik spustí aplikáciu v Termináli a otvorí prehliadač.
cd "$(dirname "$0")"
ARCH="$(uname -m)"; [ "$ARCH" = "x86_64" ] && ARCH="x64"
NODE="runtime/darwin-$ARCH/node"
if [ -x "$NODE" ]; then
  xattr -dr com.apple.quarantine runtime 2>/dev/null
elif command -v node >/dev/null 2>&1; then
  NODE="node"
else
  echo "Chýba Node.js. Použi balík pre Mac s priečinkom runtime, alebo nainštaluj Node.js LTS z https://nodejs.org"
  read -n 1 -s -r -p "Stlač kláves..."; exit 1
fi
(sleep 1.5; open "http://localhost:8080") &
# caffeinate: Mac počas behu nezaspí
caffeinate -i "$NODE" server.js
