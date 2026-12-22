#!/bin/bash
# Copie l'interface publiée dans l'appli (sans APK, sans service worker, sans packs vidéo inutilisés).
set -eu
cd "$(dirname "$0")"; D=src/main/assets/web; rm -rf "$D"; mkdir -p "$D/media37"
cp -r ../repush-serv "$D/"; rm -f "$D"/repush-serv/*.apk "$D/repush-serv/sw.js"
cp ../media37/*.js "$D/media37/"; rm -f "$D"/media37/dv*.js "$D"/media37/lv*.js
du -sh "$D"
