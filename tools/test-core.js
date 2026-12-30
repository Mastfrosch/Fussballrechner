// Kerntest ohne Browser: mehrere Saisons durchspielen und prüfen.
global.window = {};
['../data.js','../koordinaten.js','../dfb-2026.js','../js/historie.js', '../js/titel.js','../js/start.js','../js/farben.js', '../js/config.js','../js/core.js','../js/schedule.js','../js/season.js','../js/cups.js','../js/reputation.js','../js/stats.js','../js/game.js'].forEach(f => require(f));
FR.save = function () {};
const ALT = require('./start-alt.json');
FR.initTeams();
let t0 = Date.now();
const st = FR.newState();
console.log('Neue Saison', Date.now() - t0, 'ms');
const fails = [];
// Terminierung: die letzten beiden Spieltage sind ein eigener Block, auch nach dem Umstellen laufender Saisons
[38, 34, 30].forEach(n => {
  const cover = (bl, was) => { let e = 0; bl.forEach(b => { if (b[0] !== e || b[1] <= b[0]) fails.push('Blöcke ' + was + ' ' + n + ': ' + JSON.stringify(bl)); e = b[1]; }); if (e !== n) fails.push('Blöcke ' + was + ' ' + n + ' Ende ' + e); };
  const neu = FR.blocksOf(n, 2), old = FR.blocksOf(n);
  [neu, FR.blocksOf(n, 1)].forEach(b => { cover(b, 'neu'); if (b[b.length - 1][0] !== n - 2) fails.push('Letzter Block bei ' + n); });
  cover(old, 'alt');
  for (let f = 0; f <= old.length; f++) {
    const pack = { days: new Array(n), fixed: f };
    FR.splitFinalBlock(pack);
    const now = FR.packBlocks(pack);
    // bis hierhin war angesetzt: die neue Einteilung muss genau dort weitermachen
    const was = f ? old[f - 1][1] : 0, start = f < now.length ? now[f][0] : n;
    if (was !== start) fails.push('Umstellen ' + n + ' nach ' + f + ' Blöcken: ' + was + ' / ' + start);
  }
});
const N = +process.argv[2] || 4;
for (let k = 0; k < N; k++) {
  const s = FR.current(st);
  t0 = Date.now();
  FR.simSeason(s);
  const p = FR.progress(s);
  if (!p.done) fails.push(s.name + ' nicht fertig ' + JSON.stringify(p));
  // Prüfungen
  const all = {};
  FR.leaguesOf(s).forEach(l => {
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
  // Landespokale: höchstens 64, alle Ligavereine dabei, 16 geloste Amateure nur bei vollem Feld, keine Vorrunde
  FR.cupList(s).filter(FR.isLand).forEach(c => {
    const cand = FR.TEAM_LIST.filter(t => t.bl === c.key && FR.levelOf(s, t.id) >= 3).map(t => t.id), f = c.rounds[0];
    if (c.teams.length !== Math.min(64, cand.length) || (c.lucky || []).length !== (cand.length > 64 ? Math.min(16, 64 - cand.filter(id => FR.leagueOf(s, id)).length) : 0)) fails.push(s.name + ' ' + c.key + ' Feld ' + c.teams.length);
    if (cand.some(id => FR.leagueOf(s, id) && c.teams.indexOf(id) < 0)) fails.push(s.name + ' ' + c.key + ' Ligaverein fehlt');
    if (c.names[0] === 'Vorrunde' || f.ties.length * 2 + (f.byes || []).length !== c.teams.length) fails.push(s.name + ' ' + c.key + ' erste Runde');
  });
  // DFL-Pokal: 96 Vereine, die vier Bundesligen und je Regionalliga vier (nach der Vorsaison, siehe test-umbau.js); 1. Runde die 64 Letzten am Wochenende, die besten 32
  // Freilos; ab der 2. Runde 64, Los komplett zufällig; Finale Samstag neutral; Rangfolge nach der letzten Saison;
  // 1. Runde jeder Vorrunden-Sieger gegen einen Gesetzten (64); niedrigere Liga zu Hause
  const dfl = s.cups.dfl;
  if (!dfl) fails.push(s.name + ' ohne DFL-Pokal');
  else {
    if (dfl.teams.length !== 96 || new Set(dfl.teams).size !== 96) fails.push(s.name + ' DFL Teilnehmer ' + dfl.teams.length);
    if (FR.leaguesOf(s).some(l => l.level <= 4 && s.leagues[l.id].teams.some(id => dfl.teams.indexOf(id) < 0))) fails.push(s.name + ' DFL ohne einen Verein aus den vier Bundesligen');
    const [r0, r1, r2] = dfl.rounds, top = dfl.teams.slice(0, 32), isTop = {};
    top.forEach(id => { isTop[id] = 1; });
    if (dfl.v !== 5 || r0.name !== '1. Runde' || r0.ties.length !== 32 || r0.byes.join() !== top.join()) fails.push(s.name + ' DFL 1. Runde ' + r0.ties.length);
    if (r0.ties.some(t => isTop[t.h] || isTop[t.a])) fails.push(s.name + ' DFL Gesetzter in der 1. Runde');
    if (r0.ties.some(t => ['Fr', 'Sa', 'So'].indexOf(t.d) < 0)) fails.push(s.name + ' DFL 1. Runde nicht am Wochenende');
    if (!r1 || r1.ties.length !== 32) fails.push(s.name + ' DFL 2. Runde ' + (r1 && r1.ties.length));
    if (!r2 || r2.name !== '3. Runde' || r2.ties.length !== 16) fails.push(s.name + ' DFL 3. Runde ' + (r2 && r2.ties.length));
    const fin = dfl.rounds[6] && dfl.rounds[6].ties[0];
    if (!fin || fin.d !== 'Sa' || fin.t !== '20:45') fails.push(s.name + ' DFL Finale nicht Samstag 20:45');
    if (dfl.weeks.some((w, i) => i && w <= dfl.weeks[i - 1])) fails.push(s.name + ' DFL Wochen nicht aufsteigend');
    if (k > 0) { const pv = st.seasons[k - 1], pl = dfl.teams.map(id => FR.dflPlace(s, pv, id)); if (pl.some((p, i) => i && (p[0] < pl[i - 1][0] || (p[0] === pl[i - 1][0] && p[1] < pl[i - 1][1])))) fails.push(s.name + ' DFL Rangfolge nicht nach der letzten Saison'); }
    if (dfl.rounds.length !== 7 || !FR.cupChampion(dfl)) fails.push(s.name + ' DFL Runden ' + dfl.rounds.length);
    dfl.rounds.forEach(r => r.ties.forEach(t => {
      if (r.name === 'Finale') { if (!t.n) fails.push('DFL Finale nicht neutral'); return; }
      if (!t.d || !t.t) fails.push('DFL ohne Termin ' + r.name);
    }));
    if (k === 0) { const lv = ids => JSON.stringify(ids.reduce((o, id) => (o[FR.leagueOf(s, id)] = (o[FR.leagueOf(s, id)] || 0) + 1, o), {})); console.log('DFL 1. Runde', lv([].concat(...dfl.rounds[0].ties.map(t => [t.h, t.a]))), 'Freilos', lv(dfl.rounds[0].byes), '· Sieger', FR.nameOf(FR.cupChampion(dfl))); }
  }
  // DFB-Pokal: 64 verschiedene Teilnehmer, alle auch in der 1. Runde; in der ersten Saison das reale Feld
  { const f = new Set(s.cups.dfb.teams), r1 = new Set([].concat(...s.cups.dfb.rounds[0].ties.map(t => [t.h, t.a])));
    if (f.size !== 64 || r1.size !== 64) fails.push(s.name + ' DFB Teilnehmer ' + f.size + ' / ' + r1.size);
    // dazu alle 40 der Vorsaison (auch die Absteiger) und die besten 8 der 3. Bundesliga
    if (k > 0) ['BL', 'BL2', 'BL3'].forEach(l => FR.table(st.seasons[k - 1], l).slice(0, l === 'BL3' ? 8 : 20).forEach(r => { if (!f.has(r.id)) fails.push(s.name + ' DFB ohne ' + FR.nameOf(r.id) + ' (Vorsaison ' + l + ', Platz ' + r.pl + ')'); }));
    // Amateurtopf (Heimteams der 1. Runde): Platz 13-20 der 2. und 1-8 der 3. Bundesliga der Vorsaison, dazu 16 über die Landespokale
    if (k > 0) { const am = new Set(s.cups.dfb.rounds[0].ties.map(t => t.h)), pv = st.seasons[k - 1];
      const soll = FR.table(pv, 'BL2').slice(12).concat(FR.table(pv, 'BL3').slice(0, 8)).map(r => r.id), pro = FR.table(pv, 'BL').concat(FR.table(pv, 'BL2').slice(0, 12)).map(r => r.id);
      if (soll.some(id => !am.has(id)) || pro.some(id => am.has(id)) || am.size !== 32) fails.push(s.name + ' DFB Töpfe falsch'); }
    if (k === 0) window.FR_DFB_2627.ids.forEach(id => { if (!f.has(id)) fails.push('DFB 2026/27 ohne ' + FR.nameOf(id)); });
    else ['BL', 'BL2'].forEach(l => s.leagues[l].teams.forEach(id => { if (!f.has(id) || !r1.has(id)) fails.push(s.name + ' DFB ohne ' + FR.nameOf(id) + ' (' + l + ')'); })); }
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
console.log('JSON-Größe je Saison ca.', Math.round(JSON.stringify(st).length / st.seasons.length / 1024), 'KB');
// Entscheidungsspiel: je Liga zwei (bzw. drei) in allem gleiche Vereine an der Spitze, in jeder Liga
[2, 3].forEach(k => {
  const st2 = FR.newState(), keep = FR.state; FR.state = st2; FR.invalidateAll();
  if (k === 3) st2.seasons[0] = FR.createSeason(ALT.year, ALT.leagues, null); // einmal die frühere Form mit Relegation
  FR.invalidateAll();
  const s = FR.current(st2), T = {};
  FR.leaguesOf(s).forEach(l => { const t = T[l.id] = s.leagues[l.id].teams.slice().reverse();
    s.leagues[l.id].days.forEach(d => d.forEach(m => { const i = t.indexOf(m[0]), j = t.indexOf(m[1]); m[2] = i < k && j < k ? 0 : i < j ? 1 : 0; m[3] = i < k && j < k ? 0 : j < i ? 1 : 0; })); });
  FR.syncRelegation(s); FR.invalidate();
  FR.leaguesOf(s).forEach(l => { const D = FR.deciders(s, l.id), t = T[l.id];
    if (D.length !== k * (k - 1) / 2) fails.push('Entscheidungsspiel fehlt ' + l.id + ' ' + D.length);
    if (FR.leagueDone(s, l.id) || FR.table(s, l.id)[0].id !== t[k - 1]) fails.push('Offenes Entscheidungsspiel ' + l.id); });
  if (Object.keys(s.relegation).length || FR.progress(s).relegation || Object.keys(FR.relOf(s)).length !== (k === 3 ? 2 : 0)) fails.push('Relegation vor dem Entscheidungsspiel');
  const pts = FR.table(s, 'BL')[0].pkt, D = FR.deciders(s, 'BL');
  D.forEach((g, i) => { const w = T.BL[0] === g.h || T.BL[0] === g.a ? T.BL[0] : g.h; FR.setDecider(s, 'BL', i, 1, 1); if (FR.cupWinner(g)) fails.push('Unentschieden entscheidet'); FR.setDeciderPens(s, 'BL', i, g.h === w ? 5 : 3, g.h === w ? 3 : 5); });
  const r = FR.table(s, 'BL'); if (r[0].id !== T.BL[0] || r[0].pkt !== pts || r[0].pl !== 1) fails.push('Sieger des Entscheidungsspiels nicht vorne');
  FR.simSeason(s); FR.autoPicks(s);
  if (!FR.progress(s).done || FR.openDeciders(s).length) fails.push('Saison mit Entscheidungsspiel nicht fertig');
  const first = FR.table(s, 'BL')[0].id, n = FR.allMatches().filter(m => m.c === 'ENT').length;
  if (n !== FR.leaguesOf(s).length * k * (k - 1) / 2) fails.push('Entscheidungsspiele in der Statistik ' + n);
  if (!FR.nextSeason(st2) || FR.table(s, 'BL')[0].id !== first) fails.push('Saisonwechsel mit Entscheidungsspiel');
  FR.state = keep; FR.invalidateAll();
});
// Echte Ligahistorie: kein Verein zweimal im Jahr, Platz passt zur Liga, jede Liga eine Ebene, kein Platz doppelt vergeben
{
  const H = window.FR_HIST, T = {};
  // bekannte Fälle ohne zweite Quelle
  const KNOWN = ['t1415+t232', 't1709+t833', 't1944+t716'];
  Object.keys(FR.MERGED).forEach(id => (H.rows[id] || []).forEach(r => { if (!(H.rows[FR.MERGED[id]] || []).some(x => x[0] === r[0])) fails.push('Historie ' + id + ' fehlt beim Nachfolger: ' + r); }));
  Object.keys(H.rows).forEach(id => {
    if (FR.MERGED[id]) return; // steht noch einmal beim Nachfolger
    const ys = {};
    H.rows[id].forEach(r => {
      if (ys[r[0]]) fails.push('Historie doppeltes Jahr ' + id + ' ' + r[0]);
      ys[r[0]] = 1;
      if (!H.ligas[r[4]] || !(r[2] >= 1 && r[2] <= r[3]) || r[1] < 1 || r[1] > 7) fails.push('Historie ' + id + ' ' + r);
      const k = r[0] + '|' + H.ligas[r[4]];
      (T[k] = T[k] || []).push([id].concat(r));
    });
  });
  Object.keys(T).forEach(k => {
    const by = {};
    if (T[k].some(x => x[2] !== T[k][0][2])) fails.push('Historie ' + k + ' auf zwei Ebenen');
    T[k].forEach(x => (by[x[3]] = by[x[3]] || []).push(x[0]));
    if (!/in Staffeln/.test(k)) Object.keys(by).forEach(p => { if (by[p].length > 1 && KNOWN.indexOf(by[p].sort().join('+')) < 0) fails.push('Historie ' + k + ' Platz ' + p + ' doppelt: ' + by[p].join(', ')); });
  });
  for (let y = 2000; y <= 2025; y++) {
    const n = (T[y + '|Bundesliga'] || []).length, z = (T[y + '|2. Bundesliga'] || []).length;
    if (n < 17 || z < 17) fails.push('Historie ' + y + ': Bundesliga ' + n + ', 2. Bundesliga ' + z); // RB Leipzig gibt es im Rechner nicht
  }
}
console.log(fails.length ? 'FEHLER:\n' + fails.slice(0, 30).join('\n') : 'Alle Prüfungen bestanden.');
