/* פס ההמלצות: גרירה (עכבר ואצבע) עם תנופה, גלגלת אופקית, חיצים ומקשי מקלדת.
   התנועה היא הזזה אחת של .rv-track בתוך הלולאה האחת (YU_FRAME), והלולאה רצה רק בזמן שהפס זז.
   באתר מימין לשמאל הכרטיסים הבאים נמצאים משמאל, ולכן כדי לראות אותם מזיזים את הפס ימינה (מיקום חיובי).
   גלילה אנכית של הדף באצבע נשארת של הדפדפן (touch-action: pan-y). */
(() => {
  const stage = document.querySelector(".rv-stage");
  if (!stage) return;
  const track = stage.querySelector(".rv-track"), bar = document.querySelector(".rv-bar i");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let pos = 0, max = 0, vel = 0, target = null, drag = null, step = 360, dirty = true;
  const clampSoft = (p) => p < 0 ? p * .35 : p > max ? max + (p - max) * .35 : p;   /* התנגדות רכה מעבר לקצה */

  const job = YU_FRAME.add({
    live: false,
    read() {
      if (!dirty) return null;
      dirty = false;
      const card = track.firstElementChild;
      return { max: Math.max(0, track.scrollWidth - stage.clientWidth), step: card ? card.offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0) : 360 };
    },
    write(m) {
      if (m) { max = m.max; step = m.step; if (pos > max) pos = max; }
      if (drag) { /* בזמן גרירה המיקום נקבע ישירות מהיד */ }
      else if (target !== null) {
        const d = target - pos; pos += d * (still ? 1 : .14);
        if (Math.abs(d) < .5) { pos = target; target = null; }
      } else if (Math.abs(vel) > .05 || pos < 0 || pos > max) {
        pos += vel; vel *= .94;
        /* חזרה רכה לגבול אם יצאנו ממנו */
        if (pos < 0) { pos += (0 - pos) * .2; vel *= .6; if (pos > -.5) { pos = 0; vel = 0; } }
        if (pos > max) { pos += (max - pos) * .2; vel *= .6; if (pos < max + .5) { pos = max; vel = 0; } }
      } else { vel = 0; job.live = false; }
      track.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;
      if (bar) bar.style.transform = `scaleX(${max ? Math.min(1, Math.max(.06, pos / max)).toFixed(4) : 1})`;
    },
  });
  const wake = () => { if (!job.live) { job.live = true; YU_FRAME.wake(); } };
  addEventListener("resize", () => { dirty = true; wake(); });
  document.fonts && document.fonts.ready.then(() => { dirty = true; wake(); });

  /* גרירה */
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: pos, lastX: e.clientX, lastT: performance.now(), moved: false };
    target = null; vel = 0;
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true; stage.setPointerCapture(e.pointerId); stage.classList.add("dragging");
    }
    const now = performance.now(), dt = Math.max(1, now - drag.lastT);
    /* מהירות לפריים (16 אלפיות), מוחלקת */
    vel = vel * .6 + ((e.clientX - drag.lastX) / dt * 16) * .4;
    drag.lastX = e.clientX; drag.lastT = now;
    pos = clampSoft(drag.start + dx);
    wake();
  });
  const end = (e) => {
    if (!drag || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    /* אם האצבע עצרה לפני השחרור — בלי תנופה */
    if (performance.now() - drag.lastT > 80) vel = 0;
    drag = null; stage.classList.remove("dragging"); wake();
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);
  /* בטלפון הדפדפן לפעמים "לוקח" את האצבע מאלמנט פנימי: מסננים רק לפי הבמה עצמה */
  stage.addEventListener("lostpointercapture", (e) => { if (e.target === stage) end(e); });
  stage.addEventListener("dragstart", (e) => e.preventDefault());

  /* גלגלת: רק תנועה אופקית (משטח מגע או Shift+גלגלת); גלילה אנכית ממשיכה לגלול את הדף */
  stage.addEventListener("wheel", (e) => {
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) <= Math.abs(e.deltaY) && !e.shiftKey) return;
    e.preventDefault();
    target = null; pos = clampSoft(pos - dx); vel = -dx * .3; wake();
  }, { passive: false });

  /* חיצים וכפתורים: קפיצה של כרטיס אחד */
  const go = (dir) => { const from = target ?? pos; target = Math.min(max, Math.max(0, Math.round((from + dir * step) / step) * step)); vel = 0; wake(); };
  document.querySelectorAll(".rv-btn").forEach((b) => b.addEventListener("click", () => go(+b.dataset.dir)));
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(-1); }
    if (e.key === "Home") { e.preventDefault(); target = 0; wake(); }
    if (e.key === "End") { e.preventDefault(); target = max; wake(); }
  });
  window.YU_REVIEWS = { get pos() { return pos; }, get max() { return max; }, go };
})();
