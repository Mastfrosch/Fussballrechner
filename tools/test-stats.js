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
FR.ALL_LEAGUES.forEach(l => FR.eternalTable(l.id).forEach(r => { const e = ew[l.id][r.id]; ['j','sp','s','u','n','tg','gt','pkt','titles'].forEach(k => ok(e[k] === r[k], 'Ewige Tabelle ' + k, l.id)); }));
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
  FR.ALL_LEAGUES.forEach(l => ok(champs[l.id].filter(x => x[1] === id).map(x => x[0]).join() === (t.leagues[l.id] || []).join(), 'Vereinstitel Liga', id + l.id));
  // Pokalreichweite
  FR.clubSeasons(id).forEach(r => { [['dfb','DFB'],['dfl','DFL']].forEach(([k, K]) => { const g = ms.filter(m => m.y === r.y && m.k === K); if (g.length) { const last = g[g.length - 1]; const want = last.rd === 'Finale' ? (last.w === id ? 'Sieger' : 'Finale') : last.rd; ok(r[k] === want, 'Erreichte Runde ' + K, id + r.y + ' ' + r[k] + ' statt ' + want); } else ok(!r[k], 'Runde ohne Teilnahme ' + K, id + r[k]); }); });
  const sch = st.seasons.reduce((n, s) => n + FR.clubSchedule(s, id).length, 0); ok(sch === ms.length, 'Spielplan des Vereins vollständig', id + sch + '/' + ms.length);
});
const ts = {}; FR.titleSplit().forEach(x => ts[x.id] = x.calc);
ids.forEach(id => { const c = cupW[id] || {}, t = ts[id] || { bl: 0, dfb: 0, dfl: 0, land: 0, leagues: 0 }; ['dfb','dfl','land'].forEach(k => ok((c[k] || []).length === t[k], 'Titelsammler ' + k, id)); ok(champs.BL.filter(x => x[1] === id).length === t.bl, 'Titelsammler Meister', id); });
// Rekorde
FR.ALL_LEAGUES.forEach(l => { const r = FR.records(l.id, 10), g = raw.filter(m => m.k === l.id), sr = seasonRows[l.id];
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
console.log(checks + ' Prüfungen,', Object.keys(fails).length, 'Fehlerarten');
Object.keys(fails).forEach(k => console.log(' ', k, fails[k].length + '×', fails[k].slice(0, 3).join(' ; ')));
process.exit(Object.keys(fails).length ? 1 : 0);
