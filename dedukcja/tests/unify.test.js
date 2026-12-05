/* =====================================================================
   Testy unifikacji (bez przeglądarki):  node dedukcja/tests/unify.test.js
   Termy i podstawienia, algorytm z rysunku 13, najogólniejszy unifikator
   (Def. 185), zadania z egzaminów (zgodność z odpowiedziami w polu official),
   ocena odpowiedzi, układ drzew i losowe zadania.
   ===================================================================== */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

for (const f of ['formula', 'proof', 'examples', 'random', 'unify']) require(path.join(__dirname, '..', 'js', f + '.js'));
const { Uni, Examples } = globalThis.ND;

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failures.push(`✗ ${name}\n  ${e.stack.split('\n').slice(0, 3).join('\n  ')}`); }
}
const P = s => Uni.parseProblem(s);
const S = (s, eqs) => Uni.parseSubst(s, Uni.problemSymbols(eqs)).subst;
const mgu = s => { const r = Uni.unify(P(s)); return r.ok ? Uni.substText(r.sigma) : 'NIE'; };

test('termy: zmienne u–z (z indeksem), stałe i symbole funkcyjne; stała liczba argumentów', () => {
  const t = Uni.parseTerm('f(x1, g(a), y₂)');
  assert.equal(Uni.termText(t), 'f(x₁, g(a), y₂)');
  assert.deepEqual(Uni.vars(t), ['x1', 'y2']);
  assert.equal(Uni.termHTML(Uni.parseTerm('g(x1)')), '<i>g</i>(<i>x</i><sub>1</sub>)');
  assert.equal(P('{f(x) =? f(y), g(y) ≟ g(a)}').length, 2);
  assert.equal(P('f(x, a) = f(b, y)').length, 1);
  for (const [src, re] of [['f(x) =? f(x, y)', /stałą liczbę argumentów/], ['f(a) =? f(a(b))', /stała .* argument/], ['x(a) =? f(a)', /zmienną — nie ma argumentów/],
    ['f(x) f(y)', /postaw ≟/], ['f(x) =? f(y), g(a) =? g(b)', /nawiasach klamrowych/], ['f(X) =? f(a)', /Wielka litera/], ['f(ab) =? f(a)', /pojedyncze małe litery/], ['f(x =? f(a)', /nawiasu zamykającego/]]) {
    assert.throws(() => P(src), re, src);
  }
});

