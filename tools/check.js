#!/usr/bin/env node
/* Checks what is easy to forget when the site is edited by hand. Changes nothing.
 *
 *   node tools/check.js          everything below, a few seconds
 *
 * Needs only Node (no packages). Prints one line per problem; the exit code is 1 if there is any.
 * README.md says what to edit for a new paper, thesis or page.
 **************************************************/
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://bartoszjanbednarczyk.github.io/';

const problems = [];
const problem = (where, what) => problems.push(where + ': ' + what);
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const all = (text, regex) => [...text.matchAll(regex)];
const attr = (tag, name) => (new RegExp('\\s' + name + '="([^"]*)"').exec(tag) || [])[1];
const count = (text, regex) => all(text, regex).length;

const pages = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
const html = Object.fromEntries(pages.map(p => [p, read(p)]));
const markup = Object.fromEntries(pages.map(p => [p, // without scripts, styles and comments
	html[p].replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '')]));
const ids = Object.fromEntries(pages.map(p => [p, all(markup[p], /<[^>]*?\sid="([^"]+)"/g).map(m => m[1])]));

const checks = {
	'the sidebar is the same on every page'() {
		const sidebar = p => {
			const from = html[p].indexOf('<div id="sidebar">'), to = html[p].indexOf('<main');
			if (from < 0 || to < 0) return '';
			return html[p].slice(from, to).replace(/ class="currentmenu"| currentmenu(?=")/g, '').replace(/\s+/g, ' ').trim();
		};
		const model = sidebar('index.html');
		pages.forEach(p => { if (sidebar(p) !== model) problem(p, 'the sidebar differs from the one in index.html'); });
	},

	'css and js files: one ?v= everywhere, a new one after a change'() {
		const seen = {};
		pages.forEach(p => all(html[p], /(?:href|src)="((?:css|js|navigator)\/[^"?]+\.(?:css|js))(?:\?v=([^"]*))?"/g).forEach(([, file, v]) => {
			if (file.endsWith('.min.css')) return;
			if (!v) return problem(p, file + ' has no ?v=');
			((seen[file] = seen[file] || {})[v] = seen[file][v] || []).push(p);
		}));
		for (const file in seen) if (Object.keys(seen[file]).length > 1) {
			problem(file, 'different versions: ' + Object.entries(seen[file]).map(([v, p]) => v + ' in ' + p.join(', ')).join('; '));
		}
		// compared with the last commit
		const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' }, stdio: ['ignore', 'pipe', 'ignore'] });
		let changed;
		try { changed = git('diff', '--name-only', 'HEAD').split('\n'); } catch (e) { return; } // no git here
		changed.filter(file => seen[file]).forEach(file => {
			for (const v in seen[file]) seen[file][v].forEach(p => {
				let before = '';
				try { before = git('show', 'HEAD:' + p); } catch (e) { return; }
				if (before.includes('"' + file + '?v=' + v + '"')) problem(p, file + ' has changed since the last commit, but it still has ?v=' + v);
			});
		});
	},

	'links to files and places on the site lead somewhere'() {
		const exists = file => { // letter case matters on GitHub Pages, not on a Mac
			let dir = ROOT;
			return file.split('/').filter(Boolean).every(part => {
				const ok = fs.existsSync(dir) && fs.statSync(dir).isDirectory() && fs.readdirSync(dir).includes(part);
				dir = path.join(dir, part);
				return ok;
			});
		};
		pages.forEach(p => new Set(all(html[p].replace(/<!--[\s\S]*?-->/g, ''), /\s(?:href|src|data-full)="([^"]*)"/g).map(m => m[1])).forEach(link => {
			if (link.startsWith(SITE)) link = link.slice(SITE.length) || 'index.html';
			if (/^(?:[a-z]+:|\/\/)/i.test(link) || link === '#' || link === '') return;
			const [target, hash] = link.replace(/&amp;/g, '&').split('#'), file = decodeURIComponent(target.split('?')[0]);
			if (file && !exists(file)) return problem(p, 'no such file: ' + file);
			const page = file || p;
			if (hash && ids[page] && !ids[page].includes(hash) && !filters(page).includes(hash) && page !== 'dedukcja.html') problem(p, 'no such place: ' + link);
		}));
	},

	'ids are not repeated'() {
		pages.forEach(p => new Set(ids[p].filter((id, i) => ids[p].indexOf(id) !== i)).forEach(id => problem(p, 'id="' + id + '" is used twice')));
	},

	'publications and students: every card is complete, the numbers agree'() {
		['publications.html', 'students.html'].forEach(p => {
			const cards = cardsOf(p);
			cards.forEach(card => {
				const name = '“' + title(card) + '”', type = attr(card, 'data-type');
				if (!filters(p).includes(type)) problem(p, name + ' has data-type="' + type + '", which is not one of the filters');
				const pic = (/<use href="#([^"]+)"/.exec(card) || [])[1];
				if (!pic || !ids[p].includes(pic)) problem(p, name + ' has no drawing');
				all(card, /aria-controls="([^"]+)"/g).forEach(m => { if (!ids[p].includes(m[1])) problem(p, name + ': no element with id="' + m[1] + '"'); });
				if (p !== 'publications.html') return;
				if (!attr(card, 'id')) problem(p, name + ' has no id');
				const themes = all(html[p], /class="th-card"[^>]*data-theme="([^"]+)"/g).map(m => m[1]);
				(attr(card, 'data-themes') || '?').split(' ').forEach(t => { if (!themes.includes(t)) problem(p, name + ' has data-themes with “' + t + '”'); });
				const bib = (/data-i="([^"]+)"/.exec(card) || [])[1];
				if (!bib || !ids[p].includes('bib-' + bib)) problem(p, name + ' has no BibTeX');
			});
			all(markup[p], /<button class="pl-chip"[^>]*data-f="([^"]+)"[^>]*>[\s\S]*?<span class="pl-n">(\d+)<\/span>/g).forEach(([, type, n]) => {
				const real = cards.filter(card => type === 'all' || attr(card, 'data-type') === type).length;
				if (+n !== real) problem(p, 'the filter “' + type + '” says ' + n + ', the list has ' + real);
			});
			markup[p].split(/(?=<[a-z]+[^>]*class="pl-year")/).slice(1).forEach(block => {
				const year = attr(block, 'data-year'), real = count(block, CARD) - count(block, /<article[^>]*data-internship/g);
				const said = +(/class="pl-yc">(\d+)</.exec(block) || [])[1];
				if (said !== real) problem(p, 'the heading of ' + year + ' says ' + said + ', the year has ' + real);
			});
		});
	},

	'about me: the numbers band agrees with the lists'() {
		const p = 'aboutme.html', text = markup[p];
		const band = all(text, /<b data-count="(\d+)">(\d+)<\/b><span>([^<]*)<\/span>/g);
		band.forEach(([, a, b, what]) => { if (a !== b) problem(p, what + ': data-count is ' + a + ', the text is ' + b); });
		const says = (word, real) => {
			const row = band.find(m => m[3].includes(word));
			if (!row) problem(p, 'no “' + word + '” in the numbers band');
			else if (+row[1] !== real) problem(p, 'the band says ' + row[1] + ' ' + row[3].replace('&amp;', '&') + ', the list has ' + real);
		};
		says('publications', cardsOf('publications.html').length);
		says('theses', cardsOf('students.html').filter(card => !/^<[^>]*data-internship/.test(card)).length);
		says('awards', count(text, /<article class="am-award[ "]/g));
		let roles = 0;
		text.split('class="am-svc-label">').slice(1).forEach(block => {
			const [, label, n] = /^([^<]*)<span>(\d+)/.exec(block), real = count(block, /<li class="am-chip /g);
			if (+n !== real) problem(p, label + ' says ' + n + ' roles, the list has ' + real);
			if (label !== 'Ongoing') roles += real; // the band leaves out the ongoing roles
		});
		says('roles', roles);
		all(text, /data-role="([a-z]+)"[^>]*>[\s\S]*?<b>(\d+)<\/b>/g).forEach(([, role, n]) => {
			const real = count(text, new RegExp('<li class="am-chip am-r-' + role + '"', 'g'));
			if (+n !== real) problem(p, 'the filter “' + role + '” says ' + n + ', the list has ' + real);
		});
	},

	'the CV has the same papers as publications.html'() {
		const cv = read('cv/cv.tex').replace(/(^|[^\\])%.*$/gm, '$1');
		const plain = s => s.replace(/<[^>]+>/g, '').replace(/&#8288;|\u2060/g, '').replace(/&nbsp;|~/g, ' ').replace(/&amp;/g, '&')
			.replace(/\\"\{?u\}?/g, 'ü').replace(/\\[a-zA-Z]+\*?/g, '').normalize('NFKD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
		const entries = all(cv, /\\pub(?:\[(?:\{[^{}]*\}|[^\]{}])*\])?\{([CJW])\}\{[^{}]*\}\{\d+\}\{((?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*)\}/g).map(m => ({ type: m[1], title: plain(m[2]) }));
		const names = { conf: 'C', journal: 'J', workshop: 'W' };
		for (const type in names) {
			const cards = cardsOf('publications.html').filter(card => attr(card, 'data-type') === type), rest = entries.filter(e => e.type === names[type]).map(e => e.title);
			cards.forEach(card => {
				const t = plain(title(card)).replace(/extendedabstract$/, ''), i = rest.findIndex(x => x.replace(/extendedabstract$/, '') === t);
				if (i < 0) problem('cv/cv.tex', 'no ' + type + ' entry “' + title(card) + '”'); else rest.splice(i, 1);
			});
			if (rest.length) problem('publications.html', rest.length + ' ' + type + ' entry in the CV has no card: ' + rest.join(', '));
		}
	},

	'sitemap: every page is there, with a real date'() {
		const map = read('sitemap.xml'), hidden = ['404.html'];
		pages.filter(p => !hidden.includes(p)).forEach(p => {
			const row = new RegExp('<loc>' + SITE.replace(/\./g, '\\.') + (p === 'index.html' ? '' : p.replace('.', '\\.')) + '</loc><lastmod>(\\d{4}-\\d\\d-\\d\\d)</lastmod>').exec(map);
			if (!row) problem('sitemap.xml', p + ' is missing or has no lastmod');
			else if (new Date(row[1]) > new Date()) problem('sitemap.xml', p + ' has a date in the future: ' + row[1]);
		});
	},

	'css variables are defined, scripts have no syntax errors'() {
		const styles = ['css', 'css/styles'].flatMap(dir => fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.css')).map(f => dir + '/' + f));
		pages.forEach(p => {
			const own = styles.filter(f => html[p].includes('"' + f)).map(f => [f, read(f)]).concat([[p, html[p]]]);
			const defined = new Set(own.flatMap(([, text]) => all(text, /(--[\w-]+)\s*:/g).map(m => m[1])));
			own.forEach(([f, text]) => all(text, /var\((--[\w-]+)\)/g).forEach(m => { if (!defined.has(m[1])) problem(p, f + ' uses ' + m[1] + ', which no stylesheet of this page defines'); }));
			all(html[p], /<script(?![^>]*\s(?:src|type="application))[^>]*>([\s\S]*?)<\/script>/g).forEach(m => compile(m[1], p));
		});
		['js', 'navigator'].forEach(dir => fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.js')).forEach(f => compile(read(dir + '/' + f), dir + '/' + f)));
	},

	'Logika UWr: the tests of the app pass'() {
		const dir = 'dedukcja/tests';
		fs.readdirSync(path.join(ROOT, dir)).filter(f => f.endsWith('.test.js')).forEach(f => {
			try { execFileSync(process.execPath, [path.join(ROOT, dir, f)], { stdio: 'pipe' }); } catch (e) { problem(dir + '/' + f, 'failed; run it with node to see why'); }
		});
	}
};

const CARD = /<article class="pl-card[ "]/g;
function cardsOf(page) { return markup[page].split(/(?=<article class="pl-card[ "])/).slice(1).map(card => card.slice(0, card.indexOf('</article>'))); }
function title(card) { return ((/class="pl-title"[^>]*>([\s\S]*?)<\/h\d>/.exec(card) || [])[1] || '?').replace(/<[^>]+>/g, '').replace(/&#8288;/g, '').trim(); }
function filters(page) { return all(markup[page], /class="pl-chip"[^>]*data-f="([^"]+)"/g).map(m => m[1]); }
function compile(code, where) { try { new vm.Script(code); } catch (e) { problem(where, e.message); } }

for (const name in checks) {
	const before = problems.length;
	try { checks[name](); } catch (e) { problem('tools/check.js', 'this check broke: ' + e.message); }
	console.log((problems.length === before ? '✓ ' : '✗ ') + name);
	problems.slice(before).forEach(p => console.log('    ' + p));
}
console.log(problems.length ? '\n' + problems.length + (problems.length === 1 ? ' problem' : ' problems') : '\nEverything agrees.');
process.exitCode = problems.length ? 1 : 0;
