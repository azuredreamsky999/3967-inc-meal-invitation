(() => {
  const form = document.getElementById("inviteForm");
  if (!form) return;

  // Page 2 opens only after the scroll on page 1 (fails open if storage is blocked).
  try { if (!localStorage.getItem("3967_unlocked")) { location.replace("index.html"); return; } } catch {}

  const $ = id => document.getElementById(id);
  const statusInputs = [...form.querySelectorAll('input[name="status"]')];
  const timing = $("timingFields"), dateInput = $("preferredDate"), email = $("email");
  const msg = $("formStatus"), btn = form.querySelector('button[type="submit"]');
  const BTN = 'Claim my meal <span>→</span>';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const current = () => statusInputs.find(i => i.checked)?.value;
  const say = (text, kind = "") => { msg.textContent = text; msg.className = "form-status " + kind; };

  const t = new Date();   // no dates in the past
  dateInput.min = new Date(t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function sync() {
    const attending = current() !== "Declined";
    timing.hidden = !attending;
    dateInput.required = attending;
    email.required = attending;
  }
  statusInputs.forEach(i => i.addEventListener("change", sync));
  sync();

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const url = window.INVITE_CONFIG?.SCRIPT_URL;
    if (!url || url.includes("PASTE_YOUR_")) return say("The form isn't connected yet. Please ask the organiser to finish the setup.", "error");
    if (form.website.value) return;                       // honeypot: bots fill hidden fields

    const status = current(), attending = status !== "Declined", mail = email.value.trim();
    if (attending && !dateInput.value) { dateInput.focus(); return say("Please choose a preferred date.", "error"); }
    if ((attending && !mail) || (mail && !EMAIL_RE.test(mail))) { email.focus(); return say("Please enter a valid email so we can confirm your meal.", "error"); }

    const times = [...form.querySelectorAll('input[name="timeRanges"]:checked')].map(i => i.value);
    const custom = form.customTime.value.trim();
    if (custom) times.push(`Other: ${custom}`);
    if (attending && !times.length) {
      form.querySelector('input[name="timeRanges"]').focus();
      return say("Please pick at least one time range, or suggest your own.", "error");
    }

    btn.disabled = true; btn.textContent = "Sending…"; say("Sending your response…");
    const payload = {
      status, email: mail,
      preferredDate: attending ? dateInput.value : "",
      timeRanges: attending ? times : [],
      message: form.message.value.trim(),
      submittedAt: new Date().toISOString(),
      source: location.href
    };
    try {
      // text/plain avoids a CORS preflight with Apps Script.
      await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
      say(attending ? "Meal claimed! Akito, Ena and Mizuki are already hungry. A confirmation email is on its way 💌" : "Thank you, your response has been sent.", "success");
      form.reset(); sync();
    } catch {
      say("We couldn't send that just now. Please try again.", "error");
    } finally {
      btn.disabled = false; btn.innerHTML = BTN;
    }
  });
})();
