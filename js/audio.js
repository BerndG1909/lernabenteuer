/* global window */
(function () {
  'use strict';

  let audioCtx = null;
  let cachedVoices = [];
  let voiceListeners = [];
  let speakTimer = null;

  function getContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, startOffset, type, gainPeak) {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime + (startOffset || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak || 0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function scoreGermanVoice(voice) {
    const name = (voice.name || '').toLowerCase();
    const lang = (voice.lang || '').toLowerCase();
    let score = 0;
    if (lang === 'de-de') score += 20;
    else if (lang.startsWith('de')) score += 10;

    // Natürliche Stimmen (Edge Natural / Google Deutsch / macOS Anna) bevorzugen
    if (name.includes('natural') || name.includes('online')) score += 50;
    if (name.includes('google deutsch')) score += 45;
    if (name.includes('katja') || name.includes('amala') || name.includes('anna')) score += 25;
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

  // iOS/iPadOS Safari entsperrt Web Audio beim ersten Tippen
  const unlockAudio = () => {
    getContext();
    window.removeEventListener('touchstart', unlockAudio);
    window.removeEventListener('pointerdown', unlockAudio);
  };
  window.addEventListener('touchstart', unlockAudio, { passive: true });
  window.addEventListener('pointerdown', unlockAudio, { passive: true });

  function sanitizeForSpeech(text) {
    if (!text) return '';
    return String(text)
      // Emojis und Piktogramme entfernen, damit sie nicht vorgelesen werden
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ')
      .replace(/[„“”"»«]/g, '')
      .replace(/−/g, ' minus ')
      .replace(/\+/g, ' plus ')
      .replace(/=/g, ' ist gleich ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const Sound = {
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
      playTone(540, 0.08, 0, 'triangle', 0.1);
    },

    playCorrect() {
      if (!this.soundEnabled) return;
      playTone(523.25, 0.14, 0, 'triangle', 0.18);
      playTone(659.25, 0.16, 0.09, 'triangle', 0.18);
      playTone(783.99, 0.28, 0.18, 'triangle', 0.2);
    },

    playBonus() {
      if (!this.soundEnabled) return;
      playTone(659.25, 0.12, 0, 'triangle', 0.17);
      playTone(880, 0.14, 0.08, 'triangle', 0.18);
      playTone(1174.66, 0.26, 0.16, 'triangle', 0.2);
    },

    playWrong() {
      if (!this.soundEnabled) return;
      playTone(260, 0.16, 0, 'sine', 0.12);
      playTone(215, 0.2, 0.11, 'sine', 0.1);
    },

    playCheckpoint() {
      if (!this.soundEnabled) return;
      playTone(587.33, 0.13, 0, 'triangle', 0.18);
      playTone(783.99, 0.15, 0.1, 'triangle', 0.18);
      playTone(987.77, 0.24, 0.2, 'triangle', 0.2);
    },

    playFanfare() {
      if (!this.soundEnabled) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone(n, idx === 3 ? 0.45 : 0.16, idx * 0.11, 'triangle', 0.2);
      });
    },

    playCountdown(isGo) {
      if (!this.soundEnabled) return;
      if (isGo) {
        playTone(880, 0.32, 0, 'sawtooth', 0.13);
        playTone(1174.66, 0.38, 0.05, 'triangle', 0.16);
      } else {
        playTone(440, 0.16, 0, 'triangle', 0.14);
      }
    },

    playTurbo(isNitro) {
      if (!this.soundEnabled) return;
      const ctx = getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isNitro ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isNitro ? 240 : 190, now);
      osc.frequency.exponentialRampToValueAtTime(isNitro ? 960 : 620, now + 0.28);

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.exponentialRampToValueAtTime(isNitro ? 0.16 : 0.14, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);

      if (isNitro) {
        playTone(783.99, 0.16, 0.12, 'triangle', 0.15);
        playTone(1046.5, 0.24, 0.2, 'triangle', 0.18);
      }
    },

    speak(text, force) {
      if (!force && !this.speechEnabled) return;
      if (!('speechSynthesis' in window) || !text) return;

      const cleaned = sanitizeForSpeech(text);
      if (!cleaned) return;

      clearTimeout(speakTimer);
      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (_err) {
        // ignorieren
      }

      // Kurze Pause nach cancel() verhindert verschluckte Sprache in Chrome/Edge
      speakTimer = setTimeout(() => {
        try {
          const utter = new window.SpeechSynthesisUtterance(cleaned);
          utter.lang = 'de-DE';
          utter.rate = Number(this.speechRate) || 0.92;
          utter.pitch = Number(this.speechPitch) || 1.02;

          const chosen = this.resolveVoice();
          if (chosen) {
            utter.voice = chosen;
            utter.lang = chosen.lang || 'de-DE';
          }
          window.speechSynthesis.speak(utter);
        } catch (_err) {
          // Sprachausgabe nicht verfügbar
        }
      }, 35);
    },

    stopSpeech() {
      clearTimeout(speakTimer);
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (_err) {
          // ignorieren
        }
      }
    }
  };

  window.LernAudio = Sound;
})();
