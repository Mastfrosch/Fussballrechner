/* Fußballrechner – Hauptmenü: Fortsetzen, Speichern & Laden, Neues Spiel, Einstellungen, als App installieren, Neuigkeiten. */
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
  function when(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  }
  // Gespeicherte Stände und automatische Sicherungen nachladen, sobald das Menü gezeigt wird
  UI.refreshSaves = function () {
    return FR.listBackups().then(function (l) {
      UI.backupList = l;
      if (globalThis.location && UI.route()[0] === 'menu') UI.render();
    });
  };

  UI.pages.menu = function (route) {
    if (!UI.menuFresh || !UI.backupList) { UI.menuFresh = true; UI.refreshSaves(); }
    return route[1] === 'speichern' ? savePage() : route[1] === 'einstellungen' ? settingsPage() : route[1] === 'neu' ? newsPage() : mainMenu();
  };

  // Hauptmenü im Stil der Fußball-Manager um 2013: Vereinsfarben im Hintergrund, großes Wappen,
  // Fenster mit dunkler Titelleiste, Handy mit den Neuigkeiten, Leiste unten
  var COLOR = 'fussballrechner-menue-farbe';
  var ICON = {
    play: '<path d="M9 6l10 6-10 6z"/>',
    neu: '<path d="M12 5v14M5 12h14" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
    save: '<path d="M5 4h11l3 3v13H5z" fill="none" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 4h7v5H8zM8 14h8v6H8z" stroke="none"/>',
    einst: '<circle cx="12" cy="12" r="3.2" fill="none" stroke-width="2.4"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M6 18l2.1-2.1M15.9 8.1L18 6" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    install: '<path d="M12 4v10M7.5 9.5L12 14l4.5-4.5M5 19h14" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
  };
  function icon(k) { return '<span class="fm-ic"><svg viewBox="0 0 24 24" fill="#fff" stroke="#fff">' + ICON[k] + '</svg></span>'; }
  function fmTop(cur) {
    return '<div class="fm-top"><span class="brand-mark"></span><b>Fußballrechner</b><span class="fm-top-sub">Saison ' + esc(cur.name) + '</span></div>';
  }
  function whereNow(cur) {
    var W = UI.weekPlan(cur), i = UI.currentRound(cur);
    return i < 0 ? 'Saison beendet' : UI.roundLabel(cur, W[i]);
  }
  function manual() { return (UI.backupList || []).filter(function (m) { return m.manual; }); }
  function mainMenu() {
    var cur = FR.current(FR.state);
    var fav = UI.fav();
    clubColor(fav);
    var saves = manual();
    var row = function (open, ic, label, sub) { return open + icon(ic) + '<span class="mi"><b>' + label + '</b><small>' + sub + '</small></span>'; };
    var lid = fav && FR.leagueOf(cur, fav);
    var head = fav ? '<div class="fm-head">' + UI.crest(fav) + '<span><b>' + esc(FR.nameOf(fav)) + '</b><small>' + esc(lid ? FR.L[lid].name : 'Amateurliga') + ' · Saison ' + esc(cur.name) + '</small></span></div>'
      : '<div class="fm-head"><span class="brand-mark"></span><span><b>Meine Fußballwelt</b><small>Saison ' + esc(cur.name) + '</small></span></div>';
    return '<div class="menu-screen fm">' + fmTop(cur) + '<div class="fm-stage">' +
      '<div class="fm-badge">' + (fav ? UI.crest(fav) : '<span class="brand-mark"></span>') + '</div>' +
      '<div class="fm-win"><div class="fm-title">Hauptmenü</div>' + head + '<div class="fm-body">' +
        row('<a class="menu-continue" href="' + esc(UI.lastPage()) + '">', 'play', 'Fortsetzen', 'Saison ' + esc(cur.name) + ' · ' + esc(whereNow(cur))) + '</a>' +
        row('<a class="menu-item" href="#/menu/speichern">', 'save', 'Speichern &amp; Laden', saves.length ? saves.length + ' gespeichert · zuletzt ' + esc(when(saves[0].at)) : 'Den Stand speichern und später wieder laden') + '</a>' +
        row('<button class="menu-item" data-act="newWorld">', 'neu', 'Neues Spiel', 'Neue Fußballwelt; der jetzige Stand wird vorher gespeichert') + '</button>' +
        row('<a class="menu-item" href="#/menu/einstellungen">', 'einst', 'Einstellungen', 'Datei, Farbe, Testwerkzeuge') + '</a>' +
        (UI.installEvt ? row('<button class="menu-item" data-act="install">', 'install', 'Als App installieren', 'Eigenes Fenster, Symbol in der Taskleiste') + '</button>' : '') +
      '</div><div class="fm-foot">' + (appVersion() ? 'Windows-App ' + esc(appVersion()) + (appStand() ? ' · Stand ' + esc(appStand()) : '') : 'Fußballrechner · eigene Fußballwelt') + '</div></div>' +
      '<div class="fm-phone"><div class="fm-screen">' + newsPanel() + '</div></div>' +
      '</div></div>';
  }
  // Unterseite des Menüs: ein Fenster mit Titelleiste, unten zurück zum Hauptmenü
  function fmPage(title, body) {
    return '<div class="menu-screen fm fm-sub">' + fmTop(FR.current(FR.state)) + '<div class="fm-stage">' +
      '<div class="fm-win wide"><div class="fm-title">' + esc(title) + '</div><div class="fm-pages">' + body + '</div>' +
      '<div class="fm-foot fm-back"><a class="btn" href="#/menu">‹ Hauptmenü</a><span class="note">Esc führt auch zurück</span></div></div></div></div>';
  }

  // ---------- Speichern & Laden ----------
  function saveRows(list, own) {
    if (!list.length) return '<div class="empty">' + (own ? 'Noch nichts gespeichert.' : 'Noch keine Sicherung.') + '</div>';
    return '<table class="t fm-saves"><tbody>' + list.map(function (m) {
      return '<tr><td class="l"><b>' + esc(m.label) + '</b><br><span class="muted">' + esc(when(m.at)) + '</span></td>' +
        '<td class="l muted">Saison ' + esc(m.season) + '<br>' + m.seasons + (m.seasons === 1 ? ' Saison' : ' Saisons') + ' im Rechner</td>' +
        '<td class="r"><button class="btn small pri" data-act="saveLoad" data-key="' + esc(m.key) + '">Laden</button> ' +
        '<button class="btn small" data-act="downloadBackup" data-key="' + esc(m.key) + '">Herunterladen</button>' +
        (own ? ' <button class="btn small danger" data-act="saveDelete" data-key="' + esc(m.key) + '">Löschen</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function savePage() {
    var all = UI.backupList || [], own = manual(), auto = all.filter(function (m) { return !m.manual; });
    return fmPage('Speichern & Laden',
      '<div class="fm-sec"><h3>Jetzt speichern</h3><p class="note">Der Rechner speichert laufend von selbst. Hier legst du zusätzlich einen Stand mit eigenem Namen ab, zu dem du später zurückkannst.</p>' +
        '<div class="inline"><button class="btn pri" data-act="saveNow">Stand speichern</button></div></div>' +
      '<div class="fm-sec flush"><h3>Gespeichert</h3>' + (UI.backupList ? saveRows(own, true) : '<div class="empty">Lade…</div>') + '</div>' +
      '<div class="fm-sec flush"><h3>Automatische Sicherungen</h3><p class="note">Vor jedem Saisonstart, vor „Alle Spiele simulieren“, vor dem Laden und einmal am Tag. Die neuesten 10 bleiben.</p>' +
        (UI.backupList ? saveRows(auto, false) : '') + '</div>');
  }
  UI.actions.saveNow = function () {
    var cur = FR.current(FR.state);
    UI.prompt('Stand speichern', 'Name', 'Saison ' + cur.name + ' · ' + whereNow(cur), 'Speichern', function (name) {
      FR.backup(name || 'Gespeichert', true).then(function (m) {
        UI.toast(m ? 'Gespeichert: ' + m.label : 'Speichern ging nicht');
        return UI.refreshSaves();
      });
    });
  };
  UI.actions.saveLoad = function (b) {
    var key = b.getAttribute('data-key');
    var m = (UI.backupList || []).filter(function (x) { return x.key === key; })[0];
    if (!m) return;
    UI.confirm('„' + m.label + '“ laden?', 'Der gespeicherte Stand (Saison ' + m.season + ') ersetzt den jetzigen. Der jetzige wird vorher automatisch gesichert.', 'Laden', function () {
      FR.readBackup(key).then(function (st) {
        return FR.backup('Vor dem Laden von „' + m.label + '“').then(function () { UI.lastPage('#/start'); UI.replaceState(st, '„' + m.label + '“ geladen'); });
      }).catch(function (e) { UI.toast(e.message || 'Laden ging nicht'); });
    });
  };
  UI.actions.saveDelete = function (b) {
    var key = b.getAttribute('data-key');
    var m = (UI.backupList || []).filter(function (x) { return x.key === key; })[0];
    if (!m) return;
    UI.confirm('„' + m.label + '“ löschen?', 'Der gespeicherte Stand wird endgültig gelöscht.', 'Löschen', function () {
      FR.deleteBackup(key).then(function () { UI.toast('Gelöscht'); return UI.refreshSaves(); });
    });
  };
  // Neues Spiel: jetzigen Stand speichern, dann neue Welt (Mein Verein, Farbe und Testwerkzeuge bleiben)
  UI.actions.newWorld = function () {
    var cur = FR.current(FR.state);
    UI.confirm('Neues Spiel beginnen?', 'Alle Saisons und Ergebnisse beginnen von vorn. Der jetzige Stand wird vorher gespeichert und lässt sich unter „Speichern & Laden“ wieder laden.', 'Neu beginnen', function () {
      var keep = FR.state.settings;
      FR.backup('Vor „Neues Spiel“ · Saison ' + cur.name, true).then(function () {
        FR.newState();
        ['fav', 'menuColor', 'tools', 'landSize', 'start'].forEach(function (k) { if (keep[k] != null) FR.state.settings[k] = keep[k]; });
        FR.saveNow();
        UI.viewIdx = null; UI.opts = {}; UI.backupList = null;
        UI.lastPage('#/start'); UI.go('#/start');
        UI.toast('Neue Fußballwelt angelegt');
      });
    });
  };

  // ---------- Einstellungen ----------
  function settingsPage() {
    var s = FR.state.settings, st = FR.state;
    return fmPage('Einstellungen',
      '<div class="fm-sec"><h3>Datei</h3><p class="note">Den Stand als Datei sichern, zum Beispiel für einen anderen Rechner. Eine geladene Datei ersetzt den jetzigen Stand; der wird vorher gesichert.</p>' +
        '<div class="inline"><button class="btn pri" data-act="export">Als Datei sichern</button><button class="btn" data-act="import">Datei laden</button>' +
        '<input type="file" id="importFile" accept=".json,.gz,application/json,application/gzip" hidden></div></div>' +
      '<div class="fm-sec"><h3>Farbe im Hauptmenü</h3><div class="inline"><input type="color" class="color-pick" data-act-change="menuColor" value="' + esc(UI.menuColorHex()) + '">' +
        (s.menuColor ? '<button class="btn small" data-act="menuColorAuto">Wieder aus dem Wappen</button>' : '<span class="note">Kommt aus dem Wappen von „Mein Verein“; hier eigene Farbe wählen</span>') + '</div></div>' +
      '<div class="fm-sec"><h3>Testwerkzeuge</h3><label class="inline"><input type="checkbox" data-act-change="tools"' + (s.tools ? ' checked' : '') + '> Knöpfe zum Auswürfeln anzeigen (zum Ausprobieren)</label></div>' +
      (FR.canUndoSeason(st) ? '<div class="fm-sec"><h3>Saisonwechsel zurücknehmen</h3><p class="note">In der Saison ' + esc(FR.current(st).name) + ' ist noch nichts eingetragen. Du kannst zurück in den Saisonabschluss der Saison ' + esc(st.seasons[st.seasons.length - 2].name) + '.</p>' +
        '<div class="inline"><button class="btn" data-act="undoSeason">Zurücknehmen</button></div></div>' : '') +
      '<div class="fm-sec"><p class="note">Gestartet am ' + esc((st.created || '').slice(0, 10).split('-').reverse().join('.')) + ' · ' + st.seasons.length + (st.seasons.length === 1 ? ' Saison' : ' Saisons') + ' · ' + FR.fmt(FR.allMatches().length) + ' Spiele' +
        (UI.persisted === false ? '<br>Der Browser darf den Speicher bei Platzmangel leeren. Eine Datei-Sicherung ab und zu schadet deshalb nicht.' : '') + '</p></div>');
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

  // Pfeiltasten hoch/runter wählen im Menü, Enter öffnet
  globalThis.document && document.addEventListener('keydown', function (e) {
    if (!document.body.classList.contains('menu-mode') || document.querySelector('.dialog-back')) return;
    if (e.key === 'Escape' && UI.route()[1]) { UI.go('#/menu'); e.preventDefault(); return; }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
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
    return fmPage('Alle Änderungen', '<div class="menu-news all">' + newsEntries(FR.CHANGELOG || []) + '</div>');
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
