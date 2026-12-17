// Fußballrechner als eigene Windows-App.
// Alle Dateien des Rechners sind in der App dabei: Start sofort, auch ohne Internet.
// Die Seite läuft unter derselben Adresse wie im Browser (mastfrosch.github.io/Fussballrechner/), die App liefert
// sie aber aus ihren eigenen Dateien aus. Updates: im Hintergrund files.json von GitHub Pages lesen, nur geänderte
// Dateien laden (geprüft per Prüfsumme), dann „Neue Version geladen – Jetzt neu laden“ anzeigen.
// Spielstände liegen im App-Ordner des Nutzers (AppData\Roaming\Fußballrechner) und bleiben bei Updates erhalten.
const { app, BrowserWindow, Menu, shell, session, protocol, net, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const BASE = process.env.FR_BASE || 'https://mastfrosch.github.io/Fussballrechner/';
const REMOTE = process.env.FR_REMOTE || BASE; // woher Updates kommen
const B = new URL(BASE);
const BUNDLED = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web');
let win = null, webDir = BUNDLED;

if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
app.setAppUserModelId('de.mastfrosch.fussballrechner');
// Kennung ohne Umlaute (ß im App-Namen bricht sonst die Anfragen), dazu ein Merkmal für die Seite
app.userAgentFallback = app.userAgentFallback.replace(/\S*ballrechner\/\S+ /i, '').replace(/[^\x20-\x7e]/g, '') + ' FussballrechnerApp/' + app.getVersion();

// ---------- Dateien des Rechners ----------
const userWeb = () => path.join(app.getPath('userData'), 'web');
function manifest(dir) { try { return JSON.parse(fs.readFileSync(path.join(dir, 'files.json'), 'utf8')); } catch (e) { return null; } }
function pickWebDir() {
  const b = manifest(BUNDLED), u = manifest(userWeb());
  webDir = u && (!b || String(u.version) > String(b.version)) ? userWeb() : BUNDLED;
}
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain; charset=utf-8'
};
function inApp(url) {
  try { const u = new URL(url); return u.origin === B.origin && u.pathname.startsWith(B.pathname); } catch (e) { return false; }
}
function serve(req) {
  const u = new URL(req.url);
  let rel = decodeURIComponent(u.pathname.slice(B.pathname.length));
  if (!rel || rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(webDir, rel));
  if (!file.startsWith(webDir)) return new Response('', { status: 403 });
  try {
    return new Response(fs.readFileSync(file), {
      headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' }
    });
  } catch (e) { return new Response('Nicht gefunden', { status: 404 }); }
}

