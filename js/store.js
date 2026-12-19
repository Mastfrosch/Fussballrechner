/* Fußballrechner – Spielstand speichern (IndexedDB, gepackt), gespeicherte Stände und Sicherungen, Export und Import.
   Gespeicherte Stände (von Hand) und automatische Sicherungen liegen als Kopien neben dem Spielstand.
   (Mehrere getrennte Spielstände gab es eine Zeit lang; die Funktionen dafür sind noch da, das Menü nutzt nur den aktiven.) */
(function (FR) {
  'use strict';
  var DB = 'fussballrechner-neu', STORE = 'stand', SLOTS = 'spielstaende', ACTIVE = 'aktiv';
  FR.slot = 'aktuell'; // Schlüssel des aktiven Spielstands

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

  function readState(key) {
    return idb('readonly', function (os) { return os.get(key); })
      .then(function (data) { return data ? unpack(data) : null; })
      .then(function (text) { return text ? JSON.parse(text) : null; });
  }
  FR.load = function () {
    return idb('readonly', function (os) { return os.get(ACTIVE); }).catch(function () { return null; })
      .then(function (a) { FR.slot = a || 'aktuell'; return idb('readonly', function (os) { return os.get(FR.slot); }); })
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
    var slot = FR.slot, info = slotInfo(FR.state);
    return pack(text).then(function (data) {
      return idb('readwrite', function (os) {
        os.put(data, slot);
        var r = os.get(SLOTS);
        r.onsuccess = function () { os.put(upsert(r.result || [], slot, info), SLOTS); };
        return r;
      });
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
    return idb('readwrite', function (os) { return os.delete(FR.slot); }).catch(function () {})
      .then(function () { try { localStorage.removeItem(FR.STORE_KEY); } catch (e) {} });
  };

  // ---------- Sicherungen im Browser ----------
  // Vor dem Saisonstart, vor dem Simulieren der ganzen Saison, vor dem Laden oder Löschen und einmal am Tag beim Öffnen
  // (nur wenn sich etwas geändert hat). Die neuesten BK_MAX bleiben.
  var BK_META = 'sicherungen', BK_MAX = 10;
  function allBackups() {
    return idb('readonly', function (os) { return os.get(BK_META); }).then(function (m) { return m || []; }).catch(function () { return []; });
  }
  function slotOf(m) { return m.slot || 'aktuell'; }
  // Sicherungen des aktiven Spielstands
  FR.listBackups = function () {
    return allBackups().then(function (list) { return list.filter(function (m) { return slotOf(m) === FR.slot; }); });
  };
  // manual = von Hand gespeichert (Speichern & Laden): bleibt, bis man ihn löscht
  FR.backup = function (label, manual) {
    if (!FR.state) return Promise.resolve(null);
    var text = JSON.stringify(FR.state), cur = FR.current(FR.state);
    var meta = { key: 'sicherung:' + Date.now(), label: label, at: new Date().toISOString(), season: cur.name,
      seasons: FR.state.seasons.length, updated: FR.state.updated || '', slot: FR.slot };
    if (manual) meta.manual = true;
    return pack(text).then(function (data) {
      return idb('readwrite', function (os) { return os.put(data, meta.key); });
    }).then(allBackups).then(function (list) {
      list.unshift(meta);
      var drop = list.filter(function (m) { return slotOf(m) === meta.slot && !m.manual; }).slice(BK_MAX);
      return idb('readwrite', function (os) {
        drop.forEach(function (d) { os.delete(d.key); });
        return os.put(list.filter(function (m) { return drop.indexOf(m) < 0; }), BK_META);
      });
    }).then(function () { return meta; }).catch(function () { return null; });
  };
  FR.dailyBackup = function () {
    return FR.listBackups().then(function (list) {
      var today = new Date().toISOString().slice(0, 10);
      var last = list.filter(function (m) { return !m.manual; })[0];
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
    return allBackups().then(function (list) {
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

  // ---------- Mehrere Spielstände ----------
  function slotInfo(st) {
    var cur = st.seasons[st.seasons.length - 1];
    return { updated: st.updated || '', season: cur.name, seasons: st.seasons.length, fav: (st.settings && st.settings.fav) || null };
  }
  function upsert(list, id, info) {
    var e = list.filter(function (x) { return x.id === id; })[0];
    if (!e) { e = { id: id, name: FR.pendingSlotName || (id === 'aktuell' ? 'Mein Spielstand' : 'Spielstand ' + (list.length + 1)), created: new Date().toISOString() }; list.push(e); }
    FR.pendingSlotName = null;
    for (var k in info) e[k] = info[k];
    return list;
  }
  // Alle Spielstände, der aktive steht sicher drin
  FR.slotList = function () {
    return idb('readonly', function (os) { return os.get(SLOTS); }).then(function (l) { return l || []; }).catch(function () { return []; })
      .then(function (list) {
        if (FR.state && !list.some(function (x) { return x.id === FR.slot; })) list = upsert(list, FR.slot, slotInfo(FR.state));
        return list;
      });
  };
  function activate(id, st) {
    FR.slot = id; FR.state = st;
    FR.invalidate(); if (FR.migrate) FR.migrate(st); FR.invalidateAll();
    return idb('readwrite', function (os) { return os.put(id, ACTIVE); });
  }
  // Anderen Spielstand laden (der aktuelle wird vorher gespeichert)
  FR.switchSlot = function (id) {
    return FR.saveNow().then(function () { return readState(id); }).then(function (st) {
      if (!FR.validState(st)) throw new Error('Dieser Spielstand ist beschädigt.');
      return activate(id, st);
    });
  };
  // Neuen Spielstand anlegen: leer oder aus einem geladenen Stand (Datei)
  FR.newSlot = function (name, st) {
    return FR.saveNow().then(function () {
      var id = 'stand:' + Date.now();
      FR.slot = id;
      if (st) FR.state = st; else FR.newState();
      return activate(id, FR.state);
    }).then(function () { FR.pendingSlotName = name || null; return FR.saveNow(); });
  };
  FR.renameSlot = function (id, name) {
    return FR.slotList().then(function (list) {
      list.forEach(function (x) { if (x.id === id) x.name = name; });
      return idb('readwrite', function (os) { return os.put(list, SLOTS); });
    });
  };
  // Löschen geht nur für einen nicht aktiven Spielstand; seine Sicherungen verschwinden mit
  FR.deleteSlot = function (id) {
    if (id === FR.slot) return Promise.reject(new Error('Der aktive Spielstand kann nicht gelöscht werden.'));
    return Promise.all([FR.slotList(), allBackups()]).then(function (r) {
      var list = r[0].filter(function (x) { return x.id !== id; });
      var bks = r[1], mine = bks.filter(function (m) { return slotOf(m) === id; });
      return idb('readwrite', function (os) {
        os.delete(id);
        mine.forEach(function (m) { os.delete(m.key); });
        os.put(bks.filter(function (m) { return slotOf(m) !== id; }), BK_META);
        return os.put(list, SLOTS);
      });
    });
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
