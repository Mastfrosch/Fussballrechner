// Wechsel zur 4. Bundesliga: laufender Spielstand aus der früheren Form (4. Liga Nordost/Südwest, Relegation), Übergangssaison,
// neue Form mit Oberligen. Prüft Größen, Auf- und Abstieg, DFL-Pokal, Ansehen, alte Saisons, Zurücknehmen. Aufruf: node tools/test-umbau.js [Läufe]
globalThis.window = globalThis;
['data.js', 'koordinaten.js', 'dfb-2026.js', 'js/historie.js', 'js/titel.js', 'js/start.js', 'js/farben.js', 'js/config.js', 'js/core.js', 'js/schedule.js', 'js/season.js', 'js/cups.js', 'js/reputation.js', 'js/stats.js', 'js/game.js'].forEach(f => require('../' + f));
FR.save = () => {};
FR.initTeams();
const fails = [], bad = (c, t) => { if (c && fails.indexOf(t) < 0) fails.push(t); };
const OLDK = 'BL,BL2,BL3,L4NO,L4SW,RGN,RGNO,RGW,RGS', NEWK = 'BL,BL2,BL3,BL4,RGN,RGNO,RGW,RGS,OLNH,OLNI,OLON,OLOS,OLNW,OLSW,OLBY,OLBW', K14 = 'BL,BL2,BL3,BL4,RGN,RGNO,RGW,RGS,OLN,OLNO,OLW,OLS';
// Gebiete der Oberligen, wie der Nutzer sie am 01.01.2027 festgelegt hat
const LAND = { OLNH: ['Schleswig-Holstein', 'Hamburg', 'Mecklenburg-Vorpommern'], OLNI: ['Niedersachsen', 'Bremen'], OLON: ['Berlin', 'Brandenburg', 'Sachsen-Anhalt'], OLOS: ['Sachsen', 'Thüringen'], OLNW: ['Nordrhein-Westfalen'], OLSW: ['Rheinland-Pfalz', 'Saarland', 'Hessen'], OLBY: ['Bayern'], OLBW: ['Baden-Württemberg'] };
const UNTER = { RGN: ['OLNH', 'OLNI'], RGNO: ['OLON', 'OLOS'], RGW: ['OLNW', 'OLSW'], RGS: ['OLBY', 'OLBW'] }, olVon = id => Object.keys(LAND).find(o => LAND[o].includes(FR.team(id).bl));
const keys = s => FR.leaguesOf(s).map(l => l.id).join();
// Auf- und Abstieg zwischen Regionalliga, Oberligen und Amateuren nach den Regeln vom 01.01.2027, unabhängig vom Plan nachgerechnet
const regeln = (s, p, wo) => {
  const T = l => FR.table(s, l).map(x => x.id), ab = T('BL4').slice(-4), rgVon = id => Object.keys(UNTER).find(g => UNTER[g].includes(olVon(id)));
  const rel = [];
  Object.keys(UNTER).forEach(g => {
    const k = ab.filter(id => rgVon(id) === g).length, d = [2, 2, 3, 4, 5][k], auf = k ? 2 : 3, weg = T(g).slice(-d), tie = (s.relegation || {})[g]; seen[k] = (seen[k] || 0) + 1;
    let sieger = null; if (auf % 2) { rel.push(g); const z = UNTER[g].map(o => T(o)[1]); bad(!tie || z.slice().sort().join() !== [tie.a, tie.b].sort().join(), wo + ': Relegation ' + g + ' nicht zwischen den Zweiten'); sieger = FR.tieWinner(tie); bad(!z.includes(sieger), wo + ': kein Relegationssieger'); }
    bad(p.rgDown[g] !== d, `${wo}: ${g} ${p.rgDown[g]} Absteiger bei ${k} von oben`);
    const up = UNTER[g].map(o => T(o)[0]).concat(sieger || []);
    bad(p.next[g].slice().sort().join() !== T(g).slice(1, 16 - d).concat(up, ab.filter(id => rgVon(id) === g)).sort().join(), `${wo}: ${g} falsch besetzt`);
    UNTER[g].forEach(o => { const c = weg.filter(id => olVon(id) === o), u = 1 + (sieger && T(o).includes(sieger) ? 1 : 0), out = Math.max(1, c.length + 1 - u), am = 12 - (12 - u - out + c.length), kenn = `${c.length} rein, ${u} hoch`;
      arten[kenn] = out + ' runter, ' + am + ' Amateure'; bad(am < 1 || am > 3, wo + ': ' + am + ' Amateure'); bad(p.need[o] !== am || p.olUp[o] !== u || p.rgDown[o] !== out, `${wo}: ${o} ${p.olUp[o]} hoch, ${p.rgDown[o]} runter, ${p.need[o]} Amateure statt ${u}/${out}/${am}`);
      const bleibt = T(o).slice(1, 12 - out).filter(id => id !== sieger), wahl = (s.picks[o] || []); bad(wahl.length !== am || wahl.some(id => olVon(id) !== o || FR.leagueOf(s, id)), wo + ': Auswahl ' + o);
      bad(p.next[o].slice().sort().join() !== bleibt.concat(c, wahl).sort().join(), `${wo}: ${o} falsch besetzt`); });
  });
  bad(Object.keys(s.relegation || {}).sort().join() !== rel.sort().join(), wo + ': Relegationen ' + Object.keys(s.relegation || {}));
};
const arten = {}; let direktes = 0, voll = 0;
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
  FR.RGS.forEach(l => { const k = p.k[l], d = Math.max(0, k - 1), weg = d ? T(l).slice(-d) : []; bad(p.rgDown[l] !== d, 'Übergang: ' + p.rgDown[l] + ' Absteiger, ' + k + ' von oben');
    bad(UNTER[l].reduce((n, o) => n + p.need[o], 0) !== 24 - d + (k ? 0 : 1) || p.need[l], 'Übergang: Amateure bei ' + k + ' von oben'); UNTER[l].forEach(o => { bad(p.need[o] !== 12 - weg.filter(id => olVon(id) === o).length + (p.direct[o] || 0), 'Übergang: ' + o + ' ' + p.need[o]);
      bad(LAND[o].some(b => s.picks[o].filter(id => FR.team(id).bl === b).length < 1), 'Übergang: Bundesland ohne Aufsteiger'); });
    bad(T('L4NO').concat(T('L4SW')).slice().filter(id => p.next[l].indexOf(id) >= 0).some(id => FR.rgOfTeam(id) !== l), 'Übergang: nicht in der eigenen Region'); });
  nx = FR.nextSeason(st); flow(s, p, nx); before.push([s, snap(s)]);
  bad(keys(nx) !== NEWK || nx.umbau, 'Saison 3 ohne 4. Bundesliga');
  FR.RGS.forEach(l => UNTER[l].forEach(o => bad((p.rgDown[l] ? T(l).slice(-p.rgDown[l]).filter(id => olVon(id) === o) : []).concat(s.picks[o].filter(id => nx.leagues[l].teams.indexOf(id) < 0)).sort().join() !== nx.leagues[o].teams.slice().sort().join(), 'neue Oberliga falsch besetzt')));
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
    regeln(s, p, s.name); bad(s.relWeeks.length !== 2, 'keine Termine für die Relegation');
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
    bad([lp(tb('BL3')[0], 'liga'), lp(tb('BL3')[19], 'liga'), lp(tb('BL4')[0], 'liga'), lp(tb('BL4')[19], 'liga'), lp(tb('RGS')[0], 'liga'), FR.OLS.every(o => lp(tb(o)[11], 'liga') < 7.3 && lp(tb(o)[0], 'liga') >= 13.2 && lp(tb(o)[0], 'liga') < lp(tb('RGS')[15], 'liga'))].join() !== '151.2,100.2,95.7,60,37.9,true', 'Ansehen neue Form');
    bad(lp(FR.cupChampion(s.cups.dfb), 'dfb') !== 250 || lp(FR.cupChampion(s.cups.dfl), 'dfl') !== 170, 'Pokalpunkte');
    { const last = x => { const t = x.ties; return t.map(q => FR.cupWinner(q) === q.h ? q.a : q.h); }, want = { '1. Runde': 30, '2. Runde': 35, '3. Runde': 45, 'Achtelfinale': 75, 'Viertelfinale': 95, 'Halbfinale': 130, 'Finale': 170 };
      st.seasons.filter(x => x.year <= s.year).forEach(x => x.cups.dfl.rounds.forEach(r => last(r).forEach(id => { const p = (FR.ansehenLines(id, s.year + 1).filter(q => q.year === x.year && q.kind === 'dfl' && !q.title)[0] || {}).pts; bad(p !== want[r.name], x.name + ' DFL-Pokal ' + r.name + ': ' + p); }))); } 
    const lc = s.cups.land.Bayern; bad(lp(FR.cupChampion(lc), 'land') !== 35, 'Landespokal Finale'); bad(lp(lc.rounds[0].ties[0].w || (FR.cupWinner(lc.rounds[0].ties[0]) === lc.rounds[0].ties[0].h ? lc.rounds[0].ties[0].a : lc.rounds[0].ties[0].h), 'land') !== 4, 'Landespokal 1. Runde');
  }
  // alte Saisons unverändert, alte Ligen und Relegation in der Statistik weiter da
  before.forEach(x => bad(snap(x[0]) !== x[1], 'abgeschlossene Saison verändert ' + x[0].name));
  bad(FR.champions('L4NO').length !== 2 || FR.champions('BL4').length !== 4 || FR.champions('RGN').length !== 6, 'Meisterlisten');
  bad(FR.eternalTable('L4SW').reduce((n, x) => n + x.sp, 0) !== 2 * 18 * 34, 'Ewige Tabelle 4. Liga');
  bad(FR.allMatches().filter(m => m.c === 'REL').length !== 2 * st.seasons.reduce((n, x) => n + Object.keys(x.relegation || {}).length, 0), 'Relegationsspiele');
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
  FR.table = (x, lid, o) => x === s && fake && fake[lid] ? fake[lid].map((id, i) => ({ id, pl: i + 1 })) : real(x, lid, o);
  for (let a = 0; a <= 4; a++) for (let b = 0; a + b <= 4; b++) for (let c = 0; a + b + c <= 4; c++) {
    const n = [a, b, c, 4 - a - b - c], last = []; FR.RGS.forEach((rg, i) => { for (let z = 0; z < n[i]; z++) last.push(pool[rg][z]); });
    // dazu alle Aufteilungen der Regionalliga-Absteiger auf die beiden Oberligen: 0 bis alle in die erste
    for (let t = 0; t <= 5; t++) {
      const used = {}; last.forEach(id => { used[id] = 1; }); fake = { BL4: orig.slice(0, 16).concat(last) };
      FR.RGS.forEach((g, i) => { const d = [2, 2, 3, 4, 5][n[i]], x = Math.min(t, d), aus = o => pool[g].filter(id => olVon(id) === o && !used[id]), w = aus(UNTER[g][0]).slice(0, x).concat(aus(UNTER[g][1]).slice(0, d - x)); fake[g] = T[g].slice(0, 16 - d).concat(w); });
      Object.keys(fake).forEach(l => { s.leagues[l].teams = fake[l]; }); s.relegation = {}; s.picks = {}; FR.invalidate(); FR.syncRelegation(s); FR.simRelegation(s); FR.fillPicks(s);
      const p = FR.transitionPlan(s), wo = 'Verteilung ' + n.join('/') + ' ' + t; regeln(s, p, wo); bad(!p.complete, wo + ' nicht vollständig'); FR.leaguesOf(p.next).forEach(l => bad(p.next[l.id].length !== l.size, wo + ' ' + l.id + ' ' + p.next[l.id].length));
      const zwei = {}; Object.keys(p.next).forEach(l => p.next[l].forEach(id => { bad(zwei[id], wo + ' doppelt'); zwei[id] = 1; }));
    }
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
    FR.RGS.forEach(rg => bad(p.rgDown[rg] !== Math.max(0, p.k[rg] - 1) || UNTER[rg].reduce((x, o) => x + (p.direct[o] || 0), 0) !== (p.k[rg] ? 0 : 1) || UNTER[rg].some(o => p.next[o].length !== 12) || p.next[rg].length !== 16, 'Übergang ' + a + '/' + (10 - a) + ' ' + rg + ': ' + p.rgDown[rg] + ' Absteiger, ' + p.next[rg].length + ' Vereine'));
    bad(!p.complete || p.next.BL4.length !== 20 || p.moves.some(m => m.via === 'Nachbarregion') || Object.values(p.need).reduce((x, y) => x + y) !== 80 || p.k.RGN !== a || p.k.RGS !== 10 - a, 'Übergang ' + a + '/' + (10 - a));
    s.leagues.L4NO.teams = keep[0]; s.leagues.L4SW.teams = keep[1]; fake = {};
  }
  FR.table = real;
}
// Fußballwelt vom 30.12.2026: 4. Bundesliga über Regionalligen mit 18 Vereinen, noch ohne Oberligen
for (let r = 0; r < 3; r++) {
  const st = FR.newState(), c = FR.current(st).leagues, comp = {};
  ['BL', 'BL2', 'BL3', 'BL4'].forEach(l => { comp[l] = c[l].teams.slice(); });
  FR.RGS.forEach(l => { comp[l] = c[l].teams.concat(c[UNTER[l][0]].teams[0], c[UNTER[l][1]].teams[0]); });
  st.seasons[0] = FR.createSeason(2026, comp, null); FR.invalidateAll();
  let s = FR.current(st); bad(FR.leaguesOf(s) !== FR.LEAGUES_18 || s.leagues.RGN.days.length !== 34, 'Form mit 18'); play(s);
  // damals schon gewählte Aufsteiger wandern in die Oberliga
  const pick = [s.picks.OLNH[0], s.picks.OLNI[0]]; s.picks = { RGN: pick }; FR.migrate(st); bad(s.picks.RGN || s.picks.OLNH.join() !== pick[0] || s.picks.OLNI.join() !== pick[1], 'Auswahl nicht übernommen'); FR.fillPicks(s); bad(s.picks.OLNH.indexOf(pick[0]) < 0, 'Auswahl verloren');
  const p = FR.transitionPlan(s), nx = FR.nextSeason(st); flow(s, p, nx); bad(keys(nx) !== NEWK, 'von 18 in die neue Form');
  play(nx); const q = FR.transitionPlan(nx), n2 = FR.nextSeason(st); flow(nx, q, n2);
}
// Bis zum 01.01.2027: vier Oberligen mit 14 Vereinen. Fußballwelt in dieser Form, auch nach einer Übergangssaison
const welt14 = () => { const st = FR.newState(), c = FR.current(st).leagues, comp = {}, used = {}, G = FR.ansehenRanking(2026).map(x => x.id).filter(id => FR.TEAMS[id] && !FR.MERGED[id]);
  ['BL', 'BL2', 'BL3', 'BL4', 'RGN', 'RGNO', 'RGW', 'RGS'].forEach(l => { comp[l] = c[l].teams.slice(); comp[l].forEach(id => { used[id] = 1; }); });
  FR.RGS.forEach(g => { comp[FR.olOf(g)] = G.filter(id => !used[id] && FR.rgOfTeam(id) === g).slice(0, 14); }); st.seasons[0] = FR.createSeason(2026, comp, null); FR.invalidateAll(); return st; };
