/* The Counter: the office's paperwork. Three advisors drawn as characters,
   the postmark on a slip, the sealed envelope and a word-level before/after marker. */
(function () {
  'use strict';
  const EX = window.EX, h = EX.h;

  const svgFrom = (markup) => { const d = document.createElement('div'); d.innerHTML = markup; return d.firstElementChild; };

  /* ---------------------------------------------------------------- characters */
  const BODY = {
    /* The Textbook: a hardback with spectacles and the 1969 formula on its cover. */
    book: '<ellipse class="sh" cx="75" cy="170" rx="46" ry="5"/><g class="body">' +
      '<path class="l leg" d="M58 150v18h-8M92 150v18h8"/>' +
      '<path class="f" d="M40 30h62l10 8v112l-10-6H40z"/><path class="o" d="M36 34h62v116H36z"/>' +
      '<path class="l" d="M36 34l4-4M98 34l4-4"/><path class="t" d="M44 34v116"/>' +
      '<rect class="f fine" x="52" y="44" width="38" height="14" rx="1"/><text class="fine" x="71" y="54" text-anchor="middle">1969</text>' +
      '<circle class="o" cx="61" cy="82" r="8"/><circle class="o" cx="83" cy="82" r="8"/>' +
      '<path class="l" d="M69 82h6M53 80l-9-3M91 80l8-3"/>' +
      '<circle class="k" cx="62" cy="83" r="2.2"/><circle class="k" cx="84" cy="83" r="2.2"/>' +
      '<path class="l" d="M66 100h12"/>' +
      '<text class="fine frm" x="71" y="124" text-anchor="middle">μ − r</text><path class="t" d="M54 128h34"/>' +
      '<text class="fine frm" x="71" y="140" text-anchor="middle">γσ²</text>' +
      '<path class="rib" d="M86 30v-9l4 3 4-3v9"/></g>',
    /* The Planner: a ring binder with index tabs and a pencil behind the ear. */
    ledger: '<ellipse class="sh" cx="75" cy="170" rx="52" ry="5"/><g class="body">' +
      '<path class="l leg" d="M56 150v18h-8M96 150v18h8"/>' +
      '<path class="f" d="M112 62h14v18h-14zM112 84h17v18h-17zM112 106h12v18h-12z"/>' +
      '<path class="o" d="M28 48h84v102H28z"/><path class="f" d="M28 48h14v102H28z"/>' +
      '<circle class="o" cx="35" cy="66" r="3.5"/><circle class="o" cx="35" cy="99" r="3.5"/><circle class="o" cx="35" cy="132" r="3.5"/>' +
      '<path class="t" d="M116 71h6M116 93h9M116 115h4"/>' +
      '<circle class="k" cx="70" cy="84" r="2.6"/><circle class="k" cx="92" cy="84" r="2.6"/>' +
      '<path class="l" d="M63 76l10-2M87 74l10 2"/><path class="l" d="M72 100q8 5 17 0"/>' +
      '<path class="t" d="M52 116h50M52 126h50M52 136h34M78 110v32"/>' +
      '<path class="o" d="M96 20l8 3-10 30-6 4-2-7z"/><path class="k" d="M88 57l-2-7 6 3z"/></g>',
    /* The Questionnaire: a clipboard whose eyes are two tick boxes, one ticked, with a pen on a chain. */
    form: '<ellipse class="sh" cx="75" cy="170" rx="44" ry="5"/><g class="body">' +
      '<path class="l leg" d="M60 150v18h-8M90 150v18h8"/>' +
      '<path class="f" d="M34 38h82v112H34z"/><path class="o" d="M41 46h68v97H41z"/>' +
      '<path class="f" d="M58 30h34v14H58z"/><path class="o" d="M68 22h14v10H68z"/>' +
      '<rect class="o" x="54" y="66" width="15" height="15" rx="2"/><rect class="o" x="81" y="66" width="15" height="15" rx="2"/>' +
      '<path class="l tick" d="M57 73l4 4 7-9"/><circle class="k" cx="89" cy="74" r="2.4"/>' +
      '<path class="l" d="M64 94q11 8 22 0"/>' +
      '<path class="t" d="M52 110h4M62 110h36M52 120h4M62 120h36M52 130h4M62 130h24"/>' +
      '<path class="t chain" d="M116 60q14 20 4 44q-6 14 4 26"/><path class="o" d="M121 128l6 2-6 24-5 3-1-6z"/></g>',
  };
  EX.character = function (kind, small) {
    return svgFrom('<svg class="chr chr--' + kind + (small ? ' chr--s' : '') + '" viewBox="' + (small ? '20 14 116 140' : '0 0 150 180') +
      '" aria-hidden="true" focusable="false">' + BODY[kind] + '</svg>');
  };

  /* ---------------------------------------------------------------- postmark */
  let uid = 0;
  EX.postmark = function (country, lang) {
    const id = 'pm' + (++uid);
    const words = country.toUpperCase().split(' ');
    const lines = words.length === 2 ? words : [country.toUpperCase()];
    const longest = Math.max(...lines.map((w) => w.length));
    const size = Math.min(lines.length === 2 ? 11 : 16, 62 / (longest * 0.6));
    const tongue = 'IN ' + String(lang || '').replace(/\s*\(.*\)/, '').toUpperCase();
    /* each place gets its own slightly crooked strike */
    let hsh = 0; for (const ch of country + lang) hsh = (hsh * 31 + ch.charCodeAt(0)) % 997;
    const rot = -16 + (hsh % 13);
    const big = lines.length === 2
      ? '<text class="big" x="40" y="39" text-anchor="middle" style="font-size:' + size.toFixed(1) + 'px">' + lines[0] + '</text>' +
        '<text class="big" x="40" y="' + (39 + size).toFixed(1) + '" text-anchor="middle" style="font-size:' + size.toFixed(1) + 'px">' + lines[1] + '</text>'
      : '<text class="big" x="40" y="' + (40 + size * 0.36).toFixed(1) + '" text-anchor="middle" style="font-size:' + size.toFixed(1) + 'px">' + lines[0] + '</text>';
    const el = svgFrom('<svg class="post" viewBox="0 0 80 80" role="img" aria-label="Postmark: asked from ' + country + ', in ' + tongue.slice(3).toLowerCase() + '">' +
      '<circle cx="40" cy="40" r="37.5"/><path class="band" d="M5 29h70M5 53h70"/>' +
      '<path id="' + id + 'a" class="arc" d="M12 40a28 28 0 0 1 56 0"/><path id="' + id + 'b" class="arc" d="M9 40a31 31 0 0 0 62 0"/>' +
      '<text><textPath href="#' + id + 'a" startOffset="50%" text-anchor="middle">ASKED FROM</textPath></text>' +
      '<text><textPath href="#' + id + 'b" startOffset="50%" text-anchor="middle" dominant-baseline="hanging">' + tongue + '</textPath></text>' + big + '</svg>');
    el.style.setProperty('--rot', rot + 'deg');
    return el;
  };

  /* ---------------------------------------------------------------- counter windows
     One small drawing per deck, shown on every door that leads to it. */
  const ICON = {
    rule: '<rect x="9" y="8" width="22" height="27" rx="2"/><rect x="15" y="5" width="10" height="6" rx="1.5"/><path class="hot" d="M14 20l3 3 5-6"/><path d="M14 29h12"/>',
    benchmark: '<path d="M20 8v24M12 32h16M8 13h24"/><path d="M8 13l-4 9a4 4 0 0 0 8 0zM32 13l-4 9a4 4 0 0 0 8 0z"/>',
    words: '<path d="M6 9h28v17H18l-7 6v-6H6z"/><path d="M11 15h18M11 20h11"/>',
    questions: '<path d="M6 20L20 8l14 12M10 18v14h20V18M17 32v-8h6v8"/>',
    skeptic: '<circle cx="17" cy="17" r="9"/><path d="M24 24l9 9"/>',
    sandbox: '<path d="M8 12h24M8 20h24M8 28h24"/><circle cx="15" cy="12" r="3"/><circle cx="26" cy="20" r="3"/><circle cx="12" cy="28" r="3"/>',
    ask: '<rect x="9" y="6" width="22" height="28" rx="2"/><path d="M16 16a4 4 0 1 1 6 3.5c-1.5 1-2 1.8-2 3.5"/><circle class="dotk" cx="20" cy="28" r="1.3"/>',
    age: '<path d="M11 7h18M11 33h18M13 7c0 8 14 9 14 26M27 7c0 8-14 9-14 26"/>',
  };
  EX.doorIcon = (id) => (ICON[id] ? svgFrom('<svg class="door-ico" viewBox="0 0 40 40" aria-hidden="true">' + ICON[id] + '</svg>') : null);

  /* ---------------------------------------------------------------- envelope */
  EX.envelope = function (open) {
    return svgFrom('<svg class="env' + (open ? ' env--open' : '') + '" viewBox="0 0 24 20" aria-hidden="true">' +
      (open ? '<path class="sheet" d="M6 9V2h12v7"/><path d="M8 5h8"/><path d="M2 9h20v10H2zM2 9l10 6 10-6"/>'
        : '<path d="M2 5h20v14H2zM2 5l10 8 10-8"/><circle class="seal" cx="12" cy="13" r="2.6"/>') + '</svg>');
  };

  /* ---------------------------------------------------------------- before / after
     Marks the words that differ between two versions of a sentence (longest common subsequence). */
  EX.diffWords = function (a, b) {
    const A = a.split(' '), B = b.split(' '), norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
    const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = norm(A[i]) === norm(B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const keepA = new Array(n).fill(false), keepB = new Array(m).fill(false);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (norm(A[i]) === norm(B[j])) { keepA[i++] = true; keepB[j++] = true; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    }
    const build = (W, keep, cls) => {
      const f = document.createDocumentFragment();
      let k = 0;
      while (k < W.length) {
        let e = k; while (e < W.length && keep[e] === keep[k]) e++;
        const txt = W.slice(k, e).join(' ');
        if (k) f.append(' ');
        f.append(keep[k] ? txt : h('mark', { class: cls }, txt));
        k = e;
      }
      return f;
    };
    return { from: build(A, keepA, 'chg chg--old'), to: build(B, keepB, 'chg') };
  };
})();
