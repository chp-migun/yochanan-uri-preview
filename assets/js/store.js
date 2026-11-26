/* דף החנות.
   1. תמונות: התמונות המקוריות של המוצרים נמשכות מאתר של ספק, שהיום לא נטען (תעודת אבטחה שבורה).
      בודקים קודם תמונה אחת; רק אם היא נטענת מבקשים את כולן. אחרת נשאר הכרטיס המעוצב עם שם הדגם,
      בלי 24 שגיאות בכל טעינה. ברגע שהספק יתקן — התמונות יופיעו מעצמן.
   2. סינון לפי קטגוריה וחיפוש, עם "גלולה" שמחליקה לכפתור הנבחר.
   3. חלונית מוצר בלי מעבר דף. הכתובת מתעדכנת (?yu_product=...) כמו באתר היום, כך שאפשר לשתף קישור למוצר,
      וכפתור "אחורה" סוגר את החלונית. */
(() => {
  const data = JSON.parse(document.getElementById("s-data").textContent);
  const byId = Object.fromEntries(data.map((p) => [p.id, p]));
  const grid = document.getElementById("s-grid");
  const cards = [...grid.querySelectorAll(".p-card")];
  const root = document.documentElement;

  /* 1. תמונות */
  const imgs = [...document.querySelectorAll(".p-photo img[data-src]")];
  const showAll = () => imgs.forEach((im) => {
    im.addEventListener("load", () => im.parentElement.classList.add("has-img"), { once: true });
    im.src = im.dataset.src;
  });
  /* הבדיקה מתחילה רק אחרי שהדף נטען: כשהאתר של הספק חסום, הבקשה יכולה להיתקע בלי תשובה,
     ואם היא מתחילה מוקדם הדפדפן מחכה לה ו"טוען" את הדף בלי סוף */
  const probeImages = () => {
    const probe = new Image();
    probe.onload = showAll;
    probe.src = imgs[0].dataset.src;
  };
  if (imgs.length) {
    if (document.readyState === "complete") setTimeout(probeImages, 300);
    else addEventListener("load", () => setTimeout(probeImages, 300), { once: true });
  }

  /* 2. סינון וחיפוש */
  const chips = [...document.querySelectorAll(".s-chip")], ind = document.querySelector(".s-chip-ind");
  const search = document.getElementById("s-search"), count = document.getElementById("s-count"), empty = document.getElementById("s-empty");
  let cat = "";
  const placeInd = () => {
    const c = chips.find((x) => x.getAttribute("aria-pressed") === "true");
    if (c && ind) ind.style.transform = `translateX(${c.offsetLeft}px) scaleX(${(c.offsetWidth / 100).toFixed(4)})`;
  };
  const norm = (s) => s.toLocaleLowerCase("he").replace(/[׳'"״\-–—]/g, "").replace(/\s+/g, " ");
  function apply() {
    const q = norm(search.value.trim());
    let n = 0;
    cards.forEach((c) => {
      const p = byId[c.dataset.id];
      const hit = (!cat || p.cat === cat) && (!q || norm(p.name + " " + p.desc + " " + p.cat).includes(q));
      c.hidden = !hit;
      if (hit) c.style.setProperty("--n", Math.min(n++, 12));
    });
    count.textContent = n; empty.hidden = n > 0;
    /* מפעילים מחדש את אנימציית הכניסה של הכרטיסים */
    grid.classList.remove("swap"); requestAnimationFrame(() => requestAnimationFrame(() => grid.classList.add("swap")));
  }
  chips.forEach((b) => b.addEventListener("click", () => {
    cat = b.dataset.cat;
    chips.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    placeInd(); apply();
  }));
  let t; search.addEventListener("input", () => { clearTimeout(t); t = setTimeout(apply, 120); });
  addEventListener("resize", placeInd);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(placeInd);
  placeInd();

  /* 3. חלונית מוצר */
  const dlg = document.getElementById("p-panel");
  const $ = (s) => dlg.querySelector(s);
  const ICONS = {
    bag: '<path d="M4 8h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    stand: '<path d="M4 20 20 6M4 6l16 14M3 9h18"/>',
    pedal: '<path d="M6 20h12l-2-14H8z"/><path d="M9 10h6"/>',
    cable: '<path d="M4 18c4 0 4-12 8-12s4 12 8 12"/><circle cx="4" cy="18" r="1.5"/><circle cx="20" cy="18" r="1.5"/>',
  };
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  let pushed = false, current = null;

  function fill(p) {
    const ph = p.label ? `<strong class="num">${esc(p.label)}</strong>${p.sub ? `<small>${esc(p.sub)}</small>` : ""}`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[p.icon] || ICONS.bag}</svg>`;
    /* אם התמונות נטענו בדף, מציגים גם כאן את התמונה המקורית */
    const ok = imgs.some((im) => im.parentElement.classList.contains("has-img"));
    $(".pp-visual").innerHTML = `<span class="p-photo big${ok && p.img ? " has-img" : ""}"><span class="p-ph" aria-hidden="true">${ph}</span>${ok && p.img ? `<img src="${esc(p.img)}" alt="${esc(p.name)}">` : ""}</span>`;
    $(".pp-cat").textContent = p.cat;
    $("#pp-name").textContent = p.name;
    $(".pp-price").textContent = p.price;
    $(".pp-desc").innerHTML = (p.long.length ? p.long : [p.desc]).map((x) => `<p>${esc(x)}</p>`).join("");
    const buy = $(".pp-buy");
    if (p.buy) { buy.href = p.buy; buy.hidden = false; } else buy.hidden = true;
  }
  function open(id, push = true) {
    const p = byId[id]; if (!p) return;
    current = id; fill(p);
    if (!dlg.open) dlg.showModal();
    root.classList.add("panel-open");
    $(".pp-in").scrollTop = 0;
    requestAnimationFrame(() => requestAnimationFrame(() => dlg.classList.add("open")));
    if (push) { history.pushState({ yuProduct: id }, "", "?yu_product=" + encodeURIComponent(id)); pushed = true; }
  }
  function close(fromHistory = false) {
    if (!dlg.open) return;
    dlg.classList.remove("open"); root.classList.remove("panel-open");
    const done = () => { if (!dlg.classList.contains("open")) dlg.close(); };
    $(".pp-in").addEventListener("transitionend", done, { once: true });
    setTimeout(done, 650);   /* גיבוי אם אין אנימציה */
    if (!fromHistory) {
      if (pushed) { pushed = false; history.back(); }
      else history.replaceState(null, "", location.pathname);
    }
    /* מחזירים את הפוקוס לכרטיס שממנו נפתחה החלונית */
    const back = document.querySelector(`.p-card[data-id="${current}"] .p-link`) || document.querySelector(".s-feat .p-open");
    back && back.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest(".p-link, .p-open");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const id = new URLSearchParams(a.getAttribute("href").split("?")[1]).get("yu_product");
    open(id);
  });
  $(".pp-close").addEventListener("click", () => close());
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });                 /* Esc */
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });               /* לחיצה ברקע */
  addEventListener("popstate", (e) => {
    const id = new URLSearchParams(location.search).get("yu_product");
    if (id && byId[id]) open(id, false); else { pushed = false; close(true); }
  });
  /* קישור ישיר למוצר (כמו באתר היום) פותח אותו מיד */
  const first = new URLSearchParams(location.search).get("yu_product");
  if (first && byId[first]) open(first, false);

  window.YU_STORE = { open, close, apply };
})();
