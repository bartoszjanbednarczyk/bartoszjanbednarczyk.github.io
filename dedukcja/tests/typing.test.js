/* =====================================================================
   Testy typowania (bez przeglądarki):  node dedukcja/tests/typing.test.js
   Parser typów i wyrażeń, reguły typowania, zadania z kolokwiów i egzaminów
   (zgodność z odpowiedziami w polu official), ocena odpowiedzi, budowanie
   wyrażeń (kolokwium 2, 2018) i losowe zadania.
   ===================================================================== */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

for (const f of ['formula', 'proof', 'examples', 'random', 'typing']) require(path.join(__dirname, '..', 'js', f + '.js'));
const { Typ, Examples } = globalThis.ND;

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failures.push(`✗ ${name}\n  ${e.stack.split('\n').slice(0, 3).join('\n  ')}`); }
}
const T = s => Typ.parseType(s);
const txt = s => Typ.typeText(T(s));
const same = (a, b) => assert.ok(Typ.typeEq(T(a), T(b)), `${a} = ${b}`);
const differ = (a, b) => assert.ok(!Typ.typeEq(T(a), T(b)), `${a} ≠ ${b}`);

test('typy: potęga i strzałka to ten sam zbiór; zapis jak w odpowiedziach z egzaminów', () => {
  same('(A x C)^B', 'B -> A × C');
  same('(A × C)^B', 'B → A*C');
  same('A^(B x C)', 'B x C -> A');
  same('(A^B)^C', 'C -> B -> A');
  same('C → (B → A)', 'C -> B -> A');
  same('P(N)^P(N)', '𝒫(ℕ) → 𝒫(ℕ)');
  same('{0,1}^N', 'ℕ → {1, 0}');
  assert.equal(txt('B -> A x C'), '(A × C)^B');
  assert.equal(txt('B x C -> A'), 'A^(B × C)');
  assert.equal(txt('C -> B -> A'), '(A^B)^C');
  assert.equal(txt('N^N x N -> N'), 'ℕ^(ℕ^ℕ × ℕ)');
  assert.equal(Typ.typeHTML(T('(A x C)^B')), '(<i>A</i> × <i>C</i>)<sup><i>B</i></sup>');
});

test('typy: kolejność działań — ^ przed ×, × przed →; ^ i → łączne w prawo', () => {
  same('A^B x C', '(A^B) x C');
  same('A^B^C', 'A^(B^C)');
  same('A x B -> C', '(A x B) -> C');
  same('A -> B -> C', 'A -> (B -> C)');
  differ('A^B', 'B^A');
  differ('A x B', 'B x A');
  differ('A x B x C', '(A x B) x C');           // Def. 82: trójki to nie pary par
  differ('A x B x C', 'A x (B x C)');
  same('A x B x C', 'A × B × C');
});

test('typy: błędy po polsku', () => {
  for (const [src, re] of [['A B', /Brakuje operatora/], ['(A x B', /nawiasu zamykającego/], ['A^', /Niedokończony/], ['x A', /Przed × brakuje/],
    ['abc', /nie jest zbiorem/], ['A ^ ^ B', /Przed \^ brakuje/], ['A)', /bez otwierającego/], ['{0,}', /nawiasach klamrowych/], ['A ? B', /Nieoczekiwany znak/]]) {
    assert.throws(() => T(src), re, src);
  }
  assert.throws(() => T('A' + ' x A'.repeat(200)), /Za d/);
});

test('typy: wypisany typ czyta się z powrotem jako ten sam (losowe typy)', () => {
  const r = globalThis.ND.Rand.rng(7);
  const rand = d => {
    const k = r();
    if (d <= 0 || k < 0.3) return Typ.SET(['A', 'B', 'C', 'ℕ', '{0,1}'][Math.floor(r() * 5)]);
    if (k < 0.45) return Typ.POW(rand(d - 1));
    if (k < 0.7) return Typ.PROD([rand(d - 1), rand(d - 1), ...(r() < 0.2 ? [rand(d - 1)] : [])]);
    return Typ.FUN(rand(d - 1), rand(d - 1));
  };
  for (let i = 0; i < 2000; i++) {
    const t = rand(4);
    assert.ok(Typ.typeEq(T(Typ.typeText(t)), t), Typ.typeText(t));
  }
});

