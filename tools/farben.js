// Stellt feste Farben in css/app.css auf Variablen um, damit alle Töne zueinander passen, und schreibt die
// Liste der Variablen (js/farben.js) samt ihren Whitemode-Werten (Block am Ende von css/app.css).
// Läuft bei jedem stamp.sh mit: Neue Regeln dürfen einfach feste Farben enthalten.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), CSS = path.join(root, 'css/app.css'), JS = path.join(root, 'js/farben.js');
let js = fs.readFileSync(JS, 'utf8');
eval(js); const F = globalThis.FR.farben, PAL = F.PALETTE;
const A = '/* ---- Farben, von tools/farben.js geschrieben ---- */';
let css = fs.readFileSync(CSS, 'utf8').split(A)[0].trimEnd() + '\n';
const full = (h) => { h = h.slice(1).toLowerCase(); return h.length === 3 ? h.replace(/./g, '$&$&') : h; };
const HEX = /#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F\w-])/g;
const P = Object.keys(PAL).sort((a, b) => b.length - a.length).join('|');
const TOP = /^\s*(@font-face|:root|#top|\.mainnav|\.subnav|\.top-|\.season-pick|\.save-dot|\.brand|\.hist-btn|html\.bar-light|html\[style)/;
const MENU = /\.fm|\.design-(?:seg|pop|pick)|\.menu-|\.news-|boot-menu|menu-mode/;
const stats = (h) => { const c = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); return { mn: Math.min(...c), mx: Math.max(...c), avg: (c[0] + c[1] + c[2]) / 3 }; };
// Kräftige Fläche (bleibt, wie sie ist) oder helle Tönung (richtet sich nach der Kachel)?
const solid = (h) => { const s = stats(h); return s.mx - s.mn < 26 ? s.avg < 170 : s.mn < 156; };
const pale = (h) => F.contrast('#' + h, '#ffffff') < 1.9; // helle Schrift: steht auf dunkler Fläche
// Stellschrauben: Schriftgröße, Ecken, Schriftart und Wappengröße lassen sich im Aussehen ändern
css = css.replace(/font-size:\s*([\d.]+)px/g, 'font-size: calc($1px * var(--fs))')
  .replace(/border-radius:\s*([^;}]+)/g, (q, v) => /calc|var|%/.test(v) ? q : 'border-radius: ' + v.replace(/(\d+)px/g, (z, n) => +n && +n <= 14 ? 'calc(' + n + 'px * var(--rk))' : z));
