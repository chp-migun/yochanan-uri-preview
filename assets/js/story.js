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
    const dots = [...usp.querySelectorAll(".usp-dot")];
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
      stations.forEach((s) => (s.el.style.opacity = "1")); dots.forEach((d) => (d.style.transform = "none")); spark.style.opacity = "0";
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
              dots[i].style.transform = `scale(${r.toFixed(3)})`;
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

  /* ===== פרק 3: למי הסטים מתאימים — לרוחב =====
     הגלילה למטה מזיזה את המסלול הצידה (באתר מימין לשמאל הלוחות הבאים משמאל, ולכן המסלול זז ימינה).
     לכל לוח מחשבים כמה הוא רחוק ממרכז המסך (c): קרוב למרכז — בהיר, והטקסט במקום; רחוק — מעומעם.
     התמונה זזה בתוך המסגרת שלה לאט יותר מהלוח (עומק), ובמחשב גם נגד העכבר.
     מיקומי הלוחות נמדדים פעם אחת (ומחדש בשינוי גודל) — בכל פריים רק מחשבים וכותבים. */
  const who = document.querySelector(".who");
  if (who && !still) {
    const track = who.querySelector(".who-track"), bar = who.querySelector(".who-bar i"), countB = who.querySelector(".who-count b");
    const panels = [...who.querySelectorAll(".who-panel")].map((el) => ({ el, img: el.querySelector(".who-img img"), body: el.querySelector(".who-body"), center: 0 }));
    let geo = null, x = 0, tx = 0, ty = 0, mx = 0, my = 0, active = -1, lastP = -1;
    const job = YU_FRAME.add({
      live: false,
      read() {
        const r = who.getBoundingClientRect(), vh = innerHeight;
        if (!onScreen(r, vh)) return { off: true };
        if (!geo) {
          /* מדידה: איפה כל לוח נמצא במסלול, ביחס לקצה המסלול (בלי ההזזה הנוכחית) */
          const tr = track.getBoundingClientRect(), pin = track.parentElement.getBoundingClientRect();
          geo = { base: tr.left - x, max: Math.max(0, tr.width - pin.width), vw: pin.width, left: pin.left };
          panels.forEach((p) => { const b = p.el.getBoundingClientRect(); p.center = b.left - tr.left + b.width / 2; });
        }
        return { p: progress(r, vh) };
      },
      write(m) {
        if (m.off) { job.live = false; return; }
        mx += (tx - mx) * .08; my += (ty - my) * .08;
        const moving = Math.abs(tx - mx) > .002 || Math.abs(ty - my) > .002;
        if (m.p === lastP && !moving) { job.live = false; return; }
        lastP = m.p;
        /* מחזיקים רגע בהתחלה ובסוף, ובאמצע המסלול זז צמוד לגלילה */
        x = seg(m.p, .06, .92) * geo.max;
        track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
        let best = 0, bestD = 9;
        panels.forEach((p, i) => {
          const sc = geo.base + p.center + x - geo.left;
          const c = (sc - geo.vw / 2) / geo.vw, ac = Math.min(1, Math.abs(c) * 1.7);
          if (Math.abs(c) < bestD) { bestD = Math.abs(c); best = i; }
          p.el.style.opacity = (1 - ac * .55).toFixed(3);
          p.img.style.transform = `translate3d(${(c * -70 + mx * -16).toFixed(1)}px, ${(my * -10).toFixed(1)}px, 0) scale(1.06)`;
          /* הטקסט של לוח שבצד נשאר חלש (ולא נעלם), כדי שהלוח לא ייראה כמו קופסה ריקה */
          p.body.style.opacity = (1 - Math.min(.72, Math.abs(c) * 2.2)).toFixed(3);
          p.body.style.transform = `translate3d(${(c * 60).toFixed(1)}px, 0, 0)`;
        });
        if (best !== active) { active = best; countB.textContent = String(best + 1).padStart(2, "0"); }
        bar.style.transform = `scaleX(${geo.max ? Math.max(.05, x / geo.max).toFixed(4) : 1})`;
        job.live = moving;
      },
    });
    addEventListener("resize", () => { geo = null; lastP = -1; YU_FRAME.wake(); });
    if (document.fonts) document.fonts.ready.then(() => { geo = null; lastP = -1; YU_FRAME.wake(); });
    if (mouse) {
      who.addEventListener("pointermove", (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!job.live) { job.live = true; YU_FRAME.wake(); } });
      who.addEventListener("pointerleave", () => { tx = ty = 0; job.live = true; YU_FRAME.wake(); });
    }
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
     הספירה צמודה לגלילה: גוללים לאט — עולים לאט, חוזרים למעלה — יורדים. כל עמודה עולה בתורה.
     שלוש שכבות של ספרות ענקיות זזות לרוחב, כל אחת במהירות אחרת (עומק), ובעכבר כל אחת בעוצמה אחרת.
     את המספר כותבים רק כשהוא באמת משתנה. */
  const stats = document.querySelector(".stats");
  if (stats && !still) {
    const cols = [...stats.querySelectorAll(".stat")].map((el) => { const b = el.querySelector("b"); return { el, b, to: +(b.dataset.to || 0), shown: null }; });
    const ghosts = [...stats.querySelectorAll(".ghost")].map((el) => ({ el, depth: +el.dataset.depth }));
    cols.forEach((c) => { if (c.to) { c.b.textContent = "0"; c.shown = 0; } });
    let tx = 0, ty = 0, mx = 0, my = 0, lastP = -1;
    const job = YU_FRAME.add({
      live: false,
      read() { const r = stats.getBoundingClientRect(), vh = innerHeight; return onScreen(r, vh) ? { p: progress(r, vh), vw: innerWidth } : { off: true }; },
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
        /* העמודות: עולות בתורן, והמספרים נספרים לפי הגלילה */
        cols.forEach((c, i) => {
          const a = easeOut(seg(m.p, .04 + i * .07, .3 + i * .07));
          c.el.style.opacity = (.15 + .85 * a).toFixed(3);
          c.el.style.transform = `translate3d(0, ${((1 - a) * 50).toFixed(1)}px, 0)`;
          if (c.to) {
            const v = Math.round(c.to * easeOut(seg(m.p, .1 + i * .06, .62 + i * .04)));
            if (v !== c.shown) { c.shown = v; c.b.textContent = v; }
          } else {
            /* "מאות": מילה, לא מספר — מתגדלת ונדלקת */
            c.b.style.transform = `scale(${(.6 + .4 * a).toFixed(3)})`;
          }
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
