// Rechnet Tabellen, Bilanzen, Rekorde, Serien und Titel unabhängig aus den rohen Spielen nach.
// Aufruf: node tools/test-stats.js [Saisons]
global.window = global; global.localStorage = { getItem() { return null; }, setItem() {} };
['data.js','koordinaten.js','dfb-2026.js','js/historie.js','js/titel.js','js/start.js','js/farben.js','js/config.js','js/core.js','js/schedule.js','js/season.js','js/cups.js','js/reputation.js','js/stats.js','js/game.js','js/store.js'].forEach(f => require('../' + f));
FR.save = () => {}; FR.initTeams();
// beginnt in der früheren Form (4. Liga Nordost/Südwest, Relegation), dann Übergangssaison, dann mit der 4. Bundesliga
const ALT = require('./start-alt.json'), st = FR.newState(); FR.state = st; st.seasons[0] = FR.createSeason(ALT.year, ALT.leagues, null); FR.invalidateAll();
const had = l => st.seasons.filter(s => s.leagues[l.id]);
const N = +process.argv[2] || 8, fails = {}; let checks = 0;
const ok = (c, t, d) => { checks++; if (!c) { (fails[t] = fails[t] || []).push(d); } };
for (let i = 0; i < N; i++) { const s = FR.current(st); FR.simSeason(s); FR.autoPicks(s); if (!FR.nextSeason(st)) throw new Error('kein Wechsel ' + s.name); }
{ const s = FR.current(st); FR.simSeason(s); s.status = 'done'; } // laufende, fertig gespielte Saison
FR.invalidateAll();
// Rohspiele
const raw = [];
st.seasons.forEach(s => {
  FR.leaguesOf(s).forEach(l => s.leagues[l.id].days.forEach((d, di) => d.forEach(m => raw.push({ y: s.year, k: l.id, md: di + 1, h: m[0], a: m[1], hg: m[2], ag: m[3], w: m[2] > m[3] ? m[0] : m[3] > m[2] ? m[1] : null }))));
  Object.keys(s.decider || {}).forEach(l => s.decider[l].forEach(t => raw.push({ y: s.year, k: 'ENT', h: t.h, a: t.a, hg: t.hg, ag: t.ag, ph: t.ph, w: FR.cupWinner(t), n: true })));
  Object.keys(s.relegation).forEach(t => s.relegation[t].legs.forEach((m, i) => { const x = s.relegation[t].ext || {}; raw.push({ y: s.year, k: 'REL', h: m[0], a: m[1], hg: m[2], ag: m[3], w: m[2] > m[3] ? m[0] : m[3] > m[2] ? m[1] : i && x.ph != null ? (x.ph > x.pa ? m[0] : m[1]) : null }); }));
  const cups = [['DFB', s.cups.dfb], ['DFL', s.cups.dfl]].concat(Object.keys(s.cups.land).map(k => ['LP:' + k, s.cups.land[k]]));
  cups.forEach(([k, c]) => c.rounds.forEach((r, ri) => r.ties.forEach(t => {
    const w = t.ph != null ? (t.ph > t.pa ? t.h : t.a) : t.hg > t.ag ? t.h : t.a;
    ok(t.ph == null || t.hg === t.ag, 'Elfmeter nur bei Gleichstand', k);
    ok(FR.cupWinner(t) === w, 'Pokalspiel-Sieger', k);
    raw.push({ y: s.year, k, rd: r.name, h: t.h, a: t.a, hg: t.hg, ag: t.ag, ph: t.ph, w, n: !!t.n });
    if (c.rounds[ri + 1]) { const nx = c.rounds[ri + 1]; const ids = [].concat(...nx.ties.map(x => [x.h, x.a]), nx.byes || []); ok(ids.includes(w), 'Sieger in der nächsten Runde', k + r.name); ok(!ids.includes(w === t.h ? t.a : t.h), 'Verlierer ausgeschieden', k); }
    if (r.name === 'Finale') ok(!!t.n === (k === 'DFB' || k === 'DFL'), 'Finale neutral', k + s.year);
  })));
  // Spielplan: jeder gegen jeden, Hin und Rück
  FR.leaguesOf(s).forEach(l => { const seen = {}, T = s.leagues[l.id].teams; let n = 0; s.leagues[l.id].days.forEach(d => { const u = new Set(); d.forEach(m => { seen[m[0] + m[1]] = 1; n++; u.add(m[0]); u.add(m[1]); }); ok(u.size === T.length, 'Jeder einmal je Spieltag', l.id); });
    ok(n === T.length * (T.length - 1) && Object.keys(seen).length === n, 'Doppelrunde vollständig', l.id); });
});
ok(FR.allMatches().length === raw.length, 'Zahl aller Spiele', FR.allMatches().length + '/' + raw.length);
// Tabellen
const tab = (y, lid) => { const s = st.seasons.find(x => x.year === y), T = {}; s.leagues[lid].teams.forEach(id => T[id] = { id, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0 });
  raw.filter(m => m.y === y && m.k === lid).forEach(m => { const h = T[m.h], a = T[m.a]; h.sp++; a.sp++; h.tg += m.hg; h.gt += m.ag; a.tg += m.ag; a.gt += m.hg; if (m.hg > m.ag) { h.s++; a.n++; h.pkt += 3; } else if (m.hg < m.ag) { a.s++; h.n++; a.pkt += 3; } else { h.u++; a.u++; h.pkt++; a.pkt++; } }); return T; };