test('odpowiedzi: NIE w różnych zapisach, typ, puste pole', () => {
  for (const s of ['NIE', 'nie', '„NIE”', ' "nie" ', 'NIE.']) assert.deepEqual(Typ.parseAnswer(s), { no: true }, s);
  assert.equal(Typ.parseAnswer('   '), null);
  assert.ok(Typ.parseAnswer('A x B').type);
  assert.throws(() => Typ.parseAnswer('nie wiem'), Typ.TypError);
});

test('wyrażenia: zastosowanie łączne w lewo, złożenie (∘, ·, o), pary, zbiory i liczby; nawiasy jak w zadaniu', () => {
  const e = Typ.parseExpr('G(F(f1, f2))(a)');
  assert.equal(e.k, 'app');
  assert.equal(e.f.k, 'app');                      // (G(F(f₁, f₂)))(a)
  assert.equal(Typ.exprText(e), 'G(F(f₁, f₂))(a)');
  assert.equal(Typ.exprText(Typ.parseExpr('(f(g))(b)')), '(f(g))(b)');
  assert.equal(Typ.exprText(Typ.parseExpr('h(a,b) · g_B')), 'h(a, b) ∘ g_B');
  assert.equal(Typ.exprText(Typ.parseExpr('g(h) o f')), 'g(h) ∘ f');
  assert.equal(Typ.exprText(Typ.parseExpr('<inc, 42>')), '⟨inc, 42⟩');
  assert.equal(Typ.exprText(Typ.parseExpr('map(exp(2))({3,1,2,1})')), 'map(exp(2))({1, 2, 3})');
  assert.equal(Typ.exprHTML(Typ.parseExpr('g_A(c)')), '<i>g</i><sub><i>A</i></sub>(<i>c</i>)');
  const c = Typ.parseExpr('unflip ∘ ((curry(flip))(a))');
  assert.equal(c.k, 'comp');
  for (const [src, re] of [['f(a', /nawiasu zamykającego/], ['f(a))', /bez otwierającego/], ['f a', /zostały jeszcze/], ['<a>', /co najmniej dwa/], ['∘ f', /brakuje funkcji/], ['f(#)', /Nieoczekiwany/]]) {
    assert.throws(() => Typ.parseExpr(src), re, src);
  }
});

test('reguły typowania: zastosowanie (1 i 2 argumenty), para, złożenie; błędy w odpowiednim miejscu', () => {
  const task = Typ.makeTask({ decls: ['f : (A × B)^C → (A × C)^B', 'g : C → A × B', 'h : A × B → (A × C)^B', 'a ∈ A', 'b ∈ B', 'c ∈ C'], items: ['a'] });
  const ty = s => { const n = Typ.infer(task.env, Typ.parseExpr(s)); return n.t ? Typ.typeText(n.t) : 'NIE'; };
  assert.equal(ty('(f(g))(b)'), 'A × C');
  assert.equal(ty('h(g(c))'), '(A × C)^B');
  assert.equal(ty('h(a, b)'), '(A × C)^B');
  assert.equal(ty('h(⟨a, b⟩)'), '(A × C)^B');
  assert.equal(ty('⟨a, g(c)⟩'), 'A × (A × B)');
  assert.equal(ty('(f(g))(a, c)'), 'NIE');
  assert.equal(ty('h ∘ g'), '((A × C)^B)^C');
  assert.equal(ty('(h ∘ g)(c)'), '(A × C)^B');
  assert.equal(ty('g ∘ h'), 'NIE');
  const bad = Typ.infer(task.env, Typ.parseExpr('(f(g))(a, c)'));
  assert.equal(bad.err.kind, 'arg');
  assert.equal(Typ.typeText(bad.err.want), 'B');
  assert.equal(Typ.typeText(bad.err.got), 'A × C');
  const inner = Typ.infer(task.env, Typ.parseExpr('h(f(c))'));
  assert.equal(inner.err, null);                   // błąd jest niżej: f(c)
  assert.equal(Typ.exprText(Typ.firstError(inner).e), 'f(c)');
  assert.equal(Typ.infer(task.env, Typ.parseExpr('a(b)')).err.kind, 'notfun');
  // wyjaśnienie: kolejne kroki i zdanie o błędzie
  const words = n => Typ.explain(n, task.env).map(ss => ss.filter(x => typeof x === 'string').join('')).join(' ');
  assert.match(words(Typ.infer(task.env, Typ.parseExpr('(f(g))(b)'))), /więc .* więc/);
  assert.match(words(bad), /nie jest poprawne/);
});