test('podstawienia: zapisy z nawiasami i bez, ↦, :=; NIE; błędy', () => {
  const eqs = P('f(x, g(y), a) =? f(z, z, z)');
  for (const s of ['[x/g(y), z/g(y)]', '{x/g(y), z/g(y)}', 'x/g(y), z/g(y)', 'x ↦ g(y), z ↦ g(y)', 'x := g(y), z := g(y)', '[x/g(y), z/g(y), y/y]']) {
    assert.equal(Uni.substText(S(s, eqs)), '[x/g(y), z/g(y)]', s);
  }
  assert.deepEqual(Uni.parseSubst('NIE', Uni.problemSymbols(eqs)), { no: true });
  assert.deepEqual(Uni.parseSubst('[]', Uni.problemSymbols(eqs)), { subst: [] });
  for (const [src, re] of [['[a/x]', /nie jest zmienną/], ['[x/a, x/g(a)]', /dwie wartości/], ['[x/h(a)]', /nie występuje w zadaniu/], ['[x/g(a, a)]', /argument/],
    ['[x/a y/a]', /przecinkami/], ['[x/a', /nawiasu zamykającego/], ['x', /postaw \//],
    ['[x/a}', /Nawias } nie pasuje do \[/], ['x/a]', /nawiasu otwierającego \[/], ['[x/↦ a]', /a jest „↦”/]]) {
    assert.throws(() => Uni.parseSubst(src, Uni.problemSymbols(eqs)), re, src);
  }
  for (const no of ['nie ma', 'Nie ma unifikatora.', 'nie istnieje', 'brak unifikatora', '„NIE”']) assert.deepEqual(Uni.parseSubst(no, new Map()), { no: true }, no);
  assert.ok(!Uni.isNo('nie wiem'));
  assert.equal(P('f(x,\u200By\u00AD) =? f(a, b)').length, 1);
  for (const [src, re] of [['f(x a) =? f(a)', /oddziel przecinkami/], ['{f(x) =? f(y) f(a) =? f(b)}', /równania oddziel przecinkami/], ['f(x) ≟ ≟ f(a)', /a jest „≟”/]]) {
    assert.throws(() => P(src), re, src);
  }
});

test('podstawienie działa równocześnie (Def. 183); złożenie [x/t]σ jak w algorytmie', () => {
  const eqs = P('f(x, y) =? f(y, a)');
  assert.equal(Uni.termText(Uni.apply(S('[x/y, y/a]', eqs), Uni.parseTerm('f(x, y)'))), 'f(y, a)');
  assert.equal(Uni.substText(Uni.compose('y', Uni.parseTerm('a'), S('[x/y]', eqs))), '[x/a, y/a]');
  assert.ok(!Uni.isUnifier(S('[x/y, y/a]', eqs), eqs));
  assert.ok(Uni.isUnifier(S('[x/a, y/a]', eqs), eqs));
});

test('algorytm z rysunku 13: rozkład, konflikt symboli, zmienna w termie, odwracanie, usuwanie x ≟ x', () => {
  const r = Uni.unify(P('f(g(x, y), a) =? f(g(z, y), x)'));
  assert.deepEqual(r.steps.map(s => s.rule), ['decompose', 'decompose', 'bind', 'delete', 'swap', 'bind']);
  assert.equal(Uni.substText(r.sigma), '[x/a, z/a]');
  assert.equal(Uni.unify(P('f(g(x, y), a) =? f(z, z)')).fail.rule, 'clash');
  assert.equal(Uni.unify(P('f(x, g(y, z)) =? f(z, z)')).fail.rule, 'occurs');
  assert.equal(mgu('f(f(x, y), y) =? f(z, x)'), '[z/f(x, x), y/x]');           // jak w rozwiązaniu poprawki 2025
  assert.equal(mgu('{f(x1, x1) =? x2, f(x2, x2) =? x3, f(x3, x3) =? x4}'),
    '[x₂/f(x₁, x₁), x₃/f(f(x₁, x₁), f(x₁, x₁)), x₄/f(f(f(x₁, x₁), f(x₁, x₁)), f(f(x₁, x₁), f(x₁, x₁)))]');
  assert.equal(mgu('f(x) =? f(x)'), '[]');
  // S jest zbiorem: f(u, u) ≟ f(g(y), g(y)) — po rozkładzie {u ≟ g(y)}, po podstawieniu ∅
  const dup = Uni.unify(P('f(u, u) =? f(g(y), g(y))'));
  assert.deepEqual(dup.steps.map(s => s.rule), ['decompose', 'bind']);
  assert.equal(Uni.problemText(dup.steps[1].S), 'u ≟ g(y)');
});

test('najogólniejszy unifikator (Def. 185): przemianowanie jest dobre, uszczegółowienie — nie', () => {
  const eqs = P('f(y, z, x) =? f(x, y, z)');
  const sigma = Uni.unify(eqs).sigma;
  assert.ok(Uni.moreGeneral(S('[x/y, z/y]', eqs), sigma, Uni.problemVars(eqs)));
  assert.ok(Uni.moreGeneral(S('[y/z, x/z]', eqs), sigma, Uni.problemVars(eqs)));
  assert.equal(Uni.moreGeneral(S('[x/f(w, w, w), y/f(w, w, w), z/f(w, w, w)]', eqs), sigma, Uni.problemVars(eqs)), null);
  assert.throws(() => S('[x/a, y/a, z/a]', eqs), /nie występuje w zadaniu/);       // stałej a nie ma w tym zadaniu
  // świeża zmienna: [x/w, y/w] unifikuje f(x) i f(y), ale nie jest ogólniejsze od [x/y] (ρ(w) musiałoby być i y, i w)
  const e2 = P('f(x) =? f(y)');
  assert.equal(Uni.check(e2, '[x/w, y/w]').why, 'notmgu');
  assert.equal(Uni.check(e2, '[y/x]').state, 'ok');
  assert.equal(Uni.check(e2, '[x/y]').state, 'ok');
});

test('ocena odpowiedzi: NIE, nie-unifikator, nie najogólniejszy, „dowolny” i „inny niż podany”', () => {
  const eqs = P('f(x, g(y), a) =? f(u, u, v)');
  assert.equal(Uni.check(eqs, '[u/g(y), x/g(y), v/a]').state, 'ok');
  assert.equal(Uni.check(eqs, '[x/u, u/g(y), v/a]').why, 'notunifier');
  assert.equal(Uni.check(eqs, '[u/g(a), x/g(a), v/a, y/a]').why, 'notmgu');
  assert.equal(Uni.check(eqs, 'NIE').why, 'unifiable');
  assert.equal(Uni.check(eqs, '').state, 'empty');
  assert.equal(Uni.check(eqs, '[x/').state, 'invalid');
  assert.equal(Uni.check(P('f(x, g(x), a) =? f(u, u, v)'), 'NIE').state, 'ok');
  assert.equal(Uni.check(P('f(x, g(x), a) =? f(u, u, v)'), '[u/x]').why, 'none');
  const e11 = Uni.makeTask(Examples.UNI.LIST.find(e => e.title === 'Egzamin 2011'));
  const p = e11.pairs[0];
  assert.equal(Uni.check(p.eqs, '{y/h(z), x/g(h(z))}', { mode: p.mode, given: p.given }).why, 'same');
  assert.equal(Uni.check(p.eqs, '[y/h(h(z)), x/g(h(h(z))), z/h(z)]', { mode: p.mode, given: p.given }).state, 'ok');
  const p11 = Uni.makeTask(Examples.UNI.LIST.find(e => e.title === 'Poprawka 2011')).pairs[0];
  assert.equal(Uni.check(p11.eqs, '[y/g(a), x/g(g(a)), z/a]', { mode: 'any' }).state, 'ok');
});

test('zadania z egzaminów: odpowiedzi zgodne z polem official (opublikowane albo policzone); zadanie 645 ze skryptu', () => {
  let n = 0;
  for (const ex of Examples.UNI.LIST) {
    const task = Uni.makeTask(ex);
    assert.deepEqual(Uni.taskSpec(Uni.makeTask(Uni.taskSpec(task))), Uni.taskSpec(task));
    if (!ex.official) continue;
    task.pairs.forEach((p, i) => {
      assert.equal(Uni.check(p.eqs, ex.official[i], { mode: p.mode, given: p.given, arity: task.arity }).state, 'ok', `${ex.title}: ${Uni.problemText(p.eqs)}`);
      n++;
    });
  }
  assert.ok(n >= 60, String(n));
  const s645 = Examples.UNI.LIST.filter(e => e.group === 'uskr').flatMap(e => Uni.makeTask(e).pairs.map(p => mgu(Uni.problemText(p.eqs).replace(/≟/g, '=?').replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)))));
  assert.deepEqual(s645.map(x => (x === 'NIE' ? 'NIE' : 'MGU')), ['NIE', 'NIE', 'NIE', 'MGU', 'NIE', 'MGU', 'NIE']);
});

