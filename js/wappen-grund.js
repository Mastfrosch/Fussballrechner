/* Fußballrechner – Wappen, die im Darkmode oder Whitemode sonst nicht zu erkennen sind.
   Von Hand ausgesucht, nur wo es wirklich nötig ist: Im Darkmode bekommen (fast) schwarze Wappen ohne helle Teile einen weißen
   Grund (z. B. der schwarze Adler des BFC Preussen), im Whitemode ausschließlich weiße einen schwarzen. */
(function (FR) {
  'use strict';
  var set = function (s) { var o = {}; s.split(' ').forEach(function (k) { o[k] = 1; }); return o; };
  FR.WAPPEN_WEISS = set('t1121 t1131 t1371 t1389 t1547 t1732 t179 t1859 t2007 t2010 t2118 t218 t2306 t420 t491 t511 t856 t944');
  FR.WAPPEN_SCHWARZ = set('t723');
})(globalThis.FR = globalThis.FR || {});
