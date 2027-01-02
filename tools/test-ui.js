// Oberflächentest ohne Browser: jede Seite als HTML erzeugen und auf Fehler prüfen.
global.window = { scrollY: 0, scrollTo() {} };
['../data.js', '../koordinaten.js', '../dfb-2026.js', '../js/historie.js', '../js/titel.js', '../js/umrisse.js', '../js/start.js', '../js/farben.js', '../js/config.js', '../js/core.js', '../js/schedule.js',
  '../js/season.js', '../js/cups.js', '../js/reputation.js', '../js/stats.js', '../js/entschieden.js', '../js/game.js', '../js/store.js', '../js/ui-base.js', '../js/ui-sort.js', '../js/ui-pages.js', '../js/ui-pages2.js', '../js/ui-verlauf.js', '../js/karte.js', '../js/ui-start.js', '../js/changelog.js', '../js/ui-menu.js'].forEach(f => require(f));
FR.save = function () {};
FR.initTeams();
const UI = FR.UI;
// beginnt in der früheren Form (4. Liga Nordost/Südwest, Relegation); Saison 2 ist die Übergangssaison, Saison 3 hat die 4. Bundesliga
const ALT = require('./start-alt.json');
const st = FR.newState();
st.seasons[0] = FR.createSeason(ALT.year, ALT.leagues, null); FR.invalidateAll();
st.settings.tools = true;
const fails = [];
let pagesRendered = 0;
function check(route) {
  const name = route.join('/');
  const t0 = Date.now();
  let html;
  try { html = UI.pages[route[0] === 'verein' ? 'verein' : route[0]](route); if (/konnte nicht|nicht gefunden/.test(html)) throw new Error('Fehlerseite'); }
  catch (e) { fails.push(name + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); return; }
  const ms = Date.now() - t0;
  pagesRendered++;
  if (ms > 400) fails.push(name + ' langsam: ' + ms + ' ms');
  const bad = html.match(/undefined|NaN|\[object Object\]|null<|>null|Infinity/g);
  if (bad) {
    const i = html.search(/undefined|NaN|\[object Object\]|null<|>null|Infinity/);
    fails.push(name + ': ' + bad[0] + ' … ' + html.slice(Math.max(0, i - 160), i + 60).replace(/\s+/g, ' '));
  }
  return html;
}
function allPages(tag) {
  const s = FR.current(st);
  const bay = FR.TEAM_LIST.find(t => /Bayern München/.test(t.name)).id;
  const ids = [bay, s.leagues.BL3.teams[0], s.leagues.RGS.teams[5], FR.poolOf(s)[0]];
  const routes = [['start'], ['menu'], ['menu', 'speichern'], ['menu', 'einstellungen'], ['menu', 'neu'], ['vereine'], ['ansehen'], ['abschluss'],
    ['archiv'], ['archiv', 'rekorde'], ['archiv', 'titel'], ['archiv', 'werdegang'], ['archiv', 'frueher']];
  st.seasons.forEach(x => ['BL3', 'BL4', 'L4NO', 'RGN', 'OLNH', 'OLBW'].forEach(l => routes.push(['archiv', 'saison', String(x.year), l])));
  st.seasons.forEach(x => routes.push(['archiv', 'saison', String(x.year)]));
  FR.ALL_LEAGUES.forEach(l => routes.push(['liga', l.id, 'tabelle', '25']));
  FR.ALL_LEAGUES.forEach(l => ['tabelle', 'heimaus', 'hinrueck', 'kreuz', 'verlauf', 'statistik', 'termine', 'ewig', 'karte', 'historie', 'relegation'].forEach(t => routes.push(['liga', l.id, t])));
  routes.push(['pokal', 'fda']);
  routes.push(['oberligen']);
  ['dfb', 'dfl', 'Bayern', 'Bremen', 'Berlin'].forEach(k => ['runden', 'termine', 'teilnehmer', 'quali', 'sieger', 'rekorde', 'ueberraschungen', 'finaltag'].forEach(t => routes.push(['pokal', k, t])));
  ['dfb', 'dfl', 'Bayern', 'Berlin'].forEach(k => ['0', '1', '9'].forEach(r => routes.push(['pokal', k, 'runden', r])));
  ['dfb', 'dfl', 'Bayern', 'Bremen'].forEach(k => ['', '0', '3'].forEach(r => routes.push(['pokal', k, 'termine', r])));
  ids.forEach(id => ['uebersicht', 'spiele', 'bilanz', 'rekorde', 'erfolge', 'ansehen'].forEach(t => routes.push(['verein', id, t])));
  routes.push(['verein', bay, 'bilanz', s.leagues.BL.teams[3]], ['verein', bay, 'gegner', s.leagues.BL.teams[3]], ['laender'], ['ansehen', 'aenderung'], ['ansehen', 'ligen'], ['ansehen', 'erklaerung'], ['menu', 'wappen']);
  UI.opts.side = 'home'; check(['liga', 'BL', 'tabelle']); UI.opts.side = 'h2'; check(['liga', 'BL', 'tabelle']); UI.opts.side = 'all';
  routes.forEach(check);
  ['BL', 'BL4', 'L4NO', 'RGS', 'OLBY', 'DFB', 'DFL', 'LP:Bayern', 'LP:Bremen'].forEach(sc => { UI.opts.recScope = sc; check(['archiv', 'rekorde']); });
  // jeder Pokalsieg ist auch eine Finalteilnahme
  ['dfb', 'dfl'].concat(FR.STATES).forEach(k => UI.cupCounts(k).forEach(x => { if (x.finCalc < x.calc || x.finReal < x.real) fails.push('Finalteilnahmen ' + k + ' ' + x.name); }));
  UI.opts.recScope = null;
  console.log(tag, 'ok,', pagesRendered, 'Seiten bisher');
}
// Leere Saison
allPages('Saison 1 leer');
// Plus/Minus
{
  const s = FR.current(st);
  const k = 'L|BL|1|0';
  UI.bumpGoal(k, '', 'h', 1); UI.bumpGoal(k, '', 'h', 1); UI.bumpGoal(k, '', 'a', 1);
  const m = s.leagues.BL.days[0][0];
  if (m[2] !== 2 || m[3] !== 1) fails.push('Plus: ' + m[2] + ':' + m[3]);
  UI.bumpGoal(k, '', 'h', -1); UI.bumpGoal(k, '', 'h', -1); UI.bumpGoal(k, '', 'h', -1);
  if (m[2] !== 0 || m[3] !== 1) fails.push('Minus: ' + m[2] + ':' + m[3]);
  UI.bumpGoal(k, '', 'a', -1); UI.bumpGoal(k, '', 'a', -1);
  if (m[2] !== null || m[3] !== null) fails.push('Leeren: ' + m[2] + ':' + m[3]);
  // Pokal: Endergebnis, n.V.-Schalter, Elfmeterschießen
  // Saisonstart: noch nichts gelost; dann auslosen, die Landespokale alle auf einmal
  if (FR.cupList(s).some(c => c.rounds.length)) fails.push('1. Runde schon gelost');
  FR.cupList(s).filter(c => !FR.isLand(c)).forEach(c => FR.drawNext(s, c.key));
  if (FR.undrawnLand(s).length !== 16) fails.push('Landespokale offen');
  FR.undrawnLand(s).forEach(c => FR.drawNext(s, c.key)); FR.invalidate();
  if (FR.cupList(s).some(c => c.rounds.length !== 1) || FR.drawNext(s, 'dfb')) fails.push('Auslosen');
  allPages('Saison 1 ausgelost');
  const t = s.cups.dfb.rounds[0].ties[0];
  const c = 'C|dfb|0|0';
  UI.bumpGoal(c, '', 'h', 1); UI.bumpGoal(c, '', 'a', 1);
  if (FR.cupWinner(t) != null) fails.push('Gleichstand ohne Sieger erwartet');
  FR.setCupPens(s, 'dfb', 0, 0, 5, 4);
  if (FR.cupWinner(t) !== t.h || FR.cupScore(t) !== '1:1, 5:4 i.E.') fails.push('i.E.: ' + FR.cupScore(t));
  UI.bumpGoal(c, '', 'h', 1);
  if (t.ph != null || FR.cupWinner(t) !== t.h || FR.cupScore(t) !== '2:1' || t.nv) fails.push('Pokal n.V. nach Gleichstand: ' + JSON.stringify(t));
  // n.V. gedrückt: bleibt bei 3:1, fällt beim Weg über 3:3 zu 3:4 weg
  FR.setCupFlag(s, 'dfb', 0, 0, true);
  UI.bumpGoal(c, '', 'h', 1);
  if (FR.cupScore(t) !== '3:1 n.V.') fails.push('n.V. bleibt: ' + FR.cupScore(t));
  UI.bumpGoal(c, '', 'a', 1); UI.bumpGoal(c, '', 'a', 1); UI.bumpGoal(c, '', 'a', 1);
  if (FR.cupScore(t) !== '3:4') fails.push('n.V. weg nach Gleichstand: ' + FR.cupScore(t));
  UI.bumpGoal(c, '', 'a', -1); UI.bumpGoal(c, '', 'a', -1); UI.bumpGoal(c, '', 'a', -1); UI.bumpGoal(c, '', 'h', -1);
  FR.setCupFlag(s, 'dfb', 0, 0, false);
  if (FR.cupScore(t) !== '2:1') fails.push('n.V. aus: ' + FR.cupScore(t));
  UI.bumpGoal(c, '', 'h', -1); UI.bumpGoal(c, '', 'h', -1); UI.bumpGoal(c, '', 'a', -1); UI.bumpGoal(c, '', 'h', -1);
  if (t.hg != null) fails.push('Pokal leeren: ' + JSON.stringify(t));
  // Migration vom alten Modell (eh/ea)
  const t2 = s.cups.dfb.rounds[0].ties[1];
  Object.assign(t2, { hg: 1, ag: 1, eh: 2, ea: 2, ph: 3, pa: 4 });
  FR.migrate(st);
  if (t2.hg !== 2 || t2.ag !== 2 || !t2.nv || t2.eh != null || FR.cupWinner(t2) !== t2.a) fails.push('Migration Pokal: ' + JSON.stringify(t2));
  ['hg', 'ag', 'nv', 'ph', 'pa'].forEach(k => delete t2[k]); t2.hg = null; t2.ag = null;
  console.log('Plus/Minus geprüft');
}
// Halbe Saison: Ligen bis Spieltag 10 auswürfeln, erste Pokalrunde
const s1 = FR.current(st);
FR.leaguesOf(s1).forEach(l => { for (let md = 1; md <= 10; md++) FR.simLeagues(s1, l.id, md); });
allPages('Saison 1 halb');
FR.simSeason(s1);
allPages('Saison 1 fertig');
check(['liga', 'RGN', 'tabelle', '30']);
FR.autoPicks(s1);
const ab = check(['abschluss']);
if (!/ist die Übergangssaison zur 4\. Bundesliga/.test(ab)) fails.push('Hinweis auf die Übergangssaison');
if (!/Neue Saison 2027\/28 starten<\/button>/.test(ab) || /starten<\/button>/.test(ab) && /data-act="startNext" disabled/.test(ab)) fails.push('Start-Knopf nicht frei');
FR.nextSeason(st);
allPages('Saison 2 leer');
// Liniendiagramme: mit zweitem Verein, Amateurverein ohne Plätze ohne Diagramm
{
  const byN = n => FR.TEAM_LIST.find(t => t.name === n).id, a = byN('TuS Koblenz'), b = byN('SV Waldhof Mannheim');
  UI.opts.vs = b;
  const h = UI.placeChart(a), r = UI.repChart(a, {});
  if ((h.match(/class="vl-line/g) || []).length !== 2 || !/Oberliga Südwest/.test(h) || !/2008: neue 3\. Liga|Im Rechner/.test(h)) fails.push('Verlauf Platzierungen');
  if ((r.match(/<polyline class="vl-rep"/g) || []).length !== 2) fails.push('Verlauf Ansehen');
  if (/NaN|undefined|Infinity/.test(h + r)) fails.push('Verlauf: ungültige Zahl');
  UI.opts.vs = '';
  // aufgelöster Verein: eigene Seite mit Hinweis und Historie, in der Suche auffindbar
  Object.keys(FR.MERGED).forEach(id => ['uebersicht', 'spiele', 'bilanz', 'rekorde', 'erfolge', 'ansehen'].forEach(tab => {
    const x = UI.pages.verein(['verein', id, tab]);
    if (!/>Aufgelöst</.test(x) || /undefined|NaN|nicht gefunden/.test(x) || (tab === 'uebersicht' && !/Verbandsliga Baden/.test(x))) fails.push('Aufgelöster Verein ' + id + ' ' + tab);
  }));
  UI.opts.clubFilter = 'GONE'; if (!/SGK Heidelberg/.test(UI.pages.vereine())) fails.push('Filter Aufgelöst'); UI.opts.clubFilter = 'BL';
  FR.TEAM_LIST.forEach((t, i) => { if (i % 7) return; const x = UI.placeChart(t.id) + UI.repChart(t.id, {}); if (/NaN|undefined|Infinity/.test(x)) fails.push('Verlauf ' + t.name); });
  const k = UI.clubPlaces(a)[2007];
  if (!k || k.pl !== 10 || k.move) fails.push('Koblenz 2007/08: ' + JSON.stringify(k));
}
FR.simSeason(FR.current(st));
{ // Übergangssaison ohne Auswahl: 80 Plätze in den neuen Oberligen, dann einzeln und automatisch füllen
  const s = FR.current(st), h = check(['abschluss']) || '';
  if (!/noch 80 offen/.test(h) || (h.match(/>0 von \d+</g) || []).length !== 8 || (h.match(/neu ab 2028\/29/g) || []).length !== 8 || /Nachbarregion/.test(h)) fails.push('Abschluss der Übergangssaison: neue Oberligen');
  FR.OLS.forEach(o => { UI.opts.pickRg = o; check(['abschluss']); }); UI.opts.pickRg = null;
  if (/auffüllen/i.test(h) || UI.actions.fillPicks) fails.push('Auffüllen wird noch angeboten');
  if (!/data-act="startNext" disabled/.test(h) || !/\(noch 80\)/.test(h)) fails.push('Neue Saison geht ohne Auswahl');
  FR.fillPicks(s); if (FR.openPicks(s)) fails.push('Oberligen nicht gefüllt');
}
check(['abschluss']);
if (!/Die neue 4\. Bundesliga/.test(UI.pages.abschluss()) || !/startet die 4\. Bundesliga/.test(UI.pages.abschluss())) fails.push('Abschluss der Übergangssaison');
FR.nextSeason(st);
{ // laufende Saison mit Oberligen: Farben und Zeile, solange offen ist, wer von oben kommt
  const s = FR.current(st); FR.leaguesOf(s).forEach(l => { for (let md = 1; md <= 10; md++) FR.simLeagues(s, l.id, md); });
  // Plätze in Regionalliga und Oberliga immer nach dem jetzigen Stand der 4. Bundesliga, kein „gefährdet“
  const T = l => FR.table(s, l).map(r => r.id), ab = T('BL4').slice(-4), n = (h, z) => (h.match(new RegExp('class="z-' + z + '[ "]', 'g')) || []).length;
  FR.RGS.forEach(rg => {
    const k = ab.filter(id => FR.rgOfTeam(id) === rg).length, g = check(['liga', rg]) || '', d = [2, 2, 3, 4, 5][k], weg = T(rg).slice(-d);
    if ([n(g, 'up'), n(g, 'dfl'), n(g, 'down')].join() !== [1, 3, d].join()) fails.push('Farben ' + rg + ' bei ' + k + ' von oben: ' + [n(g, 'up'), n(g, 'dfl'), n(g, 'down')]);
    // Oberligen: der Meister grün, der Zweite gelb, wenn keiner von oben kommt (Relegation), Absteiger nach dem Stand der Regionalliga
    FR.olsUnder(rg).forEach(x => { const o = check(['liga', x]) || '', c = weg.filter(id => FR.L[x].states.includes(FR.team(id).bl)).length;
      if ([n(o, 'up'), n(o, 'rel'), n(o, 'down')].join() !== [1, k ? 0 : 1, Math.max(1, c)].join()) fails.push('Farben ' + x + ' bei ' + k + ' von oben, ' + c + ' aus der Regionalliga: ' + [n(o, 'up'), n(o, 'rel'), n(o, 'down')]);
      if (/relegation" class="[^"]*">Relegation</.test(o) !== !k || /Relegation der Zweiten/.test(o) !== !k) fails.push('Reiter Relegation ' + x);
      const rb = check(['liga', x, 'relegation']) || ''; if (!k && !/wird angesetzt, sobald beide Oberligen/.test(rb)) fails.push('Relegation noch offen ' + x);
      if (/gefährdet|möglich|z-upq/.test(o)) fails.push('gefährdet noch da: ' + x); });
    if (/gefährdet|möglich|z-rel|z-upq/.test(g)) fails.push('gefährdet noch da: ' + rg);
  });
}
FR.simSeason(FR.current(st));
allPages('Saison 3 fertig');
// Jede ältere Saison ansehen: mit den Ligen von damals
{
  const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const cur = FR.current(st), want = (c, t) => { if (!c) fails.push(t); };
  want(cur.leagues.BL4 && st.seasons[1].umbau && !st.seasons[0].umbau && st.seasons[0].leagues.L4NO, 'Reihenfolge der Formen');
  [0, 1].forEach(i => { UI.viewIdx = i; allPages('Ansicht Saison ' + (i + 1)); });
  UI.viewIdx = 0; want(/Relegation zur 4\. Liga Nordost/.test(txt(UI.pages.liga(['liga', 'RGN', 'relegation']))), 'Relegation der alten Saison'); want(/<h1>4\. Liga Nordost und Südwest/.test(UI.pages.liga(['liga', 'BL4'])), 'BL4 in alter Saison');
  // 4. Bundesliga in einer Saison davor: jeder Reiter zeigt beide 4. Ligen, die Links bleiben auf der gemeinsamen Seite
  UI.LEAGUE_TAB_KEYS.filter(t => t !== 'relegation').forEach(t => {
    const h = check(['liga', 'BL4', t]) || '', names = ids => ids.filter(id => h.indexOf('#/verein/' + id + '"') >= 0).length;
    want(['L4NO', 'L4SW'].every(l => t === 'historie' ? h.indexOf(FR.L[l].name) >= 0 : names(st.seasons[0].leagues[l].teams) === 18 || t === 'statistik' || t === 'verlauf'), 'Beide 4. Ligen im Reiter ' + t);
    want((h.match(/#\/liga\/BL4\//g) || []).length >= 10, 'Reiter der gemeinsamen Seite ' + t);
  });
  { const h = check(['liga', 'BL4', 'tabelle', '5']); want((h.match(/selected>5\. Spieltag/g) || []).length === 2 && !/#\/liga\/L4..\/tabelle\/\d/.test(h), 'Spieltag für beide 4. Ligen'); }
  { const h = check(['liga', 'L4SW', 'tabelle']); want(/<h1>4\. Liga Südwest/.test(h) && !/lg-pair/.test(h), 'einzelne 4. Liga'); }
  // „Schon entschieden“, Herbstmeister, Werdegänge
  { const d = check(['liga', 'L4NO', 'tabelle']) || '', b = check(['liga', 'BL', 'tabelle']) || '', h = check(['liga', 'BL', 'hinrueck']) || '';
    want((d.match(/class="dc-c"/g) || []).length >= 3 && !/noch offen/.test(d) && /Meister/.test(d), 'Schon entschieden 4. Liga'); want((b.match(/class="dc-c"/g) || []).length === 11 && ['1', '4', '18', '20'].every(n => b.indexOf('<em>' + n + '.</em>') > 0) && /Europa League/.test(b) && /Conference League/.test(b), 'Schon entschieden Bundesliga');
    ['dfb', 'dfl'].forEach(k => { const p = check(['pokal', k, 'ueberraschungen']) || ''; want(/Größte Überraschungen/.test(p) && /Meiste Überraschungen/.test(p) && /· Ansehen /.test(p), 'Überraschungen ' + k);
      // jede Saison für sich: so viele Zeilen wie Überraschungen in dieser Saison
      st.seasons.forEach((s, i) => { if (!s.cups[k]) return; UI.viewIdx = i; const q = check(['pokal', k, 'ueberraschungen']) || '', n = FR.upsets(k.toUpperCase()).list.filter(x => x.m.y === s.year).length, part = q.split('Saison ' + s.name + '</h2>')[1] || ''; want(part && (part.split('Meiste Überraschungen')[0].match(/<td class="pos">/g) || []).length === n, 'Überraschungen ' + k + ' ' + s.name); }); UI.viewIdx = 0; });
    ['dfb', 'dfl', 'Bayern'].forEach(k => want(!/ste Überraschungen/.test(check(['pokal', k, 'rekorde']) || ''), 'Rekorde ohne Überraschungen ' + k)); want(!/Überraschungen/.test(check(['pokal', 'Bayern', 'ueberraschungen']) || ''), 'Landespokal ohne Überraschungen');
    [1, 2, 3].forEach(n => { UI.opts.landBis = n; const w = check(['laender', 'wandel']) || ''; want((w.match(/class="lt-row/g) || []).length === 16 && (w.match(/class="vl-rep/g) || []).length === 16 && new RegExp('<td>' + 20 * n + '</td><td>' + 20 * n + '</td>').test(w), 'Bundesländer im Wandel ' + n); }); UI.opts.landBis = 0;
    // Rückblick: eine Zeile je Liga, vier Karten; Ewige Tabelle nach Zeitraum
    st.seasons.forEach(s => { const w = check(['archiv', 'saison', String(s.year)]) || ''; want(/class="on">Rückblick</.test(w) && (w.match(/<tr><td class="l"><b>/g) || []).length >= FR.leaguesOf(s).length && ['Pokalsieger', 'Ansehen \\+', 'Überraschungen', 'Höchste Siege'].every(x => new RegExp('<h2>' + x).test(w)), 'Rückblick ' + s.name); });
    { const many = FR.eternalSeasons('BL').length > 5; UI.opts.ewigN = '5'; const w = check(['liga', 'BL', 'ewig']) || ''; want(!many || (/Nur die letzten 5 Saisons/.test(w) && /class="ew-all"/.test(w)), 'Ewige Tabelle, letzte 5'); UI.opts.ewigN = ''; want(!/Nur die letzten/.test(check(['liga', 'BL', 'ewig']) || ''), 'Ewige Tabelle, alle'); }
    want(/Lieblingsgegner/.test(check(['verein', st.seasons[0].leagues.BL.teams[4], 'bilanz']) || ''), 'Lieblingsgegner');
    want(/Herbstmeister/.test(h) && (h.match(/class="plc z-/g) || []).length >= 2, 'Herbstmeister');
    ['BL', 'L4NO', 'OLNH', 'RGS'].forEach(l => { UI.opts.stayLid = l; const w = check(['archiv', 'werdegang']) || ''; want(/Größte Aufstiege/.test(w) && /Am längsten dabei/.test(w) && (w.match(/<tr>/g) || []).length > 20, 'Werdegänge ' + l); }); UI.opts.stayLid = ''; }
  UI.opts.repFilter = 'BL4'; want(((check(['ansehen']) || '').match(/class="pos rkpos"/g) || []).length === 36, 'Ansehen beider 4. Ligen'); UI.opts.repFilter = '';
  want(/Liga beendet/.test(UI.pages.liga(['liga', 'L4SW', 'ewig'])), 'Hinweis Liga beendet'); want(/Relegation/.test(UI.pages.liga(['liga', 'RGS'])), 'Reiter Relegation');
  UI.viewIdx = 1; want(/Übergangssaison/.test(UI.pages.liga(['liga', 'L4SW'])) && !/\/relegation/.test(UI.pages.liga(['liga', 'RGS'])), 'Übergangssaison');
  want(!/aus den 4\. Ligen:/i.test(txt(UI.pages.liga(['liga', 'RGS']))), 'keine Zeile, wer von oben kommt');
  UI.viewIdx = null; want(/<h1>4\. Bundesliga/.test(UI.pages.liga(['liga', 'L4NO', 'tabelle'])), 'L4NO in neuer Saison');
  // eigene Zahlen: Rekorde, Ewige Tabelle und Titel der 4. Bundesliga ohne die 4. Ligen, die in der Historie als Vorgeschichte stehen
  { const own = st.seasons.filter(s => s.leagues.BL4), n = own.reduce((a, s) => a + FR.leagueGames(s, 'BL4').filter(g => g.hg != null).length, 0), h = check(['liga', 'BL4', 'historie']) || '';
    want(FR.records('BL4', 10).games === n && FR.eternalTable('BL4').every(r => r.j <= own.length), 'Rekorde der 4. Bundesliga nicht eigen');
    want(/Davor: 4\. Liga Nordost/.test(h) && /Davor: 4\. Liga Südwest/.test(h) && /nur 4\. Bundesliga/.test(h), 'Vorgeschichte der 4. Bundesliga');
    want(FR.champions('BL4').every(c => own.some(s => s.name === c.name)), 'Titel der 4. Bundesliga'); }
  const f = UI.pages.archiv(['archiv', 'frueher']); want(/4\. Liga Nordost/.test(f) && /4\. Liga Südwest/.test(f) && (f.match(/\/relegation"/g) || []).length === 2 && /Frühere Ligen/.test(f), 'Frühere Ligen');
  want(!/z-rel/.test(UI.pages.liga(['liga', 'RGN'])) && (UI.pages.liga(['liga', 'RGN']).match(/class="z-dfl/g) || []).length === 3, 'Farben Regionalliga fertig');
  // Oberligen: Spalte bei den Bundesländern, Ebene im Verlauf, Amateure eine Ebene tiefer, frühere Saison zeigt die Regionalliga
  want(/<th title="Oberligen">OL<\/th>/.test(UI.pages.laender(['laender'])), 'Spalte Oberligen'); const ol = cur.leagues.OLNH.teams[2], am = FR.poolOf(cur)[0];
  want(/Oberliga Nord<\/a> <span class="lvl">\(6\)/.test(UI.pages.verein(['verein', ol])) && FR.clubSeasons(am).map(x => x.level).join() === '6,6,7', 'Ligahöhe Oberliga und Amateure ' + FR.clubSeasons(am).map(x => x.level));
  want(/>Oberliga<.*davor Amateure/.test(UI.placeChart(ol)), 'Verlauf mit Oberliga');
  UI.viewIdx = 0; want(/<h1>Regionalliga Nord/.test(UI.pages.liga(['liga', 'OLNI'])) && !/title="Oberligen"/.test(UI.pages.laender(['laender'])), 'Oberliga in alter Saison'); UI.viewIdx = null;
  // Filter: Ansehen nach Bundesland; Zahl der Vereine; mögliche Teilnehmer
  UI.opts.repState = 'Saarland'; const r = UI.pages.ansehen(['ansehen']); want((r.match(/<tr data-name/g) || []).length === FR.TEAM_LIST.filter(t => t.bl === 'Saarland').length, 'Ansehen nach Bundesland');
  UI.opts.repFilter = 'RGW'; want((UI.pages.ansehen(['ansehen']).match(/<tr data-name/g) || []).length === cur.leagues.RGW.teams.filter(id => FR.team(id).bl === 'Saarland').length, 'Ansehen nach Bundesland und Liga');
  UI.opts.repFilter = 'L4NO'; UI.pages.ansehen(['ansehen', 'aenderung']); UI.opts.repBy = 'platz'; UI.opts.repFilter = ''; check(['ansehen', 'aenderung']); UI.opts.repBy = ''; UI.opts.repState = '';
  want(new RegExp(FR.fmt(FR.TEAM_LIST.length).replace('.', '\\.') + ' Vereine insgesamt').test(UI.pages.laender(['laender'])), 'Vereine insgesamt');
  want(/64 Teilnehmer von \d+ möglichen/.test(UI.pages.pokal(['pokal', 'Bayern'])) && !/möglichen/.test(UI.pages.pokal(['pokal', 'dfb'])), 'Teilnehmer von möglichen');
  // Abschluss der drei Formen und eine Kachel mit einer früheren Liga
  st.settings.start = { v: 2, items: [{ id: 'a', t: 'tabelle', o: 'L4NO', x: 0, y: 0, w: 4 }, { id: 'b', t: 'spieltag', o: 'L4SW', x: 4, y: 0, w: 4 }] }; want(/4\. Bundesliga/.test(check(['start']) || '') && !/Konnte nicht/.test(UI.pages.start()), 'Kachel mit früherer Liga'); delete st.settings.start;
}
console.log(fails.length ? 'FEHLER:\n' + fails.slice(0, 40).join('\n') : 'Alle Seiten fehlerfrei (' + pagesRendered + ').');
// Migration: Art der Anstoßzeit entfernen und wiederherstellen
{
  const s = FR.current(st);
  s.leagues.BL.days[3].forEach(m => m.length = 6);
  s.cups.dfb.rounds[0].ties.forEach(t => delete t.k);
  FR.migrate(st);
  if (!s.leagues.BL.days[3].every(m => m[6] != null) || !s.cups.dfb.rounds[0].ties.every(t => t.k != null)) fails.push('Migration');
  const kinds = {}; s.leagues.BL.days[3].forEach(m => kinds[m[6]] = (kinds[m[6]] || 0) + 1);
  console.log('Arten BL 4. Spieltag', JSON.stringify(kinds), fails.length ? fails.join('; ') : '');
}
const bay2 = FR.TEAM_LIST.find(t => /Bayern München/.test(t.name)).id;
[['verein', bay2, 'uebersicht'], ['verein', bay2, 'rekorde'], ['abschluss'], ['start'], ['liga', 'BL', 'ewig']].forEach(r => {
  const h = UI.pages[r[0]](r); console.log(r.join('/'), h.length, /nicht gefunden/.test(h) ? 'NICHT GEFUNDEN' : '', h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300));
});
