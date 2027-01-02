/* Fußballrechner – Seiten: Vereine, Vereinsseite, Archiv, Ansehen, Saisonabschluss; Aktionen für Datei und Sicherungen. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;

  // ---------- Vereinsliste ----------
  function clubCard(t, season, rep) {
    var lid = FR.leagueOf(season, t.id), gone = FR.isGone(t.id);
    return '<a class="lc" href="#/verein/' + t.id + '"><div class="row">' + UI.crest(t.id, 'lg') + '<div style="min-width:0"><b class="club-name" style="display:block">' + esc(t.name) + '</b><span class="muted">' + esc(gone ? 'Aufgelöst · ' + t.bl : lid ? FR.L[lid].name + ' · ' + t.bl : FR.amName(t.id)) + '</span></div><span class="num">' + (gone ? '–' : FR.fmt(rep[t.id])) + '</span></div></a>';
  }
  UI.pages.vereine = function () {
    var season = FR.current(FR.state);
    var rep = FR.ansehenAt(season.year);
    var f = UI.leagueIn(season, UI.opts.clubFilter || 'BL');
    var st = UI.opts.clubState || '';
    var ids = FR.TEAM_LIST.map(function (t) { return t.id; });
    if (f === 'GONE') ids = FR.goneTeams().map(function (t) { return t.id; }); else if (f === 'AM') ids = FR.poolOf(season); else if (f !== 'all') ids = season.leagues[f].teams.slice();
    if (st) ids = ids.filter(function (id) { return FR.team(id).bl === st; });
    ids.sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
    var opts = [['all', 'Alle Vereine']].concat(FR.leaguesOf(season).map(function (l) { return [l.id, l.name]; })).concat([['AM', 'Amateurligen']]).concat(FR.goneTeams().length ? [['GONE', 'Aufgelöst']] : []);
    var cards = ids.slice(0, 400).map(function (id) { return clubCard(FR.team(id), season, rep); }).join('');
    return '<div class="page-head"><h1>Vereine</h1><span class="sub">' + ids.length + (ids.length === 1 ? ' Verein' : ' Vereine') + '</span><span class="grow"></span>' +
      '<input class="field" placeholder="Verein suchen" data-filter="clubs" style="width:240px">' +
      '<select class="field" data-act-change="clubFilter">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === f ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<select class="field" data-act-change="clubState"><option value="">Alle Bundesländer</option>' + FR.STATES.map(function (s) { return '<option' + (s === st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select></div>' +
      '<div class="league-cards" id="clubCards">' + cards + '</div>' + (ids.length > 400 ? '<p class="note">Die ersten 400 nach Ansehen. Die Suche findet alle.</p>' : '');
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
    var hits = FR.TEAM_LIST.concat(FR.goneTeams()).filter(function (t) { return t.name.toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (rep[b.id] || 0) - (rep[a.id] || 0); }).slice(0, 80);
    box.innerHTML = hits.map(function (t) {
      return clubCard(t, season, rep);
    }).join('') || '<div class="empty">Kein Verein gefunden.</div>';
  };

  // ---------- Vereinsseite ----------
  var CLUB_TABS = [['uebersicht', 'Übersicht'], ['spiele', 'Spiele'], ['bilanz', 'Bilanz'], ['rekorde', 'Rekorde & Serien'], ['erfolge', 'Erfolge'], ['ansehen', 'Ansehen']];
  UI.CLUB_TAB_KEYS = CLUB_TABS.map(function (x) { return x[0]; });
  // ---------- Pfeile auf der Vereinsseite: der Reihe nach durch die Liste, aus der man kommt ----------
  // UI.clubList: Vereine in der Reihenfolge der angeklickten Tabelle (auch umsortiert) oder Vereinsliste. Ohne Liste, etwa nach
  // Klick in einem Spiel: Tabelle der eigenen Liga, bei Amateuren die Amateure des Bundeslands nach Ansehen
  UI.clubList = null;
  function clubOrder(id) {
    if (UI.clubList && UI.clubList.indexOf(id) >= 0) return UI.clubList;
    var s = FR.current(FR.state), lid = FR.leagueOf(s, id);
    if (lid) return FR.table(s, lid).map(function (r) { return r.id; });
    var rep = FR.ansehenAt(s.year), bl = FR.team(id).bl;
    return FR.poolOf(s).filter(function (x) { return FR.team(x).bl === bl; }).sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0) || FR.nameOf(a).localeCompare(FR.nameOf(b), 'de'); });
  }
  function clubNav(id) {
    var l = clubOrder(id), i = l.indexOf(id);
    if (i < 0 || l.length < 2) return '';
    var b = function (to, sign, word) {
      return '<button class="cn-btn" data-act="clubStep" data-d="' + (sign === '‹' ? -1 : 1) + '"' + (to ? ' title="' + word + 'er Verein: ' + esc(FR.nameOf(to)) + ' (Pfeiltaste)"' : ' disabled') + ' aria-label="' + word + 'er Verein">' +
        (sign === '‹' ? '<i>‹</i>' : '') + (to ? UI.crest(to) : '') + (sign === '›' ? '<i>›</i>' : '') + '</button>';
    };
    return '<div class="club-nav">' + b(l[i - 1], '‹', 'Vorherig') + '<span>' + (i + 1) + ' / ' + l.length + '</span>' + b(l[i + 1], '›', 'Nächst') + '</div>';
  }
  // Reiter, Saison (Spiele) und Gegner (Bilanz) bleiben; der Verlauf oben links merkt sich nur den letzten Verein, zurück geht es zur Tabelle
  function clubStep(d) {
    var r = UI.route(), id = r[1], l = clubOrder(id), to = l[l.indexOf(id) + d];
    if (r[0] !== 'verein' || l.indexOf(id) < 0 || !to) return false;
    if (!UI.clubList || UI.clubList.indexOf(id) < 0) UI.clubList = l;
    var rest = r.slice(2);
    if (rest[0] === 'bilanz' && rest[1] === to) rest.length = 1;
    var hash = '#/verein/' + [to].concat(rest).join('/'), y = window.scrollY, n = UI.nav;
    history.replaceState(null, '', hash);
    if (n.list[n.pos]) n.list[n.pos] = { key: UI.pageKey(UI.route()), hash: hash, view: UI.viewIdx };
    UI.render(); window.scrollTo(0, y);
    return true;
  }
  UI.actions.clubStep = function (b) {
    var d = +b.getAttribute('data-d');
    if (!clubStep(d)) return;
    var again = document.querySelector('.cn-btn[data-d="' + d + '"]'); if (again && !again.disabled) again.focus({ preventScroll: true });
  };
  if (globalThis.document) {
    var clubOf = function (a) { var m = /^#\/verein\/([^\/]+)/.exec((a && a.getAttribute('href')) || ''); return m ? decodeURIComponent(m[1]) : ''; };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/verein/"]'), r = UI.route();
      if (!a || (r[0] === 'verein' && r[1] === clubOf(a))) return; // Reiter und Saison desselben Vereins
      var box = a.closest('.pairing, .game') ? null : a.closest('#clubCards, table, .lc'), ids = [];
      if (box) Array.prototype.forEach.call(box.id === 'clubCards' ? box.children : box.querySelectorAll(box.tagName === 'TABLE' ? 'tbody tr' : '.row, a'), function (x) {
        var id = clubOf(x.tagName === 'A' ? x : x.querySelector('a[href^="#/verein/"]'));
        if (id && FR.TEAMS[id] && ids.indexOf(id) < 0) ids.push(id);
      });
      UI.clubList = ids.length > 1 && ids.indexOf(clubOf(a)) >= 0 ? ids : null;
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || UI.route()[0] !== 'verein') return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || document.querySelector('.dialog-back')) return;
      if (clubStep(e.key === 'ArrowLeft' ? -1 : 1)) e.preventDefault();
    });
  }

  // Hinweis bei aufgelösten Vereinen und ihrem Nachfolger
  function mergeNote(id) {
    var cur = FR.current(FR.state), next = FR.seasonName(cur.year + 1), first = FR.state.seasons[0].year, t = [];
    var link = function (x) { return '<a class="cl" href="#/verein/' + x + '">' + esc(FR.nameOf(x)) + '</a>'; };
    Object.keys(FR.MERGED).forEach(function (old) {
      var g = FR.goneYear(old), heir = FR.MERGED[old];
      if (old === id) t.push('<span class="comp-tag now">Aufgelöst</span> ' + (g ? 'Spielt ' + (g > first ? 'seit ' + FR.seasonName(g) + ' ' : '') + 'in keiner Liga und keinem Pokal mehr. Nachfolger ist ' + link(heir) + ', dort zählt die Historie mit.' :
        'Spielt nur noch diese Saison zu Ende und ab ' + next + ' in keiner Liga und keinem Pokal mehr. Nachfolger ist ' + link(heir) + ', dort zählt die echte Historie schon mit.'));
      if (heir === id) t.push(g ? 'Mit der Historie von ' + link(old) + ' (aufgelöst' + (g > first ? ' seit ' + FR.seasonName(g) : '') + ')' : 'Mit der echten Historie von ' + link(old) + '; ab ' + next + ' kommt auch das dazu, was dort im Rechner steht');
    });
    return t.length ? '<div class="merge-note">' + t.join('<br>') + '</div>' : '';
  }
  UI.pages.verein = function (route) {
    var id = route[1];
    if (!FR.TEAMS[id]) return '<div class="card"><div class="empty">Verein nicht gefunden.</div></div>';
    var tab = route[2] || 'uebersicht';
    if (tab === 'gegner') tab = 'bilanz'; // direkter Vergleich steht unter der Bilanz: #/verein/<id>/bilanz/<gegner>, alte Links mit gegner gehen weiter
    var t = FR.team(id), season = FR.current(FR.state);
    var lid = FR.leagueOf(season, id);
    var rank = FR.ansehenRanking(season.year).filter(function (r) { return r.id === id; })[0];
    var row = (lid ? FR.table(season, lid).filter(function (r) { return r.id === id; })[0] : null);
    var gone = FR.isGone(id); // aufgelöst: eigene Seite mit der Historie, ohne Liga und Ansehen
    var hero = '<div class="club-hero">' + UI.crest(id, 'xl') + '<div style="flex:1;min-width:0"><h1>' + esc(t.name) + '</h1><div class="facts">' +
      '<span>Liga<b>' + (gone ? 'Aufgelöst' : lid ? UI.clLeague(lid, season.year) : esc(FR.amName(id))) + (row ? ' · ' + row.pl + '. Platz' : '') + '</b></span>' +
      '<span>Bundesland<b>' + esc(t.bl || '–') + '</b></span><span>Stadion<b>' + esc(t.stadium || '–') + '</b></span>' +
      '<span>Ansehen<b>' + (gone ? '–' : FR.fmt(rank ? rank.v : 0) + ' · Rang ' + (rank ? rank.rank : '–')) + '</b></span></div>' + mergeNote(id) + '</div>' + clubNav(id) + '</div>';
    var tabs = '<div class="tabs">' + CLUB_TABS.map(function (x) { return '<a href="#/verein/' + id + '/' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>';
    return hero + tabs + (UI.clubTabs[tab] || UI.clubTabs.uebersicht)(id, route);
  };
  UI.clubTabs = {};
  UI.clubTabs.uebersicht = function (id) {
    var season = FR.current(FR.state);
    var rows = FR.clubSeasons(id).slice().reverse();
    var real = FR.realHistory(id);
    var lvl = function (n) { return ' <span class="lvl">(' + n + ')</span>'; };
    // Platz farbig wie in der Tabelle: Meister golden, Champions League blau, Europa League orange, Conference League
    // dunkelgrün, Aufstieg grün, Relegation orange, Abstieg rot; in abgeschlossenen Saisons nach dem tatsächlichen Wechsel
    var ZL = { up: 'Aufstieg', cl: 'Champions League', el: 'Europa League', ecl: 'Conference League', rel: 'Relegation', dfl: 'DFL-Pokal', start: 'Startplatz in der 4. Bundesliga', down: 'Abstieg', champ: 'Deutscher Meister' };
    var used = {};
    var place = function (pl, z, tip, n) {
      if (z) used[z] = 1;
      return '<span class="plc' + (z ? ' z-' + z : '') + '"' + (tip ? ' title="' + esc(tip) + '"' : '') + '>' + pl + '.</span>' + (n ? '<small class="muted"> /' + n + '</small>' : '');
    };
    var byYear = {};
    FR.state.seasons.forEach(function (s) { byYear[s.year] = s; });
    var body = rows.map(function (r) {
      var level = r.level, z = '', tip = '';
      if (r.move) { z = r.move === 'up' ? 'up' : 'down'; tip = ZL[z] + (r.via && r.via.indexOf('Amateurliga') !== 0 ? ' (' + r.via + ')' : ''); }
      else if (r.lid && r.sp) { var s = byYear[r.y]; z = UI.zonesFor(s, r.lid, FR.table(s, r.lid))[id] || ''; tip = z ? ZL[z] + (r.live ? ' (vorläufig)' : '') : ''; }
      if (z === 'champ') tip = 'Deutscher Meister · Champions League' + (r.live && !r.move ? ' (vorläufig)' : '');
      var to = r.lid ? UI.leagueHash(r.lid, r.y) : UI.cupHash(FR.team(id).bl, r.y, r.land); // Amateure haben keine Tabelle: Landespokal
      return '<tr class="yr" data-year="' + r.y + '" data-to="' + to + '"><td class="l">' + UI.cl(r.name, to, r.y) + (r.live ? ' <span class="comp-tag">läuft</span>' : '') + '</td><td class="l">' + UI.clLeague(r.lid, r.y, '', esc(FR.amName(id))) + lvl(level) + '</td>' +
        '<td>' + (r.pl ? place(r.pl, z, tip) : '–') + '</td><td>' + (r.sp != null ? r.sp : '') + '</td><td class="tgt">' + (r.sp != null ? UI.sun(r.s, r.u, r.nn) : '') + '</td><td class="tgt">' + (r.sp != null ? UI.tgt(r.tg, r.gt) : '') + '</td><td class="pts">' + (r.pkt != null ? r.pkt : '') + '</td>' +
        [['dfb', r.dfb], ['dfl', r.dfl], [FR.team(id).bl, r.land]].map(function (c) { return '<td class="l">' + (c[1] ? UI.cl(esc(c[1]), UI.cupHash(c[0], r.y, c[1]), r.y) : '') + '</td>'; }).join('') + '</tr>';
    }).join('');
    // Reale Saisons darunter, eigener Abschnitt; Auf-/Abstieg aus der Ligahöhe im Folgejahr
    var realBody = real.map(function (r, i) {
      var newer = i > 0 ? real[i - 1] : null;
      // 2008 kam die 3. Liga dazu: alles darunter rutschte eine Ebene tiefer. Wer seine Liga hielt, ist nicht abgestiegen.
      var d = newer && newer.year === r.year + 1 ? newer.level - r.level - (r.year === 2007 && r.level >= 3 ? 1 : 0) : 0;
      var reform = !d && newer && newer.year === 2008 && r.year === 2007 && newer.level !== r.level;
      var z = d < 0 ? 'up' : d > 0 ? 'down' : r.level === 1 && r.pl === 1 ? 'champ' : '';
      return '<tr class="real"><td class="l">' + FR.seasonName(r.year) + '</td><td class="l">' + esc(r.liga) + lvl(r.level) + (reform ? ' <span class="muted">· Ligareform</span>' : '') + '</td><td>' + place(r.pl, z, z ? ZL[z] : '', r.n) + '</td>' +
        '<td colspan="7"></td></tr>';
    }).join('');
    var head = '<tr><th class="l">Saison</th><th class="l">Liga (Ligahöhe)</th><th>Platz</th><th>Sp</th><th class="tgt">S-U-N</th><th class="tgt" title="Tore und Gegentore">T/GT</th><th>Pkt</th><th class="l">DFB-Pokal</th><th class="l">DFL-Pokal</th><th class="l">Landespokal</th></tr>';
    var LEG = [['champ', 'var(--z-champ)', 'Deutscher Meister'], ['cl', 'var(--z-cl)', 'Champions League'], ['el', 'var(--z-el)', 'Europa League'], ['ecl', 'var(--z-ecl)', 'Conference League'], ['start', 'var(--z-cl)', ZL.start], ['up', 'var(--green)', 'Aufstieg'], ['dfl', 'var(--z-cl)', 'DFL-Pokal'], ['rel', 'var(--amber)', ZL.rel], ['down', 'var(--red)', 'Abstieg']];
    var legend = LEG.filter(function (x) { return used[x[0]]; });
    var table = '<table class="t hist"><thead>' + head + '</thead><tbody>' +
      '<tr class="sec"><td colspan="10">Im Rechner' + (FR.isGone(id) ? ': aufgelöst' + (rows.length ? ' seit ' + FR.seasonName(FR.goneYear(id)) : ', hat hier nie gespielt') : '') + '</td></tr>' + body +
      '<tr class="sec real"><td colspan="10">Real seit 2000/01' + (real.length ? '' : ': keine Daten') + '</td></tr>' + realBody + '</tbody></table>' +
      (legend.length ? '<div class="legend">' + legend.map(function (x) { return '<span style="--c:' + x[1] + '">' + x[2] + '</span>'; }).join('') + '</div>' : '');
    var per = {};
    FR.clubSeasons(id).forEach(function (r) { per[r.league] = (per[r.league] || 0) + 1; });
    // beste und schlechteste Platzierung, nur Saisons im Rechner (fertig gespielt): erst die Ligahöhe, dann der Platz
    var done = FR.clubSeasons(id).filter(function (r) { return r.pl && !r.live; });
    var rank = function (r) { return r.level * 100 + r.pl; };
    var bestS = done.slice().sort(function (a, b) { return rank(a) - rank(b) || a.y - b.y; })[0];
    var worstS = done.slice().sort(function (a, b) { return rank(b) - rank(a) || a.y - b.y; })[0];
    var plLine = function (label, r) { return '<tr><td class="l">' + label + '</td><td class="num">' + (r ? '<b>' + r.pl + '.</b> ' + UI.clLeague(r.lid, r.y, esc(r.league) + ' <span class="muted">' + r.name + '</span>') : '<span class="muted">–</span>') + '</td></tr>'; };
    var placings = plLine('Beste Platzierung', bestS) + plLine('Schlechteste Platzierung', worstS);
    var member = Object.keys(per).map(function (k) { var l = FR.ALL_LEAGUES.filter(function (x) { return x.name === k; })[0]; return '<tr><td class="l">' + UI.clLeague(l && l.id, l && UI.leagueLast(l.id), '', esc(k)) + '</td><td class="num"><b>' + per[k] + '</b> ' + (per[k] === 1 ? 'Saison' : 'Saisons') + '</td></tr>'; }).join('');
    var byLevel = {};
    real.forEach(function (r) { byLevel[r.level] = (byLevel[r.level] || 0) + 1; });
    var realMember = Object.keys(byLevel).sort().map(function (k) { return '<tr class="real"><td class="l">Ligahöhe ' + k + ' <span class="comp-tag">real</span></td><td class="num"><b>' + byLevel[k] + '</b> ' + (byLevel[k] === 1 ? 'Saison' : 'Saisons') + '</td></tr>'; }).join('');
    var chart = UI.placeChart(id);
    return chart + '<div class="grid cols-2"' + (chart ? ' style="margin-top:16px"' : '') + '><div class="card"><div class="card-head"><h2>Saisonhistorie</h2><span class="note">In Klammern die Ligahöhe: real bis 2007/08 war die Regionalliga die 3. Liga, danach die 3. Liga Ebene 3, die Regionalliga Ebene 4.</span></div><div class="card-body flush">' + table + '</div></div>' +
      '<div class="grid" style="align-content:start"><div class="card"><div class="card-head"><h2>Platzierungen</h2><span class="note">im Rechner</span></div><div class="card-body flush"><table class="t"><tbody>' + placings + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Ligazugehörigkeit</h2></div><div class="card-body flush"><table class="t"><tbody>' + member + realMember + '</tbody></table></div><p class="note" style="padding:0 14px 8px">Die Amateurligen (je Bundesland eine) sind das Sammelbecken unter den ' + (FR.current(FR.state).leagues.OLN ? 'Oberligen' : 'Regionalligen') + ' und haben keine Ligaspiele.</p></div></div></div>';
  };
  // Erfolge: oben jeder Titel mit Anzahl, darunter die Jahre, getrennt nach Rechner und echt
  UI.clubTabs.erfolge = function (id) {
    var t = FR.clubTitles(id), rt = FR.realTitles(id), now = FR.nameOf(id), myState = FR.team(id).bl, list = [], byName = {};
    var get = function (name, cls) { return byName[name] || (list.push(byName[name] = { name: name, cls: cls || '', calc: [], real: [] }), byName[name]); };
    var chips = function (names, to) { return names.map(function (sn) { return { sn: sn, to: to(sn) }; }); };
    var toL = function (k) { return function (sn) { return UI.leagueHash(k, sn); }; }, toC = function (k) { return function (sn) { return UI.cupHash(k, sn, 'Sieger'); }; };
    var real = function (x) { return x.slice().sort(function (a, b) { return a.y - b.y; }); };
    var put = function (name, cls, calc, rl) { if (calc.length || rl.length) { var g = get(name, cls); g.calc = g.calc.concat(calc); g.real = g.real.concat(rl); } };
    put('Deutscher Meister', 'gold', chips(t.leagues.BL || [], toL('BL')), real(rt.dm));
    put('DDR-Meister', 'gold', [], real(rt.ddr));
    put('DFB-Pokalsieger', 'gold', chips(t.dfb, toC('dfb')), real(rt.dfb));
    put('FDGB-Pokalsieger', 'gold', [], real(rt.fdgb));
    put('DFL-Pokalsieger', 'gold', chips(t.dfl, toC('dfl')), []);
    Object.keys(t.leagues).filter(function (k) { return k !== 'BL'; }).sort(function (a, b) { return FR.L[a].level - FR.L[b].level; }).forEach(function (k) { put('Meister ' + FR.L[k].name, '', chips(t.leagues[k], toL(k)), []); });
    // Meisterschaften unterhalb der Bundesliga in echt: seit 2000/01 bekannt
    FR.realHistory(id).slice().reverse().forEach(function (r) { if (r.pl === 1 && r.level > 1) put('Meister ' + r.liga, '', [], [{ sn: FR.seasonName(r.year) }]); });
    // Landespokal: in echt nach Verband (z. B. Westfalen, Niederrhein), im Rechner nach Bundesland
    real(rt.land).forEach(function (x) { put('Landespokal ' + x.assoc, '', [], [{ sn: x.sn }]); });
    put('Landespokal ' + myState, '', chips(t.land, toC(myState)), []);
    put('Finalist im DFB-Pokal', 'fin', [], real(rt.dfbFinal));
    put('Finalist im FDGB-Pokal', 'fin', [], real(rt.fdgbFinal));
    var titles = list.filter(function (x) { return x.cls !== 'fin'; });
    var tiles = titles.map(function (x) {
      var c = x.calc.length, r = x.real.length;
      return '<div class="card er-tile ' + x.cls + '"><b>' + (c + r) + '</b><span>' + esc(x.name) + '<small>' + (c && r ? c + ' im Rechner · ' + r + ' in echt' : c ? 'im Rechner' : 'in echt') + '</small></span></div>';
    }).join('');
    var years = function (l) {
      return l.map(function (x) { return '<span class="er-y"' + (x.as && x.as !== now ? ' title="als ' + esc(x.as) + '"' : '') + '>' + UI.cl(x.sn, x.to, x.sn) + (x.as && x.as !== now ? ' <small>als ' + esc(x.as) + '</small>' : '') + '</span>'; }).join('');
    };
    var side = function (key, title, note, empty) {
      var rows = list.filter(function (x) { return x[key].length; });
      return '<div class="card er-side"><div class="card-head"><h2>' + title + '</h2><span class="note">' + note + '</span></div>' + (rows.map(function (x) {
        return '<div class="er-row ' + x.cls + '"><span class="er-n">' + x[key].length + '</span><div><b>' + esc(x.name) + '</b><div class="er-ys">' + years(x[key]) + '</div></div></div>';
      }).join('') || '<div class="empty">' + empty + '</div>') + '</div>';
    };
    return '<div class="ers">' + (tiles ? '<div class="er-tiles">' + tiles + '</div>' : '') + '<div class="er-sides">' +
      side('calc', 'Im Rechner', 'Aufstiege <b>' + t.ups + '</b> · Abstiege <b>' + t.downs + '</b>', 'Noch kein Titel im Rechner.') +
      side('real', 'In echt', 'Ligatitel unter der Bundesliga seit 2000/01', 'Kein Titel bekannt.') + '</div></div>';
  };
  UI.clubTabs.spiele = function (id, route) {
    var years = FR.seasonsWith(id).map(function (s) { return s.year; });
    if (!years.length) return '<div class="card"><div class="empty">Aufgelöst. Im Rechner hat der Verein nie gespielt.</div></div>';
    var y = +(route[3] || UI.viewSeason().year);
    if (years.indexOf(y) < 0) y = years[years.length - 1];
    var season = FR.state.seasons.filter(function (s) { return s.year === y; })[0];
    // Ligaspielplan (mit Relegation), darunter je Pokal eine eigene Karte
    // zusammengelegte Vereine: vor der Zusammenlegung auch die Spiele des aufgelösten (me = Verein, aus dessen Sicht gezählt wird)
    var league = [], lid = FR.clubLeagueIn(season, id), ids = FR.idsIn(season, id);
    ids.forEach(function (id) {
    FR.leaguesOf(season).forEach(function (l) {
      FR.leagueGames(season, l.id).forEach(function (g) { if (g.h === id || g.a === id) league.push({ me: id, to: UI.leagueHash(l.id, y, g.md), wk: g.wk, d: g.wd, t: g.time, rd: g.md + '. Spieltag', h: g.h, a: g.a, hg: g.hg, ag: g.ag }); });
    });
    Object.keys(season.decider || {}).forEach(function (k) {
      season.decider[k].forEach(function (t) { if (t.h === id || t.a === id) league.push({ me: id, to: UI.leagueHash(k, y), wk: FR.deciderWeek(season, k), d: t.d, t: t.t, rd: 'Entscheidungsspiel', h: t.h, a: t.a, hg: t.hg, ag: t.ag, w: FR.cupWinner(t), n: true, extra: t.ph != null ? t.ph + ':' + t.pa + ' i.E.' : t.nv ? 'n.V.' : '' }); });
    });
    FR.relTies(season).forEach(function (e) {
      var k = e[0], tie = e[1], x = tie.ext || {};
      tie.legs.forEach(function (m, i) { if (m[0] === id || m[1] === id) league.push({ me: id, to: '#/liga/' + FR.RELEGATION[k][0] + '/relegation', wk: season.relWeeks[i], d: m[4], t: m[5], tag: 'Relegation', rd: i ? 'Rückspiel' : 'Hinspiel', h: m[0], a: m[1], hg: m[2], ag: m[3], w: i && m[2] === m[3] && x.ph != null ? FR.tieWinner(tie) : null, extra: !i ? '' : x.ph != null ? x.ph + ':' + x.pa + ' i.E.' : x.nv ? 'n.V.' : '' }); });
    });
    });
    var cups = [];
    ids.forEach(function (id, nr) {
    FR.cupList(season).forEach(function (cup) {
      var games = [], last = null;
      cup.rounds.forEach(function (r, ri) {
        r.ties.forEach(function (t) {
          if (t.h !== id && t.a !== id) return;
          last = { t: t, name: r.name, final: ri === cup.names.length - 1 };
          var lines = {}, pots = UI.potOf(season, cup);
          [t.h, t.a].forEach(function (x) { lines[x] = (FR.isLand(cup) ? [] : [esc(FR.team(x).bl || '')]).concat(UI.leagueLabel(season, x, pots)); });
          games.push({ me: id, to: '#/pokal/' + encodeURIComponent(cup.key) + '/runden/' + ri, wk: cup.weeks[ri], d: t.d, t: t.t, rd: r.name, h: t.h, a: t.a, hg: t.hg, ag: t.ag, w: FR.cupWinner(t), n: !!t.n, lines: lines, extra: t.ph != null ? t.ph + ':' + t.pa + ' i.E.' : t.nv ? 'n.V.' : '' });
        });
      });
      if (!games.length) return;
      var w = FR.cupWinner(last.t);
      var state = !w ? 'noch dabei' : w !== id ? 'Aus ' + (/Runde/.test(last.name) ? 'in der ' : 'im ') + last.name : last.final ? 'Pokalsieger' : 'noch dabei';
      if (nr) state = 'als ' + FR.nameOf(id) + ' · ' + state;
      cups.push({ key: cup.key, title: cup.name,  state: state, won: w === id && last.final, games: games, ord: cup.key === 'dfb' ? 0 : cup.key === 'dfl' ? 1 : 2 });
    });
    });
    cups.sort(function (a, b) { return a.ord - b.ord; });
    var rows = function (list) {
      list.forEach(function (g) { g.y = 0; });
      list.sort(FR.byMatchTime);
      return list.map(function (g) {
        var r = '', id = g.me;
        if (g.hg != null) {
          var gf = g.h === id ? g.hg : g.ag, ga = g.h === id ? g.ag : g.hg;
          r = g.w ? (g.w === id ? 'S' : 'N') : gf > ga ? 'S' : gf < ga ? 'N' : 'U';
        }
        return '<tr><td class="l nowrap muted">' + esc(g.d ? (FR.WD_LONG[g.d] || g.d) + ' ' + (g.t || '') + (g.n ? ' · neutral' : '') : 'Termin offen') + '</td><td class="l">' + UI.cl((g.tag ? '<span class="comp-tag">' + esc(g.tag) + '</span> ' : '') + esc(g.rd), g.to, y) + '</td><td class="pair">' + UI.pairing(g.h, g.a, g.hg == null ? '–:–' : g.hg + ':' + g.ag, { lines: g.lines, extra: g.extra, res: r, me: id }) + '</td><td></td></tr>';
      }).join('');
    };
    var opts = FR.seasonsWith(id).map(function (s) { return '<option value="#/verein/' + id + '/spiele/' + s.year + '"' + (s.year === y ? ' selected' : '') + '>' + s.name + '</option>'; }).reverse().join('');
    var card = function (head, right, body, empty) {
      return '<div class="card club-games"><div class="card-head"><h2>' + head + '</h2><span class="grow"></span>' + right + '</div><div class="card-body flush"><table class="t club-games-t"><colgroup><col class="c-when"><col class="c-rd"><col><col class="c-res"></colgroup><tbody>' +
        (body || '<tr><td class="empty" colspan="4">' + empty + '</td></tr>') + '</tbody></table></div></div>';
    };
    var html = card('Ligaspielplan ' + season.name + (lid ? ' <span class="muted">· ' + UI.clLeague(lid, y) + '</span>' : ''), '<select class="field" data-nav>' + opts + '</select>', rows(league),
      lid ? 'Keine Ligaspiele.' : 'Spielt in der ' + esc(FR.amName(id)) + ', dort gibt es im Rechner keine Ligaspiele.');
    cups.forEach(function (c) {
      html += card(UI.cl(esc(c.title) + ' ' + season.name, UI.cupHash(c.key, y), y), '<span class="' + (c.won ? 'badge gold' : 'muted') + '">' + esc(c.state) + '</span>', rows(c.games), '');
    });
    return '<div class="club-games-wrap">' + html + '</div>';
  };
  // Bilanz: links alle Gegner und darunter der direkte Vergleich, rechts die Bilanz nach Wettbewerb
  UI.clubTabs.bilanz = function (id, route) {
    var opp = clubOpponents(id, route);
    return opp ? '<div class="grid cols-2 opp-grid"><div class="opp-l">' + opp[0] + '<div class="opp-cmp">' + opp[1] + '</div></div><div class="opp-r">' + rivals(id) + clubBalance(id) + '</div></div>' : clubBalance(id);
  };
  // Lieblingsgegner und Angstgegner: Klick zeigt den direkten Vergleich
  function rivals(id) {
    var b = FR.bestWorst(id), box = function (title, tip, o, cls) {
      return '<div class="card rv ' + cls + '"' + (o ? ' data-act="oppGo" data-href="#/verein/' + id + '/bilanz/' + o.id + '"' : '') + ' title="' + tip + '"><h3>' + title + '</h3>' + (o ? '<div class="rv-c">' + UI.crest(o.id, 'lg') + '<div><b>' + esc(FR.nameOf(o.id)) + '</b><span>' + o.s + (o.s === 1 ? ' Sieg' : ' Siege') + ' · ' + o.u + ' Unentschieden · ' + o.n + (o.n === 1 ? ' Niederlage' : ' Niederlagen') + ' · ' + o.tg + ':' + o.gt + ' Tore</span>' + UI.wdlBar(o.s, o.u, o.n) + '</div></div>' : '<p class="note">Noch keiner ab drei Spielen.</p>') + '</div>';
    };
    return '<div class="rv-2">' + box('Lieblingsgegner', 'Die meisten Siege mehr als Niederlagen, ab drei Spielen gegeneinander', b.best, 'good') + box('Angstgegner', 'Die meisten Niederlagen mehr als Siege, ab drei Spielen gegeneinander', b.worst, 'bad') + '</div>';
  }
  // Bilanz nach Wettbewerb zählt alle Saisons: Link zum Wettbewerb in der laufenden
  function compNow(key, id) {
    var y = FR.current(FR.state).year;
    return FR.L[key] ? UI.leagueHash(key, y) : key === 'DFB' ? UI.cupHash('dfb', y) : key === 'DFL' ? UI.cupHash('dfl', y) : key === 'LP' ? UI.cupHash(FR.team(id).bl, y) : '';
  }
  function clubBalance(id) {
    var sum = FR.clubSummary(id);
    if (!sum.length) return '<div class="card"><div class="empty">Noch keine Spiele.</div></div>';
    var tot = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 };
    sum.forEach(function (r) { ['sp', 's', 'u', 'n', 'tg', 'gt'].forEach(function (k) { tot[k] += r[k]; }); });
    var ny = FR.current(FR.state).year;
    var row = function (name, r, isTot, to) {
      return '<tr' + (isTot ? ' class="sep-top"' : '') + '><td class="l"><b>' + UI.cl(esc(name), to, ny) + '</b></td><td>' + r.sp + '</td><td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td><td class="tgt">' + UI.tgt(r.tg, r.gt) + '</td><td>' + FR.signed(r.tg - r.gt) + '</td><td>' + (r.sp ? Math.round(100 * r.s / r.sp) : 0) + ' %</td></tr>';
    };
    var home = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 }, away = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 }, neutral = { sp: 0, s: 0, u: 0, n: 0, tg: 0, gt: 0 };
    FR.clubMatches(id).forEach(function (m) {
      var r = FR.resultFor(m, id), b = m.n ? neutral : r.home ? home : away; // DFB-Pokalfinale: neutral, weder Heim noch Auswärts
      b.sp++; b.tg += r.gf; b.gt += r.ga; if (r.res === 'S') b.s++; else if (r.res === 'U') b.u++; else b.n++;
    });
    return '<div class="card narrow"><div class="card-head"><h2>Bilanz nach Wettbewerb</h2><span class="note">Ein Elfmeterschießen zählt als Sieg bzw. Niederlage.</span></div><div class="card-body flush"><table class="t sums bil-t"><thead><tr><th class="l">Wettbewerb</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th class="tgt" title="Tore und Gegentore">T/GT</th><th>Diff</th><th>Siegquote</th></tr></thead><tbody>' +
      sum.map(function (r) { return row(r.name, r, false, compNow(r.key, id)); }).join('') + row('Gesamt', tot, true) + row('davon Heim', home, true) + row('davon Auswärts', away) + (neutral.sp ? row('davon neutral (Finale)', neutral) : '') + '</tbody></table></div></div>';
  }
  // Bilanz als kleiner Balken: Siege grün, Unentschieden grau, Niederlagen rot; dazu die Siegquote
  UI.wdlBar = function (s, u, n, big) {
    var sp = s + u + n, pc = function (x) { return sp ? 100 * x / sp : 0; };
    return '<span class="wdl' + (big ? ' big' : '') + '" title="' + s + ' S · ' + u + ' U · ' + n + ' N"><i class="w" style="width:' + pc(s) + '%"></i><i class="d" style="width:' + pc(u) + '%"></i><i class="l" style="width:' + pc(n) + '%"></i></span>';
  };
  function clubOpponents(id, route) {
    var opp = route && FR.TEAMS[route[3]] && route[3] !== id ? (FR.isGone(id) ? route[3] : FR.canon(route[3])) : '';
    if (opp === id) opp = '';
    var list = FR.opponents(id);
    if (!list.length && !opp) return null;
    var quote = function (o) { return o.sp ? Math.round(100 * o.s / o.sp) : 0; };
    var qCls = function (q) { return q >= 50 ? 'q-good' : q <= 25 ? 'q-bad' : 'q-mid'; };
    var left = '<div class="card"><div class="card-head"><h2>Alle Gegner</h2><span class="muted">' + list.length + '</span><span class="grow"></span><span class="note">Zeile anklicken: direkter Vergleich</span></div><div class="card-body flush scroll-y opp-list"><table class="t opp-t"><thead><tr><th class="l">Gegner</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th class="tgt" title="Tore und Gegentore">T/GT</th><th>Diff</th><th class="l">Bilanz</th><th>Siegquote</th></tr></thead><tbody>' +
      list.map(function (o) {
        var q = quote(o), d = o.tg - o.gt;
        return '<tr class="opp-row' + (o.id === opp ? ' mark' : '') + '" data-act="oppGo" data-href="#/verein/' + id + '/bilanz/' + o.id + '"><td class="l team"><a class="club" href="#/verein/' + id + '/bilanz/' + o.id + '">' + UI.crest(o.id) + '<span class="club-name">' + esc(FR.nameOf(o.id)) + '</span></a></td><td>' + o.sp + '</td><td class="c-w">' + o.s + '</td><td>' + o.u + '</td><td class="c-l">' + o.n + '</td><td class="tgt">' + UI.tgt(o.tg, o.gt) + '</td>' +
          '<td class="' + (d > 0 ? 'trend-up' : d < 0 ? 'trend-down' : 'muted') + '">' + (d > 0 ? '+' : '') + d + '</td><td class="l">' + UI.wdlBar(o.s, o.u, o.n) + '</td><td><span class="quote ' + qCls(q) + '">' + q + ' %</span></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    var right;
    if (!opp) right = '<div class="card"><div class="card-head"><h2>Direkter Vergleich</h2></div><div class="card-body"><p class="note">Klicke oben auf einen Gegner oder suche einen Verein:</p><input class="field" placeholder="Verein suchen" data-filter="h2h" data-club="' + id + '" style="width:100%"><div id="h2hHits" style="margin-top:8px"></div></div></div>';
    else {
      var h = FR.h2h(id, opp), s = h.sum, q = s.sp ? Math.round(100 * s.s / s.sp) : 0;
      // zwischen zwei Saisons eine feine Linie mit der Saison
      var lastY = null;
      var games = h.list.map(function (m) {
        var sep = m.y !== lastY ? '<tr class="ssep"><td colspan="2"><span>' + FR.seasonName(m.y) + '</span></td></tr>' : '';
        lastY = m.y;
        // Pokalspiele: Bundesland und damalige Liga unter den Namen; im Landespokal nur die Liga, das Bundesland ist ja dasselbe
        var ms = m.ck ? FR.state.seasons.filter(function (x) { return x.year === m.y; })[0] : null, lines = null;
        if (ms) { lines = {}; var pots = UI.potOf(ms, FR.cupByKey(ms, m.ck)); [m.h, m.a].forEach(function (x) { lines[x] = (m.c === 'LP' ? [] : [esc(FR.team(x).bl || '')]).concat(UI.leagueLabel(ms, m.raw && m.raw[x] || x, pots)); }); }
        return sep + UI.matchLine({ rd: FR.compLabel(m) + ' · ' + m.rd, h: m.h, a: m.a, hg: m.hg, ag: m.ag, nv: m.nv, ph: m.ph, pa: m.pa, lines: lines, y: m.y, to: UI.matchHash(m) });
      }).join('');
      right = '<div class="card"><div class="card-head"><h2>' + esc(FR.shortName(id)) + ' gegen ' + esc(FR.shortName(opp)) + '</h2><span class="grow"></span><a class="btn small" href="#/verein/' + opp + '/bilanz/' + id + '">Umdrehen</a></div>' +
        '<div class="kpi" style="padding:12px 14px 0"><div class="card"><b>' + s.sp + '</b><span>Spiele</span></div><div class="card"><b class="trend-up">' + s.s + '</b><span>Siege</span></div><div class="card"><b>' + s.u + '</b><span>Unentschieden</span></div><div class="card"><b class="trend-down">' + s.n + '</b><span>Niederlagen</span></div></div>' +
        '<div class="h2h-bar"><div class="h2h-lab"><span><b>' + q + ' %</b> Siegquote</span><span title="Tore und Gegentore">T/GT <b>' + s.tg + ':' + s.gt + '</b></span></div>' + UI.wdlBar(s.s, s.u, s.n, true) + '</div>' +
        '<div class="card-body flush"><table class="t h2h-t"><tbody>' + (games || '<tr><td class="empty">Noch nie gegeneinander gespielt.</td></tr>') + '</tbody></table></div></div>';
    }
    return [left, right];
  }
  // Zeile in „Alle Gegner“: direkter Vergleich, die Liste bleibt an ihrer Stelle
  UI.actions.oppGo = function (el) {
    var box = document.querySelector('.opp-list'), top = box ? box.scrollTop : 0;
    UI.after = function () { var b = document.querySelector('.opp-list'); if (b) b.scrollTop = top; var c = document.querySelector('.opp-cmp'); if (c && c.getBoundingClientRect().top > innerHeight - 260) setTimeout(function () { c.scrollIntoView({ block: 'nearest' }); }, 0); };
    location.hash = el.getAttribute('data-href');
  };
  UI.filters.h2h = function (el) {
    var q = el.value.trim().toLowerCase(), id = el.getAttribute('data-club');
    var hits = q.length < 2 ? [] : FR.TEAM_LIST.filter(function (t) { return t.id !== id && t.name.toLowerCase().indexOf(q) >= 0; }).slice(0, 12);
    document.getElementById('h2hHits').innerHTML = hits.map(function (t) { return '<div style="padding:3px 0"><a class="club" href="#/verein/' + id + '/bilanz/' + t.id + '">' + UI.crest(t.id) + '<span class="club-name">' + esc(t.name) + '</span></a></div>'; }).join('');
  };
  UI.clubTabs.rekorde = function (id) {
    var ms = FR.clubMatches(id);
    var best = function (list, fn) { var b = null, bv = -1; list.forEach(function (m) { var v = fn(m); if (v > bv) { bv = v; b = m; } }); return bv > 0 ? b : null; };
    var win = best(ms, function (m) { var r = FR.resultFor(m, id); return r.gf > r.ga ? (r.gf - r.ga) * 100 + r.gf : -1; });
    var loss = best(ms, function (m) { var r = FR.resultFor(m, id); return r.ga > r.gf ? (r.ga - r.gf) * 100 + r.ga : -1; });
    var goals = best(ms, function (m) { return m.hg + m.ag; });
    var line = function (title, m) { return '<tr><td class="l"><b>' + title + '</b></td>' + (m ? '<td class="l muted">' + UI.cl(FR.seasonName(m.y) + ' · ' + esc(FR.compLabel(m)) + ' · ' + esc(m.rd), UI.matchHash(m), m.y) + '</td><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag) + '</td>' : '<td colspan="2" class="l muted">–</td>') + '</tr>'; };
    var st = FR.streaks(id);
    var sline = function (title, s) { return '<tr><td class="l"><b>' + title + '</b></td><td class="num"><b>' + (s ? s.n : 0) + '</b> ' + (s && s.n === 1 ? 'Spiel' : 'Spiele') + '</td><td class="l muted">' + (s ? [s.from, s.to].map(function (m) { return UI.cl(FR.seasonName(m.y) + ', ' + esc(m.rd), UI.matchHash(m), m.y); }).join(' bis ') : '') + '</td></tr>'; };
    // nur fertig gespielte Saisons, sonst hätte jede angefangene Saison die wenigsten Punkte
    var seasons = FR.clubSeasons(id).filter(function (r) { return r.sp && (!r.live || FR.leagueDone(FR.state.seasons.filter(function (x) { return x.year === r.y; })[0], r.lid)); });
    var sbest = function (title, fn, desc, fmt, sep) {
      var b = seasons.slice().sort(function (a, c) { return desc ? fn(c) - fn(a) : fn(a) - fn(c); })[0];
      return '<tr' + (sep ? ' class="sep-top"' : '') + '><td class="l"><b>' + title + '</b></td><td class="num"><b>' + (b ? (fmt || String)(fn(b)) : '–') + '</b></td><td class="l muted">' + (b ? UI.clLeague(b.lid, b.y, b.name + ' · ' + esc(b.league)) : '') + '</td></tr>';
    };
    // immer paarweise: das Meiste und darunter das Wenigste
    var pairs = [['Punkte', 'pkt'], ['Siege', 's'], ['Unentschieden', 'u'], ['Niederlagen', 'nn'], ['Tore', 'tg'], ['Gegentore', 'gt']].map(function (x, n) {
      var fn = function (r) { return r[x[1]]; };
      return sbest('Meiste ' + x[0], fn, true, null, n) + sbest('Wenigste ' + x[0], fn, false);
    }).join('');
    var diff = function (r) { return r.tg - r.gt; };
    pairs += sbest('Beste Tordifferenz', diff, true, FR.signed, true) + sbest('Schlechteste Tordifferenz', diff, false, FR.signed);
    return '<div class="grid cols-2"><div class="grid" style="align-content:start"><div class="card"><div class="card-head"><h2>Spiele</h2></div><div class="card-body flush"><table class="t"><tbody>' + line('Höchster Sieg', win) + line('Höchste Niederlage', loss) + line('Torreichstes Spiel', goals) + '</tbody></table></div></div>' +
      '<div class="card"><div class="card-head"><h2>Serien in Ligaspielen</h2></div><div class="card-body flush"><table class="t"><tbody>' + sline('Längste Siegesserie', st.S) + sline('Ungeschlagen in Folge', st.unbeaten) + sline('Längste Remisserie', st.U) + sline('Sieglos in Folge', st.winless) + sline('Längste Niederlagenserie', st.N) + '</tbody></table></div></div></div>' +
      '<div class="card"><div class="card-head"><h2>Beste und schlechteste Saisons</h2></div><div class="card-body flush"><table class="t"><tbody>' +
      pairs +
      '</tbody></table><p class="note" style="padding:0 14px">' + (seasons.length === 1 ? '1 fertig gespielte Saison' : seasons.length + ' fertig gespielte Saisons') + ' in den Ligen des Rechners.</p></div></div></div>';
  };
  UI.clubTabs.ansehen = function (id) {
    if (FR.isGone(id)) return '<div class="card"><div class="empty">Ein aufgelöster Verein hat kein eigenes Ansehen mehr. Seine Historie zählt bei <a class="cl" href="#/verein/' + FR.canon(id) + '/ansehen">' + esc(FR.nameOf(FR.canon(id))) + '</a>.</div></div>';
    var season = FR.current(FR.state);
    var lines = FR.ansehenLines(id, season.year);
    var total = lines.reduce(function (s, l) { return s + l.val; }, 0);
    // Laufende Saison, Stand jetzt: eigene Zeile oben in der Tabelle und das Ansehen, das daraus zur nächsten Saison würde
    var prog = FR.progress(season), started = season.status === 'closed' || prog.leagues > 0 || prog.cups.played > 0;
    var ahead = started ? FR.ansehenPreview(season) : null, next = ahead ? ahead[id] || 0 : null, nextName = FR.seasonName(season.year + 1);
    var liveLines = started ? FR.ansehenPreviewLines(id, season).filter(function (l) { return !l.real && l.year === season.year; }) : [];
    // Eine Zeile je Saison, oben die Bereiche: Liga, Europapokal, DFB-Pokal, Landespokal, Titel
    var COLS = [['liga', 'Liga'], ['euro', 'Europapokal'], ['dfb', 'DFB-Pokal'], ['dfl', 'DFL-Pokal'], ['land', 'Landespokal'], ['titel', 'Titel']];
    var short = function (l) {
      var t = l.label;
      if (l.kind === 'liga') return t.replace(/ \(\d\),/, ',');
      if (l.kind === 'euro') return t.replace('Europapokal: ', '');
      if (l.kind === 'dfb') return /^FDGB/.test(t) ? t.replace('-Pokal:', '') : t.replace(/^DFB-Pokal: /, '');
      if (l.kind === 'land') return t.replace(/^Landespokal [^:]*: /, '');
      if (l.kind === 'dfl') return t.replace(/^DFL-Pokal: /, '');
      return t.replace('Deutscher Meister', 'Meister').replace('-Titel', '').replace(/^Titel Landespokal.*/, 'Landespokal');
    };
    // Lückenlos ab 2000/01 (Beginn der echten Ligahistorie), Saisons ohne Punkte mit 0; davor nur Jahre mit Titeln und Endspielen
    var FIRST = 2000, startYear = FR.state.seasons[0].year;
    var emptyRow = function (y) { return { year: y, sn: FR.seasonName(y), real: y < startYear, cells: {}, val: 0, w: null, tw: null }; };
    var bySeason = function (list) {
      var rowsBy = {}, order = [];
      list.forEach(function (l) {
        if (!(l.val > 0) && l.year < FIRST) return;
        var sn = l.sn || FR.seasonName(l.year), key = l.year + '|' + sn + '|' + (l.real ? 1 : 0);
        var r = rowsBy[key];
        if (!r) { r = rowsBy[key] = { year: l.year, sn: sn, real: l.real, cells: {}, val: 0, w: null, tw: null }; order.push(r); }
        (r.cells[l.kind] = r.cells[l.kind] || []).push(l);
        r.val += l.val;
        if (l.title) r.tw = l.w; else if (r.w == null) r.w = l.w;
      });
      return order;
    };
    var order = bySeason(lines), live = started ? bySeason(liveLines)[0] || emptyRow(season.year) : null, have = {};
    order.forEach(function (r) { have[r.year] = 1; });
    for (var ey = FIRST; ey < season.year; ey++) if (!have[ey]) order.push(emptyRow(ey));
    order.sort(function (a, b) { return b.year - a.year; });
    if (live) live.live = true;
    var all = live ? [live].concat(order) : order;
    // alle Bereiche immer zeigen, damit keiner zu fehlen scheint; im Rechner auch, was keine Punkte brachte (Amateurliga,
    // Pokale ohne Punkte: 1. Runde, Freilos)
    var used = COLS, bl = FR.team(id).bl;
    var zeroOf = function (r, kind) {
      if (r.real) return '';
      var s = UI.seasonOf(r.year);
      if (!s) return '';
      if (kind === 'liga') return FR.clubLeagueIn(s, id) ? '' : FR.amName(id);
      if (kind !== 'dfb' && kind !== 'dfl' && kind !== 'land') return '';
      var cup = FR.cupByKey(s, kind === 'land' ? bl : kind);
      if (!cup || !cup.rounds.length || !FR.idsIn(s, id).some(function (x) { return cup.teams.indexOf(x) >= 0; })) return '';
      return FR.clubReachIn(s, cup, id) || 'Freilos';
    };
    var fw = function (w) { return '×' + (Math.round(w * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 }); };
    var maxRow = Math.max.apply(null, all.map(function (r) { return r.val; }).concat([1])), C = UI.REP_COLORS;
    // Bereich → Wettbewerb der Saison; Europapokal kommt über die Liga, Titel stehen für mehrere Wettbewerbe
    var repTo = function (kind, y) {
      var s = UI.seasonOf(y), l = s && FR.clubLeagueIn(s, id), key = kind === 'land' ? bl : kind, cup = s && kind !== 'liga' && kind !== 'euro' && kind !== 'titel' ? FR.cupByKey(s, key) : null;
      return cup ? UI.cupHash(key, y, FR.clubReachIn(s, cup, id)) : l && kind !== 'titel' ? UI.leagueHash(l, y) : '';
    };
    var body = all.map(function (r) {
      var tds = used.map(function (c) {
        var ls = r.cells[c[0]];
        var zero = ls ? '' : zeroOf(r, c[0]);
        if (zero) return '<td class="l"><span class="rep-what">' + (c[0] === 'liga' ? esc(zero) : UI.cl(esc(zero), UI.cupHash(c[0] === 'land' ? bl : c[0], r.year, zero), r.year)) + '</span> <b>0</b></td>';
        if (!ls) return '<td class="l muted">–</td>';
        var pts = ls.reduce(function (s, l) { return s + l.pts; }, 0);
        return '<td class="l"><span class="rep-what">' + (r.real ? esc(ls.map(short).join(', ')) : UI.cl(esc(ls.map(short).join(', ')), repTo(c[0], r.year), r.year)) + '</span> <b>' + UI.num1(pts) + '</b></td>';
      }).join('');
      var w = r.w != null ? fw(r.w) + (r.tw != null && r.tw !== r.w ? ' <span class="muted">· Titel ' + fw(r.tw) + '</span>' : '') : r.tw != null ? fw(r.tw) : '<span class="muted">–</span>';
      var bar = !(r.val > 0) ? '<td></td>' : '<td class="l"><span class="rep-mini" style="width:' + Math.max(2, Math.round(100 * r.val / maxRow)) + '%">' + used.map(function (c) {
        var v = (r.cells[c[0]] || []).reduce(function (x, l) { return x + l.val; }, 0);
        return v > 0 ? '<i style="flex:' + v + ';background:' + C[c[0]] + '"></i>' : '';
      }).join('') + '</span></td>';
      return '<tr' + (r.real ? ' class="real"' : r.live ? ' class="live"' : '') + '><td class="l nowrap">' + esc(r.sn) + (r.real ? ' <span class="comp-tag">real</span>' : r.live ? ' <span class="comp-tag now" title="Läuft noch; zählt erst mit dem Start von ' + nextName + '">Stand jetzt</span>' : '') + '</td>' + tds + '<td class="nowrap">' + w + '</td>' + bar + '<td class="pts">' + UI.num1(r.val) + '</td></tr>';
    }).join('');
    if (!started) body = '<tr class="live"><td class="l nowrap">' + esc(season.name) + ' <span class="comp-tag now">Stand jetzt</span></td><td class="l muted" colspan="' + (used.length + 3) + '">Noch nichts gespielt</td></tr>' + body;
    var head = '<tr><th class="l">Saison</th>' + used.map(function (c) { return '<th class="l">' + c[1] + '</th>'; }).join('') + '<th>Gewicht</th><th class="l">Anteil</th><th>Wert</th></tr>';
    // Aufteilung als Bild: ein Balken über alles, je Bereich eine Farbe; dazu je Saison ein kleiner Balken
    var byKind = {}, realSum = 0;
    lines.forEach(function (l) { if (l.val > 0) { byKind[l.kind] = (byKind[l.kind] || 0) + l.val; if (l.real) realSum += l.val; } });
    var segs = COLS.filter(function (c) { return byKind[c[0]] > 0; });
    var pct = function (v) { return total ? Math.round(1000 * v / total) / 10 : 0; };
    var rank = FR.ansehenRanking(season.year).filter(function (r) { return r.id === id; })[0];
    // Ausblick: was die laufende Saison bringt und was ältere Saisons an Gewicht verlieren
    var ahead_ = function () {
      if (!started) return '';
      var d = Math.round(next) - Math.round(total), plus = Math.round(live ? live.val : 0), fade = plus - d;
      var rk = FR.TEAM_LIST.filter(function (t) { return (ahead[t.id] || 0) > next; }).length + 1;
      return '<div class="rep-next"><span>Zur Saison ' + nextName + ', Stand jetzt</span><b>' + FR.fmt(next) + '</b><b class="' + (d > 0 ? 'trend-up' : d < 0 ? 'trend-down' : 'muted') + '">' + FR.signed(d) + '</b><span class="rep-rank">Rang ' + rk + '</span>' +
        '<span class="note">' + esc(season.name) + ' bringt +' + FR.fmt(plus) + (fade > 0 ? ', ältere Saisons verlieren ' + FR.fmt(fade) : '') + '. Ändert sich mit jedem Ergebnis.</span></div>';
    };
    var split = '<div class="card rep-top"><div class="card-head"><h2>Ansehen</h2><span class="grow"></span><span class="rep-total">' + FR.fmt(total) + '</span>' + (rank ? '<span class="rep-rank">Rang ' + rank.rank + '</span>' : '') + '</div><div class="card-body">' +
      '<div class="rep-split">' + segs.map(function (c) { var v = byKind[c[0]]; return '<i style="width:' + pct(v) + '%;background:' + C[c[0]] + '" title="' + c[1] + ': ' + FR.fmt(v) + ' (' + pct(v).toLocaleString('de-DE') + ' %)">' + (pct(v) >= 7 ? '<span>' + c[1] + '</span>' : '') + '</i>'; }).join('') + '</div>' +
      '<div class="rep-legend">' + segs.map(function (c) { var v = byKind[c[0]]; return '<span><i style="background:' + C[c[0]] + '"></i>' + c[1] + ' <b>' + FR.fmt(v) + '</b> <span class="muted">' + pct(v).toLocaleString('de-DE') + ' %</span></span>'; }).join('') + '</div>' +
      (total ? '<p class="note">' + (realSum > 0 ? 'Davon aus echten Saisons ' + FR.fmt(realSum) + ' (' + pct(realSum).toLocaleString('de-DE') + ' %), aus dem Rechner ' + FR.fmt(total - realSum) + '. ' : '') + 'Neuere Saisons zählen mehr (Gewicht).</p>' : '') + ahead_() + '</div></div>';
    return split + UI.repChart(id, { ahead: ahead }) + '<div class="card" style="margin-top:16px"><div class="card-head"><h2>Zusammensetzung je Saison</h2><span class="grow"></span>' + (live ? '<span class="note">ohne die laufende Saison</span>' : '') + '<b>' + FR.fmt(total) + '</b></div><div class="card-body flush scroll-y rep-comp"><table class="t"><thead>' + head + '</thead><tbody>' +
        body + '</tbody></table></div></div>' +
      '<div class="card" style="margin-top:16px"><div class="card-head"><h2>So entsteht das Ansehen</h2></div><p class="note" style="padding:12px 14px 10px">Jede Saison bringt Punkte für den Ligaplatz, dazu Europapokal, die Runden in DFB-Pokal, DFL-Pokal und Landespokal und Titel. Seit der 4. Bundesliga gelten dafür neue Punkte, ältere Saisons behalten ihre. Am Landespokal nehmen nur Vereine ab der 3. Bundesliga abwärts teil. Die letzten 5 Saisons zählen doppelt, die Saisons 6 bis 10 mal 1,5, die Saisons 11 bis 20 einfach, danach jedes Jahr 0,05 weniger. Ab dem 35. Jahr behalten Saisons bis zur 3. Liga und DFB-Pokal-Endspiele den Grundwert 0,25. Titel verblassen langsamer und behalten 0,4. Real zählen die Ligahistorie ab 2000/01, alle Deutschen Meister und DDR-Meister, DFB- und FDGB-Pokal-Endspiele und Landespokalsiege. Eine Saison zählt erst, wenn die nächste gestartet ist.</p>' + '</div>';
  };

  // ---------- Archiv ----------
  // Frühere Ligen: sobald es die 4. Ligen nicht mehr gibt
  var ARCH_TABS = [['saisons', 'Saisons'], ['rekorde', 'Rekorde'], ['titel', 'Titelsammler'], ['werdegang', 'Werdegänge'], ['frueher', 'Frühere Ligen']];
  function oldLeagues() { var cur = FR.current(FR.state); return FR.ALL_LEAGUES.filter(function (l) { return !cur.leagues[l.id] && UI.leagueLast(l.id) != null; }); }
  UI.pages.archiv = function (route) {
    var tab = route[1] || 'saisons';
    if (tab === 'saison') return UI.archivSeason(route);
    var head = '<div class="page-head"><h1>Archiv</h1><span class="sub">' + FR.state.seasons.length + (FR.state.seasons.length === 1 ? ' Saison' : ' Saisons') + '</span></div><div class="tabs">' +
      ARCH_TABS.filter(function (t) { return t[0] !== 'frueher' || oldLeagues().length; }).map(function (t) { return '<a href="#/archiv/' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    return head + (UI.archTabs[tab] || UI.archTabs.saisons)(route);
  };
  UI.archTabs = {};
  UI.archTabs.saisons = function () {
    var rows = FR.state.seasons.slice().reverse().map(function (s) {
      var closed = s.status === 'closed';
      var champ = closed ? FR.table(s, 'BL')[0].id : null;
      var dfb = FR.cupChampion(s.cups.dfb), dfl = s.cups.dfl ? FR.cupChampion(s.cups.dfl) : null;
      return '<tr><td class="l"><a href="#/archiv/saison/' + s.year + '"><b>' + s.name + '</b></a></td><td class="l">' + (closed ? 'abgeschlossen' : s.status === 'done' ? 'fertig gespielt' : 'läuft') + '</td><td class="l team">' + (champ ? UI.club(champ) : '–') + '</td><td class="l team">' + (dfb ? UI.club(dfb) : '–') + '</td><td class="l team">' + (dfl ? UI.club(dfl) : '–') + '</td><td><a class="btn small" href="#/archiv/saison/' + s.year + '">Tabellen</a></td></tr>';
    }).join('');
    return '<div class="card narrow w13"><div class="card-body flush"><table class="t"><thead><tr><th class="l">Saison</th><th class="l">Stand</th><th class="l">Deutscher Meister</th><th class="l">DFB-Pokalsieger</th><th class="l">DFL-Pokalsieger</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  };
  // Werdegänge: größte Aufstiege, tiefste Abstürze, die meisten Wechsel, am längsten in derselben Liga
  UI.archTabs.werdegang = function () {
    var C = FR.careers(), cur = FR.current(FR.state), TOP = 10;
    if (FR.state.seasons.length < 2) return '<div class="card"><div class="empty">Werdegänge gibt es ab dem ersten Saisonwechsel.</div></div>';
    var years = function (n) { return n + (n === 1 ? ' Jahr' : ' Jahre'); };
    var place = function (p, id) { return (p.lid ? UI.clLeague(p.lid, p.y) : '<span title="' + esc(FR.amName(id)) + '">Amateure</span>') + ' <span class="muted small">' + FR.seasonName(p.y) + '</span>'; };
    var today = function (id) { var l = FR.leagueOf(cur, id); return '<td class="l wg-now" data-sort="' + (l ? FR.ALL_LEAGUES.indexOf(FR.L[l]) : 99) + '">' + (FR.isGone(id) ? '<span class="muted">aufgelöst</span>' : l ? UI.clLeague(l, cur.year, esc(FR.L[l].short)) : '<span class="muted">Amateure</span>') + '</td>'; };
    // same: gleich gut wie der Zehnte; so viele passen nicht mehr in die Liste
    var box = function (title, note, head, list, row, same, extra) {
      var rest = list.length > TOP ? list.slice(TOP).filter(function (x) { return same(x, list[TOP - 1]); }).length : 0;
      return '<div class="card"><div class="card-head"><h2>' + title + '</h2><span class="note">' + note + '</span>' + (extra || '') + '</div><div class="card-body flush">' + (list.length ? '<table class="t wg-t"><thead><tr><th>#</th><th class="l">Verein</th>' + head + '</tr></thead><tbody>' +
        list.slice(0, TOP).map(function (x, i) { return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(x.id) + '</td>' + row(x) + '</tr>'; }).join('') + '</tbody></table>' +
        (rest ? '<p class="note wg-rest">Dazu ' + (rest === 1 ? 'ein weiterer Verein' : rest + ' weitere Vereine') + ' mit demselben Wert wie Platz ' + TOP + '.</p>' : '') : '<div class="empty">Noch keiner.</div>') + '</div></div>';
    };
    var way = function (x) { return '<td class="l">' + place(x.from, x.id) + '</td><td class="l">' + place(x.to, x.id) + '</td><td><b>' + x.n + '</b></td><td>' + x.years + '</td>' + today(x.id); };
    var wHead = '<th class="l">Von</th><th class="l">Nach</th><th title="So viele Ligen ging es insgesamt hinauf oder hinunter">Ligen</th><th title="In so vielen Jahren">Jahre</th><th class="l">Heute</th>', wSame = function (a, b) { return a.n === b.n && a.years === b.years; };
    var ls = FR.ALL_LEAGUES.filter(function (l) { return C.stays.some(function (x) { return x.lid === l.id; }); });
    var lid = ls.some(function (l) { return l.id === UI.opts.stayLid; }) ? UI.opts.stayLid : 'BL';
    var sel = '<span class="grow"></span><select class="field" data-act-change="stayLid" aria-label="Liga">' + ls.map(function (l) { return '<option value="' + l.id + '"' + (l.id === lid ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('') + '</select>';
    return '<div class="grid even wg">' +
      box('Größte Aufstiege', 'die meisten Ligen nach oben, je schneller, desto besser', wHead, C.climbs, way, wSame) +
      box('Tiefste Abstürze', 'die meisten Ligen nach unten, je schneller, desto tiefer', wHead, C.falls, way, wSame) +
      box('Auf und Ab', 'Aufstiege und Abstiege zusammen', '<th>Aufstiege</th><th>Abstiege</th><th>Gesamt</th><th class="l">Heute</th>', C.yoyo, function (x) { return '<td class="trend-up">' + x.up + '</td><td class="trend-down">' + x.down + '</td><td><b>' + x.n + '</b></td>' + today(x.id); }, function (a, b) { return a.n === b.n; }) +
      box('Am längsten dabei', 'ununterbrochen in derselben Liga', '<th class="l">Zeitraum</th><th>Am Stück</th><th class="l">Heute</th>', C.stays.filter(function (x) { return x.lid === lid; }), function (x) {
        return '<td class="l">' + (x.live && cur.leagues[x.lid] ? 'seit ' + UI.clLeague(x.lid, x.from, FR.seasonName(x.from)) : x.from === x.to ? UI.clLeague(x.lid, x.from, FR.seasonName(x.from)) : UI.clLeague(x.lid, x.from, FR.seasonName(x.from)) + ' bis ' + UI.clLeague(x.lid, x.to, FR.seasonName(x.to))) + '</td><td><b>' + years(x.n) + '</b></td>' + today(x.id);
      }, function (a, b) { return a.n === b.n; }, sel) + '</div>' +
      '<p class="note">Alle Saisons im Rechner, die laufende zählt bei „Am längsten dabei“ mit. Bei den Aufstiegen und Abstürzen steht je Verein seine beste oder schlechteste Strecke, erst ab zwei Ligen. Der Startplatz in der 4. Bundesliga nach der Übergangssaison ist weder Aufstieg noch Abstieg.</p>';
  };
  UI.actions.stayLid = function (el) { UI.opts.stayLid = el.value; UI.renderKeep(); };
  // Ligen, die es nicht mehr gibt, und die Relegation: Meister je Saison, Links zu Tabelle und Rekorden, alle Relegationsspiele
  UI.archTabs.frueher = function () {
    var old = oldLeagues();
    if (!old.length) return '<div class="card"><div class="empty">Noch gibt es alle Ligen.</div></div>';
    var link = function (l, y, tab, text) { return '<a class="btn small" href="#/liga/' + l.id + '/' + tab + '" data-year="' + y + '">' + text + '</a>'; };
    var cards = old.map(function (l) {
      var list = FR.state.seasons.filter(function (s) { return s.leagues[l.id]; }), last = list[list.length - 1], champs = FR.champions(l.id);
      return '<div class="card"><div class="card-head"><h2>' + UI.clLeague(l.id, last.year) + '</h2><span class="note">' + (list.length > 1 ? list[0].name + ' bis ' + last.name + ', ' + list.length + ' Saisons' : 'nur ' + last.name) + '</span></div><div class="card-body flush"><table class="t"><thead><tr><th class="l">Saison</th><th class="l">Meister</th><th class="l">Zweiter</th><th>Punkte</th></tr></thead><tbody>' +
        champs.map(function (c) { return '<tr><td class="l">' + UI.clLeague(l.id, c.y, c.name) + '</td><td class="l team"><b>' + UI.club(c.id) + '</b></td><td class="l team">' + UI.club(c.second) + '</td><td class="num"><b>' + c.pkt + '</b></td></tr>'; }).join('') +
        '</tbody></table></div><div class="card-body inline">' + link(l, last.year, 'tabelle/' + last.leagues[l.id].days.length, 'Letzte Tabelle') + link(l, last.year, 'ewig', 'Ewige Tabelle') + link(l, last.year, 'historie', 'Meister & Historie') + '<button class="btn small" data-act="recOpen" data-v="' + l.id + '">Rekorde</button></div></div>';
    }).join('');
    var rel = '';
    FR.state.seasons.slice().reverse().forEach(function (s) {
      FR.relTies(s).filter(function (e) { return FR.L[e[0]].level === 4; }).forEach(function (e) {
        var k = e[0], t = e[1], w = FR.tieWinner(t), x = t.ext || {}, hash = '#/liga/' + FR.RELEGATION[k][0] + '/relegation';
        var leg = function (m, extra) { return '<td class="pair">' + UI.pairing(m[0], m[1], m[2] == null ? '–:–' : m[2] + ':' + m[3], { short: true, extra: extra }) + '</td>'; };
        rel += '<tr><td class="l">' + UI.cl(s.name, hash, s.year) + '</td><td class="l muted">' + esc(FR.L[k].name).replace(/ /g, '&nbsp;') + '</td>' + leg(t.legs[0]) + leg(t.legs[1], x.ph != null ? x.ph + ':' + x.pa + ' i.E.' : x.nv ? 'n.V.' : '') + '<td class="l team">' + (w ? '<b>' + UI.club(w) + '</b>' : '–') + '</td></tr>';
      });
    });
    return '<p class="note">Diese Ligen und die Relegation zur 4. Liga gibt es nicht mehr. Alles aus ihren Saisons bleibt stehen, Neues kommt nicht dazu.</p><div class="grid even">' + cards + '</div>' +
      (rel ? '<div class="card" style="margin-top:16px"><div class="card-head"><h2>Relegation zur 4. Liga</h2><span class="note">Die Zweiten zweier Regionalligen in Hin- und Rückspiel</span></div><div class="card-body flush"><table class="t hist old-rel"><thead><tr><th class="l">Saison</th><th class="l">Liga</th><th class="c">Hinspiel</th><th class="c">Rückspiel</th><th class="l">Aufsteiger</th></tr></thead><tbody>' + rel + '</tbody></table></div></div>' : '');
  };
  UI.actions.recOpen = function (b) { UI.opts.recScope = b.getAttribute('data-v'); UI.go('#/archiv/rekorde'); };
  // Rückblick: die ganze Saison auf einer Seite. Oben je Liga eine Zeile, darunter Pokalsieger, Ansehen, Überraschungen und Spiele
  function seasonReview(s) {
    var R = FR.seasonReview(s), y = s.year, none = '<span class="muted">–</span>';
    var club = function (id, sub) { return '<a class="club rv-c" href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.shortName(id)) + '</span>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</a>'; };
    var clubs = function (list) { return list.map(function (m) { return club(m.id, m.via === 'Relegation' ? 'Relegation' : ''); }).join(''); };
    var line = function (html, cls) { return '<span class="rv-l' + (cls || '') + '">' + (html || none) + '</span>'; };
    var euro = R.euro && [['cl', 'CL'], ['el', 'EL'], ['ecl', 'ECL']].map(function (e) { return R.euro[e[0]].map(function (id) { return club(id, e[1]); }).join(''); }).join('');
    var rows = R.leagues.map(function (l) {
      var mid = l.lid === 'BL' ? euro : clubs(l.ups) + (l.start.length ? '<small class="muted">In die 4. Bundesliga:</small>' + clubs(l.start) : '');
      return '<tr><td class="l"><b>' + UI.clLeague(l.lid, y, esc(FR.L[l.lid].nav || FR.L[l.lid].name)) + '</b></td><td class="l">' + line(l.champ && club(l.champ, l.pkt + ' Pkt.'), ' champ') + '</td><td class="l">' + line(mid) + '</td><td class="l">' + line(clubs(l.downs)) + '</td></tr>';
    }).join('') + (R.am.length ? '<tr><td class="l"><b>Amateurligen</b></td><td class="l" colspan="3">' + line('<small class="muted">Neu dabei:</small>' + R.am.map(function (m) { return club(m.id, FR.L[m.to].short); }).join('')) + '</td></tr>' : '');
    var box = function (title, note, body) { return '<div class="card"><div class="card-head"><h2>' + title + '</h2>' + (note ? '<span class="note">' + note + '</span>' : '') + '</div><div class="card-body flush">' + body + '</div></div>'; };
    var empty = function (t) { return '<div class="empty">' + t + '</div>'; };
    // Pokale: DFB und DFL mit Endspiel, die Landespokale nur mit Sieger
    var big = ['dfb', 'dfl'].map(function (k) { return FR.cupByKey(s, k); }).filter(Boolean).map(function (c) {
      var w = FR.cupChampion(c), t = w && c.rounds[c.rounds.length - 1].ties[0], sc = w && UI.splitScore(FR.cupScore(t));
      return '<div class="rv-fin"><small>' + UI.cl(esc(c.name), UI.cupHash(c.key, y), y) + '</small>' + (w ? UI.pairing(t.h, t.a, sc[0], { extra: sc[1], short: true, me: w }) : '<span class="muted">läuft noch</span>') + '</div>';
    }).join('');
    var land = FR.cupList(s).filter(FR.isLand).sort(function (a, b) { return a.key.localeCompare(b.key, 'de'); }).map(function (c) { var w = FR.cupChampion(c); return '<div><small title="' + esc(c.key) + '">' + UI.cl(FR.STATE_CODE[c.key], UI.cupHash(c.key, y), y) + '</small>' + (w ? club(w) : none) + '</div>'; }).join('');
    var games = function (list, n) {
      return list.length ? '<table class="t rec-t rv-t"><tbody>' + list.slice(0, n).map(function (m) {
        var extra = m.ph != null ? m.ph + ':' + m.pa + ' i.E.' : m.nv ? 'n.V.' : '', comp = m.c === 'LP' ? 'Landespokal ' + FR.STATE_CODE[m.ck] : m.c === 'L' ? FR.L[m.lid].nav || FR.L[m.lid].name : FR.compLabel(m);
        return '<tr><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag, { extra: extra, short: true }) + '</td><td class="l muted small rec-i">' + UI.cl(esc(comp) + '<br>' + (m.md ? m.md + '. Spieltag' : esc(m.rd)), UI.matchHash(m), m.y) + '</td></tr>';
      }).join('') + '</tbody></table>' : empty('Noch nichts.');
    };
    var rep = function (list, cls) { return '<div>' + list.slice(0, 4).map(function (x) { return '<div class="rv-r">' + club(x.id) + '<b class="' + cls + '" title="Ansehen danach: ' + FR.fmt(x.a) + '">' + FR.signed(x.d) + '</b></div>'; }).join('') + '</div>'; };
    return (R.all ? '' : '<p class="note">Die Saison läuft noch. Auf- und Absteiger, Europapokal und Ansehen stehen hier, sobald alles gespielt ist.</p>') +
      '<div class="card"><div class="card-body flush"><table class="t nosort rv-lg"><colgroup><col style="width:210px"><col style="width:270px"><col style="width:36%"><col></colgroup><thead><tr><th class="l">Liga</th><th class="l">Meister</th><th class="l">Europapokal, weitere Aufsteiger</th><th class="l">Absteiger</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="grid rv-low">' + box('Pokalsieger', '', big + '<div class="rv-land">' + land + '</div>') +
      box('Ansehen + / −', '', R.up.length ? '<div class="rv-rep">' + rep(R.up, 'trend-up') + rep(R.down, 'trend-down') + '</div>' : empty('Steht nach dem letzten Spiel fest.')) +
      box('Überraschungen', R.upsets.length ? R.upsets.length + ' im DFB- und DFL-Pokal' : 'DFB- und DFL-Pokal', R.upsets.length ? games(R.upsets.map(function (x) { return x.m; }), 6) : empty(R.all ? 'In dieser Saison gab es keine.' : 'Bisher keine.')) +
      box('Höchste Siege', 'aus allen ' + FR.fmt(R.games) + ' Spielen', games(R.wins, 3) + (R.goals.length ? '<h2 class="rv-h">Torreich und eng <span class="note">meiste Tore bei höchstens 2 Toren Unterschied</span></h2>' + games(R.goals, 2) : '')) + '</div>';
  }
  UI.archivSeason = function (route) {
    var y = +route[2];
    var s = FR.state.seasons.filter(function (x) { return x.year === y; })[0] || FR.current(FR.state);
    var review = !route[3], lid = UI.leagueIn(s, FR.L[route[3]] ? route[3] : 'BL'), i = FR.state.seasons.indexOf(s);
    // Pfeile zur Saison davor und danach, der Reiter bleibt
    var step = function (d) { var x = FR.state.seasons[i + d], t = d < 0 ? '‹' : '›'; return x ? '<a class="btn" href="#/archiv/saison/' + x.year + (review ? '' : '/' + lid) + '" title="Saison ' + x.name + '">' + t + '</a>' : '<button class="btn" disabled>' + t + '</button>'; };
    var head = '<div class="page-head"><h1>Saison ' + s.name + '</h1><span class="grow"></span>' + step(-1) + step(1) + '<a class="btn" href="#/archiv">Alle Saisons</a></div>';
    var tabs = '<div class="tabs"><a href="#/archiv/saison/' + s.year + '" class="' + (review ? 'on' : '') + '">Rückblick</a>' + FR.leaguesOf(s).map(function (l) { return '<a href="#/archiv/saison/' + s.year + '/' + l.id + '" class="' + (!review && l.id === lid ? 'on' : '') + '">' + esc(l.short) + '</a>'; }).join('') + '</div>';
    if (review) return head + tabs + seasonReview(s);
    var plan = FR.transitionPlan(s);
    var moves = plan.moves.filter(function (m) { return m.from === lid || m.to === lid; });
    var mv = '<div class="card"><div class="card-head"><h3>Wechsel</h3></div><div class="card-body">' + (moves.length ? moves.map(function (m) {
      var inn = m.to === lid;
      return '<div style="padding:3px 0" class="inline"><span class="' + (inn ? 'trend-up' : 'trend-down') + '">' + (inn ? '→ neu' : m.type === 'up' ? '▲' : '▼') + '</span>' + UI.club(m.id) + '<span class="muted">' + esc(inn ? 'aus ' + (m.from === 'AM' ? FR.amName(m.id) : FR.L[m.from].name) : (m.to === 'AM' || !m.to ? FR.amName(m.id) : FR.L[m.to].name)) + (m.via && m.via.indexOf('Amateurliga') !== 0 ? ' · ' + esc(m.via) : '') + '</span></div>';
    }).join('') : '<span class="muted">–</span>') + plan.start.filter(function (m) { return m.from === lid; }).map(function (m) { return '<div style="padding:3px 0" class="inline"><span class="muted">●</span>' + UI.club(m.id) + '<span class="muted">Startplatz in der 4. Bundesliga</span></div>'; }).join('') + (s.status !== 'closed' ? '<p class="note">Vorläufig, die Saison ist noch nicht abgeschlossen.</p>' : '') + '</div></div>';
    var cups = FR.cupList(s).map(function (c) { var w = FR.cupChampion(c); return '<div style="padding:3px 0" class="inline"><span class="muted" style="width:220px">' + UI.cl(esc(c.name), UI.cupHash(c.key, s.year), s.year) + '</span>' + (w ? UI.club(w) : '<span class="muted">offen</span>') + '</div>'; }).join('');
    return head + tabs +
      '<div class="grid cols-2"><div class="card"><div class="card-head"><h2>' + UI.clLeague(lid, s.year) + '</h2></div><div class="card-body flush">' + UI.table(s, lid, FR.table(s, lid), {}) + '</div>' + UI.legendFor(lid, '', s) + '</div>' +
      '<div class="grid" style="align-content:start">' + mv + '<div class="card"><div class="card-head"><h3>Pokalsieger</h3></div><div class="card-body">' + cups + '</div></div></div></div>';
  };
  // Reiter „Überraschungen“ (DFB-Pokal und DFL-Pokal): links die größten aus allen Saisons, rechts alle aus der gewählten Saison
  // (blättern mit den Pfeilen) und darunter, wer es am häufigsten schafft
  UI.cupUpsets = function (key, season) {
    var U = FR.upsets(key === 'dfl' ? 'DFL' : 'DFB'), val = function (v) { return v.toLocaleString('de-DE', { minimumFractionDigits: 1 }); };
    var card = function (title, note, body, empty) { return '<div class="card"><div class="card-head"><h2>' + title + '</h2>' + note + '</div><div class="card-body flush">' + (body || '<div class="empty">' + (empty || 'Noch nichts.') + '</div>') + '</div></div>'; };
    var info = function (x, one) { return UI.cl((one ? '' : FR.seasonName(x.m.y) + ' · ') + esc(x.m.rd), UI.matchHash(x.m), x.m.y); };
    // unter jedem Verein seine Liga und sein Ansehen zu Beginn der Saison
    var line = function (l, r) { return [(l ? esc(FR.L[l].name) : 'Amateure') + ' · Ansehen ' + FR.fmt(r)]; };
    var games = function (list, one) {
      return list.length && '<table class="t rec-t up-t"><colgroup><col style="width:44px"><col><col style="width:' + (one ? 110 : 165) + 'px"><col style="width:52px"><col style="width:64px"></colgroup><thead><tr><th></th><th></th><th></th><th title="So viele Ligen spielt der Sieger tiefer">Ligen</th><th>Wert</th></tr></thead><tbody>' + list.map(function (x, i) {
        var m = x.m, extra = m.ph != null ? m.ph + ':' + m.pa + ' i.E.' : m.nv ? 'n.V.' : '', ls = {};
        ls[x.win] = line(x.lw, x.rw); ls[x.lose] = line(x.ll, x.rl);
        return '<tr><td class="pos">' + (i + 1) + '.</td><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag, { extra: extra, lines: ls }) + '</td><td class="l muted small">' + info(x, one) + '</td><td>' + x.d + '</td><td><b>' + val(x.v) + '</b></td></tr>';
      }).join('') + '</tbody></table>';
    };
    var now = U.list.filter(function (x) { return x.m.y === season.year; });
    // rechts so viele Vereine, dass beide Spalten etwa gleich lang werden
    var most = U.clubs.slice(0, Math.max(4, Math.min(15, Math.floor((605 - 47.6 * Math.max(1, now.length)) / 37.2))));
    var clubs = most.length && '<table class="t rec-t up-c"><colgroup><col style="width:44px"><col><col style="width:46%"><col style="width:76px"></colgroup><thead><tr><th></th><th class="l">Verein</th><th class="l">Größte</th><th>Anzahl</th></tr></thead><tbody>' + most.map(function (c, i) {
      return '<tr><td class="pos">' + (i + 1) + '.</td><td class="l team">' + UI.club(c.id) + '</td><td class="l small">gegen ' + esc(FR.shortName(c.best.lose)) + ' <span class="muted">' + info(c.best) + '</span></td><td><b>' + c.n + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    return '<p class="note">Der Sieger spielt mindestens eine Liga tiefer. Der Wert sind die Ligen dazwischen plus ein Zuschlag fürs Ansehen: +1, wenn der Verlierer zehnmal so viel hat, höchstens +2; hat der Sieger mehr, wird es weniger. Es zählt ab einem Wert von 2.</p>' +
      '<div class="grid cols-2 cup-rec">' + card('Größte Überraschungen', '<span class="note">alle Saisons, ' + U.list.length + ' Spiele</span>', games(U.list.slice(0, 15))) +
      '<div class="grid up-r">' + card('Saison ' + season.name, '<span class="note">' + (now.length === 1 ? '1 Überraschung' : now.length ? now.length + ' Überraschungen' : '') + '</span><span class="grow"></span>' + UI.seasonBtns('btn small'), games(now, true), season === FR.current(FR.state) ? 'In dieser Saison noch keine.' : 'In dieser Saison gab es keine.') +
      card('Meiste Überraschungen', '<span class="note">alle Saisons</span>', clubs) + '</div></div>';
  };
  // Karten mit den Rekorden eines Wettbewerbs (Archiv und Pokalseiten)
  UI.recordBody = function (scope, r, full) {
    // je Karte nur der Rekord selbst; ein Klick klappt die Top 10 auf. full (Pokalseite): Top 10 immer offen
    var card = function (title, body) { return full ? '<div class="card"><div class="card-head"><h2>' + title + '</h2></div><div class="card-body flush">' + body + '</div></div>' : '<div class="rec-card" data-act="recToggle" title="Top 10 zeigen"><h3>' + title + '</h3><div class="rec-b">' + body + '</div><span class="muted small rec-more">Top 10 ›</span></div>'; };
    var empty = '<div class="empty">Noch nichts.</div>';
    var games = function (title, list, val) {
      return card(title, list.length ? '<table class="t rec-t"><tbody>' + list.map(function (m, i) {
        var extra = m.ph != null ? m.ph + ':' + m.pa + ' i.E.' : m.nv ? 'n.V.' : '';
        return '<tr><td class="pos">' + (i + 1) + '.</td><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag, { extra: extra }) + '</td><td class="l muted small rec-i">' + UI.cl(FR.seasonName(m.y) + ' · ' + esc(m.rd), UI.matchHash(m), m.y) + '</td><td class="num"><b>' + val(m) + '</b></td></tr>';
      }).join('') + '</tbody></table>' : empty);
    };
    var seasonCard = function (title, list, key, unit) {
      return card(title, list.length ? '<table class="t rec-t"><tbody>' + list.map(function (x, i) {
        return '<tr><td class="pos">' + (i + 1) + '.</td><td class="l team">' + UI.club(x.id) + '</td><td class="l muted small rec-i">' + UI.cl(x.name + ' · ' + x.pl + '. Platz', UI.leagueHash(scope, x.name), x.name) + '</td><td class="num"><b>' + x[key] + '</b> <span class="muted small">' + unit + '</span></td></tr>';
      }).join('') + '</tbody></table>' : empty);
    };
    var runCard = function (title, list) {
      return card(title, list.length ? '<table class="t rec-t"><tbody>' + list.map(function (x, i) {
        var span = FR.seasonName(x.from.y) + ', ' + x.from.md + '. Sp. bis ' + (x.to.y !== x.from.y ? FR.seasonName(x.to.y) + ', ' : '') + x.to.md + '. Sp.';
        return '<tr><td class="pos">' + (i + 1) + '.</td><td class="l team">' + UI.club(x.id) + (x.live ? ' <span class="comp-tag live">läuft</span>' : '') + '</td><td class="l muted small rec-i">' + UI.cl(span, UI.leagueHash(scope, x.to.y, x.to.md), x.to.y) + '</td><td class="num"><b>' + x.n + '</b> <span class="muted small">Spiele</span></td></tr>';
      }).join('') + '</tbody></table>' : empty);
    };
    var diff = function (m) { return '+' + Math.abs(m.hg - m.ag); };
    var tore = function (m) { return (m.hg + m.ag) + ' Tore'; };
    var body;
    if (!r.cup) {
      body = '<div class="card rec-list">' +
        games('Höchster Sieg / höchste Niederlage', r.wins, diff) + games('Torreichstes Spiel', r.goals, tore) +
        seasonCard('Meiste Punkte', r.mostPts, 'pkt', 'Pkt.') + seasonCard('Wenigste Punkte', r.fewestPts, 'pkt', 'Pkt.') +
        seasonCard('Meiste Tore', r.mostGoals, 'tg', 'Tore') + seasonCard('Wenigste Tore', r.fewestGoals, 'tg', 'Tore') +
        seasonCard('Meiste Siege', r.mostWins, 's', 'Siege') + seasonCard('Wenigste Siege', r.fewestWins, 's', 'Siege') +
        seasonCard('Meiste Niederlagen', r.mostLosses, 'n', 'Niederl.') + seasonCard('Wenigste Niederlagen', r.fewestLosses, 'n', 'Niederl.') +
        runCard('Längste Siegesserie', r.runs.S) + runCard('Längste Unentschiedenserie', r.runs.U) +
        runCard('Längste Niederlagenserie', r.runs.N) + runCard('Längste Serie ohne Niederlage', r.runs.unb) + '</div>';
    } else {
      var key = scope === 'DFB' ? 'dfb' : scope === 'DFL' ? 'dfl' : scope.slice(3);
      var counts = UI.cupCounts(key), hasReal = counts.some(function (x) { return x.real > 0; });
      var tally = function (title, fn, cols) {
        var rows = counts.filter(function (x) { return fn(x)[2] > 0; }).sort(function (a, b) { var x = fn(a), y = fn(b); return y[2] - x[2] || y[0] - x[0] || a.name.localeCompare(b.name, 'de'); }).slice(0, 10);
        return card(title, rows.length ? '<table class="t rec-t tally"><thead><tr><th></th><th class="l">Verein</th>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (x, i) {
          var v = fn(x);
          return '<tr><td class="pos">' + (i + 1) + '.</td><td class="l team">' + (x.id ? UI.club(x.id) : UI.realClub(x.name, '')) + '</td>' + (cols.length > 1 ? '<td>' + (v[0] || '') + '</td><td>' + (v[1] || '') + '</td>' : '') + '<td class="num"><b>' + v[2] + '</b></td></tr>';
        }).join('') + '</tbody></table>' : empty);
      };
      body = '<div class="' + (full ? 'grid cols-2 cup-rec' : 'card rec-list') + '">' +
        tally('Meiste Pokalsiege', function (x) { return [x.calc, x.real, x.calc + x.real]; }, hasReal ? ['Rechner', 'Real', 'Gesamt'] : ['Titel']) +
        tally('Meiste Finalteilnahmen', function (x) { return [x.finCalc, x.finReal, x.finCalc + x.finReal]; }, hasReal ? ['Rechner', 'Real', 'Gesamt'] : ['Endspiele']) +
        games('Höchster Sieg', r.wins, diff) + games('Torreichstes Spiel', r.goals, tore) + '</div>' +
        '<p class="note">Eine Finalteilnahme zählt bei Sieg und Niederlage. ' + (key === 'dfb' ? 'Real: DFB-Pokal seit 1935 und FDGB-Pokal (DDR). ' : hasReal ? ((FR.REAL().landfin[key] || []).some(function (f) { return !f[4] && !f[7]; }) ? 'Real ist von manchen Jahren nur der Sieger bekannt; diese Verlierer fehlen. ' : '') : '') + 'Bei Elfmeterschießen zählt das Ergebnis nach Verlängerung.</p>';
    }
    return body;
  };
  // Reiter „Rekorde“ eines Pokals: Top 10 über alle Saisons
  UI.cupRecords = function (key) {
    var scope = key === 'dfb' ? 'DFB' : key === 'dfl' ? 'DFL' : 'LP:' + key, r = FR.records(scope, 10);
    return '<p class="note">Über alle Saisons im Rechner, ' + FR.fmt(r.games) + ' Spiele ausgewertet.</p>' + UI.recordBody(scope, r, true);
  };
  // Rekorde je Wettbewerb: jede Liga und jeder Pokal für sich
  UI.archTabs.rekorde = function () {
    var states = Object.keys(FR.current(FR.state).cups.land || {}).sort(function (a, b) { return a.localeCompare(b, 'de'); });
    var valid = function (sc) { return FR.L[sc] || sc === 'DFB' || sc === 'DFL' || (/^LP:/.test(sc) && states.indexOf(sc.slice(3)) >= 0); };
    var scope = valid(UI.opts.recScope) ? UI.opts.recScope : 'BL';
    var r = FR.records(scope, 10);
    var grp = function (label, list) { return '<optgroup label="' + label + '">' + list.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === scope ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</optgroup>'; };
    var sel = '<select class="field" data-act-change="recScope">' + grp('Ligen', FR.leaguesOf(FR.current(FR.state)).map(function (l) { return [l.id, l.name]; })) + (oldLeagues().length ? grp('Frühere Ligen', oldLeagues().map(function (l) { return [l.id, l.name]; })) : '') + grp('Pokale', [['DFB', 'DFB-Pokal'], ['DFL', 'DFL-Pokal']]) +
      grp('Landespokale', states.map(function (st) { return ['LP:' + st, 'Landespokal ' + st]; })) + '</select>';
    return '<div class="inline" style="margin-bottom:12px">' + sel + '<span class="note">' + (r.cup ? r.games + ' Pokalspiele ausgewertet.' : r.games + ' Spiele ausgewertet, Saisonwerte aus ' + FR.fmt(r.years) + ' fertig gespielten Saisons. Serien laufen über das Saisonende weiter, solange der Verein in der Liga bleibt.') + '</span></div>' + UI.recordBody(scope, r);
  };
  UI.actions.recToggle = function (el, e) {
    if (e && e.target.closest && e.target.closest('a')) { location.hash = e.target.closest('a').getAttribute('href'); return; }
    el.classList.toggle('open');
    var m = el.querySelector('.rec-more'); if (m) m.textContent = el.classList.contains('open') ? 'Nur Rekord ‹' : 'Top 10 ›';
  };
  UI.actions.recScope = function (el) { UI.opts.recScope = el.value; UI.render(); };
  // Titelsammler: Deutscher Meister (Bundesliga mit allen Meistern seit 1903, DDR, Rechner), Deutscher Pokal (DFB, FDGB, Rechner),
  // Landespokal (real, Rechner). Auf der Vereinsseite bleiben DDR und FDGB getrennt.
  UI.archTabs.titel = function () {
    var scope = UI.opts.titelScope || 'alle';
    var all = FR.titleSplit().map(function (t) {
      var r = t.real, c = t.calc;
      t.sortAll = [r.dm + r.ddr + c.bl, r.dfb + r.fdgb + c.dfb, c.dfl, r.land + c.land];
      t.sortCalc = [c.bl, c.dfb, c.dfl, c.land];
      return t;
    });
    var key = scope === 'alle' ? 'sortAll' : 'sortCalc';
    var list = all.filter(function (t) { return t[key].some(function (x) { return x > 0; }); }).sort(function (a, b) {
      var x = a[key], y = b[key];
      return (y[0] + y[1]) - (x[0] + x[1]) || y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || y[3] - x[3] || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de');
    });
    var sw = '<div class="inline" style="margin-bottom:12px">' + UI.seg('titelScope', [['alle', 'Sortiert nach allen Titeln'], ['rechner', 'Sortiert nach Titeln im Rechner']], scope) +
      '<span class="note">Bundesliga: alle Deutschen Meister seit 1903, ab 1963 die Bundesliga. DDR: DDR-Meister 1950–1991. DFB: DFB-Pokal seit 1935 mit Tschammerpokal. FDGB: FDGB-Pokal. Rechner: jede abgeschlossene Saison.</span></div>';
    if (!list.length) return sw + '<div class="card"><div class="empty">Noch keine Titel vergeben.</div></div>';
    var n = function (v, cls) { return '<td class="' + cls + '">' + (v || '<span class="nil">–</span>') + '</td>'; };
    var head = '<tr class="grp"><th colspan="2"></th><th colspan="3" class="g">Deutscher Meister</th><th colspan="3" class="g">Deutscher Pokal</th><th class="g">DFL-Pokal</th><th colspan="2" class="g">Landespokal</th></tr>' +
      '<tr><th>#</th><th class="l">Verein</th><th class="tr" title="Deutsche Meister seit 1903, ab 1963 Bundesliga">Bundesliga</th><th class="tr">DDR</th><th class="tr tcr">Rechner</th>' +
      '<th class="tr">DFB</th><th class="tr">FDGB</th><th class="tr tcr">Rechner</th><th class="tr tcr">Rechner</th><th class="tr">Real</th><th class="tr tcr">Rechner</th></tr>';
    var body = list.slice(0, 500).map(function (t, i) {
      var r = t.real, c = t.calc;
      return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(t.id) + '</td>' +
        n(r.dm, 'tr') + n(r.ddr, 'tr') + n(c.bl, 'tr tcr') + n(r.dfb, 'tr') + n(r.fdgb, 'tr') + n(c.dfb, 'tr tcr') + n(c.dfl, 'tr tcr') + n(r.land, 'tr') + n(c.land, 'tr tcr') + '</tr>';
    }).join('');
    return sw + '<div class="card narrow w13"><div class="card-body flush"><table class="t titel-t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div></div>';
  };

  // ---------- Ansehen ----------
  // ---------- Ansehen ----------
  var REP_TABS = [['', 'Rangliste'], ['aenderung', 'Ansehen + / −'], ['ligen', 'Ligen'], ['erklaerung', 'So entsteht das Ansehen']];
  UI.REP_COLORS = { liga: '#2f6db3', euro: '#1f9d6b', dfb: '#ff7a00', dfl: '#d6336c', land: '#e0a800', titel: '#8e44ad' };
  UI.pages.ansehen = function (route) {
    var tab = ['ligen', 'aenderung', 'erklaerung'].indexOf(route[1]) >= 0 ? route[1] : '';
    // immer die oben gewählte Saison
    var season = UI.viewSeason(), byPl = tab === 'aenderung' && UI.opts.repBy === 'platz', f = UI.opts.repFilter || '', st = UI.opts.repState || '';
    // L4: beide 4. Ligen zusammen, das Gegenstück zur 4. Bundesliga in den Jahren davor
    if (UI.leaguePair(season, f)) f = 'L4'; else if (f === 'L4') f = season.leagues.BL4 ? 'BL4' : 'L4'; else if (FR.L[f]) f = UI.leagueIn(season, f);
    if (f === 'ALLE' && !byPl) f = '';
    var opts = [['', byPl && !st ? 'Top 300' : byPl || st ? 'Alle Ligen' : 'Alle Vereine']].concat([].concat.apply([], FR.leaguesOf(season).map(function (l) { return (l.id === UI.PAIR[0] ? [['L4', 'Beide 4. Ligen']] : []).concat([[l.id, l.name]]); }))).concat([['AM', 'Amateurligen']]).concat(byPl ? [['ALLE', 'Alle Vereine']] : []);
    var tools = tab === 'erklaerung' || tab === 'ligen' ? '' : '<input class="field" placeholder="Verein suchen" data-filter="rep" style="width:220px"><select class="field" data-act-change="repFilter">' +
      opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === f ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<select class="field" data-act-change="repState" aria-label="Bundesland"><option value="">Alle Bundesländer</option>' + FR.STATES.map(function (s) { return '<option' + (s === st ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>';
    return '<div class="page-head"><h1>Ansehen</h1><span class="sub">Stand zu Beginn der Saison ' + season.name + '</span><span class="grow"></span>' + tools + '</div>' +
      '<div class="tabs">' + REP_TABS.map(function (t) { return '<a href="#/ansehen' + (t[0] ? '/' + t[0] : '') + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>' +
      (tab === 'aenderung' ? repChanges(season, f, st) : tab === 'ligen' ? repLeagues(season) : tab ? repExplain(season) : repRanking(season, f, st));
  };
  // Gewinner und Verlierer beim Ansehen. Zwei Ansichten: die Änderung durch die letzte Saison und der Zwischenstand für die
  // nächste (als wäre die laufende Saison mit den jetzigen Tabellen und Pokalständen zu Ende). Ohne Auswahl: ist die Saison
  // fertig gespielt, die nächste, sonst die letzte.
  UI.repMode = function (season) {
    return UI.opts.repWhen || (season.status === 'closed' || FR.progress(season).done ? 'next' : 'last');
  };
  UI.repSwitch = function (season) {
    var m = UI.repMode(season);
    return '<span class="seg">' + [['last', 'Zu ' + season.name, 'Änderung durch die Saison ' + FR.seasonName(season.year - 1)], ['next', (season.status === 'closed' ? 'Zu ' : 'Ausblick ') + FR.seasonName(season.year + 1), season.status === 'closed' ? 'Änderung durch die Saison ' + season.name : 'So sähe das Ansehen aus, wenn die Saison jetzt so enden würde']].map(function (x) {
      return '<button data-act="repWhen" data-v="' + x[0] + '" class="' + (m === x[0] ? 'on' : '') + '" aria-pressed="' + (m === x[0]) + '" title="' + x[2] + '">' + x[1] + '</button>'; }).join('') + '</span>';
  };
  UI.actions.repWhen = function (b) { UI.opts.repWhen = b.getAttribute('data-v'); UI.renderKeep(); };
  UI.repChanges = function (season) {
    var next = UI.repMode(season) === 'next', p = FR.progress(season), done = season.status === 'closed' || p.done;
    if (next && !done && !p.leagues && !p.cups.played) return { all: [], up: [], down: [], empty: true, when: 'Stand jetzt' };
    var before = FR.ansehenAt(next ? season.year : season.year - 1), after = next ? FR.ansehenPreview(season) : FR.ansehenAt(season.year);
    var diffs = FR.TEAM_LIST.map(function (t) { return { id: t.id, b: before[t.id] || 0, a: after[t.id] || 0, d: Math.round((after[t.id] || 0) - (before[t.id] || 0)) }; });
    return { all: diffs, up: diffs.filter(function (x) { return x.d > 0; }).sort(function (a, b) { return b.d - a.d || b.a - a.a; }), down: diffs.filter(function (x) { return x.d < 0; }).sort(function (a, b) { return a.d - b.d || b.a - a.a; }),
      live: next && !done, pct: p.leaguesTotal ? Math.floor(100 * p.leagues / p.leaguesTotal) : 0,
      when: next ? (done ? 'mit dem Start von ' + FR.seasonName(season.year + 1) : 'Stand jetzt') : 'durch die Saison ' + FR.seasonName(season.year - 1) };
  };
  UI.actions.repBy = function (b) { UI.opts.repBy = b.getAttribute('data-v'); UI.renderKeep(); };
  // Dieselben zwei Stände nach Plätzen: wer hat wie viele Plätze gewonnen oder verloren (Reihenfolge wie in der Rangliste).
  // Ohne Auswahl nur, wer vorher oder jetzt unter den ersten 300 ist; weit unten springen Vereine schnell um Hunderte Plätze
  function repPlaces(x, f) {
    var ranks = function (k) {
      var m = {};
      x.all.slice().sort(function (a, b) { return b[k] - a[k] || FR.nameOf(a.id).localeCompare(FR.nameOf(b.id), 'de'); }).forEach(function (r, i) { m[r.id] = i + 1; });
      return m;
    };
    var b = ranks('b'), a = ranks('a');
    var list = x.all.filter(function (r) { return (r.b > 0 || r.a > 0) && (f || b[r.id] <= 300 || a[r.id] <= 300); })
      .map(function (r) { return { id: r.id, rb: b[r.id], ra: a[r.id], d: b[r.id] - a[r.id], a: r.a }; });
    return { up: list.filter(function (r) { return r.d > 0; }).sort(function (p, q) { return q.d - p.d || p.ra - q.ra; }), down: list.filter(function (r) { return r.d < 0; }).sort(function (p, q) { return p.d - q.d || p.ra - q.ra; }) };
  }
  function inFilter(lid, f) { return f === 'AM' ? !lid : f === 'L4' ? !!lid && FR.L[lid].level === 4 : lid === f; }
  function repChanges(season, f, st) {
    var x = UI.repChanges(season), places = UI.opts.repBy === 'platz';
    if (places && !x.empty) { var pl = repPlaces(x, f || st); x.up = pl.up; x.down = pl.down; }
    if (f === 'ALLE') f = '';
    var half = function (title, cls, list) {
      list.forEach(function (r, i) { r.pl = i + 1; });
      list = list.filter(function (r) { var l = FR.leagueOf(season, r.id); return (!f || inFilter(l, f)) && (!st || FR.team(r.id).bl === st); });
      return '<div class="card"><div class="card-head"><h2 class="' + cls + '">' + title + '</h2><span class="muted">' + FR.fmt(list.length) + '</span><span class="grow"></span><span class="note">' + x.when + '</span></div><div class="card-body flush">' +
        (list.length ? '<table class="t rep-ch"><thead><tr><th>#</th><th class="l">Verein</th><th class="l">Liga</th>' + (places ? '<th title="Platz in der Rangliste vorher">Platz vorher</th><th title="' + (x.live ? 'Platz in der Rangliste, Stand jetzt' : 'Platz in der Rangliste danach') + '">Platz jetzt</th><th>Plätze</th>' : '<th>Vorher</th><th>Nachher</th><th>Änderung</th>') + '</tr></thead><tbody>' + list.map(function (r) {
          var lid = FR.leagueOf(season, r.id);
          return '<tr data-name="' + esc(FR.nameOf(r.id).toLowerCase()) + '"><td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + '</td><td class="l muted">' + UI.clLeague(lid, season.year, '', esc(FR.amName(r.id))) + '</td>' + (places ? '<td class="num">' + FR.fmt(r.rb) + '</td><td class="num"><b>' + FR.fmt(r.ra) + '</b></td><td class="num ' + cls + '" data-sort="' + r.d + '"><b>' + (r.d > 0 ? '▲ ' : '▼ ') + FR.fmt(Math.abs(r.d)) + '</b></td></tr>' : '<td data-sort="' + Math.round(r.b) + '">' + FR.fmt(r.b) + '</td><td data-sort="' + Math.round(r.a) + '">' + FR.fmt(r.a) + '</td><td class="' + cls + '" data-sort="' + r.d + '"><b>' + (r.d > 0 ? '+' : '−') + FR.fmt(Math.abs(r.d)) + '</b></td></tr>');
        }).join('') + '</tbody></table>' : '<div class="empty">Keine Vereine.</div>') + '</div></div>';
    };
    var by = '<span class="seg">' + [['', 'Nach Ansehen'], ['platz', 'Nach Plätzen']].map(function (o) { var on = (o[0] === 'platz') === places; return '<button data-act="repBy" data-v="' + o[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</span>';
    var bar = '<div class="rep-when">' + UI.repSwitch(season) + by + '<span class="note">' + (x.live ? 'Zwischenstand nach ' + x.pct + ' % der Ligaspiele: so sähe es aus, wenn die Saison mit den jetzigen Tabellen und Pokalständen enden würde. Ändert sich mit jedem Ergebnis.' : '') + '</span></div>';
    if (x.empty) return bar + '<div class="card"><div class="empty">In der Saison ' + season.name + ' ist noch nichts gespielt. Mit den ersten Ergebnissen steht hier der Ausblick auf ' + FR.seasonName(season.year + 1) + '.</div></div>';
    return bar + '<div class="grid rep-ch-grid">' + half(places ? '▲ Plätze gutgemacht' : '▲ Gewinner', 'trend-up', x.up) + half(places ? '▼ Plätze verloren' : '▼ Verlierer', 'trend-down', x.down) + '</div>';
  }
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
  function repRanking(season, f, st) {
    var now = FR.ansehenRanking(season.year), parts = FR.ansehenParts(season.year), prev = UI.prevRanking(season);
    var rows = now.filter(function (r) {
      if (st && FR.team(r.id).bl !== st) return false;
      return !f || inFilter(FR.leagueOf(season, r.id), f);
    });
    var cell = function (v) { v = Math.round(v || 0); return '<td class="num part" data-sort="' + v + '">' + (v ? FR.fmt(v) : '<span class="muted">–</span>') + '</td>'; };
    var body = rows.map(function (r) {
      var p = prev[r.id], pt = parts[r.id] || {}, lid = FR.leagueOf(season, r.id), dv = p ? Math.round(r.v - p.v) : 0;
      return '<tr data-name="' + esc(FR.nameOf(r.id).toLowerCase()) + '"><td class="pos rkpos" data-sort="' + r.rank + '"><span class="rkn">' + r.rank + '</span>' + (UI.rankMove(r, p) || '<small class="rk"></small>') + '</td>' +
        '<td class="l team" data-sort="' + esc(FR.nameOf(r.id)) + '">' + UI.club2(r.id, FR.team(r.id).bl) + '</td>' +
        '<td class="l muted">' + UI.clLeague(lid, season.year, '', esc(FR.amName(r.id))) + '</td>' +
        FR.ANSEHEN_PARTS.map(function (k) { return cell(pt[k[0]]); }).join('') +
        '<td class="num rkval" data-sort="' + Math.round(r.v) + '"><b>' + FR.fmt(r.v) + '</b>' + (p ? '<small class="' + (dv > 0 ? 'up' : dv < 0 ? 'down' : 'muted') + '" title="Änderung zur Vorsaison">' + (dv > 0 ? '+' : dv < 0 ? '−' : '±') + FR.fmt(Math.abs(dv)) + '</small>' : '') + '</td></tr>';
    }).join('');
    var head = '<tr><th>#</th><th class="l">Verein</th><th class="l">Liga</th>' + FR.ANSEHEN_PARTS.map(function (k) {
      return '<th><i class="dot" style="background:' + UI.REP_COLORS[k[0]] + '"></i>' + k[1] + '</th>'; }).join('') + '<th>Ansehen</th></tr>';
    return '<div class="card rep-wide"><div class="card-body flush"><table class="t rep-t" id="repTable"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="note" style="padding:8px 14px">Pfeil neben dem Platz: Plätze gewonnen oder verloren gegenüber dem Stand vor einem Jahr. Kleine Zahl unter dem Ansehen: Änderung der Punkte. Klick auf einen Spaltenkopf sortiert.</p></div>';
  }

  // Reiter „Ligen“: Ansehen aller Vereine einer Liga zusammengezählt, dazu der Schnitt, weil die Ligen verschieden groß sind
  FR.leagueAnsehen = function (season) {
    var rep = FR.ansehenAt(season.year);
    return FR.leaguesOf(season).map(function (l) {
      var t = season.leagues[l.id].teams.slice().sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
      var sum = t.reduce(function (s, id) { return s + (rep[id] || 0); }, 0);
      return { lid: l.id, n: t.length, sum: sum, avg: sum / t.length, top: t[0], topV: rep[t[0]] || 0, low: t[t.length - 1], lowV: rep[t[t.length - 1]] || 0 };
    }).sort(function (a, b) { return b.sum - a.sum; }).map(function (r, i) { r.rank = i + 1; return r; });
  };
  function repLeagues(season) {
    var rows = FR.leagueAnsehen(season), before = UI.seasonOf(season.year - 1), prev = {};
    if (before) FR.leagueAnsehen(before).forEach(function (r) { prev[r.lid] = r; });
    var diff = function (a, b) {
      var d = Math.round(a) - Math.round(b);
      return '<small class="' + (d > 0 ? 'up' : d < 0 ? 'down' : 'muted') + '" title="Änderung zur Vorsaison">' + (d > 0 ? '+' : d < 0 ? '−' : '±') + FR.fmt(Math.abs(d)) + '</small>';
    };
    var max = rows[0].sum || 1, all = rows.reduce(function (s, r) { return s + r.sum; }, 0), clubs = rows.reduce(function (s, r) { return s + r.n; }, 0);
    var body = rows.map(function (r) {
      var p = prev[r.lid];
      return '<tr><td class="pos rkpos" data-sort="' + r.rank + '"><span class="rkn">' + r.rank + '</span>' + (UI.rankMove(r, p) || '<small class="rk"></small>') + '</td>' +
        '<td class="l"><b>' + UI.clLeague(r.lid, season.year) + '</b></td>' +
        '<td class="lg-bar" data-sort="' + Math.round(r.sum) + '"><i style="width:' + (100 * r.sum / max).toFixed(1) + '%"></i></td>' +
        '<td class="num rkval" data-sort="' + Math.round(r.sum) + '"><b>' + FR.fmt(r.sum) + '</b>' + (p ? diff(r.sum, p.sum) : '') + '</td>' +
        '<td class="num rkval" data-sort="' + Math.round(r.avg) + '"><b>' + FR.fmt(r.avg) + '</b>' + (p ? diff(r.avg, p.avg) : '') + '</td>' +
        '<td class="num">' + r.n + '</td>' +
        '<td class="l team" data-sort="' + Math.round(r.topV) + '">' + UI.club2(r.top, FR.fmt(r.topV)) + '</td>' +
        '<td class="l team" data-sort="' + Math.round(r.lowV) + '">' + UI.club2(r.low, FR.fmt(r.lowV)) + '</td></tr>';
    }).join('');
    return '<div class="card rep-wide"><div class="card-body flush"><table class="t lg-t"><thead><tr><th>#</th><th class="l">Liga</th><th class="lg-bar"></th><th title="Gesamtansehen in dieser Saison">' + season.name + '</th><th>Schnitt je Verein</th><th>Vereine</th><th class="l">Stärkster Verein</th><th class="l">Schwächster Verein</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<p class="note" style="padding:8px 14px">Alle Ligen zusammen: <b>' + FR.fmt(all) + '</b> bei ' + clubs + ' Vereinen. Gezählt wird das Ansehen aller Vereine, die in der jeweiligen Saison in der Liga waren.' + (before ? ' Kleine Zahl: Änderung zur Vorsaison.' : '') + '</p></div>';
  }

  // „So entsteht das Ansehen“: einfach erklärt, mit Bildern aus den echten Zahlen
  function repExplain(season) {
    // Werte der angesehenen Saison (seit der 4. Bundesliga andere)
    var A = FR.ansehenWerte(season), neu = !!season.leagues.BL4, C = UI.REP_COLORS, y = season.year;
    var ex = FR.ansehenRanking(y)[0].id;
    var parts = FR.ansehenParts(y)[ex], total = FR.ansehenAt(y)[ex] || 0;
    // Bild 1: Zusammensetzung eines Vereins als Balken
    var seg = FR.ANSEHEN_PARTS.filter(function (k) { return parts[k[0]] >= 0.5; }).map(function (k) {
      return '<i style="flex:' + parts[k[0]].toFixed(1) + ';background:' + C[k[0]] + '" title="' + k[1] + ': ' + FR.fmt(parts[k[0]]) + '"></i>';
    }).join('');
    var legend = FR.ANSEHEN_PARTS.map(function (k) { return '<span><i class="dot" style="background:' + C[k[0]] + '"></i>' + k[1] + ' <b>' + FR.fmt(parts[k[0]]) + '</b></span>'; }).join('');
    var c1 = card('Kurz gesagt (Beispiel: ' + FR.nameOf(ex) + ')',
      '<p>Jede Saison bringt einem Verein Punkte: für den <b>Ligaplatz</b>, für den <b>Europapokal</b>, für die erreichte Runde im <b>DFB-Pokal</b>, im <b>DFL-Pokal</b> und im <b>Landespokal</b> und für <b>Titel</b>. ' +
      'Frische Saisons zählen mehr als alte. Alles zusammen ist das Ansehen.</p>' +
      '<div class="ex-club">' + UI.crest(ex) + '<b>' + esc(FR.nameOf(ex)) + '</b><span class="grow"></span><b class="ex-total">' + FR.fmt(total) + '</b></div>' +
      '<div class="stackbar">' + seg + '</div><div class="stacklegend">' + legend + '</div>', true);
    // Ligaplätze je Ligahöhe: Zonen (Aufstieg bzw. Europapokal, Mittelfeld, Abstieg) mit Plätzen und Punkten
    var L = neu ? [['BL', 0, 3], ['BL2', 3, 3], ['BL3', 3, FR.tausch(season)], ['BL4', FR.tausch(season), 4], ['RGN', 1, 2]].concat(FR.olsOf(season).length ? [[FR.olsOf(season)[0], FR.olsOf(season) === FR.OLS ? 1 : 2, FR.olsOf(season) === FR.OLS ? 1 : 2]] : []) : [['BL', 0, 3], ['BL2', 3, 3], ['BL3', 3, 4], ['L4NO', 2, season.umbau ? 0 : 3], ['RGN', 1, season.umbau ? 0 : 3]];
    var NAMES = { 1: 'Bundesliga', 2: '2. Bundesliga', 3: '3. Bundesliga', 4: neu ? '4. Bundesliga' : '4. Liga', 5: 'Regionalliga', 6: 'Oberliga' }, amLv = FR.amLevel(season);
    var zonesOf = function (x) {
      var l = FR.L[x[0]], n = season.leagues[l.id].teams.length, up = x[1], down = x[2], P = function (pl) { return FR.placePoints(l.level, pl, n, up, down, A); };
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
    [5, 10, 25, 50, 100, 200, 400].forEach(function (t) { svg += '<line x1="' + lg(t) + '" x2="' + lg(t) + '" y1="4" y2="' + (rowsN * 34 + 6) + '" style="stroke:var(--l-e3e8ee)"/><text x="' + lg(t) + '" y="' + (rowsN * 34 + 22) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
    levels.forEach(function (s, i) {
      var yy = 10 + i * 34;
      svg += '<text x="0" y="' + (yy + 15) + '" class="lb">' + s.lv + ' · ' + esc(s.name) + '</text><rect x="' + lg(s.low) + '" y="' + (yy + 6) + '" width="' + (lg(s.top) - lg(s.low)) + '" height="8" rx="3" style="fill:var(--b-dbe3ee)"/>';
      s.zones.forEach(function (z) { svg += '<rect x="' + lg(z.lo) + '" y="' + yy + '" width="' + Math.max(4, lg(z.hi) - lg(z.lo)) + '" height="20" rx="3" fill="' + ZC[z.k] + '"><title>' + z.name + ': ' + UI.num1(z.lo) + '–' + UI.num1(z.hi) + '</title></rect>'; });
      svg += '<text x="' + (lg(s.low) - 5) + '" y="' + (yy + 15) + '" text-anchor="end" class="vl">' + UI.num1(s.low) + '</text>' +
        '<text x="' + (lg(s.top) + 5) + '" y="' + (yy + 15) + '" class="vl b">' + UI.num1(s.top) + '</text>';
    });
    var ya = 10 + levels.length * 34;
    svg += '<text x="0" y="' + (ya + 15) + '" class="lb">' + amLv + ' · Amateurliga</text><text x="' + lg(5) + '" y="' + (ya + 15) + '" class="vl b">0 · kein Ansehen</text>';
    svg += '</svg>';
    var zone = function (z) { return '<span class="zchip z-' + z.k + '"><small>' + z.name + ' · Platz ' + (z.from === z.to ? z.from : z.from + '–' + z.to) + '</small><b>' + UI.num1(z.hi) + (z.hi !== z.lo ? ' – ' + UI.num1(z.lo) : '') + '</b></span>'; };
    var zoneTable = '<div class="zrows">' + levels.map(function (s) {
      return '<div class="zrow"><b class="zl">' + s.lv + ' · ' + esc(s.name) + '</b>' + s.zones.map(zone).join('') + '</div>';
    }).join('') + '<div class="zrow"><b class="zl">' + amLv + ' · Amateurliga</b><span class="zchip z-am"><small>alle Vereine, ohne Platz</small><b>' + (A.pool ? A.pool + ' je Saison' : '0 · kein Ansehen, nur über die Pokale') + '</b></span></div></div>';
    var c2 = card('1 · Der Ligaplatz',
      '<p>Je höher die Liga und je besser der Platz, desto mehr Punkte. Innerhalb einer Liga gibt es drei Bereiche: <b style="color:' + FR.farben.text(ZC.up) + '">Aufstieg</b> (in der Bundesliga der Europapokal), <b style="color:' + FR.farben.text(ZC.mid) + '">Mittelfeld</b> und <b style="color:' + FR.farben.text(ZC.down) + '">Abstieg</b>. Der Letzte einer Liga bekommt immer noch mehr als der Meister eine Liga tiefer.</p>' +
      svg + zoneTable + '<p class="note">Der Deutsche Meister bekommt zusätzlich den Titel (+' + A.meister + '). Die Zahl der Auf- und Absteiger richtet sich im Rechner nach den tatsächlichen Wechseln; hier die übliche Aufteilung.' + (season.umbau ? ' In der Übergangssaison gibt es in den 4. Ligen und Regionalligen keinen Abzug für den Abstieg.' : '') + ' In der echten Geschichte zählen auch die Verbands- und Landesligen (' + UI.num1(FR.placePoints(6, 16, 16, FR.realZone(6)[0], FR.realZone(6)[1])) + '–' + UI.num1(FR.placePoints(6, 1, 16, FR.realZone(6)[0], FR.realZone(6)[1])) + ').</p>');
    // DFB-Pokal: erreichte Runde, ab dem Viertelfinale der große Sprung
    var R = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
    var maxD = A.dfb.Finale;
    var dfbBars = R.map(function (r, i) { var v = A.dfb[r] || 0; return '<div class="vbar' + (i < 3 ? ' soft' : '') + '"><b>' + v + '</b><i style="height:' + Math.round(v / maxD * 150) + 'px;background:' + C.dfb + '"></i><span>' + r.replace('Viertelfinale', 'Viertelf.').replace('Achtelfinale', 'Achtelf.').replace('Halbfinale', 'Halbf.') + '</span></div>'; }).join('') +
      '<div class="vbar win"><b>+' + A.dfbTitle + '</b><i style="height:' + Math.round(A.dfbTitle / maxD * 150) + 'px;background:' + C.titel + '"></i><span>Pokalsieg</span></div>';
    var c3 = card('2 · DFB-Pokal',
      '<p>Es zählt die Runde, die ein Verein erreicht (nicht aufaddiert). Jede Runde bringt etwas, der große Sprung kommt ab dem <b>Viertelfinale</b>. Der Sieger bekommt zusätzlich den Titel.</p><div class="vbars tall">' + dfbBars + '</div>' +
      '<p class="note">Beispiel: Aus im Achtelfinale = ' + A.dfb.Achtelfinale + '. Pokalsieger = ' + A.dfb.Finale + ' + ' + A.dfbTitle + ' = ' + (A.dfb.Finale + A.dfbTitle) + ', dazu spielt er Europa League (+' + A.euro.el + ').</p>');
    // Landespokal: je Größe (Zahl der Runden bis zum Viertelfinale); Halbfinale, Finale, Sieg überall gleich
    var lpCups = FR.cupList(season).filter(FR.isLand);
    var groups = [128, 64, 32].map(function (P) {
      var names = FR.landNames(P);
      var states = lpCups.filter(function (c) { return Math.pow(2, c.names.length - (c.names[0] === 'Vorrunde' ? 1 : 0)) === P; });
      var size = states.map(function (c) { return c.teams.length; }), lo = Math.min.apply(null, size), hi = Math.max.apply(null, size);
      states = states.map(function (c) { return c.key; });
      return { P: P, n: lo === hi ? lo : lo + '–' + hi, pts: function (r) { return names.indexOf(r) < 0 ? null : FR.landRoundPoints(r, A); }, states: states };
    }).filter(function (g) { return g.states.length; });
    var LR = ['1. Runde', '2. Runde', '3. Runde', 'Achtelfinale', 'Viertelfinale'].filter(function (r) { return groups.some(function (g) { return g.pts(r) != null; }); }), LS = ['#a87a00', '#e0a800', '#f1cf63'];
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
      return '<span><i class="dot" style="background:' + LS[gi] + '"></i><b>' + g.n + ' Teilnehmer' + '</b>' + (g.states.length ? ' <span class="muted">(' + esc(g.states.join(', ')) + ')</span>' : '') + '</span>';
    }).join('');
    var c3b = card('4 · Landespokal',
      '<p>Es zählt die Runde, die ein Verein erreicht (nicht aufaddiert), in jedem Land gleich viel. Der Sieger bekommt zusätzlich den Titel.' +
      (groups.length > 1 && groups.some(function (g) { return g.P === 32; }) ? ' Mit ' + groups.filter(function (g) { return g.P === 32; })[0].n + ' Teilnehmern folgt auf die 1. Runde gleich das Achtelfinale.' : '') +
      (lpCups.some(function (c) { return c.names[0] === 'Vorrunde'; }) ? ' Die Vorrunde zählt nicht.' : lpCups.some(FR.landShort) ? ' Wer ein Freilos hat, steigt in der 2. Runde ein.' : '') + '</p>' +
      '<div class="lchart">' + lpCols + '</div><div class="stacklegend lp-legend">' + lpLegend + '</div>' +
      '<p class="note">Der Landespokalsieger spielt in der nächsten Saison im DFB-Pokal (1. Runde: +' + A.dfb['1. Runde'] + ').</p>');
    // Europapokal und Titel als Balken
    var extras = [['Deutscher Meister', A.meister, C.titel, 'Titel'], ['Champions League', A.euro.cl, C.euro, 'Teilnahme'], ['Europa League', A.euro.el, C.euro, 'Teilnahme'], ['Conference League', A.euro.ecl, C.euro, 'Teilnahme'],
      ['DFB-Pokalsieg', A.dfbTitle, C.titel, 'Titel, zusätzlich zum Finale'], ['DFL-Pokalsieg', A.dflTitle, C.titel, 'Titel, zusätzlich zum Finale'], ['Landespokalsieg', A.landTitle, C.titel, 'Titel, zusätzlich zum Finale']];
    var maxE = Math.max.apply(null, extras.map(function (x) { return x[1]; }));
    var hbars = '<div class="hbars">' + extras.map(function (x) {
      return '<div class="hbar"><span class="hb-l">' + x[0] + '<small>' + x[3] + '</small></span><span class="hb-t"><i style="width:' + (x[1] / maxE * 100).toFixed(1) + '%;background:' + x[2] + '"></i></span><b>+' + x[1] + '</b></div>';
    }).join('') + '</div>';
    var c3c = card('5 · Europapokal und Titel', hbars +
      '<p class="note">Europapokal im Rechner: Platz 1–4 Champions League, 5–6 Europa League, 7 Conference League; der DFB-Pokalsieger spielt Europa League. Steht er schon unter den ersten 6, spielt der 7. Europa League und der 8. Conference League. Es zählt die Teilnahme, Spiele im Europapokal gibt es im Rechner nicht. Echte Meistertitel und Pokalsiege von früher bringen als Titel dieselben Punkte wie im Rechner, nur ohne die Punkte für die Runden.</p>');
    // Alles auf einen Blick: jede Quelle auf einer gemeinsamen Achse (logarithmisch)
    var lp0 = lpCups.filter(function (c) { return c.key === 'Bayern'; })[0] || lpCups[0], AB = { 'Achtelfinale': 'AF', 'Viertelfinale': 'VF', 'Halbfinale': 'HF', 'Finale': 'F' };
    var landRow = lp0.names.map(function (r) { return [FR.landRoundPoints(r, A), 0, AB[r] || r.replace(' Runde', ' R')]; }).filter(function (x) { return x[0]; });
    var OV = [
      ['liga', 'Bundesliga', [[levels[0].low, levels[0].top]]], ['liga', '2. Bundesliga', [[levels[1].low, levels[1].top]]], ['liga', '3. Bundesliga', [[levels[2].low, levels[2].top]]],
      ['liga', levels[3].name, [[levels[3].low, levels[3].top]]], ['liga', 'Regionalliga', [[levels[4].low, levels[4].top]]]].concat(levels[5] ? [['liga', 'Oberliga', [[levels[5].low, levels[5].top]]]] : [], [['liga', 'Amateurliga', [[0, 0]]],
      ['euro', 'Europapokal', [[A.euro.ecl, 0, 'ECL'], [A.euro.el, 0, 'EL'], [A.euro.cl, 0, 'CL']]],
      ['dfb', 'DFB-Pokal', R.map(function (r) { return [A.dfb[r], 0, r.replace('Viertelfinale', 'VF').replace('Achtelfinale', 'AF').replace('Halbfinale', 'HF').replace('1. Runde', '1. R').replace('2. Runde', '2. R').replace('Finale', 'F')]; })],
      ['dfl', 'DFL-Pokal', [['1. Runde', '1. R'], ['2. Runde', '2. R'], ['3. Runde', '3. R'], ['Achtelfinale', 'AF'], ['Viertelfinale', 'VF'], ['Halbfinale', 'HF'], ['Finale', 'F']].map(function (x) { return [A.dfl[x[0]], 0, x[1]]; })],
      ['land', 'Landespokal', landRow],
      ['titel', 'Titel', [[A.landTitle, 0, 'LP'], [A.dflTitle, 0, 'DFL'], [A.dfbTitle, 0, 'DFB'], [A.meister, 0, 'Meister']]]
    ]);
    var OW = 1600, ox = 170, ol = function (v) { return ox + (OW - ox - 40) * Math.log(v / 1.5) / Math.log(500 / 1.5); }, RH = 48;
    var ov = '<svg class="ex-svg" viewBox="0 0 ' + OW + ' ' + (OV.length * RH + 34) + '" role="img" aria-label="Alle Quellen für Ansehen">';
    [2, 5, 10, 20, 50, 100, 200, 400].forEach(function (t) { ov += '<line x1="' + ol(t) + '" x2="' + ol(t) + '" y1="4" y2="' + (OV.length * RH + 8) + '" style="stroke:var(--l-e3e8ee)"/><text x="' + ol(t) + '" y="' + (OV.length * RH + 26) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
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
      '<p>Was es je Saison gibt, nebeneinander auf einer Achse (die Achse wächst nach rechts immer schneller: 2, 5, 10, 20, 50 …, damit auch kleine Werte sichtbar bleiben). Liga: vom Letzten bis zum Meister. Pokale: die erreichte Runde. Landespokal am Beispiel ' + esc(lp0.key) + '.</p>' + ov +
      '<div class="stacklegend">' + FR.ANSEHEN_PARTS.map(function (k) { return '<span><i class="dot" style="background:' + C[k[0]] + '"></i>' + k[1] + '</span>'; }).join('') + '</div>', true);
    // Bild 4: Gewicht nach Alter
    var Wd = 820, H = 150, yb = 120, xs = function (a) { return 30 + (a - 1) * (Wd - 40) / 49; }, ys = function (w) { return yb - w * 50; };
    var g = '<svg class="ex-svg" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Gewicht nach Alter einer Saison">';
    [0, 1, 2].forEach(function (w) { g += '<line x1="30" x2="' + (Wd - 10) + '" y1="' + ys(w) + '" y2="' + ys(w) + '" style="stroke:var(--l-e3e8ee)"/><text x="24" y="' + (ys(w) + 4) + '" text-anchor="end" class="ax">×' + w + '</text>'; });
    for (var a = 1; a <= 50; a++) g += '<rect x="' + (xs(a) - 4) + '" y="' + ys(FR.weightFor(a, true)) + '" width="8" height="' + (yb - ys(FR.weightFor(a, true))) + '" fill="' + C.liga + '" opacity=".75"/>';
    var pts = []; for (a = 1; a <= 50; a++) pts.push(xs(a).toFixed(1) + ',' + ys(FR.titleWeight(a)).toFixed(1));
    g += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + C.titel + '" stroke-width="2.5"/>';
    [1, 5, 10, 20, 35, 50].forEach(function (t) { g += '<text x="' + xs(t) + '" y="' + (yb + 16) + '" text-anchor="middle" class="ax">' + t + '</text>'; });
    g += '<text x="' + (Wd - 10) + '" y="' + (yb + 30) + '" text-anchor="end" class="ax">Jahre her</text></svg>';
    // DFL-Pokal: erreichte Runde wie im DFB-Pokal, nur weniger
    var DR = FR.DFL_ROUNDS;
    var dflBars = DR.map(function (r, i) { var v = A.dfl[r] || 0; return '<div class="vbar' + (i < 3 ? ' soft' : '') + '"><b>' + v + '</b><i style="height:' + Math.round(v / maxD * 150) + 'px;background:' + C.dfl + '"></i><span>' + r.replace('Viertelfinale', 'Viertelf.').replace('Achtelfinale', 'Achtelf.').replace('Halbfinale', 'Halbf.') + '</span></div>'; }).join('') +
      '<div class="vbar win"><b>+' + A.dflTitle + '</b><i style="height:' + Math.round(A.dflTitle / maxD * 150) + 'px;background:' + C.titel + '"></i><span>Pokalsieg</span></div>';
    var cDfl = card('3 · DFL-Pokal',
      '<p>Wie im DFB-Pokal zählt die erreichte Runde (nicht aufaddiert), nur weniger (Balken im gleichen Maßstab wie beim DFB-Pokal). Die Gesetzten mit Freilos steigen in der 2. Runde ein und haben damit schon ' + A.dfl['2. Runde'] + '. Der Sieger bekommt zusätzlich den Titel.</p><div class="vbars tall">' + dflBars + '</div>' +
      '<p class="note">Sieger = ' + A.dfl.Finale + ' + ' + A.dflTitle + ' = ' + (A.dfl.Finale + A.dflTitle) + ' (DFB-Pokalsieger: ' + (A.dfb.Finale + A.dfbTitle) + '). ' + (neu ? 'Den DFL-Pokal spielen die besten 96 der letzten Saison: Bundesliga bis 4. Bundesliga und die ersten Vier jeder Regionalliga.' : 'Den DFL-Pokal spielen nur die Vereine der Bundesliga bis zu den 4. Ligen.') + '</p>');
    var c4 = card('6 · Frische Saisons zählen mehr',
      '<p>Die letzten 5 Saisons zählen doppelt, die nächsten 5 anderthalbfach, bis 20 Jahre einfach. Danach wird es jedes Jahr etwas weniger. Nach 35 Jahren bleibt nur noch ein Viertel, und das nur für Saisons bis zur 3. Liga und DFB-Pokal-Endspiele aus dem Rechner. ' +
      '<span style="color:' + FR.farben.text(C.titel) + ';font-weight:700">Titel</span> verblassen langsamer.</p>' + g +
      '<div class="stacklegend"><span><i class="dot" style="background:' + C.liga + '"></i>Saisons</span><span><i class="dot" style="background:' + C.titel + '"></i>Titel</span></div>');
    // Bild 5: Beispielrechnung mit den neuesten Zeilen des Beispielvereins
    var lines = FR.ansehenLines(ex, y).slice(0, 8);
    var calc = '<table class="t ex-calc"><thead><tr><th class="l">Saison</th><th class="l">Wofür</th><th>Punkte</th><th>Gewicht</th><th>Wert</th></tr></thead><tbody>' + lines.map(function (l) {
      return '<tr><td class="l">' + esc(l.sn || FR.seasonName(l.year)) + '</td><td class="l"><i class="dot" style="background:' + C[l.kind] + '"></i>' + esc(l.label) + '</td><td>' + UI.num1(l.pts) + '</td><td>×' + UI.num1(l.w) + '</td><td><b>' + UI.num1(l.val) + '</b></td></tr>';
    }).join('') + '</tbody></table>';
    var c5 = card('7 · Beispielrechnung: ' + FR.nameOf(ex),
      '<p>Punkte mal Gewicht ergibt den Wert jeder Zeile. Hier die neuesten; zusammen mit allen älteren ergibt das <b>' + FR.fmt(total) + '</b>.</p>' + calc +
      '<p class="note">Alle Zeilen stehen auf der Vereinsseite unter „Ansehen“.</p>');
    var c6 = card('Gut zu wissen',
      '<ul class="ex-list"><li>Das Ansehen ändert sich erst, wenn eine neue Saison startet.</li><li>Die Amateurligen bringen kein Ansehen. Amateure sammeln es im Rechner nur über DFB-Pokal und Landespokal.</li>' +
      '<li>Es bestimmt die Topspiele bei den Anstoßzeiten, die Töpfe im DFB-Pokal und wer in den Landespokalen mitspielt.</li>' +
      '<li>Aus der echten Geschichte zählen die Ligen seit 2000/01 und die Titel: alle Deutschen Meister seit 1903, die DDR-Meister, die DFB- und FDGB-Pokalsieger und die Landespokalsieger. Punkte für Europapokal, DFB-Pokal-Runden und Landespokal-Runden gibt es erst aus Saisons im Rechner.</li>' +
      '<li>Jede Saison im Rechner kommt dazu, sobald die nächste beginnt.</li>' +
      (neu && FR.state.seasons.some(function (s) { return !s.leagues.BL4; }) ? '<li>Die Punkte hier gelten seit der 4. Bundesliga. Saisons davor und die echte Geschichte behalten die früheren Werte; du siehst sie, wenn du oben eine ältere Saison auswählst. Die Punkte in den Pokalen sind in allen Saisons im Rechner gleich.</li>' : !neu ? '<li>Mit der ersten Saison der 4. Bundesliga kommen neue Punkte. Diese Saison und alle davor behalten die Werte hier. Die Punkte in den Pokalen sind in allen Saisons im Rechner gleich.</li>' : '') + '</ul>', true);
    return '<div class="grid cols-2 ex-grid">' + c1 + c0 + c2 + c3 + cDfl + c3b + c3c + c4 + c5 + c6 + '</div>';
  }

  function card(title, body, wide) {
    return '<div class="card ex-card' + (wide ? ' wide' : '') + '"><div class="card-head"><h2>' + esc(title) + '</h2></div><div class="card-body">' + body + '</div></div>';
  }
  UI.num1 = function (v) { return (Math.round(v * 10) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }); };
  UI.actions.repFilter = function (el) { UI.opts.repFilter = el.value; UI.render(); };
  UI.actions.repState = function (el) { UI.opts.repState = el.value; UI.render(); };
  UI.filters.rep = function (el) {
    var q = el.value.trim().toLowerCase();
    Array.prototype.forEach.call(document.querySelectorAll('#repTable tbody tr, .rep-ch tbody tr'), function (tr) { tr.hidden = q && tr.getAttribute('data-name').indexOf(q) < 0; });
  };

  // ---------- Saisonabschluss ----------
  UI.pages.abschluss = function () {
    var season = FR.current(FR.state);
    var p = FR.progress(season);
    var head = '<div class="page-head"><h1>Saisonabschluss ' + season.name + '</h1></div>';
    if (!p.done) {
      var open = [];
      if (p.leagues < p.leaguesTotal) open.push((p.leaguesTotal - p.leagues) + ' Ligaspiele');
      var dec = p.leagues === p.leaguesTotal ? FR.openDeciders(season) : [];
      if (dec.length) open.push('Entscheidungsspiel (' + dec.map(function (l) { return FR.L[l].name; }).join(', ') + ')');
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
      var toTag = function (list) { return mixed(list) || ((l.level === 4 || (l.level === 5 && plan.ols === FR.OLS)) && list === downs) ? function (m) { return short(m.to); } : null; };
      return '<div class="pt"><div class="pt-head"><span class="pt-lv">' + l.level + '</span><b>' + esc(l.name) + '</b></div>' +
        '<div class="pt-body">' + col('up', '▲ Aufsteiger', ups, toTag(ups)) + col('start', '● Startplatz 4. Bundesliga', plan.start.filter(function (m) { return m.from === lid; })) + col('down', '▼ Absteiger', downs, toTag(downs)) + '</div></div>';
    };
    var amTile = function () {
      var order = FR.RGS.concat(plan.ols);
      var ups = plan.moves.filter(function (m) { return m.from === 'AM'; }).sort(function (x, y) { return order.indexOf(x.to) - order.indexOf(y.to); });
      var open = 0;
      Object.keys(plan.need).forEach(function (rg) { open += Math.max(0, plan.need[rg] - ((season.picks || {})[rg] || []).length); });
      return '<div class="pt am"><div class="pt-head"><span class="pt-lv">' + (plan.toOl ? 7 : 6) + '</span><b>Amateurligen</b></div>' +
        (birth ? '' : '<div class="pt-body">' + col('up', '▲ Aufsteiger in die ' + (plan.toOl ? 'Oberligen' : 'Regionalligen'), ups, function (m) { return short(m.to); }) + '</div>') +
        (open ? '<div class="pt-open">Noch ' + open + ' Aufsteiger offen · <a href="#picks" data-act="toPicks">jetzt wählen</a></div>' : birth ? '<div class="pt-open">' + ups.filter(function (m) { return FR.L[m.to].rg; }).length + ' Vereine steigen in die neuen Oberligen auf.' + ups.filter(function (m) { return !FR.L[m.to].rg; }).map(function (m) { return ' ' + esc(FR.nameOf(m.id)) + ' beginnt gleich in der ' + esc(FR.L[m.to].name) + '.'; }).join('') + '</div>' : '') + '</div>';
    };
    // Oberliga, die zur nächsten Saison entsteht: wer dort startet
    var birth = plan.toOl && !FR.olsOf(season).length;
    var newTile = function (lid) {
      var into = plan.moves.filter(function (m) { return m.to === lid; }), dn = into.filter(function (m) { return m.type === 'down'; }).sort(function (x, y) { return x.pl - y.pl; }), up = into.filter(function (m) { return m.from === 'AM'; });
      return '<div class="pt"><div class="pt-head"><span class="pt-lv">6</span><b>' + esc(FR.L[lid].name) + '</b><span class="note">neu ab ' + FR.seasonName(season.year + 1) + '</span></div>' +
        '<div class="pt-body">' + col('down', '▼ aus der Regionalliga', dn) + col('up', '▲ aus den Amateurligen', up) + '</div></div>';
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
    var lines = function (xs) { return '<svg class="pt-link" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + xs.map(function (x) { return 'M' + x + ' 0V100'; }).join('') + '" vector-effect="non-scaling-stroke"/></svg>'; };
    // von jeder Regionalliga zu ihren beiden Oberligen
    var fork = function () {
      return '<svg class="pt-link" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="' + [12.5, 37.5, 62.5, 87.5].map(function (x) { return 'M' + x + ' 0V50M' + (x - 6.25) + ' 100V50H' + (x + 6.25) + 'V100'; }).join('') + '" vector-effect="non-scaling-stroke"/></svg>'; };
    var row = function (n, cells) { return '<div class="pt-rowline n' + n + '">' + cells.map(function (c) { return '<div class="pt-cell">' + c + '</div>'; }).join('') + '</div>'; };
    var cards = '<div class="pyramid' + (season.umbau ? ' umbau' : '') + '">' +
      row(1, [tile('BL')]) + link([50], [50]) +
      row(1, [tile('BL2')]) + link([50], [50]) +
      (season.leagues.BL4 ? row(1, [tile('BL3')]) + link([50], [50]) + row(1, [tile('BL4')]) + link([50], [12.5, 37.5, 62.5, 87.5])
        : row(1, [tile('BL3')]) + link([50], [25, 75]) + row(2, [tile('L4NO'), tile('L4SW')]) + link([25, 75], [12.5, 37.5, 62.5, 87.5]).replace('H87.5', 'H37.5M62.5 50H87.5')) +
      row(4, [tile('RGN'), tile('RGNO'), tile('RGW'), tile('RGS')]) + (plan.ols.length === 8 ? fork() + row(8, plan.ols.map(birth ? newTile : tile)) + link(plan.ols.map(function (o, i) { return 6.25 + 12.5 * i; }), [50])
        : (plan.toOl ? lines([12.5, 37.5, 62.5, 87.5]) + row(4, plan.ols.map(birth ? newTile : tile)) : '') + link([12.5, 37.5, 62.5, 87.5], [50])) +
      row(1, [amTile()]) + '</div>';
    // Ende der Übergangssaison: wer in der neuen 4. Bundesliga startet und woher er kommt
    var next = FR.seasonName(season.year + 1);
    if (season.umbau) {
      var into = plan.moves.filter(function (m) { return m.to === 'BL4'; }).concat(plan.start).map(function (m) { return { m: m, l: FR.L[m.from] }; }).sort(function (a, b) { return a.l.level - b.l.level || a.m.pl - b.m.pl; });
      cards = '<div class="card bl4-new"><div class="card-head"><h2>Die neue 4. Bundesliga ' + next + '</h2><span class="note">4 Absteiger aus der 3. Bundesliga, Platz 3–8 beider 4. Ligen und die vier Regionalliga-Meister</span></div><div class="card-body bl4-list">' +
        into.map(function (x) { return '<div>' + UI.club(x.m.id) + '<span class="comp-tag">' + esc(x.l.short) + ' · ' + x.m.pl + '.</span></div>'; }).join('') + '</div></div>' + cards;
    }
    // Pokalsieger: alle Pokale in zwei Spalten, mit Endspiel
    var cupRow = function (c) {
      var f = c.rounds[c.rounds.length - 1].ties[0];
      return '<tr><td class="l">' + UI.cl(esc(FR.isLand(c) ? c.key : c.name), UI.cupHash(c.key, season.year), season.year) + '</td><td class="pair">' + UI.finalPairing({ id: FR.cupChampion(c), fin: FR.cupFinalist(c), tie: f, season: season, cup: c }) + '</td></tr>';
    };
    // oben links DFB-Pokal, oben rechts DFL-Pokal, darunter die Landespokale zeilenweise nach Alphabet
    var cupAll = FR.cupList(season), lands = cupAll.filter(function (c) { return FR.isLand(c); }).sort(function (a, b) { return a.key.localeCompare(b.key, 'de'); });
    var cupSide = [cupAll.filter(function (c) { return c.key === 'dfb'; }), cupAll.filter(function (c) { return c.key === 'dfl'; })];
    lands.forEach(function (c, i) { cupSide[i % 2].push(c); });
    var cups = cupSide.map(function (list) { return '<div class="card"><div class="card-body flush"><table class="t hist cuphist ab-cups nosort"><tbody>' + list.map(cupRow).join('') + '</tbody></table></div></div>'; }).join('');
    var picks = UI.pickSection(season, plan);
    var ready = plan.complete;
    return head + '<div class="banner"><div class="grow"><strong>Alle Spiele sind gespielt.</strong><br>Wähle <a href="#picks" data-act="toPicks"><b>die Aufsteiger aus den Amateurligen</b></a>' + (ready ? '' : ' (noch ' + FR.openPicks(season) + ')') + ' und starte dann die neue Saison. Erst dann werden Auf- und Abstieg und das Ansehen übernommen.' +
      (season.leagues.BL4 ? '' : '<br><b>' + (season.umbau ? next + ' startet die 4. Bundesliga.</b> Sie ersetzt die beiden 4. Ligen. Unter jeder Regionalliga starten zwei Oberligen mit je 12 Vereinen: die Absteiger der Regionalliga, dazu Amateurvereine.' : next + ' ist die Übergangssaison zur 4. Bundesliga.</b> Die beiden 4. Ligen spielen dann zum letzten Mal: Platz 3–8 kommt in die 4. Bundesliga, ab Platz 9 geht es in die Regionalliga.')) + '</div>' +
      '<button class="btn pri" data-act="startNext"' + (ready ? '' : ' disabled') + '>Neue Saison ' + FR.seasonName(season.year + 1) + ' starten</button></div>' +
      '<h2 style="margin:22px 0 10px">Meister, Auf- und Absteiger</h2>' + cards +
      picks +
      '<h2 style="margin:22px 0 10px">Pokalsieger</h2><div class="grid cols-2 ab-cups2">' + cups + '</div>' +
      '<p class="note" style="margin-top:14px">Die Änderung beim Ansehen steht auf der <a href="#/start"><b>Startseite</b></a>.</p>';
  };
  // Woran sich die Auswahl richtet: am Saisonwechsel oder, einmalig, an der Umstellung auf acht Oberligen
  UI.pickPlan = function (season) { return FR.olsDue(FR.state) ? FR.olsPlan(FR.state) : FR.transitionPlan(season); };
  // ---------- Umstellung auf acht Oberligen (einmalig, 01.01.2027) ----------
  UI.pages.oberligen = function () {
    var season = FR.current(FR.state), head = '<div class="page-head"><h1>Acht neue Oberligen</h1><span class="sub">' + season.name + '</span></div>';
    if (!FR.olsDue(FR.state)) return head + '<div class="card"><div class="empty">Hier ist nichts mehr zu tun.</div></div>';
    var plan = FR.olsPlan(FR.state), open = 0, all = 0, have = 0;
    season.picks = season.picks || {};
    var ok = FR.OLS.every(function (o) { return FR.pickRule(season, o, plan).ok(season.picks[o] || []); });
    FR.OLS.forEach(function (o) { all += plan.need[o]; have += plan.fixed[o].length; open += Math.max(0, plan.need[o] - (season.picks[o] || []).length); });
    return head + '<div class="banner"><div class="grow"><strong>Jede Regionalliga bekommt zwei Oberligen mit je 12 Vereinen.</strong><br>Deine ' + have + ' Oberligisten sind schon eingeteilt, jeder in der Oberliga seines Bundeslands. Wähle noch ' + all + ' Amateurvereine dazu. Umgestellt wird erst, wenn du auf den Knopf drückst; bis dahin bleibt alles, wie es ist, und deine Auswahl ist gespeichert.</div>' +
      '<button class="btn pri" data-act="startOls"' + (open || !ok ? ' disabled' : '') + '>' + (open ? 'Noch ' + open + ' wählen' : 'Oberligen starten') + '</button></div>' + UI.pickSection(season, plan);
  };
  // Hinweis auf anderen Seiten, solange die Auswahl offen ist
  UI.olsBanner = function () {
    return FR.olsDue(FR.state) ? '<div class="banner"><div class="grow"><strong>Acht neue Oberligen</strong><br>Wähle die Amateurvereine dafür aus. Erst danach wird umgestellt, trag bis dahin in den Oberligen nichts ein.</div><a class="btn pri" href="#/oberligen">Vereine auswählen</a></div>' : '';
  };
  UI.actions.startOls = function () {
    UI.confirm('Oberligen starten?', 'Die vier bisherigen Oberligen werden zu acht mit je 12 Vereinen und neuem Spielplan. Alles andere bleibt. Vorher legt der Rechner eine Sicherung an.', 'Oberligen starten', function () {
      FR.backup('Vor der Umstellung auf acht Oberligen');
      if (!FR.newOls(FR.state)) { UI.toast('Das ging nicht. In einer Oberliga ist schon etwas eingetragen.'); return; }
      FR.current(FR.state).olsWahl = true;
      FR.saveNow(); UI.backupList = null; UI.opts = {};
      UI.go('#/liga/' + FR.OLS[0]); UI.toast('Die acht Oberligen stehen');
    });
  };
  UI.actions.toPicks = function () { var el = document.getElementById('picks'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  // ---------- Aufsteiger aus den Amateurligen ----------
  // Oben die Oberligen (früher Regionalligen) mit ihrem Stand, darunter die gewählte: Plätze, dann je Bundesland eine Spalte
  UI.pickSection = function (season, plan) {
    var PICK_RG = plan.toOl ? plan.ols : FR.RGS;
    season.picks = season.picks || {};
    var rep = FR.ansehenAt(season.year), q = (UI.opts.pickQuery || '').trim().toLowerCase();
    var rules = {}, state = {}, open = 0;
    PICK_RG.forEach(function (rg) {
      var list = season.picks[rg] || [], r = rules[rg] = FR.pickRule(season, rg, plan);
      state[rg] = !r.ok(list) ? 'bad' : list.length === r.need ? 'done' : 'open';
      open += Math.max(0, r.need - list.length);
    });
    var cur = PICK_RG.indexOf(UI.opts.pickRg) >= 0 ? UI.opts.pickRg : PICK_RG.filter(function (rg) { return state[rg] !== 'done'; })[0] || PICK_RG[0];
    UI.opts.pickRg = cur;
    var tabs = PICK_RG.map(function (rg) {
      var list = season.picks[rg] || [], dots = '';
      for (var i = 0; i < rules[rg].need; i++) dots += list[i] ? UI.crest(list[i]) : '<i></i>';
      return '<button class="pk-tab ' + state[rg] + (rg === cur ? ' on' : '') + '" data-act="pickRg" data-rg="' + rg + '"><span class="pk-tab-h"><b>' + esc(FR.L[rg].name) + '</b><span class="pk-cnt">' + (state[rg] === 'done' ? '✓ ' : '') + list.length + ' von ' + rules[rg].need + '</span></span><span class="pk-dots">' + dots + '</span></button>';
    }).join('');
    var R = rules[cur], chosen = season.picks[cur] || [], per = {};
    chosen.forEach(function (id) { var st = FR.team(id).bl; per[st] = (per[st] || 0) + 1; });
    var slots = '';
    for (var i = 0; i < Math.max(R.need, chosen.length); i++) {
      var id = chosen[i];
      slots += id ? '<div class="pk-slot">' + UI.crest(id, 'lg') + '<span class="pk-n"><b>' + esc(FR.nameOf(id)) + '</b><small>' + esc(FR.team(id).bl) + ' · Ansehen ' + FR.fmt(rep[id] || 0) + '</small></span><button data-act="pick" data-rg="' + cur + '" data-id="' + id + '" title="Abwählen" aria-label="' + esc(FR.nameOf(id)) + ' abwählen">×</button></div>'
        : '<div class="pk-slot free"><span>' + (i + 1) + '</span>Platz frei</div>';
    }
    // Regel in einem Satz
    var nSt = R.states.length, rule = !R.need ? 'In diesem Jahr rückt hier kein Amateurverein nach.' : nSt === 1 ? R.need + (R.need === 1 ? ' Platz' : ' Plätze') + ' für Vereine aus ' + R.states[0] + '.' : R.need + (R.need === 1 ? ' Platz' : ' Plätze') + ' für ' + nSt + ' Bundesländer: ' +
      (R.max === 1 ? 'aus jedem höchstens 1 Verein.' : R.extra >= nSt ? 'aus jedem ' + R.max + ' Vereine.' : R.extra === 1 ? 'aus einem ' + R.max + ', aus den anderen je ' + (R.max - 1) + '.' : 'aus ' + R.extra + ' je ' + R.max + ', aus den anderen je ' + (R.max - 1) + '.');
    if (R.free && R.need && nSt > 1) rule = R.need + (R.need === 1 ? ' Platz' : ' Plätze') + ', frei wählbar aus ' + (nSt === 2 ? 'beiden' : 'allen ' + nSt) + ' Bundesländern.';
    else if (nSt === 2 && R.extra === 1 && R.max > 1) rule = R.need + ' Plätze für 2 Bundesländer: aus einem ' + R.max + ', aus dem anderen ' + (R.max - 1) + '.';
    if (plan.direct[cur]) rule += ' Der Verein mit dem meisten Ansehen beginnt gleich in der ' + FR.L[FR.L[cur].rg].name + ', dort ist ein Platz frei.';
    var sort = UI.opts.pickSort === 'name' ? 'name' : 'rep';
    var cand = FR.amateurCandidates(season, cur, plan);
    var cols = R.states.map(function (st) {
      var ids = cand.filter(function (id) { return FR.team(id).bl === st && (!q || FR.nameOf(id).toLowerCase().indexOf(q) >= 0); }).sort(function (a, b) {
        var byRep = (rep[b] || 0) - (rep[a] || 0) || FR.nameOf(a).localeCompare(FR.nameOf(b), 'de');
        return sort === 'name' ? FR.nameOf(a).localeCompare(FR.nameOf(b), 'de') : byRep;
      });
      var n = per[st] || 0, pips = '';
      if (!R.free) for (var i = 0; i < Math.max(R.max, n); i++) pips += '<i class="' + (i < n ? 'on' : '') + '"></i>';
      return '<div class="pk-col' + (n ? ' has' : '') + (!R.free && n > R.max ? ' bad' : '') + '"><div class="pk-col-h"><b>' + esc(st) + '</b>' + (R.free ? '<small>' + (n ? n + ' gewählt' : '') + '</small>' : '<span class="pk-pips" title="' + n + ' gewählt, höchstens ' + R.max + '">' + pips + '</span><small>' + n + ' von max. ' + R.max + '</small>') + '</div>' +
        '<div class="pk-list" data-st="' + esc(st) + '">' + (ids.map(function (id) {
          var on = chosen.indexOf(id) >= 0, can = on || R.ok(chosen.concat(id));
          return '<button class="pk' + (on ? ' on' : can ? '' : ' swap') + '" data-act="pick" data-rg="' + cur + '" data-id="' + id + '" title="' + (on ? 'Abwählen' : can ? 'Wählen' : 'Tauschen: ersetzt einen gewählten Verein') + '">' + UI.crest(id) + '<span class="pk-n"><b>' + esc(FR.nameOf(id)) + '</b></span><span class="pk-v">' + FR.fmt(rep[id] || 0) + '</span><span class="pk-m">' + (on ? '✓' : can ? '+' : '⇄') + '</span></button>';
        }).join('') || '<div class="empty">' + (q ? 'Kein Treffer.' : 'Kein Verein.') + '</div>') + '</div></div>';
    }).join('');
    var msg = state[cur] === 'bad' && R.free ? '<div class="pk-warn">Es sind mehr Vereine gewählt, als Plätze frei sind. Wähle einen ab.</div>' : state[cur] === 'bad' ? '<div class="pk-warn">Die Auswahl passt nicht zur Verteilung. Wähle einen Verein ab.</div>' : '';
    var have = plan.fixed ? '<div class="pk-have"><b>Schon dabei (' + plan.fixed[cur].length + ')</b>' + plan.fixed[cur].map(function (id) { return UI.club(id, { short: true }); }).join('') + '</div>' : '';
    return '<h2 id="picks" style="margin:22px 0 10px">' + (plan.fixed ? 'Neue Vereine aus den Amateurligen' : 'Aufsteiger aus den Amateurligen') + (open ? ' <span class="muted">noch ' + open + ' offen</span>' : '') + '</h2>' +
      '<div class="pk-tabs">' + tabs + '</div>' +
      '<div class="card pk-card"><div class="card-head"><h3>' + esc(FR.L[cur].name) + '</h3><span class="note">' + esc(rule) + '</span><span class="grow"></span>' +
      (chosen.length ? '<button class="btn small" data-act="clearPicks" data-rg="' + cur + '">Auswahl leeren</button>' : '') + '</div>' + have + msg +
      (!R.need && !chosen.length ? '<div class="empty">Die Plätze sind schon vergeben: Es kommen genug Vereine aus den Ligen darüber.</div></div>' : '<div class="pk-slots">' + slots + '</div>' +
      '<div class="pk-tools"><input class="field" placeholder="Verein suchen" data-filter="picks" value="' + esc(UI.opts.pickQuery || '') + '"><span class="muted">Sortieren</span>' + UI.seg('pickSort', [['rep', 'Ansehen'], ['name', 'Name']], sort) +
      '<span class="note">+ wählen · ✓ abwählen · ⇄ tauschen</span></div>' +
      '<div class="pk-cols n' + nSt + '">' + cols + '</div></div>');
  };
  // Neu zeichnen, ohne dass Seite oder Listen springen
  function pickRender() {
    var y = window.scrollY, pos = {}, rg = UI.opts.pickRg;
    document.querySelectorAll('.pk-list').forEach(function (e) { pos[e.getAttribute('data-st')] = e.scrollTop; });
    UI.render(); window.scrollTo(0, y);
    if (rg === UI.opts.pickRg) document.querySelectorAll('.pk-list').forEach(function (e) { e.scrollTop = pos[e.getAttribute('data-st')] || 0; });
  }
  UI.actions.pickRg = function (b) { UI.opts.pickRg = b.getAttribute('data-rg'); pickRender(); };
  UI.actions.clearPicks = function (b) { FR.current(FR.state).picks[b.getAttribute('data-rg')] = []; FR.invalidate(); FR.save(); pickRender(); };
  UI.actions.pick = function (b) {
    var season = FR.current(FR.state), rg = b.getAttribute('data-rg'), id = b.getAttribute('data-id');
    var rule = FR.pickRule(season, rg, UI.pickPlan(season)), list = ((season.picks = season.picks || {})[rg] || []).slice(), i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1);
    else if (rule.ok(list.concat(id))) list.push(id);
    else {
      // voll: der zuletzt gewählte Verein macht Platz, möglichst einer aus demselben Bundesland
      var st = FR.team(id).bl, fits = list.filter(function (x) { return rule.ok(list.filter(function (y) { return y !== x; }).concat(id)); }).reverse();
      var out = fits.filter(function (x) { return FR.team(x).bl === st; })[0] || fits[0];
      if (!out) { UI.toast('Das passt nicht zur Verteilung auf die Bundesländer. Wähle zuerst einen Verein ab.'); return; }
      list[list.indexOf(out)] = id;
      UI.toast(FR.nameOf(id) + ' ersetzt ' + FR.nameOf(out));
    }
    season.picks[rg] = list;
    FR.invalidate(); FR.save(); pickRender();
  };
  var pickTimer = null;
  UI.filters.picks = function (el) {
    clearTimeout(pickTimer);
    pickTimer = setTimeout(function () {
      UI.opts.pickQuery = el.value;
      pickRender();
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
    var file = FR.saveFile('Ende').catch(function (e) { return { fehler: e.message }; }), old = season.name;
    var ns;
    try { ns = FR.nextSeason(FR.state); } catch (e) { console.error(e); ns = null; }
    if (!ns) { UI.toast('Das ging nicht. Sind alle Aufsteiger gewählt?'); return; }
    UI.viewIdx = null; UI.opts = {};
    FR.saveNow();
    UI.go('#/start');
    UI.toast('Willkommen in der Saison ' + ns.name);
    file.then(function (x) {
      if (x) UI.toast(x.fehler ? 'Die Sicherung der Saison ' + old + ' als Datei ging nicht: ' + x.fehler : 'Die Saison ' + old + ' liegt auch als Datei auf deinem PC');
    });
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
    UI.viewIdx = null; UI.opts = {}; UI.backupList = null; UI.menuFresh = false;
    UI.go(FR.olsDue(st) ? '#/oberligen' : '#/start'); UI.toast(msg); UI.refreshSaves();
  };
  UI.actions.downloadBackup = function (b) {
    var key = b.getAttribute('data-key');
    var m = UI.saveMeta(key) || { season: '', at: '' };
    (key === FR.slot ? FR.saveNow() : Promise.resolve()).then(function () { return FR.backupBlob(key); }).then(function (blob) {
      var gz = blob.type !== 'application/json';
      download(blob, 'fussballrechner-sicherung-' + m.season.replace('/', '-') + '-' + (m.at || m.updated || '').slice(0, 10) + (gz ? '.json.gz' : '.json'));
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
  // Knöpfe zum Simulieren: einer (data-k) oder alle
  UI.actions.simToggle = function (el) {
    var k = el.getAttribute('data-k'), sim = {};
    UI.SIM_BUTTONS.forEach(function (b) { sim[b[0]] = k === '*' || k === b[0] ? el.checked : UI.simOn(b[0]); });
    FR.state.settings.sim = sim; FR.save(); UI.renderKeep();
    var again = document.querySelector('[data-act-change="simToggle"][data-k="' + k + '"]'); if (again) again.focus({ preventScroll: true });
  };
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
        UI.confirm('Spielstand ersetzen?', 'Der geladene Stand hat ' + st.seasons.length + ' Saisons. Er ersetzt den Stand im laufenden Slot; der jetzige kommt vorher in dessen Zwischenspeicher.', 'Ersetzen', function () {
          FR.backup('Vor dem Laden einer Datei').then(function () { UI.replaceState(st, 'Spielstand geladen'); });
        });
      }).catch(function (e) { UI.toast(e.message || 'Datei nicht lesbar'); });
    };
    inp.click();
  };

})(globalThis.FR = globalThis.FR || {});
