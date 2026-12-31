/* global window, navigator, document, Blob, URL, Audio */
(function () {
  'use strict';

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let cachedVoices = [];
  let voiceListeners = [];
  let speakTimer = null;
  let currentUtterance = null;
  let unlocked = false;

  // 1. Echte PCM-WAV-Sounds im Speicher (funktioniert auf iPhone per <audio> auch bei Stumm-Schalter!)
  const SAMPLE_RATE = 22050;
  const wavUrls = {};
  const audioPool = [];
  const POOL_SIZE = 4;
  let voicePlayer = null;
  let voiceQueueToken = 0;

  function configureAudioSession() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch (_err) {
      // nicht unterstützt
    }
  }

  function buildWavUrl(notes) {
    let totalSec = 0.05;
    notes.forEach((n) => {
      const end = (n.start || 0) + (n.dur || 0.15);
      if (end > totalSec) totalSec = end;
    });
    totalSec += 0.04;

    const numSamples = Math.max(1, Math.floor(SAMPLE_RATE * totalSec));
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, SAMPLE_RATE, true);
    view.setUint32(28, SAMPLE_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    const mix = new Float32Array(numSamples);

    notes.forEach((n) => {
      const startSample = Math.floor((n.start || 0) * SAMPLE_RATE);
      const durSamples = Math.floor((n.dur || 0.15) * SAMPLE_RATE);
      const f0 = n.freq || 440;
      const f1 = n.freqEnd || f0;
      const vol = n.vol || 0.35;
      const wave = n.wave || 'triangle';

      let phase = 0;
      for (let i = 0; i < durSamples; i++) {
        const idx = startSample + i;
        if (idx >= numSamples) break;

        const t = i / durSamples;
        const env = (t < 0.06 ? t / 0.06 : 1) * Math.pow(1 - t, 1.35);
        const freq = f0 + (f1 - f0) * t;
        phase += (2 * Math.PI * freq) / SAMPLE_RATE;

        let sample = 0;
        if (wave === 'triangle') {
          sample = (2 / Math.PI) * Math.asin(Math.sin(phase));
        } else if (wave === 'sawtooth') {
          const p = (phase / (2 * Math.PI)) % 1;
          sample = 2 * p - 1;
        } else {
          sample = Math.sin(phase);
        }
        mix[idx] += sample * vol * env;
      }
    });

    for (let i = 0; i < numSamples; i++) {
      const clamped = Math.max(-0.95, Math.min(0.95, mix[i]));
      view.setInt16(44 + i * 2, Math.floor(clamped * 32767), true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  }

  function makeAudioEl() {
    const a = new Audio();
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.playsInline = true;
    return a;
  }

  function initWavSounds() {
    if (wavUrls.click) return;
    try {
      wavUrls.silent = buildWavUrl([{ freq: 440, dur: 0.02, vol: 0.0001 }]);
      wavUrls.click = buildWavUrl([
        { freq: 560, freqEnd: 640, dur: 0.07, vol: 0.28, wave: 'triangle' }
      ]);
      wavUrls.correct = buildWavUrl([
        { freq: 523.25, start: 0, dur: 0.14, vol: 0.34, wave: 'triangle' },
        { freq: 659.25, start: 0.09, dur: 0.16, vol: 0.34, wave: 'triangle' },
        { freq: 783.99, start: 0.18, dur: 0.28, vol: 0.38, wave: 'triangle' }
      ]);
      wavUrls.bonus = buildWavUrl([
        { freq: 659.25, start: 0, dur: 0.12, vol: 0.34, wave: 'triangle' },
        { freq: 880.0, start: 0.08, dur: 0.14, vol: 0.36, wave: 'triangle' },
        { freq: 1174.66, start: 0.16, dur: 0.28, vol: 0.4, wave: 'triangle' }
      ]);
      wavUrls.wrong = buildWavUrl([
        { freq: 270, start: 0, dur: 0.15, vol: 0.26, wave: 'sine' },
        { freq: 215, start: 0.11, dur: 0.2, vol: 0.24, wave: 'sine' }
      ]);
      wavUrls.checkpoint = buildWavUrl([
        { freq: 587.33, start: 0, dur: 0.13, vol: 0.35, wave: 'triangle' },
        { freq: 783.99, start: 0.1, dur: 0.15, vol: 0.35, wave: 'triangle' },
        { freq: 987.77, start: 0.2, dur: 0.26, vol: 0.38, wave: 'triangle' }
      ]);
      wavUrls.fanfare = buildWavUrl([
        { freq: 523.25, start: 0, dur: 0.16, vol: 0.35, wave: 'triangle' },
        { freq: 659.25, start: 0.11, dur: 0.16, vol: 0.35, wave: 'triangle' },
        { freq: 783.99, start: 0.22, dur: 0.18, vol: 0.38, wave: 'triangle' },
        { freq: 1046.5, start: 0.33, dur: 0.45, vol: 0.42, wave: 'triangle' }
      ]);
      wavUrls.beep = buildWavUrl([
        { freq: 440, start: 0, dur: 0.16, vol: 0.3, wave: 'triangle' }
      ]);
      wavUrls.go = buildWavUrl([
        { freq: 880, start: 0, dur: 0.28, vol: 0.32, wave: 'triangle' },
        { freq: 1174.66, start: 0.05, dur: 0.36, vol: 0.36, wave: 'triangle' }
      ]);
      wavUrls.turbo = buildWavUrl([
        { freq: 200, freqEnd: 680, start: 0, dur: 0.3, vol: 0.34, wave: 'triangle' }
      ]);
      wavUrls.nitro = buildWavUrl([
        { freq: 240, freqEnd: 980, start: 0, dur: 0.3, vol: 0.32, wave: 'sawtooth' },
        { freq: 783.99, start: 0.12, dur: 0.16, vol: 0.32, wave: 'triangle' },
        { freq: 1046.5, start: 0.2, dur: 0.26, vol: 0.36, wave: 'triangle' }
      ]);

      for (let i = 0; i < POOL_SIZE; i++) {
        audioPool.push(makeAudioEl());
      }
      voicePlayer = makeAudioEl();
    } catch (_err) {
      // Fallback nicht verfügbar
    }
  }

  let poolCursor = 0;

  function playWav(name) {
    initWavSounds();
    configureAudioSession();
    const url = wavUrls[name];
    if (!url || !audioPool.length) return;

    const player = audioPool[poolCursor % audioPool.length];
    poolCursor += 1;
    try {
      player.pause();
      player.src = url;
      player.currentTime = 0;
      const p = player.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
    } catch (_err) {
      // ignorieren
    }
  }

  // Beim ersten Tippen Sound-Pool UND Voice-Player für iOS Safari freischalten
  function unlockMediaPool() {
    if (unlocked) return;
    initWavSounds();
    configureAudioSession();
    if (!wavUrls.silent || !audioPool.length) return;

    unlocked = true;
    const targets = voicePlayer ? audioPool.concat([voicePlayer]) : audioPool;
    targets.forEach((a) => {
      try {
        if (a.src && a.src !== wavUrls.silent) return;
        a.src = wavUrls.silent;
        const p = a.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (a.src === wavUrls.silent) {
              a.pause();
              a.currentTime = 0;
            }
          }).catch(() => {
            unlocked = false;
          });
        }
      } catch (_err) {
        unlocked = false;
      }
    });

    if (unlocked) {
      document.removeEventListener('touchend', unlockMediaPool, true);
      document.removeEventListener('click', unlockMediaPool, true);
    }
  }

  document.addEventListener('touchend', unlockMediaPool, { capture: true, passive: true });
  document.addEventListener('click', unlockMediaPool, { capture: true, passive: true });

  // 2. Natürliche MP3-Studio-Stimme (de-DE-AmalaNeural) über HTML5 <audio>
  function slugify(str) {
    return String(str)
      .toLowerCase()
      .replace(/ä/g, 'ae')
      .replace(/ö/g, 'oe')
      .replace(/ü/g, 'ue')
      .replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
  }

  const EXACT_PHRASES = {
    'Hallo Vulkan-Forscher! Los geht die heiße Lava-Rallye!': ['p_test'],
    'Hallo Entdecker! Vulkane, Dinos und Riesen-Kräne warten auf dich!': ['p_greet_all'],
    'Hallo Vulkan-Forscher! Bist du bereit für die nächste Lava-Expedition?': ['p_greet_volcano'],
    'Roar! Hallo Dino-Forscher! Auf ins Urzeit-Abenteuer!': ['p_greet_dino'],
    'Helm auf, Bauleiter! Dein großer Kran wartet auf der Baustelle!': ['p_greet_crane'],
    'Lies das Wort! Welches Bild passt?': ['p_read_word'],
    'Lies den Satz! Welches Bild passt?': ['p_read_sent'],
    'Wie viele sind es?': ['p_how_many'],
    'Vulkan-tastisch! Du hast den Vulkangipfel erreicht!': ['p_win_round'],
    'Juhu! Erster Platz! Du hast das Vulkan-Rennen gewonnen!': ['p_win_race'],
    'Super gefahren! Du bist blitzschnell ins Ziel gesaust!': ['p_finish_race']
  };

  function resolveMp3Clips(rawText) {
    if (!rawText) return null;
    const text = String(rawText).trim();

    if (EXACT_PHRASES[text]) {
      return EXACT_PHRASES[text];
    }

    if (text.startsWith('Vulkan-tastisch! Du hast einen neuen Schatz entdeckt')) {
      return ['p_new_treasure'];
    }

    if (text.startsWith('Stark gemacht!') || text.startsWith('Abenteuer-Legende!')) {
      return ['p_greet_all'];
    }

    // Anlaut-Aufgabe: "Welcher Buchstabe ist am Anfang von Dino?"
    let m = text.match(/^Welcher Buchstabe ist am Anfang von (.+?)\??$/i);
    if (m) {
      return ['p_anlaut_von', 'w_' + slugify(m[1])];
    }

    // Wort-Baumeister: "Baue das Wort Kran!"
    m = text.match(/^Baue das Wort (.+?)!?$/i);
    if (m) {
      return ['p_build_word', 'w_' + slugify(m[1])];
    }

    // Plus / Minus: "Was ist 4 plus 3?"
    m = text.match(/^Was ist (\d+) (plus|minus) (\d+)\??$/i);
    if (m) {
      const a = Number(m[1]);
      const b = Number(m[3]);
      if (a >= 0 && a <= 20 && b >= 0 && b <= 20) {
        return ['p_was_ist', 'n_' + a, m[2].toLowerCase() === 'plus' ? 'p_plus' : 'p_minus', 'n_' + b];
      }
    }

    // Lückenaufgabe: "3 plus wie viel ist gleich 7?"
    m = text.match(/^(\d+) plus wie viel ist gleich (\d+)\??$/i);
    if (m) {
      const a = Number(m[1]);
      const sum = Number(m[2]);
      if (a >= 0 && a <= 20 && sum >= 0 && sum <= 20) {
        return ['n_' + a, 'p_plus_how_much', 'n_' + sum];
      }
    }

    // Vergleichen: "Welche Zahl ist größer? 8 oder 5?"
    m = text.match(/^Welche Zahl ist (größer|kleiner)\?\s*(\d+) oder (\d+)\??$/i);
    if (m) {
      const n1 = Number(m[2]);
      const n2 = Number(m[3]);
      if (n1 >= 0 && n1 <= 20 && n2 >= 0 && n2 <= 20) {
        return [m[1].toLowerCase() === 'größer' ? 'p_bigger' : 'p_smaller', 'n_' + n1, 'p_oder', 'n_' + n2];
      }
    }

    // Einzelwort oder Satz aus LernData
    if (window.LernData) {
      const wordMatch = window.LernData.WORDS.find((w) => w.word === text);
      if (wordMatch) {
        return ['w_' + slugify(wordMatch.word)];
      }
      const sentIdx = window.LernData.SENTENCES.findIndex((s) => s.text === text);
      if (sentIdx >= 0) {
        return ['s_' + sentIdx];
      }
    }

    return null;
  }

  function getMp3PlaybackRate(speechRate) {
    const r = Number(speechRate) || 0.92;
    if (r <= 0.82) return 0.88;
    if (r >= 1.04) return 1.12;
    return 1.0;
  }

  function playMp3Queue(clips, fallbackText) {
    initWavSounds();
    configureAudioSession();
    if (!voicePlayer || !clips || !clips.length) return false;

    voiceQueueToken += 1;
    const myToken = voiceQueueToken;
    let idx = 0;

    const playNext = () => {
      if (myToken !== voiceQueueToken) return;
      if (idx >= clips.length) {
        voicePlayer.onended = null;
        voicePlayer.onerror = null;
        return;
      }

      const clipId = clips[idx++];
      voicePlayer.onended = () => playNext();
      voicePlayer.onerror = () => {
        voicePlayer.onended = null;
        voicePlayer.onerror = null;
        if (myToken === voiceQueueToken && fallbackText) {
          speakBrowserTTS(fallbackText);
        }
      };

      try {
        voicePlayer.pause();
        voicePlayer.src = './audio/' + clipId + '.mp3';
        voicePlayer.playbackRate = getMp3PlaybackRate(Sound.speechRate);
        voicePlayer.currentTime = 0;
        const p = voicePlayer.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (myToken === voiceQueueToken && fallbackText && !isIOS) {
              speakBrowserTTS(fallbackText);
            }
          });
        }
      } catch (_err) {
        if (fallbackText) speakBrowserTTS(fallbackText);
      }
    };

    playNext();
    return true;
  }

  // 3. Browser-TTS-Fallback (optional wählbar in den Einstellungen)
  function scoreGermanVoice(voice) {
    const name = (voice.name || '').toLowerCase();
    const lang = (voice.lang || '').toLowerCase();
    let score = 0;
    if (lang === 'de-de') score += 20;
    else if (lang.startsWith('de')) score += 10;

    if (name.includes('natural') || name.includes('online')) score += 50;
    if (name.includes('google deutsch')) score += 45;
    if (name.includes('anna') || name.includes('helena') || name.includes('martin')) score += 35;
    if (name.includes('katja') || name.includes('amala')) score += 30;
    if (name.includes('conrad') || name.includes('killian') || name.includes('florian')) score += 20;
    if (name.includes('hedda') || name.includes('stefan')) score += 5;
    return score;
  }

  function refreshVoices() {
    if (!('speechSynthesis' in window)) return [];
    try {
      const all = window.speechSynthesis.getVoices() || [];
      cachedVoices = all
        .filter((v) => v.lang && v.lang.toLowerCase().startsWith('de'))
        .sort((a, b) => scoreGermanVoice(b) - scoreGermanVoice(a));
    } catch (_err) {
      cachedVoices = [];
    }
    voiceListeners.forEach((cb) => {
      try {
        cb(cachedVoices);
      } catch (_err) {
        // ignorieren
      }
    });
    return cachedVoices;
  }

  if ('speechSynthesis' in window) {
    refreshVoices();
    if (typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }
  }

  function sanitizeForSpeech(text) {
    if (!text) return '';
    return String(text)
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
      .replace(/[„“”"»«]/g, '')
      .replace(/−/g, ' minus ')
      .replace(/\+/g, ' plus ')
      .replace(/=/g, ' ist gleich ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function speakBrowserTTS(text) {
    if (!('speechSynthesis' in window) || !text) return;
    const cleaned = sanitizeForSpeech(text);
    if (!cleaned) return;

    clearTimeout(speakTimer);
    const doSpeak = () => {
      try {
        const utter = new window.SpeechSynthesisUtterance(cleaned);
        utter.lang = 'de-DE';
        utter.volume = 1;
        utter.rate = Number(Sound.speechRate) || 0.92;
        utter.pitch = Number(Sound.speechPitch) || 1.02;

        if (!isIOS || Sound.selectedVoiceURI) {
          const chosen = Sound.resolveVoice();
          if (chosen) {
            utter.voice = chosen;
            utter.lang = chosen.lang || 'de-DE';
          }
        }

        currentUtterance = utter;
        utter.onend = () => { if (currentUtterance === utter) currentUtterance = null; };
        utter.onerror = () => { if (currentUtterance === utter) currentUtterance = null; };
        window.speechSynthesis.speak(utter);
      } catch (_err) {
        // ignorieren
      }
    };

    let wasSpeaking = false;
    try {
      wasSpeaking = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
      if (wasSpeaking) window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    } catch (_err) {
      // ignorieren
    }

    if (isIOS && !wasSpeaking) {
      doSpeak();
    } else {
      speakTimer = setTimeout(doSpeak, wasSpeaking ? 65 : 25);
    }
  }

  const Sound = {
    version: '1.4',
    soundEnabled: true,
    speechEnabled: true,
    selectedVoiceURI: '',
    speechRate: 0.92,
    speechPitch: 1.02,

    getGermanVoices() {
      if (!cachedVoices.length) refreshVoices();
      return cachedVoices.slice();
    },

    onVoicesChanged(cb) {
      if (typeof cb === 'function') voiceListeners.push(cb);
    },

    resolveVoice() {
      const list = this.getGermanVoices();
      if (!list.length) return null;
      if (this.selectedVoiceURI) {
        const match = list.find((v) => v.voiceURI === this.selectedVoiceURI || v.name === this.selectedVoiceURI);
        if (match) return match;
      }
      return list[0];
    },

    playClick() { if (this.soundEnabled) playWav('click'); },
    playCorrect() { if (this.soundEnabled) playWav('correct'); },
    playBonus() { if (this.soundEnabled) playWav('bonus'); },
    playWrong() { if (this.soundEnabled) playWav('wrong'); },
    playCheckpoint() { if (this.soundEnabled) playWav('checkpoint'); },
    playFanfare() { if (this.soundEnabled) playWav('fanfare'); },
    playCountdown(isGo) { if (this.soundEnabled) playWav(isGo ? 'go' : 'beep'); },
    playTurbo(isNitro) { if (this.soundEnabled) playWav(isNitro ? 'nitro' : 'turbo'); },

    speak(text, force) {
      if (!force && !this.speechEnabled) return;
      if (!text) return;

      // Standard (selectedVoiceURI leer): Natürliche MP3-Studio-Stimme (AmalaNeural) nutzen!
      if (!this.selectedVoiceURI) {
        const clips = resolveMp3Clips(text);
        if (clips && clips.length) {
          playMp3Queue(clips, text);
          return;
        }
      }

      speakBrowserTTS(text);
    },

    stopSpeech() {
      voiceQueueToken += 1;
      if (voicePlayer) {
        try {
          voicePlayer.onended = null;
          voicePlayer.onerror = null;
          voicePlayer.pause();
        } catch (_err) {
          // ignorieren
        }
      }
      clearTimeout(speakTimer);
      currentUtterance = null;
      if ('speechSynthesis' in window) {
        try {
          if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
            window.speechSynthesis.cancel();
          }
        } catch (_err) {
          // ignorieren
        }
      }
    }
  };

  window.LernAudio = Sound;
})();
