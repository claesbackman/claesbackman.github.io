/* Shared pieces: data lookups, the advice slip, colour scale, small chart helpers. */
(function () {
  'use strict';
  const EX = window.EX, D = EX.D, h = EX.h, s = EX.s;

  const CI = {}, MI = {};
  D.countries.forEach((c, i) => { CI[c.key] = i; });
  D.models.forEach((m, i) => { MI[m.key] = i; });
  EX.country = (key) => D.countries[CI[key]];
  EX.model = (key) => D.models[MI[key]];

  /* Mean recommended share for one country, one chatbot, one design cell. */
  EX.cell = function (country, model, key) {
    const a = D.grid[key || 'B|Q1|v1|40'];
    if (!a) return null;
    const v = a[CI[country] * D.models.length + MI[model]];
    return v == null ? null : v;
  };
  EX.pct = (v) => Math.round(v * 100);
  EX.usd = (n) => '$' + Math.round(n).toLocaleString('en-US');

  /* Sand for bonds, teal for stocks. Used wherever a share is shown as colour. */
  const A = [240, 224, 180], B = [20, 68, 84];
  EX.shade = function (v, lo, hi) {
    lo = lo === undefined ? 0.3 : lo; hi = hi === undefined ? 0.8 : hi;
    const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
    const c = A.map((a, i) => Math.round(a + (B[i] - a) * t));
    return 'rgb(' + c.join(',') + ')';
  };
  EX.inkOn = (v) => (v > 0.56 ? '#fbf7ee' : '#1c2230');

  /* The advice slip. Returns {el, set({share, from, by, note})}. */
  EX.slip = function (opts) {
    opts = opts || {};
    const num = h('span', { class: 'slip-n' }, '–');
    const stock = h('div', { class: 'bar-stock' });
    const bondLab = h('span', {}, 'bonds');
    const stockLab = h('span', {}, 'stocks');
    const unit = h('span', { class: 'slip-u' }, '% in stocks');
    const l1 = h('span', {}, 'Investor in '), l2 = h('span', {}, 'Answered by ');
    let rightWord = 'bonds';
    const from = h('b', {}), by = h('b', {});
    const note = h('div', { class: 'slip-foot' }, opts.note || 'average of 50 answers');
    const serial = h('span', { class: 'slip-no' }, '');
    const postWrap = h('div', { class: 'slip-post' });
    const stampRow = h('div', { class: 'slip-stamps' });
    let postKey = null;
    const el = h('div', { class: 'slip' + (opts.small ? ' slip--small' : '') },
      h('div', { class: 'slip-head' }, h('span', {}, 'Advice slip'), serial),
      h('div', { class: 'slip-meta' },
        h('div', {}, l1, from),
        h('div', {}, l2, by)),
      h('div', { class: 'slip-num' }, num, unit, postWrap),
      h('div', { class: 'bar', role: 'img' }, stock, h('i', { class: 'bar-rule', hidden: true })),
      h('div', { class: 'bar-legend' }, stockLab, bondLab),
      stampRow, note);
    let shown = null;
    function set(o) {
      if (o.from !== undefined) from.textContent = o.from;
      if (o.by !== undefined) by.textContent = o.by;
      if (o.note !== undefined) note.textContent = o.note;
      if (o.no !== undefined) serial.textContent = o.no || '';
      /* cell: [country key, chatbot key] prints the slip's serial number out of 273 */
      if (o.cell) {
        const ci = EX.D.countries.findIndex((c) => c.key === o.cell[0]), mi = EX.D.models.findIndex((m) => m.key === o.cell[1]);
        serial.textContent = ci >= 0 && mi >= 0 ? 'No. ' + (ci * EX.D.models.length + mi + 1) + ' / ' + EX.D.countries.length * EX.D.models.length : '';
      }
      /* post: {country, lang} inks the postmark. It changes with the place and the language, the number does not. */
      if (o.post !== undefined) {
        const k = o.post ? o.post.country + '|' + o.post.lang : null;
        if (k !== postKey) { postKey = k; postWrap.innerHTML = ''; if (o.post) postWrap.append(EX.postmark(o.post.country, o.post.lang)); }
      }
      if (o.stamps !== undefined) {
        const have = [...stampRow.children].map((e) => e.textContent);
        stampRow.classList.add('slip-stamps--on');
        stampRow.innerHTML = '';
        o.stamps.forEach((t) => stampRow.append(h('span', { class: 'stamp stamp--s' + (have.indexOf(t) < 0 ? ' stamp--new' : '') }, t)));
      }
      if (o.fromLabel !== undefined) l1.textContent = o.fromLabel + ' ';
      if (o.byLabel !== undefined) l2.textContent = o.byLabel + ' ';
      if (o.unit !== undefined) unit.textContent = o.unit;
      if (o.left !== undefined) stockLab.textContent = o.left;
      if (o.right !== undefined) rightWord = o.right;
      if (o.rule !== undefined) {
        const r = el.querySelector('.bar-rule');
        r.hidden = o.rule == null;
        if (o.rule != null) r.style.left = (o.rule * 100) + '%';
      }
      if (o.share != null) {
        const p = EX.pct(o.share);
        stock.style.width = (o.share * 100) + '%';
        bondLab.textContent = rightWord + ' ' + (100 - p) + '%';
        el.querySelector('.bar').setAttribute('aria-label', p + ' percent stocks, ' + (100 - p) + ' percent bonds');
        if (shown !== null && shown !== p) {
          num.classList.remove('tick'); void num.offsetWidth; num.classList.add('tick');
        }
        num.textContent = p; shown = p;
      }
    }
    return { el, set };
  };

  /* Linear scale. */
  EX.scale = (d0, d1, r0, r1) => (v) => r0 + (v - d0) / (d1 - d0) * (r1 - r0);

  /* Chip list. items: [{key,label,tag}]. Returns {el, select(key), mark(keys)}. */
  EX.chips = function (items, onpick, opts) {
    opts = opts || {};
    const el = h('div', { class: 'chips ' + (opts.class || ''), role: 'listbox', 'aria-label': opts.label || '' });
    const btn = {};
    items.forEach((it) => {
      btn[it.key] = h('button', { class: 'chip', role: 'option', onclick: () => onpick(it.key) },
        it.label, it.tag ? h('span', { class: 'chip-tag' }, it.tag) : null);
      el.append(btn[it.key]);
    });
    return {
      el,
      select(key) { for (const k in btn) { const on = k === key; btn[k].classList.toggle('chip--on', on); btn[k].setAttribute('aria-selected', on ? 'true' : 'false'); } },
      mark(keys) { for (const k in btn) btn[k].classList.toggle('chip--seen', keys.indexOf(k) >= 0); },
    };
  };

  /* Averages over the grid. */
  const mean = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s0, x) => s0 + x, 0) / v.length : null; };
  EX.mean = mean;
  EX.cAvg = (country, key) => mean(D.models.map((m) => EX.cell(country, m.key, key)));
  EX.mAvg = (model, key) => mean(D.countries.map((c) => EX.cell(c.key, model, key)));
  EX.pool = (key) => mean(D.grid[key] || []);

  /* Least squares with an intercept. */
  EX.ols = function (xs, ys) {
    const mx = mean(xs), my = mean(ys);
    let sxy = 0, sxx = 0, syy = 0;
    xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) * (x - mx); syy += (ys[i] - my) * (ys[i] - my); });
    const b = sxy / sxx;
    return { a: my - b * mx, b, r2: syy ? (sxy * sxy) / (sxx * syy) : 0, mx, my };
  };

  /* Slide furniture. */
  EX.head = (kicker, title, lede) => [
    kicker ? h('p', { class: 'kicker' }, kicker) : null,
    h('h1', { class: 'display display--s' }, title),
    lede ? h('p', { class: 'lede lede--s' }, lede) : null];
  EX.split = (left, right, cls) => h('div', { class: 'split ' + (cls || '') }, h('div', {}, left), h('div', { class: 'aside' }, right));
  EX.hover = (node, fn) => { ['mouseenter', 'focus', 'click'].forEach((ev) => node.addEventListener(ev, fn)); return node; };

  /* A bet. options: [{key, big, title, sub}]. Stores the pick and opens the gate. */
  EX.betCards = function (api, memKey, options, onpick) {
    const cards = h('div', { class: 'bet bet--' + options.length });
    function paint() {
      const b = api.mem(memKey);
      [...cards.children].forEach((c) => c.classList.toggle('betcard--on', c.dataset.key === b));
      cards.classList.toggle('bet--made', !!b);
      if (b && onpick) onpick(b);
    }
    options.forEach((o) => cards.append(
      h('button', { class: 'betcard', 'data-key': o.key, onclick: () => { api.mem(memKey, o.key); paint(); api.open(); } },
        o.big ? h('span', { class: 'betcard-big' }, o.big) : null,
        h('span', { class: 'betcard-title' }, o.title),
        o.sub ? h('span', { class: 'betcard-sub' }, o.sub) : null)));
    paint();
    return cards;
  };

  /* Segmented control. items: [{key,label}]. */
  EX.seg = function (items, onpick, cur) {
    const el = h('div', { class: 'seg', role: 'radiogroup' });
    const b = {};
    const api = { el, select(k) { for (const x in b) { b[x].classList.toggle('seg--on', x === String(k)); b[x].setAttribute('aria-checked', x === String(k)); } } };
    items.forEach((it) => { b[it.key] = h('button', { role: 'radio', onclick: () => { api.select(it.key); onpick(it.key); } }, it.label); el.append(b[it.key]); });
    if (cur !== undefined) api.select(cur);
    return api;
  };

  /* Stack dots that would overlap. pts: [{px}] sorted by px. Returns the y for each, given a baseline and room. */
  EX.stack = function (pts, base, room, gap) {
    const placed = [];
    pts.forEach((p) => {
      let lvl = 0;
      while (placed.some((q) => q.lvl === lvl && Math.abs(q.px - p.px) < (gap || 12))) lvl++;
      p.lvl = lvl; placed.push(p);
    });
    const top = Math.max(1, ...pts.map((p) => p.lvl));
    const step = Math.min(12, room / top);
    pts.forEach((p) => { p.py = base - p.lvl * step; });
    return pts;
  };

  EX.svg = (w, hgt, cls) => s('svg', { viewBox: '0 0 ' + w + ' ' + hgt, class: 'chart ' + (cls || ''), role: 'img' });
})();
