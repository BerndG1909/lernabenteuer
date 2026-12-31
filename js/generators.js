/* global window */
(function () {
  'use strict';

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function pickOne(arr, avoidKey, getKey) {
    if (!arr.length) return null;
    if (avoidKey && arr.length > 1) {
      const filtered = arr.filter((item) => getKey(item) !== avoidKey);
      if (filtered.length) {
        return filtered[randInt(0, filtered.length - 1)];
      }
    }
    return arr[randInt(0, arr.length - 1)];
  }

  function uniqueNumberChoices(answer, minVal, maxVal, count) {
    const set = new Set([answer]);
    const offsets = shuffle([-3, -2, -1, 1, 2, 3, 4, -4, 5]);
    for (const off of offsets) {
      if (set.size >= count) break;
      const cand = answer + off;
      if (cand >= minVal && cand <= maxVal) {
        set.add(cand);
      }
    }
    let fallback = minVal;
    while (set.size < count) {
      set.add(fallback);
      fallback++;
    }
    return shuffle(Array.from(set));
  }

  function filterByDifficulty(items, difficulty) {
    const maxLevel = difficulty === 1 ? 1 : difficulty === 2 ? 2 : 3;
    const pool = items.filter((item) => item.level <= maxLevel);
    return pool.length >= 4 ? pool : items;
  }

  function filterByTheme(items, theme) {
    if (!theme || theme === 'all') return items;
    const themed = items.filter((item) => item.theme === theme);
    // Bevorzugt das gewählte Thema (80 %), streut aber bei Bedarf Vielfalt ein
    if (themed.length >= 4 && Math.random() < 0.82) {
      return themed;
    }
    return items;
  }

  // 1. Anlaut-Detektiv
  function generateAnlaut(difficulty, lastKey, theme) {
    const { WORDS } = window.LernData;
    const basePool = filterByDifficulty(WORDS, difficulty).filter((w) => w.anlautOk);
    const pool = filterByTheme(basePool, theme);
    const target = pickOne(pool, lastKey, (w) => w.word);
    const correctLetter = target.word[0].toUpperCase();

    const alphabet = 'ABDEFGHIKLMNOPRSTUWZ'.split('').filter((l) => l !== correctLetter);
    const distractors = shuffle(alphabet).slice(0, 3);
    const options = shuffle([correctLetter, ...distractors]).map((letter) => ({
      id: letter,
      label: letter,
      isCorrect: letter === correctLetter
    }));

    return {
      key: 'anlaut-' + target.word,
      kind: 'choice-text',
      instruction: 'Welcher Buchstabe ist am Anfang?',
      speakText: `Welcher Buchstabe ist am Anfang von ${target.word}?`,
      promptType: 'emoji',
      emoji: target.emoji,
      options
    };
  }

  // 2. Wörter lesen (Wort -> Bild)
  function generateReadWord(difficulty, lastKey, theme) {
    const { WORDS } = window.LernData;
    const basePool = filterByDifficulty(WORDS, difficulty);
    const pool = filterByTheme(basePool, theme);
    const target = pickOne(pool, lastKey, (w) => w.word);

    const others = shuffle(WORDS.filter((w) => w.word !== target.word && w.emoji !== target.emoji)).slice(0, 3);
    const options = shuffle([target, ...others]).map((item) => ({
      id: item.word,
      emoji: item.emoji,
      ariaLabel: item.word,
      isCorrect: item.word === target.word
    }));

    return {
      key: 'word-' + target.word,
      kind: 'choice-picture',
      instruction: 'Lies das Wort! Welches Bild passt?',
      speakText: 'Lies das Wort! Welches Bild passt?',
      revealSpeakText: target.word,
      promptType: 'word',
      word: target.word,
      syllables: target.syllables,
      options
    };
  }

  // 3. Wort-Baumeister (Buchstaben antippen)
  function generateBuildWord(difficulty, lastKey, theme) {
    const { WORDS } = window.LernData;
    const maxLen = difficulty === 1 ? 4 : difficulty === 2 ? 6 : 8;
    const basePool = filterByDifficulty(WORDS, difficulty).filter((w) => w.word.length <= maxLen);
    const pool = filterByTheme(basePool, theme);
    const target = pickOne(pool, lastKey, (w) => w.word);

    const letters = target.word.split('');
    let scrambled = letters.map((ch, idx) => ({ id: `${idx}-${ch}`, char: ch }));
    if (letters.length > 1) {
      for (let tries = 0; tries < 8; tries++) {
        scrambled = shuffle(scrambled);
        if (scrambled.map((t) => t.char).join('') !== target.word) break;
      }
    }

    return {
      key: 'build-' + target.word,
      kind: 'word-builder',
      instruction: 'Baue das Wort! Tippe die Buchstaben der Reihe nach an.',
      speakText: `Baue das Wort ${target.word}!`,
      promptType: 'emoji',
      emoji: target.emoji,
      targetWord: target.word,
      tiles: scrambled
    };
  }

  // 4. Mini-Sätze lesen
  function generateSentence(difficulty, lastKey, theme) {
    const { SENTENCES } = window.LernData;
    const basePool = filterByDifficulty(SENTENCES, difficulty);
    const pool = filterByTheme(basePool, theme);
    const target = pickOne(pool, lastKey, (s) => s.text);

    const options = shuffle([target.emoji, ...target.distractors]).map((em, idx) => ({
      id: `${idx}-${em}`,
      emoji: em,
      isCorrect: em === target.emoji
    }));

    return {
      key: 'sent-' + target.text,
      kind: 'choice-picture',
      instruction: 'Lies den kleinen Satz! Welches Bild passt?',
      speakText: 'Lies den Satz! Welches Bild passt?',
      revealSpeakText: target.text,
      promptType: 'sentence',
      sentenceText: target.text,
      sentenceWords: target.words,
      options
    };
  }

  // 5. Zählen & Mengen
  function generateCount(difficulty, lastKey, theme) {
    const { COUNT_EMOJIS, COUNT_EMOJIS_BY_THEME } = window.LernData;
    const emojiList = (COUNT_EMOJIS_BY_THEME && COUNT_EMOJIS_BY_THEME[theme]) || COUNT_EMOJIS;
    const minCount = difficulty === 1 ? 2 : 3;
    const maxCount = difficulty === 1 ? 7 : difficulty === 2 ? 10 : 12;

    let count = randInt(minCount, maxCount);
    if ('count-' + count === lastKey) {
      count = count < maxCount ? count + 1 : minCount;
    }
    const emoji = emojiList[randInt(0, emojiList.length - 1)];
    const choices = uniqueNumberChoices(count, 1, Math.max(10, maxCount + 2), 4);

    return {
      key: 'count-' + count,
      kind: 'choice-text',
      instruction: 'Wie viele sind es? Du kannst sie zum Zählen antippen!',
      speakText: 'Wie viele sind es?',
      promptType: 'count',
      emoji,
      count,
      options: choices.map((n) => ({
        id: String(n),
        label: String(n),
        isCorrect: n === count
      }))
    };
  }

  // 6. Rechnen bis 10 / 20
  function generateArithmetic(limit, difficulty, lastKey) {
    let a = 1;
    let b = 1;
    let op = '+';
    let answer = 2;

    for (let tries = 0; tries < 12; tries++) {
      const allowMinus = difficulty >= 2 || Math.random() < 0.45;
      op = allowMinus && Math.random() < 0.45 ? '-' : '+';

      if (op === '+') {
        if (limit === 10) {
          a = randInt(1, difficulty === 1 ? 5 : 8);
          b = randInt(1, Math.min(limit - a, difficulty === 1 ? 5 : 9));
        } else {
          if (difficulty === 3) {
            a = randInt(5, 13);
            b = randInt(2, Math.min(9, 20 - a));
          } else {
            a = randInt(6, 15);
            b = randInt(1, Math.min(6, 20 - a));
          }
        }
        answer = a + b;
      } else {
        if (limit === 10) {
          a = randInt(3, difficulty === 1 ? 8 : 10);
          b = randInt(1, a - 1);
        } else {
          a = randInt(10, 20);
          b = randInt(1, difficulty === 3 ? Math.min(9, a - 1) : Math.min(6, a - 1));
        }
        answer = a - b;
      }

      if (`math-${a}${op}${b}` !== lastKey) break;
    }

    const choices = uniqueNumberChoices(answer, 0, limit, 4);
    const spokenOp = op === '+' ? 'plus' : 'minus';

    return {
      key: `math-${a}${op}${b}`,
      kind: 'choice-text',
      instruction: 'Rechne die Aufgabe aus!',
      speakText: `Was ist ${a} ${spokenOp} ${b}?`,
      promptType: 'math',
      math: { a, b, op, answer, limit },
      aid: { type: 'ten-frame', a, b, op, limit },
      options: choices.map((n) => ({
        id: String(n),
        label: String(n),
        isCorrect: n === answer
      }))
    };
  }

  // 7. Zahlen-Detektiv (Vergleichen oder Lückenaufgabe)
  function generateDetective(difficulty, lastKey, theme) {
    const useMissing = difficulty >= 2 && Math.random() < 0.6;

    if (!useMissing) {
      const maxNum = difficulty === 1 ? 10 : 20;
      let n1 = randInt(1, maxNum);
      let n2 = randInt(1, maxNum);
      while (n2 === n1) n2 = randInt(1, maxNum);

      const askBigger = Math.random() < 0.6;
      const correct = askBigger ? Math.max(n1, n2) : Math.min(n1, n2);
      const word = askBigger ? 'größer' : 'kleiner';
      const bigEmoji = theme === 'crane' ? '🏗️' : theme === 'dino' ? '🦕' : '🌋';
      const smallEmoji = theme === 'crane' ? '🧱' : theme === 'dino' ? '🥚' : '🪨';

      return {
        key: `cmp-${n1}-${n2}-${word}`,
        kind: 'choice-text',
        gridCols: 2,
        instruction: `Welche Zahl ist ${word}?`,
        speakText: `Welche Zahl ist ${word}? ${n1} oder ${n2}?`,
        promptType: 'emoji',
        emoji: askBigger ? bigEmoji : smallEmoji,
        options: [n1, n2].map((n) => ({
          id: String(n),
          label: String(n),
          isCorrect: n === correct
        }))
      };
    }

    const maxSum = difficulty === 2 ? 10 : 16;
    let sum = randInt(4, maxSum);
    let a = randInt(1, sum - 1);
    let missing = sum - a;
    if (`gap-${a}-${sum}` === lastKey) {
      sum = sum < maxSum ? sum + 1 : 5;
      a = randInt(1, sum - 1);
      missing = sum - a;
    }

    const choices = uniqueNumberChoices(missing, 1, maxSum, 4);

    return {
      key: `gap-${a}-${sum}`,
      kind: 'choice-text',
      instruction: 'Welche Zahl fehlt im Kästchen?',
      speakText: `${a} plus wie viel ist gleich ${sum}?`,
      promptType: 'math-gap',
      math: { a, sum, missing },
      aid: { type: 'ten-frame', a, b: 0, op: '+', limit: maxSum <= 10 ? 10 : 20 },
      options: choices.map((n) => ({
        id: String(n),
        label: String(n),
        isCorrect: n === missing
      }))
    };
  }

  function generateTask(mode, difficulty, lastKey, stepIndex, theme) {
    const activeTheme = theme || 'all';
    if (mode === 'adventure-mix') {
      const readingModes = difficulty === 1
        ? ['reading-anlaut', 'reading-word', 'reading-build']
        : ['reading-anlaut', 'reading-word', 'reading-build', 'reading-sentence'];
      const mathModes = difficulty === 1
        ? ['math-count', 'math-10', 'math-detective']
        : difficulty === 2
          ? ['math-count', 'math-10', 'math-detective']
          : ['math-10', 'math-20', 'math-detective'];

      const isReadingTurn = stepIndex % 2 === 0;
      const pickPool = isReadingTurn ? readingModes : mathModes;
      const chosen = pickPool[randInt(0, pickPool.length - 1)];
      return generateTask(chosen, difficulty, lastKey, stepIndex, activeTheme);
    }

    switch (mode) {
      case 'reading-anlaut':
        return generateAnlaut(difficulty, lastKey, activeTheme);
      case 'reading-word':
        return generateReadWord(difficulty, lastKey, activeTheme);
      case 'reading-build':
        return generateBuildWord(difficulty, lastKey, activeTheme);
      case 'reading-sentence':
        return generateSentence(difficulty, lastKey, activeTheme);
      case 'math-count':
        return generateCount(difficulty, lastKey, activeTheme);
      case 'math-10':
        return generateArithmetic(10, difficulty, lastKey);
      case 'math-20':
        return generateArithmetic(20, difficulty, lastKey);
      case 'math-detective':
        return generateDetective(difficulty, lastKey, activeTheme);
      default:
        return generateReadWord(difficulty, lastKey, activeTheme);
    }
  }

  window.LernGenerators = {
    generateTask
  };
})();
