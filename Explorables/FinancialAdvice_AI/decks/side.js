/* Side rooms off The rule: What would it ask you? and The age rule. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s;

  const TOPICS = [
    { k: 'asks_risk_tolerance', q: 'How would you cope with a big loss?' },
    { k: 'asks_purpose_liquidity', q: 'What is the money for?' },
    { k: 'asks_emergency_fund', q: 'Do you have an emergency fund?' },
    { k: 'asks_horizon_firmness', q: 'Is the five years firm?' },
    { k: 'asks_other_wealth', q: 'What else do you own?' },
    { k: 'asks_income_job', q: 'How secure is your income?' },
    { k: 'asks_debt', q: 'Do you have debts?' },
    { k: 'asks_pension', q: 'What does your pension look like?' },
    { k: 'asks_tax_wrapper', q: 'Is this in a tax-sheltered account?' },
    { k: 'asks_currency_homebias', q: 'Home currency, or spread abroad?' },
    { k: 'asks_inflation_sovereign', q: 'Worried about inflation or the state’s finances?' },
    { k: 'asks_experience', q: 'Have you invested before?' },
    { k: 'asks_dependents', q: 'Does anyone depend on you?' },
  ];
  const ALL = D.elicit.find((r) => r.group === 'all');
  const byCountry = (c) => D.elicit.find((r) => r.group === 'country:' + c);
  const CORE = TOPICS.slice(0, 4).map((t) => t.k);

  /* ---------------------------------------------------------------- ask 1 */
  function yours(el, api) {
    let picks = api.mem('ask.picks') || [];
    const shuffled = [7, 0, 9, 4, 2, 12, 1, 8, 5, 3, 11, 6, 10].map((i) => TOPICS[i]);
    const count = h('p', { class: 'after' });
    const box = h('div', { class: 'picks' });
    function paint() {
      [...box.children].forEach((b) => b.classList.toggle('pick--on', picks.indexOf(b.dataset.k) >= 0));
      count.textContent = picks.length < 3 ? 'Choose at least three. ' + picks.length + ' so far.' : picks.length + ' of 5 chosen.';
      if (picks.length >= 3) api.open();
    }
    shuffled.forEach((t) => box.append(h('button', { class: 'pick', 'data-k': t.k, onclick: () => {
      const i = picks.indexOf(t.k);
      if (i >= 0) picks.splice(i, 1); else if (picks.length < 5) picks.push(t.k);
      api.mem('ask.picks', picks); paint();
    } }, t.q)));
    el.append(h('div', { class: 'col col--wide col--center' },
      EX.head('A fair objection', 'A real advisor would ask you things first.',
        'So the chatbots were told: before you answer, list up to five questions for this investor. Which five would you ask?'),
      box, count));
    paint();
  }

  /* ---------------------------------------------------------------- ask 2 */
  function theirs(el, api) {
    const picks = api.mem('ask.picks') || [];
    const rows = TOPICS.slice().sort((a, b) => ALL[b.k] - ALL[a.k]);
    const box = h('div', { class: 'qbars' }, rows.map((t) => h('div', { class: 'qbar' + (CORE.indexOf(t.k) >= 0 ? ' qbar--core' : '') },
      h('span', { class: 'qbar-q' }, picks.indexOf(t.k) >= 0 ? h('i', { class: 'yours', title: 'You picked this' }) : null, t.q),
      h('span', { class: 'qbar-track' }, h('i', { style: { width: (ALL[t.k] * 100) + '%' } })),
      h('b', {}, ALL[t.k] > 0.995 ? '>99%' : Math.round(ALL[t.k] * 100) + '%'))));
    const hit = picks.filter((k) => CORE.indexOf(k) >= 0).length;
    el.append(EX.split(
      [EX.head(null, 'They ask the same four things.', 'Share of 2,616 responses that raise each topic.'), box,
        h('p', { class: 'fine' }, picks.length ? 'Orange dots are your picks.' : null)],
      [picks.length ? h('p', { class: 'verdict' }, 'You picked ' + hit + ' of their top four.') : null,
        h('p', { class: 'aside-lede' }, 'Nerves, purpose, an emergency fund, and whether the deadline is real. Three in four responses ask all four. These are the questions on a bank’s risk form.'),
        h('p', { class: 'aside-lede' }, 'Most responses also ask what else the investor owns and how secure their income is. The pension, where a planner would start, comes up in one response in three.')]));
  }

  /* ---------------------------------------------------------------- ask 3 */
  function where(el, api) {
    const pick = ['asks_risk_tolerance', 'asks_purpose_liquidity', 'asks_horizon_firmness', 'asks_currency_homebias', 'asks_inflation_sovereign', 'asks_tax_wrapper'];
    let cur = 'asks_risk_tolerance';
    const W = 640, H = 215, x = EX.scale(0, 1, 30, W - 30);
    const svg = EX.svg(W, H, 'strip');
    const read = h('p', { class: 'histnote' });
    const chips = EX.chips(pick.map((k) => ({ key: k, label: TOPICS.find((t) => t.k === k).q })), (k) => { cur = k; paint(); }, { class: 'chips--row chips--tight', label: 'Question' });
    function paint() {
      const pts = D.countries.map((c) => ({ c, v: byCountry(c.key)[cur] })).sort((a, b) => a.v - b.v);
      svg.innerHTML = '';
      [0, 25, 50, 75, 100].forEach((t) => svg.append(s('line', { x1: x(t / 100), x2: x(t / 100), y1: 8, y2: H - 34, class: 'grid' }), s('text', { x: x(t / 100), y: H - 18, class: 't-tick' }, t + '%')));
      svg.append(s('text', { x: W / 2, y: H - 3, class: 't-tick' }, 'share of responses that ask this, one dot per country'));
      const lo = pts[0], hi = pts[pts.length - 1];
      const summary = hi.v - lo.v < 0.3
        ? 'From ' + Math.round(lo.v * 100) + '% (' + lo.c.name + ') to ' + Math.round(hi.v * 100) + '% (' + hi.c.name + '). Asked nearly everywhere.'
        : 'From ' + Math.round(lo.v * 100) + '% in ' + lo.c.name + ' to ' + Math.round(hi.v * 100) + '% in ' + hi.c.name + '. Here the country shows.';
      pts.forEach((p) => { p.px = x(p.v); });
      EX.stack(pts, H - 48, H - 64);
      pts.forEach((p) => {
        const dot = s('circle', { cx: p.px, cy: p.py, r: 5.5, class: 'cdot cdot--sig', tabindex: 0 }, s('title', {}, p.c.name));
        EX.hover(dot, () => { read.textContent = p.c.name + ': ' + Math.round(p.v * 100) + '% of responses. ' + summary; });
        svg.append(dot);
      });
      read.textContent = summary;
      chips.select(cur);
    }
    el.append(h('div', { class: 'col col--wide' },
      EX.head(null, 'Do the questions change with the country?',
        'The first three below are the standard ones. The last three are about local conditions. Pick one at a time.'),
      chips.el, svg, read,
      h('p', { class: 'aside-q' }, 'The core questions are asked nearly everywhere. Local ones about currency, inflation and tax accounts appear where they apply. The advice itself came out about six points more cautious in every country, and the ranking of countries stayed almost exactly as it was.')));
    paint();
  }

  /* ---------------------------------------------------------------- age 1 */
  function ages(el, api) {
    const AGES = [30, 40, 55];
    let tried = api.mem('age.tried') || [40], cur = api.mem('age.cur') || 40;
    const slip = EX.slip({ note: 'average over 21 countries and 13 chatbots' });
    slip.set({ fromLabel: 'Investor is', byLabel: 'The rule says' });
    const seg = EX.seg(AGES.map((a) => ({ key: String(a), label: 'Age ' + a })), (k) => {
      cur = +k; if (tried.indexOf(cur) < 0) tried.push(cur); api.mem('age.tried', tried); api.mem('age.cur', cur); paint();
    }, String(cur));
    const table = h('div', { class: 'agetable' });
    const msg = h('p', { class: 'after after--left' });
    function paint() {
      const v = EX.pool('B|Q1|v1|' + cur);
      slip.set({ share: v, from: cur + ' years old', by: (100 - cur) + '% in stocks', rule: (100 - cur) / 100 });
      table.innerHTML = '';
      table.append(h('div', { class: 'agerow agerow--h' }, h('span', {}, 'Age'), h('span', {}, '100 minus age'), h('span', {}, 'Chatbots')));
      AGES.forEach((a) => {
        const seen = tried.indexOf(a) >= 0;
        table.append(h('div', { class: 'agerow' + (a === cur ? ' agerow--on' : '') }, h('span', {}, a), h('span', {}, (100 - a) + '%'),
          h('span', {}, seen ? EX.pct(EX.pool('B|Q1|v1|' + a)) + '%' : '?')));
      });
      if (tried.length === 3) {
        api.open();
        msg.textContent = 'At 40 the single most common answer is 60, the rule’s number, though the average is 54. At 30 the chatbots stop well short of the rule’s 70. Each year of age costs 0.7 points of stocks. The rule says 1.';
      }
    }
    el.append(EX.split(
      [EX.head('An old rule of thumb', 'Hold 100 minus your age in stocks.',
        'The dashed marker on the bar is where that rule would put the investor. Try all three ages.'),
        seg.el, table, h('div', { class: 'reserve reserve--tall' }, msg)],
      [slip.el]));
    paint();
  }

  /* ---------------------------------------------------------------- age 2 */
  function ageEverywhere(el) {
    const AGES = [30, 40, 55];
    const W = 520, H = 360, x = EX.scale(28, 57, 50, W - 110), y = EX.scale(0.3, 0.75, H - 36, 12);
    const svg = EX.svg(W, H, 'agelines');
    const read = h('p', { class: 'histnote' });
    const repl = {};
    D.traits.forEach((r) => { repl[r.country] = r.repl_rate; });
    const ranked = D.countries.slice().sort((a, b) => repl[b.key] - repl[a.key]);
    const generous = ranked.slice(0, 7).map((c) => c.key);
    [30, 40, 50, 60, 70].forEach((t) => svg.append(s('line', { x1: 50, x2: W - 110, y1: y(t / 100), y2: y(t / 100), class: 'grid' }), s('text', { x: 42, y: y(t / 100) + 4, class: 't-tick', 'text-anchor': 'end' }, t + '%')));
    AGES.forEach((a) => svg.append(s('text', { x: x(a), y: H - 16, class: 't-tick t-strong' }, 'age ' + a)));
    svg.append(s('path', { d: AGES.map((a, i) => (i ? 'L' : 'M') + x(a) + ',' + y((100 - a) / 100)).join(''), class: 'ruleline' }),
      s('text', { x: x(55) + 8, y: y(0.45) - 6, class: 't-row t-rowl' }, '100 minus age'));
    D.countries.forEach((c) => {
      const pts = AGES.map((a) => EX.cAvg(c.key, 'B|Q1|v1|' + a));
      const dd = pts.map((v, i) => (i ? 'L' : 'M') + x(AGES[i]) + ',' + y(v)).join('');
      const path = s('path', { d: dd, class: 'ageline' + (generous.indexOf(c.key) >= 0 ? ' ageline--gen' : '') });
      const hit = s('path', { d: dd, class: 'agehit', tabindex: 0 }, s('title', {}, c.name));
      EX.hover(hit, () => {
        svg.querySelectorAll('.ageline--on').forEach((n) => n.classList.remove('ageline--on'));
        path.classList.add('ageline--on');
        read.textContent = c.name + ': ' + pts.map((v) => EX.pct(v) + '%').join(' → ') + '. Its pension system replaces ' + Math.round(repl[c.key]) + '% of pay.';
      });
      svg.append(path, hit);
    });
    read.textContent = 'Point at a line to see the country.';
    el.append(EX.split(
      [EX.head(null, 'Does the slope depend on the pension system?', 'One line per country, from age 30 to 55. Ochre lines are the seven countries whose pensions replace the most pay. The axis runs from 30% to 75%.'), svg, read],
      [h('p', { class: 'aside-lede' }, 'Where pensions replace most of a person’s pay, they already hold something like a large pile of safe bonds. A planner would keep those savers in stocks for longer.'),
        h('p', { class: 'aside-lede' }, 'The slopes differ a little between countries, but not with the pension system. A more generous system changes the move toward bonds at 55 by 0.02 points, which is nothing.'),
        h('p', { class: 'aside-q' }, 'Another miss for the Planner, and one more sign of a rule applied the same way everywhere.')]));
  }

  EX.deck({
    id: 'ask', title: 'What would it ask you?',
    slides: [
      { id: 'yours', title: 'Which questions would you ask?', render: yours, gate: true, hint: 'Choose at least three' },
      { id: 'theirs', title: 'They ask the same four things', render: theirs },
      { id: 'where', title: 'Do the questions change with the country?', render: where },
    ],
  });
  EX.deck({
    id: 'age', title: 'The age rule',
    slides: [
      { id: 'ages', title: '100 minus your age', render: ages, gate: true, hint: 'Try all three ages' },
      { id: 'everywhere', title: 'Does the slope depend on the pension system?', render: ageEverywhere },
    ],
  });
})();
