/* ZHAM customer accounts: login, register, password reset, profile, addresses, my orders */
(function () {
  const { $, esc, money } = Z; const API = window.ZAPI;
  const P = window.ZPAGES = window.ZPAGES || {};
  const next = () => { const n = Z.qs('next'); return n && n.startsWith('/') && !n.startsWith('//') ? n : Z.url('account/'); };
  const formMsg = (f, text, ok) => { const m = f.querySelector('.form-msg'); m.className = 'form-msg ' + (ok ? 'ok' : 'err'); m.textContent = text; };

  P.login = async () => {
    if (await API.user()) { location.href = next(); return; }
    const f = $('[data-login]');
    f.onsubmit = async (e) => { e.preventDefault(); const b = f.querySelector('button[type=submit]'); Z.busy(b, true, 'Logging in…');
      try { await API.signIn(f.email.value.trim(), f.password.value); location.href = next(); } catch (err) { Z.busy(b, false); formMsg(f, Z.errMsg(err).replace('Invalid login credentials', 'Email or password is incorrect.')); } };
    $('[data-forgot]').onclick = async () => {
      const email = f.email.value.trim(); if (!email) { formMsg(f, 'Enter your email above, then click “Forgot password?” again.'); f.email.focus(); return; }
      try { await API.resetPassword(email); formMsg(f, 'If an account exists for this email, a reset link has been sent. Check your inbox and spam folder.', true); } catch (err) { formMsg(f, Z.errMsg(err)); }
    };
  };

  P.register = async () => {
    const f = $('[data-register]');
    f.onsubmit = async (e) => { e.preventDefault();
      if (f.full_name.value.trim().length < 3) return formMsg(f, 'Please enter your full name.');
      if (f.phone.value && !API.normPhone(f.phone.value)) return formMsg(f, 'Please enter a valid Pakistani mobile number or leave it empty.');
      if (f.password.value.length < 8) return formMsg(f, 'Password must be at least 8 characters.');
      if (f.password.value !== f.password2.value) return formMsg(f, 'Passwords do not match.');
      const b = f.querySelector('button[type=submit]'); Z.busy(b, true, 'Creating account…');
      try { const r = await API.signUp({ email: f.email.value.trim(), password: f.password.value, full_name: f.full_name.value.trim(), phone: API.normPhone(f.phone.value) || '' });
        if (r.needsConfirm) { f.innerHTML = `<h2>Check your email</h2><p>We sent a confirmation link to <strong>${esc(f.email.value)}</strong>. Open it to activate your account, then log in.</p><a class="btn" href="${Z.url('login/')}">Go to login</a>`; }
        else location.href = Z.url('account/');
      } catch (err) { Z.busy(b, false); formMsg(f, Z.errMsg(err)); }
    };
  };

  P.reset = async () => {
    const f = $('[data-reset]');
    f.onsubmit = async (e) => { e.preventDefault();
      if (f.password.value.length < 8) return formMsg(f, 'Password must be at least 8 characters.');
      if (f.password.value !== f.password2.value) return formMsg(f, 'Passwords do not match.');
      try { await API.updatePassword(f.password.value); formMsg(f, 'Password updated. You can now continue shopping.', true); } catch (err) { formMsg(f, Z.errMsg(err) + ' Open the newest reset link from your email and try again.'); } };
  };

  async function requireLogin() { const u = await API.user(); if (!u) { location.href = Z.url('login/') + '?next=' + encodeURIComponent(location.pathname); return null; } return u; }
  const logoutBtn = () => { const b = $('[data-logout]'); if (b) b.onclick = async () => { await API.signOut(); location.href = Z.url(''); }; };

  P.account = async () => {
    if (!await requireLogin()) return; logoutBtn();
    const prof = await API.profile(); const root = $('[data-account]');
    const draw = async () => {
      const addrs = await API.addresses();
      root.innerHTML = `<h1 style="font-size:2rem">Hello${prof.full_name ? ', ' + esc(prof.full_name.split(' ')[0]) : ''}</h1>
        <form class="pay-card" data-profile style="max-width:560px"><h2 style="font-size:1.3rem">Profile</h2>
          <div class="field"><label>Email</label><input value="${esc(prof.email)}" disabled></div>
          <div class="field"><label for="pn">Full name</label><input id="pn" name="full_name" value="${esc(prof.full_name || '')}" maxlength="120" required></div>
          <div class="field"><label for="pp">Mobile number</label><input id="pp" name="phone" type="tel" value="${esc(prof.phone || '')}"></div>
          <button class="btn">Save profile</button><p class="form-msg"></p></form>
        <div class="pay-card" style="max-width:560px"><h2 style="font-size:1.3rem">Saved addresses</h2>
          ${addrs.length ? addrs.map(a => `<div class="item" style="border-bottom:1px solid var(--line);padding:12px 0"><strong>${esc(a.label)}</strong><br>${esc(a.full_name)} · ${esc(a.phone)}<br>${esc(a.address)}, ${esc(a.city)}<br><button class="link small" style="background:none;border:0;padding:0;margin-top:6px" data-del-addr="${a.id}">Delete</button></div>`).join('') : '<p class="muted">No saved addresses yet.</p>'}
          <details style="margin-top:14px"><summary class="link" style="display:inline;cursor:pointer">Add an address</summary>
          <form data-addr style="margin-top:14px"><div class="grid-2"><div class="field"><label for="al">Label</label><input id="al" name="label" value="Home" maxlength="30"></div><div class="field"><label for="an">Full name</label><input id="an" name="full_name" required maxlength="120" value="${esc(prof.full_name || '')}"></div></div>
          <div class="grid-2"><div class="field"><label for="ap">Mobile</label><input id="ap" name="phone" type="tel" required value="${esc(prof.phone || '')}"></div><div class="field"><label for="ac">City</label><input id="ac" name="city" required maxlength="60"></div></div>
          <div class="field"><label for="aa">Address</label><textarea id="aa" name="address" required minlength="10" maxlength="400"></textarea></div><button class="btn">Save address</button><p class="form-msg"></p></form></details></div>
        <form class="pay-card" data-pw style="max-width:560px"><h2 style="font-size:1.3rem">Change password</h2>
          <div class="field"><label for="np">New password (min 8 characters)</label><input id="np" name="password" type="password" autocomplete="new-password" minlength="8" required></div>
          <button class="btn ghost">Update password</button><p class="form-msg"></p></form>`;
      $('[data-profile]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; if (f.phone.value && !API.normPhone(f.phone.value)) return formMsg(f, 'Enter a valid mobile number.');
        try { await API.updateProfile({ full_name: f.full_name.value.trim(), phone: API.normPhone(f.phone.value) || '' }); prof.full_name = f.full_name.value.trim(); formMsg(f, 'Profile saved.', true); } catch (err) { formMsg(f, Z.errMsg(err)); } };
      $('[data-addr]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; if (!API.normPhone(f.phone.value)) return formMsg(f, 'Enter a valid mobile number.');
        try { await API.saveAddress({ label: f.label.value.trim() || 'Home', full_name: f.full_name.value.trim(), phone: API.normPhone(f.phone.value), city: f.city.value.trim(), address: f.address.value.trim() }); draw(); } catch (err) { formMsg(f, Z.errMsg(err)); } };
      $('[data-pw]').onsubmit = async (e) => { e.preventDefault(); const f = e.target; try { await API.updatePassword(f.password.value); f.reset(); formMsg(f, 'Password updated.', true); } catch (err) { formMsg(f, Z.errMsg(err)); } };
      root.querySelectorAll('[data-del-addr]').forEach(b => b.onclick = async () => { if (confirm('Delete this address?')) { await API.deleteAddress(b.dataset.delAddr); draw(); } });
    };
    draw();
  };

  P.orders = async () => {
    if (!await requireLogin()) return; logoutBtn();
    const root = $('[data-orders]'); const list = await API.myOrders();
    if (!list.length) { root.innerHTML = `<div class="empty"><h2>No orders yet</h2><p class="muted" style="margin:0 auto 18px">Orders you place while logged in appear here. Guest orders can be tracked with the Order ID and phone number.</p><a class="btn" href="${Z.url('shop/')}">Start shopping</a> <a class="btn ghost" href="${Z.url('track/')}">Track a guest order</a></div>`; return; }
    root.innerHTML = list.map(o => {
      const needsPay = ['awaiting_payment', 'rejected'].includes(o.payment_status) && o.status !== 'cancelled';
      return `<div class="pay-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><strong>${esc(o.order_no)}</strong><div class="small muted">${Z.date(o.created_at)} · ${money(o.total)} · ${esc(o.city)}</div></div>
        <div><span class="badge ${o.status === 'cancelled' ? 'bad' : o.status === 'delivered' ? 'ok' : 'warn'}">${esc(API.STATUS[o.status])}</span> <span class="badge">${esc(API.PAY_STATUS[o.payment_status])}</span></div></div>
        <div class="scroll-x" style="margin-top:12px"><table class="tbl">${(o.order_items || []).map(i => `<tr><td>${esc(i.title)}</td><td>${esc([i.color, i.size].filter(Boolean).join(' · '))}</td><td>× ${i.qty}</td><td>${money(i.unit_price * i.qty)}</td></tr>`).join('')}</table></div>
        ${o.tracking_no ? `<p class="small" style="margin-top:10px">Courier: ${esc(o.courier || '')} · Tracking number <strong>${esc(o.tracking_no)}</strong></p>` : ''}
        <p style="margin-top:12px;display:flex;gap:10px;flex-wrap:wrap">${needsPay ? `<a class="btn sm" href="${Z.url('payment/?order=' + encodeURIComponent(o.order_no))}">Pay now</a>` : ''}<a class="btn ghost sm" href="${Z.url('track/?order=' + encodeURIComponent(o.order_no) + '&phone=' + encodeURIComponent(o.phone))}">Track</a>${o.status === 'delivered' ? `<a class="btn ghost sm" href="${Z.url('returns/?order=' + encodeURIComponent(o.order_no))}">Return or exchange</a>` : ''}</p></div>`;
    }).join('');
  };
})();
