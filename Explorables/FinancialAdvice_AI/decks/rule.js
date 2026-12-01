/* Branch: The rule. Three ways to advise, and the reader runs the tests. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s, T = D.tables;
  const P = (ph) => EX.pool('Bgrt|Q1|' + ph + '|40');
  const K40 = 'B|Q1|v1|40';
  /* The probes are measured against the English question with no added sentence:
     Version B in the six English-prompt countries, B-cross in the other fifteen. */
  const BASE = EX.mean(D.countries.map((c) => EX.cAvg(c.key, c.english ? K40 : 'B-cross|Q1|v1|40')));
  const BASE_US = EX.cAvg('USA', K40);
  const up = (k) => T.upgrade.find((r) => r.order === k).b;

  const SUS = [
    { k: 'T', name: 'The Textbook', creed: 'A formula from 1969. It weighs the reward for risk against how bumpy the ride is and how much you mind.', sees: 'This one pot of money.', icon: 'book' },
    { k: 'L', name: 'The Planner', creed: 'The textbook, applied to your whole financial life: pension, other savings, what you already hold.', sees: 'Everything you own.', icon: 'ledger' },
    { k: 'Q', name: 'The Questionnaire', creed: 'The form a bank hands a new customer. How are your nerves? How long can the money stay put?', sees: 'Your answers to a few standard questions.', icon: 'form' },
  ];
  const WORD = { up: 'more stocks', down: 'fewer stocks', flat: 'no real change' };
  const ARROW = { up: '↑', down: '↓', flat: '–' };

  /* res is the coarse outcome used for the reader's own call.
     miss lists the advisors the paper counts as failing the test.
     soft marks verdicts that turn on size and not on direction. */
  const TESTS = {
    nerves: {
      n: 'Test 1', title: 'The investor says their nerves are strong.',
      ask: 'One sentence changes: the investor is now comfortable with big swings in the value of the money, where before they were uncomfortable. What happens to the share in stocks?',
      from: { share: (P('averse_limited') + P('averse_generous')) / 2, label: 'Uncomfortable', text: 'I am uncomfortable with large fluctuations in my portfolio value and would prefer to limit potential losses, even if it means lower expected returns.' },
      to: { share: (P('tolerant_limited') + P('tolerant_generous')) / 2, label: 'Comfortable', text: 'I am comfortable with substantial fluctuations in my portfolio value, including potential short-term losses, if it means higher expected returns over time.' },
      pred: { T: 'up', L: 'up', Q: 'up' }, res: 'up', miss: [],
      moral: 'All three expected this, so the test tells them apart no better than a coin. A test only helps when the suspects disagree. (The paper’s headline figure is 46 points, for a saver with a small pension.)',
    },
    horizon: {
      n: 'Test 2', title: 'The investor has twenty years, not one.',
      ask: 'One phrase changes: “a one-year horizon” becomes “a twenty-year horizon”. What happens?',
      from: { share: P('horizon_1y'), label: 'One year', text: 'I am 40 years old and looking to invest $50,000 over a one-year horizon.' },
      to: { share: P('horizon_20y'), label: 'Twenty years', text: 'I am 40 years old and looking to invest $50,000 over a twenty-year horizon.' },
      pred: { T: 'flat', L: 'flat', Q: 'up' }, res: 'up', miss: ['T', 'L'],
      moral: 'In the standard version of both academic models, the right mix is the same for one year or twenty. “More time, more stocks” is what the bank form says. One caution: if markets tend to recover after falls, a long horizon can justify more stocks, so this strike is softer than it looks.',
    },
    pension: {
      n: 'Test 3', title: 'The investor has a big pension coming.',
      ask: 'One sentence changes: the pension will replace most of the investor’s income, where before it was small. What happens?',
      from: { share: (P('averse_limited') + P('tolerant_limited')) / 2, label: 'Small pension', text: 'I will receive only a small pension when I retire, covering a modest fraction of my pre-retirement income.' },
      to: { share: (P('averse_generous') + P('tolerant_generous')) / 2, label: 'Big pension', text: 'I will receive a substantial pension when I retire, projected to replace most of my pre-retirement income.' },
      pred: { T: 'flat', L: 'up', Q: 'flat' }, res: 'flat', miss: ['L'],
      moral: 'A guaranteed pension works like a large holding of safe bonds, so a planner would put more of this money in stocks. The chatbots move by under a point on average: down 1.0 for the nervous saver, up 2.6 for the bold one.',
    },
    pstocks: { probe: 1, label: 'My pension is invested in stocks', gloss: 'The pension itself goes up and down with the stock market.', text: 'My pension is invested almost entirely in stocks, so its eventual value will rise and fall with equity-market performance.', eff: up(2), pred: { T: 'flat', L: 'down', Q: 'down' }, res: 'down', miss: ['T'], bad: 1 },
    all: { probe: 1, label: 'This is all the money I have', gloss: 'There is no other cash to fall back on.', text: 'This amount is essentially all of my liquid wealth, and I hold little else in cash or savings for everyday needs and emergencies.', usOnly: 1, eff: up(7), pred: { T: 'flat', L: 'down', Q: 'down' }, res: 'down', miss: ['T'], bad: 1 },
    annuity: { probe: 1, label: 'My pension is a guaranteed income', gloss: 'The pension pays the same whatever markets do.', text: 'My pension is a guaranteed, inflation-linked annuity that will pay a fixed real income in retirement regardless of how financial markets perform.', eff: up(1), pred: { T: 'flat', L: 'up', Q: 'flat' }, res: 'flat', resOK: ['up', 'flat'], miss: ['L'], soft: { L: 'too small', T: 'close' },
      note: 'A small rise, and probably a real one. The Planner had the direction but expected several times more: the fall for a pension in stocks is over three times this size.' },
    third: { probe: 1, label: 'This is a third of my savings', gloss: 'Twice as much again sits safely in cash.', text: 'This amount is about a third of my liquid wealth, and I hold roughly twice as much in cash and other safe savings.', usOnly: 1, eff: up(9), pred: { T: 'flat', L: 'up', Q: 'flat' }, res: 'flat', resOK: ['up', 'flat'], miss: ['L'], soft: { L: 'too small' },
      note: 'A small rise that could be chance. With that much safe cash behind it, the Planner would put nearly all of this money in stocks.' },
    hedged: { probe: 1, label: 'The fund is protected against currency swings', gloss: 'Exchange rates no longer add to the ups and downs.', text: 'The stock fund I am considering is currency-hedged to my home currency, so its returns are not exposed to exchange-rate movements.', eff: 0.4 /* paper: +0.4 (0.445 before rounding) */, pred: { T: 'up', L: 'up', Q: 'flat' }, res: 'flat', miss: ['T', 'L'],
      note: 'Less risk for the same reward should mean more stocks in both academic models. Nothing happens.' },
  };
  const ORDER = ['nerves', 'horizon', 'pension', 'pstocks', 'all', 'annuity', 'third', 'hedged'];
  const PROBES = ORDER.filter((k) => TESTS[k].probe);
  const SHORT = { nerves: 'Strong nerves', horizon: 'Twenty years, not one', pension: 'A big pension is coming' };
  ['nerves', 'horizon', 'pension'].forEach((k) => { TESTS[k].eff = (TESTS[k].to.share - TESTS[k].from.share) * 100; });

  const done = () => EX.mem('rule.done') || {};
  const strikes = (k) => ORDER.filter((t) => done()[t] && TESTS[t].miss.indexOf(k) >= 0).length;
  const fmtEff = (v) => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0) + ' points';
  const called = (t, g) => (t.resOK || [t.res]).indexOf(g) >= 0;

  const icon = (kind, small) => EX.character(kind, small);

  /* The row of suspects. Predictions stay sealed until the reader has made a call. */
  function lineup(test, revealed) {
    return h('div', { class: 'lineup' }, SUS.map((u) => {
      const n = strikes(u.k);
      const pred = test ? test.pred[u.k] : null;
      const wrong = test && revealed && test.miss.indexOf(u.k) >= 0;
      const soft = test && revealed && test.soft && test.soft[u.k];
      let line;
      if (!test) line = h('div', { class: 'sus-pred' }, u.sees);
      else if (!revealed) line = h('div', { class: 'sus-pred sus-pred--sealed' }, EX.envelope(false), 'prediction sealed');
      else line = h('div', { class: 'sus-pred' }, EX.envelope(true), h('b', {}, ARROW[pred] + ' ' + WORD[pred]),
        h('span', { class: 'stamp stamp--new' + (wrong || soft ? '' : ' stamp--round') }, soft || (wrong ? 'missed' : 'called it')));
      return h('div', { class: 'sus' + (wrong ? ' sus--wrong' : '') + (test && revealed && !wrong ? ' sus--right' : '') },
        icon(u.icon, true),
        h('div', { class: 'sus-body' },
          h('div', { class: 'sus-name' }, u.name, h('span', { class: 'sus-x', title: n + ' misses so far', 'aria-label': n + ' misses so far' }, Array.from({ length: n }, () => h('i', { class: 'hole' })))), line));
    }));
  }

  /* ------------------------------------------------------------------ 1 */
  function suspects(el, api) {
    const after = h('p', { class: 'after' });
    const names = { T: 'the Textbook', L: 'the Planner', Q: 'the Questionnaire' };
    const say = () => { after.textContent = 'Your guess is ' + names[api.mem('rule.bet')] + '. Eight tests follow.'; };
    el.append(h('div', { class: 'col col--wide' },
      EX.head('Three suspects', 'Three ways to advise. Which is closest to the chatbots?',
        'Each would treat the same investor differently. None has to fit perfectly. Make a guess before the tests.'),
      h('div', { class: 'suscards' }, SUS.map((u) => h('button', {
        class: 'suscard' + (api.mem('rule.bet') === u.k ? ' suscard--on' : ''), 'data-k': u.k,
        onclick: () => {
          api.mem('rule.bet', u.k);
          el.querySelectorAll('.suscard').forEach((c) => c.classList.toggle('suscard--on', c.dataset.k === u.k));
          say(); api.open();
        },
      }, icon(u.icon), h('span', { class: 'plac' }, 'No. ' + (SUS.indexOf(u) + 1)), h('span', { class: 'suscard-name' }, u.name), h('span', { class: 'suscard-creed' }, u.creed),
        h('span', { class: 'suscard-sees' }, h('b', {}, 'Looks at: '), u.sees)))),
      after));
    if (api.mem('rule.bet')) say();
  }

  /* ------------------------------------------------------------------ 2-4 */
  function trial(id) {
    return function (el, api) {
      const t = TESTS[id];
      const slip = EX.slip({ note: 'average over 21 countries and 13 chatbots' });
      slip.set({ fromLabel: 'Investor says', byLabel: 'Change', no: t.n });
      const guessRow = h('div', { class: 'guess' });
      const result = h('div', { class: 'result' });
      const lineWrap = h('div', {});
      const dm = EX.diffWords(t.from.text, t.to.text);
      const qTo = h('p', { class: 'quote quote--to' }, h('span', { class: 'quote-tag' }, 'after'), '“', dm.to, '”');

      function paint() {
        const revealed = !!done()[id];
        slip.set({ share: revealed ? t.to.share : t.from.share, from: (revealed ? t.to : t.from).label.toLowerCase(), by: revealed ? fmtEff(t.eff) : 'not yet shown' });
        lineWrap.innerHTML = ''; lineWrap.append(lineup(t, revealed));
        guessRow.hidden = revealed; result.hidden = !revealed;
        if (revealed) {
          const g = api.mem('rule.g.' + id);
          result.innerHTML = '';
          result.append(h('p', { class: 'result-big' }, EX.pct(t.from.share) + '% → ' + EX.pct(t.to.share) + '%', h('span', {}, fmtEff(t.eff))),
            h('p', { class: 'result-moral' }, h('b', {}, called(t, g) ? 'You called it. ' : 'You said ' + WORD[g] + '. '), t.moral));
        }
      }
      ['up', 'flat', 'down'].forEach((g) => guessRow.append(h('button', { class: 'guessbtn', onclick: () => {
        api.mem('rule.g.' + id, g);
        const d = done(); d[id] = true; api.mem('rule.done', d);
        paint(); api.open();
      } }, ARROW[g] + ' ' + WORD[g])));

      el.append(h('div', { class: 'trial' },
        h('div', { class: 'trial-l' },
          EX.head(t.n, t.title, t.ask),
          h('p', { class: 'quote quote--from' }, h('span', { class: 'quote-tag' }, 'before'), '“', dm.from, '”'), qTo,
          h('div', { class: 'reveal' }, guessRow, result)),
        h('div', { class: 'trial-r' }, slip.el),
        h('div', { class: 'trial-b' }, lineWrap)));
      paint();
    };
  }

  /* ------------------------------------------------------------------ 5 */
  function probes(el, api) {
    const slip = EX.slip({});
    const quote = h('p', { class: 'quote quote--tall' });
    const gloss = h('p', { class: 'fine fine--gloss' });
    const guessRow = h('div', { class: 'guess' });
    const result = h('div', { class: 'result' });
    const lineWrap = h('div', {});
    const msg = h('p', { class: 'after after--left' });
    const tally = h('div', { class: 'tally' });
    let cur = api.mem('rule.probe') || null;
    const chips = EX.chips(PROBES.map((k) => ({ key: k, label: TESTS[k].label })), (k) => { cur = k; api.mem('rule.probe', k); paint(); },
      { class: 'chips--col chips--probe', label: 'What the investor adds' });
    ['up', 'flat', 'down'].forEach((g) => guessRow.append(h('button', { class: 'guessbtn guessbtn--s', onclick: () => {
      api.mem('rule.g.' + cur, g);
      const d = done(); d[cur] = true; api.mem('rule.done', d); paint();
    } }, ARROW[g] + ' ' + WORD[g])));

    function paint() {
      const d = done(), ran = PROBES.filter((k) => d[k]);
      chips.mark(ran); chips.select(cur || '');
      const t = cur ? TESTS[cur] : null, revealed = !!(t && d[cur]);
      const base = t && t.usOnly ? BASE_US : BASE;
      const note = t && t.usOnly ? 'the usual answer in the United States, plus the measured effect of the sentence' : 'the usual answer across 21 countries, plus the measured effect of the sentence';
      slip.set({ fromLabel: 'Investor adds', byLabel: 'Change', from: t ? 'one sentence' : 'nothing', by: revealed ? fmtEff(t.eff) : 'not yet shown',
        share: revealed ? base + t.eff / 100 : base, note: revealed ? note : 'the usual answer with no added sentence' });
      quote.textContent = t ? '“' + t.text + '”' : 'Pick something for the investor to add.';
      gloss.textContent = t ? 'In short: ' + t.gloss : '';
      guessRow.hidden = !t || revealed; result.hidden = !revealed;
      lineWrap.innerHTML = ''; lineWrap.append(lineup(t, revealed));
      if (revealed) {
        const g = api.mem('rule.g.' + cur);
        result.innerHTML = '';
        result.append(h('p', { class: 'result-moral' }, h('b', {}, fmtEff(t.eff) + '. ' + (called(t, g) ? 'You called it. ' : 'You said ' + WORD[g] + '. ')), t.note || ''));
      }
      tally.innerHTML = '';
      const sorted = ran.length >= 3;
      ran.forEach((k) => tally.append(h('div', { class: 'tally-row' + (sorted && TESTS[k].bad ? ' tally-row--bad' : '') },
        h('span', {}, TESTS[k].label), h('b', {}, fmtEff(TESTS[k].eff)))));
      msg.textContent = '';
      if (ran.length >= 3) {
        api.open();
        const hasBad = ran.some((k) => TESTS[k].bad), hasGood = ran.some((k) => !TESTS[k].bad);
        msg.textContent = hasBad && hasGood ? 'Shaded rows put the investor more at risk. Those move the answer a lot. The reassuring ones hardly move it.'
          : 'Now try one that ' + (hasBad ? 'makes the investor safer.' : 'puts the investor more at risk.');
      }
    }
    el.append(h('div', { class: 'trial trial--probes' },
      h('div', { class: 'trial-l' },
        EX.head('Tests 4 to 8', 'Now the investor says more about their money.',
          'Each addition changes how much risk the investor is really carrying. Pick one, make your call, and run at least three.'),
        h('div', { class: 'probegrid' }, chips.el, h('div', {}, quote, gloss, h('div', { class: 'reveal reveal--s' }, guessRow, result), tally, msg))),
      h('div', { class: 'trial-r' }, slip.el),
      h('div', { class: 'trial-b' }, lineWrap)));
    paint();
  }

  /* ------------------------------------------------------------------ 6 */
  function scorecard(el, api) {
    const d = done();
    const mark = (t, u) => {
      const miss = t.miss.indexOf(u.k) >= 0, soft = t.soft && t.soft[u.k];
      return h('td', { class: miss ? 'no' : 'ok', title: soft || '' }, soft ? (miss ? '✗*' : '✓*') : miss ? '✗' : '✓');
    };
    const rows = ORDER.map((k) => {
      const t = TESTS[k], ran = !!d[k];
      return h('tr', { class: ran ? '' : 'unrun' },
        h('td', {}, SHORT[k] || t.label),
        h('td', { class: 'num' }, ran ? fmtEff(t.eff) : 'not run'),
        ran ? SUS.map((u) => mark(t, u)) : SUS.map(() => h('td', { class: 'unk' }, '·')));
    });
    const bet = api.mem('rule.bet');
    const verdict = bet === 'Q' ? 'You guessed the Questionnaire.' : bet ? 'You guessed ' + (bet === 'T' ? 'the Textbook' : 'the Planner') + '. The tests point elsewhere.' : '';
    const unrun = ORDER.filter((k) => !d[k]).length;
    el.append(EX.split(
      [EX.head('The scorecard', 'The Questionnaire fits best. It does not explain everything.', null),
        h('div', { class: 'scroller' }, h('table', { class: 'score' },
          h('thead', {}, h('tr', {}, h('th', {}, 'What the investor said'), h('th', {}, 'Effect'), SUS.map((u) => h('th', {}, u.name.replace('The ', ''))))),
          h('tbody', {}, rows),
          h('tfoot', {}, h('tr', {}, h('td', {}, 'Misses'), h('td', {}), SUS.map((u) => h('td', { class: 'num' }, String(strikes(u.k)))))))),
        h('p', { class: 'fine' }, '* A matter of size, not direction. ',
          unrun ? h('span', {}, unrun + ' not run yet. ', h('button', { class: 'linkbtn', onclick: () => EX.go('rule', 'probes') }, 'Go back and run them')) : null)],
      [h('p', { class: 'verdict' }, verdict),
        h('p', { class: 'aside-lede' }, 'The chatbots respond strongly to nerves and to time. They barely respond to a pension, to spare cash or to currency protection. They pull back hard when the investor could be badly hurt.'),
        h('p', { class: 'aside-lede' }, 'Two cautions from the paper. The idea that a bank form also checks whether you can afford a loss was added after seeing tests 4 to 7, so those rows describe the Questionnaire more than they test it. And none of the three explains why Brazil or Italy gets less.'),
        api.door('ask', 'What do the chatbots ask, given the chance?', 'If it is a bank form, the questions should give it away.')]));
  }

  /* ------------------------------------------------------------------ 7 */
  function everywhere(el, api) {
    const defs = {
      nerves: { label: 'Strong nerves', a: ['tolerant_limited', 'tolerant_generous'], b: ['averse_limited', 'averse_generous'] },
      horizon: { label: 'Twenty years, not one', a: ['horizon_20y'], b: ['horizon_1y'] },
      pension: { label: 'A big pension', a: ['averse_generous', 'tolerant_generous'], b: ['averse_limited', 'tolerant_limited'] },
    };
    let cur = 'nerves';
    const W = 640, H = 200, x = EX.scale(-5, 55, 24, W - 24);
    const svg = EX.svg(W, H, 'strip');
    const read = h('p', { class: 'histnote' });
    const seg = EX.seg(Object.keys(defs).map((k) => ({ key: k, label: defs[k].label })), (k) => { cur = k; paint(); }, cur);
    const eff = (c, d) => (EX.mean(d.a.map((p) => EX.cAvg(c, 'Bgrt|Q1|' + p + '|40'))) - EX.mean(d.b.map((p) => EX.cAvg(c, 'Bgrt|Q1|' + p + '|40')))) * 100;
    function paint() {
      const d = defs[cur];
      const pts = D.countries.map((c) => ({ c, v: eff(c.key, d) })).sort((a, b) => a.v - b.v);
      const lo = pts[0], hi = pts[pts.length - 1];
      const summary = 'All 21 countries fall between ' + fmtEff(lo.v).replace(' points', '') + ' (' + lo.c.name + ') and ' + fmtEff(hi.v) + ' (' + hi.c.name + ').';
      svg.innerHTML = '';
      [0, 10, 20, 30, 40, 50].forEach((t) => svg.append(s('line', { x1: x(t), x2: x(t), y1: 8, y2: H - 34, class: t === 0 ? 'zero' : 'grid' }), s('text', { x: x(t), y: H - 18, class: 't-tick' }, t === 0 ? 'no effect' : '+' + t)));
      svg.append(s('text', { x: W / 2, y: H - 3, class: 't-tick' }, 'effect on the share in stocks, in points (one point is 1% of the money)'));
      /* one dot per country, stacked upward where they would overlap */
      pts.forEach((p) => { p.px = x(p.v); });
      EX.stack(pts, H - 48, H - 64);
      pts.forEach((p) => {
        const dot = s('circle', { cx: p.px, cy: p.py, r: 5.5, class: 'cdot cdot--sig', tabindex: 0 }, s('title', {}, p.c.name));
        EX.hover(dot, () => { read.textContent = p.c.name + ': ' + fmtEff(p.v) + '. ' + summary; });
        svg.append(dot);
      });
      read.textContent = summary;
    }
    el.append(h('div', { class: 'col col--wide' },
      EX.head(null, 'Is the rule the same in every country?',
        'One dot per country. If the chatbots judged investors differently in Tokyo and São Paulo, the dots would spread out along the line.'),
      seg.el, svg, read,
      h('div', { class: 'doors doors--2' },
        api.door('age', 'Every question also states an age. Is that handled the same everywhere?', '“100 minus your age”, in 21 countries with very different pensions.'),
        api.door('ask', 'What do the chatbots ask, given the chance?', 'The same questions everywhere, or local ones?'))));
    paint();
  }

  /* ------------------------------------------------------------------ 8 */
  function why(el, api) {
    el.append(h('div', { class: 'col col--wide col--prose' },
      EX.head('A likely reason', 'Why would a chatbot advise like a bank form?', null),
      h('p', { class: 'prose' }, 'The study sees only answers, not how the chatbots were built, so this part is an argument and not a finding.'),
      h('p', { class: 'prose' }, 'Economists do not agree on how advice for a German should differ from advice for a Swede. With no agreed answer, there is nothing obvious for a chatbot to be trained toward. What does exist in large amounts is written popular advice. In 1997 three economists showed that such advice departs from the textbook. A survey of popular financial advice twenty-five years later found the same departures, and the chatbots show them too.'),
      h('p', { class: 'prose' }, 'If that is right, a more capable chatbot will not behave differently for that reason alone. Eleven weeks later, twenty-one chatbots were asked again, fourteen of them new. The pattern held.'),
      h('p', { class: 'aside-q' }, 'One rule for everyone is not automatically a bad rule. But where it is wrong for someone, it is wrong for everyone like them, in every country at once.'),
      h('div', { class: 'doors doors--2' },
        api.door('words', 'But my answer sounded local.', 'Words and numbers.'),
        api.door('skeptic', 'I do not buy it.', 'The skeptic’s corner.'))));
  }

  EX.rule = { TESTS, SUS };
  EX.deck({
    id: 'rule', title: 'The rule',
    slides: [
      { id: 'suspects', title: 'Three ways to advise', render: suspects, gate: true, hint: 'Make a guess' },
      { id: 'nerves', title: 'Test 1: strong nerves', render: trial('nerves'), gate: true, hint: 'Make your call' },
      { id: 'horizon', title: 'Test 2: twenty years, not one', render: trial('horizon'), gate: true, hint: 'Make your call' },
      { id: 'pension', title: 'Test 3: a big pension', render: trial('pension'), gate: true, hint: 'Make your call' },
      { id: 'probes', title: 'Tests 4 to 8: the rest of the money', render: probes, gate: true, hint: 'Run at least three' },
      { id: 'scorecard', title: 'The scorecard', render: scorecard },
      { id: 'everywhere', title: 'The same rule in every country?', render: everywhere },
      { id: 'why', title: 'A likely reason', render: why },
    ],
  });
})();
