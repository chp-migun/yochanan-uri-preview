/* "הקש את הקצב" — דף "ביטים" (תוכנית-מחוץ-לקופסה.md, אבן 1).
   מקישים על העיגול (או במקש רווח כשהלוח פתוח) בקצב של שיר שיש בראש:
   - הקצב מחושב מהמרווחים בין ההקשות (החציון של 8 האחרונים — הקשה אחת עקומה לא מקלקלת).
   - אחרי 4 הקשות הרשימה מסוננת וממוינת לפי הקרבה לקצב (beats.js — YU_BEATS.setTempo), גם בחצי קצב או בכפול.
   - הפסקה של יותר משתי שניות — מתחילים מחדש.
   - אחרי שנמצא קצב, הטבעת פועמת בקצב הזה, כדי לראות שזה הקצב שהתכוונתם אליו.
   ההקשה נקלטת בלחיצה עצמה (pointerdown / keydown), לא בשחרור — אחרת הקצב יוצא מאוחר ולא מדויק. */
(() => {
  const open = document.querySelector(".b-tap-open"), panel = document.getElementById("b-tap");
  if (!open || !panel || !window.YU_BEATS || !YU_BEATS.setTempo) return;
  const pad = panel.querySelector(".b-tap-pad"), ring = panel.querySelector(".b-tap-ring");
  const num = panel.querySelector(".b-tap-bpm"), res = panel.querySelector(".b-tap-result");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RESET_MS = 2000, MIN = 4;
  let taps = [], applied = 0, applyT = 0;

  const bpmNow = () => {
    const iv = [];
    for (let i = 1; i < taps.length; i++) iv.push(taps[i] - taps[i - 1]);
    const last = iv.slice(-8).sort((a, b) => a - b);
    return 60000 / last[last.length >> 1];
  };
  /* הבזק קטן בכל הקשה: הטבעת מתרחבת ונעלמת (הזזה ושקיפות בלבד) */
  const flash = () => {
    if (still) return;
    ring.animate([{ transform: "scale(1)", opacity: .95 }, { transform: "scale(1.4)", opacity: 0 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" });
    pad.animate([{ transform: "scale(.94)" }, { transform: "scale(1)" }], { duration: 220, easing: "ease-out" });
  };
  const apply = (b) => {
    if (b === applied) return;
    applied = b;
    const n = YU_BEATS.setTempo(b);
    /* "130 BPM" בתוך bdi משמאל לימין — אחרת בתוך משפט עברי זה מוצג "BPM 130" */
    const t = `<bdi dir="ltr" class="num">${b} BPM</bdi>`;
    res.innerHTML = n ? `${n} מקצבים קרובים לקצב ${t}` : `לא נמצא מקצב קרוב לקצב ${t}. אפשר להקיש שוב.`;
    panel.style.setProperty("--t", b);
    /* מתחילים את שמונה הפעימות מחדש גם כשהקצב השתנה */
    panel.classList.remove("found"); void panel.offsetWidth; panel.classList.add("found");
  };
  const tap = () => {
    const t = performance.now();
    if (taps.length && t - taps[taps.length - 1] > RESET_MS) { taps = []; panel.classList.remove("found"); }
    taps.push(t); if (taps.length > 12) taps.shift();
    flash();
    if (taps.length < 2) { num.textContent = "…"; res.textContent = "ממשיכים להקיש…"; return; }
    const bpm = bpmNow();
    if (bpm < 40 || bpm > 260) { num.textContent = "—"; res.textContent = "הקצב לא ברור. נסו להקיש שוב, באחידות."; return; }
    num.textContent = Math.round(bpm);
    if (taps.length < MIN) { res.textContent = `עוד ${MIN - taps.length === 1 ? "הקשה אחת" : MIN - taps.length + " הקשות"}`; return; }
    /* מחכים רגע אחרי ההקשה האחרונה לפני שבונים מחדש את הרשימה, כדי לא להפריע לקצב */
    clearTimeout(applyT); applyT = setTimeout(() => apply(Math.round(bpm)), 220);
  };
  const resetUi = () => { taps = []; applied = 0; clearTimeout(applyT); num.textContent = "—"; res.textContent = ""; panel.classList.remove("found"); };
  const reset = () => { resetUi(); YU_BEATS.setTempo(0); };
  const show = (on) => {
    panel.hidden = !on; open.setAttribute("aria-expanded", String(on));
    if (on) { panel.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); pad.focus({ preventScroll: true }); }
  };

  open.addEventListener("click", () => { const on = panel.hidden; show(on); if (!on) reset(); });
  pad.addEventListener("pointerdown", (e) => { if (e.button === 0) tap(); });
  pad.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); tap(); } });
  /* מקש רווח בכל הדף כשהלוח פתוח — חוץ מכשכותבים בשדה */
  document.addEventListener("keydown", (e) => {
    if (panel.hidden || e.key !== " " || e.repeat || e.target === pad) return;
    if (e.target.closest && e.target.closest("input, textarea, select, button, a, [contenteditable]")) return;
    e.preventDefault(); tap();
  });
  panel.querySelector(".b-tap-reset").addEventListener("click", () => { reset(); pad.focus(); });
  panel.querySelector(".b-tap-close").addEventListener("click", () => { reset(); show(false); open.focus(); });
  /* "ניקוי הסינון" ברשימה ביטל גם את הקצב */
  document.addEventListener("yu:tempo-cleared", resetUi);

  window.YU_TAP = { tap, reset, show, get bpm() { return applied; } };
})();
