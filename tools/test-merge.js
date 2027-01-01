// Zusammengelegte Vereine (FR.MERGED): laufender Spielstand mit beiden Vereinen, Saisonwechsel, Zurücknehmen, Statistik.
// Fälle: beide Amateure, nur der alte in einer Liga, beide in verschiedenen Ligen, beide in derselben Liga.
globalThis.window = globalThis;
const el = () => ({ style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, getAttribute() { return null; }, appendChild() {}, querySelectorAll: () => [], querySelector: () => null, addEventListener() {} });
globalThis.location = { hash: '#/start' };
['data.js', 'koordinaten.js', 'dfb-2026.js', 'js/historie.js', 'js/titel.js', 'js/start.js', 'js/farben.js', 'js/config.js', 'js/core.js', 'js/schedule.js', 'js/season.js', 'js/cups.js', 'js/reputation.js', 'js/stats.js', 'js/game.js'].forEach(f => require('../' + f));
FR.save = () => {};
const ALT = require('./start-alt.json'); // die Zusammenlegung fällt in laufenden Spielständen in die frühere Form der Ligen
FR.initTeams();
const OLD = 't723', NEU = 't2002', fails = [], bad = (c, t) => { if (c) fails.push(t); };
const put = (comp, lid, id) => { comp[lid] = comp[lid].slice(); comp[lid][comp[lid].length - 1 - (comp[lid].indexOf(id) >= 0 ? 0 : put.n++ % 3)] = id; };
put.n = 0;
const CASES = { amateure: [null, null], 'nur alter': ['RGS', null], 'nur neuer': [null, 'RGS'], 'alter höher': ['BL3', 'RGS'], 'neuer höher': ['RGS', 'L4SW'], 'gleiche Liga': ['RGS', 'RGS'], 'alter ganz oben': ['BL', 'BL2'] };
Object.keys(CASES).forEach(name => {
  const st = FR.newState();
  bad(FR.TEAM_LIST.some(t => t.id === OLD), 'neue Welt enthält den aufgelösten Verein');
  // wie ein Spielstand von vorher: beide Vereine gibt es noch
  delete st.gone; FR.refreshTeams(); FR.invalidateAll();
  bad(!FR.TEAM_LIST.some(t => t.id === OLD), name + ': alter Verein fehlt in der laufenden Saison');
  const comp = {}; FR.LEAGUES_OLD.forEach(l => comp[l.id] = ALT.leagues[l.id].slice());
  const [lo, ln] = CASES[name];
  if (lo) put(comp, lo, OLD);
  if (ln) put(comp, ln, NEU);
  st.seasons[0] = FR.createSeason(st.seasons[0].year, comp, null); FR.invalidateAll();
  const s1 = FR.current(st);
  FR.migrate(st); FR.simSeason(s1); FR.autoPicks(s1);
  FR.leaguesOf(s1).forEach(l => { if (/^(RG|OL)/.test(l.id)) bad((s1.picks[l.id] || []).indexOf(OLD) >= 0, name + ': aufgelöster Verein als Aufsteiger'); });
  const m1 = FR.clubMatches(OLD).length, m2 = FR.clubMatches(NEU).length, duel = FR.clubMatches(OLD).filter(m => m.h === NEU || m.a === NEU).length;
  const a1 = FR.ansehenPreview(s1), sum = a1[OLD] + a1[NEU], before = JSON.stringify(s1.leagues), plan = FR.transitionPlan(s1);
  bad(!plan.complete, name + ': Saisonwechsel nicht möglich');
  const s2 = FR.nextSeason(st);
  if (!s2) { fails.push(name + ': kein Saisonwechsel'); return; }
  const all = {}; FR.leaguesOf(s2).forEach(l => { bad(s2.leagues[l.id].teams.length !== l.size || !s2.umbau, name + ' Größe ' + l.id); s2.leagues[l.id].teams.forEach(id => { bad(all[id], name + ' doppelt ' + id); all[id] = l.id; }); });
  bad(all[OLD], name + ': alter Verein steht noch in ' + all[OLD]);
  bad((lo || ln) && lo !== 'RGS' && !all[NEU] && ln !== 'RGS', name + ': Nachfolger ohne Liga');
  bad(JSON.stringify(s1.leagues) !== before, name + ': alte Saison verändert');
  bad(FR.TEAM_LIST.some(t => t.id === OLD) || !st.gone || st.gone[OLD] !== s2.year, name + ': nicht aufgelöst');
  bad(JSON.stringify(FR.cupList(s2).map(c => c.teams)).indexOf('"' + OLD + '"') >= 0, name + ': alter Verein in einem Pokal der neuen Saison');
  // höhere Liga gewinnt
  const p2 = FR.transitionPlan(s1); FR.leaguesOf(s2).forEach(l => bad(p2.next[l.id].slice().sort().join() !== s2.leagues[l.id].teams.slice().sort().join(), name + ': Plan nach dem Wechsel anders ' + l.id));
  // Statistik: alles vom alten zählt beim neuen
  bad(FR.clubMatches(NEU).length !== m1 + m2 - 2 * duel, name + ': Spiele ' + FR.clubMatches(NEU).length + ' statt ' + (m1 + m2 - 2 * duel));
  // der aufgelöste Verein behält seine eigene Historie, zählt aber nirgends mehr mit
  bad(FR.clubMatches(OLD).length !== m1, name + ': eigene Spiele des aufgelösten Vereins ' + FR.clubMatches(OLD).length + ' statt ' + m1);
  bad(FR.clubSeasons(OLD).length !== 1 || FR.clubSeasons(OLD)[0].lid !== lo, name + ': eigene Saison des aufgelösten Vereins');
  bad(FR.allMatches().some(m => m.h === OLD || m.a === OLD), name + ': aufgelöster Verein in der Statistik');
  bad(FR.ansehenRanking(s2.year).some(r => r.id === OLD) || FR.ansehenAt(s2.year)[OLD], name + ': aufgelöster Verein mit Ansehen');
  bad(!FR.isGone(OLD) || FR.goneTeams().length !== 1, name + ': nicht als aufgelöst gekennzeichnet');
  bad(FR.clubMatches(NEU).some(m => m.h !== NEU && m.a !== NEU), name + ': fremdes Spiel');
  bad(Math.abs(FR.ansehenAt(s2.year)[NEU] - sum) > 0.01, name + ': Ansehen ' + FR.ansehenAt(s2.year)[NEU] + ' statt ' + sum);
  const rows = FR.clubSeasons(NEU), lids = [lo, ln].filter(Boolean).sort((a, b) => FR.L[a].level - FR.L[b].level);
  bad(rows.length !== 2 || rows[0].lid !== (lids[0] || null), name + ': Saisonzeile ' + JSON.stringify(rows[0]));
  bad(lids.length && !FR.eternalTable(lids[0]).some(r => r.id === NEU), name + ': Ewige Tabelle');
  FR.ALL_LEAGUES.forEach(l => bad(FR.eternalTable(l.id).some(r => r.id === OLD), name + ': alter Verein in der Ewigen Tabelle'));
  FR.titleRanking(true); FR.titleSplit(); FR.records('LP:Baden-Württemberg'); FR.clubTitles(NEU); FR.dfbVia(s2); FR.dfbVia(s1);
  // Zurücknehmen stellt beide wieder her
  const saved = JSON.stringify(st.seasons[0].leagues);
  bad(!FR.canUndoSeason(st) || !FR.undoSeason(st), name + ': Zurücknehmen geht nicht');
  bad(!FR.TEAM_LIST.some(t => t.id === OLD) || (st.gone && st.gone[OLD]) || JSON.stringify(st.seasons[0].leagues) !== saved, name + ': Zurücknehmen unvollständig');
  bad(FR.clubMatches(OLD).length !== m1 || FR.clubMatches(NEU).length !== m2, name + ': Spiele nach dem Zurücknehmen');
  // speichern, laden, noch zwei Saisons
  FR.nextSeason(st);
  FR.state = JSON.parse(JSON.stringify(st)); FR.invalidate(); FR.migrate(FR.state); FR.invalidateAll();
  bad(FR.TEAM_LIST.some(t => t.id === OLD), name + ': nach dem Laden wieder da');
  for (let k = 0; k < 2; k++) { FR.simSeason(FR.current(FR.state)); FR.autoPicks(FR.current(FR.state)); bad(!FR.nextSeason(FR.state), name + ': Saison ' + (k + 3)); }
  bad(JSON.stringify(FR.current(FR.state).leagues).indexOf('"' + OLD + '"') >= 0, name + ': später wieder in einer Liga');
  console.log(name, 'ok');
});
// Wahl der Aufsteiger, die schon feststand
{
  const st = FR.newState(); delete st.gone; FR.refreshTeams(); FR.invalidateAll();
  FR.current(st).picks = { OLBW: [OLD, 't001'] }; FR.migrate(st);
  bad((FR.current(st).picks.OLBW || []).join() !== NEU + ',t001', 'Vorgewählter Aufsteiger: ' + FR.current(st).picks.OLBW);
  FR.current(st).picks = { OLS: [OLD, 't001'] }; FR.migrate(st); bad(FR.current(st).picks.OLS || FR.current(st).picks.OLBW.join() !== NEU || FR.current(st).picks.OLBY.join() !== 't001', 'Auswahl aus der früheren Oberliga Süd nicht aufgeteilt');
}
bad((window.FR_HIST.rows[OLD] || []).length < 14 || (window.FR_HIST.rows[NEU] || []).length < 14 || !FR.realHistory(OLD).length, 'echte Historie fehlt');
console.log(fails.length ? 'FEHLER:\n' + fails.slice(0, 30).join('\n') : 'Zusammenlegung: alles richtig.');