const ohneOl = s => JSON.stringify([FR.LEAGUES_14.slice(0, 8).map(l => s.leagues[l.id]), s.cups, s.decider, s.weeks, s.salt]);
const umgestellt = (s, alt, wo) => { bad(keys(s) !== NEWK, wo + ': nicht umgestellt'); const neu = FR.OLS.flatMap(o => s.leagues[o].teams); { const rep = FR.ansehenAt(s.year); FR.OLS.forEach(o => { const da = alt.filter(id => olVon(id) === o).sort((a, b) => (rep[b] || 0) - (rep[a] || 0)); bad(da.slice(0, 12).some(id => !s.leagues[o].teams.includes(id)), wo + ': Oberligist verloren'); voll = Math.max(voll, da.length); }); } bad(new Set(FR.leaguesOf(s).flatMap(l => s.leagues[l.id].teams)).size !== 240, wo + ': Vereine doppelt');
  const rep = FR.ansehenAt(s.year); FR.OLS.forEach(o => { const t = s.leagues[o].teams, dazu = t.filter(id => !alt.includes(id)), je = LAND[o].map(b => dazu.filter(id => FR.team(id).bl === b).length); bad(t.length !== 12 || t.some(id => olVon(id) !== o) || s.leagues[o].days.length !== 22 || s.leagues[o].weeks.length !== 22, wo + ': ' + o);
    bad(Math.max(...je) - Math.min(...je) > 1, wo + ': ungleich verteilt ' + je); LAND[o].forEach((b, i) => { const frei = FR.TEAM_LIST.filter(x => x.bl === b && !FR.leagueOf(s, x.id)).map(x => rep[x.id] || 0); bad(je[i] && Math.min(...dazu.filter(id => FR.team(id).bl === b).map(id => rep[id] || 0)) < Math.max(...frei), wo + ': nicht nach Ansehen ' + o); }); }); };
{ // nichts gespielt: beim Laden umgestellt, alles andere bleibt; ein Ergebnis in einer Oberliga: erst nach der Saison
  const st = welt14(), s = FR.current(st); bad(keys(s) !== K14, 'Form mit vier Oberligen'); FR.LEAGUES_14.slice(0, 8).forEach(l => FR.simLeagues(s, l.id)); FR.simCups(s); FR.OLS14.forEach(l => FR.terminNext(s, l));
  const alt = FR.OLS14.flatMap(l => s.leagues[l].teams), rest = ohneOl(s);
  // beim Laden passiert noch nichts: erst wählt der Nutzer, dann wird umgestellt
  const vorher = snap(s); FR.migrate(st); bad(snap(s) !== vorher || !FR.olsDue(st), 'ohne Auswahl umgestellt');
  FR.newOls(st); bad(ohneOl(s) !== rest, 'Umstellung ändert mehr als die Oberligen'); umgestellt(s, alt, 'laufende Saison');
  const stand = snap(s); bad(FR.newOls(st) || FR.olsDue(st), 'noch einmal fällig'); FR.migrate(st); bad(snap(s) !== stand, 'zweimal umgestellt'); play(s); const p = FR.transitionPlan(s); regeln(s, p, 'nach der Umstellung'); const nx = FR.nextSeason(st); flow(s, p, nx); bad(keys(nx) !== NEWK, 'Folgesaison');
}
// Saisonabschluss: frei wählbar, auch alle aus einem Bundesland; „Rest auffüllen“ lässt Gewähltes stehen und verteilt den Rest gleichmäßig nach Ansehen
{ const st = FR.newState(); let eins = 0;
  for (let y = 0; y < 4; y++) {
    const s = FR.current(st); FR.simSeason(s); s.picks = {}; FR.invalidate(); let p = FR.transitionPlan(s); const rep = FR.ansehenAt(s.year), A = {}; Object.keys(p.need).forEach(o => { A[o] = FR.amateurCandidates(s, o, p).sort((a, b) => (rep[b] || 0) - (rep[a] || 0)); });
    FR.fillPicks(s); Object.keys(p.need).forEach(o => { const je = LAND[o].map(b => s.picks[o].filter(id => FR.team(id).bl === b)), n = je.map(x => x.length); bad(s.picks[o].length !== p.need[o] || Math.max(...n) - Math.min(...n) > 1, 'Auffüllen ungleich ' + o + ' ' + n);
      je.forEach((x, i) => bad(x.slice().sort().join() !== A[o].filter(id => FR.team(id).bl === LAND[o][i]).slice(0, x.length).sort().join(), 'Auffüllen nicht nach Ansehen')); });
    FR.OLS.forEach(o => { const b = LAND[o][LAND[o].length - 1]; s.picks[o] = A[o].filter(id => FR.team(id).bl === b).slice(3, 3 + p.need[o]); if (LAND[o].length > 1 && p.need[o] > 1) eins++; bad(!FR.pickRule(s, o, p).ok(s.picks[o]), 'alle aus einem Land nicht erlaubt'); bad(FR.pickRule(s, o, p).ok(s.picks[o].concat(A[o][0])), 'mehr als Plätze erlaubt'); });
    if (y % 2) FR.OLS.forEach(o => { const w = s.picks[o].slice(0, 1); s.picks[o] = w.slice(); FR.invalidate(); FR.fillPicks(s); bad(!s.picks[o].includes(w[0]) || s.picks[o].length !== p.need[o], 'Auffüllen mit eigener Wahl ' + o); });
    FR.invalidate(); p = FR.transitionPlan(s); bad(!p.complete || p.unbalanced, 'freie Wahl nicht vollständig'); const wahl = JSON.parse(JSON.stringify(s.picks)), nx = FR.nextSeason(st); bad(!nx, 'kein Wechsel mit freier Wahl'); flow(s, p, nx); FR.OLS.forEach(o => bad(wahl[o].some(id => !nx.leagues[o].teams.includes(id)), 'freie Wahl nicht übernommen ' + o));
  }
  bad(!eins, 'nie mehrere aus einem Land');
}
// von selbst umgestellt (Fassung von 20:29 Uhr): die bisherigen Oberligen kommen aus der Sicherung zurück, was danach eingetragen wurde, bleibt
{ const st = oldWorld(); play(FR.current(st)); const u = FR.nextSeason(st); FR.simSeason(u); const echt = FR.olNext; FR.olNext = x => x.umbau ? FR.OLS14 : echt(x); FR.invalidate(); FR.autoPicks(u); const split = FR.splitOls; FR.splitOls = c => c; const s = FR.nextSeason(st); FR.splitOls = split; FR.olNext = echt; FR.invalidateAll();
  const alt = JSON.parse(JSON.stringify(st)); FR.newOls(st); FR.simLeagues(s, 'BL', 1); const bl = JSON.stringify(s.leagues.BL); bad(!FR.olsAuto(st) || !FR.olsBack(st, alt), 'nicht zurückgeholt');
  bad(keys(s) !== K14 || JSON.stringify(s.leagues.BL) !== bl || FR.OLS14.some(l => JSON.stringify(s.leagues[l]) !== JSON.stringify(FR.current(alt).leagues[l])) || JSON.stringify(u.picks) !== JSON.stringify(alt.seasons[1].picks) || !FR.olsDue(st), 'falsch zurückgeholt');
  FR.newOls(st); s.olsWahl = true; bad(FR.olsAuto(st) || FR.olsBack(st, alt), 'eigene Auswahl wieder verworfen'); delete s.olsWahl; FR.simLeagues(s, 'OLNH', 1); bad(FR.olsAuto(st), 'zurückgeholt, obwohl schon gespielt'); }
