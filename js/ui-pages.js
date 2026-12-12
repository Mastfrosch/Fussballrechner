/* Fußballrechner – Seiten: Start, Spielwochen, Ligen, Pokale. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;

  function seg(name, items, cur) {
    return '<div class="seg">' + items.map(function (i) {
      return '<button data-act="opt" data-opt="' + name + '" data-val="' + i[0] + '" class="' + (cur === i[0] ? 'on' : '') + '">' + esc(i[1]) + '</button>';
    }).join('') + '</div>';
  }
  UI.actions.opt = function (b) { UI.opts[b.getAttribute('data-opt')] = b.getAttribute('data-val'); UI.render(); };
  UI.seg = seg;

  // ---------- Spielwochen ----------
  // Je Spielwoche: welche Ligen (Spieltag), welche Pokalrunden, Relegation; dazu offene Spiele.
  var weekMemo = {};
  UI.weekPlan = function (season) {
    var k = season.year + ':' + FR.version;
    if (weekMemo.k === k) return weekMemo.v;
    var W = season.weeks.map(function (w, i) {
      return { i: i, n: i + 1, type: w.type, label: w.label || '', leagues: [], cups: [], land: [], rel: [], open: 0, total: 0, pending: 0 };
    });
    FR.LEAGUES.forEach(function (l) {
      var pack = season.leagues[l.id];
      pack.weeks.forEach(function (wk, d) {
        var games = pack.days[d];
        W[wk].leagues.push({ lid: l.id, md: d + 1 });
        W[wk].total += games.length;
        W[wk].open += games.filter(function (m) { return !FR.played(m); }).length;
      });
    });
    FR.cupList(season).forEach(function (cup) {
      cup.weeks.forEach(function (wk, ri) {
        var r = cup.rounds[ri];
        (cup.key === 'dfb' ? W[wk].cups : W[wk].land).push({ cup: cup, ri: ri });
        if (r) { W[wk].total += r.ties.length; W[wk].open += r.ties.filter(function (t) { return !FR.cupWinner(t); }).length; }
        else W[wk].pending++;
      });
    });
    (season.relWeeks || []).forEach(function (wk, leg) {
      Object.keys(FR.RELEGATION).forEach(function (target) {
        W[wk].rel.push({ target: target, leg: leg });
        var tie = season.relegation && season.relegation[target];
        if (tie) { W[wk].total++; if (!FR.played(tie.legs[leg])) W[wk].open++; }
        else W[wk].pending++;
      });
    });
    W.forEach(function (w) { w.isOpen = w.open > 0 || w.pending > 0; });
    weekMemo = { k: k, v: W };
    return W;
  };
  UI.weekTitle = function (w) {
    var parts = [];
    if (w.cups.length) parts.push('DFB-Pokal ' + w.cups[0].cup.names[w.cups[0].ri]);
    if (w.leagues.length) {
      var top = w.leagues[0];
      parts.push(FR.L[top.lid].name + ' ' + top.md + '. Spieltag');
    }
    if (w.land.length) {
      var names = {};
      w.land.forEach(function (x) { names[x.cup.names[x.ri]] = 1; });
      parts.push('Landespokale ' + Object.keys(names).join('/'));
    }
    if (w.rel.length) parts.push('Relegation ' + (w.rel[0].leg ? 'Rückspiele' : 'Hinspiele'));
    return parts.join(' · ');
  };
  UI.weekType = function (w) { return w.type === 'MW' ? 'unter der Woche' : 'Wochenende'; };
  UI.nextOpenWeek = function (season) {
    var W = UI.weekPlan(season);
    for (var i = 0; i < W.length; i++) if (W[i].isOpen) return W[i];
    return null;
  };
  UI.kick = function (wd, t) { return (wd || '') + ' ' + (t || ''); };

  // ---------- Darstellung einzelner Spiele ----------
  UI.leagueGame = function (season, lid, md, i, m) {
    return UI.gameRow({ h: m[0], a: m[1], hg: m[2], ag: m[3], key: 'L|' + lid + '|' + md + '|' + i, editable: FR.editable(season), time: UI.kick(m[4], m[5]) });
  };
  UI.leagueDayGames = function (season, lid, md) {
    var games = season.leagues[lid].days[md - 1].map(function (m, i) { return { m: m, i: i, wd: m[4], time: m[5] }; });
    return games.sort(FR.byKickoff).map(function (x) { return UI.leagueGame(season, lid, md, x.i, x.m); }).join('');
  };
  UI.cupGame = function (season, cup, ri, ti, t) {
    var editable = FR.editable(season) && ri === cup.rounds.length - 1;
    var key = 'C|' + cup.key + '|' + ri + '|' + ti;
    var extra = '';
    if (t.hg != null && t.ag != null && t.hg === t.ag) {
      extra = '<div class="extra"><span class="xl">n.V.</span>' + UI.scoreBox(key, t.eh, t.ea, editable, 'e');
      if (t.eh != null && t.ea != null && t.eh === t.ea) extra += '<span class="xl">i.E.</span>' + UI.scoreBox(key, t.ph, t.pa, editable, 'p');
      extra += '</div>';
    }
    return UI.gameRow({ h: t.h, a: t.a, hg: t.hg, ag: t.ag, key: key, editable: editable, extra: extra, winner: FR.cupWinner(t),
      time: UI.kick(t.d, t.t), tag: t.n ? 'neutral' : '' });
  };
  UI.cupRoundGames = function (season, cup, ri) {
    var r = cup.rounds[ri];
    return r.ties.map(function (t, ti) { return { t: t, ti: ti, wd: t.d, time: t.t }; }).sort(FR.byKickoff)
      .map(function (x) { return UI.cupGame(season, cup, ri, x.ti, x.t); }).join('');
  };
  UI.relegationBox = function (season, target, onlyLeg) {
    var tie = season.relegation && season.relegation[target];
    var pair = FR.RELEGATION[target];
    var wk = season.relWeeks || [];
    var head = '<div class="card-head"><h3>Relegation zur ' + esc(FR.L[target].name) + '</h3><span class="grow"></span><span class="muted">Zweiter ' + esc(FR.L[pair[0]].short) + ' gegen Zweiter ' + esc(FR.L[pair[1]].short) + '</span></div>';
    if (!tie) return '<div class="card">' + head + '<div class="card-body note">Die Relegation wird angesetzt, sobald beide Regionalligen fertig gespielt sind (Spielwoche ' + (wk[0] + 1) + ' und ' + (wk[1] + 1) + ').</div></div>';
    var editable = FR.editable(season);
    var rows = tie.legs.map(function (m, i) {
      if (onlyLeg != null && i !== onlyLeg) return '';
      return UI.gameRow({ h: m[0], a: m[1], hg: m[2], ag: m[3], key: 'R|' + target + '|' + i, editable: editable,
        time: UI.kick(m[4], m[5]), tag: (i ? 'Rückspiel' : 'Hinspiel') + (onlyLeg == null ? ', SW ' + (wk[i] + 1) : '') });
    }).join('');
    var extra = '';
    if (FR.tieNeedsExtra(tie) && onlyLeg !== 0) {
      var x = tie.ext || {};
      extra = '<div class="card-body inline"><span class="muted">Rückspiel nach Verlängerung</span>' + UI.scoreBox('R|' + target + '|x', x.eh, x.ea, editable, 'e');
      if (x.eh != null && x.ea != null && x.eh === x.ea) extra += '<span class="muted">Elfmeterschießen</span>' + UI.scoreBox('R|' + target + '|x', x.ph, x.pa, editable, 'p');
      extra += '</div>';
    }
    var w = FR.tieWinner(tie);
    var res = w ? '<div class="card-body"><b>' + esc(FR.nameOf(w)) + '</b> steigt in die ' + esc(FR.L[target].name) + ' auf.</div>' : '';
    if (tie.stale) res += '<div class="card-body note">Achtung: Die Regionalliga-Tabellen haben sich geändert. Die Paarung passt nicht mehr zu den Zweiten. Lösche die Relegationsergebnisse, dann wird neu angesetzt.</div>';
    return '<div class="card">' + head + '<div class="games">' + rows + '</div>' + extra + res + '</div>';
  };

  // ---------- Start ----------
  UI.pages.start = function () {
    var season = FR.current(FR.state);
    var p = FR.progress(season);
    var next = UI.nextOpenWeek(season);
    var pct = p.leaguesTotal ? Math.round(100 * p.leagues / p.leaguesTotal) : 0;
    var banner = '';
    if (season.status === 'done') banner = '<div class="banner"><div class="grow"><strong>Alle Spiele der Saison ' + season.name + ' sind gespielt.</strong><br>Im Saisonabschluss siehst du Auf- und Absteiger, wählst die Amateur-Aufsteiger und startest die neue Saison.</div><a class="btn pri" href="#/abschluss">Zum Saisonabschluss</a></div>';
    else if (next) banner = '<div class="banner"><div class="grow"><strong>Spielwoche ' + next.n + ' von ' + season.weeks.length + ' · ' + UI.weekType(next) + '</strong><br>' + esc(UI.weekTitle(next)) +
      (next.open ? ' · ' + next.open + ' offene Spiele' : '') + '</div><a class="btn pri" href="#/woche/' + next.n + '">Ergebnisse eintragen</a></div>';
    var kpi = '<div class="kpi">' +
      '<div class="card"><b>' + season.name + '</b><span>Saison ' + (FR.state.seasons.length) + ' im Rechner</span></div>' +
      '<div class="card"><b>' + pct + ' %</b><span>Ligaspiele gespielt (' + FR.fmt(p.leagues) + ' von ' + FR.fmt(p.leaguesTotal) + ')</span></div>' +
      '<div class="card"><b>' + FR.fmt(p.cups.played) + '</b><span>Pokalspiele entschieden (' + FR.fmt(p.cups.total) + ' angesetzt)</span></div>' +
      '<div class="card"><b>' + FR.fmt(FR.allMatches().length) + '</b><span>Spiele insgesamt in deiner Fußballwelt</span></div></div>';
    var cards = FR.LEAGUES.map(function (l) {
      var tab = FR.table(season, l.id);
      var c = FR.leagueCount(season, l.id);
      return '<a class="lc" href="#/liga/' + l.id + '"><h3><span>' + esc(l.name) + '</span><span class="muted">' + FR.currentMatchday(season, l.id) + '. Sp.</span></h3>' +
        tab.slice(0, 3).map(function (r) { return '<div class="row"><span class="muted">' + r.pl + '.</span>' + UI.crest(r.id) + '<span class="club-name">' + esc(FR.shortName(r.id)) + '</span><span class="num">' + r.pkt + '</span></div>'; }).join('') +
        '<div class="bar"><i style="width:' + (c.total ? 100 * c.played / c.total : 0) + '%"></i></div></a>';
    }).join('');
    var dfb = season.cups.dfb, lastR = dfb.rounds[dfb.rounds.length - 1];
    var champ = FR.cupChampion(dfb);
    var cupBox = '<div class="card"><div class="card-head"><h3>DFB-Pokal</h3><span class="grow"></span><a class="btn small" href="#/pokal/dfb">Öffnen</a></div><div class="card-body">' +
      (champ ? '<b>Pokalsieger: </b>' + UI.club(champ) : '<b>' + esc(lastR.name) + '</b> · Spielwoche ' + (dfb.weeks[dfb.rounds.length - 1] + 1) + ' · ' + lastR.ties.filter(function (t) { return FR.cupWinner(t); }).length + ' von ' + lastR.ties.length + ' Spielen entschieden' +
        (FR.cupRoundDone(lastR) ? ' · <button class="btn small pri" data-act="drawNext" data-key="dfb">' + esc(dfb.names[dfb.rounds.length]) + ' auslosen</button>' : '')) + '</div></div>';
    var chron = FR.chronicle(season).slice(-12).reverse();
    var icons = { meister: '🏆', pokalsieg: '🏆', sensation: '⚡', kantersieg: '💥' };
    var feed = '<div class="card"><div class="card-head"><h3>Chronik der Saison</h3></div>' + (chron.length ? '<ul class="feed">' + chron.map(function (c) {
      return '<li><span class="ic">' + (icons[c.kind] || '•') + '</span><span>' + esc(c.text) + '</span><span class="muted nowrap">SW ' + ((c.wk || 0) + 1) + '</span></li>';
    }).join('') + '</ul>' : '<div class="empty">Noch keine besonderen Ereignisse. Trag die ersten Ergebnisse ein.</div>') + '</div>';
    var rank = FR.ansehenRanking(season.year).slice(0, 10);
    var rep = '<div class="card"><div class="card-head"><h3>Ansehen: Top 10</h3><span class="grow"></span><a class="btn small" href="#/ansehen">Rangliste</a></div><div class="card-body flush"><table class="t"><tbody>' +
      rank.map(function (r) { return '<tr><td class="pos">' + r.rank + '</td><td class="l team">' + UI.club(r.id) + '</td><td class="num">' + FR.fmt(r.v) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    var tools = FR.state.settings.tools ? '<div class="card" style="margin-top:16px"><div class="card-head"><h3>Testwerkzeuge</h3></div><div class="card-body inline">' +
      '<button class="btn" data-act="simSeason">Ganze Saison auswürfeln</button><button class="btn" data-act="simLeagues">Nur Ligen auswürfeln</button><button class="btn" data-act="simCups">Pokale auswürfeln</button>' +
      '<span class="note">Würfelt alle offenen Spiele nach Ansehen aus. Nur zum Testen.</span></div></div>' : '';
    return banner + kpi + '<div class="grid cols-2"><div><div class="league-cards">' + cards + '</div>' + tools + '</div><div class="grid">' + cupBox + feed + rep + '</div></div>';
  };
  UI.actions.simSeason = function () { FR.simSeason(FR.current(FR.state)); UI.render(); UI.toast('Saison ausgewürfelt'); };
  UI.actions.simLeagues = function () { var s = FR.current(FR.state); FR.simLeagues(s); FR.simRelegation(s); UI.render(); };
  UI.actions.simCups = function () { FR.simCups(FR.current(FR.state)); UI.render(); };

  // ---------- Liga ----------
  var LEAGUE_TABS = [['tabelle', 'Tabelle & Spieltag'], ['kreuz', 'Kreuztabelle'], ['verlauf', 'Tabellenverlauf'], ['statistik', 'Statistik'], ['ewig', 'Ewige Tabelle'], ['historie', 'Meister & Historie']];
  UI.pages.liga = function (route) {
    var lid = FR.L[route[1]] ? route[1] : 'BL';
    var tab = route[2] || 'tabelle';
    var season = UI.viewSeason();
    var l = FR.L[lid];
    var head = '<div class="page-head"><h1>' + esc(l.name) + '</h1><span class="sub">' + season.name + (season.status === 'closed' ? ' · abgeschlossen' : '') + '</span></div>' +
      '<div class="tabs">' + LEAGUE_TABS.map(function (t) { return '<a href="#/liga/' + lid + '/' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    var body = (UI.leagueTabs[tab] || UI.leagueTabs.tabelle)(season, lid, route);
    return head + body;
  };
  UI.leagueTabs = {};
  UI.leagueTabs.tabelle = function (season, lid, route) {
    var side = UI.opts.side || 'all';
    var days = season.leagues[lid].days;
    var half = days.length / 2;
    var o = side === 'home' ? { side: 'home' } : side === 'away' ? { side: 'away' } : side === 'h1' ? { to: half } : side === 'h2' ? { from: half + 1 } : {};
    var rows = FR.table(season, lid, o);
    var mdKey = 'md:' + lid + ':' + season.year;
    var md = +(route[3] || UI.opts[mdKey] || FR.currentMatchday(season, lid));
    md = Math.max(1, Math.min(days.length, md));
    UI.opts[mdKey] = md;
    var left = '<div class="card"><div class="card-head"><h2>Tabelle</h2><span class="grow"></span>' +
      seg('side', [['all', 'Gesamt'], ['home', 'Heim'], ['away', 'Auswärts'], ['h1', 'Hinrunde'], ['h2', 'Rückrunde']], side) + '</div>' +
      '<div class="card-body flush">' + UI.table(season, lid, rows, { form: true, rep: true, side: side !== 'all' }) + '</div>' + UI.legendFor(lid) + '</div>';
    var list = UI.leagueDayGames(season, lid, md);
    var wk = season.leagues[lid].weeks[md - 1] + 1;
    var opts = days.map(function (d, i) {
      var done = d.every(FR.played);
      return '<option value="#/liga/' + lid + '/tabelle/' + (i + 1) + '"' + (i + 1 === md ? ' selected' : '') + '>' + (i + 1) + '. Spieltag' + (done ? ' ✓' : '') + '</option>';
    }).join('');
    var tools = FR.state.settings.tools && FR.editable(season) ? '<button class="btn small" data-act="simDay" data-lid="' + lid + '" data-md="' + md + '">Auswürfeln</button>' : '';
    var right = '<div class="card"><div class="card-head"><h2>' + md + '. Spieltag</h2><a class="muted" href="#/woche/' + wk + '">Spielwoche ' + wk + '</a><span class="grow"></span><div class="md-nav">' + tools +
      '<a class="btn small" href="#/liga/' + lid + '/tabelle/' + Math.max(1, md - 1) + '">‹</a><select class="field" data-nav>' + opts + '</select>' +
      '<a class="btn small" href="#/liga/' + lid + '/tabelle/' + Math.min(days.length, md + 1) + '">›</a></div></div><div class="games">' + list + '</div></div>';
    var extra = '';
    var target = Object.keys(FR.RELEGATION).filter(function (t) { return t === lid || FR.RELEGATION[t].indexOf(lid) >= 0; })[0];
    if (target) extra = UI.relegationBox(season, target);
    return '<div class="grid cols-2"><div>' + left + '</div><div class="grid" style="align-content:start">' + right + extra + '</div></div>';
  };
  UI.actions.simDay = function (b) { FR.simLeagues(FR.current(FR.state), b.getAttribute('data-lid'), +b.getAttribute('data-md')); UI.render(); };

  UI.leagueTabs.kreuz = function (season, lid) {
    var teams = FR.table(season, lid).map(function (r) { return r.id; });
    var res = {};
    FR.leagueGames(season, lid).forEach(function (g) { res[g.h + '>' + g.a] = g; });
    var head = '<tr><th></th>' + teams.map(function (id) { return '<th title="' + esc(FR.nameOf(id)) + '" style="text-align:center">' + UI.crest(id) + '</th>'; }).join('') + '</tr>';
    var body = teams.map(function (h) {
      return '<tr><td class="l team">' + UI.club(h, { short: true }) + '</td>' + teams.map(function (a) {
        if (h === a) return '<td style="background:#e9edf2"></td>';
        var g = res[h + '>' + a];
        var c = g && g.hg != null ? (g.hg > g.ag ? 'color:var(--green)' : g.hg < g.ag ? 'color:var(--red)' : 'color:var(--mute)') : '';
        return '<td style="text-align:center;font-weight:700;' + c + '" title="' + esc(FR.nameOf(h) + ' – ' + FR.nameOf(a) + (g ? ', ' + g.md + '. Spieltag' : '')) + '">' + (g && g.hg != null ? g.hg + ':' + g.ag : '<span class="muted">·</span>') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Kreuztabelle</h2><span class="note">Zeile = Heimmannschaft, Spalte = Gast</span></div><div class="card-body flush" style="overflow-x:auto"><table class="t">' + head + body + '</table></div></div>';
  };

  UI.leagueTabs.verlauf = function (season, lid) {
    var hist = FR.positionHistory(season, lid);
    var teams = FR.table(season, lid).map(function (r) { return r.id; });
    var key = 'trend:' + lid + ':' + season.year;
    var sel = UI.opts[key] || teams.slice(0, 4);
    UI.opts[key] = sel;
    var colors = ['#ff7a00', '#2b6db0', '#1e8a4b', '#c33a2c', '#7656c2', '#d98a00', '#0f8f8f', '#a33f8f'];
    var W = 1000, H = 420, pl = 40, pr = 20, pt = 16, pb = 30, n = teams.length, days = hist.days;
    var x = function (d) { return pl + (days > 1 ? (d - 1) * (W - pl - pr) / (days - 1) : 0); };
    var y = function (p) { return pt + (p - 1) * (H - pt - pb) / Math.max(1, n - 1); };
    var grid = '';
    for (var p = 1; p <= n; p++) grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(p) + '" y2="' + y(p) + '" stroke="#eef1f5"/><text x="' + (pl - 8) + '" y="' + (y(p) + 4) + '" text-anchor="end">' + p + '</text>';
    for (var d = 1; d <= days; d++) if (d === 1 || d % 5 === 0 || d === days) grid += '<text x="' + x(d) + '" y="' + (H - 8) + '" text-anchor="middle">' + d + '</text>';
    var lines = sel.map(function (id, i) {
      var pts = (hist.rows[id] || []).map(function (pos, k) { return x(k + 1) + ',' + y(pos); }).join(' ');
      return '<polyline points="' + pts + '" fill="none" stroke="' + colors[i % colors.length] + '" stroke-width="3" stroke-linejoin="round"/>';
    }).join('');
    var svg = days ? '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' + grid + lines + '</svg>' : '<div class="empty">Noch kein Spieltag gespielt.</div>';
    var chips = teams.map(function (id) {
      var i = sel.indexOf(id);
      return '<button class="pick' + (i >= 0 ? ' on' : '') + '" data-act="trend" data-key="' + key + '" data-id="' + id + '" style="' + (i >= 0 ? 'border-color:' + colors[i % colors.length] : '') + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.shortName(id)) + '</span></button>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Tabellenverlauf</h2><span class="note">Platz nach jedem Spieltag. Vereine anklicken, um sie ein- oder auszublenden (bis zu 8).</span></div><div class="card-body">' + svg + '</div><div class="pick-grid">' + chips + '</div></div>';
  };
  UI.actions.trend = function (b) {
    var key = b.getAttribute('data-key'), id = b.getAttribute('data-id');
    var sel = UI.opts[key] || [];
    var i = sel.indexOf(id);
    if (i >= 0) sel.splice(i, 1); else if (sel.length < 8) sel.push(id);
    UI.opts[key] = sel; UI.render();
  };

  // Eine Zeile mit Spielpaarung für Tabellen: [Info] [Name Wappen 2:1 Wappen Name]
  function matchLine(m, showSeason) {
    var extra = m.eh != null ? 'n.V. ' + m.eh + ':' + m.ea + (m.ph != null ? ', i.E. ' + m.ph + ':' + m.pa : '') : '';
    return '<tr><td class="l muted">' + (showSeason ? FR.seasonName(m.y) + ', ' : '') + esc(m.rd) + '</td><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag, { extra: extra }) + '</td></tr>';
  }
  UI.matchLine = matchLine;

  UI.leagueTabs.statistik = function (season, lid) {
    var games = FR.leagueGames(season, lid).filter(function (g) { return g.hg != null; });
    var tab = FR.table(season, lid);
    if (!games.length) return '<div class="card"><div class="empty">Noch keine Spiele in dieser Saison.</div></div>';
    var goals = games.reduce(function (s, g) { return s + g.hg + g.ag; }, 0);
    var hw = games.filter(function (g) { return g.hg > g.ag; }).length, dr = games.filter(function (g) { return g.hg === g.ag; }).length;
    var kpi = '<div class="kpi"><div class="card"><b>' + (goals / games.length).toFixed(2).replace('.', ',') + '</b><span>Tore pro Spiel (' + goals + ' Tore)</span></div>' +
      '<div class="card"><b>' + Math.round(100 * hw / games.length) + ' %</b><span>Heimsiege</span></div>' +
      '<div class="card"><b>' + Math.round(100 * dr / games.length) + ' %</b><span>Unentschieden</span></div>' +
      '<div class="card"><b>' + Math.round(100 * (games.length - hw - dr) / games.length) + ' %</b><span>Auswärtssiege</span></div></div>';
    var top = function (title, list, val) {
      return '<div class="card"><div class="card-head"><h3>' + title + '</h3></div><div class="card-body flush"><table class="t"><tbody>' + list.slice(0, 5).map(function (r, i) {
        return '<tr><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(r.id) + '</td><td class="num"><b>' + val(r) + '</b></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    };
    var by = function (fn, desc) { return tab.slice().sort(function (a, b) { return desc ? fn(b) - fn(a) : fn(a) - fn(b); }); };
    var big = games.slice().sort(function (a, b) { return Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag) || (b.hg + b.ag) - (a.hg + a.ag); }).slice(0, 8);
    var bigBox = '<div class="card"><div class="card-head"><h3>Höchste Siege der Saison</h3></div><div class="card-body flush"><table class="t"><tbody>' +
      big.map(function (g) { return matchLine({ rd: g.md + '. Spieltag', h: g.h, a: g.a, hg: g.hg, ag: g.ag }); }).join('') + '</tbody></table></div></div>';
    var home = FR.table(season, lid, { side: 'home' }), away = FR.table(season, lid, { side: 'away' });
    return kpi + '<div class="grid cols-3">' +
      top('Beste Offensive', by(function (r) { return r.tg; }, true), function (r) { return r.tg + ' Tore'; }) +
      top('Beste Defensive', by(function (r) { return r.gt; }, false), function (r) { return r.gt + ' Gegentore'; }) +
      top('Meiste Siege', by(function (r) { return r.s; }, true), function (r) { return r.s; }) +
      top('Beste Heimmannschaft', home, function (r) { return r.pkt + ' Pkt.'; }) +
      top('Beste Auswärtsmannschaft', away, function (r) { return r.pkt + ' Pkt.'; }) +
      top('Meiste Unentschieden', by(function (r) { return r.u; }, true), function (r) { return r.u; }) +
      '</div><div style="margin-top:16px">' + bigBox + '</div>';
  };

  UI.leagueTabs.ewig = function (season, lid) {
    var rows = FR.eternalTable(lid);
    if (!rows.length) return '<div class="card"><div class="empty">Noch keine Daten.</div></div>';
    var body = rows.map(function (r) {
      return '<tr><td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + '</td><td>' + r.j + '</td><td>' + r.sp + '</td><td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td><td>' + r.tg + ':' + r.gt + '</td><td>' + FR.signed(r.td) + '</td><td class="pts">' + r.pkt + '</td><td>' + (r.titles || '') + '</td><td>' + (r.best ? r.best + '.' : '–') + '</td></tr>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Ewige Tabelle ' + esc(FR.L[lid].name) + '</h2><span class="note">Alle Spielzeiten seit Start, drei Punkte pro Sieg. Die laufende Saison zählt mit.</span></div><div class="card-body flush">' +
      '<table class="t"><thead><tr><th>#</th><th class="l">Verein</th><th>Jahre</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff</th><th>Pkt</th><th>Titel</th><th>Beste</th></tr></thead><tbody>' + body + '</tbody></table></div></div>';
  };

  UI.leagueTabs.historie = function (season, lid, route) {
    var champs = FR.champions(lid);
    var list = champs.length ? '<table class="t"><thead><tr><th class="l">Saison</th><th class="l">Meister</th><th>Pkt</th><th class="l">Zweiter</th></tr></thead><tbody>' + champs.map(function (c) {
      return '<tr><td class="l"><a href="#/archiv/saison/' + c.y + '/' + lid + '">' + c.name + '</a></td><td class="l team">' + UI.club(c.id) + '</td><td>' + c.pkt + '</td><td class="l team">' + UI.club(c.second) + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div class="empty">Noch keine abgeschlossene Saison.</div>';
    var titles = {};
    champs.forEach(function (c) { titles[c.id] = (titles[c.id] || 0) + 1; });
    var rec = Object.keys(titles).sort(function (a, b) { return titles[b] - titles[a]; }).map(function (id) {
      return '<tr><td class="l team">' + UI.club(id) + '</td><td class="num"><b>' + titles[id] + '</b></td></tr>';
    }).join('');
    return '<div class="grid cols-2"><div class="card"><div class="card-head"><h2>Meister</h2></div><div class="card-body flush">' + list + '</div></div>' +
      '<div class="card"><div class="card-head"><h2>Meistertitel je Verein</h2></div><div class="card-body flush">' + (rec ? '<table class="t"><tbody>' + rec + '</tbody></table>' : '<div class="empty">–</div>') + '</div></div></div>';
  };

  // ---------- Pokal ----------
  UI.pages.pokal = function (route) {
    var season = UI.viewSeason();
    var key = route[1] || 'dfb';
    var cup = FR.cupByKey(season, key);
    if (!cup) return '<div class="card"><div class="empty">Diesen Pokal gibt es in der Saison ' + season.name + ' nicht.</div></div>';
    var tab = route[2] || 'runden';
    var base = '#/pokal/' + encodeURIComponent(key);
    var champ = FR.cupChampion(cup);
    var head = '<div class="page-head"><h1>' + esc(cup.name) + '</h1><span class="sub">' + season.name + ' · ' + cup.teams.length + ' Teilnehmer</span><span class="grow"></span>' +
      (champ ? '<span class="badge gold" style="background:var(--accent2);padding:6px 12px;border-radius:14px;font-weight:700">Pokalsieger: ' + esc(FR.nameOf(champ)) + '</span>' : '') + '</div>' +
      '<div class="tabs"><a href="' + base + '" class="' + (tab === 'runden' ? 'on' : '') + '">Runden</a><a href="' + base + '/teilnehmer" class="' + (tab === 'teilnehmer' ? 'on' : '') + '">Teilnehmer</a><a href="' + base + '/sieger" class="' + (tab === 'sieger' ? 'on' : '') + '">Siegerliste</a></div>';
    if (tab === 'teilnehmer') {
      var by = {};
      cup.teams.forEach(function (id) { var lv = FR.leagueOf(season, id) || 'AM'; (by[lv] || (by[lv] = [])).push(id); });
      var order = FR.LEAGUES.map(function (l) { return l.id; }).concat(['AM']);
      return head + '<div class="grid cols-auto">' + order.filter(function (k) { return by[k]; }).map(function (k) {
        return '<div class="card"><div class="card-head"><h3>' + esc(k === 'AM' ? 'Amateurliga' : FR.L[k].name) + '</h3><span class="muted">' + by[k].length + '</span></div><div class="card-body">' +
          by[k].map(function (id) { return '<div style="padding:3px 0">' + UI.club(id) + '</div>'; }).join('') + '</div></div>';
      }).join('') + '</div>';
    }
    if (tab === 'sieger') {
      var wins = FR.cupWinners(key);
      return head + '<div class="card"><div class="card-body flush">' + (wins.length ? '<table class="t"><thead><tr><th class="l">Saison</th><th class="l">Sieger</th><th>Finale</th><th class="l">Finalgegner</th></tr></thead><tbody>' + wins.map(function (w) {
        return '<tr><td class="l">' + w.name + '</td><td class="l team">' + UI.club(w.id) + '</td><td>' + esc(w.score) + '</td><td class="l team">' + UI.club(w.fin) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">Noch kein Pokalsieger.</div>') + '</div></div>';
    }
    var editable = FR.editable(season);
    var rounds = cup.rounds.map(function (r, ri) {
      var last = ri === cup.rounds.length - 1;
      var done = FR.cupRoundDone(r);
      var btns = '';
      if (editable && last && !r.ties.some(function (t) { return t.hg != null; })) btns += '<button class="btn small" data-act="redraw" data-key="' + esc(key) + '">Neu auslosen</button>';
      if (editable && last && done && r.name !== 'Finale') btns += '<button class="btn small pri" data-act="drawNext" data-key="' + esc(key) + '">' + esc(cup.names[ri + 1]) + ' auslosen</button>';
      if (editable && last && FR.state.settings.tools && !done) btns += '<button class="btn small" data-act="simRound" data-key="' + esc(key) + '">Auswürfeln</button>';
      var games = UI.cupRoundGames(season, cup, ri);
      return '<div class="card round"><div class="card-head"><h2>' + esc(r.name) + '</h2><a class="muted" href="#/woche/' + (cup.weeks[ri] + 1) + '">Spielwoche ' + (cup.weeks[ri] + 1) + '</a><span class="tag">' + r.ties.filter(function (t) { return FR.cupWinner(t); }).length + ' von ' + r.ties.length + ' entschieden</span><span class="grow"></span>' + btns + '</div><div class="games">' + games + '</div></div>';
    }).reverse().join('');
    var upcoming = cup.rounds.length < cup.names.length ? '<p class="note">Noch auszulosen: ' + cup.names.slice(cup.rounds.length).map(function (n, i) { return esc(n) + ' (Spielwoche ' + (cup.weeks[cup.rounds.length + i] + 1) + ')'; }).join(', ') + '</p>' : '';
    var rule = key === 'dfb' ? '<p class="note">1. Runde: Die 32 stärksten Vereine (Liga, dann Ansehen) treffen auf die übrigen 32, die Kleineren haben Heimrecht. Bis zum Viertelfinale spielt ein Verein ab der 3. Bundesliga abwärts zu Hause, wenn er klassentiefer ist. Finale in Berlin.</p>' : '<p class="note">Der klassentiefere Verein hat Heimrecht. Der Sieger spielt in der nächsten Saison im DFB-Pokal.</p>';
    return head + upcoming + rounds + rule;
  };
  UI.actions.drawNext = function (b) { FR.drawNext(FR.current(FR.state), b.getAttribute('data-key')); FR.invalidate(); FR.save(); UI.render(); UI.toast('Ausgelost'); };
  UI.actions.redraw = function (b) { FR.redraw(FR.current(FR.state), b.getAttribute('data-key')); FR.invalidate(); FR.save(); UI.render(); UI.toast('Neu ausgelost'); };
  UI.actions.simRound = function (b) {
    var s = FR.current(FR.state), cup = FR.cupByKey(s, b.getAttribute('data-key')), rep = FR.ansehenAt(s.year);
    cup.rounds[cup.rounds.length - 1].ties.forEach(function (t) { simTie(t, rep); });
    afterSim(s);
  };

  // ---------- Spielwochen ----------
  UI.pages.woche = function (route) {
    var season = UI.viewSeason();
    var W = UI.weekPlan(season);
    var first = UI.nextOpenWeek(season);
    var n = +route[1] || (first ? first.n : W.length);
    n = Math.max(1, Math.min(W.length, n));
    var w = W[n - 1];
    var editable = FR.editable(season);
    var cards = [];
    // DFB-Pokal
    w.cups.forEach(function (x) {
      var cup = x.cup, r = cup.rounds[x.ri];
      var head = '<div class="card-head"><h3><a href="#/pokal/dfb">DFB-Pokal</a> · ' + esc(cup.names[x.ri]) + '</h3><span class="grow"></span>';
      if (r) {
        var btn = editable && FR.state.settings.tools && x.ri === cup.rounds.length - 1 && !FR.cupRoundDone(r) ? '<button class="btn small" data-act="simRound" data-key="dfb">Auswürfeln</button>' : '';
        cards.push('<div class="card">' + head + btn + '</div><div class="games">' + UI.cupRoundGames(season, cup, x.ri) + '</div></div>');
      } else cards.push('<div class="card">' + head + '</div>' + UI.drawHint(season, cup, x.ri) + '</div>');
    });
    // Ligen
    var playing = {};
    w.leagues.forEach(function (x) {
      playing[x.lid] = 1;
      var tools = editable && FR.state.settings.tools ? '<button class="btn small" data-act="simDay" data-lid="' + x.lid + '" data-md="' + x.md + '">Auswürfeln</button>' : '';
      cards.push('<div class="card"><div class="card-head"><h3><a href="#/liga/' + x.lid + '/tabelle/' + x.md + '">' + esc(FR.L[x.lid].name) + '</a> · ' + x.md + '. Spieltag</h3><span class="grow"></span>' + tools + '</div>' +
        '<div class="games">' + UI.leagueDayGames(season, x.lid, x.md) + '</div></div>');
    });
    // Landespokale: eine Karte je Runde, darin je Bundesland
    if (w.land.length) {
      var undrawn = w.land.filter(function (x) { return !x.cup.rounds[x.ri]; });
      var ready = undrawn.filter(function (x) { return x.ri === x.cup.rounds.length && FR.cupRoundDone(x.cup.rounds[x.ri - 1]); });
      var body = w.land.filter(function (x) { return x.cup.rounds[x.ri]; }).map(function (x) {
        return '<div class="day-head"><a href="#/pokal/' + encodeURIComponent(x.cup.key) + '">' + esc(x.cup.key) + '</a> · ' + esc(x.cup.names[x.ri]) + '</div>' + UI.cupRoundGames(season, x.cup, x.ri);
      }).join('');
      var note = undrawn.length ? '<div class="card-body inline"><span class="muted">' + undrawn.length + ' Landespokale sind für diese Woche noch nicht ausgelost' +
        (ready.length < undrawn.length ? ' (erst die vorige Runde fertig spielen)' : '') + '.</span>' +
        (editable && ready.length ? '<button class="btn small pri" data-act="drawLand" data-week="' + w.i + '">' + ready.length + ' auslosen</button>' : '') + '</div>' : '';
      var tl = editable && FR.state.settings.tools && body ? '<button class="btn small" data-act="simLand" data-week="' + w.i + '">Auswürfeln</button>' : '';
      cards.push('<div class="card big"><div class="card-head"><h3>Landespokale</h3><span class="grow"></span>' + tl + '</div>' + note + '<div class="games">' + body + '</div></div>');
    }
    // Relegation
    var relT = {};
    w.rel.forEach(function (x) { if (!relT[x.target]) { relT[x.target] = 1; cards.push(UI.relegationBox(season, x.target, x.leg)); } });
    var free = w.type === 'WE' && w.leagues.length ? FR.LEAGUES.filter(function (l) { return !playing[l.id]; }).map(function (l) { return l.name; }) : [];
    var opts = W.map(function (x) {
      return '<option value="#/woche/' + x.n + '"' + (x.n === n ? ' selected' : '') + '>' + x.n + ' · ' + esc(UI.weekTitle(x)) + (x.isOpen ? '' : ' ✓') + '</option>';
    }).join('');
    var nextOpen = W.slice(n).filter(function (x) { return x.isOpen; })[0];
    var tools = editable && FR.state.settings.tools ? '<button class="btn small" data-act="simWeek" data-week="' + w.i + '">Ganze Woche auswürfeln</button>' : '';
    var status = w.total ? w.total + ' Spiele' + (w.open ? ', ' + w.open + ' offen' : ', alle eingetragen') : '';
    return '<div class="page-head"><h1>Spielwoche ' + n + '</h1><span class="sub">' + UI.weekType(w) + (w.label ? ' · ' + esc(w.label) : '') + (status ? ' · ' + status : '') + '</span><span class="grow"></span><div class="md-nav">' + tools +
      '<a class="btn" href="#/woche/' + Math.max(1, n - 1) + '">‹</a><select class="field" data-nav>' + opts + '</select><a class="btn" href="#/woche/' + Math.min(W.length, n + 1) + '">›</a>' +
      (nextOpen && nextOpen.n !== n + 1 ? '<a class="btn pri" href="#/woche/' + nextOpen.n + '">Nächste offene: ' + nextOpen.n + '</a>' : '') + '</div></div>' +
      '<div class="week-cols' + (cards.length === 1 ? ' single' : '') + '">' + cards.join('') + '</div>' +
      (free.length ? '<p class="note">Spielfrei: ' + esc(free.join(', ')) + '.</p>' : '');
  };
  // Hinweis bzw. Knopf für eine noch nicht ausgeloste Pokalrunde
  UI.drawHint = function (season, cup, ri) {
    var editable = FR.editable(season);
    var prev = cup.rounds[ri - 1];
    if (ri === cup.rounds.length && prev && FR.cupRoundDone(prev)) {
      return '<div class="card-body inline"><span class="muted">Die ' + esc(cup.names[ri - 1]) + ' ist fertig.</span>' + (editable ? '<button class="btn small pri" data-act="drawNext" data-key="' + esc(cup.key) + '">' + esc(cup.names[ri]) + ' auslosen</button>' : '') + '</div>';
    }
    var at = cup.rounds.length - 1;
    return '<div class="card-body note">Wird ausgelost, sobald die ' + esc(cup.names[ri - 1]) + ' fertig ist' + (at >= 0 && at < ri - 1 ? ' (gerade läuft die ' + esc(cup.names[at]) + ')' : '') + '.</div>';
  };
  UI.actions.drawLand = function (b) {
    var s = FR.current(FR.state), w = UI.weekPlan(s)[+b.getAttribute('data-week')];
    var n = 0;
    w.land.forEach(function (x) { if (x.ri === x.cup.rounds.length && FR.drawNext(s, x.cup.key)) n++; });
    FR.invalidate(); FR.save(); UI.render(); UI.toast(n + ' Landespokale ausgelost');
  };
  function simTie(t, rep) {
    if (FR.cupWinner(t)) return;
    var g = FR.simGoals(t.h, t.a, rep, Math.random); t.hg = g[0]; t.ag = g[1];
    if (t.hg === t.ag) { t.eh = t.hg + (Math.random() < 0.5 ? 1 : 0); t.ea = t.ag; if (t.eh === t.ea) { t.ph = 5; t.pa = 4; } }
  }
  function afterSim(s) { FR.syncRelegation(s); s.status = FR.progress(s).done ? 'done' : 'running'; FR.invalidate(); FR.save(); UI.render(); }
  UI.actions.simLand = function (b) {
    var s = FR.current(FR.state), w = UI.weekPlan(s)[+b.getAttribute('data-week')], rep = FR.ansehenAt(s.year);
    w.land.forEach(function (x) { var r = x.cup.rounds[x.ri]; if (r && x.ri === x.cup.rounds.length - 1) r.ties.forEach(function (t) { simTie(t, rep); }); });
    afterSim(s);
  };
  UI.actions.simWeek = function (b) {
    var s = FR.current(FR.state), w = UI.weekPlan(s)[+b.getAttribute('data-week')], rep = FR.ansehenAt(s.year);
    w.leagues.forEach(function (x) { FR.simLeagues(s, x.lid, x.md); });
    w.cups.concat(w.land).forEach(function (x) { var r = x.cup.rounds[x.ri]; if (r && x.ri === x.cup.rounds.length - 1) r.ties.forEach(function (t) { simTie(t, rep); }); });
    w.rel.forEach(function (x) { var tie = s.relegation[x.target]; if (tie && !FR.played(tie.legs[x.leg])) { var g = FR.simGoals(tie.legs[x.leg][0], tie.legs[x.leg][1], rep, Math.random); tie.legs[x.leg][2] = g[0]; tie.legs[x.leg][3] = g[1]; } });
    w.rel.forEach(function (x) { var tie = s.relegation[x.target]; if (tie && FR.tieNeedsExtra(tie) && !FR.tieWinner(tie)) tie.ext = { eh: tie.legs[1][2] + 1, ea: tie.legs[1][3] }; });
    afterSim(s);
  };
})(globalThis.FR = globalThis.FR || {});