const ew = {}, champs = {}, seasonRows = {};
st.seasons.forEach((s, si) => FR.leaguesOf(s).forEach(l => {
  const T = tab(s.year, l.id), R = FR.table(s, l.id);
  R.forEach((r, i) => { const x = T[r.id]; ['sp','s','u','n','tg','gt','pkt'].forEach(k => ok(x[k] === r[k], 'Tabelle ' + k, l.id + s.year)); ok(r.pl === i + 1, 'Platznummer', l.id);
    if (i) { const p = R[i - 1]; ok(p.pkt > r.pkt || (p.pkt === r.pkt && (p.tg - p.gt > r.tg - r.gt || (p.tg - p.gt === r.tg - r.gt && p.tg >= r.tg))), 'Tabellenreihenfolge', l.id + s.year); }
    const e = (ew[l.id] = ew[l.id] || {}); const z = e[r.id] = e[r.id] || { j: 0, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, titles: 0 }; z.j++; ['sp','s','u','n','tg','gt','pkt'].forEach(k => z[k] += x[k]); if (i === 0) z.titles++;
    (seasonRows[l.id] = seasonRows[l.id] || []).push(Object.assign({ y: s.year }, x)); });
  (champs[l.id] = champs[l.id] || []).push([s.name, R[0].id]);
  // Tabellenverlauf endet auf dem Tabellenplatz
  if (si === st.seasons.length - 1) { const h = FR.positionHistory(s, l.id); R.forEach(r => ok(h.rows[r.id][h.days - 1] === r.pl, 'Tabellenverlauf Ende', l.id)); }
}));
FR.ALL_LEAGUES.filter(l => ew[l.id] || FR.eternalTable(l.id).length).forEach(l => FR.eternalTable(l.id).forEach(r => { const e = ew[l.id][r.id]; ['j','sp','s','u','n','tg','gt','pkt','titles'].forEach(k => ok(e[k] === r[k], 'Ewige Tabelle ' + k, l.id)); }));
// Ewige Tabelle nur über die letzten Saisons
FR.ALL_LEAGUES.forEach(l => [2, 5, 10].forEach(n => { const ys = FR.eternalSeasons(l.id).slice(-n).map(s => s.year), E = {}; (seasonRows[l.id] || []).filter(x => ys.includes(x.y)).forEach(x => { const e = E[x.id] = E[x.id] || { j: 0, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0 }; e.j++; ['sp','s','u','n','tg','gt','pkt'].forEach(k => e[k] += x[k]); });
  const R = FR.eternalTable(l.id, n); ok(R.length === Object.keys(E).length, 'Ewige Tabelle, Zeitraum: Vereine', l.id + n); R.forEach((r, i) => { ok(E[r.id] && ['j','sp','s','u','n','tg','gt','pkt'].every(k => E[r.id][k] === r[k]) && r.pl === i + 1, 'Ewige Tabelle, Zeitraum', l.id + n); ok(!i || R[i - 1].pkt >= r.pkt, 'Ewige Tabelle, Zeitraum: Reihenfolge', l.id + n); }); }));
