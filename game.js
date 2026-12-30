/* =====================================================================
   DINO RUN — Interactive Endless Desert Runner
   Features:
   - Gradual smooth speed ramp with live speed multiplier & progress bar
   - Rich obstacle variety (cacti clusters, boulders, pterodactyls)
   - Difficulty modes (Chill / Classic / Turbo) with per-mode high scores
   - World / Visual modes (Auto / Day / Sunset / Night) with smooth lerp
   - Variable jump height, coyote time, jump buffering, duck & fast-fall
   - Near-miss bonus popups, milestones, dust particles, confetti & audio
   ===================================================================== */

(() => {
  "use strict";

  // -------------------- Logical Coordinate Space --------------------
  const WORLD_W = 960;
  const WORLD_H = 420;
  const GROUND_Y = 344;
  const DINO_X = 112;

  // -------------------- Difficulty Modes --------------------
  const DIFFICULTIES = {
    chill: {
      name: "Chill",
      baseSpeed: 310,
      maxSpeed: 760,
      accel: 8.5, // px/s per second
      gravity: 2150,
      jumpVel: -760,
      scoreRate: 10.5,
      birdUnlockScore: 220,
      spawnScale: 1.18,
    },
    classic: {
      name: "Classic",
      baseSpeed: 365,
      maxSpeed: 980,
      accel: 13.5,
      gravity: 2350,
      jumpVel: -810,
      scoreRate: 13.0,
      birdUnlockScore: 140,
      spawnScale: 1.0,
    },
    turbo: {
      name: "Turbo",
      baseSpeed: 465,
      maxSpeed: 1220,
      accel: 19.0,
      gravity: 2650,
      jumpVel: -865,
      scoreRate: 16.5,
      birdUnlockScore: 80,
      spawnScale: 0.86,
    },
  };

  // -------------------- Visual World Palettes --------------------
  const PALETTES = {
    day: {
      skyTop: [148, 210, 232],
      skyMid: [224, 238, 224],
      skyBot: [248, 229, 192],
      celestial: [255, 221, 118],
      celestialGlow: [255, 210, 102],
      sunAlpha: 1,
      moonAlpha: 0,
      starAlpha: 0,
      cloud: [255, 252, 245],
      cloudAlpha: 0.86,
      farMtn: [173, 198, 192],
      midMtn: [204, 178, 144],
      dune: [225, 196, 152],
      ground: [211, 174, 126],
      groundLine: [120, 91, 58],
      pebble: [152, 118, 79],
      dino: [30, 74, 68],
      dinoBelly: [82, 156, 140],
      dinoEye: [255, 255, 255],
      dinoPupil: [20, 32, 30],
      dinoGlow: 0,
      cactus: [45, 120, 86],
      cactusDark: [29, 86, 61],
      cactusLight: [98, 176, 128],
      flower: [244, 114, 134],
      rock: [124, 106, 92],
      rockDark: [87, 72, 62],
      rockLight: [163, 144, 128],
      bird: [67, 63, 74],
      birdWing: [108, 96, 112],
      dust: [189, 156, 114],
      speedLine: [255, 255, 255],
    },
    sunset: {
      skyTop: [72, 46, 98],
      skyMid: [194, 92, 110],
      skyBot: [252, 178, 112],
      celestial: [255, 168, 92],
      celestialGlow: [255, 118, 96],
      sunAlpha: 1,
      moonAlpha: 0,
      starAlpha: 0.32,
      cloud: [255, 194, 168],
      cloudAlpha: 0.56,
      farMtn: [108, 64, 96],
      midMtn: [130, 68, 86],
      dune: [156, 78, 82],
      ground: [118, 62, 68],
      groundLine: [66, 32, 42],
      pebble: [86, 44, 52],
      dino: [36, 26, 40],
      dinoBelly: [244, 114, 134],
      dinoEye: [255, 232, 200],
      dinoPupil: [26, 16, 28],
      dinoGlow: 0.2,
      cactus: [48, 30, 52],
      cactusDark: [28, 16, 32],
      cactusLight: [176, 86, 108],
      flower: [253, 214, 112],
      rock: [76, 46, 60],
      rockDark: [48, 26, 38],
      rockLight: [132, 78, 92],
      bird: [38, 22, 40],
      birdWing: [104, 52, 78],
      dust: [232, 138, 112],
      speedLine: [255, 214, 180],
    },
    night: {
      skyTop: [10, 16, 34],
      skyMid: [19, 32, 62],
      skyBot: [34, 54, 88],
      celestial: [226, 238, 255],
      celestialGlow: [125, 190, 255],
      sunAlpha: 0,
      moonAlpha: 1,
      starAlpha: 1,
      cloud: [96, 128, 168],
      cloudAlpha: 0.22,
      farMtn: [20, 31, 56],
      midMtn: [26, 40, 68],
      dune: [32, 48, 78],
      ground: [22, 34, 56],
      groundLine: [94, 148, 196],
      pebble: [52, 78, 112],
      dino: [142, 224, 248],
      dinoBelly: [56, 189, 248],
      dinoEye: [10, 18, 36],
      dinoPupil: [224, 248, 255],
      dinoGlow: 0.6,
      cactus: [46, 168, 146],
      cactusDark: [24, 108, 96],
      cactusLight: [110, 231, 206],
      flower: [244, 146, 190],
      rock: [76, 98, 128],
      rockDark: [44, 60, 84],
      rockLight: [132, 164, 200],
      bird: [186, 214, 244],
      birdWing: [112, 152, 198],
      dust: [112, 164, 212],
      speedLine: [160, 220, 255],
    },
  };

  const THEME_ORDER = ["auto", "day", "sunset", "night"];
  const WORLD_PHASES = ["day", "sunset", "night"];
  const THEME_META = {
    auto: { label: "Auto", icon: "◐" },
    day: { label: "Day", icon: "☀" },
    sunset: { label: "Sunset", icon: "🌇" },
    night: { label: "Night", icon: "☾" },
  };

  // -------------------- Helpers --------------------
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const rgb = (c, a = 1) =>
    a >= 1
      ? `rgb(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0})`
      : `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a.toFixed(3)})`;

  function lerpPalette(from, to, t) {
    const out = {};
    for (const key in from) {
      if (Array.isArray(from[key])) {
        out[key] = [
          lerp(from[key][0], to[key][0], t),
          lerp(from[key][1], to[key][1], t),
          lerp(from[key][2], to[key][2], t),
        ];
      } else {
        out[key] = lerp(from[key], to[key], t);
      }
    }
    return out;
  }

  function clonePalette(p) {
    const out = {};
    for (const key in p) {
      out[key] = Array.isArray(p[key]) ? [...p[key]] : p[key];
    }
    return out;
  }

  // -------------------- Web Audio Synthesizer --------------------
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem("dino_muted") === "1";
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggle() {
      this.muted = !this.muted;
      localStorage.setItem("dino_muted", this.muted ? "1" : "0");
      if (!this.muted) {
        this.unlock();
        this.beep(520, 680, 0.07, "triangle", 0.08);
      }
      return this.muted;
    }

    beep(fStart, fEnd, dur, type = "triangle", gain = 0.1, delay = 0) {
      if (this.muted || !this.ctx) return;
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, now);
      if (fEnd !== fStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), now + dur);
      }
      vol.gain.setValueAtTime(0.0001, now);
      vol.gain.linearRampToValueAtTime(gain, now + 0.01);
      vol.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    jump() {
      this.beep(290, 560, 0.11, "triangle", 0.11);
    }

    land() {
      this.beep(130, 68, 0.06, "sine", 0.08);
    }

    duck() {
      this.beep(220, 150, 0.05, "sine", 0.045);
    }

    milestone() {
      this.beep(587, 587, 0.09, "triangle", 0.09, 0);
      this.beep(880, 880, 0.14, "triangle", 0.09, 0.09);
    }

    nearMiss() {
      this.beep(740, 1020, 0.09, "sine", 0.06);
    }

    modeChange() {
      this.beep(360, 620, 0.14, "sine", 0.06);
    }

    newRecord() {
      this.beep(523, 523, 0.1, "triangle", 0.09, 0);
      this.beep(659, 659, 0.1, "triangle", 0.09, 0.09);
      this.beep(784, 784, 0.1, "triangle", 0.09, 0.18);
      this.beep(1046, 1046, 0.24, "triangle", 0.1, 0.27);
    }

    gameOver() {
      this.beep(260, 160, 0.14, "sawtooth", 0.08, 0);
      this.beep(160, 82, 0.26, "sawtooth", 0.08, 0.12);
    }
  }

  // -------------------- DOM References --------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const scoreEl = document.getElementById("scoreValue");
  const highScoreEl = document.getElementById("highScoreValue");
  const scorePill = scoreEl.closest(".hud-pill");
  const speedEl = document.getElementById("speedValue");
  const speedFillEl = document.getElementById("speedFill");
  const worldPhaseLabel = document.getElementById("worldPhaseLabel");

  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");

  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const pauseRestartBtn = document.getElementById("pauseRestartBtn");
  const pauseToggle = document.getElementById("pauseToggle");
  const pauseIcon = document.getElementById("pauseIcon");
  const playIcon = document.getElementById("playIcon");

  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");
  const themeLabel = document.getElementById("themeLabel");

  const soundToggle = document.getElementById("soundToggle");
  const soundIconOn = document.getElementById("soundIconOn");
  const soundIconOff = document.getElementById("soundIconOff");

  const duckBtn = document.getElementById("duckBtn");
  const jumpBtn = document.getElementById("jumpBtn");
  const diffBtns = Array.from(document.querySelectorAll(".seg-btn[data-difficulty]"));

  const finalScoreEl = document.getElementById("finalScore");
  const finalBestEl = document.getElementById("finalBest");
  const finalModeNameEl = document.getElementById("finalModeName");
  const finalSpeedEl = document.getElementById("finalSpeed");
  const finalDodgedEl = document.getElementById("finalDodged");
  const newRecordBadge = document.getElementById("newRecordBadge");
  const gameOverChip = document.getElementById("gameOverChip");
  const toastEl = document.getElementById("toast");

  // -------------------- State --------------------
  const sfx = new SoundFX();

  let state = "start"; // "start" | "playing" | "paused" | "gameover"
  let difficultyKey = localStorage.getItem("dino_difficulty") || "classic";
  if (!DIFFICULTIES[difficultyKey]) difficultyKey = "classic";

  let themeMode = localStorage.getItem("dino_theme_mode") || "auto";
  if (!THEME_ORDER.includes(themeMode)) themeMode = "auto";

  let activeWorldPhase = themeMode === "auto" ? "day" : themeMode;
  let currentPalette = clonePalette(PALETTES[activeWorldPhase]);
  let targetPalette = PALETTES[activeWorldPhase];
  let paletteLerpStart = clonePalette(PALETTES[activeWorldPhase]);
  let paletteLerpT = 1;

  let highScores = {};
  try {
    highScores = JSON.parse(localStorage.getItem("dino_highscores") || "{}");
  } catch {
    highScores = {};
  }

  let score = 0;
  let bonusScore = 0;
  let lastDisplayScore = 0;
  let lastMilestone = 0;
  let lastPhaseIdx = 0;
  let obstaclesDodged = 0;
  let peakSpeedMult = 1;
  let runRecordBroken = false;
  let speed = DIFFICULTIES[difficultyKey].baseSpeed;
  let elapsed = 0;
  let groundScroll = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let gameOverCooldown = 0;
  let flashAlpha = 0;
  let toastTimer = null;

  // Input flags
  let jumpHeld = false;
  let duckHeld = false;
  let jumpBufferTimer = 0;
  let coyoteTimer = 0;

  // Dino entity
  const dino = {
    x: DINO_X,
    y: GROUND_Y, // bottom y position
    vy: 0,
    grounded: true,
    ducking: false,
    standW: 44,
    standH: 52,
    duckW: 58,
    duckH: 30,
    squashX: 1,
    squashY: 1,
    runFrame: 0,
    blinkTimer: 2.5,
    blinking: false,
    stunned: false,
  };

  // World entities
  let obstacles = [];
  let spawnTimer = 0.9;
  let particles = [];
  let floatingTexts = [];
  let speedLines = [];
  let clouds = [];
  let stars = [];
  let shootingStars = [];
  let pebbles = [];

  // -------------------- Init Static Scenic Data --------------------
  function initScenery() {
    clouds = [];
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: rand(0, WORLD_W),
        y: rand(46, 152),
        w: rand(64, 130),
        h: rand(18, 30),
        speed: rand(12, 26),
        depth: rand(0.55, 1),
      });
    }

    stars = [];
    for (let i = 0; i < 56; i++) {
      stars.push({
        x: rand(10, WORLD_W - 10),
        y: rand(14, GROUND_Y - 120),
        r: rand(0.8, 2.2),
        phase: rand(0, Math.PI * 2),
        twinkleSpeed: rand(1.4, 3.6),
      });
    }

    pebbles = [];
    for (let i = 0; i < 42; i++) {
      pebbles.push({
        x: rand(0, WORLD_W),
        y: GROUND_Y + rand(8, 56),
        w: rand(3, 12),
        h: rand(1.5, 3.2),
        alpha: rand(0.35, 0.8),
      });
    }

    speedLines = [];
    for (let i = 0; i < 12; i++) {
      speedLines.push({
        x: rand(0, WORLD_W),
        y: rand(70, GROUND_Y - 18),
        len: rand(34, 92),
        speedMult: rand(1.3, 2.0),
      });
    }
  }

  // -------------------- HiDPI Canvas Resize --------------------
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }

  // -------------------- UI Helpers --------------------
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 1800);
  }

  function updateSoundUI() {
    soundIconOn.classList.toggle("hidden", sfx.muted);
    soundIconOff.classList.toggle("hidden", !sfx.muted);
  }

  function updateDifficultyUI() {
    diffBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.difficulty === difficultyKey);
    });
    highScoreEl.textContent = formatScore(getBest());
  }

  function setWorldPhase(phase, announce = false) {
    if (activeWorldPhase === phase && paletteLerpT >= 1) return;
    activeWorldPhase = phase;
    paletteLerpStart = clonePalette(currentPalette);
    targetPalette = PALETTES[phase];
    paletteLerpT = 0;
    document.documentElement.setAttribute("data-theme", phase);
    worldPhaseLabel.textContent = phase.toUpperCase();
    if (announce) {
      const icons = { day: "☀", sunset: "🌇", night: "☾" };
      showToast(`${icons[phase] || ""} ${phase.toUpperCase()} MODE`);
      sfx.modeChange();
    }
  }

  function updateThemeButtonUI() {
    const meta = THEME_META[themeMode];
    themeIcon.textContent = meta.icon;
    themeLabel.textContent = meta.label;
  }

  function cycleThemeMode() {
    sfx.unlock();
    const idx = THEME_ORDER.indexOf(themeMode);
    themeMode = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    localStorage.setItem("dino_theme_mode", themeMode);
    updateThemeButtonUI();

    if (themeMode === "auto") {
      const autoPhase = WORLD_PHASES[Math.floor(score / 400) % WORLD_PHASES.length];
      setWorldPhase(autoPhase, false);
      showToast("◐ AUTO CYCLE MODE");
      sfx.modeChange();
    } else {
      setWorldPhase(themeMode, true);
    }
  }

  function setDifficulty(key) {
    if (!DIFFICULTIES[key] || key === difficultyKey) return;
    sfx.unlock();
    difficultyKey = key;
    localStorage.setItem("dino_difficulty", key);
    updateDifficultyUI();
    showToast(`MODE: ${DIFFICULTIES[key].name.toUpperCase()}`);
    sfx.modeChange();

    if (state === "playing" || state === "paused") {
      startGame();
    } else {
      speed = DIFFICULTIES[key].baseSpeed;
      updateHUD();
    }
  }

  function getBest() {
    return highScores[difficultyKey] || 0;
  }

  function saveBest(val) {
    if (val > getBest()) {
      highScores[difficultyKey] = val;
      localStorage.setItem("dino_highscores", JSON.stringify(highScores));
      return true;
    }
    return false;
  }

  function formatScore(n) {
    return String(Math.floor(n)).padStart(5, "0");
  }

  function updateHUD() {
    const diff = DIFFICULTIES[difficultyKey];
    const displayScore = Math.floor(score);
    scoreEl.textContent = formatScore(displayScore);
    highScoreEl.textContent = formatScore(Math.max(getBest(), displayScore));

    const mult = speed / diff.baseSpeed;
    speedEl.textContent = `${mult.toFixed(1)}x`;
    const pct = clamp((speed - diff.baseSpeed) / (diff.maxSpeed - diff.baseSpeed), 0, 1);
    speedFillEl.style.width = `${Math.round(8 + pct * 92)}%`;
  }

  function updatePauseButtonUI() {
    const canPause = state === "playing" || state === "paused";
    pauseToggle.disabled = !canPause;
    pauseIcon.classList.toggle("hidden", state === "paused");
    playIcon.classList.toggle("hidden", state !== "paused");
  }

  // -------------------- Particle & Text Helpers --------------------
  function spawnDust(x, y, count = 6, spread = 1) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: x + rand(-8, 8),
        y: y + rand(-3, 2),
        vx: rand(-90, -25) * spread + (Math.random() - 0.5) * 40,
        vy: rand(-75, -18) * spread,
        size: rand(2.5, 6),
        life: 0,
        maxLife: rand(0.28, 0.55),
        kind: "dust",
      });
    }
  }

  function spawnBurst(x, y, count = 18, paletteColors = null) {
    const colors = paletteColors || ["#f59e0b", "#10b981", "#38bdf8", "#f43f5e", "#a78bfa"];
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(80, 290);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - rand(40, 140),
        size: rand(3.5, 7),
        rot: rand(0, Math.PI * 2),
        rotSpd: rand(-8, 8),
        life: 0,
        maxLife: rand(0.6, 1.15),
        color: colors[i % colors.length],
        kind: "confetti",
      });
    }
  }

  function spawnFloatingText(text, x, y, color = null) {
    floatingTexts.push({
      text,
      x,
      y,
      vy: -56,
      life: 0,
      maxLife: 0.9,
      color,
    });
  }

  // -------------------- Game Lifecycle --------------------
  function resetRun() {
    const diff = DIFFICULTIES[difficultyKey];
    score = 0;
    bonusScore = 0;
    lastDisplayScore = 0;
    lastMilestone = 0;
    lastPhaseIdx = 0;
    obstaclesDodged = 0;
    peakSpeedMult = 1;
    runRecordBroken = false;
    speed = diff.baseSpeed;
    obstacles = [];
    particles = [];
    floatingTexts = [];
    shootingStars = [];
    spawnTimer = 0.85;
    shakeTime = 0;
    flashAlpha = 0;
    jumpBufferTimer = 0;
    coyoteTimer = 0;

    dino.y = GROUND_Y;
    dino.vy = 0;
    dino.grounded = true;
    dino.ducking = duckHeld;
    dino.squashX = 1;
    dino.squashY = 1;
    dino.runFrame = 0;
    dino.stunned = false;

    if (themeMode === "auto") {
      setWorldPhase("day", false);
    }
    updateHUD();
  }

  function startGame() {
    sfx.unlock();
    resetRun();
    state = "playing";
    startOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    updatePauseButtonUI();
    canvas.focus({ preventScroll: true });
    // Gentle launch hop sparkle
    spawnDust(dino.x - 10, GROUND_Y, 8, 1.1);
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
      updatePauseButtonUI();
    } else if (state === "paused") {
      state = "playing";
      pauseOverlay.classList.add("hidden");
      lastTimestamp = performance.now();
      updatePauseButtonUI();
      canvas.focus({ preventScroll: true });
    }
  }

  function triggerGameOver() {
    state = "gameover";
    gameOverCooldown = 0.34;
    dino.stunned = true;
    shakeTime = 0.28;
    shakeMag = 9;
    flashAlpha = 0.35;
    sfx.gameOver();

    const finalInt = Math.floor(score);
    const isNewBest = saveBest(finalInt) || runRecordBroken;
    if (isNewBest && finalInt > 0) {
      spawnBurst(dino.x + 20, dino.y - 40, 28);
      sfx.newRecord();
    }

    spawnDust(dino.x + 12, dino.y - 10, 14, 1.6);

    finalScoreEl.textContent = finalInt.toLocaleString();
    finalBestEl.textContent = getBest().toLocaleString();
    finalModeNameEl.textContent = DIFFICULTIES[difficultyKey].name;
    finalSpeedEl.textContent = `${peakSpeedMult.toFixed(1)}x`;
    finalDodgedEl.textContent = obstaclesDodged.toLocaleString();

    newRecordBadge.classList.toggle("hidden", !(isNewBest && finalInt > 0));
    gameOverChip.classList.toggle("hidden", isNewBest && finalInt > 0);
    gameOverOverlay.classList.remove("hidden");
    updateHUD();
    updatePauseButtonUI();
  }

  // -------------------- Controls --------------------
  function pressJump() {
    sfx.unlock();
    if (state === "start") {
      startGame();
      return;
    }
    if (state === "gameover") {
      if (gameOverCooldown <= 0) startGame();
      return;
    }
    if (state === "paused") {
      togglePause();
      return;
    }
    jumpHeld = true;
    jumpBufferTimer = 0.13; // generous jump buffer
  }

  function releaseJump() {
    jumpHeld = false;
    // Variable jump height: gently trim peak only when still rising strongly
    // so even a quick tap comfortably clears ground obstacles
    if (state === "playing" && dino.vy < -440) {
      dino.vy *= 0.72;
    }
  }

  function setDuck(active) {
    if (active && !duckHeld && state === "playing" && dino.grounded) {
      sfx.unlock();
      sfx.duck();
    }
    duckHeld = active;
  }

  // -------------------- Obstacle Factory --------------------
  function spawnObstacle() {
    const diff = DIFFICULTIES[difficultyKey];
    const allowBirds = score >= diff.birdUnlockScore;
    const roll = Math.random();

    if (allowBirds && roll < 0.28) {
      // Pterodactyl at 3 distinct readable altitudes
      const heights = [GROUND_Y - 26, GROUND_Y - 58, GROUND_Y - 94];
      const tier = Math.random() < 0.42 ? 1 : Math.random() < 0.72 ? 0 : 2;
      obstacles.push({
        type: "bird",
        x: WORLD_W + 40,
        y: heights[tier],
        w: 48,
        h: 28,
        flapPhase: rand(0, Math.PI * 2),
        speedBonus: speed > 520 ? rand(25, 70) : 0,
        passed: false,
        nearMissed: false,
      });
      return;
    }

    if (roll < 0.46) {
      // Desert Boulder (wide, low, distinct rounded silhouette)
      const w = rand(34, 48);
      const h = rand(24, 34);
      obstacles.push({
        type: "rock",
        x: WORLD_W + 40,
        y: GROUND_Y,
        w,
        h,
        passed: false,
        nearMissed: false,
      });
      return;
    }

    // Cactus varieties (single, double, triple cluster)
    const speedFactor = clamp((speed - diff.baseSpeed) / 380, 0, 1);
    const countRoll = Math.random();
    let count = 1;
    if (countRoll < 0.24 + speedFactor * 0.24) count = 3;
    else if (countRoll < 0.62 + speedFactor * 0.12) count = 2;

    const stems = [];
    let cursorX = 0;
    let maxH = 0;
    for (let i = 0; i < count; i++) {
      const stemW = rand(14, 19);
      const stemH = i === 1 && count === 3 ? rand(50, 62) : rand(34, 56);
      maxH = Math.max(maxH, stemH);
      stems.push({
        ox: cursorX,
        w: stemW,
        h: stemH,
        armL: Math.random() < 0.72,
        armR: Math.random() < 0.72,
        armLH: rand(0.38, 0.6),
        armRH: rand(0.32, 0.56),
        flower: Math.random() < 0.45,
      });
      cursorX += stemW + rand(4, 7);
    }

    obstacles.push({
      type: "cactus",
      x: WORLD_W + 40,
      y: GROUND_Y,
      w: cursorX - 5,
      h: maxH,
      stems,
      passed: false,
      nearMissed: false,
    });
  }

  function nextSpawnDelay() {
    const diff = DIFFICULTIES[difficultyKey];
    // Minimum clearable gap scales with current speed
    const speedNorm = speed / diff.baseSpeed;
    const baseGap = rand(0.95, 1.65) * diff.spawnScale;
    const scaled = baseGap / Math.pow(speedNorm, 0.52);
    return clamp(scaled, 0.56 * diff.spawnScale, 1.85);
  }

  // -------------------- Collision Detection --------------------
  function getDinoHitbox() {
    const w = dino.ducking ? dino.duckW : dino.standW;
    const h = dino.ducking ? dino.duckH : dino.standH;
    // Forgiving inset hitbox so grazing pixels feels fair
    return {
      x: dino.x - w / 2 + 8,
      y: dino.y - h + 6,
      w: w - 16,
      h: h - 10,
    };
  }

  function getObstacleHitbox(ob) {
    if (ob.type === "bird") {
      return {
        x: ob.x + 7,
        y: ob.y - ob.h + 7,
        w: ob.w - 14,
        h: ob.h - 12,
      };
    }
    if (ob.type === "rock") {
      return {
        x: ob.x + 6,
        y: ob.y - ob.h + 6,
        w: ob.w - 12,
        h: ob.h - 6,
      };
    }
    // cactus
    return {
      x: ob.x + 5,
      y: ob.y - ob.h + 7,
      w: ob.w - 10,
      h: ob.h - 7,
    };
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // -------------------- Update Loop --------------------
  function update(dt) {
    elapsed += dt;

    // Smooth palette crossfade
    if (paletteLerpT < 1) {
      paletteLerpT = Math.min(1, paletteLerpT + dt * 0.9);
      const eased = 1 - Math.pow(1 - paletteLerpT, 3);
      currentPalette = lerpPalette(paletteLerpStart, targetPalette, eased);
    }

    if (gameOverCooldown > 0) gameOverCooldown = Math.max(0, gameOverCooldown - dt);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.4);
    if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);

    // Idle scenic animation on Start screen
    if (state === "start") {
      const idleSpeed = 120;
      groundScroll = (groundScroll + idleSpeed * dt) % WORLD_W;
      updateCloudsAndPebbles(dt, idleSpeed);
      dino.runFrame += dt * 7;
      updateBlink(dt);
      return;
    }

    if (state === "paused") return;

    // Particles & floating texts keep animating even on gameover
    updateParticles(dt);
    updateFloatingTexts(dt);

    if (state === "gameover") return;

    // ------- Active Gameplay Update -------
    const diff = DIFFICULTIES[difficultyKey];

    // Gradual continuous speed increase
    speed = Math.min(diff.maxSpeed, speed + diff.accel * dt);
    const speedMult = speed / diff.baseSpeed;
    if (speedMult > peakSpeedMult) peakSpeedMult = speedMult;

    // Score increments proportionally with speed
    score += diff.scoreRate * (0.72 + 0.28 * speedMult) * dt;

    // Milestone chimes every 100 pts
    const currentMilestone = Math.floor(score / 100) * 100;
    if (currentMilestone >= 100 && currentMilestone > lastMilestone) {
      lastMilestone = currentMilestone;
      sfx.milestone();
      scorePill.classList.remove("pulse");
      void scorePill.offsetWidth;
      scorePill.classList.add("pulse");
      spawnFloatingText(`+${currentMilestone}`, dino.x + 12, dino.y - 78, "#f59e0b");
    }

    // Celebrate live high score crossing once per run
    const prevBest = getBest();
    if (!runRecordBroken && prevBest > 0 && Math.floor(score) > prevBest) {
      runRecordBroken = true;
      sfx.newRecord();
      showToast("★ NEW HIGH SCORE!");
      spawnBurst(dino.x + 25, dino.y - 50, 16);
    }

    // Auto world mode shift every 400 points
    if (themeMode === "auto") {
      const phaseIdx = Math.floor(score / 400) % WORLD_PHASES.length;
      if (phaseIdx !== lastPhaseIdx) {
        lastPhaseIdx = phaseIdx;
        setWorldPhase(WORLD_PHASES[phaseIdx], true);
      }
    }

    // Shooting star occasionally in Sunset/Night
    if (currentPalette.starAlpha > 0.25 && Math.random() < dt * 0.22) {
      shootingStars.push({
        x: rand(160, WORLD_W - 60),
        y: rand(24, 120),
        vx: -rand(380, 560),
        vy: rand(110, 190),
        life: 0,
        maxLife: rand(0.45, 0.72),
      });
    }

    // Update Dino timers
    if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
    if (dino.grounded) coyoteTimer = 0.085;
    else coyoteTimer = Math.max(0, coyoteTimer - dt);

    // Execute Jump (coyote + buffer aware)
    if (jumpBufferTimer > 0 && coyoteTimer > 0) {
      dino.vy = diff.jumpVel;
      dino.grounded = false;
      dino.ducking = false;
      coyoteTimer = 0;
      jumpBufferTimer = 0;
      dino.squashX = 0.8;
      dino.squashY = 1.24;
      sfx.jump();
      spawnDust(dino.x, GROUND_Y, 9, 1.15);
    }

    // Ducking & Fast-fall
    dino.ducking = dino.grounded && duckHeld;
    const gravityMult = !dino.grounded && duckHeld ? 2.15 : 1.0;

    if (!dino.grounded) {
      dino.vy += diff.gravity * gravityMult * dt;
      dino.y += dino.vy * dt;
      if (dino.y >= GROUND_Y) {
        dino.y = GROUND_Y;
        const impact = clamp(dino.vy / 850, 0.2, 1);
        dino.vy = 0;
        dino.grounded = true;
        dino.squashX = 1 + 0.22 * impact;
        dino.squashY = 1 - 0.19 * impact;
        sfx.land();
        spawnDust(dino.x, GROUND_Y, Math.round(5 + 6 * impact), 1.0);
      }
    }

    // Smooth squash & stretch recovery
    dino.squashX = lerp(dino.squashX, 1, clamp(dt * 15, 0, 1));
    dino.squashY = lerp(dino.squashY, 1, clamp(dt * 15, 0, 1));

    // Running leg cadence & subtle dust trail
    if (dino.grounded) {
      dino.runFrame += dt * (9.5 + speedMult * 4.5);
      if (Math.random() < dt * (7 + speedMult * 4)) {
        spawnDust(dino.x - 18, GROUND_Y, 1, 0.55);
      }
    }
    updateBlink(dt);

    // Scroll ground & scenery
    groundScroll = (groundScroll + speed * dt) % WORLD_W;
    updateCloudsAndPebbles(dt, speed);

    // Speed lines
    for (const sl of speedLines) {
      sl.x -= speed * sl.speedMult * dt;
      if (sl.x + sl.len < 0) {
        sl.x = WORLD_W + rand(40, 260);
        sl.y = rand(65, GROUND_Y - 18);
        sl.len = rand(36, 98);
      }
    }

    // Shooting stars
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) shootingStars.splice(i, 1);
    }

    // Obstacle Spawning
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnObstacle();
      spawnTimer = nextSpawnDelay();
    }

    // Move Obstacles & Check Collisions
    const dinoBox = getDinoHitbox();
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.x -= (speed + (ob.speedBonus || 0)) * dt;
      if (ob.type === "bird") {
        ob.flapPhase += dt * (9 + speedMult * 2.5);
      }

      const obBox = getObstacleHitbox(ob);
      if (rectsOverlap(dinoBox, obBox)) {
        triggerGameOver();
        return;
      }

      // Near-miss bonus check while jumping directly over obstacle
      if (!ob.nearMissed && !dino.grounded && dino.y < GROUND_Y - 6) {
        const horizClose = Math.abs(dino.x - (ob.x + ob.w / 2)) < ob.w * 0.5 + 10;
        const vertClose = dino.y > obBox.y - 26 && dino.y <= obBox.y + 4;
        if (horizClose && vertClose) {
          ob.nearMissed = true;
          bonusScore += 15;
          score += 15;
          sfx.nearMiss();
          spawnFloatingText("CLOSE! +15", dino.x + 8, dino.y - 68, "#38bdf8");
        }
      }

      if (!ob.passed && ob.x + ob.w < dino.x - 24) {
        ob.passed = true;
        obstaclesDodged += 1;
      }

      if (ob.x + ob.w < -60) {
        obstacles.splice(i, 1);
      }
    }

    // Update HUD smoothly
    const dispScore = Math.floor(score);
    if (dispScore !== lastDisplayScore || Math.floor(elapsed * 20) !== Math.floor((elapsed - dt) * 20)) {
      lastDisplayScore = dispScore;
      updateHUD();
    }
  }

  function updateBlink(dt) {
    dino.blinkTimer -= dt;
    if (dino.blinkTimer <= 0) {
      if (dino.blinking) {
        dino.blinking = false;
        dino.blinkTimer = rand(2.2, 4.8);
      } else {
        dino.blinking = true;
        dino.blinkTimer = 0.11;
      }
    }
  }

  function updateCloudsAndPebbles(dt, curSpeed) {
    for (const c of clouds) {
      c.x -= (c.speed + curSpeed * 0.045) * c.depth * dt;
      if (c.x + c.w < -30) {
        c.x = WORLD_W + rand(20, 140);
        c.y = rand(44, 152);
        c.w = rand(66, 134);
      }
    }

    for (const p of pebbles) {
      p.x -= curSpeed * dt;
      if (p.x + p.w < 0) {
        p.x = WORLD_W + rand(0, 80);
        p.y = GROUND_Y + rand(8, 56);
      }
    }
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "confetti") {
        p.vy += 580 * dt;
        p.rot += p.rotSpd * dt;
      } else {
        p.vy += 120 * dt;
      }
    }
  }

  function updateFloatingTexts(dt) {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.life += dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      if (ft.life >= ft.maxLife) floatingTexts.splice(i, 1);
    }
  }

  // -------------------- Rendering --------------------
  function render() {
    const cw = canvas.width;
    const ch = canvas.height;
    if (!cw || !ch) return;

    ctx.save();
    // Scale logical 960x420 space cleanly to fill canvas while preserving proportions
    const scaleX = cw / WORLD_W;
    const scaleY = ch / WORLD_H;
    ctx.scale(scaleX, scaleY);

    // Subtle screen shake on impact
    if (shakeTime > 0) {
      const power = shakeMag * (shakeTime / 0.28);
      ctx.translate((Math.random() - 0.5) * power * 2, (Math.random() - 0.5) * power * 2);
    }

    const pal = currentPalette;

    // 1. Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, rgb(pal.skyTop));
    skyGrad.addColorStop(0.56, rgb(pal.skyMid));
    skyGrad.addColorStop(1, rgb(pal.skyBot));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-20, -20, WORLD_W + 40, GROUND_Y + 25);

    // 2. Stars & Shooting Stars (Night / Sunset)
    if (pal.starAlpha > 0.01) {
      for (const st of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * st.twinkleSpeed + st.phase);
        ctx.fillStyle = `rgba(255, 250, 236, ${(pal.starAlpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const ss of shootingStars) {
        const t = 1 - ss.life / ss.maxLife;
        const grad = ctx.createLinearGradient(ss.x, ss.y, ss.x - ss.vx * 0.14, ss.y - ss.vy * 0.14);
        grad.addColorStop(0, `rgba(255,255,255,${(t * 0.9).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(ss.x - ss.vx * 0.14, ss.y - ss.vy * 0.14);
        ctx.stroke();
      }
    }

    // 3. Sun / Moon with soft glow halo
    drawCelestial(pal);

    // 4. Clouds
    drawClouds(pal);

    // 5. Parallax Mountains & Dunes
    drawParallaxRange(pal.farMtn, 0.08, 224, 58, 1.0, 210);
    drawParallaxRange(pal.midMtn, 0.16, 266, 40, 1.35, 90);
    drawParallaxRange(pal.dune, 0.30, 304, 24, 1.8, 30);

    // 6. Ground base
    ctx.fillStyle = rgb(pal.ground);
    ctx.fillRect(-20, GROUND_Y, WORLD_W + 40, WORLD_H - GROUND_Y + 30);

    // Horizon top highlight
    ctx.fillStyle = rgb(pal.groundLine);
    ctx.fillRect(-20, GROUND_Y, WORLD_W + 40, 3.2);

    // Scrolling desert pebbles & dash marks
    ctx.fillStyle = rgb(pal.pebble);
    for (const p of pebbles) {
      ctx.globalAlpha = p.alpha;
      roundRect(ctx, p.x, p.y, p.w, p.h, 1.5);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 7. Speed lines at high velocity
    const diff = DIFFICULTIES[difficultyKey];
    const speedRatio = clamp((speed - diff.baseSpeed) / (diff.maxSpeed - diff.baseSpeed), 0, 1);
    if (state === "playing" && speedRatio > 0.25) {
      const lineAlpha = (speedRatio - 0.25) * 0.32;
      ctx.strokeStyle = rgb(pal.speedLine, lineAlpha);
      ctx.lineWidth = 1.6;
      ctx.lineCap = "round";
      for (const sl of speedLines) {
        ctx.beginPath();
        ctx.moveTo(sl.x, sl.y);
        ctx.lineTo(sl.x + sl.len * (0.6 + speedRatio * 0.6), sl.y);
        ctx.stroke();
      }
    }

    // 8. Obstacles
    for (const ob of obstacles) {
      if (ob.type === "cactus") drawCactusCluster(ob, pal);
      else if (ob.type === "rock") drawRock(ob, pal);
      else drawBird(ob, pal);
    }

    // 9. Dino Ground Shadow
    const heightAboveGround = GROUND_Y - dino.y;
    const shadowScale = clamp(1 - heightAboveGround / 190, 0.32, 1);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 * shadowScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(dino.x, GROUND_Y + 4, (dino.ducking ? 29 : 22) * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 10. Dinosaur Character
    drawDino(pal);

    // 11. Dust & Confetti Particles
    for (const p of particles) {
      const alpha = 1 - p.life / p.maxLife;
      if (p.kind === "confetti") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        ctx.restore();
      } else {
        ctx.fillStyle = rgb(pal.dust, alpha * 0.68);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.6 + (1 - alpha) * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 12. Floating Bonus / Milestone Texts
    for (const ft of floatingTexts) {
      const alpha = 1 - Math.pow(ft.life / ft.maxLife, 1.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = "800 15px 'Inter', 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color || "#ffffff";
      ctx.strokeStyle = "rgba(0,0,0,0.32)";
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    // Impact Flash
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(-20, -20, WORLD_W + 40, WORLD_H + 40);
    }

    ctx.restore();
  }

  function drawCelestial(pal) {
    const cx = 770;
    const cy = activeWorldPhase === "sunset" ? 182 : 96;

    // Soft atmospheric glow
    const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
    glow.addColorStop(0, rgb(pal.celestialGlow, 0.45));
    glow.addColorStop(0.5, rgb(pal.celestialGlow, 0.12));
    glow.addColorStop(1, rgb(pal.celestialGlow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.fill();

    // Sun body
    if (pal.sunAlpha > 0.02) {
      ctx.fillStyle = rgb(pal.celestial, pal.sunAlpha);
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crescent Moon
    if (pal.moonAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = pal.moonAlpha;
      ctx.fillStyle = rgb(pal.celestial);
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fill();

      // Carve subtle shadow crescent using sky color
      ctx.fillStyle = rgb(pal.skyTop);
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 8, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawClouds(pal) {
    ctx.fillStyle = rgb(pal.cloud, pal.cloudAlpha);
    for (const c of clouds) {
      ctx.save();
      ctx.globalAlpha = c.depth * 0.9;
      const r = c.h * 0.55;
      roundRect(ctx, c.x, c.y, c.w, c.h, r);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(c.x + c.w * 0.3, c.y, r * 1.15, 0, Math.PI * 2);
      ctx.arc(c.x + c.w * 0.58, c.y - r * 0.25, r * 1.4, 0, Math.PI * 2);
      ctx.arc(c.x + c.w * 0.78, c.y + 1, r * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawParallaxRange(color, parallax, baseY, amp, freq, phaseOffset) {
    ctx.fillStyle = rgb(color);
    ctx.beginPath();
    ctx.moveTo(-20, GROUND_Y + 4);
    const offset = groundScroll * parallax + phaseOffset;
    const step = 36;
    for (let x = -20; x <= WORLD_W + 40; x += step) {
      const worldX = (x + offset) * 0.0065 * freq;
      const y =
        baseY -
        Math.sin(worldX) * amp * 0.65 -
        Math.sin(worldX * 2.15 + 1.2) * amp * 0.28 -
        Math.cos(worldX * 0.55) * amp * 0.2;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(WORLD_W + 40, GROUND_Y + 4);
    ctx.closePath();
    ctx.fill();
  }

  function drawCactusCluster(ob, pal) {
    for (const st of ob.stems) {
      const sx = ob.x + st.ox;
      const sy = ob.y - st.h;

      // Arms
      if (st.armL) {
        const ay = sy + st.h * st.armLH;
        ctx.fillStyle = rgb(pal.cactusDark);
        roundRect(ctx, sx - 10, ay, 13, 8, 4);
        ctx.fill();
        roundRect(ctx, sx - 10, ay - 14, 8, 19, 4);
        ctx.fill();
      }
      if (st.armR) {
        const ay = sy + st.h * st.armRH;
        ctx.fillStyle = rgb(pal.cactus);
        roundRect(ctx, sx + st.w - 3, ay, 13, 8, 4);
        ctx.fill();
        roundRect(ctx, sx + st.w + 2, ay - 15, 8, 20, 4);
        ctx.fill();
      }

      // Main trunk
      ctx.fillStyle = rgb(pal.cactus);
      roundRect(ctx, sx, sy, st.w, st.h + 2, st.w * 0.45);
      ctx.fill();

      // Highlight stripe
      ctx.fillStyle = rgb(pal.cactusLight, 0.55);
      roundRect(ctx, sx + 2.5, sy + 5, 3.5, st.h - 10, 2);
      ctx.fill();

      // Shadow edge
      ctx.fillStyle = rgb(pal.cactusDark, 0.45);
      roundRect(ctx, sx + st.w - 4.5, sy + 5, 3.2, st.h - 9, 2);
      ctx.fill();

      // Desert flower cap
      if (st.flower) {
        ctx.fillStyle = rgb(pal.flower);
        ctx.beginPath();
        ctx.arc(sx + st.w / 2, sy + 1, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fde68a";
        ctx.beginPath();
        ctx.arc(sx + st.w / 2, sy + 1, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawRock(ob, pal) {
    const x = ob.x;
    const y = ob.y;
    const w = ob.w;
    const h = ob.h;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y + 2);
    ctx.lineTo(x + w * 0.14, y - h * 0.68);
    ctx.lineTo(x + w * 0.44, y - h);
    ctx.lineTo(x + w * 0.82, y - h * 0.78);
    ctx.lineTo(x + w, y + 2);
    ctx.closePath();
    ctx.fillStyle = rgb(pal.rock);
    ctx.fill();

    // Sunlit facet
    ctx.beginPath();
    ctx.moveTo(x + w * 0.14, y - h * 0.68);
    ctx.lineTo(x + w * 0.44, y - h);
    ctx.lineTo(x + w * 0.56, y - h * 0.45);
    ctx.lineTo(x + w * 0.18, y - h * 0.25);
    ctx.closePath();
    ctx.fillStyle = rgb(pal.rockLight, 0.55);
    ctx.fill();

    // Dark side facet
    ctx.beginPath();
    ctx.moveTo(x + w * 0.56, y - h * 0.45);
    ctx.lineTo(x + w * 0.82, y - h * 0.78);
    ctx.lineTo(x + w, y + 2);
    ctx.lineTo(x + w * 0.48, y + 2);
    ctx.closePath();
    ctx.fillStyle = rgb(pal.rockDark, 0.55);
    ctx.fill();
    ctx.restore();
  }

  function drawBird(ob, pal) {
    const cx = ob.x + ob.w / 2;
    const cy = ob.y - ob.h / 2;
    const wingY = Math.sin(ob.flapPhase) * 14;

    ctx.save();
    ctx.translate(cx, cy);

    // Back wing
    ctx.fillStyle = rgb(pal.birdWing);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(-14, wingY - 11);
    ctx.lineTo(10, -2);
    ctx.closePath();
    ctx.fill();

    // Sleek body
    ctx.fillStyle = rgb(pal.bird);
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 7.5, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Crest & beak (facing left toward dino)
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(-27, 2);
    ctx.lineTo(-11, 5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.lineTo(4, -14);
    ctx.lineTo(2, -4);
    ctx.closePath();
    ctx.fill();

    // Front wing
    ctx.fillStyle = rgb(pal.bird);
    ctx.beginPath();
    ctx.moveTo(-2, 1);
    ctx.lineTo(6, -wingY + 2);
    ctx.lineTo(16, 1);
    ctx.closePath();
    ctx.fill();

    // Tail feather
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(25, -4);
    ctx.lineTo(23, 3);
    ctx.closePath();
    ctx.fill();

    // Crisp eye
    ctx.fillStyle = rgb(pal.dinoEye);
    ctx.beginPath();
    ctx.arc(-13, -1, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawDino(pal) {
    ctx.save();
    ctx.translate(dino.x, dino.y);
    ctx.scale(dino.squashX, dino.squashY);

    // Subtle night rim glow
    if (pal.dinoGlow > 0.05) {
      ctx.shadowColor = rgb(pal.dino, pal.dinoGlow * 0.75);
      ctx.shadowBlur = 14;
    }

    const legSwing = dino.grounded ? Math.sin(dino.runFrame) * 7.5 : 4;
    const legLiftA = dino.grounded ? Math.max(0, -Math.cos(dino.runFrame)) * 6 : 5;
    const legLiftB = dino.grounded ? Math.max(0, Math.cos(dino.runFrame)) * 6 : 2;
    const bob = dino.grounded && state === "playing" ? Math.abs(Math.sin(dino.runFrame)) * 2.2 : 0;

    if (dino.ducking) {
      // ---------- Crouched / Ducking Pose ----------
      // Back leg
      ctx.fillStyle = rgb(pal.dino);
      roundRect(ctx, -14 + legSwing * 0.5, -10 - legLiftA * 0.6, 8, 12, 3);
      ctx.fill();
      // Tail
      ctx.beginPath();
      ctx.moveTo(-18, -16);
      ctx.lineTo(-34, -22);
      ctx.lineTo(-30, -11);
      ctx.closePath();
      ctx.fill();
      // Low aerodynamic torso
      roundRect(ctx, -20, -27, 40, 19, 8);
      ctx.fill();
      // Belly accent
      ctx.fillStyle = rgb(pal.dinoBelly);
      roundRect(ctx, -10, -14, 24, 6, 3);
      ctx.fill();
      // Head extended forward
      ctx.fillStyle = rgb(pal.dino);
      roundRect(ctx, 10, -31, 24, 17, 6);
      ctx.fill();
      // Jaw accent
      ctx.fillStyle = rgb(pal.dinoBelly);
      roundRect(ctx, 16, -18, 16, 4, 2);
      ctx.fill();
      // Front leg
      ctx.fillStyle = rgb(pal.dino);
      roundRect(ctx, 2 - legSwing * 0.5, -10 - legLiftB * 0.6, 8, 12, 3);
      ctx.fill();
      // Eye
      drawDinoEye(22, -25, pal);
    } else {
      // ---------- Upright Running / Jumping Pose ----------
      // Back leg
      ctx.fillStyle = rgb(pal.dino);
      roundRect(ctx, -9 + legSwing * 0.6, -14 - legLiftA, 9, 15, 3.5);
      ctx.fill();

      // Tail sway
      const tailSway = Math.sin(dino.runFrame * 0.8) * 2.5;
      ctx.beginPath();
      ctx.moveTo(-12, -24 - bob);
      ctx.lineTo(-31, -33 - bob + tailSway);
      ctx.lineTo(-27, -18 - bob + tailSway * 0.6);
      ctx.closePath();
      ctx.fill();

      // Torso
      roundRect(ctx, -16, -40 - bob, 30, 30, 10);
      ctx.fill();

      // Cute belly patch
      ctx.fillStyle = rgb(pal.dinoBelly);
      roundRect(ctx, -3, -32 - bob, 14, 17, 6);
      ctx.fill();

      // Tiny arm
      ctx.fillStyle = rgb(pal.dino);
      roundRect(ctx, 9, -29 - bob, 10, 5, 2.5);
      ctx.fill();
      roundRect(ctx, 15, -28 - bob, 4, 8, 2);
      ctx.fill();

      // Neck & Head
      roundRect(ctx, -3, -55 - bob, 27, 21, 7);
      ctx.fill();

      // Snout accent
      ctx.fillStyle = rgb(pal.dinoBelly);
      roundRect(ctx, 8, -38 - bob, 15, 4, 2);
      ctx.fill();

      // Back spines
      ctx.fillStyle = rgb(pal.dinoBelly);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-16, -34 + i * 7 - bob);
        ctx.lineTo(-20, -31 + i * 7 - bob);
        ctx.lineTo(-16, -28 + i * 7 - bob);
        ctx.closePath();
        ctx.fill();
      }

      // Front leg
      ctx.fillStyle = rgb(pal.dino);
      roundRect(ctx, 1 - legSwing * 0.6, -14 - legLiftB, 9, 15, 3.5);
      ctx.fill();

      // Eye
      drawDinoEye(11, -48 - bob, pal);
    }

    ctx.restore();
  }

  function drawDinoEye(ex, ey, pal) {
    ctx.shadowBlur = 0;
    if (dino.stunned) {
      // Surprised X-eye on crash
      ctx.strokeStyle = rgb(pal.dinoEye);
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, ey - 3.5);
      ctx.lineTo(ex + 3.5, ey + 3.5);
      ctx.moveTo(ex + 3.5, ey - 3.5);
      ctx.lineTo(ex - 3.5, ey + 3.5);
      ctx.stroke();
      return;
    }

    if (dino.blinking) {
      ctx.strokeStyle = rgb(pal.dinoEye);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ex - 3, ey);
      ctx.lineTo(ex + 3, ey);
      ctx.stroke();
      return;
    }

    ctx.fillStyle = rgb(pal.dinoEye);
    ctx.beginPath();
    ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(pal.dinoPupil);
    ctx.beginPath();
    ctx.arc(ex + 1, ey, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(context, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + rad, y);
    context.arcTo(x + w, y, x + w, y + h, rad);
    context.arcTo(x + w, y + h, x, y + h, rad);
    context.arcTo(x, y + h, x, y, rad);
    context.arcTo(x, y, x + w, y, rad);
    context.closePath();
  }

  // -------------------- Main RAF Loop --------------------
  let lastTimestamp = performance.now();

  function loop(ts) {
    const rawDt = (ts - lastTimestamp) / 1000;
    lastTimestamp = ts;
    const dt = clamp(rawDt, 0, 0.05); // keep physics rock-solid across tab switches

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // -------------------- Event Listeners --------------------
  window.addEventListener("resize", resizeCanvas);

  window.addEventListener("keydown", (e) => {
    const code = e.code;

    if (code === "Space" || code === "ArrowUp" || code === "KeyW") {
      e.preventDefault();
      if (!e.repeat) pressJump();
      return;
    }
    if (code === "ArrowDown" || code === "KeyS") {
      e.preventDefault();
      setDuck(true);
      return;
    }
    if (e.repeat) return;

    if (code === "KeyT") {
      cycleThemeMode();
    } else if (code === "KeyM") {
      sfx.toggle();
      updateSoundUI();
    } else if (code === "KeyP" || code === "Escape") {
      togglePause();
    } else if (code === "KeyR") {
      if (state !== "start") startGame();
    } else if (code === "Digit1") {
      setDifficulty("chill");
    } else if (code === "Digit2") {
      setDifficulty("classic");
    } else if (code === "Digit3") {
      setDifficulty("turbo");
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      releaseJump();
    } else if (e.code === "ArrowDown" || e.code === "KeyS") {
      setDuck(false);
    }
  });

  // Canvas pointer click/tap to jump
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pressJump();
  });
  window.addEventListener("pointerup", () => {
    if (jumpHeld) releaseJump();
  });

  // Buttons
  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  resumeBtn.addEventListener("click", togglePause);
  pauseRestartBtn.addEventListener("click", startGame);
  pauseToggle.addEventListener("click", togglePause);
  themeToggle.addEventListener("click", () => {
    cycleThemeMode();
    themeToggle.blur();
  });

  soundToggle.addEventListener("click", () => {
    sfx.toggle();
    updateSoundUI();
    soundToggle.blur();
  });

  diffBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      setDifficulty(btn.dataset.difficulty);
      btn.blur();
    });
  });

  // Touch / on-screen buttons
  jumpBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    pressJump();
  });
  jumpBtn.addEventListener("pointerup", releaseJump);
  jumpBtn.addEventListener("pointercancel", releaseJump);
  jumpBtn.addEventListener("pointerleave", releaseJump);

  duckBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    setDuck(true);
  });
  duckBtn.addEventListener("pointerup", () => setDuck(false));
  duckBtn.addEventListener("pointercancel", () => setDuck(false));
  duckBtn.addEventListener("pointerleave", () => setDuck(false));

  // Auto-pause if user switches tabs during active run
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "playing") {
      togglePause();
    }
  });

  // -------------------- Boot --------------------
  initScenery();
  resizeCanvas();
  document.documentElement.setAttribute("data-theme", activeWorldPhase);
  worldPhaseLabel.textContent = activeWorldPhase.toUpperCase();
  updateThemeButtonUI();
  updateDifficultyUI();
  updateSoundUI();
  updatePauseButtonUI();
  updateHUD();

  requestAnimationFrame(loop);
})();
