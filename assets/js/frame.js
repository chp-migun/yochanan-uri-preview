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
  /* בזמן גלילה מסמנים את הדף (is-scrolling), כדי שאנימציות קישוט קטנות יעצרו לרגע ולא יתחרו בגלילה */
  let idle = 0;
  const root = document.documentElement;
  addEventListener("scroll", () => {
    req(false);
    if (!idle) root.classList.add("is-scrolling");
    clearTimeout(idle); idle = setTimeout(() => { idle = 0; root.classList.remove("is-scrolling"); }, 180);
  }, { passive: true });
  addEventListener("resize", () => req(true));
  window.YU_FRAME = {
    add(job) { jobs.add(job); req(true); return job; },
    remove(job) { jobs.delete(job); },
    wake: () => req(true),
  };
})();
