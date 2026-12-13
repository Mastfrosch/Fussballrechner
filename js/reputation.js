/* Fußballrechner – Ansehen: Punkte je Saison nach Ligahöhe und Platz, real ab 2000/01 und im Rechner.
   Gewicht: Saisons 1–5 ×2, 6–10 ×1,5, 11–20 ×1, danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr bleibt nur für
   Ligahöhe 1–3, DFB-Pokal-Finale/-Sieg und Landespokal-Sieg der Grundwert 0,25, alles andere zählt 0.
   Eine Saison zählt erst, wenn sie abgeschlossen und die nächste gestartet ist. */
(function (FR) {
  'use strict';
  var A = FR.ANSEHEN;
  var memo = {}, seasonMemo = {};
  FR.version = 0;
  FR.invalidate = function () { FR.version++; memo = {}; seasonMemo = {}; if (FR.statsReset) FR.statsReset(); };

  // Punkte einer Saison nach Ligahöhe und Platz
  FR.leaguePoints = function (level, pl, n) {
    var r = A.levels[level] || [1, 1];
    if (pl == null || !n) return { pts: A.pool };
    var f = n > 1 ? (pl - 1) / (n - 1) : 0;
    return { pts: Math.round((r[0] - (r[0] - r[1]) * f) * 10) / 10 };
  };
  // Gewicht nach Alter (1 = letzte abgeschlossene Saison)
  // keep: Saison bleibt mit Grundwert erhalten (Ligahöhe 1–3, DFB-Pokal-Finale oder -Sieg)
  FR.weightFor = function (age, keep) {
    if (age < 1) return 0;
    for (var i = 0; i < A.weights.length; i++) if (age <= A.weights[i][0]) return A.weights[i][1];
    if (age >= A.floorFrom) return keep ? A.floor : 0;
    var last = A.weights[A.weights.length - 1];
    return Math.max(A.floor, Math.round((last[1] - A.fade * (age - last[0])) * 100) / 100);
  };

  // Punkte-Zeilen einer abgeschlossenen Saison je Verein
  function seasonLines(season) {
    if (seasonMemo[season.year]) return seasonMemo[season.year];
    var out = {};
    var push = function (id, line) { (out[id] || (out[id] = [])).push(line); };
    var inLeague = {};
    FR.LEAGUES.forEach(function (l) {
      var tab = FR.table(season, l.id);
      tab.forEach(function (r) {
        inLeague[r.id] = 1;
        push(r.id, { year: season.year, kind: 'liga', keep: l.level <= A.keepLevel, label: l.name + ' (' + l.level + '), ' + r.pl + '. Platz', pts: FR.leaguePoints(l.level, r.pl, tab.length).pts });
      });
    });
    FR.TEAM_LIST.forEach(function (t) {
      if (!inLeague[t.id]) push(t.id, { year: season.year, kind: 'liga', label: 'Amateurliga (' + FR.AMATEUR_LEVEL + ')', pts: A.pool });
    });
    FR.cupList(season).forEach(function (cup) {
      var reach = FR.cupReach(cup);
      var table = cup.key === 'dfb' ? A.dfb : A.land;
      Object.keys(reach).forEach(function (id) {
        var pts = table[reach[id]];
        if (pts) push(id, { year: season.year, kind: cup.key === 'dfb' ? 'dfb' : 'land', keep: (cup.key === 'dfb' ? A.keepDfb : A.keepLand).indexOf(reach[id]) >= 0, label: cup.name + ': ' + reach[id], pts: pts });
      });
    });
    seasonMemo[season.year] = out;
    return out;
  }

  // Reale Ligahistorie eines Vereins ab 2000/01: [{year, level, pl, n, liga}] (neueste zuerst)
  FR.realHistory = function (id) {
    var H = (globalThis.window || globalThis).FR_HIST;
    var rows = H && H.rows[id];
    if (!rows) return [];
    return rows.map(function (r) { return { year: r[0], level: r[1], pl: r[2], n: r[3], liga: H.ligas[r[4]] || 'Liga' }; })
      .sort(function (a, b) { return b.year - a.year; });
  };
  function historyLines(id) {
    return FR.realHistory(id).map(function (r) {
      return { year: r.year, kind: 'liga', real: true, keep: r.level <= A.keepLevel, label: r.liga + ' (' + r.level + '), ' + r.pl + '. Platz', pts: FR.leaguePoints(r.level, r.pl, r.n).pts };
    });
  }

  var extraSeason = null;
  function closedSeasons(refYear) {
    var st = FR.state;
    if (!st) return [];
    return st.seasons.filter(function (s) { return (s.status === 'closed' || s === extraSeason) && s.year < refYear; });
  }
  // Vorschau: Ansehen, als wäre die laufende (fertige) Saison schon abgeschlossen
  FR.ansehenPreview = function (season) {
    extraSeason = season;
    var key = (season.year + 1) + ':' + FR.version;
    delete memo[key];
    var out = FR.ansehenAt(season.year + 1);
    delete memo[key];
    extraSeason = null;
    return out;
  };

  // Detaillierte Zeilen eines Vereins mit Gewicht
  FR.ansehenLines = function (id, refYear) {
    var lines = historyLines(id).filter(function (l) { return l.year < refYear; });
    closedSeasons(refYear).forEach(function (s) { (seasonLines(s)[id] || []).forEach(function (l) { lines.push(l); }); });
    lines.forEach(function (l) { l.age = refYear - l.year; l.w = FR.weightFor(l.age, l.keep); l.val = l.pts * l.w; });
    lines.sort(function (a, b) { return b.year - a.year || b.pts - a.pts; });
    return lines;
  };
  FR.ansehenOf = function (id, refYear) {
    return FR.ansehenLines(id, refYear).reduce(function (s, l) { return s + l.val; }, 0);
  };

  // Ansehen aller Vereine zum Beginn der Saison refYear
  FR.ansehenAt = function (refYear) {
    if (refYear == null) refYear = FR.state ? FR.current(FR.state).year : 2026;
    var key = refYear + ':' + FR.version;
    if (memo[key]) return memo[key];
    var out = {};
    var H = (globalThis.window || globalThis).FR_HIST;
    var seasons = closedSeasons(refYear).map(seasonLines);
    var closed = closedSeasons(refYear);
    FR.TEAM_LIST.forEach(function (t) {
      var v = 0;
      var rows = H && H.rows[t.id];
      if (rows) rows.forEach(function (r) {
        if (r[0] >= refYear) return;
        v += FR.leaguePoints(r[1], r[2], r[3]).pts * FR.weightFor(refYear - r[0], r[1] <= A.keepLevel);
      });
      seasons.forEach(function (map, i) {
        var age = refYear - closed[i].year;
        (map[t.id] || []).forEach(function (l) { v += l.pts * FR.weightFor(age, l.keep); });
      });
      out[t.id] = v;
    });
    memo[key] = out;
    return out;
  };

  // Rangliste
  FR.ansehenRanking = function (refYear) {
    var rep = FR.ansehenAt(refYear);
    return FR.TEAM_LIST.map(function (t) { return { id: t.id, v: rep[t.id] || 0 }; })
      .sort(function (a, b) { return b.v - a.v || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); })
      .map(function (r, i) { r.rank = i + 1; return r; });
  };
})(globalThis.FR = globalThis.FR || {});
