/* The filtered lists on publications.html and students.html: type chips, search, abstracts.
 * Markup: css/listing.css. Each page calls initListing(options) at the end of its <body>
 * and keeps there only what the other page does not have.
 **************************************************/
/* options (all but countYear are optional):
 *   countYear(year, cards)  writes the number of visible cards into the heading of a year
 *   matches(card)           an extra condition, besides the chosen type and the search
 *   onApply()               runs after every change of the list
 *   onReset()               runs when the visitor clears the filters
 * returns { cards, years, apply, clear }; the page calls apply() once when it is ready.
 *   clear() switches every filter off without redrawing the list
 */
function initListing(options) {
	'use strict';

	function all(selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }

	var page = document.querySelector('.pl-page');
	var cards = all('.pl-card'), years = all('.pl-year'), chips = all('.pl-chip');
	var search = document.getElementById('pl-q'), empty = document.getElementById('pl-empty');

	// plain lower-case ASCII where possible: "Kieroński" = "kieronski", "FO²" = "fo2", any dash = "-"
	function fold(s) {
		return s.replace(/[\u00ad\u2060]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
			.replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[‘’]/g, "'").replace(/\s+/g, ' ');
	}

	// the search looks through everything written on a card, its abstract and its year
	var texts = new Map(cards.map(function (card) {
		var parts = all('.pl-body, .pl-abstract p', card).map(function (el) { return el.textContent; });
		return [card, fold(parts.concat(card.closest('.pl-year').getAttribute('data-year')).join(' '))];
	}));

	// the address keeps the chosen type, e.g. publications.html#journal or students.html#msc
	var types = chips.map(function (chip) { return chip.getAttribute('data-f'); });
	var hash = location.hash.replace('#', '');
	var filter = types.indexOf(hash) > -1 ? hash : 'all';

	function setFilter(type) {
		filter = type;
		if (history.replaceState) history.replaceState(null, '', type === 'all' ? location.pathname : '#' + type);
	}

	function apply() {
		var terms = fold(search.value.trim()).split(/\s+/).filter(Boolean);
		cards.forEach(function (card) {
			var ok = (filter === 'all' || card.getAttribute('data-type') === filter) &&
				(!options.matches || options.matches(card)) &&
				terms.every(function (term) { return texts.get(card).indexOf(term) > -1; });
			card.classList.toggle('pl-hide', !ok);
		});
		years.forEach(function (year) {
			var visible = all('.pl-card:not(.pl-hide)', year);
			year.classList.toggle('pl-hide', !visible.length);
			options.countYear(year, visible);
		});
		empty.style.display = document.querySelector('.pl-card:not(.pl-hide)') ? 'none' : 'block';
		chips.forEach(function (chip) { chip.setAttribute('aria-pressed', chip.getAttribute('data-f') === filter); });
		if (options.onApply) options.onApply();
	}

	function clear() { // every filter off; the caller applies it
		search.value = '';
		setFilter('all');
		if (options.onReset) options.onReset();
	}

	chips.forEach(function (chip) {
		chip.addEventListener('click', function () { setFilter(chip.getAttribute('data-f')); apply(); });
	});
	search.addEventListener('input', apply);
	document.getElementById('pl-reset').addEventListener('click', function () { clear(); apply(); });
	document.addEventListener('keydown', function (e) { // "/" goes to the search, Escape clears it
		var active = document.activeElement;
		if (e.key === '/' && !(active && /INPUT|TEXTAREA/.test(active.tagName))) { e.preventDefault(); search.focus(); }
		if (e.key === 'Escape' && active === search) { search.value = ''; apply(); search.blur(); }
	});

	// abstracts: the button or a click on the text of the card
	function toggleAbstract(card) {
		var button = card.querySelector('.pl-abs-btn');
		if (!button) return;
		var open = button.getAttribute('aria-expanded') !== 'true';
		button.setAttribute('aria-expanded', open);
		button.querySelector('span').textContent = open ? 'Hide' : 'Abstract';
		document.getElementById(button.getAttribute('aria-controls')).classList.toggle('pl-open', open);
	}
	cards.forEach(function (card) {
		var button = card.querySelector('.pl-abs-btn'), body = card.querySelector('.pl-body');
		if (!button) return;
		button.addEventListener('click', function () { toggleAbstract(card); });
		body.style.cursor = 'pointer';
		body.addEventListener('click', function () {
			if (window.getSelection && String(window.getSelection())) return; // allow selecting text
			toggleAbstract(card);
		});
	});

	// shadow line under the filter bar once it sticks (.page is the scroll container)
	if ('IntersectionObserver' in window) {
		var bar = document.getElementById('pl-toolbar');
		new IntersectionObserver(function (entries) { bar.classList.toggle('pl-stuck', !entries[0].isIntersecting); },
			{ root: page, threshold: 0 }).observe(document.getElementById('pl-sentinel'));
	}

	return { cards: cards, years: years, apply: apply, clear: clear };
}
