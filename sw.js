/* Fußballrechner – Service Worker: als App nutzbar, auch ohne Internet.
   Seite: immer zuerst aus dem Netz (Updates kommen sofort), ohne Netz aus dem Speicher.
   Dateien mit ?v=…: ändern sich nie, also aus dem Speicher; alte Versionen werden aufgeräumt.
   Wappen, Schriften, Symbole: aus dem Speicher und im Hintergrund erneuert. */
var CACHE = 'fussballrechner-1';

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function put(req, res) {
  if (!res || !res.ok || res.type === 'opaque') return;
  var copy = res.clone();
  caches.open(CACHE).then(function (c) { c.put(req, copy); });
}
// Versionen löschen, die die aktuelle Seite nicht mehr benutzt
function prune(html) {
  var cur = {};
  html.replace(/\?v=(\d+)/g, function (m, v) { cur[v] = 1; return m; });
  if (!Object.keys(cur).length) return;
  caches.open(CACHE).then(function (c) {
    c.keys().then(function (reqs) {
      reqs.forEach(function (r) {
        var v = new URL(r.url).searchParams.get('v');
        if (v && !cur[v]) c.delete(r);
      });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) {
        var forCache = res.clone(), forText = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./', forCache); });
        forText.text().then(prune);
      }
      return res;
    }).catch(function () {
      return caches.match('./').then(function (r) { return r || caches.match(req, { ignoreSearch: true }); });
    }));
    return;
  }

  if (url.searchParams.has('v')) {
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) { put(req, res); return res; });
    }));
    return;
  }

  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) { put(req, res); return res; }).catch(function () { return hit || Response.error(); });
    return hit || net;
  }));
});
