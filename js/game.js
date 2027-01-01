/* Fußballrechner – Spielstand anlegen, Ergebnisse eintragen, Testwerkzeuge. */
(function (FR) {
  'use strict';

  FR.newState = function () {
    var st = { v: FR.VERSION, created: new Date().toISOString(), settings: { tools: false, tausch4: true }, seasons: [] };
    FR.state = st;
    FR.invalidate();
    var start = (globalThis.window || globalThis).FR_START;
    // neue Fußballwelt: aufgelöste Vereine gibt es von Anfang an nicht
    st.gone = {};
    Object.keys(FR.MERGED).forEach(function (id) { st.gone[id] = start.year; });
    FR.refreshTeams();
    st.seasons.push(FR.createSeason(start.year, start.leagues, null));
    FR.invalidate();
    return st;
  };

  // Ältere Spielstände auffrischen. Die laufende Saison einmalig auf die Terminierung in Blöcken umstellen
  // (alle Ligatermine neu) und die Startaufstellung neu ordnen; abgeschlossene Saisons behalten ihre Termine.
  FR.migrate = function (st) {
    // Den Bundesland-Pokal gibt es nicht mehr: seine Reste aus Saisons, die damit angelegt wurden, entfernen
    // (die leeren Spielwochen im Kalender bleiben, sie stören nicht)
    st.seasons.forEach(function (season) { if (season.bp) delete season.bp; });
    if (st.settings) delete st.settings.drawSpeed;
    // Aufsteiger, die schon gewählt sind: wer zur nächsten Saison aufgelöst wird, macht seinem Nachfolger Platz
    var run = FR.current(st);
    if (run && run.status !== 'closed' && run.picks) FR.mergeDue(run).forEach(function (old) {
      var heir = FR.MERGED[old], inOld = FR.leagueOf(run, old), taken = inOld || FR.leagueOf(run, heir);
      Object.keys(run.picks).forEach(function (rg) {
        run.picks[rg] = run.picks[rg].map(function (id) { return id === old ? (taken ? null : heir) : id === heir && inOld ? null : id; })
          .filter(function (id, i, a) { return id && a.indexOf(id) === i; });
      });
    });
    // Seit es Oberligen gibt, rücken die Amateurvereine dort nach: schon gewählte Aufsteiger wandern mit
    // (auch von der einen Oberliga je Regionalliga in die beiden von heute)
    if (run && run.status !== 'closed' && run.picks && FR.olNext(run).length) FR.RGS.concat(FR.olNext(run) === FR.OLS ? FR.OLS14 : []).forEach(function (l) {
      var list = run.picks[l];
      if (!list) return;
      delete run.picks[l];
      list.forEach(function (id) {
        var o = FR.olNext(run) === FR.OLS ? FR.olOfTeam(id) : FR.olOf(l), have = run.picks[o] = run.picks[o] || [];
        if (have.indexOf(id) < 0) have.push(id);
      });
    });
    // Die Chronik-Kachel gibt es nicht mehr: aus der gespeicherten Startseite nehmen; die Kachel links daneben in
    // derselben Reihe bekommt ihren Platz
    var ss = st.settings && st.settings.start;
    if (ss && Array.isArray(ss.items)) {
      ss.items.filter(function (it) { return it.t === 'chronik'; }).forEach(function (ch) {
        ss.items.forEach(function (o) { if (o !== ch && o.y === ch.y && o.x + o.w === ch.x) o.w += ch.w; });
      });
      ss.items = ss.items.filter(function (it) { return it.t !== 'chronik'; });
    }
    if (ss && Array.isArray(ss.order)) ss.order = ss.order.filter(function (k) { return k !== 'chronik'; });
    // Die DFL-Pokal-Kachel einmal auf die Startseite legen, direkt unter den DFB-Pokal (entfernt man sie, bleibt sie weg)
    if (st.settings && !st.settings.startDfl) {
      st.settings.startDfl = true;
      if (ss && Array.isArray(ss.items) && !ss.items.some(function (it) { return it.t === 'dfl'; })) {
        var db = ss.items.filter(function (it) { return it.t === 'dfb'; })[0];
        ss.items.push(db ? { id: 'dfl', t: 'dfl', x: db.x, y: db.y + (db.h || 1), w: db.w } : { id: 'dfl', t: 'dfl', x: 0, y: 99, w: 12 });
      }
    }
    // DFB- und DFL-Pokal einmal gleich groß nebeneinander legen (danach frei verschiebbar, die Größe bleibt gekoppelt)
    if (st.settings && !st.settings.startCups) {
      st.settings.startCups = true;
      var tileOf = function (t) { return ss && Array.isArray(ss.items) ? ss.items.filter(function (it) { return it.t === t; })[0] : null; };
      var tb = tileOf('dfb'), tl = tileOf('dfl');
      if (tb && tl) { tb.x = 0; tl.x = 6; tl.y = tb.y; tb.w = tl.w = 6; delete tb.h; delete tl.h; }
    }
    // Pokalsieger und Ansehen + / − (früher im Saisonabschluss) einmal auf die Startseite legen: je drei Kacheln in einer Reihe
    if (st.settings && !st.settings.startSieger) {
      st.settings.startSieger = true;
      if (ss && Array.isArray(ss.items)) {
        var row3 = function (keys, fresh) {
          var have = keys.map(function (t) { return ss.items.filter(function (it) { return it.t === t; })[0]; }).filter(Boolean);
          var y = have.length ? Math.min.apply(null, have.map(function (it) { return it.y; })) : 999;
          if (!ss.items.some(function (it) { return it.t === fresh; })) ss.items.push({ id: fresh, t: fresh });
          keys.forEach(function (t, i) {
            var it = ss.items.filter(function (o) { return o.t === t; })[0];
            if (it) { it.x = i * 4; it.y = y; it.w = 4; delete it.h; }
          });
        };
        row3(['ansehen', 'repdiff', 'ruhm'], 'repdiff');
        // die Kacheln sind niedriger als früher: Lücken schließen, die Reihenfolge bleibt
        var ys = ss.items.map(function (it) { return it.y; }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort(function (a, b) { return a - b; });
        ss.items.forEach(function (it) { it.y = ys.indexOf(it.y); });
      }
    }
    // Startseite einmal glätten: feste Höhen von früher weg, DFB- und DFL-Pokal halb und halb, darunter die Landespokale
    if (st.settings && !st.settings.startGlatt) {
      st.settings.startGlatt = true;
      if (st.settings.startZoom === 'fit') delete st.settings.startZoom;
      if (ss && Array.isArray(ss.items)) {
        ss.items = ss.items.filter(function (it) { return it.t !== 'sieger'; });
        var one = function (t) { return ss.items.filter(function (it) { return it.t === t; })[0]; };
        ss.items.forEach(function (it) { if (it.t !== 'notiz') delete it.h; });
        var gb = one('dfb'), gl = one('dfl'), la = one('land');
        if (gb && gl) { gb.x = 0; gl.x = 6; gb.w = gl.w = 6; gl.y = gb.y; }
        if (!la) { la = { id: 'land', t: 'land' }; ss.items.push(la); }
        la.x = 0; la.w = 12; la.y = gb ? gb.y + 0.5 : 999;
        var gy = ss.items.map(function (it) { return it.y; }).filter(function (y, i, a) { return a.indexOf(y) === i; }).sort(function (a, b) { return a - b; });
        ss.items.forEach(function (it) { it.y = gy.indexOf(it.y); });
      }
    }
    // Seit dem 31.12.2026 wechseln zwischen 3. und 4. Bundesliga je vier Vereine statt drei: was schon abgeschlossen ist, bleibt bei drei
    if (st.settings && !st.settings.tausch4) {
      st.settings.tausch4 = true;
      st.seasons.forEach(function (x) { if (x.leagues.BL4 && x.status === 'closed') x.tausch = 3; });
    }
    // Oberligen: drei Konferenzspiele am Samstag und drei am Sonntag, auch an schon angesetzten Spieltagen
    st.seasons.forEach(function (x) { if (FR.olsOf(x) === FR.OLS14) FR.OLS14.forEach(function (l) { FR.evenKonf(x, l); }); });
    // Die acht Oberligen spielen nur noch am Samstag: schon Angesetztes der laufenden Saison neu ansetzen
    st.seasons.forEach(function (x, i) { if (x.status !== 'closed' && FR.olsOf(x) === FR.OLS) FR.OLS.forEach(function (l) { FR.newSlots(x, l, st.seasons[i - 1] || null); }); });
    // DFL-Pokalfinale: immer auf neutralem Platz
    st.seasons.forEach(function (x) {
      var d = x.cups && x.cups.dfl;
      if (d) d.rounds.forEach(function (r) { if (r.name === 'Finale') r.ties.forEach(function (t) { t.n = true; }); });
    });
    st.seasons.forEach(function (season, si) {
      var rep = null, prev = si > 0 ? st.seasons[si - 1] : null;
      // DFL-Pokal: in der Form mit Vorrunde (v = 3) heißen die Runden jetzt 1., 2., 3. Runde (gleicher Ablauf)
      var dc = season.cups && season.cups.dfl;
      if (dc && dc.v === 3 && dc.names[0] === 'Vorrunde') {
        var REN = { 'Vorrunde': '1. Runde', '1. Runde': '2. Runde', '2. Runde': '3. Runde' };
        dc.names = dc.names.map(function (n) { return REN[n] || n; });
        dc.rounds.forEach(function (r) { r.name = REN[r.name] || r.name; });
        FR.invalidateAll();
      }
      // DFL-Pokal einer früheren Form ohne Ergebnis: neu in der jetzigen Form auslosen (Termine wie im DFB-Pokal, Los
      // komplett zufällig). Die Wochen bleiben; in den Formen vor v = 4 rückt das Finale hinter die Saison (vor die
      // Pokalfinals), aus der Form mit 8 Runden fällt eine weg. Mit Ergebnissen: eine Form 4 lost ab jetzt zufällig weiter.
      if (dc && !(dc.v >= 5) && season.status !== 'closed') {
        var untouched = dc.rounds.every(function (r) { return r.ties.every(function (t) { return t.hg == null && t.ag == null; }); });
        if (untouched) {
          var w = dc.weeks.slice();
          if (w.length === FR.DFL_ROUNDS.length + 1) w.splice(w[1] % 1 ? 1 : 0, 1);
          if (w.length === FR.DFL_ROUNDS.length) {
            var dw = season.cups.dfb && season.cups.dfb.weeks;
            if (!(dc.v >= 4) && dw && dw.length) w[w.length - 1] = dw[dw.length - 1] - 0.5;
            dc.v = 5; dc.names = FR.DFL_ROUNDS.slice(); dc.weeks = w; dc.rounds = [];
            dc.teams = FR.dflField(season, prev, FR.ansehenAt(season.year));
            dc.rounds.push(FR.drawRound(season, dc, dc.teams, 0));
            FR.invalidateAll();
          }
        } else if (dc.v === 4) dc.v = 5;
      }
      // Startaufstellung (einmalig je Regelstand) neu ordnen
      if (season.status !== 'closed' && season.startOrder !== FR.START_ORDER) {
        var r0 = FR.ansehenAt(season.year), tags = FR.seasonTags(season, prev);
        FR.leaguesOf(season).forEach(function (l) { var pack = season.leagues[l.id]; pack.teams = FR.startOrder(l.id, pack.teams, tags, r0); });
        season.startOrder = FR.START_ORDER;
        FR.invalidateAll();
      }
      if (season.status !== 'closed' && FR.leaguesOf(season).some(function (l) { return season.leagues[l.id].fixed == null; })) FR.resetSchedule(season, prev);
      // die letzten beiden Spieltage als eigener Block
      if (season.status !== 'closed') FR.leaguesOf(season).forEach(function (l) { FR.splitFinalBlock(season.leagues[l.id]); });
      FR.leaguesOf(season).forEach(function (l) {
        season.leagues[l.id].days.forEach(function (day) { day.forEach(function (m) { if (m.length < 7) { m[4] = m[4] || 'Sa'; m[5] = m[5] || '15:30'; m[6] = ''; } }); });
        // Art der Termine wie in der Ligaeinstellung (früher „normal“, jetzt regional)
        if (season.status !== 'closed' && season.leagues[l.id].fixed != null) {
          var kinds = {};
          FR.slotsFor(l.id, season.leagues[l.id].teams.length).slots.forEach(function (x) { kinds[x[0] + '|' + x[1]] = x[2]; });
          season.leagues[l.id].days.forEach(function (day) { day.forEach(function (m) { if (m[6] !== 'gleich' && m[6] !== 'offen' && kinds[m[4] + '|' + m[5]]) m[6] = kinds[m[4] + '|' + m[5]]; }); });
        }
      });
      // Pokale der laufenden Saison einmalig auf die neuen Termine und das Heimrecht umstellen (nur offene Spiele drehen)
      var cupV = season.status !== 'closed' && season.cupRules !== FR.CUP_RULES;
      FR.cupList(season).forEach(function (cup) {
        var am = {};
        if (cupV && cup.key === 'dfb' && cup.rounds[0]) FR.dfbPots(season, cup).am.forEach(function (id) { am[id] = 1; });
        cup.rounds.forEach(function (r, ri) {
          if (!cupV && r.ties.every(function (t) { return t.k != null; })) return;
          rep = rep || FR.ansehenAt(season.year);
          if (cupV) r.ties.forEach(function (t) {
            if (t.hg != null || t.ag != null) return;
            var swap = cup.key === 'dfb' ? r.name !== 'Finale' && am[t.a] && !am[t.h] : (cup.key !== 'dfl' || (r.name !== 'Finale' && !(cup.v >= 5))) && FR.levelOf(season, t.a) > FR.levelOf(season, t.h);
            if (swap) { var x = t.h; t.h = t.a; t.a = x; }
          });
          FR.timeCupRound(cup, r.name, r.ties, rep, ri);
        });
      });
      if (cupV) { season.cupRules = FR.CUP_RULES; FR.syncFinals(season); }
      if (season.status !== 'closed') { FR.fixDfbField(season, st.seasons[st.seasons.indexOf(season) - 1] || null); FR.fixHomeRights(season); FR.refreshLand(season); FR.timeFinaltag(season); }
      Object.keys(season.relegation || {}).forEach(function (k) { season.relegation[k].legs.forEach(function (m) { if (m.length < 7) m[6] = 'top'; }); });
      // früheres Modell mit eigenem Ergebnis nach Verlängerung (eh/ea) umstellen
      FR.cupList(season).forEach(function (cup) {
        cup.rounds.forEach(function (r) {
          r.ties.forEach(function (t) {
            if (t.eh != null && t.ea != null) { t.hg = t.eh; t.ag = t.ea; t.nv = true; }
            if (t.hg == null || t.hg !== t.ag) { delete t.ph; delete t.pa; }
            delete t.eh; delete t.ea;
          });
        });
      });
      Object.keys(season.relegation || {}).forEach(function (k) {
        var tie = season.relegation[k], x = tie.ext || {};
        if (x.eh != null && x.ea != null) { tie.legs[1][2] = x.eh; tie.legs[1][3] = x.ea; x.nv = true; }
        delete x.eh; delete x.ea;
        tie.ext = x;
      });
    });
    return st;
  };

  function num(v) {
    if (v === '' || v == null) return null;
    var n = parseInt(v, 10);
    return isNaN(n) || n < 0 ? null : Math.min(n, 99);
  }
  FR.editable = function (season) { return season === FR.current(FR.state) && season.status !== 'closed'; };

  function changed(season) {
    FR.syncRelegation(season);
    FR.syncFinals(season);
    var p = FR.progress(season);
    season.status = p.done ? 'done' : 'running';
    FR.invalidate();
    FR.save();
  }

  FR.terminieren = function (season, lid) {
    if (!FR.editable(season) || !FR.terminNext(season, lid)) return false;
    FR.invalidate();
    FR.save();
    return true;
  };
  FR.setLeagueResult = function (season, lid, md, i, hg, ag) {
    if (!FR.editable(season)) return;
    var m = season.leagues[lid].days[md - 1][i];
    m[2] = num(hg); m[3] = num(ag);
    if (m[2] == null || m[3] == null) { m[2] = m[2] == null ? null : m[2]; m[3] = m[3] == null ? null : m[3]; }
    changed(season);
  };
  // alle Ergebnisse eines Spieltags löschen; gibt die Zahl der gelöschten Ergebnisse zurück
  FR.clearLeagueDay = function (season, lid, md) {
    if (!FR.editable(season)) return 0;
    var n = 0;
    season.leagues[lid].days[md - 1].forEach(function (m) { if (m[2] != null || m[3] != null) n++; m[2] = null; m[3] = null; });
    if (n) changed(season);
    return n;
  };
  FR.setRelegationResult = function (season, target, leg, hg, ag) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    var was = FR.tieNeedsExtra(tie);
    tie.legs[leg][2] = num(hg); tie.legs[leg][3] = num(ag);
    tie.ext = tie.ext || {};
    if (!FR.tieNeedsExtra(tie)) { delete tie.ext.ph; delete tie.ext.pa; }
    if (was || !FR.played(tie.legs[1]) || FR.tieNeedsExtra(tie)) delete tie.ext.nv;
    changed(season);
  };
  FR.setRelegationFlag = function (season, target, nv) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    tie.ext = tie.ext || {};
    tie.ext.nv = !!nv;
    changed(season);
  };
  FR.setRelegationPens = function (season, target, ph, pa) {
    if (!FR.editable(season)) return;
    var tie = season.relegation[target];
    tie.ext = tie.ext || {};
    tie.ext.ph = num(ph); tie.ext.pa = num(pa);
    if (tie.ext.ph == null || tie.ext.pa == null) { delete tie.ext.ph; delete tie.ext.pa; }
    changed(season);
  };
  // Entscheidungsspiel einer Liga (wie ein Pokalspiel: n.V., i.E.)
  FR.setDecider = function (season, lid, i, h, a) {
    var t = FR.deciders(season, lid)[i];
    if (!t || !FR.editable(season)) return;
    putScore(t, h, a);
    changed(season);
  };
  FR.setDeciderFlag = function (season, lid, i, nv) {
    var t = FR.deciders(season, lid)[i];
    if (!t || !FR.editable(season)) return;
    if (nv) t.nv = true; else delete t.nv;
    changed(season);
  };
  FR.setDeciderPens = function (season, lid, i, ph, pa) {
    var t = FR.deciders(season, lid)[i];
    if (!t || !FR.editable(season)) return;
    putPens(t, ph, pa);
    changed(season);
  };
  function cupTie(season, key, ri, ti) {
    var cup = FR.cupByKey(season, key);
    if (!FR.editable(season) || !FR.cupRoundEditable(cup, ri)) return null; // nur die laufende Runde
    return cup.rounds[ri].ties[ti];
  }
  // Pokal: Endergebnis setzen; bei Sieg entfällt ein Elfmeterschießen
  FR.setCupPair = function (season, key, ri, ti, pre, h, a) {
    var t = cupTie(season, key, ri, ti);
    if (!t) return;
    putScore(t, h, a);
    changed(season);
  };
  function putScore(t, h, a) {
    var was = t.hg != null && t.hg === t.ag; // n.V. gilt nur für den Stand, bei dem es gedrückt wurde: ein Gleichstand löscht es
    t.hg = num(h); t.ag = num(a);
    if (t.hg == null || t.ag == null || t.hg !== t.ag) { delete t.ph; delete t.pa; }
    if (was || t.hg == null || t.ag == null || t.hg === t.ag) delete t.nv;
  }
  FR.setCupFlag = function (season, key, ri, ti, nv) {
    var t = cupTie(season, key, ri, ti);
    if (!t) return;
    if (nv) t.nv = true; else delete t.nv;
    changed(season);
  };
  FR.setCupPens = function (season, key, ri, ti, ph, pa) {
    var t = cupTie(season, key, ri, ti);
    if (!t) return;
    putPens(t, ph, pa);
    changed(season);
  };
  function putPens(t, ph, pa) {
    t.ph = num(ph); t.pa = num(pa);
    if (t.ph == null || t.pa == null) { delete t.ph; delete t.pa; }
    else t.nv = true;
  }

  // ---------- Testwerkzeuge: Ergebnisse auswürfeln ----------
  // Reiner Zufall zum Testen, ohne Vereinsstärke: Tore nach Poisson mit üblichen Mittelwerten (Heim 1,42, Gast 1,12)
  function poisson(l, rnd) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return Math.min(k - 1, 9); }
  FR.simGoals = function (rnd) {
    rnd = rnd || Math.random;
    return [poisson(1.42, rnd), poisson(1.12, rnd)];
  };
  FR.simLeagues = function (season, onlyLid, onlyMd) {
    var rnd = Math.random;
    FR.leaguesOf(season).forEach(function (l) {
      if (onlyLid && l.id !== onlyLid) return;
      season.leagues[l.id].days.forEach(function (day, d) {
        if (onlyMd && d + 1 !== onlyMd) return;
        FR.autoTermin(season, l.id, d);
        day.forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; } });
      });
    });
    changed(season);
  };
  // Pokalspiel auswürfeln: bei Gleichstand Verlängerung, dann Elfmeterschießen
  FR.simCupTie = function (t, rnd) {
    rnd = rnd || Math.random;
    var g = FR.simGoals(rnd); t.hg = g[0]; t.ag = g[1];
    delete t.nv; delete t.ph; delete t.pa;
    if (t.hg === t.ag) {
      t.nv = true;
      var e = FR.simGoals(rnd);
      if (e[0] > 1 && e[1] <= 1) t.hg++; else if (e[1] > 1 && e[0] <= 1) t.ag++;
      if (t.hg === t.ag) { t.ph = 3 + Math.floor(rnd() * 3); t.pa = t.ph + (rnd() < 0.5 ? 1 : -1); if (t.pa < 0) t.pa = t.ph + 1; }
    }
  };
  var simTie = FR.simCupTie;
  FR.simCups = function (season) {
    var rnd = Math.random;
    FR.cupList(season).forEach(function (cup) {
      var guard = 0;
      while (guard++ < 10) {
        var r = cup.rounds[cup.rounds.length - 1];
        if (r) r.ties.forEach(function (t) { if (!FR.cupWinner(t)) simTie(t, rnd); });
        if (!FR.drawNext(season, cup.key)) break;
      }
    });
    changed(season);
  };
  FR.simRelegation = function (season) {
    FR.syncRelegation(season);
    var rnd = Math.random, dec = FR.openDeciders(season);
    dec.forEach(function (lid) { FR.deciders(season, lid).forEach(function (t) { if (!FR.cupWinner(t)) simTie(t, rnd); }); });
    if (dec.length) FR.syncRelegation(season); // jetzt stehen die Zweiten fest
    FR.relTies(season).forEach(function (x) {
      var tie = x[1];
      tie.legs.forEach(function (m) { if (!FR.played(m)) { var g = FR.simGoals(rnd); m[2] = g[0]; m[3] = g[1]; } });
      if (FR.tieNeedsExtra(tie) && !FR.tieWinner(tie)) tie.ext = { nv: true, ph: 5, pa: 4 };
    });
    changed(season);
  };
  FR.simSeason = function (season) {
    FR.simLeagues(season);
    FR.simRelegation(season);
    FR.simCups(season);
  };
  // Nur für „Jahr simulieren“ und die Tests (im Saisonabschluss wählt der Nutzer alles selbst): offene Plätze der Amateur-
  // Aufsteiger nach Ansehen auffüllen: der nächste Platz geht immer an ein Bundesland, das bisher am
  // wenigsten hat, so verteilen sie sich gleichmäßig. Schon Gewähltes bleibt. Liefert die Zahl der neuen.
  // plan: nur bei der Umstellung auf acht Oberligen (FR.olsPlan)
  FR.fillPicks = function (season, plan) {
    plan = plan || FR.transitionPlan(season);
    var rep = FR.ansehenAt(season.year), n = 0;
    season.picks = season.picks || {};
    Object.keys(plan.need).forEach(function (rg) {
      var rule = FR.pickRule(season, rg, plan), list = [];
      (season.picks[rg] || []).forEach(function (id) { if (FR.TEAMS[id] && rule.ok(list.concat(id))) list.push(id); });
      var cands = FR.amateurCandidates(season, rg, plan).filter(function (id) { return list.indexOf(id) < 0; }).sort(function (a, b) { return (rep[b] || 0) - (rep[a] || 0); });
      var have = function (id) { var st = FR.team(id).bl; return list.filter(function (x) { return FR.team(x).bl === st; }).length; };
      while (list.length < rule.need && cands.length) {
        var few = Math.min.apply(null, rule.states.filter(function (st) { return cands.some(function (id) { return FR.team(id).bl === st; }); }).map(function (st) { return list.filter(function (x) { return FR.team(x).bl === st; }).length; }));
        var next = cands.filter(function (id) { return have(id) === few; })[0];
        list.push(next); cands.splice(cands.indexOf(next), 1); n++;
      }
      season.picks[rg] = list;
    });
    FR.invalidate();
    FR.save();
    return n;
  };
  FR.openPicks = function (season) {
    var plan = FR.transitionPlan(season), n = 0;
    Object.keys(plan.need).forEach(function (rg) { n += Math.max(0, plan.need[rg] - ((season.picks || {})[rg] || []).length); });
    return n;
  };
  // Test: Amateur-Aufsteiger automatisch nach Ansehen wählen
  FR.autoPicks = function (season) { season.picks = {}; FR.fillPicks(season); };
})(globalThis.FR = globalThis.FR || {});
