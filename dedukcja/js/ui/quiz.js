/* =====================================================================
   Wspólny widok działów „Typowanie” i „Unifikacja”: zadanie jak na kolokwium
   (z menu przykładów, losowania albo własnego wpisu), prostokąty na odpowiedzi,
   sprawdzanie, rozwiązania po pierwszej próbie, link (#t=…, #u=…) i paleta
   symboli na dolnym pasku, gdy kursor jest w polu. Praca nad zadaniem (zapis,
   historia, oceny) jest w ui/quizwork.js; treść zadania, podgląd i ocenę
   odpowiedzi oraz rozwiązania dostarcza dział (ui/typ.js, ui/uni.js) —
   opis `def` przy create().
   ===================================================================== */
(function (ND) {
  'use strict';
  const { Render } = ND;
  const UI = (ND.UI ||= {});
  const { $, icon, toast, storage, decodeLink, LINK_LIMIT, scrollToView, isShown, keepFocus } = UI.kit;
  const S = UI.store;
  const esc = Render.esc;

  /** Przykłady na pustym ekranie. */
  const EMPTY_CHIPS = 4;
  /** Elementy karty, na których bywa fokus klawiatury (po przerysowaniu odnajdujemy je po atrybutach data-…). */
  const FOCUS_KEYS = ['ans', 'act', 'reveal', 'extra', 'ex'];

  /**
   * def — opis działu:
   *   sys, keys: { work, backup, level }, ids: { ws, info, status, random, level, exMenu, exList, newBtn, undo, redo, reset },
   *   core: { makeTask, taskSpec, generate, LEVELS, Err (klasa błędów rdzenia) }, examples: { GROUPS, LIST },
   *   count(task), given(task, i), givenAnswer(task, i) → HTML, label(task, i) → opis pola, prompt(task, i) → HTML,
   *   statement(task) → HTML, placeholder(task, i), preview(task, i, raw) → HTML, check(task, i, raw) → { state, … },
   *   feedback(task, i, raw, result) → HTML (błędna odpowiedź), onOk(task, i, raw, result) → HTML (dobra odpowiedź),
   *   solution(task, i, { okShown }) → HTML, extra?: { label, icon, title, html(task, i) } — przełącznik przy pozycji
   *   (np. drzewa), palette(task, i) → [[etykieta, [[html, wstawka, tytuł?], …]], …],
   *   empty: { big, title, text, examples }, exampleText(e) → HTML, ask: { open(spec) },
   *   texts: { share, shared, linkLoaded, linkSame, linkBad, unreadable, allOk, intro, checkedInfo, doneInfo }
   */
  function create(def) {
    const { core, ids } = def;
    const model = UI.quizWork.create({
      core, count: def.count, given: def.given, check: def.check, keys: def.keys, onSaved: ok => S.noteSaved(ok, def.sys),
    });
    let open = new Set();         // pozycje z rozwiniętym przełącznikiem (np. drzewa)
    let focused = -1;             // pozycja, w której polu jest kursor (paleta na dolnym pasku)

    const active = () => S.system() === def.sys;
    /** Komunikat błędu rdzenia (TypError, UniError); inny wyjątek to błąd programu — bez jego treści. */
    const problem = e => (e instanceof core.Err ? e.message : 'Nie udało się przygotować zadania');
    /** Wstawia HTML do elementu karty (jeśli jest). */
    const fill = (sel, html) => { const el = $(ids.ws).querySelector(sel); if (el) el.innerHTML = html; };

    /* ---------- działania ---------- */

    /** Kursor w pierwszym polu — tylko przy myszy (na telefonie wysunęłaby się klawiatura). */
    const autofocus = () => !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);

    function setTask(spec, { message = null, focus = true } = {}) {
      let task;
      try { task = core.makeTask(spec); } catch (e) { toast(problem(e), { important: true }); return false; }
      const changed = model.setTask(task);
      open = new Set();
      render();
      if (message) toast(message);
      if (focus && autofocus()) {
        requestAnimationFrame(() => { const first = $(ids.ws).querySelector('[data-ans]'); if (first && isShown(first)) first.focus({ preventScroll: true }); });
      }
      return changed;
    }

    function randomTask() {
      let spec;
      try { spec = core.generate((Math.random() * 2 ** 32) >>> 0, levelValue()); } catch (e) { toast(problem(e)); return; }
      setTask(spec);
    }

    function loadExample(i) {
      const e = def.examples.LIST[i];
      if (e) setTask(e, { message: `${e.title}${e.note ? ` (${e.note.split(' · ')[0]})` : ''}` });
    }

    function clearAll() {
      if (!model.work) return;
      model.clear();
      open = new Set();
      render();
      toast('Usunięto zadanie — możesz to cofnąć');
    }

    function clearAnswers() {
      if (!model.work) return;
      model.clearAnswers();
      render();
    }

    /** Fajerwerki, gdy właśnie wszystko stało się poprawne; zwraca, czy były. */
    function celebrate(wasDone) {
      if (wasDone || !model.score().done) return false;
      toast(def.texts.allOk);
      UI.fireworks.launch();
      return true;
    }

    function checkAll() {
      if (!model.work) return;
      const wasDone = model.score().done;
      model.checkAll();
      render();
      if (celebrate(wasDone)) return;
      const { ok, total, empty } = model.score();
      toast(`Poprawnie: ${ok} z ${total}${empty ? ` · bez odpowiedzi: ${empty}` : ''}`);
    }

    function checkOne(i) {
      if (!model.work || model.isGiven(i)) return;
      const wasDone = model.score().done;
      model.checkOne(i);
      syncBar();
      drawRow(i);
      celebrate(wasDone);
    }

    function toggleSolution(i) {
      if (!model.work || !model.work.checked) return;
      model.toggleSolution(i);
      syncBar();
      drawRow(i);
      if (model.work.revealed[i]) revealRow(i);
    }

    function showAllSolutions() {
      if (!model.work || !model.work.checked) return;
      model.showAllSolutions();
      render();
    }

    function toggleExtra(i) {
      if (open.has(i)) open.delete(i); else open.add(i);
      drawRow(i);
    }

    /** Po cofnięciu, ponowieniu albo zmianie z innej karty: przełączniki od nowa, całość przerysowana. */
    function reload() {
      open = new Set();
      render();
    }
    const undo = () => { if (model.undo()) reload(); else syncBar(); };
    const redo = () => { if (model.redo()) reload(); else syncBar(); };

    /* ---------- rysowanie ---------- */

    function emptyHTML() {
      const chips = def.examples.LIST.slice(0, EMPTY_CHIPS)
        .map((e, i) => `<button type="button" class="txt" data-ex="${i}" title="${esc(`${e.title}${e.note ? ` — ${e.note}` : ''}`)}">${esc(e.title)}</button>`).join('');
      return `<div class="card empty">
        <div class="big">${def.empty.big}</div>
        <h2>${def.empty.title}</h2>
        <p>${def.empty.text}</p>
        <div class="cta">
          <button type="button" class="btn primary lg" data-act="random">${icon('dice')}Losuj zadanie</button>
          <button type="button" class="btn lg" data-act="new">${icon('plus')}Wpisz własne</button>
        </div>
        <div class="exchips"><span class="lab">${def.empty.examples}</span>${chips}</div>
      </div>`;
    }

    function markHTML(i) {
      if (model.isGiven(i)) return '<span class="qmark given" title="Przykład z treści zadania">przykład</span>';
      const m = model.work.marks[i];
      if (!m) return '<span class="qmark"></span>';
      if (m.state === 'ok') return `<span class="qmark ok" title="Poprawna odpowiedź" role="img" aria-label="poprawna odpowiedź">${icon('check')}</span>`;
      if (m.state === 'invalid') return `<span class="qmark bad" title="${esc(m.msg || 'Nie rozumiem odpowiedzi')}" role="img" aria-label="nie rozumiem odpowiedzi">?</span>`;
      return `<span class="qmark bad" title="Niepoprawna odpowiedź" role="img" aria-label="niepoprawna odpowiedź">${icon('x')}</span>`;
    }

    function buttonsHTML(i) {
      const out = [];
      if (def.extra) {
        const on = open.has(i);
        out.push(`<button type="button" class="btn ghost qbtn${on ? ' on' : ''}" data-extra="${i}" aria-pressed="${on}" title="${esc(def.extra.title)}">${icon(def.extra.icon)}<span class="hide-sm">${def.extra.label}</span></button>`);
      }
      if (!model.isGiven(i) && model.work.checked) {
        const on = model.work.revealed[i];
        out.push(`<button type="button" class="btn ghost qbtn${on ? ' on' : ''}" data-reveal="${i}" aria-pressed="${on}" title="${on ? 'Ukryj rozwiązanie' : 'Pokaż rozwiązanie z wyjaśnieniem'}">${icon('eye')}<span class="hide-sm">Rozwiązanie</span></button>`);
      }
      return out.join('');
    }

    /**
     * Część pozycji pod polem: komentarz do odpowiedzi, przełącznik (np. drzewa) i rozwiązanie.
     * Odpowiedzi, której nie da się odczytać, nie komentujemy drugi raz — komunikat parsera jest już w podglądzie pod polem.
     */
    function detailHTML(i) {
      const { task, answers, marks, revealed } = model.work;
      const m = marks[i], parts = [];
      if (m && m.state === 'wrong') parts.push(`<div class="qfb bad">${icon('x')}<div>${def.feedback(task, i, answers[i], m) || 'Niepoprawna odpowiedź.'}</div></div>`);
      else if (m && m.state === 'ok') {
        const extra = def.onOk ? def.onOk(task, i, answers[i], m) : '';
        if (extra) parts.push(`<div class="qfb ok">${extra}</div>`);
      }
      if (def.extra && open.has(i)) parts.push(`<div class="qextra">${def.extra.html(task, i)}</div>`);
      if (revealed[i] && !model.isGiven(i)) {
        parts.push(`<div class="qsol"><div class="qsol-h">${icon('eye')}Rozwiązanie</div>${def.solution(task, i, { okShown: !!(m && m.state === 'ok') })}</div>`);
      }
      return parts.join('');
    }

    function rowHTML(i) {
      const { task, answers } = model.work;
      const given = model.isGiven(i);
      const input = given ? `<div class="qgiven"><span class="math">${def.givenAnswer(task, i)}</span></div>`
        : `<input class="qin" type="text" data-ans="${i}" value="${esc(answers[i])}" autocomplete="off" autocapitalize="off" spellcheck="false"`
          + ` placeholder="${esc(def.placeholder(task, i))}" aria-label="${esc(def.label(task, i))}" maxlength="${UI.quizWork.ANSWER_CHARS}">`;
      return `<div class="qrow${given ? ' given' : ''}" data-row="${i}">
        <div class="qprompt">${def.prompt(task, i)}</div>
        <div class="qbox">${input}${given ? '' : `<div class="qprev" data-prev="${i}" aria-live="polite">${def.preview(task, i, answers[i])}</div>`}</div>
        <div class="qside"><span data-mark="${i}" aria-live="polite">${markHTML(i)}</span><span class="qbtns" data-btns="${i}">${buttonsHTML(i)}</span></div>
        <div class="qdetail" data-detail="${i}">${detailHTML(i)}</div>
      </div>`;
    }

    const showAllHTML = () => `<button type="button" class="btn" data-act="revealall">${icon('eye')}Pokaż wszystkie rozwiązania</button>`;
    const pillHTML = ({ ok, total, done }) => `${done ? icon('check') : ''}${ok}/${total} poprawnie`;

    function cardHTML() {
      const { task, checked } = model.work;
      const sc = model.score();
      const pill = checked ? `<span class="pill ${sc.done ? 'ok' : 'neutral'}" data-pill>${pillHTML(sc)}</span>` : '<span data-pill></span>';
      const source = task.title ? `<span class="seq qsrc">${esc(task.title)}${task.note ? `<small>${esc(task.note)}</small>` : ''}</span>` : '';
      const rows = [...Array(model.size()).keys()].map(rowHTML).join('');
      return `<section class="card frag qcard${checked && sc.done ? ' done' : ''}">
        <div class="fhead"><span class="num">Zadanie</span>${source}${pill}<span class="sp"></span>
          <div class="acts"><button type="button" class="btn icon danger" data-act="reset" title="Usuń zadanie" aria-label="Usuń zadanie">${icon('trash')}</button></div></div>
        <div class="qstmt">${def.statement(task)}</div>
        <div class="qlist">${rows}</div>
        <div class="qfoot">
          <button type="button" class="btn primary" data-act="check">${icon('check')}Sprawdź</button>
          ${checked ? showAllHTML() : ''}
          <span class="sp"></span>
          <button type="button" class="btn ghost" data-act="clearans" title="Usuń wpisane odpowiedzi">${icon('x')}Wyczyść<span class="hide-sm">&nbsp;odpowiedzi</span></button>
          <button type="button" class="btn ghost" data-act="random" title="Nowe losowe zadanie (poziom jak w menu obok przycisku „Losuj zadanie”)">${icon('dice')}<span class="hide-sm">Następne losowe</span></button>
        </div>
      </section>`;
    }

    function infoHTML() {
      const { ok, total, done } = model.score();
      if (model.work.checked && done) return `<b>Wszystko poprawnie!</b> ${def.texts.doneInfo}`;
      if (model.work.checked) return `Poprawnie ${ok} z ${total}. ${def.texts.checkedInfo}`;
      return def.texts.intro;
    }

    /** Wynik na pasku działu i w karcie, opis pod paskiem. */
    function syncStatus() {
      if (!model.work) { $(ids.status).innerHTML = ''; $(ids.info).hidden = true; return; }
      const sc = model.score(), checked = model.work.checked;
      $(ids.status).innerHTML = checked ? `<span class="pill ${sc.done ? 'ok' : 'neutral'}">${sc.done ? icon('check') : ''}${sc.ok}/${sc.total}<span class="lbltxt">&nbsp;poprawnie</span></span>` : '';
      const pill = $(ids.ws).querySelector('[data-pill]');
      if (pill && checked) {
        pill.className = `pill ${sc.done ? 'ok' : 'neutral'}`;
        pill.innerHTML = pillHTML(sc);
      }
      const card = $(ids.ws).querySelector('.qcard');
      if (card) card.classList.toggle('done', checked && sc.done);
      $(ids.info).hidden = false;
      $(ids.info).innerHTML = `${icon('info')}<div>${infoHTML()}</div>`;
    }

    /** Gdy element z fokusem zniknął (np. „Rozwiązanie” po wyczyszczeniu odpowiedzi): „Sprawdź” albo „Losuj zadanie”. */
    const FOCUS_FALLBACKS = [`#${ids.ws} [data-act="check"]`, `#${ids.ws} [data-act="random"]`];
    /** Przerysowanie bez gubienia fokusu klawiatury (pole wraca z kursorem i zaznaczeniem). */
    const keepingFocus = redraw => keepFocus([ids.ws], FOCUS_KEYS, redraw, FOCUS_FALLBACKS);

    /** Przerysowanie jednej pozycji bez ruszania pola (kursor i zaznaczenie zostają). */
    function drawRow(i) {
      try { keepingFocus(() => drawRowParts(i)); } catch (e) { render(); }
    }

    function drawRowParts(i) {
      fill(`[data-mark="${i}"]`, markHTML(i));
      fill(`[data-btns="${i}"]`, buttonsHTML(i));
      fill(`[data-detail="${i}"]`, detailHTML(i));
      if (!model.isGiven(i)) fill(`[data-prev="${i}"]`, def.preview(model.work.task, i, model.work.answers[i]));
      // pierwsze sprawdzenie: „Pokaż wszystkie rozwiązania” i przyciski „Rozwiązanie” przy pozostałych pozycjach
      const foot = $(ids.ws).querySelector('.qfoot');
      if (foot && model.work.checked && !foot.querySelector('[data-act="revealall"]')) {
        foot.querySelector('[data-act="check"]').insertAdjacentHTML('afterend', showAllHTML());
        [...Array(model.size()).keys()].forEach(j => { if (j !== i) fill(`[data-btns="${j}"]`, buttonsHTML(j)); });
      }
      syncStatus();
    }

    function draw() {
      keepingFocus(() => { $(ids.ws).innerHTML = model.work ? cardHTML() : emptyHTML(); });
      syncStatus();
      syncBar();
      renderDock();
    }

    /** Przyciski cofnij/ponów/usuń (pasek symboli rysuje renderDock — tylko przy zmianie pola). */
    function syncBar() {
      if (!active()) return;
      $(ids.undo).disabled = !model.canUndo();
      $(ids.redo).disabled = !model.canRedo();
      $(ids.reset).disabled = !model.work;
    }

    function render() {
      if (!active()) return;
      try { draw(); } catch (e) {
        // zadanie, którego nie da się narysować, nie może zablokować działu ani aplikacji
        console.error(e);
        model.discard();
        open = new Set();
        draw();
        toast(def.texts.unreadable, { important: true });
      }
    }

    function revealRow(i) {
      requestAnimationFrame(() => {
        const el = $(ids.ws).querySelector(`[data-detail="${i}"] .qsol`);
        if (el) scrollToView(el, 'nearest');
      });
    }

    /* ---------- paleta na dolnym pasku ---------- */

    function renderDock() {
      if (!active()) return;
      const dock = $('dock');
      const show = !!model.work && focused >= 0 && focused < model.size() && !model.isGiven(focused);
      dock.hidden = !show;
      dock.classList.toggle('qdock', show);
      if (!show) return;
      const task = model.work.task;
      $('dockSel').innerHTML = `Odpowiedź dla ${def.prompt(task, focused)}`;
      $('dockRules').innerHTML = def.palette(task, focused).map(([label, keys]) => `<span class="grp">${label}</span>`
        + keys.map(([html, ins, title]) => `<button type="button" class="chip key" data-ins="${esc(ins)}"${title ? ` title="${esc(title)}"` : ''}>${html}</button>`).join('')).join('');
      $('dockRules').hidden = false;
      $('dockOps').innerHTML = `<span class="grp">Edycja</span>`
        + `<button type="button" class="chip op" data-key="back" title="Usuń znak przed kursorem">⌫</button>`
        + `<button type="button" class="chip op" data-key="clear" title="Wyczyść pole">wyczyść</button>`
        + `<button type="button" class="chip op" data-key="check" title="Sprawdź tę odpowiedź i przejdź do następnej (Enter)">${icon('check')}Sprawdź</button>`;
      $('dockOps').hidden = false;
      $('dockHint').hidden = true;
    }

    /**
     * Wstawia tekst w polu z kursorem (albo wykonuje działanie edycji). Zmiana idzie przez execCommand, więc zostaje
     * w natywnej historii pola (Ctrl+Z w polu ją cofa), pilnuje maxlength i wywołuje zdarzenie input (→ onInput).
     */
    function insertAtCaret(i, text, action = null) {
      const inp = $(ids.ws).querySelector(`[data-ans="${i}"]`);
      if (!inp) return;
      inp.focus({ preventScroll: true });
      const a = inp.selectionStart ?? inp.value.length, z = inp.selectionEnd ?? a;
      if (action === 'clear') inp.select();
      else if (action === 'back' && a === z) inp.setSelectionRange(a - ([...inp.value.slice(0, a)].pop() || '').length, a);   // znak przed kursorem (także 𝒫)
      if (inp.selectionStart === inp.selectionEnd && action) return;
      if (document.execCommand && document.execCommand(action ? 'delete' : 'insertText', false, action ? null : text)) return;
      // bez execCommand: zmiana napisu wprost (bez natywnej historii pola)
      const from = inp.selectionStart, to = inp.selectionEnd, ins = action ? '' : text;
      inp.value = inp.value.slice(0, from) + ins + inp.value.slice(to);
      inp.setSelectionRange(from + ins.length, from + ins.length);
      onInput(i, inp.value);
    }

    function onDockClick(e) {
      if (focused < 0 || !model.work) return;
      const k = e.target.closest('[data-ins]');
      if (k) { insertAtCaret(focused, k.dataset.ins); return; }
      const op = e.target.closest('[data-key]');
      if (!op) return;
      // „Sprawdź” przenosi kursor do następnego pola i przerysowuje pasek — drugie kliknięcie dwukliku sprawdziłoby kolejną odpowiedź
      if (op.dataset.key === 'check') { if (e.detail <= 1) enter(focused); }
      else insertAtCaret(focused, '', op.dataset.key);
    }

    function deselect() {
      const act = document.activeElement;
      if (act && act.dataset && act.dataset.ans !== undefined) act.blur();
      focused = -1;
      renderDock();
    }

    /* ---------- pola odpowiedzi ---------- */

    function onInput(i, value) {
      if (!model.work) return;
      const markGone = model.input(i, value);
      fill(`[data-prev="${i}"]`, def.preview(model.work.task, i, value));
      // ocena znika przy pierwszej zmianie; bez oceny komentarz i rozwiązanie nie zależą od treści pola
      if (markGone) {
        fill(`[data-mark="${i}"]`, markHTML(i));
        fill(`[data-detail="${i}"]`, detailHTML(i));
      }
      syncStatus();
      syncBar();
    }

    /** Enter w polu: sprawdza odpowiedź (jeśli jest) i przechodzi do następnego pola (albo do „Sprawdź”). */
    function enter(i) {
      if (model.work.answers[i].trim()) checkOne(i);
      const ws = $(ids.ws);
      const next = [...ws.querySelectorAll('[data-ans]')].find(el => +el.dataset.ans > i);
      if (next) { next.focus(); next.select(); scrollToView(next, 'nearest'); }
      else { const b = ws.querySelector('[data-act="check"]'); if (b) b.focus(); }
    }

    /* ---------- link ---------- */

    const shareHash = () => { const json = model.linkJSON(); return json && S.linkHash(def.sys, json); };

    /** Zadanie z linku (jako krok historii): { ok, message } albo null, gdy to nie link tego działu. */
    function openLink(hash) {
      const link = S.parseLink(hash);
      if (!link || link.system !== def.sys) return null;
      let spec;
      try {
        if (!link.data || link.data.length > LINK_LIMIT) throw new Error('link');
        spec = model.specFromLink(decodeLink(link.data));
      } catch (e) { return { ok: false, message: def.texts.linkBad }; }
      if (model.isOpen(spec)) return { ok: true, message: def.texts.linkSame };
      setTask(spec, { focus: false });
      return { ok: true, message: def.texts.linkLoaded };
    }

    /* ---------- poziom losowania ---------- */

    function levelValue() {
      const sel = $(ids.level);
      return core.LEVELS[sel.value] ? sel.value : 'srednie';
    }

    /* ---------- klawiatura (main.js przekazuje skróty działu) ---------- */

    function onKey(e) {
      if (e.key === 'Escape') deselect();
    }

    /* ---------- inne karty, start ---------- */

    function onStorageEvent(e) {
      if (e.key !== def.keys.work || !model.adopt(e.newValue)) return;
      reload();
      if (active()) toast('Wczytano zmiany wprowadzone w innej karcie', { important: true });
    }

    function load() {
      if (!model.load()) toast(def.texts.unreadable, { important: true });
      const lv = storage.get(def.keys.level);
      if (lv && core.LEVELS[lv]) $(ids.level).value = lv;
      const link = openLink(location.hash);
      model.clearHistory();
      if (link) toast(link.message, { important: !link.ok });
      return link;
    }

    function buildExamples() {
      $(ids.exList).innerHTML = def.examples.GROUPS.map(g => `<div class="grp">${esc(g.title)}</div>`
        + def.examples.LIST.map((e, i) => (e.group !== g.id ? ''
          : `<button type="button" data-ex="${i}"><span class="t">${esc(e.title)}${e.note ? `<small>${esc(e.note)}</small>` : ''}</span>`
            + `<span class="f">${def.exampleText(e)}</span></button>`)).join('')).join('');
    }

    const openAsk = () => def.ask.open(model.work ? model.work.spec : null);

    function init() {
      const ws = $(ids.ws);
      const ACTS = { new: openAsk, random: randomTask, reset: clearAll, check: checkAll, revealall: showAllSolutions, clearans: clearAnswers };
      ws.addEventListener('click', e => {
        if (e.detail > 1 && e.target.closest('button')) return;
        const act = e.target.closest('[data-act]');
        if (act) { ACTS[act.dataset.act](); return; }
        const ex = e.target.closest('[data-ex]');
        if (ex) { loadExample(+ex.dataset.ex); return; }
        const rv = e.target.closest('[data-reveal]');
        if (rv) { toggleSolution(+rv.dataset.reveal); return; }
        const xt = e.target.closest('[data-extra]');
        if (xt) toggleExtra(+xt.dataset.extra);
      });
      ws.addEventListener('focusin', e => {
        const el = e.target.closest && e.target.closest('[data-ans]');
        if (!el) return;
        focused = +el.dataset.ans;
        renderDock();
      });
      ws.addEventListener('focusout', e => {
        const el = e.target.closest && e.target.closest('[data-ans]');
        if (!el) return;
        model.flushEdit();
        syncBar();
        // fokus przeszedł do innego pola albo na pasek — paleta zostaje; poza nie — znika
        setTimeout(() => {
          const now = document.activeElement;
          if (now && now.dataset && now.dataset.ans !== undefined) return;
          if (now && $('dock').contains(now)) return;
          focused = -1;
          renderDock();
        }, 0);
      });
      ws.addEventListener('input', e => {
        const el = e.target.closest('[data-ans]');
        if (el) onInput(+el.dataset.ans, el.value);
      });
      ws.addEventListener('keydown', e => {
        const el = e.target.closest && e.target.closest('[data-ans]');
        if (!el) return;
        if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) enter(+el.dataset.ans); }
        else if (e.key === 'Escape') { e.preventDefault(); el.blur(); }
      });
      // pasek z paletą (klawisze i puste miejsca między nimi) nie zabiera kursora z pola — inaczej paleta by znikła;
      // wyjątek: pasek przewijania samego paska (na niskim ekranie pasek się przewija)
      $('dock').addEventListener('mousedown', e => {
        const dock = e.currentTarget, onScrollbar = e.target === dock && (e.offsetX >= dock.clientWidth || e.offsetY >= dock.clientHeight);
        if (active() && focused >= 0 && !onScrollbar) e.preventDefault();
      });
      // zmiana odpowiedzi czeka na zapis — przy zamknięciu albo ukryciu karty zapisujemy od razu
      window.addEventListener('pagehide', model.flushSave);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') model.flushSave(); });
      $(ids.random).addEventListener('click', e => { if (e.detail <= 1) randomTask(); });
      $(ids.level).addEventListener('change', () => storage.set(def.keys.level, $(ids.level).value));
      $(ids.newBtn).addEventListener('click', openAsk);
      $(ids.undo).addEventListener('click', undo);
      $(ids.redo).addEventListener('click', redo);
      $(ids.reset).addEventListener('click', clearAll);
      buildExamples();
      $(ids.exList).addEventListener('click', e => {
        const b = e.target.closest('[data-ex]');
        if (b) { $(ids.exMenu).open = false; loadExample(+b.dataset.ex); }
      });
      // po wyjściu z działu paleta nie jest już jego (styl paska wraca do zwykłego)
      S.on('system', () => { if (!active()) { focused = -1; $('dock').classList.remove('qdock'); } });
    }

    return Object.freeze({
      init, load, render, undo, redo, onKey, onDockClick, deselect, onStorageEvent, openLink, shareHash, setTask,
      hasWork: () => !!model.work,
      share: Object.freeze({ title: def.texts.share, copied: def.texts.shared, tooBig: 'Zadanie jest za duże na link' }),
      /** Klawisze palety można klikać szybko jeden po drugim (pasek nie przerysowuje się pod kursorem). */
      rapidDock: true,
    });
  }

  UI.quiz = Object.freeze({ create });
})(globalThis.ND ||= {});
