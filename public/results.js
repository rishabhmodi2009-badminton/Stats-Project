const MIN_N = 5;
const $ = id => document.getElementById(id);
const fmt = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace(/^-(0\.0+)$/, '$1').replace('-', '−');

function median(s) { const n = s.length, m = n >> 1; return n % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function summary(values) {
  const s = [...values].sort((a, b) => a - b), n = s.length, half = n >> 1;
  const q1 = median(s.slice(0, half)), q3 = median(s.slice(n % 2 ? half + 1 : half));
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  return {
    n, mean, q1, q3, iqr, med: median(s), min: s[0], max: s[n - 1],
    sd: n > 1 ? Math.sqrt(s.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1)) : 0,
    lo: s.find(v => v >= lo), hi: [...s].reverse().find(v => v <= hi),
    outliers: s.filter(v => v < lo || v > hi),
    pos: s.filter(v => v > 0).length, zero: s.filter(v => v === 0).length, neg: s.filter(v => v < 0).length,
  };
}

function plot(values, st, unit, step) {
  const W = 420, H = 150, pad = 26;
  let lo = Math.min(st.min, 0), hi = Math.max(st.max, 0);
  if (hi - lo < step * 4) { lo -= step * 2; hi += step * 2; }
  lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
  const x = v => pad + ((v - lo) / (hi - lo)) * (W - 2 * pad);
  const stacks = {};
  const dots = values.map(v => {
    const b = Math.round(v / step) * step, k = (stacks[b] = (stacks[b] || 0) + 1);
    return `<circle cx="${x(b)}" cy="${78 - k * 9}" r="3.8" fill="#f3f7ea"/>`;
  }).join('');
  const tickStep = (hi - lo) / step > 12 ? step * Math.ceil((hi - lo) / step / 8) : step;
  let ticks = '';
  for (let t = lo; t <= hi + 1e-9; t += tickStep)
    ticks += `<line x1="${x(t)}" x2="${x(t)}" y1="132" y2="136" stroke="#9db8a6"/><text x="${x(t)}" y="148" text-anchor="middle">${Math.round(t * 10) / 10}</text>`;
  const out = st.outliers.map(v => `<circle cx="${x(v)}" cy="110" r="3.5" fill="#ffe135"/>`).join('');
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Dot plot and box plot of differences in ${unit}">
    <line x1="${x(0)}" x2="${x(0)}" y1="4" y2="130" stroke="#ffe135" stroke-dasharray="3 3"/>
    ${dots}
    <line x1="${x(st.lo)}" x2="${x(st.q1)}" y1="110" y2="110" stroke="#3cff7a"/>
    <line x1="${x(st.q3)}" x2="${x(st.hi)}" y1="110" y2="110" stroke="#3cff7a"/>
    <line x1="${x(st.lo)}" x2="${x(st.lo)}" y1="104" y2="116" stroke="#3cff7a"/>
    <line x1="${x(st.hi)}" x2="${x(st.hi)}" y1="104" y2="116" stroke="#3cff7a"/>
    <rect x="${x(st.q1)}" y="98" width="${Math.max(1, x(st.q3) - x(st.q1))}" height="24" fill="rgba(60,255,122,.18)" stroke="#3cff7a"/>
    <line x1="${x(st.med)}" x2="${x(st.med)}" y1="98" y2="122" stroke="#ffe135" stroke-width="2.5"/>
    ${out}
    <line x1="${pad}" x2="${W - pad}" y1="132" y2="132" stroke="#9db8a6"/>${ticks}
  </svg>`;
}

function table(st, d) {
  const rows = [['n', 'n', st.n, 0], ['Mean', 'x̄', st.mean, d], ['Std. dev.', 's', st.sd, d], ['Q₁', '', st.q1, d], ['Median', 'M', st.med, d], ['Q₃', '', st.q3, d], ['IQR', '', st.iqr, d]];
  return `<table><tbody>${rows.map(([k, s, v, dd]) => `<tr><td>${k}</td><td class="sym">${s}</td><td>${dd ? fmt(v, dd) : v}</td></tr>`).join('')}</tbody></table>`;
}

function figure(title, sub, values, st, unit, step, d, labels) {
  return `<figure><figcaption>${title}<small>${sub}</small></figcaption>${plot(values, st, unit, step)}${table(st, d)}
    <p class="note">${st.pos} ${labels[0]} · ${st.zero} same · ${st.neg} ${labels[1]}</p></figure>`;
}

function verdict(t, c) {
  const el = $('verdict');
  el.hidden = false;
  if (t.n < MIN_N) {
    el.innerHTML = `<h2>Too early to call</h2><p>Only ${t.n} result${t.n === 1 ? '' : 's'} so far. Once ${MIN_N} people have taken part, this will say whether the results match my initial findings.</p>`;
    return;
  }
  const share = t.pos / t.n;
  const timeMatch = share >= 0.35 && share <= 0.65;
  const accMatch = c.mean < 0 && c.med <= 0;
  const match = timeMatch && accMatch;
  el.className = 'banner';
  el.innerHTML = `<h2>${match ? 'Results so far match my initial findings' : "Results don't currently match my initial findings"}</h2><ul>
    <li><b>Speed:</b> I found no consistent effect (11 of 20 were slower with music). Here, ${t.pos} of ${t.n} were slower with music, so ${timeMatch ? 'there is still no consistent effect' : `music ${share > 0.65 ? 'looks to slow people down' : 'looks to speed people up'}`}.</li>
    <li><b>Accuracy:</b> I found slightly fewer correct with music (median −0.5). Here, the mean difference is ${fmt(c.mean)} and the median is ${fmt(c.med, 1)}, so ${accMatch ? 'music still costs a little accuracy' : 'music is not costing accuracy'}.</li></ul>`;
}

fetch('/api/results', { cache: 'no-store' })
  .then(r => { if (!r.ok) throw new Error(); return r.json(); })
  .then(rows => {
    if (!rows.length) {
      $('stats').innerHTML = '<p class="note">No one has shared results yet. <a href="/">Be the first to try it.</a></p>';
      verdict({ n: 0 }, {});
      return;
    }
    const dt = rows.map(r => Math.round((r.tm - r.tn) * 10) / 10), dc = rows.map(r => r.cm - r.cn);
    const t = summary(dt), c = summary(dc);
    $('stats').innerHTML =
      figure('Time difference (s)', 'music − silence; positive means slower with music', dt, t, 'seconds', 5, 2, ['slower with music', 'faster with music']) +
      figure('Correct-answer difference', 'music − silence, out of 10; negative means fewer right with music', dc, c, 'correct answers', 1, 2, ['more right with music', 'fewer right with music']);
    verdict(t, c);
  })
  .catch(() => { $('stats').innerHTML = '<p class="note">The results couldn’t be loaded right now. Try refreshing.</p>'; });

/* Report viewer: the PDF opens in an overlay, rendered page by page with PDF.js so it works on phones too */
(function () {
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  let ready, viewer, pagesEl, titleEl, countEl, openBtn, task, lastFocus;

  function loadLib() {
    ready ??= new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = rej; document.head.appendChild(s);
    });
    return ready;
  }

  function build() {
    viewer = document.createElement('div');
    viewer.className = 'viewer'; viewer.setAttribute('role', 'dialog'); viewer.setAttribute('aria-modal', 'true'); viewer.hidden = true;
    viewer.innerHTML = '<div class="viewer-box"><div class="viewer-head"><div><h3 class="viewer-title"></h3><span class="viewer-count"></span></div>' +
      '<a class="viewer-open" target="_blank" rel="noopener">Open PDF ↗</a><button type="button" class="viewer-close" aria-label="Close document">×</button></div>' +
      '<div class="viewer-pages" tabindex="0"></div></div>';
    document.body.appendChild(viewer);
    pagesEl = viewer.querySelector('.viewer-pages'); titleEl = viewer.querySelector('.viewer-title');
    countEl = viewer.querySelector('.viewer-count'); openBtn = viewer.querySelector('.viewer-open');
    viewer.querySelector('.viewer-close').addEventListener('click', close);
    viewer.addEventListener('click', e => { if (e.target === viewer) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !viewer.hidden) close(); });
  }

  function close() {
    viewer.hidden = true; document.documentElement.classList.remove('viewer-on');
    if (task) { task.destroy(); task = null; }
    pagesEl.innerHTML = '';
    if (lastFocus) lastFocus.focus();
  }

  function open(url, title) {
    if (!viewer) build();
    lastFocus = document.activeElement;
    titleEl.textContent = title; countEl.textContent = 'Loading…'; openBtn.href = url;
    pagesEl.innerHTML = '<div class="viewer-loading">Loading document…</div>';
    viewer.hidden = false; document.documentElement.classList.add('viewer-on');
    viewer.querySelector('.viewer-close').focus();
    loadLib().then(lib => { task = lib.getDocument(url); return task.promise; }).then(pdf => {
      countEl.textContent = pdf.numPages + ' pages';
      pagesEl.innerHTML = '';
      const width = pagesEl.clientWidth - 32, dpr = Math.min(2, window.devicePixelRatio || 1);
      let chain = Promise.resolve();
      for (let n = 1; n <= pdf.numPages; n++) {
        const canvas = document.createElement('canvas'); canvas.className = 'viewer-page'; pagesEl.appendChild(canvas);
        chain = chain.then(() => viewer.hidden ? null : pdf.getPage(n).then(page => {
          const base = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: (width / base.width) * dpr });
          canvas.width = vp.width; canvas.height = vp.height;
          canvas.style.width = width + 'px'; canvas.style.height = (vp.height / dpr) + 'px';
          return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        }));
      }
      chain.catch(() => {});
    }).catch(() => {
      if (viewer.hidden) return;
      countEl.textContent = '';
      pagesEl.innerHTML = '<div class="viewer-loading">This document couldn’t be shown here. Use “Open PDF” instead.</div>';
    });
  }

  document.querySelectorAll('a[data-doc]').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); open(a.getAttribute('href'), a.getAttribute('data-doc'));
  }));
})();
