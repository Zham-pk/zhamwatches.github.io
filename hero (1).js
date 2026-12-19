/* ZHAM home hero slider.
   Slide 1: the ZHAM statement with a live watch (real time).
   Then: your own picture / video slides (Admin → Homepage & pages), then products the site picks by itself.
   Plain JavaScript, no library. It pauses when the tab is hidden, the slider is off-screen, the visitor hovers / touches / focuses it,
   or the phone asks for reduced motion. Swipe, arrow keys, dots and buttons all work. */
(function () {
  const Z = window.Z; if (!Z) return;
  (Z.ver = Z.ver || {}).hero = '20261218a';
  const { $, $$, esc } = Z;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // wait for the opening animation (if it is playing) before the slider starts moving
  const afterIntro = (fn) => {
    const root = document.documentElement;
    if (!root.classList.contains('intro-on')) return fn();
    const mo = new MutationObserver(() => { if (!root.classList.contains('intro-on')) { mo.disconnect(); setTimeout(fn, 250); } });
    mo.observe(root, { attributes: true, attributeFilter: ['class'] });
    setTimeout(() => { mo.disconnect(); fn(); }, 9000);
  };

  /* ---------- art: a watch that shows the real time ---------- */
  const watchSvg = () => {
    let rays = '', ticks = '', bats = '';
    for (let i = 0; i < 90; i++) rays += `<line x1="200" y1="298" x2="200" y2="194" transform="rotate(${i * 4} 200 320)" stroke-opacity="${i % 2 ? .05 : .12}"/>`;
    for (let i = 0; i < 60; i++) { const big = i % 5 === 0; if (!big) ticks += `<line x1="200" y1="196" x2="200" y2="191" transform="rotate(${i * 6} 200 320)"/>`; }
    for (let i = 0; i < 12; i++) {
      if (i === 3) continue;
      bats += i === 0
        ? `<rect x="192.5" y="206" width="6" height="32" rx="1" transform="rotate(0 200 320)"/><rect x="201.5" y="206" width="6" height="32" rx="1"/>`
        : `<rect x="196.5" y="208" width="7" height="30" rx="1" transform="rotate(${i * 30} 200 320)"/>`;
    }
    const d = new Date().getDate();
    return `<svg viewBox="0 70 400 500" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="zw-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F7EBC8"/><stop offset=".32" stop-color="#CDAE6E"/><stop offset=".66" stop-color="#8E7543"/><stop offset="1" stop-color="#E8D6A6"/></linearGradient>
<linearGradient id="zw-gold2" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F3E4BC"/><stop offset=".5" stop-color="#B99A5C"/><stop offset="1" stop-color="#E9D8A9"/></linearGradient>
<linearGradient id="zw-strap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1511"/><stop offset=".5" stop-color="#43372b"/><stop offset="1" stop-color="#1a1511"/></linearGradient>
<radialGradient id="zw-dial" cx=".42" cy=".34" r=".8"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".65" stop-color="#F1EADB"/><stop offset="1" stop-color="#E2D6BC"/></radialGradient>
<linearGradient id="zw-gloss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="zw-fade" gradientUnits="userSpaceOnUse" x1="0" y1="70" x2="0" y2="570"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".2" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="zw-mask" maskUnits="userSpaceOnUse" x="0" y="70" width="400" height="500"><rect x="0" y="70" width="400" height="500" fill="url(#zw-fade)"/></mask>
<clipPath id="zw-clip"><circle cx="200" cy="320" r="130"/></clipPath>
<filter id="zw-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="2" dy="4" stdDeviation="2.4" flood-color="#2b1f08" flood-opacity=".3"/></filter>
</defs>
<g mask="url(#zw-mask)"><path d="M152 60H248L255 235H145Z" fill="url(#zw-strap)"/><path d="M145 405H255L248 580H152Z" fill="url(#zw-strap)"/>
<g fill="none" stroke="#C9AA6A" stroke-opacity=".5" stroke-width="1" stroke-dasharray="5 5"><path d="M159 60L152.5 235M241 60L247.5 235M152.5 405L159 580M247.5 405L241 580"/></g>
<g fill="#0e0b08" stroke="#6e5a34" stroke-width="1"><circle cx="200" cy="506" r="4.2"/><circle cx="200" cy="530" r="4.2"/><circle cx="200" cy="554" r="4.2"/></g></g>
<g fill="url(#zw-gold)" stroke="#7b6232" stroke-opacity=".7" stroke-width=".8"><rect x="143" y="158" width="24" height="64" rx="8"/><rect x="233" y="158" width="24" height="64" rx="8"/><rect x="143" y="418" width="24" height="64" rx="8"/><rect x="233" y="418" width="24" height="64" rx="8"/>
<rect x="350" y="302" width="24" height="36" rx="6"/></g>
<g stroke="#7b6232" stroke-opacity=".7" stroke-width=".9"><path d="M356 306v28M362 306v28M368 306v28"/></g>
<circle cx="200" cy="320" r="152" fill="url(#zw-gold)" stroke="#7b6232" stroke-opacity=".8" stroke-width="1"/>
<circle cx="200" cy="320" r="141" fill="url(#zw-gold2)" stroke="#7b6232" stroke-opacity=".6" stroke-width=".8"/>
<circle cx="200" cy="320" r="133" fill="#d8c48f" stroke="#7b6232" stroke-opacity=".5" stroke-width=".8"/>
<circle cx="200" cy="320" r="130" fill="url(#zw-dial)"/>
<g clip-path="url(#zw-clip)" stroke="#8E7543" stroke-width="1">${rays}</g>
<g fill="none" stroke="#8E7543" stroke-opacity=".35" stroke-width=".8"><circle cx="200" cy="320" r="122"/><circle cx="200" cy="320" r="100"/></g>
<g stroke="#5b4a26" stroke-width=".9">${ticks}</g>
<g fill="url(#zw-gold)" stroke="#7b6232" stroke-opacity=".8" stroke-width=".7">${bats}</g>
<text x="200" y="266" text-anchor="middle" class="w-brand">ZHAM</text>
<text x="200" y="385" text-anchor="middle" class="w-small">PAKISTAN</text>
<rect x="289" y="307" width="36" height="26" rx="2" fill="#fff" stroke="#8E7543" stroke-width="1.2"/><text x="307" y="325.6" text-anchor="middle" class="w-date" data-w-date>${d}</text>
<g filter="url(#zw-sh)">
<g data-w-h><path d="M200 244L206.5 300L203 330H197L193.5 300Z" fill="url(#zw-gold)" stroke="#7b6232" stroke-width=".8"/><path d="M200 256V306" stroke="#FFF7DE" stroke-opacity=".85" stroke-width="1.6"/></g>
<g data-w-m><path d="M200 206L205.5 296L203 332H197L194.5 296Z" fill="url(#zw-gold)" stroke="#7b6232" stroke-width=".8"/><path d="M200 218V300" stroke="#FFF7DE" stroke-opacity=".85" stroke-width="1.6"/></g>
<g data-w-s><path d="M200 208V354" stroke="#111" stroke-width="1.4"/><path d="M200 338V362" stroke="#111" stroke-width="3.4"/><circle cx="200" cy="246" r="3.4" fill="#C9AA6A" stroke="#111" stroke-width=".8"/></g>
<circle cx="200" cy="320" r="6.6" fill="url(#zw-gold)" stroke="#7b6232" stroke-width=".8"/><circle cx="200" cy="320" r="2.2" fill="#111"/></g>
<g clip-path="url(#zw-clip)"><ellipse cx="152" cy="236" rx="148" ry="66" transform="rotate(-32 152 236)" fill="url(#zw-gloss)"/></g>
</svg>`;
  };
  const startClock = (svg) => {
    const H = $('[data-w-h]', svg), M = $('[data-w-m]', svg), S = $('[data-w-s]', svg), D = $('[data-w-date]', svg);
    const set = (el, a) => el.setAttribute('transform', `rotate(${a.toFixed(2)} 200 320)`);
    let t = null;
    const tick = (fixed) => {
      const n = fixed || new Date(), s = n.getSeconds(), m = n.getMinutes() + s / 60, h = (n.getHours() % 12) + m / 60;
      set(H, h * 30); set(M, m * 6); set(S, s * 6); if (D && !fixed) D.textContent = n.getDate();
    };
    return {
      on: false,
      start() { this.on = true; if (reduce) { tick(new Date(2026, 0, 17, 10, 9, 36)); return; } tick(); clearInterval(t); t = setInterval(tick, 1000); },
      stop() { this.on = false; clearInterval(t); t = null; }
    };
  };
  const monogramSvg = () => `<svg viewBox="0 0 400 500" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
<defs><pattern id="zm-twill" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="9" height="9" fill="#14110d"/><rect width="9" height="1.5" fill="#C9AA6A" fill-opacity=".45"/></pattern>
<linearGradient id="zm-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F8ECCB"/><stop offset=".5" stop-color="#CDAE6E"/><stop offset="1" stop-color="#8E7543"/></linearGradient></defs>
<rect width="400" height="500" fill="url(#zm-twill)"/>
<path d="M16 500V200a184 184 0 0 1 368 0V500" fill="none" stroke="#D8BE82" stroke-opacity=".8" stroke-width="1.3" stroke-dasharray="7 6"/>
<text x="200" y="376" text-anchor="middle" font-size="340" fill="url(#zm-gold)" style="font-family:var(--serif);font-weight:500">Z</text>
</svg>`;

  /* ---------- text helpers ---------- */
  const clean = (t) => String(t || '').replace(/[#*_`>]/g, '').replace(/^\s*-\s+/gm, '').replace(/\s+/g, ' ').trim();
  const firstSentence = (t, max) => {
    t = clean(t); if (!t) return '';
    const m = t.match(/^(.{20,}?[.!?])(\s|$)/); let s = m ? m[1] : t;
    if (s.length > max) { s = s.slice(0, max); s = s.slice(0, Math.max(s.lastIndexOf(' '), 40)).replace(/[,;:\s]+$/, '') + '…'; }
    return s;
  };
  const link = (h) => { h = String(h || '').trim(); if (!h) return ''; if (/^(https?:|mailto:|tel:)/i.test(h)) return h; if (/^[a-z][a-z0-9+.-]*:/i.test(h) || h.startsWith('//')) return ''; return Z.url(h.replace(/^\.?\//, '')); };

  /* ---------- the site picks products by itself (a simple ranking, not magic) ---------- */
  const hash = (s) => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  const rank = (all) => {
    const day = Math.floor(Date.now() / 864e5);                    // the order changes a little every day
    return all.filter((p) => p.images && p.images.length && p.active !== false && Z.stockOf(p) > 0)
      .map((p) => ({ p, s: (p.is_featured ? 5 : 0) + (p.is_bestseller ? 3 : 0) + (p.is_new ? 2.5 : 0) + (p.sale_price ? 1.5 : 0) + (p.images.length > 1 ? 1 : 0) + (hash(p.id + ':' + day) % 100) / 100 * 1.2 }))
      .sort((a, b) => b.s - a.s).map((x) => x.p);
  };
  const pickProducts = (all, n) => {
    const r = rank(all); if (!r.length) return [];
    const a = r.filter((p) => p.type === r[0].type), b = r.filter((p) => p.type !== r[0].type), out = [];
    for (let i = 0; out.length < n && (i < a.length || i < b.length); i++) { if (a[i]) out.push(a[i]); if (b[i] && out.length < n) out.push(b[i]); }
    return out;
  };

  /* ---------- slide builders ---------- */
  const productSlide = (p) => {
    const tag = p.sale_price ? 'Offer' : p.is_new ? 'New arrival' : p.is_bestseller ? 'Best seller' : p.is_featured ? 'Featured' : (p.type === 'watches' ? 'Watches' : 'Clothing');
    const desc = firstSentence(p.description, 118), url = Z.productUrl(p), watch = p.type === 'watches';
    const seal = p.sale_price ? `<span class="hs-seal" aria-hidden="true"><span>−${Math.round((1 - p.sale_price / p.price) * 100)}%<small>offer</small></span></span>` : p.is_new ? `<span class="hs-seal" aria-hidden="true"><span>New</span></span>` : '';
    return `<div class="hs-slide hs-product" data-kind="product" data-dur="6500" data-tint="${esc(Z.img(p.images[0]))}" style="--tint:184,155,98" role="group" aria-roledescription="slide">
  <div class="hs-bg" aria-hidden="true"></div>
  <div class="wrap hs-in"><div class="hs-copy"><p class="hs-tag">${tag}</p><h2 class="hs-title"><a href="${url}">${esc(p.title)}</a></h2>${desc ? `<p class="hs-desc">${esc(desc)}</p>` : '<p class="hs-desc" hidden></p>'}<p class="hs-price">${Z.priceHtml(p)}</p>
    <div class="ctas"><a class="btn" href="${url}">View product</a><a class="btn ghost" href="${Z.url(watch ? 'watches/' : 'clothing/')}">Shop all ${watch ? 'watches' : 'clothing'}</a></div></div>
    <a class="hs-pic" href="${url}" tabindex="-1" aria-hidden="true"><span class="hs-float"><span class="hs-frame"><img src="${esc(Z.img(p.images[0]))}" alt="" width="600" height="750" decoding="async"></span></span>${seal}</a></div></div>`;
  };
  const customSlide = (c) => {
    const video = c.kind === 'video', href = link(c.href), cta = c.cta || (href ? 'Shop now' : ''), dark = c.tone === 'dark';
    const focus = /^\d{1,3}% \d{1,3}%$/.test(c.focus || '') ? c.focus : '50% 50%';
    const src = Z.img(c.src);
    const media = video
      ? `<video class="hs-media" muted loop playsinline preload="metadata" ${c.poster ? `poster="${esc(Z.img(c.poster))}"` : ''} src="${esc(src)}${/#/.test(src) ? '' : '#t=0.1'}" aria-hidden="true" tabindex="-1"></video>`
      : `<img class="hs-media" src="${esc(src)}" alt="" decoding="async">`;
    return `<div class="hs-slide hs-custom tone-${dark ? 'dark' : 'light'}" data-kind="${video ? 'video' : 'image'}" data-tone="${dark ? 'dark' : 'light'}" data-dur="${video ? 9000 : 6500}" style="--focus:${focus}" role="group" aria-roledescription="slide">
  <div class="hs-bg" aria-hidden="true"><canvas class="hs-ambient" width="32" height="18"></canvas>${media}<span class="hs-scrim"></span></div>
  <div class="wrap hs-in"><div class="hs-copy">${c.title ? `<h2 class="hs-title">${esc(c.title)}</h2>` : ''}${c.text ? `<p class="hs-desc">${esc(c.text)}</p>` : ''}${cta && href ? `<div class="ctas"><a class="btn" href="${esc(href)}">${esc(cta)}</a></div>` : ''}</div></div></div>`;
  };
  const clothingSlide = () => `<div class="hs-slide hs-product" data-kind="art" data-dur="6500" role="group" aria-roledescription="slide" style="--tint:201,170,106">
  <div class="hs-bg" aria-hidden="true"></div>
  <div class="wrap hs-in"><div class="hs-copy"><p class="hs-tag">Clothing</p><h2 class="hs-title">Clothing, considered.</h2><p class="hs-desc">Shirts, trousers and formal wear for men and women, cut to sit well and to be worn all day.</p>
    <div class="ctas"><a class="btn" href="${Z.url('clothing/')}">Shop clothing</a><a class="btn ghost" href="${Z.url('women/')}">Shop women</a></div></div>
    <span class="hs-pic" aria-hidden="true"><span class="hs-float"><span class="hs-frame">${monogramSvg()}</span></span></span></div></div>`;

  /* ---------- colours and fitting that adjust by themselves ---------- */
  const sampleTint = (el, src) => {                               // dominant colour of the photo → a soft glow behind it (skipped if the picture blocks reading)
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 12; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 12, 12);
        const d = x.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0, w = 0;
        for (let i = 0; i < d.length; i += 4) { const R = d[i], G = d[i + 1], B = d[i + 2], mx = Math.max(R, G, B), mn = Math.min(R, G, B), sat = mx ? (mx - mn) / mx : 0, lum = (R + G + B) / 3, wt = .12 + sat * 2 * (lum > 25 && lum < 235 ? 1 : .2); r += R * wt; g += G * wt; b += B * wt; w += wt; }
        el.style.setProperty('--tint', `${Math.round(r / w)},${Math.round(g / w)},${Math.round(b / w)}`);
      } catch (e) { }
    };
    im.src = src;
  };
  const fitMedia = (slide) => {                                   // picture or video that does not match the screen shape: show all of it on a blurred copy of itself
    const m = $('.hs-media', slide); if (!m) return;
    const vp = slide.parentNode, cw = vp.clientWidth, ch = vp.clientHeight, w = m.naturalWidth || m.videoWidth, h = m.naturalHeight || m.videoHeight; if (!cw || !ch || !w || !h) return;
    const k = (w / h) / (cw / ch), contain = k < .62 || k > 1.6;
    slide.classList.toggle('fit-contain', contain);
    if (contain) paintAmbient(slide);
  };
  const paintAmbient = (slide) => { const m = $('.hs-media', slide), c = $('.hs-ambient', slide); if (!m || !c) return; try { c.getContext('2d').drawImage(m, 0, 0, c.width, c.height); } catch (e) { } };

  /* ---------- the slider ---------- */
  const mount = (root) => {
    if (!root) return null; if (root._hs) return root._hs;
    const vp = $('.hs-viewport', root), ui = $('.hs-ui', root), barsEl = $('.hs-bars', root), countEl = $('[data-hs-count]', root);
    const S = { slides: [$('.hs-slide', vp)], cur: 0, bars: [], user: reduce, hover: false, focus: false, touch: false, hidden: document.hidden, off: false, started: false };
    root.classList.toggle('is-still', reduce);
    const api = root._hs = { set, go: (i) => go(i, true), get count() { return S.slides.length; } };

    // art of slide 1
    const artBox = $('[data-hs-art]', S.slides[0]);
    if (artBox && !artBox.firstElementChild) {
      artBox.innerHTML = watchSvg();
      S.slides[0]._clock = startClock($('svg', artBox));
    }

    const running = () => !S.user && !S.hover && !S.focus && !S.touch && !S.hidden && !S.off && S.slides.length > 1 && S.started;
    const sync = () => {
      const on = running();
      root.classList.toggle('is-paused', !on);
      vp.setAttribute('aria-live', on ? 'off' : 'polite');
      const el = S.slides[S.cur], v = $('video', el);
      if (v) { if (!S.hidden && !S.off && !reduce && !saveData) { const p = v.play(); if (p && p.catch) p.catch(() => { }); } else v.pause(); }
      if (el._clock) { if (S.hidden || S.off) el._clock.stop(); else if (!el._clock.on) el._clock.start(); }
    };
    const enter = (el) => {
      if (el._clock) el._clock.start();
      if (el.dataset.tint && !el._tinted) { el._tinted = 1; sampleTint(el, el.dataset.tint); }
      root.dataset.tone = el.dataset.tone === 'light' ? 'light' : 'dark';
    };
    const leave = (el) => { if (el._clock) el._clock.stop(); const v = $('video', el); if (v) v.pause(); };
    const paintBars = () => {
      S.bars.forEach((b, i) => { b.classList.remove('on'); b.classList.toggle('done', i < S.cur); b.setAttribute('aria-current', i === S.cur ? 'true' : 'false'); });
      const b = S.bars[S.cur]; if (!b) return;
      b.firstElementChild.style.setProperty('--dur', (+S.slides[S.cur].dataset.dur || 6500) + 'ms');
      void b.offsetWidth; b.classList.add('on');
    };
    function go(n, user) {
      const N = S.slides.length; if (N < 2) return;
      n = (n + N) % N; if (n === S.cur) return;
      const prev = S.slides[S.cur]; prev.classList.remove('is-on'); prev.inert = true; prev.setAttribute('aria-hidden', 'true'); leave(prev);
      S.cur = n; const el = S.slides[n]; el.classList.add('is-on'); el.inert = false; el.removeAttribute('aria-hidden'); enter(el);
      if (countEl) countEl.innerHTML = `<b>${String(n + 1).padStart(2, '0')}</b> / ${String(N).padStart(2, '0')}`;
      paintBars(); sync();
      if (user && !reduce) { /* a manual move restarts that slide's timer */ }
    }
    function set(extra) {                                          // extra = [html strings]; called once the catalogue has loaded
      S.slides.slice(1).forEach((s) => s.remove());
      S.slides.length = 1;
      extra.forEach((h) => { const t = document.createElement('div'); t.innerHTML = h.trim(); const el = t.firstElementChild; el.inert = true; el.setAttribute('aria-hidden', 'true'); vp.appendChild(el); S.slides.push(el); });
      const N = S.slides.length;
      S.slides.forEach((s, i) => s.setAttribute('aria-label', `${i + 1} of ${N}`));
      S.slides[0].dataset.dur = S.slides[0].dataset.dur || '7000';
      S.slides.forEach((s) => { const m = $('.hs-media', s); if (m) { const f = () => fitMedia(s); m.addEventListener(m.tagName === 'VIDEO' ? 'loadeddata' : 'load', f); if (m.complete && m.naturalWidth) f(); const v = m.tagName === 'VIDEO' ? m : null; if (v) v.addEventListener('timeupdate', () => { if (s.classList.contains('fit-contain') && s.classList.contains('is-on')) paintAmbient(s); }); } });
      S.cur = 0; S.slides[0].classList.add('is-on');
      barsEl.innerHTML = S.slides.map((s, i) => `<button type="button" class="hs-bar" data-i="${i}" aria-label="Show slide ${i + 1} of ${N}"><i></i></button>`).join('');
      S.bars = $$('.hs-bar', barsEl);
      if (countEl) countEl.innerHTML = `<b>01</b> / ${String(N).padStart(2, '0')}`;
      ui.hidden = N < 2; paintBars();
      afterIntro(() => { S.started = true; paintBars(); sync(); });
    }

    // controls
    barsEl.addEventListener('click', (e) => { const b = e.target.closest('.hs-bar'); if (b) go(+b.dataset.i, true); });
    $('[data-hs-prev]', root).addEventListener('click', () => go(S.cur - 1, true));
    $('[data-hs-next]', root).addEventListener('click', () => go(S.cur + 1, true));
    const pb = $('[data-hs-pause]', root);
    pb.addEventListener('click', () => { S.user = !S.user; if (!S.user) root.classList.remove('is-still'); pb.setAttribute('aria-pressed', String(S.user)); pb.setAttribute('aria-label', S.user ? 'Play automatic slideshow' : 'Pause automatic slideshow'); if (!S.user) paintBars(); sync(); });
    if (reduce) { pb.setAttribute('aria-pressed', 'true'); pb.setAttribute('aria-label', 'Play automatic slideshow'); }
    barsEl.addEventListener('animationend', (e) => { if (e.target.parentNode === S.bars[S.cur] && running()) go(S.cur + 1); });
    root.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { go(S.cur + 1, true); } else if (e.key === 'ArrowLeft') { go(S.cur - 1, true); } });

    // pause rules
    root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { S.hover = true; sync(); } });
    root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { S.hover = false; sync(); } });
    root.addEventListener('focusin', (e) => { let kb = true; try { kb = e.target.matches(':focus-visible'); } catch (x) { } S.focus = kb; sync(); });   // only keyboard focus pauses it: tapping an arrow must not leave the slideshow stopped
    root.addEventListener('focusout', () => { S.focus = false; sync(); });
    document.addEventListener('visibilitychange', () => { S.hidden = document.hidden; sync(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { S.off = !e.isIntersecting; sync(); }, { threshold: .3 }).observe(root);

    // swipe (vertical scrolling stays free) + press and hold to pause
    let sx = 0, sy = 0, dragging = false, moved = false;
    vp.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; sx = e.clientX; sy = e.clientY; dragging = true; moved = false; if (e.pointerType !== 'mouse') { S.touch = true; sync(); } });
    const end = (e) => {
      if (!dragging) return; dragging = false; if (S.touch) { S.touch = false; sync(); }
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (e.type === 'pointerup' && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { moved = true; go(S.cur + (dx < 0 ? 1 : -1), true); }
    };
    vp.addEventListener('pointerup', end); vp.addEventListener('pointercancel', end);
    vp.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    vp.addEventListener('dragstart', (e) => e.preventDefault());

    // the product photo follows the pointer a little (desktop mouse only)
    if (fine && !reduce) {
      let raf = 0;
      root.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || raf) return;
        raf = requestAnimationFrame(() => { raf = 0; const r = root.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5, el = S.slides[S.cur]; el.style.setProperty('--px', (x * -26).toFixed(1) + 'px'); el.style.setProperty('--py', (y * -18).toFixed(1) + 'px'); });
      });
    }
    let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => S.slides.forEach(fitMedia), 200); });

    // first slide is on screen already
    S.slides[0].classList.add('is-on'); enter(S.slides[0]);
    if (countEl) countEl.innerHTML = '<b>01</b> / 01';
    return api;
  };

  /* what Home asks for: build the slider from the catalogue and the owner's slides */
  const build = (root, data) => {
    const api = mount(root); if (!api) return;
    const all = data.products || [], custom = (data.slides || []).filter((c) => c && c.src && (c.kind === 'video' || c.kind === 'image')).slice(0, 4);
    const prods = pickProducts(all, Math.max(0, 6 - custom.length)).slice(0, custom.length ? 3 : 4);
    const extra = [...custom.map(customSlide), ...prods.map(productSlide)];
    if (extra.length < 2) extra.push(clothingSlide());
    api.set(extra);
    return api;
  };

  Z.hero = { mount, build, rank, pickProducts, firstSentence };
  const auto = $('[data-hs]'); if (auto) mount(auto);               // slide 1 comes alive straight away (live watch)
  const h1 = $('h1[data-hero-title]'); if (h1 && Z.splitText && !h1.dataset.split) Z.splitText(h1);   // headline letters rise in (also when an older motion.js is live)
})();
