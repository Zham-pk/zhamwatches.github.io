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

  /* ---------- smart search, finder and related pieces ----------
     Rules and ranking, not generative AI. It understands English, Roman Urdu, Hindi and Urdu words, fixes small spelling
     mistakes, reads budgets such as "under 5000" or "5000 se kam", and puts what is in stock first. */
  (Z.ver = Z.ver || {}).app = '20261219a';
  Z.smart = (function () {
    const DIG = { '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9', '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
    // one spelling for everything: lower case, no accents, Urdu/Arabic letter variants joined, "t-shirt" = "tshirt"
    const fold = (s) => String(s == null ? '' : s).toLowerCase()
      .replace(/[۰-۹٠-٩०-९]/g, (c) => DIG[c])
      .normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u093c]/g, '')
      .replace(/\u064a/g, '\u06cc').replace(/\u0643/g, '\u06a9')
      .replace(/['\u2019`]/g, '')
      .replace(/\bt[\s-]+shirts?\b/g, 'tshirt');
    const words = (s) => fold(s).split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    const stem = (w) => { if (!/^[a-z]{4,}$/.test(w)) return w;
      if (/(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
      if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
      return /s$/.test(w) && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w; };
    const toks = (s) => words(s).map(stem).filter((w) => w.length > 1 || /\d/.test(w));
    const pairs = (s) => words(s).map((raw) => [stem(raw), raw]).filter(([w]) => w.length > 1 || /\d/.test(w));   // [word used, word typed]

    // words people type -> what they mean (English / Roman Urdu / Hindi / Urdu)
    const GROUPS = [
      ['type', 'watches', 'watch watches wristwatch wristwatches timepiece ghari ghadi gari ghariyan ghadiyan ghadian घड़ी घड़ियां घड़ियाँ घडी گھڑی گھڑیاں گھڑیا'],
      ['type', 'clothing', 'cloth clothes clothing garment garments apparel outfit outfits kapra kapre kapray kapda kapde libas لباس کپڑا کپڑے कपड़ा कपड़े कपडे लिबास'],
      ['gender', 'men', 'men mens man male gent gents gentleman guys boy boys mard mardana mardon larka ladka larke ladke aadmi admi jents مرد مردانہ مردوں جینٹس آدمی لڑکا لڑکے لڑکوں पुरुष पुरुषों मर्द मर्दों मर्दाना जेंट्स आदमी लड़का लड़के लड़कों'],
      ['gender', 'women', 'women womens woman female lady ladies girl girls aurat auratein aurten zanana zanani khawateen khatoon aurton larki ladki larkiyan ladkiyan لیڈیز عورت عورتیں عورتوں زنانہ زنانی خواتین خاتون لڑکی لڑکیاں لڑکیوں महिला महिलाओं औरत औरतें औरतों जनाना लेडीज़ लेडीज लड़की लड़कियां लड़कियों'],
      ['color', 'black', 'black kala kaala kali kaali siyah काला काली کالا کالی سیاہ'],
      ['color', 'white', 'white safaid safed sufaid सफेद सफ़ेद سفید'],
      ['color', 'gold', 'gold golden sunehri sunehra sona सुनहरा सुनहरी सोना سنہری سونا'],
      ['color', 'silver', 'silver chandi chaandi चांदी चाँदी چاندی'],
      ['color', 'blue', 'blue neela nila नीला نیلا'],
      ['color', 'red', 'red laal lal surkh लाल لال سرخ'],
      ['color', 'green', 'green hara sabz हरा ہرا سبز'],
      ['color', 'brown', 'brown bhura bura भूरा بھورا'],
      ['color', 'grey', 'grey gray slate sleti स्लेटी سرمئی'],
      ['flag', 'sale', 'sale offer offers discount discounted chhoot chhot rebate ऑफर आफर छूट سیل آفر آفرز چھوٹ'],
      ['flag', 'new', 'new newest latest naya naye nayi nai arrival arrivals नया नए नई نیا نئے نئی'],
      ['flag', 'best', 'bestseller bestsellers popular trending mashhoor مقبول'],
      ['flag', 'cheap', 'cheap cheapest affordable sasta sasti saste sastay सस्ता सस्ती سستا سستی'],
      ['term', 'shirt', 'shirt shirts qameez kameez qamees kamiz قمیض कमीज शर्ट'],
      ['term', 'tshirt', 'tshirt tee tees ٹی‌شرٹ टीशर्ट'],
      ['term', 'trouser', 'trouser trousers pant pants pent patloon patlun pantalon پتلون पतलून पैंट'],
      ['term', 'jacket', 'jacket jackets coat coats blazer blazers'],
      ['term', 'dress', 'dress dresses frock frocks gown gowns'],
      ['term', 'kurta', 'kurta kurtas kurti kurtis کرتا کرتی कुर्ता कुर्ती'],
      ['term', 'shalwar', 'shalwar salwar shalwaar شلوار सलवार'],
      ['term', 'leather', 'leather chamra chamda چمڑا चमड़ा'],
    ];
    const LEX = new Map();
    GROUPS.forEach(([kind, value, ws]) => toks(ws + ' ' + value).forEach((w) => { if (!LEX.has(w)) LEX.set(w, { kind, value }); }));
    const STOP = new Set(toks('for the a an in of and with to under below above over less more than upto up max min rs pkr price budget ka ki ke ko se sey say tak wala wali wale chahiye chahye dikhao show me my mujhe hai kam zyada ziada andar ander main mein aur or please meri mera mere apni apna apne liye liay lye hain hy dikha dena dein kia kya kahan'));

    // spelling help: distance counts one slip (a missing, extra, wrong or swapped letter) as 1
    const dist = (a, b, max) => {
      if (a === b) return 0; const la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
      let p2 = null, p1 = []; for (let j = 0; j <= lb; j++) p1.push(j);
      for (let i = 1; i <= la; i++) {
        const cur = [i]; let low = i;
        for (let j = 1; j <= lb; j++) {
          let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
          cur.push(v); if (v < low) low = v;
        }
        if (low > max) return max + 1; p2 = p1; p1 = cur;
      }
      return p1[lb];
    };
    const allow = (w) => (w.length < 4 ? 0 : w.length < 7 ? 1 : 2);
    const nearest = (w, vocab) => {
      const a = allow(w); if (!a || !/^[a-z]+$/.test(w)) return '';
      let best = '', bd = 9, bw = -1;
      vocab.forEach((wt, v) => {
        if (v.length < 4 || !/^[a-z]+$/.test(v) || Math.abs(v.length - w.length) > a) return;
        const d = dist(w, v, a); if (d > a) return;
        if (v[0] !== w[0] && (d > 1 || w.length < 5)) return;           // a wrong first letter is only forgiven in longer words
        if (d < bd || (d === bd && wt > bw)) { best = v; bd = d; bw = wt; }
      });
      return best;
    };
    const prefixHit = (w) => { let found = null;                          // "wat" -> watches, "blac" -> black (only when it can mean one thing)
      for (const [k, h] of LEX) if (k.length > w.length && k.startsWith(w)) { if (found && (found.kind !== h.kind || found.value !== h.value)) return null; found = h; }
      return found; };

    // what the shop knows about each product, worked out once
    const docs = new WeakMap();
    const docOf = (p) => {
      let d = docs.get(p); if (d) return d;
      const vs = p.variants || [], ct = toks(vs.map((v) => v.color).join(' '));
      d = { title: new Set(toks(p.title)), cat: new Set(toks((p.category_name || '') + ' ' + String(p.category || '').replace(/-/g, ' '))), color: new Set(ct),
        colorCanon: new Set(ct.map((t) => { const h = LEX.get(t); return h && h.kind === 'color' ? h.value : t; })),
        sku: new Set(toks([p.sku].concat(vs.map((v) => v.sku)).join(' '))), desc: new Set(toks(p.description)) };
      docs.set(p, d); return d;
    };
    let ctxSig = '', ctx = null;
    const context = (all) => {
      const sig = all.length + ':' + all.map((p) => p.id).join(',');
      if (ctx && ctxSig === sig) return ctx; ctxSig = sig;
      const vocab = new Map(), add = (t, w) => { if (t && (vocab.get(t) || 0) < w) vocab.set(t, w); };
      all.forEach((p) => { const d = docOf(p); d.title.forEach((t) => add(t, 3)); d.cat.forEach((t) => add(t, 3)); d.color.forEach((t) => add(t, 3)); d.desc.forEach((t) => add(t, 1)); d.sku.forEach((t) => add(t, 1)); });
      LEX.forEach((_, k) => add(k, 3));
      return (ctx = { vocab });
    };

    // budgets: "under 5000", "below 5k", "5000 se kam", "5000 tak", "above 10000", "3000-6000", "rs 4500"
    const parsePrice = (t) => {
      let min = null, max = null;
      let s = ' ' + t.replace(/(\d+(?:\.\d+)?)\s*(?:k|hazar|hazaar|thousand|هزار|हजार)(?![\p{L}\p{M}])/gu, (m, n) => String(Math.round(parseFloat(n) * 1000))).replace(/(\d),(?=\d)/g, '$1') + ' ';
      const N = '(\\d+(?:\\.\\d+)?)', R = '(?:(?:rs\\.?|pkr|\u20a8)\\s*)?';
      const take = (re, fn) => { s = s.replace(re, (m, a, b) => (fn(+a, +b) === false ? m : ' ')); };
      take(new RegExp('(?:\\bbetween\\s+)?' + R + N + '\\s*(?:-|to|and|aur|se)\\s*' + R + N + '(?!\\d)', 'g'), (a, b) => { if (a < 100 || b < 100) return false; min = Math.min(a, b); max = Math.max(a, b); });
      take(new RegExp('\\b(?:under|below|less than|upto|up to|within|max|maximum|budget|not more than|at most)\\s*' + R + N, 'g'), (a) => { if (a < 100) return false; max = a; });
      take(new RegExp(N + '\\s*(?:rs\\.?|pkr)?\\s*(?:se kam|sey kam|say kam|se kum|tak|ke andar|k andar|ke ander|se neeche|se niche|تک|سے کم|तक|से कम)', 'g'), (a) => { if (a < 100) return false; max = a; });
      take(new RegExp('\\b(?:above|over|more than|min|minimum|from|starting at|starting from|at least)\\s*' + R + N, 'g'), (a) => { if (a < 100) return false; min = a; });
      take(new RegExp(N + '\\s*(?:rs\\.?|pkr)?\\s*(?:se zyada|se ziada|sey zyada|sey ziada|se upar|se ooper|plus|\\+|سے زیادہ|से ज्यादा)', 'g'), (a) => { if (a < 100) return false; min = a; });
      take(new RegExp('(?:\\b(?:rs\\.?|pkr)\\s*|\u20a8\\s*)' + N, 'g'), (a) => { if (a < 100 || max != null) return false; max = a; });
      take(new RegExp(N + '\\s*(?:rs\\b|pkr\\b|rupees?\\b|rupay\\b|rupaye\\b|روپے|रुपये|रुपए)', 'g'), (a) => { if (a < 100 || max != null) return false; max = a; });
      return { text: s, min, max };
    };

    // read what was typed
    const parse = (q, vocab) => {
      const pr = parsePrice(fold(q));
      const I = { type: '', gender: '', colors: [], flags: [], terms: [], fixes: [], min: pr.min, max: pr.max };
      const types = new Set(), genders = new Set();
      pairs(pr.text).forEach(([w0, raw]) => {
        if (STOP.has(w0)) return;
        let w = w0, hit = LEX.get(w);
        if (!hit && /^\d+$/.test(w)) { if (+w >= 500 && !vocab.has(w) && I.max == null && I.min == null) I.max = +w; else if (!I.terms.includes(w)) I.terms.push(w); return; }
        if (!hit && !vocab.has(w) && /^[a-z]+$/.test(w)) {
          hit = w.length >= 3 ? prefixHit(w) : null;
          if (!hit) { const fix = nearest(w, vocab); if (fix) { I.fixes.push([raw, fix]); w = fix; hit = LEX.get(w); } }
        }
        if (!hit) { if (!I.terms.includes(w)) I.terms.push(w); return; }
        if (hit.kind === 'type') types.add(hit.value); else if (hit.kind === 'gender') genders.add(hit.value);
        else if (hit.kind === 'color') { if (!I.colors.includes(hit.value)) I.colors.push(hit.value); }
        else if (hit.kind === 'flag') { if (!I.flags.includes(hit.value)) I.flags.push(hit.value); }
        else if (!I.terms.includes(hit.value)) I.terms.push(hit.value);
      });
      if (types.size === 1) I.type = [...types][0]; if (genders.size === 1) I.gender = [...genders][0];
      return I;
    };

    const stockPts = (p) => (Z.stockOf(p) > 0 ? 4 : -5);
    const pop = (p) => stockPts(p) + (p.is_featured ? 2 : 0) + (p.is_bestseller ? 1.5 : 0) + (p.is_new ? 1 : 0) + (p.sale_price ? .5 : 0) + (p.images && p.images.length > 1 ? .3 : 0);
    const termScore = (t, d) => {
      if (d.title.has(t)) return 12; if (d.sku.has(t)) return 11; if (d.cat.has(t)) return 9; if (d.color.has(t)) return 8;
      if (t.length >= 3) { for (const w of d.title) if (w.startsWith(t)) return 7; for (const w of d.cat) if (w.startsWith(t)) return 6; }
      if (t.length >= 4) { for (const w of d.title) if (w.includes(t)) return 5; for (const w of d.cat) if (w.includes(t)) return 4; }
      return d.desc.has(t) ? 3 : 0;
    };
    const rate = (p, I, strict) => {
      if (I.type && p.type !== I.type) return null;
      if (I.gender && p.gender !== I.gender && p.gender !== 'unisex') return null;
      const d = docOf(p);
      if (I.colors.length && !I.colors.every((c) => d.colorCanon.has(c))) return null;
      const eff = API.effPrice(p);
      if ((I.max != null && eff > I.max) || (I.min != null && eff < I.min)) return null;
      let s = 1, hits = 0, miss = 0;
      I.flags.forEach((f) => { if (f === 'cheap') return; const on = f === 'sale' ? !!p.sale_price : f === 'new' ? !!p.is_new : !!p.is_bestseller; if (on) { s += 6; hits++; } else miss++; });
      I.terms.forEach((t) => { const m = termScore(t, d); if (m) { s += m; hits++; } else miss++; });
      if (strict && miss) return null;
      return [s - miss * 5 + pop(p), hits];
    };
    const chipsOf = (I) => {
      const c = [], cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
      if (I.type) c.push(I.type === 'watches' ? 'Watches' : 'Clothing');
      if (I.gender) c.push(I.gender === 'men' ? 'Men' : 'Women');
      I.colors.forEach((x) => c.push(cap(x)));
      I.flags.forEach((f) => c.push({ sale: 'On sale', new: 'New arrivals', best: 'Best sellers', cheap: 'Lowest price first' }[f]));
      if (I.min != null && I.max != null) c.push(Z.money(I.min) + ' to ' + Z.money(I.max)); else if (I.max != null) c.push('Up to ' + Z.money(I.max)); else if (I.min != null) c.push('From ' + Z.money(I.min));
      return c;
    };
    // search a list of products; returns them best match first plus a note on what was understood
    const search = (all, q, universe) => {                                // universe: every product, so spelling help works even inside one category
      const I = parse(q, context(universe || all).vocab), rows = (strict) => { const r = []; all.forEach((p) => { const x = rate(p, I, strict); if (x) r.push([x[0], x[1], p]); }); return r; };
      let r = rows(true), relaxed = false;
      if (!r.length && (I.terms.length || I.flags.some((f) => f !== 'cheap'))) { r = rows(false).filter((x) => x[1] > 0); relaxed = r.length > 0; }
      let priceRelaxed = false;
      if (!r.length && (I.min != null || I.max != null)) {                                   // nothing at that price: show the nearest prices instead
        const J = { ...I, min: null, max: null }, bound = I.max != null ? I.max : I.min;
        const q2 = []; all.forEach((p) => { const x = rate(p, J, false); if (x && (x[1] > 0 || !(I.terms.length || I.flags.some((f) => f !== 'cheap')))) q2.push([-Math.abs(API.effPrice(p) - bound), x[1], p]); });
        r = q2; priceRelaxed = r.length > 0;
      }
      r.sort((a, b) => b[0] - a[0]);
      let list = r.map((x) => x[2]);
      if (I.flags.includes('cheap')) list = list.slice().sort((a, b) => API.effPrice(a) - API.effPrice(b));
      return { list, fixes: I.fixes, chips: chipsOf(I), relaxed, priceRelaxed, q, intent: I };
    };
    const noteHtml = (r) => {
      const o = [];
      if (r.fixes.length) o.push(`<span>Showing results for <b>${Z.esc(r.fixes.map((f) => f[1]).join(', '))}</b> instead of “${Z.esc(r.fixes.map((f) => f[0]).join(', '))}”.</span>`);
      if (r.priceRelaxed) o.push('<span>Nothing at that price. These are the closest prices.</span>');
      else if (r.relaxed) o.push(`<span>No exact match for “${Z.esc(r.q)}”, so these are the closest.</span>`);
      if (r.chips.length) o.push(`<span class="sn-chips" aria-label="What the search understood">${r.chips.map((c) => `<span class="sn-chip">${Z.esc(c)}</span>`).join('')}</span>`);
      return o.join(' ');
    };

    // "You may also like": same kind of piece, same person, similar price, in stock first
    const related = (p, all, n) => {
      n = n || 4; const d = docOf(p), pe = API.effPrice(p) || 1;
      const rows = all.filter((x) => x.id !== p.id && x.images && x.images.length).map((x) => {
        const dx = docOf(x); let s = 0;
        if (x.category && x.category === p.category) s += 5;
        s += x.type === p.type ? 3 : -2;
        s += x.gender === p.gender ? 3 : (x.gender === 'unisex' || p.gender === 'unisex') ? 1 : -4;
        const ratio = API.effPrice(x) / pe; s += ratio >= .75 && ratio <= 1.34 ? 2 : ratio >= .5 && ratio <= 2 ? 1 : 0;
        for (const c of dx.colorCanon) if (d.colorCanon.has(c)) { s += 1; break; }
        s += stockPts(x) / 2 + (x.is_bestseller ? .8 : 0) + (x.is_featured ? .4 : 0);
        return [s, x];
      }).sort((a, b) => b[0] - a[0]);
      const good = rows.filter((r) => r[0] > 3).slice(0, n);
      return (good.length >= n ? good : rows.slice(0, n)).map((r) => r[1]);
    };
    // finder: three taps -> pieces that fit (in stock first, featured and best sellers ahead)
    const pick = (all, f) => all.filter((p) => (!f.type || p.type === f.type) && (!f.gender || p.gender === f.gender || p.gender === 'unisex')
      && (f.min == null || API.effPrice(p) >= f.min) && (f.max == null || API.effPrice(p) <= f.max)).sort((a, b) => pop(b) - pop(a));
    const nice = (n) => { const u = n < 2000 ? 100 : n < 10000 ? 500 : n < 50000 ? 1000 : 5000; return Math.max(u, Math.round(n / u) * u); };
    const bands = (all) => {                                              // three budget bands taken from the real prices in the shop
      const pr = all.filter((p) => Z.stockOf(p) > 0).map((p) => API.effPrice(p)).sort((a, b) => a - b);
      if (pr.length < 6) return [];
      const a = nice(pr[Math.floor(pr.length / 3)]), b = nice(pr[Math.floor(pr.length * 2 / 3)]);
      if (!(a < b)) return [];
      return [{ label: 'Under ' + Z.money(a), min: null, max: a }, { label: Z.money(a) + ' to ' + Z.money(b), min: a, max: b }, { label: 'Above ' + Z.money(b), min: b, max: null }];
    };

    // catalogue shared by every search box on the page
    let cat = null;
    const catalog = () => (cat = cat || Promise.resolve(API.products()).catch((e) => { cat = null; throw e; }));
    const prime = (list) => { cat = Promise.resolve(list); };

    // as-you-type suggestions under the header search
    const QUICK = [['Watches', 'watches/'], ['Clothing', 'clothing/'], ['New arrivals', 'shop/?filter=new'], ['Offers', 'shop/?filter=sale']];
    const attachSuggest = (input) => {
      const bar = input && input.closest('.searchbar'); if (!bar || input._sg) return; input._sg = 1;
      const box = document.createElement('div'); box.className = 'wrap sugg'; box.id = 'sugg'; box.hidden = true; box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Search suggestions'); bar.appendChild(box);
      input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', 'sugg'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('autocomplete', 'off');
      let items = [], cur = -1, tick = 0, timer = 0;
      const quick = () => `<div class="sg-quick"><span>Try</span>${QUICK.map(([l, p]) => `<a href="${Z.url(p)}">${l}</a>`).join('')}</div>`;
      const show = (html) => { box.innerHTML = html; items = Z.$$('[role="option"]', box); cur = -1; box.hidden = false; input.setAttribute('aria-expanded', 'true'); input.removeAttribute('aria-activedescendant'); };
      const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); cur = -1; input.removeAttribute('aria-activedescendant'); };
      const mark = (i) => { items.forEach((a, k) => { a.classList.toggle('on', k === i); a.setAttribute('aria-selected', k === i ? 'true' : 'false'); }); cur = i; if (i >= 0) { input.setAttribute('aria-activedescendant', items[i].id); items[i].scrollIntoView({ block: 'nearest' }); } else input.removeAttribute('aria-activedescendant'); };
      const draw = async () => {
        const q = input.value.trim(), me = ++tick; let all;
        try { all = await catalog(); } catch (e) { return; } if (me !== tick) return;
        if (!q) { show(quick()); return; }
        const r = search(all, q), top = r.list.slice(0, 5), n = r.list.length;
        if (!n) { show(`<p class="sg-none">Nothing matches “${Z.esc(q)}”. Try “watch”, “shirt” or “black”.</p>${quick()}`); return; }
        show((r.fixes.length ? `<p class="sg-note">Showing results for <b>${Z.esc(r.fixes.map((f) => f[1]).join(', '))}</b></p>` : '') + (r.priceRelaxed ? '<p class="sg-note">Nothing at that price. Closest options:</p>' : '')
          + top.map((p, i) => `<a role="option" aria-selected="false" id="sg-${i}" class="sg" href="${Z.productUrl(p)}"><img src="${Z.img(p.images[0])}" alt="" width="44" height="55" loading="lazy"><span><b>${Z.esc(p.title)}</b><small>${Z.esc(p.category_name || '')}${p.category_name ? ' · ' : ''}${Z.money(API.effPrice(p))}</small></span></a>`).join('')
          + `<a role="option" aria-selected="false" id="sg-all" class="sg-all" href="${Z.url('shop/?q=' + encodeURIComponent(q))}">See all ${n} result${n === 1 ? '' : 's'} for “${Z.esc(q)}”</a>`);
      };
      input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(draw, 90); });
      input.addEventListener('focus', draw);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { close(); return; }
        if (box.hidden || !items.length) return;
        if (e.key === 'ArrowDown') { e.preventDefault(); mark((cur + 1) % items.length); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); mark((cur - 1 + items.length) % items.length); }
        else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); location.href = items[cur].href; }
      });
      document.addEventListener('pointerdown', (e) => { if (!bar.contains(e.target) && !e.target.closest('[data-search]')) close(); });
    };

    return { fold, toks, parse, search, noteHtml, related, pick, bands, pop, catalog, prime, attachSuggest };
  })();

  /* ---------- shared header/footer behaviour ---------- */
  async function initShell() {
    Z.updateCounts();
    const menuBtn = Z.$('[data-menu]'), nav = Z.$('.nav');
    if (nav && !nav.querySelector('[data-navhome]')) {                    // pages saved before the Home link existed get it here
      const hm = document.createElement('a'); hm.href = Z.url(''); hm.textContent = 'Home'; hm.setAttribute('data-navhome', '');
      if (Z.page === 'home') hm.setAttribute('aria-current', 'page'); nav.prepend(hm);
    }
    if (menuBtn) menuBtn.onclick = () => { const o = nav.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', o); };
    const sBtn = Z.$('[data-search]'), sBar = Z.$('.searchbar');
    if (sBtn) sBtn.onclick = () => { const o = sBar.classList.toggle('open'); sBtn.setAttribute('aria-expanded', o); if (o) sBar.querySelector('input').focus(); };
    if (sBar && Z.smart) { try { Z.smart.attachSuggest(sBar.querySelector('input')); } catch (e) { console.warn('search suggestions', e); } }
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

  /* ---------- HAMA shopping assistant ----------
     hama.css + hama.js are separate files. They load AFTER the page is ready and idle, so the first view is never slowed down,
     and if either file is missing or fails to load the shop simply works as before. The owner can switch HAMA off in
     Admin -> Homepage & pages -> HAMA shopping assistant (settings.home.hama.enabled = false). It never loads on the admin page. */
  const BUILD = (/[?&]v=([0-9a-z]+)/.exec((document.currentScript || {}).src || '') || [])[1] || '';
  Z.loadHama = function () {
    if (Z.hamaLoading || Z.page === 'admin' || (Z.hama && Z.hama.el)) return;
    const cfg = ((Z.settings && Z.settings.home) || {}).hama || {};
    if (cfg.enabled === false) return;
    Z.hamaLoading = true;
    const q = BUILD ? '?v=' + BUILD : '';
    const fail = () => { Z.hamaLoading = false; };
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = Z.url('assets/css/hama.css') + q;
    css.onload = () => {
      const js = document.createElement('script');
      js.src = Z.url('assets/js/hama.js') + q;
      js.async = true; js.onerror = fail;
      document.body.appendChild(js);
    };
    css.onerror = fail;
    document.head.appendChild(css);
  };
  const hamaStart = () => { Z.ready.then(() => setTimeout(Z.loadHama, 900)).catch(() => {}); };
  if (document.readyState === 'complete') hamaStart(); else window.addEventListener('load', hamaStart, { once: true });
})();
