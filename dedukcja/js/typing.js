/* =====================================================================
   Typowanie wyrażeń zbudowanych z funkcji — jak w zadaniach z kolokwiów i egzaminów:
   „Rozważmy funkcje f : (A × B)^C → (A × C)^B, … oraz elementy a ∈ A, … W tym zadaniu
   uznamy wyrażenie za poprawne, jeśli dla każdej użytej w nim funkcji (i dla dowolnych
   zbiorów A, B i C) jej argument należy do dziedziny tej funkcji. Jeśli wyrażenie jest
   poprawne, to przez jego typ rozumiemy zbiór, do którego należy element oznaczany przez
   to wyrażenie.” Moduł czysty (bez DOM) — działa też w Node (testy).

   Typy (zbiory):  { k: 'set', n }          — zbiór: A, B, C, … (dowolne zbiory), ℕ, ℤ, ℚ, ℝ, {0, 1}
                   { k: 'pow', a }          — 𝒫(a)
                   { k: 'prod', items }     — iloczyn kartezjański a₁ × … × aₙ, n ≥ 2 (Def. 82:
                                              A × B × C to trójki, a (A × B) × C — pary, których
                                              pierwszy element jest parą; to różne zbiory)
                   { k: 'fun', dom, cod }   — zbiór funkcji cod^dom; f : dom → cod znaczy f ∈ cod^dom
   Wyrażenia:      { k: 'id', n }           — funkcja albo element (f, g_A, f1, curry, a)
                   { k: 'num', v }          — liczba naturalna (42) ∈ ℕ
                   { k: 'setlit', items }   — skończony zbiór liczb ({1, 2, 3}) ∈ 𝒫(ℕ)
                   { k: 'pair', items }     — para (krotka) ⟨e₁, …, eₙ⟩
                   { k: 'app', f, args }    — f(e₁, …, eₙ), czyli f(⟨e₁, …, eₙ⟩) dla n ≥ 2
                   { k: 'comp', f, g }      — złożenie f ∘ g (najpierw g, potem f); także f · g
                   pole p: true — wyrażenie było w nawiasach (wypisujemy je tak, jak w zadaniu)
   Typy są równe tylko wtedy, gdy są zapisane tak samo (z dokładnością do zapisu B^A = A → B):
   zbiory A, B, C są dowolne, więc np. A^B i B^A to różne typy, choć dla A = B byłyby równe.
   Argument należy do dziedziny, gdy jego typ się w niej zawiera — a to dla zbiorów-zmiennych
   znaczy równość, zaś zbiory liczb zawierają się w sobie jak w matematyce ({0, 1} ⊆ ℕ ⊆ ℤ ⊆ ℚ ⊆ ℝ;
   liczbę i zbiór liczb sprawdzamy po wartości: 1 ∈ {0, 1}).
   ===================================================================== */
