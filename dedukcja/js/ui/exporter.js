/* =====================================================================
   Okno eksportu: obrazek (podgląd SVG, pobieranie SVG/PNG, kopiowanie PNG)
   oraz kod LaTeX — dla wybranego fragmentu.
   ===================================================================== */
(function (ND) {
  'use strict';
  const { F, Export, Render } = ND;
  const UI = (ND.UI ||= {});
  const { $, toast, copyText, copyImage, download, theme, markChoice, Modal } = UI.kit;
  const S = UI.store, st = S.state;

  const MIN_PNG_SCALE = 0.5;
  let fi = 0;
  let measurer = null;

  /** Dział rezolucji eksportuje drzewo dowodu sprzeczności (ui/res.js), pozostałe — fragmenty dowodów. */
  const res = () => S.system() === 'res';
  /** Typowanie i unifikacja nie mają eksportu (przycisk jest ukryty) — wtedy nie ma czego rysować. */
  const root = () => (res() ? (UI.res.exportSource() || {}).root : S.isND() ? st.frags[fi] : null);
  const background = () => S.prefs.exportBg || theme();
  /** Fonty formuł — te same co w aplikacji (zmienna --math w CSS). */
  const mathFont = () => getComputedStyle(document.documentElement).getPropertyValue('--math').trim() || Export.MATH_FONT;

  /** Kolory obrazka; przy przezroczystym tle kolor tuszu zgodny z motywem aplikacji. */
  function colors() {
    const bg = background();
    return bg === 'transparent' ? { ...Export.THEMES[theme()], bg: null } : Export.THEMES[bg];
  }

  function layout() {
    if (!measurer) {
      try { measurer = Export.canvasMeasurer({ font: mathFont() }); } catch (e) { measurer = Export.approxMeasurer(); }
    }
    return Export.layout(root(), measurer);
  }

  const pngScale = L => Export.fitScale(L, S.prefs.exportScale);
  const fileName = ext => (res() ? `rezolucja.${ext}` : `dowod-${fi + 1}.${ext}`);
  const decimal = x => x.toFixed(1).replace('.', ',');

  /** PNG jako obietnica Bloba (skala dopasowana do limitów płótna). */
  function pngBlob() {
    return new Promise((resolve, reject) => {
      const L = layout(), scale = pngScale(L);
      if (scale < MIN_PNG_SCALE) { reject(new Error('Dowód jest za duży na obrazek PNG — pobierz SVG')); return; }
      Export.toCanvas(L, colors(), scale, { font: mathFont() })
        .toBlob(b => (b ? resolve(b) : reject(new Error('Nie udało się utworzyć PNG — pobierz SVG'))), 'image/png');
    });
  }

  /* ---------- zawartość okna ---------- */

  /** Uwagi o eksportowanym dowodzie: niekompletny, z błędami, (dla LaTeX-a) bardzo głęboki. */
  function problemsNote({ tex = false } = {}) {
    if (res()) return '';
    const w = Export.warnings(root());
    return [
      w.open ? `Dowód nie jest jeszcze kompletny (otwarte cele: ${w.open}).` : '',
      w.errors ? `Dowód zawiera błędnie zastosowane reguły (${w.errors}).` : '',
      tex && w.deep ? 'Bardzo głęboki dowód — kompilacja LaTeX-a może się nie udać.' : '',
    ].filter(Boolean).join(' ');
  }

  function renderImage() {
    const L = layout();
    const preview = $('expPreview');
    preview.innerHTML = Export.toSVG(L, colors(), mathFont());
    preview.classList.toggle('checker', background() === 'transparent');
    const scale = pngScale(L);
    const sizeNote = scale >= S.prefs.exportScale ? ''
      : scale < MIN_PNG_SCALE ? 'Za duży na PNG — użyj SVG.' : `PNG zostanie zmniejszony do skali ${decimal(scale)}×.`;
    $('expNote').textContent = [problemsNote(), sizeNote].filter(Boolean).join(' ');
  }

  const latexCode = () => Export.latex(root(), { standalone: S.prefs.texStandalone, check: !res() });

  function renderLatex() {
    $('tex').value = latexCode();
    $('texNote').textContent = problemsNote({ tex: true });
  }

  function render() {
    const tab = S.prefs.exportTab;
    markChoice('expTabs', 'tab', tab);
    $('expImagePane').hidden = tab !== 'image';
    $('expLatexPane').hidden = tab !== 'latex';
    const select = $('expFrag');
    const mark = r => { const s = S.status(r); return s.errors ? ' (błędy)' : s.open ? ' (niekompletny)' : ''; };
    if (res()) {
      select.innerHTML = '';
      select.hidden = true;
    } else {
      select.innerHTML = st.frags.map((r, i) => `<option value="${i}">${st.frags.length > 1 ? (i + 1) + '. ' : ''}${Render.esc(F.text(r.f))}`
        + `${mark(r)}</option>`).join('');
      select.value = String(fi);
      select.hidden = st.frags.length < 2;
    }
    $('exportTitle').textContent = res() ? 'Eksport dowodu sprzeczności' : 'Eksport dowodu';
    $('expBg').value = background();
    $('expScale').value = String(S.prefs.exportScale);
    $('texFull').checked = S.prefs.texStandalone;
    if (tab === 'image') renderImage(); else renderLatex();
  }

  function open(i) {
    if (res()) {
      const src = UI.res.exportSource();
      if (!src || !src.root) { toast((src && src.problem) || 'Eksportować można tylko drzewo dowodu sprzeczności — najpierw wyprowadź klauzulę pustą ⊥'); return; }
      render();
      Modal.open('exportModal');
      return;
    }
    if (!st.frags.length) { toast('Najpierw zbuduj dowód'); return; }
    fi = UI.actions.targetFragment(i);
    render();
    Modal.open('exportModal');
  }

  /**
   * Praca zmieniona pod otwartym oknem (inna karta, link, cofnięcie): okno pokazuje bieżący stan
   * albo się zamyka, gdy eksportowanego dowodu już nie ma.
   */
  function sync() {
    if (!Modal.isOpen('exportModal')) return;
    if (root()) render(); else Modal.close('exportModal');
  }

  /** Obsługa przycisku: działa tylko na istniejącym dowodzie (inaczej zamyka okno). */
  const guarded = fn => () => {
    if (!root()) { Modal.close('exportModal'); toast('Tego dowodu już nie ma — otwórz eksport ponownie'); return; }
    fn();
  };

  function init() {
    document.querySelectorAll('#expTabs button').forEach(b => b.addEventListener('click', guarded(() => { S.setPref('exportTab', b.dataset.tab); render(); })));
    $('expFrag').addEventListener('change', e => { fi = +e.target.value; guarded(render)(); });
    $('expBg').addEventListener('change', e => { S.setPref('exportBg', e.target.value); guarded(render)(); });
    $('expScale').addEventListener('change', e => { S.setPref('exportScale', +e.target.value); guarded(render)(); });
    $('texFull').addEventListener('change', e => { S.setPref('texStandalone', e.target.checked); guarded(render)(); });
    $('expSvg').addEventListener('click', guarded(() => {
      download(fileName('svg'), Export.toSVG(layout(), colors(), mathFont()), 'image/svg+xml');
      toast('Pobrano obrazek SVG');
    }));
    $('expPng').addEventListener('click', guarded(() => {
      pngBlob().then(b => { download(fileName('png'), b); toast('Pobrano obrazek PNG'); }, e => toast(e.message));
    }));
    $('expCopyPng').addEventListener('click', guarded(() => {
      if (pngScale(layout()) < MIN_PNG_SCALE) { toast('Dowód jest za duży na obrazek PNG — pobierz SVG'); return; }
      copyImage(pngBlob(), 'Skopiowano obrazek — wklej go np. na Discordzie');
    }));
    $('texCopy').addEventListener('click', guarded(() => copyText($('tex').value, 'Skopiowano kod LaTeX')));
    $('texDownload').addEventListener('click', guarded(() => {
      download(fileName('tex'), latexCode(), 'application/x-tex');
      toast('Pobrano plik .tex');
    }));
    ['external', 'system'].forEach(event => S.on(event, sync));
  }

  UI.exporter = Object.freeze({ init, open, sync });
})(globalThis.ND ||= {});