// Rückblick je Saison: Meister und Wechsel gegen die Ligen der nächsten Saison, Spiele gegen die Rohspiele
st.seasons.forEach((s, i) => { const R = FR.seasonReview(s), nx = st.seasons[i + 1], M = raw.filter(m => m.y === s.year), d = m => Math.abs(m.hg - m.ag), lv = id => { const l = nx && FR.leagueOf(nx, id); return l ? FR.L[l].level : 9; };
  ok(R.games === M.length, 'Rückblick: Zahl der Spiele', s.name); ok(R.wins.length === 10 && R.wins.map(d).join() === M.map(d).sort((a, b) => b - a).slice(0, 10).join(), 'Rückblick: höchste Siege', s.name);
  ok(R.goals.map(m => m.hg + m.ag).join() === M.filter(m => d(m) <= 2).map(m => m.hg + m.ag).sort((a, b) => b - a).slice(0, 10).join(), 'Rückblick: torreichste enge Spiele', s.name);
  ok(R.leagues.length === FR.leaguesOf(s).length && R.leagues.every(l => l.champ === FR.table(s, l.lid)[0].id), 'Rückblick: Meister', s.name); if (!nx) return;
  ok(R.all, 'Rückblick: alles gespielt', s.name); const E = [].concat(R.euro.cl, R.euro.el, R.euro.ecl), dfb = FR.cupChampion(s.cups.dfb); ok(new Set(E).size === E.length && R.euro.cl.length === 3 && !E.includes(R.leagues[0].champ) && (dfb === R.leagues[0].champ || E.includes(dfb)), 'Rückblick: Europapokal', s.name);
  R.leagues.forEach(l => { const L = FR.L[l.lid].level, T = s.leagues[l.lid].teams, up = T.filter(id => lv(id) < L), down = T.filter(id => lv(id) > L), same = (a, b) => a.slice().sort().join() === b.slice().sort().join();
    if (s.umbau) { ok([...l.ups, ...l.start, ...l.downs].every(m => T.includes(m.id)), 'Rückblick: Übergangssaison', l.lid); return; }
    ok(same(up.filter(id => id !== l.champ), l.ups.map(m => m.id)), 'Rückblick: Aufsteiger', s.name + l.lid); ok(same(down, l.downs.map(m => m.id)), 'Rückblick: Absteiger', s.name + l.lid); });
  ok(R.am.every(m => !FR.leagueOf(s, m.id) && FR.leagueOf(nx, m.id) === m.to), 'Rückblick: neu aus den Amateurligen', s.name);
  const A = FR.ansehenAt(s.year), B = FR.ansehenAt(s.year + 1), D = FR.TEAM_LIST.map(t => Math.round((B[t.id] || 0) - (A[t.id] || 0))); if (s.status === 'closed') ok(R.up[0].d === Math.max(...D) && R.down[0].d === Math.min(...D), 'Rückblick: Ansehen', s.name); });
