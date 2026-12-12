/* ZHAM core: helpers, cart, wishlist, header, product cards, WhatsApp messages */
(function () {
  const Z = window.Z = {};
  const API = window.ZAPI;
  Z.base = document.body.dataset.base || '';
  Z.page = document.body.dataset.page || '';
  Z.$ = (s, r = document) => r.querySelector(s);
  Z.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  Z.esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  Z.money = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-PK');
  Z.date = (d, time) => d ? new Date(d).toLocaleString('en-PK', time === false ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
  // "Flat" build: every file sits in one folder (for uploading from a phone). Pages become name.html, assets lose their folders.
  Z.flat = document.body.dataset.flat === '1';
  const toFlat = (p) => { if (!Z.flat) return p; if (p === '') return './'; if (/^assets\//.test(p)) return p.split('?')[0].split('/').pop();
    const m = p.match(/^([a-z0-9-]+)\/(\?.*)?$/); return m ? m[1] + '.html' + (m[2] || '') : p; };
  Z.img = (src) => !src ? Z.url('assets/img/placeholder.svg') : /^(https?:|data:|blob:)/.test(src) ? src : Z.url(src);
  Z.url = (path) => Z.base + toFlat(path);
  Z.productUrl = (p) => Z.url('product/?p=' + encodeURIComponent(p.slug));
  // full public address of a page (for WhatsApp messages, sitemap, structured data)
  Z.abs = (path) => ((window.ZHAM_CONFIG || {}).SITE_URL || location.origin).replace(/\/$/, '') + '/' + (path === '' ? '' : toFlat(path).replace(/^\.\//, ''));
  Z.qs = (k) => new URLSearchParams(location.search).get(k);
  Z.store = { get(k, d) { try { const v = localStorage.getItem('zham_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
              set(k, v) { try { localStorage.setItem('zham_' + k, JSON.stringify(v)); } catch (e) { } } };
  Z.icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  Z.toast = (msg, linkText, href) => {
    let t = Z.$('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = Z.esc(msg) + (linkText ? ` <a href="${href}">${Z.esc(linkText)}</a>` : '');
    t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200);
  };
  Z.errMsg = (e) => (e && (e.userMessage || e.message)) || 'Something went wrong. Please try again.';
  Z.busy = (btn, on, text) => { if (!btn) return; if (on) { btn._t = btn.textContent; btn.disabled = true; btn.textContent = text || 'Please wait…'; } else { btn.disabled = false; if (btn._t) btn.textContent = btn._t; } };

  /* ---------- cart ---------- */
  Z.cart = {
    items() { return Z.store.get('cart', []); },
    save(items) { Z.store.set('cart', items); Z.updateCounts(); },
    add(item) { const items = this.items(); const ex = items.find(i => i.variant_id === item.variant_id);
      if (ex) ex.qty = Math.min(ex.qty + item.qty, 10); else items.push(item); this.save(items); },
    setQty(vid, q) { const items = this.items(); const it = items.find(i => i.variant_id === vid); if (it) it.qty = Math.max(1, Math.min(10, q)); this.save(items); },
    remove(vid) { this.save(this.items().filter(i => i.variant_id !== vid)); },
    clear() { this.save([]); Z.store.set('coupon', ''); },
    count() { return this.items().reduce((s, i) => s + i.qty, 0); },
    // re-price against the live catalogue (prices + stock always come from the store, never from saved cart data)
    async resolve() {
      const products = await API.products(); const out = [];
      for (const i of this.items()) {
        const p = products.find(x => x.id === i.product_id); const v = p && p.variants.find(x => x.id === i.variant_id);
        out.push({ ...i, p, v, price: p ? API.effPrice(p) : 0, available: !!(p && v), stock: v ? v.stock : 0 });
      }
      return out;
    }
  };

  /* ---------- wishlist / recently viewed / compare ---------- */
  Z.wish = {
    ids() { return Z.store.get('wish', []); },
    has(id) { return this.ids().includes(id); },
    toggle(id) { let ids = this.ids(); const on = !ids.includes(id); ids = on ? [...ids, id] : ids.filter(x => x !== id); Z.store.set('wish', ids); API.wishlistSet(id, on).catch(() => {}); Z.updateCounts(); return on; }
  };
  Z.recent = { add(id) { Z.store.set('recent', [id, ...Z.store.get('recent', []).filter(x => x !== id)].slice(0, 12)); }, ids() { return Z.store.get('recent', []); } };
  Z.compare = { ids() { return Z.store.get('compare', []); }, toggle(id) { let ids = this.ids(); if (ids.includes(id)) ids = ids.filter(x => x !== id); else { if (ids.length >= 3) { Z.toast('You can compare up to 3 products'); return false; } ids.push(id); } Z.store.set('compare', ids); Z.renderCompareBar(); return ids.includes(id); } };

  Z.updateCounts = () => {
    Z.$$('[data-count="cart"]').forEach(e => { const n = Z.cart.count(); e.textContent = n || ''; e.dataset.n = n; });
    Z.$$('[data-count="wish"]').forEach(e => { const n = Z.wish.ids().length; e.textContent = n || ''; e.dataset.n = n; });
  };

  /* ---------- product card ---------- */
  const COLOR_HEX = { black: '#1C1C1C', white: '#FFFFFF', silver: '#C9CCD1', gold: '#C8A96A', 'rose gold': '#C99A86', brown: '#6B4A2E', navy: '#22304A', olive: '#4B5540', stone: '#CFC6B4', khaki: '#C8B48E', ivory: '#F4EFE3', sage: '#B7C2A8', champagne: '#D9C7A0', sand: '#DCCFB8', cream: '#EFE8DA', blush: '#E9CFC6', charcoal: '#3A3B3E', 'midnight navy': '#1C2536', 'sky blue': '#BFD3E6', tan: '#B89B62', pearl: '#F3EFE6', grey: '#9A9A9A', gray: '#9A9A9A', blue: '#2F4D7A', red: '#8E2F2F', green: '#2F5A3E', beige: '#E3D7C1', maroon: '#5E1F28' };
  Z.colorHex = (name) => { const n = String(name || '').toLowerCase(); if (COLOR_HEX[n]) return COLOR_HEX[n]; const first = n.split(/[\/,&]/)[0].trim(); return COLOR_HEX[first] || '#D6D3CC'; };
  Z.priceHtml = (p) => p.sale_price ? `<span class="now on-sale">${Z.money(p.sale_price)}</span><s>${Z.money(p.price)}</s><span class="small muted">−${Math.round((1 - p.sale_price / p.price) * 100)}%</span>` : `<span class="now">${Z.money(p.price)}</span>`;
  Z.stockOf = (p) => (p.variants || []).reduce((s, v) => s + Math.max(0, v.stock), 0);
  Z.card = (p) => {
    const colors = [...new Set((p.variants || []).map(v => v.color).filter(Boolean))];
    const out = Z.stockOf(p) === 0; const on = Z.wish.has(p.id);
    const tags = [out ? '<span class="tag out">Sold out</span>' : '', p.sale_price && !out ? '<span class="tag sale">Sale</span>' : '', p.is_new && !out ? '<span class="tag">New</span>' : '', p.is_demo ? '<span class="tag demo">Demo</span>' : ''].join('');
    return `<article class="pcard">
      <a class="img" href="${Z.productUrl(p)}"><img src="${Z.img(p.images[0])}" alt="${Z.esc(p.title)}" loading="lazy" width="600" height="750">${p.images[1] ? `<img class="alt" src="${Z.img(p.images[1])}" alt="" loading="lazy" width="600" height="750">` : ''}<span class="tags">${tags}</span></a>
      <button class="icon-btn wish" data-wish="${p.id}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} wishlist">${Z.icon('heart')}</button>
      <div class="meta"><a class="t" href="${Z.productUrl(p)}">${Z.esc(p.title)}</a>
        <span class="sub">${Z.esc(p.category_name || catName(p.category))}</span>
        <div class="price">${Z.priceHtml(p)}</div>
        ${colors.length > 1 ? `<div class="swatches" aria-label="${colors.length} colours">${colors.slice(0, 5).map(c => `<span class="sw" title="${Z.esc(c)}" style="background:${Z.colorHex(c)}"></span>`).join('')}</div>` : ''}
      </div></article>`;
  };
  const CAT_NAMES = { 'mens-watches': "Men's Watches", 'womens-watches': "Women's Watches", 'luxury-watches': 'Luxury Watches', 'classic-watches': 'Classic Watches', 'casual-watches': 'Casual Watches', 'formal-watches': 'Formal Watches', 't-shirts': 'T-Shirts', shirts: 'Shirts', trousers: 'Trousers', 'casual-wear': 'Casual Wear', 'formal-wear': 'Formal Wear' };
  const catName = (s) => CAT_NAMES[s] || '';
  document.addEventListener('click', (e) => {
    const w = e.target.closest('[data-wish]'); if (!w) return;
    e.preventDefault(); const on = Z.wish.toggle(w.dataset.wish);
    Z.$$(`[data-wish="${w.dataset.wish}"]`).forEach(b => { b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Remove from' : 'Add to') + ' wishlist'); });
    Z.toast(on ? 'Saved to your wishlist' : 'Removed from wishlist', on ? 'View wishlist' : '', Z.url('wishlist/'));
  });

  Z.renderCompareBar = () => {
    let bar = Z.$('.compare-bar'); const ids = Z.compare.ids();
    if (!bar) { bar = document.createElement('div'); bar.className = 'compare-bar'; document.body.appendChild(bar); }
    bar.classList.toggle('open', ids.length > 0 && Z.page !== 'compare');
    bar.innerHTML = `<div class="wrap"><span>${ids.length} of 3 selected to compare</span><span><button class="btn ghost sm" data-clear-compare>Clear</button> <a class="btn sm" href="${Z.url('compare/')}">Compare now</a></span></div>`;
    bar.querySelector('[data-clear-compare]').onclick = () => { Z.store.set('compare', []); Z.renderCompareBar(); Z.$$('[data-compare]').forEach(c => c.checked = false); };
  };

  /* ---------- WhatsApp ---------- */
  Z.waLink = (number, text) => `https://wa.me/${String(number || '').replace(/\D/g, '')}?text=${encodeURIComponent(text || '')}`;
  Z.orderMessage = (o, s, extra = {}) => {
    const pm = (s.payment_methods || {})[o.payment_method] || {};
    const lines = [
      `*New ZHAM order — ${o.order_no}*`,
      `Date: ${Z.date(o.created_at)}`, '',
      `*Customer*`, `Name: ${o.customer_name}`, `Phone: ${o.phone}`, o.email ? `Email: ${o.email}` : null,
      `City: ${o.city}`, `Address: ${o.address}`, o.notes ? `Notes: ${o.notes}` : null, '',
      `*Items*`,
      ...(o.items || o.order_items || []).map((i, n) => `${n + 1}. ${i.title}${[i.color, i.size].filter(Boolean).length ? ' (' + [i.color, i.size].filter(Boolean).join(', ') + ')' : ''} × ${i.qty} — ${Z.money(i.unit_price * i.qty)}\n   SKU ${i.sku}${i.slug ? ' · ' + Z.abs('product/?p=' + i.slug) : ''}`), '',
      `Subtotal: ${Z.money(o.subtotal)}`, `Delivery: ${o.delivery_fee ? Z.money(o.delivery_fee) : 'Free'}`, o.discount ? `Discount${o.coupon_code ? ' (' + o.coupon_code + ')' : ''}: −${Z.money(o.discount)}` : null,
      `*Total payable: ${Z.money(o.total)}*`, '',
      `*Payment*`, `Method: ${pm.label || o.payment_method} (100% advance)`, `Paid to: ${pm.number || ''}`,
      extra.txn ? `Transaction ID: ${extra.txn}` : `Transaction ID: not submitted yet`,
      `Status: ${extra.txn ? 'Payment Verification Pending — please verify in Admin → Payment Verification' : 'Awaiting payment'}`
    ];
    return lines.filter(l => l !== null).join('\n');
  };

  /* ---------- shared header/footer behaviour ---------- */
  async function initShell() {
    Z.updateCounts();
    const menuBtn = Z.$('[data-menu]'), nav = Z.$('.nav');
    if (menuBtn) menuBtn.onclick = () => { const o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); };
    const sBtn = Z.$('[data-search]'), sBar = Z.$('.searchbar');
    if (sBtn) sBtn.onclick = () => { const o = sBar.classList.toggle('open'); sBtn.setAttribute('aria-expanded', o); if (o) sBar.querySelector('input').focus(); };
    if (API.mode === 'demo') {
      const bar = document.createElement('div'); bar.className = 'demo-bar';
      bar.innerHTML = 'Preview mode: products are demos and orders are saved only in this browser. Connect Supabase (see setup guide) before taking real orders.';
      document.body.prepend(bar);
      Promise.resolve(API.ready).then(() => {
        const c = API.catalog || {}; const notes = (c.notes || []).slice(0, 4);
        if (c.active) bar.textContent = `Preview mode: showing the ${c.count} product${c.count === 1 ? '' : 's'} from your products.txt. Orders are saved only in this browser — connect Supabase before taking real orders.`;
        if (notes.length) { const n = document.createElement('div'); n.style.cssText = 'color:#8A2E2E;margin-top:4px'; n.textContent = 'products.txt: ' + notes.join(' · '); bar.appendChild(n); }
      });
    }
    // newsletter
    Z.$$('form[data-newsletter]').forEach(f => f.onsubmit = async (e) => {
      e.preventDefault(); const msg = f.querySelector('.form-msg'); const email = f.email.value;
      if (!f.consent.checked) { msg.className = 'form-msg err'; msg.textContent = 'Please tick the box to agree to receive emails.'; return; }
      try { await API.subscribe(email); f.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Subscribed. You can unsubscribe any time.'; }
      catch (err) { msg.className = 'form-msg err'; msg.textContent = Z.errMsg(err); }
    });
    // account link reflects login
    try { const u = await API.user(); Z.$$('[data-account-link]').forEach(a => a.href = Z.url(u ? 'account/' : 'login/')); Z.user = u; } catch (e) { }
    try {
      const s = Z.settings = await API.settings();
      const ann = Z.$('.announce'); if (ann && s.store.announcement) ann.textContent = s.store.announcement;
      const wa = Z.$('.wa-float'); if (wa && s.store.whatsapp) wa.href = Z.waLink(s.store.whatsapp, 'Hello ZHAM, I have a question.');
      Z.$$('[data-wa-number]').forEach(e => e.textContent = '+' + s.store.whatsapp);
      Z.$$('[data-store-email]').forEach(e => { if (s.store.email) { e.textContent = s.store.email; e.href = 'mailto:' + s.store.email; } else e.closest('li') && e.closest('li').remove(); });
      Z.$$('[data-instagram]').forEach(e => { if (s.store.instagram) e.href = 'https://instagram.com/' + s.store.instagram.replace(/^@/, ''); else e.closest('li') && e.closest('li').remove(); });
      // admin-editable page text (policies, about)
      const key = document.body.dataset.content;
      if (key && s.pages && s.pages[key] && s.pages[key].trim()) Z.$('[data-content-body]').innerHTML = Z.mdLite(s.pages[key]);
    } catch (e) { console.warn(e); }
    Z.renderCompareBar();
    // Google Analytics (only when an ID is configured)
    const ga = window.ZHAM_CONFIG.GA_MEASUREMENT_ID;
    if (ga) { const sc = document.createElement('script'); sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga; document.head.appendChild(sc); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', ga); }
  }
  // very small, safe markdown: headings, bullet lists, paragraphs, bold
  Z.mdLite = (txt) => Z.esc(txt).split(/\n{2,}/).map(b => {
    if (/^## /.test(b)) return '<h2>' + b.slice(3) + '</h2>';
    if (/^- /m.test(b)) return '<ul>' + b.split('\n').filter(l => l.startsWith('- ')).map(l => '<li>' + l.slice(2) + '</li>').join('') + '</ul>';
    return '<p>' + b.replace(/\n/g, '<br>') + '</p>';
  }).join('').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

  Z.ready = initShell().catch(console.error);
  document.addEventListener('DOMContentLoaded', async () => { await Z.ready; const fn = (window.ZPAGES || {})[Z.page]; if (fn) fn().catch(e => { console.error(e); const m = Z.$('[data-page-error]'); if (m) m.textContent = Z.errMsg(e); }); });
})();
