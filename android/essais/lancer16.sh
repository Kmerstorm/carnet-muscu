#!/bin/bash
mkdir -p out/essai; adb install -r android/build/outputs/apk/debug/*.apk
(cd android/essais && npm init -y >/dev/null && npm i --no-audit --no-fund playwright@1.56.1 >/dev/null)
adb shell settings put global hide_error_dialogs 1; adb logcat -c
timeout 300 node android/essais/chrono.mjs 2>&1 | tee out/essai/resultat16.txt
exit 0
