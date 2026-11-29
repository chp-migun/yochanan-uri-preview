/* דף הבית — הפתיח.
   1. הרקע הוא ציור חי של קווי גל (waves.js) — חד בכל מסך, במקום הסרטון שהיה מרוח.
   2. בגלילה: צוללים לתוך הגל והטקסט עולה ונעלם. במחשב: הרקע זז קלות נגד העכבר והקווים נדחפים סביבו.
      כל התנועות נכתבות יחד בתוך הלולאה האחת (YU_FRAME). */
(() => {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const stage = hero.querySelector(".hero-stage");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* המצב שהציור קורא (waves.js נטען אחרי הקובץ הזה ויוצר אותו; עד אז — אובייקט ריק) */
  const waves = () => (window.YU_WAVES ? window.YU_WAVES.state : {});

  /* 2. תנועה */
  if (still) return;

  /* 3. [data-par] — תמונה שזזה לאט יותר מהדף (עומק). רק בזמן שהיא על המסך; הזזה אחת בכל פריים */
  document.querySelectorAll("[data-par]").forEach((box) => {
    const img = box.querySelector("img");
    let on = false;
    const pj = { read() { return on ? box.getBoundingClientRect() : null; },
      write(r) { if (!r) return; const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight; img.style.transform = `translate3d(0, ${(c * -42 - r.height * .06).toFixed(1)}px, 0)`; } };
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { YU_FRAME.add(pj); } else YU_FRAME.remove(pj); }).observe(box);
  });
  /* 4. פרק 1 בסיפור: "צלילה לתוך הגל". הפתיח מוצמד, והגלילה בתוכו (p, מ-0 עד 1) מניעה את הסצנה:
        0–0.25   השורה העליונה, הטקסט והכפתורים עולים ונעלמים
        0.05–0.6 המילים עפות לצדדים וגדלות (תנועה שמאיצה, כמו לעוף דרכן)
        0–0.85   הגל מתקרב פי 2.9 — צוללים לתוכו
        0.72–1   שכבה כהה ממיסה הכל לפרק הבא; הסרטון נעצר כשהוא כבר לא נראה
     במחשב: העכבר מטה את הגל בתלת-ממד ומזיז את האור שמאחורי הכותרת. הכל נכתב יחד, פעם אחת בפריים. */
  const top = hero.querySelector(".hero-top"), sub = hero.querySelector(".hero-sub"), fade = hero.querySelector(".hero-fade");
  const cue = hero.querySelector(".hero-cue"), light = hero.querySelector(".hero-light");
  const yoch = hero.querySelector(".hero-yoch"), front = hero.querySelector(".hero-front");
  const words = [...hero.querySelectorAll(".hero-title .w")].map((el) => { const [fx, fy] = el.dataset.fly.split(",").map(Number); return { el, fx, fy }; });
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeIn = (v) => v * v * v, easeOut = (v) => 1 - Math.pow(1 - v, 3);
  let tx = 0, ty = 0, mx = 0, my = 0, lx = innerWidth / 2, ly = innerHeight / 2, ptx = lx, pty = ly, rest = false, lastP = -1;
  /* כשהסצנה מכוסה לגמרי (סוף הפרק) — הציור נח */
  const sceneVisible = (v) => { waves().hidden = !v; };
  const job = YU_FRAME.add({
    live: false,
    read() { const r = hero.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: r.height, vh: innerHeight, vw: innerWidth }; },
    write({ top: t, bottom, h, vh, vw }) {
      /* הפתיח כולו מחוץ למסך: כותבים מצב סופי פעם אחת ונחים */
      if (bottom <= 0 || t >= vh) { if (!rest) { rest = true; sceneVisible(false); } job.live = false; return; }
      rest = false;
      mx += (tx - mx) * .08; my += (ty - my) * .08;
      lx += (ptx - lx) * .12; ly += (pty - ly) * .12;
      const p = clamp(-t / Math.max(1, h - vh));
      /* הגל: הצלילה מצוירת בתוך הציור עצמו (כך הקווים נשארים חדים), והשכבה רק זזה קלות נגד העכבר — בפיקסלים שלמים, בלי טשטוש */
      const s = easeIn(seg(p, 0, .85)), wv = waves();
      wv.zoom = 1 + s * 1.9;
      wv.px = lx; wv.py = ly; wv.hot = light.classList.contains("on") ? 1 - seg(p, 0, .4) : 0;
      stage.style.transform = `translate3d(${Math.round(mx * -16)}px, ${Math.round(my * -10)}px, 0)`;
      /* יוחנן על הבמה: שלוש שכבות עומק — הגלים (16), יוחנן (34), קווי האור שלפניו (70). ככל שקרוב יותר — זז יותר עם העכבר.
         בצלילה: יוחנן מתקרב מעט ונעלם עד שליש הדרך; הקווים שלפניו "עוברים" את המצלמה — גדלים מהר ונעלמים קודם */
      if (yoch) {
        yoch.style.transform = `translate3d(${(mx * -34).toFixed(1)}px, ${(my * -14 + s * 60).toFixed(1)}px, 0) scale(${(1 + s * .35).toFixed(3)})`;
        yoch.style.opacity = (1 - seg(p, .1, .42)).toFixed(3);
      }
      if (front) {
        front.style.transform = `translate3d(${(mx * -70).toFixed(1)}px, ${(my * -30).toFixed(1)}px, 0) scale(${(1 + s * 2.2).toFixed(3)})`;
        front.style.opacity = (1 - seg(p, .05, .3)).toFixed(3);
      }
      /* האור */
      light.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
      if (p !== lastP) {
        lastP = p;
        const a = easeOut(seg(p, 0, .25));
        top.style.transform = sub.style.transform = `translate3d(0, ${(a * -70).toFixed(1)}px, 0)`;
        top.style.opacity = sub.style.opacity = (1 - a).toFixed(3);
        const w = easeIn(seg(p, .05, .6)), wo = 1 - seg(p, .3, .62);
        for (const { el, fx, fy } of words) {
          el.style.transform = `translate3d(${(fx * w * vw * .6).toFixed(1)}px, ${(fy * w * vh * .5).toFixed(1)}px, 0) scale(${(1 + w * 1.1).toFixed(3)})`;
          el.style.opacity = wo.toFixed(3);
        }
        const f = seg(p, .72, 1);
        fade.style.opacity = f.toFixed(3);
        cue.style.opacity = (1 - seg(p, 0, .08)).toFixed(3);
        sceneVisible(f < .98);
      }
      job.live = Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002 || Math.abs(ptx - lx) > .5 || Math.abs(pty - ly) > .5;
    },
  });
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    hero.addEventListener("pointermove", (e) => {
      tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1;
      ptx = e.clientX; pty = e.clientY; light.classList.add("on");
      if (!job.live) { job.live = true; YU_FRAME.wake(); }
    });
    hero.addEventListener("pointerleave", () => { tx = ty = 0; light.classList.remove("on"); job.live = true; YU_FRAME.wake(); });
  }
})();
