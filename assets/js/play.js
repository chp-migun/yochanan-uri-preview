/* ===== דף הבית מנגן (תוכנית-דף-הבית-מנגן.md) =====
   נגן אחד לכל דף הבית: חמשת המקצבים מ-#h-play-data (tools/build_home_play.js), אחד מכל סט.
   אבן 1 — "שמע מקצב" בפתיח:
     · לחיצה מנגנת; "הבא" עובר לסט הבא; בסוף מקצב עוברים לבא אחריו.
     · קווי הגל ברקע (waves.js) זזים ומאירים לפי עוצמת המוזיקה — אותו חישוב כמו בדף המקצב (energyAt).
     · כשגוללים מהפתיח והמוזיקה ממשיכה — נגן קטן בפינה (.h-mini): עצירה, או חזרה לפתיח.
   שום צליל לא מתחיל לבד — הדפדפן ממילא לא מרשה לפני לחיצה. */
(() => {
  const data = document.getElementById("h-play-data"), box = document.querySelector(".h-play");
  if (!data || !box) return;
  const list = JSON.parse(data.textContent);
  const btn = box.querySelector(".h-play-btn"), next = box.querySelector(".h-play-next");
  const k = box.querySelector(".h-play-k"), m = box.querySelector(".h-play-m"), bar = box.querySelector(".h-play-bar b");
  const mini = document.querySelector(".h-mini"), miniN = mini && mini.querySelector(".h-mini-n");
  const miniBtn = mini && mini.querySelector(".h-mini-btn"), miniTop = mini && mini.querySelector(".h-mini-top");

  const HOME = (document.querySelector(".yu-logo") || {}).href || location.origin + "/";
  const audio = new Audio(); audio.preload = "none";
  let cur = -1;

  /* העוצמה של המקצב ברגע הזה (0..1): 120 ערכי צורת הגל, עם מעבר רך, ועליהם פעימה קטנה בקצב המקצב */
  const energyAt = (w, t, d, bpm) => {
    if (!w || !d) return 0;
    const pos = Math.min(w.length - 1.001, (t / d) * w.length), i = Math.floor(pos), f = pos - i;
    const level = ((w[i] || 0) * (1 - f) + (w[i + 1] || 0) * f) / 99;
    const pulse = bpm ? Math.pow(1 - ((t * bpm / 60) % 1), 3) : .5;
    return level * (.55 + .45 * pulse);
  };
  const dance = (v) => { if (window.YU_WAVES) YU_WAVES.state.enT = v; };

  /* Y מסתובב בכפתור מהלחיצה ועד שהשמע באמת מתחיל (.yu-loading ב-base.css) */
  const busy = (btns) => {
    const evs = ["playing", "pause", "error", "emptied"];
    const done = () => { btns.forEach((b) => b && b.classList.remove("yu-loading")); evs.forEach((ev) => audio.removeEventListener(ev, done)); clearTimeout(tm); };
    btns.forEach((b) => b && b.classList.add("yu-loading"));
    evs.forEach((ev) => audio.addEventListener(ev, done));
    const tm = setTimeout(done, 15000);
  };

  /* הטקסט שליד הכפתור: שם המקצב (קישור לדף שלו), הסט והקצב */
  const label = (x) => {
    k.textContent = "";
    const a = document.createElement("a");
    /* הכתובת יחסית ללוגו שבסרגל — כך היא נכונה גם בקישור הבדיקה, שיושב בתת-תיקייה */
    a.className = "h-play-n"; a.href = new URL(x.u.replace(/^\//, ""), HOME).href; a.textContent = x.n; a.dir = "ltr";
    k.append(a);
    m.textContent = `סט ${x.s} · ${x.b} פעימות לדקה`;
    if (miniN) miniN.textContent = x.n;
  };

  const load = (i) => {
    cur = (i + list.length) % list.length;
    const x = list[cur];
    audio.src = x.a; audio.currentTime = 0;
    label(x);
    box.classList.add("ready");
    if ("mediaSession" in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: x.n, artist: "יוחנן אורי", album: "סט " + x.s });
    }
  };
  /* tasting — האם הנגינה הנוכחית היא טעימה מקוביית סט (אבן 2): 15 שניות מההתחלה, ואז דעיכה ועצירה */
  const TASTE = 15;
  let tasting = false;
  const play = (i, opt) => {
    const taste = !!(opt && opt.taste);
    if (taste) load(i);                                   /* טעימה תמיד מההתחלה */
    else if (i !== undefined && i !== cur) load(i);
    else if (cur < 0) load(0);
    tasting = taste; audio.volume = 1;
    busy([btn, miniBtn, ...(taste ? cards() : [])].map((c) => (c && c.classList.contains("wc-set") ? c.querySelector(".wc-play") : c)));
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  };
  const pause = () => audio.pause();
  const toggle = () => (audio.paused ? play() : pause());

  /* הקוביות של הסט שמתנגן עכשיו (כולל העותקים שבשורה הזזה — story.js משכפל אותן, ולפעמים מחדש) */
  const cards = () => (cur < 0 ? [] : [...document.querySelectorAll(`.wc-set[data-k="${list[cur].k}"]`)]);
  let lit = [], litParts = [];

  /* פס ההתקדמות והריקוד של הגלים — רק בזמן נגינה. בטעימה: גם הפסים בקובייה, והדעיכה בשנייה האחרונה */
  let job = null;
  const prog = { live: true, write() {
    const x = list[cur], d = audio.duration || (x && x.d) || 0, c = audio.currentTime || 0;
    bar.style.transform = `scaleX(${d ? Math.min(1, c / d).toFixed(4) : 0})`;
    const e = audio.paused || !x ? 0 : energyAt(x.w, c, d, x.b);
    dance(e);
    if (tasting && !audio.paused) {
      /* כותבים רק על הפסים ועל פס ההתקדמות — לא על הקובייה כולה, כדי שהדפדפן לא יחשב מחדש את כל מה שבתוכה */
      const tv = Math.min(1, c / TASTE).toFixed(4), ev = e.toFixed(3);
      litParts.forEach(([eq, br]) => { eq.style.setProperty("--e", ev); br.style.setProperty("--t", tv); });
      if (c > TASTE - 1) audio.volume = Math.max(0, Math.min(1, TASTE - c));
      if (c >= TASTE) { pause(); audio.volume = 1; }
    }
    if (audio.paused) { YU_FRAME.remove(job); job = null; }
  } };

  /* הנגן הקטן בפינה: מהנגינה הראשונה, כשהפתיח כבר מאחור. אחרי עצירה הוא נשאר (עם כפתור נגינה), כדי שאפשר יהיה להמשיך */
  let away = false, started = false;
  const syncMini = () => { if (mini) mini.classList.toggle("on", away && started); };
  const onScroll = () => {
    const a = scrollY > innerHeight * .35;
    if (a !== away) { away = a; syncMini(); }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const sync = () => {
    const on = !audio.paused;
    if (on) started = true;
    box.classList.toggle("playing", on);
    document.documentElement.classList.toggle("h-playing", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", (on ? "השהיה: " : "נגינה: ") + (cur >= 0 ? list[cur].n : "מקצב מתוך הסטים"));
    if (mini) { mini.classList.toggle("playing", on); miniBtn.setAttribute("aria-label", on ? "השהיה" : "נגינה"); }
    syncMini();
    /* הקובייה שמתנגנת מסומנת, והשורה שלה עומדת (story.js קורא את .is-tasting) */
    lit.forEach((el) => el.classList.remove("tasting"));
    document.querySelectorAll(".who-row.is-tasting").forEach((r) => r.classList.remove("is-tasting"));
    lit = on && tasting ? cards() : [];
    litParts = lit.map((el) => [el.querySelector(".wc-eq"), el.querySelector(".wc-bar")]);
    lit.forEach((el) => { el.classList.add("tasting"); const r = el.closest(".who-row"); if (r) r.classList.add("is-tasting"); });
    document.querySelectorAll(".wc-play").forEach((b) => {
      const mine = on && tasting && b.parentNode.dataset.k === list[cur].k;
      b.setAttribute("aria-label", (mine ? "עצירת הטעימה מסט " : "טעימה מסט ") + b.parentNode.querySelector("b").textContent);
    });
    if (on && !job) job = YU_FRAME.add(prog);
    if (!on) dance(0);
  };
  audio.addEventListener("play", sync);
  audio.addEventListener("pause", sync);
  audio.addEventListener("ended", () => { if (!tasting) play(cur + 1); });

  /* כפתור הטעימה בקוביית סט: לחיצה מנגנת 15 שניות מהמקצב של הסט; לחיצה נוספת עוצרת */
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".wc-play");
    if (!b) return;
    e.preventDefault();
    const i = list.findIndex((x) => x.k === b.parentNode.dataset.k);
    if (i < 0) return;
    if (tasting && i === cur && !audio.paused) pause(); else play(i, { taste: true });
  });
  audio.addEventListener("error", () => { if (cur >= 0) { m.textContent = "המקצב לא נטען כרגע. נסו את הבא"; sync(); } });

  btn.addEventListener("click", toggle);
  next.addEventListener("click", () => play(cur + 1));
  if (miniBtn) miniBtn.addEventListener("click", toggle);
  if (miniTop) miniTop.addEventListener("click", () => {
    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  if ("mediaSession" in navigator) {
    try {
      navigator.mediaSession.setActionHandler("play", () => play());
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", () => play(cur + 1));
      navigator.mediaSession.setActionHandler("previoustrack", () => play(cur - 1));
    } catch (e) {}
  }

  /* לבדיקות ולאבן 2 (הטעימות בקוביות הסטים) */
  window.YU_PLAY = { list, audio, play, pause, toggle, get now() { return cur; } };
})();
