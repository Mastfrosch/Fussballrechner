/* Fußballrechner – Startbildschirm: Fortsetzen, Neues Spiel, Spielstände, Einstellungen, als App installieren, Neuigkeiten. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;
  var LAST = 'fussballrechner-letzte-seite';

  // Zuletzt besuchte Seite (für „Fortsetzen“)
  UI.lastPage = function (h) {
    try {
      if (h) localStorage.setItem(LAST, h);
      return localStorage.getItem(LAST) || '#/start';
    } catch (e) { return '#/start'; }
  };
  // Liste der Spielstände nachladen, sobald das Menü gezeigt wird
  UI.refreshSlots = function () {
    return FR.slotList().then(function (l) {
      UI.slots = l;
      if (globalThis.location && UI.route()[0] === 'menu') UI.render();
    });
  };
  UI.slotName = function () {
    var e = (UI.slots || []).filter(function (x) { return x.id === FR.slot; })[0];
    return e ? e.name : 'Mein Spielstand';
  };
  function when(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  }

  UI.pages.menu = function (route) {
    if (!UI.menuFresh) { UI.menuFresh = true; UI.refreshSlots(); }
    return route[1] === 'staende' ? slotsPage() : route[1] === 'neu' ? newsPage() : mainMenu();
  };

  // Hauptmenü im Stil der Fußball-Manager um 2013: Vereinsfarben im Hintergrund, großes Wappen,
  // Fenster mit dunkler Titelleiste, Handy mit den Neuigkeiten, Leiste unten
  var COLOR = 'fussballrechner-menue-farbe';
  var ICON = {
    play: '<path d="M9 6l10 6-10 6z"/>',
    neu: '<path d="M12 5v14M5 12h14" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
    staende: '<path d="M5 7h14M5 12h14M5 17h9" stroke-width="2.4" stroke-linecap="round" fill="none"/>',
    einst: '<circle cx="12" cy="12" r="3.2" fill="none" stroke-width="2.4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M6 18l2.1-2.1M15.9 8.1L18 6" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    install: '<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5M5 19h14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  };
  function icon(k) { return '<span class="fm-ic"><svg viewBox="0 0 24 24" fill="#fff" stroke="#fff">' + ICON[k] + '</svg></span>'; }
  function fmTop(cur) {
    return '<div class="fm-top"><span class="brand-mark"></span><b>Fußballrechner</b><span class="fm-top-sub">Saison ' + esc(cur.name) + '</span></div>';
  }
  UI.menuTop = function () { return fmTop(FR.current(FR.state)); };
  function mainMenu() {
    var cur = FR.current(FR.state), W = UI.weekPlan(cur), i = UI.currentRound(cur);
    var where = i < 0 ? 'Saison beendet' : UI.roundLabel(cur, W[i]);
    var fav = UI.fav();
    var n = (UI.slots || []).length;
    clubColor(fav);
    var row = function (open, ic, label, sub) { return open + icon(ic) + '<span class="mi"><b>' + label + '</b><small>' + sub + '</small></span>'; };
    var lid = fav && FR.leagueOf(cur, fav);
    var head = fav ? '<div class="fm-head">' + UI.crest(fav) + '<span><b>' + esc(FR.nameOf(fav)) + '</b><small>' + esc(lid ? FR.L[lid].name : 'Amateurliga') + ' · Saison ' + esc(cur.name) + '</small></span></div>'
      : '<div class="fm-head"><span class="brand-mark"></span><span><b>' + esc(UI.slotName()) + '</b><small>Saison ' + esc(cur.name) + '</small></span></div>';
    return '<div class="menu-screen fm">' + fmTop(cur) + '<div class="fm-stage">' +
      '<div class="fm-badge">' + (fav ? UI.crest(fav) : '<span class="brand-mark"></span>') + '</div>' +
      '<div class="fm-win"><div class="fm-title">Hauptmenü</div>' + head + '<div class="fm-body">' +
        row('<a class="menu-continue" href="' + esc(UI.lastPage()) + '">', 'play', 'Fortsetzen', esc(UI.slotName()) + ' · ' + esc(where)) + '</a>' +
        row('<button class="menu-item" data-act="menuNew">', 'neu', 'Neues Spiel', 'Neue Fußballwelt als eigener Spielstand') + '</button>' +
        row('<a class="menu-item" href="#/menu/staende">', 'staende', 'Spielstände', n > 1 ? n + ' gespeichert' : 'Laden, umbenennen, löschen') + '</a>' +
        row('<a class="menu-item" href="#/einstellungen">', 'einst', 'Einstellungen', 'Sicherungen, Datei, Anzeige') + '</a>' +
        (UI.installEvt ? row('<button class="menu-item" data-act="install">', 'install', 'Als App installieren', 'Eigenes Fenster, Symbol in der Taskleiste') + '</button>' : '') +
      '</div><div class="fm-foot">' + (appVersion() ? 'Windows-App ' + esc(appVersion()) + (appStand() ? ' · Stand ' + esc(appStand()) : '') : 'Fußballrechner · eigene Fußballwelt') + '</div></div>' +
      '<div class="fm-phone"><div class="fm-screen">' + newsPanel() + '</div></div>' +
      '</div>' + ticker(cur, fav) + '</div>';
  }

  // Farbe fürs Farbfeld in den Einstellungen (#rrggbb)
  UI.menuColorHex = function () {
    var c = FR.state.settings.menuColor;
    if (!c) { try { c = localStorage.getItem(COLOR); } catch (e) { c = null; } }
    var m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(c || '');
    if (m) return '#' + [m[1], m[2], m[3]].map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('');
    return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#16365c';
  };
  UI.actions.menuColor = function (el) {
    FR.state.settings.menuColor = el.value; FR.save(); UI.clubColorFor = null;
    setColor(el.value); UI.render(); UI.toast('Farbe fürs Hauptmenü gespeichert');
  };
  UI.actions.menuColorAuto = function () {
    delete FR.state.settings.menuColor; FR.save(); UI.clubColorFor = null;
    clubColor(UI.fav()); UI.render(); UI.toast('Farbe kommt wieder aus dem Wappen');
  };
  // Vereinsfarbe aus dem Wappen (häufigste kräftige Farbe), gemerkt für den nächsten Start
  function setColor(c) {
    document.documentElement.style.setProperty('--club', c);
    try { localStorage.setItem(COLOR, c); } catch (e) { /* egal */ }
  }
  function clubColor(id) {
    if (!globalThis.document) return;
    var own = FR.state.settings.menuColor;
    if (own) { if (UI.clubColorFor !== 'own:' + own) { UI.clubColorFor = 'own:' + own; setColor(own); } return; }
    var t = id && FR.team(id);
    if (!t || !t.crest) { setColor('#16365c'); return; }
    if (UI.clubColorFor === id) return;
    UI.clubColorFor = id;
    var img = new Image();
    img.onload = function () {
      try {
        var cv = document.createElement('canvas'); cv.width = cv.height = 40;
        var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, 40, 40);
        var d = cx.getImageData(0, 0, 40, 40).data, bins = {}, best = null;
        for (var k = 0; k < d.length; k += 4) {
          if (d[k + 3] < 200) continue;
          var r = d[k], g = d[k + 1], b = d[k + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
          if (mx - mn < 60 || mx < 60) continue; // grau, weiß, schwarz
          var key = (r >> 5) + '-' + (g >> 5) + '-' + (b >> 5);
          var e = bins[key] || (bins[key] = { n: 0, r: 0, g: 0, b: 0 });
          e.n++; e.r += r; e.g += g; e.b += b;
        }
        Object.keys(bins).forEach(function (k2) { if (!best || bins[k2].n > best.n) best = bins[k2]; });
        if (!best || best.n < 20) { setColor('#2a3440'); return; } // Wappen ohne Farbe: dunkles Grau
        // etwas abdunkeln, damit weiße Schrift gut lesbar bleibt
        var f = function (v) { return Math.round(v / best.n * 0.72); };
        setColor('rgb(' + f(best.r) + ',' + f(best.g) + ',' + f(best.b) + ')');
      } catch (e) { /* egal */ }
    };
    img.src = t.crest;
  }

  // Laufband unten: Tabellenführer, Pokal, Mein Verein, Neuestes
  function ticker(cur, fav) {
    var items = [];
    try {
      FR.LEAGUES.slice(0, 3).forEach(function (l) {
        var c = FR.leagueCount(cur, l.id);
        if (!c.played) { items.push(l.name + ': der erste Spieltag steht an'); return; }
        var t = FR.table(cur, l.id), top = t[0];
        items.push(l.name + (c.played === c.total ? ': Meister ' : ': Tabellenführer ') + FR.nameOf(top.id) + ' (' + top.pkt + ' Pkt.)');
      });
      var dfb = cur.cups && cur.cups.dfb;
      if (dfb && dfb.rounds && dfb.rounds.length) {
        var r = dfb.rounds[dfb.rounds.length - 1], last = dfb.rounds.length === dfb.names.length;
        var open = r.ties.filter(function (t) { return !FR.cupWinner(t); }).length;
        if (last && !open && r.ties.length === 1) items.push('DFB-Pokal: ' + FR.nameOf(FR.cupWinner(r.ties[0])) + ' holt den Pokal');
        else items.push('DFB-Pokal: ' + dfb.names[dfb.rounds.length - 1] + (open ? ', ' + open + (open === 1 ? ' Spiel offen' : ' Spiele offen') : ' gespielt'));
      }
      if (fav) {
        var lid = FR.leagueOf(cur, fav);
        if (lid) {
          var pos = FR.table(cur, lid).map(function (x) { return x.id; }).indexOf(fav) + 1;
          items.push(FR.nameOf(fav) + ': Platz ' + pos + ' in der ' + FR.L[lid].name);
        }
      }
      var news = (FR.CHANGELOG || [])[0];
      if (news && news.punkte.length) items.push('Neu im Rechner: ' + news.punkte[0]);
    } catch (e) { /* Ticker darf das Menü nie stören */ }
    if (!items.length) return '';
    var run = items.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('<i>+++</i>');
    var secs = Math.max(20, Math.round(items.join('').length * 0.22));
    return '<div class="menu-ticker" aria-hidden="true"><span class="tk-label">Aktuell</span><div class="tk-track"><div class="tk-run" style="animation-duration:' + secs + 's">' +
      run + '<i>+++</i>' + run + '<i>+++</i></div></div></div>';
  }

  // Pfeiltasten hoch/runter wählen im Menü, Enter öffnet
  globalThis.document && document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if (!document.body.classList.contains('menu-mode') || document.querySelector('.dialog-back')) return;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
    var list = Array.prototype.slice.call(document.querySelectorAll('.menu-screen .menu-continue, .menu-screen .menu-item'));
    if (!list.length) return;
    var k = list.indexOf(document.activeElement);
    k = k < 0 ? (e.key === 'ArrowDown' ? 0 : list.length - 1) : (k + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    list[k].focus();
    e.preventDefault();
  });

  // ---------- Neuigkeiten ----------
  // „neu“ steht an allen Einträgen seit dem letzten Öffnen des Menüs (bleibt für diese Sitzung sichtbar)
  var SEEN = 'fussballrechner-neu-gesehen';
  var newsKey = function (e) { return e.d + ' ' + e.t; };
  var seenAtLoad;
  function newsSeen() {
    var list = FR.CHANGELOG || [];
    if (seenAtLoad === undefined) {
      try { seenAtLoad = localStorage.getItem(SEEN); } catch (e) { seenAtLoad = null; }
      // beim allerersten Mal nur den neuesten Eintrag hervorheben
      if (seenAtLoad == null && list.length > 1) seenAtLoad = newsKey(list[1]);
      try { if (list.length) localStorage.setItem(SEEN, newsKey(list[0])); } catch (e) { /* egal */ }
    }
    return seenAtLoad || '';
  }
  function newsDate(e, short) {
    var p = e.d.split('-');
    return short ? p[2] + '.' + p[1] + '. · ' + e.t : p[2] + '.' + p[1] + '.' + p[0] + ' · ' + e.t + ' Uhr';
  }
  function newsEntries(list, short) {
    var seen = newsSeen();
    return list.map(function (e) {
      return '<div class="news-e"><div class="news-h"><b>' + esc(newsDate(e, short)) + '</b>' + (e.titel ? '<span>' + esc(e.titel) + '</span>' : '') +
        (newsKey(e) > seen ? '<span class="news-new">neu</span>' : '') + '</div>' +
        '<ul>' + e.punkte.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
  }
  function newsPanel() {
    var list = FR.CHANGELOG || [];
    if (!list.length) return '';
    return '<aside class="menu-news"><div class="news-top"><h2>Neu im Rechner</h2>' +
      (list.length > 3 ? '<a href="#/menu/neu">Alle Änderungen</a>' : '') + '</div>' + newsEntries(list.slice(0, 3), true) + '</aside>';
  }
  function newsPage() {
    return '<div class="menu-screen fm-sub">' + UI.menuTop() + '<div class="menu-box wide">' +
      '<div class="menu-head"><a class="btn menu-back" href="#/menu">‹ Menü</a><h2>Alle Änderungen</h2></div>' +
      '<div class="menu-news all">' + newsEntries(FR.CHANGELOG || []) + '</div></div></div>';
  }

  // Versionsnummer der Windows-App (steht in der Kennung des Fensters)
  function appVersion() {
    var m = /FussballrechnerApp\/([\d.]+)/.exec((globalThis.navigator && navigator.userAgent) || '');
    return m ? m[1] : '';
  }

  // Stand der Dateien (aus files.json, Version = Datum und Uhrzeit des Hochladens)
  function appStand() {
    if (UI.appStand === undefined && globalThis.fetch) {
      UI.appStand = '';
      fetch('files.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var v = String(j.version || '');
        if (v.length < 12) return;
        UI.appStand = v.slice(6, 8) + '.' + v.slice(4, 6) + '.' + v.slice(0, 4) + ', ' + v.slice(8, 10) + ':' + v.slice(10, 12) + ' Uhr';
        if (UI.route()[0] === 'menu') UI.render();
      }).catch(function () {});
    }
    return UI.appStand || '';
  }

  function slotsPage() {
    var list = (UI.slots || []).slice().sort(function (a, b) {
      return (b.id === FR.slot) - (a.id === FR.slot) || String(b.updated).localeCompare(String(a.updated));
    });
    var rows = list.map(function (x) {
      var on = x.id === FR.slot;
      return '<div class="slot' + (on ? ' on' : '') + '"><div class="slot-main"><div><b>' + esc(x.name) + '</b>' + (on ? ' <span class="slot-tag">geladen</span>' : '') + '</div>' +
        '<span class="muted">Saison ' + esc(x.season || '') + ' · ' + (x.seasons || 1) + (x.seasons === 1 ? ' Saison' : ' Saisons') + (x.updated ? ' · zuletzt ' + when(x.updated) : '') + '</span></div>' +
        '<div class="slot-btns">' + (on ? '<a class="btn pri" href="' + esc(UI.lastPage()) + '">Fortsetzen</a>' : '<button class="btn pri" data-act="slotLoad" data-id="' + esc(x.id) + '">Laden</button>') +
        '<button class="btn" data-act="slotRename" data-id="' + esc(x.id) + '">Umbenennen</button>' +
        (on ? '' : '<button class="btn danger" data-act="slotDelete" data-id="' + esc(x.id) + '">Löschen</button>') + '</div></div>';
    }).join('');
    return '<div class="menu-screen fm-sub">' + UI.menuTop() + '<div class="menu-box wide">' +
      '<div class="menu-head"><a class="btn menu-back" href="#/menu">‹ Menü</a><h2>Spielstände</h2></div>' +
      '<div class="slot-list">' + (rows || '<div class="empty">Lade…</div>') + '</div>' +
      '<div class="menu-actions"><button class="btn pri" data-act="menuNew">Neues Spiel</button><button class="btn" data-act="slotImport">Datei als neuen Spielstand laden</button></div>' +
      '</div></div>';
  }

  function afterSwitch(msg) {
    UI.viewIdx = null; UI.opts = {}; UI.backupList = null; UI.slots = null; UI.menuFresh = false;
    UI.lastPage('#/start');
    UI.go('#/start');
    UI.toast(msg);
  }
  function slotById(id) { return (UI.slots || []).filter(function (x) { return x.id === id; })[0] || {}; }

  UI.actions.menuNew = function () {
    UI.prompt('Neues Spiel', 'Name des Spielstands', 'Spielstand ' + ((UI.slots || []).length + 1), 'Anlegen', function (name) {
      FR.newSlot(name).then(function () { afterSwitch('Neuer Spielstand „' + name + '“ angelegt'); })
        .catch(function (e) { UI.toast(e.message || 'Anlegen fehlgeschlagen'); });
    });
  };
  UI.actions.slotLoad = function (b) {
    var x = slotById(b.getAttribute('data-id'));
    FR.switchSlot(x.id).then(function () { afterSwitch('„' + x.name + '“ geladen'); })
      .catch(function (e) { UI.toast(e.message || 'Laden fehlgeschlagen'); });
  };
  UI.actions.slotRename = function (b) {
    var x = slotById(b.getAttribute('data-id'));
    UI.prompt('Spielstand umbenennen', 'Neuer Name', x.name, 'Umbenennen', function (name) {
      FR.renameSlot(x.id, name).then(UI.refreshSlots);
    });
  };
  UI.actions.slotDelete = function (b) {
    var x = slotById(b.getAttribute('data-id'));
    UI.confirm('Spielstand löschen?', '„' + x.name + '“ und seine Sicherungen werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.', 'Löschen', function () {
      FR.deleteSlot(x.id).then(function () { UI.toast('„' + x.name + '“ gelöscht'); return UI.refreshSlots(); })
        .catch(function (e) { UI.toast(e.message || 'Löschen fehlgeschlagen'); });
    });
  };
  UI.actions.slotImport = function () {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,.gz,application/json,application/gzip';
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      FR.importFile(f).then(function (st) {
        var def = f.name.replace(/\.(json|gz)+$/i, '').slice(0, 40) || 'Geladener Spielstand';
        UI.prompt('Als neuen Spielstand laden', 'Name des Spielstands', def, 'Laden', function (name) {
          FR.newSlot(name, st).then(function () { afterSwitch('„' + name + '“ geladen'); });
        });
      }).catch(function (e) { UI.toast(e.message || 'Datei nicht lesbar'); });
    };
    inp.click();
  };

  // Als App installieren (Chrome, Edge): der Browser bietet das an, wir zeigen den Knopf
  globalThis.addEventListener && globalThis.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    UI.installEvt = e;
    if (UI.route()[0] === 'menu') UI.render();
  });
  globalThis.addEventListener && globalThis.addEventListener('appinstalled', function () {
    UI.installEvt = null;
    UI.toast('Als App installiert');
    if (UI.route()[0] === 'menu') UI.render();
  });
  UI.actions.install = function () {
    var e = UI.installEvt;
    if (!e) return;
    e.prompt();
    e.userChoice.then(function () { UI.installEvt = null; UI.render(); });
  };
})(globalThis.FR = globalThis.FR || {});