test('zadania z kolokwiów i egzaminów: typy zgodne z odpowiedziami (opublikowanymi albo policzonymi — pole official)', () => {
  let checked = 0;
  for (const ex of Examples.TYP.LIST) {
    const task = Typ.makeTask(ex);
    task.items.forEach((it, i) => {
      if (it.kind === 'build') { assert.equal(Typ.checkBuild(task, it, Typ.exprSource(it.sample)).state, 'ok', ex.title); checked++; return; }
      const { type } = Typ.solve(task, it);
      const want = ex.official[i];
      assert.equal(type ? Typ.typeText(type) : 'NIE', want === 'NIE' ? 'NIE' : Typ.typeText(T(want)), `${ex.title}: ${Typ.exprText(it.e)}`);
      // tak samo przez ocenę odpowiedzi (wpis jak na kartce)
      assert.equal(Typ.checkType(task, it, want).state, 'ok', `${ex.title}: ${want}`);
      checked++;
    });
    // opis zadania czyta się z powrotem jako to samo zadanie
    assert.deepEqual(Typ.taskSpec(Typ.makeTask(Typ.taskSpec(task))), Typ.taskSpec(task));
  }
  assert.ok(checked >= 150, String(checked));
  // kolokwium 3, 2022 (D): w opublikowanym rozwiązaniu przy (g(f))(b) jest B — powinno być A
  const d22 = Typ.makeTask(Examples.TYP.LIST.find(e => e.title === 'Kolokwium 3, 2022 (D)'));
  assert.equal(Typ.typeText(Typ.solve(d22, d22.items[4]).type), 'A');
});

test('ocena odpowiedzi: dobrze, źle, NIE, nieczytelne, puste; podpowiedź o kierunku funkcji', () => {
  const task = Typ.makeTask(Examples.TYP.LIST.find(e => e.title === 'Egzamin 2016'));
  const [, , fgb, hgc, , fgac] = task.items;
  assert.equal(Typ.checkType(task, fgb, 'A x C').state, 'ok');
  assert.equal(Typ.checkType(task, fgb, 'C x A').state, 'wrong');
  assert.equal(Typ.checkType(task, fgb, 'NIE').state, 'wrong');
  assert.equal(Typ.checkType(task, fgac, 'NIE').state, 'ok');
  assert.equal(Typ.checkType(task, fgac, 'A').state, 'wrong');
  assert.equal(Typ.checkType(task, hgc, 'B -> A x C').state, 'ok');
  assert.deepEqual(Typ.checkType(task, hgc, 'B^(A x C)'), { state: 'wrong', hint: 'swap' });
  assert.equal(Typ.checkType(task, hgc, '').state, 'empty');
  assert.equal(Typ.checkType(task, hgc, '(A x').state, 'invalid');
});

test('budowanie wyrażeń (kolokwium 2, 2018): typ, wszystkie symbole, tylko dozwolone znaki', () => {
  const ex = Examples.TYP.LIST.find(e => e.title === 'Kolokwium 2, 2018 (D)');
  const task = Typ.makeTask(ex), it = task.items[0];
  assert.equal(Typ.checkBuild(task, it, 'g(h ∘ f)').state, 'ok');
  assert.equal(Typ.checkBuild(task, it, 'f(g(h ∘ f))').state, 'ok');
  assert.deepEqual(Typ.checkBuild(task, it, 'g(h)').missing, ['f']);
  assert.equal(Typ.checkBuild(task, it, 'h ∘ f').msg, 'wrongtype');
  assert.equal(Typ.checkBuild(task, it, 'g(f)').msg, 'To wyrażenie nie jest poprawne');
  assert.equal(Typ.checkBuild(task, it, 'g(h ∘ f)(42)').state, 'invalid');
  assert.equal(Typ.checkBuild(task, it, 'NIE').state, 'wrong');
  const a = Typ.makeTask(Examples.TYP.LIST.find(e => e.title === 'Kolokwium 2, 2018 (A)'));
  assert.equal(Typ.checkBuild(a, a.items[0], 'g(h(g(f, f), g(f, f)), f)').state, 'ok');
});

