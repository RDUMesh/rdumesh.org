#!/bin/bash
set -euo pipefail
# Keep the document lane independent of Playwright's legacy Chromium.
version=159.0.8154.113
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
curl -fsSL --retry 3 "https://storage.googleapis.com/chrome-for-testing-public/$version/linux64/chrome-headless-shell-linux64.zip" -o "$dir/browser.zip"
unzip -q "$dir/browser.zip" -d "$dir"
export CHROME159="$dir/chrome-headless-shell-linux64/chrome-headless-shell"
"$CHROME159" --version
python3 -B test_chrome159.py "$@"
