// Oberflächentest ohne Browser: jede Seite als HTML erzeugen und auf Fehler prüfen.
global.window = { scrollY: 0, scrollTo() {} };
['../data.js', '../koordinaten.js', '../dfb-2026.js', '../js/historie.js', '../js/titel.js', '../js/start.js', '../js/config.js', '../js/core.js', '../js/schedule.js',
  '../js/season.js', '../js/cups.js', '../js/reputation.js', '../js/stats.js', '../js/game.js', '../js/bp.js', '../js/store.js', '../js/ui-base.js', '../js/ui-sort.js', '../js/ui-pages.js', '../js/ui-pages2.js', '../js/ui-bp.js', '../js/ui-start.js', '../js/changelog.js', '../js/ui-menu.js'].forEach(f => require(f));
FR.save = function () {};
FR.initTeams();
const UI = FR.UI;
const st = FR.newState();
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
    ['archiv'], ['archiv', 'meister'], ['archiv', 'pokal'], ['archiv', 'rekorde'], ['archiv', 'titel'], ['archiv', 'saison', String(s.year), 'RGN']];
  FR.LEAGUES.forEach(l => routes.push(['liga', l.id, 'tabelle', '25']));
  FR.LEAGUES.forEach(l => ['tabelle', 'heimaus', 'hinrueck', 'kreuz', 'verlauf', 'statistik', 'termine', 'ewig', 'historie'].forEach(t => routes.push(['liga', l.id, t])));
  ['dfb', 'Bayern', 'Bremen', 'Berlin'].forEach(k => ['runden', 'termine', 'teilnehmer', 'quali', 'sieger', 'finaltag'].forEach(t => routes.push(['pokal', k, t])));
  ['dfb', 'Bayern', 'Berlin'].forEach(k => ['0', '1', '9'].forEach(r => routes.push(['pokal', k, 'runden', r])));
  ['dfb', 'Bayern', 'Bremen'].forEach(k => ['', '0', '3'].forEach(r => routes.push(['pokal', k, 'termine', r])));
  ids.forEach(id => ['uebersicht', 'spiele', 'bilanz', 'gegner', 'rekorde', 'ansehen'].forEach(t => routes.push(['verein', id, t])));
  routes.push(['verein', bay, 'gegner', s.leagues.BL.teams[3]]);
  ['', 'uebersicht', 'quali', 'ligaphase', 'ko', 'koeffizient', 'sieger'].forEach(t => routes.push(t ? ['bp', t] : ['bp']));
  ['Q1', 'Q2', 'Q3', 'PO'].forEach(k => routes.push(['bp', 'quali', k]));
  ['KP', 'AF', 'VF', 'HF', 'F'].forEach(k => routes.push(['bp', 'ko', k]));
  ['1', '5', '8'].forEach(d => routes.push(['bp', 'ligaphase', d]));
  UI.opts.bpCoef = 'next'; check(['bp', 'koeffizient']); UI.opts.bpCoef = 'now';
  UI.opts.side = 'home'; check(['liga', 'BL', 'tabelle']); UI.opts.side = 'h2'; check(['liga', 'BL', 'tabelle']); UI.opts.side = 'all';
  routes.forEach(check);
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
  const t = s.cups.dfb.rounds[0].ties[0];
  const c = 'C|dfb|0|0';
  UI.bumpGoal(c, '', 'h', 1); UI.bumpGoal(c, '', 'a', 1);
  if (FR.cupWinner(t) != null) fails.push('Gleichstand ohne Sieger erwartet');
  FR.setCupPens(s, 'dfb', 0, 0, 5, 4);
  if (FR.cupWinner(t) !== t.h || FR.cupScore(t) !== '1:1, 5:4 i.E.') fails.push('i.E.: ' + FR.cupScore(t));
  UI.bumpGoal(c, '', 'h', 1);
  if (t.ph != null || FR.cupWinner(t) !== t.h || FR.cupScore(t) !== '2:1 n.V.') fails.push('Pokal n.V.: ' + JSON.stringify(t));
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
FR.LEAGUES.forEach(l => { for (let md = 1; md <= 10; md++) FR.simLeagues(s1, l.id, md); });
allPages('Saison 1 halb');
FR.simSeason(s1);
allPages('Saison 1 fertig');
check(['liga', 'RGN', 'tabelle', '30']);
FR.autoPicks(s1);
const ab = check(['abschluss']);
if (!/Neue Saison 2027\/28 starten<\/button>/.test(ab) || /starten<\/button>/.test(ab) && /data-act="startNext" disabled/.test(ab)) fails.push('Start-Knopf nicht frei');
FR.nextSeason(st);
allPages('Saison 2 leer');
// Bundesland-Pokal: Ergebnis per Plus/Minus, Hin- und Rückspiel, Elfmeterschießen, Vorschau ohne Wettbewerb
{
  const s = FR.current(st), bp = s.bp, t = bp.st.Q1.ties[0];
  UI.bumpGoal('B|Q1|0|0', '', 'h', 1);
  if (t.legs[0][2] !== 1 || t.legs[0][3] !== 0) fails.push('BP Plus: ' + JSON.stringify(t.legs[0]));
  UI.bumpGoal('B|Q1|0|1', '', 'h', 1);
  if (!FR.tieNeedsExtra(t) || FR.tieWinner(t)) fails.push('BP Gleichstand erwartet');
  FR.setBPPens(s, 'Q1', 0, 5, 3);
  if (FR.tieWinner(t) !== t.legs[1][0]) fails.push('BP i.E. ' + JSON.stringify(t));
  const h1 = check(['bp', 'quali', 'Q1']);
  if (!/5:3 i\.E\./.test(h1)) fails.push('BP i.E. nicht angezeigt');
  FR.simBP(s, 'Q1');
  if (!FR.bpStageDone(bp, 'Q1') || !bp.st.Q2) fails.push('BP Q1 simuliert, Q2 fehlt');
  FR.simBP(s);
  if (!FR.bpChampion(bp)) fails.push('BP ohne Sieger nach simBP');
  allPages('Saison 2 BP fertig');
  const keep = s.bp; delete s.bp; FR.invalidate();
  ['bp', 'koeffizient', 'sieger'].forEach(t => check(t === 'bp' ? ['bp'] : ['bp', t]));
  s.bp = keep; FR.invalidate();
}
FR.simSeason(FR.current(st)); FR.autoPicks(FR.current(st)); FR.nextSeason(st);
FR.simSeason(FR.current(st));
allPages('Saison 3 fertig');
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
