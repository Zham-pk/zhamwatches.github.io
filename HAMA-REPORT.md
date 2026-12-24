# HAMA — report and acceptance tests (23 Dec 2026, release 20261219a)

HAMA is the ZHAM shopping assistant. **This is Phase 1: HAMA lives inside the website, runs in the visitor's browser, follows fixed rules and costs nothing.** It is **not** a language model, it has **no API key**, and **WhatsApp, Instagram and TikTok are not connected**. This report says exactly what exists, what was tested, and what does not exist yet.

## 1. What was built (Phase 1)

| Area | What HAMA does today |
|---|---|
| Look | Round "Hama" robot (your picture), floating button that arrives about 2 seconds after the page is ready, expanding chat (card on a phone, side panel on a computer), typing dots, message bubbles, product cards with the real picture, price, old price, stock and sizes, quick-reply buttons, light and dark, reduce-motion respected, voice typing only where the browser really has it |
| Welcome | Exactly: "Hey! I'm HAMA, your personal ZHAM shopping assistant. Looking for the perfect watch or outfit? I'm here to help!" then four choices: Shop Watches, Shop Clothes, Explore All Collections, Get Personal Recommendations |
| Watches | Men / women, style, budget, colour, strap (leather), specifications from the product itself, comparison table, similar pieces, "wedding / office / gift" questions, add to cart with the exact colour |
| Clothes | Men / women, kind, budget, colour, size assistant that uses **only the product's own size chart** ("I wear M", "chest 40 inch"); says so when a piece has no chart or the size is outside it; weight and height are never turned into a size; sold-out colour/size combinations are shown crossed out and cannot be added; cart gets exactly the chosen colour and size |
| Store answers | Payment (100 % advance, **no cash on delivery**, your Easypaisa and JazzCash numbers, "pay only after you get your Order ID", a screenshot is never called a payment), delivery, returns (7 days from the settings), tracking, warranty (says it has no data), coupons (invents none), contact (WhatsApp number from the settings) |
| People | Complaints, refunds, cancellations and "I want a real person" are handed to the team on WhatsApp with a ready message. HAMA never argues and never promises a refund |
| Honesty | Never invents products, prices, discounts, stock, sizes or measurements. Says it is an automated helper, not a person. Other brands (Rolex, Nike …) are **not** sold or shown: "ZHAM sells only its own watches and clothing". Replica / first-copy questions are refused |
| Languages | English, Urdu, Roman Urdu, Hindi: detected from what the customer types, answers in the same language (Urdu written right to left). **Punjabi, Sindhi, Pashto, Saraiki and Balochi are not supported yet**; HAMA says so honestly and offers WhatsApp |
| Owner control | Admin → Homepage & pages → "HAMA shopping assistant": switch on/off, welcome text, tagline, up to 12 own questions and answers. Admin → Dashboard → Site files check lists the HAMA files |
| Privacy | The chat is kept **only in the visitor's own browser**, 7 days, at most 40 messages, "Clear chat" erases it at once. HAMA asks for no name, phone or address and stores none. Its own files contain no web address and make no network call |

**Wording to decide:** the header says "Your Personal AI Shopping Assistant." because that is your brand line. Phase 1 is rule-based, and the "About HAMA and privacy" text says so ("fixed rules … can miss unusual questions"). If you prefer, change the line in the admin card (for example "Your Personal Shopping Assistant.").

## 2. The 20 acceptance tests

Statuses: **PASS** = tested here and passed. **FAIL** = tested and failed. **NOT AVAILABLE** = not built or not possible yet. Where a test has parts, each part has its own status.