test('losowe problemy: wynik algorytmu jest najogólniejszym unifikatorem, a „NIE” — prawdziwe', () => {
  const r = globalThis.ND.Rand.rng(2026);
  const pick = xs => xs[Math.floor(r() * xs.length)];
  const term = d => (d <= 0 || r() < 0.35 ? (r() < 0.65 ? Uni.V(pick(['x', 'y', 'z'])) : Uni.F(pick(['a', 'b'])))
    : r() < 0.5 ? Uni.F('g', [term(d - 1)]) : Uni.F('f', [term(d - 1), term(d - 1)]));
  const ground = d => (d <= 0 || r() < 0.4 ? Uni.F(pick(['a', 'b'])) : r() < 0.5 ? Uni.F('g', [ground(d - 1)]) : Uni.F('f', [ground(d - 1), ground(d - 1)]));
  let ok = 0, no = 0;
  for (let k = 0; k < 3000; k++) {
    const eqs = [[term(3), term(3)]];
    const res = Uni.unify(eqs);
    if (res.ok) {
      ok++;
      assert.ok(Uni.isUnifier(res.sigma, eqs));
      // idempotentne: σ(σ(x)) = σ(x)
      res.sigma.forEach(([, t]) => assert.ok(Uni.termEq(Uni.apply(res.sigma, t), t)));
      // każde podstawienie gruntowe za zmienne wyniku daje unifikator, od którego σ jest ogólniejsze
      const free = [...new Set(res.sigma.flatMap(([, t]) => Uni.vars(t)).concat(Uni.problemVars(eqs)))].filter(v => !res.sigma.some(([x]) => x === v));
      const rho = free.map(v => [v, ground(2)]);
      const tau = [...res.sigma.map(([x, t]) => [x, Uni.apply(rho, t)]), ...rho];
      assert.ok(Uni.isUnifier(tau, eqs));
      assert.ok(Uni.moreGeneral(res.sigma, tau, Uni.problemVars(eqs)));
      assert.equal(Uni.check(eqs, Uni.substSource(res.sigma)).state, 'ok');
    } else {
      no++;
      for (let j = 0; j < 30; j++) {
        const tau = Uni.problemVars(eqs).map(v => [v, ground(3)]);
        assert.ok(!Uni.isUnifier(tau, eqs), Uni.problemText(eqs));
      }
      assert.equal(Uni.check(eqs, 'NIE').state, 'ok');
    }
  }
  assert.ok(ok > 300 && no > 300, `${ok} / ${no}`);
});

