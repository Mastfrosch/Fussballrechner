// „Schon entschieden“ (js/entschieden.js) unabhängig nachgerechnet. Aufruf: node tools/test-entschieden.js [Läufe]
// 1. kleine Ligen: alle Möglichkeiten, wie die offenen Spiele ausgehen, werden durchprobiert und mit der Rechnung verglichen
// 2. ganze Saisons: was feststeht, muss am Ende stimmen, egal wie der Rest ausgeht; „seit“ wird Spieltag für Spieltag geprüft
globalThis.window = globalThis;
['data.js', 'koordinaten.js', 'dfb-2026.js', 'js/historie.js', 'js/titel.js', 'js/start.js', 'js/farben.js', 'js/config.js', 'js/core.js', 'js/schedule.js', 'js/season.js', 'js/cups.js', 'js/reputation.js', 'js/stats.js', 'js/entschieden.js', 'js/game.js'].forEach(f => require('../' + f));
FR.save = () => {}; FR.initTeams();
const runs = +process.argv[2] || 2, fails = [], bad = (c, t) => { if (c && fails.indexOf(t) < 0) fails.push(t); };
let n1 = 0, n2 = 0, sure1 = 0, inner = 0, fixed = 0, ranges = 0;
const ids = FR.TEAM_LIST.slice(0, 7).map(t => t.id);
for (let r = 0; r < runs * 150; r++) {
  const N = 4 + r % 4, T = ids.slice(0, N), rnd = FR.rng(1000 + r * 7), games = [];
  FR.roundRobin(T, r + 1).forEach((day, d) => day.forEach(p => games.push({ h: p[0], a: p[1], md: d + 1, hg: null, ag: null })));
  // einzelne Spiele in zufälliger Reihenfolge offen lassen, damit auch halbe Spieltage vorkommen
  const open = 1 + Math.floor(rnd() * 8), str = T.map(() => rnd()), late = games.slice().sort((a, b) => b.md - a.md || rnd() - .5).slice(0, open);
  games.forEach(g => { if (late.indexOf(g) >= 0) return; const f = i => Math.floor(rnd() * 2.2 + str[T.indexOf(i)] * 2); g.hg = f(g.h); g.ag = f(g.a); });
  const lock = FR.tableLock(T, games, 99), tab = FR.computeTable(T, games, {}), pt = T.map(id => tab.find(x => x.id === id).pkt), pos = T.map(id => tab.find(x => x.id === id).pl), row = T.map(id => tab.find(x => x.id === id));
  const left = T.map(id => late.filter(g => g.h === id || g.a === id).length), worst = T.map(() => 1), best = T.map(() => N);
  // schlechtester und bester möglicher Platz über alle Ausgänge; Punktgleichheit offen, solange einer von beiden noch spielt
  for (let c = 0; c < Math.pow(3, open); c++) {
    const p = pt.slice(); let q = c;
    late.forEach(g => { const h = T.indexOf(g.h), a = T.indexOf(g.a), e = q % 3; q = (q - e) / 3; if (e === 0) p[h] += 3; else if (e === 1) { p[h]++; p[a]++; } else p[a] += 3; });
    for (let x = 0; x < N; x++) {
      let up = 0, down = 0;
      for (let y = 0; y < N; y++) if (y !== x) {
        const tie = p[y] === p[x], fix = tie && !left[x] && !left[y], same = fix && row[x].td === row[y].td && row[x].tg === row[y].tg;
        if (p[y] > p[x] || (tie && (!fix || same || pos[y] < pos[x]))) up++;
        if (p[y] < p[x] || (tie && (!fix || same || pos[y] > pos[x]))) down++;
      }
      worst[x] = Math.max(worst[x], up + 1); best[x] = Math.min(best[x], N - down);
    }
  }
  T.forEach((id, x) => { const q = lock.range(id); n1++; bad(q[0] !== best[x] || q[1] !== worst[x], `Plätze ${q} statt ${best[x]},${worst[x]}, Lauf ${r}`); fixed += q[0] === q[1]; for (let k = 1; k < N; k++) {
    const a = lock.top(id, k), b = lock.bottom(id, k); n1 += 2; sure1 += a + b;
    bad(a !== (worst[x] <= k), `oben ${k} von ${N}, Lauf ${r}: ${a} statt ${worst[x] <= k}`);
    bad(b !== (best[x] > N - k), `unten ${k} von ${N}, Lauf ${r}: ${b} statt ${best[x] > N - k}`);
    // zählt das einfache „Punkte plus dreimal offene Spiele“ hier noch nicht?
    if (a && T.filter((o, y) => y !== x && pt[y] + 3 * left[y] >= pt[x]).length >= k) inner++;
  } });
}
bad(!fixed, 'kein sicherer Platz'); bad(!inner, 'kein Fall, in dem die Spiele der Konkurrenten untereinander den Ausschlag geben');
// ganze Saisons: alte Form, Übergang, neue Form
const ALT = require('./start-alt.json'), show = {}, eur = {};
const euOf = s => { const pl = {}; FR.table(s, 'BL').forEach(r => { pl[r.id] = r.pl; }); return FR.euroSpots(pl, FR.cupChampion(s.cups.dfb)); };
const endOf = s => { const e = {}; FR.leaguesOf(s).forEach(l => { e[l.id] = FR.table(s, l.id).map(r => r.id); }); return { t: e, p: FR.transitionPlan(s), eu: euOf(s) }; };
const right = (s, l, g, id, e) => { // stimmt es am Ende?
  const pl = e.t[l].indexOf(id) + 1, N = e.t[l].length, m = e.p.moves.find(x => x.id === id && x.from === l), lv = FR.L[l].level;
  if (g.key === 'champ') return pl === 1;
  if (g.key === 'el') return e.eu[id] === 'cl' || e.eu[id] === 'el';
  if (g.key === 'ecl') return !!e.eu[id];
  if (l === 'BL') return g.key === 'cl' ? pl <= 4 : !!m && m.type === 'down';
  if (g.key === 'win') return pl === 2 && !!m && m.type === 'up';
  if (g.key === 'up') return !!m && m.type === 'up';
  if (g.key === 'start') return pl <= 8;
  if (g.key === 'dfl') return pl <= 4;
  if (g.key === 'rel') return pl <= 2;
  return !!m && m.type === 'down' && (lv < 4 || pl > N - 10);
};
for (let r = 0; r < runs; r++) {
  const st = FR.newState(); st.seasons[0] = FR.createSeason(ALT.year, ALT.leagues, null); FR.invalidateAll();
  for (let y = 0; y < 4; y++) {
    const s = FR.current(st), L = FR.leaguesOf(s), form = s.leagues.BL4 ? 'neu' : s.umbau ? 'umbau' : 'alt', claims = [];
    // Ligen unterschiedlich weit spielen, dazwischen immer wieder aufschreiben, was schon fest sein soll
    const upTo = {}; L.forEach(l => { upTo[l.id] = 0; });
    while (L.some(l => upTo[l.id] < s.leagues[l.id].days.length)) {
      L.forEach(l => { const N = s.leagues[l.id].days.length, step = upTo[l.id] < N * .6 ? Math.ceil(N / 3) : 1 + Math.floor(Math.random() * 3); for (let k = 0; k < step && upTo[l.id] < N; k++) FR.simLeagues(s, l.id, ++upTo[l.id]); });
      // auch den DFB-Pokal unterschiedlich weit, oft noch lange offen
      if (Math.random() < .35) { const c = s.cups.dfb, R = c.rounds[c.rounds.length - 1]; if (R) R.ties.forEach(t => { if (!FR.cupWinner(t) && Math.random() < .85) FR.simCupTie(t, Math.random); }); if (!R || FR.cupRoundDone(R)) FR.drawNext(s, 'dfb'); }
      FR.invalidate();
      const t0 = Date.now(); L.forEach(l => FR.decided(s, l.id).forEach(g => g.ids.forEach(x => claims.push([l.id, g, x.id, upTo[l.id], x.pl])))); show.ms = Math.max(show.ms || 0, Date.now() - t0);
    }
    FR.simSeason(s); FR.fillPicks(s); FR.invalidate();
    const e = endOf(s);
    claims.forEach(c => { n2++; bad(!right(s, c[0], c[1], c[2], e), `${form} ${c[0]} ${c[1].name} nach ${c[3]} Spieltagen festgelegt, stimmt am Ende nicht`); const pl = e.t[c[0]].indexOf(c[2]) + 1, q = c[4]; if (q) ranges += q[0] < q[1]; bad(q ? pl < q[0] || pl > q[1] : pl > 0, `${form} ${c[0]} Platz ${q} nach ${c[3]} Spieltagen, am Ende ${pl}`); });
    const early = {}; claims.forEach(c => { const k = c[0] + c[1].key + c[2]; early[k] = Math.min(early[k] || 99, c[3]); });
    FR.nextSeason(st);
    L.forEach(l => {
      const N = s.leagues[l.id].days.length, games = FR.leagueGames(s, l.id), D = FR.decided(s, l.id), of = k => (D.find(g => g.key === k) || { ids: [] }).ids.map(x => x.id).sort().join();
      const t = e.t[l.id], mv = (ty) => e.p.moves.filter(m => m.from === l.id && m.type === ty).map(m => m.id), ch = of('champ');
      D.forEach(g => { show[form + ' ' + l.id] = D.map(q => q.name + ' ' + q.ids.length + '/' + q.max).join(', '); bad(g.ids.length !== g.max || g.n !== g.max, `${form} ${l.id} ${g.name}: am Ende ${g.ids.length} von ${g.n}–${g.max}`); });
      D.forEach(g => g.ids.forEach(x => bad(x.pl ? x.pl[0] !== x.pl[1] || t[x.pl[0] - 1] !== x.id : t.includes(x.id), `${form} ${l.id} Platz am Ende ${x.pl}`)));
      if (ch) bad(ch !== t[0], 'Meister ' + l.id);
      if (l.id === 'BL') { const of2 = v => Object.keys(e.eu).filter(id => e.eu[id] === v).sort().join(), cc = FR.cupChampion(s.cups.dfb); bad([ch].concat(of('cl').split(',')).sort().join() !== of2('cl') || of('el') !== of2('el') || of('ecl') !== of2('ecl'), 'Europapokal ' + of('el') + ' | ' + of2('el')); eur[t.indexOf(cc) < 0 ? 'unten' : t.indexOf(cc) < 6 ? '1-6' : t.indexOf(cc) === 6 ? '7' : '8+'] = 1;
        D.filter(g => g.key === 'el' || g.key === 'ecl').forEach(g => g.ids.forEach(x => bad(x.md == null && !x.cup, 'Europapokal ohne Grund'))); }
      const up = mv('up').filter(id => id !== ch && !(form === 'alt' && FR.L[l.id].level === 5 && id !== t[0])).sort().join(); if (l.id !== 'BL') bad((of('up') ? of('up').split(',') : []).concat(of('win') || []).sort().join() !== up, `${form} ${l.id} Aufsteiger`);
      if (!(form === 'alt' && FR.L[l.id].level === 5)) bad(of('down') !== mv('down').sort().join(), `${form} ${l.id} Absteiger`);
      // seit welchem Spieltag: der Reihe nach geprüft, und davor darf es nicht festgestanden haben
      D.forEach(g => g.ids.forEach(x => { if (x.md == null) return; n2++;
        const Z = { champ: 1, cl: 4, start: 8, dfl: 4, rel: 2, el: 6, ecl: 7, up: FR.L[l.id].level === 6 || FR.L[l.id].level === 5 ? 1 : FR.L[l.id].level === 4 && l.id !== 'BL4' ? 2 : l.id === 'BL4' ? 4 : 3, down: FR.L[l.id].level === 6 ? 1 : FR.L[l.id].level === 5 ? 2 : l.id === 'BL4' || l.id === 'BL3' ? 4 : FR.L[l.id].level === 4 ? (form === 'umbau' ? 10 : 1) : 3 }[g.key];
        let first = 0; for (let md = 1; md <= N && !first; md++) if (FR.tableLock(s.leagues[l.id].teams, games, md, md === N ? FR.deciders(s, l.id) : null)[g.key === 'down' ? 'bottom' : 'top'](x.id, Z)) first = md;
        bad(first !== x.md, `${form} ${l.id} ${g.name} seit ${x.md} statt ${first}`);
      }));
    });
  }
}
// Liga fertig, jeder mögliche Pokalsieger (jeder Platz und ein Verein aus einer unteren Liga), dann jedes mögliche offene Endspiel:
// sicher ist genau, wer bei jedem Sieger im Europapokal steht
{
  const st = FR.newState(), s = FR.current(st); FR.simSeason(s); const T = FR.table(s, 'BL').map(r => r.id), low = s.leagues.RGN.teams[3], P = {}; T.forEach((id, i) => { P[id] = i + 1; });
  const eu = w => FR.euroSpots(P, w), dec = (a, b, done) => { s.cups.dfb = { key: 'dfb', name: 'DFB-Pokal', teams: [a, b], names: ['Finale'], rounds: [{ name: 'Finale', ties: [{ h: a, a: b, hg: done ? 1 : null, ag: done ? 0 : null }] }] }; FR.invalidate(); const D = FR.decided(s, 'BL'), g = k => D.find(x => x.key === k).ids.map(x => x.id); return { cl: g('champ').concat(g('cl')), el: g('el'), ecl: g('ecl') }; };
  const all = T.concat(low), cls = (e, v) => all.filter(id => e[id] === v).sort().join();
  all.forEach(w => { const d = dec(w, w === low ? T[0] : low, true), e = eu(w); ['cl', 'el', 'ecl'].forEach(v => bad(d[v].slice().sort().join() !== cls(e, v), `Pokalsieger ${P[w] || 'unten'}: ${v} ${d[v].map(x => P[x] || 'P')}`)); n2++; });
  all.forEach((a, i) => all.slice(i + 1).forEach(b => { const d = dec(a, b, false), x = eu(a), y = eu(b), inEl = e => id => e[id] === 'cl' || e[id] === 'el';
    const el = all.filter(id => inEl(x)(id) && inEl(y)(id)).sort().join(), any = all.filter(id => x[id] && y[id]).sort().join(); n2++;
    bad(d.cl.concat(d.el).sort().join() !== el || d.cl.concat(d.el, d.ecl).sort().join() !== any, `Endspiel ${P[a] || 'unten'} gegen ${P[b] || 'unten'}: EL ${d.el.map(q => P[q] || 'P')} ECL ${d.ecl.map(q => P[q] || 'P')}`); }));
}
console.log('DFB-Pokalsieger auf Platz: ' + Object.keys(eur).join(', '));
console.log(Object.keys(show).filter(k => k !== 'ms').map(k => k + ': ' + show[k]).join('\n'));
console.log(fails.length ? 'FEHLER:\n' + fails.slice(0, 30).join('\n') : `Schon entschieden: alles richtig. ${n1} Fälle durchprobiert (${sure1} sicher, ${inner} davon nur wegen der Spiele untereinander), ${n2} Angaben aus ganzen Saisons (${ranges} Mal waren noch mehrere Plätze möglich), höchstens ${show.ms} ms für alle Ligen.`);
