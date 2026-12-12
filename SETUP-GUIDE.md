# ZHAM — Setup & Launch Guide

Everything below is free. Nothing here buys anything. Time needed: about 45 minutes.

## What you have
`site/` is the complete website (HTML/CSS/JS, no build tools needed). `supabase/schema.sql` is the database. Until you connect Supabase the site runs in **Preview mode**: products are demos and orders are saved only in the visitor's own browser. **Do not take real orders in Preview mode.**

## Step 1 — Create the free Supabase database (15 min)
1. Go to supabase.com → Sign up (free) → **New project**. Name `zham`, choose a strong database password (save it in a password manager), region closest to Pakistan (e.g. Singapore / Mumbai).
2. Open **SQL Editor → New query**. Paste the whole of `supabase/schema.sql` → **Run**. It should say "Success".
3. (Optional) Paste `supabase/seed_demo.sql` → Run, to load the 18 labelled demo products. Delete them later from Admin → Products.
4. **Authentication → Providers → Email**: keep enabled. For testing you may turn off "Confirm email"; for launch keep it on.
5. **Authentication → URL Configuration**: set **Site URL** to your website address (Step 3).
6. **Project Settings → API**: copy the **Project URL** and the **anon public** key. (Never use or share `service_role`.)

## Step 2 — Connect the website
Open `site/assets/js/config.js` and paste the two values:
```js
SUPABASE_URL: 'https://xxxx.supabase.co',
SUPABASE_ANON_KEY: 'eyJ...',
SITE_URL: 'https://zhamwatches.github.io',
```
Then rebuild if you changed the address: `SITE_URL=https://yourdomain python3 tools/build.py`.

## Step 3 — Publish free on GitHub Pages
**Important about the address `zhamwatches.github.io`:** GitHub gives the address `NAME.github.io` only to an account (or organization) called `NAME` that has a repository named `NAME.github.io`. Your repository is under the account `hamzanoor2fff`, so it would be served at `hamzanoor2fff.github.io/zhamwatches.github.io/`, not at `zhamwatches.github.io`. Two ways:
- **Recommended (free):** create a free GitHub *Organization* named `zhamwatches` (github.com → + → New organization → Free), create a repo `zhamwatches.github.io` inside it, upload the contents of `site/`, then Settings → Pages → Deploy from branch `main` / root. Address: `https://zhamwatches.github.io`.
- Or rename your account to `zhamwatches` (Settings → Account → Change username).
Pages copy: the pages use relative links, so the site also works inside a sub-folder, except the custom "page not found" screen.
After publishing: Settings → Pages → tick **Enforce HTTPS**.

## Step 4 — Make yourself admin
1. Open your website → **Register** with your email and log in once.
2. Supabase → SQL Editor → run (use your email):
```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR-EMAIL@example.com');
```
3. Open `/admin/` on your site and log in. The admin sections are protected by the **database**, not just the page: a non-admin cannot read or change orders even if they guess the address.

## Step 5 — Check your settings (Admin → Store settings)
- WhatsApp number (already +923043444895), Easypaisa **03356861546**, JazzCash **03043444895**.
- **Account title**: type exactly the name shown in your app (left empty = not displayed).
- Delivery charge, free-delivery limit, courier list, return window.

## Step 6 — Add real products (Admin → Products)
Add each product with real photos, verified specs, colours/sizes and stock. Then Products → **Delete all demo products**. Use only specifications you have verified.

## Step 7 — Test before announcing (10 min)
Place a small test order yourself → pay it (or use a tiny amount) → submit transaction ID → approve in Admin → Payment Verification → move to Dispatched → track it. Cancel test orders afterwards (stock returns automatically).

## Daily routine
1. Open `/admin/#payments`. For each pending payment open your Easypaisa/JazzCash app, find the **exact amount and transaction ID**, then **Approve**. Reject with a reason if not found.
2. Orders → Payment Confirmed → Processing → Ready → Dispatched (enter courier + tracking number).
3. Reply to customers on WhatsApp (button inside the order).

## Free-plan limits (Supabase, checked Dec 2026)
500 MB database · 1 GB file storage · 5 GB bandwidth/month · 50,000 monthly users · **project pauses after 1 week of no activity** (visit the dashboard weekly or upgrade) · **no automatic backups** (see below). Pro starts at about US$25/month. GitHub Pages: free, ~1 GB site, ~100 GB/month bandwidth. A custom domain (e.g. zham.pk) costs money; buy only if you decide to.

## Backups (important on the free plan)
Weekly: Admin → ZHAM Order Management → **Export CSV** (and Customers → Export). Keep the files in Google Drive. Also run the SQL schema file copy safely stored.

## Launch checklist
- [ ] Preview-mode banner gone (Supabase connected)
- [ ] Admin login works, a non-admin account cannot open admin data
- [ ] Test order completed end to end
- [ ] Account title set; all numbers correct
- [ ] Real products added, demo products deleted
- [ ] Policies read through (Admin → Homepage & pages can edit text) — have them checked for your business
- [ ] HTTPS enforced
- [ ] Sitemap submitted in Google Search Console (below)

## Google Search Console & Analytics
1. search.google.com/search-console → Add property (URL prefix) → verify (HTML tag or file upload in your repo).
2. Sitemaps → submit `sitemap.xml`. After adding products: Admin → SEO → Download sitemap.xml, replace the file in your repo, re-submit.
3. Analytics: create a GA4 property, copy the `G-…` ID into `config.js` → `GA_MEASUREMENT_ID`.
SEO takes weeks to months; nobody can guarantee a first position on Google. Keep adding original product descriptions and real photos, and ask real customers for reviews.
