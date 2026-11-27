/* דף "ביטים", אבן 5 — מסגרת לסימולטור של מסך האורגן.
   הסימולטור עצמו הוא הקוד של האתר (התוסף yu-invai, הדף /simulator/). אנחנו רק עוטפים אותו:
   - בוחר אורגן גדול וחד מחוץ למסך (Tyros 5 / SX920 / ג'נוס), ומסגרת כמו גוף של אורגן עם ה-Y.
   - באתר האמיתי: הסימולטור החי נטען בתוך המסגרת, ושלוש התמונות המטושטשות שבו (סמל התיקייה, הכותרת עם
     הלשוניות ושורת הכפתורים) מוחלפות בציור חד באותן מידות בדיוק (assets/img/sim). בוחר האורגנים הקטן שבתוכו
     מוסתר, כי הבוחר שלנו מחליף אותו.
   - בגרסת הבדיקה: אסור לטעון את הסימולטור החי (יש בו הוספה לסל, והיא הייתה מגיעה לאתר האמיתי). במקומו —
     עותק של המסך עם התיקיות האמיתיות מהנתונים, ולחיצה על תיקייה מסננת את רשימת המקצבים שמתחת. */
(() => {
  const host = document.getElementById("yu-inline-simulator");
  if (!host) return;
  const LIVE = /(^|\.)yochananuri\.com$/.test(location.hostname);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ORGANS = { tyros5: "Tyros 5", "psr-sx900": "SX920", genos: "Genos" };
  /* התיקייה של הציורים החדים — לפי המקום של הקובץ הזה עצמו (assets/js ← assets/img/sim),
     כך שזה עובד גם באתר וגם בקישור הבדיקה, שיושב בתת-תיקייה */
  const IMG = new URL("../img/sim/", (document.currentScript && document.currentScript.src) || location.origin + "/assets/js/").href;
  const SHARP = {                                           /* שם התמונה המקורית ← הציור החד */
    taD01Folder: IMG + "folder.svg",
    "header-sharpened": IMG + "style-head.svg",
    "footer-sharpened": IMG + "style-foot.svg",
  };
  const picks = [...document.querySelectorAll(".b-organ")];
  const nameEl = document.querySelector(".b-bezel-name");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* האורגן ששמור אצל הגולש (העוגייה של האתר), כמו בדף המקורי */
  const saved = (document.cookie.match(/(?:^|; )organ=([^;]+)/) || [])[1];
  let organ = saved in ORGANS ? saved : "tyros5";
  const show = (m) => {
    picks.forEach((b) => b.setAttribute("aria-checked", String(b.dataset.organ === m)));
    if (nameEl) nameEl.textContent = ORGANS[m];
  };
  show(organ);

  let frame = null;
  picks.forEach((b) => b.addEventListener("click", () => {
    const m = b.dataset.organ;
    if (!(m in ORGANS) || m === organ) return;
    organ = m; show(m);
    if (frame) { host.classList.remove("yu-loaded"); frame.src = urlOf(m); }
    else if (!LIVE) { host.classList.remove("flash"); void host.offsetWidth; host.classList.add("flash"); }
  }));

  /* ===== גרסת הבדיקה: עותק המסך ===== */
  if (!LIVE) {
    const folders = (window.YU_BEATS && YU_BEATS.folders) || [];
    const bell = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg>';
    host.innerHTML = `<div class="b-replica" dir="ltr">
        <img class="b-rep-head" src="${SHARP["header-sharpened"]}" alt="" width="2504" height="236">
        <div class="b-rep-grid" style="--rows:${Math.max(5, Math.ceil(folders.length / 2))}">
          ${folders.map((f) => `<button type="button" class="b-rep-folder" data-f="${esc(f)}" aria-label="להצגת המקצבים בתיקייה ${esc(f)}">
            <img src="${SHARP.taD01Folder}" alt="" width="39" height="36"><bdi>${esc(f)}</bdi><span class="b-rep-bell">${bell}</span></button>`).join("")}
        </div>
        <img class="b-rep-foot" src="${SHARP["footer-sharpened"]}" alt="" width="2524" height="228">
      </div>`;
    host.classList.add("yu-loaded", "is-replica");
    host.addEventListener("click", (e) => {
      const f = e.target.closest(".b-rep-folder");
      if (f && window.YU_BEATS) YU_BEATS.showFolder(f.dataset.f);
    });
    return;
  }

  /* ===== באתר האמיתי: הסימולטור החי ===== */
  document.querySelectorAll(".b-sim .b-test-only").forEach((el) => el.remove());
  /* הכתובת של הסימולטור — כמו בדף המקורי (אם הקוד של האתר מכין אותה מראש, משתמשים בשלו) */
  const urlOf = (m) => (typeof window.yuPreparedSimulatorURL === "function" ? window.yuPreparedSimulatorURL(m) : "/simulator/?yu_embed=1&organ=" + m);

  const mount = () => {
    if (frame) return;
    frame = document.createElement("iframe");
    frame.title = "סימולטור מקצבים ובחירת אורגן";
    frame.src = urlOf(organ);
    frame.addEventListener("load", prepare);
    host.append(frame);
  };
  /* נטען כשהמסגרת מתקרבת למסך — לא מכביד על פתיחת הדף */
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); mount(); } }, { rootMargin: "700px 0px" }).observe(host);
  /* הסימולטור מודיע כשהוא מוכן (כמו בדף המקורי) */
  addEventListener("message", (e) => { if (frame && e.source === frame.contentWindow && e.origin === location.origin && e.data === "yu-simulator-ready") prepare(); });

  let watch = null, sizeObs = null;
  function prepare() {
    let doc;
    try { doc = frame.contentDocument; } catch { return; }
    if (!doc || !doc.body) return;
    if (!doc.getElementById("yu-sim-fit")) {
      const st = doc.createElement("style");
      st.id = "yu-sim-fit";
      st.textContent = "html{margin-top:0!important;overflow:hidden!important}body{padding-top:0!important;padding-bottom:0!important}"
        + "header,footer,.elementor-location-header,.elementor-location-footer,#wpadminbar,.ally-widget-container,[aria-label=\"וידג'ט נגישות\"]{display:none!important}"
        + "#yu-simulator-player{position:relative!important;inset:auto!important;transform:none!important;margin:16px auto 24px!important;z-index:auto!important}body.yu-has-player{padding-bottom:0!important}"
        + "[data-yu-sim-hidden],#yu-organ-models{display:none!important}";   /* בוחרי האורגן שבתוך הסימולטור — שלנו מחליף אותם */
      doc.head.append(st);
    }
    sharpen(doc);
    hidePicker(doc);
    /* תמונות ותיקיות שנוספות אחר כך (פתיחת תיקייה) — מחליפים גם אותן. בודקים פעם אחת לכל פריים לכל היותר */
    if (watch) watch.disconnect();
    let queued = false;
    watch = new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; sharpen(doc); hidePicker(doc); fit(doc); }); });
    watch.observe(doc.body, { childList: true, subtree: true });
    if (sizeObs) sizeObs.disconnect();
    sizeObs = new ResizeObserver(() => fit(doc));
    sizeObs.observe(doc.querySelector("#yu-simulator-embed-main") || doc.body);
    /* קישור לדף הזה מתוך הסימולטור — גוללים לרשימה במקום לטעון את הדף בתוך עצמו */
    if (!doc._yuLinks) {
      doc._yuLinks = true;
      doc.addEventListener("click", (e) => {
        const a = e.target.closest && e.target.closest("a[href]");
        if (!a) return;
        const u = new URL(a.href, location.href);
        if (u.origin === location.origin && u.pathname.replace(/\/$/, "") === "/all-rhythms") {
          e.preventDefault(); e.stopImmediatePropagation();
          document.getElementById("rhythms").scrollIntoView({ behavior: still ? "auto" : "smooth" });
        }
      }, true);
      /* הוספה לסל מתוך הסימולטור — הסל של הדף שואל את האתר שוב */
      const $ = frame.contentWindow.jQuery;
      if ($) $(doc.body).on("added_to_cart removed_from_cart", () => window.YU_CART && YU_CART.reload());
    }
    fit(doc);
    host.classList.add("yu-loaded");
  }
  /* הוספה לסל מהדף — הסימולטור מרענן את הסל שלו (האירוע הרגיל של ווקומרס) */
  if (window.YU_CART) YU_CART.onChange(() => {
    try { const $ = frame && frame.contentWindow.jQuery; if ($) $(frame.contentDocument.body).trigger("wc_fragment_refresh"); } catch {}
  });

  function sharpen(doc) {
    doc.querySelectorAll("img").forEach((img) => {
      if (img.dataset.yuSharp) return;
      const src = img.getAttribute("src") || "";
      const key = Object.keys(SHARP).find((k) => src.includes(k));
      if (!key) return;
      img.dataset.yuSharp = "1";
      img.removeAttribute("srcset"); img.removeAttribute("sizes");
      img.src = SHARP[key];
    });
  }
  /* בוחר האורגנים הקטן שבתוך הסימולטור: הקופסה הקטנה ביותר שמכילה את שלושת הקישורים — ורק אם אין בה את התיקיות */
  /* (בדף הסימולטור יש יותר מעותק אחד של הבוחר — מסתירים את כולם) */
  function hidePicker(doc) {
    doc.querySelectorAll("a.tyros5").forEach((a) => {
      if (a.closest("[data-yu-sim-hidden]")) return;
      let box = a.parentElement;
      while (box && box !== doc.body && !(box.querySelector("a.genos") && box.querySelector("a.sx9000"))) box = box.parentElement;
      if (!box || box === doc.body || box.querySelector("#yu-catalog-grid")) return;
      box.setAttribute("data-yu-sim-hidden", "");
    });
  }
  function fit(doc) {
    /* עד סוף המסך, או עד סוף נגן הסימולטור אם הוא פתוח מתחתיו */
    const root = doc.querySelector("#yu-simulator-embed-main") || doc.body;
    const player = doc.getElementById("yu-simulator-player");
    const bottom = Math.max(root.getBoundingClientRect().bottom, player && player.offsetParent ? player.getBoundingClientRect().bottom : 0);
    const h = Math.ceil(bottom + frame.contentWindow.scrollY + 8);
    if (h > 120 && Math.abs(h - frame.offsetHeight) > 2) frame.style.height = h + "px";
  }
})();
