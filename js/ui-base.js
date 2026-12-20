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
  UI.isCurrentView = function () { return UI.viewSeason() === FR.current(FR.state); };

  // ---------- Bausteine ----------
  UI.crest = function (id, cls) {
    var t = FR.team(id);
    return t.crest ? '<img class="crest ' + (cls || '') + '" src="' + esc(t.crest) + '" alt="" loading="lazy">' : '<span class="crest ' + (cls || '') + '"></span>';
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
  // Mein Verein (Einstellung): wird in Tabellen und Spielen hervorgehoben
  UI.fav = function () { var s = FR.state && FR.state.settings; return s && s.fav && FR.TEAMS[s.fav] ? s.fav : null; };
  UI.leagueLink = function (lid, label) { return '<a href="#/liga/' + lid + '">' + esc(label || FR.L[lid].name) + '</a>'; };
  UI.form = function (f) {
    var pts = (f || []).reduce(function (s, x) { return s + (x === 'S' ? 3 : x === 'U' ? 1 : 0); }, 0);
    return '<span class="form" data-sort="' + ((f || []).length ? pts : '') + '">' + (f || []).map(function (x) { return '<i class="' + x + '">' + x + '</i>'; }).join('') + '</span>';
  };
  // Zonen einer Tabelle: feste Zonen oben, darunter aus dem (vorläufigen) Wechselplan
  var planMemo = {};
  UI.planFor = function (season) {
    var k = season.year + ':' + FR.version;
    if (!planMemo[k]) planMemo = {}, planMemo[k] = FR.transitionPlan(season);
    return planMemo[k];
  };
  UI.zonesFor = function (season, lid, rows) {
    var out = {};
    var z = FR.ZONES[lid];
    if (lid === 'BL') {
      // Europapokal je nach Pokalsieger (steht er fest und schon unter den ersten 6, rückt die Liga nach)
      var places = {}, cup = season.cups && season.cups.dfb ? FR.cupChampion(season.cups.dfb) : null;
      rows.forEach(function (r) { places[r.id] = r.pl; });
      var eu = FR.euroSpots(places, cup);
      rows.forEach(function (r) { if (r.pl >= 18) out[r.id] = 'down'; else if (eu[r.id]) out[r.id] = eu[r.id]; });
      return out;
    }
    if (z) {
      rows.forEach(function (r) { for (var i = 0; i < z.length; i++) if (r.pl >= z[i][0] && r.pl <= z[i][1]) out[r.id] = z[i][2]; });
      return out;
    }
    var plan = UI.planFor(season);
    plan.moves.forEach(function (m) { if (m.from === lid) out[m.id] = m.type === 'up' ? 'up' : 'down'; });
    if (FR.L[lid].level === 5) rows.forEach(function (r) { if (r.pl === 2 && !out[r.id]) out[r.id] = 'rel'; });
    return out;
  };
  // Neu in der Liga: kleines Dreieck hinter dem Namen (Aufsteiger grün, Absteiger rot), aus dem Wechsel der Saison davor
  UI.newcomers = function (season, lid) {
    var idx = FR.state.seasons.indexOf(season), prev = idx > 0 ? FR.state.seasons[idx - 1] : null, out = {};
    if (!prev || prev.status !== 'closed') return out;
    FR.transitionPlan(prev).moves.forEach(function (m) {
      if (m.to !== lid) return;
      var from = m.from === 'AM' ? 'der Amateurliga' : 'der ' + FR.L[m.from].name;
      out[m.id] = m.type === 'up' ? '<span class="newtag up" title="Aufsteiger aus ' + esc(from) + (m.via === 'Relegation' ? ' (Relegation)' : '') + '">▲</span>'
        : '<span class="newtag down" title="Absteiger aus ' + esc(from) + '">▼</span>';
    });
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
  UI.legendFor = function (lid, news) {
    var l = FR.L[lid];
    var items = [];
    if (lid === 'BL') items = [['var(--green)', 'Champions League'], ['var(--blue)', 'Europa League'], ['var(--violet)', 'Conference League'], ['var(--red)', 'Abstieg']];
    else if (l.level <= 3) items = [['var(--green)', 'Aufstieg'], ['var(--red)', 'Abstieg']];
    else if (l.level === 4) items = [['var(--green)', 'Aufstieg'], ['var(--red)', 'Abstieg (Anzahl hängt von der 3. Bundesliga ab)']];
    else items = [['var(--green)', 'Aufstieg'], ['var(--amber)', 'Relegation zur 4. Liga'], ['var(--red)', 'Abstieg in die Amateurliga (Anzahl je nach Saison)']];
    return '<div class="legend">' + items.map(function (i) { return '<span style="--c:' + i[0] + '">' + esc(i[1]) + '</span>'; }).join('') +
      (news || '') + '</div>';
  };

  UI.table = function (season, lid, rows, o) {
    o = o || {};
    var rep = FR.ansehenAt(season.year);
    var head = '<tr><th>#</th><th class="l">Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff</th><th>Pkt</th>' +
      (o.form ? '<th class="l formc">Form</th>' : '') + (o.rep ? '<th>Ansehen</th>' : '') + '</tr>';
    var zones = o.noZones || o.side ? {} : UI.zonesFor(season, lid, FR.table(season, lid));
    var tags = o.noTags ? {} : FR.seasonTags(season);
    var body = rows.map(function (r) {
      var z = zones[r.id] || '';
      return '<tr data-id="' + r.id + '" class="' + (z ? 'z-' + z : '') + (o.mark && o.mark.indexOf(r.id) >= 0 ? ' mark' : '') + (r.id === UI.fav() ? ' fav' : '') + '">' +
        '<td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + UI.tagsHtml(tags[r.id]) + '</td>' +
        '<td>' + r.sp + '</td><td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td>' +
        '<td>' + r.tg + ':' + r.gt + '</td><td>' + FR.signed(r.tg - r.gt) + '</td><td class="pts">' + r.pkt + '</td>' +
        (o.form ? '<td class="l formc">' + UI.form(r.form) + '</td>' : '') +
        (o.rep ? '<td class="muted">' + FR.fmt(rep[r.id]) + '</td>' : '') + '</tr>';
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
    var hw = o.winner && o.winner === o.h, aw = o.winner && o.winner === o.a, fav = UI.fav(), mk = o.marks || {}, eg = o.edge || {};
    var clubOf = function (id) { return o.lines && o.lines[id] ? UI.clubLines(id, o.lines[id]) : o.noState ? UI.club(id) : UI.clubSub(id); };
    return '<div class="game' + (o.hg != null ? ' done' : '') + (fav && (o.h === fav || o.a === fav) ? ' fav' : '') + '" data-h="' + o.h + '" data-a="' + o.a + '">' +
      '<span class="home' + (hw ? ' winner' : aw ? ' loser' : '') + (eg[o.h] ? ' has-edge' : '') + '">' + (eg[o.h] ? '<span class="edge">' + eg[o.h] + '</span>' : '') + (mk[o.h] || '') + clubOf(o.h) + '</span>' +
      '<span class="res">' + UI.scoreBox(o.key, o.hg, o.ag, o.editable, '', { hin: o.hin, km: o.neutral ? null : FR.km(o.h, o.a), top: o.flag, bottom: o.bottom }) + '</span>' +
      '<span class="away' + (aw ? ' winner' : hw ? ' loser' : '') + (eg[o.a] ? ' has-edge' : '') + '">' + clubOf(o.a) + (mk[o.a] || '') + (eg[o.a] ? '<span class="edge">' + eg[o.a] + '</span>' : '') + (o.tag ? ' <span class="tag">' + esc(o.tag) + '</span>' : '') + '</span>' +
      (o.extra || '') + '</div>';
  };
  // Spiele nach Anstoßzeit gruppieren; die Zeit steht mittig als Kopf über dem ersten Spiel, die Farbe zeigt die Art
  // (golden Topspiel, blau regional, orange alle gleichzeitig). items: [{wd, time, kind, html}]
  var KIND = { top: 'Topspiel', reg: 'Regional', konf: 'Konferenz', gleich: 'alle gleichzeitig', offen: 'noch nicht angesetzt' };
  UI.slotList = function (items) {
    var out = '', last = null;
    items.slice().sort(function (a, b) { return FR.byKickoff(a, b) || a.n - b.n; }).forEach(function (it) {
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
  UI.pairing = function (h, a, score, o) {
    o = o || {};
    return '<span class="pairing"><span class="ph">' + UI.club(h, o) + '</span><span class="pc"><b>' + esc(score) + '</b>' + (o.extra ? '<small>' + esc(o.extra) + '</small>' : '') + '</span><span class="pa">' + UI.club(a, o) + '</span></span>';
  };

  // Ergebnis teilen: "1:1, 4:3 i.E." -> groß "1:1", klein "4:3 i.E."
  // Klein darunter nur das Entscheidende: "n.V." oder "4:3 i.E." (bzw. "Wdh. 1:0")
  UI.splitScore = function (score) {
    var m = /^(\S+?),?\s+(.*)$/.exec(score || '');
    return m ? [m[1], m[2].replace(/^n\.V\.,\s*/, '')] : [score || '', ''];
  };
  // Paarung aus der realen Historie: Name Wappen 3:2 Wappen Name, Vereine ohne Platz im Rechner nur mit Namen
  UI.realPairing = function (hName, hId, aName, aId, score) {
    var sc = UI.splitScore(score);
    return '<span class="pairing"><span class="ph">' + UI.realClub(hName, hId) + '</span><span class="pc"><b>' + esc(sc[0]) + '</b>' + (sc[1] ? '<small>' + esc(sc[1]) + '</small>' : '') + '</span><span class="pa">' + UI.realClub(aName, aId) + '</span></span>';
  };
  // Endspiel in den Siegerlisten: Liga der Saison klein außen am Namen; im DFB-Pokal das Bundesland unter dem Namen
  // und die Liga in der Farbe des Topfs, im Landespokal ohne Bundesland
  UI.finalPairing = function (w) {
    var sc = UI.splitScore(FR.cupScoreFor(w.tie, w.id));
    if (!w.season || !w.cup) return UI.pairing(w.id, w.fin, sc[0], { extra: sc[1] });
    var dfb = w.cup.key === 'dfb', pots = UI.potOf ? UI.potOf(w.season, w.cup) : null;
    var side = function (id, home) {
      var lg = UI.leagueLabel(w.season, id, pots);
      return '<span class="' + (home ? 'ph' : 'pa') + ' lgside">' + UI.clubLines(id, dfb ? [esc(FR.team(id).bl || ''), lg] : [lg]) + '</span>';
    };
    return '<span class="pairing">' + side(w.id, true) + '<span class="pc"><b>' + esc(sc[0]) + '</b>' + (sc[1] ? '<small>' + esc(sc[1]) + '</small>' : '') + '</span>' + side(w.fin, false) + '</span>';
  };
  // Liga eines Vereins in einer Saison, klein; im DFB-Pokal dunkelblau (Profitopf) oder orange (Amateurtopf)
  UI.leagueLabel = function (season, id, pots) {
    var lid = FR.leagueOf(season, id), name = lid ? FR.L[lid].name : 'Amateurliga';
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

  // Eingabedialog (eine Zeile Text)
  UI.prompt = function (title, label, value, okLabel, cb) {
    var back = document.createElement('div');
    back.className = 'dialog-back';
    back.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3>' +
      '<label class="dlg-field"><span>' + esc(label) + '</span><input class="field" maxlength="40" value="' + esc(value || '') + '"></label>' +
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

  var MAIN = [['start', 'Start'], ['runde', 'Spielrunde'], ['liga', 'Ligen'], ['pokal', 'Pokale'], ['vereine', 'Vereine'],
    ['archiv', 'Archiv'], ['ansehen', 'Ansehen'], ['abschluss', 'Saisonabschluss']];

  function headerHTML(route) {
    var cur = FR.current(FR.state);
    var done = cur.status === 'done';
    var nav = MAIN.map(function (m) {
      var on = route[0] === m[0] || (m[0] === 'vereine' && route[0] === 'verein');
      var href = m[0] === 'liga' ? '#/liga/' + (UI.lastLeague || 'BL') : m[0] === 'pokal' ? '#/pokal/' + encodeURIComponent(UI.lastCup || 'dfb') : '#/' + m[0];
      // Saisonabschluss: immer da, hervorgehoben, sobald alles gespielt ist
      return '<a href="' + href + '" class="' + (on ? 'on' : '') + (m[0] === 'abschluss' && done ? ' attn' : '') + '"' + (m[0] === 'abschluss' && done ? ' title="Alle Spiele sind gespielt"' : '') + '>' + m[1] + '</a>';
    }).join('');
    var opts = FR.state.seasons.map(function (s, i) {
      var sel = UI.viewSeason() === s ? ' selected' : '';
      return '<option value="' + i + '"' + sel + '>' + s.name + (i === FR.state.seasons.length - 1 ? ' (aktuell)' : '') + '</option>';
    }).reverse().join('');
    var sub = '';
    if (route[0] === 'liga') {
      sub = FR.LEAGUES.map(function (l) { return '<a href="#/liga/' + l.id + '/' + (route[2] || 'tabelle') + '" class="' + (route[1] === l.id ? 'on' : '') + '">' + esc(l.name) + '</a>'; }).join('');
    } else if (route[0] === 'pokal') {
      var s = UI.viewSeason();
      sub = '<a href="#/pokal/dfb" class="' + (route[1] === 'dfb' || !route[1] ? 'on' : '') + '">DFB-Pokal</a><span class="sep"></span>' +
        FR.STATES.filter(function (st) { return s.cups.land && s.cups.land[st]; }).map(function (st) {
          return '<a href="#/pokal/' + encodeURIComponent(st) + '" class="' + (route[1] === st ? 'on' : '') + '">' + esc(st) + '</a>';
        }).join('');
    }
    var slot = UI.slots && UI.slots.length > 1 && UI.slotName ? '<span class="brand-slot">' + esc(UI.slotName()) + '</span>' : '';
    return '<div class="top-row"><a class="brand" href="#/menu" title="Menü"><span class="brand-mark"></span>Fußballrechner' + slot + '</a>' +
      '<nav class="mainnav">' + nav + '</nav>' +
      '<div class="top-tools">' + topButtons() + '<select class="season-pick" data-act-change="season" aria-label="Saison ansehen">' + opts + '</select>' +
      '<span class="save-dot" id="saveDot">gespeichert</span></div></div>' +
      (sub ? '<nav class="subnav">' + sub + '</nav>' : '');
  }

  // Kopfleiste: alle offenen Spiele simulieren, in die neue Saison (erst wenn alles gespielt ist)
  function topButtons() {
    var cur = FR.current(FR.state), done = FR.progress(cur).done;
    return '<button class="top-btn" data-act="simAll"' + (done ? ' disabled title="Alle Spiele sind gespielt"' : '') + '>Alle Spiele simulieren</button>' +
      '<button class="top-btn pri" data-act="toNext"' + (done ? '' : ' disabled title="Geht erst, wenn alle Spiele gespielt sind"') + '>In die neue Saison</button>';
  }
  UI.render = function () {
    var route = UI.route();
    // Einstellungen gibt es nur noch im Hauptmenü
    if (route[0] === 'einstellungen' && globalThis.history) { history.replaceState(null, '', '#/menu/einstellungen'); route = UI.route(); }
    if (route[0] === 'liga' && route[1]) UI.lastLeague = route[1];
    if (route[0] === 'pokal' && route[1]) UI.lastCup = route[1];
    var page = UI.pages[route[0] === 'verein' ? 'verein' : route[0]] || UI.pages.start;
    var main = document.getElementById('main');
    var menu = route[0] === 'menu';
    document.body.classList.toggle('menu-mode', menu);
    if (!menu) { UI.menuFresh = false; if (UI.lastPage && location.hash) UI.lastPage(location.hash); }
    var html;
    try { html = page(route); }
    catch (e) { console.error(e); html = '<div class="card"><div class="empty">Diese Seite konnte nicht angezeigt werden: ' + esc(e.message) + '</div></div>'; }
    document.getElementById('top').innerHTML = headerHTML(route);
    main.innerHTML = html;
    if (UI.applySorts) UI.applySorts();
    if (UI.dashLayout) UI.dashLayout();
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
  UI.actions = {};
  UI.actions.simAll = function () {
    var cur = FR.current(FR.state);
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
  UI.actions.toNext = function () {
    var cur = FR.current(FR.state);
    if (!FR.progress(cur).done) { UI.toast('Erst wenn alle Spiele gespielt sind'); return; }
    if (!FR.transitionPlan(cur).complete) {
      var open = FR.openPicks(cur), next = FR.seasonName(cur.year + 1);
      if (!open) { UI.go('#/abschluss'); UI.toast('Bei den Aufsteigern aus der Amateurliga stimmt die Zahl nicht'); return; }
      UI.confirm('Saison ' + next + ' starten?', (open === 1 ? 'Ein Aufsteiger' : open + ' Aufsteiger') + ' aus der Amateurliga ' + (open === 1 ? 'ist' : 'sind') + ' noch nicht gewählt. Die freien Plätze werden mit den Vereinen mit dem meisten Ansehen aufgefüllt. Selbst wählen kannst du im Saisonabschluss.',
        'Auffüllen und starten', function () { FR.fillPicks(cur); UI.startNextSeason(); }, function () {});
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
  // key: 'C|pokal|runde|spiel' oder 'R|liga|1' (Rückspiel der Relegation)
  function koTarget(key) {
    var p = key.split('|'), season = FR.current(FR.state);
    if (p[0] === 'R') {
      var tie = season.relegation[p[1]], x = tie.ext || {}, l2 = tie.legs[1];
      return { h: l2[0], a: l2[1], nv: !!x.nv, ph: x.ph, pa: x.pa, level: FR.tieNeedsExtra(tie), played: FR.played(l2),
        flag: function (v) { FR.setRelegationFlag(season, p[1], v); }, pens: function (ph, pa) { FR.setRelegationPens(season, p[1], ph, pa); } };
    }
    var t = FR.cupByKey(season, p[1]).rounds[+p[2]].ties[+p[3]];
    return { h: t.h, a: t.a, nv: !!t.nv, ph: t.ph, pa: t.pa, level: t.hg != null && t.ag != null && t.hg === t.ag, played: t.hg != null && t.ag != null,
      flag: function (v) { FR.setCupFlag(season, p[1], +p[2], +p[3], v); }, pens: function (ph, pa) { FR.setCupPens(season, p[1], +p[2], +p[3], ph, pa); } };
  }
  // Schalter über dem Ergebnis: n.V. (an/aus); bei Gleichstand i.E. (öffnet das Elfmeterschießen)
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
    back.innerHTML = '<div class="dialog pen" role="dialog" aria-modal="true" aria-label="Elfmeterschießen"><h3>Elfmeterschießen</h3>' +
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
    var onKey = function (e) { if (e.key === 'Escape') close(); else if (e.key === 'Enter') { e.preventDefault(); apply(); } };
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
    inH.focus();
  };

  UI.bind = function () {
    document.addEventListener('input', function (e) {
      var el = e.target;
      var f = el.getAttribute && el.getAttribute('data-filter');
      if (f && UI.filters[f]) UI.filters[f](el);
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = UI.actions[b.getAttribute('data-act')];
      if (act) { e.preventDefault(); act(b, e); }
    });
    document.addEventListener('change', function (e) {
      var el = e.target;
      var a = el.getAttribute('data-act-change');
      if (a && UI.actions[a]) UI.actions[a](el, e);
      var nav = el.getAttribute('data-nav');
      if (nav != null) UI.go(el.value);
    });
    window.addEventListener('hashchange', function () { UI.render(); window.scrollTo(0, 0); });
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
  UI.filters = {};
  UI.actions.season = function (el) { UI.viewIdx = +el.value; UI.render(); };
})(globalThis.FR = globalThis.FR || {});
