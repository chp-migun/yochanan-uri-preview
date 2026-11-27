/* סל הקניות בלי לעזוב את הדף (אבן 4 בדף "ביטים").
   - כל כפתור עם data-add="מספר-מוצר" מוסיף לסל. כשהמקצב כבר בסל, אותו כפתור פותח את חלונית הסל.
   - ההוספה: נקודה זוהרת "עפה" מהכפתור אל העגלה שבסרגל, העגלה קופצת, המונה מתעדכן,
     ומתחת לעגלה מופיעה בועה קטנה עם הסכום, "לתשלום" ו"צפייה בסל".
   - לחיצה על העגלה בסרגל (בדף הזה) פותחת חלונית סל מהצד במקום לעבור לדף אחר. בטלפון — מלמטה.

   שני מצבים:
   - באתר האמיתי (yochananuri.com): מדברים עם הסל של האתר באותן שלוש כתובות שהקוד המיוחד של האתר כבר משתמש בהן
     (מצב הסל, הוספה, הסרה — בתוך האתר, עם העוגיות של הגולש). כך העגלה בכל שאר האתר רואה את אותו סל.
   - בכל מקום אחר (המחשב שלך, קישור הבדיקה): סל להדגמה בלבד, שנשמר רק בלשונית הזו. שום דבר לא נשלח. */
