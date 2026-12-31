/* global window, document, localStorage */
(function () {
  'use strict';

  const STORAGE_KEY = 'vulkanAbenteuer_v1';
  const DAILY_GOAL = 20;

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  const DEFAULT_STATE = {
    stars: 0,
    solvedReading: 0,
    solvedMath: 0,
    roundsCompleted: 0,
    racesWon: 0,
    megaRallyDone: false,
    playedDino: false,
    playedCrane: false,
    currentStreak: 0,
    bestStreak: 0,
    todayDate: todayKey(),
    todayStars: 0,
    theme: 'all',
    difficulty: 1,
    settings: {
      syllables: true,
      uppercase: false,
      mathAid: true,
      speech: true,
      sound: true,
      voiceURI: '',
      speechRate: 0.92,
      speechPitch: 1.02,
      roundLength: 8
    }
  };

  let state = loadState();
  let session = {
    active: false,
    mode: null,
    totalSteps: 8,
    stepIndex: 0,
    starsBeforeRound: 0,
    lastKey: null,
    currentTask: null,
    locked: false,
    builderPicks: [],
    countedSet: new Set()
  };
  let nextTimer = null;

  // DOM-Referenzen
  const el = {
    btnHome: document.getElementById('btn-home'),
    btnStickers: document.getElementById('btn-stickers'),
    btnSoundQuick: document.getElementById('btn-sound-quick'),
    soundIcon: document.getElementById('sound-icon'),
    btnSettings: document.getElementById('btn-settings'),
    starCount: document.getElementById('star-count'),
    brandMascot: document.getElementById('brand-mascot'),
    brandName: document.getElementById('brand-name'),
    greetingText: document.getElementById('greeting-text'),
    btnSpeakGreeting: document.getElementById('btn-speak-greeting'),

    homeRankBadge: document.getElementById('home-rank-badge'),
    homeDailyBadge: document.getElementById('home-daily-badge'),
    homeRankBar: document.getElementById('home-rank-bar'),
    homeRankNext: document.getElementById('home-rank-next'),

    screenHome: document.getElementById('screen-home'),
    screenGame: document.getElementById('screen-game'),
    screenRace: document.getElementById('screen-race'),
    btnOpenRace: document.getElementById('btn-open-race'),
    celebrationTitle: document.getElementById('celebration-title'),
    celebrationIcon: document.querySelector('#modal-celebration .chest-bounce'),

    gameModeBadge: document.getElementById('game-mode-badge'),
    progressText: document.getElementById('progress-text'),
    rocketTrack: document.getElementById('rocket-track'),
    taskInstruction: document.getElementById('task-instruction'),
    btnSpeakTask: document.getElementById('btn-speak-task'),
    taskPrompt: document.getElementById('task-prompt'),
    taskAid: document.getElementById('task-aid'),
    feedbackBar: document.getElementById('feedback-bar'),
    answerArea: document.getElementById('answer-area'),

    confettiLayer: document.getElementById('confetti-layer'),

    modalCelebration: document.getElementById('modal-celebration'),
    celebrationSummary: document.getElementById('celebration-summary'),
    newStickerBox: document.getElementById('new-sticker-box'),
    newStickerEmoji: document.getElementById('new-sticker-emoji'),
    newStickerName: document.getElementById('new-sticker-name'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnCelebrationHome: document.getElementById('btn-celebration-home'),

    modalStickers: document.getElementById('modal-stickers'),
    stickersSubtitle: document.getElementById('stickers-subtitle'),
    scoreDashboard: document.getElementById('score-dashboard'),
    achievementGrid: document.getElementById('achievement-grid'),
    stickerGrid: document.getElementById('sticker-grid'),

    modalSettings: document.getElementById('modal-settings'),
    optSyllables: document.getElementById('opt-syllables'),
    optUppercase: document.getElementById('opt-uppercase'),
    optMathAid: document.getElementById('opt-math-aid'),
    optSpeech: document.getElementById('opt-speech'),
    optVoice: document.getElementById('opt-voice'),
    optSpeechRate: document.getElementById('opt-speech-rate'),
    optSpeechPitch: document.getElementById('opt-speech-pitch'),
    btnTestSound: document.getElementById('btn-test-sound'),
    btnTestVoice: document.getElementById('btn-test-voice'),
    voiceStatusNote: document.getElementById('voice-status-note'),
    voiceTipNote: document.getElementById('voice-tip-note'),
    optSound: document.getElementById('opt-sound'),
    optRoundLength: document.getElementById('opt-round-length'),
    statsSummary: document.getElementById('stats-summary'),
    btnResetProgress: document.getElementById('btn-reset-progress')
  };

  function structuredCloneFallback(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function ensureTodayFresh(s) {
    const today = todayKey();
    if (s.todayDate !== today) {
      s.todayDate = today;
      s.todayStars = 0;
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('sternenAbenteuer_v1');
      if (!raw) return structuredCloneFallback(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      const merged = {
        ...DEFAULT_STATE,
        ...parsed,
        settings: {
          ...DEFAULT_STATE.settings,
          ...(parsed.settings || {})
        }
      };
      ensureTodayFresh(merged);
      return merged;
    } catch (_err) {
      return structuredCloneFallback(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Speicher voll oder blockiert
    }
  }

  function getRankInfo(stars) {
    const ranks = window.LernData.RANKS;
    let current = ranks[0];
    let next = null;
    for (let i = 0; i < ranks.length; i++) {
      if (stars >= ranks[i].minStars) {
        current = ranks[i];
        next = ranks[i + 1] || null;
      }
    }
    let pct = 100;
    if (next) {
      const span = Math.max(1, next.minStars - current.minStars);
      pct = Math.min(100, Math.round(((stars - current.minStars) / span) * 100));
    }
    return { current, next, pct };
  }

  function addCrystals(amount) {
    ensureTodayFresh(state);
    state.stars += amount;
    state.todayStars += amount;
    saveState();
    el.starCount.textContent = String(state.stars);
  }

  function recordSolvedTask(isReading) {
    state.currentStreak = (state.currentStreak || 0) + 1;
    if (state.currentStreak > (state.bestStreak || 0)) {
      state.bestStreak = state.currentStreak;
    }

    if (isReading) {
      state.solvedReading += 1;
    } else {
      state.solvedMath += 1;
    }

    // Serien-Bonus: alle 5 Aufgaben +2 Bonus, alle 3 Aufgaben +1 Bonus
    let bonus = 0;
    if (state.currentStreak > 0 && state.currentStreak % 5 === 0) {
      bonus = 2;
    } else if (state.currentStreak > 0 && state.currentStreak % 3 === 0) {
      bonus = 1;
    }

    addCrystals(1 + bonus);
    return { bonus, streak: state.currentStreak };
  }

  function resetStreak() {
    state.currentStreak = 0;
    saveState();
  }

  function syncAudioSettings() {
    window.LernAudio.soundEnabled = Boolean(state.settings.sound);
    window.LernAudio.speechEnabled = Boolean(state.settings.speech);
    window.LernAudio.selectedVoiceURI = state.settings.voiceURI || '';
    window.LernAudio.speechRate = Number(state.settings.speechRate) || 0.92;
    window.LernAudio.speechPitch = Number(state.settings.speechPitch) || 1.02;
    const anyOn = state.settings.sound || state.settings.speech;
    el.soundIcon.textContent = anyOn ? '🔊' : '🔇';
  }

  function populateVoiceDropdown() {
    if (!el.optVoice) return;
    const voices = window.LernAudio.getGermanVoices();
    const current = state.settings.voiceURI || '';
    const options = ['<option value="">Automatisch (beste deutsche Stimme)</option>'];
    voices.forEach((v) => {
      const label = `${v.name} (${v.lang})`;
      const sel = v.voiceURI === current ? ' selected' : '';
      options.push(`<option value="${escapeHtml(v.voiceURI)}"${sel}>${escapeHtml(label)}</option>`);
    });
    el.optVoice.innerHTML = options.join('');
    if (el.voiceStatusNote) {
      const active = window.LernAudio.resolveVoice();
      el.voiceStatusNote.textContent = active
        ? `Aktiv: ${active.name}`
        : 'Keine deutsche Browser-Stimme gefunden';
      if (el.voiceTipNote && active) {
        const lower = (active.name || '').toLowerCase();
        if (lower.includes('natural') || lower.includes('online')) {
          el.voiceTipNote.textContent = 'Super! Du nutzt bereits eine besonders natürliche Online-Stimme. ✓';
        } else {
          el.voiceTipNote.textContent = 'Tipp: In Microsoft Edge stehen besonders natürliche Stimmen (z. B. Katja / Amala / Conrad Online Natural) kostenlos bereit.';
        }
      }
    }
  }

  function formatCase(text) {
    return state.settings.uppercase ? text.toUpperCase() : text;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderSyllablesHtml(syllables) {
    if (!state.settings.syllables) {
      return escapeHtml(formatCase(syllables.join('')));
    }
    return syllables
      .map((syl, idx) => `<span class="syl-${idx % 2}">${escapeHtml(formatCase(syl))}</span>`)
      .join('');
  }

  function updateHeaderAndHome() {
    ensureTodayFresh(state);
    el.starCount.textContent = String(state.stars);
    syncAudioSettings();

    // Thema anwenden
    const themeMeta = (window.LernData.THEMES && window.LernData.THEMES[state.theme]) || window.LernData.THEMES.all;
    document.body.dataset.theme = themeMeta.id;
    if (el.brandMascot) el.brandMascot.textContent = themeMeta.brandIcon;
    if (el.brandName) el.brandName.textContent = themeMeta.brandName;
    document.querySelectorAll('.theme-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.themePick === themeMeta.id);
    });

    // Schwierigkeits-Chips aktualisieren
    document.querySelectorAll('.diff-chip').forEach((chip) => {
      const val = Number(chip.dataset.diff);
      chip.classList.toggle('active', val === state.difficulty);
    });

    // Rang-Leiste & Tagesziel aktualisieren
    const rankInfo = getRankInfo(state.stars);
    if (el.homeRankBadge) {
      el.homeRankBadge.textContent = `${rankInfo.current.icon} Stufe ${rankInfo.current.level}: ${rankInfo.current.title}`;
    }
    if (el.homeDailyBadge) {
      const doneMark = state.todayStars >= DAILY_GOAL ? ' ✓' : '';
      el.homeDailyBadge.textContent = `☀️ Heute: ${state.todayStars} / ${DAILY_GOAL} 💎${doneMark}`;
    }
    if (el.homeRankBar) {
      el.homeRankBar.style.width = `${rankInfo.pct}%`;
    }
    if (el.homeRankNext) {
      if (rankInfo.next) {
        const missing = rankInfo.next.minStars - state.stars;
        el.homeRankNext.textContent = `Noch ${missing} 💎 bis „${rankInfo.next.title}“ (${rankInfo.next.icon})`;
      } else {
        el.homeRankNext.textContent = 'Höchster Rang erreicht – du bist eine echte Vulkan-Legende! 👑';
      }
    }

    // Begrüßung anpassen
    if (state.stars === 0) {
      el.greetingText.textContent = themeMeta.greeting;
    } else {
      const nextSticker = window.LernData.STICKERS.find((s) => s.stars > state.stars);
      if (nextSticker) {
        const diff = nextSticker.stars - state.stars;
        el.greetingText.textContent = `Stark gemacht! Du hast schon ${state.stars} Kristalle. Noch ${diff} bis zum Schatz „${nextSticker.name}“!`;
      } else {
        el.greetingText.textContent = `Abenteuer-Legende! Du hast schon ${state.stars} Kristalle und alle 24 Schätze entdeckt!`;
      }
    }
  }

  function showHome() {
    clearTimeout(nextTimer);
    if (window.LernRace) window.LernRace.stopRace();
    window.LernAudio.stopSpeech();
    session.active = false;
    el.screenGame.classList.add('hidden');
    if (el.screenRace) el.screenRace.classList.add('hidden');
    el.screenHome.classList.remove('hidden');
    el.btnHome.classList.add('hidden');
    el.modalCelebration.classList.add('hidden');
    updateHeaderAndHome();
  }

  function openRaceScreen() {
    clearTimeout(nextTimer);
    window.LernAudio.playClick();
    session.active = false;
    session.mode = 'lava-rallye';
    el.screenHome.classList.add('hidden');
    el.screenGame.classList.add('hidden');
    el.modalCelebration.classList.add('hidden');
    el.btnHome.classList.remove('hidden');
    window.LernRace.openSetup();
  }

  function startRound(mode) {
    clearTimeout(nextTimer);
    if (window.LernRace) window.LernRace.stopRace();
    window.LernAudio.playClick();
    session = {
      active: true,
      mode,
      totalSteps: Number(state.settings.roundLength) || 8,
      stepIndex: 0,
      starsBeforeRound: state.stars,
      lastKey: null,
      currentTask: null,
      locked: false,
      builderPicks: [],
      countedSet: new Set()
    };

    el.screenHome.classList.add('hidden');
    if (el.screenRace) el.screenRace.classList.add('hidden');
    el.screenGame.classList.remove('hidden');
    el.btnHome.classList.remove('hidden');
    el.modalCelebration.classList.add('hidden');
    el.gameModeBadge.textContent = window.LernData.MODE_LABELS[mode] || '🌋 Expedition';

    loadNextTask();
  }

  function renderProgressTrack() {
    el.progressText.textContent = `Station ${Math.min(session.stepIndex + 1, session.totalSteps)} von ${session.totalSteps}`;
    const stepsHtml = [];
    for (let i = 0; i < session.totalSteps; i++) {
      let cls = 'track-step';
      let icon = '🪨';
      if (i < session.stepIndex) {
        cls += ' done';
        icon = '💎';
      } else if (i === session.stepIndex) {
        cls += ' current';
        icon = '🔥';
      }
      stepsHtml.push(`<div class="${cls}">${icon}</div>`);
    }
    stepsHtml.push('<div class="track-goal" title="Vulkangipfel">🌋</div>');
    el.rocketTrack.innerHTML = stepsHtml.join('');
  }

  function loadNextTask() {
    session.locked = false;
    session.builderPicks = [];
    session.countedSet = new Set();

    const task = window.LernGenerators.generateTask(
      session.mode,
      state.difficulty,
      session.lastKey,
      session.stepIndex,
      state.theme
    );
    session.currentTask = task;
    session.lastKey = task.key;

    renderProgressTrack();
    renderCurrentTask();

    if (state.settings.speech && task.speakText) {
      window.LernAudio.speak(task.speakText, false);
    }
  }

  function renderTenFrame(aid) {
    const rows = aid.limit > 10 ? 2 : 1;
    const totalCells = rows * 10;
    const states = new Array(totalCells).fill('empty');

    if (aid.op === '+') {
      for (let i = 0; i < aid.a && i < totalCells; i++) states[i] = 'blue';
      for (let i = aid.a; i < aid.a + aid.b && i < totalCells; i++) states[i] = 'red';
    } else {
      const remain = Math.max(0, aid.a - aid.b);
      for (let i = 0; i < remain && i < totalCells; i++) states[i] = 'blue';
      for (let i = remain; i < aid.a && i < totalCells; i++) states[i] = 'crossed';
    }

    const rowHtml = [];
    for (let r = 0; r < rows; r++) {
      const dots = [];
      for (let c = 0; c < 10; c++) {
        if (c === 5) dots.push('<div class="ten-frame-divider"></div>');
        const st = states[r * 10 + c];
        dots.push(`<div class="dot ${st !== 'empty' ? st : ''}"></div>`);
      }
      rowHtml.push(`<div class="ten-frame-row">${dots.join('')}</div>`);
    }
    return `<div class="ten-frame-wrap" aria-label="Rechenhilfe Punktefeld">${rowHtml.join('')}</div>`;
  }

  function renderCurrentTask() {
    const task = session.currentTask;
    if (!task) return;

    el.taskInstruction.textContent = task.instruction;
    el.feedbackBar.textContent = '';
    el.feedbackBar.className = 'feedback-bar';

    // 1. Prompt rendern
    if (task.promptType === 'emoji') {
      el.taskPrompt.innerHTML = `<div class="prompt-emoji-big">${task.emoji}</div>`;
    } else if (task.promptType === 'word') {
      el.taskPrompt.innerHTML = `<div class="prompt-word">${renderSyllablesHtml(task.syllables)}</div>`;
    } else if (task.promptType === 'sentence') {
      const wordsHtml = task.sentenceWords.map((syls) => renderSyllablesHtml(syls)).join(' ');
      el.taskPrompt.innerHTML = `<div class="prompt-sentence">${wordsHtml}</div>`;
    } else if (task.promptType === 'count') {
      const items = [];
      for (let i = 0; i < task.count; i++) {
        const cls = session.countedSet.has(i) ? 'count-item counted' : 'count-item';
        items.push(`<span class="${cls}" data-count-idx="${i}" role="button" tabindex="0">${task.emoji}</span>`);
      }
      el.taskPrompt.innerHTML = `<div class="count-board">${items.join('')}</div>`;
      el.taskPrompt.querySelectorAll('.count-item').forEach((node) => {
        node.addEventListener('click', () => {
          const idx = Number(node.dataset.countIdx);
          if (session.countedSet.has(idx)) {
            session.countedSet.delete(idx);
            node.classList.remove('counted');
          } else {
            session.countedSet.add(idx);
            node.classList.add('counted');
            window.LernAudio.playClick();
          }
        });
      });
    } else if (task.promptType === 'math') {
      const symbol = task.math.op === '-' ? '−' : '+';
      el.taskPrompt.innerHTML = `<div class="prompt-math">${task.math.a} ${symbol} ${task.math.b} = <span class="math-blank">?</span></div>`;
    } else if (task.promptType === 'math-gap') {
      el.taskPrompt.innerHTML = `<div class="prompt-math">${task.math.a} + <span class="math-blank">?</span> = ${task.math.sum}</div>`;
    }

    // 2. Visuelle Hilfe rendern
    if (task.kind === 'word-builder') {
      el.taskAid.classList.remove('hidden');
      renderWordSlots();
    } else if (task.aid && task.aid.type === 'ten-frame' && state.settings.mathAid) {
      el.taskAid.classList.remove('hidden');
      el.taskAid.innerHTML = renderTenFrame(task.aid);
    } else {
      el.taskAid.classList.add('hidden');
      el.taskAid.innerHTML = '';
    }

    // 3. Antwortbereich rendern
    renderAnswerArea(task);
  }

  function renderWordSlots() {
    const task = session.currentTask;
    const slots = [];
    for (let i = 0; i < task.targetWord.length; i++) {
      const pick = session.builderPicks[i];
      if (pick) {
        slots.push(`<div class="letter-slot filled">${escapeHtml(formatCase(pick.char))}</div>`);
      } else {
        slots.push('<div class="letter-slot"></div>');
      }
    }
    el.taskAid.innerHTML = `<div class="word-slots">${slots.join('')}</div>`;
  }

  function renderAnswerArea(task) {
    el.answerArea.innerHTML = '';

    if (task.kind === 'choice-text' || task.kind === 'choice-picture') {
      el.answerArea.className = task.gridCols === 2 ? 'answer-area grid-2' : 'answer-area grid-4';

      task.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = task.kind === 'choice-picture' ? 'choice-btn picture-choice' : 'choice-btn';
        if (task.kind === 'choice-picture') {
          btn.textContent = opt.emoji;
          if (opt.ariaLabel) btn.setAttribute('aria-label', opt.ariaLabel);
        } else {
          btn.textContent = formatCase(opt.label);
        }

        btn.addEventListener('click', () => handleChoiceClick(btn, opt));
        el.answerArea.appendChild(btn);
      });
      return;
    }

    if (task.kind === 'word-builder') {
      el.answerArea.className = 'answer-area grid-tiles';
      const usedIds = new Set(session.builderPicks.map((p) => p.id));

      task.tiles.forEach((tile) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn tile-btn' + (usedIds.has(tile.id) ? ' used' : '');
        btn.textContent = formatCase(tile.char);
        btn.addEventListener('click', () => handleTilePick(tile, btn));
        el.answerArea.appendChild(btn);
      });

      const undoRow = document.createElement('div');
      undoRow.className = 'undo-row';
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.className = 'undo-btn';
      undoBtn.textContent = '↩️ Buchstaben zurück';
      undoBtn.addEventListener('click', () => {
        if (session.locked || session.builderPicks.length === 0) return;
        session.builderPicks.pop();
        window.LernAudio.playClick();
        renderWordSlots();
        renderAnswerArea(task);
      });
      undoRow.appendChild(undoBtn);
      el.answerArea.appendChild(undoRow);
    }
  }

  function handleChoiceClick(btn, opt) {
    if (session.locked || btn.disabled) return;

    if (opt.isCorrect) {
      btn.classList.add('correct');
      onTaskSolved();
    } else {
      btn.classList.add('wrong');
      btn.disabled = true;
      resetStreak();
      window.LernAudio.playWrong();
      const msg = pickRandom(window.LernData.TRY_AGAIN);
      el.feedbackBar.textContent = msg;
      el.feedbackBar.className = 'feedback-bar try';
    }
  }

  function handleTilePick(tile, btn) {
    if (session.locked) return;
    const task = session.currentTask;
    if (session.builderPicks.length >= task.targetWord.length) return;

    session.builderPicks.push(tile);
    btn.classList.add('used');
    window.LernAudio.playClick();
    renderWordSlots();

    if (session.builderPicks.length === task.targetWord.length) {
      const built = session.builderPicks.map((p) => p.char).join('');
      if (built.toLowerCase() === task.targetWord.toLowerCase()) {
        onTaskSolved();
      } else {
        session.locked = true;
        resetStreak();
        window.LernAudio.playWrong();
        el.feedbackBar.textContent = 'Fast! Probier die Buchstaben nochmal neu!';
        el.feedbackBar.className = 'feedback-bar try';
        setTimeout(() => {
          if (!session.active) return;
          session.locked = false;
          session.builderPicks = [];
          renderWordSlots();
          renderAnswerArea(task);
        }, 900);
      }
    }
  }

  function onTaskSolved() {
    session.locked = true;

    const task = session.currentTask;
    const isReading = task.key.startsWith('anlaut-') || task.key.startsWith('word-') ||
      task.key.startsWith('build-') || task.key.startsWith('sent-');

    const reward = recordSolvedTask(isReading);
    if (reward.bonus > 0) {
      window.LernAudio.playBonus();
    } else {
      window.LernAudio.playCorrect();
    }

    const praise = pickRandom(window.LernData.PRAISE);
    el.feedbackBar.textContent = reward.bonus > 0
      ? `${praise} (+${1 + reward.bonus} 💎 Serien-Bonus!)`
      : praise;
    el.feedbackBar.className = 'feedback-bar good';

    if (state.settings.speech && task.revealSpeakText) {
      window.LernAudio.speak(task.revealSpeakText, false);
    }

    spawnConfetti(reward.bonus > 0 ? 30 : 18);

    session.stepIndex += 1;
    renderProgressTrack();

    nextTimer = setTimeout(() => {
      if (!session.active) return;
      if (session.stepIndex >= session.totalSteps) {
        finishRound();
      } else {
        loadNextTask();
      }
    }, 1350);
  }

  function finishRound() {
    session.active = false;
    const roundBonus = 3;
    addCrystals(roundBonus);
    state.roundsCompleted += 1;
    if (state.theme === 'dino') state.playedDino = true;
    if (state.theme === 'crane') state.playedCrane = true;
    saveState();

    window.LernAudio.playFanfare();
    spawnConfetti(60);

    const gained = state.stars - session.starsBeforeRound;
    if (el.celebrationIcon) el.celebrationIcon.textContent = '🌋';
    if (el.celebrationTitle) el.celebrationTitle.textContent = 'Vulkan-tastisch! Gipfel erreicht!';
    el.celebrationSummary.textContent = `Du hast alle ${session.totalSteps} Stationen gemeistert und ${gained} Lava-Kristalle (inkl. +${roundBonus} Gipfel-Bonus) gesammelt!`;

    showCelebrationWithStickers(
      session.starsBeforeRound,
      'Vulkan-tastisch! Du hast den Vulkangipfel erreicht!'
    );
  }

  function finishRaceCelebration(result) {
    addCrystals(result.bonusCrystals);
    state.roundsCompleted += 1;
    if (result.won) {
      state.racesWon = (state.racesWon || 0) + 1;
    }
    if (result.lengthId === 'mega') {
      state.megaRallyDone = true;
    }
    if (state.theme === 'dino') state.playedDino = true;
    if (state.theme === 'crane') state.playedCrane = true;
    saveState();

    window.LernAudio.playFanfare();
    spawnConfetti(result.won ? 75 : 48);

    const totalGained = state.stars - result.starsBeforeRace;
    if (el.celebrationIcon) el.celebrationIcon.textContent = result.won ? '🏆' : '🏁';
    if (el.celebrationTitle) {
      el.celebrationTitle.textContent = result.won
        ? '1. Platz! Du hast die Lava-Rallye gewonnen!'
        : 'Super Rennen! Tolle Aufholjagd!';
    }
    el.celebrationSummary.textContent = `Mit dem ${result.carName} hast du ${result.solvedCount} Aufgaben gelöst und ${totalGained} Lava-Kristalle (inkl. +${result.bonusCrystals} Ziel-Bonus) gewonnen!`;

    showCelebrationWithStickers(
      result.starsBeforeRace,
      result.won
        ? 'Juhu! Erster Platz! Du hast das Vulkan-Rennen gewonnen!'
        : 'Super gefahren! Du bist blitzschnell ins Ziel gesaust!'
    );
  }

  function showCelebrationWithStickers(starsBefore, fallbackSpeech) {
    const newlyUnlocked = window.LernData.STICKERS.filter(
      (s) => s.stars > starsBefore && s.stars <= state.stars
    );

    if (newlyUnlocked.length > 0) {
      const latest = newlyUnlocked[newlyUnlocked.length - 1];
      el.newStickerEmoji.textContent = latest.emoji;
      el.newStickerName.textContent = latest.name;
      el.newStickerBox.classList.remove('hidden');
      if (state.settings.speech) {
        window.LernAudio.speak(`Vulkan-tastisch! Du hast einen neuen Schatz entdeckt: ${latest.name}!`, false);
      }
    } else {
      el.newStickerBox.classList.add('hidden');
      if (state.settings.speech) {
        window.LernAudio.speak(fallbackSpeech, false);
      }
    }

    el.modalCelebration.classList.remove('hidden');
  }

  function openStickersModal() {
    ensureTodayFresh(state);
    window.LernAudio.playClick();
    const rankInfo = getRankInfo(state.stars);
    const unlockedCount = window.LernData.STICKERS.filter((s) => state.stars >= s.stars).length;

    el.stickersSubtitle.textContent = `${rankInfo.current.icon} Stufe ${rankInfo.current.level}: ${rankInfo.current.title} · ${unlockedCount} von ${window.LernData.STICKERS.length} Schätzen entdeckt`;

    // Statistik-Kacheln
    if (el.scoreDashboard) {
      el.scoreDashboard.innerHTML = `
        <div class="score-tile"><strong>${state.stars} 💎</strong><span>Kristalle gesamt</span></div>
        <div class="score-tile"><strong>${state.todayStars} / ${DAILY_GOAL}</strong><span>Heute gesammelt</span></div>
        <div class="score-tile"><strong>${state.bestStreak || 0} ⚡</strong><span>Beste Serie</span></div>
        <div class="score-tile"><strong>${state.racesWon || 0} 🏆</strong><span>Rennen gewonnen</span></div>
      `;
    }

    // Abzeichen rendern
    if (el.achievementGrid) {
      el.achievementGrid.innerHTML = window.LernData.ACHIEVEMENTS.map((ach) => {
        const unlocked = ach.check(state);
        return `
          <div class="ach-card ${unlocked ? 'unlocked' : 'locked'}">
            <span class="ach-ico" aria-hidden="true">${ach.icon}</span>
            <div class="ach-copy">
              <strong>${escapeHtml(ach.title)} ${unlocked ? '✓' : ''}</strong>
              <small>${escapeHtml(ach.desc)}</small>
            </div>
          </div>
        `;
      }).join('');
    }

    // Schätze rendern
    el.stickerGrid.innerHTML = window.LernData.STICKERS.map((s) => {
      const unlocked = state.stars >= s.stars;
      const needed = s.stars - state.stars;
      return `
        <div class="sticker-cell ${unlocked ? 'unlocked' : 'locked'}">
          <span class="st-ico" aria-hidden="true">${s.emoji}</span>
          <span class="st-name">${unlocked ? escapeHtml(s.name) : '???'}</span>
          <span class="st-cost">${unlocked ? 'Entdeckt ✓' : `Noch ${needed} 💎`}</span>
        </div>
      `;
    }).join('');

    el.modalStickers.classList.remove('hidden');
  }

  function openSettingsModal() {
    window.LernAudio.playClick();
    el.optSyllables.checked = Boolean(state.settings.syllables);
    el.optUppercase.checked = Boolean(state.settings.uppercase);
    el.optMathAid.checked = Boolean(state.settings.mathAid);
    el.optSpeech.checked = Boolean(state.settings.speech);
    el.optSound.checked = Boolean(state.settings.sound);
    el.optRoundLength.value = String(state.settings.roundLength || 8);
    if (el.optSpeechRate) el.optSpeechRate.value = String(state.settings.speechRate || 0.92);
    if (el.optSpeechPitch) el.optSpeechPitch.value = String(state.settings.speechPitch || 1.02);
    populateVoiceDropdown();

    el.statsSummary.textContent = `Gelesen: ${state.solvedReading} · Gerechnet: ${state.solvedMath} · Runden: ${state.roundsCompleted} · v${window.LernAudio.version || '1.3'}`;
    el.modalSettings.classList.remove('hidden');
  }

  function spawnConfetti(count) {
    const colors = ['#fde047', '#fb923c', '#ef4444', '#f59e0b', '#38bdf8', '#2dd4bf'];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.35}s`;
      piece.style.animationDuration = `${1.3 + Math.random() * 0.9}s`;
      el.confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 2400);
    }
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  // Event-Listener registrieren
  function bindEvents() {
    el.btnHome.addEventListener('click', showHome);
    el.btnStickers.addEventListener('click', openStickersModal);
    el.btnSettings.addEventListener('click', openSettingsModal);

    el.btnSoundQuick.addEventListener('click', () => {
      const currentlyOn = state.settings.sound || state.settings.speech;
      state.settings.sound = !currentlyOn;
      state.settings.speech = !currentlyOn;
      if (currentlyOn) window.LernAudio.stopSpeech();
      saveState();
      syncAudioSettings();
      if (!currentlyOn) window.LernAudio.playClick();
    });

    el.btnSpeakGreeting.addEventListener('click', () => {
      window.LernAudio.speak(el.greetingText.textContent, true);
    });

    el.btnSpeakTask.addEventListener('click', () => {
      if (session.currentTask && session.currentTask.speakText) {
        window.LernAudio.speak(session.currentTask.speakText, true);
      }
    });

    if (el.btnTestSound) {
      el.btnTestSound.addEventListener('click', () => {
        const prev = window.LernAudio.soundEnabled;
        window.LernAudio.soundEnabled = true;
        window.LernAudio.playFanfare();
        window.LernAudio.soundEnabled = prev;
      });
    }

    if (el.btnTestVoice) {
      el.btnTestVoice.addEventListener('click', () => {
        window.LernAudio.speak('Hallo Vulkan-Forscher! Los geht die heiße Lava-Rallye!', true);
      });
    }

    // Themen-Auswahl
    document.querySelectorAll('.theme-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.theme = chip.dataset.themePick || 'all';
        saveState();
        window.LernAudio.playClick();
        updateHeaderAndHome();
      });
    });

    // Schwierigkeitsstufen
    document.querySelectorAll('.diff-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        state.difficulty = Number(chip.dataset.diff);
        saveState();
        window.LernAudio.playClick();
        updateHeaderAndHome();
      });
    });

    // Spielmodus starten
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => startRound(btn.dataset.mode));
    });

    if (el.btnOpenRace) {
      el.btnOpenRace.addEventListener('click', openRaceScreen);
    }

    // Feier-Modal Buttons
    el.btnPlayAgain.addEventListener('click', () => {
      if (session.mode === 'lava-rallye' && window.LernRace) {
        el.modalCelebration.classList.add('hidden');
        window.LernRace.startRace();
      } else if (session.mode) {
        startRound(session.mode);
      }
    });
    el.btnCelebrationHome.addEventListener('click', showHome);

    // Modale schließen
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.closeModal;
        const modal = document.getElementById(targetId);
        if (modal) modal.classList.add('hidden');
      });
    });

    [el.modalStickers, el.modalSettings].forEach((backdrop) => {
      backdrop.addEventListener('click', (evt) => {
        if (evt.target === backdrop) backdrop.classList.add('hidden');
      });
    });

    // Eltern-Einstellungen live speichern
    const onSettingsChange = () => {
      state.settings.syllables = el.optSyllables.checked;
      state.settings.uppercase = el.optUppercase.checked;
      state.settings.mathAid = el.optMathAid.checked;
      state.settings.speech = el.optSpeech.checked;
      state.settings.sound = el.optSound.checked;
      state.settings.roundLength = Number(el.optRoundLength.value) || 8;
      if (el.optVoice) state.settings.voiceURI = el.optVoice.value || '';
      if (el.optSpeechRate) state.settings.speechRate = Number(el.optSpeechRate.value) || 0.92;
      if (el.optSpeechPitch) state.settings.speechPitch = Number(el.optSpeechPitch.value) || 1.02;

      saveState();
      syncAudioSettings();
      if (el.voiceStatusNote) {
        const active = window.LernAudio.resolveVoice();
        el.voiceStatusNote.textContent = active
          ? `Aktiv: ${active.name}`
          : 'Keine deutsche Browser-Stimme gefunden';
      }

      if (session.active && session.currentTask) {
        renderCurrentTask();
      } else if (window.LernRace && window.LernRace.isActive()) {
        window.LernRace.refreshCurrentTask();
      }
    };

    [
      el.optSyllables,
      el.optUppercase,
      el.optMathAid,
      el.optSpeech,
      el.optVoice,
      el.optSpeechRate,
      el.optSpeechPitch,
      el.optSound,
      el.optRoundLength
    ].filter(Boolean).forEach((input) => input.addEventListener('change', onSettingsChange));

    window.LernAudio.onVoicesChanged(() => {
      if (!el.modalSettings.classList.contains('hidden')) {
        populateVoiceDropdown();
      }
    });

    el.btnResetProgress.addEventListener('click', () => {
      if (window.confirm('Möchtest du alle gesammelten Lava-Kristalle, Ränge und Vulkan-Schätze wirklich zurücksetzen?')) {
        state = structuredCloneFallback(DEFAULT_STATE);
        saveState();
        el.modalSettings.classList.add('hidden');
        showHome();
      }
    });
  }

  // Start
  bindEvents();
  if (window.LernRace) {
    window.LernRace.init({
      getState: () => state,
      formatCase,
      escapeHtml,
      renderSyllablesHtml,
      renderTenFrame,
      awardCrystal: (isReading) => recordSolvedTask(isReading),
      awardBonusCrystal: (amount) => addCrystals(amount),
      resetStreak,
      onRaceFinished: finishRaceCelebration
    });
  }
  updateHeaderAndHome();

  // Offline-Service-Worker auf HTTPS (z. B. GitHub Pages) oder localhost registrieren
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
  }
})();
