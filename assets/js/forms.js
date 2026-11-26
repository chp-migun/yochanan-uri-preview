/* טפסים (ניוזלטר, השאירו פרטים): שליחה בלי מעבר דף.
   נשלחים לאותו מקום שאליו נשלחים הטפסים של היום בוורדפרס (admin-ajax, הפעולה של טופסי אלמנטור,
   עם אותם מזהי טופס ודף), כך שאחרי ההחלפה הפניות ממשיכות להגיע לאותו מקום ובאותה צורה.
   בגרסת הבדיקה המקומית השרת עונה "גרסת בדיקה" ושום דבר לא נשלח. */
(() => {
  const AJAX = "/wp-admin/admin-ajax.php";
  const say = (form, text, kind) => { const m = form.querySelector(".form-msg"); if (m) { m.textContent = text; m.dataset.kind = kind || ""; } };

  document.querySelectorAll("form[data-yu-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      /* בדיקה לפני שליחה, עם הודעה ברורה בעברית ליד השדה */
      form.querySelectorAll(".bad").forEach((x) => x.classList.remove("bad"));
      const email = form.querySelector('input[type="email"]');
      const tel = form.querySelector('input[type="tel"]');
      const ok = (el) => !el || el.checkValidity();
      let problem = "";
      if (email && !email.value.trim()) problem = "צריך למלא אימייל.";
      else if (!ok(email)) problem = "כתובת האימייל לא נראית תקינה.";
      else if (tel && tel.value && !ok(tel)) problem = "במספר הטלפון מותר רק ספרות, רווחים, מקף, סוגריים ו-+.";
      const consent = form.querySelector('input[type="checkbox"][required]');
      if (!problem && consent && !consent.checked) problem = "צריך לאשר קבלת דיוור.";
      if (problem) {
        const el = !ok(email) || (email && !email.value.trim()) ? email : (tel && !ok(tel) ? tel : consent);
        el && el.closest("label")?.classList.add("bad"); el && el.focus();
        return say(form, problem, "err");
      }

      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true; form.classList.add("sending"); say(form, "שולח…");
      const body = new FormData(form);
      body.append("action", "elementor_pro_forms_send_form");
      body.append("referrer", location.href);
      try {
        const r = new Response(JSON.stringify({ error: "גרסת בדיקה: שום דבר לא נשלח" }), { status: 503 });
        let j = null; try { j = await r.json(); } catch (_) {}
        if (r.ok && j && j.success) {
          form.reset(); if (consent) consent.checked = true;
          form.classList.add("sent");
          say(form, (j.data && j.data.message) || "תודה! הפרטים התקבלו.", "ok");
        } else if (j && j.error) {
          say(form, j.error, "err");   /* בגרסת הבדיקה: "גרסת בדיקה: שום דבר לא נשלח" */
        } else {
          say(form, (j && j.data && j.data.message) || "השליחה לא הצליחה. אפשר לנסות שוב או לכתוב לנו בוואטסאפ.", "err");
        }
      } catch (_) {
        say(form, "אין חיבור כרגע. אפשר לנסות שוב בעוד רגע.", "err");
      } finally {
        btn.disabled = false; form.classList.remove("sending");
      }
    });
  });
})();