FR.ALL_LEAGUES.forEach(l => ok(FR.champions(l.id).length === had(l).length, 'Meisterliste vollständig', l.id + ' ' + FR.champions(l.id).length));
// Vereine
const ids = FR.TEAM_LIST.map(t => t.id), byId = {}; raw.forEach(m => { (byId[m.h] = byId[m.h] || []).push(m); (byId[m.a] = byId[m.a] || []).push(m); });
const cupW = {}; st.seasons.forEach(s => [['dfb', s.cups.dfb], ['dfl', s.cups.dfl]].concat(Object.values(s.cups.land).map(c => ['land', c])).forEach(([k, c]) => { const f = c.rounds[c.rounds.length - 1].ties[0]; const w = raw.find(m => m.y === s.year && m.h === f.h && m.a === f.a && m.rd === 'Finale').w; ((cupW[w] = cupW[w] || {})[k] = cupW[w][k] || []).push(s.name); }));
ids.forEach(id => {
  const ms = byId[id] || []; const sum = FR.clubSummary(id); const by = {};
  ms.forEach(m => { const k = m.k.startsWith('LP') ? 'LP' : m.k; const b = by[k] = by[k] || { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 }; b.sp++; b.tg += m.h === id ? m.hg : m.ag; b.gt += m.h === id ? m.ag : m.hg; if (m.w === id) b.s++; else if (m.w === null) b.u++; else b.n++; });
  ok(sum.length === Object.keys(by).length, 'Bilanz: Wettbewerbe', id);
  sum.forEach(b => ['sp','s','u','n','tg','gt'].forEach(k => ok(by[b.key][k] === b[k], 'Bilanz ' + k, id + b.key)));
  const op = {}; ms.forEach(m => { const o = m.h === id ? m.a : m.h; const x = op[o] = op[o] || [0, 0, 0, 0]; x[0]++; if (m.w === id) x[1]++; else if (m.w === null) x[2]++; else x[3]++; });
  FR.opponents(id).forEach(o => { const x = op[o.id]; ok(x && x[0] === o.sp && x[1] === o.s && x[2] === o.u && x[3] === o.n, 'Gegnerbilanz', id); });
  if (ms.length) { const o = FR.opponents(id)[0].id, a = FR.h2h(id, o).sum, b = FR.h2h(o, id).sum; ok(a.s === b.n && a.n === b.s && a.u === b.u && a.tg === b.gt, 'Direkter Vergleich spiegelbildlich', id); }
  const t = FR.clubTitles(id), c = cupW[id] || {};
  ['dfb','dfl','land'].forEach(k => ok((c[k] || []).join() === t[k].join(), 'Vereinstitel ' + k, id + ':' + t[k] + '|' + c[k]));
  FR.ALL_LEAGUES.forEach(l => ok((champs[l.id] || []).filter(x => x[1] === id).map(x => x[0]).join() === (t.leagues[l.id] || []).join(), 'Vereinstitel Liga', id + l.id));
  // Pokalreichweite
  FR.clubSeasons(id).forEach(r => { [['dfb','DFB'],['dfl','DFL']].forEach(([k, K]) => { const g = ms.filter(m => m.y === r.y && m.k === K); if (g.length) { const last = g[g.length - 1]; const want = last.rd === 'Finale' ? (last.w === id ? 'Sieger' : 'Finale') : last.rd; ok(r[k] === want, 'Erreichte Runde ' + K, id + r.y + ' ' + r[k] + ' statt ' + want); } else ok(!r[k], 'Runde ohne Teilnahme ' + K, id + r[k]); }); });
  const sch = st.seasons.reduce((n, s) => n + FR.clubSchedule(s, id).length, 0); ok(sch === ms.length, 'Spielplan des Vereins vollständig', id + sch + '/' + ms.length);
});
const ts = {}; FR.titleSplit().forEach(x => ts[x.id] = x.calc);
ids.forEach(id => { const c = cupW[id] || {}, t = ts[id] || { bl: 0, dfb: 0, dfl: 0, land: 0, leagues: 0 }; ['dfb','dfl','land'].forEach(k => ok((c[k] || []).length === t[k], 'Titelsammler ' + k, id)); ok(champs.BL.filter(x => x[1] === id).length === t.bl, 'Titelsammler Meister', id); });
// Rekorde
FR.ALL_LEAGUES.filter(l => seasonRows[l.id]).forEach(l => { const r = FR.records(l.id, 10), g = raw.filter(m => m.k === l.id), sr = seasonRows[l.id];
  ok(r.games === g.length, 'Rekorde Spiele', l.id); ok(Math.abs(r.wins[0].hg - r.wins[0].ag) === Math.max(...g.map(m => Math.abs(m.hg - m.ag))), 'Höchster Sieg', l.id); ok(r.goals[0].hg + r.goals[0].ag === Math.max(...g.map(m => m.hg + m.ag)), 'Torreichstes', l.id);
  [['mostPts','pkt',1],['fewestPts','pkt',0],['mostGoals','tg',1],['fewestGoals','tg',0],['mostWins','s',1],['fewestWins','s',0],['mostLosses','n',1],['fewestLosses','n',0]].forEach(([k, f, d]) => ok(r[k][0][f] === Math[d ? 'max' : 'min'](...sr.map(x => x[f])), 'Rekord ' + k, l.id));
  const best = { S: 0, U: 0, N: 0, unb: 0 }; new Set([].concat(...g.map(m => [m.h, m.a]))).forEach(id => { const c = { S: 0, U: 0, N: 0, unb: 0 }; let py = null; g.filter(m => m.h === id || m.a === id).sort((a, b) => a.y - b.y || a.md - b.md).forEach(m => { if (py !== null && m.y > py + 1) Object.keys(c).forEach(k => c[k] = 0); py = m.y; const e = m.w === id ? 'S' : m.w === null ? 'U' : 'N'; ['S','U','N'].forEach(k => c[k] = k === e ? c[k] + 1 : 0); c.unb = e === 'N' ? 0 : c.unb + 1; Object.keys(c).forEach(k => best[k] = Math.max(best[k], c[k])); }); });
  Object.keys(best).forEach(k => ok((r.runs[k][0] || { n: 1 }).n === Math.max(best[k], 1), 'Serie ' + k, l.id + (r.runs[k][0] || {}).n + '/' + best[k])); });
