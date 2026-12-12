# ZHAM — Testing report (Dec 2026)

**Database rules:** 34/34 passed (PostgreSQL 16 with stand-ins for Supabase auth/storage).
**Browser journey:** 120/120 passed (Chromium, desktop 1360px and iPhone 13), store in Preview mode.

## What was verified
- Customer journey: browse → search/sort → pick size/colour → cart → coupon → checkout validation → order → Easypaisa instructions (03356861546, Copy button, no invented account title) → transaction ID + screenshot → "Payment Verification Pending" → pre-filled WhatsApp message to +923043444895 containing order, customer, address, items, sizes, prices, totals, payment number, transaction ID, status → tracking by Order ID + phone.
- Admin: payment appears in Payment Verification → approve → "Payment Confirmed" only then → search by Order ID / phone → dispatch with courier + tracking → customer sees it → revenue counts only verified payments.
- Database security: browser-sent prices ignored; stock reserved atomically and returned on cancel; overselling blocked; duplicate transaction IDs blocked; non-admins cannot approve payments or become admin; customers cannot read other customers' orders; guests cannot read orders, coupons or payment screenshots; spam limit; reviews need approval.
- 23 pages load with no JavaScript errors; no horizontal scroll on mobile home.

## NOT tested / not done (please read)
- **Real Supabase connection.** The live code path (`SupabaseAPI`) and email sign-up/confirmation/password-reset emails could not be run here (no internet to Supabase). The SQL it calls is tested; the browser-to-Supabase wiring is untested until you do Setup Step 7.
- **Easypaisa Merchant Gateway:** not integrated (needs credentials from Easypaisa).
- **Automatic WhatsApp sending / courier APIs:** not integrated; WhatsApp is click-to-send, couriers are manual.
- **Order confirmation emails / SMS, abandoned-cart tracking:** not built.
- **Reference videos:** the four videos could not be opened in this session, so the design follows your written descriptions, not the videos themselves.
- Products/photos are illustrated demos, labelled "Demo". Policies are templates — have them reviewed.
- Real-device testing, Lighthouse speed scores and a Google rank cannot be promised.
- Not deployed: no public URL exists yet.
