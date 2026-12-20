/* Fußballrechner – Seiten: Vereine, Vereinsseite, Archiv, Ansehen, Saisonabschluss; Aktionen für Datei und Sicherungen. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;

  // ---------- Vereinsliste ----------
  var VEREINE_TABS = [['', 'Alle Vereine'], ['derbys', 'Derbys']];
  UI.vereineTabs = function (on) {
    return '<div class="tabs">' + VEREINE_TABS.map(function (x) { return '<a href="#/vereine' + (x[0] ? '/' + x[0] : '') + '" class="' + (on === x[0] ? 'on' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>';
  };
  UI.pages.vereine = function (route) {
    if (route && route[1] === 'derbys') return UI.derbyPage();
    var season = FR.current(FR.state);
    var rep = FR.ansehenAt(season.year);
    var f = UI.opts.clubFilter || 'BL';
    var st = UI.opts.clubState || '';
    var ids = FR.TEAM_LIST.map(function (t) { return t.id; });
    if (f === 'AM') ids = FR.poolOf(season); else if (f !== 'all') ids = season.leagues[f].teams.slice();
    if (st) ids = ids.filter(function (id) { return FR.team(id).bl === st; });
    ids.sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
    var opts = [['all', 'Alle Vereine']].concat(FR.LEAGUES.map(function (l) { return [l.id, l.name]; })).concat([['AM', 'Amateurligen']]);
    var cards = ids.slice(0, 400).map(function (id) {
      var t = FR.team(id), lid = FR.leagueOf(season, id);
      return '<a class="lc" href="#/verein/' + id + '" data-name="' + esc(t.name.toLowerCase()) + '"><div class="row">' + UI.crest(id, 'lg') + '<div style="min-width:0"><b class="club-name" style="display:block">' + esc(t.name) + '</b><span class="muted">' + esc(lid ? FR.L[lid].name + ' · ' + t.bl : FR.amName(t.id)) + '</span></div><span class="num">' + FR.fmt(rep[id]) + '</span></div></a>';
    }).join('');
    return '<div class="page-head"><h1>Vereine</h1><span class="sub">' + ids.length + ' Vereine</span><span class="grow"></span>' +
      '<input class="field" placeholder="Verein suchen" data-filter="clubs" style="width:240px">' +
      '<select class="field" data-act-change="clubFilter">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === f ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<select class="field" data-act-change="clubState"><option value="">Alle Bundesländer</option>' + FR.STATES.map(function (s) { return '<option' + (s === st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      UI.vereineTabs('') + '<div class="league-cards" id="clubCards">' + cards + '</div>' + (ids.length > 400 ? '<p class="note">Die ersten 400 nach Ansehen. Die Suche findet alle.</p>' : '');
  };
  UI.actions.clubFilter = function (el) { UI.opts.clubFilter = el.value; UI.render(); };
  UI.actions.clubState = function (el) { UI.opts.clubState = el.value; UI.render(); };
  UI.filters.clubs = function (el) {
    var q = el.value.trim().toLowerCase();
    var box = document.getElementById('clubCards');
    if (box._orig == null) box._orig = box.innerHTML;
    if (q.length < 2) { box.innerHTML = box._orig; return; }
    // Die Suche geht immer über alle Vereine, auch die der Amateurliga
    var season = FR.current(FR.state), rep = FR.ansehenAt(season.year);
    var hits = FR.TEAM_LIST.filter(function (t) { return t.name.toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (rep[b.id] || 0) - (rep[a.id] || 0); }).slice(0, 80);
    box.innerHTML = hits.map(function (t) {
      var lid = FR.leagueOf(season, t.id);
      return '<a class="lc" href="#/verein/' + t.id + '"><div class="row">' + UI.crest(t.id, 'lg') + '<div style="min-width:0"><b class="club-name" style="display:block">' + esc(t.name) + '</b><span class="muted">' + esc(lid ? FR.L[lid].name + ' · ' + t.bl : FR.amName(t.id)) + '</span></div><span class="num">' + FR.fmt(rep[t.id]) + '</span></div></a>';
    }).join('') || '<div class="empty">Kein Verein gefunden.</div>';
  };

  // ---------- Derbys (Vereine → Derbys) ----------
  // Je Verein eine Karte mit seinen Derbys (FR.derbyGroups in js/derbys.js). Oben fügt man eigene Derbys hinzu;
  // sie stehen in FR.state.settings.ownDerbys und werden mit der Fußballwelt gespeichert.
  UI.derbyChip = function (id, src, own) {
    var season = FR.current(FR.state), lid = FR.leagueOf(season, id);
    var tip = FR.nameOf(id) + ' · ' + (lid ? FR.L[lid].name : FR.amName(id)) + (own ? '\nEigenes Derby' : src ? '\nQuelle: ' + src : '');
    return '<a class="dchip' + (lid ? '' : ' am') + (own ? ' own' : '') + '" href="#/verein/' + id + '" title="' + esc(tip) + '">' + UI.crest(id) + '<span>' + esc(FR.shortName(id)) + '</span></a>';
  };
  UI.derbyCard = function (id) {
    var season = FR.current(FR.state), rep = FR.ansehenAt(season.year), lid = FR.leagueOf(season, id), t = FR.team(id);
    var byRank = function (a, b) { return FR.levelOf(season, a) - FR.levelOf(season, b) || (rep[b] || 0) - (rep[a] || 0); };
    var gs = FR.derbyGroups(id);
    var body = gs.length ? gs.map(function (g) {
      return '<div class="dline"><span class="dlabel derby">' + esc(g.name) + '<small>' + g.ids.length + '</small></span>' +
        '<div class="dchips">' + g.ids.slice().sort(byRank).map(function (o) { return UI.derbyChip(o, g.src[o], g.own[o]); }).join('') + '</div></div>';
    }).join('') : '<div class="dnone">Kein Derby</div>';
    return '<section class="dcard" data-name="' + esc(FR.nameOf(id).toLowerCase()) + '">' +
      '<header>' + UI.crest(id, 'lg') + '<div class="dhead"><a href="#/verein/' + id + '"><b>' + esc(FR.nameOf(id)) + '</b></a>' +
      '<small>' + esc((lid ? FR.L[lid].name : FR.amName(id)) + ' · ' + (t.bl || '')) + '</small></div>' +
      '<button class="btn small" data-act="derbyFor" data-id="' + id + '" title="Eigenes Derby für diesen Verein anlegen">+ Derby</button></header>' +
      '<div class="dsec">' + body + '</div></section>';
  };
  // Formular „Eigenes Derby“: zwei Vereine suchen, Name (frei lassen = Derby), darunter die eigenen Derbys
  var derbyPicker = function (slot) {
    var id = UI.opts['derby' + slot];
    if (id && FR.TEAMS[id]) return '<span class="dpicked">' + UI.crest(id) + '<b>' + esc(FR.nameOf(id)) + '</b>' +
      '<button class="dx" data-act="derbyPickClear" data-slot="' + slot + '" title="Anderen Verein wählen">×</button></span>';
    return '<span class="dpick"><input class="field" data-filter="derbyPick" data-slot="' + slot + '" placeholder="' + (slot === 'A' ? 'Erster' : 'Zweiter') + ' Verein suchen" autocomplete="off"><span class="dhits" id="dhits' + slot + '"></span></span>';
  };
  UI.derbyAddBox = function () {
    var own = FR.ownDerbys();
    var list = own.length ? own.map(function (o, i) {
      if (!FR.TEAMS[o[0]] || !FR.TEAMS[o[1]]) return '';
      return '<span class="downed">' + UI.crest(o[0]) + esc(FR.shortName(o[0])) + ' – ' + UI.crest(o[1]) + esc(FR.shortName(o[1])) +
        ' <i>' + esc(o[2] || 'Derby') + '</i><button class="dx" data-act="derbyDel" data-i="' + i + '" title="Eigenes Derby löschen">×</button></span>';
    }).join('') : '<span class="muted">Noch keine eigenen Derbys.</span>';
    return '<div class="card-head"><h2>Eigenes Derby hinzufügen</h2><span class="note">Gehört zu deiner Fußballwelt und wird mit ihr gespeichert. Eigene Derbys haben auf den Karten einen gepunkteten Rand.</span></div>' +
      '<div class="dadd-row">' + derbyPicker('A') + '<span class="dvs">–</span>' + derbyPicker('B') +
      '<input class="field dname" id="derbyName" data-filter="derbyName" placeholder="Name, z. B. Oberfrankenderby (leer = Derby)" value="' + esc(UI.opts.derbyName || '') + '">' +
      '<button class="btn pri" data-act="derbyAdd">Hinzufügen</button></div>' +
      '<div class="dadd-list"><b>Eigene Derbys (' + own.length + ')</b>' + list + '</div>';
  };
  var refreshAdd = function (focusSlot) {
    var box = document.getElementById('derbyAdd');
    if (!box) return;
    box.innerHTML = UI.derbyAddBox();
    var inp = focusSlot && box.querySelector('[data-slot="' + focusSlot + '"]');
    if (inp && inp.focus) inp.focus();
  };
  UI.derbyPage = function () {
    var season = FR.current(FR.state), rep = FR.ansehenAt(season.year);
    var f = UI.opts.derbyLiga || 'all', st = UI.opts.derbyState || '', art = UI.opts.derbyArt || '';
    var byRank = function (a, b) { return FR.levelOf(season, a) - FR.levelOf(season, b) || (rep[b] || 0) - (rep[a] || 0); };
    var ids;
    if (f === 'AM') ids = FR.poolOf(season).filter(FR.hasDerby);
    else if (f === 'all') { ids = []; FR.LEAGUES.forEach(function (l) { ids = ids.concat(season.leagues[l.id].teams); }); }
    else ids = season.leagues[f].teams.slice();
    if (st) ids = ids.filter(function (id) { return FR.team(id).bl === st; });
    if (art === 'D') ids = ids.filter(FR.hasDerby);
    if (art === 'X') ids = ids.filter(function (id) { return !FR.hasDerby(id); });
    var cards = ids.sort(byRank).map(UI.derbyCard);
    var opts = [['all', 'Alle Ligen']].concat(FR.LEAGUES.map(function (l) { return [l.id, l.name]; })).concat([['AM', 'Amateurligen (mit Derby)']]);
    var arts = [['', 'Alle Vereine'], ['D', 'Mit Derby'], ['X', 'Ohne Derby']];
    var sel = function (act, cur, list) { return '<select class="field" data-act-change="' + act + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === cur ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    var nOwn = FR.ownDerbys().length;
    return '<div class="page-head"><h1>Vereine</h1><span class="sub">' + FR.DERBYS.length + ' recherchierte Derbys' + (nOwn ? ' · ' + nOwn + ' eigene' : '') + '</span><span class="grow"></span>' +
      '<input class="field" placeholder="Verein suchen" data-filter="derbys" style="width:220px">' +
      sel('derbyLiga', f, opts) +
      '<select class="field" data-act-change="derbyState"><option value="">Alle Bundesländer</option>' + FR.STATES.map(function (s) { return '<option' + (s === st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
      sel('derbyArt', art, arts) + '</div>' +
      UI.vereineTabs('derbys') +
      '<div class="card dadd" id="derbyAdd">' + UI.derbyAddBox() + '</div>' +
      '<p class="note dnote">Recherchiert sind die bekannten Derbys, die irgendwo belegt sind, auch echte Stadtderbys wie das Münchner Stadtderby. Beim Überfahren eines Vereins steht die Quelle.</p>' +
      (cards.length ? '<div class="dcards" id="derbyCards">' + cards.join('') + '</div>' : '<div class="card"><div class="empty">Keine Vereine für diese Auswahl.</div></div>');
  };
  UI.actions.derbyLiga = function (el) { UI.opts.derbyLiga = el.value; UI.render(); };
  UI.actions.derbyState = function (el) { UI.opts.derbyState = el.value; UI.render(); };
  UI.actions.derbyArt = function (el) { UI.opts.derbyArt = el.value; UI.render(); };
  UI.filters.derbys = function (el) {
    var q = el.value.trim().toLowerCase();
    Array.prototype.forEach.call(document.querySelectorAll('#derbyCards .dcard'), function (c) {
      c.style.display = !q || c.getAttribute('data-name').indexOf(q) >= 0 ? '' : 'none';
    });
  };
  UI.filters.derbyName = function (el) { UI.opts.derbyName = el.value; };
  // Vereinssuche im Formular: die 8 Treffer mit dem meisten Ansehen
  UI.filters.derbyPick = function (el) {
    var slot = el.getAttribute('data-slot'), box = document.getElementById('dhits' + slot), q = el.value.trim().toLowerCase();
    if (!box) return;
    if (q.length < 2) { box.innerHTML = ''; return; }
    var season = FR.current(FR.state), rep = FR.ansehenAt(season.year);
    var hits = FR.TEAM_LIST.filter(function (t) { return t.name.toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (rep[b.id] || 0) - (rep[a.id] || 0); }).slice(0, 8);
    box.innerHTML = hits.map(function (t) {
      var lid = FR.leagueOf(season, t.id);
      return '<button class="dhit" data-act="derbyPick" data-slot="' + slot + '" data-id="' + t.id + '">' + UI.crest(t.id) + '<b>' + esc(t.name) + '</b><small>' + esc(lid ? FR.L[lid].name : FR.amName(t.id)) + '</small></button>';
    }).join('') || '<span class="dhit muted">Kein Verein gefunden</span>';
  };
  UI.actions.derbyPick = function (el) {
    var slot = el.getAttribute('data-slot');
    UI.opts['derby' + slot] = el.getAttribute('data-id');
    refreshAdd(slot === 'A' && !UI.opts.derbyB ? 'B' : null);
    if (slot === 'B' || UI.opts.derbyB) { var n = document.getElementById('derbyName'); if (n) n.focus(); }
  };
  UI.actions.derbyPickClear = function (el) { UI.opts['derby' + el.getAttribute('data-slot')] = null; refreshAdd(el.getAttribute('data-slot')); };
  UI.actions.derbyFor = function (el) {
    UI.opts.derbyA = el.getAttribute('data-id'); UI.opts.derbyB = null;
    refreshAdd('B');
    var box = document.getElementById('derbyAdd');
    if (box) box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  UI.actions.derbyAdd = function () {
    var a = UI.opts.derbyA, b = UI.opts.derbyB, name = (UI.opts.derbyName || '').trim();
    if (!a || !b) { UI.toast('Bitte zwei Vereine wählen'); return; }
    if (a === b) { UI.toast('Zwei verschiedene Vereine wählen'); return; }
    var d = FR.derbyOf(a, b);
    if (d) { UI.toast('Gibt es schon: ' + d.name + (d.own ? ' (eigenes)' : '')); return; }
    var s = FR.state.settings;
    s.ownDerbys = (s.ownDerbys || []).concat([[a, b, name]]);
    FR.save();
    UI.opts.derbyA = UI.opts.derbyB = null; UI.opts.derbyName = '';
    UI.render();
    UI.toast('Derby hinzugefügt: ' + FR.shortName(a) + ' – ' + FR.shortName(b));
  };
  UI.actions.derbyDel = function (el) {
    var i = +el.getAttribute('data-i'), o = FR.ownDerbys()[i];
    if (!o) return;
    UI.confirm('Eigenes Derby löschen?', FR.nameOf(o[0]) + ' – ' + FR.nameOf(o[1]) + ' (' + (o[2] || 'Derby') + ')', 'Löschen', function () {
      FR.state.settings.ownDerbys = FR.ownDerbys().filter(function (x, n) { return n !== i; });
      FR.save(); UI.render(); UI.toast('Eigenes Derby gelöscht');
    });
  };

  // ---------- Vereinsseite ----------
  var CLUB_TABS = [['uebersicht', 'Übersicht'], ['spiele', 'Spiele'], ['bilanz', 'Bilanz'], ['gegner', 'Gegner & Vergleich'], ['rekorde', 'Rekorde & Serien'], ['ansehen', 'Ansehen']];
  UI.pages.verein = function (route) {
    var id = route[1];
    if (!FR.TEAMS[id]) return '<div class="card"><div class="empty">Verein nicht gefunden.</div></div>';
    var tab = route[2] || 'uebersicht';
    var t = FR.team(id), season = FR.current(FR.state);
    var lid = FR.leagueOf(season, id);
    var rank = FR.ansehenRanking(season.year).filter(function (r) { return r.id === id; })[0];
    var titles = FR.clubTitles(id), rt = FR.realTitles(id);
    var badges = [];
    var nDm = (titles.leagues.BL || []).length + rt.dm.length, nDfb = titles.dfb.length + rt.dfb.length, nLand = titles.land.length + rt.land.length;
    if (nDm) badges.push('<span class="badge gold">' + nDm + '× Deutscher Meister</span>');
    if (nDfb) badges.push('<span class="badge gold">' + nDfb + '× DFB-Pokal</span>');
    if (rt.ddr.length) badges.push('<span class="badge gold">' + rt.ddr.length + '× DDR-Meister</span>');
    if (rt.fdgb.length) badges.push('<span class="badge gold">' + rt.fdgb.length + '× FDGB-Pokal</span>');
    Object.keys(titles.leagues).forEach(function (k) { if (k !== 'BL') badges.push('<span class="badge">' + titles.leagues[k].length + '× Meister ' + esc(FR.L[k].short) + '</span>'); });
    if (nLand) badges.push('<span class="badge">' + nLand + '× Landespokal</span>');
    var row = (lid ? FR.table(season, lid).filter(function (r) { return r.id === id; })[0] : null);
    var isFav = UI.fav() === id;
    var favBtn = '<button class="btn fav-btn' + (isFav ? ' on' : '') + '" data-act="fav" data-id="' + id + '" title="' + (isFav ? 'Nicht mehr als meinen Verein führen' : 'Wird auf der Startseite gezeigt und überall hervorgehoben') + '">' + (isFav ? '★ Mein Verein' : '☆ Als meinen Verein merken') + '</button>';
    var hero = '<div class="club-hero">' + UI.crest(id, 'xl') + '<div style="flex:1;min-width:0"><h1>' + esc(t.name) + '</h1><div class="facts">' +
      '<span>Liga<b>' + esc(lid ? FR.L[lid].name : FR.amName(id)) + (row ? ' · ' + row.pl + '. Platz' : '') + '</b></span>' +
      '<span>Bundesland<b>' + esc(t.bl || '–') + '</b></span><span>Stadion<b>' + esc(t.stadium || '–') + '</b></span>' +
      '<span>Ansehen<b>' + FR.fmt(rank ? rank.v : 0) + ' · Rang ' + (rank ? rank.rank : '–') + '</b></span></div>' +
      (badges.length ? '<div class="badges">' + badges.join('') + '</div>' : '') + '</div>' + favBtn + '</div>';
    var tabs = '<div class="tabs">' + CLUB_TABS.map(function (x) { return '<a href="#/verein/' + id + '/' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>';
    return hero + tabs + (UI.clubTabs[tab] || UI.clubTabs.uebersicht)(id, route);
  };
  UI.actions.fav = function (b) {
    var id = b.getAttribute('data-id');
    FR.state.settings.fav = UI.fav() === id ? null : id;
    FR.save(); UI.render();
    UI.toast(FR.state.settings.fav ? FR.nameOf(id) + ' ist jetzt dein Verein' : 'Kein Verein mehr gemerkt');
  };
  UI.clubTabs = {};
  UI.clubTabs.uebersicht = function (id) {
    var rows = FR.clubSeasons(id).slice().reverse();
    var real = FR.realHistory(id);
    var lvl = function (n) { return ' <span class="lvl">(' + n + ')</span>'; };
    // Platz farbig wie in der Tabelle: Aufstieg/Champions League grün, Europa League blau, Conference League lila,
    // Relegation orange, Abstieg rot; in abgeschlossenen Saisons nach dem tatsächlichen Wechsel
    var ZL = { up: 'Aufstieg', cl: 'Champions League', el: 'Europa League', ecl: 'Conference League', rel: 'Relegation', down: 'Abstieg', champ: 'Deutscher Meister' };
    var used = {};
    var place = function (pl, z, tip, n) {
      if (z) used[z === 'champ' ? 'cl' : z] = 1;
      return '<span class="plc' + (z ? ' z-' + (z === 'champ' ? 'cl' : z) : '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + pl + '.</span>' + (n ? '<small class="muted"> /' + n + '</small>' : '');
    };
    var byYear = {};
    FR.state.seasons.forEach(function (s) { byYear[s.year] = s; });
    var body = rows.map(function (r) {
      var level = r.lid ? FR.L[r.lid].level : FR.AMATEUR_LEVEL, z = '', tip = '';
      if (r.move) { z = r.move === 'up' ? 'up' : 'down'; tip = ZL[z] + (r.via && r.via.indexOf('Amateurliga') !== 0 ? ' (' + r.via + ')' : ''); }
      else if (r.lid && r.sp) { var s = byYear[r.y]; z = UI.zonesFor(s, r.lid, FR.table(s, r.lid))[id] || ''; tip = z ? ZL[z] + (r.live ? ' (vorläufig)' : '') : ''; }
      if (z === 'cl' && r.pl === 1 && level === 1) tip = 'Deutscher Meister · ' + tip;
      return '<tr><td class="l">' + r.name + (r.live ? ' <span class="comp-tag">läuft</span>' : '') + '</td><td class="l">' + (r.lid ? UI.leagueLink(r.lid) : esc(FR.amName(id))) + lvl(level) + '</td>' +
        '<td>' + (r.pl ? place(r.pl, z, tip) : '–') + '</td><td>' + (r.sp != null ? r.sp : '') + '</td><td>' + (r.sp != null ? r.s + '-' + r.u + '-' + r.nn : '') + '</td><td>' + (r.sp != null ? r.tg + ':' + r.gt : '') + '</td><td class="pts">' + (r.pkt != null ? r.pkt : '') + '</td>' +
        '<td class="l">' + esc(r.dfb) + '</td><td class="l">' + esc(r.land) + '</td></tr>';
    }).join('');
    // Reale Saisons darunter, eigener Abschnitt; Auf-/Abstieg aus der Ligahöhe im Folgejahr
    var realBody = real.map(function (r, i) {
      var newer = i > 0 ? real[i - 1] : null;
      // 2008 kam die 3. Liga dazu: alles darunter rutschte eine Ebene tiefer. Wer seine Liga hielt, ist nicht abgestiegen.
      var d = newer && newer.year === r.year + 1 ? newer.level - r.level - (r.year === 2007 && r.level >= 3 ? 1 : 0) : 0;
      var reform = !d && newer && newer.year === 2008 && r.year === 2007 && newer.level !== r.level;
      var z = d < 0 ? 'up' : d > 0 ? 'down' : r.level === 1 && r.pl === 1 ? 'champ' : '';
      return '<tr class="real"><td class="l">' + FR.seasonName(r.year) + '</td><td class="l">' + esc(r.liga) + lvl(r.level) + (reform ? ' <span class="muted">· Ligareform</span>' : '') + '</td><td>' + place(r.pl, z, z ? ZL[z] : '', r.n) + '</td>' +
        '<td colspan="6"></td></tr>';
    }).join('');
    var head = '<tr><th class="l">Saison</th><th class="l">Liga (Ligahöhe)</th><th>Platz</th><th>Sp</th><th>S-U-N</th><th>Tore</th><th>Pkt</th><th class="l">DFB-Pokal</th><th class="l">Landespokal</th></tr>';
    var LEG = [['up', 'var(--green)', 'Aufstieg / Meister / Champions League'], ['el', 'var(--blue)', 'Europa League'], ['ecl', 'var(--violet)', 'Conference League'], ['rel', 'var(--amber)', 'Relegation'], ['down', 'var(--red)', 'Abstieg']];
    if (used.cl) used.up = 1;
    var legend = LEG.filter(function (x) { return used[x[0]]; });
    var table = '<table class="t hist"><thead>' + head + '</thead><tbody>' +
      '<tr class="sec"><td colspan="9">Im Rechner</td></tr>' + body +
      '<tr class="sec real"><td colspan="9">Real seit 2000/01' + (real.length ? '' : ': keine Daten') + '</td></tr>' + realBody + '</tbody></table>' +
      (legend.length ? '<div class="legend">' + legend.map(function (x) { return '<span style="--c:' + x[1] + '">' + x[2] + '</span>'; }).join('') + '</div>' : '');
    var t = FR.clubTitles(id);
    var per = {};
    FR.clubSeasons(id).forEach(function (r) { per[r.league] = (per[r.league] || 0) + 1; });
    var ers = [];
    Object.keys(t.leagues).forEach(function (k) { ers.push('<tr><td class="l">Meister ' + esc(FR.L[k].name) + '</td><td class="l">' + t.leagues[k].join(', ') + '</td></tr>'); });
    if (t.dfb.length) ers.push('<tr><td class="l">DFB-Pokalsieger</td><td class="l">' + t.dfb.join(', ') + '</td></tr>');
    if (t.land.length) ers.push('<tr><td class="l">Landespokalsieger</td><td class="l">' + t.land.join(', ') + '</td></tr>');
    ers.push('<tr><td class="l">Aufstiege / Abstiege</td><td class="l">' + t.ups + ' / ' + t.downs + '</td></tr>');
    // reale Titel: Deutsche Meister, DDR-Meister, DFB-/FDGB-Pokal, Landespokale; dazu Meisterschaften unterhalb der Bundesliga seit 2000/01
    var rt = FR.realTitles(id), now = FR.nameOf(id);
    var seasons = function (list) {
      var groups = [], last = null;
      list.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (x) {
        if (!last || last.as !== x.as) groups.push(last = { as: x.as, sn: [] });
        last.sn.push(x.sn);
      });
      return groups.map(function (g) { return g.sn.join(', ') + (g.as !== now ? ' <span class="muted">(als ' + esc(g.as) + ')</span>' : ''); }).join(', ');
    };
    var realRow = function (label, list) { if (list.length) ers.push('<tr class="real"><td class="l">' + label + ' <span class="comp-tag">real</span></td><td class="l wrap">' + seasons(list) + '</td></tr>'); };
    realRow('Deutscher Meister', rt.dm);
    realRow('DDR-Meister', rt.ddr);
    realRow('DFB-Pokalsieger', rt.dfb);
    realRow('DFB-Pokal-Finalist', rt.dfbFinal);
    realRow('FDGB-Pokalsieger', rt.fdgb);
    realRow('FDGB-Pokal-Finalist', rt.fdgbFinal);
    var byAssoc = {};
    rt.land.forEach(function (x) { (byAssoc[x.assoc] = byAssoc[x.assoc] || []).push(x); });
    Object.keys(byAssoc).forEach(function (k) { realRow('Landespokal ' + esc(k) + ' <b>' + byAssoc[k].length + '×</b>', byAssoc[k].map(function (x) { return { y: x.y, sn: x.sn, as: now }; })); });
    var realChamp = {};
    real.forEach(function (r) { if (r.pl === 1 && r.level > 1) (realChamp[r.liga] = realChamp[r.liga] || []).push(FR.seasonName(r.year)); });
    Object.keys(realChamp).forEach(function (k) { ers.push('<tr class="real"><td class="l">Meister ' + esc(k) + ' <span class="comp-tag">real</span></td><td class="l wrap">' + realChamp[k].reverse().join(', ') + '</td></tr>'); });
    var member = Object.keys(per).map(function (k) { return '<tr><td class="l">' + esc(k) + '</td><td class="num"><b>' + per[k] + '</b> ' + (per[k] === 1 ? 'Saison' : 'Saisons') + '</td></tr>'; }).join('');
    var byLevel = {};
    real.forEach(function (r) { byLevel[r.level] = (byLevel[r.level] || 0) + 1; });
    var realMember = Object.keys(byLevel).sort().map(function (k) { return '<tr class="real"><td class="l">Ligahöhe ' + k + ' <span class="comp-tag">real</span></td><td class="num"><b>' + byLevel[k] + '</b> ' + (byLevel[k] === 1 ? 'Saison' : 'Saisons') + '</td></tr>'; }).join('');
    return '<div class="grid cols-2"><div class="card"><div class="card-head"><h2>Saisonhistorie</h2><span class="note">In Klammern die Ligahöhe: real bis 2007/08 war die Regionalliga die 3. Liga, danach die 3. Liga Ebene 3, die Regionalliga Ebene 4.</span></div><div class="card-body flush">' + table + '</div></div>' +
      '<div class="grid" style="align-content:start"><div class="card"><div class="card-head"><h2>Erfolge</h2></div><div class="card-body flush"><table class="t"><tbody>' + ers.join('') + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Ligazugehörigkeit</h2></div><div class="card-body flush"><table class="t"><tbody>' + member + realMember + '</tbody></table></div><p class="note" style="padding:0 14px 8px">Die Amateurligen (je Bundesland eine) sind das Sammelbecken unter den Regionalligen und haben keine Ligaspiele.</p></div></div></div>';
  };
  UI.clubTabs.spiele = function (id, route) {
    var years = FR.state.seasons.map(function (s) { return s.year; });
    var y = +(route[3] || UI.viewSeason().year);
    if (years.indexOf(y) < 0) y = years[years.length - 1];
    var season = FR.state.seasons.filter(function (s) { return s.year === y; })[0];
    // Ligaspielplan (mit Relegation), darunter je Pokal eine eigene Karte
    var league = [], lid = FR.leagueOf(season, id);
    FR.LEAGUES.forEach(function (l) {
      FR.leagueGames(season, l.id).forEach(function (g) { if (g.h === id || g.a === id) league.push({ wk: g.wk, d: g.wd, t: g.time, rd: g.md + '. Spieltag', h: g.h, a: g.a, hg: g.hg, ag: g.ag }); });
    });
    Object.keys(season.relegation || {}).forEach(function (k) {
      season.relegation[k].legs.forEach(function (m, i) { if (m[0] === id || m[1] === id) league.push({ wk: season.relWeeks[i], d: m[4], t: m[5], tag: 'Relegation', rd: i ? 'Rückspiel' : 'Hinspiel', h: m[0], a: m[1], hg: m[2], ag: m[3] }); });
    });
    var cups = [];
    FR.cupList(season).forEach(function (cup) {
      var games = [], last = null;
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) {
          if (t.h !== id && t.a !== id) return;
          last = { t: t, name: r.name, final: ri === cup.names.length - 1 };
          games.push({ wk: cup.weeks[ri], d: t.d, t: t.t, rd: r.name, h: t.h, a: t.a, hg: t.hg, ag: t.ag, score: FR.cupScore(t), w: FR.cupWinner(t) });
        });
      });
      if (!games.length) return;
      var w = FR.cupWinner(last.t);
      var state = !w ? 'noch dabei' : w !== id ? 'Aus ' + (/Runde/.test(last.name) ? 'in der ' : 'im ') + last.name : last.final ? 'Pokalsieger' : 'noch dabei';
      cups.push({ title: cup.name, state: state, won: w === id && last.final, games: games, dfb: cup.key === 'dfb' });
    });
    cups.sort(function (a, b) { return (b.dfb ? 1 : 0) - (a.dfb ? 1 : 0); });
    var rows = function (list) {
      list.forEach(function (g) { g.y = 0; });
      list.sort(FR.byMatchTime);
      return list.map(function (g) {
        var res = '';
        if (g.hg != null) {
          var gf = g.h === id ? g.hg : g.ag, ga = g.h === id ? g.ag : g.hg;
          var r = g.w ? (g.w === id ? 'S' : 'N') : gf > ga ? 'S' : gf < ga ? 'N' : 'U';
          res = '<span class="form"><i class="' + r + '">' + r + '</i></span>';
        }
        return '<tr><td class="l nowrap muted">' + esc(g.d ? (FR.WD_LONG[g.d] || g.d) + ' ' + (g.t || '') + (g.n ? ' · neutral' : '') : 'Termin offen') + '</td><td class="l">' + (g.tag ? '<span class="comp-tag">' + esc(g.tag) + '</span> ' : '') + esc(g.rd) + '</td><td class="pair">' + UI.pairing(g.h, g.a, g.score || (g.hg == null ? '–:–' : g.hg + ':' + g.ag)) + '</td><td>' + res + '</td></tr>';
      }).join('');
    };
    var opts = FR.state.seasons.map(function (s) { return '<option value="#/verein/' + id + '/spiele/' + s.year + '"' + (s.year === y ? ' selected' : '') + '>' + s.name + '</option>'; }).reverse().join('');
    var card = function (head, right, body, empty) {
      return '<div class="card club-games"><div class="card-head"><h2>' + head + '</h2><span class="grow"></span>' + right + '</div><div class="card-body flush"><table class="t club-games-t"><colgroup><col class="c-when"><col class="c-rd"><col><col class="c-res"></colgroup><tbody>' +
        (body || '<tr><td class="empty" colspan="4">' + empty + '</td></tr>') + '</tbody></table></div></div>';
    };
    var html = card('Ligaspielplan ' + season.name + (lid ? ' <span class="muted">· ' + esc(FR.L[lid].name) + '</span>' : ''), '<select class="field" data-nav>' + opts + '</select>', rows(league),
      lid ? 'Keine Ligaspiele.' : 'Spielt in der ' + esc(FR.amName(id)) + ', dort gibt es im Rechner keine Ligaspiele.');
    cups.forEach(function (c) {
      html += card(esc(c.title) + ' ' + season.name, '<span class="' + (c.won ? 'badge gold' : 'muted') + '">' + esc(c.state) + '</span>', rows(c.games), '');
    });
    return html;
  };
  UI.clubTabs.bilanz = function (id) {
    var sum = FR.clubSummary(id);
    if (!sum.length) return '<div class="card"><div class="empty">Noch keine Spiele.</div></div>';
    var tot = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 };
    sum.forEach(function (r) { ['sp', 's', 'u', 'n', 'tg', 'gt'].forEach(function (k) { tot[k] += r[k]; }); });
    var row = function (name, r, isTot) {
      return '<tr' + (isTot ? ' class="sep-top"' : '') + '><td class="l"><b>' + esc(name) + '</b></td><td>' + r.sp + '</td><td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td><td>' + r.tg + ':' + r.gt + '</td><td>' + FR.signed(r.tg - r.gt) + '</td><td>' + (r.sp ? Math.round(100 * r.s / r.sp) : 0) + ' %</td></tr>';
    };
    var home = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 }, away = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 }, neutral = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 };
    FR.clubMatches(id).forEach(function (m) {
      var r = FR.resultFor(m, id), b = m.n ? neutral : r.home ? home : away; // DFB-Pokalfinale: neutral, weder Heim noch Auswärts
      b.sp++; b.tg += r.gf; b.gt += r.ga; if (r.res === 'S') b.s++; else if (r.res === 'U') b.u++; else b.n++;
    });
    return '<div class="card"><div class="card-head"><h2>Bilanz nach Wettbewerb</h2><span class="note">Im Pokal zählt ein Elfmeterschießen als Sieg bzw. Niederlage.</span></div><div class="card-body flush"><table class="t"><thead><tr><th class="l">Wettbewerb</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff</th><th>Siegquote</th></tr></thead><tbody>' +
      sum.map(function (r) { return row(r.name, r); }).join('') + row('Gesamt', tot, true) + row('davon Heim', home, true) + row('davon Auswärts', away) + (neutral.sp ? row('davon neutral (Finale)', neutral) : '') + '</tbody></table></div></div>';
  };
  UI.clubTabs.gegner = function (id, route) {
    var opp = route[3];
    var list = FR.opponents(id);
    var left = '<div class="card"><div class="card-head"><h2>Alle Gegner</h2><span class="muted">' + list.length + '</span></div><div class="card-body flush scroll-y"><table class="t"><thead><tr><th class="l">Gegner</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th></tr></thead><tbody>' +
      list.map(function (o) { return '<tr' + (o.id === opp ? ' class="mark"' : '') + '><td class="l team"><a class="club" href="#/verein/' + id + '/gegner/' + o.id + '">' + UI.crest(o.id) + '<span class="club-name">' + esc(FR.nameOf(o.id)) + '</span></a></td><td>' + o.sp + '</td><td>' + o.s + '</td><td>' + o.u + '</td><td>' + o.n + '</td><td>' + o.tg + ':' + o.gt + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    var right;
    if (!opp) right = '<div class="card"><div class="card-head"><h2>Direkter Vergleich</h2></div><div class="card-body"><p class="note">Wähle links einen Gegner oder suche einen Verein:</p><input class="field" placeholder="Verein suchen" data-filter="h2h" data-club="' + id + '" style="width:100%"><div id="h2hHits" style="margin-top:8px"></div></div></div>';
    else {
      var h = FR.h2h(id, opp), s = h.sum;
      right = '<div class="card"><div class="card-head"><h2>' + esc(FR.shortName(id)) + ' gegen ' + esc(FR.shortName(opp)) + '</h2><span class="grow"></span><a class="btn small" href="#/verein/' + opp + '/gegner/' + id + '">Umdrehen</a></div>' +
        '<div class="kpi" style="padding:12px 14px 0"><div class="card"><b>' + s.sp + '</b><span>Spiele</span></div><div class="card"><b class="trend-up">' + s.s + '</b><span>Siege</span></div><div class="card"><b>' + s.u + '</b><span>Unentschieden</span></div><div class="card"><b class="trend-down">' + s.n + '</b><span>Niederlagen · Tore ' + s.tg + ':' + s.gt + '</span></div></div>' +
        '<div class="card-body flush"><table class="t"><tbody>' + (h.list.map(function (m) { return UI.matchLine({ rd: FR.seasonName(m.y) + ' · ' + FR.compLabel(m) + ' · ' + m.rd, h: m.h, a: m.a, hg: m.hg, ag: m.ag, nv: m.nv, ph: m.ph, pa: m.pa }); }).join('') || '<tr><td class="empty">Noch nie gegeneinander gespielt.</td></tr>') + '</tbody></table></div></div>';
    }
    return '<div class="grid cols-2">' + left + right + '</div>';
  };
  UI.filters.h2h = function (el) {
    var q = el.value.trim().toLowerCase(), id = el.getAttribute('data-club');
    var hits = q.length < 2 ? [] : FR.TEAM_LIST.filter(function (t) { return t.id !== id && t.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 12);
    document.getElementById('h2hHits').innerHTML = hits.map(function (t) { return '<div style="padding:3px 0"><a class="club" href="#/verein/' + id + '/gegner/' + t.id + '">' + UI.crest(t.id) + '<span class="club-name">' + esc(t.name) + '</span></a></div>'; }).join('');
  };
  UI.clubTabs.rekorde = function (id) {
    var ms = FR.clubMatches(id);
    var league = ms.filter(function (m) { return m.c === 'L'; });
    var best = function (list, fn) { var b = null, bv = -1; list.forEach(function (m) { var v = fn(m); if (v > bv) { bv = v; b = m; } }); return bv > 0 ? b : null; };
    var win = best(ms, function (m) { var r = FR.resultFor(m, id); return r.gf > r.ga ? (r.gf - r.ga) * 100 + r.gf : -1; });
    var loss = best(ms, function (m) { var r = FR.resultFor(m, id); return r.ga > r.gf ? (r.ga - r.gf) * 100 + r.ga : -1; });
    var goals = best(ms, function (m) { return m.hg + m.ag; });
    var line = function (title, m) { return '<tr><td class="l"><b>' + title + '</b></td>' + (m ? '<td class="l muted">' + FR.seasonName(m.y) + ' · ' + esc(FR.compLabel(m)) + ' · ' + esc(m.rd) + '</td><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag) + '</td>' : '<td colspan="2" class="l muted">–</td>') + '</tr>'; };
    var st = FR.streaks(id);
    var sline = function (title, s) { return '<tr><td class="l"><b>' + title + '</b></td><td class="num"><b>' + (s ? s.n : 0) + '</b> ' + (s && s.n === 1 ? 'Spiel' : 'Spiele') + '</td><td class="l muted">' + (s ? FR.seasonName(s.from.y) + ', ' + esc(s.from.rd) + ' bis ' + FR.seasonName(s.to.y) + ', ' + esc(s.to.rd) : '') + '</td></tr>'; };
    var seasons = FR.clubSeasons(id).filter(function (r) { return r.sp; });
    var sbest = function (title, fn, desc) {
      var b = seasons.slice().sort(function (a, c) { return desc ? fn(c) - fn(a) : fn(a) - fn(c); })[0];
      return '<tr><td class="l"><b>' + title + '</b></td><td class="num"><b>' + (b ? fn(b) : '–') + '</b></td><td class="l muted">' + (b ? b.name + ' · ' + esc(b.league) : '') + '</td></tr>';
    };
    return '<div class="grid cols-2"><div class="card"><div class="card-head"><h2>Spiele</h2></div><div class="card-body flush"><table class="t"><tbody>' + line('Höchster Sieg', win) + line('Höchste Niederlage', loss) + line('Torreichstes Spiel', goals) + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Serien in Ligaspielen</h2></div><div class="card-body flush"><table class="t"><tbody>' + sline('Längste Siegesserie', st.S) + sline('Ungeschlagen in Folge', st.unbeaten) + sline('Längste Remisserie', st.U) + sline('Sieglos in Folge', st.winless) + sline('Längste Niederlagenserie', st.N) + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Beste und schlechteste Saisons</h2></div><div class="card-body flush"><table class="t"><tbody>' +
      sbest('Meiste Punkte', function (r) { return r.pkt; }, true) + sbest('Meiste Tore', function (r) { return r.tg; }, true) + sbest('Wenigste Gegentore', function (r) { return r.gt; }, false) + sbest('Wenigste Punkte', function (r) { return r.pkt; }, false) +
      '</tbody></table><p class="note" style="padding:0 14px">' + league.length + ' Ligaspiele ausgewertet.</p></div></div></div>';
  };
  UI.clubTabs.ansehen = function (id) {
    var season = FR.current(FR.state);
    var lines = FR.ansehenLines(id, season.year);
    var total = lines.reduce(function (s, l) { return s + l.val; }, 0);
    // Ansehen zu Beginn jeder Saison: real ab 2001/02 (aus den Vorjahren), dann im Rechner
    var hist = [];
    for (var y = 2001; y < FR.state.seasons[0].year; y++) hist.push({ name: FR.seasonName(y), short: String(y).slice(2), v: FR.ansehenOf(id, y), real: true });
    FR.state.seasons.forEach(function (s) { hist.push({ name: s.name, short: String(s.year).slice(2), v: FR.ansehenOf(id, s.year) }); });
    var max = Math.max.apply(null, hist.map(function (h) { return h.v; }).concat([1]));
    var bars = '<div class="rep-bars">' + hist.map(function (h) {
      return '<div title="' + h.name + ': ' + FR.fmt(h.v) + (h.real ? ' (real)' : '') + '"><i class="' + (h.real ? 'real' : '') + '" style="height:' + Math.max(2, 150 * h.v / max) + 'px"></i><span>' + h.short + '</span></div>';
    }).join('') + '</div><p class="note" style="padding:0 14px">Grau: Ansehen zu Beginn der realen Saisons, orange: im Rechner.</p>';
    // Eine Zeile je Saison, oben die Bereiche: Liga, Europapokal, DFB-Pokal, Landespokal, Titel
    var COLS = [['liga', 'Liga'], ['euro', 'Europapokal'], ['dfb', 'DFB-Pokal'], ['land', 'Landespokal'], ['titel', 'Titel']];
    var short = function (l) {
      var t = l.label;
      if (l.kind === 'liga') return t.replace(/ \(\d\),/, ',');
      if (l.kind === 'euro') return t.replace('Europapokal: ', '');
      if (l.kind === 'dfb') return /^FDGB/.test(t) ? t.replace('-Pokal:', '') : t.replace(/^DFB-Pokal: /, '');
      if (l.kind === 'land') return t.replace(/^Landespokal [^:]*: /, '');
      return t.replace('Deutscher Meister', 'Meister').replace('-Titel', '').replace(/^Titel Landespokal.*/, 'Landespokal');
    };
    var rowsBy = {}, order = [];
    lines.forEach(function (l) {
      if (!(l.val > 0)) return;
      var sn = l.sn || FR.seasonName(l.year), key = l.year + '|' + sn + '|' + (l.real ? 1 : 0);
      var r = rowsBy[key];
      if (!r) { r = rowsBy[key] = { year: l.year, sn: sn, real: l.real, cells: {}, val: 0, w: null, tw: null }; order.push(r); }
      (r.cells[l.kind] = r.cells[l.kind] || []).push(l);
      r.val += l.val;
      if (l.title) r.tw = l.w; else if (r.w == null) r.w = l.w;
    });
    var used = COLS.filter(function (c) { return order.some(function (r) { return r.cells[c[0]]; }); });
    var fw = function (w) { return '×' + (Math.round(w * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 }); };
    var body = order.map(function (r) {
      var tds = used.map(function (c) {
        var ls = r.cells[c[0]];
        if (!ls) return '<td class="l muted">–</td>';
        var pts = ls.reduce(function (s, l) { return s + l.pts; }, 0);
        return '<td class="l"><span class="rep-what">' + esc(ls.map(short).join(', ')) + '</span> <b>' + UI.num1(pts) + '</b></td>';
      }).join('');
      var w = r.w != null ? fw(r.w) + (r.tw != null && r.tw !== r.w ? ' <span class="muted">· Titel ' + fw(r.tw) + '</span>' : '') : fw(r.tw);
      return '<tr' + (r.real ? ' class="real"' : '') + '><td class="l nowrap">' + esc(r.sn) + (r.real ? ' <span class="comp-tag">real</span>' : '') + '</td>' + tds + '<td class="nowrap">' + w + '</td><td class="pts">' + UI.num1(r.val) + '</td></tr>';
    }).join('');
    var head = '<tr><th class="l">Saison</th>' + used.map(function (c) { return '<th class="l">' + c[1] + '</th>'; }).join('') + '<th>Gewicht</th><th>Wert</th></tr>';
    return '<div class="card"><div class="card-head"><h2>Zusammensetzung</h2><span class="grow"></span><b>' + FR.fmt(total) + '</b></div><div class="card-body flush scroll-y rep-comp"><table class="t"><thead>' + head + '</thead><tbody>' +
        (body || '<tr><td class="empty" colspan="' + (used.length + 3) + '">Noch kein Ansehen.</td></tr>') + '</tbody></table></div></div>' +
      '<div class="card" style="margin-top:16px"><div class="card-head"><h2>Ansehen zu Saisonbeginn</h2></div>' + bars + '<p class="note" style="padding:0 14px 10px">Jede Saison bringt Punkte für den Ligaplatz, dazu Europapokal, Pokalrunden und Titel. Die letzten 5 Saisons zählen doppelt, die Saisons 6 bis 10 mal 1,5, die Saisons 11 bis 20 einfach, danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr behalten Saisons bis zur 3. Liga und DFB-Pokal-Endspiele den Grundwert 0,25. Titel verblassen langsamer und behalten 0,4. Real zählen die Ligahistorie ab 2000/01, alle Deutschen Meister und DDR-Meister, DFB- und FDGB-Pokal-Endspiele und Landespokalsiege. Eine Saison zählt erst, wenn die nächste gestartet ist.</p>' + '</div>';
  };

  // ---------- Archiv ----------
  var ARCH_TABS = [['saisons', 'Saisons'], ['meister', 'Meister'], ['pokal', 'Pokalsieger'], ['rekorde', 'Rekorde'], ['titel', 'Titelsammler']];
  UI.pages.archiv = function (route) {
    var tab = route[1] || 'saisons';
    if (tab === 'saison') return UI.archivSeason(route);
    var head = '<div class="page-head"><h1>Archiv</h1><span class="sub">' + FR.state.seasons.length + (FR.state.seasons.length === 1 ? ' Saison' : ' Saisons') + '</span></div><div class="tabs">' +
      ARCH_TABS.map(function (t) { return '<a href="#/archiv/' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    return head + (UI.archTabs[tab] || UI.archTabs.saisons)(route);
  };
  UI.archTabs = {};
  UI.archTabs.saisons = function () {
    var rows = FR.state.seasons.slice().reverse().map(function (s) {
      var closed = s.status === 'closed';
      var champ = closed ? FR.table(s, 'BL')[0].id : null;
      var dfb = FR.cupChampion(s.cups.dfb);
      return '<tr><td class="l"><a href="#/archiv/saison/' + s.year + '"><b>' + s.name + '</b></a></td><td class="l">' + (closed ? 'abgeschlossen' : s.status === 'done' ? 'fertig gespielt' : 'läuft') + '</td><td class="l team">' + (champ ? UI.club(champ) : '–') + '</td><td class="l team">' + (dfb ? UI.club(dfb) : '–') + '</td><td><a class="btn small" href="#/archiv/saison/' + s.year + '">Tabellen</a></td></tr>';
    }).join('');
    return '<div class="card"><div class="card-body flush"><table class="t"><thead><tr><th class="l">Saison</th><th class="l">Stand</th><th class="l">Deutscher Meister</th><th class="l">DFB-Pokalsieger</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  };
  UI.archivSeason = function (route) {
    var y = +route[2];
    var s = FR.state.seasons.filter(function (x) { return x.year === y; })[0] || FR.current(FR.state);
    var lid = FR.L[route[3]] ? route[3] : 'BL';
    var tabs = '<div class="tabs">' + FR.LEAGUES.map(function (l) { return '<a href="#/archiv/saison/' + s.year + '/' + l.id + '" class="' + (l.id === lid ? 'on' : '') + '">' + esc(l.short) + '</a>'; }).join('') + '</div>';
    var plan = FR.transitionPlan(s);
    var moves = plan.moves.filter(function (m) { return m.from === lid || m.to === lid; });
    var mv = '<div class="card"><div class="card-head"><h3>Wechsel</h3></div><div class="card-body">' + (moves.length ? moves.map(function (m) {
      var inn = m.to === lid;
      return '<div style="padding:3px 0" class="inline"><span class="' + (inn ? 'trend-up' : 'trend-down') + '">' + (inn ? '→ neu' : m.type === 'up' ? '▲' : '▼') + '</span>' + UI.club(m.id) + '<span class="muted">' + esc(inn ? 'aus ' + (m.from === 'AM' ? FR.amName(m.id) : FR.L[m.from].name) : (m.to === 'AM' || !m.to ? FR.amName(m.id) : FR.L[m.to].name)) + (m.via && m.via.indexOf('Amateurliga') !== 0 ? ' · ' + esc(m.via) : '') + '</span></div>';
    }).join('') : '<span class="muted">–</span>') + (s.status !== 'closed' ? '<p class="note">Vorläufig, die Saison ist noch nicht abgeschlossen.</p>' : '') + '</div></div>';
    var cups = FR.cupList(s).map(function (c) { var w = FR.cupChampion(c); return '<div style="padding:3px 0" class="inline"><span class="muted" style="width:220px">' + esc(c.name) + '</span>' + (w ? UI.club(w) : '<span class="muted">offen</span>') + '</div>'; }).join('');
    return '<div class="page-head"><h1>Saison ' + s.name + '</h1><span class="grow"></span><a class="btn" href="#/archiv">Alle Saisons</a></div>' + tabs +
      '<div class="grid cols-2"><div class="card"><div class="card-head"><h2>' + esc(FR.L[lid].name) + '</h2></div><div class="card-body flush">' + UI.table(s, lid, FR.table(s, lid), {}) + '</div>' + UI.legendFor(lid) + '</div>' +
      '<div class="grid" style="align-content:start">' + mv + '<div class="card"><div class="card-head"><h3>Pokalsieger</h3></div><div class="card-body">' + cups + '</div></div></div></div>';
  };
  UI.archTabs.meister = function () {
    var closed = FR.state.seasons.filter(function (s) { return s.status === 'closed'; }).reverse();
    if (!closed.length) return '<div class="card"><div class="empty">Noch keine abgeschlossene Saison.</div></div>';
    var head = '<tr><th class="l">Saison</th>' + FR.LEAGUES.map(function (l) { return '<th class="l">' + esc(l.short) + '</th>'; }).join('') + '</tr>';
    var body = closed.map(function (s) {
      return '<tr><td class="l"><a href="#/archiv/saison/' + s.year + '">' + s.name + '</a></td>' + FR.LEAGUES.map(function (l) { return '<td class="l team">' + UI.club(FR.table(s, l.id)[0].id, { short: true }) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Meister aller Ligen</h2></div><div class="card-body flush"><table class="t champs"><colgroup><col style="width:84px">' + FR.LEAGUES.map(function () { return '<col>'; }).join('') + '</colgroup>' + head + body + '</table></div></div>';
  };
  UI.archTabs.pokal = function () {
    var seasons = FR.state.seasons.slice().reverse();
    var body = seasons.map(function (s) {
      var d = FR.cupChampion(s.cups.dfb);
      var lands = FR.STATES.map(function (st) { var c = s.cups.land[st]; var w = c && FR.cupChampion(c); return w ? '<div class="inline" style="padding:1px 0"><span class="muted" style="width:170px;font-size:12px">' + esc(st) + '</span>' + UI.club(w, { short: true }) + '</div>' : ''; }).join('');
      return '<div class="card"><div class="card-head"><h3>' + s.name + '</h3><span class="grow"></span>' + (d ? '<span class="muted">DFB-Pokal:</span> ' + UI.club(d) : '<span class="muted">läuft</span>') + '</div><div class="card-body" style="columns:2;column-gap:20px">' + lands + '</div></div>';
    }).join('');
    return '<div class="grid">' + body + '</div>';
  };
  UI.archTabs.rekorde = function () {
    var scope = UI.opts.recScope || 'all';
    var r = FR.records(scope, 10);
    var opts = [['all', 'Alle Ligen']].concat(FR.LEAGUES.map(function (l) { return [l.id, l.name]; })).concat([['DFB', 'DFB-Pokal']]);
    var mtable = function (title, list) {
      return '<div class="card"><div class="card-head"><h3>' + title + '</h3></div><div class="card-body flush"><table class="t"><tbody>' + (list.map(function (m) { return UI.matchLine({ rd: FR.seasonName(m.y) + ' · ' + (m.c === 'L' ? FR.L[m.lid].short : 'DFB') + ' · ' + m.rd, h: m.h, a: m.a, hg: m.hg, ag: m.ag, nv: m.nv, ph: m.ph, pa: m.pa }); }).join('') || '<tr><td class="empty">–</td></tr>') + '</tbody></table></div></div>';
    };
    var stable = function (title, list, val) {
      return '<div class="card"><div class="card-head"><h3>' + title + '</h3></div><div class="card-body flush"><table class="t"><tbody>' + (list.map(function (x, i) { return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(x.id) + '</td><td class="l muted">' + x.name + ' · ' + esc(FR.L[x.lid].short) + ', ' + x.pl + '.</td><td class="num"><b>' + val(x) + '</b></td></tr>'; }).join('') || '<tr><td class="empty">Erst nach einer fertigen Saison.</td></tr>') + '</tbody></table></div></div>';
    };
    var sel = '<select class="field" data-act-change="recScope">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === scope ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    return '<div class="inline" style="margin-bottom:12px">' + sel + '<span class="note">Saisonwerte zählen nur fertig gespielte Ligen. Punkte werden als Schnitt pro Spiel verglichen.</span></div><div class="grid cols-2">' +
      mtable('Höchste Siege', r.wins) + mtable('Torreichste Spiele', r.goals) +
      (scope === 'DFB' ? '' : stable('Meiste Punkte (Schnitt)', r.mostPts, function (x) { return x.pkt + ' Pkt.'; }) + stable('Wenigste Punkte (Schnitt)', r.fewestPts, function (x) { return x.pkt + ' Pkt.'; }) +
        stable('Meiste Tore', r.mostGoals, function (x) { return x.tg; }) + stable('Wenigste Gegentore', r.fewestAgainst, function (x) { return x.gt; })) + '</div>';
  };
  UI.actions.recScope = function (el) { UI.opts.recScope = el.value; UI.render(); };
  // Titelsammler: Deutscher Meister (Bundesliga mit allen Meistern seit 1903, DDR, Rechner), Deutscher Pokal (DFB, FDGB, Rechner),
  // Landespokal (real, Rechner). Auf der Vereinsseite bleiben DDR und FDGB getrennt.
  UI.archTabs.titel = function () {
    var scope = UI.opts.titelScope || 'alle';
    var all = FR.titleSplit().map(function (t) {
      var r = t.real, c = t.calc;
      t.sortAll = [r.dm + r.ddr + c.bl, r.dfb + r.fdgb + c.dfb, r.land + c.land];
      t.sortCalc = [c.bl, c.dfb, c.land];
      return t;
    });
    var key = scope === 'alle' ? 'sortAll' : 'sortCalc';
    var list = all.filter(function (t) { return t[key].some(function (x) { return x > 0; }); }).sort(function (a, b) {
      var x = a[key], y = b[key];
      return (y[0] + y[1]) - (x[0] + x[1]) || y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de');
    });
    var sw = '<div class="inline" style="margin-bottom:12px">' + UI.seg('titelScope', [['alle', 'Sortiert nach allen Titeln'], ['rechner', 'Sortiert nach Titeln im Rechner']], scope) +
      '<span class="note">Bundesliga: alle Deutschen Meister seit 1903, ab 1963 die Bundesliga. DDR: DDR-Meister 1950–1991. DFB: DFB-Pokal seit 1935 mit Tschammerpokal. FDGB: FDGB-Pokal. Rechner: jede abgeschlossene Saison.</span></div>';
    if (!list.length) return sw + '<div class="card"><div class="empty">Noch keine Titel vergeben.</div></div>';
    var n = function (v, cls) { return '<td class="' + cls + '">' + (v || '<span class="nil">–</span>') + '</td>'; };
    var head = '<tr class="grp"><th colspan="2"></th><th colspan="3" class="g">Deutscher Meister</th><th colspan="3" class="g">Deutscher Pokal</th><th colspan="2" class="g">Landespokal</th></tr>' +
      '<tr><th>#</th><th class="l">Verein</th><th class="tr" title="Deutsche Meister seit 1903, ab 1963 Bundesliga">Bundesliga</th><th class="tr">DDR</th><th class="tr tcr">Rechner</th>' +
      '<th class="tr">DFB</th><th class="tr">FDGB</th><th class="tr tcr">Rechner</th><th class="tr">Real</th><th class="tr tcr">Rechner</th></tr>';
    var body = list.slice(0, 500).map(function (t, i) {
      var r = t.real, c = t.calc;
      return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(t.id) + '</td>' +
        n(r.dm, 'tr') + n(r.ddr, 'tr') + n(c.bl, 'tr tcr') + n(r.dfb, 'tr') + n(r.fdgb, 'tr') + n(c.dfb, 'tr tcr') + n(r.land, 'tr') + n(c.land, 'tr tcr') + '</tr>';
    }).join('');
    return sw + '<div class="card"><div class="card-body flush"><table class="t titel-t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div></div>';
  };

  // ---------- Ansehen ----------
  // ---------- Ansehen ----------
  var REP_TABS = [['', 'Rangliste'], ['erklaerung', 'So entsteht das Ansehen']];
  UI.REP_COLORS = { liga: '#2f6db3', euro: '#1f9d6b', dfb: '#ff7a00', land: '#e0a800', titel: '#8e44ad' };
  UI.pages.ansehen = function (route) {
    var tab = route[1] === 'erklaerung' ? 'erklaerung' : '';
    var season = FR.current(FR.state), f = UI.opts.repFilter || '';
    var opts = [['', 'Top 300']].concat(FR.LEAGUES.map(function (l) { return [l.id, l.name]; })).concat([['AM', 'Amateurligen']]);
    var tools = tab ? '' : '<input class="field" placeholder="Verein suchen" data-filter="rep" style="width:220px"><select class="field" data-act-change="repFilter">' +
      opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === f ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    return '<div class="page-head"><h1>Ansehen</h1><span class="sub">Stand zu Beginn der Saison ' + season.name + '</span><span class="grow"></span>' + tools + '</div>' +
      '<div class="tabs">' + REP_TABS.map(function (t) { return '<a href="#/ansehen' + (t[0] ? '/' + t[0] : '') + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>' +
      (tab ? repExplain(season) : repRanking(season, f));
  };
  // Platzveränderung zur Vorsaison: Pfeil mit kleiner Zahl
  UI.rankMove = function (now, prev) {
    if (!prev) return '';
    var d = prev.rank - now.rank;
    return d > 0 ? '<small class="rk up" title="' + d + ' Plätze besser als vor einem Jahr">▲' + d + '</small>'
      : d < 0 ? '<small class="rk down" title="' + (-d) + ' Plätze schlechter als vor einem Jahr">▼' + (-d) + '</small>' : '<small class="rk eq" title="Gleicher Platz wie vor einem Jahr">–</small>';
  };
  UI.prevRanking = function (season) {
    var m = {};
    FR.ansehenRanking(season.year - 1).forEach(function (r) { m[r.id] = r; });
    return m;
  };
  // Verein mit kleiner Zeile darunter (z. B. Bundesland)
  UI.club2 = function (id, sub) {
    return '<a class="club club-2l" href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.nameOf(id)) + '<small>' + esc(sub || '') + '</small></span></a>';
  };
  function repRanking(season, f) {
    var now = FR.ansehenRanking(season.year), parts = FR.ansehenParts(season.year), prev = UI.prevRanking(season);
    var rows = now.filter(function (r) {
      if (!f) return r.rank <= 300;
      if (f === 'AM') return !FR.leagueOf(season, r.id);
      return FR.leagueOf(season, r.id) === f;
    });
    var cell = function (v) { v = Math.round(v || 0); return '<td class="num part" data-sort="' + v + '">' + (v ? FR.fmt(v) : '<span class="muted">–</span>') + '</td>'; };
    var body = rows.map(function (r) {
      var p = prev[r.id], pt = parts[r.id] || {}, lid = FR.leagueOf(season, r.id), dv = p ? Math.round(r.v - p.v) : 0;
      return '<tr data-name="' + esc(FR.nameOf(r.id).toLowerCase()) + '"><td class="pos rkpos" data-sort="' + r.rank + '">' + r.rank + UI.rankMove(r, p) + '</td>' +
        '<td class="l team" data-sort="' + esc(FR.nameOf(r.id)) + '">' + UI.club2(r.id, FR.team(r.id).bl) + '</td>' +
        '<td class="l muted">' + esc(lid ? FR.L[lid].name : FR.amName(r.id)) + '</td>' +
        FR.ANSEHEN_PARTS.map(function (k) { return cell(pt[k[0]]); }).join('') +
        '<td class="num rkval" data-sort="' + Math.round(r.v) + '"><b>' + FR.fmt(r.v) + '</b>' + (p ? '<small class="' + (dv >= 0 ? 'up' : 'down') + '" title="Änderung zur Vorsaison">' + (dv >= 0 ? '+' : '−') + FR.fmt(Math.abs(dv)) + '</small>' : '') + '</td></tr>';
    }).join('');
    var head = '<tr><th>#</th><th class="l">Verein</th><th class="l">Liga</th>' + FR.ANSEHEN_PARTS.map(function (k) {
      return '<th><i class="dot" style="background:' + UI.REP_COLORS[k[0]] + '"></i>' + k[1] + '</th>'; }).join('') + '<th>Ansehen</th></tr>';
    return '<div class="card"><div class="card-body flush"><table class="t rep-t" id="repTable"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="note" style="padding:8px 14px">Pfeil neben dem Platz: Plätze gewonnen oder verloren gegenüber dem Stand vor einem Jahr. Kleine Zahl unter dem Ansehen: Änderung der Punkte. Klick auf einen Spaltenkopf sortiert.</p></div>';
  }

  // „So entsteht das Ansehen“: einfach erklärt, mit Bildern aus den echten Zahlen
  function repExplain(season) {
    var A = FR.ANSEHEN, C = UI.REP_COLORS, y = season.year;
    var ex = UI.fav() || FR.ansehenRanking(y)[0].id;
    var parts = FR.ansehenParts(y)[ex], total = FR.ansehenAt(y)[ex] || 0;
    // Bild 1: Zusammensetzung eines Vereins als Balken
    var seg = FR.ANSEHEN_PARTS.filter(function (k) { return parts[k[0]] >= 0.5; }).map(function (k) {
      return '<i style="flex:' + parts[k[0]].toFixed(1) + ';background:' + C[k[0]] + '" title="' + k[1] + ': ' + FR.fmt(parts[k[0]]) + '"></i>';
    }).join('');
    var legend = FR.ANSEHEN_PARTS.map(function (k) { return '<span><i class="dot" style="background:' + C[k[0]] + '"></i>' + k[1] + ' <b>' + FR.fmt(parts[k[0]]) + '</b></span>'; }).join('');
    var c1 = card('Kurz gesagt (Beispiel: ' + FR.nameOf(ex) + ')',
      '<p>Jede Saison bringt einem Verein Punkte: für den <b>Ligaplatz</b>, für den <b>Europapokal</b>, für die erreichte Runde im <b>DFB-Pokal</b> und im <b>Landespokal</b> und für <b>Titel</b>. ' +
      'Frische Saisons zählen mehr als alte. Alles zusammen ist das Ansehen.</p>' +
      '<div class="ex-club">' + UI.crest(ex) + '<b>' + esc(FR.nameOf(ex)) + '</b><span class="grow"></span><b class="ex-total">' + FR.fmt(total) + '</b></div>' +
      '<div class="stackbar">' + seg + '</div><div class="stacklegend">' + legend + '</div>', true);
    // Ligaplätze je Ligahöhe: Zonen (Aufstieg bzw. Europapokal, Mittelfeld, Abstieg) mit Plätzen und Punkten
    var L = [['BL', 0, 3], ['BL2', 3, 3], ['BL3', 3, 4], ['L4NO', 2, 3], ['RGN', 1, 3]];
    var NAMES = { 1: 'Bundesliga', 2: '2. Bundesliga', 3: '3. Bundesliga', 4: '4. Liga', 5: 'Regionalliga' };
    var zonesOf = function (x) {
      var l = FR.L[x[0]], n = l.size, up = x[1], down = x[2], P = function (pl) { return FR.placePoints(l.level, pl, n, up, down); };
      var euro = l.level === 1 ? A.levels[1].euro : 0, z = [];
      if (euro) z.push({ k: 'up', name: 'Europapokal', from: 1, to: euro, hi: P(1), lo: P(euro) });
      else if (up) z.push({ k: 'up', name: 'Aufstieg', from: 1, to: up, hi: P(1), lo: P(up) });
      z.push({ k: 'mid', name: 'Mittelfeld', from: (euro || up) + 1, to: n - down, hi: P((euro || up) + 1), lo: P(n - down) });
      if (down) z.push({ k: 'down', name: 'Abstieg', from: n - down + 1, to: n, hi: P(n - down + 1), lo: P(n) });
      return { name: NAMES[l.level], lv: l.level, zones: z, top: P(1), low: P(n) };
    };
    var levels = L.map(zonesOf);
    var ZC = { up: '#1f9d6b', mid: C.liga, down: '#c0392b' };
    // Bild: Treppe auf logarithmischer Achse, die Zonen farbig
    var W = 820, x0 = 150, lg = function (v) { return x0 + (W - x0 - 50) * Math.log(v / 4) / Math.log(480 / 4); };
    var rowsN = levels.length + 1;
    var svg = '<svg class="ex-svg" viewBox="0 0 ' + W + ' ' + (rowsN * 34 + 30) + '" role="img" aria-label="Punkte je Ligahöhe">';
    [5, 10, 25, 50, 100, 200, 400].forEach(function (t) { svg += '<line x1="' + lg(t) + '" x2="' + lg(t) + '" y1="4" y2="' + (rowsN * 34 + 6) + '" stroke="#e3e8ee"/><text x="' + lg(t) + '" y="' + (rowsN * 34 + 22) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
    levels.forEach(function (s, i) {
      var yy = 10 + i * 34;
      svg += '<text x="0" y="' + (yy + 15) + '" class="lb">' + s.lv + ' · ' + esc(s.name) + '</text><rect x="' + lg(s.low) + '" y="' + (yy + 6) + '" width="' + (lg(s.top) - lg(s.low)) + '" height="8" rx="3" fill="#dbe3ee"/>';
      s.zones.forEach(function (z) { svg += '<rect x="' + lg(z.lo) + '" y="' + yy + '" width="' + Math.max(4, lg(z.hi) - lg(z.lo)) + '" height="20" rx="3" fill="' + ZC[z.k] + '"><title>' + z.name + ': ' + UI.num1(z.lo) + '–' + UI.num1(z.hi) + '</title></rect>'; });
      svg += '<text x="' + (lg(s.low) - 5) + '" y="' + (yy + 15) + '" text-anchor="end" class="vl">' + UI.num1(s.low) + '</text>' +
        '<text x="' + (lg(s.top) + 5) + '" y="' + (yy + 15) + '" class="vl b">' + UI.num1(s.top) + '</text>';
    });
    var ya = 10 + levels.length * 34;
    svg += '<text x="0" y="' + (ya + 15) + '" class="lb">6 · Amateurliga</text><text x="' + lg(5) + '" y="' + (ya + 15) + '" class="vl b">0 · kein Ansehen</text>';
    svg += '</svg>';
    var zone = function (z) { return '<span class="zchip z-' + z.k + '"><small>' + z.name + ' · Platz ' + (z.from === z.to ? z.from : z.from + '–' + z.to) + '</small><b>' + UI.num1(z.hi) + (z.hi !== z.lo ? ' – ' + UI.num1(z.lo) : '') + '</b></span>'; };
    var zoneTable = '<div class="zrows">' + levels.map(function (s) {
      return '<div class="zrow"><b class="zl">' + s.lv + ' · ' + esc(s.name) + '</b>' + s.zones.map(zone).join('') + '</div>';
    }).join('') + '<div class="zrow"><b class="zl">6 · Amateurliga</b><span class="zchip z-am"><small>alle Vereine, ohne Platz</small><b>' + (A.pool ? A.pool + ' je Saison' : '0 · kein Ansehen, nur über die Pokale') + '</b></span></div></div>';
    var c2 = card('1 · Der Ligaplatz',
      '<p>Je höher die Liga und je besser der Platz, desto mehr Punkte. Innerhalb einer Liga gibt es drei Bereiche: <b style="color:' + ZC.up + '">Aufstieg</b> (in der Bundesliga der Europapokal), <b style="color:' + ZC.mid + '">Mittelfeld</b> und <b style="color:' + ZC.down + '">Abstieg</b>. Der Letzte einer Liga bekommt immer noch mehr als der Meister eine Liga tiefer.</p>' +
      svg + zoneTable + '<p class="note">Der Deutsche Meister bekommt zusätzlich den Titel (+' + A.meister + '). Die Zahl der Auf- und Absteiger richtet sich im Rechner nach den tatsächlichen Wechseln; hier die übliche Aufteilung. In der echten Geschichte zählen auch die Verbands- und Landesligen (' + UI.num1(FR.placePoints(6, 16, 16, FR.realZone(6)[0], FR.realZone(6)[1])) + '–' + UI.num1(FR.placePoints(6, 1, 16, FR.realZone(6)[0], FR.realZone(6)[1])) + ').</p>');
    // DFB-Pokal: erreichte Runde, ab dem Viertelfinale der große Sprung
    var R = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
    var maxD = A.dfb.Finale;
    var dfbBars = R.map(function (r, i) { var v = A.dfb[r] || 0; return '<div class="vbar' + (i < 3 ? ' soft' : '') + '"><b>' + v + '</b><i style="height:' + Math.round(v / maxD * 150) + 'px;background:' + C.dfb + '"></i><span>' + r.replace('Viertelfinale', 'Viertelf.').replace('Achtelfinale', 'Achtelf.').replace('Halbfinale', 'Halbf.') + '</span></div>'; }).join('') +
      '<div class="vbar win"><b>+' + A.dfbTitle + '</b><i style="height:' + Math.round(A.dfbTitle / maxD * 150) + 'px;background:' + C.titel + '"></i><span>Pokalsieg</span></div>';
    var c3 = card('2 · DFB-Pokal',
      '<p>Es zählt die Runde, die ein Verein erreicht (nicht aufaddiert). Jede Runde bringt etwas, der große Sprung kommt ab dem <b>Viertelfinale</b>. Der Sieger bekommt zusätzlich den Titel.</p><div class="vbars tall">' + dfbBars + '</div>' +
      '<p class="note">Beispiel: Aus im Achtelfinale = ' + A.dfb.Achtelfinale + '. Pokalsieger = ' + A.dfb.Finale + ' + ' + A.dfbTitle + ' = ' + (A.dfb.Finale + A.dfbTitle) + ', dazu spielt er Europa League (+' + A.euro.el + ').</p>');
    // Landespokal: je Größe (Zahl der Runden bis zum Viertelfinale); Halbfinale, Finale, Sieg überall gleich
    var lpCups = FR.cupList(season).filter(function (c) { return c.key !== 'dfb'; });
    var groups = [128, 64, 32].map(function (P) {
      var names = FR.landNames(P), cup = { names: names };
      var states = lpCups.filter(function (c) { var q = 1; while (q * 2 <= c.teams.length) q *= 2; return q === P; }).map(function (c) { return c.key; });
      return { P: P, pts: function (r) { return names.indexOf(r) < 0 ? null : FR.landRoundPoints(cup, r); }, states: states };
    });
    var LR = ['1. Runde', '2. Runde', '3. Runde', 'Achtelfinale', 'Viertelfinale'], LS = ['#a87a00', '#e0a800', '#f1cf63'];
    var maxL = A.land.Finale, hL = function (v) { return Math.max(3, Math.round(v / maxL * 130)); };
    var lpCols = LR.map(function (r) {
      return '<div class="lcol"><div class="lbars">' + groups.map(function (g, gi) {
        var v = g.pts(r);
        return v == null ? '<i class="none"></i>' : '<i style="height:' + hL(v) + 'px;background:' + LS[gi] + '"><b>' + v + '</b></i>';
      }).join('') + '</div><span>' + r.replace('Viertelfinale', 'Viertelf.').replace('Achtelfinale', 'Achtelf.') + '</span></div>';
    }).join('') + [['Halbfinale', A.land.Halbfinale, C.land], ['Finale', A.land.Finale, C.land], ['Pokalsieg', A.landTitle, C.titel]].map(function (x, i) {
      return '<div class="lcol same"><div class="lbars"><i style="height:' + hL(x[1]) + 'px;background:' + x[2] + '"><b>' + (i === 2 ? '+' : '') + x[1] + '</b></i></div><span>' + x[0].replace('Halbfinale', 'Halbf.') + '</span></div>';
    }).join('');
    var lpLegend = groups.map(function (g, gi) {
      return '<span><i class="dot" style="background:' + LS[gi] + '"></i><b>' + (g.P === 128 ? '128 Teilnehmer' : g.P + '–' + (g.P * 2 - 1) + ' Teilnehmer') + '</b>' + (g.states.length ? ' <span class="muted">(' + esc(g.states.join(', ')) + ')</span>' : '') + '</span>';
    }).join('');
    var c3b = card('3 · Landespokal',
      '<p>Halbfinale, Finale und Titel bringen in jedem Land gleich viel. Darunter gibt es ' + A.land.perRound + ' Punkte je überstandener Runde ab der 1. Runde (die Vorrunde zählt nicht). Wer in einem großen Landespokal mehr Runden spielen muss, bekommt bis zum Viertelfinale also mehr.</p>' +
      '<div class="lchart">' + lpCols + '</div><div class="stacklegend lp-legend">' + lpLegend + '</div>' +
      '<p class="note">Der Landespokalsieger spielt in der nächsten Saison im DFB-Pokal (1. Runde: +' + A.dfb['1. Runde'] + ').</p>');
    // Europapokal und Titel als Balken
    var extras = [['Deutscher Meister', A.meister, C.titel, 'Titel'], ['Champions League', A.euro.cl, C.euro, 'Teilnahme'], ['Europa League', A.euro.el, C.euro, 'Teilnahme'], ['Conference League', A.euro.ecl, C.euro, 'Teilnahme'],
      ['DFB-Pokalsieg', A.dfbTitle, C.titel, 'Titel, zusätzlich zum Finale'], ['Landespokalsieg', A.landTitle, C.titel, 'Titel, zusätzlich zum Finale']];
    var maxE = Math.max.apply(null, extras.map(function (x) { return x[1]; }));
    var hbars = '<div class="hbars">' + extras.map(function (x) {
      return '<div class="hbar"><span class="hb-l">' + x[0] + '<small>' + x[3] + '</small></span><span class="hb-t"><i style="width:' + (x[1] / maxE * 100).toFixed(1) + '%;background:' + x[2] + '"></i></span><b>+' + x[1] + '</b></div>';
    }).join('') + '</div>';
    var c3c = card('4 · Europapokal und Titel', hbars +
      '<p class="note">Europapokal im Rechner: Platz 1–4 Champions League, 5–6 Europa League, 7 Conference League; der DFB-Pokalsieger spielt Europa League. Steht er schon unter den ersten 6, spielt der 7. Europa League und der 8. Conference League. Es zählt die Teilnahme, Spiele im Europapokal gibt es im Rechner nicht.</p>');
    // Alles auf einen Blick: jede Quelle auf einer gemeinsamen Achse (logarithmisch)
    var OV = [
      ['liga', 'Bundesliga', [[levels[0].low, levels[0].top]]], ['liga', '2. Bundesliga', [[levels[1].low, levels[1].top]]], ['liga', '3. Bundesliga', [[levels[2].low, levels[2].top]]],
      ['liga', '4. Liga', [[levels[3].low, levels[3].top]]], ['liga', 'Regionalliga', [[levels[4].low, levels[4].top]]], ['liga', 'Amateurliga', [[0, 0]]],
      ['euro', 'Europapokal', [[A.euro.ecl, 0, 'ECL'], [A.euro.el, 0, 'EL'], [A.euro.cl, 0, 'CL']]],
      ['dfb', 'DFB-Pokal', R.map(function (r) { return [A.dfb[r], 0, r.replace('Viertelfinale', 'VF').replace('Achtelfinale', 'AF').replace('Halbfinale', 'HF').replace('1. Runde', '1. R').replace('2. Runde', '2. R').replace('Finale', 'F')]; })],
      ['land', 'Landespokal', [[2, 0, '2. R'], [4, 0, '3. R'], [6, 0, 'AF'], [8, 0, 'VF'], [A.land.Halbfinale, 0, 'HF'], [A.land.Finale, 0, 'F']]],
      ['titel', 'Titel', [[A.landTitle, 0, 'Landespokal'], [A.dfbTitle, 0, 'DFB-Pokal'], [A.meister, 0, 'Meister']]]
    ];
    var OW = 1600, ox = 170, ol = function (v) { return ox + (OW - ox - 40) * Math.log(v / 1.5) / Math.log(500 / 1.5); }, RH = 40;
    var ov = '<svg class="ex-svg" viewBox="0 0 ' + OW + ' ' + (OV.length * RH + 34) + '" role="img" aria-label="Alle Quellen für Ansehen">';
    [2, 5, 10, 20, 50, 100, 200, 400].forEach(function (t) { ov += '<line x1="' + ol(t) + '" x2="' + ol(t) + '" y1="4" y2="' + (OV.length * RH + 8) + '" stroke="#e3e8ee"/><text x="' + ol(t) + '" y="' + (OV.length * RH + 26) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
    OV.forEach(function (row, i) {
      var yy = 8 + i * RH, col = C[row[0]];
      ov += '<text x="0" y="' + (yy + 20) + '" class="lb">' + esc(row[1]) + '</text>';
      if (row[0] === 'liga' && !row[2][0][1]) { ov += '<text x="' + ol(2) + '" y="' + (yy + 20) + '" class="vl b">0 · kein Ansehen</text>'; return; }
      if (row[0] === 'liga') {
        var lo = row[2][0][0], hi = row[2][0][1];
        ov += '<rect x="' + ol(lo) + '" y="' + (yy + 8) + '" width="' + Math.max(6, ol(hi) - ol(lo)) + '" height="16" rx="3" fill="' + col + '" opacity="' + (row[1] === 'Amateurliga' ? 0.5 : 0.9) + '"/>' +
          (hi !== lo ? '<text x="' + (ol(lo) - 6) + '" y="' + (yy + 20) + '" text-anchor="end" class="vl">' + UI.num1(lo) + '</text>' : '') + '<text x="' + (Math.max(ol(hi), ol(lo) + 6) + 6) + '" y="' + (yy + 20) + '" class="vl b">' + UI.num1(hi) + '</text>';
      } else {
        var vs = row[2].map(function (p) { return p[0]; });
        ov += '<line x1="' + ol(Math.min.apply(null, vs)) + '" x2="' + ol(Math.max.apply(null, vs)) + '" y1="' + (yy + 16) + '" y2="' + (yy + 16) + '" stroke="' + col + '" stroke-width="2" opacity=".45"/>';
        row[2].forEach(function (p) {
          ov += '<circle cx="' + ol(p[0]) + '" cy="' + (yy + 16) + '" r="6" fill="' + col + '"><title>' + esc(row[1] + ' ' + p[2] + ': ' + p[0]) + '</title></circle>' +
            '<text x="' + ol(p[0]) + '" y="' + (yy + 6) + '" text-anchor="middle" class="vl b">' + p[0] + '</text><text x="' + ol(p[0]) + '" y="' + (yy + 36) + '" text-anchor="middle" class="ax">' + esc(p[2]) + '</text>';
        });
      }
    });
    ov += '</svg>';
    var c0 = card('Alles auf einen Blick',
      '<p>Was es je Saison gibt, nebeneinander auf einer Achse (die Achse wächst nach rechts immer schneller: 2, 5, 10, 20, 50 …, damit auch kleine Werte sichtbar bleiben). Liga: vom Letzten bis zum Meister. Pokale: die erreichte Runde. Landespokal bis zum Viertelfinale am Beispiel Bayern (je Runde 2).</p>' + ov +
      '<div class="stacklegend">' + FR.ANSEHEN_PARTS.map(function (k) { return '<span><i class="dot" style="background:' + C[k[0]] + '"></i>' + k[1] + '</span>'; }).join('') + '</div>', true);
    // Bild 4: Gewicht nach Alter
    var Wd = 820, H = 150, yb = 120, xs = function (a) { return 30 + (a - 1) * (Wd - 40) / 49; }, ys = function (w) { return yb - w * 50; };
    var g = '<svg class="ex-svg" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Gewicht nach Alter einer Saison">';
    [0, 1, 2].forEach(function (w) { g += '<line x1="30" x2="' + (Wd - 10) + '" y1="' + ys(w) + '" y2="' + ys(w) + '" stroke="#e3e8ee"/><text x="24" y="' + (ys(w) + 4) + '" text-anchor="end" class="ax">×' + w + '</text>'; });
    for (var a = 1; a <= 50; a++) g += '<rect x="' + (xs(a) - 4) + '" y="' + ys(FR.weightFor(a, true)) + '" width="8" height="' + (yb - ys(FR.weightFor(a, true))) + '" fill="' + C.liga + '" opacity=".75"/>';
    var pts = []; for (a = 1; a <= 50; a++) pts.push(xs(a).toFixed(1) + ',' + ys(FR.titleWeight(a)).toFixed(1));
    g += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + C.titel + '" stroke-width="2.5"/>';
    [1, 5, 10, 20, 35, 50].forEach(function (t) { g += '<text x="' + xs(t) + '" y="' + (yb + 16) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
    g += '<text x="' + (Wd - 10) + '" y="' + (yb + 30) + '" text-anchor="end" class="ax">Jahre her</text></svg>';
    var c4 = card('5 · Frische Saisons zählen mehr',
      '<p>Die letzten 5 Saisons zählen doppelt, die nächsten 5 anderthalbfach, bis 20 Jahre einfach. Danach wird es jedes Jahr etwas weniger. Nach 35 Jahren bleibt nur noch ein Viertel, und das nur für Saisons bis zur 3. Liga und DFB-Pokal-Endspiele aus dem Rechner. ' +
      '<span style="color:' + C.titel + ';font-weight:700">Titel</span> verblassen langsamer.</p>' + g +
      '<div class="stacklegend"><span><i class="dot" style="background:' + C.liga + '"></i>Saisons</span><span><i class="dot" style="background:' + C.titel + '"></i>Titel</span></div>');
    // Bild 5: Beispielrechnung mit den neuesten Zeilen des Beispielvereins
    var lines = FR.ansehenLines(ex, y).slice(0, 8);
    var calc = '<table class="t ex-calc"><thead><tr><th class="l">Saison</th><th class="l">Wofür</th><th>Punkte</th><th>Gewicht</th><th>Wert</th></tr></thead><tbody>' + lines.map(function (l) {
      return '<tr><td class="l">' + esc(l.sn || FR.seasonName(l.year)) + '</td><td class="l"><i class="dot" style="background:' + C[l.kind] + '"></i>' + esc(l.label) + '</td><td>' + UI.num1(l.pts) + '</td><td>×' + UI.num1(l.w) + '</td><td><b>' + UI.num1(l.val) + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    var c5 = card('6 · Beispielrechnung: ' + FR.nameOf(ex),
      '<p>Punkte mal Gewicht ergibt den Wert jeder Zeile. Hier die neuesten; zusammen mit allen älteren ergibt das <b>' + FR.fmt(total) + '</b>.</p>' + calc +
      '<p class="note">Alle Zeilen stehen auf der Vereinsseite unter „Ansehen“.</p>');
    var c6 = card('Gut zu wissen',
      '<ul class="ex-list"><li>Das Ansehen ändert sich erst, wenn eine neue Saison startet.</li><li>Die Amateurligen bringen kein Ansehen. Amateure sammeln es im Rechner nur über DFB-Pokal und Landespokal.</li>' +
      '<li>Es bestimmt die Topspiele bei den Anstoßzeiten, die Töpfe im DFB-Pokal und wer in den Landespokalen mitspielt.</li>' +
      '<li>Aus der echten Geschichte zählen die Ligen seit 2000/01 und die Titel: alle Deutschen Meister seit 1903, die DDR-Meister, die DFB- und FDGB-Pokalsieger und die Landespokalsieger. Punkte für Europapokal, DFB-Pokal-Runden und Landespokal-Runden gibt es erst aus Saisons im Rechner.</li>' +
      '<li>Jede Saison im Rechner kommt dazu, sobald die nächste beginnt.</li></ul>', true);
    return '<div class="grid cols-2 ex-grid">' + c1 + c0 + c2 + c3 + c3b + c3c + c4 + c5 + c6 + '</div>';
  }
  function card(title, body, wide) {
    return '<div class="card ex-card' + (wide ? ' wide' : '') + '"><div class="card-head"><h2>' + esc(title) + '</h2></div><div class="card-body">' + body + '</div></div>';
  }
  UI.num1 = function (v) { return (Math.round(v * 10) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }); };
  UI.actions.repFilter = function (el) { UI.opts.repFilter = el.value; UI.render(); };
  UI.filters.rep = function (el) {
    var q = el.value.trim().toLowerCase();
    Array.prototype.forEach.call(document.querySelectorAll('#repTable tbody tr'), function (tr) { tr.hidden = q && tr.getAttribute('data-name').indexOf(q) < 0; });
  };

  // ---------- Saisonabschluss ----------
  UI.pages.abschluss = function () {
    var season = FR.current(FR.state);
    var p = FR.progress(season);
    var head = '<div class="page-head"><h1>Saisonabschluss ' + season.name + '</h1></div>';
    if (!p.done) {
      var open = [];
      if (p.leagues < p.leaguesTotal) open.push((p.leaguesTotal - p.leagues) + ' Ligaspiele');
      if (p.leagues === p.leaguesTotal && !p.relegation) open.push('die Relegation');
      if (!p.cups.done) open.push('Pokalspiele (' + p.cups.open.length + ' Pokale ohne Sieger)');
      return head + '<div class="card"><div class="empty">Der Saisonabschluss öffnet sich, wenn alle Spiele gespielt sind. Offen: ' + esc(open.join(', ')) + '.</div></div>';
    }
    var plan = FR.transitionPlan(season);
    // Pyramide: je Liga eine Kachel mit Meister, Aufsteigern und Absteigern; Linien zeigen, wie die Ligen verbunden sind
    var short = function (lid) { return lid === 'AM' ? 'Amateurligen' : FR.L[lid].short; };
    var person = function (m, tag) {
      return '<div class="pt-row"><span class="pt-pl">' + (m.from !== 'AM' && m.pl ? m.pl + '.' : '') + '</span>' + UI.club(m.id, { short: true }) + (m.from !== 'AM' && m.pl === 1 ? '<span class="pt-cupmini" title="Meister">🏆</span>' : '') +
        (m.via === 'Relegation' ? '<span class="pt-tag rel">Rel.</span>' : '') + (tag ? '<span class="pt-tag">' + esc(tag) + '</span>' : '') + '</div>';
    };
    var col = function (cls, label, list, tagOf) {
      if (!list.length) return '';
      return '<div class="pt-col ' + cls + '"><div class="pt-label">' + label + '</div>' + list.map(function (m) { return person(m, tagOf ? tagOf(m) : ''); }).join('') + '</div>';
    };
    var mixed = function (list) { var u = {}; list.forEach(function (m) { u[m.to] = 1; }); return Object.keys(u).length > 1; };
    var tile = function (lid) {
      var l = FR.L[lid];
      var out = plan.moves.filter(function (m) { return m.from === lid && m.to !== lid; }).sort(function (x, y) { return x.pl - y.pl; });
      var ups = out.filter(function (m) { return m.type === 'up'; }), downs = out.filter(function (m) { return m.type === 'down'; });
      var toTag = function (list) { return mixed(list) ? function (m) { return short(m.to); } : null; };
      return '<div class="pt"><div class="pt-head"><span class="pt-lv">' + l.level + '</span><b>' + esc(l.name) + '</b></div>' +
        '<div class="pt-body">' + col('up', '▲ Aufsteiger', ups, toTag(ups)) + col('down', '▼ Absteiger', downs, toTag(downs)) + '</div></div>';
    };
    var amTile = function () {
      var order = ['RGN', 'RGNO', 'RGW', 'RGS'];
      var ups = plan.moves.filter(function (m) { return m.from === 'AM'; }).sort(function (x, y) { return order.indexOf(x.to) - order.indexOf(y.to); });
      var open = 0;
      Object.keys(plan.need).forEach(function (rg) { open += Math.max(0, plan.need[rg] - ((season.picks || {})[rg] || []).length); });
      return '<div class="pt am"><div class="pt-head"><span class="pt-lv">' + FR.AMATEUR_LEVEL + '</span><b>Amateurligen</b></div>' +
        '<div class="pt-body">' + col('up', '▲ Aufsteiger in die Regionalligen', ups, function (m) { return short(m.to); }) + '</div>' +
        (open ? '<div class="pt-open">Noch ' + open + ' Aufsteiger offen · <a href="#picks" data-act="toPicks">jetzt wählen</a> oder <a href="#picks" data-act="fillPicks">nach Ansehen auffüllen</a></div>' : '') + '</div>';
    };
    // Verbindungslinien: x-Positionen in Prozent oben und unten
    var link = function (top, bottom) {
      var mid = 50, d = '';
      top.forEach(function (x) { d += 'M' + x + ' 0V' + mid; });
      bottom.forEach(function (x) { d += 'M' + x + ' ' + mid + 'V100'; });
      var xs = top.concat(bottom), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
      if (hi > lo) d += 'M' + lo + ' ' + mid + 'H' + hi;
      return '<svg class="pt-link" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '" vector-effect="non-scaling-stroke"/></svg>';
    };
    var row = function (n, cells) { return '<div class="pt-rowline n' + n + '">' + cells.map(function (c) { return '<div class="pt-cell">' + c + '</div>'; }).join('') + '</div>'; };
    var cards = '<div class="pyramid">' +
      row(1, [tile('BL')]) + link([50], [50]) +
      row(1, [tile('BL2')]) + link([50], [50]) +
      row(1, [tile('BL3')]) + link([50], [25, 75]) +
      row(2, [tile('L4NO'), tile('L4SW')]) + link([25, 75], [12.5, 37.5, 62.5, 87.5]).replace('H87.5', 'H37.5M62.5 50H87.5') +
      row(4, [tile('RGN'), tile('RGNO'), tile('RGW'), tile('RGS')]) + link([12.5, 37.5, 62.5, 87.5], [50]) +
      row(1, [amTile()]) + '</div>';
    var cups = FR.cupList(season).map(function (c) { return '<div class="inline" style="padding:3px 0"><span class="muted" style="width:230px">' + esc(c.name) + '</span>' + UI.club(FR.cupChampion(c)) + '<span class="muted">gegen ' + esc(FR.shortName(FR.cupFinalist(c))) + ', ' + esc(FR.cupScoreFor(c.rounds[c.rounds.length - 1].ties[0], FR.cupChampion(c))) + '</span></div>'; }).join('');
    // Ansehen-Vorschau
    var before = FR.ansehenAt(season.year), after = FR.ansehenPreview(season);
    var diffs = FR.TEAM_LIST.map(function (t) { return { id: t.id, b: before[t.id] || 0, a: after[t.id] || 0 }; }).map(function (x) { x.d = x.a - x.b; return x; });
    var up = diffs.slice().sort(function (x, y) { return y.d - x.d; }).slice(0, 30), down = diffs.slice().sort(function (x, y) { return x.d - y.d; }).slice(0, 30);
    var repTable = function (title, list) {
      return '<div class="card"><div class="card-head"><h3>' + title + '</h3></div><div class="card-body flush"><table class="t"><thead><tr><th>#</th><th class="l">Verein</th><th>Vorher</th><th>Nachher</th><th>Änderung</th></tr></thead><tbody>' + list.map(function (x, i) {
        return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(x.id) + '</td><td>' + FR.fmt(x.b) + '</td><td>' + FR.fmt(x.a) + '</td><td class="' + (x.d >= 0 ? 'trend-up' : 'trend-down') + '">' + FR.signed(Math.round(x.d)) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    };
    // Amateur-Aufsteiger
    season.picks = season.picks || {};
    var q = (UI.opts.pickQuery || '').toLowerCase();
    var rep = FR.ansehenAt(season.year);
    var picks = Object.keys(plan.need).map(function (rg) {
      var need = plan.need[rg];
      var chosen = (season.picks[rg] || []).slice();
      var cand = FR.amateurCandidates(season, rg);
      var full = chosen.length >= need;
      var states = FR.L[rg].states.map(function (st) {
        var ids = cand.filter(function (id) { return FR.team(id).bl === st && (!q || FR.nameOf(id).toLowerCase().indexOf(q) >= 0); })
          .sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
        if (!ids.length) return '';
        var nChosen = ids.filter(function (id) { return chosen.indexOf(id) >= 0; }).length;
        var isOpen = q || UI.opts['open:' + rg + ':' + st];
        var sum = '<summary data-act="openState" data-state="' + esc(rg + ':' + st) + '">' + esc(st) + ' <small>' + ids.length + ' Vereine' + (nChosen ? ' · ' + nChosen + ' gewählt' : '') + '</small></summary>';
        if (!isOpen) return '<details class="state">' + sum + '</details>';
        return '<details class="state" open>' + sum + '<div class="pick-grid">' + ids.map(function (id) {
          var on = chosen.indexOf(id) >= 0;
          return '<button class="pick' + (on ? ' on' : '') + '" data-act="pick" data-rg="' + rg + '" data-id="' + id + '"' + (!on && full ? ' disabled' : '') + '>' + UI.crest(id) + '<span class="club-name">' + esc(FR.nameOf(id)) + '</span><small>' + FR.fmt(rep[id]) + '</small></button>';
        }).join('') + '</div></details>';
      }).join('');
      var chips = chosen.map(function (id) { return '<span class="chip">' + UI.crest(id) + esc(FR.nameOf(id)) + '<button data-act="pick" data-rg="' + rg + '" data-id="' + id + '" aria-label="abwählen">×</button></span>'; }).join('');
      return '<div class="card" style="margin-bottom:12px' + (chosen.length !== need ? ';box-shadow:0 0 0 2px var(--accent) inset' : '') + '"><div class="card-head"><h3>' + esc(FR.L[rg].name) + '</h3><span class="' + (chosen.length === need ? 'trend-up' : 'muted') + '">Gewählt ' + chosen.length + ' von ' + need + '</span>' + (full ? '<span class="note">Zum Tauschen erst einen abwählen.</span>' : '') + '<span class="grow"></span>' +
        (FR.state.settings.tools ? '<button class="btn small" data-act="autoPick">Automatisch (Test)</button>' : '') + '</div>' + (chips ? '<div class="chips">' + chips + '</div>' : '') + states + '</div>';
    }).join('');
    var ready = plan.complete;
    return head + '<div class="banner"><div class="grow"><strong>Alle Spiele sind gespielt.</strong><br>Wähle unten die Aufsteiger aus den Amateurligen und starte dann die neue Saison. Erst dann werden Auf- und Abstieg und das Ansehen übernommen.</div>' +
      '<button class="btn pri" data-act="startNext"' + (ready ? '' : ' disabled') + '>Neue Saison ' + FR.seasonName(season.year + 1) + ' starten</button></div>' +
      '<h2 style="margin:6px 0 10px">Meister, Auf- und Absteiger</h2>' + cards +
      '<h2 style="margin:18px 0 10px">Pokalsieger</h2><div class="card"><div class="card-body">' + cups + '</div></div>' +
      '<h2 style="margin:18px 0 10px">Ansehen</h2><p class="note">So ändert sich das Ansehen, wenn die neue Saison startet.</p><div class="grid cols-2">' + repTable('Top 30 Gewinner', up) + repTable('Top 30 Verlierer', down) + '</div>' +
      '<h2 id="picks" style="margin:18px 0 10px">Aufsteiger aus den Amateurligen</h2><p class="note">Die Amateurligen (je Bundesland eine) sind das Sammelbecken unter den Regionalligen. Wähle je Regionalliga so viele Vereine aus ihren Bundesländern, wie Plätze frei sind.</p>' +
      '<div class="inline" style="margin-bottom:12px"><input class="field" placeholder="Verein suchen" data-filter="picks" value="' + esc(UI.opts.pickQuery || '') + '" style="width:280px">' +
      (FR.openPicks(season) ? '<button class="btn" data-act="fillPicks">Freie Plätze nach Ansehen auffüllen</button><span class="note">Nimmt je Regionalliga die Vereine mit dem meisten Ansehen, deine Auswahl bleibt.</span>' : '') + '</div>' + picks;
  };
  UI.actions.toPicks = function () { var el = document.getElementById('picks'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  UI.actions.pick = function (b) {
    var season = FR.current(FR.state);
    var rg = b.getAttribute('data-rg'), id = b.getAttribute('data-id');
    var plan = FR.transitionPlan(season);
    var list = (season.picks[rg] || []).slice();
    var i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else if (list.length < plan.need[rg]) list.push(id); else return;
    season.picks[rg] = list;
    var y = window.scrollY;
    FR.invalidate(); FR.save(); UI.render(); window.scrollTo(0, y);
  };
  UI.actions.openState = function (b) {
    var k = 'open:' + b.getAttribute('data-state');
    UI.opts[k] = !UI.opts[k];
    var y = window.scrollY;
    UI.render(); window.scrollTo(0, y);
  };
  UI.actions.autoPick = function () { FR.autoPicks(FR.current(FR.state)); UI.render(); };
  UI.actions.fillPicks = function () {
    var n = FR.fillPicks(FR.current(FR.state));
    var y = window.scrollY; UI.render(); window.scrollTo(0, y);
    UI.toast(n === 1 ? '1 Aufsteiger ergänzt' : n + ' Aufsteiger ergänzt');
  };
  var pickTimer = null;
  UI.filters.picks = function (el) {
    clearTimeout(pickTimer);
    pickTimer = setTimeout(function () {
      UI.opts.pickQuery = el.value;
      var y = window.scrollY;
      UI.render(); window.scrollTo(0, y);
      var inp = document.querySelector('[data-filter="picks"]');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }, 250);
  };
  UI.actions.startNext = function () {
    var season = FR.current(FR.state);
    UI.confirm('Neue Saison starten?', 'Die Saison ' + season.name + ' wird abgeschlossen. Auf- und Abstieg, Pokalteilnehmer und Ansehen werden übernommen. Solange in der neuen Saison nichts eingetragen ist, kannst du das auf der Startseite oder unter Einstellungen im Hauptmenü zurücknehmen.', 'Saison ' + FR.seasonName(season.year + 1) + ' starten', function () {
      UI.startNextSeason();
    });
  };
  // Neue Saison starten (ohne Rückfrage), vorher im Browser sichern
  UI.startNextSeason = function () {
    var season = FR.current(FR.state);
    FR.backup('Vor dem Start der Saison ' + FR.seasonName(season.year + 1));
    UI.backupList = null;
    var ns;
    try { ns = FR.nextSeason(FR.state); } catch (e) { console.error(e); ns = null; }
    if (!ns) { UI.toast('Das ging nicht. Sind alle Aufsteiger gewählt?'); return; }
    UI.viewIdx = null; UI.opts = {};
    FR.saveNow();
    UI.go('#/start');
    UI.toast('Willkommen in der Saison ' + ns.name);
  };

  // ---------- Datei, Sicherungen, Saisonwechsel zurücknehmen (Knöpfe dazu im Hauptmenü) ----------
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  // Spielstand ersetzen (Datei, Sicherung): auffrischen und alles neu berechnen
  UI.replaceState = function (st, msg) {
    FR.state = st; FR.invalidate(); FR.migrate(st); FR.invalidateAll(); FR.saveNow();
    UI.viewIdx = null; UI.opts = {}; UI.backupList = null;
    UI.go('#/start'); UI.toast(msg);
  };
  UI.actions.downloadBackup = function (b) {
    var key = b.getAttribute('data-key');
    var m = (UI.backupList || []).filter(function (x) { return x.key === key; })[0] || { season: '', at: '' };
    FR.backupBlob(key).then(function (blob) {
      var gz = blob.type !== 'application/json';
      download(blob, 'fussballrechner-sicherung-' + m.season.replace('/', '-') + '-' + m.at.slice(0, 10) + (gz ? '.json.gz' : '.json'));
    }).catch(function (e) { UI.toast(e.message || 'Herunterladen ging nicht'); });
  };
  UI.actions.undoSeason = function () {
    var st = FR.state, cur = FR.current(st), prev = st.seasons[st.seasons.length - 2];
    UI.confirm('Saisonwechsel zurücknehmen?', 'Die Saison ' + cur.name + ' wird gelöscht, eingetragen ist darin noch nichts. Du bist wieder im Saisonabschluss der Saison ' + prev.name + '.', 'Zurück zur Saison ' + prev.name, function () {
      if (!FR.undoSeason(st)) { UI.toast('Das geht nicht mehr, in der neuen Saison ist schon etwas eingetragen'); return; }
      UI.viewIdx = null; UI.opts = {};
      FR.saveNow();
      UI.go('#/abschluss');
      UI.toast('Zurück in der Saison ' + prev.name);
    });
  };
  UI.actions.tools = function (el) { FR.state.settings.tools = el.checked; FR.save(); UI.render(); };
  UI.actions['export'] = function () {
    FR.exportBlob().then(function (blob) {
      var gz = blob.type !== 'application/json';
      download(blob, 'fussballrechner-' + FR.current(FR.state).name.replace('/', '-') + (gz ? '.json.gz' : '.json'));
    });
  };
  UI.actions['import'] = function () {
    var inp = document.getElementById('importFile');
    inp.onchange = function () {
      var f = inp.files[0];
      if (!f) return;
      FR.importFile(f).then(function (st) {
        UI.confirm('Spielstand ersetzen?', 'Der geladene Stand hat ' + st.seasons.length + ' Saisons. Dein aktueller Stand wird ersetzt, vorher aber im Browser gesichert.', 'Ersetzen', function () {
          FR.backup('Vor dem Laden einer Datei').then(function () { UI.replaceState(st, 'Spielstand geladen'); });
        });
      }).catch(function (e) { UI.toast(e.message || 'Datei nicht lesbar'); });
    };
    inp.click();
  };

})(globalThis.FR = globalThis.FR || {});
