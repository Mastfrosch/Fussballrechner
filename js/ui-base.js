/* Fußballrechner – Oberfläche: Grundgerüst, Navigation, Bausteine. */
(function (FR) {
  'use strict';
  var UI = FR.UI = { pages: {}, viewIdx: null, opts: {} };
  var esc = FR.esc;

  UI.viewSeason = function () {
    var s = FR.state.seasons;
    if (UI.viewIdx == null || UI.viewIdx >= s.length) return s[s.length - 1];
    return s[UI.viewIdx];
  };

  // ---------- Bausteine ----------
  // Eigener kleiner Hintergrund eines Wappens (Hauptmenü → Wappen), ohne Wahl keiner
  UI.crestBg = function (id) {
    var w = FR.state && FR.state.settings.wappen, m = w && w.hell, c = m && m[id];
    return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '';
  };
  UI.crest = function (id, cls) {
    var t = FR.team(id), bg = UI.crestBg(id);
    return t.crest ? '<img class="crest ' + (bg ? 'g-bg ' : '') + (cls || '') + '"' + (bg ? ' style="background-color:' + bg + '"' : '') + ' src="' + esc(t.crest) + '" alt="" loading="lazy">' : '<span class="crest ' + (cls || '') + '"></span>';
  };
  UI.club = function (id, o) {
    o = o || {};
    var name = o.short ? FR.shortName(id) : FR.nameOf(id);
    return '<a class="club" href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id, o.cls) + '<span class="club-name">' + esc(name) + '</span></a>';
  };
  // Verein mit kleinen Zeilen unter dem Namen (z. B. Bundesland und Liga)
  UI.clubLines = function (id, lines) {
    return '<a class="club club-2l" href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.nameOf(id)) +
      lines.map(function (l) { return '<small>' + l + '</small>'; }).join('') + '</span></a>';
  };
  // Verein mit Bundesland klein unter dem Namen (Spielzeilen)
  UI.clubSub = function (id) {
    return '<a class="club club-2l" href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id) + '<span class="club-name">' + esc(FR.nameOf(id)) + '<small>' + esc(FR.team(id).bl || '') + '</small></span></a>';
  };
  // Verein aus der realen Historie: Wappen des Vereins im Rechner mit dem damaligen Namen, sonst nur der Name
  UI.realClub = function (name, id, cls) {
    if (!id || !FR.TEAMS[id]) return '<span class="club noid"><span class="club-name">' + esc(name) + '</span></span>';
    var now = FR.nameOf(id);
    return '<a class="club" href="#/verein/' + id + '" title="' + esc(name === now ? now : name + ' – heute ' + now) + '">' + UI.crest(id, cls) + '<span class="club-name">' + esc(name) + '</span></a>';
  };
  // ---------- Wettbewerbe anklicken: Ansicht des Wettbewerbs in der jeweiligen Saison ----------
  UI.seasonOf = function (y) { return FR.state.seasons.filter(function (s) { return s.year === y || s.name === y; })[0] || null; };
  // Liga: ohne Spieltag die Tabelle nach dem letzten Spieltag (abgeschlossen) bzw. der aktuelle Stand
  UI.leagueHash = function (lid, y, md) {
    var s = UI.seasonOf(y);
    if (s && !s.leagues[lid]) md = 0;
    return '#/liga/' + lid + '/tabelle' + (md || (s && s.status === 'closed' && s.leagues[lid]) ? '/' + (md || s.leagues[lid].days.length) : '');
  };
  // Die Liga, die in einer Saison gemeint ist: gibt es sie dort nicht (4. Ligen vor, 4. Bundesliga nach der Übergangssaison), die gleich
  // hohe; für eine Oberliga vor ihrer Zeit die Regionalliga ihrer Region, zwischen den früheren vier und den acht von heute die der Region
  UI.leagueIn = function (season, lid) {
    if (!FR.L[lid] || season.leagues[lid]) return lid;
    if (FR.L[lid].rg && FR.olsOf(season).length) return FR.olsOf(season) === FR.OLS ? FR.olsUnder(FR.L[lid].rg)[0] : FR.olOf(FR.L[lid].rg);
    return FR.L[lid].rg || FR.leaguesOf(season).filter(function (l) { return l.level === FR.L[lid].level; })[0].id;
  };
  // Die beiden 4. Ligen sind die Vorgeschichte der 4. Bundesliga: wer dort in den Jahren zurückgeht, sieht beide zusammen. Rekorde,
  // Statistik, Titel und Ewige Tabelle führt jede Liga für sich
  UI.PAIR = ['L4NO', 'L4SW'];
  UI.leaguePair = function (season, lid) { return lid === 'BL4' && !season.leagues.BL4 && FR.current(FR.state).leagues.BL4 ? UI.PAIR : null; };
  // Letzte Saison, in der es eine Liga gab (Jahr)
  UI.leagueLast = function (lid) { var l = FR.state.seasons.filter(function (s) { return s.leagues[lid]; }); return l.length ? l[l.length - 1].year : null; };
  // Pokal: rd = Name der Runde, „Sieger“ (Finale) oder leer
  UI.cupHash = function (key, y, rd) {
    var s = UI.seasonOf(y), c = s && FR.cupByKey(s, key), i = -1;
    if (c && rd) c.rounds.forEach(function (r, k) { if (r.name === rd) i = k; });
    if (c && rd === 'Sieger') i = c.rounds.length - 1;
    return '#/pokal/' + encodeURIComponent(key) + '/runden' + (i >= 0 ? '/' + i : '');
  };
  // Spiel aus FR.allMatches
  UI.matchHash = function (m) {
    return m.c === 'L' ? UI.leagueHash(m.lid, m.y, m.md) : m.c === 'ENT' ? UI.leagueHash(m.lid, m.y) : m.c === 'REL' ? '#/liga/' + FR.RELEGATION[m.lid][0] + '/relegation' : UI.cupHash(m.ck, m.y, m.rd);
  };
  // html ist fertiges HTML; ohne Saison im Rechner bleibt es Text
  UI.cl = function (html, hash, y) {
    var s = hash && UI.seasonOf(y);
    return s ? '<a class="cl" href="' + hash + '" data-year="' + s.year + '">' + html + '</a>' : html;
  };
  // Liga eines Vereins in einer Saison als Link, Amateure als Text
  UI.clLeague = function (lid, y, html, plain) { return lid ? UI.cl(html || esc(FR.L[lid].name), UI.leagueHash(lid, y), y) : plain || ''; };
  UI.goYear = function (y, hash) {
    var l = FR.state.seasons, i = l.indexOf(UI.seasonOf(y));
    if (i < 0) return;
    UI.viewIdx = i === l.length - 1 ? null : i;
    UI.go(hash);
  };
  // Liga ohne bestimmte Saison: gibt es sie in der angesehenen nicht, in ihrer letzten
  UI.leagueLink = function (lid, label) {
    var name = esc(label || FR.L[lid].name);
    return UI.viewSeason().leagues[lid] ? '<a href="#/liga/' + lid + '">' + name + '</a>' : UI.clLeague(lid, UI.leagueLast(lid), name, name);
  };
  // pop: Grundlage fürs Überfahren (Spiel hinter jedem Zeichen), siehe UI.POP.form
  UI.form = function (f, pop) {
    var pts = (f || []).reduce(function (s, x) { return s + (x === 'S' ? 3 : x === 'U' ? 1 : 0); }, 0);
    return '<span class="form" data-sort="' + ((f || []).length ? pts : '') + '">' + (f || []).map(function (x, k) { return '<i class="' + x + '"' + (pop ? ' data-pop="' + pop + '|' + k + '"' : '') + '>' + x + '</i>'; }).join('') + '</span>';
  };
  // Zonen einer Tabelle: feste Zonen oben, darunter aus dem (vorläufigen) Wechselplan
  var planMemo = {};
  UI.planFor = function (season) {
    var k = season.year + ':' + FR.version;
    if (!planMemo[k]) planMemo = {}, planMemo[k] = FR.transitionPlan(season);
    return planMemo[k];
  };
  // Relegation, um die der Zweite einer Liga in dieser Saison spielt (Ziel-Liga), sonst null
  UI.relTargetOf = function (season, lid) { var R = FR.relOf(season); return Object.keys(R).filter(function (t) { return R[t].indexOf(lid) >= 0; })[0] || null; };
  // Ist die Relegation einer Liga offen?
  UI.relOpen = function (season, lid) { var t = UI.relTargetOf(season, lid); return !!t && !FR.tieWinner((season.relegation || {})[t]); };
  // Steht schon fest, wie viele Vereine von oben in die Regionalligen kommen? (davon hängt auch die Oberliga darunter ab)
  UI.fromAboveDone = function (season) { return FR.leaguesOf(season).every(function (l) { return l.level !== 4 || FR.leagueDone(season, l.id); }); };
  UI.zonesFor = function (season, lid, rows) {
    var out = {};
    var z = FR.zonesOf(season, lid), L = FR.L[lid];
    if (lid === 'BL') {
      // Europapokal je nach Pokalsieger (steht er fest und schon unter den ersten 6, rückt die Liga nach)
      var places = {}, cup = season.cups && season.cups.dfb ? FR.cupChampion(season.cups.dfb) : null;
      rows.forEach(function (r) { places[r.id] = r.pl; });
      var eu = FR.euroSpots(places, cup);
      // Platz 1 golden (Meister), dann Champions League, Europa League, Conference League
      rows.forEach(function (r) { if (r.pl >= 18) out[r.id] = 'down'; else if (r.pl === 1) out[r.id] = 'champ'; else if (eu[r.id]) out[r.id] = eu[r.id]; });
      return out;
    }
    if (z) {
      rows.forEach(function (r) { for (var i = 0; i < z.length; i++) if (r.pl >= z[i][0] && r.pl <= z[i][1]) out[r.id] = z[i][2]; });
      return out;
    }
    var plan = UI.planFor(season);
    plan.moves.forEach(function (m) { if (m.from === lid) out[m.id] = m.type === 'up' ? 'up' : 'down'; });
    // Übergangssaison: Startplätze in der 4. Bundesliga
    plan.start.forEach(function (m) { if (m.from === lid) out[m.id] = 'start'; });
    if (L.level >= 5) {
      // Platz 2 gelb, solange die Relegation offen ist (früher der Regionalligen, heute der Oberligen); danach grün (Aufsteiger, aus dem Plan) oder ein normaler Platz
      if (UI.relOpen(season, lid)) rows.forEach(function (r) { if (r.pl === 2 && !out[r.id]) out[r.id] = 'rel'; });
      // jetzt: die ersten Vier der Regionalliga spielen im DFL-Pokal. Auf- und Abstiegsplätze stehen immer nach dem jetzigen Stand
      // der Ligen darüber da (aus dem Plan) und ändern sich mit ihm
      if (season.leagues.BL4 && L.level === 5) rows.forEach(function (r) { if (r.pl > 1 && r.pl <= 4) out[r.id] = 'dfl'; });
    }
    return out;
  };
  // Kennzeichen aus der Saison davor: (M) Meister (spielt CL), (CL) (EL) (ECL) Europapokal, (P) Pokalsieger, (Auf) (Ab)
  var TAG_ORDER = ['M', 'CL', 'EL', 'ECL', 'P', 'Auf', 'Ab'];
  var TAG_NAME = { M: 'Meister', P: 'Pokalsieger', CL: 'Champions League', EL: 'Europa League', ECL: 'Conference League', Auf: 'Aufsteiger', Ab: 'Absteiger' };
  UI.tagsHtml = function (list, only) {
    if (!list || !list.length) return '';
    var l = TAG_ORDER.filter(function (t) { return list.indexOf(t) >= 0 && (!only || only.indexOf(t) >= 0); });
    return l.length ? '<span class="stags">' + l.map(function (t) { return '<i class="tg tg-' + t.toLowerCase() + '" title="' + TAG_NAME[t] + ' der Saison davor">(' + t + ')</i>'; }).join('') + '</span>' : '';
  };
  UI.tagLegend = function (season, ids) {
    var tags = FR.seasonTags(season), used = {};
    ids.forEach(function (id) { (tags[id] || []).forEach(function (t) { used[t] = 1; }); });
    var l = TAG_ORDER.filter(function (t) { return used[t]; });
    return l.length ? '<span class="nt">' + l.map(function (t) { return '<i class="tg tg-' + t.toLowerCase() + '">(' + t + ')</i> ' + TAG_NAME[t]; }).join(' · ') + ' <span class="muted">(Saison davor)</span></span>' : '';
  };
  UI.legendFor = function (lid, news, season) {
    var l = FR.L[lid], neu = !!season.leagues.BL4, umbau = !!season.umbau;
    var items = [];
    if (lid === 'BL') items = [['var(--z-champ)', 'Meister'], ['var(--z-cl)', 'Champions League'], ['var(--z-el)', 'Europa League'], ['var(--z-ecl)', 'Conference League'], ['var(--red)', 'Abstieg']];
    else if (l.level <= 3) items = [['var(--green)', 'Aufstieg'], ['var(--red)', 'Abstieg']];
    else if (neu && l.level === 4) items = [['var(--green)', 'Aufstieg in die 3. Bundesliga'], ['var(--red)', 'Abstieg in die Regionalliga']];
    else if (umbau && l.level === 4) items = [['var(--green)', 'Aufstieg in die 3. Bundesliga'], ['var(--z-cl)', 'Startplatz in der neuen 4. Bundesliga'], ['var(--red)', 'Abstieg in die Regionalliga']];
    else if (l.level === 4) items = [['var(--green)', 'Aufstieg'], ['var(--red)', 'Abstieg (Anzahl hängt von der 3. Bundesliga ab)']];
    else if (neu || umbau) {
      var ol = l.level === 6, to = ol || !UI.planFor(season).toOl ? 'Abstieg in die Amateurligen' : umbau ? 'Abstieg in die neue Oberliga' : 'Abstieg in die Oberliga';
      var none = umbau && UI.fromAboveDone(season) && !UI.planFor(season).rgDown[lid]; // Übergangssaison: hier steigt keiner ab
      items = [['var(--green)', ol ? 'Aufstieg in die Regionalliga' : 'Aufstieg in die 4. Bundesliga']].concat(neu && !ol ? [['var(--z-cl)', 'DFL-Pokal (Platz 1–4)']] : [],
        ol && UI.relOpen(season, lid) ? [['var(--amber)', 'Relegation der Zweiten zur Regionalliga']] : [],
        none ? [] : [['var(--red)', to + ' (Anzahl ' + (ol ? 'jeweils ' : '') + 'nach Stand der ' + (umbau ? '4. Ligen' : ol && FR.olsOf(season) === FR.OLS ? 'Regionalliga' : '4. Bundesliga') + ')']]);
    } else items = [['var(--green)', 'Aufstieg']].concat(UI.relOpen(season, lid) ? [['var(--amber)', 'Relegation zur 4. Liga']] : [], [['var(--red)', 'Abstieg in die Amateurligen (Anzahl je nach Saison)']]);
    return '<div class="legend">' + items.map(function (i) { return '<span style="--c:' + i[0] + '">' + esc(i[1]) + '</span>'; }).join('') +
      (news || '') + '</div>';
  };

  // Tore und Gegentore (T/GT): links und rechts vom Doppelpunkt gleich breit, damit die Doppelpunkte untereinander stehen
  UI.tgt = function (t, g) { return '<span class="gg"><i>' + t + '</i>:<i>' + g + '</i></span>'; };
  // Siege-Unentschieden-Niederlagen, ebenso ausgerichtet
  UI.sun = function (s, u, n) { return '<span class="gg sun"><i>' + s + '</i>-<i>' + u + '</i>-<i>' + n + '</i></span>'; };

  // Spalten der Ligatabelle: Reihenfolge und Sichtbarkeit stellt der Nutzer im Hauptmenü ein (settings.tabelle = {o: Reihenfolge, x: ausgeblendet})
  UI.TAB_COLS = [['pos', '#', 'Platz'], ['team', 'Verein', 'Verein'], ['sp', 'Sp', 'Spiele'], ['s', 'S', 'Siege'], ['u', 'U', 'Unentschieden'], ['n', 'N', 'Niederlagen'], ['tgt', 'T/GT', 'Tore und Gegentore'],
    ['df', 'Diff', 'Tordifferenz'], ['pk', 'Pkt', 'Punkte'], ['form', 'Form', 'Form (letzte fünf Spiele)'], ['rep', 'Ansehen', 'Ansehen']];
  UI.tabCols = function () {
    var t = FR.state.settings.tabelle || {}, all = UI.TAB_COLS.map(function (c) { return c[0]; });
    var o = (t.o || []).filter(function (k, i, l) { return all.indexOf(k) >= 0 && l.indexOf(k) === i; });
    return o.concat(all.filter(function (k) { return o.indexOf(k) < 0; }));
  };
  UI.tabHidden = function (k) { return k !== 'pos' && k !== 'team' && ((FR.state.settings.tabelle || {}).x || []).indexOf(k) >= 0; };
  UI.table = function (season, lid, rows, o) {
    o = o || {};
    var rep = FR.ansehenAt(season.year);
    var q = o.q || {};
    var qk = season.year + '|' + lid + '|' + (q.from || 1) + '|' + (q.to || 999) + '|' + (q.side || 'all') + '|';
    var cols = UI.tabCols().filter(function (k) { return !UI.tabHidden(k) && (k !== 'form' || o.form) && (k !== 'rep' || o.rep); });
    var HEAD = { pos: '<th>#</th>', team: '<th class="l">Verein</th>', sp: '<th class="n">Sp</th>', s: '<th class="n">S</th>', u: '<th class="n">U</th>', n: '<th class="n">N</th>',
      tgt: '<th class="tgt" title="Tore und Gegentore">T/GT</th>', df: '<th class="df">Diff</th>', pk: '<th class="pk">Pkt</th>', form: '<th class="l formc">Form</th>', rep: '<th>Ansehen</th>' };
    var head = '<tr>' + cols.map(function (k) { return HEAD[k]; }).join('') + '</tr>';
    var zones = o.noZones || o.side ? {} : UI.zonesFor(season, lid, FR.table(season, lid));
    var tags = o.noTags ? {} : FR.seasonTags(season);
    var body = rows.map(function (r) {
      var z = zones[r.id] || '';
      var res = function (x) { var v = r[x.toLowerCase()]; return '<td class="n' + (v ? ' pp" data-pop="res|' + qk + r.id + '|' + x : '') + '">' + v + '</td>'; };
      var CELL = {
        pos: function () { return '<td class="pos">' + r.pl + '</td>'; },
        team: function () { return '<td class="l team">' + UI.club(r.id) + UI.tagsHtml(tags[r.id]) + '</td>'; },
        sp: function () { return '<td class="n">' + r.sp + '</td>'; },
        s: function () { return res('S'); }, u: function () { return res('U'); }, n: function () { return res('N'); },
        tgt: function () { return '<td class="tgt' + (r.sp ? ' pp" data-pop="goals|' + qk + r.id : '') + '">' + UI.tgt(r.tg, r.gt) + '</td>'; },
        df: function () { return '<td class="df">' + FR.signed(r.tg - r.gt) + '</td>'; },
        pk: function () { return '<td class="pts">' + r.pkt + '</td>'; },
        form: function () { return '<td class="l formc">' + UI.form(r.form, 'form|' + qk + r.id) + '</td>'; },
        rep: function () { return '<td class="muted">' + FR.fmt(rep[r.id]) + '</td>'; }
      };
      return '<tr data-id="' + r.id + '" class="' + (z ? 'z-' + z : '') + (o.mark && o.mark.indexOf(r.id) >= 0 ? ' mark' : '') + '">' + cols.map(function (k) { return CELL[k](); }).join('') + '</tr>';
    }).join('');
    return '<table class="t lt"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  };

  // Ergebnis mit Plus/Minus. key bestimmt das Spiel, pre den Teil (''=regulär, 'e'=n.V., 'p'=i.E.).
  // info: {hin: Hinspielergebnis, km: Entfernung} – klein über und unter dem Ergebnis
  UI.scoreBox = function (key, h, a, editable, pre, info) {
    var val = h == null || a == null ? '–:–' : h + ':' + a;
    var cls = 'sv' + (h == null || a == null ? ' open' : '') + (pre ? ' small' : '');
    var core = '<span class="' + cls + '">' + val + '</span>';
    if (info) core = '<span class="core"><small class="hin"' + (info.top ? '' : ' title="Hinspiel"') + '>' + (info.top || (info.hin ? esc(info.hin) : '')) + '</small>' + core +
      '<small class="km"' + (info.bottom ? '' : ' title="Entfernung (Luftlinie)"') + '>' + (info.bottom ? esc(info.bottom) : info.km != null ? FR.fmt(info.km) + ' km' : '') + '</small></span>';
    if (!editable) return '<span class="sbox ro">' + core + '</span>';
    var btn = function (side, dir) {
      return '<button type="button" data-act="goal" data-k="' + esc(key) + '" data-p="' + (pre || '') + '" data-s="' + side + '" data-d="' + dir + '" aria-label="' +
        (side === 'h' ? 'Heim' : 'Gast') + 'tor ' + (dir > 0 ? 'mehr' : 'weniger') + '">' + (dir > 0 ? '+' : '−') + '</button>';
    };
    return '<span class="sbox"><span class="st">' + btn('h', 1) + btn('h', -1) + '</span>' + core + '<span class="st">' + btn('a', 1) + btn('a', -1) + '</span></span>';
  };
  UI.gameRow = function (o) {
    // o: {h, a, hg, ag, key, editable, extra, winner, tag, hin, flag (HTML über dem Ergebnis), bottom (Text darunter statt km)}
    var hw = o.winner && o.winner === o.h, aw = o.winner && o.winner === o.a, mk = o.marks || {};
    var clubOf = function (id) { return o.lines && o.lines[id] ? UI.clubLines(id, o.lines[id]) : o.noState ? UI.club(id) : UI.clubSub(id); };
    // ed: hier trägt man ein, das Wappen neben Plus und Minus führt deshalb nicht zum Verein (nur der Name)
    return '<div class="game' + (o.hg != null ? ' done' : '') + (o.editable ? ' ed' : '') + '" data-h="' + o.h + '" data-a="' + o.a + '">' +
      '<span class="home' + (hw ? ' winner' : aw ? ' loser' : '') + '">' + (mk[o.h] || '') + clubOf(o.h) + '</span>' +
      '<span class="res">' + UI.scoreBox(o.key, o.hg, o.ag, o.editable, '', { hin: o.hin, km: o.neutral ? null : FR.km(o.h, o.a), top: o.flag, bottom: o.bottom }) + '</span>' +
      '<span class="away' + (aw ? ' winner' : hw ? ' loser' : '') + '">' + clubOf(o.a) + (mk[o.a] || '') + (o.tag ? ' <span class="tag">' + esc(o.tag) + '</span>' : '') + '</span>' +
      (o.extra || '') + '</div>';
  };
  // Spiele nach Anstoßzeit gruppieren; die Zeit steht mittig als Kopf über dem ersten Spiel, die Farbe zeigt die Art
  // (golden Topspiel, blau regional, orange alle gleichzeitig). items: [{wd, time, kind, html}]
  var KIND = { top: 'Topspiel', reg: 'Regional', konf: 'Konferenz', gleich: 'alle gleichzeitig', offen: 'noch nicht angesetzt' };
  // zur selben Zeit: erst regional, dann Konferenz, zuletzt das Topspiel
  UI.KIND_ORDER = { reg: 0, konf: 1, gleich: 1, top: 2 };
  UI.slotList = function (items) {
    var out = '', last = null, KO = UI.KIND_ORDER;
    items.slice().sort(function (a, b) { return FR.byKickoff(a, b) || (KO[a.kind] || 0) - (KO[b.kind] || 0) || a.n - b.n; }).forEach(function (it) {
      var key = it.wd + '|' + it.time + '|' + (it.kind || '');
      if (key !== last) {
        out += it.kind === 'offen' ? '<div class="slot-head k-offen"><b>Termin noch offen</b></div>' :
          '<div class="slot-head' + (it.kind ? ' k-' + it.kind : '') + '" title="' + (KIND[it.kind] || '') + '"><b>' + esc(FR.WD_LONG[it.wd] || it.wd || '') + '</b> ' + esc(it.time || '') + ' Uhr' + (it.neutral ? ' · <b>Neutral</b>' : '') + '</div>';
        last = key;
      }
      out += it.html;
    });
    return out;
  };

  // Spielpaarung in Tabellen: Name Wappen 2:1 Wappen Name, das Ergebnis immer in der Mitte
  // o.lines: { Verein: [Zeilen unter dem Namen] }, o.extra: klein unter dem Ergebnis (n.V., 4:3 i.E.)
  UI.pairing = function (h, a, score, o) {
    o = o || {};
    var side = function (id) { return o.lines && o.lines[id] ? UI.clubLines(id, o.lines[id]) : UI.club(id, o); };
    // o.me: dieser Verein ist hervorgehoben (Spielplan auf der Vereinsseite)
    var me = function (id) { return o.me === id ? ' me' : ''; };
    return '<span class="pairing"><span class="ph' + me(h) + '">' + side(h) + '</span><span class="pc"><b' + (o.res ? ' class="pg-s ' + o.res + '" title="' + { S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' }[o.res] + '"' : '') + '>' + esc(score) + '</b>' + (o.extra ? '<small>' + esc(o.extra) + '</small>' : '') + '</span><span class="pa' + me(a) + '">' + side(a) + '</span></span>';
  };

  // Ergebnis teilen: "1:1, 4:3 i.E." -> groß "1:1", klein "4:3 i.E."
  // Klein darunter nur das Entscheidende: "n.V." oder "4:3 i.E." (bzw. "Wdh. 1:0")
  UI.splitScore = function (score) {
    var m = /^(\S+?),?\s+(.*)$/.exec(score || '');
    return m ? [m[1], m[2].replace(/^n\.V\.,\s*/, '')] : [score || '', ''];
  };
  // Echtes Endspiel: links das Heimteam, Ergebnis wie im Spiel, der Verlierer blasser. score kommt aus Sicht des Siegers (w);
  // away = der Sieger war Gast, dann Seiten und Ergebnis tauschen. Vereine ohne Platz im Rechner nur mit Namen
  UI.realPairing = function (wName, wId, lName, lId, score, away) {
    var sc = UI.splitScore(away ? score.replace(/(\d+):(\d+)/g, '$2:$1') : score);
    var win = UI.realClub(wName, wId), lose = UI.realClub(lName, lId);
    return '<span class="pairing"><span class="ph' + (away ? ' lost' : '') + '">' + (away ? lose : win) + '</span><span class="pc"><b>' + esc(sc[0]) + '</b>' + (sc[1] ? '<small>' + esc(sc[1]) + '</small>' : '') + '</span><span class="pa' + (away ? '' : ' lost') + '">' + (away ? win : lose) + '</span></span>';
  };
  // Endspiel in den Siegerlisten, in allen Pokalen gleich: unter dem Namen Bundesland (nicht im Landespokal) und Liga der Saison (im DFB-Pokal
  // in der Farbe des Topfs). Reihenfolge und Ergebnis wie im Spiel, der Verlierer blasser
  UI.finalPairing = function (w, noPots) {
    var sc = UI.splitScore(FR.cupScore(w.tie)), h = w.tie.h, a = w.tie.a;
    if (!w.season || !w.cup) return UI.pairing(h, a, sc[0], { extra: sc[1] });
    var pots = UI.potOf && !noPots ? UI.potOf(w.season, w.cup) : null;
    var side = function (id, home) {
      var lg = UI.leagueLabel(w.season, id, pots);
      return '<span class="' + (home ? 'ph' : 'pa') + ' lgside' + (id === w.id ? '' : ' lost') + '">' + UI.clubLines(id, FR.isLand(w.cup) ? [lg] : [esc(FR.team(id).bl || ''), lg]) + '</span>';
    };
    return '<span class="pairing">' + side(h, true) + '<span class="pc"><b>' + esc(sc[0]) + '</b>' + (sc[1] ? '<small>' + esc(sc[1]) + '</small>' : '') + '</span>' + side(a, false) + '</span>';
  };
  // Liga eines Vereins in einer Saison, klein; im DFB-Pokal dunkelblau (Profitopf) oder orange (Amateurtopf)
  UI.leagueLabel = function (season, id, pots) {
    var name = FR.leagueName(season, id);
    var cls = pots ? (pots[id] === 'am' ? ' am' : ' pro') : '';
    return '<i class="lvl' + cls + '" title="' + esc(name + (pots ? (pots[id] === 'am' ? ' · Amateurtopf' : ' · Profitopf') : '')) + '">' + esc(name) + '</i>';
  };

  UI.toast = function (text) {
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  };
  UI.confirm = function (title, text, okLabel, cb, onNo) {
    var back = document.createElement('div');
    back.className = 'dialog-back';
    back.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
      '<div class="actions"><button class="btn" data-x="no">Abbrechen</button><button class="btn pri" data-x="yes">' + esc(okLabel) + '</button></div></div>';
    document.body.appendChild(back);
    back.addEventListener('click', function (e) {
      var b = e.target.closest('[data-x]');
      if (!b && e.target !== back) return;
      back.remove();
      if (b && b.getAttribute('data-x') === 'yes') cb(); else if (onNo) onNo();
    });
    back.querySelector('[data-x="yes"]').focus();
  };

  // Fenster mit beliebigem Inhalt (z. B. komplette Liste), schließt mit ×, Klick daneben oder Esc
  UI.showBox = function (title, html) {
    var back = document.createElement('div');
    back.className = 'dialog-back';
    back.innerHTML = '<div class="dialog box" role="dialog" aria-modal="true"><div class="box-head"><h3>' + esc(title) + '</h3><button class="btn small" data-x="no" aria-label="Schließen">×</button></div><div class="box-body">' + html + '</div></div>';
    document.body.appendChild(back);
    var close = function () { back.remove(); document.removeEventListener('keydown', key); };
    var key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    back.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (a) { close(); return; }
      if (e.target.closest('[data-x]') || e.target === back) close();
    });
  };
  // Eingabedialog (eine Zeile Text)
  UI.prompt = function (title, label, value, okLabel, cb) {
    var back = document.createElement('div');
    back.className = 'dialog-back';
    back.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3>' +
      '<label class="dlg-field"><span>' + esc(label) + '</span><input class="field" maxlength="60" value="' + esc(value || '') + '"></label>' +
      '<div class="actions"><button class="btn" data-x="no">Abbrechen</button><button class="btn pri" data-x="yes">' + esc(okLabel) + '</button></div></div>';
    document.body.appendChild(back);
    var inp = back.querySelector('input');
    var done = function (ok) {
      var v = inp.value.trim();
      if (ok && !v) { inp.focus(); return; }
      back.remove();
      if (ok) cb(v);
    };
    back.addEventListener('click', function (e) {
      var b = e.target.closest('[data-x]');
      if (!b && e.target !== back) return;
      done(!!b && b.getAttribute('data-x') === 'yes');
    });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); });
    inp.focus(); inp.select();
  };

  // ---------- Navigation ----------
  UI.route = function () {
    var h = decodeURIComponent((location.hash || '#/start').slice(2));
    var parts = h.split('/').filter(Boolean);
    return parts.length ? parts : ['start'];
  };
  UI.go = function (hash) { if (location.hash === hash) UI.render(); else location.hash = hash; };

  var MAIN = [['start', 'Start'], ['liga', 'Ligen'], ['pokal', 'Pokale'], ['vereine', 'Vereine'], ['laender', 'Bundesländer'],
    ['archiv', 'Archiv'], ['ansehen', 'Ansehen'], ['abschluss', 'Saisonabschluss']];

  function headerHTML(route) {
    var cur = FR.current(FR.state);
    var done = cur.status === 'done';
    var nav = MAIN.map(function (m) {
      var on = route[0] === m[0] || (m[0] === 'vereine' && route[0] === 'verein');
      var href = UI.lastHash[m[0]] || (m[0] === 'liga' ? '#/liga/' + (UI.lastLeague || 'BL') : m[0] === 'pokal' ? '#/pokal/' + encodeURIComponent(UI.lastCup || 'dfb') : '#/' + m[0]);
      // Saisonabschluss: immer da, hervorgehoben, sobald alles gespielt ist
      return '<a href="' + href + '" class="' + (on ? 'on' : '') + (m[0] === 'abschluss' && done ? ' attn' : '') + '"' + (m[0] === 'abschluss' && done ? ' title="Alle Spiele sind gespielt"' : '') + '>' + m[1] + '</a>';
    }).join('');
    var opts = FR.state.seasons.map(function (s, i) {
      var sel = UI.viewSeason() === s ? ' selected' : '';
      return '<option value="' + i + '"' + sel + '>' + s.name + (i === FR.state.seasons.length - 1 ? ' (aktuell)' : '') + '</option>';
    }).reverse().join('');
    var sub = '';
    if (route[0] === 'liga') {
      var vs = UI.viewSeason(), cl = UI.leaguePair(vs, route[1]) || [UI.leagueIn(vs, route[1])];
      sub = FR.leaguesOf(vs).map(function (l) { return '<a href="#/liga/' + l.id + '/' + (route[2] && (route[2] !== 'relegation' || UI.relTargetOf(vs, l.id)) ? route[2] : 'tabelle') + '" class="' + (cl.indexOf(l.id) >= 0 ? 'on' : '') + '"' + (l.nav ? ' title="' + esc(l.name) + '"' : '') + '>' + esc(l.nav || l.name) + '</a>'; }).join('');
    } else if (route[0] === 'pokal') {
      var s = UI.viewSeason();
      var ct = function (key) { var t = route[2]; return t && TAB_OK.pokal(key, t) ? '/' + t : ''; };
      sub = '<a href="#/pokal/dfb' + ct('dfb') + '" class="' + (route[1] === 'dfb' || !route[1] ? 'on' : '') + '">DFB-Pokal</a>' +
        '<a href="#/pokal/dfl' + ct('dfl') + '" class="' + (route[1] === 'dfl' ? 'on' : '') + (s.cups.dfl ? '' : ' soon') + '"' + (s.cups.dfl ? '' : ' title="Ab der nächsten neuen Saison"') + '>DFL-Pokal</a>' +
        '<a href="#/pokal/fda" class="' + (route[1] === 'fda' ? 'on' : '') + '" title="Finaltag der Amateure: alle Landespokal-Endspiele">FdA</a><span class="sep"></span>' +
        FR.STATES.filter(function (st) { return s.cups.land && s.cups.land[st]; }).map(function (st) {
          return '<a href="#/pokal/' + encodeURIComponent(st) + ct(st) + '" class="' + (route[1] === st ? 'on' : '') + '">' + esc(st) + '</a>';
        }).join('');
    }
    if (route[0] === 'laender') sub = '<a href="#/laender" class="' + (route[1] ? '' : 'on') + '">Vergleich</a><a href="#/laender/wandel" class="' + (route[1] === 'wandel' ? 'on' : '') + '">Im Wandel</a><span class="sep"></span>' + FR.STATES.map(function (st) { return '<a href="#/laender/' + encodeURIComponent(st) + '" class="' + (route[1] === st ? 'on' : '') + '">' + esc(st) + '</a>'; }).join('');
    var canB = UI.nav.pos > 0, canF = UI.nav.pos < UI.nav.list.length - 1;
    return '<div class="top-row"><a class="brand" href="#/menu" title="Hauptmenü"><span class="brand-mark"></span></a>' +
      '<span class="hist-nav"><button class="hist-btn" data-act="navBack" title="Zurück (Alt + ←)"' + (canB ? '' : ' disabled') + '>‹</button>' +
      '<button class="hist-btn" data-act="navFwd" title="Vor (Alt + →)"' + (canF ? '' : ' disabled') + '>›</button>' + '</span>' +
      '<nav class="mainnav">' + nav + '</nav>' +
      '<div class="top-tools">' + topButtons() + '<div class="season-nav">' + seasonBtn(-1) + '<select class="season-pick" data-act-change="season" aria-label="Saison ansehen">' + opts + '</select>' + seasonBtn(1) + '</div>' +
      // das wievielte Jahr im Rechner die angezeigte Saison ist
      '<span class="season-yr" title="' + esc(UI.viewSeason().name) + ' ist die ' + (FR.state.seasons.indexOf(UI.viewSeason()) + 1) + '. Saison im Rechner">Jahr ' + (FR.state.seasons.indexOf(UI.viewSeason()) + 1) + '</span>' +
      '<span class="save-dot" id="saveDot">gespeichert</span></div></div>' +
      (sub ? '<nav class="subnav">' + sub + '</nav>' : '');
  }

  // Knöpfe zum Simulieren, einzeln ein- und ausschaltbar (Hauptmenü → Einstellungen), gespeichert in settings.sim.
  // Ohne eigene Wahl: die ersten vier an, die anderen wie das frühere Häkchen „Testwerkzeuge“ (settings.tools)
  UI.SIM_BUTTONS = [['all', 'Alle Spiele simulieren', 'Leiste oben'], ['year', 'Jahr simulieren', 'Leiste oben'], ['day', 'Spieltag simulieren', 'Spieltag einer Liga'], ['block', 'Spielblock simulieren', 'Spieltag einer Liga'],
    ['round', 'Pokalrunde simulieren', 'Spiele der laufenden Runde eines Pokals'], ['start', 'Ganze Saison, nur Ligen, nur Pokale simulieren', 'unten auf der Startseite']];
  UI.simOn = function (key) {
    var s = FR.state.settings, v = s.sim && s.sim[key];
    return v != null ? v : key === 'round' || key === 'start' ? !!s.tools : true;
  };
  // Kopfleiste: alle offenen Spiele simulieren, in die neue Saison (erst wenn alles gespielt ist)
  function topButtons() {
    var cur = FR.current(FR.state), done = FR.progress(cur).done;
    return (UI.simOn('all') ? '<button class="top-btn" data-act="simAll"' + (done ? ' disabled title="Alle Spiele sind gespielt"' : '') + '>Alle Spiele simulieren</button>' : '') +
      (UI.simOn('year') ? '<button class="top-btn" data-act="simYear" title="Zum Testen: Saison auswürfeln, Aufsteiger automatisch wählen und direkt in die neue Saison">Jahr simulieren</button>' : '') +
      '<button class="top-btn pri" data-act="toNext"' + (done ? '' : ' disabled title="Geht erst, wenn alle Spiele gespielt sind"') + '>In die neue Saison</button>';
  }
  // Was man angeklickt hat, bleibt: der Reiter beim Wechsel der Liga, des Pokals oder des Vereins, und in der Leiste oben
  // führt jeder Bereich dorthin zurück, wo man zuletzt war (Liga, Reiter, Spieltag …)
  UI.lastTab = {}; UI.lastHash = {};
  var TAB_OK = {
    liga: function (id, t) { return (UI.LEAGUE_TAB_KEYS || []).indexOf(t) >= 0; },
    pokal: function (key, t) { return ['runden', 'termine', 'teilnehmer', 'quali', 'sieger', 'rekorde'].indexOf(t) >= 0 || t === 'ueberraschungen' && (key === 'dfb' || key === 'dfl'); },
    verein: function (id, t) { return (UI.CLUB_TAB_KEYS || []).indexOf(t) >= 0; }
  };
  var TAB_DEF = { liga: 'tabelle', pokal: 'runden', verein: 'uebersicht' };
  // Seite und Reiter ohne Feinheiten (Spieltag, Runde): ändert sich nur der Spieltag (Pfeile), bleibt die Seite stehen
  UI.pageKey = function (route) {
    if (TAB_DEF[route[0]]) return route[0] + '/' + (route[1] || '') + '/' + (route[2] || TAB_DEF[route[0]]);
    return route.slice(0, 2).join('/');
  };
  // Verlauf der Seiten für die Pfeile oben links: eine neue Seite hängt einen Eintrag an (und schneidet alles „vor“ ab),
  // ändert sich nur die Feinheit (Spieltag, Runde), wird der aktuelle Eintrag ersetzt
  UI.nav = { list: [], pos: -1, jump: null };
  function navTrack(key) {
    var h = globalThis.location ? location.hash : '', n = UI.nav;
    if (n.jump != null) { n.pos = n.jump; n.jump = null; n.list[n.pos] = { key: key, hash: h, view: UI.viewIdx }; return; }
    var cur = n.list[n.pos];
    if (cur && cur.key === key) { cur.hash = h; cur.view = UI.viewIdx; return; }
    n.list = n.list.slice(0, n.pos + 1);
    n.list.push({ key: key, hash: h, view: UI.viewIdx }); // view: angesehene Saison, damit „zurück“ wieder dort landet
    if (n.list.length > 100) n.list.shift();
    n.pos = n.list.length - 1;
  }
  function navStep(d) {
    var n = UI.nav, to = n.pos + d;
    if (to < 0 || to >= n.list.length) return;
    n.jump = to; UI.wantScroll = true;
    UI.viewIdx = n.list[to].view == null ? null : n.list[to].view;
    UI.go(n.list[to].hash || '#/start');
  }
  // Stand je Seite (Scrollhöhe, Suchtext): wer über die Pfeile, die Leiste oben oder „Fortsetzen“ zurückkommt, landet an derselben Stelle.
  // Ein gewöhnlicher Link öffnet die Seite wie immer oben.
  UI.scrollMem = {};
  UI.wantScroll = false;
  function keepPlace(key, y) {
    var f = document.querySelector('#main [data-filter]');
    if (key) UI.scrollMem[key] = { y: y, f: f && f.value ? f.getAttribute('data-filter') : '', q: f ? f.value : '' };
  }
  function toPlace(key) {
    var m = UI.scrollMem[key];
    if (!m) return window.scrollTo(0, 0);
    var el = m.f && document.querySelector('#main [data-filter="' + m.f + '"]');
    if (el && UI.filters[m.f]) { el.value = m.q; UI.filters[m.f](el); }
    window.scrollTo(0, m.y);
  }
  UI.actions = UI.actions || {};
  UI.render = function () {
    var route = UI.route();
    // Einstellungen gibt es nur noch im Hauptmenü
    if (route[0] === 'einstellungen' && globalThis.history) { history.replaceState(null, '', '#/menu/einstellungen'); route = UI.route(); }
    // „Gegner & Vergleich“ steht jetzt unter der Bilanz: alte Links umleiten
    if (route[0] === 'verein' && route[2] === 'gegner' && globalThis.history) { history.replaceState(null, '', '#/verein/' + route[1] + '/bilanz' + (route[3] ? '/' + route[3] : '')); route = UI.route(); }
    // eine der beiden 4. Ligen, aber eine Saison mit der 4. Bundesliga: dort weiter, damit die Jahre davor wieder beide zeigen
    if (route[0] === 'liga' && UI.PAIR.indexOf(route[1]) >= 0 && UI.viewSeason().leagues.BL4 && globalThis.history) { history.replaceState(null, '', '#/liga/BL4' + (route[2] ? '/' + route[2] : '')); route = UI.route(); }
    // ohne Reiter: den zuletzt gewählten nehmen, wenn es ihn hier gibt
    var ok = TAB_OK[route[0]];
    if (ok && route[1] && !route[2] && UI.lastTab[route[0]] && UI.lastTab[route[0]] !== TAB_DEF[route[0]] && ok(route[1], UI.lastTab[route[0]]) && globalThis.history) {
      history.replaceState(null, '', '#/' + route[0] + '/' + encodeURIComponent(route[1]) + '/' + UI.lastTab[route[0]]);
      route = UI.route();
    }
    if (ok && route[1]) UI.lastTab[route[0]] = route[2] && ok(route[1], route[2]) ? route[2] : TAB_DEF[route[0]];
    if (route[0] !== 'menu' && globalThis.location && location.hash) UI.lastHash[route[0]] = location.hash;
    UI.curKey = UI.pageKey(route);
    navTrack(UI.curKey);
    if (route[0] === 'liga' && route[1]) UI.lastLeague = route[1];
    if (route[0] === 'pokal' && route[1]) UI.lastCup = route[1];
    var page = UI.pages[route[0] === 'verein' ? 'verein' : route[0]] || UI.pages.start;
    var main = document.getElementById('main');
    var menu = route[0] === 'menu';
    document.body.classList.toggle('menu-mode', menu);
    // Aussehen und Farbe der Leiste oben (aus dem Spielstand)
    if (UI.applyLook) UI.applyLook();
    var bar = UI.barColorHex ? UI.barColorHex() : '';
    if (UI.applyBar && UI.barApplied !== bar) { UI.barApplied = bar; UI.applyBar(); }
    if (UI.titleBar) UI.titleBar();
    if (!menu) { UI.menuFresh = false; if (UI.lastPage && location.hash) UI.lastPage(location.hash); }
    var html;
    try { html = page(route); }
    catch (e) { console.error(e); html = '<div class="card"><div class="empty">Diese Seite konnte nicht angezeigt werden: ' + esc(e.message) + '</div></div>'; }
    document.getElementById('top').innerHTML = headerHTML(route);
    main.innerHTML = html;
    if (UI.applySorts) UI.applySorts();
    if (UI.dashLayout) UI.dashLayout();
    if (UI.fitTwin) UI.fitTwin();
    if (UI.after) { var fn = UI.after; UI.after = null; fn(); }
    UI.setSaveState(UI.saveState || 'gespeichert');
  };
  UI.setSaveState = function (s) {
    UI.saveState = s;
    var el = document.getElementById('saveDot');
    if (!el) return;
    el.textContent = s === 'speichert' ? 'speichert…' : s === 'ungespeichert' ? 'ungespeichert' : s === 'fehler' ? 'nicht gespeichert' : 'gespeichert';
    el.title = s === 'fehler' ? 'Speichern fehlgeschlagen' : '';
    el.className = 'save-dot' + (s === 'fehler' ? ' err' : s === 'gespeichert' ? '' : ' busy');
  };

  // ---------- Ergebnis-Eingabe ----------
  UI.actions.navBack = function () { navStep(-1); };
  UI.actions.navFwd = function () { navStep(1); };
  // Solange die Amateurvereine für die acht Oberligen noch nicht gewählt sind, wird nicht simuliert (sonst wären die bisherigen gespielt)
  UI.olsFirst = function () {
    if (!FR.olsDue(FR.state)) return false;
    UI.go('#/oberligen'); UI.toast('Wähle zuerst die Vereine für die neuen Oberligen');
    return true;
  };
  UI.actions.simAll = function () {
    var cur = FR.current(FR.state);
    if (UI.olsFirst()) return;
    if (FR.progress(cur).done) return;
    UI.confirm('Alle Spiele simulieren?', 'Alle noch offenen Liga-, Relegations- und Pokalspiele der Saison ' + cur.name + ' werden ausgewürfelt. Schon eingetragene Ergebnisse bleiben. Der Stand davor wird im Browser gesichert (Einstellungen).', 'Simulieren', function () {
      FR.backup('Vor „Alle Spiele simulieren“ ' + cur.name);
      UI.backupList = null;
      FR.simSeason(cur);
      FR.invalidate(); FR.save();
      UI.render();
      UI.toast('Alle Spiele der Saison ' + cur.name + ' simuliert');
    });
  };
  // Jahr simulieren (zum Testen): offene Spiele auswürfeln, fehlende Aufsteiger aus den Amateurligen automatisch wählen
  // (die mit dem meisten Ansehen), dann direkt die neue Saison, ohne Rückfrage; die Seite bleibt offen
  UI.actions.simYear = function () {
    if (UI.olsFirst()) return;
    var cur = FR.current(FR.state), next = FR.seasonName(cur.year + 1);
    (function () {
      FR.backup('Vor „Jahr simulieren“ ' + cur.name);
      UI.backupList = null;
      if (!FR.progress(cur).done) FR.simSeason(cur);
      FR.fillPicks(cur);
      var ns = null;
      try { ns = FR.transitionPlan(cur).complete ? FR.nextSeason(FR.state) : null; } catch (e) { console.error(e); ns = null; }
      if (!ns) { FR.invalidate(); FR.save(); UI.go('#/abschluss'); UI.toast('Simuliert, aber die neue Saison ging nicht: bitte im Saisonabschluss prüfen'); return; }
      UI.viewIdx = null;
      FR.saveNow();
      UI.render();
      UI.toast('Saison ' + cur.name + ' simuliert · jetzt ' + ns.name);
    })();
  };
  UI.actions.toNext = function () {
    var cur = FR.current(FR.state);
    if (!FR.progress(cur).done) { UI.toast('Erst wenn alle Spiele gespielt sind'); return; }
    if (!FR.transitionPlan(cur).complete) {
      var open = FR.openPicks(cur);
      if (!open) { UI.go('#/abschluss'); UI.toast('Bei den Aufsteigern aus den Amateurligen sind zu viele gewählt'); return; }
      // nichts von selbst auffüllen: zur Auswahl, gleich bei der ersten Oberliga, in der noch etwas fehlt
      var need = FR.transitionPlan(cur).need;
      UI.opts.pickRg = Object.keys(need).filter(function (rg) { return ((cur.picks || {})[rg] || []).length < need[rg]; })[0];
      if (location.hash !== '#/abschluss') UI.go('#/abschluss'); else UI.render();
      setTimeout(UI.actions.toPicks, 60);
      UI.toast(open === 1 ? 'Wähle erst noch einen Aufsteiger aus den Amateurligen' : 'Wähle erst noch ' + open + ' Aufsteiger aus den Amateurligen');
      return;
    }
    UI.actions.startNext();
  };

  // Liefert [heim, gast, basisHeim, basisGast] und eine Funktion zum Setzen
  function scoreTarget(key, pre) {
    var p = key.split('|');
    var season = FR.current(FR.state);
    if (p[0] === 'L') {
      var m = season.leagues[p[1]].days[+p[2] - 1][+p[3]];
      return { v: [m[2], m[3], 0, 0], set: function (h, a) { FR.setLeagueResult(season, p[1], +p[2], +p[3], h, a); } };
    }
    if (p[0] === 'R') {
      var leg = season.relegation[p[1]].legs[+p[2]];
      return { v: [leg[2], leg[3], 0, 0], set: function (h, a) { FR.setRelegationResult(season, p[1], +p[2], h, a); } };
    }
    if (p[0] === 'E') {
      var e = FR.deciders(season, p[1])[+p[2]];
      return { v: [e.hg, e.ag, 0, 0], set: function (h, a) { FR.setDecider(season, p[1], +p[2], h, a); } };
    }
    var t = FR.cupByKey(season, p[1]).rounds[+p[2]].ties[+p[3]];
    return { v: [t.hg, t.ag, 0, 0], set: function (h, a) { FR.setCupPair(season, p[1], +p[2], +p[3], '', h, a); } };
  }
  UI.bumpGoal = function (key, pre, side, dir) {
    var tg = scoreTarget(key, pre);
    var h = tg.v[0], a = tg.v[1], bh = tg.v[2] || 0, ba = tg.v[3] || 0;
    if (h == null || a == null) {
      // offenes Spiel: Minus trägt direkt 0:0 ein, Plus das erste Tor
      if (dir < 0) { tg.set(bh, ba); return true; }
      h = bh; a = ba;
    } else if (dir < 0 && (side === 'h' ? h <= bh : a <= ba)) {
      // Minus auf dem Ausgangswert: Ergebnis wieder leeren, wenn beide Seiten dort stehen
      if (h <= bh && a <= ba) { tg.set(null, null); return true; }
      return false;
    }
    if (side === 'h') h = Math.min(99, h + dir); else a = Math.min(99, a + dir);
    tg.set(h, a);
    return true;
  };
  UI.actions.goal = function (b) {
    var ok = UI.bumpGoal(b.getAttribute('data-k'), b.getAttribute('data-p'), b.getAttribute('data-s'), +b.getAttribute('data-d'));
    if (!ok) return;
    var y = window.scrollY;
    UI.render();
    window.scrollTo(0, y);
  };

  // ---------- K.-o.-Spiele: n.V. und Elfmeterschießen ----------
  // key: 'C|pokal|runde|spiel', 'R|liga|1' (Rückspiel der Relegation) oder 'E|liga|nr' (Entscheidungsspiel)
  function koTarget(key) {
    var p = key.split('|'), season = FR.current(FR.state);
    if (p[0] === 'R') {
      var tie = season.relegation[p[1]], x = tie.ext || {}, l2 = tie.legs[1];
      return { h: l2[0], a: l2[1], nv: !!x.nv, ph: x.ph, pa: x.pa, level: FR.tieNeedsExtra(tie), played: FR.played(l2),
        flag: function (v) { FR.setRelegationFlag(season, p[1], v); }, pens: function (ph, pa) { FR.setRelegationPens(season, p[1], ph, pa); } };
    }
    var ent = p[0] === 'E', t = ent ? FR.deciders(season, p[1])[+p[2]] : FR.cupByKey(season, p[1]).rounds[+p[2]].ties[+p[3]];
    return { h: t.h, a: t.a, nv: !!t.nv, ph: t.ph, pa: t.pa, level: t.hg != null && t.ag != null && t.hg === t.ag, played: t.hg != null && t.ag != null,
      flag: function (v) { if (ent) FR.setDeciderFlag(season, p[1], +p[2], v); else FR.setCupFlag(season, p[1], +p[2], +p[3], v); },
      pens: function (ph, pa) { if (ent) FR.setDeciderPens(season, p[1], +p[2], ph, pa); else FR.setCupPens(season, p[1], +p[2], +p[3], ph, pa); } };
  }
  // Schalter über dem Ergebnis: n.V. (an/aus) ist immer da; bei Gleichstand wird daraus i.E. (öffnet das Elfmeterschießen)
  // und ein gedrücktes n.V. fällt weg (FR.setCupPair, FR.setRelegationResult)
  UI.koFlag = function (key, o, editable) {
    // o: {level, nv, ph, pa}
    var pens = o.ph != null && o.pa != null;
    var label, cls, act;
    if (o.level) { label = pens ? o.ph + ':' + o.pa + ' i.E.' : 'i.E.'; cls = pens ? 'on' : 'need'; act = 'pens'; }
    else { label = 'n.V.'; cls = o.nv ? 'on' : ''; act = 'nv'; }
    if (!editable) return cls === 'on' ? '<span class="koflag on">' + esc(label) + '</span>' : '';
    return '<button type="button" class="koflag ' + cls + '" data-act="' + act + '" data-k="' + esc(key) + '" title="' +
      (act === 'nv' ? 'Nach Verlängerung an/aus' : 'Elfmeterschießen eintragen') + '">' + esc(label) + '</button>';
  };
  function rerender() { var y = window.scrollY; UI.render(); window.scrollTo(0, y); }
  UI.renderKeep = rerender;
  UI.actions.nv = function (b) { var k = koTarget(b.getAttribute('data-k')); k.flag(!k.nv); rerender(); };
  UI.actions.pens = function (b) { UI.penDialog(b.getAttribute('data-k')); };
  UI.penDialog = function (key) {
    var k = koTarget(key);
    var ph = k.ph != null ? k.ph : 0, pa = k.pa != null ? k.pa : 0;
    var back = document.createElement('div');
    back.className = 'dialog-back';
    var col = function (side) {
      return '<span class="st"><button type="button" data-pen="' + side + '" data-d="1" aria-label="mehr">+</button><button type="button" data-pen="' + side + '" data-d="-1" aria-label="weniger">−</button></span>';
    };
    back.innerHTML = '<div class="dialog pen" tabindex="-1" role="dialog" aria-modal="true" aria-label="Elfmeterschießen"><h3>Elfmeterschießen</h3>' +
      '<div class="pen-row"><span class="pen-name r">' + UI.club(k.h) + '</span>' + col('h') +
      '<input class="pen-in" data-v="h" inputmode="numeric" maxlength="2" value="' + ph + '" aria-label="Elfmeter Heim"><span class="colon">:</span>' +
      '<input class="pen-in" data-v="a" inputmode="numeric" maxlength="2" value="' + pa + '" aria-label="Elfmeter Gast">' + col('a') +
      '<span class="pen-name">' + UI.club(k.a) + '</span></div><p class="pen-err" hidden>Im Elfmeterschießen gibt es kein Unentschieden.</p>' +
      '<div class="actions">' + (k.ph != null ? '<button class="btn" data-x="del">Löschen</button><span class="grow"></span>' : '') +
      '<button class="btn" data-x="no">Abbrechen</button><button class="btn pri" data-x="yes">Übernehmen</button></div></div>';
    document.body.appendChild(back);
    var inH = back.querySelector('[data-v="h"]'), inA = back.querySelector('[data-v="a"]'), err = back.querySelector('.pen-err');
    var val = function (el) { var n = parseInt(el.value, 10); return isNaN(n) ? 0 : Math.max(0, Math.min(99, n)); };
    var close = function () { back.remove(); document.removeEventListener('keydown', onKey); };
    var apply = function () {
      var h = val(inH), a = val(inA);
      if (h === a) { err.hidden = false; return; }
      close(); k.pens(h, a); rerender();
    };
    var onKey = function (e) {
      if (e.key === 'Escape') close(); else if (e.key === 'Enter') { e.preventDefault(); apply(); }
      else if (/^\d$/.test(e.key) && !(document.activeElement && document.activeElement.classList.contains('pen-in'))) inH.focus(); // gleich lostippen: Heim zuerst
    };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', function (e) {
      var pb = e.target.closest('[data-pen]');
      if (pb) {
        var el = pb.getAttribute('data-pen') === 'h' ? inH : inA;
        el.value = Math.max(0, Math.min(99, val(el) + (+pb.getAttribute('data-d'))));
        err.hidden = true;
        return;
      }
      var b = e.target.closest('[data-x]');
      if (!b && e.target !== back) return;
      var x = b && b.getAttribute('data-x');
      if (x === 'yes') return apply();
      close();
      if (x === 'del') { k.pens(null, null); rerender(); }
    });
    back.addEventListener('focusin', function (e) { if (e.target.classList.contains('pen-in')) e.target.select(); });
    back.querySelector('.dialog').focus(); // kein Feld vorab markiert
  };

  // Einträge im Verlauf des Browsers kennzeichnen: nur beim Zurückblättern (auch Maustaste) kommt ein gekennzeichneter wieder
  function markEntry() { try { if (!history.state) history.replaceState({ fr: 1 }, ''); } catch (e) { /* egal */ } }
  UI.bind = function () {
    try { history.scrollRestoration = 'manual'; } catch (e) { /* egal */ }
    markEntry();
    window.addEventListener('popstate', function (e) { if (e.state && e.state.fr) UI.wantScroll = true; });
    document.addEventListener('click', function (e) {
      var a = e.target.closest('.mainnav a, .menu-continue');
      if (a && a.getAttribute('href') !== location.hash && !e.ctrlKey && !e.metaKey) UI.wantScroll = true;
    });
    document.addEventListener('input', function (e) {
      var el = e.target;
      var f = el.getAttribute && el.getAttribute('data-filter');
      if (f && UI.filters[f]) UI.filters[f](el);
      var k = el.getAttribute && el.getAttribute('data-look');
      if (k) UI.lookInput(k, el);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b || e.target.closest('a[data-year]')) return; // Link in einer anklickbaren Karte: nur der Link
      var act = UI.actions[b.getAttribute('data-act')];
      if (act) { e.preventDefault(); act(b, e); }
    });
    // Wettbewerb oder Zeile mit Saison (data-year): dorthin, in genau dieser Saison
    document.addEventListener('click', function (e) {
      var b = e.target.closest('a, button, [data-year]');
      if (!b || !b.hasAttribute('data-year') || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      UI.goYear(+b.getAttribute('data-year'), b.getAttribute('href') || b.getAttribute('data-to'));
    });
    document.addEventListener('change', function (e) {
      var el = e.target;
      var a = el.getAttribute('data-act-change');
      if (a && UI.actions[a]) UI.actions[a](el, e);
      var nav = el.getAttribute('data-nav');
      if (nav != null) UI.go(el.value);
    });
    // Zurück/Vor auch mit Alt + Pfeil und den Seitentasten der Maus
    document.addEventListener('keydown', function (e) {
      if (!e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      var t = e.target && e.target.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
      e.preventDefault(); navStep(e.key === 'ArrowLeft' ? -1 : 1);
    });
    document.addEventListener('mouseup', function (e) {
      if (e.button === 3 || e.button === 4) { e.preventDefault(); navStep(e.button === 3 ? -1 : 1); }
    });
    // Pfeile und Auswahl (Spieltag, Runde) ändern nur die Feinheit: dann bleibt die Seite, wo sie ist
    window.addEventListener('hashchange', function () {
      var before = UI.curKey, y = window.scrollY;
      keepPlace(before, y);
      UI.render();
      if (UI.curKey === before) window.scrollTo(0, y);
      else if (UI.wantScroll) toPlace(UI.curKey);
      else window.scrollTo(0, 0);
      UI.wantScroll = false;
      markEntry();
    });
    window.addEventListener('resize', function () { if (UI.fitTwin) UI.fitTwin(); });
    UI.popInit();
    // Tabellenverlauf: Verein unter der Maus hervorheben (Wappen links, Linie oder Eintrag unten)
    var hlGame = null;
    document.addEventListener('mouseover', function (e) {
      var g = e.target.closest ? e.target.closest('.game[data-h]') : null;
      if (g === hlGame) return;
      hlGame = g;
      Array.prototype.forEach.call(document.querySelectorAll('#main tr.hl'), function (tr) { tr.classList.remove('hl'); });
      if (g) [g.getAttribute('data-h'), g.getAttribute('data-a')].forEach(function (id) {
        Array.prototype.forEach.call(document.querySelectorAll('#main tr[data-id="' + id + '"]'), function (tr) { tr.classList.add('hl'); });
      });
    });
    document.addEventListener('mouseover', function (e) {
      var el = e.target.closest && e.target.closest('[data-hl]');
      var svg = document.querySelector('.chart.trend');
      if (!svg) return;
      Array.prototype.forEach.call(svg.querySelectorAll('.ln.on'), function (g) { g.classList.remove('on'); });
      var id = el && el.getAttribute('data-hl');
      var ln = id && svg.querySelector('.ln[data-id="' + id + '"]');
      svg.classList.toggle('focus', !!ln);
      if (ln) { ln.classList.add('on'); if (ln.nextSibling) ln.parentNode.appendChild(ln); }
    });
  };
  // ---------- Anzeigen beim Überfahren (data-pop="art|…") ----------
  // Tabelle: data-pop="res|Jahr|Liga|von|bis|Seite|Verein|S" usw.; das Spiel steht als Spieltag, Heim Wappen 3:2 Wappen Gast
  UI.POP = {};
  function popGames(a) {
    var season = FR.state.seasons.filter(function (s) { return String(s.year) === a[0]; })[0];
    if (!season || !season.leagues[a[1]]) return null;
    var from = +a[2], to = +a[3], side = a[4], id = a[5];
    return { id: id, list: FR.leagueGames(season, a[1]).filter(function (g) {
      return FR.played([g.h, g.a, g.hg, g.ag]) && g.md >= from && g.md <= to && ((side !== 'away' && g.h === id) || (side !== 'home' && g.a === id));
    }) };
  }
  function resOf(g, id) { var f = g.h === id ? g.hg - g.ag : g.ag - g.hg; return f > 0 ? 'S' : f < 0 ? 'N' : 'U'; }
  function popLine(g, id) {
    return '<div class="pg"><span class="pg-md">' + g.md + '.</span><span class="pg-h' + (g.h === id ? ' me' : '') + '">' + esc(FR.shortName(g.h)) + '</span>' + UI.crest(g.h) +
      '<b class="pg-s ' + resOf(g, id) + '">' + g.hg + ':' + g.ag + '</b>' + UI.crest(g.a) + '<span class="pg-a' + (g.a === id ? ' me' : '') + '">' + esc(FR.shortName(g.a)) + '</span></div>';
  }
  var RES_NAME = { S: ['Sieg', 'Siege'], U: ['Unentschieden', 'Unentschieden'], N: ['Niederlage', 'Niederlagen'] };
  UI.POP.form = function (a) {
    var d = popGames(a); if (!d) return '';
    var g = d.list.slice(-5)[+a[6]];
    return g ? '<div class="pop-h">' + esc(FR.shortName(d.id)) + ' · ' + RES_NAME[resOf(g, d.id)][0] + '</div><div class="pgl">' + popLine(g, d.id) + '</div>' : '';
  };
  UI.POP.res = function (a) {
    var d = popGames(a); if (!d) return '';
    var l = d.list.filter(function (g) { return resOf(g, d.id) === a[6]; });
    return l.length ? '<div class="pop-h">' + esc(FR.shortName(d.id)) + ' · ' + l.length + ' ' + RES_NAME[a[6]][l.length === 1 ? 0 : 1] + '</div><div class="pgl">' + l.map(function (g) { return popLine(g, d.id); }).join('') + '</div>' : '';
  };
  UI.POP.goals = function (a) {
    var d = popGames(a); if (!d) return '';
    var tg = {}, gt = {};
    d.list.forEach(function (g) {
      var home = g.h === d.id, opp = home ? g.a : g.h;
      tg[opp] = (tg[opp] || 0) + (home ? g.hg : g.ag);
      gt[opp] = (gt[opp] || 0) + (home ? g.ag : g.hg);
    });
    var top = function (m, title) {
      var l = Object.keys(m).filter(function (k) { return m[k] > 0; }).sort(function (x, y) { return m[y] - m[x] || FR.shortName(x).localeCompare(FR.shortName(y), 'de'); }).slice(0, 10);
      return '<div class="pop-col"><div class="pop-h">' + title + '</div>' + (l.length ? l.map(function (k) {
        return '<div class="pgo">' + UI.crest(k) + '<span>' + esc(FR.shortName(k)) + '</span><b>' + m[k] + '</b></div>';
      }).join('') : '<div class="muted">keine</div>') + '</div>';
    };
    return '<div class="pop-cols">' + top(tg, 'Tore gegen') + top(gt, 'Gegentore von') + '</div>';
  };
  var popEl = null, popFor = null;
  function popHide() { if (popEl) { popEl.remove(); popEl = null; } popFor = null; }
  UI.popInit = function () {
    document.addEventListener('mouseover', function (e) {
      var el = e.target.closest ? e.target.closest('[data-pop]') : null;
      if (el === popFor) return;
      popHide();
      if (!el) return;
      var a = el.getAttribute('data-pop').split('|'), f = UI.POP[a[0]];
      var html = f && f(a.slice(1));
      if (!html) return;
      popFor = el;
      popEl = document.createElement('div');
      popEl.className = 'pop';
      popEl.innerHTML = html;
      document.body.appendChild(popEl);
      var r = el.getBoundingClientRect(), w = popEl.offsetWidth, h = popEl.offsetHeight;
      var x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
      var y = r.bottom + 8 + h > innerHeight - 8 ? Math.max(8, r.top - h - 8) : r.bottom + 8;
      popEl.style.left = x + 'px'; popEl.style.top = y + 'px';
    });
    document.addEventListener('scroll', popHide, true);
    window.addEventListener('hashchange', popHide);
  };
  UI.filters = {};
  // Pfeile neben der Saisonauswahl: eine Saison zurück oder vor, die Seite bleibt
  function seasonTo(d) { var l = FR.state.seasons; return l[l.indexOf(UI.viewSeason()) + d]; }
  function seasonBtn(d, cls) {
    var s = seasonTo(d), word = d < 0 ? 'Vorherige Saison' : 'Nächste Saison';
    return '<button class="' + (typeof cls === 'string' ? cls : 'hist-btn') + '" data-act="seasonStep" data-d="' + d + '" aria-label="' + word + '"' + (s ? ' title="' + word + ': ' + esc(s.name) + '"' : ' disabled') + '>' + (d < 0 ? '‹' : '›') + '</button>';
  }
  UI.seasonBtns = function (cls) { return seasonBtn(-1, cls) + seasonBtn(1, cls); };
  UI.actions.seasonStep = function (b) {
    var s = seasonTo(+b.getAttribute('data-d')), l = FR.state.seasons, i = l.indexOf(s);
    if (!s) return;
    UI.viewIdx = i === l.length - 1 ? null : i;
    UI.render();
  };
  UI.actions.season = function (el) { UI.viewIdx = +el.value; UI.render(); };
})(globalThis.FR = globalThis.FR || {});
