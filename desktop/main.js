// Fußballrechner als eigene App: ein Fenster ohne Browser drumherum.
// Lädt den Rechner von GitHub Pages, damit Updates sofort da sind; ohne Internet hilft der Zwischenspeicher
// des Rechners (Service Worker). Spielstände liegen im App-Ordner des Nutzers (AppData\Roaming\Fußballrechner).
const { app, BrowserWindow, Menu, shell, session } = require('electron');
const path = require('path');
const fs = require('fs');

const URL = process.env.FR_URL || 'https://mastfrosch.github.io/Fussballrechner/';
const ORIGIN = new globalThis.URL(URL).origin;
let win = null;

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.setAppUserModelId('de.mastfrosch.fussballrechner');

// Fenstergröße und -position merken
const stateFile = () => path.join(app.getPath('userData'), 'fenster.json');
function readBounds() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch (e) { return null; } }
function saveBounds() {
  if (!win || win.isDestroyed()) return;
  const b = { maximized: win.isMaximized(), bounds: win.getNormalBounds() };
  try { fs.writeFileSync(stateFile(), JSON.stringify(b)); } catch (e) { /* egal */ }
}

function inApp(url) {
  try { const u = new globalThis.URL(url); return u.origin === ORIGIN && u.pathname.startsWith(new globalThis.URL(URL).pathname); } catch (e) { return false; }
}

function create() {
  const saved = readBounds();
  win = new BrowserWindow({
    width: 1600, height: 950, minWidth: 900, minHeight: 600,
    ...(saved && saved.bounds ? saved.bounds : {}),
    title: 'Fußballrechner',
    backgroundColor: '#0e1f33',
    icon: path.join(__dirname, 'icon.png'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { if (!saved || saved.maximized) win.maximize(); win.show(); });
  win.on('close', saveBounds);

  // Links nach draußen (z. B. Quellen) im normalen Browser öffnen
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!inApp(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!inApp(url) && !url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); }
  });
  // Ohne Internet und ohne Zwischenspeicher: Hinweisseite mit „Erneut versuchen“
  win.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (isMain && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'), { query: { url: URL } });
  });
  // Tasten: F11 Vollbild, F5 neu laden, Strg+Umschalt+I Entwicklerwerkzeuge
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.key === 'F5') { win.webContents.reload(); e.preventDefault(); }
    else if (input.control && input.shift && input.key.toLowerCase() === 'i') { win.webContents.toggleDevTools(); e.preventDefault(); }
    else if (input.control && (input.key === '+' || input.key === '=')) { win.webContents.setZoomLevel(win.webContents.getZoomLevel() + 0.5); e.preventDefault(); }
    else if (input.control && input.key === '-') { win.webContents.setZoomLevel(win.webContents.getZoomLevel() - 0.5); e.preventDefault(); }
    else if (input.control && input.key === '0') { win.webContents.setZoomLevel(0); e.preventDefault(); }
  });
  win.webContents.on('page-title-updated', (e) => e.preventDefault());
  win.loadURL(URL);
}

app.whenReady().then(() => {
  // Speicher dauerhaft (IndexedDB wird nicht aufgeräumt)
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'persistent-storage' || permission === 'clipboard-sanitized-write'));
  create();
});
app.on('window-all-closed', () => app.quit());
