/* סיפור הגלילה של דף הבית — פרקים 2 ואילך (פרק 1, הפתיח, נמצא ב-home.js).
   כל פרק: קטע גבוה עם חלק מוצמד, והגלילה בתוכו (p, מ-0 עד 1) מניעה את הסצנה.
   הכל נרשם ללולאה האחת (YU_FRAME): קודם מדידות, אחר כך שינויים; רק הזזה, שקיפות וקו SVG שמתארך.
   פרק שלא על המסך — לא נכתב בכלל. מי שביקש פחות תנועה — רואה הכל במקום, בלי הצמדה. */
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const easeOut = (v) => 1 - Math.pow(1 - v, 3);
  /* מחזיר את ההתקדמות בתוך קטע מוצמד: 0 כשהקטע מגיע לראש המסך, 1 כשהחלק המוצמד משתחרר */
  const progress = (r, vh) => clamp(-r.top / Math.max(1, r.height - vh));
  const onScreen = (r, vh) => r.bottom > 0 && r.top < vh;

  /* ===== פרק 2: שלושת היתרונות על גל אחד ===== */
  const usp = document.querySelector(".usp");
  if (usp) {
    const scene = usp.querySelector(".usp-scene"), spark = usp.querySelector(".usp-spark");
    /* dir: התחנה האמצעית (מתחת לקו) עולה מלמטה, האחרות יורדות מלמעלה. נקבע פעם אחת, לא בכל פריים */
    const stations = [...usp.querySelectorAll(".usp-st")].map((el) => ({ el, at: +el.dataset.at, icon: el.querySelector(".usp-icon"),
      dir: el.classList.contains("below") ? -1 : 1 }));
    /* ה-Y על הקו: el = המיכל (מסתובב), fill = האור שבתוכו (עולה מלמטה), lit = כבר נדלק (טבעת האור יצאה) */
    const dots = [...usp.querySelectorAll(".usp-dot")].map((el) => ({ el, fill: el.querySelector(".ud-fill b"), lit: false, r: -1 }));
    const paintDot = (o, r) => {
      if (Math.abs(r - o.r) < .002) return;
      o.r = r;
      o.fill.style.transform = `translateY(${((1 - r) * 101).toFixed(1)}%)`;
      o.el.style.transform = `perspective(240px) rotateY(${(r * 360).toFixed(1)}deg) scale(${(.86 + r * .14).toFixed(3)})`;
      /* טבעת האור — פעם אחת כשהוא מתמלא עד הסוף; חוזרת רק אחרי שגללו אחורה וה-Y התרוקן חלקית */
      if (r > .97 && !o.lit) { o.lit = true; o.el.classList.add("lit"); }
      else if (r < .5 && o.lit) { o.lit = false; o.el.classList.remove("lit"); }
    };
    const waves = [...usp.querySelectorAll(".usp-wave")].map((svg) => ({
      svg, paths: [...svg.querySelectorAll(".uw-line, .uw-glow")], geo: svg.querySelector(".uw-line"),
      vb: svg.viewBox.baseVal, len: svg.querySelector(".uw-line").getTotalLength(), screenLen: 0, sw: 0, sh: 0,
    }));
    /* הקו מצויר בעובי קבוע על המסך, ולכן גם אורך המקף נמדד על המסך: דוגמים נקודות לאורך הקו וסוכמים את המרחקים.
       מחושב מחדש רק כשגודל הגל משתנה */
    const measure = (w, width, height) => {
      if (w.sw === width && w.sh === height) return;
      w.sw = width; w.sh = height;
      const kx = width / w.vb.width, ky = height / w.vb.height;
      let L = 0, prev = null;
      w.pts = [];
      for (let i = 0; i <= 160; i++) {
        const q = w.geo.getPointAtLength(i / 160 * w.len), x = q.x * kx, y = q.y * ky;
        if (prev) L += Math.hypot(x - prev[0], y - prev[1]);
        prev = [x, y]; w.pts.push([x, y, L]);
      }
      w.screenLen = L;
      w.paths.forEach((pth) => (pth.style.strokeDasharray = `${L.toFixed(1)} ${(L * 2).toFixed(1)}`));
    };
    if (still) {
      /* בלי תנועה: הקו מלא, הכרטיסים במקום */
      waves.forEach((w) => w.paths.forEach((pth) => (pth.style.strokeDasharray = "none")));
      stations.forEach((s) => (s.el.style.opacity = "1")); dots.forEach((d) => { d.fill.style.transform = "none"; d.el.classList.add("lit"); }); spark.style.opacity = "0";
    } else {
      let tx = 0, ty = 0, mx = 0, my = 0, lastP = -1, rest = false;
      const job = YU_FRAME.add({
        live: false,
        read() {
          const r = usp.getBoundingClientRect(), vh = innerHeight;
          if (!onScreen(r, vh)) return { off: true };
          /* הגל שמוצג כרגע (אופקי במחשב, אנכי בטלפון) והמידות שלו על המסך */
          const w = waves.find((x) => x.svg.getBoundingClientRect().width > 0);
          /* מודדים ביחס לשכבה שזזה עם העכבר: הגל והניצוץ שניהם בתוכה, כך שהניצוץ לא זז פעמיים */
          const pin = scene.getBoundingClientRect();
          return { p: progress(r, vh), w, wr: w && w.svg.getBoundingClientRect(), pin };
        },
        write(m) {
          if (m.off) { rest = true; job.live = false; return; }
          rest = false;
          mx += (tx - mx) * .08; my += (ty - my) * .08;
          scene.style.transform = `translate3d(${(mx * -14).toFixed(2)}px, ${(my * -10).toFixed(2)}px, 0)`;
          const { p, w, wr, pin } = m;
          if (p !== lastP && w) {
            lastP = p;
            /* הקו נמתח בין 4% ל-82% מהגלילה */
            const d = seg(p, .04, .82);
            measure(w, wr.width, wr.height);
            const off = (w.screenLen * (1 - d)).toFixed(1);
            w.paths.forEach((pth) => (pth.style.strokeDashoffset = off));
            /* הניצוץ בקצה הקו: נקודה על המסלול, מומרת למיקום על המסך */
            /* הנקודה שבה נגמר המקף: מחפשים במדידה את המקום שבו האורך המצטבר מגיע ל-d מהאורך */
            const want = d * w.screenLen, P = w.pts;
            let k = 1; while (k < P.length - 1 && P[k][2] < want) k++;
            const a = P[k - 1], b = P[k], t = b[2] > a[2] ? (want - a[2]) / (b[2] - a[2]) : 0;
            const sx = wr.left - pin.left + a[0] + (b[0] - a[0]) * t;
            const sy = wr.top - pin.top + a[1] + (b[1] - a[1]) * t;
            spark.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${d > 0 && d < 1 ? 1 : 0})`;
            /* כל תחנה נדלקת כשהקו מגיע אליה */
            stations.forEach((s, i) => {
              const r = easeOut(seg(d, s.at - .03, s.at + .1));
              s.el.style.opacity = r.toFixed(3);
              s.el.style.transform = `translate3d(0, calc(var(--by) + ${((1 - r) * 40 * s.dir).toFixed(1)}px), 0) scale(${(.92 + r * .08).toFixed(3)})`;
              /* הסמל מסתובב פנימה, ואחר כך ממשיך להסתובב לאט עם הגלילה */
              s.icon.style.transform = `rotate(${((1 - r) * -140 + p * 60).toFixed(1)}deg)`;
              paintDot(dots[i], r);
            });
          }
          job.live = Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002;
        },
      });
      if (mouse) {
        usp.addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!job.live) { job.live = true; YU_FRAME.wake(); } });
        usp.addEventListener("pointerleave", () => { tx = ty = 0; job.live = true; YU_FRAME.wake(); });
      }
      addEventListener("resize", () => { lastP = -1; });
    }
  }

  /* ===== פרק 3: למי הסטים מתאימים — שתי שורות קוביות (בקשת חיים, 29/11) =====
     שורה עליונה (הקהלים) זזה ימינה, תחתונה (הסטים) שמאלה — כל הזמן, בקצב איטי.
     הגלילה מאיצה אותן לרגע: גלילה למטה — בכיוון שלהן, למעלה — לכיוון ההפוך; ואז הן חוזרות לאט לקצב הרגיל.
     עכבר מעל שורה (או פוקוס מהמקלדת) — היא מאטה עד עצירה, כדי שיהיה נוח ללחוץ על קובייה.
     כל שורה משוכפלת כמה פעמים כדי שהתנועה תהיה רציפה: ההזזה נעה בין 0 לרוחב של סט מקורי אחד (W) וחוזרת — בלי קפיצה נראית.
     העותקים מוסתרים מקוראי מסך ולא מקבלים פוקוס. רק הזזה (transform), ורק כשהפרק על המסך.
     בלי תנועה (העדפה במכשיר): בלי שכפול ובלי הזזה — גוללים את השורות הצידה ביד (home.css: .who-still). */
  const who = document.querySelector(".who");
  if (who && still) who.classList.add("who-still");
  else if (who) {
    const BASE = 34;                                            /* הקצב הרגיל: פיקסלים בשנייה */
    const rows = [...who.querySelectorAll(".who-row")].map((row) => {
      const belt = row.querySelector(".who-belt");
      return { row, belt, orig: [...belt.children], dir: +row.dataset.dir || 1, pos: 0, W: 1, hold: 1, holdT: 1 };
    });
    /* מודדים ומשכפלים (שוב כשגודל המסך משתנה): עותקים עד שהרצועה ארוכה מהשורה ועוד שני סטים */
    const fill = () => {
      rows.forEach((r) => {
        r.belt.querySelectorAll("[data-copy]").forEach((c) => c.remove());
        const gap = parseFloat(getComputedStyle(r.belt).columnGap) || 0;
        r.W = Math.max(1, r.belt.scrollWidth + gap);            /* סט אחד, כולל הרווח שאחריו */
        for (let total = r.W; total < r.row.clientWidth + r.W * 2; total += r.W) {
          r.orig.forEach((el) => {
            const c = el.cloneNode(true);
            c.setAttribute("data-copy", ""); c.setAttribute("aria-hidden", "true"); c.setAttribute("tabindex", "-1");
            c.querySelectorAll("a, button").forEach((x) => x.setAttribute("tabindex", "-1"));   /* בקוביית סט: הקישור וכפתור הטעימה */
            r.belt.appendChild(c);
          });
        }
      });
    };
    fill();
    let resizeT = 0;
    addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(fill, 150); });

    let lastY = scrollY, lastT = 0, boost = 0, job = null;
    const tick = {
      live: true,
      read() { return scrollY; },
      write(y) {
        const now = performance.now(), dt = lastT ? Math.min(.05, (now - lastT) / 1000) : 0;
        lastT = now;
        /* הגלילה מאז הפריים הקודם דוחפת את המהירות; הדחיפה דועכת תוך כרבע שנייה.
           קפיצה גדולה בבת אחת (קישור לעוגן, חזרה לדף) — לא גלילה של אדם, ולא דוחפת */
        let dy = y - lastY; lastY = y;
        if (Math.abs(dy) > 300) dy = 0;
        /* 29/11: חיים — "בגלילה רצים מהר מדי". היה dy*9 עד 1400 (שיא של כ-670 פיקסלים בשנייה) */
        boost = Math.max(-150, Math.min(150, boost + dy * 2)) * Math.pow(.06, dt);
        rows.forEach((r) => {
          /* בזמן טעימה מסט (play.js מסמן .is-tasting) — השורה עומדת, כדי שהקובייה לא תברח */
          const want = r.row.classList.contains("is-tasting") ? 0 : r.holdT;
          r.hold += (want - r.hold) * Math.min(1, dt * 5);
          r.pos += (BASE * r.hold + boost) * r.dir * dt;
          const x = ((r.pos % r.W) + r.W) % r.W;
          r.belt.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        });
      },
    };
    /* רצים רק כשהפרק על המסך */
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !job) { lastT = 0; lastY = scrollY; job = YU_FRAME.add(tick); YU_FRAME.wake(); }
      else if (!e.isIntersecting && job) { YU_FRAME.remove(job); job = null; }
    }).observe(who);
    /* עצירה מתחת לעכבר או כשיש פוקוס בשורה */
    rows.forEach((r) => {
      r.row.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") r.holdT = 0; });
      r.row.addEventListener("pointerleave", () => { r.holdT = 1; });
      r.row.addEventListener("focusin", () => { r.holdT = 0; });
      r.row.addEventListener("focusout", () => { r.holdT = 1; });
    });
  }

  /* ===== פרק 4: "הנה זה בא!" — מכתב שנכתב =====
     כל מילה במכתב נעטפת, ונדלקת לפי ההתקדמות (כמו כתוביות). כותבים רק מילים שהערך שלהן השתנה.
     מצב מוצמד (מסך רחב וגבוה): ההתקדמות היא הגלילה בתוך הקטע המוצמד.
     מצב זורם (טלפון): כל פסקה נדלקת לפי המקום שלה במסך, בקצב הקריאה.
     בסוף: החתימה נחשפת משמאל לימין והכפתורים מופיעים. התמונה מתקרבת לאט; בעכבר — נוטה, ואור עוקב. */
  const letter = document.querySelector(".letter");
  if (letter && !still) {
    letter.classList.add("story");
    const pinMQ = matchMedia("(min-width: 901px) and (min-height: 760px)");
    const paras = [...letter.querySelectorAll("[data-say]")].map((p) => {
      const words = [], rgb = p.classList.contains("lead-in") ? "255,255,255" : "198,211,230";
      const parts = p.textContent.trim().split(/(\s+)/);
      p.textContent = "";
      parts.forEach((t) => {
        if (/^\s+$/.test(t)) { p.appendChild(document.createTextNode(" ")); return; }
        const s = document.createElement("span"); s.className = "lw"; s.textContent = t; p.appendChild(s); words.push({ el: s, v: .16, rgb });
      });
      return { p, words };
    });
    const all = paras.flatMap((x) => x.words);
    const sign = letter.querySelector(".sign-img"), end = letter.querySelector(".letter-end");
    const tilt = letter.querySelector(".letter-tilt"), img = tilt.querySelector("img"), glow = letter.querySelector(".letter-glow"), fig = letter.querySelector(".letter-photo");
    /* עוצמת המילה בצבע (לא בשקיפות); כותבים רק כשהערך באמת השתנה */
    const light = (w, f) => { const v = .16 + .84 * clamp(f); if (Math.abs(v - w.v) > .02 || (v === 1 && w.v !== 1) || (v === .16 && w.v !== .16)) { w.v = v; w.el.style.color = `rgba(${w.rgb},${v.toFixed(2)})`; } };
    let ptr = null, rx = 0, ry = 0, trx = 0, try_ = 0, gx = 0, gy = 0, tgx = 0, tgy = 0, lastKey = "";
    const job = YU_FRAME.add({
      live: false,
      read() {
        const r = letter.getBoundingClientRect(), vh = innerHeight;
        if (!onScreen(r, vh)) return { off: true };
        const pinned = pinMQ.matches;
        const out = { vh, pinned, p: pinned ? progress(r, vh) : clamp((vh - r.top) / (r.height + vh)) };
        if (!pinned) { out.pr = paras.map((x) => x.p.getBoundingClientRect()); out.sr = sign.getBoundingClientRect(); }
        if (ptr) out.fr = fig.getBoundingClientRect();
        return out;
      },
      write(m) {
        if (m.off) { job.live = false; return; }
        /* העכבר: נטייה ואור, עם התקרבות רכה */
        if (ptr && m.fr) {
          const u = (ptr.x - m.fr.left) / m.fr.width, v = (ptr.y - m.fr.top) / m.fr.height;
          trx = (.5 - v) * 10; try_ = (u - .5) * 12; tgx = u * m.fr.width; tgy = v * m.fr.height;
        } else { trx = try_ = 0; }
        rx += (trx - rx) * .12; ry += (try_ - ry) * .12; gx += (tgx - gx) * .2; gy += (tgy - gy) * .2;
        tilt.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        glow.style.transform = `translate3d(${gx.toFixed(1)}px, ${gy.toFixed(1)}px, 0)`;
        /* החלק של הגלילה: רק אם משהו השתנה */
        const key = m.p.toFixed(4) + (m.pinned ? "" : m.pr.map((r) => Math.round(r.top)).join(","));
        if (key !== lastKey) {
          lastKey = key;
          img.style.transform = `scale(${(1.02 + m.p * .12).toFixed(4)})`;
          let s;
          if (m.pinned) {
            const lit = seg(m.p, .06, .7) * all.length;
            all.forEach((w, i) => light(w, lit - i));
            s = seg(m.p, .7, .82);
            const e = easeOut(seg(m.p, .76, .9));
            end.style.opacity = e.toFixed(3); end.style.transform = `translate3d(0, ${((1 - e) * 24).toFixed(1)}px, 0)`;
          } else {
            paras.forEach((x, k) => {
              const r = m.pr[k], f = clamp((m.vh * .88 - r.top) / (r.height + m.vh * .3)) * x.words.length;
              x.words.forEach((w, i) => light(w, f - i));
            });
            s = clamp((m.vh * .9 - m.sr.top) / (m.vh * .25));
            end.style.opacity = easeOut(s).toFixed(3); end.style.transform = "none";
          }
          sign.style.clipPath = `inset(0 ${((1 - s) * 100).toFixed(1)}% 0 0)`;
        }
        job.live = Math.abs(trx - rx) > .02 || Math.abs(try_ - ry) > .02 || Math.abs(tgx - gx) > .5 || Math.abs(tgy - gy) > .5;
      },
    });
    if (mouse) {
      fig.addEventListener("pointermove", (e) => { ptr = { x: e.clientX, y: e.clientY }; glow.classList.add("on"); if (!job.live) { job.live = true; YU_FRAME.wake(); } });
      fig.addEventListener("pointerleave", () => { ptr = null; glow.classList.remove("on"); job.live = true; YU_FRAME.wake(); });
    }
    pinMQ.addEventListener("change", () => { lastKey = ""; YU_FRAME.wake(); });
  }

  /* ===== פרק 5: המספרים =====
     29/11 (חיים): הפרק כבר לא מוצמד, והספירה לא צמודה לגלילה — מי שעצר באמצע ראה מספר חלקי ("לא משקף את המציאות").
     הספירה ([data-run]) רצה מעצמה, לפי זמן ולא לפי גלילה, ותמיד נעצרת על המספר האמיתי:
       · מתחילה רק כשהמספרים באמת באמצע המסך (קודם התחילה כבר כשהציצו בתחתית ונגמרה לפני שהגיעו לעין — חיים לא ראה אותה רצה);
       · 2.2 שניות, כל עמודה מתחילה רגע אחרי הקודמת, ומאטה לקראת הסוף;
       · יוצאים מהפרק לגמרי וחוזרים — היא רצה שוב מ-0.
     בלי סקריפט, או במכשיר עם "פחות תנועה" — המספרים האמיתיים כתובים בדף מלכתחילה.
     ברקע: שלוש שכבות של ספרות ענקיות — קישוט שזז לרוחב לפי מקום הפרק במסך, כל שכבה במהירות אחרת (עומק),
     ובעכבר כל אחת בעוצמה אחרת. */
  const stats = document.querySelector(".stats");
  if (stats && !still) {
    const runs = [...stats.querySelectorAll("[data-run]")].map((b) => ({ b, to: +b.dataset.run, shown: -1 }));
    const grid = stats.querySelector(".stats-grid");
    const DUR = 2200, STEP = 180;
    let t0 = 0, cjob = null;
    const show = (r, v) => { if (v !== r.shown) { r.shown = v; r.b.textContent = v; } };
    runs.forEach((r) => show(r, 0));                 /* מחכים ב-0 עד שהספירה מתחילה */
    const tick = { live: true, write() {
      const t = performance.now() - t0;
      let done = true;
      runs.forEach((r, i) => {
        const k = Math.min(1, Math.max(0, (t - i * STEP) / DUR));
        show(r, Math.round(r.to * easeOut(k)));
        if (k < 1) done = false;
      });
      if (done) { YU_FRAME.remove(cjob); cjob = null; }
    } };
    const start = () => { if (cjob) return; t0 = performance.now(); cjob = YU_FRAME.add(tick); YU_FRAME.wake(); };
    const reset = () => { if (cjob) { YU_FRAME.remove(cjob); cjob = null; } runs.forEach((r) => show(r, 0)); };
    let armed = true;
    /* מתחילים כשהמספרים נכנסים לרצועה האמצעית של המסך */
    new IntersectionObserver(([e]) => { if (e.isIntersecting && armed) { armed = false; start(); } },
      { rootMargin: "-30% 0px -30% 0px" }).observe(grid);
    /* יצאו מהמסך לגמרי — מאפסים, כדי שבחזרה זה ירוץ שוב */
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && !armed) { armed = true; reset(); } }).observe(grid);
    const ghosts = [...stats.querySelectorAll(".ghost")].map((el) => ({ el, depth: +el.dataset.depth }));
    let tx = 0, ty = 0, mx = 0, my = 0, lastP = -1;
    const job = YU_FRAME.add({
      live: false,
      /* p: 0 כשהפרק נכנס מלמטה, 1 כשהוא יוצא למעלה */
      read() { const r = stats.getBoundingClientRect(), vh = innerHeight; return onScreen(r, vh) ? { p: clamp((vh - r.top) / (vh + r.height)), vw: innerWidth } : { off: true }; },
      write(m) {
        if (m.off) { job.live = false; return; }
        mx += (tx - mx) * .07; my += (ty - my) * .07;
        const moving = Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002;
        if (m.p === lastP && !moving) { job.live = false; return; }
        lastP = m.p;
        /* השכבות מאחור: כל שכבה זזה לכיוון אחר ובמהירות אחרת */
        ghosts.forEach((g) => {
          const dir = g.depth % 2 ? 1 : -1;
          g.el.style.transform = `translate3d(${((m.p - .5) * m.vw * .22 * g.depth * dir + mx * -14 * g.depth).toFixed(1)}px, ${(my * -9 * g.depth).toFixed(1)}px, 0)`;
        });
        job.live = moving;
      },
    });
    if (mouse) {
      stats.addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!job.live) { job.live = true; YU_FRAME.wake(); } });
      stats.addEventListener("pointerleave", () => { tx = ty = 0; job.live = true; YU_FRAME.wake(); });
    }
  }
})();
