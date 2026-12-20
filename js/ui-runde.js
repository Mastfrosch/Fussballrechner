/* Fußballrechner – Spielrunde: alles, was gerade dran ist, auf einer Seite (Ligen, Pokale, Relegation).
   Eine Runde ist intern eine Spielwoche; angezeigt wird nur, was in ihr gespielt wird. */
(function (FR) {
  'use strict';
  var UI = FR.UI, esc = FR.esc;

  // Wochen mit Inhalt
  function rounds(season) {
    return UI.weekPlan(season).filter(function (w) { return w.leagues.length || w.cups.length || w.rel.length; });
  }
  // Erste Runde mit offenen Spielen oder fehlender Auslosung; -1 wenn alles gespielt ist
  UI.currentRound = function (season) {
    var W = UI.weekPlan(season);
    for (var i = 0; i < W.length; i++) if (W[i].open > 0 || W[i].pending > 0) return i;
    return -1;
  };
  function common(list) {
    var n = {}, best = null;
    list.forEach(function (x) { n[x] = (n[x] || 0) + 1; if (best == null || n[x] > n[best]) best = x; });
    return best;
  }
  // Kurzbeschreibung einer Runde, z. B. "Bundesliga 5. Spieltag + 8 Ligen · DFB-Pokal 2. Runde"
  UI.roundLabel = function (season, w) {
    var parts = [];
    if (w.leagues.length) {
      var first = w.leagues.filter(function (x) { return x.lid === 'BL'; })[0] || w.leagues[0];
      var more = w.leagues.length - 1;
      parts.push(FR.L[first.lid].name + ' ' + first.md + '. Spieltag' + (more ? ' + ' + more + (more === 1 ? ' Liga' : ' Ligen') : ''));
    }
    var dfb = w.cups.filter(function (x) { return x.cup.key === 'dfb'; })[0];
    var land = w.cups.filter(function (x) { return x.cup.key !== 'dfb'; });
    if (dfb && land.length && dfb.cup.names[dfb.ri] === 'Finale') parts.push('Pokalfinals');
    else {
      if (dfb) parts.push('DFB-Pokal ' + dfb.cup.names[dfb.ri]);
      if (land.length) parts.push('Landespokale ' + common(land.map(function (x) { return x.cup.names[x.ri]; })));
    }
    if (w.rel.length) parts.push('Relegation ' + (w.rel[0].leg ? 'Rückspiel' : 'Hinspiel'));
    return parts.join(' · ');
  };
  // Kann die Runde ri eines Pokals jetzt ausgelost werden?
  function drawable(cup, ri) { var last = cup.rounds[cup.rounds.length - 1]; return ri === cup.rounds.length && last && FR.cupRoundDone(last); }

  function count(list) {
    var p = 0;
    list.forEach(function (x) { if (x) p++; });
    return p;
  }

  UI.pages.runde = function (route) {
    var season = UI.viewSeason();
    var W = UI.weekPlan(season), list = rounds(season);
    var cur = UI.currentRound(season);
    var i = route[1] != null && W[+route[1]] ? +route[1] : cur >= 0 ? cur : list[list.length - 1].i;
    var w = W[i];
    var pos = list.indexOf(w), prev = list[pos - 1], next = list[pos + 1];
    var editable = FR.editable(season);
    var draws = w.cups.filter(function (x) { return !x.cup.rounds[x.ri] && drawable(x.cup, x.ri); });

    var opts = list.map(function (x) {
      var done = !x.open && !x.pending;
      return '<option value="#/runde/' + x.i + '"' + (x === w ? ' selected' : '') + '>' + esc(UI.roundLabel(season, x)) + (done ? ' ✓' : '') + '</option>';
    }).join('');
    var bar = '<div class="card round-bar"><a class="btn small' + (prev ? '' : ' off') + '" href="' + (prev ? '#/runde/' + prev.i : '#/runde/' + i) + '" aria-label="Vorherige Runde">‹ Vorherige</a>' +
      '<select class="field" data-nav aria-label="Runde wählen">' + opts + '</select>' +
      '<a class="btn small' + (next ? '' : ' off') + '" href="' + (next ? '#/runde/' + next.i : '#/runde/' + i) + '" aria-label="Nächste Runde">Nächste ›</a>' +
      (cur >= 0 && cur !== i ? '<a class="btn small" href="#/runde">Zur aktuellen Runde</a>' : '') +
      '<span class="muted" title="Mit den Pfeiltasten ← → blätterst du durch die Runden">' + (w.open ? w.open + (w.open === 1 ? ' Spiel offen' : ' Spiele offen') : w.pending ? 'noch nicht alles ausgelost' : 'alles gespielt') + '</span><span class="grow"></span>' +
      (editable && draws.length ? '<button class="btn small pri" data-act="drawRound" data-w="' + i + '">' + (draws.length === 1 ? esc(draws[0].cup.name) + ' auslosen' : draws.length + ' Pokale auslosen') + '</button>' : '') +
      (editable && (w.open || draws.length) ? '<button class="btn small" data-act="simRoundAll" data-w="' + i + '">' + (draws.length ? 'Auslosen und alles simulieren' : 'Offene Spiele dieser Runde simulieren') + '</button>' : '') + '</div>';

    var head = '<div class="page-head"><h1>Spielrunde</h1><span class="sub">' + season.name + ' · ' + esc(UI.roundLabel(season, w)) + '</span></div>';
    var doneBanner = '';
    if (cur < 0 && editable) doneBanner = '<div class="banner"><div class="grow"><strong>Alle Spiele der Saison ' + season.name + ' sind gespielt.</strong><br>Im Saisonabschluss wählst du die Aufsteiger aus den Amateurligen und startest die neue Saison.</div><a class="btn pri" href="#/abschluss">Zum Saisonabschluss</a></div>';

    // Ligen
    var leagues = w.leagues.map(function (x) {
      var day = season.leagues[x.lid].days[x.md - 1];
      var played = count(day.map(FR.played));
      return '<div class="card"><div class="card-head"><h2><a href="#/liga/' + x.lid + '/tabelle/' + x.md + '">' + esc(FR.L[x.lid].name) + '</a></h2><span class="muted">' + x.md + '. Spieltag</span>' +
        '<span class="tag">' + played + ' von ' + day.length + '</span><span class="grow"></span>' +
        (editable && FR.dayOpen(season, x.lid, x.md) ? UI.terminButton(season, x.lid) + ' ' : '') +
        (editable && played < day.length ? '<button class="btn small" data-act="simLeagueDay" data-lid="' + x.lid + '" data-md="' + x.md + '">Simulieren</button>' : '') + '</div>' +
        '<div class="games">' + UI.leagueDayGames(season, x.lid, x.md) + '</div></div>';
    }).join('');

    // Pokale
    var cupCard = function (x) {
      var cup = x.cup, r = cup.rounds[x.ri], name = cup.names[x.ri];
      var title = '<h2><a href="#/pokal/' + encodeURIComponent(cup.key) + '">' + esc(cup.key === 'dfb' ? 'DFB-Pokal' : cup.key) + '</a></h2><span class="muted">' + esc(name) + '</span>';
      if (!r) {
        var can = drawable(cup, x.ri);
        var last = cup.rounds[cup.rounds.length - 1];
        return '<div class="card"><div class="card-head">' + title + '<span class="grow"></span>' +
          (editable && can ? '<button class="btn small pri" data-act="drawOne" data-key="' + esc(cup.key) + '">Auslosen</button>' : '') + '</div>' +
          '<div class="card-body note">' + (can ? 'Bereit zur Auslosung.' : 'Wird ausgelost, sobald ' + (last ? 'die ' + esc(last.name) : 'die Runde davor') + ' fertig ist.') + '</div></div>';
      }
      var won = count(r.ties.map(FR.cupWinner));
      var live = editable && x.ri === cup.rounds.length - 1;
      var btns = '';
      if (live && !r.ties.some(function (t) { return t.hg != null; })) btns += '<button class="btn small" data-act="redraw" data-key="' + esc(cup.key) + '">Neu auslosen</button>';
      if (live && won < r.ties.length) btns += '<button class="btn small" data-act="simCupRound" data-key="' + esc(cup.key) + '">Simulieren</button>';
      return '<div class="card round"><div class="card-head">' + title + '<span class="tag">' + won + ' von ' + r.ties.length + '</span><span class="grow"></span>' + btns + '</div>' +
        '<div class="games' + (r.ties.length > 8 ? ' cols2' : '') + '">' + UI.cupRoundGames(season, cup, x.ri) + '</div></div>';
    };
    var dfb = w.cups.filter(function (x) { return x.cup.key === 'dfb'; });
    var land = w.cups.filter(function (x) { return x.cup.key !== 'dfb'; });
    var cups = dfb.map(cupCard).join('');
    var landHtml = '';
    if (land.length) {
      var drawn = land.filter(function (x) { return x.cup.rounds[x.ri]; });
      var notDrawn = land.filter(function (x) { return !x.cup.rounds[x.ri]; });
      var ready = notDrawn.filter(function (x) { return drawable(x.cup, x.ri); });
      landHtml = '<h2 class="sec-title">Landespokale <span class="muted">' + land.length + '</span></h2>' +
        (notDrawn.length ? '<div class="card"><div class="card-head"><h2>Noch nicht ausgelost</h2><span class="grow"></span>' +
          (editable && ready.length ? '<button class="btn small pri" data-act="drawRound" data-w="' + i + '">' + (ready.length === 1 ? 'Auslosen' : ready.length + ' Pokale auslosen') + '</button>' : '') + '</div>' +
          '<div class="card-body">' + notDrawn.map(function (x) {
            var last = x.cup.rounds[x.cup.rounds.length - 1];
            return '<div class="inline" style="padding:2px 0"><a href="#/pokal/' + encodeURIComponent(x.cup.key) + '" style="width:220px">' + esc(x.cup.key) + '</a><span class="muted">' + esc(x.cup.names[x.ri]) + ': ' +
              (drawable(x.cup, x.ri) ? 'bereit zur Auslosung' : 'erst die ' + esc(last ? last.name : 'Runde davor') + ' fertig spielen') + '</span></div>';
          }).join('') + '</div></div>' : '') +
        (drawn.length ? '<div class="grid runde-grid">' + drawn.map(cupCard).join('') + '</div>' : '');
    }
    // Relegation
    var targets = [];
    w.rel.forEach(function (x) { if (targets.indexOf(x.target) < 0) targets.push(x.target); });
    var rel = targets.map(function (t) { return UI.relegationBox(season, t); }).join('');

    var body = '';
    if (leagues) body += '<div class="grid runde-grid">' + leagues + '</div>';
    if (cups) body += '<div class="grid">' + cups + '</div>';
    if (landHtml) body += landHtml;
    if (rel) body += '<div class="grid runde-grid">' + rel + '</div>';
    return head + doneBanner + bar + '<div class="runde">' + body + '</div>';
  };

  // Pfeiltasten links/rechts blättern durch die Runden
  if (globalThis.document) document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (UI.route()[0] !== 'runde' || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('.dialog-back')) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    var a = document.querySelector('.round-bar a[aria-label="' + (e.key === 'ArrowLeft' ? 'Vorherige' : 'Nächste') + ' Runde"]:not(.off)');
    if (a) { e.preventDefault(); location.hash = a.getAttribute('href'); }
  });
  function rerender() { var y = window.scrollY; UI.render(); window.scrollTo(0, y); }
  UI.actions.simLeagueDay = function (b) { FR.simLeagues(FR.current(FR.state), b.getAttribute('data-lid'), +b.getAttribute('data-md')); rerender(); };
  UI.actions.simCupRound = function (b) { FR.simCupRound(FR.current(FR.state), b.getAttribute('data-key')); rerender(); };
  UI.actions.simRoundAll = function (b) {
    var s = FR.current(FR.state), wk = +b.getAttribute('data-w');
    FR.drawWeek(s, wk); // fällige Pokalrunden dieser Runde zuerst auslosen
    var n = FR.simWeek(s, wk);
    rerender();
    UI.toast(n + (n === 1 ? ' Spiel' : ' Spiele') + ' simuliert');
  };
  UI.actions.drawOne = function (b) { FR.drawNext(FR.current(FR.state), b.getAttribute('data-key')); FR.invalidate(); FR.save(); rerender(); UI.toast('Ausgelost'); };
  UI.actions.drawRound = function (b) {
    var n = FR.drawWeek(FR.current(FR.state), +b.getAttribute('data-w'));
    rerender();
    UI.toast(n === 1 ? 'Ausgelost' : n + ' Pokale ausgelost');
  };
})(globalThis.FR = globalThis.FR || {});
