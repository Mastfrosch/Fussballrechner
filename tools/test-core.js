// Kerntest ohne Browser: mehrere Saisons durchspielen und prüfen.
global.window = {};
['../data.js','../koordinaten.js','../dfb-2026.js','../js/historie.js', '../js/titel.js','../js/start.js','../js/config.js','../js/core.js','../js/schedule.js','../js/season.js','../js/cups.js','../js/reputation.js','../js/stats.js','../js/game.js'].forEach(f => require(f));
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
  // DFL-Pokal: Bundesliga bis 4. Ligen (96) der laufenden Saison; Vorrunde die 32 Letzten (nur 4. Liga), 1. Runde
  // 16 Sieger + die nächsten 16, 2. Runde 16 Sieger + die besten 48 = 64; niedrigere Liga zu Hause
  const dfl = s.cups.dfl;
  if (!dfl) fails.push(s.name + ' ohne DFL-Pokal');
  else {
    const want = FR.LEAGUES.filter(l => l.level <= 4).reduce((n, l) => n + l.size, 0);
    if (dfl.teams.length !== want) fails.push(s.name + ' DFL Teilnehmer ' + dfl.teams.length);
    const inLeague = {};
    FR.LEAGUES.filter(l => l.level <= 4).forEach(l => s.leagues[l.id].teams.forEach(id => { inLeague[id] = 1; }));
    if (dfl.teams.some(id => !inLeague[id])) fails.push(s.name + ' DFL Teilnehmer nicht aus der laufenden Saison');
    const [r0, r1, r2] = dfl.rounds;
    if (r0.name !== 'Vorrunde' || r0.ties.length !== 16 || r0.byes.join() !== dfl.teams.slice(48, 64).join()) fails.push(s.name + ' DFL Vorrunde ' + r0.ties.length);
    if (r0.ties.some(t => FR.L[FR.leagueOf(s, t.h)].level !== 4 || FR.L[FR.leagueOf(s, t.a)].level !== 4)) fails.push(s.name + ' DFL Vorrunde nicht nur 4. Liga');
    if (!r1 || r1.ties.length !== 16 || r1.byes.join() !== dfl.teams.slice(0, 48).join()) fails.push(s.name + ' DFL 1. Runde ' + (r1 && r1.ties.length));
    if (r1 && r1.ties.some(t => FR.L[FR.leagueOf(s, t.h)].level < 3 || FR.L[FR.leagueOf(s, t.a)].level < 3)) fails.push(s.name + ' DFL 1. Runde mit Verein über der 3. Liga');
    if (!r2 || r2.ties.length !== 32) fails.push(s.name + ' DFL 2. Runde ' + (r2 && r2.ties.length));
    if (dfl.rounds.length !== 8 || !FR.cupChampion(dfl)) fails.push(s.name + ' DFL Runden ' + dfl.rounds.length);
    dfl.rounds.forEach(r => r.ties.forEach(t => {
      if (r.name === 'Finale') { if (!t.n) fails.push('DFL Finale nicht neutral'); return; }
      if (FR.levelOf(s, t.a) > FR.levelOf(s, t.h)) fails.push('DFL Heimrecht ' + r.name + ' ' + t.h + '-' + t.a);
      if (!t.d || !t.t) fails.push('DFL ohne Termin ' + r.name);
    }));
    if (k === 0) { const lv = ids => JSON.stringify(ids.reduce((o, id) => (o[FR.leagueOf(s, id)] = (o[FR.leagueOf(s, id)] || 0) + 1, o), {})); console.log('DFL Vorrunde', lv([].concat(...dfl.rounds[0].ties.map(t => [t.h, t.a]))), '1. Runde neu', lv(dfl.rounds[0].byes), '2. Runde neu', lv(dfl.rounds[1].byes), '· Sieger', FR.nameOf(FR.cupChampion(dfl))); }
  }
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
console.log(fails.length ? 'FEHLER:\n' + fails.slice(0, 30).join('\n') : 'Alle Prüfungen bestanden.');
