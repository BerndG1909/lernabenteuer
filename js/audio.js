/* global window, navigator, document, Blob, URL, Audio */
(function () {
  'use strict';

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  let cachedVoices = [];
  let voiceListeners = [];
  let speakTimer = null;
  let currentUtterance = null; // Verhindert Garbage-Collection-Bug in iOS Safari
  let unlocked = false;

  // 1. Echte PCM-WAV-Sounds im Speicher erzeugen (funktioniert auf iPhone per <audio> auch bei Stumm-Schalter!)
  const SAMPLE_RATE = 22050;
  const wavUrls = {};
  const audioPool = [];
  const POOL_SIZE = 4;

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

    // Standard 44-Byte RIFF/WAVE Header (16-bit Mono PCM)
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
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
        // Sanfte Hüllkurve gegen Knacken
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
        const a = new Audio();
        a.preload = 'auto';
        a.setAttribute('playsinline', '');
        a.playsInline = true;
        audioPool.push(a);
      }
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

  // Beim ersten Tippen den gesamten Audio-Pool für iOS Safari freischalten (ohne Sprachausgabe zu stören!)
  function unlockMediaPool() {
    if (unlocked) return;
    initWavSounds();
    configureAudioSession();
    if (!wavUrls.silent || !audioPool.length) return;

    unlocked = true;
    audioPool.forEach((a) => {
      try {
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

  // 2. Deutsche Stimmen-Verwaltung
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

  const Sound = {
    version: '1.3',
    soundEnabled: true,
    speechEnabled: true,
    selectedVoiceURI: '',
    speechRate: 0.92,
    speechPitch: 1.02,

    getGermanVoices() {
      if (!cachedVoices.length) {
        refreshVoices();
      }
      return cachedVoices.slice();
    },

    onVoicesChanged(cb) {
      if (typeof cb === 'function') {
        voiceListeners.push(cb);
      }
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

    playClick() {
      if (!this.soundEnabled) return;
      playWav('click');
    },

    playCorrect() {
      if (!this.soundEnabled) return;
      playWav('correct');
    },

    playBonus() {
      if (!this.soundEnabled) return;
      playWav('bonus');
    },

    playWrong() {
      if (!this.soundEnabled) return;
      playWav('wrong');
    },

    playCheckpoint() {
      if (!this.soundEnabled) return;
      playWav('checkpoint');
    },

    playFanfare() {
      if (!this.soundEnabled) return;
      playWav('fanfare');
    },

    playCountdown(isGo) {
      if (!this.soundEnabled) return;
      playWav(isGo ? 'go' : 'beep');
    },

    playTurbo(isNitro) {
      if (!this.soundEnabled) return;
      playWav(isNitro ? 'nitro' : 'turbo');
    },

    speak(text, force) {
      if (!force && !this.speechEnabled) return;
      if (!('speechSynthesis' in window) || !text) return;

      const cleaned = sanitizeForSpeech(text);
      if (!cleaned) return;

      clearTimeout(speakTimer);
      configureAudioSession();

      const doSpeak = () => {
        try {
          const utter = new window.SpeechSynthesisUtterance(cleaned);
          utter.lang = 'de-DE';
          utter.volume = 1;
          utter.rate = Number(this.speechRate) || 0.92;
          utter.pitch = Number(this.speechPitch) || 1.02;

          // Auf iOS bei "Automatisch" KEIN voice-Objekt erzwingen (manche iOS-Voices bleiben sonst stumm),
          // sondern nur wenn der Nutzer bewusst eine Stimme gewählt hat.
          if (!isIOS || this.selectedVoiceURI) {
            const chosen = this.resolveVoice();
            if (chosen) {
              utter.voice = chosen;
              utter.lang = chosen.lang || 'de-DE';
            }
          }

          currentUtterance = utter;
          utter.onend = () => {
            if (currentUtterance === utter) currentUtterance = null;
          };
          utter.onerror = () => {
            if (currentUtterance === utter) currentUtterance = null;
          };

          window.speechSynthesis.speak(utter);
        } catch (_err) {
          // Sprachausgabe nicht verfügbar
        }
      };

      let wasSpeaking = false;
      try {
        wasSpeaking = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
        if (wasSpeaking) {
          window.speechSynthesis.cancel();
        }
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (_err) {
        // ignorieren
      }

      if (isIOS && !wasSpeaking) {
        doSpeak();
      } else {
        speakTimer = setTimeout(doSpeak, wasSpeaking ? 65 : 25);
      }
    },

    stopSpeech() {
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
