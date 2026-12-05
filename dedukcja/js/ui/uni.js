/* =====================================================================
   Dział „Unifikacja” (rozdz. 12.2 skryptu): pary termów, a obok prostokąty na
   najogólniejszy unifikator albo „NIE” — jak w zadaniach z egzaminów. Termy
   i ich unifikację widać jako drzewa: σ(t) = σ(s), z poddrzewami wstawionymi
   za zmienne w kolorze zmiennej. Rozwiązanie pokazuje przebieg algorytmu
   z rysunku 13. Logika w unify.js; wspólny mechanizm zadań w ui/quiz.js.
   ===================================================================== */
(function (ND) {
  'use strict';
  const { Uni, Render, Examples } = ND;
  const UI = (ND.UI ||= {});
  const { $, Modal, listPL } = UI.kit;
  const esc = Render.esc;

  const math = s => `<span class="math">${s}</span>`;
  const TERM = t => math(Uni.termHTML(t));
  const SUBST = s => math(Uni.substHTML(s));
  /** Podstawienie ze zmiennymi w ich kolorach — legenda ramek na drzewach. */
  const SUBST_C = (s, color) => math(`[${s.map(([x, t]) => `<span class="vtag" style="--vc:var(--v${color(x)})">${Uni.nameHTML(x)}</span>/${Uni.termHTML(t)}`).join(', ')}]`);
  /** Kolory zmiennych: --v0 … --v7 w css/app.css. */
  const COLORS = 8;
  /** Komunikat o błędzie we wpisie: z parsera (UniError); inny wyjątek to błąd programu — bez jego treści. */
  const problem = e => `<span class="bad">${e instanceof Uni.UniError ? esc(e.message) : 'Nie rozumiem tego zapisu'}</span>`;

  /* ---------- treść zadania ---------- */

  function statement(task) {
    const sig = Uni.signature(task);
    const names = xs => listPL(xs.map(n => math(Uni.nameHTML(n))));
    const parts = [];
    if (sig.fns.length) parts.push(`${names(sig.fns)} ${sig.fns.length === 1 ? 'jest symbolem funkcyjnym' : 'są symbolami funkcyjnymi'}`);
    if (sig.consts.length) parts.push(`${names(sig.consts)} ${sig.consts.length === 1 ? 'jest symbolem stałej' : 'są symbolami stałych'}`);
    const vars = sig.vars.length ? `${parts.length ? 'natomiast ' : ''}${names(sig.vars)} ${sig.vars.length === 1 ? 'jest zmienną' : 'są zmiennymi'}` : '';
    const modes = new Set(task.pairs.map(p => p.mode));
    const one = task.pairs.length === 1, set = one && task.pairs[0].eqs.length > 1;
    // zapis bez przykładowych symboli — tych spoza zadania aplikacja nie przyjmie
    const form = '(zapis jak w skrypcie: <code>[x/t, …]</code> — zmienną <i>x</i> zastępujemy termem <i>t</i>)';
    const what = modes.size === 1 && modes.has('mgu')
      ? (set ? `Jeśli podany zbiór równań ma unifikator, wpisz jego najogólniejszy unifikator ${form}; w przeciwnym przypadku wpisz słowo „NIE”.`
        : one ? `Jeśli podane termy są unifikowalne, wpisz ich najogólniejszy unifikator ${form}; w przeciwnym przypadku wpisz słowo „NIE”.`
          : `Obok tych spośród podanych par termów, które są unifikowalne, wpisz najogólniejsze unifikatory tych termów ${form}, a obok par, które nie są unifikowalne — słowo „NIE”.`)
      : one ? `Wpisz unifikator opisany przy parze ${form} albo słowo „NIE”, jeśli takiego nie ma.`
        : `Obok każdej pary wpisz unifikator opisany przy niej ${form} albo słowo „NIE”, jeśli takiego nie ma.`;
    return `<p>W tym zadaniu ${[parts.join(', '), vars].filter(Boolean).join(', ')}. ${what}</p>`;
  }

  /* ---------- kolory zmiennych ---------- */

  /** Kolor zmiennej: numer w kolejności pierwszego wystąpienia w całym zadaniu (ten sam w każdym drzewie). */
  function colorsOf(task, extra = []) {
    const order = [];
    task.pairs.forEach(p => Uni.problemVars(p.eqs).forEach(v => { if (!order.includes(v)) order.push(v); }));
    extra.forEach(v => { if (!order.includes(v)) order.push(v); });
    return v => (order.indexOf(v) + COLORS) % COLORS;
  }

  /* ---------- drzewa termów (SVG) ---------- */

  /** Szerokość etykiety (litera kursywą ~10 jednostek, indeks ~7) — wystarczy do układu drzewa. */
  const labelWidth = l => { const m = /^(\D*)(\d*)$/.exec(l); return 10 * m[1].length + 7 * m[2].length + 12; };

  function labelSVG(label) {
    const m = /^(\D*)(\d*)$/.exec(label);
    return `${esc(m[1])}${m[2] ? `<tspan class="tt-sub" dy="4">${m[2]}</tspan>` : ''}`;
  }

  /**
   * Drzewo termu jako SVG. color(v) — numer koloru zmiennej, mark — Set ścieżek ('0.1') do wyróżnienia
   * (np. różnice albo konflikt), label — opis dla czytników ekranu. Poddrzewa wstawione za zmienne
   * (term z applyMarked) dostają ramkę w kolorze zmiennej.
   */
  function treeSVG(t, { color, mark = new Set(), label = '' }) {
    const L = Uni.layout(t, { width: labelWidth, mark, gapX: 18 });
    // ramka poddrzewa wstawionego za zmienną (kolor zmiennej; podpis w dymku i w legendzie nad rysunkiem)
    const rects = L.rects.map(r => `<g class="tt-from" style="--vc:var(--v${color(r.from)})"><title>${esc(Uni.nameText(r.from))} ↦ …</title>`
      + `<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="9"/></g>`).join('');
    const edges = L.edges.map(e => `<line class="tt-edge" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}"/>`).join('');
    const nodes = L.nodes.map(nd => {
      const vc = nd.kind === 'var' ? ` style="--vc:var(--v${color(nd.label)})"` : '';
      return `<g class="tt-node ${nd.kind}${nd.mark ? ' mark' : ''}"${vc}><rect x="${nd.x - nd.w / 2}" y="${nd.y - nd.h / 2}" width="${nd.w}" height="${nd.h}" rx="7"/>`
        + `<text x="${nd.x}" y="${nd.y + 5.5}" text-anchor="middle">${labelSVG(nd.label)}</text></g>`;
    }).join('');
    return `<svg class="ttree" viewBox="0 0 ${L.width} ${L.height}" width="${L.width}" height="${L.height}" role="img" aria-label="${esc(label || Uni.termText(t))}">`
      + `${rects}${edges}${nodes}</svg>`;
  }

  /** Najwięcej węzłów jednego drzewa na rysunku — większy term (np. po wykładniczym wzroście) zostaje tylko napisem. */
  const TREE_NODES = 300;

  /** Para drzew obok siebie: [podpis, term, opcje] ≟ / = [podpis, term, opcje]. */
  function pairHTML(left, sym, right, cls = '') {
    if (Math.max(Uni.termSize(left[1]), Uni.termSize(right[1])) > TREE_NODES) return '<p class="qsub">Termy są za duże, by narysować je jako drzewa.</p>';
    const fig = ([cap, t, opts]) => `<figure class="tfig"><figcaption>${cap}</figcaption><div class="tscroll">${treeSVG(t, opts)}</div></figure>`;
    return `<div class="tpair ${cls}">${fig(left)}<div class="tsym">${sym}</div>${fig(right)}</div>`;
  }

  const QEQ = Uni.QEQ_HTML;
  const capT = (k, n) => (n > 1 ? math(`<i>t</i><sub>${k + 1}</sub>`) : math('<i>t</i>'));
  const capS = (k, n) => (n > 1 ? math(`<i>s</i><sub>${k + 1}</sub>`) : math('<i>s</i>'));

  /** Drzewa termów zadania (przełącznik „Drzewa”). */
  function inputTrees(task, i) {
    const p = task.pairs[i], color = colorsOf(task);
    return p.eqs.map(([t, s], k) => pairHTML([capT(k, p.eqs.length), t, { color }], QEQ, [capS(k, p.eqs.length), s, { color }])).join('');
  }

  const substColors = (task, sigma) => colorsOf(task, sigma.flatMap(([x, t]) => [x, ...Uni.vars(t)]));

  /** σ(t) = σ(s): poddrzewa wstawione za zmienne w kolorach tych zmiennych. */
  function unifiedTrees(task, i, sigma) {
    const p = task.pairs[i];
    const color = substColors(task, sigma);
    const sig = math('σ');
    return p.eqs.map(([t, s], k) => `<p class="tcap">${sig}(${capT(k, p.eqs.length)}) = ${sig}(${capS(k, p.eqs.length)}) = ${TERM(Uni.apply(sigma, t))}</p>`
      + pairHTML([`${sig}(${capT(k, p.eqs.length)})`, Uni.applyMarked(sigma, t), { color }], '=',
        [`${sig}(${capS(k, p.eqs.length)})`, Uni.applyMarked(sigma, s), { color }], 'unified')).join('');
  }

  /** σ'(t) i σ'(s) dla podstawienia, które nie jest unifikatorem: różnice na czerwono. */
  function differenceTrees(task, i, subst) {
    const p = task.pairs[i];
    const color = substColors(task, subst);
    return p.eqs.map(([t, s], k) => {
      const a = Uni.apply(subst, t), b = Uni.apply(subst, s);
      if (Uni.termEq(a, b)) return '';
      const mark = new Set(Uni.differences(a, b).map(path => path.join('.')));
      return pairHTML([`σ(${capT(k, p.eqs.length)})`, Uni.applyMarked(subst, t), { color, mark }], '≠', [`σ(${capS(k, p.eqs.length)})`, Uni.applyMarked(subst, s), { color, mark }]);
    }).join('');
  }

  /* ---------- przebieg algorytmu (rysunek 13) ---------- */

  /** Zbiór równań 𝒮; wiersz łamie się między równaniami (klamry i przecinki zostają przy równaniach). */
  const setHTML = eqs => (eqs.length
    ? eqs.map((e, k) => `<span class="nobr">${k ? '' : '{'}${Uni.eqHTML(e)}${k === eqs.length - 1 ? '}' : ','}</span>`).join(' ') : '∅');

  function stepText(st) {
    const [t, s] = st.eq;
    const sym = u => math(Uni.nameHTML(u.f));
    switch (st.rule) {
      case 'decompose': return t.args.length ? `ten sam symbol ${sym(t)} po obu stronach — zastępujemy równanie równaniami kolejnych argumentów`
        : `ta sama stała ${sym(t)} po obu stronach — równanie znika`;
      case 'clash': return `<b>różne symbole</b> ${sym(t)} i ${sym(s)} — <b>nie ma unifikatora</b>`;
      case 'occurs': return `zmienna ${math(Uni.nameHTML(st.x))} występuje w termie ${TERM(st.t)} — <b>nie ma unifikatora</b>`;
      case 'delete': return `${math(Uni.eqHTML(st.eq))} — podstawienie ${math(`[${Uni.nameHTML(t.v)}/${Uni.nameHTML(t.v)}]`)} nic nie zmienia, równanie znika`;
      case 'bind': return `podstawiamy ${math(`[${Uni.nameHTML(st.x)}/${Uni.termHTML(st.t)}]`)} w pozostałych równaniach i składamy z ${math('σ')}`;
      default: return `lewa strona nie jest zmienną, a prawa jest — odwracamy równanie: ${math(Uni.eqHTML([s, t]))}`;
    }
  }

  /** Podstawienie w tabeli kroków: wiersz łamie się między parami x/t (nawiasy i przecinki zostają przy parach). */
  const substCell = s => math(s.length
    ? s.map(([x, t], k) => `<span class="nobr">${k ? '' : '['}${Uni.nameHTML(x)}/${Uni.termHTML(t)}${k === s.length - 1 ? ']' : ','}</span>`).join(' ') : '[]');

  function stepsHTML(res) {
    const rows = res.steps.map((st, k) => `<tr><td class="us-n">${k + 1}.</td><td class="us-s">${math(setHTML(st.S))}</td>`
      + `<td class="us-e">${math(Uni.eqHTML(st.eq))}<div class="us-why">${stepText(st)}</div></td><td class="us-sig">${substCell(st.sigma)}</td></tr>`).join('');
    const last = res.ok ? `<tr class="us-end"><td class="us-n"></td><td class="us-s">${math('∅')}</td><td class="us-e"><div class="us-why"><b>koniec</b> — ${math('σ')} jest najogólniejszym unifikatorem</div></td><td class="us-sig">${substCell(res.sigma)}</td></tr>` : '';
    return `<div class="usteps-w"><table class="usteps"><thead><tr><th></th><th>zbiór równań ${math('𝒮')}</th><th>wybrane równanie</th><th>${math('σ')} po kroku</th></tr></thead><tbody>${rows}${last}</tbody></table></div>`;
  }

  /** Równanie, na którym algorytm się zatrzymał, jako drzewa z zaznaczonym miejscem problemu. */
  function failureTrees(task, res) {
    const st = res.fail, [t, s] = st.eq, color = colorsOf(task);
    if (st.rule === 'clash') {
      const root = new Set(['']);
      return pairHTML(['konflikt symboli', t, { color, mark: root }], QEQ, ['', s, { color, mark: root }], 'fail');
    }
    const paths = [];
    (function find(u, path) { if (Uni.isVar(u)) { if (u.v === st.x) paths.push(path.join('.')); } else u.args.forEach((a, k) => find(a, [...path, k])); })(st.t, []);
    return pairHTML([`zmienna ${math(Uni.nameHTML(st.x))}`, t, { color, mark: new Set(['']) }], QEQ, [`…występuje w tym termie`, s, { color, mark: new Set(paths) }], 'fail');
  }

  /* ---------- pozycje zadania ---------- */

  const pair = (task, i) => task.pairs[i];

  /** Para termów przy polu: wiersz łamie się przy ≟ (term w środku — dopiero, gdy nie mieści się w kolumnie). */
  function promptEqs(eqs) {
    const term = t => `<span class="tbox">${Uni.termHTML(t)}</span>`;
    const eq = ([t, s]) => `${term(t)} ${QEQ} ${term(s)}`;
    return eqs.length === 1 ? eq(eqs[0]) : `{${eqs.map(eq).join(', ')}}`;
  }

  function prompt(task, i) {
    const p = pair(task, i);
    const what = p.mode === 'any' ? '<span class="qcap">dowolny unifikator</span>'
      : p.mode === 'other' ? `<span class="qcap">unifikator inny niż ${SUBST(p.given)}</span>` : '';
    return `${math(promptEqs(p.eqs))}${what}`;
  }

  function preview(task, i, raw) {
    if (!raw || !raw.trim()) return '';
    try {
      const a = Uni.parseSubst(raw, task.arity);
      if (a.no) return '<span class="tv">NIE</span> <span class="muted">— nie ma unifikatora</span>';
      return a.subst.length ? SUBST(a.subst) : `${math('[ ]')} <span class="muted">— podstawienie identycznościowe</span>`;
    } catch (e) { return problem(e); }
  }

  function check(task, i, raw) {
    const p = pair(task, i);
    return Uni.check(p.eqs, raw, { mode: p.mode, given: p.given, arity: task.arity });
  }

  function feedback(task, i, raw, res) {
    const p = pair(task, i);
    switch (res.why) {
      case 'unifiable': return p.mode === 'mgu' ? 'Niepoprawna odpowiedź: te termy są unifikowalne.' : 'Niepoprawna odpowiedź: taki unifikator istnieje.';
      case 'same': return 'To właśnie podany unifikator — wpisz inny.';
      case 'notmgu': return `To jest unifikator, ale nie najogólniejszy (Def. 185): nie każdy unifikator powstaje z niego przez dalsze podstawienie — zwykle dlatego, że podstawia więcej, niż trzeba. Termy po podstawieniu ${SUBST_C(res.subst, substColors(task, res.subst))}:${unifiedTrees(task, i, res.subst)}`;
      default: return `To nie jest unifikator: po podstawieniu ${SUBST_C(res.subst, substColors(task, res.subst))} termy są różne (różnice na czerwono).${res.why === 'notunifier' ? ' Pamiętaj, że podstawienie działa na wszystkie zmienne <b>naraz</b>.' : ''}${differenceTrees(task, i, res.subst)}`;
    }
  }

  function onOk(task, i, raw, res) {
    const p = pair(task, i);
    if (!res.subst) {
      const r = Uni.unify(p.eqs);
      return `<div class="qok-h">Dobrze — termy nie są unifikowalne: algorytm zatrzymuje się na równaniu ${math(Uni.eqHTML(r.fail.eq))} (${r.fail.rule === 'clash' ? 'różne symbole' : 'zmienna występuje w termie'}).</div>`;
    }
    return `<div class="qok-h">Dobrze! Termy po podstawieniu ${SUBST_C(res.subst, substColors(task, res.subst))} — ramki pokazują, co wstawiono za zmienne:</div>${unifiedTrees(task, i, res.subst)}`;
  }

  function solution(task, i, { okShown = false } = {}) {
    const p = pair(task, i);
    const res = Uni.unify(p.eqs);
    let head;
    if (!res.ok) head = '<p class="qres"><span class="tv">NIE</span> — termy nie są unifikowalne.</p>';
    else if (p.mode === 'mgu') head = `<p class="qres">Najogólniejszy unifikator: ${SUBST_C(res.sigma, substColors(task, res.sigma))}${res.sigma.length ? '' : ' (termy są już równe)'}</p>`;
    else if (p.mode === 'any') head = `<p class="qres">Na przykład najogólniejszy unifikator: ${SUBST(res.sigma)}.</p>`;
    else if (!Uni.sameSubst(res.sigma, p.given)) head = `<p class="qres">Najogólniejszy unifikator ${math('σ')} = ${SUBST(res.sigma)} różni się od podanego, więc jest dobrą odpowiedzią.</p>`;
    else {
      const { rho, other } = otherUnifier(p, res.sigma);
      head = `<p class="qres">Najogólniejszy unifikator to ${math('σ')} = ${SUBST(res.sigma)}. Każdy unifikator ma postać ${math('ϱσ')} (Def. 185), więc innym jest np. ${math('ϱσ')} = ${SUBST(other)} dla ${math('ϱ')} = ${SUBST(rho)}.</p>`;
    }
    // po dobrej odpowiedzi drzewa po unifikacji są już nad rozwiązaniem
    const trees = !res.ok ? failureTrees(task, res) : okShown && p.mode === 'mgu' ? '' : unifiedTrees(task, i, res.sigma);
    return `${head}<p class="qsub">Przebieg algorytmu z rysunku 13 (zawsze wybieramy pierwsze równanie):</p>${stepsHTML(res)}${trees}`;
  }

  /** Zmienna spoza `used`: w, v, u, …, potem w1, v1, … */
  function freshVar(used) {
    for (let i = 0; ; i++) {
      const v = ['w', 'v', 'u', 'z', 'y', 'x'].map(b => (i ? b + i : b)).find(n => !used.has(n));
      if (v) return v;
    }
  }

  /**
   * Inny unifikator niż σ (zadanie z 2011): ϱσ dla ϱ = [x/t], gdzie x to zmienna spoza dziedziny σ
   * (najlepiej z wartości σ), a t — stała z zadania albo świeża zmienna. Wtedy ϱσ(x) = t ≠ x = σ(x).
   */
  function otherUnifier(p, sigma) {
    const dom = new Set(sigma.map(([x]) => x));
    const vars = [...sigma.flatMap(([, t]) => Uni.vars(t)), ...Uni.problemVars(p.eqs)];
    const used = new Set([...vars, ...dom]);
    const x = vars.find(v => !dom.has(v)) || freshVar(used);
    used.add(x);
    const c = [...Uni.problemSymbols(p.eqs)].find(([, k]) => k === 0);
    const rho = [[x, c ? Uni.F(c[0]) : Uni.V(freshVar(used))]];
    return { rho, other: Uni.compose(x, rho[0][1], sigma) };
  }

  /* ---------- paleta ---------- */

  function palette(task) {
    const sig = Uni.signature(task);
    const vars = sig.vars.length ? sig.vars : ['x', 'y', 'z'];
    return [
      ['zmienne', vars.map(v => [Uni.nameHTML(v), v])],
      ['symbole', [...sig.consts.map(c => [Uni.nameHTML(c), c, `stała ${Uni.nameText(c)}`]),
        ...sig.fns.map(f => [`${Uni.nameHTML(f)}(`, f + '(', `symbol funkcyjny ${Uni.nameText(f)}`])]],
      ['zapis', [['/', '/', 'x/t — zmienną x zastępujemy termem t'], [',', ', '], [')', ')'], ['[', '['], [']', ']'], ['NIE', 'NIE', 'termy nie są unifikowalne']]],
    ];
  }

  /* ---------- własne zadanie ---------- */

  function readAsk() {
    const pairs = $('uniAskInput').value.split('\n').map(s => s.trim()).filter(Boolean);
    return { title: 'Własne zadanie', note: '', pairs };
  }

  function previewAsk() {
    const out = $('uniAskPreview');
    let task = null;
    if (!$('uniAskInput').value.trim()) out.innerHTML = '<span class="muted">Tu pojawi się podgląd par termów.</span>';
    else {
      try {
        task = Uni.makeTask(readAsk());
        out.innerHTML = `<span class="ok">✓</span> ${task.pairs.map(p => math(Uni.problemHTML(p.eqs))).join(' &nbsp;·&nbsp; ')}`;
      } catch (e) { out.innerHTML = problem(e); }
    }
    $('uniAskOk').disabled = !task;
    return task;
  }

  function openAsk(spec) {
    const own = spec && spec.title === 'Własne zadanie';
    $('uniAskInput').value = own ? spec.pairs.map(p => (typeof p === 'string' ? p : p.eq)).join('\n') : '';
    previewAsk();
    Modal.open('uniAskModal', { focus: $('uniAskInput') });
  }

  function acceptAsk() {
    if (!previewAsk()) return;
    Modal.close('uniAskModal');
    UI.uni.setTask(readAsk());
  }

  /* ---------- dział ---------- */

  const quiz = UI.quiz.create({
    sys: 'uni',
    keys: { work: 'nd-uni', backup: 'nd-uni-backup', level: 'nd-uni-level' },
    ids: { ws: 'uniWs', info: 'uniInfo', status: 'uniStatus', random: 'uniRandom', level: 'uniLevel', exMenu: 'uniExMenu', exList: 'uniExList',
      newBtn: 'uniNew', undo: 'uniUndo', redo: 'uniRedo', reset: 'uniReset' },
    core: { makeTask: Uni.makeTask, taskSpec: Uni.taskSpec, generate: Uni.generate, LEVELS: Uni.LEVELS, Err: Uni.UniError },
    examples: Examples.UNI,
    count: task => task.pairs.length,
    label: (task, i) => `Unifikator dla ${Uni.problemText(task.pairs[i].eqs)}`,
    given: () => false,
    givenAnswer: () => '',
    prompt,
    placeholder: (task, i) => (pair(task, i).mode === 'mgu' ? '[x/…] albo NIE' : 'unifikator albo NIE'),
    preview, check, feedback, onOk, solution, palette, statement,
    extra: { label: 'Drzewa', icon: 'tree', title: 'Pokaż termy jako drzewa', html: inputTrees },
    empty: {
      big: QEQ,
      title: 'Czy te termy są unifikowalne?',
      examples: 'albo zacznij od zadania z egzaminu:',
      text: 'Dla każdej pary termów wpisz najogólniejszy unifikator — np. <span class="math">[<i>x</i>/<i>a</i>, <i>z</i>/<i>g</i>(<i>y</i>)]</span> — albo „NIE”, jeśli nie istnieje. Termy i ich unifikację zobaczysz jako drzewa, a w rozwiązaniu — przebieg algorytmu z rysunku 13 skryptu.',
    },
    // w menu: pierwsze dwie pary, zapisane jak w treści zadania
    exampleText: e => e.pairs.slice(0, 2).map(p => Uni.problemHTML(Uni.parseProblem(typeof p === 'string' ? p : p.eq))).join(' · '),
    ask: { open: openAsk },
    texts: {
      share: 'Kopiuj link do bieżącego zadania', shared: 'Skopiowano link do zadania (bez Twoich odpowiedzi)',
      linkLoaded: 'Wczytano zadanie z linku', linkSame: 'To zadanie jest już otwarte', linkBad: 'Nie udało się odczytać zadania z linku',
      unreadable: 'Nie udało się odczytać zapisanego zadania z unifikacji — zachowano jego kopię zapasową',
      allOk: 'Wszystkie unifikatory poprawne!',
      intro: 'Obok każdej pary wpisz unifikator, o który pyta zadanie (zwykle najogólniejszy), w zapisie jak w skrypcie: <code>[x/t, …]</code> — albo <code>NIE</code>. <span class="kbd">Enter</span> sprawdza odpowiedź; przycisk <b>Drzewa</b> pokazuje termy jako drzewa.',
      checkedInfo: 'Przy poprawnych odpowiedziach widać drzewa termów po unifikacji. <b>Rozwiązanie</b> pokazuje przebieg algorytmu z rysunku 13.',
      doneInfo: 'Poniżej widać termy po unifikacji jako drzewa. Wylosuj następne zadanie albo wybierz inne z menu <b>Przykłady</b>.',
    },
  });

  function init() {
    quiz.init();
    $('uniAskInput').addEventListener('input', previewAsk);
    $('uniAskOk').addEventListener('click', acceptAsk);
    $('uniAskInput').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); acceptAsk(); } });
  }

  UI.uni = Object.freeze({ ...quiz, init });
})(globalThis.ND ||= {});
