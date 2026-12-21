// Kerntest ohne Browser: mehrere Saisons durchspielen und prüfen.
global.window = {};
['../data.js','../koordinaten.js','../dfb-2026.js','../js/historie.js', '../js/titel.js','../js/start.js','../js/config.js','../js/core.js','../js/schedule.js','../js/season.js','../js/cups.js','../js/reputation.js','../js/stats.js','../js/game.js','../js/bp.js'].forEach(f => require(f));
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
  // Bundesland-Pokal
  if (s.bp) {
    const bp = s.bp, lp = bp.st.LP;
    if (bp.order.length !== 64) fails.push(s.name + ' BP Teilnehmer ' + bp.order.length);
    const direct = bp.order.filter(id => bp.field[id].entry === 'LP').length;
    if (direct !== FR.bpFlow().direct || direct + FR.bpFlow().quali !== 32) fails.push(s.name + ' BP direkt ' + direct);
    if (bp.holder && bp.field[bp.holder].entry !== 'LP') fails.push(s.name + ' BP Titelverteidiger nicht direkt');
    if (!lp || lp.teams.length !== 32) fails.push(s.name + ' BP Ligaphase ' + (lp && lp.teams.length));
    else {
      const potOf = {}; lp.pots.forEach((p, i) => p.forEach(id => potOf[id] = i));
      const games = {}, opp = {};
      lp.days.forEach(d => { if (d.length !== 16) fails.push('BP Spieltag ' + d.length); const seen = {}; d.forEach(m => { [0, 1].forEach(k => { if (seen[m[k]]) fails.push('BP doppelt am Spieltag'); seen[m[k]] = 1; (games[m[k]] = games[m[k]] || []).push(k ? 'A' : 'H'); (opp[m[k]] = opp[m[k]] || []).push(m[1 - k]); }); }); });
      lp.teams.forEach(id => {
        const g = games[id] || [], o = opp[id] || [];
        if (g.length !== 8 || g.filter(x => x === 'H').length !== 4) fails.push('BP Heim/Auswärts ' + id + ' ' + g.join(''));
        const pc = [0, 0, 0, 0], sc = {};
        o.forEach(x => { pc[potOf[x]]++; const b = FR.team(x).bl; sc[b] = (sc[b] || 0) + 1; if (b === FR.team(id).bl) fails.push('BP gleiches Land ' + id + ' ' + x); });
        if (pc.some(c => c !== 2)) fails.push('BP Töpfe ' + id + ' ' + pc);
        if (Object.values(sc).some(c => c > 2)) fails.push('BP mehr als 2 aus einem Land ' + id);
        if (new Set(o).size !== 8) fails.push('BP Gegner doppelt ' + id);
        // streng abwechselnd: H-A-H-A oder A-H-A-H
        let dbl = 0, tri = 0; for (let i = 1; i < 8; i++) { if (g[i] === g[i - 1]) dbl++; if (i > 1 && g[i] === g[i - 1] && g[i] === g[i - 2]) tri++; }
        if (dbl) fails.push('BP H/A-Folge ' + id + ' ' + g.join(''));
      });
    }
    if (!FR.bpChampion(bp)) fails.push(s.name + ' BP ohne Sieger');
    ['Q1', 'Q2', 'Q3', 'PO', 'KP', 'AF', 'VF', 'HF'].forEach((k, i) => { const n = bp.st[k] ? bp.st[k].ties.length : 0; if (n !== [4, 8, 10, 10, 8, 8, 4, 2][i]) fails.push(s.name + ' BP ' + k + ' ' + n); });
    // nie zwei aus demselben Land: Qualifikation und K.-o.-Play-offs (Ligaphase oben)
    ['Q1', 'Q2', 'Q3', 'PO', 'KP'].forEach(k => bp.st[k].ties.forEach(t => { if (FR.team(t.legs[0][0]).bl === FR.team(t.legs[0][1]).bl) fails.push('BP ' + k + ' gleiches Land'); }));
    // K.-o.-Play-offs: Gesetzte (9–16) gegen 17–24, je Gruppe zwei Duelle
    const pl = {}; FR.bpTable(s).forEach(r => pl[r.id] = r.pl);
    bp.st.KP.ties.forEach(t => { const hi = pl[t.legs[1][0]], lo = pl[t.legs[0][0]]; if (hi < 9 || hi > 16 || lo < 17 || lo > 24) fails.push('BP KP Plätze ' + hi + '/' + lo); });
    [0, 1, 2, 3].forEach(g => { if (bp.st.KP.ties.filter(t => t.g === g).length !== 2) fails.push('BP KP Gruppe ' + g); });
    if (k === 0) console.log('BP Länder', bp.states.map(x => x.rank + '.' + x.st + ' ' + x.coef.toFixed(1)).join(', '));
    console.log('BP-Sieger', FR.nameOf(FR.bpChampion(bp)), '· Finale', FR.cupScore(bp.st.F.ties[0]), FR.nameOf(FR.bpFinalist(bp)));
  } else if (k > 0) fails.push(s.name + ' ohne BP');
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
