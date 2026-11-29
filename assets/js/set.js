/* הסט האישי — תוכנית-מחוץ-לקופסה.md, אבן 2. בדף "ביטים" ובדפי המקצבים.
   - בכל כרטיס כפתור "לסט" ([data-set]). לחיצה מוסיפה או מוציאה את המקצב מהסט.
   - ברגע שיש בסט מקצב אחד, בפינה מופיע "הסט שלי" עם עיגול שמתמלא עד 2,000 ₪ לפני מע"מ —
     "הרכבת סט אישי מ-2,000 ש"ח ומעלה בלבד (כ-10 מקצבים לפחות)", מילה במילה מהעובדות שבדף.
   - לחיצה פותחת את הרשימה: הסרה, הסכום, וכפתורים: שליחה ליוחנן בוואטסאפ (הודעה מוכנה — שום דבר לא נשלח לבד),
     הוספת כל הסט לסל (cart.js), וניקוי.
   - הסט נשמר במכשיר (localStorage) — נוחות בלבד. אם האחסון חסום, הסט פשוט חי עד שסוגרים את הלשונית. */
(() => {
  const MIN = 2000;                                     /* לפני מע"מ */
  const WA = "972508820300";                            /* הוואטסאפ של יוחנן — אותו מספר כמו בכפתורים באתר */
  const KEY = "yuSet";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const nis = (n) => (Math.round(n * 100) / 100).toLocaleString("en-US") + " ₪";

  /* הסט: רשימה לפי סדר ההוספה. כל פריט: i מספר, n שם, f תיקייה, p לפני מע"מ, t כולל, u דף המוצר */
  let items = [];
  try { items = JSON.parse(localStorage.getItem(KEY) || "[]").filter((x) => x && x.i); } catch { items = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {} };
  const has = (id) => items.some((x) => String(x.i) === String(id));
  const sum = (k) => items.reduce((a, x) => a + (+x[k] || 0), 0);

  /* הכפתור בכרטיס. אותו סימן כמו בכפתורים שנבנים מראש בדפי המקצבים (tools/beat-pages.js — SET_ICON) */
  const ICON = '<svg class="i-set" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h12M4 12h9M4 16h6"/><path d="M18 13v6M15 16h6"/></svg><svg class="i-set-in" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h12M4 12h9M4 16h5"/><path d="m14 16.5 2.2 2.2L21 14"/></svg>';
  const button = (x) => `<button type="button" class="b-setb" data-set="${x.i}" data-name="${esc(x.n)}" data-folder="${esc(x.f || "")}" data-net="${x.p}" data-total="${x.t}" data-url="${esc(x.u)}" aria-pressed="false" aria-label="הוספה לסט האישי: ${esc(x.n)}">${ICON}</button>`;
  const markBtn = (b) => {
    const on = has(b.dataset.set);
    if (b._on === on) return; b._on = on;
    b.classList.toggle("in-set", on); b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", (on ? "הוצאה מהסט האישי: " : "הוספה לסט האישי: ") + (b.dataset.name || ""));
  };
  const mark = (root) => (root || document).querySelectorAll("[data-set]").forEach(markBtn);

  /* ===== "הסט שלי": הכפתור בפינה והרשימה ===== */
  const box = document.createElement("div");
  box.className = "ys"; box.hidden = true;
  box.innerHTML = `
    <div class="ys-panel" id="ys-panel" role="dialog" aria-label="הסט האישי שלי" hidden>
      <div class="ys-head"><b>הסט האישי שלי</b><button type="button" class="ys-x" aria-label="סגירה"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></div>
      <p class="ys-rule">הרכבת סט אישי מ-<span class="num">2,000</span> ש"ח ומעלה בלבד (כ-<span class="num">10</span> מקצבים לפחות)</p>
      <div class="ys-meter" aria-hidden="true"><span class="ys-fill"></span></div>
      <p class="ys-state" role="status" aria-live="polite"></p>
      <ol class="ys-list"></ol>
      <div class="ys-sum"><span>סה"כ לפני מע"מ</span><b class="num ys-net"></b><span>כולל מע"מ</span><span class="num ys-tot"></span></div>
      <div class="ys-act">
        <a class="btn btn-main ys-wa" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a9 9 0 0 1-13 8L3 21l1.5-5A9 9 0 1 1 21 11.5Z"/><path d="M8.5 8.5c.3 3 2.6 5.6 6 6.2l1.2-1.4-2-1-1 .8a5 5 0 0 1-2.6-2.6l.8-1-1-2z"/></svg>שליחה ליוחנן בוואטסאפ</a>
        <button type="button" class="btn btn-ghost ys-cart">הוספת כל הסט לסל</button>
        <button type="button" class="ys-clear">ניקוי הסט</button>
      </div>
    </div>
    <button type="button" class="ys-pill" aria-expanded="false" aria-controls="ys-panel">
      <span class="ys-ring" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="ys-ring-bg"/><circle cx="20" cy="20" r="17" class="ys-ring-fg" pathLength="100"/></svg><b class="ys-count num">0</b></span>
      <span class="ys-pill-t"><b>הסט שלי</b><small class="num ys-pill-sum"></small></span>
    </button>`;
  document.body.append(box);
  const $ = (s) => box.querySelector(s);
  const panel = $(".ys-panel"), pill = $(".ys-pill");

  const message = () => {
    const lines = items.map((x, k) => `${k + 1}. ${x.n}${x.f ? ` (${x.f})` : ""}`);
    return `שלום יוחנן, אני רוצה להרכיב סט אישי:\n${lines.join("\n")}\n\nסה"כ ${items.length} מקצבים · ${nis(sum("p"))} לפני מע"מ (${nis(sum("t"))} כולל)`;
  };
  let wasFull = sum("p") >= MIN;
  const paint = () => {
    mark();
    const n = items.length, net = sum("p"), ratio = Math.min(1, net / MIN), full = net >= MIN;
    box.hidden = !n;
    if (!n && !panel.hidden) toggle(false);
    $(".ys-count").textContent = n;
    $(".ys-pill-sum").textContent = full ? `${nis(net)} ✓` : `${nis(net)} מתוך ${nis(MIN)}`;
    pill.setAttribute("aria-label", `הסט שלי: ${n} מקצבים, ${nis(net)} לפני מע"מ`);
    box.style.setProperty("--p", ratio.toFixed(3));
    box.classList.toggle("full", full);
    $(".ys-state").textContent = full ? `הגעת לסכום! ${n} מקצבים. אפשר לשלוח ליוחנן.`
      : `עוד ${nis(MIN - net)} כדי להגיע לסט אישי${n ? ` (בערך עוד ${Math.max(1, Math.ceil((MIN - net) / (net / n || 200)))} מקצבים)` : ""}.`;
    $(".ys-list").innerHTML = items.map((x) => `<li><a href="${esc(x.u)}"><bdi>${esc(x.n)}</bdi></a>${x.f ? `<small><bdi>${esc(x.f)}</bdi></small>` : ""}<span class="num">${nis(x.p)}</span><button type="button" class="ys-rm" data-id="${esc(x.i)}" aria-label="הוצאה מהסט: ${esc(x.n)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button></li>`).join("");
    $(".ys-net").textContent = nis(net); $(".ys-tot").textContent = nis(sum("t"));
    $(".ys-wa").href = `https://wa.me/${WA}?text=${encodeURIComponent(message())}`;
    /* רגע ההגעה ל-2,000: הכפתור בפינה "חוגג" פעם אחת */
    if (full && !wasFull && !still) pill.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 520, easing: "cubic-bezier(.3,1.6,.5,1)" });
    wasFull = full;
  };
  const toggleItem = (b) => {
    const id = b.dataset.set;
    if (has(id)) items = items.filter((x) => String(x.i) !== String(id));
    else {
      items.push({ i: id, n: b.dataset.name, f: b.dataset.folder, p: +b.dataset.net, t: +b.dataset.total, u: b.dataset.url });
      if (!still) pill.animate([{ transform: "translateY(0)" }, { transform: "translateY(-6px)" }, { transform: "translateY(0)" }], { duration: 360, easing: "ease-out" });
    }
    save(); paint();
  };
  function toggle(on) {
    panel.hidden = !on; pill.setAttribute("aria-expanded", String(on)); box.classList.toggle("open", on);
    if (on) $(".ys-x").focus();
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-set]");
    if (b) { e.preventDefault(); toggleItem(b); }
  });
  pill.addEventListener("click", () => toggle(panel.hidden));
  $(".ys-x").addEventListener("click", () => { toggle(false); pill.focus(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { toggle(false); pill.focus(); } });
  document.addEventListener("pointerdown", (e) => { if (!panel.hidden && !box.contains(e.target)) toggle(false); });
  $(".ys-list").addEventListener("click", (e) => {
    const r = e.target.closest(".ys-rm"); if (!r) return;
    items = items.filter((x) => String(x.i) !== String(r.dataset.id)); save(); paint();
  });
  $(".ys-clear").addEventListener("click", () => { items = []; save(); paint(); });
  /* כל הסט לסל: דרך הסל הקיים (cart.js) — מקצב שכבר בסל מדלגים עליו */
  $(".ys-cart").addEventListener("click", async () => {
    if (!window.YU_CART) return;
    YU_CART.known(items.map((x) => ({ i: x.i, n: x.n, f: x.f, p: x.p, t: x.t, u: x.u })));
    for (const x of items) if (!YU_CART.has(x.i)) await YU_CART.add(x.i);
    $(".ys-state").textContent = "כל הסט בסל.";
  });
  /* הסט השתנה בלשונית אחרת — מעדכנים גם כאן */
  addEventListener("storage", (e) => { if (e.key !== KEY) return; try { items = JSON.parse(e.newValue || "[]"); } catch { items = []; } paint(); });

  window.YU_SET = { button, mark, has, get items() { return items.slice(); }, open: () => toggle(true), close: () => toggle(false), MIN };
  paint();
})();
