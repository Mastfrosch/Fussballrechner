// Erzeugt js/start.js: Starteinteilung 2026/27 allein nach dem Ansehen (reale Vorgeschichte, Stand zum Saisonbeginn 2026/27).
// Plätze 1–20 Bundesliga, 21–40 2. Bundesliga, 41–60 3. Bundesliga, 61–80 4. Bundesliga; danach je Regionalliga die
// nächsten 16 und je Oberliga die nächsten 12 aus ihren Bundesländern. Alle anderen sind Amateure. Aufgelöste Vereine (FR.MERGED) sind nicht dabei.
// tools/start-alt.json: Einteilung in der früheren Form (4. Liga Nordost/Südwest), nur noch für die Prüfungen.
global.window = {};
['../data.js', '../koordinaten.js', '../js/historie.js', '../js/titel.js', '../js/config.js', '../js/core.js', '../js/reputation.js'].forEach(f => require(f));
FR.initTeams();
const G = FR.ansehenRanking(2026).map(r => r.id).filter(id => !FR.MERGED[id]);
const out = { BL: G.slice(0, 20), BL2: G.slice(20, 40), BL3: G.slice(40, 60), BL4: G.slice(60, 80) };
const rest = G.slice(80);
FR.LEAGUES_NEW.filter(l => l.level === 5).forEach(l => { out[l.id] = rest.filter(id => FR.rgOfTeam(id) === l.id).slice(0, l.size); });
FR.LEAGUES_NEW.filter(l => l.level === 6).forEach(l => { out[l.id] = rest.filter(id => FR.olOfTeam(id) === l.id && out[l.rg].indexOf(id) < 0).slice(0, l.size); });
FR.LEAGUES_NEW.forEach(l => { if (out[l.id].length !== l.size) throw new Error(l.id + ' ' + out[l.id].length); });
const txt = '/* Starteinteilung 2026/27 nach dem Ansehen aus der realen Vorgeschichte. Erzeugt von tools/build-start.js. */\n'
  + 'window.FR_START=' + JSON.stringify({ year: 2026, leagues: out }) + ';\n';
require('fs').writeFileSync(require('path').join(__dirname, '../js/start.js'), txt);
FR.LEAGUES_NEW.forEach(l => console.log(l.id, out[l.id].map(id => FR.shortName(id)).join(', ')));
