/* דף "ביטים" — אבן 1.
   1. בפתיח: העכבר דוחף בעדינות את קווי הגל (waves.js קורא את המיקום מ-YU_WAVES.state, כמו בדף הבית).
   2. הפעמון "עדכן אותי": באתר האמיתי הקוד של האתר מחבר אותו להתראות (המחלקה yu-rp-enable נשארה כמו במקור).
      כאן, בגרסת הבדיקה, אין את הקוד הזה — אז מציגים הודעה קצרה במקום שלא יקרה כלום. */
(() => {
  const hero = document.querySelector(".b-hero");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. העכבר והקווים: המיקום מתקרב לעכבר ברכות, בתוך הלולאה האחת */
  if (hero && mouse && !still) {
    let tx = 0, ty = 0, x = 0, y = 0, on = false, job = null;
    const loop = { live: true, write() {
      const st = window.YU_WAVES && window.YU_WAVES.state; if (!st) return;
      x += (tx - x) * .12; y += (ty - y) * .12;
      st.px = x; st.py = y; st.hot += ((on ? 1 : 0) - st.hot) * .1;
      if (!on && st.hot < .01) { st.hot = 0; YU_FRAME.remove(job); job = null; }
    } };
    hero.addEventListener("pointermove", (e) => {
      /* מיקום ביחס לשטח הציור (הוא קצת רחב מהפתיח) */
      const r = hero.querySelector(".hero-waves").getBoundingClientRect();
      tx = e.clientX - r.left; ty = e.clientY - r.top;
      if (!on) { on = true; if (!job) { x = tx; y = ty; job = YU_FRAME.add(loop); } }
    });
    hero.addEventListener("pointerleave", () => { on = false; });
  }

  /* 3. אבן 2 — רשימת המקצבים.
     הנתונים בדף (b-data). כל סינון/חיפוש/מיון בונה מחדש את הרשימה מיד, בלי לחכות לשרת.
     מציגים 24 בכל פעם; כשמגיעים לסוף, עוד 24 נוספים לבד (במקום "טען עוד").
     נגינה: נגן אחד לכל הדף — לוחצים על מקצב אחר, הקודם נעצר. (באבן 3 יתווסף פס נגינה צף.) */
  const box = document.getElementById("b-beats");
  const dataEl = document.getElementById("b-data");
  if (box && dataEl) {
    const ALL = JSON.parse(dataEl.textContent).map((x, k) => ({ ...x, k, low: (x.n + " " + x.f).toLowerCase() }));
    const BATCH = 24;
    const q = document.getElementById("b-q"), sort = document.getElementById("b-sort");
    const countEl = document.querySelector(".b-count"), empty = document.querySelector(".b-empty"), more = document.querySelector(".b-more");
    const emptyText = empty.querySelector("p"), favBtn = document.querySelector(".b-favs"), favNum = favBtn && favBtn.querySelector(".num");
    /* "המועדפים שלי": מסנן את הרשימה למקצבים השמורים בלבד */
    const setFav = (on) => { pick.fav = on; if (favBtn) favBtn.setAttribute("aria-pressed", String(on)); };
    const pick = { g: new Set(), f: new Set(), fav: false, tempo: 0 };      /* fav — רק המועדפים; tempo — הקצב שהוקש (tap.js), 0 = בלי */
    /* כמה רחוק המקצב מהקצב שהוקש. מי שמקיש בחצי קצב או בכפול (נפוץ מאוד) — עדיין מוצא: בודקים גם פי 2 וחצי */
    const TEMPO_NEAR = 6;
    /* התאמה בחצי או בכפול מקבלת "קנס" קטן, כדי שקצב זהה יופיע לפניה ברשימה */
    const tempoDist = (b) => !b || !pick.tempo ? 999 : Math.min(Math.abs(b - pick.tempo), Math.abs(b - pick.tempo * 2) + 2, Math.abs(b - pick.tempo / 2) + 2);
    let list = ALL, shown = 0;
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const nis = (n) => (Math.round(n * 100) / 100).toLocaleString("en-US") + " ₪";
    const I = {
      play: '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg>',
      folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 6.5h6l2 2h10v10H3z"/></svg>',
      dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19h14"/></svg>',
      /* סמל העגלה; כשהמקצב כבר בסל, CSS מחליף אותו בסימן ✓ */
      cart: '<svg class="i-cart" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg><svg class="i-in" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
      heart: (window.YU_FAV && YU_FAV.HEART) || "",               /* הלב של המועדפים (fav.js) */
    };
    /* דף המקצב: למקצב שנבנה לו דף חדש (h) — אותה כתובת /product/.../ אבל מתוך האתר הזה, לפי הקישור של הלוגו לדף הבית.
       כך זה עובד גם באתר האמיתי, גם במחשב וגם בקישור הבדיקה (שם האתר בתת-תיקייה). למקצב בלי דף חדש — הדף המקורי */
    const HOME = (document.querySelector(".yu-logo") || {}).href || location.origin + "/";
    const pageOf = (x) => { if (!x.h) return x.u; try { return new URL(new URL(x.u).pathname.replace(/^\//, ""), HOME).href; } catch { return x.u; } };
    /* הסל (cart.js) צריך לדעת שם ומחיר של כל מקצב */
    if (window.YU_CART) YU_CART.known(ALL);

    /* שורות הסינון: כל ז'אנר וכל תיקייה, עם מספר המקצבים בכל אחד */
    const chipsOf = (el, key, values) => {
      const counts = {}; ALL.forEach((x) => values(x).forEach((v) => (counts[v] = (counts[v] || 0) + 1)));
      el.innerHTML = Object.keys(counts).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
        .map((v) => `<button type="button" class="b-chip" data-key="${key}" data-v="${esc(v)}" aria-pressed="false"><bdi>${esc(v)}</bdi> <span class="num">${counts[v]}</span></button>`).join("");
    };
    chipsOf(document.getElementById("b-genres"), "g", (x) => x.g);
    chipsOf(document.getElementById("b-folders"), "f", (x) => (x.f ? [x.f] : []));

    const card = (x, i) => `<article class="card b-beat" data-still data-i="${x.i}" style="--k:${i}${x.b ? `;--bpm:${x.b}` : ""}">
        <div class="b-beat-top">
          <button type="button" class="b-play" aria-pressed="false" aria-label="נגינה: ${esc(x.n)}">${I.play}</button>
          <div class="b-beat-id">
            <h3 class="b-beat-name"><a href="${esc(pageOf(x))}"><bdi>${esc(x.n)}</bdi></a></h3>
            ${x.f ? `<span class="b-beat-folder">${I.folder}<bdi>${esc(x.f)}</bdi></span>` : ""}
          </div>
          <span class="eq b-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        </div>
        <dl class="b-beat-meta">
          <div><dt>ז'אנר</dt><dd><bdi>${x.g.length ? esc(x.g.join(" · ")) : "—"}</bdi></dd></div>
          <div><dt>BPM</dt><dd class="num">${x.b || "—"}${x.b ? '<i class="b-pulse" aria-hidden="true"></i>' : ""}</dd></div>
          <div><dt>מחיר</dt><dd><b class="num">${nis(x.p)}</b><small>לפני מע"מ · <span class="num">${nis(x.t)}</span> כולל</small></dd></div>
        </dl>
        <div class="b-beat-foot">
          <button type="button" class="b-fav" data-fav="${x.i}" data-name="${esc(x.n)}" aria-pressed="false" aria-label="שמירה במועדפים: ${esc(x.n)}">${I.heart}</button>
          <a class="b-dl" href="${esc(x.a)}" download target="_blank" rel="noopener" aria-label="הורדת קובץ ההאזנה של ${esc(x.n)}">${I.dl}</a>
          ${window.YU_SET && x.f ? YU_SET.button(x) : ""}
          <button type="button" class="btn btn-main b-buy" data-add="${x.i}" data-url="${esc(x.u)}">${I.cart}<span class="lbl">הוספה לסל</span></button>
        </div>
      </article>`;

    /* מוסיפים עוד קבוצה: נבנית בצד, מקבלת את אפקטי העכבר (motion.js), ורק אז נכנסת לדף.
       anim — אנימציית כניסה, רק לקבוצה הראשונה (שרואים). */
    const renderMore = (anim) => {
      if (shown >= list.length) { more.hidden = true; return; }
      const tmp = document.createElement("div");
      tmp.innerHTML = list.slice(shown, shown + BATCH).map((x, i) => card(x, i)).join("");
      if (window.YU_MOTION) YU_MOTION.init(tmp);
      if (window.YU_CART) YU_CART.mark(tmp);                  /* מקצבים שכבר בסל — "בסל" */
      if (window.YU_FAV) YU_FAV.mark(tmp);                    /* ומקצבים שמורים — לב מלא */
      if (window.YU_SET) YU_SET.mark(tmp);                    /* ומקצבים שבסט האישי (set.js) */
      tmp.querySelectorAll(".b-beat").forEach((el) => { if (anim) el.classList.add("b-anim"); if (+el.dataset.i === nowId) mark(el, true); });
      box.append(...tmp.children);
      shown += BATCH;
      more.hidden = shown >= list.length;
    };
    /* את שאר הקבוצות מוסיפים ברגעים שהמחשב פנוי ולא באמצע גלילה: הוספה של 24 כרטיסים בזמן גלילה הכפילה את העבודה
       בכל פריים (במחשב איטי 34 אלפיות במקום 17). כך עד שמגיעים לסוף — הכרטיסים כבר שם. */
    let fillToken = 0;
    const idle = window.requestIdleCallback || ((f) => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
    const fill = (token) => idle((d) => {
      if (token !== fillToken || shown >= list.length) return;
      if (frameBusy()) return fill(token);                    /* באמצע גלילה — מחכים */
      renderMore(false); fill(token);
    }, { timeout: 1500 });
    let lastScrollAt = 0;
    addEventListener("scroll", () => { lastScrollAt = performance.now(); }, { passive: true });
    const frameBusy = () => performance.now() - lastScrollAt < 200;
    const apply = () => {
      const s = q.value.trim().toLowerCase();
      list = ALL.filter((x) => (!s || x.low.includes(s))
        && (!pick.g.size || x.g.some((g) => pick.g.has(g)))
        && (!pick.f.size || pick.f.has(x.f))
        && (!pick.fav || (window.YU_FAV && YU_FAV.has(x.i)))
        && (!pick.tempo || tempoDist(x.b) <= TEMPO_NEAR));
      const o = sort.value;
      /* לפי קצב שהוקש: הקרובים ביותר ראשונים (אלא אם נבחר מיון אחר) */
      if (pick.tempo && !o) list = [...list].sort((a, b) => tempoDist(a.b) - tempoDist(b.b) || a.k - b.k);
      else if (o === "bpm-up") list = [...list].sort((a, b) => (a.b || 999) - (b.b || 999) || a.k - b.k);
      else if (o === "bpm-down") list = [...list].sort((a, b) => (b.b || 0) - (a.b || 0) || a.k - b.k);
      else if (o === "name") list = [...list].sort((a, b) => a.n.localeCompare(b.n, "en", { numeric: true }));
      box.textContent = ""; shown = 0;
      countEl.textContent = list.length === ALL.length ? `${ALL.length} מקצבים` : `${list.length} מתוך ${ALL.length}`;
      empty.hidden = list.length > 0;
      /* כשמציגים רק מועדפים ועוד אין כאלה — הסבר איך שומרים, במקום "לא נמצאו" */
      emptyText.textContent = pick.fav && !(window.YU_FAV && YU_FAV.count) && !s && !pick.g.size && !pick.f.size
        ? "עוד לא שמרת מקצבים. לחיצה על הלב בכרטיס של מקצב שומרת אותו כאן."
        : pick.tempo ? `לא נמצא מקצב קרוב לקצב ${pick.tempo} BPM${s || pick.g.size || pick.f.size || pick.fav ? " עם הסינון הזה" : ""}. אפשר להקיש שוב.`
        : "לא נמצאו מקצבים שמתאימים לסינון.";
      renderMore(true);
      fill(++fillToken);
      /* אם כבר גללנו לתוך הרשימה (הסרגל צמוד למעלה) — מחזירים את תחילת התוצאות אל מתחת לסרגל, במקום שהדף "יקפוץ" */
      /* לפי המקום הקבוע של הסרגל (top שלו + הגובה), לא לפי איפה שהוא עכשיו: כשהרשימה מתקצרת הוא נדחף זמנית למעלה עם סוף הפרק */
      const cs = getComputedStyle(tools);
      if (cs.position === "sticky") {
        const under = parseFloat(cs.top) + tools.offsetHeight, top = box.getBoundingClientRect().top;
        if (top < under) scrollTo({ top: scrollY + top - under - 16 });
      }
    };
    const tools = document.querySelector(".b-tools");
    let typing = 0;
    q.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(apply, 120); });
    sort.addEventListener("change", apply);
    document.querySelector(".b-tools").addEventListener("click", (e) => {
      const c = e.target.closest(".b-chip"); if (!c) return;
      const set = pick[c.dataset.key], v = c.dataset.v, on = !set.has(v);
      on ? set.add(v) : set.delete(v);
      c.setAttribute("aria-pressed", on);
      apply();
    });
    document.querySelector(".b-clear").addEventListener("click", () => {
      pick.g.clear(); pick.f.clear(); q.value = ""; sort.value = ""; setFav(false);
      if (pick.tempo) { pick.tempo = 0; document.dispatchEvent(new CustomEvent("yu:tempo-cleared")); }
      document.querySelectorAll(".b-chip[aria-pressed=true]").forEach((c) => c.setAttribute("aria-pressed", "false"));
      apply();
    });
    /* המועדפים: הכפתור בשורת הסינון, והמספר עליו מתעדכן עם כל לב */
    if (favBtn) favBtn.addEventListener("click", () => { setFav(!pick.fav); apply(); });
    const favCount = () => { if (favNum) favNum.textContent = window.YU_FAV ? YU_FAV.count : 0; };
    if (window.YU_FAV) YU_FAV.onChange(favCount);
    favCount();
    /* אבן 5 — הסימולטור (sim.js) צריך את רשימת התיקיות, ולחיצה על תיקייה במסך מסננת את הרשימה לפיה ויורדת אליה */
    window.YU_BEATS = {
      folders: [...new Set(ALL.map((x) => x.f).filter(Boolean))].sort((a, b) => a.localeCompare(b, "en", { numeric: true })),
      showFolder(f) {
        pick.g.clear(); pick.f.clear(); pick.f.add(f); q.value = ""; setFav(false);
        let chip = null;
        document.querySelectorAll(".b-chip").forEach((c) => { const on = c.dataset.key === "f" && c.dataset.v === f; c.setAttribute("aria-pressed", on); if (on) chip = c; });
        apply();
        /* בטלפון שורת התיקיות נגללת הצידה — מביאים לעין את התיקייה שנבחרה */
        if (chip) { const row = chip.parentElement; row.scrollLeft += chip.getBoundingClientRect().left + chip.offsetWidth / 2 - (row.getBoundingClientRect().left + row.clientWidth / 2); }
        document.getElementById("rhythms").scrollIntoView({ behavior: still ? "auto" : "smooth" });
      },
      /* הלב בסרגל העליון (fav.js): רק המועדפים, בלי שאר הסינונים, ויורדים לרשימה */
      showFavs() {
        pick.g.clear(); pick.f.clear(); q.value = ""; setFav(true);
        document.querySelectorAll(".b-chip[aria-pressed=true]").forEach((c) => c.setAttribute("aria-pressed", "false"));
        apply();
        document.getElementById("rhythms").scrollIntoView({ behavior: still ? "auto" : "smooth" });
      },
    };
    /* גיבוי: אם הגענו לסוף לפני שההוספה השקטה הספיקה — מוסיפים מיד */
    new IntersectionObserver(([e]) => { if (e.isIntersecting) renderMore(false); }, { rootMargin: "500px 0px" }).observe(more);

    /* 4. אבן 3 — נגינה והנגן הצף.
       נגן אחד לכל הדף. כשמתחילים לנגן, פס עולה מלמטה: הקודם / נגינה / הבא, פס התקדמות שאפשר לקפוץ בו, זמן, לרכישה וסגירה.
       בסוף מקצב — עוברים לבא אחריו ברשימה כפי שהיא עכשיו (אחרי סינון ומיון).
       בטלפון: שליטה ממסך הנעילה ומהאוזניות (Media Session).
       פס ההתקדמות זז בלולאה האחת (YU_FRAME) רק בזמן נגינה, בהזזה בלבד (scaleX). */
    const audio = new Audio(); audio.preload = "none";
    const P = document.getElementById("b-player");
    const $p = (s) => P.querySelector(s);
    const bar = $p(".bp-bar"), fillEl = $p(".bp-fill"), tgl = $p(".bp-toggle");
    let nowId = null, seeking = false;
    const byId = (id) => ALL.find((y) => y.i === id);
    const cardOf = (id) => box.querySelector(`.b-beat[data-i="${id}"]`);
    const mark = (el, on) => {
      el.classList.toggle("playing", on);
      const b = el.querySelector(".b-play"); b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", (on ? "עצירה: " : "נגינה: ") + el.querySelector(".b-beat-name").textContent.trim());
    };
    const t = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
    /* Y מסתובב בכפתורים (בכרטיס ובפס) מהלחיצה ועד שהשמע באמת מתחיל. העיצוב ב-base.css (.yu-loading):
       רק אחרי רבע שנייה, כך שמקצב שמתחיל מהר לא מהבהב */
    let unbusy = () => {};
    const busy = (btns) => {
      unbusy();
      btns = btns.filter(Boolean);
      btns.forEach((b) => b.classList.add("yu-loading"));
      const evs = ["playing", "pause", "error", "emptied"];
      const done = () => { btns.forEach((b) => b.classList.remove("yu-loading")); evs.forEach((ev) => audio.removeEventListener(ev, done)); clearTimeout(tm); unbusy = () => {}; };
      evs.forEach((ev) => audio.addEventListener(ev, done));
      const tm = setTimeout(done, 15000);
      unbusy = done;
    };
    const showBar = () => {
      if (!P.hidden) return;
      P.hidden = false; document.body.classList.add("has-player");
      requestAnimationFrame(() => requestAnimationFrame(() => P.classList.add("on")));
    };
    /* מצב נגינה/השהיה: מסמנים את הכרטיס, הכפתור בפס, ופס התדרים */
    const sync = () => {
      const on = nowId != null && !audio.paused;
      P.classList.toggle("playing", on);
      tgl.setAttribute("aria-label", on ? "השהיה" : "נגינה");
      box.querySelectorAll(".b-beat.playing").forEach((c) => { if (+c.dataset.i !== nowId || !on) mark(c, false); });
      if (on) { const c = cardOf(nowId); if (c && !c.classList.contains("playing")) mark(c, true); }
      if (on && !job) job = YU_FRAME.add(prog);
    };
    /* ההתקדמות: בכל פריים בזמן נגינה; כשעוצרים — פעם אחרונה ונחים */
    let job = null, lastCur = -1;
    const prog = { live: true, write() {
      const d = audio.duration || 0, c = audio.currentTime || 0, r = d ? c / d : 0;
      if (!seeking) fillEl.style.transform = `scaleX(${r.toFixed(4)})`;
      const sec = Math.floor(c);
      if (sec !== lastCur) { lastCur = sec; $p(".bp-cur").textContent = t(c); bar.setAttribute("aria-valuenow", Math.round(r * 100)); bar.setAttribute("aria-valuetext", t(c)); }
      if (audio.paused) { YU_FRAME.remove(job); job = null; }
    } };
    const play = (id) => {
      const x = byId(id); if (!x) return;
      if (nowId === id) { audio.paused ? audio.play().catch(() => {}) : audio.pause(); return; }
      nowId = id; audio.src = x.a; lastCur = -1;
      fillEl.style.transform = "scaleX(0)"; $p(".bp-cur").textContent = "0:00"; $p(".bp-dur").textContent = "0:00";
      $p(".bp-name bdi").textContent = x.n;
      $p(".bp-sub bdi").textContent = [x.f, x.g.join(" · "), x.b ? x.b + " BPM" : ""].filter(Boolean).join(" · ");
      const buy = $p(".bp-buy"); buy.dataset.add = x.i; buy.dataset.url = x.u;
      if (window.YU_CART) YU_CART.mark(P);
      const fav = $p(".bp-fav"); if (fav) { fav.dataset.fav = x.i; fav.dataset.name = x.n; if (window.YU_FAV) YU_FAV.mark(P); }
      showBar();
      busy([cardOf(id) && cardOf(id).querySelector(".b-play"), tgl]);
      audio.play().catch(() => { unbusy(); sync(); });
      sync();
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({ title: x.n, artist: "יוחנן אורי", album: x.f || "ביטים",
          artwork: [{ src: new URL((document.querySelector(".yu-logo img") || {}).getAttribute?.("src") || "/assets/img/logo.svg", location.href).href, sizes: "512x512" }] });
      }
    };
    /* הבא / הקודם — לפי הרשימה כפי שהיא עכשיו (אחרי סינון ומיון). אם המקצב שמתנגן כבר לא ברשימה — מתחילים ממנה */
    const step = (dir) => {
      if (!list.length) return;
      const k = list.findIndex((x) => x.i === nowId);
      const n = k < 0 ? (dir > 0 ? 0 : list.length - 1) : (k + dir + list.length) % list.length;
      /* ודא שהכרטיס הבא כבר בדף (אם הרשימה עוד נבנית) */
      while (shown <= n && shown < list.length) renderMore(false);
      play(list[n].i);
    };
    const close = () => {
      audio.pause(); nowId = null; sync();
      P.classList.remove("on"); document.body.classList.remove("has-player");
      setTimeout(() => { if (nowId == null) P.hidden = true; }, 450);
    };

    box.addEventListener("click", (e) => { const b = e.target.closest(".b-play"); if (b) play(+b.closest(".b-beat").dataset.i); });
    tgl.addEventListener("click", () => { if (nowId != null) play(nowId); });
    $p(".bp-next").addEventListener("click", () => step(1));
    $p(".bp-prev").addEventListener("click", () => { if (audio.currentTime > 3) audio.currentTime = 0; else step(-1); });
    $p(".bp-close").addEventListener("click", close);
    ["play", "pause"].forEach((ev) => audio.addEventListener(ev, sync));
    audio.addEventListener("loadedmetadata", () => { $p(".bp-dur").textContent = t(audio.duration); });
    audio.addEventListener("ended", () => step(1));
    audio.addEventListener("error", () => { if (nowId != null) { P.classList.add("err"); setTimeout(() => P.classList.remove("err"), 2500); sync(); } });

    /* קפיצה בפס: לחיצה או גרירה (הפס משמאל לימין). בזמן גרירה הפס זז עם האצבע, והקפיצה עצמה בשחרור */
    const ratioAt = (e) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    bar.addEventListener("pointerdown", (e) => {
      if (!audio.duration) return;
      seeking = true; bar.setPointerCapture(e.pointerId); bar.classList.add("drag");
      fillEl.style.transform = `scaleX(${ratioAt(e)})`;
    });
    bar.addEventListener("pointermove", (e) => { if (seeking) fillEl.style.transform = `scaleX(${ratioAt(e)})`; });
    const endSeek = (e) => { if (!seeking) return; seeking = false; bar.classList.remove("drag"); audio.currentTime = ratioAt(e) * audio.duration; if (!job) job = YU_FRAME.add(prog); };
    bar.addEventListener("pointerup", endSeek); bar.addEventListener("pointercancel", () => { seeking = false; bar.classList.remove("drag"); });
    bar.addEventListener("keydown", (e) => {
      if (!audio.duration) return;
      const d = { ArrowRight: 5, ArrowLeft: -5, ArrowUp: 5, ArrowDown: -5, Home: -1e9, End: 1e9 }[e.key];
      if (d == null) return; e.preventDefault();
      audio.currentTime = Math.min(audio.duration - .2, Math.max(0, audio.currentTime + d)); if (!job) job = YU_FRAME.add(prog);
    });
    if ("mediaSession" in navigator) {
      const ms = navigator.mediaSession;
      ms.setActionHandler("play", () => audio.play().catch(() => {}));
      ms.setActionHandler("pause", () => audio.pause());
      ms.setActionHandler("nexttrack", () => step(1));
      ms.setActionHandler("previoustrack", () => step(-1));
    }
    /* מצטרף למה שהוגדר למעלה בשביל הסימולטור (folders, showFolder). "now" — תמיד המקצב שמתנגן ברגע זה */
    Object.assign(window.YU_BEATS, { all: ALL, audio, apply, play, step, close,
      /* "הקש את הקצב" (tap.js): קצב → הרשימה מסוננת וממוינת לפי הקרבה אליו; 0 — מבטל. מחזיר כמה נמצאו */
      setTempo(bpm) { pick.tempo = Math.round(bpm) || 0; apply(); return list.length; },
      get tempo() { return pick.tempo; },
    });
    Object.defineProperty(window.YU_BEATS, "now", { get: () => nowId });

    apply();
    /* הגעה מדף של מקצב: #favs — רק המועדפים (הלב בסרגל), #folder=שם — התיקייה (פירורי הלחם) */
    const byHash = () => {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h === "favs") YU_BEATS.showFavs();
      else if (h.startsWith("folder=") && YU_BEATS.folders.includes(h.slice(7))) YU_BEATS.showFolder(h.slice(7));
    };
    byHash();
    addEventListener("hashchange", byHash);
  }

  /* 2. הפעמון בגרסת הבדיקה */
  const bell = document.querySelector(".b-notify"), toast = document.querySelector(".b-toast");
  if (bell && toast) bell.addEventListener("click", () => {
    if (window.YU_RP || bell.dataset.bound) return;          /* באתר האמיתי — הקוד של האתר מטפל */
    toast.textContent = "גרסת בדיקה: ההרשמה להתראות תעבוד באתר עצמו.";
    toast.classList.add("on");
    clearTimeout(toast._t); toast._t = setTimeout(() => toast.classList.remove("on"), 3200);
  });
})();