// ---------- Updates ----------
let checking = false, lastCheck = 0, ready = false;
const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 16);
async function get(url) {
  const r = await net.fetch(url, { bypassCustomProtocolHandlers: true, cache: 'no-store' });
  if (!r.ok) throw new Error(url + ': ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}
// Ordner umbenennen; Windows sperrt Ordner manchmal kurz (Virenscanner), dann nochmal versuchen
async function move(a, b) {
  for (let i = 0; ; i++) {
    try { fs.renameSync(a, b); return; } catch (e) { if (i >= 8) throw e; await new Promise((r) => setTimeout(r, 250)); }
  }
}
async function checkUpdate() {
  if (checking) return;
  checking = true; lastCheck = Date.now();
  const tmp = path.join(app.getPath('userData'), 'web-neu');
  try {
    const cur = manifest(webDir);
    const m = JSON.parse((await get(REMOTE + 'files.json?t=' + Date.now())).toString('utf8'));
    if (!m || !m.version || !m.files || (cur && String(m.version) <= String(cur.version))) return;
    fs.rmSync(tmp, { recursive: true, force: true });
    const todo = [];
    for (const rel of Object.keys(m.files)) {
      const dest = path.join(tmp, rel), src = path.join(webDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      if (cur && cur.files[rel] === m.files[rel] && fs.existsSync(src)) fs.copyFileSync(src, dest);
      else todo.push(rel);
    }
    // geänderte Dateien laden, je 6 gleichzeitig; Prüfsumme muss stimmen (sonst später erneut)
    let i = 0;
    const worker = async () => {
      while (i < todo.length) {
        const rel = todo[i++];
        const buf = await get(REMOTE + rel.split('/').map(encodeURIComponent).join('/') + '?h=' + m.files[rel]);
        if (sha(buf) !== m.files[rel]) throw new Error('Prüfsumme passt nicht: ' + rel);
        fs.writeFileSync(path.join(tmp, rel), buf);
      }
    };
    await Promise.all([1, 2, 3, 4, 5, 6].map(worker));
    fs.writeFileSync(path.join(tmp, 'files.json'), JSON.stringify(m));
    // austauschen: bis dahin wird weiter aus dem alten Ordner geliefert
    const target = userWeb(), old = target + '-alt';
    fs.rmSync(old, { recursive: true, force: true });
    if (fs.existsSync(target)) await move(target, old);
    try { await move(tmp, target); } catch (e) { if (fs.existsSync(old)) await move(old, target).catch(() => {}); throw e; }
    webDir = target;
    fs.rmSync(old, { recursive: true, force: true });
    showUpdateBar();
  } catch (e) {
    fs.rmSync(tmp, { recursive: true, force: true });
    if (!fs.existsSync(path.join(webDir, 'files.json'))) pickWebDir();
  } finally { checking = false; }
}
function showUpdateBar() {
  if (!win || win.isDestroyed()) return;
  win.webContents.executeJavaScript(`(function () {
    if (document.getElementById('fr-update')) return;
    var d = document.createElement('div');
    d.id = 'fr-update';
    d.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:flex;gap:12px;align-items:center;background:#0e1f33;color:#fff;padding:10px 12px 10px 16px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 14px/1.2 "Open Sans",sans-serif';
    d.innerHTML = '<span>Neue Version geladen</span><button style="font:inherit;color:#fff;background:#ff7a00;border:0;border-radius:6px;padding:7px 12px;cursor:pointer">Jetzt neu laden</button><button title="Später" style="font:inherit;font-size:18px;color:#fff;opacity:.6;background:none;border:0;cursor:pointer">×</button>';
    d.children[1].onclick = function () { location.reload(); };
    d.children[2].onclick = function () { d.remove(); };
    document.body.appendChild(d);
  })()`).catch(() => {});
}

// ---------- Fenster ----------
const stateFile = () => path.join(app.getPath('userData'), 'fenster.json');
function readBounds() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch (e) { return null; } }
function saveBounds() {
  if (!win || win.isDestroyed()) return;
  try { fs.writeFileSync(stateFile(), JSON.stringify({ maximized: win.isMaximized(), bounds: win.getNormalBounds() })); } catch (e) { /* egal */ }
}

function onScreen(b) {
  return b && screen.getAllDisplays().some((d) => {
    const a = d.workArea;
    return b.x < a.x + a.width - 100 && b.x + b.width > a.x + 100 && b.y >= a.y - 20 && b.y < a.y + a.height - 100;
  });
}
function create() {
  const saved = readBounds();
  if (saved && !onScreen(saved.bounds)) delete saved.bounds;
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
  let shown = false;
  const show = () => { if (shown || win.isDestroyed()) return; shown = true; if (!saved || saved.maximized) win.maximize(); win.show(); };
  win.once('ready-to-show', show);
  setTimeout(show, 2500);
  win.on('close', saveBounds);
  win.on('focus', () => { if (ready && Date.now() - lastCheck > 3 * 60 * 1000) checkUpdate(); });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!inApp(url) && /^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!inApp(url)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
  });
  // Tasten: F11 Vollbild, F5/Strg+R neu laden, Strg +/−/0 Zoom, Strg+Umschalt+I Entwicklerwerkzeuge
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    const k = input.key, wc = win.webContents;
    if (k === 'F11') win.setFullScreen(!win.isFullScreen());
    else if (k === 'F5' || (input.control && k.toLowerCase() === 'r')) wc.reload();
    else if (input.control && (k === '+' || k === '=')) wc.setZoomLevel(wc.getZoomLevel() + 0.5);
    else if (input.control && k === '-') wc.setZoomLevel(wc.getZoomLevel() - 0.5);
    else if (input.control && k === '0') wc.setZoomLevel(0);
    else if (input.control && input.shift && k.toLowerCase() === 'i') wc.toggleDevTools();
    else return;
    e.preventDefault();
  });
  win.webContents.on('page-title-updated', (e) => e.preventDefault());
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.reload(); });
  win.webContents.once('did-finish-load', () => {
    ready = true;
    setTimeout(checkUpdate, 1500);
    setInterval(checkUpdate, 20 * 60 * 1000);
  });
  win.loadURL(BASE);
}

app.whenReady().then(async () => {
  pickWebDir();
  // Seite aus den eigenen Dateien ausliefern, alles andere normal aus dem Netz
  protocol.handle('https', (req) => (inApp(req.url) ? serve(req) : net.fetch(req, { bypassCustomProtocolHandlers: true })));
  // Service Worker und Zwischenspeicher der ersten App-Version entfernen (Spielstände bleiben)
  await session.defaultSession.clearStorageData({ origin: B.origin, storages: ['serviceworkers', 'cachestorage'] }).catch(() => {});
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'persistent-storage' || permission === 'clipboard-sanitized-write'));
  create();
});
app.on('window-all-closed', () => app.quit());
