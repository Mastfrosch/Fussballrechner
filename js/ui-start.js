/* Fußballrechner – Startseite aus Kacheln, die man selbst anordnen kann.
   Jede Kachel hat eine Breite (¼, ⅓, ½, ⅔ oder ganz) und zeigt je nach Breite mehr oder weniger.
   Die Anordnung steht in den Einstellungen des Spielstands (settings.start). */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;

  var SIZES = [[3, '¼'], [4, '⅓'], [6, '½'], [8, '⅔'], [12, 'ganz']];
  var W = {}; // Kacheln: { title, def (Breite), render(season, size) }
  var DEFAULT = { order: ['kpi', 'ligen', 'chronik', 'dfb', 'ansehen', 'ruhm', 'land'],
    size: { kpi: 12, ligen: 8, chronik: 4, dfb: 8, ansehen: 12, ruhm: 12, land: 6 }, hidden: ['land'] };

  function layout() {
    var s = FR.state.settings.start, d = DEFAULT;
    if (!s || !Array.isArray(s.order)) s = { order: d.order.slice(), size: {}, hidden: d.hidden.slice() };
    var order = s.order.filter(function (id) { return W[id]; });
    d.order.forEach(function (id) { if (order.indexOf(id) < 0) { order.push(id); if ((s.hidden || []).indexOf(id) < 0 && d.hidden.indexOf(id) >= 0) (s.hidden = s.hidden || []).push(id); } });
    var size = {};
    order.forEach(function (id) { size[id] = (s.size && s.size[id]) || d.size[id] || 6; });
    return { order: order, size: size, hidden: (s.hidden || []).filter(function (id) { return W[id]; }) };
  }
  function store(l) { FR.state.settings.start = l; FR.save(); UI.render(); }

  // ---------- Seite ----------
  UI.pages.start = function () {
    var season = FR.current(FR.state), L = layout(), edit = !!UI.dashEdit;
    var banner = '';
    if (FR.canUndoSeason(FR.state)) banner = '<div class="banner"><div class="grow"><strong>Neue Saison ' + season.name + '</strong><br>Noch ist nichts eingetragen. Der Saisonwechsel lässt sich zurücknehmen.</div>' +
      '<button class="btn" data-act="undoSeason">Saisonwechsel zurücknehmen</button><a class="btn pri" href="#/runde">Zur Spielrunde</a></div>';
    var shown = L.order.filter(function (id) { return L.hidden.indexOf(id) < 0; });
    var bar = edit
      ? '<div class="dash-bar edit"><b>Startseite anpassen</b><span class="note">Kacheln ziehen oder mit ◀ ▶ verschieben, Breite wählen, mit ✕ ausblenden.</span><span class="grow"></span>' +
        L.hidden.map(function (id) { return '<button class="btn small" data-act="dashShow" data-w="' + id + '">+ ' + esc(W[id].title) + '</button>'; }).join('') +
        '<button class="btn small" data-act="dashReset">Standard</button><button class="btn small pri" data-act="dashEdit">Fertig</button></div>'
      : '<div class="dash-bar"><span class="grow"></span><button class="btn small" data-act="dashEdit">Startseite anpassen</button></div>';
    var tiles = shown.map(function (id) {
      var n = L.size[id], html;
      try { html = W[id].render(season, n); } catch (e) { console.error(e); html = card(W[id].title, '<div class="empty">Konnte nicht angezeigt werden.</div>'); }
      var tools = edit ? '<div class="w-tools"><span class="w-name">' + esc(W[id].title) + '</span><span class="seg">' + SIZES.map(function (s) {
        return '<button class="' + (s[0] === n ? 'on' : '') + '" data-act="dashSize" data-w="' + id + '" data-n="' + s[0] + '" title="Breite ' + s[1] + '">' + s[1] + '</button>'; }).join('') + '</span>' +
        '<button class="w-btn" data-act="dashMove" data-w="' + id + '" data-d="-1" title="Nach vorne">◀</button><button class="w-btn" data-act="dashMove" data-w="' + id + '" data-d="1" title="Nach hinten">▶</button>' +
        '<button class="w-btn" data-act="dashHide" data-w="' + id + '" title="Ausblenden">✕</button></div>' : '';
      return '<section class="w s' + n + '" data-w="' + id + '"' + (edit ? ' draggable="true"' : '') + '><div class="w-in">' + tools + html + '</div></section>';
    }).join('');
    var tools = FR.state.settings.tools ? '<div class="card" style="margin-top:16px"><div class="card-head"><h3>Testwerkzeuge</h3></div><div class="card-body inline">' +
      '<button class="btn" data-act="simSeason">Ganze Saison auswürfeln</button><button class="btn" data-act="simLeagues">Nur Ligen auswürfeln</button><button class="btn" data-act="simCups">Pokale auswürfeln</button>' +
      '<span class="note">Würfelt alle offenen Spiele zufällig aus, ohne Vereinsstärke. Nur zum Testen.</span></div></div>' : '';
    return banner + bar + '<div class="dash' + (edit ? ' editing' : '') + '">' + tiles + '</div>' + tools;
  };

  // Kacheln wie Mauerwerk: jede belegt so viele 4px-Zeilen, wie sie hoch ist
  var ROW = 4, GAP = 16;
  function spans(dash) {
    Array.prototype.forEach.call(dash.children, function (w) {
      var h = w.firstElementChild.offsetHeight;
      w.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil((h + GAP) / ROW));
    });
  }
  // Die Chronik füllt die Höhe der Kacheln neben ihr (Liste scrollt innen)
  function fitChronicle(dash) {
    var chron = dash.querySelector('.w[data-w="chronik"]'), feed = chron && chron.querySelector('.feed.chron');
    if (!feed || chron.offsetWidth > dash.offsetWidth * 0.75) return;
    var top = chron.offsetTop, l0 = chron.offsetLeft, r0 = l0 + chron.offsetWidth, bottom = top + chron.firstElementChild.offsetHeight, nb = 0;
    Array.prototype.forEach.call(dash.children, function (w) {
      if (w === chron) return;
      var l = w.offsetLeft, r = l + w.offsetWidth;
      if (r > l0 + 2 && l < r0 - 2) return; // liegt über oder unter der Chronik
      if (w.offsetTop >= top - 8 && w.offsetTop < bottom + 200) nb = Math.max(nb, w.offsetTop + w.firstElementChild.offsetHeight);
    });
    if (!nb) return;
    var mh = Math.max(240, feed.offsetHeight + nb - bottom);
    if (Math.abs(mh - feed.offsetHeight) > 2) { feed.style.maxHeight = mh + 'px'; spans(dash); }
  }
  UI.dashLayout = function () {
    if (!globalThis.document) return;
    var dash = document.querySelector('#main .dash');
    if (!dash) return;
    spans(dash);
    fitChronicle(dash);
    if (globalThis.ResizeObserver && !dash._ro) {
      var ro = dash._ro = new ResizeObserver(function () { requestAnimationFrame(UI.dashLayout); });
      Array.prototype.forEach.call(dash.children, function (w) { ro.observe(w.firstElementChild); });
    }
  };

  // ---------- Bearbeiten ----------
  UI.actions.dashEdit = function () { UI.dashEdit = !UI.dashEdit; UI.render(); };
  UI.actions.dashSize = function (b) { var l = layout(); l.size[b.getAttribute('data-w')] = +b.getAttribute('data-n'); store(l); };
  UI.actions.dashHide = function (b) { var l = layout(); l.hidden.push(b.getAttribute('data-w')); store(l); };
  UI.actions.dashShow = function (b) {
    var l = layout(), id = b.getAttribute('data-w');
    l.hidden = l.hidden.filter(function (x) { return x !== id; });
    l.order = l.order.filter(function (x) { return x !== id; }).concat([id]); // ans Ende
    store(l);
  };
  UI.actions.dashMove = function (b) {
    var l = layout(), id = b.getAttribute('data-w'), d = +b.getAttribute('data-d');
    var vis = l.order.filter(function (x) { return l.hidden.indexOf(x) < 0; });
    var i = vis.indexOf(id), j = i + d;
    if (j < 0 || j >= vis.length) return;
    var a = l.order.indexOf(vis[i]), c = l.order.indexOf(vis[j]);
    l.order[a] = vis[j]; l.order[c] = vis[i];
    store(l);
  };
  UI.actions.dashReset = function () { FR.state.settings.start = null; FR.save(); UI.render(); UI.toast('Startseite wie am Anfang'); };
  // Ziehen und ablegen: die gezogene Kachel kommt vor die, auf der sie losgelassen wird
  if (globalThis.document) {
    var dragId = null;
    document.addEventListener('dragstart', function (e) {
      var w = e.target.closest && e.target.closest('.dash.editing .w');
      if (!w) return;
      dragId = w.getAttribute('data-w');
      w.classList.add('dragging');
      try { e.dataTransfer.setData('text/plain', dragId); e.dataTransfer.effectAllowed = 'move'; } catch (x) { /* egal */ }
    });
    document.addEventListener('dragover', function (e) {
      var w = e.target.closest && e.target.closest('.dash.editing .w');
      if (!w || !dragId) return;
      e.preventDefault();
      Array.prototype.forEach.call(document.querySelectorAll('.dash .w.drop'), function (x) { if (x !== w) x.classList.remove('drop'); });
      if (w.getAttribute('data-w') !== dragId) w.classList.add('drop');
    });
    document.addEventListener('drop', function (e) {
      var w = e.target.closest && e.target.closest('.dash.editing .w');
      if (!w || !dragId) return;
      e.preventDefault();
      var to = w.getAttribute('data-w'), l = layout();
      if (to !== dragId) {
        l.order = l.order.filter(function (x) { return x !== dragId; });
        l.order.splice(l.order.indexOf(to), 0, dragId);
        dragId = null;
        store(l);
      }
    });
    document.addEventListener('dragend', function () {
      dragId = null;
      Array.prototype.forEach.call(document.querySelectorAll('.dash .w.dragging, .dash .w.drop'), function (x) { x.classList.remove('dragging', 'drop'); });
    });
    var rt = null;
    globalThis.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(UI.dashLayout, 80); });
  }

  // ---------- Kacheln ----------
  function card(title, body, right, cls) {
    return '<div class="card w-card' + (cls ? ' ' + cls : '') + '"><div class="card-head"><h3>' + title + '</h3><span class="grow"></span>' + (right || '') + '</div>' + body + '</div>';
  }

  W.kpi = { title: 'Saison', render: function (season, n) {
    var p = FR.progress(season), pct = p.leaguesTotal ? Math.round(100 * p.leagues / p.leaguesTotal) : 0;
    var items = [[season.name, 'Saison ' + FR.state.seasons.length + ' im Rechner'], [pct + ' %', 'Ligaspiele gespielt (' + FR.fmt(p.leagues) + ' von ' + FR.fmt(p.leaguesTotal) + ')'],
      [FR.fmt(p.cups.played), 'Pokalspiele entschieden (' + FR.fmt(p.cups.total) + ' angesetzt)'], [FR.fmt(FR.allMatches().length), 'Spiele insgesamt in deiner Fußballwelt']];
    if (n <= 4) return card('Saison', '<div class="card-body kpi-list">' + items.map(function (k) { return '<div><b>' + esc(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>'; }).join('') + '</div>');
    return '<div class="kpi c' + (n >= 12 ? 4 : 2) + '">' + items.map(function (k) { return '<div class="card"><b>' + esc(k[0]) + '</b><span>' + esc(k[1]) + '</span></div>'; }).join('') + '</div>';
  } };

  // Zonenfarbe einer Zeile: Meister der Bundesliga golden, sonst nur Aufsteiger grün und Relegation orange
  function zoneOf(r, zones, lid) {
    if (lid === 'BL') return r.pl === 1 ? 'gold' : '';
    var z = zones[r.id];
    return z === 'up' || z === 'rel' ? z : '';
  }
  W.ligen = { title: 'Ligen', render: function (season, n) {
    var compact = n <= 4, top = n >= 12 ? 4 : 3;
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

  W.chronik = { title: 'Chronik', render: function (season, n) { return UI.chronicleCard(season, 80); } };

  // Pokal-Kachel: Sieger groß, sonst Runde mit Fortschritt; breit auch die Vereine, die noch dabei sind
  function cupTile(season, cup, n, title, href) {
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
      body = '<div class="cup-round"><div class="cup-line"><b>' + esc(cup.names[ri]) + '</b><span class="muted">' + esc(UI.cupTiming(season, cup, ri)) + '</span><span class="grow"></span>' + draw + '</div>' +
        '<div class="cup-prog"><div class="bar"><i style="width:' + (100 * done / r.ties.length) + '%"></i></div><span>' + done + ' von ' + r.ties.length + ' entschieden</span></div></div>';
      if (n >= 6) {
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
    }
    return card(title, '<div class="card-body">' + body + '</div>', '<a class="btn small" href="' + href + '">Öffnen</a>', 'cup-card');
  }
  W.dfb = { title: 'DFB-Pokal', render: function (season, n) { return cupTile(season, season.cups.dfb, n, 'DFB-Pokal', '#/pokal/dfb'); } };

  W.land = { title: 'Landespokale', render: function (season, n) {
    var cups = FR.STATES.map(function (st) { return season.cups.land && season.cups.land[st]; }).filter(Boolean);
    var rows = cups.map(function (cup) {
      var champ = FR.cupChampion(cup), r = cup.rounds[cup.rounds.length - 1];
      var info = champ ? UI.crest(champ) + '<b>' + esc(FR.shortName(champ)) + '</b>'
        : r ? '<span class="muted">' + esc(cup.names[cup.rounds.length - 1]) + ' · ' + r.ties.filter(function (t) { return FR.cupWinner(t); }).length + '/' + r.ties.length + '</span>' : '<span class="muted">noch nicht ausgelost</span>';
      return '<a class="land-row" href="#/pokal/' + encodeURIComponent(cup.key) + '"><span>' + esc(cup.key) + '</span>' + info + '</a>';
    }).join('');
    return card('Landespokale', '<div class="card-body flush land-grid c' + (n >= 12 ? 4 : n >= 8 ? 3 : n >= 6 ? 2 : 1) + '">' + rows + '</div>');
  } };

  W.ansehen = { title: 'Ansehen', render: function (season, n) {
    var count = n >= 12 ? 50 : n >= 8 ? 40 : n >= 6 ? 30 : n >= 4 ? 20 : 15;
    var cols = n >= 12 ? 5 : n >= 8 ? 3 : n >= 6 ? 2 : 1;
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
  W.ruhm = { title: 'Ruhmeshalle', render: function (season, n) {
    var count = n >= 12 ? 50 : n >= 8 ? 40 : n >= 6 ? 30 : n >= 4 ? 20 : 15;
    var cols = n >= 12 ? 5 : n >= 8 ? 3 : n >= 6 ? 2 : 1;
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
    return card('Ruhmeshalle', '<div class="card-body flush">' + body + '<p class="note ruhm-note">Meister: Deutsche Meister seit 1903 und die Bundesliga, dazu DDR-Meister. Pokal: DFB- und FDGB-Pokal. LP: Landespokale, zählen nur bei Gleichstand.</p></div>',
      '<a class="btn small" href="#/archiv/titel">Alle Titel</a>');
  } };
})(globalThis.FR = globalThis.FR || {});
