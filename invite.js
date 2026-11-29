(() => {
  const $ = id => document.getElementById(id);
  const UNLOCK_KEY = "3967_unlocked", POPUP_KEY = "3967_popup";

  /* ---- Unavoidable scroll: progress = furthest scroll depth; unlocks at the bottom ---- */
  const bar = $("progress"), cta = $("claimBtn"), label = $("claimLabel");
  let furthest = 0, unlocked = false;

  function update() {
    if (unlocked) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    const depth = max > 0 ? Math.min(scrollY / max, 1) : 1;
    furthest = Math.max(furthest, depth);
    const pct = furthest >= 0.99 ? 100 : Math.floor(furthest * 100);
    bar.style.width = pct + "%";
    if (pct < 100) { label.textContent = `Keep scrolling to unlock · ${pct}%`; return; }
    unlocked = true;
    cta.classList.remove("locked");
    cta.removeAttribute("aria-disabled");
    label.textContent = "Claim my meal →";
    try { localStorage.setItem(UNLOCK_KEY, "1"); } catch {}
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  cta.addEventListener("click", e => { if (cta.classList.contains("locked")) e.preventDefault(); });
  update();

  /* ---- Popup with a shy close button that runs from the cursor ---- */
  const pop = $("popup"), shy = $("shyClose"), toast = $("toast");
  const MAX = 6, NEAR = 90;
  const taunts = [["Akito", "Tch. Too slow."], ["Mizuki", "Ehehe~ try again ♪"], ["Ena", "W-wait, don't chase it!"], ["Akito", "Give up already."], ["Mizuki", "Can't close a free meal~"]];
  const say = ([who, text]) => { toast.innerHTML = `<b class="${who.toLowerCase()}-t">${who}:</b> ${text}`; };  // constants only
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
    say(dodges >= MAX ? ["Ena", "Okay okay, you win. It's catchable now."] : taunts[(dodges - 1) % taunts.length]);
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
