(() => {
  const $ = id => document.getElementById(id);
  const UNLOCK_KEY = "3967_unlocked", POPUP_KEY = "3967_popup";

  /* ---- Unavoidable scroll: each section needs ~0.7s of real screen time (cumulative) ---- */
  const steps = [...document.querySelectorAll("[data-step]")];
  const bar = $("progress"), cta = $("claimBtn"), label = $("claimLabel");
  const NEED = 700, TICK = 100;
  const dwell = new Map(steps.map(s => [s, 0]));
  let nudged = false;

  const onScreen = el => {
    const r = el.getBoundingClientRect();
    const visible = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
    return visible >= Math.min(r.height * 0.6, innerHeight * 0.4);
  };
  const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 4;

  function unlock() {
    bar.style.width = "100%";
    cta.classList.remove("locked");
    cta.removeAttribute("aria-disabled");
    label.textContent = "Claim my meal →";
    try { localStorage.setItem(UNLOCK_KEY, "1"); } catch {}
  }

  const timer = setInterval(() => {
    if (!document.hidden && $("popup").hidden) {
      steps.forEach(s => { if (dwell.get(s) < NEED && onScreen(s)) dwell.set(s, dwell.get(s) + TICK); });
    }
    const left = steps.filter(s => dwell.get(s) < NEED);
    if (!left.length) { clearInterval(timer); return unlock(); }

    bar.style.width = Math.round((steps.length - left.length) / steps.length * 100) + "%";
    if (atBottom()) {                                   // reached the end but skipped something
      label.textContent = "You skipped a bit. Scroll back up ↑";
      if (!nudged) { nudged = true; left[0].scrollIntoView({ behavior: "smooth", block: "center" }); }
    } else {
      nudged = false;
      label.textContent = `Keep reading to unlock · ${Math.round((steps.length - left.length) / steps.length * 100)}%`;
    }
  }, TICK);
  cta.addEventListener("click", e => { if (cta.classList.contains("locked")) e.preventDefault(); });

  /* ---- Popup with a shy close button that runs from the cursor ---- */
  const pop = $("popup"), shy = $("shyClose"), toast = $("toast");
  const MAX = 6, NEAR = 90;
  const taunts = ["Nope 😏", "Too slow!", "Not so fast 🏃", "Almost! 🤏", "Can't close a free meal 🍜"];
  let dodges = 0, last = 0;

  const open = () => { pop.hidden = false; document.body.classList.add("noscroll"); $("popupGo").focus(); };
  const close = () => { pop.hidden = true; document.body.classList.remove("noscroll"); };

  function dodge(px, py) {
    const now = Date.now();
    if (dodges >= MAX || now - last < 350) return;
    last = now;
    const r = shy.getBoundingClientRect();
    if (!shy.classList.contains("free")) {          // detach from the card on first run
      shy.classList.add("free");
      shy.style.left = r.left + "px"; shy.style.top = r.top + "px";
      shy.offsetWidth;
    }
    let x, y, n = 0;
    do {
      x = 8 + Math.random() * (innerWidth - r.width - 16);
      y = 8 + Math.random() * (innerHeight - r.height - 16);
    } while (Math.hypot(x + r.width / 2 - px, y + r.height / 2 - py) < 180 && ++n < 20);
    shy.style.left = x + "px"; shy.style.top = y + "px";
    dodges++;
    toast.textContent = dodges >= MAX ? "Okay, you win. It's catchable now 😮‍💨" : taunts[(dodges - 1) % taunts.length];
  }

  const nearShy = e => {
    if (pop.hidden || dodges >= MAX) return;
    const r = shy.getBoundingClientRect();
    if (Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < NEAR) dodge(e.clientX, e.clientY);
  };
  document.addEventListener("pointermove", nearShy);
  document.addEventListener("pointerdown", nearShy);   // touch screens

  const tryClose = () => {                              // click, Enter/Space or Esc
    if (dodges >= MAX) return close();
    const r = shy.getBoundingClientRect();
    last = 0; dodge(r.left + r.width / 2, r.top + r.height / 2);
  };
  shy.addEventListener("click", e => { e.preventDefault(); tryClose(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !pop.hidden) tryClose(); });
  $("popupGo").addEventListener("click", close);        // the real way out

  try { if (!sessionStorage.getItem(POPUP_KEY)) { sessionStorage.setItem(POPUP_KEY, "1"); setTimeout(open, 1200); } }
  catch { setTimeout(open, 1200); }
})();
