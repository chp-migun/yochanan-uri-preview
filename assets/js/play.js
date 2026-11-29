/* ===== דף הבית מנגן — טעימה מכל סט (תוכנית-דף-הבית-מנגן.md) =====
   חמשת המקצבים מ-#h-play-data (tools/build_home_play.js), אחד מכל סט.
   · כפתור הנגינה בקוביית סט (.wc-play): 15 שניות מההתחלה, ובשנייה האחרונה הצליל דועך ונעצר. לחיצה נוספת עוצרת.
   · בזמן טעימה הקובייה נדלקת, חמישה פסים קופצים לפי עוצמת המוזיקה ופס דק מראה כמה נשאר; השורה עומדת (story.js קורא את .is-tasting).
   · גוללים מהשורה בזמן טעימה — נגן קטן בפינה (.h-mini): עצירה, או חזרה לסטים.
   (29/11: כפתור "שמע מקצב" שהיה בפתיח הוסר — חיים לא אהב השמעה כבר בהתחלה.)
   שום צליל לא מתחיל לבד — הדפדפן ממילא לא מרשה לפני לחיצה. */
(() => {
  const data = document.getElementById("h-play-data");
  if (!data) return;
  const list = JSON.parse(data.textContent);
  const mini = document.querySelector(".h-mini"), miniN = mini && mini.querySelector(".h-mini-n");
  const miniBtn = mini && mini.querySelector(".h-mini-btn"), miniTop = mini && mini.querySelector(".h-mini-top");
  const who = document.querySelector(".who");

  const audio = new Audio(); audio.preload = "none";
  const TASTE = 15;
  let cur = -1;

  /* העוצמה של המקצב ברגע הזה (0..1): 120 ערכי צורת הגל, עם מעבר רך, ועליהם פעימה קטנה בקצב המקצב */
  const energyAt = (w, t, d, bpm) => {
    if (!w || !d) return 0;
    const pos = Math.min(w.length - 1.001, (t / d) * w.length), i = Math.floor(pos), f = pos - i;
    const level = ((w[i] || 0) * (1 - f) + (w[i + 1] || 0) * f) / 99;
    const pulse = bpm ? Math.pow(1 - ((t * bpm / 60) % 1), 3) : .5;
    return level * (.55 + .45 * pulse);
  };

  /* Y מסתובב בכפתור מהלחיצה ועד שהשמע באמת מתחיל (.yu-loading ב-base.css) */
  const busy = (btns) => {
    const evs = ["playing", "pause", "error", "emptied"];
    const done = () => { btns.forEach((b) => b.classList.remove("yu-loading")); evs.forEach((ev) => audio.removeEventListener(ev, done)); clearTimeout(tm); };
    btns.forEach((b) => b.classList.add("yu-loading"));
    evs.forEach((ev) => audio.addEventListener(ev, done));
    const tm = setTimeout(done, 15000);
  };

  /* הקוביות של הסט שמתנגן עכשיו (כולל העותקים שבשורה הזזה — story.js משכפל אותן, ולפעמים מחדש) */
  const cards = () => (cur < 0 ? [] : [...document.querySelectorAll(`.wc-set[data-k="${list[cur].k}"]`)]);
  let lit = [], litParts = [];

  const taste = (i) => {
    cur = i;
    const x = list[cur];
    audio.src = x.a; audio.currentTime = 0; audio.volume = 1;
    if (miniN) miniN.textContent = x.n;
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: x.n, artist: "יוחנן אורי", album: "סט " + x.s });
    }
    busy([...cards().map((c) => c.querySelector(".wc-play")), miniBtn].filter(Boolean));
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  };
  const pause = () => audio.pause();

  /* בכל פריים בזמן טעימה: הפסים, פס ההתקדמות, והדעיכה בשנייה האחרונה.
     כותבים רק על הפסים ועל הפס — לא על הקובייה כולה, כדי שהדפדפן לא יחשב מחדש את כל מה שבתוכה */
  let job = null;
  const prog = { live: true, write() {
    const x = list[cur], d = audio.duration || (x && x.d) || 0, c = audio.currentTime || 0;
    if (!audio.paused && x) {
      const tv = Math.min(1, c / TASTE).toFixed(4), ev = energyAt(x.w, c, d, x.b).toFixed(3);
      litParts.forEach(([eq, br]) => { eq.style.setProperty("--e", ev); br.style.setProperty("--t", tv); });
      if (c > TASTE - 1) audio.volume = Math.max(0, Math.min(1, TASTE - c));
      if (c >= TASTE) { pause(); audio.volume = 1; }
    }
    if (audio.paused) { YU_FRAME.remove(job); job = null; }
  } };

  /* הנגן הקטן בפינה: רק בזמן טעימה, ורק כששורת הסטים לא על המסך */
  let whoSeen = true;
  const syncMini = () => { if (mini) mini.classList.toggle("on", !audio.paused && !whoSeen); };
  if (who) new IntersectionObserver(([e]) => { whoSeen = e.isIntersecting; syncMini(); }).observe(who);

  const sync = () => {
    const on = !audio.paused;
    if (mini) { mini.classList.toggle("playing", on); miniBtn.setAttribute("aria-label", on ? "עצירה" : "נגינה"); }
    syncMini();
    lit.forEach((el) => el.classList.remove("tasting"));
    document.querySelectorAll(".who-row.is-tasting").forEach((r) => r.classList.remove("is-tasting"));
    lit = on ? cards() : [];
    litParts = lit.map((el) => [el.querySelector(".wc-eq"), el.querySelector(".wc-bar")]);
    lit.forEach((el) => { el.classList.add("tasting"); const r = el.closest(".who-row"); if (r) r.classList.add("is-tasting"); });
    document.querySelectorAll(".wc-play").forEach((b) => {
      const mine = on && b.parentNode.dataset.k === list[cur].k;
      b.setAttribute("aria-label", (mine ? "עצירת הטעימה מסט " : "טעימה מסט ") + b.parentNode.querySelector("b").textContent);
    });
    if (on && !job) job = YU_FRAME.add(prog);
  };
  ["play", "pause", "ended", "error"].forEach((ev) => audio.addEventListener(ev, sync));

  /* לחיצה על כפתור הטעימה (גם בעותקים שבשורה): מנגנת, או עוצרת אם זה הסט שמתנגן */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".wc-play");
    if (!b) return;
    e.preventDefault();
    const i = list.findIndex((x) => x.k === b.parentNode.dataset.k);
    if (i < 0) return;
    if (i === cur && !audio.paused) pause(); else taste(i);
  });
  if (miniBtn) miniBtn.addEventListener("click", pause);
  if (miniTop) miniTop.addEventListener("click", () => {
    const h = document.querySelector(".who-sub-head") || who;
    if (h) h.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  if ("mediaSession" in navigator) {
    try { navigator.mediaSession.setActionHandler("pause", pause); } catch (e) {}
  }

  /* לבדיקות */
  window.YU_PLAY = { list, audio, taste, pause, get now() { return cur; } };
})();