(() => {
  const LIVE = /(^|\.)yochananuri\.com$/.test(location.hostname);
  const URLS = { state: "/?wc-ajax=yu_commerce_state", add: "/?wc-ajax=add_to_cart", remove: "/?wc-ajax=remove_from_cart",
    cart: "https://yochananuri.com/cart/", checkout: "https://yochananuri.com/checkout/" };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const icon = document.querySelector('.yu-tools a[href$="/cart/"]');
  const bar = document.querySelector(".yu-bar");
  const known = new Map();               /* מספר מוצר ← { n: שם, f: תיקייה, p: לפני מע"מ, t: כולל, u: דף המוצר } */
  let ids = [], count = 0, keys = {}, ready = !LIVE;
  const busy = new Set();
  const listeners = new Set();

  const nis = (n) => (Math.round(n * 100) / 100).toLocaleString("en-US") + " ₪";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const has = (id) => ids.includes(String(id));

  /* ===== שמירה: בגרסת הבדיקה — רק בלשונית הזו ===== */
  const SKEY = "yuCartTest";
  if (!LIVE) { try { ids = JSON.parse(sessionStorage.getItem(SKEY) || "[]").map(String); count = ids.length; } catch { ids = []; } }
  const save = () => { if (!LIVE) try { sessionStorage.setItem(SKEY, JSON.stringify(ids)); } catch {} };

  /* ===== מול האתר האמיתי ===== */
  const request = async (url, body) => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(url, { method: body ? "POST" : "GET", body, credentials: "same-origin", cache: "no-store", signal: ctl.signal });
      if (!r.ok) throw new Error("http");
      return await r.json();
    } finally { clearTimeout(timer); }
  };
  const loadState = async () => {
    try {
      const s = await request(URLS.state);
      if (!Array.isArray(s.cart)) throw new Error("state");
      /* באותה תשובה מגיעה גם רשימת המועדפים — המועדפים (fav.js) מקבלים אותה מכאן, בלי לשאול את האתר פעמיים */
      document.dispatchEvent(new CustomEvent("yu:state", { detail: s }));
      keys = s.cartKeys || keys;
      if (busy.size) return;                          /* הוספה/הסרה אחרת עוד בדרך — לא דורסים את מה שכבר מוצג */
      ids = s.cart.map(String); count = Number.isInteger(s.count) ? s.count : ids.length; keys = s.cartKeys || {};
      ready = true; paint();
    } catch { /* אם לא הצליח — העגלה פשוט מתנהגת כמו קישור רגיל לדף הסל */ }
  };

  /* ===== הוספה והסרה ===== */
  const add = async (id, from) => {
    id = String(id); if (busy.has(id) || has(id)) return;
    busy.add(id); ids.push(id); count++;                /* מציגים מיד; אם נכשל — מחזירים */
    paint(); fly(from, id);
    if (LIVE) {
      try {
        const d = await request(URLS.add, new URLSearchParams({ product_id: id, quantity: "1" }));
        if (d.error || !d.fragments) throw new Error("add");
        loadState();                                    /* מקבלים את מפתחות השורות בסל, בשביל הסרה */
      } catch { ids = ids.filter((x) => x !== id); count = Math.max(0, count - 1); note("ההוספה לסל לא הצליחה. אפשר לנסות שוב."); }
    }
    busy.delete(id); save(); paint();
  };
  const remove = async (id) => {
    id = String(id); if (busy.has(id) || !has(id)) return;
    busy.add(id); const before = [ids, count];
    ids = ids.filter((x) => x !== id); count = Math.max(0, count - 1); paint();
    if (LIVE) {
      try {
        let k = keys[id] || [];
        if (!k.length) { const s = await request(URLS.state); k = (s.cartKeys || {})[id] || []; }
        if (!k.length) throw new Error("key");
        for (const key of k) { const d = await request(URLS.remove, new URLSearchParams({ cart_item_key: key })); if (d.error) throw new Error("remove"); }
        delete keys[id];
      } catch { [ids, count] = before; note("ההסרה מהסל לא הצליחה. אפשר לנסות שוב."); }
    }
    busy.delete(id); save(); paint();
  };

  /* ===== העגלה בסרגל: מונה, והיא פותחת את החלונית ===== */
  let badge = null;
  if (icon) {
    badge = document.createElement("span"); badge.className = "yc-badge num"; badge.hidden = true; icon.append(badge);
    icon.setAttribute("aria-haspopup", "dialog");
    icon.addEventListener("click", (e) => { if (!ready) return; e.preventDefault(); openDrawer(icon); });
  }

  /* ===== החלונית ===== */
  const dlg = document.createElement("dialog");
  dlg.className = "yc"; dlg.setAttribute("aria-labelledby", "yc-title");
  dlg.innerHTML = `<div class="yc-in">
    <header class="yc-head"><span class="yu-y" aria-hidden="true"></span><h2 id="yc-title">הסל שלך <span class="yc-n num"></span></h2>
      <button type="button" class="yc-x" aria-label="סגירת הסל"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></header>
    ${LIVE ? "" : '<p class="yc-test">גרסת בדיקה: הסל הזה להדגמה בלבד. שום דבר לא נוסף לסל האמיתי באתר.</p>'}
    <ul class="yc-list" role="list"></ul>
    <div class="yc-empty"><p>הסל ריק.</p><p>לוחצים "הוספה לסל" ליד מקצב, והוא יופיע כאן.</p></div>
    <p class="yc-other"></p>
    <footer class="yc-foot">
      <dl class="yc-sum">
        <div><dt>לפני מע"מ</dt><dd class="num yc-net"></dd></div>
        <div><dt>מע"מ</dt><dd class="num yc-vat"></dd></div>
        <div class="yc-total"><dt>סה"כ לתשלום</dt><dd class="num yc-tot"></dd></div>
      </dl>
      <a class="btn btn-main yc-pay" href="${URLS.checkout}">לתשלום <span aria-hidden="true">←</span></a>
      <div class="yc-links"><a class="yc-full" href="${URLS.cart}">לסל המלא</a><button type="button" class="yc-back">להמשיך לבחור</button></div>
      <p class="yc-msg" role="status" aria-live="polite"></p>
    </footer>
  </div>`;
  document.body.append(dlg);
  const $d = (s) => dlg.querySelector(s);
  let opener = null, closing = 0;
  const openDrawer = (from) => {
    hideBubble(); opener = from || null; clearTimeout(closing);
    if (!dlg.open) dlg.showModal();
    document.documentElement.classList.add("yc-lock");      /* הדף שמאחור לא נגלל בזמן שהחלונית פתוחה */
    lastList = ""; paint();
    requestAnimationFrame(() => requestAnimationFrame(() => dlg.classList.add("on")));
  };
  const closeDrawer = () => {
    if (!dlg.open) return;
    dlg.classList.remove("on");
    closing = setTimeout(() => { dlg.close(); }, still ? 0 : 380);
  };
  dlg.addEventListener("close", () => { dlg.classList.remove("on"); document.documentElement.classList.remove("yc-lock"); opener?.focus({ preventScroll: true }); });
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeDrawer(); });     /* Esc — סוגרים עם התנועה */
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) return closeDrawer();                                      /* לחיצה על הרקע הכהה */
    if (e.target.closest(".yc-x, .yc-back")) return closeDrawer();
    const rm = e.target.closest(".yc-rm"); if (rm) return remove(rm.dataset.id);
    if (!LIVE && e.target.closest(".yc-pay, .yc-full")) { e.preventDefault(); say("גרסת בדיקה: התשלום והסל המלא יעבדו באתר עצמו."); }
  });
  const say = (text) => { const m = $d(".yc-msg"); m.textContent = text; clearTimeout(m._t); m._t = setTimeout(() => (m.textContent = ""), 4000); };

  const sums = () => {
    let net = 0, tot = 0, other = 0;
    ids.forEach((id) => { const x = known.get(id); if (x) { net += x.p; tot += x.t; } else other++; });
    return { net, tot, other: other + Math.max(0, count - ids.length) };
  };

  /* ===== ציור: המונה, הכפתורים, והחלונית אם היא פתוחה ===== */
  let lastList = "";
  const paint = () => {
    if (badge) { badge.textContent = count; badge.hidden = !ready || !count; }
    if (icon) icon.setAttribute("aria-label", ready && count ? `עגלת הקניות: ${count} פריטים` : "עגלת הקניות");
    mark(document);
    listeners.forEach((f) => f());
    if (!dlg.open) return;
    const s = sums();
    $d(".yc-n").textContent = count ? `(${count})` : "";
    const sig = ids.join(",") + "|" + [...busy].join(",");
    if (sig !== lastList) {
      lastList = sig;
      $d(".yc-list").innerHTML = ids.filter((id) => known.has(id)).map((id) => {
        const x = known.get(id);
        return `<li class="yc-row"${busy.has(id) ? ' aria-busy="true"' : ""}>
          <span class="yc-dot" aria-hidden="true"></span>
          <div class="yc-info"><a class="yc-name" href="${esc(x.u)}"><bdi>${esc(x.n)}</bdi></a>${x.f ? `<span class="yc-f"><bdi>${esc(x.f)}</bdi></span>` : ""}</div>
          <span class="yc-price"><b class="num">${nis(x.t)}</b><small>כולל מע"מ</small></span>
          <button type="button" class="yc-rm" data-id="${id}" aria-label="הסרה מהסל: ${esc(x.n)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg></button>
        </li>`;
      }).join("");
    }
    $d(".yc-empty").hidden = count > 0;
    $d(".yc-other").textContent = s.other ? `ועוד ${s.other === 1 ? "פריט אחד" : s.other + " פריטים"} מדפים אחרים באתר. הסכום המלא — בסל המלא.` : "";
    $d(".yc-foot").hidden = !count;
    $d(".yc-net").textContent = nis(s.net);
    $d(".yc-vat").textContent = nis(s.tot - s.net);
    $d(".yc-tot").textContent = nis(s.tot);
  };
  /* הכפתור בכרטיס/בנגן: "הוספה לסל", או "בסל" עם סימן. זוכרים מה כבר צויר, כדי לא לגעת בכפתור שלא השתנה */
  const mark = (root) => root.querySelectorAll("[data-add]").forEach(markBtn);
  const markBtn = (b) => {
    const id = b.dataset.add, inCart = has(id), x = known.get(String(id));
    if (b._id === id && b._in === inCart && b._busy === busy.has(id)) return;
    b._id = id; b._in = inCart; b._busy = busy.has(id);
    b.classList.toggle("in-cart", inCart);
    b.setAttribute("aria-busy", busy.has(id));
    const label = b.querySelector(".lbl"); if (label) label.textContent = inCart ? "בסל" : "הוספה לסל";
    b.setAttribute("aria-label", (inCart ? "בסל — פתיחת הסל: " : "הוספה לסל: ") + (x ? x.n : ""));
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    e.preventDefault();
    if (!ready) { location.href = b.dataset.url || URLS.cart; return; }   /* הסל של האתר עוד לא ענה — הולכים לדף המוצר */
    has(b.dataset.add) ? openDrawer(b) : add(b.dataset.add, b);
  });

  /* ===== "עף לסל" ===== */
  /* היעד: העגלה בסרגל. אם הסרגל מוסתר בגלילה — מחזירים אותו, ומחשבים את המקום שבו העגלה תהיה כשיחזור */
  const target = () => {
    if (!icon || !icon.offsetParent) return null;
    window.YU_BAR?.show();
    const r = icon.getBoundingClientRect();
    const shift = bar ? bar.getBoundingClientRect().top - parseFloat(getComputedStyle(bar).top) : 0;
    return { x: r.left + r.width / 2, y: r.top - shift + r.height / 2 };
  };
  const fly = (from, id) => {
    const to = target();
    const land = () => { if (icon && !still) icon.animate([{ scale: 1 }, { scale: 1.28 }, { scale: 1 }], { duration: 420, easing: "cubic-bezier(.3,1.6,.5,1)" }); bubble(id); };
    if (!to || !from || still) return land();
    const a = from.getBoundingClientRect(), sx = a.left + a.width / 2, sy = a.top + a.height / 2;
    /* שתי שכבות: החיצונית זזה לרוחב בקצב אחיד, הפנימית לגובה עם "קפיצה" קטנה בהתחלה — יחד זו קשת */
    const outer = document.createElement("span"), inner = document.createElement("span");
    outer.className = "yc-fly"; inner.className = "yc-fly-dot"; inner.innerHTML = '<span class="yu-y"></span>';
    outer.style.left = sx + "px"; outer.style.top = sy + "px";
    outer.append(inner); document.body.append(outer);
    const dur = 760;
    outer.animate([{ translate: "0 0" }, { translate: `${to.x - sx}px 0` }], { duration: dur, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" });
    inner.animate([{ translate: "0 0", scale: .6, opacity: 0 }, { opacity: 1, scale: 1.15, offset: .18 }, { translate: `0 ${to.y - sy}px`, scale: .45, opacity: .9 }],
      { duration: dur, easing: "cubic-bezier(.35,-0.55,.65,1)", fill: "forwards" }).finished.then(() => { outer.remove(); land(); });
  };

  /* ===== הבועה שמתחת לעגלה, אחרי הוספה ===== */
  const bub = document.createElement("div");
  bub.className = "yc-bubble"; bub.setAttribute("role", "status"); bub.hidden = true;
  document.body.append(bub);
  let bubT = 0;
  const bubble = (id) => {
    const x = known.get(String(id)); if (!x) return;
    const s = sums();
    bub.innerHTML = `<p class="yc-b-top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>
        נוסף לסל: <b><bdi>${esc(x.n)}</bdi></b></p>
      <p class="yc-b-sum">${count === 1 ? "פריט אחד" : `<span class="num">${count}</span> פריטים`} · <b class="num">${nis(s.tot)}</b> כולל מע"מ</p>
      ${LIVE ? "" : '<p class="yc-b-test">גרסת בדיקה — להדגמה בלבד</p>'}
      <div class="yc-b-act"><button type="button" class="btn btn-main yc-b-open">צפייה בסל</button><a class="btn btn-ghost yc-b-pay" href="${URLS.checkout}">לתשלום</a></div>`;
    if (icon && icon.offsetParent) {
      const r = icon.getBoundingClientRect(), shift = bar ? bar.getBoundingClientRect().top - parseFloat(getComputedStyle(bar).top) : 0;
      bub.style.setProperty("--top", Math.round(r.bottom - shift + 12) + "px");
      bub.style.setProperty("--left", Math.round(r.left + r.width / 2) + "px");
    }
    bub.hidden = false; bub.classList.remove("on");
    requestAnimationFrame(() => requestAnimationFrame(() => bub.classList.add("on")));
    clearTimeout(bubT); bubT = setTimeout(hideBubble, 5000);
  };
  const hideBubble = () => { clearTimeout(bubT); if (bub.hidden) return; bub.classList.remove("on"); setTimeout(() => { if (!bub.classList.contains("on")) bub.hidden = true; }, 300); };
  bub.addEventListener("pointerenter", () => clearTimeout(bubT));
  bub.addEventListener("pointerleave", () => { bubT = setTimeout(hideBubble, 2500); });
  bub.addEventListener("click", (e) => {
    if (e.target.closest(".yc-b-open")) { openDrawer(icon); return; }
    if (!LIVE && e.target.closest(".yc-b-pay")) { e.preventDefault(); openDrawer(icon); say("גרסת בדיקה: התשלום יעבוד באתר עצמו."); }
  });
  const note = (text) => { if (dlg.open) say(text); else { bub.innerHTML = `<p class="yc-b-top">${esc(text)}</p>`; bub.hidden = false; requestAnimationFrame(() => bub.classList.add("on")); clearTimeout(bubT); bubT = setTimeout(hideBubble, 4500); } };

  /* ===== לשימוש מבחוץ ===== */
  window.YU_CART = {
    live: LIVE,
    /* הדף מוסר את רשימת המוצרים שהוא מכיר (שם, תיקייה ומחירים) */
    known(list) { list.forEach((x) => known.set(String(x.i), { n: x.n, f: x.f, p: x.p, t: x.t, u: x.u })); paint(); },
    has, add, remove, open: () => openDrawer(icon), close: closeDrawer,
    paint, mark, onChange(f) { listeners.add(f); },
    /* לשאול את האתר שוב מה בסל — למשל אחרי הוספה מתוך הסימולטור (sim.js) */
    reload() { if (LIVE) loadState(); },
    get ids() { return [...ids]; }, get count() { return count; },
  };
  if (LIVE) loadState();
  paint();
})();
