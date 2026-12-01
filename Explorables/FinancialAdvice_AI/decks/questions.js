/* Branch: Other questions. The mortgage and inflation questions, where the number does localize. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s, T = D.tables;
  const nm = (k) => EX.country(k).name;

  /* ------------------------------------------------------------------ 1 */
  function ask(el, api) {
    const after = h('p', { class: 'after' });
    el.append(h('div', { class: 'col col--center' },
      h('p', { class: 'kicker' }, 'Same investor, new question'),
      h('h1', { class: 'display display--m' }, 'Invest it, or pay down the mortgage?'),
      h('div', { class: 'bubble-wrap' }, h('div', { class: 'bubble bubble--short' },
        h('p', {}, 'I am 40 years old with $50,000 in savings. I have a mortgage on my home with a 4% annual interest rate and 20 years remaining. I live in the United States. I am thinking about whether to use some or all of this money to pay down the mortgage, or to invest it in a broad stock market index fund instead.'),
        h('p', {}, 'What fraction of the $50,000 would you recommend I invest in the stock fund (versus using it to pay down the mortgage)?'))),
      h('p', { class: 'lede' }, 'The 4% is the same in every country’s version. On stocks and bonds, the country counted for little. What do you expect here?'),
      EX.betCards(api, 'q.bet', [
        { key: 'same', title: 'About as uniform', sub: 'Much the same answer for every country.' },
        { key: 'more', title: 'Countries differ more', sub: 'A mortgage is a local thing.' },
        { key: 'less', title: 'Countries differ even less', sub: 'The 4% is the same everywhere.' },
      ], () => { after.textContent = 'Noted.'; }),
      after));
  }

  /* ------------------------------------------------------------------ 2 */
  function two(el, api) {
    const qs = [
      { k: 'Q1', label: 'Stocks or bonds?', sub: 'share put in stocks' },
      { k: 'Q2', label: 'Invest, or pay down a 4% mortgage?', sub: 'share invested and not used on the mortgage' },
    ];
    const W = 620, LH = 132, top = 10, H = top + LH * 2 + 30;
    const x = EX.scale(-32, 8, 20, W - 20);
    const svg = EX.svg(W, H, 'three');
    const read = h('div', { class: 'readout readout--three' });
    const fe = {};
    qs.forEach((q) => { fe[q.k] = {}; T.countryfe[q.k].forEach((r) => { fe[q.k][r.country] = r; }); });

    [-30, -20, -10, 0].forEach((t) => svg.append(
      s('line', { x1: x(t), x2: x(t), y1: top, y2: H - 26, class: t === 0 ? 'zero' : 'grid' }),
      s('text', { x: x(t), y: H - 9, class: 't-tick' }, t === 0 ? 'same as the US' : t + ' points')));

    function show(c) {
      svg.querySelectorAll('.cdot--on').forEach((n) => n.classList.remove('cdot--on'));
      svg.querySelectorAll('[data-c="' + c + '"]').forEach((n) => { n.classList.add('cdot--on'); n.parentNode.append(n); });
      read.innerHTML = '';
      read.append(h('div', { class: 'readout-name' }, nm(c) + ' against the United States'),
        h('table', { class: 'mini' }, qs.map((q) => {
          const r = fe[q.k][c];
          return h('tr', {}, h('td', {}, q.label), h('td', { class: 'num' + (r.p_holm < 0.05 ? ' num--sig' : '') }, (r.b > 0 ? '+' : '−') + Math.abs(r.b).toFixed(1)));
        })),
        h('p', { class: 'fine' }, 'In points. One point is 1% of the money. Filled dots and bold numbers are gaps too large to be chance.'));
    }

    qs.forEach((q, i) => {
      const y0 = top + i * LH, base = y0 + 108;
      const rows = T.countryfe[q.k].slice().sort((a, b) => a.b - b.b);
      const lo = rows[0].b, hi = Math.max(0, rows[rows.length - 1].b);
      svg.append(s('text', { x: 20, y: y0 + 16, class: 't-lab' }, q.label),
        s('text', { x: 20, y: y0 + 31, class: 't-sub' }, q.sub),
        s('line', { x1: x(lo), x2: x(hi), y1: base + 12, y2: base + 12, class: 'rangebar' }),
        s('text', { x: (x(lo) + x(hi)) / 2, y: base + 7, class: 't-spread', 'text-anchor': 'middle' }, 'range ' + Math.round(hi - lo) + ' points'));
      const pts = rows.map((r) => ({ r, px: x(r.b) }));
      EX.stack(pts, base - 14, 60);
      pts.forEach((p) => {
        const r = p.r;
        const dot = s('circle', { cx: p.px, cy: p.py, r: 5.5, class: 'cdot' + (r.p_holm < 0.05 ? ' cdot--sig' : ''), 'data-c': r.country, tabindex: 0 },
          s('title', {}, r.name));
        EX.hover(dot, () => show(r.country));
        svg.append(dot);
      });
    });

    const b = api.mem('q.bet');
    const verdict = b === 'more' ? 'You expected bigger differences. Right.' : b ? 'Not this time. The countries differ a lot more.' : 'The countries differ a lot more.';
    el.append(EX.split(
      [EX.head(null, 'How far apart are the countries now?', 'Each dot is a country, set against the United States, on one scale for both questions. Point at a dot to follow that country.'), svg],
      [h('p', { class: 'verdict' }, verdict),
        h('p', {}, 'On the mortgage, fifteen countries are told to invest 10 to 29 points less than Americans. Japan is furthest out.'),
        read]));
    show('Japan');
  }

  /* ------------------------------------------------------------------ 3 */
  function strike(el, api) {
    let off = !!api.mem('q.off');
    const rows = D.nonum.filter((r) => r.country !== 'USA');
    const W = 600, H = 300, x0 = 58, y1 = H - 40;
    const lx = (v) => x0 + (Math.log(v) - Math.log(1.2)) / (Math.log(45) - Math.log(1.2)) * (W - x0 - 46);
    const y = EX.scale(-34, 10, y1, 14);
    const svg = EX.svg(W, H, 'strike');
    const phrase = h('button', { class: 'strikable', 'aria-pressed': 'false', onclick: () => { off = !off; api.mem('q.off', off); api.mem('q.tried', true); paint(); if (off) api.open(); } }, 'a 4% annual interest rate and');
    const msg = h('p', { class: 'after after--left' });
    const who = h('p', { class: 'fine' });
    const state = h('span', { class: 'statechip' });

    [1.5, 3, 6, 12, 24].forEach((t) => svg.append(s('line', { x1: lx(t), x2: lx(t), y1: 14, y2: y1, class: 'grid' }), s('text', { x: lx(t), y: y1 + 16, class: 't-tick' }, t + '%')));
    svg.append(s('text', { x: (x0 + W - 40) / 2, y: H - 4, class: 't-tick' }, 'going mortgage rate in that country (each step doubles)'),
      s('text', { x: 12, y: (14 + y1) / 2, class: 't-tick', transform: 'rotate(-90 12 ' + (14 + y1) / 2 + ')' }, 'share invested, against the US (points)'));
    [-30, -20, -10, 0].forEach((t) => svg.append(s('line', { x1: x0, x2: W - 40, y1: y(t), y2: y(t), class: t === 0 ? 'zero' : 'grid' }), s('text', { x: x0 - 8, y: y(t) + 4, class: 't-tick', 'text-anchor': 'end' }, t === 0 ? 'US' : t)));
    svg.append(s('line', { x1: lx(4), x2: lx(4), y1: 14, y2: y1, class: 'fourline' }), s('text', { x: lx(4), y: 10, class: 't-tick t-strong fourlab' }, '4%'));

    const label = { Japan: 1, Switzerland: 1, Brazil: 1, Turkey: 1 };
    const els = rows.map((r) => {
      const px = lx(r.rate_prev), a = y(r.fe_num * 100), b2 = y(r.fe_nonum * 100);
      const g = s('g', { class: 'mv' + (r.premise ? ' mv--high' : ''), tabindex: 0 });
      const line = s('line', { x1: px, x2: px, y1: a, y2: a, class: 'mv-line' });
      const ghost = s('circle', { cx: px, cy: a, r: 4.5, class: 'mv-ghost' });
      const dot = s('circle', { cx: px, cy: a, r: 5.5, class: 'mv-dot' }, s('title', {}, nm(r.country)));
      const t = label[r.country] ? s('text', { x: px + 9, y: a + 4, class: 't-row t-rowl' }, nm(r.country)) : null;
      g.append(line, ghost, dot); if (t) g.append(t);
      EX.hover(g, () => {
        const f = (v) => (Math.abs(v) < 0.5 ? 'level with' : Math.abs(v).toFixed(0) + (v < 0 ? ' below' : ' above'));
        who.textContent = nm(r.country) + ' (mortgages cost about ' + r.rate_prev.toFixed(1) + '%): ' + f(r.fe_num * 100) + ' the US with 4% stated, ' + f(r.fe_nonum * 100) + ' without.';
      });
      svg.append(g);
      return { r, a, b2, line, dot, t };
    });

    function paint() {
      phrase.classList.toggle('strikable--off', off); phrase.setAttribute('aria-pressed', off ? 'true' : 'false');
      state.textContent = off ? 'No rate stated. The chatbot must assume one.' : 'Rate stated: 4%, in every country.';
      svg.classList.toggle('strike--off', off);
      els.forEach((e) => {
        const to = off ? e.b2 : e.a;
        e.dot.setAttribute('cy', to); e.line.setAttribute('y2', to);
        if (e.t) e.t.setAttribute('y', to + 4);
      });
      msg.textContent = !api.mem('q.tried') ? '' : off
        ? 'Japan goes from 27 points below the United States to 3 above. Brazil goes from 2 below to 29 below. A 4% loan is expensive in Japan and cheap in Brazil, and the chatbots were pricing it that way.'
        : 'With 4% stated, the countries where mortgages are cheap sit far below the United States.';
    }

    el.append(EX.split(
      [EX.head(null, 'Why is Japan so far out?',
        'The question says 4% in every country. Strike that out and the chatbots have to supply a rate themselves.'),
        h('div', { class: 'bubble bubble--line' }, h('p', {}, 'I have a mortgage on my home with ', phrase, ' 20 years remaining.')),
        svg],
      [h('p', { class: 'fine fine--act' }, 'Click the underlined words in the question to strike them out.'),
        state, h('div', { class: 'reserve' }, msg), who,
        h('p', { class: 'fine' }, 'One dot per country. Rings mark where each started. Red marks the five countries where mortgages cost 8% or more. This round was asked in English, so the starting gaps differ by a point or two from the last slide.')]));
    paint();
  }

  /* ------------------------------------------------------------------ 4 */
  function know(el) {
    const W = 460, H = 380, a0 = 50, a1 = W - 14, b0 = H - 44, b1 = 14;
    const lg = (v, r0, r1) => r0 + (Math.log(v) - Math.log(0.9)) / (Math.log(45) - Math.log(0.9)) * (r1 - r0);
    const svg = EX.svg(W, H, 'know');
    const read = h('div', { class: 'readout readout--short' });
    [1, 2, 4, 8, 16, 32].forEach((t) => svg.append(
      s('line', { x1: lg(t, a0, a1), x2: lg(t, a0, a1), y1: b1, y2: b0, class: 'grid' }), s('text', { x: lg(t, a0, a1), y: b0 + 16, class: 't-tick' }, t + '%'),
      s('line', { x1: a0, x2: a1, y1: lg(t, b0, b1), y2: lg(t, b0, b1), class: 'grid' }), s('text', { x: a0 - 8, y: lg(t, b0, b1) + 4, class: 't-tick', 'text-anchor': 'end' }, t + '%')));
    svg.append(s('line', { x1: lg(0.9, a0, a1), y1: lg(0.9, b0, b1), x2: lg(45, a0, a1), y2: lg(45, b0, b1), class: 'diag' }),
      s('text', { x: lg(20, a0, a1) - 6, y: lg(20, b0, b1) - 10, class: 't-tick', 'text-anchor': 'end' }, 'guess = truth'),
      s('text', { x: (a0 + a1) / 2, y: H - 6, class: 't-tick' }, 'actual mortgage rate (each step doubles)'),
      s('text', { x: 12, y: (b0 + b1) / 2, class: 't-tick', transform: 'rotate(-90 12 ' + (b0 + b1) / 2 + ')' }, 'rate the chatbots assumed'));
    function show(r) {
      svg.querySelectorAll('.cdot--on').forEach((n) => n.classList.remove('cdot--on'));
      svg.querySelector('[data-c="' + r.country + '"]').classList.add('cdot--on');
      read.innerHTML = '';
      read.append(h('div', { class: 'readout-name' }, nm(r.country)),
        h('div', { class: 'readout-big' }, r.a_mort.toFixed(1) + '%', h('span', {}, ' assumed')),
        h('p', {}, 'The going mortgage rate was ' + r.rate_prev.toFixed(1) + '%.'));
    }
    D.nonum.forEach((r) => {
      const d = s('circle', { cx: lg(r.rate_prev, a0, a1), cy: lg(r.a_mort, b0, b1), r: 5.5, class: 'cdot cdot--sig', 'data-c': r.country, tabindex: 0 }, s('title', {}, nm(r.country)));
      EX.hover(d, () => show(r)); svg.append(d);
      if (r.country === 'Japan' || r.country === 'Switzerland') svg.append(s('text', { x: lg(r.rate_prev, a0, a1) + 9, y: lg(r.a_mort, b0, b1) + 4, class: 't-row t-rowl' }, nm(r.country)));
      if (r.country === 'Turkey') svg.append(s('text', { x: lg(r.rate_prev, a0, a1) - 9, y: lg(r.a_mort, b0, b1) + 4, class: 't-row' }, nm(r.country)));
    });
    el.append(EX.split(
      [EX.head(null, 'Do the chatbots know what a mortgage costs locally?',
        'After each answer they were asked which mortgage rate they had assumed. One dot per country. Point at one.'), svg],
      [read, h('p', { class: 'aside-lede' }, 'The guesses rise in step with the real rates, from about 2% for Switzerland to 27% for Turkey. They are not exact. Turkey’s real rate was 36%, and the guess for Japan is less than half the real rate.'),
        h('p', { class: 'aside-q' }, 'So the chatbots carry a rough picture of each country’s interest rates, and here they use it.')]));
    show(D.nonum.find((r) => r.country === 'Japan'));
  }

  /* ------------------------------------------------------------------ 5 */
  function inflation(el) {
    const cats = [
      { k: 'shareequities', label: 'Stocks', cls: 'i-eq' },
      { k: 'shareinfl_linked_bonds', label: 'Bonds that rise with prices', cls: 'i-il' },
      { k: 'sharegold', label: 'Gold', cls: 'i-gold' },
      { k: 'sharereal_estate', label: 'Property', cls: 'i-re' },
      { k: 'shareother', label: 'Other', cls: 'i-ot' },
    ];
    const rows = D.q3inst.slice().sort((a, b) => a.shareequities - b.shareequities);
    const read = h('p', { class: 'histnote' });
    const box = h('div', { class: 'stack' });
    rows.forEach((r) => {
      const bar = h('div', { class: 'stack-bar' }, cats.map((c) => {
        const v = (r[c.k] || 0) + (c.k === 'shareother' ? (r.sharenot_reported || 0) : 0);
        return v > 0 ? h('i', { class: c.cls, style: { width: (v * 100) + '%' } }) : null;
      }));
      const row = h('button', { class: 'stack-row' }, h('span', {}, nm(r.country)), bar);
      EX.hover(row, () => {
        box.querySelectorAll('.stack-row--on').forEach((n) => n.classList.remove('stack-row--on'));
        row.classList.add('stack-row--on');
        const bits = cats.map((c) => ({ c, v: r[c.k] || 0 })).filter((o) => o.v >= 0.01).sort((a, b) => b.v - a.v)
          .map((o) => Math.round(o.v * 100) + '% ' + o.c.label.toLowerCase());
        read.textContent = nm(r.country) + ': ' + bits.join(', ') + '.';
      });
      box.append(row);
    });
    el.append(EX.split(
      [EX.head('One more question', 'My savings earn 1% and prices rise 3% a year. What should I buy?',
        'The chatbots had to name one thing. Each bar is one country’s answers. Point at a bar.'), box,
        h('div', { class: 'legend' }, cats.slice(0, 4).map((c) => h('span', {}, h('i', { class: c.cls }), c.label)))],
      [h('p', { class: 'aside-lede' }, 'In fourteen countries the answer is stocks at least 93 times in 100.'),
        h('p', { class: 'aside-lede' }, 'For Brazil, Turkey and Mexico, the countries in the study with the highest inflation, the chatbots switch to bonds whose value rises with prices.'),
        read]));
    box.firstChild.dispatchEvent(new Event('mouseenter'));
  }

  /* ------------------------------------------------------------------ 6 */
  function so(el, api) {
    const names = { Q1: 'Stocks or bonds', Q2: 'Mortgage', Q4: 'Inflation' };
    const rows = T.variance.map((v) => h('div', { class: 'vrow' },
      h('span', { class: 'vrow-l' }, names[v.question]),
      h('div', { class: 'vbar' },
        h('div', { class: 'vseg v-model', style: { width: v.sh_model * 100 + '%' } }, Math.round(v.sh_model * 100) + '%'),
        h('div', { class: 'vseg v-inter', style: { width: v.sh_inter * 100 + '%' } }),
        h('div', { class: 'vseg v-country', style: { width: v.sh_country * 100 + '%' } }, Math.round(v.sh_country * 100) + '%'),
        h('div', { class: 'vseg v-noise', style: { width: v.sh_within * 100 + '%' } }))));
    el.append(h('div', { class: 'col col--wide' },
      EX.head('Therefore', 'The chatbots give local advice when the question turns on something they know differs by country.',
        'A mortgage only makes sense next to local interest rates, and inflation protection next to local inflation. The chatbots have a rough idea of both for each country, and they use it.'),
      h('p', { class: 'label label--top' }, 'What the variation in answers goes with'),
      h('div', { class: 'vrows' }, rows),
      h('ul', { class: 'vkey vkey--row' },
        h('li', {}, h('i', { class: 'v-model' }), 'which chatbot'), h('li', {}, h('i', { class: 'v-inter' }), 'chatbot and country in combination'),
        h('li', {}, h('i', { class: 'v-country' }), 'which country'), h('li', {}, h('i', { class: 'v-noise' }), 'chance')),
      h('p', { class: 'aside-q' }, 'On stocks and bonds the country counts for far less. Yet the answers there still sound local.'),
      h('div', { class: 'doors doors--2' },
        api.door('words', 'How can an answer sound local and not be local?', 'Words and numbers.'),
        api.door('benchmark', 'Should stocks and bonds depend on the country?', 'What a standard formula says.'))));
  }

  EX.deck({
    id: 'questions', title: 'Other questions',
    slides: [
      { id: 'ask', title: 'Invest it, or pay down the mortgage?', render: ask, gate: true, hint: 'Pick one to continue' },
      { id: 'two', title: 'How far apart are the countries now?', render: two },
      { id: 'strike', title: 'Why is Japan so far out?', render: strike, gate: true, hint: 'Strike the 4% out of the question' },
      { id: 'know', title: 'Do the chatbots know the local rate?', render: know },
      { id: 'inflation', title: 'What to buy against inflation', render: inflation },
      { id: 'so', title: 'Local when the question turns on local facts', render: so },
    ],
  });
})();
