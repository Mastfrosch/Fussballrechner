/* Fußballrechner – Seiten: Start, Ligen, Pokale. */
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


  // ---------- Darstellung einzelner Spiele ----------
  // Hinspielergebnis zu einem Rückrundenspiel
  UI.firstLeg = function (season, lid, md, i) {
    var days = season.leagues[lid].days, half = days.length / 2;
    if (md <= half) return '';
    var m = days[md - 1][i], h = days[md - 1 - half][i];
    if (!h || h[0] !== m[1] || h[1] !== m[0]) {
      h = null;
      for (var d = 0; d < half && !h; d++) days[d].forEach(function (x) { if (x[0] === m[1] && x[1] === m[0]) h = x; });
    }
    return h && FR.played(h) ? h[3] + ':' + h[2] : '';
  };
  UI.leagueGame = function (season, lid, md, i, m) {
    return UI.gameRow({ h: m[0], a: m[1], hg: m[2], ag: m[3], key: 'L|' + lid + '|' + md + '|' + i, editable: FR.editable(season), hin: UI.firstLeg(season, lid, md, i) });
  };
  // Spiele eines Spieltags; offene Termine stehen als „Termin noch offen“ im Plan, der Knopf zum Terminieren sitzt oben
  UI.leagueDayGames = function (season, lid, md) {
    return UI.slotList(season.leagues[lid].days[md - 1].map(function (m, i) {
      return { n: i, wd: m[4], time: m[5], kind: m[6] || '', html: UI.leagueGame(season, lid, md, i, m) };
    }));
  };
  // (P) hinter dem Titelverteidiger, im DFB-Pokal und in jedem Landespokal für den eigenen Sieger der Saison davor
  UI.cupHolderTag = function (season, cup, id) {
    return (cup.key === 'dfb' || FR.isLand(cup)) && FR.cupHolder(season, cup.key) === id ? '<span class="stags"><i class="tg tg-p" title="Titelverteidiger: Sieger der Saison davor">(P)</i></span>' : '';
  };
  UI.cupGame = function (season, cup, ri, ti, t) {
    var editable = FR.editable(season) && FR.cupRoundEditable(cup, ri);
    var key = 'C|' + cup.key + '|' + ri + '|' + ti;
    var flag = UI.koFlag(key, { level: t.hg != null && t.ag != null && t.hg === t.ag, nv: t.nv, ph: t.ph, pa: t.pa }, editable);
    // Liga klein außen am Namen: beim Heimteam links, beim Gast rechts (im DFB-Pokal dunkelblau = Profitopf, orange = Amateurtopf),
    // dazu (P) beim Titelverteidiger
    // unter dem Namen: im DFB-Pokal Bundesland und Liga (Liga dunkelblau = Profitopf, orange = Amateurtopf), im Landespokal nur die Liga
    var marks = {}, lines = {}, pots = UI.potOf(season, cup);
    [t.h, t.a].forEach(function (id) {
      var lg = UI.leagueLabel(season, id, pots);
      lines[id] = FR.isLand(cup) ? [lg] : [esc(FR.team(id).bl || ''), lg];
      marks[id] = UI.cupHolderTag(season, cup, id);
    });
    return UI.gameRow({ h: t.h, a: t.a, hg: t.hg, ag: t.ag, key: key, editable: editable, flag: flag, winner: FR.cupWinner(t), marks: marks, lines: lines, neutral: !!t.n });
  };
  // Topf je Verein im DFB-Pokal ('pro' oder 'am'), sonst null
  var potMemo = {}, potVer = null;
  UI.potOf = function (season, cup) {
    if (cup.key !== 'dfb' || !FR.dfbPots || !cup.teams || !cup.teams.length) return null;
    if (potVer !== FR.version) { potMemo = {}; potVer = FR.version; }
    var k = season.year;
    if (!potMemo[k]) {
      var m = {}, p = FR.dfbPots(season, cup);
      p.pro.forEach(function (id) { m[id] = 'pro'; }); p.am.forEach(function (id) { m[id] = 'am'; });
      potMemo[k] = m;
    }
    return potMemo[k];
  };
  UI.cupRoundGames = function (season, cup, ri) {
    return UI.slotList(cup.rounds[ri].ties.map(function (t, ti) {
      return { n: ti, wd: t.d, time: t.t, kind: t.k || '', neutral: !!t.n, html: UI.cupGame(season, cup, ri, ti, t) };
    }));
  };
  // Entscheidungsspiel über der Tabelle, nur wenn Vereine am Saisonende in allem gleich sind
  UI.deciderBox = function (season, lid) {
    var list = FR.deciders(season, lid);
    if (!list.length) return '';
    var editable = FR.editable(season), pl = {};
    FR.table(season, lid).forEach(function (r) { pl[r.id] = r.pl; });
    var best = Math.min.apply(null, list.map(function (t) { return Math.min(pl[t.h], pl[t.a]); }));
    var rows = UI.slotList(list.map(function (t, i) {
      var key = 'E|' + lid + '|' + i;
      return { n: i, wd: t.d, time: t.t, kind: 'top', neutral: true, html: UI.gameRow({ h: t.h, a: t.a, hg: t.hg, ag: t.ag, key: key, editable: editable, winner: FR.cupWinner(t), neutral: true,
        flag: UI.koFlag(key, { level: t.hg != null && t.hg === t.ag, nv: t.nv, ph: t.ph, pa: t.pa }, editable) }) };
    }));
    return '<div class="card" style="margin-bottom:18px"><div class="card-head"><h2>' + (list.length > 1 ? 'Entscheidungsspiele' : 'Entscheidungsspiel um Platz ' + best) + '</h2><span class="grow"></span><span class="note">Gleich nach Punkten, Tordifferenz, Toren, direktem Vergleich und Auswärtstoren</span></div><div class="games">' + rows + '</div></div>';
  };
  UI.relegationBox = function (season, target) {
    var tie = season.relegation && season.relegation[target];
    var pair = FR.RELEGATION[target];
    var head = '<div class="card-head"><h3>Relegation zur ' + esc(FR.L[target].name) + '</h3><span class="grow"></span><span class="muted">Zweiter ' + esc(FR.L[pair[0]].name) + ' gegen Zweiter ' + esc(FR.L[pair[1]].name) + '</span></div>';
    if (!tie) return '<div class="card">' + head + '<div class="card-body note">' + (season.leagues.BL4 ? 'Die Relegation wird angesetzt, sobald beide Oberligen und die 4. Bundesliga fertig gespielt sind.' : 'Die Relegation wird angesetzt, sobald beide Regionalligen fertig gespielt sind. Sie kommt nach dem letzten Spieltag.') + '</div></div>';
    var editable = FR.editable(season);
    var rows = UI.slotList(tie.legs.map(function (m, i) {
      var o = { h: m[0], a: m[1], hg: m[2], ag: m[3], key: 'R|' + target + '|' + i, editable: editable, tag: i ? 'Rückspiel' : 'Hinspiel' };
      if (i === 1) {
        // Rückspiel: oben n.V./i.E., unten klein das Hinspiel und das Gesamtergebnis, beides aus Sicht des Heimteams
        var x = tie.ext || {};
        o.flag = UI.koFlag(o.key, { level: FR.tieNeedsExtra(tie), nv: x.nv, ph: x.ph, pa: x.pa }, editable);
        if (FR.played(tie.legs[0])) {
          var l1 = tie.legs[0];
          o.bottom = 'Hinspiel ' + l1[3] + ':' + l1[2] + (FR.played(m) ? '\nGesamt ' + (m[2] + l1[3]) + ':' + (m[3] + l1[2]) : '');
        }
      }
      return { n: i, wd: m[4], time: m[5], kind: m[6] || '', html: UI.gameRow(o) };
    }));
    var w = FR.tieWinner(tie);
    var res = w ? '<div class="card-body"><b>' + esc(FR.nameOf(w)) + '</b> steigt in die ' + esc(FR.L[target].name) + ' auf.</div>' : '';
    if (tie.stale) res += '<div class="card-body note">Achtung: Die Tabellen haben sich geändert. Die Paarung passt nicht mehr zu den Zweiten. Lösche die Relegationsergebnisse, dann wird neu angesetzt.</div>';
    return '<div class="card">' + head + '<div class="games">' + rows + '</div>' + res + '</div>';
  };

  UI.actions.simSeason = function () { if (UI.olsFirst()) return; FR.simSeason(FR.current(FR.state)); UI.render(); UI.toast('Saison simuliert'); };
  UI.actions.simLeagues = function () { if (UI.olsFirst()) return; var s = FR.current(FR.state); FR.simLeagues(s); FR.simRelegation(s); UI.render(); };
  UI.actions.simCups = function () { FR.simCups(FR.current(FR.state)); UI.render(); };

  // ---------- Liga ----------
  var LEAGUE_TABS = [['tabelle', 'Tabelle & Spieltag'], ['heimaus', 'Heim/Auswärts'], ['hinrueck', 'Hin-/Rückrunde'], ['kreuz', 'Kreuztabelle'], ['verlauf', 'Tabellenverlauf'], ['statistik', 'Statistik'], ['termine', 'Terminierung'], ['ewig', 'Ewige Tabelle'], ['karte', 'Karte'], ['historie', 'Meister & Historie']];
  UI.LEAGUE_TAB_KEYS = LEAGUE_TABS.map(function (t) { return t[0]; }).concat(['relegation']);
  // Hinweis über den Reitern: Übergangssaison und Ligen, die es nicht mehr gibt
  function leagueNote(season, l) {
    var cur = FR.current(FR.state), next = FR.seasonName(season.year + 1);
    if (l.level === 4 && !season.leagues.BL4 && cur.leagues.BL4) return 'Letzte Saison war ' + FR.seasonName(UI.leagueLast(l.id)) + '. Nachfolger ist die ' + UI.clLeague('BL4', cur.year, '<b>4. Bundesliga</b>') + '. Tabellen, Meister und Rekorde bleiben hier unverändert stehen, siehe auch <a href="#/archiv/frueher">Frühere Ligen</a>.' + (season.umbau ? ' In dieser Übergangssaison kam Platz 3–8 in die 4. Bundesliga, ab Platz 9 ging es in die Regionalliga.' : '');
    if (!season.umbau) return '';
    return l.level === 4 ? '<b>Übergangssaison:</b> Die 4. Liga spielt zum letzten Mal. Platz 1–2 steigt in die 3. Bundesliga auf, Platz 3–8 startet ' + next + ' in der neuen 4. Bundesliga, ab Platz 9 geht es in die Regionalliga.'
      : l.level === 5 ? '<b>Übergangssaison:</b> Der Meister steigt direkt in die neue 4. Bundesliga auf, eine Relegation gibt es nicht mehr. ' + (UI.planFor(season).toOl ? umbauDown(season, l.id) : 'Ab ' + next + ' hat jede Regionalliga 18 Vereine.') : '';
  }
  // Übergangssaison: wie viele aus einer Regionalliga in die neue Oberliga absteigen
  function umbauDown(season, lid) {
    var ols = UI.planFor(season).ols, ol = ols === FR.OLS14 ? FR.L[FR.olOf(lid)].name : 'Oberliga', d = UI.planFor(season).rgDown[lid];
    if (!UI.fromAboveDone(season)) return 'Nach dem jetzigen Stand der 4. Ligen ' + (d ? (d === 1 ? 'steigt der Letzte' : 'steigen die letzten ' + d) + ' in die neue ' + ol + ' ab.' : 'steigt keiner in die neue ' + ol + ' ab.');
    return d ? (d === 1 ? 'Der Letzte steigt' : 'Die letzten ' + d + ' steigen') + ' in die neue ' + ol + ' ab.' : 'In die neue ' + ol + ' steigt keiner ab.';
  }
  UI.pages.liga = function (route) {
    var season = UI.viewSeason();
    if (UI.leaguePair(season, route[1])) return pairPage(season, route);
    var lid = UI.leagueIn(season, FR.L[route[1]] ? route[1] : 'BL');
    var tab = route[2] || 'tabelle';
    var l = FR.L[lid], note = leagueNote(season, l);
    var head = '<div class="page-head"><h1>' + esc(l.name) + '</h1><span class="sub">' + season.name + (season.status === 'closed' ? ' · abgeschlossen' : '') + '</span>' + (FR.current(FR.state).leagues[lid] ? '' : '<span class="comp-tag now">Liga beendet</span>') + '</div>' +
      (note ? '<p class="note lg-note">' + note + '</p>' : '') + '<div class="tabs">' + LEAGUE_TABS.concat(UI.relTargetOf(season, lid) ? [['relegation', 'Relegation']] : []).map(function (t) { return '<a href="#/liga/' + lid + '/' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    if (tab === 'relegation' && !UI.relTargetOf(season, lid)) tab = 'tabelle';
    // vor der Umstellung auf acht Oberligen wird in den bisherigen nichts mehr eingetragen
    if (FR.OLS14.indexOf(lid) >= 0 && season === FR.current(FR.state) && FR.olsDue(FR.state)) return head + UI.olsBanner();
    var body = (UI.leagueTabs[tab] || UI.leagueTabs.tabelle)(season, lid, route);
    return head + body;
  };
  // 4. Bundesliga in einer Saison vor ihrer Zeit: beide 4. Ligen auf einer Seite, jede mit ihren eigenen Tabellen und Zahlen
  function pairPage(season, route) {
    var tab = UI.leagueTabs[route[2]] && route[2] !== 'relegation' ? route[2] : 'tabelle', last = UI.leagueLast(UI.PAIR[0]);
    var head = '<div class="page-head"><h1>4. Liga Nordost und Südwest</h1><span class="sub">' + season.name + (season.status === 'closed' ? ' · abgeschlossen' : '') + '</span><span class="comp-tag now">Vorgänger der 4. Bundesliga</span></div>' +
      '<p class="note lg-note">Bis ' + FR.seasonName(last) + ' gab es statt der ' + UI.clLeague('BL4', FR.current(FR.state).year, '<b>4. Bundesliga</b>') + ' diese beiden Ligen. Rekorde, Statistik, Titel und Ewige Tabelle führt jede Liga für sich.' +
      (season.umbau ? ' In dieser Übergangssaison kam Platz 3–8 in die 4. Bundesliga, ab Platz 9 ging es in die Regionalliga.' : '') + '</p>' +
      '<div class="tabs">' + LEAGUE_TABS.map(function (t) { return '<a href="#/liga/BL4/' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</a>'; }).join('') + '</div>';
    // Karte: alle Vereine beider Ligen auf einer
    if (tab === 'karte') return head + '<div class="map-only">' + UI.clubMap(season.leagues.L4NO.teams.concat(season.leagues.L4SW.teams), '4. Liga Nordost und Südwest', null) + '</div>';
    return head + '<div class="lg-pair' + (tab === 'tabelle' ? ' side' : '') + '">' + UI.PAIR.map(function (lid) {
      // die Ewige Tabelle nennt ihre Liga selbst
      return '<section>' + (tab === 'ewig' ? '' : '<h2 class="lg-pair-h"><a href="#/liga/' + lid + '/' + tab + '" title="Nur diese Liga zeigen">' + esc(FR.L[lid].name) + '</a></h2>') + UI.leagueTabs[tab](season, lid, route) + '</section>';
    }).join('') + '</div>';
  }
  // Liga in den Links einer Ligaseite: auf der gemeinsamen Seite der 4. Ligen bleibt man dort (der Spieltag gilt dann für beide)
  function linkLid(season, lid, route) { return route && UI.leaguePair(season, route[1]) ? route[1] : lid; }
  UI.leagueTabs = {};
  UI.leagueTabs.relegation = function (season, lid) {
    var target = UI.relTargetOf(season, lid);
    return UI.relegationBox(season, target) + '<p class="note">Die Zweiten der ' + FR.RELEGATION[target].map(function (x) { return esc(FR.L[x].name); }).join(' und der ') + ' spielen in Hin- und Rückspiel um einen Platz in der ' + esc(FR.L[target].name) + '.' + (season.leagues.BL4 ? ' Es gibt sie nur, wenn aus den beiden Oberligen zusammen eine ungerade Zahl von Vereinen aufsteigt, also wenn kein Verein aus der 4. Bundesliga in die ' + esc(FR.L[target].name) + ' absteigt.' : '') + '</p>';
  };
  UI.leagueTabs.tabelle = function (season, lid, route) {
    var days = season.leagues[lid].days;
    var rows = FR.table(season, lid);
    var to = linkLid(season, lid, route), mdKey = 'md:' + to + ':' + season.year;
    var md = +(route[3] || UI.opts[mdKey] || FR.currentMatchday(season, lid));
    md = Math.max(1, Math.min(days.length, md));
    UI.opts[mdKey] = md;
    var left = '<div class="card"><div class="card-head"><h2>Tabelle</h2></div>' +
      '<div class="card-body flush">' + UI.table(season, lid, rows, { form: true, rep: true }) + '</div>' + UI.legendFor(lid, UI.tagLegend(season, rows.map(function (r) { return r.id; })), season) + '</div>';
    var list = UI.leagueDayGames(season, lid, md);
    var opts = days.map(function (d, i) {
      var done = d.every(FR.played);
      return '<option value="#/liga/' + to + '/tabelle/' + (i + 1) + '"' + (i + 1 === md ? ' selected' : '') + '>' + (i + 1) + '. Spieltag' + (done ? ' ✓' : '') + '</option>';
    }).join('');
    var tools = '';
    if (FR.editable(season)) {
      // Simulieren (reiner Zufall, zum Testen): dieser Spieltag oder sein ganzer Block
      var pk = season.leagues[lid], bl = FR.packBlocks(pk), bi = 0;
      bl.forEach(function (b, i) { if (md - 1 >= b[0] && md - 1 < b[1]) bi = i; });
      var openIn = function (a, z) { for (var d = a; d < z; d++) if (days[d].some(function (m) { return !FR.played(m); })) return true; return false; };
      var ts0 = FR.terminState(season, lid), blkOk = pk.fixed == null || bi < pk.fixed || (ts0 && !ts0.done && ts0.b === bi && ts0.ready);
      if (pk.bl && bi === bl.length - 1 && openIn(bl[bi - 1][0], bl[bi - 1][1])) blkOk = false; // die letzten beiden erst nach dem Block davor
      var openD = openIn(md - 1, md), openB = openIn(bl[bi][0], bl[bi][1]), bName = bl[bi][0] + 1 + '.–' + bl[bi][1] + '. Spieltag';
      tools = UI.terminButton(season, lid) +
        (UI.simOn('day') ? '<button class="btn small" data-act="simDay" data-lid="' + lid + '" data-md="' + md + '"' + (openD ? ' title="Alle offenen Spiele des ' + md + '. Spieltags auswürfeln (reiner Zufall)"' : ' disabled title="Alle Spiele sind gespielt"') + '>Spieltag simulieren</button>' : '') +
        (UI.simOn('block') ? '<button class="btn small" data-act="simBlock" data-lid="' + lid + '" data-from="' + (bl[bi][0] + 1) + '" data-to="' + bl[bi][1] + '"' +
        (!openB ? ' disabled title="Alle Spiele des Blocks (' + bName + ') sind gespielt"' : !blkOk ? ' disabled title="Der Block ' + bName + ' kann erst simuliert werden, wenn der Block davor fertig ist"' : ' title="Alle offenen Spiele des Blocks ' + bName + ' auswürfeln (reiner Zufall)"') + '>Spielblock simulieren</button>' : '');
      var any = days[md - 1].some(function (m) { return m[2] != null || m[3] != null; });
      tools += '<button class="btn small" data-act="clearDay" data-lid="' + lid + '" data-md="' + md + '"' + (any ? '' : ' disabled title="Noch keine Ergebnisse eingetragen"') + '>Spieltag leeren</button>';
    }
    var right = '<div class="card md-card"><div class="card-head"><a class="btn small" href="#/liga/' + to + '/tabelle/' + Math.max(1, md - 1) + '" aria-label="Vorheriger Spieltag">‹</a>' +
      '<select class="field" data-nav>' + opts + '</select><a class="btn small" href="#/liga/' + to + '/tabelle/' + Math.min(days.length, md + 1) + '" aria-label="Nächster Spieltag">›</a><span class="grow"></span>' + tools + '</div>' +
      '<div class="games fill">' + list + '</div></div>';
    return UI.deciderBox(season, lid) + '<div class="twin fit">' + left + right + '</div>' + decidedBar(season, lid);
  };
  // „Schon entschieden“ unter Tabelle und Spieltag: was rechnerisch feststeht, mit dem Spieltag, seit dem es so ist. Vor dem Wappen der
  // Platz, wenn er sicher ist („18.“), sonst die Plätze, die noch möglich sind („18–20“)
  var DC = { champ: 'var(--z-champ)', cl: 'var(--z-cl)', el: 'var(--z-el)', ecl: 'var(--z-ecl)', win: 'var(--green)', up: 'var(--green)', start: 'var(--z-cl)', dfl: 'var(--z-cl)', rel: 'var(--amber)', down: 'var(--red)' };
  // für die enge Leiste noch kürzer: ohne Zahlen, und wo der Ort reicht, nur der Ort (das Wappen steht daneben, der ganze Name im Hinweis)
  var ORT = /^(Borussia|Bayer|Erzgebirge|Hansa|Holstein|Alemannia|Arminia|Eintracht|Fortuna|Werder|Energie|Preußen|Waldhof|Rot-Weiss|Rot-Weiß|Kickers|Carl Zeiss|Dynamo|Wacker|Jahn|Viktoria|Wehen) (?=\S+$)/;
  function tiny(n) { n = n.replace(/ \d{2,4}(?= |$)/g, ''); return n === 'Bayern München' ? 'Bayern' : n === 'Viktoria Köln' || n === 'Fortuna Köln' ? n : n.replace(ORT, ''); }
  function nameBoth(id) { var n = FR.shortName(id), k = tiny(n); return k === n ? esc(n) : '<i class="dc-lg">' + esc(n) + '</i><i class="dc-kz">' + esc(k) + '</i>'; }
  var DC_KURZ = { cl: 'CL', el: 'EL', ecl: 'ECL' };
  function decidedBar(season, lid) {
    var groups = FR.decided(season, lid).filter(function (g) { return g.max > 0; });
    var html = groups.map(function (g) {
      var all = g.ids.length === g.max, many = !DC_KURZ[g.key] && g.max > 4;
      var total = g.n === g.max ? g.n : g.n + '–' + g.max;
      // may: steht sicher auf einem Platz, bei dem noch offen ist, ob er dazugehört (zum Beispiel 11. bei einem oder zwei Absteigern)
      var club = function (x, may) {
        var one = x.pl && x.pl[0] === x.pl[1], platz = !x.pl ? '' : one ? '. Platz ' + x.pl[0] + ' ist sicher' : '. Möglich ist noch Platz ' + x.pl[0] + ' bis ' + x.pl[1];
        var tip = FR.nameOf(x.id) + ': ' + (may ? g.name + ' noch nicht sicher, hängt ' + (one ? '' : 'auch ') + 'an: ' + g.why : (g.loose ? 'mindestens ' : '') + g.name + (x.md ? ', steht seit dem ' + x.md + '. Spieltag fest' : x.rel ? ' gegen ' + FR.nameOf(x.rel) : x.cup === 'sieg' ? ' als DFB-Pokalsieger' : x.cup ? ', weil der DFB-Pokalsieger schon über die Liga dabei ist' : '')) + platz;
        var sub = may ? (one ? 'je nach ' + g.why : 'noch nicht sicher') : x.md ? x.md + '. Spieltag' : x.rel ? 'gegen ' + FR.shortName(x.rel) : x.cup ? (x.cup === 'sieg' ? 'Pokalsieger' : 'durch DFB-Pokal') : '';
        return '<a class="dc-c' + (may ? ' may' : '') + '" href="#/verein/' + x.id + '" title="' + esc(tip) + '">' + (!x.pl ? '' : one ? '<em>' + x.pl[0] + '.</em>' : '<em class="rg">' + x.pl[0] + '–' + x.pl[1] + '</em>') + UI.crest(x.id) + (many ? '' : '<span><b>' + nameBoth(x.id) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>') + '</a>';
      };
      var sure = g.ids.map(function (x) { return club(x); }).join(''), may = g.may.map(function (x) { return club(x, true); }).join(''), clubs = g.key === 'down' ? may + sure : sure + may;
      return '<div class="dc-g' + (many ? ' many' : '') + (DC_KURZ[g.key] ? ' eu' : '') + '"><span class="dc-l"' + (DC_KURZ[g.key] ? ' title="' + esc(g.name) + '"' : '') + '><b style="--c:' + DC[g.key] + '">' + (DC_KURZ[g.key] ? '<span class="dc-lg">' + esc(g.name) + '</span><span class="dc-kz">' + DC_KURZ[g.key] + '</span>' : esc(g.name)) + '</b><small>' + (all && !g.loose ? '' : !g.ids.length && (!g.may.length || !g.n) ? 'noch offen' : g.loose ? 'mindestens' : g.ids.length + ' von ' + total) + '</small></span>' + clubs + '</div>';
    }).join('');
    return '<div class="card dc-bar"><h2>Schon entschieden</h2><div class="dc-gs">' + html + '</div></div>';
  }
  // Tabelle, Spieltag und „Schon entschieden“ sollen ohne Scrollen auf eine Seite passen: fehlt wenig, rücken die Zeilen der Tabelle
  // zusammen (erst der Abstand, dann die Wappen ein wenig kleiner). Fehlt viel, bleibt alles, wie es ist, und man scrollt
  // „Schon entschieden“ in eine Zeile bringen: erst enger und mit Kürzeln, dann im Europapokal nur Wappen, dann überall nur Wappen.
  // Die noch möglichen Plätze bleiben immer stehen.
  // Passt es auch so nicht (schmales Fenster, frühere 4. Ligen nebeneinander), bricht die Leiste um
  function fitBar(bar) {
    var gs = bar.querySelector('.dc-gs'), steps = ['', 't1', 't1 t2', 't1 t2 t3'];
    if (!gs || !gs.children.length) return;
    for (var i = 0; i < steps.length; i++) {
      bar.className = 'card dc-bar ' + steps[i];
      var all = gs.querySelectorAll('.dc-l, .dc-c'), a = all[0].getBoundingClientRect(), z = all[all.length - 1].getBoundingClientRect();
      if (z.top < a.bottom && z.right <= gs.parentNode.getBoundingClientRect().right) return;
    }
    bar.className = 'card dc-bar';
  }
  UI.fitTwin = function () {
    if (!document.querySelectorAll) return;
    Array.prototype.forEach.call(document.querySelectorAll('#main .dc-bar'), fitBar);
    var box = document.querySelector('#main > .twin.fit > .card');
    if (!box || !box.style.setProperty) return;
    ['--tz', '--wk'].forEach(function (k) { box.style.removeProperty(k); });
    var td = box.querySelector('tbody td'), crest = box.querySelector('tbody .crest'), rows = box.querySelectorAll('tbody tr').length;
    if (!td || !crest) return;
    var missing = function () { return document.documentElement.scrollHeight - window.innerHeight; };
    if (missing() <= 0) return;
    var main = getComputedStyle(document.getElementById('main')), z = parseFloat(main.getPropertyValue('--z')) || 1, wk = parseFloat(main.getPropertyValue('--wk')) || 1;
    var pad = parseFloat(getComputedStyle(td).paddingTop), h = parseFloat(getComputedStyle(crest).height), need = 0;
    // beim zweiten Mal nur noch, was durchs Runden fehlt
    for (var t = 0, over; t < 3 && (over = missing()) > 0; t++) {
      need += (over + 1) / z / rows;
      var fromPad = Math.min(need, 2 * Math.max(0, pad - 0.5)), rest = need - fromPad;
      if (rest > h - 20) { ['--tz', '--wk'].forEach(function (k) { box.style.removeProperty(k); }); return; }
      box.style.setProperty('--tz', (pad - fromPad / 2).toFixed(2) + 'px');
      if (rest > 0) box.style.setProperty('--wk', (wk * (h - rest) / h).toFixed(3));
    }
  };
  // ---------- Terminierung im Pokal: Termine je Runde, Regeln, warum so terminiert ----------
  UI.cupTermine = function (season, cup, riArg) {
    var KN = { top: 'Topspiel', reg: 'Regional', konf: 'Konferenz' }, dfb = cup.key === 'dfb', dfl = cup.key === 'dfl';
    var n0 = cup.teams.length / 2, land2 = FR.isLand(cup) && cup.v >= 2;
    var short0 = FR.landShort(cup);
    var rows = cup.names.map(function (nm, i) {
      var games = cup.rounds[i] ? cup.rounds[i].ties.length : dfl ? FR.dflGames(cup, i) : land2 ? (!i && short0 ? short0 : Math.pow(2, cup.names.length - 1 - i)) : Math.max(1, Math.round(n0 / Math.pow(2, i)));
      var sl = FR.cupSlotsFor(cup, nm, i, games).slice().sort(function (x, y) { return FR.byKickoff({ wd: x[0], time: x[1] }, { wd: y[0], time: y[1] }); });
      return '<tr><td class="l"><b>' + esc(nm) + '</b></td><td>' + games + '</td><td class="l">' + sl.map(function (s) {
        if (s[2] === 'offen') return '<a class="tchip k-top" href="#/pokal/fda">Finaltag der Amateure</a>';
        return '<span class="tchip k-' + s[2] + '" title="' + esc(KN[s[2]]) + '">' + esc(s[0] + ' ' + s[1]) + ' · ' + s[3] + '×</span>';
      }).join(' ') + (nm === 'Finale' && (dfb || dfl) ? ' <span class="muted">neutral</span>' : '') + '</td><td class="l muted">' + (cup.rounds[i] ? 'ausgelost' : 'noch offen') + '</td></tr>';
    }).join('');
    var LS = FR.LAND_SLOTS;
    var rules = land2 ? [
      ['Termine', (cup.names[0] === 'Vorrunde' ? 'Vorrunde: alle Spiele ' + LS.vor[0] + ' ' + LS.vor[1] + '. ' : '') + 'Bis zum Achtelfinale am Wochenende: etwa die Hälfte ' + LS.sat[0] + ' ' + LS.sat[1] + ', immer zwei Topspiele (' + LS.top[0].join(' ') + ' und ' + LS.top[1].join(' ') + '), der Rest ' + LS.sun[0] + ' ' + LS.sun[1] + '. Viertel- und Halbfinale je zur Hälfte ' + LS.tue.join(' ') + ' und ' + LS.wed.join(' ') + '.'],
      ['Topspiele', 'Abwechselnd die ausgeglichenste starke Paarung und die Paarung mit dem meisten Ansehen.'],
      ['Finale', 'Am Finaltag der Amateure: alle Landespokal-Endspiele am selben Samstag, zu sehen im DFB-Pokal unter „Finaltag der Amateure“. 4× 12:30 regional (kürzeste Anreise), 2× 14:00 Topspiel, 8× 16:30 Konferenz, 2× 18:00 Topspiel. Die Termine stehen, sobald alle Endspiele feststehen.'],
      ['Heimrecht', 'Immer die niedrigere Liga zu Hause: zuerst Amateure, dann Oberliga, Regionalliga und so weiter, auch im Finale. Gleiche Liga: Los.'],
      ['Wann', 'Die Termine einer Runde stehen fest, sobald sie ausgelost ist. Ist das Halbfinale gespielt, steht das Finale.']
    ] : [
      ['Topspiele', 'Bei mehreren Topspielen abwechselnd die ausgeglichenste starke Paarung (Ansehen im Schnitt, abgewertet, je größer der Unterschied) und die Paarung mit dem meisten Ansehen: Bayern kann kommen, aber nicht immer. Bei nur einem Topspiel zählt beides je zur Hälfte. Ab dem Viertelfinale sind alle Spiele Topspiele.'],
      ['Regional', 'Die Paarungen mit der kürzesten Anreise, gleiches Bundesland bevorzugt.'],
      ['Konferenz', 'Alle übrigen Spiele, ohne besondere Regel.'],
      dfl ? ['Termine', cup.v >= 4 ? 'Wie im DFB-Pokal: 1. Runde an einem eigenen Wochenende (Freitag bis Sonntag), 2. Runde bis Halbfinale dienstags und mittwochs, Finale am Samstag um 20:45, neutral, an einem eigenen Wochenende nach der Saison.' : 'Alle Runden unter der Woche, dienstags und mittwochs, zwischen den Spieltagen (frühere Form). Finale an einem Mittwoch um 20:45, neutral.']
        : dfb ? ['Termine', '1. Runde am Wochenende (Freitag bis Sonntag), 2. Runde bis Halbfinale dienstags und mittwochs, Finale am Samstag um 20:45 neutral in Berlin.']
        : ['Termine', '1. Runde am Wochenende (bei bis zu 8 Spielen alle gleichzeitig, nur das Topspiel extra), danach unter der Woche, Finale am Finaltag der Amateure. Muster wie im DFB-Pokal, auf die Zahl der Spiele umgerechnet.'],
      dfl && cup.v >= 5 ? ['Heimrecht', 'Komplett zufällig: Jeder kann jeden bekommen, wer zuerst gezogen wird, hat Heimrecht. Finale neutral.']
        : dfl ? ['Heimrecht', (cup.v >= 3 ? 'In der 2. Runde wird jeder Sieger der 1. Runde zuerst gezogen und einem Gesetzten zugelost, sonst frei. ' : 'Frei gelost. ') + 'Der Verein aus der niedrigeren Liga wird zuerst gezogen und hat Heimrecht; gleiche Liga: wer zuerst gezogen wird. Finale neutral.']
        : dfb ? ['Heimrecht', 'Bis zum Halbfinale werden die Amateure (Amateurtopf) zuerst gelost, möglichst gegen Profis, und haben immer Heimrecht. Amateur gegen Amateur und Profi gegen Profi: Los.']
        : ['Heimrecht', 'Immer die niedrigere Liga zu Hause: zuerst Amateure, dann Oberliga, Regionalliga und so weiter, auch im Finale. Gleiche Liga: Los.'],
      ['Wann', 'Die Termine einer Runde stehen fest, sobald sie ausgelost ist. Ist das Halbfinale gespielt, steht das Finale.']
    ];
    var rulesCard = '<div class="card"><div class="card-head"><h2>Termine je Runde</h2></div><div class="card-body flush"><table class="t rules-t nosort"><thead><tr><th class="l">Runde</th><th>Spiele</th><th class="l">Termine</th><th class="l">Stand</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="card-body"><dl class="rules">' + rules.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></div></div>';
    // Warum
    var nR = cup.rounds.length;
    if (!nR) return '<div class="stack">' + rulesCard + '</div>';
    var ri = riArg != null && riArg !== '' ? Math.max(0, Math.min(nR - 1, +riArg)) : nR - 1;
    var W = FR.cupWhy(season, cup, ri), base = '#/pokal/' + encodeURIComponent(cup.key) + '/termine/';
    var nav = '<a class="btn small" href="' + base + Math.max(0, ri - 1) + '">‹</a><select class="field" data-nav>' + cup.rounds.map(function (r, i) { return '<option value="' + base + i + '"' + (i === ri ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('') + '</select>' +
      '<a class="btn small" href="' + base + Math.min(nR - 1, ri + 1) + '">›</a>';
    var reason = function (g) {
      var r = [];
      if (W.name === 'Finale') return [dfl ? ['top', cup.v >= 4 ? 'Finale: Samstag 20:45, neutral' : 'Finale: Mittwoch 20:45, neutral'] : dfb ? ['top', 'Finale: Samstag 20:45, neutral in Berlin'] : g.kind === 'top' ? ['top', 'Finaltag der Amateure: eines der attraktivsten Endspiele'] : g.kind === 'reg' ? ['reg', 'Finaltag der Amateure: kurze Anreise' + (g.km != null ? ' (' + g.km + ' km)' : '')] : g.kind === 'offen' ? ['konf', 'Finaltag der Amateure: Termin steht, sobald alle Endspiele feststehen'] : ['konf', 'Finaltag der Amateure']];
      if (g.pick && g.pick.why === 'all') r.push(['top', 'Ab dem Viertelfinale sind alle Spiele Topspiele']);
      else if (g.pick && g.pick.why === 'bal') r.push(['top', 'Ausgeglichenste starke Paarung (Nr. ' + g.balRank + ')']);
      else if (g.pick && g.pick.why === 'pure') r.push(['top', 'Meistes Ansehen der Runde (Nr. ' + g.pureRank + ')']);
      else if (g.pick && g.pick.why === 'mix') r.push(['top', 'Ansehen und Ausgeglichenheit zusammen am besten']);
      if (g.kind === 'reg') r.push(['reg', (g.km != null ? g.km + ' km' : '–') + (g.kmRank <= 3 ? ', ' + (g.kmRank === 1 ? 'kürzeste' : g.kmRank + '.-kürzeste') + ' Anreise' : '') + (g.same ? ', gleiches Bundesland' : '')]);
      if (g.kind === 'konf') r.push(['konf', 'Konferenz']);
      if (g.kind !== 'top' && g.pureRank === 1 && W.nTop > 0) r.push(['fair', 'Meistes Ansehen, aber zu unausgeglichen fürs Topspiel']);
      return r;
    };
    var groups = {}, order = [];
    W.games.forEach(function (g) {
      var key = (g.t.d || '') + ' ' + (g.t.t || '') + ' ' + (g.t.k || '');
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(g);
    });
    order.sort(function (x, y) { var a = groups[x][0].t, c = groups[y][0].t; return FR.byKickoff({ wd: a.d, time: a.t }, { wd: c.d, time: c.t }) || (UI.KIND_ORDER[a.k] || 0) - (UI.KIND_ORDER[c.k] || 0); });
    var body = order.map(function (key) {
      var t0 = groups[key][0].t;
      return (t0.k === 'offen' ? '<div class="slot-head k-offen"><b>Termin noch offen</b></div>' : '<div class="slot-head k-' + (t0.k || 'konf') + '"><b>' + esc(FR.WD_LONG[t0.d] || t0.d || '') + '</b> ' + esc(t0.t || '') + ' Uhr · ' + esc(KN[t0.k] || 'Konferenz') + (t0.n ? ' · <b>Neutral</b>' : '') + '</div>') +
        groups[key].sort(function (x, y) { return y.bal - x.bal; }).map(function (g) {
          var t = g.t;
          return '<div class="why-row cup">' +
            '<span class="why-pair"><span class="h">' + esc(FR.shortName(t.h)) + UI.crest(t.h) + '</span><span class="vs">–</span><span class="a">' + UI.crest(t.a) + esc(FR.shortName(t.a)) + '</span></span>' +
            '<span class="wbar' + (g.kind === 'top' ? ' on-top' : '') + '" title="Ansehen beider zusammen, Rang ' + g.pureRank + '"><i style="width:' + Math.round(100 * g.pure / W.maxPure) + '%"></i><b>#' + g.pureRank + '</b></span>' +
            '<span class="wbar' + (g.kind === 'top' ? ' on-top' : '') + '" title="Ausgeglichen stark, Rang ' + g.balRank + '"><i style="width:' + Math.round(100 * g.bal / W.maxBal) + '%"></i><b>#' + g.balRank + '</b></span>' +
            '<span class="wbar km' + (g.kind === 'reg' ? ' on-reg' : '') + '"><i style="width:' + Math.round(100 * (g.km || 0) / W.maxKm) + '%"></i><b>' + (g.km != null ? g.km + ' km' : '–') + '</b></span>' +
            '<span class="why-txt">' + reason(g).map(function (x) { return '<span class="rs rs-' + x[0] + '">' + esc(x[1]) + '</span>'; }).join('') + '</span></div>';
        }).join('');
    }).join('');
    var whyCard = '<div class="card why-card"><div class="card-head"><h2>Warum so terminiert?</h2>' + nav + '<span class="grow"></span><span class="muted">' + W.games.length + ' Spiele</span></div>' +
      '<div class="why-games"><div class="why-row cup why-head"><span>Spiel</span><span>Ansehen</span><span>Ausgeglichen</span><span>Anreise</span><span>Warum hier?</span></div>' + body + '</div></div>';
    return '<div class="stack">' + whyCard + rulesCard + '</div>';
  };

  // ---------- Terminierung: wer wann wie oft ----------
  var KIND_NAME = { top: 'Topspiel', reg: 'Regional', konf: 'Konferenz', '': 'Normal', gleich: 'alle gleichzeitig' };
  UI.leagueTabs.termine = function (season, lid, route) {
    var S = FR.slotStats(season, lid), cols = S.cols, order = FR.table(season, lid);
    var label = function (c) { return c.wd + ' ' + c.time; };
    var short = function (c) { return c.wd + c.time.slice(0, 2); };
    // Blöcke mit Gewichtung, Verlauf und „jeder Termin mindestens einmal“
    var blocks = S.blocks.length ? UI.terminPlan(season, lid, S) : '<div class="card"><div class="card-body muted">Diese Saison wurde noch nach der alten Terminierung angesetzt.</div></div>';
    blocks += UI.terminWhyCard(season, lid, route && route[3], linkLid(season, lid, route)) + UI.terminRules(season, lid, S);
    // Wie oft
    var head = '<tr><th>#</th><th class="l">Verein</th>' + cols.map(function (c) { return '<th class="tk k-' + (c.kind || 'normal') + '" title="' + esc(KIND_NAME[c.kind] || '') + '">' + esc(label(c)) + '<small>' + esc(KIND_NAME[c.kind] || '') + '</small></th>'; }).join('') +
      '<th title="Die letzten beiden Spieltage, alle gleichzeitig">Letzte 2</th><th>Offen</th></tr>';
    var body = order.map(function (r) {
      var x = S.rows[r.id];
      return '<tr data-id="' + r.id + '"><td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + '</td>' +
        cols.map(function (c, k) {
          var n = x.n[k], p = x.p[k], tot = n + p;
          return '<td data-sort="' + tot + '"' + (!tot && x.days.some(Boolean) ? ' class="miss" title="Diesen Termin hatte ' + esc(FR.shortName(r.id)) + ' noch nicht"' : '') + '>' + (tot ? '<b>' + n + '</b>' + (p ? '<small class="plan">+' + p + '</small>' : '') : '<span class="muted">–</span>') + '</td>';
        }).join('') + '<td class="muted">' + (x.gleich || '–') + '</td><td class="muted">' + (x.offen || '–') + '</td></tr>';
    }).join('');
    var often = '<div class="card"><div class="card-head"><h2>Wie oft</h2><span class="grow"></span><span class="muted"><b>gespielt</b> <small class="plan">+angesetzt</small> · Ziel: jeder Verein jeden Termin mindestens einmal, <span class="miss-key">rot</span> = fehlt noch</span></div>' +
      '<div class="card-body flush"><table class="t termin-t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div></div>';
    // Wann
    var nd = season.leagues[lid].days.length, mds = '';
    for (var d = 1; d <= nd; d++) mds += '<th class="' + (d === Math.ceil(nd / 2) + 1 ? 'rr' : '') + '">' + d + '</th>';
    var grid = order.map(function (r) {
      var x = S.rows[r.id];
      return '<tr data-id="' + r.id + '"><td class="l team">' + UI.club(r.id, { cls: 'sm' }) + '</td>' + x.days.map(function (c, d) {
        if (!c) return '<td></td>';
        var m = c.m, opp = c.home ? m[1] : m[0];
        var tip = (d + 1) + '. Spieltag: ' + FR.nameOf(m[0]) + ' – ' + FR.nameOf(m[1]) + (c.played ? ' ' + m[2] + ':' + m[3] : '') + ', ' +
          (c.k === 'offen' ? 'Termin offen' : (FR.WD_LONG[m[4]] || m[4]) + ' ' + m[5] + ' (' + (KIND_NAME[m[6]] || '') + ')');
        var txt = c.k === 'offen' ? '·' : c.k === 'gleich' ? 'Sa' + m[5].slice(0, 2) : short(cols[c.k]);
        var kind = c.k === 'offen' ? 'offen' : c.k === 'gleich' ? 'gleich' : (cols[c.k].kind || 'normal');
        return '<td class="' + (d === Math.ceil(nd / 2) ? 'rr' : '') + '"><span class="tchip k-' + kind + (c.played ? '' : ' plan') + (c.home ? ' home' : '') + '" title="' + esc(tip) + '">' + txt + '</span></td>';
      }).join('') + '</tr>';
    }).join('');
    var kinds = ['top', 'reg', 'konf', 'normal', 'gleich'].filter(function (k) { return k === 'gleich' || cols.some(function (c) { return (c.kind || 'normal') === k; }); });
    var legend = '<div class="legend tlegend">' + kinds.map(function (k) { return '<span class="tchip k-' + k + '">' + (KIND_NAME[k === 'normal' ? '' : k]) + '</span>'; }).join('') +
      '<span class="muted">fett: Heimspiel · blass: angesetzt, noch nicht gespielt · Punkt: Termin noch offen</span></div>';
    var when = '<div class="card"><div class="card-head"><h2>Wann</h2></div><div class="card-body flush scroll-x"><table class="t termin-grid nosort"><thead><tr><th class="l">Verein</th>' + mds + '</tr></thead><tbody>' + grid + '</tbody></table></div>' + legend + '</div>';
    return '<div class="stack">' + blocks + often + when + UI.homeAwayCard(season, lid, order) + '</div>';
  };

  // Heim und Auswärts je Spieltag: möglichst H-A-H-A; zweimal dasselbe hintereinander ist markiert
  UI.homeAwayCard = function (season, lid, order) {
    var days = season.leagues[lid].days, nd = days.length, half = Math.ceil(nd / 2), seq = {};
    order.forEach(function (r) { seq[r.id] = []; });
    days.forEach(function (day, d) { day.forEach(function (m) { if (seq[m[0]]) seq[m[0]][d] = { h: 1, m: m }; if (seq[m[1]]) seq[m[1]][d] = { h: 0, m: m }; }); });
    var head = '<tr><th class="l">Verein</th>';
    for (var d = 1; d <= nd; d++) head += '<th class="' + (d === half + 1 ? 'rr' : '') + '">' + d + '</th>';
    head += '<th title="Heimspiele">Heim</th><th title="Wie oft zweimal hintereinander Heim oder Auswärts">Doppelt</th></tr>';
    var clean = 0, dblSum = 0, tri = 0;
    var body = order.map(function (r) {
      var x = seq[r.id], dbl = 0, run = 1, cells = '', homes = 0;
      for (var d = 0; d < nd; d++) {
        var c = x[d], prev = x[d - 1], same = !!(c && prev && c.h === prev.h);
        run = same ? run + 1 : 1;
        if (same) dbl++;
        if (run >= 3) tri++;
        if (c && c.h) homes++;
        var cls = (d === half ? 'rr' : '');
        if (!c) { cells += '<td class="' + cls + '"></td>'; continue; }
        var opp = c.h ? c.m[1] : c.m[0];
        var tip = (d + 1) + '. Spieltag: ' + (c.h ? 'Heimspiel gegen ' : 'Auswärts bei ') + FR.nameOf(opp) + (same ? ' · ' + (run >= 3 ? run + '× ' : 'zweimal ') + (c.h ? 'Heim' : 'Auswärts') + ' hintereinander' : '');
        cells += '<td class="' + cls + '"><span class="ha ' + (c.h ? 'h' : 'a') + (same ? ' dbl' : '') + (run >= 3 ? ' tri' : '') + '" title="' + esc(tip) + '">' + (c.h ? 'H' : 'A') + '</span></td>';
      }
      if (!dbl) clean++;
      dblSum += dbl;
      return '<tr data-id="' + r.id + '"><td class="l team">' + UI.club(r.id, { cls: 'sm' }) + '</td>' + cells + '<td>' + homes + '</td><td data-sort="' + dbl + '">' + (dbl ? '<b>' + dbl + '</b>' : '<span class="muted">–</span>') + '</td></tr>';
    }).join('');
    var n = order.length;
    var sum = clean + ' von ' + n + ' Vereinen wechseln immer ab, die anderen haben im Schnitt ' + (n > clean ? (dblSum / (n - clean)).toFixed(1).replace('.', ',') : '0') + '× zweimal dasselbe' + (tri ? ', ' + tri + '× dreimal' : ', nie dreimal') + ' hintereinander';
    return '<div class="card"><div class="card-head"><h2>Heim und Auswärts</h2><span class="grow"></span><span class="muted">' + esc(sum) + '</span></div>' +
      '<div class="card-body flush scroll-x"><table class="t termin-grid ha-grid"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="legend tlegend"><span class="ha h">H</span> Heimspiel <span class="ha a">A</span> Auswärts <span class="ha a dbl">A</span> zweimal dasselbe hintereinander <span class="muted">· Ziel wie in echt: H-A-H-A. Mit gespiegelter Rückrunde geht das nicht für alle: höchstens einmal doppelt je Halbserie und einmal an der Wende, nie dreimal. Der Meister beginnt zu Hause.</span></div></div>';
  };

  UI.actions.clearDay = function (b) {
    var lid = b.getAttribute('data-lid'), md = +b.getAttribute('data-md');
    UI.confirm(md + '. Spieltag leeren?', 'Alle eingetragenen Ergebnisse des ' + md + '. Spieltags der ' + FR.L[lid].name + ' werden gelöscht.', 'Leeren', function () {
      var n = FR.clearLeagueDay(FR.current(FR.state), lid, md);
      var y = window.scrollY; UI.render(); window.scrollTo(0, y);
      UI.toast(md + '. Spieltag geleert (' + n + (n === 1 ? ' Ergebnis' : ' Ergebnisse') + ')');
    });
  };
  // ---------- Warum so terminiert? ----------
  // Je Spieltag eines angesetzten Blocks: links die Anziehungskraft der Vereine beim Terminieren (Ansehen und Erfolg),
  // rechts jedes Spiel mit seinem Termin, Balken für Anziehung und Anreise (mit Rang am Spieltag) und dem Grund.
  UI.terminWhyCard = function (season, lid, mdArg, to) {
    var pack = season.leagues[lid];
    if (pack.fixed == null || !pack.fixed) return '<div class="card"><div class="card-head"><h2>Warum so terminiert?</h2></div><div class="card-body muted">Noch nichts terminiert. Nach „Jetzt Sp. 1–6 terminieren“ steht hier für jeden Spieltag, warum welches Spiel wo liegt.</div></div>';
    var blocks = FR.packBlocks(pack), lastMd = blocks[pack.fixed - 1][1];
    var md = +mdArg || 0;
    if (!(md >= 1 && md <= lastMd)) { var cur = FR.currentMatchday(season, lid); md = cur <= lastMd ? cur : blocks[pack.fixed - 1][0] + 1; }
    var b = 0;
    blocks.forEach(function (x, i) { if (md - 1 >= x[0] && md - 1 < x[1]) b = i; });
    var W = FR.terminWhy(season, lid, b);
    if (!W) return '';
    var day = W.days.filter(function (x) { return x.md === md; })[0];
    var base = '#/liga/' + (to || lid) + '/termine/';
    var opts = '';
    for (var bi = 0; bi < pack.fixed; bi++) {
      opts += '<optgroup label="Block ' + (blocks[bi][0] + 1) + '.–' + blocks[bi][1] + '.">';
      for (var m = blocks[bi][0] + 1; m <= blocks[bi][1]; m++) opts += '<option value="' + base + m + '"' + (m === md ? ' selected' : '') + '>' + m + '. Spieltag</option>';
      opts += '</optgroup>';
    }
    var nav = '<a class="btn small" href="' + base + Math.max(1, md - 1) + '">‹</a><select class="field" data-nav>' + opts + '</select><a class="btn small" href="' + base + Math.min(lastMd, md + 1) + '">›</a>';
    // links: Anziehungskraft
    var ids = Object.keys(W.pull).sort(function (x, y) { return W.pull[y].v - W.pull[x].v; });
    var pull = '<div class="why-pull"><div class="why-sub">Anziehungskraft beim Terminieren<small>' + (W.upTo ? 'Tabelle und Form nach dem ' + W.upTo + '. Spieltag' : 'zum Saisonstart: Ansehen' + (season === FR.state.seasons[0] ? '' : ' und die Saison davor')) +
      ' · zählt ' + Math.round(100 * (1 - W.ws)) + ' % Ansehen, ' + Math.round(100 * W.ws) + ' % Erfolg</small></div>' +
      '<div class="why-leg"><span class="lg-a">Ansehen</span><span class="lg-s">Erfolg</span></div>' +
      ids.map(function (id) {
        var x = W.pull[id];
        return '<div class="pull-row" data-id="' + id + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.shortName(id)) + '</span><span class="bars"><i class="a" style="width:' + Math.round(100 * x.A) + '%"></i><i class="s" style="width:' + Math.round(100 * x.S) + '%"></i></span><b>' + Math.round(100 * x.v) + '</b></div>';
      }).join('') + '</div>';
    // rechts: Spiele mit Grund
    var KN = { top: 'Topspiel', reg: 'Regional', konf: 'Konferenz', gleich: 'alle gleichzeitig' };
    var nTop = day.games.filter(function (g) { return g.kind === 'top'; }).length, nReg = day.games.filter(function (g) { return g.kind === 'reg'; }).length;
    var slotName = function (g) { return g.k != null ? FR.WD_LONG[W.slots[g.k].wd] + ' ' + W.slots[g.k].time : ''; };
    var opener = day.games.some(function (g) { return g.opener; });
    var topRanks = day.games.filter(function (g) { return g.kind === 'top'; }).map(function (g) { return g.tvRank; });
    var worstTop = topRanks.length ? Math.max.apply(null, topRanks) : 0;
    var names = function (ids) { return ids.map(function (id) { return FR.shortName(id); }).join(' und '); };
    // Topspiele, die nur wegen „jeder Termin mindestens einmal“ dort liegen (nicht unter den attraktivsten), und wer sie brauchte
    var covTops = day.games.filter(function (g) { return g.kind === 'top' && !g.opener && g.tvRank > nTop && g.first && g.first.length; });
    var covIds = [];
    covTops.forEach(function (g) { g.first.forEach(function (id) { if (covIds.indexOf(id) < 0) covIds.push(id); }); });
    var regByKm = day.games.filter(function (g) { return g.kind === 'reg'; }).length;
    var reasons = function (g) {
      var r = [];
      if (g.kind === 'gleich') return [['gleich', 'Letzte Spieltage: alle Spiele gleichzeitig']];
      if (g.opener) r.push(['top', 'Eröffnungsspiel: der Meister spielt am Freitag']);
      else if (g.kind === 'top') {
        if (g.tvRank <= nTop) r.push(['top', g.tvRank === 1 ? 'Attraktivste Partie des Spieltags' : g.tvRank + '.-attraktivste Partie']);
        else if (g.first && g.first.length) r.push(['new', names(g.first) + (g.first.length > 1 ? ' hatten ' : ' hatte ') + 'noch kein Topspiel ' + slotName(g) + '; die Partie passt (Gegner aus der oberen Hälfte, selbst obere Hälfte oder Derby)']);
        else r.push(['top', 'Rückt nach (Nr. ' + g.tvRank + '): die stärkeren Partien durften nicht']);
      }
      if (g.kind === 'reg') {
        r.push(['reg', (g.km != null ? g.km + ' km' : 'Entfernung unbekannt') + (g.same ? ', gleiches Bundesland' : '') + ' · ' +
          (g.strict >= 0.85 ? 'später Termin: nur die kürzesten Wege' : g.strict <= 0.3 ? 'früher Termin: auch weitere Wege' : 'Termin bis etwa ' + g.maxKm + ' km')]);
        if (g.kmRank > regByKm && g.first && g.first.length) r.push(['new', names(g.first) + (g.first.length > 1 ? ' hatten ' : ' hatte ') + slotName(g) + ' noch nicht']);
      }
      if (g.kind === 'konf') r.push(['konf', 'Konferenz']);
      // Grenzen, die dieses Spiel betroffen haben
      if (g.kind !== 'top' && !g.opener && g.tvRank < worstTop) {
        if (g.capped.length) g.capped.forEach(function (id) {
          var ds = W.topDays[id] || [];
          r.push(['cap', 'Grenze: ' + FR.shortName(id) + ' hat ' + (ds.length > W.cap ? ds.length : 'seine ' + W.cap) + ' Topspiele des Blocks am ' + ds.slice(0, -1).join('., ') + (ds.length > 1 ? '. und ' : '') + ds[ds.length - 1] + '. Spieltag']);
        });
        else if (g.twice.some(function (t) { return W.slots[t.k].kind === 'top'; })) r.push(['cap', names(g.twice.map(function (t) { return t.id; })) + ' wäre sonst 3× hintereinander im selben Topspiel-Termin']);
        else if (covIds.length) r.push(['fair', 'Stärker, aber ins Topspiel kam ' + names(covIds) + ': ' + (covIds.length > 1 ? 'hatten' : 'hatte') + ' diesen Termin noch nicht']);
        else if (opener) r.push(['fair', 'Hätte ins Topspiel gepasst, aber am Freitag eröffnet der Meister']);
        else r.push(['fair', 'Im Block anders verteilt: die Topspiele dieses Blocks bringen so insgesamt mehr']);
      }
      return r;
    };
    var groups = {}, order = [];
    day.games.forEach(function (g) {
      var key = g.kind === 'gleich' ? 'g' : g.k != null ? 'k' + g.k : 'x';
      if (!groups[key]) { groups[key] = { g: g, list: [] }; order.push(key); }
      groups[key].list.push(g);
    });
    order.sort(function (x, y) { var a = groups[x].g.m, c = groups[y].g.m; return FR.byKickoff({ wd: a[4], time: a[5] }, { wd: c[4], time: c[5] }); });
    var rows = order.map(function (key) {
      var G = groups[key], g0 = G.g, m0 = g0.m;
      var head = '<div class="slot-head k-' + (g0.kind || 'konf') + '"><b>' + esc(FR.WD_LONG[m0[4]] || m0[4] || '') + '</b> ' + esc(m0[5] || '') + ' Uhr · ' + esc(KN[g0.kind] || '') + '</div>';
      return head + G.list.sort(function (x, y) { return x.tvRank - y.tvRank; }).map(function (g) {
        var m = g.m;
        return '<div class="why-row">' +
          '<span class="why-pair"><span class="h">' + esc(FR.shortName(m[0])) + UI.crest(m[0]) + '</span><span class="vs">–</span><span class="a">' + UI.crest(m[1]) + esc(FR.shortName(m[1])) + '</span></span>' +
          '<span class="wbar' + (g.kind === 'top' ? ' on-top' : '') + '" title="Anziehung (Rang ' + g.tvRank + ' von ' + day.games.length + ')"><i style="width:' + Math.round(100 * g.tv / day.maxTv) + '%"></i><b>#' + g.tvRank + '</b></span>' +
          '<span class="wbar km' + (g.kind === 'reg' ? ' on-reg' : '') + '" title="Anreise (Rang ' + g.kmRank + ' von ' + day.games.length + ')"><i style="width:' + Math.round(100 * (g.km || 0) / day.maxKm) + '%"></i><b>' + (g.km != null ? g.km + ' km' : '–') + '</b></span>' +
          '<span class="why-txt">' + reasons(g).map(function (x) { return '<span class="rs rs-' + x[0] + '">' + esc(x[1]) + '</span>'; }).join('') + '</span></div>';
      }).join('');
    }).join('');
    var colHead = '<div class="why-row why-head"><span>Spiel</span><span>Anziehung</span><span>Anreise</span><span>Warum hier?</span></div>';
    return '<div class="card why-card"><div class="card-head"><h2>Warum so terminiert?</h2>' + nav + '<span class="grow"></span><span class="muted">Block ' + W.from + '.–' + W.to + '. Spieltag</span></div>' +
      '<div class="why-grid">' + pull + '<div class="why-games">' + colHead + rows + '</div></div></div>';
  };

  // Ansetzungsregeln einer Liga, ausführlich
  UI.terminRules = function (season, lid, S) {
    var nT = season.leagues[lid].teams.length, slots = FR.slotObjs(lid, nT), cfg = FR.slotsFor(lid, nT), nd = season.leagues[lid].days.length, half = Math.ceil(nd / 2);
    var games = season.leagues[lid].teams.length / 2, tops = slots.filter(function (o) { return o.kind === 'top'; });
    var mainTop = tops.slice().sort(function (a, b) { return b.w - a.w; })[0], regs = slots.filter(function (o) { return o.kind === 'reg'; }).reduce(function (n, o) { return n + o.cap; }, 0);
    var RULE = {
      top: function (o) { return (tops.length > 1 ? (o === mainTop ? 'Das attraktivere der beiden Topspiele des Spieltags' : 'Das zweite Topspiel des Spieltags') : 'Das Topspiel des Spieltags') + ' (welche Partien Topspiele werden, entscheidet der ganze Block)' + (o.opener ? '; am 1. Spieltag eröffnet hier der Meister die Saison' : ''); },
      reg: function () { return 'Kurze Anreise: gleiches Bundesland bevorzugt, möglichst nicht weiter als 300 km'; },
      konf: function (o) { return o.cap > 1 ? 'Mehrere Spiele gleichzeitig, ohne besondere Regel' : 'Ohne besondere Regel'; }
    };
    var rows = slots.slice().sort(FR.byKickoff).map(function (o) {
      return '<tr><td class="l"><b>' + esc(FR.WD_LONG[o.wd]) + '</b></td><td class="l">' + esc(o.time) + ' Uhr</td><td class="l"><span class="tchip k-' + o.kind + '">' + esc(KIND_NAME[o.kind]) + '</span></td><td>' + o.cap + '×</td><td class="l">' + esc(RULE[o.kind](o)) + '</td></tr>';
    }).join('');
    var table = '<table class="t rules-t nosort"><thead><tr><th class="l">Tag</th><th class="l">Anstoß</th><th class="l">Art</th><th>Spiele</th><th class="l">Regel</th></tr></thead><tbody>' + rows +
      '<tr><td class="l"><b>' + esc(FR.WD_LONG[cfg.final[0]]) + '</b></td><td class="l">' + esc(cfg.final[1]) + ' Uhr</td><td class="l"><span class="tchip k-gleich">alle gleichzeitig</span></td><td>' + games + '×</td><td class="l">' + (nd - 1) + '. und ' + nd + '. Spieltag: alle Spiele zur selben Zeit</td></tr></tbody></table>';
    var li = [
      ['Blöcke', '1.–6. Spieltag zum Saisonstart, danach je 4 Spieltage bis zum Ende der Hinrunde (' + half + '. Spieltag). Mit der Rückrunde beginnt es neu: ' + (half + 1) + '.–' + (half + 4) + '. Spieltag und so weiter. Ein einzelner übriger Spieltag hängt am Block davor.'],
      ['Spielplan', 'Jede Saison und jede neue Fußballwelt bekommt einen eigenen, zufällig ausgelosten Spielplan. So ist nicht jedes Jahr dasselbe Spiel am 1. Spieltag das Topspiel.'],
      ['Terminieren', 'Der Knopf „Jetzt Sp. 1–6 terminieren“ (die Spieltage des nächsten Blocks) legt die Anstoßzeiten fest. Der erste Block geht sofort, jeder weitere erst, wenn der Block davor fertig gespielt ist. Bis dahin steht im Spielplan „Termin noch offen“.'],
      ['Topspiele', 'Der Rechner schaut sich alle Partien des Blocks an und wählt die Topspiele so, dass im ganzen Block zusammen die meiste Anziehungskraft oben steht; erst dann kommen sie auf die Spieltage. Ein Verein bekommt seine Topspiele also bei seinen attraktivsten Partien des Blocks und nicht einfach an den ersten Spieltagen; ein Spieltag mit wenig anderen starken Partien zählt dabei mit. Anziehungskraft eines Vereins: Ansehen und sportlicher Erfolg (Tabellenplatz und die letzten 5 Spiele beim Terminieren' + (season === FR.state.seasons[0] ? '' : ', beim ersten Block die Saison davor') + '). Zum Saisonstart zählt das Ansehen 80 %; in der Hinrunde verschiebt es sich gleichmäßig bis 50:50, in der Rückrunde schneller, vor allem in den letzten Blöcken, bis rund 80 % Erfolg im letzten Block vor den beiden Schlussspieltagen (die Grafik oben zeigt jeden Block). Gewertet wie im DFB-Pokal: halb die Anziehungskraft beider im Schnitt, halb abgewertet, je unausgeglichener die Partie ist (Wurzel aus schwächer durch stärker). So ist 2. gegen 5. eher ein Topspiel als 1. gegen 19.; der Erste gegen einen aus dem Mittelfeld kann es noch sein, gegen einen von ganz unten kaum. Derbys (unter 60 km) und Spiele unter den ersten Drei zählen extra.'],
      ['Regional', regs === 1 ? 'Ein Spiel je Spieltag mit kurzer Anreise, gleiches Bundesland bevorzugt.' : 'Die kürzeste Anreise, gleiches Bundesland bevorzugt. Je später der Anstoß, desto kürzer muss der Weg sein (So 19:30 nur die nächsten, etwa bis 120 km; So 13:30 auch weiter, etwa bis 300 km).'],
      ['Konferenz', 'Alle übrigen Spiele, ohne besondere Regel.'],
      ['Grenzen', 'Höchstens ' + FR.topCap(lid) + ' Topspiele je Verein und Block' + (FR.topCap(lid) === 2 ? ' (nur ein Topspiel je Spieltag)' : '') + ', verteilt auf den ganzen Block. Nie dreimal hintereinander derselbe Topspiel-Termin (zweimal Samstag und dann Freitag geht). In Konferenz und regional gibt es keine solche Grenze. Stößt eine Partie an eine Grenze, rückt die nächste nach.'],
      ['Jeder Termin', 'Jeder Verein soll jeden Termin mindestens einmal in der Saison haben, organisch und ohne Quote. Das zählt erst ab dem zweiten Block; im ersten geht es ums Ansehen. Der Rechner merkt sich, wer welchen Termin noch nicht hatte, und gibt ihm bei passenden Partien einen Vorteil: im Topspiel gegen einen Gegner aus der oberen Hälfte (oder selbst obere Hälfte oder Derby), regional bei kurzer Anreise (wer keine nahen Gegner hat: gegen einen der nächsten drei), in der Konferenz bei jedem Spiel. Der Vorteil wächst mit der Saison, mit der Zahl der Vereine, die den Termin noch brauchen, und deutlich, wenn für einen Verein nur noch wenige passende Gelegenheiten kommen. So kommt ein kleiner Verein ins Topspiel, wenn er gegen einen Großen spielt, und nicht am Ende in irgendeiner Partie. Nur wenn keine passende Gelegenheit mehr kommt, zählt jede.'],
      ['Reihenfolge', 'Erst die Topspiele für den ganzen Block, dann je Spieltag: die Topspiele auf ihre Termine (die attraktivere Partie aufs wichtigere Topspiel), die regionalen Termine (alle zusammen, damit zwei Vereine nicht um denselben streiten), die Konferenz mit dem Rest.']
    ];
    return '<div class="card"><div class="card-head"><h2>Ansetzungsregeln</h2><span class="grow"></span><span class="muted">' + esc(FR.L[lid].name) + ' · ' + games + ' Spiele je Spieltag</span></div>' +
      '<div class="card-body flush">' + table + '</div><div class="card-body"><dl class="rules">' + li.map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl></div></div>';
  };
  // Ansetzung in Blöcken: je Block Gewichtung Ansehen/Erfolg, Grundlage und Stand; darunter der Verlauf der Gewichtung
  // über die Saison und wie viele Vereine jeden Termin schon hatten
  UI.terminPlan = function (season, lid, S) {
    var pack = season.leagues[lid], nd = pack.days.length, raw = FR.packBlocks(pack), fin = nd - FR.FINAL_DAYS, half = Math.ceil(nd / 2);
    var ts = FR.terminState(season, lid), nextB = ts && !ts.done ? ts.b : -1, cap = FR.topCap(lid), first = season === FR.state.seasons[0];
    var pct = function (x) { return Math.round(100 * x); };
    // erstes Mal je Verein und Termin: an welchem Spieltag
    var firstAt = {};
    Object.keys(S.rows).forEach(function (id) {
      var seen = {};
      S.rows[id].days.forEach(function (c, d) { if (c && typeof c.k === 'number' && !seen[c.k]) { seen[c.k] = 1; firstAt[d] = (firstAt[d] || 0) + 1; } });
    });
    var info = raw.map(function (b, i) {
      var ws = FR.successWeight(b[0], nd), n1 = 0;
      for (var d = b[0]; d < b[1]; d++) n1 += firstAt[d] || 0;
      return { i: i, from: b[0] + 1, to: b[1], ws: ws, fixed: i < pack.fixed || b[0] >= fin, next: i === nextB, after: FR.blockDueAfter(b), firsts: n1, fin: b[1] > fin, only: b[0] >= fin };
    });
    var boxes = info.map(function (b) {
      if (b.only) return '<div class="blk on"><b>' + b.from + '.–' + b.to + '. Spieltag</b><span class="st">steht von Anfang an fest</span><span class="bx">Eigener Block: alle Spiele gleichzeitig, ' + FR.WD_LONG[S.final[0]] + ' ' + S.final[1] + '</span></div>';
      var basis = b.from === 1 ? (first ? 'Grundlage: Ansehen und die Saison davor (Startaufstellung)' : 'Grundlage: Ansehen und die Saison davor') : 'Grundlage: Tabelle und Form nach dem ' + (b.from - 1) + '. Spieltag';
      return '<div class="blk' + (b.fixed ? ' on' : '') + (b.next ? ' next' : '') + '"><b>' + (b.from === b.to ? b.from + '.' : b.from + '.–' + b.to + '.') + ' Spieltag</b>' +
        '<span class="st">' + (b.fixed ? 'terminiert' : b.next && ts.ready ? 'jetzt möglich' : b.after ? 'wenn der ' + b.after + '. Spieltag fertig ist' : 'zum Saisonstart') + '</span>' +
        '<span class="wbar2" title="Anziehungskraft in diesem Block: ' + pct(1 - b.ws) + ' % Ansehen, ' + pct(b.ws) + ' % Erfolg"><i class="a" style="width:' + pct(1 - b.ws) + '%">' + (1 - b.ws >= 0.18 ? pct(1 - b.ws) + ' %' : '') + '</i><i class="s" style="width:' + pct(b.ws) + '%">' + (b.ws >= 0.18 ? pct(b.ws) + ' %' : '') + '</i></span>' +
        '<span class="bx">' + esc(basis) + '</span>' +
        '<span class="bx">Topspiele: höchstens ' + cap + ' je Verein</span>' +
        (b.fixed && b.i > 0 ? '<span class="bx ok">' + (b.firsts ? b.firsts + '× zum ersten Mal auf einem Termin' : 'Alle schon einmal dagewesen') + '</span>' : '') +
        (b.fin ? '<small>' + (fin + 1) + '.–' + nd + '. alle gleichzeitig, ' + FR.WD_LONG[S.final[0]] + ' ' + S.final[1] + '</small>' : '') + '</div>';
    }).join('');
    // Verlauf: je Spieltag oben Ansehen, unten Erfolg (Anteil an der Anziehungskraft)
    var X0 = 46, X1 = 990, Y0 = 18, H = 110, w = (X1 - X0) / nd, svg = '';
    info.forEach(function (b) {
      var x = X0 + (b.from - 1) * w, bw = (Math.min(b.to, fin) - b.from + 1) * w, hs = H * b.ws;
      if (bw > 0) {
        svg += '<rect class="ga" x="' + x.toFixed(1) + '" y="' + Y0 + '" width="' + bw.toFixed(1) + '" height="' + (H - hs).toFixed(1) + '"/>' +
          '<rect class="gs" x="' + x.toFixed(1) + '" y="' + (Y0 + H - hs).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + hs.toFixed(1) + '"/>';
        if (bw > 34) svg += '<text class="gt" x="' + (x + bw / 2).toFixed(1) + '" y="' + (Y0 + (H - hs) / 2 + 4).toFixed(1) + '">' + pct(1 - b.ws) + ' %</text>' +
          '<text class="gt" x="' + (x + bw / 2).toFixed(1) + '" y="' + (Y0 + H - hs / 2 + 4).toFixed(1) + '">' + pct(b.ws) + ' %</text>';
      }
      if (b.next || b.fixed) svg += '<rect class="' + (b.next ? 'gnext' : 'gdone') + '" x="' + x.toFixed(1) + '" y="' + (Y0 + H + 4) + '" width="' + ((b.to - b.from + 1) * w).toFixed(1) + '" height="4" rx="2"/>';
      svg += '<line class="gl" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="' + (Y0 - 4) + '" y2="' + (Y0 + H + 10) + '"/>';
    });
    var xf = X0 + fin * w;
    svg += '<rect class="gf" x="' + xf.toFixed(1) + '" y="' + Y0 + '" width="' + (X1 - xf).toFixed(1) + '" height="' + H + '"/>';
    var xr = X0 + half * w;
    svg += '<line class="grr" x1="' + xr.toFixed(1) + '" x2="' + xr.toFixed(1) + '" y1="' + (Y0 - 14) + '" y2="' + (Y0 + H + 10) + '"/><text class="gax e" x="' + (xr - 5).toFixed(1) + '" y="' + (Y0 - 6) + '">Hinrunde</text><text class="gax s" x="' + (xr + 5).toFixed(1) + '" y="' + (Y0 - 6) + '">Rückrunde</text>';
    for (var d = 1; d <= nd; d++) {
      var isStart = info.some(function (b) { return b.from === d; });
      if (isStart || d === nd) svg += '<text class="gax' + (isStart ? ' b' : '') + '" x="' + (X0 + (d - 0.5) * w).toFixed(1) + '" y="' + (Y0 + H + 22) + '">' + d + '</text>';
    }
    svg += '<text class="gax e" x="' + (X0 - 6) + '" y="' + (Y0 + 8) + '">100 %</text><text class="gax e" x="' + (X0 - 6) + '" y="' + (Y0 + H) + '">0 %</text>';
    var chart = '<div class="wchart"><div class="why-sub">Gewichtung im Saisonverlauf<small>Anziehungskraft eines Vereins beim Terminieren: oben der Anteil Ansehen, unten der Anteil Erfolg (70 % Tabellenplatz, 30 % Form der letzten 5 Spiele). ' +
      'Er gilt für den ganzen Block und wird beim Terminieren festgelegt: zum Saisonstart ' + pct(1 - info[0].ws) + ' % Ansehen, dann je Block mehr Erfolg, im letzten Block ' + pct(info.filter(function (b) { return !b.only; }).pop().ws) + ' % Erfolg.</small></div>' +
      '<svg class="wsvg" viewBox="0 0 1000 ' + (Y0 + H + 30) + '" preserveAspectRatio="xMidYMid meet">' + svg + '</svg>' +
      '<div class="why-leg"><span class="lg-a">Ansehen</span><span class="lg-s">Erfolg</span><span class="lg-f">' + (fin + 1) + '.–' + nd + '. alle gleichzeitig</span><span class="lg-n">nächster Block</span><span class="lg-d">terminiert</span></div></div>';
    // Jeder Termin mindestens einmal
    var ids = Object.keys(S.rows), total = ids.length;
    var cov = S.cols.filter(function (c) { return c.kind; }).map(function (c) {
      var k = S.cols.indexOf(c), miss = ids.filter(function (id) { var r = S.rows[id]; return !r.n[k] && !r.p[k]; });
      var have = total - miss.length;
      return '<div class="cv-row"><span class="tchip k-' + (c.kind || 'normal') + '">' + esc(c.wd + ' ' + c.time) + '</span><span class="cv-bar"><i style="width:' + Math.round(100 * have / Math.max(1, total)) + '%"></i></span>' +
        '<b>' + have + '/' + total + '</b><span class="cv-miss">' + (miss.length ? miss.map(function (id) { return '<span title="' + esc(FR.nameOf(id)) + ' fehlt noch">' + UI.crest(id) + '</span>'; }).join('') : '<span class="ok">alle</span>') + '</span></div>';
    }).join('');
    var covBox = '<div class="cvbox"><div class="why-sub">Jeder Termin mindestens einmal<small>Wie viele Vereine jeden Termin schon hatten (gespielt oder angesetzt); die Wappen fehlen noch. Der Rechner gibt ihnen bei passenden Partien einen Vorteil, der mit der Saison wächst.</small></div>' + cov + '</div>';
    return '<div class="card"><div class="card-head"><h2>Ansetzung in Blöcken</h2><span class="grow"></span>' + UI.terminButton(season, lid) + '</div>' +
      '<div class="card-body"><div class="blocks pb">' + boxes + '</div><div class="plan-grid">' + chart + covBox + '</div></div></div>';
  };
  // Knopf „Jetzt terminieren“: setzt den nächsten Block an; erst wieder aktiv, wenn der Block davor fertig ist
  UI.terminButton = function (season, lid) {
    var ts = FR.terminState(season, lid);
    if (!ts || ts.done || !FR.editable(season)) return '';
    var what = ts.from + '.–' + ts.to + '. Spieltag';
    return '<button class="btn small' + (ts.ready ? ' pri' : '') + '" data-act="terminieren" data-lid="' + lid + '"' +
      (ts.ready ? ' title="Anstoßzeiten für den ' + what + ' festlegen"' : ' disabled title="Der ' + what + ' kann terminiert werden, sobald der ' + ts.after + '. Spieltag fertig ist"') + '>Jetzt Sp. ' + ts.from + '–' + ts.to + ' terminieren</button>';
  };
  UI.actions.terminieren = function (b) {
    var lid = b.getAttribute('data-lid'), season = FR.current(FR.state), ts = FR.terminState(season, lid);
    if (!ts || !FR.terminieren(season, lid)) return;
    var y = window.scrollY; UI.render(); window.scrollTo(0, y);
    UI.toast(FR.L[lid].name + ': ' + ts.from + '.–' + ts.to + '. Spieltag terminiert');
  };
  UI.actions.simDay = function (b) {
    var lid = b.getAttribute('data-lid'), md = +b.getAttribute('data-md');
    FR.simLeagues(FR.current(FR.state), lid, md); UI.render();
    UI.toast(FR.L[lid].name + ': ' + md + '. Spieltag simuliert');
  };
  UI.actions.simBlock = function (b) {
    var lid = b.getAttribute('data-lid'), from = +b.getAttribute('data-from'), to = +b.getAttribute('data-to'), s = FR.current(FR.state);
    for (var md = from; md <= to; md++) FR.simLeagues(s, lid, md);
    UI.render();
    UI.toast(FR.L[lid].name + ': ' + from + '.–' + to + '. Spieltag simuliert');
  };

  UI.leagueTabs.kreuz = function (season, lid) {
    var teams = FR.table(season, lid).map(function (r) { return r.id; });
    var res = {};
    FR.leagueGames(season, lid).forEach(function (g) { res[g.h + '>' + g.a] = g; });
    var head = '<tr><th></th>' + teams.map(function (id) { return '<th title="' + esc(FR.nameOf(id)) + '" style="text-align:center">' + UI.crest(id) + '</th>'; }).join('') + '</tr>';
    var body = teams.map(function (h) {
      return '<tr><td class="l team">' + UI.club(h, { short: true }) + '</td>' + teams.map(function (a) {
        if (h === a) return '<td style="background:var(--b-e9edf2)"></td>';
        var g = res[h + '>' + a];
        var c = g && g.hg != null ? (g.hg > g.ag ? 'color:var(--x-green)' : g.hg < g.ag ? 'color:var(--x-red)' : 'color:var(--mute)') : '';
        return '<td style="text-align:center;font-weight:700;' + c + '" title="' + esc(FR.nameOf(h) + ' – ' + FR.nameOf(a) + (g ? ', ' + g.md + '. Spieltag' : '')) + '">' + (g && g.hg != null ? g.hg + ':' + g.ag : '<span class="muted">·</span>') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Kreuztabelle</h2><span class="note">Zeile = Heimmannschaft, Spalte = Gast</span></div><div class="card-body flush" style="overflow-x:auto"><table class="t">' + head + body + '</table></div></div>';
  };

  // 20 gut unterscheidbare Farben; jeder Verein einer Liga bekommt für die Saison eine feste Farbe
  UI.TEAM_COLORS = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#00a5c8', '#f032e6', '#8fbf00', '#e6a100', '#469990',
    '#9a6324', '#800000', '#808000', '#000075', '#808080', '#000000', '#ff6f91', '#2f8f5b', '#6a5acd', '#c2185b'];
  UI.leagueColors = function (season, lid) {
    var out = {};
    season.leagues[lid].teams.slice().sort(function (a, b) { return FR.nameOf(a).localeCompare(FR.nameOf(b), 'de'); })
      .forEach(function (id, i) { out[id] = FR.farben.line(UI.TEAM_COLORS[i % UI.TEAM_COLORS.length]); });
    return out;
  };
  UI.leagueTabs.verlauf = function (season, lid) {
    var hist = FR.positionHistory(season, lid);
    var teams = FR.table(season, lid).map(function (r) { return r.id; });
    var colors = UI.leagueColors(season, lid);
    var key = 'hide:' + lid + ':' + season.year;
    // Zu Beginn sind alle Linien aus; anklicken blendet sie ein
    if (!UI.opts[key]) { UI.opts[key] = {}; teams.forEach(function (id) { UI.opts[key][id] = 1; }); }
    var hidden = UI.opts[key];
    var n = teams.length, days = hist.days;
    var ROW = 27, CR = 22, W = 1800, pl = 44, pr = 84, pt = 18, pb = 34, H = pt + (n - 1) * ROW + pb;
    var x = function (d) { return pl + (days > 1 ? (d - 1) * (W - pl - pr) / (days - 1) : (W - pl - pr) / 2); };
    var y = function (p) { return pt + (p - 1) * ROW; };
    var grid = '';
    for (var p = 1; p <= n; p++) grid += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(p) + '" y2="' + y(p) + '" style="stroke:var(--l-eef1f5)"/><text x="26" y="' + (y(p) + 4) + '" text-anchor="end">' + p + '</text><text x="' + (W - pr + 30) + '" y="' + (y(p) + 4) + '" text-anchor="end">' + p + '</text>';
    for (var d = 1; d <= days; d++) if (days <= 20 || d === 1 || d % 5 === 0 || d === days) grid += '<text x="' + x(d) + '" y="' + (H - 8) + '" text-anchor="middle">' + d + '</text>';
    var img = function (id, cx, cy) { return (UI.crestBg(id) ? '<rect fill="' + UI.crestBg(id) + '" x="' + (cx - CR / 2 - 1) + '" y="' + (cy - CR / 2 - 1) + '" width="' + (CR + 2) + '" height="' + (CR + 2) + '" rx="4"/>' : '') + '<image href="' + esc(FR.team(id).crest) + '" x="' + (cx - CR / 2) + '" y="' + (cy - CR / 2) + '" width="' + CR + '" height="' + CR + '"/>'; };
    var lines = teams.filter(function (id) { return !hidden[id]; }).map(function (id) {
      var pos = hist.rows[id] || [];
      if (!pos.length) return '';
      var c = colors[id];
      var pts = pos.map(function (pp, k) { return x(k + 1) + ',' + y(pp); }).join(' ');
      var dots = pos.map(function (pp, k) { return '<circle cx="' + x(k + 1) + '" cy="' + y(pp) + '" r="3.5" fill="' + c + '"/>'; }).join('');
      // Die Linie beginnt beim 1. Spieltag
      return '<g class="ln" data-id="' + id + '" data-hl="' + id + '"><title>' + esc(FR.nameOf(id)) + '</title><polyline points="' + pts + '" fill="none" stroke="' + c + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>' + dots + '</g>';
    }).join('');
    // Rechts neben den Plätzen: alle Vereine nach ihrem aktuellen Platz (anklicken blendet ein/aus)
    var side = teams.map(function (id, k) {
      return '<g class="side' + (hidden[id] ? ' off' : '') + '" data-act="trend" data-key="' + key + '" data-id="' + id + '" data-hl="' + id + '"><title>' + esc(FR.nameOf(id)) + '</title>' +
        '<rect x="' + (W - 30 - CR / 2 - 3) + '" y="' + (y(k + 1) - CR / 2 - 2) + '" width="' + (CR + 6) + '" height="' + (CR + 4) + '" fill="transparent"/>' + img(id, W - 30, y(k + 1)) + '</g>';
    }).join('');
    var svg = days ? '<svg class="chart trend" viewBox="0 0 ' + W + ' ' + H + '">' + grid + side + lines + '</svg>' : '<div class="empty">Noch kein Spieltag gespielt.</div>';
    var chips = teams.map(function (id) {
      var off = !!hidden[id];
      return '<button class="pick' + (off ? ' off' : '') + '" data-act="trend" data-key="' + key + '" data-id="' + id + '" data-hl="' + id + '"><i class="swatch" style="background:' + colors[id] + '"></i>' + UI.crest(id) + '<span class="club-name">' + esc(FR.shortName(id)) + '</span></button>';
    }).join('');
    return '<div class="card"><div class="card-head"><h2>Tabellenverlauf</h2><span class="note">Platz nach jedem Spieltag. Zu Beginn sind alle Linien aus: ein Wappen rechts oder einen Verein unten anklicken blendet seinen Verlauf ein oder aus. Mit der Maus darüber wird er hervorgehoben.</span><span class="grow"></span>' +
      '<button class="btn small" data-act="trendAll" data-key="' + key + '" data-v="0">Alle zeigen</button><button class="btn small" data-act="trendAll" data-key="' + key + '" data-v="1" data-lid="' + lid + '">Alle ausblenden</button></div>' +
      '<div class="card-body">' + svg + '</div><div class="pick-grid">' + chips + '</div></div>';
  };
  UI.actions.trend = function (b) {
    var key = b.getAttribute('data-key'), id = b.getAttribute('data-id');
    var hidden = UI.opts[key] = UI.opts[key] || {};
    if (hidden[id]) delete hidden[id]; else hidden[id] = 1;
    var y = window.scrollY; UI.render(); window.scrollTo(0, y);
  };
  UI.actions.trendAll = function (b) {
    var key = b.getAttribute('data-key'), hide = {};
    if (b.getAttribute('data-v') === '1') UI.viewSeason().leagues[b.getAttribute('data-lid')].teams.forEach(function (id) { hide[id] = 1; });
    UI.opts[key] = hide;
    var y = window.scrollY; UI.render(); window.scrollTo(0, y);
  };

  // Eine Zeile mit Spielpaarung für Tabellen: [Info] [Name Wappen 2:1 Wappen Name]
  function matchLine(m, showSeason) {
    var extra = m.ph != null ? m.ph + ':' + m.pa + ' i.E.' : m.nv ? 'n.V.' : '';
    return '<tr><td class="l muted">' + (showSeason ? FR.seasonName(m.y) + ', ' : '') + (m.to ? UI.cl(esc(m.rd), m.to, m.y) : esc(m.rd)) + '</td><td class="pair">' + UI.pairing(m.h, m.a, m.hg + ':' + m.ag, { extra: extra, lines: m.lines }) + '</td></tr>';
  }
  UI.matchLine = matchLine;

  // Bestenliste mit Gleichstand: die ersten n, dazu alle, die genauso viel haben wie der n-te.
  // Gleiche Werte teilen sich den Platz (1., 2., 2., 4., …); der Platz steht nur beim ersten.
  UI.topTies = function (list, val, desc, n) {
    n = n || 5;
    var sorted = list.slice().sort(function (a, b) { return desc ? val(b) - val(a) : val(a) - val(b); });
    if (!sorted.length) return [];
    var cut = val(sorted[Math.min(n, sorted.length) - 1]);
    var out = [], prev = null;
    sorted.forEach(function (x, i) {
      var v = val(x);
      if (i >= n && v !== cut) return;
      if (out.length && i >= n && out[out.length - 1].i !== i - 1) return;
      out.push({ x: x, i: i, v: v, rank: prev === v ? null : i + 1 });
      prev = v;
    });
    return out;
  };
  // Längste Serien je Verein in den Ligaspielen einer Saison (nach Spieltag)
  UI.seasonStreaks = function (season, lid) {
    var by = {};
    season.leagues[lid].teams.forEach(function (id) { by[id] = []; });
    FR.leagueGames(season, lid).filter(function (g) { return g.hg != null; }).sort(function (a, b) { return a.md - b.md; }).forEach(function (g) {
      var r = g.hg > g.ag ? 'S' : g.hg < g.ag ? 'N' : 'U';
      by[g.h].push({ r: r, md: g.md });
      by[g.a].push({ r: r === 'S' ? 'N' : r === 'N' ? 'S' : 'U', md: g.md });
    });
    var out = {};
    Object.keys(by).forEach(function (id) {
      var best = { S: null, U: null, winless: null };
      var run = { S: null, U: null, winless: null };
      by[id].forEach(function (x) {
        var hit = { S: x.r === 'S', U: x.r === 'U', winless: x.r !== 'S' };
        Object.keys(hit).forEach(function (k) {
          if (hit[k]) { run[k] = run[k] ? { n: run[k].n + 1, from: run[k].from, to: x.md } : { n: 1, from: x.md, to: x.md }; if (!best[k] || run[k].n > best[k].n) best[k] = run[k]; }
          else run[k] = null;
        });
      });
      out[id] = best;
    });
    return out;
  };
  UI.leagueTabs.statistik = function (season, lid) {
    var games = FR.leagueGames(season, lid).filter(function (g) { return g.hg != null; });
    var tab = FR.table(season, lid);
    if (!games.length) return '<div class="card"><div class="empty">Noch keine Spiele in dieser Saison.</div></div>';
    var goals = games.reduce(function (s, g) { return s + g.hg + g.ag; }, 0);
    var hw = games.filter(function (g) { return g.hg > g.ag; }).length, dr = games.filter(function (g) { return g.hg === g.ag; }).length;
    var kpi = '<div class="kpi"><div class="card"><b>' + (goals / games.length).toFixed(2).replace('.', ',') + '</b><span>Tore pro Spiel (' + goals + ' Tore in ' + games.length + ' Spielen)</span></div>' +
      '<div class="card"><b>' + Math.round(100 * hw / games.length) + ' %</b><span>Heimsiege</span></div>' +
      '<div class="card"><b>' + Math.round(100 * dr / games.length) + ' %</b><span>Unentschieden</span></div>' +
      '<div class="card"><b>' + Math.round(100 * (games.length - hw - dr) / games.length) + ' %</b><span>Auswärtssiege</span></div></div>';
    var defs = UI.statDefs(season, lid, games, tab);
    var tile = function (d) { return UI.statCard(season, lid, d, false); };
    var cats = '<div class="grid stat-grid">' + defs.filter(function (d) { return d.type !== 'game'; }).map(tile).join('') + '</div>';
    var gamesBox = '<div class="grid cols-2" style="margin-top:16px">' + defs.filter(function (d) { return d.type === 'game'; }).map(tile).join('') + '</div>';
    return kpi + '<p class="note">Auf eine Kachel klicken zeigt die komplette Liste.</p>' + cats + gamesBox;
  };
  // Kategorien der Statistik. Offensive und Defensive ohne „Tore“/„Gegentore“: das sagt schon der Titel.
  UI.statDefs = function (season, lid, games, tab) {
    games = games || FR.leagueGames(season, lid).filter(function (g) { return g.hg != null; });
    tab = tab || FR.table(season, lid);
    var rows = tab.slice(); // bei Gleichstand in Tabellenreihenfolge
    var st = UI.seasonStreaks(season, lid);
    var plural = function (one, many) { return function (v) { return v === 1 ? one : many; }; };
    var team = function (k, title, fn, desc, unit) { return { k: k, title: title, type: 'team', fn: fn, desc: desc, unit: unit, rows: rows }; };
    var streak = function (k, title, key) {
      var arr = rows.map(function (r) { return { id: r.id, s: st[r.id][key] }; }).filter(function (x) { return x.s && x.s.n > 0; });
      return { k: k, title: title, type: 'streak', list: arr };
    };
    // Höchste Siege erst ab 3 Toren Unterschied, torreichste Spiele erst ab 5 Toren
    var wins = games.filter(function (g) { return Math.abs(g.hg - g.ag) >= 3; });
    var many = games.filter(function (g) { return g.hg + g.ag >= 5; });
    return [
      team('off', 'Beste Offensive', function (r) { return r.tg; }, true),
      team('offw', 'Schlechteste Offensive', function (r) { return r.tg; }, false),
      team('def', 'Beste Defensive', function (r) { return r.gt; }, false),
      team('defw', 'Schlechteste Defensive', function (r) { return r.gt; }, true),
      team('s', 'Meiste Siege', function (r) { return r.s; }, true),
      team('u', 'Meiste Unentschieden', function (r) { return r.u; }, true),
      team('n', 'Meiste Niederlagen', function (r) { return r.n; }, true),
      streak('ss', 'Meiste Siege in Folge', 'S'),
      streak('sw', 'Keine Siege in Folge', 'winless'),
      streak('su', 'Unentschieden in Folge', 'U'),
      { k: 'win', title: 'Höchste Siege', type: 'game', list: wins, empty: 'Noch kein Sieg mit 3 oder mehr Toren Unterschied.', val: function (g) { return Math.abs(g.hg - g.ag) * 100 + Math.max(g.hg, g.ag); }, show: function (g) { return '+' + Math.abs(g.hg - g.ag); } },
      { k: 'goals', title: 'Torreichste Spiele', type: 'game', list: many, empty: 'Noch kein Spiel mit 5 oder mehr Toren.', val: function (g) { return g.hg + g.ag; }, show: function (g) { var n = g.hg + g.ag; return n + (n === 1 ? ' Tor' : ' Tore'); } }
    ];
  };
  // Eine Kachel (Ausschnitt) oder die komplette Liste (full)
  // Kacheln zeigen immer die ersten 10; wer gleichauf mit dem 10. ist, steht als „… und n weitere“ darunter
  UI.STAT_TOP = 10;
  UI.statCard = function (season, lid, d, full) {
    var lim = full ? 9999 : UI.STAT_TOP;
    var body = '', more = 0;
    if (d.type === 'game') {
      var items = UI.topTies(d.list, d.val, true, lim);
      if (!full && items.length > lim) { more = items.length - lim; items = items.slice(0, lim); }
      body = items.map(function (t) {
        var g = t.x;
        return '<tr' + (t.rank ? ' class="grp"' : '') + '><td class="pos">' + (t.rank ? t.rank + '.' : '') + '</td><td class="l muted small">' + g.md + '. Spieltag</td><td class="pair">' + UI.pairing(g.h, g.a, g.hg + ':' + g.ag) + '</td><td class="num muted">' + d.show(g) + '</td></tr>';
      }).join('');
    } else {
      var src, fn, fmt, note = null;
      if (d.type === 'team') {
        // Bei „meiste …“ zählen in der Kachel nur Vereine mit mindestens 1; die komplette Liste zeigt alle
        src = d.desc && !full ? d.rows.filter(function (r) { return d.fn(r) > 0; }) : d.rows;
        fn = d.fn; fmt = function (v) { return v; };
      } else {
        src = d.list; fn = function (x) { return x.s ? x.s.n : 0; };
        fmt = function (v) { return v + ' ' + (v === 1 ? 'Spiel' : 'Spiele'); };
        note = function (x) { return x.s ? (x.s.from === x.s.to ? x.s.from + '. Sp.' : x.s.from + '.–' + x.s.to + '. Sp.') : ''; };
      }
      var tops = UI.topTies(src, fn, d.type === 'team' ? d.desc : true, lim);
      if (!full && tops.length > lim) { more = tops.length - lim; tops = tops.slice(0, lim); }
      body = tops.map(function (t) {
        return '<tr' + (t.rank ? ' class="grp"' : '') + '><td class="pos">' + (t.rank ? t.rank + '.' : '') + '</td><td class="l team">' + UI.club(t.x.id) + '</td>' +
          (note ? '<td class="l muted small">' + (note(t.x) || '') + '</td>' : '') + '<td class="num"><b>' + fmt(t.v) + '</b></td></tr>';
      }).join('');
    }
    body = body || '<tr><td class="l muted" style="padding:10px 14px">Noch niemand</td></tr>';
    var table = (body ? '<table class="t top"><tbody>' + body + '</tbody></table>' : '<div class="empty">' + esc(d.empty || 'Noch nichts.') + '</div>') + (more ? '<p class="note" style="padding:0 14px">… und ' + more + (d.type === 'game' ? ' weitere Spiele' : ' weitere') + ' mit gleichem Wert.</p>' : '');
    if (full) return table;
    return '<div class="card stat-card" data-act="statFull" data-lid="' + lid + '" data-k="' + d.k + '" title="Komplette Liste zeigen"><div class="card-head"><h3>' + d.title + '</h3><span class="grow"></span><span class="muted small">alle ›</span></div><div class="card-body flush">' + table + '</div></div>';
  };
  UI.actions.statFull = function (el, e) {
    var link = e && e.target.closest && e.target.closest('a');
    if (link && el.contains(link)) { UI.go(link.getAttribute('href')); return; }
    var season = UI.viewSeason(), lid = el.getAttribute('data-lid'), k = el.getAttribute('data-k');
    var d = UI.statDefs(season, lid).filter(function (x) { return x.k === k; })[0];
    if (d) UI.showBox(d.title + ' · ' + FR.L[lid].name + ' ' + season.name, UI.statCard(season, lid, d, true));
  };

  // Teiltabellen: Heim/Auswärts und Hin-/Rückrunde, je zwei nebeneinander
  function subTable(season, lid, title, o) {
    return '<div class="card"><div class="card-head"><h2>' + title + '</h2></div><div class="card-body flush">' + UI.table(season, lid, FR.table(season, lid, o), { noZones: true, q: o }) + '</div></div>';
  }
  UI.leagueTabs.heimaus = function (season, lid) {
    return '<div class="twin">' + subTable(season, lid, 'Heimtabelle', { side: 'home' }) + subTable(season, lid, 'Auswärtstabelle', { side: 'away' }) + '</div>';
  };
  UI.leagueTabs.hinrueck = function (season, lid) {
    var half = season.leagues[lid].days.length / 2;
    return '<div class="twin hr3">' + subTable(season, lid, 'Hinrunde', { to: half }) + subTable(season, lid, 'Rückrunde', { from: half + 1 }) + autumnCard(lid) + '</div>';
  };
  // Herbstmeister der Liga: wer nach der Hinrunde vorne lag und was daraus wurde
  function autumnCard(lid) {
    var list = FR.autumn(lid), done = list.filter(function (x) { return x.done; }), won = done.filter(function (x) { return x.pl === 1; }).length;
    var rows = list.map(function (x) {
      var s = UI.seasonOf(x.y), z = x.done ? UI.zonesFor(s, lid, FR.table(s, lid))[x.id] || '' : '';
      return '<tr><td class="l">' + UI.clLeague(lid, x.y, x.name) + '</td><td class="l team">' + UI.club(x.id, { short: true }) + '</td><td title="' + x.lead + (x.lead === 1 ? ' Punkt' : ' Punkte') + ' vor ' + esc(FR.nameOf(x.second)) + '">' + x.pkt + '</td>' +
        '<td data-sort="' + -x.pl + '">' + (x.done ? '<span class="plc z-' + (z || 'mid') + '"' + (x.pl > 1 ? ' title="Meister wurde ' + esc(FR.nameOf(x.champ)) + '"' : '') + '>' + x.pl + '.</span>' : '<span class="muted" title="Die Saison läuft noch">jetzt ' + x.pl + '.</span>') + '</td></tr>';
    }).join('');
    return '<div class="card hm"><div class="card-head"><h2>Herbstmeister</h2><span class="grow"></span>' + (done.length ? '<span class="note">' + won + ' von ' + done.length + ' wurden Meister</span>' : '') + '</div>' +
      '<div class="card-body flush hm-b"><div>' + (rows ? '<table class="t hist"><thead><tr><th class="l">Saison</th><th class="l">Verein</th><th title="Punkte nach der Hinrunde">Pkt</th><th>Am Ende</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty">Noch keine Hinrunde fertig gespielt.</div>') + '</div></div></div>';
  }

  UI.leagueTabs.ewig = function (season, lid) {
    // Zeitraum: alle Saisons oder nur die letzten 10 oder 5 (Auswahl bleibt beim Wechsel der Liga; gibt es dort nicht mehr Saisons, zählen alle)
    var span = FR.eternalSeasons(lid), picks = [10, 5].filter(function (n) { return span.length > n; }), want = +UI.opts.ewigN || 0, last = picks.indexOf(want) >= 0 ? want : 0;
    var rows = FR.eternalTable(lid, last), all = {};
    if (last) FR.eternalTable(lid).forEach(function (r) { all[r.id] = r.pl; });
    if (!rows.length) return '<div class="card"><div class="empty">Noch keine Daten.</div></div>';
    // Bundesliga: wer im Rechner noch nie abgestiegen ist, hat eine leicht goldene Zeile
    var never = lid === 'BL' && !last ? FR.blNeverDown() : {};
    // wo der Verein in der laufenden Saison spielt; wer in dieser Liga ist, steht kräftig da
    var cur = FR.current(FR.state), here = 0;
    // letzte Saison des Vereins in dieser Liga
    var names = {};
    FR.state.seasons.forEach(function (s) { names[s.year] = s.name; });
    var ago = function (y) { var d = cur.year - y; return d < 1 ? 'diese Saison' : d === 1 ? 'letzte Saison' : 'vor ' + d + ' Jahren'; };
    var body = rows.map(function (r) {
      var now = FR.leagueOf(cur, r.id), on = now === lid;
      if (on) here++;
      var cls = (never[r.id] ? 'never-down ' : '') + (on ? 'now-in' : 'now-out');
      return '<tr class="' + cls + '"' + (never[r.id] ? ' title="Im Rechner noch nie aus der Bundesliga abgestiegen"' : '') + '><td class="pos">' + r.pl + '</td>' + (last ? '<td class="ew-all">' + all[r.id] + '</td>' : '') + '<td class="l team">' + UI.club(r.id) + '</td><td class="now" data-sort="' + (now ? FR.ALL_LEAGUES.indexOf(FR.L[now]) : 99) + '">' + UI.clLeague(now, cur.year, '<span class="comp-tag' + (on ? ' now' : '') + '">' + esc(now ? FR.L[now].short : '') + '</span>', '<span class="comp-tag">Amateure</span>') + '</td><td>' + r.j + '</td><td>' + r.sp + '</td><td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td><td class="tgt">' + UI.tgt(r.tg, r.gt) + '</td><td>' + FR.signed(r.td) + '</td><td class="pts">' + r.pkt + '</td><td class="last" data-sort="' + r.last + '">' + ago(r.last) + ' <span class="muted">' + names[r.last] + '</span></td></tr>';
    }).join('');
    return '<div class="card narrow ewig-c"><div class="card-head"><h2>Ewige Tabelle ' + esc(FR.L[lid].name) + '</h2><span class="note">' + (last ? 'Nur die letzten ' + last + ' Saisons, ' + span[span.length - last].name + ' bis ' + span[span.length - 1].name + '. ' : 'Alle Spielzeiten seit Start, drei Punkte pro Sieg. ') + (cur.leagues[lid] ? (span[span.length - 1] === cur ? 'Die laufende Saison zählt mit. ' : '') + 'Kräftig: spielt ' + cur.name + ' in dieser Liga (' + here + ').' : 'Die Liga gibt es nicht mehr, die Tabelle bleibt so stehen.') + (lid === 'BL' && !last ? ' <span class="never-key">Leicht golden</span>: im Rechner noch nie aus der Bundesliga abgestiegen.' : '') + '</span>' + (picks.length ? '<span class="grow"></span>' + UI.seg('ewigN', [['', 'Alle Saisons']].concat(picks.map(function (n) { return [String(n), 'Letzte ' + n]; })), last ? String(last) : '') : '') + '</div><div class="card-body flush">' +
      '<table class="t sums ewig-t"><thead><tr><th>#</th>' + (last ? '<th class="ew-all" title="Platz in der Ewigen Tabelle über alle Saisons">Ewig</th>' : '') + '<th class="l">Verein</th><th class="now" title="Liga in der laufenden Saison ' + cur.name + '">Aktuell</th><th>Jahre</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th class="tgt" title="Tore und Gegentore">T/GT</th><th>Diff</th><th>Pkt</th><th class="last" title="Letzte Saison in dieser Liga">Zuletzt</th></tr></thead><tbody>' + body + '</tbody></table></div></div>';
  };

  UI.leagueTabs.historie = function (season, lid, route) {
    var champs = FR.champions(lid);
    var R = FR.REAL();
    var realRows = lid === 'BL' ? R.meister : [];
    var bl = lid === 'BL';
    // Bundesliga: die ersten Vier mit Punkten; sonst Meister, weitere Aufsteiger und Relegationssieger
    var sc = function (id) { return id ? '<a class="club" href="#/verein/' + id + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.shortName(id)) + '</span></a>' : ''; };
    var many = function (ids) { return ids.length ? ids.map(sc).join('') : '<span class="muted">–</span>'; };
    // Relegation gab es nur in den Regionalligen (Zweite gegen Zweite um die 4. Liga), bis zur Übergangssaison
    var hasRel = FR.state.seasons.some(function (x) { return UI.relTargetOf(x, lid); });
    var cols = bl ? 5 : hasRel ? 4 : 3;
    var closedOf = function (lid) { return FR.state.seasons.filter(function (x) { return x.status === 'closed' && x.leagues[lid]; }).reverse(); };
    var rowsOf = function (lid) { return closedOf(lid).map(function (x) {
      var tab = FR.table(x, lid), link = '<td class="l">' + UI.clLeague(lid, x.year, x.name) + '</td>';
      // je Platz Wappen und Name
      var place = function (r, i) { return '<td class="l team hc' + (i ? '' : ' first') + '"><span class="hplace">' + sc(r.id) + '</span></td>'; };
      if (bl) return '<tr>' + link + tab.slice(0, 4).map(place).join('') + '</tr>';
      var ups = FR.transitionPlan(x).moves.filter(function (m) { return m.from === lid && m.type === 'up'; }).sort(function (p, q) { return p.pl - q.pl; });
      var champ = tab[0].id;
      var direct = ups.filter(function (m) { return m.via !== 'Relegation' && m.id !== champ; }).map(function (m) { return m.id; });
      var rel = ups.filter(function (m) { return m.via === 'Relegation'; }).map(function (m) { return m.id; });
      return '<tr>' + link + place(tab[0], 0) + '<td class="l team hc">' + many(direct) + '</td>' + (hasRel ? '<td class="l team hc">' + many(rel) + '</td>' : '') + '</tr>';
    }).join(''); };
    var calcRows = rowsOf(lid);
    var sec = function (txt) { return '<tr class="sec"><td colspan="' + cols + '">' + txt + '</td></tr>'; };
    var body = '';
    if (realRows.length) {
      var blr = realRows.filter(function (m) { return m[4] === 'bl'; }), de = realRows.filter(function (m) { return m[4] === 'de'; });
      var row = function (m) { return '<tr><td class="l">' + m[1] + '</td><td class="l team hc first">' + UI.realClub(m[2], m[3]) + '</td><td colspan="' + (cols - 2) + '"></td></tr>'; };
      body = sec('Im Rechner') + (calcRows || '<tr><td class="l muted" colspan="' + cols + '">Noch keine abgeschlossene Saison.</td></tr>') +
        sec('Bundesliga ' + blr[blr.length - 1][1] + '–' + blr[0][1]) + blr.map(row).join('') +
        sec('Deutsche Meisterschaft vor der Bundesliga ' + de[de.length - 1][1] + '–' + de[0][1]) + de.map(row).join('');
    } else body = calcRows;
    // 4. Bundesliga: darunter die beiden 4. Ligen als Vorgeschichte; ihre Titel zählen hier nicht mit
    var before = lid === 'BL4' ? UI.PAIR.filter(function (x) { return closedOf(x).length; }) : [];
    if (before.length) body = sec('4. Bundesliga') + (calcRows || '<tr><td class="l muted" colspan="' + cols + '">Noch keine abgeschlossene Saison.</td></tr>') +
      before.map(function (x) { var c = closedOf(x); return sec('Davor: ' + esc(FR.L[x].name) + ' ' + (c.length > 1 ? c[c.length - 1].name + ' bis ' : '') + c[0].name) + rowsOf(x); }).join('');
    var head = bl ? '<th class="l">Saison</th><th class="l">Meister</th><th class="l">Zweiter</th><th class="l">Dritter</th><th class="l">Vierter</th>'
      : '<th class="l">Saison</th><th class="l">Meister</th><th class="l">' + (hasRel ? 'Weitere Aufsteiger' : 'Aufsteiger') + '</th>' + (hasRel ? '<th class="l">Relegation</th>' : '') + '';
    var colg = '<colgroup><col class="hc-season">' + new Array(cols).join('<col>') + '</colgroup>';
    var list = body ? '<table class="t hist hist-top nosort">' + colg + '<thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>' : '<div class="empty">Noch keine abgeschlossene Saison.</div>';
    // Titel je Verein: Rechner und Realität
    var by = {};
    var get = function (key, name, id) { return by[key] || (by[key] = { name: name, id: id, calc: 0, real: 0 }); };
    champs.forEach(function (c) { get(c.id, FR.nameOf(c.id), c.id).calc++; });
    realRows.forEach(function (m) { get(m[3] || 'n:' + m[2], m[3] ? FR.nameOf(m[3]) : m[2], m[3]).real++; });
    var keys = Object.keys(by).sort(function (a, b) { var x = by[a], y = by[b]; return (y.calc + y.real) - (x.calc + x.real) || y.calc - x.calc || x.name.localeCompare(y.name, 'de'); });
    var rec = keys.map(function (k) {
      var r = by[k];
      return '<tr><td class="l team">' + (r.id ? UI.club(r.id) : UI.realClub(r.name, '')) + '</td>' + (realRows.length ? '<td>' + (r.calc || '') + '</td><td>' + (r.real || '') + '</td>' : '') + '<td class="num"><b>' + (r.calc + r.real) + '</b></td></tr>';
    }).join('');
    var recHead = realRows.length ? '<thead><tr><th class="l">Verein</th><th>Rechner</th><th>Real</th><th>Gesamt</th></tr></thead>' : '';
    return '<div class="grid hist-grid"><div class="card"><div class="card-head"><h2>' + (bl ? 'Meister und Plätze 2–4' : 'Meister und Aufsteiger') + '</h2>' + (realRows.length ? '<span class="note">Real: alle Deutschen Meister seit 1902/03. Vereine, die es im Rechner nicht gibt, stehen ohne Wappen da.</span>' : '') + '</div><div class="card-body flush">' + list + '</div></div>' +
      '<div class="card" style="align-self:start"><div class="card-head"><h2>Meistertitel je Verein</h2>' + (before.length ? '<span class="note">nur 4. Bundesliga</span>' : '') + '</div><div class="card-body flush">' + (rec ? '<table class="t">' + recHead + '<tbody>' + rec + '</tbody></table>' : '<div class="empty">–</div>') + '</div></div></div>';
  };

  // Siegerliste eines Pokals, für alle Pokale gleich aufgebaut: links die Endspiele (Rechner oben, darunter real, soweit
  // bekannt), rechts die Pokalsiege je Verein (Rechner, real, gesamt). DFB-Pokal: real seit 1935, 1949–1991 der
  // FDGB-Pokal daneben (zählt real mit). Landespokal: die echten Endspiele (R.landfin).
  var LAND_VERBAND = { 'Baden-Württemberg': ['Württemberg', 'Baden', 'Südbaden'], 'Nordrhein-Westfalen': ['Westfalen', 'Niederrhein', 'Mittelrhein'], 'Rheinland-Pfalz': ['Südwest', 'Rheinland'] };
  // Pokalsiege und Endspiele je Verein: im Rechner und real (DFB-Pokal mit FDGB-Pokal; Landespokal mit den echten Endspielen)
  UI.cupCounts = function (key, wins) {
    var R = FR.REAL(), cnt = {};
    wins = wins || FR.cupWinners(key);
    var get = function (name, id) { var k = id || 'n:' + name; return cnt[k] || (cnt[k] = { name: id ? FR.nameOf(id) : name, id: id, calc: 0, real: 0, finCalc: 0, finReal: 0 }); };
    wins.forEach(function (w) { get('', w.id).calc++; get('', w.id).finCalc++; if (w.fin) get('', w.fin).finCalc++; });
    if (key === 'dfb') {
      R.dfb.concat(R.fdgb).forEach(function (f) { var x = get(f[2], f[3]); x.real++; x.finReal++; get(f[5], f[6]).finReal++; });
    } else if (key !== 'dfl' && !LAND_VERBAND[key]) {
      // nur wenn es den Landespokal in echt unter dem Namen gibt; sonst ist er ein neuer Titel. Zweite Mannschaften für sich
      var side = function (name, id, two) { return two ? get(id && FR.TEAMS[id] ? FR.nameOf(id) + ' II' : name, '') : get(name, FR.TEAMS[id] ? id : ''); };
      ((R.landfin || {})[key] || []).forEach(function (f) {
        var w = side(f[1], f[2], f[6] & 1);
        w.real++; w.finReal++;
        if (f[4]) side(f[4], f[5], f[6] & 2).finReal++;
      });
    }
    return Object.keys(cnt).map(function (k) { return cnt[k]; });
  };
  UI.cupHistory = function (key, wins) {
    var R = FR.REAL(), dfb = key === 'dfb', land = key !== 'dfb' && key !== 'dfl';
    var sec = function (txt) { return '<tr class="sec"><td colspan="4">' + txt + '</td></tr>'; };
    var full = function (label, inner) { return '<tr><td class="l">' + label + '</td><td class="pair" colspan="3">' + inner + '</td></tr>'; };
    // Topf-Farben (Profi/Amateur) im DFB-Pokal nur für die letzten 30 Endspiele: ältere bräuchten das Ansehen jeder Saison
    var calc = wins.map(function (w, i) { return full(UI.cl(w.name, UI.cupHash(key, w.name, 'Sieger'), w.name), UI.finalPairing(w, dfb && i >= 30)); }).join('');
    var real = '', note = 'Das Endspiel, wie es gespielt wurde; der Sieger steht kräftig da.', realNote = '';
    if (dfb) {
      var by = {};
      R.dfb.forEach(function (f) { (by[f[0]] = by[f[0]] || {}).d = f; });
      R.fdgb.forEach(function (f) { (by[f[0]] = by[f[0]] || {}).f = f; });
      var years = Object.keys(by).map(Number).sort(function (a, b) { return b - a; });
      var fdgbFrom = R.fdgb[R.fdgb.length - 1][0], fdgbTo = R.fdgb[0][0];
      var lab = function (y) { return y <= 1943 ? String(y) : FR.seasonName(y - 1); }; // Tschammerpokal je Kalenderjahr
      var half = function (f) { return '<td class="pair half">' + UI.realPairing(f[2], f[3], f[5], f[6], f[4], f[8]) + '</td>'; };
      var none = '<td class="muted pair half">nicht ausgetragen</td>';
      var dfbRow = function (y) { var f = by[y].d; return full(lab(y), UI.realPairing(f[2], f[3], f[5], f[6], f[4], f[8])); };
      var newer = years.filter(function (y) { return y > fdgbTo; }), older = years.filter(function (y) { return y < fdgbFrom; });
      var both = years.filter(function (y) { return y >= fdgbFrom && y <= fdgbTo; });
      real = sec('DFB-Pokal ' + lab(newer[newer.length - 1]) + '–' + lab(newer[0])) + newer.map(dfbRow).join('') +
        sec('DFB-Pokal und FDGB-Pokal (DDR) ' + lab(both[both.length - 1]) + '–' + lab(both[0])) +
        '<tr class="sub"><th class="l">Saison</th><th class="c">DFB-Pokal</th><th class="l split">Spielzeit</th><th class="c">FDGB-Pokal (DDR)</th></tr>' +
        both.map(function (y) { var e = by[y]; return '<tr><td class="l">' + lab(y) + '</td>' + (e.d ? half(e.d) : none) + (e.f ? '<td class="l split">' + esc(e.f[1]) + '</td>' + half(e.f) : '<td class="split"></td>' + none) + '</tr>'; }).join('') +
        sec('Tschammerpokal ' + lab(older[older.length - 1]) + '–' + lab(older[0]) + ', Vorläufer des DFB-Pokals (vom DFB mitgezählt)') + older.map(dfbRow).join('');
      note = 'Im Rechner steht das Endspiel, wie es gespielt wurde, der Sieger kräftig. Real seit 1935 ebenso: links das Heimteam, der Sieger kräftig. Vereine, die es im Rechner nicht gibt, stehen ohne Wappen da.';
      realNote = 'Real: DFB-Pokal und FDGB-Pokal';
    } else if (land && LAND_VERBAND[key]) {
      note = 'Den Landespokal ' + esc(key) + ' gibt es in echt nicht (dort die Verbandspokale ' + LAND_VERBAND[key].join(', ') + '), er zählt als eigener, neuer Titel. Nur im Rechner.';
    } else if (land) {
      var list = (R.landfin || {})[key] || [];
      if (list.length) {
        var gaps = list.some(function (f) { return !f[4] && !f[7]; });
        real = sec('Real: Endspiele ' + FR.seasonName(list[list.length - 1][0] - 1) + '–' + FR.seasonName(list[0][0] - 1)) +
          list.map(function (f) {
            return full(FR.seasonName(f[0] - 1) + (f[6] & 4 ? ' <small class="muted">Amateure</small>' : ''), f[4] ? UI.realPairing(f[1], f[2], f[4], f[5], f[3] || '–:–', f[6] & 8) :
              '<span class="pairing"><span class="ph">' + UI.realClub(f[1], f[2]) + '</span><span class="pc"><b>–</b></span><span class="pa muted small">' + esc(f[7] || 'Finalgegner nicht bekannt') + '</span></span>');
          }).join('');
        note = 'Das Endspiel, wie es gespielt wurde: links das Heimteam, der Sieger kräftig. Ist bei echten Endspielen nicht bekannt, wer Heimteam war, steht der Sieger links.' + (gaps ? ' Von manchen Jahren ist nur der Sieger bekannt.' : '') + (key === 'Niedersachsen' ? ' Seit 2018/19 gibt es zwei Pokale: einen für 3. Liga und Regionalliga, einen für Amateure.' : '');
        realNote = 'Real: Landespokalsieger';
      }
    }
    var table = '<table class="t hist cuphist nosort"><colgroup><col class="ch-s"><col><col class="ch-s"><col></colgroup><thead><tr><th class="l">Saison</th><th class="c" colspan="3">Endspiel</th></tr></thead><tbody>' +
      sec('Im Rechner') + (calc || '<tr><td class="l muted" colspan="4">Noch kein Pokalsieger im Rechner.</td></tr>') + real + '</tbody></table>';
    var rows = UI.cupCounts(key, wins).filter(function (r) { return r.calc + r.real > 0; }).sort(function (a, b) {
      return (b.calc + b.real) - (a.calc + a.real) || b.calc - a.calc || a.name.localeCompare(b.name, 'de');
    });
    var tally = rows.length ? '<table class="t top"><thead><tr><th class="l">Verein</th><th>Rechner</th><th>Real</th><th>Ges.</th></tr></thead><tbody>' + rows.map(function (r) {
      return '<tr><td class="l team">' + (r.id ? UI.club(r.id) : UI.realClub(r.name, '')) + '</td><td>' + (r.calc || '') + '</td><td>' + (r.real || '') + '</td><td class="num"><b>' + (r.calc + r.real) + '</b></td></tr>';
    }).join('') + '</tbody></table>' : '<div class="empty">Noch kein Pokalsieger.</div>';
    return '<div class="grid side"><div class="card"><div class="card-head"><h2>Endspiele</h2><span class="note">' + note + '</span></div><div class="card-body flush scroll-x">' + table + '</div></div>' +
      '<div class="card" style="align-self:start"><div class="card-head"><h2>Pokalsiege je Verein</h2>' + (realNote ? '<span class="note">' + realNote + '</span>' : '') + '</div><div class="card-body flush">' + tally + '</div></div></div>';
  };

  // ---------- Pokal ----------
  UI.pages.pokal = function (route) {
    var season = UI.viewSeason();
    var key = route[1] || 'dfb';
    // Finaltag der Amateure: eigene Seite neben den Pokalen (alte Links über den DFB-Pokal gehen weiter)
    if (key === 'fda' || route[2] === 'finaltag') return '<div class="page-head"><h1>Finaltag der Amateure</h1><span class="sub">' + season.name + '</span></div>' + UI.finaltag(season);
    var cup = FR.cupByKey(season, key);
    if (!cup) return '<div class="card"><div class="empty">' + (key === 'dfl' ? 'Den DFL-Pokal gibt es ab der Saison, die nach diesem Stand neu angelegt wird' + (season === FR.current(FR.state) ? ' (' + FR.seasonName(season.year + 1) + ')' : '') + '. In der Saison ' + season.name + ' wird er noch nicht gespielt.' : 'Diesen Pokal gibt es in der Saison ' + season.name + ' nicht.') + '</div></div>';
    var ups = key === 'dfb' || key === 'dfl';
    var tab = route[2] && (route[2] !== 'ueberraschungen' || ups) ? route[2] : 'runden';
    var base = '#/pokal/' + encodeURIComponent(key);
    var champ = FR.cupChampion(cup);
    var head = '<div class="page-head"><h1>' + esc(cup.name) + '</h1><span class="sub">' + season.name + ' · ' + cup.teams.length + ' Teilnehmer' + (FR.isLand(cup) ? ' von ' + FR.landPossible(season, key) + ' möglichen' : '') + '</span><span class="grow"></span>' +
      (champ ? '<span class="badge gold" style="background:var(--accent2);color:var(--on-accent2);padding:6px 12px;border-radius:14px;font-weight:700">Pokalsieger: ' + esc(FR.nameOf(champ)) + '</span>' : '') + '</div>' +
      '<div class="tabs"><a href="' + base + '/runden" class="' + (tab === 'runden' ? 'on' : '') + '">Runden</a><a href="' + base + '/termine" class="' + (tab === 'termine' ? 'on' : '') + '">Terminierung</a><a href="' + base + '/teilnehmer" class="' + (tab === 'teilnehmer' ? 'on' : '') + '">Teilnehmer</a>' + '<a href="' + base + '/quali" class="' + (tab === 'quali' ? 'on' : '') + '">Qualifikation</a><a href="' + base + '/sieger" class="' + (tab === 'sieger' ? 'on' : '') + '">Siegerliste</a><a href="' + base + '/rekorde" class="' + (tab === 'rekorde' ? 'on' : '') + '">Rekorde</a>' + (ups ? '<a href="' + base + '/ueberraschungen" class="' + (tab === 'ueberraschungen' ? 'on' : '') + '">Überraschungen</a>' : '') + '</div>';
    if (tab === 'rekorde') return head + UI.cupRecords(key);
    if (tab === 'ueberraschungen') return head + UI.cupUpsets(key, season);
    if (tab === 'termine') return head + UI.cupTermine(season, cup, route[3]);
    if (tab === 'quali' && key === 'dfl') return head + UI.dflQuali(season, cup);
    if (tab === 'quali' && key !== 'dfb') return head + UI.landQuali(season, cup);
    if (tab === 'quali' && key === 'dfb') {
      // Amateurtopf: wer über die Liga, den Landespokalsieg oder das Landespokal-Finale dabei ist
      var am = FR.dfbPots(season, cup).am, via = FR.dfbVia(season), part = FR.cupPart(season, 'dfb');
      var WAYS = [['liga', 'Über die Liga'], ['sieger', 'Landespokalsieger'], ['finale', 'Über das Landespokal-Finale'], ['nach', 'Nachgerückt']];
      var card = function (w) {
        var list = w[2] || am.filter(function (id) { return (via[id] || { t: 'nach' }).t === w[0]; });
        if (!list.length) return '';
        // über die Liga nach dem Abschluss der Vorsaison, über den Landespokal nach Bundesland
        list.sort(function (a, b) { var x = via[a] || {}, y = via[b] || {}; return (w[0] === 'liga' ? (x.o || 9999) - (y.o || 9999) : 0) || (x.d || '').localeCompare(y.d || '', 'de') || FR.nameOf(a).localeCompare(FR.nameOf(b), 'de'); });
        return '<div class="card"><div class="card-head"><h2>' + w[1] + '</h2><span class="tag">' + list.length + '</span></div><div class="card-body flush"><table class="t quali-t quali-c"><tbody>' + list.map(function (id) {
          var v = via[id] || {}, lid = FR.leagueOf(season, id);
          // unter dem Namen der Weg; beim Finalisten daneben mit Wappen der Sieger, für den er nachrückt
          return '<tr><td class="l team">' + UI.clubLines(id, [esc(v.d || '') + (v.n && !v.w ? ' · ' + esc(v.n) : '')]) + '</td>' +
            (w[0] === 'finale' ? '<td class="l team win">' + (v.w ? UI.clubLines(v.w, ['Sieger, ' + esc(v.n)]) : '') + '</td>' : '') +
            '<td class="part">' + UI.partText(part[id]) + '</td><td class="lg"><span class="comp-tag" title="' + esc(lid ? FR.L[lid].name : FR.amName(id)) + '">' + esc(lid ? FR.L[lid].short : 'Amateure') + '</span></td></tr>';
        }).join('') + '</tbody></table></div></div>';
      };
      // Profitopf: nach der Liga der letzten Saison
      var isAm = {};
      am.forEach(function (id) { isAm[id] = 1; });
      var pros = cup.teams.filter(function (id) { return !isAm[id]; });
      var lv = function (id) { var o = (via[id] || {}).o; return o ? Math.floor(o / 100) : 9; };
      var PRO = [['liga', 'Bundesliga', 1], ['liga', '2. Bundesliga', 2], ['liga', 'Weitere', 0]].map(function (w) {
        return [w[0], w[1], pros.filter(function (id) { return w[2] ? lv(id) === w[2] : lv(id) > 2; })];
      });
      return head + '<p class="note">Die ' + am.length + ' Vereine aus dem Amateurtopf und wie sie in den Pokal gekommen sind. Rechts die wievielte Teilnahme im Rechner es ist und die Liga, in der sie jetzt spielen.</p><div class="grid quali">' +
        card(WAYS[0]) + card(WAYS[1]) + '<div class="grid" style="align-content:start">' + card(WAYS[2]) + card(WAYS[3]) + '</div></div>' +
        '<h2 class="quali-h">Profitopf</h2><p class="note">Die besten ' + pros.length + ' der letzten Saison.</p><div class="grid quali">' + PRO.map(card).join('') + '</div>';
    }
    if (tab === 'teilnehmer') {
      var order = FR.ALL_LEAGUES.map(function (l) { return l.id; }).concat(['AM']);
      var lucky = {};
      (cup.lucky || []).forEach(function (id) { lucky[id] = 1; });
      // Vereine nach Liga gruppiert
      var groups = function (list) {
        var by = {};
        list.forEach(function (id) { var lv = FR.leagueOf(season, id) || 'AM:' + FR.team(id).bl; (by[lv] || (by[lv] = [])).push(id); });
        // Amateure je Bundesland in eigener Gruppe, nach Bundesland sortiert
        var keys = order.filter(function (k) { return by[k]; }).concat(Object.keys(by).filter(function (k) { return k.indexOf('AM:') === 0; }).sort(function (a, b) { return a.localeCompare(b, 'de'); }));
        return keys.map(function (k) {
          return '<div class="pot-group' + (by[k].length > 24 ? ' wide' : '') + '"><h3>' + esc(k.indexOf('AM:') === 0 ? FR.amName(by[k][0]) : FR.L[k].name) + ' <span class="muted">' + by[k].length + '</span></h3><div class="pg-list">' +
            by[k].map(function (id) { return '<div style="padding:3px 0">' + UI.club(id) + UI.cupHolderTag(season, cup, id) + (lucky[id] ? ' <span class="comp-tag" title="Zufällig ins Teilnehmerfeld gelost">gelost</span>' : '') + '</div>'; }).join('') + '</div></div>';
        }).join('');
      };
      if (key === 'dfb') {
        var pots = FR.dfbPots(season, cup);
        var pot = function (title, list, note) {
          return '<div class="card"><div class="card-head"><h2>' + title + '</h2><span class="tag">' + list.length + ' Vereine</span><span class="note">' + note + '</span></div><div class="card-body pot-groups">' + groups(list) + '</div></div>';
        };
        return head + '<div class="grid pots">' + pot('Profitopf', pots.pro, 'Die besten ' + pots.pro.length + ' nach der Vorsaison: Bundesliga, dann die 2. Bundesliga nach Platz.') +
          pot('Amateurtopf', pots.am, 'Alle übrigen. In der 1. Runde trifft jeder auf einen Verein aus dem Profitopf und hat Heimrecht.') + '</div>';
      }
      if (key === 'dfl' && season.leagues.BL4) return head + '<p class="note">' + dflWho(season) + '. In welcher Runde jeder einsteigt, steht unter Qualifikation.</p><div class="card"><div class="card-body pot-groups">' +
        FR.dflGroups(season, cup).map(function (g) {
          return '<div class="pot-group"><h3>' + esc(g.name) + ' <span class="muted">' + g.ids.length + '</span></h3><div class="pg-list">' + g.ids.map(function (id) { return '<div style="padding:3px 0">' + UI.club(id) + UI.cupHolderTag(season, cup, id) + '</div>'; }).join('') + '</div></div>';
        }).join('') + '</div></div>';
      if (key === 'dfl') return head + '<p class="note">Alle ' + cup.teams.length + ' Vereine, die in der Saison ' + esc(season.name) + ' in der Bundesliga bis zu den beiden 4. Ligen spielen. In welcher Runde jeder einsteigt, steht unter Qualifikation.</p><div class="card"><div class="card-body pot-groups">' + groups(cup.teams) + '</div></div>';
      var big = (cup.lucky || []).length > 0 || cup.feld >= 2; // Feld begrenzt, Größe wie in der Saison gespeichert
      var fieldNote = cup.v >= 2 ? '<p class="note">' + (big ? cup.teams.length + ' Vereine: zuerst alle Vereine aus einer Liga (ab 3. Bundesliga abwärts), dann die Amateure nach Ansehen; ' + (cup.lucky || []).length + ' Amateure sind zufällig gelost („gelost“), damit nicht immer dieselben dabei sind.'
        : 'Alle Vereine aus ' + esc(key) + ' ab 3. Bundesliga abwärts sind dabei: zuerst die aus einer Liga, dann die Amateure nach Ansehen.') +
        (FR.landShort(cup) ? ' In der ' + esc(cup.names[0]) + ' spielen die letzten ' + 2 * FR.landShort(cup) + ' dieser Reihenfolge, die besten ' + (cup.teams.length - 2 * FR.landShort(cup)) + ' haben ein Freilos.' : '') + '</p>' : '';
      return head + fieldNote + '<div class="card"><div class="card-body pot-groups">' + groups(cup.teams) + '</div></div>';
    }
    if (tab === 'sieger') {
      var wins = FR.cupWinners(key);
      return head + UI.cupHistory(key, wins);
    }
    // eine Runde, umschaltbar wie die Spieltage (Standard: die aktuelle)
    var editable = FR.editable(season), nR = cup.rounds.length;
    var ri = route[3] != null && route[3] !== '' ? Math.max(0, Math.min(nR - 1, +route[3])) : nR - 1;
    // Beim Eintragen bleibt die Runde stehen, auch wenn das Finale inzwischen ausgelost ist; erst wer die Seite neu öffnet
    // oder selbst weiterblättert, sieht die nächste
    var pin = UI.cupPin;
    if (route[3] == null || route[3] === '') {
      if (pin && pin.key === key && pin.year === season.year && pin.ri === nR - 2) ri = pin.ri;
      UI.cupPin = { key: key, year: season.year, ri: ri };
    }
    var rounds = '';
    if (!nR) {
      // Saisonstart: noch nichts gelost
      var many = FR.isLand(cup) ? FR.undrawnLand(season).length : 0, P0 = key === 'dfb' ? FR.dfbPots(season, cup) : null;
      var crests = function (title, ids) { return '<div class="card-body byes"><b>' + title + '</b> <span class="muted">' + ids.length + '</span><div class="bye-list">' + ids.map(function (id) { return '<a href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id) + '</a>'; }).join('') + '</div></div>'; };
      rounds = '<div class="card round"><div class="card-head"><h2>' + esc(cup.names[0]) + '</h2><span class="tag">noch nicht ausgelost</span><span class="grow"></span>' +
        (editable && many > 1 ? '<button class="btn small" data-act="drawLand">Alle ' + many + ' Landespokale auslosen</button>' : '') +
        (editable ? '<button class="btn small pri" data-act="drawNext" data-key="' + esc(key) + '">' + esc(cup.names[0]) + ' auslosen</button>' : '') + '</div>' +
        (P0 ? crests('Profitopf', P0.pro) + crests('Amateurtopf', P0.am) : crests('Teilnehmer', cup.teams)) + '</div>';
    }
    if (nR) {
      var r = cup.rounds[ri], last = ri === nR - 1, done = FR.cupRoundDone(r), btns = '';
      if (editable && last && !r.ties.some(function (t) { return t.hg != null; })) btns += '<button class="btn small" data-act="redraw" data-key="' + esc(key) + '">Neu auslosen</button>';
      if (editable && last && done && r.name !== 'Finale') btns += '<button class="btn small pri" data-act="drawNext" data-key="' + esc(key) + '">' + esc(cup.names[ri + 1]) + ' auslosen</button>';
      if (!last && done && r.name === 'Halbfinale' && cup.rounds[ri + 1].name === 'Finale') btns += '<a class="btn small pri" href="' + base + '/runden/' + (ri + 1) + '">Zum Finale ›</a>';
      if (editable && last && UI.simOn('round') && !done) btns += '<button class="btn small" data-act="simRound" data-key="' + esc(key) + '" title="Alle offenen Spiele dieser Runde simulieren (reiner Zufall)">Pokalrunde simulieren</button>';
      var opts = cup.names.map(function (nm, i) {
        var rd = cup.rounds[i], fin = rd && FR.cupRoundDone(rd);
        return '<option value="' + base + '/runden/' + i + '"' + (i === ri ? ' selected' : '') + (rd ? '' : ' disabled') + '>' + esc(nm) + (fin ? ' ✓' : rd ? '' : ' (noch nicht ausgelost)') + '</option>';
      }).join('');
      var nav = '<a class="btn small" href="' + base + '/runden/' + Math.max(0, ri - 1) + '" aria-label="Vorherige Runde">‹</a><select class="field" data-nav>' + opts + '</select>' +
        '<a class="btn small" href="' + base + '/runden/' + Math.min(nR - 1, ri + 1) + '" aria-label="Nächste Runde">›</a>';
      var cls = r.ties.length > 4 ? 'games cols2' : 'games';
      var byes = r.byes && r.byes.length ? '<div class="card-body byes"><b>Freilos</b> <span class="muted">' + r.byes.length + ' Vereine steigen in der ' + esc(cup.names[ri + 1] || 'nächsten Runde') + ' ein' + (key === 'dfl' && cup.v === 2 && ri === 0 ? ', die besten ' + FR.dflPlan(cup.teams.length).top + ' erst in der ' + esc(cup.names[2]) : '') + '</span><div class="bye-list">' + r.byes.map(function (id) { return '<a href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id) + UI.cupHolderTag(season, cup, id) + '</a>'; }).join('') + '</div></div>' : '';
      rounds = '<div class="card round"><div class="card-head">' + nav + '<span class="tag">' + r.ties.filter(function (t) { return FR.cupWinner(t); }).length + ' von ' + r.ties.length + ' entschieden</span><span class="grow"></span>' + btns + '</div><div class="' + cls + '">' + UI.cupRoundGames(season, cup, ri) + '</div>' + byes + '</div>';
    }
    var rule = key === 'dfl' ? '<p class="note">' + dflWho(season) + ', in Rangfolge genau nach der letzten Saison (siehe Qualifikation). ' + (cup.v >= 5 ? (function () {
        var top = FR.dflSeeded(cup.teams.length);
        return esc(cup.names[0]) + ': die letzten ' + (cup.teams.length - top) + ', die besten ' + top + ' haben Freilos; ab der ' + esc(cup.names[1]) + ' sind es ' + FR.DFL.second + '. Gelost wird komplett zufällig: Jeder kann jeden bekommen, wer zuerst gezogen wird, hat Heimrecht.';
      })() : cup.v >= 3 ? (function () {
        var top = FR.dflSeeded(cup.teams.length);
        return esc(cup.names[0]) + ': die letzten ' + (cup.teams.length - top) + ', frei gelost; die besten ' + top + ' haben Freilos. ' + esc(cup.names[1]) + ': die ' + (cup.teams.length - top) / 2 + ' Sieger werden zuerst gezogen und je einem der ' + top + ' Gesetzten zugelost, ab dort frei. Der Verein aus der niedrigeren Liga hat Heimrecht, bei gleicher Liga wer zuerst gezogen wird.';
      })() : cup.v === 2 ? (function () {
        var pl = FR.dflPlan(cup.teams.length);
        return 'Vorrunde: die letzten ' + pl.pre + '. 1. Runde: deren Sieger und die nächsten ' + pl.r1 + '. 2. Runde: deren Sieger und die besten ' + pl.top + ', ab dort ' + FR.DFL.second + ' Vereine. Gelost wird frei; der Verein aus der niedrigeren Liga wird zuerst gezogen und hat Heimrecht, bei gleicher Liga wer zuerst gezogen wird.';
      })() : 'In der 1. Runde spielen die ' + (cup.teams.length - FR.DFL.second) * 2 + ' nach der Platzierung schlechtesten, die besten ' + FR.dflSeeded(cup.teams.length) + ' haben Freilos, ab der 2. Runde sind es 64. Gelost wird frei; der Verein aus der niedrigeren Liga wird zuerst gezogen und hat Heimrecht, bei gleicher Liga wer zuerst gezogen wird.') +
      ' Ist das Halbfinale gespielt, steht das Finale fest. Finale neutral. ' + (cup.v >= 4 ? 'Termine wie im DFB-Pokal: 1. Runde am Wochenende, dann unter der Woche, Finale am Samstag.' : 'Alle Runden unter der Woche.') + '</p>' :
      key === 'dfb' ? '<p class="note">1. Runde: Profitopf (die besten 32 der Vorsaison) gegen Amateurtopf. Bis zum Halbfinale werden die Amateure (Amateurtopf) zuerst gelost, möglichst gegen einen Profi, und haben immer Heimrecht; Amateur gegen Amateur und Profi gegen Profi: Zufall. Ist das Halbfinale gespielt, steht das Finale fest. Finale neutral in Berlin (zählt weder als Heim- noch als Auswärtsspiel). Topspiele: die Paarungen mit dem meisten Ansehen; regional: kürzeste Anreise.</p>' :
      '<p class="note">Die niedrigere Liga hat immer Heimrecht (Amateure, dann Oberliga, Regionalliga und so weiter), auch im Finale; bei gleicher Liga entscheidet das Los. ' +
      (cup.v >= 2 ? 'Bis zum Achtelfinale am Wochenende, Viertel- und Halbfinale unter der Woche, das Finale am Finaltag der Amateure (alle Endspiele am selben Samstag, siehe FdA). ' : '1. Runde am Wochenende, danach unter der Woche, das Finale am Finaltag der Amateure. ') +
      'Ist das Halbfinale gespielt, steht das Finale fest. Der Sieger spielt in der nächsten Saison im DFB-Pokal.</p>';
    return head + rounds + rule;
  };
  // Wer im DFL-Pokal dabei ist, als Satzanfang
  function dflWho(season) {
    var i = FR.state.seasons.indexOf(season), prev = i > 0 ? FR.state.seasons[i - 1] : null;
    if (!season.leagues.BL4) return 'Alle Vereine der Bundesliga bis zu den beiden 4. Ligen der laufenden Saison';
    if (!prev) return 'In der ersten Saison: alle aus der Bundesliga bis zur 4. Bundesliga (80) und die vier Vereine jeder Regionalliga mit dem meisten Ansehen (16)';
    return 'Die besten 96 der Saison ' + esc(FR.seasonName(season.year - 1)) + ': ' + (prev && !prev.leagues.BL4 ? 'alle aus der Bundesliga bis zu den beiden 4. Ligen' : 'alle aus der Bundesliga bis zur 4. Bundesliga (80) und die ersten Vier jeder Regionalliga (16)');
  }
  // „3. Teilnahme“ (im Rechner); die erste hervorgehoben
  UI.partText = function (n) { return n === 1 ? '<b>1. Teilnahme</b>' : (n || 0) + '. Teilnahme'; };
  UI.partCell = function (n) { return '<td title="' + (n || 0) + '. Teilnahme im Rechner">' + (n === 1 ? '<b>1.</b>' : (n || 0) + '.') + '</td>'; };
  // DFL-Pokal: Rangfolge nach Platzierung (Liga der Saison, dann Platz der Vorsaison); die besten haben Freilos,
  // die übrigen spielen die 1. Runde
  UI.dflQuali = function (season, cup) {
    var idx = FR.state.seasons.indexOf(season), prev = idx > 0 ? FR.state.seasons[idx - 1] : null;
    var part = FR.cupPart(season, cup.key), start = FR.dflStart(cup), n = cup.teams.length, cuts = {}, cnt = {};
    cup.teams.forEach(function (id, i) { cnt[start[id]] = (cnt[start[id]] || 0) + 1; if (i + 1 < n && start[cup.teams[i + 1]] !== start[id]) cuts[i] = 1; });
    var lvlName = function (l) { return l === 1 ? 'Bundesliga' : l === 2 ? '2. Bundesliga' : l === 3 ? '3. Bundesliga' : l === 4 ? (prev && prev.leagues.BL4 ? '4. Bundesliga' : '4. Liga') : l === 5 ? 'Regionalliga' : l === 6 && prev && prev.leagues.OLN ? 'Oberliga' : l <= 8 ? 'Ligahöhe ' + l : '–'; };
    var prevName = prev ? prev.name : FR.seasonName(season.year - 1);
    var row = function (id, i) {
      var p = FR.dflPlace(season, prev, id), lid = FR.leagueOf(season, id), st = start[id];
      return '<tr' + (cuts[i] ? ' class="cut"' : '') + '><td class="pos">' + (i + 1) + '</td><td class="l team">' + UI.club(id) + '</td><td><span class="comp-tag">' + esc(lid ? FR.L[lid].short : '') + '</span></td>' +
        '<td>' + (p[1] < 99 ? p[1] + '.' : '–') + '</td><td class="l muted">' + (p[1] < 99 ? esc(lvlName(p[0])) : '') + '</td><td class="l">' + (st === 0 ? '<b>' + esc(cup.names[0]) + '</b>' : esc(cup.names[st])) + '</td>' + UI.partCell(part[id]) + '</tr>';
    };
    var half = Math.ceil(n / 2);
    var tbl = function (list, off) { return '<div class="card"><div class="card-body flush"><table class="t quali-t"><thead><tr><th>#</th><th class="l">Verein</th><th>Liga ' + esc(season.name) + '</th><th>Platz ' + esc(prevName) + '</th><th class="l">Liga ' + esc(prevName) + '</th><th class="l">Einstieg</th><th title="Die wievielte Teilnahme im Rechner">Teilnahme</th></tr></thead><tbody>' + list.map(function (id, i) { return row(id, i + off); }).join('') + '</tbody></table></div></div>'; };
    var parts = [0, 1, 2].filter(function (k) { return cnt[k]; }).map(function (k) { return cnt[k] + ' in der ' + cup.names[k]; });
    // Übersicht: je Liga der letzten Saison, ab welchem Platz man wo einsteigt
    var byLv = {}, lvs = [], rank = {};
    cup.teams.forEach(function (id, i) {
      var p = FR.dflPlace(season, prev, id), k = p[0];
      rank[id] = i + 1;
      if (!byLv[k]) { byLv[k] = {}; lvs.push(k); }
      var g = byLv[k][start[id]] || (byLv[k][start[id]] = { lo: 99, hi: 0, r0: 999, r1: 0, n: 0 });
      g.n++; if (p[1] < 99) { g.lo = Math.min(g.lo, p[1]); g.hi = Math.max(g.hi, p[1]); }
      g.r0 = Math.min(g.r0, i + 1); g.r1 = Math.max(g.r1, i + 1);
    });
    var top = cnt[1] || 0;
    var sumRows = lvs.map(function (k) {
      var st = Object.keys(byLv[k]).map(Number).sort(function (a, b) { return b - a; });
      var cells = st.map(function (x) {
        var g = byLv[k][x];
        return '<span class="dfl-entry' + (x >= 1 && cup.v !== 2 || x === 2 ? ' seeded' : '') + '">' + (g.lo < 99 ? (g.lo === g.hi ? 'Platz ' + g.lo : 'Platz ' + g.lo + '–' + g.hi) : g.n + ' Vereine') + ' → <b>' + esc(cup.names[x]) + '</b></span>';
      }).join('');
      return '<tr><td class="l"><b>' + esc(k >= 5 ? (season.leagues.BL4 ? 'Regionalligen' : 'Aufsteiger in die 4. Liga') : lvlName(k)) + '</b> <span class="muted">' + esc(prevName) + '</span></td><td class="l">' + cells + '</td></tr>';
    }).join('');
    var summary = '<div class="card"><div class="card-head"><h2>Wer steigt wo ein?</h2><span class="note">' + (top ? 'Gesetzt mit Freilos: Rang 1–' + top + ' der Rangfolge' + (cnt[0] ? ', ab Rang ' + (top + 1) + ' in der ' + esc(cup.names[0]) : '') : '') + '</span></div>' +
      '<div class="card-body flush"><table class="t dfl-sum nosort"><tbody>' + sumRows + '</tbody></table></div></div>';
    return '<p class="note">' + (season.leagues.BL4 ? dflWho(season) + '.' + (prev ? ' Es zählt nur die letzte Saison, wer abgestiegen ist, bleibt also dabei. ' : ' ')
      : 'Dabei sind alle Vereine, die in der Saison ' + esc(season.name) + ' in der Bundesliga bis zu den beiden 4. Ligen spielen (wer in die 4. Liga aufgestiegen ist, ist also gleich dabei). ') +
      'Die Rangfolge geht genau nach der letzten Saison' + (prev ? '' : ' (in der ersten Saison die echte Saison ' + esc(prevName) + ')') + ': erst die Ligahöhe, dann der Platz. Wer abgestiegen ist, steht also noch vor den Aufsteigern aus der Liga darunter. Bei Gleichstand zählt das Ansehen. ' +
      'Die Letzten steigen zuerst ein: ' + parts.join(', ') + '.' + (cup.v >= 3 && cup.v < 5 ? ' In der ' + esc(cup.names[1]) + ' wird jeder Sieger der ' + esc(cup.names[0]) + ' einem der Gesetzten (Freilos) zugelost.' : '') + '</p>' +
      '<div class="grid cols-2">' + tbl(cup.teams.slice(0, half), 0) + tbl(cup.teams.slice(half), half) + '</div><div style="margin-top:16px">' + summary + '</div>';
  };
  // Landespokal-Qualifikation: wer über die Liga, das Ansehen oder die Auslosung dabei ist, in Rangfolge.
  // Rang = Platz in der Reihenfolge (Liga vorn, dann Amateure nach Ansehen); die Besten haben ggf. Freilos in der ersten Runde.
  UI.landQuali = function (season, cup) {
    var rep = FR.ansehenAt(season.year), part = FR.cupPart(season, cup.key), lucky = {}, rank = {};
    (cup.lucky || []).forEach(function (id) { lucky[id] = 1; });
    cup.teams.forEach(function (id, i) { rank[id] = i + 1; });
    var r0 = cup.rounds[0], vor = FR.landShort(cup), bye = {};
    // Freilose stehen schon vor der Auslosung fest: die Letzten der Rangfolge spielen die erste Runde
    if (vor) (r0 ? r0.byes || [] : cup.teams.slice(0, cup.teams.length - 2 * vor)).forEach(function (id) { bye[id] = 1; });
    var start = function (id) { return !vor ? '' : bye[id] ? '<span class="muted">Freilos</span>' : '<b>' + esc(cup.names[0]) + '</b>'; };
    var ways = [
      ['Über die Liga', 'Alle Vereine ab der 3. Bundesliga abwärts, nach Liga, bei gleicher Liga nach Ansehen.', cup.teams.filter(function (id) { return FR.leagueOf(season, id); })],
      ['Über das Ansehen', 'Amateure, nach Ansehen.', cup.teams.filter(function (id) { return !FR.leagueOf(season, id) && !lucky[id]; })],
      ['Ausgelost', 'Amateure, zufällig gelost, damit nicht immer dieselben dabei sind.', cup.teams.filter(function (id) { return lucky[id]; })]
    ];
    var card = function (w) {
      if (!w[2].length) return '';
      return '<div class="card"><div class="card-head"><h2>' + w[0] + '</h2><span class="tag">' + w[2].length + '</span></div><div class="card-body flush"><p class="note" style="padding:8px 14px 0;margin:0 0 6px">' + w[1] + '</p><table class="t quali-t"><thead><tr><th>Rang</th><th class="l">Verein</th><th class="l">Liga</th><th>Ansehen</th>' + (vor ? '<th class="l">Start</th>' : '') + '<th title="Die wievielte Teilnahme im Rechner">Teiln.</th></tr></thead><tbody>' +
        w[2].map(function (id) {
          var lid = FR.leagueOf(season, id);
          return '<tr><td class="pos">' + rank[id] + '.</td><td class="l team">' + UI.club(id) + '</td><td class="l"><span class="comp-tag">' + esc(lid ? FR.L[lid].short : FR.amName(id)) + '</span></td><td class="muted">' + FR.fmt(rep[id] || 0) + '</td>' + (vor ? '<td class="l">' + start(id) + '</td>' : '') + UI.partCell(part[id]) + '</tr>';
        }).join('') + '</tbody></table></div></div>';
    };
    var n = cup.teams.length;
    var big = (cup.lucky || []).length > 0 || cup.feld >= 2;
    var note = cup.v >= 2 ? (big ? cup.teams.length + ' Vereine aus ' + esc(cup.key) + ': zuerst alle aus einer Liga, dann Amateure nach Ansehen; ' + (cup.lucky || []).length + ' Amateure sind ausgelost.'
      : 'Alle Vereine aus ' + esc(cup.key) + ' ab der 3. Bundesliga abwärts sind dabei: zuerst die aus einer Liga, dann die Amateure nach Ansehen.') : 'Teilnehmer nach Liga und Ansehen.';
    if (vor) note += ' ' + n + ' Teilnehmer: In der ' + esc(cup.names[0]) + ' spielen die letzten ' + 2 * vor + ' der Rangfolge (' + vor + (vor === 1 ? ' Spiel' : ' Spiele') + '), die besten ' + (n - 2 * vor) + ' haben ein Freilos und steigen in der ' + esc(cup.names[1] || 'nächsten Runde') + ' ein. Danach sind es ' + (n - vor) + '.';
    return '<p class="note">' + note + ' „Teiln.“: die wievielte Teilnahme im Rechner.</p><div class="grid quali">' + ways.map(card).join('') + '</div>';
  };
  // Finaltag der Amateure: alle Landespokal-Endspiele, nach Anstoßzeit; über jedem Spiel der Landespokal
  UI.finaltag = function (season) {
    var all = FR.finaltagList(season), items = [], wait = [];
    all.forEach(function (x, n) {
      if (!x.t) { wait.push(x); return; }
      items.push({ n: n, wd: x.t.d, time: x.t.t, kind: x.t.k || '', html: '<div class="ft-item"><a class="ft-cup" href="#/pokal/' + encodeURIComponent(x.cup.key) + '">' + esc(x.cup.name) + '</a>' + UI.cupGame(season, x.cup, x.ri, 0, x.t) + '</div>' });
    });
    var F = FR.FINALTAG;
    var info = '<p class="note">Alle ' + all.length + ' Landespokal-Endspiele am selben Samstag, am Tag des DFB-Pokalfinales: ' + F.reg[2] + '× ' + F.reg[1] + ' regional (kürzeste Anreise), ' + F.top1[2] + '× ' + F.top1[1] + ' Topspiel, ' + F.konf[2] + '× ' + F.konf[1] + ' Konferenz, ' + F.top2[2] + '× ' + F.top2[1] + ' Topspiel. Topspiele sind die attraktivsten Endspiele, abwechselnd ausgeglichen und nach Ansehen; die beiden ersten spielen um ' + F.top2[1] + '. ' +
      (wait.length ? 'Die Termine stehen, sobald alle Endspiele feststehen. ' : '') + 'Die Ergebnisse lassen sich hier oder im jeweiligen Landespokal eintragen.</p>';
    var list = items.length ? '<div class="card round"><div class="card-head"><h2>Endspiele</h2><span class="tag">' + items.length + ' von ' + all.length + ' stehen fest</span></div><div class="games cols2">' + UI.slotList(items) + '</div></div>' : '';
    var open = wait.length ? '<div class="card"><div class="card-head"><h3>Noch offen</h3><span class="tag">' + wait.length + '</span></div><div class="card-body ft-wait">' + wait.map(function (x) {
      var r = x.cup.rounds[x.cup.rounds.length - 1];
      return '<a href="#/pokal/' + encodeURIComponent(x.cup.key) + '"><b>' + esc(x.cup.name) + '</b><span class="muted">' + (r ? esc(r.name) + ' · ' + r.ties.filter(function (t) { return FR.cupWinner(t); }).length + ' von ' + r.ties.length + ' entschieden' : 'noch nicht ausgelost') + '</span></a>';
    }).join('') + '</div></div>' : '';
    return info + list + open;
  };
  if (globalThis.addEventListener) globalThis.addEventListener('hashchange', function () { UI.cupPin = null; });
  UI.actions.drawNext = function (b) {
    var key = b.getAttribute('data-key');
    UI.cupPin = null;
    FR.drawNext(FR.current(FR.state), key); FR.invalidate(); FR.save();
    if (/^#\/pokal\//.test(location.hash)) location.hash = '#/pokal/' + encodeURIComponent(key) + '/runden'; // neue Runde zeigen
    UI.render(); UI.toast('Ausgelost');
  };
  // 1. Runde aller Landespokale, die noch nicht gelost sind
  UI.actions.drawLand = function () {
    var s = FR.current(FR.state), list = FR.undrawnLand(s);
    UI.cupPin = null;
    list.forEach(function (c) { FR.drawNext(s, c.key); });
    FR.invalidate(); FR.save(); UI.render(); UI.toast(list.length + ' Landespokale ausgelost');
  };
  UI.actions.redraw = function (b) { FR.redraw(FR.current(FR.state), b.getAttribute('data-key')); FR.invalidate(); FR.save(); UI.render(); UI.toast('Neu ausgelost'); };
  UI.actions.simRound = function (b) {
    var s = FR.current(FR.state), cup = FR.cupByKey(s, b.getAttribute('data-key'));
    cup.rounds[cup.rounds.length - 1].ties.forEach(function (t) { simTie(t); });
    afterSim(s);
  };

  function simTie(t) {
    if (FR.cupWinner(t)) return;
    FR.simCupTie(t, Math.random);
  }
  function afterSim(s) { FR.syncRelegation(s); s.status = FR.progress(s).done ? 'done' : 'running'; FR.invalidate(); FR.save(); UI.render(); }
})(globalThis.FR = globalThis.FR || {});
