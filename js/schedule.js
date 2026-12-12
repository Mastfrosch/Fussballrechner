/* Fußballrechner – Spielplan: Hin- und Rückrunde, Spielwochen, Anstoßzeiten. Keine Kalenderdaten:
   Die Saison ist eine Folge von Spielwochen (Wochenende oder unter der Woche). */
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
        // Heimrecht wechselt mit jeder Runde. Wer die Seite wechselt, hat einmal zwei Heim- oder Auswärtsspiele hintereinander.
        var homeA = r % 2 === 0;
        games.push(homeA ? [a, b] : [b, a]);
      }
      rounds.push(games);
      arr.splice(1, 0, arr.pop());
    }
    var back = rounds.map(function (g) { return g.map(function (p) { return [p[1], p[0]]; }); });
    return rounds.concat(back);
  };

  // Reihenfolge der Wochentage innerhalb einer Spielwoche
  FR.WD_ORDER = { Di: 1, Mi: 2, Do: 3, Fr: 4, Sa: 5, So: 6, Mo: 7 };
  FR.WD_LONG = { Di: 'Dienstag', Mi: 'Mittwoch', Do: 'Donnerstag', Fr: 'Freitag', Sa: 'Samstag', So: 'Sonntag', Mo: 'Montag' };
  var WEEKEND = ['Fr', 'Sa', 'So', 'Mo'];
  FR.byKickoff = function (a, b) {
    return (FR.WD_ORDER[a.wd] || 9) - (FR.WD_ORDER[b.wd] || 9) || (a.time < b.time ? -1 : a.time > b.time ? 1 : 0);
  };

  // ---------- Saisonablauf ----------
  // 42 Wochenenden. Am 4. Wochenende ist die 1. Runde im DFB-Pokal, dann starten die Bundesliga.
  // Die 3. Bundesliga, 4. Ligen und Regionalligen haben dann schon 3 Spieltage, die 2. Bundesliga 2.
  // Alle Ligen haben ihren letzten Spieltag am 42. Wochenende. Wer weniger Spieltage hat, ist dazwischen ab und zu spielfrei.
  FR.CAL = {
    weekends: 42,
    cupWeekend: 4,
    start: { BL: 5, BL2: 2, BL3: 1, L4NO: 1, L4SW: 1, RGN: 1, RGNO: 1, RGW: 1, RGS: 1 },
    // Pokalwochen unter der Woche: [nach Wochenende, Wettbewerb]
    midweeks: [[7, 'land'], [11, 'dfb'], [14, 'land'], [18, 'dfb'], [22, 'land'], [27, 'dfb'], [31, 'land'], [35, 'dfb'], [38, 'land']]
  };

  // Liefert {weeks:[{type,label}], leagues:{lid:[Woche je Spieltag]}, dfb:[Woche je Runde], land:[6 Wochen], rel:[Hin, Rück]}
  // landRounds: Runden des größten Landespokals; unbenutzte Landespokal-Wochen fallen weg.
  FR.buildCalendar = function (landRounds) {
    var C = FR.CAL, weeks = [], weIdx = {}, dfb = [], land = [];
    var landMw = C.midweeks.filter(function (m) { return m[1] === 'land'; });
    var useLand = landMw.slice(Math.max(0, landMw.length - Math.max(0, (landRounds || 4) - 1)));
    for (var w = 1; w <= C.weekends; w++) {
      weIdx[w] = weeks.length;
      if (w === C.cupWeekend) { dfb.push(weeks.length); weeks.push({ type: 'WE', label: 'Pokalwochenende' }); }
      else weeks.push({ type: 'WE' });
      C.midweeks.forEach(function (m) {
        if (m[0] !== w || (m[1] === 'land' && useLand.indexOf(m) < 0)) return;
        (m[1] === 'dfb' ? dfb : land).push(weeks.length);
        weeks.push({ type: 'MW', label: m[1] === 'dfb' ? 'DFB-Pokal' : 'Landespokale' });
      });
    }
    var rel = [weeks.length, weeks.length + 1];
    weeks.push({ type: 'MW', label: 'Relegation' });
    weeks.push({ type: 'WE', label: 'Relegation' });
    var fin = weeks.length;
    weeks.push({ type: 'WE', label: 'Pokalfinals' });
    dfb.push(fin); land.push(fin);

    var leagues = {};
    FR.LEAGUES.forEach(function (l) {
      var days = (l.size - 1) * 2;
      var avail = [];
      for (var w = C.start[l.id] || 1; w <= C.weekends; w++) if (w !== C.cupWeekend) avail.push(w);
      var pauses = avail.length - days, skip = {};
      if (pauses > 0) {
        // spielfreie Wochenenden gleichmäßig verteilen, nicht am Anfang und nicht in den letzten Wochen
        var lo = 3, hi = avail.length - 5;
        for (var i = 0; i < pauses; i++) skip[avail[lo + Math.floor((i + 0.5) * (hi - lo) / pauses)]] = true;
      }
      var list = avail.filter(function (w) { return !skip[w]; }).slice(-days);
      leagues[l.id] = list.map(function (w) { return weIdx[w]; });
    });
    return { weeks: weeks, leagues: leagues, dfb: dfb, land: land, rel: rel };
  };

  // Anstoßzeiten eines Spieltags nach Attraktivität vergeben: [Wochentag, Uhrzeit]
  FR.assignSlots = function (lid, games, last, rep) {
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
      out[o.i] = [WEEKEND[slot[0]], slot[1]];
    });
    return out;
  };

  // Kompletter Ligaspielplan: Liste von Spieltagen, je Spiel [h, a, hg, ag, wochentag, zeit].
  FR.buildLeagueSchedule = function (lid, teams, y, rep) {
    var rounds = FR.roundRobin(teams, FR.seedOf(lid + y));
    var l = FR.L[lid];
    var lastCount = l.level <= 3 ? 2 : 1;
    return rounds.map(function (games, md) {
      var last = md >= rounds.length - lastCount;
      var slots = FR.assignSlots(lid, games, last, rep);
      return games.map(function (g, i) { return [g[0], g[1], null, null, slots[i][0], slots[i][1]]; });
    });
  };
  FR.weekendSlot = function (offset) { return WEEKEND[offset] || 'Sa'; };
})(globalThis.FR = globalThis.FR || {});
