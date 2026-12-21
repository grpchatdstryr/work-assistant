#!/bin/sh
# copies only the app's own files into src-tauri/web/, which the desktop app is built from.
# tauri runs this for you (cargo tauri build / cargo tauri dev). serve.py, docs and data/ stay out.
set -e
cd "$(dirname "$0")/.."
rm -rf src-tauri/web
mkdir -p src-tauri/web
cp -R index.html css js fonts favicon.svg favicon.ico apple-touch-icon.png src-tauri/web/
cp src-tauri/setup/setup.html src-tauri/setup/setup.js src-tauri/web/
