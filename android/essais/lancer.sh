#!/bin/bash
# Essai de l'appli dans un téléphone virtuel, avec un carnet fictif. Résultats dans out/essai.
mkdir -p out/essai; cp android/build/outputs/apk/debug/*.apk /tmp/debug.apk
adb install -r /tmp/debug.apk
adb install -r android/build/outputs/apk/source/*.apk
(cd android/essais && npm init -y >/dev/null && npm i --no-audit --no-fund playwright@1.56.1 >/dev/null)
adb shell settings put global hide_error_dialogs 1
adb logcat -c
timeout 900 node android/essais/essai.mjs 2>&1 | tee out/essai/resultat.txt
adb logcat -d | grep -E "fr.repush|AndroidRuntime|chromium|ActivityManager.*repush" | tail -400 > out/essai/journal.txt
exit 0
