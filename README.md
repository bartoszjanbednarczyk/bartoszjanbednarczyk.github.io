# bartoszjanbednarczyk.github.io

Personal website: plain HTML, CSS and JavaScript, published by GitHub Pages from `main`. There is no build step and nothing to install; what is in the repository is what visitors get.

## Before a commit

```
node tools/check.js
```

It changes nothing and lists what does not agree: a sidebar that differs between pages, wrong counts, a paper missing from the CV, a broken local link, a stylesheet that changed without a new `?v=`. It also runs the tests of the Logika UWr app.

To see the site locally, run `python3 -m http.server` in this folder and open <http://localhost:8000>.

## Where things are

| Files | What |
|---|---|
| `index.html`, `aboutme.html`, `publications.html`, `students.html`, `teaching.html`, `contact.html`, `esslli2026.html`, `404.html` | pages |
| `mlnavigator.html`, `navigator/` | GML Complexity Navigator; the results are in `navigator/data.js` |
| `dedukcja.html`, `dedukcja/` | Logika UWr, a separate app in a frame ([its own README](dedukcja/README.md)) |
| `cv/cv.tex` | CV; build with `cd cv && xelatex cv && xelatex cv` |
| `slides/`, `others/`, `Teaching/` | PDFs, recordings, memes |

Every page loads `css/base.css`, `css/font-awesome.min.css`, `css/style.css`, `css/styles/default.css` and then its own files:

| Page | Stylesheets | Script |
|---|---|---|
| Publications | `listing.css`, `publications.css` | `js/listing.js` + a script in the page (themes, sorting, BibTeX) |
| Students | `listing.css`, `students.css` | `js/listing.js` + a script in the page (counting) |
| Home | `aboutme.css`, `home.css` | in the page |
| About me | `aboutme.css` | in the page |
| Contact | `aboutme.css`, `home.css`, `contact.css` | in the page |
| ESSLLI | `aboutme.css`, `esslli.css` | none |
| 404 | `aboutme.css` | none |
| Teaching | `teaching.css` | in the page |
| Navigator | `mlnavigator.css` | `navigator/*.js` |
| Logika UWr | `dedukcja.css` | in the page |

- `style.css`: sidebar, dark-mode tokens (`--dk-*`), tokens of the lists (`--n-*`) and the small drawings (`.pg`).
- `listing.css`: only what Publications and Students have in common. What differs is in the file of the page, so nothing has to be overridden.
- `aboutme.css`: also the shared layout of every page with class `am`.
- `js/custom.js` (every page): menu, folding sidebar, dark mode. `js/typography.js`: no single words on the last line.

## What to edit

**A new paper**
1. `publications.html`: a card (`<article class="pl-card pl-conf" id="pub-…" data-type data-themes>`), its drawing (`<use href="#pic-…">`), the BibTeX (`bib-…`), and the numbers on the filter and in the year heading.
2. `aboutme.html`: the number of publications in the band.
3. `cv/cv.tex`: a `\pub` entry with the same title; rebuild `cv.pdf`.
4. `index.html`: a news item and a row in Recent papers. A paper under submission is only here and in the CV (`\preprint`).

**A new thesis:** a card in `students.html`, the numbers there, the number of theses in `aboutme.html`, a `\student` row in the CV.

**A new role in Professional service:** a chip in `aboutme.html`, the number of the year, of the filter and of the band (the band leaves out the ongoing roles), and the CV.

**A new page or a change in the menu:** the sidebar is copied into every page; change all of them. A new page also needs a row in `sitemap.xml`.

**A changed css or js file:** give it a new `?v=` (the date) on every page that loads it.

**Any new colour** needs a dark-mode version: the rules are at the end of each stylesheet, under `html[data-theme="dark"]`.
