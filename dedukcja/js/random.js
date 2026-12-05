/* =====================================================================
   Powtarzalne losowanie (mulberry32): to samo ziarno — to samo zadanie.
   Wspólne dla losowych zadań z typowania (typing.js) i unifikacji (unify.js).
   ===================================================================== */
(function (ND) {
  'use strict';

  /** Generator liczb pseudolosowych z przedziału [0, 1) o zadanym ziarnie. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, xs) => xs[Math.floor(r() * xs.length)];
  /** Losowa permutacja (Fisher–Yates); xs bez zmian. */
  function shuffle(r, xs) {
    const a = xs.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  ND.Rand = Object.freeze({ rng, pick, shuffle });
})(globalThis.ND ||= {});
