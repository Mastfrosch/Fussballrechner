#!/bin/sh
# Hängt an alle eigenen Skripte und Stile in index.html eine Versionsnummer an,
# damit der Browser nach einem Update nicht die alte Datei aus dem Zwischenspeicher nimmt.
v=$(date +%Y%m%d%H%M%S)
sed -i -E "s#(src|href)=\"((js/|css/)?[a-z0-9-]+\.(js|css))(\?v=[0-9]+)?\"#\1=\"\2?v=$v\"#g" "$(dirname "$0")/../index.html"
echo "Version $v"
