(function (global) {
  'use strict';

  var Sim = global.LoopLadder.Simulator;

  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function randomSym() {
    return pickRandom(Sim.SYMBOLS);
  }

  function pickDistinctSyms(count) {
    return shuffle(Sim.SYMBOLS).slice(0, count);
  }

  // ---- AST Helpers ----
  function num(v) { return { kind: 'num', value: v }; }
  function str(v) { return { kind: 'str', value: v }; }
  function sym(id) { return { kind: 'sym', symbolId: id }; }
  function vref(name) { return { kind: 'var', name: name }; }
  function bin(op, left, right, paren) { return { kind: 'binop', op: op, left: left, right: right, paren: Boolean(paren) }; }
  function cmp(op, left, right) { return { kind: 'cmp', op: op, left: left, right: right }; }
  function logic(op, left, right) { return { kind: 'logic', op: op, left: left, right: right }; }
  function listExpr(els) { return { kind: 'list', elements: els }; }
  function lenExpr(target) { return { kind: 'len', target: target }; }
  function idxExpr(target, idx) { return { kind: 'index', target: target, idx: idx }; }

  function sAssign(target, expr) { return { type: 'assign', target: target, expr: expr }; }
  function sPrint(expr, end) { return { type: 'print', expr: expr, end: end === '' ? '' : '\n' }; }
  function sIf(branches) { return { type: 'if_else', branches: branches }; }
  function sRange(varName, argsExpr, body) { return { type: 'for_range', var: varName, argsExpr: argsExpr, body: body }; }
  function sForList(varName, listVar, body) { return { type: 'for_list', var: varName, listVar: listVar, body: body }; }

  // ---- Option Builders ----
  function makeUniqueOptions(correctVal, candidateList, fallbackFn) {
    var correctStr = String(correctVal);
    var seen = {};
    seen[correctStr] = true;
    var distractors = [];

    for (var i = 0; i < candidateList.length; i++) {
      var cand = String(candidateList[i]);
      if (cand !== '' && !seen[cand]) {
        seen[cand] = true;
        distractors.push(cand);
        if (distractors.length === 3) break;
      }
    }

    var step = 1;
    while (distractors.length < 3 && step < 40) {
      var fb = String(fallbackFn(step));
      if (fb !== '' && !seen[fb]) {
        seen[fb] = true;
        distractors.push(fb);
      }
      step++;
    }

    var opts = shuffle([correctStr, distractors[0], distractors[1], distractors[2]]);
    return {
      options: opts,
      correctIndex: opts.indexOf(correctStr)
    };
  }

  function makeNumericOptions(correctNum, candidates, allowNegative) {
    return makeUniqueOptions(
      correctNum,
      candidates.filter(function (c) {
        return typeof c === 'number' && Number.isFinite(c) && (allowNegative || c >= 0);
      }),
      function (step) {
        var delta = step % 2 === 1 ? Math.ceil(step / 2) : -Math.ceil(step / 2);
        var val = correctNum + delta;
        if (!allowNegative && val < 0) val = correctNum + step;
        return val;
      }
    );
  }

  function makeOutputOptionsFromPrograms(sim, distractorPrograms) {
    var correctVis = sim.visibleOutput;
    var seen = {};
    seen[correctVis] = true;
    var distractors = [];

    for (var i = 0; i < distractorPrograms.length; i++) {
      var dSim = Sim.simulate(distractorPrograms[i]);
      if (
        dSim.visibleOutput !== '' &&
        dSim.totalSymbols <= 36 &&
        dSim.totalLines <= 9 &&
        !seen[dSim.visibleOutput]
      ) {
        seen[dSim.visibleOutput] = true;
        distractors.push(dSim.visibleOutput);
        if (distractors.length === 3) break;
      }
    }

    return makeUniqueOptions(correctVis, distractors, function (step) {
      if (correctVis.indexOf('\n') !== -1) {
        return correctVis.replace(/\n/g, '') + (step > 1 ? String(step) : '');
      }
      return correctVis + (step % 2 === 1 ? '!' : '?') + (step > 2 ? step : '');
    });
  }

  function makeSpotCodeOptions(sim, distractorPrograms) {
    var seenCode = {};
    var seenVis = {};
    seenCode[sim.codeText] = true;
    seenVis[sim.visibleOutput] = true;
    var distractors = [];

    for (var i = 0; i < distractorPrograms.length; i++) {
      var dSim = Sim.simulate(distractorPrograms[i]);
      if (
        dSim.visibleOutput !== '' &&
        !seenCode[dSim.codeText] &&
        !seenVis[dSim.visibleOutput]
      ) {
        seenCode[dSim.codeText] = true;
        seenVis[dSim.visibleOutput] = true;
        distractors.push({ lines: dSim.lines, codeText: dSim.codeText });
        if (distractors.length === 3) break;
      }
    }

    if (distractors.length < 3) return null;

    var all = shuffle([
      { isCorrect: true, lines: sim.lines, codeText: sim.codeText },
      { isCorrect: false, lines: distractors[0].lines, codeText: distractors[0].codeText },
      { isCorrect: false, lines: distractors[1].lines, codeText: distractors[1].codeText },
      { isCorrect: false, lines: distractors[2].lines, codeText: distractors[2].codeText }
    ]);

    var correctIdx = 0;
    for (var j = 0; j < all.length; j++) {
      if (all[j].isCorrect) {
        correctIdx = j;
        break;
      }
    }

    return {
      options: all.map(function (a) { return { lines: a.lines, codeText: a.codeText }; }),
      correctIndex: correctIdx
    };
  }

  function buildPartialTraceHint(sim) {
    var preview = [];
    var limit = Math.min(2, sim.steps.length);
    for (var i = 0; i < limit; i++) {
      preview.push('Step ' + (i + 1) + ': ' + sim.steps[i].message);
    }
    return 'Partial trace: ' + preview.join(' | ');
  }

  function buildChallenge(level, slot, topic, qType, program, promptText, optData, conceptHint, explainText, targetVar) {
    var sim = Sim.simulate(program);
    if (!optData || sim.totalSymbols > 30 || sim.totalLines > 8) {
      return null;
    }
    if (qType === 'var') {
      if (!targetVar || sim.finalVars[targetVar] === undefined) return null;
    } else if (sim.visibleOutput === '') {
      return null;
    }

    return {
      id: 'L' + level + '_S' + (slot + 1) + '_' + Math.floor(Math.random() * 100000),
      level: level,
      index: slot,
      topic: topic,
      qType: qType, // 'output' | 'var' | 'count' | 'spot_code'
      targetVar: targetVar || null,
      program: program,
      sim: sim,
      question: {
        type: qType,
        prompt: promptText,
        options: optData.options,
        correctIndex: optData.correctIndex,
        explain: explainText
      },
      hints: [conceptHint, buildPartialTraceHint(sim)],
      explanation: explainText
    };
  }

  // =========================================================
  // 10 LEVELS (Class 6-7 Python Concepts, 5 Challenges Each)
  // =========================================================

  // LEVEL 1: print() & Strings
  function genLevel1(slot) {
    var syms = pickDistinctSyms(2);
    var s1 = syms[0], s2 = syms[1];

    if (slot === 0) {
      var rows = randInt(2, 4);
      var prog = [];
      for (var i = 0; i < rows; i++) prog.push(sPrint(sym(s1.id), '\n'));
      var sim = Sim.simulate(prog);
      var d1 = [sPrint(sym(s1.id), ''), sPrint(sym(s1.id), '\n')];
      var d2 = []; for (var a = 0; a < rows; a++) d2.push(sPrint(sym(s1.id), ''));
      var d3 = []; for (var b = 0; b < rows + 1; b++) d3.push(sPrint(sym(s1.id), '\n'));
      return buildChallenge(1, slot, 'print() New Lines', 'output', prog,
        'What appears on the output screen?',
        makeOutputOptionsFromPrograms(sim, [d1, d2, d3]),
        'Each print() without end="" puts its symbol on a brand new line!',
        'There are ' + rows + ' separate print() calls, so ' + rows + ' lines print.', null);
    }

    if (slot === 1) {
      var prog2 = [sPrint(sym(s1.id), ''), sPrint(sym(s2.id), '\n')];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(1, slot, 'Using end=""', 'output', prog2,
        'What does end="" do here?',
        makeOutputOptionsFromPrograms(sim2, [
          [sPrint(sym(s1.id), '\n'), sPrint(sym(s2.id), '\n')],
          [sPrint(sym(s2.id), ''), sPrint(sym(s1.id), '\n')],
          [sPrint(sym(s1.id), '\n'), sPrint(sym(s1.id), '\n')]
        ]),
        'end="" tells Python NOT to jump to a new line after printing!',
        'First print() has end="", so both symbols stay side by side on 1 line.', null);
    }

    if (slot === 2) {
      var k = randInt(2, 6);
      var prog3 = [sPrint(bin('*', sym(s1.id), num(k)), '\n')];
      var sim3 = Sim.simulate(prog3);
      var d3c = []; for (var r = 0; r < k; r++) d3c.push(sPrint(sym(s1.id), '\n'));
      return buildChallenge(1, slot, 'String Repeat (*)', 'output', prog3,
        'What does this print() statement create?',
        makeOutputOptionsFromPrograms(sim3, [
          [sPrint(bin('*', sym(s1.id), num(k + 1)), '\n')],
          [sPrint(bin('*', sym(s1.id), num(k - 1)), '\n')],
          d3c
        ]),
        '"symbol" * ' + k + ' repeats the symbol ' + k + ' times on one line!',
        'Multiplying a string by ' + k + ' repeats ' + s1.char + ' ' + k + ' times.', null);
    }

    if (slot === 3) {
      var rep = randInt(2, 4);
      var prog4 = [sPrint(bin('*', sym(s1.id), num(rep)), '\n'), sPrint(sym(s2.id), '\n')];
      var sim4 = Sim.simulate(prog4);
      var spotData = makeSpotCodeOptions(sim4, [
        [sPrint(bin('*', sym(s1.id), num(rep)), ''), sPrint(sym(s2.id), '\n')],
        [sPrint(bin('*', sym(s1.id), num(rep + 1)), '\n'), sPrint(sym(s2.id), '\n')],
        [sPrint(sym(s2.id), '\n'), sPrint(bin('*', sym(s1.id), num(rep)), '\n')]
      ]);
      return buildChallenge(1, slot, 'Code Builder', 'spot_code', prog4,
        'Pick the Python code that prints this Target Pattern!',
        spotData,
        'Count symbols on Line 1 (' + rep + ') and check if Line 2 is on a new line.',
        'Line 1 repeats ' + s1.char + ' ' + rep + ' times, then Line 2 prints ' + s2.char + '.', null);
    }

    var w = pickRandom(['Hello', 'Python', 'Coder', 'Space', 'Star']);
    var count = randInt(2, 4);
    var prog5 = [sPrint(str(w + '!'), '\n'), sPrint(bin('*', sym(s1.id), num(count)), '\n')];
    var sim5 = Sim.simulate(prog5);
    return buildChallenge(1, slot, 'Text & Symbols', 'output', prog5,
      'What appears on the output screen?',
      makeOutputOptionsFromPrograms(sim5, [
        [sPrint(str(w + '!'), ''), sPrint(bin('*', sym(s1.id), num(count)), '\n')],
        [sPrint(str(w + '!'), '\n'), sPrint(bin('*', sym(s1.id), num(count + 1)), '\n')],
        [sPrint(str(w), '\n'), sPrint(bin('*', sym(s1.id), num(count)), '\n')]
      ]),
      'Strings inside quotes print exactly as written, followed by the repeated symbol line.',
      'Line 1 prints "' + w + '!" and Line 2 prints ' + count + ' ' + s1.char + '.', null);
  }

  // LEVEL 2: Variables & Assignment
  function genLevel2(slot) {
    if (slot === 0) {
      var a = randInt(3, 9);
      var b = randInt(2, 7);
      var prog = [sAssign('x', num(a)), sAssign('x', bin('+', vref('x'), num(b)))];
      var sim = Sim.simulate(prog);
      var ans = sim.finalVars.x;
      return buildChallenge(2, slot, 'Updating Variables', 'var', prog,
        'What number ends up in memory crate "x"?',
        makeNumericOptions(ans, [a, b, a + b + 1, Math.abs(a - b)], false),
        'x = x + ' + b + ' takes the old value of x (' + a + ') and adds ' + b + ' to it!',
        'x starts at ' + a + ', then ' + a + ' + ' + b + ' = ' + ans + '.', 'x');
    }

    if (slot === 1) {
      var s = randInt(5, 12);
      var gain = randInt(3, 6);
      var prog2 = [sAssign('score', num(s)), sAssign('score', bin('+', vref('score'), num(gain))), sPrint(vref('score'), '\n')];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(2, slot, 'Score Tracker', 'output', prog2,
        'What does print(score) show?',
        makeOutputOptionsFromPrograms(sim2, [
          [sPrint(num(s), '\n')],
          [sPrint(num(gain), '\n')],
          [sPrint(str('score'), '\n')]
        ]),
        'print(score) prints the VALUE inside crate score, not the word "score"!',
        'score updates from ' + s + ' to ' + (s + gain) + ', and print(score) outputs ' + (s + gain) + '.', null);
    }

    if (slot === 2) {
      var a3 = randInt(2, 6), b3 = randInt(2, 5), c3 = randInt(1, 4);
      var prog3 = [
        sAssign('a', num(a3)),
        sAssign('b', bin('+', vref('a'), num(b3))),
        sAssign('a', bin('-', vref('b'), num(c3)))
      ];
      var sim3 = Sim.simulate(prog3);
      var ans3 = sim3.finalVars.a;
      return buildChallenge(2, slot, 'Variable Chain', 'var', prog3,
        'What number is in crate "a" at the end?',
        makeNumericOptions(ans3, [a3, a3 + b3, a3 - c3, ans3 + 2], false),
        'Follow line by line from top to bottom: find b first, then use b to update a!',
        'b = ' + a3 + ' + ' + b3 + ' = ' + (a3 + b3) + ', then a = ' + (a3 + b3) + ' - ' + c3 + ' = ' + ans3 + '.', 'a');
    }

    if (slot === 3) {
      var x = randInt(4, 9), add = randInt(2, 5);
      var prog4 = [sAssign('coins', num(x)), sAssign('coins', bin('+', vref('coins'), num(add))), sPrint(vref('coins'), '\n')];
      var sim4 = Sim.simulate(prog4);
      var spot = makeSpotCodeOptions(sim4, [
        [sAssign('coins', num(x)), sAssign('coins', bin('-', vref('coins'), num(add))), sPrint(vref('coins'), '\n')],
        [sAssign('coins', num(x)), sAssign('coins', num(add)), sPrint(vref('coins'), '\n')],
        [sAssign('coins', num(x)), sAssign('coins', bin('+', vref('coins'), num(add + 1))), sPrint(vref('coins'), '\n')]
      ]);
      return buildChallenge(2, slot, 'Code Builder', 'spot_code', prog4,
        'Pick the code that prints this exact score!',
        spot,
        'Look for the code where coins starts at ' + x + ' and adds ' + add + ' to get ' + (x + add) + '.',
        'Starting at ' + x + ' and adding ' + add + ' prints ' + (x + add) + '.', null);
    }

    var hero = pickRandom(['Mia', 'Leo', 'Zara', 'Sam', 'Kai']);
    var symPick = randomSym();
    var prog5 = [sAssign('hero', str(hero)), sPrint(bin('+', str('Go '), vref('hero')), '\n'), sPrint(sym(symPick.id), '\n')];
    var sim5 = Sim.simulate(prog5);
    return buildChallenge(2, slot, 'Text Variables', 'output', prog5,
      'What appears on the output screen?',
      makeOutputOptionsFromPrograms(sim5, [
        [sPrint(str('Go hero'), '\n'), sPrint(sym(symPick.id), '\n')],
        [sPrint(str(hero), '\n'), sPrint(sym(symPick.id), '\n')],
        [sAssign('hero', str(hero)), sPrint(bin('+', str('Go '), vref('hero')), ''), sPrint(sym(symPick.id), '\n')]
      ]),
      'hero holds "' + hero + '", so "Go " + hero joins them into "Go ' + hero + '".',
      'Line 1 prints "Go ' + hero + '" and Line 2 prints ' + symPick.char + '.', null);
  }

  // LEVEL 3: Numbers & Math Operators
  function genLevel3(slot) {
    if (slot === 0) {
      var a = randInt(2, 6), b = randInt(2, 4), c = randInt(2, 4);
      var prog = [sAssign('ans', bin('+', num(a), bin('*', num(b), num(c)))), sPrint(vref('ans'), '\n')];
      var sim = Sim.simulate(prog);
      return buildChallenge(3, slot, 'Order of Operations', 'output', prog,
        'What does print(ans) output?',
        makeOutputOptionsFromPrograms(sim, [
          [sPrint(num((a + b) * c), '\n')],
          [sPrint(num(a + b + c), '\n')],
          [sPrint(num(b * c), '\n')]
        ]),
        'Remember BODMAS/PEMDAS: multiplication (*) happens BEFORE addition (+)!',
        b + ' * ' + c + ' = ' + (b * c) + ', then ' + a + ' + ' + (b * c) + ' = ' + (a + b * c) + '.', null);
    }

    if (slot === 1) {
      var d = randInt(3, 6), q = randInt(2, 5), rem = randInt(1, d - 1), n = d * q + rem;
      var prog2 = [sAssign('boxes', bin('//', num(n), num(d)))];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(3, slot, 'Floor Division (//)', 'var', prog2,
        'What whole number lands in crate "boxes"?',
        makeNumericOptions(sim2.finalVars.boxes, [q + 1, rem, q - 1, n - d], false),
        'The // operator divides and drops the remainder — keeping only the whole number!',
        n + ' // ' + d + ' = ' + q + ' (since ' + d + ' fits into ' + n + ' ' + q + ' whole times).', 'boxes');
    }

    if (slot === 2) {
      var d3 = randInt(3, 6), q3 = randInt(2, 4), r3 = randInt(1, d3 - 1), n3 = d3 * q3 + r3;
      var prog3 = [sAssign('left', bin('%', num(n3), num(d3))), sPrint(vref('left'), '\n')];
      var sim3 = Sim.simulate(prog3);
      return buildChallenge(3, slot, 'Remainder (%)', 'output', prog3,
        'What remainder does % print?',
        makeOutputOptionsFromPrograms(sim3, [
          [sPrint(num(q3), '\n')],
          [sPrint(num(0), '\n')],
          [sPrint(num(d3), '\n')]
        ]),
        'The % (modulo) operator gives the REMAINDER left over after dividing!',
        n3 + ' divided by ' + d3 + ' is ' + q3 + ' with remainder ' + r3 + '.', null);
    }

    if (slot === 3) {
      var x = randInt(2, 5), y = randInt(2, 4), z = randInt(2, 4);
      var prog4 = [sAssign('total', bin('*', bin('+', num(x), num(y), true), num(z)))];
      var sim4 = Sim.simulate(prog4);
      return buildChallenge(3, slot, 'Brackets First ()', 'var', prog4,
        'What number lands in crate "total"?',
        makeNumericOptions(sim4.finalVars.total, [x + y * z, x * z + y, x + y + z, sim4.finalVars.total + 2], false),
        'Brackets () always go first! Add (' + x + ' + ' + y + '), then multiply by ' + z + '.',
        '(' + x + ' + ' + y + ') = ' + (x + y) + ', then ' + (x + y) + ' * ' + z + ' = ' + sim4.finalVars.total + '.', 'total');
    }

    var div = randInt(3, 5), quot = randInt(2, 4), rem5 = randInt(1, div - 1), num5 = div * quot + rem5;
    var prog5 = [sPrint(bin('//', num(num5), num(div)), '\n')];
    var sim5 = Sim.simulate(prog5);
    var spot5 = makeSpotCodeOptions(sim5, [
      [sPrint(bin('%', num(num5), num(div)), '\n')],
      [sPrint(bin('//', num(num5 + div), num(div)), '\n')],
      [sPrint(bin('-', num(num5), num(div)), '\n')]
    ]);
    return buildChallenge(3, slot, 'Math Code Builder', 'spot_code', prog5,
      'Pick the code that outputs this exact result!',
      spot5,
      'Compare // (whole division) vs % (remainder) vs subtraction.',
      num5 + ' // ' + div + ' equals ' + quot + '.', null);
  }

  // LEVEL 4: String Operations & len()
  function genLevel4(slot) {
    var words = ['Code', 'Loop', 'Star', 'Python', 'Robot', 'Space', 'Math'];
    if (slot === 0) {
      var w = pickRandom(words);
      var prog = [sAssign('word', str(w)), sPrint(lenExpr(vref('word')), '\n')];
      var sim = Sim.simulate(prog);
      return buildChallenge(4, slot, 'String Length len()', 'output', prog,
        'What does len(word) print?',
        makeOutputOptionsFromPrograms(sim, [
          [sPrint(num(w.length - 1), '\n')],
          [sPrint(num(w.length + 1), '\n')],
          [sPrint(str(w), '\n')]
        ]),
        'len() counts how many characters (letters) are inside the string!',
        '"' + w + '" has ' + w.length + ' letters, so len(word) is ' + w.length + '.', null);
    }

    if (slot === 1) {
      var l = pickRandom(['Py', 'Star', 'Sky', 'Code']);
      var r = pickRandom(['thon', 'ship', 'lab', 'bot']);
      var prog2 = [sAssign('a', str(l)), sAssign('b', str(r)), sAssign('name', bin('+', vref('a'), vref('b')))];
      var sim2 = Sim.simulate(prog2);
      var ans2 = sim2.finalVars.name;
      return buildChallenge(4, slot, 'Joining Strings (+)', 'var', prog2,
        'What text lands in crate "name"?',
        makeUniqueOptions(ans2, [l + ' ' + r, r + l, l, r], function (k) { return ans2 + k; }),
        'Using + on two strings glues them together with NO automatic space!',
        '"' + l + '" + "' + r + '" becomes "' + ans2 + '".', 'name');
    }

    if (slot === 2) {
      var w3 = pickRandom(['Sun', 'Game', 'Loop', 'Robot']);
      var sym3 = randomSym();
      var prog3 = [sAssign('n', lenExpr(str(w3))), sPrint(bin('*', sym(sym3.id), vref('n')), '\n')];
      var sim3 = Sim.simulate(prog3);
      return buildChallenge(4, slot, 'len() + Repeat', 'output', prog3,
        'What appears on the output screen?',
        makeOutputOptionsFromPrograms(sim3, [
          [sPrint(bin('*', sym(sym3.id), num(w3.length - 1)), '\n')],
          [sPrint(bin('*', sym(sym3.id), num(w3.length + 1)), '\n')],
          [sPrint(num(w3.length), '\n')]
        ]),
        'First find n = len("' + w3 + '"), then repeat ' + sym3.char + ' that many times!',
        'len("' + w3 + '") is ' + w3.length + ', so ' + sym3.char + ' prints ' + w3.length + ' times.', null);
    }

    if (slot === 3) {
      var w4 = pickRandom(['Hi', 'Go', 'Win']);
      var rep4 = randInt(2, 4);
      var prog4 = [sPrint(bin('*', str(w4), num(rep4)), '\n')];
      var sim4 = Sim.simulate(prog4);
      var spot4 = makeSpotCodeOptions(sim4, [
        [sPrint(bin('*', str(w4), num(rep4 + 1)), '\n')],
        [sPrint(bin('*', str(w4), num(rep4 - 1)), '\n')],
        [sPrint(str(w4 + rep4), '\n')]
      ]);
      return buildChallenge(4, slot, 'String Code Builder', 'spot_code', prog4,
        'Pick the Python code that prints this Target Output!',
        spot4,
        'Count how many times "' + w4 + '" repeats in the Target Output.',
        '"' + w4 + '" * ' + rep4 + ' repeats "' + w4 + '" ' + rep4 + ' times.', null);
    }

    var baseWord = pickRandom(['Code', 'Star', 'Loop']);
    var sym5 = randomSym();
    var prog5 = [sAssign('txt', str(baseWord)), sPrint(bin('+', vref('txt'), sym(sym5.id)), '\n')];
    var sim5 = Sim.simulate(prog5);
    return buildChallenge(4, slot, 'Mix Text & Symbol', 'output', prog5,
      'What does print(txt + symbol) show?',
      makeOutputOptionsFromPrograms(sim5, [
        [sAssign('txt', str(baseWord)), sPrint(bin('+', sym(sym5.id), vref('txt')), '\n')],
        [sAssign('txt', str(baseWord)), sPrint(vref('txt'), '\n'), sPrint(sym(sym5.id), '\n')],
        [sPrint(str(baseWord + ' '), '\n')]
      ]),
      '+ joins the string and the symbol onto the same line without a break.',
      '"' + baseWord + '" + "' + sym5.char + '" joins into "' + baseWord + sym5.char + '".', null);
  }

  // LEVEL 5: if / else Decisions
  function genLevel5(slot) {
    var syms = pickDistinctSyms(2);
    var s1 = syms[0], s2 = syms[1];

    if (slot === 0) {
      var x = randInt(3, 12), limit = randInt(5, 9);
      if (x === limit) x++;
      var prog = [
        sAssign('x', num(x)),
        sIf([
          { cond: cmp('>', vref('x'), num(limit)), body: [sPrint(sym(s1.id), '\n')] },
          { cond: null, body: [sPrint(sym(s2.id), '\n')] }
        ])
      ];
      var sim = Sim.simulate(prog);
      var wrongS = x > limit ? s2 : s1;
      return buildChallenge(5, slot, 'if / else Gate', 'output', prog,
        'Which symbol passes through the if/else gate?',
        makeOutputOptionsFromPrograms(sim, [
          [sPrint(sym(wrongS.id), '\n')],
          [sPrint(sym(s1.id), '\n'), sPrint(sym(s2.id), '\n')],
          [sPrint(sym(s1.id), ''), sPrint(sym(s2.id), '\n')]
        ]),
        'Check if ' + x + ' > ' + limit + '. If True, only the if block runs; if False, only else runs!',
        x + ' > ' + limit + ' is ' + (x > limit ? 'True' : 'False') + ', so ' + sim.visibleOutput + ' prints.', null);
    }

    if (slot === 1) {
      var target = randInt(4, 8);
      var val = Math.random() < 0.5 ? target : target + randInt(1, 3);
      var prog2 = [
        sAssign('key', num(val)),
        sIf([
          { cond: cmp('==', vref('key'), num(target)), body: [sPrint(sym(s1.id), '\n')] },
          { cond: null, body: [sPrint(sym(s2.id), '\n')] }
        ])
      ];
      var sim2 = Sim.simulate(prog2);
      var wrongSym = val === target ? s2 : s1;
      return buildChallenge(5, slot, 'Equality Check (==)', 'output', prog2,
        'What gets printed?',
        makeOutputOptionsFromPrograms(sim2, [
          [sPrint(sym(wrongSym.id), '\n')],
          [sPrint(sym(s1.id), '\n'), sPrint(sym(s2.id), '\n')],
          [sPrint(num(val), '\n')]
        ]),
        '== asks "are these two values equal?"',
        'key is ' + val + ', so key == ' + target + ' is ' + (val === target ? 'True' : 'False') + '.', null);
    }

    if (slot === 2) {
      var pts = randInt(4, 14);
      var prog3 = [
        sAssign('pts', num(pts)),
        sAssign('bonus', num(0)),
        sIf([
          { cond: cmp('>=', vref('pts'), num(10)), body: [sAssign('bonus', num(5))] },
          { cond: null, body: [sAssign('bonus', num(2))] }
        ])
      ];
      var sim3 = Sim.simulate(prog3);
      var ans3 = sim3.finalVars.bonus;
      return buildChallenge(5, slot, 'Branch Assignment', 'var', prog3,
        'What number lands in crate "bonus"?',
        makeNumericOptions(ans3, [0, ans3 === 5 ? 2 : 5, pts, 7], false),
        '>= means "greater than or equal to". Only ONE branch runs!',
        'Since pts = ' + pts + ', bonus becomes ' + ans3 + '.', 'bonus');
    }

    if (slot === 3) {
      var n4 = randInt(3, 9), cut = 6;
      if (n4 === cut) n4++;
      var prog4 = [
        sAssign('n', num(n4)),
        sIf([
          { cond: cmp('<', vref('n'), num(cut)), body: [sPrint(sym(s1.id), '\n')] },
          { cond: null, body: [sPrint(sym(s2.id), '\n')] }
        ])
      ];
      var sim4 = Sim.simulate(prog4);
      var spot4 = makeSpotCodeOptions(sim4, [
        [sAssign('n', num(n4)), sIf([{ cond: cmp('>', vref('n'), num(cut)), body: [sPrint(sym(s1.id), '\n')] }, { cond: null, body: [sPrint(sym(s2.id), '\n')] }])],
        [sAssign('n', num(n4)), sIf([{ cond: cmp('==', vref('n'), num(cut)), body: [sPrint(sym(s1.id), '\n')] }, { cond: null, body: [sPrint(sym(s2.id), '\n')] }])],
        [sAssign('n', num(n4)), sIf([{ cond: cmp('<', vref('n'), num(cut)), body: [sPrint(bin('*', sym(s1.id), num(2)), '\n')] }, { cond: null, body: [sPrint(bin('*', sym(s2.id), num(2)), '\n')] }])]
      ]);
      return buildChallenge(5, slot, 'Logic Code Builder', 'spot_code', prog4,
        'Which if/else code prints this symbol?',
        spot4,
        'Test n = ' + n4 + ' in each condition to see which prints ' + sim4.visibleOutput + '.',
        n4 + ' < ' + cut + ' is ' + (n4 < cut ? 'True' : 'False') + ', producing ' + sim4.visibleOutput + '.', null);
    }

    var v5 = randInt(2, 8);
    var prog5 = [
      sAssign('x', num(v5)),
      sIf([{ cond: cmp('<=', vref('x'), num(5)), body: [sPrint(sym(s1.id), '')] }]),
      sPrint(sym(s2.id), '\n')
    ];
    var sim5 = Sim.simulate(prog5);
    return buildChallenge(5, slot, 'After the if Block', 'output', prog5,
      'Notice the indentation! What prints?',
      makeOutputOptionsFromPrograms(sim5, [
        [sPrint(sym(s1.id), '\n')],
        [sPrint(sym(s2.id), '\n')],
        [sPrint(sym(s1.id), ''), sPrint(sym(s2.id), '\n')],
        [sPrint(sym(s2.id), ''), sPrint(sym(s1.id), '\n')]
      ]),
      'The last print() is NOT indented, so it ALWAYS runs after the if block!',
      'x = ' + v5 + ' (<= 5 is ' + (v5 <= 5) + '), and then the unindented print runs.', null);
  }

  // LEVEL 6: if / elif / else & and / or
  function genLevel6(slot) {
    var syms = pickDistinctSyms(3);
    var s1 = syms[0], s2 = syms[1], s3 = syms[2];

    if (slot === 0) {
      var score = pickRandom([randInt(2, 4), randInt(5, 9), randInt(10, 14)]);
      var prog = [
        sAssign('score', num(score)),
        sIf([
          { cond: cmp('>=', vref('score'), num(10)), body: [sPrint(sym(s1.id), '\n')] },
          { cond: cmp('>=', vref('score'), num(5)), body: [sPrint(sym(s2.id), '\n')] },
          { cond: null, body: [sPrint(sym(s3.id), '\n')] }
        ])
      ];
      var sim = Sim.simulate(prog);
      return buildChallenge(6, slot, 'if / elif / else', 'output', prog,
        'Which branch runs when score = ' + score + '?',
        makeOutputOptionsFromPrograms(sim, [
          [sPrint(sym(s1.id), '\n')],
          [sPrint(sym(s2.id), '\n')],
          [sPrint(sym(s3.id), '\n')],
          [sPrint(sym(s1.id), ''), sPrint(sym(s2.id), '\n')]
        ]),
        'Python checks top to bottom and stops at the FIRST True condition!',
        'With score = ' + score + ', the matching branch prints ' + sim.visibleOutput + '.', null);
    }

    if (slot === 1) {
      var a = randInt(2, 8), b = randInt(2, 8);
      var prog2 = [
        sAssign('a', num(a)),
        sAssign('b', num(b)),
        sIf([
          { cond: logic('and', cmp('>', vref('a'), num(4)), cmp('>', vref('b'), num(4))), body: [sPrint(sym(s1.id), '\n')] },
          { cond: null, body: [sPrint(sym(s2.id), '\n')] }
        ])
      ];
      var sim2 = Sim.simulate(prog2);
      var other2 = (a > 4 && b > 4) ? s2 : s1;
      return buildChallenge(6, slot, 'Using "and"', 'output', prog2,
        'What prints with "and"?',
        makeOutputOptionsFromPrograms(sim2, [
          [sPrint(sym(other2.id), '\n')],
          [sPrint(sym(s1.id), ''), sPrint(sym(s2.id), '\n')],
          [sPrint(sym(s3.id), '\n')]
        ]),
        'With "and", BOTH left and right conditions must be True!',
        'a > 4 is ' + (a > 4) + ' and b > 4 is ' + (b > 4) + ', so ' + sim2.visibleOutput + ' prints.', null);
    }

    if (slot === 2) {
      var a3 = randInt(1, 5), b3 = randInt(1, 5);
      var prog3 = [
        sAssign('a', num(a3)),
        sAssign('b', num(b3)),
        sIf([
          { cond: logic('or', cmp('==', vref('a'), num(3)), cmp('==', vref('b'), num(3))), body: [sPrint(sym(s1.id), '\n')] },
          { cond: null, body: [sPrint(sym(s2.id), '\n')] }
        ])
      ];
      var sim3 = Sim.simulate(prog3);
      var other3 = (a3 === 3 || b3 === 3) ? s2 : s1;
      return buildChallenge(6, slot, 'Using "or"', 'output', prog3,
        'What prints with "or"?',
        makeOutputOptionsFromPrograms(sim3, [
          [sPrint(sym(other3.id), '\n')],
          [sPrint(sym(s1.id), '\n'), sPrint(sym(s2.id), '\n')],
          [sPrint(sym(s3.id), '\n')]
        ]),
        'With "or", if AT LEAST ONE side is True, the whole condition is True!',
        'a == 3 is ' + (a3 === 3) + ', b == 3 is ' + (b3 === 3) + ' -> prints ' + sim3.visibleOutput + '.', null);
    }

    if (slot === 3) {
      var age = pickRandom([6, 11, 16]);
      var prog4 = [
        sAssign('age', num(age)),
        sIf([
          { cond: cmp('<', vref('age'), num(8)), body: [sAssign('ticket', num(5))] },
          { cond: cmp('<', vref('age'), num(14)), body: [sAssign('ticket', num(8))] },
          { cond: null, body: [sAssign('ticket', num(12))] }
        ])
      ];
      var sim4 = Sim.simulate(prog4);
      return buildChallenge(6, slot, 'Ticket Pricing', 'var', prog4,
        'What price lands in crate "ticket"?',
        makeNumericOptions(sim4.finalVars.ticket, [5, 8, 12, age], false),
        'Check each condition in order from top to bottom.',
        'For age = ' + age + ', ticket is set to ' + sim4.finalVars.ticket + '.', 'ticket');
    }

    var lv = pickRandom([2, 6, 11]);
    var prog5 = [
      sAssign('lvl', num(lv)),
      sIf([
        { cond: cmp('>=', vref('lvl'), num(10)), body: [sPrint(bin('*', sym(s1.id), num(3)), '\n')] },
        { cond: cmp('>=', vref('lvl'), num(5)), body: [sPrint(bin('*', sym(s2.id), num(2)), '\n')] },
        { cond: null, body: [sPrint(sym(s3.id), '\n')] }
      ])
    ];
    var sim5 = Sim.simulate(prog5);
    var spot5 = makeSpotCodeOptions(sim5, [
      [sAssign('lvl', num(lv)), sIf([
        { cond: cmp('<', vref('lvl'), num(5)), body: [sPrint(bin('*', sym(s1.id), num(3)), '\n')] },
        { cond: cmp('<', vref('lvl'), num(10)), body: [sPrint(bin('*', sym(s2.id), num(2)), '\n')] },
        { cond: null, body: [sPrint(sym(s3.id), '\n')] }
      ])],
      [sAssign('lvl', num(lv)), sIf([
        { cond: cmp('>=', vref('lvl'), num(10)), body: [sPrint(bin('*', sym(s2.id), num(3)), '\n')] },
        { cond: cmp('>=', vref('lvl'), num(5)), body: [sPrint(bin('*', sym(s3.id), num(2)), '\n')] },
        { cond: null, body: [sPrint(sym(s1.id), '\n')] }
      ])],
      [sAssign('lvl', num(lv)), sIf([
        { cond: cmp('>=', vref('lvl'), num(5)), body: [sPrint(bin('*', sym(s1.id), num(4)), '\n')] },
        { cond: null, body: [sPrint(sym(s2.id), '\n')] }
      ])]
    ]);
    return buildChallenge(6, slot, 'Branch Detective', 'spot_code', prog5,
      'Pick the elif chain that prints this Target Pattern!',
      spot5,
      'Trace lvl = ' + lv + ' through the if, elif, and else lines.',
      'For lvl = ' + lv + ', the matching branch prints ' + sim5.visibleOutput + '.', null);
  }

  // LEVEL 7: for Loops & range(n)
  function genLevel7(slot) {
    var s = randomSym();

    if (slot === 0) {
      var n = randInt(3, 6);
      var prog = [sRange('i', [num(n)], [sPrint(sym(s.id), '\n')])];
      var sim = Sim.simulate(prog);
      return buildChallenge(7, slot, 'Counting with range(n)', 'count', prog,
        'How many times does the loop body run?',
        makeNumericOptions(sim.bodyRuns, [n + 1, n - 1, n + 2, 1], false),
        'range(' + n + ') starts at 0 and stops BEFORE ' + n + ' (0, 1, ..., ' + (n - 1) + ').',
        'range(' + n + ') has ' + n + ' numbers, so the body runs ' + n + ' times.', null);
    }

    if (slot === 1) {
      var n2 = randInt(3, 6);
      var prog2 = [sRange('i', [num(n2)], [sPrint(sym(s.id), '')])];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(7, slot, 'Loop + end=""', 'output', prog2,
        'What appears on the output screen?',
        makeOutputOptionsFromPrograms(sim2, [
          [sRange('i', [num(n2 + 1)], [sPrint(sym(s.id), '')])],
          [sRange('i', [num(n2 - 1)], [sPrint(sym(s.id), '')])],
          [sRange('i', [num(n2)], [sPrint(sym(s.id), '\n')])]
        ]),
        'range(' + n2 + ') runs ' + n2 + ' times, and end="" keeps every print on 1 line.',
        'It prints ' + n2 + ' ' + s.char + ' side-by-side on one line.', null);
    }

    if (slot === 2) {
      var n3 = randInt(3, 5);
      var prog3 = [sRange('i', [num(n3)], [sPrint(vref('i'), '')])];
      var sim3 = Sim.simulate(prog3);
      return buildChallenge(7, slot, 'Loop Variable i', 'output', prog3,
        'What numbers does print(i, end="") output?',
        makeOutputOptionsFromPrograms(sim3, [
          [sRange('i', [num(1), num(n3 + 1)], [sPrint(vref('i'), '')])],
          [sRange('i', [num(n3 + 1)], [sPrint(vref('i'), '')])],
          [sRange('i', [num(n3)], [sPrint(vref('i'), '\n')])]
        ]),
        'range(' + n3 + ') starts at 0, NOT 1! And it excludes ' + n3 + '.',
        'i takes values 0 to ' + (n3 - 1) + ' on one line.', null);
    }

    if (slot === 3) {
      var n4 = randInt(3, 5);
      var prog4 = [sRange('i', [num(n4)], [sPrint(bin('*', sym(s.id), bin('+', vref('i'), num(1), true)), '\n')])];
      var sim4 = Sim.simulate(prog4);
      return buildChallenge(7, slot, 'Growing Loop Pattern', 'output', prog4,
        'What pattern does this loop print?',
        makeOutputOptionsFromPrograms(sim4, [
          [sRange('i', [num(n4 + 1)], [sPrint(bin('*', sym(s.id), bin('+', vref('i'), num(1), true)), '\n')])],
          [sRange('i', [num(n4)], [sPrint(bin('*', sym(s.id), num(n4)), '\n')])],
          [sRange('i', [num(n4)], [sPrint(bin('*', sym(s.id), bin('+', vref('i'), num(1), true)), '')])]
        ]),
        'When i = 0 it prints (0 + 1) = 1 symbol, when i = 1 it prints 2, and so on!',
        'It prints rows of 1 up to ' + n4 + ' ' + s.char + '.', null);
    }

    var n5 = randInt(3, 5);
    var prog5 = [sRange('i', [num(n5)], [sPrint(bin('*', sym(s.id), num(2)), '\n')])];
    var sim5 = Sim.simulate(prog5);
    var spot5 = makeSpotCodeOptions(sim5, [
      [sRange('i', [num(n5 + 1)], [sPrint(bin('*', sym(s.id), num(2)), '\n')])],
      [sRange('i', [num(n5)], [sPrint(sym(s.id), '\n')])],
      [sRange('i', [num(n5)], [sPrint(bin('*', sym(s.id), num(2)), '')])]
    ]);
    return buildChallenge(7, slot, 'Loop Code Builder', 'spot_code', prog5,
      'Pick the loop that prints this Target Pattern!',
      spot5,
      'Count the number of rows and how many symbols are on each row.',
      n5 + ' rows of 2 ' + s.char + ' means range(' + n5 + ') printing "' + s.char + '" * 2.', null);
  }

  // LEVEL 8: range(start, stop, step)
  function genLevel8(slot) {
    var s = randomSym();

    if (slot === 0) {
      var start = randInt(2, 5), len = randInt(3, 5), stop = start + len;
      var prog = [sRange('i', [num(start), num(stop)], [sPrint(sym(s.id), '\n')])];
      var sim = Sim.simulate(prog);
      return buildChallenge(8, slot, 'range(start, stop)', 'count', prog,
        'How many times does this loop run?',
        makeNumericOptions(sim.bodyRuns, [stop, len + 1, len - 1, start], false),
        'range(' + start + ', ' + stop + ') starts at ' + start + ' and stops BEFORE ' + stop + ' (' + stop + ' - ' + start + ').',
        'It counts ' + start + ' up to ' + (stop - 1) + ', which is ' + len + ' runs.', null);
    }

    if (slot === 1) {
      var st = randInt(1, 4), sp = st + randInt(3, 5);
      var prog2 = [sRange('i', [num(st), num(sp)], [sPrint(vref('i'), '')])];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(8, slot, 'Counting Start to Stop', 'output', prog2,
        'What numbers print on one line?',
        makeOutputOptionsFromPrograms(sim2, [
          [sRange('i', [num(st), num(sp + 1)], [sPrint(vref('i'), '')])],
          [sRange('i', [num(0), num(sp)], [sPrint(vref('i'), '')])],
          [sRange('i', [num(st), num(sp)], [sPrint(vref('i'), '\n')])]
        ]),
        'Start at ' + st + ' and stop right BEFORE ' + sp + ' (so ' + sp + ' is excluded).',
        'It prints ' + st + ' through ' + (sp - 1) + ' on one line.', null);
    }

    if (slot === 2) {
      var step = pickRandom([2, 3]), s3 = randInt(1, 3), count3 = randInt(3, 4), stop3 = s3 + (count3 - 1) * step + 1;
      var prog3 = [sRange('i', [num(s3), num(stop3), num(step)], [sPrint(vref('i'), '')])];
      var sim3 = Sim.simulate(prog3);
      return buildChallenge(8, slot, 'Step Jumps (+step)', 'output', prog3,
        'What does range(' + s3 + ', ' + stop3 + ', ' + step + ') print?',
        makeOutputOptionsFromPrograms(sim3, [
          [sRange('i', [num(s3), num(stop3)], [sPrint(vref('i'), '')])],
          [sRange('i', [num(s3), num(stop3 + step), num(step)], [sPrint(vref('i'), '')])],
          [sRange('i', [num(s3), num(stop3), num(step)], [sPrint(vref('i'), '\n')])]
        ]),
        'The 3rd number (' + step + ') is the step: add +' + step + ' each time while < ' + stop3 + '.',
        'Jumping by +' + step + ' prints ' + sim3.visibleOutput + '.', null);
    }

    if (slot === 3) {
      var count4 = randInt(3, 4), step4 = -1, stop4 = randInt(0, 1), start4 = stop4 + count4;
      var prog4 = [sRange('i', [num(start4), num(stop4), num(step4)], [sPrint(bin('*', sym(s.id), vref('i')), '\n')])];
      var sim4 = Sim.simulate(prog4);
      return buildChallenge(8, slot, 'Countdown (-step)', 'output', prog4,
        'What pattern prints as i counts DOWN?',
        makeOutputOptionsFromPrograms(sim4, [
          [sRange('i', [num(start4), num(stop4 - 1), num(step4)], [sPrint(bin('*', sym(s.id), vref('i')), '\n')])],
          [sRange('i', [num(1), num(start4 + 1)], [sPrint(bin('*', sym(s.id), vref('i')), '\n')])],
          [sRange('i', [num(start4), num(stop4), num(step4)], [sPrint(sym(s.id), '\n')])]
        ]),
        'Step -1 counts backwards from ' + start4 + ' and stops before ' + stop4 + '.',
        'i counts down (' + start4 + ' down to ' + (stop4 + 1) + '), shrinking the symbols.', null);
    }

    var s5 = randInt(1, 2), stop5 = s5 + 6;
    var prog5 = [sRange('i', [num(s5), num(stop5), num(2)], [sPrint(sym(s.id), '')])];
    var sim5 = Sim.simulate(prog5);
    var spot5 = makeSpotCodeOptions(sim5, [
      [sRange('i', [num(s5), num(stop5)], [sPrint(sym(s.id), '')])],
      [sRange('i', [num(s5), num(stop5 + 1), num(2)], [sPrint(sym(s.id), '')])],
      [sRange('i', [num(s5), num(stop5), num(2)], [sPrint(sym(s.id), '\n')])]
    ]);
    return buildChallenge(8, slot, 'Range Code Builder', 'spot_code', prog5,
      'Which stepped loop prints this Target Pattern?',
      spot5,
      'Count how many symbols appear and remember step=2 skips every other number.',
      'range(' + s5 + ', ' + stop5 + ', 2) runs ' + sim5.bodyRuns + ' times with end="".', null);
  }

  // LEVEL 9: Lists [] & Looping Over Lists
  function genLevel9(slot) {
    var syms = pickDistinctSyms(4);

    if (slot === 0) {
      var els = syms.map(function (s) { return sym(s.id); });
      var idx = randInt(0, 3);
      var prog = [sAssign('gems', listExpr(els)), sPrint(idxExpr(vref('gems'), num(idx)), '\n')];
      var sim = Sim.simulate(prog);
      var distractors = [];
      for (var k = 0; k < 4; k++) {
        if (k !== idx) distractors.push([sPrint(sym(syms[k].id), '\n')]);
      }
      return buildChallenge(9, slot, 'List Indexing [i]', 'output', prog,
        'Which symbol is at gems[' + idx + ']?',
        makeOutputOptionsFromPrograms(sim, distractors),
        'Python lists start counting at index 0! Position 0 is the 1st item, 1 is the 2nd, etc.',
        'gems[' + idx + '] picks item #' + (idx + 1) + ', which is ' + syms[idx].char + '.', null);
    }

    if (slot === 1) {
      var listLen = randInt(3, 5), elNums = [];
      for (var i = 0; i < listLen; i++) elNums.push(num(randInt(1, 9)));
      var prog2 = [sAssign('nums', listExpr(elNums)), sPrint(lenExpr(vref('nums')), '\n')];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(9, slot, 'List Length len()', 'output', prog2,
        'What does print(len(nums)) output?',
        makeOutputOptionsFromPrograms(sim2, [
          [sPrint(num(listLen - 1), '\n')],
          [sPrint(num(listLen + 1), '\n')],
          [sPrint(elNums[elNums.length - 1], '\n')]
        ]),
        'len(list) counts how many items are inside the square brackets [].',
        'There are ' + listLen + ' items in nums, so len(nums) is ' + listLen + '.', null);
    }

    if (slot === 2) {
      var len3 = randInt(3, 4), pick3 = syms.slice(0, len3);
      var prog3 = [
        sAssign('bag', listExpr(pick3.map(function (s) { return sym(s.id); }))),
        sForList('x', 'bag', [sPrint(vref('x'), '')])
      ];
      var sim3 = Sim.simulate(prog3);
      return buildChallenge(9, slot, 'Looping a List', 'output', prog3,
        'What prints as the loop visits each item?',
        makeOutputOptionsFromPrograms(sim3, [
          [sAssign('bag', listExpr(pick3.slice().reverse().map(function (s) { return sym(s.id); }))), sForList('x', 'bag', [sPrint(vref('x'), '')])],
          [sAssign('bag', listExpr(pick3.map(function (s) { return sym(s.id); }))), sForList('x', 'bag', [sPrint(vref('x'), '\n')])],
          [sPrint(sym(pick3[0].id), '\n')]
        ]),
        'for x in bag visits each item in order from left to right!',
        'The loop visits all ' + len3 + ' items in order with end="".', null);
    }

    if (slot === 3) {
      var a = randInt(2, 5), b = randInt(2, 5), c = randInt(1, 4);
      var prog4 = [
        sAssign('nums', listExpr([num(a), num(b), num(c)])),
        sAssign('total', num(0)),
        sForList('n', 'nums', [sAssign('total', bin('+', vref('total'), vref('n')))])
      ];
      var sim4 = Sim.simulate(prog4);
      var sum = sim4.finalVars.total;
      return buildChallenge(9, slot, 'Sum of a List', 'var', prog4,
        'What sum lands in crate "total"?',
        makeNumericOptions(sum, [a + b, b + c, sum + 1, sum - 1], false),
        'total starts at 0 and adds each number in nums one by one.',
        a + ' + ' + b + ' + ' + c + ' = ' + sum + '.', 'total');
    }

    var els5 = [sym(syms[0].id), sym(syms[1].id), sym(syms[2].id)];
    var targetIdx = randInt(0, 2);
    var prog5 = [sAssign('row', listExpr(els5)), sPrint(idxExpr(vref('row'), num(targetIdx)), '\n')];
    var sim5 = Sim.simulate(prog5);
    var spot5 = makeSpotCodeOptions(sim5, [
      [sAssign('row', listExpr(els5)), sPrint(idxExpr(vref('row'), num((targetIdx + 1) % 3)), '\n')],
      [sAssign('row', listExpr(els5)), sPrint(idxExpr(vref('row'), num((targetIdx + 2) % 3)), '\n')],
      [sAssign('row', listExpr(els5)), sForList('x', 'row', [sPrint(vref('x'), '')])]
    ]);
    return buildChallenge(9, slot, 'List Code Builder', 'spot_code', prog5,
      'Pick the code that prints this item from row!',
      spot5,
      'Remember: index 0 is the 1st item, 1 is the 2nd, 2 is the 3rd!',
      'row[' + targetIdx + '] selects ' + syms[targetIdx].char + '.', null);
  }

  // LEVEL 10: Nested Loops & Boss Puzzles
  function genLevel10(slot) {
    var syms = pickDistinctSyms(2);
    var s1 = syms[0], s2 = syms[1];

    if (slot === 0) {
      var r = randInt(2, 4), c = randInt(3, 5);
      var prog = [
        sRange('row', [num(r)], [
          sRange('col', [num(c)], [sPrint(sym(s1.id), '')]),
          sPrint(null, '\n')
        ])
      ];
      var sim = Sim.simulate(prog);
      return buildChallenge(10, slot, 'Nested Grid Loops', 'count', prog,
        'How many times does the INNER print run in total?',
        makeNumericOptions(sim.bodyRuns, [r + c, (r + 1) * c, r, c], false),
        'For EACH of the ' + r + ' outer rows, the inner loop runs ' + c + ' times. Multiply ' + r + ' × ' + c + '!',
        r + ' rows × ' + c + ' columns = ' + sim.bodyRuns + ' inner runs.', null);
    }

    if (slot === 1) {
      var n = randInt(3, 5);
      var prog2 = [
        sRange('row', [num(1), num(n + 1)], [
          sRange('col', [vref('row')], [sPrint(sym(s1.id), '')]),
          sPrint(null, '\n')
        ])
      ];
      var sim2 = Sim.simulate(prog2);
      return buildChallenge(10, slot, 'Growing Triangle', 'output', prog2,
        'What shape does this nested loop draw?',
        makeOutputOptionsFromPrograms(sim2, [
          [sRange('row', [num(n)], [sRange('col', [num(n)], [sPrint(sym(s1.id), '')]), sPrint(null, '\n')])],
          [sRange('row', [num(n), num(0), num(-1)], [sRange('col', [vref('row')], [sPrint(sym(s1.id), '')]), sPrint(null, '\n')])],
          [sRange('row', [num(1), num(n + 1)], [sRange('col', [vref('row')], [sPrint(sym(s1.id), '')])])]
        ]),
        'Outer row goes 1, 2, ..., ' + n + ', and inner col prints "row" symbols per line.',
        'Each row grows from 1 up to ' + n + ' ' + s1.char + '.', null);
    }

    if (slot === 2) {
      var m = randInt(3, 5);
      var prog3 = [
        sRange('row', [num(m), num(0), num(-1)], [
          sRange('col', [vref('row')], [sPrint(sym(s1.id), '')]),
          sPrint(null, '\n')
        ])
      ];
      var sim3 = Sim.simulate(prog3);
      return buildChallenge(10, slot, 'Shrinking Triangle', 'output', prog3,
        'What shape prints when row counts down?',
        makeOutputOptionsFromPrograms(sim3, [
          [sRange('row', [num(1), num(m + 1)], [sRange('col', [vref('row')], [sPrint(sym(s1.id), '')]), sPrint(null, '\n')])],
          [sRange('row', [num(m)], [sRange('col', [num(m)], [sPrint(sym(s1.id), '')]), sPrint(null, '\n')])],
          [sRange('row', [num(m), num(0), num(-1)], [sRange('col', [vref('row')], [sPrint(sym(s1.id), '')])])]
        ]),
        'row starts at ' + m + ' and shrinks down to 1, so the triangle gets narrower each row.',
        'Rows shrink from ' + m + ' down to 1 ' + s1.char + '.', null);
    }

    if (slot === 3) {
      var n4 = randInt(4, 6);
      var prog4 = [
        sRange('i', [num(1), num(n4 + 1)], [
          sIf([
            { cond: cmp('==', bin('%', vref('i'), num(2)), num(0)), body: [sPrint(sym(s1.id), '')] },
            { cond: null, body: [sPrint(sym(s2.id), '')] }
          ])
        ])
      ];
      var sim4 = Sim.simulate(prog4);
      return buildChallenge(10, slot, 'Boss: Loop + % + if', 'output', prog4,
        'What alternating pattern does this boss loop print?',
        makeOutputOptionsFromPrograms(sim4, [
          [sRange('i', [num(1), num(n4 + 1)], [sIf([{ cond: cmp('!=', bin('%', vref('i'), num(2)), num(0)), body: [sPrint(sym(s1.id), '')] }, { cond: null, body: [sPrint(sym(s2.id), '')] }])])],
          [sRange('i', [num(1), num(n4 + 1)], [sPrint(sym(s1.id), '')])],
          [sRange('i', [num(1), num(n4 + 1)], [sIf([{ cond: cmp('==', bin('%', vref('i'), num(2)), num(0)), body: [sPrint(sym(s1.id), '\n')] }, { cond: null, body: [sPrint(sym(s2.id), '\n')] }])])]
        ]),
        'i % 2 == 0 is True for EVEN numbers (2, 4, ...) and False for ODD numbers (1, 3, ...).',
        'Odd i prints ' + s2.char + ' and even i prints ' + s1.char + ' across ' + n4 + ' steps.', null);
    }

    var r5 = randInt(2, 4), c5 = randInt(3, 5);
    var prog5 = [
      sRange('row', [num(r5)], [
        sRange('col', [num(c5)], [sPrint(sym(s1.id), '')]),
        sPrint(null, '\n')
      ])
    ];
    var sim5 = Sim.simulate(prog5);
    var spot5 = makeSpotCodeOptions(sim5, [
      [sRange('row', [num(r5 + 1)], [sRange('col', [num(c5)], [sPrint(sym(s1.id), '')]), sPrint(null, '\n')])],
      [sRange('row', [num(r5)], [sRange('col', [num(c5 + 1)], [sPrint(sym(s1.id), '')]), sPrint(null, '\n')])],
      [sRange('row', [num(r5)], [sRange('col', [num(c5)], [sPrint(sym(s1.id), '')])])]
    ]);
    return buildChallenge(10, slot, 'Final Boss Detective', 'spot_code', prog5,
      'Pick the nested loop that builds this exact grid!',
      spot5,
      'Count the rows (outer range) and columns per row (inner range).',
      r5 + ' rows × ' + c5 + ' columns matches range(' + r5 + ') and range(' + c5 + ').', null);
  }

  var GENERATORS = {
    1: genLevel1, 2: genLevel2, 3: genLevel3, 4: genLevel4, 5: genLevel5,
    6: genLevel6, 7: genLevel7, 8: genLevel8, 9: genLevel9, 10: genLevel10
  };

  var LEVEL_META = {
    1: { level: 1, title: 'Sunny Meadow', subtitle: 'print() & Strings', icon: '🌱', skyLabel: 'Morning Sky' },
    2: { level: 2, title: 'Breeze Hill', subtitle: 'Variables & Assignment', icon: '📦', skyLabel: 'Fresh Breeze' },
    3: { level: 3, title: 'Canyon Trail', subtitle: 'Numbers & Math (+ * // %)', icon: '🧮', skyLabel: 'Warm Canyon' },
    4: { level: 4, title: 'Cloud Bridge', subtitle: 'Strings & len()', icon: '☁️', skyLabel: 'High Clouds' },
    5: { level: 5, title: 'Sunset Peak', subtitle: 'if / else Decisions', icon: '🚦', skyLabel: 'Golden Sunset' },
    6: { level: 6, title: 'Aurora Ridge', subtitle: 'elif & and / or Logic', icon: '🌈', skyLabel: 'Aurora Glow' },
    7: { level: 7, title: 'Twilight Tower', subtitle: 'for Loops & range(n)', icon: '🔁', skyLabel: 'Twilight Sky' },
    8: { level: 8, title: 'Moon Base', subtitle: 'range(start, stop, step)', icon: '🌙', skyLabel: 'Lunar Orbit' },
    9: { level: 9, title: 'Nebula Station', subtitle: 'Lists [] & List Loops', icon: '🎒', skyLabel: 'Pink Nebula' },
    10: { level: 10, title: 'Cosmic Summit', subtitle: 'Nested Loops & Boss', icon: '🚀', skyLabel: 'Deep Space' }
  };

  function generateChallenge(level, slot) {
    var gen = GENERATORS[level] || genLevel1;
    for (var attempt = 0; attempt < 25; attempt++) {
      var ch = gen(slot);
      if (ch) return ch;
    }
    return gen(0) || genLevel1(0);
  }

  function generateLevelChallenges(level) {
    var list = [];
    for (var slot = 0; slot < 5; slot++) {
      list.push(generateChallenge(level, slot));
    }
    return list;
  }

  global.LoopLadder = global.LoopLadder || {};
  global.LoopLadder.Challenges = {
    LEVEL_META: LEVEL_META,
    generateChallenge: generateChallenge,
    generateLevelChallenges: generateLevelChallenges
  };
})(window);