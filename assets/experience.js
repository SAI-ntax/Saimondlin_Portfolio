// Interactive Experience Engine — Saimond James M. Lin Portfolio
// 1. Precision Cursor Detection (Tracker + Surface Spotlight + Magnetic Pull + Click Ripples)
// 2. Musical Button Sound Synthesizer & 74 BPM Lo-Fi Study Beats Engine (Web Audio API)
// 3. Guided Cursor Notification & 10-Step Autonomous Portfolio Navigator

(function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // =========================================================================
  // 1. MUSICAL WEB AUDIO SYNTHESIZER (BUTTON MUSIC + 74 BPM LO-FI BEATS)
  // =========================================================================
  const SFX_STORAGE_KEY = "sl-portfolio-sfx-v2";
  let sfxEnabled = true;
  try {
    const saved = localStorage.getItem(SFX_STORAGE_KEY);
    if (saved === "false") sfxEnabled = false;
  } catch (e) {
    // ignore storage errors
  }

  let audioCtx = null;
  let melodyIndex = 0;
  let lastHoverAt = 0;

  // Lo-Fi Background Music Engine State
  let lofiRunning = false;
  let lofiTimer = null;
  let lofiMasterGain = null;
  let lofiTapeFilter = null;
  let lofiNoiseBuffer = null;
  let lofiVinylSource = null;
  let lofiNextStepTime = 0;
  let lofiStepIndex = 0;

  const LOFI_BPM = 74;
  const LOFI_SIXTEENTH = 60 / LOFI_BPM / 4; // ~0.2027s per 16th note

  // Warm C-Major9 / Pentatonic melodic sequence for selecting buttons
  const SELECT_MELODY = [
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
    880.0,  // A5
    987.77, // B5
    1046.5, // C6
    880.0,  // A5
    783.99, // G5
    659.25  // E5
  ];

  // Classic chill jazzy 4-bar Lo-Fi Rhodes progression (Fmaj9 -> Em7 -> Dm9 -> Cmaj9)
  const LOFI_PROGRESSION = [
    {
      root: 87.31, // F2
      chord: [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
      licks: { 6: 659.25, 11: 783.99, 14: 880.0 }
    },
    {
      root: 82.41, // E2
      chord: [164.81, 196.0, 246.94, 293.66, 392.0], // Em7
      licks: { 4: 783.99, 10: 659.25, 14: 587.33 }
    },
    {
      root: 73.42, // D2
      chord: [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
      licks: { 6: 523.25, 12: 659.25, 15: 783.99 }
    },
    {
      root: 65.41, // C2
      chord: [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
      licks: { 3: 880.0, 8: 783.99, 13: 659.25 }
    }
  ];

  function ensureAudioContext() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) {
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, options) {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const opts = Object.assign(
      {
        type: "sine",
        harmonicType: "triangle",
        duration: 0.34,
        gain: 0.085,
        delay: 0,
        harmonicRatio: 2,
        harmonicGain: 0.022
      },
      options || {}
    );

    const start = ctx.currentTime + opts.delay;
    const end = start + opts.duration;

    // Master low-pass filter so tones sound warm and musical, never harsh
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, start);
    filter.connect(ctx.destination);

    // Primary note oscillator
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(freq, start);

    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(opts.gain, start + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, end);

    osc.connect(g);
    g.connect(filter);
    osc.start(start);
    osc.stop(end + 0.02);

    // Warm overtone harmonic for marimba/electric-piano sparkle
    if (opts.harmonicGain > 0) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = opts.harmonicType;
      osc2.frequency.setValueAtTime(freq * opts.harmonicRatio, start);
      g2.gain.setValueAtTime(0.0001, start);
      g2.gain.linearRampToValueAtTime(opts.harmonicGain, start + 0.01);
      g2.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration * 0.65);

      osc2.connect(g2);
      g2.connect(filter);
      osc2.start(start);
      osc2.stop(start + opts.duration * 0.7);
    }
  }

  function playButtonSelectMusic() {
    if (!sfxEnabled) return;
    const note = SELECT_MELODY[melodyIndex % SELECT_MELODY.length];
    melodyIndex += 1;
    // Play lead melodic note + gentle warm fifth undertone
    playTone(note, { duration: 0.38, gain: 0.08, harmonicGain: 0.024 });
    playTone(note * 0.75, { duration: 0.28, gain: 0.032, delay: 0.04, harmonicGain: 0 });
  }

  function playHoverTick() {
    if (!sfxEnabled) return;
    const now = performance.now();
    if (now - lastHoverAt < 95) return;
    lastHoverAt = now;
    const base = SELECT_MELODY[melodyIndex % SELECT_MELODY.length];
    playTone(base * 1.5, {
      type: "sine",
      duration: 0.09,
      gain: 0.022,
      harmonicGain: 0
    });
  }

  function playModalOpenChord() {
    if (!sfxEnabled) return;
    playTone(523.25, { duration: 0.42, gain: 0.065, delay: 0 });
    playTone(659.25, { duration: 0.44, gain: 0.06, delay: 0.06 });
    playTone(783.99, { duration: 0.5, gain: 0.055, delay: 0.12 });
  }

  function playModalCloseChord() {
    if (!sfxEnabled) return;
    playTone(659.25, { duration: 0.28, gain: 0.05, delay: 0, harmonicGain: 0.01 });
    playTone(523.25, { duration: 0.34, gain: 0.045, delay: 0.06, harmonicGain: 0 });
  }

  function playTourStepChord(isComplete) {
    if (!sfxEnabled) return;
    if (isComplete) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        playTone(f, { duration: 0.7, gain: 0.06, delay: idx * 0.08, harmonicGain: 0.018 });
      });
    } else {
      [523.25, 659.25, 783.99].forEach((f, idx) => {
        playTone(f, { duration: 0.42, gain: 0.052, delay: idx * 0.065, harmonicGain: 0.014 });
      });
    }
  }

  // ==================== 74 BPM LO-FI STUDY BEATS ENGINE ====================
  function getNoiseBuffer(ctx) {
    if (lofiNoiseBuffer && lofiNoiseBuffer.sampleRate === ctx.sampleRate) {
      return lofiNoiseBuffer;
    }
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Warm pink/brown-tinted noise with occasional gentle vinyl dust crackles
      lastOut = (lastOut + 0.04 * white) / 1.04;
      let sample = lastOut * 2.2;
      if (Math.random() < 0.00045) {
        sample += (Math.random() * 2 - 1) * 0.45;
      }
      data[i] = Math.max(-1, Math.min(1, sample));
    }
    lofiNoiseBuffer = buf;
    return buf;
  }

  function ensureLofiBus(ctx) {
    if (!lofiTapeFilter) {
      lofiTapeFilter = ctx.createBiquadFilter();
      lofiTapeFilter.type = "lowpass";
      lofiTapeFilter.frequency.setValueAtTime(2150, ctx.currentTime);
      lofiTapeFilter.Q.setValueAtTime(0.65, ctx.currentTime);

      lofiMasterGain = ctx.createGain();
      lofiMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      lofiTapeFilter.connect(lofiMasterGain);
      lofiMasterGain.connect(ctx.destination);
    }
    return lofiTapeFilter;
  }

  function startVinylTexture(ctx, dest) {
    stopVinylTexture();
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(1450, ctx.currentTime);
    hp.Q.setValueAtTime(0.8, ctx.currentTime);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.022, ctx.currentTime);

    src.connect(hp);
    hp.connect(g);
    g.connect(dest);
    src.start();
    lofiVinylSource = src;
  }

  function stopVinylTexture() {
    if (lofiVinylSource) {
      try {
        lofiVinylSource.stop();
        lofiVinylSource.disconnect();
      } catch (e) {
        // already stopped
      }
      lofiVinylSource = null;
    }
  }

  function scheduleLofiKick(ctx, dest, time, velocity) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.115);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.22 * velocity, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  function scheduleLofiSnare(ctx, dest, time, velocity) {
    // Soft brushed noise snare
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1750, time);
    bp.Q.setValueAtTime(0.9, time);

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, time);
    ng.gain.linearRampToValueAtTime(0.11 * velocity, time + 0.008);
    ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    noise.start(time, Math.random() * 1.5, 0.18);

    // Muted woody body thump
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(195, time);
    osc.frequency.exponentialRampToValueAtTime(125, time + 0.07);
    og.gain.setValueAtTime(0.0001, time);
    og.gain.linearRampToValueAtTime(0.065 * velocity, time + 0.005);
    og.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);

    osc.connect(og);
    og.connect(dest);
    osc.start(time);
    osc.stop(time + 0.1);
  }

  function scheduleLofiHat(ctx, dest, time, velocity) {
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(5200, time);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.036 * velocity, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.048);

    noise.connect(hp);
    hp.connect(g);
    g.connect(dest);
    noise.start(time, Math.random() * 1.8, 0.06);
  }

  function scheduleLofiBass(ctx, dest, time, freq, dur) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, time);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.11, time + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  function scheduleRhodesChord(ctx, dest, time, notes, barDur) {
    // Subtle analog tape wow pitch drift
    const drift = (Math.random() - 0.5) * 3.5;
    notes.forEach((freq, idx) => {
      const strumTime = time + idx * 0.022;

      // Primary warm electric piano tine
      const osc = ctx.createOscillator();
      const oscDetuned = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, strumTime);
      osc.detune.setValueAtTime(drift - 3.5, strumTime);

      oscDetuned.type = "triangle";
      oscDetuned.frequency.setValueAtTime(freq, strumTime);
      oscDetuned.detune.setValueAtTime(drift + 4.0, strumTime);

      lp.type = "lowpass";
      lp.frequency.setValueAtTime(1650, strumTime);
      lp.frequency.exponentialRampToValueAtTime(620, strumTime + barDur * 0.9);

      g.gain.setValueAtTime(0.0001, strumTime);
      g.gain.linearRampToValueAtTime(0.034, strumTime + 0.03);
      g.gain.exponentialRampToValueAtTime(0.015, strumTime + barDur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, strumTime + barDur * 0.96);

      osc.connect(lp);
      oscDetuned.connect(lp);
      lp.connect(g);
      g.connect(dest);

      osc.start(strumTime);
      oscDetuned.start(strumTime);
      osc.stop(strumTime + barDur);
      oscDetuned.stop(strumTime + barDur);
    });
  }

  function scheduleRhodesLick(ctx, dest, time, freq) {
    // Cozy Rhodes melodic sprinkle with gentle tape echo
    [0, 0.34].forEach((echoDelay, pass) => {
      const t = time + echoDelay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime(pass === 0 ? 0 : 6, t);

      const peak = pass === 0 ? 0.032 : 0.013;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58);

      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.62);
    });
  }

  function runLofiScheduler() {
    if (!lofiRunning) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const dest = ensureLofiBus(ctx);

    // Schedule 180ms ahead for rock-solid lo-fi groove timing
    while (lofiNextStepTime < ctx.currentTime + 0.18) {
      const stepInBar = lofiStepIndex % 16;
      const barIndex = Math.floor(lofiStepIndex / 16) % LOFI_PROGRESSION.length;
      const barData = LOFI_PROGRESSION[barIndex];

      // Subtle lo-fi swing on odd 16th notes
      const swingOffset = stepInBar % 2 === 1 ? 0.022 : 0;
      const t = lofiNextStepTime + swingOffset;

      // Bar downbeat: lush strummed Rhodes jazz chord + warm root bass
      if (stepInBar === 0) {
        scheduleRhodesChord(ctx, dest, t, barData.chord, LOFI_SIXTEENTH * 16);
        scheduleLofiBass(ctx, dest, t, barData.root, LOFI_SIXTEENTH * 7.5);
      }

      // Secondary warm chord pulse on beat 3.5 (syncopated lo-fi bounce)
      if (stepInBar === 10) {
        scheduleLofiBass(ctx, dest, t, barData.root * 1.0, LOFI_SIXTEENTH * 5.5);
      }

      // Boom-bap lo-fi kick pattern
      if (stepInBar === 0) scheduleLofiKick(ctx, dest, t, 1.0);
      if (stepInBar === 7) scheduleLofiKick(ctx, dest, t, 0.55);
      if (stepInBar === 10) scheduleLofiKick(ctx, dest, t, 0.9);

      // Laid-back brushed snare on beats 2 & 4
      if (stepInBar === 4 || stepInBar === 12) {
        scheduleLofiSnare(ctx, dest, t + 0.008, stepInBar === 4 ? 0.85 : 0.95);
      }

      // Soft swung hi-hats on 8ths + gentle ghost 16th
      if (stepInBar % 2 === 0) {
        scheduleLofiHat(ctx, dest, t, stepInBar % 4 === 0 ? 0.85 : 0.5);
      } else if (stepInBar === 15) {
        scheduleLofiHat(ctx, dest, t, 0.35);
      }

      // Sparse melodic Rhodes sparkles
      if (barData.licks && barData.licks[stepInBar]) {
        scheduleRhodesLick(ctx, dest, t, barData.licks[stepInBar]);
      }

      lofiNextStepTime += LOFI_SIXTEENTH;
      lofiStepIndex += 1;
    }
  }

  function startLofiMusic() {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const dest = ensureLofiBus(ctx);

    lofiRunning = true;
    lofiStepIndex = 0;
    lofiNextStepTime = ctx.currentTime + 0.06;

    // Smoothly fade in master lo-fi bus
    lofiMasterGain.gain.cancelScheduledValues(ctx.currentTime);
    lofiMasterGain.gain.setValueAtTime(Math.max(0.0001, lofiMasterGain.gain.value), ctx.currentTime);
    lofiMasterGain.gain.linearRampToValueAtTime(0.75, ctx.currentTime + 0.9);

    startVinylTexture(ctx, dest);
    runLofiScheduler();
    if (lofiTimer) clearInterval(lofiTimer);
    lofiTimer = setInterval(runLofiScheduler, 60);
    updateAudioUi();
  }

  function stopLofiMusic() {
    lofiRunning = false;
    if (lofiTimer) {
      clearInterval(lofiTimer);
      lofiTimer = null;
    }
    if (audioCtx && lofiMasterGain) {
      const now = audioCtx.currentTime;
      lofiMasterGain.gain.cancelScheduledValues(now);
      lofiMasterGain.gain.setValueAtTime(Math.max(0.0001, lofiMasterGain.gain.value), now);
      lofiMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    }
    setTimeout(() => {
      if (!lofiRunning) stopVinylTexture();
    }, 380);
    updateAudioUi();
  }

  function updateAudioUi() {
    const sfxBtn = document.getElementById("sfx-toggle-btn");
    const sfxInd = document.getElementById("sfx-indicator");
    const sfxLbl = document.getElementById("sfx-label");
    if (sfxBtn && sfxInd && sfxLbl) {
      sfxBtn.setAttribute("aria-pressed", String(sfxEnabled));
      sfxLbl.textContent = sfxEnabled ? "SFX: ON" : "SFX: OFF";
      sfxInd.className = sfxEnabled
        ? "w-1.5 h-1.5 bg-emerald-600 inline-block"
        : "w-1.5 h-1.5 bg-neutral-300 inline-block";
    }

    const ambBtn = document.getElementById("ambient-toggle-btn");
    const ambInd = document.getElementById("ambient-indicator");
    const ambLbl = document.getElementById("ambient-label");
    if (ambBtn && ambInd && ambLbl) {
      ambBtn.setAttribute("aria-pressed", String(lofiRunning));
      ambLbl.textContent = lofiRunning ? "LO-FI: ON" : "LO-FI: OFF";
      ambInd.className = lofiRunning
        ? "w-1.5 h-1.5 bg-emerald-600 inline-block animate-pulse"
        : "w-1.5 h-1.5 bg-neutral-300 inline-block";
      ambBtn.classList.toggle("text-neutral-950", lofiRunning);
      ambBtn.classList.toggle("text-neutral-600", !lofiRunning);
    }
  }

  window.toggleButtonMusic = function () {
    sfxEnabled = !sfxEnabled;
    try {
      localStorage.setItem(SFX_STORAGE_KEY, String(sfxEnabled));
    } catch (e) {
      // ignore
    }
    updateAudioUi();
    if (sfxEnabled) playButtonSelectMusic();
  };

  window.toggleAmbientMusic = function () {
    if (lofiRunning) {
      stopLofiMusic();
    } else {
      startLofiMusic();
    }
  };

  window.PortfolioAudio = {
    select: playButtonSelectMusic,
    hover: playHoverTick,
    modalOpen: playModalOpenChord,
    modalClose: playModalCloseChord,
    tourStep: playTourStepChord,
    pauseLofi: () => {
      if (lofiRunning) stopLofiMusic();
    }
  };

  // Global delegated sound triggers on button/link/card selection
  const INTERACTIVE_SELECTOR =
    "button, a, article.cursor-pointer, tr.cursor-pointer, input[type='checkbox'], label";

  document.addEventListener(
    "click",
    (e) => {
      const target = e.target.closest(INTERACTIVE_SELECTOR);
      if (!target) return;
      // Avoid double-firing sound for the SFX mute button when turning OFF
      if (target.id === "sfx-toggle-btn") return;
      playButtonSelectMusic();
      spawnClickRipple(e.clientX, e.clientY);
    },
    true
  );

  // Subtle hover musical tick on primary interactive targets
  let lastHoveredEl = null;
  document.addEventListener(
    "pointerover",
    (e) => {
      if (!isFinePointer) return;
      const target = e.target.closest("button, a, article.cursor-pointer");
      if (!target || target === lastHoveredEl) return;
      lastHoveredEl = target;
      // Only play subtle hover tick if audio context is already unlocked by a user gesture
      if (audioCtx && audioCtx.state === "running") {
        playHoverTick();
      }
    },
    true
  );

  // =========================================================================
  // 2. PRECISION CURSOR DETECTION EFFECTS
  // =========================================================================
  function spawnClickRipple(x, y) {
    if (prefersReducedMotion || !x && !y) return;
    const ripple = document.createElement("div");
    ripple.className = "cursor-ripple";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 560);
  }

  function getCursorContextLabel(el) {
    if (!el) return "";
    const txt = (el.textContent || "").trim().toUpperCase();
    if (el.matches("button[onclick*='openProjectVideo'], button[onclick*='openVideoModal']")) return "PLAY 4K";
    if (el.matches("button[onclick*='openCvModal']")) return "CV PDF";
    if (el.matches("button[onclick*='startGuidedTour']")) return "START GUIDE";
    if (el.matches("article.cursor-pointer, tr.cursor-pointer")) return "INSPECT";
    if (el.matches("img.cursor-zoom-in")) return "ZOOM QR";
    if (el.matches("a[target='_blank']")) return "OPEN ↗";
    if (el.matches("button[onclick*='Filter']")) return "FILTER";
    if (el.matches("a[href^='#']")) return "JUMP";
    if (txt.includes("COPY")) return "COPY";
    if (el.matches("button")) return "SELECT";
    if (el.matches("a")) return "OPEN";
    return "";
  }

  function initCursorDetection() {
    const dot = document.getElementById("cursor-dot");
    const ring = document.getElementById("cursor-ring");
    const label = document.getElementById("cursor-label");
    const hero = document.getElementById("top");

    // Mark cards with cursor-detect spotlight class (including dynamically rendered ones)
    function tagDetectableCards() {
      document
        .querySelectorAll(
          "#snapshot-grid > div, #capability-matrix > div, #featured-projects-list > article, #program-clusters-grid > div, #leadership-timeline article, #archive-container article, #industry-certs-grid article, #attachments .grid > div"
        )
        .forEach((el) => {
          el.classList.add("cursor-detect-card");
        });
    }

    tagDetectableCards();
    // Re-tag whenever archive re-renders (e.g. filters/view toggle)
    const archiveContainer = document.getElementById("archive-container");
    if (archiveContainer && "MutationObserver" in window) {
      const mo = new MutationObserver(() => tagDetectableCards());
      mo.observe(archiveContainer, { childList: true, subtree: true });
    }

    if (!isFinePointer || prefersReducedMotion || !dot || !ring || !label) return;

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let activeMagneticEl = null;

    function animate() {
      ringX += (mouseX - ringX) * 0.19;
      ringY += (mouseY - ringY) * 0.19;

      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      label.style.transform = `translate3d(${ringX + 26}px, ${ringY - 12}px, 0)`;

      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    document.addEventListener(
      "pointermove",
      (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        if (!visible) {
          visible = true;
          ringX = mouseX;
          ringY = mouseY;
          dot.style.opacity = "1";
          ring.style.opacity = "1";
        }

        // Update hero ambient cursor glow
        if (hero) {
          const hr = hero.getBoundingClientRect();
          if (e.clientY >= hr.top && e.clientY <= hr.bottom) {
            hero.style.setProperty("--hx", `${e.clientX - hr.left}px`);
            hero.style.setProperty("--hy", `${e.clientY - hr.top}px`);
          }
        }

        // Update card-level radial cursor detection spotlight
        const card = e.target.closest(".cursor-detect-card");
        if (card) {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
          card.style.setProperty("--my", `${e.clientY - rect.top}px`);
        }

        // Detect dark surfaces so cursor adapts contrast cleanly
        const onDark = Boolean(
          e.target.closest("footer, #video-modal, #fullscreen-lightbox, .bg-neutral-950")
        );
        ring.classList.toggle("on-dark", onDark);
        dot.classList.toggle("on-dark", onDark);

        // Detect interactive hover state & contextual micro-label
        const interactive = e.target.closest(
          "button, a, article.cursor-pointer, tr.cursor-pointer, img.cursor-zoom-in"
        );
        if (interactive) {
          ring.classList.add("is-active");
          const ctxText = getCursorContextLabel(interactive);
          if (ctxText) {
            label.textContent = ctxText;
            label.style.opacity = "1";
          } else {
            label.style.opacity = "0";
          }

          // Subtle magnetic pull on standalone buttons (not inside large cards/modals)
          const isMagnetic =
            interactive.matches("button, a") &&
            !interactive.closest("table") &&
            interactive.offsetWidth < 340 &&
            interactive.offsetHeight < 70;
          if (isMagnetic) {
            const bRect = interactive.getBoundingClientRect();
            const dx = ((e.clientX - (bRect.left + bRect.width / 2)) / (bRect.width / 2)) * 3.5;
            const dy = ((e.clientY - (bRect.top + bRect.height / 2)) / (bRect.height / 2)) * 3.5;
            if (activeMagneticEl && activeMagneticEl !== interactive) {
              activeMagneticEl.style.transform = "";
            }
            activeMagneticEl = interactive;
            interactive.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
          }
        } else {
          ring.classList.remove("is-active");
          label.style.opacity = "0";
          if (activeMagneticEl) {
            activeMagneticEl.style.transform = "";
            activeMagneticEl = null;
          }
        }
      },
      { passive: true }
    );

    document.addEventListener("pointerdown", () => ring.classList.add("is-pressed"));
    document.addEventListener("pointerup", () => ring.classList.remove("is-pressed"));

    document.addEventListener("pointerleave", () => {
      visible = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
      label.style.opacity = "0";
      if (activeMagneticEl) {
        activeMagneticEl.style.transform = "";
        activeMagneticEl = null;
      }
    });
  }

  // =========================================================================
  // 3. GUIDED CURSOR NOTIFICATION & 10-STEP AUTONOMOUS PORTFOLIO NAVIGATOR
  // =========================================================================
  const TOUR_PROMPT_KEY = "sl-portfolio-tour-prompt-dismissed";

  const TOUR_STEPS = [
    {
      sectionId: "top",
      targetSelector: "#top h1",
      title: "01 // WELCOME",
      desc: "Hey there! Welcome to my portfolio — I'm Saimond Lin, a 4th-year CS student and aspiring Technical Project Manager. Follow my cursor and I'll walk you through my work!",
      actionLabel: null
    },
    {
      sectionId: "overview",
      targetSelector: "#overview table",
      title: "02 // MY 3-YEAR SNAPSHOT",
      desc: "Right here is my recruiter quick brief and 3-year credential index — 31 verified certificates in total (25 university + 6 industry), with 17 QR-verified credentials.",
      actionLabel: null
    },
    {
      sectionId: "about",
      targetSelector: "#capability-matrix",
      title: "03 // HOW I WORK & MY STACK",
      desc: "This is my delivery approach and 6-pillar matrix. I bridge IT project management and systems analysis with hands-on PHP, Python, SQL, Agile SDLC, and UI/UX work.",
      actionLabel: null
    },
    {
      sectionId: "projects",
      targetSelector: "#featured-projects-list > article:first-child",
      title: "04 // FEATURED PROJECTS",
      desc: "Check out my flagship projects! I led both the Virtual Museum web team and teaser video crew, owned QA for AACCUP accreditation, and led COSMOS to a 4.89/5.0 UTAUT rating.",
      actionLabel: "▶ Watch Virtual Museum Teaser",
      onAction: () => {
        pauseTourForUserAction();
        if (typeof window.openProjectVideo === "function") {
          window.openProjectVideo("PROJ-02");
        }
      }
    },
    {
      sectionId: "clusters",
      targetSelector: "#program-clusters-grid",
      title: "05 // HOW MY LEADERSHIP GREW",
      desc: "Look at these three program clusters — like how I started on the CS E-Games organizing committee in 2024 and grew into chairing it in 2025 and 2026. Click any badge to inspect!",
      actionLabel: "Inspect COS Week Co-Chair Cert →",
      onAction: () => {
        pauseTourForUserAction();
        if (typeof window.openDetailById === "function") {
          window.openDetailById("CERT-11");
        }
      }
    },
    {
      sectionId: "leadership",
      targetSelector: "#leadership-timeline article",
      title: "06 // EXECUTIVE LEADERSHIP",
      desc: "Here's my student leadership timeline! In A.Y. 2025–2026 I held three concurrent executive roles across COSSB, SRO, and TIPA — coordinating directly with DOST-ASTI and DICT.",
      actionLabel: "Inspect Executive Cert (CERT-01) →",
      onAction: () => {
        pauseTourForUserAction();
        if (typeof window.openDetailById === "function") {
          window.openDetailById("CERT-01", "leadership");
        }
      }
    },
    {
      sectionId: "archive",
      targetSelector: "#filter-year-group",
      title: "07 // ALL 17 EVENT CERTS",
      desc: "All 17 of my event and committee certificates live right here! Try filtering by Academic Year, PM Role, or QR-Verified status — or switch to the Index Table view.",
      actionLabel: "Try QR-Verified Filter",
      onAction: () => {
        pauseTourForUserAction();
        const toggle = document.getElementById("qr-only-toggle");
        if (toggle) {
          toggle.checked = !toggle.checked;
          toggle.dispatchEvent(new Event("change"));
        }
      }
    },
    {
      sectionId: "certifications",
      targetSelector: "#badges-grid",
      title: "08 // INDUSTRY CERTS & BADGES",
      desc: "Here are my 6 industry credentials from DOST-ASTI, Google, and Cisco alongside my 4 official badges. Click any badge or card to view the full uncropped scan!",
      actionLabel: "Open Google Data Analytics Cert →",
      onAction: () => {
        pauseTourForUserAction();
        if (typeof window.openDetailById === "function") {
          window.openDetailById("IND-03", "industry");
        }
      }
    },
    {
      sectionId: "attachments",
      targetSelector: "#attachments .grid",
      title: "09 // DIRECT ATTACHMENTS VAULT",
      desc: "Need quick access to my files? Grab my updated 2-page CV PDF, play our Virtual Museum teaser, watch the AACCUP output video, or inspect the COSMOS UI right here.",
      actionLabel: "Preview My Updated CV (PDF) →",
      onAction: () => {
        pauseTourForUserAction();
        if (typeof window.openCvModal === "function") {
          window.openCvModal();
        }
      }
    },
    {
      sectionId: "contact",
      targetSelector: "#contact-form",
      title: "10 // THANKS FOR TOURING!",
      desc: "That's the whole site! Thanks for walking through my portfolio with me. Send me a message here, copy my email, or explore freely — and feel free to turn on LO-FI beats below!",
      actionLabel: "Copy My Email (saimondlin8@gmail.com)",
      onAction: () => {
        if (typeof window.copyEmail === "function") {
          window.copyEmail();
        }
      }
    }
  ];

  const tour = {
    active: false,
    stepIndex: 0,
    autoplay: true,
    timer: null,
    typingTimer: null,
    highlightedEl: null,
    repositionTimer: null
  };

  function syncUtilityBarMobileVisibility() {
    const bar = document.getElementById("floating-utility-bar");
    const promptEl = document.getElementById("tour-prompt-toast");
    if (!bar) return;

    const isNarrow = window.innerWidth < 860;
    const promptVisible = Boolean(promptEl && !promptEl.classList.contains("hidden"));

    if (isNarrow && promptVisible) {
      bar.style.transform = "translateY(120px)";
      bar.style.opacity = "0";
      bar.style.pointerEvents = "none";
    } else {
      bar.style.transform = "";
      bar.style.opacity = "";
      bar.style.pointerEvents = "";
    }
  }

  function clearTourHighlight() {
    if (tour.highlightedEl) {
      tour.highlightedEl.classList.remove("tour-highlight-target");
      tour.highlightedEl = null;
    }
  }

  function stopTypingSpeech() {
    if (tour.typingTimer) {
      clearInterval(tour.typingTimer);
      tour.typingTimer = null;
    }
  }

  function typeTourSpeech(fullText) {
    stopTypingSpeech();
    const descEl = document.getElementById("tour-step-desc");
    const caretEl = document.getElementById("guide-typing-caret");
    if (!descEl) return;

    if (prefersReducedMotion) {
      descEl.textContent = fullText;
      if (caretEl) caretEl.classList.add("is-done");
      return;
    }

    descEl.textContent = "";
    if (caretEl) caretEl.classList.remove("is-done");

    let pos = 0;
    tour.typingTimer = setInterval(() => {
      pos += 2;
      if (pos >= fullText.length) {
        descEl.textContent = fullText;
        stopTypingSpeech();
        if (caretEl) caretEl.classList.add("is-done");
      } else {
        descEl.textContent = fullText.slice(0, pos);
      }
    }, 24);
  }

  function moveGuideCursorToElement(el) {
    const guide = document.getElementById("guide-cursor");
    const bubble = document.getElementById("guide-bubble");
    if (!guide || !el) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = el.getBoundingClientRect();

    let targetX;
    let targetY;

    if (vw < 640) {
      // Mobile: keep cursor cleanly left-anchored so attached speech bubble fits 100% inside viewport
      targetX = 14;
      targetY = Math.max(82, Math.min(vh - 280, rect.top + 18));
      guide.classList.remove("bubble-left");
      guide.classList.toggle("bubble-above", targetY > vh - 260);
    } else {
      // Desktop/Tablet: glide right onto the focal element and flip bubble away from screen edges
      const bubbleW = bubble ? bubble.offsetWidth || 340 : 340;
      const bubbleH = bubble ? bubble.offsetHeight || 225 : 225;

      const rawX = rect.left + Math.min(rect.width * 0.48, Math.max(40, rect.width - 80));
      const rawY = rect.top + Math.min(rect.height * 0.3, 95);

      targetX = Math.max(28, Math.min(vw - 44, rawX));
      targetY = Math.max(88, Math.min(vh - 96, rawY));

      const placeLeft = targetX + bubbleW + 40 > vw;
      const placeAbove = targetY + bubbleH + 34 > vh;

      // Ensure flipping left still leaves full room for bubble
      if (placeLeft && targetX < bubbleW + 24) {
        targetX = Math.min(vw - 36, bubbleW + 32);
      }
      if (placeAbove && targetY < bubbleH + 92) {
        targetY = Math.max(92, Math.min(vh - bubbleH - 40, targetY));
      }

      guide.classList.toggle("bubble-left", placeLeft);
      guide.classList.toggle("bubble-above", placeAbove);
    }

    guide.classList.add("is-visible");
    guide.style.transform = `translate3d(${Math.round(targetX)}px, ${Math.round(targetY)}px, 0)`;

    // Trigger crisp click pulse on arrival
    guide.classList.remove("is-clicking");
    setTimeout(() => {
      if (!tour.active) return;
      guide.classList.add("is-clicking");
    }, 780);
  }

  function scheduleTourAutoplay() {
    if (tour.timer) {
      clearTimeout(tour.timer);
      tour.timer = null;
    }
    if (!tour.active || !tour.autoplay) return;
    if (tour.stepIndex >= TOUR_STEPS.length - 1) return;

    tour.timer = setTimeout(() => {
      if (tour.active && tour.autoplay) {
        goToTourStep(tour.stepIndex + 1);
      }
    }, 7600);
  }

  function pauseTourForUserAction() {
    if (!tour.active) return;
    tour.autoplay = false;
    if (tour.timer) {
      clearTimeout(tour.timer);
      tour.timer = null;
    }
    updateTourControlsUi();
  }

  function updateTourControlsUi() {
    const pauseBtn = document.getElementById("tour-pause-btn");
    const autoStatus = document.getElementById("tour-auto-status");
    const prevBtn = document.getElementById("tour-prev-btn");
    const nextBtn = document.getElementById("tour-next-btn");

    if (pauseBtn) {
      pauseBtn.textContent = tour.autoplay ? "Pause" : "Resume";
    }
    if (autoStatus) {
      autoStatus.textContent = tour.autoplay ? "AUTO" : "MANUAL";
    }
    if (prevBtn) {
      prevBtn.disabled = tour.stepIndex === 0;
      prevBtn.classList.toggle("opacity-40", tour.stepIndex === 0);
    }
    if (nextBtn) {
      nextBtn.textContent =
        tour.stepIndex >= TOUR_STEPS.length - 1 ? "Done ✓" : "Next →";
    }
  }

  function goToTourStep(index) {
    if (index < 0) index = 0;
    if (index >= TOUR_STEPS.length) {
      stopGuidedTour();
      return;
    }

    tour.stepIndex = index;
    const step = TOUR_STEPS[index];
    const isLast = index === TOUR_STEPS.length - 1;

    // Update attached cursor speech bubble header & progress bar
    const num = String(index + 1).padStart(2, "0");
    const total = String(TOUR_STEPS.length).padStart(2, "0");
    document.getElementById("tour-step-counter").textContent = `${num}/${total}`;
    document.getElementById("tour-step-title").textContent = step.title;
    document.getElementById("tour-progress-bar").style.width = `${
      ((index + 1) / TOUR_STEPS.length) * 100
    }%`;

    const actionWrap = document.getElementById("tour-step-action-wrap");
    const actionBtn = document.getElementById("tour-step-action-btn");
    if (step.actionLabel && step.onAction) {
      actionBtn.textContent = step.actionLabel;
      actionBtn.onclick = step.onAction;
      actionWrap.classList.remove("hidden");
    } else {
      actionWrap.classList.add("hidden");
    }

    updateTourControlsUi();
    typeTourSpeech(step.desc);

    // Locate target section & focal element
    const sectionEl = document.getElementById(step.sectionId);
    const targetEl = document.querySelector(step.targetSelector) || sectionEl;

    if (sectionEl) {
      sectionEl.classList.add("in-view");
      sectionEl.querySelectorAll(".stagger-item").forEach((el) => el.classList.add("is-shown"));
      sectionEl.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: index === 0 ? "start" : "center"
      });
    }

    clearTourHighlight();
    if (targetEl) {
      tour.highlightedEl = targetEl;
      targetEl.classList.add("tour-highlight-target");
    }

    // Play arrival musical arpeggio
    playTourStepChord(isLast);

    // Glide cursor + attached speech bubble right onto the highlighted section
    if (tour.repositionTimer) clearTimeout(tour.repositionTimer);
    tour.repositionTimer = setTimeout(() => {
      if (!tour.active) return;
      moveGuideCursorToElement(targetEl || sectionEl);
    }, 460);

    scheduleTourAutoplay();
  }

  window.dismissTourPrompt = function () {
    const promptEl = document.getElementById("tour-prompt-toast");
    if (promptEl) promptEl.classList.add("hidden");
    try {
      sessionStorage.setItem(TOUR_PROMPT_KEY, "true");
    } catch (e) {
      // ignore
    }
    syncUtilityBarMobileVisibility();
  };

  window.startGuidedTour = function () {
    // Hide welcome prompt if open
    const promptEl = document.getElementById("tour-prompt-toast");
    if (promptEl) promptEl.classList.add("hidden");
    try {
      sessionStorage.setItem(TOUR_PROMPT_KEY, "true");
    } catch (e) {
      // ignore
    }

    ensureAudioContext();
    tour.active = true;
    tour.autoplay = true;

    const bubble = document.getElementById("guide-bubble");
    if (bubble) {
      bubble.classList.remove("hidden");
    }

    syncUtilityBarMobileVisibility();
    goToTourStep(0);
  };

  window.stopGuidedTour = function () {
    tour.active = false;
    tour.autoplay = false;
    stopTypingSpeech();
    if (tour.timer) {
      clearTimeout(tour.timer);
      tour.timer = null;
    }
    if (tour.repositionTimer) {
      clearTimeout(tour.repositionTimer);
      tour.repositionTimer = null;
    }
    clearTourHighlight();

    const guide = document.getElementById("guide-cursor");
    if (guide) {
      guide.classList.remove("is-visible", "is-clicking", "bubble-left", "bubble-above");
    }

    const bubble = document.getElementById("guide-bubble");
    if (bubble) {
      bubble.classList.add("hidden");
    }

    playModalCloseChord();
    syncUtilityBarMobileVisibility();
  };

  window.tourNextStep = function () {
    if (!tour.active) return;
    if (tour.stepIndex >= TOUR_STEPS.length - 1) {
      stopGuidedTour();
    } else {
      goToTourStep(tour.stepIndex + 1);
    }
  };

  window.tourPrevStep = function () {
    if (!tour.active || tour.stepIndex <= 0) return;
    goToTourStep(tour.stepIndex - 1);
  };

  window.toggleTourAutoplay = function () {
    if (!tour.active) return;
    tour.autoplay = !tour.autoplay;
    updateTourControlsUi();
    if (tour.autoplay) {
      scheduleTourAutoplay();
    } else if (tour.timer) {
      clearTimeout(tour.timer);
      tour.timer = null;
    }
  };

  // Pause auto-advance if visitor manually scrolls with mouse wheel / touch so it never fights them
  window.addEventListener(
    "wheel",
    () => {
      if (tour.active && tour.autoplay) {
        pauseTourForUserAction();
      }
    },
    { passive: true }
  );

  // Close tour cleanly with Escape if no higher modal is open
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !tour.active) return;
    const anyModalOpen = ["fullscreen-lightbox", "video-modal", "cv-modal", "detail-modal"].some(
      (id) => {
        const el = document.getElementById(id);
        return el && !el.classList.contains("hidden");
      }
    );
    if (!anyModalOpen) {
      stopGuidedTour();
    }
  });

  window.addEventListener("resize", () => {
    syncUtilityBarMobileVisibility();
    if (tour.active && tour.highlightedEl) {
      moveGuideCursorToElement(tour.highlightedEl);
    }
  });

  // Show welcome guided-cursor prompt smoothly after preloader finishes
  function scheduleWelcomePrompt(delayMs) {
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(TOUR_PROMPT_KEY) === "true";
    } catch (e) {
      // ignore
    }
    if (dismissed) return;

    setTimeout(() => {
      if (tour.active) return;
      const promptEl = document.getElementById("tour-prompt-toast");
      if (promptEl) {
        promptEl.classList.remove("hidden");
        promptEl.classList.add("dock-enter");
        syncUtilityBarMobileVisibility();
      }
    }, typeof delayMs === "number" ? delayMs : 1100);
  }

  // =========================================================================
  // 4. SWISS TRANSITION CHOREOGRAPHY (PROGRESS BAR, STAGGER REVEALS, SWEEP)
  // =========================================================================
  function initTransitionChoreography() {
    // 1. Top hairline reading progress bar
    const progressBar = document.getElementById("scroll-progress-bar");
    if (progressBar) {
      let ticking = false;
      const updateProgress = () => {
        ticking = false;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      };
      window.addEventListener(
        "scroll",
        () => {
          if (!ticking) {
            ticking = true;
            requestAnimationFrame(updateProgress);
          }
        },
        { passive: true }
      );
      updateProgress();
    }

    // 2. Hero staggered entrance cascade
    const heroInner = document.querySelector("#top > .max-w-7xl");
    if (heroInner && !prefersReducedMotion) {
      Array.from(heroInner.children).forEach((child, idx) => {
        child.style.setProperty("--hero-delay", `${idx * 95}ms`);
        child.classList.add("hero-stagger");
      });
    }

    // 3. Hairline heading rule draw animation
    document.querySelectorAll("section .w-10.bg-neutral-950").forEach((rule) => {
      rule.classList.add("rule-draw");
    });

    // 4. Cascading staggered card reveals across all major grids
    const staggerGroups = [
      "#snapshot-grid > div",
      "#delivery-principles > div",
      "#capability-matrix > div",
      "#featured-projects-list > article",
      "#program-clusters-grid > div",
      "#leadership-timeline article",
      "#badges-grid > button",
      "#industry-certs-grid > article",
      "#honors-grid > div",
      "#attachments .grid > div"
    ];

    const allStaggerEls = [];
    staggerGroups.forEach((selector) => {
      document.querySelectorAll(selector).forEach((el, idx) => {
        el.style.setProperty("--stagger-delay", `${Math.min(idx * 65, 390)}ms`);
        el.classList.add("stagger-item");
        allStaggerEls.push(el);
      });
    });

    if ("IntersectionObserver" in window && !prefersReducedMotion) {
      const staggerObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-shown");
              staggerObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
      allStaggerEls.forEach((el) => staggerObserver.observe(el));
    } else {
      allStaggerEls.forEach((el) => el.classList.add("is-shown"));
    }

    // 5. Section-jump architectural sweep bar + arrival cue
    const sweepBar = document.getElementById("nav-sweep-bar");
    document.addEventListener("click", (e) => {
      const link = e.target.closest("a[href^='#']");
      if (!link) return;
      const hash = link.getAttribute("href");
      if (!hash || hash === "#") return;
      const targetSection = document.querySelector(hash);
      if (!targetSection) return;

      if (sweepBar && !prefersReducedMotion) {
        sweepBar.classList.remove("is-sweeping");
        void sweepBar.offsetWidth;
        sweepBar.classList.add("is-sweeping");
      }

      targetSection.classList.add("in-view");
      targetSection.querySelectorAll(".stagger-item").forEach((el) => el.classList.add("is-shown"));
      if (!prefersReducedMotion) {
        targetSection.classList.remove("section-arrived");
        void targetSection.offsetWidth;
        targetSection.classList.add("section-arrived");
      }
    });
  }

  // =========================================================================
  // 5. ANIMATED LOGO PRELOADER & SPLIT-CURTAIN PAGE TRANSITION
  // =========================================================================
  function initPreloader() {
    const preloader = document.getElementById("preloader");
    const barEl = document.getElementById("preloader-bar");
    const pctEl = document.getElementById("preloader-percent");
    const statusEl = document.getElementById("preloader-status");

    if (!preloader) {
      document.body.classList.remove("is-loading");
      scheduleWelcomePrompt(1100);
      return;
    }

    let finished = false;
    let rafId = null;

    function finishPreloader(immediate) {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);

      if (barEl) barEl.style.width = "100%";
      if (pctEl) pctEl.textContent = "100%";
      if (statusEl) statusEl.textContent = "READY // ENTERING";

      const exitDelay = immediate || prefersReducedMotion ? 0 : 180;
      setTimeout(() => {
        preloader.classList.add("is-exiting");

        // Release body lock & fire Hero staggered entrance right as curtains part
        setTimeout(() => {
          document.body.classList.remove("is-loading");
        }, immediate || prefersReducedMotion ? 0 : 240);

        // Remove preloader completely after split-curtain completes
        setTimeout(() => {
          preloader.classList.add("is-gone");
          scheduleWelcomePrompt(950);
        }, immediate || prefersReducedMotion ? 80 : 920);
      }, exitDelay);
    }

    window.skipPreloader = function () {
      finishPreloader(true);
    };

    // Allow Escape key to skip preloader cleanly
    document.addEventListener("keydown", function onPreloaderEsc(e) {
      if (finished) {
        document.removeEventListener("keydown", onPreloaderEsc);
        return;
      }
      if (e.key === "Escape") {
        finishPreloader(true);
        document.removeEventListener("keydown", onPreloaderEsc);
      }
    });

    if (prefersReducedMotion) {
      setTimeout(() => finishPreloader(true), 220);
      return;
    }

    // Smooth ~1.85s progress timeline synced with logo reveal & glint
    const duration = 1850;
    const startTime = performance.now();
    let pageLoaded = document.readyState === "complete";
    window.addEventListener("load", () => {
      pageLoaded = true;
    });

    function tick(now) {
      if (finished) return;
      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - rawProgress, 2.4);
      const pct = Math.min(100, Math.round(eased * 100));

      if (barEl) barEl.style.width = `${pct}%`;
      if (pctEl) pctEl.textContent = `${String(pct).padStart(2, "0")}%`;
      if (statusEl) {
        if (pct < 36) statusEl.textContent = "INITIALIZING PORTFOLIO";
        else if (pct < 74) statusEl.textContent = "VERIFYING 31 CREDENTIALS";
        else if (pct < 99) statusEl.textContent = "PREPARING INTERFACE";
        else statusEl.textContent = "READY // ENTERING";
      }

      if (rawProgress >= 1 && (pageLoaded || elapsed >= 2800)) {
        finishPreloader(false);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    rafId = requestAnimationFrame(tick);

    // Hard failsafe so preloader can never hang
    setTimeout(() => finishPreloader(false), 3400);
  }

  // -------------------- BOOTSTRAP --------------------
  updateAudioUi();
  initCursorDetection();
  initTransitionChoreography();
  initPreloader();
})();