| # | Test | Status | Evidence / note |
|---|---|---|---|
| 1 | Website shopping | **PASS** | `tests/e2e.js` 183/183 (normal and no-folder copy): browse, search, sort, size/colour, cart, coupon, checkout, order, payment instructions. Run in Preview mode with demo products; the live Supabase connection could not be run from here |
| 2 | Watches recommendations | **PASS** | `tests/hama.js` §3: budget limits respected, every in-budget piece shown, real sale prices and −% only where the product has a sale, specs copied from the product, comparison, similar, "closest prices" when nothing fits |
| 3 | Clothes recommendations | **PASS** | §4: men / women, kind, budget, never a watch; one-sentence answers such as "women t-shirt under 3000" work |
| 4 | Clothing size and colour selection | **PASS** | §4 and §13: exact chart, between-sizes, out-of-chart, no-chart honesty, sold-out variants blocked, exact colour/size/quantity in the cart, cap of 3 respected |
| 5 | Inventory synchronisation | **PASS (Preview mode)** | §8: stock changed in the admin is what HAMA offers; list refreshed after 5 minutes (one request). **Not tested with the live Supabase database** (same product call as the shop itself) |
| 6 | Website HAMA chat | **PASS** | `tests/hama.js` 243/243 normal and 243/243 no-folder copy |
| 7 | WhatsApp automation | **NOT AVAILABLE** | Needs a server. Today: a "Chat on WhatsApp" button with a prepared message (works, tested) |
| 8 | Instagram DMs | **NOT AVAILABLE** | Needs a server, a Meta app and Meta App Review |
| 9 | Instagram comments | **NOT AVAILABLE** | Same |
| 10 | TikTok comments | **NOT AVAILABLE** | Needs a TikTok Business account and the official Business API (see §4) |
| 11a | Customer memory: choices in the browser | **PASS** | §9: language, theme, budget, type, context only; 7-day expiry; 40-message cap; nothing personal stored |
| 11b | Customer memory: shared CRM across channels, consent, retention, deletion | **NOT AVAILABLE** | Needs the backend phase |
| 12 | Order creation | **PASS** | e2e + 42/42 database tests: unique Order ID, price from the server not the browser, stock reserved, duplicates blocked |
| 13a | Payment verification (manual) | **PASS** | Customer sends transaction ID + screenshot → "Payment Verification Pending" → only the admin's approval gives "Payment Confirmed"; revenue counted after that |
| 13b | Automatic verification through Easypaisa / JazzCash | **NOT AVAILABLE** | Needs merchant credentials from the provider; a wallet number is not a credential |
| 14 | Abandoned-cart recovery | **NOT AVAILABLE** | Not built. Needs the customer's consent, a stored contact, a server, and for WhatsApp an approved message template (charged by Meta) |
| 15a | Owner dashboard: products, orders, payments, stock, coupons, homepage, HAMA settings | **PASS** | e2e, premium 120/120, hama §7 (the HAMA card changes what visitors see) |
| 15b | Owner dashboard: AI conversations, social inbox, replying from the dashboard | **NOT AVAILABLE** | Conversations stay in the customer's browser, so there is nothing to show |
| 16a | Manual takeover: website chat hands the person to the team on WhatsApp | **PASS** | Complaint, refund, cancel, "real person": ready WhatsApp message with the right number |
| 16b | Manual takeover: pause / resume automation, notify the owner | **NOT AVAILABLE** | Needs the backend phase |
| 17a | Sales analytics (orders, verified revenue, pending payments, best sellers) | **PASS** | Existing dashboard, covered by e2e |
| 17b | HAMA analytics, platform-wise sales, AI quality dashboard, daily/weekly reports | **NOT AVAILABLE** | HAMA records nothing on a server, so there is no data to analyse |
| 18a | Privacy and security of HAMA | **PASS** | §9, §6: chat only in the browser, 7 days, Clear chat, no keys, no network call of its own, typed HTML shown as plain text and never runs |
| 18b | Privacy and security of orders and data | **PASS** | 42/42 database tests: row-level security, browser-sent prices ignored, only admins can approve payments, secret order token hidden |
| 18c | Roles beyond admin/customer, audit log, webhook verification, rate limits, backups, consent screens, deletion tool | **NOT AVAILABLE** | Backend phase. Supabase free plan backups depend on the plan: check before relying on them |
| 19 | Mobile responsiveness | **PASS (emulated phones)** | Pixel 7 (412×915) and 360×640: button inside the screen, 48 px, not on the WhatsApp or compare buttons, chat fits, tap targets ≥ 44 px, text ≥ 15 px, no sideways scroll. **Not tested on a real phone or real phone keyboard** |
| 20 | Complete checkout journey | **PASS** | §13 on a phone: Shop Clothes → Men → T-Shirts → card → White → M → Checkout → real checkout page → order saved with exactly that piece and total → payment page with the numbers |

## 3. Test results of this release

| Suite | Normal copy | No-folder copy |
|---|---|---|
| `tests/hama.js` (HAMA, 13 sections) | 243/243 | 243/243 |
| `tests/e2e.js` (shop, checkout, admin) | 183/183 | 183/183 |
| `tests/premium.js` (home, slider, admin, Site files check — now 9 files) | 120/120 | 120/120 |
| `tests/motion.js` | 69/69 | (included) |
| Slider editor scenario | 18/18 | 18/18 |
| `tests/test_database.py` (PostgreSQL 16, Supabase-like) | 42/42 | — |

