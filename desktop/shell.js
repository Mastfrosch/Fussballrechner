// Fußballrechner-App: Fenster, Auslieferung der Dateien und Updates.
// Diese Datei kommt wie der Rechner mit den Updates (steht in files.json). Gestartet wird sie vom festen
// Startprogramm main.js in der .exe; so lässt sich auch die App selbst ändern, ohne neu zu installieren.
//
// Alle Dateien des Rechners sind in der App dabei: Start sofort, auch ohne Internet. Die Seite läuft unter derselben
// Adresse wie im Browser (mastfrosch.github.io/Fussballrechner/), die App liefert sie aber aus ihren eigenen Dateien
// aus. Updates: im Hintergrund files.json von GitHub Pages lesen, nur geänderte Dateien laden (geprüft per
// Prüfsumme), dann „Neue Version geladen“ anzeigen. Spielstände liegen in AppData\Roaming\Fußballrechner.
const { app, BrowserWindow, Menu, shell, session, protocol, net, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

exports.needs = 1; // braucht Startprogramm-Schnittstelle 1

exports.start = async function (ctx) {
  const BASE = process.env.FR_BASE || 'https://mastfrosch.github.io/Fussballrechner/';
  const REMOTE = process.env.FR_REMOTE || BASE; // woher Updates kommen
  const B = new URL(BASE);
  const BUNDLED = ctx.bundled, USER = ctx.user;
  const NAVY = '#0e1f33', BAR = 52; // Farbe und Höhe der Kopfleiste
  let barColor = NAVY, symbolColor = '#ffffff'; // wie sie die Seite gerade zeigt
  let win = null, webDir = BUNDLED;

  app.on('second-instance', () => { if (win && !win.isDestroyed()) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
  app.setAppUserModelId('de.mastfrosch.fussballrechner');
  // Kennung ohne Umlaute (ß im App-Namen bricht sonst die Anfragen), dazu ein Merkmal für die Seite
  app.userAgentFallback = app.userAgentFallback.replace(/ FussballrechnerApp\/.*$/, '').replace(/\S*ballrechner\/\S+ /i, '').replace(/[^\x20-\x7e]/g, '') + ' FussballrechnerApp/' + app.getVersion();

  // ---------- Dateien des Rechners ----------
  function manifest(dir) { try { return JSON.parse(fs.readFileSync(path.join(dir, 'files.json'), 'utf8')); } catch (e) { return null; } }
  function pickWebDir() {
    const b = manifest(BUNDLED), u = ctx.safe ? null : manifest(USER);
    webDir = u && (!b || String(u.version) > String(b.version)) ? USER : BUNDLED;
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
    if (rel.startsWith('__app/sicherung')) return saves(rel.slice(6), req);
    if (rel.startsWith('__app/')) return command(rel.slice(6));
    if (!rel || rel.endsWith('/')) rel += 'index.html';
    const file = path.normalize(path.join(webDir, rel));
    if (!file.startsWith(webDir + path.sep)) return new Response('', { status: 403 });
    // Seite selbst immer frisch; Wappen, Schriften, Skripte dürfen im Speicher bleiben (sonst lädt jedes Neuzeichnen
    // alle Wappen neu und sie flackern). Nach einem Update lädt die App ohne Zwischenspeicher neu.
    const ext = path.extname(file).toLowerCase();
    try {
      return new Response(fs.readFileSync(file), {
        headers: { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': ext === '.html' || ext === '.json' ? 'no-cache' : 'max-age=31536000' }
      });
    } catch (e) { return new Response('Nicht gefunden', { status: 404 }); }
  }
  // kleine Befehle der Seite an die App (fetch('__app/…'))
  function command(c) {
    if (c === 'neustart') { saveState(); setTimeout(() => { app.relaunch(); app.exit(0); }, 50); return new Response('ok'); }
    // nach einem Update ohne Zwischenspeicher neu laden (Wappen, Schriften usw. könnten sich geändert haben)
    if (c === 'neuladen') { setTimeout(() => { if (win && !win.isDestroyed()) win.webContents.reloadIgnoringCache(); }, 50); return new Response('ok'); }
    // Farbe der Windows-Knöpfe passend zur Leiste: leiste/<Farbe>/<Zeichenfarbe>
    const m = /^leiste\/([0-9a-f]{6})\/([0-9a-f]{6})$/.exec(c);
    if (m) { barColor = '#' + m[1]; symbolColor = '#' + m[2]; overlay(); return new Response('ok'); }
    return new Response('', { status: 404 });
  }

  // ---------- Sicherungen als Datei ----------
  // Ordner „Fußballrechner“ in den Dokumenten. sicherung/<Name> (POST) schreibt den Spielstand, den die Seite gepackt mitschickt;
  // sicherungen nennt Ordner, Anzahl und die neueste Datei; sicherungen/oeffnen zeigt den Ordner. Vorhandene Dateien bleiben immer
  const saveDir = () => process.env.FR_SAVES || path.join(app.getPath('documents'), 'Fußballrechner');
  const isSave = (n) => /\.json(\.gz)?$/.test(n);
  async function saves(c, req) {
    const answer = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    const dir = saveDir();
    try {
      if (c === 'sicherungen') {
        const list = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(isSave).map((n) => ({ name: n, at: fs.statSync(path.join(dir, n)).mtimeMs })).sort((a, b) => b.at - a.at);
        return answer({ dir, count: list.length, last: list[0] || null });
      }
      if (c === 'sicherungen/oeffnen') { fs.mkdirSync(dir, { recursive: true }); shell.openPath(dir); return answer({ dir }); }
      const name = c.slice('sicherung/'.length);
      if (req.method !== 'POST' || !c.startsWith('sicherung/') || !/^[\wäöüÄÖÜß][\wäöüÄÖÜß .()-]{0,100}$/.test(name) || !isSave(name)) return answer({ fehler: 'Unbekannter Befehl' }, 400);
      const buf = Buffer.from(await req.arrayBuffer());
      if (buf.length < 100) throw new Error('Der Spielstand ist leer');
      fs.mkdirSync(dir, { recursive: true });
      const ext = /\.json(\.gz)?$/.exec(name)[0], base = name.slice(0, -ext.length);
      let file = name;
      for (let i = 2; fs.existsSync(path.join(dir, file)); i++) file = base + ' (' + i + ')' + ext;
      // erst daneben schreiben und nachlesen, dann umbenennen: eine halbe Datei bleibt so nie liegen
      const tmp = path.join(dir, file + '.neu');
      fs.writeFileSync(tmp, buf);
      if (!fs.readFileSync(tmp).equals(buf)) { fs.rmSync(tmp, { force: true }); throw new Error('Die Datei ließ sich nicht richtig schreiben'); }
      await move(tmp, path.join(dir, file));
      return answer({ dir, file });
    } catch (e) { return answer({ dir, fehler: String((e && e.message) || e) }, 500); }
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
  const shellHash = (m) => (m && m.files && m.files['desktop/shell.js']) || '';
  const runningShell = shellHash(manifest(ctx.shellDir));
  async function checkUpdate() {
    if (checking) return;
    checking = true; lastCheck = Date.now();
    const tmp = path.join(app.getPath('userData'), 'web-neu');
    try {
      const cur = manifest(webDir);
      const m = JSON.parse((await get(REMOTE + 'files.json?t=' + Date.now())).toString('utf8'));
      if (!m || !m.version || !m.files || (cur && String(m.version) <= String(cur.version))) return;
      if (ctx.bad && String(m.version) === ctx.bad) return; // diese Version ist beim Start hängen geblieben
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
      const old = USER + '-alt';
      fs.rmSync(old, { recursive: true, force: true });
      if (fs.existsSync(USER)) await move(USER, old);
      try { await move(tmp, USER); } catch (e) { if (fs.existsSync(old)) await move(old, USER).catch(() => {}); throw e; }
      webDir = USER;
      fs.rmSync(old, { recursive: true, force: true });
      showUpdateBar(shellHash(m) !== runningShell);
    } catch (e) {
      fs.rmSync(tmp, { recursive: true, force: true });
      if (!fs.existsSync(path.join(webDir, 'files.json'))) pickWebDir();
    } finally { checking = false; }
  }
  function showUpdateBar(restart) {
    if (!win || win.isDestroyed()) return;
    const label = restart ? 'Jetzt neu starten' : 'Jetzt neu laden';
    const act = restart ? "fetch('__app/neustart')" : "fetch('__app/neuladen')";
    win.webContents.executeJavaScript(`(function () {
      var o = document.getElementById('fr-update'); if (o) o.remove();
      var d = document.createElement('div');
      d.id = 'fr-update';
      d.style.cssText = 'position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:flex;gap:12px;align-items:center;background:#0e1f33;color:#fff;padding:10px 12px 10px 16px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 14px/1.2 "Open Sans",sans-serif';
      d.innerHTML = '<span>Neue Version geladen</span><button style="font:inherit;color:#fff;background:#ff7a00;border:0;border-radius:6px;padding:7px 12px">${label}</button><button title="Später" style="font:inherit;font-size:18px;color:#fff;opacity:.6;background:none;border:0">×</button>';
      d.children[1].onclick = function () { ${act}; };
      d.children[2].onclick = function () { d.remove(); };
      document.body.appendChild(d);
    })()`).catch(() => {});
  }

  // ---------- Fenster ----------
  const stateFile = path.join(app.getPath('userData'), 'fenster.json');
  let saved = null;
  try { saved = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (e) { saved = null; }
  saved = saved || {};
  function saveState() {
    if (!win || win.isDestroyed()) return;
    const s = { maximized: win.isMaximized(), fullscreen: win.isFullScreen(), bounds: win.getNormalBounds(), zoom: win.webContents.getZoomLevel() };
    try { fs.writeFileSync(stateFile, JSON.stringify(s)); } catch (e) { /* egal */ }
  }
  function onScreen(b) {
    return b && screen.getAllDisplays().some((d) => {
      const a = d.workArea;
      return b.x < a.x + a.width - 100 && b.x + b.width > a.x + 100 && b.y >= a.y - 20 && b.y < a.y + a.height - 100;
    });
  }
  // Windows-Knöpfe (Minimieren, Maximieren, Schließen) liegen über der Kopfleiste, Höhe wächst mit dem Zoom
  function overlay() {
    if (!win || win.isDestroyed() || !win.setTitleBarOverlay) return;
    try { win.setTitleBarOverlay({ color: barColor, symbolColor, height: Math.round(BAR * win.webContents.getZoomFactor()) }); } catch (e) { /* egal */ }
  }
  function zoom(level) { const wc = win.webContents; wc.setZoomLevel(Math.max(-3, Math.min(4, level))); overlay(); }

  function create() {
    const bounds = onScreen(saved.bounds) ? saved.bounds : {};
    win = new BrowserWindow({
      width: 1600, height: 950, minWidth: 900, minHeight: 600, ...bounds,
      title: 'Fußballrechner',
      backgroundColor: NAVY,
      icon: path.join(ctx.appDir, 'icon.png'),
      show: false,
      titleBarStyle: 'hidden',
      titleBarOverlay: { color: NAVY, symbolColor: '#ffffff', height: BAR },
      webPreferences: { contextIsolation: true, sandbox: true, spellcheck: false }
    });
    Menu.setApplicationMenu(null);
    const wc = win.webContents;
    let shown = false;
    const show = () => {
      if (shown || win.isDestroyed()) return;
      shown = true;
      if (saved.fullscreen) win.setFullScreen(true);
      else if (!saved.bounds || saved.maximized) win.maximize();
      win.show();
    };
    win.once('ready-to-show', show);
    setTimeout(show, 2500);
    win.on('close', saveState);
    win.on('focus', () => { if (ready && Date.now() - lastCheck > 3 * 60 * 1000) checkUpdate(); });
    // Maustaste „Zurück“/„Vor“
    win.on('app-command', (e, cmd) => {
      const h = wc.navigationHistory;
      if (cmd === 'browser-backward' && h.canGoBack()) h.goBack();
      else if (cmd === 'browser-forward' && h.canGoForward()) h.goForward();
    });

    wc.setWindowOpenHandler(({ url }) => {
      if (!inApp(url) && /^https?:/.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    wc.on('will-navigate', (e, url) => {
      if (!inApp(url)) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); }
    });
    // Rechtsklick: nur in Eingabefeldern ein Menü (Ausschneiden, Kopieren, Einfügen)
    wc.on('context-menu', (e, p) => {
      if (!p.isEditable) return;
      Menu.buildFromTemplate([
        { role: 'cut', label: 'Ausschneiden', enabled: p.editFlags.canCut },
        { role: 'copy', label: 'Kopieren', enabled: p.editFlags.canCopy },
        { role: 'paste', label: 'Einfügen', enabled: p.editFlags.canPaste },
        { type: 'separator' },
        { role: 'selectAll', label: 'Alles markieren' }
      ]).popup({ window: win });
    });
    // Tasten: F11 Vollbild, F5/Strg+R neu laden, Strg +/−/0 Zoom (wird gemerkt), Strg+Umschalt+I Entwicklerwerkzeuge
    wc.on('before-input-event', (e, input) => {
      if (input.type !== 'keyDown') return;
      const k = input.key;
      if (k === 'F11') win.setFullScreen(!win.isFullScreen());
      else if (k === 'F5' || (input.control && k.toLowerCase() === 'r')) wc.reload();
      else if (input.control && (k === '+' || k === '=')) zoom(wc.getZoomLevel() + 0.5);
      else if (input.control && k === '-') zoom(wc.getZoomLevel() - 0.5);
      else if (input.control && k === '0') zoom(0);
      else if (input.control && input.shift && k.toLowerCase() === 'i') wc.toggleDevTools();
      else return;
      e.preventDefault();
    });
    wc.on('page-title-updated', (e) => e.preventDefault());
    wc.on('render-process-gone', () => { if (!win.isDestroyed()) wc.reload(); });
    wc.once('did-finish-load', () => {
      if (saved.zoom) zoom(saved.zoom);
      ready = true;
      ctx.started();
      setTimeout(checkUpdate, 1500);
      setInterval(checkUpdate, 20 * 60 * 1000);
    });
    win.loadURL(BASE);
  }

  await app.whenReady();
  pickWebDir();
  // Seite aus den eigenen Dateien ausliefern, alles andere normal aus dem Netz
  protocol.handle('https', (req) => (inApp(req.url) ? serve(req) : net.fetch(req, { bypassCustomProtocolHandlers: true })));
  // Service Worker und Zwischenspeicher der ersten App-Version entfernen (Spielstände bleiben)
  await session.defaultSession.clearStorageData({ origin: B.origin, storages: ['serviceworkers', 'cachestorage'] }).catch(() => {});
  session.defaultSession.setPermissionRequestHandler((w, permission, cb) => cb(permission === 'persistent-storage' || permission === 'clipboard-sanitized-write'));
  create();
  app.on('window-all-closed', () => app.quit());
};
