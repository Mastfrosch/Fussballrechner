// Kopiert den Rechner (alle Dateien aus files.json) nach desktop/web, damit die App ihn dabei hat.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', '..');
const out = path.join(__dirname, '..', 'web');
const m = JSON.parse(fs.readFileSync(path.join(root, 'files.json'), 'utf8'));
fs.rmSync(out, { recursive: true, force: true });
Object.keys(m.files).forEach((rel) => {
  const dest = path.join(out, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, rel), dest);
});
fs.writeFileSync(path.join(out, 'files.json'), JSON.stringify(m));
console.log('web/:', Object.keys(m.files).length, 'Dateien, Version', m.version);
