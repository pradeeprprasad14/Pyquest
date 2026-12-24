(function (global) {
  'use strict';

  var SYMBOLS = [
    { id: 'star', char: '★', name: 'Star', color: '#f59e0b' },
    { id: 'heart', char: '♥', name: 'Heart', color: '#ef4444' },
    { id: 'diamond', char: '◆', name: 'Diamond', color: '#0ea5e9' },
    { id: 'circle', char: '●', name: 'Circle', color: '#10b981' },
    { id: 'triangle', char: '▲', name: 'Triangle', color: '#8b5cf6' },
    { id: 'smile', char: '☺', name: 'Smiley', color: '#f97316' },
    { id: 'flower', char: '✿', name: 'Flower', color: '#ec4899' },
    { id: 'square', char: '■', name: 'Square', color: '#3b82f6' }
  ];

  var CHAR_TO_SYM = {};
  SYMBOLS.forEach(function (s) {
    CHAR_TO_SYM[s.char] = s;
  });

  function getSymbolById(id) {
    for (var i = 0; i < SYMBOLS.length; i++) {
      if (SYMBOLS[i].id === id) return SYMBOLS[i];
    }
    return SYMBOLS[0];
  }

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function repeatStr(ch, count) {
    if (count <= 0) return '';
    var out = '';
    for (var i = 0; i < count; i++) out += ch;
    return out;
  }

  function countSymbolsInText(text) {
    var total = 0;
    for (var i = 0; i < text.length; i++) {
      if (CHAR_TO_SYM[text[i]]) total++;
    }
    return total;
  }

  function pythonValueStr(val) {
    if (typeof val === 'boolean') return val ? 'True' : 'False';
    if (Array.isArray(val)) {
      return '[' + val.map(function (v) {
        return typeof v === 'string' ? '"' + v + '"' : pythonValueStr(v);
      }).join(', ') + ']';
    }
    return String(val);
  }

  function snapshotEnv(env) {
    var copy = {};
    Object.keys(env).forEach(function (k) {
      var v = env[k];
      copy[k] = Array.isArray(v) ? v.slice() : v;
    });
    return copy;
  }

  function rangeValues(args) {
    if (!Array.isArray(args) || args.length < 1 || args.length > 3) {
      throw new Error('range() expects 1 to 3 arguments');
    }
    var start = 0;
    var stop = 0;
    var step = 1;
    if (args.length === 1) stop = args[0];
    else if (args.length === 2) { start = args[0]; stop = args[1]; }
    else { start = args[0]; stop = args[1]; step = args[2]; }

    if (step === 0) throw new Error('range() arg 3 must not be zero');

    var res = [];
    var guard = 0;
    if (step > 0) {
      for (var v = start; v < stop; v += step) {
        res.push(v);
        if (++guard > 500) break;
      }
    } else {
      for (var d = start; d > stop; d += step) {
        res.push(d);
        if (++guard > 500) break;
      }
    }
    return res;
  }

  function getRangeBounds(args) {
    if (args.length === 1) return { start: 0, stop: args[0], step: 1 };
    if (args.length === 2) return { start: args[0], stop: args[1], step: 1 };
    return { start: args[0], stop: args[1], step: args[2] };
  }

  // ---- Pure Expression Evaluator (Zero eval) ----
  function evalExpr(expr, env) {
    if (!expr) return '';
    switch (expr.kind) {
      case 'num':
      case 'str':
      case 'bool':
        return expr.value;
      case 'sym':
        return getSymbolById(expr.symbolId).char;
      case 'var':
        if (!Object.prototype.hasOwnProperty.call(env, expr.name)) {
          throw new Error('Undefined variable: ' + expr.name);
        }
        return env[expr.name];
      case 'list':
        return expr.elements.map(function (el) { return evalExpr(el, env); });
      case 'len': {
        var targetVal = evalExpr(expr.target, env);
        if (typeof targetVal === 'string' || Array.isArray(targetVal)) {
          return targetVal.length;
        }
        return 0;
      }
      case 'index': {
        var arrVal = evalExpr(expr.target, env);
        var idxVal = evalExpr(expr.idx, env);
        var realIdx = idxVal < 0 ? arrVal.length + idxVal : idxVal;
        return arrVal[realIdx];
      }
      case 'binop': {
        var l = evalExpr(expr.left, env);
        var r = evalExpr(expr.right, env);
        if (expr.op === '+') {
          if (typeof l === 'string' || typeof r === 'string') return String(l) + String(r);
          return l + r;
        }
        if (expr.op === '-') return l - r;
        if (expr.op === '*') {
          if (typeof l === 'string' && typeof r === 'number') return repeatStr(l, Math.floor(r));
          if (typeof l === 'number' && typeof r === 'string') return repeatStr(r, Math.floor(l));
          return l * r;
        }
        if (expr.op === '//') {
          if (r === 0) throw new Error('Division by zero');
          return Math.floor(l / r);
        }
        if (expr.op === '%') {
          if (r === 0) throw new Error('Modulo by zero');
          return l - Math.floor(l / r) * r;
        }
        return 0;
      }
      case 'cmp': {
        var cl = evalExpr(expr.left, env);
        var cr = evalExpr(expr.right, env);
        if (expr.op === '>') return cl > cr;
        if (expr.op === '<') return cl < cr;
        if (expr.op === '>=') return cl >= cr;
        if (expr.op === '<=') return cl <= cr;
        if (expr.op === '==') return cl === cr;
        if (expr.op === '!=') return cl !== cr;
        return false;
      }
      case 'logic': {
        var ll = Boolean(evalExpr(expr.left, env));
        if (expr.op === 'and') return ll ? Boolean(evalExpr(expr.right, env)) : false;
        if (expr.op === 'or') return ll ? true : Boolean(evalExpr(expr.right, env));
        return false;
      }
      default:
        return '';
    }
  }

  // ---- Syntax Token Builder ----
  function exprToTokens(expr, forceWrapBinop) {
    if (!expr) return [];
    if (expr.isSlot === 'blank') {
      return [{ type: 'slot', text: ' ??? ' }];
    }
    switch (expr.kind) {
      case 'num':
        return [{ type: expr.isSlot === 'filled' ? 'slot-filled' : 'num', text: String(expr.value) }];
      case 'bool':
        return [{ type: expr.isSlot === 'filled' ? 'slot-filled' : 'kw', text: expr.value ? 'True' : 'False' }];
      case 'str':
        return [{ type: expr.isSlot === 'filled' ? 'slot-filled' : 'str', text: '"' + expr.value + '"' }];
      case 'sym': {
        var sym = getSymbolById(expr.symbolId);
        return [
          { type: 'str', text: '"' },
          { type: 'sym', text: sym.char, symbolId: sym.id, color: sym.color },
          { type: 'str', text: '"' }
        ];
      }
      case 'var':
        return [{ type: expr.isSlot === 'filled' ? 'slot-filled' : 'var', text: expr.name }];
      case 'list': {
        var toks = [{ type: 'punct', text: '[' }];
        expr.elements.forEach(function (el, idx) {
          if (idx > 0) toks.push({ type: 'punct', text: ', ' });
          toks = toks.concat(exprToTokens(el, false));
        });
        toks.push({ type: 'punct', text: ']' });
        return toks;
      }
      case 'len':
        return [{ type: 'fn', text: 'len' }, { type: 'punct', text: '(' }]
          .concat(exprToTokens(expr.target, false))
          .concat([{ type: 'punct', text: ')' }]);
      case 'index':
        return exprToTokens(expr.target, false)
          .concat([{ type: 'punct', text: '[' }])
          .concat(exprToTokens(expr.idx, false))
          .concat([{ type: 'punct', text: ']' }]);
      case 'binop': {
        var wrap = Boolean(expr.paren || forceWrapBinop);
        var bOpTok = expr.opSlot === 'blank'
          ? { type: 'slot', text: ' ??? ' }
          : (expr.opSlot === 'filled' ? { type: 'slot-filled', text: expr.op } : { type: 'op', text: ' ' + expr.op + ' ' });
        var inner = exprToTokens(expr.left, false)
          .concat(expr.opSlot === 'filled' ? [{ type: 'space', text: ' ' }, bOpTok, { type: 'space', text: ' ' }] : [bOpTok])
          .concat(exprToTokens(expr.right, false));
        if (wrap) {
          return [{ type: 'punct', text: '(' }].concat(inner).concat([{ type: 'punct', text: ')' }]);
        }
        return inner;
      }
      case 'cmp': {
        var cOpTok = expr.opSlot === 'blank'
          ? { type: 'slot', text: ' ??? ' }
          : (expr.opSlot === 'filled' ? { type: 'slot-filled', text: expr.op } : { type: 'op', text: ' ' + expr.op + ' ' });
        return exprToTokens(expr.left, false)
          .concat(expr.opSlot === 'filled' ? [{ type: 'space', text: ' ' }, cOpTok, { type: 'space', text: ' ' }] : [cOpTok])
          .concat(exprToTokens(expr.right, false));
      }
      case 'logic': {
        var lOpTok = expr.opSlot === 'blank'
          ? { type: 'slot', text: ' ??? ' }
          : (expr.opSlot === 'filled' ? { type: 'slot-filled', text: expr.op } : { type: 'kw', text: ' ' + expr.op + ' ' });
        return exprToTokens(expr.left, false)
          .concat(expr.opSlot === 'filled' ? [{ type: 'space', text: ' ' }, lOpTok, { type: 'space', text: ' ' }] : [lOpTok])
          .concat(exprToTokens(expr.right, false));
      }
      default:
        return [];
    }
  }

  function tokensToText(indentSpaces, tokens) {
    var pad = repeatStr(' ', indentSpaces);
    var text = '';
    for (var i = 0; i < tokens.length; i++) text += tokens[i].text;
    return pad + text;
  }

  function buildLines(program) {
    var lines = [];
    var lineMap = {};

    function addLine(path, indent, tokens) {
      var lineNum = lines.length + 1;
      lineMap[path] = lineNum;
      lines.push({
        lineNum: lineNum,
        indent: indent,
        tokens: tokens,
        rawText: tokensToText(indent, tokens)
      });
    }

    function walkBlock(stmts, indent, prefix) {
      stmts.forEach(function (stmt, idx) {
        var path = prefix + '.' + idx;
        if (stmt.type === 'assign') {
          var aToks = [{ type: 'var', text: stmt.target }, { type: 'op', text: ' = ' }]
            .concat(exprToTokens(stmt.expr, false));
          addLine(path, indent, aToks);
        } else if (stmt.type === 'print') {
          var pToks = [{ type: 'fn', text: 'print' }, { type: 'punct', text: '(' }];
          if (stmt.expr) {
            var needsRightParen = stmt.expr.kind === 'binop' && stmt.expr.op === '*' ? false : false;
            pToks = pToks.concat(exprToTokens(stmt.expr, needsRightParen));
            if (stmt.end === '') {
              pToks.push({ type: 'punct', text: ', ' });
              pToks.push({ type: 'param', text: 'end' });
              pToks.push({ type: 'op', text: '=' });
              pToks.push({ type: 'str', text: '""' });
            }
          }
          pToks.push({ type: 'punct', text: ')' });
          addLine(path, indent, pToks);
        } else if (stmt.type === 'if_else') {
          stmt.branches.forEach(function (br, bi) {
            var bPath = path + '.b' + bi;
            if (bi === 0) {
              var ifToks = [{ type: 'kw', text: 'if' }, { type: 'space', text: ' ' }]
                .concat(exprToTokens(br.cond, false))
                .concat([{ type: 'punct', text: ':' }]);
              addLine(bPath, indent, ifToks);
            } else if (br.cond) {
              var elifToks = [{ type: 'kw', text: 'elif' }, { type: 'space', text: ' ' }]
                .concat(exprToTokens(br.cond, false))
                .concat([{ type: 'punct', text: ':' }]);
              addLine(bPath, indent, elifToks);
            } else {
              addLine(bPath, indent, [{ type: 'kw', text: 'else' }, { type: 'punct', text: ':' }]);
            }
            walkBlock(br.body, indent + 4, bPath);
          });
        } else if (stmt.type === 'for_range') {
          var rToks = [
            { type: 'kw', text: 'for' },
            { type: 'space', text: ' ' },
            { type: 'var', text: stmt.var },
            { type: 'space', text: ' ' },
            { type: 'kw', text: 'in' },
            { type: 'space', text: ' ' },
            { type: 'fn', text: 'range' },
            { type: 'punct', text: '(' }
          ];
          stmt.argsExpr.forEach(function (ae, ai) {
            if (ai > 0) rToks.push({ type: 'punct', text: ', ' });
            rToks = rToks.concat(exprToTokens(ae, false));
          });
          rToks.push({ type: 'punct', text: '):' });
          addLine(path, indent, rToks);
          walkBlock(stmt.body, indent + 4, path);
        } else if (stmt.type === 'for_list') {
          var lToks = [
            { type: 'kw', text: 'for' },
            { type: 'space', text: ' ' },
            { type: 'var', text: stmt.var },
            { type: 'space', text: ' ' },
            { type: 'kw', text: 'in' },
            { type: 'space', text: ' ' },
            { type: 'var', text: stmt.listVar },
            { type: 'punct', text: ':' }
          ];
          addLine(path, indent, lToks);
          walkBlock(stmt.body, indent + 4, path);
        }
      });
    }

    walkBlock(program, 0, 'root');
    return { lines: lines, lineMap: lineMap };
  }

  function simulate(program) {
    var built = buildLines(program);
    var lines = built.lines;
    var lineMap = built.lineMap;
    var env = {};
    var steps = [];
    var output = '';
    var stepRuns = 0;
    var innerLoopRuns = 0;
    var outerLoopRuns = 0;
    var symbolsSoFar = 0;
    var hasLoop = false;

    function pushStep(obj) {
      obj.stepIndex = steps.length;
      steps.push(obj);
    }

    function execBlock(stmts, prefix, loopDepth) {
      for (var idx = 0; idx < stmts.length; idx++) {
        var stmt = stmts[idx];
        var path = prefix + '.' + idx;
        var ln = lineMap[path];

        if (stmt.type === 'assign') {
          var val = evalExpr(stmt.expr, env);
          env[stmt.target] = Array.isArray(val) ? val.slice() : val;
          stepRuns += 1;
          pushStep({
            lineNum: ln,
            type: 'assign',
            vars: snapshotEnv(env),
            outputDelta: '',
            outputSoFar: output,
            iterationsSoFar: hasLoop ? innerLoopRuns : stepRuns,
            symbolsSoFar: symbolsSoFar,
            message: stmt.target + ' becomes ' + pythonValueStr(env[stmt.target])
          });
        } else if (stmt.type === 'print') {
          var printed = stmt.expr ? pythonValueStr(evalExpr(stmt.expr, env)) : '';
          var delta = printed + (stmt.end === '' ? '' : '\n');
          output += delta;
          symbolsSoFar += countSymbolsInText(printed);
          stepRuns += 1;
          if (loopDepth > 0) innerLoopRuns += 1;

          var msg = stmt.expr
            ? 'Print "' + printed + '"' + (stmt.end === '' ? ' (same line, end="")' : ' + new line')
            : 'print() starts a new line';

          pushStep({
            lineNum: ln,
            type: 'print_body',
            vars: snapshotEnv(env),
            outputDelta: delta,
            outputSoFar: output,
            iterationsSoFar: hasLoop ? innerLoopRuns : stepRuns,
            symbolsSoFar: symbolsSoFar,
            message: msg
          });
        } else if (stmt.type === 'if_else') {
          var matched = false;
          for (var bi = 0; bi < stmt.branches.length; bi++) {
            var br = stmt.branches[bi];
            var bPath = path + '.b' + bi;
            var bLn = lineMap[bPath];
            if (br.cond) {
              var ok = Boolean(evalExpr(br.cond, env));
              stepRuns += 1;
              pushStep({
                lineNum: bLn,
                type: 'branch_check',
                branchResult: ok ? 'true' : 'false',
                vars: snapshotEnv(env),
                outputDelta: '',
                outputSoFar: output,
                iterationsSoFar: hasLoop ? innerLoopRuns : stepRuns,
                symbolsSoFar: symbolsSoFar,
                message: (bi === 0 ? 'Check if: ' : 'Check elif: ') + (ok ? 'True! Enter this block.' : 'False — skip.')
              });
              if (ok) {
                matched = true;
                execBlock(br.body, bPath, loopDepth);
                break;
              }
            } else if (!matched) {
              stepRuns += 1;
              pushStep({
                lineNum: bLn,
                type: 'branch_else',
                branchResult: 'true',
                vars: snapshotEnv(env),
                outputDelta: '',
                outputSoFar: output,
                iterationsSoFar: hasLoop ? innerLoopRuns : stepRuns,
                symbolsSoFar: symbolsSoFar,
                message: 'Previous checks were False -> enter else block!'
              });
              execBlock(br.body, bPath, loopDepth);
            }
          }
        } else if (stmt.type === 'for_range') {
          hasLoop = true;
          var argNums = stmt.argsExpr.map(function (ae) { return evalExpr(ae, env); });
          var bounds = getRangeBounds(argNums);
          var vals = rangeValues(argNums);
          if (loopDepth === 0) outerLoopRuns = vals.length;

          for (var vi = 0; vi < vals.length; vi++) {
            env[stmt.var] = vals[vi];
            pushStep({
              lineNum: ln,
              type: 'loop_enter',
              vars: snapshotEnv(env),
              outputDelta: '',
              outputSoFar: output,
              iterationsSoFar: innerLoopRuns,
              symbolsSoFar: symbolsSoFar,
              message: stmt.var + ' = ' + vals[vi] + ' (inside range, stop=' + bounds.stop + ')'
            });
            execBlock(stmt.body, path, loopDepth + 1);
          }

          delete env[stmt.var];
          pushStep({
            lineNum: ln,
            type: 'loop_exit',
            vars: snapshotEnv(env),
            outputDelta: '',
            outputSoFar: output,
            iterationsSoFar: innerLoopRuns,
            symbolsSoFar: symbolsSoFar,
            message: 'Loop for "' + stmt.var + '" finished!'
          });
        } else if (stmt.type === 'for_list') {
          hasLoop = true;
          var listVal = env[stmt.listVar] || [];
          if (loopDepth === 0) outerLoopRuns = listVal.length;
          for (var li = 0; li < listVal.length; li++) {
            env[stmt.var] = listVal[li];
            pushStep({
              lineNum: ln,
              type: 'loop_enter',
              vars: snapshotEnv(env),
              outputDelta: '',
              outputSoFar: output,
              iterationsSoFar: innerLoopRuns,
              symbolsSoFar: symbolsSoFar,
              message: stmt.var + ' = ' + pythonValueStr(listVal[li]) + ' (item #' + (li + 1) + ' in ' + stmt.listVar + ')'
            });
            execBlock(stmt.body, path, loopDepth + 1);
          }
          delete env[stmt.var];
          pushStep({
            lineNum: ln,
            type: 'loop_exit',
            vars: snapshotEnv(env),
            outputDelta: '',
            outputSoFar: output,
            iterationsSoFar: innerLoopRuns,
            symbolsSoFar: symbolsSoFar,
            message: 'Finished looping over ' + stmt.listVar + '!'
          });
        }
      }
    }

    execBlock(program, 'root', 0);

    var visibleOutput = output.endsWith('\n') ? output.slice(0, -1) : output;
    var totalLines = output === '' ? 0 : visibleOutput.split('\n').length;

    return {
      program: cloneData(program),
      lines: lines,
      codeText: lines.map(function (l) { return l.rawText; }).join('\n'),
      steps: steps,
      finalVars: snapshotEnv(env),
      outerRuns: outerLoopRuns,
      bodyRuns: hasLoop ? innerLoopRuns : stepRuns,
      totalSymbols: symbolsSoFar,
      totalLines: totalLines,
      output: output,
      visibleOutput: visibleOutput
    };
  }

  global.LoopLadder = global.LoopLadder || {};
  global.LoopLadder.Simulator = {
    SYMBOLS: SYMBOLS,
    CHAR_TO_SYM: CHAR_TO_SYM,
    getSymbolById: getSymbolById,
    cloneData: cloneData,
    pythonValueStr: pythonValueStr,
    rangeValues: rangeValues,
    getRangeBounds: getRangeBounds,
    buildLines: buildLines,
    simulate: simulate
  };
})(window);