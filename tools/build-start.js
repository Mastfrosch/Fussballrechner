// Erzeugt js/start.js: Starteinteilung 2026/27 nach den realen Tabellenständen (Anfang Dezember 2026).
global.window = {};
// realiga.js und js/titel.js setzen beide window.FR_REAL: erst die Ligen merken, dann die Titel laden (wie in der App).
require('../realiga.js'); const REAL_LEVELS = window.FR_REAL.levels;
['../data.js', '../koordinaten.js', '../js/historie.js', '../js/titel.js', '../js/config.js', '../js/core.js', '../js/reputation.js'].forEach(f => require(f));
FR.initTeams();
const order = require('./tabellen-2026-12.json');
const rep = FR.ansehenAt(2026);
const seen = new Set(), G = [];
const add = id => { if (FR.TEAMS[id] && !seen.has(id)) { seen.add(id); G.push(id); } };
['Bundesliga', '2. Bundesliga', '3. Liga'].forEach(lg => order[lg].forEach(add));
const RLs = ['Regionalliga Nord', 'Regionalliga Nordost', 'Regionalliga West', 'Regionalliga Südwest', 'Regionalliga Bayern'];
const maxLen = Math.max(...RLs.map(r => order[r].length));
for (let p = 0; p < maxLen; p++) RLs.map(r => order[r][p]).filter(Boolean).sort((a, b) => (rep[b] || 0) - (rep[a] || 0)).forEach(add);
const byRep = ids => ids.filter(id => FR.TEAMS[id]).sort((a, b) => (rep[b] || 0) - (rep[a] || 0));
REAL_LEVELS.filter(l => l.level >= 5).forEach(l => byRep([].concat(...l.leagues.map(g => g.ids))).forEach(add));
byRep(FR.TEAM_LIST.map(t => t.id)).forEach(add);
const out = { BL: G.slice(0, 20), BL2: G.slice(20, 40), BL3: G.slice(40, 60) };
const rest = G.slice(60);
['NO', 'SW'].forEach(half => {
  const list = rest.filter(id => FR.halfOfTeam(id) === half);
  const l4 = half === 'NO' ? 'L4NO' : 'L4SW';
  out[l4] = list.slice(0, 18);
  const left = list.slice(18);
  FR.LEAGUES.filter(l => l.level === 5 && l.half === half).forEach(l => { out[l.id] = left.filter(id => FR.rgOfTeam(id) === l.id).slice(0, 16); });
});
FR.LEAGUES.forEach(l => { if (out[l.id].length !== l.size) throw new Error(l.id + ' ' + out[l.id].length); });
const txt = '/* Starteinteilung 2026/27. Grundlage: reale Tabellenstände Anfang Dezember 2026 (Bundesliga, 2. Bundesliga, 3. Liga,\n   fünf Regionalligen). Darunter nach Ansehen aus der realen Vorgeschichte. Erzeugt von tools/build-start.js. */\n'
  + 'window.FR_START=' + JSON.stringify({ year: 2026, leagues: out }) + ';\n';
require('fs').writeFileSync('js/start.js', txt);
FR.LEAGUES.forEach(l => console.log(l.id, out[l.id].map(id => FR.shortName(id)).join(', ')));
