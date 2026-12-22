#!/bin/bash
# Copie l'interface publiée dans l'appli (sans APK, sans service worker, sans packs vidéo inutilisés).
set -eu
cd "$(dirname "$0")"; D=src/main/assets/web; rm -rf "$D"; mkdir -p "$D"
cp -r ../repush-serv "$D/"; rm -f "$D"/repush-serv/*.apk "$D/repush-serv/sw.js"
du -sh "$D"
