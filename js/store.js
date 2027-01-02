/* Fußballrechner – Spielstände speichern (IndexedDB, gepackt), Zwischenspeicher, Export und Import.
   Es gibt 10 Slots. Einer ist aktiv: ihn überschreibt der Rechner laufend. Die anderen bleiben, wie sie sind, bis man sie lädt
   oder überschreibt. Jeder Slot hat seinen eigenen Zwischenspeicher: die neuesten 10 automatischen Sicherungen. */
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
        tx.onerror = tx.onabort = function () { rej(tx.error); db.close(); };
      });
    });
  }
  // Einen Listeneintrag in einem Zug lesen, ändern und schreiben (und dabei weitere Schlüssel, siehe fn(liste, os))
  function change(key, fn) {
    return idb('readwrite', function (os) {
      var r = os.get(key);
      r.onsuccess = function () { os.put(fn(r.result || [], os), key); };
      return r;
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

  // Spielstand als Text. Abgeschlossene Saisons ändern sich nicht mehr: ihr Text wird einmal erzeugt und wiederverwendet,
  // bis sich der Bestand ändert (FR.permGen, wie beim Zwischenspeicher der Statistik). So bleibt das Speichern auch
  // nach vielen Saisons schnell.
  var jsonCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null, MARK = '__fr_saisons_9c1e__';
  FR.stateJSON = function (st) {
    if (!jsonCache || !st || !Array.isArray(st.seasons)) return JSON.stringify(st);
    var parts = st.seasons.map(function (season) {
      if (season.status !== 'closed') return JSON.stringify(season);
      var c = jsonCache.get(season);
      if (c && c.gen === FR.permGen) return c.json;
      var j = JSON.stringify(season);
      jsonCache.set(season, { gen: FR.permGen, json: j });
      return j;
    });
    var shell = {};
    Object.keys(st).forEach(function (k) { shell[k] = k === 'seasons' ? MARK : st[k]; });
    return JSON.stringify(shell).replace('"' + MARK + '"', function () { return '[' + parts.join(',') + ']'; });
  };

  var timer = null, queue = Promise.resolve(); // nacheinander schreiben, damit nie ein älterer Stand einen neueren überholt
  FR.onSaveState = null;
  FR.saveNow = function () {
    if (!FR.state) return Promise.resolve();
    FR.state.updated = new Date().toISOString();
    var text = FR.stateJSON(FR.state);
    if (FR.onSaveState) FR.onSaveState('speichert');
    var slot = FR.slot, info = slotInfo(FR.state);
    return (queue = queue.then(function () { return pack(text); }).then(function (data) {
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
      }));
  };
  FR.save = function () {
    if (FR.onSaveState) FR.onSaveState('ungespeichert');
    clearTimeout(timer);
    timer = setTimeout(function () { FR.saveNow(); }, 400);
  };

  // ---------- Sicherungen im Browser ----------
  // Vor dem Saisonstart, vor dem Simulieren der ganzen Saison, vor dem Laden oder Löschen und einmal am Tag beim Öffnen
  // (nur wenn sich etwas geändert hat). Die neuesten BK_MAX bleiben.
  var BK_META = 'sicherungen', BK_MAX = 10;
  function allBackups() {
    return idb('readonly', function (os) { return os.get(BK_META); }).then(function (m) { return m || []; }).catch(function () { return []; });
  }
  function slotOf(m) { return m.slot || 'aktuell'; }
  FR.allBackups = allBackups;
  // Sicherungen des aktiven Slots
  FR.listBackups = function () {
    return allBackups().then(function (list) { return list.filter(function (m) { return slotOf(m) === FR.slot; }); });
  };
  function backupMeta(label, info, slot) {
    return { key: 'sicherung:' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), label: label, at: new Date().toISOString(), season: info.season,
      seasons: info.seasons, updated: info.updated || '', where: info.where || '', slot: slot };
  }
  // Vorn einreihen; je Slot bleiben die neuesten BK_MAX
  function addBackup(list, meta, os) {
    list.unshift(meta);
    var drop = list.filter(function (m) { return slotOf(m) === meta.slot; }).slice(BK_MAX);
    drop.forEach(function (d) { os.delete(d.key); });
    return list.filter(function (m) { return drop.indexOf(m) < 0; });
  }
  // Den jetzigen Stand in den Zwischenspeicher des aktiven Slots legen
  FR.backup = function (label) {
    if (!FR.state) return Promise.resolve(null);
    var text = FR.stateJSON(FR.state), meta = backupMeta(label, slotInfo(FR.state), FR.slot);
    return pack(text).then(function (data) {
      return change(BK_META, function (list, os) { os.put(data, meta.key); return addBackup(list, meta, os); });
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
  // eigenes Hintergrundbild: liegt neben dem Spielstand, nicht darin (sonst würde jede Sicherung groß)
  FR.saveImage = function (blob) { return idb('readwrite', function (os) { return blob ? os.put(blob, 'bild') : os.delete('bild'); }); };
  FR.loadImage = function () { return readRaw('bild').catch(function () { return null; }); };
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
  // Browser bitten, den Speicher nicht von sich aus zu leeren
  FR.persistStorage = function () {
    var S = globalThis.navigator && navigator.storage;
    if (!S || !S.persist) return Promise.resolve(false);
    return S.persisted().then(function (p) { return p || S.persist(); }).catch(function () { return false; });
  };

  // ---------- Slots ----------
  // Eintrag je Slot: { id: Schlüssel der Daten, nr: Platz, name, created, updated, season, seasons, where }
  FR.SLOT_MAX = 10;
  var FULL = 'Alle ' + FR.SLOT_MAX + ' Slots sind belegt. Lösche erst einen Spielstand.';
  function slotInfo(st) {
    var cur = st.seasons[st.seasons.length - 1];
    return { updated: st.updated || new Date().toISOString(), season: cur.name, seasons: st.seasons.length, where: st === FR.state && FR.whereNow ? FR.whereNow(cur) : '' };
  }
  // Wo die Saison steht
  FR.whereNow = function (cur) {
    var p = FR.progress(cur);
    if (cur.status === 'closed' || p.done) return 'fertig gespielt';
    if (!p.leagues && !p.cups.played) return 'noch nichts gespielt';
    var c = FR.leagueCount(cur, 'BL');
    return c.played === c.total ? 'Bundesliga fertig' : 'Bundesliga, ' + FR.currentMatchday(cur, 'BL') + '. Spieltag';
  };
  function freeNr(list) { for (var n = 1; ; n++) if (!list.some(function (x) { return x.nr === n; })) return n; }
  function set(e, info) { for (var k in info) e[k] = info[k]; return e; }
  function upsert(list, id, info) {
    var e = list.filter(function (x) { return x.id === id; })[0];
    if (!e) { e = { id: id, nr: freeNr(list), name: 'Meine Fußballwelt', created: new Date().toISOString() }; list.push(e); }
    set(e, info);
    return list;
  }
  // Neuer Eintrag auf Platz nr (oder dem ersten freien); wirft, wenn alles belegt ist
  function place(list, id, name, nr, info) {
    if (list.length >= FR.SLOT_MAX) throw new Error(FULL);
    if (!nr || nr > FR.SLOT_MAX || list.some(function (x) { return x.nr === nr; })) nr = freeNr(list);
    list.push(set({ id: id, nr: nr, name: name, created: new Date().toISOString() }, info));
    return list;
  }
  function newId() { return 'platz:' + Date.now() + '-' + Math.random().toString(36).slice(2, 6); }
  // change() mit Fehlern aus fn: dann wird nichts geschrieben
  function changeSlots(fn) {
    var err = null;
    return change(SLOTS, function (list, os) {
      var copy = JSON.parse(JSON.stringify(list));
      try { return fn(list, os) || list; } catch (e) { err = e; return copy; }
    }).then(function () { if (err) throw err; });
  }
  // Einmal beim Start: den aktiven Slot eintragen, Plätze vergeben und früher von Hand gespeicherte Stände zu Slots machen
  // (ihre Daten bleiben, wo sie sind). Gibt es mehr als 10, bleiben alle erhalten und stehen auf Platz 11 und folgende.
  FR.prepareSlots = function () {
    var info = slotInfo(FR.state);
    return idb('readwrite', function (os) {
      var rk = os.getAllKeys(), rs = os.get(SLOTS), rb = os.get(BK_META);
      rb.onsuccess = function () {
        var keys = rk.result, backs = rb.result || [], manual = backs.filter(function (m) { return m.manual && keys.indexOf(m.key) >= 0; });
        var list = (rs.result || []).filter(function (x) { return x.id === FR.slot || keys.indexOf(x.id) >= 0; });
        list = upsert(list, FR.slot, info);
        list.sort(function (a, b) { return (b.id === FR.slot) - (a.id === FR.slot) || (a.nr || 99) - (b.nr || 99); });
        manual.forEach(function (m) {
          if (!list.some(function (x) { return x.id === m.key; })) list.push({ id: m.key, name: m.label, created: m.at, updated: m.at, season: m.season, seasons: m.seasons, where: '' });
        });
        list.forEach(function (x) { if (!x.nr) x.nr = freeNr(list); });
        os.put(list, SLOTS);
        if (manual.length) os.put(backs.filter(function (m) { return manual.indexOf(m) < 0; }), BK_META);
      };
      return rb;
    }).catch(function () { /* ohne IndexedDB gibt es nur den einen Stand */ });
  };
  FR.slotList = function () {
    return idb('readonly', function (os) { return os.get(SLOTS); }).then(function (l) { return l || []; }).catch(function () { return []; })
      .then(function (list) {
        if (FR.state) list = upsert(list, FR.slot, slotInfo(FR.state));
        return list.sort(function (a, b) { return a.nr - b.nr; });
      });
  };
  // Separat speichern: Kopie des jetzigen Stands in einen freien Slot; gespielt wird im bisherigen weiter
  FR.saveCopy = function (name, nr) {
    var info = slotInfo(FR.state), id = newId();
    return pack(FR.stateJSON(FR.state)).then(function (data) {
      return changeSlots(function (list, os) { place(list, id, name, nr, info); os.put(data, id); });
    });
  };
  // Den jetzigen Stand in einen belegten Slot schreiben; dessen alter Stand kommt in seinen Zwischenspeicher
  FR.overwriteSlot = function (id) {
    if (id === FR.slot) return Promise.reject(new Error('Dieser Slot läuft gerade.'));
    var info = slotInfo(FR.state);
    return Promise.all([pack(FR.stateJSON(FR.state)), readRaw(id), FR.slotList()]).then(function (x) {
      var e = x[2].filter(function (o) { return o.id === id; })[0];
      if (!e) throw new Error('Diesen Spielstand gibt es nicht mehr.');
      var meta = backupMeta('Vor dem Überschreiben', e, id);
      return (x[1] ? change(BK_META, function (list, os) { os.put(x[1], meta.key); return addBackup(list, meta, os); }) : Promise.resolve()).then(function () {
        return changeSlots(function (list, os) { os.put(x[0], id); upsert(list, id, info); });
      });
    });
  };
  // Einen Slot laden: erst den jetzigen fertig speichern, dann umschalten. use(stand) übernimmt den Stand im selben Moment,
  // damit nie ein Stand im falschen Slot landet
  FR.openSlot = function (id, use) {
    clearTimeout(timer);
    return FR.saveNow().then(function () { return readState(id); }).then(function (st) {
      if (!FR.validState(st)) throw new Error('Dieser Spielstand ist beschädigt oder fehlt.');
      return idb('readwrite', function (os) { return os.put(id, ACTIVE); }).then(function () { clearTimeout(timer); FR.slot = id; use(st); });
    });
  };
  // Neues Spiel in einem freien Slot; make() legt den neuen Stand an
  FR.newSlot = function (name, nr, make) {
    var id = newId();
    clearTimeout(timer);
    return FR.saveNow().then(function () {
      return changeSlots(function (list, os) { place(list, id, name, nr, { season: '', seasons: 1, updated: '' }); });
    }).then(function () { return idb('readwrite', function (os) { return os.put(id, ACTIVE); }); })
      .then(function () { clearTimeout(timer); FR.slot = id; make(); return FR.saveNow(); });
  };
  FR.renameSlot = function (id, name) {
    return changeSlots(function (list) { list.forEach(function (x) { if (x.id === id) x.name = name; }); });
  };
  // Slots samt Zwischenspeicher löschen; der aktive bleibt immer
  FR.deleteSlots = function (ids) {
    ids = ids.filter(function (id) { return id !== FR.slot; });
    return changeSlots(function (list, os) {
      ids.forEach(function (id) { os.delete(id); });
      return list.filter(function (x) { return ids.indexOf(x.id) < 0; });
    }).then(function () {
      return change(BK_META, function (list, os) {
        return list.filter(function (m) { var gone = ids.indexOf(slotOf(m)) >= 0; if (gone) os.delete(m.key); return !gone; });
      });
    });
  };
  // Einen Eintrag aus dem Zwischenspeicher als eigenen Spielstand behalten (die Daten bleiben unter ihrem Schlüssel)
  FR.keepBackup = function (key, name) {
    return allBackups().then(function (all) {
      var m = all.filter(function (x) { return x.key === key; })[0];
      if (!m) throw new Error('Diese Sicherung gibt es nicht mehr.');
      return changeSlots(function (list) { place(list, key, name, 0, { updated: m.at, season: m.season, seasons: m.seasons, where: m.where || '' }); });
    }).then(function () { return change(BK_META, function (list) { return list.filter(function (x) { return x.key !== key; }); }); });
  };

  // Sicherung als Datei, nur in der Windows-App: sie legt den Stand in „Dokumente\Fußballrechner“ ab (desktop/shell.js).
  // FR.saveFile(art): art „Ende“ (vor dem Saisonwechsel) oder „Stand“. Liefert {dir, file}; null außerhalb der App
  FR.inApp = function () { return !!(globalThis.navigator && /FussballrechnerApp/.test(navigator.userAgent) && globalThis.fetch); };
  function appCall(path, body) {
    return fetch('__app/' + path, body ? { method: 'POST', body: body } : { cache: 'no-store' }).then(function (r) {
      if (r.status === 404) throw new Error('Dafür muss die App einmal neu gestartet werden');
      return r.json().then(function (j) { if (!r.ok) throw new Error(j.fehler || 'Das ging nicht'); return j; });
    });
  }
  FR.saveFile = function (art) {
    if (!FR.inApp() || !FR.state) return Promise.resolve(null);
    var text = FR.stateJSON(FR.state), d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; };
    var name = 'Saison ' + FR.current(FR.state).name.replace('/', '-') + ' ' + art + ' ' + d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + ' ' + z(d.getHours()) + '-' + z(d.getMinutes());
    return pack(text).then(function (data) {
      var gz = typeof data !== 'string';
      return appCall('sicherung/' + encodeURIComponent(name + (gz ? '.json.gz' : '.json')), gz ? data : new Blob([data], { type: 'application/json' }));
    });
  };
  // {dir, count, last: {name, at}}; null außerhalb der App
  FR.fileInfo = function () { return FR.inApp() ? appCall('sicherungen') : Promise.resolve(null); };
  FR.openFiles = function () { return appCall('sicherungen/oeffnen'); };
  // Liegt noch gar keine Datei da (neu in der App oder Ordner geleert), gleich beim Öffnen die erste anlegen
  FR.firstFile = function () {
    return FR.fileInfo().then(function (x) { return x && !x.count && (FR.state.seasons.length > 1 || FR.allMatches().length) ? FR.saveFile('Stand') : null; }).catch(function () { return null; });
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