st.seasons.forEach((s, i) => ['dfb', 'dfl', 'Bayern', 'Berlin'].forEach(k => { const p = FR.cupPart(s, k), c = FR.cupByKey(s, k);
  c.teams.forEach(id => ok(p[id] === st.seasons.slice(0, i + 1).filter(x => FR.cupByKey(x, k).teams.includes(id)).length, 'Teilnahmen', k + id)); }));
['DFB','DFL','LP:Bayern'].forEach(k => ok(FR.records(k, 10).games === raw.filter(m => m.k === k).length, 'Pokalrekorde Spiele', k));
// Auf-/Absteiger: Vereine der nächsten Saison
st.seasons.slice(0, -1).forEach((s, i) => { const nx = st.seasons[i + 1], all = []; FR.leaguesOf(nx).forEach(l => { ok(nx.leagues[l.id].teams.length === l.size, 'Ligagröße', l.id); all.push(...nx.leagues[l.id].teams); }); ok(new Set(all).size === all.length, 'Verein nur in einer Liga', nx.name); });
// Ausgeglichene Aufsteiger
if (FR.pickQuota) st.seasons.slice(0, -1).forEach(s => Object.keys(s.picks).forEach(rg => { const c = FR.L[rg].states.map(b => s.picks[rg].filter(id => FR.team(id).bl === b).length); ok(Math.max(...c) - Math.min(...c) <= 1, 'Aufsteiger ausgeglichen', rg + s.name + c); }));
// Werdegänge: aus den Ligen der Vereine je Saison (nicht aus dem Plan) neu gerechnet, alle Strecken durchprobiert
{ const C = FR.careers(), S = st.seasons, lv = (s, id) => { const l = FR.leaguesOf(s).find(x => s.leagues[x.id].teams.includes(id)); return l ? l.level : 9; }, lg = (s, id) => (FR.leaguesOf(s).find(x => s.leagues[x.id].teams.includes(id)) || {}).id || null;
  const fus = new Set([].concat(...Object.entries(FR.MERGED))), U = {}, D = {}, Y = {}; C.climbs.forEach(x => U[x.id] = x); C.falls.forEach(x => D[x.id] = x); C.yoyo.forEach(x => Y[x.id] = x); let most = 0;
  ids.filter(id => !fus.has(id)).forEach(id => {
    const L = S.map(s => lv(s, id)), step = L.slice(1).map((x, i) => Math.sign(L[i] - x)), up = step.filter(x => x > 0).length, dn = step.filter(x => x < 0).length;
    ok((Y[id] ? Y[id].up + '/' + Y[id].down : '0/0') === up + '/' + dn, 'Auf und Ab', id + up + '/' + dn); most = Math.max(most, up + dn);
    const best = dir => { let n = 0, y = 0; for (let i = 0; i < step.length; i++) for (let j = i + 1; j <= step.length; j++) { const q = dir * step.slice(i, j).reduce((a, b) => a + b, 0); if (q > n || (q === n && n && j - i < y)) { n = q; y = j - i; } } return [n, y]; };
    [[U, 1], [D, -1]].forEach(([M, dir]) => { const [n, y] = best(dir), x = M[id]; ok(n < 2 ? !x : x && x.n === n && x.years === y && x.to.y - x.from.y === y, dir > 0 ? 'Größter Aufstieg' : 'Tiefster Absturz', id + ' ' + n + '/' + y);
      if (x) ok(x.from.lid === lg(S.find(s => s.year === x.from.y), id) && x.to.lid === lg(S.find(s => s.year === x.to.y), id), 'Ligen der Strecke', id); });
    const mine = C.stays.filter(x => x.id === id), runs = []; S.forEach((s, i) => { const l = lg(s, id); if (!l) return; const p = runs[runs.length - 1]; if (p && p.l === l && p.b === s.year - 1) { p.b = s.year; p.n++; } else runs.push({ l, a: s.year, b: s.year, n: 1 }); });
    ok(mine.map(x => x.lid + x.from + x.to + x.n + (x.live ? 1 : 0)).sort().join() === runs.map(r => r.l + r.a + r.b + r.n + (r.b === S[S.length - 1].year ? 1 : 0)).sort().join(), 'Am längsten dabei', id);
  });
  ok(C.yoyo[0].n >= most, 'Auf und Ab Reihenfolge', most); ['climbs', 'falls'].forEach(k => C[k].forEach((x, i, a) => ok(!i || a[i - 1].n > x.n || (a[i - 1].n === x.n && a[i - 1].years <= x.years), 'Werdegänge Reihenfolge', k)));
  ids.forEach(id => { if (fus.has(id)) return; const t = FR.clubTitles(id); ok(!Y[id] || (t.ups === Y[id].up && t.downs === Y[id].down), 'Auf und Ab wie auf der Vereinsseite', id + t.ups + '/' + t.downs); });
}
// Herbstmeister: Punkte, Tordifferenz und Tore der Hinrunde aus den rohen Spielen
FR.ALL_LEAGUES.forEach(l => { const A = FR.autumn(l.id); ok(A.length === had(l).length, 'Herbstmeister vollständig', l.id);
  A.forEach(x => { const s = st.seasons.find(q => q.year === x.y), half = s.leagues[l.id].days.length / 2, t = {}; raw.filter(m => m.k === l.id && m.y === x.y && m.md <= half).forEach(m => [[m.h, m.hg, m.ag], [m.a, m.ag, m.hg]].forEach(([id, a, b]) => { const r = t[id] = t[id] || [0, 0, 0]; r[0] += a > b ? 3 : a === b ? 1 : 0; r[1] += a - b; r[2] += a; }));
    const v = r => r[0] * 1e6 + (r[1] + 500) * 1e3 + r[2], top = Math.max(...Object.values(t).map(v)); ok(v(t[x.id]) === top && t[x.id][0] === x.pkt, 'Herbstmeister', l.id + x.y);
    const e = FR.table(s, l.id); ok(e[x.pl - 1].id === x.id && e[0].id === x.champ && x.done, 'Herbstmeister am Ende', l.id + x.y); }); });
