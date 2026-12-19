// Startprogramm der Fußballrechner-App. Diese Datei bleibt fest in der .exe.
// Sie startet die eigentliche App (desktop/shell.js). Die kommt wie der Rechner mit den Updates, damit lässt sich
// auch die App selbst ändern, ohne neu zu installieren. Neu installieren muss man nur für ein neues Electron.
//
// Sicherheitsnetz: Klappt der Start mit einer geladenen Version nicht (Fehler beim Start oder zweimal hintereinander
// nicht fertig geladen), startet die mitgelieferte Version, bis eine neuere Version da ist.
const { app, BrowserWindow, protocol, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const LAUNCHER = 1; // Schnittstelle zu shell.js; shell.js sagt mit „needs“, welche sie braucht
const BUNDLED = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web');

function version(dir) {
  try { return String(JSON.parse(fs.readFileSync(path.join(dir, 'files.json'), 'utf8')).version || ''); } catch (e) { return ''; }
}
function load(dir) {
  const s = require(path.join(dir, 'desktop', 'shell.js'));
  if (!s || typeof s.start !== 'function' || (s.needs || 1) > LAUNCHER) throw new Error('shell.js passt nicht zu diesem Startprogramm');
  return s;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  const USER = path.join(app.getPath('userData'), 'web');
  const MARK = path.join(app.getPath('userData'), 'start.json');
  let mark = null;
  try { mark = JSON.parse(fs.readFileSync(MARK, 'utf8')); } catch (e) { mark = null; }
  const uv = version(USER), bv = version(BUNDLED);
  const failed = !!(mark && mark.v === uv && mark.n >= 2);
  const ctx = {
    launcher: LAUNCHER, appDir: __dirname, bundled: BUNDLED, user: USER,
    shellDir: BUNDLED, safe: failed, bad: failed ? uv : '',
    // fertig geladen: Startzähler löschen (im sicheren Modus bleibt er, bis eine neuere Version da ist)
    started() { if (!ctx.safe) { try { fs.rmSync(MARK, { force: true }); } catch (e) { /* egal */ } } }
  };
  const run = (s) => Promise.resolve().then(() => s.start(ctx));
  const fatal = (e) => {
    dialog.showErrorBox('Fußballrechner', 'Die App konnte nicht starten.\n\n' + String((e && e.stack) || e));
    app.exit(1);
  };
  // Reste eines fehlgeschlagenen Starts wegräumen, dann die mitgelieferte Version im sicheren Modus
  const fallback = () => {
    ['second-instance', 'window-all-closed'].forEach((ev) => app.removeAllListeners(ev));
    BrowserWindow.getAllWindows().forEach((w) => w.destroy());
    try { protocol.unhandle('https'); } catch (e) { /* war noch nicht gesetzt */ }
    Object.assign(ctx, { shellDir: BUNDLED, safe: true, bad: uv });
    return run(load(BUNDLED)).catch(fatal);
  };

  let shell = null;
  if (uv && uv > bv && !failed) {
    try { shell = load(USER); ctx.shellDir = USER; } catch (e) { shell = null; }
  }
  if (shell) {
    try { fs.writeFileSync(MARK, JSON.stringify({ v: uv, n: (mark && mark.v === uv ? mark.n : 0) + 1 })); } catch (e) { /* egal */ }
    run(shell).catch(fallback);
  } else {
    try { run(load(BUNDLED)).catch(fatal); } catch (e) { fatal(e); }
  }
}
