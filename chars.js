(() => {
  // Every .chibi[data-char] slot shows art from assets/<name>.png when that file exists,
  // otherwise a coloured badge with a small icon, so nothing looks broken without art.
  const ICON = { akito: "🎤", ena: "🎨", mizuki: "🎀" };
  const art = {};
  Object.keys(ICON).forEach(id => {
    art[id] = new Promise(done => {
      const probe = new Image();
      probe.onload = () => done(true);
      probe.onerror = () => done(false);
      probe.src = `assets/${id}.png`;
    });
  });

  document.querySelectorAll(".chibi[data-char]").forEach(async el => {
    const id = el.dataset.char;
    if (!ICON[id]) return;
    el.textContent = ICON[id];
    if (await art[id]) {
      const img = new Image();
      img.src = `assets/${id}.png`;
      img.alt = "";
      img.decoding = "async";
      el.textContent = "";
      el.appendChild(img);
      el.classList.add("has-art");
    }
  });
})();
