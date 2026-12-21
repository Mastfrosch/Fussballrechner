/* Fußballrechner – Bundesland-Pokal (BP): ein Wettbewerb nur für den Rechner, quasi das internationale Geschäft.
   Je Bundesland die 4 Vereine mit dem meisten Ansehen. Wie viele davon direkt in die Ligaphase kommen, hängt am
   Landeskoeffizienten (Punkte der letzten 5 Jahre, wie bei der UEFA). Qualifikation in vier Runden mit Hin- und
   Rückspiel, Ligaphase mit 32 Vereinen und 8 Spieltagen (4 Töpfe, je 2 Gegner aus jedem Topf), danach wie in der
   Champions League: 1–8 direkt ins Achtelfinale, 9–24 in die K.-o.-Play-offs, Achtelfinale bis Halbfinale mit
   Hin- und Rückspiel, Finale auf neutralem Platz. */
(function (FR) {
  'use strict';

  var QK = ['Q1', 'Q2', 'Q3', 'PO'];
  var KOK = ['KP', 'AF', 'VF', 'HF'];
  FR.BP = {
    name: 'Bundesland-Pokal', short: 'BP', baseTop: 4, size: 32, pots: 4, days: 8,
    stages: ['Q1', 'Q2', 'Q3', 'PO', 'LP', 'KP', 'AF', 'VF', 'HF', 'F'],
    names: { Q1: '1. Qualifikationsrunde', Q2: '2. Qualifikationsrunde', Q3: '3. Qualifikationsrunde', PO: 'Play-off-Runde',
      LP: 'Ligaphase', KP: 'K.-o.-Play-offs', AF: 'Achtelfinale', VF: 'Viertelfinale', HF: 'Halbfinale', F: 'Finale' },
    shorts: { Q1: '1. Quali', Q2: '2. Quali', Q3: '3. Quali', PO: 'Play-off', LP: 'Ligaphase', KP: 'Play-offs', AF: 'Achtelfinale', VF: 'Viertelfinale', HF: 'Halbfinale', F: 'Finale' },
    // Startplätze nach Rang in der Landesrangliste: je Land so viele Vereine (nach Ansehen), wie die Liste lang ist, und
    // wo jeder einsteigt. Zusammen 64, davon 22 direkt in der Ligaphase; die Qualifikation liefert 10:
    // 1. Runde 8 → 4, 2. Runde 4 + 12 → 8, 3. Runde 8 + 12 → 10, Play-off 10 + 10 → 10 (FR.bpFlow rechnet es aus).
    access: [
      { from: 1, to: 2, entry: ['LP', 'LP', 'LP', 'PO', 'PO', 'Q3'] },
      { from: 3, to: 4, entry: ['LP', 'LP', 'PO', 'Q3', 'Q3'] },
      { from: 5, to: 6, entry: ['LP', 'LP', 'PO', 'Q3', 'Q2'] },
      { from: 7, to: 8, entry: ['LP', 'Q3', 'Q2', 'Q2'] },
      { from: 9, to: 10, entry: ['LP', 'Q3', 'Q2', 'Q1'] },
      { from: 11, to: 14, entry: ['LP', 'Q2', 'Q1'] },
      { from: 15, to: 16, entry: ['PO', 'Q1'] }
    ],
    // Nie zwei Vereine aus demselben Land: in der Qualifikation, in der Ligaphase und in den K.-o.-Play-offs; ab dem
    // Achtelfinale ist alles möglich
    // Koeffizient wie bei der UEFA: Sieg 2, Remis 1, in der Qualifikation die Hälfte. Bonus: Ligaphase 4, Platz 1–8
    // noch 2, Platz 9–16 noch 1, jede erreichte Runde ab dem Achtelfinale 1. Landeswert einer Saison = Punkte aller
    // Vereine des Landes geteilt durch ihre Zahl (4). Landeskoeffizient = Summe der letzten 5 Saisons.
    pts: { win: 2, draw: 1, qWin: 1, qDraw: 0.5, league: 4, top8: 2, top16: 1, round: 1 },
    years: 5,
    // Vereinskoeffizient: eigene Punkte der letzten 5 Saisons, mindestens 20 % des Landeskoeffizienten
    clubShare: 0.2,
    // Anstoßzeiten (Di/Mi): je Tag [Uhrzeit, Art, Anteil]; Finale Samstag 21:00 neutral
    times: {
      Q: [['18:30', 'konf'], ['20:30', 'top']],
      LP: [['18:45', 'konf', 2], ['21:00', 'top', 1], ['21:00', 'konf', 5]],
      KO: [['18:45', 'konf'], ['21:00', 'top']],
      F: ['Sa', '21:00']
    }
  };
  var B = FR.BP;

  // ---------- kleine Helfer ----------
  function played(m) { return m && m[2] != null && m[3] != null; }
  function tiePlayed(t) { return t.legs ? t.legs.some(played) : t.hg != null || t.ag != null; }
  function stageObj(bp, k) { return bp.st && bp.st[k]; }
  FR.bpStage = stageObj;
  // Ergebnis eines Duells (Hin- und Rückspiel) oder des Finales
  FR.bpTieWinner = function (t) { return t.legs ? FR.tieWinner(t) : FR.cupWinner(t); };
  function stageDone(bp, k) {
    var s = stageObj(bp, k);
    if (!s) return false;
    if (k === 'LP') return s.days.every(function (d) { return d.every(played); });
    return s.ties.every(function (t) { return FR.bpTieWinner(t); });
  }
  FR.bpStageDone = stageDone;
  function stageHasResults(bp, k) {
    var s = stageObj(bp, k);
    if (!s) return false;
    if (k === 'LP') return s.days.some(function (d) { return d.some(played); });
    return s.ties.some(tiePlayed);
  }
  FR.bpStageHasResults = stageHasResults;
  function winners(bp, k) { return stageObj(bp, k).ties.map(FR.bpTieWinner); }
  function rndFor(season, k) {
    var bp = season.bp;
    return FR.rng(FR.seedOf(season.year + ':bp:' + k + ':' + ((bp.reroll || {})[k] || 0) + (season.salt ? ':' + season.salt : '')));
  }
  function bl(id) { return FR.team(id).bl; }

  // ---------- Koeffizient ----------
  // Punkte je Verein in einem BP (für Koeffizient und Ansehen): {id: pts}
  FR.bpClubPoints = function (season) {
    var bp = season.bp, P = B.pts, out = {};
    if (!bp) return out;
    var add = function (id, v) { out[id] = (out[id] || 0) + v; };
    var leg = function (m, w, d) { if (!played(m)) return; if (m[2] > m[3]) add(m[0], w); else if (m[3] > m[2]) add(m[1], w); else { add(m[0], d); add(m[1], d); } };
    Object.keys(bp.field).forEach(function (id) { out[id] = 0; });
    QK.forEach(function (k) { var s = stageObj(bp, k); if (s) s.ties.forEach(function (t) { t.legs.forEach(function (m) { leg(m, P.qWin, P.qDraw); }); }); });
    var lp = stageObj(bp, 'LP');
    if (lp) {
      lp.teams.forEach(function (id) { add(id, P.league); });
      lp.days.forEach(function (d) { d.forEach(function (m) { leg(m, P.win, P.draw); }); });
      if (stageDone(bp, 'LP')) FR.bpTable(season).forEach(function (r) { if (r.pl <= 8) add(r.id, P.top8); else if (r.pl <= 16) add(r.id, P.top16); });
    }
    KOK.forEach(function (k) {
      var s = stageObj(bp, k);
      if (!s) return;
      s.ties.forEach(function (t) {
        t.legs.forEach(function (m) { leg(m, P.win, P.draw); });
        if (k !== 'KP') { add(t.legs[0][0], P.round); add(t.legs[0][1], P.round); }
      });
    });
    var f = stageObj(bp, 'F');
    if (f) {
      var t = f.ties[0];
      add(t.h, P.round); add(t.a, P.round);
      if (t.hg != null && t.ag != null) { if (t.hg > t.ag) add(t.h, P.win); else if (t.ag > t.hg) add(t.a, P.win); else { add(t.h, P.draw); add(t.a, P.draw); } }
    }
    return out;
  };
  function clubPoints(season) {
    if (season.status === 'closed') return FR.perm('bpPts:' + season.year, function () { return FR.bpClubPoints(season); });
    return FR.bpClubPoints(season);
  }
  // Landeswert einer Saison: Punkte der Vereine des Landes / Zahl der Vereine
  FR.bpStateValues = function (season) {
    var pts = clubPoints(season), sum = {}, n = {};
    Object.keys(season.bp.field).forEach(function (id) { var st = season.bp.field[id].st; sum[st] = (sum[st] || 0) + (pts[id] || 0); n[st] = (n[st] || 0) + 1; });
    var out = {};
    FR.STATES.forEach(function (st) { out[st] = n[st] ? sum[st] / n[st] : 0; });
    return out;
  };
  // Startwerte, solange es noch keine fünf echten Jahre gibt: aus dem Ansehen der 4 besten Vereine je Land
  // (das stärkste Land 14, das schwächste etwa 3), einmal beim ersten Bundesland-Pokal festgelegt
  FR.bpBase = function (rep) {
    var avg = {};
    FR.STATES.forEach(function (st) {
      var top = FR.TEAM_LIST.filter(function (t) { return t.bl === st; }).map(function (t) { return rep[t.id] || 0; }).sort(function (a, b) { return b - a; }).slice(0, B.baseTop);
      avg[st] = top.reduce(function (s, v) { return s + v; }, 0) / Math.max(1, top.length);
    });
    var max = Math.max.apply(null, FR.STATES.map(function (st) { return avg[st]; }).concat([1]));
    var out = {};
    FR.STATES.forEach(function (st) { out[st] = Math.round((2 + 12 * Math.pow(avg[st] / max, 0.75)) * 1000) / 1000; });
    return out;
  };
  // Startwert eines Vereins für ein Jahr ohne Bundesland-Pokal: aus seinem Ansehen (der stärkste etwa 22)
  function clubBase(rep, maxRep, id) { return maxRep > 0 ? 22 * Math.pow((rep[id] || 0) / maxRep, 0.8) : 0; }
  function baseOf(year) {
    var st = FR.state, first = st && st.seasons.filter(function (s) { return s.bp && s.year < year; })[0];
    return first && first.bp.base;
  }
  function closedBP(year) {
    var out = {};
    (FR.state ? FR.state.seasons : []).forEach(function (s) { if (s.bp && s.year < year && s.status === 'closed') out[s.year] = s; });
    return out;
  }
  // Landeskoeffizient zum Beginn der Saison `year`: {st: {total, years: [{y, v, start, live}]}}. live: laufende Saison
  // (für den vorläufigen Stand der nächsten Saison), deren Werte zählen schon mit
  function stateCoef(year, base, live) {
    var seasons = closedBP(year), vals = {};
    Object.keys(seasons).forEach(function (y) { vals[y] = FR.perm('bpVal:' + y, function () { return FR.bpStateValues(seasons[y]); }); });
    if (live && live.bp) vals[live.year] = FR.bpStateValues(live);
    var out = {};
    FR.STATES.forEach(function (st) {
      var yrs = [], tot = 0;
      for (var y = year - B.years; y < year; y++) {
        var real = vals[y], v = real ? real[st] : base[st];
        yrs.push({ y: y, v: v, start: !real, live: !!(live && live.year === y) });
        tot += v;
      }
      out[st] = { total: Math.round(tot * 1000) / 1000, years: yrs };
    });
    return out;
  }
  FR.bpStateCoef = function (year, base) {
    return FR.perm('bpCoef:' + year, function () { return stateCoef(year, base || baseOf(year) || FR.bpBase(FR.ansehenAt(year))); });
  };
  // Vorläufiger Koeffizient für die nächste Saison, mit den Ergebnissen der laufenden
  FR.bpStateCoefLive = function (season) {
    return stateCoef(season.year + 1, baseOf(season.year + 1) || FR.bpBase(FR.ansehenAt(season.year)), season);
  };
  // Rangliste der Länder: Koeffizient, bei Gleichstand das jüngste Jahr, dann das Ansehen der vier Besten
  function rankStates(c, rep) {
    var strength = function (st) { return FR.TEAM_LIST.filter(function (t) { return t.bl === st; }).map(function (t) { return rep[t.id] || 0; }).sort(function (a, b) { return b - a; }).slice(0, 4).reduce(function (s, v) { return s + v; }, 0); };
    return FR.STATES.slice().sort(function (a, b) {
      return c[b].total - c[a].total || c[b].years[B.years - 1].v - c[a].years[B.years - 1].v || strength(b) - strength(a);
    }).map(function (st, i) { return { st: st, rank: i + 1, coef: c[st].total, years: c[st].years }; });
  }
  FR.bpStateRanking = function (year, base) { return rankStates(FR.bpStateCoef(year, base), FR.ansehenAt(year)); };
  FR.bpStateRankingLive = function (season) { return rankStates(FR.bpStateCoefLive(season), FR.ansehenAt(season.year)); };
  // Vereinskoeffizient zum Beginn der Saison `year` für die angegebenen Vereine (live: laufende Saison zählt schon mit)
  function clubCoef(year, ids, sc, live) {
    var rep = FR.ansehenAt(live ? live.year : year), maxRep = Math.max.apply(null, FR.TEAM_LIST.map(function (t) { return rep[t.id] || 0; }));
    var seasons = closedBP(year), pts = {};
    Object.keys(seasons).forEach(function (y) { pts[y] = clubPoints(seasons[y]); });
    if (live && live.bp) pts[live.year] = FR.bpClubPoints(live);
    var out = {};
    ids.forEach(function (id) {
      var tot = 0, yrs = [];
      for (var y = year - B.years; y < year; y++) {
        var p = pts[y], v = p ? (p[id] || 0) : clubBase(rep, maxRep, id);
        yrs.push({ y: y, v: v, start: !p, live: !!(live && live.year === y) });
        tot += v;
      }
      var floor = sc[bl(id)] ? sc[bl(id)].total * B.clubShare : 0;
      out[id] = { total: Math.round(Math.max(tot, floor) * 1000) / 1000, own: Math.round(tot * 1000) / 1000, floor: tot < floor, years: yrs };
    });
    return out;
  }
  FR.bpClubCoef = function (year, ids) { return clubCoef(year, ids, FR.bpStateCoef(year)); };
  FR.bpClubCoefLive = function (season, ids) { return clubCoef(season.year + 1, ids, FR.bpStateCoefLive(season), season); };
  // Ablauf der Qualifikation aus der Startliste: [{k, fresh, carry, teams, out}] und direct (Plätze in der Ligaphase)
  FR.bpFlow = function () {
    var fresh = {}, direct = 0;
    B.access.forEach(function (a) { var n = a.to - a.from + 1; a.entry.forEach(function (e) { if (e === 'LP') direct += n; else fresh[e] = (fresh[e] || 0) + n; }); });
    var carry = 0, rounds = QK.map(function (k) { var f = fresh[k] || 0, t = f + carry, r = { k: k, fresh: f, carry: carry, teams: t, out: t / 2 }; carry = t / 2; return r; });
    return { direct: direct, rounds: rounds, quali: carry };
  };
  function accessOf(rank) { return B.access.filter(function (t) { return rank >= t.from && rank <= t.to; })[0].entry; }
  FR.bpAccessOf = accessOf;

  // ---------- Saison anlegen ----------
  FR.bpChampion = function (bp) {
    var f = bp && stageObj(bp, 'F');
    return f ? FR.cupWinner(f.ties[0]) : null;
  };
  FR.bpFinalist = function (bp) {
    var w = FR.bpChampion(bp);
    if (!w) return null;
    var t = stageObj(bp, 'F').ties[0];
    return w === t.h ? t.a : t.h;
  };
  // Teilnehmer und Startplätze einer Saison: je Land so viele Vereine mit dem meisten Ansehen, wie die Startliste seines
  // Rangs vorsieht. Der Titelverteidiger ist immer dabei, als Erster seines Landes und immer direkt in der Ligaphase
  // (hat sein Land keinen direkten Platz, tauscht er mit dem direkten Verein des schwächsten Landes, das einen hat).
  // Liefert {base, states, field, order}
  FR.bpPlan = function (year, rep, holder, base) {
    base = base || baseOf(year) || FR.bpBase(rep);
    var ranking = FR.bpStateRanking(year, base);
    var field = {}, order = [];
    ranking.forEach(function (r) {
      var entry = accessOf(r.rank);
      var list = FR.TEAM_LIST.filter(function (t) { return t.bl === r.st; }).map(function (t) { return t.id; })
        .sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0) || FR.nameOf(a).localeCompare(FR.nameOf(b), 'de'); }).slice(0, entry.length);
      if (holder && bl(holder) === r.st) { list = list.filter(function (id) { return id !== holder; }); list.unshift(holder); list = list.slice(0, entry.length); }
      list.forEach(function (id, i) {
        field[id] = { st: r.st, sr: r.rank, cr: i + 1, entry: entry[i] };
        order.push(id);
      });
    });
    if (holder && field[holder] && field[holder].entry !== 'LP') {
      var swap = order.filter(function (id) { return field[id].entry === 'LP' && bl(id) !== bl(holder); }).pop();
      if (swap) { field[swap].entry = field[holder].entry; field[swap].moved = true; }
      field[holder].entry = 'LP'; field[holder].moved = true;
    }
    var coef = FR.bpClubCoef(year, order);
    order.forEach(function (id) { field[id].coef = coef[id].total; field[id].rep = Math.round(rep[id] || 0); });
    return { base: base, states: ranking.map(function (r) { return { st: r.st, rank: r.rank, coef: r.coef }; }), field: field, order: order, holder: holder || null };
  };
  FR.setupBP = function (season, prev, rep, cal) {
    cal = cal || FR.buildCalendar();
    rep = rep || FR.ansehenAt(season.year);
    var holder = prev && prev.bp ? FR.bpChampion(prev.bp) : null;
    var plan = FR.bpPlan(season.year, rep, holder, prev && prev.bp && prev.bp.base);
    season.bp = { v: 2, base: plan.base, states: plan.states, field: plan.field, order: plan.order, holder: plan.holder, weeks: cal.bp, st: {}, reroll: {}, shown: {} };
    FR.bpSync(season);
  };

  // ---------- Termine ----------
  // n Spiele auf Di/Mi verteilen; die attraktivsten Paarungen bekommen die späten Topspiel-Termine
  function timeGames(games, layout, rep, rnd) {
    var n = games.length, slots = [];
    if (layout === 'LP') {
      ['Di', 'Mi'].forEach(function (wd) { B.times.LP.forEach(function (x) { for (var i = 0; i < x[2]; i++) slots.push([wd, x[0], x[1]]); }); });
    } else {
      var di = Math.ceil(n / 2), mi = n - di;
      [['Di', di], ['Mi', mi]].forEach(function (d) {
        if (!d[1]) return;
        var early = layout === 'KO' ? Math.min(1, d[1] - 1) : Math.floor(d[1] / 2);
        for (var i = 0; i < d[1]; i++) slots.push([d[0], i < early ? B.times[layout === 'KO' ? 'KO' : 'Q'][0][0] : B.times[layout === 'KO' ? 'KO' : 'Q'][1][0], i === d[1] - 1 ? 'top' : 'konf']);
      });
    }
    while (slots.length < n) slots.push(['Mi', '21:00', 'konf']);
    var nTop = slots.filter(function (s) { return s[2] === 'top'; }).length;
    var picks = FR.cupTopPicks(games.map(function (g) { return { h: g.h, a: g.a }; }), rep, nTop).map(function (x) { return x.i; });
    var topSlots = slots.filter(function (s) { return s[2] === 'top'; }), rest = FR.shuffle(slots.filter(function (s) { return s[2] !== 'top'; }), rnd);
    // Vereine eines Landes möglichst auf beide Tage verteilen
    var dayLoad = { Di: {}, Mi: {} };
    var put = function (g, s) { g.wd = s[0]; g.time = s[1]; g.kind = s[2]; [g.h, g.a].forEach(function (id) { dayLoad[s[0]][bl(id)] = (dayLoad[s[0]][bl(id)] || 0) + 1; }); };
    picks.forEach(function (i, k) { put(games[i], topSlots[k] || rest.shift()); });
    games.forEach(function (g, i) {
      if (picks.indexOf(i) >= 0) return;
      var load = function (s) { return (dayLoad[s[0]][bl(g.h)] || 0) + (dayLoad[s[0]][bl(g.a)] || 0); };
      var best = 0;
      for (var k = 1; k < rest.length; k++) if (load(rest[k]) < load(rest[best])) best = k;
      put(g, rest.splice(best, 1)[0] || ['Mi', '21:00', 'konf']);
    });
  }

  // ---------- Auslosungen ----------
  // Gesetzte gegen Ungesetzte (nach Vereinskoeffizient), nie zwei Vereine aus demselben Land
  function seededPairs(list, rnd) {
    var half = list.length / 2, seeded = list.slice(0, half), uns = list.slice(half);
    for (var tries = 0; tries < 200; tries++) {
      var u = FR.shuffle(uns, rnd), out = [], used = {};
      var ok = (function go(i) {
        if (i === seeded.length) return true;
        var opts = FR.shuffle(u.filter(function (x) { return !used[x] && bl(x) !== bl(seeded[i]); }), rnd);
        for (var k = 0; k < opts.length; k++) { used[opts[k]] = 1; out[i] = [seeded[i], opts[k]]; if (go(i + 1)) return true; delete used[opts[k]]; }
        return false;
      })(0);
      if (ok) return out;
    }
    // notfalls ohne Länderschutz
    var v = FR.shuffle(uns, rnd);
    return seeded.map(function (s, i) { return [s, v[i]]; });
  }
  function coefSort(bp) {
    return function (a, b) { var x = bp.field[a], y = bp.field[b]; return (y.coef - x.coef) || (y.rep - x.rep) || (a < b ? -1 : 1); };
  }
  function twoLegs(h, a, wk) { return { legs: [[h, a, null, null, null, null, ''], [a, h, null, null, null, null, '']], ext: {} }; }
  function timeTies(season, ties, layout, rnd) {
    var rep = FR.ansehenAt(season.year);
    var g = ties.map(function (t) { return { h: t.legs[0][0], a: t.legs[0][1] }; });
    timeGames(g, layout, rep, rnd);
    ties.forEach(function (t, i) { t.legs.forEach(function (m) { m[4] = g[i].wd; m[5] = g[i].time; m[6] = g[i].kind; }); });
  }
  function qEntrants(season, i) {
    var bp = season.bp, k = QK[i];
    var fresh = bp.order.filter(function (id) { return bp.field[id].entry === k; });
    return (i ? winners(bp, QK[i - 1]) : []).concat(fresh).sort(coefSort(bp));
  }
  function drawQ(season, i, entrants) {
    var bp = season.bp, rnd = rndFor(season, QK[i]);
    var ties = seededPairs(entrants, rnd).map(function (p) { return rnd() < 0.5 ? twoLegs(p[0], p[1]) : twoLegs(p[1], p[0]); });
    timeTies(season, ties, 'Q', rnd);
    return { sig: entrants.slice().sort().join(','), entrants: entrants, ties: ties };
  }

  // Ligaphase: 4 Töpfe nach Vereinskoeffizient (Titelverteidiger in Topf 1). Jeder spielt gegen je zwei Vereine aus
  // jedem Topf, einmal zu Hause, einmal auswärts; nie gegen einen Verein aus demselben Land, höchstens zwei Gegner aus
  // einem Land. Damit jeder streng abwechselnd H-A-H-A spielt, wird jeder Topf zufällig in zwei Hälften geteilt (X, Y):
  // gespielt wird immer X gegen Y, an den ungeraden Spieltagen hat X Heimrecht, an den geraden Y. Bau: je Topfpaar zwei
  // Zuordnungen σ, τ (σ-Tag: X empfängt, τ-Tag: Y empfängt), im eigenen Topf ein Kreis X-Y-X-Y über alle 8.
  function lpEntrants(season) {
    var bp = season.bp;
    return bp.order.filter(function (id) { return bp.field[id].entry === 'LP'; }).concat(winners(bp, 'PO')).sort(coefSort(bp));
  }
  function drawLP(season, teams) {
    var bp = season.bp, rnd = rndFor(season, 'LP'), n = B.size / B.pots;
    var list = teams.slice();
    if (bp.holder && list.indexOf(bp.holder) >= 0) { list.splice(list.indexOf(bp.holder), 1); list.unshift(bp.holder); }
    var pots = [];
    for (var p = 0; p < B.pots; p++) pots.push(list.slice(p * n, (p + 1) * n));
    var res = null;
    for (var tries = 0; tries < 3000 && !res; tries++) res = lpOpponents(pots, rnd);
    if (!res) res = lpOpponents(pots, rnd, true);
    var days = lpDays(pots, res, rnd);
    var rep = FR.ansehenAt(season.year);
    var md = days.map(function (games) {
      timeGames(games, 'LP', rep, rnd);
      return games.map(function (g) { return [g.h, g.a, null, null, g.wd, g.time, g.kind]; });
    });
    return { sig: teams.slice().sort().join(','), teams: list, pots: pots, days: md };
  }
  function lpOpponents(pots, rnd, loose) {
    var n = pots[0].length, cnt = {}, ok = true, col = {};
    var can = function (x, y) {
      if (col[x] === col[y]) return false;
      if (loose) return true;
      if (bl(x) === bl(y)) return false;
      return (cnt[x + bl(y)] || 0) < 2 && (cnt[y + bl(x)] || 0) < 2;
    };
    var take = function (x, y, d) { cnt[x + bl(y)] = (cnt[x + bl(y)] || 0) + d; cnt[y + bl(x)] = (cnt[y + bl(x)] || 0) + d; };
    var cycles = [];
    for (var p = 0; p < pots.length && ok; p++) {
      var sh = FR.shuffle(pots[p], rnd), xs = sh.slice(0, n / 2), ys = sh.slice(n / 2);
      xs.forEach(function (id) { col[id] = 'X'; });
      ys.forEach(function (id) { col[id] = 'Y'; });
      var cyc = null;
      for (var t = 0; t < 300 && !cyc; t++) {
        var x2 = FR.shuffle(xs, rnd), y2 = FR.shuffle(ys, rnd), c = [], good = true;
        for (var k = 0; k < n / 2; k++) c.push(x2[k], y2[k]);
        for (var i = 0; i < n && good; i++) if (!can(c[i], c[(i + 1) % n])) good = false;
        if (good) cyc = c;
      }
      if (!cyc) { ok = false; break; }
      for (var j = 0; j < n; j++) take(cyc[j], cyc[(j + 1) % n], 1);
      cycles.push(cyc);
    }
    if (!ok) return null;
    var perms = {};
    for (var a = 0; a < pots.length && ok; a++) for (var b = a + 1; b < pots.length && ok; b++) {
      var sig = permWith(pots[a], pots[b], null, can, take, rnd);
      var tau = sig && permWith(pots[a], pots[b], sig, can, take, rnd);
      if (!sig || !tau) ok = false; else perms[a + '' + b] = [sig, tau];
    }
    return ok ? { cycles: cycles, perms: perms, col: col } : null;
  }
  // Zuordnung Topf a → Topf b (Index je Verein aus a), verschieden von avoid, mit Länderschutz; Rücksetzen bei Sackgasse
  function permWith(A, Bp, avoid, can, take, rnd) {
    var n = A.length, out = [], used = {};
    var go = function (i) {
      if (i === n) return true;
      var opts = FR.shuffle(Bp.map(function (x, j) { return j; }), rnd);
      for (var k = 0; k < opts.length; k++) {
        var j = opts[k];
        if (used[j] || (avoid && avoid[i] === j) || !can(A[i], Bp[j])) continue;
        used[j] = 1; out[i] = j; take(A[i], Bp[j], 1);
        if (go(i + 1)) return true;
        take(A[i], Bp[j], -1); delete used[j];
      }
      return false;
    };
    return go(0) ? out : null;
  }
  // 8 Spieltage: 6 Topfpaar-Tage (12|34, 13|24, 14|23, je σ und τ) und 2 Kreis-Tage. Die vier Tage, an denen X empfängt
  // (σ-Tage und der erste Kreis-Tag), kommen in zufälliger Reihenfolge auf die ungeraden Spieltage, die vier anderen auf
  // die geraden. So spielt jeder Verein H-A-H-A oder A-H-A-H, nie zweimal hintereinander zu Hause oder auswärts.
  var PAIRS = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];
  function lpDays(pots, res, rnd) {
    var odd = FR.shuffle([0, 2, 4, 6], rnd), even = FR.shuffle([1, 3, 5, 7], rnd), ord = [];
    for (var k = 0; k < 4; k++) ord.push(odd[k], even[k]);
    return ord.map(function (d) {
      var games = [], xHome = d % 2 === 0;
      var add = function (x, y) { games.push((res.col[x] === 'X') === xHome ? { h: x, a: y } : { h: y, a: x }); };
      if (d < 6) {
        var pr = d >> 1, s = d & 1;
        [pr * 2, pr * 2 + 1].forEach(function (pi) {
          var a = PAIRS[pi][0], b = PAIRS[pi][1], perm = res.perms[a + '' + b][s];
          pots[a].forEach(function (x, i) { add(x, pots[b][perm[i]]); });
        });
      } else {
        res.cycles.forEach(function (c) { for (var i = d === 6 ? 0 : 1; i < c.length; i += 2) add(c[i], c[(i + 1) % c.length]); });
      }
      return games;
    });
  }

  // Tabelle der Ligaphase. Reihenfolge wie in der Champions League: Punkte, Tordifferenz, Tore, Auswärtstore, Siege,
  // Auswärtssiege, Punkte der Gegner, Tordifferenz der Gegner, Tore der Gegner, Vereinskoeffizient
  FR.bpTable = function (season, upTo) {
    var bp = season.bp, lp = bp && stageObj(bp, 'LP');
    if (!lp) return [];
    var rows = {}, opp = {};
    lp.teams.forEach(function (id) { rows[id] = { id: id, sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0, pkt: 0, ag: 0, as: 0, form: [], opp: [] }; });
    lp.days.forEach(function (d, di) {
      d.forEach(function (m) {
        rows[m[0]].opp.push(m[1]); rows[m[1]].opp.push(m[0]);
        if (!played(m) || (upTo && di >= upTo)) return;
        var h = rows[m[0]], a = rows[m[1]];
        h.sp++; a.sp++; h.tg += m[2]; h.gt += m[3]; a.tg += m[3]; a.gt += m[2]; a.ag += m[3];
        if (m[2] > m[3]) { h.s++; h.pkt += 3; a.n++; h.form.push('S'); a.form.push('N'); }
        else if (m[3] > m[2]) { a.s++; a.as++; a.pkt += 3; h.n++; h.form.push('N'); a.form.push('S'); }
        else { h.u++; a.u++; h.pkt++; a.pkt++; h.form.push('U'); a.form.push('U'); }
      });
    });
    var list = Object.keys(rows).map(function (k) { return rows[k]; });
    list.forEach(function (r) {
      r.td = r.tg - r.gt;
      r.op = 0; r.otd = 0; r.otg = 0;
      r.opp.forEach(function (o) { r.op += rows[o].pkt; r.otd += rows[o].tg - rows[o].gt; r.otg += rows[o].tg; });
    });
    list.sort(function (a, b) {
      return b.pkt - a.pkt || b.td - a.td || b.tg - a.tg || b.ag - a.ag || b.s - a.s || b.as - a.as || b.op - a.op || b.otd - a.otd || b.otg - a.otg ||
        (bp.field[b.id].coef - bp.field[a.id].coef) || (a.id < b.id ? -1 : 1);
    });
    list.forEach(function (r, i) { r.pl = i + 1; r.form = r.form.slice(-5); });
    return list;
  };

  // K.-o.-Play-offs: 9/10 gegen 23/24, 11/12 gegen 21/22, 13/14 gegen 19/20, 15/16 gegen 17/18 (gelost, wer gegen
  // wen); der Besserplatzierte hat das Rückspiel zu Hause
  var KP_GROUPS = [[9, 10, 23, 24], [11, 12, 21, 22], [13, 14, 19, 20], [15, 16, 17, 18]];
  function kpSig(season) { return FR.bpTable(season).slice(0, 24).map(function (r) { return r.id; }).join(','); }
  function koTie(hi, lo) { return twoLegs(lo, hi); } // Hinspiel beim Schlechterplatzierten, Rückspiel beim Besseren
  // Ohne Vereine aus demselben Land: Passt eine Gruppe nicht, wird mit der Nachbargruppe getauscht (so wenig wie möglich)
  function drawKP(season) {
    var rnd = rndFor(season, 'KP'), tab = FR.bpTable(season), by = {};
    tab.forEach(function (r) { by[r.pl] = r.id; });
    var seeds = [9, 10, 11, 12, 13, 14, 15, 16], low = [23, 24, 21, 22, 19, 20, 17, 18];
    var grp = function (pl) { return pl <= 16 ? Math.floor((pl - 9) / 2) : Math.floor((24 - pl) / 2); };
    var best = null, cands = [];
    (function perm(i, used, cur, cost) {
      if (best != null && cost > best) return;
      if (i === seeds.length) {
        if (best == null || cost < best) { best = cost; cands = []; }
        cands.push(cur.slice());
        return;
      }
      for (var j = 0; j < low.length; j++) {
        if (used[j] || bl(by[seeds[i]]) === bl(by[low[j]])) continue;
        used[j] = 1; cur.push(low[j]);
        perm(i + 1, used, cur, cost + Math.abs(grp(seeds[i]) - grp(low[j])) * 10);
        cur.pop(); used[j] = 0;
      }
    })(0, [], [], 0);
    // notfalls (kommt praktisch nicht vor) ohne Länderschutz wie gewohnt
    var pick = cands.length ? cands[Math.floor(rnd() * cands.length)] : KP_GROUPS.reduce(function (a, g) { return a.concat(rnd() < 0.5 ? [g[2], g[3]] : [g[3], g[2]]); }, []);
    var ties = seeds.map(function (p, i) { var t = koTie(by[p], by[pick[i]]); t.g = grp(p); t.seed = [p, pick[i]]; return t; });
    timeTies(season, ties, 'KO', rnd);
    return { sig: kpSig(season), ties: ties };
  }
  // Achtelfinale mit festem Turnierbaum: 1/2 gegen die Sieger aus 15/16–17/18, 3/4 gegen 13/14–19/20, 5/6 gegen
  // 11/12–21/22, 7/8 gegen 9/10–23/24. 1 und 2 sind in verschiedenen Hälften (ebenso 3/4, 5/6, 7/8); im Viertelfinale
  // trifft der Weg von 1/2 auf den von 7/8 und der von 3/4 auf den von 5/6.
  function afSig(season) { var bp = season.bp; return FR.bpTable(season).slice(0, 8).map(function (r) { return r.id; }).concat(winners(bp, 'KP')).join(','); }
  function drawAF(season) {
    var bp = season.bp, rnd = rndFor(season, 'AF'), tab = FR.bpTable(season), by = {}, rank = {};
    tab.forEach(function (r) { by[r.pl] = r.id; rank[r.id] = r.pl; });
    var kp = stageObj(bp, 'KP').ties, wOf = function (gi) { return kp.filter(function (t) { return t.g === gi; }).map(FR.bpTieWinner); };
    // je Setzpaar [Plätze, Play-off-Gruppe]
    var S = [[1, 2, 3], [3, 4, 2], [5, 6, 1], [7, 8, 0]].map(function (s) {
      var seeds = rnd() < 0.5 ? [by[s[0]], by[s[1]]] : [by[s[1]], by[s[0]]], ws = FR.shuffle(wOf(s[2]), rnd);
      return [[seeds[0], ws[0]], [seeds[1], ws[1]]];
    });
    // Baum: oben 1/2, 7/8, 3/4, 5/6, unten 5/6, 3/4, 7/8, 1/2
    var order = [S[0][0], S[3][0], S[1][0], S[2][0], S[2][1], S[1][1], S[3][1], S[0][1]];
    var ties = order.map(function (p) { var t = koTie(p[0], p[1]); return t; });
    timeTies(season, ties, 'KO', rnd);
    return { sig: afSig(season), ties: ties };
  }
  function nextKO(season, k) {
    var bp = season.bp, prev = KOK[KOK.indexOf(k) - 1], w = winners(bp, prev), rank = {};
    FR.bpTable(season).forEach(function (r) { rank[r.id] = r.pl; });
    var ties = [];
    for (var i = 0; i + 1 < w.length; i += 2) {
      var hi = rank[w[i]] <= rank[w[i + 1]] ? w[i] : w[i + 1], lo = hi === w[i] ? w[i + 1] : w[i];
      ties.push(koTie(hi, lo));
    }
    timeTies(season, ties, 'KO', rndFor(season, k));
    return { sig: w.join(','), ties: ties };
  }
  function drawF(season) {
    var bp = season.bp, w = winners(bp, 'HF');
    return { sig: w.join(','), ties: [{ h: w[0], a: w[1], hg: null, ag: null, d: B.times.F[0], t: B.times.F[1], k: 'top', n: true }] };
  }

  // ---------- Ablauf: jede Runde steht, sobald die davor fertig ist ----------
  // Wird eine fertige Runde nachträglich geändert, solange in der nächsten noch nichts eingetragen ist, wird die nächste
  // neu angesetzt (bzw. wieder weggenommen, wenn die Runde davor nicht mehr fertig ist).
  function sigFor(season, k) {
    var bp = season.bp, i = QK.indexOf(k);
    if (k === 'Q1') return qEntrants(season, 0).slice().sort().join(',');
    if (i > 0) return stageDone(bp, QK[i - 1]) ? qEntrants(season, i).slice().sort().join(',') : null;
    if (k === 'LP') return stageDone(bp, 'PO') ? lpEntrants(season).slice().sort().join(',') : null;
    if (k === 'KP') return stageDone(bp, 'LP') ? kpSig(season) : null;
    if (k === 'AF') return stageDone(bp, 'KP') ? afSig(season) : null;
    if (k === 'VF' || k === 'HF') { var pv = KOK[KOK.indexOf(k) - 1]; return stageDone(bp, pv) ? winners(bp, pv).join(',') : null; }
    if (k === 'F') return stageDone(bp, 'HF') ? winners(bp, 'HF').join(',') : null;
    return null;
  }
  function build(season, k) {
    var i = QK.indexOf(k);
    if (i >= 0) return drawQ(season, i, qEntrants(season, i));
    if (k === 'LP') return drawLP(season, lpEntrants(season));
    if (k === 'KP') return drawKP(season);
    if (k === 'AF') return drawAF(season);
    if (k === 'F') return drawF(season);
    return nextKO(season, k);
  }
  FR.bpSync = function (season) {
    var bp = season.bp, any = false;
    if (!bp) return false;
    for (var i = 0; i < B.stages.length; i++) {
      var k = B.stages[i], cur = stageObj(bp, k), sig = sigFor(season, k);
      if (sig == null) {
        if (cur && !stageHasResults(bp, k)) { delete bp.st[k]; any = true; }
        if (!cur || !stageHasResults(bp, k)) { for (var j = i + 1; j < B.stages.length; j++) if (bp.st[B.stages[j]] && !stageHasResults(bp, B.stages[j])) { delete bp.st[B.stages[j]]; any = true; } }
        break;
      }
      if (!cur || (cur.sig !== sig && !stageHasResults(bp, k))) { bp.st[k] = build(season, k); fresh(bp, k); any = true; }
      else if (cur.sig !== sig) cur.stale = true;
      else delete cur.stale;
    }
    return any;
  };
  // Auslosung zum Zuschauen: eine frisch ausgeloste Runde ist noch nicht „gezeigt“. Viertel-, Halbfinale und Finale
  // stehen durch den Turnierbaum fest, da gibt es nichts zu losen.
  var NO_DRAW = { VF: 1, HF: 1, F: 1 };
  function fresh(bp, k) { if (!bp.shown) return; if (NO_DRAW[k]) bp.shown[k] = 1; else delete bp.shown[k]; }
  FR.bpDrawPending = function (bp, k) { return !!(bp && bp.shown && bp.st[k] && !NO_DRAW[k] && !bp.shown[k] && !stageHasResults(bp, k)); };
  FR.bpMarkShown = function (bp, k) { if (bp && bp.shown) bp.shown[k] = 1; };
  FR.bpHasDraw = function (k) { return B.stages.indexOf(k) >= 0 && !NO_DRAW[k]; };
  // Neu auslosen (solange in der Runde nichts eingetragen ist)
  FR.bpRedraw = function (season, k) {
    var bp = season.bp;
    if (!bp || !stageObj(bp, k) || stageHasResults(bp, k)) return false;
    bp.reroll[k] = (bp.reroll[k] || 0) + 1;
    bp.st[k] = build(season, k);
    fresh(bp, k);
    for (var j = B.stages.indexOf(k) + 1; j < B.stages.length; j++) delete bp.st[B.stages[j]];
    FR.bpSync(season);
    return true;
  };
  // Aktuelle Runde: die erste, die noch nicht fertig ist
  FR.bpCurrent = function (bp) {
    if (!bp) return null;
    for (var i = 0; i < B.stages.length; i++) if (!stageDone(bp, B.stages[i])) return B.stages[i];
    return null;
  };
  // Eintragen geht in einer Runde, solange in den Runden danach nichts eingetragen ist
  FR.bpEditable = function (season, k) {
    var bp = season.bp;
    if (!bp || !FR.editable(season) || !stageObj(bp, k)) return false;
    for (var j = B.stages.indexOf(k) + 1; j < B.stages.length; j++) if (stageHasResults(bp, B.stages[j])) return false;
    return true;
  };
  FR.bpDone = function (season) { return !season.bp || !!FR.bpChampion(season.bp); };
  FR.bpProgress = function (season) {
    var bp = season.bp, n = 0, total = 0;
    if (!bp) return { played: 0, total: 0, done: true };
    B.stages.forEach(function (k) {
      var s = stageObj(bp, k);
      if (!s) return;
      if (k === 'LP') s.days.forEach(function (d) { d.forEach(function (m) { total++; if (played(m)) n++; }); });
      else s.ties.forEach(function (t) { if (t.legs) t.legs.forEach(function (m) { total++; if (played(m)) n++; }); else { total++; if (FR.cupWinner(t)) n++; } });
    });
    return { played: n, total: total, done: FR.bpDone(season) };
  };

  // ---------- Alle Spiele (für Statistik, Vereinsseiten) ----------
  // {k, name, leg (0/1, Finale null), md (Ligaphase), wk, wd, time, kind, h, a, hg, ag, tie}
  FR.bpGames = function (season) {
    var bp = season.bp, out = [];
    if (!bp) return out;
    var W = bp.weeks || {};
    B.stages.forEach(function (k) {
      var s = stageObj(bp, k);
      if (!s) return;
      if (k === 'LP') {
        s.days.forEach(function (d, di) { d.forEach(function (m, i) { out.push({ k: k, name: (di + 1) + '. Spieltag Ligaphase', md: di + 1, i: i, wk: (W.LP || [])[di], wd: m[4], time: m[5], kind: m[6], h: m[0], a: m[1], hg: m[2], ag: m[3], m: m }); }); });
      } else if (k === 'F') {
        var t = s.ties[0];
        out.push({ k: k, name: 'Finale', wk: W.F, wd: t.d, time: t.t, kind: t.k, h: t.h, a: t.a, hg: t.hg, ag: t.ag, tie: t, n: true, ti: 0 });
      } else {
        s.ties.forEach(function (t, ti) {
          t.legs.forEach(function (m, li) { out.push({ k: k, name: B.names[k] + (li ? ', Rückspiel' : ', Hinspiel'), leg: li, ti: ti, wk: ((W[k] || [])[li]), wd: m[4], time: m[5], kind: m[6], h: m[0], a: m[1], hg: m[2], ag: m[3], tie: t, m: m }); });
        });
      }
    });
    return out;
  };
  // Wie weit kam ein Verein? 'Q1'…'PO', 'LP', 'KP', 'AF', 'VF', 'HF', 'F', 'W' (Sieger); für Ansehen und Anzeige
  FR.bpReach = function (season) {
    var bp = season.bp, out = {};
    if (!bp) return out;
    bp.order.forEach(function (id) { out[id] = bp.field[id].entry; });
    B.stages.forEach(function (k) {
      var s = stageObj(bp, k);
      if (!s) return;
      if (k === 'LP') s.teams.forEach(function (id) { out[id] = 'LP'; });
      else s.ties.forEach(function (t) { var ids = t.legs ? [t.legs[0][0], t.legs[0][1]] : [t.h, t.a]; ids.forEach(function (id) { out[id] = k; }); });
    });
    // Platz 1–8 der Ligaphase sind direkt im Achtelfinale (ohne Play-offs)
    var w = FR.bpChampion(bp);
    if (w) out[w] = 'W';
    return out;
  };
  // Stand je Teilnehmer: {k: erreichte Runde, out: ausgeschieden, win: Sieger, pl: Platz in der Ligaphase}
  FR.bpOutcome = function (season) {
    var bp = season.bp, out = {};
    if (!bp) return out;
    var reach = FR.bpReach(season), pl = {};
    if (stageObj(bp, 'LP')) FR.bpTable(season).forEach(function (r) { pl[r.id] = r.pl; });
    var lpDone = stageDone(bp, 'LP');
    bp.order.forEach(function (id) {
      var k = reach[id], o = { k: k, out: false, pl: pl[id] };
      if (k === 'W') o.win = true;
      else if (k === 'LP') o.out = lpDone && pl[id] > 24;
      else {
        var s = stageObj(bp, k), t = s && s.ties.filter(function (x) { return x.legs ? x.legs[0][0] === id || x.legs[0][1] === id : x.h === id || x.a === id; })[0];
        var w = t && FR.bpTieWinner(t);
        o.out = !!(w && w !== id);
      }
      out[id] = o;
    });
    return out;
  };

  // ---------- Ergebnisse eintragen ----------
  function changed(season) {
    FR.bpSync(season);
    season.status = FR.progress(season).done ? 'done' : 'running';
    FR.invalidate();
    FR.save();
  }
  function num(v) {
    if (v === '' || v == null) return null;
    var n = parseInt(v, 10);
    return isNaN(n) || n < 0 ? null : Math.min(n, 99);
  }
  // key: Runde, ti: Duell bzw. Spieltag (Ligaphase), li: Hin/Rück bzw. Spiel des Spieltags
  FR.bpMatch = function (season, k, ti, li) {
    var s = stageObj(season.bp, k);
    if (!s) return null;
    if (k === 'LP') return s.days[ti][li];
    if (k === 'F') return null;
    return s.ties[ti].legs[li];
  };
  FR.setBPResult = function (season, k, ti, li, hg, ag) {
    if (!FR.bpEditable(season, k)) return;
    if (k === 'F') {
      var t = stageObj(season.bp, 'F').ties[0];
      t.hg = num(hg); t.ag = num(ag);
      if (t.hg == null || t.ag == null || t.hg !== t.ag) { delete t.ph; delete t.pa; }
    } else {
      var m = FR.bpMatch(season, k, ti, li);
      m[2] = num(hg); m[3] = num(ag);
      if (k !== 'LP') { var tie = stageObj(season.bp, k).ties[ti]; tie.ext = tie.ext || {}; if (!FR.tieNeedsExtra(tie)) { delete tie.ext.ph; delete tie.ext.pa; } }
    }
    changed(season);
  };
  FR.setBPFlag = function (season, k, ti, nv) {
    if (!FR.bpEditable(season, k)) return;
    var s = stageObj(season.bp, k);
    if (k === 'F') { if (nv) s.ties[0].nv = true; else delete s.ties[0].nv; }
    else { var tie = s.ties[ti]; tie.ext = tie.ext || {}; tie.ext.nv = !!nv; }
    changed(season);
  };
  FR.setBPPens = function (season, k, ti, ph, pa) {
    if (!FR.bpEditable(season, k)) return;
    var s = stageObj(season.bp, k), x = k === 'F' ? s.ties[0] : (s.ties[ti].ext = s.ties[ti].ext || {});
    x.ph = num(ph); x.pa = num(pa);
    if (x.ph == null || x.pa == null) { delete x.ph; delete x.pa; } else x.nv = true;
    changed(season);
  };

  // ---------- Testwerkzeug: auswürfeln ----------
  FR.simBP = function (season, onlyStage) {
    var bp = season.bp;
    if (!bp) return;
    var rnd = Math.random;
    for (var guard = 0; guard < 20; guard++) {
      var k = FR.bpCurrent(bp);
      if (!k || (onlyStage && k !== onlyStage)) break;
      var s = stageObj(bp, k);
      if (!s) break;
      if (k === 'LP') s.days.forEach(function (d) { d.forEach(function (m) { if (!played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; } }); });
      else if (k === 'F') { if (!FR.cupWinner(s.ties[0])) FR.simCupTie(s.ties[0], rnd); }
      else s.ties.forEach(function (t) {
        t.legs.forEach(function (m) { if (!played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; } });
        if (FR.tieNeedsExtra(t) && !FR.tieWinner(t)) {
          t.ext = { nv: true };
          var e = FR.simGoals(rnd);
          if (e[0] > 1 && e[1] <= 1) t.legs[1][2]++; else if (e[1] > 1 && e[0] <= 1) t.legs[1][3]++;
          if (FR.tieNeedsExtra(t)) { t.ext.ph = 3 + Math.floor(rnd() * 3); t.ext.pa = t.ext.ph + (rnd() < 0.5 ? 1 : -1); if (t.ext.pa < 0) t.ext.pa = t.ext.ph + 1; }
        }
      });
      FR.bpSync(season);
      if (onlyStage) break;
    }
    // ausgewürfelte Runden muss niemand mehr auslosen sehen
    if (!onlyStage && bp.shown) B.stages.forEach(function (k) { if (bp.st[k]) bp.shown[k] = 1; });
    season.status = FR.progress(season).done ? 'done' : 'running';
    FR.invalidate();
    FR.save();
  };
})(globalThis.FR = globalThis.FR || {});
