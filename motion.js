/* ZHAM motion — coverflow carousel, scroll reveal, grid focus.
   Loaded after app.js on every page. Everything here is decoration:
   if this file fails, the store still works. Respects "reduce motion". */
(function () {
  const Z = window.Z; if (!Z) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const pad = (n) => String(n).padStart(2, '0');

  /* ------------------------------------------------------------
     Coverflow: the centre item is large, neighbours are smaller and
     peek in from the sides. Swipe / drag, arrows, keys, auto-advance.
     markup contract (see pages.js):
       root .cf  >  .cf-stage > .cf-track > .cf-item*
       optional inside root: [data-cf-prev] [data-cf-next] [data-cf-count]
                             [data-cf-pause] [data-cf-progress] [data-cf-dashes] .cf-cursor
     ------------------------------------------------------------ */
  Z.coverflow = function (root, o = {}) {
    const track = root.querySelector('.cf-track'); if (!track) return { go() {} };
    const items = [...track.children]; const n = items.length;
    const reach = o.reach == null ? 2 : o.reach;
    const q = (s) => root.querySelector(s);
    const prevBtn = q('[data-cf-prev]'), nextBtn = q('[data-cf-next]'), count = q('[data-cf-count]'), pauseBtn = q('[data-cf-pause]');
    const prog = q('[data-cf-progress]'), dashes = [...root.querySelectorAll('[data-cf-dashes] button')], cursor = q('.cf-cursor');
    let cur = Math.max(0, Math.min(o.start || 0, n - 1)), timer = 0, playing = !!o.autoplay && !reduce && n > 1, hold = false, offscreen = false, suppress = false;
    const last = new Map();

    const off = (i) => { let d = i - cur; if (n > 2) { const h = n / 2; if (d > h) d -= n; else if (d < -h) d += n; } return d; };

    const render = () => {
      items.forEach((el, i) => {
        const d = off(i), a = Math.abs(d), prev = last.get(el);
        const wrapped = prev !== undefined && Math.abs(d - prev) > reach + 1;       // jumped from one end to the other: don't animate across the stage
        if (wrapped) el.style.transition = 'none';
        el.style.setProperty('--o', d); el.style.setProperty('--a', Math.min(a, reach + 1));
        el.dataset.a = Math.min(a, reach + 1);
        el.setAttribute('aria-hidden', a === 0 ? 'false' : 'true');
        el.querySelectorAll('a,button,video').forEach((x) => { x.tabIndex = a === 0 ? 0 : -1; });
        if (el.tagName === 'A') el.tabIndex = a === 0 ? 0 : -1;
        if (wrapped) { void el.offsetWidth; el.style.transition = ''; }
        last.set(el, d);
      });
      if (count) count.textContent = `${pad(cur + 1)} / ${pad(n)}`;
      dashes.forEach((b, i) => b.setAttribute('aria-current', i === cur));
      if (prevBtn) prevBtn.disabled = n < 2; if (nextBtn) nextBtn.disabled = n < 2;
      if (o.onChange) o.onChange(cur, items[cur]);
    };

    const stopProg = () => { if (prog) prog.classList.remove('run'); };
    const schedule = () => {
      clearTimeout(timer); stopProg();
      if (!playing || hold || offscreen || document.hidden || n < 2) return;
      if (prog) { prog.style.setProperty('--dur', o.autoplay + 'ms'); void prog.offsetWidth; prog.classList.add('run'); }
      timer = setTimeout(() => go(cur + 1), o.autoplay);
    };
    const go = (i) => { cur = ((i % n) + n) % n; render(); schedule(); };

    if (prevBtn) prevBtn.addEventListener('click', () => go(cur - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => go(cur + 1));
    if (pauseBtn) {
      if (!o.autoplay || n < 2) pauseBtn.hidden = true;
      pauseBtn.setAttribute('aria-pressed', !playing);
      pauseBtn.addEventListener('click', () => { playing = !playing; pauseBtn.setAttribute('aria-pressed', !playing); pauseBtn.setAttribute('aria-label', playing ? 'Pause automatic slideshow' : 'Play automatic slideshow'); schedule(); });
    }
    root.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); } else if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); } });

    // click a side item to bring it to the centre; click the centre item to follow its link
    track.addEventListener('click', (e) => {
      if (suppress) { e.preventDefault(); e.stopPropagation(); return; }
      const it = e.target.closest('.cf-item'); if (!it) return;
      const i = items.indexOf(it); if (i !== cur && off(i) !== 0) { e.preventDefault(); go(i); }
    }, true);

    // drag / swipe (vertical scrolling is left to the browser: touch-action: pan-y)
    let sx = null, sy = 0, dx = 0;
    const move = (e) => { if (sx === null) return; dx = e.clientX - sx; if (Math.abs(dx) > 8) track.classList.add('drag'); };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      track.classList.remove('drag');
      if (sx !== null && Math.abs(dx) > 8) { suppress = true; setTimeout(() => { suppress = false; }, 60); }
      if (sx !== null && Math.abs(dx) > 42) go(cur + (dx < 0 ? 1 : -1));
      sx = null; hold = finePointer && root.matches(':hover'); schedule();
    };
    track.addEventListener('pointerdown', (e) => {
      if (e.button || n < 2) return; if (e.target.closest('video')) { const v = e.target.closest('video'); const r = v.getBoundingClientRect(); if (e.clientY > r.bottom - 56) return; }
      sx = e.clientX; sy = e.clientY; dx = 0; hold = true; clearTimeout(timer); stopProg();
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    track.addEventListener('dragstart', (e) => e.preventDefault());

    // pause while the visitor is looking closely or the slideshow is off screen
    root.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hold = true; clearTimeout(timer); stopProg(); } });
    root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && sx === null) { hold = false; schedule(); } });
    root.addEventListener('focusin', () => { hold = true; clearTimeout(timer); stopProg(); });
    root.addEventListener('focusout', () => { hold = false; schedule(); });
    document.addEventListener('visibilitychange', schedule);
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { offscreen = !en.isIntersecting; schedule(); }, { threshold: 0.2 }).observe(root);

    // round cursor that follows the mouse over the stage ("Drag" / "View")
    if (cursor && finePointer && !reduce) {
      const stage = q('.cf-stage'); let raf = 0, x = 0, y = 0;
      const place = () => { raf = 0; cursor.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`; };
      stage.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = stage.getBoundingClientRect(); x = e.clientX - r.left; y = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(place);
        const it = e.target.closest('.cf-item'); cursor.textContent = it && it.dataset.a === '0' ? (o.cursorCentre || 'View') : 'Drag';
        cursor.classList.add('on');
      });
      stage.addEventListener('pointerleave', () => cursor.classList.remove('on'));
    }

    render(); schedule();
    return { go, get index() { return cur; }, items };
  };

  /* ------------------------------------------------------------
     Scroll reveal: headings and cards rise softly as they enter view.
     Only added by script, so with scripts off everything stays visible.
     ------------------------------------------------------------ */
  if (!reduce && 'IntersectionObserver' in window) {
    const SEL = '.sec-head, .pcard, .tile, .tile2, .story-in > *, .strip li, .editorial .copy, .editorial .pic, .video-box, [data-reviews] > *, .empty';
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    const scan = () => {
      document.querySelectorAll(SEL).forEach((el) => {
        if (el.dataset.rv) return; el.dataset.rv = '1';
        const sibs = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(SEL)) : [el];
        el.style.setProperty('--d', (sibs.indexOf(el) % 4) * 90 + 'ms');
        el.classList.add('rv'); io.observe(el);
      });
    };
    let queued = false;
    const queue = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; scan(); }); };
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    queue();
  }

  /* ------------------------------------------------------------
     Page fade-out on internal links (the fade-in is pure CSS).
     Skips new-tab, modified clicks, downloads and links on the same page.
     ------------------------------------------------------------ */
  if (!reduce) {
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target || a.hasAttribute('download')) return;
      let u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault(); document.body.classList.add('leaving'); setTimeout(() => { location.href = u.href; }, 170);
    });
    addEventListener('pageshow', (e) => { if (e.persisted) document.body.classList.remove('leaving'); });
  }
})();


/* ZHAM luxe — scroll progress line, header glass, pointer light on the hero,
   magnetic buttons and a slow photo drift. Decoration only: wrapped in try/catch,
   so if anything here fails the store keeps working exactly as before. */
(function () {
  try {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const hdr = document.querySelector('.site-header');
    const hero = document.querySelector('.hero');
    const bar = document.createElement('div');
    bar.className = 'zl-progress'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let queued = false;
    const update = () => {
      queued = false;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
      if (hdr) hdr.classList.toggle('is-stuck', y > 24);
      if (reduce) return;
      document.querySelectorAll('[data-editorial-img]').forEach((img) => {
        const box = img.parentElement.getBoundingClientRect();
        if (box.bottom < -120 || box.top > innerHeight + 120) return;
        const c = (box.top + box.height / 2 - innerHeight / 2) / innerHeight;       // about -1 .. 1 while on screen
        img.style.setProperty('--py', (c * -24).toFixed(1) + 'px');
      });
    };
    const kick = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    update();

    if (fine && !reduce) {
      // light pool that follows the pointer over the hero
      if (hero) {
        let raf = 0, x = 78, y = 12;
        hero.addEventListener('pointermove', (e) => {
          if (e.pointerType !== 'mouse') return;
          const r = hero.getBoundingClientRect();
          x = ((e.clientX - r.left) / r.width) * 100; y = ((e.clientY - r.top) / r.height) * 100;
          if (!raf) raf = requestAnimationFrame(() => { raf = 0; hero.style.setProperty('--mx', x.toFixed(1) + '%'); hero.style.setProperty('--my', y.toFixed(1) + '%'); });
        });
      }
      // buttons lean a little towards the cursor
      document.querySelectorAll('.hero .btn, .editorial .btn, .cf-ctrl .cf-btn').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          el.style.transform = 'translate3d(' + ((e.clientX - (r.left + r.width / 2)) * 0.22).toFixed(1) + 'px,' + ((e.clientY - (r.top + r.height / 2)) * 0.22).toFixed(1) + 'px,0)';
        });
        el.addEventListener('pointerleave', () => { el.style.transform = ''; });
      });
    }
  } catch (err) { /* decoration only */ }
})();


/* ZHAM luxe II — thumbnail strip under the hero carousel, and headings that sharpen word by word.
   Decoration only; wrapped in try/catch so a failure here can never affect the store. */
(function () {
  try {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* thumbnails: built from whatever the hero carousel shows, kept in step with it */
    const stage = document.querySelector('[data-cf-hero]');
    const track = stage && stage.querySelector('.cf-track');
    if (track) {
      const build = () => {
        const items = [...track.querySelectorAll('.cf-item')];
        const bar = stage.querySelector('.cf-bar');
        if (items.length < 2 || !bar || stage.querySelector('.cf-thumbs')) return;
        const wrap = document.createElement('div');
        wrap.className = 'cf-thumbs'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', 'Choose a product');
        items.forEach((it, i) => {
          const src = it.querySelector('img'); if (!src) return;
          const b = document.createElement('button'); b.type = 'button'; b.className = 'cf-th';
          b.setAttribute('aria-label', 'Show ' + (it.getAttribute('aria-label') || 'product ' + (i + 1)));
          const im = document.createElement('img'); im.src = src.getAttribute('src'); im.alt = ''; im.loading = 'lazy'; im.draggable = false;
          b.appendChild(im);
          b.addEventListener('click', () => { if (it.dataset.a !== '0') it.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); });
          wrap.appendChild(b);
        });
        bar.insertBefore(wrap, bar.querySelector('.cf-ctrl'));
        const sync = () => items.forEach((it, i) => { if (wrap.children[i]) wrap.children[i].setAttribute('aria-current', String(it.dataset.a === '0')); });
        new MutationObserver(sync).observe(track, { attributes: true, subtree: true, attributeFilter: ['data-a'] });
        sync();
      };
      new MutationObserver(build).observe(track, { childList: true });
      build();
    }

    /* headings: words come into focus one after another as the heading scrolls into view */
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px', threshold: 0.2 });
      const split = (el) => {
        if (el.dataset.bwDone) return; el.dataset.bwDone = '1';
        const text = el.textContent.trim(); if (!text) return;
        el.setAttribute('aria-label', text); el.textContent = '';
        text.split(/\s+/).forEach((w, i, all) => {
          const s = document.createElement('span'); s.setAttribute('aria-hidden', 'true'); s.textContent = w; s.style.setProperty('--i', i);
          el.appendChild(s); if (i < all.length - 1) el.appendChild(document.createTextNode(' '));
        });
        el.classList.add('bw'); io.observe(el);
      };
      document.querySelectorAll('[data-bw], .story-in h2, .editorial .copy h2').forEach(split);
    }
  } catch (err) { /* decoration only */ }
})();
