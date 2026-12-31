/* global window, document, requestAnimationFrame, cancelAnimationFrame, performance */
(function () {
  'use strict';

  const CAR_PRESETS = {
    fire: {
      name: 'Feuer-Flitzer',
      body: '#ef4444',
      dark: '#991b1b',
      stripe: '#fde047',
      glass: '#bae6fd',
      flame: '#fb923c'
    },
    crystal: {
      name: 'Kristall-Blitz',
      body: '#0284c7',
      dark: '#0c4a6e',
      stripe: '#a5f3fc',
      glass: '#fef08a',
      flame: '#38bdf8'
    },
    dino: {
      name: 'Dino-Buggy',
      body: '#16a34a',
      dark: '#14532d',
      stripe: '#bef264',
      glass: '#fef08a',
      flame: '#facc15',
      kind: 'dino'
    },
    crane: {
      name: 'Kran-Truck',
      body: '#f59e0b',
      dark: '#78350f',
      stripe: '#1c1917',
      glass: '#bae6fd',
      flame: '#fb923c',
      kind: 'crane'
    },
    longneck: {
      name: 'Saurier-Turbo',
      body: '#0d9488',
      dark: '#134e4a',
      stripe: '#99f6e4',
      glass: '#fef08a',
      flame: '#2dd4bf',
      kind: 'dino'
    },
    gold: {
      name: 'Gold-Rakete',
      body: '#eab308',
      dark: '#a16207',
      stripe: '#ffffff',
      glass: '#7dd3fc',
      flame: '#f97316'
    }
  };

  const RIVAL_CAR = {
    name: 'Lava-Truck',
    body: '#7e22ce',
    dark: '#3b0764',
    stripe: '#fb923c',
    glass: '#fde68a',
    flame: '#c084fc'
  };

  const LENGTH_PRESETS = {
    medium: { id: 'medium', targetTasks: 12, label: 'Mittel (12 Aufgaben)', winBonus: 5, finishBonus: 3 },
    long: { id: 'long', targetTasks: 16, label: 'Lang (16 Aufgaben)', winBonus: 7, finishBonus: 4 },
    mega: { id: 'mega', targetTasks: 22, label: 'Mega-Rallye (22 Aufgaben)', winBonus: 10, finishBonus: 6 }
  };

  const STAGES = [
    {
      index: 0,
      name: 'Etappe 1: Lava-Tal',
      scenery: 'volcano',
      skyTop: '#3b1846',
      skyMid: '#9a3412',
      skyBot: '#fb923c',
      mountain: '#4c2620',
      glow: '#facc15',
      edge: '#ea580c',
      edgeDash: '#fde047'
    },
    {
      index: 1,
      name: 'Etappe 2: Dino-Dschungel',
      scenery: 'dino',
      skyTop: '#064e3b',
      skyMid: '#15803d',
      skyBot: '#84cc16',
      mountain: '#14532d',
      glow: '#bef264',
      edge: '#16a34a',
      edgeDash: '#fef08a'
    },
    {
      index: 2,
      name: 'Etappe 3: Kran-Brücke & Gipfel',
      scenery: 'crane',
      skyTop: '#1e3a8a',
      skyMid: '#b45309',
      skyBot: '#f59e0b',
      mountain: '#334155',
      glow: '#facc15',
      edge: '#eab308',
      edgeDash: '#1c1917'
    }
  ];

  const RACE_LENGTH = 100;

  let hooks = null;
  let selectedCar = 'fire';
  let selectedTopic = 'mix';
  let selectedLength = 'long';

  let raceState = {
    running: false,
    countingDown: false,
    finished: false,
    lengthPreset: LENGTH_PRESETS.long,
    playerPos: 0,
    rivalPos: 0,
    pendingBoost: 0,
    boostTimer: 0,
    isNitroBoost: false,
    stageIndex: 0,
    streak: 0,
    solvedInRace: 0,
    starsBeforeRace: 0,
    wheelAngle: 0,
    scrollOffset: 0,
    lastFrameTs: 0,
    rafId: null,
    countdownTimer: null,
    nextTaskTimer: null,
    recentKeys: [],
    stepCounter: 0,
    currentTask: null,
    locked: false,
    builderPicks: [],
    countedSet: new Set(),
    particles: [],
    bannerText: '',
    bannerTimer: 0
  };

  const ui = {
    screenRace: null,
    setupCard: null,
    activeWrap: null,
    canvas: null,
    ctx: null,
    countdown: null,
    placeBadge: null,
    stageBadge: null,
    streakBadge: null,
    distText: null,
    instruction: null,
    speakBtn: null,
    prompt: null,
    aid: null,
    feedback: null,
    answers: null
  };

  function cacheDom() {
    ui.screenRace = document.getElementById('screen-race');
    ui.setupCard = document.getElementById('race-setup');
    ui.activeWrap = document.getElementById('race-active');
    ui.canvas = document.getElementById('race-canvas');
    ui.ctx = ui.canvas ? ui.canvas.getContext('2d') : null;
    ui.countdown = document.getElementById('race-countdown');
    ui.placeBadge = document.getElementById('race-place-badge');
    ui.stageBadge = document.getElementById('race-stage-badge');
    ui.streakBadge = document.getElementById('race-streak-badge');
    ui.distText = document.getElementById('race-dist-text');
    ui.instruction = document.getElementById('race-instruction');
    ui.speakBtn = document.getElementById('btn-speak-race');
    ui.prompt = document.getElementById('race-prompt');
    ui.aid = document.getElementById('race-aid');
    ui.feedback = document.getElementById('race-feedback');
    ui.answers = document.getElementById('race-answers');
  }

  function init(appHooks) {
    hooks = appHooks;
    cacheDom();

    document.querySelectorAll('#car-picker .car-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedCar = btn.dataset.car;
        window.LernAudio.playClick();
        document.querySelectorAll('#car-picker .car-card').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    document.querySelectorAll('.race-topic-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedTopic = chip.dataset.raceTopic;
        window.LernAudio.playClick();
        document.querySelectorAll('.race-topic-chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
      });
    });

    document.querySelectorAll('.race-length-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        selectedLength = chip.dataset.raceLength;
        window.LernAudio.playClick();
        document.querySelectorAll('.race-length-chip').forEach((c) => {
          c.classList.toggle('active', c === chip);
        });
      });
    });

    const startBtn = document.getElementById('btn-start-race');
    if (startBtn) {
      startBtn.addEventListener('click', startRace);
    }

    if (ui.speakBtn) {
      ui.speakBtn.addEventListener('click', () => {
        if (raceState.currentTask && raceState.currentTask.speakText) {
          window.LernAudio.speak(raceState.currentTask.speakText, true);
        }
      });
    }
  }

  function openSetup() {
    stopRace();
    ui.setupCard.classList.remove('hidden');
    ui.activeWrap.classList.add('hidden');
    ui.screenRace.classList.remove('hidden');
  }

  function stopRace() {
    raceState.running = false;
    raceState.countingDown = false;
    if (raceState.rafId) {
      cancelAnimationFrame(raceState.rafId);
      raceState.rafId = null;
    }
    clearTimeout(raceState.countdownTimer);
    clearTimeout(raceState.nextTaskTimer);
  }

  function startRace() {
    stopRace();
    window.LernAudio.playClick();

    const appState = hooks.getState();
    const preset = LENGTH_PRESETS[selectedLength] || LENGTH_PRESETS.long;

    raceState = {
      running: false,
      countingDown: true,
      finished: false,
      lengthPreset: preset,
      playerPos: 0,
      rivalPos: 0,
      pendingBoost: 0,
      boostTimer: 0,
      isNitroBoost: false,
      stageIndex: 0,
      streak: 0,
      solvedInRace: 0,
      starsBeforeRace: appState.stars,
      wheelAngle: 0,
      scrollOffset: 0,
      lastFrameTs: performance.now(),
      rafId: null,
      countdownTimer: null,
      nextTaskTimer: null,
      recentKeys: [],
      stepCounter: 0,
      currentTask: null,
      locked: true,
      builderPicks: [],
      countedSet: new Set(),
      particles: [],
      bannerText: '',
      bannerTimer: 0
    };

    ui.setupCard.classList.add('hidden');
    ui.activeWrap.classList.remove('hidden');
    ui.streakBadge.classList.add('hidden');
    if (ui.stageBadge) ui.stageBadge.textContent = STAGES[0].name;
    ui.distText.textContent = `Aufgabe 0 / ${preset.targetTasks} · 0 %`;
    ui.feedback.textContent = 'Mach dich bereit...';
    ui.feedback.className = 'feedback-bar';
    ui.answers.innerHTML = '';
    ui.prompt.innerHTML = '<div class="prompt-emoji-big">🚦</div>';
    ui.aid.classList.add('hidden');
    ui.instruction.textContent = `Gleich startet die ${preset.label}!`;

    drawScene();
    runCountdown(['3', '2', '1', 'LOS! 🏁'], 0);
  }

  function runCountdown(steps, idx) {
    if (!raceState.countingDown) return;
    if (idx >= steps.length) {
      ui.countdown.classList.add('hidden');
      raceState.countingDown = false;
      raceState.running = true;
      raceState.locked = false;
      raceState.lastFrameTs = performance.now();
      loadNextRaceTask();
      raceState.rafId = requestAnimationFrame(loop);
      return;
    }

    const label = steps[idx];
    ui.countdown.textContent = label;
    ui.countdown.classList.remove('hidden');
    window.LernAudio.playCountdown(idx === steps.length - 1);

    raceState.countdownTimer = setTimeout(() => {
      runCountdown(steps, idx + 1);
    }, idx === steps.length - 1 ? 480 : 540);
  }

  function pickRaceTaskMode() {
    const diff = hooks.getState().difficulty;
    const readingPool = diff === 1
      ? ['reading-anlaut', 'reading-word', 'reading-word', 'reading-build']
      : ['reading-anlaut', 'reading-word', 'reading-build', 'reading-sentence'];
    const mathPool = diff === 1
      ? ['math-count', 'math-10', 'math-10', 'math-detective']
      : diff === 2
        ? ['math-count', 'math-10', 'math-20', 'math-detective']
        : ['math-10', 'math-20', 'math-20', 'math-detective'];

    let pool;
    if (selectedTopic === 'reading') {
      pool = readingPool;
    } else if (selectedTopic === 'math') {
      pool = mathPool;
    } else {
      pool = raceState.stepCounter % 2 === 0 ? readingPool : mathPool;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function loadNextRaceTask() {
    if (!raceState.running || raceState.finished) return;
    raceState.locked = false;
    raceState.builderPicks = [];
    raceState.countedSet = new Set();

    const appState = hooks.getState();
    const diff = appState.difficulty;
    const activeTheme = appState.theme || 'all';
    let task = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const mode = pickRaceTaskMode();
      const lastKey = raceState.recentKeys[raceState.recentKeys.length - 1] || null;
      const cand = window.LernGenerators.generateTask(mode, diff, lastKey, raceState.stepCounter, activeTheme);
      task = cand;
      if (!raceState.recentKeys.includes(cand.key)) break;
    }

    raceState.stepCounter += 1;
    raceState.currentTask = task;
    raceState.recentKeys.push(task.key);
    if (raceState.recentKeys.length > 7) {
      raceState.recentKeys.shift();
    }

    renderRaceTask();

    const settings = hooks.getState().settings;
    if (settings.speech && task.speakText) {
      window.LernAudio.speak(task.speakText, false);
    }
  }

  function renderRaceWordSlots() {
    const task = raceState.currentTask;
    const slots = [];
    for (let i = 0; i < task.targetWord.length; i++) {
      const pick = raceState.builderPicks[i];
      if (pick) {
        slots.push(`<div class="letter-slot filled">${hooks.escapeHtml(hooks.formatCase(pick.char))}</div>`);
      } else {
        slots.push('<div class="letter-slot"></div>');
      }
    }
    ui.aid.innerHTML = `<div class="word-slots">${slots.join('')}</div>`;
  }

  function renderRaceTask() {
    const task = raceState.currentTask;
    if (!task) return;

    const settings = hooks.getState().settings;
    ui.instruction.textContent = task.instruction;
    ui.feedback.textContent = '';
    ui.feedback.className = 'feedback-bar';

    // Prompt rendern
    if (task.promptType === 'emoji') {
      ui.prompt.innerHTML = `<div class="prompt-emoji-big">${task.emoji}</div>`;
    } else if (task.promptType === 'word') {
      ui.prompt.innerHTML = `<div class="prompt-word">${hooks.renderSyllablesHtml(task.syllables)}</div>`;
    } else if (task.promptType === 'sentence') {
      const html = task.sentenceWords.map((s) => hooks.renderSyllablesHtml(s)).join(' ');
      ui.prompt.innerHTML = `<div class="prompt-sentence">${html}</div>`;
    } else if (task.promptType === 'count') {
      const items = [];
      for (let i = 0; i < task.count; i++) {
        const cls = raceState.countedSet.has(i) ? 'count-item counted' : 'count-item';
        items.push(`<span class="${cls}" data-count-idx="${i}" role="button" tabindex="0">${task.emoji}</span>`);
      }
      ui.prompt.innerHTML = `<div class="count-board">${items.join('')}</div>`;
      ui.prompt.querySelectorAll('.count-item').forEach((node) => {
        node.addEventListener('click', () => {
          const idx = Number(node.dataset.countIdx);
          if (raceState.countedSet.has(idx)) {
            raceState.countedSet.delete(idx);
            node.classList.remove('counted');
          } else {
            raceState.countedSet.add(idx);
            node.classList.add('counted');
            window.LernAudio.playClick();
          }
        });
      });
    } else if (task.promptType === 'math') {
      const symbol = task.math.op === '-' ? '−' : '+';
      ui.prompt.innerHTML = `<div class="prompt-math">${task.math.a} ${symbol} ${task.math.b} = <span class="math-blank">?</span></div>`;
    } else if (task.promptType === 'math-gap') {
      ui.prompt.innerHTML = `<div class="prompt-math">${task.math.a} + <span class="math-blank">?</span> = ${task.math.sum}</div>`;
    }

    // Visuelle Hilfe
    if (task.kind === 'word-builder') {
      ui.aid.classList.remove('hidden');
      renderRaceWordSlots();
    } else if (task.aid && task.aid.type === 'ten-frame' && settings.mathAid) {
      ui.aid.classList.remove('hidden');
      ui.aid.innerHTML = hooks.renderTenFrame(task.aid);
    } else {
      ui.aid.classList.add('hidden');
      ui.aid.innerHTML = '';
    }

    // Antworten rendern
    renderRaceAnswers(task);
  }

  function renderRaceAnswers(task) {
    ui.answers.innerHTML = '';

    if (task.kind === 'word-builder') {
      ui.answers.className = 'answer-area grid-tiles';
      const usedIds = new Set(raceState.builderPicks.map((p) => p.id));

      task.tiles.forEach((tile) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn tile-btn' + (usedIds.has(tile.id) ? ' used' : '');
        btn.textContent = hooks.formatCase(tile.char);
        btn.addEventListener('click', () => handleRaceTilePick(tile, btn));
        ui.answers.appendChild(btn);
      });

      const undoRow = document.createElement('div');
      undoRow.className = 'undo-row';
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'undo-btn';
      undoBtn.textContent = '↩️ Buchstaben zurück';
      undoBtn.addEventListener('click', () => {
        if (raceState.locked || raceState.builderPicks.length === 0) return;
        raceState.builderPicks.pop();
        window.LernAudio.playClick();
        renderRaceWordSlots();
        renderRaceAnswers(task);
      });
      undoRow.appendChild(undoBtn);
      ui.answers.appendChild(undoRow);
      return;
    }

    ui.answers.className = task.gridCols === 2 ? 'answer-area grid-2' : 'answer-area grid-4';
    task.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = task.kind === 'choice-picture' ? 'choice-btn picture-choice' : 'choice-btn';
      if (task.kind === 'choice-picture') {
        btn.textContent = opt.emoji;
        if (opt.ariaLabel) btn.setAttribute('aria-label', opt.ariaLabel);
      } else {
        btn.textContent = hooks.formatCase(opt.label);
      }
      btn.addEventListener('click', () => handleRaceAnswer(btn, opt));
      ui.answers.appendChild(btn);
    });
  }

  function handleRaceTilePick(tile, btn) {
    if (!raceState.running || raceState.locked) return;
    const task = raceState.currentTask;
    if (raceState.builderPicks.length >= task.targetWord.length) return;

    raceState.builderPicks.push(tile);
    btn.classList.add('used');
    window.LernAudio.playClick();
    renderRaceWordSlots();

    if (raceState.builderPicks.length === task.targetWord.length) {
      const built = raceState.builderPicks.map((p) => p.char).join('');
      if (built.toLowerCase() === task.targetWord.toLowerCase()) {
        onRaceTaskCorrect();
      } else {
        raceState.locked = true;
        raceState.streak = 0;
        hooks.resetStreak();
        ui.streakBadge.classList.add('hidden');
        window.LernAudio.playWrong();
        ui.feedback.textContent = 'Fast! Probier die Buchstaben nochmal neu! 😊';
        ui.feedback.className = 'feedback-bar try';
        setTimeout(() => {
          if (!raceState.running) return;
          raceState.locked = false;
          raceState.builderPicks = [];
          renderRaceWordSlots();
          renderRaceAnswers(task);
        }, 850);
      }
    }
  }

  function handleRaceAnswer(btn, opt) {
    if (!raceState.running || raceState.locked || btn.disabled) return;

    if (opt.isCorrect) {
      btn.classList.add('correct');
      onRaceTaskCorrect();
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      raceState.streak = 0;
      hooks.resetStreak();
      ui.streakBadge.classList.add('hidden');
      window.LernAudio.playWrong();
      ui.feedback.textContent = 'Kurz gebremst – probier eine andere Antwort! 😊';
      ui.feedback.className = 'feedback-bar try';
    }
  }

  function onRaceTaskCorrect() {
    raceState.locked = true;
    raceState.streak += 1;
    raceState.solvedInRace += 1;

    const isNitro = raceState.streak >= 3;
    const baseStep = RACE_LENGTH / raceState.lengthPreset.targetTasks;
    const boostDist = baseStep * (isNitro ? 1.15 : 0.98);
    raceState.pendingBoost += boostDist;
    raceState.boostTimer = isNitro ? 0.8 : 0.6;
    raceState.isNitroBoost = isNitro;

    const task = raceState.currentTask;
    const isReading = task.key.startsWith('anlaut-') || task.key.startsWith('word-') ||
      task.key.startsWith('build-') || task.key.startsWith('sent-');
    const reward = hooks.awardCrystal(isReading);

    window.LernAudio.playTurbo(isNitro);
    spawnExhaustBurst(isNitro ? 18 : 10, isNitro);

    if (isNitro) {
      ui.streakBadge.textContent = `⚡ MEGA-NITRO x${raceState.streak}!`;
      ui.streakBadge.classList.remove('hidden');
      ui.feedback.textContent = reward.bonus > 0
        ? `⚡ MEGA-NITRO! +${1 + reward.bonus} 💎 (Serien-Bonus!)`
        : '⚡ MEGA-NITRO! Du fliegst davon! 🔥';
    } else {
      ui.feedback.textContent = reward.bonus > 0
        ? `🔥 TURBO-SCHUB! +${1 + reward.bonus} 💎 (Serien-Bonus!)`
        : '🔥 TURBO-SCHUB! Weiter so! 🏎️';
    }
    ui.feedback.className = 'feedback-bar good';

    raceState.nextTaskTimer = setTimeout(() => {
      if (raceState.running && !raceState.finished) {
        loadNextRaceTask();
      }
    }, 680);
  }

  function spawnExhaustBurst(count, isNitro) {
    const preset = CAR_PRESETS[selectedCar] || CAR_PRESETS.fire;
    const playerX = getCarScreenX(raceState.playerPos);
    const carY = 186;
    for (let i = 0; i < count; i++) {
      raceState.particles.push({
        x: playerX - 42,
        y: carY + (Math.random() * 14 - 7),
        vx: -(90 + Math.random() * 130),
        vy: Math.random() * 46 - 23,
        size: 5 + Math.random() * (isNitro ? 9 : 6),
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color: isNitro
          ? (i % 2 === 0 ? '#38bdf8' : '#fde047')
          : (i % 2 === 0 ? preset.flame : '#fde047')
      });
    }
  }

  function loop(ts) {
    if (!raceState.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - raceState.lastFrameTs) / 1000));
    raceState.lastFrameTs = ts;

    updatePhysics(dt);
    drawScene();

    if (!raceState.finished) {
      raceState.rafId = requestAnimationFrame(loop);
    }
  }

  function updatePhysics(dt) {
    const diff = hooks.getState().difficulty;
    const targetTasks = raceState.lengthPreset.targetTasks;

    // Sanftes Grundrollen + gezielter Turbo-Schub aus gelösten Aufgaben
    let stepMove = 0.14 * dt;
    if (raceState.pendingBoost > 0) {
      const consume = Math.min(raceState.pendingBoost, (raceState.isNitroBoost ? 18 : 13.5) * dt);
      raceState.pendingBoost -= consume;
      stepMove += consume;
    }

    if (raceState.boostTimer > 0) {
      raceState.boostTimer = Math.max(0, raceState.boostTimer - dt);
      if (Math.random() < 0.7) {
        spawnExhaustBurst(2, raceState.isNitroBoost);
      }
    } else {
      raceState.isNitroBoost = false;
    }

    raceState.playerPos = Math.min(RACE_LENGTH, raceState.playerPos + stepMove);

    // Etappen-Wechsel prüfen (33 % und 66 %)
    const newStage = raceState.playerPos >= 66.7 ? 2 : raceState.playerPos >= 33.4 ? 1 : 0;
    if (newStage > raceState.stageIndex) {
      raceState.stageIndex = newStage;
      const st = STAGES[newStage];
      if (ui.stageBadge) ui.stageBadge.textContent = st.name;
      raceState.bannerText = `🏁 ${st.name}! +1 💎`;
      raceState.bannerTimer = 2.4;
      window.LernAudio.playCheckpoint();
      hooks.awardBonusCrystal(1);
    }

    if (raceState.bannerTimer > 0) {
      raceState.bannerTimer = Math.max(0, raceState.bannerTimer - dt);
    }

    // Fairer Gegner passend zur gewählten Streckenlänge
    const baseRival = (RACE_LENGTH / (targetTasks * (diff === 1 ? 8.8 : diff === 2 ? 7.6 : 6.8)));
    const leadGap = raceState.rivalPos - raceState.playerPos;
    let rivalSpeed = baseRival;
    if (leadGap > 10) {
      rivalSpeed = baseRival * 0.32;
    } else if (leadGap < -14) {
      rivalSpeed = baseRival * 1.12;
    }
    // Gegner überquert Ziellinie erst, wenn der Spieler wenigstens die halbe Strecke geschafft hat
    const maxRivalBeforeFinish = raceState.playerPos < 55 ? 92 : RACE_LENGTH;
    raceState.rivalPos = Math.min(maxRivalBeforeFinish, raceState.rivalPos + rivalSpeed * dt);

    const visualSpeed = stepMove / dt;
    raceState.wheelAngle += (4 + visualSpeed * 1.1) * dt;
    raceState.scrollOffset += (68 + visualSpeed * 26) * dt;

    // Partikel aktualisieren
    raceState.particles = raceState.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0;
    });

    // HUD aktualisieren
    const pct = Math.min(100, Math.round(raceState.playerPos));
    ui.distText.textContent = `Aufgabe ${raceState.solvedInRace} / ${targetTasks} · ${pct} %`;
    const isFirst = raceState.playerPos >= raceState.rivalPos;
    ui.placeBadge.textContent = isFirst ? '🥇 1. Platz' : '🥈 2. Platz – Gib Turbo!';

    // Ziel erreicht?
    if (raceState.playerPos >= RACE_LENGTH || raceState.rivalPos >= RACE_LENGTH) {
      finishRace(raceState.playerPos >= raceState.rivalPos);
    }
  }

  function finishRace(playerWon) {
    raceState.finished = true;
    raceState.running = false;
    raceState.locked = true;
    clearTimeout(raceState.nextTaskTimer);
    drawScene();

    const preset = raceState.lengthPreset;
    const bonus = playerWon ? preset.winBonus : preset.finishBonus;
    hooks.onRaceFinished({
      won: playerWon,
      bonusCrystals: bonus,
      solvedCount: raceState.solvedInRace,
      targetTasks: preset.targetTasks,
      lengthId: preset.id,
      starsBeforeRace: raceState.starsBeforeRace,
      carName: (CAR_PRESETS[selectedCar] || CAR_PRESETS.fire).name
    });
  }

  function getCarScreenX(pos) {
    return 110 + (pos / RACE_LENGTH) * 690;
  }

  function drawScene() {
    const ctx = ui.ctx;
    if (!ctx) return;
    const W = ui.canvas.width;
    const H = ui.canvas.height;
    const st = STAGES[raceState.stageIndex] || STAGES[0];

    // 1. Himmel je nach Etappe
    const sky = ctx.createLinearGradient(0, 0, 0, 92);
    sky.addColorStop(0, st.skyTop);
    sky.addColorStop(0.6, st.skyMid);
    sky.addColorStop(1, st.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, 92);

    // 2. Scrollende Kulisse je nach Etappe (Vulkane, Dinos oder Baukräne)
    const volcSpacing = 250;
    const shift = (raceState.scrollOffset * 0.28) % volcSpacing;
    for (let x = -volcSpacing; x < W + volcSpacing; x += volcSpacing) {
      const vx = x - shift;
      if (st.scenery === 'dino') {
        // Dschungel-Hügel + Dino-Silhouette + Palme
        ctx.fillStyle = st.mountain;
        ctx.beginPath();
        ctx.arc(vx + 70, 96, 56, Math.PI, 0);
        ctx.fill();

        // Langhals-Dino
        ctx.fillStyle = '#052e16';
        ctx.fillRect(vx + 135, 68, 28, 16);
        ctx.fillRect(vx + 138, 80, 6, 12);
        ctx.fillRect(vx + 154, 80, 6, 12);
        ctx.beginPath();
        ctx.moveTo(vx + 160, 72);
        ctx.lineTo(vx + 174, 38);
        ctx.lineTo(vx + 186, 40);
        ctx.lineTo(vx + 184, 48);
        ctx.lineTo(vx + 174, 48);
        ctx.lineTo(vx + 165, 76);
        ctx.closePath();
        ctx.fill();
      } else if (st.scenery === 'crane') {
        // Gelber Turmdrehkran + Rohbau
        ctx.fillStyle = st.mountain;
        ctx.fillRect(vx + 22, 48, 52, 44);

        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(vx + 132, 92);
        ctx.lineTo(vx + 132, 22);
        ctx.moveTo(vx + 92, 30);
        ctx.lineTo(vx + 196, 30);
        ctx.stroke();

        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vx + 176, 30);
        ctx.lineTo(vx + 176, 62);
        ctx.stroke();

        ctx.fillStyle = '#f97316';
        ctx.fillRect(vx + 166, 60, 20, 14);
      } else {
        // Vulkan mit glühendem Krater
        ctx.fillStyle = st.mountain;
        ctx.beginPath();
        ctx.moveTo(vx, 92);
        ctx.lineTo(vx + 72, 24);
        ctx.lineTo(vx + 108, 24);
        ctx.lineTo(vx + 185, 92);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = st.glow;
        ctx.beginPath();
        ctx.moveTo(vx + 74, 24);
        ctx.lineTo(vx + 106, 24);
        ctx.lineTo(vx + 96, 44);
        ctx.lineTo(vx + 86, 36);
        ctx.lineTo(vx + 79, 43);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 3. Randstreifen (Lava oder Kristall)
    ctx.fillStyle = st.edge;
    ctx.fillRect(0, 86, W, 10);
    ctx.fillStyle = st.edgeDash;
    const lavaShift = (raceState.scrollOffset * 0.65) % 44;
    for (let x = -44; x < W + 44; x += 44) {
      ctx.fillRect(x - lavaShift, 89, 20, 4);
    }

    // 4. Asphalt-Rennstrecke
    ctx.fillStyle = '#292524';
    ctx.fillRect(0, 96, W, 126);

    // Etappen-Markierungen auf 33 % und 66 %
    [33.4, 66.7].forEach((mark) => {
      const mx = getCarScreenX(mark) + 42;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.32)';
      ctx.fillRect(mx, 96, 6, 122);
    });

    // Gestrichelte Mittellinie
    ctx.fillStyle = '#fef3c7';
    const dashShift = raceState.scrollOffset % 64;
    for (let x = -64; x < W + 64; x += 64) {
      ctx.fillRect(x - dashShift, 155, 34, 6);
    }

    // Unterer Streckenrand (rot-gelbe Curbs)
    const curbShift = raceState.scrollOffset % 48;
    for (let x = -48; x < W + 48; x += 48) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(x - curbShift, 218, 24, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(x + 24 - curbShift, 218, 24, 8);
    }

    // 5. Ziellinie bei 100 %
    const finishX = getCarScreenX(RACE_LENGTH) + 42;
    const sq = 12;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 2; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#ffffff' : '#1c1917';
        ctx.fillRect(finishX + col * sq, 96 + row * sq, sq, sq);
      }
    }

    // Speed-Lines bei Turbo
    if (raceState.boostTimer > 0) {
      ctx.strokeStyle = raceState.isNitroBoost
        ? 'rgba(125, 211, 252, 0.55)'
        : 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const ly = 104 + i * 20;
        const lx = ((raceState.scrollOffset * 2.2 + i * 163) % (W + 140)) - 140;
        ctx.beginPath();
        ctx.moveTo(W - lx, ly);
        ctx.lineTo(W - lx - 75, ly);
        ctx.stroke();
      }
    }

    // 6. Partikel
    raceState.particles.forEach((p) => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // 7. Gegner-Auto (obere Spur)
    drawRaceCar(ctx, getCarScreenX(raceState.rivalPos), 124, RIVAL_CAR, false, false);

    // 8. Spieler-Auto (untere Spur)
    const playerPreset = CAR_PRESETS[selectedCar] || CAR_PRESETS.fire;
    drawRaceCar(
      ctx,
      getCarScreenX(raceState.playerPos),
      186,
      playerPreset,
      raceState.boostTimer > 0,
      raceState.isNitroBoost
    );

    // 9. Etappen-Banner beim Checkpoint
    if (raceState.bannerTimer > 0 && raceState.bannerText) {
      ctx.save();
      ctx.fillStyle = 'rgba(24, 10, 12, 0.78)';
      ctx.fillRect(W / 2 - 210, 18, 420, 44);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.strokeRect(W / 2 - 210, 18, 420, 44);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(raceState.bannerText, W / 2, 41);
      ctx.restore();
    }

    // 10. Fortschrittsbalken ganz unten mit Etappen-Punkten
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(0, 226, W, 14);
    ctx.fillStyle = '#44403c';
    ctx.fillRect(16, 230, W - 32, 6);
    ctx.fillStyle = playerPreset.body;
    ctx.fillRect(16, 230, ((W - 32) * raceState.playerPos) / RACE_LENGTH, 6);
    [0.334, 0.667].forEach((f) => {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(16 + (W - 32) * f - 1, 228, 3, 10);
    });
  }

  function drawRaceCar(ctx, cx, cy, preset, boosting, isNitro) {
    ctx.save();
    ctx.translate(cx, cy);

    // Schatten
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 44, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Turbo-Flamme
    if (boosting) {
      const flen = isNitro ? 42 + Math.random() * 14 : 26 + Math.random() * 10;
      ctx.fillStyle = isNitro ? '#38bdf8' : '#f97316';
      ctx.beginPath();
      ctx.moveTo(-40, 2);
      ctx.lineTo(-40 - flen, 7);
      ctx.lineTo(-40, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(-40, 4);
      ctx.lineTo(-40 - flen * 0.6, 7);
      ctx.lineTo(-40, 10);
      ctx.closePath();
      ctx.fill();
    }

    // Heckspoiler oder Spezial-Aufbau (Kranarm / Dino-Zacken)
    if (preset.kind === 'crane') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.lineTo(14, -27);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, -27);
      ctx.lineTo(14, -14);
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(10, -16, 8, 6);
    } else if (preset.kind === 'dino') {
      ctx.fillStyle = preset.stripe;
      [-20, -8, 4].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -14);
        ctx.lineTo(sx + 5, -24);
        ctx.lineTo(sx + 10, -14);
        ctx.closePath();
        ctx.fill();
      });
    } else {
      ctx.fillStyle = preset.dark;
      ctx.fillRect(-44, -14, 8, 16);
      ctx.fillRect(-48, -16, 15, 5);
    }

    // Karosserie
    ctx.fillStyle = preset.body;
    ctx.beginPath();
    ctx.moveTo(-40, 12);
    ctx.lineTo(-40, -4);
    ctx.quadraticCurveTo(-24, -12, -8, -16);
    ctx.lineTo(14, -16);
    ctx.quadraticCurveTo(32, -8, 44, 2);
    ctx.lineTo(44, 12);
    ctx.closePath();
    ctx.fill();

    // Rennstreifen
    ctx.fillStyle = preset.stripe;
    ctx.fillRect(-38, 1, 80, 5);

    // Cockpit-Scheibe
    ctx.fillStyle = preset.glass;
    ctx.beginPath();
    ctx.moveTo(-12, -13);
    ctx.lineTo(11, -13);
    ctx.lineTo(20, -2);
    ctx.lineTo(-14, -2);
    ctx.closePath();
    ctx.fill();

    // Scheinwerfer
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(41, 5, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Räder
    [-23, 24].forEach((wx) => {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(wx, 13, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.arc(wx, 13, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + Math.cos(raceState.wheelAngle) * 5, 13 + Math.sin(raceState.wheelAngle) * 5);
      ctx.lineTo(wx - Math.cos(raceState.wheelAngle) * 5, 13 - Math.sin(raceState.wheelAngle) * 5);
      ctx.stroke();
    });

    ctx.restore();
  }

  function refreshCurrentTask() {
    if (raceState.running && raceState.currentTask) {
      renderRaceTask();
    }
  }

  window.LernRace = {
    init,
    openSetup,
    startRace,
    stopRace,
    refreshCurrentTask,
    isActive: () => ui.screenRace && !ui.screenRace.classList.contains('hidden')
  };
})();
