/* ZHAM storefront pages */
(function () {
  const { $, $$, esc, money } = Z; const API = window.ZAPI;
  (Z.ver = Z.ver || {}).pages = '20261218a';
  const P = window.ZPAGES = window.ZPAGES || {};
  const grid = (el, list, empty) => { if (!el) return; el.innerHTML = list.length ? list.map(Z.card).join('') : `<p class="muted">${empty || 'No products yet.'}</p>`; };
  const setMeta = (title, desc, canonicalPath) => {
    document.title = title; const d = $('meta[name="description"]'); if (d && desc) d.content = desc;
    const og = $('meta[property="og:title"]'); if (og) og.content = title; const od = $('meta[property="og:description"]'); if (od && desc) od.content = desc;
    if (canonicalPath) { const c = $('link[rel="canonical"]'); if (c) c.href = Z.abs(canonicalPath); }
  };
  const jsonLd = (obj) => { const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(obj); document.head.appendChild(s); };

  /* ---------------- HOME ---------------- */
  P.home = async () => {
    const [all, s] = [await API.products(), Z.settings || await API.settings()];
    const h = s.home || {};
    const ht = $('[data-hero-title]');
    if (h.hero_title && ht && h.hero_title !== (ht.getAttribute('aria-label') || ht.textContent.trim())) {
      if (Z.splitText && Z.splitText.reset) Z.splitText.reset(ht);
      ht.textContent = h.hero_title; if (Z.splitText) Z.splitText(ht);
    }
    if (h.hero_subtitle) $('[data-hero-sub]').textContent = h.hero_subtitle;
    // hero slider: your own slides (Admin → Homepage) + products the site picks by itself
    try { if (Z.hero) Z.hero.build($('[data-hs]'), { products: all, slides: h.slides || [] }); } catch (e) { console.warn('hero slider', e); }
    // featured coverflow: featured products first, watches and clothing alternating
    const stage = $('[data-cf-hero]');
    if (stage) {
      const withPic = all.filter(p => p.images && p.images.length);
      const ordered = [...withPic.filter(p => p.is_featured), ...withPic.filter(p => !p.is_featured)];
      const w = ordered.filter(p => p.type === 'watches'), c = ordered.filter(p => p.type !== 'watches'), picks = [];
      for (let i = 0; picks.length < 8 && (i < w.length || i < c.length); i++) { if (w[i]) picks.push(w[i]); if (c[i] && picks.length < 8) picks.push(c[i]); }
      if (!picks.length || !Z.coverflow) { stage.hidden = true; const sec = $('[data-cf-sec]'); if (sec) sec.hidden = true; }
      else {
        stage.querySelector('.cf-track').innerHTML = picks.map((p, i) => `<a class="cf-item" href="${Z.productUrl(p)}" aria-label="${esc(p.title)}"><img src="${Z.img(p.images[0])}" alt="${esc(p.title)}" draggable="false" width="600" height="750" ${i ? '' : 'fetchpriority="high"'}></a>`).join('');
        const info = $('[data-cf-info]'), nm = $('[data-cf-name]'), sb = $('[data-cf-sub]'), lk = $('[data-cf-link]');
        const fill = (p) => { nm.textContent = p.title; nm.href = lk.href = Z.productUrl(p); sb.innerHTML = `${p.category_name ? esc(p.category_name) + ' · ' : ''}${Z.priceHtml(p)}`; };
        fill(picks[0]); let first = true;
        Z.coverflow(stage, { autoplay: 5200, reach: 2, onChange: (i) => { if (first) { first = false; return; } info.classList.add('swap'); setTimeout(() => { fill(picks[i]); info.classList.remove('swap'); }, 220); } });
      }
    }
    const pick = (f, n = 4) => all.filter(f).slice(0, n);
    const lists = { new: pick(p => p.is_new, 8), best: pick(p => p.is_bestseller, 4), offers: pick(p => p.sale_price && Z.stockOf(p) > 0, 4), featured: pick(p => p.is_featured, 4) };
    Object.keys(lists).forEach(k => grid($(`[data-grid="${k}"]`), lists[k]));
    const keys = Object.keys(lists).filter(k => lists[k].length), edit = $('[data-edit]');
    if (!keys.length) edit.hidden = true;
    else {
      Object.keys(lists).forEach(k => { if (!lists[k].length) { $(`[data-tab="${k}"]`).hidden = true; $(`[data-panel="${k}"]`).hidden = true; } });
      const tab = (k) => $(`[data-tab="${k}"]`);
      const show = (k, focus) => { keys.forEach(x => { const on = x === k; tab(x).setAttribute('aria-selected', String(on)); tab(x).tabIndex = on ? 0 : -1; $(`[data-panel="${x}"]`).hidden = !on; }); if (focus) tab(k).focus(); };
      show(keys.includes('new') ? 'new' : keys[0]);
      const list = edit.querySelector('[role="tablist"]');
      list.addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
      list.addEventListener('keydown', (e) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
        const cur = keys.findIndex(x => tab(x).getAttribute('aria-selected') === 'true');
        const n = e.key === 'Home' ? 0 : e.key === 'End' ? keys.length - 1 : (cur + (e.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length;
        e.preventDefault(); show(keys[n], true);
      });
    }
    if (Z.smart) Z.smart.prime(all);
    // "Find your piece": three taps, then pieces that fit and are in stock (rules and ranking, not AI)
    const fd = $('[data-finder]');
    if (fd && Z.smart && Z.smart.pick) {
      const stock = all.filter(p => Z.stockOf(p) > 0 && p.images && p.images.length);
      if (stock.length >= 3) {
        const bands = Z.smart.bands(stock), body = $('[data-finder-body]', fd), sel = { gender: '', type: '', band: -1 };
        const rows = [['gender', 'Who is it for?', [['men', 'Men'], ['women', 'Women']]], ['type', 'What are you looking for?', [['watches', 'Watches'], ['clothing', 'Clothing']]]];
        if (bands.length) rows.push(['band', 'Your budget', bands.map((b, i) => [String(i), b.label])]);
        body.innerHTML = rows.map(([k, label, opts], i) => `<div class="fd-q" role="group" aria-labelledby="fd-l${i}"><span class="fd-l" id="fd-l${i}">${label}</span><div class="fd-opts">${opts.map(([v, l]) => `<button type="button" class="fd-o" data-k="${k}" data-v="${v}" aria-pressed="false">${esc(l)}</button>`).join('')}</div></div>`).join('') + '<div class="fd-res" data-finder-res aria-live="polite"></div>';
        const res = $('[data-finder-res]', body);
        const show = () => {
          if (!(sel.gender || sel.type || sel.band >= 0)) { res.innerHTML = '<p class="muted fd-hint">Tap an option in any row. Tap it again to clear it.</p>'; return; }
          const b = sel.band >= 0 ? bands[sel.band] : null, f = { gender: sel.gender, type: sel.type, min: b ? b.min : null, max: b ? b.max : null };
          let list = Z.smart.pick(stock, f), near = false;
          if (!list.length && b) {                                       // nothing at that price: show the nearest prices for the same kind of piece
            const bound = b.max != null ? b.max : b.min;
            list = Z.smart.pick(stock, { gender: f.gender, type: f.type }).sort((x, y) => Math.abs(API.effPrice(x) - bound) - Math.abs(API.effPrice(y) - bound)); near = list.length > 0;
          }
          const qs = [f.type && 'type=' + f.type, f.gender && 'gender=' + f.gender, !near && f.min != null && 'min=' + f.min, !near && f.max != null && 'max=' + f.max].filter(Boolean).join('&');
          res.innerHTML = list.length
            ? `${near ? '<p class="muted fd-hint" style="margin-bottom:18px">Nothing at that price for this mix. These are the closest.</p>' : ''}<div class="products">${list.slice(0, 4).map(Z.card).join('')}</div><p class="fd-more"><a class="link" href="${Z.url('shop/' + (qs ? '?' + qs : ''))}">See all ${list.length} ${near ? '' : 'matching '}piece${list.length === 1 ? '' : 's'}</a></p>`
            : `<p class="muted fd-hint">Nothing in stock for that mix right now. Try another choice, or <a class="in-link" href="${Z.url('shop/')}">browse everything</a>.</p>`;
        };
        body.addEventListener('click', (e) => {
          const o = e.target.closest('.fd-o'); if (!o) return; const k = o.dataset.k, v = o.dataset.v;
          if (k === 'band') sel.band = sel.band === +v ? -1 : +v; else sel[k] = sel[k] === v ? '' : v;
          $$('.fd-o', body).filter(x => x.dataset.k === k).forEach(x => x.setAttribute('aria-pressed', String(k === 'band' ? sel.band === +x.dataset.v : sel[k] === x.dataset.v)));
          show();
        });
        show(); fd.hidden = false;
      }
    }
    // recently viewed (only when the visitor has already looked at something)
    const rs = $('[data-section="recent"]');
    if (rs) { const rec = Z.recent.ids().map(id => all.find(x => x.id === id)).filter(Boolean).slice(0, 4); if (rec.length) { rs.hidden = false; grid($('[data-grid="recent"]', rs), rec); } }
    // tile images from catalogue
    const tileImg =(sel, f) => { const p = all.find(f); const el = $(sel); if (p && el) { el.src = Z.img(p.images[0]); el.alt = p.title; } };
    tileImg('[data-tile="watches"]', p => p.type === 'watches' && p.is_bestseller); tileImg('[data-tile="clothing"]', p => p.type === 'clothing' && p.is_featured);
    tileImg('[data-tile="men"]', p => p.gender === 'men' && p.type === 'clothing'); tileImg('[data-tile="women"]', p => p.gender === 'women' && p.type === 'clothing');
    tileImg('[data-tile="men-w"]', p => p.gender === 'men' && p.type === 'watches'); tileImg('[data-tile="women-w"]', p => p.gender === 'women' && p.type === 'watches');
    tileImg('[data-editorial-img]', p => p.category === 'formal-wear' && p.gender === 'men');
    // promo video (set in Admin → Homepage)
    const vb = $('[data-video]');
    if (h.promo_video) {
      vb.innerHTML = `<video playsinline muted loop preload="none" ${h.promo_poster ? `poster="${esc(Z.img(h.promo_poster))}"` : ''} src="${esc(Z.img(h.promo_video))}"></video><button class="btn gold vbtn" data-play>Play film</button>`;
      const v = vb.querySelector('video'), b = vb.querySelector('[data-play]');
      b.onclick = () => { if (v.paused) { v.play(); b.textContent = 'Pause'; } else { v.pause(); b.textContent = 'Play film'; } };
      if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver(([e]) => { if (!e.isIntersecting && !v.paused) { v.pause(); b.textContent = 'Play film'; } }).observe(v);
    } else $('[data-section="video"]').hidden = true;
    // real customer reviews only
    const reviews = [];
    for (const p of all.slice(0, 20)) { try { (await API.reviews(p.id)).forEach(r => reviews.push({ ...r, product: p.title })); } catch (e) { } }
    const rv = $('[data-reviews]');
    if (reviews.length) rv.innerHTML = reviews.slice(0, 3).map(r => `<figure><div class="stars" aria-label="${r.rating} out of 5">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div><blockquote class="quote">“${esc(r.body)}”</blockquote><figcaption class="muted small">${esc(r.name)} · ${esc(r.product)}</figcaption></figure>`).join('');
    else $('[data-section="reviews"]').hidden = true;
    const ig = h.instagram_handle || s.store.instagram;
    if (ig) { const a = $('[data-ig-link]'); a.href = 'https://instagram.com/' + ig.replace(/^@/, ''); a.textContent = 'Follow @' + ig.replace(/^@/, ''); } else $('[data-section="instagram"]').hidden = true;
  };

  /* ---------------- SHOP / CATEGORY ---------------- */
  P.shop = async () => {
    const all = await API.products(); const cats = await API.categories();
    const preset = { type: document.body.dataset.type || '', gender: document.body.dataset.gender || '' };
    const num = (k) => { const v = Z.qs(k); return v && /^\d{1,9}$/.test(v) ? v : ''; };            // ?min=4500&max=9000 comes from the "Find your piece" box
    const st = { q: Z.qs('q') || '', type: Z.qs('type') || preset.type, gender: Z.qs('gender') || preset.gender, cat: Z.qs('cat') || '', flag: Z.qs('filter') || '', sizes: [], colors: [], min: num('min'), max: num('max'), sort: Z.qs('sort') || 'featured', inStock: false };
    if (Z.smart) Z.smart.prime(all);
    const F = $('.filters');
    const sizes = [...new Set(all.flatMap(p => p.variants.map(v => v.size)).filter(Boolean))];
    const colors = [...new Set(all.flatMap(p => p.variants.map(v => v.color)).filter(Boolean))].sort();
    const radios = (name, opts, cur) => opts.map(([v, l]) => `<label class="opt"><input type="radio" name="${name}" value="${v}" ${cur === v ? 'checked' : ''}> ${l}</label>`).join('');
    const catOpts = () => [['', 'All']].concat(cats.filter(c => !st.type || c.type === st.type).map(c => [c.slug, c.name]));
    const draw = () => {
      F.innerHTML = `<label for="fq">Search</label><input id="fq" type="search" value="${esc(st.q)}" placeholder="Search products">
        ${preset.type ? '' : `<h4>Shop</h4>${radios('type', [['', 'Everything'], ['watches', 'Watches'], ['clothing', 'Clothing']], st.type)}`}
        ${preset.gender ? '' : `<h4>For</h4>${radios('gender', [['', 'Men & women'], ['men', 'Men'], ['women', 'Women']], st.gender)}`}
        <h4>Category</h4>${radios('cat', catOpts(), st.cat)}
        <h4>Collection</h4>${radios('flag', [['', 'All products'], ['new', 'New arrivals'], ['bestseller', 'Best sellers'], ['sale', 'On sale'], ['featured', 'Featured']], st.flag)}
        <h4>Price (Rs)</h4><div class="grid-2"><input type="number" name="min" placeholder="Min" value="${st.min}" min="0" aria-label="Minimum price"><input type="number" name="max" placeholder="Max" value="${st.max}" min="0" aria-label="Maximum price"></div>
        ${sizes.length ? `<h4>Size</h4><div class="chips">${sizes.map(s => `<button type="button" class="chip" data-size="${esc(s)}" aria-pressed="${st.sizes.includes(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
        <h4>Colour</h4><div class="chips">${colors.map(c => `<button type="button" class="chip" data-color="${esc(c)}" aria-pressed="${st.colors.includes(c)}"><span class="sw" style="display:inline-block;vertical-align:-2px;margin-right:5px;background:${Z.colorHex(c)}"></span>${esc(c)}</button>`).join('')}</div>
        <h4>Availability</h4><label class="opt"><input type="checkbox" name="instock" ${st.inStock ? 'checked' : ''}> In stock only</label>
        <p style="margin-top:18px"><button type="button" class="link" data-reset style="background:none;border:0;padding:0">Clear all filters</button></p>`;
    };
    const apply = () => {
      let r = all.filter(p => (!st.type || p.type === st.type) && (!st.gender || p.gender === st.gender || p.gender === 'unisex') && (!st.cat || p.category === st.cat));
      let smart = null;                                                  // smart search: spelling help, Roman Urdu / Hindi / Urdu words, budgets like "under 5000"
      if (st.q.trim()) {
        if (Z.smart) { smart = Z.smart.search(r, st.q, all); r = smart.list; }
        else { const q = st.q.toLowerCase(); r = r.filter(p => (p.title + ' ' + p.description + ' ' + p.sku + ' ' + (p.category_name || '') + ' ' + p.variants.map(v => v.color).join(' ')).toLowerCase().includes(q)); }
      }
      if (st.flag === 'new') r = r.filter(p => p.is_new); if (st.flag === 'bestseller') r = r.filter(p => p.is_bestseller); if (st.flag === 'featured') r = r.filter(p => p.is_featured); if (st.flag === 'sale') r = r.filter(p => p.sale_price);
      if (st.min) r = r.filter(p => API.effPrice(p) >= +st.min); if (st.max) r = r.filter(p => API.effPrice(p) <= +st.max);
      if (st.sizes.length) r = r.filter(p => p.variants.some(v => st.sizes.includes(v.size) && v.stock > 0));
      if (st.colors.length) r = r.filter(p => p.variants.some(v => st.colors.includes(v.color)));
      if (st.inStock) r = r.filter(p => Z.stockOf(p) > 0);
      const by = { 'price-asc': (a, b) => API.effPrice(a) - API.effPrice(b), 'price-desc': (a, b) => API.effPrice(b) - API.effPrice(a), newest: (a, b) => String(b.created_at).localeCompare(String(a.created_at)), featured: (a, b) => (b.is_featured - a.is_featured) || (b.is_bestseller - a.is_bestseller) };
      if (!(smart && st.sort === 'featured')) r.sort(by[st.sort] || by.featured);       // with a search word, best match stays first
      $('[data-count-label]').textContent = `${r.length} product${r.length === 1 ? '' : 's'}`;
      let sn = $('[data-smart-note]');
      if (!sn) { const tb = $('.toolbar'); if (tb) { sn = document.createElement('div'); sn.className = 'smart-note'; sn.setAttribute('data-smart-note', ''); sn.setAttribute('aria-live', 'polite'); tb.after(sn); } }
      if (sn) { sn.innerHTML = smart ? Z.smart.noteHtml(smart) : ''; sn.hidden = !sn.innerHTML; }
      const g = $('[data-grid="shop"]');
      g.innerHTML = r.length ? r.map(Z.card).join('') : `<div class="empty" style="grid-column:1/-1"><h3>No products match these filters</h3><p class="muted" style="margin:0 auto 16px">Try removing a filter or searching for something else.</p><button class="btn ghost" data-reset>Clear all filters</button></div>`;
      // compare toggles
      $$('.pcard', g).forEach((c, i) => { const p = r[i]; const l = document.createElement('label'); l.className = 'opt small'; l.style.marginTop = '8px'; l.innerHTML = `<input type="checkbox" data-compare="${p.id}" ${Z.compare.ids().includes(p.id) ? 'checked' : ''}> Compare`; c.querySelector('.meta').appendChild(l); });
    };
    draw(); apply();
    $('.toolbar select').value = st.sort;
    $('.toolbar select').onchange = (e) => { st.sort = e.target.value; apply(); };
    F.addEventListener('input', (e) => { const t = e.target;
      if (t.id === 'fq') st.q = t.value; else if (t.name === 'min' || t.name === 'max') st[t.name] = t.value; else if (t.name === 'instock') st.inStock = t.checked;
      else if (t.type === 'radio') { st[t.name] = t.value; if (t.name === 'type') { st.cat = ''; draw(); } }
      apply(); });
    document.addEventListener('click', (e) => {
      const ch = e.target.closest('[data-size],[data-color]');
      if (ch) { const k = ch.dataset.size !== undefined ? 'sizes' : 'colors', v = ch.dataset.size ?? ch.dataset.color; st[k] = st[k].includes(v) ? st[k].filter(x => x !== v) : [...st[k], v]; ch.setAttribute('aria-pressed', st[k].includes(v)); apply(); }
      if (e.target.closest('[data-reset]')) { Object.assign(st, { q: '', type: preset.type, gender: preset.gender, cat: '', flag: '', sizes: [], colors: [], min: '', max: '', inStock: false }); draw(); apply(); }
      if (e.target.closest('[data-filter-toggle]')) { const o = F.classList.toggle('open'); e.target.closest('[data-filter-toggle]').setAttribute('aria-expanded', o); }
    });
    document.addEventListener('change', (e) => { if (e.target.dataset.compare) { const on = Z.compare.toggle(e.target.dataset.compare); e.target.checked = on; } });
    // structured data: breadcrumb + item list
    jsonLd({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: all.filter(p => (!preset.type || p.type === preset.type) && (!preset.gender || p.gender === preset.gender)).slice(0, 20).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: Z.abs('product/?p=' + p.slug), name: p.title })) });
  };

  /* ---------------- PRODUCT ---------------- */
  P.product = async () => {
    const slug = Z.qs('p'); const p = slug && await API.product(slug); const root = $('[data-product]');
    if (!p) { root.innerHTML = `<div class="empty" style="margin:40px 0"><h1>Product not found</h1><p class="muted" style="margin:0 auto 18px">It may have been removed or the link is incomplete.</p><a class="btn" href="${Z.url('shop/')}">Browse all products</a></div>`; return; }
    Z.recent.add(p.id); API.bumpView(p.id);
    const s = Z.settings || await API.settings();
    const desc = (p.description || '').slice(0, 155);
    setMeta(`${p.title} — ${p.type === 'watches' ? 'Watch' : 'Clothing'} | ZHAM Pakistan`, desc, 'product/?p=' + p.slug);
    const colors = [...new Set(p.variants.map(v => v.color))]; const sizes = [...new Set(p.variants.map(v => v.size))].filter(Boolean);
    const st = { color: (p.variants.find(v => v.stock > 0) || p.variants[0] || {}).color, size: null, qty: 1, media: 0 };
    if (sizes.length === 0) st.size = '';
    const media = [...p.images.map((src, i) => ({ type: 'img', src, i })), ...(p.videos || []).map(src => ({ type: 'video', src }))];
    const crumbsCat = p.type === 'watches' ? ['watches/', 'Watches'] : ['clothing/', 'Clothing'];
    $('.crumbs ol').innerHTML = `<li><a href="${Z.url('')}">Home</a></li><li><a href="${Z.url(crumbsCat[0])}">${crumbsCat[1]}</a></li><li aria-current="page">${esc(p.title)}</li>`;
    const specs = Object.entries(p.specs || {});
    root.innerHTML = `<div class="pdp">
      <div class="gallery"><div class="cf cf-pdp" data-cf-pdp role="region" aria-roledescription="carousel" aria-label="Product pictures" tabindex="-1">
        <div class="cf-stage"><div class="cf-track">${media.map((m, i) => `<div class="cf-item">${m.type === 'video' ? `<video src="${esc(Z.img(m.src))}" controls playsinline preload="metadata"></video>` : `<img src="${Z.img(m.src)}" alt="${esc(p.title)}${i ? ' — view ' + (i + 1) : ''}" draggable="false" width="600" height="750">`}</div>`).join('')}</div></div>
        ${media.length > 1 ? `<div class="cf-ctrl"><button type="button" class="cf-btn" data-cf-prev aria-label="Previous picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="cf-dashes" data-cf-dashes>${media.map((m, i) => `<button type="button" data-media="${i}" aria-label="Show ${m.type === 'video' ? 'video' : 'picture ' + (i + 1)}" aria-current="${i === 0}"></button>`).join('')}</div><button type="button" class="cf-btn" data-cf-next aria-label="Next picture"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>` : ''}</div></div>
      <div class="info">
        ${p.is_demo ? '<p><span class="tag demo">Demo product — not for sale</span></p>' : ''}
        <p class="muted small" style="margin-bottom:6px">${esc(p.category_name || '')}${p.gender !== 'unisex' ? ' · ' + (p.gender === 'men' ? 'Men' : 'Women') : ''}</p>
        <h1>${esc(p.title)}</h1>
        <div class="price">${Z.priceHtml(p)}</div>
        ${colors.filter(Boolean).length ? `<div class="opt-group"><div class="lbl"><span>Colour: <strong data-color-label></strong></span></div><div class="colors">${colors.map(c => `<button type="button" class="color" data-color="${esc(c)}"><span class="sw" style="background:${Z.colorHex(c)}"></span>${esc(c)}</button>`).join('')}</div></div>` : ''}
        ${sizes.length ? `<div class="opt-group"><div class="lbl"><span>Size</span>${p.size_chart ? '<button type="button" class="link" data-size-chart style="background:none;border:0;padding:0;border-bottom:1px solid var(--gold)">Size chart</button>' : ''}</div><div class="sizes" data-sizes></div></div>` : ''}
        <div class="opt-group"><div class="lbl">Quantity</div><div class="qty"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><input type="number" value="1" min="1" max="10" aria-label="Quantity" data-qty><button type="button" data-q="1" aria-label="Increase quantity">+</button></div></div>
        <p class="stock-note" data-stock aria-live="polite"></p>
        <div class="buy-row"><button class="btn" data-add>Add to cart</button><button class="btn ghost" data-buy>Buy now</button><button class="icon-btn" data-wish="${p.id}" aria-pressed="${Z.wish.has(p.id)}" aria-label="Add to wishlist" style="border:1px solid #D6D3CC;border-radius:2px;width:48px;height:48px">${Z.icon('heart')}</button></div>
        <div class="pdp-tools"><label class="opt small"><input type="checkbox" data-compare="${p.id}" ${Z.compare.ids().includes(p.id) ? 'checked' : ''}> Add to compare</label><button type="button" class="share-link" data-share aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.3 10.7l7.4-4M8.3 13.3l7.4 4"/></svg><span>Share</span></button></div>
        <div class="notice">100% advance payment via ${Object.values(s.payment_methods).filter(m => m.enabled).map(m => esc(m.label)).join(' or ')}. Your order is confirmed after we verify the payment.</div>
        ${s.store && s.store.whatsapp ? `<p class="small" style="margin:-4px 0 10px"><a class="link" data-wa-ask href="${Z.waLink(s.store.whatsapp, 'Hello ZHAM, I have a question about ' + p.title + ' ' + Z.abs('product/?p=' + p.slug))}" target="_blank" rel="noopener">Ask a question about this on WhatsApp</a></p>` : ''}
        <details class="acc" open><summary>Description</summary><div class="body"><p>${esc(p.description).replace(/\n/g, '<br>')}</p></div></details>
        ${specs.length ? `<details class="acc"><summary>${p.type === 'watches' ? 'Specifications' : 'Fabric & fit'}</summary><div class="body"><table class="specs">${specs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}<tr><th>SKU</th><td>${esc(p.sku)}</td></tr></table></div></details>` : ''}
        <details class="acc"><summary>Delivery & payment</summary><div class="body"><p>${esc(s.delivery.note || '')}</p><p>Delivery charge: ${s.delivery.flat_fee ? money(s.delivery.flat_fee) + (s.delivery.free_over ? ` (free on orders over ${money(s.delivery.free_over)})` : '') : 'shown at checkout'}.</p><p><a class="link" href="${Z.url('shipping-policy/')}">Shipping policy</a></p></div></details>
        <details class="acc"><summary>Returns & exchanges</summary><div class="body"><p>${s.returns.enabled ? `Requests can be made within ${s.returns.window_days} days of delivery and are reviewed by our team.` : 'Please contact us on WhatsApp about returns.'} <a class="link" href="${Z.url('return-policy/')}">Read the policy</a></p></div></details>
      </div></div>
      <section class="section" style="padding-top:20px"><div class="sec-head"><h2>Reviews</h2></div><div data-reviews class="card-list"></div><div data-review-form></div></section>
      <section class="section" style="padding-top:0"><div class="sec-head"><h2>You may also like</h2></div><div class="products" data-related></div></section>
      <section class="section" style="padding-top:0" data-recent-wrap hidden><div class="sec-head"><h2>Recently viewed</h2></div><div class="products" data-recent></div></section>
      <div class="sticky-buy"><div><div class="small muted">${esc(p.title)}</div><strong>${money(API.effPrice(p))}</strong></div><button class="btn" data-add>Add to cart</button></div>`;
    document.body.classList.add('has-sticky');

    const gal = Z.coverflow ? Z.coverflow($('[data-cf-pdp]'), { reach: 1, onChange: (i) => { st.media = i; } }) : { go() { } };
    const showMedia = (i) => gal.go(i);
    const variant = () => p.variants.find(v => v.color === (st.color || '') && v.size === (st.size ?? ''));
    const render = () => {
      $$('.color').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === st.color)); const cl = $('[data-color-label]'); if (cl) cl.textContent = st.color || '';
      const sz = $('[data-sizes]');
      if (sz) sz.innerHTML = sizes.map(z => { const v = p.variants.find(x => x.color === st.color && x.size === z); const out = !v || v.stock <= 0; return `<button type="button" class="size" data-size="${esc(z)}" aria-pressed="${st.size === z}" ${out ? 'disabled aria-label="' + esc(z) + ' sold out"' : ''}>${esc(z)}</button>`; }).join('');
      const v = variant(); const note = $('[data-stock]'); const addBtns = $$('[data-add],[data-buy]');
      if (sizes.length && st.size === null) { note.className = 'stock-note'; note.textContent = 'Select a size'; addBtns.forEach(b => b.disabled = false); return; }
      if (!v || v.stock <= 0) { note.className = 'stock-note out'; note.textContent = 'Sold out in this option'; addBtns.forEach(b => b.disabled = true); return; }
      addBtns.forEach(b => b.disabled = false);
      note.className = 'stock-note' + (v.stock <= (v.low_stock_at ?? 3) ? ' low' : ''); note.textContent = v.stock <= (v.low_stock_at ?? 3) ? `Only ${v.stock} left` : 'In stock';
      if (st.qty > v.stock) { st.qty = v.stock; $('[data-qty]').value = st.qty; }
    };
    render();
    root.addEventListener('click', (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.media !== undefined) showMedia(+t.dataset.media);
      if (t.dataset.color !== undefined) { st.color = t.dataset.color; const idx = colors.indexOf(st.color); if (p.images[idx]) showMedia(idx); if (st.size) { const v = variant(); if (!v || v.stock <= 0) st.size = null; } render(); }
      if (t.dataset.size !== undefined) { st.size = t.dataset.size; render(); }
      if (t.dataset.q) { const v = variant(); st.qty = Math.max(1, Math.min(st.qty + +t.dataset.q, Math.min(10, v ? v.stock : 10))); $('[data-qty]').value = st.qty; }
      if (t.hasAttribute('data-size-chart')) openChart();
      if (t.hasAttribute('data-share')) openShare(t);
      if (t.hasAttribute('data-add') || t.hasAttribute('data-buy')) {
        if (sizes.length && st.size === null) { $('[data-stock]').textContent = 'Please select a size first'; $('[data-stock]').className = 'stock-note out'; $('[data-sizes]').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        const v = variant(); if (!v || v.stock <= 0) return;
        const inCart = (Z.cart.items().find(i => i.variant_id === v.id) || {}).qty || 0;
        if (inCart + st.qty > v.stock) { Z.toast(`Only ${v.stock} available — you already have ${inCart} in your cart`); return; }
        Z.cart.add({ product_id: p.id, variant_id: v.id, qty: st.qty, title: p.title, color: v.color, size: v.size, image: p.images[colors.indexOf(v.color)] || p.images[0], slug: p.slug, sku: v.sku });
        if (t.hasAttribute('data-buy')) location.href = Z.url('checkout/');
        else if (Z.cartAdded) {
          Z.cartAdded({ src: Z.img(p.images[colors.indexOf(v.color)] || p.images[0] || ''), title: p.title, color: v.color, size: v.size, qty: st.qty,
            img: $('[data-cf-pdp] .cf-item[data-a="0"] img') || $('[data-cf-pdp] .cf-item img'), from: t });
          if (Z.btnDone) Z.btnDone(t);
        } else Z.toast('Added to cart', 'View cart', Z.url('cart/'));
      }
    });
    $('[data-qty]').addEventListener('change', (e) => { const v = variant(); st.qty = Math.max(1, Math.min(+e.target.value || 1, Math.min(10, v ? v.stock : 10))); e.target.value = st.qty; });
    root.addEventListener('change', (e) => { if (e.target.dataset.compare) e.target.checked = Z.compare.toggle(e.target.dataset.compare); });
    /* ---- share this product: WhatsApp, Facebook, Messenger, copy link, the phone's own share menu,
       and a ready-made ZHAM picture (Story / Post) for Instagram. Instagram does not let a website post
       for you or add a clickable link, so the picture is saved / shared and the link is copied for you. ---- */
    function openShare(opener) {
      const url = Z.abs('product/?p=' + p.slug), enc = encodeURIComponent;
      const left = Z.stockOf(p), avail = left <= 0 ? 'Sold out' : left <= 3 ? `Only ${left} left` : 'In stock';
      const price = money(API.effPrice(p)) + (p.sale_price ? ` (was ${money(p.price)})` : '');
      const blurb = (p.description || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      const head = `${p.title}\n${price} · ${avail}${blurb ? '\n' + blurb + (p.description.length > 140 ? '…' : '') : ''}`;
      const pic = () => p.images[colors.indexOf(st.color)] || p.images[0] || '';
      const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      let m = $('#share-modal'); if (!m) { m = document.createElement('div'); m.id = 'share-modal'; m.className = 'modal share-sheet'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Share this product'); document.body.appendChild(m); }
      const bg = $('.drawer-bg') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'drawer-bg' }));
      m.innerHTML = `<button class="icon-btn x" aria-label="Close">✕</button><h2>Share this product</h2>
        <div class="sh-card"><img src="${esc(Z.img(pic()))}" alt=""><div><strong>${esc(p.title)}</strong><div class="price">${Z.priceHtml(p)}</div><span class="small muted">${avail}</span></div></div>
        <div class="sh-grid">
          ${typeof navigator.share === 'function' ? '<button type="button" class="sh-btn primary" data-sh="native">Share with your phone’s apps</button>' : ''}
          <a class="sh-btn" data-sh="wa" href="https://wa.me/?text=${enc(head + '\n' + url)}" target="_blank" rel="noopener">WhatsApp</a>
          <a class="sh-btn" data-sh="fb" href="https://www.facebook.com/sharer/sharer.php?u=${enc(url)}" target="_blank" rel="noopener">Facebook</a>
          <button type="button" class="sh-btn" data-sh="msgr">Messenger</button>
          <button type="button" class="sh-btn" data-sh="copy">Copy link</button>
        </div>
        <div class="sh-ig"><h3>Instagram</h3>
          <p class="small muted">Instagram does not let a website post for you or add a clickable link. So: make the picture, post it in Instagram (Story, Post or message), and paste the link, which is copied for you, into a Link sticker or your bio.</p>
          <div class="sh-grid"><button type="button" class="sh-btn" data-sh="story">Story picture</button><button type="button" class="sh-btn" data-sh="post">Post picture</button></div></div>
        <p class="small muted sh-note" role="status" aria-live="polite"></p>`;
      const note = m.querySelector('.sh-note'), say = (t) => { note.textContent = t; };
      const copy = async () => {
        try { await navigator.clipboard.writeText(url); return true; } catch (e) {
          const ta = document.createElement('textarea'); ta.value = url; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0';
          document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* not allowed */ } ta.remove(); return ok;
        }
      };

      // the ZHAM picture (1080 wide: Story 1080x1920, Post 1080x1350)
      const makePicture = async (kind) => {
        const story = kind === 'story', W = 1080, H = story ? 1920 : 1350;
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
        const cs = getComputedStyle(document.body), serif = cs.getPropertyValue('--serif').trim() || 'Georgia, serif', sans = cs.getPropertyValue('--sans').trim() || 'sans-serif';
        try { await Promise.race([Promise.all([document.fonts.load(`500 64px ${serif}`), document.fonts.load(`500 30px ${sans}`)]), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* fall back to the system fonts */ }
        const img = await new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = Z.img(pic()); });
        const spaced = (t, y, font, color, gap) => { c.font = font; c.fillStyle = color; c.textAlign = 'left'; const ch = [...t], ws = ch.map((x) => c.measureText(x).width); let x = (W - (ws.reduce((a, b) => a + b, 0) + gap * (ch.length - 1))) / 2; ch.forEach((g, i) => { c.fillText(g, x, y); x += ws[i] + gap; }); c.textAlign = 'center'; };
        const wrap = (t, max, maxLines) => {
          const out = []; let cur = ''; for (const w of String(t).split(/\s+/)) { const test = cur ? cur + ' ' + w : w; if (c.measureText(test).width > max && cur) { out.push(cur); cur = w; } else cur = test; } out.push(cur);
          if (out.length > maxLines) { let last = out.slice(maxLines - 1).join(' '); while (c.measureText(last + '…').width > max && last.length > 1) last = last.slice(0, -1); out.length = maxLines - 1; out.push(last.trimEnd() + '…'); }
          return out;
        };
        const draw = (photo) => {
          c.clearRect(0, 0, W, H); c.fillStyle = '#F8F7F4'; c.fillRect(0, 0, W, H);
          c.strokeStyle = '#B89B62'; c.lineWidth = 2; c.strokeRect(34, 34, W - 68, H - 68); c.textBaseline = 'alphabetic'; c.textAlign = 'center';
          const top = story ? 300 : 116;
          spaced('ZHAM', top, `500 ${story ? 84 : 66}px ${serif}`, '#111111', story ? 34 : 28);
          spaced('TIMELESS STYLE. EVERYDAY LUXURY.', top + (story ? 52 : 42), `400 ${story ? 22 : 19}px ${sans}`, '#777777', 5);
          const pw = story ? 700 : 520, ph = Math.round(pw * 1.25), px = (W - pw) / 2, py = top + (story ? 100 : 74);
          c.save(); c.shadowColor = 'rgba(0,0,0,.15)'; c.shadowBlur = 40; c.shadowOffsetY = 14; c.fillStyle = '#FFFFFF'; c.fillRect(px, py, pw, ph); c.restore();
          c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
          if (photo) { const k = Math.max(pw / photo.width, ph / photo.height), dw = photo.width * k, dh = photo.height * k; c.drawImage(photo, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh); }
          else { const g = c.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, '#F1EDE4'); g.addColorStop(1, '#D9C7A3'); c.fillStyle = g; c.fillRect(px, py, pw, ph); c.fillStyle = 'rgba(17,17,17,.12)'; c.font = `500 ${pw / 4}px ${serif}`; c.textAlign = 'center'; c.fillText('ZHAM', W / 2, py + ph / 2 + pw / 12); }
          c.restore();
          let y = py + ph + (story ? 96 : 70);
          const lh = story ? 64 : 52; c.font = `500 ${story ? 54 : 44}px ${serif}`; c.fillStyle = '#111111'; c.textAlign = 'center';
          const lines = wrap(p.title, W - 200, 2); lines.forEach((ln, i) => c.fillText(ln, W / 2, y + i * lh)); y += (lines.length - 1) * lh + (story ? 78 : 62);
          const sz = story ? 56 : 46, now = money(API.effPrice(p));
          if (p.sale_price) {
            c.font = `500 ${sz}px ${sans}`; const wNow = c.measureText(now).width; c.font = `400 ${Math.round(sz * .62)}px ${sans}`; const old = money(p.price), wOld = c.measureText(old).width, gap = 26, x0 = (W - (wNow + gap + wOld)) / 2;
            c.textAlign = 'left'; c.font = `500 ${sz}px ${sans}`; c.fillStyle = '#8E7543'; c.fillText(now, x0, y);
            c.font = `400 ${Math.round(sz * .62)}px ${sans}`; c.fillStyle = '#999999'; c.fillText(old, x0 + wNow + gap, y); c.fillRect(x0 + wNow + gap, y - sz * .2, wOld, 2); c.textAlign = 'center';
          } else { c.font = `500 ${sz}px ${sans}`; c.fillStyle = '#111111'; c.fillText(now, W / 2, y); }
          y += story ? 56 : 46; spaced(avail.toUpperCase(), y, `500 ${story ? 24 : 21}px ${sans}`, left <= 0 ? '#A33A3A' : '#2F6B4F', 4);
          y += story ? 54 : 40; const bw = story ? 460 : 400, bh = story ? 88 : 76, bx = (W - bw) / 2;
          c.fillStyle = '#111111'; c.beginPath(); c.roundRect ? c.roundRect(bx, y, bw, bh, 4) : c.rect(bx, y, bw, bh); c.fill();
          spaced('ORDER NOW', y + bh / 2 + (story ? 10 : 9), `500 ${story ? 30 : 26}px ${sans}`, '#FFFFFF', 6);
          y += bh + (story ? 66 : 54); spaced(new URL(url).host, y, `400 ${story ? 28 : 24}px ${sans}`, '#555555', 2);
        };
        const toBlob = () => new Promise((res, rej) => { try { cv.toBlob((b) => (b ? res(b) : rej(new Error('empty'))), 'image/jpeg', 0.92); } catch (e) { rej(e); } });
        draw(img);
        try { return { blob: await toBlob(), photo: !!img }; } catch (e) { draw(null); return { blob: await toBlob(), photo: false }; }   // photo came from a site that blocks copying: make the picture without it
      };
      const sharePicture = async (btn, kind) => {
        const label = btn.textContent; btn.disabled = true; btn.textContent = 'Making picture…'; say('');
        try {
          const { blob, photo } = await makePicture(kind);
          const file = new File([blob], `zham-${p.slug}-${kind}.jpg`, { type: 'image/jpeg' }); const copied = await copy();
          const extra = (photo ? '' : ' The photo could not be added, so the picture shows the name and price only.');
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try { await navigator.share({ files: [file], title: p.title, text: head }); say('Choose Instagram in the menu, then Story, Post or Message.' + (copied ? ' The link is copied: paste it into a Link sticker or your bio.' : '') + extra); }
            catch (e) { if (e && e.name !== 'AbortError') say('Sharing was not possible on this phone. Use Copy link instead.'); }
          } else {
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000);
            say('Picture saved' + (copied ? ' and link copied' : '') + '. Open Instagram, pick it for a Story or Post, and paste the link into a Link sticker or your bio.' + extra);
          }
        } catch (e) { say('Could not make the picture on this device. Please use Copy link instead.'); }
        btn.disabled = false; btn.textContent = label;
      };
      m.onclick = async (e) => {
        const b = e.target.closest('[data-sh]'); if (!b || b.disabled) return; const k = b.dataset.sh;
        if (k === 'wa' || k === 'fb') return say(k === 'wa' ? 'Opening WhatsApp…' : 'Opening Facebook…');       // plain links: the browser opens them
        if (k === 'copy') return say((await copy()) ? 'Link copied.' : 'Could not copy. Please copy the link from the address bar.');
        if (k === 'native') { try { await navigator.share({ title: p.title, text: head, url }); } catch (x) { /* closed without sharing */ } return; }
        if (k === 'msgr') {
          const ok = await copy();
          if (mobile) { say('Opening Messenger…' + (ok ? ' The link is copied too.' : '')); location.href = 'fb-messenger://share/?link=' + enc(url); }
          else say(ok ? 'Link copied. Open Messenger and paste it into a chat.' : 'Open Messenger and send the link of this page.');
          return;
        }
        if (k === 'story' || k === 'post') await sharePicture(b, k);
      };
      const close = () => { m.classList.remove('open'); bg.classList.remove('open'); document.removeEventListener('keydown', onKey); if (opener && opener.focus) opener.focus(); };
      const onKey = (e) => { if (e.key === 'Escape') close(); };
      m.querySelector('.x').onclick = close; bg.onclick = close; document.addEventListener('keydown', onKey);
      m.classList.add('open'); bg.classList.add('open'); (m.querySelector('.sh-btn') || m.querySelector('.x')).focus();
    }
    function openChart() {
      const c = p.size_chart; let m = $('#chart-modal'); if (!m) { m = document.createElement('div'); m.id = 'chart-modal'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', 'Size chart'); document.body.appendChild(m); }
      const bg = $('.drawer-bg') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'drawer-bg' }));
      m.innerHTML = `<button class="icon-btn x" aria-label="Close">✕</button><h2>Size chart</h2><div class="scroll-x"><table class="tbl"><tr>${c.columns.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${c.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div><p class="small muted" style="margin-top:12px">Measurements are body measurements in inches. If you are between sizes, message us on WhatsApp.</p>`;
      const close = () => { m.classList.remove('open'); bg.classList.remove('open'); }; m.querySelector('.x').onclick = close; bg.onclick = close; m.classList.add('open'); bg.classList.add('open'); m.querySelector('.x').focus();
      document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
    }
    // reviews
    const revs = await API.reviews(p.id); const avg = revs.length ? revs.reduce((s, r) => s + r.rating, 0) / revs.length : 0;
    $('[data-reviews]').innerHTML = revs.length ? `<p><span class="stars">${'★'.repeat(Math.round(avg))}${'☆'.repeat(5 - Math.round(avg))}</span> ${avg.toFixed(1)} out of 5 · ${revs.length} review${revs.length > 1 ? 's' : ''}</p>` + revs.map(r => `<div class="item"><div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div><p style="margin:6px 0">${esc(r.body)}</p><span class="small muted">${esc(r.name)} · ${Z.date(r.created_at, false)}</span></div>`).join('') : '<p class="muted">No reviews yet.</p>';
    const u = await API.user(); const rf = $('[data-review-form]');
    rf.innerHTML = u ? `<form class="card-list" style="max-width:560px" data-rform><h3>Write a review</h3><div class="field"><label for="rname">Name shown with review</label><input id="rname" name="name" required minlength="2" maxlength="60"></div><div class="field"><label for="rrating">Rating</label><select id="rrating" name="rating">${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} star${n > 1 ? 's' : ''}</option>`).join('')}</select></div><div class="field"><label for="rbody">Your review</label><textarea id="rbody" name="body" required minlength="5" maxlength="1500"></textarea></div><button class="btn">Submit review</button><p class="form-msg"></p><p class="small muted">Reviews are published after our team checks them.</p></form>`
      : `<p class="small"><a class="link" href="${Z.url('login/')}?next=${encodeURIComponent(location.pathname + location.search)}">Log in</a> to write a review.</p>`;
    const f = $('[data-rform]'); if (f) f.onsubmit = async (e) => { e.preventDefault(); const msg = f.querySelector('.form-msg'); try { await API.addReview(p.id, { name: f.name.value.trim(), rating: +f.rating.value, body: f.body.value.trim() }); f.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Thank you. Your review will appear after it is approved.'; } catch (err) { msg.className = 'form-msg err'; msg.textContent = Z.errMsg(err); } };
    // related + recent
    const all = await API.products();
    grid($('[data-related]'), Z.smart ? Z.smart.related(p, all, 4) : all.filter(x => x.id !== p.id && (x.category === p.category || (x.type === p.type && x.gender === p.gender))).slice(0, 4));
    const rec = Z.recent.ids().filter(id => id !== p.id).map(id => all.find(x => x.id === id)).filter(Boolean).slice(0, 4);
    if (rec.length) { $('[data-recent-wrap]').hidden = false; grid($('[data-recent]'), rec); }
    // structured data
    const site = window.ZHAM_CONFIG.SITE_URL || '';
    const abs = (src) => /^https?:/.test(src) ? src : Z.abs(src);
    jsonLd({ '@context': 'https://schema.org', '@type': 'Product', name: p.title, sku: p.sku, description: p.description, image: p.images.map(abs), brand: { '@type': 'Brand', name: 'ZHAM' },
      offers: { '@type': 'Offer', url: Z.abs('product/?p=' + p.slug), priceCurrency: 'PKR', price: API.effPrice(p), availability: Z.stockOf(p) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', itemCondition: 'https://schema.org/NewCondition' },
      ...(revs.length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: revs.length } } : {}) });
    jsonLd({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: Z.abs('') }, { '@type': 'ListItem', position: 2, name: crumbsCat[1], item: Z.abs(crumbsCat[0]) }, { '@type': 'ListItem', position: 3, name: p.title }] });
  };

  /* ---------------- CART ---------------- */
  const summaryHtml = (sub, fee, disc, total, feeKnown = true) => `<div class="row"><span>Subtotal</span><span data-sub>${money(sub)}</span></div>
    <div class="row"><span>Delivery</span><span>${feeKnown ? (fee ? money(fee) : 'Free') : 'Calculated at checkout'}</span></div>
    ${disc ? `<div class="row"><span>Discount</span><span>−${money(disc)}</span></div>` : ''}
    <div class="row total"><span>Total</span><span data-total>${money(total)}</span></div>`;
  const deliveryFee = (s, sub) => { let fee = +s.delivery.flat_fee || 0; if (s.delivery.free_over > 0 && sub >= s.delivery.free_over) fee = 0; return fee; };

  P.cart = async () => {
    const s = Z.settings || await API.settings(); const root = $('[data-cart]');
    const draw = async () => {
      const lines = await Z.cart.resolve();
      if (!lines.length) { root.innerHTML = `<div class="empty"><h1 style="font-size:clamp(1.7rem,3vw,2.5rem)">Your cart is empty</h1><p class="muted" style="margin:0 auto 20px">Browse watches and clothing for men and women.</p><a class="btn" href="${Z.url('watches/')}">Shop watches</a> <a class="btn ghost" href="${Z.url('clothing/')}">Shop clothing</a></div>`; return; }
      const valid = lines.filter(l => l.available && l.stock >= l.qty);
      const sub = valid.reduce((a, l) => a + l.price * l.qty, 0); const fee = deliveryFee(s, sub);
      const code = Z.store.get('coupon', ''); let disc = 0, couponMsg = '', free = false;
      if (code) { const r = await API.validateCoupon(code, valid.map(l => ({ variant_id: l.variant_id, qty: l.qty }))); if (r.ok) { disc = r.discount; free = r.free_delivery; couponMsg = r.message; } else { couponMsg = r.message; } }
      const f2 = free ? 0 : fee;
      root.innerHTML = `<div class="two-col"><div><h1 style="font-size:2rem">Cart</h1>${lines.map(l => `<div class="line">
          <a href="${Z.url('product/?p=' + l.slug)}"><img src="${Z.img(l.image)}" alt="${esc(l.title)}"></a>
          <div><a class="t" href="${Z.url('product/?p=' + l.slug)}">${esc(l.title)}</a><div class="small muted">${esc([l.color, l.size && 'Size ' + l.size].filter(Boolean).join(' · '))}</div>
            ${!l.available ? '<p class="small" style="color:var(--bad)">No longer available — please remove</p>' : l.stock < l.qty ? `<p class="small" style="color:var(--bad)">Only ${l.stock} left — reduce quantity</p>` : ''}
            <div class="qty" style="margin-top:10px"><button type="button" data-dq="${l.variant_id}" data-d="-1" aria-label="Decrease">−</button><input type="number" value="${l.qty}" readonly aria-label="Quantity"><button type="button" data-dq="${l.variant_id}" data-d="1" aria-label="Increase">+</button></div>
            <div><button class="rm" data-rm="${l.variant_id}">Remove</button></div></div>
          <div>${money(l.price * l.qty)}</div></div>`).join('')}</div>
        <aside class="summary"><h2 style="font-size:1.4rem">Order summary</h2>
          <form class="coupon" data-coupon><label class="sr-only" for="cc">Coupon code</label><input id="cc" name="code" placeholder="Coupon code" value="${esc(code)}" maxlength="20"><button class="btn ghost sm">${code ? 'Update' : 'Apply'}</button></form>
          ${couponMsg ? `<p class="small" style="color:${disc || free ? 'var(--ok)' : 'var(--bad)'}">${esc(couponMsg)}${code ? ' · <button type="button" data-rmcoupon style="background:none;border:0;padding:0;text-decoration:underline">remove</button>' : ''}</p>` : ''}
          ${summaryHtml(sub, f2, disc, Math.max(sub - disc + f2, 0))}
          <a class="btn block" style="margin-top:18px" href="${Z.url('checkout/')}" ${valid.length !== lines.length ? 'aria-disabled="true" onclick="return false" style="opacity:.45;margin-top:18px"' : ''}>Checkout</a>
          <p class="small muted" style="margin-top:12px">Payment: 100% in advance by ${Object.values(s.payment_methods).filter(m => m.enabled).map(m => esc(m.label)).join(' or ')}. Cash on delivery is not available.</p></aside></div>`;
    };
    root.addEventListener('click', async (e) => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.rm) { Z.cart.remove(t.dataset.rm); draw(); }
      if (t.dataset.dq) { const it = Z.cart.items().find(i => i.variant_id === t.dataset.dq); const lines = await Z.cart.resolve(); const l = lines.find(x => x.variant_id === t.dataset.dq); const nq = it.qty + +t.dataset.d; if (l && nq > l.stock) { Z.toast(`Only ${l.stock} available`); return; } Z.cart.setQty(t.dataset.dq, nq); draw(); }
      if (t.hasAttribute('data-rmcoupon')) { Z.store.set('coupon', ''); draw(); }
    });
    root.addEventListener('submit', (e) => { if (e.target.matches('[data-coupon]')) { e.preventDefault(); Z.store.set('coupon', e.target.code.value.trim().toUpperCase()); draw(); } });
    draw();
  };

  /* ---------------- CHECKOUT ---------------- */
  P.checkout = async () => {
    const s = Z.settings || await API.settings(); const root = $('[data-checkout]');
    const lines = await Z.cart.resolve();
    if (!lines.length) { root.innerHTML = `<div class="empty"><h1 style="font-size:clamp(1.7rem,3vw,2.5rem)">Your cart is empty</h1><a class="btn" href="${Z.url('shop/')}">Continue shopping</a></div>`; return; }
    const bad = lines.filter(l => !l.available || l.stock < l.qty);
    if (bad.length) { root.innerHTML = `<div class="empty"><h1 style="font-size:clamp(1.7rem,3vw,2.5rem)">Some items need attention</h1><p class="muted" style="margin:0 auto 18px">Stock changed for ${bad.length} item(s). Please review your cart.</p><a class="btn" href="${Z.url('cart/')}">Review cart</a></div>`; return; }
    const methods = Object.entries(s.payment_methods).filter(([, m]) => m.enabled);
    const sub = lines.reduce((a, l) => a + l.price * l.qty, 0); let fee = deliveryFee(s, sub);
    const code = Z.store.get('coupon', ''); let disc = 0, couponOk = false;
    if (code) { const r = await API.validateCoupon(code, lines.map(l => ({ variant_id: l.variant_id, qty: l.qty }))); if (r.ok) { couponOk = true; disc = r.discount; if (r.free_delivery) fee = 0; } }
    const prof = await API.profile().catch(() => null); const addrs = prof ? await API.addresses().catch(() => []) : [];
    const cities = ['Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Hyderabad', 'Bahawalpur', 'Sargodha', 'Sukkur', 'Dera Ghazi Khan', 'Rajanpur', 'Rahim Yar Khan', 'Abbottabad', 'Mardan', 'Sahiwal'];
    root.innerHTML = `<div class="two-col"><form data-form novalidate>
        <h1 style="font-size:2rem">Checkout</h1>
        ${!prof ? `<p class="small muted">Have an account? <a class="link" href="${Z.url('login/')}?next=${encodeURIComponent(location.pathname)}">Log in</a> to see this order in My Orders. You can also check out as a guest.</p>` : ''}
        ${addrs.length ? `<div class="field"><label for="saddr">Saved addresses</label><select id="saddr"><option value="">Choose a saved address</option>${addrs.map(a => `<option value="${a.id}">${esc(a.label)} — ${esc(a.city)}</option>`).join('')}</select></div>` : ''}
        <h2 style="font-size:1.3rem;margin-top:20px">Delivery details</h2>
        <div class="field"><label for="n">Full name</label><input id="n" name="customer_name" autocomplete="name" required minlength="3" maxlength="120" value="${esc(prof && prof.full_name || '')}"></div>
        <div class="grid-2"><div class="field"><label for="ph">Mobile number</label><input id="ph" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="03XX XXXXXXX" required value="${esc(prof && prof.phone || '')}"></div>
        <div class="field"><label for="em">Email (optional)</label><input id="em" name="email" type="email" autocomplete="email" maxlength="160" value="${esc(prof && prof.email || '')}"></div></div>
        <div class="field"><label for="ct">City</label><input id="ct" name="city" list="cities" autocomplete="address-level2" required maxlength="60"><datalist id="cities">${cities.map(c => `<option value="${c}">`).join('')}</datalist></div>
        <div class="field"><label for="ad">Complete address</label><textarea id="ad" name="address" autocomplete="street-address" required minlength="10" maxlength="400" placeholder="House / flat, street, area, nearby landmark"></textarea></div>
        <div class="field"><label for="nt">Order notes (optional)</label><textarea id="nt" name="notes" maxlength="500" style="min-height:70px"></textarea></div>
        <h2 style="font-size:1.3rem;margin-top:20px">Payment</h2>
        ${methods.map(([k, m], i) => `<label class="pay-opt"><input type="radio" name="payment_method" value="${k}" ${i === 0 ? 'checked' : ''}><span><strong>${esc(m.label)}</strong><br><span class="small muted">Send ${money(Math.max(sub - disc + fee, 0))} to ${esc(m.number)}, then submit the transaction ID</span></span></label>`).join('')}
        <div class="notice">Cash on delivery is not available. You pay 100% in advance. After you place the order, the next page shows the exact number and amount. We confirm your order only after we verify the payment in our ${methods.map(([, m]) => esc(m.label)).join('/')} account.</div>
        <label class="check"><input type="checkbox" name="agree" required> <span>I agree to the <a class="link" href="${Z.url('terms/')}" target="_blank">terms</a> and <a class="link" href="${Z.url('return-policy/')}" target="_blank">return policy</a>.</span></label>
        <p class="form-msg err" data-msg role="alert"></p>
        <button class="btn block" data-place style="margin-top:8px">Place order and pay ${money(Math.max(sub - disc + fee, 0))}</button>
      </form>
      <aside class="summary"><h2 style="font-size:1.4rem">Your order</h2>
        ${lines.map(l => `<div style="display:grid;grid-template-columns:56px 1fr auto;gap:12px;margin-bottom:12px;font-size:.92rem"><img src="${Z.img(l.image)}" alt="" style="width:56px;aspect-ratio:4/5;object-fit:cover;background:#fff"><div>${esc(l.title)}<div class="small muted">${esc([l.color, l.size].filter(Boolean).join(' · '))} × ${l.qty}</div></div><div>${money(l.price * l.qty)}</div></div>`).join('')}
        ${couponOk ? `<p class="small" style="color:var(--ok)">Coupon ${esc(code)} applied</p>` : ''}
        ${summaryHtml(sub, fee, disc, Math.max(sub - disc + fee, 0))}
        <p class="small muted" style="margin-top:12px">Final amounts are confirmed by our server when you place the order.</p></aside></div>`;
    const f = $('[data-form]');
    const sel = $('#saddr'); if (sel) sel.onchange = () => { const a = addrs.find(x => x.id === sel.value); if (a) { f.customer_name.value = a.full_name; f.phone.value = a.phone; f.city.value = a.city; f.address.value = a.address; } };
    f.onsubmit = async (e) => {
      e.preventDefault(); const msg = $('[data-msg]'); msg.textContent = '';
      const fail = (m, el) => { msg.textContent = m; if (el) el.focus(); };
      if (f.customer_name.value.trim().length < 3) return fail('Please enter your full name.', f.customer_name);
      if (!API.normPhone(f.phone.value)) return fail('Please enter a valid Pakistani mobile number, for example 0300 1234567.', f.phone);
      if (f.email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value)) return fail('Please enter a valid email address or leave it empty.', f.email);
      if (f.city.value.trim().length < 2) return fail('Please enter your city.', f.city);
      if (f.address.value.trim().length < 10) return fail('Please enter your complete address (house, street, area).', f.address);
      if (!f.agree.checked) return fail('Please accept the terms and return policy.', f.agree);
      const btn = $('[data-place]'); Z.busy(btn, true, 'Placing order…');
      try {
        const res = await API.placeOrder({ customer_name: f.customer_name.value, phone: f.phone.value, email: f.email.value, city: f.city.value, address: f.address.value, notes: f.notes.value,
          payment_method: f.payment_method.value, coupon: couponOk ? code : '', items: Z.cart.items().map(i => ({ variant_id: i.variant_id, qty: i.qty })) });
        const mine = Z.store.get('my_orders', []); mine.unshift({ order_no: res.order_no, token: res.access_token, total: res.total, created_at: res.created_at }); Z.store.set('my_orders', mine.slice(0, 30));
        Z.cart.clear();
        location.href = Z.url(`payment/?order=${encodeURIComponent(res.order_no)}&t=${encodeURIComponent(res.access_token)}`);
      } catch (err) { Z.busy(btn, false); fail(Z.errMsg(err)); }
    };
  };

  /* ---------------- PAYMENT ---------------- */
  P.payment = async () => {
    const root = $('[data-payment]'); const no = Z.qs('order'); let token = Z.qs('t');
    if (!token && no) { const saved = Z.store.get('my_orders', []).find(o => o.order_no === no); if (saved) token = saved.token; else token = await API.myOrderToken(no).catch(() => null); }
    if (!no || !token) { root.innerHTML = `<div class="empty"><h1 style="font-size:2rem">Payment link incomplete</h1><p class="muted" style="margin:0 auto 18px">Open the payment page from My Orders, or track your order with its Order ID.</p><a class="btn" href="${Z.url('track/')}">Track an order</a></div>`; return; }
    const s = Z.settings || await API.settings();
    let o; try { o = await API.orderForPayment(no, token); } catch (e) { root.innerHTML = `<div class="empty"><h1 style="font-size:2rem">Order not found</h1><p class="muted">${esc(Z.errMsg(e))}</p></div>`; return; }
    const pm = s.payment_methods[o.payment_method] || {}; const wa = s.store.whatsapp;
    const lastTxn = (o.payments || []).slice(-1)[0];
    const waBtn = (txn) => wa ? `<a class="btn gold" target="_blank" rel="noopener" href="${Z.waLink(wa, Z.orderMessage(o, s, { txn }))}">Send order details on WhatsApp</a>` : '';
    if (o.status === 'cancelled') { root.innerHTML = `<div class="empty"><h1 style="font-size:2rem">Order ${esc(o.order_no)} was cancelled</h1><p class="muted">Contact us on WhatsApp if you think this is a mistake.</p></div>`; return; }
    if (['pending_verification', 'approved', 'refunded'].includes(o.payment_status)) {
      const ok = o.payment_status === 'approved';
      root.innerHTML = `<div style="max-width:640px;padding:20px 0 80px"><p><span class="badge ${ok ? 'ok' : 'warn'}">${ok ? 'Payment confirmed' : 'Payment Verification Pending'}</span></p>
        <h1 style="font-size:2.2rem">${ok ? 'Payment verified — thank you' : 'Payment submitted'}</h1>
        <p>Order <strong>${esc(o.order_no)}</strong> · ${money(o.total)}${lastTxn ? ` · Transaction ID ${esc(lastTxn.txn_id)}` : ''}</p>
        <p>${ok ? 'Your order is confirmed and will be prepared for dispatch.' : `We will check this payment in our ${esc(pm.label)} account and confirm your order. Your order is <strong>not confirmed until the payment is verified</strong>.`} Keep your Order ID to track the order.</p>
        <div class="notice">To make sure we see your order immediately, send the details to us on WhatsApp. The message is already written — you only need to press send.</div>
        <p style="display:flex;gap:10px;flex-wrap:wrap">${waBtn(lastTxn && lastTxn.txn_id)}<a class="btn ghost" href="${Z.url('track/')}?order=${encodeURIComponent(o.order_no)}">Track this order</a></p></div>`;
      return;
    }
    const rejected = o.payment_status === 'rejected';
    root.innerHTML = `<div class="two-col" style="padding-top:12px"><div>
        <p><span class="badge ${rejected ? 'bad' : ''}">${rejected ? 'Payment could not be verified' : 'Order received — awaiting payment'}</span></p>
        <h1 style="font-size:2.2rem">Pay with ${esc(pm.label)}</h1>
        ${rejected ? `<div class="notice warn">We could not verify your last payment${lastTxn && lastTxn.review_note ? ': ' + esc(lastTxn.review_note) : ''}. Please check the transaction ID and submit again, or contact us on WhatsApp.</div>` : ''}
        <div class="pay-card"><div class="small muted">Amount to send</div><div class="amount" data-amount>${money(o.total)}</div>
          <div class="small muted" style="margin-top:14px">${esc(pm.label)} account number</div>
          <div class="pay-number"><span data-number>${esc(pm.number)}</span><button type="button" class="btn ghost sm" data-copy="${esc(pm.number)}">Copy number</button></div>
          ${pm.account_title ? `<div class="small">Account title: <strong>${esc(pm.account_title)}</strong></div>` : ''}
          <p class="small muted" style="margin:10px 0 0">Order ID: <strong>${esc(o.order_no)}</strong> <button type="button" class="link small" style="background:none;border:0;padding:0;border-bottom:1px solid var(--gold)" data-copy="${esc(o.order_no)}">copy</button></p></div>
        <ol class="steps"><li>Open your ${esc(pm.label)} app (or any bank / wallet app) and send exactly <strong>${money(o.total)}</strong> to <strong>${esc(pm.number)}</strong>.</li><li>Copy the transaction ID (TID) from the confirmation message or receipt.</li><li>Enter the transaction ID below and upload a screenshot of the receipt.</li><li>We verify the payment and confirm your order. You can track it any time.</li></ol>
        <form data-payform novalidate class="pay-card" style="margin-top:10px"><h2 style="font-size:1.3rem">Submit payment proof</h2>
          <div class="field"><label for="txn">Transaction ID</label><input id="txn" name="txn" required inputmode="text" autocomplete="off" maxlength="40" placeholder="e.g. 31234567890"></div>
          <div class="field"><label for="proof">Payment screenshot (JPG, PNG, WebP or PDF, max 5 MB)</label>
            <label class="drop" for="proof" data-drop><span>Choose screenshot</span><input id="proof" name="proof" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" class="sr-only" required></label></div>
          <p class="form-msg err" data-msg role="alert"></p>
          <button class="btn block" data-submit>Submit payment for verification</button>
          <p class="small muted" style="margin-top:10px">Submitting does not confirm the payment — our team checks every transaction first.</p></form>
      </div>
      <aside class="summary"><h2 style="font-size:1.3rem">Order ${esc(o.order_no)}</h2>
        ${o.items.map(i => `<div style="display:flex;justify-content:space-between;gap:10px;font-size:.92rem;margin-bottom:8px"><span>${esc(i.title)}<br><span class="small muted">${esc([i.color, i.size].filter(Boolean).join(' · '))} × ${i.qty}</span></span><span>${money(i.unit_price * i.qty)}</span></div>`).join('')}
        ${summaryHtml(o.subtotal, o.delivery_fee, o.discount, o.total)}
        <p class="small muted" style="margin-top:14px">Delivery to ${esc(o.city)}. Questions? ${wa ? `<a class="link" target="_blank" rel="noopener" href="${Z.waLink(wa, 'Hello ZHAM, about my order ' + o.order_no)}">WhatsApp us</a>` : ''}</p></aside></div>`;
    root.addEventListener('click', async (e) => { const c = e.target.closest('[data-copy]'); if (!c) return; try { await navigator.clipboard.writeText(c.dataset.copy); Z.toast('Copied ' + c.dataset.copy); } catch (er) { Z.toast('Copy failed — please select the number manually'); } });
    const f = $('[data-payform]'); const fileIn = f.proof;
    fileIn.onchange = () => { const file = fileIn.files[0]; const d = $('[data-drop]'); if (!file) return; d.querySelector('span').textContent = file.name; const old = d.querySelector('img'); if (old) old.remove(); if (file.type.startsWith('image/')) { const im = document.createElement('img'); im.src = URL.createObjectURL(file); im.alt = 'Selected screenshot'; d.appendChild(im); } };
    f.onsubmit = async (e) => {
      e.preventDefault(); const msg = $('[data-msg]'); msg.textContent = '';
      const txn = f.txn.value.replace(/\s/g, '').toUpperCase(); const file = fileIn.files[0];
      if (!/^[A-Z0-9]{6,30}$/.test(txn)) { msg.textContent = 'Enter the transaction ID exactly as shown in your receipt (6–30 letters or numbers).'; f.txn.focus(); return; }
      if (!file) { msg.textContent = 'Please choose the payment screenshot.'; return; }
      if (file.size > 5 * 1024 * 1024) { msg.textContent = 'The file is larger than 5 MB. Please upload a smaller screenshot.'; return; }
      if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) { msg.textContent = 'Please upload a JPG, PNG, WebP or PDF file.'; return; }
      const btn = $('[data-submit]'); Z.busy(btn, true, 'Uploading…');
      try { const path = await API.uploadProof(o.order_no, file); await API.submitPayment(o.order_no, token, txn, path); P.payment(); window.scrollTo(0, 0); }
      catch (err) { Z.busy(btn, false); msg.textContent = Z.errMsg(err); }
    };
  };

  /* ---------------- TRACK ---------------- */
  const FLOW = ['received', 'payment_pending', 'payment_confirmed', 'processing', 'ready', 'dispatched', 'delivered'];
  P.track = async () => {
    const f = $('[data-track]'); const out = $('[data-track-result]');
    if (Z.qs('order')) f.order.value = Z.qs('order');
    const saved = Z.store.get('my_orders', []);
    if (saved.length) $('[data-recent-orders]').innerHTML = `<p class="small muted">Orders placed on this device: ${saved.slice(0, 5).map(o => `<a class="link" href="${Z.url('payment/?order=' + o.order_no + '&t=' + o.token)}">${esc(o.order_no)}</a>`).join(', ')}</p>`;
    f.onsubmit = async (e) => {
      e.preventDefault(); const btn = f.querySelector('button'); Z.busy(btn, true, 'Checking…'); out.innerHTML = '';
      try {
        const o = await API.track(f.order.value, f.phone.value); Z.busy(btn, false);
        const ev = (s) => (o.events || []).filter(x => x.status === s).slice(-1)[0];
        const cur = o.status === 'payment_pending' || o.status === 'received' ? FLOW.indexOf(o.status) : FLOW.indexOf(o.status);
        const special = ['cancelled', 'return_requested', 'refunded'].includes(o.status);
        out.innerHTML = `<div class="pay-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><h2 style="font-size:1.4rem;margin:0">${esc(o.order_no)}</h2><span class="small muted">Placed ${Z.date(o.created_at)} · ${money(o.total)} · ${esc(o.city)}</span></div><span class="badge ${o.status === 'cancelled' ? 'bad' : o.status === 'delivered' ? 'ok' : 'warn'}">${esc(API.STATUS[o.status])}</span></div>
          ${special ? `<p style="margin-top:16px">${o.status === 'cancelled' ? 'This order was cancelled.' : o.status === 'refunded' ? 'This order has been marked refunded.' : 'Your return/exchange request is being reviewed.'}</p>` :
          `<ol class="timeline">${FLOW.map((s, i) => `<li class="${i <= cur ? 'done' : ''} ${i === cur ? 'current' : ''}">${esc(API.STATUS[s])}${ev(s) ? `<small>${Z.date(ev(s).created_at)}</small>` : ''}</li>`).join('')}</ol>`}
          ${o.payment_status === 'awaiting_payment' || o.payment_status === 'rejected' ? `<div class="notice warn">${o.payment_status === 'rejected' ? 'We could not verify your payment.' : 'We have not received payment proof for this order yet.'} ${(() => { const sv = saved.find(x => x.order_no === o.order_no); return sv ? `<a class="link" href="${Z.url('payment/?order=' + o.order_no + '&t=' + sv.token)}">Pay now</a>` : 'Open the payment link from the device you ordered on, or contact us on WhatsApp.'; })()}</div>` : ''}
          ${o.courier || o.tracking_no ? `<p><strong>Courier:</strong> ${esc(o.courier || '')} ${o.tracking_no ? `· Tracking number <strong>${esc(o.tracking_no)}</strong>` : ''}${o.dispatched_at ? ` · Dispatched ${Z.date(o.dispatched_at, false)}` : ''}</p>` : ''}
          <div class="scroll-x"><table class="tbl">${o.items.map(i => `<tr><td>${esc(i.title)}</td><td>${esc([i.color, i.size].filter(Boolean).join(' · '))}</td><td>× ${i.qty}</td></tr>`).join('')}</table></div>
          ${o.status === 'delivered' ? `<p style="margin-top:14px"><a class="link" href="${Z.url('returns/')}?order=${encodeURIComponent(o.order_no)}">Request a return or exchange</a></p>` : ''}</div>`;
      } catch (err) { Z.busy(btn, false); out.innerHTML = `<p class="form-msg err">${esc(Z.errMsg(err))}</p>`; }
    };
    if (Z.qs('order') && Z.qs('phone')) { f.phone.value = Z.qs('phone'); f.requestSubmit(); }
  };

  /* ---------------- RETURNS ---------------- */
  P.returns = async () => {
    const f = $('[data-return]'); if (Z.qs('order')) f.order.value = Z.qs('order');
    const s = Z.settings || await API.settings(); $('[data-window]').textContent = s.returns.window_days;
    f.onsubmit = async (e) => {
      e.preventDefault(); const msg = f.querySelector('.form-msg'); const btn = f.querySelector('button'); Z.busy(btn, true);
      try { await API.requestReturn(f.order.value, f.phone.value, f.kind.value, f.reason.value, f.details.value); f.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Request received. We will contact you on WhatsApp after reviewing it. Approval is not automatic.'; }
      catch (err) { msg.className = 'form-msg err'; msg.textContent = Z.errMsg(err); }
      Z.busy(btn, false);
    };
  };

  /* ---------------- WISHLIST / COMPARE ---------------- */
  P.wishlist = async () => {
    const u = await API.user(); if (u) { try { Z.store.set('wish', await API.wishlistSync(Z.wish.ids())); Z.updateCounts(); } catch (e) { } }
    const all = await API.products(); const list = Z.wish.ids().map(id => all.find(p => p.id === id)).filter(Boolean);
    const g = $('[data-grid="wish"]');
    if (!list.length) g.outerHTML = `<div class="empty"><h2>Your wishlist is empty</h2><p class="muted" style="margin:0 auto 18px">Tap the heart on any product to save it here.</p><a class="btn" href="${Z.url('shop/')}">Browse products</a></div>`;
    else grid(g, list);
    document.addEventListener('click', (e) => { if (e.target.closest('[data-wish]')) setTimeout(P.wishlist, 50); }, { once: true });
  };
  P.compare = async () => {
    const all = await API.products(); const list = Z.compare.ids().map(id => all.find(p => p.id === id)).filter(Boolean); const root = $('[data-compare-table]');
    if (!list.length) { root.innerHTML = `<div class="empty"><h2>Nothing to compare yet</h2><p class="muted" style="margin:0 auto 18px">Tick “Compare” on up to 3 products in the shop.</p><a class="btn" href="${Z.url('shop/')}">Go to shop</a></div>`; return; }
    const keys = [...new Set(list.flatMap(p => Object.keys(p.specs || {})))];
    const row = (label, fn) => `<tr><th>${label}</th>${list.map(p => `<td>${fn(p)}</td>`).join('')}</tr>`;
    root.innerHTML = `<div class="scroll-x"><table class="tbl" style="min-width:${list.length * 220 + 140}px"><tr><th></th>${list.map(p => `<td><a href="${Z.productUrl(p)}"><img src="${Z.img(p.images[0])}" alt="" style="width:160px;aspect-ratio:4/5;object-fit:cover;background:var(--ivory)"></a><a class="t" href="${Z.productUrl(p)}"><strong>${esc(p.title)}</strong></a><br><button class="link small" style="background:none;border:0;padding:0;margin-top:6px" data-rmc="${p.id}">Remove</button></td>`).join('')}</tr>
      ${row('Price', p => `<div class="price">${Z.priceHtml(p)}</div>`)}${row('Category', p => esc(p.category_name || ''))}${row('For', p => ({ men: 'Men', women: 'Women', unisex: 'Everyone' }[p.gender]))}
      ${row('Colours', p => esc([...new Set(p.variants.map(v => v.color))].join(', ')))}${row('Sizes', p => esc([...new Set(p.variants.map(v => v.size))].filter(Boolean).join(', ') || '—'))}
      ${keys.map(k => row(esc(k), p => esc((p.specs || {})[k] || '—'))).join('')}${row('Availability', p => Z.stockOf(p) > 0 ? 'In stock' : 'Sold out')}</table></div>`;
    root.onclick = (e) => { const b = e.target.closest('[data-rmc]'); if (b) { Z.compare.toggle(b.dataset.rmc); P.compare(); } };
  };

  /* ---------------- CONTACT ---------------- */
  P.contact = async () => {
    const s = Z.settings || await API.settings(); const f = $('[data-contact]');
    f.onsubmit = (e) => { e.preventDefault(); if (!s.store.whatsapp) return; const txt = `Hello ZHAM,\nName: ${f.name.value}\n${f.order.value ? 'Order: ' + f.order.value + '\n' : ''}\n${f.message.value}`; window.open(Z.waLink(s.store.whatsapp, txt), '_blank', 'noopener'); };
  };
})();
