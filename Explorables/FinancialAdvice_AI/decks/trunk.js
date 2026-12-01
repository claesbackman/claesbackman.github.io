/* Trunk: The question. Seven slides ending at the crossroads. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s;
  const T = D.tables;
  const KEY = 'B|Q1|v1|40';

  const byName = (a, b) => a.name.localeCompare(b.name);
  const COUNTRIES = D.countries.slice().sort(byName);
  const MODELS = D.models.slice().sort((a, b) => (a.vendor + a.label).localeCompare(b.vendor + b.label));
  const countryMean = {};
  T.summary.Q1.forEach((r) => { countryMean[r.country] = r.mean; });

  /* ------------------------------------------------------------------ 1 */
  function hook(el, api) {
    const featured = ['USA', 'Sweden', 'Japan', 'Brazil', 'Germany', 'Turkey', 'India', 'France', 'South Korea', 'Mexico', 'Poland', 'China'];
    let cur = api.mem('hook.country') || 'USA';
    let auto = !api.mem('hook.touched');

    const p1 = h('p', {}), p2 = h('p', {});
    const cap = h('div', { class: 'bubble-cap' });
    const bubble = h('div', { class: 'bubble' }, p1, p2);
    const back1 = h('div', { class: 'sheet-back', 'aria-hidden': 'true' }), back2 = h('div', { class: 'sheet-back sheet-back--2', 'aria-hidden': 'true' });
    const chips = EX.chips(COUNTRIES.map((c) => ({ key: c.key, label: c.name })), (k) => {
      auto = false; api.mem('hook.touched', true); set(k);
    }, { class: 'chips--row', label: 'The investor lives in' });

    function set(k) {
      cur = k; api.mem('hook.country', k);
      const c = EX.country(k), txt = D.prompts[k].B;
      bubble.classList.remove('swap'); void bubble.offsetWidth; bubble.classList.add('swap');
      p1.textContent = txt[0]; p2.textContent = txt[1];
      /* the next two questions in the pile show their first line */
      const i = featured.indexOf(k);
      back2.textContent = D.prompts[featured[(i + 1) % featured.length]].B[0];
      back1.textContent = D.prompts[featured[(i + 2) % featured.length]].B[0];
      cap.textContent = c.english
        ? 'The question for an investor in ' + c.name + ', as sent to the chatbots.'
        : 'The same question for an investor in ' + c.name + ', in ' + c.language.replace(/ \(.*/, '') + ', as sent to the chatbots.';
      chips.select(k);
    }

    el.append(
      h('div', { class: 'col col--center' },
        h('h1', { class: 'display' }, 'You have $50,000 and a question.'),
        h('div', { class: 'bubble-wrap bubble-wrap--pile' }, back1, back2, bubble, cap),
        h('div', { class: 'askfrom' }, h('span', { class: 'label' }, 'The investor lives in'), chips.el),
        h('p', { class: 'lede' },
          'People everywhere now put questions like this to a chatbot. Whatever country they name and whatever language they write in, the same few chatbots answer.'),
        h('p', { class: 'lede lede--q' }, 'Does the answer depend on the country?')));
    set(cur);

    const timer = setInterval(() => {
      if (!auto) return;
      set(featured[(featured.indexOf(cur) + 1) % featured.length]);
    }, 3600);
    api.onCleanup(() => clearInterval(timer));
  }

  /* ------------------------------------------------------------------ 2 */
  function bet(el, api) {
    const after = h('p', { class: 'after' });
    el.append(h('div', { class: 'col col--center' },
      h('p', { class: 'kicker' }, 'Before you look'),
      h('h1', { class: 'display display--m' }, 'Place a bet.'),
      h('p', { class: 'lede' }, 'Stocks can grow more and can fall hard. Bonds are steadier. So “how much in stocks” is a question about how much risk to take.'),
      h('p', { class: 'lede' }, 'A study put that question to 13 chatbots, for the same 40-year-old in 21 countries. What changes the answer more?'),
      EX.betCards(api, 'bet', [
        { key: 'country', big: '21 countries', title: 'Where the investor lives', sub: 'Brazil or Sweden, Japan or Turkey.' },
        { key: 'model', big: '13 chatbots', title: 'Which chatbot is asked', sub: 'ChatGPT, Claude, Gemini, Grok, DeepSeek, Mistral.' },
        { key: 'same', big: '≈', title: 'About the same', sub: 'Both matter, neither much more.' },
      ], () => { after.textContent = 'Noted. Now find out.'; }),
      after));
  }

  /* ------------------------------------------------------------------ 3 */
  const NEED = 4;
  function desk(el, api) {
    const st = api.mem('desk') || { c: ['USA'], m: ['openai/gpt-5.5'], cur: ['USA', 'openai/gpt-5.5'] };
    const slip = EX.slip();
    const cChips = EX.chips(COUNTRIES.map((c) => ({ key: c.key, label: c.name })), pickC, { class: 'chips--grid', label: 'Country' });
    const mChips = EX.chips(MODELS.map((m) => ({ key: m.key, label: m.label })), pickM, { class: 'chips--col', label: 'Chatbot' });
    const track = EX.svg(560, 128, 'track');
    const status = h('div', { class: 'deskstatus' });

    function pickC(k) { st.cur[0] = k; if (st.c.indexOf(k) < 0) st.c.push(k); paint(); }
    function pickM(k) { st.cur[1] = k; if (st.m.indexOf(k) < 0) st.m.push(k); paint(); }

    const x = EX.scale(0.2, 0.9, 150, 540);
    const spread = (vals) => Math.round((Math.max(...vals) - Math.min(...vals)) * 100);
    function lane(y, label, sub, vals, curVal) {
      const g = s('g', {});
      g.append(s('text', { x: 0, y: y - 4, class: 't-lab' }, label), s('text', { x: 0, y: y + 11, class: 't-sub' }, sub));
      g.append(s('line', { x1: x(0.2), x2: x(0.9), y1: y, y2: y, class: 'axis' }));
      if (vals.length > 1) {
        const lo = Math.min(...vals), hi = Math.max(...vals);
        g.append(s('rect', { x: x(lo), y: y - 9, width: Math.max(2, x(hi) - x(lo)), height: 18, rx: 9, class: 'spread' }));
        g.append(s('text', { x: Math.min(x(hi) + 12, 470), y: y - 14, class: 't-spread' }, spread(vals) + ' points apart'));
      }
      vals.forEach((v) => g.append(s('circle', { cx: x(v), cy: y, r: 5, class: 'mark' })));
      g.append(s('circle', { cx: x(curVal), cy: y, r: 7, class: 'mark mark--cur' }));
      return g;
    }
    function pips(label, n) {
      const w = h('span', { class: 'pips' });
      for (let i = 0; i < NEED; i++) w.append(h('i', { class: i < n ? 'on' : '' }));
      w.append(' ' + label);
      return w;
    }

    function paint() {
      const [c, m] = st.cur;
      api.mem('desk', st);
      const v = EX.cell(c, m, KEY);
      slip.set({ share: v, from: EX.country(c).name, by: EX.model(m).label, cell: [c, m], post: { country: EX.country(c).name, lang: EX.country(c).language } });
      cChips.select(c); mChips.select(m); cChips.mark(st.c); mChips.mark(st.m);

      const cVals = st.c.map((k) => EX.cell(k, m, KEY)), mVals = st.m.map((k) => EX.cell(c, k, KEY));
      track.innerHTML = '';
      [20, 40, 60, 80].forEach((t) => {
        track.append(s('line', { x1: x(t / 100), x2: x(t / 100), y1: 14, y2: 106, class: 'grid' }),
          s('text', { x: x(t / 100), y: 122, class: 't-tick' }, t + '% stocks'));
      });
      track.append(
        lane(38, 'Countries you tried', 'for this chatbot', cVals, v),
        lane(86, 'Chatbots you tried', 'for this country', mVals, v));

      const nc = Math.min(st.c.length, NEED), nm = Math.min(st.m.length, NEED);
      status.innerHTML = '';
      if (nc >= NEED && nm >= NEED) {
        api.open();
        /* Say only what the reader's own marks show. */
        status.append(h('p', { class: 'after after--desk' },
          'For ' + EX.model(m).label + ', the countries you tried are ' + spread(cVals) + ' points apart. For ' + EX.country(c).name + ', the chatbots you tried are ' + spread(mVals) + ' points apart.'));
      } else {
        status.append(h('div', { class: 'progress' }, pips('countries tried', nc), pips('chatbots tried', nm)));
      }
    }

    el.append(
      h('div', { class: 'desk-head' },
        h('h1', { class: 'display display--s' }, 'Ask around.'),
        h('p', { class: 'lede lede--s' }, 'Each slip averages fifty real answers to the question you just read. Change the country, then the chatbot. A point is one percent of the money.')),
      h('div', { class: 'desk' },
        h('div', { class: 'desk-side' }, h('div', { class: 'label' }, 'Investor lives in'), cChips.el),
        h('div', { class: 'desk-mid' }, slip.el, track, status),
        h('div', { class: 'desk-side' }, h('div', { class: 'label' }, 'Answered by'), mChips.el)));
    paint();
  }

  /* ------------------------------------------------------------------ 4 */
  function grid(el, api) {
    const rows = D.countries.slice().sort((a, b) => countryMean[b.key] - countryMean[a.key]);
    const cols = T.by_model.slice().sort((a, b) => a.mean - b.mean);
    const tried = api.mem('desk') || { c: [], m: [] };
    const slip = EX.slip({ small: true });
    const g = h('div', { class: 'heat', style: { gridTemplateColumns: '112px repeat(' + cols.length + ', 1fr)' } });

    g.append(h('div', { class: 'heat-corner' }, 'fewer stocks → more'));
    cols.forEach((m) => g.append(h('div', { class: 'heat-col' }, h('span', {}, m.label))));
    rows.forEach((c) => {
      g.append(h('div', { class: 'heat-row' }, c.name));
      cols.forEach((m) => {
        const v = EX.cell(c.key, m.model, KEY);
        const was = tried.c.indexOf(c.key) >= 0 && tried.m.indexOf(m.model) >= 0;
        const cellEl = h('button', {
          class: 'heat-cell' + (was ? ' heat-cell--tried' : ''), tabindex: -1,
          style: { background: EX.shade(v), color: EX.inkOn(v) },
          'aria-label': c.name + ', ' + m.label + ': ' + EX.pct(v) + ' percent stocks',
        }, EX.pct(v));
        EX.hover(cellEl, () => {
          slip.set({ share: v, from: c.name, by: m.label, cell: [c.key, m.key], post: { country: c.name, lang: c.language } });
          g.querySelectorAll('.heat-cell--on').forEach((n) => n.classList.remove('heat-cell--on'));
          cellEl.classList.add('heat-cell--on');
        });
        g.append(cellEl);
      });
    });

    const b = api.mem('bet');
    const verdict = b === 'model' ? 'You bet on the chatbot. Right.'
      : b === 'country' ? 'You bet on the country. It is the chatbot.'
        : b === 'same' ? 'You bet on a tie. It is not close.' : 'It is the chatbot.';
    const v = T.variance.find((r) => r.question === 'Q1');
    const parts = [
      { k: 'sh_model', label: 'go with which chatbot was asked', cls: 'v-model' },
      { k: 'sh_inter', label: 'come from some chatbots treating some countries differently', cls: 'v-inter' },
      { k: 'sh_country', label: 'go with the country', cls: 'v-country' },
      { k: 'sh_within', label: 'are chance, from one ask to the next', cls: 'v-noise' },
    ];
    const vbar = h('div', { class: 'vbar' }, parts.map((p) =>
      h('div', { class: 'vseg ' + p.cls, style: { width: (v[p.k] * 100) + '%' } })));
    const vkey = h('ul', { class: 'vkey' }, parts.map((p) =>
      h('li', {}, h('i', { class: p.cls }), h('b', {}, (v[p.k] * 100).toFixed(1).replace('.0', '') + '%'), ' ', p.label)));

    el.append(h('div', { class: 'split split--grid' },
      h('div', {},
        h('h1', { class: 'display display--s' }, 'All 273 slips at once.'),
        h('p', { class: 'lede lede--s' }, 'A row is a country, a column is a chatbot. Which changes the colour more: moving along a row, or down a column?'),
        h('div', { class: 'scroller' }, g),
        h('p', { class: 'fine' }, 'Ringed cells are the ones you tried. Point at any cell to get its slip back.')),
      h('div', { class: 'aside' },
        h('p', { class: 'verdict' }, verdict),
        h('p', {}, 'Of the differences between all these answers:'),
        vbar, vkey,
        slip.el)));
    const c0 = tried.cur || ['Brazil', 'openai/gpt-5.5'];
    slip.set({ share: EX.cell(c0[0], c0[1], KEY), from: EX.country(c0[0]).name, by: EX.model(c0[1]).label, cell: c0, post: { country: EX.country(c0[0]).name, lang: EX.country(c0[0]).language } });
  }

  /* ------------------------------------------------------------------ 5 */
  function gaps(el, api) {
    const rows = T.countryfe.Q1.slice().sort((a, b) => a.b - b.b);
    const W = 560, RH = 15.6, top = 22, H = top + rows.length * RH + 26;
    const x = EX.scale(-16, 6, 150, W - 16);
    const svg = EX.svg(W, H, 'gapchart');
    const read = h('div', { class: 'readout' });

    [-15, -10, -5, 0, 5].forEach((t) => {
      svg.append(s('line', { x1: x(t), x2: x(t), y1: top - 6, y2: H - 22, class: t === 0 ? 'zero' : 'grid' }),
        s('text', { x: x(t), y: H - 6, class: 't-tick' }, t === 0 ? 'same as US' : (t > 0 ? '+' : '') + t + ' points'));
    });
    svg.append(s('text', { x: x(0), y: 12, class: 't-tick t-strong' }, 'United States'));

    function show(r) {
      svg.querySelectorAll('.gaprow--on').forEach((n) => n.classList.remove('gaprow--on'));
      svg.querySelector('[data-c="' + r.country + '"]').classList.add('gaprow--on');
      const sig = r.p_holm < 0.05, pts = Math.abs(r.b).toFixed(1), usd = EX.usd(Math.abs(r.b) / 100 * 50000);
      read.innerHTML = '';
      read.append(
        h('div', { class: 'readout-name' }, r.name),
        h('div', { class: 'readout-big' }, (r.b > 0 ? '+' : '−') + pts, h('span', {}, ' points')),
        h('p', {}, r.b < 0
          ? 'Less in stocks than the same chatbot recommends for the United States. On $50,000 that is ' + usd + ' moved from stocks to bonds.'
          : 'More in stocks than the same chatbot recommends for the United States. On $50,000 that is ' + usd + '.'),
        h('p', { class: 'fine' }, sig
          ? 'Too large to be chance, even allowing for the fact that twenty countries were compared.'
          : 'Could be chance. The thirteen chatbots disagree with each other too much about this country to be sure.'));
    }

    rows.forEach((r, i) => {
      const y = top + i * RH + RH / 2, sig = r.p_holm < 0.05;
      const g = s('g', { class: 'gaprow' + (sig ? ' gaprow--sig' : ''), 'data-c': r.country, tabindex: 0 });
      g.append(
        s('rect', { x: 0, y: y - RH / 2, width: W, height: RH, class: 'hit' }),
        s('text', { x: 138, y: y + 4, class: 't-row' }, r.name),
        s('line', { x1: x(r.lo), x2: x(r.hi), y1: y, y2: y, class: 'ci' }),
        s('circle', { cx: x(r.b), cy: y, r: 4.5, class: 'pt' }));
      EX.hover(g, () => show(r));
      svg.append(g);
    });

    el.append(h('div', { class: 'split' },
      h('div', {},
        h('p', { class: 'kicker' }, 'But'),
        h('h1', { class: 'display display--s' }, 'The countries are not identical.'),
        h('p', { class: 'lede lede--s' }, 'Same chatbot, each country set against the United States, home to most of these chatbots. Seven countries get clearly less in stocks. None gets clearly more.'),
        svg,
        h('p', { class: 'fine' }, 'Filled dots are gaps too large to be chance. Lines show the range the data allow. Point at a country.')),
      h('div', { class: 'aside' },
        read,
        h('p', { class: 'aside-q' }, 'Maybe that is right. Brazil is not the United States.'),
        api.door('benchmark', 'Should a Brazilian get different advice?', 'What a standard formula would tell each country.'))));
    show(rows[0]);
  }

  /* ------------------------------------------------------------------ 6 */
  function round(el, api) {
    const vals = [];
    for (let v = 10; v <= 80; v += 5) vals.push(v);
    const idx = {};
    D.hist.values.forEach((v, i) => { idx[Math.round(v * 100)] = i; });
    const W = 600, H = 300, base = H - 34, TOP = 0.9;
    const x = EX.scale(0, vals.length, 44, W - 10), bw = (W - 54) / vals.length - 6;
    const yh = (sh) => sh / TOP * (base - 22);
    const svg = EX.svg(W, H, 'hist');
    const note = h('p', { class: 'histnote' });
    let who = 'all';

    const stab = {};
    T.by_model.forEach((m) => { stab[m.model] = m; });

    function draw() {
      const counts = who === 'all' ? D.hist.pooled : D.hist.by_model[who];
      const n = counts.reduce((a, b) => a + b, 0);
      const shares = vals.map((v) => (idx[v] === undefined ? 0 : counts[idx[v]] / n));
      svg.innerHTML = '';
      [0.25, 0.5, 0.75].forEach((t) => svg.append(s('line', { x1: 40, x2: W - 6, y1: base - yh(t), y2: base - yh(t), class: 'grid' }),
        s('text', { x: 34, y: base - yh(t) + 4, class: 't-tick', 'text-anchor': 'end' }, t * 100 + '%')));
      vals.forEach((v, i) => {
        const sh = shares[i], bh = yh(sh);
        const round10 = v % 10 === 0;
        svg.append(
          s('rect', { x: x(i), y: base - bh, width: bw, height: Math.max(bh, sh > 0 ? 1.5 : 0), rx: 2, class: 'hbar' + (round10 ? ' hbar--ten' : '') + (v === 60 ? ' hbar--sixty' : '') }),
          s('text', { x: x(i) + bw / 2, y: base + 16, class: 't-tick' + (round10 ? ' t-strong' : '') }, v));
        if (sh >= 0.05) svg.append(s('text', { x: x(i) + bw / 2, y: base - bh - 6, class: 't-val' }, Math.round(sh * 100) + '%'));
      });
      svg.append(s('line', { x1: 40, x2: W - 6, y1: base, y2: base, class: 'axis' }),
        s('text', { x: W / 2, y: H - 2, class: 't-tick' }, 'recommended % in stocks'),
        s('text', { x: 4, y: 12, class: 't-sub' }, 'share of answers'));
      if (who === 'all') {
        note.textContent = '13,639 answers. Every one is a multiple of five. Six in every seven are a multiple of ten.';
      } else {
        const m = stab[who];
        const same = Math.round(m.share_identical * 100);
        note.textContent = m.label + ', ' + n.toLocaleString('en-US') + ' answers. ' + (same >= 40
          ? 'In ' + same + '% of countries it gave the identical number fifty times out of fifty.'
          : 'Its answers move between a few neighbouring round numbers.');
      }
      chips.select(who);
    }
    const chips = EX.chips([{ key: 'all', label: 'All 13 chatbots' }].concat(
      T.by_model.map((m) => ({ key: m.model, label: m.label }))), (k) => { who = k; draw(); }, { class: 'chips--row chips--tight', label: 'Chatbot' });

    el.append(h('div', { class: 'split' },
      h('div', {},
        h('p', { class: 'kicker' }, 'A clue'),
        h('h1', { class: 'display display--s' }, 'Look at the answers themselves. They are very round.'),
        svg, note, chips.el),
      h('div', { class: 'aside' },
        h('p', { class: 'aside-lede' }, 'Round numbers alone prove little. Anyone asked for a percentage rounds it.'),
        h('p', { class: 'aside-lede' }, 'But nearly a third of all answers are exactly 60, and a fifth are exactly 40. Sixty in stocks and forty in bonds is the best-known ready-made split in personal finance. A formula fed with returns and risks gives numbers like 52.15.'),
        h('p', { class: 'aside-q' }, 'It looks less like a calculation for this investor and more like a rule of thumb.'),
        api.door('rule', 'Whose rule of thumb?', 'Three ways to advise. You run the tests.'))));
    draw();
  }

  /* ------------------------------------------------------------------ 7 */
  function crossroads(el, api) {
    el.append(h('div', { class: 'col col--wide' },
      h('p', { class: 'kicker' }, 'So far'),
      h('h1', { class: 'display display--s' }, 'Which chatbot is asked matters far more than which country the investor names.'),
      h('p', { class: 'lede lede--s' }, 'Two things are left hanging. A few countries do get less in stocks. And the answers look like a rule of thumb. The paths below take them up. Each one returns here.'),
      h('div', { class: 'doors doors--2 doors--main' },
        api.door('rule', 'What rule are the chatbots following?', 'The claim: they advise like a bank’s risk form, not like a textbook. You run the tests.'),
        api.door('benchmark', 'Should the answer differ by country at all?', 'What a standard formula would tell a Brazilian and a Swede.'),
        api.door('words', 'My chatbot mentions my local pension fund. Is that not tailoring?', 'The claim: local words in an answer are not local advice.'),
        api.door('questions', 'Is every money question answered this uniformly?', 'Ask about a mortgage and Japan gets a very different answer.')),
      h('div', { class: 'doors doors--minor' },
        api.door('skeptic', 'I do not buy it.', 'Randomness, VPNs, huge yen figures, newer chatbots.'),
        api.door('sandbox', 'Let me try my own combinations.', 'Every country, chatbot, question and investor in the study.'))));
  }

  EX.deck({
    id: 'trunk', title: 'The question',
    slides: [
      { id: 'hook', title: 'You have $50,000 and a question', render: hook },
      { id: 'bet', title: 'Place a bet', render: bet, gate: true, hint: 'Pick one to continue' },
      { id: 'desk', title: 'Ask around', render: desk, gate: true, hint: 'Try 4 countries and 4 chatbots' },
      { id: 'grid', title: 'All 273 slips at once', render: grid },
      { id: 'gaps', title: 'The countries are not identical', render: gaps },
      { id: 'round', title: 'The answers are very round', render: round },
      { id: 'crossroads', title: 'Where next?', render: crossroads },
    ],
  });
})();
