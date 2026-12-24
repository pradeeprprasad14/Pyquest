(function (global) {
  'use strict';

  var Store = global.LoopLadder.Storage;
  var Audio = global.LoopLadder.Audio;
  var Sim = global.LoopLadder.Simulator;
  var Chal = global.LoopLadder.Challenges;
  var UI = global.LoopLadder.UI;

  var SPEED_MS = { slow: 700, normal: 380, fast: 120 };
  var saveData = Store.load();
  Audio.setMuted(saveData.muted);

  var state = {
    screen: 'home',
    prevScreen: 'home',
    currentLevel: 1,
    challenges: [],
    challengeIndex: 0,
    completedRungs: 0,
    levelScore: 0,
    levelQuestionPts: 0,
    levelSpeedPts: 0,
    levelStreakPts: 0,
    levelHintCost: 0,
    levelHintsUsed: 0,
    levelFirstTry: 0,
    levelSolvedCount: 0,
    streak: 0,
    speed: 'normal',
    attempt: null,
    timerId: null,
    traceTimerId: null,
    traceIndex: -1,
    tracePlaying: false,
    tracePaused: false,
    traceDone: false
  };

  function $(id) {
    return document.getElementById(id);
  }

  function clearTimers() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
    if (state.traceTimerId) {
      clearTimeout(state.traceTimerId);
      state.traceTimerId = null;
    }
  }

  function updateBodyTheme(level) {
    for (var i = 1; i <= 10; i++) {
      document.body.classList.remove('theme-level-' + i);
    }
    document.body.classList.add('theme-level-' + level);
  }

  function updateMuteButton() {
    var btn = $('btn-mute');
    var muted = Audio.isMuted();
    btn.textContent = muted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    btn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
  }

  function applyThemeMode() {
    var isLight = saveData.theme === 'light';
    document.body.classList.toggle('mode-light', isLight);
    document.body.classList.toggle('mode-dark', !isLight);
    var btn = $('btn-theme');
    if (btn) {
      btn.textContent = isLight ? '☀️ Light' : '🌙 Dark';
      btn.setAttribute('aria-pressed', isLight ? 'true' : 'false');
      btn.setAttribute('aria-label', isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode');
    }
  }

  function updateHUD() {
    var hud = $('top-hud');
    if (state.screen === 'home') {
      hud.hidden = true;
      return;
    }
    hud.hidden = false;

    var levelPill = $('hud-level-pill');
    var progLabel = $('hud-progress-label');
    var firstTryPill = $('hud-firsttry-pill');
    var progBar = $('hud-progress-bar');
    var progFill = $('hud-progress-fill');
    var scoreVal = $('hud-score-value');

    if (state.screen === 'game') {
      var meta = Chal.LEVEL_META[state.currentLevel];
      levelPill.textContent = 'World ' + state.currentLevel + ': ' + meta.title;
      progLabel.textContent = 'Stage ' + (state.challengeIndex + 1) + ' of 5';
      firstTryPill.textContent = '1st Try: ' + state.levelFirstTry + '/5';
      progBar.setAttribute('aria-valuemax', '5');
      progBar.setAttribute('aria-valuenow', String(state.completedRungs));
      progFill.style.width = ((state.completedRungs / 5) * 100) + '%';
      scoreVal.textContent = String(state.levelScore);
    } else {
      var activeLvl = saveData.unlockedLevel;
      var activeMeta = Chal.LEVEL_META[activeLvl];
      levelPill.textContent = 'Unlocked: World ' + activeLvl + ' (' + activeMeta.title + ')';
      var doneCount = saveData.completedLevels.length;
      progLabel.textContent = 'Worlds: ' + doneCount + '/10';
      firstTryPill.textContent = 'Badges: ' + saveData.badges.length + '/6';
      progBar.setAttribute('aria-valuemax', '10');
      progBar.setAttribute('aria-valuenow', String(doneCount));
      progFill.style.width = ((doneCount / 10) * 100) + '%';
      scoreVal.textContent = String(Store.computeTotalScore(saveData));
    }
  }

  function showScreen(name) {
    if (state.screen !== name) {
      state.prevScreen = state.screen;
    }
    if (state.screen === 'game' && name !== 'game') {
      clearTimers();
      if (state.tracePlaying && !state.traceDone) {
        state.tracePaused = true;
      }
    }
    state.screen = name;
    document.body.classList.toggle('is-fullscreen-screen', name === 'home' || name === 'levels');
    document.body.classList.toggle('in-game-dark', name === 'game');

    var screens = ['home', 'levels', 'howto', 'game', 'level-complete', 'scoreboard', 'congrats'];
    screens.forEach(function (s) {
      var sec = $('screen-' + s);
      if (!sec) return;
      if (s === name) {
        sec.hidden = false;
        sec.classList.add('active');
      } else {
        sec.hidden = true;
        sec.classList.remove('active');
      }
    });

    if (name === 'home') renderHomeScreen();
    if (name === 'levels') renderLevelsScreen();
    if (name === 'scoreboard') renderScoreboardScreen();
    if (name === 'game' && state.attempt) {
      if (state.attempt.endTimeMs === null) startChallengeTimer();
      updateTraceControls();
    }
    updateHUD();
  }

  function renderHomeScreen() {
    updateBodyTheme(saveData.unlockedLevel);
    UI.renderCoverScene($('cover-scene'));
  }

  function renderLevelsScreen() {
    saveData = Store.load();
    updateBodyTheme(saveData.unlockedLevel);
    $('player-name-input').value = saveData.playerName;
    var grid = $('levels-grid');
    UI.renderRopeMap(grid, saveData, Chal.LEVEL_META, function (levelNum) {
      Audio.playClick();
      startLevel(levelNum);
    });

    var badgesEl = $('badges-showcase');
    if (badgesEl) {
      UI.renderBadges(badgesEl, saveData.badges, true, saveData.champion);
    }

    requestAnimationFrame(function () {
      var vp = $('world-road-viewport');
      var curNode = grid.querySelector('.road-station.current') || grid.querySelector('.road-station');
      if (vp && curNode) {
        var targetTop = curNode.offsetTop - vp.clientHeight * 0.55;
        vp.scrollTop = Math.max(0, targetTop);
      }
    });
  }

  function renderScoreboardScreen() {
    var listEl = $('scoreboard-list');
    listEl.innerHTML = '';

    if (!saveData.scoreboard.length) {
      var empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No scores saved yet! Pass any world to join the Top 5 PyQuest Explorers.';
      listEl.appendChild(empty);
      return;
    }

    var medals = ['🥇', '🥈', '🥉', '4.', '5.'];
    saveData.scoreboard.forEach(function (entry, idx) {
      var row = document.createElement('div');
      row.className = 'score-row' + (idx === 0 ? ' top-1' : '');

      var rank = document.createElement('span');
      rank.className = 'score-rank';
      rank.textContent = medals[idx] || (idx + 1) + '.';

      var player = document.createElement('span');
      player.className = 'score-player';
      player.textContent = entry.name + (entry.champion ? ' 🏆' : '');

      var meta = document.createElement('span');
      meta.className = 'muted';
      meta.textContent = 'Badges: ' + entry.badgesCount + '/6' + (entry.date ? ' • ' + entry.date : '');

      var pts = document.createElement('span');
      pts.className = 'score-points';
      pts.textContent = entry.score + ' pts';

      row.appendChild(rank);
      row.appendChild(player);
      row.appendChild(meta);
      row.appendChild(pts);
      listEl.appendChild(row);
    });
  }

  // ---- Gameplay ----
  function startLevel(level) {
    clearTimers();
    state.attempt = null;
    state.currentLevel = level;
    state.challenges = Chal.generateLevelChallenges(level);
    state.challengeIndex = 0;
    state.completedRungs = 0;
    state.levelScore = 0;
    state.levelQuestionPts = 0;
    state.levelSpeedPts = 0;
    state.levelStreakPts = 0;
    state.levelHintCost = 0;
    state.levelHintsUsed = 0;
    state.levelFirstTry = 0;
    state.levelSolvedCount = 0;
    state.streak = 0;

    updateBodyTheme(level);
    showScreen('game');
    loadChallenge(0, false);
  }

  function createFreshAttempt(preserveHints) {
    var prevHints = preserveHints && state.attempt ? state.attempt.hintsRevealed.slice() : [false, false];
    return {
      startTimeMs: Date.now(),
      endTimeMs: null,
      elapsedSec: 0,
      earnedPoints: 0,
      questionPts: 0,
      speedPts: 0,
      streakPts: 0,
      prevStreak: state.streak,
      firstTryCount: 0,
      solvedInAttempt: 0,
      speedBonusAwarded: false,
      hintsRevealed: prevHints,
      qState: { triesLeft: 2, wrongIndices: [], solved: false, locked: false, firstTryCorrect: false }
    };
  }

  function loadChallenge(index, preserveHints) {
    clearTimers();
    state.challengeIndex = index;
    state.attempt = createFreshAttempt(preserveHints);
    resetTraceState();

    renderChallengeView(false);
    startChallengeTimer();
    updateHUD();
  }

  function startChallengeTimer() {
    if (state.timerId) clearInterval(state.timerId);
    updateTimerDisplay();
    state.timerId = setInterval(function () {
      if (!state.attempt || state.attempt.endTimeMs !== null) return;
      updateTimerDisplay();
    }, 500);
  }

  function updateTimerDisplay() {
    if (!state.attempt) return;
    var end = state.attempt.endTimeMs || Date.now();
    var sec = Math.floor((end - state.attempt.startTimeMs) / 1000);
    state.attempt.elapsedSec = sec;
    var mins = Math.floor(sec / 60);
    var rem = sec % 60;
    $('game-timer-pill').textContent = '⏱ ' + mins + ':' + (rem < 10 ? '0' : '') + rem + 's';
  }

  function resetTraceState() {
    if (state.traceTimerId) {
      clearTimeout(state.traceTimerId);
      state.traceTimerId = null;
    }
    state.traceIndex = -1;
    state.tracePlaying = false;
    state.tracePaused = false;
    state.traceDone = false;
  }

  function renderChallengeView(wobbleClimber) {
    var ch = state.challenges[state.challengeIndex];
    var att = state.attempt;

    $('game-rung-label').textContent = 'Stage ' + (state.challengeIndex + 1) + ' of 5';
    $('challenge-topic-badge').textContent = ch.topic;

    var streakPill = $('game-streak-pill');
    if (state.streak >= 2) {
      streakPill.hidden = false;
      streakPill.textContent = '🔥 ' + state.streak + 'x';
    } else {
      streakPill.hidden = true;
    }

    var titleMap = {
      output: 'Output Mission',
      var: 'Memory Crate Mission',
      count: 'Loop Counter Mission',
      spot_code: 'Code Builder Mission'
    };
    $('code-panel-title').textContent = titleMap[ch.qType] || 'stage.py';
    $('ladder-caption').textContent = att.qState.locked
      ? '💡 Click Climb Up! ↑ to climb (or Run Code to watch the trace).'
      : '💡 Pick the right answer below!';

    UI.renderLadderScene($('ladder-stage'), state.currentLevel, state.completedRungs, Boolean(wobbleClimber));

    var holoRow = $('arena-holo-row');
    var targetBox = $('target-pattern-box');
    if (ch.qType === 'spot_code') {
      if (holoRow) holoRow.hidden = false;
      targetBox.hidden = false;
      UI.renderOutputLines($('target-pattern-render'), ch.sim.visibleOutput, 14);
    } else {
      targetBox.hidden = true;
      if (holoRow) holoRow.hidden = true;
    }

    renderCodePanel();
    renderHints();
    renderQuestionCard(ch, att.qState);
    renderTraceSnapshot();
    updateTraceControls();
  }

  function renderCodePanel() {
    var ch = state.challenges[state.challengeIndex];
    var att = state.attempt;
    var codeLinesEl = $('code-lines');

    if (ch.qType === 'spot_code' && !att.qState.locked) {
      codeLinesEl.innerHTML = '';
      var note = document.createElement('div');
      note.className = 'code-locked-note';
      note.textContent = 'Pick the matching Python code below to load it here and run it!';
      codeLinesEl.appendChild(note);
      return;
    }

    var activeLineNum = null;
    if (state.traceIndex >= 0 && state.traceIndex < ch.sim.steps.length) {
      activeLineNum = ch.sim.steps[state.traceIndex].lineNum;
    }
    UI.renderCodeLines(codeLinesEl, ch.sim.lines, activeLineNum, false);
  }

  function renderHints() {
    var ch = state.challenges[state.challengeIndex];
    var att = state.attempt;

    $('btn-hint-1').disabled = att.hintsRevealed[0] || att.qState.locked;
    $('btn-hint-2').disabled = att.hintsRevealed[1] || att.qState.locked;

    var outEl = $('hints-output');
    outEl.innerHTML = '';
    var any = false;
    [0, 1].forEach(function (idx) {
      if (att.hintsRevealed[idx]) {
        any = true;
        var box = document.createElement('div');
        box.className = 'hint-box';
        box.textContent = 'Hint ' + (idx + 1) + ': ' + ch.hints[idx];
        outEl.appendChild(box);
      }
    });
    outEl.hidden = !any;
  }

  function renderQuestionCard(ch, qState) {
    var qData = ch.question;
    var block = $('q-block');
    var badgeEl = $('q-mode-badge');
    var statusEl = $('q-status');
    var promptEl = $('q-prompt');
    var optsEl = $('q-options');
    var fbEl = $('q-feedback');

    var modeNames = {
      output: 'PREDICT OUTPUT',
      var: 'MEMORY CRATE',
      count: 'LOOP COUNTER',
      spot_code: 'CODE BUILDER'
    };
    badgeEl.textContent = modeNames[qData.type] || 'CHALLENGE';
    promptEl.textContent = qData.prompt;

    block.className = 'question-block';
    statusEl.className = 'q-try-badge';

    if (qState.locked) {
      if (qState.solved) {
        block.classList.add('q-done-correct');
        statusEl.classList.add('good');
        statusEl.textContent = qState.firstTryCorrect ? '✓ +50 pts' : '✓ +25 pts';
      } else {
        block.classList.add('q-done-revealed');
        statusEl.classList.add('warn');
        statusEl.textContent = 'Revealed (0 pts)';
      }
    } else {
      statusEl.textContent = 'Try ' + (3 - qState.triesLeft) + ' of 2';
    }

    var typeClass = 'output-options';
    if (qData.type === 'spot_code') typeClass = 'code-options';
    else if (qData.type === 'count' || qData.type === 'var') typeClass = 'tile-options';
    optsEl.className = 'options-grid ' + typeClass;
    optsEl.innerHTML = '';

    var labels = ['A', 'B', 'C', 'D'];
    qData.options.forEach(function (optVal, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'opt-btn' + (qData.type === 'output' ? ' opt-btn-output' : '');

      var isWrong = qState.wrongIndices.indexOf(idx) !== -1;
      var isCorrect = qState.locked && idx === qData.correctIndex;
      if (isWrong) btn.classList.add('opt-wrong');
      if (isCorrect) btn.classList.add('opt-correct');
      btn.disabled = qState.locked || isWrong;

      var keyBadge = document.createElement('span');
      keyBadge.className = 'opt-key';
      keyBadge.textContent = labels[idx];
      btn.appendChild(keyBadge);

      if (qData.type === 'spot_code') {
        var codeWrap = document.createElement('div');
        codeWrap.className = 'opt-code-wrap';
        UI.renderCodeLines(codeWrap, optVal.lines, null, true);
        btn.appendChild(codeWrap);
      } else if (qData.type === 'output') {
        var outWrap = document.createElement('div');
        outWrap.className = 'opt-output-wrap output-render';
        UI.renderOutputLines(outWrap, optVal, 14);
        btn.appendChild(outWrap);
      } else if (qData.type === 'var') {
        var crateVal = document.createElement('span');
        crateVal.className = 'crate-opt-val';
        crateVal.textContent = String(optVal);
        btn.appendChild(crateVal);
      } else {
        var txt = document.createElement('span');
        txt.textContent = String(optVal);
        btn.appendChild(txt);
      }

      btn.addEventListener('click', function () {
        handleAnswer(idx);
      });
      optsEl.appendChild(btn);
    });

    if (qState.locked) {
      fbEl.className = 'q-feedback ok';
      fbEl.textContent = (qState.triesLeft === 0 && !qState.firstTryCorrect ? 'Answer: ' : 'Awesome! ') + qData.explain;
    } else if (qState.wrongIndices.length > 0) {
      fbEl.className = 'q-feedback err';
      fbEl.textContent = 'Not quite! Check each line carefully and try once more.';
    } else {
      fbEl.className = 'q-feedback';
      fbEl.textContent = '';
    }
  }

  function handleAnswer(selectedIdx) {
    var ch = state.challenges[state.challengeIndex];
    var att = state.attempt;
    var qData = ch.question;
    var qState = att.qState;

    if (qState.locked || qState.wrongIndices.indexOf(selectedIdx) !== -1) return;

    if (selectedIdx === qData.correctIndex) {
      var isFirstTry = qState.triesLeft === 2;
      var pts = isFirstTry ? 50 : 25;
      qState.solved = true;
      qState.locked = true;
      qState.firstTryCorrect = isFirstTry;

      att.endTimeMs = Date.now();
      updateTimerDisplay();

      att.earnedPoints += pts;
      att.questionPts += pts;
      att.solvedInAttempt = 1;
      state.levelSolvedCount += 1;
      state.levelScore += pts;
      state.levelQuestionPts += pts;

      if (isFirstTry) {
        att.firstTryCount = 1;
        state.levelFirstTry += 1;
        state.streak += 1;

        if (state.streak >= 2) {
          var sPts = Math.min(30, (state.streak - 1) * 10);
          att.streakPts = sPts;
          att.earnedPoints += sPts;
          state.levelScore += sPts;
          state.levelStreakPts += sPts;
        }

        var speedBonus = 0;
        if (att.elapsedSec < 12) speedBonus = 50;
        else if (att.elapsedSec < 25) speedBonus = 25;

        if (speedBonus > 0) {
          att.speedPts = speedBonus;
          att.earnedPoints += speedBonus;
          att.speedBonusAwarded = true;
          state.levelScore += speedBonus;
          state.levelSpeedPts += speedBonus;
        }
      } else {
        state.streak = 0;
      }

      Audio.playCorrect();
      var popLabel = '+' + att.earnedPoints + ' ⭐' + (state.streak >= 2 ? ' 🔥' + state.streak + 'x' : '');
      UI.spawnArenaBurst($('arena-fx-layer'), popLabel);
      renderChallengeView(false);
      updateHUD();
    } else {
      qState.wrongIndices.push(selectedIdx);
      qState.triesLeft -= 1;

      if (qState.triesLeft <= 0) {
        qState.locked = true;
        qState.solved = false;
        qState.firstTryCorrect = false;
        att.endTimeMs = Date.now();
        updateTimerDisplay();
        state.streak = 0;
      }

      Audio.playWrong();
      renderChallengeView(true);
      updateHUD();
    }
  }

  function useHint(hintIdx) {
    var att = state.attempt;
    if (att.hintsRevealed[hintIdx] || att.qState.locked) return;

    att.hintsRevealed[hintIdx] = true;
    state.levelHintsUsed += 1;
    var prevScore = state.levelScore;
    state.levelScore = Math.max(0, state.levelScore - 10);
    state.levelHintCost += (prevScore - state.levelScore);

    Audio.playHint();
    renderHints();
    updateHUD();
  }

  function restartCurrentChallenge() {
    Audio.playClick();
    var att = state.attempt;
    state.levelScore = Math.max(0, state.levelScore - att.earnedPoints);
    state.levelQuestionPts = Math.max(0, state.levelQuestionPts - att.questionPts);
    state.levelSpeedPts = Math.max(0, state.levelSpeedPts - att.speedPts);
    state.levelStreakPts = Math.max(0, state.levelStreakPts - att.streakPts);
    state.levelFirstTry = Math.max(0, state.levelFirstTry - att.firstTryCount);
    state.levelSolvedCount = Math.max(0, state.levelSolvedCount - att.solvedInAttempt);
    state.streak = att.prevStreak;

    loadChallenge(state.challengeIndex, true);
  }

  function renderClimbBanner() {
    var ch = state.challenges[state.challengeIndex];
    var climbBanner = $('climb-banner');
    var hintsSection = $('hints-section');
    var unlocked = Boolean(state.attempt && state.attempt.qState.locked);

    if (!unlocked) {
      climbBanner.hidden = true;
      if (hintsSection) hintsSection.hidden = false;
      return;
    }

    climbBanner.hidden = false;
    if (hintsSection) hintsSection.hidden = true;

    var bonuses = [];
    if (state.attempt.speedPts > 0) bonuses.push('⚡ Speed +' + state.attempt.speedPts);
    if (state.attempt.streakPts > 0) bonuses.push('🔥 Streak +' + state.attempt.streakPts);
    var bonusTxt = bonuses.length ? ' (' + bonuses.join(' • ') + ')' : '';

    var titlePrefix = state.attempt.qState.solved ? 'Correct!' : 'Answer Revealed';
    $('climb-banner-title').textContent = titlePrefix + bonusTxt;
    $('climb-banner-explain').textContent = ch.explanation;
    $('climb-banner-totals').textContent =
      'Output Lines: ' + ch.sim.totalLines +
      (ch.sim.totalSymbols > 0 ? ' | Symbols: ' + ch.sim.totalSymbols : '');
    $('btn-climb').textContent = state.challengeIndex === 4
      ? 'Finish World ' + state.currentLevel + '! 🏁'
      : 'Climb Up! ↑';
  }

  // ---- Trace Execution Engine ----
  function renderTraceSnapshot() {
    var ch = state.challenges[state.challengeIndex];
    var steps = ch.sim.steps;
    var varsEl = $('trace-vars');
    var runsEl = $('counter-runs');
    var symsEl = $('counter-symbols');
    var msgEl = $('trace-step-msg');

    if (state.traceIndex < 0) {
      varsEl.innerHTML = '<span class="var-empty">Memory crates appear when code runs</span>';
      runsEl.textContent = '0';
      symsEl.textContent = '0';
      msgEl.textContent = state.attempt.qState.locked
        ? 'Answer checked! Click Climb Up! ↑ below, or ▶ Run Code to trace.'
        : 'Pick your answer below to check your solution.';
      renderClimbBanner();
      return;
    }

    var step = steps[state.traceIndex];
    varsEl.innerHTML = '';
    var varKeys = Object.keys(step.vars);
    if (varKeys.length === 0) {
      varsEl.innerHTML = '<span class="var-empty">No crates active</span>';
    } else {
      varKeys.forEach(function (k) {
        var crate = document.createElement('div');
        crate.className = 'crate-3d';
        var label = document.createElement('span');
        label.className = 'crate-name';
        label.textContent = k;
        var val = document.createElement('span');
        val.className = 'crate-val';
        val.textContent = Sim.pythonValueStr(step.vars[k]);
        crate.appendChild(label);
        crate.appendChild(val);
        varsEl.appendChild(crate);
      });
    }

    runsEl.textContent = String(step.iterationsSoFar);
    symsEl.textContent = String(step.symbolsSoFar);
    msgEl.textContent = step.message;

    renderClimbBanner();
  }

  function updateTraceControls() {
    var ready = state.attempt && state.attempt.qState.locked;
    var runBtn = $('btn-run-code');
    var pauseBtn = $('btn-pause-resume');
    var nextBtn = $('btn-next-step');
    var replayBtn = $('btn-replay');

    runBtn.disabled = !ready || state.tracePlaying || state.traceDone;
    runBtn.textContent = ready ? '▶ Run Code' : '🔒 Run Code';

    pauseBtn.disabled = !ready || !state.tracePlaying || state.traceDone;
    pauseBtn.textContent = state.tracePaused ? 'Resume' : 'Pause';

    nextBtn.disabled = !ready || state.traceDone || (state.tracePlaying && !state.tracePaused);
    replayBtn.disabled = !ready || (state.traceIndex < 0 && !state.traceDone);
  }

  function advanceTraceStep() {
    var ch = state.challenges[state.challengeIndex];
    if (state.traceIndex + 1 >= ch.sim.steps.length) {
      state.tracePlaying = false;
      state.tracePaused = false;
      state.traceDone = true;
      renderCodePanel();
      renderTraceSnapshot();
      updateTraceControls();
      return false;
    }

    state.traceIndex += 1;
    Audio.playStep();

    if (state.traceIndex === ch.sim.steps.length - 1) {
      state.tracePlaying = false;
      state.tracePaused = false;
      state.traceDone = true;
    }

    renderCodePanel();
    renderTraceSnapshot();
    updateTraceControls();
    return !state.traceDone;
  }

  function scheduleNextStep() {
    if (!state.tracePlaying || state.tracePaused || state.traceDone) return;
    var delay = SPEED_MS[state.speed] || 380;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      delay = Math.min(delay, 100);
    }
    state.traceTimerId = setTimeout(function () {
      var hasMore = advanceTraceStep();
      if (hasMore && state.tracePlaying && !state.tracePaused) {
        scheduleNextStep();
      }
    }, delay);
  }

  function startTraceRun() {
    if (!state.attempt.qState.locked) return;
    Audio.playClick();
    if (state.traceTimerId) clearTimeout(state.traceTimerId);
    state.traceIndex = -1;
    state.tracePlaying = true;
    state.tracePaused = false;
    state.traceDone = false;
    renderCodePanel();
    renderTraceSnapshot();
    updateTraceControls();
    advanceTraceStep();
    if (!state.traceDone) {
      scheduleNextStep();
    }
  }

  function togglePauseTrace() {
    if (!state.tracePlaying || state.traceDone) return;
    Audio.playClick();
    state.tracePaused = !state.tracePaused;
    if (state.tracePaused) {
      if (state.traceTimerId) clearTimeout(state.traceTimerId);
    } else {
      scheduleNextStep();
    }
    updateTraceControls();
  }

  function stepManualTrace() {
    if (!state.attempt.qState.locked || state.traceDone) return;
    if (state.tracePlaying && !state.tracePaused) return;
    advanceTraceStep();
  }

  function setSpeed(speedKey) {
    state.speed = speedKey;
    ['slow', 'normal', 'fast'].forEach(function (k) {
      var btn = $('speed-' + k);
      if (k === speedKey) btn.classList.add('active');
      else btn.classList.remove('active');
    });
  }

  // ---- Climb & Level Progression ----
  function awardBadge(badgeId, newlyEarned) {
    if (saveData.badges.indexOf(badgeId) === -1) {
      saveData.badges.push(badgeId);
      if (newlyEarned) newlyEarned.push(badgeId);
    }
  }

  function handleClimb() {
    if (!state.attempt || !state.attempt.qState.locked) return;
    clearTimers();
    Audio.playClimb();

    var newlyEarned = [];
    awardBadge('first_climb', newlyEarned);
    if (state.attempt.speedBonusAwarded) {
      saveData.speedBonusesEarned += 1;
      if (saveData.speedBonusesEarned >= 5) {
        awardBadge('speedy_coder', newlyEarned);
      }
    }
    Store.save(saveData);

    state.completedRungs += 1;
    UI.renderLadderScene($('ladder-stage'), state.currentLevel, state.completedRungs, false);
    updateHUD();

    if (state.challengeIndex < 4) {
      $('btn-climb').disabled = true;
      setTimeout(function () {
        $('btn-climb').disabled = false;
        if (state.screen === 'game') {
          loadChallenge(state.challengeIndex + 1, false);
        }
      }, 500);
    } else {
      $('btn-climb').disabled = true;
      setTimeout(function () {
        $('btn-climb').disabled = false;
        if (state.screen === 'game') {
          finishLevel(newlyEarned);
        }
      }, 540);
    }
  }

  function finishLevel(preEarnedBadges) {
    clearTimers();
    var lvl = state.currentLevel;
    // Completing at least 3 of 5 stages (on Try 1 or Try 2) passes and unlocks the next world
    var passed = state.levelSolvedCount >= 3;
    var newlyEarned = preEarnedBadges ? preEarnedBadges.slice() : [];

    if (passed) {
      if (saveData.completedLevels.indexOf(lvl) === -1) {
        saveData.completedLevels.push(lvl);
        saveData.completedLevels.sort(function (a, b) { return a - b; });
      }
      if (lvl < Store.MAX_LEVEL && saveData.unlockedLevel < lvl + 1) {
        saveData.unlockedLevel = lvl + 1;
      }

      if (state.levelScore > (saveData.bestScores[lvl] || 0)) {
        saveData.bestScores[lvl] = state.levelScore;
      }
      if (state.levelFirstTry > (saveData.bestFirstTry[lvl] || 0)) {
        saveData.bestFirstTry[lvl] = state.levelFirstTry;
      }

      if (lvl === 2) awardBadge('var_wizard', newlyEarned);
      if (lvl === 6) awardBadge('branch_boss', newlyEarned);
      if (lvl === 8) awardBadge('loop_ranger', newlyEarned);
      if (state.levelHintsUsed === 0) awardBadge('no_hint_hero', newlyEarned);
      if (lvl === Store.MAX_LEVEL) saveData.champion = true;

      saveData = Store.recordScoreboard(
        saveData,
        saveData.playerName,
        Store.computeTotalScore(saveData)
      );
      Store.save(saveData);

      if (lvl === Store.MAX_LEVEL) Audio.playChampion();
      else Audio.playLevelPass();
    } else {
      Store.save(saveData);
      Audio.playWrong();
    }

    renderLevelCompleteScreen(passed, newlyEarned);
    showScreen('level-complete');
  }

  function renderLevelCompleteScreen(passed, newlyEarned) {
    var lvl = state.currentLevel;
    var meta = Chal.LEVEL_META[lvl];

    $('lc-status-icon').textContent = passed ? (lvl === Store.MAX_LEVEL ? '🏆' : '🎉') : '🪜';
    $('lc-title').textContent = passed
      ? 'World ' + lvl + ' Cleared!'
      : 'Almost There — Retry World ' + lvl + '!';
    $('lc-subtitle').textContent = passed
      ? 'You mastered ' + meta.subtitle + ' (' + state.levelSolvedCount + '/5 solved, ' + state.levelFirstTry + '/5 on Try 1)!'
      : 'You solved ' + state.levelSolvedCount + '/5 stages. Solve at least 3/5 to unlock World ' + (lvl + 1) + '!';

    var statsEl = $('lc-stats-grid');
    statsEl.innerHTML = '';
    var items = [
      ['Stages Solved', state.levelSolvedCount + ' / 5'],
      ['1st-Try Wins', state.levelFirstTry + ' / 5'],
      ['Stage Points', '+' + state.levelQuestionPts],
      ['Speed + Streak', '+' + (state.levelSpeedPts + state.levelStreakPts)],
      ['World Score', String(state.levelScore)],
      ['Best Score', String(saveData.bestScores[lvl] || state.levelScore)]
    ];
    items.forEach(function (pair) {
      var box = document.createElement('div');
      box.className = 'lc-stat';
      box.innerHTML = '<span>' + pair[0] + '</span><strong>' + pair[1] + '</strong>';
      statsEl.appendChild(box);
    });

    var newBadgesBox = $('lc-new-badges');
    if (newlyEarned.length > 0) {
      newBadgesBox.hidden = false;
      var listEl = $('lc-badges-list');
      listEl.innerHTML = '';
      UI.BADGE_INFO.forEach(function (b) {
        if (newlyEarned.indexOf(b.id) !== -1) {
          var card = document.createElement('div');
          card.className = 'badge-card earned';
          card.innerHTML = '<span class="badge-icon">' + b.icon + '</span>' +
            '<div class="badge-text"><strong>' + b.name + ' ✓</strong><span>' + b.desc + '</span></div>';
          listEl.appendChild(card);
        }
      });
    } else {
      newBadgesBox.hidden = true;
    }

    var nextBtn = $('btn-lc-next');
    if (passed && lvl < Store.MAX_LEVEL) {
      nextBtn.hidden = false;
      nextBtn.textContent = 'Next: World ' + (lvl + 1) + ' →';
    } else if (passed && lvl === Store.MAX_LEVEL) {
      nextBtn.hidden = false;
      nextBtn.textContent = 'Claim Python Champion Trophy! 🏆';
    } else {
      nextBtn.hidden = true;
    }
  }

  function showCongratsScreen() {
    updateBodyTheme(10);
    UI.renderTrophySVG($('champion-trophy-art'));
    $('congrats-stats').innerHTML =
      '<div class="lc-stat"><span>Total Adventure Score</span><strong>' + Store.computeTotalScore(saveData) + '</strong></div>' +
      '<div class="lc-stat"><span>Badges Earned</span><strong>' + saveData.badges.length + ' / 6</strong></div>' +
      '<div class="lc-stat"><span>Speed Bonuses</span><strong>' + saveData.speedBonusesEarned + '</strong></div>';

    UI.renderBadges($('congrats-badges'), saveData.badges, true, saveData.champion);
    showScreen('congrats');
    UI.spawnConfetti($('confetti-layer'));
  }

  function bindCover3DTilt() {
    var coverStage = $('cover-stage');
    if (!coverStage) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    coverStage.addEventListener('mousemove', function (e) {
      var tower = coverStage.querySelector('.cover-3d-tower');
      if (!tower) return;
      var rect = coverStage.getBoundingClientRect();
      var nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      var ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      tower.style.transform = 'rotateY(' + (nx * 9).toFixed(1) + 'deg) rotateX(' + (-ny * 6).toFixed(1) + 'deg)';
    });

    coverStage.addEventListener('mouseleave', function () {
      var tower = coverStage.querySelector('.cover-3d-tower');
      if (tower) tower.style.transform = '';
    });
  }

  function bindEvents() {
    $('player-name-input').addEventListener('input', function (e) {
      saveData.playerName = Store.sanitizeName(e.target.value);
      Store.save(saveData);
    });

    $('btn-hud-home').addEventListener('click', function () {
      Audio.playClick();
      showScreen('home');
    });
    $('btn-hud-map').addEventListener('click', function () {
      Audio.playClick();
      showScreen('levels');
    });
    $('btn-hud-howto').addEventListener('click', function () {
      Audio.playClick();
      showScreen('howto');
    });
    $('btn-mute').addEventListener('click', function () {
      var nextMuted = !Audio.isMuted();
      Audio.setMuted(nextMuted);
      saveData.muted = nextMuted;
      Store.save(saveData);
      updateMuteButton();
      if (!nextMuted) Audio.playClick();
    });
    var themeBtn = $('btn-theme');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        Audio.playClick();
        saveData.theme = saveData.theme === 'light' ? 'dark' : 'light';
        Store.save(saveData);
        applyThemeMode();
      });
    }

    $('btn-home-play').addEventListener('click', function () {
      Audio.playClick();
      showScreen('levels');
    });

    $('btn-levels-howto').addEventListener('click', function () {
      Audio.playClick();
      showScreen('howto');
    });

    $('btn-howto-back').addEventListener('click', function () {
      Audio.playClick();
      var target = state.prevScreen && state.prevScreen !== 'howto' ? state.prevScreen : 'levels';
      showScreen(target);
    });
    $('btn-scoreboard-back').addEventListener('click', function () {
      Audio.playClick();
      var target = state.prevScreen && state.prevScreen !== 'scoreboard' ? state.prevScreen : 'levels';
      showScreen(target);
    });

    $('btn-restart-challenge').addEventListener('click', restartCurrentChallenge);
    $('btn-run-code').addEventListener('click', startTraceRun);
    $('btn-pause-resume').addEventListener('click', togglePauseTrace);
    $('btn-next-step').addEventListener('click', stepManualTrace);
    $('btn-replay').addEventListener('click', startTraceRun);
    $('btn-climb').addEventListener('click', handleClimb);

    $('btn-hint-1').addEventListener('click', function () { useHint(0); });
    $('btn-hint-2').addEventListener('click', function () { useHint(1); });

    ['slow', 'normal', 'fast'].forEach(function (sp) {
      $('speed-' + sp).addEventListener('click', function () {
        Audio.playClick();
        setSpeed(sp);
      });
    });

    $('code-box').addEventListener('copy', function (e) {
      if (state.screen !== 'game') return;
      var ch = state.challenges[state.challengeIndex];
      if (!ch || (ch.qType === 'spot_code' && !state.attempt.qState.locked)) return;
      if (e.clipboardData) {
        e.clipboardData.setData('text/plain', ch.sim.codeText);
        e.preventDefault();
      }
    });

    $('btn-lc-next').addEventListener('click', function () {
      Audio.playClick();
      if (state.currentLevel < Store.MAX_LEVEL) startLevel(state.currentLevel + 1);
      else showCongratsScreen();
    });
    $('btn-lc-retry').addEventListener('click', function () {
      Audio.playClick();
      startLevel(state.currentLevel);
    });
    $('btn-lc-levels').addEventListener('click', function () {
      Audio.playClick();
      showScreen('levels');
    });

    $('btn-congrats-scoreboard').addEventListener('click', function () {
      Audio.playClick();
      showScreen('scoreboard');
    });
    $('btn-congrats-levels').addEventListener('click', function () {
      Audio.playClick();
      showScreen('levels');
    });

    $('btn-reset-progress').addEventListener('click', function () {
      Audio.playClick();
      $('modal-reset').hidden = false;
      $('btn-reset-cancel').focus();
    });
    $('btn-reset-cancel').addEventListener('click', function () {
      Audio.playClick();
      $('modal-reset').hidden = true;
    });
    $('btn-reset-confirm').addEventListener('click', function () {
      Audio.playClick();
      saveData = Store.resetAll();
      Audio.setMuted(saveData.muted);
      updateMuteButton();
      applyThemeMode();
      $('modal-reset').hidden = true;
      showScreen('levels');
    });

    document.addEventListener('keydown', function (e) {
      if (!$('modal-reset').hidden && e.key === 'Escape') {
        $('modal-reset').hidden = true;
        return;
      }
      if (state.screen !== 'game') return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      var keyMap = {
        '1': 0, 'a': 0, 'A': 0,
        '2': 1, 'b': 1, 'B': 1,
        '3': 2, 'c': 2, 'C': 2,
        '4': 3, 'd': 3, 'D': 3
      };

      if (keyMap.hasOwnProperty(e.key) && !state.attempt.qState.locked) {
        handleAnswer(keyMap[e.key]);
      } else if (e.key === 'ArrowRight' && !$('btn-next-step').disabled) {
        e.preventDefault();
        stepManualTrace();
      }
    });

    bindCover3DTilt();
  }

  updateMuteButton();
  applyThemeMode();
  bindEvents();
  showScreen('home');
})(window);