const surfaces = [];
css = css.replace(/([^{}]+)\{([^{}]*)\}/g, (all, sel, body) => {
  if (/\.crest(?![\w-])/.test(sel)) body = body.replace(/((?:^|;)\s*(?:width|height|flex-basis|flex)\s*:\s*(?:0 0 )?)(\d+)px/g, '$1calc($2px * var(--wk))');
  all = sel + '{' + body + '}';
  const s = sel.replace(/\/\*[\s\S]*?\*\//g, '').trim();
  if (!s || TOP.test(s) || /^@/.test(s)) return all;
  const isMenu = MENU.test(s);
  const decl = body.split(';');
  // Hintergrund der Regel bestimmen
  let bg = null, dark = false, acc = 0;
  decl.forEach((d) => {
    const m = /^\s*(?:\/\*[\s\S]*?\*\/\s*)?background(?:-color)?\s*:\s*([\s\S]+)$/.exec(d);
    if (!m) return;
    const v = m[1].trim(); let x;
    if ((x = /^var\(--(b|k)-([\w-]+)\)$/.exec(v))) bg = x[2];
    else if (/^(#fff(fff)?|var\(--card\))$/i.test(v)) bg = 'card';
    else if ((x = /^#[0-9a-f]{3,6}$/i.exec(v))) { if (solid(full(v))) dark = true; else bg = full(v); }
    else if (v === 'var(--soft)') bg = 'f6f8fb';
    else if (v === 'var(--bg)' && s !== 'body' && s !== '.lk-page') bg = 'eef1f5';
    else if ((x = /^color-mix\(in srgb,\s*(?:#([0-9a-f]{6})|var\(--([\w-]+)\))\s+(\d+)%,\s*#fff\)$/i.exec(v))) bg = (x[1] || x[2]) + '-' + x[3];
    else if (/^var\(--accent\)$/.test(v)) { dark = true; acc = 1; }
    else if (/^var\(--accent2\)$/.test(v)) { dark = true; acc = 2; }
    else if (/^(none|transparent|inherit)/.test(v)) { /* nichts */ }
    else if (!/repeating/.test(v)) dark = true;
  });
  if ((bg || /background[^;]*var\(--card\)/.test(body)) && !isMenu && !/::|:where/.test(s)) surfaces.push(...s.split(/,(?![^(]*\))/).map(x => x.trim()));
  const out = decl.map((d) => {
    const m = /^(\s*(?:\/\*[\s\S]*?\*\/\s*)*)([\w-]+)(\s*:\s*)([\s\S]+)$/.exec(d);
    if (!m) return d;
    const prop = m[2]; let v = m[4];
    if (isMenu) {
      if (/^(background|border|box-shadow|outline)/.test(prop)) {
        v = v.replace(HEX, h => { const x = full(h); return stats(x).mx - stats(x).mn < 12 ? 'var(--m-' + x + ')' : h; });
        v = v.replace(/rgba\(255,255,255,\.(\d+)\)/g, (q, n) => { const g = Math.round(+('0.' + n) * 255).toString(16).padStart(2, '0'); return 'var(--m-' + g + g + g + ')'; });
      } else if (prop === 'color') {
        if (acc || /news-new/.test(s)) v = v.replace(/^#fff$/, 'var(--on-accent)');
        else {
          v = v.replace(HEX, h => 'var(--mt-' + full(h) + ')').replace(/rgba\(255,255,255,\.(\d+)\)/g, (q, n) => { const g = Math.round(+('0.' + n) * 255).toString(16).padStart(2, '0'); return 'var(--mt-' + g + g + g + ')'; });
        }
      }
      return m[1] + prop + m[3] + v;
    }
    const isText = prop === 'color' || (prop === 'fill');
    if (/^background/.test(prop)) {
      v = v.replace(/color-mix\(in srgb,\s*(?:#([0-9a-f]{6})|var\(--([\w-]+)\))\s+(\d+)%,\s*#fff\)/gi, (q, a, b, p) => 'var(--k-' + (a || b) + '-' + p + ')');
      if (/^var\(--bg\)$/.test(v.trim()) && s !== 'body' && s !== '.lk-page') v = 'var(--b-eef1f5)';
      if (!/linear-gradient\((9|1)/.test(v) || !/navy/.test(v)) v = v.replace(HEX, h => { const x = full(h); return x === 'ffffff' ? 'var(--card)' : solid(x) ? h : 'var(--b-' + x + ')'; });
    } else if (isText) {
      if (acc === 1) return m[1] + prop + m[3] + v.replace(/^#fff$/, 'var(--on-accent)');
      if (acc === 2) return m[1] + prop + m[3] + v.replace(/^#[0-9a-f]{3,6}$/i, 'var(--on-accent2)');
      if (dark) return d;
      const x = /^\s*(?:#([0-9a-f]{3,6})|var\(--(?:t-)?([\w-]+)\)|var\(--x-([\w-]+)\))\s*$/i.exec(v);
      if (!x) return d;
      let tok = x[1] ? full('#' + x[1]) : x[3] || x[2];
      if (/^(p|on|x)-/.test(tok)) { if (!/^x-/.test(tok)) return d; tok = tok.slice(2); }
      const hx = /^[0-9a-f]{6}$/.test(tok);
      if (!hx && !PAL[tok] && tok !== 'mute') return d;
      if (prop === 'fill') {
        if (hx) v = F.contrast('#' + tok, '#ffffff') < 2 ? (tok === 'ffffff' ? '#fff' : 'var(--b-' + tok + ')') : 'var(--t-' + tok + ')';
      } else if (hx && pale(tok) && !bg && (tok === 'ffffff' || /club-hero|banner|toast/.test(s))) return d;
      else if (bg && bg !== 'card') v = 'var(--p-' + tok + '_' + bg + ')';
      else if (hx) v = 'var(--t-' + tok + ')';
      else if (PAL[tok]) v = 'var(--x-' + tok + ')';
    } else if (/^(border|outline|stroke|box-shadow)/.test(prop)) {
      v = v.replace(HEX, h => { const x = full(h); return x === 'ffffff' ? 'var(--card)' : solid(x) ? h : 'var(--l-' + x + ')'; });
    }
    return m[1] + prop + m[3] + v;
  });
  return sel + '{' + out.join(';') + '}';
});
// Namen sammeln, auch aus den Seiten
const names = new Set();
const scan = (t) => { for (const m of t.matchAll(/var\(--((?:b|l|t|k|p|x|m|mt)-[\w-]+)/g)) names.add(m[1]); };
scan(css); fs.readdirSync(path.join(root, 'js')).filter(f => /^ui-/.test(f)).forEach(f => scan(fs.readFileSync(path.join(root, 'js', f), 'utf8')));
const list = [...names].sort();
js = js.replace(/\/\*LISTE\*\/[\s\S]*?\/\*ENDE\*\//, () => '/*LISTE*/' + list.map(n => "'" + n + "'").join(', ') + '/*ENDE*/')
  .replace(/\/\*FLAECHEN\*\/[\s\S]*?\/\*ENDE\*\//, () => '/*FLAECHEN*/' + JSON.stringify([...new Set(surfaces)].join(', ')).replace(/'/g, "\\'").replace(/^"|"$/g, "'").replace(/\\"/g, '"') + '/*ENDE*/');
fs.writeFileSync(JS, js);
eval(js);
css += A + '\n:root { --on-accent: #ffffff; --on-accent2: #1d1300; }\n' + globalThis.FR.farben.css().replace(/([{;])(?=--|color)/g, '$1\n  ').replace(/}$/, ';\n}\n');
fs.writeFileSync(CSS, css);
console.log('Farben:', list.length, 'Variablen');
