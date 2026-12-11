/* Fußballrechner – Oberfläche: Grundgerüst, Navigation, Bausteine. */
(function (FR) {
  'use strict';
  var UI = FR.UI = { pages: {}, viewIdx: null, opts: {} };
  var esc = FR.esc;

  UI.viewSeason = function () {
    var s = FR.state.seasons;
    if (UI.viewIdx == null || UI.viewIdx >= s.length) return s[s.length - 1];
    return s[UI.viewIdx];
  };
  UI.isCurrentView = function () { return UI.viewSeason() === FR.current(FR.state); };

  // ---------- Bausteine ----------
  UI.crest = function (id, cls) {
    var t = FR.team(id);
    return t.crest ? '<img class="crest ' + (cls || '') + '" src="' + esc(t.crest) + '" alt="" loading="lazy">' : '<span class="crest ' + (cls || '') + '"></span>';
  };
  UI.club = function (id, o) {
    o = o || {};
    var name = o.short ? FR.shortName(id) : FR.nameOf(id);
    return '<a class="club" href="#/verein/' + id + '" title="' + esc(FR.nameOf(id)) + '">' + UI.crest(id, o.cls) + '<span class="club-name">' + esc(name) + '</span></a>';
  };
  UI.leagueLink = function (lid, label) { return '<a href="#/liga/' + lid + '">' + esc(label || FR.L[lid].name) + '</a>'; };
  UI.form = function (f) { return '<span class="form">' + (f || []).map(function (x) { return '<i class="' + x + '">' + x + '</i>'; }).join('') + '</span>'; };
  // Zonen einer Tabelle: feste Zonen oben, darunter aus dem (vorläufigen) Wechselplan
  var planMemo = {};
  UI.planFor = function (season) {
    var k = season.year + ':' + FR.version;
    if (!planMemo[k]) planMemo = {}, planMemo[k] = FR.transitionPlan(season);
    return planMemo[k];
  };
  UI.zonesFor = function (season, lid, rows) {
    var out = {};
    var z = FR.ZONES[lid];
    if (z) {
      rows.forEach(function (r) { for (var i = 0; i < z.length; i++) if (r.pl >= z[i][0] && r.pl <= z[i][1]) out[r.id] = z[i][2]; });
      return out;
    }
    var plan = UI.planFor(season);
    plan.moves.forEach(function (m) { if (m.from === lid) out[m.id] = m.type === 'up' ? 'up' : 'down'; });
    if (FR.L[lid].level === 5) rows.forEach(function (r) { if (r.pl === 2 && !out[r.id]) out[r.id] = 'rel'; });
    return out;
  };
  UI.legendFor = function (lid) {
    var l = FR.L[lid];
    var items = [];
    if (lid === 'BL') items = [['var(--green)', 'Champions League'], ['var(--blue)', 'Europa League'], ['var(--violet)', 'Conference League'], ['var(--red)', 'Abstieg']];
    else if (l.level <= 3) items = [['var(--green)', 'Aufstieg'], ['var(--red)', 'Abstieg']];
    else if (l.level === 4) items = [['var(--green)', 'Aufstieg'], ['var(--red)', 'Abstieg (Anzahl hängt von der 3. Bundesliga ab)']];
    else items = [['var(--green)', 'Aufstieg'], ['var(--amber)', 'Relegation zur 4. Liga'], ['var(--red)', 'Abstieg in die Amateurliga (Anzahl je nach Saison)']];
    return '<div class="legend">' + items.map(function (i) { return '<span style="--c:' + i[0] + '">' + esc(i[1]) + '</span>'; }).join('') + '</div>';
  };

  UI.table = function (season, lid, rows, o) {
    o = o || {};
    var rep = FR.ansehenAt(season.year);
    var head = '<tr><th>#</th><th class="l">Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Diff</th><th>Pkt</th>' +
      (o.form ? '<th class="l">Form</th>' : '') + (o.rep ? '<th>Ansehen</th>' : '') + '</tr>';
    var zones = o.noZones || o.side ? {} : UI.zonesFor(season, lid, FR.table(season, lid));
    var body = rows.map(function (r) {
      var z = zones[r.id] || '';
      return '<tr class="' + (z ? 'z-' + z : '') + (o.mark && o.mark.indexOf(r.id) >= 0 ? ' mark' : '') + '">' +
        '<td class="pos">' + r.pl + '</td><td class="l team">' + UI.club(r.id) + '</td>' +
        '<td>' + r.sp + '</td><td>' + r.s + '</td><td>' + r.u + '</td><td>' + r.n + '</td>' +
        '<td>' + r.tg + ':' + r.gt + '</td><td>' + FR.signed(r.tg - r.gt) + '</td><td class="pts">' + r.pkt + '</td>' +
        (o.form ? '<td class="l">' + UI.form(r.form) + '</td>' : '') +
        (o.rep ? '<td class="muted">' + FR.fmt(rep[r.id]) + '</td>' : '') + '</tr>';
    }).join('');
    return '<table class="t"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  };

  // Ergebnisfelder. key bestimmt, wohin das Ergebnis geschrieben wird.
  UI.scoreInputs = function (key, hg, ag, editable, pre) {
    pre = pre || '';
    if (!editable) return '<span class="res-static">' + (hg == null ? '–:–' : hg + ':' + ag) + '</span>';
    var f = function (side, v) {
      return '<input class="score' + (v != null ? ' filled' : '') + '" data-k="' + esc(key + '|' + side) + '" inputmode="numeric" maxlength="2" autocomplete="off" value="' + (v == null ? '' : v) + '" aria-label="Tore">';
    };
    return f(pre + 'h', hg) + '<span class="colon">:</span>' + f(pre + 'a', ag);
  };
  UI.gameRow = function (o) {
    // o: {h, a, hg, ag, key, editable, time, extra, winner, tag}
    var hw = o.winner && o.winner === o.h, aw = o.winner && o.winner === o.a;
    return '<div class="game' + (o.hg != null ? ' done' : '') + '">' +
      '<span class="time">' + esc(o.time || '') + '</span>' +
      '<span class="home' + (hw ? ' winner' : '') + '">' + UI.club(o.h) + '</span>' +
      '<span class="res">' + UI.scoreInputs(o.key, o.hg, o.ag, o.editable) + '</span>' +
      '<span class="away' + (aw ? ' winner' : '') + '">' + UI.club(o.a) + (o.tag ? ' <span class="tag">' + esc(o.tag) + '</span>' : '') + '</span>' +
      (o.extra || '') + '</div>';
  };

  UI.toast = function (text) {
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = text;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  };
  UI.confirm = function (title, text, okLabel, cb) {
    var back = document.createElement('div');
    back.className = 'dialog-back';
    back.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
      '<div class="actions"><button class="btn" data-x="no">Abbrechen</button><button class="btn pri" data-x="yes">' + esc(okLabel) + '</button></div></div>';
    document.body.appendChild(back);
    back.addEventListener('click', function (e) {
      var b = e.target.closest('[data-x]');
      if (!b && e.target !== back) return;
      back.remove();
      if (b && b.getAttribute('data-x') === 'yes') cb();
    });
    back.querySelector('[data-x="yes"]').focus();
  };

  // ---------- Navigation ----------
  UI.route = function () {
    var h = decodeURIComponent((location.hash || '#/start').slice(2));
    var parts = h.split('/').filter(Boolean);
    return parts.length ? parts : ['start'];
  };
  UI.go = function (hash) { if (location.hash === hash) UI.render(); else location.hash = hash; };

  var MAIN = [['start', 'Start'], ['liga', 'Ligen'], ['pokal', 'Pokale'], ['termine', 'Termine'], ['vereine', 'Vereine'],
    ['archiv', 'Archiv'], ['ansehen', 'Ansehen'], ['abschluss', 'Saisonabschluss'], ['einstellungen', 'Einstellungen']];

  function headerHTML(route) {
    var cur = FR.current(FR.state);
    var done = cur.status === 'done';
    var nav = MAIN.map(function (m) {
      if (m[0] === 'abschluss' && !done && route[0] !== 'abschluss') return '';
      var on = route[0] === m[0] || (m[0] === 'vereine' && route[0] === 'verein');
      var href = m[0] === 'liga' ? '#/liga/' + (UI.lastLeague || 'BL') : m[0] === 'pokal' ? '#/pokal/' + encodeURIComponent(UI.lastCup || 'dfb') : '#/' + m[0];
      return '<a href="' + href + '" class="' + (on ? 'on' : '') + (m[0] === 'abschluss' ? ' attn' : '') + '">' + m[1] + '</a>';
    }).join('');
    var opts = FR.state.seasons.map(function (s, i) {
      var sel = UI.viewSeason() === s ? ' selected' : '';
      return '<option value="' + i + '"' + sel + '>' + s.name + (i === FR.state.seasons.length - 1 ? ' (aktuell)' : '') + '</option>';
    }).reverse().join('');
    var sub = '';
    if (route[0] === 'liga') {
      sub = FR.LEAGUES.map(function (l) { return '<a href="#/liga/' + l.id + '/' + (route[2] || 'tabelle') + '" class="' + (route[1] === l.id ? 'on' : '') + '">' + esc(l.name) + '</a>'; }).join('');
    } else if (route[0] === 'pokal') {
      var s = UI.viewSeason();
      sub = '<a href="#/pokal/dfb" class="' + (route[1] === 'dfb' || !route[1] ? 'on' : '') + '">DFB-Pokal</a><span class="sep"></span>' +
        FR.STATES.filter(function (st) { return s.cups.land && s.cups.land[st]; }).map(function (st) {
          return '<a href="#/pokal/' + encodeURIComponent(st) + '" class="' + (route[1] === st ? 'on' : '') + '">' + esc(st) + '</a>';
        }).join('');
    }
    return '<div class="top-row"><a class="brand" href="#/start"><span class="brand-mark"></span>Fußballrechner</a>' +
      '<nav class="mainnav">' + nav + '</nav>' +
      '<div class="top-tools"><select class="season-pick" data-act-change="season" aria-label="Saison ansehen">' + opts + '</select>' +
      '<span class="save-dot" id="saveDot">gespeichert</span></div></div>' +
      (sub ? '<nav class="subnav">' + sub + '</nav>' : '');
  }

  UI.render = function () {
    var route = UI.route();
    if (route[0] === 'liga' && route[1]) UI.lastLeague = route[1];
    if (route[0] === 'pokal' && route[1]) UI.lastCup = route[1];
    var page = UI.pages[route[0] === 'verein' ? 'verein' : route[0]] || UI.pages.start;
    var main = document.getElementById('main');
    var html;
    try { html = page(route); }
    catch (e) { console.error(e); html = '<div class="card"><div class="empty">Diese Seite konnte nicht angezeigt werden: ' + esc(e.message) + '</div></div>'; }
    document.getElementById('top').innerHTML = headerHTML(route);
    main.innerHTML = html;
    if (UI.after) { var fn = UI.after; UI.after = null; fn(); }
    UI.setSaveState(UI.saveState || 'gespeichert');
  };
  UI.setSaveState = function (s) {
    UI.saveState = s;
    var el = document.getElementById('saveDot');
    if (!el) return;
    el.textContent = s === 'speichert' ? 'speichert…' : s === 'ungespeichert' ? 'ungespeichert' : s === 'fehler' ? 'Speichern fehlgeschlagen' : 'gespeichert';
    el.className = 'save-dot' + (s === 'fehler' ? ' err' : s === 'gespeichert' ? '' : ' busy');
  };

  // ---------- Ergebnis-Eingabe ----------
  UI.actions = {};
  function scoreKeys() { return Array.prototype.map.call(document.querySelectorAll('.score[data-k]'), function (el) { return el.getAttribute('data-k'); }); }
  function focusKey(k, select) {
    var el = document.querySelector('.score[data-k="' + CSS.escape(k) + '"]');
    if (el) { el.focus(); if (select) el.select(); }
    return el;
  }
  UI.applyScore = function (key, value) {
    var p = key.split('|');
    var season = FR.current(FR.state);
    var side = p[p.length - 1];
    if (p[0] === 'L') {
      var m = season.leagues[p[1]].days[+p[2] - 1][+p[3]];
      FR.setLeagueResult(season, p[1], +p[2], +p[3], side === 'h' ? value : m[2], side === 'a' ? value : m[3]);
    } else if (p[0] === 'R') {
      var tie = season.relegation[p[1]];
      if (p[2] === 'x') FR.setRelegationExtra(season, p[1], side, value);
      else { var leg = tie.legs[+p[2]]; FR.setRelegationResult(season, p[1], +p[2], side === 'h' ? value : leg[2], side === 'a' ? value : leg[3]); }
    } else if (p[0] === 'C') {
      var fieldMap = { h: 'hg', a: 'ag', eh: 'eh', ea: 'ea', ph: 'ph', pa: 'pa' };
      FR.setCupResult(season, p[1], +p[2], +p[3], fieldMap[side], value);
    }
  };

  UI.bind = function () {
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (el.classList && el.classList.contains('score')) {
        var v = el.value.replace(/\D/g, '').slice(0, 2);
        el.value = v;
        var key = el.getAttribute('data-k');
        UI.applyScore(key, v);
        var advance = v.length >= 1 && UI.opts.autoAdvance !== false && !(v === '1' && UI.opts.twoDigits);
        UI.render();
        var keys = scoreKeys();
        var i = keys.indexOf(key);
        if (advance && i >= 0 && i + 1 < keys.length) focusKey(keys[i + 1], true);
        else focusKey(key, false);
        return;
      }
      var f = el.getAttribute && el.getAttribute('data-filter');
      if (f && UI.filters[f]) UI.filters[f](el);
    });
    document.addEventListener('keydown', function (e) {
      var el = e.target;
      if (!el.classList || !el.classList.contains('score')) return;
      if (e.key === 'Enter' || e.key === 'ArrowRight' && el.selectionStart === el.value.length) {
        var keys = scoreKeys(), i = keys.indexOf(el.getAttribute('data-k'));
        if (i + 1 < keys.length) { e.preventDefault(); focusKey(keys[i + 1], true); }
      } else if (e.key === 'ArrowLeft' && el.selectionStart === 0) {
        var ks = scoreKeys(), j = ks.indexOf(el.getAttribute('data-k'));
        if (j > 0) { e.preventDefault(); focusKey(ks[j - 1], true); }
      }
    });
    document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('score')) e.target.select(); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (!b) return;
      var act = UI.actions[b.getAttribute('data-act')];
      if (act) { e.preventDefault(); act(b, e); }
    });
    document.addEventListener('change', function (e) {
      var el = e.target;
      var a = el.getAttribute('data-act-change');
      if (a && UI.actions[a]) UI.actions[a](el, e);
      var nav = el.getAttribute('data-nav');
      if (nav != null) UI.go(el.value);
    });
    window.addEventListener('hashchange', function () { UI.render(); window.scrollTo(0, 0); });
  };
  UI.filters = {};
  UI.actions.season = function (el) { UI.viewIdx = +el.value; UI.render(); };
})(globalThis.FR = globalThis.FR || {});
