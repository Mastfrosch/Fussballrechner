// Schreibt files.json: Version der Seite und Prüfsumme jeder Datei, die zum Rechner gehört.
// Die Windows-App lädt damit bei einem Update nur geänderte Dateien nach.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const version = (html.match(/\?v=(\d+)/) || [])[1] || '0';
const TOP = ['index.html', 'data.js', 'koordinaten.js', 'dfb-2026.js', 'manifest.webmanifest', 'sw.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'logo.svg', 'desktop/shell.js'];
const DIRS = ['js', 'css', 'fonts', 'wappen'];
const files = {};
const add = (rel) => { files[rel] = crypto.createHash('sha1').update(fs.readFileSync(path.join(root, rel))).digest('hex').slice(0, 16); };
TOP.forEach((f) => { if (fs.existsSync(path.join(root, f))) add(f); });
const walk = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).forEach((e) => {
  const rel = dir + '/' + e.name;
  if (e.isDirectory()) walk(rel); else add(rel);
});
DIRS.forEach(walk);
fs.writeFileSync(path.join(root, 'files.json'), JSON.stringify({ version, files }) + '\n');
console.log('files.json:', Object.keys(files).length, 'Dateien, Version', version);