// Pokalüberraschungen aus den rohen Spielen: Liga und Ansehen neu bestimmt
{ const lvl = (s, id) => { const l = FR.leaguesOf(s).find(x => s.leagues[x.id].teams.includes(id)); return l ? l.level : FR.olsOf(s).length ? 7 : 6; };
  ['DFB', 'DFL'].forEach(k => { const want = [], U = FR.upsets(k);
    raw.filter(m => m.k === k).forEach(m => { const s = st.seasons.find(x => x.year === m.y), lo = m.w === m.h ? m.a : m.h, d = lvl(s, m.w) - lvl(s, lo); if (d < 1) return;
      const A = FR.ansehenAt(m.y), q = Math.log10(((A[lo] || 0) + 100) / ((A[m.w] || 0) + 100)), v = Math.round((d + Math.min(2, Math.max(-1, q))) * 10) / 10; if (v >= 2) want.push([m.y, m.rd, m.w, lo, d, v].join()); });
    ok(U.list.map(x => [x.m.y, x.m.rd, x.win, x.lose, x.d, x.v].join()).sort().join('|') === want.sort().join('|'), 'Pokalüberraschungen', k + ' ' + U.list.length + '/' + want.length);
    ok(U.list.every((x, i, a) => !i || a[i - 1].v >= x.v), 'Überraschungen Reihenfolge', k); ok(U.clubs.reduce((n, c) => n + c.n, 0) === want.length && U.clubs.every(c => c.best.v === Math.max(...U.list.filter(x => x.win === c.id).map(x => x.v))), 'Meiste Überraschungen', k); }); }
