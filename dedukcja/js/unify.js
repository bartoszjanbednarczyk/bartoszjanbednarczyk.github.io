/* =====================================================================
   Unifikacja termów (rozdz. 12 skryptu): termy, podstawienia (Def. 183), algorytm
   unifikacji z rysunku 13 z zapisem kroków, sprawdzanie, czy podstawienie jest
   najogólniejszym unifikatorem (Def. 185), układ drzew termów i losowe zadania.
   Moduł czysty (bez DOM) — działa też w Node (testy); nazwy wypisuje jak formula.js,
   losuje przez random.js.

   Termy:  { v: 'x' }                — zmienna (u, v, w, x, y, z, także z indeksem: x1 = x₁)
           { f: 'g', args: [...] }   — symbol funkcyjny z argumentami; stała to symbol bez argumentów
   Rodzaj symbolu wynika z nazwy, jak w skrypcie: zmienne zaczynają się od u–z, pozostałe
   litery to symbole funkcyjne (z argumentami) albo stałe (bez nich). Symbol ma w całym
   zadaniu stałą liczbę argumentów (Def. 181).
   Podstawienie: tablica par [x, t] (kolejność tylko do wypisywania), czyli [x/t, …].
   ===================================================================== */
(function (ND) {
  'use strict';

  class UniError extends Error {
    constructor(message) { super(message); this.name = 'UniError'; }
  }

  /**
   * work — łączna liczba symboli w zbiorach S i podstawieniach σ we wszystkich krokach algorytmu oraz w σ(t) i σ(s)
   * (tyle pokazuje rozwiązanie); termy rosną przy podstawianiu nawet wykładniczo (zadanie 645.4).
   */
  const LIMITS = Object.freeze({ chars: 400, size: 120, depth: 20, equations: 8, pairs: 8, steps: 400, work: 50000 });

  /* ---------- termy ---------- */

  const V = v => ({ v });
  const F = (f, args = []) => ({ f, args });
  const isVar = t => typeof t.v === 'string';
  const isVarName = n => /^[u-z]\d*$/.test(n);

  const termKey = t => (isVar(t) ? t.v : t.args.length ? `${t.f}(${t.args.map(termKey).join(',')})` : t.f);
  const termEq = (a, b) => termKey(a) === termKey(b);
  const termSize = t => (isVar(t) ? 1 : 1 + t.args.reduce((s, a) => s + termSize(a), 0));
  /** Liczba symboli termów, ale najwyżej limit + 1 — liczenie przerywamy (wspólne poddrzewa liczą się wielokrotnie). */
  function sizeUpTo(terms, limit) {
    let n = 0;
    const count = t => ++n > limit || (!isVar(t) && t.args.some(count));
    terms.some(count);
    return n;
  }
  /** Głębokość drzewa termu: liczba krawędzi na najdłuższej ścieżce od korzenia (zmienna i stała — 0). */
  const termDepth = t => (isVar(t) || !t.args.length ? 0 : 1 + Math.max(...t.args.map(termDepth)));

  /** Zmienne termu w kolejności pierwszego wystąpienia (FV(t)). */
  function vars(t, out = []) {
    if (isVar(t)) { if (!out.includes(t.v)) out.push(t.v); } else t.args.forEach(a => vars(a, out));
    return out;
  }
  const occurs = (x, t) => (isVar(t) ? t.v === x : t.args.some(a => occurs(x, a)));

  /** Symbole funkcyjne i stałe termu: Map nazwa → liczba argumentów. */
  function symbols(t, out = new Map()) {
    if (!isVar(t)) { if (!out.has(t.f)) out.set(t.f, t.args.length); t.args.forEach(a => symbols(a, out)); }
    return out;
  }

  /* ---------- nazwy i wypisywanie ---------- */

  /** Nazwy jak w formułach (x1 → x₁) — te same funkcje co w formula.js. */
  const { plainName: nameText, htmlName: nameHTML } = ND.F;
  const fromSubscripts = s => s.replace(/[₀-₉]/g, c => String(c.codePointAt(0) - 0x2080));

  function termPrinter(name, sep = ', ') {
    const rec = t => (isVar(t) ? name(t.v) : t.args.length ? `${name(t.f)}(${t.args.map(rec).join(sep)})` : name(t.f));
    return rec;
  }
  const termText = termPrinter(nameText);
  const termHTML = termPrinter(nameHTML);
  /** Zapis do pola i linku (bez indeksów dolnych). */
  const termSource = termPrinter(n => n);

  /** Podstawienie [x/t, …] (Def. 183); puste — [] (identyczność). */
  const substText = s => `[${s.map(([x, t]) => `${nameText(x)}/${termText(t)}`).join(', ')}]`;
  const substHTML = s => `[${s.map(([x, t]) => `${nameHTML(x)}/${termHTML(t)}`).join(', ')}]`;
  const substSource = s => `[${s.map(([x, t]) => `${x}/${termSource(t)}`).join(', ')}]`;

  /** Równanie t ≟ s (w HTML znak „=” z „?” nad nim, jak w skrypcie). */
  const QEQ_HTML = '<span class="qeq" role="img" aria-label="równa się?"><span>?</span>=</span>';
  const eqText = ([t, s]) => `${termText(t)} ≟ ${termText(s)}`;
  const eqHTML = ([t, s]) => `${termHTML(t)} ${QEQ_HTML} ${termHTML(s)}`;
  /** Instancja problemu: jedno równanie albo zbiór {t₁ ≟ s₁, …}. */
  const problemText = eqs => (eqs.length === 1 ? eqText(eqs[0]) : `{${eqs.map(eqText).join(', ')}}`);
  const problemHTML = eqs => (eqs.length === 1 ? eqHTML(eqs[0]) : `{${eqs.map(eqHTML).join(', ')}}`);
  /** Zapis instancji do zapisu i linku (taskSpec): t =? s albo {t₁ =? s₁, …}. */
  const problemSource = eqs => (eqs.length === 1 ? `${termSource(eqs[0][0])} =? ${termSource(eqs[0][1])}`
    : `{${eqs.map(([t, s]) => `${termSource(t)} =? ${termSource(s)}`).join(', ')}}`);

  /* ---------- parser ---------- */

  /** Znaki równania t ≟ s i zapisy x ↦ t w podstawieniu (obok x/t). */
  const EQ_SIGNS = ['≟', '=?', '?='];
  const TO_SIGNS = ['↦', '->', ':=', '←', '→'];

  /** Tokeny: { k: '(' | ')' | ',' | '[' | ']' | '{' | '}' | '/' | '?=' | 'to' | '=' | 'name', v?, text? } (text — znak do komunikatów). */
  function tokenize(src) {
    const s = fromSubscripts(src.normalize('NFC'));
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/[\s\u00AD\u200B-\u200D\u2060]/.test(c)) { i++; continue; } // też znaki niewidoczne (np. z PDF)
      if ('(),[]{}/'.includes(c)) { toks.push({ k: c }); i++; continue; }
      const sign = [...EQ_SIGNS, ...TO_SIGNS].find(a => s.startsWith(a, i));
      if (sign) { toks.push({ k: EQ_SIGNS.includes(sign) ? '?=' : 'to', text: sign }); i += sign.length; continue; }
      if (c === '=') { toks.push({ k: '=' }); i++; continue; }
      const m = /^[a-z][a-z]*\d*/.exec(s.slice(i));
      if (m) {
        if (m[0].length > 1 && !/^[a-z]\d+$/.test(m[0])) {
          throw new UniError(`„${m[0]}” — symbole i zmienne to pojedyncze małe litery (z indeksem: x1 = x₁); między nimi stawiaj nawiasy i przecinki`);
        }
        toks.push({ k: 'name', v: m[0] });
        i += m[0].length;
        continue;
      }
      if (/[A-Z]/.test(c)) throw new UniError(`Wielka litera „${c}” — symbole i zmienne zapisuj małymi literami (zmienne: u–z)`);
      if (/\d/.test(c)) throw new UniError('Liczby nie są tu termami — stałe to litery (a, b, c, …)');
      throw new UniError(`Nieoczekiwany znak „${String.fromCodePoint(s.codePointAt(i))}”`);
    }
    return toks;
  }

  /** Parser termów na tokenach; arity — Map nazwa → liczba argumentów (wspólna dla zadania). */
  function termParser(toks, arity, state = { i: 0 }) {
    const peek = () => toks[state.i];
    let depth = 0;
    const term = () => {
      const t = peek();
      if (!t || t.k !== 'name') throw new UniError(!t ? 'Niedokończony term' : `Oczekiwano termu (zmiennej, stałej albo f(…)), a jest „${t.text || t.k}”`);
      state.i++;
      const name = t.v;
      if (peek() && peek().k === '(') {
        if (isVarName(name)) throw new UniError(`${nameText(name)} jest zmienną — nie ma argumentów (symbole funkcyjne to np. f, g, h)`);
        if (++depth > LIMITS.depth) throw new UniError('Za głęboko zagnieżdżony term');
        state.i++;
        const args = [term()];
        while (peek() && peek().k === ',') { state.i++; args.push(term()); }
        if (!peek() || peek().k !== ')') {
          throw new UniError(peek() && peek().k === 'name' ? `Argumenty ${nameText(name)} oddziel przecinkami`
            : `Brakuje nawiasu zamykającego ) po argumentach ${nameText(name)}`);
        }
        state.i++;
        depth--;
        return withArity(F(name, args), arity);
      }
      if (isVarName(name)) return V(name);
      return withArity(F(name, []), arity);
    };
    return term;
  }

  /** Pilnuje stałej liczby argumentów symbolu (Def. 181). */
  function withArity(t, arity) {
    const n = t.args.length, known = arity.get(t.f);
    if (known === undefined) arity.set(t.f, n);
    else if (known !== n) {
      const say = k => (k === 0 ? 'jako stała (bez argumentów)' : `z ${k} ${k === 1 ? 'argumentem' : 'argumentami'}`);
      throw new UniError(`Symbol ${nameText(t.f)} występuje ${say(known)} i ${say(n)} — w sygnaturze ma stałą liczbę argumentów`);
    }
    return t;
  }

  function parseTerm(src, arity = new Map()) {
    if (typeof src !== 'string' || !src.trim()) throw new UniError('Wpisz term');
    if (src.length > LIMITS.chars) throw new UniError('Za długi napis');
    const toks = tokenize(src), state = { i: 0 };
    const t = termParser(toks, arity, state)();
    if (state.i < toks.length) throw new UniError('Po termie zostały jeszcze symbole');
    if (termSize(t) > LIMITS.size) throw new UniError('Za duży term');
    return t;
  }

  /**
   * Instancja problemu unifikacji: „t ≟ s” (także „t =? s”, „t = s”) albo zbiór „{t₁ ≟ s₁, t₂ ≟ s₂}”.
   * Zwraca tablicę równań [t, s]; arity zbiera liczby argumentów symboli (wspólne dla całego zadania).
   */
  function parseProblem(src, arity = new Map()) {
    if (typeof src !== 'string' || !src.trim()) throw new UniError('Wpisz parę termów, np. f(x, a) ≟ f(b, y)');
    if (src.length > LIMITS.chars) throw new UniError('Za długi napis');
    const toks = tokenize(src), state = { i: 0 };
    const term = termParser(toks, arity, state);
    const braced = toks[0] && toks[0].k === '{';
    if (braced) state.i++;
    const eqs = [];
    for (;;) {
      const t = term();
      const op = toks[state.i];
      if (!op || (op.k !== '?=' && op.k !== '=')) throw new UniError('Między termami postaw ≟ (wpisz =? albo =)');
      state.i++;
      const s = term();
      eqs.push([t, s]);
      if (toks[state.i] && toks[state.i].k === ',') { state.i++; continue; }
      break;
    }
    if (braced) {
      if (toks[state.i] && toks[state.i].k === 'name') throw new UniError('Kolejne równania oddziel przecinkami');
      if (!toks[state.i] || toks[state.i].k !== '}') throw new UniError('Brakuje nawiasu klamrowego }');
      state.i++;
    } else if (eqs.length > 1) throw new UniError('Zbiór równań zapisz w nawiasach klamrowych: {t₁ ≟ s₁, t₂ ≟ s₂}');
    if (state.i < toks.length) throw new UniError('Po równaniu zostały jeszcze symbole');
    if (eqs.length > LIMITS.equations) throw new UniError('Za dużo równań');
    if (eqs.some(([t, s]) => termSize(t) + termSize(s) > LIMITS.size)) throw new UniError('Za duże termy');
    return eqs;
  }

  /** Odpowiedź „NIE” — termy nie są unifikowalne (także „nie ma (takiego) unifikatora”, „nie istnieje”, „brak (unifikatora)”). */
  const isNo = s => /^[\s„“”"'‚‘’«»]*(nie( ma( takiego)?( unifikatora)?| istnieje| są unifikowalne)?|nieunifikowalne|brak( takiego)?( unifikatora)?)[\s„“”"'‚‘’«».!]*$/i
    .test(s.replace(/\s+/g, ' '));

  /**
   * Podstawienie wpisane przez ucznia: [x/t, …], {x/t, …}, x/t, … albo x ↦ t, x := t, x = t.
   * Zwraca null (puste pole), { no: true } albo { subst }. Symbole funkcyjne i stałe muszą
   * pochodzić z zadania (z tą samą liczbą argumentów); świeże zmienne są dozwolone.
   */
  function parseSubst(src, arity) {
    if (typeof src !== 'string' || !src.trim()) return null;
    if (isNo(src)) return { no: true };
    if (src.length > LIMITS.chars) throw new UniError('Za długi napis');
    const toks = tokenize(src), state = { i: 0 };
    const local = new Map(arity);
    const term = termParser(toks, local, state);
    const open = toks[0] && (toks[0].k === '[' || toks[0].k === '{') ? toks[0].k : null;
    if (open) state.i++;
    const close = open === '[' ? ']' : '}';
    const subst = [];
    const done = () => (open ? toks[state.i] && toks[state.i].k === close : state.i >= toks.length);
    while (!done()) {
      const x = toks[state.i];
      if (!x) throw new UniError(open ? `Brakuje nawiasu zamykającego ${close}` : 'Niedokończone podstawienie');
      if (x.k !== 'name' || !isVarName(x.v)) {
        throw new UniError(x.k === 'name' ? `Po lewej stronie / stoi zmienna, a ${nameText(x.v)} nie jest zmienną (zapis [x/t] — x zastępujemy termem t)`
          : 'Podstawienie zapisz jako [x/t, y/s], np. [x/a, y/g(a)]');
      }
      state.i++;
      const sep = toks[state.i];
      if (!sep || (sep.k !== '/' && sep.k !== 'to' && sep.k !== '=')) throw new UniError(`Po zmiennej ${nameText(x.v)} postaw / i term, np. ${nameText(x.v)}/a`);
      state.i++;
      const t = term();
      const same = subst.find(([y]) => y === x.v);
      if (same && !termEq(same[1], t)) throw new UniError(`Zmienna ${nameText(x.v)} ma w podstawieniu dwie wartości`);
      if (!same) subst.push([x.v, t]);
      const next = toks[state.i];
      if (next && next.k === ',') { state.i++; continue; }
      if (open && !next) throw new UniError(`Brakuje nawiasu zamykającego ${close}`);
      if (next && (next.k === ']' || next.k === '}') && !done()) {
        throw new UniError(open ? `Nawias ${next.k} nie pasuje do ${open}` : `Brakuje nawiasu otwierającego ${next.k === ']' ? '[' : '{'}`);
      }
      if (!done()) throw new UniError('Kolejne pary podstawienia oddziel przecinkami');
    }
    if (open) state.i++;
    if (state.i < toks.length) throw new UniError('Po podstawieniu zostały jeszcze symbole');
    // liczby argumentów pilnuje już withArity (local zaczyna od sygnatury zadania); zostają nowe symbole
    for (const name of local.keys()) {
      if (!arity.has(name)) throw new UniError(`Symbol ${nameText(name)} nie występuje w zadaniu — użyj symboli z zadania (świeże mogą być tylko zmienne)`);
    }
    // x/x nic nie zmienia — pomijamy
    return { subst: subst.filter(([x, t]) => !(isVar(t) && t.v === x)) };
  }

  /* ---------- podstawienia ---------- */

  /** σ(t) — wartość termu przy podstawieniu (podstawienie równoczesne, Def. 183). */
  function apply(subst, t) {
    if (isVar(t)) { const b = subst.find(([x]) => x === t.v); return b ? b[1] : t; }
    return t.args.length ? F(t.f, t.args.map(a => apply(subst, a))) : t;
  }
  /** [x/t]σ — złożenie, w którym najpierw działa σ (jak w algorytmie z rysunku 13). */
  function compose(x, t, sigma) {
    const one = [[x, t]];
    const out = sigma.map(([y, r]) => [y, apply(one, r)]).filter(([y, r]) => !(isVar(r) && r.v === y));
    if (!sigma.some(([y]) => y === x) && !(isVar(t) && t.v === x)) out.push([x, t]);
    return out;
  }
  const domainOf = s => s.map(([x]) => x);
  /** Podstawienia równe jako funkcje (na wszystkich zmiennych). */
  function sameSubst(a, b) {
    const xs = new Set([...domainOf(a), ...domainOf(b)]);
    return [...xs].every(x => termEq(apply(a, V(x)), apply(b, V(x))));
  }
  const isUnifier = (subst, eqs) => eqs.every(([t, s]) => termEq(apply(subst, t), apply(subst, s)));

  /**
   * Dopasowanie: czy istnieje ρ, dla którego ρ(pattern) = target (ρ rozszerza `rho`)? Zwraca ρ albo null.
   */
  function match(pattern, target, rho) {
    if (isVar(pattern)) {
      const b = rho.get(pattern.v);
      if (b) return termEq(b, target) ? rho : null;
      rho.set(pattern.v, target);
      return rho;
    }
    if (isVar(target) || target.f !== pattern.f || target.args.length !== pattern.args.length) return null;
    for (let i = 0; i < pattern.args.length; i++) if (!match(pattern.args[i], target.args[i], rho)) return null;
    return rho;
  }

  /**
   * Czy σ' jest ogólniejsze od σ (Def. 185: istnieje ρ, że σ = ρσ')? Sprawdzamy na wszystkich zmiennych,
   * które cokolwiek znaczą (dziedziny obu podstawień, zmienne ich wartości i zadania) — poza nimi oba
   * podstawienia są identycznością. Zwraca ρ jako podstawienie albo null.
   */
  function moreGeneral(sigmaP, sigma, extraVars = []) {
    const xs = new Set(extraVars);
    for (const s of [sigma, sigmaP]) for (const [x, t] of s) { xs.add(x); vars(t).forEach(v => xs.add(v)); }
    const rho = new Map();
    for (const x of xs) if (!match(apply(sigmaP, V(x)), apply(sigma, V(x)), rho)) return null;
    return [...rho].filter(([x, t]) => !(isVar(t) && t.v === x));
  }

  /* ---------- algorytm unifikacji (rysunek 13) ---------- */

  /** S jest zbiorem: te same równania (np. po rozkładzie f(x, x) ≟ f(a, a) albo po podstawieniu) liczą się raz. */
  function eqSet(eqs) {
    const seen = new Set();
    return eqs.filter(([t, s]) => {
      const key = `${termKey(t)}≟${termKey(s)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * Algorytm z rysunku 13: zbiór równań S, podstawienie σ ← []; dopóki S ≠ ∅, wybieramy równanie
   * (zawsze pierwsze z listy) i:
   *   'decompose' — f(t′…) ≟ f(s′…): zamiast niego równania argumentów (na początek listy),
   *   'clash'     — f(…) ≟ g(…), f ≠ g: nie ma unifikatora,
   *   'occurs'    — x ≟ t, x ∈ FV(t), x ≠ t: nie ma unifikatora,
   *   'delete'    — x ≟ x: [x/x] nic nie zmienia, równanie znika,
   *   'bind'      — x ≟ t: S ← [x/t][S], σ ← [x/t]σ,
   *   'swap'      — t ≟ x, t nie jest zmienną: w zamian x ≟ t.
   * S to zbiór — powtórzone równania liczą się raz. Rzuca UniError ponad LIMITS.steps albo LIMITS.work.
   * Wynik: { ok, sigma (gdy ok), steps: [{ S, eq, rule, sigma, x?, t? }], fail? (ostatni krok) }.
   */
  function unify(eqs) {
    let S = eqs.map(([t, s]) => [t, s]);
    let sigma = [];
    const steps = [];
    let budget = LIMITS.work;
    const spend = terms => {
      budget -= sizeUpTo(terms, budget);
      if (budget < 0) throw new UniError('Za duże termy w krokach algorytmu');
    };
    while (S.length) {
      if (steps.length >= LIMITS.steps) throw new UniError('Za dużo kroków algorytmu');
      spend([...S.flat(), ...sigma.map(([, r]) => r)]);
      if (S.length > 1) S = eqSet(S);
      const [eq, ...rest] = S;
      const [t, s] = eq;
      const step = { S, eq };
      if (!isVar(t) && !isVar(s)) {
        if (t.f !== s.f || t.args.length !== s.args.length) {
          steps.push({ ...step, rule: 'clash', sigma });
          return { ok: false, steps, fail: steps[steps.length - 1] };
        }
        S = [...t.args.map((a, i) => [a, s.args[i]]), ...rest];
        steps.push({ ...step, rule: 'decompose', sigma });
      } else if (isVar(t)) {
        if (isVar(s) && s.v === t.v) {
          S = rest;
          steps.push({ ...step, rule: 'delete', sigma });
        } else if (occurs(t.v, s)) {
          steps.push({ ...step, rule: 'occurs', sigma, x: t.v, t: s });
          return { ok: false, steps, fail: steps[steps.length - 1] };
        } else {
          const one = [[t.v, s]];
          S = rest.map(([a, b]) => [apply(one, a), apply(one, b)]);
          sigma = compose(t.v, s, sigma);
          steps.push({ ...step, rule: 'bind', sigma, x: t.v, t: s });
        }
      } else {
        S = [[s, t], ...rest];
        steps.push({ ...step, rule: 'swap', sigma });
      }
    }
    spend(eqs.flatMap(([t, s]) => [apply(sigma, t), apply(sigma, s)]));
    return { ok: true, sigma, steps };
  }

  /** Zmienne instancji problemu (w kolejności wystąpienia). */
  const problemVars = eqs => eqs.reduce((out, [t, s]) => vars(s, vars(t, out)), []);
  /** Symbole instancji: Map nazwa → liczba argumentów. */
  const problemSymbols = eqs => eqs.reduce((m, [t, s]) => symbols(s, symbols(t, m)), new Map());

  /**
   * Ocena odpowiedzi (mode: 'mgu' — najogólniejszy unifikator albo NIE; 'any' — dowolny unifikator albo NIE;
   * 'other' — unifikator różny od `given`, albo NIE, gdy innego nie ma):
   *   { state: 'empty' } | { state: 'invalid', msg } | { state: 'ok', subst? }
   *   | { state: 'wrong', why, subst? } — why: 'unifiable' (wpisano NIE, a unifikator jest),
   *     'none' (termy nie są unifikowalne), 'notunifier', 'notmgu' (unifikator, ale nie najogólniejszy), 'same'.
   */
  function check(eqs, raw, { mode = 'mgu', given = null, arity = problemSymbols(eqs) } = {}) {
    let ans;
    try { ans = parseSubst(raw, arity); } catch (e) { return { state: 'invalid', msg: e.message }; }
    if (!ans) return { state: 'empty' };
    const res = unify(eqs);
    if (ans.no) {
      if (!res.ok) return { state: 'ok' };
      return { state: 'wrong', why: 'unifiable' };
    }
    const subst = ans.subst;
    if (!res.ok) return { state: 'wrong', why: 'none', subst };
    if (!isUnifier(subst, eqs)) return { state: 'wrong', why: 'notunifier', subst };
    if (mode === 'any') return { state: 'ok', subst };
    if (mode === 'other') return given && sameSubst(subst, given) ? { state: 'wrong', why: 'same', subst } : { state: 'ok', subst };
    const rho = moreGeneral(subst, res.sigma, problemVars(eqs));
    return rho ? { state: 'ok', subst } : { state: 'wrong', why: 'notmgu', subst };
  }

  /**
   * Pozycje, w których dwa termy się różnią (od góry; dalej nie schodzimy): ścieżki (tablice indeksów argumentów).
   */
  function differences(a, b, path = [], out = []) {
    if (termEq(a, b)) return out;
    if (isVar(a) || isVar(b) || a.f !== b.f || a.args.length !== b.args.length) { out.push(path); return out; }
    a.args.forEach((x, i) => differences(x, b.args[i], [...path, i], out));
    return out;
  }

  /* ---------- drzewa termów ---------- */

  /**
   * Term z oznaczeniem pochodzenia: σ(t), w którym poddrzewa wstawione za zmienne t pamiętają te zmienne
   * (pole from) — na rysunku są tłem w kolorze zmiennej.
   */
  function applyMarked(subst, t) {
    if (isVar(t)) {
      const b = subst.find(([x]) => x === t.v);
      return b ? { ...b[1], from: t.v } : t;
    }
    return t.args.length ? F(t.f, t.args.map(a => applyMarked(subst, a))) : t;
  }

  /**
   * Układ drzewa termu (rysunek „od korzenia w dół”): węzły z pozycjami środków (x, y), krawędzie,
   * prostokąty pochodzenia (from) i wymiary. width(label) — szerokość etykiety w jednostkach rysunku.
   *   opts: { width, gapX, gapY, mark: Set ścieżek wyróżnionych (jako napisy '0.1') }
   */
  function layout(t, { width = l => 9 * l.length + 8, gapX = 14, gapY = 44, pad = 12, mark = new Set() } = {}) {
    const nodes = [], edges = [], boxes = [];
    const NODE_H = 26;
    // szerokość poddrzewa
    const measure = (n) => {
      const w = Math.max(width(label(n)), 22);
      if (isVar(n) || !n.args.length) return { n, w, total: w, kids: [] };
      const kids = n.args.map(measure);
      const kidsW = kids.reduce((s, k) => s + k.total, 0) + gapX * (kids.length - 1);
      return { n, w, total: Math.max(w, kidsW), kids };
    };
    const label = n => (isVar(n) ? n.v : n.f);
    const place = (m, left, depth, path) => {
      const y = pad + depth * gapY + NODE_H / 2;
      let x;
      if (!m.kids.length) x = left + m.total / 2;
      else {
        const kidsW = m.kids.reduce((s, k) => s + k.total, 0) + gapX * (m.kids.length - 1);
        let cur = left + (m.total - kidsW) / 2;
        const xs = m.kids.map((k, i) => {
          const kx = place(k, cur, depth + 1, [...path, i]);
          cur += k.total + gapX;
          return kx;
        });
        // nad dziećmi, ale w granicach poddrzewa (szeroka etykieta nad wąskim, niesymetrycznym poddrzewem)
        x = Math.min(Math.max((xs[0] + xs[xs.length - 1]) / 2, left + m.w / 2), left + m.total - m.w / 2);
        xs.forEach((kx, i) => edges.push({ x1: x, y1: y + NODE_H / 2, x2: kx, y2: pad + (depth + 1) * gapY, path: [...path, i] }));
      }
      const key = path.join('.');
      nodes.push({ x, y, w: m.w, h: NODE_H, label: label(m.n), kind: isVar(m.n) ? 'var' : m.n.args.length ? 'fn' : 'const', path, mark: mark.has(key) });
      if (m.n.from) boxes.push({ from: m.n.from, path });
      return x;
    };
    const root = measure(t);
    place(root, pad, 0, []);
    const maxDepth = termDepth(t);
    // prostokąt pochodzenia obejmuje całe wstawione poddrzewo
    const rects = boxes.map(b => {
      const inside = nodes.filter(n => n.path.length >= b.path.length && b.path.every((p, i) => n.path[i] === p));
      const x1 = Math.min(...inside.map(n => n.x - n.w / 2)) - 5, x2 = Math.max(...inside.map(n => n.x + n.w / 2)) + 5;
      const y1 = Math.min(...inside.map(n => n.y - n.h / 2)) - 5, y2 = Math.max(...inside.map(n => n.y + n.h / 2)) + 5;
      return { from: b.from, x: x1, y: y1, w: x2 - x1, h: y2 - y1, path: b.path };
    });
    return {
      nodes, edges, rects,
      width: root.total + 2 * pad,
      height: pad * 2 + maxDepth * gapY + NODE_H,
    };
  }

  /* ---------- zadania ---------- */

  /**
   * Zadanie z opisu: { pairs: [napis | { eq, mode?, given? }], title?, note? } — wspólna sygnatura
   * (liczby argumentów symboli) dla wszystkich par. Zwraca { pairs: [{ eqs, mode, given }], arity, … }.
   */
  function makeTask(spec) {
    if (!spec || !Array.isArray(spec.pairs) || !spec.pairs.length) throw new UniError('Zadanie nie ma par termów');
    if (spec.pairs.length > LIMITS.pairs) throw new UniError(`Za dużo par (najwyżej ${LIMITS.pairs})`);
    const arity = new Map();
    const pairs = spec.pairs.map((p, i) => {
      const o = typeof p === 'string' ? { eq: p } : p || {};
      try {
        const eqs = parseProblem(o.eq, arity);
        const mode = ['mgu', 'any', 'other'].includes(o.mode) ? o.mode : 'mgu';
        const given = mode === 'other' ? parseSubst(o.given, arity) : null;
        if (mode === 'other' && !(given && given.subst)) throw new UniError('Podaj unifikator, od którego odpowiedź ma się różnić');
        unify(eqs); // limity algorytmu (kroki, rozmiar termów): rozwiązanie musi dać się policzyć i pokazać
        // zapis (taskSpec, z odstępami) też musi zmieścić się w limicie — inaczej zadanie nie dałoby się odczytać z zapisu ani z linku
        if (problemSource(eqs).length > LIMITS.chars || (given && substSource(given.subst).length > LIMITS.chars)) throw new UniError('Za długi zapis pary termów (z odstępami po przecinkach)');
        return { eqs, mode, given: given ? given.subst : null };
      } catch (e) { throw new UniError(spec.pairs.length > 1 ? `Para ${i + 1}: ${e.message}` : e.message); }
    });
    const short = s => (typeof s === 'string' ? s.slice(0, 200) : '');
    return { title: short(spec.title), note: short(spec.note), pairs, arity };
  }

  function taskSpec(task) {
    return {
      title: task.title, note: task.note,
      pairs: task.pairs.map(p => {
        const eq = problemSource(p.eqs);
        return p.mode === 'mgu' ? eq : { eq, mode: p.mode, given: p.given ? substSource(p.given) : undefined };
      }),
    };
  }

  /** Opis sygnatury do treści zadania: { fns: [...], consts: [...], vars: [...] } (nazwy w kolejności alfabetycznej). */
  function signature(task) {
    const fns = [], consts = [];
    for (const [n, k] of task.arity) (k ? fns : consts).push(n);
    const vs = task.pairs.reduce((out, p) => {
      problemVars(p.eqs).forEach(v => { if (!out.includes(v)) out.push(v); });
      return out;
    }, []);
    const sort = xs => xs.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    return { fns: sort(fns), consts: sort(consts), vars: sort(vs) };
  }

  /* ---------- losowe zadania ---------- */

  const { rng, pick, shuffle } = ND.Rand;   // to samo ziarno — to samo zadanie

  /**
   * extra — ile symboli ponad korzenie f(…) obu termów (limit rozmiaru zależy więc od liczby argumentów f);
   * minSize — najmniejszy łączny rozmiar pary; minSteps — ile podstawień przed porażką w parze bez unifikatora.
   */
  const LEVELS = Object.freeze({
    latwe: Object.freeze({ label: 'łatwe', pairs: 4, depth: 2, extra: 3, minSteps: 0, minSize: 0 }),
    srednie: Object.freeze({ label: 'średnie', pairs: 4, depth: 2, extra: 6, minSteps: 1, minSize: 9 }),
    trudne: Object.freeze({ label: 'trudne', pairs: 4, depth: 3, extra: 10, minSteps: 2, minSize: 12 }),
  });

  /** Losowy term nad sygnaturą: f (2 lub 3 argumenty), g (1 lub 2), stałe a, b, zmienne. */
  function randTerm(r, sig, depth) {
    const roll = r();
    if (depth <= 0 || roll < 0.42) return r() < 0.7 ? V(pick(r, sig.vars)) : F(pick(r, sig.consts));
    const f = r() < 0.6 ? sig.g : sig.f;
    return F(f.n, Array.from({ length: f.k }, () => randTerm(r, sig, depth - 1)));
  }

  /** Klucz pary z dokładnością do nazw zmiennych i kolejności stron — to samo zadanie nie trafi do zestawu dwa razy. */
  function pairKey(t, s) {
    const key = (a, b) => {
      const names = new Map();
      const rename = u => (isVar(u) ? V(names.get(u.v) || names.set(u.v, `v${names.size}`).get(u.v)) : F(u.f, u.args.map(rename)));
      return `${termKey(rename(a))}≟${termKey(rename(b))}`;
    };
    return [key(t, s), key(s, t)].sort()[0];
  }

  /** Rodzaj pary: 'mgu' (unifikowalna), 'clash' (różne symbole) albo 'occurs' (zmienna w swoim termie). */
  function kindOf(res) { return res.ok ? 'mgu' : res.fail.rule; }

  /** Czy para jest ciekawa jak na egzaminie (nie za prosta, nie za duża). */
  function goodPair(eq, res, L, maxSize) {
    const [t, s] = eq;
    const size = termSize(t) + termSize(s);
    if (termEq(t, s) || size > maxSize || size < L.minSize) return false;
    if (isVar(t) || isVar(s)) return false;
    const binds = res.steps.filter(x => x.rule === 'bind').length;
    if (res.ok) return res.sigma.length >= 2 && res.sigma.some(([, v]) => !isVar(v)) && binds >= 2;
    return binds >= L.minSteps;
  }

  /** Losowe zadanie: cztery pary termów o wspólnym korzeniu, w tym unifikowalne i nie (konflikt symboli, zmienna w termie). */
  function generate(seed, level = 'srednie') {
    const L = LEVELS[level] || LEVELS.srednie;
    // to samo ziarno — to samo zadanie; kolejne próby (rzadko potrzebne) mają ziarna pochodne
    for (let attempt = 0; attempt < 20; attempt++) {
      const spec = generateOnce(((seed >>> 0) + attempt * 0x9E3779B1) >>> 0, L);
      if (spec) return { ...spec, title: `Losowe zadanie (${L.label})`, note: `ziarno ${seed >>> 0}`, level, seed: seed >>> 0 };
    }
    throw new UniError('Nie udało się wylosować zadania');
  }

  /** Jedna próba: zadanie z parami unifikowalnymi i nieunifikowalnymi albo null. */
  function generateOnce(seed, L) {
    const r = rng(seed);
    const fk = r() < 0.5 ? 2 : 3, gk = r() < 0.6 ? 1 : 2;
    const maxSize = 2 * (1 + fk) + L.extra;
    const sig = { f: { n: 'f', k: fk }, g: { n: 'g', k: gk }, consts: r() < 0.5 ? ['a'] : ['a', 'b'], vars: ['x', 'y', 'z'] };
    const nMgu = 1 + Math.floor(r() * (L.pairs - 1));
    // pary bez unifikatora na przemian: konflikt symboli i zmienna w termie (pierwsza losowo)
    const fails = r() < 0.5 ? ['clash', 'occurs'] : ['occurs', 'clash'];
    const wanted = shuffle(r, [...Array(nMgu).fill('mgu'), ...Array.from({ length: L.pairs - nMgu }, (_, i) => fails[i % 2])]);
    const pairs = [];
    const seen = new Set();
    for (const kind of wanted) {
      let found = null;
      for (let attempt = 0; attempt < 4000 && !found; attempt++) {
        const t = F('f', Array.from({ length: fk }, () => randTerm(r, sig, L.depth - (r() < 0.3 ? 1 : 0))));
        const s = F('f', Array.from({ length: fk }, () => randTerm(r, sig, L.depth - (r() < 0.5 ? 1 : 0))));
        const eq = [t, s];
        const res = unify([eq]);
        if (kindOf(res) !== kind || !goodPair(eq, res, L, maxSize)) continue;
        const key = pairKey(t, s);
        if (!seen.has(key)) { found = eq; seen.add(key); }
      }
      if (!found) return null;
      pairs.push(`${termSource(found[0])} =? ${termSource(found[1])}`);
    }
    return { pairs };
  }

  ND.Uni = Object.freeze({
    UniError, LIMITS, LEVELS,
    V, F, isVar, isVarName, termKey, termEq, termSize, termDepth, vars, occurs, symbols,
    nameText, nameHTML, termText, termHTML, termSource,
    substText, substHTML, substSource, eqText, eqHTML, problemText, problemHTML, QEQ_HTML,
    parseTerm, parseProblem, parseSubst, isNo,
    apply, compose, sameSubst, isUnifier, moreGeneral, unify, problemVars, problemSymbols, check, differences,
    applyMarked, layout, makeTask, taskSpec, signature, generate,
  });
})(globalThis.ND ||= {});
