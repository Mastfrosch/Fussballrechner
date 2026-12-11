/* Fußballrechner – Grundfunktionen: Vereine, Daten, Zufall, Formatierung. */
(function (FR) {
  'use strict';
  var G = globalThis.window || globalThis;

  FR.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  FR.fmt = function (n) { return Math.round(+n || 0).toLocaleString('de-DE'); };
  FR.signed = function (n) { return n > 0 ? '+' + n : String(n); };

  // ---------- Vereine ----------
  function secondTeam(s) {
    if (s === 'SSV Jeddeloh II') return false;
    if (/\b(II|III|IV)\b/.test(s)) return true;
    if (/\bU\s?(19|21|23)\b/i.test(s)) return true;
    if (/\bReserve\b/i.test(s)) return true;
    if (/\bAmateure\b/i.test(s) && s !== 'SC Berliner Amateure') return true;
    if (/(?:^|\s)2\.$/.test(s) || /\s2$/.test(s) || /\s[Bb]$/.test(s)) return true;
    return false;
  }
  function blocked(s) {
    s = s.toLowerCase();
    return s.indexOf('rb leipzig') >= 0 || s.indexOf('rasenballsport') >= 0 || s.indexOf('red bull leipzig') >= 0;
  }
  FR.TEAMS = {};
  FR.TEAM_LIST = [];
  FR.initTeams = function () {
    var coords = G.FR_COORDS || {};
    (G.FR_TEAMS || []).forEach(function (r) {
      var name = r[1];
      if (secondTeam(name) || blocked(name)) return;
      if (/greuther\s+f[uü]rth/i.test(name)) name = 'SpVgg Fürth';
      var c = coords[r[0]];
      var t = { id: r[0], name: name, bl: r[2] || '', crest: 'wappen/' + (r[4] || r[0] + '.webp'),
        lat: c ? +c[0] : null, lon: c ? +c[1] : null, stadium: c ? (c[2] || '') : '' };
      FR.TEAMS[t.id] = t;
      FR.TEAM_LIST.push(t);
    });
    FR.TEAM_LIST.sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
  };
  FR.team = function (id) { return FR.TEAMS[id] || { id: id, name: 'Unbekannt (' + id + ')', bl: '', crest: '' }; };
  FR.nameOf = function (id) { return FR.team(id).name; };
  FR.rgOfTeam = function (id) { return FR.STATE_RG[FR.team(id).bl] || ''; };
  FR.halfOfTeam = function (id) { return FR.halfOfState(FR.team(id).bl); };

  // Kurzname für enge Spalten
  FR.shortName = function (id) {
    var n = FR.nameOf(id);
    var s = n.replace(/^(1\.\s)?(FC|SV|VfB|VfL|TSV|SC|FSV|SSV|SpVgg|BSC|TuS|SG|BSV|SGV|DSC|KSV|MSV|VfR|FV|TSG|SSV)\s/, '')
      .replace(/^\d{2}\s/, '').replace(/\s(0\d|\d{2}|\d{4})$/, '').replace(/^Borussia Mönchengladbach$/, "M'gladbach");
    return s.length > 22 ? s.slice(0, 21) + '…' : s;
  };

  // ---------- Daten (immer UTC, damit keine Zeitzone stört) ----------
  FR.date = function (y, m, d) { return new Date(Date.UTC(y, m - 1, d)); };
  FR.iso = function (dt) { return dt.toISOString().slice(0, 10); };
  FR.parse = function (s) { var p = String(s).split('-'); return FR.date(+p[0], +p[1], +p[2]); };
  FR.addDays = function (s, n) { var d = FR.parse(s); d.setUTCDate(d.getUTCDate() + n); return FR.iso(d); };
  FR.firstWeekday = function (y, m, d, wd) { // erster Wochentag wd (0=So) an oder nach Datum
    var dt = FR.date(y, m, d);
    while (dt.getUTCDay() !== wd) dt.setUTCDate(dt.getUTCDate() + 1);
    return FR.iso(dt);
  };
  FR.weekday = function (s) { return FR.WEEKDAYS[FR.parse(s).getUTCDay()]; };
  FR.dateLabel = function (s, withYear) {
    if (!s) return '';
    var p = s.split('-');
    return FR.weekday(s) + ', ' + p[2] + '.' + p[1] + '.' + (withYear ? p[0] : '');
  };
  FR.seasonName = function (y) { return y + '/' + String(y + 1).slice(-2); };

  // ---------- Zufall mit Startwert (für Auslosungen, nachvollziehbar) ----------
  FR.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  FR.shuffle = function (list, rnd) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  FR.seedOf = function (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
})(globalThis.FR = globalThis.FR || {});
