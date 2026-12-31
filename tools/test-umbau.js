// Wechsel zur 4. Bundesliga: laufender Spielstand aus der früheren Form (4. Liga Nordost/Südwest, Relegation), Übergangssaison,
// neue Form mit Oberligen. Prüft Größen, Auf- und Abstieg, DFL-Pokal, Ansehen, alte Saisons, Zurücknehmen. Aufruf: node tools/test-umbau.js [Läufe]
globalThis.window = globalThis;
['data.js', 'koordinaten.js', 'dfb-2026.js', 'js/historie.js', 'js/titel.js', 'js/start.js', 'js/farben.js', 'js/config.js', 'js/core.js', 'js/schedule.js', 'js/season.js', 'js/cups.js', 'js/reputation.js', 'js/stats.js', 'js/game.js'].forEach(f => require('../' + f));
FR.save = () => {};
FR.initTeams();
const fails = [], bad = (c, t) => { if (c && fails.indexOf(t) < 0) fails.push(t); };
const OLDK = 'BL,BL2,BL3,L4NO,L4SW,RGN,RGNO,RGW,RGS', NEWK = 'BL,BL2,BL3,BL4,RGN,RGNO,RGW,RGS,OLN,OLNO,OLW,OLS';
const keys = s => FR.leaguesOf(s).map(l => l.id).join();
const seen = {}; // vorgekommene Zahl der Vereine von oben je Regionalliga
const snap = s => JSON.stringify([s.leagues, s.relegation, s.cups, s.decider]);
const play = s => { FR.simSeason(s); bad(!FR.progress(s).done, 'Saison nicht fertig'); FR.autoPicks(s); };
// Saison in der früheren Form, wie sie ein Spielstand von vorher enthält (ohne Kennzeichen der Übergangssaison)
const ALT = require('./start-alt.json');
const oldWorld = () => { const st = FR.newState(); st.seasons[0] = FR.createSeason(ALT.year, ALT.leagues, null); FR.invalidateAll(); return st; };
const flow = (s, plan, nx) => {
  // jeder Verein genau einmal, Größen, Bilanz je Liga
  const all = {}, L = FR.leaguesOf(nx);
  L.forEach(l => { const t = nx.leagues[l.id].teams; bad(t.length !== l.size, 'Größe ' + l.id + ' ' + t.length); t.forEach(id => { bad(all[id], 'doppelt ' + id); all[id] = 1; });
    bad(nx.leagues[l.id].days.length !== (l.size - 1) * 2, 'Spieltage ' + l.id); bad(nx.leagues[l.id].weeks.length !== nx.leagues[l.id].days.length, 'Wochen ' + l.id); });
  plan.moves.forEach(m => { if (m.to !== 'AM') bad(nx.leagues[m.to].teams.indexOf(FR.canonIn(nx, m.id)) < 0, 'Wechsel nicht angekommen ' + m.from + '-' + m.to); else bad(FR.leagueOf(nx, m.id), 'Absteiger noch in einer Liga'); });
};
const RUNS = +process.argv[2] || 6;
for (let r = 0; r < RUNS; r++) {
  const st = oldWorld(), before = [];
  let s = FR.current(st);
  // 1. frühere Form
  bad(keys(s) !== OLDK || s.umbau, 'Saison 1 falsche Form');
  play(s);
  bad(Object.keys(s.relegation).length !== 2, 'keine Relegation in der früheren Form');
  let p = FR.transitionPlan(s);
  bad(p.start.length, 'Startplätze in der früheren Form');
  let nx = FR.nextSeason(st); flow(s, p, nx); before.push([s, snap(s)]);
  // 2. Übergangssaison
  bad(keys(nx) !== OLDK || !nx.umbau, 'Saison 2 ist keine Übergangssaison'); bad(nx.relWeeks.length, 'Übergangssaison mit Relegationsterminen');
  s = nx; play(s);
  bad(Object.keys(s.relegation).length, 'Relegation in der Übergangssaison');
  p = FR.transitionPlan(s);
  const T = lid => FR.table(s, lid).map(x => x.id);
  const want = T('BL3').slice(16).concat(T('L4NO').slice(2, 8), T('L4SW').slice(2, 8), FR.RGS.map(l => T(l)[0]));
  FR.RGS.forEach(l => { const k = p.k[l], o = FR.olOf(l); bad(p.rgDown[l] !== Math.max(0, k - 1), 'Übergang: ' + p.rgDown[l] + ' Absteiger, ' + k + ' von oben'); bad(p.need[o] !== (k ? 15 - k : 15) || p.need[l], 'Übergang: ' + p.need[o] + ' Amateure bei ' + k + ' von oben');
    bad(T('L4NO').concat(T('L4SW')).slice().filter(id => p.next[l].indexOf(id) >= 0).some(id => FR.rgOfTeam(id) !== l), 'Übergang: nicht in der eigenen Region');
    bad(FR.L[l].states.some(st => s.picks[FR.olOf(l)].filter(id => FR.team(id).bl === st).length < 1), 'Übergang: Bundesland ohne Aufsteiger'); });
  nx = FR.nextSeason(st); flow(s, p, nx); before.push([s, snap(s)]);
  bad(keys(nx) !== NEWK || nx.umbau, 'Saison 3 ohne 4. Bundesliga');
  FR.RGS.forEach(l => bad((p.rgDown[l] ? T(l).slice(-p.rgDown[l]) : []).concat(s.picks[FR.olOf(l)].filter(id => nx.leagues[l].teams.indexOf(id) < 0)).sort().join() !== nx.leagues[FR.olOf(l)].teams.slice().sort().join(), 'neue Oberliga falsch besetzt'));
  bad(nx.leagues.BL4.teams.slice().sort().join() !== want.slice().sort().join(), '4. Bundesliga falsch besetzt');
  bad(nx.leagues.BL3.teams.filter(id => T('L4NO').concat(T('L4SW')).indexOf(id) >= 0).length !== 4, 'Aufsteiger aus den 4. Ligen');
  // DFL-Pokal nach der Übergangssaison: alle 96 der Vorsaison
  bad(nx.cups.dfl.teams.slice().sort().join() !== ['BL', 'BL2', 'BL3', 'L4NO', 'L4SW'].reduce((a, l) => a.concat(T(l)), []).sort().join(), 'DFL-Pokal nach dem Übergang');
  // Ansehen der Übergangssaison: kein Abzug für den Abstieg in den 4. Ligen, sonst wie immer
  ['L4NO', 'L4SW'].forEach(l => { const pts = T(l).map(id => FR.ansehenLines(id, s.year + 1).filter(x => x.year === s.year && x.kind === 'liga')[0].pts);
    bad(pts[2] !== 38 || pts[17] !== 28 || pts[8] !== 34, 'Ansehen in der Übergangssaison ' + pts.join(' ')); });
  // Zurücknehmen und noch einmal wechseln
  const sizes = snap(s); FR.undoSeason(st); bad(FR.current(st) !== s || !s.umbau || snap(s) !== sizes, 'Zurücknehmen der Übergangssaison');
  nx = FR.nextSeason(st); bad(keys(nx) !== NEWK, 'nach dem Zurücknehmen falsche Form');
  // 3. ff. neue Form
  for (let y = 0; y < 4; y++) {
    s = nx; play(s); p = FR.transitionPlan(s); const D = T4(s);
    FR.RGS.forEach(l => { const k = p.k[l], d = p.rgDown[l]; seen[k] = (seen[k] || 0) + 1;
      const o = FR.olOf(l), u = [3, 2, 1, 1, 1][k];
      bad(d !== [2, 2, 2, 3, 4][k] || p.rgDown[o] !== d, k + ' von oben: ' + d + '/' + p.rgDown[o] + ' Absteiger'); bad(p.need[o] !== u || p.olUp[o] !== u, k + ' von oben: ' + p.olUp[o] + ' Aufsteiger, ' + p.need[o] + ' Amateure');
      const tl = x => FR.table(s, x).map(r => r.id), nl = x => p.next[x];
      bad(!tl(o).slice(0, u).every(id => nl(l).indexOf(id) >= 0) || !tl(l).slice(16 - d).every(id => nl(o).indexOf(id) >= 0) || !tl(o).slice(14 - d).every(id => FR.OLS.every(z => nl(z).indexOf(id) < 0)), 'Wechsel zwischen Regionalliga und Oberliga'); });
    ['BL4'].forEach(l => { bad(p.moves.filter(m => m.from === l && m.type === 'up').length !== 4 || p.moves.filter(m => m.from === l && m.type === 'down').length !== 4, '4. Bundesliga Auf/Ab'); });
    bad(p.moves.filter(m => m.from === 'BL3' && m.type === 'down').length !== 4, '3. Bundesliga Absteiger');
    { const z = l => { const c = {}; FR.zonesOf(s, l).forEach(x => { c[x[2]] = x[1] - x[0] + 1; }); return c.up + '/' + c.down; }; bad(z('BL2') + z('BL3') + z('BL4') !== '3/33/44/4', 'Tabellenzonen ' + z('BL3') + ' ' + z('BL4')); }
    nx = FR.nextSeason(st); flow(s, p, nx); before.push([s, snap(s)]);
    bad(nx.cups.dfl.teams.length !== 96 || new Set(nx.cups.dfl.teams).size !== 96, 'DFL-Pokal Größe');
    bad(nx.cups.dfl.teams.slice().sort().join() !== D.slice().sort().join(), 'DFL-Pokal: nicht die besten 96 der Vorsaison');
    ['BL', 'BL2', 'BL3', 'BL4'].forEach(l => bad(nx.leagues[l].teams.some(id => nx.cups.dfl.teams.indexOf(id) < 0), 'DFL-Pokal ohne einen Verein aus ' + l));
    // Ansehen: Werte der neuen Form
    const lp = (id, k) => (FR.ansehenLines(id, s.year + 1).filter(x => x.year === s.year && x.kind === k)[0] || {}).pts;
    const tb = l => FR.table(s, l).map(x => x.id);
    bad([lp(tb('BL3')[0], 'liga'), lp(tb('BL3')[19], 'liga'), lp(tb('BL4')[0], 'liga'), lp(tb('BL4')[19], 'liga'), lp(tb('RGS')[0], 'liga'), lp(tb('OLS')[13], 'liga') < 7.1 && lp(tb('OLS')[0], 'liga') >= 13.2 && lp(tb('OLS')[0], 'liga') < lp(tb('RGS')[15], 'liga')].join() !== '151.2,100.2,95.7,60,37.9,true', 'Ansehen neue Form');
    bad(lp(FR.cupChampion(s.cups.dfb), 'dfb') !== 240 || lp(FR.cupChampion(s.cups.dfl), 'dfl') !== 160, 'Pokalpunkte');
    { const last = x => { const t = x.ties; return t.map(q => FR.cupWinner(q) === q.h ? q.a : q.h); }, want = { '1. Runde': 20, '2. Runde': 30, '3. Runde': 40, 'Achtelfinale': 70, 'Viertelfinale': 90, 'Halbfinale': 120, 'Finale': 160 };
      st.seasons.filter(x => x.year <= s.year).forEach(x => x.cups.dfl.rounds.forEach(r => last(r).forEach(id => { const p = (FR.ansehenLines(id, s.year + 1).filter(q => q.year === x.year && q.kind === 'dfl' && !q.title)[0] || {}).pts; bad(p !== want[r.name], x.name + ' DFL-Pokal ' + r.name + ': ' + p); }))); } 
    const lc = s.cups.land.Bayern; bad(lp(FR.cupChampion(lc), 'land') !== 28, 'Landespokal Finale'); bad(lp(lc.rounds[0].ties[0].w || (FR.cupWinner(lc.rounds[0].ties[0]) === lc.rounds[0].ties[0].h ? lc.rounds[0].ties[0].a : lc.rounds[0].ties[0].h), 'land') !== 2, 'Landespokal 1. Runde');
  }
  // alte Saisons unverändert, alte Ligen und Relegation in der Statistik weiter da
  before.forEach(x => bad(snap(x[0]) !== x[1], 'abgeschlossene Saison verändert ' + x[0].name));
  bad(FR.champions('L4NO').length !== 2 || FR.champions('BL4').length !== 4 || FR.champions('RGN').length !== 6, 'Meisterlisten');
  bad(FR.eternalTable('L4SW').reduce((n, x) => n + x.sp, 0) !== 2 * 18 * 34, 'Ewige Tabelle 4. Liga');
  bad(FR.allMatches().filter(m => m.c === 'REL').length !== 4, 'Relegationsspiele');
  bad(FR.records('L4NO', 5).seasons !== 36 || FR.records('BL4', 5).seasons !== 80, 'Rekorde');
  // speichern, laden, weiter
  const copy = JSON.parse(JSON.stringify(st)), rep = JSON.stringify(FR.ansehenAt(nx.year)); FR.state = copy; FR.migrate(copy); FR.invalidateAll();
  bad(JSON.stringify(FR.ansehenAt(FR.current(copy).year)) !== rep, 'Ansehen nach dem Laden anders'); before.forEach((x, i) => bad(snap(copy.seasons[i]) !== x[1], 'Laden ändert Saison ' + i));
}
function T4(s) { let o = []; FR.leaguesOf(s).forEach(l => { const t = FR.table(s, l.id).map(x => x.id); if (l.level <= 5) o = o.concat(l.level <= 4 ? t : t.slice(0, 4)); }); return o; }
// Alle Verteilungen der vier Absteiger der 4. Bundesliga, auch die seltenen
{
  const st = FR.newState(), s = FR.current(st); bad(keys(s) !== NEWK || s.umbau || s.cups.dfl.teams.length !== 96, 'neue Fußballwelt');
  play(s);
  const bl4 = s.leagues.BL4.teams, orig = bl4.slice(), pool = {}; FR.poolOf(s).forEach(id => { const rg = FR.rgOfTeam(id); (pool[rg] = pool[rg] || []).push(id); });
  const T = {}; FR.leaguesOf(s).forEach(l => { T[l.id] = s.leagues[l.id].teams; });
  const real = FR.table; let fake = null;
  FR.table = (x, lid, o) => x === s && lid === 'BL4' && fake ? fake.map((id, i) => ({ id, pl: i + 1 })) : real(x, lid, o);
  for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) for (let c = 0; a + b + c <= 4; c++) {
    const n = [a, b, c, 4 - a - b - c], last = []; FR.RGS.forEach((rg, i) => { for (let z = 0; z < n[i]; z++) last.push(pool[rg][z]); });
    fake = orig.slice(0, 16).concat(last);
    s.leagues.BL4.teams = fake; s.picks = {}; FR.invalidate(); FR.fillPicks(s);
    const p = FR.transitionPlan(s);
    FR.RGS.forEach((rg, i) => { seen[n[i]] = (seen[n[i]] || 0) + 1; const o = FR.olOf(rg); bad(p.rgDown[rg] > 4 || p.rgDown[rg] < 2 || p.need[o] < 1 || p.need[o] > 3 || p.next[o].length !== 14, 'Verteilung ' + n.join('/')); bad(p.next[rg].length !== 16, 'Verteilung ' + n.join('/') + ' ergibt ' + p.next[rg].length); });
    bad(!p.complete, 'Verteilung ' + n.join('/') + ' nicht vollständig');
  }
  FR.table = real;
}
// Übergangssaison mit allen Verteilungen der zehn Absteiger je 4. Liga, auch 10 zu 0: jeder in seiner Region, Ligen immer voll
{
  const st = oldWorld(); play(FR.current(st)); const s = FR.nextSeason(st), pool = {}, real = FR.table; let fake = {};
  FR.poolOf(s).forEach(id => { const rg = FR.rgOfTeam(id); (pool[rg] = pool[rg] || []).push(id); });
  FR.table = (x, lid, o) => x === s && fake[lid] ? fake[lid].map((id, i) => ({ id, pl: i + 1 })) : real(x, lid, o);
  for (let a = 0; a <= 10; a++) {
    const mk = (lid, r1, r2) => s.leagues[lid].teams.slice(0, 8).concat(pool[r1].slice(0, a), pool[r2].slice(0, 10 - a));
    const keep = [s.leagues.L4NO.teams, s.leagues.L4SW.teams];
    fake = { L4NO: mk('L4NO', 'RGN', 'RGNO'), L4SW: mk('L4SW', 'RGW', 'RGS') };
    s.leagues.L4NO.teams = fake.L4NO; s.leagues.L4SW.teams = fake.L4SW; s.picks = {}; FR.invalidate(); FR.fillPicks(s);
    const p = FR.transitionPlan(s);
    FR.RGS.forEach(rg => bad(p.rgDown[rg] !== Math.max(0, p.k[rg] - 1) || p.direct[FR.olOf(rg)] !== (p.k[rg] ? 0 : 1) || p.next[FR.olOf(rg)].length !== 14 || p.next[rg].length !== 16, 'Übergang ' + a + '/' + (10 - a) + ' ' + rg + ': ' + p.rgDown[rg] + ' Absteiger, ' + p.next[rg].length + ' Vereine'));
    bad(!p.complete || p.next.BL4.length !== 20 || p.moves.some(m => m.via === 'Nachbarregion') || Object.values(p.need).reduce((x, y) => x + y) !== 40 || p.k.RGN !== a || p.k.RGS !== 10 - a, 'Übergang ' + a + '/' + (10 - a));
    s.leagues.L4NO.teams = keep[0]; s.leagues.L4SW.teams = keep[1]; fake = {};
  }
  FR.table = real;
}
// Fußballwelt vom 30.12.2026: 4. Bundesliga über Regionalligen mit 18 Vereinen, noch ohne Oberligen
for (let r = 0; r < 3; r++) {
  const st = FR.newState(), c = FR.current(st).leagues, comp = {};
  ['BL', 'BL2', 'BL3', 'BL4'].forEach(l => { comp[l] = c[l].teams.slice(); });
  FR.RGS.forEach(l => { comp[l] = c[l].teams.concat(c[FR.olOf(l)].teams.slice(0, 2)); });
  st.seasons[0] = FR.createSeason(2026, comp, null); FR.invalidateAll();
  let s = FR.current(st); bad(FR.leaguesOf(s) !== FR.LEAGUES_18 || s.leagues.RGN.days.length !== 34, 'Form mit 18'); play(s);
  // damals schon gewählte Aufsteiger wandern in die Oberliga
  const pick = s.picks.OLN.slice(0, 1); s.picks = { RGN: pick }; FR.migrate(st); bad(s.picks.RGN || s.picks.OLN.join() !== pick.join(), 'Auswahl nicht übernommen'); FR.fillPicks(s); bad(s.picks.OLN.indexOf(pick[0]) < 0, 'Auswahl verloren');
  const p = FR.transitionPlan(s), nx = FR.nextSeason(st); flow(s, p, nx); bad(keys(nx) !== NEWK, 'von 18 in die neue Form');
  play(nx); const q = FR.transitionPlan(nx), n2 = FR.nextSeason(st); flow(nx, q, n2);
}
// Oberligen bis zum 31.12.2026 mit vier Konferenzspielen am Samstag und zwei am Sonntag: schon Angesetztes wird beim Laden 3 und 3
for (const bis of [0, 6, 9, 17, 26]) {
  const neu = FR.SLOTS.OL; FR.SLOTS.OL = { slots: neu.slots.map(x => x.slice()), final: neu.final }; FR.SLOTS.OL.slots[0][3] = 4; FR.SLOTS.OL.slots[2][3] = 2;
  const st = FR.newState(), s = FR.current(st);
  FR.OLS.forEach(l => { FR.terminNext(s, l); for (let d = 1; d <= bis; d++) FR.simLeagues(s, l, d); });
  const ohne = () => JSON.stringify(FR.leaguesOf(s).map(l => s.leagues[l.id].days.map(day => day.map(m => FR.L[l.id].level === 6 && m[6] === 'konf' ? m.slice(0, 4).concat(m[5], m[6]) : m)))), z = (day, k) => day.filter(m => m[4] + m[5] + m[6] === k).length;
  const form = () => FR.OLS.map(l => s.leagues[l].days.map(d => d[0][6] === 'offen' || d[0][6] === 'gleich' ? d[0][6] : [z(d, 'Sa14:00konf'), z(d, 'Sa17:00top'), z(d, 'So14:00konf')].join('/'))).reduce((x, y) => x.concat(y), []);
  const vor = ohne(), alt = form(); FR.SLOTS.OL = neu; bad(!alt.includes('4/1/2') || alt.includes('3/1/3'), 'Oberliga alt ' + alt);
  FR.migrate(st); const nach = form();
  bad(ohne() !== vor || nach.some((x, i) => x !== (alt[i] === '4/1/2' ? '3/1/3' : alt[i])), 'Oberliga-Termine bis ' + bis + ': ' + nach.slice(0, 26));
  const stand = JSON.stringify(s.leagues); FR.migrate(st); bad(JSON.stringify(s.leagues) !== stand, 'Oberliga-Termine zweimal umgestellt');
  play(s); bad(form().some(x => x !== '3/1/3' && x !== 'gleich'), 'Oberliga neu angesetzt');
  FR.OLS.forEach(l => { const so = {}; s.leagues[l].days.forEach(d => d.forEach(m => { if (m[4] === 'So') { so[m[0]] = 1; so[m[1]] = 1; } })); bad(Object.keys(so).length !== 14, 'Verein nie sonntags in ' + l); });
}
// Saisons, die bis zum 31.12.2026 mit drei Wechseln zwischen 3. und 4. Bundesliga abgeschlossen wurden, behalten sie; die laufende hat vier
{
  const st = FR.newState(), n = (s, l, t) => FR.transitionPlan(s).moves.filter(m => m.from === l && m.type === t).length;
  const a = FR.current(st); a.tausch = 3; play(a); const b = FR.nextSeason(st); delete a.tausch; delete st.settings.tausch4;
  const neu = JSON.parse(JSON.stringify(st)); FR.state = neu; FR.invalidate(); FR.migrate(neu); FR.invalidateAll();
  const x = neu.seasons[0], y = neu.seasons[1], pts = JSON.stringify(FR.ansehenAt(y.year));
  bad(x.tausch !== 3 || y.tausch || n(x, 'BL3', 'down') !== 3 || n(x, 'BL4', 'up') !== 3 || FR.transitionPlan(x).next.BL4.slice().sort().join() !== y.leagues.BL4.teams.slice().sort().join(), 'abgeschlossene Saison mit drei Wechseln');
  play(y); bad(n(y, 'BL3', 'down') !== 4 || n(y, 'BL4', 'up') !== 4, 'laufende Saison ohne vier Wechsel'); bad(JSON.stringify(FR.ansehenAt(y.year)) !== pts, 'Ansehen');
  const z = FR.nextSeason(neu); flow(y, FR.transitionPlan(y), z); FR.migrate(neu); FR.invalidateAll(); bad(y.tausch || n(y, 'BL4', 'up') !== 4, 'neue Regel nach dem Laden');
  FR.undoSeason(neu); FR.current(neu); bad(FR.current(neu) !== y || n(y, 'BL4', 'up') !== 4, 'Zurücknehmen');
}
bad([0, 1, 2, 3, 4].some(k => !seen[k]), 'nicht alle Verteilungen vorgekommen');
console.log(fails.length ? 'FEHLER:\n' + fails.join('\n') : 'Wechsel zur 4. Bundesliga: alles richtig.');
