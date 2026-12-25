/* HAMA: the ZHAM shopping assistant.
   Version 1 is a rule-based helper that runs inside the visitor's browser. It answers only from the real product list, prices,
   stock and store settings, makes no network calls of its own, and keeps its notes only in this browser (Clear chat erases them).
   It is not a language model. The release mark below is checked by Admin > Dashboard > Site files check. */
(function () {
  'use strict';
  const Z = window.Z, API = window.ZAPI;
  if (!Z || !API || !Z.smart || Z.hama) return;
  (Z.ver = Z.ver || {}).hama = '20261219a';
  const D = document;
  const FAST = () => !!window.__HAMA_FAST__;
  const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
  const KEY = 'hama', KEEP_DAYS = 7, MAXMSG = 40, PAGE = 3;
  const LANGS = [['en', 'English'], ['ur', 'اردو'], ['ro', 'Roman Urdu'], ['hi', 'हिन्दी']];
  const money = Z.money, esc = Z.esc;

  /* ================= words in four languages =================
     Every text the assistant says is here, in English, Urdu, Roman Urdu and Hindi. Anything missing falls back to English. */
  const T = {};
  T.en = {
    ph: 'Ask about watches or clothes…', send: 'Send', mic: 'Speak your message', mic_on: 'Listening… tap to stop', close: 'Close chat', menu: 'Menu',
    lang: 'Language', dark: 'Dark mode', light: 'Light mode', clear: 'Clear chat', about: 'About HAMA and privacy', wa_menu: 'Chat on WhatsApp',
    fab: 'Chat with HAMA, your ZHAM shopping assistant', nudge: 'Need help choosing? Ask HAMA.',
    foot: `HAMA answers from ZHAM's own products and store policies. It can make mistakes, so for anything important please check with our team on WhatsApp.`,
    welcome: `Hey! I'm HAMA, your personal ZHAM shopping assistant. Looking for the perfect watch or outfit? I'm here to help!`,
    sub: 'Your Personal AI Shopping Assistant.',
    m_w: 'Shop Watches', m_c: 'Shop Clothes', m_all: 'Explore All Collections', m_reco: 'Get Personal Recommendations',
    c_menu: 'Main menu', c_wa: 'Chat on WhatsApp', c_more: 'Show more', c_cmp: 'Compare these', c_budget: 'Change budget', c_cheaper: 'Show cheaper',
    c_cart: 'View cart', c_out: 'Checkout', c_keep: 'Keep shopping', c_look: 'Complete the look', c_sim: 'Similar pieces', c_size: 'Size help', c_chart: 'Size chart',
    c_det: 'Details', c_pay: 'Payment', c_del: 'Delivery', c_ret: 'Returns', c_track: 'Track order', c_sale: 'On sale', c_new: 'New arrivals', c_best: 'Best sellers',
    c_men: `Men's`, c_women: `Women's`, c_pdp: 'Open product page',
    v_view: 'View', v_add: 'Add to cart', v_choose: 'Choose size or colour',
    ask_gender: 'Lovely. Who is it for?', g_men: 'Men', g_women: 'Women', g_any: 'Show both',
    ask_kind_w: 'Which style of watch do you like?', ask_kind_c: 'What kind of clothing are you looking for?', k_any: 'Anything',
    ask_budget: `What's your budget?`, budget_hint: 'You can also type it, like “under 5000”.', b_any: 'Any budget',
    b_under: (x) => `Under ${money(x)}`, b_range: (a, b) => `${money(a)} to ${money(b)}`, b_above: (x) => `Above ${money(x)}`,
    ask_type: 'Are you looking for watches, clothes, or both?', t_w: 'Watches', t_c: 'Clothes', t_both: 'Both',
    ask_occ: `What's the occasion?`, o_every: 'Everyday', o_formal: 'Office or formal', o_party: 'Wedding or party', o_gift: 'A gift', o_any: 'Just browsing',
    d_w: 'watches', d_c: 'clothing', d_men: 'for men', d_women: 'for women', d_upto: (x) => `up to ${money(x)}`, d_from: (x) => `from ${money(x)}`, d_range: (a, b) => `${money(a)} to ${money(b)}`,
    d_every: 'everyday', d_formal: 'office or formal', d_party: 'wedding or party', d_gift: 'a gift',
    picks: (d) => d ? `Here are my top picks: ${d}.` : 'Here are my top picks.',
    closest_kind: 'I could not match every detail, so these are the closest pieces in stock.', closest_price: 'Nothing in stock at that price. These are the closest prices.',
    none: 'I could not find anything in stock for that. Try a different budget or style, or ask our team on WhatsApp.',
    reco_seen: 'I also considered what you looked at on this device.', all_shown: 'That is everything I have for this search.',
    explore: 'Here is the whole store. Tap a collection to open it, or start with our best sellers.', explore_best: 'Best sellers right now',
    res_fix: (a, b) => `Showing results for “${b}” instead of “${a}”.`, no_exact: (q) => `I found no exact match for “${q}”, so these are the closest.`,
    dial_note: 'The listing shows colour options for the whole watch, so please check the photos for the exact dial colour.',
    spec_none: (w) => `I could not find “${w}” in our product details, so these are the closest instead.`,
    in_stock: 'In stock', sold_out: 'Sold out', low_left: (n) => `only ${n} left`, colours: 'Colours', sizes: 'Sizes', price: 'Price', was: 'was', stock: 'Stock',
    pick_colour: (t) => `Which colour would you like for ${t}?`, pick_size: (t, c) => `Which size${c ? ' in ' + c : ''}?`,
    added: (t, lab, n) => `Added **${t}**${lab ? ' (' + lab + ')' : ''} to your cart. You now have ${n} item${n === 1 ? '' : 's'} in your cart.`,
    maxed: (n) => `Your cart already has all ${n} of that one that we have in stock.`, v_gone: 'That option just sold out. Please pick another.',
    prod_out: (t) => `**${t}** is sold out right now.`, sim_intro: (t) => `Pieces similar to ${t}, all in stock:`, sim_none: 'I could not find similar pieces in stock right now.',
    look_intro: (t) => `Here are in-stock pieces that go with ${t}.`, look_note: `I matched them by men's or women's range, colour and price. Taste is personal, so treat this as a starting point.`,
    look_none: 'I could not find a matching piece in stock right now.', look_need: 'Pick a piece first and I will find something to go with it.',
    which: 'Which piece do you mean? Pick one or tell me its name.',
    sz_which: 'Which piece is the size for? Pick one or tell me its name.',
    sz_watch: (t) => `**${t}** is a watch, so it does not have clothing sizes. The case size is in its details.`,
    sz_nochart: (t, s) => `I do not have a size chart for **${t}**, so I cannot suggest a size from your measurements.${s ? ` Sizes in stock: ${s}.` : ''} Tell me the size you usually wear and I will check that it is available, or ask our team on WhatsApp to confirm the fit.`,
    sz_chart: (t) => `Size chart for **${t}** (measurements as listed by ZHAM):`,
    sz_ask: 'Tell me your chest or waist size in inches or cm, or the size you usually wear, and I will check it against this chart.',
    sz_exact: (c, v, u, s, t) => `Your ${c} of ${v} ${u} matches size **${s}** on the chart for ${t}.`,
    sz_between: (c, v, u, a, av, b, bv) => `Your ${c} of ${v} ${u} falls between **${a}** (${av} ${u}) and **${b}** (${bv} ${u}).`,
    sz_near: (s) => `${s} is the closer one.`, sz_equal: 'Both are equally close.',
    sz_fit: (f) => `This piece is listed as “${f}” fit.`,
    sz_out: (c, v, u, lo, hi) => `${v} ${u} is outside this chart, which covers ${c} ${lo} to ${hi} ${u}. I cannot suggest a size, so please ask our team on WhatsApp.`,
    sz_usual: (s, t) => `You usually wear ${s}. Here is how that looks for **${t}**:`,
    sz_note: 'Only the measurements in the chart are used. If you are unsure, please confirm the fit with our team on WhatsApp before you order.',
    sz_stock: (s, c) => `${s} is in stock in ${c}.`, sz_nostock: (s) => `${s} is sold out right now.`, sz_tap: 'Tap an option to add it to your cart.', sz_wear: (s) => `I wear ${s}`,
    sz_unit_note: (a, b) => `I converted ${a} to ${b} to match the chart.`,
    cmp_need: 'Tell me two or three pieces to compare, or pick them from my suggestions.',
    cmp_mixed: 'A watch and a piece of clothing cannot be compared like for like. Please choose two watches or two clothing pieces.',
    cmp_intro: 'Here is a side-by-side comparison from the product details:', cmp_low: (t, p) => `Lowest price: ${t} at ${p}.`, cmp_same: 'These cost the same.',
    or: 'or',
    pay: (m) => `ZHAM takes 100% advance payment through ${m}. There is no cash on delivery.\n1. Add your pieces to the cart and place the order.\n2. On the next page you get your unique Order ID and the payment details.\n3. Pay the full amount, then send your transaction ID and a screenshot on that page.\n4. Our team verifies it, and only then is your payment confirmed.`,
    pay_nums: (rows) => `Payment numbers (please place your order first so you get your Order ID, and pay only after that):\n${rows}`,
    cod: 'There is no cash on delivery. ZHAM takes 100% advance payment, so your order is confirmed only after we verify your payment.',
    del_free: 'Delivery is free.', del_fee: (f, o) => `Delivery costs ${f}${o ? ` and is free on orders above ${o}` : ''}.`,
    del_couriers: (c) => `We ship across Pakistan with couriers such as ${c}.`, del_note: 'Delivery time is confirmed on WhatsApp after your payment is verified.',
    ret: (d) => `You can ask for a return or exchange within ${d} days after delivery. Open Track order, enter your Order ID and use the return form, or message our team on WhatsApp. The full details are on the return policy page.`,
    ret_off: 'Returns are not accepted online right now. Please message our team on WhatsApp.',
    track: 'Open Track order and enter the Order ID you got after placing your order. You will see the payment and delivery status.',
    order: (l) => `${l}\nHow to order:\n1. Choose your size and colour and add the piece to your cart.\n2. Open the cart and press Checkout.\n3. Enter your name, phone number and full delivery address, then place the order.\n4. Pay 100% in advance using the details on the next page and send your transaction ID with a screenshot.\n5. We verify your payment, then confirm and ship your order.`,
    contact: (n, x) => `Our team is on WhatsApp: +${n}.${x}`,
    sale_intro: 'These pieces are on sale right now:', sale_none: 'I do not see any sale prices on the store right now.',
    coupon: 'If you have a coupon code, enter it at checkout. Codes are not visible here.',
    warr: 'I do not have warranty details for our products. Please ask our team on WhatsApp before you order.',
    gen: 'Everything in this store is sold under the ZHAM name. I only know what is written on each product page, such as materials, case and movement. For anything more, our team can answer on WhatsApp.',
    copy_no: 'ZHAM does not sell copies or replicas of other brands. Everything here is sold under the ZHAM name.',
    care_none: (t, f) => `I do not have care instructions for **${t}**.${f ? ` The fabric listed is ${f}.` : ''} Please check the label when it arrives, or ask our team on WhatsApp.`,
    care_has: (t, c) => `Care details for **${t}**: ${c}`,
    h_c: 'I am sorry about that. I want this handled properly, so please talk to our team directly on WhatsApp. I have prepared a message for you, so you only need to send it.',
    h_h: 'Of course. Our team is available on WhatsApp. I have prepared a message so you only need to send it.',
    h_r: 'Refunds, returns and exchanges for an existing order are handled by our team after they check the order. Please message them on WhatsApp with your Order ID.',
    unknown: `I'm not sure I understood that. I can help you find watches or clothing, choose a size, or answer questions about payment, delivery and orders. You can also ask our team on WhatsApp.`,
    brand: (b) => `ZHAM sells only its own watches and clothing, so I cannot show ${b}. Here is what we have instead.`,
    lang_no: (n) => `I cannot chat in ${n} yet. I can reply in English, Urdu, Roman Urdu and Hindi. For ${n}, our team can help on WhatsApp.`,
    hello: 'Hello! What would you like to look at today?', salam: 'Walaikum assalam! What would you like to look at today?',
    thanks: `You're welcome! Is there anything else I can help you with?`, bye: `Take care! I'm here whenever you need me.`,
    okay: 'Great. What would you like to do next?', no_ok: 'No problem. What would you like to do instead?',
    cart_empty: 'Your cart is empty. Would you like to look at watches or clothing?', cart_sum: (n, t) => `You have ${n} item${n === 1 ? '' : 's'} in your cart. Total so far: ${t}.`,
    oops: 'Sorry, something went wrong on my side. Please try again, or message our team on WhatsApp.',
    listen_err: 'I could not hear that. Please try again or type your message.',
    mic_denied: 'The microphone is blocked for this site. Please allow it in your browser settings, or type your message.',
    voice_note: `Voice typing is handled by your browser's speech service. In Chrome this can use Google's service. Tap the microphone again to start.`,
    about_text: `**About HAMA**\nHAMA is ZHAM's shopping assistant. It answers from ZHAM's own product list, prices, stock and store policies using fixed rules. It does not invent products, and it can miss unusual questions.\n**Privacy**\nThis chat stays in your browser. HAMA remembers your language, budget and size only on this device, for up to ${KEEP_DAYS} days, and sends nothing anywhere. Use Clear chat in the menu to erase it now.`,
    cleared: 'Chat cleared. I have forgotten this conversation on this device.',
    wa_msg: (q) => `Hello ZHAM, I was chatting with HAMA on the website and would like to talk to your team.${q ? ` My last message: “${q}”` : ''}`,
    wa_size: (t) => `Hello ZHAM, which size should I choose for ${t}?`
  };
  T.ro = {
    ph: 'Watch ya kapray ke baare mein poochein…', send: 'Bhejein', mic: 'Bol kar likhein', mic_on: 'Suna ja raha hai… rokne ke liye dabayein', close: 'Chat band karein', menu: 'Menu',
    lang: 'Zubaan', dark: 'Dark mode', light: 'Light mode', clear: 'Chat saaf karein', about: 'HAMA aur privacy ke baare mein', wa_menu: 'WhatsApp par baat karein',
    fab: 'HAMA se chat karein, aap ki ZHAM shopping assistant', nudge: 'Chunne mein madad chahiye? HAMA se poochein.',
    foot: 'HAMA ke jawab ZHAM ki apni products aur store policies se aate hain. Ghalti ho sakti hai, is liye zaroori baat WhatsApp par hamari team se confirm kar lein.',
    welcome: 'Salam! Main HAMA hoon, aap ki personal ZHAM shopping assistant. Perfect watch ya outfit dhoond rahe hain? Main madad ke liye hazir hoon!',
    m_w: 'Watches dekhein', m_c: 'Kapray dekhein', m_all: 'Sab collections dekhein', m_reco: 'Mere liye suggestions',
    c_menu: 'Main menu', c_wa: 'WhatsApp par baat karein', c_more: 'Aur dikhayein', c_cmp: 'Inhein compare karein', c_budget: 'Budget badlein', c_cheaper: 'Sasta dikhayein',
    c_cart: 'Cart dekhein', c_out: 'Checkout', c_keep: 'Shopping jari rakhein', c_look: 'Complete look', c_sim: 'Milti julti cheezein', c_size: 'Size mein madad', c_chart: 'Size chart',
    c_det: 'Tafseel', c_pay: 'Payment', c_del: 'Delivery', c_ret: 'Return / exchange', c_track: 'Order track karein', c_sale: 'Sale wali cheezein', c_new: 'Naye arrivals', c_best: 'Best sellers',
    c_men: 'Mardana', c_women: 'Zanana', c_pdp: 'Product page kholein',
    v_view: 'Dekhein', v_add: 'Cart mein daalein', v_choose: 'Size / rang chunein',
    ask_gender: 'Zaroor. Yeh kis ke liye hai?', g_men: 'Mardana', g_women: 'Zanana', g_any: 'Dono dikhayein',
    ask_kind_w: 'Kaun sa style pasand hai?', ask_kind_c: 'Kis qisam ka libas chahiye?', k_any: 'Koi bhi',
    ask_budget: 'Aap ka budget kitna hai?', budget_hint: 'Aap khud bhi likh sakte hain, jaise “5000 se kam”.', b_any: 'Koi bhi budget',
    b_under: (x) => `${money(x)} se kam`, b_range: (a, b) => `${money(a)} se ${money(b)}`, b_above: (x) => `${money(x)} se zyada`,
    ask_type: 'Aap watches dekhna chahte hain, kapray, ya dono?', t_w: 'Watches', t_c: 'Kapray', t_both: 'Dono',
    ask_occ: 'Kis mauqe ke liye?', o_every: 'Roz ke liye', o_formal: 'Office ya formal', o_party: 'Shaadi ya party', o_gift: 'Tohfe ke liye', o_any: 'Bas dekhna hai',
    d_w: 'watches', d_c: 'kapray', d_men: 'mardana', d_women: 'zanana', d_upto: (x) => `${money(x)} tak`, d_from: (x) => `${money(x)} se`, d_range: (a, b) => `${money(a)} se ${money(b)}`,
    d_every: 'roz ke liye', d_formal: 'office / formal', d_party: 'shaadi / party', d_gift: 'tohfe ke liye',
    picks: (d) => d ? `Yeh rahin meri behtareen suggestions: ${d}.` : 'Yeh rahin meri behtareen suggestions.',
    closest_kind: 'Har baat poori tarah match nahi hui, is liye stock mein se sab se qareebi cheezein yeh hain.', closest_price: 'Is qeemat par stock mein kuch nahi hai. Yeh sab se qareebi qeematein hain.',
    none: 'Is ke liye stock mein kuch nahi mila. Doosra budget ya style try karein, ya WhatsApp par hamari team se poochein.',
    reco_seen: 'Maine yeh bhi dekha ke aap ne is device par kya dekha tha.', all_shown: 'Is search ke liye bas yehi hain.',
    explore: 'Yeh poora store hai. Kisi collection par dabayein, ya best sellers se shuru karein.', explore_best: 'Abhi ke best sellers',
    res_fix: (a, b) => `“${a}” ki jagah “${b}” ke nateeje.`, no_exact: (q) => `“${q}” ke liye bilkul match nahi mila, is liye sab se qareebi cheezein yeh hain.`,
    dial_note: 'Listing mein poori watch ke rang ke options hote hain, is liye dial ka asal rang photos mein dekh lein.',
    spec_none: (w) => `Product details mein “${w}” nahi mila, is liye sab se qareebi cheezein yeh hain.`,
    in_stock: 'Stock mein hai', sold_out: 'Sold out', low_left: (n) => `sirf ${n} baqi`, colours: 'Rang', sizes: 'Size', price: 'Qeemat', was: 'pehle', stock: 'Stock',
    pick_colour: (t) => `${t} kis rang mein chahiye?`, pick_size: (t, c) => `Kaun sa size${c ? ' (' + c + ')' : ''}?`,
    added: (t, lab, n) => `**${t}**${lab ? ' (' + lab + ')' : ''} cart mein daal diya gaya hai. Cart mein ab kul items: ${n}.`,
    maxed: (n) => `Aap ke cart mein is ke tamam ${n} pehle se hain, jitne stock mein hain.`, v_gone: 'Yeh option abhi sold out ho gaya. Koi aur chunein.',
    prod_out: (t) => `**${t}** abhi sold out hai.`, sim_intro: (t) => `${t} se milti julti cheezein, sab stock mein:`, sim_none: 'Abhi stock mein milti julti cheezein nahi mili.',
    look_intro: (t) => `${t} ke saath jo cheezein stock mein hain:`, look_note: 'Maine inhein mardana/zanana, rang aur qeemat ke hisaab se milaya hai. Pasand apni apni hoti hai, is liye isay shuruaat samjhein.',
    look_none: 'Abhi stock mein koi matching cheez nahi mili.', look_need: 'Pehle koi cheez chunein, phir uske saath ki cheezein dhoondh lete hain.',
    which: 'Kaun si cheez ke baare mein pooch rahe hain? Koi chunein ya us ka naam likhein.',
    sz_which: 'Size kis cheez ka chahiye? Koi chunein ya us ka naam likhein.',
    sz_watch: (t) => `**${t}** ek watch hai, is liye is ke kapron wale size nahi hote. Case ka size is ki tafseel mein hota hai.`,
    sz_nochart: (t, s) => `**${t}** ka size chart mere paas nahi hai, is liye naap ke hisaab se size nahi bataya ja sakta.${s ? ` Stock mein sizes: ${s}.` : ''} Aap aam tor par jo size pehente hain wo bata dein, us ki maujoodgi check ho jayegi, ya WhatsApp par hamari team se fit confirm kar lein.`,
    sz_chart: (t) => `**${t}** ka size chart (ZHAM ki di hui naap):`,
    sz_ask: 'Apni chest ya kamar ki naap inches ya cm mein likhein, ya jo size aap aam tor par pehente hain wo likhein, us ko is chart se milaya jayega.',
    sz_exact: (c, v, u, s, t) => `Aap ki ${c} ${v} ${u} ${t} ke chart mein size **${s}** se milti hai.`,
    sz_between: (c, v, u, a, av, b, bv) => `Aap ki ${c} ${v} ${u}, **${a}** (${av} ${u}) aur **${b}** (${bv} ${u}) ke darmiyan hai.`,
    sz_near: (s) => `${s} zyada qareeb hai.`, sz_equal: 'Dono barabar qareeb hain.', sz_fit: (f) => `Yeh piece “${f}” fit mein hai.`,
    sz_out: (c, v, u, lo, hi) => `${v} ${u} is chart se bahar hai, jo ${c} ${lo} se ${hi} ${u} tak hai. Size nahi bataya ja sakta, WhatsApp par hamari team se poochein.`,
    sz_usual: (s, t) => `Aap aam tor par ${s} pehente hain. **${t}** mein yeh aisa hai:`,
    sz_note: 'Sirf chart ki naap istemal hui hai. Agar shak ho to order se pehle WhatsApp par hamari team se fit confirm kar lein.',
    sz_stock: (s, c) => `${s} stock mein hai (${c}).`, sz_nostock: (s) => `${s} abhi sold out hai.`, sz_tap: 'Cart mein daalne ke liye option par dabayein.', sz_wear: (s) => `Mera size ${s}`,
    sz_unit_note: (a, b) => `Chart se milane ke liye ${a} ko ${b} mein badla gaya hai.`,
    cmp_need: 'Do ya teen cheezein bata dein jin ka muqabla karna hai, ya meri suggestions mein se chunein.',
    cmp_mixed: 'Watch aur kapre ka seedha muqabla nahi ho sakta. Do watches ya do kapre chunein.',
    cmp_intro: 'Product ki tafseel ke mutabiq aamne saamne muqabla:', cmp_low: (t, p) => `Sab se kam qeemat: ${t}, ${p}.`, cmp_same: 'Dono ki qeemat barabar hai.',
    or: 'ya',
    pay: (m) => `ZHAM mein 100% advance payment ${m} se hoti hai. Cash on delivery nahi hai.\n1. Pasandida cheezein cart mein daal kar order karein.\n2. Agle page par aap ko unique Order ID aur payment ki tafseel milti hai.\n3. Poori raqam bhej kar wahin transaction ID aur screenshot bhej dein.\n4. Hamari team check karti hai, uske baad hi payment confirm hoti hai.`,
    pay_nums: (rows) => `Payment ke number (pehle order karein taake Order ID mil jaye, phir hi payment bhejein):\n${rows}`,
    cod: 'Cash on delivery nahi hai. ZHAM 100% advance payment leta hai, is liye order tabhi confirm hota hai jab hum aap ki payment verify kar lein.',
    del_free: 'Delivery free hai.', del_fee: (f, o) => `Delivery charges ${f} hain${o ? ` aur ${o} se zyada ke order par free hai` : ''}.`,
    del_couriers: (c) => `Hum poore Pakistan mein couriers jaise ${c} se bhejte hain.`, del_note: 'Delivery ka waqt payment verify hone ke baad WhatsApp par bataya jata hai.',
    ret: (d) => `Delivery ke ${d} din ke andar return ya exchange ki request kar sakte hain. Order track page par apna Order ID daal kar return form istemal karein, ya WhatsApp par hamari team ko likhein. Poori tafseel return policy page par hai.`,
    ret_off: 'Abhi online return qabool nahi ho rahe. Barah-e-karam WhatsApp par hamari team ko likhein.',
    track: 'Order track page kholein aur order karne ke baad mila hua Order ID daalein. Wahan payment aur delivery ki halat nazar aayegi.',
    order: (l) => `${l}\nOrder karne ka tareeqa:\n1. Apna size aur rang chun kar cheez cart mein daalein.\n2. Cart kholein aur Checkout dabayein.\n3. Apna naam, phone number aur poora address likh kar order karein.\n4. Agle page ki tafseel se 100% advance payment karein aur transaction ID ke saath screenshot bhejein.\n5. Hum payment verify kar ke order confirm aur dispatch karte hain.`,
    contact: (n, x) => `Hamari team WhatsApp par hai: +${n}.${x}`,
    sale_intro: 'Yeh cheezein abhi sale par hain:', sale_none: 'Abhi store par koi sale qeemat nazar nahi aa rahi.',
    coupon: 'Agar coupon code hai to checkout par daalein. Codes yahan nazar nahi aate.',
    warr: 'Mere paas products ki warranty ki tafseel nahi hai. Order se pehle WhatsApp par hamari team se poochein.',
    gen: 'Is store ki har cheez ZHAM ke naam se bikti hai. Mujhe wahi maloom hai jo har product page par likha hai, jaise material, case aur movement. Is se zyada ke liye WhatsApp par hamari team jawab de sakti hai.',
    copy_no: 'ZHAM doosre brands ki copy ya replica nahi bechta. Yahan sab kuch ZHAM ke naam se bikta hai.',
    care_none: (t, f) => `**${t}** ki dhone ki hidayat mere paas nahi hain.${f ? ` Fabric likha hai: ${f}.` : ''} Aane par label dekh lein, ya WhatsApp par hamari team se poochein.`,
    care_has: (t, c) => `**${t}** ki care ki tafseel: ${c}`,
    h_c: 'Is ke liye maazrat. Yeh mamla theek tarah se hal hona chahiye, is liye barah-e-karam WhatsApp par hamari team se seedha baat karein. Maine aap ke liye ek message tayyar kar diya hai, bas bhej dein.',
    h_h: 'Bilkul. Hamari team WhatsApp par maujood hai. Maine message tayyar kar diya hai, bas bhej dein.',
    h_r: 'Maujooda order ke refund, return ya exchange hamari team order check karne ke baad karti hai. Barah-e-karam WhatsApp par apne Order ID ke saath likhein.',
    unknown: 'Mujhe yeh poori tarah samajh nahi aaya. Watches ya kapray dhoondhne, size chunne, aur payment, delivery aur orders ke sawalon mein madad mil sakti hai. Aap WhatsApp par hamari team se bhi pooch sakte hain.',
    brand: (b) => `ZHAM sirf apni watches aur kapray bechta hai, is liye ${b} nahi dikha sakte. Is ki jagah yeh dekhein.`,
    lang_no: (n) => `Abhi ${n} mein chat nahi ho sakti. English, Urdu, Roman Urdu aur Hindi mein jawab de sakte hain. ${n} ke liye WhatsApp par hamari team madad kar sakti hai.`,
    hello: 'Hello! Aaj aap kya dekhna chahenge?', salam: 'Walaikum assalam! Aaj aap kya dekhna chahenge?',
    thanks: 'Koi baat nahi! Aur kuch madad chahiye?', bye: 'Khayal rakhiye! Jab bhi zaroorat ho, main yahan hoon.',
    okay: 'Theek hai. Ab aap kya karna chahenge?', no_ok: 'Koi masla nahi. Is ke bajaye aap kya karna chahenge?',
    cart_empty: 'Aap ka cart khali hai. Watches ya kapray dekhna chahenge?', cart_sum: (n, t) => `Aap ke cart mein ${n} item hain. Ab tak ka total: ${t}.`,
    oops: 'Maazrat, mujh se kuch gadbad ho gayi. Dobara koshish karein, ya WhatsApp par hamari team ko likhein.',
    listen_err: 'Awaaz sunai nahi di. Dobara koshish karein ya message likh dein.',
    mic_denied: 'Is site ke liye microphone band hai. Browser settings mein ijazat dein, ya message likh dein.',
    voice_note: 'Voice typing aap ka browser sambhalta hai. Chrome mein yeh Google ki service istemal kar sakta hai. Shuru karne ke liye microphone dobara dabayein.',
    about_text: `**HAMA ke baare mein**\nHAMA ZHAM ki shopping assistant hai. Yeh ZHAM ki apni product list, qeematon, stock aur store policies se tay shuda usoolon ke mutabiq jawab deti hai. Yeh products khud se nahi banati, aur anokhe sawal samajhne mein chook sakti hai.\n**Privacy**\nYeh chat aap ke browser mein rehti hai. HAMA aap ki zubaan, budget aur size sirf is device par ${KEEP_DAYS} din tak yaad rakhti hai aur kuch kahin nahi bhejti. Abhi mitaane ke liye menu mein Chat saaf karein dabayein.`,
    cleared: 'Chat saaf ho gayi. Is device par yeh baat-cheet bhula di gayi hai.',
    wa_msg: (q) => `Hello ZHAM, website par HAMA se baat-cheet ho rahi thi, ab aap ki team se baat karni hai.${q ? ` Mera aakhri message: “${q}”` : ''}`,
    wa_size: (t) => `Hello ZHAM, ${t} ke liye mujhe kaun sa size lena chahiye?`
  };
  T.ur = {
    ph: 'گھڑی یا کپڑوں کے بارے میں پوچھیں…', send: 'بھیجیں', mic: 'بول کر لکھیں', mic_on: 'سنا جا رہا ہے… روکنے کے لیے دبائیں', close: 'چیٹ بند کریں', menu: 'مینو',
    lang: 'زبان', dark: 'ڈارک موڈ', light: 'لائٹ موڈ', clear: 'چیٹ صاف کریں', about: 'HAMA اور پرائیویسی کے بارے میں', wa_menu: 'واٹس ایپ پر بات کریں',
    fab: 'HAMA سے چیٹ کریں، آپ کی ZHAM شاپنگ اسسٹنٹ', nudge: 'منتخب کرنے میں مدد چاہیے؟ HAMA سے پوچھیں۔',
    foot: 'HAMA کے جوابات ZHAM کی اپنی پروڈکٹس اور اسٹور پالیسیوں سے آتے ہیں۔ غلطی ہو سکتی ہے، اس لیے ضروری بات واٹس ایپ پر ہماری ٹیم سے تصدیق کر لیں۔',
    welcome: 'السلام علیکم! میں HAMA ہوں، آپ کی ذاتی ZHAM شاپنگ اسسٹنٹ۔ کوئی بہترین گھڑی یا لباس ڈھونڈ رہے ہیں؟ میں مدد کے لیے حاضر ہوں!',
    m_w: 'گھڑیاں دیکھیں', m_c: 'کپڑے دیکھیں', m_all: 'تمام کلیکشنز دیکھیں', m_reco: 'میرے لیے تجاویز',
    c_menu: 'مین مینو', c_wa: 'واٹس ایپ پر بات کریں', c_more: 'مزید دکھائیں', c_cmp: 'ان کا موازنہ کریں', c_budget: 'بجٹ بدلیں', c_cheaper: 'سستا دکھائیں',
    c_cart: 'کارٹ دیکھیں', c_out: 'چیک آؤٹ', c_keep: 'شاپنگ جاری رکھیں', c_look: 'مکمل لک', c_sim: 'ملتی جلتی چیزیں', c_size: 'سائز میں مدد', c_chart: 'سائز چارٹ',
    c_det: 'تفصیل', c_pay: 'پیمنٹ', c_del: 'ڈیلیوری', c_ret: 'ریٹرن / ایکسچینج', c_track: 'آرڈر ٹریک کریں', c_sale: 'سیل والی چیزیں', c_new: 'نئی آمد', c_best: 'بیسٹ سیلرز',
    c_men: 'مردانہ', c_women: 'زنانہ', c_pdp: 'پروڈکٹ پیج کھولیں',
    v_view: 'دیکھیں', v_add: 'کارٹ میں ڈالیں', v_choose: 'سائز / رنگ منتخب کریں',
    ask_gender: 'ضرور۔ یہ کس کے لیے ہے؟', g_men: 'مردانہ', g_women: 'زنانہ', g_any: 'دونوں دکھائیں',
    ask_kind_w: 'کون سا اسٹائل پسند ہے؟', ask_kind_c: 'کس قسم کا لباس چاہیے؟', k_any: 'کوئی بھی',
    ask_budget: 'آپ کا بجٹ کتنا ہے؟', budget_hint: 'آپ خود بھی لکھ سکتے ہیں، جیسے “5000 سے کم”۔', b_any: 'کوئی بھی بجٹ',
    b_under: (x) => `${money(x)} سے کم`, b_range: (a, b) => `${money(a)} سے ${money(b)}`, b_above: (x) => `${money(x)} سے زیادہ`,
    ask_type: 'آپ گھڑیاں دیکھنا چاہتے ہیں، کپڑے، یا دونوں؟', t_w: 'گھڑیاں', t_c: 'کپڑے', t_both: 'دونوں',
    ask_occ: 'کس موقع کے لیے؟', o_every: 'روزمرہ کے لیے', o_formal: 'آفس یا فارمل', o_party: 'شادی یا پارٹی', o_gift: 'تحفے کے لیے', o_any: 'بس دیکھنا ہے',
    d_w: 'گھڑیاں', d_c: 'کپڑے', d_men: 'مردانہ', d_women: 'زنانہ', d_upto: (x) => `${money(x)} تک`, d_from: (x) => `${money(x)} سے`, d_range: (a, b) => `${money(a)} سے ${money(b)}`,
    d_every: 'روزمرہ', d_formal: 'آفس / فارمل', d_party: 'شادی / پارٹی', d_gift: 'تحفے کے لیے',
    picks: (d) => d ? `یہ رہیں میری بہترین تجاویز: ${d}۔` : 'یہ رہیں میری بہترین تجاویز۔',
    closest_kind: 'ہر بات پوری طرح میل نہیں کھائی، اس لیے اسٹاک میں سے سب سے قریبی چیزیں یہ ہیں۔', closest_price: 'اس قیمت پر اسٹاک میں کچھ نہیں ہے۔ یہ سب سے قریبی قیمتیں ہیں۔',
    none: 'اس کے لیے اسٹاک میں کچھ نہیں ملا۔ کوئی اور بجٹ یا اسٹائل آزمائیں، یا واٹس ایپ پر ہماری ٹیم سے پوچھیں۔',
    reco_seen: 'میں نے یہ بھی دیکھا کہ آپ نے اس ڈیوائس پر کیا دیکھا تھا۔', all_shown: 'اس تلاش کے لیے بس یہی ہیں۔',
    explore: 'یہ پورا اسٹور ہے۔ کسی کلیکشن پر دبائیں، یا بیسٹ سیلرز سے شروع کریں۔', explore_best: 'اس وقت کے بیسٹ سیلرز',
    res_fix: (a, b) => `“${a}” کی جگہ “${b}” کے نتائج۔`, no_exact: (q) => `“${q}” کے لیے بالکل میچ نہیں ملا، اس لیے سب سے قریبی چیزیں یہ ہیں۔`,
    dial_note: 'لسٹنگ میں پوری گھڑی کے رنگ کے آپشنز ہوتے ہیں، اس لیے ڈائل کا اصل رنگ تصویروں میں دیکھ لیں۔',
    spec_none: (w) => `پروڈکٹ کی تفصیل میں “${w}” نہیں ملا، اس لیے سب سے قریبی چیزیں یہ ہیں۔`,
    in_stock: 'اسٹاک میں ہے', sold_out: 'اسٹاک ختم', low_left: (n) => `صرف ${n} باقی`, colours: 'رنگ', sizes: 'سائز', price: 'قیمت', was: 'پہلے', stock: 'اسٹاک',
    pick_colour: (t) => `${t} کس رنگ میں چاہیے؟`, pick_size: (t, c) => `کون سا سائز${c ? ' (' + c + ')' : ''}؟`,
    added: (t, lab, n) => `**${t}**${lab ? ' (' + lab + ')' : ''} کارٹ میں ڈال دیا گیا ہے۔ کارٹ میں اب کل آئٹمز: ${n}۔`,
    maxed: (n) => `آپ کے کارٹ میں اس کے تمام ${n} پہلے سے موجود ہیں، جتنے اسٹاک میں ہیں۔`, v_gone: 'یہ آپشن ابھی ختم ہو گیا۔ کوئی اور منتخب کریں۔',
    prod_out: (t) => `**${t}** ابھی اسٹاک میں نہیں ہے۔`, sim_intro: (t) => `${t} سے ملتی جلتی چیزیں، سب اسٹاک میں:`, sim_none: 'ابھی اسٹاک میں ملتی جلتی چیزیں نہیں ملیں۔',
    look_intro: (t) => `${t} کے ساتھ جو چیزیں اسٹاک میں ہیں:`, look_note: 'میں نے انہیں مردانہ/زنانہ، رنگ اور قیمت کے حساب سے ملایا ہے۔ پسند اپنی اپنی ہوتی ہے، اس لیے اسے آغاز سمجھیں۔',
    look_none: 'ابھی اسٹاک میں کوئی میچنگ چیز نہیں ملی۔', look_need: 'پہلے کوئی چیز منتخب کریں، پھر اس کے ساتھ کی چیزیں ڈھونڈ لیتے ہیں۔',
    which: 'کس چیز کے بارے میں پوچھ رہے ہیں؟ کوئی منتخب کریں یا اس کا نام لکھیں۔',
    sz_which: 'سائز کس چیز کا چاہیے؟ کوئی منتخب کریں یا اس کا نام لکھیں۔',
    sz_watch: (t) => `**${t}** ایک گھڑی ہے، اس لیے اس کے کپڑوں والے سائز نہیں ہوتے۔ کیس کا سائز اس کی تفصیل میں ہوتا ہے۔`,
    sz_nochart: (t, s) => `**${t}** کا سائز چارٹ میرے پاس نہیں ہے، اس لیے ناپ کے حساب سے سائز نہیں بتایا جا سکتا۔${s ? ` اسٹاک میں سائز: ${s}۔` : ''} آپ عام طور پر جو سائز پہنتے ہیں وہ بتا دیں، اس کی دستیابی چیک ہو جائے گی، یا واٹس ایپ پر ہماری ٹیم سے فٹ کی تصدیق کر لیں۔`,
    sz_chart: (t) => `**${t}** کا سائز چارٹ (ZHAM کی دی ہوئی ناپ):`,
    sz_ask: 'اپنی چھاتی یا کمر کی ناپ انچ یا سینٹی میٹر میں لکھیں، یا جو سائز آپ عام طور پر پہنتے ہیں وہ لکھیں، اسے اس چارٹ سے ملایا جائے گا۔',
    sz_exact: (c, v, u, s, t) => `آپ کی ${c} ${v} ${u} ${t} کے چارٹ میں سائز **${s}** سے ملتی ہے۔`,
    sz_between: (c, v, u, a, av, b, bv) => `آپ کی ${c} ${v} ${u}، **${a}** (${av} ${u}) اور **${b}** (${bv} ${u}) کے درمیان ہے۔`,
    sz_near: (s) => `${s} زیادہ قریب ہے۔`, sz_equal: 'دونوں برابر قریب ہیں۔', sz_fit: (f) => `یہ پیس “${f}” فٹ میں ہے۔`,
    sz_out: (c, v, u, lo, hi) => `${v} ${u} اس چارٹ سے باہر ہے، جو ${c} ${lo} سے ${hi} ${u} تک ہے۔ سائز نہیں بتایا جا سکتا، واٹس ایپ پر ہماری ٹیم سے پوچھیں۔`,
    sz_usual: (s, t) => `آپ عام طور پر ${s} پہنتے ہیں۔ **${t}** میں یہ ایسا ہے:`,
    sz_note: 'صرف چارٹ کی ناپ استعمال ہوئی ہے۔ اگر شک ہو تو آرڈر سے پہلے واٹس ایپ پر ہماری ٹیم سے فٹ کی تصدیق کر لیں۔',
    sz_stock: (s, c) => `${s} اسٹاک میں ہے (${c})۔`, sz_nostock: (s) => `${s} ابھی اسٹاک میں نہیں ہے۔`, sz_tap: 'کارٹ میں ڈالنے کے لیے آپشن پر دبائیں۔', sz_wear: (s) => `میرا سائز ${s}`,
    sz_unit_note: (a, b) => `چارٹ سے ملانے کے لیے ${a} کو ${b} میں بدلا گیا ہے۔`,
    cmp_need: 'دو یا تین چیزیں بتا دیں جن کا موازنہ کرنا ہے، یا میری تجاویز میں سے منتخب کریں۔',
    cmp_mixed: 'گھڑی اور کپڑے کا سیدھا موازنہ نہیں ہو سکتا۔ دو گھڑیاں یا دو کپڑے منتخب کریں۔',
    cmp_intro: 'پروڈکٹ کی تفصیل کے مطابق آمنے سامنے موازنہ:', cmp_low: (t, p) => `سب سے کم قیمت: ${t}، ${p}۔`, cmp_same: 'دونوں کی قیمت برابر ہے۔',
    or: 'یا',
    pay: (m) => `ZHAM پر 100% ایڈوانس پیمنٹ ${m} سے ہوتی ہے۔ کیش آن ڈیلیوری نہیں ہے۔\n1. پسندیدہ چیزیں کارٹ میں ڈال کر آرڈر کریں۔\n2. اگلے صفحے پر آپ کو منفرد آرڈر آئی ڈی اور پیمنٹ کی تفصیل ملتی ہے۔\n3. پوری رقم بھیج کر وہیں ٹرانزیکشن آئی ڈی اور اسکرین شاٹ بھیج دیں۔\n4. ہماری ٹیم چیک کرتی ہے، اس کے بعد ہی پیمنٹ کنفرم ہوتی ہے۔`,
    pay_nums: (rows) => `پیمنٹ کے نمبر (پہلے آرڈر کریں تاکہ آرڈر آئی ڈی مل جائے، پھر ہی پیمنٹ بھیجیں):\n${rows}`,
    cod: 'کیش آن ڈیلیوری نہیں ہے۔ ZHAM 100% ایڈوانس پیمنٹ لیتا ہے، اس لیے آرڈر تب ہی کنفرم ہوتا ہے جب ہم آپ کی پیمنٹ چیک کر لیں۔',
    del_free: 'ڈیلیوری مفت ہے۔', del_fee: (f, o) => `ڈیلیوری چارجز ${f} ہیں${o ? ` اور ${o} سے زیادہ کے آرڈر پر مفت ہے` : ''}۔`,
    del_couriers: (c) => `ہم پورے پاکستان میں کورئیرز جیسے ${c} کے ذریعے بھیجتے ہیں۔`, del_note: 'ڈیلیوری کا وقت پیمنٹ کی تصدیق کے بعد واٹس ایپ پر بتایا جاتا ہے۔',
    ret: (d) => `ڈیلیوری کے ${d} دن کے اندر ریٹرن یا ایکسچینج کی درخواست کر سکتے ہیں۔ ٹریک آرڈر پیج پر اپنا آرڈر آئی ڈی ڈال کر ریٹرن فارم استعمال کریں، یا واٹس ایپ پر ہماری ٹیم کو لکھیں۔ پوری تفصیل ریٹرن پالیسی پیج پر ہے۔`,
    ret_off: 'ابھی آن لائن ریٹرن قبول نہیں ہو رہے۔ براہِ کرم واٹس ایپ پر ہماری ٹیم کو لکھیں۔',
    track: 'ٹریک آرڈر پیج کھولیں اور آرڈر کرنے کے بعد ملا ہوا آرڈر آئی ڈی ڈالیں۔ وہاں پیمنٹ اور ڈیلیوری کی صورتحال نظر آئے گی۔',
    order: (l) => `${l}\nآرڈر کرنے کا طریقہ:\n1. اپنا سائز اور رنگ چن کر چیز کارٹ میں ڈالیں۔\n2. کارٹ کھولیں اور چیک آؤٹ دبائیں۔\n3. اپنا نام، فون نمبر اور پورا پتہ لکھ کر آرڈر کریں۔\n4. اگلے صفحے کی تفصیل سے 100% ایڈوانس پیمنٹ کریں اور ٹرانزیکشن آئی ڈی کے ساتھ اسکرین شاٹ بھیجیں۔\n5. ہم پیمنٹ چیک کر کے آرڈر کنفرم اور روانہ کرتے ہیں۔`,
    contact: (n, x) => `ہماری ٹیم واٹس ایپ پر ہے: +${n}۔${x}`,
    sale_intro: 'یہ چیزیں ابھی سیل پر ہیں:', sale_none: 'ابھی اسٹور پر کوئی سیل قیمت نظر نہیں آ رہی۔',
    coupon: 'اگر کوپن کوڈ ہے تو چیک آؤٹ پر ڈالیں۔ کوڈز یہاں نظر نہیں آتے۔',
    warr: 'میرے پاس پروڈکٹس کی وارنٹی کی تفصیل نہیں ہے۔ آرڈر سے پہلے واٹس ایپ پر ہماری ٹیم سے پوچھیں۔',
    gen: 'اس اسٹور کی ہر چیز ZHAM کے نام سے بکتی ہے۔ مجھے وہی معلوم ہے جو ہر پروڈکٹ پیج پر لکھا ہے، جیسے میٹیریل، کیس اور موومنٹ۔ اس سے زیادہ کے لیے واٹس ایپ پر ہماری ٹیم جواب دے سکتی ہے۔',
    copy_no: 'ZHAM دوسرے برانڈز کی کاپی یا ریپلیکا نہیں بیچتا۔ یہاں سب کچھ ZHAM کے نام سے بکتا ہے۔',
    care_none: (t, f) => `**${t}** کی دھلائی کی ہدایات میرے پاس نہیں ہیں۔${f ? ` فیبرک لکھا ہے: ${f}۔` : ''} آنے پر لیبل دیکھ لیں، یا واٹس ایپ پر ہماری ٹیم سے پوچھیں۔`,
    care_has: (t, c) => `**${t}** کی دیکھ بھال کی تفصیل: ${c}`,
    h_c: 'اس کے لیے معذرت۔ یہ معاملہ ٹھیک طرح سے حل ہونا چاہیے، اس لیے براہِ کرم واٹس ایپ پر ہماری ٹیم سے براہِ راست بات کریں۔ میں نے آپ کے لیے ایک پیغام تیار کر دیا ہے، بس بھیج دیں۔',
    h_h: 'بالکل۔ ہماری ٹیم واٹس ایپ پر موجود ہے۔ میں نے پیغام تیار کر دیا ہے، بس بھیج دیں۔',
    h_r: 'موجودہ آرڈر کا ریفنڈ، ریٹرن یا ایکسچینج ہماری ٹیم آرڈر چیک کرنے کے بعد کرتی ہے۔ براہِ کرم واٹس ایپ پر اپنے آرڈر آئی ڈی کے ساتھ لکھیں۔',
    unknown: 'مجھے یہ پوری طرح سمجھ نہیں آیا۔ گھڑیاں یا کپڑے ڈھونڈنے، سائز چننے، اور پیمنٹ، ڈیلیوری اور آرڈرز کے سوالوں میں مدد مل سکتی ہے۔ آپ واٹس ایپ پر ہماری ٹیم سے بھی پوچھ سکتے ہیں۔',
    brand: (b) => `ZHAM صرف اپنی گھڑیاں اور کپڑے بیچتا ہے، اس لیے ${b} نہیں دکھا سکتے۔ اس کی جگہ یہ دیکھیں۔`,
    lang_no: (n) => `ابھی ${n} میں چیٹ نہیں ہو سکتی۔ انگریزی، اردو، رومن اردو اور ہندی میں جواب دے سکتے ہیں۔ ${n} کے لیے واٹس ایپ پر ہماری ٹیم مدد کر سکتی ہے۔`,
    hello: 'ہیلو! آج آپ کیا دیکھنا چاہیں گے؟', salam: 'وعلیکم السلام! آج آپ کیا دیکھنا چاہیں گے؟',
    thanks: 'کوئی بات نہیں! اور کچھ مدد چاہیے؟', bye: 'خیال رکھیے! جب بھی ضرورت ہو، میں یہاں ہوں۔',
    okay: 'ٹھیک ہے۔ اب آپ کیا کرنا چاہیں گے؟', no_ok: 'کوئی مسئلہ نہیں۔ اس کے بجائے آپ کیا کرنا چاہیں گے؟',
    cart_empty: 'آپ کا کارٹ خالی ہے۔ گھڑیاں یا کپڑے دیکھنا چاہیں گے؟', cart_sum: (n, t) => `آپ کے کارٹ میں ${n} آئٹم ہیں۔ اب تک کا ٹوٹل: ${t}۔`,
    oops: 'معذرت، مجھ سے کچھ گڑبڑ ہو گئی۔ دوبارہ کوشش کریں، یا واٹس ایپ پر ہماری ٹیم کو لکھیں۔',
    listen_err: 'آواز سنائی نہیں دی۔ دوبارہ کوشش کریں یا پیغام لکھ دیں۔',
    mic_denied: 'اس سائٹ کے لیے مائیکروفون بند ہے۔ براؤزر سیٹنگز میں اجازت دیں، یا پیغام لکھ دیں۔',
    voice_note: 'وائس ٹائپنگ آپ کا براؤزر سنبھالتا ہے۔ کروم میں یہ گوگل کی سروس استعمال کر سکتا ہے۔ شروع کرنے کے لیے مائیکروفون دوبارہ دبائیں۔',
    about_text: `**HAMA کے بارے میں**\nHAMA ZHAM کی شاپنگ اسسٹنٹ ہے۔ یہ ZHAM کی اپنی پروڈکٹ لسٹ، قیمتوں، اسٹاک اور اسٹور پالیسیوں سے طے شدہ اصولوں کے مطابق جواب دیتی ہے۔ یہ پروڈکٹس خود سے نہیں بناتی، اور انوکھے سوال سمجھنے میں چوک سکتی ہے۔\n**پرائیویسی**\nیہ چیٹ آپ کے براؤزر میں رہتی ہے۔ HAMA آپ کی زبان، بجٹ اور سائز صرف اس ڈیوائس پر ${KEEP_DAYS} دن تک یاد رکھتی ہے اور کچھ کہیں نہیں بھیجتی۔ ابھی مٹانے کے لیے مینو میں چیٹ صاف کریں دبائیں۔`,
    cleared: 'چیٹ صاف ہو گئی۔ اس ڈیوائس پر یہ بات چیت بھلا دی گئی ہے۔',
    wa_msg: (q) => `ہیلو ZHAM، ویب سائٹ پر HAMA سے بات چیت ہو رہی تھی، اب آپ کی ٹیم سے بات کرنی ہے۔${q ? ` میرا آخری پیغام: “${q}”` : ''}`,
    wa_size: (t) => `ہیلو ZHAM، ${t} کے لیے مجھے کون سا سائز لینا چاہیے؟`
  };
  T.hi = {
    ph: 'घड़ी या कपड़ों के बारे में पूछें…', send: 'भेजें', mic: 'बोलकर लिखें', mic_on: 'सुना जा रहा है… रोकने के लिए दबाएँ', close: 'चैट बंद करें', menu: 'मेन्यू',
    lang: 'भाषा', dark: 'डार्क मोड', light: 'लाइट मोड', clear: 'चैट साफ़ करें', about: 'HAMA और प्राइवेसी के बारे में', wa_menu: 'व्हाट्सऐप पर बात करें',
    fab: 'HAMA से चैट करें, आपकी ZHAM शॉपिंग असिस्टेंट', nudge: 'चुनने में मदद चाहिए? HAMA से पूछें।',
    foot: 'HAMA के जवाब ZHAM की अपनी प्रोडक्ट्स और स्टोर पॉलिसियों से आते हैं। गलती हो सकती है, इसलिए ज़रूरी बात व्हाट्सऐप पर हमारी टीम से पक्का कर लें।',
    welcome: 'नमस्ते! मैं HAMA हूँ, आपकी पर्सनल ZHAM शॉपिंग असिस्टेंट। कोई परफ़ेक्ट घड़ी या आउटफ़िट ढूँढ रहे हैं? मैं मदद के लिए हाज़िर हूँ!',
    m_w: 'घड़ियाँ देखें', m_c: 'कपड़े देखें', m_all: 'सभी कलेक्शन देखें', m_reco: 'मेरे लिए सुझाव',
    c_menu: 'मुख्य मेन्यू', c_wa: 'व्हाट्सऐप पर बात करें', c_more: 'और दिखाएँ', c_cmp: 'इनकी तुलना करें', c_budget: 'बजट बदलें', c_cheaper: 'सस्ता दिखाएँ',
    c_cart: 'कार्ट देखें', c_out: 'चेकआउट', c_keep: 'शॉपिंग जारी रखें', c_look: 'पूरा लुक', c_sim: 'मिलती-जुलती चीज़ें', c_size: 'साइज़ में मदद', c_chart: 'साइज़ चार्ट',
    c_det: 'विवरण', c_pay: 'पेमेंट', c_del: 'डिलीवरी', c_ret: 'रिटर्न / एक्सचेंज', c_track: 'ऑर्डर ट्रैक करें', c_sale: 'सेल वाली चीज़ें', c_new: 'नए अराइवल्स', c_best: 'बेस्ट सेलर्स',
    c_men: 'पुरुष', c_women: 'महिला', c_pdp: 'प्रोडक्ट पेज खोलें',
    v_view: 'देखें', v_add: 'कार्ट में डालें', v_choose: 'साइज़ / रंग चुनें',
    ask_gender: 'ज़रूर। यह किसके लिए है?', g_men: 'पुरुष', g_women: 'महिला', g_any: 'दोनों दिखाएँ',
    ask_kind_w: 'कौन सा स्टाइल पसंद है?', ask_kind_c: 'किस तरह के कपड़े चाहिए?', k_any: 'कोई भी',
    ask_budget: 'आपका बजट कितना है?', budget_hint: 'आप खुद भी लिख सकते हैं, जैसे “5000 से कम”।', b_any: 'कोई भी बजट',
    b_under: (x) => `${money(x)} से कम`, b_range: (a, b) => `${money(a)} से ${money(b)}`, b_above: (x) => `${money(x)} से ज़्यादा`,
    ask_type: 'आप घड़ियाँ देखना चाहते हैं, कपड़े, या दोनों?', t_w: 'घड़ियाँ', t_c: 'कपड़े', t_both: 'दोनों',
    ask_occ: 'किस मौक़े के लिए?', o_every: 'रोज़ाना के लिए', o_formal: 'ऑफिस या फॉर्मल', o_party: 'शादी या पार्टी', o_gift: 'तोहफ़े के लिए', o_any: 'बस देखना है',
    d_w: 'घड़ियाँ', d_c: 'कपड़े', d_men: 'पुरुषों के लिए', d_women: 'महिलाओं के लिए', d_upto: (x) => `${money(x)} तक`, d_from: (x) => `${money(x)} से`, d_range: (a, b) => `${money(a)} से ${money(b)}`,
    d_every: 'रोज़ाना', d_formal: 'ऑफिस / फॉर्मल', d_party: 'शादी / पार्टी', d_gift: 'तोहफ़े के लिए',
    picks: (d) => d ? `ये रहे मेरे बेहतरीन सुझाव: ${d}।` : 'ये रहे मेरे बेहतरीन सुझाव।',
    closest_kind: 'हर बात पूरी तरह मेल नहीं खाई, इसलिए स्टॉक में से सबसे करीबी चीज़ें ये हैं।', closest_price: 'इस कीमत पर स्टॉक में कुछ नहीं है। ये सबसे करीबी कीमतें हैं।',
    none: 'इसके लिए स्टॉक में कुछ नहीं मिला। कोई दूसरा बजट या स्टाइल आज़माएँ, या व्हाट्सऐप पर हमारी टीम से पूछें।',
    reco_seen: 'मैंने यह भी देखा कि आपने इस डिवाइस पर क्या देखा था।', all_shown: 'इस खोज के लिए बस यही हैं।',
    explore: 'यह पूरा स्टोर है। किसी कलेक्शन पर दबाएँ, या बेस्ट सेलर्स से शुरू करें।', explore_best: 'अभी के बेस्ट सेलर्स',
    res_fix: (a, b) => `“${a}” की जगह “${b}” के नतीजे।`, no_exact: (q) => `“${q}” के लिए बिल्कुल मैच नहीं मिला, इसलिए सबसे करीबी चीज़ें ये हैं।`,
    dial_note: 'लिस्टिंग में पूरी घड़ी के रंग के विकल्प होते हैं, इसलिए डायल का असली रंग तस्वीरों में देख लें।',
    spec_none: (w) => `प्रोडक्ट की जानकारी में “${w}” नहीं मिला, इसलिए सबसे करीबी चीज़ें ये हैं।`,
    in_stock: 'स्टॉक में है', sold_out: 'स्टॉक खत्म', low_left: (n) => `सिर्फ़ ${n} बाकी`, colours: 'रंग', sizes: 'साइज़', price: 'कीमत', was: 'पहले', stock: 'स्टॉक',
    pick_colour: (t) => `${t} किस रंग में चाहिए?`, pick_size: (t, c) => `कौन सा साइज़${c ? ' (' + c + ')' : ''}?`,
    added: (t, lab, n) => `**${t}**${lab ? ' (' + lab + ')' : ''} कार्ट में डाल दिया गया है। कार्ट में अब कुल आइटम: ${n}।`,
    maxed: (n) => `आपके कार्ट में इसके सभी ${n} पहले से हैं, जितने स्टॉक में हैं।`, v_gone: 'यह विकल्प अभी खत्म हो गया। कोई और चुनें।',
    prod_out: (t) => `**${t}** अभी स्टॉक में नहीं है।`, sim_intro: (t) => `${t} से मिलती-जुलती चीज़ें, सब स्टॉक में:`, sim_none: 'अभी स्टॉक में मिलती-जुलती चीज़ें नहीं मिलीं।',
    look_intro: (t) => `${t} के साथ जो चीज़ें स्टॉक में हैं:`, look_note: 'मैंने इन्हें पुरुष/महिला, रंग और कीमत के हिसाब से मिलाया है। पसंद अपनी-अपनी होती है, इसलिए इसे शुरुआत समझें।',
    look_none: 'अभी स्टॉक में कोई मैचिंग चीज़ नहीं मिली।', look_need: 'पहले कोई चीज़ चुनें, फिर उसके साथ की चीज़ें ढूँढ लेते हैं।',
    which: 'किस चीज़ के बारे में पूछ रहे हैं? कोई चुनें या उसका नाम लिखें।',
    sz_which: 'साइज़ किस चीज़ का चाहिए? कोई चुनें या उसका नाम लिखें।',
    sz_watch: (t) => `**${t}** एक घड़ी है, इसलिए इसके कपड़ों वाले साइज़ नहीं होते। केस का साइज़ इसकी जानकारी में होता है।`,
    sz_nochart: (t, s) => `**${t}** का साइज़ चार्ट मेरे पास नहीं है, इसलिए नाप के हिसाब से साइज़ नहीं बताया जा सकता।${s ? ` स्टॉक में साइज़: ${s}।` : ''} आप आम तौर पर जो साइज़ पहनते हैं वह बता दें, उसकी उपलब्धता चेक हो जाएगी, या व्हाट्सऐप पर हमारी टीम से फ़िट की पुष्टि कर लें।`,
    sz_chart: (t) => `**${t}** का साइज़ चार्ट (ZHAM की दी हुई नाप):`,
    sz_ask: 'अपनी छाती या कमर की नाप इंच या सेमी में लिखें, या जो साइज़ आप आम तौर पर पहनते हैं वह लिखें, उसे इस चार्ट से मिलाया जाएगा।',
    sz_exact: (c, v, u, s, t) => `आपकी ${c} ${v} ${u} ${t} के चार्ट में साइज़ **${s}** से मिलती है।`,
    sz_between: (c, v, u, a, av, b, bv) => `आपकी ${c} ${v} ${u}, **${a}** (${av} ${u}) और **${b}** (${bv} ${u}) के बीच है।`,
    sz_near: (s) => `${s} ज़्यादा करीब है।`, sz_equal: 'दोनों बराबर करीब हैं।', sz_fit: (f) => `यह पीस “${f}” फ़िट में है।`,
    sz_out: (c, v, u, lo, hi) => `${v} ${u} इस चार्ट से बाहर है, जो ${c} ${lo} से ${hi} ${u} तक है। साइज़ नहीं बताया जा सकता, व्हाट्सऐप पर हमारी टीम से पूछें।`,
    sz_usual: (s, t) => `आप आम तौर पर ${s} पहनते हैं। **${t}** में यह ऐसा है:`,
    sz_note: 'सिर्फ़ चार्ट की नाप इस्तेमाल हुई है। अगर शक हो तो ऑर्डर से पहले व्हाट्सऐप पर हमारी टीम से फ़िट की पुष्टि कर लें।',
    sz_stock: (s, c) => `${s} स्टॉक में है (${c})।`, sz_nostock: (s) => `${s} अभी स्टॉक में नहीं है।`, sz_tap: 'कार्ट में डालने के लिए विकल्प पर दबाएँ।', sz_wear: (s) => `मेरा साइज़ ${s}`,
    sz_unit_note: (a, b) => `चार्ट से मिलाने के लिए ${a} को ${b} में बदला गया है।`,
    cmp_need: 'दो या तीन चीज़ें बताएँ जिनकी तुलना करनी है, या मेरे सुझावों में से चुनें।',
    cmp_mixed: 'घड़ी और कपड़े की सीधी तुलना नहीं हो सकती। दो घड़ियाँ या दो कपड़े चुनें।',
    cmp_intro: 'प्रोडक्ट की जानकारी के मुताबिक आमने-सामने तुलना:', cmp_low: (t, p) => `सबसे कम कीमत: ${t}, ${p}।`, cmp_same: 'दोनों की कीमत बराबर है।',
    or: 'या',
    pay: (m) => `ZHAM पर 100% एडवांस पेमेंट ${m} से होता है। कैश ऑन डिलीवरी नहीं है।\n1. पसंद की चीज़ें कार्ट में डालकर ऑर्डर करें।\n2. अगले पेज पर आपको यूनिक ऑर्डर आईडी और पेमेंट की जानकारी मिलती है।\n3. पूरी रकम भेजकर वहीं ट्रांज़ैक्शन आईडी और स्क्रीनशॉट भेज दें।\n4. हमारी टीम जाँच करती है, उसके बाद ही पेमेंट कन्फर्म होता है।`,
    pay_nums: (rows) => `पेमेंट के नंबर (पहले ऑर्डर करें ताकि ऑर्डर आईडी मिल जाए, फिर ही पेमेंट भेजें):\n${rows}`,
    cod: 'कैश ऑन डिलीवरी नहीं है। ZHAM 100% एडवांस पेमेंट लेता है, इसलिए ऑर्डर तभी कन्फर्म होता है जब हम आपका पेमेंट जाँच लें।',
    del_free: 'डिलीवरी मुफ़्त है।', del_fee: (f, o) => `डिलीवरी चार्ज ${f} है${o ? ` और ${o} से ज़्यादा के ऑर्डर पर मुफ़्त है` : ''}।`,
    del_couriers: (c) => `हम पूरे पाकिस्तान में कूरियर जैसे ${c} से भेजते हैं।`, del_note: 'डिलीवरी का समय पेमेंट की पुष्टि के बाद व्हाट्सऐप पर बताया जाता है।',
    ret: (d) => `डिलीवरी के ${d} दिन के अंदर रिटर्न या एक्सचेंज की रिक्वेस्ट कर सकते हैं। ट्रैक ऑर्डर पेज पर अपना ऑर्डर आईडी डालकर रिटर्न फ़ॉर्म इस्तेमाल करें, या व्हाट्सऐप पर हमारी टीम को लिखें। पूरी जानकारी रिटर्न पॉलिसी पेज पर है।`,
    ret_off: 'अभी ऑनलाइन रिटर्न स्वीकार नहीं हो रहे। कृपया व्हाट्सऐप पर हमारी टीम को लिखें।',
    track: 'ट्रैक ऑर्डर पेज खोलें और ऑर्डर करने के बाद मिला ऑर्डर आईडी डालें। वहाँ पेमेंट और डिलीवरी की स्थिति दिखेगी।',
    order: (l) => `${l}\nऑर्डर करने का तरीका:\n1. अपना साइज़ और रंग चुनकर चीज़ कार्ट में डालें।\n2. कार्ट खोलें और चेकआउट दबाएँ।\n3. अपना नाम, फ़ोन नंबर और पूरा पता लिखकर ऑर्डर करें।\n4. अगले पेज की जानकारी से 100% एडवांस पेमेंट करें और ट्रांज़ैक्शन आईडी के साथ स्क्रीनशॉट भेजें।\n5. हम पेमेंट जाँचकर ऑर्डर कन्फर्म और रवाना करते हैं।`,
    contact: (n, x) => `हमारी टीम व्हाट्सऐप पर है: +${n}।${x}`,
    sale_intro: 'ये चीज़ें अभी सेल पर हैं:', sale_none: 'अभी स्टोर पर कोई सेल कीमत नहीं दिख रही।',
    coupon: 'अगर कूपन कोड है तो चेकआउट पर डालें। कोड यहाँ नहीं दिखते।',
    warr: 'मेरे पास प्रोडक्ट्स की वारंटी की जानकारी नहीं है। ऑर्डर से पहले व्हाट्सऐप पर हमारी टीम से पूछें।',
    gen: 'इस स्टोर की हर चीज़ ZHAM के नाम से बिकती है। मुझे वही पता है जो हर प्रोडक्ट पेज पर लिखा है, जैसे मटेरियल, केस और मूवमेंट। इससे ज़्यादा के लिए व्हाट्सऐप पर हमारी टीम जवाब दे सकती है।',
    copy_no: 'ZHAM दूसरे ब्रांड्स की कॉपी या रेप्लिका नहीं बेचता। यहाँ सब कुछ ZHAM के नाम से बिकता है।',
    care_none: (t, f) => `**${t}** की धुलाई की हिदायतें मेरे पास नहीं हैं।${f ? ` फ़ैब्रिक लिखा है: ${f}।` : ''} आने पर लेबल देख लें, या व्हाट्सऐप पर हमारी टीम से पूछें।`,
    care_has: (t, c) => `**${t}** की देखभाल की जानकारी: ${c}`,
    h_c: 'इसके लिए माफ़ी। यह मामला ठीक से सुलझना चाहिए, इसलिए कृपया व्हाट्सऐप पर हमारी टीम से सीधे बात करें। मैंने आपके लिए एक मैसेज तैयार कर दिया है, बस भेज दें।',
    h_h: 'बिल्कुल। हमारी टीम व्हाट्सऐप पर मौजूद है। मैंने मैसेज तैयार कर दिया है, बस भेज दें।',
    h_r: 'मौजूदा ऑर्डर का रिफंड, रिटर्न या एक्सचेंज हमारी टीम ऑर्डर जाँचने के बाद करती है। कृपया व्हाट्सऐप पर अपने ऑर्डर आईडी के साथ लिखें।',
    unknown: 'मुझे यह पूरी तरह समझ नहीं आया। घड़ियाँ या कपड़े ढूँढने, साइज़ चुनने, और पेमेंट, डिलीवरी और ऑर्डर के सवालों में मदद मिल सकती है। आप व्हाट्सऐप पर हमारी टीम से भी पूछ सकते हैं।',
    brand: (b) => `ZHAM सिर्फ़ अपनी घड़ियाँ और कपड़े बेचता है, इसलिए ${b} नहीं दिखा सकते। इसकी जगह ये देखें।`,
    lang_no: (n) => `अभी ${n} में चैट नहीं हो सकती। अंग्रेज़ी, उर्दू, रोमन उर्दू और हिन्दी में जवाब दे सकते हैं। ${n} के लिए व्हाट्सऐप पर हमारी टीम मदद कर सकती है।`,
    hello: 'नमस्ते! आज आप क्या देखना चाहेंगे?', salam: 'वालेकुम अस्सलाम! आज आप क्या देखना चाहेंगे?',
    thanks: 'कोई बात नहीं! और कुछ मदद चाहिए?', bye: 'ख़याल रखिए! जब भी ज़रूरत हो, मैं यहाँ हूँ।',
    okay: 'ठीक है। अब आप क्या करना चाहेंगे?', no_ok: 'कोई बात नहीं। इसके बजाय आप क्या करना चाहेंगे?',
    cart_empty: 'आपका कार्ट खाली है। घड़ियाँ या कपड़े देखना चाहेंगे?', cart_sum: (n, t) => `आपके कार्ट में ${n} आइटम हैं। अब तक का टोटल: ${t}।`,
    oops: 'माफ़ कीजिए, मुझसे कुछ गड़बड़ हो गई। दोबारा कोशिश करें, या व्हाट्सऐप पर हमारी टीम को लिखें।',
    listen_err: 'आवाज़ सुनाई नहीं दी। दोबारा कोशिश करें या मैसेज लिख दें।',
    mic_denied: 'इस साइट के लिए माइक्रोफ़ोन बंद है। ब्राउज़र सेटिंग्स में इजाज़त दें, या मैसेज लिख दें।',
    voice_note: 'वॉइस टाइपिंग आपका ब्राउज़र संभालता है। क्रोम में यह गूगल की सर्विस इस्तेमाल कर सकता है। शुरू करने के लिए माइक्रोफ़ोन दोबारा दबाएँ।',
    about_text: `**HAMA के बारे में**\nHAMA ZHAM की शॉपिंग असिस्टेंट है। यह ZHAM की अपनी प्रोडक्ट लिस्ट, कीमतों, स्टॉक और स्टोर पॉलिसियों से तय नियमों के मुताबिक जवाब देती है। यह प्रोडक्ट्स खुद से नहीं बनाती, और अनोखे सवाल समझने में चूक सकती है।\n**प्राइवेसी**\nयह चैट आपके ब्राउज़र में रहती है। HAMA आपकी भाषा, बजट और साइज़ सिर्फ़ इसी डिवाइस पर ${KEEP_DAYS} दिन तक याद रखती है और कुछ कहीं नहीं भेजती। अभी मिटाने के लिए मेन्यू में चैट साफ़ करें दबाएँ।`,
    cleared: 'चैट साफ़ हो गई। इस डिवाइस पर यह बातचीत भुला दी गई है।',
    wa_msg: (q) => `नमस्ते ZHAM, वेबसाइट पर HAMA से बातचीत हो रही थी, अब आपकी टीम से बात करनी है।${q ? ` मेरा आख़िरी मैसेज: “${q}”` : ''}`,
    wa_size: (t) => `नमस्ते ZHAM, ${t} के लिए मुझे कौन सा साइज़ लेना चाहिए?`
  };

  // a few short answers kept apart from the big table above
  Object.assign(T.en, {
    fine: 'I am doing well, thank you for asking! What can I help you find?',
    who: `I'm HAMA, ZHAM's shopping assistant. I am an automated helper, not a person. I can help you find watches and clothing, choose a size, and answer questions about orders, payment and delivery. If you would like a person, our team is on WhatsApp.`,
    cancel: 'Changes to an order that is already placed, such as cancelling it or changing the address, need our team. Please message them on WhatsApp with your Order ID.',
    new_none: 'I do not see any pieces marked as new arrivals right now.', best_none: 'I do not see best sellers marked right now.'
  });
  Object.assign(T.ro, {
    fine: 'Main theek hoon, poochne ka shukriya! Aap ko kya dhoondhne mein madad chahiye?',
    who: 'Main HAMA hoon, ZHAM ki shopping assistant. Main ek khudkaar madadgar hoon, insan nahi. Watches aur kapray dhoondhne, size chunne, aur orders, payment aur delivery ke sawalon mein madad ke liye hazir hoon. Kisi insan se baat karni ho to hamari team WhatsApp par hai.',
    cancel: 'Jo order ho chuka ho us mein tabdeeli, jaise cancel karna ya address badalna, hamari team karti hai. Barah-e-karam WhatsApp par apne Order ID ke saath likhein.',
    new_none: 'Abhi koi cheez naye arrival ke taur par nishan zada nahi hai.', best_none: 'Abhi best sellers nishan zada nahi hain.'
  });
  Object.assign(T.ur, {
    fine: 'میں ٹھیک ہوں، پوچھنے کا شکریہ! آپ کو کیا ڈھونڈنے میں مدد چاہیے؟',
    who: 'میں HAMA ہوں، ZHAM کی شاپنگ اسسٹنٹ۔ میں ایک خودکار مددگار ہوں، انسان نہیں۔ گھڑیاں اور کپڑے ڈھونڈنے، سائز چننے، اور آرڈرز، پیمنٹ اور ڈیلیوری کے سوالوں میں مدد کے لیے حاضر ہوں۔ کسی انسان سے بات کرنی ہو تو ہماری ٹیم واٹس ایپ پر ہے۔',
    cancel: 'جو آرڈر ہو چکا ہو اس میں تبدیلی، جیسے کینسل کرنا یا پتہ بدلنا، ہماری ٹیم کرتی ہے۔ براہِ کرم واٹس ایپ پر اپنے آرڈر آئی ڈی کے ساتھ لکھیں۔',
    new_none: 'ابھی کوئی چیز نئی آمد کے طور پر نشان زد نہیں ہے۔', best_none: 'ابھی بیسٹ سیلرز نشان زد نہیں ہیں۔'
  });
  Object.assign(T.hi, {
    fine: 'मैं ठीक हूँ, पूछने का शुक्रिया! आपको क्या ढूँढने में मदद चाहिए?',
    who: 'मैं HAMA हूँ, ZHAM की शॉपिंग असिस्टेंट। मैं एक ऑटोमैटिक मददगार हूँ, इंसान नहीं। घड़ियाँ और कपड़े ढूँढने, साइज़ चुनने, और ऑर्डर, पेमेंट और डिलीवरी के सवालों में मदद के लिए हाज़िर हूँ। किसी इंसान से बात करनी हो तो हमारी टीम व्हाट्सऐप पर है।',
    cancel: 'जो ऑर्डर हो चुका हो उसमें बदलाव, जैसे कैंसल करना या पता बदलना, हमारी टीम करती है। कृपया व्हाट्सऐप पर अपने ऑर्डर आईडी के साथ लिखें।',
    new_none: 'अभी कोई चीज़ नए अराइवल के तौर पर चिह्नित नहीं है।', best_none: 'अभी बेस्ट सेलर्स चिह्नित नहीं हैं।'
  });

  /* ================= what HAMA remembers (this browser only) ================= */
  const blank = () => ({ v: 1, ts: Date.now(), lang: 'en', theme: '', ctx: {}, flow: null, last: null, pid: '', msgs: [], vn: 0, lu: '' });
  let S = (() => { try { const o = Z.store.get(KEY, null); if (o && o.v === 1 && Date.now() - (o.ts || 0) < KEEP_DAYS * 864e5) return Object.assign(blank(), o); } catch (e) { } return blank(); })();
  const save = () => { S.ts = Date.now(); if (S.msgs.length > MAXMSG) S.msgs = S.msgs.slice(-MAXMSG); Z.store.set(KEY, S); };
  const tr = (k, ...a) => { const v = T[S.lang] && T[S.lang][k] != null ? T[S.lang][k] : T.en[k]; return typeof v === 'function' ? v(...a) : v; };

  /* ================= settings the owner controls ================= */
  const cfg = () => ((Z.settings || {}).home || {}).hama || {};
  const sto = () => (Z.settings || {}).store || {};
  const waNum = () => String(sto().whatsapp || '923043444895').replace(/\D/g, '') || '923043444895';
  const waLink = (text) => Z.waLink(waNum(), text);

  /* ================= small tools ================= */
  const eff = (p) => API.effPrice(p);
  const vStock = (v) => Math.max(0, Number(v && v.stock) || 0);
  const inStock = (p) => (p.variants || []).some((v) => vStock(v) > 0);
  const toks = (s) => Z.smart.toks(s);
  const norm = (s) => toks(s).join(' ');
  const pad = (s) => ' ' + norm(s) + ' ';
  const memo = new Map();
  const phr = (list) => { let m = memo.get(list); if (!m) { m = list.split('|').map(norm).filter(Boolean); memo.set(list, m); } return m; };
  const has = (n, list) => phr(list).some((x) => n.includes(' ' + x + ' '));
  const hits = (n, list) => phr(list).filter((x) => n.includes(' ' + x + ' '));
  const short = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const first = (s) => { s = String(s || '').replace(/\s+/g, ' ').trim(); const m = s.match(/^.{20,200}?[.!?](?=\s|$)/); return m ? m[0] : short(s, 160); };

  // the words that tell one kind of question from another (all four languages together)
  const LX = {
    greet: 'hi|hello|hey|hii|hiii|helo|hlw|hye|salam|salaam|slam|assalam o alaikum|assalam alaikum|assalamualaikum|assalamu alaikum|aoa|walaikum assalam|walekum assalam|namaste|namaskar|good morning|good evening|good afternoon|good night|adab|سلام|السلام علیکم|وعلیکم السلام|ہیلو|ہائے|नमस्ते|हेलो|हाय|सलाम|आदाब',
    salam: 'salam|salaam|slam|assalam|assalamualaikum|assalamu|aoa|walaikum|walekum|السلام|سلام|وعلیکم|सलाम|अस्सलाम|वालेकुम',
    thanks: 'thanks|thank you|thank u|thankyou|thx|tysm|shukriya|shukria|shukriah|meherbani|mehrbani|jazakallah|jazak allah|جزاک اللہ|شکریہ|مہربانی|धन्यवाद|शुक्रिया|मेहरबानी',
    bye: 'bye|goodbye|good bye|see you|khuda hafiz|khudahafiz|allah hafiz|allahhafiz|الوداع|خدا حافظ|اللہ حافظ|अलविदा|खुदा हाफिज|ख़ुदा हाफ़िज़',
    yes: 'yes|yeah|yep|yup|sure|ok|okay|okey|haan|han|ji|jee|ji haan|haanji|theek hai|thik hai|theek|thik|acha|accha|achha|bilkul|ہاں|جی|جی ہاں|ٹھیک ہے|اچھا|بالکل|हाँ|हां|जी|ठीक है|अच्छा|बिल्कुल',
    no: 'no|nope|nahi|nahin|nai|na|نہیں|نا|नहीं|ना',
    how: 'how are you|how are you doing|how do you do|kaise ho|kese ho|kaisay ho|kaise hain|kya haal|kia haal|aap kaise|آپ کیسے ہیں|کیسے ہو|کیا حال|कैसे हो|कैसे हैं|क्या हाल|आप कैसे',
    who: 'who are you|what are you|your name|what is your name|are you human|are you a human|are you real|are you a bot|are you bot|are you ai|are you a robot|are you robot|aap kaun|tum kaun|aap ka naam|apka naam|tumhara naam|tera naam|naam kya|aap insan|aap robot|آپ کون|تم کون|آپ کا نام|تمہارا نام|आप कौन|तुम कौन|आपका नाम|तुम्हारा नाम',
    human: 'real person|real human|human agent|talk to a person|speak to a person|talk to someone|speak to someone|talk to human|talk to an agent|talk to owner|speak to owner|agent|representative|manager|owner|staff|customer care|customer service|customer support|support team|call me|call back|callback|banda|bande|insan se|malik se|baat karni hai|baat karna hai|baat krni|baat krna|kisi se baat|انسان سے|مالک سے|بات کرنی|بات کرنا|کسٹمر کیئر|इंसान से|मालिक से|बात करनी|बात करना|कस्टमर केयर',
    complaint: 'complaint|complain|complained|complaints|shikayat|shikayet|fraud|scam|cheat|cheated|fake|dhoka|dhokha|dhoke|not happy|unhappy|disappointed|very bad|worst|terrible|horrible|rude|angry|bekar|bakwas|ghatiya|wrong item|wrong product|damaged|broken|defective|defect|toota|tuta|kharab|kharabi|late delivery|order is late|order late|late order|not received|didnt receive|did not receive|never received|havent received|not delivered|nahi mila|nahi aya|nahi aaya|abhi tak nahi|delayed|delay|شکایت|دھوکہ|دھوکا|فراڈ|خراب|ٹوٹا|نہیں ملا|نہیں آیا|بکواس|शिकायत|घटिया|धोखा|फ्रॉड|खराब|टूटा|नहीं मिला|नहीं आया',
    refund: 'refund|refunds|money back|paisay wapis|paise wapis|paisay wapas|paise wapas|paisa wapis|paisa wapas|wapas karo|wapis karo|ریفنڈ|رقم واپس|پیسے واپس|रिफंड|पैसे वापस',
    cancel: 'cancel|cancelled|cancellation|cancel karna|cancel karo|cancel krna|cancel kar do|کینسل|منسوخ|कैंसल|रद्द',
    change: 'change address|edit order|modify order|update order|change my order|address change|change number|wrong address|address galat|address badalna|ایڈریس تبدیل|पता बदलना',
    returns: 'return|returns|exchange|exchanges|replace|replacement|swap|change size|size change|wrong size|badalna|badalni|badlo|tabdeel|tabdili|واپسی|تبدیل|تبدیلی|ایکسچینج|ریٹرن|बदलना|बदलवाना|एक्सचेंज|वापसी|रिटर्न',
    cod: 'cod|cash on delivery|cash on|pay on delivery|payment on delivery|delivery par payment|delivery pe payment|delivery per payment|delivery ke baad|delivery k baad|baad mein payment|baad me payment|after delivery payment|cash delivery|کیش آن ڈیلیوری|ڈیلیوری پر|कैश ऑन डिलीवरी|डिलीवरी पर',
    payment: 'payment|payments|pay|paid|advance|advance payment|easypaisa|easy paisa|jazzcash|jazz cash|jazzkash|bank transfer|bank account|how to pay|kaise pay|pay kaise|payment kaise|paise kaise|paisay kaise|ادائیگی|پیمنٹ|ایزی پیسہ|ایزی پیسا|جاز کیش|पेमेंट|भुगतान|ईज़ीपैसा|जैज़कैश',
    number: 'number|nambar|nmbr|account|acount|where to send|kahan bhej|kis number|kis account|نمبر|اکاؤنٹ|नंबर|खाता',
    delivery: 'delivery|deliver|delivered|shipping|ship|shipped|courier|tcs|leopards|dispatch|dispatched|kitne din|kitne dino|kitnay din|kab tak|kab milega|kab ayega|kab aaega|kab pohnchega|ڈیلیوری|شپنگ|کورئیر|کتنے دن|کب تک|डिलीवरी|शिपिंग|कूरियर|कितने दिन|कब तक',
    track: 'track|tracking|trace|order status|where is my order|order kahan|order kab|mera order|parcel kahan|parcel status|ٹریک|ٹریکنگ|آرڈر کہاں|ट्रैक|ट्रैकिंग|ऑर्डर कहाँ',
    order: 'order|orders|how to order|how do i order|how can i order|how to buy|how do i buy|how can i buy|place an order|place order|order kaise|order kese|order kaisay|order krna|order karna|order karne|kaise order|kaise khareedu|kaise kharidun|buy kaise|khareedna|kharidna|checkout|check out|order now|buy now|confirm order|complete order|آرڈر کیسے|کیسے خریدیں|کیسے آرڈر|آرڈر کرنا ہے|آرڈر دینا ہے|ऑर्डर कैसे|कैसे खरीदें|ऑर्डर करना है|ऑर्डर देना है',
    contact: 'contact|contact number|phone number|phone no|mobile number|whatsapp number|whatsapp|watsapp|whats app|email|e mail|address|location|where are you|where is your shop|shop address|store address|showroom|رابطہ|فون نمبر|واٹس ایپ|ایڈریس|پتہ|संपर्क|व्हाट्सऐप|पता|फोन नंबर',
    warranty: 'warranty|guarantee|guaranty|waranty|garanty|warrenty|وارنٹی|گارنٹی|वारंटी|गारंटी',
    genuine: 'original|genuine|authentic|asli|asal|اصلی|असली',
    copy: 'copy|replica|first copy|master copy|aaa|7a|clone|duplicate|کاپی|ریپلیکا|कॉपी|रेप्लिका',
    discount: 'discount|discounts|offer|offers|sale|coupon|promo|promo code|voucher|deal|deals|chhoot|chhot|choot|رعایت|آفر|چھوٹ|کوپن|छूट|ऑफर|डिस्काउंट|कूपन',
    stockq: 'stock|in stock|available|availability|sold out|out of stock|restock|milega|milegi|mil jayega|available hai|stock mein|stock me|stock hai|اسٹاک|دستیاب|ملے گا|ملے گی|स्टॉक|उपलब्ध|मिलेगा|मिलेगी',
    priceq: 'price|prices|cost|how much|rate|rates|kitne ka|kitni ka|kitna|kitni|kitne|kya rate|qeemat|keemat|qimat|قیمت|ریٹ|کتنے کا|کتنی|कीमत|दाम|रेट|कितने का|कितना',
    sizeq: 'size|sizes|sizing|size chart|measurement|measurements|chest|waist|length|shoulder|fit|fitting|which size|what size|kon sa size|kaunsa size|konsa size|size kya|size konsa|naap|naapna|seena|chaati|kamar|lambai|سائز|ناپ|سینہ|چھاتی|کمر|لمبائی|فٹنگ|साइज़|साइज|नाप|सीना|छाती|कमर|लंबाई|फिटिंग',
    compare: 'compare|comparison|versus|vs|difference|differences|which is better|konsi behtar|kaunsi behtar|farq|muqabla|moazna|مقابلہ|موازنہ|فرق|بہتر|तुलना|फर्क|बेहतर',
    look: 'complete look|complete the look|complete outfit|goes with|go with|pair with|pairs with|suit with|wear with|match with|matching|kis ke sath|kis k sath|kis ke saath|match karo|match kare|میچنگ|میچ کرو|मैचिंग|मैच करो',
    gift: 'gift|gifts|present|birthday|anniversary|wedding|shaadi|shadi|eid|valentine|surprise|tohfa|tohfay|tuhfa|تحفہ|شادی|عید|سالگرہ|तोहफा|तोहफ़ा|गिफ्ट|शादी|ईद|जन्मदिन',
    reco: 'recommend|recommendation|recommendations|suggest|suggestion|suggestions|advice|advise|what should i buy|what to buy|best for me|sujhao|tajweez|kya lun|kya lena chahiye|kuch acha|تجویز|تجاویز|مشورہ|کیا لوں|सुझाव|सलाह|क्या लूँ',
    care: 'care|wash|washing|iron|ironing|shrink|shrinkage|dhona|dhulai|دھونا|دھلائی|धोना|धुलाई',
    fabricq: 'fabric|material|kapra kaisa|kapda kaisa|fabric kya|material kya|فیبرک|کپڑا کیسا|फैब्रिक|मटेरियल',
    cartq: 'cart|my cart|view cart|show cart|basket|my bag|mera cart|کارٹ|میرا کارٹ|कार्ट|मेरा कार्ट',
    add: 'add to cart|add to bag|add this|add it|put in cart|put it in|cart mein daalo|cart mein daal do|cart me daal do|cart me dal do|cart mein dal do|cart mein add|cart me add|daal do|dal do|le lo|lena hai|le lunga|le lungi|کارٹ میں ڈالو|کارٹ میں ڈال دو|کارٹ میں ایڈ|لینا ہے|कार्ट में डालो|कार्ट में डाल दो|लेना है|खरीदना है',
    addv: 'add|put|buy|purchase|order|take|get me|ill take|i will take|kharid lo|khareed lo|kharid do|khareed do|kharidna|khareedna|ڈالو|ڈال دو|ڈالیں|خرید لو|خریدنا|ایڈ|डालो|डाल दो|खरीद लो|खरीदना|एड',
    detail: 'detail|details|spec|specs|specification|specifications|tell me about|more info|information|description|tafseel|tafsilat|batao iske baare|تفصیل|تفصیلات|विवरण|जानकारी',
    similar: 'similar|like this|like it|same as|alternative|alternatives|milta julta|milti julti|aisa hi|aisi hi|isi jaisa|isi tarah|ملتا جلتا|ملتی جلتی|ایسا ہی|ایسی ہی|मिलता जुलता|मिलती जुलती|ऐसा ही|ऐसी ही',
    bestq: 'best seller|best sellers|bestseller|bestsellers|best selling|top selling|most popular|popular|trending|mashhoor|مقبول|مشہور|बेस्ट सेलर|बेस्ट सेलर्स|लोकप्रिय',
    newq: 'new arrival|new arrivals|newest|latest|just in|naya|nayi|naye|new|نیا|نئی|نئے|नया|नई|नए|नवीनतम',
    more: 'more|show more|see more|next|aur dikhao|aur dikhayein|aur dikhaiye|mazeed|مزید|और दिखाओ|और दिखाएँ',
    cheaper: 'cheaper|cheapest|lower price|less price|sasta|sasti|saste|sastay|kam price|kam qeemat|سستا|سستی|कम कीमत|सस्ता|सस्ती',
    menu: 'menu|main menu|start over|restart|home|shuru|شروع|मेन्यू|शुरू',
    langask: 'speak|talk|chat|reply|answer|language|zubaan|zuban|bol|bolo|baat|jawab|زبان|بولو|بات|जवाब|भाषा|बोल',
    anyw: 'any|anything|everything|all|either|both|dono|koi bhi|kuch bhi|sab|سب|دونوں|کوئی بھی|کچھ بھی|दोनों|कोई भी|कुछ भी|सब',
    both: 'both|dono|all|everything|sab|دونوں|سب|दोनों|सब',
    nobudget: 'any budget|no budget|budget nahi|koi budget|koi bhi budget|show everything|no limit|بجٹ نہیں|کوئی بھی بجٹ|बजट नहीं|कोई भी बजट',
    occ_every: 'everyday|daily|casual|roz|روز|روزمرہ|रोज|रोज़|रोज़ाना',
    occ_formal: 'office|formal|business|interview|meeting|دفتر|آفس|فارمل|ऑफिस|फॉर्मल',
    occ_party: 'party|wedding|shaadi|shadi|dawat|function|reception|مہندی|شادی|پارٹی|दावत|पार्टी|शादी',
    occ_gift: 'gift|present|tohfa|tohfay|تحفہ|तोहफा|तोहफ़ा|गिफ्ट',
    occ_any: 'just browsing|just looking|browsing|bas dekh|sirf dekh|dekhna hai|بس دیکھ|صرف دیکھ|बस देख|सिर्फ देख',
    brands: 'rolex|omega|casio|gshock|fossil|seiko|citizen|tissot|titan|timex|rado|patek|philippe|audemars|piguet|cartier|breitling|tag heuer|hublot|panerai|longines|tudor|hamilton|swatch|invicta|diesel|armani|michael kors|daniel wellington|nike|adidas|puma|gucci|prada|zara|levis|levi|uniqlo|ralph lauren|lacoste|tommy|calvin klein|jordan|reebok|under armour|khaadi|gul ahmed|sapphire|alkaram|bonanza|outfitters|breakout|junaid jamshed|maria b|sana safinaz|nishat|edenrobe|bareeze|asim jofa|agha noor|zellbury|baroque|رولیکس|کاسیو|نائکی|اڈیڈاس|खादी|रोलेक्स|कैसियो|नाइकी|अडिडास'
  };
  const LANGWORDS = [['punjabi|panjabi|پنجابی|ਪੰਜਾਬੀ|पंजाबी', 'Punjabi'], ['pashto|pushto|پشتو|पश्तो', 'Pashto'], ['sindhi|سندھی|सिंधी', 'Sindhi'], ['saraiki|seraiki|سرائیکی|सराइकी', 'Saraiki'], ['balochi|baluchi|بلوچی|बलोची', 'Balochi']];
  const NEUTRAL = new Set(['black', 'white', 'grey', 'gray', 'navy', 'beige', 'brown', 'ivory', 'stone', 'cream', 'charcoal', 'khaki', 'tan', 'silver', 'pearl', 'midnight']);
  const OCC = {
    every: { cat: /casual|t-?shirt|tee|classic|everyday/i, words: /everyday|casual|daily|comfort/i },
    formal: { cat: /formal|shirt|trouser|classic|dress|suit/i, words: /formal|office|business|classic|elegant/i },
    party: { cat: /luxury|formal|dress|evening/i, words: /party|wedding|evening|luxury|occasion|elegant|dress/i },
    gift: { cat: /^$/, words: /gift/i }
  };
  // helper words that say nothing about what to look for; they are dropped before the shop search runs
  const FILL = new Set(toks('i want need looking look for to get buy suggest suggestion suggestions recommend recommendation recommendations can you could would do does what which where how is are am be your our there any some options option ideas idea tell about give find search browse see view pick choose select like love prefer strap band dial face case colour color rang style design type kind model piece pieces item items product products collection something anything good nice beautiful stylish pasand pasandida acha accha achi achhi behtareen mast zabardast kuch koi cheez cheezein cheeze batao bataiye btao bataen dekhna dekhni dekhein dekho kholo chahta chahti chahte chahun chahoon dhoondh dhundh talash sab sabhi bhi bas phir abhi yaar bhai janab plz pls hama zham store shop online website please sir madam dear bro hello hi hey salam').concat(['plz']));

  // detect the language of a typed message: Hindi and Urdu by script, Roman Urdu by its everyday words
  const RO = new Set(toks('kya kia hai hain hay hy nahi nahin mujhe mjhe mujhy mujhko chahiye chahye chahie chaiye dikhao dikhaiye dikhana batao bataiye bataen btao kitna kitni kitne kaisa kaisi kaise kese kahan kahaan kab kyun kyu aap apka apki aapka aapki mera meri mere hamara hamari shukriya shukria salam assalam aoa bhai yaar janab haan acha accha achha theek thik bohat bohot bahut buhat zyada ziada sasta sasti mehnga mehngi ghari ghadi kapray kapre kapra kapda libas rang wala wali wale lena lene dena dein karna karen karein krna kijiye kijye karo kro milega milegi milta milti hoga hogi konsa konsi kaunsa kaunsi kaun abhi phir lekin magar aur sath saath bhejo bhej kholo dekhna dekhein dekhain dekho dikha liye liya isko iska iski isse usko uska hoon hun sab kuch koi kisi bhi tha thi hum tum woh yeh'));
  const EN = new Set(toks('the is are what which how do you want need looking for show me with under below price your please can could would have has it this that and of in on to my any some best good new'));
  const detect = (text, prev) => {
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    if (/[\u0600-\u06FF]/.test(text)) return 'ur';
    let ro = 0, en = 0; toks(text).forEach((w) => { if (RO.has(w)) ro++; else if (EN.has(w)) en++; });
    if (ro >= 1 && ro >= en - 1) return 'ro';
    if (en >= 1) return 'en';
    return String(text).split(/\s+/).filter(Boolean).length >= 3 ? 'en' : (prev || 'en');       // three plain words with no Roman Urdu in them: English. A very short message keeps the language so far.
  };

  // minimal formatting: bold, line breaks and safe links
  const fmt = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|[a-z0-9._\/?=&#%-]+)\)/gi, (m, t, u) => `<a href="${u}"${/^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`)
    .replace(/\n/g, '<br>');

  /* ================= the catalogue ================= */
  let CAT = [], ALL = [], CATAT = 0;
  /* Brand guard. ZHAM sells only its own watches and clothing, so HAMA never shows, compares, recommends or adds to the cart a product that carries another maker's name,
     a famous watch model name, or the word "replica" / "first copy" in its name, web address, style or text. The shop pages are the owner's own business and are not touched here.
     Only words can be checked: a logo inside a photo cannot be read. A short own-brand name such as "Sapphire" or "Titan" is deliberately not on these lists. */
  const TM_BRAND = 'rolex|casio|g[\\s-]*shock|seiko|tissot|patek[\\s-]*philippe|audemars[\\s-]*piguet|cartier|breitling|tag[\\s-]*heuer|hublot|panerai|longines|invicta|daniel[\\s-]*wellington|michael[\\s-]*kors|nike|adidas|puma|gucci|prada|uniqlo|ralph[\\s-]*lauren|lacoste|tommy[\\s-]*hilfiger|calvin[\\s-]*klein|reebok|under[\\s-]*armou?r|khaadi|gul[\\s-]*ahmed|alkaram|junaid[\\s-]*jamshed|sana[\\s-]*safinaz|edenrobe|bareeze|asim[\\s-]*jofa|agha[\\s-]*noor|zellbury|replica|(?:first|master|super|mirror)[\\s-]*copy';
  const TM_NAME_ONLY = 'omega|tudor|hamilton|swatch|armani|levi[\\u2019\']?s|diesel';                // clear in a product name, too loose to search in free text ("colour swatch")
  const TM_MODEL = 'datejust|submariner|daytona|yacht[\\s-]*master|oyster[\\s-]*perpetual|sea[\\s-]*dweller|sky[\\s-]*dweller|land[\\s-]*dweller|gmt[\\s-]*master|speedmaster|seamaster|royal[\\s-]*oak';   // watch model names, checked on watches only
  const TM_NATIVE = ['رولیکس', 'کاسیو', 'نائکی', 'اڈیڈاس', 'रोलेक्स', 'कैसियो', 'नाइकी', 'अडिडास'];
  const tmRe = (s) => new RegExp('(?:^|[^a-z0-9])(?:' + s + ')(?![a-z0-9])', 'i');
  const TM_RE = tmRe(TM_BRAND), TM_RE_NAME = tmRe(TM_BRAND + '|' + TM_NAME_ONLY), TM_RE_MODEL = tmRe(TM_MODEL);
  const tmHit = (p) => {
    const nm = [p.title, p.slug, p.sku, p.category, p.category_name].join(' ').toLowerCase(), tx = String(p.description || '').toLowerCase();
    return TM_RE_NAME.test(nm) || TM_RE.test(tx) || (p.type !== 'clothing' && (TM_RE_MODEL.test(nm) || TM_RE_MODEL.test(tx))) || TM_NATIVE.some((w) => nm.includes(w) || tx.includes(w));
  };
  // prices and stock always come from the store itself; the list is read again when it is more than 5 minutes old, so a long-open tab never shows old stock
  const cat = async () => {
    if ((CAT.length || ALL.length) && Date.now() - CATAT < 3e5) return CAT;
    try { const l = (await API.products()) || []; if (l.length || !ALL.length) { ALL = l; CAT = l.filter((p) => !tmHit(p)); CATAT = Date.now(); } } catch (e) { if (!ALL.length) { ALL = []; CAT = []; } }
    return CAT;
  };
  const byId = (id) => CAT.find((p) => String(p.id) === String(id));
  const byAny = (id) => ALL.find((p) => String(p.id) === String(id));      // used only for the cart: a line the visitor added in the shop keeps its real price in the total
  const colorsAll = (p) => [...new Set((p.variants || []).map((v) => v.color))];
  const colorsOf = (p, onlyStock) => [...new Set((p.variants || []).filter((v) => v.color && (!onlyStock || vStock(v) > 0)).map((v) => v.color))];
  const SZ = ['xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '2xl', '3xl', '4xl', '5xl'];
  const szRank = (s) => { const i = SZ.indexOf(String(s).toLowerCase()); return i >= 0 ? i : isNaN(+s) ? 99 : 100 + +s; };
  const sizesOf = (p, color) => [...new Set((p.variants || []).filter((v) => v.size && (color == null || (v.color || '') === color)).map((v) => v.size))].sort((a, b) => szRank(a) - szRank(b) || String(a).localeCompare(String(b)));
  const sizesIn = (p, color) => sizesOf(p, color).filter((s) => (p.variants || []).some((v) => v.size === s && (color == null || (v.color || '') === color) && vStock(v) > 0));
  // colour words the shop search understands (English, Roman Urdu, Urdu, Hindi), so "kali" finds a Black variant
  const COLMAP = new Map();
  [['black', 'black kala kaala kali kaali siyah काला काली کالا کالی سیاہ'], ['white', 'white safaid safed sufaid सफेद سفید'], ['gold', 'gold golden sunehri sunehra sona सुनहरा सुनहरी सोना سنہری سونا'],
    ['silver', 'silver chandi chaandi चांदी चाँदी چاندی'], ['blue', 'blue neela nila नीला نیلا'], ['red', 'red laal lal surkh लाल لال سرخ'], ['green', 'green hara sabz हरा ہرا سبز'],
    ['brown', 'brown bhura bura भूरा بھورا'], ['grey', 'grey gray slate sleti स्लेटी سرمئی']].forEach(([c, ws]) => toks(ws + ' ' + c).forEach((w) => { if (!COLMAP.has(w)) COLMAP.set(w, c); }));
  const colSet = (name) => new Set(toks(name).map((t) => COLMAP.get(t) || t));
  const variantOk = (v, c) => vStock(v) > 0 && (!c.colors || !c.colors.length || c.colors.every((x) => colSet(v.color).has(x))) && (!c.size || String(v.size).toLowerCase() === String(c.size).toLowerCase());
  const okVariant = (p, c) => (p.variants || []).some((v) => variantOk(v, c));
  const priceText = (p) => p.sale_price ? `${money(p.sale_price)} (${tr('was')} ${money(p.price)}, −${Math.round((1 - p.sale_price / p.price) * 100)}%)` : money(p.price);
  const stockText = (p) => {
    if (!inStock(p)) return tr('sold_out');
    const L = [tr('in_stock')], col = colorsOf(p, true); if (col.length) L.push(`${tr('colours')}: ${col.join(', ')}`);
    if (p.type === 'clothing') { const sz = sizesIn(p); if (sz.length) L.push(`${tr('sizes')}: ${sz.join(' ')}`); }
    const low = (p.variants || []).filter((v) => vStock(v) > 0 && vStock(v) <= 3).slice(0, 2).map((v) => `${[v.color, v.size].filter(Boolean).join(' / ')}: ${tr('low_left', vStock(v))}`);
    return L.join('\n') + (low.length ? '\n' + low.join('\n') : '');
  };
  const joinOr = (arr) => arr.join(` ${tr('or')} `);
  const bandLabel = (b) => b.min == null ? tr('b_under', b.max) : b.max == null ? tr('b_above', b.min) : tr('b_range', b.min, b.max);

  /* ================= building an answer ================= */
  const R = (t, o) => Object.assign({ t, ids: [], chips: [] }, o || {});
  const chip = (l, c, extra) => Object.assign({ l, c }, extra || {});
  const link = (l, h, ext) => ({ l, h, x: !!ext });          // a link to another site (stored as is)
  const pg = (l, p) => ({ l, p });                            // a link to a page of this site (worked out when it is drawn, because the path depends on the page)
  const waChip = (text) => link(tr('c_wa'), waLink(text == null ? tr('wa_msg', '') : text), true);
  const tail = () => [chip(tr('c_menu'), '@menu'), waChip()];
  const menuChips = () => [chip(tr('m_w'), '@w'), chip(tr('m_c'), '@c'), chip(tr('m_all'), '@all'), chip(tr('m_reco'), '@reco')];
  const policyChips = (skip) => [['c_pay', '@pay'], ['c_del', '@del'], ['c_ret', '@ret'], ['c_track', '@track']].filter((x) => x[1] !== skip).map((x) => chip(tr(x[0]), x[1]));
  const pickChips = () => { const ids = (S.last && S.last.ids || []).slice(0, 3).map(byId).filter(Boolean); return ids.map((p) => chip(p.title, '@pick:' + p.id)).concat(tail()); };
  const lastList = (n) => ((S.last && S.last.ids) || []).slice(0, n).map(byId).filter(Boolean);
  const focus = () => byId(S.pid);
  const focusFor = (type) => { const f = focus(); if (f && f.type === type) return f; return lastList(8).find((p) => p.type === type) || null; };
  const enc = encodeURIComponent;

  // ranking: what is popular and in stock first, then what suits the occasion, then what this person looked at before
  const occScore = (p, k) => { const o = OCC[k]; if (!o) return 0; let s = 0; if (o.cat.test([p.category, p.category_name].join(' '))) s += 3; if (o.words.test([p.title, p.description].join(' '))) s += 1.5;
    if (k === 'gift') s += (p.is_bestseller ? 2 : 0) + (p.is_featured ? 1.5 : 0) + (p.sale_price ? .5 : 0); return s; };
  const seenCats = () => { const ids = new Set([...Z.recent.ids(), ...Z.wish.ids()]); return new Set(CAT.filter((p) => ids.has(p.id)).map((p) => p.category)); };
  const rank = (list, ctx) => { const sc = seenCats(); return list.map((p) => [Z.smart.pop(p) + (ctx && ctx.occ ? occScore(p, ctx.occ) : 0) + (sc.has(p.category) ? 1.2 : 0), p]).sort((a, b) => b[0] - a[0] || eff(a[1]) - eff(b[1])).map((x) => x[1]); };
  // choose pieces for a person's answers; never anything that is sold out, never a colour or size that is not in stock
  const select = (ctx) => {
    const f = { type: ctx.type || '', gender: ctx.gender || '', min: ctx.min == null ? null : ctx.min, max: ctx.max == null ? null : ctx.max };
    const base = Z.smart.pick(CAT, f).filter((p) => inStock(p) && okVariant(p, ctx));
    let list = base.filter((p) => !ctx.kind || p.category === ctx.kind), relaxed = '';
    if (!list.length && ctx.kind) { list = base; relaxed = 'kind'; }
    if (!list.length && (f.min != null || f.max != null)) {
      const bound = f.max != null ? f.max : f.min, any = Z.smart.pick(CAT, { type: f.type, gender: f.gender }).filter((p) => inStock(p) && okVariant(p, ctx));
      list = any.slice().sort((a, b) => Math.abs(eff(a) - bound) - Math.abs(eff(b) - bound)).slice(0, 6); relaxed = 'price';
    }
    return { list: relaxed === 'price' ? list : rank(list, ctx), relaxed };
  };
  const describe = (ctx) => {
    const d = [];
    if (ctx.colors && ctx.colors.length) d.push(ctx.colors.map(cap).join(' / '));
    if (ctx.type) d.push(tr(ctx.type === 'watches' ? 'd_w' : 'd_c')); else if (ctx.both) d.push(`${tr('d_w')} + ${tr('d_c')}`);
    if (ctx.gender) d.push(tr(ctx.gender === 'men' ? 'd_men' : 'd_women'));
    if (ctx.kind) { const p = CAT.find((x) => x.category === ctx.kind); if (p && p.category_name) d.push(p.category_name); }
    if (ctx.min != null && ctx.max != null) d.push(tr('d_range', ctx.min, ctx.max)); else if (ctx.max != null) d.push(tr('d_upto', ctx.max)); else if (ctx.min != null) d.push(tr('d_from', ctx.min));
    if (ctx.occ && ctx.occ !== 'any') d.push(tr('d_' + ctx.occ));
    return d.join(', ');
  };
  // show a list as cards (three at a time) with the right follow-up buttons
  const present = (list, o) => {
    o = o || {}; const shown = list.slice(0, PAGE), ctx = o.ctx || {};
    S.last = { ids: list.map((p) => p.id), shown: shown.length, ctx: Object.assign({}, ctx) }; if (shown[0]) S.pid = shown[0].id;
    const chips = [];
    if (list.length > shown.length) chips.push(chip(tr('c_more'), '@more'));
    if (shown.length >= 2 && new Set(shown.map((p) => p.type)).size === 1) chips.push(chip(tr('c_cmp'), '@cmp'));
    if (ctx.type || ctx.gender) chips.push(chip(tr('c_budget'), '@budget'), chip(tr('c_cheaper'), '@cheaper'));
    chips.push(...tail());
    return R((o.notes || []).filter(Boolean).join('\n'), { ids: shown.map((p) => p.id), chips });
  };

  Object.assign(T.en, { max10: 'You can order up to 10 of one item at a time. For a bigger order please message our team on WhatsApp.', lowest: 'That is already the lowest price I have for this search.', c_nums: 'Payment numbers', c_say: 'Tell me more' });
  Object.assign(T.ro, { max10: 'Aap ek cheez ke 10 tak ek waqt mein order kar sakte hain. Bare order ke liye hamari team ko WhatsApp par likhein.', lowest: 'Is talash mein ab yahi sab se kam qeemat hai.', c_nums: 'Payment ke number', c_say: 'Mazeed batayein' });
  Object.assign(T.ur, { max10: 'آپ ایک چیز کے دس تک ایک وقت میں آرڈر کر سکتے ہیں۔ بڑے آرڈر کے لیے ہماری ٹیم کو واٹس ایپ پر لکھیں۔', lowest: 'اس تلاش میں اب یہی سب سے کم قیمت ہے۔', c_nums: 'پیمنٹ کے نمبر', c_say: 'مزید بتائیں' });
  Object.assign(T.hi, { max10: 'आप एक चीज़ के दस तक एक बार में ऑर्डर कर सकते हैं। बड़े ऑर्डर के लिए हमारी टीम को व्हाट्सऐप पर लिखें।', lowest: 'इस खोज में अब यही सबसे कम कीमत है।', c_nums: 'पेमेंट के नंबर', c_say: 'और बताएँ' });

  /* ================= reading what was typed ================= */
  const digits = (s) => String(s).replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, (c) => c.charCodeAt(0) - 0x6F0).replace(/[\u0966-\u096F]/g, (c) => c.charCodeAt(0) - 0x966);
  // "paanch hazar" / "پانچ ہزار" / "five thousand" -> 5000, so budgets said in words still work
  const NUMW = { ek: 1, aik: 1, ایک: 1, एक: 1, one: 1, do: 2, دو: 2, दो: 2, two: 2, teen: 3, تین: 3, तीन: 3, three: 3, char: 4, chaar: 4, چار: 4, चार: 4, four: 4, panch: 5, paanch: 5, پانچ: 5, पांच: 5, पाँच: 5, five: 5,
    chhe: 6, chhah: 6, چھ: 6, छह: 6, छः: 6, six: 6, saat: 7, سات: 7, सात: 7, seven: 7, aath: 8, آٹھ: 8, आठ: 8, eight: 8, nau: 9, نو: 9, नौ: 9, nine: 9, das: 10, دس: 10, दस: 10, ten: 10,
    pandrah: 15, پندرہ: 15, पंद्रह: 15, fifteen: 15, bees: 20, بیس: 20, बीस: 20, twenty: 20, pachees: 25, پچیس: 25, पच्चीस: 25, tees: 30, تیس: 30, तीस: 30, thirty: 30, chalees: 40, چالیس: 40, चालीस: 40, forty: 40, pachas: 50, پچاس: 50, पचास: 50, fifty: 50 };
  const numWords = (s) => String(s).replace(/(^|[^\p{L}\p{M}\p{N}])([\p{L}\p{M}]+)\s+(?:hazar|hazaar|thousand|ہزار|هزار|हज़ार|हजार)(?![\p{L}\p{M}])/giu, (m, pre, w) => NUMW[w.toLowerCase()] ? pre + NUMW[w.toLowerCase()] * 1000 : m).replace(/ہزار/g, 'هزار');
  const only = (n, list) => { if (!n.trim()) return false; let s = n; phr(list).sort((a, b) => b.length - a.length).forEach((x) => { s = s.split(' ' + x + ' ').join('  '); }); return !s.replace(/\b(?:hama|please|plz|pls|ji|jee|sir|madam|dear|bro|yaar)\b/g, ' ').trim(); };
  const REL = { women: 'wife|biwi|bivi|بیوی|बीवी|पत्नी|mother|mom|mum|ammi|amma|ماں|امی|माँ|मां|sister|behan|bahan|بہن|बहन|girlfriend|daughter|beti|بیٹی|बेटी', men: 'husband|shohar|shauhar|miyan|شوہر|पति|father|dad|abbu|abu|ابو|पापा|brother|bhai|بھائی|भाई|boyfriend|son|beta|بیٹا|बेटा' };

  // which of ZHAM's own pieces a message points at: by name, by "the second one", or the one just discussed
  let dfSig = '', DF = new Map(), CATW = new Set();
  const dfInit = () => {
    const sig = CAT.length + ':' + (CAT[0] ? CAT[0].id : '');
    if (sig === dfSig) return; dfSig = sig; DF = new Map(); CATW = new Set();
    CAT.forEach((p) => { new Set(toks(p.title)).forEach((w) => DF.set(w, (DF.get(w) || 0) + 1)); toks([p.type, p.gender, p.category_name, String(p.category || '').replace(/-/g, ' ')].join(' ')).forEach((w) => CATW.add(w)); });
  };
  const nameScore = (p, set) => {
    const tt = [...new Set(toks(p.title))]; if (!tt.length) return 0;
    const common = tt.filter((w) => set.has(w)); if (!common.length) return 0;
    const uniq = common.filter((w) => DF.get(w) === 1 && !COLMAP.has(w) && !CATW.has(w) && !NEUTRAL.has(w) && !SPECTOK.has(w));   // a material or movement word (leather, steel...) is a wish, not a product name
    const full = common.length === tt.length;
    return full || uniq.length ? (full ? 3 : 0) + uniq.length * 2 + common.length / tt.length : 0;
  };
  const namesIn = (text) => { dfInit(); const set = new Set(toks(text)); if (!set.size) return []; return CAT.map((p) => [nameScore(p, set), p]).filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]).map((x) => x[1]); };
  const ORD = [['first|1st|pehla|pehli|pahla|pahli|پہلا|پہلی|पहला|पहली', 0], ['second|2nd|dusra|dusri|doosra|doosri|دوسرا|دوسری|दूसरा|दूसरी', 1], ['third|3rd|teesra|teesri|تیسرا|تیسری|तीसरा|तीसरी', 2]];
  const whichOne = (text, n, type) => {
    const nm = namesIn(text).filter((p) => !type || p.type === type); if (nm[0]) return nm[0];
    const li = lastList(PAGE + 3);
    for (const [list, i] of ORD) if (has(n, list) && li[i] && (!type || li[i].type === type)) return li[i];
    return type ? focusFor(type) : focus();
  };

  // wishes about the material, movement, fit and case size, checked against what the product page says
  const SPECS = [
    ['leather', 'leather|chamra|chamda|چمڑا|چمڑے|चमड़ा|चमड़े', 'leather'], ['steel', 'steel|stainless|سٹیل|स्टील', 'steel|stainless'], ['mesh', 'mesh', 'mesh'], ['bracelet', 'bracelet|metal strap|chain', 'bracelet|chain|mesh|steel|metal'],
    ['canvas', 'canvas|nylon|fabric strap', 'canvas|nylon'], ['silicone', 'silicone|rubber', 'silicone|rubber'], ['automatic', 'automatic|mechanical|self winding', 'automatic|mechanical'], ['quartz', 'quartz|battery', 'quartz'],
    ['chronograph', 'chronograph', 'chronograph'], ['cotton', 'cotton|kapas|کاٹن|سوتی|कॉटन|सूती', 'cotton'], ['linen', 'linen|لینن|लिनन', 'linen'], ['wool', 'wool|woolen|woollen|اون|ऊन', 'wool'], ['silk', 'silk|satin|ریشم|रेशम|सिल्क', 'silk|satin'],
    ['lawn', 'lawn', 'lawn'], ['crepe', 'crepe', 'crepe'], ['denim', 'denim|jeans', 'denim'], ['slim', 'slim|slim fit', 'slim'], ['relaxed', 'relaxed|loose|oversized', 'relaxed|loose|oversized'], ['tapered', 'tapered', 'tapered']
  ];
  const hay = (p) => pad([p.title, p.description, p.category_name].concat(Object.values(p.specs || {})).join(' '));
  const specFilter = (list, text, n) => {
    let out = list, miss = '';
    SPECS.forEach(([word, ask, have]) => { if (!has(n, ask)) return; const f = out.filter((p) => has(hay(p), have)); if (f.length) out = f; else if (!miss) miss = word; });
    const mm = String(text).match(/(\d{2})\s*mm\b/i);
    if (mm) { const f = out.filter((p) => new RegExp('(^|[^\\d])' + mm[1] + '\\s*mm', 'i').test((p.specs || {}).Case || '')); if (f.length) out = f; else if (!miss) miss = mm[1] + ' mm'; }
    return { list: out, miss };
  };

  /* ================= cart ================= */
  const cartInfo = () => { const items = Z.cart.items(); let total = 0, n = 0; items.forEach((i) => { const p = byAny(i.product_id), q = i.qty || 1; n += q; if (p) total += eff(p) * q; }); return { items, n, total }; };
  const cartChips = (extra) => (extra || []).concat([pg(tr('c_cart'), 'cart/'), pg(tr('c_out'), 'checkout/'), chip(tr('c_keep'), '@menu')]);
  const doAdd = (p, v) => {
    if (vStock(v) < 1) return R(tr('v_gone'), { chips: [chip(tr('v_choose'), '@add:' + p.id), chip(tr('c_menu'), '@menu')] });
    const have = Z.cart.items().filter((i) => i.variant_id === v.id).reduce((a, i) => a + (i.qty || 0), 0), cap = Math.min(10, vStock(v));
    if (have + 1 > cap) return R(vStock(v) > 10 ? tr('max10') : tr('maxed', cap), { chips: cartChips() });
    const cols = colorsAll(p);
    Z.cart.add({ product_id: p.id, variant_id: v.id, qty: 1, title: p.title, color: v.color, size: v.size, image: (p.images || [])[cols.indexOf(v.color)] || (p.images || [])[0], slug: p.slug, sku: v.sku });
    try { Z.updateCounts(); } catch (e) { }
    S.pid = p.id;
    return R(tr('added', p.title, [v.color, v.size].filter(Boolean).join(' / '), Z.cart.count()), { chips: cartChips() });
  };
  // an option chip; a sold-out option is shown but cannot be chosen
  const opt = (label, cmdText, soldOut) => soldOut ? { l: label, d: 1 } : chip(label, cmdText);
  const askVariant = (p, color) => {
    const ok = (p.variants || []).filter((v) => vStock(v) > 0);
    if (!ok.length) return R(tr('prod_out', p.title), { chips: [chip(tr('c_sim'), '@similar:' + p.id)].concat(tail()) });
    if (ok.length === 1) return doAdd(p, ok[0]);
    const cols = colorsOf(p, true), all = colorsOf(p, false);
    if (!color && cols.length > 1) return R(tr('pick_colour', p.title), { ids: [p.id], chips: all.map((c) => opt(c, '@col:' + p.id + ':' + enc(c), !cols.includes(c))) });
    const col = color || cols[0] || '', sz = sizesIn(p, col);
    if (sz.length > 1) return R(tr('pick_size', p.title, cols.length > 1 ? col : ''), { ids: [p.id], chips: sizesOf(p, col).map((s) => opt(s, '@sz:' + p.id + ':' + enc(col) + ':' + enc(s), !sz.includes(s))) });
    const v = ok.find((x) => (!col || x.color === col) && (!sz.length || x.size === sz[0])) || ok[0];
    return doAdd(p, v);
  };
  const addSize = (p, size) => {                                   // a size was chosen from the size help: ask for the colour only if more than one has it in stock
    const cols = [...new Set((p.variants || []).filter((v) => String(v.size) === String(size) && vStock(v) > 0).map((v) => v.color))];
    if (!cols.length) return R(tr('sz_nostock', size), { chips: [chip(tr('c_sim'), '@similar:' + p.id)].concat(tail()) });
    if (cols.length === 1) return doAdd(p, p.variants.find((v) => String(v.size) === String(size) && v.color === cols[0]));
    return R(tr('pick_colour', p.title), { ids: [p.id], chips: cols.map((c) => chip(c, '@sz:' + p.id + ':' + enc(c) + ':' + enc(size))) });
  };
  const cartView = () => {
    const c = cartInfo(); if (!c.items.length) return R(tr('cart_empty'), { chips: [chip(tr('m_w'), '@w'), chip(tr('m_c'), '@c')] });
    const lines = c.items.map((i) => `• ${i.title}${[i.color, i.size].filter(Boolean).length ? ' (' + [i.color, i.size].filter(Boolean).join(' / ') + ')' : ''} × ${i.qty || 1}`);
    return R(tr('cart_sum', c.n, money(c.total)) + '\n' + lines.join('\n'), { chips: cartChips() });
  };

  /* ================= one product ================= */
  const pickProduct = (p) => { S.pid = p.id; return R(stockText(p), { ids: [p.id], chips: productChips(p) }); };
  const productChips = (p) => {
    const o = [chip(inStock(p) ? tr('v_add') : tr('c_sim'), inStock(p) ? '@add:' + p.id : '@similar:' + p.id)];
    if (p.type === 'clothing') o.push(chip(tr('c_size'), '@size:' + p.id));
    o.push(chip(tr('c_det'), '@det:' + p.id), chip(tr('c_look'), '@look:' + p.id));
    if (inStock(p)) o.push(chip(tr('c_sim'), '@similar:' + p.id));
    return o.concat(tail());
  };
  const detailsText = (p) => {
    const L = [`**${p.title}**${p.category_name ? ' · ' + p.category_name : ''}`, `${tr('price')}: ${priceText(p)}`, stockText(p)];
    Object.entries(p.specs || {}).forEach(([k, v]) => { if (k && v != null && String(v).trim()) L.push(`${k}: ${v}`); });
    if (!p.is_demo && p.description) L.push(short(first(p.description), 260));
    return L.join('\n');
  };
  const careFor = (p) => {
    const sp = Object.entries(p.specs || {}).find(([k, v]) => /care|wash|laundry/i.test(k) && String(v || '').trim());
    if (sp) return R(tr('care_has', p.title, sp[1]), { chips: productChips(p) });
    const d = p.is_demo ? '' : String(p.description || '');
    const sent = d.split(/(?<=[.!?])\s+/).find((x) => /\b(wash|iron|dry.?clean|machine|tumble|bleach|hand.?wash|care)\b/i.test(x));
    if (sent) return R(tr('care_has', p.title, sent.trim()), { chips: productChips(p) });
    return R(tr('care_none', p.title, (p.specs || {}).Fabric || ''), { chips: [link(tr('c_wa'), waLink(tr('wa_msg', p.title)), true), chip(tr('c_det'), '@det:' + p.id), chip(tr('c_menu'), '@menu')] });
  };

  /* ================= size help (only the product's own size chart is used) ================= */
  const numsIn = (s) => (String(s == null ? '' : s).replace(/,/g, '.').match(/\d+(?:\.\d+)?/g) || []).map(Number);
  const colInfo = (h) => { const m = String(h).match(/^(.*?)\s*\(\s*(in|inch|inches|cm)\s*\)\s*$/i); return { name: (m ? m[1] : String(h)).trim(), unit: m ? (/cm/i.test(m[2]) ? 'cm' : 'in') : '' }; };
  const rangeOf = (c) => { const a = numsIn(c); return a.length ? [Math.min(a[0], a.length > 1 ? a[1] : a[0]), Math.max(a[0], a.length > 1 ? a[1] : a[0])] : null; };
  const r1 = (x) => Math.round(x * 10) / 10;
  const sizeQuery = (text, ch) => {
    const t = digits(String(text || '')).toLowerCase().replace(/[\u201c\u201d]/g, '"').replace(/['\u2019`]/g, ''), q = { usual: '', val: null, unit: '', col: '', skip: false };
    const labels = ch.rows.map((r) => String(r[0])), pickL = (x) => labels.find((l) => l.toLowerCase() === String(x).toLowerCase()) || '';
    const sizeWord = /(size|سائز|साइज़|साइज)/, words = t.split(/[^\p{L}\p{M}\p{N}.]+/u).filter(Boolean);
    const cw = [['chest', /chest|bust|seena|chaati|chati|سینہ|چھاتی|सीना|छाती/], ['waist', /waist|kamar|کمر|कमर/], ['length', /length|lambai|لمبائی|लंबाई/], ['inseam', /inseam/], ['hip', /\bhips?\b/], ['shoulder', /shoulder|kandha|کندھا|कंधा/]];
    for (const [k, r] of cw) if (r.test(t)) { q.col = k; break; }
    if (/\b(kgs?|lbs?|pounds?|height|weight|feet|foot|ft|kilo)\b|وزن|वजन|कद/.test(t) && !q.col) { q.skip = true; return q; }
    const wear = /(wear|usually|normally|size|pehn|pehen|lena|leta|leti|سائز|پہن|साइज़|साइज|पहन|लेता|लेती)/.test(t);
    for (const w of words) { const hit = pickL(w); if (!hit) continue; if (/^\d+$/.test(w) && !sizeWord.test(t)) continue; if (wear || words.length <= 3) { q.usual = hit; break; } }
    if (!q.usual) {
      const re = /(?<![\d.,])(\d{2,3}(?:\.\d+)?)(?!\d)\s*(inches|inch|in\b|cm|centimeters?|centimetres?|"|انچ|سینٹی میٹر|سینٹی|सेमी|इंच)?/g; let m;
      while ((m = re.exec(t))) { const v = parseFloat(m[1]); if (v < 20 || v > 200) continue; if (sizeWord.test(t.slice(Math.max(0, m.index - 9), m.index))) continue; q.val = v; q.unit = m[2] ? (/cm|centi|سینٹی|सेमी/.test(m[2]) ? 'cm' : 'in') : ''; break; }
    }
    return q;
  };
  const sizeNote = (p, ch, rowIdx, extra) => {                      // availability of the recommended sizes + buttons to add them
    const L = [], chips = [], seen = new Set();
    rowIdx.forEach((i) => { const s = String(ch.rows[i][0]); if (seen.has(s)) return; seen.add(s);
      const cols = [...new Set((p.variants || []).filter((v) => String(v.size) === s && vStock(v) > 0).map((v) => v.color))];
      if (cols.length) { L.push(tr('sz_stock', s, cols.join(', '))); chips.push(chip(s, '@szpick:' + p.id + ':' + enc(s))); } else L.push(tr('sz_nostock', s)); });
    return { text: (extra || []).concat(L).join('\n') + (chips.length ? '\n' + tr('sz_tap') : ''), chips };
  };
  const sizeFor = (p, text) => {
    S.pid = p.id;
    if (p.type !== 'clothing') return R(tr('sz_watch', p.title), { ids: [p.id], chips: [chip(tr('c_det'), '@det:' + p.id)].concat(tail()) });
    const ch = p.size_chart && Array.isArray(p.size_chart.rows) && p.size_chart.rows.length && Array.isArray(p.size_chart.columns) ? p.size_chart : null;
    if (!ch) return R(tr('sz_nochart', p.title, sizesIn(p).join(', ')), { ids: [p.id], chips: [link(tr('c_wa'), waLink(tr('wa_size', p.title)), true), chip(tr('c_det'), '@det:' + p.id), chip(tr('c_menu'), '@menu')] });
    const tbl = { cols: ch.columns.map(String), rows: ch.rows.map((r) => r.map(String)), hi: [] };
    const ask = () => R([tr('sz_chart', p.title), tr('sz_ask'), tr('sz_note')].join('\n'), { tbl, chips: sizesIn(p).slice(0, 6).map((s) => chip(tr('sz_wear', s), '@wear:' + p.id + ':' + enc(s))).concat([chip(tr('c_det'), '@det:' + p.id), chip(tr('c_menu'), '@menu')]) });
    const q = sizeQuery(text, ch);
    if (q.skip) return ask();
    if (q.usual) {
      const i = ch.rows.findIndex((r) => String(r[0]) === q.usual); tbl.hi = [i];
      const nt = sizeNote(p, ch, [i], [tr('sz_usual', q.usual, p.title)]), fit = (p.specs || {}).Fit;
      return R([nt.text, fit ? tr('sz_fit', fit) : '', tr('sz_note')].filter(Boolean).join('\n'), { tbl, chips: nt.chips.concat([chip(tr('c_det'), '@det:' + p.id), chip(tr('c_menu'), '@menu')]) });
    }
    if (q.val == null) return ask();
    const heads = ch.columns.slice(1).map(colInfo), re = { chest: /chest|bust/i, waist: /waist/i, length: /length/i, inseam: /inseam/i, hip: /hip/i, shoulder: /shoulder/i }[q.col];
    let ci = re ? heads.findIndex((h) => re.test(h.name)) : 0; if (ci < 0) return ask();
    const unit = heads[ci].unit || 'in', cname = heads[ci].name.toLowerCase();
    let v = q.val, note = '', u = q.unit || (unit === 'in' ? (v >= 56 ? 'cm' : 'in') : (v <= 56 ? 'in' : 'cm'));
    if (u !== unit) { const cv = u === 'cm' ? v / 2.54 : v * 2.54; note = tr('sz_unit_note', `${q.val} ${u}`, `${r1(cv)} ${unit}`); v = cv; }
    const rows = ch.rows.map((r, i) => ({ i, label: String(r[0]), rg: rangeOf(r[ci + 1]) })).filter((r) => r.rg).sort((a, b) => a.rg[0] - b.rg[0]);
    const vs = r1(v), E = .26; let out;
    const ex = rows.filter((r) => v >= r.rg[0] - E && v <= r.rg[1] + E);
    if (ex.length) { tbl.hi = ex.map((r) => r.i); out = [tr('sz_exact', cname, vs, unit, ex[0].label, p.title)]; }
    else {
      const lo = rows.filter((r) => r.rg[1] < v).pop(), hi = rows.find((r) => r.rg[0] > v);
      if (lo && hi) { tbl.hi = [lo.i, hi.i]; const dl = v - lo.rg[1], dh = hi.rg[0] - v; out = [tr('sz_between', cname, vs, unit, lo.label, r1(lo.rg[1]), hi.label, r1(hi.rg[0])), dl === dh ? tr('sz_equal') : tr('sz_near', dl < dh ? lo.label : hi.label)]; }
      else return R([tr('sz_out', cname, vs, unit, r1(rows[0].rg[0]), r1(rows[rows.length - 1].rg[1])), tr('sz_note')].join('\n'), { tbl, chips: [waChip(tr('wa_size', p.title)), chip(tr('c_menu'), '@menu')] });
    }
    const fit = (p.specs || {}).Fit, nt = sizeNote(p, ch, tbl.hi, out.concat(note ? [note] : []).concat(fit ? [tr('sz_fit', fit)] : []));
    return R([nt.text, tr('sz_note')].join('\n'), { tbl, chips: nt.chips.concat([chip(tr('c_det'), '@det:' + p.id), chip(tr('c_menu'), '@menu')]) });
  };

  /* ================= compare, similar, complete the look ================= */
  const compareFor = (list) => {
    list = list.filter(Boolean).filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 3);
    if (list.length < 2) return R(tr('cmp_need'), { chips: pickChips() });
    if (new Set(list.map((p) => p.type)).size > 1) return R(tr('cmp_mixed'), { chips: pickChips() });
    const keys = []; list.forEach((p) => Object.keys(p.specs || {}).forEach((k) => { if (!keys.includes(k)) keys.push(k); }));
    const dash = (x) => (x == null || String(x).trim() === '' ? '—' : String(x));
    const rows = [[tr('price'), ...list.map(priceText)], [tr('stock'), ...list.map((p) => (inStock(p) ? tr('in_stock') : tr('sold_out')))], [tr('colours'), ...list.map((p) => dash(colorsOf(p, true).join(', ')))]];
    if (list[0].type === 'clothing') rows.push([tr('sizes'), ...list.map((p) => dash(sizesIn(p).join(' ')))]);
    keys.forEach((k) => rows.push([k, ...list.map((p) => dash((p.specs || {})[k]))]));
    const pr = list.map((p) => eff(p)), low = Math.min(...pr), lowP = list.filter((p) => eff(p) === low);
    const lines = [tr('cmp_intro'), lowP.length === list.length ? tr('cmp_same') : tr('cmp_low', lowP[0].title, money(low))];
    S.pid = list[0].id; S.last = { ids: list.map((p) => p.id), shown: list.length, ctx: (S.last && S.last.ctx) || {} };   // "the first one" now means the first piece compared
    return R(lines.join('\n'), { tbl: { cols: [''].concat(list.map((p) => p.title)), rows, hi: [], cmp: 1 }, ids: [], chips: list.map((p) => chip(p.title, '@pick:' + p.id)).concat(tail()) });
  };
  const similarFor = (p) => {
    const list = Z.smart.related(p, CAT, 9).filter((x) => inStock(x) && x.id !== p.id).slice(0, 6);
    if (!list.length) return R(tr('sim_none'), { chips: tail() });
    return present(list, { notes: [tr('sim_intro', p.title)], ctx: { type: p.type, gender: p.gender === 'unisex' ? '' : p.gender } });
  };
  const lookFor = (p) => {
    const other = p.type === 'watches' ? 'clothing' : 'watches', pc = new Set(colorsAll(p).flatMap((c) => [...colSet(c)]));
    const rows = CAT.filter((x) => x.type === other && x.id !== p.id && inStock(x) && (p.gender === 'unisex' || x.gender === 'unisex' || x.gender === p.gender)).map((x) => {
      const xc = new Set(colorsOf(x, true).flatMap((c) => [...colSet(c)])); let s = Z.smart.pop(x);
      if ([...xc].some((c) => pc.has(c))) s += 2; if ([...xc].some((c) => NEUTRAL.has(c)) || [...pc].some((c) => NEUTRAL.has(c))) s += 1.5;
      const ratio = eff(x) / (eff(p) || 1); if (ratio >= .4 && ratio <= 2.5) s += 1; return [s, x]; }).sort((a, b) => b[0] - a[0]);
    const list = rows.slice(0, 6).map((r) => r[1]);
    S.pid = p.id;
    if (!list.length) return R(tr('look_none'), { chips: [chip(tr('c_sim'), '@similar:' + p.id)].concat(tail()) });
    return present(list, { notes: [tr('look_intro', p.title), tr('look_note')], ctx: { type: other, gender: p.gender === 'unisex' ? '' : p.gender } });
  };

  /* ================= lists: best sellers, new arrivals, sale, the whole store ================= */
  const flagList = (flag) => {
    const list = rank(CAT.filter((p) => inStock(p) && (flag === 'sale' ? !!p.sale_price : flag === 'new' ? !!p.is_new : !!p.is_bestseller)), {});
    if (!list.length) return R(tr({ sale: 'sale_none', new: 'new_none', best: 'best_none' }[flag]), { chips: [chip(tr('m_w'), '@w'), chip(tr('m_c'), '@c')].concat(tail()) });
    return present(list, { notes: [flag === 'sale' ? tr('sale_intro') : `**${tr(flag === 'new' ? 'c_new' : 'c_best')}**`], ctx: {} });
  };
  const topPicks = (n) => CAT.filter(inStock).sort((a, b) => (b.is_bestseller ? 1 : 0) - (a.is_bestseller ? 1 : 0) || Z.smart.pop(b) - Z.smart.pop(a)).slice(0, n || PAGE);
  const explore = () => {
    const bs = topPicks(PAGE);
    S.last = { ids: bs.map((p) => p.id), shown: bs.length, ctx: {} }; if (bs[0]) S.pid = bs[0].id;
    return R(tr('explore') + (bs.length ? `\n**${tr('explore_best')}**` : ''), { ids: bs.map((p) => p.id),
      chips: [pg(tr('t_w'), 'watches/'), pg(tr('t_c'), 'clothing/'), pg(tr('c_men'), 'men/'), pg(tr('c_women'), 'women/'), pg(tr('m_all'), 'shop/'), chip(tr('c_new'), '@new'), chip(tr('c_sale'), '@sale')].concat(tail()) });
  };

  /* ================= guided questions: watches, clothes, personal recommendations ================= */
  const nice = (n) => { const u = n < 2000 ? 100 : n < 10000 ? 500 : n < 50000 ? 1000 : 5000; return Math.max(u, Math.round(n / u) * u); };
  const bands2 = (list) => {
    const pr = list.filter(inStock).map(eff).sort((a, b) => a - b); if (pr.length < 4) return [];
    const a = nice(pr[Math.floor(pr.length / 3)]), b = nice(pr[Math.floor(pr.length * 2 / 3)]);
    if (!(a < b) || b < a * 1.3) { const m = nice(pr[Math.floor(pr.length / 2)]); return m > pr[0] && m < pr[pr.length - 1] ? [{ min: null, max: m }, { min: m, max: null }] : []; }   // too close together: two bands instead of three
    return [{ min: null, max: a }, { min: a, max: b }, { min: b, max: null }];
  };
  const GENDERCAT = /^(men'?s|women'?s|mens|womens|ladies|gents|unisex)\b/i;
  const gendersIn = (c) => { const s = new Set(CAT.filter((p) => inStock(p) && (!c.type || p.type === c.type)).map((p) => p.gender)); return s.has('men') && s.has('women') ? ['men', 'women'] : []; };
  const kindsIn = (c) => {
    const m = new Map();
    CAT.forEach((p) => { if (!inStock(p) || (c.type && p.type !== c.type) || (c.gender && p.gender !== c.gender && p.gender !== 'unisex') || !p.category || GENDERCAT.test(p.category_name || '')) return; m.set(p.category, p.category_name || p.category); });
    return m.size > 1 ? [...m] : [];
  };
  const bandsFor = (c) => bands2(Z.smart.pick(CAT, { type: c.type || '', gender: c.gender || '' }).filter((p) => !c.kind || p.category === c.kind));
  const asking = (key, r) => { S.flow = S.flow || { k: '', ask: null }; S.flow.ask = key; return r; };
  const askType = () => asking('type', R(tr('ask_type'), { chips: [chip(tr('t_w'), '@t:watches'), chip(tr('t_c'), '@t:clothing'), chip(tr('t_both'), '@t:both')] }));
  const askGender = () => asking('gender', R(tr('ask_gender'), { chips: [chip(tr('g_men'), '@g:men'), chip(tr('g_women'), '@g:women'), chip(tr('g_any'), '@g:any')] }));
  const askKind = (ks) => asking('kind', R(tr(S.ctx.type === 'watches' ? 'ask_kind_w' : 'ask_kind_c'), { chips: ks.slice(0, 6).map(([slug, name]) => chip(name, '@k:' + slug)).concat([chip(tr('k_any'), '@k:any')]) }));
  const askBudget = (bands) => asking('budget', R(tr('ask_budget') + '\n' + tr('budget_hint'), { chips: bands.map((b) => chip(bandLabel(b), '@b:' + (b.min == null ? '' : b.min) + ':' + (b.max == null ? '' : b.max))).concat([chip(tr('b_any'), '@b:any')] ) }));
  const askOcc = () => asking('occ', R(tr('ask_occ'), { chips: [['o_every', 'every'], ['o_formal', 'formal'], ['o_party', 'party'], ['o_gift', 'gift'], ['o_any', 'any']].map(([k, v]) => chip(tr(k), '@o:' + v)) }));
  const finish = () => {
    if (S.flow) S.flow.ask = null;
    const c = S.ctx, sel = select(c);
    if (!sel.list.length) return R(tr('none'), { chips: [chip(tr('c_budget'), '@budget'), chip(tr('c_menu'), '@menu'), waChip()] });
    const notes = [tr('picks', describe(c))];
    if (sel.relaxed === 'kind') notes.push(tr('closest_kind')); else if (sel.relaxed === 'price') notes.push(tr('closest_price'));
    else if (S.flow && S.flow.k === 'reco' && seenCats().size) notes.push(tr('reco_seen'));
    return present(sel.list, { ctx: c, notes });
  };
  const step = () => {
    const c = S.ctx, f = (S.flow && S.flow.k) || '';
    if (f === 'reco' && !c.type && !c.both) return askType();
    if (!('gender' in c)) { if (gendersIn(c).length) return askGender(); c.gender = ''; }
    if (f !== 'reco' && !('kind' in c)) { const ks = kindsIn(c); if (ks.length) return askKind(ks); c.kind = ''; }
    if (!c.bd) { const b = bandsFor(c); if (b.length && c.min == null && c.max == null) return askBudget(b); c.bd = 1; }
    if (f === 'reco' && !c.occ) return askOcc();
    return finish();
  };
  const begin = (k, ctx) => { S.ctx = ctx || {}; S.flow = { k, ask: null }; return step(); };
  const more = () => {
    const L = S.last; if (!L || !L.ids.length) return R(tr('unknown'), { chips: menuChips() });
    const from = L.shown || PAGE, next = L.ids.slice(from, from + PAGE).map(byId).filter(Boolean);
    if (!next.length) return R(tr('all_shown'), { chips: [chip(tr('c_budget'), '@budget')].concat(tail()) });
    L.shown = from + next.length; S.pid = next[0].id;
    const chips = []; if (L.ids.length > L.shown) chips.push(chip(tr('c_more'), '@more'));
    if (next.length >= 2 && new Set(next.map((p) => p.type)).size === 1) chips.push(chip(tr('c_cmp'), '@cmp:' + next.map((p) => p.id).join(':')));
    chips.push(chip(tr('c_cheaper'), '@cheaper'), ...tail());
    return R('', { ids: next.map((p) => p.id), chips });
  };
  const cheaper = () => {
    const L = S.last; if (!L || !L.ids.length) return R(tr('unknown'), { chips: menuChips() });
    const shown = L.ids.slice(0, L.shown || PAGE).map(byId).filter(Boolean); if (!shown.length) return R(tr('unknown'), { chips: menuChips() });
    const c = Object.assign({}, L.ctx), low = Math.min(...shown.map(eff));
    const list = Z.smart.pick(CAT, { type: c.type || '', gender: c.gender || '', min: null, max: Math.ceil(low) - 1 }).filter((p) => inStock(p) && okVariant(p, c) && (!c.kind || p.category === c.kind)).sort((a, b) => eff(b) - eff(a));
    if (!list.length) return R(tr('lowest'), { chips: [chip(tr('c_budget'), '@budget')].concat(tail()) });
    c.max = Math.ceil(low) - 1; c.min = null;
    return present(list, { ctx: c, notes: [tr('picks', describe(c))] });
  };

  /* ================= store answers: payment, delivery, returns, tracking, contact ================= */
  const payMethods = () => Object.entries(((Z.settings || {}).payment_methods) || {}).map(([k, m]) => ({ label: (m && m.label) || cap(k), number: m && m.number, title: m && m.account_title, on: !!(m && m.enabled !== false && m.number) })).filter((m) => m.on);
  const handoff = (key) => R(tr(key), { chips: [link(tr('c_wa'), waLink(tr('wa_msg', short(S.lu, 160))), true), chip(tr('c_menu'), '@menu')] });
  const payAnswer = (nums) => {
    const ms = payMethods(); if (!ms.length) return handoff('h_h');
    let t = tr('pay', ms.map((m) => m.label).join(` ${tr('or')} `));
    if (nums) t += '\n' + tr('pay_nums', ms.map((m) => `${m.label}: ${m.number}${m.title ? ' (' + m.title + ')' : ''}`).join('\n'));
    return R(t, { chips: (nums ? [] : [chip(tr('c_nums'), '@pay:n')]).concat([chip(tr('c_cart'), '@cart'), pg(tr('c_out'), 'checkout/')], policyChips('@pay')) });
  };
  const delAnswer = () => {
    const d = (Z.settings || {}).delivery || {}, fee = Number(d.flat_fee) || 0, over = Number(d.free_over) || 0, L = [];
    L.push(fee > 0 ? tr('del_fee', money(fee), over > 0 ? money(over) : '') : tr('del_free'));
    const cs = Array.isArray(d.couriers) ? d.couriers.map((c) => (typeof c === 'string' ? c : (c && c.name) || '')).filter(Boolean) : []; if (cs.length) L.push(tr('del_couriers', cs.join(', ')));
    const note = String(d.note || '').trim(); L.push(!note || /^Delivery time is confirmed on WhatsApp after payment verification\.?$/i.test(note) ? tr('del_note') : note);
    return R(L.join('\n'), { chips: policyChips('@del').concat(tail()) });
  };
  const retAnswer = () => {
    const r = (Z.settings || {}).returns || {}, d = r.window_days != null && !isNaN(Number(r.window_days)) ? Number(r.window_days) : 7;
    return R(r.enabled === false ? tr('ret_off') : tr('ret', d), { chips: [pg(tr('c_track'), 'track/'), pg(tr('c_ret'), 'return-policy/'), waChip()].concat(policyChips('@ret').filter((c) => c.c !== '@track')) });
  };
  const trackAnswer = () => R(tr('track'), { chips: [pg(tr('c_track'), 'track/')].concat(policyChips('@track'), tail()) });
  const contactAnswer = () => R(tr('contact', waNum(), sto().email ? ` Email: ${sto().email}.` : ''), { chips: [link(tr('c_wa'), waLink(tr('wa_msg', '')), true), chip(tr('about'), '@about'), chip(tr('c_menu'), '@menu')] });
  const orderAnswer = () => { const c = cartInfo(); return R(tr('order', c.items.length ? tr('cart_sum', c.n, money(c.total)) : '').replace(/^\n/, ''), { chips: [pg(tr('c_cart'), 'cart/'), pg(tr('c_out'), 'checkout/'), chip(tr('c_pay'), '@pay')].concat(tail()) }); };
  const checkout = () => { const c = cartInfo(); return c.items.length ? orderAnswer() : R(tr('cart_empty'), { chips: [chip(tr('m_w'), '@w'), chip(tr('m_c'), '@c')] }); };
  const discountAnswer = () => { const r = flagList('sale'); r.t = (r.t ? r.t + '\n' : '') + tr('coupon'); return r; };
  const brandAnswer = (b, I) => {
    const type = I.type || b.type, sel = select({ type, gender: I.gender, min: I.min, max: I.max, colors: I.colors }), list = sel.list.length ? sel.list : topPicks(PAGE + 3);
    return present(list, { notes: [tr('brand', b.name)], ctx: { type, gender: I.gender } });
  };

  /* ================= reading the message ================= */
  // Hindi and Urdu helper words ("ki", "ka", "chahiye"...) say nothing about the product, so they are left out before the shop search runs.
  // The words that make up a price ("se kam", "tak") stay, because the search reads them.
  const STOPX = new Set(toks('की का के को में पर है हैं चाहिए चाहिये दिखाओ दिखाइए दिखाएं दिखाएँ दिखाईये बताओ बताइए मुझे मेरे मेरा मेरी एक कोई कुछ और या भी वाली वाला वाले लिए कृपया प्लीज़ आप क्या कौन कीजिए करो दीजिए दो ' +
    'کی کا کے کو میں پر ہے ہیں چاہیے چاہئے دکھاؤ دکھائیں دکھائیے بتاؤ بتائیں بتائیے مجھے میرا میری میرے ایک کوئی کچھ اور یا بھی والی والا والے لیے براہ کرم پلیز آپ کیا کون کریں کیجیے دیں دو'));
  // words about material, movement, fit and case size are checked against the product details afterwards (specFilter), not searched for
  const SPECTOK = new Set('strap band dial face case movement fabric material fit'.split(' '));
  SPECS.forEach(([w, ask]) => phr(ask).forEach((x) => x.split(' ').forEach((t) => SPECTOK.add(t))));
  const clean = (text) => numWords(text).replace(/\b\d{2}\s*mm\b/gi, ' ').split(/\s+/).filter((w) => { const t = toks(w)[0] || w; return !STOPX.has(t) && !SPECTOK.has(t); }).join(' ');
  const sq = (text) => Z.smart.search(CAT, clean(text));
  // in the middle of a question flow (for example already chosen: watches, men) a short follow-up like "under 13000" keeps those choices
  const withFlow = (text) => {
    const c = S.flow && S.ctx; if (!c) return text;
    const I0 = sq(text).intent; let add = '';
    if (!I0.type && c.type) add += c.type === 'watches' ? ' watch' : ' clothes';
    if (!I0.gender && c.gender) add += c.gender === 'men' ? ' men' : ' women';
    return add ? text + add : text;
  };
  const noLang = (text, n) => {
    if (/[\u0A00-\u0A7F]/.test(text)) return 'Punjabi';
    for (const [list, name] of LANGWORDS) if (has(n, list) && (has(n, LX.langask) || toks(text).length === 1)) return name;
    if (/[\u069A\u0681\u0685\u0696]/.test(text)) return 'Pashto';
    if (/[\u0684\u0683\u0687\u0699\u06BB\u067A\u067D\u0680\u06A6\u06AA\u06B3]/.test(text)) return 'Sindhi';
    return '';
  };
  const switchLang = (text, n) => {
    if (!(has(n, LX.langask) || toks(text).length <= 2)) return '';
    for (const [code, list] of [['ro', 'roman urdu|romanurdu|رومن اردو|रोमन उर्दू|roman'], ['ur', 'urdu|اردو|उर्दू'], ['hi', 'hindi|ہندی|हिन्दी|हिंदी'], ['en', 'english|انگریزی|انگلش|अंग्रेजी|अंग्रेज़ी|angrezi|angrezy']]) if (has(n, list)) return code;
    return '';
  };
  const faqHit = (text) => {
    const F = Array.isArray(cfg().faq) ? cfg().faq : [], set = new Set(toks(text)); let best = null, bs = 0;
    F.forEach((f) => { if (!f || !f.q || !f.a) return; const qt = [...new Set(toks(f.q))].filter((w) => !FILL.has(w)); if (!qt.length) return;
      const common = qt.filter((w) => set.has(w)).length, sc = common / qt.length;
      if (common >= Math.min(2, qt.length) && sc >= .6 && sc > bs) { bs = sc; best = f; } });
    return best;
  };
  // brands ZHAM does not sell: shown by their proper name, and the kind (watch / clothing) is used to show the right own-brand pieces instead
  const BR_NAME = { gshock: 'G-Shock', 'g shock': 'G-Shock', 'tag heuer': 'TAG Heuer', levis: "Levi's", levi: "Levi's", patek: 'Patek Philippe', philippe: 'Patek Philippe', audemars: 'Audemars Piguet', piguet: 'Audemars Piguet', tommy: 'Tommy Hilfiger', jordan: 'Jordan', 'under armour': 'Under Armour' };
  const BR_WATCH = new Set('rolex omega casio gshock g-shock fossil seiko citizen tissot titan timex rado patek philippe audemars piguet cartier breitling tag-heuer hublot panerai longines tudor hamilton swatch invicta daniel-wellington رولیکس کاسیو रोलेक्स कैसियो'.split(' ').map((x) => norm(x.replace(/-/g, ' '))));
  const BR_CLOTH = new Set('nike adidas puma levis levi uniqlo ralph-lauren lacoste tommy calvin-klein jordan reebok under-armour khaadi gul-ahmed sapphire alkaram bonanza outfitters breakout junaid-jamshed maria-b sana-safinaz nishat edenrobe bareeze asim-jofa agha-noor zellbury baroque zara نائکی اڈیڈاس खादी नाइकी अडिडास'.split(' ').map((x) => norm(x.replace(/-/g, ' '))));
  const BRANDS = (() => { const m = new Map(); LX.brands.split('|').forEach((raw) => { const k = norm(raw); if (!k || m.has(k)) return; const latin = /^[\x00-\x7F]+$/.test(raw.trim()); const name = BR_NAME[k] || BR_NAME[raw.trim()] || (latin ? raw.trim().split(/\s+/).map(cap).join(' ') : raw.trim()); m.set(k, { name, type: BR_WATCH.has(k) ? 'watches' : BR_CLOTH.has(k) ? 'clothing' : '' }); }); return m; })();
  // "G-Shock" is read from the typed text itself: once the hyphen is gone the word "shock" alone ("shock resistant") would look like the brand
  const brandHit = (n, raw) => { const own = new Set(); CAT.forEach((p) => toks(p.title + ' ' + (p.category_name || '')).forEach((w) => own.add(w))); const h = hits(n, LX.brands).filter((b) => !b.split(' ').every((w) => own.has(w))); return h[0] ? (BRANDS.get(h[0]) || { name: cap(h[0]), type: '' }) : /(?:^|[^a-z0-9])g[\s-]*shock(?![a-z0-9])/i.test(String(raw || '')) ? { name: 'G-Shock', type: 'watches' } : null; };
  const kindHit = (text) => { const set = new Set(toks(text)), ks = kindsIn(S.ctx); const ws = ks.map(([slug, name]) => new Set(toks(name + ' ' + slug.replace(/-/g, ' ')))); const m = ks.filter((k, i) => [...ws[i]].some((w) => w.length >= 4 && set.has(w) && ws.filter((x) => x.has(w)).length === 1)); return m.length === 1 ? m[0][0] : ''; };   // a word shared by several styles ("watch", "wear") points to none of them   // only when the words point to exactly one style
  const occOf = (n) => (has(n, LX.occ_party) ? 'party' : has(n, LX.occ_formal) ? 'formal' : has(n, LX.occ_gift) || has(n, LX.gift) ? 'gift' : has(n, LX.occ_every) ? 'every' : '');
  const relGender = (n) => (has(n, REL.women) ? 'women' : has(n, REL.men) ? 'men' : '');
  const quickAdd = (p, text, I) => {
    const c = I.colors.length ? colorsOf(p, true).find((x) => I.colors.every((y) => colSet(x).has(y))) || '' : '';
    const q = p.type === 'clothing' && p.size_chart && Array.isArray(p.size_chart.rows) && p.size_chart.rows.length ? sizeQuery(text, p.size_chart) : {};
    const sz = q.usual && sizesIn(p, c || null).includes(q.usual) ? q.usual : '';
    if (c && sz) { const v = (p.variants || []).find((x) => x.color === c && String(x.size) === sz && vStock(x) > 0); if (v) return doAdd(p, v); }
    if (sz && !c) return addSize(p, sz);
    return askVariant(p, c);
  };
  const shopy = (I) => !!(I.type || I.gender || I.colors.length || I.min != null || I.max != null);

  // a free-text shopping search over ZHAM's own pieces: in stock only, and only colours and sizes that exist in stock
  const shop = (text, n, I0, r0) => {
    const r = r0 || sq(text), I = r.intent || I0, notes = [];
    let list = r.list.filter(inStock);
    if (I.colors.length) list = list.filter((p) => okVariant(p, { colors: I.colors }));
    const sf = specFilter(list, text, n); list = sf.list;
    if (!list.length) return R(tr('none'), { chips: [chip(tr('c_best'), '@best'), chip(tr('m_all'), '@all'), waChip()] });
    if (r.fixes.length) notes.push(tr('res_fix', r.fixes[0][0], r.fixes[0][1]));
    if (r.priceRelaxed) notes.push(tr('closest_price')); else if (r.relaxed) notes.push(tr('no_exact', short(text, 60)));
    if (sf.miss) notes.push(tr('spec_none', sf.miss));
    if ((I.type === 'watches' || !I.type) && I.colors.length && /\b(dial|face)\b|ڈائل|डायल/i.test(text) && list.some((p) => p.type === 'watches')) notes.push(tr('dial_note'));
    if (!notes.length) notes.push(tr('picks', describe({ type: I.type, gender: I.gender, min: I.min, max: I.max })));
    S.flow = null; S.ctx = { type: I.type, gender: I.gender, min: I.min, max: I.max, colors: I.colors.slice(), bd: 1 };
    return present(list, { ctx: S.ctx, notes });
  };

  /* ================= the brain: one message in, one answer out ================= */
  const think = async (raw) => {
    await cat();
    const text = digits(String(raw == null ? '' : raw)).replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!text) return R(tr('unknown'), { chips: menuChips() });
    if (text[0] === '@') return cmd(text);
    S.lu = text; S.lang = detect(text, S.lang);
    const n = pad(text), tk = toks(text);

    const f = faqHit(text); if (f) return R(String(f.a), { chips: tail() });
    const nl = noLang(text, n); if (nl) return R(tr('lang_no', nl), { chips: tail() });
    const sl = switchLang(text, n); if (sl) { S.lang = sl; return R(tr('hello'), { chips: menuChips() }); }

    // short social messages
    if (only(n, LX.greet)) return R(has(n, LX.salam) ? tr('salam') : tr('hello'), { chips: menuChips() });
    if (has(n, LX.how) && tk.length <= 6) return R(tr('fine'), { chips: menuChips() });
    if (has(n, LX.who) && tk.length <= 8) return R(tr('who'), { chips: menuChips() });
    if (only(n, LX.thanks) || (has(n, LX.thanks) && tk.length <= 3)) return R(tr('thanks'), { chips: menuChips() });
    if (only(n, LX.bye) || (has(n, LX.bye) && tk.length <= 3)) return R(tr('bye'), { chips: menuChips() });
    if (only(n, LX.yes)) return R(tr('okay'), { chips: menuChips() });
    if (only(n, LX.no)) return R(tr('no_ok'), { chips: menuChips() });

    // the answer to the question HAMA just asked
    const fa = S.flow && S.flow.ask;
    if (fa) {
      const I = sq(text).intent;
      // an answer can carry more than one choice ("women watch under 11000"): the newer choices replace the older ones
      const absorb = () => { S.ctx = S.ctx || {}; if (I.type) { S.ctx.type = I.type; delete S.ctx.both; } if (I.gender) S.ctx.gender = I.gender; if (I.min != null || I.max != null) { S.ctx.min = I.min; S.ctx.max = I.max; S.ctx.bd = 1; } if (I.colors.length) S.ctx.colors = I.colors.slice(); if (!('kind' in S.ctx) && S.ctx.type) { const k = kindHit(text); if (k) S.ctx.kind = k; } };
      if (fa === 'budget') { if (has(n, LX.nobudget)) return cmd('@b:any'); if ((I.min != null || I.max != null) && !I.type && !I.gender && !I.colors.length && !I.terms.length) return cmd(`@b:${I.min == null ? '' : I.min}:${I.max == null ? '' : I.max}`); }
      if (fa === 'gender') { if (I.gender) { absorb(); return cmd('@g:' + I.gender); } if (has(n, LX.anyw)) return cmd('@g:any'); }
      if (fa === 'type') { if (I.type) { absorb(); return cmd('@t:' + I.type); } if (has(n, LX.both)) return cmd('@t:both'); }
      if (fa === 'occ') { const o = occOf(n); if (o) { absorb(); return cmd('@o:' + o); } if (has(n, LX.occ_any)) return cmd('@o:any'); }
      if (fa === 'kind') { const k = kindHit(text); if (k) { absorb(); return cmd('@k:' + k); } if (has(n, LX.anyw)) return cmd('@k:any'); }
    }

    // people: complaints, refunds, "I want to talk to someone"
    if (has(n, LX.refund)) return handoff('h_r');
    if (has(n, LX.copy)) return R(tr('copy_no'), { chips: tail() });
    if (has(n, LX.complaint)) return handoff('h_c');
    if (has(n, LX.human)) return handoff('h_h');
    if (has(n, LX.cancel) || has(n, LX.change)) return handoff('cancel');

    const r = sq(withFlow(text)), I = r.intent, named = namesIn(text), sp = shopy(I);
    // store questions
    if (has(n, LX.cod)) return R(tr('cod'), { chips: [chip(tr('c_pay'), '@pay')].concat(policyChips('@pay'), tail()).slice(0, 7) });
    if (has(n, LX.payment)) return payAnswer(has(n, LX.number));
    if (has(n, LX.track)) return trackAnswer();
    if (has(n, LX.returns)) return retAnswer();
    if (has(n, LX.warranty)) return R(tr('warr'), { chips: tail() });
    if (has(n, LX.contact) && !sp) return contactAnswer();
    if (has(n, LX.genuine) && !(I.colors.length || I.gender || I.min != null || I.max != null)) return R(tr('gen'), { chips: tail() });
    if (has(n, LX.delivery) && !sp) return delAnswer();
    if (has(n, LX.order) && !sp && !named.length) return orderAnswer();

    // a piece the person means: add, compare, size, complete the look, care, details
    const target = (type) => whichOne(text, n, type);
    const ordHit = ORD.some(([list, i]) => has(n, list) && lastList(PAGE + 3)[i]);
    const asksQ = /[?؟]\s*$/.test(String(text).trim()) || /^\s*(?:is|are|was|should|shall|can|could|would|does|do|did|which|what|whats|how|why|when|kya|kia|kaun|kon|kitna|kitni|kaise|kese|کیا|کون|کتنا|کتنی|کیسے|क्या|कौन|कितना|कितनी|कैसे)(?=\s|$)/.test(n);   // a question is answered, not obeyed
    const addVerb = has(n, LX.add) || (!asksQ && !has(n, LX.compare) && has(n, LX.addv) && (named.length || ordHit));   // "add the oxford shirt to my cart", "buy the oxford shirt"
    if ((addVerb || has(n, LX.addv) || has(n, LX.cartq)) && !named.length && !ordHit) { const bh = brandHit(n, text); if (bh) return brandAnswer(bh, I); }   // "add a Rolex to my cart": say so; never add the piece talked about before instead, and never show an empty cart
    if (addVerb && (named.length || ordHit || !sp)) { const p = target(''); return p ? quickAdd(p, text, I) : R(tr('which'), { chips: pickChips() }); }
    if (has(n, LX.cartq) && !sp) return cartView();
    if (has(n, LX.compare)) {
      const li = lastList(PAGE), list = named.length >= 2 ? named.slice(0, 3) : named.length === 1 ? [named[0]].concat(li.filter((p) => p.id !== named[0].id && p.type === named[0].type)).slice(0, 3) : li;
      return compareFor(list);
    }
    if (has(n, LX.similar)) { const p = target(''); if (p) return similarFor(p); }
    if (has(n, LX.bestq) && !(I.colors.length || I.gender || I.min != null || I.max != null)) return flagList('best');
    if (has(n, LX.newq) && !(I.colors.length || I.gender || I.min != null || I.max != null) && tk.length <= 4) return flagList('new');
    if (has(n, LX.look)) { const p = target(''); return p ? lookFor(p) : R(tr('look_need'), { chips: pickChips() }); }
    if (has(n, LX.care) || (has(n, LX.fabricq) && !sp)) { const p = target(''); if (p) return has(n, LX.care) ? careFor(p) : R(detailsText(p), { ids: [p.id], chips: productChips(p) }); }
    if (has(n, LX.sizeq) && !(sp && !named.length)) {
      const p = named.find((x) => x.type === 'clothing') || (named[0] && named[0].type === 'watches' ? named[0] : null) || target('clothing');   // a name typed now beats the piece talked about before
      if (p) return sizeFor(p, text);
      const cl = topPicks(40).filter((x) => x.type === 'clothing').slice(0, 3);
      return R(tr('sz_which'), { chips: cl.map((x) => chip(x.title, '@size:' + x.id)).concat(tail()) });
    }
    {   // "I wear M" or "40 inch" while a piece with a size chart is open
      const fp = focus();
      if (fp && fp.type === 'clothing' && fp.size_chart && Array.isArray(fp.size_chart.rows) && fp.size_chart.rows.length && !sp && !named.length) {
        const q = sizeQuery(text, fp.size_chart); if ((q.usual && tk.length <= 4) || (q.val != null && q.unit)) return sizeFor(fp, text);
      }
    }
    {
      const p = named[0] || focus(), onlyColour = I.colors.length && !I.type && !I.gender && I.min == null && I.max == null;
      if (p && (!sp || named.length) && (has(n, LX.stockq) || has(n, LX.priceq))) return R(`**${p.title}**\n${tr('price')}: ${priceText(p)}\n${stockText(p)}`, { ids: [p.id], chips: productChips(p) });
      if (p && onlyColour && has(n, LX.stockq)) { const ok = colorsOf(p, true).filter((x) => I.colors.every((y) => colSet(x).has(y))); return R(`**${p.title}**\n${ok.length ? tr('in_stock') + ': ' + ok.join(', ') : stockText(p)}`, { ids: [p.id], chips: productChips(p) }); }
      if (p && (!sp || named.length) && has(n, LX.detail)) return R(detailsText(p), { ids: [p.id], chips: productChips(p) });
    }
    if (has(n, LX.more) && S.last && tk.length <= 3) return more();
    if (has(n, LX.cheaper) && S.last && !sp && tk.length <= 4) return cheaper();
    if (has(n, LX.menu) && tk.length <= 3) return R(tr('hello'), { chips: menuChips() });

    // a gift or "what do you suggest": ask only what is still missing
    const occ = occOf(n), rel = relGender(n);
    if (has(n, LX.reco) || has(n, LX.gift) || (occ && (!r.list.length || r.relaxed) && !has(n, LX.sizeq))) {
      const ctx = { type: I.type, gender: I.gender || rel, min: I.min, max: I.max, colors: I.colors.slice() };
      if (!ctx.type && has(n, LX.both)) ctx.both = true;
      if (ctx.min != null || ctx.max != null) ctx.bd = 1;
      if (occ) ctx.occ = occ;
      if (!ctx.gender) delete ctx.gender;
      return begin('reco', ctx);
    }

    // brands ZHAM does not sell
    const b = brandHit(n, text); if (b) return brandAnswer(b, I);
    if (has(n, LX.discount) && !sp) return discountAnswer();

    if (named.length === 1 && !sp && asksQ) return pickProduct(named[0]);   // a question about one named piece: show that piece, not a search
    // a name typed on its own opens that piece; anything else is a search
    if (named[0] && tk.every((w) => FILL.has(w) || new Set(toks(named[0].title)).has(w) || COLMAP.has(w))) return pickProduct(named[0]);
    if (sp || r.list.length || I.flags.length || I.terms.length) {
      if (!r.list.length && !I.flags.length && !sp) { /* nothing matched: fall through to the helpful default below */ } else return shop(text, n, I, r);
    }
    return R(tr('unknown'), { chips: menuChips().concat([waChip()]) });
  };

  /* ================= buttons (commands) ================= */
  const cmd = (text) => {
    const parts = String(text).slice(1).split(':'), name = parts[0], a = parts.slice(1), d = (i) => { try { return decodeURIComponent(a[i] || ''); } catch (e) { return a[i] || ''; } };
    const P = () => byId(a[0]);
    switch (name) {
      case 'menu': S.flow = null; return R(tr('hello'), { chips: menuChips() });
      case 'w': return begin('w', { type: 'watches' });
      case 'c': return begin('c', { type: 'clothing' });
      case 'reco': return begin('reco', {});
      case 'all': S.flow = null; return explore();
      case 't': S.ctx = S.ctx || {}; if (a[0] === 'both') { S.ctx.both = true; S.ctx.type = ''; } else { S.ctx.type = a[0] || ''; delete S.ctx.both; } return step();
      case 'g': S.ctx = S.ctx || {}; S.ctx.gender = a[0] === 'any' ? '' : a[0] || ''; return step();
      case 'k': S.ctx = S.ctx || {}; S.ctx.kind = a[0] === 'any' ? '' : d(0); return step();
      case 'b': S.ctx = S.ctx || {}; if (a[0] === 'any') { S.ctx.min = null; S.ctx.max = null; } else { S.ctx.min = a[0] === '' || a[0] == null ? null : +a[0]; S.ctx.max = a[1] === '' || a[1] == null ? null : +a[1]; } S.ctx.bd = 1; return step();
      case 'o': S.ctx = S.ctx || {}; S.ctx.occ = a[0] || 'any'; return step();
      case 'budget': {
        S.ctx = Object.assign({}, (S.last && S.last.ctx) || S.ctx || {}); delete S.ctx.min; delete S.ctx.max; delete S.ctx.bd;
        const bs = bandsFor(S.ctx); return bs.length ? askBudget(bs) : asking('budget', R(tr('ask_budget') + '\n' + tr('budget_hint'), { chips: [chip(tr('b_any'), '@b:any')] }));
      }
      case 'more': return more();
      case 'cheaper': return cheaper();
      case 'best': return flagList('best');
      case 'new': return flagList('new');
      case 'sale': return flagList('sale');
      case 'pick': { const p = P(); return p ? pickProduct(p) : R(tr('which'), { chips: pickChips() }); }
      case 'add': { const p = P(); return p ? askVariant(p) : R(tr('which'), { chips: pickChips() }); }
      case 'col': { const p = P(); return p ? askVariant(p, d(1)) : R(tr('which'), { chips: pickChips() }); }
      case 'sz': { const p = P(); if (!p) return R(tr('which'), { chips: pickChips() }); const v = (p.variants || []).find((x) => x.color === d(1) && String(x.size) === d(2)); return v ? doAdd(p, v) : askVariant(p); }
      case 'szpick': { const p = P(); return p ? addSize(p, d(1)) : R(tr('which'), { chips: pickChips() }); }
      case 'size': { const p = P(); return p ? sizeFor(p, '') : R(tr('sz_which'), { chips: pickChips() }); }
      case 'wear': { const p = P(); return p ? sizeFor(p, 'size ' + d(1)) : R(tr('sz_which'), { chips: pickChips() }); }
      case 'det': { const p = P(); return p ? (S.pid = p.id, R(detailsText(p), { ids: [p.id], chips: productChips(p) })) : R(tr('which'), { chips: pickChips() }); }
      case 'similar': { const p = P(); return p ? similarFor(p) : R(tr('which'), { chips: pickChips() }); }
      case 'look': { const p = P() || focus(); return p ? lookFor(p) : R(tr('look_need'), { chips: pickChips() }); }
      case 'cmp': { const ids = a.length ? a : lastList(PAGE).map((p) => p.id); return compareFor(ids.map(byId)); }
      case 'cart': return cartView();
      case 'checkout': return checkout();
      case 'wa': case 'human': return handoff('h_h');
      case 'pay': return payAnswer(a[0] === 'n');
      case 'del': case 'deliver': return delAnswer();
      case 'ret': case 'returns': return retAnswer();
      case 'track': return trackAnswer();
      case 'contact': return contactAnswer();
      case 'about': return R(tr('about_text'), { chips: tail() });
      case 'lang': if (LANGS.some((l) => l[0] === a[0])) S.lang = a[0]; return R(tr('hello'), { chips: menuChips() });
      default: return R(tr('hello'), { chips: menuChips() });
    }
  };

  /* ================= the chat screen =================
     Floating button, chat panel, messages, product cards, size tables, buttons, voice typing, dark mode.
     Everything here draws what the answer engine above returns; it adds no knowledge of its own. */
  Object.assign(T.en, { typing: 'HAMA is preparing a reply…', no_mic: 'Voice typing is not available in this browser.' });
  Object.assign(T.ro, { sub: 'Aap ki personal AI shopping assistant.' });
  Object.assign(T.ur, { sub: 'آپ کی ذاتی AI شاپنگ اسسٹنٹ۔' });
  Object.assign(T.hi, { sub: 'आपकी पर्सनल AI शॉपिंग असिस्टेंट।' });
  Object.assign(T.ro, { typing: 'HAMA jawab tayyar kar rahi hai…', no_mic: 'Is browser mein voice typing maujood nahi.' });
  Object.assign(T.ur, { typing: 'HAMA جواب تیار کر رہی ہے…', no_mic: 'اس براؤزر میں وائس ٹائپنگ موجود نہیں۔' });
  Object.assign(T.hi, { typing: 'HAMA जवाब तैयार कर रही है…', no_mic: 'इस ब्राउज़र में वॉइस टाइपिंग मौजूद नहीं है।' });

  // small line icons (drawn inline so no file has to be loaded)
  const IC = {
    dots: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    send: '<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
    watch: '<circle cx="12" cy="12" r="5.5"/><path d="M12 9.5V12l1.8 1.2M9 6.5l.6-3h4.8l.6 3M9 17.5l.6 3h4.8l.6-3"/>',
    shirt: '<path d="M9 3.5L4 6l1.8 4.2L8 9.2V20h8V9.2l2.2 1L20 6l-5-2.5a3.2 3.2 0 0 1-6 0z"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"/>',
    sparkle: '<path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z"/><path d="M18.5 16.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10 11v5.5M14 11v5.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.1"/>',
    chat: '<path d="M4 20l1.3-4.2A8 8 0 1 1 8.4 18.8z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>',
    ext: '<path d="M8 16l8-8M9 8h7v7"/>',
    cart: '<path d="M3.5 4.5h2.2l2 11h9.6l2-7.5H7"/><circle cx="10" cy="19.5" r="1.2"/><circle cx="17" cy="19.5" r="1.2"/>'
  };
  const svg = (name, cls) => `<svg class="${cls || 'hm-i'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${IC[name]}</svg>`;

  const LANGATTR = { en: 'en', ro: 'ur-Latn', ur: 'ur', hi: 'hi' };
  const VOICE = { en: 'en-PK', ro: 'en-PK', ur: 'ur-PK', hi: 'hi-IN' };
  const TILE_IC = { '@w': 'watch', '@c': 'shirt', '@all': 'grid', '@reco': 'sparkle' };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const reduced = () => mq('(prefers-reduced-motion: reduce)');
  const touchy = () => mq('(pointer: coarse)');
  const narrow = () => (window.innerWidth || 1024) <= 700;
  const imgAv = () => Z.url('assets/img/hama-avatar.jpg');
  const imgWel = () => Z.url('assets/img/hama-welcome.jpg');
  const ph = () => Z.url('assets/img/placeholder.svg');

  let root = null, fab = null, panel = null, logEl = null, form = null, input = null, sendBtn = null, micBtn = null, menuBtn = null, menuEl = null, srEl = null, subEl = null, footEl = null, nudgeEl = null;
  let isOpen = false, busy = false, drawn = false, menuOpen = false, listening = null, nudgeTimer = 0;

  /* ----- pieces of the screen ----- */
  const welcomeText = () => (S.lang === 'en' && String(cfg().greeting || '').trim()) || tr('welcome');
  const subText = () => (S.lang === 'en' && String(cfg().subtitle || '').trim()) || tr('sub');

  const chipHtml = (c) => {
    if (c.d) return `<button type="button" class="hm-chip is-off" disabled aria-label="${esc(c.l)}, ${esc(tr('sold_out'))}"><s>${esc(c.l)}</s></button>`;
    if (c.c) return `<button type="button" class="hm-chip" data-c="${esc(c.c)}" data-l="${esc(c.l)}">${esc(c.l)}</button>`;
    if (c.h) return `<a class="hm-chip" href="${esc(c.h)}" target="_blank" rel="noopener noreferrer">${esc(c.l)}${svg('ext', 'hm-i sm')}</a>`;
    if (c.p) return `<a class="hm-chip" href="${esc(Z.url(c.p))}">${esc(c.l)}</a>`;
    return '';
  };
  const tileHtml = (c) => `<button type="button" class="hm-tile" data-c="${esc(c.c)}" data-l="${esc(c.l)}">${svg(TILE_IC[c.c], 'hm-i lg')}<span>${esc(c.l)}</span></button>`;
  const chipsHtml = (chips) => {
    chips = (chips || []).filter((c) => c && c.l);
    if (!chips.length) return '';
    const tiles = chips.filter((c) => TILE_IC[c.c]);
    if (tiles.length >= 3) { const rest = chips.filter((c) => !TILE_IC[c.c]); return `<div class="hm-tiles">${tiles.map(tileHtml).join('')}</div>` + (rest.length ? `<div class="hm-chips">${rest.map(chipHtml).join('')}</div>` : ''); }
    return `<div class="hm-chips">${chips.map(chipHtml).join('')}</div>`;
  };

  const cardHtml = (p) => {
    const sale = p.sale_price && p.sale_price < p.price, off = sale ? Math.round((1 - p.sale_price / p.price) * 100) : 0;
    const live = (p.variants || []).filter((v) => vStock(v) > 0), stock = live.reduce((s, v) => s + vStock(v), 0), ok = stock > 0;
    const cols = colorsOf(p, true), sizes = p.type === 'clothing' ? sizesIn(p) : [];
    const dots = cols.slice(0, 6).map((c) => `<i class="hm-dot" style="background:${esc(Z.colorHex(c))}"></i>`).join('');
    const colTxt = cols.length ? `${tr('colours')}: ${cols.join(', ')}` : '';
    const status = ok ? `<span class="hm-st ok">${esc(tr('in_stock'))}</span>${stock <= 3 ? ` <span class="hm-st warn">${esc(tr('low_left', stock))}</span>` : ''}` : `<span class="hm-st bad">${esc(tr('sold_out'))}</span>`;
    const addLbl = !ok ? tr('sold_out') : live.length === 1 ? tr('v_add') : tr('v_choose');
    const add = ok ? `<button type="button" class="hm-btn solid" data-c="@add:${esc(p.id)}" data-l="${esc(addLbl + ': ' + p.title)}">${svg('cart', 'hm-i sm')}${esc(addLbl)}</button>` : `<button type="button" class="hm-btn solid" disabled>${esc(addLbl)}</button>`;
    return `<article class="hm-card${ok ? '' : ' is-out'}">
      <a class="hm-cimg" href="${esc(Z.productUrl(p))}" tabindex="-1" aria-hidden="true"><img src="${esc(Z.img((p.images || [])[0]))}" alt="" width="78" height="98" loading="lazy"></a>
      <div class="hm-cbody">
        <h3 class="hm-ctitle" dir="auto">${esc(p.title)}</h3>
        <div class="hm-ccat" dir="auto">${esc(p.category_name || '')}</div>
        <div class="hm-cprice"><b>${esc(money(API.effPrice(p)))}</b>${sale ? `<s>${esc(money(p.price))}</s><em dir="ltr">−${off}%</em>` : ''}</div>
        <div class="hm-cmeta">${dots ? `<span class="hm-dots" role="img" aria-label="${esc(colTxt)}">${dots}</span>` : ''}${status}</div>
        ${sizes.length ? `<div class="hm-sizes" aria-label="${esc(tr('sizes'))}">${sizes.slice(0, 8).map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}
      </div>
      <div class="hm-cact"><a class="hm-btn" href="${esc(Z.productUrl(p))}">${esc(tr('v_view'))}</a>${add}</div>
    </article>`;
  };

  const tableHtml = (t) => {
    if (!t || !t.cols || !t.rows) return '';
    const hi = new Set(t.hi || []);
    const head = `<tr>${t.cols.map((c, j) => `<th scope="col" dir="auto">${c === '' ? '&nbsp;' : esc(c)}</th>`).join('')}</tr>`;
    const rows = t.rows.map((r, i) => `<tr${hi.has(i) ? ' class="is-hi"' : ''}>${r.map((c, j) => j === 0 ? `<th scope="row" dir="auto">${esc(c)}</th>` : `<td dir="auto">${esc(c)}</td>`).join('')}</tr>`).join('');
    return `<div class="hm-tbl${t.cmp ? ' cmp' : ''}" role="region" tabindex="0" aria-label="${esc(t.cmp ? tr('c_cmp') : tr('c_chart'))}"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
  };

  const botRow = (html) => `<div class="hm-brow"><img class="hm-av" src="${esc(imgAv())}" alt="" width="28" height="28"><div class="hm-bubble">${html}</div></div>`;
  const msgEl = (m, withChips) => {
    const el = D.createElement('div');
    if (m.r === 'u') { el.className = 'hm-msg user'; el.innerHTML = `<div class="hm-bubble" dir="auto">${fmt(m.t)}</div>`; return el; }
    el.className = 'hm-msg bot';
    if (m.lg) { el.setAttribute('dir', m.lg === 'ur' ? 'rtl' : 'ltr'); el.setAttribute('lang', LANGATTR[m.lg] || 'en'); }   // each answer keeps the direction of the language it was written in
    let h = '';
    if (m.t) h += botRow(fmt(m.t));
    const items = (m.ids || []).map(byId).filter(Boolean);
    if (items.length) h += `<div class="hm-cards">${items.map(cardHtml).join('')}</div>`;
    if (m.tbl) h += tableHtml(m.tbl);
    if (withChips) h += chipsHtml(m.chips);
    el.innerHTML = h; return el;
  };
  const heroEl = () => {
    const el = D.createElement('div'); el.className = 'hm-first';
    el.innerHTML = `<div class="hm-hero"><img class="hm-hero-img" src="${esc(imgWel())}" alt="" width="96" height="96"><div class="hm-hero-name">HAMA</div><div class="hm-hero-sub" data-sub>${esc(subText())}</div></div>
      <div class="hm-msg bot" data-welcome>${botRow(fmt(welcomeText()))}</div>`;
    return el;
  };

  /* ----- drawing and scrolling ----- */
  const stripChips = () => { logEl.querySelectorAll('.hm-chips, .hm-tiles').forEach((n) => n.remove()); };
  const scrollTo = (el) => {
    const smooth = !reduced() && !FAST();
    const go = (top) => { try { logEl.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' }); } catch (e) { logEl.scrollTop = top; } };
    if (el && el.offsetHeight > logEl.clientHeight - 40) go(Math.max(0, el.offsetTop - 10)); else go(logEl.scrollHeight);
  };
  const lastBotIndex = () => { for (let i = S.msgs.length - 1; i >= 0; i--) if (S.msgs[i].r === 'b') return i; return -1; };
  const drawAll = () => {
    logEl.innerHTML = '';
    logEl.appendChild(heroEl());
    const lb = lastBotIndex();
    if (!S.msgs.length) logEl.querySelector('.hm-first').insertAdjacentHTML('beforeend', chipsHtml(menuChips()));
    S.msgs.forEach((m, i) => logEl.appendChild(msgEl(m, i === lb)));
    drawn = true;
  };
  const addMsg = (m, keep) => {
    if (m.r === 'b' && !m.lg) m.lg = S.lang || 'en';
    if (keep !== false) { S.msgs.push(m); save(); }
    stripChips();
    const el = msgEl(m, m.r === 'b');
    logEl.appendChild(el);
    scrollTo(m.r === 'b' ? el : null);
    return el;
  };
  const showTyping = () => {
    const el = D.createElement('div'); el.className = 'hm-msg bot hm-typing'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="hm-brow"><img class="hm-av" src="${esc(imgAv())}" alt="" width="28" height="28"><div class="hm-bubble"><i></i><i></i><i></i></div></div>`;
    logEl.appendChild(el); srEl.textContent = tr('typing'); scrollTo(null);
  };
  const hideTyping = () => { const t = logEl.querySelector('.hm-typing'); if (t) t.remove(); srEl.textContent = ''; };
  const setBusy = (b) => { busy = b; root.classList.toggle('is-busy', b); updateSend(); };
  const updateSend = () => { if (sendBtn) sendBtn.disabled = busy || !input.value.trim(); };

  /* ----- screen text that depends on the language and theme ----- */
  const themeNow = () => (S.theme === 'dark' ? 'dark' : 'light');
  const menuHtml = () => `
    <div class="hm-mlang"><span class="hm-mlabel">${svg('globe')}${esc(tr('lang'))}</span><div class="hm-langs">${LANGS.map(([c, n]) => `<button type="button" role="menuitemradio" aria-checked="${S.lang === c}" data-setlang="${c}" lang="${LANGATTR[c]}">${esc(n)}</button>`).join('')}</div></div>
    <button type="button" role="menuitem" data-act="theme">${svg(themeNow() === 'dark' ? 'sun' : 'moon')}<span>${esc(themeNow() === 'dark' ? tr('light') : tr('dark'))}</span></button>
    <button type="button" role="menuitem" data-act="about">${svg('info')}<span>${esc(tr('about'))}</span></button>
    <a role="menuitem" href="${esc(waLink(tr('wa_msg', '')))}" target="_blank" rel="noopener noreferrer">${svg('chat')}<span>${esc(tr('wa_menu'))}</span></a>
    <button type="button" role="menuitem" data-act="clear" class="warn">${svg('trash')}<span>${esc(tr('clear'))}</span></button>`;
  const refresh = () => {
    if (!root) return;
    const L = S.lang || 'en';
    root.setAttribute('data-theme', themeNow()); root.setAttribute('data-lang', L);
    panel.setAttribute('lang', LANGATTR[L] || 'en'); panel.setAttribute('dir', L === 'ur' ? 'rtl' : 'ltr');
    fab.setAttribute('aria-label', tr('fab'));
    subEl.textContent = subText();
    input.placeholder = tr('ph'); input.setAttribute('aria-label', tr('ph'));
    sendBtn.setAttribute('aria-label', tr('send'));
    micBtn.setAttribute('aria-label', listening ? tr('mic_on') : tr('mic')); micBtn.title = listening ? tr('mic_on') : tr('mic');
    panel.querySelector('.hm-closebtn').setAttribute('aria-label', tr('close'));
    menuBtn.setAttribute('aria-label', tr('menu'));
    logEl.setAttribute('aria-label', 'HAMA');
    footEl.textContent = tr('foot');
    menuEl.innerHTML = menuHtml();
    const w = logEl.querySelector('[data-welcome] .hm-bubble'); if (w) w.innerHTML = fmt(welcomeText());
    const s = logEl.querySelector('[data-sub]'); if (s) s.textContent = subText();
    const first = logEl.querySelector('.hm-first > .hm-tiles'); if (first) first.outerHTML = chipsHtml(menuChips());
  };

  /* ----- sending a message ----- */
  const ask = async (text, label) => {
    text = String(text == null ? '' : text).trim();
    if (!text || busy || !root) return;
    if (!isOpen) await open();
    setBusy(true);
    const before = S.lang;
    addMsg({ r: 'u', t: String(label || text).slice(0, 400) });
    showTyping();
    const t0 = Date.now();
    let r;
    try { r = await Promise.race([think(text), wait(12000).then(() => { throw new Error('HAMA timeout'); })]); }
    catch (e) { console.warn('HAMA', e); r = R(tr('oops'), { chips: tail() }); }
    r = r || R(tr('oops'), { chips: tail() });
    const need = (FAST() || reduced()) ? 60 : Math.min(1100, 420 + (String(r.t || '').length + (r.ids || []).length * 80) * 1.1);
    if (need > Date.now() - t0) await wait(need - (Date.now() - t0));
    hideTyping();
    if (S.lang !== before) refresh();
    addMsg({ r: 'b', t: String(r.t || ''), ids: (r.ids || []).map(String), chips: (r.chips || []).map((c) => Object.assign({}, c)), tbl: r.tbl || null });
    setBusy(false);
    return r;
  };

  /* ----- voice typing (only where the browser has it) ----- */
  const micState = (on) => { if (!micBtn) return; micBtn.classList.toggle('is-on', !!on); micBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); micBtn.setAttribute('aria-label', on ? tr('mic_on') : tr('mic')); micBtn.title = on ? tr('mic_on') : tr('mic'); input.placeholder = on ? tr('mic_on') : tr('ph'); };
  const stopVoice = () => { if (listening) { try { listening.abort(); } catch (e) { } listening = null; micState(false); } };
  const startVoice = () => {
    if (!SR) { addMsg({ r: 'b', t: tr('no_mic'), ids: [], chips: [] }, false); return; }
    if (listening) { try { listening.stop(); } catch (e) { } return; }
    if (!S.vn) { S.vn = 1; save(); addMsg({ r: 'b', t: tr('voice_note'), ids: [], chips: [] }, false); return; }
    let rec; try { rec = new SR(); } catch (e) { addMsg({ r: 'b', t: tr('listen_err'), ids: [], chips: [] }, false); return; }
    rec.lang = VOICE[S.lang] || 'en-PK'; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
    let heard = '', final = false;
    rec.onresult = (ev) => { heard = ''; for (let i = 0; i < ev.results.length; i++) heard += ev.results[i][0].transcript; final = !!ev.results[ev.results.length - 1].isFinal; input.value = heard.slice(0, 400); updateSend(); };
    rec.onerror = (ev) => { const e = ev && ev.error; if (e === 'not-allowed' || e === 'service-not-allowed') addMsg({ r: 'b', t: tr('mic_denied'), ids: [], chips: [] }, false); else if (e && e !== 'aborted' && e !== 'no-speech') addMsg({ r: 'b', t: tr('listen_err'), ids: [], chips: [] }, false); };
    rec.onend = () => { const was = listening === rec; if (was) listening = null; micState(false); if (was && final && heard.trim()) { input.value = ''; updateSend(); ask(heard); } };
    listening = rec; micState(true);
    try { rec.start(); } catch (e) { listening = null; micState(false); }
  };

  /* ----- opening, closing, menu ----- */
  const closeMenu = () => { if (!menuOpen) return; menuOpen = false; menuEl.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); };
  const toggleMenu = () => { menuOpen = !menuOpen; menuEl.hidden = !menuOpen; menuBtn.setAttribute('aria-expanded', String(menuOpen)); if (menuOpen) { const f = menuEl.querySelector('button, a'); if (f) f.focus(); } };
  const fit = () => {
    if (!isOpen || !panel) return;
    const vv = window.visualViewport; if (!vv || !narrow()) { panel.style.bottom = ''; panel.style.height = ''; return; }
    const kb = (window.innerHeight || vv.height) - vv.height - vv.offsetTop;
    if (kb > 80) { panel.style.bottom = Math.round(kb + 8) + 'px'; panel.style.height = Math.round(Math.min(680, vv.height - 16)) + 'px'; scrollTo(null); }
    else { panel.style.bottom = ''; panel.style.height = ''; }
  };
  const hideNudge = () => { clearTimeout(nudgeTimer); if (nudgeEl) { nudgeEl.remove(); nudgeEl = null; } };
  const showNudge = () => {
    if (isOpen || nudgeEl || narrow() || touchy()) return;
    try { if (sessionStorage.getItem('zham_hama_nudge')) return; sessionStorage.setItem('zham_hama_nudge', '1'); } catch (e) { return; }
    nudgeEl = D.createElement('div'); nudgeEl.className = 'hm-nudge';
    nudgeEl.innerHTML = `<button type="button" class="hm-nudge-go">${esc(tr('nudge'))}</button><button type="button" class="hm-nudge-x" aria-label="${esc(tr('close'))}">${svg('close', 'hm-i sm')}</button>`;
    nudgeEl.querySelector('.hm-nudge-go').addEventListener('click', () => open());
    nudgeEl.querySelector('.hm-nudge-x').addEventListener('click', hideNudge);
    root.appendChild(nudgeEl);
    nudgeTimer = setTimeout(hideNudge, 9000);
  };
  const open = async () => {
    if (isOpen || !root) return;
    isOpen = true; hideNudge();
    if (!drawn) { await cat(); drawAll(); refresh(); }
    panel.classList.add('is-open'); panel.removeAttribute('aria-hidden'); try { panel.inert = false; } catch (e) { }
    D.body.classList.add('hama-open'); fab.setAttribute('aria-expanded', 'true');
    fit(); logEl.scrollTop = S.msgs.length ? logEl.scrollHeight : 0;
    const lastB = logEl.querySelector('.hm-msg.bot:last-of-type'); if (lastB && S.msgs.length && lastB.offsetHeight > logEl.clientHeight - 40) logEl.scrollTop = Math.max(0, lastB.offsetTop - 10);
    setTimeout(() => { try { if (touchy()) panel.focus({ preventScroll: true }); else input.focus({ preventScroll: true }); } catch (e) { } }, FAST() ? 0 : 60);
  };
  const close = () => {
    if (!isOpen || !root) return;
    stopVoice(); closeMenu(); isOpen = false;
    panel.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true'); try { panel.inert = true; } catch (e) { }
    panel.style.bottom = ''; panel.style.height = '';
    D.body.classList.remove('hama-open'); fab.setAttribute('aria-expanded', 'false');
    try { fab.focus({ preventScroll: true }); } catch (e) { }
  };
  const reset = () => {
    stopVoice();
    S = blank();
    try { localStorage.removeItem('zham_' + KEY); } catch (e) { }
    if (root && drawn) { drawAll(); refresh(); }
  };
  const clearChat = () => {
    reset(); closeMenu();
    if (root) { const el = msgEl({ r: 'b', t: tr('cleared'), ids: [], chips: [] }, false); logEl.querySelector('.hm-first').after(el); logEl.scrollTop = 0; }
  };

  /* ----- building the screen once ----- */
  const build = () => {
    root = D.createElement('div'); root.className = 'hm'; root.setAttribute('data-hama', '');
    root.innerHTML = `
      <button type="button" class="hm-fab" aria-haspopup="dialog" aria-expanded="false" aria-controls="hm-panel"><img src="${esc(imgAv())}" alt="" width="58" height="58"><span class="hm-fab-ring" aria-hidden="true"></span></button>
      <section class="hm-panel" id="hm-panel" role="dialog" aria-modal="false" aria-labelledby="hm-title" tabindex="-1" aria-hidden="true">
        <header class="hm-head">
          <img class="hm-head-av" src="${esc(imgAv())}" alt="" width="40" height="40">
          <div class="hm-head-t"><div class="hm-title" id="hm-title">HAMA</div><div class="hm-sub"></div></div>
          <button type="button" class="hm-ib hm-menubtn" aria-haspopup="menu" aria-expanded="false" aria-controls="hm-menu">${svg('dots')}</button>
          <button type="button" class="hm-ib hm-closebtn">${svg('close')}</button>
          <div class="hm-menu" id="hm-menu" role="menu" hidden></div>
        </header>
        <div class="hm-log" role="log" tabindex="0"></div>
        <div class="hm-sr" role="status" aria-live="polite"></div>
        <form class="hm-form" autocomplete="off">
          <input class="hm-input" type="text" enterkeyhint="send" maxlength="400" autocomplete="off" autocapitalize="sentences" spellcheck="false">
          <button type="button" class="hm-mic"${SR ? '' : ' hidden'}>${svg('mic')}</button>
          <button type="submit" class="hm-send" disabled>${svg('send')}</button>
        </form>
        <p class="hm-foot"></p>
      </section>`;
    D.body.appendChild(root);
    fab = root.querySelector('.hm-fab'); panel = root.querySelector('.hm-panel'); logEl = root.querySelector('.hm-log'); form = root.querySelector('.hm-form');
    input = root.querySelector('.hm-input'); sendBtn = root.querySelector('.hm-send'); micBtn = root.querySelector('.hm-mic'); menuBtn = root.querySelector('.hm-menubtn');
    menuEl = root.querySelector('.hm-menu'); srEl = root.querySelector('.hm-sr'); subEl = root.querySelector('.hm-sub'); footEl = root.querySelector('.hm-foot');
    try { panel.inert = true; } catch (e) { }
    refresh();

    fab.addEventListener('click', open);
    root.querySelector('.hm-closebtn').addEventListener('click', close);
    menuBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
    micBtn.addEventListener('click', startVoice);
    input.addEventListener('input', updateSend);
    form.addEventListener('submit', (e) => { e.preventDefault(); const v = input.value; if (!v.trim() || busy) return; input.value = ''; updateSend(); ask(v); });
    logEl.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b && !b.disabled) ask(b.getAttribute('data-c'), b.getAttribute('data-l')); });
    logEl.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = ph(); } }, true);
    menuEl.addEventListener('click', (e) => {
      const l = e.target.closest('[data-setlang]'), a = e.target.closest('[data-act]');
      if (l) { const code = l.getAttribute('data-setlang'), name = (LANGS.find((x) => x[0] === code) || [])[1] || code; closeMenu(); ask('@lang:' + code, name); }
      else if (a) {
        const act = a.getAttribute('data-act');
        if (act === 'theme') { S.theme = themeNow() === 'dark' ? 'light' : 'dark'; save(); refresh(); closeMenu(); }
        else if (act === 'about') { closeMenu(); ask('@about', tr('about')); }
        else if (act === 'clear') clearChat();
      } else if (e.target.closest('a')) closeMenu();
    });
    panel.addEventListener('click', (e) => { if (menuOpen && !e.target.closest('.hm-menu, .hm-menubtn')) closeMenu(); });
    D.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen) return;
      if (menuOpen) { closeMenu(); menuBtn.focus(); } else close();
    });
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
    window.addEventListener('resize', () => { if (isOpen) fit(); });
    window.addEventListener('pagehide', stopVoice);
  };

  const boot = () => {
    if (cfg().enabled === false || root) return;
    build();
    nudgeTimer = setTimeout(showNudge, FAST() ? 150 : 7000);
    if (/#hama\b/.test(location.hash)) open();
  };

  Z.hama = {
    version: '20261219a', open, close, toggle: () => (isOpen ? close() : open()), isOpen: () => isOpen,
    ask, think, cmd, state: () => S, dict: T, reset, cat, byId: (id) => byId(id), el: () => root
  };
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
