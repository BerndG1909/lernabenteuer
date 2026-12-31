/* global window */
(function () {
  'use strict';

  const THEMES = {
    all: {
      id: 'all',
      label: '✨ Alle Themen',
      brandIcon: '🌋',
      brandName: 'Vulkan, Dino & Kran',
      greeting: 'Hallo Entdecker! Vulkane, Dinos und Riesen-Kräne warten auf dich!'
    },
    volcano: {
      id: 'volcano',
      label: '🌋 Vulkane',
      brandIcon: '🌋',
      brandName: 'Vulkan-Abenteuer',
      greeting: 'Hallo Vulkan-Forscher! Bist du bereit für die nächste Lava-Expedition?'
    },
    dino: {
      id: 'dino',
      label: '🦖 Dinos',
      brandIcon: '🦖',
      brandName: 'Dino-Abenteuer',
      greeting: 'Roar! Hallo Dino-Forscher! Auf ins Urzeit-Abenteuer!'
    },
    crane: {
      id: 'crane',
      label: '🏗️ Kran & Bau',
      brandIcon: '🏗️',
      brandName: 'Kran-Abenteuer',
      greeting: 'Helm auf, Bauleiter! Dein großer Kran wartet auf der Baustelle!'
    }
  };

  const WORDS = [
    // === VULKAN-WÖRTER ===
    { word: 'Lava', syllables: ['La', 'va'], emoji: '🌋', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Glut', syllables: ['Glut'], emoji: '🔥', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Berg', syllables: ['Berg'], emoji: '⛰️', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Fels', syllables: ['Fels'], emoji: '🪨', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Insel', syllables: ['In', 'sel'], emoji: '🏝️', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Meer', syllables: ['Meer'], emoji: '🌊', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Zelt', syllables: ['Zelt'], emoji: '⛺', level: 1, anlautOk: true, theme: 'volcano' },
    { word: 'Vulkan', syllables: ['Vul', 'kan'], emoji: '🌋', level: 2, anlautOk: false, theme: 'volcano' },
    { word: 'Magma', syllables: ['Mag', 'ma'], emoji: '🟠', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Feuer', syllables: ['Feu', 'er'], emoji: '🔥', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Asche', syllables: ['A', 'sche'], emoji: '💨', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Rauch', syllables: ['Rauch'], emoji: '🌫️', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Funke', syllables: ['Fun', 'ke'], emoji: '✨', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Krater', syllables: ['Kra', 'ter'], emoji: '🕳️', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Höhle', syllables: ['Höh', 'le'], emoji: '🦇', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Schatz', syllables: ['Schatz'], emoji: '💎', level: 2, anlautOk: false, theme: 'volcano' },
    { word: 'Karte', syllables: ['Kar', 'te'], emoji: '🗺️', level: 2, anlautOk: true, theme: 'volcano' },
    { word: 'Drache', syllables: ['Dra', 'che'], emoji: '🐉', level: 3, anlautOk: true, theme: 'volcano' },
    { word: 'Kristall', syllables: ['Kris', 'tall'], emoji: '💎', level: 3, anlautOk: true, theme: 'volcano' },
    { word: 'Kompass', syllables: ['Kom', 'pass'], emoji: '🧭', level: 3, anlautOk: true, theme: 'volcano' },
    { word: 'Forscher', syllables: ['For', 'scher'], emoji: '🔎', level: 3, anlautOk: true, theme: 'volcano' },
    { word: 'Fackel', syllables: ['Fa', 'ckel'], emoji: '🔦', level: 3, anlautOk: true, theme: 'volcano' },
    { word: 'Ausbruch', syllables: ['Aus', 'bruch'], emoji: '💥', level: 3, anlautOk: false, theme: 'volcano' },
    { word: 'Edelstein', syllables: ['E', 'del', 'stein'], emoji: '💠', level: 3, anlautOk: true, theme: 'volcano' },
    { word: 'Lagerfeuer', syllables: ['La', 'ger', 'feu', 'er'], emoji: '🏕️', level: 3, anlautOk: true, theme: 'volcano' },

    // === DINO-WÖRTER ===
    { word: 'Dino', syllables: ['Di', 'no'], emoji: '🦖', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Ei', syllables: ['Ei'], emoji: '🥚', level: 1, anlautOk: false, theme: 'dino' },
    { word: 'Zahn', syllables: ['Zahn'], emoji: '🦷', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Fuß', syllables: ['Fuß'], emoji: '🐾', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Horn', syllables: ['Horn'], emoji: '🦏', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Farn', syllables: ['Farn'], emoji: '🌿', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Nest', syllables: ['Nest'], emoji: '🪺', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Spur', syllables: ['Spur'], emoji: '🐾', level: 1, anlautOk: false, theme: 'dino' },
    { word: 'Wald', syllables: ['Wald'], emoji: '🌲', level: 1, anlautOk: true, theme: 'dino' },
    { word: 'Riese', syllables: ['Rie', 'se'], emoji: '🦕', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Kralle', syllables: ['Kral', 'le'], emoji: '🦖', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Knochen', syllables: ['Kno', 'chen'], emoji: '🦴', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Panzer', syllables: ['Pan', 'zer'], emoji: '🐢', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Fossil', syllables: ['Fos', 'sil'], emoji: '🐚', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Urzeit', syllables: ['Ur', 'zeit'], emoji: '🦕', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Palme', syllables: ['Pal', 'me'], emoji: '🌴', level: 2, anlautOk: true, theme: 'dino' },
    { word: 'Saurier', syllables: ['Sau', 'ri', 'er'], emoji: '🦕', level: 3, anlautOk: true, theme: 'dino' },
    { word: 'Langhals', syllables: ['Lang', 'hals'], emoji: '🦕', level: 3, anlautOk: true, theme: 'dino' },
    { word: 'Flugsaurier', syllables: ['Flug', 'sau', 'ri', 'er'], emoji: '🦅', level: 3, anlautOk: true, theme: 'dino' },
    { word: 'Dschungel', syllables: ['Dschun', 'gel'], emoji: '🌴', level: 3, anlautOk: false, theme: 'dino' },

    // === KRAN- & BAUSTELLEN-WÖRTER ===
    { word: 'Kran', syllables: ['Kran'], emoji: '🏗️', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Helm', syllables: ['Helm'], emoji: '⛑️', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Seil', syllables: ['Seil'], emoji: '🪢', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Wand', syllables: ['Wand'], emoji: '🧱', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Turm', syllables: ['Turm'], emoji: '🗼', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Sand', syllables: ['Sand'], emoji: '⏳', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Last', syllables: ['Last'], emoji: '📦', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Haus', syllables: ['Haus'], emoji: '🏠', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Rad', syllables: ['Rad'], emoji: '🛞', level: 1, anlautOk: true, theme: 'crane' },
    { word: 'Bagger', syllables: ['Bag', 'ger'], emoji: '🚜', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Haken', syllables: ['Ha', 'ken'], emoji: '🪝', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Kette', syllables: ['Ket', 'te'], emoji: '⛓️', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Mauer', syllables: ['Mau', 'er'], emoji: '🧱', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Hammer', syllables: ['Ham', 'mer'], emoji: '🔨', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Säge', syllables: ['Sä', 'ge'], emoji: '🪚', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Ziegel', syllables: ['Zie', 'gel'], emoji: '🧱', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Brücke', syllables: ['Brü', 'cke'], emoji: '🌉', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Kipper', syllables: ['Kip', 'per'], emoji: '🚚', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Leiter', syllables: ['Lei', 'ter'], emoji: '🪜', level: 2, anlautOk: true, theme: 'crane' },
    { word: 'Stein', syllables: ['Stein'], emoji: '🪨', level: 2, anlautOk: false, theme: 'crane' },
    { word: 'Baukran', syllables: ['Bau', 'kran'], emoji: '🏗️', level: 3, anlautOk: true, theme: 'crane' },
    { word: 'Drehkran', syllables: ['Dreh', 'kran'], emoji: '🏗️', level: 3, anlautOk: true, theme: 'crane' },
    { word: 'Baustelle', syllables: ['Bau', 'stel', 'le'], emoji: '🚧', level: 3, anlautOk: true, theme: 'crane' },
    { word: 'Schaufel', syllables: ['Schau', 'fel'], emoji: '⛏️', level: 3, anlautOk: false, theme: 'crane' },
    { word: 'Werkzeug', syllables: ['Werk', 'zeug'], emoji: '🛠️', level: 3, anlautOk: true, theme: 'crane' },
    { word: 'Hochhaus', syllables: ['Hoch', 'haus'], emoji: '🏢', level: 3, anlautOk: true, theme: 'crane' },
    { word: 'Bauhelm', syllables: ['Bau', 'helm'], emoji: '⛑️', level: 3, anlautOk: true, theme: 'crane' },

    // === ALLTAG & RENNEN (für Buchstaben-Vielfalt) ===
    { word: 'Auto', syllables: ['Au', 'to'], emoji: '🚗', level: 1, anlautOk: false, theme: 'all' },
    { word: 'Oma', syllables: ['O', 'ma'], emoji: '👵', level: 1, anlautOk: true, theme: 'all' },
    { word: 'Esel', syllables: ['E', 'sel'], emoji: '🫏', level: 1, anlautOk: true, theme: 'all' },
    { word: 'Uhr', syllables: ['Uhr'], emoji: '⏰', level: 1, anlautOk: true, theme: 'all' },
    { word: 'Sonne', syllables: ['Son', 'ne'], emoji: '☀️', level: 2, anlautOk: true, theme: 'all' },
    { word: 'Apfel', syllables: ['Ap', 'fel'], emoji: '🍎', level: 2, anlautOk: true, theme: 'all' },
    { word: 'Pokal', syllables: ['Po', 'kal'], emoji: '🏆', level: 2, anlautOk: true, theme: 'all' },
    { word: 'Turbo', syllables: ['Tur', 'bo'], emoji: '🏎️', level: 2, anlautOk: true, theme: 'all' },
    { word: 'Rennauto', syllables: ['Renn', 'au', 'to'], emoji: '🏎️', level: 3, anlautOk: true, theme: 'all' }
  ];

  // Erstlese-Sätze für Vulkan, Dino & Kran
  const SENTENCES = [
    // Vulkan
    {
      text: 'Die Lava ist heiß.',
      words: [['Die'], ['La', 'va'], ['ist'], ['heiß.']],
      emoji: '🌋',
      distractors: ['⛄', '🌊', '🌳'],
      level: 1,
      theme: 'volcano'
    },
    {
      text: 'Das Feuer glüht rot.',
      words: [['Das'], ['Feu', 'er'], ['glüht'], ['rot.']],
      emoji: '🔥',
      distractors: ['☁️', '🪨', '🌙'],
      level: 1,
      theme: 'volcano'
    },
    {
      text: 'Der Vulkan raucht stark.',
      words: [['Der'], ['Vul', 'kan'], ['raucht'], ['stark.']],
      emoji: '🌋',
      distractors: ['🌴', '🧭', '🐟'],
      level: 2,
      theme: 'volcano'
    },
    {
      text: 'Ein blauer Kristall glitzert.',
      words: [['Ein'], ['blau', 'er'], ['Kris', 'tall'], ['glit', 'zert.']],
      emoji: '💎',
      distractors: ['🪨', '🔥', '⛺'],
      level: 2,
      theme: 'volcano'
    },
    {
      text: 'Der Drache fliegt hoch.',
      words: [['Der'], ['Dra', 'che'], ['fliegt'], ['hoch.']],
      emoji: '🐉',
      distractors: ['🪨', '⛵', '🌳'],
      level: 2,
      theme: 'volcano'
    },
    {
      text: 'Im Krater blubbert heißes Magma.',
      words: [['Im'], ['Kra', 'ter'], ['blub', 'bert'], ['hei', 'ßes'], ['Mag', 'ma.']],
      emoji: '🌋',
      distractors: ['⛵', '🐶', '☁️'],
      level: 3,
      theme: 'volcano'
    },
    {
      text: 'Der Schatz liegt in der Höhle.',
      words: [['Der'], ['Schatz'], ['liegt'], ['in'], ['der'], ['Höh', 'le.']],
      emoji: '💎',
      distractors: ['☀️', '🌴', '🐟'],
      level: 3,
      theme: 'volcano'
    },

    // Dino
    {
      text: 'Der Dino brüllt laut.',
      words: [['Der'], ['Di', 'no'], ['brüllt'], ['laut.']],
      emoji: '🦖',
      distractors: ['🐟', '⛵', '🍎'],
      level: 1,
      theme: 'dino'
    },
    {
      text: 'Im Nest liegt ein Ei.',
      words: [['Im'], ['Nest'], ['liegt'], ['ein'], ['Ei.']],
      emoji: '🥚',
      distractors: ['🔨', '🌋', '🚗'],
      level: 1,
      theme: 'dino'
    },
    {
      text: 'Ein großer Zahn blitzt.',
      words: [['Ein'], ['gro', 'ßer'], ['Zahn'], ['blitzt.']],
      emoji: '🦷',
      distractors: ['🌿', '🏠', '☁️'],
      level: 1,
      theme: 'dino'
    },
    {
      text: 'Ein Knochen liegt im Sand.',
      words: [['Ein'], ['Kno', 'chen'], ['liegt'], ['im'], ['Sand.']],
      emoji: '🦴',
      distractors: ['🍎', '🔨', '🌙'],
      level: 2,
      theme: 'dino'
    },
    {
      text: 'Der Langhals frisst Blätter.',
      words: [['Der'], ['Lang', 'hals'], ['frisst'], ['Blät', 'ter.']],
      emoji: '🦕',
      distractors: ['🚜', '🔥', '🐟'],
      level: 2,
      theme: 'dino'
    },
    {
      text: 'Der Dino rennt im Wald.',
      words: [['Der'], ['Di', 'no'], ['rennt'], ['im'], ['Wald.']],
      emoji: '🦖',
      distractors: ['🏗️', '⛵', '⏰'],
      level: 2,
      theme: 'dino'
    },
    {
      text: 'Der Saurier hinterlässt große Spuren.',
      words: [['Der'], ['Sau', 'ri', 'er'], ['hin', 'ter', 'lässt'], ['gro', 'ße'], ['Spu', 'ren.']],
      emoji: '🐾',
      distractors: ['💎', '⛑️', '🚀'],
      level: 3,
      theme: 'dino'
    },
    {
      text: 'Der Flugsaurier kreist über Palmen.',
      words: [['Der'], ['Flug', 'sau', 'ri', 'er'], ['kreist'], ['ü', 'ber'], ['Pal', 'men.']],
      emoji: '🦅',
      distractors: ['🧱', '🚜', '🐟'],
      level: 3,
      theme: 'dino'
    },

    // Kran & Baustelle
    {
      text: 'Der Kran hebt hoch.',
      words: [['Der'], ['Kran'], ['hebt'], ['hoch.']],
      emoji: '🏗️',
      distractors: ['🦖', '🍎', '🌊'],
      level: 1,
      theme: 'crane'
    },
    {
      text: 'Der Helm schützt gut.',
      words: [['Der'], ['Helm'], ['schützt'], ['gut.']],
      emoji: '⛑️',
      distractors: ['🍌', '🌙', '🐟'],
      level: 1,
      theme: 'crane'
    },
    {
      text: 'Die Mauer wird hoch.',
      words: [['Die'], ['Mau', 'er'], ['wird'], ['hoch.']],
      emoji: '🧱',
      distractors: ['🦕', '☀️', '⛵'],
      level: 1,
      theme: 'crane'
    },
    {
      text: 'Ein gelber Bagger gräbt.',
      words: [['Ein'], ['gel', 'ber'], ['Bag', 'ger'], ['gräbt.']],
      emoji: '🚜',
      distractors: ['🌋', '🐉', '🥚'],
      level: 2,
      theme: 'crane'
    },
    {
      text: 'Am Haken hängt ein Stein.',
      words: [['Am'], ['Ha', 'ken'], ['hängt'], ['ein'], ['Stein.']],
      emoji: '🪝',
      distractors: ['🌴', '🦖', '🍎'],
      level: 2,
      theme: 'crane'
    },
    {
      text: 'Der Hammer klopft laut.',
      words: [['Der'], ['Ham', 'mer'], ['klopft'], ['laut.']],
      emoji: '🔨',
      distractors: ['☁️', '🦕', '🌊'],
      level: 2,
      theme: 'crane'
    },
    {
      text: 'Der Baukran dreht sich weit.',
      words: [['Der'], ['Bau', 'kran'], ['dreht'], ['sich'], ['weit.']],
      emoji: '🏗️',
      distractors: ['🐟', '⛺', '💎'],
      level: 2,
      theme: 'crane'
    },
    {
      text: 'Auf der Baustelle wächst ein Hochhaus.',
      words: [['Auf'], ['der'], ['Bau', 'stel', 'le'], ['wächst'], ['ein'], ['Hoch', 'haus.']],
      emoji: '🏢',
      distractors: ['🦖', '🌋', '🐳'],
      level: 3,
      theme: 'crane'
    },
    {
      text: 'Der Kipper bringt schweren Sand.',
      words: [['Der'], ['Kip', 'per'], ['bringt'], ['schwe', 'ren'], ['Sand.']],
      emoji: '🚚',
      distractors: ['🦅', '💎', '🔥'],
      level: 3,
      theme: 'crane'
    },

    // Rennen
    {
      text: 'Das Auto fährt schnell.',
      words: [['Das'], ['Au', 'to'], ['fährt'], ['schnell.']],
      emoji: '🏎️',
      distractors: ['🪨', '🌳', '🍎'],
      level: 1,
      theme: 'all'
    },
    {
      text: 'Das Rennauto startet mit Turbo.',
      words: [['Das'], ['Renn', 'au', 'to'], ['star', 'tet'], ['mit'], ['Tur', 'bo.']],
      emoji: '🏎️',
      distractors: ['🦇', '🌴', '🍎'],
      level: 3,
      theme: 'all'
    }
  ];

  const COUNT_EMOJIS = ['🌋', '🔥', '💎', '🦖', '🦕', '🥚', '🦴', '🏗️', '🚜', '🧱', '⛑️', '🏎️'];

  const COUNT_EMOJIS_BY_THEME = {
    all: COUNT_EMOJIS,
    volcano: ['🌋', '🔥', '💎', '🪨', '🐉', '🧭', '✨', '🏕️'],
    dino: ['🦖', '🦕', '🥚', '🦴', '🐾', '🌿', '🌴', '🌋'],
    crane: ['🏗️', '🚜', '🧱', '⛑️', '🔨', '🚚', '🪝', '🚧']
  };

  // 10 Forscher-Ränge
  const RANKS = [
    { level: 1, minStars: 0, title: 'Entdecker-Start', icon: '🌱' },
    { level: 2, minStars: 15, title: 'Stein-Sammler', icon: '🪨' },
    { level: 3, minStars: 35, title: 'Kran-Helfer', icon: '⛑️' },
    { level: 4, minStars: 60, title: 'Dino-Spurenleser', icon: '🐾' },
    { level: 5, minStars: 95, title: 'Lava-Rennfahrer', icon: '🏎️' },
    { level: 6, minStars: 135, title: 'Baukran-Meister', icon: '🏗️' },
    { level: 7, minStars: 185, title: 'Dino-Forscher', icon: '🦖' },
    { level: 8, minStars: 245, title: 'Kristall-Held', icon: '💎' },
    { level: 9, minStars: 320, title: 'Vulkan-Meister', icon: '🌋' },
    { level: 10, minStars: 420, title: 'Abenteuer-Legende', icon: '👑' }
  ];

  // 24 freischaltbare Schätze (Vulkan, Dino, Kran & Rennen)
  const STICKERS = [
    { id: 'lavastone', name: 'Lava-Stein', emoji: '🪨', stars: 5 },
    { id: 'helmet', name: 'Bauhelm', emoji: '⛑️', stars: 10 },
    { id: 'dino', name: 'T-Rex Dino', emoji: '🦖', stars: 16 },
    { id: 'spark', name: 'Feuer-Funke', emoji: '🔥', stars: 24 },
    { id: 'crane', name: 'Riesen-Kran', emoji: '🏗️', stars: 32 },
    { id: 'crystal', name: 'Glitzer-Kristall', emoji: '💎', stars: 42 },
    { id: 'longneck', name: 'Langhals-Dino', emoji: '🦕', stars: 52 },
    { id: 'excavator', name: 'Gelber Bagger', emoji: '🚜', stars: 64 },
    { id: 'racecar', name: 'Feuer-Flitzer', emoji: '🏎️', stars: 76 },
    { id: 'bone', name: 'Dino-Knochen', emoji: '🦴', stars: 90 },
    { id: 'brickwall', name: 'Ziegel-Turm', emoji: '🧱', stars: 105 },
    { id: 'island', name: 'Vulkan-Insel', emoji: '🏝️', stars: 120 },
    { id: 'hook', name: 'Kran-Haken', emoji: '🪝', stars: 138 },
    { id: 'dinoegg', name: 'Urzeit-Ei', emoji: '🥚', stars: 156 },
    { id: 'flag', name: 'Zielflagge', emoji: '🏁', stars: 175 },
    { id: 'dragon', name: 'Feuerdrache', emoji: '🐉', stars: 195 },
    { id: 'tools', name: 'Werkzeug-Profi', emoji: '🛠️', stars: 220 },
    { id: 'trophy', name: 'Rallye-Pokal', emoji: '🏆', stars: 245 },
    { id: 'volcano', name: 'Spuck-Vulkan', emoji: '🌋', stars: 275 },
    { id: 'dump', name: 'Riesen-Kipper', emoji: '🚚', stars: 305 },
    { id: 'lightning', name: 'Mega-Nitro', emoji: '⚡', stars: 340 },
    { id: 'rocket', name: 'Magma-Rakete', emoji: '🚀', stars: 380 },
    { id: 'crown', name: 'Abenteuer-Krone', emoji: '👑', stars: 430 },
    { id: 'medal', name: 'Legenden-Orden', emoji: '🥇', stars: 490 }
  ];

  // 10 Abzeichen / Meilensteine
  const ACHIEVEMENTS = [
    {
      id: 'first-steps',
      icon: '⭐',
      title: 'Erster Fund',
      desc: '10 Kristalle gesammelt',
      check: (s) => s.stars >= 10
    },
    {
      id: 'streak-5',
      icon: '⚡',
      title: 'Super-Serie',
      desc: '5 Aufgaben ohne Fehler hintereinander',
      check: (s) => (s.bestStreak || 0) >= 5
    },
    {
      id: 'streak-10',
      icon: '🔥',
      title: 'Unstoppbar',
      desc: '10 Aufgaben ohne Fehler hintereinander',
      check: (s) => (s.bestStreak || 0) >= 10
    },
    {
      id: 'reader-25',
      icon: '📖',
      title: 'Lese-Forscher',
      desc: '25 Leseaufgaben gelöst',
      check: (s) => (s.solvedReading || 0) >= 25
    },
    {
      id: 'math-25',
      icon: '🧮',
      title: 'Rechen-Fuchs',
      desc: '25 Rechenaufgaben gelöst',
      check: (s) => (s.solvedMath || 0) >= 25
    },
    {
      id: 'first-race-win',
      icon: '🏎️',
      title: 'Rallye-Sieger',
      desc: 'Ein Autorennen gewonnen',
      check: (s) => (s.racesWon || 0) >= 1
    },
    {
      id: 'mega-rally',
      icon: '🌋',
      title: 'Mega-Rallye-Profi',
      desc: 'Eine Mega-Rallye (22 Aufgaben) beendet',
      check: (s) => Boolean(s.megaRallyDone)
    },
    {
      id: 'dino-fan',
      icon: '🦖',
      title: 'Dino-Entdecker',
      desc: 'Eine Runde im Dino-Thema gespielt',
      check: (s) => Boolean(s.playedDino)
    },
    {
      id: 'crane-boss',
      icon: '🏗️',
      title: 'Kran-Bauleiter',
      desc: 'Eine Runde im Kran-Thema gespielt',
      check: (s) => Boolean(s.playedCrane)
    },
    {
      id: 'daily-hero',
      icon: '☀️',
      title: 'Tages-Held',
      desc: 'Tagesziel von 20 Kristallen erreicht',
      check: (s) => (s.todayStars || 0) >= 20
    }
  ];

  const PRAISE = [
    'Lava-stark! 🔥',
    'Dino-tastisch! 🦖',
    'Kran-stark gehoben! 🏗️',
    'Genau richtig, Forscher! 💎',
    'Bravo! Weiter so! 🚀',
    'Spitze gelöst! 🏆'
  ];

  const TRY_AGAIN = [
    'Fast! Probier es einfach nochmal! 😊',
    'Noch ein Versuch – du schaffst das! 💪',
    'Schau nochmal ganz genau hin! 🔎'
  ];

  const MODE_LABELS = {
    'reading-anlaut': '🔤 Anlaut-Detektiv',
    'reading-word': '📖 Wörter lesen',
    'reading-build': '🧩 Wort-Baumeister',
    'reading-sentence': '💬 Mini-Sätze',
    'math-count': '🪨 Dinge zählen',
    'math-10': '➕ Rechnen bis 10',
    'math-20': '🔥 Rechnen bis 20',
    'math-detective': '🧭 Zahlen-Detektiv',
    'adventure-mix': '🦖 Abenteuer-Mix'
  };

  window.LernData = {
    THEMES,
    WORDS,
    SENTENCES,
    COUNT_EMOJIS,
    COUNT_EMOJIS_BY_THEME,
    RANKS,
    STICKERS,
    ACHIEVEMENTS,
    PRAISE,
    TRY_AGAIN,
    MODE_LABELS
  };
})();
