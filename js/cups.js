/* Fußballrechner – DFB-Pokal, DFL-Pokal und Landespokale: Teilnehmer, Auslosung, Runden, Sieger. */
(function (FR) {
  'use strict';

  var DFB_ROUNDS = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
  // DFL-Pokal: die besten 96 der letzten Saison (Bundesliga bis 4. Bundesliga und die ersten Vier jeder Regionalliga; vor der
  // 4. Bundesliga: alle Vereine der Bundesliga bis zu den beiden 4. Ligen der laufenden Saison), in Rangfolge genau nach
  // der letzten Saison (Ligahöhe, dann Platz). Jetzige Form (cup.v = 5): 1. Runde mit den letzten 64 an einem eigenen
  // Wochenende, die besten 32 haben Freilos; ab der 2. Runde 64. Gelost wird komplett zufällig, auch das Heimrecht
  // (wer zuerst gezogen wird); Termine wie im DFB-Pokal. cup.v = 4: gleiche Termine, aber in der 2. Runde Sieger
  // gegen Gesetzte und die niedrigere Liga zu Hause.
  // Frühere Formen, nur für Pokale, in denen schon Ergebnisse stehen (alle Runden unter der Woche): ohne v die 1. Runde
  // mit den letzten 64 und frei gelost; v = 2 mit Vorrunde (32), 1. Runde (32) und 2. Runde (64); v = 3 wie jetzt.
  var DFL_ROUNDS = FR.DFL_ROUNDS = ['1. Runde', '2. Runde', '3. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
  FR.DFL = { name: 'DFL-Pokal', maxLevel: 4, second: 64 };
  // Aufteilung nach Rang (cup.v = 2): pre = Vereine in der Vorrunde (die letzten), r1 = Einsteiger in der 1. Runde,
  // top = Einsteiger in der 2. Runde (bei 96: 32 / 16 / 48)
  FR.dflPlan = function (n) {
    var E = Math.max(0, n - FR.DFL.second), g0 = Math.floor(E / 2), g1 = E - g0;
    var pre = 2 * g0, r1 = Math.max(0, 2 * g1 - g0);
    return { pre: pre, r1: r1, top: n - pre - r1 };
  };
  // Gesetzte (Freilos in der ersten Runde) bei cup.v = 3 und ohne v: bei 96 die besten 32
  FR.dflSeeded = function (n) { return Math.max(0, 2 * FR.DFL.second - n); };
  // Spiele je Runde (für Runden, die noch nicht ausgelost sind)
  FR.dflGames = function (cup, i) {
    var n = cup.teams.length, S = FR.DFL.second;
    if (cup.v !== 2) return i === 0 ? n - S : Math.max(1, S / Math.pow(2, i));
    var p = FR.dflPlan(n);
    return i === 0 ? p.pre / 2 : i === 1 ? (p.pre / 2 + p.r1) / 2 : Math.max(1, S / Math.pow(2, i - 1));
  };
  // Runde, in der ein Verein einsteigt (Index in cup.names), je Verein
  FR.dflStart = function (cup) {
    var out = {}, n = cup.teams.length;
    if (cup.v === 2) {
      var p = FR.dflPlan(n);
      cup.teams.forEach(function (id, i) { out[id] = i < p.top ? 2 : i < p.top + p.r1 ? 1 : 0; });
    } else {
      var top = FR.dflSeeded(n);
      cup.teams.forEach(function (id, i) { out[id] = i < top ? 1 : 0; });
    }
    return out;
  };
  // Landespokal? (alles außer DFB- und DFL-Pokal)
  FR.isLand = function (cup) { return !!cup && cup.key !== 'dfb' && cup.key !== 'dfl'; };


  // Landespokal (ab Saison mit cup.v = 2): n Teilnehmer. Ist n keine Zweierpotenz, haben die Besten der Rangfolge in der
  // 1. Runde Freilos, danach sind es 32 (bzw. die nächstkleinere Zweierpotenz). 1., 2. Runde … bis zum Achtelfinale (16),
  // Viertelfinale, Halbfinale, Finale. Früher (gespeicherte Saisons) hieß die Runde mit Freilosen „Vorrunde“.
  FR.landNames = function (n) {
    var P = 1;
    while (P < n) P *= 2;
    var out = [], k = 1;
    for (var size = P; size >= 2; size /= 2) {
      out.push(size === 16 ? 'Achtelfinale' : size === 8 ? 'Viertelfinale' : size === 4 ? 'Halbfinale' : size === 2 ? 'Finale' : (k++) + '. Runde');
    }
    return out;
  };
  // Spiele der ersten Runde, wenn nicht alle spielen (Vereine über der nächstkleineren Zweierpotenz), sonst 0
  FR.landShort = function (cup) {
    if (!FR.isLand(cup) || !(cup.v >= 2)) return 0;
    var P = 1;
    while (P * 2 <= cup.teams.length) P *= 2;
    return cup.teams.length - P;
  };
  // Art einer Landespokal-Runde im Kalender: Wochenende (bis Achtelfinale), unter der Woche (Viertel-, Halbfinale), Finaltag
  FR.landRoundType = function (name) { return name === 'Finale' ? 'fin' : name === 'Viertelfinale' || name === 'Halbfinale' ? 'mw' : 'we'; };
  // Wer spielt in Runde ri? Runde 0: alle Teilnehmer; danach die Sieger der Runde davor und die Vereine mit Freilos
  FR.cupEntrants = function (cup, ri) {
    if (!ri) return cup.teams.slice();
    var prev = cup.rounds[ri - 1];
    return prev.ties.map(FR.cupWinner).concat(prev.byes || []);
  };

  // Pokalspiel: hg/ag ist das Endergebnis (nach Verlängerung, wenn nv), ph/pa das Elfmeterschießen bei Gleichstand
  FR.cupWinner = function (t) {
    if (!t || t.hg == null || t.ag == null) return null;
    if (t.hg !== t.ag) return t.hg > t.ag ? t.h : t.a;
    if (t.ph != null && t.pa != null && t.ph !== t.pa) return t.ph > t.pa ? t.h : t.a;
    return null;
  };
  // Ergebnis aus Sicht eines Vereins (seine Tore zuerst)
  // Ergebnis mit Zusatz: nur "n.V." oder nur das Elfmeterschießen ("2:2, 4:3 i.E.")
  FR.cupScoreFor = function (t, id) {
    if (t.hg == null) return '–:–';
    var home = t.h === id, a = home ? t.hg : t.ag, b = home ? t.ag : t.hg;
    var s = a + ':' + b;
    if (t.hg === t.ag && t.ph != null && t.pa != null) s += ', ' + (home ? t.ph : t.pa) + ':' + (home ? t.pa : t.ph) + ' i.E.';
    else if (t.nv) s += ' n.V.';
    return s;
  };
  FR.cupScore = function (t) {
    if (t.hg == null) return '–:–';
    var s = t.hg + ':' + t.ag;
    if (t.hg === t.ag && t.ph != null && t.pa != null) s += ', ' + t.ph + ':' + t.pa + ' i.E.';
    else if (t.nv) s += ' n.V.';
    return s;
  };

  FR.cupList = function (season) {
    var out = [];
    if (season.cups.dfb) out.push(season.cups.dfb);
    if (season.cups.dfl) out.push(season.cups.dfl);
    FR.STATES.forEach(function (st) { if (season.cups.land && season.cups.land[st]) out.push(season.cups.land[st]); });
    return out;
  };
  FR.cupByKey = function (season, key) { return key === 'dfb' ? season.cups.dfb : key === 'dfl' ? season.cups.dfl : (season.cups.land || {})[key]; };

  FR.cupRoundDone = function (round) { return round.ties.every(function (t) { return FR.cupWinner(t); }); };
  // Eintragen geht in der laufenden Runde; das Halbfinale bleibt änderbar, solange im (automatisch gelosten) Finale nichts steht
  FR.cupRoundEditable = function (cup, ri) {
    var n = cup.rounds.length;
    if (ri === n - 1) return true;
    var fin = cup.rounds[n - 1];
    return ri === n - 2 && fin && fin.name === 'Finale' && cup.rounds[ri].name === 'Halbfinale' && fin.ties[0] && fin.ties[0].hg == null && fin.ties[0].ag == null;
  };
  FR.cupChampion = function (cup) {
    var last = cup.rounds[cup.rounds.length - 1];
    if (!last || last.name !== 'Finale' || !last.ties.length) return null;
    return FR.cupWinner(last.ties[0]);
  };
  FR.cupFinalist = function (cup) {
    var last = cup.rounds[cup.rounds.length - 1];
    if (!last || last.name !== 'Finale' || !last.ties.length) return null;
    var w = FR.cupWinner(last.ties[0]);
    if (!w) return null;
    return w === last.ties[0].h ? last.ties[0].a : last.ties[0].h;
  };

  FR.cupProgress = function (season) {
    var played = 0, total = 0, done = true, open = [];
    FR.cupList(season).forEach(function (cup) {
      cup.rounds.forEach(function (r) { r.ties.forEach(function (t) { total++; if (FR.cupWinner(t)) played++; }); });
      if (!FR.cupChampion(cup)) { done = false; open.push(cup.key); }
    });
    return { played: played, total: total, done: done, open: open };
  };

  // ---------- Anstoßzeiten ----------
  // Muster auf n Spiele umrechnen (größte Reste zuerst); ein Topspiel bleibt, sobald es mindestens 2 Spiele gibt
  function scaleSlots(list, n) {
    var tot = list.reduce(function (s, x) { return s + x[3]; }, 0);
    if (tot === n) return list.map(function (x) { return x.slice(); });
    var out = list.map(function (x, i) { var e = x[3] * n / tot; return { s: x, n: Math.floor(e), f: e - Math.floor(e), i: i }; });
    var left = n - out.reduce(function (s, o) { return s + o.n; }, 0);
    out.slice().sort(function (a, b) { return b.f - a.f || (b.s[2] === 'top') - (a.s[2] === 'top') || a.i - b.i; }).slice(0, left).forEach(function (o) { o.n++; });
    var tops = out.filter(function (o) { return o.s[2] === 'top'; });
    if (n >= 2 && tops.length && !tops.some(function (o) { return o.n; })) {
      var big = out.filter(function (o) { return o.s[2] !== 'top' && o.n; }).sort(function (a, b) { return b.n - a.n; })[0];
      if (big) { big.n--; tops[0].n++; }
    }
    return out.filter(function (o) { return o.n > 0; }).map(function (o) { return [o.s[0], o.s[1], o.s[2], o.n]; });
  }
  // Wert einer Pokalpaarung fürs Topspiel: das Ansehen beider im Schnitt, abgewertet, je unausgeglichener sie ist
  // (Bayern gegen einen kleinen Regionalligisten zählt weniger als zwei solide Zweit- und Drittligisten)
  FR.cupTopValue = function (a, b) {
    var hi = Math.max(a, b), lo = Math.min(a, b);
    return hi > 0 ? (a + b) / 2 * Math.sqrt(lo / hi) : 0;
  };
  // Welche Paarungen bekommen die Topspiele? Bei mehreren abwechselnd: die ausgeglichenste starke Paarung und die mit
  // dem meisten Ansehen (Bayern kann kommen, aber nicht immer). Bei nur einem Topspiel zählt beides je zur Hälfte.
  // Liefert die Indizes in Reihenfolge, je mit Grund ('bal', 'pure', 'mix', 'all').
  FR.cupTopPicks = function (ties, rep, nTop) {
    var n = ties.length;
    if (nTop >= n) return ties.map(function (t, i) { return { i: i, why: 'all' }; });
    var pure = ties.map(function (t) { return (rep[t.h] || 0) + (rep[t.a] || 0); });
    var bal = ties.map(function (t) { return FR.cupTopValue(rep[t.h] || 0, rep[t.a] || 0); });
    var idx = ties.map(function (t, i) { return i; });
    if (nTop === 1) {
      var mp = Math.max.apply(null, pure.concat([1])), mb = Math.max.apply(null, bal.concat([1]));
      var best = idx.slice().sort(function (x, y) { return (pure[y] / mp + bal[y] / mb) - (pure[x] / mp + bal[x] / mb) || x - y; })[0];
      return [{ i: best, why: 'mix' }];
    }
    var byB = idx.slice().sort(function (x, y) { return bal[y] - bal[x] || x - y; }), byP = idx.slice().sort(function (x, y) { return pure[y] - pure[x] || x - y; });
    var out = [], taken = {};
    for (var k = 0; out.length < nTop; k++) {
      var list = k % 2 === 0 ? byB : byP, why = k % 2 === 0 ? 'bal' : 'pure';
      var i = list.filter(function (x) { return !taken[x]; })[0];
      if (i == null) break;
      taken[i] = 1; out.push({ i: i, why: why });
    }
    return out;
  };
  // Landespokale (neue Form): Vorrunde (nur früher) Sa 15:00; bis zum Achtelfinale etwa die Hälfte Sa 14:30, zwei Topspiele (Sa 17:30,
  // So 16:30), der Rest So 14:00; Viertel- und Halbfinale je zur Hälfte Di und Mi 18:00; Finale am Finaltag der Amateure.
  FR.LAND_SLOTS = { vor: ['Sa', '15:00'], sat: ['Sa', '14:30'], sun: ['So', '14:00'], top: [['Sa', '17:30'], ['So', '16:30']], tue: ['Di', '18:00'], wed: ['Mi', '18:00'] };
  // Finaltag der Amateure: alle Landespokal-Endspiele am selben Samstag [Tag, Uhrzeit, Anzahl]
  FR.FINALTAG = { reg: ['Sa', '12:30', 4], top1: ['Sa', '14:00', 2], konf: ['Sa', '16:30', 8], top2: ['Sa', '18:00', 2] };
  function landSlots(name, n) {
    var L = FR.LAND_SLOTS, t = FR.landRoundType(name);
    if (t === 'fin') return [[null, null, 'offen', n]];
    if (name === 'Vorrunde') return [[L.vor[0], L.vor[1], 'konf', n]];
    if (t === 'mw') return [[L.tue[0], L.tue[1], 'konf', Math.ceil(n / 2)], [L.wed[0], L.wed[1], 'konf', Math.floor(n / 2)]].filter(function (x) { return x[3] > 0; });
    var tops = Math.min(2, n), rest = n - tops, sat = Math.round(rest / 2);
    return [[L.sat[0], L.sat[1], 'konf', sat], [L.top[0][0], L.top[0][1], 'top', Math.min(1, tops)], [L.top[1][0], L.top[1][1], 'top', tops - 1], [L.sun[0], L.sun[1], 'konf', rest - sat]].filter(function (x) { return x[3] > 0; });
  }
  FR.cupSlotsFor = function (cup, name, ri, n) {
    if (cup.key === 'dfl' && cup.v >= 4) return scaleSlots(FR.DFL_SLOTS[name] || FR.DFL_SLOTS['3. Runde'], n);
    if (cup.key === 'dfl') { var DS = FR.DFL_SLOTS_OLD; return scaleSlots(/finale/i.test(name) && DS[name] ? DS[name] : n >= 32 ? DS.gross : DS.mittel, n); }
    if (cup.key !== 'dfb' && cup.v >= 2) return landSlots(name, n);
    if (cup.key !== 'dfb' && name === 'Finale') return [[null, null, 'offen', 1]];
    if (name === 'Finale') return cup.key === 'dfb' ? FR.CUP_SLOTS.Finale : [['Sa', ['12:15', '13:30', '14:45', '16:00'][FR.seedOf(cup.key) % 4], 'top', 1]];
    if (cup.key !== 'dfb' && ri === 0 && n <= 8 && n >= 2) return [['Sa', '16:30', 'konf', n - 1], ['Sa', '20:30', 'top', 1]];
    var base = cup.key !== 'dfb' && ri === 0 ? FR.CUP_SLOTS['1. Runde'] : FR.CUP_SLOTS[name] || FR.CUP_SLOTS['2. Runde'];
    return scaleSlots(base, n);
  };
  // Je Runde die beste Zuordnung Spiele -> Termine (ungarische Methode): Topspiele an die Paarungen mit dem meisten
  // Ansehen (beide Vereine zusammen), regional an die kürzeste Anreise, Konferenz ohne Regel. Das DFB- und das
  // DFL-Pokalfinale sind neutral.
  FR.timeCupRound = function (cup, name, ties, rep, ri) {
    if (ri == null) ri = cup.names.indexOf(name);
    var cols = [];
    FR.cupSlotsFor(cup, name, ri, ties.length).forEach(function (s) { for (var i = 0; i < s[3]; i++) cols.push(s); });
    while (cols.length < ties.length) cols.push(cols[cols.length - 1] || ['Sa', '15:30', 'konf', 1]);
    var rnd = FR.rng(FR.seedOf(cup.key + name + ties.map(function (t) { return t.h; }).join('')));
    var nTop = cols.filter(function (s) { return s[2] === 'top'; }).length;
    var topRank = FR.cupTopPicks(ties, rep, nTop).map(function (x) { return x.i; });
    var cost = ties.map(function (t, i) {
      var km = FR.km(t.h, t.a), same = FR.team(t.h).bl && FR.team(t.h).bl === FR.team(t.a).bl;
      var rv = km == null ? 0 : km <= 300 ? 1 - km / 300 + (same ? 0.25 : 0) : -(km - 300) / 100;
      var isTop = topRank.indexOf(i) >= 0 || nTop >= ties.length;
      return cols.map(function (s) {
        var c = rnd() * 0.3;
        if (s[2] === 'top') c += isTop ? -1000 : 1000;
        else if (isTop) c += 1000;
        if (s[2] === 'reg') c -= 5 * rv;
        return c;
      });
    });
    while (cost.length < cols.length) cost.push(cols.map(function () { return 0; }));
    var asg = FR.hungarian(cost);
    ties.forEach(function (t, i) {
      var s = cols[asg[i]];
      t.d = s[0]; t.t = s[1]; t.k = s[2];
      if (name === 'Finale' && (cup.key === 'dfb' || cup.key === 'dfl')) t.n = true; else delete t.n;
    });
  };

  // Warum so terminiert (Pokal): je Spiel Ansehen beider zusammen, Ausgeglichenheit, Anreise, jeweils mit Rang, und warum
  FR.cupWhy = function (season, cup, ri) {
    var r = cup.rounds[ri];
    if (!r) return null;
    var rep = FR.ansehenAt(season.year), ties = r.ties;
    var nTop = ties.filter(function (t) { return t.k === 'top'; }).length;
    var picks = {};
    FR.cupTopPicks(ties, rep, FR.cupSlotsFor(cup, r.name, ri, ties.length).filter(function (s) { return s[2] === 'top'; }).reduce(function (s, x) { return s + x[3]; }, 0))
      .forEach(function (x, n) { picks[x.i] = { why: x.why, n: n + 1 }; });
    var games = ties.map(function (t, i) {
      return { i: i, t: t, kind: t.k || 'konf', pure: (rep[t.h] || 0) + (rep[t.a] || 0), bal: FR.cupTopValue(rep[t.h] || 0, rep[t.a] || 0), km: FR.km(t.h, t.a),
        same: FR.team(t.h).bl && FR.team(t.h).bl === FR.team(t.a).bl, pick: picks[i] || null };
    });
    var rank = function (key, asc) {
      var s = games.slice().sort(function (x, y) { return asc ? (x[key] == null ? 9e9 : x[key]) - (y[key] == null ? 9e9 : y[key]) : y[key] - x[key]; });
      games.forEach(function (g) { g[key + 'Rank'] = s.indexOf(g) + 1; });
    };
    rank('pure'); rank('bal'); rank('km', true);
    return { name: r.name, ri: ri, nTop: nTop, games: games,
      maxPure: Math.max.apply(null, games.map(function (g) { return g.pure; }).concat([1])), maxBal: Math.max.apply(null, games.map(function (g) { return g.bal; }).concat([1])),
      maxKm: Math.max.apply(null, games.map(function (g) { return g.km || 0; }).concat([1])) };
  };

  // ---------- Auslosung ----------
  // DFB-Pokal: stärkste Vereine nach Liga, bei gleicher Liga nach Ansehen
  FR.dfbSort = function (season, teams, rep) {
    rep = rep || FR.ansehenAt(season.year);
    // nach der Vorsaison: Ligahöhe, dann Platz; vor der ersten Saison im Rechner das echte 2025/26. Wer dort nicht in einer
    // Liga bis zur 3. stand, kommt danach, nach Ansehen
    var prev = FR.state.seasons.filter(function (x) { return x.year === season.year - 1; })[0], pl = {};
    if (prev) FR.leaguesOf(prev).forEach(function (l) { if (l.level <= 3) FR.table(prev, l.id).forEach(function (r) { var x = FR.canonIn(season, r.id); pl[x] = Math.min(pl[x] || 999, l.level * 100 + r.pl); }); });
    else {
      var H = (globalThis.window || globalThis).FR_HIST;
      teams.forEach(function (id) {
        var h = H && (H.rows[id] || []).filter(function (r) { return r[0] === season.year - 1; })[0];
        if (h && h[1] <= 3) pl[id] = h[1] * 100 + h[2];
      });
    }
    return teams.slice().sort(function (a, b) { return (pl[a] || 999) - (pl[b] || 999) || (rep[b] || 0) - (rep[a] || 0); });
  };
  // Töpfe der 1. Runde: Profitopf (die besten 32) und Amateurtopf, aus der echten Auslosung, sonst neu berechnet
  FR.dfbPots = function (season, cup) {
    var r = cup.rounds[0], n = cup.teams.length / 2;
    var pots = r && r.ties.length === n ? { pro: r.ties.map(function (t) { return t.a; }), am: r.ties.map(function (t) { return t.h; }) } : null;
    if (!pots) { var all = FR.dfbSort(season, cup.teams); pots = { pro: all.slice(0, n), am: all.slice(n) }; }
    return { pro: FR.dfbSort(season, pots.pro), am: FR.dfbSort(season, pots.am) };
  };
  // Heimrecht. DFB-Pokal bis zum Halbfinale: Amateure (Amateurtopf) werden zuerst gelost, möglichst gegen Profis, und
  // haben Heimrecht; Amateur gegen Amateur und Profi gegen Profi: Zufall. Finale neutral.
  // Landespokale: immer die niedrigere Liga zu Hause (Amateure, dann Oberliga, Regionalliga …), auch im Finale.
  // DFL-Pokal: frei gelost, die niedrigere Liga zu Hause; Finale neutral.
  FR.drawRound = function (season, cup, teams, roundIdx) {
    var rep = FR.ansehenAt(season.year);
    var name = cup.names[roundIdx];
    var rnd = FR.rng(FR.seedOf(season.year + cup.key + roundIdx + ':' + (cup.reroll || 0) + (season.salt ? ':' + season.salt : '')));
    var ties = [], i;
    if (cup.key === 'dfl' && cup.v >= 5) {
      // jetzige Form: komplett zufällig, jeder kann jeden bekommen; wer zuerst gezogen wird, hat Heimrecht. In der
      // 1. Runde spielen nur die Letzten der Rangfolge, die besten haben Freilos.
      var top5 = FR.dflSeeded(cup.teams.length);
      var pool5 = FR.shuffle(roundIdx === 0 ? cup.teams.slice(top5) : teams.slice(), rnd);
      for (i = 0; i + 1 < pool5.length; i += 2) ties.push({ h: pool5[i], a: pool5[i + 1] });
      ties.forEach(function (t) { t.hg = null; t.ag = null; });
      FR.timeCupRound(cup, name, ties, rep, roundIdx);
      var res5 = { name: name, ties: ties };
      if (roundIdx === 0) res5.byes = cup.teams.slice(0, top5);
      return res5;
    } else if (cup.key === 'dfl' && cup.v >= 3 && roundIdx === 1) {
      // 1. Runde: die Sieger der Vorrunde werden zuerst gezogen und je einem der Gesetzten zugelost; der zuerst Gezogene
      // hat Heimrecht, außer der Gesetzte spielt in einer niedrigeren Liga. Bleiben in einem Topf Vereine übrig, spielen sie
      // gegeneinander (bei 96 Teilnehmern nicht der Fall).
      var seeded = {};
      cup.teams.slice(0, FR.dflSeeded(cup.teams.length)).forEach(function (id) { seeded[id] = 1; });
      var potW = FR.shuffle(teams.filter(function (id) { return !seeded[id]; }), rnd), potS = FR.shuffle(teams.filter(function (id) { return seeded[id]; }), rnd);
      var lowFirst = function (x, y) { return FR.levelOf(season, y) > FR.levelOf(season, x) ? { h: y, a: x } : { h: x, a: y }; };
      var m = Math.min(potW.length, potS.length), rest = potW.slice(m).concat(potS.slice(m));
      for (i = 0; i < m; i++) ties.push(lowFirst(potW[i], potS[i]));
      for (i = 0; i + 1 < rest.length; i += 2) ties.push(lowFirst(rest[i], rest[i + 1]));
      ties.forEach(function (t) { t.hg = null; t.ag = null; });
      FR.timeCupRound(cup, name, ties, rep, roundIdx);
      return { name: name, ties: ties };
    } else if (cup.key === 'dfl' && cup.v === 2 && roundIdx <= 1) {
      // frühere Form (cup.v = 2): Vorrunde nur mit den Letzten der Rangfolge; Freilos haben hier die Einsteiger der 1. Runde
      // (die besten kommen erst in der 2. Runde, sie stehen als Freilos der 1. Runde). Gelost wird frei.
      var plan = FR.dflPlan(cup.teams.length), play2, free2;
      if (roundIdx === 0) { play2 = cup.teams.slice(plan.top + plan.r1); free2 = cup.teams.slice(plan.top, plan.top + plan.r1); }
      else { play2 = teams.slice(); free2 = cup.teams.slice(0, plan.top); }
      var pool2 = FR.shuffle(play2, rnd);
      for (i = 0; i + 1 < pool2.length; i += 2) {
        var eh = pool2[i], ea = pool2[i + 1];
        if (FR.levelOf(season, ea) > FR.levelOf(season, eh)) { var ex = eh; eh = ea; ea = ex; }
        ties.push({ h: eh, a: ea });
      }
      ties.forEach(function (t) { t.hg = null; t.ag = null; });
      FR.timeCupRound(cup, name, ties, rep, roundIdx);
      return { name: name, ties: ties, byes: free2 };
    } else if (cup.key === 'dfl' && roundIdx === 0) {
      // erste Runde (Vorrunde, ohne v: 1. Runde): die 64 Letzten, die 32 besten haben Freilos. Gelost wird frei; die
      // niedrigere Liga wird zuerst gezogen und hat Heimrecht (gleiche Liga: wer zuerst gezogen wird).
      var nPlay = 2 * (teams.length - FR.DFL.second), free = teams.slice(0, teams.length - nPlay), pool1 = FR.shuffle(teams.slice(teams.length - nPlay), rnd);
      for (i = 0; i + 1 < pool1.length; i += 2) {
        var dh = pool1[i], da = pool1[i + 1];
        if (FR.levelOf(season, da) > FR.levelOf(season, dh)) { var dx = dh; dh = da; da = dx; }
        ties.push({ h: dh, a: da });
      }
      ties.forEach(function (t) { t.hg = null; t.ag = null; });
      FR.timeCupRound(cup, name, ties, rep, roundIdx);
      return { name: name, ties: ties, byes: free };
    } else if (cup.key === 'dfb' && roundIdx === 0) {
      var sorted = FR.dfbSort(season, teams, rep);
      var potA = FR.shuffle(sorted.slice(0, teams.length / 2), rnd);
      var potB = FR.shuffle(sorted.slice(teams.length / 2), rnd);
      potA.forEach(function (a, k) { ties.push({ h: potB[k], a: a }); });
    } else if (cup.key === 'dfb' && name !== 'Finale') {
      var am = {};
      if (cup.rounds[0]) FR.dfbPots(season, cup).am.forEach(function (id) { am[id] = 1; });
      var ams = FR.shuffle(teams.filter(function (id) { return am[id]; }), rnd), pros = FR.shuffle(teams.filter(function (id) { return !am[id]; }), rnd);
      while (ams.length && pros.length) ties.push({ h: ams.shift(), a: pros.shift() });
      var rest = ams.concat(pros);
      for (i = 0; i + 1 < rest.length; i += 2) ties.push({ h: rest[i], a: rest[i + 1] });
    } else if (roundIdx === 0 && FR.landShort(cup)) {
      // 1. Runde mit Freilosen (früher Vorrunde): die Letzten der Rangfolge (Ligavereine vorn, dann Amateure nach Ansehen) spielen, die anderen haben Freilos
      var k2 = 2 * FR.landShort(cup), byes = teams.slice(0, teams.length - k2), low = FR.shuffle(teams.slice(teams.length - k2), rnd);
      for (i = 0; i + 1 < low.length; i += 2) {
        var vh = low[i], va = low[i + 1];
        if (FR.levelOf(season, va) > FR.levelOf(season, vh)) { var vx = vh; vh = va; va = vx; }
        ties.push({ h: vh, a: va });
      }
      ties.forEach(function (t) { t.hg = null; t.ag = null; });
      FR.timeCupRound(cup, name, ties, rep, roundIdx);
      return { name: name, ties: ties, byes: byes };
    } else {
      var pool = FR.shuffle(teams, rnd);
      for (i = 0; i + 1 < pool.length; i += 2) {
        var h = pool[i], a = pool[i + 1];
        if (cup.key !== 'dfb' && FR.levelOf(season, a) > FR.levelOf(season, h)) { var x = h; h = a; a = x; }
        ties.push({ h: h, a: a });
      }
    }
    ties.forEach(function (t) { t.hg = null; t.ag = null; });
    FR.timeCupRound(cup, name, ties, rep, roundIdx);
    return { name: name, ties: ties };
  };

  // Nächste Runde auslosen, wenn die aktuelle komplett ist
  FR.drawNext = function (season, key) {
    var cup = FR.cupByKey(season, key);
    var last = cup.rounds[cup.rounds.length - 1];
    // ohne Runde: die erste auslosen; sonst erst, wenn die letzte fertig ist
    if (last ? !FR.cupRoundDone(last) || last.name === 'Finale' : cup.teams.length < 2) return false;
    cup.rounds.push(FR.drawRound(season, cup, FR.cupEntrants(cup, cup.rounds.length), cup.rounds.length));
    return true;
  };
  // Titelverteidiger: Sieger desselben Pokals in der Saison davor (im Rechner), sonst null
  FR.cupHolder = function (season, key) {
    var prev = FR.state.seasons.filter(function (x) { return x.year === season.year - 1; })[0], cup = prev && FR.cupByKey(prev, key);
    var c = cup && FR.cupChampion(cup);
    return c ? FR.canonIn(season, c) : null;
  };
  // Landespokale, deren 1. Runde noch nicht gelost ist
  FR.undrawnLand = function (season) { return FR.cupList(season).filter(function (c) { return FR.isLand(c) && !c.rounds.length; }); };
  // Heimrecht prüfen (offene Spiele): DFB-Pokal bis zum Halbfinale Amateurtopf zu Hause gegen Profis, Landespokal
  // immer die niedrigere Liga zu Hause, auch im Finale. Gespielte Spiele bleiben, wie sie sind.
  FR.fixHomeRights = function (season) {
    var n = 0;
    FR.cupList(season).forEach(function (cup) {
      var am = {};
      if (cup.key === 'dfb' && cup.rounds[0]) FR.dfbPots(season, cup).am.forEach(function (id) { am[id] = 1; });
      cup.rounds.forEach(function (r) {
        r.ties.forEach(function (t) {
          if (t.hg != null || t.ag != null) return;
          var swap = cup.key === 'dfb' ? r.name !== 'Finale' && am[t.a] && !am[t.h] : (cup.key !== 'dfl' || (r.name !== 'Finale' && !(cup.v >= 5))) && FR.levelOf(season, t.a) > FR.levelOf(season, t.h);
          if (swap) { var x = t.h; t.h = t.a; t.a = x; n++; }
        });
      });
    });
    return n;
  };
  // Sobald das Halbfinale gespielt ist, steht das Finale. Ändert sich ein Halbfinale, solange im Finale noch nichts
  // eingetragen ist, wird das Finale angepasst (oder wieder weggenommen, wenn ein Halbfinale offen ist).
  FR.syncFinals = function (season) {
    var any = false;
    FR.cupList(season).forEach(function (cup) {
      var n = cup.rounds.length, last = cup.rounds[n - 1];
      if (!last) return;
      if (last.name === 'Halbfinale' && FR.cupRoundDone(last)) { FR.drawNext(season, cup.key); any = true; return; }
      if (last.name !== 'Finale' || n < 2 || cup.rounds[n - 2].name !== 'Halbfinale') return;
      var fin = last.ties[0], hf = cup.rounds[n - 2];
      if (!fin || fin.hg != null || fin.ag != null) return;
      if (!FR.cupRoundDone(hf)) { cup.rounds.pop(); any = true; return; }
      var w = FR.cupEntrants(cup, n - 1);
      if (w.indexOf(fin.h) < 0 || w.indexOf(fin.a) < 0) { cup.rounds[n - 1] = FR.drawRound(season, cup, w, n - 1); any = true; }
    });
    FR.timeFinaltag(season);
    return any;
  };
  // Finaltag der Amateure: alle Landespokal-Endspiele am selben Samstag. Sobald alle feststehen: 4 Topspiele (die
  // attraktivsten, abwechselnd ausgeglichen und nach Ansehen), die ersten zwei um 18:00, die nächsten zwei um 14:00;
  // 4 regional um 12:30 (kürzeste Anreise), der Rest in der Konferenz um 16:30. Bis dahin steht bei den schon bekannten Endspielen „Termin noch offen“.
  FR.finaltagList = function (season) {
    return FR.cupList(season).filter(FR.isLand).map(function (c) {
      var ri = c.rounds.length - 1, r = c.rounds[ri];
      return { cup: c, ri: ri, t: r && r.name === 'Finale' ? r.ties[0] : null };
    });
  };
  FR.timeFinaltag = function (season) {
    var all = FR.finaltagList(season), fins = all.filter(function (x) { return x.t; });
    if (!fins.length) return;
    if (fins.length < all.length) {
      fins.forEach(function (x) { var t = x.t; if (t.hg == null && t.ag == null) { t.d = null; t.t = null; t.k = 'offen'; } });
      season.finaltag = null;
      return;
    }
    // v2: Termine 12:30/14:00/16:30/18:00 (ältere Finaltage werden einmal neu angesetzt)
    var sig = 'v2|' + fins.map(function (x) { return x.cup.key + ':' + x.t.h + '-' + x.t.a; }).join(',');
    if (season.finaltag === sig && fins.every(function (x) { return x.t.k && x.t.k !== 'offen'; })) return;
    season.finaltag = sig;
    var rep = FR.ansehenAt(season.year), ties = fins.map(function (x) { return x.t; }), F = FR.FINALTAG;
    var tops = FR.cupTopPicks(ties, rep, Math.min(F.top1[2] + F.top2[2], ties.length)).map(function (x) { return x.i; });
    var rest = ties.map(function (t, i) { return i; }).filter(function (i) { return tops.indexOf(i) < 0; });
    rest.sort(function (a, b) { var x = FR.km(ties[a].h, ties[a].a), y = FR.km(ties[b].h, ties[b].a); return (x == null ? 9e9 : x) - (y == null ? 9e9 : y) || a - b; });
    var set = function (i, s, k) { ties[i].d = s[0]; ties[i].t = s[1]; ties[i].k = k; };
    tops.forEach(function (i, n) { set(i, n < F.top2[2] ? F.top2 : F.top1, 'top'); });
    rest.forEach(function (i, n) { set(i, n < F.reg[2] ? F.reg : F.konf, n < F.reg[2] ? 'reg' : 'konf'); });
  };

  // Erste Runde neu auslosen, solange noch kein Ergebnis drin ist
  FR.redraw = function (season, key) {
    var cup = FR.cupByKey(season, key);
    var r = cup.rounds[cup.rounds.length - 1];
    if (!r || r.ties.some(function (t) { return t.hg != null; })) return false;
    var teams = FR.cupEntrants(cup, cup.rounds.length - 1);
    cup.reroll = (cup.reroll || 0) + 1;
    cup.rounds[cup.rounds.length - 1] = FR.drawRound(season, cup, teams, cup.rounds.length - 1);
    return true;
  };

  // ---------- Teilnehmer ----------
  function byStrength(season, rep) {
    return function (a, b) { return FR.levelOf(season, a) - FR.levelOf(season, b) || (rep[b] || 0) - (rep[a] || 0); };
  }
  // Landespokal-Teilnehmer (ab 3. Bundesliga abwärts), in Rangfolge: erst alle Vereine aus einer Liga (nach Liga, dann
  // Ansehen), dann die Amateure nach Ansehen. So viele, wie FR.landSize sagt: [Vereine, davon gelost]. Die Gelosten
  // kommen aus den übrigen Amateuren; füllen die Ligavereine schon mehr Plätze, sind es weniger. Gilt für Saisons, die ab dem
  // 01.01.2027 beginnen (cup.feld = 2). Davor (feld = 1, FR.LAND_ALT): überall höchstens 64 mit 16 Gelosten, noch früher bis 128 mit 20.
  FR.LAND_BIG = ['Bayern', 'Baden-Württemberg', 'Hessen', 'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz'];
  FR.LAND_ALT = [64, 16];
  FR.landSize = function (st) { return FR.LAND_BIG.indexOf(st) >= 0 ? [64, 16] : [32, 8]; };
  // Vereine eines Bundeslands, die am Landespokal teilnehmen dürften: alle ab der 3. Bundesliga abwärts
  FR.landPossible = function (season, st) {
    return FR.TEAM_LIST.concat(FR.goneTeams().filter(function (t) { return season.year < FR.goneYear(t.id); })).filter(function (t) { return t.bl === st && FR.levelOf(season, t.id) >= 3; }).length;
  };
  FR.landField = function (season, st, rep, size) {
    var max = size[0];
    var cand = FR.TEAM_LIST.filter(function (t) { return t.bl === st && FR.levelOf(season, t.id) >= 3; }).map(function (t) { return t.id; });
    var inLeague = cand.filter(function (id) { return FR.leagueOf(season, id); }).sort(byStrength(season, rep));
    var ams = cand.filter(function (id) { return !FR.leagueOf(season, id); }).sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
    if (inLeague.length + ams.length <= max) return inLeague.concat(ams);
    var field = inLeague.slice(0, max), free = max - field.length;
    var nRand = Math.min(size[1], free), nRep = free - nRand;
    var byRep = ams.slice(0, nRep);
    var rnd = FR.rng(FR.seedOf(season.year + st + ':los' + (season.salt ? ':' + season.salt : '')));
    var lucky = FR.shuffle(ams.slice(nRep), rnd).slice(0, nRand);
    lucky.sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
    var out = field.concat(byRep, lucky);
    out.lucky = lucky;
    return out;
  };

  FR.dfbField = function (season, prev, rep) {
    var field = [], has = {};
    var add = function (id) { id = id && FR.canonIn(season, id); if (id && FR.TEAMS[id] && !has[id] && field.length < 64) { has[id] = 1; field.push(id); } };
    var pros = season.leagues.BL.teams.concat(season.leagues.BL2.teams);
    if (!prev) {
      // Erste Saison: die Vorsaison ist das echte 2025/26, also das reale Feld 2026/27; freie Plätze (Vereine, die es im
      // Rechner nicht gibt) nach Liga und Ansehen
      ((globalThis.window || globalThis).FR_DFB_2627 || { ids: [] }).ids.forEach(add);
      pros.slice().sort(byStrength(season, rep)).forEach(add);
    } else {
      // Wie in echt zählt die abgelaufene Saison: alle 40 aus der 1. und 2. Bundesliga (auch die Absteiger), die besten 8 der
      // 3. Bundesliga (darunter die Aufsteiger), die 16 Landespokalsieger (keine zweiten Startplätze;
      // ist der Sieger schon dabei, rückt der Finalist nach)
      ['BL', 'BL2', 'BL3'].forEach(function (lid) { FR.table(prev, lid).forEach(function (r) { if (field.length < 48) add(r.id); }); });
      FR.STATES.forEach(function (st) {
        var cup = prev.cups.land && prev.cups.land[st];
        var picks = cup ? [FR.cupChampion(cup), FR.cupFinalist(cup)] : [];
        var need = 1;
        var got = 0;
        picks.forEach(function (id) { if (got < need && id && !has[FR.canonIn(season, id)]) { add(id); got++; } });
        if (got < need) {
          FR.TEAM_LIST.filter(function (t) { return t.bl === st && !has[t.id]; }).map(function (t) { return t.id; })
            .sort(byStrength(season, rep)).slice(0, need - got).forEach(add);
        }
      });
    }
    FR.TEAM_LIST.map(function (t) { return t.id; }).sort(byStrength(season, rep)).forEach(add);
    return field;
  };

  // DFL-Pokal, Rangfolge: genau nach der letzten Saison, erst die Ligahöhe, dann der Platz (erste Saison: die echte
  // Vorsaison), bei Gleichstand das Ansehen. Vereine gleich hoher Ligen stehen so ineinander (1. NO, 1. SW, 2. …).
  FR.dflPlace = function (season, prev, id) {
    if (prev) {
      for (var i = 0, L = FR.leaguesOf(prev); i < L.length; i++) {
        var l = L[i], pl = placeIn(prev, l.id, season)[id];
        if (pl) return [l.level, pl];
      }
      return [9, 99];
    }
    var H = (globalThis.window || globalThis).FR_HIST, r = H && (H.rows[id] || []).filter(function (x) { return x[0] === season.year - 1; })[0];
    return r ? [r[1], r[2]] : [9, 99];
  };
  function placeIn(prev, lid, season) {
    var key = 'dflpl:' + prev.year + ':' + lid;
    return FR.perm(key, function () { var o = {}; FR.table(prev, lid).forEach(function (r) { var x = FR.canonIn(season, r.id); o[x] = Math.min(o[x] || 99, r.pl); }); return o; });
  }
  FR.dflField = function (season, prev, rep) {
    var ids = [], pl = {}, has = {};
    if (season.leagues.BL4 && prev) {
      // seit der 4. Bundesliga: die besten 96 der Vorsaison. Bundesliga bis 4. Bundesliga (80) und die ersten Vier jeder Regionalliga (16);
      // nach der Übergangssaison sind es alle aus der Bundesliga bis zu den beiden 4. Ligen (60 + 36)
      var add = function (id) { id = FR.canonIn(season, id); if (!has[id] && ids.length < 96) { has[id] = 1; ids.push(id); } };
      FR.leaguesOf(prev).forEach(function (l) { if (l.level <= FR.DFL.maxLevel) FR.table(prev, l.id).forEach(function (r) { add(r.id); }); });
      for (var p = 0; ids.length < 96 && p < 18; p++) FR.RGS.forEach(function (lid) { var r = FR.table(prev, lid)[p]; if (r) add(r.id); });
    } else FR.leaguesOf(season).forEach(function (l) {
      // frühere Form: alle, die in der laufenden Saison in der Bundesliga bis zu den 4. Ligen spielen; erste Saison einer neuen
      // Fußballwelt: dazu die vier Vereine jeder Regionalliga mit dem meisten Ansehen
      var t = season.leagues[l.id].teams;
      if (l.level <= FR.DFL.maxLevel) ids = ids.concat(t);
      else if (season.leagues.BL4 && l.level === 5) ids = ids.concat(t.slice().sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); }).slice(0, 4));
    });
    ids.forEach(function (id) { pl[id] = FR.dflPlace(season, prev, id); });
    return ids.sort(function (a, b) {
      // genau nach der letzten Saison: Ligahöhe, dann Platz (Absteiger bleiben vor den Aufsteigern), dann Ansehen
      return pl[a][0] - pl[b][0] || pl[a][1] - pl[b][1] || (rep[b] || 0) - (rep[a] || 0) || (a < b ? -1 : 1);
    });
  };

  // Teilnehmer nach der Liga, aus der sie kommen: seit der 4. Bundesliga die der letzten Saison, vorher die der laufenden.
  // merge: die Regionalligen zu einer Gruppe zusammenfassen
  FR.dflGroups = function (season, cup, merge) {
    var i = FR.state.seasons.indexOf(season), prev = i > 0 ? FR.state.seasons[i - 1] : null, src = season.leagues.BL4 && prev ? prev : season, by = {}, out = [];
    FR.leaguesOf(src).forEach(function (l) { src.leagues[l.id].teams.forEach(function (id) { by[FR.canonIn(season, id)] = by[FR.canonIn(season, id)] || l; }); });
    FR.leaguesOf(src).forEach(function (l) {
      var ids = cup.teams.filter(function (id) { return by[id] === l; }), rg = merge && l.level === 5, g = rg && out.filter(function (x) { return x.rg; })[0];
      if (!ids.length) return;
      if (g) g.ids = g.ids.concat(ids); else out.push({ name: rg ? 'Regionalligen (Top 4)' : l.name, ids: ids, rg: rg });
    });
    return out;
  };

  // Weg in den DFB-Pokal je Verein: {t: liga|sieger|finale|nach, d: Text}. Folgt der Reihenfolge von FR.dfbField.
  FR.dfbVia = function (season) {
    var cup = season.cups.dfb, out = {};
    if (!cup) return out;
    var idx = FR.state.seasons.indexOf(season), prev = idx > 0 ? FR.state.seasons[idx - 1] : null;
    var inField = {};
    cup.teams.forEach(function (id) { inField[id] = 1; });
    // w = der Landespokalsieger, für den der Finalist nachrückt, n = Text dazu
    // o = Reihenfolge in der Liste: Abschluss der Vorsaison (Ligahöhe * 100 + Platz)
    var set = function (id, t, d, n, w, o) { if (inField[id] && !out[id]) out[id] = { t: t, d: d, n: n || '', w: w || '', o: o || 0 }; };
    if (!prev) {
      var R = (globalThis.window || globalThis).FR_DFB_2627 || { ids: [], via: {} };
      var real = {};
      R.ids.forEach(function (id) { real[id] = 1; });
      var H = (globalThis.window || globalThis).FR_HIST;
      cup.teams.forEach(function (id) {
        var v = (R.via || {})[id];
        var h = H && (H.rows[id] || []).filter(function (r) { return r[0] === season.year - 1; })[0];
        var o = h ? h[1] * 100 + h[2] : 0;
        if (v) {
          var part = v[1].split(' – '), m = /^Sieger (.+?) (schon .*dabei)$/.exec(part[1] || '');
          var win = m && FR.TEAM_LIST.filter(function (t) { var nm = FR.nameOf(t.id); return nm === m[1] || nm.slice(-m[1].length - 1) === ' ' + m[1]; })[0];
          return set(id, v[0], part[0], win ? m[2] : part[1], win ? win.id : '', o);
        }
        if (real[id] && h && h[1] <= 2) return set(id, 'liga', (h[1] === 1 ? 'Bundesliga ' : '2. Bundesliga ') + FR.seasonName(season.year - 1) + ', Platz ' + h[2], '', '', o);
        set(id, 'nach', real[id] ? 'reales Teilnehmerfeld' : 'für einen Verein, den es im Rechner nicht gibt');
      });
      return out;
    }
    // Frühere Saisons (ohne cup.f): statt der Absteiger aus der 2. Bundesliga waren mehr Vereine aus der 3. Bundesliga dabei
    var n = 0, now = season.leagues.BL.teams.concat(season.leagues.BL2.teams);
    FR.leaguesOf(prev).filter(function (l) { return l.level <= 3; }).forEach(function (l) {
      FR.table(prev, l.id).forEach(function (r) {
        var rid = FR.canonIn(season, r.id);
        if (n >= 48 || !inField[rid] || (l.level < 3 && !cup.f && now.indexOf(rid) < 0)) return;
        set(rid, 'liga', l.name + ' ' + prev.name + ', Platz ' + r.pl, '', '', l.level * 100 + r.pl); n++;
      });
    });
    FR.STATES.forEach(function (st) {
      var lc = prev.cups.land && prev.cups.land[st];
      if (!lc) return;
      var champ = FR.cupChampion(lc), fin = FR.cupFinalist(lc), got = 0;
      champ = champ && FR.canonIn(season, champ); fin = fin && FR.canonIn(season, fin);
      [champ, fin].forEach(function (id) {
        if (got >= 1 || !id || !inField[id] || out[id]) return;
        if (id === champ) set(id, 'sieger', st);
        else set(id, 'finale', st, 'schon dabei', champ);
        got++;
      });
    });
    cup.teams.forEach(function (id) { set(id, 'nach', 'freier Platz, nach Liga und Ansehen'); });
    return out;
  };

  // Laufende Saison auf das richtige Teilnehmerfeld bringen: Wer nicht hineingehört, macht in der 1. Runde Platz für den, der
  // fehlt. Nur in Spielen ohne Ergebnis und solange die 2. Runde nicht gelost cup.f: 3 = Feld und Töpfe stimmen, 1 = zum Teil
  // (2 = Feld stimmt, Töpfe noch nach der neuen Liga).
  FR.fixDfbField = function (season, prev) {
    var cup = season.cups.dfb;
    if (!cup || cup.f === 3 || season.status === 'closed' || cup.rounds.length !== 1) return 0;
    var rep = FR.ansehenAt(season.year), want = FR.dfbField(season, prev, rep), ties = cup.rounds[0].ties, n = 0;
    var missing = FR.dfbSort(season, want.filter(function (id) { return cup.teams.indexOf(id) < 0; }), rep);
    cup.teams.filter(function (id) { return want.indexOf(id) < 0; }).forEach(function (out) {
      var t = ties.filter(function (x) { return x.h === out || x.a === out; })[0];
      if (!missing.length || !t || t.hg != null || t.ag != null) return;
      var id = missing.shift();
      if (t.h === out) t.h = id; else t.a = id;
      cup.teams[cup.teams.indexOf(out)] = id;
      n++;
    });
    // Töpfe: wer im falschen steht, tauscht mit einem Verein aus dem anderen (im Spiel steht der Amateurtopf vorn)
    var pro = {}, wrongAm = [], wrongPro = [];
    FR.dfbSort(season, cup.teams, rep).slice(0, cup.teams.length / 2).forEach(function (id) { pro[id] = 1; });
    var bad = function () { return ties.filter(function (t) { return pro[t.h] || !pro[t.a]; }).length; };
    ties.forEach(function (t) {
      if (t.hg != null || t.ag != null) return;
      if (pro[t.h]) wrongAm.push(t);
      if (!pro[t.a]) wrongPro.push(t);
    });
    for (var k = 0; k < Math.min(wrongAm.length, wrongPro.length); k++) { var x = wrongAm[k].h; wrongAm[k].h = wrongPro[k].a; wrongPro[k].a = x; n++; }
    if (!missing.length && !bad()) cup.f = 3; else if (n) cup.f = cup.f || 1;
    // ist noch gar nichts gespielt, die Anstoßzeiten mit den neuen Paarungen verteilen
    if (n && ties.every(function (t) { return t.hg == null && t.ag == null; })) FR.timeCupRound(cup, cup.rounds[0].name, ties, rep, 0);
    return n;
  };

  // Zum Saisonstart stehen nur die Teilnehmer fest; die 1. Runde lost der Nutzer aus (FR.drawNext)
  FR.setupCups = function (season, prev, rep, cal) {
    var dfbTeams = FR.dfbField(season, prev, rep);
    season.cups.dfb = { key: 'dfb', name: 'DFB-Pokal', f: 3, teams: dfbTeams, names: DFB_ROUNDS.slice(),
      weeks: cal.dfb.slice(), rounds: [] };
    if (cal.dfl && cal.dfl.length === DFL_ROUNDS.length) {
      var dflTeams = FR.dflField(season, prev, rep);
      season.cups.dfl = { key: 'dfl', name: 'DFL-Pokal', v: 5, teams: dflTeams, names: DFL_ROUNDS.slice(), weeks: cal.dfl.slice(), rounds: [] };
    }
    season.cups.land = {};
    FR.STATES.forEach(function (st) {
      var teams = FR.landField(season, st, rep, FR.landSize(st));
      if (teams.length < 2) return;
      var names = FR.landNames(teams.length);
      // Wochen: die Wochenend-Runden auf die letzten Landespokal-Wochenenden, Viertel-/Halbfinale unter der Woche, Finale am Finaltag
      var we = names.filter(function (n) { return FR.landRoundType(n) === 'we'; }).length, wi = Math.max(0, cal.landWE.length - we);
      var weeks = names.map(function (n) {
        var t = FR.landRoundType(n);
        return t === 'fin' ? cal.landFin : t === 'mw' ? cal.landMW[n === 'Viertelfinale' ? 0 : 1] : cal.landWE[Math.min(wi++, cal.landWE.length - 1)];
      });
      var cup = { key: st, name: 'Landespokal ' + st, v: 2, teams: teams, names: names, weeks: weeks, rounds: [], feld: 2 };
      // Gelost ins Teilnehmerfeld (große Länder): merken für die Teilnehmerliste
      if (teams.lucky) cup.lucky = teams.lucky.slice();
      season.cups.land[st] = cup;
    });
  };

  // Laufende Saison einmal auf die Regeln der Landespokale vom 29.12.2026 bringen (höchstens 64 Vereine, 16 Geloste, keine
  // Vorrunde; Kennung cup.feld = 1). Nur Pokale ohne Ergebnis: war schon gelost, wird die Auslosung verworfen und der
  // Nutzer lost neu. Pokale mit Ergebnissen bleiben, wie sie sind. Gibt die Zahl der umgestellten Pokale zurück.
  FR.refreshLand = function (season) {
    var rep = null, n = 0;
    if (!season || season.status === 'closed') return 0;
    FR.cupList(season).filter(FR.isLand).forEach(function (cup) {
      if (cup.feld || !(cup.v >= 2)) return;
      if (cup.rounds.some(function (r) { return r.ties.some(function (t) { return t.hg != null || t.ag != null; }); })) return;
      rep = rep || FR.ansehenAt(season.year);
      var teams = FR.landField(season, cup.key, rep, FR.LAND_ALT);
      if (teams.length < 2) return;
      var names = FR.landNames(teams.length);
      if (names.length > cup.weeks.length) return;
      cup.weeks = cup.weeks.slice(-names.length); // die Wochen zählen vom Finale aus, vorn fällt höchstens eine weg
      cup.teams = teams.slice();
      cup.names = names;
      cup.rounds = [];
      if (teams.lucky) cup.lucky = teams.lucky.slice(); else delete cup.lucky;
      cup.feld = 1;
      n++;
    });
    return n;
  };

  // Wie weit kam ein Verein? Für Ansehen und Statistik.
  FR.cupReach = function (cup) {
    var reach = {};
    cup.rounds.forEach(function (r, i) {
      r.ties.forEach(function (t) { reach[t.h] = r.name; reach[t.a] = r.name; });
    });
    var champ = FR.cupChampion(cup);
    if (champ) reach[champ] = 'Sieger';
    return reach;
  };
})(globalThis.FR = globalThis.FR || {});