test('zadania: nieznany symbol, powtórzona deklaracja, limity', () => {
  assert.throws(() => Typ.makeTask({ decls: ['f : A → B'], items: ['f(a)'] }), /nieznany symbol a/);
  assert.throws(() => Typ.makeTask({ decls: ['f : A → B', 'f : B → A'], items: ['f'] }), /dwa razy/);
  assert.throws(() => Typ.makeTask({ decls: ['f : A → B'], items: Array(13).fill('f') }), /Za dużo wyrażeń/);
  assert.throws(() => Typ.parseDecl('o : A → B'), /złożenie/);
  assert.deepEqual(Typ.splitDecls('f : A x B -> C, a ∈ A; b ∈ B\nc ∈ C'), ['f : A x B -> C', 'a ∈ A', 'b ∈ B', 'c ∈ C']);
});

test('zadania z linku i zapisu: tylko napisy — obiekty, złe pola i za długie deklaracje to TypError', () => {
  const html = '<img src=x onerror=alert(1)>';
  for (const spec of [
    { decls: [{}], items: ['1'] },
    { decls: [{ n: 'f', fun: true, type: { k: 'set', n: 'A' } }], items: ['f'] },
    { decls: [{ n: html, fun: false, type: { k: 'set', n: 'A' } }], items: ['1'] },
    { decls: [], items: [{ e: { k: 'num', v: html } }] },
    { decls: [], items: [{ e: { k: 'setlit', items: [html] } }] },
    { decls: [], items: [null] },
    { decls: [], items: ['1'], defs: 'abc' },
    { decls: ['f : ℕ → ℕ'], items: [{ build: true, use: ['f'], sample: 'f(f(1))' }] },
    { decls: ['f : ℕ → ℕ'], items: [{ build: true, goal: 'ℕ', use: 'f', sample: 'f(1)' }] },
    { decls: ['f : ℕ → ℕ'], items: [{ build: true, goal: 'ℕ', use: ['f'] }] },
    { decls: ['f : ℕ → ℕ'], items: [{ build: true, goal: 'ℕ', use: ['f'], sample: 'g(1)' }] },
    { decls: ['f : ℕ → ℕ'], items: [{ build: true, goal: 'ℕ', use: ['f'], sample: 'f' }] },
  ]) assert.throws(() => Typ.makeTask(spec), Typ.TypError, JSON.stringify(spec));
  const t0 = Date.now();
  assert.throws(() => Typ.makeTask({ decls: ['a : A' + ' '.repeat(200000) + 'x'], items: ['a'] }), /Za długa/);
  assert.ok(Date.now() - t0 < 500, 'długa deklaracja odrzucona od razu');
  assert.equal(Typ.makeTask({ title: { a: 1 }, decls: ['f : ℕ → ℕ'], items: ['f(1)'] }).title, '');
  assert.equal(Typ.exprHTML(Typ.NUM(html)), '&lt;img src=x onerror=alert(1)&gt;');
  // co makeTask przyjmie, taskSpec zapisze tak, że da się to odczytać (zapis ze spacjami jest dłuższy niż wpis)
  assert.throws(() => Typ.makeTask({ decls: ['ab ∈ A'], items: [`ab(${Array(79).fill('ab').join(',')})`] }), /za długi zapis/);
  assert.throws(() => Typ.makeTask({ decls: [`f : N -> {${[...Array(90).keys()].join(',')}}`], items: ['f'] }), /za długi typ/);
});

test('zbiory liczb: {0, 1} ⊆ ℕ ⊆ ℤ ⊆ ℚ ⊆ ℝ, liczby po wartości; zbiory-zmienne bez zmian', () => {
  const task = Typ.makeTask({ decls: ['not : {0, 1} → {0, 1}', 'odd : ℕ → {0, 1}', 'inc : ℕ → ℕ', 'sq : ℝ → ℝ', 'card : 𝒫(ℤ) → ℕ',
    'map : ℕ^ℕ → 𝒫(ℕ)^𝒫(ℕ)', 'a ∈ A'], items: ['a'] });
  const ty = s => { const n = Typ.infer(task.env, Typ.parseExpr(s)); return n.t ? Typ.typeText(n.t) : 'NIE'; };
  assert.equal(ty('not(1)'), '{0, 1}');
  assert.equal(ty('not(2)'), 'NIE');
  assert.equal(ty('inc(odd(42))'), 'ℕ');
  assert.equal(ty('not(inc(0))'), 'NIE');            // inc to dowolna funkcja ℕ → ℕ
  assert.equal(ty('sq(inc(1))'), 'ℝ');
  assert.equal(ty('card({1, 2})'), 'ℕ');
  assert.equal(ty('map(odd)'), '𝒫(ℕ)^𝒫(ℕ)');
  assert.equal(ty('inc ∘ odd'), 'ℕ^ℕ');
  assert.equal(ty('odd ∘ sq'), 'NIE');
  assert.equal(ty('odd(a)'), 'NIE');
});

