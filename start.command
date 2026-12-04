#!/bin/bash
# Dvojklik na Macu spustí Pixel Engine v Termináli.
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Chýba Node.js. Stiahni ho z https://nodejs.org (verzia LTS) a spusti znova."
  read -n 1 -s -r -p "Stlač kláves..."; exit 1
fi
(sleep 1.5; open "http://localhost:8080") &
# caffeinate: Mac počas behu nezaspí
caffeinate -i node server.js
