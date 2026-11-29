/* מסך ההמתנה עם הלוגו של יוחנן, לכל הדפים.
   נבנה מהתבנית tools/loader.template.js על ידי tools/build_loader.js (צורת הלוגו נלקחת מ-logo.svg). לא לערוך את loader.js ישירות.
   נטען בראש הדף (async), כדי שיהיה מוכן מוקדם.
   מתי הוא מופיע:
   1. בלחיצה על קישור לדף אחר באתר — רק אם הדף החדש לא הופיע אחרי 350 אלפיות. מעבר מהיר = כלום לא מהבהב.
   2. אין אינטרנט בזמן הלחיצה — הלוגו עם "אין חיבור כרגע", והמעבר ממשיך לבד כשהחיבור חוזר.
   האנימציה: ה-Y מסתובב כמו מטבע, קווי גל זורמים בתוכו, ומסביב טבעת פסים שקופצים כמו מד עוצמה במיקסר. */
(() => {
  if (window.YU_WAIT) return;
  const D = document, H = D.documentElement;
  const LOGO = "M999.5 3.8L968.8 15.5L966.5 16.1L958.9 19.4L956.6 19.9L952.8 21.7L946.6 23.6L942.9 25.5L936.7 27.4L933.0 29.3L926.8 31.1L923.0 33.0L913.1 36.3L909.3 38.2L903.2 40.1L899.4 42.0L893.3 43.9L889.5 45.7L883.4 47.7L879.6 49.6L873.5 51.5L869.7 53.4L863.6 55.2L833.8 67.0L827.7 68.9L823.9 70.8L817.8 72.6L797.9 80.7L791.8 82.6L749.8 99.1L743.6 101.0L727.6 107.6L709.2 114.2L699.7 118.5L691.2 125.5L572.7 251.1L556.7 267.1L547.2 275.6L402.7 123.2L396.1 118.5L386.7 113.8L382.0 112.4L362.6 104.3L360.2 103.8L338.1 94.9L335.7 94.4L306.9 83.1L275.7 71.7L272.0 69.8L265.8 67.9L262.0 66.1L255.9 64.2L252.1 62.3L232.3 55.2L228.5 53.4L222.4 51.5L218.6 49.6L212.5 47.7L208.7 45.7L202.5 43.9L198.8 42.0L192.6 40.1L188.9 38.2L182.7 36.3L178.9 34.4L172.8 32.6L169.0 30.7L162.9 28.8L159.1 26.9L153.0 25.0L149.2 23.1L143.1 21.3L139.3 19.4L133.1 17.5L129.4 15.5L119.5 12.2L96.8 3.3L394.7 293.5L414.1 312.9L419.7 320.4L422.6 326.1L424.5 331.8L425.9 339.3L462.2 484.1L462.2 486.0L470.3 516.7L470.3 518.7L478.3 549.4L478.3 551.2L485.8 579.9L485.8 581.9L492.4 606.9L492.4 608.7L526.4 745.2L526.4 747.1L531.6 767.3L534.5 782.0L535.9 786.2L535.9 788.1L536.8 790.4L536.8 792.3L537.8 794.7L537.8 796.6L538.7 798.9L538.7 800.9L539.7 803.2L539.7 805.1L540.6 807.5L540.6 809.4L542.0 813.6L542.0 815.5L543.4 819.7L543.4 821.6L547.2 837.2L550.5 826.3L553.8 813.1L553.8 811.2L560.0 788.1L560.0 786.2L566.6 761.2L566.6 759.3L573.2 734.3L573.2 732.4L579.3 709.3L579.3 707.4L585.5 684.3L585.5 682.4L591.6 659.3L591.6 657.4L620.9 539.9L620.9 538.0L626.1 518.7L626.1 516.7L631.3 497.4L631.3 495.5L636.4 476.1L636.4 474.3L641.6 455.0L641.6 453.0L646.4 435.6L646.4 433.7L651.1 416.2L651.1 414.3L655.8 396.9L655.8 395.0L660.5 377.5L660.5 375.6L664.8 360.0L664.8 358.1L669.0 341.2L672.3 331.8L676.1 323.7L681.8 314.8L691.2 303.5L740.8 253.9ZM0.0 0.0L365.0 360.0L369.7 366.2L372.0 371.4L378.7 397.9L378.7 399.7L412.2 533.3L412.2 535.1L428.2 598.4L428.2 600.3L435.3 627.2L435.3 629.1L442.4 656.0L442.4 657.9L449.0 682.9L449.0 684.8L456.1 711.7L456.1 713.6L462.7 738.6L462.7 740.5L469.3 765.4L469.3 767.3L476.4 794.2L476.4 796.1L481.1 815.0L482.1 816.9L483.9 825.8L484.9 827.7L486.3 834.9L487.3 836.7L488.7 843.8L489.6 845.7L491.0 852.7L492.0 854.6L493.4 861.7L494.3 863.6L495.8 870.7L496.7 872.6L498.1 879.6L499.1 881.5L500.5 888.6L501.4 890.5L503.3 899.5L504.2 901.4L514.2 940.5L514.2 938.6L517.0 931.6L523.6 905.1L523.6 903.3L530.2 878.2L530.2 875.9L498.1 747.1L498.1 745.2L491.0 718.3L491.0 716.4L484.4 691.4L484.4 689.5L477.8 664.4L477.8 662.6L470.7 635.6L470.7 633.8L463.6 606.9L463.6 605.0L456.6 578.1L456.6 576.2L449.0 547.4L449.0 545.5L441.0 514.8L441.0 512.9L432.0 478.5L432.0 476.6L399.9 348.7L397.5 345.4L70.8 26.9Z";
  let el = null, msg = null, sub = null, x = null;
  let showT = 0, slowT = 0, xT = 0, hideT = 0, pend = "", mode = "";

  /* צבע לפס בטבעת: טורקיז למעלה, סגול בצדדים, ורוד למטה — כמו הגלים באתר */
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const CY = [86, 250, 255], VI = [122, 92, 255], RO = [255, 77, 141];
  const ringColor = (k) => { const t = (1 - Math.cos(k * Math.PI * 2)) / 2; return "rgb(" + (t < .6 ? mix(CY, VI, t / .6) : mix(VI, RO, (t - .6) / .4)).join(",") + ")"; };

  function build() {
    el = D.createElement("div");
    el.className = "yu-wait";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    const N = 30;
    let ring = "";
    for (let i = 0; i < N; i++) {
      /* כל פס קופץ בקצב משלו, כמו ערוצים שונים במד עוצמה */
      const dur = (.42 + ((i * 37) % 11) / 16).toFixed(2), del = (-((i * 53) % 17) / 13).toFixed(2);
      ring += `<b style="--a:${(i * 360 / N).toFixed(1)}deg"><i style="color:${ringColor(i / N)};animation-duration:${dur}s;animation-delay:${del}s"></i></b>`;
    }
    /* ה-Y הוא "חלון" קבוע (מסכה בצורת הלוגו), ומאחוריו מחליקות שכבות של קווי גל והבזק אור.
       כך המחשב רק מזיז שכבות מוכנות ולא מצייר את הלוגו מחדש בכל פריים.
       כל קו הוא גל שחוזר כל 250 יחידות (רבע מרוחב הלוגו), והשכבה זזה בדיוק מחזור אחד — לולאה בלי קפיצה. */
    const cols = ["#56faff", "#b5fcfe", "#7a5cff", "#56faff", "#ff4d8d", "#b5fcfe", "#7a5cff"];
    const layer = (ks) => {
      let p = "";
      ks.forEach((k) => { const y = 110 + k * 120, a = 30 + (k % 3) * 14; p += `<path d="M0 ${y}q62.5 ${-a} 125 0t125 0" stroke="${cols[k]}"/>`; });
      return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 941" preserveAspectRatio="none"><g fill="none" stroke-width="26">${p}</g></svg>`)}")`;
    };
    const mask = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 941"><path d="${LOGO}"/></svg>`)}")`;
    el.innerHTML =
      `<div class="yw-stage"><div class="yw-ring">${ring}</div><div class="yw-halo"></div>` +
      `<div class="yw-coin"><div class="yw-y" style="-webkit-mask-image:${mask.replace(/"/g, "'")};mask-image:${mask.replace(/"/g, "'")}">` +
      `<div class="yw-wv" style="background-image:${layer([0, 2, 4, 6]).replace(/"/g, "'")}"></div>` +
      `<div class="yw-wv yw-wv2" style="background-image:${layer([1, 3, 5]).replace(/"/g, "'")}"></div><div class="yw-gl"></div></div>` +
      `<svg viewBox="0 0 1000 941" aria-hidden="true"><path class="yw-edge" pathLength="1" d="${LOGO}"/></svg></div></div>` +
      `<p class="yw-msg">רגע, טוען…</p><p class="yw-sub"></p><button type="button" class="yw-x" hidden>ביטול</button>`;
    msg = el.querySelector(".yw-msg");
    sub = el.querySelector(".yw-sub");
    x = el.querySelector(".yw-x");
    x.addEventListener("click", hide);
    (D.body || H).appendChild(el);
  }

  function text(m, s) { msg.textContent = m; sub.textContent = s || ""; }

  function show(m) {
    clearTimeout(showT);
    if (!el) build();
    else if (!el.isConnected) (D.body || H).appendChild(el);
    mode = m;
    el.classList.toggle("off", m === "off");
    if (m === "off") {
      text("אין חיבור כרגע", pend ? "נמשיך לבד ברגע שהחיבור יחזור" : "בדקו את החיבור לאינטרנט");
      x.hidden = false;
      clearTimeout(slowT); clearTimeout(xT);
    } else {
      text("רגע, טוען…");
      x.hidden = true;
      clearTimeout(slowT); clearTimeout(xT);
      /* אם זה נמשך — אומרים את זה, ונותנים דרך לצאת */
      slowT = setTimeout(() => text("החיבור איטי, עוד רגע…"), 4500);
      xT = setTimeout(() => { x.hidden = false; }, 8000);
    }
    /* פריים אחד בלי המחלקה, כדי שההופעה תהיה בהתמזגות.
       אחרי שהמסך כיסה הכל — מסתירים את הדף שמתחת, כדי שלא יצויר בכל פריים (בדף "ביטים" זה חוסך חצי מהעבודה) */
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
    clearTimeout(hideT);
    hideT = setTimeout(() => { if (mode) H.classList.add("yw-hide"); }, 380);
    if (m === "off") setTimeout(() => x.focus({ preventScroll: true }), 60);
  }

  function hide() {
    clearTimeout(showT); clearTimeout(slowT); clearTimeout(xT); clearTimeout(hideT);
    pend = ""; mode = "";
    H.classList.remove("yw-hide");          /* הדף חוזר מתחת, ורק אז המסך דוהה */
    if (el) el.classList.remove("on");
  }

  /* כניסה ראשונה לאתר: אין מסך. הדפדפן לא מצייר כלום עד שקובצי העיצוב מגיעים, כך שהמסך היה מופיע
     רק אחרי שהדף כבר נראה — ומסתיר אותו. נבדק בחיבור איטי מדומה ב-29/11. */

  /* ===== 1. מעבר לדף אחר באתר ===== */
  addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    let u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return;
    if (u.pathname === location.pathname && u.search === location.search) return;   /* קפיצה בתוך אותו דף */
    if (/\.(pdf|zip|mp3|wav|mp4|jpe?g|png|webp|svg)$/i.test(u.pathname)) return;     /* קובץ, לא דף */
    if (navigator.onLine === false) {
      e.preventDefault();
      pend = u.href;
      show("off");
      return;
    }
    pend = u.href;
    clearTimeout(showT);
    /* בודקים רק אחרי 350 אלפיות: אם קוד אחר בדף עצר את הקישור (למשל חלונית מוצר) — לא מראים כלום */
    showT = setTimeout(() => { if (!e.defaultPrevented) show("go"); }, 350);
  });

  /* חזרה אחורה (הדף נשלף מהזיכרון של הדפדפן) — המסך לא נשאר תקוע */
  addEventListener("pageshow", (e) => { if (e.persisted) { if (el) el.classList.add("now"); hide(); requestAnimationFrame(() => el && el.classList.remove("now")); } });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && mode) hide(); });

  /* ===== 2. החיבור נפל / חזר ===== */
  addEventListener("offline", () => { if (mode === "go") show("off"); });
  addEventListener("online", () => {
    if (mode !== "off") return;
    if (pend) { const to = pend; show("go"); location.href = to; }
    else hide();
  });

  window.YU_WAIT = { show, hide, get mode() { return mode; } };
})();