Real bugs found by the HAMA tests and fixed before delivery: (1) "add the oxford shirt to my cart" showed the cart instead of adding; (2) a piece typed by name was ignored in favour of the piece discussed earlier (a watch got the previous shirt's size chart); (3) a new budget typed while HAMA was asking a question did not replace the old budget (showed a Rs 15,800 watch for "under 11000"); (4) Hindi "पुरुषों की घड़ी" / "महिलाओं की घड़ी" were not understood (the shop search itself had the same gap, now fixed for the whole site); (5) a question such as "should I buy the oxford shirt?" could be mistaken for an order; (6) a style word shared by all styles ("watch") blocked recognising "luxury watch".

**Not tested here and cannot be:** a real phone keyboard, real voice recognition, the live Supabase database, your live website (this workspace cannot open it), real H.264 video, WhatsApp / Instagram / TikTok.

## 4. What the next phases need (decisions and costs are yours)

Everything below needs a **server** that holds secrets. GitHub Pages cannot hold them. A free option is a Supabase Edge Function with the keys stored as server secrets. **Never paste a key, token or password into a chat or into the website files; create it yourself in the provider's dashboard and put it in the server's secret settings.** Rules and prices below were read on the providers' own pages on 23 Dec 2026 and change often: check them again before you start.

- **A real AI brain** (so HAMA understands any sentence and the Punjabi / Sindhi / Pashto / Saraiki / Balochi languages): needs a language-model account (free tiers exist with small limits; paid use is charged per use). The model would only write text and name product IDs; the website checks every ID against the real product list, so prices and stock still come from your database. Messages would be sent to the provider, so the privacy text and a consent line must change first. Quality in Saraiki and Balochi is not guaranteed.
- **WhatsApp Business Cloud API:** official; a dedicated phone number that is not already used in the normal WhatsApp app (or the app-linked options Meta offers), a Meta business account, templates approved by Meta for messages you start. Meta charges per delivered message since 1 Jul 2025: messages from customers are free; replies inside the 24-hour window are "service" messages (from 1 Oct 2026, 1,000 free per phone number each month, then charged); marketing, utility and authentication templates are charged by country. Meta also has a separate pricing policy for third-party AI providers: read it before connecting an AI. Source: [Meta, WhatsApp pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing).
- **Instagram (Watches and Clothes accounts):** each must be an Instagram Professional account. A Meta app is needed, and `instagram_manage_messages` goes through Meta App Review (description, screen recording, choice "Automated" or "Live agent"); replying to comments uses its own permission and review. Source: [Meta, Instagram messaging app review](https://developers.facebook.com/documentation/business-messaging/instagram-messaging/app-review/apps-for-your-own-business).
- **TikTok:** only through TikTok's official Business API with a TikTok Business account. Tools built on it read organic comments and send public text/emoji replies; private messages are limited (not later than 48 hours after the comment, and in most regions the customer must write first); ad comments and LIVE comments are not covered. A manual reply list in the dashboard is the safe fallback. Source: [Wati, TikTok comments (a partner using the API)](https://support.wati.io/en/articles/18681966-how-to-manage-tiktok-comments-and-set-up-comment-automation-in-wati).
- **Abandoned-cart reminders:** need a stored contact with consent, a server job, and for WhatsApp an approved template (charged). Without consent they must not be sent.
- **Shared CRM, human-takeover inbox, AI quality dashboard, reports:** new database tables, row-level security, a dashboard inbox, and the privacy tools (consent, retention, deletion). Built after the server exists.

Nothing in this list has been built or connected. None of it will be called finished until it is connected and tested.

## 5. How to run the tests

```
python3 tools/build.py && python3 tools/make_flat.py
NODE_PATH=<playwright folder> node tests/hama.js            # FLAT=1 for the no-folder copy
node tests/e2e.js    node tests/premium.js    node tests/motion.js
bash tests/reset_db.sh && psql ... -f supabase/seed_demo.sql && python3 tests/test_database.py
```

## 6. Files of this release

`hama.js`, `hama.css`, `hama-avatar.jpg`, `hama-welcome.jpg` (new); `app.js` (loads HAMA about 2 s after the page is ready; Hindi words for men/women added to the search); `admin.js` (HAMA card, Site files check). In the no-folder copy they sit next to `index.html`. Do not overwrite your own `config.js`.
