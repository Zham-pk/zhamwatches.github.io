/* ZHAM Admin dashboard. Every action is re-checked by the database (admin role required). */
(function () {
  const { $, $$, esc, money } = Z; const API = window.ZAPI; const A = API.admin;
  const P = window.ZPAGES = window.ZPAGES || {};
  const RELEASE = '20261219a'; (Z.ver = Z.ver || {}).admin = RELEASE;      // the files check below compares every uploaded file with the release it last changed in
  const SECTIONS = [['dashboard', 'Dashboard'], ['orders', 'ZHAM Order Management'], ['payments', 'Payment Verification'], ['products', 'Products'], ['inventory', 'Inventory'],
    ['categories', 'Categories'], ['coupons', 'Coupons'], ['returns', 'Returns & exchanges'], ['reviews', 'Reviews'], ['customers', 'Customers'], ['content', 'Homepage & pages'], ['settings', 'Store settings'], ['seo', 'SEO & sitemap']];
  const badge = (s) => `<span class="badge ${['delivered', 'payment_confirmed', 'approved'].includes(s) ? 'ok' : ['cancelled', 'rejected', 'refunded'].includes(s) ? 'bad' : 'warn'}">${esc(API.STATUS[s] || API.PAY_STATUS[s] || s)}</span>`;
  const view = () => $('[data-admin-view]');
  const say = (el, text, ok) => { if (!el) return Z.toast(text); el.className = 'form-msg ' + (ok ? 'ok' : 'err'); el.textContent = text; };
  const csv = (rows, name) => { const s = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + s], { type: 'text/csv' })); a.download = name; a.click(); };
  const modal = (html) => { let m = $('#adm-modal'); const bg = $('.drawer-bg') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'drawer-bg' }));
    if (!m) { m = document.createElement('div'); m.id = 'adm-modal'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); document.body.appendChild(m); }
    m.style.width = 'min(920px, calc(100vw - 24px))'; m.innerHTML = `<button class="icon-btn x" aria-label="Close">✕</button>` + html;
    const close = () => { m.classList.remove('open'); bg.classList.remove('open'); }; m.querySelector('.x').onclick = close; bg.onclick = close; m.classList.add('open'); bg.classList.add('open'); return { el: m, close }; };
  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  /* Phone photos are 3-8 MB; the shop only needs ~1400 px. Shrinks images before upload (videos and unknown types pass through unchanged). */
  const shrink = (file, max = 1400) => new Promise((resolve) => {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) return resolve(file);
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => { try {
        const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)); const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k));
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        c.toBlob((b) => { URL.revokeObjectURL(url); if (!b || (k === 1 && b.size >= file.size)) return resolve(file); resolve(new File([b], (file.name.replace(/\.[^.]+$/, '') || 'photo') + '.jpg', { type: 'image/jpeg' })); }, 'image/jpeg', 0.84);
      } catch (e) { URL.revokeObjectURL(url); resolve(file); } };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); }; img.src = url; });

  P.admin = async () => {
    const root = $('[data-admin]');
    const u = await API.user();
    if (!u || !(await A.isAdmin())) {
      root.innerHTML = `<div class="auth"><h1 style="font-size:2rem">ZHAM Admin</h1>
        ${u ? `<p>You are logged in as <strong>${esc(u.email)}</strong>, but this account is not an administrator.</p><p class="small muted">To make an account admin, run the SQL command in the setup guide (step “Make yourself admin”).</p><button class="btn ghost" data-out>Log out</button>`
            : `<form data-alogin><div class="field"><label for="ae">Email</label><input id="ae" name="email" type="email" required autocomplete="username"></div><div class="field"><label for="ap">Password</label><input id="ap" name="password" type="password" required autocomplete="current-password"></div><button class="btn block">Log in</button><p class="form-msg"></p></form>`}
        ${API.mode === 'demo' ? `<div class="notice warn" style="margin-top:20px">Preview mode: there is no real security until Supabase is connected. <button class="btn sm" data-demo-admin style="margin-top:8px">Open demo admin</button></div>` : ''}</div>`;
      const f = $('[data-alogin]'); if (f) f.onsubmit = async (e) => { e.preventDefault(); try { await API.signIn(f.email.value, f.password.value); P.admin(); } catch (err) { say(f.querySelector('.form-msg'), Z.errMsg(err)); } };
      const o = $('[data-out]'); if (o) o.onclick = async () => { await API.signOut(); P.admin(); };
      const d = $('[data-demo-admin]'); if (d) d.onclick = async () => { if (!(await API.user())) await API.signUp({ email: 'demo-admin@zham.local', password: 'demo-admin-' + Date.now(), full_name: 'Demo Admin', phone: '' }); API.demoMakeAdmin(); P.admin(); };
      return;
    }
    root.innerHTML = `<div class="admin"><aside class="admin-nav"><div class="small muted" style="padding:0 0 10px">Signed in as ${esc(u.email)}</div>${SECTIONS.map(([k, l]) => `<a href="#${k}" data-sec="${k}">${l}<span class="count" data-adm-count="${k}"></span></a>`).join('')}<a href="#" data-out>Log out</a></aside><section data-admin-view class="admin-view"><p class="loading">Loading…</p></section></div>`;
    $('[data-out]').onclick = async (e) => { e.preventDefault(); await API.signOut(); location.reload(); };
    const go = () => { const k = (location.hash || '#dashboard').slice(1); $$('[data-sec]').forEach(a => a.setAttribute('aria-current', a.dataset.sec === k)); (S[k] || S.dashboard)().catch(e => { view().innerHTML = `<p class="form-msg err">${esc(Z.errMsg(e))}</p>`; }); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', go); go(); refreshCounts();
  };
  async function refreshCounts() {
    try { const p = await A.payments('pending'); const el = $('[data-adm-count="payments"]'); el.textContent = p.length || ''; el.dataset.n = p.length; } catch (e) { }
  }

  const S = {};

  /* ---------- DASHBOARD & ANALYTICS ---------- */
  S.dashboard = async () => {
    const now = new Date(); const ranges = { today: [dayStart(now), 1], week: [new Date(dayStart(now) - 6 * 864e5), 7], month: [new Date(dayStart(now) - 29 * 864e5), 30], year: [new Date(dayStart(now) - 364 * 864e5), 365] };
    const cur = S._range || 'month';
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Dashboard</h1><p>Revenue counts only payments you have verified.</p></div>
      <form data-range style="display:flex;gap:8px;flex-wrap:wrap;align-items:end"><div class="chips">${Object.keys(ranges).map(k => `<button type="button" class="chip" data-r="${k}" aria-pressed="${k === cur}">${{ today: 'Today', week: '7 days', month: '30 days', year: '12 months' }[k]}</button>`).join('')}</div>
      <input type="date" name="from" aria-label="From date" style="width:auto;min-height:36px"><input type="date" name="to" aria-label="To date" style="width:auto;min-height:36px"><button class="btn sm">Apply</button></form></div><div data-stats><p class="loading">Calculating…</p></div>
      <details class="pay-card files-check" data-files><summary><b>Site files check</b> <span class="small muted">Tap to see if every uploaded file is the newest</span></summary><div data-files-body style="margin-top:12px"><p class="loading">Checking…</p></div></details>`;
    const load = async (from, to) => {
      const s = await A.stats(from, to);
      const tile = (label, val, note) => `<div class="stat"><div class="small muted">${label}</div><div class="v">${val}</div>${note ? `<div class="small muted">${note}</div>` : ''}</div>`;
      const days = []; for (let d = dayStart(from); d < to; d = new Date(+d + 864e5)) days.push(new Date(+d + 5 * 36e5).toISOString().slice(0, 10));
      const byDay = Object.fromEntries((s.daily || []).map(d => [d.day, d])); const series = days.slice(-60).map(d => ({ day: d, revenue: (byDay[d] || {}).revenue || 0, orders: (byDay[d] || {}).orders || 0 }));
      $('[data-stats]').innerHTML = `<div class="stats">
          ${tile('Verified revenue', money(s.revenue), `${s.paid_orders} paid order${s.paid_orders === 1 ? '' : 's'}`)}
          ${tile('Awaiting payment / verification', money(s.pending_value), 'Not counted as revenue')}
          ${tile('Orders', s.orders, `Average paid order ${money(s.avg_order_value)}`)}
          ${tile('Payments to verify', s.pending_payments, s.pending_payments ? '<a class="link" href="#payments">Verify now</a>' : 'All caught up')}
          ${tile('Open orders', s.pending_orders, `${s.completed_orders} delivered`)}
          ${tile('Cancelled', s.cancelled_orders, money(s.cancelled_value) + ' not collected')}
          ${tile('Customers', s.customers, `${s.repeat_customers} repeat · ${s.registered} accounts`)}
          ${tile('Active products', s.products, `${s.low_stock.length} low on stock`)}</div>
        <div class="pay-card"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><h2 style="font-size:1.3rem;margin:0">Verified revenue per day (Rs)</h2><button class="link small" data-tbl style="background:none;border:0;padding:0">Show as table</button></div>${chart(series)}
          <div data-tblv hidden class="scroll-x"><table class="tbl"><tr><th>Day</th><th>Orders</th><th>Verified revenue</th></tr>${series.filter(x => x.orders).map(x => `<tr><td>${x.day}</td><td>${x.orders}</td><td>${money(x.revenue)}</td></tr>`).join('') || '<tr><td colspan="3">No orders in this period</td></tr>'}</table></div></div>
        <div class="admin-2"><div class="pay-card"><h2 style="font-size:1.2rem">Best sellers (paid orders)</h2>${list(s.best_sellers, r => `${esc(r.title)}<span>${r.qty} sold · ${money(r.revenue)}</span>`)}</div>
          <div class="pay-card"><h2 style="font-size:1.2rem">Most viewed</h2>${list(s.most_viewed, r => `${esc(r.title)}<span>${r.views} view${r.views === 1 ? '' : 's'}</span>`)}</div>
          <div class="pay-card"><h2 style="font-size:1.2rem">Low stock</h2>${list(s.low_stock, r => `${esc(r.title)} <span class="small muted">${esc([r.color, r.size].filter(Boolean).join(' / '))}</span><span style="color:${r.stock ? 'var(--warn)' : 'var(--bad)'}">${r.stock} left</span>`)}<a class="link small" href="#inventory">Manage inventory</a></div>
          <div class="pay-card"><h2 style="font-size:1.2rem">Returns & refunds</h2><p>${s.returns} return/exchange request${s.returns === 1 ? '' : 's'} · ${money(s.refunded_value)} refunded</p><a class="link small" href="#returns">Open returns</a></div></div>`;
      const tb = $('[data-tbl]'); tb.onclick = () => { const t = $('[data-tblv]'); t.hidden = !t.hidden; tb.textContent = t.hidden ? 'Show as table' : 'Hide table'; };
      chartHover();
    };
    const run = (k) => { S._range = k; const [f, n] = ranges[k]; load(f, new Date(+dayStart(now) + 864e5)); $$('[data-r]').forEach(b => b.setAttribute('aria-pressed', b.dataset.r === k)); };
    view().querySelector('[data-range]').onclick = (e) => { const b = e.target.closest('[data-r]'); if (b) run(b.dataset.r); };
    view().querySelector('[data-range]').onsubmit = (e) => { e.preventDefault(); const f = e.target; if (!f.from.value || !f.to.value) return Z.toast('Choose both dates'); $$('[data-r]').forEach(b => b.setAttribute('aria-pressed', false)); load(new Date(f.from.value + 'T00:00:00'), new Date(+new Date(f.to.value + 'T00:00:00') + 864e5)); };
    run(cur);
    const fc = view().querySelector('[data-files]');
    fc.addEventListener('toggle', async () => {                          // reads each live file and compares its release mark with this admin file
      if (!fc.open || fc._done) return; fc._done = true;
      const body = fc.querySelector('[data-files-body]');
      const get = async (path) => { try { const u = Z.url(path); const r = await fetch(u + (u.includes('?') ? '&' : '?') + 'chk=' + Date.now(), { cache: 'no-store' }); return r.ok ? await r.text() : ''; } catch (e) { return ''; } };
      // [file, where it lives, where its release mark is, the release it last changed in]. A release only changes some files, so each one has its own mark.
      const FILES = [['index.html', '', /name="zham-build" content="([0-9a-z]+)"/, '20261218a'], ['app.js', 'assets/js/app.js', /\.app = '([0-9a-z]+)'/, '20261219a'], ['pages.js', 'assets/js/pages.js', /\.pages = '([0-9a-z]+)'/, '20261218a'], ['hero.js', 'assets/js/hero.js', /\.hero = '([0-9a-z]+)'/, '20261218a'],
        ['motion.js', 'assets/js/motion.js', /\.motion = '([0-9a-z]+)'/, '20261218a'], ['admin.js', 'assets/js/admin.js', /RELEASE = '([0-9a-z]+)'/, '20261219a'], ['zham.css', 'assets/css/zham.css', /--zham-build:\s*'?([0-9a-z]+)/, '20261218a'],
        ['hama.js', 'assets/js/hama.js', /\.hama = '([0-9a-z]+)'/, '20261219a'], ['hama.css', 'assets/css/hama.css', /--hama-build:\s*'?([0-9a-z]+)/, '20261219a']];
      const rows = await Promise.all(FILES.map(async ([name, path, re, want]) => { const t = await get(path); const m = t.match(re); const got = m ? m[1] : ''; return { name, read: !!t, got, ok: got === want }; }));
      const old = rows.filter(r => !r.ok);
      body.innerHTML = `<p style="margin:0 0 10px">${old.length ? `<span class="badge bad">${old.length} file${old.length > 1 ? 's' : ''} to upload again</span>` : '<span class="badge ok">All files are the newest</span>'}</p>
        <ul>${rows.map(r => `<li style="display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line)"><span>${esc(r.name)}</span><span class="small ${r.ok ? '' : 'muted'}">${r.ok ? '<span class="badge ok">Newest</span>' : r.read ? '<span class="badge bad">Old version: upload it again</span>' : '<span class="badge warn">Could not read it</span>'}</span></li>`).join('')}</ul>
        <p class="small muted" style="margin:10px 0 0">After you upload a file, GitHub can take up to 10 minutes to show it. Check again after that.</p>`;
    });
  };
  const list = (rows, fn) => rows && rows.length ? `<ul class="alist">${rows.map(r => `<li>${fn(r)}</li>`).join('')}</ul>` : '<p class="muted small">Nothing yet.</p>';
  function chart(series) {
    if (!series.some(d => d.revenue > 0)) return '<p class="muted" style="padding:28px 0">No verified revenue in this period yet. Revenue appears here after you approve a payment.</p>';
    const W = 760, H = 220, pad = { l: 56, r: 8, t: 12, b: 28 }; const max = Math.max(1, ...series.map(d => d.revenue));
    const nice = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
    const bw = (W - pad.l - pad.r) / series.length; const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / nice);
    const ticks = [0, .5, 1].map(f => f * nice);
    const step = Math.ceil(series.length / 6);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart of verified revenue per day">
      ${ticks.map(t => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="#EAEAEA"/><text x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#777">${t >= 1000 ? Math.round(t / 1000) + 'k' : t}</text>`).join('')}
      ${series.map((d, i) => { const x = pad.l + i * bw + Math.max(1, bw * .18); const w = Math.max(1, bw * .64); const h = Math.max(0, y(0) - y(d.revenue)); const r = Math.min(4, w / 2, h);
        return `<g class="bar" data-tip="${d.day}: ${money(d.revenue)} verified · ${d.orders} order${d.orders === 1 ? '' : 's'}"><rect x="${pad.l + i * bw}" y="${pad.t}" width="${bw}" height="${H - pad.t - pad.b}" fill="transparent"/>${h > 0 ? `<path d="M${x},${y(0)} v${-(h - r)} q0,${-r} ${r},${-r} h${w - 2 * r} q${r},0 ${r},${r} v${h - r} z" fill="#B89B62"/>` : ''}</g>
          ${i % step === 0 ? `<text x="${pad.l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="#777">${d.day.slice(5)}</text>` : ''}`; }).join('')}</svg><div class="chart-tip" hidden></div>`;
  }
  function chartHover() {
    const svg = $('.chart'); const tip = $('.chart-tip'); if (!svg || !tip) return;
    svg.addEventListener('pointermove', (e) => { const g = e.target.closest('.bar'); if (!g) { tip.hidden = true; return; } tip.hidden = false; tip.textContent = g.dataset.tip; const r = svg.parentElement.getBoundingClientRect(); tip.style.left = Math.min(e.clientX - r.left + 12, r.width - 220) + 'px'; tip.style.top = (e.clientY - r.top - 36) + 'px'; });
    svg.addEventListener('pointerleave', () => tip.hidden = true);
  }

  /* ---------- ORDER MANAGEMENT ---------- */
  S.orders = async () => {
    const st = S._of || (S._of = { q: '', status: '', payment_status: '', from: '', to: '' });
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">ZHAM Order Management</h1><p>Every order placed on the website is saved here.</p></div><button class="btn ghost sm" data-export>Export CSV</button></div>
      <form class="filters-row" data-of><input name="q" type="search" placeholder="Order ID or phone number" value="${esc(st.q)}" aria-label="Search orders">
        <select name="status" aria-label="Order status"><option value="">All order statuses</option>${Object.entries(API.STATUS).map(([k, v]) => `<option value="${k}" ${st.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <select name="payment_status" aria-label="Payment status"><option value="">All payment statuses</option>${Object.entries(API.PAY_STATUS).map(([k, v]) => `<option value="${k}" ${st.payment_status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input name="from" type="date" value="${st.from}" aria-label="From date"><input name="to" type="date" value="${st.to}" aria-label="To date"><button class="btn sm">Filter</button></form>
      <div data-olist class="scroll-x"><p class="loading">Loading orders…</p></div>`;
    const load = async () => {
      const rows = await A.orders({ ...st, from: st.from ? new Date(st.from + 'T00:00:00').toISOString() : '', to: st.to ? new Date(+new Date(st.to + 'T00:00:00') + 864e5).toISOString() : '' });
      S._orders = rows;
      $('[data-olist]').innerHTML = rows.length ? `<table class="tbl"><tr><th>Order</th><th>Date</th><th>Customer</th><th>City</th><th>Total</th><th>Payment</th><th>Status</th><th></th></tr>
        ${rows.map(o => `<tr><td><strong>${esc(o.order_no)}</strong></td><td>${Z.date(o.created_at)}</td><td>${esc(o.customer_name)}<br><span class="small muted">${esc(o.phone)}</span></td><td>${esc(o.city)}</td><td>${money(o.total)}</td><td>${esc((o.payment_method || '').replace(/^./, c => c.toUpperCase()))}<br>${badge(o.payment_status)}</td><td>${badge(o.status)}</td><td><button class="btn sm ghost" data-open="${o.id}">Open</button></td></tr>`).join('')}</table>`
        : '<div class="empty"><h3>No orders match</h3><p class="muted">Orders appear here as soon as customers place them.</p></div>';
    };
    const f = $('[data-of]'); f.onsubmit = (e) => { e.preventDefault(); Object.assign(st, { q: f.q.value, status: f.status.value, payment_status: f.payment_status.value, from: f.from.value, to: f.to.value }); load(); };
    $('[data-export]').onclick = () => csv([['Order ID', 'Date', 'Customer', 'Phone', 'Email', 'City', 'Address', 'Items', 'Subtotal', 'Delivery', 'Discount', 'Coupon', 'Total', 'Payment method', 'Transaction ID', 'Payment status', 'Order status', 'Courier', 'Tracking'],
      ...(S._orders || []).map(o => [o.order_no, Z.date(o.created_at), o.customer_name, o.phone, o.email, o.city, o.address, (o.order_items || []).map(i => `${i.title} ${[i.color, i.size].filter(Boolean).join('/')} x${i.qty}`).join('; '), o.subtotal, o.delivery_fee, o.discount, o.coupon_code, o.total, o.payment_method, (o.payments || []).map(p => p.txn_id).join(' '), API.PAY_STATUS[o.payment_status], API.STATUS[o.status], o.courier, o.tracking_no])], `zham-orders-${new Date().toISOString().slice(0, 10)}.csv`);
    $('[data-olist]').onclick = (e) => { const b = e.target.closest('[data-open]'); if (b) openOrder(b.dataset.open, load); };
    load();
  };

  async function openOrder(id, after) {
    const o = await A.orderDetail(id); const s = await API.settings();
    const pay = (o.payments || []).slice().sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    const proofs = await Promise.all(pay.map(p => A.proofUrl(p.proof_path).catch(() => '')));
    const next = { received: 'payment_pending', payment_confirmed: 'processing', processing: 'ready', ready: 'dispatched', dispatched: 'delivered' }[o.status];
    const m = modal(`<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:start;padding-right:40px"><div><h2 style="margin:0">${esc(o.order_no)}</h2><span class="small muted">${Z.date(o.created_at)}</span></div><div>${badge(o.status)} ${badge(o.payment_status)}</div></div>
      <div class="admin-2" style="margin-top:18px"><div><h3>Customer</h3><p>${esc(o.customer_name)}<br><a class="link" href="tel:${esc(o.phone)}">${esc(o.phone)}</a>${o.email ? '<br>' + esc(o.email) : ''}<br>${esc(o.address)}<br>${esc(o.city)}</p>${o.notes ? `<p class="small"><strong>Customer note:</strong> ${esc(o.notes)}</p>` : ''}
        <p><a class="btn sm gold" target="_blank" rel="noopener" href="${Z.waLink('92' + o.phone.slice(1), `Assalam o Alaikum ${o.customer_name}, this is ZHAM about your order ${o.order_no}.`)}">WhatsApp customer</a> <button class="btn sm ghost" data-print>Print invoice</button></p></div>
      <div><h3>Payment</h3><p>${esc((s.payment_methods[o.payment_method] || {}).label || o.payment_method)} · ${money(o.total)} · to ${esc((s.payment_methods[o.payment_method] || {}).number || '')}</p>
        ${pay.length ? pay.map((p, i) => `<div class="item" style="border:1px solid var(--line);padding:12px;margin-bottom:10px"><div>Transaction ID <strong>${esc(p.txn_id)}</strong> · ${badge(p.status)}</div><div class="small muted">${Z.date(p.created_at)}${p.review_note ? ' · ' + esc(p.review_note) : ''}</div>${proofs[i] ? (/\.pdf$/i.test(p.proof_path) ? `<a class="link" target="_blank" rel="noopener" href="${proofs[i]}">Open PDF proof</a>` : `<a target="_blank" rel="noopener" href="${proofs[i]}"><img src="${proofs[i]}" alt="Payment proof" style="max-height:220px;margin-top:8px;border:1px solid var(--line)"></a>`) : '<span class="small muted">No preview</span>'}
          ${p.status === 'pending' ? `<div style="margin-top:10px"><input placeholder="Note (required to reject)" data-pnote="${p.id}" style="min-height:38px;margin-bottom:8px"><button class="btn sm" data-approve="${p.id}">Approve — money received</button> <button class="btn sm ghost" data-reject="${p.id}">Reject</button></div>` : ''}</div>`).join('') : '<p class="muted">No payment proof submitted yet.</p>'}</div></div>
      <h3>Items</h3><div class="scroll-x"><table class="tbl"><tr><th>Product</th><th>SKU</th><th>Option</th><th>Qty</th><th>Price</th><th>Line</th></tr>${o.order_items.map(i => `<tr><td>${esc(i.title)}</td><td>${esc(i.sku)}</td><td>${esc([i.color, i.size].filter(Boolean).join(' / '))}</td><td>${i.qty}</td><td>${money(i.unit_price)}</td><td>${money(i.unit_price * i.qty)}</td></tr>`).join('')}
        <tr><td colspan="5">Subtotal</td><td>${money(o.subtotal)}</td></tr><tr><td colspan="5">Delivery</td><td>${money(o.delivery_fee)}</td></tr>${o.discount ? `<tr><td colspan="5">Discount ${esc(o.coupon_code || '')}</td><td>−${money(o.discount)}</td></tr>` : ''}<tr><td colspan="5"><strong>Total</strong></td><td><strong>${money(o.total)}</strong></td></tr></table></div>
      <div class="admin-2"><form data-ostatus><h3>Update status</h3><div class="field"><label for="os">New status</label><select id="os" name="status">${Object.entries(API.STATUS).map(([k, v]) => `<option value="${k}" ${k === (next || o.status) ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="grid-2"><div class="field"><label for="oc">Courier</label><input id="oc" name="courier" list="couriers" value="${esc(o.courier || '')}"><datalist id="couriers">${(s.delivery.couriers || []).map(c => `<option value="${esc(c)}">`).join('')}</datalist></div><div class="field"><label for="otn">Tracking number</label><input id="otn" name="tracking" value="${esc(o.tracking_no || '')}"></div></div>
          <div class="field"><label for="on">Note for history (customer sees the status, not this note)</label><input id="on" name="note"></div><button class="btn">Save status</button><p class="form-msg"></p>
          <p class="small muted">Payment must be approved before an order can move to Payment Confirmed, Processing or Dispatched. Cancelling returns stock to inventory.</p></form>
        <div><h3>History</h3><ol class="timeline">${(o.order_events || []).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).map(e => `<li class="done">${esc(API.STATUS[e.status] || e.status)}<small>${Z.date(e.created_at)}${e.note ? ' · ' + esc(e.note) : ''}</small></li>`).join('')}</ol>
          <h3>Internal notes</h3>${(o.notes_admin || []).map(n => `<p class="small" style="border-left:2px solid var(--gold);padding-left:10px">${esc(n.note)}<br><span class="muted">${Z.date(n.created_at)}</span></p>`).join('') || '<p class="small muted">No notes yet.</p>'}
          <form data-onote style="display:flex;gap:8px"><input name="note" placeholder="Add an internal note" required maxlength="1000"><button class="btn sm">Add</button></form></div></div>
      ${(o.returns || []).length ? `<h3>Return requests</h3>${o.returns.map(r => `<p>${esc(r.kind)} · ${esc(r.reason)} · ${badge(r.status)}<br><span class="small">${esc(r.details || '')}</span></p>`).join('')}` : ''}`);
    const el = m.el;
    el.querySelector('[data-ostatus]').onsubmit = async (e) => { e.preventDefault(); const f = e.target;
      if (f.status.value === 'cancelled' && !confirm('Cancel this order? Stock will be returned to inventory.')) return;
      try { await A.updateOrder(o.id, f.status.value, f.note.value, f.courier.value, f.tracking.value); Z.toast('Order updated'); m.close(); after && after(); } catch (err) { say(f.querySelector('.form-msg'), Z.errMsg(err)); } };
    el.querySelector('[data-onote]').onsubmit = async (e) => { e.preventDefault(); await A.addNote(o.id, e.target.note.value); openOrder(id, after); };
    el.querySelector('[data-print]').onclick = () => printInvoice(o, s);
    el.onclick = async (e) => { const ap = e.target.closest('[data-approve]'), rj = e.target.closest('[data-reject]'); if (!ap && !rj) return; const pid = (ap || rj).dataset.approve || (ap || rj).dataset.reject;
      const note = el.querySelector(`[data-pnote="${pid}"]`).value.trim();
      if (rj && !note) return Z.toast('Write a short reason for the customer, e.g. “Transaction not found”');
      if (ap && !confirm('Approve only after you have seen this exact amount and transaction ID in your Easypaisa/JazzCash account. Approve?')) return;
      try { await A.reviewPayment(pid, !!ap, note); Z.toast(ap ? 'Payment approved — order confirmed' : 'Payment rejected'); refreshCounts(); openOrder(id, after); after && after(); } catch (err) { Z.toast(Z.errMsg(err)); } };
  }
  function printInvoice(o, s) {
    const w = window.open('', '_blank'); if (!w) return Z.toast('Allow pop-ups to print the invoice');
    w.document.write(`<!doctype html><title>Invoice ${esc(o.order_no)}</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#111;max-width:760px;margin:30px auto;padding:0 20px}h1{font-family:Georgia,serif;letter-spacing:.3em;font-weight:400}table{width:100%;border-collapse:collapse;margin:16px 0}td,th{border-bottom:1px solid #ddd;padding:8px;text-align:left}.r{text-align:right}</style>
      <h1>ZHAM</h1><p><strong>Invoice for order ${esc(o.order_no)}</strong><br>${Z.date(o.created_at)}</p><p><strong>Bill to</strong><br>${esc(o.customer_name)}<br>${esc(o.phone)}<br>${esc(o.address)}, ${esc(o.city)}</p>
      <table><tr><th>Item</th><th>Option</th><th>Qty</th><th class="r">Amount</th></tr>${o.order_items.map(i => `<tr><td>${esc(i.title)}<br><small>${esc(i.sku)}</small></td><td>${esc([i.color, i.size].filter(Boolean).join(' / '))}</td><td>${i.qty}</td><td class="r">${money(i.unit_price * i.qty)}</td></tr>`).join('')}
      <tr><td colspan="3">Subtotal</td><td class="r">${money(o.subtotal)}</td></tr><tr><td colspan="3">Delivery</td><td class="r">${money(o.delivery_fee)}</td></tr>${o.discount ? `<tr><td colspan="3">Discount</td><td class="r">−${money(o.discount)}</td></tr>` : ''}<tr><th colspan="3">Total</th><th class="r">${money(o.total)}</th></tr></table>
      <p>Payment: ${esc((s.payment_methods[o.payment_method] || {}).label || o.payment_method)} — ${esc(API.PAY_STATUS[o.payment_status])}</p><p>WhatsApp: +${esc(s.store.whatsapp)}</p><script>print()<\/script>`);
    w.document.close();
  }

  /* ---------- PAYMENT VERIFICATION ---------- */
  S.payments = async () => {
    const tab = S._pt || 'pending';
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Payment Verification</h1><p>Open your Easypaisa / JazzCash app, find the transaction, check the amount, then approve. Never approve from the screenshot alone.</p></div></div>
      <div class="chips" style="margin-bottom:18px">${['pending', 'approved', 'rejected'].map(k => `<button class="chip" data-pt="${k}" aria-pressed="${k === tab}">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div><div data-plist><p class="loading">Loading…</p></div>`;
    view().querySelector('.chips').onclick = (e) => { const b = e.target.closest('[data-pt]'); if (b) { S._pt = b.dataset.pt; S.payments(); } };
    const rows = await A.payments(tab); const urls = await Promise.all(rows.map(p => A.proofUrl(p.proof_path).catch(() => '')));
    $('[data-plist]').innerHTML = rows.length ? `<div class="pgrid">${rows.map((p, i) => `<div class="pay-card"><div style="display:flex;justify-content:space-between;gap:8px"><strong>${esc(p.orders.order_no)}</strong>${badge(p.status)}</div>
        <p style="margin:8px 0">${esc(p.orders.customer_name)} · ${esc(p.orders.phone)}</p><p class="amount" style="font-size:1.5rem;margin:0">${money(p.amount)}</p>
        <p class="small">${esc((p.method || '').toUpperCase())} · Transaction ID <strong>${esc(p.txn_id)}</strong><br><span class="muted">${Z.date(p.created_at)}</span>${p.review_note ? '<br>Note: ' + esc(p.review_note) : ''}</p>
        ${urls[i] ? (/\.pdf$/i.test(p.proof_path) ? `<a class="link" href="${urls[i]}" target="_blank" rel="noopener">Open PDF proof</a>` : `<a href="${urls[i]}" target="_blank" rel="noopener"><img src="${urls[i]}" alt="Payment proof for ${esc(p.orders.order_no)}" style="max-height:260px;border:1px solid var(--line)"></a>`) : '<p class="small muted">No preview available</p>'}
        ${p.status === 'pending' ? `<div style="margin-top:12px"><input placeholder="Note (required to reject)" data-pnote="${p.id}" style="min-height:38px;margin-bottom:8px"><button class="btn sm" data-approve="${p.id}">Approve — money received</button> <button class="btn sm ghost" data-reject="${p.id}">Reject</button></div>` : ''}
        <p style="margin-top:10px"><button class="link small" style="background:none;border:0;padding:0" data-order-no="${esc(p.order_id)}">Open order</button></p></div>`).join('')}</div>`
      : `<div class="empty"><h3>No ${tab} payments</h3><p class="muted">${tab === 'pending' ? 'When customers submit a transaction ID it appears here.' : ''}</p></div>`;
    $('[data-plist]').onclick = async (e) => {
      const o = e.target.closest('[data-order-no]'); if (o) return openOrder(o.dataset.orderNo, S.payments);
      const ap = e.target.closest('[data-approve]'), rj = e.target.closest('[data-reject]'); if (!ap && !rj) return; const pid = (ap || rj).dataset.approve || (ap || rj).dataset.reject;
      const note = $(`[data-pnote="${pid}"]`).value.trim();
      if (rj && !note) return Z.toast('Write a short reason, e.g. “Transaction not found”');
      if (ap && !confirm('Approve only after you have seen this exact amount and transaction ID in your wallet account. Approve?')) return;
      try { await A.reviewPayment(pid, !!ap, note); Z.toast(ap ? 'Payment approved — order confirmed' : 'Payment rejected'); refreshCounts(); S.payments(); } catch (err) { Z.toast(Z.errMsg(err)); }
    };
  };

  /* ---------- PRODUCTS ---------- */
  S.products = async () => {
    const rows = await A.products();
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Products</h1><p>${rows.length} products · ${rows.filter(p => p.is_demo).length} demo</p></div><span><button class="btn sm gold" data-quick>＋ Quick post</button> <button class="btn sm ghost" data-new>Add product (all options)</button>${rows.some(p => p.is_demo) ? ' <button class="btn sm ghost" data-del-demo>Delete all demo products</button>' : ''}</span></div>
      <input type="search" data-pq placeholder="Search by name or SKU" aria-label="Search products" style="max-width:360px;margin-bottom:16px"><div class="scroll-x"><table class="tbl" data-ptable></table></div>`;
    const draw = (q = '') => { const r = rows.filter(p => (p.title + p.sku).toLowerCase().includes(q.toLowerCase()));
      $('[data-ptable]').innerHTML = `<tr><th></th><th>Product</th><th>SKU</th><th>Price</th><th>Stock</th><th>Flags</th><th></th></tr>` + r.map(p => `<tr><td><img src="${Z.img(p.images[0])}" alt="" style="width:48px;aspect-ratio:4/5;object-fit:cover;background:var(--ivory)"></td><td>${esc(p.title)}${p.is_demo ? ' <span class="tag demo">Demo</span>' : ''}${p.active === false ? ' <span class="badge">Hidden</span>' : ''}<br><span class="small muted">${esc(p.category_name || p.category || '')} · ${p.gender}</span></td><td>${esc(p.sku)}</td><td>${p.sale_price ? `${money(p.sale_price)} <s class="muted">${money(p.price)}</s>` : money(p.price)}</td><td>${Z.stockOf(p)}</td><td class="small">${[p.is_featured && 'Featured', p.is_new && 'New', p.is_bestseller && 'Best seller'].filter(Boolean).join(', ')}</td><td><button class="btn sm ghost" data-edit="${p.id}">Edit</button></td></tr>`).join(''); };
    draw(); $('[data-pq]').oninput = (e) => draw(e.target.value);
    $('[data-new]').onclick = () => productForm(null); $('[data-quick]').onclick = () => quickPost();
    view().onclick = async (e) => { const b = e.target.closest('[data-edit]'); if (b) productForm(rows.find(p => p.id === b.dataset.edit));
      if (e.target.closest('[data-del-demo]') && confirm('Delete all demo products? Orders that used them keep their saved details.')) { for (const p of rows.filter(x => x.is_demo)) await A.deleteProduct(p.id); S.products(); } };
  };
  async function productForm(p) {
    const cats = await A.categories(); const isNew = !p;
    p = p || { title: '', sku: '', slug: '', type: 'watches', category: '', gender: 'men', price: '', sale_price: '', description: '', specs: {}, size_chart: null, images: [], videos: [], is_featured: false, is_new: true, is_bestseller: false, active: true, variants: [] };
    const vars = (p.variants || []).map(v => ({ ...v }));
    const specsTxt = Object.entries(p.specs || {}).map(([k, v]) => `${k}: ${v}`).join('\n');
    const chartTxt = p.size_chart ? [p.size_chart.columns.join(', '), ...p.size_chart.rows.map(r => r.join(', '))].join('\n') : '';
    const m = modal(`<h2>${isNew ? 'Add product' : 'Edit product'}</h2><form data-pform novalidate>
      <div class="field"><label for="pt">Product title</label><input id="pt" name="title" value="${esc(p.title)}" required maxlength="140"></div>
      <div class="grid-2"><div class="field"><label for="psku">SKU / product ID</label><input id="psku" name="sku" value="${esc(p.sku)}" required placeholder="ZW-201"></div><div class="field"><label for="pslug">URL name</label><input id="pslug" name="slug" value="${esc(p.slug)}" required placeholder="classic-steel-watch"></div></div>
      <div class="grid-2"><div class="field"><label for="ptype">Type</label><select id="ptype" name="type"><option value="watches" ${p.type === 'watches' ? 'selected' : ''}>Watch</option><option value="clothing" ${p.type === 'clothing' ? 'selected' : ''}>Clothing</option></select></div>
        <div class="field"><label for="pcat">Category</label><select id="pcat" name="category">${cats.map(c => `<option value="${c.slug}" ${c.slug === p.category ? 'selected' : ''}>${esc(c.name)} (${c.type})</option>`).join('')}</select></div></div>
      <div class="grid-2"><div class="field"><label for="pg">For</label><select id="pg" name="gender">${[['men', 'Men'], ['women', 'Women'], ['unisex', 'Men & women']].map(([v, l]) => `<option value="${v}" ${p.gender === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="grid-2"><div class="field"><label for="pp">Regular price (Rs)</label><input id="pp" name="price" type="number" min="1" value="${p.price}" required></div><div class="field"><label for="psp">Sale price (Rs)</label><input id="psp" name="sale_price" type="number" min="1" value="${p.sale_price || ''}" placeholder="optional"></div></div></div>
      <div class="field"><label for="pd">Description</label><textarea id="pd" name="description" maxlength="5000">${esc(p.description)}</textarea></div>
      <div class="grid-2"><div class="field"><label for="psp2">Specifications — one per line, “Name: value”. Use only verified details.</label><textarea id="psp2" name="specs" placeholder="Case: 42 mm stainless steel&#10;Movement: Quartz">${esc(specsTxt)}</textarea></div>
        <div class="field"><label for="psc">Size chart (clothing) — first line = column names, comma separated</label><textarea id="psc" name="size_chart" placeholder="Size, Chest (in), Length (in)&#10;S, 38, 27&#10;M, 40, 28">${esc(chartTxt)}</textarea></div></div>
      <h3>Images & videos</h3><div data-media class="media-row"></div>
      <div class="grid-2"><div class="field"><label for="pimg">Upload images or videos (JPG, PNG, WebP, MP4)</label><input id="pimg" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"></div><div class="field"><label for="purl">…or add an image/video link</label><div style="display:flex;gap:8px"><input id="purl" type="url" placeholder="https://"><button type="button" class="btn sm ghost" data-addurl>Add</button></div></div></div>
      <h3>Colours, sizes & stock</h3><p class="small muted">Each row is one sellable option with its own stock. Watches usually have one row per colour with no size.</p>
      <div class="scroll-x"><table class="tbl" data-vtable></table></div><button type="button" class="btn sm ghost" data-addv style="margin:8px 0 18px">Add option</button>
      <div class="chips" style="margin-bottom:16px">${[['is_featured', 'Featured'], ['is_new', 'New arrival'], ['is_bestseller', 'Best seller'], ['active', 'Visible in store']].map(([k, l]) => `<label class="opt"><input type="checkbox" name="${k}" ${p[k] !== false && p[k] ? 'checked' : ''}> ${l}</label>`).join(' ')}</div>
      <p class="form-msg" data-pmsg></p><button class="btn">Save product</button> ${!isNew ? '<button type="button" class="btn ghost" data-pdel>Delete product</button>' : ''}</form>`);
    const el = m.el; const f = el.querySelector('[data-pform]'); const media = [...p.images.map(src => ({ src, type: 'img' })), ...(p.videos || []).map(src => ({ src, type: 'video' }))];
    const drawMedia = () => { el.querySelector('[data-media]').innerHTML = media.map((x, i) => `<div class="mthumb">${x.type === 'video' ? '<span>Video</span>' : `<img src="${Z.img(x.src)}" alt="">`}<button type="button" data-mrm="${i}" aria-label="Remove">✕</button>${i ? `<button type="button" data-mfirst="${i}" class="small">Make main</button>` : '<span class="small">Main</span>'}</div>`).join('') || '<p class="small muted">No images yet.</p>'; };
    const drawVars = () => { el.querySelector('[data-vtable]').innerHTML = `<tr><th>Colour</th><th>Size</th><th>Variant SKU</th><th>Stock</th><th>${isNew ? '' : 'Add / remove'}</th><th></th></tr>` + vars.map((v, i) => `<tr><td><input data-v="${i}" data-k="color" value="${esc(v.color)}" style="min-height:38px"></td><td><input data-v="${i}" data-k="size" value="${esc(v.size)}" style="min-height:38px;width:80px"></td><td><input data-v="${i}" data-k="sku" value="${esc(v.sku)}" style="min-height:38px"></td><td>${v.id && !v._new ? v.stock : `<input data-v="${i}" data-k="stock" type="number" min="0" value="${v.stock || 0}" style="min-height:38px;width:80px">`}</td><td>${v.id && !v._new ? `<input data-v="${i}" data-k="stockDelta" type="number" value="${v.stockDelta || ''}" placeholder="+/-" style="min-height:38px;width:80px">` : ''}</td><td><button type="button" class="btn sm ghost" data-vrm="${i}">Remove</button></td></tr>`).join(''); };
    if (!vars.length) vars.push({ color: '', size: '', sku: '', stock: 0, _new: true });
    drawMedia(); drawVars();
    f.title.oninput = () => { if (isNew) f.slug.value = f.title.value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90); };
    el.addEventListener('input', (e) => { const t = e.target; if (t.dataset.v !== undefined) vars[+t.dataset.v][t.dataset.k] = ['stock', 'stockDelta'].includes(t.dataset.k) ? parseInt(t.value || 0) : t.value; });
    el.addEventListener('click', async (e) => { const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.mrm) { media.splice(+t.dataset.mrm, 1); drawMedia(); }
      if (t.dataset.mfirst) { const [x] = media.splice(+t.dataset.mfirst, 1); media.unshift(x); drawMedia(); }
      if (t.hasAttribute('data-addurl')) { const u = el.querySelector('#purl').value.trim(); if (/^https:\/\//.test(u)) { media.push({ src: u, type: /\.(mp4|webm)(\?|$)/i.test(u) ? 'video' : 'img' }); el.querySelector('#purl').value = ''; drawMedia(); } else Z.toast('Enter a link starting with https://'); }
      if (t.hasAttribute('data-addv')) { vars.push({ color: vars[0] ? vars[0].color : '', size: '', sku: f.sku.value ? f.sku.value + '-' + (vars.length + 1) : '', stock: 0, _new: true }); drawVars(); }
      if (t.dataset.vrm) { vars.splice(+t.dataset.vrm, 1); drawVars(); }
      if (t.hasAttribute('data-pdel') && confirm('Delete this product permanently? (To hide it temporarily, untick “Visible in store” instead.)')) { await A.deleteProduct(p.id); m.close(); S.products(); }
    });
    el.querySelector('#pimg').onchange = async (e) => { for (const file of e.target.files) { if (file.size > 50 * 1024 * 1024) { Z.toast(file.name + ' is larger than 50 MB'); continue; } try { Z.toast('Uploading ' + file.name + '…'); const url = await A.uploadMedia(await shrink(file)); media.push({ src: url, type: file.type.startsWith('video') ? 'video' : 'img' }); drawMedia(); } catch (err) { Z.toast(Z.errMsg(err)); } } e.target.value = ''; };
    f.onsubmit = async (e) => { e.preventDefault(); const msg = el.querySelector('[data-pmsg]');
      const specs = {}; f.specs.value.split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) specs[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
      let chart = null; const cl = f.size_chart.value.trim().split('\n').map(l => l.split(',').map(x => x.trim())).filter(r => r.join('')); if (cl.length > 1) chart = { columns: cl[0], rows: cl.slice(1) };
      const price = parseInt(f.price.value), sale = f.sale_price.value ? parseInt(f.sale_price.value) : null;
      if (!f.title.value.trim()) return say(msg, 'Enter a product title.'); if (!(price > 0)) return say(msg, 'Enter the regular price.'); if (sale && sale >= price) return say(msg, 'Sale price must be lower than the regular price.');
      if (!media.some(x => x.type === 'img')) return say(msg, 'Add at least one image.');
      const vv = vars.filter(v => v.sku || v.color || v.size); if (!vv.length) return say(msg, 'Add at least one colour/size option.');
      for (const v of vv) { if (!/^[A-Za-z0-9-]{3,60}$/.test(v.sku || '')) return say(msg, 'Each option needs a SKU (letters, numbers, dashes), e.g. ZW-201-BLK.'); }
      const keys = vv.map(v => v.color + '|' + v.size); if (new Set(keys).size !== keys.length) return say(msg, 'Two options have the same colour and size.');
      const btn = f.querySelector('button.btn:not(.ghost)'); Z.busy(btn, true, 'Saving…');
      try { await A.saveProduct({ ...p, title: f.title.value.trim(), sku: f.sku.value.trim(), slug: f.slug.value.trim(), type: f.type.value, category: f.category.value, gender: f.gender.value, price, sale_price: sale, description: f.description.value.trim(), specs, size_chart: chart,
          images: media.filter(x => x.type === 'img').map(x => x.src), videos: media.filter(x => x.type === 'video').map(x => x.src), is_featured: f.is_featured.checked, is_new: f.is_new.checked, is_bestseller: f.is_bestseller.checked, active: f.active.checked, is_demo: isNew ? false : p.is_demo },
          vv.map(v => ({ id: v._new ? null : v.id, sku: v.sku.trim(), color: (v.color || '').trim(), size: (v.size || '').trim(), stock: v.stock || 0, stockDelta: v.stockDelta || 0, low_stock_at: v.low_stock_at })));
        Z.toast('Product saved'); m.close(); S.products(); } catch (err) { Z.busy(btn, false); say(msg, Z.errMsg(err)); } };
  }

  /* ---------- QUICK POST: add a product like a social-media post (photos + a few lines), no files, no SKU/slug typing ---------- */
  async function quickPost() {
    const [cats, prods] = await Promise.all([A.categories(), A.products()]);
    const existing = prods.map(p => ({ sku: p.sku, slug: p.slug })); // copy: never push into the real list
    const photos = []; let pending = 0;
    const slugify = (t) => String(t).normalize('NFKD').replace(/[^\x00-\x7F]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
    const list = (v) => String(v || '').split(/[,،\n]/).map(x => x.trim()).filter(Boolean);
    const form = () => `<h2>Quick post</h2>
      <p class="small muted" style="margin-top:-4px">Add a product like a post: photos, a few lines, then Post. Use only your own photos and products that do not show another brand’s name or logo.</p>
      <form class="qform" data-qform novalidate>
        <div class="field"><label>1. Photos <span class="muted">(the first one is the main photo)</span></label>
          <div class="media-row" data-qthumbs></div>
          <input class="qfile" id="qimg" type="file" multiple accept="image/jpeg,image/png,image/webp"><label class="qadd" for="qimg">＋ Tap to add photos</label></div>
        <div class="field"><label id="qtl">2. What is it?</label><div class="seg" role="radiogroup" aria-labelledby="qtl">
          <input type="radio" name="type" id="qt1" value="watches" checked><label for="qt1">Watch</label><input type="radio" name="type" id="qt2" value="clothing"><label for="qt2">Clothing</label></div></div>
        <div class="field"><label id="qgl">3. Who is it for?</label><div class="seg" role="radiogroup" aria-labelledby="qgl">
          <input type="radio" name="gender" id="qg1" value="men" checked><label for="qg1">Men</label><input type="radio" name="gender" id="qg2" value="women"><label for="qg2">Women</label><input type="radio" name="gender" id="qg3" value="unisex"><label for="qg3">Both</label></div></div>
        <div class="field"><label for="qname">4. Name</label><input id="qname" name="title" maxlength="140" placeholder="e.g. Classic Steel Watch" autocomplete="off"></div>
        <div class="grid-2"><div class="field"><label for="qprice">5. Price (Rs)</label><input id="qprice" name="price" type="number" inputmode="numeric" min="1" placeholder="5000"></div>
          <div class="field"><label for="qsale">Sale price (Rs) <span class="muted">optional</span></label><input id="qsale" name="sale_price" type="number" inputmode="numeric" min="1" placeholder="3499"></div></div>
        <div class="field"><label for="qcol">6. Colours <span class="muted">(separate with commas; leave empty if only one)</span></label><input id="qcol" name="colors" placeholder="Silver, Black" autocomplete="off"></div>
        <div class="field" data-qsizes hidden><label for="qsz">Sizes <span class="muted">(separate with commas)</span></label><input id="qsz" name="sizes" placeholder="S, M, L, XL" autocomplete="off"></div>
        <div class="field"><label for="qstock">7. How many do you have? <span class="muted">(for each colour / size)</span></label><input id="qstock" name="stock" type="number" inputmode="numeric" min="0" value="5"></div>
        <div class="field"><label for="qdesc">8. Description <span class="muted">(a few lines — write only what is true)</span></label><textarea id="qdesc" name="description" maxlength="5000" rows="4" placeholder="e.g. Stainless steel case with a steel bracelet. Quartz movement."></textarea></div>
        <div class="field"><label id="qll">9. Show it as</label><div class="qchips" role="group" aria-labelledby="qll">
          <label class="qopt"><input type="checkbox" name="is_new" checked> New arrival</label><label class="qopt"><input type="checkbox" name="is_featured"> Featured (home page strip)</label><label class="qopt"><input type="checkbox" name="is_bestseller"> Best seller</label></div></div>
        <p class="form-msg" data-qmsg role="status"></p>
        <button class="btn gold" data-qpost>Post product</button></form>`;
    const m = modal(form()); const el = m.el;
    const f = () => el.querySelector('[data-qform]');
    const drawThumbs = () => { el.querySelector('[data-qthumbs]').innerHTML = photos.map((src, i) => `<div class="mthumb"><img src="${Z.img(src)}" alt="Photo ${i + 1}"><button type="button" data-qrm="${i}" aria-label="Remove photo ${i + 1}">✕</button>${i ? `<button type="button" data-qfirst="${i}" class="small">Make main</button>` : '<span class="small">Main</span>'}</div>`).join(''); };
    const wire = () => {
      drawThumbs();
      f().addEventListener('change', async (e) => { const t = e.target;
        if (t.name === 'type') el.querySelector('[data-qsizes]').hidden = t.value !== 'clothing';
        if (t.id !== 'qimg') return;
        const files = [...t.files]; t.value = '';
        for (const file of files) { if (photos.length + pending >= 8) { Z.toast('You can add up to 8 photos'); break; }
          pending++; const b = el.querySelector('[data-qpost]'); if (b) b.disabled = true;
          try { Z.toast('Preparing ' + file.name + '…'); photos.push(await A.uploadMedia(await shrink(file))); drawThumbs(); }
          catch (err) { Z.toast(Z.errMsg(err)); }
          pending--; if (!pending && b) b.disabled = false; } });
      el.querySelector('[data-qthumbs]').addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.qrm) photos.splice(+t.dataset.qrm, 1); if (t.dataset.qfirst) { const [x] = photos.splice(+t.dataset.qfirst, 1); photos.unshift(x); } drawThumbs(); });
      f().onsubmit = async (e) => { e.preventDefault(); const msg = el.querySelector('[data-qmsg]'); const q = f();
        const title = q.title.value.trim(), price = parseInt(q.price.value), sale = q.sale_price.value ? parseInt(q.sale_price.value) : null, type = q.type.value, gender = q.gender.value;
        const stock = q.stock.value === '' ? 5 : parseInt(q.stock.value);
        if (pending) return say(msg, 'Please wait, photos are still uploading.');
        if (!photos.length) return say(msg, 'Add at least one photo.');
        if (!title) return say(msg, 'Write the product name.');
        if (!(price > 0)) return say(msg, 'Write the price, e.g. 5000.');
        if (sale && sale >= price) return say(msg, 'The sale price must be lower than the price.');
        if (!(stock >= 0)) return say(msg, 'Write how many you have (0 or more).');
        const colours = list(q.colors.value), sizes = type === 'clothing' ? list(q.sizes.value) : [];
        const nums = existing.map(p => /^ZH-(\d+)$/.exec(p.sku || '')).filter(Boolean).map(x => +x[1]); const n = (nums.length ? Math.max(...nums) : 0) + 1; const sku = 'ZH-' + String(n).padStart(3, '0');
        let slug = slugify(title) || 'product-' + n; if (slug.length < 3) slug += '-' + n; if (existing.some(p => p.slug === slug)) slug += '-' + n;
        const want = type === 'watches' ? (gender === 'women' ? 'womens-watches' : gender === 'men' ? 'mens-watches' : 'classic-watches') : 'casual-wear';
        const cat = cats.find(c => c.slug === want) || cats.find(c => c.type === type) || cats[0];
        const vars = []; (colours.length ? colours : ['']).forEach(c => (sizes.length ? sizes : ['']).forEach(z => vars.push({ id: null, sku: `${sku}-${vars.length + 1}`, color: c, size: z, stock, stockDelta: 0 })));
        const btn = q.querySelector('[data-qpost]'); Z.busy(btn, true, 'Posting…');
        try {
          await A.saveProduct({ title, sku, slug, type, category: cat ? cat.slug : '', gender, price, sale_price: sale, description: q.description.value.trim(), specs: {}, size_chart: null,
            images: photos.slice(), videos: [], is_featured: q.is_featured.checked, is_new: q.is_new.checked, is_bestseller: q.is_bestseller.checked, active: true, is_demo: false }, vars);
          existing.push({ sku, slug }); S.products();
          el.innerHTML = `<button class="icon-btn x" aria-label="Close">✕</button><h2>Posted ✓</h2><p><strong>${esc(title)}</strong> is now in your store with ${photos.length} photo${photos.length === 1 ? '' : 's'}.</p>
            <p><a class="btn sm" href="${Z.url('product/?p=' + slug)}" target="_blank" rel="noopener">View on the site</a></p><p><button class="btn gold" data-qagain>Post another</button> <button class="btn ghost" data-qdone>Done</button></p>`;
          el.querySelector('.x').onclick = m.close; el.querySelector('[data-qdone]').onclick = m.close;
          el.querySelector('[data-qagain]').onclick = () => { photos.length = 0; el.innerHTML = `<button class="icon-btn x" aria-label="Close">✕</button>` + form(); el.querySelector('.x').onclick = m.close; wire(); };
        } catch (err) { Z.busy(btn, false); say(msg, Z.errMsg(err)); } };
    };
    wire();
  }

  /* ---------- INVENTORY ---------- */
  S.inventory = async () => {
    const [prods, log] = await Promise.all([A.products(), A.inventoryLog()]);
    const rows = prods.flatMap(p => p.variants.map(v => ({ p, v }))).sort((a, b) => a.v.stock - b.v.stock);
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Inventory</h1><p>Stock is reserved when an order is placed and returned if the order is cancelled.</p></div></div>
      <div class="scroll-x"><table class="tbl"><tr><th>Product</th><th>Option</th><th>SKU</th><th>Stock</th><th>Adjust (+ received / − damaged)</th></tr>${rows.map(({ p, v }) => `<tr><td>${esc(p.title)}</td><td>${esc([v.color, v.size].filter(Boolean).join(' / '))}</td><td>${esc(v.sku)}</td><td>${v.stock <= 0 ? '<span class="badge bad">Out of stock</span>' : v.stock <= (v.low_stock_at ?? 3) ? `<span class="badge warn">${v.stock} low</span>` : v.stock}</td>
        <td><form data-adj="${v.id}" style="display:flex;gap:6px"><input name="change" type="number" required style="width:80px;min-height:36px" aria-label="Change"><input name="reason" placeholder="Reason" style="min-height:36px" aria-label="Reason"><button class="btn sm">Save</button></form></td></tr>`).join('')}</table></div>
      <h2 style="font-size:1.4rem;margin-top:36px">Stock history</h2><div class="scroll-x"><table class="tbl"><tr><th>Date</th><th>SKU</th><th>Change</th><th>Stock after</th><th>Reason</th></tr>${log.map(l => `<tr><td>${Z.date(l.created_at)}</td><td>${esc(l.variants ? l.variants.sku : '')}</td><td>${l.change > 0 ? '+' : ''}${l.change}</td><td>${l.stock_after}</td><td>${esc(l.reason)}</td></tr>`).join('') || '<tr><td colspan="5">No stock changes yet</td></tr>'}</table></div>`;
    view().onsubmit = async (e) => { const f = e.target.closest('[data-adj]'); if (!f) return; e.preventDefault(); const n = parseInt(f.change.value); if (!n) return; try { await A.adjustStock(f.dataset.adj, n, f.reason.value || (n > 0 ? 'Stock received' : 'Stock removed')); Z.toast('Stock updated'); S.inventory(); } catch (err) { Z.toast(Z.errMsg(err)); } };
  };

  /* ---------- CATEGORIES ---------- */
  S.categories = async () => {
    const rows = await A.categories();
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Categories</h1></div></div>
      <div class="scroll-x"><table class="tbl"><tr><th>Name</th><th>URL name</th><th>Type</th><th>Order</th><th>Visible</th><th></th></tr>${rows.map(c => `<tr><td><input data-c="${c.id}" name="name" value="${esc(c.name)}" style="min-height:36px"></td><td>${esc(c.slug)}</td><td>${c.type}</td><td><input data-c="${c.id}" name="sort" type="number" value="${c.sort}" style="width:70px;min-height:36px"></td><td><input type="checkbox" data-c="${c.id}" name="active" ${c.active ? 'checked' : ''}></td><td><button class="btn sm ghost" data-csave="${c.id}">Save</button></td></tr>`).join('')}</table></div>
      <form class="pay-card" data-cnew style="max-width:620px;margin-top:24px"><h2 style="font-size:1.2rem">Add category</h2><div class="grid-2"><div class="field"><label for="cn">Name</label><input id="cn" name="name" required></div><div class="field"><label for="cs">URL name</label><input id="cs" name="slug" required placeholder="smart-watches"></div></div><div class="field"><label for="ct">Type</label><select id="ct" name="type"><option value="watches">Watches</option><option value="clothing">Clothing</option></select></div><button class="btn">Add category</button><p class="form-msg"></p></form>`;
    view().onclick = async (e) => { const b = e.target.closest('[data-csave]'); if (!b) return; const id = +b.dataset.csave; const c = rows.find(x => x.id === id); const g = (n) => $(`[data-c="${id}"][name="${n}"]`);
      try { await A.saveCategory({ ...c, name: g('name').value, sort: +g('sort').value, active: g('active').checked }); Z.toast('Category saved'); } catch (err) { Z.toast(Z.errMsg(err)); } };
    $('[data-cnew]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { await A.saveCategory({ name: f.name.value.trim(), slug: f.slug.value.trim(), type: f.type.value }); S.categories(); } catch (err) { say(f.querySelector('.form-msg'), Z.errMsg(err)); } };
  };

  /* ---------- COUPONS ---------- */
  S.coupons = async () => {
    const [rows, cats] = await Promise.all([A.coupons(), A.categories()]);
    const desc = (c) => c.kind === 'percent' ? `${c.value}% off` : c.kind === 'fixed' ? `${money(c.value)} off` : 'Free delivery';
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Coupons & promotions</h1><p>Coupon rules are checked by the server at checkout.</p></div></div>
      <div class="scroll-x"><table class="tbl"><tr><th>Code</th><th>Offer</th><th>Rules</th><th>Used</th><th>Status</th><th></th></tr>${rows.map(c => `<tr><td><strong>${esc(c.code)}</strong></td><td>${desc(c)}</td><td class="small">${[c.min_order ? 'Min ' + money(c.min_order) : '', c.first_order_only ? 'First order only' : '', c.category_id ? 'Category: ' + esc((cats.find(x => x.id === c.category_id) || {}).name || '') : '', c.expires_at ? 'Until ' + Z.date(c.expires_at, false) : ''].filter(Boolean).join(' · ') || '—'}</td><td>${c.used_count}${c.usage_limit != null ? ' / ' + c.usage_limit : ''}</td><td>${c.active ? 'Active' : 'Off'}</td><td><button class="btn sm ghost" data-ctoggle="${esc(c.code)}">${c.active ? 'Turn off' : 'Turn on'}</button> <button class="btn sm ghost" data-cdel="${esc(c.code)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6">No coupons yet</td></tr>'}</table></div>
      <form class="pay-card" data-cpn style="max-width:720px;margin-top:24px"><h2 style="font-size:1.2rem">Create coupon</h2>
        <div class="grid-2"><div class="field"><label for="cc">Code</label><input id="cc" name="code" required placeholder="EID20" style="text-transform:uppercase"></div><div class="field"><label for="ck">Type</label><select id="ck" name="kind"><option value="percent">Percentage discount</option><option value="fixed">Fixed amount (Rs)</option><option value="free_delivery">Free delivery</option></select></div></div>
        <div class="grid-2"><div class="field"><label for="cv">Value (% or Rs)</label><input id="cv" name="value" type="number" min="0" value="10"></div><div class="field"><label for="cm">Minimum order (Rs)</label><input id="cm" name="min_order" type="number" min="0" value="0"></div></div>
        <div class="grid-2"><div class="field"><label for="cst">Starts</label><input id="cst" name="starts_at" type="date"></div><div class="field"><label for="cex">Expires</label><input id="cex" name="expires_at" type="date"></div></div>
        <div class="grid-2"><div class="field"><label for="cul">Usage limit (empty = unlimited)</label><input id="cul" name="usage_limit" type="number" min="1"></div><div class="field"><label for="ccat">Only for category</label><select id="ccat" name="category_id"><option value="">All products</option>${cats.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div></div>
        <label class="check"><input type="checkbox" name="first_order_only"> First order only (checked by phone number)</label><br><button class="btn">Create coupon</button><p class="form-msg"></p></form>`;
    $('[data-cpn]').onsubmit = async (e) => { e.preventDefault(); const f = e.target;
      const c = { code: f.code.value.trim().toUpperCase(), kind: f.kind.value, value: parseInt(f.value.value || 0), min_order: parseInt(f.min_order.value || 0), first_order_only: f.first_order_only.checked, category_id: f.category_id.value ? +f.category_id.value : null,
        starts_at: f.starts_at.value ? new Date(f.starts_at.value + 'T00:00:00').toISOString() : null, expires_at: f.expires_at.value ? new Date(f.expires_at.value + 'T23:59:59').toISOString() : null, usage_limit: f.usage_limit.value ? +f.usage_limit.value : null, active: true };
      try { await A.saveCoupon(c, true); S.coupons(); } catch (err) { say(f.querySelector('.form-msg'), Z.errMsg(err)); } };
    view().onclick = async (e) => { const t = e.target.closest('[data-ctoggle],[data-cdel]'); if (!t) return;
      try { if (t.dataset.cdel) { if (confirm('Delete coupon ' + t.dataset.cdel + '?')) await A.deleteCoupon(t.dataset.cdel); } else { const c = rows.find(x => x.code === t.dataset.ctoggle); await A.saveCoupon({ ...c, active: !c.active }, false); } S.coupons(); } catch (err) { Z.toast(Z.errMsg(err)); } };
  };

  /* ---------- RETURNS ---------- */
  S.returns = async () => {
    const rows = await A.returns();
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Returns & exchanges</h1><p>Approving a request does not move money. Mark “Refunded” only after you have actually sent the refund.</p></div></div>
      ${rows.length ? rows.map(r => `<form class="pay-card" data-ret="${r.id}"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${esc(r.orders.order_no)} · ${esc(r.kind)}</strong>${badge(r.status)}</div><p>${esc(r.orders.customer_name)} · ${esc(r.orders.phone)} · ${money(r.orders.total)}<br><strong>${esc(r.reason)}</strong> — ${esc(r.details || '')}<br><span class="small muted">${Z.date(r.created_at)}</span></p>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><select name="status" style="width:auto">${['requested', 'approved', 'rejected', 'received', 'refunded', 'exchanged'].map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select><input name="note" value="${esc(r.admin_note || '')}" placeholder="Note" style="flex:1;min-width:180px"><button class="btn sm">Save</button> <a class="btn sm ghost" target="_blank" rel="noopener" href="${Z.waLink('92' + String(r.orders.phone).slice(1), 'Assalam o Alaikum, this is ZHAM about your ' + r.kind + ' request for order ' + r.orders.order_no + '.')}">WhatsApp</a></div></form>`).join('') : '<div class="empty"><h3>No return requests</h3></div>'}`;
    view().onsubmit = async (e) => { const f = e.target.closest('[data-ret]'); if (!f) return; e.preventDefault(); if (f.status.value === 'refunded' && !confirm('Confirm you have actually sent the refund?')) return; try { await A.updateReturn(f.dataset.ret, f.status.value, f.note.value); Z.toast('Saved'); S.returns(); } catch (err) { Z.toast(Z.errMsg(err)); } };
  };

  /* ---------- REVIEWS ---------- */
  S.reviews = async () => {
    const rows = await A.reviews();
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Reviews</h1><p>Only approved reviews appear on the website. Customers write them from their account.</p></div></div>
      ${rows.length ? rows.map(r => `<div class="pay-card"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>${esc(r.products ? r.products.title : '')}</strong>${r.approved ? '<span class="badge ok">Published</span>' : '<span class="badge warn">Waiting</span>'}</div><div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div><p>${esc(r.body)}</p><p class="small muted">${esc(r.name)} · ${Z.date(r.created_at)}</p><button class="btn sm" data-rv="${r.id}" data-on="${!r.approved}">${r.approved ? 'Unpublish' : 'Publish'}</button> <button class="btn sm ghost" data-rvdel="${r.id}">Delete</button></div>`).join('') : '<div class="empty"><h3>No reviews yet</h3></div>'}`;
    view().onclick = async (e) => { const a = e.target.closest('[data-rv]'), d = e.target.closest('[data-rvdel]'); if (a) { await A.setReview(a.dataset.rv, a.dataset.on === 'true'); S.reviews(); } if (d && confirm('Delete this review?')) { await A.deleteReview(d.dataset.rvdel); S.reviews(); } };
  };

  /* ---------- CUSTOMERS ---------- */
  S.customers = async () => {
    const [profiles, orders, news] = await Promise.all([A.customers(), A.orders({}), A.newsletter()]);
    const by = {}; orders.forEach(o => { const k = o.phone; by[k] = by[k] || { name: o.customer_name, phone: o.phone, email: o.email, city: o.city, orders: 0, paid: 0, last: o.created_at }; by[k].orders++; if (o.payment_status === 'approved') by[k].paid += o.total; if (o.created_at > by[k].last) by[k].last = o.created_at; });
    const list = Object.values(by).sort((a, b) => b.paid - a.paid);
    view().innerHTML = `<div class="sec-head"><div><h1 style="font-size:2rem;margin:0">Customers</h1><p>${list.length} customers who ordered · ${list.filter(c => c.orders > 1).length} repeat · ${profiles.length} registered accounts</p></div><span><button class="btn sm ghost" data-cx>Export customers</button> <button class="btn sm ghost" data-nx>Export newsletter (${news.length})</button></span></div>
      <div class="scroll-x"><table class="tbl"><tr><th>Name</th><th>Phone</th><th>City</th><th>Orders</th><th>Verified spend</th><th>Last order</th></tr>${list.map(c => `<tr><td>${esc(c.name)}${c.orders > 1 ? ' <span class="badge ok">Repeat</span>' : ''}</td><td>${esc(c.phone)}</td><td>${esc(c.city)}</td><td>${c.orders}</td><td>${money(c.paid)}</td><td>${Z.date(c.last, false)}</td></tr>`).join('') || '<tr><td colspan="6">No customers yet</td></tr>'}</table></div>
      <h2 style="font-size:1.4rem;margin-top:32px">Registered accounts</h2><div class="scroll-x"><table class="tbl"><tr><th>Name</th><th>Phone</th><th>Role</th><th>Joined</th></tr>${profiles.map(p => `<tr><td>${esc(p.full_name || '')}${p.email ? '<br><span class="small muted">' + esc(p.email) + '</span>' : ''}</td><td>${esc(p.phone || '')}</td><td>${esc(p.role)}</td><td>${Z.date(p.created_at, false)}</td></tr>`).join('')}</table></div>`;
    $('[data-cx]').onclick = () => csv([['Name', 'Phone', 'Email', 'City', 'Orders', 'Verified spend', 'Last order'], ...list.map(c => [c.name, c.phone, c.email, c.city, c.orders, c.paid, c.last])], 'zham-customers.csv');
    $('[data-nx]').onclick = () => csv([['Email', 'Subscribed'], ...news.map(n => [n.email, n.created_at])], 'zham-newsletter.csv');
  };

  /* ---------- HOMEPAGE & PAGES ---------- */
  S.content = async () => {
    const s = await API.settings(); const h = s.home; let H = { ...s.home }; const pg = s.pages || {};
    const hm = H.hama && typeof H.hama === 'object' ? H.hama : {};
    const PAGES = [['about', 'About ZHAM'], ['shipping', 'Shipping policy'], ['returns', 'Return & exchange policy'], ['privacy', 'Privacy policy'], ['terms', 'Terms & conditions']];
    view().innerHTML = `<h1 style="font-size:2rem">Homepage & pages</h1>
      <form class="pay-card" data-home><h2 style="font-size:1.2rem">Homepage</h2>
        <div class="field"><label for="ht">Hero headline</label><input id="ht" name="hero_title" value="${esc(h.hero_title)}" maxlength="80"></div>
        <div class="field"><label for="hs">Hero text</label><input id="hs" name="hero_subtitle" value="${esc(h.hero_subtitle)}" maxlength="160"></div>
        <div class="grid-2"><div class="field"><label for="hv">Promotional video (MP4 link or upload)</label><input id="hv" name="promo_video" value="${esc(h.promo_video)}" placeholder="https://…mp4"><input type="file" accept="video/mp4,video/webm" data-up="promo_video" style="margin-top:6px"></div>
          <div class="field"><label for="hp">Video cover image</label><input id="hp" name="promo_poster" value="${esc(h.promo_poster)}" placeholder="https://…jpg"><input type="file" accept="image/*" data-up="promo_poster" style="margin-top:6px"></div></div>
        <div class="field"><label class="check"><input type="checkbox" name="intro" ${h.intro === false ? '' : 'checked'}> Show the opening 3D animation (watch, then clothing) once for each visitor</label>
          <label class="check" style="margin-top:8px"><input type="checkbox" name="scene3d" ${h.scene3d === false ? '' : 'checked'}> Show the “Every part, in its place” 3D watch section on the homepage</label>
          <label class="check" style="margin-top:8px"><input type="checkbox" name="film" ${h.film === false ? '' : 'checked'}> Show the scroll film section (needs your video: scene.mp4)</label></div>
        <div class="grid-2"><div class="field"><label for="ft1">Film, first line</label><input id="ft1" name="film_t1" value="${esc(h.film_t1)}" maxlength="60" placeholder="Precise watches."><input name="film_s1" value="${esc(h.film_s1)}" maxlength="90" placeholder="Clear details and honest prices, piece by piece." style="margin-top:6px"></div>
          <div class="field"><label for="ft2">Film, second line</label><input id="ft2" name="film_t2" value="${esc(h.film_t2)}" maxlength="60" placeholder="Considered clothing."><input name="film_s2" value="${esc(h.film_s2)}" maxlength="90" placeholder="Chosen to go with them, for men and women." style="margin-top:6px"></div></div>
        <div class="field"><label for="fv">Film video link (optional, if it is not in the site folder)</label><input id="fv" name="film_video" value="${esc(h.film_video)}" placeholder="https://…mp4"><input type="file" accept="video/mp4,video/webm" data-up="film_video" style="margin-top:6px"></div>
        <div class="field"><label for="hi">Instagram handle</label><input id="hi" name="instagram_handle" value="${esc(h.instagram_handle)}" placeholder="zham.pk"></div>
        <button class="btn">Save homepage</button><p class="form-msg"></p><p class="small muted">The hero picture and product sections use your products marked Featured, New arrival, Best seller and Sale.</p></form>
      <form class="pay-card" data-slides novalidate><h2 style="font-size:1.2rem">Homepage slider</h2>
        <p class="small muted">The slider already shows the ZHAM watch and your best products by itself. Add your own pictures or videos here (up to 4). They appear after the first slide. Pictures are shrunk before they upload. Videos play silently on a loop and pause when the visitor scrolls away. Use a short MP4 (H.264, under 15 seconds, under 20 MB) so it plays on every phone.</p>
        <div data-slide-list></div>
        <p style="display:flex;gap:10px;flex-wrap:wrap;margin:0"><button type="button" class="btn ghost sm" data-slide-add>Add a slide</button><button class="btn sm">Save slider</button></p><p class="form-msg"></p></form>
      <form class="pay-card" data-hama novalidate><h2 style="font-size:1.2rem">HAMA shopping assistant</h2>
        <p class="small muted">HAMA is the chat helper at the bottom of every shop page. It answers from your real products, prices, stock, payment, delivery and return settings, plus the questions you add below. It follows fixed rules (it is not a language model), runs inside the visitor’s browser and costs nothing. When it cannot help, it sends the customer to your WhatsApp. Chats stay in the customer’s own browser; you cannot read them here.</p>
        <div class="field"><label class="check"><input type="checkbox" name="enabled" ${hm.enabled === false ? '' : 'checked'}> Show HAMA on the shop</label></div>
        <div class="field"><label for="hg">Welcome message (English)</label><textarea id="hg" name="greeting" maxlength="240" style="min-height:90px" placeholder="Leave empty to use the standard welcome">${esc(hm.greeting || '')}</textarea><span class="small muted">Urdu, Roman Urdu and Hindi visitors always get the standard welcome in their own language.</span></div>
        <div class="field"><label for="hu">Short line under the name (English)</label><input id="hu" name="subtitle" maxlength="80" value="${esc(hm.subtitle || '')}" placeholder="Your Personal AI Shopping Assistant."></div>
        <h3 style="font-size:1.05rem;margin:18px 0 4px">Your own questions and answers</h3>
        <p class="small muted">Add up to 12. When a customer asks something close to one of these questions, HAMA gives your answer first. Only write answers that are true today.</p>
        <div data-faq-list></div>
        <p style="display:flex;gap:10px;flex-wrap:wrap;margin:0"><button type="button" class="btn ghost sm" data-faq-add>Add a question</button><button class="btn sm">Save HAMA settings</button></p><p class="form-msg"></p></form>
      <form class="pay-card" data-pages><h2 style="font-size:1.2rem">Page text</h2><p class="small muted">Leave a box empty to keep the default text. Use “## ” at the start of a line for a heading and “- ” for bullet points.</p>
        ${PAGES.map(([k, l]) => `<div class="field"><label for="pg-${k}">${l}</label><textarea id="pg-${k}" name="${k}" style="min-height:140px">${esc(pg[k] || '')}</textarea></div>`).join('')}<button class="btn">Save pages</button><p class="form-msg"></p></form>`;
    view().addEventListener('change', async (e) => { const t = e.target; if (!t.dataset.up || !t.files[0]) return; try { Z.toast('Uploading…'); const url = await A.uploadMedia(await shrink(t.files[0], 2000)); view().querySelector(`[name="${t.dataset.up}"]`).value = url; Z.toast('Uploaded — press Save homepage'); } catch (err) { Z.toast(Z.errMsg(err)); } });
    $('[data-home]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { const next = { ...H, hero_title: f.hero_title.value, hero_subtitle: f.hero_subtitle.value, promo_video: f.promo_video.value.trim(), promo_poster: f.promo_poster.value.trim(), instagram_handle: f.instagram_handle.value.trim().replace(/^@/, ''), intro: f.intro.checked, scene3d: f.scene3d.checked, film: f.film.checked, film_t1: f.film_t1.value.trim(), film_s1: f.film_s1.value.trim(), film_t2: f.film_t2.value.trim(), film_s2: f.film_s2.value.trim(), film_video: f.film_video.value.trim() }; await A.saveSetting('home', next); H = next; say(f.querySelector('.form-msg'), 'Saved', true); } catch (err) { say(f.querySelector('.form-msg'), Z.errMsg(err)); } };
    /* ----- homepage slider editor ----- */
    const LINKS = [['watches/', 'Watches'], ['clothing/', 'Clothing'], ['men/', "Men's collection"], ['women/', "Women's collection"], ['shop/?filter=new', 'New arrivals'], ['shop/?filter=sale', 'Offers'], ['shop/', 'Shop all'], ['', 'No button'], ['*', 'Another link…']];
    const FOCUS = [['50% 15%', 'Top'], ['50% 50%', 'Middle'], ['50% 85%', 'Bottom']];
    const slides = (Array.isArray(H.slides) ? H.slides : []).slice(0, 4).map((c) => ({ kind: c.kind === 'video' ? 'video' : 'image', src: c.src || '', poster: c.poster || '', title: c.title || '', text: c.text || '', cta: c.cta || '', href: c.href || '', tone: c.tone === 'dark' ? 'dark' : 'light', focus: c.focus || '50% 50%' }));
    const sf = $('[data-slides]'), sl = sf.querySelector('[data-slide-list]'), smsg = sf.querySelector('.form-msg');
    const card = (c, i) => {
      const known = LINKS.some(([v]) => v !== '*' && v === c.href), sel = c._custom ? '*' : (known ? c.href : (c.href ? '*' : ''));
      const prev = !c.src ? '<span class="small muted">No file yet. Choose one below.</span>' : c.kind === 'video'
        ? `<video src="${esc(Z.img(c.src))}#t=0.1" muted playsinline preload="metadata" ${c.poster ? `poster="${esc(Z.img(c.poster))}"` : ''}></video>` : `<img src="${esc(Z.img(c.src))}" alt="">`;
      return `<fieldset class="slide-card" data-i="${i}"><legend>Slide ${i + 1}</legend><div class="slide-prev">${prev}</div>
        <div class="grid-2"><div class="field"><label for="sk${i}">Picture or video</label><select id="sk${i}" data-f="kind"><option value="image" ${c.kind === 'image' ? 'selected' : ''}>Picture</option><option value="video" ${c.kind === 'video' ? 'selected' : ''}>Video (MP4)</option></select></div>
          <div class="field"><label for="st${i}">Text colour</label><select id="st${i}" data-f="tone"><option value="light" ${c.tone === 'light' ? 'selected' : ''}>White (for dark pictures)</option><option value="dark" ${c.tone === 'dark' ? 'selected' : ''}>Black (for light pictures)</option></select></div></div>
        <div class="field"><label for="ss${i}">File link</label><input id="ss${i}" data-f="src" value="${esc(c.src)}" placeholder="https://… or upload below"><input type="file" accept="${c.kind === 'video' ? 'video/mp4,video/webm' : 'image/*'}" data-upf="src" aria-label="Upload file for slide ${i + 1}" style="margin-top:6px"></div>
        ${c.kind === 'video' ? `<div class="field"><label for="sp${i}">Video cover picture (optional)</label><input id="sp${i}" data-f="poster" value="${esc(c.poster)}" placeholder="https://…jpg"><input type="file" accept="image/*" data-upf="poster" aria-label="Upload cover picture for slide ${i + 1}" style="margin-top:6px"></div>` : ''}
        <div class="field"><label for="sh${i}">Headline (optional)</label><input id="sh${i}" data-f="title" value="${esc(c.title)}" maxlength="70"></div>
        <div class="field"><label for="sx${i}">Short text (optional)</label><input id="sx${i}" data-f="text" value="${esc(c.text)}" maxlength="140"></div>
        <div class="grid-2"><div class="field"><label for="sc${i}">Button text</label><input id="sc${i}" data-f="cta" value="${esc(c.cta)}" maxlength="24" placeholder="Shop now"></div>
          <div class="field"><label for="sl${i}">Button goes to</label><select id="sl${i}" data-f="hrefsel">${LINKS.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${l}</option>`).join('')}</select>
            <input data-f="href" value="${esc(c.href)}" placeholder="https://…" aria-label="Link for slide ${i + 1}" ${sel === '*' ? '' : 'hidden'} style="margin-top:6px"></div></div>
        <div class="field"><label for="sf${i}">Part of the picture to keep on a phone</label><select id="sf${i}" data-f="focus">${FOCUS.map(([v, l]) => `<option value="${v}" ${c.focus === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="slide-tools"><button type="button" class="btn ghost sm" data-mv="-1" ${i === 0 ? 'disabled' : ''}>Move up</button><button type="button" class="btn ghost sm" data-mv="1" ${i === slides.length - 1 ? 'disabled' : ''}>Move down</button><button type="button" class="btn ghost sm" data-rm>Remove</button></div></fieldset>`;
    };
    const paint = () => { sl.innerHTML = slides.length ? slides.map(card).join('') : '<p class="small muted">No slides of your own yet. The slider is showing the ZHAM watch and your products.</p>'; sf.querySelector('[data-slide-add]').hidden = slides.length >= 4; };
    paint();
    const idx = (el) => +el.closest('.slide-card').dataset.i;
    sf.addEventListener('input', (e) => { const f = e.target.dataset.f; if (!f || f === 'hrefsel') return; slides[idx(e.target)][f] = e.target.value; });
    sf.addEventListener('change', async (e) => {
      const t = e.target;
      if (t.dataset.f === 'kind') { slides[idx(t)].kind = t.value; paint(); return; }
      if (t.dataset.f === 'hrefsel') { const c = slides[idx(t)]; c._custom = t.value === '*'; if (!c._custom) c.href = t.value; else if (LINKS.some(([v]) => v && v !== '*' && v === c.href)) c.href = ''; if (!c.cta && c.href) c.cta = 'Shop now'; paint(); if (t.value === '*') sl.querySelector(`.slide-card[data-i="${slides.indexOf(c)}"] [data-f="href"]`).focus(); return; }
      if (t.dataset.f) { slides[idx(t)][t.dataset.f] = t.value; return; }
      if (t.dataset.upf && t.files[0]) { const c = slides[idx(t)], field = t.dataset.upf; try { Z.toast('Uploading…'); c[field] = await A.uploadMedia(await shrink(t.files[0], 2000)); paint(); Z.toast('Uploaded. Press Save slider.'); } catch (err) { say(smsg, Z.errMsg(err)); } }
    });
    sf.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-slide-add')) { if (slides.length < 4) { slides.push({ kind: 'image', src: '', poster: '', title: '', text: '', cta: '', href: '', tone: 'light', focus: '50% 50%' }); paint(); sl.lastElementChild.querySelector('[data-f="src"]').focus(); } return; }
      if (b.hasAttribute('data-rm')) { slides.splice(idx(b), 1); paint(); return; }
      if (b.dataset.mv) { const i = idx(b), j = i + +b.dataset.mv; if (j >= 0 && j < slides.length) { [slides[i], slides[j]] = [slides[j], slides[i]]; paint(); } }
    });
    sf.onsubmit = async (e) => {
      e.preventDefault();
      for (const [i, c] of slides.entries()) {
        if (!c.src.trim()) return say(smsg, `Slide ${i + 1} has no picture or video yet.`);
        if (c.href && !/^(https?:\/\/|[a-z0-9][a-z0-9\-\/?=&.]*$)/i.test(c.href.trim())) return say(smsg, `Slide ${i + 1}: the button link must start with https:// or be a page like watches/.`);
        if (/^javascript:/i.test(c.src.trim())) return say(smsg, `Slide ${i + 1}: that file link is not allowed.`);
      }
      const clean = slides.map((c) => ({ kind: c.kind, src: c.src.trim(), poster: c.kind === 'video' ? c.poster.trim() : '', title: c.title.trim(), text: c.text.trim(), cta: c.cta.trim(), href: c.href.trim(), tone: c.tone, focus: c.focus }));
      try { const next = { ...H, slides: clean }; await A.saveSetting('home', next); H = next; say(smsg, clean.length ? 'Saved. Open the homepage to see your slides.' : 'Saved. The slider now shows only the ZHAM watch and your products.', true); } catch (err) { say(smsg, Z.errMsg(err)); }
    };
    /* ----- HAMA assistant settings ----- */
    const hf = $('[data-hama]'), hl = hf.querySelector('[data-faq-list]'), hmsg = hf.querySelector('.form-msg');
    const faq = (Array.isArray(hm.faq) ? hm.faq : []).filter((x) => x && typeof x === 'object').slice(0, 12).map((x) => ({ q: String(x.q || ''), a: String(x.a || '') }));
    const faqCard = (c, i) => `<fieldset class="slide-card" data-i="${i}"><legend>Question ${i + 1}</legend>
      <div class="field"><label for="hq${i}">The customer asks</label><input id="hq${i}" data-f="q" value="${esc(c.q)}" maxlength="120" placeholder="Do you offer gift wrapping?"></div>
      <div class="field"><label for="ha${i}">HAMA answers</label><textarea id="ha${i}" data-f="a" maxlength="500" style="min-height:90px">${esc(c.a)}</textarea></div>
      <div class="slide-tools"><button type="button" class="btn ghost sm" data-rm>Remove</button></div></fieldset>`;
    const paintFaq = () => { hl.innerHTML = faq.length ? faq.map(faqCard).join('') : '<p class="small muted">No questions of your own yet. HAMA already answers about payment, delivery and returns from your store settings.</p>'; hf.querySelector('[data-faq-add]').hidden = faq.length >= 12; };
    paintFaq();
    const fi = (el) => +el.closest('.slide-card').dataset.i;
    hf.addEventListener('input', (e) => { const f = e.target.dataset.f; if (f && (f === 'q' || f === 'a')) faq[fi(e.target)][f] = e.target.value; });
    hf.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-faq-add')) { if (faq.length < 12) { faq.push({ q: '', a: '' }); paintFaq(); hl.lastElementChild.querySelector('[data-f="q"]').focus(); } return; }
      if (b.hasAttribute('data-rm')) { faq.splice(fi(b), 1); paintFaq(); }
    });
    hf.onsubmit = async (e) => {
      e.preventDefault();
      const clean = [];
      for (const [i, c] of faq.entries()) { const q = c.q.trim(), a = c.a.trim(); if (!q && !a) continue; if (!q || !a) return say(hmsg, `Question ${i + 1} needs both the question and the answer.`); clean.push({ q: q.slice(0, 120), a: a.slice(0, 500) }); }
      try { const next = { ...H, hama: { enabled: hf.enabled.checked, greeting: hf.greeting.value.trim().slice(0, 240), subtitle: hf.subtitle.value.trim().slice(0, 80), faq: clean } }; await A.saveSetting('home', next); H = next; say(hmsg, 'Saved. Visitors see it the next time they open the shop.', true); } catch (err) { say(hmsg, Z.errMsg(err)); }
    };
    $('[data-pages]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; const v = {}; PAGES.forEach(([k]) => v[k] = f[k].value); try { await A.saveSetting('pages', v); say(f.querySelector('.form-msg'), 'Saved', true); } catch (err) { say(f.querySelector('.form-msg'), Z.errMsg(err)); } };
  };

  /* ---------- SETTINGS ---------- */
  S.settings = async () => {
    const s = await API.settings(); const pm = s.payment_methods;
    view().innerHTML = `<h1 style="font-size:2rem">Store settings</h1><form data-set>
      <div class="pay-card"><h2 style="font-size:1.2rem">Store & WhatsApp</h2>
        <div class="grid-2"><div class="field"><label for="sw">WhatsApp number for orders (with country code)</label><input id="sw" name="whatsapp" value="${esc(s.store.whatsapp)}" placeholder="923043444895" required></div><div class="field"><label for="se">Support email (optional)</label><input id="se" name="email" type="email" value="${esc(s.store.email)}"></div></div>
        <div class="grid-2"><div class="field"><label for="sig">Instagram handle</label><input id="sig" name="instagram" value="${esc(s.store.instagram)}"></div><div class="field"><label for="sa">Announcement bar</label><input id="sa" name="announcement" value="${esc(s.store.announcement)}" maxlength="120"></div></div></div>
      <div class="pay-card"><h2 style="font-size:1.2rem">Payment methods (100% advance)</h2><p class="small muted">Cash on delivery is permanently off. Customers send money to these numbers and submit the transaction ID for you to verify.</p>
        ${Object.entries(pm).map(([k, m]) => `<fieldset style="border:1px solid var(--line);padding:14px;margin-bottom:12px"><legend>${esc(m.label)}</legend><label class="check"><input type="checkbox" name="${k}_enabled" ${m.enabled ? 'checked' : ''}> Show at checkout</label>
          <div class="grid-2" style="margin-top:10px"><div class="field"><label for="${k}n">Account number</label><input id="${k}n" name="${k}_number" value="${esc(m.number)}"></div><div class="field"><label for="${k}t">Account title (as shown in the app)</label><input id="${k}t" name="${k}_title" value="${esc(m.account_title)}" placeholder="Leave empty to hide"></div></div></fieldset>`).join('')}</div>
      <div class="pay-card"><h2 style="font-size:1.2rem">Delivery</h2><div class="grid-2"><div class="field"><label for="df">Delivery charge (Rs, 0 = free)</label><input id="df" name="flat_fee" type="number" min="0" value="${s.delivery.flat_fee}"></div><div class="field"><label for="dfo">Free delivery above (Rs, 0 = off)</label><input id="dfo" name="free_over" type="number" min="0" value="${s.delivery.free_over}"></div></div>
        <div class="field"><label for="dc">Courier companies you use (comma separated)</label><input id="dc" name="couriers" value="${esc((s.delivery.couriers || []).join(', '))}"></div>
        <div class="field"><label for="dn">Delivery note shown on product pages</label><input id="dn" name="note" value="${esc(s.delivery.note)}"></div></div>
      <div class="pay-card"><h2 style="font-size:1.2rem">Returns</h2><label class="check"><input type="checkbox" name="ret_enabled" ${s.returns.enabled ? 'checked' : ''}> Accept return/exchange requests online</label><div class="field" style="margin-top:10px;max-width:260px"><label for="rw">Days after delivery</label><input id="rw" name="window_days" type="number" min="1" max="60" value="${s.returns.window_days}"></div></div>
      <button class="btn">Save settings</button><p class="form-msg"></p></form>`;
    $('[data-set]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; const msg = f.querySelector('.form-msg');
      const wa = f.whatsapp.value.replace(/\D/g, ''); if (!/^92\d{10}$/.test(wa)) return say(msg, 'WhatsApp number must look like 923XXXXXXXXX.');
      const methods = {}; for (const [k, m] of Object.entries(pm)) { const n = f[k + '_number'].value.replace(/\s/g, ''); if (f[k + '_enabled'].checked && !/^03\d{9}$/.test(n)) return say(msg, `${m.label} number must look like 03XXXXXXXXX.`); methods[k] = { ...m, enabled: f[k + '_enabled'].checked, number: n, account_title: f[k + '_title'].value.trim() }; }
      if (!Object.values(methods).some(m => m.enabled)) return say(msg, 'Keep at least one payment method switched on.');
      try { await A.saveSetting('store', { ...s.store, whatsapp: wa, email: f.email.value.trim(), instagram: f.instagram.value.trim().replace(/^@/, ''), announcement: f.announcement.value.trim() });
        await A.saveSetting('payment_methods', methods);
        await A.saveSetting('delivery', { ...s.delivery, flat_fee: +f.flat_fee.value || 0, free_over: +f.free_over.value || 0, couriers: f.couriers.value.split(',').map(x => x.trim()).filter(Boolean), note: f.note.value.trim() });
        await A.saveSetting('returns', { enabled: f.ret_enabled.checked, window_days: +f.window_days.value || 7 });
        say(msg, 'Settings saved.', true); } catch (err) { say(msg, Z.errMsg(err)); } };
  };

  /* ---------- SEO ---------- */
  S.seo = async () => {
    const prods = (await A.products()).filter(p => p.active !== false && !p.is_demo); const site = (window.ZHAM_CONFIG.SITE_URL || '').replace(/\/$/, '');
    view().innerHTML = `<h1 style="font-size:2rem">SEO & sitemap</h1><div class="pay-card"><h2 style="font-size:1.2rem">Sitemap with your products</h2><p>Your sitemap lists the main pages. After adding real products, download this updated sitemap, replace <code>sitemap.xml</code> in your website files, and submit it in Google Search Console.</p><p class="small muted">${prods.length} real product pages will be included (demo products are skipped).</p><button class="btn" data-sm>Download sitemap.xml</button></div>
      <div class="pay-card"><h2 style="font-size:1.2rem">Checklist</h2><ul><li>Site address in <code>assets/js/config.js</code>: <strong>${esc(site)}</strong></li><li>Google Analytics: ${window.ZHAM_CONFIG.GA_MEASUREMENT_ID ? 'connected (' + esc(window.ZHAM_CONFIG.GA_MEASUREMENT_ID) + ')' : 'not set — add your G- ID in config.js'}</li><li>Write a unique description for every product (at least 2–3 sentences).</li><li>Use real product photos with plain backgrounds; file size under 300 KB each.</li></ul></div>`;
    $('[data-sm]').onclick = async () => { const r = await fetch(Z.url('sitemap.xml')); let xml = await r.text(); const today = new Date().toISOString().slice(0, 10);
      xml = xml.replace(/\s*<!--.*?-->/s, '').replace('</urlset>', prods.map(p => `  <url><loc>${Z.abs('product/?p=' + encodeURIComponent(p.slug))}</loc><lastmod>${today}</lastmod><priority>0.7</priority></url>`).join('\n') + '\n</urlset>');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xml], { type: 'application/xml' })); a.download = 'sitemap.xml'; a.click(); };
  };
})();
