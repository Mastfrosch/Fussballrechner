// Erzeugt js/historie.js aus ansehen.js (FR_HISTORY): reale Platzierungen 2000/01–2025/26 je Verein.
global.window = {};
require('../ansehen.js'); require('../data.js');
require('../js/config.js'); require('../js/core.js');
FR.initTeams();
const H = window.FR_HISTORY;
const years = H.seasons.map(s => +s.slice(0, 4));
const rows = {};
Object.keys(H.rows).forEach(id => {
  if (!FR.TEAMS[id]) return;
  rows[id] = H.rows[id].map(r => [years[r[0]], r[2], r[4], r[3], r[1]]); // [Jahr, Ebene, Platz, Teams, Ligaindex]
});
const out = '/* Reale Ligaplatzierungen 2000/01 bis 2025/26 je Verein (Grundlage fürs Start-Ansehen).\n   Felder: [Jahr, Spielklasse, Platz, Teams, Liga]. Erzeugt von tools/build-history.js. */\n'
  + 'window.FR_HIST=' + JSON.stringify({ ligas: H.ligas, rows }) + ';\n';
require('fs').writeFileSync('js/historie.js', out);
console.log('Vereine mit Historie:', Object.keys(rows).length, 'Größe', out.length);
