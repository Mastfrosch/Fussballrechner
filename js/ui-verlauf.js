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
  // zweiter Verein: bleibt beim Blättern zum nächsten Verein eingestellt
  function vsOf(id) { var v = UI.opts.vs; return v && v !== id && FR.TEAMS[v] ? v : ''; }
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
  UI.placeChart = function (id) {
    var vs = vsOf(id), ids = vs ? [id, vs] : [id], data = ids.map(seasonsOf);
    var last = FR.current(FR.state).year, years = [], used = {}, maxN = {};
    for (var y = FIRST; y <= last; y++) years.push(y);
    data.forEach(function (d) { Object.keys(d).forEach(function (k) { var r = d[k]; used[r.level] = 1; maxN[r.level] = Math.max(maxN[r.level] || 0, r.n || 0, r.pl || 0); }); });
    // nur Amateurliga (keine Ligaspiele): nichts zu zeichnen
    if (!data.some(function (d) { return Object.keys(d).some(function (k) { return d[k].n; }); })) return '';
    var lv = Object.keys(used).map(Number), lo = Math.min.apply(null, lv), hi = Math.max.apply(null, lv), levels = [];
    for (var l = lo; l <= hi; l++) levels.push(l);
    var pl = 74, pr = 34, top = 24, foot = 26, STRIP = 20, PAD = 13;
    var minW = pl + pr + years.length * 30, W = Math.max(width(), minW), cw = (W - pl - pr) / years.length;
    // Höhe je Ebene; die Amateurligen haben keine Plätze und bekommen nur einen schmalen Streifen
    var full = levels.filter(function (l) { return maxN[l] || l < hi; }).length, BH = [0, 250, 190, 160, 136, 114, 100][full] || 90, SLIM = 58, at = {}, H = top;
    levels.forEach(function (l) { at[l] = [H, maxN[l] || l < hi ? BH : SLIM]; H += at[l][1]; });
    H += foot;
    var x = function (i) { return pl + (i + 0.5) * cw; };
    var bandY = function (lvl) { return at[lvl][0]; };
    var py = function (r) {
      var y0 = bandY(r.level) + STRIP + PAD, h = at[r.level][1] - STRIP - 2 * PAD, n = Math.max(2, maxN[r.level] || 18);
      return r.pl ? y0 + (r.pl - 1) * h / (n - 1) : y0 + h / 2;
    };
    var svg = '';
    levels.forEach(function (lvl, i) {
      var y0 = bandY(lvl), n = maxN[lvl] || 0;
      svg += '<rect class="vl-band' + (i % 2 ? ' alt' : '') + '" x="' + pl + '" y="' + y0 + '" width="' + (W - pl - pr) + '" height="' + (at[lvl][1] - 2) + '"/>' +
        '<text class="vl-lvl" x="8" y="' + (y0 + 15) + '">Ebene ' + lvl + '</text>';
      (n ? [1, 5, 10, 15, 20].concat(n) : []).filter(function (p, k, a) { return p <= n && a.indexOf(p) === k && (p === n || n - p > 2); }).forEach(function (p) {
        var yy = py({ level: lvl, pl: p });
        svg += '<line class="vl-grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (pl - 8) + '" y="' + (yy + 4) + '" text-anchor="end">' + p + '</text><text x="' + (W - pr + 8) + '" y="' + (yy + 4) + '">' + p + '</text>';
      });
    });
    svg += eras(years, x, cw, W - pr, H - foot);
    // Ligareform 2008: die 3. Liga kam dazu, alles darunter rutschte eine Ebene tiefer
    if (data.some(function (d) { return d[2007] && d[2008] && d[2007].real && d[2008].real && d[2008].level >= 4; }) && years.indexOf(2008) > 0) {
      var rx = x(years.indexOf(2008)) - cw / 2;
      svg += '<line class="vl-reform" x1="' + rx + '" x2="' + rx + '" y1="' + top + '" y2="' + (H - foot) + '"/><text class="vl-reformtext" x="' + (rx + 5) + '" y="14">2008: neue 3. Liga</text>';
    }
    // Liganame am Beginn jeder Zugehörigkeit, gekürzt auf den Platz bis zum nächsten Namen derselben Ebene
    var names = [];
    years.forEach(function (yr, i) {
      var r = data[0][yr], b = data[0][yr - 1];
      if (r && (!b || b.liga !== r.liga || b.level !== r.level)) names.push({ i: i, l: r.level, t: r.liga });
    });
    var text = '', end = {}, CH = 6.4;
    names.forEach(function (n, k) {
      var nx = names.slice(k + 1).filter(function (m) { return m.l === n.l; })[0], off = Math.min(11, cw / 2);
      var x0 = x(n.i) - off, room = (nx ? x(nx.i) - off : W - pr) - x0 - 8, t = n.t;
      // am rechten Rand zu wenig Platz: Name endet am Rand, wenn links davon frei ist
      if (!nx && t.length * CH > room) { var back = W - pr - 6 - t.length * CH; if (back > (end[n.l] || pl) + 8) { x0 = back; room = t.length * CH + 1; } }
      var fit = Math.floor(room / CH);
      if (t.length > fit) t = fit >= 6 ? t.slice(0, fit - 1).trim() + '…' : '';
      if (t) { text += '<text class="vl-name" x="' + x0 + '" y="' + (bandY(n.l) + 15) + '">' + esc(t) + '</text>'; end[n.l] = x0 + t.length * CH; }
    });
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
    var c0 = color(0), R = cw >= 28 ? 11 : 9;
    if (vs) svg += line(data[1], color(1), 1) + '<g class="vl-dots">' + years.map(function (yr, i) { var r = data[1][yr]; return r ? '<circle cx="' + x(i) + '" cy="' + py(r) + '" r="5" fill="' + color(1) + '"/>' : ''; }).join('') + '</g>';
    svg += line(data[0], c0, 0) + text + '<g class="vl-nodes">' + years.map(function (yr, i) {
      var r = data[0][yr];
      if (!r) return '';
      return '<g class="nd' + (r.move ? ' ' + r.move : '') + (r.live ? ' live' : '') + '"><circle cx="' + x(i) + '" cy="' + py(r) + '" r="' + R + '"' + (r.move ? '' : ' stroke="' + c0 + '"') + '/><text x="' + x(i) + '" y="' + (py(r) + 4) + '" text-anchor="middle">' + (r.pl || '–') + '</text></g>';
    }).join('') + '</g>' + yearAxis(years, x, cw, H - 8);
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
    return '<div class="card vl-card"><div class="card-head"><h2>Verlauf der Platzierungen</h2><span class="note">jede Saison seit 2000/01, alle Ligen übereinander</span><span class="grow"></span>' + vsTools(id) + '</div>' +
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
