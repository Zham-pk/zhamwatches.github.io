/* ZHAM look — "Try the Look": a shoppable lookbook built live from the catalogue.
   Each look pairs clothing with a watch (men and women in turn). Tap a pin or hover a row to focus a piece;
   "Save the look" puts every piece on the wishlist. Nothing here is typed in by hand: products, prices and
   stock all come from the store, so the section updates itself when products change.
   Home page only. Decoration + discovery: if anything here fails the section stays hidden and the store is unaffected. */
(function () {
  const Z = window.Z; if (!Z || Z.page !== 'home') return;
  const sec = document.querySelector('[data-look]'); if (!sec) return;
  const API = window.ZAPI; if (!API) return;
  const esc = Z.esc, q = (s, r = sec) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (n) => String(n).padStart(2, '0');
  const NAMES = ['Studio day', 'Office hours', 'Evening out', 'Weekend', 'Smart casual', 'Everyday'];

  /* pair clothing + a watch: men and women in turn, never two pieces from the same category in one look */
  const buildLooks = (all) => {
    const live = all.filter((p) => p.images && p.images.length && Z.stockOf(p) > 0);
    const looks = [], used = new Set();
    const pool = (g, type) => live.filter((p) => (type === 'watches' ? p.type === 'watches' : p.type !== 'watches') && (p.gender === g || p.gender === 'unisex'));
    const take = (list, avoidCats) => {
      const p = list.find((x) => !used.has(x.id) && !avoidCats.has(x.category)) || list.find((x) => !used.has(x.id));
      if (p) { used.add(p.id); avoidCats.add(p.category); }
      return p;
    };
    for (let round = 0; round < 3; round++) {
      for (const g of ['men', 'women']) {
        const cats = new Set(), a = take(pool(g, 'clothing'), cats), b = take(pool(g, 'clothing'), cats), w = take(pool(g, 'watches'), cats);
        const pieces = [a, w, b].filter(Boolean);                       // clothing, watch, clothing: the watch sits in the middle
        if (pieces.length >= 2) looks.push({ gender: g, pieces });
      }
    }
    return looks.slice(0, 6).map((l, i) => ({ ...l, name: NAMES[i % NAMES.length] }));
  };

  const label = (p) => p.category_name || String(p.category || p.type || '').replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  const total = (l) => l.pieces.reduce((s, p) => s + API.effPrice(p), 0);

  let looks = [], cur = 0, busy = false;
  const stage = q('[data-look-stage]'), list = q('[data-look-list]'), tl = q('[data-look-tl]'), count = q('[data-look-count]'), pieces = q('[data-look-pieces]'), sum = q('[data-look-total]'), save = q('[data-look-save]'), who = q('[data-look-who]');

  const stageHtml = (l) => l.pieces.map((p, j) => `
    <figure class="look-piece" data-piece="${j}" style="--j:${j}">
      <a class="lp-img" href="${Z.productUrl(p)}" tabindex="-1" aria-hidden="true"><img src="${Z.img(p.images[0])}" alt="" draggable="false" width="600" height="750" loading="lazy"></a>
      <button type="button" class="look-pin" data-pin="${j}" data-href="${Z.productUrl(p)}" aria-label="${esc(p.title)}: show piece, press again to open it">+</button>
      <figcaption class="look-tip"><b>${esc(p.title)}</b><span>${Z.money(API.effPrice(p))}</span></figcaption>
    </figure>`).join('');

  const listHtml = (l) => l.pieces.map((p, j) => `
    <li class="lp-row" data-row="${j}">
      <a class="lp-thumb" href="${Z.productUrl(p)}" tabindex="-1" aria-hidden="true"><img src="${Z.img(p.images[0])}" alt="" width="120" height="150" loading="lazy"></a>
      <div class="lp-txt"><small>${esc(label(p))}</small><a class="lp-t" href="${Z.productUrl(p)}">${esc(p.title)}</a><span class="lp-price">${Z.priceHtml(p)}</span></div>
      <a class="lp-plus" href="${Z.productUrl(p)}" aria-label="View ${esc(p.title)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></a>
    </li>`).join('');

  const focus = (j) => {
    stage.classList.toggle('has-focus', j !== null);
    stage.querySelectorAll('.look-piece').forEach((el, i) => el.classList.toggle('is-focus', i === j));
    list.querySelectorAll('.lp-row').forEach((el, i) => el.classList.toggle('is-focus', i === j));
  };
  const syncSave = () => {
    const ids = looks[cur].pieces.map((p) => p.id), all = ids.every((id) => Z.wish.has(id));
    save.setAttribute('aria-pressed', String(all)); save.querySelector('span').textContent = all ? 'Saved to wishlist' : 'Save the look';
  };

  const paint = (animate) => {
    const l = looks[cur];
    stage.innerHTML = stageHtml(l); list.innerHTML = listHtml(l);
    if (animate && !reduce) { stage.classList.remove('is-in'); void stage.offsetWidth; stage.classList.add('is-in'); }
    pieces.textContent = l.pieces.length + (l.pieces.length === 1 ? ' piece' : ' pieces');
    who.textContent = l.gender === 'women' ? 'For her' : 'For him';
    sum.textContent = Z.money(total(l));
    count.textContent = pad(cur + 1) + ' / ' + pad(looks.length);
    tl.querySelectorAll('.tl').forEach((b, i) => b.setAttribute('aria-current', String(i === cur)));
    focus(null); syncSave();
  };
  const go = (i) => {
    const n = ((i % looks.length) + looks.length) % looks.length; if (n === cur || busy) return;
    if (reduce) { cur = n; paint(false); return; }
    busy = true; stage.classList.add('is-out');
    setTimeout(() => { cur = n; stage.classList.remove('is-out'); paint(true); busy = false; }, 330);
  };

  const init = (all) => {
    looks = buildLooks(all);
    if (looks.length < 2) return;                                          // not enough stocked products to make looks
    tl.innerHTML = looks.map((l, i) => `<li><button type="button" class="tl" aria-label="Look ${i + 1}: ${esc(l.name)}" aria-current="${i === 0}"><i></i><span>${pad(i + 1)}<em class="nm"> ${esc(l.name)}</em></span></button></li>`).join('');
    sec.hidden = false; paint(false);

    tl.addEventListener('click', (e) => { const b = e.target.closest('.tl'); if (b) go([...tl.querySelectorAll('.tl')].indexOf(b)); });
    q('[data-look-prev]').addEventListener('click', () => go(cur - 1));
    q('[data-look-next]').addEventListener('click', () => go(cur + 1));
    sec.addEventListener('keydown', (e) => { if (e.target.closest('input,textarea,select')) return; if (e.key === 'ArrowRight') { go(cur + 1); } else if (e.key === 'ArrowLeft') { go(cur - 1); } });

    // pins and rows focus a piece; the rest of the look softens
    stage.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pin]');
      if (!b) { if (!e.target.closest('.look-piece')) focus(null); return; }
      const j = +b.dataset.pin;
      // first tap shows the piece (a mouse has already done that by hovering); the next tap opens it
      if (stage.querySelector('.look-piece.is-focus[data-piece="' + j + '"]')) location.href = b.dataset.href; else focus(j);
    });
    stage.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const f = e.target.closest('.look-piece'); if (f) focus(+f.dataset.piece); });
    stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') focus(null); });
    list.addEventListener('pointerover', (e) => { const r = e.target.closest('.lp-row'); if (r) focus(+r.dataset.row); });
    list.addEventListener('pointerleave', () => focus(null));
    list.addEventListener('focusin', (e) => { const r = e.target.closest('.lp-row'); if (r) focus(+r.dataset.row); });
    list.addEventListener('focusout', () => focus(null));

    // swipe the stage on a phone
    let sx = null;
    stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') sx = e.clientX; });
    stage.addEventListener('pointerup', (e) => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 60) go(cur + (dx < 0 ? 1 : -1)); });
    stage.addEventListener('pointercancel', () => { sx = null; });

    save.addEventListener('click', () => {
      const ids = looks[cur].pieces.map((p) => p.id), all = ids.every((id) => Z.wish.has(id));
      ids.forEach((id) => { if (all || !Z.wish.has(id)) Z.wish.toggle(id); });
      syncSave(); document.querySelectorAll('[data-wish]').forEach((b) => { const on = Z.wish.has(b.dataset.wish); b.setAttribute('aria-pressed', String(on)); });
      if (!all) Z.toast('Look saved to your wishlist', 'View wishlist', Z.url('wishlist.html'));
    });
  };

  (async () => { try { await Z.ready; init(await API.products()); } catch (e) { sec.hidden = true; } })();
})();
