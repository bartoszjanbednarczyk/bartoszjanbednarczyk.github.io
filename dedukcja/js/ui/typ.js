/* =====================================================================
   Dział „Typowanie”: funkcje f : X → Y i elementy a ∈ A, a obok wyrażeń
   prostokąty na typ (zbiór, do którego należy wartość wyrażenia) albo „NIE”
   — jak w zadaniach z kolokwium nr 3 i egzaminów. Także budowanie wyrażenia
   o zadanym typie (kolokwium nr 2, 2018). Logika w typing.js; wspólny
   mechanizm zadań: widok (link #t=…, paleta) w ui/quiz.js, a praca nad
   zadaniem (zapis, historia) w ui/quizwork.js.
   ===================================================================== */
(function (ND) {
  'use strict';
  const { Typ, Render, Examples } = ND;
  const UI = (ND.UI ||= {});
  const { $, Modal, plural, listPL } = UI.kit;
  const esc = Render.esc;

  const math = s => `<span class="math">${s}</span>`;
  const T = t => math(Typ.typeHTML(t));
  const E = e => math(Typ.exprHTML(e));
  /** Komunikat o błędzie we wpisie: z parsera (TypError); inny wyjątek to błąd programu — bez jego treści. */
  const problem = e => `<span class="bad">${e instanceof Typ.TypError ? esc(e.message) : 'Nie rozumiem tego zapisu'}</span>`;

  /* ---------- treść zadania ---------- */

  /** Słowa we wzorach definiujących funkcje — zwykłym krojem (nie jako nazwy). */
  const WORDS = new Set(['gdy', 'wpp', 'jest', 'nieparzyste', 'parzyste', 'a', 'i', 'jeśli', 'mod']);

  /**
   * Wzory definiujące funkcje (zadania z lat 2024–2025): nazwy kursywą, n^m jako potęga,
   * słowa „gdy”, „wpp.” i inne polskie słowa — zwykłym krojem.
   */
  function defHTML(s) {
    // najpierw podział na słowa, potęgi i resztę — dopiero kawałki są escapowane (encje HTML zostają całe)
    return String(s).split(/(\^[A-Za-z0-9]+|[A-Za-ząćęłńóśźż]+\d*)/).map(part => {
      if (part[0] === '^') return `<sup>${defHTML(part.slice(1))}</sup>`;
      const m = /^([A-Za-ząćęłńóśźż]+)(\d*)$/.exec(part);
      if (!m) return esc(part);
      if (WORDS.has(m[1]) && !m[2]) return m[1];
      return `<i>${m[1]}</i>${m[2] ? `<sub>${m[2]}</sub>` : ''}`;
    }).join('');
  }

  /** Sygnatura funkcji w treści: na wąskim ekranie wiersz łamie się przy → (dziedzina i przeciwdziedzina w całości, jeśli się mieszczą). */
  const funSigHTML = d => `${Typ.nameHTML(d.n)} : <span class="tbox">${Typ.typeHTML(d.type.dom)}</span> → <span class="tbox">${Typ.typeHTML(d.type.cod)}</span>`;

  function statement(task) {
    const funs = task.decls.filter(d => d.fun), elems = task.decls.filter(d => !d.fun);
    const sets = Typ.sortedSetVars(task.decls.map(d => d.type));
    const build = task.items.find(it => it.kind === 'build');
    const usesComp = task.items.some(it => it.kind === 'type' && Typ.usesComp(it.e)) || !!build;
    const parts = [];
    if (funs.length) {
      parts.push(`<p>Rozważmy ${funs.length === 1 ? 'funkcję' : 'funkcje'}</p>`);
      parts.push(`<div class="qdecls">${funs.map(d => math(funSigHTML(d))).join('')}</div>`);
      if (task.defs.length) parts.push(`<p>${funs.length === 1 ? 'zdefiniowaną' : 'zdefiniowane'} ${task.defs.length === 1 ? 'wzorem' : 'wzorami'}</p><div class="qdecls defs">${task.defs.map(s => `<span class="math">${defHTML(s)}</span>`).join('')}</div>`);
    }
    if (elems.length) parts.push(`<p>${funs.length ? 'oraz' : 'Rozważmy'} ${elems.length === 1 ? 'element' : 'elementy'} ${listPL(elems.map(d => math(Typ.sigHTML(d.n, d.type))))}.</p>`);
    const forAll = sets.length ? ` (i dla ${sets.length === 1 ? 'dowolnego zbioru' : 'dowolnych zbiorów'} ${listPL(sets.map(n => math(Typ.nameHTML(n))))})` : '';
    if (build) {
      parts.push(`<p>Rozważmy wyrażenia zbudowane z symboli ${math(`( , ${build.use.map(Typ.nameHTML).join(' ')} ∘ )`)}. Wyrażenie uznajemy za poprawne, jeśli dla każdej użytej w nim funkcji jej argument należy do dziedziny tej funkcji. `
        + `Jeśli istnieje wyrażenie, którego wartość należy do ${T(build.goal)} i w którym każdy z symboli ${listPL(build.use.map(n => math(Typ.nameHTML(n))))} występuje co najmniej raz, to wpisz dowolny przykład takiego wyrażenia; w przeciwnym przypadku wpisz słowo „NIE”. Operator ${math('∘')} oznacza składanie funkcji.</p>`);
    } else {
      parts.push(`<p>W tym zadaniu uznamy wyrażenie za poprawne, jeśli dla każdej użytej w nim funkcji${forAll} jej argument należy do dziedziny tej funkcji. `
        + 'Jeśli wyrażenie jest poprawne, to przez jego <i>typ</i> rozumiemy zbiór, do którego należy element oznaczany przez to wyrażenie. '
        + `Obok poprawnych wyrażeń wpisz ich typy, a obok pozostałych — słowo „NIE”.${usesComp ? ` Operator ${math('∘')} oznacza składanie funkcji.` : ''}</p>`);
    }
    return parts.join('');
  }

  /* ---------- wyprowadzenie typu ---------- */

  /** Sąd w węźle wyprowadzenia: „f : X → Y”, „a ∈ A”, „e : X → Y” (wartość funkcyjna), „e ∈ T”. */
  function judgement(n, env) {
    const d = n.e.k === 'id' ? env.get(n.e.n) : null;
    if (d) return Typ.sigHTML(d.n, d.type);
    if (!n.t) return `${Typ.exprHTML(n.e)}`;
    if (Typ.isFun(n.t)) return `${Typ.exprHTML(n.e)} : ${Typ.arrowHTML(n.t)}`;
    return `${Typ.exprHTML(n.e)} ∈ ${Typ.typeHTML(n.t)}`;
  }

  /** Drzewo wyprowadzenia (w stylu dowodów z aplikacji): błąd na czerwono, wyżej — bez typu. */
  function treeHTML(root, env) {
    const fm = n => {
      const cls = n.err ? 'fm err' : n.t || n.rule === 'decl' ? 'fm done' : 'fm untyped';
      const tail = n.err ? ' <span class="qno">✗</span>' : !n.t && n.rule !== 'decl' ? ' <span class="qno">—</span>' : '';
      return `<span class="${cls}">${judgement(n, env)}${tail}</span>`;
    };
    const rec = n => {
      if (!n.prem.length) return fm(n);
      const lbl = n.rule === 'comp' ? '<div class="lbl">(∘)</div>' : '';
      return `<div class="inf"><div class="prem">${n.prem.map(rec).join('')}</div><div class="bar"></div>${lbl}<div class="concl">${fm(n)}</div></div>`;
    };
    return `<div class="qtree"><div class="inner">${rec(root)}</div></div>`;
  }

  /** Zdania wyjaśnienia (segmenty z typing.js → HTML). */
  function sentencesHTML(root, env) {
    const seg = s => (typeof s === 'string' ? esc(s) : s.e ? E(s.e) : s.t ? T(s.t) : s.arrow ? math(Typ.arrowHTML(s.arrow))
      : s.sig ? math(Typ.sigHTML(s.sig[0], s.sig[1])) : '');
    const list = Typ.explain(root, env).map(ss => `<li>${ss.map(seg).join('')}</li>`).join('');
    return list ? `<ol class="qsteps">${list}</ol>` : '';
  }

  function derivationHTML(root, env) {
    return treeHTML(root, env) + sentencesHTML(root, env);
  }

  /* ---------- pozycje zadania ---------- */

  const item = (task, i) => task.items[i];

  function givenAnswer(task, i) {
    const { type } = Typ.solve(task, item(task, i));
    return type ? Typ.typeHTML(type) : '<span class="tv">NIE</span>';
  }

  function prompt(task, i) {
    const it = item(task, i);
    if (it.kind === 'build') return `<span class="qbuild">wyrażenie ${math('∈ ' + Typ.typeHTML(it.goal))}</span>`;
    return E(it.e);
  }

  function placeholder(task, i) {
    return item(task, i).kind === 'build' ? `np. ${item(task, i).use[0]}(…) albo NIE` : 'typ albo NIE';
  }

  function preview(task, i, raw) {
    const it = item(task, i);
    if (!raw || !raw.trim()) return '';
    if (it.kind === 'build') {
      if (Typ.isNo(raw)) return '<span class="tv">NIE</span>';
      try { return E(Typ.parseExpr(raw)); } catch (e) { return problem(e); }
    }
    try {
      const a = Typ.parseAnswer(raw);
      return a.no ? '<span class="tv">NIE</span> <span class="muted">— wyrażenie nie jest poprawne</span>' : T(a.type);
    } catch (e) { return problem(e); }
  }

  function check(task, i, raw) {
    const it = item(task, i);
    return it.kind === 'build' ? Typ.checkBuild(task, it, raw) : Typ.checkType(task, it, raw);
  }

  function feedback(task, i, raw, res) {
    const it = item(task, i);
    if (it.kind === 'build') {
      if (res.msg === 'wrongtype') return `Wyrażenie jest poprawne, ale jego wartość należy do ${T(res.node.t)}, a nie do ${T(it.goal)}.`;
      if (res.msg === 'missing') return `Wyrażenie ma dobry typ, ale nie ${res.missing.length === 1 ? 'występuje' : 'występują'} w nim ${listPL(res.missing.map(n => math(Typ.nameHTML(n))))}.`;
      if (res.node) {
        const err = Typ.firstError(res.node);
        const why = err ? sentencesHTML(err, task.env) : '';
        return `To wyrażenie nie jest poprawne.${why}`;
      }
      return esc(res.msg || 'Niepoprawna odpowiedź.');
    }
    const { type } = Typ.solve(task, it);
    let ans = null;
    try { ans = Typ.parseAnswer(raw); } catch (e) { /* ocena i tak jest „wrong” */ }
    if (ans && ans.no) return 'Niepoprawna odpowiedź: to wyrażenie jest poprawne — jaki zbiór jest jego typem?';
    if (!type) return 'Niepoprawna odpowiedź. Sprawdź, czy każdy argument należy do dziedziny swojej funkcji (dla dowolnych zbiorów).';
    if (res.hint === 'swap') return `Niepoprawna odpowiedź — uwaga na kierunek: ${math('<i>Y</i><sup><i>X</i></sup>')} to zbiór funkcji <b>z</b> ${math('<i>X</i>')} <b>w</b> ${math('<i>Y</i>')}, czyli ${math('<i>X</i> → <i>Y</i>')}.`;
    return 'Niepoprawna odpowiedź.';
  }

  function onOk(task, i, raw, res) {
    if (item(task, i).kind !== 'build' || !res.node) return '';
    return `<div class="qok-h">Twoje wyrażenie ma typ ${T(res.node.t)}:</div>${treeHTML(res.node, task.env)}`;
  }

  function solution(task, i) {
    const it = item(task, i);
    if (it.kind === 'build') {
      const node = Typ.infer(task.env, it.sample);    // przykład jest zawsze (makeTask sprawdza, że jest rozwiązaniem)
      return `<p class="qres">Takie wyrażenie istnieje, np. ${E(it.sample)}.</p>${derivationHTML(node, task.env)}`;
    }
    const { node, type } = Typ.solve(task, it);
    const res = type ? `<p class="qres">Typ: ${T(type)}${Typ.isFun(type) ? ` <span class="muted">(czyli ${math(Typ.arrowHTML(type))})</span>` : ''}</p>`
      : '<p class="qres"><span class="tv">NIE</span> — wyrażenie nie jest poprawne.</p>';
    return res + derivationHTML(node, task.env);
  }

  /* ---------- paleta ---------- */

  const NUMBER_SETS = { 'ℕ': 'liczby naturalne (albo N)', 'ℤ': 'liczby całkowite (albo Z)', 'ℚ': 'liczby wymierne (albo Q)', 'ℝ': 'liczby rzeczywiste (albo R)' };

  function palette(task, i) {
    const it = item(task, i);
    if (it.kind === 'build') {
      return [
        ['funkcje', it.use.map(n => [Typ.nameHTML(n), n + '(', `funkcja ${Typ.nameText(n)}`])],
        ['symbole', [['(', '('], [')', ')'], [',', ', '], ['∘', ' ∘ ', 'złożenie funkcji']]],
      ];
    }
    const used = Typ.setsUsed(task.decls.map(d => d.type));
    const finite = used.finite.map(n => Typ.typeText(Typ.SET(n)));
    return [
      ['zbiory', [
        ...used.vars.map(n => [Typ.nameHTML(n), n, `zbiór ${Typ.nameText(n)}`]),
        ...used.numbers.map(n => [n, n, NUMBER_SETS[n]]),
        ...finite.map(t => [esc(t), t, `zbiór ${t}`]),
        ...(used.pow ? [['𝒫(…)', '𝒫(', 'zbiór potęgowy (albo P(…))']] : []),
      ]],
      ['działania', [['×', ' × ', 'iloczyn kartezjański (albo x, *)'], ['→', ' → ', 'funkcje: X → Y to Y^X'], ['<i>Y</i><sup><i>X</i></sup>', '^', 'potęga: Y^X — funkcje z X w Y'],
        ['(', '('], [')', ')'], ['NIE', 'NIE', 'wyrażenie nie jest poprawne']]],
    ];
  }

  /* ---------- własne zadanie ---------- */

  const DECL_HELP = 'f : (A × B)^C → (A × C)^B\ng : C → A × B\na ∈ A';

  function readAsk() {
    const decls = Typ.splitDecls($('typAskDecls').value);
    const items = $('typAskItems').value.split('\n').map(s => s.trim()).filter(Boolean);
    return { title: 'Własne zadanie', note: '', decls, items };
  }

  function previewAsk() {
    const out = $('typAskPreview');
    let task = null;
    if (!$('typAskDecls').value.trim() && !$('typAskItems').value.trim()) out.innerHTML = '<span class="muted">Tu pojawi się podgląd zadania.</span>';
    else {
      try {
        task = Typ.makeTask(readAsk());
        out.innerHTML = `<span class="ok">✓</span> ${task.decls.map(d => math(Typ.sigHTML(d.n, d.type))).join(', ')} · ${task.items.length} ${plural(task.items.length, 'wyrażenie', 'wyrażenia', 'wyrażeń')}`;
      } catch (e) { out.innerHTML = problem(e); }
    }
    $('typAskOk').disabled = !task;
    return task;
  }

  function openAsk(spec) {
    const own = spec && spec.title === 'Własne zadanie';
    $('typAskDecls').value = own ? spec.decls.join('\n') : '';
    $('typAskItems').value = own ? spec.items.map(x => (typeof x === 'string' ? x : x.e)).filter(Boolean).join('\n') : '';
    previewAsk();
    Modal.open('typAskModal', { focus: $('typAskDecls') });
  }

  function acceptAsk() {
    if (!previewAsk()) return;
    Modal.close('typAskModal');
    UI.typ.setTask(readAsk());
  }

  /* ---------- dział ---------- */

  const quiz = UI.quiz.create({
    sys: 'typ',
    keys: { work: 'nd-typ', backup: 'nd-typ-backup', level: 'nd-typ-level' },
    ids: { ws: 'typWs', info: 'typInfo', status: 'typStatus', random: 'typRandom', level: 'typLevel', exMenu: 'typExMenu', exList: 'typExList',
      newBtn: 'typNew', undo: 'typUndo', redo: 'typRedo', reset: 'typReset' },
    core: { makeTask: Typ.makeTask, taskSpec: Typ.taskSpec, generate: Typ.generate, LEVELS: Typ.LEVELS, Err: Typ.TypError },
    examples: Examples.TYP,
    count: task => task.items.length,
    label: (task, i) => (task.items[i].kind === 'build' ? 'Wyrażenie' : `Typ wyrażenia ${Typ.exprText(task.items[i].e)}`),
    given: (task, i) => !!task.items[i].given,
    givenAnswer, prompt, placeholder, preview, check, feedback, onOk, solution, palette, statement,
    empty: {
      big: '∈',
      title: 'Jakiego typu jest to wyrażenie?',
      examples: 'albo zacznij od zadania z kolokwium:',
      text: 'Dostajesz funkcje, np. <span class="math"><i>f</i> : (<i>A</i> × <i>B</i>)<sup><i>C</i></sup> → (<i>A</i> × <i>C</i>)<sup><i>B</i></sup></span>, i wyrażenia z nich zbudowane. Obok każdego wpisz jego typ — zbiór, do którego należy jego wartość — albo „NIE”, jeśli wyrażenie nie jest poprawne. Tak jak w zadaniach z kolokwium nr 3 i egzaminów.',
    },
    // w menu: funkcje zadania, zapisane jak w treści
    exampleText: e => e.decls.map(Typ.parseDecl).filter(d => d.fun).map(d => Typ.sigHTML(d.n, d.type)).join(', '),
    ask: { open: openAsk },
    texts: {
      share: 'Kopiuj link do bieżącego zadania', shared: 'Skopiowano link do zadania (bez Twoich odpowiedzi)',
      linkLoaded: 'Wczytano zadanie z linku', linkSame: 'To zadanie jest już otwarte', linkBad: 'Nie udało się odczytać zadania z linku',
      unreadable: 'Nie udało się odczytać zapisanego zadania z typowania — zachowano jego kopię zapasową',
      allOk: 'Wszystkie typy poprawne!',
      intro: 'Obok każdego wyrażenia wpisz jego typ — np. <code>(A x C)^B</code> albo <code>B -&gt; A x C</code> — albo <code>NIE</code>. <span class="kbd">Enter</span> sprawdza odpowiedź i przechodzi do następnego wyrażenia; symbole są też na dolnym pasku.',
      checkedInfo: 'Przy każdym wyrażeniu możesz teraz otworzyć <b>Rozwiązanie</b> — z wyprowadzeniem typu krok po kroku.',
      doneInfo: 'Wylosuj następne zadanie albo wybierz inne z menu <b>Przykłady</b>.',
    },
  });

  function init() {
    quiz.init();
    ['typAskDecls', 'typAskItems'].forEach(id => $(id).addEventListener('input', previewAsk));
    $('typAskDecls').placeholder = DECL_HELP;
    $('typAskOk').addEventListener('click', acceptAsk);
    ['typAskDecls', 'typAskItems'].forEach(id => $(id).addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); acceptAsk(); }
    }));
  }

  UI.typ = Object.freeze({ ...quiz, init });
})(globalThis.ND ||= {});
