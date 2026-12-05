/* =====================================================================
   Testy pracy nad zadaniem w typowaniu i unifikacji (bez przeglądarki):
   node dedukcja/tests/quiz.test.js
   Historia (jeden krok na zmianę odpowiedzi i na każde działanie, bez pustych
   kroków), zapis i ścisły odczyt (wersja formatu, kopia zapasowa), zmiany
   z innej karty, dane linku. localStorage jest zastąpiony prostą atrapą.
   ===================================================================== */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');

const memory = new Map();
globalThis.ND = {};
for (const f of ['formula', 'proof', 'examples', 'random', 'typing', 'unify']) require(path.join(__dirname, '..', 'js', f + '.js'));
require(path.join(__dirname, '..', 'js', 'ui', 'kit.js'));
globalThis.ND.UI.kit = {
  ...globalThis.ND.UI.kit,
  storage: { get: k => (memory.has(k) ? memory.get(k) : null), set: (k, v) => { memory.set(k, String(v)); return true; } },
};
require(path.join(__dirname, '..', 'js', 'ui', 'quizwork.js'));
const { Typ, Uni, Examples, UI } = globalThis.ND;
const QW = UI.quizWork;

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failures.push(`✗ ${name}\n  ${e.stack.split('\n').slice(0, 3).join('\n  ')}`); }
}

const KEYS = { work: 'test-work', backup: 'test-backup' };
const saves = [];
/** Praca działu „Typowanie” (jak w ui/typ.js, bez widoku). */
const typWork = () => QW.create({
  core: { makeTask: Typ.makeTask, taskSpec: Typ.taskSpec },
  count: task => task.items.length,
  given: (task, i) => !!task.items[i].given,
  check: (task, i, raw) => (task.items[i].kind === 'build' ? Typ.checkBuild(task, task.items[i], raw) : Typ.checkType(task, task.items[i], raw)),
  keys: KEYS,
  onSaved: ok => saves.push(ok),
});
const egz2016 = () => Typ.makeTask(Examples.TYP.LIST.find(e => e.title === 'Egzamin 2016'));   // dwa przykłady, potem 4 pytania
const state = m => (m.work ? `${m.work.answers.join('|')} ${m.work.marks.map(x => (x ? x.state : '-')).join('')}${m.work.checked ? ' ✓' : ''}` : 'brak');
const reset = () => { memory.clear(); saves.length = 0; };

test('historia: wpisanie odpowiedzi, Enter (sprawdzenie) — dokładnie dwa kroki do cofnięcia, bez pustych kroków', () => {
  reset();
  const m = typWork();
  m.setTask(egz2016());
  assert.equal(m.score().total, 4, 'przykłady z treści nie są oceniane');
  m.input(2, 'A x C');
  assert.ok(m.canUndo(), 'niezapisana edycja da się cofnąć');
  m.checkOne(2);                                  // Enter: edycja to osobny krok, sprawdzenie — drugi
  const seen = [state(m)];
  while (m.canUndo()) { m.undo(); seen.push(state(m)); }
  assert.deepEqual(seen, ['||A x C||| --ok--- ✓', '||A x C||| ------', '||||| ------', 'brak']);
  for (let k = seen.length - 2; k >= 0; k--) { assert.ok(m.redo()); assert.equal(state(m), seen[k]); }
  assert.equal(m.redo(), false, 'nic więcej do ponowienia');
  m.flushSave();
});

test('historia: kilka zmian w jednym polu to jeden krok; inne działanie najpierw zamyka edycję', () => {
  reset();
  const m = typWork();
  m.setTask(egz2016());
  for (const v of ['A', 'A x', 'A x C']) m.input(2, v);
  m.input(3, 'NIE');                              // drugie pole bez wyjścia z pierwszego — nadal jedna edycja
  m.checkAll();
  assert.equal(state(m), '||A x C|NIE|| --okwrong-- ✓');
  m.undo();
  assert.equal(state(m), '||A x C|NIE|| ------');
  m.undo();
  assert.equal(state(m), '||||| ------');
  m.flushEdit();
  assert.equal(m.canUndo(), true);
  m.flushSave();
});

test('ocena znika przy zmianie odpowiedzi (input mówi, czy zniknęła); pusta odpowiedź nie dostaje oceny', () => {
  reset();
  const m = typWork();
  m.setTask(egz2016());
  m.input(2, 'A x C');
  m.checkAll();
  assert.equal(m.work.marks[3], null, 'puste pole bez oceny');
  assert.equal(m.input(2, 'A x B'), true);
  assert.equal(m.input(2, 'A x C'), false);
  assert.deepEqual(m.score(), { ok: 0, total: 4, done: false, empty: 3 });
  m.flushSave();
});

