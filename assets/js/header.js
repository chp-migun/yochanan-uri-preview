/* הסרגל העליון ותפריט הטלפון.
   - בראש הדף הסרגל שקוף; אחרי 40 פיקסלים מקבל רקע (solid).
   - גוללים למטה — מתחבא (away); גוללים למעלה — חוזר. משנים מחלקה רק כשהמצב באמת משתנה.
   - "עוד" נפתח בלחיצה ובריחוף, נסגר ב-Esc ובלחיצה בחוץ.
   - תפריט הטלפון: מסך מלא, Esc סוגר, הפוקוס נשאר בתוכו. */
(() => {
  const root = document.documentElement;
  const bar = document.querySelector(".yu-bar");
  if (!bar) return;

  /* גלילה: נרשם ללולאה האחת */
  let lastY = scrollY, solid = null, away = null, acc = 0;
  YU_FRAME.add({
    read() { return scrollY; },
    write(y) {
      const s = y > 40;
      const d = y - lastY; lastY = y;
      /* צוברים כיוון, כדי שרעד קטן של האצבע לא יקפיץ את הסרגל */
      acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
      let a = away;
      if (y < 120 || root.classList.contains("menu-open")) a = false;
      else if (acc > 24) a = true;
      else if (acc < -16) a = false;
      if (s !== solid) { solid = s; bar.classList.toggle("solid", s); }
      if (a !== away) { away = a; bar.classList.toggle("away", !!a); }
    },
  });
  /* נכנסים עם המקלדת לסרגל — הוא חוזר */
  bar.addEventListener("focusin", () => { away = false; bar.classList.remove("away"); });
  /* קוד אחר יכול להחזיר את הסרגל לרגע (למשל כשמקצב "עף" לעגלה). מאפסים גם את צבירת הכיוון,
     כדי שהגלילה הבאה לא תסתיר אותו מיד */
  window.YU_BAR = { show() { acc = 0; if (away) { away = false; bar.classList.remove("away"); } } };

  /* "עוד" */
  document.querySelectorAll(".yu-more").forEach((m) => {
    const btn = m.querySelector("button");
    const set = (o) => { m.classList.toggle("open", o); btn.setAttribute("aria-expanded", o); };
    btn.addEventListener("click", (e) => { e.stopPropagation(); set(!m.classList.contains("open")); });
    if (matchMedia("(hover: hover)").matches) {
      let t; m.addEventListener("pointerenter", () => { clearTimeout(t); set(true); });
      m.addEventListener("pointerleave", () => { t = setTimeout(() => set(false), 180); });
    }
    document.addEventListener("click", (e) => { if (!m.contains(e.target)) set(false); });
    m.addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
  });

  /* תפריט הטלפון */
  const burger = document.querySelector(".yu-burger"), menu = document.querySelector(".yu-menu");
  if (burger && menu) {
    const open = (o) => {
      root.classList.toggle("menu-open", o);
      burger.setAttribute("aria-expanded", o);
      burger.setAttribute("aria-label", o ? "סגירת התפריט" : "פתיחת התפריט");
      menu.inert = !o;
      if (o) { bar.classList.remove("away"); away = false; setTimeout(() => menu.querySelector("a")?.focus({ preventScroll: true }), 350); }
      else burger.focus({ preventScroll: true });
    };
    menu.inert = true;
    burger.addEventListener("click", () => open(!root.classList.contains("menu-open")));
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) root.classList.remove("menu-open"); });
    document.addEventListener("keydown", (e) => {
      if (!root.classList.contains("menu-open")) return;
      if (e.key === "Escape") open(false);
      /* הפוקוס מסתובב בין הכפתור לתפריט ולא בורח לדף שמאחור */
      if (e.key === "Tab") {
        const f = [burger, ...menu.querySelectorAll("a, button")];
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    /* חזרה למסך רחב — סוגרים */
    matchMedia("(min-width: 1021px)").addEventListener("change", (e) => { if (e.matches && root.classList.contains("menu-open")) open(false); });
  }
})();
