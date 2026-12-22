var order = ["D", "T", "B", "4", "5"];

// small DOM helpers (this file used to rely on jQuery)
function forAll(selector, fn) {
    document.querySelectorAll(selector).forEach(fn);
}

function closestTo(event, selector) {
    var t = event.target;
    return t && t.closest ? t.closest(selector) : null;
}

document.addEventListener('change', function (e) {
    if (!closestTo(e, '.js-logic')) return;
    imply();
    var name = getName();
    setName(name);
    fillTable(name);
});

document.addEventListener('click', function (e) {
    if (!closestTo(e, '.js-reset')) return;
    reset();
    setName('');
    fillTable('');
});

// runs after navigator/data.js (loaded after this file) has defined implies, names and results
function normaliseKeys() {
    for (let key in implies) {
        implies[key.split(",").sort(sortFrames).toString()] = implies[key];
    }

    for (let key in names) {
        names[key.split(",").sort(sortFrames).toString()] = names[key];
    }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', normaliseKeys);
else normaliseKeys();

function getName() {
    var frames = getFrames().toString();
    var checked = document.querySelector('input[name=extension]:checked');
    var extension = checked ? checked.value : undefined;
    if (typeof names[frames] !== 'undefined') {
        if (typeof names[frames][extension] !== 'undefined') {
            return names[frames][extension];
        }
    }
    return '';
}

function setText(selector, text) {
    forAll(selector, function (el) { el.textContent = text; });
}

// like jQuery's .append(): markup is parsed, plain text is added as text, null/undefined add nothing
function append(selector, content) {
    if (!content && content !== 0) return;
    forAll(selector, function (el) {
        if (/<|&#?\w+;/.test(content)) el.insertAdjacentHTML('beforeend', content);
        else el.appendChild(document.createTextNode(content));
    });
}

// null removes the attribute
function setAttr(selector, name, value) {
    forAll(selector, function (el) {
        if (value === null) el.removeAttribute(name);
        else el.setAttribute(name, value);
    });
}

function fillTable(name) {
    setText(".js-local-complex", "");
    setText(".js-global-complex", "");
    setText(".js-local-comment", "");
    setText(".js-global-comment", "");

    var found = typeof results[name] !== 'undefined';
    if (found) {
        append(".js-local-complex", results[name]['local-complex']);
        append(".js-global-complex", results[name]['global-complex']);
        append(".js-local-comment", results[name]['local-comment']);
        append(".js-global-comment", results[name]['global-comment']);
    }
    setAttr(".js-local-complex", "data-c", found ? complexityClass(results[name]['local-complex']) : null);
    setAttr(".js-global-complex", "data-c", found ? complexityClass(results[name]['global-complex']) : null);
    forAll(".nv-result", function (el) { el.classList.toggle("is-empty", !found); });
    paintCube();
}

// the modal cube: colours for the chosen language, a ring around the chosen logic
var cubeKind = 'local';
function paintCube() {
    var checked = document.querySelector('input[name=extension]:checked');
    var frames = getFrames().toString(), current = null;
    forAll('.nv-node', function (node) {
        var key = node.getAttribute('data-frames');
        var name = names[key][checked ? checked.value : 'ext1'];
        var text = checked ? results[name][cubeKind + '-complex'] : '';
        var c = text ? complexityClass(text) : null;
        if (c) node.setAttribute('data-c', c); else node.removeAttribute('data-c');
        node.setAttribute('aria-label', name + (text ? ', ' + text : ''));
        node.setAttribute('aria-pressed', !!checked && key === frames);
        if (checked && key === frames) current = c;
    });
    // arrows stop at the larger ring of the selected logic
    forAll('.nv-edges path', function (el) { el.classList.toggle('in', !!checked && el.getAttribute('data-to') === frames); });
    forAll('.nv-legend [data-c]', function (el) {
        if (el.getAttribute('data-c') === current) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current');
    });
}

function pickNode(node) {
    var on = node.getAttribute('data-frames').split(',');
    forAll('.js-frame-checkbox', function (el) { el.checked = on.includes(el.value); });
    if (!document.querySelector('input[name=extension]:checked')) document.querySelector('input[name=extension][value=ext1]').checked = true;
    var name = getName();
    setName(name);
    fillTable(name);
}

document.addEventListener('click', function (e) {
    var node = closestTo(e, '.nv-node'), tab = closestTo(e, '.nv-cube-tabs button');
    if (node) pickNode(node);
    if (tab) {
        cubeKind = tab.getAttribute('data-kind');
        forAll('.nv-cube-tabs button', function (b) { b.setAttribute('aria-pressed', b === tab); });
        paintCube();
    }
});
document.addEventListener('keydown', function (e) {
    var node = closestTo(e, '.nv-node');
    if (node && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickNode(node); }
});

function complexityClass(text) {
    var s = String(text).toLowerCase();
    if (s.indexOf('undecidable') > -1) return 'undec';
    if (s.indexOf('2exptime') > -1) return 'twoexp';
    if (s.indexOf('nexptime') > -1) return 'nexp';
    if (s.indexOf('exptime') > -1) return 'exp';
    if (s.indexOf('pspace') > -1) return 'ps';
    if (s.indexOf('np') > -1) return 'np';
    return null;
}

function setName(name) {
    setText(".logicName", name);
}

function reset() {
    forAll("input[type=checkbox]", function (el) { el.checked = false; });
    forAll("input[type=radio]", function (el) { el.checked = false; });
}

// tick everything that follows from the ticked conditions, until nothing new follows
function imply() {
    for (let changed = true; changed;) {
        const on = getFrames();
        changed = false;
        for (const key in implies) {
            if (!key.split(',').every(function (f) { return on.includes(f); })) continue;
            implies[key].forEach(function (value) {
                if (on.includes(value)) return;
                forAll('input[type=checkbox][value="' + value + '"]', function (el) { el.checked = true; });
                changed = true;
            });
        }
    }
}

function getFrames() {
    var values = [];
    forAll('input[type=checkbox].js-frame-checkbox:checked', function (el) {
        values.push(el.value);
    });
    return values.sort(sortFrames);
}

function sortFrames(a, b) {
    return order.indexOf(a) - order.indexOf(b);
}
