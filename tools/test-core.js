// Kerntest ohne Browser: mehrere Saisons durchspielen und prüfen.
global.window = {};
['../data.js','../koordinaten.js','../dfb-2026.js','../js/historie.js', '../js/titel.js','../js/start.js','../js/config.js','../js/core.js','../js/schedule.js','../js/season.js','../js/cups.js','../js/reputation.js','../js/stats.js','../js/game.js','../js/derbys.js'].forEach(f => require(f));
FR.save = function () {};
FR.initTeams();
let t0 = Date.now();
const st = FR.newState();
console.log('Neue Saison', Date.now() - t0, 'ms');
const fails = [];
const N = +process.argv[2] || 4;
for (let k = 0; k < N; k++) {
  const s = FR.current(st);
  t0 = Date.now();
  FR.simSeason(s);
  const p = FR.progress(s);
  if (!p.done) fails.push(s.name + ' nicht fertig ' + JSON.stringify(p));
  // Prüfungen
  const all = {};
  FR.LEAGUES.forEach(l => {
    const teams = s.leagues[l.id].teams;
    if (teams.length !== l.size) fails.push(s.name + ' ' + l.id + ' Größe ' + teams.length);
    teams.forEach(id => { if (all[id]) fails.push(s.name + ' doppelt ' + id); all[id] = 1; });
    const days = s.leagues[l.id].days;
    if (days.length !== (l.size - 1) * 2) fails.push(l.id + ' Spieltage ' + days.length);
    const pairs = {};
    days.forEach(d => { const seen = {}; d.forEach(m => { if (seen[m[0]] || seen[m[1]]) fails.push(l.id + ' doppelt am Spieltag'); seen[m[0]] = seen[m[1]] = 1; pairs[m[0] + '>' + m[1]] = (pairs[m[0] + '>' + m[1]] || 0) + 1; }); });
    if (Object.keys(pairs).length !== l.size * (l.size - 1)) fails.push(l.id + ' Paarungen ' + Object.keys(pairs).length);
    const tab = FR.table(s, l.id);
    const sumPts = tab.reduce((a, r) => a + r.pkt, 0), sumG = tab.reduce((a, r) => a + r.tg - r.gt, 0);
    if (sumG !== 0) fails.push(l.id + ' Tordifferenz ' + sumG);
  });
  // Pokal
  FR.cupList(s).forEach(c => { if (!FR.cupChampion(c)) fails.push(s.name + ' ' + c.key + ' ohne Sieger'); if (c.key === 'dfb' && c.teams.length !== 64) fails.push('DFB ' + c.teams.length); });
  const plan = FR.transitionPlan(s);
  FR.autoPicks(s);
  const ns = FR.nextSeason(st);
  if (!ns) { fails.push('keine neue Saison ' + JSON.stringify(plan.need)); break; }
  const moved = plan.moves.length;
  console.log(s.name, 'fertig in', Date.now() - t0, 'ms; Wechsel', moved, 'Amateur-Bedarf', JSON.stringify(plan.need), 'DFB-Sieger', FR.nameOf(FR.cupChampion(s.cups.dfb)), 'Meister', FR.nameOf(FR.table(s, 'BL')[0].id));
}
t0 = Date.now();
const rank = FR.ansehenRanking();
console.log('Ansehen', Date.now() - t0, 'ms. Top 5:', rank.slice(0, 5).map(r => FR.shortName(r.id) + ' ' + FR.fmt(r.v)).join(', '));
t0 = Date.now();
const ew = FR.eternalTable('BL');
console.log('Ewige BL', Date.now() - t0, 'ms', ew.slice(0, 3).map(r => FR.shortName(r.id) + ' ' + r.pkt).join(', '));
t0 = Date.now(); const sum = FR.clubSummary('t001'); console.log('Bilanz Bayern', Date.now() - t0, 'ms', JSON.stringify(sum.map(x => x.name + ' ' + x.sp + ' ' + x.pkt)));
console.log('Rekorde', JSON.stringify(FR.records('BL').wins.slice(0, 2).map(m => m.h + ' ' + m.hg + ':' + m.ag + ' ' + m.a)));
console.log('Serien Bayern', JSON.stringify(Object.fromEntries(Object.entries(FR.streaks('t001')).map(([k, v]) => [k, v && v.n]))));
console.log('Titel', JSON.stringify(FR.titleRanking().slice(0, 3)));
console.log('Chronik', FR.chronicle(st.seasons[0]).length, 'Einträge');
console.log('JSON-Größe je Saison ca.', Math.round(JSON.stringify(st).length / st.seasons.length / 1024), 'KB');
// Derbys: Daten stimmig, eigene Derbys hinzufügen und löschen
(function () {
  const seen = {};
  FR.DERBYS.forEach(p => {
    const k = [p[0], p[1]].sort().join('-');
    if (!FR.TEAMS[p[0]] || !FR.TEAMS[p[1]] || p[0] === p[1]) fails.push('Derby-Paar ungültig ' + k);
    if (seen[k]) fails.push('Derby-Paar doppelt ' + k); seen[k] = 1;
    if (/duell/i.test(p[2])) fails.push('Derby heißt Duell ' + p[2]);
    const d = FR.derbyOf(p[1], p[0]); if (!d || d.own || d.name !== (p[2] || 'Derby')) fails.push('Derby nicht gefunden ' + k);
  });
  const set = FR.state.settings, before = set.ownDerbys;
  set.ownDerbys = [['t017', 't055', 'Testderby'], ['t017', 't082', '']];
  const g = FR.derbyGroups('t017').map(x => x.name + ':' + x.ids.length).join(',');
  if (!FR.derbyOf('t055', 't017') || !FR.derbyOf('t055', 't017').own || g.indexOf('Testderby:1') < 0 || !FR.derbyOf('t082', 't017') || FR.derbyOf('t082', 't017').name !== 'Derby') fails.push('Eigenes Derby fehlt ' + g);
  set.ownDerbys = before;
  if (FR.derbyOf('t055', 't017')) fails.push('Eigenes Derby nicht gelöscht');
  console.log('Derbys', FR.DERBYS.length, 'Paare geprüft, eigene Derbys ok');
})();
console.log(fails.length ? 'FEHLER:\n' + fails.slice(0, 30).join('\n') : 'Alle Prüfungen bestanden.');
