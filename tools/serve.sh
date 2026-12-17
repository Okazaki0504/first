#!/bin/bash
# Web版をビルドして localhost:8765 で配信する（drive.js / cap.js の前に実行）
set -e
cd "$(dirname "$0")/../app"
export PATH=/root/sdk/flutter/bin:$PATH
[ "$1" = "--no-build" ] || flutter build web --release --no-web-resources-cdn
cd build/web && (python3 -m http.server 8765 >/dev/null 2>&1 &)
sleep 1 && echo "serving app/build/web on http://localhost:8765"
