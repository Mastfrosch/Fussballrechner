/* Fußballrechner – Ansehen: Punkte je Saison nach Ligahöhe und Platz, real ab 2000/01 und im Rechner.
   Dazu reale Titel: DFB- und FDGB-Pokal-Endspiele (wie im Rechner), Landespokalsiege und Deutsche Meister vor 2000/01.
   Gewicht: Saisons 1–5 ×2, 6–10 ×1,5, 11–20 ×1, danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr bleibt nur für
   Ligahöhe 1–3, DFB-Pokal-Finale/-Sieg und Landespokal-Sieg der Grundwert 0,25, alles andere zählt 0.
   Eine Saison zählt erst, wenn sie abgeschlossen und die nächste gestartet ist. */
(function (FR) {
  'use strict';
  var A = FR.ANSEHEN;
  var memo = {}, seasonMemo = {};
  FR.version = 0;
  FR.invalidate = function () {
    if (FR.state !== permState) { permState = FR.state; FR.permGen++; perm = {}; }
    FR.version++; memo = {}; seasonMemo = {}; if (FR.statsReset) FR.statsReset();
  };
  // Dauerhafter Zwischenspeicher für abgeschlossene Saisons. Die ändern sich nicht mehr, deshalb gilt er,
  // bis sich die Menge der abgeschlossenen Saisons ändert (neue Saison, Saisonwechsel zurück, anderer Spielstand).
  var perm = {}, permState = null;
  FR.permGen = 0;
  FR.perm = function (key, fn) { if (!(key in perm)) perm[key] = fn(); return perm[key]; };
  FR.invalidateAll = function () { FR.permGen++; perm = {}; FR.invalidate(); };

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
    if (season.status === 'closed') return FR.perm('lines:' + season.year, function () { return buildLines(season); });
    if (!seasonMemo[season.year]) seasonMemo[season.year] = buildLines(season);
    return seasonMemo[season.year];
  }
  function buildLines(season) {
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
  // Reale Titel und Endspiele eines Vereins (DFB-Pokal, FDGB-Pokal, Deutscher Meister, Landespokale)
  var realMemo = {};
  FR.REAL = function () { return (globalThis.window || globalThis).FR_REAL || { dfb: [], fdgb: [], meister: [], land: {} }; };
  FR.realTitles = function (id) {
    if (realMemo[id]) return realMemo[id];
    var R = FR.REAL();
    var t = { dm: [], dfb: [], dfbFinal: [], fdgb: [], fdgbFinal: [], land: [] };
    R.meister.forEach(function (m) { if (m[3] === id) t.dm.push({ y: m[0], sn: m[1], as: m[2], bl: m[4] === 'bl' }); });
    R.dfb.forEach(function (f) {
      if (f[3] === id) t.dfb.push({ y: f[0], sn: f[1], as: f[2] });
      if (f[6] === id && !f[7]) t.dfbFinal.push({ y: f[0], sn: f[1], as: f[5] });
    });
    R.fdgb.forEach(function (f) {
      if (f[3] === id) t.fdgb.push({ y: f[0], sn: f[1], as: f[2] });
      if (f[6] === id) t.fdgbFinal.push({ y: f[0], sn: f[1], as: f[5] });
    });
    (R.land[id] || []).forEach(function (l) { t.land.push({ y: l[1], sn: FR.seasonName(l[1] - 1), assoc: l[0] }); });
    realMemo[id] = t;
    return t;
  };
  // Ansehen-Zeilen der realen Titel: Jahr = Beginn der Spielzeit. Deutsche Meister zählen nur vor 2000/01,
  // danach steckt der Titel schon in der realen Ligahistorie.
  function titleLines(id) {
    var t = FR.realTitles(id), out = [];
    var add = function (x, kind, keep, label, pts) { out.push({ year: x.y - 1, sn: x.sn, kind: kind, real: true, keep: keep, label: label, pts: pts }); };
    t.dm.forEach(function (x) { if (x.y - 1 < 2000) add(x, 'liga', true, 'Deutscher Meister (1)', FR.leaguePoints(1, 1, 18).pts); });
    t.dfb.forEach(function (x) { add(x, 'dfb', true, 'DFB-Pokal: Sieger', A.dfb.Sieger); });
    t.dfbFinal.forEach(function (x) { add(x, 'dfb', true, 'DFB-Pokal: Finale', A.dfb.Finale); });
    t.fdgb.forEach(function (x) { add(x, 'dfb', true, 'FDGB-Pokal: Sieger', A.dfb.Sieger); });
    t.fdgbFinal.forEach(function (x) { add(x, 'dfb', true, 'FDGB-Pokal: Finale', A.dfb.Finale); });
    t.land.forEach(function (x) { add(x, 'land', A.keepLand.indexOf('Sieger') >= 0, 'Landespokal ' + x.assoc + ': Sieger', A.land.Sieger); });
    return out;
  }
  var titleMemo = {};
  function titleLinesStatic(id) { return titleMemo[id] || (titleMemo[id] = titleLines(id)); }
  function historyLines(id) {
    return FR.realHistory(id).map(function (r) {
      return { year: r.year, kind: 'liga', real: true, keep: r.level <= A.keepLevel, label: r.liga + ' (' + r.level + '), ' + r.pl + '. Platz', pts: FR.leaguePoints(r.level, r.pl, r.n).pts };
    }).concat(titleLines(id));
  }

  var extraSeason = null;
  function closedSeasons(refYear) {
    var st = FR.state;
    if (!st) return [];
    return st.seasons.filter(function (s) { return (s.status === 'closed' || s === extraSeason) && s.year < refYear; });
  }
  // Vorschau: Ansehen, als wäre die laufende (fertige) Saison schon abgeschlossen
  FR.ansehenPreview = function (season) {
    var key = 'preview:' + season.year;
    if (memo[key]) return memo[key];
    extraSeason = season;
    try { memo[key] = computeAnsehen(season.year + 1); } finally { extraSeason = null; }
    return memo[key];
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
  // Hängt nur an abgeschlossenen Saisons, deshalb im dauerhaften Zwischenspeicher
  FR.ansehenAt = function (refYear) {
    if (refYear == null) refYear = FR.state ? FR.current(FR.state).year : 2026;
    if (extraSeason) return computeAnsehen(refYear);
    return FR.perm('rep:' + refYear, function () { return computeAnsehen(refYear); });
  };
  function computeAnsehen(refYear) {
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
      titleLinesStatic(t.id).forEach(function (l) { if (l.year < refYear) v += l.pts * FR.weightFor(refYear - l.year, l.keep); });
      seasons.forEach(function (map, i) {
        var age = refYear - closed[i].year;
        (map[t.id] || []).forEach(function (l) { v += l.pts * FR.weightFor(age, l.keep); });
      });
      out[t.id] = v;
    });
    return out;
  }

  // Rangliste
  FR.ansehenRanking = function (refYear) {
    var rep = FR.ansehenAt(refYear);
    return FR.TEAM_LIST.map(function (t) { return { id: t.id, v: rep[t.id] || 0 }; })
      .sort(function (a, b) { return b.v - a.v || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); })
      .map(function (r, i) { r.rank = i + 1; return r; });
  };
})(globalThis.FR = globalThis.FR || {});
