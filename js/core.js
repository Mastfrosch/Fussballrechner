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
  FR.TEAM_LIST = []; // alle Vereine, ohne die aufgelösten (FR.refreshTeams)
  var ALL = [];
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
      ALL.push(t);
    });
    ALL.sort(function (a, b) { return a.name.localeCompare(b.name, 'de'); });
    FR.refreshTeams();
  };

  // ---------- Aufgelöste Vereine ----------
  // FR.MERGED[alt] = neu. Ab der Saison state.gone[alt] gibt es nur noch den neuen Verein; die Statistik zählt alles, was der
  // alte im Rechner gespielt hat, dann beim neuen mit (Name und Tabellen früherer Saisons bleiben, wie sie waren).
  var GONE = {}; // jetzt aufgelöst: alt → neu
  FR.goneYear = function (id) { var g = FR.state && FR.state.gone; return FR.MERGED[id] && g && g[id] || null; };
  FR.refreshTeams = function () {
    GONE = {};
    Object.keys(FR.MERGED).forEach(function (id) { if (FR.goneYear(id)) GONE[id] = FR.MERGED[id]; });
    FR.TEAM_LIST.length = 0;
    ALL.forEach(function (t) { if (!GONE[t.id]) FR.TEAM_LIST.push(t); });
  };
  // Aufgelöst: hat noch eine eigene Seite mit seiner Historie, spielt aber in keiner Liga und keinem Pokal mehr
  FR.isGone = function (id) { return !!GONE[id]; };
  FR.goneTeams = function () { return ALL.filter(function (t) { return GONE[t.id]; }); };
  // Saisons im Rechner, in denen es den Verein gibt
  FR.seasonsWith = function (id) { return FR.state.seasons.filter(function (s) { return !GONE[id] || s.year < FR.goneYear(id); }); };
  // Verein aus heutiger Sicht (für Statistik und Links)
  FR.canon = function (id) { return GONE[id] || id; };
  // Verein aus Sicht einer Saison: vor der Zusammenlegung sind es zwei
  FR.canonIn = function (season, id) { var g = GONE[id]; return g && season.year >= FR.goneYear(id) ? g : id; };
  // Alle Vereine, die in dieser Saison für den Verein zählen: er selbst und die, die später in ihm aufgegangen sind
  FR.idsIn = function (season, id) {
    var out = [id];
    for (var k in GONE) if (GONE[k] === id && season.year < FR.goneYear(k)) out.push(k);
    return out;
  };
  // Geht am Ende dieser Saison in einem anderen auf
  FR.mergeDue = function (season) {
    var last = FR.state && FR.current(FR.state) === season;
    return Object.keys(FR.MERGED).filter(function (id) { var g = FR.goneYear(id); return FR.TEAMS[id] && FR.TEAMS[FR.MERGED[id]] && (g ? g === season.year + 1 : last); });
  };
  FR.team = function (id) { return FR.TEAMS[id] || { id: id, name: 'Unbekannt (' + id + ')', bl: '', crest: '' }; };
  FR.nameOf = function (id) { return FR.team(id).name; };
  // Amateurliga je Bundesland (Sammelbecken unter den Oberligen)
  FR.amName = function (id) { var bl = FR.team(id).bl; return bl ? 'Amateurliga ' + bl : 'Amateurliga'; };
  // Liga eines Vereins in einer Saison als Name, Amateure mit Bundesland
  FR.leagueName = function (season, id) { var lid = FR.leagueOf(season, id); return lid ? FR.L[lid].name : FR.amName(id); };
  FR.rgOfTeam = function (id) { return FR.STATE_RG[FR.team(id).bl] || ''; };
  FR.olOfTeam = function (id) { return FR.STATE_OL[FR.team(id).bl] || ''; };
  FR.halfOfTeam = function (id) { return FR.halfOfState(FR.team(id).bl); };

  // Kurzname für enge Spalten
  FR.shortName = function (id) {
    var n = FR.nameOf(id);
    return n.replace(/^(1\.\s)?(FC|SV|VfB|VfL|TSV|SC|FSV|SSV|SpVgg|BSC|TuS|SG|BSV|SGV|DSC|KSV|MSV|VfR|FV|TSG|SSV)\s/, '')
      .replace(/^\d{2}\s/, '').replace(/\s(0\d|\d{2}|\d{4})$/, '').replace(/^Borussia Mönchengladbach$/, "M'gladbach");
  };

  // ---------- Saisonname ----------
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
