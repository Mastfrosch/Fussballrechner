/* Fußballrechner – Ansehen: aus realer Vorgeschichte und den gespielten Saisons.
   Eine Saison zählt erst, wenn sie abgeschlossen und die nächste gestartet ist. */
(function (FR) {
  'use strict';
  var A = FR.ANSEHEN;
  var memo = {}, seasonMemo = {};
  FR.version = 0;
  FR.invalidate = function () { FR.version++; memo = {}; seasonMemo = {}; if (FR.statsReset) FR.statsReset(); };

  FR.leaguePoints = function (level, pl, n) {
    var base = A.base[level] || 2;
    if (pl == null || !n) return { pts: base * 0.85, champ: 0 };
    var f = n > 1 ? 0.7 + 0.6 * (n - pl) / (n - 1) : 1;
    var champ = pl === 1 ? (A.champion[level] || 0) : 0;
    return { pts: base * f + champ, champ: champ };
  };
  FR.weightFor = function (age) {
    if (age < 1) return 0;
    if (age <= A.window) return Math.pow(A.decay, age - 1);
    return A.tradition;
  };

  var DFB_PTS = { '1. Runde': A.dfb.r1, '2. Runde': A.dfb.r2, 'Achtelfinale': A.dfb.af, 'Viertelfinale': A.dfb.vf,
    'Halbfinale': A.dfb.hf, 'Finale': A.dfb.final, 'Sieger': A.dfb.win };
  var LAND_PTS = { 'Halbfinale': A.land.hf, 'Finale': A.land.final, 'Sieger': A.land.win };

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
        var p = FR.leaguePoints(l.level, r.pl, tab.length);
        push(r.id, { year: season.year, kind: 'liga', label: l.name + ', Platz ' + r.pl + (r.pl === 1 ? ' (Meister)' : ''), pts: p.pts });
      });
    });
    FR.TEAM_LIST.forEach(function (t) {
      if (!inLeague[t.id]) push(t.id, { year: season.year, kind: 'liga', label: 'Amateurliga', pts: FR.leaguePoints(FR.AMATEUR_LEVEL, null, 0).pts });
    });
    FR.cupList(season).forEach(function (cup) {
      var reach = FR.cupReach(cup);
      var table = cup.key === 'dfb' ? DFB_PTS : LAND_PTS;
      Object.keys(reach).forEach(function (id) {
        var pts = table[reach[id]];
        if (pts) push(id, { year: season.year, kind: cup.key === 'dfb' ? 'dfb' : 'land', label: cup.name + ': ' + reach[id], pts: pts });
      });
    });
    seasonMemo[season.year] = out;
    return out;
  }

  function historyLines(id) {
    var H = (globalThis.window || globalThis).FR_HIST;
    var rows = H && H.rows[id];
    if (!rows) return [];
    return rows.map(function (r) {
      var p = FR.leaguePoints(r[1], r[2], r[3]);
      return { year: r[0], kind: 'liga', real: true, label: (H.ligas[r[4]] || 'Liga') + ', Platz ' + r[2], pts: p.pts };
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
    lines.forEach(function (l) { l.age = refYear - l.year; l.w = FR.weightFor(l.age); l.val = l.pts * l.w; });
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
        v += FR.leaguePoints(r[1], r[2], r[3]).pts * FR.weightFor(refYear - r[0]);
      });
      seasons.forEach(function (map, i) {
        var w = FR.weightFor(refYear - closed[i].year);
        (map[t.id] || []).forEach(function (l) { v += l.pts * w; });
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