// Bundesländer im Wandel
[1, 2, 3].forEach(mx => { const D = FR.landYears(mx); st.seasons.forEach(s => { const i = D.years.indexOf(s.year), c = {}; FR.leaguesOf(s).filter(l => l.level <= mx).forEach(l => s.leagues[l.id].teams.forEach(id => { const b = FR.team(id).bl; c[b] = (c[b] || 0) + 1; }));
    ok(FR.STATES.every(b => D.by[b][i] === (c[b] || 0)) && FR.STATES.reduce((n, b) => n + D.by[b][i], 0) === 20 * mx, 'Vereine je Bundesland', s.name + mx); });
  D.years.filter(y => y < st.seasons[0].year).forEach((y, i) => FR.STATES.forEach(b => ok(D.by[b][i] === FR.TEAM_LIST.filter(t => t.bl === b && (FR_HIST.rows[t.id] || []).some(r => r[0] === y && r[1] <= mx)).length, 'Vereine je Bundesland real', b + y))); });
// Lieblingsgegner und Angstgegner: kein anderer Gegner ist besser oder schlechter
ids.forEach(id => { const R = FR.bestWorst(id), by = {}; (byId[id] || []).forEach(m => { const o = m.h === id ? m.a : m.h, x = by[o] = by[o] || [0, 0, 0]; x[0]++; x[1] += m.w === id ? 1 : m.w ? -1 : 0; x[2] += m.h === id ? m.hg - m.ag : m.ag - m.hg; });
  const L = Object.keys(by).filter(o => by[o][0] >= 3), up = Math.max(0, ...L.map(o => by[o][1])), dn = Math.min(0, ...L.map(o => by[o][1])), val = o => by[o.id][1];
  ok(up ? R.best && val(R.best) === up && by[R.best.id][2] === Math.max(...L.filter(o => by[o][1] === up).map(o => by[o][2])) : !R.best, 'Lieblingsgegner', id); ok(dn ? R.worst && val(R.worst) === dn && by[R.worst.id][2] === Math.min(...L.filter(o => by[o][1] === dn).map(o => by[o][2])) : !R.worst, 'Angstgegner', id); });
console.log(checks + ' Prüfungen,', Object.keys(fails).length, 'Fehlerarten');
Object.keys(fails).forEach(k => console.log(' ', k, fails[k].length + '×', fails[k].slice(0, 3).join(' ; ')));
process.exit(Object.keys(fails).length ? 1 : 0);
