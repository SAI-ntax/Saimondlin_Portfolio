// Interactive Experience Engine — Saimond James M. Lin Portfolio
// 1. Precision Cursor Detection (Tracker + Surface Spotlight + Magnetic Pull + Click Ripples)
// 2. Musical Button Sound Synthesizer & Optional Ambient Pad (Web Audio API)
// 3. Guided Cursor Notification & 10-Step Autonomous Portfolio Navigator

(function () {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // =========================================================================
  // 1. MUSICAL WEB AUDIO SYNTHESIZER (BUTTON MUSIC + OPTIONAL AMBIENT PAD)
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
  let ambientRunning = false;
  let ambientTimer = null;
  let ambientStep = 0;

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

  // Minimalist Rhodes-like ambient chord progressions (Hz)
  const AMBIENT_CHORDS = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0]   // G6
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

  // Gentle Ambient Chord Pad Loop (toggled by user)
  function triggerAmbientChord() {
    if (!ambientRunning) return;
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const chord = AMBIENT_CHORDS[ambientStep % AMBIENT_CHORDS.length];
    ambientStep += 1;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, now);
    filter.connect(ctx.destination);

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.016, now + 1.3);
      gain.gain.linearRampToValueAtTime(0.011, now + 3.4);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.9);

      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + 5.0);
    });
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
      ambBtn.setAttribute("aria-pressed", String(ambientRunning));
      ambLbl.textContent = ambientRunning ? "MUSIC: ON" : "MUSIC: OFF";
      ambInd.className = ambientRunning
        ? "w-1.5 h-1.5 bg-emerald-600 inline-block animate-pulse"
        : "w-1.5 h-1.5 bg-neutral-300 inline-block";
      ambBtn.classList.toggle("text-neutral-950", ambientRunning);
      ambBtn.classList.toggle("text-neutral-600", !ambientRunning);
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
    ambientRunning = !ambientRunning;
    if (ambientRunning) {
      ensureAudioContext();
      triggerAmbientChord();
      ambientTimer = setInterval(triggerAmbientChord, 4400);
    } else if (ambientTimer) {
      clearInterval(ambientTimer);
      ambientTimer = null;
    }
    updateAudioUi();
  };

  window.PortfolioAudio = {
    select: playButtonSelectMusic,
    hover: playHoverTick,
    modalOpen: playModalOpenChord,
    modalClose: playModalCloseChord,
    tourStep: playTourStepChord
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
      eyebrow: "STOP 01 // INTRODUCTION",
      title: "Welcome to Saimond James M. Lin's Portfolio",
      desc: "Technical Project Manager, IT Project Coordinator & 4th-year B.S. Computer Science student at URS Morong—backed by 31 verified certificates across 3 consecutive academic years.",
      cursorTag: "START HERE",
      actionLabel: null
    },
    {
      sectionId: "overview",
      targetSelector: "#overview table",
      eyebrow: "STOP 02 // EXECUTIVE SNAPSHOT",
      title: "Recruiter Brief & 3-Year Master Index",
      desc: "A rapid executive overview of target PM roles, DOST-ASTI & DICT stakeholder experience, and the verified Academic Year certificate matrix (25 university + 6 industry = 31 total; 17 QR-verified).",
      cursorTag: "MASTER INDEX",
      actionLabel: null
    },
    {
      sectionId: "about",
      targetSelector: "#capability-matrix",
      eyebrow: "STOP 03 // COMPETENCY MATRIX",
      title: "Delivery Approach & 6-Pillar Matrix",
      desc: "Combines structured project management (scope, budgeting, QA, risk escalation) with full-stack CS engineering (PHP, Python, SQL, NFC) and live technical production.",
      cursorTag: "CAPABILITIES",
      actionLabel: null
    },
    {
      sectionId: "projects",
      targetSelector: "#featured-projects-list > article:first-child",
      eyebrow: "STOP 04 // FEATURED PROJECTS (PART III)",
      title: "Virtual Museum 4K, AACCUP QA & COSMOS",
      desc: "Inspect dual-track project delivery for the 2026 URS Morong Student Research Congress (Virtual Museum + 4K teaser video), AACCUP Level IV Phase II Accreditation (CERT-COSACCRE25001), and the COSMOS NFC platform.",
      cursorTag: "CASE STUDIES",
      actionLabel: "Play 4K Virtual Museum Teaser ▶",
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
      eyebrow: "STOP 05 // MULTI-CERT STORY TRACKS",
      title: "Flagship Program Clusters",
      desc: "Follow Saimond's multi-certificate progression across College of Science Week 2026 (5 certs), the 2-year CS E-Games Leadership Track (Committee → Chair), and CS Hackathon 2025.",
      cursorTag: "GROWTH TRACKS",
      actionLabel: "Inspect COS Week Co-Chair (CERT-11) →",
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
      eyebrow: "STOP 06 // PART I — 6 CERTIFICATES",
      title: "Student Leadership Trajectory",
      desc: "Concurrent A.Y. 2025–2026 executive roles across COSSB (PR Director), SRO (VP External Affairs), and TIPA (Business Manager), building on A.Y. 2024–2025 governance and media roles.",
      cursorTag: "LEADERSHIP (6)",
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
      eyebrow: "STOP 07 // PART II — 17 CERTIFICATES",
      title: "Interactive Events & Committee Archive",
      desc: "Filter all 17 event, chairing, technical, finance, and safety certificates by Academic Year, PM Role Type, QR-Verified status, or switch between Archival Grid and Index Table views.",
      cursorTag: "TRY FILTERS",
      actionLabel: "Toggle QR-Verified Filter Demo",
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
      eyebrow: "STOP 08 // INDUSTRY CREDENTIALS",
      title: "6 Industry Certs & 4 Digital Badges",
      desc: "Verified technical credentials from DOST-ASTI, Google Data Analytics, and Cisco Networking Academy—plus DICT and DataCamp scholarships. Click any badge to open its full certificate.",
      cursorTag: "BADGES & CERTS",
      actionLabel: "Inspect Google Data Analytics Cert →",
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
      eyebrow: "STOP 09 // DIRECT ATTACHMENTS VAULT",
      title: "Documents, 4K Video & System Visuals",
      desc: "One-click access to Saimond's 3-page Curriculum Vitae PDF, local 4K Virtual Museum teaser, published AACCUP accreditation video, and COSMOS Platform UI.",
      cursorTag: "MEDIA VAULT",
      actionLabel: "Preview Curriculum Vitae (PDF) →",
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
      eyebrow: "STOP 10 // TOUR COMPLETE",
      title: "Contact Desk & Direct Inquiry",
      desc: "You've explored the entire portfolio! Reach out directly via email, LinkedIn, GitHub, or the inquiry form right here—or restart the guided cursor anytime from the bottom-right bar.",
      cursorTag: "REACH OUT",
      actionLabel: "Copy Direct Email (saimondlin8@gmail.com)",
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
    highlightedEl: null,
    repositionTimer: null
  };

  function syncUtilityBarMobileVisibility() {
    const bar = document.getElementById("floating-utility-bar");
    const promptEl = document.getElementById("tour-prompt-toast");
    const dockEl = document.getElementById("tour-control-dock");
    if (!bar) return;

    const isNarrow = window.innerWidth < 860;
    const dockVisible =
      (promptEl && !promptEl.classList.contains("hidden")) ||
      (dockEl && !dockEl.classList.contains("hidden"));

    if (isNarrow && dockVisible) {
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

  function moveGuideCursorToElement(el, tagText) {
    const guide = document.getElementById("guide-cursor");
    const tagEl = document.getElementById("guide-cursor-tag-text");
    if (!guide || !el) return;

    if (tagEl && tagText) {
      tagEl.textContent = tagText;
    }

    const rect = el.getBoundingClientRect();
    // Aim neatly inside the upper-right / prominent focal zone of the element, clamped within viewport
    const rawX = rect.left + Math.min(rect.width * 0.62, Math.max(48, rect.width - 60));
    const rawY = rect.top + Math.min(rect.height * 0.35, 90);
    const targetX = Math.max(24, Math.min(window.innerWidth - 170, rawX));
    const targetY = Math.max(88, Math.min(window.innerHeight - 210, rawY));

    guide.classList.add("is-visible");
    guide.style.transform = `translate3d(${Math.round(targetX)}px, ${Math.round(targetY)}px, 0)`;

    // Trigger arrival pulse click effect after glide lands
    guide.classList.remove("is-clicking");
    setTimeout(() => {
      if (!tour.active) return;
      guide.classList.add("is-clicking");
    }, 820);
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
    }, 6200);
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
      pauseBtn.textContent = tour.autoplay ? "Pause" : "Resume Auto";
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
        tour.stepIndex >= TOUR_STEPS.length - 1 ? "Finish Tour ✓" : "Next Stop →";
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

    // Update narration dock text & progress bar
    const num = String(index + 1).padStart(2, "0");
    const total = String(TOUR_STEPS.length).padStart(2, "0");
    document.getElementById("tour-step-counter").textContent = `STEP ${num} / ${total}`;
    document.getElementById("tour-step-eyebrow").textContent = step.eyebrow;
    document.getElementById("tour-step-title").textContent = step.title;
    document.getElementById("tour-step-desc").textContent = step.desc;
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

    // Locate target section & focal element
    const sectionEl = document.getElementById(step.sectionId);
    const targetEl = document.querySelector(step.targetSelector) || sectionEl;

    if (sectionEl) {
      sectionEl.classList.add("in-view");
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

    // Move autonomous guide cursor after scroll settles
    if (tour.repositionTimer) clearTimeout(tour.repositionTimer);
    tour.repositionTimer = setTimeout(() => {
      if (!tour.active) return;
      moveGuideCursorToElement(targetEl || sectionEl, step.cursorTag);
    }, 480);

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

    const dock = document.getElementById("tour-control-dock");
    if (dock) {
      dock.classList.remove("hidden");
      dock.classList.add("dock-enter");
    }

    syncUtilityBarMobileVisibility();
    goToTourStep(0);
  };

  window.stopGuidedTour = function () {
    tour.active = false;
    tour.autoplay = false;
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
      guide.classList.remove("is-visible", "is-clicking");
    }

    const dock = document.getElementById("tour-control-dock");
    if (dock) {
      dock.classList.add("hidden");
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

  // Show welcome guided-cursor prompt smoothly after page load
  function scheduleWelcomePrompt() {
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
    }, 1100);
  }

  // -------------------- BOOTSTRAP --------------------
  updateAudioUi();
  initCursorDetection();
  scheduleWelcomePrompt();
})();