test('drzewa: każdy symbol to węzeł, krawędzie do dzieci, węzły na jednym poziomie się nie nakładają, ramki pochodzenia', () => {
  const t = Uni.parseTerm('f(g(x, y), h(a, g(z, z), b), x)');
  const L = Uni.layout(t);
  assert.equal(L.nodes.length, Uni.termSize(t));
  assert.equal(L.edges.length, Uni.termSize(t) - 1);
  const byDepth = new Map();
  for (const n of L.nodes) (byDepth.get(n.y) || byDepth.set(n.y, []).get(n.y)).push(n);
  for (const row of byDepth.values()) {
    row.sort((a, b) => a.x - b.x);
    for (let i = 1; i < row.length; i++) assert.ok(row[i].x - row[i].w / 2 >= row[i - 1].x + row[i - 1].w / 2, 'węzły nie nachodzą');
  }
  assert.ok(L.nodes.every(n => n.x >= 0 && n.x <= L.width && n.y <= L.height));
  // wysokość rysunku: pod najniższym węzłem tylko margines (także gdy najgłębiej jest stała)
  for (const src of ['a', 'x', 'f(a)', 'f(x)', 'f(g(a), x)', 'f(x, g(y))']) {
    const T = Uni.layout(Uni.parseTerm(src));
    assert.equal(Math.max(...T.nodes.map(n => n.y + n.h / 2)) + 12, T.height, src);
  }
  const eqs = P('f(x, y) =? f(g(a), y)');
  const marked = Uni.layout(Uni.applyMarked(S('[x/g(a)]', eqs), Uni.parseTerm('f(x, y)')));
  assert.equal(marked.rects.length, 1);
  assert.equal(marked.rects[0].from, 'x');
  assert.deepEqual(Uni.differences(Uni.parseTerm('f(a, g(b))'), Uni.parseTerm('f(a, g(x))')), [[1, 0]]);
});

