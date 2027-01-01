#!/usr/bin/env bash
set -euo pipefail
node tests/network.mjs
node test-forwarding.mjs
node test-adapter.mjs
python3 -m pip install playwright==1.61.0
python3 -m playwright install chromium --only-shell
python3 -m http.server 8192 --directory dist --bind 127.0.0.1 >/dev/null 2>&1 &
server=$!
trap 'kill "$server"' EXIT
curl --retry 4 --retry-all-errors -fsS http://127.0.0.1:8192/data/v1/manifest.json
python3 tests/companion.py http://127.0.0.1:8192
python3 tests/repeater.py http://127.0.0.1:8192
if [[ ${PUBLIC_WEBMCP:-false} == true ]]; then
  python3 tests/tools.py http://127.0.0.1:8192
  python3 -m pip install jsonschema
  bash chrome159.sh http://127.0.0.1:8192
fi
