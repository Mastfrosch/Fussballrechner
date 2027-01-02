/* Fußballrechner – Start: Vereine einlesen, Spielstand laden oder neu anlegen, Oberfläche zeichnen. */
(function (FR) {
  'use strict';
  var UI = FR.UI;
  FR.initTeams();
  FR.onSaveState = UI.setSaveState;
  UI.bind();
  FR.load().then(function (st) {
    if (FR.validState(st)) {
      FR.state = st; FR.invalidate();
      FR.migrate(st); FR.invalidateAll();
      // acht Oberligen: zuerst wählt der Nutzer die neuen Amateurvereine
      if (FR.olsDue(st)) history.replaceState(null, '', '#/oberligen');
    }
    else { FR.newState(); FR.saveNow(); }
    FR.prepareSlots().then(UI.refreshSaves);
    // Ohne Seitenangabe (App geöffnet) zuerst das Menü
    if (!location.hash || location.hash === '#' || location.hash === '#/') history.replaceState(null, '', '#/menu');
    UI.render();
    document.documentElement.classList.remove('boot-menu');
    FR.persistStorage().then(function (p) { UI.persisted = p; });
    setTimeout(function () { FR.dailyBackup(); FR.firstFile(); }, 3000);
    if (FR.olsAuto(FR.state)) FR.listBackups().then(function (list) {
      var b = list.filter(function (x) { return x.label === 'Vor der Umstellung auf acht Oberligen'; })[0];
      return b && FR.readBackup(b.key).then(function (old) {
        if (!FR.olsBack(FR.state, old)) return;
        FR.saveNow(); UI.opts = {}; UI.go('#/oberligen'); UI.render();
      });
    }).catch(function () {});
  }).catch(function (e) {
    console.error(e);
    document.getElementById('main').innerHTML = '<div class="card"><div class="empty">Der Spielstand konnte nicht geladen werden: ' + FR.esc(e.message) + '</div></div>';
  });
  window.addEventListener('beforeunload', function () { if (UI.saveState === 'ungespeichert') FR.saveNow(); });
  // Für die Nutzung als App und ohne Internet (nur über https)
  // (nicht in der Windows-App: die hat alle Dateien selbst dabei)
  if (navigator.serviceWorker && !/FussballrechnerApp/.test(navigator.userAgent) && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
})(globalThis.FR = globalThis.FR || {});
