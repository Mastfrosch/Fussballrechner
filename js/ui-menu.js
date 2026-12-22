/* Fußballrechner – Hauptmenü: Fortsetzen, Speichern & Laden, Neues Spiel, Einstellungen, als App installieren, Neuigkeiten. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;
  var LAST = 'fussballrechner-letzte-seite';

  // Zuletzt besuchte Seite (für „Fortsetzen“)
  UI.lastPage = function (h) {
    try {
      if (h) localStorage.setItem(LAST, h);
      var v = localStorage.getItem(LAST) || '#/start';
      return /^#\/runde/.test(v) ? '#/start' : v; // die Spielrunde gibt es nicht mehr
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

  var COLOR = 'fussballrechner-menue-farbe';
  function fmTop(cur) {
    return '<div class="fm-top"><span class="brand-mark"></span><b>Fußballrechner</b><span class="fm-top-sub">Saison ' + esc(cur.name) + '</span><span class="grow"></span>' + designSwitch() + '</div>' + (UI.designOpen && FR.farben.get().mode === 'eigen' ? '<div class="design-pop">' + designPickers(true) + '</div>' : '');
  }
  function manual() { return (UI.backupList || []).filter(function (m) { return m.manual; }); }
  // ---------- Design: Whitemode, Darkmode, Individuell ----------
  var MODES = [['hell', 'Whitemode'], ['dunkel', 'Darkmode'], ['eigen', 'Individuell']];
  var PICKS = [['bg', 'Hintergrund'], ['card', 'Kacheln und Tabellen'], ['accent', 'Hervorhebung'], ['bar', 'Leiste oben']];
  function designSwitch() {
    var m = FR.farben.get().mode;
    return '<span class="design-seg" role="group" aria-label="Design">' + MODES.map(function (x) {
      return '<button data-act="design" data-mode="' + x[0] + '" aria-pressed="' + (m === x[0]) + '"' + (m === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>';
    }).join('') + '</span>';
  }
  // Farbwahl mit kleiner Vorschau; die Schrift richtet sich immer nach der gewählten Farbe
  function designPickers(pop) {
    var c = FR.farben.colors(FR.farben.get());
    return '<div class="design-pick">' + (pop ? '<div class="design-h"><b>Eigene Farben</b><button class="btn small" data-act="designClose">Fertig</button></div>' : '') +
      PICKS.map(function (p) { return '<label><input type="color" class="color-pick" data-design="' + p[0] + '" value="' + c[p[0]] + '"><span>' + p[1] + '</span></label>'; }).join('') +
      '<div class="design-view"><div class="dv-bar"><b>Start</b><span>Ligen</span><span>Pokale</span></div><div class="dv-page"><span>Schrift auf dem Hintergrund</span>' +
        '<div class="card"><b>Tabelle</b><div class="row z-up"><span>1. Aufstieg</span><b>54</b></div><div class="row"><span>2. Mittelfeld</span><b>41</b></div><div class="row z-down"><span>3. Abstieg</span><b>23</b></div><span class="muted">Kleine Schrift</span> <span class="dv-btn">Knopf</span></div></div></div>' +
      '<p class="note">Die Schrift wird von selbst hell oder dunkel, damit sie immer lesbar bleibt.</p>' +
      '<button class="btn small" data-act="designReset">Farben zurücksetzen</button></div>';
  }
  // Leiste oben, Menüfarbe und Fensterknöpfe an die Wahl anpassen
  UI.applyDesign = function () {
    UI.applyBar(); UI.clubColorFor = null; clubColor(); UI.titleBar();
  };
  UI.actions.design = function (el) {
    var d = FR.farben.get(), m = el.getAttribute('data-mode');
    UI.designOpen = m === 'eigen' && (d.mode !== 'eigen' || !UI.designOpen);
    d.mode = m;
    if (m === 'eigen' && !d.eigen) { d.eigen = FR.farben.colors(d); d.eigen.bar = UI.barColorHex(); }
    FR.farben.set(d); UI.applyDesign(); UI.render();
  };
  UI.actions.designClose = function () { UI.designOpen = false; UI.render(); };
  UI.actions.designReset = function () { FR.farben.set({ mode: 'eigen', eigen: null }); UI.applyDesign(); UI.render(); };
  // beim Ziehen im Farbfeld ändert sich alles sofort mit
  globalThis.document && document.addEventListener('input', function (e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-design');
    if (!k) return;
    var d = FR.farben.get();
    d.mode = 'eigen'; d.eigen = FR.farben.colors(d); d.eigen[k] = e.target.value;
    FR.farben.set(d); UI.applyDesign();
  });
  // Windows-App: Knöpfe zum Minimieren und Schließen in der Farbe der Leiste bzw. des Menüs
  UI.titleBar = function () {
    if (!globalThis.document || !globalThis.fetch || !/FussballrechnerApp/.test(navigator.userAgent)) return;
    var menu = UI.route()[0] === 'menu', c = menu ? FR.farben.menuBg(FR.farben.get()) : UI.barNow(), key = c;
    if (UI.titleBarFor === key) return;
    UI.titleBarFor = key;
    fetch('__app/leiste/' + c.slice(1) + '/' + FR.farben.ink(c).slice(1)).catch(function () {});
  };

  // Hauptmenü: schlicht, die Einträge groß und linksbündig, rechts die Neuigkeiten
  function mainMenu() {
    var cur = FR.current(FR.state);
    clubColor();
    var saves = manual();
    var item = function (open, close, label, sub, cls) { return open.replace('class="', 'class="fm-item ' + (cls || '')) + '<b>' + label + '</b><small>' + sub + '</small>' + close; };
    var head = '<div class="fm-club"><span class="brand-mark"></span><span><b>Meine Fußballwelt</b><small>Saison ' + esc(cur.name) + '</small></span></div>';
    return '<div class="menu-screen fm">' + fmTop(cur) + '<div class="fm-stage"><div class="fm-left">' + head + '<nav class="fm-nav">' +
        item('<a class="menu-continue" href="' + esc(UI.lastPage()) + '">', '</a>', 'Fortsetzen', 'Saison ' + esc(cur.name) + ' · weiter, wo du warst', 'main ') +
        item('<a class="menu-item" href="#/menu/speichern">', '</a>', 'Speichern &amp; Laden', saves.length ? saves.length + ' gespeichert · zuletzt ' + esc(when(saves[0].at)) : 'Den Stand speichern und später wieder laden') +
        item('<button class="menu-item" data-act="newWorld">', '</button>', 'Neues Spiel', 'Neue Fußballwelt; der jetzige Stand wird vorher gespeichert') +
        item('<a class="menu-item" href="#/menu/einstellungen">', '</a>', 'Einstellungen', 'Datei, Farben, Testwerkzeuge') +
        (UI.installEvt ? item('<button class="menu-item" data-act="install">', '</button>', 'Als App installieren', 'Eigenes Fenster, Symbol in der Taskleiste') : '') +
      '</nav><div class="fm-foot">' + (appVersion() ? 'Windows-App ' + esc(appVersion()) + (appStand() ? ' · Stand ' + esc(appStand()) : '') : 'Fußballrechner · eigene Fußballwelt') + '</div></div>' +
      '<div class="fm-news">' + newsPanel() + '</div>' +
      '</div></div>';
  }
  // Unterseite des Menüs: große Überschrift links, Inhalt in einer dunklen Fläche
  function fmPage(title, body) {
    return '<div class="menu-screen fm fm-sub">' + fmTop(FR.current(FR.state)) + '<div class="fm-stage"><div class="fm-left">' +
      '<div class="fm-back"><a class="fm-backlink" href="#/menu">‹ Hauptmenü</a><span class="note">Esc führt auch zurück</span></div>' +
      '<h1 class="fm-h1">' + esc(title) + '</h1><div class="fm-pages">' + body + '</div></div></div></div>';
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
  // Neues Spiel: jetzigen Stand speichern, dann neue Welt (Farben und Testwerkzeuge bleiben)
  UI.actions.newWorld = function () {
    var cur = FR.current(FR.state);
    UI.confirm('Neues Spiel beginnen?', 'Alle Saisons und Ergebnisse beginnen von vorn. Der jetzige Stand wird vorher gespeichert und lässt sich unter „Speichern & Laden“ wieder laden.', 'Neu beginnen', function () {
      var keep = FR.state.settings;
      FR.backup('Vor „Neues Spiel“ · Saison ' + cur.name, true).then(function () {
        FR.newState();
        ['menuColor', 'barColor', 'tools', 'start'].forEach(function (k) { if (keep[k] != null) FR.state.settings[k] = keep[k]; });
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
      '<div class="fm-sec"><h3>Farben</h3><div class="fm-color"><span>Design</span>' + designSwitch() + '</div>' +
        (FR.farben.get().mode === 'eigen' ? designPickers() + '</div>' :
        '<div class="fm-color"><span>Hauptmenü</span><input type="color" class="color-pick" data-act-change="menuColor" value="' + esc(UI.menuColorHex()) + '">' +
          (s.menuColor ? '<button class="btn small" data-act="menuColorAuto">Standard</button>' : '<span class="note">Hervorhebung im Menü; Standard ist Dunkelblau</span>') + '</div>' +
        '<div class="fm-color"><span>Leiste oben</span><input type="color" class="color-pick" data-act-change="barColor" value="' + esc(UI.barColorHex()) + '">' +
          (s.barColor ? '<button class="btn small" data-act="barColorAuto">Standard</button>' : '<span class="note">Die Leiste mit Start, Ligen, Pokale …; Standard ist Dunkelblau</span>') + '</div></div>') +
      '<div class="fm-sec"><h3>Testwerkzeuge</h3><label class="inline"><input type="checkbox" data-act-change="tools"' + (s.tools ? ' checked' : '') + '> Testwerkzeuge anzeigen</label>' +
        '<p class="note">Würfelt Ergebnisse zufällig aus, ohne Vereinsstärke, nur zum Ausprobieren. Mit dem Häkchen erscheinen:</p><ul class="fm-list">' +
        '<li><b>Start:</b> Karte „Testwerkzeuge“ mit „Ganze Saison auswürfeln“, „Nur Ligen auswürfeln“ und „Pokale auswürfeln“</li>' +
        '<li><b>Pokalrunde:</b> Knopf „Auswürfeln“ für die offenen Spiele der aktuellen Runde</li>' +
        '<li>„Spieltag simulieren“ und „Spielblock simulieren“ beim Spieltag einer Liga gibt es immer, auch ohne Häkchen</li>' +
        '<li><b>Saisonabschluss:</b> Knopf „Automatisch (Test)“, der die Aufsteiger aus den Amateurligen nach Ansehen wählt</li></ul>' +
        '<p class="note">Sonst ändert sich nichts: Eingetragene Ergebnisse, Tabellen und Spielstand bleiben, wie sie sind.</p></div>' +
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
    clubColor(); UI.render(); UI.toast('Farbe fürs Hauptmenü wieder Standard');
  };
  // Farbe der Leiste oben (eigene Wahl, sonst Dunkelblau); helle Farben bekommen dunkle Schrift
  var BAR = 'fussballrechner-leiste-farbe';
  UI.barColorHex = function () { var c = FR.state.settings.barColor; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#0e1f33'; };
  // Farbe der Leiste, die gerade gilt
  UI.barNow = function () { var d = FR.farben.get(); return d.mode === 'eigen' ? FR.farben.colors(d).bar : UI.barColorHex(); };
  UI.applyBar = function () {
    if (!globalThis.document) return;
    var c = FR.farben.get().mode === 'eigen' ? UI.barNow() : FR.state.settings.barColor, h = document.documentElement;
    if (c) h.style.setProperty('--bar', c); else h.style.removeProperty('--bar');
    h.classList.toggle('bar-light', !!c && UI.isLight(c));
    if (c) h.style.setProperty('--attn', FR.farben.readable(FR.farben.get().mode === 'eigen' ? FR.farben.colors(FR.farben.get()).accent : '#ffb000', [c], 3.2)); else h.style.removeProperty('--attn');
    try { if (c) localStorage.setItem(BAR, c); else localStorage.removeItem(BAR); } catch (e) { /* egal */ }
  };
  UI.isLight = function (hex) {
    return FR.farben.contrast('#000000', hex) > FR.farben.contrast('#ffffff', hex) * 1.4;
  };
  UI.actions.barColor = function (el) { FR.state.settings.barColor = el.value; FR.save(); UI.applyBar(); UI.render(); UI.toast('Farbe der Leiste gespeichert'); };
  UI.actions.barColorAuto = function () { delete FR.state.settings.barColor; FR.save(); UI.applyBar(); UI.render(); UI.toast('Leiste wieder dunkelblau'); };
  // Hervorhebung im schwarzen Menü: dunkle Vereinsfarben aufhellen, damit sie auf Schwarz leuchten
  function hiColor(c) {
    var m = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(c), rgb;
    if (m) rgb = [+m[1], +m[2], +m[3]];
    else if (/^#[0-9a-f]{6}$/i.test(c)) { var n = parseInt(c.slice(1), 16); rgb = [n >> 16, (n >> 8) & 255, n & 255]; }
    else return c;
    var mx = Math.max(rgb[0], rgb[1], rgb[2]);
    if (mx - Math.min(rgb[0], rgb[1], rgb[2]) < 40) return '#ff7a00'; // grau: Orange
    var f = 235 / Math.max(mx, 1);
    rgb = rgb.map(function (v) { return Math.min(255, Math.round(v * f + (255 - v * f) * 0.18)); });
    return '#' + rgb.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
  }
  // Vereinsfarbe aus dem Wappen (häufigste kräftige Farbe), gemerkt für den nächsten Start
  function setColor(c) {
    document.documentElement.style.setProperty('--club', c);
    document.documentElement.style.setProperty('--club-hi', FR.farben.readable(FR.farben.ink(FR.farben.menuBg(FR.farben.get())) === '#142030' ? c : hiColor(c), [FR.farben.menuBg(FR.farben.get())], 4));
    try { localStorage.setItem(COLOR, c); } catch (e) { /* egal */ }
  }
  // Farbe fürs Hauptmenü: eigene Wahl, sonst Dunkelblau
  function clubColor() {
    if (!globalThis.document) return;
    var d = FR.farben.get(), own = d.mode === 'eigen' ? FR.farben.colors(d).accent : FR.state.settings.menuColor || '#16365c';
    if (UI.clubColorFor === own) return;
    UI.clubColorFor = own; setColor(own);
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
    return '<a class="menu-news" href="#/menu/neu" title="Alle Änderungen ansehen"><div class="news-top"><h2>Neu im Rechner</h2><span class="news-all">Alle ansehen ›</span></div>' + newsEntries(list.slice(0, 3), true) + '</a>';
  }
  function newsPage() {
    return fmPage('Neu im Rechner', '<div class="menu-news all">' + newsEntries(FR.CHANGELOG || []) + '</div>');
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
        if (FR.state && UI.route()[0] === 'menu') UI.render();
      }).catch(function () {});
    }
    return UI.appStand || '';
  }

  // Als App installieren (Chrome, Edge): der Browser bietet das an, wir zeigen den Knopf
  globalThis.addEventListener && globalThis.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    UI.installEvt = e;
    if (FR.state && UI.route()[0] === 'menu') UI.render();
  });
  globalThis.addEventListener && globalThis.addEventListener('appinstalled', function () {
    UI.installEvt = null;
    UI.toast('Als App installiert');
    if (FR.state && UI.route()[0] === 'menu') UI.render();
  });
  UI.actions.install = function () {
    var e = UI.installEvt;
    if (!e) return;
    e.prompt();
    e.userChoice.then(function () { UI.installEvt = null; UI.render(); });
  };
})(globalThis.FR = globalThis.FR || {});
