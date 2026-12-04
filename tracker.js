(() => {
  const TRACKER_URL = "https://meal-tracker.azuredreamsky999.workers.dev";
  let shyDodgeCount = 0;
  const loggedMilestones = new Set();

  function isIgnored() {
    return localStorage.getItem("ignore_3967_tracker") === "true";
  }

  async function sendEvent(eventName, data = {}) {
    if (isIgnored()) return;

    const payload = {
      event: eventName,
      data: {
        ...data,
        page: window.location.pathname.split("/").pop() || "index.html",
        referrer: document.referrer || "Direct / IG",
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        userAgent: navigator.userAgent,
        clientTime: new Date().toISOString()
      }
    };

    try {
      await fetch(TRACKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true
      });
    } catch (_) {
      // Fail silently
    }
  }

  // Expose globally so invite.js or redemption.html can also call it if desired
  window.track3967 = sendEvent;

  window.addEventListener("DOMContentLoaded", () => {
    sendEvent("Page Opened");

    // Track #shyClose dodges (via pointer/touch/click or transform changes)
    const shyBtn = document.getElementById("shyClose");
    if (shyBtn) {
      const recordDodge = (trigger) => {
        shyDodgeCount += 1;
        const shouldLog =
          shyDodgeCount === 1 ||
          shyDodgeCount === 3 ||
          (shyDodgeCount >= 5 && shyDodgeCount % 5 === 0);

        if (shouldLog && !loggedMilestones.has(shyDodgeCount)) {
          loggedMilestones.add(shyDodgeCount);
          sendEvent("Shy Close Dodged", { trigger, shyDodgeCount });
        }
      };

      shyBtn.addEventListener("pointerenter", () => recordDodge("pointerenter"));
      shyBtn.addEventListener("touchstart", () => recordDodge("touchstart"), { passive: true });
      shyBtn.addEventListener("click", () => recordDodge("click"));
    }

    // Track clicking the Claim button
    const claimBtn = document.getElementById("claimBtn");
    if (claimBtn) {
      claimBtn.addEventListener("click", () => {
        sendEvent("Claim Button Clicked", {
          locked: claimBtn.classList.contains("locked"),
          shyDodgeCount
        });
      });
    }

    // Track form submissions on redemption.html (or any form on the page)
    document.querySelectorAll("form").forEach((form) => {
      form.addEventListener("submit", () => {
        const fields = {};
        form.querySelectorAll("input, select, textarea").forEach((el) => {
          const key = el.name || el.id;
          if (!key || el.type === "password") return;
          fields[key] = el.value;
        });
        sendEvent("Form Submitted", fields);
      });
    });
  });

  // Track leaving / backgrounding the tab
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && !isIgnored()) {
      const payload = JSON.stringify({
        event: "Tab Hidden / Left",
        data: {
          page: window.location.pathname.split("/").pop() || "index.html",
          shyDodgeCount,
          clientTime: new Date().toISOString()
        }
      });

      const sent = navigator.sendBeacon?.(
        TRACKER_URL,
        new Blob([payload], { type: "application/json" })
      );

      if (!sent) {
        fetch(TRACKER_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true
        }).catch(() => {});
      }
    }
  });
})();