(function (ND) {
  'use strict';

  class TypError extends Error {
    constructor(message) { super(message); this.name = 'TypError'; }
  }

  /** Limity: wpisane odpowiedzi, wyrażenia i zadania (także z linku albo zapisu). */
  const LIMITS = Object.freeze({ chars: 300, size: 80, depth: 24, decls: 16, items: 12, defs: 8, numeral: 9, setlit: 12 });

  /* ---------- typy: konstruktory ---------- */

  const SET = n => ({ k: 'set', n });
  const POW = a => ({ k: 'pow', a });
  const PROD = items => ({ k: 'prod', items });
  const FUN = (dom, cod) => ({ k: 'fun', dom, cod });
  const NAT = SET('ℕ');
  const isFun = t => !!t && t.k === 'fun';

  /** Zbiory liczbowe: wpisywane też jako N, Z, Q, R (zbiorów-zmiennych o tych nazwach nie ma w zadaniach). */
  const NUMBER_SETS = Object.freeze({ N: 'ℕ', 'ℕ': 'ℕ', Z: 'ℤ', 'ℤ': 'ℤ', Q: 'ℚ', 'ℚ': 'ℚ', R: 'ℝ', 'ℝ': 'ℝ' });
  const isNumberSet = n => ['ℕ', 'ℤ', 'ℚ', 'ℝ'].includes(n);
  const isFiniteSet = n => n[0] === '{';
  /** Zbiór-zmienna (A, B, C, A₁ …) — a nie ℕ ani zbiór skończony. */
  const isSetVar = n => !isNumberSet(n) && !isFiniteSet(n);

  /** Klucz typu: równe typy ⇔ równe klucze. */
  function typeKey(t) {
    switch (t.k) {
      case 'set': return t.n;
      case 'pow': return `P(${typeKey(t.a)})`;
      case 'prod': return `(${t.items.map(typeKey).join('×')})`;
      default: return `[${typeKey(t.dom)}→${typeKey(t.cod)}]`;
    }
  }
  const typeEq = (a, b) => typeKey(a) === typeKey(b);

  /** Zbiory-zmienne występujące w typie (w kolejności pierwszego wystąpienia). */
  function setVars(t, out = []) {
    if (t.k === 'set') { if (isSetVar(t.n) && !out.includes(t.n)) out.push(t.n); }
    else if (t.k === 'pow') setVars(t.a, out);
    else if (t.k === 'prod') t.items.forEach(x => setVars(x, out));
    else { setVars(t.dom, out); setVars(t.cod, out); }
    return out;
  }

  /** Zbiory-zmienne kilku typów, posortowane jak w treści zadania: A, B, C, A₁, A₂, …, A₁₀. */
  const sortedSetVars = types => types.reduce((out, t) => setVars(t, out), []).sort((x, y) => x.localeCompare(y, 'en', { numeric: true }));

  const typeSize = t => (t.k === 'set' ? 1 : t.k === 'pow' ? 1 + typeSize(t.a) : t.k === 'prod'
    ? 1 + t.items.reduce((s, x) => s + typeSize(x), 0) : 1 + typeSize(t.dom) + typeSize(t.cod));

  /* ---------- nazwy ---------- */

  const SUB_DIGITS = '₀₁₂₃₄₅₆₇₈₉';
  const fromSubscripts = s => s.replace(/[₀-₉]/g, c => String(SUB_DIGITS.indexOf(c)));
  /** g_1, g1 i g₁ to ten sam symbol (na ekranie wszystkie to g₁). */
  const canonName = n => fromSubscripts(n).replace(/^([A-Za-z]+)_(\d+)$/, '$1$2');
  const toSubscripts = d => [...d].map(c => SUB_DIGITS[+c]).join('');

  /** Nazwa → podstawa i indeks dolny: f1 → f, 1; g_A → g, A; curry → curry. */
  function splitName(n) {
    const u = n.indexOf('_');
    if (u > 0) return { base: n.slice(0, u), sub: n.slice(u + 1) };
    const m = /^(.*?)(\d*)$/.exec(n);
    return { base: m[1], sub: m[2] };
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function nameHTML(n) {
    const { base, sub } = splitName(n);
    const s = !sub ? '' : /^\d+$/.test(sub) ? `<sub>${sub}</sub>` : `<sub><i>${esc(sub)}</i></sub>`;
    return `<i>${esc(base)}</i>${s}`;
  }
  function nameText(n) {
    const { base, sub } = splitName(n);
    return !sub ? base : /^\d+$/.test(sub) ? base + toSubscripts(sub) : `${base}_${sub}`;
  }

  /* ---------- typy: wypisywanie ---------- */

  const FINITE_TEXT = n => `{${n.slice(1, -1).split(',').join(', ')}}`;
  const setText = n => (isFiniteSet(n) ? FINITE_TEXT(n) : nameText(n));
  const setHTML = n => (isFiniteSet(n) ? esc(FINITE_TEXT(n)) : isNumberSet(n) ? n : nameHTML(n));

  /** Wypisywanie typu w formacie `fmt`; funkcje jako potęgi (B^A), jak w odpowiedziach z egzaminów. */
  function typePrinter(fmt) {
    const rec = t => {
      switch (t.k) {
        case 'set': return fmt.set(t.n);
        case 'pow': return `${fmt.pow}(${rec(t.a)})`;
        case 'prod': return t.items.map(x => (x.k === 'prod' ? `(${rec(x)})` : rec(x))).join(fmt.times);
        default: {
          const base = t.cod.k === 'prod' || t.cod.k === 'fun' ? `(${rec(t.cod)})` : rec(t.cod);
          return fmt.exp(base, rec(t.dom), t.dom);
        }
      }
    };
    return rec;
  }
  /** W tekście wykładnik złożony bierzemy w nawiasy: A^(B × C), (A^B)^C. */
  const typeText = typePrinter({
    set: setText, pow: '𝒫', times: ' × ',
    exp: (base, exp, dom) => `${base}^${dom.k === 'prod' || dom.k === 'fun' ? `(${exp})` : exp}`,
  });
  const typeHTML = typePrinter({ set: setHTML, pow: '𝒫', times: ' × ', exp: (base, exp) => `${base}<sup>${exp}</sup>` });

  /** Sygnatura funkcji: „f : D → C” (dziedzina i przeciwdziedzina jak w treści zadań); element: „a ∈ A”. */
  const sigHTML = (name, t) => (isFun(t)
    ? `${nameHTML(name)} : ${typeHTML(t.dom)} → ${typeHTML(t.cod)}` : `${nameHTML(name)} ∈ ${typeHTML(t)}`);
  /** Deklaracja do zapisu (napis, który parseDecl odczyta z powrotem). */
  const declText = d => (d.fun ? `${d.n} : ${typeText(d.type.dom)} → ${typeText(d.type.cod)}` : `${d.n} ∈ ${typeText(d.type)}`);
  /** Typ funkcyjny zapisany strzałką (do wyjaśnień): (A × C)^B → „B → A × C”. */
  const arrowHTML = t => `${typeHTML(t.dom)} → ${typeHTML(t.cod)}`;

  /* ---------- typy: parser ---------- */

  const PROD_SIGNS = '×*✕⨯⋅';
  const ARROWS = ['->', '=>', '→', '⟶', '⇒'];
  const POWER_SIGNS = ['𝒫', 'P', '℘', 'p'];

  /** Tokeny typu: { k: 'set' | 'pow' | 'x' | '^' | '->' | '(' | ')', v? }. */
  function tokenizeType(src) {
    const s = fromSubscripts(src.normalize('NFC'));
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      const arrow = ARROWS.find(a => s.startsWith(a, i));
      if (arrow) { toks.push({ k: '->' }); i += arrow.length; continue; }
      if (PROD_SIGNS.includes(c) || c === 'x') { toks.push({ k: 'x' }); i++; continue; }
      if (c === '^') { toks.push({ k: '^' }); i++; continue; }
      if (c === '(' || c === ')') { toks.push({ k: c }); i++; continue; }
      const pw = POWER_SIGNS.find(p => s.startsWith(p, i) && /^\s*\(/.test(s.slice(i + p.length)));
      if (pw) { toks.push({ k: 'pow' }); i += pw.length; continue; }
      if (c === '{') {
        const m = /^\{\s*(\d{1,3}(?:\s*,\s*\d{1,3})*)\s*\}/.exec(s.slice(i));
        if (!m) throw new TypError('Zbiór skończony zapisz jako ciąg liczb w nawiasach klamrowych, np. {0, 1}');
        const nums = [...new Set(m[1].split(',').map(x => +x.trim()))].sort((a, b) => a - b);
        toks.push({ k: 'set', v: `{${nums.join(',')}}` });
        i += m[0].length;
        continue;
      }
      const ch = s.codePointAt(i), sym = String.fromCodePoint(ch);
      if (NUMBER_SETS[sym]) {
        toks.push({ k: 'set', v: NUMBER_SETS[sym] });
        i += sym.length;
        continue;
      }
      if (/[A-Z]/.test(c)) {
        const m = /^[A-Z]\d{0,2}/.exec(s.slice(i));
        toks.push({ k: 'set', v: m[0] });
        i += m[0].length;
        continue;
      }
      if (/[a-z]/i.test(c)) {
        const word = /^[A-Za-ząćęłńóśźż]+/.exec(s.slice(i))[0];
        throw new TypError(`„${word}” nie jest zbiorem — zbiory to wielkie litery (A, B, C), ℕ (N), 𝒫(…) i {0, 1}; iloczyn to × (albo x, *), funkcje to ^ albo →`);
      }
      throw new TypError(`Nieoczekiwany znak „${sym}”`);
    }
    return toks;
  }

  function parseType(src) {
    if (typeof src !== 'string' || !src.trim()) throw new TypError('Wpisz typ');
    if (src.length > LIMITS.chars) throw new TypError('Za długi napis');
    const toks = tokenizeType(src);
    let i = 0, depth = 0;
    const peek = () => toks[i];
    const want = k => {
      if (!peek() || peek().k !== k) throw new TypError(k === ')' ? 'Brakuje nawiasu zamykającego )' : 'Błąd składni');
      i++;
    };
    const deeper = () => { if (++depth > LIMITS.depth) throw new TypError('Za głęboko zagnieżdżony typ'); };
    const arrow = () => {
      deeper();
      const left = prod();
      if (peek() && peek().k === '->') { i++; const right = arrow(); depth--; return FUN(left, right); }
      depth--;
      return left;
    };
    const prod = () => {
      const items = [power()];
      while (peek() && peek().k === 'x') { i++; items.push(power()); }
      return items.length > 1 ? PROD(items) : items[0];
    };
    const power = () => {
      deeper();
      const base = atom();
      if (peek() && peek().k === '^') { i++; const exp = power(); depth--; return FUN(exp, base); }
      depth--;
      return base;
    };
    const atom = () => {
      const t = peek();
      if (!t) throw new TypError('Niedokończony typ — po operatorze brakuje zbioru');
      if (t.k === 'set') { i++; return SET(t.v); }
      if (t.k === 'pow') { i++; want('('); const a = arrow(); want(')'); return POW(a); }
      if (t.k === '(') { i++; const a = arrow(); want(')'); return a; }
      // wewnątrz nawiasu (depth > 2: arrow i power poza nim) „)” znaczy pusty nawias, np. ()
      if (t.k === ')') throw new TypError(depth > 2 ? 'Przed ) brakuje zbioru' : 'Nawias zamykający bez otwierającego');
      throw new TypError(t.k === '^' ? 'Przed ^ brakuje zbioru (podstawy potęgi)' : t.k === 'x' ? 'Przed × brakuje zbioru' : 'Przed → brakuje zbioru (dziedziny)');
    };
    const t = arrow();
    if (i < toks.length) {
      const extra = toks[i];
      if (extra.k === ')') throw new TypError('Nawias zamykający bez otwierającego');
      throw new TypError('Brakuje operatora między zbiorami — iloczyn to × (x, *), funkcje to ^ albo →');
    }
    if (typeSize(t) > LIMITS.size) throw new TypError('Za długi typ');
    return t;
  }

  /** Odpowiedź „NIE” (wyrażenie nie jest poprawne) — także w cudzysłowie i małymi literami. */
  const isNo = s => /^[\s„“”"'‚‘’«»]*nie[\s„“”"'‚‘’«».!]*$/i.test(s);

  /** „TAK” — odpowiedź z dawnych kolokwiów (2014–2016); tu wpisuje się typ. */
  const isYes = s => /^[\s„“”"'‚‘’«»]*tak[\s„“”"'‚‘’«».!]*$/i.test(s);

  /** Odpowiedź ucznia: null (puste), { no: true } albo { type }; błąd składni — TypError. */
  function parseAnswer(src) {
    if (typeof src !== 'string' || !src.trim()) return null;
    if (isNo(src)) return { no: true };
    if (isYes(src)) throw new TypError('Zamiast „TAK” wpisz typ wyrażenia — zbiór, do którego należy jego wartość');
    return { type: parseType(src) };
  }

  /** Czy typy są równe, gdy wolno zamienić miejscami dziedzinę i przeciwdziedzinę (częsta pomyłka: A^B zamiast B^A). */
  function equalUpToSwaps(a, b) {
    if (a.k !== b.k) return false;
    switch (a.k) {
      case 'set': return a.n === b.n;
      case 'pow': return equalUpToSwaps(a.a, b.a);
      case 'prod': return a.items.length === b.items.length && a.items.every((x, i) => equalUpToSwaps(x, b.items[i]));
      default: return (equalUpToSwaps(a.dom, b.dom) && equalUpToSwaps(a.cod, b.cod)) || (equalUpToSwaps(a.dom, b.cod) && equalUpToSwaps(a.cod, b.dom));
    }
  }

  const NUMBER_CHAIN = ['ℕ', 'ℤ', 'ℚ', 'ℝ'];
  const finiteNums = n => n.slice(1, -1).split(',').map(Number);
  /**
   * Czy a ⊆ b dla dowolnych zbiorów A, B, C: zbiory-zmienne tylko równe sobie, a zbiory liczb
   * jak w matematyce ({0, 1} ⊆ ℕ ⊆ ℤ ⊆ ℚ ⊆ ℝ); funkcja X → Y jest też funkcją X → Y′ dla Y ⊆ Y′.
   */
  function subset(a, b) {
    if (a.k !== b.k) return false;
    switch (a.k) {
      case 'set':
        if (a.n === b.n) return true;
        if (isSetVar(a.n) || isSetVar(b.n)) return false;
        if (isFiniteSet(b.n)) return isFiniteSet(a.n) && finiteNums(a.n).every(v => finiteNums(b.n).includes(v));
        return isFiniteSet(a.n) || NUMBER_CHAIN.indexOf(a.n) <= NUMBER_CHAIN.indexOf(b.n);
      case 'pow': return subset(a.a, b.a);
      case 'prod': return a.items.length === b.items.length && a.items.every((x, i) => subset(x, b.items[i]));
      default: return typeEq(a.dom, b.dom) && subset(a.cod, b.cod);
    }
  }

  /** Zbiory w typach (do palety symboli): zbiory-zmienne, zbiory liczb, zbiory skończone i czy jest 𝒫(…). */
  function setsUsed(types) {
    const atoms = new Set();
    let pow = false;
    const walk = t => {
      if (t.k === 'set') atoms.add(t.n);
      else if (t.k === 'pow') { pow = true; walk(t.a); }
      else if (t.k === 'prod') t.items.forEach(walk);
      else { walk(t.dom); walk(t.cod); }
    };
    types.forEach(walk);
    return { vars: sortedSetVars(types), numbers: NUMBER_CHAIN.filter(n => atoms.has(n)), finite: [...atoms].filter(isFiniteSet).sort(), pow };
  }

  /* ---------- wyrażenia: konstruktory i wypisywanie ---------- */

  const ID = n => ({ k: 'id', n });
  const NUM = v => ({ k: 'num', v });
  const APP = (f, args, p = false) => (p ? { k: 'app', f, args, p } : { k: 'app', f, args });
  const COMP = (f, g) => ({ k: 'comp', f, g });
  const PAIR = items => ({ k: 'pair', items });
  const paren = e => ({ ...e, p: true });

  const exprSize = e => (e.k === 'app' ? exprSize(e.f) + e.args.reduce((s, a) => s + exprSize(a), 0)
    : e.k === 'comp' ? exprSize(e.f) + exprSize(e.g) : e.k === 'pair' ? e.items.reduce((s, a) => s + exprSize(a), 0) : 1);

  /** Symbole (funkcje i elementy) użyte w wyrażeniu. */
  function exprIds(e, out = new Set()) {
    if (e.k === 'id') out.add(e.n);
    else if (e.k === 'app') { exprIds(e.f, out); e.args.forEach(a => exprIds(a, out)); }
    else if (e.k === 'comp') { exprIds(e.f, out); exprIds(e.g, out); }
    else if (e.k === 'pair') e.items.forEach(a => exprIds(a, out));
    return out;
  }
  /** Pierwsze (od lewej) złożenie w wyrażeniu albo null. */
  const compIn = e => (e.k === 'comp' ? e : e.k === 'app' ? compIn(e.f) || e.args.map(compIn).find(Boolean) || null
    : e.k === 'pair' ? e.items.map(compIn).find(Boolean) || null : null);
  const usesComp = e => !!compIn(e);

  /**
   * Wypisywanie wyrażeń: nawiasy jak w zadaniu (pole p), a tam, gdzie są konieczne — zawsze.
   * Funkcja, która sama jest złożeniem, stoi w nawiasach: (f ∘ g)(a).
   */
  function exprPrinter(fmt) {
    const lit = fmt.lit || String;
    const wrap = (e, need) => (need || e.p ? `(${rec(e)})` : rec(e));
    const rec = e => {
      switch (e.k) {
        case 'id': return fmt.name(e.n);
        case 'num': return lit(e.v);
        case 'setlit': return `${fmt.lbrace}${e.items.map(lit).join(', ')}${fmt.rbrace}`;
        case 'pair': return `${fmt.langle}${e.items.map(rec).join(', ')}${fmt.rangle}`;
        case 'app': return `${wrap(e.f, e.f.k === 'comp')}(${e.args.map(rec).join(', ')})`;
        default: return `${wrap(e.f, e.f.k === 'comp')}${fmt.comp}${wrap(e.g, false)}`;
      }
    };
    return rec;
  }
  const exprText = exprPrinter({ name: nameText, lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩', comp: ' ∘ ' });
  const exprHTML = exprPrinter({ name: nameHTML, lit: esc, lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩', comp: ' ∘ ' });
  /** Zapis do pola i do linku: nazwy tak, jak się je wpisuje (f_A, g1 zamiast g₁). */
  const exprSource = exprPrinter({ name: n => n, lbrace: '{', rbrace: '}', langle: '⟨', rangle: '⟩', comp: ' ∘ ' });

  /* ---------- wyrażenia: parser ---------- */

  const NAME_RE = /^[A-Za-z]+(?:_[A-Za-z0-9]+|\d+)?/;
  const COMPOSE = ['∘', '·', '⋅', '⚬', '○'];

  function tokenizeExpr(src) {
    const s = fromSubscripts(src.normalize('NFC'));
    const toks = [];
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ('(),{}'.includes(c)) { toks.push({ k: c }); i++; continue; }
      if (c === '⟨' || c === '<' || c === '〈') { toks.push({ k: '<' }); i++; continue; }
      if (c === '⟩' || c === '>' || c === '〉') { toks.push({ k: '>' }); i++; continue; }
      if (COMPOSE.includes(c)) { toks.push({ k: 'o' }); i++; continue; }
      if (/\d/.test(c)) {
        const m = /^\d+/.exec(s.slice(i))[0];
        if (m.length > LIMITS.numeral) throw new TypError('Za duża liczba');
        toks.push({ k: 'num', v: +m });
        i += m.length;
        continue;
      }
      const m = NAME_RE.exec(s.slice(i));
      if (m) {
        // „o” między wyrażeniami to złożenie (jak ∘); nazwa funkcji nie może brzmieć „o”
        toks.push(m[0] === 'o' ? { k: 'o' } : { k: 'id', v: canonName(m[0]) });
        i += m[0].length;
        continue;
      }
      throw new TypError(`Nieoczekiwany znak „${String.fromCodePoint(s.codePointAt(i))}”`);
    }
    return toks;
  }

  /** Parser wyrażeń; aplikacja wiąże najsilniej (g(h) ∘ f to (g(h)) ∘ f), złożenie jest łączne w prawo. */
  function parseExpr(src) {
    if (typeof src !== 'string' || !src.trim()) throw new TypError('Wpisz wyrażenie');
    if (src.length > LIMITS.chars) throw new TypError('Za długi napis');
    const toks = tokenizeExpr(src);
    let i = 0, depth = 0;
    const peek = () => toks[i];
    const want = (k, msg) => { if (!peek() || peek().k !== k) throw new TypError(msg); i++; };
    const comp = () => {
      if (++depth > LIMITS.depth) throw new TypError('Za głęboko zagnieżdżone wyrażenie');
      const f = app();
      let e = f;
      if (peek() && peek().k === 'o') { i++; e = COMP(f, comp()); }
      depth--;
      return e;
    };
    const app = () => {
      let e = atom();
      while (peek() && peek().k === '(') {
        i++;
        const args = [comp()];
        while (peek() && peek().k === ',') { i++; args.push(comp()); }
        want(')', 'Brakuje nawiasu zamykającego ) po argumentach');
        e = APP(e, args);
      }
      return e;
    };
    const atom = () => {
      const t = peek();
      if (!t) throw new TypError('Niedokończone wyrażenie');
      if (t.k === 'id') { i++; return ID(t.v); }
      if (t.k === 'num') { i++; return NUM(t.v); }
      if (t.k === '{') {
        i++;
        const items = [];
        do {
          const n = peek();
          if (!n || n.k !== 'num') throw new TypError('Zbiór zapisz jako liczby w nawiasach klamrowych, np. {1, 2, 3}');
          i++;
          if (!items.includes(n.v)) items.push(n.v);
        } while (peek() && peek().k === ',' && ++i);
        want('}', 'Brakuje nawiasu klamrowego }');
        if (items.length > LIMITS.setlit) throw new TypError('Za duży zbiór');
        return { k: 'setlit', items: items.sort((a, b) => a - b) };
      }
      if (t.k === '<') {
        i++;
        const items = [comp()];
        while (peek() && peek().k === ',') { i++; items.push(comp()); }
        want('>', 'Brakuje nawiasu zamykającego ⟩ pary');
        if (items.length < 2) throw new TypError('Para ma co najmniej dwa elementy: ⟨a, b⟩');
        return PAIR(items);
      }
      if (t.k === '(') {
        i++;
        const e = comp();
        want(')', 'Brakuje nawiasu zamykającego )');
        return paren(e);
      }
      if (t.k === 'o') throw new TypError('Przed ∘ brakuje funkcji');
      // wewnątrz nawiasu „)” znaczy brak argumentu: f(), f(a, )
      if (t.k === ')') throw new TypError(depth > 1 ? 'Przed ) brakuje wyrażenia' : 'Nawias zamykający bez otwierającego');
      throw new TypError('Błąd składni');
    };
    const e = comp();
    if (i < toks.length) throw new TypError(toks[i].k === ')' ? 'Nawias zamykający bez otwierającego' : 'Po wyrażeniu zostały jeszcze symbole — brakuje przecinka, nawiasu albo ∘?');
    if (exprSize(e) > LIMITS.size) throw new TypError('Za długie wyrażenie');
    return e;
  }

  /* ---------- deklaracje i zadania ---------- */

  /**
   * Deklaracja: „f : X → Y” (funkcja), „a ∈ A” albo „a : A” (element).
   * Zwraca { n, type, fun } — fun: czy w treści pisać ją jako funkcję (f : X → Y).
   */
  function parseDecl(src) {
    if (typeof src !== 'string') throw new TypError('Niepoprawna deklaracja');
    if (src.length > LIMITS.chars) throw new TypError('Za długa deklaracja');
    const m = /^\s*([A-Za-z]+(?:_[A-Za-z0-9]+|\d+|[₀-₉]+)?)\s*(:|∈|\bin\b)(.*)$/s.exec(src);
    if (!m || !m[3].trim()) throw new TypError(`Deklaracja „${src.trim()}” — zapisz ją jako f : A → B albo a ∈ A`);
    const n = canonName(m[1]);
    if (n === 'o') throw new TypError('Litera o oznacza złożenie funkcji — wybierz inną nazwę');
    let type;
    try { type = parseType(m[3]); } catch (e) { throw new TypError(`${nameText(n)}: ${e.message}`); }
    const d = { n, type, fun: isFun(type) };
    // zapis (declText, ze spacjami) też musi zmieścić się w limicie — inaczej zadanie nie dałoby się odczytać z zapisu
    if (declText(d).length > LIMITS.chars) throw new TypError(`${nameText(n)}: za długi typ`);
    return d;
  }

  /** Dzieli wpis deklaracji na pojedyncze (wiersze, średniki, przecinki przed kolejną nazwą). */
  const splitDecls = src => src.split(/\n|;|,(?=\s*[A-Za-z]+(?:_[A-Za-z0-9]+|\d+|[₀-₉]+)?\s*(?::|∈|\bin\b))/).map(s => s.trim()).filter(Boolean);

  /**
   * Zadanie z opisu (przykład, losowanie, wpis użytkownika albo zapis):
   *   { decls: [napisy], defs?: [napisy], items: [napis | { e, given? } | { build: true, goal, use, sample }], title?, note? }
   * Zwraca { decls: [{ n, type, fun }], env: Map, defs, items: [{ kind: 'type' | 'build', e?, given, goal?, use?, sample? }], … }.
   * Opis bywa z linku albo zapisu, więc czytamy tylko napisy — nigdy gotowych obiektów.
   * Błędy (nieznany symbol, powtórzona nazwa, limity, zły zapis) — TypError.
   */
  function makeTask(spec) {
    if (!spec || !Array.isArray(spec.decls) || !Array.isArray(spec.items)) throw new TypError('Niepoprawne zadanie');
    if (spec.defs != null && !Array.isArray(spec.defs)) throw new TypError('Niepoprawne zadanie');
    if (spec.decls.length > LIMITS.decls) throw new TypError('Za dużo deklaracji');
    if (!spec.items.length) throw new TypError('Zadanie nie ma wyrażeń');
    if (spec.items.length > LIMITS.items) throw new TypError(`Za dużo wyrażeń (najwyżej ${LIMITS.items})`);
    const decls = spec.decls.map(parseDecl);
    const env = new Map();
    for (const d of decls) {
      if (env.has(d.n)) throw new TypError(`Symbol ${nameText(d.n)} jest zadeklarowany dwa razy`);
      env.set(d.n, d);
    }
    const known = (e, what) => {
      const unknown = [...exprIds(e)].find(n => !env.has(n));
      if (unknown) throw new TypError(`${what} ${exprText(e)}: nieznany symbol ${nameText(unknown)} — zadeklaruj go`);
    };
    const text = s => (typeof s === 'string' ? s.slice(0, LIMITS.chars) : '');
    /** taskSpec wypisuje zadanie po swojemu (ze spacjami): zapis też musi zmieścić się w limicie. */
    const printable = (s, what) => { if (s.length > LIMITS.chars) throw new TypError(`${what}: za długi zapis`); };
    const defs = (spec.defs || []).slice(0, LIMITS.defs).map(text);
    const items = spec.items.map((it, idx) => {
      const o = typeof it === 'string' ? { e: it } : it;
      if (!o || typeof o !== 'object') throw new TypError(`Wyrażenie ${idx + 1}: niepoprawny zapis`);
      if (o.build) {
        const goal = parseType(o.goal);
        if (!Array.isArray(o.use) || !o.use.length) throw new TypError('Budowanie wyrażenia: brak listy symboli');
        const use = o.use.map(n => canonName(String(n)));
        use.forEach(n => { if (!env.has(n)) throw new TypError(`Nieznany symbol ${nameText(n)}`); });
        if (typeof o.sample !== 'string') throw new TypError('Budowanie wyrażenia: brak przykładowego rozwiązania');
        const sample = parseExpr(o.sample);
        known(sample, 'Przykład');
        printable(typeText(goal), 'Typ');
        printable(exprSource(sample), 'Przykład');
        return { kind: 'build', goal, use, sample };
      }
      let e;
      try { e = parseExpr(o.e); } catch (err) { throw new TypError(`Wyrażenie ${idx + 1}: ${err.message}`); }
      known(e, 'Wyrażenie');
      printable(exprSource(e), `Wyrażenie ${idx + 1}`);
      return { kind: 'type', e, given: !!o.given };
    });
    const task = { title: text(spec.title), note: text(spec.note), decls, env, defs, items };
    // „NIE” przy budowaniu jest zawsze złą odpowiedzią — więc przykład musi być dobrym rozwiązaniem
    for (const it of items) {
      if (it.kind === 'build' && checkBuild(task, it, exprSource(it.sample)).state !== 'ok') throw new TypError(`Przykład ${exprText(it.sample)} nie jest rozwiązaniem`);
    }
    return task;
  }

  /** Opis zadania do zapisu (napisy, które makeTask odczyta z powrotem). */
  function taskSpec(task) {
    return {
      title: task.title, note: task.note,
      decls: task.decls.map(declText),
      defs: task.defs.length ? task.defs : undefined,
      items: task.items.map(it => (it.kind === 'build'
        ? { build: true, goal: typeText(it.goal), use: it.use, sample: exprSource(it.sample) }
        : it.given ? { e: exprSource(it.e), given: true } : exprSource(it.e))),
    };
  }

  /* ---------- typowanie z wyprowadzeniem ---------- */

  /**
   * Wyprowadzenie typu: { e, t, rule, prem, err }.
   *   t — typ wyrażenia albo null (wyrażenie niepoprawne),
   *   rule — 'decl' | 'num' | 'set' | 'pair' | 'app' | 'comp',
   *   err — powód tam, gdzie wyrażenie przestaje być poprawne:
   *         { kind: 'unknown' } | { kind: 'notfun', of } | { kind: 'arg', want, got } | { kind: 'comp', want, got }.
   * Węzeł nad błędem ma t = null i err = null (błąd jest niżej).
   */
  function infer(env, e) {
    const node = (t, rule, prem = [], err = null) => ({ e, t, rule, prem, err });
    switch (e.k) {
      case 'id': {
        const d = env.get(e.n);
        return d ? node(d.type, 'decl') : node(null, 'decl', [], { kind: 'unknown' });
      }
      case 'num': return node(NAT, 'num');
      case 'setlit': return node(POW(NAT), 'set');
      case 'pair': {
        const prem = e.items.map(x => infer(env, x));
        return prem.every(p => p.t) ? node(PROD(prem.map(p => p.t)), 'pair', prem) : node(null, 'pair', prem);
      }
      case 'app': {
        const fn = infer(env, e.f), args = e.args.map(x => infer(env, x)), prem = [fn, ...args];
        if (!fn.t || args.some(a => !a.t)) return node(null, 'app', prem);
        if (!isFun(fn.t)) return node(null, 'app', prem, { kind: 'notfun', of: fn.t });
        const got = args.length === 1 ? args[0].t : PROD(args.map(a => a.t));
        const dom = fn.t.dom;
        const ok = args.length === 1 ? fits(args[0], dom)
          : dom.k === 'prod' && dom.items.length === args.length && args.every((a, i) => fits(a, dom.items[i]));
        if (!ok) return node(null, 'app', prem, { kind: 'arg', want: dom, got });
        return node(fn.t.cod, 'app', prem);
      }
      default: {
        const f = infer(env, e.f), g = infer(env, e.g), prem = [f, g];
        if (!f.t || !g.t) return node(null, 'comp', prem);
        if (!isFun(f.t)) return node(null, 'comp', prem, { kind: 'notfun', of: f.t, side: 'f' });
        if (!isFun(g.t)) return node(null, 'comp', prem, { kind: 'notfun', of: g.t, side: 'g' });
        if (!subset(g.t.cod, f.t.dom)) return node(null, 'comp', prem, { kind: 'comp', want: f.t.dom, got: g.t.cod });
        return node(FUN(g.t.dom, f.t.cod), 'comp', prem);
      }
    }
  }

  const numIn = (v, t) => t.k === 'set' && (isFiniteSet(t.n) ? finiteNums(t.n).includes(v) : isNumberSet(t.n));
  /** Czy wartość wyrażenia (węzeł wyprowadzenia) należy do zbioru t; liczby i zbiory liczb — po wartości: 1 ∈ {0, 1}. */
  function fits(n, t) {
    if (n.e.k === 'num') return numIn(n.e.v, t);
    if (n.e.k === 'setlit') return t.k === 'pow' && n.e.items.every(v => numIn(v, t.a));
    if (n.e.k === 'pair') return t.k === 'prod' && t.items.length === n.prem.length && n.prem.every((p, i) => fits(p, t.items[i]));
    return subset(n.t, t);
  }

  /** Pierwszy (od lewej, najgłębszy) węzeł, w którym wyrażenie przestaje być poprawne. */
  function firstError(n) {
    for (const p of n.prem) { const x = firstError(p); if (x) return x; }
    return n.err ? n : null;
  }

  /* ---------- wyjaśnienia ---------- */

  /** Lista po polsku: „A”, „A i B”, „A, B i C”. */
  const listText = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} i ${xs[xs.length - 1]}`);
  /** „nie dla każdego zbioru A”, „nie dla wszystkich zbiorów A, B i C”. */
  const notForAll = sets => `nie dla ${sets.length === 1 ? 'każdego zbioru' : 'wszystkich zbiorów'} ${listText(sets.map(nameText))}`;
  /** Liczba, zbiór liczb albo para z nich — należenie do zbioru sprawdzamy po wartości (2 ∈ ℕ, ale 2 ∉ {0, 1}). */
  const literal = e => e.k === 'num' || e.k === 'setlit' || (e.k === 'pair' && e.items.every(literal));
  const NUMERALS = ['', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć'];
  /** „dwa argumenty”, „pięć argumentów”, „22 argumenty” (do dziewięciu słownie). */
  const argsPL = k => `${NUMERALS[k] || k} ${k === 1 ? 'argument'
    : k % 10 >= 2 && k % 10 <= 4 && (k % 100 < 12 || k % 100 > 14) ? 'argumenty' : 'argumentów'}`;

  /**
   * Zdania wyjaśnienia jako segmenty: napis albo { e } (wyrażenie), { t } (typ), { arrow } (typ funkcyjny
   * zapisany strzałką), { sig: [nazwa, typ] }. Kolejność: od liści do korzenia, tylko kroki z regułą
   * (deklaracje są w treści zadania). Dla wyrażenia niepoprawnego ostatnie zdanie mówi, co się nie zgadza.
   */
  function explain(root, env) {
    const out = [];
    const declOf = e => (e.k === 'id' ? env.get(e.n) : null);
    /** „f : X → Y” dla zadeklarowanej funkcji, „e ∈ T” dla pozostałych. */
    const member = n => {
      const d = declOf(n.e);
      if (d && d.fun) return [{ sig: [d.n, d.type] }];
      return [{ e: n.e }, ' ∈ ', { t: n.t }];
    };
    const funAlso = (e, t) => (isFun(t) && e.k !== 'id' ? [', czyli ', { e }, ' : ', { arrow: t }] : []);
    const rec = n => {
      n.prem.forEach(rec);
      if (n.rule === 'decl' && n.err) { out.push(['Symbol ', { e: n.e }, ' nie występuje w zadaniu.']); return; }
      if (n.rule === 'num' || n.rule === 'set') {
        out.push(n.rule === 'num' ? [{ e: n.e }, ' jest liczbą naturalną, więc ', { e: n.e }, ' ∈ ℕ.']
          : [{ e: n.e }, ' jest zbiorem liczb naturalnych, więc ', { e: n.e }, ' ∈ ', { t: n.t }, '.']);
        return;
      }
      if (n.rule === 'decl') return;
      if (!n.t && !n.err) return;            // błąd jest niżej
      if (n.rule === 'pair') {
        const parts = n.prem.flatMap((p, i) => [i ? (i === n.prem.length - 1 ? ' i ' : ', ') : '', ...member(p)]);
        out.push([...parts, ', więc ', { e: n.e }, ' ∈ ', { t: n.t }, '.']);
        return;
      }
      if (n.rule === 'app') {
        const [fn, ...args] = n.prem;
        const arg = args.length === 1 ? args[0].e : PAIR(args.map(a => a.e));
        if (n.err && n.err.kind === 'notfun') {
          out.push([...member(fn), ' — to nie jest funkcja, więc nie można go zastosować do argumentu. Wyrażenie ', { e: n.e }, ' nie jest poprawne.']);
          return;
        }
        const fnPart = declOf(fn.e) ? member(fn) : [{ e: fn.e }, ' ∈ ', { t: fn.t }, ...funAlso(fn.e, fn.t)];
        if (n.err) {
          const many = args.length > 1, prodDom = fn.t.dom.k === 'prod';
          const what = many && !prodDom ? [`, a podano ${argsPL(args.length)}: `]
            : !many && prodDom ? [', a jedynym argumentem jest '] : [', natomiast '];
          // jak na kolokwium: „nie dla wszystkich zbiorów A, B i C jest b ∈ C”; bez zbiorów-zmiennych (np. ℕ) — inny zbiór,
          // a gdy zbiory liczb się przecinają (ℕ i {0, 1}), wartość tylko może być spoza dziedziny
          const sets = sortedSetVars([fn.t.dom, n.err.got]);
          const why = sets.length ? [`; ${notForAll(sets)} jest to element dziedziny`]
            : literal(arg) ? [', ale ', { e: arg }, ' ∉ ', { t: fn.t.dom }]
              : n.err.got.k === 'set' && fn.t.dom.k === 'set' ? ['; nie każdy element zbioru ', { t: n.err.got }, ' należy do dziedziny']
                : [', czyli nie należy do dziedziny'];
          out.push([...fnPart, ' — dziedziną jest ', { t: fn.t.dom }, ...what, { e: arg }, ' ∈ ', { t: n.err.got },
            ...why, ', więc ', { e: n.e }, ' nie jest poprawne.']);
          return;
        }
        const got = args.length === 1 ? args[0].t : PROD(args.map(a => a.t));
        const incl = !typeEq(got, fn.t.dom) && subset(got, fn.t.dom) ? [' (bo ', { t: got }, ' ⊆ ', { t: fn.t.dom }, ')'] : [];
        out.push([...fnPart, ' oraz ', { e: arg }, ' ∈ ', { t: fn.t.dom }, ...incl, ', więc ', { e: n.e }, ' ∈ ', { t: n.t }, ...funAlso(n.e, n.t), '.']);
        return;
      }
      // złożenie f ∘ g: najpierw g, potem f
      const [f, g] = n.prem;
      const asFun = p => (declOf(p.e) ? [{ sig: [p.e.n, p.t] }] : [{ e: p.e }, ' : ', { arrow: p.t }]);
      if (n.err && n.err.kind === 'notfun') {
        const p = n.err.side === 'f' ? f : g;
        out.push([...member(p), ' — to nie jest funkcja, więc nie można go składać. Wyrażenie ', { e: n.e }, ' nie jest poprawne.']);
        return;
      }
      if (n.err) {
        // wartości g należą do dziedziny f, gdy przeciwdziedzina g zawiera się w dziedzinie f
        const sets = sortedSetVars([g.t.cod, f.t.dom]);
        const differ = sets.length ? [`, a ${notForAll(sets)} jest `, { t: g.t.cod }, ' ⊆ ', { t: f.t.dom }]
          : [', a ', { t: g.t.cod }, ' ⊄ ', { t: f.t.dom }];
        out.push(['Złożenie ', { e: n.e }, ' wymaga, by wartości ', { e: g.e }, ' należały do dziedziny ', { e: f.e }, ': ', ...asFun(g), ' i ', ...asFun(f),
          ...differ, '. Wyrażenie ', { e: n.e }, ' nie jest poprawne.']);
        return;
      }
      out.push([...asFun(g), ' i ', ...asFun(f), ', więc ', { e: n.e }, ' : ', { arrow: n.t }, ', czyli ', { e: n.e }, ' ∈ ', { t: n.t }, '.']);
    };
    rec(root);
    return out;
  }

  /* ---------- sprawdzanie odpowiedzi ---------- */

  /** Rozwiązanie pozycji zadania: { node, type } (type null — „NIE”). */
  function solve(task, item) {
    const node = infer(task.env, item.e);
    return { node, type: node.t };
  }

  /**
   * Ocena odpowiedzi na pozycję typu 'type':
   *   { state: 'empty' } | { state: 'invalid', msg } | { state: 'ok' } | { state: 'wrong', hint? }
   * hint: 'swap' — typ różni się tylko kierunkiem funkcji (np. A^B zamiast B^A).
   */
  function checkType(task, item, raw) {
    let ans;
    try { ans = parseAnswer(raw); } catch (e) { return { state: 'invalid', msg: e.message }; }
    if (!ans) return { state: 'empty' };
    const { type } = solve(task, item);
    if (ans.no) return { state: type ? 'wrong' : 'ok' };
    if (!type) return { state: 'wrong' };
    if (typeEq(ans.type, type)) return { state: 'ok' };
    return { state: 'wrong', hint: equalUpToSwaps(ans.type, type) ? 'swap' : null };
  }

  /**
   * Ocena wyrażenia budowanego przez ucznia (kolokwium 2, 2018): musi być poprawne, mieć typ `goal`
   * i używać każdego z symboli `use`. Wolno używać tylko zadeklarowanych funkcji, nawiasów, przecinków i ∘.
   *   { state: 'empty' | 'invalid' | 'ok' | 'wrong', msg?, node?, missing? }
   */
  function checkBuild(task, item, raw) {
    if (typeof raw !== 'string' || !raw.trim()) return { state: 'empty' };
    if (isNo(raw)) return { state: 'wrong', msg: 'Takie wyrażenie istnieje' };
    let e;
    try { e = parseExpr(raw); } catch (err) { return { state: 'invalid', msg: err.message }; }
    const bad = (function find(x) {
      if (x.k === 'num' || x.k === 'setlit') return 'liczb ani zbiorów';
      if (x.k === 'pair') return 'par ⟨…⟩';
      if (x.k === 'app') return find(x.f) || x.args.map(find).find(Boolean) || null;
      if (x.k === 'comp') return find(x.f) || find(x.g);
      return null;
    })(e);
    if (bad) return { state: 'invalid', msg: `W tym zadaniu nie używa się ${bad} — tylko symboli ${item.use.map(nameText).join(', ')}, nawiasów, przecinków i ∘` };
    const unknown = [...exprIds(e)].find(n => !task.env.has(n));
    if (unknown) return { state: 'invalid', msg: `Nieznany symbol ${nameText(unknown)}` };
    const node = infer(task.env, e);
    const missing = item.use.filter(n => !exprIds(e).has(n));
    if (!node.t) return { state: 'wrong', node, e, msg: 'To wyrażenie nie jest poprawne' };
    if (!subset(node.t, item.goal)) return { state: 'wrong', node, e, msg: 'wrongtype' };
    if (missing.length) return { state: 'wrong', node, e, missing, msg: 'missing' };
    return { state: 'ok', node, e };
  }

  /* ---------- losowe zadania ---------- */

  const { rng, pick, shuffle } = ND.Rand;   // to samo ziarno — to samo zadanie (random.js)

  const BASES = ['A', 'B', 'C'];
  const ELEMENTS = { A: 'a', B: 'b', C: 'c' };

  /** Poziomy trudności losowanych zadań. */
  const LEVELS = Object.freeze({
    latwe: Object.freeze({ label: 'łatwe', first: [2, 3], higher: 0, items: 4, maxSize: 3, comp: false }),
    srednie: Object.freeze({ label: 'średnie', first: [2, 2], higher: 1, items: 6, maxSize: 4, comp: false }),
    trudne: Object.freeze({ label: 'trudne', first: [2, 2], higher: 1, items: 6, maxSize: 4, comp: true }),
  });

  const kindOf = t => (isFun(t) ? 'fun' : t.k === 'prod' ? 'prod' : 'set');
  const simple = t => t.k === 'set' || (t.k === 'prod' && t.items.every(x => x.k === 'set'));

  /** Typ funkcji pierwszego rzędu jak na kolokwium: X → Y, X × Y → Z albo „rozwinięta” X → Z^Y. */
  function randFirstOrder(r) {
    const [x, y, z] = shuffle(r, BASES);
    const roll = r();
    if (roll < 0.3) return FUN(SET(x), SET(y));
    if (roll < 0.5) return FUN(PROD([SET(x), SET(y)]), SET(z));
    if (roll < 0.65) return FUN(SET(x), PROD(shuffle(r, [SET(y), SET(z)])));
    if (roll < 0.85) return FUN(SET(x), FUN(SET(y), r() < 0.6 ? SET(z) : PROD([SET(x), SET(z)])));
    return FUN(PROD([SET(x), SET(y)]), FUN(SET(y), SET(z)));
  }

  /**
   * Przekształcenie typu funkcji (jak curry, flip, para funkcji, zamiana argumentów) — przeciwdziedzina
   * funkcji wyższego rzędu, której dziedziną jest `t`. Zwraca typ albo null, gdy przekształcenie nie pasuje.
   */
  const TRANSFORMS = [
    // Z^(X × Y) → (Z^Y)^X (curry)
    t => (t.dom.k === 'prod' && t.dom.items.length === 2 ? FUN(t.dom.items[0], FUN(t.dom.items[1], t.cod)) : null),
    // (Z^Y)^X → Z^(X × Y) (uncurry)
    t => (isFun(t.cod) ? FUN(PROD([t.dom, t.cod.dom]), t.cod.cod) : null),
    // (Z^Y)^X → (Z^X)^Y (zamiana argumentów)
    t => (isFun(t.cod) ? FUN(t.cod.dom, FUN(t.dom, t.cod.cod)) : null),
    // Y^X → (X × Y)^X (wykres)
    t => (t.dom.k === 'set' && t.cod.k === 'set' ? FUN(t.dom, PROD([t.dom, t.cod])) : null),
    // Y^X → X^Y (odwrócenie)
    t => (simple(t.dom) && simple(t.cod) ? FUN(t.cod, t.dom) : null),
    // Y^X → Y^W (złożenie z ustaloną funkcją)
    t => { const w = BASES.find(b => !setVars(t).includes(b)) || 'C'; return simple(t.cod) ? FUN(SET(w), t.cod) : null; },
    // (Y × Z)^X → Y^X × Z^X jako jedna funkcja: (Y × Z)^X → (Z × Y)^X
    t => (t.cod.k === 'prod' && t.cod.items.length === 2 ? FUN(t.dom, PROD([t.cod.items[1], t.cod.items[0]])) : null),
  ];

  /**
   * Deklaracje losowego zadania: funkcje pierwszego rzędu i (na wyższych poziomach) funkcja wyższego
   * rzędu, której dziedziną jest typ jednej z nich (albo para funkcji o wspólnej dziedzinie, jak
   * A^C × B^C), a przeciwdziedziną — jego przekształcenie. Wtedy f(g) ma typ, a podobne wyrażenia nie.
   */
  function randomDecls(r, L) {
    const n = L.first[0] + Math.floor(r() * (L.first[1] - L.first[0] + 1));
    const first = [];
    /** Za podobne funkcje (ta sama przeciwdziedzina i te same zbiory w dziedzinie) tylko by myliły. */
    const sameVars = (x, y) => setVars(x).sort().join() === setVars(y).sort().join();
    const similar = (u, t) => (typeEq(u.cod, t.cod) && sameVars(u.dom, t.dom))
      || (typeEq(u.dom, t.dom) && u.cod.k === t.cod.k && u.cod.k !== 'set' && sameVars(u.cod, t.cod));
    for (let k = 0; k < 40 && first.length < n; k++) {
      const t = randFirstOrder(r);
      if (!first.some(u => similar(u, t))) first.push(t);
    }
    const higher = [];
    for (let k = 0; k < L.higher; k++) {
      const base = pick(r, first);
      let dom = base, cod = null;
      const sameDom = first.filter(u => u !== base && typeEq(u.dom, base.dom) && u.cod.k === 'set' && base.cod.k === 'set');
      if (sameDom.length && r() < 0.5) {
        // para funkcji o wspólnej dziedzinie: Y^X × Z^X → (Y × Z)^X
        const other = pick(r, sameDom);
        dom = PROD([base, other]);
        cod = FUN(base.dom, PROD([base.cod, other.cod]));
      } else {
        const options = TRANSFORMS.map(fn => fn(base)).filter(Boolean).filter(t => !typeEq(t, base));
        cod = options.length ? pick(r, options) : FUN(base.cod, base.dom);
      }
      higher.push(FUN(dom, cod));
    }
    // dodatkowa funkcja „łącząca” na poziomie trudnym: z przeciwdziedziny jednej funkcji w dziedzinę innej
    if (L.comp) {
      const from = pick(r, first), to = pick(r, first.filter(u => u !== from).concat([from]));
      const link = FUN(from.cod, to.dom);
      if (simple(from.cod) && simple(to.dom) && !typeEq(from.cod, to.dom) && !first.some(u => similar(u, link))) first.push(link);
    }
    const all = shuffle(r, [...higher.map(t => ({ t, hi: true })), ...first.map(t => ({ t, hi: false }))]);
    // funkcje wyższego rzędu — wielką literą (F, G), jak na egzaminach; pozostałe f, g, h, k
    const lower = ['f', 'g', 'h', 'k'], upper = ['F', 'G'];
    let li = 0, ui = 0;
    const useUpper = r() < 0.4;
    const funs = all.map(({ t, hi }) => ({ n: hi && useUpper ? upper[ui++] : lower[li++], type: t, fun: true }));
    const elems = BASES.map(b => ({ n: ELEMENTS[b], type: SET(b), fun: false }));
    return [...funs, ...elems];
  }

  /**
   * Czy błędne zastosowanie jest „pułapką z kolokwium”, a nie bzdurą: każdy argument jest tego samego
   * rodzaju (funkcja / para / element), co odpowiednia część dziedziny — albo liczba argumentów się nie zgadza,
   * a argumentami są zwykłe elementy (jak (f(g))(a, c), gdy f(g) : B → A × C).
   */
  function plausible(want, args) {
    if (args.length > 1) {
      if (want.k === 'prod' && want.items.length === args.length) return args.every((a, i) => kindOf(a) === kindOf(want.items[i]));
      return want.k === 'set' && args.every(a => a.k === 'set');
    }
    const [got] = args;
    if (want.k === 'prod' && got.k === 'prod') return want.items.length === got.items.length && want.items.every((w, i) => kindOf(w) === kindOf(got.items[i]));
    return kindOf(want) === kindOf(got);
  }

  /**
   * Wyrażenia do rozmiaru maxSize (liczba symboli): zastosowania do jednego i dwóch argumentów oraz
   * (gdy comp) złożenia dwóch funkcji bez złożeń w środku. Każde z typem albo informacją o błędzie.
   */
  function enumerate(env, decls, maxSize, comp) {
    const bySize = [[], decls.map(d => ({ e: ID(d.n), node: infer(env, ID(d.n)) }))];
    const seen = new Set(bySize[1].map(x => exprText(x.e)));
    const funsOf = s => (bySize[s] || []).filter(x => x.node.t && isFun(x.node.t));
    const okOf = s => (bySize[s] || []).filter(x => x.node.t);
    /** Argument może być niepoprawny tylko „u góry” i tylko jako mała, wiarygodna pomyłka. */
    const argOk = X => X.node.t || (X.node.err && X.node.err.kind === 'arg' && exprSize(X.e) <= 3 && X.plausible);
    const CAP = 4000;
    for (let s = 2; s <= maxSize; s++) {
      const out = [];
      const add = (e, plaus) => {
        const key = exprText(e);
        if (seen.has(key) || out.length >= CAP) return;
        seen.add(key);
        const node = infer(env, e);
        out.push({ e, node, plausible: plaus });
      };
      for (let i = 1; i < s; i++) {
        for (const F of funsOf(i)) {
          const fe = F.e.k === 'id' ? F.e : paren(F.e);
          const dom = F.node.t.dom;
          for (const X of bySize[s - i] || []) {
            if (!argOk(X)) continue;
            add(APP(fe, [X.e]), X.node.t ? plausible(dom, [X.node.t]) : false);
          }
          for (let j = 1; i + j < s; j++) {
            for (const X of okOf(j)) for (const Y of okOf(s - i - j)) add(APP(fe, [X.e, Y.e]), plausible(dom, [X.node.t, Y.node.t]));
          }
          if (comp && !usesComp(F.e)) {
            for (const G of funsOf(s - i)) {
              if (usesComp(G.e)) continue;
              const like = kindOf(G.node.t.cod) === kindOf(dom) || closeness(dom, G.node.t.cod) >= 3;
              add(COMP(F.e, G.e), like);
            }
          }
        }
      }
      bySize[s] = out;
    }
    return bySize.flat();
  }

  /** Jak bardzo dwa typy są do siebie podobne (pułapka w zadaniu: argument „prawie” z dziedziny). */
  function closeness(a, b) {
    let s = 0;
    if (a.k === b.k) s += 2;
    const va = setVars(a).sort().join(), vb = setVars(b).sort().join();
    if (va === vb) s += 1;
    if (Math.abs(typeSize(a) - typeSize(b)) <= 1) s += 1;
    return s;
  }

  /** Ocena kandydata na pozycję zadania (wyższa — ciekawsza) albo -1 (nie bierzemy). */
  function score(x, L) {
    const size = exprSize(x.e);
    if (size < 2 || (size === 2 && L !== LEVELS.latwe && x.e.k === 'app' && x.e.args[0].k === 'id')) return -1;
    if (x.node.t) {
      let s = 2 + Math.min(size, 4);
      if (usesComp(x.e)) s += L.comp ? 3 : -10;
      if (x.e.k === 'app' && x.e.args.length > 1) s += 1;
      if (x.e.k === 'app' && x.e.f.k !== 'id') s += 2;           // (f(g))(b)
      if (exprIds(x.e).size < 2) s -= 2;
      return s;
    }
    if (!x.plausible) return -1;
    const err = firstError(x.node);
    if (!err || err.err.kind === 'notfun' || err.err.kind === 'unknown') return -1;
    const top = err === x.node ? 2 : x.node.prem.includes(err) ? 0 : -1;
    if (top < 0) return -1;
    let s = 1 + top + closeness(err.err.want, err.err.got) + Math.min(size, 4);
    if (usesComp(x.e)) s += L.comp ? 2 : -10;
    if (err.e.k === 'app' && err.e.args.length !== (err.err.want.k === 'prod' ? err.err.want.items.length : 1)) s += 1;
    if (err.e.k === 'app' && err.e.args.length > 1 && err.e.args.every(x => exprText(x) === exprText(err.e.args[0]))) s -= 3;
    return s;
  }

  /**
   * Przykłady do treści, jak na kolokwium: „Np. typem wyrażenia g(c) jest A × B”, „f(a) nie jest poprawne”;
   * gdy żadna funkcja nie bierze jednego elementu — zastosowanie do dwóch, jak h(a, b) na kolokwium 2016.
   */
  function statementExamples(all) {
    const onElems = k => all.filter(x => x.e.k === 'app' && x.e.f.k === 'id' && x.e.args.length === k
      && x.node.prem.slice(1).every(p => p.e.k === 'id' && !isFun(p.t)));
    const one = onElems(1), two = onElems(2);
    const ok = one.find(x => x.node.t) || two.find(x => x.node.t);
    const bad = one.find(x => !x.node.t && x.node.err && x.node.err.kind === 'arg');
    return { ok: ok ? ok.e : null, bad: bad ? bad.e : null };
  }

  /** Losowe zadanie na poziomie `level` ('latwe' | 'srednie' | 'trudne'); to samo ziarno — to samo zadanie. */
  function generate(seed, level = 'srednie') {
    const L = LEVELS[level] || LEVELS.srednie;
    const r = rng(seed);
    let best = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      const decls = randomDecls(r, L);
      const env = new Map(decls.map(d => [d.n, d]));
      const all = enumerate(env, decls, L.maxSize, L.comp);
      const ex = statementExamples(all);
      const exKeys = new Set([ex.ok, ex.bad].filter(Boolean).map(exprText));
      const scored = all.map(x => ({ ...x, s: score(x, L) })).filter(x => x.s >= 0 && !exKeys.has(exprText(x.e)));
      const good = scored.filter(x => x.node.t), bad = scored.filter(x => !x.node.t);
      const nBad = Math.max(1, Math.min(L.items - 1, Math.round(L.items * (0.35 + r() * 0.3))));
      if (good.length < L.items - nBad || bad.length < nBad) continue;
      const funNames = decls.filter(d => d.fun).map(d => d.n);
      const choose = (list, k, chosen) => {
        const pool = list.slice();
        const picked = [];
        while (picked.length < k && pool.length) {
          const all2 = [...chosen, ...picked];
          const unused = funNames.filter(n => !all2.some(c => exprIds(c.e).has(n)));
          const shape = x => `${x.e.k}${x.e.k === 'app' ? `${x.e.args.length}${x.e.f.k}` : ''}`;
          // „głowa” wyrażenia: złożenie w nim (h ∘ k, (h ∘ k)(a, b) i g((h ∘ k)(c)) to jedna rodzina)
          // albo funkcja, którą stosujemy — dwa razy to samo nudzi
          const head = x => { const c = compIn(x.e); return c ? `∘${exprText({ ...c, p: false })}` : exprText(x.e.f); };
          const weight = x => (x.s + 1) ** 2 * (unused.some(n => exprIds(x.e).has(n)) ? 2.5 : 1)
            * (all2.some(c => shape(c) === shape(x)) ? 0.5 : 1) * (all2.some(c => head(c) === head(x)) ? 0.08 : 1);
          const total = pool.reduce((sum, x) => sum + weight(x), 0);
          let roll = r() * total, idx = 0;
          while (idx < pool.length - 1 && roll >= weight(pool[idx])) { roll -= weight(pool[idx]); idx++; }
          picked.push(pool.splice(idx, 1)[0]);
        }
        return picked;
      };
      const goodItems = choose(good, L.items - nBad, []);
      const items = shuffle(r, [...goodItems, ...choose(bad, nBad, goodItems)]);
      if (items.length < L.items) continue;
      const usedFuns = new Set(items.flatMap(x => [...exprIds(x.e)]));
      const coverage = funNames.filter(n => usedFuns.has(n)).length / funNames.length;
      const quality = items.reduce((sum, x) => sum + x.s, 0) + 8 * coverage + (ex.ok ? 2 : 0) + (ex.bad ? 2 : 0);
      if (!best || quality > best.quality) best = { decls, items, ex, quality };
      if (coverage === 1 && ex.ok && ex.bad && attempt >= 2) break;
    }
    if (!best) throw new TypError('Nie udało się wylosować zadania');
    const { ex } = best;
    return {
      title: `Losowe zadanie (${L.label})`, note: `ziarno ${seed >>> 0}`,
      decls: best.decls.map(declText),
      items: [
        ...(ex.ok ? [{ e: exprSource(ex.ok), given: true }] : []),
        ...(ex.bad ? [{ e: exprSource(ex.bad), given: true }] : []),
        ...best.items.map(x => exprSource(x.e)),
      ],
    };
  }

  ND.Typ = Object.freeze({
    TypError, LIMITS, LEVELS,
    SET, POW, PROD, FUN, NAT, isFun, typeEq, typeKey, setVars, sortedSetVars, setsUsed, typeSize,
    parseType, parseAnswer, isNo, equalUpToSwaps,
    typeText, typeHTML, sigHTML, arrowHTML,
    nameHTML, nameText,
    ID, NUM, APP, COMP, PAIR, parseExpr, exprText, exprHTML, exprSource, exprIds, exprSize, usesComp,
    parseDecl, splitDecls, makeTask, taskSpec,
    infer, firstError, explain, solve, checkType, checkBuild,
    generate,
  });
})(globalThis.ND ||= {});
