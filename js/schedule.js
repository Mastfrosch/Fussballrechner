/* Fußballrechner – Spielplan: Hin- und Rückrunde, Spieltagstermine, Anstoßzeiten. */
(function (FR) {
  'use strict';

  // Spielplan nach dem Kreisverfahren. Liefert Runden als Listen von [heim, gast].
  FR.roundRobin = function (teams, seed) {
    var rnd = FR.rng(seed);
    var arr = FR.shuffle(teams, rnd);
    if (arr.length % 2) arr.push(null);
    var n = arr.length, rounds = [];
    for (var r = 0; r < n - 1; r++) {
      var games = [];
      for (var i = 0; i < n / 2; i++) {
        var a = arr[i], b = arr[n - 1 - i];
        if (a == null || b == null) continue;
        var homeA = i === 0 ? r % 2 === 0 : (r + i) % 2 === 0;
        games.push(homeA ? [a, b] : [b, a]);
      }
      rounds.push(games);
      arr.splice(1, 0, arr.pop());
    }
    var back = rounds.map(function (g) { return g.map(function (p) { return [p[1], p[0]]; }); });
    return rounds.concat(back);
  };

  // Freitage der Spieltage einer Liga in der Saison, die im Jahr y beginnt.
  FR.matchdayFridays = function (lid, y) {
    var l = FR.L[lid];
    var days = (l.size - 1) * 2, half = days / 2;
    var f0 = FR.firstWeekday(y, 8, 7, 5);
    var start = l.level <= 2 ? FR.addDays(f0, 7) : f0;
    var backStart = FR.firstWeekday(y + 1, 1, 8, 5);
    var finalFri = FR.addDays(backStart, 18 * 7);
    var out = [];
    for (var i = 0; i < half; i++) out.push(FR.addDays(start, i * 7));
    var firstBack = FR.addDays(finalFri, -(half - 1) * 7);
    for (var j = 0; j < half; j++) out.push(FR.addDays(firstBack, j * 7));
    return out;
  };
  FR.seasonFinalFriday = function (y) { return FR.addDays(FR.firstWeekday(y + 1, 1, 8, 5), 18 * 7); };

  // Anstoßzeiten eines Spieltags nach Attraktivität vergeben.
  FR.assignSlots = function (lid, games, friday, last, rep) {
    var cfg = FR.slotsFor(lid);
    var score = function (g) {
      var s = (rep[g[0]] || 0) + (rep[g[1]] || 0);
      if (FR.team(g[0]).bl && FR.team(g[0]).bl === FR.team(g[1]).bl) s *= 1.15;
      return s;
    };
    var order = games.map(function (g, i) { return { i: i, s: score(g) }; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; });
    var out = new Array(games.length);
    order.forEach(function (o, k) {
      var slot = last ? cfg.final : (cfg.normal[k] || cfg.normal[cfg.normal.length - 1]);
      out[o.i] = [FR.addDays(friday, slot[0]), slot[1]];
    });
    return out;
  };

  // Kompletter Ligaspielplan: Liste von Spieltagen, je Spiel [h, a, hg, ag, datum, zeit].
  FR.buildLeagueSchedule = function (lid, teams, y, rep) {
    var rounds = FR.roundRobin(teams, FR.seedOf(lid + y));
    var fridays = FR.matchdayFridays(lid, y);
    var l = FR.L[lid];
    var lastCount = l.level <= 3 ? 2 : 1;
    return rounds.map(function (games, md) {
      var last = md >= rounds.length - lastCount;
      var slots = FR.assignSlots(lid, games, fridays[md], last, rep);
      return games.map(function (g, i) { return [g[0], g[1], null, null, slots[i][0], slots[i][1]]; });
    });
  };

  // Pokaltermine
  FR.CUP_DATES = function (y) {
    var tue = function (yy, m, d) { return FR.firstWeekday(yy, m, d, 2); };
    var wed = function (yy, m, d) { return FR.firstWeekday(yy, m, d, 3); };
    var finalSat = FR.addDays(FR.seasonFinalFriday(y), 8);
    return {
      dfb: { r1: FR.firstWeekday(y, 8, 7, 5), r2: tue(y, 10, 27), af: tue(y, 12, 1), vf: tue(y + 1, 2, 2), hf: tue(y + 1, 4, 20), final: finalSat },
      land: [wed(y, 8, 19), wed(y, 9, 16), wed(y, 10, 14), wed(y, 11, 11), wed(y + 1, 4, 7), finalSat]
    };
  };
})(globalThis.FR = globalThis.FR || {});
