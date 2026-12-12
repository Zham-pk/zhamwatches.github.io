/* ZHAM data layer.
   - SupabaseAPI: the real store (database rules in supabase/schema.sql enforce prices, stock and permissions).
   - DemoAPI: runs entirely in this browser so the store can be previewed before Supabase is connected.
   Both expose exactly the same functions, so every page works the same in either mode. */
(function () {
  const CFG = window.ZHAM_CONFIG || {};
  const LIVE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);

  const STATUS = {
    received: 'Order Received', payment_pending: 'Payment Verification Pending', payment_confirmed: 'Payment Confirmed',
    processing: 'Order Processing', ready: 'Ready for Dispatch', dispatched: 'Dispatched', delivered: 'Delivered',
    cancelled: 'Cancelled', return_requested: 'Return Requested', refunded: 'Refunded'
  };
  const PAY_STATUS = { awaiting_payment: 'Awaiting payment', pending_verification: 'Verification pending', approved: 'Payment verified', rejected: 'Payment rejected', refunded: 'Refunded' };

  const DEFAULT_SETTINGS = {
    store: { name: 'ZHAM', tagline: 'Timeless Style. Everyday Luxury.', whatsapp: CFG.WHATSAPP_NUMBER || '', email: '', instagram: '', announcement: '100% advance payment via Easypaisa or JazzCash · Delivery across Pakistan' },
    payment_methods: {
      easypaisa: { enabled: true, label: 'Easypaisa', number: '03356861546', account_title: '' },
      jazzcash: { enabled: true, label: 'JazzCash', number: '03043444895', account_title: '' }
    },
    delivery: { flat_fee: 0, free_over: 0, couriers: ['TCS', 'Leopards Courier', 'M&P', 'Trax', 'PostEx'], note: 'Delivery time is confirmed on WhatsApp after payment verification.' },
    returns: { enabled: true, window_days: 7 },
    home: { hero_title: 'Timeless Style. Everyday Luxury.', hero_subtitle: 'Watches and clothing for men and women, made to be worn every day.', promo_video: '', promo_poster: '', instagram_handle: '' },
    pages: {}
  };

  const CATEGORIES = [
    ['mens-watches', "Men's Watches", 'watches'], ['womens-watches', "Women's Watches", 'watches'], ['luxury-watches', 'Luxury Watches', 'watches'],
    ['classic-watches', 'Classic Watches', 'watches'], ['casual-watches', 'Casual Watches', 'watches'], ['formal-watches', 'Formal Watches', 'watches'],
    ['t-shirts', 'T-Shirts', 'clothing'], ['shirts', 'Shirts', 'clothing'], ['trousers', 'Trousers', 'clothing'],
    ['casual-wear', 'Casual Wear', 'clothing'], ['formal-wear', 'Formal Wear', 'clothing']
  ].map((c, i) => ({ id: i + 1, slug: c[0], name: c[1], type: c[2], sort: i, active: true }));

  const err = (m) => { const e = new Error(m); e.userMessage = m; return e; };
  const normPhone = (p) => { const d = String(p || '').replace(/\D/g, ''); if (/^923\d{9}$/.test(d)) return '0' + d.slice(2); if (/^03\d{9}$/.test(d)) return d; return null; };
  const effPrice = (p) => p.sale_price || p.price;
  const deepMerge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) ? deepMerge(a[k] || {}, b[k]) : b[k]; return o; };

  /* ================================================================
     SUPABASE (LIVE)
     ================================================================ */
  function SupabaseAPI() {
    const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const ok = ({ data, error }) => { if (error) throw err(cleanErr(error.message)); return data; };
    const cleanErr = (m) => (m || 'Something went wrong').replace(/^.*?ERROR:\s*/, '');
    let catalogCache = null, settingsCache = null;
    // orders.access_token is not readable from the browser, so columns are always listed explicitly
    const OC = 'id,order_no,user_id,customer_name,phone,email,city,address,notes,subtotal,discount,delivery_fee,total,coupon_code,payment_method,status,payment_status,courier,tracking_no,dispatched_at,delivered_at,created_at';
    const normalize = (p) => ({ ...p, category: p.categories ? p.categories.slug : '', category_name: p.categories ? p.categories.name : '', variants: (p.variants || []).sort((a, b) => a.sku.localeCompare(b.sku)) });

    const api = {
      mode: 'live', sb,
      async settings() {
        if (settingsCache) return settingsCache;
        const rows = ok(await sb.from('settings').select('key,value'));
        const s = {}; rows.forEach(r => s[r.key] = r.value);
        return (settingsCache = deepMerge(DEFAULT_SETTINGS, s));
      },
      async categories() { return ok(await sb.from('categories').select('*').eq('active', true).order('sort')); },
      async products() {
        if (catalogCache) return catalogCache;
        const rows = ok(await sb.from('products').select('*, variants(*), categories(slug,name)').eq('active', true).order('created_at', { ascending: false }));
        return (catalogCache = rows.map(normalize));
      },
      async product(slug) { return (await api.products()).find(p => p.slug === slug) || null; },
      async reviews(pid) { return ok(await sb.from('reviews').select('name,rating,body,created_at').eq('product_id', pid).eq('approved', true).order('created_at', { ascending: false })); },
      async addReview(pid, r) { const u = await api.user(); if (!u) throw err('Please log in to write a review'); ok(await sb.from('reviews').insert({ product_id: pid, user_id: u.id, name: r.name, rating: r.rating, body: r.body })); },
      async bumpView(pid) { try { await sb.rpc('bump_view', { p_product: pid }); } catch (e) { } },
      async validateCoupon(code, items) { return ok(await sb.rpc('validate_coupon', { p_code: code, p_items: items })); },
      async placeOrder(payload) { const r = ok(await sb.rpc('place_order', { p: payload })); catalogCache = null; return r; },
      async orderForPayment(no, token) { return ok(await sb.rpc('get_order_for_payment', { p_order_no: no, p_token: token })); },
      async myOrderToken(no) { return ok(await sb.rpc('get_my_order_token', { p_order_no: no })); },
      async uploadProof(no, file) {
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
        const path = `${no}/proof-${Date.now()}.${ext}`;
        ok(await sb.storage.from('payment-proofs').upload(path, file, { upsert: false, contentType: file.type }));
        return path;
      },
      async submitPayment(no, token, txn, path) { return ok(await sb.rpc('submit_payment', { p_order_no: no, p_token: token, p_txn_id: txn, p_proof_path: path })); },
      async track(no, phone) { return ok(await sb.rpc('track_order', { p_order_no: no, p_phone: phone })); },
      async requestReturn(no, phone, kind, reason, details) { return ok(await sb.rpc('request_return', { p_order_no: no, p_phone: phone, p_kind: kind, p_reason: reason, p_details: details })); },
      async subscribe(email) {
        const { error } = await sb.from('newsletter').insert({ email: email.trim().toLowerCase(), consent: true });
        if (error && !/duplicate/i.test(error.message)) throw err(cleanErr(error.message));
      },
      // auth
      async user() { const { data } = await sb.auth.getSession(); return data.session ? data.session.user : null; },
      async signUp({ email, password, full_name, phone }) {
        const data = ok(await sb.auth.signUp({ email, password, options: { data: { full_name, phone }, emailRedirectTo: location.origin + location.pathname.replace(/register(\.html|\/)?.*$/, document.body.dataset.flat === '1' ? 'account.html' : 'account/') } }));
        return { needsConfirm: !data.session };
      },
      async signIn(email, password) { ok(await sb.auth.signInWithPassword({ email, password })); },
      async signOut() { await sb.auth.signOut(); },
      async resetPassword(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.replace(/login(\.html|\/)?.*$/, document.body.dataset.flat === '1' ? 'reset-password.html' : 'reset-password/') })); },
      async updatePassword(pw) { ok(await sb.auth.updateUser({ password: pw })); },
      onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => cb(ev, s)); },
      async profile() { const u = await api.user(); if (!u) return null; const p = ok(await sb.from('profiles').select('*').eq('id', u.id).maybeSingle()); return { ...(p || {}), email: u.email }; },
      async updateProfile(f) { const u = await api.user(); ok(await sb.from('profiles').update({ full_name: f.full_name, phone: f.phone }).eq('id', u.id)); },
      async myOrders() { return ok(await sb.from('orders').select(OC + ', order_items(*)').order('created_at', { ascending: false })); },
      async addresses() { return ok(await sb.from('addresses').select('*').order('label')); },
      async saveAddress(a) { const u = await api.user(); const row = { ...a, user_id: u.id }; if (a.id) ok(await sb.from('addresses').update(row).eq('id', a.id)); else { delete row.id; ok(await sb.from('addresses').insert(row)); } },
      async deleteAddress(id) { ok(await sb.from('addresses').delete().eq('id', id)); },
      async wishlistSync(localIds) {
        const u = await api.user(); if (!u) return localIds;
        const rows = ok(await sb.from('wishlist').select('product_id'));
        const server = rows.map(r => r.product_id); const missing = localIds.filter(id => !server.includes(id));
        if (missing.length) await sb.from('wishlist').insert(missing.map(product_id => ({ product_id, user_id: u.id })));
        return [...new Set([...server, ...localIds])];
      },
      async wishlistSet(pid, on) { const u = await api.user(); if (!u) return; if (on) await sb.from('wishlist').upsert({ product_id: pid, user_id: u.id }); else await sb.from('wishlist').delete().eq('product_id', pid); },

      /* ---------- ADMIN (every call is re-checked by database rules) ---------- */
      admin: {
        async isAdmin() { const u = await api.user(); if (!u) return false; return ok(await sb.rpc('is_admin')); },
        async stats(from, to) { return ok(await sb.rpc('admin_stats', { p_from: from.toISOString(), p_to: to.toISOString() })); },
        async orders(f = {}) {
          let q = sb.from('orders').select(OC + ', order_items(*), payments(*)').order('created_at', { ascending: false }).limit(500);
          if (f.status) q = q.eq('status', f.status);
          if (f.payment_status) q = q.eq('payment_status', f.payment_status);
          if (f.from) q = q.gte('created_at', f.from);
          if (f.to) q = q.lt('created_at', f.to);
          if (f.q) { const s = f.q.trim().replace(/[,()]/g, ''); const ph = normPhone(s); q = ph ? q.eq('phone', ph) : q.ilike('order_no', `%${s}%`); }
          return ok(await q);
        },
        async orderDetail(id) {
          const o = ok(await sb.from('orders').select(OC + ', order_items(*), payments(*), order_events(*), returns(*)').eq('id', id).single());
          o.notes_admin = ok(await sb.from('admin_notes').select('*').eq('order_id', id).order('created_at'));
          return o;
        },
        async updateOrder(id, status, note, courier, tracking) { return ok(await sb.rpc('admin_update_order', { p_order: id, p_status: status, p_note: note || null, p_courier: courier || null, p_tracking: tracking || null })); },
        async addNote(id, note) { ok(await sb.from('admin_notes').insert({ order_id: id, note })); },
        async payments(status) { let q = sb.from('payments').select('*, orders(order_no, customer_name, phone, total, payment_method)').order('created_at', { ascending: false }).limit(300); if (status) q = q.eq('status', status); return ok(await q); },
        async reviewPayment(id, approve, note) { return ok(await sb.rpc('admin_review_payment', { p_payment: id, p_approve: approve, p_note: note || null })); },
        async proofUrl(path) { if (!path) return ''; const d = ok(await sb.storage.from('payment-proofs').createSignedUrl(path, 3600)); return d.signedUrl; },
        async products() { return ok(await sb.from('products').select('*, variants(*), categories(slug,name)').order('created_at', { ascending: false })).map(normalize); },
        async saveProduct(p, variants) {
          const cats = await api.admin.categories(); const cat = cats.find(c => c.slug === p.category);
          const row = { sku: p.sku, slug: p.slug, title: p.title, description: p.description, type: p.type, category_id: cat ? cat.id : null, gender: p.gender,
            price: p.price, sale_price: p.sale_price || null, specs: p.specs || {}, size_chart: p.size_chart || null, images: p.images || [], videos: p.videos || [],
            is_featured: !!p.is_featured, is_new: !!p.is_new, is_bestseller: !!p.is_bestseller, is_demo: !!p.is_demo, active: p.active !== false };
          let id = p.id;
          if (id) ok(await sb.from('products').update(row).eq('id', id));
          else id = ok(await sb.from('products').insert(row).select('id').single()).id;
          const existing = ok(await sb.from('variants').select('id').eq('product_id', id)).map(v => v.id);
          const keep = [];
          for (const v of variants) {
            if (v.id && existing.includes(v.id)) { ok(await sb.from('variants').update({ sku: v.sku, color: v.color, size: v.size, low_stock_at: v.low_stock_at ?? 3 }).eq('id', v.id)); keep.push(v.id);
              if (v.stockDelta) await api.admin.adjustStock(v.id, v.stockDelta, 'Edited in product form'); }
            else { const nv = ok(await sb.from('variants').insert({ product_id: id, sku: v.sku, color: v.color, size: v.size, stock: 0, low_stock_at: v.low_stock_at ?? 3 }).select('id').single()); keep.push(nv.id);
              if (v.stock > 0) await api.admin.adjustStock(nv.id, v.stock, 'Opening stock'); }
          }
          for (const old of existing.filter(x => !keep.includes(x))) ok(await sb.from('variants').delete().eq('id', old));
          catalogCache = null; return id;
        },
        async deleteProduct(id) { ok(await sb.from('products').delete().eq('id', id)); catalogCache = null; },
        async uploadMedia(file) {
          const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
          const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          ok(await sb.storage.from('product-media').upload(path, file, { contentType: file.type }));
          return sb.storage.from('product-media').getPublicUrl(path).data.publicUrl;
        },
        async adjustStock(vid, change, reason) { return ok(await sb.rpc('admin_adjust_stock', { p_variant: vid, p_change: change, p_reason: reason })); },
        async inventoryLog() { return ok(await sb.from('inventory_log').select('*, variants(sku, color, size)').order('created_at', { ascending: false }).limit(200)); },
        async categories() { return ok(await sb.from('categories').select('*').order('sort')); },
        async saveCategory(c) { if (c.id) ok(await sb.from('categories').update({ name: c.name, slug: c.slug, type: c.type, sort: c.sort, active: c.active }).eq('id', c.id)); else ok(await sb.from('categories').insert({ name: c.name, slug: c.slug, type: c.type, sort: c.sort || 50 })); },
        async coupons() { return ok(await sb.from('coupons').select('*').order('code')); },
        async saveCoupon(c, isNew) { const row = { ...c }; if (isNew) ok(await sb.from('coupons').insert(row)); else ok(await sb.from('coupons').update(row).eq('code', c.code)); },
        async deleteCoupon(code) { ok(await sb.from('coupons').delete().eq('code', code)); },
        async reviews() { return ok(await sb.from('reviews').select('*, products(title)').order('created_at', { ascending: false })); },
        async setReview(id, approved) { ok(await sb.from('reviews').update({ approved }).eq('id', id)); },
        async deleteReview(id) { ok(await sb.from('reviews').delete().eq('id', id)); },
        async customers() { return ok(await sb.from('profiles').select('*').order('created_at', { ascending: false })); },
        async returns() { return ok(await sb.from('returns').select('*, orders(order_no, customer_name, phone, total)').order('created_at', { ascending: false })); },
        async updateReturn(id, status, note) { ok(await sb.from('returns').update({ status, admin_note: note }).eq('id', id)); },
        async newsletter() { return ok(await sb.from('newsletter').select('*').order('created_at', { ascending: false })); },
        async saveSetting(key, value) { ok(await sb.from('settings').upsert({ key, value, updated_at: new Date().toISOString() })); settingsCache = null; }
      }
    };
    return api;
  }

  /* ================================================================
     DEMO MODE (this browser only)
     ================================================================ */
  function DemoAPI() {
    const K = 'zham_demo_v1';
    const load = () => { try { return JSON.parse(localStorage.getItem(K)) || null; } catch (e) { return null; } };
    let db = load();
    if (!db) {
      db = { products: JSON.parse(JSON.stringify(window.ZHAM_DEMO_PRODUCTS || [])), categories: CATEGORIES, settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
        orders: [], payments: [], events: [], notes: [], inventory: [], returns: [], reviews: [], coupons: [{ code: 'WELCOME10', kind: 'percent', value: 10, min_order: 3000, first_order_only: true, category_id: null, starts_at: null, expires_at: null, usage_limit: 100, used_count: 0, active: true }],
        users: [], session: null, newsletter: [], addresses: [], wishlist: [], proofs: {} };
      db.products.forEach(p => { p.active = true; p.created_at = new Date().toISOString(); const c = CATEGORIES.find(x => x.slug === p.category) || {}; p.category_id = c.id; p.category_name = c.name || ''; });
    }
    const save = () => { try { localStorage.setItem(K, JSON.stringify(db)); } catch (e) { console.warn('Demo storage full', e); } };
    const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now());
    const hex = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map(b => b.toString(16).padStart(2, '0')).join('');
    const sha = async (s) => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('zham:' + s)); return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join(''); };
    const findVariant = (vid) => { for (const p of db.products) { const v = (p.variants || []).find(x => x.id === vid); if (v) return { p, v }; } return {}; };
    const me = () => db.session ? db.users.find(u => u.id === db.session) : null;
    const isAdmin = () => { const u = me(); return !!(u && u.role === 'admin'); };
    const needAdmin = () => { if (!isAdmin()) throw err('Admin access required'); };
    const event = (order, status, note) => db.events.push({ id: uid(), order_id: order.id, status, note: note || null, created_at: new Date().toISOString() });
    const catOf = (p) => (db.categories.find(c => c.slug === p.category) || {});

    /* ---- products.txt: the owner's own product list (preview mode only) ----------------
       One product per line, fields separated by |   (lines starting with # are notes)
       Name | watch or clothing | men / women / unisex | Price | Sale price | Pictures | Description | Colours | Sizes | Stock | Labels | Category | Details
       When Supabase is connected the Admin panel is used instead and this file is ignored. */
    const parseCatalog = (text) => {
      const products = [], notes = [], seen = {};
      const num = (v) => { const d = String(v == null ? '' : v).replace(/[^\d]/g, ''); return d ? parseInt(d, 10) : NaN; };
      const list = (v) => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
      const slugify = (t) => String(t).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
      String(text || '').split(/\r?\n/).forEach((raw, ix) => {
        const line = raw.trim(); if (!line || line[0] === '#') return;
        const f = line.split('|').map(x => x.trim()); const at = 'line ' + (ix + 1);
        const [name, typeRaw, forRaw, priceRaw, saleRaw, picsRaw, desc, colRaw, sizeRaw, stockRaw, labelRaw, catRaw, detailRaw] = f;
        if (!name) { notes.push(`${at}: the product name is empty — skipped`); return; }
        const type = /^watch/i.test(typeRaw || '') ? 'watches' : /^cloth/i.test(typeRaw || '') ? 'clothing' : null;
        if (!type) { notes.push(`${at} (${name}): second field must be "watch" or "clothing" — skipped`); return; }
        const g = String(forRaw || '').toLowerCase(); const gender = /^wom|^lad|^fem|^girl/.test(g) ? 'women' : /^men|^man|^mal|^boy/.test(g) ? 'men' : 'unisex';
        const price = num(priceRaw); if (!(price > 0)) { notes.push(`${at} (${name}): price must be a number like 12900 — skipped`); return; }
        let sale = saleRaw ? num(saleRaw) : null; if (saleRaw && !(sale > 0 && sale < price)) { notes.push(`${at} (${name}): sale price must be lower than the price — sale ignored`); sale = null; }
        const pics = list(picsRaw).map(x => /^(https?:)?\/\//.test(x) || x.startsWith('assets/') ? x : 'assets/img/shop/' + x);
        if (!pics.length) { notes.push(`${at} (${name}): add at least one picture file name — skipped`); return; }
        let slug = slugify(name) || 'product-' + (ix + 1); if (seen[slug]) slug += '-' + (++seen[slug]); else seen[slug] = 1;
        let stock = 5; if (stockRaw !== undefined && stockRaw !== '') { const n = num(stockRaw); if (isNaN(n)) notes.push(`${at} (${name}): stock must be a number — using 5`); else stock = n; }
        const labels = String(labelRaw || '').toLowerCase();
        const cat = (catRaw && CATEGORIES.find(c => c.slug === catRaw.toLowerCase() || c.name.toLowerCase() === catRaw.toLowerCase())) ||
          CATEGORIES.find(c => c.slug === (type === 'watches' ? (gender === 'women' ? 'womens-watches' : gender === 'men' ? 'mens-watches' : 'classic-watches') : 'casual-wear'));
        const colours = list(colRaw), sizes = list(sizeRaw), no = String(products.length + 1).padStart(3, '0');
        const variants = []; (colours.length ? colours : ['']).forEach((c, ci) => (sizes.length ? sizes : ['']).forEach((z, zi) => variants.push({ id: `cat-${slug}-${ci}-${zi}`, sku: `ZH-${no}-${variants.length + 1}`, color: c, size: z, stock })));
        const specs = {}; String(detailRaw || '').split(';').forEach(kv => { const i = kv.indexOf(':'); if (i > 0 && kv.slice(i + 1).trim()) specs[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); });
        products.push({ id: 'cat-' + slug, sku: `ZH-${no}`, slug, title: name, description: desc || '', type, category: cat.slug, category_id: cat.id, category_name: cat.name, gender, price, sale_price: sale, specs, size_chart: null,
          images: pics, videos: [], is_featured: /featured|feature/.test(labels), is_new: /\bnew\b/.test(labels), is_bestseller: /best/.test(labels), is_demo: false, variants, views: 0, active: true, created_at: new Date(Date.now() - products.length * 1000).toISOString() });
      });
      return { products, notes };
    };
    const catalogInfo = { count: 0, notes: [], active: false };
    const ready = (async () => {
      try {
        const r = await fetch((document.body.dataset.base || '') + 'products.txt', { cache: 'no-cache' });
        if (!r.ok) return; const res = parseCatalog(await r.text());
        catalogInfo.notes = res.notes; catalogInfo.count = res.products.length;
        if (res.products.length) { db.products = res.products; catalogInfo.active = true; }
      } catch (e) { /* no products.txt: the demo catalogue stays */ }
    })();

    function couponCalc(code, sub, phone, items) {
      const c = db.coupons.find(x => x.code === String(code || '').trim().toUpperCase());
      const no = (m) => ({ discount: 0, free_delivery: false, message: m, ok: false });
      if (!c || !c.active) return no('Invalid coupon code');
      const now = Date.now();
      if (c.starts_at && now < Date.parse(c.starts_at)) return no('This coupon is not active yet');
      if (c.expires_at && now > Date.parse(c.expires_at)) return no('This coupon has expired');
      if (c.usage_limit != null && c.used_count >= c.usage_limit) return no('This coupon has reached its usage limit');
      if (sub < (c.min_order || 0)) return no(`Minimum order for this coupon is Rs ${c.min_order}`);
      if (c.first_order_only && phone && db.orders.some(o => o.phone === phone && o.status !== 'cancelled')) return no('This coupon is for first orders only');
      let base = sub;
      if (c.category_id) { base = items.filter(i => i.category_id === c.category_id).reduce((s, i) => s + i.line_total, 0); if (!base) return no('Coupon does not apply to items in your cart'); }
      if (c.kind === 'percent') return { discount: Math.floor(base * c.value / 100), free_delivery: false, message: 'Coupon applied', ok: true };
      if (c.kind === 'fixed') return { discount: Math.min(c.value, base), free_delivery: false, message: 'Coupon applied', ok: true };
      return { discount: 0, free_delivery: true, message: 'Free delivery applied', ok: true };
    }
    function priceItems(items) {
      let sub = 0; const lines = [];
      const merged = {}; items.forEach(i => { merged[i.variant_id] = (merged[i.variant_id] || 0) + Math.min(Math.max(parseInt(i.qty) || 1, 1), 10); });
      for (const vid in merged) {
        const { p, v } = findVariant(vid); if (!p || p.active === false) throw err('A product in your cart is no longer available');
        const qty = merged[vid]; if (qty > 10) throw err('Maximum 10 pieces per item');
        if (v.stock < qty) throw err(`Only ${v.stock} left in stock for ${p.title} ${[v.color, v.size].filter(Boolean).join(' ')}`.trim());
        const price = effPrice(p); sub += price * qty;
        lines.push({ p, v, qty, price, line_total: price * qty, category_id: p.category_id });
      }
      return { sub, lines };
    }
    const orderPublic = (o) => { const x = { ...o }; delete x.access_token; delete x.user_id; return x; };

    const api = {
      mode: 'demo',
      async settings() { return deepMerge(DEFAULT_SETTINGS, db.settings); },
      async categories() { return db.categories.filter(c => c.active); },
      ready, catalog: catalogInfo,
      async products() { await ready; return db.products.filter(p => p.active !== false); },
      async product(slug) { await ready; return db.products.find(p => p.slug === slug && p.active !== false) || null; },
      async reviews(pid) { return db.reviews.filter(r => r.product_id === pid && r.approved); },
      async addReview(pid, r) { const u = me(); if (!u) throw err('Please log in to write a review'); db.reviews.push({ id: uid(), product_id: pid, user_id: u.id, name: r.name, rating: r.rating, body: r.body, approved: false, created_at: new Date().toISOString() }); save(); },
      async bumpView(pid) { await ready; const p = db.products.find(x => x.id === pid); if (p) { p.views = (p.views || 0) + 1; save(); } },
      async validateCoupon(code, items) { await ready;
        try { const { sub, lines } = priceItems(items); return couponCalc(code, sub, null, lines); } catch (e) { return { ok: false, discount: 0, message: e.message }; }
      },
      async placeOrder(p) { await ready;
        const name = String(p.customer_name || '').trim(), phone = normPhone(p.phone), city = String(p.city || '').trim(), address = String(p.address || '').trim();
        const email = String(p.email || '').trim() || null, method = String(p.payment_method || '').toLowerCase();
        if (name.length < 3) throw err('Please enter your full name');
        if (!phone) throw err('Please enter a valid Pakistani mobile number (03XXXXXXXXX)');
        if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('Please enter a valid email address');
        if (city.length < 2) throw err('Please enter your city');
        if (address.length < 10) throw err('Please enter your complete delivery address');
        const s = await api.settings(); if (!(s.payment_methods[method] || {}).enabled) throw err('Selected payment method is not available');
        if (db.orders.filter(o => o.phone === phone && o.payment_status === 'awaiting_payment' && Date.now() - Date.parse(o.created_at) < 3600e3).length >= 5) throw err('Too many pending orders for this number. Please complete payment or contact us on WhatsApp.');
        if (!Array.isArray(p.items) || !p.items.length) throw err('Your cart is empty');
        const { sub, lines } = priceItems(p.items);
        let fee = Number(s.delivery.flat_fee) || 0; if (s.delivery.free_over > 0 && sub >= s.delivery.free_over) fee = 0;
        let disc = 0, code = null;
        if (p.coupon) { const c = couponCalc(p.coupon, sub, phone, lines); if (!c.ok) throw err(c.message); disc = c.discount; if (c.free_delivery) fee = 0; code = p.coupon.toUpperCase(); db.coupons.find(x => x.code === code).used_count++; }
        const d = new Date(Date.now() + 5 * 3600e3); const ymd = d.toISOString().slice(2, 10).replace(/-/g, '');
        const o = { id: uid(), order_no: `ZH-${ymd}-${hex(3).toUpperCase()}`, access_token: hex(18), user_id: db.session, customer_name: name, phone, email, city, address,
          notes: String(p.notes || '').trim() || null, subtotal: sub, discount: disc, delivery_fee: fee, total: Math.max(sub - disc + fee, 0), coupon_code: code,
          payment_method: method, status: 'received', payment_status: 'awaiting_payment', courier: null, tracking_no: null, dispatched_at: null, delivered_at: null, created_at: new Date().toISOString(),
          order_items: lines.map(l => ({ product_id: l.p.id, variant_id: l.v.id, title: l.p.title, sku: l.v.sku, color: l.v.color, size: l.v.size, image: l.p.images[0] || '', slug: l.p.slug, unit_price: l.price, qty: l.qty })) };
        lines.forEach(l => { l.v.stock -= l.qty; db.inventory.push({ id: uid(), variant_id: l.v.id, change: -l.qty, stock_after: l.v.stock, reason: 'Order ' + o.order_no, created_at: o.created_at }); });
        db.orders.unshift(o); event(o, 'received', 'Order placed on website'); save();
        return { order_no: o.order_no, access_token: o.access_token, subtotal: sub, discount: disc, delivery_fee: fee, total: o.total, payment_method: method, created_at: o.created_at };
      },
      async orderForPayment(no, token) {
        const o = db.orders.find(x => x.order_no === String(no).toUpperCase() && x.access_token === token); if (!o) throw err('Order not found');
        return { ...orderPublic(o), items: o.order_items, payments: db.payments.filter(p => p.order_id === o.id).map(p => ({ txn_id: p.txn_id, status: p.status, review_note: p.review_note, created_at: p.created_at })) };
      },
      async myOrderToken(no) { const o = db.orders.find(x => x.order_no === no && x.user_id && x.user_id === db.session); return o ? o.access_token : null; },
      async uploadProof(no, file) {
        const o = db.orders.find(x => x.order_no === no); if (!o || !['awaiting_payment', 'rejected'].includes(o.payment_status)) throw err('Upload not allowed for this order');
        if (file.size > 5 * 1024 * 1024) throw err('Screenshot must be smaller than 5 MB');
        const path = `${no}/proof-${Date.now()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`;
        const dataUrl = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
        db.proofs[path] = file.size < 900000 ? dataUrl : ''; save(); return path;
      },
      async submitPayment(no, token, txn, path) {
        const o = db.orders.find(x => x.order_no === String(no).toUpperCase() && x.access_token === token); if (!o) throw err('Order not found');
        if (o.status === 'cancelled') throw err('This order was cancelled');
        if (!['awaiting_payment', 'rejected'].includes(o.payment_status)) throw err('Payment for this order is already submitted');
        const t = String(txn || '').replace(/\s/g, '').toUpperCase(); if (!/^[A-Z0-9]{6,30}$/.test(t)) throw err('Please enter a valid transaction ID (6–30 letters/numbers)');
        if (!path || !path.startsWith(o.order_no + '/')) throw err('Please upload the payment screenshot');
        if (db.payments.some(p => p.method === o.payment_method && p.txn_id === t && p.status !== 'rejected')) throw err('This transaction ID has already been used for another order');
        db.payments.unshift({ id: uid(), order_id: o.id, method: o.payment_method, txn_id: t, amount: o.total, proof_path: path, status: 'pending', review_note: null, created_at: new Date().toISOString() });
        o.payment_status = 'pending_verification'; o.status = 'payment_pending'; event(o, 'payment_pending', 'Customer submitted transaction ID ' + t); save();
        return { ok: true, order_no: o.order_no, payment_status: 'pending_verification' };
      },
      async track(no, phone) {
        const o = db.orders.find(x => x.order_no === String(no).trim().toUpperCase() && x.phone === normPhone(phone)); if (!o) throw err('No order found with this Order ID and phone number');
        return { order_no: o.order_no, status: o.status, payment_status: o.payment_status, total: o.total, created_at: o.created_at, courier: o.courier, tracking_no: o.tracking_no, dispatched_at: o.dispatched_at, delivered_at: o.delivered_at, city: o.city,
          items: o.order_items.map(i => ({ title: i.title, qty: i.qty, color: i.color, size: i.size, image: i.image })), events: db.events.filter(e => e.order_id === o.id).map(e => ({ status: e.status, created_at: e.created_at })) };
      },
      async requestReturn(no, phone, kind, reason, details) {
        const o = db.orders.find(x => x.order_no === String(no).trim().toUpperCase() && x.phone === normPhone(phone)); if (!o) throw err('No order found with this Order ID and phone number');
        const s = await api.settings(); if (!s.returns.enabled) throw err('Returns are currently not accepted online. Please contact us.');
        if (db.returns.some(r => r.order_id === o.id && ['requested', 'approved', 'received'].includes(r.status))) throw err('A request for this order is already open');
        if (o.status !== 'delivered') throw err('Return or exchange can be requested only after delivery');
        if (o.delivered_at && Date.now() - Date.parse(o.delivered_at) > s.returns.window_days * 86400e3) throw err(`The return window (${s.returns.window_days} days) for this order has ended`);
        db.returns.unshift({ id: uid(), order_id: o.id, kind, reason, details, status: 'requested', admin_note: null, created_at: new Date().toISOString() });
        o.status = 'return_requested'; event(o, 'return_requested', kind + ' requested: ' + reason); save(); return { ok: true };
      },
      async subscribe(email) { if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err('Please enter a valid email address'); if (!db.newsletter.some(n => n.email === email)) db.newsletter.push({ email: email.toLowerCase(), consent: true, created_at: new Date().toISOString() }); save(); },
      // auth (demo only — not secure, for preview)
      async user() { const u = me(); return u ? { id: u.id, email: u.email } : null; },
      async signUp({ email, password, full_name, phone }) {
        email = String(email).trim().toLowerCase(); if (db.users.some(u => u.email === email)) throw err('An account with this email already exists');
        if (String(password).length < 8) throw err('Password must be at least 8 characters');
        const u = { id: uid(), email, pw: await sha(password), full_name, phone, role: db.users.length ? 'customer' : 'customer', created_at: new Date().toISOString() };
        db.users.push(u); db.session = u.id; save(); authCbs.forEach(cb => cb('SIGNED_IN')); return { needsConfirm: false };
      },
      async signIn(email, password) { const u = db.users.find(x => x.email === String(email).trim().toLowerCase()); if (!u || u.pw !== await sha(password)) throw err('Invalid login credentials'); db.session = u.id; save(); authCbs.forEach(cb => cb('SIGNED_IN')); },
      async signOut() { db.session = null; save(); authCbs.forEach(cb => cb('SIGNED_OUT')); },
      async resetPassword() { throw err('Password reset emails work after Supabase is connected (live mode).'); },
      async updatePassword(pw) { const u = me(); if (!u) throw err('Please log in'); u.pw = await sha(pw); save(); },
      onAuth(cb) { authCbs.push(cb); },
      async profile() { const u = me(); return u ? { id: u.id, email: u.email, full_name: u.full_name, phone: u.phone, role: u.role } : null; },
      async updateProfile(f) { const u = me(); u.full_name = f.full_name; u.phone = f.phone; save(); },
      async myOrders() { return db.orders.filter(o => o.user_id && o.user_id === db.session).map(orderPublic); },
      async addresses() { return db.addresses.filter(a => a.user_id === db.session); },
      async saveAddress(a) { if (a.id) Object.assign(db.addresses.find(x => x.id === a.id), a); else db.addresses.push({ ...a, id: uid(), user_id: db.session }); save(); },
      async deleteAddress(id) { db.addresses = db.addresses.filter(a => a.id !== id); save(); },
      async wishlistSync(ids) { return ids; },
      async wishlistSet() { },
      demoMakeAdmin() { const u = me(); if (!u) throw err('Create a demo account first'); u.role = 'admin'; save(); },
      demoReset() { localStorage.removeItem(K); },

      admin: {
        async isAdmin() { return isAdmin(); },
        async stats(from, to) {
          needAdmin(); const inR = db.orders.filter(o => Date.parse(o.created_at) >= from && Date.parse(o.created_at) < to);
          const paid = inR.filter(o => o.payment_status === 'approved'); const sum = (a) => a.reduce((s, o) => s + o.total, 0);
          const daily = {}; inR.forEach(o => { const d = new Date(Date.parse(o.created_at) + 5 * 3600e3).toISOString().slice(0, 10); daily[d] = daily[d] || { day: d, revenue: 0, orders: 0 }; daily[d].orders++; if (o.payment_status === 'approved') daily[d].revenue += o.total; });
          const best = {}; paid.forEach(o => o.order_items.forEach(i => { best[i.title] = best[i.title] || { title: i.title, qty: 0, revenue: 0 }; best[i.title].qty += i.qty; best[i.title].revenue += i.qty * i.unit_price; }));
          const phones = {}; db.orders.filter(o => o.status !== 'cancelled').forEach(o => phones[o.phone] = (phones[o.phone] || 0) + 1);
          const low = []; db.products.filter(p => p.active !== false).forEach(p => p.variants.forEach(v => { if (v.stock <= (v.low_stock_at ?? 3)) low.push({ sku: v.sku, title: p.title, color: v.color, size: v.size, stock: v.stock }); }));
          return { orders: inR.length, revenue: sum(paid), paid_orders: paid.length, pending_value: sum(inR.filter(o => ['awaiting_payment', 'pending_verification'].includes(o.payment_status) && o.status !== 'cancelled')),
            pending_payments: db.payments.filter(p => p.status === 'pending').length, pending_orders: inR.filter(o => ['received', 'payment_pending', 'payment_confirmed', 'processing', 'ready'].includes(o.status)).length,
            completed_orders: inR.filter(o => o.status === 'delivered').length, cancelled_orders: inR.filter(o => o.status === 'cancelled').length, cancelled_value: sum(inR.filter(o => o.status === 'cancelled')),
            refunded_value: sum(inR.filter(o => o.payment_status === 'refunded')), avg_order_value: paid.length ? Math.round(sum(paid) / paid.length) : 0,
            returns: db.returns.filter(r => inR.some(o => o.id === r.order_id)).length, customers: new Set(db.orders.map(o => o.phone)).size, registered: db.users.length,
            repeat_customers: Object.values(phones).filter(n => n > 1).length, products: db.products.filter(p => p.active !== false).length,
            daily: Object.values(daily).sort((a, b) => a.day.localeCompare(b.day)), best_sellers: Object.values(best).sort((a, b) => b.qty - a.qty).slice(0, 8),
            most_viewed: db.products.slice().sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8).map(p => ({ title: p.title, views: p.views || 0 })), low_stock: low.sort((a, b) => a.stock - b.stock).slice(0, 30) };
        },
        async orders(f = {}) {
          needAdmin(); let r = db.orders.slice();
          if (f.status) r = r.filter(o => o.status === f.status); if (f.payment_status) r = r.filter(o => o.payment_status === f.payment_status);
          if (f.from) r = r.filter(o => o.created_at >= f.from); if (f.to) r = r.filter(o => o.created_at < f.to);
          if (f.q) { const ph = normPhone(f.q); r = ph ? r.filter(o => o.phone === ph) : r.filter(o => o.order_no.includes(f.q.trim().toUpperCase())); }
          return r.map(o => ({ ...o, payments: db.payments.filter(p => p.order_id === o.id) }));
        },
        async orderDetail(id) { needAdmin(); const o = db.orders.find(x => x.id === id); return { ...o, payments: db.payments.filter(p => p.order_id === id), order_events: db.events.filter(e => e.order_id === id), returns: db.returns.filter(r => r.order_id === id), notes_admin: db.notes.filter(n => n.order_id === id) }; },
        async updateOrder(id, status, note, courier, tracking) {
          needAdmin(); const o = db.orders.find(x => x.id === id); if (!o) throw err('Order not found');
          if (o.status === 'cancelled' && status !== 'cancelled') throw err('A cancelled order cannot be reopened. Ask the customer to place a new order.');
          if (['payment_confirmed', 'processing', 'ready', 'dispatched', 'delivered'].includes(status) && o.payment_status !== 'approved') throw err('Verify the payment first (Payment Verification section)');
          if (status === 'refunded' && o.payment_status !== 'approved') throw err('Only verified payments can be marked refunded');
          if (status === 'cancelled' && o.status !== 'cancelled') o.order_items.forEach(i => { const { v } = findVariant(i.variant_id); if (v) { v.stock += i.qty; db.inventory.push({ id: uid(), variant_id: v.id, change: i.qty, stock_after: v.stock, reason: 'Cancelled ' + o.order_no, created_at: new Date().toISOString() }); } });
          o.status = status; if (status === 'refunded') o.payment_status = 'refunded';
          if (courier) o.courier = courier; if (tracking) o.tracking_no = tracking;
          if (status === 'dispatched' && !o.dispatched_at) o.dispatched_at = new Date().toISOString();
          if (status === 'delivered' && !o.delivered_at) o.delivered_at = new Date().toISOString();
          event(o, status, note); save(); return { ok: true };
        },
        async addNote(id, note) { needAdmin(); db.notes.push({ id: uid(), order_id: id, note, created_at: new Date().toISOString() }); save(); },
        async payments(status) { needAdmin(); return db.payments.filter(p => !status || p.status === status).map(p => { const o = db.orders.find(x => x.id === p.order_id) || {}; return { ...p, orders: { order_no: o.order_no, customer_name: o.customer_name, phone: o.phone, total: o.total, payment_method: o.payment_method } }; }); },
        async reviewPayment(id, approve, note) {
          needAdmin(); const p = db.payments.find(x => x.id === id); if (!p) throw err('Payment not found'); if (p.status !== 'pending') throw err('This payment was already reviewed');
          const o = db.orders.find(x => x.id === p.order_id); p.status = approve ? 'approved' : 'rejected'; p.review_note = note || null; p.reviewed_at = new Date().toISOString();
          if (approve) { o.payment_status = 'approved'; o.status = 'payment_confirmed'; event(o, 'payment_confirmed', 'Payment verified by admin (' + p.txn_id + ')'); }
          else { o.payment_status = 'rejected'; o.status = 'received'; event(o, 'received', 'Payment rejected: ' + (note || 'not found')); }
          save(); return { ok: true };
        },
        async proofUrl(path) { return db.proofs[path] || ''; },
        async products() { needAdmin(); await ready; return db.products; },
        async saveProduct(p, variants) {
          needAdmin(); if (!/^[A-Za-z0-9-]{3,40}$/.test(p.sku)) throw err('SKU: 3–40 letters, numbers or dashes'); if (!/^[a-z0-9-]{3,90}$/.test(p.slug)) throw err('URL name: lowercase letters, numbers and dashes');
          if (db.products.some(x => x.id !== p.id && (x.sku === p.sku || x.slug === p.slug))) throw err('SKU or URL name already used by another product');
          if (p.sale_price && p.sale_price >= p.price) throw err('Sale price must be lower than the regular price');
          let row = p.id ? db.products.find(x => x.id === p.id) : null;
          if (!row) { row = { id: uid(), created_at: new Date().toISOString(), views: 0, variants: [] }; db.products.unshift(row); }
          const oldVars = row.variants || [];
          const cat = db.categories.find(c => c.slug === p.category) || {}; Object.assign(row, { ...p, id: row.id, category_id: cat.id, category_name: cat.name || '' });
          row.variants = variants.map(v => { const old = oldVars.find(o => o.id === v.id); const stock = old ? old.stock + (v.stockDelta || 0) : (v.stock || 0); if (stock < 0) throw err('Stock cannot go below zero');
            if ((old ? v.stockDelta : stock)) db.inventory.push({ id: uid(), variant_id: old ? old.id : v.id, change: old ? v.stockDelta : stock, stock_after: stock, reason: old ? 'Edited in product form' : 'Opening stock', created_at: new Date().toISOString() });
            return { id: old ? old.id : (v.id || uid()), sku: v.sku, color: v.color, size: v.size, stock, low_stock_at: v.low_stock_at ?? 3 }; });
          save(); return row.id;
        },
        async deleteProduct(id) { needAdmin(); db.products = db.products.filter(p => p.id !== id); save(); },
        async uploadMedia(file) { needAdmin(); if (file.size > 1.5 * 1024 * 1024) throw err('In demo mode files must be under 1.5 MB (live mode allows up to 50 MB).'); return await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); }); },
        async adjustStock(vid, change, reason) { needAdmin(); const { v } = findVariant(vid); if (!v) throw err('Variant not found'); if (v.stock + change < 0) throw err('Stock cannot go below zero'); v.stock += change; db.inventory.unshift({ id: uid(), variant_id: vid, change, stock_after: v.stock, reason: reason || 'Manual adjustment', created_at: new Date().toISOString() }); save(); return v.stock; },
        async inventoryLog() { needAdmin(); return db.inventory.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 200).map(l => { const { v } = findVariant(l.variant_id); return { ...l, variants: v ? { sku: v.sku, color: v.color, size: v.size } : null }; }); },
        async categories() { return db.categories; },
        async saveCategory(c) { needAdmin(); if (!/^[a-z0-9-]{2,60}$/.test(c.slug)) throw err('Category URL name: lowercase letters, numbers, dashes'); if (c.id) Object.assign(db.categories.find(x => x.id === c.id), c); else { if (db.categories.some(x => x.slug === c.slug)) throw err('Category already exists'); db.categories.push({ ...c, id: Math.max(0, ...db.categories.map(x => x.id)) + 1, active: true, sort: c.sort || 50 }); } save(); },
        async coupons() { needAdmin(); return db.coupons; },
        async saveCoupon(c, isNew) { needAdmin(); if (!/^[A-Z0-9]{3,20}$/.test(c.code)) throw err('Coupon code: 3–20 capital letters or numbers'); if (isNew && db.coupons.some(x => x.code === c.code)) throw err('Coupon code already exists'); if (c.kind === 'percent' && (c.value < 1 || c.value > 90)) throw err('Percent must be 1–90'); if (isNew) db.coupons.push({ used_count: 0, ...c }); else Object.assign(db.coupons.find(x => x.code === c.code), c); save(); },
        async deleteCoupon(code) { needAdmin(); db.coupons = db.coupons.filter(c => c.code !== code); save(); },
        async reviews() { needAdmin(); return db.reviews.map(r => ({ ...r, products: { title: (db.products.find(p => p.id === r.product_id) || {}).title } })); },
        async setReview(id, approved) { needAdmin(); db.reviews.find(r => r.id === id).approved = approved; save(); },
        async deleteReview(id) { needAdmin(); db.reviews = db.reviews.filter(r => r.id !== id); save(); },
        async customers() { needAdmin(); return db.users.map(u => ({ id: u.id, full_name: u.full_name, phone: u.phone, role: u.role, created_at: u.created_at, email: u.email })); },
        async returns() { needAdmin(); return db.returns.map(r => { const o = db.orders.find(x => x.id === r.order_id) || {}; return { ...r, orders: { order_no: o.order_no, customer_name: o.customer_name, phone: o.phone, total: o.total } }; }); },
        async updateReturn(id, status, note) { needAdmin(); Object.assign(db.returns.find(r => r.id === id), { status, admin_note: note }); save(); },
        async newsletter() { needAdmin(); return db.newsletter; },
        async saveSetting(key, value) { needAdmin(); db.settings[key] = value; save(); }
      }
    };
    const authCbs = [];
    return api;
  }

  // Configured but the Supabase library failed to load: never fall back to demo mode with real customers.
  function OfflineAPI() {
    const fail = async () => { throw err('The store could not connect. Please check your internet connection and refresh the page.'); };
    const handler = { get: (t, k) => k in t ? t[k] : k === 'mode' ? 'offline' : k === 'admin' ? new Proxy({}, handler) : k === 'onAuth' ? () => {} : k === 'user' ? async () => null : fail };
    document.addEventListener('DOMContentLoaded', () => { const b = document.createElement('div'); b.className = 'demo-bar'; b.style.background = '#F8E9E9'; b.textContent = 'The store could not connect right now. Please refresh the page in a moment.'; document.body.prepend(b); });
    return new Proxy({}, handler);
  }
  const CONFIGURED = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
  window.ZAPI = CONFIGURED ? (LIVE ? SupabaseAPI() : OfflineAPI()) : DemoAPI();
  window.ZAPI.STATUS = STATUS; window.ZAPI.PAY_STATUS = PAY_STATUS; window.ZAPI.normPhone = normPhone; window.ZAPI.effPrice = effPrice;
  window.ZAPI.isConfigured = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
})();
