(function (global) {
  'use strict';

  var ctx = null;
  var muted = false;

  function getContext() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      try {
        ctx.resume();
      } catch (e) {
        // Ignore resume errors before user gesture
      }
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, delay) {
    var audio = getContext();
    if (!audio) return;

    var startAt = audio.currentTime + (delay || 0);
    var osc = audio.createOscillator();
    var gain = audio.createGain();

    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, startAt);

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, startAt + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    osc.connect(gain);
    gain.connect(audio.destination);

    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
  }

  function isMuted() {
    return muted;
  }

  function playClick() {
    playTone(520, 0.06, 'triangle', 0.08, 0);
  }

  function playStep() {
    playTone(640, 0.055, 'sine', 0.06, 0);
  }

  function playCorrect() {
    playTone(523.25, 0.12, 'triangle', 0.12, 0);
    playTone(659.25, 0.14, 'triangle', 0.12, 0.09);
    playTone(783.99, 0.2, 'triangle', 0.13, 0.18);
  }

  function playWrong() {
    // Gentle soft wobble, never harsh
    playTone(290, 0.14, 'sine', 0.09, 0);
    playTone(255, 0.18, 'sine', 0.08, 0.11);
  }

  function playHint() {
    playTone(740, 0.1, 'sine', 0.09, 0);
    playTone(987.77, 0.16, 'sine', 0.09, 0.08);
  }

  function playClimb() {
    var notes = [440, 523.25, 659.25, 880];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], 0.14, 'triangle', 0.11, i * 0.075);
    }
  }

  function playLevelPass() {
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      playTone(notes[i], 0.18, 'triangle', 0.12, i * 0.1);
    }
  }

  function playChampion() {
    var melody = [
      { f: 523.25, d: 0.14, t: 0 },
      { f: 659.25, d: 0.14, t: 0.12 },
      { f: 783.99, d: 0.14, t: 0.24 },
      { f: 1046.5, d: 0.22, t: 0.36 },
      { f: 783.99, d: 0.12, t: 0.56 },
      { f: 1046.5, d: 0.42, t: 0.68 }
    ];
    for (var i = 0; i < melody.length; i++) {
      playTone(melody[i].f, melody[i].d, 'triangle', 0.13, melody[i].t);
    }
  }

  global.LoopLadder = global.LoopLadder || {};
  global.LoopLadder.Audio = {
    setMuted: setMuted,
    isMuted: isMuted,
    playClick: playClick,
    playStep: playStep,
    playCorrect: playCorrect,
    playWrong: playWrong,
    playHint: playHint,
    playClimb: playClimb,
    playLevelPass: playLevelPass,
    playChampion: playChampion
  };
})(window);