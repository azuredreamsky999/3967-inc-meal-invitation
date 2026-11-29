(() => {
  const form = document.getElementById("inviteForm");
  if (!form) return;

  const statusInputs = [...form.querySelectorAll('input[name="status"]')];
  const timingFields = document.getElementById("timingFields");
  const dateInput = document.getElementById("preferredDate");
  const statusMessage = document.getElementById("formStatus");
  const submitButton = form.querySelector('button[type="submit"]');

  // Prevent selecting a date in the past.
  if (dateInput) {
    const today = new Date();
    const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);
    dateInput.min = localDate;
  }

  function updateTimingVisibility() {
    const selected = statusInputs.find(input => input.checked)?.value;
    const showTiming = selected !== "Declined";
    timingFields.hidden = !showTiming;
    if (dateInput) dateInput.required = showTiming;
  }
  statusInputs.forEach(input => input.addEventListener("change", updateTimingVisibility));
  updateTimingVisibility();

  form.addEventListener("submit", async event => {
    event.preventDefault();
    statusMessage.textContent = "";
    const scriptUrl = window.INVITE_CONFIG?.SCRIPT_URL;

    if (!scriptUrl || scriptUrl.includes("PASTE_YOUR_")) {
      statusMessage.textContent = "The form isn't connected yet. Please ask the organiser to finish the setup.";
      statusMessage.className = "form-status error";
      return;
    }

    const selectedStatus = statusInputs.find(input => input.checked)?.value;
    const timeRanges = [...form.querySelectorAll('input[name="timeRanges"]:checked')].map(input => input.value);
    const customTime = form.customTime.value.trim();
    if (customTime) timeRanges.push(`Other: ${customTime}`);

    if (selectedStatus !== "Declined" && !dateInput.value) {
      statusMessage.textContent = "Please choose a preferred date.";
      statusMessage.className = "form-status error";
      dateInput.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.innerHTML = "Sending…";
    statusMessage.textContent = "Sending your response…";
    statusMessage.className = "form-status";

    const payload = {
      status: selectedStatus,
      preferredDate: selectedStatus === "Declined" ? "" : dateInput.value,
      timeRanges: selectedStatus === "Declined" ? [] : timeRanges,
      message: form.message.value.trim(),
      submittedAt: new Date().toISOString(),
      source: window.location.href
    };

    try {
      // text/plain avoids a browser CORS preflight with Apps Script.
      await fetch(scriptUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      statusMessage.textContent = "Thank you — your response has been sent.";
      statusMessage.className = "form-status success";
      form.reset();
      updateTimingVisibility();
    } catch (error) {
      statusMessage.textContent = "We couldn't send that just now. Please try again.";
      statusMessage.className = "form-status error";
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Send my response <span>→</span>';
    }
  });
})();
