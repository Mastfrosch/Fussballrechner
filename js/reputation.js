/* Fußballrechner – Ansehen = Vereinserfolg. Je Saison: Ligaplatz nach Zonen (Europapokal, Mittelfeld, Auf-, Abstieg),
   Europapokal-Teilnahme, erreichte Pokalrunde und Titel. Real: Ligahistorie ab 2000/01 (mit Europapokal nach heutigem
   Schlüssel), Deutsche Meister, DDR-Meister, DFB- und FDGB-Pokal-Endspiele, Landespokalsiege. Werte in config.js.
   Gewicht: Saisons 1–5 ×2, 6–10 ×1,5, 11–20 ×1, danach jedes Jahr 0,05 weniger; ab dem 35. Jahr bleibt nur für
   Ligahöhe 1–3 und DFB-Pokal-Endspiele der Grundwert 0,25. Titel verblassen langsamer, bis 0,4.
   Eine Saison zählt erst, wenn sie abgeschlossen und die nächste gestartet ist. */
(function (FR) {
  'use strict';
  var A = FR.ANSEHEN;
  var memo = {}, seasonMemo = {};
  FR.version = 0;
  FR.invalidate = function () {
    if (FR.state !== permState) { permState = FR.state; FR.permGen++; perm = {}; FR.refreshTeams(); }
    FR.version++; memo = {}; seasonMemo = {}; if (FR.statsReset) FR.statsReset();
  };
  // Dauerhafter Zwischenspeicher für abgeschlossene Saisons. Die ändern sich nicht mehr, deshalb gilt er,
  // bis sich die Menge der abgeschlossenen Saisons ändert (neue Saison, Saisonwechsel zurück, anderer Spielstand).
  var perm = {}, permState = null;
  FR.permGen = 0;
  FR.perm = function (key, fn) { if (!(key in perm)) perm[key] = fn(); return perm[key]; };
  // keepClosed (beim Saisonwechsel): die Zeilen der schon abgeschlossenen Saisons und die alten Summen bleiben gültig
  FR.invalidateAll = function (keepClosed) {
    FR.permGen++;
    var keep = {};
    if (keepClosed) Object.keys(perm).forEach(function (k) { if (/^(lines|repold|sm):/.test(k)) keep[k] = perm[k]; });
    perm = keep; FR.invalidate();
  };

  // Punkte für einen Ligaplatz. up/down: Zahl der Auf- und Absteiger dieser Tabelle (Zonen, siehe config.js).
  // W: Werte der Saison (FR.ansehenWerte), ohne Angabe die der früheren Form und der echten Historie
  FR.placePoints = function (level, pl, n, up, down, W) {
    var s = (W || A).levels[level];
    if (!s || !n || pl == null) return 0;
    up = Math.max(0, Math.min(up || 0, n - 1));
    down = Math.max(0, Math.min(down || 0, n - up - 1));
    var first = up + 1, last = n - down, v;
    var span = function (a, b, i, c) { return c <= 1 ? a : a + (b - a) * i / (c - 1); };
    if (pl <= up) v = s.top * 1.15 + (up - pl) * s.promo;
    else if (pl > last) v = s.low * 0.9 - (pl - last - 1) * s.rel;
    else if (s.euro) {
      var e = Math.min(s.euro, last - first + 1);
      v = pl - first < e ? span(s.euroTop, s.euroLow, pl - first, e) : span(s.top, s.low, pl - first - e, last - first + 1 - e);
    } else v = span(s.top, s.low, pl - first, last - first + 1);
    return Math.round(v * 10) / 10;
  };
  FR.realZone = function (level) { return A.realZones[level] || [0, 0]; };
  // Platzpunkte einer realen Tabelle (Zonen nach Ligahöhe)
  FR.leaguePoints = function (level, pl, n) {
    var z = FR.realZone(level);
    return { pts: FR.placePoints(level, pl, n, z[0], z[1]) };
  };
  // Gewicht nach Alter (1 = letzte abgeschlossene Saison)
  // keep: Saison bleibt mit Grundwert erhalten (Ligahöhe 1–3, DFB-Pokal-Endspiel)
  FR.weightFor = function (age, keep) {
    if (age < 1) return 0;
    for (var i = 0; i < A.weights.length; i++) if (age <= A.weights[i][0]) return A.weights[i][1];
    if (age >= A.floorFrom) return keep ? A.floor : 0;
    var last = A.weights[A.weights.length - 1];
    return Math.max(A.floor, Math.round((last[1] - A.fade * (age - last[0])) * 100) / 100);
  };
  // Titel: bis 20 Jahre wie Saisons, danach langsamer bis zum Grundwert 0,4
  FR.titleWeight = function (age) {
    if (age < 1) return 0;
    for (var i = 0; i < A.weights.length; i++) if (age <= A.weights[i][0]) return A.weights[i][1];
    var last = A.weights[A.weights.length - 1];
    return Math.max(A.titleFloor, Math.round((last[1] - A.titleFade * (age - last[0])) * 100) / 100);
  };
  function weightOf(l, age) { return l.title ? FR.titleWeight(age) : FR.weightFor(age, l.keep); }

  // Europapokal nach heutigem Schlüssel: 1–4 Champions League, 5 Europa League, 6 Conference League.
  // Der Pokalsieger spielt Europa League. Steht er schon auf Platz 1–5, rücken der 6. (Europa League)
  // und der 7. (Conference League) nach; ist er selbst 6., geht die Conference League an den 7.
  // places: {Id: Platz}; cup: Id des Pokalsiegers; cupPl: sein Platz, wenn er nicht in places steht
  // Europapokal im Rechner: 1–4 Champions League, 5–6 Europa League, 7 Conference League, der DFB-Pokalsieger Europa League.
  // Steht der Pokalsieger schon unter den ersten 6, rückt die Liga nach: 5–7 Europa League, 8 Conference League.
  // Ist er Siebter, spielt er Europa League und der Achte Conference League.
  FR.euroSpots = function (places, cup, cupPl) {
    var by = {}, q = {};
    Object.keys(places).forEach(function (id) {
      var p = places[id]; by[p] = id;
      if (p <= 4) q[id] = 'cl'; else if (p <= 6) q[id] = 'el';
    });
    var cp = cup && places[cup] ? places[cup] : cupPl;
    if (cp && cp <= 6) { if (by[7]) q[by[7]] = 'el'; if (by[8]) q[by[8]] = 'ecl'; return q; }
    if (cup) q[cup] = 'el';
    var e = cp === 7 ? 8 : 7;
    if (by[e]) q[by[e]] = 'ecl';
    return q;
  };
  var EURO_NAME = { cl: 'Champions League', el: 'Europa League', ecl: 'Conference League' };

  // Landespokal-Punkte für die erreichte Runde: Halbfinale und Finale fest, darunter je Runde seit der 1. Runde perRound
  // (seit der 4. Bundesliga hat jede Runde einen festen Wert)
  FR.landRoundPoints = function (cup, round, W) {
    var L = (W || A).land;
    if (L[round] || !L.perRound) return L[round] || 0;
    var i = cup.names.indexOf(round);
    if (i < 0) return 0;
    return Math.max(0, i - (cup.names[0] === 'Vorrunde' ? 1 : 0)) * L.perRound;
  };
  // Punkte-Zeilen einer abgeschlossenen Saison je Verein
  function seasonLines(season) {
    if (season.status === 'closed') return FR.perm('lines:' + season.year, function () { return buildLines(season); });
    if (!seasonMemo[season.year]) seasonMemo[season.year] = buildLines(season);
    return seasonMemo[season.year];
  }
  function buildLines(season) {
    var out = {}, y = season.year, W = FR.ansehenWerte(season);
    var push = function (id, line) { id = FR.canon(id); line.year = y; (out[id] || (out[id] = [])).push(line); };
    // Zonen aus den tatsächlichen Wechseln (Relegationssieger zählt als Aufsteiger)
    var ups = {}, downs = {};
    FR.transitionPlan(season).moves.forEach(function (m) {
      if (m.from === 'AM') return;
      if (m.type === 'up') ups[m.from] = (ups[m.from] || 0) + 1;
      else if (m.type === 'down') downs[m.from] = (downs[m.from] || 0) + 1;
    });
    // Übergangssaison: viele Absteiger aus den 4. Ligen und Regionalligen, nur in diesem Jahr ohne Abzug für den Abstieg
    if (season.umbau) downs.L4NO = downs.L4SW = 0;
    if (season.umbau && FR.olNext(season)) FR.RGS.forEach(function (l) { downs[l] = 0; });
    var inLeague = {}, blPlaces = {};
    FR.leaguesOf(season).forEach(function (l) {
      var tab = FR.table(season, l.id);
      tab.forEach(function (r) {
        inLeague[r.id] = 1;
        if (l.level === 1) blPlaces[r.id] = r.pl;
        push(r.id, { kind: 'liga', keep: l.level <= A.keepLevel, label: l.name + ' (' + l.level + '), ' + r.pl + '. Platz',
          pts: FR.placePoints(l.level, r.pl, tab.length, ups[l.id] || 0, downs[l.id] || 0, W) });
        if (l.level === 1 && r.pl === 1) push(r.id, { kind: 'titel', title: true, label: 'Deutscher Meister', pts: W.meister });
      });
    });
    FR.TEAM_LIST.forEach(function (t) {
      if (!inLeague[t.id] && A.pool) push(t.id, { kind: 'liga', label: FR.amName(t.id) + ' (' + FR.amLevel(season) + ')', pts: A.pool });
    });
    var dfbChamp = season.cups.dfb ? FR.cupChampion(season.cups.dfb) : null;
    var eu = FR.euroSpots(blPlaces, dfbChamp);
    Object.keys(eu).forEach(function (id) { push(id, { kind: 'euro', label: 'Europapokal: ' + EURO_NAME[eu[id]], pts: W.euro[eu[id]] }); });
    FR.cupList(season).forEach(function (cup) {
      var reach = FR.cupReach(cup), dfb = cup.key === 'dfb', dfl = cup.key === 'dfl';
      Object.keys(reach).forEach(function (id) {
        var r = reach[id], won = r === 'Sieger', round = won ? 'Finale' : r;
        var pts = dfb ? W.dfb[round] : dfl ? W.dfl[round] : FR.landRoundPoints(cup, round, W);
        if (pts) push(id, { kind: dfb ? 'dfb' : dfl ? 'dfl' : 'land', keep: dfb && round === 'Finale', label: cup.name + ': ' + r, pts: pts });
        if (won) push(id, { kind: 'titel', title: true, label: dfb ? 'DFB-Pokal-Titel' : dfl ? 'DFL-Pokal-Titel' : 'Titel ' + cup.name, pts: dfb ? W.dfbTitle : dfl ? W.dflTitle : W.landTitle });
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
  // Reale Titel und Endspiele eines Vereins (Deutscher Meister, DDR-Meister, DFB-Pokal, FDGB-Pokal, Landespokale)
  var realMemo = {};
  FR.REAL = function () { return (globalThis.window || globalThis).FR_REAL || { dfb: [], fdgb: [], meister: [], ddr: [], land: {} }; };
  FR.realTitles = function (id) {
    if (realMemo[id]) return realMemo[id];
    var R = FR.REAL();
    var t = { dm: [], ddr: [], dfb: [], dfbFinal: [], fdgb: [], fdgbFinal: [], land: [] };
    R.meister.forEach(function (m) { if (m[3] === id) t.dm.push({ y: m[0], sn: m[1], as: m[2], bl: m[4] === 'bl' }); });
    (R.ddr || []).forEach(function (m) { if (m[3] === id) t.ddr.push({ y: m[0], sn: m[1], as: m[2] }); });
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

  // Reale Zeilen aller Vereine, unabhängig vom Spielstand: Ligahistorie ab 2000/01 mit Europapokal,
  // Deutsche Meister und DDR-Meister (vor 2000/01 auch als 1. Platz), DFB-/FDGB-Pokal-Endspiele, Landespokalsiege.
  // Jahr = Beginn der Spielzeit.
  var realLinesAll = null;
  function realLines() {
    if (realLinesAll) return realLinesAll;
    var out = {}, H = (globalThis.window || globalThis).FR_HIST, R = FR.REAL();
    var push = function (id, line) { if (!id || !FR.TEAMS[id]) return; line.real = true; (out[id] || (out[id] = [])).push(line); };
    var bl = {}, blN = {};
    if (H) Object.keys(H.rows).forEach(function (id) {
      if (FR.MERGED[id]) return; // aufgelöst: die Historie zählt beim Nachfolger
      H.rows[id].forEach(function (r) {
        var lv = r[1];
        push(id, { year: r[0], kind: 'liga', keep: lv <= A.keepLevel, label: (H.ligas[r[4]] || 'Liga') + ' (' + lv + '), ' + r[2] + '. Platz', pts: FR.leaguePoints(lv, r[2], r[3]).pts });
        if (lv === 1 && FR.TEAMS[id]) { (bl[r[0]] = bl[r[0]] || {})[id] = r[2]; blN[r[0]] = r[3]; }
      });
    });
    // Europapokal-, DFB-Pokal- und Landespokal-Punkte gibt es erst aus Saisons im Rechner, aus der echten Geschichte nur Ligaplätze und Titel
    var champ = FR.placePoints(1, 1, 18, 0, 3);
    R.meister.forEach(function (m) {
      var y = m[0] - 1;
      if (y < 2000) push(m[3], { year: y, sn: m[1], kind: 'liga', keep: true, label: 'Deutscher Meister, 1. Platz', pts: champ });
      push(m[3], { year: y, sn: m[1], kind: 'titel', title: true, label: 'Deutscher Meister', pts: A.meister });
    });
    (R.ddr || []).forEach(function (m) {
      push(m[3], { year: m[0] - 1, sn: m[1], kind: 'liga', keep: true, label: 'DDR-Oberliga, 1. Platz', pts: champ });
      push(m[3], { year: m[0] - 1, sn: m[1], kind: 'titel', title: true, label: 'DDR-Meister', pts: A.meister });
    });
    [['dfb', 'DFB-Pokal'], ['fdgb', 'FDGB-Pokal']].forEach(function (c) {
      R[c[0]].forEach(function (f) {
        var y = f[0] - 1;
        push(f[3], { year: y, sn: f[1], kind: 'titel', title: true, label: c[1] + '-Titel', pts: A.dfbTitle });
      });
    });
    Object.keys(R.land).forEach(function (id) {
      R.land[id].forEach(function (l) {
        var y = l[1] - 1, sn = FR.seasonName(y);
        push(id, { year: y, sn: sn, kind: 'titel', title: true, label: 'Titel Landespokal ' + l[0], pts: A.landTitle });
      });
    });
    realLinesAll = out;
    return out;
  }

  var extraSeason = null;
  function closedSeasons(refYear) {
    var st = FR.state;
    if (!st) return [];
    return st.seasons.filter(function (s) { return (s.status === 'closed' || s === extraSeason) && s.year < refYear; });
  }
  // Vorschau: Ansehen, als wäre die laufende (fertige) Saison schon abgeschlossen
  FR.ansehenPreview = function (season) {
    if (season.status === 'closed') return FR.ansehenAt(season.year + 1); // zählt dort schon mit
    var key = 'preview:' + season.year;
    if (memo[key]) return memo[key];
    extraSeason = season;
    try { memo[key] = computeAnsehen(season.year + 1); } finally { extraSeason = null; }
    return memo[key];
  };

  // Detaillierte Zeilen eines Vereins mit Gewicht
  FR.ansehenLines = function (id, refYear) {
    var lines = (realLines()[id] || []).filter(function (l) { return l.year < refYear; })
      .map(function (l) { var c = {}; for (var k in l) c[k] = l[k]; return c; });
    closedSeasons(refYear).forEach(function (s) { (seasonLines(s)[id] || []).forEach(function (l) { var c = {}; for (var k in l) c[k] = l[k]; lines.push(c); }); });
    lines.forEach(function (l) { l.age = refYear - l.year; l.w = weightOf(l, l.age); l.val = l.pts * l.w; });
    lines.sort(function (a, b) { return b.year - a.year || b.pts - a.pts; });
    return lines;
  };
  // Dieselben Zeilen als Vorschau: als wäre die laufende Saison mit den jetzigen Ständen zu Ende
  FR.ansehenPreviewLines = function (id, season) {
    extraSeason = season;
    try { return FR.ansehenLines(id, season.year + 1); } finally { extraSeason = null; }
  };
  // Ansehen eines Vereins zu mehreren Saisonbeginnen auf einmal (gleich wie ansehenOf je Jahr, aber ohne alles neu zu sammeln)
  FR.ansehenSeries = function (id, years) {
    var lines = (realLines()[id] || []).slice();
    (FR.state ? FR.state.seasons : []).forEach(function (s) { if (s.status === 'closed') (seasonLines(s)[id] || []).forEach(function (l) { lines.push(l); }); });
    return years.map(function (Y) {
      var v = 0;
      for (var i = 0; i < lines.length; i++) if (lines[i].year < Y) v += lines[i].pts * weightOf(lines[i], Y - lines[i].year);
      return v;
    });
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
  // Ab diesem Alter ändern sich die Gewichte nicht mehr (Saisons mit Grundwert 0,25 oder 0, Titel 0,4). Alles, was so alt
  // ist, steckt als feste Summe in oldPart; neu gerechnet wird nur der jüngere Teil. So bleibt das Ansehen auch nach
  // Hunderten von Saisons schnell.
  var HOR = null;
  function horizon() {
    if (HOR) return HOR;
    for (var a = 1; a < 500; a++) if (FR.weightFor(a, true) === A.floor && FR.weightFor(a, false) === 0 && FR.titleWeight(a) === A.titleFloor) return (HOR = a);
    return (HOR = 500);
  }
  function constWeight(l) { return l.title ? A.titleFloor : l.keep ? A.floor : 0; }
  var realByYear = null;
  function initRealByYear() {
    if (realByYear) return;
    realByYear = {};
    var real = realLines();
    Object.keys(real).forEach(function (id) { real[id].forEach(function (l) { (realByYear[l.year] || (realByYear[l.year] = [])).push([id, l]); }); });
  }
  function linesOfYear(y) {
    initRealByYear();
    var out = (realByYear[y] || []).slice();
    var st = FR.state, s = st && st.seasons.filter(function (x) { return x.year === y && x.status === 'closed'; })[0];
    if (s) { var m = seasonLines(s); Object.keys(m).forEach(function (id) { m[id].forEach(function (l) { out.push([id, l]); }); }); }
    return out;
  }
  // Summe der festen Gewichte aller Zeilen bis einschließlich Jahr y (nur abgeschlossene Saisons)
  // (zwischengespeichert für y und alle zehn Jahre, damit auch rückwärts abgefragte Jahre schnell sind)
  function oldPart(y) {
    var key = 'repold:' + y;
    if (key in perm) return perm[key];
    var from = y - 1, base = null;
    for (; from >= 1850; from--) if (('repold:' + from) in perm) { base = perm['repold:' + from]; break; }
    if (!base) { from = 1850; base = {}; }
    var v = {};
    for (var id in base) v[id] = base[id];
    for (var yy = from + 1; yy <= y; yy++) {
      linesOfYear(yy).forEach(function (x) { var w = constWeight(x[1]); if (w) v[x[0]] = (v[x[0]] || 0) + x[1].pts * w; });
      if (yy % 10 === 0 && yy < y && !(('repold:' + yy) in perm)) { var c = {}; for (var k in v) c[k] = v[k]; perm['repold:' + yy] = c; }
    }
    perm[key] = v;
    return v;
  }
  function computeAnsehen(refYear) {
    var out = {}, H = horizon(), cut = refYear - H, old = oldPart(cut);
    FR.TEAM_LIST.forEach(function (t) { out[t.id] = old[t.id] || 0; });
    initRealByYear();
    for (var y = cut + 1; y < refYear; y++) (realByYear[y] || []).forEach(function (x) { if (x[0] in out) out[x[0]] += x[1].pts * weightOf(x[1], refYear - y); });
    closedSeasons(refYear).forEach(function (s) {
      if (s.year <= cut) return;
      var map = seasonLines(s), age = refYear - s.year;
      for (var id in map) if (id in out) map[id].forEach(function (l) { out[id] += l.pts * weightOf(l, age); });
    });
    return out;
  }

  // Kennzeichen einer Saison aus der Saison davor: M (Bundesliga-Meister), P (DFB-Pokalsieger),
  // CL / EL / ECL (Europapokal), Auf / Ab (Aufsteiger, Absteiger). In der ersten Saison aus der echten Saison davor.
  // Der Meister spielt ohnehin Champions League: (M) ersetzt (CL)
  function tidyTags(out) {
    Object.keys(out).forEach(function (id) { if (out[id].indexOf('M') >= 0) out[id] = out[id].filter(function (t) { return t !== 'CL'; }); });
    return out;
  }
  FR.seasonTags = function (season, prev) {
    if (prev === undefined) { var idx = FR.state.seasons.indexOf(season); prev = idx > 0 ? FR.state.seasons[idx - 1] : null; }
    return FR.perm('tags:' + season.year, function () { return tidyTags(seasonTagsRaw(season, prev)); });
  };
  function seasonTagsRaw(season, prev) {
    return (function () {
      var out = {}, add = function (id, t) { id = id && FR.canonIn(season, id); if (id && FR.TEAMS[id] && (out[id] || []).indexOf(t) < 0) (out[id] || (out[id] = [])).push(t); };
      if (prev) {
        var tab = FR.table(prev, 'BL'), places = {}, cup = prev.cups.dfb && FR.cupChampion(prev.cups.dfb);
        add(tab[0].id, 'M'); add(cup, 'P');
        tab.forEach(function (r) { places[r.id] = r.pl; });
        var eu = FR.euroSpots(places, cup);
        Object.keys(eu).forEach(function (id) { add(id, eu[id].toUpperCase()); });
        FR.transitionPlan(prev).moves.forEach(function (m) { add(m.id, m.type === 'up' ? 'Auf' : 'Ab'); });
        return out;
      }
      // erste Saison: noch keine Kennzeichen, erst nach einer Saison im Rechner
      return out;
    })();
  }

  // Ansehen nach Bereichen: Liga(plätze), Europapokal, DFB-Pokal, DFL-Pokal, Landespokal, Titel
  FR.ANSEHEN_PARTS = [['liga', 'Ligaplätze'], ['euro', 'Europapokal'], ['dfb', 'DFB-Pokal'], ['dfl', 'DFL-Pokal'], ['land', 'Landespokal'], ['titel', 'Titel']];
  FR.ansehenParts = function (refYear) {
    return FR.perm('repParts:' + refYear, function () {
      var out = {}, real = realLines();
      var closed = closedSeasons(refYear), seasons = closed.map(seasonLines);
      var add = function (p, l, age) { p[l.kind] = (p[l.kind] || 0) + l.pts * weightOf(l, age); };
      FR.TEAM_LIST.forEach(function (t) {
        var p = { liga: 0, euro: 0, dfb: 0, dfl: 0, land: 0, titel: 0 };
        (real[t.id] || []).forEach(function (l) { if (l.year < refYear) add(p, l, refYear - l.year); });
        seasons.forEach(function (map, i) { (map[t.id] || []).forEach(function (l) { add(p, l, refYear - closed[i].year); }); });
        out[t.id] = p;
      });
      return out;
    });
  };

  // Rangliste
  FR.ansehenRanking = function (refYear) {
    var rep = FR.ansehenAt(refYear);
    return FR.TEAM_LIST.map(function (t) { return { id: t.id, v: rep[t.id] || 0 }; })
      .sort(function (a, b) { return b.v - a.v || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); })
      .map(function (r, i) { r.rank = i + 1; return r; });
  };
})(globalThis.FR = globalThis.FR || {});
