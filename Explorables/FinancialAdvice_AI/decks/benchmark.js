/* Branch: Should it differ? What a standard formula would tell each country. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s, T = D.tables;
  const nm = (k) => EX.country(k).name;

  /* ------------------------------------------------------------------ 1 */
  function textbook(el, api) {
    /* Starting values: the paper's world-fund calibration in dollars, 5.3% premium and 18.4% volatility at risk aversion 3. */
    const st = api.mem('bm.sl2') || { prem: 5.3, vol: 18.4, nerve: 3 };
    const slip = EX.slip({ note: 'more reward raises it, a bumpier ride or weaker nerves lower it' });
    slip.set({ fromLabel: 'Investor in', from: 'any country', byLabel: 'Answered by', by: 'the formula' });
    function slider(key, label, lo, hi, step, fmt, lowWord, highWord) {
      const out = h('b', {});
      const inp = h('input', { type: 'range', min: lo, max: hi, step, value: st[key], 'aria-label': label,
        oninput: () => { st[key] = +inp.value; api.mem('bm.sl2', st); paint(); } });
      const row = h('label', { class: 'slider' }, h('span', { class: 'slider-l' }, label, out), inp,
        h('span', { class: 'slider-ends' }, h('span', {}, lowWord), h('span', {}, highWord)));
      row.fmt = () => { out.textContent = fmt(st[key]); };
      return row;
    }
    const rows = [
      slider('prem', 'Extra return from stocks over bonds', 0, 9, 0.1, (v) => v.toFixed(1) + '% a year', 'none', 'a lot'),
      slider('vol', 'How bumpy the ride is', 8, 36, 0.2, (v) => 'swings of ' + v.toFixed(1) + '% a year', 'smooth', 'wild'),
      slider('nerve', 'How much the investor minds the bumps', 1, 8, 0.1, (v) => v.toFixed(1) + (v >= 2 && v <= 5 ? ' (typical)' : ''), 'hardly', 'a great deal'),
    ];
    function paint() {
      rows.forEach((r) => r.fmt());
      const share = Math.max(0, Math.min(1, (st.prem / 100) / (st.nerve * Math.pow(st.vol / 100, 2))));
      slip.set({ share });
    }
    el.append(EX.split(
      [EX.head('Start with theory', 'Economics has a standard formula for this question.',
        'It is from 1969. It is a simple model and not the last word, but it is where most analysis starts. It needs three things. Can you find two different ways to bring the answer down to 30%?'),
        h('div', { class: 'sliders' }, rows),
        h('p', { class: 'fine' }, 'The starting values are the ones the paper uses for a world stock fund measured in dollars.')],
      [slip.el, h('p', { class: 'aside-q' }, 'None of the three is called “country”. A country can only matter by changing one of them.')]));
    paint();
  }

  /* ------------------------------------------------------------------ 2 */
  function hedge(el, api) {
    let unhedged = !!api.mem('bm.unh');
    const rows = T.benchmark.slice().sort((a, b) => a.alpha_s - b.alpha_s);
    const W = 600, RH = 14.4, top = 20, H = top + rows.length * RH + 22;
    const x = EX.scale(0.15, 0.65, 140, W - 14);
    const svg = EX.svg(W, H, 'hedge');
    const msg = h('p', { class: 'aside-lede' });
    [20, 30, 40, 50, 60].forEach((t) => svg.append(s('line', { x1: x(t / 100), x2: x(t / 100), y1: top - 4, y2: H - 20, class: 'grid' }), s('text', { x: x(t / 100), y: H - 5, class: 't-tick' }, t + '% stocks')));
    const marks = rows.map((r, i) => {
      const y = top + i * RH + RH / 2;
      const gap = s('line', { x1: x(r.advice), x2: x(r.alpha_s_hedged), y1: y, y2: y, class: 'gapline' });
      const bm = s('rect', { x: x(r.alpha_s_hedged) - 4.5, y: y - 4.5, width: 9, height: 9, class: 'bmark', transform: 'rotate(45 ' + x(r.alpha_s_hedged) + ' ' + y + ')' });
      svg.append(s('text', { x: 130, y: y + 4, class: 't-row' }, r.name), gap, bm,
        s('circle', { cx: x(r.advice), cy: y, r: 4, class: 'mark' }));
      return { r, y, gap, bm };
    });
    const seg = EX.seg([{ key: '0', label: 'Currency swings cancelled out' }, { key: '1', label: 'Currency swings left in' }],
      (k) => { unhedged = k === '1'; api.mem('bm.unh', unhedged); paint(); if (unhedged) api.open(); }, unhedged ? '1' : '0');
    function paint() {
      marks.forEach((m) => {
        const v = unhedged ? m.r.alpha_s : m.r.alpha_s_hedged, px = x(v);
        m.bm.setAttribute('x', px - 4.5); m.bm.setAttribute('transform', 'rotate(45 ' + px + ' ' + m.y + ')');
        m.gap.setAttribute('x2', px);
      });
      msg.textContent = unhedged
        ? 'With the currency swings left in, the ride is bumpier where the home currency is unstable. The formula now says 21% for Turkey and 53% for South Korea. The chatbots’ answers are where they were.'
        : 'With the currency swings cancelled out, the ride is equally bumpy everywhere, so the formula gives 52% in every country. The chatbots are within about six points of that everywhere.';
    }
    el.append(EX.split(
      [EX.head(null, 'Does the country change any of the three?',
        'One, possibly. A world stock fund is priced in foreign money, so at home its value also moves with exchange rates. Some funds cancel that out (this is called hedging). Others leave it in.'),
        seg.el, svg,
        h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'lg-dot' }), 'what the chatbots say'), h('span', {}, h('i', { class: 'lg-dia' }), 'what the formula says'), h('span', {}, 'The axis runs from 15% to 65%.'))],
      [msg, h('p', { class: 'fine' }, 'The investor’s question does not say which kind of fund it is.')]));
    paint();
  }

  /* ------------------------------------------------------------------ 3 */
  function fit(el, api) {
    let k = api.mem('bm.k') === undefined ? 0.5 : api.mem('bm.k');
    let noBR = false, shown = !!api.mem('bm.shown');
    const all = T.benchmark.filter((r) => r.country !== 'USA').map((r) => ({ c: r.country, x: r.delta * 100, y: r.b }));
    const W = 560, H = 350, x = EX.scale(-36, 6, 50, W - 12), y = EX.scale(-16, 4, H - 40, 10);
    const svg = EX.svg(W, H, 'fit');
    const kOut = h('b', {});
    const found = h('p', { class: 'after after--left' });
    const who = h('p', { class: 'fine' }, 'Point at a dot to see the country.');
    const inp = h('input', { type: 'range', min: 0, max: 1, step: 0.01, value: k, 'aria-label': 'Your guess',
      oninput: () => { k = +inp.value; api.mem('bm.k', k); paint(); } });
    const chk = h('input', { type: 'checkbox', onchange: () => { noBR = chk.checked; paint(); } });
    const chkRow = h('label', { class: 'check' }, chk, ' Leave Brazil out and fit again');
    const btn = h('button', { class: 'guessbtn', onclick: () => { shown = true; api.mem('bm.shown', true); paint(); api.open(); } }, 'Show the line that fits best');

    [-30, -20, -10, 0].forEach((t) => svg.append(
      s('line', { x1: x(t), x2: x(t), y1: 10, y2: H - 40, class: t === 0 ? 'zero' : 'grid' }), s('text', { x: x(t), y: H - 24, class: 't-tick' }, t)));
    [-15, -10, -5, 0].forEach((t) => svg.append(
      s('line', { x1: 50, x2: W - 12, y1: y(t), y2: y(t), class: t === 0 ? 'zero' : 'grid' }), s('text', { x: 42, y: y(t) + 4, class: 't-tick', 'text-anchor': 'end' }, t)));
    svg.append(s('clipPath', { id: 'fitclip' }, s('rect', { x: 50, y: 10, width: W - 62, height: H - 50 })),
      s('text', { x: (50 + W) / 2, y: H - 6, class: 't-tick' }, 'gap to the US the formula asks for, currency swings left in (points)'),
      s('text', { x: 12, y: H / 2 - 16, class: 't-tick', transform: 'rotate(-90 12 ' + (H / 2 - 16) + ')' }, 'gap the chatbots give (points)'));
    const best = s('line', { class: 'bestline', 'clip-path': 'url(#fitclip)' }), line = s('line', { class: 'fitline', 'clip-path': 'url(#fitclip)' });
    svg.append(best, line);
    const dots = {};
    all.forEach((p) => {
      dots[p.c] = s('circle', { cx: x(p.x), cy: y(p.y), r: 5.5, class: 'cdot cdot--sig', tabindex: 0 }, s('title', {}, nm(p.c)));
      EX.hover(dots[p.c], () => { who.textContent = nm(p.c) + ': the formula asks for ' + Math.abs(p.x).toFixed(0) + ' points ' + (p.x < 0 ? 'less' : 'more') + ' than the US. The chatbots give ' + Math.abs(p.y).toFixed(1) + (p.y < 0 ? ' less.' : ' more.'); });
      svg.append(dots[p.c]);
    });
    ['Turkey', 'Brazil', 'Poland', 'Mexico', 'Japan'].forEach((c) => { const p = all.find((q) => q.c === c); svg.append(s('text', { x: x(p.x) + 9, y: y(p.y) - 7, class: 't-row t-rowl' }, nm(c))); });

    function setLine(ln, slope, o) {
      const a = o.my - slope * o.mx;
      ln.setAttribute('x1', x(-36)); ln.setAttribute('y1', y(a + slope * -36));
      ln.setAttribute('x2', x(6)); ln.setAttribute('y2', y(a + slope * 6));
    }
    function paint() {
      const pts = noBR ? all.filter((p) => p.c !== 'Brazil') : all;
      const o = EX.ols(pts.map((p) => p.x), pts.map((p) => p.y));
      setLine(line, k, o); setLine(best, o.b, o);
      best.style.display = shown ? '' : 'none';
      dots.Brazil.style.opacity = noBR ? 0.2 : 1;
      kOut.textContent = k.toFixed(2);
      btn.hidden = shown; chkRow.hidden = !shown;
      found.textContent = !shown ? '' : noBR
        ? 'Without Brazil the best fit is ' + o.b.toFixed(2) + '. Almost flat. The little tailoring there is rests on one country.'
        : 'Best fit: ' + o.b.toFixed(2) + ' (the dark line). Countries the formula treats very differently get nearly the same advice. With only twenty countries, that cannot be told apart from zero.';
    }
    el.append(EX.split(
      [EX.head('Your guess', 'How closely do the chatbots follow the formula?',
        'Each dot is a country. If the chatbots followed the formula, the dots would lie along a line that climbs steeply. If they gave every country the same advice, the line would be flat.'),
        svg],
      [h('label', { class: 'slider' }, h('span', { class: 'slider-l' }, 'Tilt the line to where you think it runs', kOut), inp, h('span', { class: 'slider-ends' }, h('span', {}, '0 · same advice for all'), h('span', {}, '1 · follows the formula'))),
        btn, h('div', { class: 'reserve' }, found), chkRow, who]));
    paint();
  }

  /* ------------------------------------------------------------------ 4 */
  function traits(el, api) {
    const TR = [
      { k: 'risk_taking', reg: 'risk_taking', label: 'Appetite for risk', unit: 'survey score' },
      { k: 'finlit', reg: 'finlit', label: 'Financial literacy', unit: 'share of adults', pct: 1 },
      { k: 'gdp_pc_usd', reg: 'ln_gdp_pc', label: 'Income', unit: 'income per person', log: 1 },
      { k: 'repl_rate', reg: 'repl_rate', label: 'Pension generosity', unit: '% of pay replaced' },
      { k: 'sigma_home', reg: 'sigma_home', label: 'Home stock market swings', unit: '% a year' },
      { k: 'inflation', reg: 'ln_inflation', label: 'Inflation', unit: '%', log: 1 },
      { k: 'mortgage_rate', reg: 'ln_mortgage', label: 'Mortgage rate', unit: '%', log: 1 },
    ];
    let cur = api.mem('bm.trait') || 'risk_taking', out = api.mem('bm.out') || 'q1';
    const W = 560, H = 320, X0 = 50, X1 = W - 14, Y0 = H - 40, Y1 = 12;
    const svg = EX.svg(W, H, 'traits');
    const verdict = h('p', { class: 'verdict' }), detail = h('p', { class: 'aside-lede' });
    const who = h('p', { class: 'fine' }, 'Point at a dot to see the country.');
    const chips = EX.chips(TR.map((t) => ({ key: t.k, label: t.label })), (key) => { cur = key; api.mem('bm.trait', key); paint(); }, { class: 'chips--tight', label: 'Country trait' });
    const seg = EX.seg([{ key: 'q1', label: 'Stocks or bonds' }, { key: 'q2', label: 'Mortgage' }], (v) => { out = v; api.mem('bm.out', v); paint(); }, out);
    const data = D.traits.filter((r) => r.country !== 'USA');

    function paint() {
      const t = TR.find((q) => q.k === cur);
      const pts = data.filter((r) => r[t.k] != null).map((r) => ({ c: r.country, x: t.log ? Math.log(r[t.k]) : r[t.k], raw: r[t.k], y: r[out] }));
      const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
      const pad = (Math.max(...xs) - Math.min(...xs)) * 0.06;
      const x = EX.scale(Math.min(...xs) - pad, Math.max(...xs) + pad, X0, X1);
      const ylo = out === 'q1' ? -14 : -32, y = EX.scale(ylo, 4, Y0, Y1);
      const o = EX.ols(xs, ys);
      const sl = D.trait_slopes.find((r) => r.outcome === out && r.regressor === t.reg);
      const fmt = (p) => (t.pct ? Math.round(p.raw * 100) + '%' : t.k === 'gdp_pc_usd' ? '$' + Math.round(p.raw / 1000) + 'k' : String(Math.round(p.raw * 10) / 10));
      svg.innerHTML = '';
      for (let g = 0; g >= ylo; g -= (out === 'q1' ? 5 : 10)) svg.append(s('line', { x1: X0, x2: X1, y1: y(g), y2: y(g), class: g === 0 ? 'zero' : 'grid' }), s('text', { x: X0 - 8, y: y(g) + 4, class: 't-tick', 'text-anchor': 'end' }, g === 0 ? 'US' : g));
      const xa = Math.min(...xs) - pad, xb = Math.max(...xs) + pad;
      const clear = !!(sl && sl.p_holm < 0.05);
      svg.append(s('line', { x1: x(xa), y1: y(o.a + o.b * xa), x2: x(xb), y2: y(o.a + o.b * xb), class: 'trendline' + (clear ? '' : ' trendline--weak') }));
      pts.forEach((p) => {
        const d = s('circle', { cx: x(p.x), cy: y(p.y), r: 5.5, class: 'cdot cdot--sig', tabindex: 0 }, s('title', {}, nm(p.c)));
        EX.hover(d, () => { who.textContent = nm(p.c) + ': ' + t.label.toLowerCase() + ' ' + fmt(p) + ', advice ' + Math.abs(p.y).toFixed(1) + ' points ' + (p.y < 0 ? 'below' : 'above') + ' the US.'; });
        svg.append(d);
      });
      const lo = pts.reduce((a, b) => (a.x < b.x ? a : b)), hi = pts.reduce((a, b) => (a.x > b.x ? a : b));
      [lo, hi].forEach((p) => svg.append(s('text', { x: x(p.x), y: y(p.y) - 10, class: 't-tick t-strong' }, nm(p.c))));
      svg.append(s('text', { x: (X0 + X1) / 2, y: H - 6, class: 't-tick' }, t.label + ' (' + t.unit + (t.log ? ', each step multiplies' : '') + ') →'),
        s('text', { x: 12, y: (Y0 + Y1) / 2, class: 't-tick', transform: 'rotate(-90 12 ' + (Y0 + Y1) / 2 + ')' }, 'advice gap to the US, points'));
      verdict.textContent = clear ? 'A clear link.' : 'No clear link.';
      verdict.classList.toggle('verdict--hot', clear);
      const r2 = Math.round((sl ? sl.r2 : o.r2) * 100), q = out === 'q1' ? 'stocks and bonds' : 'mortgage';
      detail.textContent = clear
        ? 'Taken alone, ' + t.label.toLowerCase() + ' lines up with ' + r2 + '% of the differences between countries on the ' + q + ' question.'
        : 'Taken alone, ' + t.label.toLowerCase() + ' lines up with ' + r2 + '% of the differences between countries on the ' + q + ' question. Try enough traits on twenty countries and some will line up this well by luck, so this does not count as a link.';
      chips.select(cur);
    }
    el.append(EX.split(
      [EX.head(null, 'Do the chatbots read the country some other way?',
        'A cautious population, a generous pension, a poorer country. Pick a trait and see whether the advice gaps line up with it.'),
        chips.el, svg],
      [seg.el, verdict, h('div', { class: 'reserve reserve--tall' }, detail), who,
        h('p', { class: 'fine' }, 'The paper tries sixteen traits on the stocks and bonds question. None gives a clear link. The mortgage question behaves differently.')]));
    paint();
  }

  /* ------------------------------------------------------------------ 5 */
  function end(el, api) {
    el.append(h('div', { class: 'col col--wide col--prose' },
      EX.head('So', 'One answer for everyone is defensible. The gaps that remain are unexplained.', null),
      h('p', { class: 'prose' }, 'If the investor’s fund cancels out currency swings, the standard formula gives 52% in every country, and average advice is within about six points of that everywhere. So giving everyone much the same answer is not a mistake in itself.'),
      h('p', { class: 'prose' }, 'If the fund leaves currency swings in, the formula asks for differences of up to 32 points. The chatbots’ gaps follow that pattern only faintly, and mostly because of Brazil. Nor do the gaps line up with risk appetite, financial literacy, income or pensions.'),
      h('p', { class: 'prose' }, 'A limit of this test: the question leaves hedging, taxes and the rest of the household’s finances unsaid. A chatbot may fill those in from the country name, and that could be reasonable. The formula is also only one simple model.'),
      h('p', { class: 'aside-q' }, 'Brazil, Italy and Poland get less in stocks, and nothing measured here says why.'),
      h('div', { class: 'doors doors--2' },
        api.door('rule', 'Then what does drive the number?', 'Three ways to advise. You run the tests.'),
        api.door('questions', 'Do the chatbots ever use local facts?', 'Ask about a mortgage.'))));
  }

  EX.deck({
    id: 'benchmark', title: 'Should it differ?',
    slides: [
      { id: 'textbook', title: 'A standard formula', render: textbook },
      { id: 'hedge', title: 'Does the country change any of the three?', render: hedge, gate: true, hint: 'Try it with the currency swings left in' },
      { id: 'fit', title: 'How closely do the chatbots follow the formula?', render: fit, gate: true, hint: 'Guess, then show the best fit' },
      { id: 'traits', title: 'Other ways to read a country', render: traits },
      { id: 'end', title: 'Defensible, with gaps left over', render: end },
    ],
  });
})();
