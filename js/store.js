/* Fußballrechner – Spielstand speichern (IndexedDB, gepackt), Export und Import. */
(function (FR) {
  'use strict';
  var DB = 'fussballrechner-neu', STORE = 'stand', KEY = 'aktuell';

  function openDb() {
    return new Promise(function (res, rej) {
      if (!globalThis.indexedDB) { rej(new Error('kein IndexedDB')); return; }
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function idb(mode, fn) {
    return openDb().then(function (db) {
      return new Promise(function (res, rej) {
        var tx = db.transaction(STORE, mode);
        var req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { res(req && req.result); db.close(); };
        tx.onerror = function () { rej(tx.error); db.close(); };
      });
    });
  }
  function pack(text) {
    if (!globalThis.CompressionStream) return Promise.resolve(text);
    var s = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'));
    return new Response(s).blob();
  }
  function unpack(data) {
    if (typeof data === 'string') return Promise.resolve(data);
    if (!globalThis.DecompressionStream) return data.text();
    return new Response(data.stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }

  FR.validState = function (st) {
    return st && st.v === FR.VERSION && Array.isArray(st.seasons) && st.seasons.length &&
      st.seasons.every(function (s) { return s.leagues && s.leagues.BL && s.cups; });
  };

  FR.load = function () {
    return idb('readonly', function (os) { return os.get(KEY); })
      .then(function (data) { return data ? unpack(data) : null; })
      .then(function (text) { return text ? JSON.parse(text) : null; })
      .catch(function () {
        try { var t = localStorage.getItem(FR.STORE_KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
      });
  };

  var timer = null, pending = null;
  FR.onSaveState = null;
  FR.saveNow = function () {
    if (!FR.state) return Promise.resolve();
    FR.state.updated = new Date().toISOString();
    var text = JSON.stringify(FR.state);
    if (FR.onSaveState) FR.onSaveState('speichert');
    return pack(text).then(function (data) {
      return idb('readwrite', function (os) { return os.put(data, KEY); });
    }).then(function () { if (FR.onSaveState) FR.onSaveState('gespeichert'); })
      .catch(function () {
        try { localStorage.setItem(FR.STORE_KEY, text); if (FR.onSaveState) FR.onSaveState('gespeichert'); }
        catch (e) { if (FR.onSaveState) FR.onSaveState('fehler'); }
      });
  };
  FR.save = function () {
    if (FR.onSaveState) FR.onSaveState('ungespeichert');
    clearTimeout(timer);
    timer = setTimeout(function () { pending = FR.saveNow(); }, 400);
  };
  FR.clearSaved = function () {
    return idb('readwrite', function (os) { return os.delete(KEY); }).catch(function () {})
      .then(function () { try { localStorage.removeItem(FR.STORE_KEY); } catch (e) {} });
  };

  // ---------- Sicherungen im Browser ----------
  // Vor dem Saisonstart, vor dem Simulieren der ganzen Saison, vor dem Laden oder Löschen und einmal am Tag beim Öffnen
  // (nur wenn sich etwas geändert hat). Die neuesten BK_MAX bleiben.
  var BK_META = 'sicherungen', BK_MAX = 10;
  FR.listBackups = function () {
    return idb('readonly', function (os) { return os.get(BK_META); }).then(function (m) { return m || []; }).catch(function () { return []; });
  };
  FR.backup = function (label) {
    if (!FR.state) return Promise.resolve(null);
    var text = JSON.stringify(FR.state), cur = FR.current(FR.state);
    var meta = { key: 'sicherung:' + Date.now(), label: label, at: new Date().toISOString(), season: cur.name,
      seasons: FR.state.seasons.length, updated: FR.state.updated || '' };
    return pack(text).then(function (data) {
      return idb('readwrite', function (os) { return os.put(data, meta.key); });
    }).then(FR.listBackups).then(function (list) {
      list.unshift(meta);
      var drop = list.slice(BK_MAX);
      return idb('readwrite', function (os) {
        drop.forEach(function (d) { os.delete(d.key); });
        return os.put(list.slice(0, BK_MAX), BK_META);
      });
    }).then(function () { return meta; }).catch(function () { return null; });
  };
  FR.dailyBackup = function () {
    return FR.listBackups().then(function (list) {
      var today = new Date().toISOString().slice(0, 10);
      var last = list[0];
      if (last && (last.at.slice(0, 10) === today || (FR.state.updated && last.updated === FR.state.updated))) return null;
      if (FR.state.seasons.length === 1 && FR.allMatches && !FR.allMatches().length) return null; // noch nichts eingetragen
      return FR.backup('Automatisch beim Öffnen');
    });
  };
  function readRaw(key) { return idb('readonly', function (os) { return os.get(key); }); }
  FR.readBackup = function (key) {
    return readRaw(key).then(function (d) {
      if (!d) throw new Error('Diese Sicherung gibt es nicht mehr.');
      return unpack(d);
    }).then(function (text) {
      var st = JSON.parse(text);
      if (!FR.validState(st)) throw new Error('Die Sicherung ist beschädigt.');
      return st;
    });
  };
  FR.backupBlob = function (key) {
    return readRaw(key).then(function (d) {
      if (!d) throw new Error('Diese Sicherung gibt es nicht mehr.');
      return typeof d === 'string' ? new Blob([d], { type: 'application/json' }) : d;
    });
  };
  FR.deleteBackup = function (key) {
    return FR.listBackups().then(function (list) {
      return idb('readwrite', function (os) {
        os.delete(key);
        return os.put(list.filter(function (m) { return m.key !== key; }), BK_META);
      });
    });
  };
  // Browser bitten, den Speicher nicht von sich aus zu leeren
  FR.persistStorage = function () {
    var S = globalThis.navigator && navigator.storage;
    if (!S || !S.persist) return Promise.resolve(false);
    return S.persisted().then(function (p) { return p || S.persist(); }).catch(function () { return false; });
  };

  // Export als Datei (gepackt, falls möglich)
  FR.exportBlob = function () {
    var text = JSON.stringify(FR.state);
    return pack(text).then(function (data) {
      return typeof data === 'string' ? new Blob([data], { type: 'application/json' }) : data;
    });
  };
  FR.importFile = function (file) {
    return file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      var gz = bytes[0] === 0x1f && bytes[1] === 0x8b;
      return gz ? unpack(new Blob([buf])) : new TextDecoder().decode(bytes);
    }).then(function (text) {
      var st = JSON.parse(text);
      if (!FR.validState(st)) throw new Error('Das ist kein Spielstand dieses Rechners.');
      return st;
    });
  };
})(globalThis.FR = globalThis.FR || {});
