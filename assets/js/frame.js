/* לולאת ציור אחת לכל הדף (אותה שיטה כמו באתר של דודי קאליש).
   כל אנימציה נרשמת כאן במקום להאזין לגלילה בעצמה: קודם כל המדידות של כולן, אחר כך כל השינויים,
   כך שהדפדפן מחשב את פריסת הדף פעם אחת בכל פריים, וכולן זזות יחד.
   job = { read(): מחזיר מדידות, write(m): משנה את הדף לפי המדידות, live: true אם צריך לרוץ בכל פריים } */
(() => {
  const jobs = new Set();
  let raf = 0, forced = true, lastY = -1;
  function flush() {
    raf = 0;
    const y = window.scrollY, moved = forced || y !== lastY;
    lastY = y; forced = false;
    const list = [...jobs].filter((j) => moved || j.live);
    const st = list.map((j) => { try { return j.read ? j.read() : undefined; } catch (e) { console.error(e); } });
    list.forEach((j, i) => { try { if (j.write) j.write(st[i]); } catch (e) { console.error(e); } });
    /* ממשיכים לצייר רק כל עוד יש משהו חי (למשל הילה שעוד מתקרבת לעכבר) */
    if ([...jobs].some((j) => j.live)) raf = requestAnimationFrame(flush);
  }
  const req = (force) => { if (force) forced = true; if (!raf) raf = requestAnimationFrame(flush); };
  /* בזמן גלילה (ועד 180 אלפיות אחריה):
     1. קישוטים שפועמים כל הזמן ([data-deco]) נעצרים, כדי לא להתחרות בגלילה — מסמנים רק אותם (מחלקה hush).
     2. במחשב עם עכבר: שכבה שקופה אחת (yu-shield) עולה מעל התוכן וחוסמת את העכבר, כדי שכרטיסים שעוברים מתחת
        לעכבר שעומד במקום לא ידליקו אפקטי ריחוף.
     פעם סימנו את כל הדף (מחלקה על html) — וזה הכריח את הדפדפן לחשב מחדש את העיצוב של כל רכיב בכל גלילה:
     בדף עם מאות כרטיסים (ביטים) זה עלה שניות במחשב איטי. עכשיו משתנים רק הרכיבים האלה עצמם. */
  let idle = 0, decos = null, shield = null;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hush = (on) => {
    if (!decos) decos = document.querySelectorAll("[data-deco]");
    decos.forEach((el) => el.classList.toggle("hush", on));
    if (fine) {
      if (!shield && on) { shield = document.createElement("div"); shield.className = "yu-shield"; shield.setAttribute("aria-hidden", "true"); document.body.appendChild(shield); }
      if (shield) shield.hidden = !on;
    }
  };
  addEventListener("scroll", () => {
    req(false);
    if (!idle) hush(true);
    clearTimeout(idle); idle = setTimeout(() => { idle = 0; hush(false); }, 180);
  }, { passive: true });
  addEventListener("resize", () => req(true));
  window.YU_FRAME = {
    add(job) { jobs.add(job); req(true); return job; },
    remove(job) { jobs.delete(job); },
    wake: () => req(true),
  };
})();
