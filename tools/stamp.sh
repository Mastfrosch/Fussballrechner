#!/bin/sh
# Hängt an alle eigenen Skripte und Stile in index.html eine Versionsnummer an,
# damit der Browser nach einem Update nicht die alte Datei aus dem Zwischenspeicher nimmt.
# Danach files.json für die Windows-App (Version und Prüfsummen aller Dateien).
node "$(dirname "$0")/farben.js" >/dev/null || exit 1
v=$(date +%Y%m%d%H%M%S)
sed -i -E "s#(src|href)=\"((js/|css/)?[a-z0-9-]+\.(js|css))(\?v=[0-9]+)?\"#\1=\"\2?v=$v\"#g" "$(dirname "$0")/../index.html"
node "$(dirname "$0")/build-files.js" >/dev/null
echo "Version $v"