test('nazwy i odpowiedzi: g_1 = g1 = g₁, „NIE” w różnych cudzysłowach, ⋅ jako złożenie, komunikaty o nawiasach', () => {
  const t = Typ.makeTask({ decls: ['g_1 : C → A', 'c ∈ C'], items: ['g₁(c)', 'g1(c)'] });
  assert.equal(Typ.exprText(t.items[0].e), 'g₁(c)');
  assert.throws(() => Typ.makeTask({ decls: ['g_1 : C → A', 'g1 : C → B'], items: ['g1'] }), /dwa razy/);
  for (const s of ['“NIE”', '‘nie’', '‚NIE’']) assert.deepEqual(Typ.parseAnswer(s), { no: true }, s);
  assert.equal(Typ.exprText(Typ.parseExpr('h ⋅ g')), 'h ∘ g');
  assert.throws(() => Typ.parseExpr('f()'), /Przed \) brakuje/);
  assert.throws(() => Typ.parseType('()'), /Przed \) brakuje/);
  const f = Typ.makeTask({ decls: ['g : C → A × B', 'c ∈ C'], items: ['c'] });
  const words = s => Typ.explain(Typ.infer(f.env, Typ.parseExpr(s)), f.env).map(ss => ss.filter(x => typeof x === 'string').join('')).join(' ');
  assert.match(words('g(c, c, c, c, c)'), /podano pięć argumentów/);
  assert.match(words(`g(${Array(22).fill('c').join(', ')})`), /podano 22 argumenty/);
  assert.match(words('g(c, c)'), /podano dwa argumenty/);
});

test('losowe zadania: to samo ziarno — to samo zadanie; poprawne, różnorodne, z przykładami w treści', () => {
  for (const level of Object.keys(Typ.LEVELS)) {
    assert.deepEqual(Typ.generate(123, level), Typ.generate(123, level));
    let items = 0, nie = 0, comps = 0;
    for (let seed = 1; seed <= 150; seed++) {
      const spec = Typ.generate(seed * 7919, level);
      const task = Typ.makeTask(spec);
      const asked = task.items.filter(it => !it.given), given = task.items.filter(it => it.given);
      assert.equal(asked.length, Typ.LEVELS[level].items, `${level} ${seed}`);
      // w treści dwa przykłady, jak na kolokwium: poprawne wyrażenie z typem i niepoprawne
      assert.ok(given.length === 2 && Typ.solve(task, given[0]).type && !Typ.solve(task, given[1]).type, `${level} ${seed}: przykłady`);
      const texts = asked.map(it => Typ.exprText(it.e));
      assert.equal(new Set(texts).size, texts.length, 'bez powtórzeń');
      for (const it of asked) {
        items++;
        const { type } = Typ.solve(task, it);
        if (!type) nie++;
        if (Typ.usesComp(it.e)) comps++;
        // rozwiązanie wpisane jako odpowiedź jest oceniane jako dobre
        assert.equal(Typ.checkType(task, it, type ? Typ.typeText(type) : 'NIE').state, 'ok');
      }
      assert.ok(asked.some(it => Typ.solve(task, it).type) && asked.some(it => !Typ.solve(task, it).type), 'są poprawne i niepoprawne');
    }
    assert.ok(nie / items > 0.3 && nie / items < 0.7, `${level}: ${nie}/${items}`);
    if (level === 'trudne') assert.ok(comps > 100, `złożenia: ${comps}`);
    else assert.equal(comps, 0, level);
  }
});

if (failures.length) {
  console.error(failures.join('\n\n'));
  console.error(`\n${failures.length} z ${failures.length + passed} testów typowania nie przeszło`);
  process.exit(1);
}
console.log(`✓ wszystkie testy typowania przeszły (${passed})`);
