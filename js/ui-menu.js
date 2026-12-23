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
    return route[1] === 'speichern' ? savePage() : route[1] === 'einstellungen' ? settingsPage() : route[1] === 'wappen' ? crestPage() : route[1] === 'neu' ? newsPage() : mainMenu();
  };

  var COLOR = 'fussballrechner-menue-farbe';
  function fmTop(cur) {
    return '<div class="fm-top"><span class="brand-mark"></span><b>Fußballrechner</b><span class="fm-top-sub">Saison ' + esc(cur.name) + '</span></div>';
  }
  function manual() { return (UI.backupList || []).filter(function (m) { return m.manual; }); }
  // Windows-App: Knöpfe zum Minimieren und Schließen in der Farbe der Leiste bzw. des Menüs
  UI.titleBar = function () {
    if (!globalThis.document || !globalThis.fetch || !/FussballrechnerApp/.test(navigator.userAgent)) return;
    var menu = UI.route()[0] === 'menu', c = menu ? FR.farben.TON.menu : UI.barColorHex(), key = c;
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
        item('<a class="menu-item" href="#/menu/einstellungen">', '</a>', 'Einstellungen', 'Aussehen, Datei, Testwerkzeuge') +
        item('<a class="menu-item" href="#/menu/wappen">', '</a>', 'Wappen', 'Kleiner Hintergrund je Verein') +
        (UI.installEvt ? item('<button class="menu-item" data-act="install">', '</button>', 'Als App installieren', 'Eigenes Fenster, Symbol in der Taskleiste') : '') +
      '</nav><div class="fm-foot">' + (appVersion() ? 'Windows-App ' + esc(appVersion()) + (appStand() ? ' · Stand ' + esc(appStand()) : '') : 'Fußballrechner · eigene Fußballwelt') + '</div></div>' +
      '<div class="fm-news">' + newsPanel() + '</div>' +
      '</div></div>';
  }
  // Unterseite des Menüs: große Überschrift links, Inhalt in einer dunklen Fläche
  function fmPage(title, body, side) {
    return '<div class="menu-screen fm fm-sub' + (side ? ' fm-look' : '') + '">' + fmTop(FR.current(FR.state)) + '<div class="fm-stage"><div class="fm-left">' +
      '<div class="fm-back"><a class="fm-backlink" href="#/menu">‹ Hauptmenü</a><span class="note">Esc führt auch zurück</span></div>' +
      '<h1 class="fm-h1">' + esc(title) + '</h1><div class="fm-pages">' + body + '</div></div>' + (side || '') + '</div></div>';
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
        ['menuColor', 'barColor', 'look', 'tools', 'start', 'wappen'].forEach(function (k) { if (keep[k] != null) FR.state.settings[k] = keep[k]; });
        FR.saveNow();
        UI.viewIdx = null; UI.opts = {}; UI.backupList = null;
        UI.lastPage('#/start'); UI.go('#/start');
        UI.toast('Neue Fußballwelt angelegt');
      });
    });
  };

  // ---------- Aussehen: Farben, Hintergrund, Schrift, Kacheln und Tabellen selbst einstellen ----------
  // Farben von Leiste und Menü-Hervorhebung liegen in settings.barColor/menuColor, alles andere in settings.look
  var LOOK = 'fussballrechner-aussehen', EXTRA = { bar: 'barColor', club: 'menuColor' };
  var COLORS = [['bg', 'Hintergrund'], ['card', 'Kacheln'], ['ink', 'Schrift'], ['accent', 'Hervorhebung'], ['bar', 'Leiste oben'], ['menu', 'Hauptmenü'], ['club', 'Hauptmenü: Auswahl']];
  var CHOICES = {
    hg: [['', 'Einfarbig'], ['verlauf', 'Verlauf'], ['streifen', 'Streifen'], ['rasen', 'Rasen'], ['bild', 'Eigenes Bild']],
    rk: [['eckig', 'Eckig'], ['', 'Normal'], ['rund', 'Rund']], sh: [['ohne', 'Ohne'], ['', 'Leicht'], ['stark', 'Stark']], zeile: [['eng', 'Eng'], ['', 'Normal'], ['weit', 'Weit']]
  };
  function look() { return FR.state.settings.look || {}; }
  function setLook(k, v) {
    var s = FR.state.settings;
    if (EXTRA[k]) { if (v) s[EXTRA[k]] = v; else delete s[EXTRA[k]]; }
    else {
      s.look = s.look || {};
      if (v === '' || v == null || v === false) delete s.look[k]; else s.look[k] = v;
      if (!Object.keys(s.look).length) delete s.look;
    }
    UI.applyLook(true);
  }
  function lookColor(k) {
    if (k === 'bar') return UI.barColorHex();
    if (k === 'club') return UI.menuColorHex();
    return k === 'ink' ? look().ink || FR.farben.ink(FR.farben.TON.card) : FR.farben.TON[k];
  }
  function lookOwn(k) { return EXTRA[k] ? !!FR.state.settings[EXTRA[k]] : look()[k] != null; }
  UI.applyLook = function (force) {
    if (!globalThis.document || !FR.state) return;
    var l = look(), key = JSON.stringify(l), F = FR.farben;
    if (!force && UI.lookApplied === key) return;
    UI.lookApplied = key;
    F.TON = F.ton(l);
    var css = F.build(l), el = document.getElementById('look');
    if (!el) { el = document.createElement('style'); el.id = 'look'; document.head.appendChild(el); }
    if (el.textContent !== css) el.textContent = css;
    try { if (css) localStorage.setItem(LOOK, css); else localStorage.removeItem(LOOK); } catch (e) { /* egal */ }
    UI.clubColorFor = null; clubColor(); UI.barApplied = UI.barColorHex(); UI.applyBar(); UI.titleBar();
    if (l.hg === 'bild' && !UI.lookImage) loadPicture();
  };
  function loadPicture() {
    return FR.loadImage().then(function (b) {
      if (UI.lookImage) URL.revokeObjectURL(UI.lookImage);
      UI.lookImage = b ? URL.createObjectURL(b) : '';
      if (b) document.documentElement.style.setProperty('--bild', 'url("' + UI.lookImage + '")'); else document.documentElement.style.removeProperty('--bild');
    });
  }
  function resetBtn(k) { return '<button class="btn small lk-x" data-act="lookReset" data-k="' + k + '"' + (lookOwn(k) ? '' : ' hidden') + '>Standard</button>'; }
  function lkRow(label, html, cls) { return '<div class="lk-row' + (cls ? ' ' + cls : '') + '"><span class="lk-l">' + label + '</span>' + html + '</div>'; }
  function lkSeg(k) {
    var cur = look()[k] || '';
    return '<span class="lk-seg" role="group">' + CHOICES[k].map(function (x) { return '<button data-act="lookPick" data-k="' + k + '" data-v="' + x[0] + '" aria-pressed="' + (cur === x[0]) + '"' + (cur === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</span>';
  }
  function lkRange(k, lo, hi, def, step) {
    var v = look()[k] || def;
    return '<input type="range" min="' + lo + '" max="' + hi + '" step="' + step + '" value="' + v + '" data-look="' + k + '" data-def="' + def + '" data-act-change="lookDone"><b class="lk-v" data-lookv="' + k + '">' + v + ' %</b>' + resetBtn(k);
  }
  function lookSection() {
    var l = look(), any = FR.state.settings.look || FR.state.settings.barColor || FR.state.settings.menuColor;
    return '<div class="fm-sec lk"><h3>Aussehen</h3><p class="note">Alles wirkt sofort im ganzen Rechner, rechts siehst du eine Vorschau. Die Schrift bleibt immer lesbar: Passt eine Farbe nicht zum Untergrund, wird sie heller oder dunkler.</p>' +
      '<h4>Farben</h4><div class="lk-colors">' + COLORS.map(function (c) {
        return '<label class="lk-c"><input type="color" class="color-pick" data-look="' + c[0] + '" data-act-change="lookDone" value="' + esc(lookColor(c[0])) + '"><span>' + c[1] + '</span>' + resetBtn(c[0]) + '</label>';
      }).join('') + '</div>' +
      '<h4>Hintergrund</h4>' + lkRow('Art', lkSeg('hg')) +
      (l.hg === 'bild' ? lkRow('Bild', '<button class="btn" data-act="lookFile">Bild wählen</button><input type="file" id="lookFile" accept="image/*" data-act-change="lookImage" hidden><span class="note">Bleibt auf diesem Rechner, steckt nicht in der Datei-Sicherung</span>') + lkRow('Sichtbarkeit', lkRange('bild', 10, 50, 35, 5)) : '') +
      '<h4>Schrift</h4>' + lkRow('Schriftart', '<select class="field" data-act-change="lookFont">' + Object.keys(FR.farben.FONTS).map(function (k) {
        var f = FR.farben.FONTS[k], v = k === 'opensans' ? '' : k;
        return '<option value="' + v + '" style="font-family:' + esc(f[1]) + '"' + ((l.font || '') === v ? ' selected' : '') + '>' + esc(f[0]) + (v ? '' : ' (Standard)') + '</option>'; }).join('') + '</select>') +
      lkRow('Größe', lkRange('fs', 90, 115, 100, 5)) +
      '<h4>Kacheln und Tabellen</h4>' + lkRow('Ecken', lkSeg('rk')) + lkRow('Schatten', lkSeg('sh')) + lkRow('Zeilenhöhe', lkSeg('zeile')) + lkRow('Wappen', lkRange('wk', 80, 120, 100, 5)) +
      lkRow('Zeilen', '<label class="inline"><input type="checkbox" data-act-change="lookStripe"' + (l.streifen ? ' checked' : '') + '> Jede zweite Zeile leicht einfärben</label>') +
      '<div class="inline lk-all"><button class="btn" data-act="lookResetAll"' + (any ? '' : ' disabled') + '>Alles auf Standard</button></div></div>';
  }
  // Vorschau mit den echten Bausteinen: Leiste, Tabelle, Knöpfe
  function lookView() {
    var season = FR.current(FR.state), tab = FR.table(season, 'BL'), zones = UI.zonesFor(season, 'BL', tab), n = tab.length;
    var rows = [0, 1, 4, 9, n - 2, n - 1].map(function (i) {
      var r = tab[i];
      return '<tr class="' + (zones[r.id] ? 'z-' + zones[r.id] : '') + '"><td class="pos">' + r.pl + '</td><td class="l team"><span class="club">' + UI.crest(r.id) + '<span class="club-name">' + esc(FR.shortName(r.id)) + '</span></span></td><td>' + r.sp + '</td><td>' + FR.signed(r.tg - r.gt) + '</td><td class="pts">' + r.pkt + '</td></tr>';
    }).join('');
    return '<aside class="lk-view" aria-label="Vorschau"><div class="lk-bar"><span class="brand-mark"></span><b class="on">Start</b><span>Ligen</span><span>Pokale</span><span>Archiv</span></div><div class="lk-page">' +
      '<h2>Bundesliga</h2><p class="lk-sub">Schrift auf dem Hintergrund</p>' +
      '<div class="card"><div class="card-head"><h3>Tabelle</h3><span class="grow"></span><span class="btn small">Öffnen</span></div><div class="card-body flush"><table class="t"><thead><tr><th>#</th><th class="l">Verein</th><th>Sp</th><th>Diff</th><th>Pkt</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card lk-more"><p>Normale Schrift, <b>fette Schrift</b> und <span class="muted">graue Nebenschrift</span>.</p><span class="form"><i class="S">S</i> <i class="U">U</i> <i class="N">N</i></span> <span class="btn pri">Knopf</span> <span class="badge gold">2× Meister</span></div></div></aside>';
  }
  var lookTimer = 0;
  // beim Ziehen am Farbfeld oder Regler gleich zeigen, gespeichert wird beim Loslassen
  UI.lookInput = function (k, el) {
    var num = el.type === 'range';
    if (num) { var t = document.querySelector('[data-lookv="' + k + '"]'); if (t) t.textContent = el.value + ' %'; }
    var v = num ? (+el.value === +el.getAttribute('data-def') ? '' : +el.value) : el.value;
    clearTimeout(lookTimer); lookTimer = setTimeout(function () { setLook(k, v); }, 30);
    UI.lookFlush = function () { clearTimeout(lookTimer); setLook(k, v); UI.lookFlush = null; };
  };
  function lookSaved(focus) {
    FR.save(); UI.renderKeep();
    var el = focus && document.querySelector(focus); if (el) el.focus({ preventScroll: true });
  }
  UI.actions.lookDone = function (el) { UI.lookInput(el.getAttribute('data-look'), el); UI.lookFlush(); lookSaved('[data-look="' + el.getAttribute('data-look') + '"]'); };
  UI.actions.lookPick = function (b) {
    var k = b.getAttribute('data-k'), v = b.getAttribute('data-v');
    setLook(k, v); lookSaved('[data-k="' + k + '"][data-v="' + v + '"]');
  };
  UI.actions.lookFont = function (el) { setLook('font', el.value); lookSaved('[data-act-change=lookFont]'); };
  UI.actions.lookStripe = function (el) { setLook('streifen', el.checked); lookSaved('[data-act-change=lookStripe]'); };
  UI.actions.lookReset = function (b) { setLook(b.getAttribute('data-k'), ''); lookSaved('[data-look="' + b.getAttribute('data-k') + '"]'); };
  UI.actions.lookResetAll = function () {
    UI.confirm('Alles auf Standard?', 'Farben, Hintergrund, Schrift, Kacheln und Tabellen sehen danach wieder aus wie am Anfang.', 'Zurücksetzen', function () {
      var s = FR.state.settings; delete s.look; delete s.barColor; delete s.menuColor;
      UI.applyLook(true); lookSaved(); UI.toast('Aussehen wieder Standard');
    });
  };
  UI.actions.lookFile = function () { document.getElementById('lookFile').click(); };
  UI.actions.lookImage = function (el) {
    var file = el.files && el.files[0];
    if (!file) return;
    shrink(file).then(FR.saveImage).then(loadPicture).then(function () { setLook('hg', 'bild'); lookSaved(); UI.toast('Hintergrundbild gespeichert'); })
      .catch(function () { UI.toast('Dieses Bild lässt sich nicht öffnen'); });
  };
  // Bild auf höchstens 2560 Pixel Breite verkleinern
  function shrink(file) {
    return createImageBitmap(file).then(function (b) {
      var z = Math.min(1, 2560 / b.width, 1600 / b.height), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(b.width * z)); c.height = Math.max(1, Math.round(b.height * z));
      var g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
      return new Promise(function (res, rej) { c.toBlob(function (x) { if (x) res(x); else rej(new Error('Bild')); }, 'image/jpeg', 0.85); });
    });
  }

  // ---------- Einstellungen ----------
  function settingsPage() {
    var s = FR.state.settings, st = FR.state;
    return fmPage('Einstellungen',
      lookSection() + '<div class="fm-sec"><h3>Datei</h3><p class="note">Den Stand als Datei sichern, zum Beispiel für einen anderen Rechner. Eine geladene Datei ersetzt den jetzigen Stand; der wird vorher gesichert.</p>' +
        '<div class="inline"><button class="btn pri" data-act="export">Als Datei sichern</button><button class="btn" data-act="import">Datei laden</button>' +
        '<input type="file" id="importFile" accept=".json,.gz,application/json,application/gzip" hidden></div></div>' +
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
        (UI.persisted === false ? '<br>Der Browser darf den Speicher bei Platzmangel leeren. Eine Datei-Sicherung ab und zu schadet deshalb nicht.' : '') + '</p></div>', lookView());
  }

  // ---------- Wappen: kleiner Hintergrund je Verein, gespeichert in settings.wappen.hell ----------
  function wpSet() { var w = FR.state.settings.wappen; return (w && w.hell) || {}; }
  function crestSide(id) {
    var c = (wpSet()[id] || '').toLowerCase(), own = c && c !== '#ffffff' && c !== '#000000', src = esc(FR.team(id).crest);
    var at = ' data-id="' + id + '"';
    var b = function (v, cls, title, txt) { return '<button class="' + cls + (c === v ? ' on' : '') + '" data-act="crestBg"' + at + ' data-v="' + v + '" title="' + title + '" aria-label="' + title + '">' + txt + '</button>'; };
    var img = function (cls) { return '<img class="crest ' + cls + (c ? ' g-bg' : '') + '"' + (c ? ' style="background-color:' + c + '"' : '') + ' src="' + src + '" alt="" loading="lazy">'; };
    return '<span class="wp-side"><span class="wp-view">' + img('lg') + img('') + '</span><span class="wp-opts">' +
      b('', 'wp-no', 'Kein Hintergrund', 'Ohne') + b('#ffffff', 'wp-w', 'Weiß', '') + b('#000000', 'wp-s', 'Schwarz', '') +
      '<input type="color"' + (own ? ' class="on"' : '') + ' data-act-change="crestBg"' + at + ' value="' + (c || '#8a94a0') + '" title="Eigene Farbe" aria-label="Eigene Farbe"></span></span>';
  }
  function crestRow(id) {
    return '<div class="wp-row" data-wp="' + id + '"><span class="wp-name"><b title="' + esc(FR.nameOf(id)) + '">' + esc(FR.nameOf(id)) + '</b><small>' + esc(FR.team(id).bl) + '</small></span>' +
      crestSide(id) + '</div>';
  }
  function crestList() {
    var plain = function (x) { return x.toLowerCase().replace(/ß/g, 'ss'); };
    var q = plain((UI.opts.wpSuche || '').trim()), f = UI.opts.wpLiga || 'BL', st = UI.opts.wpLand || '', sort = UI.opts.wpSort || 'land', s = FR.current(FR.state);
    var ids = q || f === 'all' ? FR.TEAM_LIST.map(function (t) { return t.id; })
      : f === 'set' ? FR.TEAM_LIST.map(function (t) { return t.id; }).filter(function (id) { return wpSet()[id]; })
      : f === 'AM' ? FR.poolOf(s).slice() : s.leagues[f].teams.slice();
    ids = ids.filter(function (id) { return FR.team(id).crest && (!st || FR.team(id).bl === st) && (!q || plain(FR.nameOf(id)).indexOf(q) >= 0); });
    var name = function (a, b) { return FR.nameOf(a).localeCompare(FR.nameOf(b), 'de'); };
    if (!ids.length) return '<p class="note">' + (q || st ? 'Kein Verein gefunden.' : 'Noch kein Verein hat einen Hintergrund.') + '</p>';
    var head = '<div class="wp-row wp-head"><span class="wp-name">Verein</span><span>Hintergrund</span></div>';
    var list = function (l) { return '<div class="wp-list">' + l.sort(name).map(crestRow).join('') + '</div>'; };
    if (sort !== 'land') return head + list(ids);
    return head + FR.STATES.map(function (land) {
      var l = ids.filter(function (id) { return FR.team(id).bl === land; });
      return l.length ? '<h3 class="wp-land">' + esc(land) + ' <span>' + l.length + '</span></h3>' + list(l) : '';
    }).join('');
  }
  function crestPage() {
    var pick = function (act, now, label, opts) { return '<select class="field" data-act-change="' + act + '" aria-label="' + label + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === now ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    return fmPage('Wappen', '<div class="fm-sec"><p class="note">Kleiner Hintergrund hinter dem Wappen. Standard ist ohne.</p><div class="wp-bar">' +
      '<input class="field" placeholder="Verein suchen" data-filter="wappen" value="' + esc(UI.opts.wpSuche || '') + '" style="width:240px">' +
      pick('wpLiga', UI.opts.wpLiga || 'BL', 'Liga', FR.LEAGUES.map(function (l) { return [l.id, l.name]; }).concat([['AM', 'Amateurvereine'], ['all', 'Alle Vereine'], ['set', 'Mit Hintergrund']])) +
      pick('wpLand', UI.opts.wpLand || '', 'Bundesland', [['', 'Alle Bundesländer']].concat(FR.STATES.map(function (x) { return [x, x]; }))) +
      pick('wpSort', UI.opts.wpSort || 'land', 'Sortierung', [['land', 'Nach Bundesland'], ['name', 'Nach Name']]) +
      '<button class="btn" data-act="crestReset">Alle zurücksetzen</button></div></div><div class="fm-sec" id="wpList">' + crestList() + '</div>');
  }
  function wpShow() { document.getElementById('wpList').innerHTML = crestList(); }
  UI.filters.wappen = function (el) { UI.opts.wpSuche = el.value; wpShow(); };
  UI.actions.wpLiga = function (el) { UI.opts.wpLiga = el.value; UI.opts.wpSuche = ''; UI.render(); };
  UI.actions.wpLand = function (el) { UI.opts.wpLand = el.value; wpShow(); };
  UI.actions.wpSort = function (el) { UI.opts.wpSort = el.value; wpShow(); };
  UI.actions.crestBg = function (el) {
    var id = el.getAttribute('data-id'), v = el.tagName === 'INPUT' ? el.value : el.getAttribute('data-v'), s = FR.state.settings;
    s.wappen = s.wappen || {}; s.wappen.hell = s.wappen.hell || {};
    if (v) s.wappen.hell[id] = v; else delete s.wappen.hell[id];
    FR.save();
    var row = document.querySelector('[data-wp="' + id + '"]'); if (row) row.outerHTML = crestRow(id);
  };
  UI.actions.crestReset = function () {
    var n = Object.keys(wpSet()).length;
    if (!n) return UI.toast('Kein Verein hat einen Hintergrund');
    UI.confirm('Alle zurücksetzen?', 'Entfernt den Hintergrund bei ' + (n === 1 ? 'einem Verein' : n + ' Vereinen') + '.', 'Zurücksetzen', function () {
      delete FR.state.settings.wappen; FR.save(); UI.render();
    });
  };

  // Farbe fürs Farbfeld in den Einstellungen (#rrggbb)
  UI.menuColorHex = function () {
    var c = FR.state.settings.menuColor;
    return /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#16365c';
  };
  // Farbe der Leiste oben (eigene Wahl, sonst Dunkelblau); helle Farben bekommen dunkle Schrift
  var BAR = 'fussballrechner-leiste-farbe';
  UI.barColorHex = function () { var c = FR.state.settings.barColor; return /^#[0-9a-f]{6}$/i.test(c || '') ? c : FR.farben.TON.bar; };
  UI.applyBar = function () {
    if (!globalThis.document) return;
    var c = UI.barColorHex(), h = document.documentElement;
    if (c) h.style.setProperty('--bar', c); else h.style.removeProperty('--bar');
    h.classList.toggle('bar-light', !!c && UI.isLight(c));
    h.style.setProperty('--attn', FR.farben.readable('#ffb000', [c], 3.2));
    try { if (c) localStorage.setItem(BAR, c); else localStorage.removeItem(BAR); } catch (e) { /* egal */ }
  };
  UI.isLight = function (hex) {
    return FR.farben.contrast('#000000', hex) > FR.farben.contrast('#ffffff', hex) * 1.4;
  };
  // Vereinsfarbe aus dem Wappen (häufigste kräftige Farbe), gemerkt für den nächsten Start
  function setColor(c) {
    document.documentElement.style.setProperty('--club', c);
    document.documentElement.style.setProperty('--club-hi', FR.farben.readable(c, [FR.farben.TON.menu], 4));
    try { localStorage.setItem(COLOR, c); } catch (e) { /* egal */ }
  }
  // Farbe fürs Hauptmenü: eigene Wahl, sonst Dunkelblau
  function clubColor() {
    if (!globalThis.document) return;
    var own = FR.state.settings.menuColor || '#16365c';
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