test('zapis i ścisły odczyt: oceny liczone od nowa, odpowiedzi przycięte, zły albo nowszy zapis — do kopii zapasowej', () => {
  reset();
  const m = typWork();
  m.setTask(egz2016());
  m.input(2, 'A x C');
  m.checkOne(2);
  m.toggleSolution(2);
  const saved = memory.get(KEYS.work);
  assert.ok(saves.length && saves.every(Boolean));
  const o = JSON.parse(saved);
  assert.equal(o.v, QW.VERSION);
  // oceny z zapisu są tylko wskazówką: liczymy je od nowa (zapis mógł pochodzić ze starszej wersji)
  o.marks = o.marks.map(() => 'ok');
  o.answers[3] = 'x'.repeat(1000);
  memory.set(KEYS.work, JSON.stringify(o));
  const m2 = typWork();
  assert.equal(m2.load(), true);
  assert.equal(m2.work.answers[3].length, QW.ANSWER_CHARS);
  assert.deepEqual(m2.work.marks.map(x => (x ? x.state : null)), [null, null, 'ok', 'invalid', null, null]);
  assert.deepEqual(m2.work.revealed, [false, false, true, false, false, false]);
  assert.equal(m2.canUndo(), false, 'po starcie historia jest pusta');
  for (const bad of ['{"v":1,"spec":{"decls":[{}],"items":["1"]}}', '{"v":99,"spec":' + JSON.stringify(o.spec) + '}', '[1,2]', 'nie json']) {
    memory.set(KEYS.work, bad);
    memory.delete(KEYS.backup);
    const m3 = typWork();
    assert.equal(m3.load(), false, bad);
    assert.equal(m3.work, null);
    assert.equal(memory.get(KEYS.backup), bad, 'kopia zapasowa');
  }
  memory.set(KEYS.work, 'null');
  assert.equal(typWork().load(), true, 'zapis „brak zadania”');
});

test('zmiana z innej karty: wczytana, historia od nowa; ta sama albo nieczytelna — pominięta', () => {
  reset();
  const a = typWork(), b = typWork();
  a.setTask(egz2016());
  const fromA = memory.get(KEYS.work);
  b.setTask(Typ.makeTask(Examples.TYP.LIST[0]));
  assert.equal(b.adopt(fromA), true);
  assert.equal(b.work.task.title, 'Egzamin 2016');
  assert.equal(b.canUndo(), false);
  assert.equal(b.adopt(fromA), false, 'to samo');
  assert.equal(b.adopt('{"v":1,"spec":{}}'), false, 'nieczytelne');
  assert.equal(b.adopt(null), false, 'klucz usunięty');
});

test('praca, której nie da się pokazać: discard — do kopii zapasowej, dział od nowa', () => {
  reset();
  const m = typWork();
  m.setTask(egz2016());
  m.input(2, 'A x C');
  m.flushEdit();
  const before = memory.get(KEYS.work);
  m.setTask(Typ.makeTask({ decls: ['a ∈ A'], items: ['a'] }));   // np. zadanie z linku, którego nie da się narysować
  m.discard();
  assert.equal(m.work, null);
  assert.notEqual(memory.get(KEYS.backup), before);
  assert.equal(memory.get(KEYS.work), 'null');
  assert.equal(m.canRedo(), false);
  assert.ok(m.undo(), 'poprzednie zadanie da się przywrócić');
  assert.equal(memory.get(KEYS.work), before);
});

test('link: samo zadanie (bez odpowiedzi), czytane ściśle; nowsza wersja i obiekty zamiast napisów — odrzucone', () => {
  reset();
  const m = typWork();
  assert.equal(m.linkJSON(), null);
  m.setTask(egz2016());
  m.input(2, 'A x C');
  const json = m.linkJSON();
  assert.equal(JSON.parse(json).answers, undefined);
  const spec = m.specFromLink(json);
  assert.equal(m.isOpen(spec), true);
  assert.equal(m.isOpen(Typ.taskSpec(Typ.makeTask(Examples.TYP.LIST[0]))), false);
  for (const bad of [JSON.stringify({ v: 2, spec }), JSON.stringify({ v: 1, spec: { decls: [{ n: 'f' }], items: ['f'] } }), '1', '{']) {
    assert.throws(() => m.specFromLink(bad), undefined, bad);
  }
  m.flushSave();
});

test('unifikacja: ta sama praca dla par termów (tryb „inny niż podany” w zapisie i linku)', () => {
  reset();
  const m = QW.create({
    core: { makeTask: Uni.makeTask, taskSpec: Uni.taskSpec },
    count: task => task.pairs.length,
    given: () => false,
    check: (task, i, raw) => Uni.check(task.pairs[i].eqs, raw, { mode: task.pairs[i].mode, given: task.pairs[i].given, arity: task.arity }),
    keys: KEYS,
  });
  m.setTask(Uni.makeTask(Examples.UNI.LIST.find(e => e.title === 'Egzamin 2011')));
  m.input(0, '[y/h(y), x/g(h(y)), z/y]');
  m.checkAll();
  assert.equal(m.score().done, true);
  m.input(0, '[y/h(z), x/g(h(z))]');
  m.checkAll();
  assert.equal(m.work.marks[0].why, 'same');
  const spec = m.specFromLink(m.linkJSON());
  assert.deepEqual(spec.pairs[0], { eq: 'f(h(z), x) =? f(y, g(y))', mode: 'other', given: '[y/h(z), x/g(h(z))]' });
  const m2 = QW.create({ core: { makeTask: Uni.makeTask, taskSpec: Uni.taskSpec }, count: t => t.pairs.length, given: () => false,
    check: (task, i, raw) => Uni.check(task.pairs[i].eqs, raw, { mode: task.pairs[i].mode, given: task.pairs[i].given, arity: task.arity }), keys: KEYS });
  assert.equal(m2.load(), true);
  assert.equal(m2.work.marks[0].why, 'same', 'ocena z zapisu liczona od nowa');
  m.flushSave();
});

if (failures.length) {
  console.error(failures.join('\n\n'));
  console.error(`\n${failures.length} z ${passed + failures.length} testów pracy nad zadaniem nie przeszło`);
  process.exit(1);
}
console.log(`✓ wszystkie testy pracy nad zadaniem przeszły (${passed})`);
