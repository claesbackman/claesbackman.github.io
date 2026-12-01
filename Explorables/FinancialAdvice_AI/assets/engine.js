/* Engine: decks, routing, gates, persistence, navigation, map.
   A deck is {id, title, slides:[{id, title, gate?, hint?, render(el, api)}]}.
   Decks register themselves with EX.deck(). The tree below is the map. */
(function () {
  'use strict';
  const KEY = 'oneadvisor.v1';
  const EX = (window.EX = { decks: {}, D: window.EXDATA });

  // The whole tree, built or not. x and y are percentages of the map canvas.
  EX.tree = [
    { id: 'trunk', title: 'The question', x: 14, y: 46 },
    { id: 'benchmark', title: 'Should it differ?', parent: 'trunk', x: 46, y: 9 },
    { id: 'questions', title: 'Other questions', parent: 'trunk', x: 46, y: 27 },
    { id: 'rule', title: 'The rule', parent: 'trunk', x: 46, y: 46 },
    { id: 'ask', title: 'What would it ask you?', parent: 'rule', x: 80, y: 37 },
    { id: 'age', title: 'The age rule', parent: 'rule', x: 80, y: 55 },
    { id: 'words', title: 'Words and numbers', parent: 'trunk', x: 46, y: 65 },
    { id: 'skeptic', title: "The skeptic's corner", parent: 'trunk', x: 46, y: 84 },
    { id: 'sandbox', title: 'Your own questions', parent: 'trunk', x: 14, y: 84 },
  ];

  /* ---------- state ---------- */
  const blank = () => ({ reached: {}, last: {}, done: {}, gates: {}, mem: {}, from: {} });
  let S = blank();
  try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
  EX.mem = (k, v) => { if (v === undefined) return S.mem[k]; S.mem[k] = v; save(); return v; };
  EX.reset = () => { S = blank(); save(); location.hash = ''; location.reload(); };
  EX.visited = (id) => S.reached[id] !== undefined;
  EX.finished = (id) => !!S.done[id];

  /* ---------- DOM helpers ---------- */
  function fill(e, attrs, kids) {
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.setAttribute('class', v);
      else if (k === 'html') e.innerHTML = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(3)) {
      if (c == null || c === false) continue;
      e.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return e;
  }
  EX.h = (tag, attrs, ...kids) => fill(document.createElement(tag), attrs, kids);
  EX.s = (tag, attrs, ...kids) => fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);
  const h = EX.h, $ = (id) => document.getElementById(id);

  /* ---------- registration ---------- */
  EX.deck = (d) => { EX.decks[d.id] = d; };
  const node = (id) => EX.tree.find((t) => t.id === id);
  /* counter-window numbers, in the order the crossroads offers them */
  const WIN = { rule: 1, benchmark: 2, words: 3, questions: 4, skeptic: 5, sandbox: 6, ask: 7, age: 8 };

  /* ---------- routing ---------- */
  let cur = { deck: null, idx: 0 };
  let cleanups = [];

  function parseHash() {
    const m = location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/);
    return m ? { deck: m[1], slide: m[2] } : { deck: 'trunk' };
  }

  EX.go = function (deckId, slide) {
    const d = EX.decks[deckId] || EX.decks.trunk;
    let idx;
    if (slide === undefined) {
      idx = S.done[d.id] ? d.slides.length - 1 : (S.last[d.id] || 0);
    } else if (typeof slide === 'number') {
      idx = slide;
    } else {
      idx = d.slides.findIndex((s) => s.id === slide);
      if (idx < 0) idx = 0;
    }
    // Nobody jumps past a gate they have not opened.
    idx = Math.max(0, Math.min(idx, furthest(d)));
    const target = '#/' + d.id + '/' + d.slides[idx].id;
    if (location.hash !== target) { location.hash = target; return; }
    show(d, idx);
  };

  function furthest(d) {
    let i = S.reached[d.id] || 0;
    // Walk forward through open gates so a reopened slide can be reached.
    while (i < d.slides.length - 1 && gateOpen(d, i) && i < (S.reached[d.id] || 0)) i++;
    return Math.max(i, S.reached[d.id] || 0);
  }
  const gateKey = (d, i) => d.id + '/' + d.slides[i].id;
  const gateOpen = (d, i) => !d.slides[i].gate || !!S.gates[gateKey(d, i)];

  function show(d, idx) {
    cleanups.forEach((f) => { try { f(); } catch (e) { /* ignore */ } });
    cleanups = [];
    cur = { deck: d.id, idx };
    S.reached[d.id] = Math.max(S.reached[d.id] || 0, idx);
    S.last[d.id] = idx;
    if (idx === d.slides.length - 1) S.done[d.id] = true;
    save();

    const slide = d.slides[idx];
    const stage = $('stage');
    stage.innerHTML = '';
    stage.scrollTop = 0;
    const el = h('section', { class: 'slide slide--' + d.id + ' slide--' + slide.id });
    stage.append(el);
    const api = {
      el, D: EX.D, mem: EX.mem, go: EX.go,
      isOpen: () => gateOpen(d, idx),
      open() {
        if (gateOpen(d, idx)) return;
        S.gates[gateKey(d, idx)] = true; save(); nav();
        $('next').classList.add('pulse');
        setTimeout(() => $('next').classList.remove('pulse'), 1400);
      },
      next: () => step(1),
      onCleanup: (f) => cleanups.push(f),
      door: (deckId, label, sub) => door(deckId, label, sub),
    };
    slide.render(el, api);
    nav();
    document.title = slide.title + ' · One Advisor for the Whole World?';
  }

  function door(deckId, label, sub) {
    const built = !!EX.decks[deckId];
    const seen = EX.finished(deckId) ? ' door--done' : EX.visited(deckId) ? ' door--seen' : '';
    return h('button', {
      class: 'door' + seen + (built ? '' : ' door--closed'),
      disabled: !built,
      onclick: () => {
        const n = node(deckId);
        if (n && n.parent === cur.deck) { S.from[deckId] = { deck: cur.deck, idx: cur.idx }; save(); }
        EX.go(deckId);
      },
    },
      EX.doorIcon ? EX.doorIcon(deckId) : null,
      h('span', { class: 'door-q' }, label),
      sub ? h('span', { class: 'door-sub' }, sub) : null,
      h('span', { class: 'door-go' },
        h('span', { class: 'door-no' }, 'Window ' + WIN[deckId]),
        built ? (EX.finished(deckId) ? 'open again →' : 'Open →') : 'Being built',
        EX.finished(deckId) ? h('span', { class: 'stamp stamp--s door-stamp' }, 'visited') : null));
  }

  function home(d) {
    const n = node(d.id);
    const f = S.from[d.id];
    if (f && n && f.deck === n.parent && EX.decks[f.deck]) return f;
    if (n && n.parent) {
      const p = EX.decks[n.parent];
      return { deck: p.id, idx: p.slides.length - 1 };
    }
    return null;
  }

  function step(dir) {
    const d = EX.decks[cur.deck];
    const i = cur.idx + dir;
    if (dir > 0 && !gateOpen(d, cur.idx)) return;
    if (i >= 0 && i < d.slides.length) { S.reached[d.id] = Math.max(S.reached[d.id] || 0, i); EX.go(d.id, i); return; }
    const back = home(d);
    if (back) EX.go(back.deck, back.idx);
  }

  function nav() {
    const d = EX.decks[cur.deck], idx = cur.idx, slide = d.slides[idx];
    const back = home(d);
    const first = idx === 0, last = idx === d.slides.length - 1;
    const prev = $('prev'), next = $('next'), hint = $('hint');

    prev.disabled = first && (!back || d.slides.length === 1);
    prev.textContent = first && back && d.slides.length > 1 ? '← ' + EX.decks[back.deck].title : '←';

    const open = gateOpen(d, idx);
    next.disabled = !open || (last && !back);
    next.hidden = last && !back;
    next.textContent = last && back ? 'Back to “' + EX.decks[back.deck].title + '” →' : 'Next →';
    hint.textContent = open ? '' : (slide.hint || '');

    const dots = $('dots');
    dots.innerHTML = '';
    const reach = S.reached[d.id] || 0;
    d.slides.forEach((s, i) => {
      dots.append(h('button', {
        class: 'dot' + (i === idx ? ' dot--cur' : '') + (i <= reach ? ' dot--seen' : ''),
        disabled: i > reach, title: s.title, 'aria-label': 'Slide ' + (i + 1) + ': ' + s.title,
        role: 'tab', 'aria-selected': i === idx ? 'true' : 'false',
        onclick: () => EX.go(d.id, i),
      }));
    });
    $('crumb').textContent = d.id === 'trunk' ? '' : d.title;
  }

  /* ---------- map ---------- */
  function drawMap() {
    const map = $('map');
    map.innerHTML = '';
    const canvas = h('div', { class: 'map-canvas' });
    const svg = EX.s('svg', { class: 'map-lines', viewBox: '0 0 100 100', preserveAspectRatio: 'none' });
    EX.tree.forEach((t) => {
      if (!t.parent) return;
      const p = node(t.parent);
      const mx = (p.x + t.x) / 2;
      svg.append(EX.s('path', {
        d: `M${p.x},${p.y} C${mx},${p.y} ${mx},${t.y} ${t.x},${t.y}`,
        class: 'map-line' + (EX.visited(t.id) ? ' map-line--seen' : ''),
      }));
    });
    canvas.append(svg);
    EX.tree.forEach((t) => {
      const d = EX.decks[t.id];
      const here = cur.deck === t.id;
      const reach = S.reached[t.id];
      const box = h('div', {
        class: 'map-node' + (here ? ' map-node--here' : '') + (d ? '' : ' map-node--closed') +
          (reach !== undefined ? ' map-node--seen' : ''),
        style: { left: t.x + '%', top: t.y + '%' },
      });
      box.append(h('button', {
        class: 'map-title', disabled: !d,
        onclick: () => { closeMap(); EX.go(t.id); },
      }, t.title, here ? h('span', { class: 'map-here' }, 'you are here') : null));
      box.append(h('span', { class: 'map-no', 'aria-hidden': 'true' }, WIN[t.id] ? 'No. ' + WIN[t.id] : 'Start'));
      if (d) {
        const row = h('div', { class: 'map-dots' });
        d.slides.forEach((s, i) => {
          const ok = reach !== undefined && i <= reach;
          row.append(h('button', {
            class: 'dot' + (ok ? ' dot--seen' : '') + (here && i === cur.idx ? ' dot--cur' : ''),
            disabled: !ok, title: s.title, 'aria-label': t.title + ', slide ' + (i + 1) + ': ' + s.title,
            onclick: () => { closeMap(); EX.go(t.id, i); },
          }));
        });
        box.append(row);
      } else {
        box.append(h('div', { class: 'map-note' }, 'being built'));
      }
      canvas.append(box);
    });
    map.append(
      h('div', { class: 'map-head' },
        h('h2', {}, 'The whole thing'),
        h('p', {}, 'Filled dots are slides you have seen. Click any of them, or any title, to go there.'),
        h('button', { class: 'map-close', onclick: closeMap, 'aria-label': 'Close map' }, 'Close ✕')),
      canvas,
      h('div', { class: 'map-foot' },
        h('button', { class: 'linkbtn', onclick: () => { if (confirm('Forget your progress and start over?')) EX.reset(); } }, 'Start over')));
  }
  function openMap() { drawMap(); $('map').hidden = false; document.body.classList.add('map-open'); $('map').querySelector('.map-close').focus(); }
  function closeMap() { $('map').hidden = true; document.body.classList.remove('map-open'); $('mapbtn').focus(); }
  function trapTab(e) {
    const f = [...$('map').querySelectorAll('button:not(:disabled)')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  EX.toggleMap = () => ($('map').hidden ? openMap() : closeMap());

  /* ---------- start ---------- */
  EX.start = function () {
    $('prev').onclick = () => step(-1);
    $('next').onclick = () => step(1);
    $('mapbtn').onclick = EX.toggleMap;
    $('home').onclick = () => EX.go('trunk', 0);
    window.addEventListener('hashchange', () => { const r = parseHash(); EX.go(r.deck, r.slide); });
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target.tagName || '').toLowerCase();
      if (e.key === 'Escape' && !$('map').hidden) { closeMap(); return; }
      if (e.key === 'Tab' && !$('map').hidden) { trapTab(e); return; }
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && $('stage').contains(e.target)) return;
      if (e.key === 'm' || e.key === 'M') { EX.toggleMap(); return; }
      if (!$('map').hidden) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    const r = parseHash();
    EX.go(r.deck, r.slide);
  };
})();
