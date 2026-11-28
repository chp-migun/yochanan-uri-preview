/* דף מקצב בודד — אבנים 1–4 (הכרטיסים למטה — סעיף 4, פס הקנייה הצמוד — 5, שיתוף — 6).
   1. עמדת הנגינה: כפתור גדול (נגינה/השהיה), והגל של המקצב שהוא גם פס ההתקדמות — לחיצה וגרירה, חצים במקלדת,
      ובמחשב קו מיקום עם הזמן מתחת לעכבר. הגל מתמלא בלולאה האחת (YU_FRAME) רק בזמן נגינה, בהזזות בלבד.
      בסוף הקטע — חוזר להתחלה ונעצר.
      בטלפון: שליטה ממסך הנעילה ומהאוזניות (Media Session).
   2. הסל: cart.js צריך לדעת שם ומחיר. המקצב הזה — מיד. כל השאר (למקרה שכבר יש בסל מקצבים אחרים) —
      מהרשימה המקוצרת assets/data/beats.json, שנטענת רק כשהמחשב פנוי.
   3. העכבר דוחף בעדינות את קווי הגל ברקע (כמו בדף "ביטים"). */
(() => {
  const dataEl = document.getElementById("pd-data");
  if (!dataEl) return;
  const x = JSON.parse(dataEl.textContent);
  const deck = document.querySelector(".pd-deck"), hero = document.querySelector(".pd-hero");
  const $ = (s) => deck.querySelector(s);
  /* bar — הגל כולו (גם פס ההתקדמות). clip/clipIn — השכבה הבהירה שנחשפת: שתי הזזות הפוכות באותו שיעור */
  const btn = $(".pd-play"), bar = $(".pd-wave"), clip = $(".pd-clip"), clipIn = $(".pd-clip-in"), cur = $(".pd-cur"), dur = $(".pd-dur"), note = $(".pd-note");
  const hover = $(".pd-hover"), hoverT = $(".pd-hover-t");
  const show = (r) => { const off = ((1 - r) * 100).toFixed(3); clip.style.transform = `translateX(-${off}%)`; clipIn.style.transform = `translateX(${off}%)`; };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const SCRIPT = document.currentScript && document.currentScript.src;

  /* ===== 2. הסל ===== */
  if (window.YU_CART) {
    YU_CART.known([x, ...(x.r || [])]);
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
    const loadAll = () => idle(() => {
      if (!SCRIPT) return;
      fetch(new URL("../data/beats.json", SCRIPT)).then((r) => (r.ok ? r.json() : [])).then((list) => YU_CART.known(list)).catch(() => {});
    });
    if (document.readyState === "complete") loadAll(); else addEventListener("load", loadAll, { once: true });
  }

  /* ===== 1. הנגינה ===== */
  const audio = new Audio(); audio.preload = "none"; audio.src = x.a;
  const t = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  let job = null, lastCur = -1, seeking = false;
  const sync = () => {
    const on = !audio.paused;
    deck.classList.toggle("playing", on); hero.classList.toggle("playing", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", (on ? "השהיה: " : "נגינה: ") + x.n);
    if (on && !job) job = YU_FRAME.add(prog);
  };
  const prog = { live: true, write() {
    const d = audio.duration || 0, c = audio.currentTime || 0, r = d ? c / d : 0;
    if (!seeking) show(r);
    const sec = Math.floor(c);
    if (sec !== lastCur) { lastCur = sec; cur.textContent = t(c); bar.setAttribute("aria-valuenow", Math.round(r * 100)); bar.setAttribute("aria-valuetext", t(c)); }
    if (audio.paused) { YU_FRAME.remove(job); job = null; }
  } };
  const toggle = () => {
    if (audio.paused) {
      deck.classList.add("loading");
      audio.play().catch(() => { deck.classList.remove("loading"); sync(); });
    } else audio.pause();
  };
  btn.addEventListener("click", toggle);
  ["play", "pause"].forEach((ev) => audio.addEventListener(ev, sync));
  audio.addEventListener("playing", () => deck.classList.remove("loading"));
  audio.addEventListener("loadedmetadata", () => { dur.textContent = t(audio.duration); });
  audio.addEventListener("ended", () => { audio.currentTime = 0; lastCur = -1; if (!job) job = YU_FRAME.add(prog); });
  audio.addEventListener("error", () => {
    deck.classList.remove("loading"); deck.classList.add("err");
    note.textContent = "קובץ ההאזנה לא נטען כרגע. אפשר לנסות שוב בעוד רגע.";
    sync();
  });

  /* קפיצה בפס: לחיצה או גרירה (הפס משמאל לימין). בזמן גרירה הפס זז עם האצבע, והקפיצה עצמה בשחרור.
     אם עוד לא התחילו לנגן — הלחיצה מתחילה נגינה מהמקום שנבחר */
  const ratioAt = (e) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const seekTo = (ratio) => {
    const go = () => { audio.currentTime = ratio * audio.duration; if (!job) job = YU_FRAME.add(prog); };
    if (audio.duration) go();
    else { audio.addEventListener("loadedmetadata", go, { once: true }); toggle(); }
  };
  bar.addEventListener("pointerdown", (e) => {
    seeking = true; bar.setPointerCapture(e.pointerId); bar.classList.add("drag");
    show(ratioAt(e));
  });
  /* קו המיקום והזמן מתחת לעכבר (האורך ידוע מראש מהנתונים, או מהקובץ אחרי שנטען) */
  const length = () => audio.duration || x.d || 0;
  bar.addEventListener("pointermove", (e) => {
    const r = ratioAt(e);
    if (seeking) show(r);
    if (e.pointerType === "mouse") {
      const w = bar.clientWidth;
      hover.style.transform = `translateX(${(r * w).toFixed(1)}px)`;
      hover.classList.toggle("flip", r > .85);
      hoverT.textContent = t(r * length());
    }
  });
  bar.addEventListener("pointerup", (e) => { if (!seeking) return; seeking = false; bar.classList.remove("drag"); seekTo(ratioAt(e)); });
  bar.addEventListener("pointercancel", () => { seeking = false; bar.classList.remove("drag"); });
  bar.addEventListener("keydown", (e) => {
    const d = { ArrowRight: 5, ArrowLeft: -5, ArrowUp: 5, ArrowDown: -5, Home: -1e9, End: 1e9 }[e.key];
    if (d == null) return; e.preventDefault();
    if (!audio.duration) return;
    audio.currentTime = Math.min(audio.duration - .2, Math.max(0, audio.currentTime + d)); if (!job) job = YU_FRAME.add(prog);
  });
  if ("mediaSession" in navigator) {
    const ms = navigator.mediaSession;
    audio.addEventListener("play", () => {
      ms.metadata = new MediaMetadata({ title: x.n, artist: "יוחנן אורי", album: x.f || "ביטים",
        artwork: [{ src: new URL((document.querySelector(".yu-logo img") || {}).getAttribute?.("src") || "/assets/img/logo.svg", location.href).href, sizes: "512x512" }] });
    });
    ms.setActionHandler("play", () => audio.play().catch(() => {}));
    ms.setActionHandler("pause", () => audio.pause());
  }

  /* ===== 4. אבן 3: הכרטיסים של "עוד מהתיקייה" ו"באותו סגנון" =====
     לחיצה על כפתור הנגינה בכרטיס מנגנת את המקצב ההוא כאן. נגן שני לכרטיסים, וכל פעם רק אחד מנגן:
     כשכרטיס מתחיל — המקצב הראשי נעצר, וכשהראשי מתחיל — הכרטיס נעצר */
  const peek = new Audio(); peek.preload = "none";
  let peekCard = null;
  const markCard = (c, on) => {
    if (!c) return;
    c.classList.toggle("playing", on);
    const b = c.querySelector(".b-play"); b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", (on ? "עצירה: " : "נגינה: ") + c.querySelector(".b-beat-name").textContent.trim());
  };
  const stopPeek = () => { peek.pause(); markCard(peekCard, false); };
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".pd-strip .b-play"); if (!b) return;
    const c = b.closest(".b-beat");
    if (peekCard === c && !peek.paused) return stopPeek();
    if (peekCard !== c) { markCard(peekCard, false); peekCard = c; peek.src = c.dataset.a; }
    audio.pause();
    markCard(c, true);
    peek.play().catch(() => markCard(c, false));
  });
  peek.addEventListener("ended", () => markCard(peekCard, false));
  peek.addEventListener("error", () => markCard(peekCard, false));
  audio.addEventListener("play", () => { if (!peek.paused) stopPeek(); });

  /* ===== 5. אבן 4: פס הקנייה הצמוד (טלפון וטאבלט) =====
     עולה כשהקנייה שבפתיח כבר מעל המסך (גללו מעבר לה), ויורד כשיצירת הקשר במסך — כדי לא להסתיר את הטופס.
     כשהוא למטה הוא "inert": לא מקבל מגע ולא פוקוס מהמקלדת */
  const dock = document.querySelector(".pd-dock"), buybox = document.querySelector(".pd-buybox"), contact = document.getElementById("contact");
  if (dock && buybox && "IntersectionObserver" in window) {
    let past = false, atContact = false;
    const paint = () => { const on = past && !atContact; dock.classList.toggle("on", on); dock.inert = !on; };
    new IntersectionObserver(([e]) => { past = !e.isIntersecting && e.boundingClientRect.top < 0; paint(); }).observe(buybox);
    if (contact) new IntersectionObserver(([e]) => { atContact = e.isIntersecting; paint(); }, { rootMargin: "0px 0px -30% 0px" }).observe(contact);
    const dPlay = dock.querySelector(".pd-dock-play");
    dPlay.addEventListener("click", toggle);
    const dSync = () => { const on = !audio.paused; dock.classList.toggle("playing", on); dPlay.setAttribute("aria-pressed", String(on)); dPlay.setAttribute("aria-label", (on ? "השהיה: " : "נגינה: ") + x.n); };
    ["play", "pause"].forEach((ev) => audio.addEventListener(ev, dSync));
  }

  /* ===== 6. אבן 4: שיתוף =====
     וואטסאפ — קישור רגיל. "העתקת קישור" — הכתובת באתר עצמו. ובמכשיר שיש בו שיתוף (בעיקר טלפון) — גם כפתור השיתוף של המכשיר */
  const share = document.querySelector(".pd-share");
  if (share) {
    const msg = share.querySelector(".pd-share-msg"), copyBtn = share.querySelector(".pd-copy"), nat = share.querySelector(".pd-native");
    const say = (t) => { msg.textContent = t; clearTimeout(say._t); say._t = setTimeout(() => (msg.textContent = ""), 3000); };
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(x.u);
        copyBtn.classList.add("done"); setTimeout(() => copyBtn.classList.remove("done"), 1600);
        say("הקישור הועתק");
      } catch { say("לא הצלחנו להעתיק. הקישור: " + x.u); }
    });
    if (navigator.share && matchMedia("(hover: none)").matches) {
      nat.hidden = false;
      nat.addEventListener("click", () => navigator.share({ title: x.n + " - יוחנן אורי", text: x.n + " — מקצב לאורגני ימאהה", url: x.u }).catch(() => {}));
    }
  }

  /* ===== 3. העכבר והקווים ברקע ===== */
  if (mouse && !still) {
    let tx = 0, ty = 0, px = 0, py = 0, on = false, loop = null;
    const step = { live: true, write() {
      const st = window.YU_WAVES && window.YU_WAVES.state; if (!st) return;
      px += (tx - px) * .12; py += (ty - py) * .12;
      st.px = px; st.py = py; st.hot += ((on ? 1 : 0) - st.hot) * .1;
      if (!on && st.hot < .01) { st.hot = 0; YU_FRAME.remove(loop); loop = null; }
    } };
    hero.addEventListener("pointermove", (e) => {
      const r = hero.querySelector(".hero-waves").getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!on) { on = true; if (!loop) { px = tx; py = ty; loop = YU_FRAME.add(step); } }
    });
    hero.addEventListener("pointerleave", () => { on = false; });
  }

  /* לבדיקות */
  window.YU_PRODUCT = { beat: x, audio, toggle, peek };
})();
