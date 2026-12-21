/* Fußballrechner – Startseite aus Kacheln, frei angeordnet.
   Raster: 12 Spalten, Zeilen zu 8 px. Jede Kachel hat eine Stelle (x, y), eine Breite und auf Wunsch eine feste Höhe.
   Ziehen: Kachel an beliebiger Stelle packen und dort loslassen, wo sie hin soll; was im Weg ist, rutscht darunter.
   Größe: Ecke unten rechts ziehen (Doppelklick darauf: Höhe wieder automatisch).
   Rechtsklick: Kacheln hinzufügen (an der Stelle des Klicks), Breite, Liga, Entfernen, Zurücksetzen.
   Die Anordnung steht in den Einstellungen des Spielstands: settings.start = { v: 2, items: [...] }. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;

  var COLS = 12, ROW = 8, GAP = 16;
  var SIZES = [[3, '¼'], [4, '⅓'], [6, '½'], [8, '⅔'], [12, 'ganz']];
  var W = {}; // Kachelarten: { title, w (Standardbreite), opt ('liga' | 'land'), label(item), render(season, breite, item) }
  var DEFAULT = [
    { id: 'kpi', t: 'kpi', x: 0, y: 0, w: 12 }, { id: 'ligen', t: 'ligen', x: 0, y: 1, w: 8 }, { id: 'chronik', t: 'chronik', x: 8, y: 1, w: 4 },
    { id: 'dfb', t: 'dfb', x: 0, y: 2, w: 8 }, { id: 'ansehen', t: 'ansehen', x: 0, y: 3, w: 12 }, { id: 'ruhm', t: 'ruhm', x: 0, y: 4, w: 12 }
  ];

  function items() {
    var s = FR.state.settings.start, list;
    if (s && s.v === 2 && Array.isArray(s.items)) list = s.items;
    else if (s && Array.isArray(s.order)) list = fromOld(s);
    else list = DEFAULT;
    return list.filter(function (it) { return W[it.t]; }).map(function (it) { var c = {}; Object.keys(it).forEach(function (k) { c[k] = it[k]; }); return c; });
  }
  // frühere Anordnung (Reihenfolge und Breiten) in Zeilen umlegen
  function fromOld(s) {
    var out = [], x = 0, row = 0;
    s.order.forEach(function (id) {
      if ((s.hidden || []).indexOf(id) >= 0 || !W[id]) return;
      var w = (s.size && s.size[id]) || W[id].w || 6;
      if (x + w > COLS) { row++; x = 0; }
      out.push({ id: id, t: id, x: x, y: row, w: w });
      x += w;
    });
    return out;
  }
  function store(list) { FR.state.settings.start = { v: 2, items: list }; FR.save(); }
  function titleOf(it) { var d = W[it.t]; return d.label ? d.label(it) : d.title; }

  // ---------- Seite ----------
  var lastPos = {}, lastHeight = 0, fitCache = {};
  UI.pages.start = function () {
    var season = FR.current(FR.state), list = items();
    Object.keys(fitCache).forEach(function (id) { fitCache[id].key = ''; }); // Inhalt kann sich geändert haben: neu prüfen
    var banner = '';
    if (FR.canUndoSeason(FR.state)) banner = '<div class="banner"><div class="grow"><strong>Neue Saison ' + season.name + '</strong><br>Noch ist nichts eingetragen. Der Saisonwechsel lässt sich zurücknehmen.</div>' +
      '<button class="btn" data-act="undoSeason">Saisonwechsel zurücknehmen</button></div>';
    var tiles = list.map(function (it) {
      var html;
      try { html = W[it.t].render(season, it.w, it, it.h && fitCache[it.id] ? fitCache[it.id].lvl : 0); } catch (e) { console.error(e); html = card(titleOf(it), '<div class="empty">Konnte nicht angezeigt werden.</div>'); }
      var top = (lastPos[it.id] != null ? lastPos[it.id] : it.y) * ROW;
      var style = 'left:calc((100% + ' + GAP + 'px) * ' + it.x + ' / ' + COLS + ');width:calc((100% + ' + GAP + 'px) * ' + it.w + ' / ' + COLS + ' - ' + GAP + 'px);top:' + top + 'px';
      return '<section class="w2' + (it.h ? ' fixed' : '') + '" data-id="' + esc(it.id) + '" data-t="' + esc(it.t) + '" style="' + style + '">' +
        '<div class="w-in"' + (it.h ? ' style="height:' + (it.h * ROW - GAP) + 'px"' : '') + '>' + html + '</div>' +
        '<span class="w-rs" title="Größe ändern · Doppelklick: Höhe automatisch"></span></section>';
    }).join('');
    var hint = '<div class="dash-bar"><span class="grow"></span><span class="note">Kacheln ziehen, wohin du willst · Ecke unten rechts: Größe · Rechtsklick: hinzufügen, Breite, entfernen</span></div>';
    var tools = FR.state.settings.tools ? '<div class="card" style="margin-top:16px"><div class="card-head"><h3>Testwerkzeuge</h3></div><div class="card-body inline">' +
      '<button class="btn" data-act="simSeason">Ganze Saison auswürfeln</button><button class="btn" data-act="simLeagues">Nur Ligen auswürfeln</button><button class="btn" data-act="simCups">Pokale auswürfeln</button>' +
      '<span class="note">Würfelt alle offenen Spiele zufällig aus, ohne Vereinsstärke. Nur zum Testen.</span></div></div>' : '';
    return banner + hint + '<div class="dash2" style="height:' + (lastHeight || 600) + 'px">' + (tiles || '<div class="dash-empty">Rechtsklick, um Kacheln hinzuzufügen.</div>') + '</div>' + tools;
  };

  // ---------- Anordnen ----------
  function colW(dash) { return (dash.clientWidth + GAP) / COLS; }
  function tileEl(dash, id) {
    var list = dash.querySelectorAll('.w2');
    for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-id') === id) return list[i];
    return null;
  }
  // Höhe je Kachel in Zeilen (feste Höhe oder gemessener Inhalt)
  function measure(dash, list) {
    var hs = {};
    list.forEach(function (it) {
      var el = tileEl(dash, it.id);
      var px = it.h ? it.h * ROW - GAP : el ? el.firstElementChild.offsetHeight : 240;
      hs[it.id] = Math.max(1, Math.ceil((px + GAP) / ROW));
    });
    return hs;
  }
  // Kacheln der Reihe nach (oben zuerst) an ihre Stelle setzen; ist dort schon etwas, rutscht die Kachel darunter.
  // first: diese Kachel zuerst (die gerade gezogene oder neue), damit sie genau dort landet und die anderen weichen.
  function place(list, hs, first) {
    var placed = [], out = {};
    list.slice().sort(function (a, b) { return (b.id === first) - (a.id === first) || a.y - b.y || a.x - b.x; }).forEach(function (it) {
      var h = hs[it.id] || 1, w = Math.max(1, Math.min(COLS, it.w)), x = Math.max(0, Math.min(COLS - w, it.x)), y = Math.max(0, it.y || 0), hit;
      do {
        hit = null;
        placed.forEach(function (p) { if (x < p.x + p.w && p.x < x + w && y < p.y + p.h && p.y < y + h && (!hit || p.y + p.h > hit.y + hit.h)) hit = p; });
        if (hit) y = hit.y + hit.h;
      } while (hit);
      placed.push({ x: x, y: y, w: w, h: h });
      out[it.id] = { x: x, y: y, w: w, h: h };
    });
    return out;
  }
  // Die Chronik (ohne feste Höhe) reicht so weit wie die Kacheln neben ihr; die Liste scrollt innen
  function fitChronicle(dash, list, pos) {
    var changed = false;
    list.forEach(function (it) {
      if (it.t !== 'chronik' || it.h) return;
      var el = tileEl(dash, it.id), feed = el && el.querySelector('.feed.chron'), p = pos[it.id];
      if (!feed) return;
      var nb = 0;
      list.forEach(function (o) {
        var q = pos[o.id];
        if (o === it || !q || (q.x < p.x + p.w && p.x < q.x + q.w)) return;
        if (q.y >= p.y - 2 && q.y < p.y + 6) nb = Math.max(nb, q.y + q.h);
      });
      if (!nb) return;
      var mh = Math.max(240, feed.offsetHeight + (nb - (p.y + p.h)) * ROW);
      if (Math.abs(mh - feed.offsetHeight) > ROW) { feed.style.maxHeight = mh + 'px'; changed = true; }
    });
    return changed;
  }
  // Feste Höhe: die Kachel zeigt so viel, wie hineinpasst (weniger Zeilen, kompakter); sonst scrollt sie innen
  function overflows(inner) {
    if (inner.scrollHeight > inner.clientHeight + 2) return true;
    return Array.prototype.some.call(inner.querySelectorAll(':scope > .card > :not(.card-head)'), function (el) { return el.scrollHeight > el.clientHeight + 2; });
  }
  function adaptFit(dash, list) {
    var season = FR.current(FR.state);
    list.forEach(function (it) {
      var def = W[it.t], el = tileEl(dash, it.id);
      if (!el || !def.levels) return;
      var inner = el.firstElementChild, key = it.w + 'x' + (it.h || 0), c = fitCache[it.id];
      if (!it.h) { if (c && c.lvl) { delete fitCache[it.id]; inner.innerHTML = def.render(season, it.w, it, 0); } return; }
      if (c && c.key === key) return;
      var lvl = 0;
      inner.innerHTML = def.render(season, it.w, it, 0);
      while (overflows(inner) && lvl < def.levels) { lvl++; inner.innerHTML = def.render(season, it.w, it, lvl); }
      fitCache[it.id] = { key: key, lvl: lvl };
    });
  }
  var busy = false;
  UI.dashLayout = function () {
    if (!globalThis.document) return;
    var dash = document.querySelector('#main .dash2');
    if (!dash || busy || drag) return;
    if (dash.clientWidth < 700) { dash.classList.add('stacked'); dash.style.height = ''; return; }
    dash.classList.remove('stacked');
    busy = true;
    var list = items();
    adaptFit(dash, list);
    var hs = measure(dash, list), pos = place(list, hs);
    if (fitChronicle(dash, list, pos)) { hs = measure(dash, list); pos = place(list, hs); }
    var bottom = 0;
    list.forEach(function (it) {
      var el = tileEl(dash, it.id), p = pos[it.id];
      if (!el) return;
      el.style.top = p.y * ROW + 'px';
      lastPos[it.id] = p.y;
      bottom = Math.max(bottom, p.y + p.h);
    });
    lastHeight = Math.max(bottom * ROW, 200);
    dash.style.height = lastHeight + 'px';
    busy = false;
    if (globalThis.ResizeObserver && !dash._ro) {
      var ro = dash._ro = new ResizeObserver(function () { requestAnimationFrame(UI.dashLayout); });
      Array.prototype.forEach.call(dash.querySelectorAll('.w2 > .w-in'), function (w) { ro.observe(w); });
    }
  };
  // Landet eine Kachel mitten auf einer anderen, nimmt sie deren Platz ein (oben bündig) und die andere rutscht darunter;
  // auf freier Fläche bleibt sie genau dort.
  function snapY(list, hs, it, x, y, w) {
    var others = place(list.filter(function (o) { return o.id !== it.id; }), hs), top = y;
    Object.keys(others).forEach(function (id) {
      var q = others[id];
      if (x < q.x + q.w && q.x < x + w && q.y < y && y < q.y + q.h) top = Math.min(top, q.y);
    });
    return top;
  }
  // Ablegen auf freier Fläche: ist dort weniger Platz als die Kachel breit ist (mindestens ¼), wird sie schmaler und füllt die Lücke
  function fitDrop(list, hs, it, col, x, y) {
    var others = place(list.filter(function (o) { return o.id !== it.id; }), hs), h = hs[it.id] || 20, occ = [];
    for (var c = 0; c < COLS; c++) occ[c] = Object.keys(others).some(function (id) { var q = others[id]; return c >= q.x && c < q.x + q.w && y < q.y + q.h && q.y < y + h; });
    if (occ[col]) return { x: x, w: it.w };
    var a = col, b = col + 1;
    while (a > 0 && !occ[a - 1]) a--;
    while (b < COLS && !occ[b]) b++;
    if (b - a >= it.w) return { x: Math.max(a, Math.min(b - it.w, x)), w: it.w };
    if (b - a >= 3) return { x: a, w: b - a };
    return { x: x, w: it.w };
  }
  // Nach Ziehen, Größe oder Hinzufügen: alle Stellen so speichern, wie sie jetzt liegen
  function commit(list, first, dash, snap) {
    dash = dash || document.querySelector('#main .dash2');
    var hs = dash ? measure(dash, list) : {};
    if (snap) { var f = findItem(list, first); if (f) f.y = snapY(list, hs, f, f.x, f.y, f.w); }
    var pos = place(list, hs, first);
    list.forEach(function (it) { var p = pos[it.id]; it.x = p.x; it.y = p.y; lastPos[it.id] = p.y; });
    store(list);
    UI.render();
  }

  // ---------- Ziehen und Größe ----------
  var drag = null, eatClick = false;
  function zoomOf(el) { var r = el.getBoundingClientRect(); return el.offsetWidth ? r.width / el.offsetWidth : 1; }
  function findItem(list, id) { return list.filter(function (it) { return it.id === id; })[0]; }
  function ghost(d, x, y, w, h) {
    var cw = colW(d.dash);
    d.ghost.style.left = x * cw + 'px'; d.ghost.style.top = y * ROW + 'px';
    d.ghost.style.width = (w * cw - GAP) + 'px'; d.ghost.style.height = (h * ROW - GAP) + 'px';
  }
  function finish(ok) {
    var d = drag;
    drag = null;
    if (!d) return;
    document.body.classList.remove('dash-dragging');
    if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
    if (!d.moved) return;
    eatClick = true;
    setTimeout(function () { eatClick = false; }, 0);
    if (!ok) { UI.render(); return; }
    var list = items(), it = findItem(list, d.id);
    if (!it) return;
    if (d.mode === 'move') { it.x = d.tx; it.y = d.ty; if (d.tw) it.w = d.tw; } else { it.w = d.tw; it.h = d.th; }
    commit(list, it.id, d.dash, d.mode === 'move');
  }
  if (globalThis.document) {
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || drag) return;
      var tile = e.target.closest && e.target.closest('#main .dash2:not(.stacked) > .w2');
      if (!tile) return;
      var rs = e.target.closest('.w-rs');
      if (!rs && e.target.closest('button, input, select, textarea, label, [contenteditable="true"]')) return;
      var dash = tile.parentNode;
      drag = { tile: tile, dash: dash, id: tile.getAttribute('data-id'), mode: rs ? 'size' : 'move', sx: e.clientX, sy: e.clientY, pid: e.pointerId,
        left: tile.offsetLeft, top: tile.offsetTop, w: tile.offsetWidth, h: tile.firstElementChild.offsetHeight, z: zoomOf(dash), moved: false };
      if (rs) e.preventDefault();
    });
    document.addEventListener('pointermove', function (e) {
      var d = drag;
      if (!d) return;
      var dx = (e.clientX - d.sx) / d.z, dy = (e.clientY - d.sy) / d.z;
      if (!d.moved) {
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        d.moved = true;
        d.tile.classList.add(d.mode === 'move' ? 'dragging' : 'sizing');
        d.ghost = document.createElement('div'); d.ghost.className = 'w-ghost'; d.dash.appendChild(d.ghost);
        document.body.classList.add('dash-dragging');
        try { d.tile.setPointerCapture(d.pid); } catch (x) { /* egal */ }
      }
      e.preventDefault();
      var it = findItem(items(), d.id), cw = colW(d.dash);
      if (!it) return;
      if (d.mode === 'move') {
        var l = Math.max(0, Math.min(d.dash.clientWidth - d.w, d.left + dx)), t = Math.max(0, d.top + dy);
        d.tile.style.left = l + 'px'; d.tile.style.top = t + 'px';
        d.tx = Math.max(0, Math.min(COLS - it.w, Math.round(l / cw))); d.ty = Math.max(0, Math.round(t / ROW));
        if (!d.list) { d.list = items(); d.hs = measure(d.dash, d.list); d.rect = d.dash.getBoundingClientRect(); }
        var col = Math.max(0, Math.min(COLS - 1, Math.floor((e.clientX - d.rect.left) / d.z / cw)));
        var f = fitDrop(d.list, d.hs, it, col, d.tx, d.ty);
        d.tx = f.x; d.tw = f.w;
        ghost(d, d.tx, snapY(d.list, d.hs, it, d.tx, d.ty, d.tw), d.tw, Math.ceil((d.h + GAP) / ROW));
      } else {
        d.tw = Math.max(2, Math.min(COLS - it.x, Math.round((d.w + dx + GAP) / cw)));
        d.th = Math.max(12, Math.round((Math.max(80, d.h + dy) + GAP) / ROW));
        d.tile.style.width = (d.tw * cw - GAP) + 'px';
        d.tile.firstElementChild.style.height = (d.th * ROW - GAP) + 'px';
        d.tile.classList.add('fixed');
        ghost(d, it.x, lastPos[it.id] != null ? lastPos[it.id] : it.y, d.tw, d.th);
      }
    });
    document.addEventListener('pointerup', function () { finish(true); });
    document.addEventListener('pointercancel', function () { finish(false); });
    document.addEventListener('click', function (e) { if (eatClick) { e.preventDefault(); e.stopPropagation(); eatClick = false; } }, true);
    document.addEventListener('dragstart', function (e) { if (e.target.closest && e.target.closest('#main .dash2')) e.preventDefault(); });
    document.addEventListener('dblclick', function (e) {
      var rs = e.target.closest && e.target.closest('#main .dash2 .w-rs');
      if (!rs) return;
      var list = items(), it = findItem(list, rs.parentNode.getAttribute('data-id'));
      if (it && it.h) { delete it.h; commit(list, it.id); }
    });
    // Rechtsklick: Menü
    document.addEventListener('contextmenu', function (e) {
      var dash = document.querySelector('#main .dash2');
      if (!dash || !e.target.closest || !e.target.closest('#main') || e.target.closest('input, textarea')) return;
      e.preventDefault();
      var tile = e.target.closest('.w2'), r = dash.getBoundingClientRect(), z = zoomOf(dash);
      var cx = Math.floor((e.clientX - r.left) / z / colW(dash)), cy = Math.floor((e.clientY - r.top) / z / ROW);
      openMenu(e.clientX, e.clientY, tile ? tile.getAttribute('data-id') : null, Math.max(0, Math.min(COLS - 1, cx)), Math.max(0, cy));
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest || !e.target.closest('.ctx')) closeMenu(); }, true);
    globalThis.addEventListener('scroll', closeMenu, true);
    globalThis.addEventListener('hashchange', closeMenu);
    var rt = null;
    globalThis.addEventListener('resize', function () { closeMenu(); clearTimeout(rt); rt = setTimeout(UI.dashLayout, 80); });
    // Notiz: beim Tippen speichern
    var nt = null;
    document.addEventListener('input', function (e) {
      var ta = e.target.closest && e.target.closest('textarea[data-note]');
      if (!ta) return;
      clearTimeout(nt);
      nt = setTimeout(function () {
        var list = items(), it = findItem(list, ta.getAttribute('data-note'));
        if (it) { it.text = ta.value; store(list); }
      }, 400);
    });
  }

  // ---------- Rechtsklick-Menü ----------
  function closeMenu() { var m = globalThis.document && document.querySelector('.ctx'); if (m) m.parentNode.removeChild(m); }
  function openMenu(px, py, id, cx, cy) {
    closeMenu();
    var list = items(), it = id ? findItem(list, id) : null, h = '';
    var addBtn = function (t, o, label) {
      var w = Math.min(W[t].w || 4, COLS), x = Math.min(cx, COLS - w);
      return '<button data-act="dashAdd" data-t="' + t + '"' + (o ? ' data-o="' + esc(o) + '"' : '') + ' data-x="' + x + '" data-y="' + cy + '">' + esc(label) + '</button>';
    };
    var optList = function (kind, fn) {
      return kind === 'liga' ? FR.LEAGUES.map(function (l) { return fn(l.id, l.name); }).join('') : FR.STATES.map(function (st) { return fn(st, st); }).join('');
    };
    if (it) {
      h += '<div class="ctx-h">' + esc(titleOf(it)) + '</div>' +
        '<div class="ctx-row"><span>Breite</span><span class="seg">' + SIZES.map(function (s) {
          return '<button class="' + (s[0] === it.w ? 'on' : '') + '" data-act="dashW" data-id="' + esc(it.id) + '" data-n="' + s[0] + '">' + s[1] + '</button>';
        }).join('') + '</span></div>';
      if (it.h) h += '<button data-act="dashAutoH" data-id="' + esc(it.id) + '">Höhe automatisch</button>';
      if (W[it.t].opt) h += '<div class="ctx-sub"><button>' + (W[it.t].opt === 'liga' ? 'Liga wechseln' : 'Bundesland wechseln') + '<i>›</i></button><div class="ctx-m' + (W[it.t].opt === 'land' ? ' two' : '') + '">' +
        optList(W[it.t].opt, function (v, name) { return '<button class="' + (v === it.o ? 'on' : '') + '" data-act="dashOpt" data-id="' + esc(it.id) + '" data-o="' + esc(v) + '">' + esc(name) + '</button>'; }) + '</div></div>';
      h += '<button class="danger" data-act="dashDel" data-id="' + esc(it.id) + '">Entfernen</button><hr>';
    }
    var plain = ['kpi', 'ligen', 'chronik', 'dfb', 'land', 'ansehen', 'ruhm', 'notiz'];
    h += '<div class="ctx-sub"><button>Hinzufügen<i>›</i></button><div class="ctx-m">' +
      plain.map(function (t) { return addBtn(t, null, W[t].title); }).join('') +
      ['tabelle', 'spieltag', 'lp'].map(function (t) {
        return '<div class="ctx-sub"><button>' + esc(W[t].title) + '<i>›</i></button><div class="ctx-m' + (W[t].opt === 'land' ? ' two' : '') + '">' +
          optList(W[t].opt, function (v, name) { return addBtn(t, v, name); }) + '</div></div>';
      }).join('') + '</div></div>' +
      '<button data-act="dashReset">Startseite zurücksetzen</button>';
    var m = document.createElement('div');
    m.className = 'ctx';
    m.innerHTML = h;
    document.body.appendChild(m);
    var vw = globalThis.innerWidth, vh = globalThis.innerHeight;
    m.style.left = Math.min(px, vw - m.offsetWidth - 8) + 'px';
    m.style.top = Math.min(py, vh - m.offsetHeight - 8) + 'px';
    if (px > vw - 520) m.classList.add('left');
    // Untermenüs im Fenster halten (nach oben schieben, wenn sie unten herausragen)
    m.addEventListener('mouseover', function (e) {
      var sub = e.target.closest && e.target.closest('.ctx-sub');
      var box = sub && sub.querySelector(':scope > .ctx-m');
      if (!box) return;
      box.style.top = '';
      var r = box.getBoundingClientRect(), over = r.bottom - (globalThis.innerHeight - 8);
      if (over > 0) box.style.top = (-6 - over) + 'px';
    });
  }
  function update(id, fn) {
    closeMenu();
    var list = items(), it = findItem(list, id);
    if (!it) return;
    fn(it, list);
    commit(list, it.id);
  }
  UI.actions.dashW = function (b) { update(b.getAttribute('data-id'), function (it) { it.w = +b.getAttribute('data-n'); it.x = Math.min(it.x, COLS - it.w); }); };
  UI.actions.dashAutoH = function (b) { update(b.getAttribute('data-id'), function (it) { delete it.h; }); };
  UI.actions.dashOpt = function (b) { update(b.getAttribute('data-id'), function (it) { it.o = b.getAttribute('data-o'); }); };
  UI.actions.dashDel = function (b) {
    closeMenu();
    var id = b.getAttribute('data-id'), list = items().filter(function (it) { return it.id !== id; });
    store(list); UI.render();
  };
  UI.actions.dashAdd = function (b) {
    closeMenu();
    var t = b.getAttribute('data-t'), list = items();
    var it = { id: t + '-' + Date.now().toString(36), t: t, x: +b.getAttribute('data-x'), y: +b.getAttribute('data-y'), w: W[t].w || 4 };
    if (b.getAttribute('data-o')) it.o = b.getAttribute('data-o');
    list.push(it);
    commit(list, it.id, null, true);
    UI.toast(titleOf(it) + ' hinzugefügt');
  };
  UI.actions.dashReset = function () { closeMenu(); FR.state.settings.start = null; lastPos = {}; FR.save(); UI.render(); UI.toast('Startseite wie am Anfang'); };

  // ---------- Kacheln ----------
  function card(title, body, right, cls) {
    return '<div class="card w-card' + (cls ? ' ' + cls : '') + '"><div class="card-head"><h3>' + title + '</h3><span class="grow"></span>' + (right || '') + '</div>' + body + '</div>';
  }

  W.kpi = { title: 'Saison', w: 12, levels: 2, render: function (season, n, it, fit) {
    var p = FR.progress(season), pct = p.leaguesTotal ? Math.round(100 * p.leagues / p.leaguesTotal) : 0;
    var items = [[season.name, 'Saison ' + FR.state.seasons.length + ' im Rechner'], [pct + ' %', 'Ligaspiele gespielt (' + FR.fmt(p.leagues) + ' von ' + FR.fmt(p.leaguesTotal) + ')'],
      [FR.fmt(p.cups.played), 'Pokalspiele entschieden (' + FR.fmt(p.cups.total) + ' angesetzt)'], [FR.fmt(FR.allMatches().length), 'Spiele insgesamt in deiner Fußballwelt']];
    if (fit) {
      var few = fit >= 2 ? items.slice(0, 2) : items;
      return '<div class="card kpi-strip c' + few.length + '">' + few.map(function (k) { return '<div><b>' + esc(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
    }
    if (n <= 4) return card('Saison', '<div class="card-body kpi-list">' + items.map(function (k) { return '<div><b>' + esc(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>'; }).join('') + '</div>');
    return '<div class="kpi c' + (n >= 12 ? 4 : 2) + '">' + items.map(function (k) { return '<div class="card"><b>' + esc(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
  } };

  // Zonenfarbe einer Zeile: Bundesliga Meister golden, Champions League blau, Europa League orange, Conference League
  // dunkelgrün; sonst nur Aufsteiger grün und Relegation orange
  function zoneOf(r, zones, lid) {
    if (lid === 'BL') { var b = zones[r.id]; return b === 'champ' || b === 'cl' || b === 'el' || b === 'ecl' ? b : ''; }
    var z = zones[r.id];
    return z === 'up' || z === 'rel' ? z : '';
  }
  W.ligen = { title: 'Ligen', w: 8, levels: 2, render: function (season, n, it, fit) {
    var compact = n <= 4 || fit >= 2, top = fit === 1 ? 1 : n >= 12 ? 4 : 3;
    var cards = FR.LEAGUES.map(function (l) {
      var tab = FR.table(season, l.id), c = FR.leagueCount(season, l.id), zones = UI.zonesFor(season, l.id, tab);
      var rows = tab.slice(0, compact ? 1 : top).map(function (r) {
        var z = zoneOf(r, zones, l.id);
        return '<div class="row' + (z ? ' z-' + z : '') + '"><span class="pl">' + r.pl + '.</span>' + UI.crest(r.id) + '<span class="club-name">' + esc(FR.shortName(r.id)) + '</span><span class="num">' + r.pkt + '</span></div>';
      }).join('');
      if (compact) return '<a class="lc-line" href="#/liga/' + l.id + '"><span class="lc-n">' + esc(l.short) + '</span>' + rows + '</a>';
      return '<a class="lc" href="#/liga/' + l.id + '"><h3><span>' + esc(l.name) + '</span><span class="muted">' + FR.currentMatchday(season, l.id) + '. Sp.</span></h3>' + rows +
        '<div class="bar"><i style="width:' + (c.total ? 100 * c.played / c.total : 0) + '%"></i></div></a>';
    }).join('');
    return compact ? card('Ligen', '<div class="card-body flush lc-lines">' + cards + '</div>') : '<div class="league-cards">' + cards + '</div>';
  } };

  W.chronik = { title: 'Chronik', w: 4, render: function (season, n) { return UI.chronicleCard(season, 80); } };

  // Pokal-Kachel: Sieger groß, sonst Runde mit Fortschritt; breit auch die Vereine, die noch dabei sind
  // Pokal-Kachel: die Wappen aller Teilnehmer, bei fester Höhe Stufe für Stufe kleiner; passt es dann noch nicht, lässt sich blättern
  var CUP_FIT = 4;
  function cupTile(season, cup, fit, title, href) {
    fit = fit || 0;
    var champ = FR.cupChampion(cup), ri = cup.rounds.length - 1, r = cup.rounds[ri];
    var body;
    if (champ) {
      body = '<div class="cup-champ">' + UI.crest(champ) + '<div><span>Pokalsieger ' + esc(season.name) + '</span><a href="#/verein/' + champ + '">' + esc(FR.nameOf(champ)) + '</a></div></div>';
    } else if (!r) {
      body = '<div class="cup-round"><b>Noch nicht ausgelost</b><span class="muted">' + esc(cup.names[0]) + '</span></div>';
    } else {
      var done = r.ties.filter(function (t) { return FR.cupWinner(t); }).length;
      var draw = FR.cupRoundDone(r) && cup.names[ri + 1] && FR.editable(season)
        ? '<button class="btn small pri" data-act="drawNext" data-key="' + esc(cup.key) + '">' + esc(cup.names[ri + 1]) + ' auslosen</button>' : '';
      body = '<div class="cup-round"><div class="cup-line"><b>' + esc(cup.names[ri]) + '</b><span class="grow"></span>' + draw + '</div>' +
        '<div class="cup-prog"><div class="bar"><i style="width:' + (100 * done / r.ties.length) + '%"></i></div><span>' + done + ' von ' + r.ties.length + ' entschieden</span></div></div>';
      // alle Teilnehmer an fester Stelle; Ausgeschiedene grau, beim Überfahren: Runde, Ergebnis, Gegner
      var out = {};
      cup.rounds.forEach(function (rr) {
        rr.ties.forEach(function (t) {
          var w = FR.cupWinner(t);
          if (!w) return;
          var l = w === t.h ? t.a : t.h;
          out[l] = 'ausgeschieden, ' + rr.name + ': ' + FR.cupScoreFor(t, l) + ' gegen ' + FR.nameOf(w);
        });
      });
      var crests = function (ids) {
        return ids.map(function (id) {
          return '<a href="#/verein/' + id + '"' + (out[id] ? ' class="out"' : '') + ' title="' + esc(FR.nameOf(id) + (out[id] ? ' – ' + out[id] : ' – noch dabei')) + '">' + UI.crest(id) + '</a>';
        }).join('');
      };
      var groups = [['Teilnehmer', cup.teams]];
      if (cup.key === 'dfb' && FR.dfbPots) { var pots = FR.dfbPots(season, cup); groups = [['Profitopf', pots.pro], ['Amateurtopf', pots.am]]; }
      body += groups.map(function (g) {
        var left = g[1].filter(function (id) { return !out[id]; }).length;
        return '<div class="cup-still"><span class="cs-h">' + g[0] + '<b>' + (left ? 'noch ' + left : 'keiner mehr') + '</b></span><div>' + crests(g[1]) + '</div></div>';
      }).join('');
    }
    return card(title, '<div class="card-body">' + body + '</div>', '<a class="btn small" href="' + href + '">Öffnen</a>', 'cup-card cs' + fit);
  }
  W.dfb = { title: 'DFB-Pokal', w: 8, levels: CUP_FIT, render: function (season, n, it, fit) { return cupTile(season, season.cups.dfb, fit, 'DFB-Pokal', '#/pokal/dfb'); } };

  // Bundesland-Pokal: laufende Runde mit Fortschritt, darunter alle 64 Teilnehmer (Ausgeschiedene grau)
  W.bp = { title: 'Bundesland-Pokal', w: 8, levels: CUP_FIT, render: function (season, n, it, fit) {
    fit = fit || 0;
    var bp = season.bp, open = '<a class="btn small" href="#/bp">Öffnen</a>', body;
    if (!bp) return card('Bundesland-Pokal', '<div class="card-body"><div class="cup-round"><b>Startet mit der Saison ' + FR.seasonName(season.year + 1) + '</b><span class="muted">Vorschau unter Bundesland-Pokal</span></div></div>', open, 'cup-card cs' + fit);
    var champ = FR.bpChampion(bp);
    if (champ) body = '<div class="cup-champ">' + UI.crest(champ) + '<div><span>Sieger Bundesland-Pokal ' + esc(season.name) + '</span><a href="#/verein/' + champ + '">' + esc(FR.nameOf(champ)) + '</a></div></div>';
    else {
      var k = FR.bpCurrent(bp), st = bp.st[k], done = 0, total = 1;
      if (st && k === 'LP') { total = 0; st.days.forEach(function (d) { d.forEach(function (m) { total++; if (FR.played(m)) done++; }); }); }
      else if (st) { total = st.ties.length; done = st.ties.filter(function (t) { return FR.bpTieWinner(t); }).length; }
      var oc = FR.bpOutcome(season);
      var crests = function (ids) { return ids.map(function (id) { var o = oc[id]; return '<a href="#/verein/' + id + '"' + (o.out ? ' class="out"' : '') + ' title="' + esc(FR.nameOf(id) + ' – ' + (o.out ? 'raus: ' + FR.BP.names[o.k] : 'noch dabei (' + FR.BP.names[o.k] + ')')) + '">' + UI.crest(id) + '</a>'; }).join(''); };
      var direct = bp.order.filter(function (id) { return bp.field[id].entry === 'LP'; }), quali = bp.order.filter(function (id) { return bp.field[id].entry !== 'LP'; });
      var left = function (ids) { var l = ids.filter(function (id) { return !oc[id].out; }).length; return l ? 'noch ' + l : 'keiner mehr'; };
      body = '<div class="cup-round"><div class="cup-line"><b>' + esc(FR.BP.names[k]) + '</b></div><div class="cup-prog"><div class="bar"><i style="width:' + (100 * done / total) + '%"></i></div><span>' + done + ' von ' + total + (k === 'LP' ? ' Spielen' : ' entschieden') + '</span></div></div>' +
        '<div class="cup-still"><span class="cs-h">Direkt in der Ligaphase<b>' + left(direct) + '</b></span><div>' + crests(direct) + '</div></div>' +
        '<div class="cup-still"><span class="cs-h">Über die Qualifikation<b>' + left(quali) + '</b></span><div>' + crests(quali) + '</div></div>';
    }
    return card('Bundesland-Pokal', '<div class="card-body">' + body + '</div>', open, 'cup-card cs' + fit);
  } };

  W.land = { title: 'Landespokale', w: 6, render: function (season, n) {
    var cups = FR.STATES.map(function (st) { return season.cups.land && season.cups.land[st]; }).filter(Boolean);
    var rows = cups.map(function (cup) {
      var champ = FR.cupChampion(cup), r = cup.rounds[cup.rounds.length - 1];
      var info = champ ? UI.crest(champ) + '<b>' + esc(FR.shortName(champ)) + '</b>'
        : r ? '<span class="muted">' + esc(cup.names[cup.rounds.length - 1]) + ' · ' + r.ties.filter(function (t) { return FR.cupWinner(t); }).length + '/' + r.ties.length + '</span>' : '<span class="muted">noch nicht ausgelost</span>';
      return '<a class="land-row" href="#/pokal/' + encodeURIComponent(cup.key) + '"><span>' + esc(cup.key) + '</span>' + info + '</a>';
    }).join('');
    return card('Landespokale', '<div class="card-body flush land-grid c' + (n >= 12 ? 4 : n >= 8 ? 3 : n >= 6 ? 2 : 1) + '">' + rows + '</div>');
  } };

  // Wie viele Einträge: nach Breite; bei fester Höhe je Stufe eine Zeile je Spalte weniger
  function listCols(n) { return n >= 12 ? 5 : n >= 8 ? 3 : n >= 6 ? 2 : 1; }
  function fitCount(n, fit) {
    var base = n >= 12 ? 50 : n >= 8 ? 40 : n >= 6 ? 30 : n >= 4 ? 20 : 15, cols = listCols(n);
    return Math.max(cols, (Math.ceil(base / cols) - (fit || 0)) * cols);
  }
  W.ansehen = { title: 'Ansehen', w: 12, levels: 19, render: function (season, n, it, fit) {
    var count = fitCount(n, fit);
    var cols = listCols(n);
    var rank = FR.ansehenRanking(season.year).slice(0, count), prev = UI.prevRanking(season);
    var per = Math.ceil(count / cols), groups = [];
    for (var i = 0; i < cols; i++) groups.push(rank.slice(i * per, (i + 1) * per));
    var body = '<div class="rep-cols c' + cols + '">' + groups.map(function (g) {
      return '<div class="rep-col"><div class="rep-row head"><span class="pl">#</span><span class="rk"></span><span class="club-name">Verein</span><span class="num">Ansehen</span></div>' + g.map(function (r) {
        return '<a class="rep-row" href="#/verein/' + r.id + '"><span class="pl">' + r.rank + '</span>' + (UI.rankMove(r, prev[r.id]) || '<small class="rk"></small>') + UI.crest(r.id) + '<span class="club-name">' + esc(FR.shortName(r.id)) + '</span><span class="num">' + FR.fmt(r.v) + '</span></a>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    return card('Ansehen: Top ' + count, '<div class="card-body flush">' + body + '</div>', '<a class="btn small" href="#/ansehen">Rangliste</a>');
  } };

  // Ruhmeshalle: die Vereine mit den meisten Titeln (Rechner und echte Geschichte).
  // Meisterschaften: Deutsche Meister seit 1903 mit der Bundesliga und DDR-Meister; Pokal: DFB- und FDGB-Pokal.
  // Landespokale zählen nur, wenn sonst Gleichstand ist.
  W.ruhm = { title: 'Ruhmeshalle', w: 12, levels: 20, render: function (season, n, it, fit) {
    var count = fitCount(n, fit ? fit - 1 : 0);
    var cols = listCols(n);
    var list = FR.titleRanking(true).map(function (t) { return { id: t.id, m: t.bl + t.ddr, p: t.dfb + t.fdgb, l: t.land }; })
      .filter(function (t) { return t.m + t.p + t.l > 0; })
      .sort(function (a, b) { return (b.m + b.p) - (a.m + a.p) || b.m - a.m || b.l - a.l || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); })
      .slice(0, count);
    list.forEach(function (t, i) { var q = list[i - 1]; t.rank = q && q.m === t.m && q.p === t.p && q.l === t.l ? q.rank : i + 1; });
    var per = Math.ceil(list.length / cols), groups = [];
    for (var i = 0; i < cols; i++) groups.push(list.slice(i * per, (i + 1) * per));
    var v = function (x, cls) { return '<span class="tn ' + cls + '">' + (x || '<i>–</i>') + '</span>'; };
    var body = '<div class="rep-cols ruhm c' + cols + '">' + groups.map(function (g) {
      return '<div class="rep-col"><div class="rep-row head"><span class="pl">#</span><span class="club-name">Verein</span><span class="tn m" title="Deutsche Meister (seit 1903, mit Bundesliga) und DDR-Meister">Meister</span><span class="tn p" title="DFB-Pokal und FDGB-Pokal">Pokal</span><span class="tn l" title="Landespokale">LP</span></div>' + g.map(function (t) {
        return '<a class="rep-row" href="#/verein/' + t.id + '"><span class="pl">' + t.rank + '</span>' + UI.crest(t.id) + '<span class="club-name">' + esc(FR.shortName(t.id)) + '</span>' + v(t.m, 'm') + v(t.p, 'p') + v(t.l, 'l') + '</a>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    return card('Ruhmeshalle', '<div class="card-body flush">' + body + (fit ? '' : '<p class="note ruhm-note">Meister: Deutsche Meister seit 1903 und die Bundesliga, dazu DDR-Meister. Pokal: DFB- und FDGB-Pokal. LP: Landespokale, zählen nur bei Gleichstand.</p>') + '</div>',
      '<a class="btn small" href="#/archiv/titel">Alle Titel</a>');
  } };

  // Tabelle einer Liga: schmal Platz, Verein, Spiele, Differenz, Punkte; breit dazu Siege, Remis, Niederlagen, Tore
  W.tabelle = { title: 'Tabelle', w: 4, opt: 'liga', label: function (it) { return 'Tabelle ' + FR.L[it.o || 'BL'].name; }, render: function (season, n, it) {
    var lid = it.o || 'BL', tab = FR.table(season, lid), zones = UI.zonesFor(season, lid, tab), wide = n >= 6, slim = n <= 3;
    var head = '<tr><th>#</th><th class="l">Verein</th>' + (slim ? '' : '<th>Sp</th>') + (wide ? '<th>S</th><th>U</th><th>N</th><th>Tore</th>' : '') + (slim ? '' : '<th>Diff</th>') + '<th>Pkt</th></tr>';
    var rows = tab.map(function (r) {
      return '<tr class="' + (zones[r.id] ? 'z-' + zones[r.id] : '') + '"><td class="pos">' + r.pl + '</td><td class="l team"><a class="club" href="#/verein/' + r.id + '">' + UI.crest(r.id) + '<span class="club-name">' + esc(FR.shortName(r.id)) + '</span></a></td>' + (slim ? '' : '<td>' + r.sp + '</td>') +
        (wide ? '<td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td><td>' + r.tg + ':' + r.gt + '</td>' : '') + (slim ? '' : '<td>' + FR.signed(r.tg - r.gt) + '</td>') + '<td><b>' + r.pkt + '</b></td></tr>';
    }).join('');
    return card(esc(FR.L[lid].name), '<div class="card-body flush"><table class="t lt mini">' + '<thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>', '<a class="btn small" href="#/liga/' + lid + '">Öffnen</a>');
  } };
  // Aktueller Spieltag einer Liga
  W.spieltag = { title: 'Spieltag', w: 4, opt: 'liga', label: function (it) { return 'Spieltag ' + FR.L[it.o || 'BL'].name; }, render: function (season, n, it) {
    var lid = it.o || 'BL', md = FR.currentMatchday(season, lid), day = season.leagues[lid].days[md - 1] || [];
    var list = day.map(function (m) { return { wd: m[4], time: m[5], kind: m[6], m: m }; }).sort(FR.byKickoff);
    var last = null;
    var rows = list.map(function (x) {
      var m = x.m, k = x.kind === 'offen' ? 'offen' : x.wd + ' ' + x.time, head = '';
      if (k !== last) { head = '<div class="mini-head">' + (x.kind === 'offen' ? 'Termin noch offen' : esc((FR.WD_LONG[x.wd] || x.wd) + ' ' + x.time + ' Uhr')) + '</div>'; last = k; }
      var sc = m[2] != null && m[3] != null ? m[2] + ':' + m[3] : '–:–';
      return head + '<div class="mini-game"><span class="h"><span class="club-name">' + esc(FR.shortName(m[0])) + '</span>' + UI.crest(m[0]) + '</span><b>' + sc + '</b><span class="a">' + UI.crest(m[1]) + '<span class="club-name">' + esc(FR.shortName(m[1])) + '</span></span></div>';
    }).join('');
    return card(esc(FR.L[lid].name) + ' <span class="muted">' + md + '. Spieltag</span>', '<div class="card-body flush mini-games">' + rows + '</div>', '<a class="btn small" href="#/liga/' + lid + '/tabelle/' + md + '">Eintragen</a>');
  } };
  // Ein Landespokal
  W.lp = { title: 'Landespokal', w: 6, opt: 'land', levels: CUP_FIT, label: function (it) { return 'Landespokal ' + (it.o || 'Bayern'); }, render: function (season, n, it, fit) {
    var key = it.o || 'Bayern', cup = season.cups.land && season.cups.land[key];
    if (!cup) return card('Landespokal ' + esc(key), '<div class="empty">Kein Landespokal.</div>');
    return cupTile(season, cup, fit, 'Landespokal ' + esc(key), '#/pokal/' + encodeURIComponent(key));
  } };
  // Notiz: freier Text, wird beim Tippen gespeichert
  W.notiz = { title: 'Notiz', w: 4, render: function (season, n, it) {
    return '<div class="card w-card note-card"><div class="card-head"><h3>Notiz</h3></div><textarea class="note-area" data-note="' + esc(it.id) + '" placeholder="Hier kannst du dir etwas notieren …">' + esc(it.text || '') + '</textarea></div>';
  } };
})(globalThis.FR = globalThis.FR || {});
