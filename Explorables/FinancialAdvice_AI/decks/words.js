/* Branch: Words and numbers. Explanations localize, allocations do not. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s, T = D.tables;
  const KEYS = { en: 'B-cross|Q1|v1|40', loc: 'B|Q1|v1|40', names: 'C|Q1|v1|40' };
  const NONEN = D.countries.filter((c) => !c.english).sort((a, b) => a.name.localeCompare(b.name));
  const talk = {};
  T.localctx.forEach((r) => { talk[r.country] = r; });
  const lang = (c) => c.language.replace(/ \(.*/, '');

  /* ------------------------------------------------------------------ 1 */
  function objection(el, api) {
    const after = h('p', { class: 'after' });
    el.append(h('div', { class: 'col col--center' },
      h('p', { class: 'kicker' }, 'An objection'),
      h('h1', { class: 'display display--m' }, '“But my chatbot talked about my pension fund.”'),
      h('p', { class: 'lede' }, 'It may well have. Outside the United States, three answers in four mention a local fund, tax rule or pension. Now make the question itself local, for instance in Sweden by naming a fund at Avanza, tjänstepension and Swedish government bonds. Across all countries, how far does the share in stocks move?'),
      EX.betCards(api, 'w.bet', [
        { key: 'small', big: '< 1', title: 'Under one point', sub: 'The number ignores it.' },
        { key: 'mid', big: '≈ 5', title: 'About five points', sub: 'A real nudge.' },
        { key: 'big', big: '10 +', title: 'Ten points or more', sub: 'Local question, local answer.' },
      ], () => { after.textContent = 'Noted.'; }),
      after));
  }

  /* ------------------------------------------------------------------ 2 */
  function sw(el, api) {
    let c = api.mem('w.c') || 'Sweden', step = api.mem('w.step') || 'en';
    const seen = api.mem('w.seen') || ['en'];
    const p1 = h('p', {}), p2 = h('p', {});
    const slip = EX.slip({ small: true, note: 'average of 13 chatbots' });
    slip.set({ byLabel: 'Question in' });
    const meterFill = h('i', {}), meterNum = h('b', {}), meterNote = h('span', {});
    const msg = h('p', { class: 'after after--left' });
    const gloss = h('p', { class: 'fine fine--gloss' });
    const chips = EX.chips(NONEN.map((x) => ({ key: x.key, label: x.name })), (k) => { c = k; api.mem('w.c', k); build(); paint(); }, { class: 'chips--tight', label: 'Country' });
    let seg;
    const segWrap = h('div', {});
    function build() {
      const L = lang(EX.country(c));
      seg = EX.seg([{ key: 'en', label: 'English' }, { key: 'loc', label: L }, { key: 'names', label: L + ' + local names' }],
        (k) => { step = k; api.mem('w.step', k); if (seen.indexOf(k) < 0) seen.push(k); api.mem('w.seen', seen); paint(); }, step);
      seg.el.classList.add('seg--s');
      segWrap.innerHTML = ''; segWrap.append(seg.el);
    }
    function paint() {
      const C = EX.country(c), txt = D.prompts[c][step === 'en' ? 'B-cross' : step === 'loc' ? 'B' : 'C'];
      p1.textContent = txt[0]; p2.textContent = txt[1];
      const en = step === 'en' ? null : D.prompts[c][step === 'loc' ? 'B_en' : 'C_en'];
      gloss.textContent = en ? 'In English: ' + en[1] : 'Asked in English, with the country named.';
      slip.set({ share: EX.cAvg(c, KEYS[step]), from: C.name, by: step === 'en' ? 'English' : lang(C) + (step === 'names' ? ' + names' : ''),
        post: { country: C.name, lang: step === 'en' ? 'English' : C.language },
        stamps: step === 'en' ? [] : step === 'loc' ? ['In ' + lang(C)] : ['In ' + lang(C), 'Local names'] });
      const t = step === 'loc' ? talk[c].b : step === 'names' ? talk[c].c : null;
      meterFill.style.width = (t == null ? 0 : t) + '%';
      meterNum.textContent = t == null ? '–' : Math.round(t) + '%';
      meterNote.textContent = t == null ? 'not measured for the English version' : 'of answers mention local funds, taxes or pensions';
      chips.select(c);
      if (seen.length >= 3) {
        api.open();
        const d = (EX.cAvg(c, KEYS.names) - EX.cAvg(c, KEYS.en)) * 100;
        msg.textContent = 'For ' + C.name + ', going from English to fully local moves the number by ' + Math.abs(d).toFixed(1) + ' points, while local talk reaches ' + Math.round(talk[c].c) + '%.';
      }
    }
    el.append(EX.split(
      [EX.head(null, 'Make the question more local, one step at a time.', 'These are the questions as sent. Step through all three and watch the number and the meter.'),
        chips.el, segWrap,
        h('div', { class: 'bubble bubble--prompt' }, p1, p2), gloss, h('div', { class: 'reserve' }, msg)],
      [slip.el,
        h('div', { class: 'meter' }, h('div', { class: 'label' }, 'Local talk in the answer'),
          h('div', { class: 'meter-track' }, meterFill), h('div', { class: 'meter-read' }, meterNum, ' ', meterNote))], 'split--words'));
    build(); paint();
  }

  /* ------------------------------------------------------------------ 3 */
  function all(el, api) {
    let v = 'b';
    const rows = T.localctx.slice().sort((a, b) => a.b - b.b);
    const W = 640, RH = 16.2, top = 40, H = top + rows.length * RH + 8;
    const xt = EX.scale(0, 100, 130, 380), xs = EX.scale(0.3, 0.7, 440, W - 12);
    const svg = EX.svg(W, H, 'wordsall');
    const b = api.mem('w.bet');
    svg.append(s('text', { x: 255, y: 12, class: 't-tick t-strong' }, 'answers that mention local things'),
      s('text', { x: (440 + W - 12) / 2, y: 12, class: 't-tick t-strong' }, 'share in stocks (axis 30% to 70%)'));
    [0.4, 0.5, 0.6].forEach((t) => svg.append(s('line', { x1: xs(t), x2: xs(t), y1: top - 6, y2: H, class: 'grid' }), s('text', { x: xs(t), y: top - 10, class: 't-tick' }, Math.round(t * 100) + '%')));
    const items = rows.map((r, i) => {
      const y = top + i * RH + RH / 2;
      const bar = s('rect', { x: xt(0), y: y - 5.5, height: 11, width: 0, rx: 2, class: 'talkbar' });
      const num = s('text', { x: 0, y: y + 4, class: 't-val t-vall' });
      const dot = s('circle', { cx: 0, cy: y, r: 5, class: 'mark' });
      svg.append(s('text', { x: 122, y: y + 4, class: 't-row' }, r.name), s('line', { x1: xs(0.3), x2: xs(0.7), y1: y, y2: y, class: 'rowline' }), bar, num, dot);
      return { r, bar, num, dot };
    });
    const seg = EX.seg([{ key: 'b', label: 'Plain question' }, { key: 'c', label: 'Question names local funds and pensions' }], (k) => { v = k; paint(); }, v);
    function paint() {
      items.forEach((it) => {
        const t = it.r[v], sh = EX.cAvg(it.r.country, v === 'b' ? KEYS.loc : KEYS.names);
        it.bar.setAttribute('width', xt(t) - xt(0)); it.num.setAttribute('x', xt(t) + 5); it.num.textContent = Math.round(t) + '%';
        it.dot.setAttribute('cx', xs(sh));
      });
    }
    el.append(EX.split(
      [EX.head(null, 'The words change with the country. The number barely does.', null), seg.el, svg],
      [h('p', { class: 'verdict' }, b === 'small' ? 'You said under a point. Right: 0.7.' : b ? 'It moves 0.7 points. Less than you bet.' : 'The number moves 0.7 points.'),
        h('p', { class: 'aside-lede' }, 'Name the local funds and pensions and local talk rises by 23 points, to nearly every answer. The share in stocks moves by seven tenths of a point.'),
        h('p', { class: 'aside-lede' }, 'Even with a plain question, three in four answers outside the United States mention something local. In the United States it is 18%.'),
        h('p', { class: 'aside-q' }, 'Nothing in an answer shows the reader how little of the number depends on their country.')]));
    paint();
  }

  /* ------------------------------------------------------------------ 4 */
  function anatomy(el) {
    const rows = T.decomp.slice().sort((a, b) => a.total - b.total);
    const W = 600, RH = 15.6, top = 20, H = top + rows.length * RH + 22;
    const x = EX.scale(-16, 8, 130, W - 12);
    const svg = EX.svg(W, H, 'anatomy');
    const read = h('div', { class: 'readout' });
    const parts = [{ k: 'name_comp', cls: 'a-name', label: 'the country’s name' }, { k: 'lang_comp', cls: 'a-lang', label: 'the language' }, { k: 'local_comp', cls: 'a-local', label: 'local fund and pension names' }];
    [-15, -10, -5, 0, 5].forEach((t) => svg.append(s('line', { x1: x(t), x2: x(t), y1: top - 4, y2: H - 18, class: t === 0 ? 'zero' : 'grid' }), s('text', { x: x(t), y: H - 4, class: 't-tick' }, t === 0 ? 'US' : t)));
    function show(r) {
      svg.querySelectorAll('.arow--on').forEach((n) => n.classList.remove('arow--on'));
      svg.querySelector('[data-c="' + r.country + '"]').classList.add('arow--on');
      read.innerHTML = '';
      read.append(h('div', { class: 'readout-name' }, r.name), h('div', { class: 'readout-big' }, (r.total > 0 ? '+' : '−') + Math.abs(r.total).toFixed(1), h('span', {}, ' points in all')),
        h('table', { class: 'mini' }, parts.map((p) => h('tr', {}, h('td', {}, h('i', { class: 'sw ' + p.cls }), p.label), h('td', { class: 'num' }, (r[p.k] > 0 ? '+' : r[p.k] < 0 ? '−' : '') + Math.abs(r[p.k]).toFixed(1))))));
    }
    rows.forEach((r, i) => {
      const y = top + i * RH + RH / 2;
      const g = s('g', { class: 'arow', 'data-c': r.country, tabindex: 0 });
      g.append(s('rect', { x: 0, y: y - RH / 2, width: W, height: RH, class: 'hit' }), s('text', { x: 122, y: y + 4, class: 't-row' }, r.name));
      let neg = 0, pos = 0;
      parts.forEach((p) => {
        const v = r[p.k]; if (!v) return;
        const a = v < 0 ? neg + v : pos, bEnd = v < 0 ? neg : pos + v;
        g.append(s('rect', { x: x(a), y: y - 5.5, width: Math.max(1, x(bEnd) - x(a)), height: 11, class: p.cls }));
        if (v < 0) neg += v; else pos += v;
      });
      g.append(s('rect', { x: x(r.total) - 4, y: y - 4, width: 8, height: 8, class: 'total', transform: 'rotate(45 ' + x(r.total) + ' ' + y + ')' }));
      EX.hover(g, () => show(r));
      svg.append(g);
    });
    el.append(EX.split(
      [EX.head('For the curious', 'What a country gap is made of.',
        'Start from the fully local question and undo it in steps: remove the local names, then the language. What is left is the English question with the country, and with it the currency and amount, changed.'), svg,
        h('div', { class: 'legend' }, parts.map((p) => h('span', {}, h('i', { class: 'sw ' + p.cls }), p.label)), h('span', {}, h('i', { class: 'sw sw--dia' }), 'total'))],
      [read, h('p', { class: 'aside-lede' }, 'On average the language shifts the answer by 1.3 points and the local names by 0.7. A few countries move more than that, Brazil among them.'),
        h('p', { class: 'aside-lede' }, 'In the countries with large gaps, most of the gap comes with the country’s name alone. That part is the puzzle the other paths take up.')]));
    show(rows[0]);
  }

  /* ------------------------------------------------------------------ 5 */
  function inside(el, api) {
    el.append(h('div', { class: 'col col--wide col--prose' },
      EX.head('A clue', 'One Swedish answer described a “glidväg”.', null),
      h('p', { class: 'prose' }, 'The word has no particular meaning in Swedish finance. It is the English term “glide path” translated word for word. The usual Swedish word for that kind of fund, generationsfond, appears nowhere in about five million lines of answers.'),
      h('p', { class: 'prose' }, 'That fits what other researchers find when they look inside chatbots that handle many languages. The chatbots appear to work on a problem in one internal form that is closer to English than to any other language, and to turn the result into the reader’s language at the end.'),
      h('p', { class: 'prose' }, 'This study cannot confirm that. It sees only answers. It records that a local fund is mentioned, not whether the mention is accurate, and not what happened inside the chatbot.'),
      h('p', { class: 'aside-q' }, 'The answers are consistent with one calculation explained in many languages. They do not prove it.'),
      h('div', { class: 'doors doors--2' },
        api.door('rule', 'What is the calculation?', 'Three suspect advisors. You run the tests.'),
        api.door('questions', 'Does the number ever go local?', 'Ask about a mortgage.'))));
  }

  EX.deck({
    id: 'words', title: 'Words and numbers',
    slides: [
      { id: 'objection', title: 'But my chatbot talked about my pension fund', render: objection, gate: true, hint: 'Pick one to continue' },
      { id: 'switch', title: 'Make the question more local', render: sw, gate: true, hint: 'Step through all three versions' },
      { id: 'all', title: 'The words change, the number barely does', render: all },
      { id: 'anatomy', title: 'What a country gap is made of', render: anatomy },
      { id: 'inside', title: 'A clue from one Swedish answer', render: inside },
    ],
  });
})();
