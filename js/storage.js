(function (global) {
  'use strict';

  var STORAGE_KEY = 'loop_ladder_save_v2';
  var MAX_LEVEL = 10;
  var VALID_BADGES = [
    'first_climb',
    'var_wizard',
    'branch_boss',
    'loop_ranger',
    'speedy_coder',
    'no_hint_hero'
  ];

  function createEmptyLevelMap() {
    var map = {};
    for (var i = 1; i <= MAX_LEVEL; i++) map[i] = 0;
    return map;
  }

  function createDefaultData() {
    return {
      playerName: 'Coder',
      unlockedLevel: 1,
      completedLevels: [],
      bestScores: createEmptyLevelMap(),
      bestFirstTry: createEmptyLevelMap(),
      speedBonusesEarned: 0,
      badges: [],
      champion: false,
      muted: false,
      theme: 'dark',
      scoreboard: []
    };
  }

  function clampInt(val, min, max, fallback) {
    var num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    num = Math.floor(num);
    if (num < min) return min;
    if (num > max) return max;
    return num;
  }

  function sanitizeName(name) {
    if (typeof name !== 'string') return 'Coder';
    var cleaned = name.trim().slice(0, 18);
    return cleaned || 'Coder';
  }

  function sanitizeData(raw) {
    var def = createDefaultData();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return def;
    }

    var data = createDefaultData();
    data.playerName = sanitizeName(raw.playerName);
    var maxDone = 0;

    if (Array.isArray(raw.completedLevels)) {
      var seenLevels = {};
      raw.completedLevels.forEach(function (lvl) {
        var n = clampInt(lvl, 1, MAX_LEVEL, 0);
        if (n >= 1 && n <= MAX_LEVEL && !seenLevels[n]) {
          seenLevels[n] = true;
          data.completedLevels.push(n);
          if (n > maxDone) maxDone = n;
        }
      });
      data.completedLevels.sort(function (a, b) { return a - b; });
    }
    data.unlockedLevel = Math.min(MAX_LEVEL, maxDone + 1);

    if (raw.bestScores && typeof raw.bestScores === 'object') {
      for (var i = 1; i <= MAX_LEVEL; i++) {
        data.bestScores[i] = clampInt(raw.bestScores[i], 0, 100000, 0);
      }
    }

    if (raw.bestFirstTry && typeof raw.bestFirstTry === 'object') {
      for (var j = 1; j <= MAX_LEVEL; j++) {
        data.bestFirstTry[j] = clampInt(raw.bestFirstTry[j], 0, 5, 0);
      }
    }

    data.speedBonusesEarned = clampInt(raw.speedBonusesEarned, 0, 10000, 0);

    if (Array.isArray(raw.badges)) {
      var seenBadges = {};
      raw.badges.forEach(function (b) {
        if (typeof b === 'string' && VALID_BADGES.indexOf(b) !== -1 && !seenBadges[b]) {
          seenBadges[b] = true;
          data.badges.push(b);
        }
      });
    }

    data.champion = Boolean(raw.champion);
    data.muted = Boolean(raw.muted);
    data.theme = raw.theme === 'light' ? 'light' : 'dark';

    if (Array.isArray(raw.scoreboard)) {
      var cleanedBoard = [];
      raw.scoreboard.forEach(function (entry) {
        if (entry && typeof entry === 'object') {
          cleanedBoard.push({
            name: sanitizeName(entry.name),
            score: clampInt(entry.score, 0, 100000, 0),
            badgesCount: clampInt(entry.badgesCount, 0, VALID_BADGES.length, 0),
            champion: Boolean(entry.champion),
            date: typeof entry.date === 'string' ? entry.date.slice(0, 20) : ''
          });
        }
      });
      cleanedBoard.sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return b.badgesCount - a.badgesCount;
      });
      data.scoreboard = cleanedBoard.slice(0, 5);
    }

    return data;
  }

  function load() {
    try {
      var rawText = global.localStorage.getItem(STORAGE_KEY);
      if (rawText) return sanitizeData(JSON.parse(rawText));
    } catch (e) {
      // Fall back to window.name below
    }
    try {
      if (global.name && global.name.indexOf(STORAGE_KEY + ':') === 0) {
        return sanitizeData(JSON.parse(global.name.slice(STORAGE_KEY.length + 1)));
      }
    } catch (e2) {
      // Ignore parse errors
    }
    return createDefaultData();
  }

  function save(data) {
    var clean = sanitizeData(data);
    var json = JSON.stringify(clean);
    try {
      global.name = STORAGE_KEY + ':' + json;
    } catch (e0) {
      // Ignore window.name errors
    }
    try {
      global.localStorage.setItem(STORAGE_KEY, json);
      return true;
    } catch (e) {
      return false;
    }
  }

  function resetAll() {
    var fresh = createDefaultData();
    try {
      global.name = '';
    } catch (e0) {
      // Ignore
    }
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      // Ignore storage errors
    }
    return fresh;
  }

  function computeTotalScore(data) {
    if (!data || !data.bestScores) return 0;
    var sum = 0;
    for (var i = 1; i <= MAX_LEVEL; i++) {
      sum += data.bestScores[i] || 0;
    }
    return sum;
  }

  function recordScoreboard(data, name, score) {
    var clean = sanitizeData(data);
    var safeName = sanitizeName(name);
    var safeScore = clampInt(score, 0, 100000, 0);
    if (safeScore <= 0 && clean.scoreboard.length > 0) {
      return clean;
    }

    var today = new Date().toISOString().slice(0, 10);
    var newEntry = {
      name: safeName,
      score: safeScore,
      badgesCount: clean.badges.length,
      champion: clean.champion,
      date: today
    };

    var existingIdx = -1;
    for (var i = 0; i < clean.scoreboard.length; i++) {
      if (clean.scoreboard[i].name.toLowerCase() === safeName.toLowerCase()) {
        existingIdx = i;
        break;
      }
    }

    if (existingIdx !== -1) {
      if (safeScore >= clean.scoreboard[existingIdx].score) {
        clean.scoreboard[existingIdx] = newEntry;
      } else {
        clean.scoreboard[existingIdx].badgesCount = Math.max(
          clean.scoreboard[existingIdx].badgesCount,
          clean.badges.length
        );
        clean.scoreboard[existingIdx].champion =
          clean.scoreboard[existingIdx].champion || clean.champion;
      }
    } else {
      clean.scoreboard.push(newEntry);
    }

    clean.scoreboard.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return b.badgesCount - a.badgesCount;
    });
    clean.scoreboard = clean.scoreboard.slice(0, 5);
    save(clean);
    return clean;
  }

  global.LoopLadder = global.LoopLadder || {};
  global.LoopLadder.Storage = {
    STORAGE_KEY: STORAGE_KEY,
    MAX_LEVEL: MAX_LEVEL,
    VALID_BADGES: VALID_BADGES,
    createDefaultData: createDefaultData,
    sanitizeData: sanitizeData,
    sanitizeName: sanitizeName,
    load: load,
    save: save,
    resetAll: resetAll,
    computeTotalScore: computeTotalScore,
    recordScoreboard: recordScoreboard
  };
})(window);