(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudStage = document.getElementById("hud-stage");
  const hudMoves = document.getElementById("hud-moves");
  const hudPurity = document.getElementById("hud-purity");
  const hudHeat = document.getElementById("hud-heat");
  const hudBest = document.getElementById("hud-best");
  const levelBrief = document.getElementById("level-brief");

  const overlay = document.getElementById("overlay");
  const overlayBadge = document.getElementById("overlay-badge");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const overlayPrimary = document.getElementById("overlay-primary");
  const overlayRetry = document.getElementById("overlay-retry");

  const inspEmpty = document.getElementById("inspector-empty");
  const inspContent = document.getElementById("inspector-content");
  const inspName = document.getElementById("insp-name");
  const inspVapor = document.getElementById("insp-vapor");
  const inspTarget = document.getElementById("insp-target");
  const inspTemp = document.getElementById("insp-temp");
  const inspTempBar = document.getElementById("insp-temp-bar");
  const actionLogEl = document.getElementById("action-log");

  const LEVELS = {
    1: {
      id: 1,
      name: "Stage 1 — Controlled Grove",
      moves: 14,
      brief: "Tutorial room: align Flask A to 65% and Flask B to 80% (±2%) without overheating any flask (≥100°C). Exact matches refund +2 moves. Spores remain dormant.",
      flasks: [
        { id: 0, name: "Flask A", x: 220, y: 210, r: 44, vapor: 35, target: 65, temp: 32, locked: false },
        { id: 1, name: "Flask B", x: 480, y: 360, r: 44, vapor: 50, target: 80, temp: 38, locked: false },
        { id: 2, name: "Flask C", x: 740, y: 210, r: 44, vapor: 40, target: 40, temp: 28, locked: true }
      ],
      links: [
        [0, 1],
        [1, 2]
      ],
      spores: [
        { x: 350, y: 295, r: 24, baseX: 350, baseY: 295, ampX: 0, ampY: 0, speed: 0, phase: 0, active: true },
        { x: 610, y: 295, r: 24, baseX: 610, baseY: 295, ampX: 0, ampY: 0, speed: 0, phase: 0, active: true }
      ]
    },
    2: {
      id: 2,
      name: "Stage 2 — Cycling Spore Finale",
      moves: 15,
      brief: "High-pressure finale: isolate all 4 flasks to their exact target vapor (±2%) under a strict budget. Dormant spore dead-ends cycle along hyphae lanes—avoid pulsing/condensing into them!",
      flasks: [
        { id: 0, name: "Flask A", x: 185, y: 175, r: 42, vapor: 30, target: 75, temp: 44, locked: false },
        { id: 1, name: "Flask B", x: 420, y: 410, r: 42, vapor: 95, target: 50, temp: 52, locked: false },
        { id: 2, name: "Flask C", x: 660, y: 175, r: 42, vapor: 20, target: 65, temp: 40, locked: false },
        { id: 3, name: "Flask D", x: 810, y: 410, r: 42, vapor: 85, target: 45, temp: 48, locked: false }
      ],
      links: [
        [0, 1],
        [1, 2],
        [2, 3],
        [0, 2]
      ],
      spores: [
        { x: 300, y: 290, r: 25, baseX: 300, baseY: 290, ampX: 42, ampY: 55, speed: 1.4, phase: 0.2, active: true },
        { x: 545, y: 290, r: 25, baseX: 545, baseY: 290, ampX: 48, ampY: -50, speed: 1.7, phase: 1.8, active: true },
        { x: 735, y: 295, r: 24, baseX: 735, baseY: 295, ampX: 30, ampY: 45, speed: 1.2, phase: 3.1, active: true }
      ]
    },
    3: {
      id: 3,
      name: "Stage 3 — Thermal Labyrinth",
      moves: 18,
      brief: "Master chamber: balance 5 interconnected flasks across a dense hyphae web while four pulsing spores sweep the lanes. Use Cool Vent and Hyphae Pulse strategically!",
      flasks: [
        { id: 0, name: "Flask A", x: 165, y: 155, r: 38, vapor: 25, target: 70, temp: 46, locked: false },
        { id: 1, name: "Flask B", x: 480, y: 120, r: 38, vapor: 90, target: 45, temp: 50, locked: false },
        { id: 2, name: "Flask C", x: 795, y: 155, r: 38, vapor: 15, target: 60, temp: 42, locked: false },
        { id: 3, name: "Flask D", x: 315, y: 425, r: 38, vapor: 80, target: 35, temp: 54, locked: false },
        { id: 4, name: "Flask E", x: 645, y: 425, r: 38, vapor: 40, target: 85, temp: 48, locked: false }
      ],
      links: [
        [0, 1],
        [1, 2],
        [0, 3],
        [3, 4],
        [4, 2],
        [1, 3],
        [1, 4]
      ],
      spores: [
        { x: 245, y: 285, r: 22, baseX: 245, baseY: 285, ampX: 46, ampY: 50, speed: 1.5, phase: 0.4, active: true },
        { x: 480, y: 270, r: 24, baseX: 480, baseY: 270, ampX: 60, ampY: 42, speed: 1.8, phase: 1.6, active: true },
        { x: 715, y: 285, r: 22, baseX: 715, baseY: 285, ampX: 46, ampY: -50, speed: 1.4, phase: 2.8, active: true },
        { x: 480, y: 445, r: 20, baseX: 480, baseY: 445, ampX: 75, ampY: 24, speed: 1.6, phase: 4.1, active: true }
      ]
    }
  };
  const TOTAL_STAGES = Object.keys(LEVELS).length;

  // Lightweight synthesized Web Audio feedback (zero external assets)
  let audioCtx = null;
  const SOUND_KEY = "myco-alembic-sfx";
  let soundEnabled = true;
  try {
    soundEnabled = localStorage.getItem(SOUND_KEY) !== "off";
  } catch (_) {}

  function toggleSound() {
    soundEnabled = !soundEnabled;
    try {
      localStorage.setItem(SOUND_KEY, soundEnabled ? "on" : "off");
    } catch (_) {}
    syncSoundButton();
    if (soundEnabled) playTone(520, 0.06, "sine", 0.04);
  }

  function syncSoundButton() {
    const btn = document.getElementById("btn-sound");
    if (!btn) return;
    btn.textContent = soundEnabled ? "SFX: On (M)" : "SFX: Off (M)";
    btn.classList.toggle("active", !soundEnabled);
  }

  const BEST_KEY = "myco-alembic-best";
  function loadBestScores() {
    try {
      return JSON.parse(localStorage.getItem(BEST_KEY) || "{}");
    } catch (_) {
      return {};
    }
  }

  function recordBestScore(stageId, movesLeft) {
    const scores = loadBestScores();
    const prev = scores[stageId];
    if (prev === undefined || movesLeft > prev) {
      scores[stageId] = movesLeft;
      try {
        localStorage.setItem(BEST_KEY, JSON.stringify(scores));
      } catch (_) {}
      return true;
    }
    return false;
  }

  function playTone(freq, duration = 0.09, type = "sine", gainVal = 0.06, slideTo = null) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        audioCtx = new AudioCtor();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  const state = {
    stageId: 1,
    moves: 14,
    selectedId: 0,
    hoveredId: -1,
    status: "playing", // "playing" | "win" | "lose"
    paused: false,
    failReason: "",
    time: 0,
    flasks: [],
    links: [],
    spores: [],
    particles: [],
    floatTexts: [],
    pulses: [],
    motes: Array.from({ length: 28 }, (_, i) => ({
      x: (i * 97) % 960,
      y: (i * 143) % 580,
      r: 1 + (i % 3) * 0.7,
      vy: -8 - (i % 5) * 3,
      phase: i * 0.9
    })),
    history: [],
    actionLog: []
  };

  function logAction(text, tone = "neutral") {
    state.actionLog.unshift({ text, tone });
    if (state.actionLog.length > 5) state.actionLog.pop();
  }

  function cloneLevel(id) {
    const src = LEVELS[id];
    state.stageId = id;
    state.moves = src.moves;
    state.selectedId = 0;
    state.status = "playing";
    state.paused = false;
    state.failReason = "";
    state.flasks = src.flasks.map(f => ({ ...f }));
    state.links = src.links.map(l => [...l]);
    state.spores = src.spores.map(s => ({ ...s }));
    state.particles = [];
    state.floatTexts = [];
    state.pulses = [];
    state.history = [];
    state.actionLog = [];
    levelBrief.textContent = src.brief;
    hideOverlay();
    evaluateMatches(false);
    syncHUD();
  }

  function showOverlay(type, title, desc, primaryLabel) {
    overlayBadge.textContent = type === "win" ? "STAGE CLEAR" : "CONTAINMENT LOST";
    overlayBadge.className = type === "win" ? "badge" : "badge fail";
    overlayTitle.textContent = title;
    overlayDesc.textContent = desc;
    overlayPrimary.textContent = primaryLabel;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 40 + Math.random() * 90;
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        color
      });
    }
  }

  function spawnFloat(x, y, text, color) {
    state.floatTexts.push({ x, y, text, color, life: 1.2 });
  }

  function evaluateMatches(allowRefund = true) {
    let lockedCount = 0;
    for (const f of state.flasks) {
      const exact = Math.abs(f.vapor - f.target) <= 2;
      if (exact && !f.locked) {
        f.locked = true;
        if (allowRefund) {
          state.moves += 2;
          spawnFloat(f.x, f.y - 58, "EXACT +2 MOVES", "#38e0b8");
          spawnParticles(f.x, f.y, "#38e0b8", 18);
          playTone(587, 0.12, "triangle", 0.07, 880);
        }
      } else if (!exact) {
        f.locked = false;
      }
      if (f.locked) lockedCount++;
    }

    if (lockedCount === state.flasks.length) {
      state.status = "win";
      const isNewBest = recordBestScore(state.stageId, state.moves);
      const bestTag = isNewBest ? ` New best: ${state.moves} moves left!` : "";
      playTone(523, 0.14, "triangle", 0.08, 784);
      setTimeout(() => playTone(659, 0.18, "triangle", 0.08, 1046), 110);
      if (state.stageId < TOTAL_STAGES) {
        const nextStage = state.stageId + 1;
        const msg = state.stageId === 1
          ? "Basic alembic alignment verified. Ready for the cycling spore finale."
          : "Cycling spores mastered. Enter the Thermal Labyrinth!";
        showOverlay("win", `Stage ${state.stageId} Isolated`, msg + bestTag, `Launch Stage ${nextStage}`);
      } else {
        showOverlay("win", "Grove Purified", "All subterranean elixirs isolated without thermal rupture!" + bestTag, "Replay Stage 1");
      }
    }
  }

  function checkLoseConditions() {
    for (const f of state.flasks) {
      if (f.temp >= 100) {
        state.status = "lose";
        state.failReason = `${f.name} overheated (${Math.round(f.temp)}°C).`;
        showOverlay("lose", "Flask Overheated", state.failReason, "Retry Level");
        playTone(190, 0.28, "sawtooth", 0.06, 90);
        return true;
      }
    }
    if (state.status !== "win" && state.moves <= 0) {
      state.status = "lose";
      state.failReason = "Move budget exhausted before isolating all elixirs.";
      showOverlay("lose", "Out of Moves", state.failReason, "Retry Level");
      return true;
    }
    return false;
  }

  function sporeCollisionOnFlask(flask) {
    for (const s of state.spores) {
      if (!s.active) continue;
      const d = Math.hypot(flask.x - s.x, flask.y - s.y);
      if (d < flask.r + s.r + 6) {
        return s;
      }
    }
    return null;
  }

  function pushHistory() {
    state.history.push({
      moves: state.moves,
      selectedId: state.selectedId,
      flasks: state.flasks.map(f => ({ ...f }))
    });
  }

  function undoMove() {
    if (state.history.length === 0) return;
    const prev = state.history.pop();
    state.moves = prev.moves;
    state.selectedId = prev.selectedId;
    state.flasks = prev.flasks.map(f => ({ ...f }));
    state.status = "playing";
    state.paused = false;
    state.failReason = "";
    hideOverlay();
    const f = state.flasks[state.selectedId];
    if (f) spawnFloat(f.x, f.y - 50, "UNDO", "#9bc4ba");
    logAction("Undo previous move", "neutral");
    syncHUD();
  }

  function togglePause() {
    if (state.status !== "playing") return;
    state.paused = !state.paused;
    syncHUD();
  }

  function applyAction(kind) {
    if (state.status !== "playing" || state.paused) return;
    const f = state.flasks[state.selectedId];
    if (!f) return;

    pushHistory();

    const hitSpore = sporeCollisionOnFlask(f);
    if (hitSpore && kind !== "vent") {
      f.temp = Math.min(115, f.temp + 28);
      state.moves = Math.max(0, state.moves - 2);
      spawnFloat(f.x, f.y - 54, "SPORE RUPTURE! +28°C", "#ff5c6c");
      spawnParticles(f.x, f.y, "#ff5c6c", 22);
      playTone(165, 0.22, "sawtooth", 0.07, 85);
      logAction(`${f.name}: Spore rupture (+28°C)`, "danger");
      checkLoseConditions();
      syncHUD();
      return;
    }

    if (kind === "condense_up") {
      f.vapor = Math.min(100, f.vapor + 15);
      f.temp = Math.min(120, f.temp + 18);
      state.moves -= 1;
      spawnFloat(f.x, f.y - 50, "+15% / +18°C", "#f4b942");
      playTone(300, 0.08, "sine", 0.05, 420);
      logAction(`${f.name}: Condense +15%`, "warn");
    } else if (kind === "condense_dn") {
      f.vapor = Math.max(0, f.vapor - 15);
      f.temp = Math.min(120, f.temp + 10);
      state.moves -= 1;
      spawnFloat(f.x, f.y - 50, "-15% / +10°C", "#f4b942");
      playTone(340, 0.08, "sine", 0.05, 220);
      logAction(`${f.name}: Bleed -15%`, "warn");
    } else if (kind === "vent") {
      f.temp = Math.max(15, f.temp - 22);
      state.moves -= 1;
      spawnFloat(f.x, f.y - 50, "VENT -22°C", "#5be584");
      playTone(460, 0.14, "sine", 0.04, 180);
      logAction(`${f.name}: Cool Vent -22°C`, "ok");
    } else if (kind === "pulse") {
      const neighbors = state.links
        .filter(([a, b]) => a === f.id || b === f.id)
        .map(([a, b]) => (a === f.id ? b : a));
      if (neighbors.length === 0) {
        state.history.pop();
        return;
      }
      const share = 10;
      const moved = Math.min(share, f.vapor);
      f.vapor = Math.max(0, f.vapor - moved);
      f.temp = Math.min(120, f.temp + 8);
      const each = moved / neighbors.length;
      for (const nId of neighbors) {
        const nf = state.flasks[nId];
        nf.vapor = Math.min(100, nf.vapor + each);
        nf.temp = Math.min(120, nf.temp + 5);
        spawnParticles(nf.x, nf.y, "#5be584", 8);
        state.pulses.push({ from: f.id, to: nId, t: 0, speed: 2.2 });
      }
      state.moves -= 1;
      spawnFloat(f.x, f.y - 50, "HYPHAE PULSE", "#5be584");
      playTone(420, 0.11, "triangle", 0.05, 640);
      logAction(`${f.name}: Pulse → ${neighbors.length} link${neighbors.length > 1 ? "s" : ""}`, "ok");
    }

    // Passive slight cooling on non-selected flasks
    for (const other of state.flasks) {
      if (other.id !== f.id) {
        other.temp = Math.max(20, other.temp - 2.5);
      }
    }

    evaluateMatches(true);
    if (state.status === "playing") {
      checkLoseConditions();
    }
    syncHUD();
  }

  function syncHUD() {
    hudStage.textContent = `${state.stageId} / ${TOTAL_STAGES}`;
    hudMoves.textContent = String(state.moves);
    hudMoves.style.color = state.moves <= 3 ? "#ff5c6c" : "#e4f3ee";

    const locked = state.flasks.filter(f => f.locked).length;
    hudPurity.textContent = `${locked} / ${state.flasks.length}`;

    const maxTemp = Math.max(0, ...state.flasks.map(f => f.temp));
    hudHeat.textContent = `${Math.round(maxTemp)}%`;
    hudHeat.style.color = maxTemp >= 80 ? "#ff5c6c" : maxTemp >= 60 ? "#f4b942" : "#5be584";

    if (hudBest) {
      const best = loadBestScores()[state.stageId];
      hudBest.textContent = best !== undefined ? `${best}` : "—";
    }

    document.getElementById("btn-stage1").classList.toggle("active", state.stageId === 1);
    document.getElementById("btn-stage2").classList.toggle("active", state.stageId === 2);
    document.getElementById("btn-stage3").classList.toggle("active", state.stageId === 3);
    const pauseBtn = document.getElementById("btn-pause");
    if (pauseBtn) {
      pauseBtn.textContent = state.paused ? "Resume (P)" : "Pause (P)";
      pauseBtn.classList.toggle("active", state.paused);
    }
    syncSoundButton();

    const f = state.flasks[state.selectedId];
    if (!f) {
      inspEmpty.classList.remove("hidden");
      inspContent.classList.add("hidden");
    } else {
      inspEmpty.classList.add("hidden");
      inspContent.classList.remove("hidden");
      inspName.textContent = f.name + (f.locked ? " (LOCKED)" : "");
      inspVapor.textContent = `${Math.round(f.vapor)}%`;
      inspTarget.textContent = `${f.target}%`;
      inspTemp.textContent = `${Math.round(f.temp)}°C`;
      inspTempBar.style.width = `${Math.min(100, Math.max(0, f.temp))}%`;
    }

    if (actionLogEl) {
      actionLogEl.innerHTML = "";
      if (state.actionLog.length === 0) {
        const li = document.createElement("li");
        li.className = "muted";
        li.textContent = "No actions yet.";
        actionLogEl.appendChild(li);
      } else {
        for (const entry of state.actionLog) {
          const li = document.createElement("li");
          li.className = `log-${entry.tone}`;
          li.textContent = entry.text;
          actionLogEl.appendChild(li);
        }
      }
    }
  }

  function update(dt) {
    if (state.paused) return;
    state.time += dt;

    for (const s of state.spores) {
      if (s.speed > 0) {
        s.x = s.baseX + Math.sin(state.time * s.speed + s.phase) * s.ampX;
        s.y = s.baseY + Math.cos(state.time * s.speed * 0.8 + s.phase) * s.ampY;
      }
      // Subtle dormancy cycle in Stage 2+
      if (state.stageId >= 2) {
        const cycle = Math.sin(state.time * 0.85 + s.phase);
        s.active = cycle > -0.65;
      } else {
        s.active = true;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const t = state.floatTexts[i];
      t.y -= 28 * dt;
      t.life -= dt;
      if (t.life <= 0) state.floatTexts.splice(i, 1);
    }

    for (let i = state.pulses.length - 1; i >= 0; i--) {
      const p = state.pulses[i];
      p.t += p.speed * dt;
      if (p.t >= 1) state.pulses.splice(i, 1);
    }

    for (const m of state.motes) {
      m.y += m.vy * dt;
      m.x += Math.sin(state.time * 0.7 + m.phase) * 8 * dt;
      if (m.y < -10) {
        m.y = canvas.height + 10;
        m.x = Math.random() * canvas.width;
      }
      if (m.x < -10) m.x = canvas.width + 10;
      if (m.x > canvas.width + 10) m.x = -10;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Subterranean grid glow
    ctx.strokeStyle = "rgba(56, 224, 184, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }

    // Ambient bioluminescent spore motes
    for (const m of state.motes) {
      const alpha = 0.14 + 0.12 * Math.sin(state.time * 1.6 + m.phase);
      ctx.fillStyle = `rgba(56, 224, 184, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hyphae links
    for (const [a, b] of state.links) {
      const fa = state.flasks[a];
      const fb = state.flasks[b];
      ctx.save();
      ctx.strokeStyle = "rgba(91, 229, 132, 0.45)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.quadraticCurveTo((fa.x + fb.x) / 2, (fa.y + fb.y) / 2 + 26, fb.x, fb.y);
      ctx.stroke();

      // Animated pulse dot
      const t = (state.time * 0.55) % 1;
      const cx = (1 - t) * (1 - t) * fa.x + 2 * (1 - t) * t * ((fa.x + fb.x) / 2) + t * t * fb.x;
      const cy = (1 - t) * (1 - t) * fa.y + 2 * (1 - t) * t * ((fa.y + fb.y) / 2 + 26) + t * t * fb.y;
      ctx.fillStyle = "#5be584";
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Active hyphae pulse energy bursts
    for (const p of state.pulses) {
      const fa = state.flasks[p.from];
      const fb = state.flasks[p.to];
      if (!fa || !fb) continue;
      const mx = (fa.x + fb.x) / 2;
      const my = (fa.y + fb.y) / 2 + 26;
      const u = 1 - p.t;
      const bx = u * u * fa.x + 2 * u * p.t * mx + p.t * p.t * fb.x;
      const by = u * u * fa.y + 2 * u * p.t * my + p.t * p.t * fb.y;
      ctx.save();
      const burstGrad = ctx.createRadialGradient(bx, by, 2, bx, by, 16);
      burstGrad.addColorStop(0, "#e4f3ee");
      burstGrad.addColorStop(0.4, "#38e0b8");
      burstGrad.addColorStop(1, "rgba(56, 224, 184, 0)");
      ctx.fillStyle = burstGrad;
      ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Dormant spore dead-ends
    for (const s of state.spores) {
      ctx.save();
      ctx.globalAlpha = s.active ? 0.95 : 0.32;
      const grad = ctx.createRadialGradient(s.x, s.y, 4, s.x, s.y, s.r + 12);
      grad.addColorStop(0, "#ff5c6c");
      grad.addColorStop(0.6, "rgba(255, 92, 108, 0.35)");
      grad.addColorStop(1, "rgba(255, 92, 108, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r + 12, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = "#ff5c6c";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#ffd6db";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.active ? "SPORE" : "DORMANT", s.x, s.y + 3);
      ctx.restore();
    }

    // Spore danger telegraph on selected flask
    const activeFlask = state.flasks[state.selectedId];
    if (activeFlask && state.status === "playing") {
      const threat = sporeCollisionOnFlask(activeFlask);
      if (threat) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 12);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 92, 108, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(activeFlask.x, activeFlask.y);
        ctx.lineTo(threat.x, threat.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // Alembic flasks
    for (const f of state.flasks) {
      const selected = f.id === state.selectedId;
      ctx.save();

      // Thermal warning pulse or locked purity glow
      if (f.temp >= 75) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * 9);
        const warnGrad = ctx.createRadialGradient(f.x, f.y, f.r - 4, f.x, f.y, f.r + 20 + pulse * 8);
        warnGrad.addColorStop(0, "rgba(255, 92, 108, 0.38)");
        warnGrad.addColorStop(1, "rgba(255, 92, 108, 0)");
        ctx.fillStyle = warnGrad;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 20 + pulse * 8, 0, Math.PI * 2); ctx.fill();
      } else if (f.locked) {
        const okGrad = ctx.createRadialGradient(f.x, f.y, f.r - 4, f.x, f.y, f.r + 16);
        okGrad.addColorStop(0, "rgba(56, 224, 184, 0.25)");
        okGrad.addColorStop(1, "rgba(56, 224, 184, 0)");
        ctx.fillStyle = okGrad;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 16, 0, Math.PI * 2); ctx.fill();
      }

      // Hover highlight ring
      if (f.id === state.hoveredId && !selected) {
        ctx.strokeStyle = "rgba(56, 224, 184, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 7, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }

      // Selection halo
      if (selected) {
        ctx.strokeStyle = "#38e0b8";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 9, 0, Math.PI * 2); ctx.stroke();
      }

      // Vapor fill clip
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = "#0b1815";
      ctx.fill();
      ctx.save();
      ctx.clip();

      const fillH = (f.vapor / 100) * (f.r * 2);
      const surfaceY = f.y + f.r - fillH;
      const waveAmp = f.locked ? 1.5 : 2 + (f.temp / 100) * 3.5;
      const waveSpeed = 2.6 + (f.temp / 100) * 3.2;
      ctx.fillStyle = f.locked ? "rgba(56, 224, 184, 0.55)" : "rgba(244, 185, 66, 0.42)";
      ctx.beginPath();
      ctx.moveTo(f.x - f.r, f.y + f.r);
      for (let wx = -f.r; wx <= f.r; wx += 4) {
        const wy = surfaceY + Math.sin(state.time * waveSpeed + wx * 0.11 + f.id * 1.3) * waveAmp;
        ctx.lineTo(f.x + wx, wy);
      }
      ctx.lineTo(f.x + f.r, f.y + f.r);
      ctx.closePath();
      ctx.fill();

      // Dashed target vapor indicator line inside the flask
      const targetY = f.y + f.r - (f.target / 100) * (f.r * 2);
      ctx.strokeStyle = f.locked ? "#38e0b8" : "rgba(228, 243, 238, 0.78)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(f.x - f.r, targetY);
      ctx.lineTo(f.x + f.r, targetY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Outer glass ring (color reflects temp)
      ctx.strokeStyle = f.temp >= 80 ? "#ff5c6c" : (f.locked ? "#38e0b8" : "#9bc4ba");
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.stroke();

      // Labels
      ctx.fillStyle = "#e4f3ee";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${Math.round(f.vapor)}%`, f.x, f.y + 3);

      ctx.font = "11px sans-serif";
      ctx.fillStyle = "#88aba2";
      ctx.fillText(`${f.name} · Tgt ${f.target}%`, f.x, f.y - f.r - 14);
      ctx.fillText(`${Math.round(f.temp)}°C`, f.x, f.y + f.r + 18);
      ctx.restore();
    }

    // Particles
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Floating feedback
    for (const t of state.floatTexts) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, t.life);
      ctx.fillStyle = t.color;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    if (state.paused && state.status === "playing") {
      ctx.save();
      ctx.fillStyle = "rgba(5, 11, 10, 0.52)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#38e0b8";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2 - 6);
      ctx.fillStyle = "#e4f3ee";
      ctx.font = "13px sans-serif";
      ctx.fillText("Press P or click Resume to continue", canvas.width / 2, canvas.height / 2 + 22);
      ctx.restore();
    }
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Input handlers
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    let found = -1;
    for (const f of state.flasks) {
      if (Math.hypot(sx - f.x, sy - f.y) <= f.r + 10) {
        found = f.id;
        break;
      }
    }
    state.hoveredId = found;
    canvas.style.cursor = found >= 0 ? "pointer" : "default";
  });

  canvas.addEventListener("pointerleave", () => {
    state.hoveredId = -1;
    canvas.style.cursor = "default";
  });

  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    for (const f of state.flasks) {
      if (Math.hypot(sx - f.x, sy - f.y) <= f.r + 10) {
        state.selectedId = f.id;
        syncHUD();
        break;
      }
    }
  });

  document.getElementById("act-condense-up").addEventListener("click", () => applyAction("condense_up"));
  document.getElementById("act-condense-dn").addEventListener("click", () => applyAction("condense_dn"));
  document.getElementById("act-vent").addEventListener("click", () => applyAction("vent"));
  document.getElementById("act-route").addEventListener("click", () => applyAction("pulse"));

  document.getElementById("btn-stage1").addEventListener("click", () => cloneLevel(1));
  document.getElementById("btn-stage2").addEventListener("click", () => cloneLevel(2));
  document.getElementById("btn-stage3").addEventListener("click", () => cloneLevel(3));
  document.getElementById("btn-undo").addEventListener("click", () => undoMove());
  document.getElementById("btn-pause").addEventListener("click", () => togglePause());
  document.getElementById("btn-sound").addEventListener("click", () => toggleSound());
  document.getElementById("btn-restart").addEventListener("click", () => cloneLevel(state.stageId));

  overlayRetry.addEventListener("click", () => cloneLevel(state.stageId));
  overlayPrimary.addEventListener("click", () => {
    if (state.status === "win") {
      cloneLevel(state.stageId < TOTAL_STAGES ? state.stageId + 1 : 1);
    } else {
      cloneLevel(state.stageId);
    }
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["1", "2", "3", "4", "5"].includes(k)) {
      const idx = Number(k) - 1;
      if (idx < state.flasks.length) {
        state.selectedId = idx;
        syncHUD();
      }
    } else if (k === "w" || e.key === "ArrowUp") {
      e.preventDefault();
      applyAction("condense_up");
    } else if (k === "s" || e.key === "ArrowDown") {
      e.preventDefault();
      applyAction("condense_dn");
    } else if (k === "c") {
      applyAction("vent");
    } else if (k === " ") {
      e.preventDefault();
      applyAction("pulse");
    } else if (k === "z") {
      e.preventDefault();
      undoMove();
    } else if (k === "p") {
      e.preventDefault();
      togglePause();
    } else if (k === "m") {
      e.preventDefault();
      toggleSound();
    } else if (k === "r") {
      cloneLevel(state.stageId);
    }
  });

  cloneLevel(1);
  requestAnimationFrame(loop);
})();
