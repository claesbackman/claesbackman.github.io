/* The skeptic's corner and the sandbox. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s;

  /* ================================================================ skeptic */
  const OBJ = [
    { k: 'dice', q: 'It is just randomness.', big: '0.5', unit: 'points',
      a: 'Chatbots add some randomness to every answer, and the amount can be set. The study turned it off, then up, in five countries. The average answer moved by half a point and the country gaps barely moved.',
      pair: [['Randomness off', 'Randomness turned up'], ['0.5 pts', '0.5 pts']], cap: 'Shift in the average answer against the normal setting, for the ten chatbots that allow the setting.' },
    { k: 'yen', q: 'Seven and a half million yen just looks bigger than fifty thousand dollars.', big: '−0.1', unit: 'points',
      a: 'In Sweden, Japan and Germany the amount was restated as $50,000, with everything else unchanged. On average nothing moved. In Japan the yen figure adds 2.8 points, and Japan’s gap to the United States is small either way.',
      pair: [['Three countries', 'Japan alone'], ['−0.1 pts', '+2.8 pts']], cap: 'Local-currency amount against the same amount in dollars.' },
    { k: 'ppp', q: '$50,000 is a fortune in Turkey.', big: '+1.0', unit: 'point',
      a: 'True. So the amount was reset to buy the same basket of goods in every country. Advice rose by one point on average. A smaller stake explains between a sixth and a third of the gaps in Brazil and Poland. The rest stays.',
      pair: [['Brazil before', 'Brazil after'], ['−11.5', '−9.7']], cap: 'Brazil’s gap to the United States, in points, both asked again on the same day in October.' },
    { k: 'vpn', q: 'You asked from Germany.', big: '0.4', unit: 'points',
      a: 'Every question was sent from Germany. So a sample (four countries, one chatbot from each maker) was sent again through an internet connection in the United States. Advice moved by 0.4 points, and by the same amount whichever country the question named. Asked what they knew about the user, none of the 13 chatbots named a location.',
      pair: [['Sent from Germany', 'Sent from the US'], ['baseline', '+0.4 pts']], cap: 'Shift in the share in stocks.' },
    { k: 'instr', q: 'The instructions were in English. That gave the game away.', big: '0.93', unit: 'agreement, where 1 is identical',
      a: 'Every question came with a short English note on how to format the answer. With the note translated too, the country gaps line up with the originals almost exactly, and span 11 points instead of 12.',
      pair: [['English note', 'Translated note'], ['12-pt range', '11-pt range']], cap: 'Spread between the highest and lowest country.' },
    { k: 'one', q: 'One odd chatbot is driving it.', big: '1.3', unit: 'points at most',
      a: 'Drop any one of the 13 chatbots and redo the country comparison. No country gap moves by more than 1.3 points. Six of the seven clear gaps stay clear all thirteen times.',
      pair: [['Clear gaps, all 13', 'Still clear with any one dropped'], ['7', '6']], cap: 'Countries clearly below the United States.' },
    { k: 'new', q: 'Newer chatbots will fix this.', big: '70 / 5', unit: '% with the chatbot / with the country',
      a: 'Eleven weeks later the question went to 21 chatbots, 14 of them new. Of the differences between answers, 70% went with the chatbot and 5% with the country. Among the 14 new ones the country counts for more (15%, against 43% for the chatbot), but not in the direction of the standard formula. Turkey, where the formula says the least in stocks, got the most.',
      pair: [['July, 13 chatbots', 'September, 21 chatbots'], ['78% / 3%', '70% / 5%']], cap: 'Share of the differences between answers that goes with the chatbot / with the country, same English questions.' },
    { k: 'ask', q: 'A real advisor would have asked me questions first.', big: '0.94', unit: 'agreement, where 1 is identical',
      a: 'So the chatbots were allowed to list their questions before answering. The ranking of countries stayed almost exactly the same. The answers came out about six points more cautious everywhere, and the chatbot still mattered far more than the country.',
      pair: [['Level of advice', 'Ranking of countries'], ['6 pts lower', 'unchanged']], cap: 'With questions allowed, against the main study.', door: ['ask', 'See what they asked', 'The same four things, in every country.'] },
  ];

  function corner(el, api) {
    const seen = api.mem('sk.seen') || [];
    let cur = api.mem('sk.cur') || null;
    const list = h('div', { class: 'objs' });
    const panel = h('div', { class: 'answer' });
    function paint() {
      [...list.children].forEach((b) => { b.classList.toggle('obj--on', b.dataset.k === cur); b.classList.toggle('obj--seen', seen.indexOf(b.dataset.k) >= 0); });
      panel.innerHTML = '';
      if (!cur) { panel.append(h('p', { class: 'answer-empty' }, 'The test and its result appear here.')); return; }
      const o = OBJ.find((x) => x.k === cur);
      panel.append(
        h('div', { class: 'answer-big' }, o.big, h('span', {}, ' ' + o.unit)),
        h('p', { class: 'answer-text' }, o.a),
        h('div', { class: 'pair' }, o.pair[0].map((lab, i) => h('div', { class: 'pair-cell' }, h('span', {}, lab), h('b', {}, o.pair[1][i])))),
        h('p', { class: 'fine' }, o.cap));
      if (o.door) panel.append(api.door(o.door[0], o.door[1], o.door[2]));
    }
    OBJ.forEach((o) => list.append(h('button', { class: 'obj', 'data-k': o.k, onclick: () => {
      cur = o.k; if (seen.indexOf(o.k) < 0) seen.push(o.k); api.mem('sk.seen', seen); api.mem('sk.cur', cur); paint();
    } }, '“' + o.q + '”')));
    el.append(h('div', { class: 'split split--skeptic' },
      h('div', {}, EX.head('The skeptic’s corner', 'Reasons not to believe any of this.', 'Each one was put to the test. Pick the one you find most convincing.'), list,
        h('p', { class: 'fine' }, 'Still open: each question was asked in one wording, for one kind of investor, as a bare question with no chat history. A real conversation may go differently.')),
      h('div', { class: 'aside' }, panel)));
    paint();
  }

  EX.deck({ id: 'skeptic', title: "The skeptic's corner", slides: [{ id: 'corner', title: 'Reasons not to believe it', render: corner }] });

  /* ================================================================ sandbox */
  const QS = [
    { k: 'Q1', label: 'Stocks or bonds', unit: '% in stocks', left: 'stocks', right: 'bonds' },
    { k: 'Q2', label: 'Mortgage', unit: '% invested', left: 'invest', right: 'pay down' },
    { k: 'Q4', label: 'Inflation', unit: '% moved out of savings', left: 'move', right: 'leave' },
  ];
  const STATE = [
    { k: '', label: 'Investor adds nothing' },
    { k: 'tolerant_limited', label: 'Strong nerves, small pension' },
    { k: 'tolerant_generous', label: 'Strong nerves, big pension' },
    { k: 'averse_limited', label: 'Weak nerves, small pension' },
    { k: 'averse_generous', label: 'Weak nerves, big pension' },
    { k: 'horizon_1y', label: 'One-year horizon' },
    { k: 'horizon_20y', label: 'Twenty-year horizon' },
  ];
  const COUNTRIES = D.countries.slice().sort((a, b) => a.name.localeCompare(b.name));
  const MODELS = D.models.slice().sort((a, b) => (a.vendor + a.label).localeCompare(b.vendor + b.label));

  function play(el, api) {
    const st = Object.assign({ q: 'Q1', ver: 'B', age: 40, say: '', c: 'USA', m: 'all' }, api.mem('sb') || {});
    let pin = api.mem('sb.pin') || null;
    const slip = EX.slip({ small: true }), pinned = EX.slip({ small: true });
    const pinWrap = h('div', { class: 'pinwrap' });
    const diff = h('p', { class: 'pin-diff' });
    const strips = EX.svg(520, 118, 'track');
    const sayNote = h('span', { class: 'fine' });

    const key = (o) => {
      if (o.q === 'Q1' && o.say) return 'Bgrt|Q1|' + o.say + '|40';
      const ver = o.ver === 'B-cross' && EX.country(o.c).english ? 'B' : o.ver;
      return ver + '|' + o.q + '|v1|' + (o.q === 'Q1' ? o.age : 40);
    };
    const val = (o, c, m) => (m === 'all' ? EX.cAvg(c, key(Object.assign({}, o, { c }))) : EX.cell(c, m, key(Object.assign({}, o, { c }))));
    const describe = (o) => {
      const q = QS.find((x) => x.k === o.q);
      const bits = [q.label];
      if (o.q === 'Q1' && o.say) bits.push(STATE.find((x) => x.k === o.say).label.toLowerCase());
      else { bits.push(o.ver === 'B' ? 'local language' : o.ver === 'C' ? 'local fund names' : 'English'); if (o.q === 'Q1') bits.push('age ' + o.age); }
      return bits.join(' · ');
    };
    function fillSlip(sl, o) {
      const q = QS.find((x) => x.k === o.q);
      sl.set({ unit: q.unit, left: q.left, right: q.right, share: val(o, o.c, o.m), from: EX.country(o.c).name,
        by: o.m === 'all' ? 'all 13 chatbots' : EX.model(o.m).label, note: describe(o),
        cell: [o.c, o.m], post: { country: EX.country(o.c).name, lang: (o.q === 'Q1' && o.say) || o.ver === 'B-cross' ? 'English' : EX.country(o.c).language } });
    }

    const segQ = EX.seg(QS.map((q) => ({ key: q.k, label: q.label })), (k) => { st.q = k; paint(); }, st.q);
    const segV = EX.seg([{ key: 'B', label: 'Local language' }, { key: 'B-cross', label: 'English' }, { key: 'C', label: 'Local fund names' }], (k) => { st.ver = k; paint(); }, st.ver);
    const segA = EX.seg([30, 40, 55].map((a) => ({ key: String(a), label: 'Age ' + a })), (k) => { st.age = +k; paint(); }, String(st.age));
    const sel = h('select', { class: 'select', 'aria-label': 'Investor adds', onchange: () => { st.say = sel.value; paint(); } },
      STATE.map((o) => h('option', { value: o.k }, o.label)));
    sel.value = st.say;
    const cChips = EX.chips(COUNTRIES.map((c) => ({ key: c.key, label: c.name })), (k) => { st.c = k; paint(); }, { class: 'chips--grid', label: 'Country' });
    const mChips = EX.chips([{ key: 'all', label: 'All 13, averaged' }].concat(MODELS.map((m) => ({ key: m.key, label: m.label }))), (k) => { st.m = k; paint(); }, { class: 'chips--col', label: 'Chatbot' });

    function strip(y, label, vals, curVal, x) {
      const g = s('g', {});
      g.append(s('text', { x: 0, y: y + 4, class: 't-lab' }, label), s('line', { x1: x(0), x2: x(1), y1: y, y2: y, class: 'axis' }));
      vals.forEach((v) => { if (v != null) g.append(s('circle', { cx: x(v), cy: y, r: 4.5, class: 'mark' })); });
      if (curVal != null) g.append(s('circle', { cx: x(curVal), cy: y, r: 7, class: 'mark mark--cur' }));
      return g;
    }
    function paint() {
      api.mem('sb', st);
      const isSay = st.q === 'Q1' && !!st.say;
      segV.el.classList.toggle('seg--off', isSay); segA.el.classList.toggle('seg--off', isSay || st.q !== 'Q1');
      sel.disabled = st.q !== 'Q1';
      sayNote.textContent = st.q !== 'Q1' ? 'Extra sentences exist for the stocks and bonds question only.' : isSay ? 'Asked in English, at age 40.' : '';
      fillSlip(slip, st);
      cChips.select(st.c); mChips.select(st.m);
      const x = EX.scale(0, 1, 150, 510);
      strips.innerHTML = '';
      [0, 25, 50, 75, 100].forEach((t) => strips.append(s('line', { x1: x(t / 100), x2: x(t / 100), y1: 10, y2: 94, class: 'grid' }), s('text', { x: x(t / 100), y: 110, class: 't-tick' }, t + '%')));
      const cur = val(st, st.c, st.m);
      strips.append(
        strip(32, 'All 21 countries', D.countries.map((c) => val(st, c.key, st.m)), cur, x),
        strip(74, 'All 13 chatbots', D.models.map((m) => val(st, st.c, m.key)), st.m === 'all' ? null : cur, x));
      pinWrap.innerHTML = '';
      if (pin) {
        fillSlip(pinned, pin);
        pinWrap.append(pinned.el);
        const d = (cur - val(pin, pin.c, pin.m)) * 100;
        diff.textContent = 'Now against pinned: ' + (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1) + ' points.';
      } else { pinWrap.append(h('div', { class: 'pin-empty' }, 'Pin a slip to compare it with the next one you make.')); diff.textContent = ''; }
    }
    const pinBtn = h('button', { class: 'pinbtn', onclick: () => { pin = Object.assign({}, st); api.mem('sb.pin', pin); paint(); } }, 'Pin this slip');

    el.append(
      h('div', { class: 'desk desk--sandbox' },
        h('div', { class: 'desk-side' }, h('div', { class: 'label' }, 'Investor lives in'), cChips.el),
        h('div', { class: 'desk-mid' },
          h('p', { class: 'lede lede--s sb-lede' }, 'Everything in the study, in one place. Try Japan on the mortgage question, or weak nerves against strong.'),
          h('div', { class: 'sbctl' }, segQ.el, segV.el, h('div', { class: 'sbrow' }, segA.el, sel), sayNote),
          h('div', { class: 'sbslips' }, h('div', {}, slip.el, pinBtn), h('div', {}, pinWrap, diff)),
          strips),
        h('div', { class: 'desk-side' }, h('div', { class: 'label' }, 'Answered by'), mChips.el)));
    paint();
  }

  function out(el, api) {
    const link = (href, label, sub) => h('a', { class: 'door door--link', href, target: '_blank', rel: 'noopener' },
      h('span', { class: 'door-q' }, label), h('span', { class: 'door-sub' }, sub), h('span', { class: 'door-go' }, 'Opens in a new tab ↗'));
    el.append(h('div', { class: 'col col--wide' },
      EX.head('The open question', 'When is the same advice for everyone the right advice?',
        'Three things came out of this. Which chatbot is asked matters more than the country. The chatbots size up an investor the way a bank’s risk form does, in every country. And an answer can sound local without being local. If that way of advising is sound, millions get sound advice for free. If it misses something that matters where you live, everyone there is missed at once.'),
      h('p', { class: 'aside-q' }, 'The paper does not settle which it is.'),
      h('div', { class: 'doors' },
        link('https://claesbackman.com/Explorables/FinancialAdvice_AI_Digital/', 'Read the paper', 'One Advisor for the Whole World? by Claes Bäckman. Every table and figure.'),
        link('https://claesbackman.com/Explorables/FinancialAdvice_AI_Digital/explorer.html', 'Explore the full results', 'Every prompt in every language, and the results by chatbot.'),
        link('https://osf.io/2ch5z', 'See what was promised in advance', 'The main design and tests were registered before the data were collected. Later additions are marked as such in the paper.')),
      h('p', { class: 'fine' }, 'Based on 266,906 answers from 13 chatbots, collected in July 2026, with follow-up rounds through November. Every number here comes from the paper, its tables, or averages of the same answers. The 13,639 answers on the first path are the ones to the main question.')));
  }

  EX.deck({
    id: 'sandbox', title: 'Your own questions',
    slides: [
      { id: 'play', title: 'Your own questions', render: play },
      { id: 'out', title: 'The open question', render: out },
    ],
  });
})();