test('zadanie z linku: limity algorytmu i tryb „inny niż podany” sprawdzane przy wczytaniu', () => {
  // f(x1, …, xn) ≟ f(g(x0, x0), …): σ(xn) ma 2ⁿ⁺¹ − 1 symboli — w limitach napisu, ale nie do policzenia ani pokazania
  const names = Array.from({ length: 30 }, (_, i) => 'uvwxyz'[i % 6] + Math.floor(i / 6));
  const blowup = `f(${names.slice(1).join(',')}) =? f(${names.slice(0, 29).map(v => `g(${v},${v})`).join(',')})`;
  const t0 = Date.now();
  assert.throws(() => Uni.makeTask({ pairs: [blowup] }), /Za duże termy/);
  assert.ok(Date.now() - t0 < 1000);
  // dwa łańcuchy i równanie między ich końcami: setki kroków rozkładu (wcześniej wyjątek dopiero przy sprawdzaniu)
  const xs = Array.from({ length: 9 }, (_, i) => 'x' + i), ys = xs.map(v => v.replace('x', 'y'));
  const chains = `f(${[...xs.slice(1), ...ys.slice(1), 'x8'].join(',')}) =? f(${[...xs.slice(0, 8), ...ys.slice(0, 8)].map(v => `g(${v},h(${v}))`).join(',')},y8)`;
  assert.throws(() => Uni.makeTask({ pairs: [chains] }), /Za (duże termy|dużo kroków)/);
  for (const given of [undefined, '', 'NIE']) {
    assert.throws(() => Uni.makeTask({ pairs: [{ eq: 'f(x) =? f(y)', mode: 'other', given }] }), /Podaj unifikator/, String(given));
  }
  assert.throws(() => Uni.makeTask({ pairs: ['f(x) =? f(a)', null] }), /Para 2: Wpisz parę termów/);
  assert.deepEqual([Uni.makeTask({ title: { a: 1 }, note: 'n'.repeat(999), pairs: ['x =? a'] })].map(t => [t.title, t.note.length]), [['', 200]]);
  // zadanie 645.4 dla n = 9 (osiem równań) mieści się w limitach
  assert.equal(Uni.makeTask({ pairs: [`{${Array.from({ length: 8 }, (_, i) => `f(x${i + 1}, x${i + 1}) =? x${i + 2}`).join(', ')}}`] }).pairs.length, 1);
  // para wpisana bez odstępów mieści się w limicie, ale jej zapis (taskSpec, z odstępami) — nie: zapis i link nie dałyby się odczytać
  const compact = `f(${Array.from({ length: 59 }, (_, i) => 'x' + (i % 9 + 1)).join(',')})=?f(${Array(59).fill('a').join(',')})`;
  assert.ok(compact.length <= Uni.LIMITS.chars);
  assert.throws(() => Uni.makeTask({ pairs: [compact] }), /Za długi zapis/);
  for (const e of Examples.UNI.LIST) assert.doesNotThrow(() => Uni.makeTask(Uni.taskSpec(Uni.makeTask(e))), e.title);
});

test('losowe zadania: to samo ziarno — to samo zadanie; w każdym pary unifikowalne i nie', () => {
  for (const level of Object.keys(Uni.LEVELS)) {
    assert.deepEqual(Uni.generate(99, level), Uni.generate(99, level));
    const kinds = { mgu: 0, clash: 0, occurs: 0 };
    for (let seed = 1; seed <= 150; seed++) {
      const task = Uni.makeTask(Uni.generate(seed * 104729, level));
      assert.equal(task.pairs.length, Uni.LEVELS[level].pairs);
      const res = task.pairs.map(p => Uni.unify(p.eqs));
      res.forEach(x => { kinds[x.ok ? 'mgu' : x.fail.rule]++; });
      assert.ok(res.some(x => x.ok) && res.some(x => !x.ok), `${level} ${seed}`);
      // co najmniej dwie pary bez unifikatora — oba powody (konflikt symboli i zmienna w termie)
      const fails = new Set(res.filter(x => !x.ok).map(x => x.fail.rule));
      if (res.filter(x => !x.ok).length >= 2) assert.equal(fails.size, 2, `${level} ${seed}`);
      // żadna para nie powtarza innej z dokładnością do nazw zmiennych i stron równania
      const canon = (a, b) => { const m = new Map(); const ren = u => (Uni.isVar(u) ? Uni.V(m.get(u.v) || m.set(u.v, 'v' + m.size).get(u.v)) : Uni.F(u.f, u.args.map(ren))); return `${Uni.termKey(ren(a))}≟${Uni.termKey(ren(b))}`; };
      const keys = task.pairs.map(p => [canon(...p.eqs[0]), canon(p.eqs[0][1], p.eqs[0][0])].sort()[0]);
      assert.equal(new Set(keys).size, keys.length, `${level} ${seed}: ${keys}`);
    }
    assert.ok(kinds.mgu > 150 && kinds.clash > 80 && kinds.occurs > 80, `${level}: ${JSON.stringify(kinds)}`);
  }
});

if (failures.length) {
  console.error(failures.join('\n\n'));
  console.error(`\n${failures.length} z ${failures.length + passed} testów unifikacji nie przeszło`);
  process.exit(1);
}
console.log(`✓ wszystkie testy unifikacji przeszły (${passed})`);
