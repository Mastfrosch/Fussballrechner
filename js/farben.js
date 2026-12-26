/* Fußballrechner – Farben und Aussehen (Standard hell, nicht weiß; eigene Wahl unter Hauptmenü → Einstellungen).
   Im Stylesheet stehen statt fester Farben Variablen, deren Name die Farbe auf weißem Grund nennt:
     --b-f1f4f8 Fläche, --l-c9d2dd Linie, --t-3d4a5c Schrift, --p-9b1c1c_fdecea Schrift auf einer getönten Fläche,
     --k-green-13 Farbe zu 13 % über der Kachel, --m-222222 / --mt-8a8a8a Fläche und Schrift im Hauptmenü.
   F.css() rechnet daraus die Werte passend zu F.TON aus; Schrift bekommt immer genug Kontrast.
   Die Liste der Namen und die fertigen Werte in css/app.css schreibt tools/farben.js. */
(function (FR) {
  'use strict';
  var F = FR.farben = {};
  F.LISTE = [/*LISTE*/'b-9fd0b0', 'b-b9c3cf', 'b-b9c4d2', 'b-c9d1db', 'b-c9d2de', 'b-cfe0f6', 'b-d3dbe6', 'b-dbe3ee', 'b-dbe8f8', 'b-dcefe3', 'b-dfe1e5', 'b-e1f3e8', 'b-e3e9f0', 'b-e4eefa', 'b-e6eaf0', 'b-e6ebf1', 'b-e6eefc', 'b-e8edf3', 'b-e8f6ef', 'b-e9edf2', 'b-eaf1fa', 'b-eef1f5', 'b-eef2f6', 'b-eef8f1', 'b-f1f4f8', 'b-f3e8fb', 'b-f6f7f9', 'b-f6f8fb', 'b-f8e3a6', 'b-f8fafc', 'b-fbd9b8', 'b-fbeceb', 'b-fbefc7', 'b-fbf1d4', 'b-fbfcfe', 'b-fdd9c2', 'b-fde2e0', 'b-fde3cc', 'b-fde9d6', 'b-fdecea', 'b-ffefc7', 'b-fff1cc', 'b-fff1e0', 'b-fff3e4', 'b-fff4ea', 'b-fff7e6', 'b-fff7ec', 'b-fff7ef', 'b-fffdf2', 'k-f2c200-16', 'k-f2c200-24', 'k-f2c200-28', 'k-f2c200-30', 'k-ff7a00-12', 'k-green-13', 'k-green-14', 'k-green-16', 'k-red-10', 'k-red-11', 'k-red-13', 'k-red-14', 'k-z-cl-13', 'k-z-ecl-13', 'k-z-el-13', 'l-aeb1b7', 'l-b9c3cf', 'l-b9d8c3', 'l-c3cdd9', 'l-c4ceda', 'l-c9d2dd', 'l-c9d2de', 'l-c9dcf2', 'l-d5dce5', 'l-d5dce6', 'l-dfe5ec', 'l-e3e8ee', 'l-eef1f5', 'l-f1dfa6', 'l-ffd0a3', 'm-000000', 'm-0b0b0b', 'm-0d0d0d', 'm-111111', 'm-121212', 'm-141414', 'm-161616', 'm-1b1b1b', 'm-1d1d1d', 'm-1e1e1e', 'm-222222', 'm-242424', 'm-262626', 'm-2c2c2c', 'm-343434', 'm-4a4a4a', 'mt-5a5a5a', 'mt-5f5f5f', 'mt-6d6d6d', 'mt-7a7a7a', 'mt-8a8a8a', 'mt-8f8f8f', 'mt-9a9a9a', 'mt-b5b5b5', 'mt-bdbdbd', 'mt-c9c9c9', 'mt-cfcfcf', 'mt-d1d1d1', 'mt-e8e8e8', 'mt-ececec', 'mt-ffffff', 'p-16643f_green-16', 'p-17673a_dcefe3', 'p-1d4f86_cfe0f6', 'p-1d4f86_dbe8f8', 'p-1f6b3e_e1f3e8', 'p-24578f_e4eefa', 'p-2b4f8a_e6eefc', 'p-3d4a5c_eef1f5', 'p-3d4a5c_eef2f6', 'p-3d4a5c_f6f8fb', 'p-4b5869_f6f7f9', 'p-4b596b_e6eaf0', 'p-4b596b_eef1f5', 'p-5a6778_f6f8fb', 'p-5b3a7a_f3e8fb', 'p-6a7686_eef1f5', 'p-6b4f00_f2c200-28', 'p-6b4f00_f8e3a6', 'p-6b4f00_fbefc7', 'p-7d5d07_fbf1d4', 'p-8a4300_fbd9b8', 'p-8a4300_fde3cc', 'p-8a5a00_fff1cc', 'p-8a5a00_fff7e6', 'p-9a4a00_fde9d6', 'p-9b1c1c_red-10', 'p-9b1c1c_red-13', 'p-9b1c1c_red-14', 'p-9b2c22_fde2e0', 'p-9b2c22_fdecea', 'p-a34e00_fff1e0', 'p-accent_fff4ea', 'p-mute_f1f4f8', 'p-mute_f6f8fb', 'p-red_fdecea', 't-1d3b6e', 't-237a43', 't-3aa66a', 't-3d4a5c', 't-4a5f7a', 't-4b5663', 't-4b596b', 't-6b7684', 't-6b7a8c', 't-7f93b2', 't-8a4300', 't-8e44ad', 't-9a4a00', 't-9aa6b4', 't-a07800', 't-a9b4c2', 't-aab4bf', 't-b02a58', 't-b08800', 't-b5c0cc', 't-b9c2cc', 't-c0392b', 't-c3cbd4', 't-c8d0d8', 't-e06400', 't-ffd35a', 'x-accent', 'x-blue', 'x-green', 'x-red', 'x-z-cl', 'x-z-ecl', 'x-z-el'/*ENDE*/];
  F.PALETTE = { green: '#1e8a4b', red: '#c33a2c', blue: '#2b6db0', violet: '#7656c2', amber: '#d98a00', accent: '#cf2028', accent2: '#ffb000',
    navy: '#0e1f33', navy2: '#17324f', navy3: '#22466d', 'z-champ': '#d4a300', 'z-cl': '#2b6db0', 'z-el': '#e06400', 'z-ecl': '#17703f' };
  // bg = Seite, card = Kacheln und Tabellen, bar = Leiste oben, menu = Hauptmenü
  F.FLAECHEN = /*FLAECHEN*/'.card, .btn, .btn:hover, .seg, .field, .t th, .t tbody tr:hover td, .t tr.mark td, .slot-head, .slot-head.k-top, .slot-head.k-reg, .slot-head.k-gleich, .st button, .comp-tag, .lc, .bar, .feed .ic, .club-hero .crest.xl, .chip, .dialog, .koflag, .koflag.need, .t tr.never-down td, .never-key, .t tr.real td, .t tr.grp th, .pt, .pt-tag, .pt-tag.rel, .pt-open, .slot, .row.z-champ, .row.z-gold, .row.z-cl, .row.z-el, .row.z-ecl, .row.z-up, .row.z-rel, .row.z-down, .rep-col .rep-row:nth-child(odd):not(.head), .tile, #main .t tr.hl td, .blk, .blk.on, .blk.next, .cv-bar, .termin-t td.miss, .miss-key, .termin-t th.k-top, .termin-t th.k-reg, .tchip, .tchip.k-top, .tchip.k-reg, .tchip.k-konf, .tchip.k-normal, .tchip.k-gleich, .ha.h, .ha.a, .ha.tri, .ctx, .ctx button:hover, .ctx .seg button, .ctx .ctx-m, .mini-head, .note-area, .why-pull, .why-head, .wbar, .wbar i, .wbar.km i, .rs, .rs-top, .rs-reg, .rs-new, .rs-fair, .rs-gleich, .rs-cap, .rs-swap, .pop, .hpts, .t.hist-top td.hc.first .hpts, .zchip, .zchip.z-up, .zchip.z-mid, .zchip.z-down, .hbar .hb-t, .dfl-entry, .dfl-entry.seeded, .opp-row:hover td, .wdl, .wdl i.d, .quote.q-good, .quote.q-mid, .quote.q-bad, .rep-split, .comp-tag.live, .pk-tab, .pk-cnt, .pk-tab.done .pk-cnt, .pk-tab.bad .pk-cnt, .pk-warn, .pk-slots, .pk-slot, .pk-slot.free span, .pk-slot button:hover, .pk-col-h, .pk, .pk:hover, .pk.on, .pk-m, .lpw, .club-hero.club-hero .badge:not(.gold), .banner.banner .btn:not(.pri), .t.hist.hist tr.sec:not(.real) td, .t.hist.hist tr.sec.real td, .wp-view, .er-n, .er-y, .rec-card:hover, .rec-card.open, .map-zoom button, .map-zoom button:hover, .rep-comp tr.live td, .rep-next, .games'/*ENDE*/; // Bereiche mit Kachelfarbe
  F.NORMAL = { bg: '#dfe1e5', card: '#f1f2f4', bar: '#242422', menu: '#e4e6e9', accent: '#cf2028' };
  F.TON = F.NORMAL; // was gerade gilt

  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2); }).join(''); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function lum(h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  F.mix = mix; F.contrast = contrast;
  // Grundschrift: hell oder dunkel, je nachdem, was auf der Fläche besser zu lesen ist
  F.ink = function (bg) {
    var dark = contrast('#142030', bg), light = contrast('#e9eef4', bg);
    if (Math.max(dark, light) >= 7) return dark >= light ? '#142030' : '#e9eef4';
    return contrast('#000000', bg) >= contrast('#ffffff', bg) ? '#000000' : '#ffffff';
  };
  // Farbe so weit aufhellen oder abdunkeln, bis sie auf allen Flächen lesbar ist
  F.readable = function (c, bgs, min) {
    var ok = function (x) { return bgs.every(function (b) { return contrast(x, b) >= min; }); };
    if (ok(c)) return c;
    var to = lum(F.ink(bgs[0])) > 0.5 ? '#ffffff' : '#000000';
    for (var t = 0.05; t < 1; t += 0.05) { var x = mix(c, to, t); if (ok(x)) return x; }
    return to;
  };

  // Schrift und graue Nebenschrift müssen auf jeder Tönung lesbar bleiben
  function tooStrong(card, ink, out) { return contrast(ink, out) < 4.6 || contrast(mix(card, ink, 0.66), out) < 3.4; }
  // Helle Fläche des Whitemode auf die Kachelfarbe übertragen: Grautöne gehen Richtung Schrift, bunte Tönungen bleiben bunt
  function tint(card, ink, src) {
    var c = rgb(src), mn = Math.min.apply(null, c), mx = Math.max.apply(null, c), dark = lum(card) < 0.18, out, a, to;
    if (mx - mn < 26) { a = (255 - (c[0] + c[1] + c[2]) / 3) / 255 * (dark ? 1.25 : 1); to = ink; }
    else {
      a = (255 - mn) / 255; to = hex(c.map(function (v) { return 255 - (255 - v) / a; }));
      if (dark) a = Math.min(0.6, a * 1.5 + 0.06);
    }
    out = mix(card, to, a);
    while (tooStrong(card, ink, out) && a > 0.01) { a *= 0.8; out = mix(card, to, a); }
    return out;
  }
  function overlay(card, ink, col, p) {
    var a = p / 100 * (lum(card) < 0.18 ? 1.6 : 1), out = mix(card, col, a);
    while (tooStrong(card, ink, out) && a > 0.01) { a *= 0.8; out = mix(card, col, a); }
    return out;
  }
  var isHex = function (x) { return /^[0-9a-f]{6}$/.test(x); };

  // Alle Variablen für eine Kachelfarbe; pages = weitere Flächen, auf denen dieselbe Schrift steht
  function vars(card, others, pal, own) {
    var ink = own ? F.readable(own, [card].concat(others), 4.6) : F.ink(card), on = [card].concat(others), v = { ink: ink, card: card };
    var txt = function (c, bgs, min) { return F.readable(c, bgs, min); };
    var bgOf = function (name) {
      if (isHex(name)) return tint(card, ink, '#' + name);
      var m = /^(.+)-(\d+)$/.exec(name);
      return overlay(card, ink, isHex(m[1]) ? '#' + m[1] : pal[m[1]], +m[2]);
    };
    v.soft = tint(card, ink, '#f6f8fb'); v.line = tint(card, ink, '#e1e6ed');
    v.mute = txt(mix(card, ink, 0.66), on.concat(v.soft), 4.6);
    // Verläufe wie in einer Spielstandsanzeige: Silber (Zeilen, Kartenköpfe, Spiele) und das Rot hinter Zahlen
    var dunkel = lum(card) < 0.18, hell = mix(card, '#ffffff', dunkel ? 0.09 : 0.88);
    v.silber = 'linear-gradient(' + hell + ' 0%, ' + mix(card, '#ffffff', dunkel ? 0.07 : 0.7) + ' 42%, ' + (dunkel ? card : mix(card, '#000000', 0.03)) + ' 66%, ' + mix(card, '#000000', dunkel ? 0.18 : 0.12) + ' 92%, ' + mix(card, '#000000', dunkel ? 0.3 : 0.18) + ' 100%)';
    v.kasten = 'radial-gradient(ellipse 62% 95% at 50% 48%, ' + mix(pal.accent, '#ffffff', 0.07) + ' 0%, ' + pal.accent + ' 45%, ' + mix(pal.accent, '#000000', 0.2) + ' 82%, ' + mix(pal.accent, '#000000', 0.32) + ' 100%)';
    F.LISTE.forEach(function (n) {
      var m = /^(b|l|t|k|p|x)-(.+)$/.exec(n);
      if (!m) return;
      var a = m[2];
      if (m[1] === 'b' || m[1] === 'k') v[n] = bgOf(a);
      else if (m[1] === 'l') v[n] = tint(card, ink, '#' + a);
      else if (m[1] === 'x') v[n] = txt(pal[a], on, /accent/.test(a) ? 3.2 : 4.5);
      else if (m[1] === 't') {
        // Grautöne behalten ihren Abstand zur Schriftfarbe, bunte ihre Farbe
        var c = rgb('#' + a), gray = Math.max.apply(null, c) - Math.min.apply(null, c) < 45;
        var strong = Math.min(1, contrast('#' + a, '#ffffff') / 9);
        v[n] = gray ? txt(mix(card, ink, 0.5 + 0.5 * strong), on, contrast('#' + a, '#ffffff') < 3 ? 2.2 : 4.6) : txt('#' + a, on, 4.6);
      } else {
        var i = a.indexOf('_'), src = a.slice(0, i), bg = bgOf(a.slice(i + 1));
        v[n] = txt(isHex(src) ? '#' + src : src === 'mute' ? v.mute : pal[src], [bg], 4.6);
      }
    });
    return v;
  }
  // Hauptmenü: Schwarz-Weiß-Werte auf die Farbe des Menüs übertragen
  function menu(bg) {
    var ink = F.ink(bg), v = {};
    F.LISTE.forEach(function (n) {
      var m = /^(m|mt)-(.+)$/.exec(n);
      if (!m) return;
      var g = rgb('#' + m[2])[0] / 255;
      if (m[1] === 'm') v[n] = mix(bg, ink, g * 0.8);
      else v[n] = F.readable(mix(bg, ink, Math.min(1, g * 1.1)), [bg, mix(bg, ink, 0.11)], 4.6);
    });
    return v;
  }
  function block(sel, v, extra) {
    return sel + '{' + Object.keys(v).map(function (k) { return '--' + k + ':' + v[k]; }).join(';') + (extra || '') + '}';
  }
  // Alle Variablen als CSS (steht fertig im Stylesheet)
  F.css = function () {
    var c = F.NORMAL;
    return block(':root', Object.assign({ bg: c.bg }, vars(c.card, [c.bg], F.PALETTE), menu(c.menu)), ';color-scheme:light');
  };

  // Schrift auf einer kräftigen Fläche: weiß, sonst fast schwarz
  F.on = function (bg) { return contrast('#ffffff', bg) >= 3 || contrast('#ffffff', bg) >= contrast('#1b1206', bg) ? '#ffffff' : '#1b1206'; };

  // ---------- Eigenes Aussehen (settings.look) ----------
  // bg, card, ink, accent, menu: Farben · font: Schriftart · fs: Schriftgröße in % · rk: Ecken · sh: Schatten ·
  // zeile: Zeilenhöhe der Tabellen · wk: Wappengröße in % · hg: Art des Hintergrunds · bild: wie stark das eigene Bild zu sehen ist
  F.FONTS = {
    anzeige: ['Sofia Sans', "'Sofia Sans Anzeige', 'Open Sans', system-ui, sans-serif"], opensans: ['Open Sans', "'Open Sans', system-ui, sans-serif"], segoe: ['Segoe UI', "'Segoe UI', system-ui, sans-serif"], arial: ['Arial', 'Arial, Helvetica, sans-serif'],
    verdana: ['Verdana', 'Verdana, Geneva, sans-serif'], tahoma: ['Tahoma', 'Tahoma, Geneva, sans-serif'], trebuchet: ['Trebuchet MS', "'Trebuchet MS', sans-serif"],
    calibri: ['Calibri', 'Calibri, Carlito, sans-serif'], bahn: ['Bahnschrift', "Bahnschrift, 'DIN Alternate', sans-serif"], georgia: ['Georgia', 'Georgia, serif'],
    cambria: ['Cambria', 'Cambria, Georgia, serif'], times: ['Times New Roman', "'Times New Roman', Times, serif"], mono: ['Consolas', 'Consolas, monospace']
  };
  var okHex = function (x) { return /^#[0-9a-f]{6}$/i.test(x || ''); };
  F.ton = function (l) {
    var t = {}; Object.keys(F.NORMAL).forEach(function (k) { t[k] = okHex(l[k]) ? l[k].toLowerCase() : F.NORMAL[k]; });
    if (!okHex(l.menu) && okHex(l.bg)) t.menu = t.bg;
    if (okHex(l.card)) t.bar = t.card;
    return t;
  };
  F.build = function (l) {
    l = l || {};
    var t = F.ton(l), own = okHex(l.ink) ? l.ink.toLowerCase() : '', out = '', v = {}, k;
    if (['bg', 'card', 'ink', 'accent', 'menu'].some(function (x) { return okHex(l[x]); })) {
      var pal = {}; for (k in F.PALETTE) pal[k] = F.PALETTE[k];
      pal.accent = t.accent; if (t.accent !== F.NORMAL.accent) pal.accent2 = mix(t.accent, '#ffffff', 0.25);
      var light = function (x) { return lum(F.ink(x)) > 0.5; }, split = light(t.bg) !== light(t.card);
      var scheme = function (x) { return ';color-scheme:' + (light(x) ? 'dark' : 'light'); };
      var page = split ? vars(t.bg, [], pal, own) : vars(t.card, [t.bg], pal, own);
      if (split) page.card = t.card;
      out += block(':root:root', Object.assign({ bg: t.bg, accent: pal.accent, accent2: pal.accent2,
        'on-accent': t.accent === F.NORMAL.accent ? '#ffffff' : F.on(pal.accent), 'on-accent2': F.on(pal.accent2) }, page, menu(t.menu)), scheme(split ? t.bg : t.card));
      // Seite dunkel und Kacheln hell oder umgekehrt: in den Kacheln gilt die andere Schriftfarbe
      if (split) out += block(':where(' + F.FLAECHEN + ')', vars(t.card, [], pal, own), ';color:var(--ink)' + scheme(t.card));
    }
    var num = function (x, lo, hi) { return typeof x === 'number' && x >= lo && x <= hi; };
    if (F.FONTS[l.font]) v.font = F.FONTS[l.font][1];
    if (num(l.fs, 80, 125)) v.fs = l.fs / 100;
    if (num(l.wk, 70, 130)) v.wk = l.wk / 100;
    if (l.rk === 'eckig') v.rk = 0; else if (l.rk === 'rund') v.rk = 2.2;
    if (l.sh === 'ohne') v.shadow = 'none'; else if (l.sh === 'stark') v.shadow = '0 2px 4px rgba(15, 30, 50, .14), 0 6px 18px rgba(15, 30, 50, .16)';
    if (l.zeile === 'eng') v.zeile = '1px'; else if (l.zeile === 'weit') v.zeile = '7px';
    if (l.hg === 'verlauf') v.hg = 'linear-gradient(160deg, ' + mix(t.bg, '#ffffff', 0.25) + ', ' + t.bg + ' 45%, ' + mix(t.bg, t.accent, 0.22) + ')';
    else if (l.hg === 'streifen') { var s = mix(t.bg, F.ink(t.bg), 0.045); v.hg = 'repeating-linear-gradient(135deg, ' + s + ' 0 22px, transparent 22px 44px)'; }
    else if (l.hg === 'rasen') { var g = mix(t.bg, F.ink(t.bg), 0.04); v.hg = 'repeating-linear-gradient(90deg, ' + g + ' 0 120px, transparent 120px 240px)'; }
    else if (l.hg === 'bild') { var c = rgb(t.bg), a = 1 - (num(l.bild, 10, 50) ? l.bild : 35) / 100, q = 'rgba(' + c.join(',') + ',' + a.toFixed(2) + ')'; v.hg = 'linear-gradient(' + q + ',' + q + '), var(--bild, none)'; }
    if (Object.keys(v).length) out += block(':root:root', v);
    // Schrift direkt auf dem Bild: volle Schriftfarbe und ein Schein in der Hintergrundfarbe
    if (l.hg === 'bild') out += '#main > .page-head, #main > .page-head .sub, #main > .tabs a, #main > .note, .dash-bar b, .dash-bar .note, .lk-page > h2, .lk-page > p{color:var(--ink);text-shadow:' + [1, 2, 3, 5, 8, 12].map(function (n) { return '0 0 ' + n + 'px ' + t.bg; }).join(',') + '}';
    if (l.streifen) out += '.card .t tbody tr:nth-child(even):not(.mark) > td{background-image:linear-gradient(rgba(0,0,0,.05),rgba(0,0,0,.05)),var(--silber)}';
    return out;
  };

  // Farbe für Linien und farbige Schrift, die im Skript entsteht
  F.line = function (c) { return F.readable(c, [F.TON.card], 2.4); };
  F.text = function (c) { return F.readable(c, [F.TON.card], 4.5); };
})(globalThis.FR = globalThis.FR || {});
