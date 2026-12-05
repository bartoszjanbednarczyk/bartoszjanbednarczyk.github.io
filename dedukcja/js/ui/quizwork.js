/* =====================================================================
   Praca nad zadaniem w działach „Typowanie” i „Unifikacja” — bez DOM
   (testy w Node): zadanie, odpowiedzi, oceny i odsłonięte rozwiązania,
   zapis w localStorage (z wersją formatu), historia (cofnij/ponów: jeden
   krok na zmianę odpowiedzi i na każde działanie) oraz dane linku.
   Widok (ui/quiz.js) rysuje pracę i przekazuje tu działania ucznia.
   ===================================================================== */
(function (ND) {
  'use strict';
  const UI = (ND.UI ||= {});
  const { storage, createHistory } = UI.kit;

  /** Wersja formatu zapisu i linku (pole v): zapis z nowszej wersji aplikacji trafia do kopii zapasowej. */
  const VERSION = 1;
  /** Najdłuższa odpowiedź (pole i zapis). */
  const ANSWER_CHARS = 400;
  /** Zmiana odpowiedzi trafia do zapisu z opóźnieniem — nie przy każdym klawiszu. */
  const SAVE_DELAY_MS = 350;

  /**
   * Praca jednego działu. opts:
   *   core: { makeTask, taskSpec } — zadanie z opisu (czytane ściśle; zły opis — wyjątek) i opis do zapisu,
   *   count(task), given(task, i) — liczba pozycji i przykłady z treści, check(task, i, raw) → { state, … },
   *   keys: { work, backup } — klucze zapisu, onSaved(ok) — wynik każdego zapisu.
   */
  function create({ core, count, given, check, keys, onSaved = () => {} }) {
    let work = null;          // { spec, task, answers, marks, revealed, checked } albo null (brak zadania)
    let beforeEdit = null;    // migawka sprzed pierwszej zmiany w edytowanym polu (null — brak niezapisanej zmiany)
    let saveTimer = 0;
    const history = createHistory();

    /** Ocena odpowiedzi: null dla przykładu z treści i pustego pola. */
    function grade(task, i, raw) {
      if (given(task, i)) return null;
      const r = check(task, i, raw);
      return r.state === 'empty' ? null : r;
    }

    /* ---------- zapis ---------- */

    const serialize = () => (work ? {
      v: VERSION, spec: work.spec, answers: work.answers, marks: work.marks.map(m => (m ? m.state : null)),
      revealed: work.revealed, checked: work.checked,
    } : null);
    const snapshot = () => JSON.stringify(serialize());

    /** Praca z zapisu: zadanie czytane ściśle, oceny liczone od nowa (zapis mógł powstać w starszej wersji). */
    function fromData(o) {
      if (o === null) return null;
      if (!o || typeof o !== 'object' || !o.spec) throw new Error('zapis');
      if (typeof o.v === 'number' && o.v > VERSION) throw new Error('zapis z nowszej wersji aplikacji');
      const task = core.makeTask(o.spec);
      const at = (list, i) => (Array.isArray(list) ? list[i] : undefined);
      const answers = Array.from({ length: count(task) }, (_, i) => {
        const a = at(o.answers, i);
        return typeof a === 'string' ? a.slice(0, ANSWER_CHARS) : '';
      });
      return {
        spec: core.taskSpec(task), task, answers,
        marks: answers.map((a, i) => (at(o.marks, i) ? grade(task, i, a) : null)),
        revealed: answers.map((a, i) => !!at(o.revealed, i)),
        checked: !!o.checked,
      };
    }
    const restore = json => { work = fromData(JSON.parse(json)); };

    function save() {
      clearTimeout(saveTimer);
      saveTimer = 0;
      onSaved(storage.set(keys.work, snapshot()));
    }
    function saveSoon() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, SAVE_DELAY_MS);
    }

    /* ---------- historia ---------- */

    const editPending = () => beforeEdit !== null && beforeEdit !== snapshot();

    /** Koniec edycji pola (wyjście z pola, Enter, inne działanie, cofnij) — jeden krok historii na zmianę odpowiedzi. */
    function flushEdit() {
      if (editPending()) { history.record(beforeEdit); save(); }
      beforeEdit = null;
    }

    /** Działanie jako krok historii: fn zmienia `work` (false — rezygnacja); zwraca, czy coś się zmieniło. */
    function commit(fn) {
      flushEdit();
      const before = snapshot();
      let result;
      try { result = fn(); } catch (e) { restore(before); throw e; }
      const changed = result !== false && snapshot() !== before;
      if (changed) { history.record(before); save(); }
      return changed;
    }

    /** Przejście do migawki z historii; false — nie było dokąd. */
    function travel(target) {
      if (target === null) return false;
      beforeEdit = null;
      restore(target);
      save();
      return true;
    }

    /* ---------- pozycje ---------- */

    const size = () => (work ? count(work.task) : 0);
    const isGiven = i => !!work && given(work.task, i);
    /** Pozycje oceniane — bez przykładów z treści. */
    const asked = () => [...Array(size()).keys()].filter(i => !isGiven(i));

    /** Wynik: poprawne, wszystkie oceniane, czy wszystko poprawnie i ile pól jest pustych. */
    function score() {
      const all = asked(), ok = all.filter(i => work.marks[i] && work.marks[i].state === 'ok').length;
      return { ok, total: all.length, done: ok === all.length, empty: all.filter(i => !work.answers[i].trim()).length };
    }

    return Object.freeze({
      /** Bieżąca praca albo null. */
      get work() { return work; },
      size, isGiven, score,

      /* działania — każde to jeden krok historii; zwracają, czy coś się zmieniło */

      /** Nowe zadanie (z core.makeTask), z pustymi odpowiedziami. */
      setTask(task) {
        const n = count(task);
        return commit(() => {
          work = { spec: core.taskSpec(task), task, answers: Array(n).fill(''), marks: Array(n).fill(null), revealed: Array(n).fill(false), checked: false };
        });
      },
      clear: () => commit(() => { work = null; }),
      clearAnswers: () => commit(() => {
        work.answers = work.answers.map((a, i) => (isGiven(i) ? a : ''));
        work.marks = work.marks.map(() => null);
        work.revealed = work.revealed.map(() => false);
        work.checked = false;
      }),
      checkAll: () => commit(() => { work.marks = work.answers.map((a, i) => grade(work.task, i, a)); work.checked = true; }),
      checkOne: i => commit(() => { work.marks[i] = grade(work.task, i, work.answers[i]); work.checked = true; }),
      toggleSolution: i => commit(() => { work.revealed[i] = !work.revealed[i]; }),
      showAllSolutions: () => commit(() => { work.revealed = work.revealed.map((r, i) => !isGiven(i)); }),

      /* edycja pola */

      /** Zmiana odpowiedzi (krok historii powstaje dopiero przy flushEdit); zwraca, czy zniknęła przy tym ocena. */
      input(i, value) {
        if (beforeEdit === null) beforeEdit = snapshot();
        work.answers[i] = value;
        const hadMark = !!work.marks[i];
        work.marks[i] = null;
        saveSoon();
        return hadMark;
      },
      flushEdit,

      /* historia */

      undo() { flushEdit(); return travel(history.back(snapshot())); },
      redo() { flushEdit(); return travel(history.forward(snapshot())); },
      canUndo: () => history.canUndo() || editPending(),
      canRedo: () => history.canRedo(),
      clearHistory() { history.clear(); beforeEdit = null; },

      /* zapis */

      /** Zapis przy starcie; false — był nieczytelny (zostaje w kopii zapasowej). */
      load() {
        const saved = storage.get(keys.work);
        if (!saved) return true;
        try { restore(saved); return true; } catch (e) {
          work = null;
          storage.set(keys.backup, saved);
          return false;
        }
      },
      /** Zapis zmieniony w innej karcie; true — wczytany (historia od nowa). */
      adopt(json) {
        if (typeof json !== 'string' || json === snapshot()) return false;
        try { restore(json); } catch (e) { return false; }
        history.clear();
        beforeEdit = null;
        return true;
      },
      /**
       * Praca, której nie da się pokazać: do kopii zapasowej — dział zaczyna od nowa. Historia zostaje: wcześniejsze
       * kroki (np. zadanie zastąpione właśnie przez to z linku) da się przywrócić przyciskiem „Cofnij”.
       */
      discard() {
        storage.set(keys.backup, snapshot());
        work = null;
        beforeEdit = null;
        save();
      },
      /** Zapis, który jeszcze czeka (SAVE_DELAY_MS), od razu — przy zamknięciu albo ukryciu karty. */
      flushSave() { if (saveTimer) save(); },

      /* link: samo zadanie, bez odpowiedzi */

      linkJSON: () => (work ? JSON.stringify({ v: VERSION, spec: work.spec }) : null),
      /** Opis zadania z danych linku (czytany ściśle); zły link — wyjątek. */
      specFromLink(json) {
        const o = JSON.parse(json);
        if (!o || typeof o !== 'object' || (typeof o.v === 'number' && o.v > VERSION)) throw new Error('link');
        return core.taskSpec(core.makeTask(o.spec));
      },
      /** Czy zadanie o tym opisie jest już otwarte. */
      isOpen: spec => !!work && JSON.stringify(work.spec) === JSON.stringify(spec),
    });
  }

  UI.quizWork = Object.freeze({ create, VERSION, ANSWER_CHARS });
})(globalThis.ND ||= {});
