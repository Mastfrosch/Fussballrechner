/* Fußballrechner – Start: Vereine einlesen, Spielstand laden oder neu anlegen, Oberfläche zeichnen. */
(function (FR) {
  'use strict';
  var UI = FR.UI;
  try { if (localStorage.getItem('fr-auto') === '0') UI.opts.autoAdvance = false; } catch (e) {}
  FR.initTeams();
  FR.onSaveState = UI.setSaveState;
  UI.bind();
  FR.load().then(function (st) {
    if (FR.validState(st)) { FR.state = st; FR.invalidate(); }
    else { FR.newState(); FR.saveNow(); }
    UI.render();
  }).catch(function (e) {
    console.error(e);
    document.getElementById('main').innerHTML = '<div class="card"><div class="empty">Der Spielstand konnte nicht geladen werden: ' + FR.esc(e.message) + '</div></div>';
  });
  window.addEventListener('beforeunload', function () { if (UI.saveState === 'ungespeichert') FR.saveNow(); });
})(globalThis.FR = globalThis.FR || {});
