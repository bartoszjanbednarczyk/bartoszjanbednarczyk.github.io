/* Site-wide behaviour: the sidebar (slide-in menu on small screens, fold handle on
 * the desktop) and, on the GML Navigator, tooltips and the expandable reference list.
 * Plain JavaScript, no libraries (it used to need jQuery, Bootstrap's JS and MixItUp).
 **************************************************/
/* Colour theme: light by default; dark only if the visitor chose it (saved in localStorage).
 * Applied here, before the first paint, so a dark page never flashes white. */
(function () {
	var dark = false;
	try { dark = localStorage.getItem('site-theme') === 'dark'; } catch (e) {}
	if (!dark) return;
	document.documentElement.setAttribute('data-theme', 'dark');
	var metas = document.querySelectorAll('meta[name="theme-color"][data-theme-dark]');
	for (var i = 0; i < metas.length; i++) metas[i].setAttribute('media', 'all');
})();

/* Foldable sidebar: restore the saved state before the first paint (no flash). */
(function () {
	try {
		var v = localStorage.getItem('sidebar-folded');
		if (v === null) v = localStorage.getItem('nd-sidebar-folded');
		if (v === '1') document.documentElement.className += ' sb-folded sb-noanim';
	} catch (e) {}
})();

(function () {
	'use strict';

	// fire a debounced 'resized' event on window
	var resizeTimer;
	window.addEventListener('resize', function () {
		clearTimeout(resizeTimer);
		resizeTimer = setTimeout(function () { window.dispatchEvent(new Event('resized')); }, 200);
	});

	var DURATION = 400;

	function isPolish() { return (document.documentElement.lang || '').indexOf('pl') === 0; }

	// a link that acts as a button: the role, a name (it shows only an icon) and the Space key
	function asButton(a, label) {
		a.setAttribute('role', 'button');
		a.setAttribute('aria-label', label);
		a.setAttribute('aria-expanded', 'false');
		a.addEventListener('keydown', function (e) {
			if (e.key === ' ') { e.preventDefault(); a.click(); }
		});
	}

	function winWidth() { return document.documentElement.clientWidth; }
	function px(cs, prop) { return parseFloat(cs[prop]) || 0; }
	function padBorderX(cs) { return px(cs, 'paddingLeft') + px(cs, 'paddingRight') + px(cs, 'borderLeftWidth') + px(cs, 'borderRightWidth'); }

	// content-box width (jQuery's .width())
	function contentWidth(el) {
		var cs = getComputedStyle(el), w = el.offsetWidth;
		if (w > 0) return w - padBorderX(cs);
		w = px(cs, 'width');
		return cs.boxSizing === 'border-box' ? w - padBorderX(cs) : w;
	}

	// set the content-box width (jQuery's .width(n))
	function setContentWidth(el, w) {
		var cs = getComputedStyle(el);
		el.style.width = Math.max(0, w + (cs.boxSizing === 'border-box' ? padBorderX(cs) : 0)) + 'px';
	}

	// .css('height') as jQuery reads it: the height in the element's own box-sizing
	function cssHeight(el, cs) {
		var h = el.offsetHeight;
		if (h <= 0) return px(cs, 'height');
		if (cs.boxSizing === 'border-box') return h;
		return h - px(cs, 'paddingTop') - px(cs, 'paddingBottom') - px(cs, 'borderTopWidth') - px(cs, 'borderBottomWidth');
	}

	// Animate px values of inline styles like jQuery's .animate(): 'swing' easing, the start
	// values are applied at once; t0 is taken before the start values were measured, as jQuery
	// does. stop() keeps the values reached so far and skips done.
	function animate(el, props, from, to, t0, duration, done) {
		var stopped = false;
		function frame(p) {
			var eased = 0.5 - Math.cos(p * Math.PI) / 2;
			for (var i = 0; i < props.length; i++) el.style[props[i]] = (to[i] - from[i]) * eased + from[i] + 'px';
		}
		function tick() {
			if (stopped) return;
			var p = Math.min(1, (performance.now() - t0) / duration);
			frame(p);
			if (p < 1) requestAnimationFrame(tick);
			else if (done) done();
		}
		frame(0);
		requestAnimationFrame(tick);
		return { stop: function () { stopped = true; } };
	}

	function initSidebar() {
		var side = document.getElementById('sidebar'), main = document.getElementById('main'),
			footer = document.getElementById('sidebar-footer'), nav = document.getElementById('main-nav');
		if (!side || !main) return;
		var navPadding = nav ? parseInt(getComputedStyle(nav).paddingBottom, 10) || 0 : 0;
		var anim = null;
		var toggles = document.querySelectorAll('a.mobilemenu');

		toggles.forEach(function (a) {
			asButton(a, 'Menu');
			a.setAttribute('aria-controls', 'sidebar');
		});

		// html.sb-open: only an open menu can be reached with the keyboard or a screen reader (see style.css)
		function setVisible(on) { document.documentElement.classList.toggle('sb-open', on); }
		function setExpanded(on) { toggles.forEach(function (a) { a.setAttribute('aria-expanded', String(on)); }); }

		function isIn() { return main.classList.contains('sideIn'); }

		// like jQuery's .stop(true).animate(): a running animation stops where it is
		function slideMain(left, right, done) {
			if (anim) anim.stop();
			var t0 = performance.now(), cs = getComputedStyle(main);
			anim = animate(main, ['left', 'right'], [px(cs, 'left'), px(cs, 'right')], [left, right], t0, DURATION, done);
		}

		function sideIn() {
			var w = contentWidth(side);
			setVisible(true);
			setExpanded(true);
			slideMain(w, -w, function () {
				if (winWidth() <= 600) main.style.display = 'none'; // sidebar covers the whole screen
			});
			main.classList.add('sideIn');
		}

		function sideOut() {
			if (winWidth() <= 600) main.style.display = 'block';
			setExpanded(false);
			slideMain(0, 0, function () { setVisible(false); });
			main.classList.remove('sideIn');
		}

		function setContentPadding() {
			if (nav && footer) nav.style.paddingBottom = navPadding + footer.offsetHeight + 'px';
		}

		function setMobileSide() {
			var w = winWidth();
			if (w < 600) {
				setContentWidth(side, w);
			} else {
				side.style.width = '';
				main.style.display = 'block';
			}
		}

		toggles.forEach(function (a) {
			a.addEventListener('click', function (e) {
				e.preventDefault();
				if (isIn()) sideOut(); else sideIn();
			});
		});

		document.querySelectorAll('.social-icons, #main-nav, #main').forEach(function (el) {
			el.addEventListener('click', function () {
				if (winWidth() <= 991 && isIn()) sideOut(); // the slide-in menu: same width as in style.css
			});
		});

		var lastWidth = winWidth();
		window.addEventListener('resized', function () {
			setContentPadding();
			// A change of height only (phone toolbars, the viewport settling after load) must not
			// reset the menu: that used to leave it open but marked as closed.
			var w = winWidth();
			if (w === lastWidth) return;
			lastWidth = w;
			if (anim) { anim.stop(); anim = null; }
			if (w > 991) {
				main.style.left = '250px';
				main.style.right = '0px';
				main.classList.add('sideIn');
			} else {
				main.style.left = '0px';
				main.style.right = '0px';
				main.style.display = 'block';
				main.classList.remove('sideIn');
				setVisible(false);
				setExpanded(false);
			}
			side.style.left = '0px';
			setMobileSide();
		});

		setContentPadding();
		setMobileSide();
	}

	// foldable sidebar (desktop): handle on the sidebar edge; shared state for all pages
	function initFold() {
		var side = document.getElementById('sidebar');
		var html = document.documentElement;
		var pl = isPolish();
		var T = pl ? { hide: 'Zwiń panel boczny', show: 'Pokaż panel boczny' } : { hide: 'Hide sidebar', show: 'Show sidebar' };
		var box = document.createElement('div');
		box.innerHTML = '<button type="button" class="sb-fold" id="sb-fold" aria-controls="sidebar">' +
			'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M8 1.5 3.5 6 8 10.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
		var fold = box.firstChild;
		if (side) side.after(fold);
		function isFolded() { return (' ' + html.className + ' ').indexOf(' sb-folded ') >= 0; }
		function notifyFrames() { // e.g. the natural-deduction app adjusts its own button
			document.querySelectorAll('iframe').forEach(function (f) {
				try { var w = f.contentWindow; if (w && w.ndSidebarState) w.ndSidebarState(isFolded()); } catch (e) {}
			});
		}
		function setFold(f, store) {
			if (f) html.classList.add('sb-folded'); else html.classList.remove('sb-folded'); // add() also tidies the class string
			fold.setAttribute('aria-expanded', String(!f));
			fold.setAttribute('title', f ? T.show : T.hide);
			fold.setAttribute('aria-label', f ? T.show : T.hide);
			if (store) { try { localStorage.setItem('sidebar-folded', f ? '1' : '0'); } catch (e) {} }
			notifyFrames();
		}
		window.ndToggleSidebar = function () { setFold(!isFolded(), true); };
		window.ndSidebarFolded = isFolded;
		fold.addEventListener('click', window.ndToggleSidebar);
		setFold(isFolded(), false);
		setTimeout(function () { html.classList.remove('sb-noanim'); }, 60);
		document.querySelectorAll('iframe').forEach(function (f) { f.addEventListener('load', notifyFrames); });
		window.addEventListener('resized', notifyFrames);
	}

	// Tooltips with Bootstrap 3's markup, classes and placement ('top'), so its CSS styles them:
	// shown on hover and keyboard focus, faded out and removed 150 ms after leaving.
	var TIP = '<div class="tooltip" role="tooltip"><div class="tooltip-arrow"></div><div class="tooltip-inner"></div></div>';

	function docOffset(el) { // jQuery's .offset()
		var r = el.getBoundingClientRect(), d = document.documentElement;
		return {
			top: r.top + (window.pageYOffset || d.scrollTop) - (d.clientTop || 0),
			left: r.left + (window.pageXOffset || d.scrollLeft) - (d.clientLeft || 0)
		};
	}

	// move an absolutely positioned element to a document offset (jQuery.offset.setOffset)
	function setOffset(el, o, round) {
		var cur = docOffset(el), cs = getComputedStyle(el);
		var top = o.top - cur.top + px(cs, 'top'), left = o.left - cur.left + px(cs, 'left');
		el.style.top = (round ? Math.round(top) : top) + 'px';
		el.style.left = (round ? Math.round(left) : left) + 'px';
	}

	function uid(prefix) {
		do prefix += ~~(Math.random() * 1000000);
		while (document.getElementById(prefix));
		return prefix;
	}

	function tooltip(el) {
		var tip = null, timer = null, hoverState = null, inState = { hover: false, focus: false };

		// the title moves to data-original-title, so the browser's own tooltip stays away
		if (el.getAttribute('title') || !el.hasAttribute('data-original-title')) {
			el.setAttribute('data-original-title', el.getAttribute('title') || '');
			el.setAttribute('title', '');
		}
		// an icon without text would lose its name together with the title
		if (!el.textContent.trim() && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.getAttribute('data-original-title'));

		function show() {
			var title = el.getAttribute('data-original-title');
			if (!title || !document.documentElement.contains(el)) return;
			if (!tip) {
				var box = document.createElement('div');
				box.innerHTML = TIP;
				tip = box.firstChild;
			}
			var id = uid('tooltip');
			tip.querySelector('.tooltip-inner').textContent = title;
			tip.classList.remove('fade', 'in', 'top', 'bottom', 'left', 'right');
			tip.setAttribute('id', id);
			el.setAttribute('aria-describedby', id);
			tip.classList.add('fade');
			tip.remove();
			tip.style.top = '0px';
			tip.style.left = '0px';
			tip.style.display = 'block';
			tip.classList.add('top');
			el.after(tip);

			// above the element, centred by the width measured at top/left 0 (Bootstrap's
			// getCalculatedOffset and applyPlacement, quirks included)
			var r = el.getBoundingClientRect(), pos = docOffset(el);
			var w = tip.offsetWidth, h = tip.offsetHeight, cs = getComputedStyle(tip);
			var mt = parseInt(cs.marginTop, 10), ml = parseInt(cs.marginLeft, 10);
			var o = { top: pos.top - h + (isNaN(mt) ? 0 : mt), left: pos.left + r.width / 2 - w / 2 + (isNaN(ml) ? 0 : ml) };
			setOffset(tip, o, true);
			tip.classList.add('in');
			var aw = tip.offsetWidth, ah = tip.offsetHeight;
			if (ah !== h) o.top = o.top + h - ah;
			var delta = 0, right = document.body.getBoundingClientRect().right; // keep it inside <body>
			if (o.left < 0) delta = -o.left;
			else if (o.left + aw > right) delta = document.documentElement.clientWidth - (o.left + aw);
			o.left += delta;
			setOffset(tip, o, false);
			var arrow = tip.querySelector('.tooltip-arrow');
			arrow.style.left = 50 * (1 - (2 * delta - w + aw) / tip.offsetWidth) + '%';
			arrow.style.top = '';

			clearTimeout(timer);
			timer = setTimeout(function () { hoverState = null; }, 150);
		}

		function hide() {
			hoverState = null;
			clearTimeout(timer);
			if (!tip) return;
			tip.classList.remove('in');
			timer = setTimeout(function () {
				tip.remove();
				el.removeAttribute('aria-describedby');
			}, 150);
		}

		function enter(e) {
			inState[e.type === 'focusin' ? 'focus' : 'hover'] = true;
			if ((tip && tip.classList.contains('in')) || hoverState === 'in') { hoverState = 'in'; return; }
			hoverState = 'in';
			show();
		}

		function leave(e) {
			inState[e.type === 'focusout' ? 'focus' : 'hover'] = false;
			if (inState.hover || inState.focus) return;
			hoverState = 'out';
			hide();
		}

		el.addEventListener('focusin', enter);
		el.addEventListener('focusout', leave);
		el.addEventListener('mouseenter', enter);
		el.addEventListener('mouseleave', leave);
	}

	// Expandable reference list (GML Navigator): a click on a reference slides its abstract
	// open or closed like jQuery's slideToggle(); a click during a slide waits for it to end.
	var SLIDE = ['height', 'paddingTop', 'marginTop', 'paddingBottom', 'marginBottom'];
	var pending = new WeakMap();

	function slide(el) {
		var t0 = performance.now(), st = el.style, hidden = getComputedStyle(el).display === 'none';
		var overflow = [st.overflow, st.overflowX, st.overflowY];
		var orig = SLIDE.map(function (p) { return st[p]; });
		st.overflow = 'hidden';
		if (hidden) {
			if (st.display === 'none') st.display = '';
			if (getComputedStyle(el).display === 'none') st.display = 'block';
		}
		var cs = getComputedStyle(el);
		var full = SLIDE.map(function (p, i) { return i ? px(cs, p) : cssHeight(el, cs); });
		var from = hidden ? [1, 0, 0, 0, 0] : full, to = hidden ? full : [0, 0, 0, 0, 0];
		animate(el, SLIDE, from, to, t0, DURATION, function () {
			st.overflow = overflow[0];
			st.overflowX = overflow[1];
			st.overflowY = overflow[2];
			if (!hidden) st.display = 'none';
			SLIDE.forEach(function (p, i) { st[p] = orig[i]; });
			var n = pending.get(el) - 1;
			if (n) { pending.set(el, n); slide(el); } else pending.delete(el);
		});
	}

	function slideToggle(el) {
		var n = pending.get(el) || 0;
		pending.set(el, n + 1);
		if (!n) slide(el);
	}

	function initRefs() {
		var grid = document.querySelector('div#pub-grid');
		if (!grid) return;
		grid.querySelectorAll('a.pubcollapse').forEach(function (a) { asButton(a, 'Abstract'); });
		grid.addEventListener('click', function (e) {
			var t = e.target, ref = t.closest && t.closest('div.pubmain');
			if (!ref || !grid.contains(ref)) return;
			if (t.closest('a.pubcollapse')) e.preventDefault(); // href="#": keep the address as it is
			var item = ref.closest('.item'), button = ref.querySelector('a.pubcollapse');
			if (item) item.querySelectorAll('div.pubdetails').forEach(slideToggle);
			if (button) button.setAttribute('aria-expanded', String(button.getAttribute('aria-expanded') !== 'true'));
		});
	}

	// light/dark switch at the top right of the sidebar
	function initTheme() {
		var html = document.documentElement, host = document.getElementById('sidebar-inner');
		if (!host) return;
		var pl = isPolish();
		var T = pl ? { label: 'Tryb ciemny', on: 'Włącz tryb ciemny', off: 'Włącz tryb jasny' }
			: { label: 'Dark mode', on: 'Switch to dark mode', off: 'Switch to light mode' };
		var box = document.createElement('div');
		box.innerHTML = '<button type="button" class="sb-theme" id="sb-theme">' +
			'<svg class="sb-theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>' +
			'<svg class="sb-theme-sun" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g></svg></button>';
		var btn = box.firstChild;
		btn.setAttribute('aria-label', T.label);
		host.insertBefore(btn, host.firstChild);
		function isDark() { return html.getAttribute('data-theme') === 'dark'; }
		function apply(dark) {
			if (dark) html.setAttribute('data-theme', 'dark'); else html.removeAttribute('data-theme');
			document.querySelectorAll('meta[name="theme-color"][data-theme-dark]').forEach(function (m) {
				m.setAttribute('media', dark ? 'all' : 'not all');
			});
			btn.setAttribute('aria-pressed', String(dark));
			btn.setAttribute('title', dark ? T.off : T.on);
		}
		btn.addEventListener('click', function () {
			var dark = !isDark();
			apply(dark);
			try { if (dark) localStorage.setItem('site-theme', 'dark'); else localStorage.removeItem('site-theme'); } catch (e) {}
		});
		window.addEventListener('storage', function (e) { // the choice made in another tab
			if (e.key === 'site-theme' || e.key === null) apply(e.newValue === 'dark');
		});
		window.addEventListener('pageshow', function (e) { // back/forward cache: the choice may have changed meanwhile
			if (!e.persisted) return;
			var dark = false;
			try { dark = localStorage.getItem('site-theme') === 'dark'; } catch (err) {}
			apply(dark);
		});
		apply(isDark());
	}

	// first stop of the Tab key: jumps over the menu to the page
	function initSkipLink() {
		var page = document.querySelector('#main .page');
		if (!page) return;
		var link = document.createElement('a');
		link.className = 'skip-link';
		link.href = '#main';
		link.textContent = isPolish() ? 'Przejdź do treści' : 'Skip to content';
		link.addEventListener('click', function (e) {
			e.preventDefault(); // the address may hold a filter or a proof (#journal, #d=…)
			page.setAttribute('tabindex', '-1');
			page.focus();
		});
		document.body.insertBefore(link, document.body.firstChild);
	}

	// the current year in the sidebar footer
	function initYear() {
		var el = document.getElementById('copyright');
		if (el) el.textContent = el.textContent.replace(/\d{4}/, new Date().getFullYear());
	}

	function init() {
		initSkipLink();
		initYear();
		initSidebar();
		initFold();
		initTheme();
		document.querySelectorAll('.tooltips').forEach(tooltip);
		initRefs();
	}

	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
