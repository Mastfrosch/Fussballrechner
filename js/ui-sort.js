/* Fußballrechner – Tabellen sortieren: Klick auf einen Spaltenkopf.
   1. Klick: höchste Werte zuerst (Text: A–Z), 2. Klick: umgekehrt, 3. Klick: wieder wie vorher.
   Gilt für alle Tabellen mit Kopfzeile. Abschnitte (Zeilen „Im Rechner“, „Real seit …“) werden je für sich sortiert.
   Die Sortierung bleibt beim Neuzeichnen der Seite erhalten (z. B. nach dem Eintragen eines Ergebnisses). */
(function (FR) {
  'use strict';
  var UI = FR.UI;
  var state = {}; // Seite + Nummer der Tabelle -> { col, dir }

  var EMPTY = /^(|–|-|—|·|–:–|\?)$/;
  // Wert einer Zelle: Zahl (auch 1.234, +9, −3, 2,5, 12 %, 14:5) oder Text; null = leer (immer ans Ende)
  function cellValue(td) {
    if (!td) return null;
    var ds = td.getAttribute('data-sort') != null ? td : td.querySelector('[data-sort]');
    if (ds) { var v = ds.getAttribute('data-sort'); return v === '' ? null : isNaN(+v) ? v : +v; }
    var t = td.textContent.replace(/\s+/g, ' ').trim();
    if (EMPTY.test(t)) return null;
    var m = /^([+\-−]?\d+):(\d+)\b/.exec(t);
    if (m) return num(m[1]) * 1000 - (+m[2]); // Tore: mehr geschossen zuerst, dann weniger kassiert
    m = /^([+\-−]?\d[\d.]*(?:,\d+)?)\.?\s*(%|km|pkt\.?|×|x)?$/i.exec(t);
    if (m) return num(m[1]);
    return t;
  }
  function num(s) { return +s.replace(/−/g, '-').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/\.$/, '').replace(',', '.'); }

  function headRow(table) { var h = table.tHead; return h && h.rows.length ? h.rows[h.rows.length - 1] : null; }
  // Spaltennummer eines Kopffelds (mit colspan davor)
  function colOf(th) {
    var c = 0;
    for (var el = th.previousElementSibling; el; el = el.previousElementSibling) c += el.colSpan || 1;
    return c;
  }
  // Zeilen in Abschnitte teilen; Abschnitte mit zusammengefassten Zellen bleiben, wie sie sind
  function groups(tbody) {
    var out = [], cur = [];
    Array.prototype.forEach.call(tbody.rows, function (tr) {
      if (tr.classList.contains('sec')) { out.push(cur); out.push(tr); cur = []; } else cur.push(tr);
    });
    out.push(cur);
    return out;
  }
  function sortTable(table, col, dir) {
    var tb = table.tBodies[0];
    if (!tb) return;
    Array.prototype.forEach.call(tb.rows, function (tr, i) { if (tr.getAttribute('data-o') == null) tr.setAttribute('data-o', i); });
    groups(tb).forEach(function (g) {
      if (!Array.isArray(g) || g.length < 2) return;
      if (g.some(function (tr) { return tr.querySelector('td[colspan]') || tr.cells.length < 2; })) return;
      var rows = g.map(function (tr) { return { tr: tr, v: cellValue(tr.cells[col]), o: +tr.getAttribute('data-o') }; });
      var numeric = rows.filter(function (r) { return typeof r.v === 'number'; }).length >= rows.filter(function (r) { return typeof r.v === 'string'; }).length;
      rows.sort(function (a, b) {
        if (!dir) return a.o - b.o;
        if (a.v == null || b.v == null) return (a.v == null) - (b.v == null) || a.o - b.o;
        var d;
        if (typeof a.v === 'number' && typeof b.v === 'number') d = b.v - a.v; // höchste zuerst
        else d = String(a.v).localeCompare(String(b.v), 'de', { numeric: true, sensitivity: 'base' }) * (numeric ? -1 : 1);
        if (dir < 0) d = -d;
        return d || a.o - b.o;
      });
      var anchor = g[g.length - 1].nextSibling;
      rows.forEach(function (r) { tb.insertBefore(r.tr, anchor); });
    });
    var hr = headRow(table);
    if (hr) Array.prototype.forEach.call(hr.cells, function (th) {
      th.classList.remove('sort-1', 'sort-2');
      if (dir && colOf(th) === col) th.classList.add(dir > 0 ? 'sort-1' : 'sort-2');
    });
  }

  function tables() { return Array.prototype.slice.call(document.querySelectorAll('#main table.t:not(.nosort)')).filter(headRow); }
  // Seite ohne Spieltag/Runde am Ende: beim Blättern durch die Spieltage bleibt die Sortierung
  function page() { return location.hash.replace(/\/\d+$/, ''); }
  function keyOf(table) { return page() + '#' + tables().indexOf(table); }

  UI.clearSorts = function () { state = {}; }; // Spalten wurden verschoben
  // nach jedem Neuzeichnen: gemerkte Sortierung wieder anwenden
  UI.applySorts = function () {
    if (!globalThis.document) return;
    tables().forEach(function (table, i) {
      var s = state[page() + '#' + i];
      if (s && s.dir) sortTable(table, s.col, s.dir);
    });
  };

  globalThis.document && document.addEventListener('click', function (e) {
    var th = e.target.closest && e.target.closest('#main table.t:not(.nosort) thead th');
    if (!th || e.target.closest('a, button, input, select')) return;
    var table = th.closest('table');
    if (headRow(table) !== th.parentNode || !table.tBodies[0] || table.tBodies[0].rows.length < 2) return;
    var key = keyOf(table), col = colOf(th), s = state[key];
    // 1 = höchste zuerst, -1 = niedrigste zuerst, 0 = wie vorher
    var dir = !s || s.col !== col ? 1 : s.dir === 1 ? -1 : s.dir === -1 ? 0 : 1;
    state[key] = { col: col, dir: dir };
    sortTable(table, col, dir);
  });
})(globalThis.FR = globalThis.FR || {});
