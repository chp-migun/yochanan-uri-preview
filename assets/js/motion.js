/* תנועה משותפת לכל הדפים:
   1. .reveal — נכנס בשקיפות והזזה כשמגיע למסך (פעם אחת, בלי להאזין לגלילה).
   2. .card — הילה שעוקבת אחרי העכבר ונטייה תלת-ממדית קלה (רק במחשב עם עכבר).
   3. [data-count] — מספר שנספר מאפס כשמגיע למסך.
   הכל עובר דרך YU_FRAME, כך שכל השינויים קורים יחד, פעם אחת בפריים. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* 1. כניסה בגלילה */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in"); io.unobserve(e.target);
    if (e.target.hasAttribute("data-count")) count(e.target);
    e.target.querySelectorAll("[data-count]").forEach(count);
  }), { rootMargin: "0px 0px -8% 0px", threshold: .12 });
  const watch = (root) => root.querySelectorAll(".reveal, [data-count]").forEach((el) => io.observe(el));

  /* 3. ספירה: 1.6 שניות, מאט לקראת הסוף */
  function count(el) {
    if (el.dataset.counted) return; el.dataset.counted = 1;
    const to = +el.dataset.count, dur = still ? 1 : 1600, t0 = performance.now();
    const job = YU_FRAME.add({ live: true, write() {
      const p = Math.min(1, (performance.now() - t0) / dur), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
      el.textContent = v.toLocaleString("he-IL");
      if (p >= 1) YU_FRAME.remove(job);
    } });
  }

  /* 2. הילה ונטייה.
     - נדלקות רק מתזוזה אמיתית של העכבר. כשגוללים, הכרטיסים עוברים מתחת לעכבר שעומד במקום, וזה לא אמור להדליק אותן.
     - ההילה היא עיגול נפרד שזז בהזזה בלבד (בלי לצבוע מחדש), והנטייה נכתבת ישר על הכרטיס.
     - העכבר רק שומר מיקום; הציור עצמו בלולאה האחת, עם התקרבות רכה. */
  let lastScroll = 0;
  addEventListener("scroll", () => { lastScroll = performance.now(); }, { passive: true });
  function hover(card) {
    /* data-still: כרטיס בלי נטייה והילה (ברשימות צפופות, כמו המקצבים: הילה שזזה בתוך כל כרטיס שהעכבר עובר עליו
       מציירת אותו מחדש בכל תזוזה — במחשב איטי זה הכפיל את העבודה). ריחוף קל בעיצוב בלבד במקום. */
    if (card.dataset.still != null) return;
    let tx = .5, ty = .5, x = .5, y = .5, rect = null, on = false, job = null;
    const tilt = +(card.dataset.tilt || 6);
    const glow = document.createElement("span"); glow.className = "card-glow"; glow.setAttribute("aria-hidden", "true");
    card.appendChild(glow);
    const loop = { live: true,
      read() { return card.getBoundingClientRect(); },
      write(r) {
        rect = r;
        x += (tx - x) * .18; y += (ty - y) * .18;
        glow.style.transform = `translate(${(x * r.width).toFixed(1)}px, ${(y * r.height).toFixed(1)}px)`;
        const k = on ? 1 : 0;
        card.style.transform = `perspective(900px) rotateX(${((.5 - y) * tilt * k).toFixed(2)}deg) rotateY(${((x - .5) * tilt * k).toFixed(2)}deg)`;
        if (!on && Math.abs(tx - x) < .003 && Math.abs(ty - y) < .003) { YU_FRAME.remove(job); job = null; card.style.transform = ""; }
      } };
    card.addEventListener("pointermove", (e) => {
      /* תזוזה מלאכותית שהדפדפן שולח אחרי גלילה מגיעה בלי תזוזה אמיתית, או בזמן גלילה */
      if (!on) {
        if ((!e.movementX && !e.movementY) || performance.now() - lastScroll < 150) return;
        rect = card.getBoundingClientRect(); on = true;
        if (!job) { x = (e.clientX - rect.left) / rect.width; y = (e.clientY - rect.top) / rect.height; }
        card.classList.add("is-hot"); if (!job) job = YU_FRAME.add(loop);
      }
      tx = (e.clientX - rect.left) / rect.width; ty = (e.clientY - rect.top) / rect.height;
    });
    card.addEventListener("pointerleave", () => { if (!on) return; on = false; tx = .5; ty = .5; card.classList.remove("is-hot"); if (!job) job = YU_FRAME.add(loop); });
  }

  /* 4. [data-pause] — אזור עם אנימציה מתמשכת (רקע נושם, פס תדרים): נעצר כשהוא לא על המסך */
  const pio = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle("off", !e.isIntersecting)));

  /* 5. אור רך שעוקב אחרי העכבר בכל הדף.
     שכבה אחת שזזה בהזזה בלבד ומתקרבת לעכבר בהשהיה. כשהיא מגיעה — הלולאה נעצרת, ובמנוחה אין שום עבודה.
     ליד כפתור או קישור האור מתחזק (near). כשהעכבר יוצא מהחלון — האור דועך. */
  function light() {
    const el = document.createElement("div"); el.className = "yu-light"; el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
    let tx = 0, ty = 0, x = 0, y = 0, job = null, first = true;
    const loop = { live: true, write() {
      x += (tx - x) * .14; y += (ty - y) * .14;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (Math.abs(tx - x) < .4 && Math.abs(ty - y) < .4) { YU_FRAME.remove(job); job = null; }
    } };
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      if (first) { first = false; x = tx; y = ty; }
      el.classList.add("on");
      if (!job) job = YU_FRAME.add(loop);
    }, { passive: true });
    document.addEventListener("pointerover", (e) => {
      el.classList.toggle("near", !!(e.target.closest && e.target.closest("a, button, .btn, input, textarea, select")));
    }, { passive: true });
    document.addEventListener("mouseout", (e) => { if (!e.relatedTarget) el.classList.remove("on"); });
  }

  /* 6. כפתור מגנטי: כשהעכבר מעליו (או ממש לידו) הכפתור נמשך עד כ-10 פיקסלים לכיוונו, וחוזר ברכות כשהעכבר יוצא.
     נכתב ב-translate ולא ב-transform, כדי לא לדרוס את ההרמה של הריחוף שמוגדרת בעיצוב.
     כמו בכרטיסים: נדלק רק מתזוזה אמיתית של העכבר, לא מגלילה מתחת לעכבר שעומד. */
  const clamp = (v, m) => Math.max(-m, Math.min(m, v));
  function magnet(btn) {
    if (btn.dataset.mag) return; btn.dataset.mag = 1;
    let tx = 0, ty = 0, x = 0, y = 0, cx = 0, cy = 0, on = false, job = null;
    const loop = { live: true, write() {
      x += (tx - x) * .2; y += (ty - y) * .2;
      if (!on && Math.abs(x) < .05 && Math.abs(y) < .05) { btn.style.translate = ""; YU_FRAME.remove(job); job = null; return; }
      btn.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
    } };
    btn.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      if (!on) {
        if ((!e.movementX && !e.movementY) || performance.now() - lastScroll < 150) return;
        const r = btn.getBoundingClientRect();
        cx = r.left + r.width / 2 - x; cy = r.top + r.height / 2 - y; on = true;
        if (!job) job = YU_FRAME.add(loop);
      }
      tx = clamp((e.clientX - cx) * .3, 10); ty = clamp((e.clientY - cy) * .3, 7);
    });
    btn.addEventListener("pointerleave", () => { if (!on) return; on = false; tx = 0; ty = 0; if (!job) job = YU_FRAME.add(loop); });
  }

  let lit = false;
  function init(root = document) {
    watch(root);
    root.querySelectorAll("[data-pause]").forEach((el) => pio.observe(el));
    if (mouse && !still) {
      root.querySelectorAll(".card").forEach(hover);
      root.querySelectorAll(".btn, .rv-btn").forEach(magnet);
      if (!lit) { lit = true; light(); }
    }
  }
  window.YU_MOTION = { init };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init()); else init();
})();
