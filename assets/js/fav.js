/* המועדפים (דף "ביטים").
   - כל כפתור עם data-fav="מספר-מוצר" הוא לב: לחיצה שומרת את המקצב או מסירה אותו. הלב "קופץ" ומתמלא, עם ניצוצות קטנים.
   - בסרגל העליון, ליד העגלה: לב עם מונה. לחיצה עליו מציגה ברשימה רק את המועדפים (beats.js — YU_BEATS.showFavs).

   שני מצבים, כמו בסל:
   - באתר האמיתי (yochananuri.com): אותו מנגנון שהאתר משתמש בו היום — רשימת המועדפים מגיעה עם מצב הסל
     (cart.js שולח אותה באירוע yu:state), ושמירה/הסרה נשלחות ל-admin-ajax.php בפעולות של JetEngine (wish_list).
   - בכל מקום אחר (המחשב שלך, קישור הבדיקה): המועדפים נשמרים רק בדפדפן הזה. שום דבר לא נשלח. */
(() => {
  const LIVE = /(^|\.)yochananuri\.com$/.test(location.hostname);
  const AJAX = "/wp-admin/admin-ajax.php";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HEART = '<svg class="i-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.8 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.4 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';
  let favs = new Set();
  const busy = new Set(), listeners = new Set();

  /* ===== שמירה בגרסת הבדיקה: בדפדפן הזה בלבד ===== */
  const KEY = "yuFavTest";
  if (!LIVE) { try { JSON.parse(localStorage.getItem(KEY) || "[]").forEach((x) => favs.add(String(x))); } catch {} }
  const save = () => { if (!LIVE) try { localStorage.setItem(KEY, JSON.stringify([...favs])); } catch {} };

  /* ===== באתר האמיתי: הרשימה מגיעה עם מצב הסל ===== */
  document.addEventListener("yu:state", (e) => {
    const f = e.detail && e.detail.favorites;
    if (!Array.isArray(f) || busy.size) return;                 /* שמירה אחרת עוד בדרך — לא דורסים */
    favs = new Set(f.map(String)); paint();
  });

  /* ===== הלב בסרגל העליון, לפני העגלה ===== */
  const cartIcon = document.querySelector('.yu-tools a[href$="/cart/"]');
  let head = null, badge = null;
  if (cartIcon) {
    head = document.createElement("button");
    head.type = "button"; head.className = "yu-icon yf-head";
    head.innerHTML = HEART + '<span class="yc-badge yf-badge" hidden></span>';
    badge = head.querySelector(".yf-badge");
    cartIcon.before(head);
    /* בדף "ביטים" — מסנן את הרשימה. בדף של מקצב בודד — עובר לדף "ביטים" ומציג שם את המועדפים (#favs).
       הכתובת נלקחת מהקישור "ביטים" שבסרגל, כדי שתעבוד גם בקישור הבדיקה (תת-תיקייה) */
    head.addEventListener("click", () => {
      if (window.YU_BEATS && YU_BEATS.showFavs) return YU_BEATS.showFavs();
      const a = document.querySelector('.yu-nav a[href$="/all-rhythms/"], a[href$="/all-rhythms/"]');
      if (a) location.href = a.href + "#favs";
    });
  }
  /* הודעה לקוראי מסך, ולמקרה שהשמירה נכשלה */
  const live = document.createElement("p");
  live.className = "sr"; live.setAttribute("role", "status"); live.setAttribute("aria-live", "polite");
  document.body.append(live);
  const say = (t) => { live.textContent = ""; requestAnimationFrame(() => (live.textContent = t)); };

  /* ===== שמירה והסרה ===== */
  const toggle = async (id, btn) => {
    id = String(id); if (busy.has(id)) return;
    const add = !favs.has(id), name = (btn && btn.dataset.name) || "המקצב";
    busy.add(id); add ? favs.add(id) : favs.delete(id);
    paint(); if (add && btn) pop(btn);
    say(add ? `${name} נשמר במועדפים` : `${name} הוסר מהמועדפים`);
    if (LIVE) {
      try {
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 20000);
        const r = await fetch(AJAX, { method: "POST", credentials: "same-origin", signal: ctl.signal,
          body: new URLSearchParams({ action: "jet_engine_" + (add ? "add_to_store_" : "remove_from_store_") + "wish_list", store: "wish_list", post_id: id }) });
        clearTimeout(timer);
        const d = await r.json();
        if (!d || !d.success) throw new Error("fav");
      } catch {
        add ? favs.delete(id) : favs.add(id);                     /* מחזירים את מה שהיה */
        say("השמירה במועדפים לא הצליחה. אפשר לנסות שוב.");
        if (btn) { btn.classList.remove("yf-err"); void btn.offsetWidth; btn.classList.add("yf-err"); }
      }
    }
    busy.delete(id); save(); paint();
  };

  /* הלב קופץ, ומסביבו שש נקודות שעפות החוצה ונעלמות (רק transform ו-opacity) */
  const pop = (btn) => {
    if (still) return;
    btn.classList.remove("yf-pop"); void btn.offsetWidth; btn.classList.add("yf-pop");
    const b = document.createElement("span");
    b.className = "yf-burst"; b.setAttribute("aria-hidden", "true");
    b.innerHTML = "<i></i>".repeat(6);
    btn.append(b);
    setTimeout(() => b.remove(), 700);
  };

  /* ===== ציור: כל הלבבות בדף, והמונה בסרגל ===== */
  const markBtn = (b) => {
    const id = b.dataset.fav, on = favs.has(id), wait = busy.has(id);
    if (b._id === id && b._on === on && b._wait === wait) return;   /* לא נוגעים במה שלא השתנה */
    b._id = id; b._on = on; b._wait = wait;
    b.classList.toggle("is-fav", on);
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-busy", String(wait));
    b.setAttribute("aria-label", (on ? "הסרה מהמועדפים: " : "שמירה במועדפים: ") + (b.dataset.name || ""));
  };
  const mark = (root) => (root || document).querySelectorAll("[data-fav]").forEach((b) => { if (b.dataset.fav) markBtn(b); });
  function paint() {
    mark();
    if (head) {
      badge.textContent = favs.size; badge.hidden = !favs.size;
      head.setAttribute("aria-label", favs.size ? `המועדפים שלי: ${favs.size}` : "המועדפים שלי");
      head.title = "המועדפים שלי";
    }
    listeners.forEach((f) => f());
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-fav]");
    if (!b || !b.dataset.fav) return;
    e.preventDefault();
    toggle(b.dataset.fav, b);
  });

  window.YU_FAV = {
    live: LIVE, HEART,
    has: (id) => favs.has(String(id)), toggle, mark,
    onChange(f) { listeners.add(f); },
    get ids() { return [...favs]; }, get count() { return favs.size; },
  };
  paint();
})();
