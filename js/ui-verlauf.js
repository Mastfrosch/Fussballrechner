/* Fußballrechner – Liniendiagramme der Vereinsinfo: Platzierungen (alle Ligen übereinander) und Ansehen, je Saison ein
   Punkt, wahlweise mit einem zweiten Verein. Die echten Saisons stehen links, die im Rechner rechts auf getöntem Grund.
   Mit der Maus (oder Antippen, oder Pfeiltasten im Diagramm) zeigt ein Kästchen die Saison genau. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;
  var FIRST = 2000, COL = ['#ff7a00', '#2b6db0'];
  var store = {}; // je Diagramm: Lage der Saisons und Inhalt des Kästchens

  function color(i) { return FR.farben.line(COL[i]); }
  function short(y) { return ('0' + y % 100).slice(-2) + '/' + ('0' + (y + 1) % 100).slice(-2); }
  function width() {
    // #main ist auf großen Bildschirmen vergrößert (zoom, steht in --z)
    var d = globalThis.document, m = d && d.getElementById && d.getElementById('main'), z = m && globalThis.getComputedStyle && parseFloat(getComputedStyle(m).getPropertyValue('--z')) || 1;
    var w = d && d.documentElement && d.documentElement.clientWidth;
    return Math.max(300, Math.round(Math.min(1860, (w || 1888) / z - 40)) - 28);
  }
  // Platz für das Diagramm, wenn die Karte oben am Bildschirm steht (ohne Kopfleiste, Kartenkopf und Legende)
  function height() {
    var d = globalThis.document, m = d && d.getElementById && d.getElementById('main'), z = m && globalThis.getComputedStyle && parseFloat(getComputedStyle(m).getPropertyValue('--z')) || 1;
    var h = d && d.documentElement && d.documentElement.clientHeight;
    return ((h || 1113) - 56) / z - 128;
  }
  // zweiter Verein: bleibt beim Blättern zum nächsten Verein eingestellt
  function vsOf(id) { var v = FR.canon(UI.opts.vs); return v && v !== id && FR.TEAMS[v] ? v : ''; }
  function vsTools(id) {
    var v = vsOf(id);
    return '<div class="vs-tools"><span class="vs-key"><i style="background:' + color(0) + '"></i>' + UI.crest(id) + esc(FR.shortName(id)) + '</span>' +
      (v ? '<span class="vs-key"><i style="background:' + color(1) + '"></i><a class="club" href="#/verein/' + v + '">' + UI.crest(v) + '<span class="club-name">' + esc(FR.shortName(v)) + '</span></a><button class="vs-x" data-act="vsClear" title="Vergleich beenden" aria-label="Vergleich beenden">×</button></span>' : '') +
      '<span class="vs-find"><input class="field" placeholder="' + (v ? 'Anderen Verein vergleichen' : 'Mit Verein vergleichen') + '" data-filter="vs" data-club="' + id + '" aria-label="Verein zum Vergleichen suchen"><span class="vs-hits"></span></span></div>';
  }
  UI.filters.vs = function (el) {
    var q = el.value.trim().toLowerCase(), id = el.getAttribute('data-club'), box = el.parentNode.querySelector('.vs-hits');
    var hits = q.length < 2 ? [] : FR.TEAM_LIST.filter(function (t) { return t.id !== id && FR.nameOf(t.id).toLowerCase().indexOf(q) >= 0; });
    // Anfang des Namens zuerst, dann nach Ansehen
    var rep = hits.length ? FR.ansehenAt(FR.current(FR.state).year) : {};
    var at = function (t) { return FR.nameOf(t.id).toLowerCase().split(/[ -]/).some(function (w) { return w.indexOf(q) === 0; }) ? 0 : 1; };
    hits.sort(function (a, b) { return at(a) - at(b) || (rep[b.id] || 0) - (rep[a.id] || 0); });
    box.innerHTML = q.length < 2 ? '' : hits.slice(0, 10).map(function (t) { return '<button data-act="vsPick" data-id="' + t.id + '">' + UI.crest(t.id) + '<span>' + esc(FR.nameOf(t.id)) + '</span></button>'; }).join('') || '<em>Kein Verein gefunden</em>';
  };
  UI.actions.vsPick = function (b) { UI.opts.vs = b.getAttribute('data-id'); UI.renderKeep(); };
  UI.actions.vsClear = function () { UI.opts.vs = ''; UI.renderKeep(); };

  // Alle Saisons eines Vereins nach Jahr: {level, pl, n, liga, move, live, real}
  function seasonsOf(id) {
    var out = {}, start = FR.state.seasons[0].year, real = FR.realHistory(id);
    real.forEach(function (r, i) {
      if (r.year >= start) return;
      var nx = i > 0 && real[i - 1].year === r.year + 1 ? real[i - 1] : null;
      // 2008 kam die 3. Liga dazu: wer eine Ebene tiefer steht, hat seine Liga gehalten (wie in der Saisonhistorie)
      var d = nx && nx.year < start ? nx.level - r.level - (r.year === 2007 && r.level >= 3 ? 1 : 0) : 0;
      out[r.year] = { level: r.level, pl: r.pl, n: r.n, liga: r.liga, real: true, move: d < 0 ? 'up' : d > 0 ? 'down' : r.level === 1 && r.pl === 1 ? 'champ' : '' };
    });
    FR.clubSeasons(id).forEach(function (r) {
      var played = r.lid && (!r.live || r.sp > 0);
      out[r.y] = { level: r.level, pl: played ? r.pl : null, n: r.n || 0, liga: r.league, lid: r.lid, live: r.live, land: r.land,
        move: r.move === 'up' ? 'up' : r.move ? 'down' : !r.live && r.level === 1 && r.pl === 1 ? 'champ' : '' };
    });
    return out;
  }
  UI.clubPlaces = seasonsOf;
  var MOVE = { up: 'Aufstieg', down: 'Abstieg', champ: 'Deutscher Meister' };

  function frame(key, W, H, minW, svg, label) {
    return '<div class="vlf" data-vlf="' + key + '" tabindex="0" role="img" aria-label="' + esc(label) + '"><div class="vlf-scroll"><svg class="chart vl" viewBox="0 0 ' + W + ' ' + H + '" style="min-width:' + minW + 'px">' + svg + '<line class="vl-cross" y1="0" y2="' + H + '"/></svg></div><div class="vlf-tip" hidden></div></div>';
  }
  // Jahre unten; bei vielen Saisons nur jede zweite, fünfte …
  function yearAxis(years, x, cw, y) {
    var need = 40, step = [1, 2, 5, 10, 20, 50].filter(function (s) { return s * cw >= need; })[0] || 50;
    return years.map(function (yr, i) { return (step === 1 || yr % step === 0) && (step === 1 || i > 0 || cw * step > need) ? '<text x="' + x(i) + '" y="' + y + '" text-anchor="middle">' + short(yr) + '</text>' : ''; }).join('');
  }
  // Grund der Saisons im Rechner, darüber „Real“ und „Im Rechner“
  function eras(years, x, cw, right, H) {
    var k = years.indexOf(FR.state.seasons[0].year);
    if (k < 0) return '';
    var xs = x(k) - cw / 2, room = right - xs;
    return '<rect class="vl-era" x="' + xs + '" y="0" width="' + room + '" height="' + H + '"/><line class="vl-eraline" x1="' + xs + '" x2="' + xs + '" y1="0" y2="' + H + '"/>' +
      (k > 0 ? '<text class="vl-eratext" x="' + (xs - 8) + '" y="14" text-anchor="end">Real</text>' : '') +
      (room > 74 ? '<text class="vl-eratext" x="' + (xs + 8) + '" y="14">Im Rechner</text>' : '<text class="vl-eratext" x="' + (right - 2) + '" y="14" text-anchor="end">' + (room > 52 ? 'Rechner' : '') + '</text>');
  }

  // ---------- Platzierungen ----------
  // Alle Ebenen bis zur Amateurliga stehen immer da (sechs, mit den Oberligen sieben), jede mit jedem Platz. Links heißen sie wie in echt, rechts wie im Rechner.
  var REAL = { 1: ['Bundesliga'], 2: ['2. Bundesliga'], 3: ['3. Liga', 'bis 2008 Regionalliga'], 4: ['Regionalliga', 'bis 2008 Oberliga'], 5: ['Oberliga', 'bis 2008 Verbandsliga'], 6: ['Verbandsliga', 'bis 2008 Landesliga'], 7: [''] };
  var CALC = { 1: 'Bundesliga', 2: '2. Bundesliga', 3: '3. Bundesliga', 5: 'Regionalliga', 6: 'Amateurliga', 7: 'Amateurliga' };
  var hasOl = function () { return FR.state.seasons.some(function (s) { return FR.olsOf(s).length; }); };
  // Ebene 4 im Rechner: 4. Liga, seit dem Wechsel 4. Bundesliga
  function calcName(lvl) {
    if (lvl === 6 && hasOl()) {
      var first = FR.state.seasons.filter(function (s) { return FR.olsOf(s).length; })[0];
      return ['Oberliga'].concat(first !== FR.state.seasons[0] ? ['davor Amateure'] : []);
    }
    if (lvl !== 4) return [CALC[lvl] || ''];
    var old = FR.state.seasons.filter(function (s) { return !s.leagues.BL4; });
    return old.length === FR.state.seasons.length ? ['4. Liga'] : ['4. Bundesliga'].concat(old.length ? ['bis ' + (old[old.length - 1].year + 1) + ' 4. Liga'] : []);
  }
  // Liganamen im Diagramm kürzen, wenn sie sonst nicht passen (nie abschneiden)
  var SHORT = [[/^NOFV-Oberliga/, 'OL'], [/Regionalliga/, 'RL'], [/Oberliga/, 'OL'], [/Verbandsliga/, 'VL'], [/Landesliga/, 'LL'], [/Amateurliga/, 'AL'], [/Bundesliga/, 'BL'], [/^(\S+)liga\b/, '$1l.'], [/Mecklenburg-Vorpommern/, 'MV'], [/Rheinland-Pfalz\/Saar/, 'RP/Saar'], [/Rheinland-Pfalz/, 'RP'],
    [/Baden-Württemberg/, 'BW'], [/Schleswig-Holstein/, 'SH'], [/Sachsen-Anhalt/, 'ST'], [/Nordrhein-Westfalen/, 'NRW'], [/Niedersachsen/, 'NDS'], [/ \(in Staffeln\)/, ''], [/, (Staffel|Gruppe) /, ' '], [/ \(Gruppe (\d)\)/, ' $1'], [/ - Gruppe /, ' '], [/ Staffel /, ' ']];
  function shorten(t) { SHORT.forEach(function (r) { t = t.replace(r[0], r[1]); }); return t; }
  UI.placeChart = function (id) {
    var vs = vsOf(id), ids = vs ? [id, vs] : [id], data = ids.map(seasonsOf);
    var last = FR.current(FR.state).year, years = [], maxN = { 1: 18, 2: 18, 3: 20, 4: 18, 5: 16, 6: 16, 7: 1 }, levels = [1, 2, 3, 4, 5, 6].concat(hasOl() ? [7] : []), amBand = hasOl() ? 7 : 6;
    for (var y = FIRST; y <= last; y++) years.push(y);
    FR.state.seasons.forEach(function (s) { FR.leaguesOf(s).forEach(function (l) { maxN[l.level] = Math.max(maxN[l.level] || 0, s.leagues[l.id].teams.length); }); });
    data.forEach(function (d) { Object.keys(d).forEach(function (k) { var r = d[k]; maxN[r.level] = Math.max(maxN[r.level] || 0, r.n || 0, r.pl || 0); if (levels.indexOf(r.level) < 0) levels.push(r.level); }); });
    // nur Amateurliga (keine Ligaspiele): nichts zu zeichnen
    if (!data.some(function (d) { return Object.keys(d).some(function (k) { return d[k].n; }); })) return '';
    levels.sort(function (a, b) { return a - b; });
    var calc = years.indexOf(FR.state.seasons[0].year);
    var pl = 168, pr = 122, top = 22, foot = 22, CH = 5.3, LINE = 10;
    var minW = pl + pr + years.length * 24, W = Math.max(width(), minW), cw = (W - pl - pr) / years.length;
    var x = function (i) { return pl + (i + 0.5) * cw; };
    // Liganame am Beginn jeder Zugehörigkeit: ausgeschrieben, sonst in die zweite Zeile, sonst abgekürzt
    var names = [], two = {}, end = {};
    var before = null;
    years.forEach(function (yr, i) {
      var r = data[0][yr];
      if (!r) return;
      if (!before || before.liga !== r.liga || before.level !== r.level) names.push({ i: i, l: r.level, t: r.liga });
      before = r;
    });
    names.forEach(function (n) {
      var from = x(n.i) - Math.min(8, cw / 2), e = end[n.l] = end[n.l] || [0, 0], put = function (t, row) {
        var w = t.length * CH, at = Math.min(from, W - pr - 4 - w);
        if (at < e[row] + 6 || at < pl) return false;
        n.x = at; n.row = row; n.s = t; e[row] = at + w; if (row) two[n.l] = 1;
        return true;
      };
      var k = shorten(n.t);
      if (!put(n.t, 0) && !put(n.t, 1) && !put(k, 0) && !put(k, 1) && !put(k.split(' ')[0], 0)) put(k.split(' ')[0], 1);
    });
    // Zeilenhöhe so, dass das ganze Diagramm auf den Bildschirm passt
    var rowsAll = 0, fix = top + foot;
    levels.forEach(function (l) { rowsAll += maxN[l] - 1; fix += (two[l] ? 2 : 1) * LINE + 20; });
    var ROW = Math.max(5, Math.min(7, (height() - fix) / rowsAll)), at = {}, H = top;
    levels.forEach(function (l) { var strip = (two[l] ? 2 : 1) * LINE + 11; at[l] = [H, strip + (maxN[l] - 1) * ROW + 9, strip]; H += at[l][1]; });
    H += foot;
    var py = function (r) { return at[r.level][0] + at[r.level][2] + ((r.pl || (maxN[r.level] + 1) / 2) - 1) * ROW; };
    var svg = '';
    levels.forEach(function (lvl, i) {
      var y0 = at[lvl][0], h = at[lvl][1], n = maxN[lvl], real = REAL[lvl] || ['Ebene ' + lvl], cn = calcName(lvl), mid = y0 + h / 2, xe = lvl === amBand && calc >= 0 ? x(calc) - cw / 2 : W - pr, d = '';
      svg += '<rect class="vl-band' + (i % 2 ? ' alt' : '') + '" x="' + pl + '" y="' + y0 + '" width="' + (W - pl - pr) + '" height="' + (h - 2) + '"/>' +
        '<text class="vl-lvl" x="4" y="' + (mid + (real[1] ? -1 : 4)) + '">' + real[0] + '</text>' + (real[1] ? '<text class="vl-sub" x="4" y="' + (mid + 11) + '">' + real[1] + '</text>' : '') +
        '<text class="vl-lvl" x="' + (W - 4) + '" y="' + (mid + (cn[1] ? -1 : 4)) + '" text-anchor="end">' + cn[0] + '</text>' + (cn[1] ? '<text class="vl-sub" x="' + (W - 4) + '" y="' + (mid + 11) + '" text-anchor="end">' + cn[1] + '</text>' : '');
      // jeder Platz eine Linie; die Zahlen stehen abwechselnd in zwei Spalten, damit sie groß genug bleiben (Amateure unter den Oberligen haben keinen Platz)
      if (lvl < 7) for (var p = 1; p <= n; p++) {
        var yy = py({ level: lvl, pl: p }), o = p % 2 ? 6 : 21;
        d += 'M' + pl + ' ' + yy.toFixed(1) + 'H' + xe.toFixed(1);
        svg += '<text class="vl-pl" x="' + (pl - o) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end">' + p + '</text>';
        if (xe === W - pr) svg += '<text class="vl-pl" x="' + (W - pr + o) + '" y="' + (yy + 3).toFixed(1) + '">' + p + '</text>';
      }
      svg += '<path class="vl-grid" d="' + d + '"/>';
    });
    svg += eras(years, x, cw, W - pr, H - foot) + '<path class="vl-years" d="' + years.map(function (yr, i) { return i ? 'M' + (x(i) - cw / 2).toFixed(1) + ' ' + top + 'V' + (H - foot) : ''; }).join('') + '"/>';
    // Ligareform 2008: die 3. Liga kam dazu, alles darunter rutschte eine Ebene tiefer
    var rx = x(years.indexOf(2008)) - cw / 2;
    svg += '<line class="vl-reform" x1="' + rx + '" x2="' + rx + '" y1="' + top + '" y2="' + (H - foot) + '"/><text class="vl-reformtext" x="' + (rx + 5) + '" y="14">2008: neue 3. Liga</text>';
    var text = names.map(function (n) { return n.s ? '<text class="vl-name" x="' + n.x.toFixed(1) + '" y="' + (at[n.l][0] + LINE + n.row * LINE) + '">' + esc(n.s) + '</text>' : ''; }).join('');
    // Linien: durchgezogen von Saison zu Saison, gestrichelt über Jahre ohne Daten
    var line = function (d, c, k) {
      var prev = null, s = '';
      years.forEach(function (yr, i) {
        var r = d[yr];
        if (!r) return;
        if (prev) s += '<line x1="' + x(prev.i) + '" y1="' + py(prev.r) + '" x2="' + x(i) + '" y2="' + py(r) + '" stroke="' + c + '"' + (i - prev.i > 1 ? ' class="gap"' : '') + '/>';
        prev = { i: i, r: r };
      });
      return '<g class="vl-line' + (k ? ' two' : '') + '">' + s + '</g>';
    };
    var c0 = color(0), R = 8.5;
    if (vs) svg += line(data[1], color(1), 1) + '<g class="vl-dots">' + years.map(function (yr, i) { var r = data[1][yr]; return r ? '<circle cx="' + x(i) + '" cy="' + py(r) + '" r="4" fill="' + color(1) + '"/>' : ''; }).join('') + '</g>';
    svg += line(data[0], c0, 0) + text + '<g class="vl-nodes">' + years.map(function (yr, i) {
      var r = data[0][yr];
      if (!r) return '';
      return '<g class="nd' + (r.move ? ' ' + r.move : '') + (r.live ? ' live' : '') + '"><circle cx="' + x(i) + '" cy="' + py(r) + '" r="' + R + '"' + (r.move ? '' : ' stroke="' + c0 + '"') + '/><text x="' + x(i) + '" y="' + (py(r) + 3.3) + '" text-anchor="middle">' + (r.pl || '–') + '</text></g>';
    }).join('') + '</g>' + years.map(function (yr, i) { return '<text class="vl-yr" x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle"' + (cw < 34 ? ' style="font-size:' + Math.max(7.5, cw / 3.3).toFixed(1) + 'px"' : '') + '>' + short(yr) + '</text>'; }).join('');
    var nice = function (r) {
      if (!r) return ['–', 'keine Daten'];
      var t = r.liga + ' (' + r.level + ')';
      return r.pl ? [r.pl + '.', t + ', ' + r.pl + '. von ' + r.n + (r.live ? ', Stand jetzt' : ''), r.move] : ['–', t + (r.live && r.lid ? ', noch nicht gespielt' : ', keine Ligaspiele'), r.move];
    };
    store.platz = { W: W, xs: years.map(function (yr, i) { return x(i); }), tip: function (i) {
      return { t: FR.seasonName(years[i]), rows: data.map(function (d, k) { var n = nice(d[years[i]]); return { c: color(k), b: n[0], n: FR.shortName(ids[k]), t: n[1], m: n[2] }; }) };
    }, go: function (i) { var r = data[0][years[i]]; return r && r.lid ? { y: years[i], to: UI.leagueHash(r.lid, years[i]) } : null; } };
    var has = function (m) { return years.some(function (yr) { return data[0][yr] && data[0][yr].move === m; }); };
    var legend = [['champ', 'Deutscher Meister'], ['up', 'Aufstieg'], ['down', 'Abstieg']].filter(function (q) { return has(q[0]); }).map(function (q) { return '<span class="vk ' + q[0] + '">' + q[1] + '</span>'; }).join('');
    var gaps = data.some(function (d) { var ys = Object.keys(d).map(Number); return ys.length && years.some(function (yr) { return !d[yr] && yr > Math.min.apply(null, ys); }); });
    return '<div class="card vl-card vl-places"><div class="card-head"><h2>Verlauf der Platzierungen</h2><span class="note">jede Saison seit 2000/01, jede Liga, jeder Platz</span><span class="grow"></span>' + vsTools(id) + '</div>' +
      (Object.keys(data[0]).length || vs ? '<div class="card-body">' + frame('platz', W, H, minW, svg, 'Verlauf der Platzierungen von ' + FR.nameOf(id) + (vs ? ' und ' + FR.nameOf(vs) : '') + '. Alle Werte stehen auch in der Saisonhistorie darunter.') +
      '<div class="vl-legend">' + legend + (gaps ? '<span class="vk gap">keine Daten</span>' : '') + '<span class="note">Die Zahl ist der Platz. Mit der Maus über eine Saison fahren zeigt Liga und Platz genau.</span></div></div>' : '<div class="empty">Noch keine Saison.</div>') + '</div>';
  };

  // ---------- Ansehen ----------
  UI.repChart = function (id, o) {
    var vs = vsOf(id), ids = vs ? [id, vs] : [id], start = FR.state.seasons[0].year, pts = [];
    var pick = function (list) { var m = {}; list.forEach(function (r) { if (ids.indexOf(r.id) >= 0) m[r.id] = r; }); return ids.map(function (i) { return m[i] || { v: 0, rank: 0 }; }); };
    for (var y = FIRST + 1; y < start; y++) pts.push({ y: y, name: FR.seasonName(y), real: true, r: pick(FR.ansehenRanking(y)) });
    FR.state.seasons.forEach(function (s) { pts.push({ y: s.year, name: s.name, r: pick(FR.ansehenRanking(s.year)) }); });
    if (o && o.ahead) {
      var yn = FR.current(FR.state).year + 1;
      pts.push({ y: yn, name: FR.seasonName(yn) + ', Stand jetzt', live: true, r: ids.map(function (i) {
        var v = o.ahead[i] || 0;
        return { v: v, rank: FR.TEAM_LIST.filter(function (t) { return (o.ahead[t.id] || 0) > v; }).length + 1 };
      }) });
    }
    var years = pts.map(function (p) { return p.y; }), W = width(), H = 340, pl = 60, pr = 64, top = 26, foot = 28, cw = (W - pl - pr) / years.length;
    var max = Math.max.apply(null, pts.map(function (p) { return Math.max.apply(null, p.r.map(function (r) { return r.v; })); }).concat([1]));
    var pow = Math.pow(10, Math.floor(Math.log(max / 4) / Math.LN10)), step = [1, 2, 2.5, 5, 10].map(function (m) { return m * pow; }).filter(function (s) { return max / s <= 5; })[0], tops = Math.ceil(max / step) * step;
    var x = function (i) { return pl + (i + 0.5) * cw; }, yy = function (v) { return top + (H - top - foot) * (1 - v / tops); };
    var svg = eras(years, x, cw, W - pr, H - foot);
    for (var g = 0; g <= tops + 1e-9; g += step) svg += '<line class="vl-grid' + (g ? '' : ' base') + '" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy(g) + '" y2="' + yy(g) + '"/><text x="' + (pl - 8) + '" y="' + (yy(g) + 4) + '" text-anchor="end">' + FR.fmt(g) + '</text>';
    var n = pts.length, dots = cw >= 14, ends = [];
    [1, 0].filter(function (k) { return ids[k]; }).forEach(function (k) {
      var c = color(k), p = pts.map(function (q, i) { return [x(i), yy(q.r[k].v)]; }), done = pts[n - 1].live ? p.slice(0, -1) : p;
      var str = function (a) { return a.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
      if (!k) svg += '<polygon points="' + str([[done[0][0], yy(0)]].concat(done, [[done[done.length - 1][0], yy(0)]])) + '" fill="' + c + '" opacity=".1"/>';
      svg += '<polyline class="vl-rep" points="' + str(done) + '" stroke="' + c + '"/>' + (done.length < n && done.length ? '<polyline class="vl-rep live" points="' + str(p.slice(-2)) + '" stroke="' + c + '"/>' : '');
      if (dots) svg += '<g class="vl-dots">' + p.map(function (q, i) { return '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4.5" ' + (pts[i].live ? 'class="live" style="stroke:' : 'fill="') + c + '"/>'; }).join('') + '</g>';
      ends.push({ y: p[n - 1][1], v: pts[n - 1].r[k].v });
    });
    // Wert am rechten Ende; liegen beide Linien dicht zusammen, rücken die Zahlen auseinander
    ends.sort(function (a, b) { return a.y - b.y; });
    if (ends[1] && ends[1].y - ends[0].y < 15) { var m = (ends[0].y + ends[1].y) / 2; ends[0].y = m - 7.5; ends[1].y = m + 7.5; }
    ends.forEach(function (e) { svg += '<text class="vl-end" x="' + (x(n - 1) + 10) + '" y="' + (e.y + 5) + '">' + FR.fmt(e.v) + '</text>'; });
    svg += yearAxis(years, x, cw, H - 8);
    store.ansehen = { W: W, xs: pts.map(function (p, i) { return x(i); }), tip: function (i) {
      return { t: pts[i].name + (pts[i].real ? ' · real' : ''), rows: ids.map(function (q, k) {
        var r = pts[i].r[k], b = i ? pts[i - 1].r[k] : null, d = b ? Math.round(r.v) - Math.round(b.v) : 0;
        return { c: color(k), b: FR.fmt(r.v), n: FR.shortName(q), t: (r.v > 0 ? 'Rang ' + FR.fmt(r.rank) : 'noch kein Ansehen') + (d ? ' · ' + FR.signed(d) + ' zur Vorsaison' : '') };
      }) };
    } };
    return '<div class="card vl-card" style="margin-top:16px"><div class="card-head"><h2>Verlauf des Ansehens</h2><span class="note">zu Beginn jeder Saison</span><span class="grow"></span>' + vsTools(id) + '</div><div class="card-body">' +
      frame('ansehen', W, H, 300, svg, 'Verlauf des Ansehens von ' + FR.nameOf(id) + (vs ? ' und ' + FR.nameOf(vs) : '')) +
      '<div class="vl-legend">' + (o && o.ahead ? '<span class="vk live">Stand jetzt, ändert sich noch</span>' : '') + '<span class="note">Die Ligahistorie beginnt 2000/01, deshalb steigen am Anfang fast alle Kurven.</span></div></div></div>';
  };

  // ---------- Bundesländer im Wandel ----------
  // Bis zu sechs Länder farbig, die übrigen grau; rechts alle Länder mit damals, heute und Veränderung, ein Klick hebt ein Land hervor.
  // Zu Beginn: die drei größten, dazu die stärksten Gewinner und Verlierer im Rechner. Jedes Land behält seine Farbe, bis man es abwählt
  var LAND_COL = ['#257de0', '#f47230', '#00b894', '#ee7fac', '#6a4ce2', '#f2a600'], LAND_BIS = [[1, 'Bundesliga'], [2, 'bis 2. Bundesliga'], [3, 'bis 3. Bundesliga']];
  function landPicks(D) {
    if (Array.isArray(UI.opts.landLines)) return UI.opts.landLines;
    var n = D.years.length - 1, k = D.years.indexOf(D.first), now = function (s) { return D.by[s][n]; }, ch = function (s) { return now(s) - D.by[s][k]; }, out = [];
    var add = function (list, m) { list.forEach(function (s) { if (m > 0 && out.indexOf(s) < 0) { out.push(s); m--; } }); };
    var L = FR.STATES.slice().sort(function (a, b) { return now(b) - now(a) || a.localeCompare(b, 'de'); });
    add(L, 3);
    add(L.filter(function (s) { return ch(s) > 0; }).sort(function (a, b) { return ch(b) - ch(a); }), 1);
    add(L.filter(function (s) { return ch(s) < 0; }).sort(function (a, b) { return ch(a) - ch(b); }), 2);
    return out;
  }
  UI.landTrend = function () {
    var max = +UI.opts.landBis || 3, D = FR.landYears(max), pick = landPicks(D), years = D.years, n = years.length, k0 = years.indexOf(D.first);
    var W = Math.max(520, width() - 470), H = Math.max(360, Math.min(640, height() - 20)), pl = 34, pr = 150, top = 26, foot = 28, cw = (W - pl - pr) / n;
    var hi = Math.max.apply(null, FR.STATES.map(function (s) { return Math.max.apply(null, D.by[s]); }).concat([4])), step = hi > 12 ? 5 : hi > 6 ? 2 : 1, tops = Math.ceil(hi / step) * step;
    var x = function (i) { return pl + (i + 0.5) * cw; }, yy = function (v) { return top + (H - top - foot) * (1 - v / tops); };
    var col = function (i) { return FR.farben.line(LAND_COL[i]); }, slot = {};
    pick.forEach(function (s, i) { if (s) slot[s] = i; });
    var svg = eras(years, x, cw, W - pr, H - foot);
    for (var g = 0; g <= tops; g += step) svg += '<line class="vl-grid' + (g ? '' : ' base') + '" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy(g) + '" y2="' + yy(g) + '"/><text x="' + (pl - 8) + '" y="' + (yy(g) + 4) + '" text-anchor="end">' + g + '</text>';
    // gleiche Werte liegen nicht genau aufeinander: jede farbige Linie um einen Hauch versetzt
    var pts = function (s, off) { return D.by[s].map(function (v, i) { return x(i).toFixed(1) + ',' + (yy(v) + off).toFixed(1); }).join(' '); };
    var rest = FR.STATES.filter(function (s) { return slot[s] == null; }), on = pick.filter(Boolean), ends = [];
    svg += rest.map(function (s) { return '<polyline class="vl-rep lt-rest" points="' + pts(s, 0) + '"/>'; }).join('');
    on.forEach(function (s, i) {
      var off = (i - (on.length - 1) / 2) * 1.4, c = col(slot[s]), v = D.by[s][n - 1];
      svg += '<polyline class="vl-rep" points="' + pts(s, off) + '" stroke="' + c + '"/><circle cx="' + x(n - 1).toFixed(1) + '" cy="' + (yy(v) + off).toFixed(1) + '" r="4.5" fill="' + c + '"/>';
      ends.push({ y: yy(v) + off, s: s, v: v, c: c });
    });
    // Namen rechts, mit Abstand zueinander
    ends.sort(function (a, b) { return a.y - b.y; });
    ends.forEach(function (e, i) { e.t = i ? Math.max(e.y, ends[i - 1].t + 16) : e.y; });
    for (var q = ends.length - 1, lim = H - foot; q >= 0; q--) { ends[q].t = Math.min(ends[q].t, lim); lim = ends[q].t - 16; }
    ends.forEach(function (e) { svg += '<path d="M' + (x(n - 1) + 6).toFixed(1) + ' ' + e.y.toFixed(1) + 'L' + (W - pr + 10) + ' ' + e.t.toFixed(1) + '" stroke="' + e.c + '" fill="none" opacity=".6"/><text class="lt-end" x="' + (W - pr + 14) + '" y="' + (e.t + 4).toFixed(1) + '"><tspan class="b">' + e.v + '</tspan> ' + esc(shortLand(e.s)) + '</text>'; });
    svg += yearAxis(years, x, cw, H - 8);
    var order = FR.STATES.slice().sort(function (a, b) { return D.by[b][n - 1] - D.by[a][n - 1] || D.by[b][k0] - D.by[a][k0] || a.localeCompare(b, 'de'); });
    store.laender = { W: W, xs: years.map(function (y, i) { return x(i); }), tip: function (i) {
      return { t: FR.seasonName(years[i]) + (years[i] < D.first ? ' · real' : ''), rows: on.slice().sort(function (a, b) { return D.by[b][i] - D.by[a][i]; }).map(function (s) { var d = i ? D.by[s][i] - D.by[s][i - 1] : 0; return { c: col(slot[s]), b: String(D.by[s][i]), n: s, t: d ? FR.signed(d) + ' zur Vorsaison' : 'wie davor' }; }) };
    }, go: function (i) { return years[i] >= D.first ? { y: years[i], to: '#/laender' } : null; } };
    var ch = function (d) { return '<span class="' + (d > 0 ? 'trend-up' : d < 0 ? 'trend-down' : 'muted') + '">' + (d ? FR.signed(d) : '±0') + '</span>'; };
    var spark = function (s) {
      var a = D.by[s].slice(k0), m = Math.max.apply(null, a.concat([1])), lo = Math.min.apply(null, a), r = Math.max(2, m - lo), w = 74, h = 20;
      return '<svg class="lt-sp" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true"><polyline points="' + a.map(function (v, i) { return (3 + (a.length > 1 ? i / (a.length - 1) : 1) * (w - 6)).toFixed(1) + ',' + (h - 3 - (v - lo) / r * (h - 6)).toFixed(1); }).join(' ') + '" stroke="' + (slot[s] != null ? col(slot[s]) : 'var(--mute)') + '"/></svg>';
    };
    var rows = order.map(function (s) {
      var on1 = slot[s] != null;
      return '<tr class="lt-row' + (on1 ? ' on' : '') + '" data-act="landLine" data-st="' + esc(s) + '" title="' + (on1 ? 'Nicht mehr hervorheben' : 'Im Diagramm hervorheben') + '"><td class="l"><i class="lt-c"' + (on1 ? ' style="background:' + col(slot[s]) + '"' : '') + '></i>' + esc(s) + '</td><td>' + D.by[s][k0] + '</td><td><b>' + D.by[s][n - 1] + '</b></td><td>' + ch(D.by[s][n - 1] - D.by[s][k0]) + '</td><td>' + spark(s) + '</td></tr>';
    }).join('');
    var sum = function (i) { return FR.STATES.reduce(function (a, s) { return a + D.by[s][i]; }, 0); };
    return '<div class="lt-grid"><div class="card vl-card"><div class="card-head"><h2>Vereine je Bundesland</h2><span class="note">jede Saison seit 2000/01</span><span class="grow"></span>' +
      '<div class="seg">' + LAND_BIS.map(function (b) { return '<button class="' + (b[0] === max ? 'on' : '') + '" data-act="landBis" data-v="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div></div><div class="card-body">' +
      frame('laender', W, H, 520, svg, 'Vereine je Bundesland und Saison. Die Werte im Rechner stehen auch in der Tabelle daneben.') +
      '<div class="vl-legend"><span class="note">Farbig bis zu sechs Länder, grau alle anderen. In echt sind die Ligen anders groß' + (max === 3 ? ' (bis 2008 zwei Regionalligen als 3. Ebene)' : '') + ', zweite Mannschaften und RB Leipzig zählen nicht mit.</span></div></div></div>' +
      '<div class="card"><div class="card-body flush"><table class="t lt-t"><thead><tr><th class="l">Bundesland</th><th title="Erste Saison im Rechner">' + short(D.first) + '</th><th>' + short(years[n - 1]) + '</th><th title="Veränderung im Rechner">+/−</th><th>Im Rechner</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td class="l">Gesamt</td><td>' + sum(k0) + '</td><td>' + sum(n - 1) + '</td><td></td><td></td></tr></tfoot></table></div></div></div>';
  };
  function shortLand(s) { return { 'Nordrhein-Westfalen': 'NRW', 'Baden-Württemberg': 'Baden-Württ.', 'Mecklenburg-Vorpommern': 'Meckl.-Vorp.', 'Rheinland-Pfalz': 'Rheinl.-Pfalz' }[s] || s; }
  UI.actions.landBis = function (b) { UI.opts.landBis = +b.getAttribute('data-v'); UI.renderKeep(); };
  UI.actions.landLine = function (b) {
    var st = b.getAttribute('data-st'), l = landPicks(FR.landYears(+UI.opts.landBis || 3)).slice(), at = l.indexOf(st);
    while (l.length < LAND_COL.length) l.push(null);
    if (at >= 0) l[at] = null; else if (l.indexOf(null) >= 0) l[l.indexOf(null)] = st; else { UI.toast('Höchstens sechs Länder farbig: erst eins abwählen'); return; }
    UI.opts.landLines = l;
    UI.renderKeep();
  };

  // ---------- Kästchen zur Saison ----------
  function show(box, i) {
    var s = store[box.getAttribute('data-vlf')], tip = box.querySelector('.vlf-tip'), svg = box.querySelector('svg'), cross = box.querySelector('.vl-cross');
    if (!s || !tip || !svg) return;
    i = Math.max(0, Math.min(s.xs.length - 1, i));
    var t = s.tip(i);
    if (box._i !== i || tip.hidden) {
      box._i = i;
      tip.innerHTML = '<b class="vt-h">' + esc(t.t) + '</b>' + t.rows.map(function (r) {
        return '<span class="vt-r"><i style="background:' + r.c + '"></i><b>' + esc(r.b) + '</b><span>' + (t.rows.length > 1 ? '<u>' + esc(r.n) + '</u>' : '') + esc(r.t) + (MOVE[r.m] ? ' <em class="' + r.m + '">' + MOVE[r.m] + '</em>' : '') + '</span></span>';
      }).join('');
      tip.hidden = false;
      cross.setAttribute('x1', s.xs[i]); cross.setAttribute('x2', s.xs[i]); cross.style.display = 'block';
      box.classList.toggle('can-go', !!(s.go && s.go(i)));
    }
    // Lage im Kasten, ohne die Vergrößerung der Seite (zoom)
    var b = box.getBoundingClientRect(), v = svg.getBoundingClientRect(), z = b.width / box.offsetWidth || 1, bw = b.width / z, at = (v.left - b.left + s.xs[i] * v.width / s.W) / z;
    var w = tip.offsetWidth, left = at + 16 + w > bw ? at - 16 - w : at + 16;
    tip.style.left = Math.max(0, Math.min(bw - w, left)) + 'px';
  }
  function hide(box) { var t = box.querySelector('.vlf-tip'), c = box.querySelector('.vl-cross'); if (t) t.hidden = true; if (c) c.style.display = ''; box._i = null; box.classList.remove('can-go'); }
  function indexAt(box, cx) {
    var s = store[box.getAttribute('data-vlf')], v = box.querySelector('svg').getBoundingClientRect(), p = (cx - v.left) * s.W / v.width, best = 0;
    s.xs.forEach(function (q, i) { if (Math.abs(q - p) < Math.abs(s.xs[best] - p)) best = i; });
    return best;
  }
  if (globalThis.document) {
    var open = null;
    var move = function (e) {
      var box = e.target.closest && e.target.closest('.vlf');
      if (open && open !== box) { hide(open); open = null; }
      if (box && store[box.getAttribute('data-vlf')]) { open = box; show(box, indexAt(box, e.clientX)); }
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerdown', move);
    // Saison im Rechner anklicken: zur Tabelle dieser Saison (auf dem Handy zeigt Antippen nur das Kästchen)
    document.addEventListener('click', function (e) {
      var box = e.target.closest && e.target.closest('.vlf'), s = box && store[box.getAttribute('data-vlf')];
      if (!s || !s.go || e.pointerType === 'touch') return;
      var g = s.go(indexAt(box, e.clientX));
      if (g) UI.goYear(g.y, g.to);
    });
    // Pfeiltasten im Diagramm: Saison für Saison; sonst blättern sie zum nächsten Verein
    document.addEventListener('keydown', function (e) {
      var box = e.target.closest && e.target.classList && e.target.classList.contains('vlf') ? e.target : null, s = box && store[box.getAttribute('data-vlf')];
      if (!s || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') { hide(box); return; }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); e.stopImmediatePropagation();
      var i = box._i == null ? s.xs.length - 1 : box._i + (e.key === 'ArrowLeft' ? -1 : 1);
      open = box; show(box, i);
    }, true);
    document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('vlf')) hide(e.target); });
  }
})(globalThis.FR = globalThis.FR || {});
