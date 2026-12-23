/* Fußballrechner – Karten: Vereine einer Liga auf der Deutschlandkarte (zoomen mit Mausrad, + und −, verschieben mit der Maus)
   und die Seite Bundesländer (Vergleich, Titel, Vereine je Land). Umrisse: js/umrisse.js, Orte: koordinaten.js. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;
  var W = 640, H = 760, PAD = 18, SIZE = 36, ZOOM_MAX = 24, SLACK = 0.15;
  function features(names) {
    var all = ((globalThis.window || globalThis).FR_STATES || {}).features || [];
    return names ? all.filter(function (f) { return names.indexOf(f.properties.name) >= 0; }) : all;
  }
  function polys(f) { return f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates]; }
  // Ausschnitt so groß wie die gezeigten Länder; px rechnet Länge und Breite in Bildpunkte um
  function projection(feats, w, h, pad) {
    var cos = Math.cos(51.2 * Math.PI / 180), x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    feats.forEach(function (f) { polys(f).forEach(function (p) { p.forEach(function (r) { r.forEach(function (c) {
      x0 = Math.min(x0, c[0] * cos); x1 = Math.max(x1, c[0] * cos); y0 = Math.min(y0, -c[1]); y1 = Math.max(y1, -c[1]);
    }); }); }); });
    var sc = Math.min((w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0)), ox = (w - (x1 - x0) * sc) / 2, oy = (h - (y1 - y0) * sc) / 2;
    return function (lon, lat) { return [(lon * cos - x0) * sc + ox, (-lat - y0) * sc + oy]; };
  }
  function pathOf(f, px) {
    return polys(f).map(function (p) { return p.map(function (r) { return r.map(function (c, i) { var q = px(c[0], c[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z'; }).join(''); }).join('');
  }
  // ---------- Karte mit Wappen ----------
  UI.clubMap = function (ids, label, states) {
    var feats = features(states), coords = (globalThis.window || globalThis).FR_COORDS || {};
    var px = projection(feats, W, H, PAD);
    var marks = ids.filter(function (id) { return coords[id]; }).map(function (id) {
      var c = coords[id], q = px(c[1], c[0]);
      return { id: id, x0: q[0], y0: q[1], x: q[0], y: q[1], place: c[2] || '' };
    }).sort(function (a, b) { return a.y0 - b.y0; }); // südliche Wappen liegen oben, wie Stecknadeln
    spread(marks, SIZE * gap(1), SIZE);
    return '<div class="map-fit"><svg class="de-map liga-map" viewBox="0 0 ' + W + ' ' + H + '" style="background:#1d4f86" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Karte ' + esc(label) + '">' +
      '<g fill="#3c8fd4" stroke="#163e6b" stroke-width="1.1" fill-rule="evenodd">' + feats.map(function (f) { return '<path vector-effect="non-scaling-stroke" d="' + pathOf(f, px) + '"><title>' + esc(f.properties.name) + '</title></path>'; }).join('') + '</g>' +
      marks.map(function (m) {
        return '<a class="mk" href="#/verein/' + m.id + '" draggable="false" aria-label="' + esc(FR.nameOf(m.id)) + '"><title>' + esc(FR.nameOf(m.id) + (m.place ? ' · ' + m.place : '')) + '</title><image href="' + esc(FR.team(m.id).crest) + '" data-x0="' + m.x0.toFixed(1) + '" data-y0="' + m.y0.toFixed(1) +
          '" x="' + (m.x - SIZE / 2).toFixed(1) + '" y="' + (m.y - SIZE / 2).toFixed(1) + '" width="' + SIZE + '" height="' + SIZE + '"></image></a>';
      }).join('') + '</svg><div class="map-zoom"><button data-mapzoom="in" title="Hineinzoomen" aria-label="Hineinzoomen">+</button><button data-mapzoom="out" title="Herauszoomen" aria-label="Herauszoomen">−</button><button data-mapzoom="reset" title="Ganze Karte" aria-label="Ganze Karte">⤢</button></div></div>';
  };
  // Abstand in Wappenbreiten: herausgezoomt dürfen sich Wappen zur Hälfte überlappen, ab 4-fach stehen sie frei
  function gap(k) { return Math.min(1.07, 0.5 + 0.57 * Math.max(0, k - 1) / 3); }
  function spread(marks, min, size) {
    marks.forEach(function (m) { m.x = m.x0; m.y = m.y0; });
    for (var n = 0, moved = true; n < 30 && moved; n++) {
      moved = false;
      for (var i = 0; i < marks.length; i++) for (var j = i + 1; j < marks.length; j++) {
        var a = marks[i], b = marks[j], dx = b.x - a.x, dy = b.y - a.y;
        if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d >= min) continue;
        if (d < 0.01) { dx = 1; dy = 0; d = 1; var p0 = min / 2; a.x -= p0; b.x += p0; moved = true; continue; }
        var p = (min - d) / 2; a.x -= dx / d * p; a.y -= dy / d * p; b.x += dx / d * p; b.y += dy / d * p; moved = true;
      }
    }
    marks.forEach(function (m) { m.x = Math.max(size / 2, Math.min(W - size / 2, m.x)); m.y = Math.max(size / 2, Math.min(H - size / 2, m.y)); });
  }
  // Zoomen: gleitet weich zum Ziel, die Wappen behalten ihre Größe auf dem Bildschirm und rücken an ihre echte Lage
  function cur(svg) { return svg._cur || (svg._cur = { x: 0, y: 0, w: W }); }
  function marksOf(svg) {
    return svg._marks || (svg._marks = Array.prototype.map.call(svg.querySelectorAll('.mk image'), function (el) { return { el: el, x0: +el.getAttribute('data-x0'), y0: +el.getAttribute('data-y0') }; }));
  }
  function apply(svg, v, final) {
    svg._cur = v;
    svg.setAttribute('viewBox', v.x.toFixed(2) + ' ' + v.y.toFixed(2) + ' ' + v.w.toFixed(2) + ' ' + (v.w * H / W).toFixed(2));
    var k = W / v.w, size = SIZE / k, list = marksOf(svg);
    if (svg._k !== k && (final || !svg._k || Math.abs(k / svg._k - 1) > 0.04)) { spread(list, size * gap(k), size); svg._k = k; }
    list.forEach(function (m) {
      if (m.x == null) { m.x = m.x0; m.y = m.y0; }
      m.el.setAttribute('x', (m.x - size / 2).toFixed(2)); m.el.setAttribute('y', (m.y - size / 2).toFixed(2));
      m.el.setAttribute('width', size.toFixed(2)); m.el.setAttribute('height', size.toFixed(2));
    });
  }
  function go(svg, v, smooth) {
    var w = Math.max(W / ZOOM_MAX, Math.min(W, v.w)), h = w * H / W, mx = w * SLACK, my = h * SLACK;
    if (w >= W) mx = my = 0;
    var t = svg._target = { x: Math.max(-mx, Math.min(W - w + mx, v.x)), y: Math.max(-my, Math.min(H - h + my, v.y)), w: w };
    if (!smooth || (globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { cancelAnimationFrame(svg._anim || 0); svg._anim = 0; apply(svg, t, true); return; }
    if (svg._anim) return;
    var step = function () {
      var c = cur(svg), z = svg._target;
      if (!svg.isConnected) { svg._anim = 0; return; }
      var n = { x: c.x + (z.x - c.x) * 0.22, y: c.y + (z.y - c.y) * 0.22, w: c.w * Math.pow(z.w / c.w, 0.22) };
      var done = Math.abs(z.w - n.w) < 0.05 && Math.abs(z.x - n.x) < 0.05 && Math.abs(z.y - n.y) < 0.05;
      apply(svg, done ? z : n, done);
      svg._anim = done ? 0 : requestAnimationFrame(step);
    };
    svg._anim = requestAnimationFrame(step);
  }
  function zoomAt(svg, factor, cx, cy) {
    var c = cur(svg), t = svg._target || c, p = { x: t.x + t.w / 2, y: t.y + t.w * H / W / 2 };
    if (cx != null) {
      var m = svg.getScreenCTM(); if (!m) return;
      var q = new DOMPoint(cx, cy).matrixTransform(m.inverse()), r = t.w / c.w;
      p = { x: t.x + (q.x - c.x) * r, y: t.y + (q.y - c.y) * r }; // Punkt unter der Maus bleibt, wo er ist
    }
    var w = Math.max(W / ZOOM_MAX, Math.min(W, t.w / factor)), f = w / t.w;
    go(svg, { x: p.x - (p.x - t.x) * f, y: p.y - (p.y - t.y) * f, w: w }, true);
  }
  if (globalThis.document && document.addEventListener) {
    var svgOf = function (ev) { return ev.target.closest && ev.target.closest('svg.liga-map'); }, drag = null, dragged = false;
    document.addEventListener('wheel', function (ev) {
      var svg = svgOf(ev); if (!svg) return;
      ev.preventDefault();
      zoomAt(svg, Math.pow(1.0018, -(ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaY)), ev.clientX, ev.clientY);
    }, { passive: false });
    document.addEventListener('dblclick', function (ev) { var svg = svgOf(ev); if (svg && !ev.target.closest('.mk')) { ev.preventDefault(); zoomAt(svg, ev.shiftKey ? 0.5 : 2, ev.clientX, ev.clientY); } });
    document.addEventListener('dragstart', function (ev) { if (svgOf(ev)) ev.preventDefault(); });
    document.addEventListener('pointerdown', function (ev) {
      var svg = svgOf(ev); dragged = false;
      if (!svg || ev.button !== 0) return;
      var c = cur(svg); drag = { svg: svg, id: ev.pointerId, px: ev.clientX, py: ev.clientY, x: c.x, y: c.y };
    });
    document.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      if (!dragged && Math.abs(ev.clientX - drag.px) + Math.abs(ev.clientY - drag.py) < 5) return;
      dragged = true; drag.svg.classList.add('is-dragging');
      var r = drag.svg.getBoundingClientRect(), c = cur(drag.svg), s = Math.max(c.w / r.width, c.w * H / W / r.height);
      go(drag.svg, { x: drag.x - (ev.clientX - drag.px) * s, y: drag.y - (ev.clientY - drag.py) * s, w: c.w }, false);
    });
    var end = function (ev) { if (drag && ev.pointerId === drag.id) { drag.svg.classList.remove('is-dragging'); drag = null; } };
    document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
    document.addEventListener('click', function (ev) {
      if (dragged && svgOf(ev)) { ev.preventDefault(); ev.stopPropagation(); dragged = false; return; } // verschoben, nicht angeklickt
      var b = ev.target.closest && ev.target.closest('[data-mapzoom]'); if (!b) return;
      var svg = b.closest('.map-fit').querySelector('svg.liga-map'), how = b.getAttribute('data-mapzoom');
      if (how === 'reset') go(svg, { x: 0, y: 0, w: W }, true); else zoomAt(svg, how === 'in' ? 1.6 : 1 / 1.6);
    }, true);
  }
  // Länder einer Liga: Regionalliga ihr Gebiet, 4. Liga ihre Hälfte, darüber ganz Deutschland
  FR.statesOfLeague = function (lid) {
    var l = FR.L[lid];
    return l.states ? l.states : l.half ? FR.STATES.filter(function (s) { return FR.halfOfState(s) === l.half; }) : null;
  };
  UI.leagueTabs.karte = function (season, lid) {
    return '<div class="map-only">' + UI.clubMap(season.leagues[lid].teams, FR.L[lid].name, FR.statesOfLeague(lid)) + '</div>';
  };

  // ---------- Bundesländer ----------
  var GROUPS = [['BL', 'BL', 'Bundesliga'], ['BL2', '2. BL', '2. Bundesliga'], ['BL3', '3. BL', '3. Bundesliga'], ['L4', '4. Liga', '4. Liga Nordost und Südwest'], ['RG', 'RL', 'Regionalligen']];
  var groupOf = function (lid) { return FR.L[lid].level === 4 ? 'L4' : FR.L[lid].level === 5 ? 'RG' : lid; };
  var SCOPES = [['all', 'Gesamt'], ['calc', 'Im Rechner'], ['real', 'In echt']];
  function scope() { return UI.opts.landScope || 'all'; }
  // Titel eines Vereins: Deutscher Meister, DFB-Pokal, DFL-Pokal (den DFL-Pokal gibt es nur im Rechner)
  function titlesOf(x, sc) {
    var r = sc !== 'calc', c = sc !== 'real';
    return { dm: (r ? x.real.dm : 0) + (c ? x.calc.bl : 0), dfb: (r ? x.real.dfb : 0) + (c ? x.calc.dfb : 0), dfl: c ? x.calc.dfl : 0 };
  }
  FR.stateStats = function (season, sc) {
    var by = {}, rep = FR.ansehenAt(season.year);
    FR.STATES.forEach(function (s) { by[s] = { st: s, n: 0, dm: 0, dfb: 0, dfl: 0, rep: 0, top: '', sp: 0, s: 0, u: 0, nl: 0, tg: 0, gt: 0, clubs: {} }; GROUPS.forEach(function (g) { by[s][g[0]] = 0; }); });
    FR.LEAGUES.forEach(function (l) {
      season.leagues[l.id].teams.forEach(function (id) { var x = by[FR.team(id).bl]; if (x) { x.n++; x[groupOf(l.id)]++; (x.clubs[l.id] = x.clubs[l.id] || []).push(id); } });
      FR.leagueGames(season, l.id).forEach(function (g) {
        if (g.hg == null) return;
        [[g.h, g.hg, g.ag], [g.a, g.ag, g.hg]].forEach(function (z) {
          var x = by[FR.team(z[0]).bl]; if (!x) return;
          x.sp++; x.tg += z[1]; x.gt += z[2]; if (z[1] > z[2]) x.s++; else if (z[1] === z[2]) x.u++; else x.nl++;
        });
      });
    });
    FR.TEAM_LIST.forEach(function (t) { var x = by[t.bl], v = rep[t.id] || 0; if (!x) return; x.rep += v; if (!x.top || v > (rep[x.top] || 0)) x.top = t.id; });
    FR.titleSplit().forEach(function (r) { var x = by[FR.team(r.id).bl]; if (!x) return; var t = titlesOf(r, sc || 'all'); x.dm += t.dm; x.dfb += t.dfb; x.dfl += t.dfl; });
    return FR.STATES.map(function (s) { return by[s]; });
  };
  // Duelle der Länder: alle Ligaspiele im Rechner zwischen Vereinen verschiedener Bundesländer
  function duelsOf(season) {
    var out = {};
    var add = function (a, b, x, y) { var k = a + '|' + b, d = out[k] || (out[k] = [0, 0, 0, 0, 0]); d[x > y ? 0 : x === y ? 1 : 2]++; d[3] += x; d[4] += y; };
    FR.LEAGUES.forEach(function (l) { FR.leagueGames(season, l.id).forEach(function (g) {
      var a = FR.team(g.h).bl, b = FR.team(g.a).bl;
      if (g.hg == null || a === b) return;
      add(a, b, g.hg, g.ag); add(b, a, g.ag, g.hg);
    }); });
    return out;
  }
  FR.stateDuels = function (st) {
    var sum = {};
    FR.state.seasons.forEach(function (s) {
      var d = s.status === 'closed' ? FR.perm('landduell:' + s.year, function () { return duelsOf(s); }) : duelsOf(s);
      FR.STATES.forEach(function (o) { var x = d[st + '|' + o]; if (x) { var t = sum[o] || (sum[o] = [0, 0, 0, 0, 0]); x.forEach(function (v, i) { t[i] += v; }); } });
    });
    return Object.keys(sum).map(function (o) { var t = sum[o]; return { st: o, sp: t[0] + t[1] + t[2], s: t[0], u: t[1], n: t[2], tg: t[3], gt: t[4] }; }).sort(function (a, b) { return b.sp - a.sp || a.st.localeCompare(b.st, 'de'); });
  };
  var METRICS = [['n', 'Vereine in den Ligen'], ['BL', 'Bundesligisten'], ['dm', 'Deutsche Meister'], ['dfb', 'DFB-Pokalsiege'], ['dfl', 'DFL-Pokalsiege'], ['rep', 'Ansehen']];
  var LABEL_AT = { Brandenburg: [13.6, 51.75], Berlin: [13.4, 52.5], Niedersachsen: [9.3, 52.75], Bremen: [8.75, 53.12], Hamburg: [10.02, 53.55], 'Schleswig-Holstein': [9.7, 54.25], 'Rheinland-Pfalz': [7.4, 49.95], Saarland: [6.95, 49.38], Hessen: [9.0, 50.6], 'Mecklenburg-Vorpommern': [12.6, 53.75], 'Sachsen-Anhalt': [11.7, 51.95], Bayern: [11.4, 48.9], 'Baden-Württemberg': [9.05, 48.55], 'Nordrhein-Westfalen': [7.55, 51.5], Sachsen: [13.3, 51.05], 'Thüringen': [11.0, 50.9] };
  // Länder je dunkler, desto höher der Wert; Klick wählt das Land aus (rechts seine Top 10 nach Ansehen)
  function valueMap(rows, metric, on) {
    var feats = features(null), px = projection(feats, 560, 700, 8), max = Math.max.apply(null, rows.map(function (r) { return r[metric]; })) || 1, mix = FR.farben.mix;
    var small = { Berlin: 1, Bremen: 1, Hamburg: 1, Saarland: 1 };
    var byName = {}; rows.forEach(function (r) { byName[r.st] = r; });
    // Stadtstaaten zuletzt, damit sie über dem Land drumherum liegen
    feats = feats.slice().sort(function (a, b) { return (small[a.properties.name] || 0) - (small[b.properties.name] || 0); });
    // das gewählte Land davor, damit sein Rand ganz zu sehen ist (die Stadtstaaten bleiben obenauf)
    if (on && !small[on]) feats.sort(function (a, b) { var r = function (f) { var n = f.properties.name; return small[n] ? 2 : n === on ? 1 : 0; }; return r(a) - r(b); });
    var shape = '', text = '';
    feats.forEach(function (f) {
      var s = f.properties.name, v = byName[s][metric], t = v / max, q = px(LABEL_AT[s][0], LABEL_AT[s][1]);
      shape += '<a href="#/laender" data-act="landPick" data-v="' + esc(s) + '" class="' + (on === s ? 'on' : '') + '" aria-label="' + esc(s + ': ' + FR.fmt(v)) + '"><title>' + esc(s + ': ' + FR.fmt(v)) + '</title><path fill="' + mix('#e3edf8', '#0f3f78', Math.pow(t, 0.7)) + '" d="' + pathOf(f, px) + '"/></a>';
      text += '<text x="' + q[0].toFixed(1) + '" y="' + q[1].toFixed(1) + '" fill="' + (Math.pow(t, 0.7) > 0.45 ? '#ffffff' : '#10233a') + '" font-size="' + (small[s] ? 12 : metric === 'rep' ? 15 : 20) + '">' + (metric === 'rep' ? Math.round(v / 1000) + 'k' : FR.fmt(v)) + '</text>';
    });
    return '<svg class="land-map" viewBox="0 0 560 700" role="group" aria-label="Deutschlandkarte"><g>' + shape + '</g><g class="lbl">' + text + '</g></svg>';
  }
  function seg(act, list, val) { return '<span class="seg">' + list.map(function (x) { return '<button data-act="' + act + '" data-v="' + x[0] + '" class="' + (x[0] === val ? 'on' : '') + '" aria-pressed="' + (x[0] === val) + '">' + x[1] + '</button>'; }).join('') + '</span>'; }
  UI.actions.landScope = function (b) { UI.opts.landScope = b.getAttribute('data-v'); UI.renderKeep(); };
  UI.actions.landMetric = function (el) { UI.opts.landMetric = el.value; UI.renderKeep(); };
  UI.actions.landPick = function (b, e) {
    if (e && e.preventDefault) e.preventDefault();
    var v = b.getAttribute('data-v'); UI.opts.landPick = UI.opts.landPick === v ? '' : v; UI.renderKeep();
  };
  // Die zehn Vereine eines Landes mit dem meisten Ansehen, auch Amateure
  function top10(season, st) {
    var rep = FR.ansehenAt(season.year);
    var ids = FR.TEAM_LIST.filter(function (t) { return t.bl === st; }).map(function (t) { return t.id; }).sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); }).slice(0, 10);
    return '<div class="card"><div class="card-head"><h2>Stärkste Vereine</h2><span class="note">' + esc(st) + ' · Top 10 nach Ansehen</span><span class="grow"></span><button class="btn small" data-act="landPick" data-v="' + esc(st) + '" title="Auswahl aufheben" aria-label="Auswahl aufheben">✕</button></div><div class="card-body flush"><table class="t"><thead><tr><th>#</th><th class="l">Verein</th><th class="l">Liga</th><th>Ansehen</th></tr></thead><tbody>' + ids.map(function (id, i) {
      var l = FR.leagueOf(season, id);
      return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(id) + '</td><td class="l">' + (l ? esc(FR.L[l].name) : 'Amateure') + '</td><td class="num" data-sort="' + Math.round(rep[id] || 0) + '"><b>' + FR.fmt(rep[id] || 0) + '</b></td></tr>'; }).join('') + '</tbody></table></div><a class="btn land-open" href="#/laender/' + encodeURIComponent(st) + '">' + esc(st) + ' öffnen</a></div>';
  }
  function landLink(s) { return '<a href="#/laender/' + encodeURIComponent(s) + '"><b>' + esc(s) + '</b></a>'; }
  function cell(v, cls) { return '<td class="num' + (cls || '') + '">' + (v ? FR.fmt(v) : '<span class="muted">–</span>') + '</td>'; }
  function ppg(r) { return r.sp ? ((r.s * 3 + r.u) / r.sp).toFixed(2).replace('.', ',') : '–'; }
  function diff(d) { return '<td class="num ' + (d > 0 ? 'trend-up' : d < 0 ? 'trend-down' : '') + '">' + FR.signed(d) + '</td>'; }

  UI.pages.laender = function (route) {
    var season = UI.viewSeason(), st = FR.STATES.indexOf(route[1]) >= 0 ? route[1] : '';
    return st ? landPage(season, st) : overview(season);
  };
  function overview(season) {
    var sc = scope(), rows = FR.stateStats(season, sc), metric = UI.opts.landMetric || 'n', pick = FR.STATES.indexOf(UI.opts.landPick) >= 0 ? UI.opts.landPick : '';
    var list = rows.slice().sort(function (a, b) { return b.n - a.n || b.BL - a.BL || b.rep - a.rep; }), sum = {};
    ['n', 'BL', 'BL2', 'BL3', 'L4', 'RG', 'dm', 'dfb', 'dfl'].forEach(function (k) { sum[k] = rows.reduce(function (a, r) { return a + r[k]; }, 0); });
    var t1 = '<div class="card"><div class="card-head"><h2>Vergleich</h2><span class="note">Vereine in den Ligen ' + season.name + ' und Titel</span><span class="grow"></span>' + seg('landScope', SCOPES, sc) + '</div><div class="card-body flush"><table class="t land-t"><thead><tr><th class="l">Bundesland</th>' +
      GROUPS.map(function (g) { return '<th title="' + g[2] + '">' + g[1] + '</th>'; }).join('') + '<th>Vereine</th><th class="sep">Meister</th><th>DFB-Pokal</th><th>DFL-Pokal</th>' + (pick ? '' : '<th class="l sep">Stärkster Verein</th>') + '<th' + (pick ? ' class="sep"' : '') + '>Ansehen</th></tr></thead><tbody>' + list.map(function (r) {
        return '<tr' + (r.st === pick ? ' class="mark"' : '') + '><td class="l">' + landLink(r.st) + '</td>' + GROUPS.map(function (g) { return cell(r[g[0]]); }).join('') + '<td class="num"><b>' + r.n + '</b></td>' + cell(r.dm, ' sep') + cell(r.dfb) + cell(r.dfl) + (pick ? '' : '<td class="l sep team">' + (r.top ? UI.club(r.top) : '–') + '</td>') + '<td class="num' + (pick ? ' sep' : '') + '" data-sort="' + Math.round(r.rep) + '">' + FR.fmt(r.rep) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td class="l">Gesamt</td>' + GROUPS.map(function (g) { return '<td class="num">' + sum[g[0]] + '</td>'; }).join('') + '<td class="num">' + sum.n + '</td><td class="num sep">' + sum.dm + '</td><td class="num">' + sum.dfb + '</td><td class="num">' + sum.dfl + '</td>' + (pick ? '' : '<td class="sep"></td>') + '<td' + (pick ? ' class="sep"' : '') + '></td></tr></tfoot></table></div></div>';
    var perf = rows.slice().sort(function (a, b) { return (b.sp ? (b.s * 3 + b.u) / b.sp : -1) - (a.sp ? (a.s * 3 + a.u) / a.sp : -1) || b.sp - a.sp; });
    var t2 = '<div class="card"><div class="card-head"><h2>Ligaspiele ' + season.name + '</h2><span class="note">Alle Ligen zusammen, sortiert nach Punkten je Spiel</span></div><div class="card-body flush">' + (!rows.some(function (r) { return r.sp; }) ? '<div class="empty">In dieser Saison ist noch kein Ligaspiel gespielt.</div>' : '<table class="t"><thead><tr><th>#</th><th class="l">Bundesland</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>T/GT</th><th>Diff</th><th>Pkt je Spiel</th></tr></thead><tbody>' + perf.map(function (r, i) {
      return '<tr><td class="pos">' + (r.sp ? i + 1 : '–') + '</td><td class="l">' + landLink(r.st) + '</td><td class="num">' + r.sp + '</td><td class="num">' + r.s + '</td><td class="num">' + r.u + '</td><td class="num">' + r.nl + '</td><td class="num">' + UI.tgt(r.tg, r.gt) + '</td>' + diff(r.tg - r.gt) + '<td class="num"><b>' + ppg(r) + '</b></td></tr>'; }).join('') + '</tbody></table>') + '</div></div>';
    return '<div class="page-head"><h1>Bundesländer</h1><span class="sub">' + season.name + '</span></div><div class="land-grid"><div class="card land-side"><div class="card-head"><h2>Karte</h2><span class="grow"></span><select class="field" data-act-change="landMetric" aria-label="Was die Karte zeigt">' +
      METRICS.map(function (m) { return '<option value="' + m[0] + '"' + (m[0] === metric ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div>' + valueMap(rows, metric, pick) + '<p class="note">Je dunkler, desto mehr. Klick auf ein Land zeigt rechts seine Top 10 nach Ansehen.</p></div><div class="land-main">' + (pick ? '<div class="land-top">' + t1 + top10(season, pick) + '</div>' : t1) + t2 + '</div></div>';
  }
  function landPage(season, st) {
    var sc = scope(), rows = FR.stateStats(season, sc), me = rows.filter(function (r) { return r.st === st; })[0], rep = FR.ansehenAt(season.year);
    var rank = function (k) { return me[k] ? rows.filter(function (r) { return r[k] > me[k]; }).length + 1 : 0; };
    var kpi = function (k, label) { return '<div class="card"><b>' + FR.fmt(me[k]) + '</b><span>' + label + (rank(k) ? ' · Rang ' + rank(k) : '') + '</span></div>'; };
    var ids = [].concat.apply([], FR.LEAGUES.map(function (l) { return me.clubs[l.id] || []; }));
    var leagues = FR.LEAGUES.filter(function (l) { return me.clubs[l.id]; }).map(function (l) {
      var tab = FR.table(season, l.id), zones = UI.zonesFor(season, l.id, tab);
      return '<tr class="sec"><td class="l" colspan="5"><a href="#/liga/' + l.id + '">' + esc(l.name) + '</a> <span class="muted">' + me.clubs[l.id].length + '</span></td></tr>' + tab.filter(function (r) { return FR.team(r.id).bl === st; }).map(function (r) {
        return '<tr class="' + (zones[r.id] ? 'z-' + zones[r.id] : '') + '"><td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + '</td><td class="num">' + r.sp + '</td><td class="num"><b>' + r.pkt + '</b></td><td class="num" data-sort="' + Math.round(rep[r.id] || 0) + '">' + FR.fmt(rep[r.id] || 0) + '</td></tr>'; }).join('');
    }).join('');
    var titles = FR.titleSplit().filter(function (x) { return FR.team(x.id).bl === st; }).map(function (x) { var t = titlesOf(x, sc); t.id = x.id; t.old = sc === 'calc' ? 0 : x.real.ddr; t.fdgb = sc === 'calc' ? 0 : x.real.fdgb; return t; })
      .filter(function (t) { return t.dm + t.dfb + t.dfl + t.old + t.fdgb; }).sort(function (a, b) { return b.dm - a.dm || b.dfb - a.dfb || b.dfl - a.dfl || b.old - a.old || b.fdgb - a.fdgb; });
    var ddr = titles.some(function (t) { return t.old || t.fdgb; });
    var duels = FR.stateDuels(st);
    return '<div class="page-head"><h1>' + esc(st) + '</h1><span class="sub">' + season.name + '</span><span class="grow"></span><a class="btn" href="#/laender">Alle Bundesländer</a></div>' +
      '<div class="kpi land-kpi">' + kpi('n', 'Vereine in den Ligen') + kpi('BL', 'Bundesligisten') + kpi('dm', 'Deutsche Meister') + kpi('dfb', 'DFB-Pokalsiege') + kpi('dfl', 'DFL-Pokalsiege') + kpi('rep', 'Ansehen') + '</div>' +
      '<div class="land-3"><div class="card"><div class="card-head"><h2>Vereine in den Ligen</h2></div><div class="card-body flush">' + (ids.length ? '<table class="t"><thead><tr><th>Platz</th><th class="l">Verein</th><th>Sp</th><th>Pkt</th><th>Ansehen</th></tr></thead><tbody>' + leagues + '</tbody></table>' : '<div class="empty">In dieser Saison kein Verein in den Ligen.</div>') + '</div></div>' +
      '<div class="land-col"><div class="card"><div class="card-head"><h2>Titel</h2><span class="grow"></span>' + seg('landScope', SCOPES, sc) + '</div><div class="card-body flush">' + (titles.length ? '<table class="t"><thead><tr><th class="l">Verein</th><th>Meister</th><th>DFB-Pokal</th><th>DFL-Pokal</th>' + (ddr ? '<th>DDR-Meister</th><th>FDGB-Pokal</th>' : '') + '</tr></thead><tbody>' + titles.map(function (t) {
        return '<tr><td class="l team">' + UI.club(t.id) + '</td>' + cell(t.dm) + cell(t.dfb) + cell(t.dfl) + (ddr ? cell(t.old) + cell(t.fdgb) : '') + '</tr>'; }).join('') + '</tbody></table>' : '<div class="empty">Noch kein Titel.</div>') + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Gegen andere Bundesländer</h2><span class="note">Alle Ligaspiele im Rechner</span></div><div class="card-body flush">' + (duels.length ? '<table class="t"><thead><tr><th class="l">Bundesland</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>T/GT</th><th>Diff</th><th>Pkt je Spiel</th></tr></thead><tbody>' + duels.map(function (r) {
        return '<tr><td class="l">' + landLink(r.st) + '</td><td class="num">' + r.sp + '</td><td class="num">' + r.s + '</td><td class="num">' + r.u + '</td><td class="num">' + r.n + '</td><td class="num">' + UI.tgt(r.tg, r.gt) + '</td>' + diff(r.tg - r.gt) + '<td class="num"><b>' + ppg(r) + '</b></td></tr>'; }).join('') + '</tbody></table>' : '<div class="empty">Noch kein Spiel gespielt.</div>') + '</div></div></div>' +
      '<div class="card land-club-map">' + UI.clubMap(ids, st, [st]) + '</div></div>';
  }
})(globalThis.FR = globalThis.FR || {});
