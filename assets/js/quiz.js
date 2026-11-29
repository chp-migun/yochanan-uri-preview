/* מחוץ לקופסה, אבן 5: "איזה אורגן מתאים לי?" בחנות.
   שלוש שאלות (איפה מנגנים, כמה קלידים, תקציב). כשכולן נענו — כל אורגן מקבל ניקוד, והשלושה הראשונים מוצגים:
   הכי מתאים בגדול, ושניים קטנים. אפשר לשנות תשובה, וההתאמה מתעדכנת מיד.
   הנתונים של כל אורגן (קלידים, רמקולים, משקל, מחיר, סגנונות) חולצו בבנייה מהתיאור שלו בחנות — אין כאן המצאות.
   לחיצה על כרטיס פותחת את חלונית המוצר הרגילה (store.js מטפל בכל קישור עם p-open). */
(() => {
  const el = document.getElementById("q-data"), box = document.querySelector(".s-quiz");
  if (!el || !box) return;
  const organs = JSON.parse(el.textContent);
  const form = box.querySelector(".q-form"), best = box.querySelector(".q-best"), alts = box.querySelector(".q-alts");
  const wait = box.querySelector(".q-wait"), altsTitle = box.querySelector(".q-alts-title"), note = box.querySelector(".q-note");
  const stash = box.querySelector(".q-result");
  const cardOf = Object.fromEntries([...box.querySelectorAll(".q-pick")].map((c) => [c.dataset.id, c]));
  const nis = (n) => "₪" + Math.round(n).toLocaleString("en-US");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const minKg = Math.min(...organs.map((o) => o.kg)), maxKg = Math.max(...organs.map((o) => o.kg));
  const minSt = Math.min(...organs.map((o) => o.styles)), maxSt = Math.max(...organs.map((o) => o.styles));
  /* מספור השאלות (1, 2, 3) */
  box.querySelectorAll(".q-n").forEach((n, i) => (n.textContent = i + 1));

  const answers = () => {
    const f = new FormData(form);
    return { where: f.get("where"), keys: f.get("keys"), budget: f.get("budget") };
  };
  /* בבית צריך רמקולים. לאורגן בלי רמקולים מוסיפים את מערכת הרמקולים שלו מהחנות — גם למחיר */
  const needSpk = (o, a) => !o.spk && a.where !== "gigs";
  const totalOf = (o, a) => o.price + (needSpk(o, a) ? o.spkPrice : 0);

  function score(o, a) {
    const B = a.budget === "inf" ? Infinity : +a.budget, total = totalOf(o, a);
    /* רמה: כמה סגנונות ליווי יש בו, מ-0 (הכי מעט בחנות) עד 1 (הכי הרבה). ככל שהתקציב גבוה — שוקלת יותר */
    const tier = (o.styles - minSt) / (maxSt - minSt || 1);
    /* קלות: מ-0 (הכי כבד) עד 1 (הכי קל) */
    const light = (maxKg - o.kg) / (maxKg - minKg || 1);
    let s = 0;
    if (a.keys !== "any") s += o.keys === +a.keys ? 4 : -4;
    /* "הכי טוב שיש" — הרמה קובעת כמעט הכל (חזקה מבונוס הרמקולים המובנים, כי בלי הגבלה הרמקולים ממילא נוספים) */
    if (total <= B) s += 3 + tier * (B === Infinity ? 4 : B >= 15000 ? 1.2 : .6);
    else s -= 5 + ((total - B) / B) * 5;
    if (a.where === "home") s += o.spk ? 2 : 0;
    if (a.where === "gigs") s += light * 2;
    if (a.where === "both") s += (o.spk ? 1 : 0) + light;
    return s;
  }

  /* השורות "למה": ✓ כשזה מה שביקשו, • כשזה מידע או פשרה */
  function why(o, a) {
    const B = a.budget === "inf" ? Infinity : +a.budget, total = totalOf(o, a), rows = [];
    const ok = (t) => rows.push(`<li class="ok">${t}</li>`), info = (t) => rows.push(`<li>${t}</li>`);
    if (a.keys === "any") info(`<span class="num">${o.keys}</span> קלידים${o.keys === 61 ? " — קומפקטי וקל יותר" : " — טווח רחב לשתי הידיים"}`);
    else if (o.keys === +a.keys) ok(`<span class="num">${o.keys}</span> קלידים, כמו שביקשתם`);
    else info(`<span class="num">${o.keys}</span> קלידים (ביקשתם <span class="num">${a.keys}</span>)`);
    if (a.where !== "gigs") {
      if (o.spk) ok("רמקולים מובנים — מתחברים לחשמל ומנגנים");
      else info(`אין רמקולים מובנים — הוספנו את מערכת הרמקולים <bdi class="num">${esc(o.spkName)}</bdi> מהחנות (<span class="num">${nis(o.spkPrice)}</span>)`);
    }
    if (a.where !== "home") (o.kg === minKg ? ok : info)(`<span class="num">${o.kg}</span> ק״ג${o.kg === minKg ? " — מהקלים שבחנות" : ""}`);
    if (B === Infinity) { if (o.styles === maxSt) ok("הכי הרבה סגנונות ליווי בחנות"); if (needSpk(o, a)) info("המחיר כולל את מערכת הרמקולים"); }
    else if (total <= B) ok(`${needSpk(o, a) ? "יחד עם הרמקולים " : ""}<span class="num">${nis(total)}</span> — בתוך התקציב`);
    else info(`${needSpk(o, a) ? "יחד עם הרמקולים " : ""}<span class="num">${nis(total)}</span> — מעל התקציב`);
    info(`<span class="num">${o.styles.toLocaleString("en-US")}</span> סגנונות ליווי · <span class="num">${o.voices.toLocaleString("en-US")}</span> צלילים`);
    if (o.fit) rows.push(`<li class="fit"><span class="yu-y" aria-hidden="true"></span>המקצבים של יוחנן תואמים לדגם הזה</li>`);
    /* יד שנייה — תמיד גלוי, גם בכרטיס המקוצר בטלפון */
    if (o.used) rows.push(`<li class="warn">באוקטבה מוצע כיד שנייה — כדאי לוודא את מצב היחידה בהזמנה</li>`);
    return rows.join("");
  }

  let lastKey = "";
  function render() {
    const a = answers();
    const done = a.where && a.keys && a.budget;
    wait.hidden = !!done; altsTitle.hidden = note.hidden = !done;
    if (!done) return;
    const key = a.where + a.keys + a.budget;
    if (key === lastKey) return;
    lastKey = key;
    const ranked = organs.map((o, i) => ({ o, s: score(o, a), i })).sort((x, y) => y.s - x.s || x.i - y.i);
    const B = a.budget === "inf" ? Infinity : +a.budget;
    const anyIn = ranked.some(({ o }) => totalOf(o, a) <= B);
    /* הכל מתקיים: הקלידים כמו שביקשו (או "לא בטוח") והמחיר בתוך התקציב */
    const all = (o) => (a.keys === "any" || o.keys === +a.keys) && totalOf(o, a) <= B;
    /* כל הכרטיסים חוזרים קודם למחסן (מוסתרים), ורק שלושת החדשים עוברים למקומות */
    Object.values(cardOf).forEach((c) => { c.hidden = true; c.classList.remove("is-best", "q-in"); stash.appendChild(c); });
    ranked.slice(0, 3).forEach(({ o }, k) => {
      const c = cardOf[o.id];
      c.querySelector(".q-tag").textContent = k ? "אפשרות נוספת" : !anyIn ? "הכי קרוב — אין אורגן בתוך התקציב" : all(o) ? "הכי מתאים לכם" : "הכי קרוב למה שביקשתם";
      c.querySelector(".q-why").innerHTML = why(o, a);
      c.querySelector(".q-price").textContent = nis(totalOf(o, a));
      c.querySelector(".q-price").title = needSpk(o, a) ? "כולל מערכת הרמקולים" : "";
      c.classList.toggle("is-best", !k);
      (k ? alts : best).appendChild(c);
      c.hidden = false;
      /* כניסה רכה מחדש בכל החלפה (הזזה ושקיפות בלבד) */
      c.style.setProperty("--k", k);
      requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add("q-in")));
    });
  }
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => e.preventDefault());
  render();

  /* לבדיקות */
  window.YU_QUIZ = { organs, score, answers, render, set(where, keys, budget) {
    for (const [n, v] of [["where", where], ["keys", keys], ["budget", budget]]) { const r = form.querySelector(`input[name="${n}"][value="${v}"]`); if (r) r.checked = true; }
    render();
    return [...best.children, ...alts.children].map((c) => c.dataset.id);
  } };
})();
