/* ZHAM film — a pinned section where the owner's own video follows the scroll.
   Put a short video called scene.mp4 (and, optionally, scene-m.mp4 made for phones) in the site folder and it appears
   between the 3D watch and the collections. No video file = the section stays hidden and nothing else changes.
   Home page only. Decoration only: if anything here fails the store keeps working.
   The owner can switch it off, or change its two lines, in Admin → Homepage & pages. */
(function () {
  const Z = window.Z; if (!Z || Z.page !== 'home') return;
  const sec = document.querySelector('[data-film]'); if (!sec) return;
  const v = sec.querySelector('[data-film-video]'); if (!v) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => t * t * (3 - 2 * t);
  const NONE = 'zham-film-none';
  const mem = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, x) => { try { sessionStorage.setItem(k, x); } catch (e) {} } };

  /* the two lines of text: defaults, or whatever the owner typed in the admin */
  const DEFAULTS = { film_t1: 'Precise watches.', film_s1: 'Clear details and honest prices, piece by piece.', film_t2: 'Considered clothing.', film_s2: 'Chosen to go with them, for men and women.' };
  const fillText = (home) => {
    const val = (k) => ((home && typeof home[k] === 'string' && home[k].trim()) || DEFAULTS[k]).slice(0, 90);
    sec.querySelectorAll('[data-g]').forEach((g, i) => {
      const h = g.querySelector('[data-h]'), s = g.querySelector('[data-sub]');
      h.textContent = ''; val('film_t' + (i + 1)).split(/\s+/).forEach((w, j, all) => {
        const sp = document.createElement('span'); sp.setAttribute('data-w', ''); sp.textContent = w; h.appendChild(sp); if (j < all.length - 1) h.appendChild(document.createTextNode(' '));
      });
      s.textContent = val('film_s' + (i + 1));
    });
  };

  /* find the video: the owner's link from the admin, then the files in the folder (phone version first on a phone) */
  const tryLoad = (url) => new Promise((resolve) => {
    const done = (okay) => { v.onloadedmetadata = v.onerror = null; resolve(okay); };
    v.onloadedmetadata = () => done(isFinite(v.duration) && v.duration > 0.5);
    v.onerror = () => done(false);
    v.preload = 'metadata'; v.src = url; v.load();
  });
  const findVideo = async (home) => {
    const narrow = matchMedia('(max-width: 820px)').matches;
    const names = narrow ? ['scene-m.mp4', 'scene.mp4'] : ['scene.mp4'];
    const urls = [];
    if (home && typeof home.film_video === 'string' && /^https?:\/\//.test(home.film_video.trim())) urls.push(home.film_video.trim());
    names.forEach((n) => urls.push(Z.url('assets/video/' + n)));
    for (const u of urls) { if (await tryLoad(u)) return true; }
    v.removeAttribute('src'); v.load();
    return false;
  };

  const run = () => {
    sec.hidden = false;
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    if (reduce) { sec.classList.add('static'); v.controls = true; v.setAttribute('aria-hidden', 'false'); return; }

    const groups = [...sec.querySelectorAll('[data-g]')].map((el) => {
      const [a, b] = el.dataset.in.split(',').map(Number), [c, d] = el.dataset.out.split(',').map(Number);
      return { el, a, b, c, d, words: [...el.querySelectorAll('[data-w]')] };
    });
    const cards = [...sec.querySelectorAll('[data-card]')];
    let cur = 0, raf = 0, visible = false, primed = false;
    const progress = () => { const r = sec.getBoundingClientRect(), total = sec.offsetHeight - innerHeight; return total > 0 ? clamp(-r.top / total) : 0; };

    const layout = (p) => {
      sec.style.setProperty('--p', p.toFixed(4));
      groups.forEach((g) => {
        const gin = seg(p, g.a, g.b), out = ease(seg(p, g.c, g.d)), n = g.words.length;
        g.words.forEach((w, i) => w.style.setProperty('--r', ease(clamp(gin * (n + 1.4) - i)).toFixed(3)));
        g.el.style.opacity = String(1 - out); g.el.style.transform = `translate3d(0, ${(-out * 24).toFixed(1)}px, 0)`;
        g.el.style.visibility = (gin === 0 || out === 1) ? 'hidden' : 'visible';
      });
      cards.forEach((c, i) => {
        const t = ease(seg(p, .8 + i * .05, .92 + i * .05));
        c.style.opacity = String(t); c.style.transform = `translate3d(0, ${((1 - t) * 44).toFixed(1)}px, 0)`;
        c.style.visibility = t === 0 ? 'hidden' : 'visible'; c.style.pointerEvents = t > .6 ? 'auto' : 'none';
      });
    };

    const tick = () => {
      const p = progress(), dur = v.duration || 0;
      const want = clamp(p) * Math.max(0, dur - 0.06);
      cur += (want - cur) * 0.16; if (Math.abs(want - cur) < 0.004) cur = want;
      if (dur && Math.abs(v.currentTime - cur) > 0.03 && !v.seeking) { try { v.currentTime = cur; } catch (e) {} }
      layout(p);
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    /* start loading the whole file shortly before it is needed (not for visitors who never scroll this far) */
    const prime = () => {
      if (primed) return; primed = true; v.preload = 'auto';
      const pr = v.play(); if (pr && pr.then) pr.then(() => v.pause()).catch(() => {}); else v.pause();   // some phones only show frames after one play()
    };
    const nearIO = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { prime(); nearIO.disconnect(); } }, { rootMargin: '120% 0px' });
    nearIO.observe(sec);
    new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) kick(); }, { rootMargin: '10% 0px' }).observe(sec);
    addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick);
    layout(0);
  };

  const settings = (async () => { await Z.ready; return Z.settings || (await window.ZAPI.settings()); })();
  settings.catch(() => ({})).then(async (s) => {
    const home = (s && s.home) || {};
    if (home.film === false || mem.get(NONE) === '1') { sec.remove(); return; }
    fillText(home);
    if (await findVideo(home)) run(); else { mem.set(NONE, '1'); sec.remove(); }
  }).catch(() => { try { sec.remove(); } catch (e) {} });
})();