// eigene Auswahl: nicht die mit dem meisten Ansehen, sondern zufällige, die zur Verteilung passen; genau die sind danach drin
for (let r = 0; r < 4; r++) {
  const st = welt14(), s = FR.current(st), p = FR.olsPlan(st), alt = FR.OLS14.flatMap(l => s.leagues[l].teams), wahl = {}; s.picks = {};
  FR.OLS.forEach(o => { const R = FR.pickRule(s, o, p), L = []; bad(p.fixed[o].length + p.need[o] !== 12 || p.fixed[o].some(id => olVon(id) !== o || !alt.includes(id)), 'Plan der Auswahl ' + o); FR.amateurCandidates(s, o, p).sort(() => Math.random() - .5).forEach(id => { if (L.length < R.need && R.ok(L.concat(id))) L.push(id); }); wahl[o] = L; if (r) s.picks[o] = L.slice(); });
  const halb = r === 3 ? FR.OLS[0] : null; if (halb) s.picks[halb] = wahl[halb].slice(0, 1); FR.fillPicks(s, p); if (r) FR.OLS.forEach(o => bad(wahl[o].slice(0, o === halb ? 1 : 99).some(id => !s.picks[o].includes(id)), 'Auffüllen wirft Gewähltes raus')); const soll = {}; FR.OLS.forEach(o => { soll[o] = p.fixed[o].concat(s.picks[o]).sort().join(); bad(s.picks[o].length !== p.need[o], 'Auffüllen ' + o); });
  FR.migrate(st); FR.newOls(st); FR.OLS.forEach(o => bad(s.leagues[o].teams.slice().sort().join() !== soll[o], 'eigene Auswahl nicht übernommen ' + o)); bad(Object.keys(s.picks).length, 'Auswahl noch da'); play(s); const q = FR.transitionPlan(s); regeln(s, q, 'nach eigener Auswahl'); flow(s, q, FR.nextSeason(st));
}
for (let r = 0; r < 4; r++) {
  const st = welt14(), s = FR.current(st); FR.simLeagues(s, 'OLW', 1); FR.migrate(st); bad(FR.olsDue(st) || FR.newOls(st) || keys(s) !== K14, 'umgestellt, obwohl schon gespielt'); play(s); let p = FR.transitionPlan(s);
  FR.RGS.forEach(l => { const k = p.k[l], o = FR.olOf(l), u = [3, 2, 1, 1, 1][k], d = [2, 2, 2, 3, 4][k]; bad(p.rgDown[l] !== d || p.rgDown[o] !== d || p.olUp[o] !== u || p.need[o] !== u || p.next[o].length !== 14, 'frühere Regel ' + k); });
  const nx = FR.nextSeason(st), vor = FR.OLS14.flatMap(o => p.next[o]); bad(vor.length !== 56, '56 Oberligisten'); umgestellt(nx, vor, 'nach der Saison'); play(nx); p = FR.transitionPlan(nx); regeln(nx, p, 'danach'); const n2 = FR.nextSeason(st); flow(nx, p, n2);
  bad(FR.champions('OLN').length !== 1 || FR.champions('OLNH').length !== 1, 'Meister früherer Oberligen');
}
{ // Übergangssaison mit Auswahl für vier Oberligen: Plan und neue Besetzung passen nach der Umstellung zusammen
  for (let r = 0; r < 6; r++) { const st = oldWorld(); play(FR.current(st)); const u = FR.nextSeason(st); FR.simSeason(u); const echt = FR.olNext; FR.olNext = x => x.umbau ? FR.OLS14 : echt(x); FR.invalidate(); FR.autoPicks(u); const p14 = FR.transitionPlan(u), split = FR.splitOls; FR.splitOls = c => c; const s = FR.nextSeason(st); FR.splitOls = split; FR.olNext = echt; FR.invalidateAll();
    bad(keys(s) !== K14 || p14.ols !== FR.OLS14, 'Übergang in vier Oberligen'); const alt = FR.OLS14.flatMap(l => s.leagues[l].teams); FR.migrate(st); FR.newOls(st); FR.invalidateAll(); umgestellt(s, alt, 'nach dem Übergang');
    const p = FR.transitionPlan(u); flow(u, p, s); bad(!p.complete || FR.leaguesOf(s).some(l => p.next[l.id].slice().sort().join() !== s.leagues[l.id].teams.slice().sort().join()), 'Plan der Übergangssaison passt nicht zur Besetzung'); direktes += Object.values(p.direct).reduce((a, b) => a + b, 0); }
}
// Acht Oberligen nur am Samstag (12:30 regional, 14:00 Konferenz, 16:00 Topspiel): mit den Zeiten davor Angesetztes wird beim Laden neu angesetzt
for (const bis of [0, 3, 6, 9]) {
  const neu = FR.SLOTS.OL, st = welt14(), s = FR.current(st); FR.SLOTS.OL = { slots: [['Sa', '14:00', 'konf', 2], ['Sa', '17:00', 'top', 1, 1], ['So', '14:00', 'konf', 3]], final: ['Sa', '14:00'] };
  FR.newOls(st); const L = l => s.leagues[l], [X, Y] = ['OLNH', 'OLBY']; FR.terminNext(s, X); for (let d = 1; d <= bis; d++) FR.simLeagues(s, X, d);
  const roh = () => JSON.stringify(FR.leaguesOf(s).map(l => L(l.id).days.map(d => d.map(m => FR.OLS.includes(l.id) ? m.slice(0, 4) : m)))), fix = () => FR.OLS.map(l => L(l).fixed).join(), v = roh(), f = fix(), offen = JSON.stringify(L(Y)); bad(!JSON.stringify(L(X)).includes('"So"'), 'Test Sonntag');
  FR.SLOTS.OL = neu; FR.migrate(st); const form = d => d.map(m => m[4] + m[5] + m[6]).sort().join(' '), SOLL = ['Sa12:30reg', 'Sa14:00konf', 'Sa14:00konf', 'Sa14:00konf', 'Sa14:00konf', 'Sa16:00top'].join(' ');
  bad(roh() !== v || fix() !== f || JSON.stringify(L(Y)) !== offen, 'neue Zeiten ändern mehr als die Termine'); const ang = L(X).days.slice(0, 20).filter(d => d[0][6] !== 'offen'); bad(ang.length !== (bis > 6 ? 11 : 6) || ang.some(d => form(d) !== SOLL), 'Oberliga Samstag ' + bis + ' ' + ang.length);
  const j = JSON.stringify(s); FR.migrate(st); bad(JSON.stringify(s) !== j, 'zweites Laden setzt neu an'); play(s);
  FR.OLS.forEach(l => { L(l).days.forEach((d, i) => bad(i < 20 ? form(d) !== SOLL : d.some(m => m[4] + m[5] !== 'Sa14:00'), 'Oberliga-Termine ' + l + ' ' + (i + 1))); L(l).teams.forEach(id => ['reg', 'konf'].forEach(k => bad(!L(l).days.some(d => d.some(m => m[6] === k && (m[0] === id || m[1] === id))), 'Verein ohne Termin ' + k))); });
}
// Oberligen bis zum 31.12.2026 mit vier Konferenzspielen am Samstag und zwei am Sonntag: schon Angesetztes wird beim Laden 3 und 3
for (const bis of [6, 9, 17, 26]) {
  const neu = FR.SLOTS.OL14; FR.SLOTS.OL14 = { slots: neu.slots.map(x => x.slice()), final: neu.final }; FR.SLOTS.OL14.slots[0][3] = 4; FR.SLOTS.OL14.slots[2][3] = 2;
  const st = welt14(), s = FR.current(st);
  FR.OLS14.forEach(l => { FR.terminNext(s, l); for (let d = 1; d <= bis; d++) FR.simLeagues(s, l, d); });
  const ohne = () => JSON.stringify(FR.leaguesOf(s).map(l => s.leagues[l.id].days.map(day => day.map(m => FR.L[l.id].level === 6 && m[6] === 'konf' ? m.slice(0, 4).concat(m[5], m[6]) : m)))), z = (day, k) => day.filter(m => m[4] + m[5] + m[6] === k).length;
  const form = () => FR.OLS14.map(l => s.leagues[l].days.map(d => d[0][6] === 'offen' || d[0][6] === 'gleich' ? d[0][6] : [z(d, 'Sa14:00konf'), z(d, 'Sa17:00top'), z(d, 'So14:00konf')].join('/'))).reduce((x, y) => x.concat(y), []);
  const vor = ohne(), alt = form(); FR.SLOTS.OL14 = neu; bad(!alt.includes('4/1/2') || alt.includes('3/1/3'), 'Oberliga alt ' + alt);
  FR.migrate(st); const nach = form();
  bad(ohne() !== vor || nach.some((x, i) => x !== (alt[i] === '4/1/2' ? '3/1/3' : alt[i])), 'Oberliga-Termine bis ' + bis + ': ' + nach.slice(0, 26));
  play(s); bad(form().some(x => x !== '3/1/3' && x !== 'gleich'), 'Oberliga neu angesetzt');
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
if (process.argv[3]) console.log(Object.keys(arten).sort().map(k => k + ': ' + arten[k]).join('\n'), '\ngleich in die Regionalliga:', direktes, '\nmeiste bisherige Oberligisten eines Gebiets:', voll);
console.log(fails.length ? 'FEHLER:\n' + fails.join('\n') : 'Wechsel zur 4. Bundesliga: alles richtig.');
