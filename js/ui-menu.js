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

  function mainMenu() {
    var cur = FR.current(FR.state), W = UI.weekPlan(cur), i = UI.currentRound(cur);
    var where = i < 0 ? 'Saison beendet' : UI.roundLabel(cur, W[i]);
    var fav = UI.fav();
    var n = (UI.slots || []).length;
    return '<div class="menu-screen"><div class="menu-layout">' +
      '<div class="menu-brand"><span class="brand-mark"></span><h1>Fußballrechner</h1></div>' +
      '<div class="menu-cols"><div class="menu-box">' +
      '<a class="menu-continue" href="' + esc(UI.lastPage()) + '"><span class="mc-k">Fortsetzen</span>' +
        '<span class="mc-name">' + esc(UI.slotName()) + '</span>' +
        '<span class="mc-info">Saison ' + esc(cur.name) + ' · ' + esc(where) + '</span>' +
        (fav ? '<span class="mc-fav">' + UI.crest(fav) + esc(FR.nameOf(fav)) + '</span>' : '') + '</a>' +
      '<div class="menu-list">' +
        '<button class="menu-item" data-act="menuNew">Neues Spiel<small>Neue Fußballwelt als eigener Spielstand</small></button>' +
        '<a class="menu-item" href="#/menu/staende">Spielstände<small>' + (n > 1 ? n + ' gespeichert' : 'Laden, umbenennen, löschen') + '</small></a>' +
        '<a class="menu-item" href="#/einstellungen">Einstellungen<small>Sicherungen, Datei, Anzeige</small></a>' +
        (UI.installEvt ? '<button class="menu-item" data-act="install">Als App installieren<small>Eigenes Fenster, Symbol in der Taskleiste</small></button>' : '') +
      '</div>' + (appVersion() ? '<div class="menu-ver">Windows-App ' + esc(appVersion()) + (appStand() ? ' · Stand ' + esc(appStand()) : '') + '</div>' : '') + '</div>' +
      newsPanel() + '</div></div></div>';
  }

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
  function newsDate(e) {
    var p = e.d.split('-');
    return p[2] + '.' + p[1] + '.' + p[0] + ' · ' + e.t + ' Uhr';
  }
  function newsEntries(list) {
    var seen = newsSeen();
    return list.map(function (e) {
      return '<div class="news-e"><div class="news-h"><b>' + esc(newsDate(e)) + '</b>' + (e.titel ? '<span>' + esc(e.titel) + '</span>' : '') +
        (newsKey(e) > seen ? '<span class="news-new">neu</span>' : '') + '</div>' +
        '<ul>' + e.punkte.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    }).join('');
  }
  function newsPanel() {
    var list = FR.CHANGELOG || [];
    if (!list.length) return '';
    return '<aside class="menu-news"><div class="news-top"><h2>Neu im Rechner</h2>' +
      (list.length > 3 ? '<a href="#/menu/neu">Alle Änderungen</a>' : '') + '</div>' + newsEntries(list.slice(0, 3)) + '</aside>';
  }
  function newsPage() {
    return '<div class="menu-screen"><div class="menu-box wide">' +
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
    return '<div class="menu-screen"><div class="menu-box wide">' +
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
