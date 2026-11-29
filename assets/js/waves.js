/* רקע הפתיח: רצועות גל עשויות עשרות קווים דקים, מצוירות בזמן אמת (במקום הסרטון).
   למה לא סרטון: בסרטון הקווים דקים מפיקסל ודחוסים, ולכן מרוחים — ובהגדלה (הצלילה בגלילה) עוד יותר.
   כאן כל קו מצויר ברזולוציה של המסך עצמו, אז הוא חד בכל גודל ובכל הגדלה.
   - כל רצועה = שני "קצוות" (עקומות) שזזים לאט; הקווים נמתחים ביניהם. כשהקצוות מתחלפים — הרצועה מתפתלת.
   - home.js כותב ל-YU_WAVES.state: zoom (הצלילה בגלילה), מיקום העכבר, והאם הסצנה גלויה.
   - הציור רץ רק כשהפתיח על המסך; מי שביקש פחות תנועה מקבל ציור אחד קבוע.
   - אם המכשיר איטי (הציור לוקח הרבה זמן) — מורידים בהדרגה את מספר הקווים. */
(() => {
  const cv = document.querySelector(".hero-waves");
  if (!cv) return;
  const ctx = cv.getContext("2d", { alpha: true });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* enT — "עוצמת המוזיקה" שהדף מבקש (0..1). בדף המקצב product.js כותב אותה בזמן נגינה, מצורת הגל האמיתית של המקצב.
     en — העוצמה בפועל, שמתקרבת אליה ברכות. בעוצמה גבוהה הקווים מתנודדים חזק יותר ומאירים, וה-Y נדלק. 0 — כרגיל */
  const state = { zoom: 1, px: 0, py: 0, hot: 0, hidden: false, en: 0, enT: 0 };
  window.YU_WAVES = { state };

  /* שלוש רצועות. לכל רצועה שני קצוות; כל קצה = 4 נקודות שליטה [x,y] (0..1 ביחס לשטח, מותר לצאת מחוץ לו).
     נקודות האמצע של שני הקצוות "מתחלפות" — ככה הרצועה מתפתלת כמו סרט. a = כמה הנקודות נעות, s = שלושה צבעים לאורך הרצועה */
  const RIB = [
    { e: [[[-.12, .10], [.30, -.10], [.48, 1.02], [1.12, .66]], [[-.12, .42], [.22, .34], [.62, .70], [1.12, .95]]],
      a: .09, ph: 0,   sp: .21, s: ["#5d7bff", "#b86cff", "#ff5fa8"], al: .62 },
    { e: [[[1.12, .06], [.72, .58], [.30, -.08], [-.12, .52]], [[1.12, .34], [.78, .26], [.22, .30], [-.12, .84]]],
      a: .08, ph: 2.1, sp: .17, s: ["#4fd2ff", "#7f86ff", "#c08cff"], al: .5 },
    { e: [[[.12, 1.12], [.46, .52], [.86, 1.0], [1.12, .30]], [[.34, 1.12], [.56, .92], [.92, .62], [1.12, .58]]],
      a: .07, ph: 4.2, sp: .25, s: ["#ff4f9a", "#ff7cc4", "#b96bff"], al: .48 },
  ];
  const M = 96;                        /* נקודות לאורך כל קו */
  let N = 46;                          /* קווים בכל רצועה (יורד אוטומטית במכשיר איטי) */
  const GROUPS = 4;                    /* הקווים מצוירים בארבע קבוצות בבהירות שונה: הקצוות של הסרט בהירים יותר, כמו קיפול באור */
  let W = 0, H = 0, dpr = 1, grads = [];
  const A = new Float32Array(M * 2), B = new Float32Array(M * 2);

  function size() {
    const r = cv.getBoundingClientRect();
    /* חדות של מסך רטינה, אבל לא יותר מ-2, ולא יותר מ-4.5 מיליון פיקסלים */
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const max = 4.5e6, px = r.width * r.height * dpr * dpr;
    if (px > max) dpr *= Math.sqrt(max / px);
    W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    /* הצבע עובר לאורך הרצועה: מההתחלה שלה לסוף שלה (לא סתם משמאל לימין) */
    grads = RIB.map((rb) => {
      const p0 = rb.e[0][0], p3 = rb.e[0][3];
      const g = ctx.createLinearGradient(p0[0] * W, p0[1] * H, p3[0] * W, p3[1] * H);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(.18, rb.s[0]); g.addColorStop(.5, rb.s[1]); g.addColorStop(.82, rb.s[2]);
      g.addColorStop(1, "rgba(0,0,0,0)");
      return g;
    });
    buildLogo();
  }

  /* נקודות לאורך עקומה (ארבע נקודות שליטה). כל נקודת שליטה נעה לאט במעגל קטן משלה — הרצועה "נושמת" ומתפתלת */
  const W8 = [.9, 1.3, 1.1, .7];
  function edge(out, pts, amp, t, ph) {
    const q = [];
    for (let n = 0; n < 4; n++) {
      const k = n === 1 || n === 2 ? 1.6 : 1;           /* נקודות האמצע זזות יותר */
      q.push(pts[n][0] + amp * .6 * k * Math.cos(t * W8[n] + ph + n * 1.7), pts[n][1] + amp * k * Math.sin(t * W8[n] * 1.1 + ph + n * 2.3));
    }
    for (let i = 0; i < M; i++) {
      const u = i / (M - 1), v = 1 - u, b0 = v * v * v, b1 = 3 * v * v * u, b2 = 3 * v * u * u, b3 = u * u * u;
      out[i * 2] = b0 * q[0] + b1 * q[2] + b2 * q[4] + b3 * q[6];
      out[i * 2 + 1] = b0 * q[1] + b1 * q[3] + b2 * q[5] + b3 * q[7];
    }
  }

  /* הלוגו בתוך הגל: ה-Y של יוחנן (logo-shape.js) יושב במרכז, צף לאט וגדל יחד עם הצלילה.
     המילוי שלו מצויר לפני הקווים; הקווים מצוירים בשיטה "מאירה" (אור מתחבר לאור), ולכן כשהם עוברים מעל ה-Y
     הם נראים בהירים יותר — וה-Y "נבנה" מהקווים שזזים, בלי לצייר אותם פעמיים (ציור כפול הכביד פי 2). בסוף — קו מתאר דק. */
  const LG = window.YU_LOGO;
  let logo = null;
  function buildLogo() {
    if (!LG) return;
    /* גובה הלוגו: כ-שני שלישים מגובה הרקע, אבל לא רחב מחצי הרקע (בטלפון הרקע רחב מהמסך, וחצי ממנו ≈ רוחב המסך) */
    const lh = Math.min(H * .64, W * .5 / LG.r), lw = lh * LG.r;
    const ox = -lw / 2, oy = -lh / 2;                   /* מצוייר סביב 0,0 — ההזזה למקום בכל פריים */
    const p = new Path2D();
    for (const s of LG.p) {
      for (let i = 0; i < s.length; i += 2) { const x = ox + s[i] * lw, y = oy + s[i + 1] * lh; if (i) p.lineTo(x, y); else p.moveTo(x, y); }
      p.closePath();
    }
    const fill = ctx.createLinearGradient(0, oy, 0, oy + lh);
    fill.addColorStop(0, "rgba(86,250,255,.15)"); fill.addColorStop(.6, "rgba(110,140,255,.08)"); fill.addColorStop(1, "rgba(122,92,255,.03)");
    logo = { p, fill, lh };
  }
  /* איפה הלוגו בפריים הזה (ציפה איטית + נשימה קטנה + הצלילה) */
  const logoAt = (t, z, cx, cy) => {
    const fl = still ? 0 : Math.sin(t * .55) * 6 * dpr;
    const sc = z * (1 + (still ? 0 : Math.sin(t * .4) * .012));
    ctx.setTransform(sc, 0, 0, sc, cx, cy - H * .02 + fl);
    return sc;
  };
  function logoFill(t, z, cx, cy) {
    logoAt(t, z, cx, cy);
    ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    ctx.fillStyle = logo.fill; ctx.fill(logo.p);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function logoEdge(t, z, cx, cy) {
    const sc = logoAt(t, z, cx, cy);
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.min(1, .4 + state.en * .55);
    ctx.strokeStyle = "#56faff"; ctx.lineWidth = Math.max(1, dpr * .9) / sc;   /* קו מתאר דק בתכלת של המותג */
    ctx.stroke(logo.p);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  let t0 = performance.now(), slow = 0, frames = 0;
  function draw(now) {
    const t = still ? 2 : (now - t0) / 1000;
    /* עלייה מהירה (המכה) וירידה איטית יותר — כמו מד עוצמה */
    const en = state.en += (state.enT - state.en) * (state.enT > state.en ? .45 : .12);
    const z = state.zoom * (1 + en * .025), cx = W * .5, cy = H * .46;
    const mx = state.px * dpr, my = state.py * dpr, hot = state.hot, R = 150 * dpr, R2 = R * R, push = 46 * dpr * hot;
    ctx.clearRect(0, 0, W, H);
    if (logo) logoFill(t, z, cx, cy);
    ctx.globalCompositeOperation = "lighter";   /* איפה שקווים נחצים (או עוברים מעל הלוגו) — הם מאירים, כמו בסרטון */
    ctx.lineWidth = Math.max(1, dpr * .9);
    for (let r = 0; r < RIB.length; r++) {
      const rb = RIB[r], tt = t * rb.sp;
      edge(A, rb.e[0], rb.a * (1 + en * 1.3), tt, rb.ph); edge(B, rb.e[1], rb.a * (1 + en * 1.3), tt, rb.ph + .8);
      ctx.strokeStyle = grads[r];
      for (let g = 0; g < GROUPS; g++) {
      /* קבוצה g = כל קו רביעי; הבהירות לפי המרחק מאמצע הסרט (הקצוות בהירים יותר) */
      const mid = Math.abs(((g + .5) / GROUPS) * 2 - 1);
      const al = Math.min(1, rb.al * (.45 + .55 * mid) * (1 + en * .8));
      ctx.globalAlpha = al;
      ctx.beginPath();
      for (let k = g; k < N; k += GROUPS) {
        const f = k / (N - 1);
        for (let i = 0; i < M; i++) {
          const j = i * 2;
          let x = (A[j] + (B[j] - A[j]) * f) * W, y = (A[j + 1] + (B[j + 1] - A[j + 1]) * f) * H;
          x = cx + (x - cx) * z; y = cy + (y - cy) * z;          /* הצלילה */
          if (push) {                                            /* העכבר דוחף את הקווים בעדינות */
            const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
            if (d2 < R2 * 4) { const w = Math.exp(-d2 / R2) * push / Math.sqrt(d2 + 1); x += dx * w; y += dy * w; }
          }
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
      }
      ctx.stroke();
      }
    }
    if (logo) logoEdge(t, z, cx, cy);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    /* מכשיר איטי: אם 20 מתוך 40 הפריימים הראשונים לקחו יותר מ-9 אלפיות — פחות קווים */
    const cost = performance.now() - now;
    if (frames < 40) { frames++; if (cost > 9) slow++; if (frames === 40 && slow > 20 && N > 30) { N = 30; frames = 0; slow = 0; } }
  }

  size();
  new ResizeObserver(() => { size(); if (!job.live) draw(performance.now()); }).observe(cv);
  let onScreen = true;
  const job = { live: !still, write() { if (!onScreen || state.hidden) return; draw(performance.now()); } };
  draw(performance.now());
  if (still) return;
  YU_FRAME.add(job);
  new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (onScreen && !job.live) { job.live = true; YU_FRAME.wake(); }
    if (!onScreen) job.live = false;
  }).observe(cv.closest(".hero") || cv);
})();
