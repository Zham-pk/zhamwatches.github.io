/* ZHAM 3D stage — a watch and a garment built from CSS 3D layers (no library needed),
   the opening animation, and the scroll-driven "watch, part by part" section.
   Home page only. Decoration only: if anything here fails the store keeps working.
   Honours "reduce motion"; the owner can switch both effects off in Admin → Homepage & pages. */
(function () {
  const Z = window.Z; if (!Z) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const E = {
    out: (t) => 1 - Math.pow(1 - t, 3),
    inOut: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: (t) => { const c = 1.3; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  };
  const seg = (t, a, b) => clamp((t - a) / (b - a)); // 0..1 progress of t inside [a,b]

  /* ---------------------------------------------------------------- watch */
  Z.watch3d = function (host) {
    host.classList.add('w3');
    const ticks = Array.from({ length: 12 }, (_, i) => `<i class="${i % 3 === 0 ? 'big' : ''}" style="--a:${i * 30}deg"></i>`).join('');
    const discs = Array.from({ length: 9 }, (_, i) => `<b style="--dz:${(i - 4) * 3}"></b>`).join('');
    const crown = Array.from({ length: 5 }, (_, i) => `<b style="--dz:${(i - 2) * 4}"></b>`).join('');
    host.innerHTML = `<div class="w3-shadow"></div><div class="w3-rig">
      <div class="pt strap up" data-part="strap" style="--z:-8;--y:-228;--sp:-70;--ey:-70"></div>
      <div class="pt strap up under" data-part="strap" style="--z:-14;--y:-228;--sp:-90;--ey:-70"></div>
      <div class="pt strap dn" data-part="strap" style="--z:-8;--y:228;--sp:-70;--ey:70"></div>
      <div class="pt strap dn under" data-part="strap" style="--z:-14;--y:228;--sp:-90;--ey:70"></div>
      <div class="pt caseback" data-part="case" style="--z:-26;--sp:-170"></div>
      <div class="pt crown" data-part="case" style="--x:160;--z:0;--sp:-30">${crown}</div>
      <div class="pt case" data-part="case" style="--z:0;--sp:-30"><s class="lug a"></s><s class="lug b"></s><s class="lug c"></s><s class="lug d"></s>${discs}</div>
      <div class="pt dial" data-part="dial" style="--z:12;--sp:100">${ticks}<span class="brand">ZHAM</span><span class="sub"></span></div>
      <div class="pt hands" data-part="hands" style="--z:16;--sp:190"><div class="hand h" style="--r:305deg;--dz:0"><s></s></div><div class="hand m" style="--r:54deg;--dz:2"><s></s></div><div class="hand sec" style="--dz:4"><s></s></div><u></u></div>
      <div class="pt bezel" data-part="case" style="--z:18;--sp:270"></div>
      <div class="pt crystal" data-part="crystal" style="--z:22;--sp:360"></div>
    </div>`;
    const rig = host.querySelector('.w3-rig'), parts = [...host.querySelectorAll('.pt')];
    const st = { e: 0, rx: -8, ry: -18 };
    const size = () => host.style.setProperty('--k', (host.clientWidth / 360).toFixed(4));
    size(); if ('ResizeObserver' in window) new ResizeObserver(size).observe(host); else addEventListener('resize', size);
    const api = {
      host, rig, state: st,
      set(v) {
        Object.assign(st, v);
        host.style.setProperty('--e', st.e.toFixed(4)); host.style.setProperty('--rx', st.rx.toFixed(2) + 'deg'); host.style.setProperty('--ry', st.ry.toFixed(2) + 'deg');
        host.style.setProperty('--sh', clamp(st.ry * 0.9, -40, 40).toFixed(1));
      },
      focus(name) { parts.forEach((p) => p.classList.toggle('on', !!name && p.dataset.part === name)); },
    };
    api.set({}); return api;
  };

  /* -------------------------------------------------------------- garment */
  Z.garment3d = function (host) {
    host.classList.add('g3');
    const body = 'M126 104 L56 128 L16 186 L58 210 L72 182 L74 352 L246 352 L248 182 L262 210 L304 186 L264 128 L194 104 Q160 134 126 104 Z';
    const hook = '<path d="M160 100 V44 C160 24 188 20 188 40" fill="none" stroke="#b89b62" stroke-width="4" stroke-linecap="round"/>';
    const defs = `<defs><linearGradient id="gs" x1="0" x2="1"><stop offset="0" stop-color="#0f1522"/><stop offset=".22" stop-color="#1e2740"/><stop offset=".5" stop-color="#2b3658"/><stop offset=".78" stop-color="#1e2740"/><stop offset="1" stop-color="#0f1522"/></linearGradient>
      <linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>`;
    const folds = '<g fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"><path d="M96 190 Q104 260 92 346"/><path d="M226 190 Q216 262 230 346"/><path d="M34 190 L60 202"/><path d="M286 190 L260 202"/><path d="M120 250 Q160 262 200 250" stroke-opacity=".05"/></g>';
    const front = `<svg viewBox="0 0 320 400" aria-hidden="true">${defs}${hook}<path d="${body}" fill="url(#gs)"/><path d="${body}" fill="url(#gf)"/>${folds}
      <path d="M124 96 L162 138 L148 152 L110 112 Z" fill="#33406a" stroke="#0c111d" stroke-opacity=".5"/><path d="M196 96 L158 138 L172 152 L210 112 Z" fill="#2d3960" stroke="#0c111d" stroke-opacity=".5"/>
      <rect x="153" y="138" width="14" height="82" fill="#1a2238" stroke="#0c111d" stroke-opacity=".4"/><g fill="#c9ad6e"><circle cx="160" cy="158" r="3.6"/><circle cx="160" cy="182" r="3.6"/><circle cx="160" cy="206" r="3.6"/></g></svg>`;
    const back = `<svg viewBox="0 0 320 400" aria-hidden="true">${defs}${hook}<path d="${body}" fill="url(#gs)"/><path d="${body}" fill="url(#gf)"/>${folds}
      <path d="M126 104 Q160 126 194 104 L194 96 Q160 118 126 96 Z" fill="#33406a"/><path d="M74 150 Q160 168 246 150" fill="none" stroke="#0c111d" stroke-opacity=".35" stroke-width="2"/><rect x="146" y="116" width="28" height="9" rx="1" fill="#c9ad6e" fill-opacity=".85"/></svg>`;
    const slice = (z) => `<svg class="gs" viewBox="0 0 320 400" aria-hidden="true" style="transform:translateZ(${z}px)"><path d="${body}" fill="#0c111d"/></svg>`;
    host.innerHTML = `<div class="g3-swing"><div class="g3-turn">${slice(-3)}${slice(-1.5)}${slice(0)}${slice(1.5)}${slice(3)}<div class="gf f">${front}</div><div class="gf b">${back}</div></div></div><div class="g3-shadow"></div>`;
    const api = { host, set(v) { for (const k in v) host.style.setProperty('--' + k, typeof v[k] === 'number' && /^(sw|gy)$/.test(k) ? v[k].toFixed(2) + 'deg' : v[k]); } };
    return api;
  };

  /* ---------------------------------------------------------- the intro */
  const SEEN = 'zham-intro-seen', OFF = 'zham-intro-off', TWELVE_H = 12 * 3600 * 1000;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }, del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } } };
  const params = new URLSearchParams(location.search);
  const forced = params.has('intro');

  const startIntro = (settingsPromise) => {
    const el = document.createElement('div'); el.className = 'intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'ZHAM opening animation');
    el.innerHTML = `<div class="intro-logo">ZHAM</div>
      <div class="intro-stage"><div class="intro-watch" data-iw></div><div class="intro-garment" data-ig></div></div>
      <p class="intro-cap" data-cap aria-hidden="true"></p>
      <p class="intro-line" data-line>Timeless Style.<br>Everyday Luxury.</p>
      <button type="button" class="intro-skip">Skip</button>`;
    document.body.appendChild(el); document.documentElement.classList.add('intro-on');
    const skipBtn = el.querySelector('.intro-skip'); skipBtn.focus({ preventScroll: true });
    const W = Z.watch3d(el.querySelector('[data-iw]')), G = Z.garment3d(el.querySelector('[data-ig]'));
    const wEl = el.querySelector('[data-iw]'), gEl = el.querySelector('[data-ig]'), cap = el.querySelector('[data-cap]'), line = el.querySelector('[data-line]'), logo = el.querySelector('.intro-logo');
    let ready = false, done = false, t0 = 0, leaveAt = null, lastCap = '';
    const END = 6000, LEAVE = 650;
    const setCap = (txt, on) => { if (txt !== lastCap) { lastCap = txt; cap.textContent = txt; } cap.style.opacity = on; };

    const finish = () => { if (done) return; done = true; el.remove(); document.documentElement.classList.remove('intro-on'); };
    const skip = () => { if (leaveAt === null) leaveAt = performance.now(); };
    el.addEventListener('click', skip); addEventListener('keydown', function k(e) { if (done) return removeEventListener('keydown', k); if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); skip(); } });

    // The cover stays plain until we know the owner hasn't switched the animation off.
    Promise.race([settingsPromise.catch(() => ({})), new Promise((r) => setTimeout(() => r({}), 1100))]).then((s) => {
      const home = (s && s.home) || {};
      if (home.intro === false) { store.set(OFF, '1'); el.classList.add('out-fast'); setTimeout(finish, 350); return; }
      store.del(OFF); store.set(SEEN, String(Date.now())); ready = true; t0 = performance.now(); el.classList.add('go');
    });

    const frame = (now) => {
      if (done) return;
      if (ready) {
        const t = now - t0;
        // watch: assembles out of its parts, turns, then leaves
        const a = seg(t, 150, 1900), b = seg(t, 1900, 3000), c = seg(t, 2900, 3500);
        W.set({ e: 1 - E.out(a), rx: lerp(30, -8, E.out(a)) + lerp(0, 6, E.inOut(b)), ry: lerp(-82, -18, E.out(a)) + lerp(0, 40, E.inOut(b)) });
        wEl.style.opacity = String(clamp(t / 450) * (1 - E.inOut(c)));
        wEl.style.transform = `translate(-50%, -50%) translate3d(${lerp(0, -9, E.inOut(c))}vw, ${lerp(0, -3, E.inOut(c))}vh, 0) scale(${lerp(.9, 1, E.out(a)) * lerp(1, .82, E.inOut(c))})`;
        // garment: drops in, swings, turns
        const d = seg(t, 2950, 3950), tt = Math.max(0, t - 2950) / 1000;
        G.set({ sw: 11 * Math.exp(-1.1 * tt) * Math.sin(tt * 5.2) * (d > 0 ? 1 : 0), gy: lerp(-30, 32, E.inOut(seg(t, 3300, 4900))) });
        const out = E.inOut(seg(t, 4350, 4800));
        gEl.style.opacity = String(clamp(d * 3) * (1 - out));
        gEl.style.transform = `translate(-50%, -50%) translate3d(${lerp(9, 0, E.inOut(c))}vw, ${lerp(-60, 0, E.back(d))}%, 0) scale(${lerp(.98, 1, d)})`;
        // words
        const w1 = seg(t, 900, 1300) * (1 - seg(t, 2700, 3000)), w2 = seg(t, 3500, 3850) * (1 - seg(t, 4300, 4600));
        if (w1 > 0) setCap('Watches', w1); else if (w2 > 0) setCap('Clothing', w2); else setCap('', 0);
        const l = E.out(seg(t, 4850, 5500)); line.style.opacity = String(l); line.style.transform = `translate(-50%, ${(1 - l) * 14}px)`;
        logo.style.opacity = String(clamp(t / 300) * (1 - seg(t, 4500, 4800)));
        if (leaveAt === null && t > END - LEAVE) leaveAt = now;
      }
      if (leaveAt !== null) {
        const u = clamp((now - leaveAt) / LEAVE); el.style.transform = `translateY(${-E.inOut(u) * 101}%)`;
        if (u >= 1) return finish();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  /* ---------------------------------------------- the scroll scene (home) */
  const STEP_PARTS = ['crystal', 'hands', 'dial', 'case', 'strap'];
  const initScene = (sc, enabled) => {
    if (!enabled) { sc.remove(); return; }
    const host = sc.querySelector('[data-w3-scene]'), W = Z.watch3d(host), steps = [...sc.querySelectorAll('[data-step]')];
    sc.hidden = false;
    if (reduce) { sc.classList.add('static'); W.set({ e: .55, rx: -14, ry: -32 }); steps.forEach((s) => s.classList.add('on')); return; }
    const pin = sc.querySelector('.scene3d-pin'), hdr = document.querySelector('.site-header');
    const cur = { e: 0, rx: -6, ry: -12 }, tgt = { e: 0, rx: -6, ry: -12 }, mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let visible = false, active = -2, raf = 0;
    const measure = () => { const hh = hdr ? hdr.offsetHeight : 64; sc.style.setProperty('--hh', hh + 'px'); };
    measure(); addEventListener('resize', measure);
    const progress = () => { const r = sc.getBoundingClientRect(), hh = hdr ? hdr.offsetHeight : 64; return clamp((hh - r.top) / Math.max(1, r.height - pin.offsetHeight)); };
    const tick = () => {
      raf = 0; if (!visible) return;
      const p = progress(), x = E.inOut(seg(p, .1, .62)), s = E.inOut(clamp(p / .75));
      tgt.e = x; tgt.ry = lerp(-12, -40, s) + mouse.x * 9; tgt.rx = lerp(-6, -20, s) - mouse.y * 6;
      mouse.x += (mouse.tx - mouse.x) * .08; mouse.y += (mouse.ty - mouse.y) * .08;
      let moving = false;
      for (const k of ['e', 'rx', 'ry']) { const d = tgt[k] - cur[k]; if (Math.abs(d) > .0005) { cur[k] += d * .14; moving = true; } }
      W.set(cur); host.style.setProperty('--m', (1 - (innerWidth <= 820 ? .3 : .2) * cur.e).toFixed(3));
      const idx = p < .13 ? -1 : Math.min(4, Math.floor(seg(p, .13, .97) * 5));
      if (idx !== active) { active = idx; steps.forEach((el, i) => el.classList.toggle('on', i === idx)); W.focus(idx >= 0 ? STEP_PARTS[idx] : null); }
      if (moving || Math.abs(mouse.tx - mouse.x) > .001 || Math.abs(mouse.ty - mouse.y) > .001) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }, { rootMargin: '10% 0px' }).observe(sc);
    addEventListener('scroll', kick, { passive: true });
    sc.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = sc.getBoundingClientRect(); mouse.tx = ((e.clientX - r.left) / r.width - .5) * 2; mouse.ty = ((e.clientY - r.top) / r.height - .5) * 2; kick(); });
    sc.addEventListener('pointerleave', () => { mouse.tx = 0; mouse.ty = 0; kick(); });
    steps.forEach((el, i) => el.addEventListener('click', () => { const r = sc.getBoundingClientRect(), span = r.height - pin.offsetHeight, target = (.13 + (i + .5) * (.84 / 5)); scrollTo({ top: scrollY + r.top - (hdr ? hdr.offsetHeight : 64) + span * target, behavior: 'smooth' }); }));
    kick();
  };

  /* ------------------------------------------------------------- start up */
  if (Z.page !== 'home') return;
  const last = +store.get(SEEN) || 0, off = store.get(OFF) === '1';
  const wantIntro = !reduce && !off && (forced || Date.now() - last > TWELVE_H);
  const settings = (async () => { await Z.ready; return Z.settings || (await window.ZAPI.settings()); })();
  if (wantIntro) startIntro(settings);
  settings.then((s) => {
    const home = (s && s.home) || {};
    if (home.intro !== false) store.del(OFF);                 // owner switched it back on
    const sc = document.querySelector('[data-scene3d]'); if (sc) initScene(sc, home.scene3d !== false);
  }).catch(() => { const sc = document.querySelector('[data-scene3d]'); if (sc) initScene(sc, true); });
})();
