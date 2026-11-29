(() => {
  // Background music with a floating on/off pill. Each page has its own list (MUSIC.page1 / MUSIC.page2
  // in config.js). An empty list uses a built-in, original synthesized loop with a different mood per page.
  // Music starts only after a deliberate tap ("Show me" on page 1, or the pill) and stays on/off across pages.
  const KEY = "3967_bgm";
  const get = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { sessionStorage.setItem(k, v); } catch {} };
  const PAGE = document.body.classList.contains("response-page") ? "page2" : "page1";
  const files = window.INVITE_CONFIG?.MUSIC?.[PAGE] || [];

  function fileEngine() {
    let i = 0;
    const a = new Audio(files[0]);
    a.volume = 0.5; a.loop = files.length === 1;
    a.addEventListener("ended", () => { i = (i + 1) % files.length; a.src = files[i]; a.play(); });
    return { start: () => a.play().then(() => true, () => false), stop: () => a.pause() };
  }

  // Original loops: page 1 is bright and bouncy, page 2 is slower and calmer.
  const MOODS = {
    page1: { bpm: 108, ch: [[53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 62], [57, 60, 64, 67]], bass: [41, 43, 40, 45], arp: [0, 1, 2, 3, 2, 1, 2, 3], step: 0.5, wave: "triangle", vol: 0.045 },
    page2: { bpm: 90, ch: [[55, 59, 60, 64], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 64]], bass: [48, 45, 41, 43], arp: [0, 2, 1, 3], step: 1, wave: "sine", vol: 0.06 }
  };

  function synthEngine(m) {
    const beat = 60 / m.bpm;
    const hz = n => 440 * 2 ** ((n - 69) / 12);
    let ctx, master, timer, stopT, next = 0, bar = 0;

    const tone = (type, n, t, dur, vol, atk) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = hz(n);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    };
    function schedule() {
      while (next < ctx.currentTime + 0.8) {
        const ch = m.ch[bar % 4], b = m.bass[bar % 4];
        ch.forEach(n => tone("sine", n, next, beat * 4, 0.03, 0.6));                  // soft pad
        tone("triangle", b, next, beat * 3, 0.1, 0.02);                               // bass
        tone("triangle", b, next + beat * 2.5, beat * 1.2, 0.07, 0.02);               // bass push
        m.arp.forEach((k, i) => tone(m.wave, ch[k] + 12, next + i * beat * m.step, beat * m.step * 1.6, m.vol, 0.005)); // arpeggio
        next += beat * 4; bar++;
      }
    }
    return {
      async start() {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        if (!ctx) {
          ctx = new AC(); master = ctx.createGain(); master.gain.value = 0;
          const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400;
          master.connect(lp); lp.connect(ctx.destination);
          next = ctx.currentTime + 0.1;
        }
        clearTimeout(stopT);
        await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]);
        if (ctx.state !== "running") return false;   // browser blocked it: needs a tap
        clearInterval(timer); schedule(); timer = setInterval(schedule, 250);
        master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.4);
        return true;
      },
      stop() {
        if (!ctx) return;
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
        stopT = setTimeout(() => { clearInterval(timer); ctx.suspend(); }, 600);
      }
    };
  }

  const engine = files.length ? fileEngine() : synthEngine(MOODS[PAGE]);
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "bgm";
  document.body.appendChild(btn);
  let playing = false;

  const paint = label => { btn.textContent = label || (playing ? "🎵 Music on" : "🎵 Music off"); btn.setAttribute("aria-pressed", String(playing)); };
  async function play() { playing = await engine.start(); if (playing) put(KEY, "on"); paint(); return playing; }
  function pause() { engine.stop(); playing = false; put(KEY, "off"); paint(); }
  btn.addEventListener("click", () => (playing ? pause() : play()));
  paint();

  // Page 1: the popup's "Show me" is the deliberate tap that starts the music (unless she turned it off).
  document.getElementById("popupGo")?.addEventListener("click", () => { if (get(KEY) !== "off" && !playing) play(); });

  // Page 2: continue if it was on; if the browser blocks autoplay, wait for her next tap.
  if (get(KEY) === "on") {
    play().then(ok => {
      if (ok) return;
      paint("🎵 Tap for music");
      const go = e => {
        if (e.target === btn) return;
        removeEventListener("pointerdown", go); removeEventListener("keydown", go);
        play();
      };
      addEventListener("pointerdown", go); addEventListener("keydown", go);
    });
  }
})();
