(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var Sim = global.LoopLadder.Simulator;
  var CHAR_TO_SYM = Sim.CHAR_TO_SYM;

  var BADGE_INFO = [
    { id: 'first_climb', name: 'First Leap', icon: '🪜', desc: 'Complete your first coding stage' },
    { id: 'var_wizard', name: 'Variable Wizard', icon: '📦', desc: 'Pass Level 2 (Variables)' },
    { id: 'branch_boss', name: 'Logic Explorer', icon: '🚦', desc: 'Pass Level 6 (if / elif / else)' },
    { id: 'loop_ranger', name: 'Loop Ranger', icon: '🧭', desc: 'Pass Level 8 (range() & Steps)' },
    { id: 'speedy_coder', name: 'Speedy Coder', icon: '⚡', desc: 'Earn 5 speed bonuses' },
    { id: 'no_hint_hero', name: 'No-Hint Hero', icon: '🌟', desc: 'Pass any level with 0 hints' }
  ];

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, String(attrs[k]));
      });
    }
    return node;
  }

  function createSymbolSVG(idOrChar, size) {
    var sym = CHAR_TO_SYM[idOrChar] || Sim.getSymbolById(idOrChar);
    var px = size || 14;
    var svg = svgEl('svg', {
      width: px,
      height: px,
      viewBox: '0 0 24 24',
      class: 'sym-svg',
      'aria-label': sym.name,
      role: 'img'
    });

    if (sym.id === 'star') {
      svg.appendChild(svgEl('polygon', {
        points: '12,2 15,8.8 22.2,9.5 16.8,14.3 18.4,21.5 12,17.7 5.6,21.5 7.2,14.3 1.8,9.5 9,8.8',
        fill: sym.color
      }));
    } else if (sym.id === 'heart') {
      svg.appendChild(svgEl('path', {
        d: 'M12 21s-7.5-4.7-9.6-9.2C0.8 8.3 2.8 4.2 6.7 4.2c2.2 0 4 1.2 5.3 3.1 1.3-1.9 3.1-3.1 5.3-3.1 3.9 0 5.9 4.1 4.3 7.6C19.5 16.3 12 21 12 21z',
        fill: sym.color
      }));
    } else if (sym.id === 'diamond') {
      svg.appendChild(svgEl('polygon', { points: '12,2 21,12 12,22 3,12', fill: sym.color }));
    } else if (sym.id === 'circle') {
      svg.appendChild(svgEl('circle', { cx: 12, cy: 12, r: 9, fill: sym.color }));
    } else if (sym.id === 'triangle') {
      svg.appendChild(svgEl('polygon', { points: '12,3 22,20 2,20', fill: sym.color }));
    } else if (sym.id === 'smile') {
      svg.appendChild(svgEl('circle', { cx: 12, cy: 12, r: 9.5, fill: sym.color }));
      svg.appendChild(svgEl('circle', { cx: 8.8, cy: 10, r: 1.4, fill: '#0f172a' }));
      svg.appendChild(svgEl('circle', { cx: 15.2, cy: 10, r: 1.4, fill: '#0f172a' }));
      svg.appendChild(svgEl('path', {
        d: 'M8 14.2c1.1 2 2.5 2.8 4 2.8s2.9-.8 4-2.8',
        fill: 'none', stroke: '#0f172a', 'stroke-width': 2, 'stroke-linecap': 'round'
      }));
    } else if (sym.id === 'flower') {
      [0, 60, 120, 180, 240, 300].forEach(function (deg) {
        var rad = (deg * Math.PI) / 180;
        svg.appendChild(svgEl('circle', {
          cx: (12 + Math.cos(rad) * 5.2).toFixed(2),
          cy: (12 + Math.sin(rad) * 5.2).toFixed(2),
          r: 4.1,
          fill: sym.color
        }));
      });
      svg.appendChild(svgEl('circle', { cx: 12, cy: 12, r: 3.4, fill: '#fde047' }));
    } else {
      svg.appendChild(svgEl('rect', { x: 3.5, y: 3.5, width: 17, height: 17, rx: 3, fill: sym.color }));
    }
    return svg;
  }

  function renderOutputLines(container, text, symbolSize, placeholder, expectedRows) {
    container.innerHTML = '';
    if (!text) {
      if (placeholder) {
        container.appendChild(el('span', 'output-placeholder', placeholder));
      }
      return;
    }

    var trimmed = text.endsWith('\n') ? text.slice(0, -1) : text;
    if (trimmed === '' && text.length > 0) {
      for (var e = 0; e < text.length; e++) {
        container.appendChild(el('div', 'output-line', '↵'));
      }
      return;
    }

    var rows = trimmed.split('\n');
    var baseSize = symbolSize || 14;
    var maxLen = 0;
    for (var r = 0; r < rows.length; r++) {
      if (rows[r].length > maxLen) maxLen = rows[r].length;
    }
    var effectiveSize = baseSize;
    if (maxLen > 10) {
      effectiveSize = Math.max(8, Math.min(effectiveSize, Math.floor(155 / maxLen)));
    }
    var rowCount = Math.max(rows.length, expectedRows || 0);
    if (rowCount >= 7) effectiveSize = Math.min(effectiveSize, 9);
    else if (rowCount >= 5) effectiveSize = Math.min(effectiveSize, 10);

    rows.forEach(function (rowStr) {
      var rowEl = el('div', 'output-line');
      rowEl.style.minHeight = effectiveSize + 'px';
      if (rowStr.length === 0) {
        rowEl.textContent = ' ';
      } else {
        for (var i = 0; i < rowStr.length; i++) {
          var ch = rowStr[i];
          if (CHAR_TO_SYM[ch]) {
            rowEl.appendChild(createSymbolSVG(ch, effectiveSize));
          } else {
            rowEl.appendChild(document.createTextNode(ch));
          }
        }
      }
      container.appendChild(rowEl);
    });
  }

  function renderCodeLines(container, lines, activeLineNum, compact) {
    container.innerHTML = '';
    lines.forEach(function (line) {
      var isActive = activeLineNum === line.lineNum;
      var row = el('div', 'code-line' + (isActive ? ' active-line' : ''));

      if (!compact) {
        row.appendChild(el('span', 'line-arrow', isActive ? '▶' : ''));
        row.appendChild(el('span', 'line-num', String(line.lineNum)));
      }

      if (line.indent > 0) {
        var indentText = '';
        for (var s = 0; s < line.indent; s++) indentText += ' ';
        row.appendChild(el('span', 'tok-space', indentText));
      }

      line.tokens.forEach(function (tok) {
        if (tok.type === 'sym') {
          var symWrap = el('span', 'tok-sym');
          symWrap.appendChild(createSymbolSVG(tok.symbolId || tok.text, compact ? 13 : 15));
          row.appendChild(symWrap);
        } else if (tok.type === 'slot') {
          row.appendChild(el('span', 'tok-slot', tok.text));
        } else if (tok.type === 'slot-filled') {
          row.appendChild(el('span', 'tok-slot-filled', tok.text));
        } else {
          row.appendChild(el('span', 'tok-' + tok.type, tok.text));
        }
      });

      container.appendChild(row);
    });
  }

  var charCounter = 0;

  /**
   * Cute 3D Bear-Cub Hero matching the attached Intelli reference:
   * navy hood/suit, glowing golden halo bear ears, white & navy cap,
   * cream face with glossy eyes & smile, glowing golden "360" chest core,
   * welcoming open hand, hand on hip, orange/navy sneakers & gold sparkles.
   */
  function createClimberSVG(scale) {
    charCounter += 1;
    var p = 'hero_' + charCounter + '_';
    var svg = svgEl('svg', { viewBox: '-44 -76 88 94', width: 64 * (scale || 1), height: 70 * (scale || 1), class: 'climber-svg' });

    var defs = svgEl('defs');

    function addRad(id, cx, cy, stops) {
      var g = svgEl('radialGradient', { id: p + id, cx: cx, cy: cy, r: '65%' });
      stops.forEach(function (s) { g.appendChild(svgEl('stop', { offset: s[0], 'stop-color': s[1] })); });
      defs.appendChild(g);
    }
    function addLin(id, x1, y1, x2, y2, stops) {
      var g = svgEl('linearGradient', { id: p + id, x1: x1, y1: y1, x2: x2, y2: y2 });
      stops.forEach(function (s) { g.appendChild(svgEl('stop', { offset: s[0], 'stop-color': s[1] })); });
      defs.appendChild(g);
    }

    addRad('navy', '36%', '26%', [['0%', '#1e429f'], ['60%', '#0f2766'], ['100%', '#07153b']]);
    addRad('fur', '44%', '36%', [['0%', '#ffffff'], ['72%', '#f8fafc'], ['100%', '#cbd5e1']]);
    addRad('coreGlow', '50%', '50%', [['0%', '#ffffff'], ['45%', '#fef08a'], ['82%', '#f59e0b'], ['100%', '#b45309']]);
    addRad('earGlow', '50%', '50%', [['0%', '#78350f'], ['55%', '#d97706'], ['86%', '#fde047'], ['100%', '#f59e0b']]);
    addLin('capWhite', '0%', '0%', '0%', '100%', [['0%', '#ffffff'], ['100%', '#dbeafe']]);
    addLin('shoe', '0%', '0%', '0%', '100%', [['0%', '#fb923c'], ['65%', '#ea580c'], ['100%', '#9a3412']]);
    svg.appendChild(defs);

    // Contact shadow
    svg.appendChild(svgEl('ellipse', { cx: 0, cy: 13.5, rx: 19, ry: 4.4, fill: 'rgba(15, 23, 42, 0.34)' }));

    // Golden 4-point sparkles beside hero
    svg.appendChild(svgEl('path', { d: 'M-33 -37 L-31.5 -32.5 L-27 -31 L-31.5 -29.5 L-33 -25 L-34.5 -29.5 L-39 -31 L-34.5 -32.5 Z', fill: '#f59e0b' }));
    svg.appendChild(svgEl('path', { d: 'M28 -22 L29.2 -18.5 L32.8 -17.3 L29.2 -16.1 L28 -12.6 L26.8 -16.1 L23.2 -17.3 L26.8 -18.5 Z', fill: '#fbbf24' }));

    // Sporty orange, navy & white sneakers
    svg.appendChild(svgEl('rect', { x: -11.5, y: -2, width: 9, height: 11, rx: 4, fill: 'url(#' + p + 'navy)' }));
    svg.appendChild(svgEl('rect', { x: 2.5, y: -2, width: 9, height: 11, rx: 4, fill: 'url(#' + p + 'navy)' }));
    [-8, 8].forEach(function (sx) {
      svg.appendChild(svgEl('ellipse', { cx: sx, cy: 10.2, rx: 8.6, ry: 4.2, fill: '#f8fafc', stroke: '#64748b', 'stroke-width': 0.9 }));
      svg.appendChild(svgEl('path', {
        d: 'M' + (sx - 7) + ' 9.5 Q' + sx + ' 2.5 ' + (sx + 7) + ' 9.5 Z',
        fill: 'url(#' + p + 'shoe)', stroke: '#7c2d12', 'stroke-width': 0.9
      }));
      svg.appendChild(svgEl('rect', { x: sx - 3.5, y: 5.8, width: 7, height: 2.6, rx: 1, fill: '#0f2766' }));
      svg.appendChild(svgEl('line', { x1: sx - 2.2, y1: 6.2, x2: sx + 2.2, y2: 7.5, stroke: '#ffffff', 'stroke-width': 1.1, 'stroke-linecap': 'round' }));
      svg.appendChild(svgEl('line', { x1: sx + 2.2, y1: 6.2, x2: sx - 2.2, y2: 7.5, stroke: '#ffffff', 'stroke-width': 1.1, 'stroke-linecap': 'round' }));
    });

    // Navy suit body + arms (screen-left welcoming open hand, screen-right hand on hip)
    svg.appendChild(svgEl('path', { d: 'M-11 -19 L-23 -13', fill: 'none', stroke: 'url(#' + p + 'navy)', 'stroke-width': 7.5, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { cx: -21, cy: -14, r: 4.2, fill: '#f97316' }));
    // Welcoming white open glove
    svg.appendChild(svgEl('circle', { cx: -27, cy: -15.5, r: 5.2, fill: 'url(#' + p + 'fur)', stroke: '#94a3b8', 'stroke-width': 1 }));
    svg.appendChild(svgEl('ellipse', { cx: -25.5, cy: -21.2, rx: 1.7, ry: 3.1, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 0.7 }));
    svg.appendChild(svgEl('ellipse', { cx: -31.8, cy: -17.5, rx: 2.7, ry: 1.5, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 0.7 }));
    svg.appendChild(svgEl('ellipse', { cx: -32.2, cy: -14.2, rx: 2.7, ry: 1.5, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 0.7 }));
    svg.appendChild(svgEl('ellipse', { cx: -30.5, cy: -11.2, rx: 2.3, ry: 1.4, fill: '#ffffff', stroke: '#cbd5e1', 'stroke-width': 0.7 }));

    // Right arm resting on hip
    svg.appendChild(svgEl('path', { d: 'M11 -19 Q21 -14 14 -6', fill: 'none', stroke: 'url(#' + p + 'navy)', 'stroke-width': 7.5, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { cx: 16, cy: -9, r: 4, fill: '#f97316' }));
    svg.appendChild(svgEl('circle', { cx: 13.5, cy: -6, r: 4.6, fill: 'url(#' + p + 'fur)', stroke: '#94a3b8', 'stroke-width': 1 }));

    // Torso
    svg.appendChild(svgEl('rect', { x: -13.5, y: -26, width: 27, height: 26, rx: 11, fill: 'url(#' + p + 'navy)', stroke: '#07153b', 'stroke-width': 1 }));

    // Iconic Glowing Golden Chest Core ("360")
    svg.appendChild(svgEl('line', { x1: -9, y1: -25, x2: -6, y2: -17, stroke: '#1e293b', 'stroke-width': 2.2 }));
    svg.appendChild(svgEl('line', { x1: 9, y1: -25, x2: 6, y2: -17, stroke: '#1e293b', 'stroke-width': 2.2 }));
    svg.appendChild(svgEl('circle', { cx: 0, cy: -12, r: 9.2, fill: 'rgba(251, 191, 36, 0.35)' }));
    svg.appendChild(svgEl('circle', { cx: 0, cy: -12, r: 8, fill: 'url(#' + p + 'coreGlow)', stroke: '#b45309', 'stroke-width': 1.1 }));
    svg.appendChild(svgEl('circle', { cx: 0, cy: -12, r: 5.7, fill: '#fffbeb', stroke: '#f59e0b', 'stroke-width': 1 }));
    var badgeTxt = svgEl('text', {
      x: 0, y: -10.1, 'text-anchor': 'middle',
      'font-family': 'system-ui, sans-serif', 'font-weight': '900', 'font-size': '5.8',
      fill: '#0f2766'
    });
    badgeTxt.textContent = '360';
    svg.appendChild(badgeTxt);

    // Round Bear Ears with Glowing Golden Halo Rings
    [-18.5, 18.5].forEach(function (ex) {
      svg.appendChild(svgEl('circle', { cx: ex, cy: -58, r: 9.2, fill: 'url(#' + p + 'navy)', stroke: '#07153b', 'stroke-width': 1 }));
      svg.appendChild(svgEl('circle', { cx: ex, cy: -58, r: 6.2, fill: 'url(#' + p + 'earGlow)', stroke: '#fef08a', 'stroke-width': 1.8 }));
      svg.appendChild(svgEl('circle', { cx: ex, cy: -58, r: 3.1, fill: '#78350f', opacity: '0.65' }));
    });

    // Navy Head Hood
    svg.appendChild(svgEl('ellipse', { cx: 0, cy: -42.5, rx: 20.5, ry: 18, fill: 'url(#' + p + 'navy)', stroke: '#07153b', 'stroke-width': 1 }));

    // Cream-White Bear Face Mask
    svg.appendChild(svgEl('path', {
      d: 'M 0 -51.5 C 8 -53.5 15 -47.5 15 -39.5 C 15 -31 8.5 -26 0 -26 C -8.5 -26 -15 -31 -15 -39.5 C -15 -47.5 -8 -53.5 0 -51.5 Z',
      fill: 'url(#' + p + 'fur)'
    }));

    // White & Navy Baseball Cap sitting cleanly between glowing ears
    svg.appendChild(svgEl('path', {
      d: 'M -13.5 -52 C -12.5 -65.5 12.5 -65.5 13.5 -52 Z',
      fill: 'url(#' + p + 'capWhite)', stroke: '#cbd5e1', 'stroke-width': 0.9
    }));
    var capTxt = svgEl('text', {
      x: 0, y: -55.8, 'text-anchor': 'middle',
      'font-family': 'system-ui, sans-serif', 'font-weight': '900', 'font-size': '5.4',
      fill: '#0f2766'
    });
    capTxt.textContent = '360';
    svg.appendChild(capTxt);
    // Curved Navy Cap Brim
    svg.appendChild(svgEl('path', {
      d: 'M -16 -50.5 Q 0 -57 16 -50.5 Q 0 -48 -16 -50.5 Z',
      fill: '#173b82', stroke: '#07153b', 'stroke-width': 0.9
    }));

    // Cute Eyebrows, Rosy Cheeks, Glossy Eyes, Nose & Happy Smile
    svg.appendChild(svgEl('path', { d: 'M-9 -45.5 Q-6 -47.5 -3 -45.5', fill: 'none', stroke: '#0f2766', 'stroke-width': 1.7, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { d: 'M3 -45.5 Q6 -47.5 9 -45.5', fill: 'none', stroke: '#0f2766', 'stroke-width': 1.7, 'stroke-linecap': 'round' }));

    svg.appendChild(svgEl('ellipse', { cx: -6.2, cy: -39.5, rx: 3.3, ry: 4.1, fill: '#020617', stroke: '#1d4ed8', 'stroke-width': 0.8 }));
    svg.appendChild(svgEl('ellipse', { cx: 6.2, cy: -39.5, rx: 3.3, ry: 4.1, fill: '#020617', stroke: '#1d4ed8', 'stroke-width': 0.8 }));
    svg.appendChild(svgEl('circle', { cx: -7.1, cy: -41, r: 1.4, fill: '#ffffff' }));
    svg.appendChild(svgEl('circle', { cx: 5.3, cy: -41, r: 1.4, fill: '#ffffff' }));
    svg.appendChild(svgEl('circle', { cx: -5.2, cy: -38.2, r: 0.65, fill: '#7dd3fc' }));
    svg.appendChild(svgEl('circle', { cx: 7.2, cy: -38.2, r: 0.65, fill: '#7dd3fc' }));

    // Rosy cheek blushes
    svg.appendChild(svgEl('ellipse', { cx: -11, cy: -35.5, rx: 2.5, ry: 1.5, fill: '#fda4af', opacity: '0.65' }));
    svg.appendChild(svgEl('ellipse', { cx: 11, cy: -35.5, rx: 2.5, ry: 1.5, fill: '#fda4af', opacity: '0.65' }));

    // Cute dark bear nose + happy open smile with pink tongue
    svg.appendChild(svgEl('ellipse', { cx: 0, cy: -35, rx: 2.6, ry: 1.8, fill: '#020617' }));
    svg.appendChild(svgEl('ellipse', { cx: -0.7, cy: -35.6, rx: 0.9, ry: 0.5, fill: '#e2e8f0', opacity: '0.75' }));
    svg.appendChild(svgEl('path', { d: 'M-4 -31.8 Q0 -27 4 -31.8 Z', fill: '#7f1d1d', stroke: '#0f172a', 'stroke-width': 0.6 }));
    svg.appendChild(svgEl('ellipse', { cx: 0, cy: -29.2, rx: 2.3, ry: 1.2, fill: '#fb7185' }));

    return svg;
  }

  var cloudCounter = 0;

  /**
   * Builds a sculpted, multi-layered cumulus cloud SVG with sunlit top domes
   * and shaded underside rather than basic circles/capsules.
   */
  function createRealisticCloudSVG(width, height, variant, tint) {
    cloudCounter += 1;
    var gid = 'cloudGrad_' + cloudCounter;
    var sgid = 'cloudShadow_' + cloudCounter;
    var isDusk = tint === 'dusk';
    var topCol = isDusk ? '#fde68a' : '#ffffff';
    var midCol = isDusk ? '#fda4af' : '#f1f5f9';
    var botCol = isDusk ? '#93c5fd' : '#cbd5e1';

    var svg = svgEl('svg', {
      viewBox: '0 0 220 110',
      width: width || 150,
      height: height || 75,
      class: 'real-cloud-svg',
      'aria-hidden': 'true'
    });

    var defs = svgEl('defs');
    var grad = svgEl('linearGradient', { id: gid, x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': topCol, 'stop-opacity': '0.98' }));
    grad.appendChild(svgEl('stop', { offset: '62%', 'stop-color': midCol, 'stop-opacity': '0.95' }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': botCol, 'stop-opacity': '0.88' }));
    defs.appendChild(grad);

    var sgrad = svgEl('linearGradient', { id: sgid, x1: '0', y1: '0', x2: '0', y2: '1' });
    sgrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': topCol, 'stop-opacity': '0.58' }));
    sgrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': botCol, 'stop-opacity': '0.35' }));
    defs.appendChild(sgrad);
    svg.appendChild(defs);

    if (variant % 2 === 0) {
      // Wide billowing cumulus with back puff depth + sculpted upper crest
      svg.appendChild(svgEl('path', {
        d: 'M32 82 C16 82 10 68 20 57 C25 41 44 35 58 43 C68 20 98 14 120 28 C135 16 164 20 172 42 C188 41 202 53 198 68 C206 76 196 84 182 84 Z',
        fill: 'url(#' + sgid + ')'
      }));
      svg.appendChild(svgEl('path', {
        d: 'M26 88 C12 88 6 74 17 63 C22 48 40 44 54 51 C64 27 94 21 116 34 C132 22 158 28 166 49 C184 47 200 59 197 74 C205 82 195 88 180 88 Z',
        fill: 'url(#' + gid + ')'
      }));
      svg.appendChild(svgEl('path', {
        d: 'M62 49 C74 30 98 26 115 38 C131 28 153 33 160 51',
        fill: 'none',
        stroke: topCol,
        'stroke-width': '3.5',
        'stroke-linecap': 'round',
        opacity: '0.8'
      }));
    } else {
      // Towering asymmetric cumulus puff
      svg.appendChild(svgEl('path', {
        d: 'M36 84 C20 84 16 69 27 59 C34 45 52 42 66 48 C78 24 114 18 134 36 C152 29 175 40 177 58 C191 59 200 71 193 82 C190 86 182 86 172 86 Z',
        fill: 'url(#' + sgid + ')'
      }));
      svg.appendChild(svgEl('path', {
        d: 'M30 90 C16 90 12 75 24 65 C30 51 48 48 62 54 C74 30 109 24 129 41 C148 35 170 46 172 64 C188 65 196 76 190 86 C186 90 178 90 168 90 Z',
        fill: 'url(#' + gid + ')'
      }));
      svg.appendChild(svgEl('path', {
        d: 'M68 51 C80 34 106 30 124 44 C140 39 158 46 164 60',
        fill: 'none',
        stroke: topCol,
        'stroke-width': '3.2',
        'stroke-linecap': 'round',
        opacity: '0.78'
      }));
    }
    return svg;
  }

  function createCoverHexGemSVG(symId, topCol, botCol, borderCol) {
    var svg = svgEl('svg', { viewBox: '0 0 60 66', width: 52, height: 56, class: 'cover-hex-svg', 'aria-hidden': 'true' });
    charCounter += 1;
    var gid = 'hexG_' + charCounter;
    var defs = svgEl('defs');
    var grad = svgEl('linearGradient', { id: gid, x1: '0', y1: '0', x2: '0', y2: '1' });
    grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': topCol }));
    grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': botCol }));
    defs.appendChild(grad);
    svg.appendChild(defs);

    svg.appendChild(svgEl('polygon', {
      points: '30,2 56,17 56,49 30,64 4,49 4,17',
      fill: 'url(#' + gid + ')',
      stroke: borderCol,
      'stroke-width': '3',
      'stroke-linejoin': 'round'
    }));
    svg.appendChild(svgEl('polygon', {
      points: '30,8 50,20 50,46 30,58 10,46 10,20',
      fill: 'none',
      stroke: 'rgba(255,255,255,0.45)',
      'stroke-width': '1.6',
      'stroke-linejoin': 'round'
    }));
    var iconWrap = svgEl('g', { transform: 'translate(16 19)' });
    var symNode = createSymbolSVG(symId, 28);
    // Tint inner icon bright white/soft-gold for crisp contrast inside colored hex
    iconWrap.appendChild(symNode);
    svg.appendChild(iconWrap);
    return svg;
  }

  function appendSkyMoonAndPlanetDefs(defs, prefix) {
    var moonHalo = svgEl('radialGradient', { id: prefix + 'MoonHalo', cx: '50%', cy: '50%', r: '50%' });
    moonHalo.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef08a', 'stop-opacity': '0.58' }));
    moonHalo.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#fef08a', 'stop-opacity': '0' }));
    defs.appendChild(moonHalo);

    var moonSphere = svgEl('radialGradient', { id: prefix + 'Moon3D', cx: '32%', cy: '28%', r: '68%' });
    moonSphere.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fffbeb' }));
    moonSphere.appendChild(svgEl('stop', { offset: '48%', 'stop-color': '#fef08a' }));
    moonSphere.appendChild(svgEl('stop', { offset: '84%', 'stop-color': '#eab308' }));
    moonSphere.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#92400e' }));
    defs.appendChild(moonSphere);

    var planetHalo = svgEl('radialGradient', { id: prefix + 'PlanetHalo', cx: '50%', cy: '50%', r: '50%' });
    planetHalo.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#38bdf8', 'stop-opacity': '0.45' }));
    planetHalo.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#38bdf8', 'stop-opacity': '0' }));
    defs.appendChild(planetHalo);

    var planetSphere = svgEl('radialGradient', { id: prefix + 'Planet3D', cx: '32%', cy: '28%', r: '70%' });
    planetSphere.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#bae6fd' }));
    planetSphere.appendChild(svgEl('stop', { offset: '36%', 'stop-color': '#38bdf8' }));
    planetSphere.appendChild(svgEl('stop', { offset: '78%', 'stop-color': '#0284c7' }));
    planetSphere.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#1e1b4b' }));
    defs.appendChild(planetSphere);

    var planetClip = svgEl('clipPath', { id: prefix + 'PlanetClip' });
    planetClip.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 44 }));
    defs.appendChild(planetClip);
  }

  function appendTwilightStars(svg, starDots, flares) {
    starDots.forEach(function (p, i) {
      svg.appendChild(svgEl('circle', { cx: p[0], cy: p[1], r: i % 3 === 0 ? 2.6 : 1.7, fill: '#fef9c3', opacity: '0.88' }));
    });
    flares.forEach(function (sp) {
      var sx = sp[0], sy = sp[1];
      svg.appendChild(svgEl('path', {
        d: 'M' + sx + ' ' + (sy - 7) + ' L' + (sx + 2) + ' ' + (sy - 2) + ' L' + (sx + 7) + ' ' + sy +
           ' L' + (sx + 2) + ' ' + (sy + 2) + ' L' + sx + ' ' + (sy + 7) + ' L' + (sx - 2) + ' ' + (sy + 2) +
           ' L' + (sx - 7) + ' ' + sy + ' L' + (sx - 2) + ' ' + (sy - 2) + ' Z',
        fill: '#fef08a', opacity: '0.85'
      }));
    });
  }

  function append3DMoon(svg, prefix, cx, cy, scale) {
    var moonG = svgEl('g', { transform: 'translate(' + cx + ' ' + cy + ') scale(' + (scale || 1) + ')' });
    moonG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 58, fill: 'url(#' + prefix + 'MoonHalo)' }));
    moonG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 37, fill: 'url(#' + prefix + 'Moon3D)' }));
    [
      { cx: -12, cy: -10, r: 7.5 },
      { cx: 11, cy: 6, r: 9 },
      { cx: -4, cy: 16, r: 5.5 },
      { cx: 14, cy: -15, r: 4.5 }
    ].forEach(function (cr) {
      moonG.appendChild(svgEl('circle', { cx: cr.cx, cy: cr.cy, r: cr.r, fill: 'rgba(180, 83, 9, 0.28)' }));
      moonG.appendChild(svgEl('circle', { cx: cr.cx + 1.1, cy: cr.cy + 1.2, r: cr.r * 0.72, fill: 'rgba(254, 249, 195, 0.35)' }));
    });
    moonG.appendChild(svgEl('path', {
      d: 'M-24 -18 A29 29 0 0 1 12 -28',
      fill: 'none', stroke: 'rgba(255,255,255,0.65)', 'stroke-width': '3', 'stroke-linecap': 'round'
    }));
    svg.appendChild(moonG);
  }

  function append3DRingedPlanet(svg, prefix, cx, cy, scale) {
    var planetG = svgEl('g', { transform: 'translate(' + cx + ' ' + cy + ') scale(' + (scale || 1) + ')' });
    planetG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 76, fill: 'url(#' + prefix + 'PlanetHalo)' }));
    var backRing = svgEl('g', { transform: 'rotate(-14)' });
    backRing.appendChild(svgEl('path', {
      d: 'M-82 0 A82 21 0 0 1 82 0',
      fill: 'none', stroke: '#ca8a04', 'stroke-width': '9', 'stroke-linecap': 'round'
    }));
    backRing.appendChild(svgEl('path', {
      d: 'M-68 0 A68 16 0 0 1 68 0',
      fill: 'none', stroke: '#7dd3fc', 'stroke-width': '4', 'stroke-linecap': 'round', opacity: '0.85'
    }));
    planetG.appendChild(backRing);

    planetG.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 44, fill: 'url(#' + prefix + 'Planet3D)' }));
    var bandsG = svgEl('g', { 'clip-path': 'url(#' + prefix + 'PlanetClip)' });
    bandsG.appendChild(svgEl('ellipse', { cx: -6, cy: -16, rx: 52, ry: 8, fill: 'rgba(224,242,254,0.35)', transform: 'rotate(-14)' }));
    bandsG.appendChild(svgEl('ellipse', { cx: 4, cy: 4, rx: 54, ry: 10, fill: 'rgba(14,116,144,0.28)', transform: 'rotate(-14)' }));
    bandsG.appendChild(svgEl('ellipse', { cx: 0, cy: 7, rx: 56, ry: 6, fill: 'rgba(15,23,42,0.3)', transform: 'rotate(-14)' }));
    bandsG.appendChild(svgEl('path', {
      d: 'M-28 -26 A34 34 0 0 1 10 -34',
      fill: 'none', stroke: 'rgba(255,255,255,0.65)', 'stroke-width': '3.5', 'stroke-linecap': 'round'
    }));
    planetG.appendChild(bandsG);

    var frontRing = svgEl('g', { transform: 'rotate(-14)' });
    frontRing.appendChild(svgEl('path', {
      d: 'M-82 0 A82 21 0 0 0 82 0',
      fill: 'none', stroke: '#fde047', 'stroke-width': '9.5', 'stroke-linecap': 'round'
    }));
    frontRing.appendChild(svgEl('path', {
      d: 'M-68 0 A68 16 0 0 0 68 0',
      fill: 'none', stroke: '#e0f2fe', 'stroke-width': '4', 'stroke-linecap': 'round', opacity: '0.9'
    }));
    planetG.appendChild(frontRing);
    svg.appendChild(planetG);
  }

  /**
   * Cute 3D Astronaut-Coder Hero standing on the Cover Page "if / else" disc
   * matching the uploaded PyQuest cover art (white helmet, glowing gold cheek rings,
   * dark visor with cyan eyes/smile, blue gloves, yellow core badge, orange boots).
   */
  function createCoverAstroSVG(scale) {
    charCounter += 1;
    var ap = 'cAstro_' + charCounter + '_';
    var svg = svgEl('svg', { viewBox: '-36 -66 72 80', width: 64 * (scale || 1), height: 72 * (scale || 1), class: 'cover-astro-svg' });
    var defs = svgEl('defs');
    var suit = svgEl('radialGradient', { id: ap + 'suit', cx: '35%', cy: '28%', r: '70%' });
    suit.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#ffffff' }));
    suit.appendChild(svgEl('stop', { offset: '65%', 'stop-color': '#e2e8f0' }));
    suit.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#94a3b8' }));
    defs.appendChild(suit);
    var gold = svgEl('linearGradient', { id: ap + 'gold', x1: '0', y1: '0', x2: '0', y2: '1' });
    gold.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef08a' }));
    gold.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#d97706' }));
    defs.appendChild(gold);
    svg.appendChild(defs);

    svg.appendChild(svgEl('ellipse', { cx: 0, cy: 10.5, rx: 16, ry: 4, fill: 'rgba(120, 53, 15, 0.35)' }));
    // Orange & white boots
    svg.appendChild(svgEl('rect', { x: -10, y: -2, width: 7.5, height: 9, rx: 3.5, fill: '#1e3a8a' }));
    svg.appendChild(svgEl('rect', { x: 2.5, y: -2, width: 7.5, height: 9, rx: 3.5, fill: '#1e3a8a' }));
    [-6.8, 6.8].forEach(function (bx) {
      svg.appendChild(svgEl('ellipse', { cx: bx, cy: 8.2, rx: 6.8, ry: 3.4, fill: '#f8fafc', stroke: '#64748b', 'stroke-width': 0.8 }));
      svg.appendChild(svgEl('path', { d: 'M' + (bx - 5.8) + ' 7.4 Q' + bx + ' 1.8 ' + (bx + 5.8) + ' 7.4 Z', fill: '#f59e0b', stroke: '#92400e', 'stroke-width': 0.8 }));
    });
    // Left arm & blue glove + Right waving arm & blue glove
    svg.appendChild(svgEl('path', { d: 'M-11 -18 Q-18 -13 -16 -6', fill: 'none', stroke: 'url(#' + ap + 'suit)', 'stroke-width': 6.5, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { cx: -16, cy: -5.5, r: 4.2, fill: '#2563eb', stroke: '#1e3a8a', 'stroke-width': 1 }));
    svg.appendChild(svgEl('path', { d: 'M11 -18 Q21 -22 25 -31', fill: 'none', stroke: 'url(#' + ap + 'suit)', 'stroke-width': 6.5, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { cx: 25.5, cy: -32, r: 4.4, fill: '#2563eb', stroke: '#1e3a8a', 'stroke-width': 1 }));
    // Suit torso + yellow Python shield badge
    svg.appendChild(svgEl('rect', { x: -12, y: -24, width: 24, height: 24, rx: 10, fill: 'url(#' + ap + 'suit)', stroke: '#64748b', 'stroke-width': 1.1 }));
    svg.appendChild(svgEl('path', { d: 'M-11 -12 L11 -12', stroke: '#1e3a8a', 'stroke-width': 2.5 }));
    svg.appendChild(svgEl('circle', { cx: 0, cy: -14.5, r: 5.8, fill: '#1e3a8a', stroke: '#38bdf8', 'stroke-width': 1 }));
    svg.appendChild(svgEl('circle', { cx: 0, cy: -14.5, r: 3.8, fill: 'url(#' + ap + 'gold)' }));
    // Golden ear pods + Top cyan antenna
    [-19.5, 19.5].forEach(function (ex) {
      svg.appendChild(svgEl('rect', { x: ex - 3.2, y: -44, width: 6.4, height: 12, rx: 3.2, fill: 'url(#' + ap + 'gold)', stroke: '#92400e', 'stroke-width': 1 }));
    });
    svg.appendChild(svgEl('line', { x1: -10, y1: -55, x2: -13, y2: -61, stroke: '#64748b', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { cx: -13.5, cy: -62, r: 2.5, fill: '#38bdf8' }));
    // Glossy white space helmet + gold trim + dark visor with cyan LED face
    svg.appendChild(svgEl('ellipse', { cx: 0, cy: -38.5, rx: 19, ry: 17.5, fill: 'url(#' + ap + 'suit)', stroke: '#64748b', 'stroke-width': 1.2 }));
    svg.appendChild(svgEl('path', { d: 'M-17 -43 A18 14 0 0 1 17 -43', fill: 'none', stroke: 'url(#' + ap + 'gold)', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('rect', { x: -14.5, y: -47, width: 29, height: 18, rx: 9, fill: '#0b1736', stroke: '#38bdf8', 'stroke-width': 1.6 }));
    svg.appendChild(svgEl('ellipse', { cx: -6, cy: -39.5, rx: 2.6, ry: 3.5, fill: '#7dd3fc' }));
    svg.appendChild(svgEl('ellipse', { cx: 6, cy: -39.5, rx: 2.6, ry: 3.5, fill: '#7dd3fc' }));
    svg.appendChild(svgEl('path', { d: 'M-4.5 -34 Q0 -31 4.5 -34', fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.9, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { d: 'M-11 -45 A14 8 0 0 1 2 -46', fill: 'none', stroke: 'rgba(255,255,255,0.45)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
    return svg;
  }

  /**
   * Scenic 3D Cover Page locked 1:1 to the attached PyQuest artwork:
   * twilight sky with moon & Saturn, 3 peach-lit clouds, green rolling hills,
   * diagonal cobblestone road through print(), Astro hero on if/else, flying bot over for loop,
   * lists [], 4 glowing hex gems, cottage & 9 faceted pine trees.
   */
  function renderCoverScene(container) {
    container.innerHTML = '';

    var svg = svgEl('svg', {
      viewBox: '0 0 1200 640',
      preserveAspectRatio: 'xMidYMid slice',
      class: 'cover-bg-svg',
      'aria-hidden': 'true'
    });

    var defs = svgEl('defs');
    var sky = svgEl('linearGradient', { id: 'coverHeroSky', x1: '0', y1: '0', x2: '0', y2: '1' });
    sky.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#0b1138' }));
    sky.appendChild(svgEl('stop', { offset: '34%', 'stop-color': '#1f3270' }));
    sky.appendChild(svgEl('stop', { offset: '64%', 'stop-color': '#4b659e' }));
    sky.appendChild(svgEl('stop', { offset: '84%', 'stop-color': '#8f8eb8' }));
    sky.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#cfa9b8' }));
    defs.appendChild(sky);

    var moonHalo = svgEl('radialGradient', { id: 'coverMoonGlow', cx: '50%', cy: '50%', r: '50%' });
    moonHalo.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef08a', 'stop-opacity': '0.35' }));
    moonHalo.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#fef08a', 'stop-opacity': '0' }));
    defs.appendChild(moonHalo);

    var satHalo = svgEl('radialGradient', { id: 'coverSatGlow', cx: '50%', cy: '50%', r: '50%' });
    satHalo.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#38bdf8', 'stop-opacity': '0.3' }));
    satHalo.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#38bdf8', 'stop-opacity': '0' }));
    defs.appendChild(satHalo);

    appendSkyMoonAndPlanetDefs(defs, 'cover');
    svg.appendChild(defs);

    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: 1200, height: 640, fill: 'url(#coverHeroSky)' }));
    svg.appendChild(svgEl('circle', { cx: 146, cy: 92, r: 96, fill: 'url(#coverMoonGlow)' }));
    svg.appendChild(svgEl('circle', { cx: 1015, cy: 100, r: 108, fill: 'url(#coverSatGlow)' }));

    appendTwilightStars(
      svg,
      [
        [62, 46], [190, 32], [290, 68], [410, 36], [540, 28], [690, 34], [835, 58], [965, 36],
        [1135, 56], [135, 165], [240, 128], [450, 120], [770, 118], [920, 138], [1100, 165],
        [48, 112], [322, 44], [615, 76], [762, 42], [1072, 26], [1174, 146]
      ],
      [[78, 52], [358, 128], [892, 68], [1148, 112]]
    );

    // Distant twilight cloud banks along left & right horizon matching attached artwork
    svg.appendChild(svgEl('path', {
      d: 'M0 325 Q90 250 190 286 Q280 226 390 282 Q465 270 530 332 L0 390 Z',
      fill: '#a69dc2', opacity: '0.35'
    }));
    svg.appendChild(svgEl('path', {
      d: 'M680 342 Q780 264 892 294 Q995 236 1096 282 Q1156 270 1200 306 L1200 390 L680 390 Z',
      fill: '#a69dc2', opacity: '0.38'
    }));

    append3DMoon(svg, 'cover', 146, 92, 1.0);
    append3DRingedPlanet(svg, 'cover', 1015, 100, 1.02);

    // Three warm peach-cream cumulus clouds across twilight sky
    var c1 = svgEl('g', { transform: 'translate(84 202) scale(0.96)' });
    c1.appendChild(createRealisticCloudSVG(220, 110, 0, 'dusk'));
    svg.appendChild(c1);
    var c2 = svgEl('g', { transform: 'translate(486 184) scale(0.62)', opacity: '0.76' });
    c2.appendChild(createRealisticCloudSVG(220, 110, 1, 'dusk'));
    svg.appendChild(c2);
    var c3 = svgEl('g', { transform: 'translate(872 212) scale(0.92)' });
    c3.appendChild(createRealisticCloudSVG(220, 110, 0, 'dusk'));
    svg.appendChild(c3);

    container.appendChild(svg);

    var terrainSvg = svgEl('svg', {
      viewBox: '0 0 1200 640',
      preserveAspectRatio: 'none',
      class: 'cover-bg-svg cover-terrain-svg',
      'aria-hidden': 'true'
    });
    var tDefs = svgEl('defs');
    var tGrass = svgEl('linearGradient', { id: 'coverTerrainGrass', x1: '0', y1: '0', x2: '0', y2: '1' });
    tGrass.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#9ae04a' }));
    tGrass.appendChild(svgEl('stop', { offset: '46%', 'stop-color': '#6cb93e' }));
    tGrass.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#498e2e' }));
    tDefs.appendChild(tGrass);
    terrainSvg.appendChild(tDefs);

    // Smooth green meadow hills matching attached Cover reference (left crest ~332, valley ~368, right ridge ~330)
    terrainSvg.appendChild(svgEl('path', { d: 'M0 364 Q260 302 585 360 Q900 326 1200 342 L1200 640 L0 640 Z', fill: '#8ed949' }));
    terrainSvg.appendChild(svgEl('path', { d: 'M0 365 Q260 303 585 361 Q900 327 1200 343', fill: 'none', stroke: '#bef264', 'stroke-width': '3', opacity: '0.52' }));
    terrainSvg.appendChild(svgEl('path', { d: 'M0 402 Q340 348 705 390 T1200 366 L1200 640 L0 640 Z', fill: 'url(#coverTerrainGrass)' }));
    terrainSvg.appendChild(svgEl('ellipse', { cx: 615, cy: 492, rx: 330, ry: 74, fill: '#9fe654', opacity: '0.3' }));
    terrainSvg.appendChild(svgEl('path', { d: 'M0 532 Q290 494 640 538 T1200 510 L1200 640 L0 640 Z', fill: '#3b7b24', opacity: '0.24' }));

    var tDefs = terrainSvg.querySelector('defs');
    var auraGrad = svgEl('linearGradient', { id: 'coverSkyWayAura', x1: '24%', y1: '100%', x2: '74%', y2: '32%' });
    auraGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fde047', 'stop-opacity': '0' }));
    auraGrad.appendChild(svgEl('stop', { offset: '38%', 'stop-color': '#fde047', 'stop-opacity': '0.16' }));
    auraGrad.appendChild(svgEl('stop', { offset: '66%', 'stop-color': '#7dd3fc', 'stop-opacity': '0.45' }));
    auraGrad.appendChild(svgEl('stop', { offset: '88%', 'stop-color': '#c084fc', 'stop-opacity': '0.42' }));
    auraGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#bae6fd', 'stop-opacity': '0' }));
    tDefs.appendChild(auraGrad);

    var roadBaseGrad = svgEl('linearGradient', { id: 'coverPathBase', x1: '24%', y1: '100%', x2: '74%', y2: '32%' });
    roadBaseGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#7d6342', 'stop-opacity': '1' }));
    roadBaseGrad.appendChild(svgEl('stop', { offset: '42%', 'stop-color': '#8c6f4b', 'stop-opacity': '1' }));
    roadBaseGrad.appendChild(svgEl('stop', { offset: '70%', 'stop-color': '#645491', 'stop-opacity': '0.92' }));
    roadBaseGrad.appendChild(svgEl('stop', { offset: '92%', 'stop-color': '#4f46e5', 'stop-opacity': '0.48' }));
    roadBaseGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#6366f1', 'stop-opacity': '0' }));
    tDefs.appendChild(roadBaseGrad);

    var roadCurbGrad = svgEl('linearGradient', { id: 'coverPathCurb', x1: '24%', y1: '100%', x2: '74%', y2: '32%' });
    roadCurbGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#c8ae88', 'stop-opacity': '1' }));
    roadCurbGrad.appendChild(svgEl('stop', { offset: '44%', 'stop-color': '#cbb28c', 'stop-opacity': '1' }));
    roadCurbGrad.appendChild(svgEl('stop', { offset: '72%', 'stop-color': '#93c5fd', 'stop-opacity': '0.9' }));
    roadCurbGrad.appendChild(svgEl('stop', { offset: '93%', 'stop-color': '#c4b5fd', 'stop-opacity': '0.52' }));
    roadCurbGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#e0f2fe', 'stop-opacity': '0' }));
    tDefs.appendChild(roadCurbGrad);

    var roadCoreGrad = svgEl('linearGradient', { id: 'coverPathCore', x1: '24%', y1: '100%', x2: '74%', y2: '32%' });
    roadCoreGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#ebd9bd', 'stop-opacity': '0.94' }));
    roadCoreGrad.appendChild(svgEl('stop', { offset: '44%', 'stop-color': '#e6d1b0', 'stop-opacity': '0.92' }));
    roadCoreGrad.appendChild(svgEl('stop', { offset: '72%', 'stop-color': '#dbeafe', 'stop-opacity': '0.88' }));
    roadCoreGrad.appendChild(svgEl('stop', { offset: '93%', 'stop-color': '#e0f2fe', 'stop-opacity': '0.45' }));
    roadCoreGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#ffffff', 'stop-opacity': '0' }));
    tDefs.appendChild(roadCoreGrad);

    // Draw hill scenery (grass tufts, cottage on right crest, 9 pines & mossy rocks) first so skyway flows cleanly above meadow
    [[258, 596], [476, 608], [678, 560], [820, 588], [975, 578], [160, 502], [435, 398]].forEach(function (gPos) {
      var gx = gPos[0], gy = gPos[1];
      terrainSvg.appendChild(svgEl('path', {
        d: 'M' + (gx - 6) + ' ' + gy + ' Q' + (gx - 8) + ' ' + (gy - 6) + ' ' + (gx - 10) + ' ' + (gy - 10) +
           ' M' + gx + ' ' + gy + ' Q' + (gx + 1) + ' ' + (gy - 6) + ' ' + gx + ' ' + (gy - 12) +
           ' M' + (gx + 6) + ' ' + gy + ' Q' + (gx + 8) + ' ' + (gy - 5) + ' ' + (gx + 10) + ' ' + (gy - 8),
        fill: 'none', stroke: '#3a8425', 'stroke-width': '2', 'stroke-linecap': 'round', opacity: '0.68'
      }));
    });
    appendLowPolyCottage(terrainSvg, 912, 362, 0.9);
    [
      [82, 444, 0.96], [118, 540, 1.15], [206, 512, 1.0], [286, 438, 0.82],
      [860, 474, 0.92], [972, 520, 1.04], [1032, 404, 0.72], [1092, 544, 1.16], [1142, 446, 0.9]
    ].forEach(function (t) {
      appendLowPolyPine(terrainSvg, t[0], t[1], t[2]);
    });
    appendLowPolyRock(terrainSvg, 236, 542, 0.96);
    appendLowPolyRock(terrainSvg, 895, 536, 0.94);

    // Continuous C1-smooth Catmull-Rom path flowing beneath print() -> if/else -> for loop -> lists [] -> sky diamond
    var skyWayKnots = [
      [278, 646],
      [360, 550],
      [498, 460],
      [648, 370],
      [780, 286],
      [884, 206]
    ];
    var crSamples = [];
    for (var ki = 0; ki < skyWayKnots.length - 1; ki++) {
      var pPrev = skyWayKnots[Math.max(0, ki - 1)];
      var pCurr = skyWayKnots[ki];
      var pNext = skyWayKnots[ki + 1];
      var pNext2 = skyWayKnots[Math.min(skyWayKnots.length - 1, ki + 2)];
      var cp1 = [pCurr[0] + (pNext[0] - pPrev[0]) / 6, pCurr[1] + (pNext[1] - pPrev[1]) / 6];
      var cp2 = [pNext[0] - (pNext2[0] - pCurr[0]) / 6, pNext[1] - (pNext2[1] - pCurr[1]) / 6];
      var segArr = sampleCubicSeg(pCurr, cp1, cp2, pNext, 14);
      if (ki > 0) segArr.shift();
      crSamples = crSamples.concat(segArr);
    }

    function buildCoverPoly(pad, hwBase, hwTop) {
      var lPts = [];
      var rPts = [];
      var tot = crSamples.length - 1;
      for (var ci = 0; ci <= tot; ci++) {
        var cp = crSamples[ci];
        var ct = 1 - ci / tot;
        var hw = hwTop + Math.pow(ct, 1.15) * (hwBase - hwTop) + pad * (0.4 + ct * 0.6);
        var len = Math.sqrt(cp.dx * cp.dx + cp.dy * cp.dy) || 1;
        var nx = -cp.dy / len;
        var ny = cp.dx / len;
        lPts.push((cp.x + nx * hw).toFixed(1) + ',' + (cp.y + ny * hw).toFixed(1));
        rPts.unshift((cp.x - nx * hw).toFixed(1) + ',' + (cp.y - ny * hw).toFixed(1));
      }
      return lPts.concat(rPts).join(' ');
    }

    // Cosmic skyway glow halo -> earthy meadow bank shadow -> graded limestone-to-celestial curb & stone bed
    terrainSvg.appendChild(svgEl('polygon', { points: buildCoverPoly(30, 88, 22), fill: 'url(#coverSkyWayAura)' }));
    terrainSvg.appendChild(svgEl('polygon', { points: buildCoverPoly(18, 80, 14), fill: 'url(#coverPathBase)' }));
    terrainSvg.appendChild(svgEl('polygon', { points: buildCoverPoly(7, 74, 12), fill: 'url(#coverPathCurb)' }));
    terrainSvg.appendChild(svgEl('polygon', { points: buildCoverPoly(-3, 62, 9.5), fill: 'url(#coverPathCore)' }));

    // Perspective running-bond stones smoothly shifting from meadow limestone to starlit moonstone pavers
    var meadowPalette = ['#f2e3c9', '#e6d0ae', '#d9bf98', '#ecd9b9', '#dec59f', '#f6ead5'];
    var skyPalette = ['#f1f5f9', '#e0e7ff', '#dbeafe', '#ede9fe', '#bae6fd', '#f8fafc'];
    function pseudoRand(seed) {
      var v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
      return v - Math.floor(v);
    }

    var rowIndices = [];
    var idxCursor = 1.5;
    while (idxCursor < crSamples.length - 1) {
      var rIdx = Math.round(idxCursor);
      if (rowIndices.length === 0 || rowIndices[rowIndices.length - 1] !== rIdx) {
        rowIndices.push(rIdx);
      }
      var pRatio = 1 - idxCursor / (crSamples.length - 1);
      idxCursor += 1.15 + pRatio * 0.55;
    }

    rowIndices.forEach(function (cs, rowNum) {
      var cpt = crSamples[cs];
      var ct = 1 - cs / (crSamples.length - 1);
      var innerHw = 10 + Math.pow(ct, 1.16) * 55;
      var cLen = Math.sqrt(cpt.dx * cpt.dx + cpt.dy * cpt.dy) || 1;
      var cnx = -cpt.dy / cLen;
      var cny = cpt.dx / cLen;
      var crossDeg = (Math.atan2(cny, cnx) * 180) / Math.PI;
      var rowDepth = 3.0 + Math.pow(ct, 1.12) * 13.5;
      var inSky = cpt.y < 372;
      var tipFade = ct < 0.16 ? Math.max(0.08, ct / 0.16) : 1;

      if (ct > 0.14) {
        [-0.95, 0.95].forEach(function (edgeSide, ei) {
          var jE = pseudoRand(rowNum * 7 + ei * 19);
          var cw = innerHw * (0.16 + jE * 0.08);
          var ch = rowDepth * (0.75 + jE * 0.35);
          var ex = cpt.x + cnx * (edgeSide * innerHw * 1.04) - cw * 0.5;
          var ey = cpt.y + cny * (edgeSide * innerHw * 1.04) - ch * 0.5;
          terrainSvg.appendChild(svgEl('rect', {
            x: ex.toFixed(1), y: ey.toFixed(1), width: cw.toFixed(1), height: ch.toFixed(1),
            rx: (1.5 + ct * 2.5).toFixed(1),
            fill: inSky ? (jE > 0.5 ? '#c7d2fe' : '#a5b4fc') : (jE > 0.5 ? '#cbb28c' : '#bfa37b'),
            stroke: inSky ? '#4f46e5' : '#775e40',
            'stroke-width': (0.6 + ct * 0.55).toFixed(2),
            opacity: tipFade.toFixed(2),
            transform: 'rotate(' + crossDeg.toFixed(1) + ' ' + (ex + cw * 0.5).toFixed(1) + ' ' + (ey + ch * 0.5).toFixed(1) + ')'
          }));
        });
      }

      var layoutMode = rowNum % 3;
      var cols = layoutMode === 0
        ? [[-0.58, 0.54], [0.0, 0.58], [0.58, 0.54]]
        : (layoutMode === 1 ? [[-0.38, 0.78], [0.38, 0.78]] : [[-0.64, 0.42], [-0.20, 0.44], [0.23, 0.44], [0.65, 0.40]]);

      cols.forEach(function (colSpec, ci2) {
        var j1 = pseudoRand(rowNum * 31 + ci2 * 13);
        var j2 = pseudoRand(rowNum * 17 + ci2 * 29);
        var off = (colSpec[0] + (j1 - 0.5) * 0.05) * innerHw;
        var sw = innerHw * colSpec[1] * (0.9 + j2 * 0.16);
        var sh = rowDepth * (0.86 + j1 * 0.24);
        var px = cpt.x + cnx * off - sw * 0.5;
        var py = cpt.y + cny * off - sh * 0.5;
        var tilt = crossDeg + (j2 - 0.5) * 6.5;
        var cxRot = px + sw * 0.5;
        var cyRot = py + sh * 0.5;
        var rxVal = (1.8 + ct * 3.8).toFixed(1);
        var pal = inSky ? skyPalette : meadowPalette;
        var stoneCol = pal[(rowNum * 3 + ci2 + Math.floor(j1 * 3)) % pal.length];

        if (ct > 0.16) {
          terrainSvg.appendChild(svgEl('rect', {
            x: px.toFixed(1), y: (py + 1.0 + ct * 1.4).toFixed(1), width: sw.toFixed(1), height: sh.toFixed(1),
            rx: rxVal,
            fill: inSky ? '#3730a3' : '#6e563a',
            opacity: (0.62 * tipFade).toFixed(2),
            transform: 'rotate(' + tilt.toFixed(1) + ' ' + cxRot.toFixed(1) + ' ' + cyRot.toFixed(1) + ')'
          }));
        }

        terrainSvg.appendChild(svgEl('rect', {
          x: px.toFixed(1), y: py.toFixed(1), width: sw.toFixed(1), height: sh.toFixed(1),
          rx: rxVal,
          fill: stoneCol,
          stroke: inSky ? '#6366f1' : '#8a6f4d',
          'stroke-width': (0.6 + ct * 0.65).toFixed(2),
          opacity: tipFade.toFixed(2),
          transform: 'rotate(' + tilt.toFixed(1) + ' ' + cxRot.toFixed(1) + ' ' + cyRot.toFixed(1) + ')'
        }));

        if (ct > 0.24) {
          terrainSvg.appendChild(svgEl('rect', {
            x: (px + sw * 0.1).toFixed(1), y: (py + sh * 0.12).toFixed(1),
            width: (sw * 0.8).toFixed(1), height: Math.max(1.2, sh * 0.28).toFixed(1),
            rx: (1 + ct * 1.5).toFixed(1),
            fill: 'rgba(255, 253, 245, 0.58)',
            opacity: tipFade.toFixed(2),
            transform: 'rotate(' + tilt.toFixed(1) + ' ' + cxRot.toFixed(1) + ' ' + cyRot.toFixed(1) + ')'
          }));
        }
      });

      if (!inSky && ct > 0.36 && rowNum % 3 === 0) {
        var side = rowNum % 2 === 0 ? -1 : 1;
        var gEdgeX = cpt.x + cnx * (side * innerHw * 1.18);
        var gEdgeY = cpt.y + cny * (side * innerHw * 1.18);
        terrainSvg.appendChild(svgEl('path', {
          d: 'M' + (gEdgeX - 3).toFixed(1) + ' ' + (gEdgeY + 2).toFixed(1) +
             ' Q' + gEdgeX.toFixed(1) + ' ' + (gEdgeY - 5 * ct).toFixed(1) + ' ' + (gEdgeX - side * 5 * ct).toFixed(1) + ' ' + (gEdgeY - 8 * ct).toFixed(1) +
             ' M' + (gEdgeX + 2).toFixed(1) + ' ' + (gEdgeY + 3).toFixed(1) +
             ' Q' + (gEdgeX + 4).toFixed(1) + ' ' + (gEdgeY - 4 * ct).toFixed(1) + ' ' + (gEdgeX + 5).toFixed(1) + ' ' + (gEdgeY - 7 * ct).toFixed(1),
          fill: 'none', stroke: '#4d9c2f', 'stroke-width': (1.4 + ct * 0.9).toFixed(2), 'stroke-linecap': 'round'
        }));
      } else if (inSky && rowNum % 2 === 0) {
        var sSide = rowNum % 4 === 0 ? -1 : 1;
        var spX = cpt.x + cnx * (sSide * (innerHw * 1.45 + 10));
        var spY = cpt.y + cny * (sSide * (innerHw * 1.45 + 10));
        terrainSvg.appendChild(svgEl('circle', {
          cx: spX.toFixed(1), cy: spY.toFixed(1), r: (1.5 + ct * 2.2).toFixed(1),
          fill: rowNum % 4 === 0 ? '#bae6fd' : '#fde047',
          opacity: (0.78 * tipFade).toFixed(2)
        }));
      }
    });

    // Ground shadows seated directly on the skyway under print(), if/else, for loop & lists []
    terrainSvg.appendChild(svgEl('ellipse', { cx: 360, cy: 556, rx: 70, ry: 17, fill: 'rgba(15, 23, 42, 0.28)' }));
    terrainSvg.appendChild(svgEl('ellipse', { cx: 498, cy: 466, rx: 66, ry: 16, fill: 'rgba(20, 83, 45, 0.26)' }));
    terrainSvg.appendChild(svgEl('ellipse', { cx: 648, cy: 376, rx: 58, ry: 14, fill: 'rgba(30, 58, 138, 0.25)' }));
    terrainSvg.appendChild(svgEl('ellipse', { cx: 780, cy: 291, rx: 50, ry: 12, fill: 'rgba(59, 7, 100, 0.25)' }));

    container.appendChild(terrainSvg);

    // Full-screen interactive 3D overlay locked 1:1 to balanced diagonal arc
    var stage3d = el('div', 'cover-3d-stage');
    var tower = el('div', 'cover-3d-tower');

    var trailSvg = svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'cover-trail-svg', 'aria-hidden': 'true' });
    // Segment 1 (gold): smooth arc print()(30,85) -> if/else(41.5,71) -> for loop(54,57)
    var trailGoldD = 'M 30 85 C 34 79.5, 37.5 75, 41.5 71 C 46 66, 50 61, 54 57';
    trailSvg.appendChild(svgEl('path', {
      d: trailGoldD,
      fill: 'none', stroke: 'rgba(253, 224, 71, 0.56)', 'stroke-width': '1.75', 'stroke-linecap': 'round'
    }));
    trailSvg.appendChild(svgEl('path', {
      d: trailGoldD,
      fill: 'none', stroke: '#fef08a', 'stroke-width': '0.9', 'stroke-dasharray': '1.5 2.1', 'stroke-linecap': 'round'
    }));
    // Segment 2 (cyan): for loop(54,57) -> lists [](65,44)
    var trailCyanD = 'M 54 57 C 58 52, 61.5 48, 65 44';
    trailSvg.appendChild(svgEl('path', {
      d: trailCyanD,
      fill: 'none', stroke: 'rgba(125, 211, 252, 0.58)', 'stroke-width': '1.75', 'stroke-linecap': 'round'
    }));
    trailSvg.appendChild(svgEl('path', {
      d: trailCyanD,
      fill: 'none', stroke: '#bae6fd', 'stroke-width': '0.9', 'stroke-dasharray': '1.5 2.1', 'stroke-linecap': 'round'
    }));
    // Segment 3 (magenta): lists [](65,44) -> diamond hex(73.5,30)
    var trailMagD = 'M 65 44 C 68.5 39, 71.2 34.5, 73.5 30';
    trailSvg.appendChild(svgEl('path', {
      d: trailMagD,
      fill: 'none', stroke: 'rgba(232, 121, 249, 0.58)', 'stroke-width': '1.75', 'stroke-linecap': 'round'
    }));
    trailSvg.appendChild(svgEl('path', {
      d: trailMagD,
      fill: 'none', stroke: '#f0abfc', 'stroke-width': '0.9', 'stroke-dasharray': '1.5 2.1', 'stroke-linecap': 'round'
    }));
    [[35.5, 78, '#fef08a'], [47.5, 64, '#fef08a'], [59.5, 50.5, '#bae6fd'], [69.5, 36.5, '#f0abfc']].forEach(function (sp) {
      trailSvg.appendChild(svgEl('circle', { cx: sp[0], cy: sp[1], r: '0.45', fill: sp[2], opacity: '0.95' }));
    });
    tower.appendChild(trailSvg);

    var platSpecs = [
      { cls: 'p1', label: 'print()' },
      { cls: 'p2', label: 'if / else', hasHero: true },
      { cls: 'p3', label: 'for loop', hasBot: true },
      { cls: 'p4', label: 'lists []' }
    ];
    platSpecs.forEach(function (ps) {
      var ped = el('div', 'cover-pedestal ' + ps.cls);
      var pad = el('div', 'cover-ped-pad');
      pad.appendChild(el('span', 'cover-plat-label', ps.label));
      ped.appendChild(pad);
      if (ps.hasHero) {
        var heroClimber = el('div', 'cover-climber-wrap');
        heroClimber.appendChild(createClimberSVG(1.16));
        ped.appendChild(heroClimber);
      }
      if (ps.hasBot) {
        var coverBot = el('div', 'cover-bot-wrap');
        coverBot.appendChild(createBotSVG());
        ped.appendChild(coverBot);
      }
      tower.appendChild(ped);
    });

    [
      { cls: 'gem-1', sym: 'star', t: '#fde047', b: '#b45309', br: '#fef9c3' },
      { cls: 'gem-2', sym: 'diamond', t: '#38bdf8', b: '#1d4ed8', br: '#bae6fd' },
      { cls: 'gem-3', sym: 'triangle', t: '#c084fc', b: '#6d28d9', br: '#f3e8ff' },
      { cls: 'gem-4', sym: 'flower', t: '#f472b6', b: '#be185d', br: '#fce7f3' }
    ].forEach(function (g) {
      var gem = el('div', 'cover-gem-3d ' + g.cls);
      gem.appendChild(createCoverHexGemSVG(g.sym, g.t, g.b, g.br));
      tower.appendChild(gem);
    });

    stage3d.appendChild(tower);
    container.appendChild(stage3d);
  }

  /**
   * Cute Winged Mini Hover-Bot matching the reference images.
   */
  function createBotSVG() {
    charCounter += 1;
    var bp = 'bot_' + charCounter + '_';
    var svg = svgEl('svg', { viewBox: '-6 0 64 52', width: 52, height: 44, class: 'bot-svg' });
    var defs = svgEl('defs');
    var bodyGrad = svgEl('linearGradient', { id: bp + 'body', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
    bodyGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#ffffff' }));
    bodyGrad.appendChild(svgEl('stop', { offset: '65%', 'stop-color': '#e2e8f0' }));
    bodyGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#94a3b8' }));
    defs.appendChild(bodyGrad);
    svg.appendChild(defs);

    svg.appendChild(svgEl('ellipse', { cx: 26, cy: 45, rx: 14, ry: 4, fill: 'rgba(56,189,248,0.5)' }));
    // Cute side hover wings
    svg.appendChild(svgEl('path', { d: 'M8 22 C-2 17, -4 25, 8 27 Z', fill: '#bae6fd', stroke: '#38bdf8', 'stroke-width': 1.4 }));
    svg.appendChild(svgEl('path', { d: 'M44 22 C54 17, 56 25, 44 27 Z', fill: '#bae6fd', stroke: '#38bdf8', 'stroke-width': 1.4 }));
    // Antenna
    svg.appendChild(svgEl('line', { x1: 26, y1: 5, x2: 26, y2: 12, stroke: '#64748b', 'stroke-width': 2.6, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('circle', { cx: 26, cy: 4.5, r: 3.4, fill: '#38bdf8', stroke: '#e0f2fe', 'stroke-width': 1 }));
    // White rounded body + dark visor screen
    svg.appendChild(svgEl('rect', { x: 8, y: 12, width: 36, height: 26, rx: 12, fill: 'url(#' + bp + 'body)', stroke: '#64748b', 'stroke-width': 1.5 }));
    svg.appendChild(svgEl('rect', { x: 13, y: 17, width: 26, height: 15, rx: 7, fill: '#0f172a', stroke: '#38bdf8', 'stroke-width': 1.6 }));
    svg.appendChild(svgEl('ellipse', { cx: 21, cy: 23.5, rx: 2.3, ry: 3, fill: '#bae6fd' }));
    svg.appendChild(svgEl('ellipse', { cx: 31, cy: 23.5, rx: 2.3, ry: 3, fill: '#bae6fd' }));
    svg.appendChild(svgEl('path', { d: 'M22.5 28 Q26 30.5 29.5 28', fill: 'none', stroke: '#7dd3fc', 'stroke-width': 1.7, 'stroke-linecap': 'round' }));
    return svg;
  }

  var ARENA_PLATFORMS = [
    { step: 5, bottom: 69, left: 58, flag: true },
    { step: 4, bottom: 57, left: 30, flag: false },
    { step: 3, bottom: 43, left: 69, flag: false },
    { step: 2, bottom: 29, left: 30, flag: false },
    { step: 1, bottom: 15, left: 69, flag: false }
  ];

  var ARENA_THEMES = {
    1: { skyTop: '#31a8f6', skyMid: '#7ed5fc', skyBot: '#daf2ff', hill1: '#aae871', hill2: '#86d64b', hillDeep: '#6ec43b', curb: '#d4bf9d', road: '#fbf2dc', pebble: '#cfb793', pine: true },
    2: { skyTop: '#0ea5e9', skyMid: '#7dd3fc', skyBot: '#fef3c7', hill1: '#9ce672', hill2: '#7ed550', hillDeep: '#62bf3a', curb: '#d4bf9d', road: '#fbf2dc', pebble: '#cfb793', pine: true },
    3: { skyTop: '#f97316', skyMid: '#fdba74', skyBot: '#fef08a', hill1: '#fdba74', hill2: '#f59e0b', hillDeep: '#d97706', curb: '#b45309', road: '#fef3c7', pebble: '#d97706', pine: true },
    4: { skyTop: '#0284c7', skyMid: '#bae6fd', skyBot: '#f8fafc', hill1: '#bae6fd', hill2: '#7dd3fc', hillDeep: '#38bdf8', curb: '#94a3b8', road: '#f8fafc', pebble: '#cbd5e1', pine: true },
    5: { skyTop: '#ea580c', skyMid: '#fb7185', skyBot: '#fde68a', hill1: '#fda4af', hill2: '#fb7185', hillDeep: '#e11d48', curb: '#be123c', road: '#fff1f2', pebble: '#fda4af', pine: true },
    6: { skyTop: '#0f172a', skyMid: '#0d9488', skyBot: '#5eead4', hill1: '#5eead4', hill2: '#2dd4bf', hillDeep: '#0d9488', curb: '#0f766e', road: '#ecfeff', pebble: '#5eead4', pine: true },
    7: { skyTop: '#1e1b4b', skyMid: '#4338ca', skyBot: '#312e81', hill1: '#6366f1', hill2: '#4338ca', hillDeep: '#3730a3', curb: '#312e81', road: '#e0e7ff', pebble: '#818cf8', pine: true },
    8: { skyTop: '#0f172a', skyMid: '#1e293b', skyBot: '#475569', hill1: '#64748b', hill2: '#475569', hillDeep: '#334155', curb: '#334155', road: '#e2e8f0', pebble: '#94a3b8', pine: false },
    9: { skyTop: '#2e1065', skyMid: '#701a75', skyBot: '#be185d', hill1: '#a855f7', hill2: '#7e22ce', hillDeep: '#6b21a8', curb: '#581c87', road: '#f3e8ff', pebble: '#c084fc', pine: false },
    10: { skyTop: '#020617', skyMid: '#1e1b4b', skyBot: '#4c1d95', hill1: '#4c1d95', hill2: '#312e81', hillDeep: '#1e1b4b', curb: '#4338ca', road: '#ede9fe', pebble: '#a78bfa', pine: false }
  };

  function appendCosmicCrystal(svg, cx, cy, scale, color) {
    var g = svgEl('g', { transform: 'translate(' + cx + ' ' + cy + ') scale(' + scale + ')' });
    g.appendChild(svgEl('polygon', { points: '-10,0 -6,-28 2,-36 10,-22 12,0', fill: color, opacity: '0.88' }));
    g.appendChild(svgEl('polygon', { points: '2,-36 10,-22 12,0 2,0', fill: 'rgba(15,23,42,0.28)' }));
    svg.appendChild(g);
  }

  function createArenaGemSVG(step) {
    charCounter += 1;
    var gp = 'ag_' + charCounter + '_';
    if (step === 1) {
      // Faceted 3D Blue Diamond
      var dSvg = svgEl('svg', { viewBox: '0 0 36 30', width: 32, height: 26, class: 'arena-gem-svg', 'aria-hidden': 'true' });
      var dd = svgEl('defs');
      var dg = svgEl('linearGradient', { id: gp + 'd', x1: '0', y1: '0', x2: '0', y2: '1' });
      dg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#93c5fd' }));
      dg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#1d4ed8' }));
      dd.appendChild(dg);
      dSvg.appendChild(dd);
      dSvg.appendChild(svgEl('polygon', { points: '10,3 26,3 33,11 18,28 3,11', fill: 'url(#' + gp + 'd)', stroke: '#1e40af', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      dSvg.appendChild(svgEl('polygon', { points: '10,3 26,3 22,11 14,11', fill: '#dbeafe', opacity: '0.82' }));
      dSvg.appendChild(svgEl('polygon', { points: '14,11 22,11 18,28', fill: '#60a5fa', opacity: '0.7' }));
      return dSvg;
    }
    if (step === 2) {
      // Glossy 3D Emerald Orb
      var oSvg = svgEl('svg', { viewBox: '0 0 30 30', width: 26, height: 26, class: 'arena-gem-svg', 'aria-hidden': 'true' });
      var od = svgEl('defs');
      var og = svgEl('radialGradient', { id: gp + 'o', cx: '35%', cy: '30%', r: '68%' });
      og.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#d9f99d' }));
      og.appendChild(svgEl('stop', { offset: '45%', 'stop-color': '#22c55e' }));
      og.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#15803d' }));
      od.appendChild(og);
      oSvg.appendChild(od);
      oSvg.appendChild(svgEl('circle', { cx: 15, cy: 15, r: 11.5, fill: 'url(#' + gp + 'o)', stroke: '#166534', 'stroke-width': 1.3 }));
      oSvg.appendChild(svgEl('ellipse', { cx: 11, cy: 10, rx: 4.2, ry: 2.4, fill: 'rgba(255,255,255,0.75)', transform: 'rotate(-28 11 10)' }));
      return oSvg;
    }
    if (step === 3) {
      // Faceted 3D Purple Amethyst Diamond
      var pSvg = svgEl('svg', { viewBox: '0 0 36 30', width: 32, height: 26, class: 'arena-gem-svg', 'aria-hidden': 'true' });
      var pd = svgEl('defs');
      var pg = svgEl('linearGradient', { id: gp + 'p', x1: '0', y1: '0', x2: '0', y2: '1' });
      pg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#e9d5ff' }));
      pg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#7e22ce' }));
      pd.appendChild(pg);
      pSvg.appendChild(pd);
      pSvg.appendChild(svgEl('polygon', { points: '10,3 26,3 33,11 18,28 3,11', fill: 'url(#' + gp + 'p)', stroke: '#6b21a8', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      pSvg.appendChild(svgEl('polygon', { points: '10,3 26,3 22,11 14,11', fill: '#faf5ff', opacity: '0.84' }));
      pSvg.appendChild(svgEl('polygon', { points: '14,11 22,11 18,28', fill: '#c084fc', opacity: '0.72' }));
      return pSvg;
    }
    // Step 4: 3D Golden Star
    var sSvg = svgEl('svg', { viewBox: '0 0 32 32', width: 28, height: 28, class: 'arena-gem-svg', 'aria-hidden': 'true' });
    var sd = svgEl('defs');
    var sg = svgEl('linearGradient', { id: gp + 's', x1: '0', y1: '0', x2: '0', y2: '1' });
    sg.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef9c3' }));
    sg.appendChild(svgEl('stop', { offset: '50%', 'stop-color': '#facc15' }));
    sg.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#d97706' }));
    sd.appendChild(sg);
    sSvg.appendChild(sd);
    sSvg.appendChild(svgEl('polygon', {
      points: '16,2 20,10.5 29.5,11.6 22.5,18 24.4,27.5 16,22.8 7.6,27.5 9.5,18 2.5,11.6 12,10.5',
      fill: 'url(#' + gp + 's)', stroke: '#b45309', 'stroke-width': 1.4, 'stroke-linejoin': 'round'
    }));
    return sSvg;
  }

  function createBossCastleSVG() {
    charCounter += 1;
    var bp = 'boss_' + charCounter + '_';
    var castle = svgEl('svg', { viewBox: '0 0 112 96', width: 92, height: 78, class: 'boss-castle-svg', 'aria-hidden': 'true' });
    var defs = svgEl('defs');
    var glow = svgEl('radialGradient', { id: bp + 'glow', cx: '50%', cy: '44%', r: '52%' });
    glow.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef9c3', 'stop-opacity': '0.96' }));
    glow.appendChild(svgEl('stop', { offset: '55%', 'stop-color': '#fde047', 'stop-opacity': '0.42' }));
    glow.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#fde047', 'stop-opacity': '0' }));
    defs.appendChild(glow);

    var towerCyl = svgEl('linearGradient', { id: bp + 'cyl', x1: '0', y1: '0', x2: '1', y2: '0' });
    towerCyl.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef08a' }));
    towerCyl.appendChild(svgEl('stop', { offset: '42%', 'stop-color': '#facc15' }));
    towerCyl.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#b45309' }));
    defs.appendChild(towerCyl);

    var wallGrad = svgEl('linearGradient', { id: bp + 'wall', x1: '0', y1: '0', x2: '0', y2: '1' });
    wallGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef08a' }));
    wallGrad.appendChild(svgEl('stop', { offset: '58%', 'stop-color': '#f59e0b' }));
    wallGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#b45309' }));
    defs.appendChild(wallGrad);
    castle.appendChild(defs);

    // Golden aura halo + subtle sunbeams behind the fort
    castle.appendChild(svgEl('circle', { cx: 56, cy: 46, r: 46, fill: 'url(#' + bp + 'glow)' }));
    [
      'M56 46 L20 10 L36 6 Z',
      'M56 46 L92 10 L76 6 Z',
      'M56 46 L8 36 L14 22 Z',
      'M56 46 L104 36 L98 22 Z'
    ].forEach(function (rayD) {
      castle.appendChild(svgEl('path', { d: rayD, fill: '#fef9c3', opacity: '0.26' }));
    });

    // Fort base stone plinth shadow
    castle.appendChild(svgEl('ellipse', { cx: 56, cy: 86, rx: 40, ry: 7, fill: 'rgba(120, 53, 15, 0.32)' }));

    // Rear upper citadel keep
    castle.appendChild(svgEl('rect', { x: 35, y: 29, width: 42, height: 54, rx: 3, fill: 'url(#' + bp + 'cyl)', stroke: '#92400e', 'stroke-width': 1.5 }));
    // Keep battlements
    [35, 45, 55, 65].forEach(function (bx) {
      castle.appendChild(svgEl('rect', { x: bx, y: 23, width: 7, height: 7, rx: 1, fill: '#fef08a', stroke: '#92400e', 'stroke-width': 1.2 }));
    });
    // Glowing keep lancet windows
    castle.appendChild(svgEl('rect', { x: 43, y: 36, width: 6, height: 11, rx: 3, fill: '#fffbeb', stroke: '#b45309', 'stroke-width': 1 }));
    castle.appendChild(svgEl('rect', { x: 63, y: 36, width: 6, height: 11, rx: 3, fill: '#fffbeb', stroke: '#b45309', 'stroke-width': 1 }));

    // Front curtain wall spanning left-to-right bastions
    castle.appendChild(svgEl('rect', { x: 25, y: 50, width: 62, height: 35, rx: 2, fill: 'url(#' + bp + 'wall)', stroke: '#92400e', 'stroke-width': 1.4 }));
    // Curtain battlements
    [32, 42, 52, 62, 72].forEach(function (cx) {
      castle.appendChild(svgEl('rect', { x: cx, y: 45, width: 7, height: 6, rx: 1, fill: '#fef9c3', stroke: '#92400e', 'stroke-width': 1.1 }));
    });
    // Stone masonry texture lines
    castle.appendChild(svgEl('path', { d: 'M32 60 H46 M66 60 H80 M35 72 H43 M69 72 H78', stroke: 'rgba(120, 53, 15, 0.35)', 'stroke-width': 1.2 }));

    // Left & Right 3D Cylindrical Bastion Towers with flared crowns & flags
    [13, 77].forEach(function (tx, ti) {
      var poleX = tx + 11;
      // Flagpole + fluttering pennant
      castle.appendChild(svgEl('line', { x1: poleX, y1: 18, x2: poleX, y2: 36, stroke: '#78350f', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
      castle.appendChild(svgEl('polygon', {
        points: ti === 0
          ? poleX + ',19 ' + (poleX + 11) + ',23 ' + poleX + ',27'
          : poleX + ',19 ' + (poleX - 11) + ',23 ' + poleX + ',27',
        fill: '#ef4444', stroke: '#991b1b', 'stroke-width': 0.9, 'stroke-linejoin': 'round'
      }));
      // Cylindrical bastion body
      castle.appendChild(svgEl('rect', { x: tx, y: 40, width: 22, height: 46, rx: 4, fill: 'url(#' + bp + 'cyl)', stroke: '#92400e', 'stroke-width': 1.5 }));
      // Flared stone crown parapet
      castle.appendChild(svgEl('rect', { x: tx - 2, y: 35, width: 26, height: 7, rx: 2, fill: '#fef08a', stroke: '#92400e', 'stroke-width': 1.3 }));
      [tx - 1, tx + 8, tx + 17].forEach(function (mx) {
        castle.appendChild(svgEl('rect', { x: mx, y: 31, width: 5, height: 5, rx: 0.8, fill: '#fef9c3', stroke: '#92400e', 'stroke-width': 1 }));
      });
      // Arrow slit
      castle.appendChild(svgEl('rect', { x: tx + 9, y: 49, width: 4, height: 10, rx: 2, fill: '#78350f' }));
    });

    // Arched oak timber fort gate with portcullis arch trim
    castle.appendChild(svgEl('path', {
      d: 'M46 85 V65 A10 10 0 0 1 66 65 V85 Z',
      fill: '#78350f', stroke: '#451a03', 'stroke-width': 1.8
    }));
    castle.appendChild(svgEl('line', { x1: 56, y1: 55, x2: 56, y2: 85, stroke: '#451a03', 'stroke-width': 1.4 }));
    castle.appendChild(svgEl('path', { d: 'M49 69 H63 M49 77 H63', stroke: '#92400e', 'stroke-width': 1.1 }));

    // Ornate Golden Trophy Cup perched atop the center keep
    castle.appendChild(svgEl('path', { d: 'M44 9 C38 9, 38 18, 46 19', fill: 'none', stroke: '#b45309', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    castle.appendChild(svgEl('path', { d: 'M68 9 C74 9, 74 18, 66 19', fill: 'none', stroke: '#b45309', 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
    castle.appendChild(svgEl('path', { d: 'M45 6 H67 L64 18 C62 22, 50 22, 48 18 Z', fill: '#fef08a', stroke: '#b45309', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }));
    castle.appendChild(svgEl('rect', { x: 53.5, y: 20, width: 5, height: 4, fill: '#d97706' }));
    castle.appendChild(svgEl('path', { d: 'M50 8 H54 L53 16 H50 Z', fill: '#ffffff', opacity: '0.65' }));
    // Twin trophy sparkles
    castle.appendChild(svgEl('path', { d: 'M36 6 L37.5 10 L41.5 11.5 L37.5 13 L36 17 L34.5 13 L30.5 11.5 L34.5 10 Z', fill: '#ffffff', opacity: '0.92' }));
    castle.appendChild(svgEl('path', { d: 'M76 5 L77 8 L80 9 L77 10 L76 13 L75 10 L72 9 L75 8 Z', fill: '#fef08a', opacity: '0.92' }));
    return castle;
  }

  function sampleCubicSeg(p0, p1, p2, p3, steps) {
    var pts = [];
    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var mt = 1 - t;
      var x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
      var y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
      var dx = 3 * mt * mt * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
      var dy = 3 * mt * mt * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
      pts.push({ x: x, y: y, dx: dx, dy: dy });
    }
    return pts;
  }

  function buildArenaRoadPolygon(extraPad) {
    // Silky-smooth cubic Bezier centerline passing right through START -> 1 -> 2 -> 3 -> 4 -> BOSS
    var segs = [
      [[146, 566], [148, 514], [304, 502], [304, 446]],
      [[304, 446], [304, 396], [132, 404], [132, 348]],
      [[132, 348], [132, 298], [304, 314], [304, 264]],
      [[304, 264], [304, 218], [132, 226], [132, 178]],
      [[132, 178], [132, 136], [255, 144], [255, 112]]
    ];
    var samples = [];
    segs.forEach(function (s, idx) {
      var arr = sampleCubicSeg(s[0], s[1], s[2], s[3], 14);
      if (idx > 0) arr.shift();
      samples = samples.concat(arr);
    });

    var leftPts = [];
    var rightPts = [];
    var total = samples.length - 1;
    for (var i = 0; i <= total; i++) {
      var pt = samples[i];
      var t = 1 - i / total; // 1 at bottom START -> 0 at top BOSS
      var hw = 18 + t * 24 + extraPad * (0.62 + t * 0.38);
      var len = Math.sqrt(pt.dx * pt.dx + pt.dy * pt.dy) || 1;
      var nx = -pt.dy / len;
      var ny = pt.dx / len;
      leftPts.push((pt.x + nx * hw).toFixed(1) + ',' + (pt.y + ny * hw).toFixed(1));
      rightPts.unshift((pt.x - nx * hw).toFixed(1) + ',' + (pt.y - ny * hw).toFixed(1));
    }
    return leftPts.concat(rightPts).join(' ');
  }

  function appendShrubCluster(svg, cx, cy, scale) {
    var g = svgEl('g', { transform: 'translate(' + cx + ' ' + cy + ') scale(' + (scale || 1) + ')' });
    g.appendChild(svgEl('ellipse', { cx: 2, cy: 5, rx: 24, ry: 9, fill: 'rgba(20, 83, 45, 0.22)' }));
    g.appendChild(svgEl('ellipse', { cx: 0, cy: 0, rx: 21, ry: 11, fill: '#358c3c', stroke: '#1f6326', 'stroke-width': 1.2 }));
    g.appendChild(svgEl('circle', { cx: -9, cy: -3, r: 8.5, fill: '#4ab64d' }));
    g.appendChild(svgEl('circle', { cx: 9, cy: -2, r: 7.5, fill: '#4ab64d' }));
    g.appendChild(svgEl('circle', { cx: 0, cy: -6, r: 9.5, fill: '#6cd262' }));
    g.appendChild(svgEl('path', { d: 'M-5 -10 Q0 -14 6 -10', fill: 'none', stroke: '#bef264', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: '0.75' }));
    g.appendChild(svgEl('circle', { cx: -4, cy: -2, r: 2.1, fill: '#fef08a' }));
    g.appendChild(svgEl('circle', { cx: 5, cy: 0, r: 1.9, fill: '#ffffff' }));
    svg.appendChild(g);
  }

  function buildArenaScenicSVG(level) {
    var th = ARENA_THEMES[level] || ARENA_THEMES[1];
    charCounter += 1;
    var ap = 'ar_' + charCounter + '_';
    var svg = svgEl('svg', {
      viewBox: '0 0 440 560',
      preserveAspectRatio: 'none',
      class: 'arena-scenic-svg',
      'aria-hidden': 'true'
    });

    var defs = svgEl('defs');
    var skyGrad = svgEl('linearGradient', { id: ap + 'sky', x1: '0', y1: '0', x2: '0', y2: '1' });
    skyGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': th.skyTop }));
    skyGrad.appendChild(svgEl('stop', { offset: '55%', 'stop-color': th.skyMid }));
    skyGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': th.skyBot }));
    defs.appendChild(skyGrad);

    var hillGrad = svgEl('linearGradient', { id: ap + 'hill', x1: '0', y1: '0', x2: '0', y2: '1' });
    hillGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': th.hill1 }));
    hillGrad.appendChild(svgEl('stop', { offset: '52%', 'stop-color': th.hill2 }));
    hillGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': th.hillDeep }));
    defs.appendChild(hillGrad);

    var bossGlow = svgEl('radialGradient', { id: ap + 'bossGlow', cx: '50%', cy: '50%', r: '50%' });
    bossGlow.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#fef08a', 'stop-opacity': '0.88' }));
    bossGlow.appendChild(svgEl('stop', { offset: '55%', 'stop-color': '#fde047', 'stop-opacity': '0.28' }));
    bossGlow.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#fde047', 'stop-opacity': '0' }));
    defs.appendChild(bossGlow);
    svg.appendChild(defs);

    // Rich daytime or cosmic sky background
    svg.appendChild(svgEl('rect', { x: 0, y: 0, width: 440, height: 220, fill: 'url(#' + ap + 'sky)' }));

    // Soft radial sun/trophy halo behind mountain-grounded BOSS summit
    svg.appendChild(svgEl('circle', { cx: 255, cy: 138, r: 96, fill: 'url(#' + ap + 'bossGlow)' }));

    // Far sunlit hill ridge rising gently behind the lowered BOSS terrace so fort & disc rest solidly ON the mountain
    svg.appendChild(svgEl('path', {
      d: 'M0 132 Q115 96 255 92 Q365 96 440 128 L440 560 L0 560 Z',
      fill: th.hill1
    }));
    svg.appendChild(svgEl('path', {
      d: 'M0 170 Q155 136 275 154 T440 148 L440 560 L0 560 Z',
      fill: 'url(#' + ap + 'hill)'
    }));
    // Soft sunbeams/grass contour bands across the hillside + mountain-peak grass terrace shadow under BOSS
    svg.appendChild(svgEl('path', {
      d: 'M0 305 Q140 272 280 310 T440 292 L440 370 Q290 388 150 352 T0 368 Z',
      fill: th.hill1, opacity: '0.28'
    }));
    svg.appendChild(svgEl('path', {
      d: 'M0 445 Q170 412 315 450 T440 434 L440 560 L0 560 Z',
      fill: th.hillDeep, opacity: '0.45'
    }));
    svg.appendChild(svgEl('ellipse', {
      cx: 255, cy: 170, rx: 64, ry: 20, fill: 'rgba(20, 83, 45, 0.24)'
    }));

    // Perspective 3D cobblestone winding road (START -> 1 -> 2 -> 3 -> 4 -> grounded BOSS summit)
    var arenaSegs = [
      [[148, 566], [150, 514], [304, 512], [304, 460]],
      [[304, 460], [304, 412], [132, 422], [132, 376]],
      [[132, 376], [132, 326], [304, 344], [304, 298]],
      [[304, 298], [304, 250], [132, 268], [132, 222]],
      [[132, 222], [132, 178], [255, 190], [255, 160]]
    ];
    var arSamples = [];
    arenaSegs.forEach(function (sg, idx) {
      var arr = sampleCubicSeg(sg[0], sg[1], sg[2], sg[3], 14);
      if (idx > 0) arr.shift();
      arSamples = arSamples.concat(arr);
    });

    function buildArPoly(extraPad) {
      var lPts = [];
      var rPts = [];
      var tot = arSamples.length - 1;
      for (var ai = 0; ai <= tot; ai++) {
        var pt = arSamples[ai];
        var at = 1 - ai / tot;
        var hw = 18 + at * 25 + extraPad * (0.58 + at * 0.42);
        var len = Math.sqrt(pt.dx * pt.dx + pt.dy * pt.dy) || 1;
        var nx = -pt.dy / len;
        var ny = pt.dx / len;
        lPts.push((pt.x + nx * hw).toFixed(1) + ',' + (pt.y + ny * hw).toFixed(1));
        rPts.unshift((pt.x - nx * hw).toFixed(1) + ',' + (pt.y - ny * hw).toFixed(1));
      }
      return lPts.concat(rPts).join(' ');
    }

    svg.appendChild(svgEl('polygon', { points: buildArPoly(10), fill: '#a68d6b' }));
    svg.appendChild(svgEl('polygon', { points: buildArPoly(4), fill: th.curb }));
    svg.appendChild(svgEl('polygon', { points: buildArPoly(0), fill: th.road }));
    svg.appendChild(svgEl('polygon', { points: buildArPoly(-10), fill: '#fffaf0', opacity: '0.62' }));

    // 3D perspective cobblestone pavers rotated smoothly along the winding S-curve
    for (var asIdx = 2; asIdx < arSamples.length - 2; asIdx += 3) {
      var spt = arSamples[asIdx];
      var sat = 1 - asIdx / (arSamples.length - 1);
      var slen = Math.sqrt(spt.dx * spt.dx + spt.dy * spt.dy) || 1;
      var snx = -spt.dy / slen;
      var sny = spt.dx / slen;
      var sang = (Math.atan2(spt.dy, spt.dx) * 180) / Math.PI;
      var sw = 9 + sat * 14;
      var sh = 4 + sat * 5.5;
      var spread = 6 + sat * 11;
      [-spread, spread].forEach(function (off, li) {
        var stagger = (asIdx % 2 === 0 ? 0.22 : -0.22) * off;
        var sxPos = spt.x + snx * (off + stagger) - sw * 0.5;
        var syPos = spt.y + sny * (off + stagger) - sh * 0.5;
        svg.appendChild(svgEl('rect', {
          x: sxPos.toFixed(1),
          y: syPos.toFixed(1),
          width: sw.toFixed(1),
          height: sh.toFixed(1),
          rx: (2 + sat * 2).toFixed(1),
          fill: (li + asIdx) % 2 === 0 ? '#dcc7a6' : '#cfb48e',
          stroke: th.pebble,
          'stroke-width': (0.7 + sat * 0.5).toFixed(2),
          opacity: '0.82',
          transform: 'rotate(' + sang.toFixed(1) + ' ' + (sxPos + sw * 0.5).toFixed(1) + ' ' + (syPos + sh * 0.5).toFixed(1) + ')'
        }));
      });
    }

    // Glowing dotted quest trail along path center (like Level Page)
    var arTrailD = arSamples.map(function (pt, idx) {
      return (idx === 0 ? 'M ' : ' L ') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1);
    }).join('');
    svg.appendChild(svgEl('path', {
      d: arTrailD, fill: 'none', stroke: 'rgba(253, 224, 71, 0.34)', 'stroke-width': '8', 'stroke-linecap': 'round'
    }));
    svg.appendChild(svgEl('path', {
      d: arTrailD, fill: 'none', stroke: '#fef08a', 'stroke-width': '2.8', 'stroke-dasharray': '5 8', 'stroke-linecap': 'round'
    }));

    if (th.pine) {
      // Back-row pines behind cottage/hillside first for natural painter's depth
      appendLowPolyPine(svg, 68, 166, 0.56);
      appendLowPolyPine(svg, 392, 208, 0.58);
      appendLowPolyCottage(svg, 338, 224, 0.96);
      svg.appendChild(svgEl('circle', { cx: 355, cy: 174, r: 4.5, fill: 'rgba(255,255,255,0.82)' }));
      svg.appendChild(svgEl('circle', { cx: 363, cy: 162, r: 6.2, fill: 'rgba(255,255,255,0.62)' }));

      // Midground & foreground sculpted pines framing the path
      [
        [52, 296, 0.66],
        [390, 372, 0.72],
        [50, 520, 0.84],
        [392, 514, 0.82]
      ].forEach(function (t) {
        appendLowPolyPine(svg, t[0], t[1], t[2]);
      });

      // Sculpted flowering green shrubs & tiny wildflowers
      appendShrubCluster(svg, 46, 404, 0.92);
      appendShrubCluster(svg, 384, 434, 0.88);
      appendShrubCluster(svg, 396, 250, 0.76);

      [[202, 466], [244, 344], [192, 260], [280, 178], [108, 444], [84, 536], [336, 488]].forEach(function (fl) {
        svg.appendChild(svgEl('circle', { cx: fl[0], cy: fl[1], r: 2.7, fill: '#ffffff', opacity: '0.9' }));
        svg.appendChild(svgEl('circle', { cx: fl[0] + 9, cy: fl[1] + 5, r: 2.3, fill: '#fef08a', opacity: '0.95' }));
      });
      appendLowPolyRock(svg, 346, 536, 0.92);
      appendLowPolyRock(svg, 78, 448, 0.82);
    } else {
      [
        [54, 510, 1.0, '#38bdf8'], [388, 505, 1.0, '#c084fc'], [382, 355, 0.85, '#38bdf8'],
        [58, 275, 0.8, '#f472b6'], [380, 195, 0.75, '#facc15'], [72, 150, 0.7, '#38bdf8']
      ].forEach(function (c) {
        appendCosmicCrystal(svg, c[0], c[1], c[2], c[3]);
      });
    }

    return svg;
  }

  function renderLadderScene(container, level, completedRungs, wobble) {
    var existingLevel = Number(container.getAttribute('data-arena-level'));
    var world3d = container.querySelector('.tower-3d-world');

    if (!world3d || existingLevel !== level) {
      container.className = 'ladder-stage sky-' + level;
      container.setAttribute('data-arena-level', String(level));
      container.innerHTML = '';

      var deco = el('div', 'tower-sky-deco');
      if (level >= 7) {
        for (var s = 0; s < 16; s++) {
          var st = el('span', 'sky-star');
          st.style.left = ((s * 23 + 9) % 92) + '%';
          st.style.top = ((s * 17 + 4) % 30) + '%';
          deco.appendChild(st);
        }
      }
      if (level <= 7) {
        var cloudTint = level >= 5 ? 'dusk' : 'day';
        [
          { cls: 'c1', w: 124, h: 62, v: 0 },
          { cls: 'c2', w: 98, h: 50, v: 1 }
        ].forEach(function (cfg) {
          var cw = el('div', 'sky-cloud-wrap ' + cfg.cls);
          cw.appendChild(createRealisticCloudSVG(cfg.w, cfg.h, cfg.v, cloudTint));
          deco.appendChild(cw);
        });
      }
      container.appendChild(deco);
      container.appendChild(buildArenaScenicSVG(level));

      world3d = el('div', 'tower-3d-world');
      world3d.setAttribute('role', 'img');

      ARENA_PLATFORMS.forEach(function (pos) {
        var plat = el('div', 'plat-3d' + (pos.flag ? ' boss-pad' : ''));
        plat.setAttribute('data-step', String(pos.step));
        plat.style.bottom = pos.bottom + '%';
        plat.style.left = pos.left + '%';

        var gemEl = el('div', 'plat-gem');
        if (pos.flag) {
          gemEl.appendChild(createBossCastleSVG());
        } else {
          gemEl.appendChild(createArenaGemSVG(pos.step));
        }
        plat.appendChild(gemEl);

        var topFace = el('div', 'plat-top');
        topFace.appendChild(el('span', 'plat-num', pos.flag ? 'BOSS' : String(pos.step)));
        plat.appendChild(topFace);
        world3d.appendChild(plat);
      });

      var basePad = el('div', 'plat-3d base-pad');
      basePad.style.bottom = '3%';
      basePad.style.left = '34%';
      basePad.appendChild(el('div', 'plat-top', 'START'));
      world3d.appendChild(basePad);

      var botWrap = el('div', 'tower-bot');
      botWrap.appendChild(createBotSVG());
      world3d.appendChild(botWrap);

      var climberWrap = el('div', 'tower-climber idle-bob');
      climberWrap.appendChild(createClimberSVG(1.18));
      world3d.appendChild(climberWrap);

      container.appendChild(world3d);
    }

    world3d.setAttribute('aria-label', '3D adventure stage ' + completedRungs + ' of 5');

    // Update platform states smoothly without destroying DOM
    var plats = world3d.querySelectorAll('.plat-3d[data-step]');
    for (var i = 0; i < plats.length; i++) {
      var stNum = Number(plats[i].getAttribute('data-step'));
      plats[i].classList.toggle('done', stNum <= completedRungs);
      plats[i].classList.toggle('active-plat', stNum === completedRungs + 1);
    }

    var climberPos = { bottom: 5, left: 34 };
    if (completedRungs >= 1 && completedRungs <= 5) {
      var match = ARENA_PLATFORMS[5 - completedRungs];
      climberPos = { bottom: match.bottom + 3, left: match.left };
    }

    var cWrap = world3d.querySelector('.tower-climber');
    if (cWrap) {
      cWrap.style.bottom = climberPos.bottom + '%';
      cWrap.style.left = climberPos.left + '%';
      cWrap.classList.remove('wobble');
      if (wobble) {
        void cWrap.offsetWidth;
        cWrap.classList.add('wobble');
      }
    }

    var bWrap = world3d.querySelector('.tower-bot');
    if (bWrap) {
      var targetStep = Math.min(5, completedRungs + 1);
      if (targetStep === 1) {
        // Hover gracefully over road bend between Pad 1 and Pad 2
        bWrap.style.bottom = '24%';
        bWrap.style.left = '45%';
      } else {
        var targetPlat = ARENA_PLATFORMS[5 - targetStep];
        bWrap.style.bottom = (targetPlat.bottom + 8) + '%';
        bWrap.style.left = (targetPlat.left > 50 ? targetPlat.left - 22 : targetPlat.left + 22) + '%';
      }
    }
  }

  function spawnArenaBurst(fxLayer, labelText) {
    if (!fxLayer) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var pop = el('div', 'arena-score-pop', labelText);
    fxLayer.appendChild(pop);
    setTimeout(function () {
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 1150);

    var colors = ['#facc15', '#38bdf8', '#4ade80', '#f472b6'];
    for (var i = 0; i < 12; i++) {
      var spark = el('span', 'arena-spark');
      var angle = (i / 12) * Math.PI * 2;
      spark.style.setProperty('--dx', (Math.cos(angle) * 75).toFixed(1) + 'px');
      spark.style.setProperty('--dy', (Math.sin(angle) * 75).toFixed(1) + 'px');
      spark.style.backgroundColor = colors[i % colors.length];
      fxLayer.appendChild(spark);
      (function (node) {
        setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 700);
      })(spark);
    }
  }

  function renderBadges(container, earnedIds, includeTrophy, hasChampion) {
    container.innerHTML = '';
    BADGE_INFO.forEach(function (b) {
      var earned = earnedIds.indexOf(b.id) !== -1;
      var card = el('div', 'badge-card ' + (earned ? 'earned' : 'locked'));
      card.appendChild(el('span', 'badge-icon', b.icon));
      var txt = el('div', 'badge-text');
      txt.appendChild(el('strong', '', b.name + (earned ? ' ✓' : '')));
      txt.appendChild(el('span', '', b.desc));
      card.appendChild(txt);
      container.appendChild(card);
    });

    if (includeTrophy) {
      var tCard = el('div', 'badge-card ' + (hasChampion ? 'earned' : 'locked'));
      tCard.appendChild(el('span', 'badge-icon', '🏆'));
      var tTxt = el('div', 'badge-text');
      tTxt.appendChild(el('strong', '', 'Python Champion' + (hasChampion ? ' ✓' : '')));
      tTxt.appendChild(el('span', '', 'Conquer all 10 Python Levels'));
      tCard.appendChild(tTxt);
      container.appendChild(tCard);
    }
  }

  function renderTrophySVG(container) {
    container.innerHTML = '';
    var svg = svgEl('svg', { viewBox: '0 0 140 140', width: 112, height: 112 });
    svg.appendChild(svgEl('circle', { cx: 70, cy: 66, r: 58, fill: '#fef3c7', stroke: '#f59e0b', 'stroke-width': 4 }));
    svg.appendChild(svgEl('path', { d: 'M38 42 C22 42, 22 68, 42 70', fill: 'none', stroke: '#d97706', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { d: 'M102 42 C118 42, 118 68, 98 70', fill: 'none', stroke: '#d97706', 'stroke-width': 6, 'stroke-linecap': 'round' }));
    svg.appendChild(svgEl('path', { d: 'M38 36 L102 36 L94 78 C91 90, 49 90, 46 78 Z', fill: '#fbbf24', stroke: '#b45309', 'stroke-width': 3 }));
    svg.appendChild(svgEl('rect', { x: 63, y: 86, width: 14, height: 18, fill: '#d97706' }));
    svg.appendChild(svgEl('rect', { x: 44, y: 102, width: 52, height: 12, rx: 4, fill: '#b45309' }));
    svg.appendChild(svgEl('polygon', {
      points: '70,45 73.5,53 82,53.8 75.5,59.5 77.5,68 70,63.5 62.5,68 64.5,59.5 58,53.8 66.5,53',
      fill: '#ffffff'
    }));
    container.appendChild(svg);
  }

  function spawnConfetti(container) {
    container.innerHTML = '';
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    var colors = ['#f59e0b', '#38bdf8', '#10b981', '#ec4899', '#8b5cf6', '#facc15'];
    for (var i = 0; i < 48; i++) {
      var piece = el('div', 'confetti-piece');
      piece.style.left = (Math.random() * 100).toFixed(2) + '%';
      piece.style.backgroundColor = colors[i % colors.length];
      piece.style.animationDuration = (2.4 + Math.random() * 2.2).toFixed(2) + 's';
      piece.style.animationDelay = (Math.random() * 1.1).toFixed(2) + 's';
      container.appendChild(piece);
    }
  }

  function roadCenterX(y) {
    var t = (y - 180) / 1960;
    return 600 + Math.sin(t * Math.PI * 3.15 + 0.55) * (78 + t * 48);
  }

  function roadHalfW(y) {
    var t = Math.max(0, Math.min(1, (y - 180) / 1960));
    return 40 + t * 52;
  }

  function buildTaperingRoadPolygon(yStart, yEnd, step, extraPad) {
    var leftPts = [];
    var rightPts = [];
    for (var y = yStart; y <= yEnd; y += step) {
      var t = Math.max(0, Math.min(1, (y - 180) / 1960));
      var cx = roadCenterX(y);
      var hw = roadHalfW(y) + extraPad * (0.55 + t * 0.65);
      leftPts.push((cx - hw).toFixed(1) + ',' + y);
      rightPts.unshift((cx + hw).toFixed(1) + ',' + y);
    }
    return leftPts.concat(rightPts).join(' ');
  }

  function appendLowPolyPine(svg, cx, cy, scale) {
    var g = svgEl('g', { transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') scale(' + scale.toFixed(2) + ')' });
    // Soft ground shadow
    g.appendChild(svgEl('ellipse', { cx: 4, cy: 7, rx: 34, ry: 11, fill: 'rgba(20, 83, 45, 0.2)' }));
    // Rounded warm bark trunk
    g.appendChild(svgEl('path', {
      d: 'M-6.5 3 L-4.5 -17 L4.5 -17 L6.5 3 Q0 6.5 -6.5 3 Z',
      fill: '#754b2c'
    }));
    g.appendChild(svgEl('path', { d: 'M-4.5 2 L-3 -16 L0 -16 L-0.5 4 Z', fill: '#94613c', opacity: '0.7' }));

    // 4 Soft, plush, rounded evergreen tiers (less sharp tips & gentler edges)
    var tiers = [
      { yTop: -50, yMid: -32, yBot: -9, w: 38, base: '#349b50', hi: '#62cf6a', shade: '#24783b' },
      { yTop: -71, yMid: -54, yBot: -33, w: 32, base: '#3ca858', hi: '#6fdc76', shade: '#298442' },
      { yTop: -92, yMid: -76, yBot: -56, w: 25, base: '#45b462', hi: '#7ce382', shade: '#30904b' },
      { yTop: -112, yMid: -98, yBot: -81, w: 17, base: '#50c06c', hi: '#8eeb92', shade: '#389c54' }
    ];
    tiers.forEach(function (tr) {
      var w = tr.w;
      // Softly rounded apex + smooth billowing branch lobes instead of sharp spike points
      var softD =
        'M -4 ' + (tr.yTop + 2) +
        ' Q 0 ' + (tr.yTop - 3) + ' 4 ' + (tr.yTop + 2) +
        ' Q ' + (w * 0.58).toFixed(1) + ' ' + tr.yMid + ' ' + (w - 2) + ' ' + (tr.yBot - 2) +
        ' Q ' + (w + 2) + ' ' + (tr.yBot + 4) + ' ' + (w * 0.65).toFixed(1) + ' ' + (tr.yBot + 5) +
        ' Q ' + (w * 0.32).toFixed(1) + ' ' + (tr.yBot + 3) + ' ' + (w * 0.16).toFixed(1) + ' ' + (tr.yBot + 6) +
        ' Q 0 ' + (tr.yBot + 8) + ' ' + (-w * 0.16).toFixed(1) + ' ' + (tr.yBot + 6) +
        ' Q ' + (-w * 0.32).toFixed(1) + ' ' + (tr.yBot + 3) + ' ' + (-w * 0.65).toFixed(1) + ' ' + (tr.yBot + 5) +
        ' Q ' + (-w - 2) + ' ' + (tr.yBot + 4) + ' ' + (-w + 2) + ' ' + (tr.yBot - 2) +
        ' Q ' + (-w * 0.58).toFixed(1) + ' ' + tr.yMid + ' -4 ' + (tr.yTop + 2) + ' Z';
      g.appendChild(svgEl('ellipse', { cx: 0, cy: tr.yBot + 4, rx: w * 0.72, ry: 4.5, fill: 'rgba(15, 65, 30, 0.18)' }));
      g.appendChild(svgEl('path', {
        d: softD,
        fill: tr.base,
        stroke: 'rgba(22, 83, 45, 0.25)',
        'stroke-width': 1,
        'stroke-linejoin': 'round'
      }));
      // Soft sunlit left highlight
      g.appendChild(svgEl('path', {
        d: 'M -3 ' + (tr.yTop + 3) +
           ' Q ' + (-w * 0.5).toFixed(1) + ' ' + (tr.yMid + 1) + ' ' + (-w + 4) + ' ' + (tr.yBot - 1) +
           ' Q ' + (-w * 0.45).toFixed(1) + ' ' + (tr.yBot + 4.5) + ' -2 ' + (tr.yBot + 2.5) + ' Z',
        fill: tr.hi,
        opacity: '0.68'
      }));
      // Soft shaded right side
      g.appendChild(svgEl('path', {
        d: 'M 3 ' + (tr.yTop + 3) +
           ' L 2 ' + (tr.yBot + 3) +
           ' Q ' + (w * 0.48).toFixed(1) + ' ' + (tr.yBot + 5) + ' ' + (w - 3) + ' ' + (tr.yBot - 0.5) +
           ' Q ' + (w * 0.5).toFixed(1) + ' ' + tr.yMid + ' 3 ' + (tr.yTop + 3) + ' Z',
        fill: tr.shade,
        opacity: '0.58'
      }));
    });
    svg.appendChild(g);
  }

  function appendLowPolyCottage(svg, cx, cy, scale) {
    var g = svgEl('g', { transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') scale(' + scale.toFixed(2) + ')' });
    g.appendChild(svgEl('ellipse', { cx: 3, cy: 5, rx: 32, ry: 10, fill: 'rgba(20, 83, 45, 0.24)' }));
    // Chimney
    g.appendChild(svgEl('rect', { x: 10, y: -44, width: 8, height: 18, rx: 1.5, fill: '#b91c1c', stroke: '#7f1d1d', 'stroke-width': 1.2 }));
    g.appendChild(svgEl('rect', { x: 8.5, y: -46, width: 11, height: 4, rx: 1.2, fill: '#991b1b' }));
    // Cream stucco wall + timber base trim
    g.appendChild(svgEl('rect', { x: -20, y: -24, width: 40, height: 26, rx: 2, fill: '#fffdf5', stroke: '#cbd5e1', 'stroke-width': 1.4 }));
    g.appendChild(svgEl('rect', { x: -20, y: -24, width: 40, height: 6, fill: 'rgba(15, 23, 42, 0.08)' }));
    // Terracotta overhang roof + crisp sunlit ridge
    g.appendChild(svgEl('path', {
      d: 'M-26 -21 L0 -46 L26 -21 L21 -18 L0 -38 L-21 -18 Z',
      fill: '#fb923c', stroke: '#9a3412', 'stroke-width': 1.3, 'stroke-linejoin': 'round'
    }));
    g.appendChild(svgEl('polygon', {
      points: '-24,-22 0,-45 24,-22',
      fill: '#ef4444', stroke: '#991b1b', 'stroke-width': 1.4, 'stroke-linejoin': 'round'
    }));
    g.appendChild(svgEl('polygon', { points: '0,-45 24,-22 0,-22', fill: 'rgba(127, 29, 29, 0.22)' }));
    // Arched oak door + warm glowing window
    g.appendChild(svgEl('path', { d: 'M-13 2 V-11 A5.5 5.5 0 0 1 -2 -11 V2 Z', fill: '#92400e', stroke: '#451a03', 'stroke-width': 1.2 }));
    g.appendChild(svgEl('circle', { cx: -4.5, cy: -5, r: 1.1, fill: '#fde047' }));
    g.appendChild(svgEl('rect', { x: 4, y: -15, width: 10, height: 10, rx: 1.5, fill: '#fef08a', stroke: '#92400e', 'stroke-width': 1.3 }));
    g.appendChild(svgEl('line', { x1: 9, y1: -15, x2: 9, y2: -5, stroke: '#92400e', 'stroke-width': 1.1 }));
    g.appendChild(svgEl('line', { x1: 4, y1: -10, x2: 14, y2: -10, stroke: '#92400e', 'stroke-width': 1.1 }));
    // Chimney smoke puffs
    g.appendChild(svgEl('circle', { cx: 14, cy: -50, r: 3.4, fill: 'rgba(255, 255, 255, 0.78)' }));
    g.appendChild(svgEl('circle', { cx: 18, cy: -57, r: 4.4, fill: 'rgba(255, 255, 255, 0.56)' }));
    g.appendChild(svgEl('circle', { cx: 23, cy: -65, r: 5.2, fill: 'rgba(255, 255, 255, 0.34)' }));
    // Front hedge accents
    g.appendChild(svgEl('ellipse', { cx: -18, cy: 2, rx: 6, ry: 4, fill: '#4ade80' }));
    g.appendChild(svgEl('ellipse', { cx: 18, cy: 2, rx: 6, ry: 4, fill: '#4ade80' }));
    svg.appendChild(g);
  }

  function appendLowPolyRock(svg, cx, cy, scale) {
    var g = svgEl('g', { transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') scale(' + scale.toFixed(2) + ')' });
    g.appendChild(svgEl('ellipse', { cx: 2, cy: 7, rx: 17, ry: 5.5, fill: 'rgba(20, 83, 45, 0.22)' }));
    g.appendChild(svgEl('polygon', { points: '-15,5 -9,-10 3,-13 15,2 7,8 -10,8', fill: '#94a3b8', stroke: '#475569', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }));
    g.appendChild(svgEl('polygon', { points: '-9,-10 3,-13 1,-2 -13,1', fill: '#cbd5e1' }));
    g.appendChild(svgEl('polygon', { points: '3,-13 15,2 7,8 1,-2', fill: '#64748b' }));
    g.appendChild(svgEl('path', { d: 'M-12 7 L-10 2 L-8 7 M8 8 L10 3 L12 8', fill: 'none', stroke: '#3da859', 'stroke-width': 1.6, 'stroke-linecap': 'round' }));
    svg.appendChild(g);
  }

  function createMiniStarSVG(filled) {
    var svg = svgEl('svg', { viewBox: '0 0 24 24', width: 16, height: 16, class: 'station-star-svg', 'aria-hidden': 'true' });
    svg.appendChild(svgEl('polygon', {
      points: '12,2 15,8.6 22.2,9.4 16.8,14.2 18.4,21.4 12,17.6 5.6,21.4 7.2,14.2 1.8,9.4 9,8.6',
      fill: filled ? '#facc15' : '#cbd5e1',
      stroke: filled ? '#d97706' : '#94a3b8',
      'stroke-width': '1.6',
      'stroke-linejoin': 'round'
    }));
    return svg;
  }

  var MAP_GEM_SPECS = [
    { sym: 'star', t: '#fde047', b: '#b45309', br: '#fef9c3' },
    { sym: 'diamond', t: '#38bdf8', b: '#1d4ed8', br: '#bae6fd' },
    { sym: 'triangle', t: '#c084fc', b: '#6d28d9', br: '#f3e8ff' },
    { sym: 'flower', t: '#f472b6', b: '#be185d', br: '#fce7f3' },
    { sym: 'heart', t: '#4ade80', b: '#15803d', br: '#dcfce7' }
  ];

  /**
   * Renders a scrollable all-3D winding cobblestone road matching the PyQuest Cover Page:
   * twilight sky with 3D Moon + Ringed Planet, warm dusk clouds, distant summit castle,
   * glowing dotted energy trail, 3D extruded cylindrical pedestals & floating hex gems.
   */
  function renderRopeMap(container, saveData, levelMeta, onSelectLevel) {
    container.innerHTML = '';

    var VIEW_W = 1200;
    var VIEW_H = 2200;

    var bgSvg = svgEl('svg', {
      viewBox: '0 0 ' + VIEW_W + ' ' + VIEW_H,
      preserveAspectRatio: 'none',
      class: 'road-bg-svg',
      'aria-hidden': 'true'
    });

    var defs = svgEl('defs');
    var skyGrad = svgEl('linearGradient', { id: 'roadHorizonSky', x1: '0', y1: '0', x2: '0', y2: '1' });
    skyGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#070c26' }));
    skyGrad.appendChild(svgEl('stop', { offset: '36%', 'stop-color': '#182559' }));
    skyGrad.appendChild(svgEl('stop', { offset: '66%', 'stop-color': '#354e88' }));
    skyGrad.appendChild(svgEl('stop', { offset: '86%', 'stop-color': '#788eb5' }));
    skyGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#c7b8c9' }));
    defs.appendChild(skyGrad);

    var grassGrad = svgEl('linearGradient', { id: 'roadMeadowGrass', x1: '0', y1: '0', x2: '0', y2: '1' });
    grassGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': '#9bd84b' }));
    grassGrad.appendChild(svgEl('stop', { offset: '42%', 'stop-color': '#7acc41' }));
    grassGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': '#4c9430' }));
    defs.appendChild(grassGrad);

    appendSkyMoonAndPlanetDefs(defs, 'map');
    bgSvg.appendChild(defs);

    // Starry twilight horizon sky matching Cover Page
    bgSvg.appendChild(svgEl('rect', { x: 0, y: 0, width: VIEW_W, height: 320, fill: 'url(#roadHorizonSky)' }));
    appendTwilightStars(
      bgSvg,
      [
        [75, 42], [220, 28], [340, 62], [470, 32], [595, 44], [735, 30], [875, 58], [990, 36],
        [1135, 48], [160, 175], [305, 138], [520, 128], [760, 122], [930, 152], [1110, 172]
      ],
      [[84, 154], [405, 118], [898, 66], [1142, 108]]
    );

    // Soft atmospheric twilight cloud banks along distant horizon
    bgSvg.appendChild(svgEl('path', {
      d: 'M0 250 Q110 185 220 220 Q320 165 440 218 L440 310 L0 310 Z',
      fill: '#9f9cc2', opacity: '0.32'
    }));
    bgSvg.appendChild(svgEl('path', {
      d: 'M720 260 Q820 190 930 224 Q1035 168 1140 215 L1200 240 L1200 310 L720 310 Z',
      fill: '#9f9cc2', opacity: '0.34'
    }));

    append3DMoon(bgSvg, 'map', 142, 104, 0.94);
    append3DRingedPlanet(bgSvg, 'map', 1054, 114, 0.96);

    // Warm dusk cumulus clouds matching Cover Page
    var c1 = svgEl('g', { transform: 'translate(92 178) scale(0.84)', opacity: '0.94' });
    c1.appendChild(createRealisticCloudSVG(220, 110, 0, 'dusk'));
    bgSvg.appendChild(c1);
    var c2 = svgEl('g', { transform: 'translate(510 132) scale(0.56)', opacity: '0.74' });
    c2.appendChild(createRealisticCloudSVG(220, 110, 1, 'dusk'));
    bgSvg.appendChild(c2);
    var c3 = svgEl('g', { transform: 'translate(895 178) scale(0.82)', opacity: '0.92' });
    c3.appendChild(createRealisticCloudSVG(220, 110, 0, 'dusk'));
    bgSvg.appendChild(c3);

    // Distant misted twilight mountains + rolling 3D sunlit green hills & meadow terrain
    bgSvg.appendChild(svgEl('path', {
      d: 'M0 246 Q175 166 365 218 Q565 152 765 216 Q985 164 1200 222 L1200 325 L0 325 Z',
      fill: '#5e73a8', opacity: '0.45'
    }));
    bgSvg.appendChild(svgEl('path', {
      d: 'M0 248 Q300 196 600 224 T1200 206 L1200 325 L0 325 Z',
      fill: '#88cf46'
    }));
    bgSvg.appendChild(svgEl('path', {
      d: 'M0 268 Q340 224 680 262 T1200 242 L1200 2200 L0 2200 Z',
      fill: 'url(#roadMeadowGrass)'
    }));

    // Multi-tier sunlit hill ridges & warm meadow light pools for rich 3D terrain depth
    [
      { d: 'M0 560 Q320 485 680 565 T1200 525 L1200 725 L0 725 Z', col: '#a8ea66', op: '0.45' },
      { d: 'M0 1090 Q410 1015 790 1105 T1200 1045 L1200 1265 L0 1265 Z', col: '#a8ea66', op: '0.42' },
      { d: 'M0 1650 Q360 1580 740 1665 T1200 1610 L1200 1860 L0 1860 Z', col: '#9fe660', op: '0.45' }
    ].forEach(function (h) {
      bgSvg.appendChild(svgEl('path', { d: h.d, fill: h.col, opacity: h.op }));
    });

    // Sparkling alpine stream curving gently across the lower-mid meadow behind the road
    bgSvg.appendChild(svgEl('path', {
      d: 'M-20 1320 Q290 1275 610 1345 T1220 1295 L1220 1358 Q910 1405 605 1396 T-20 1372 Z',
      fill: '#38bdf8', opacity: '0.52'
    }));
    bgSvg.appendChild(svgEl('path', {
      d: 'M-20 1338 Q295 1296 610 1362 T1220 1315',
      fill: 'none', stroke: '#bae6fd', 'stroke-width': '6', opacity: '0.7'
    }));

    // Distant Golden Summit Fort at top of the horizon road + glowing summit aura + magic stars
    bgSvg.appendChild(svgEl('circle', {
      cx: roadCenterX(220), cy: 196, r: 102,
      fill: 'rgba(253, 224, 71, 0.34)'
    }));
    var topCastle = svgEl('g', { transform: 'translate(' + (roadCenterX(220) - 56).toFixed(1) + ' 158) scale(1.0)' });
    topCastle.appendChild(createBossCastleSVG());
    bgSvg.appendChild(topCastle);

    // Mid-climb floating cloud wisps near Cloud Bridge / Twilight Tower
    var midCloudL = svgEl('g', { transform: 'translate(36 880) scale(0.78)', opacity: '0.48' });
    midCloudL.appendChild(createRealisticCloudSVG(220, 110, 0, 'day'));
    bgSvg.appendChild(midCloudL);
    var midCloudR = svgEl('g', { transform: 'translate(935 720) scale(0.74)', opacity: '0.44' });
    midCloudR.appendChild(createRealisticCloudSVG(220, 110, 1, 'dusk'));
    bgSvg.appendChild(midCloudR);

    // Perspective 3D cobblestone winding road
    bgSvg.appendChild(svgEl('polygon', {
      points: buildTaperingRoadPolygon(225, 2200, 22, 22),
      fill: 'rgba(20, 83, 45, 0.2)'
    }));
    bgSvg.appendChild(svgEl('polygon', {
      points: buildTaperingRoadPolygon(225, 2200, 22, 18),
      fill: '#a68d6b'
    }));
    bgSvg.appendChild(svgEl('polygon', {
      points: buildTaperingRoadPolygon(225, 2200, 22, 0),
      fill: '#ebd9be'
    }));
    bgSvg.appendChild(svgEl('polygon', {
      points: buildTaperingRoadPolygon(232, 2200, 22, -16),
      fill: '#f7ead3',
      opacity: '0.78'
    }));

    // Individual perspective-scaled 3D cobblestone pavers along the road
    for (var pyStone = 250; pyStone <= 2175; pyStone += 26) {
      var stT = (pyStone - 180) / 1960;
      var stCx = roadCenterX(pyStone);
      var stHw = roadHalfW(pyStone) * 0.72;
      var tiltRad = Math.atan2(roadCenterX(pyStone + 10) - roadCenterX(pyStone - 10), 20);
      var tiltDeg = (tiltRad * 180) / Math.PI * 0.45;
      var stoneW = 18 + stT * 26;
      var stoneH = 7 + stT * 9;
      [-0.45, 0.45].forEach(function (lane, li) {
        var sxPos = stCx + lane * stHw + ((pyStone % 52 === 0 ? 1 : -1) * 4 * stT) - stoneW * 0.5;
        bgSvg.appendChild(svgEl('rect', {
          x: sxPos.toFixed(1),
          y: (pyStone - stoneH * 0.5).toFixed(1),
          width: stoneW.toFixed(1),
          height: stoneH.toFixed(1),
          rx: (3 + stT * 3).toFixed(1),
          fill: (li + Math.floor(pyStone / 26)) % 2 === 0 ? '#dcc7a6' : '#d2b892',
          stroke: '#b59974',
          'stroke-width': (1 + stT * 0.8).toFixed(2),
          transform: 'rotate(' + tiltDeg.toFixed(1) + ' ' + stCx.toFixed(1) + ' ' + pyStone + ')'
        }));
      });
    }

    // Timber footbridge rails where the road crosses the sparkling stream (y ~ 1355)
    var bridgeCx = roadCenterX(1355);
    var bridgeHw = roadHalfW(1355) + 12;
    [-bridgeHw, bridgeHw].forEach(function (bOff) {
      var bx = bridgeCx + bOff;
      bgSvg.appendChild(svgEl('rect', {
        x: (bx - 5).toFixed(1), y: 1318, width: 10, height: 76, rx: 3,
        fill: '#92400e', stroke: '#451a03', 'stroke-width': 1.5
      }));
      bgSvg.appendChild(svgEl('circle', { cx: bx.toFixed(1), cy: 1322, r: 6.5, fill: '#d97706', stroke: '#78350f', 'stroke-width': 1.2 }));
    });

    // Glowing dotted quest trail along the winding center (matching Cover Page energy line)
    var trailD = '';
    for (var yt = 1940; yt >= 320; yt -= 30) {
      trailD += (yt === 1940 ? 'M ' : ' L ') + roadCenterX(yt).toFixed(1) + ' ' + yt;
    }
    bgSvg.appendChild(svgEl('path', {
      d: trailD,
      fill: 'none',
      stroke: 'rgba(253, 224, 71, 0.42)',
      'stroke-width': '16',
      'stroke-linecap': 'round'
    }));
    bgSvg.appendChild(svgEl('path', {
      d: trailD,
      fill: 'none',
      stroke: '#fef08a',
      'stroke-width': '6',
      'stroke-dasharray': '12 18',
      'stroke-linecap': 'round'
    }));

    // Cozy cottages, adventure lantern waystones, wooden signposts, toadstools, shrubs & lush pines
    appendLowPolyCottage(bgSvg, 330, 315, 0.88);
    appendLowPolyCottage(bgSvg, 865, 345, 0.92);
    appendLowPolyCottage(bgSvg, 240, 1530, 1.04);
    appendLowPolyCottage(bgSvg, 965, 1795, 1.08);

    function appendMapLantern(cx, cy, sc) {
      var lg = svgEl('g', { transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') scale(' + sc.toFixed(2) + ')' });
      lg.appendChild(svgEl('ellipse', { cx: 2, cy: 4, rx: 14, ry: 5, fill: 'rgba(20,83,45,0.22)' }));
      lg.appendChild(svgEl('rect', { x: -4, y: -32, width: 8, height: 34, rx: 2, fill: '#78350f', stroke: '#451a03', 'stroke-width': 1 }));
      lg.appendChild(svgEl('rect', { x: -4, y: -30, width: 16, height: 5, rx: 2, fill: '#92400e' }));
      lg.appendChild(svgEl('circle', { cx: 11, cy: -21, r: 12, fill: 'rgba(253,224,71,0.34)' }));
      lg.appendChild(svgEl('rect', { x: 7, y: -25, width: 8, height: 10, rx: 2, fill: '#fef08a', stroke: '#b45309', 'stroke-width': 1.2 }));
      bgSvg.appendChild(lg);
    }

    function appendMapSignpost(cx, cy, sc, dir) {
      var sg = svgEl('g', { transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') scale(' + sc.toFixed(2) + ')' });
      sg.appendChild(svgEl('ellipse', { cx: 0, cy: 4, rx: 12, ry: 4.5, fill: 'rgba(20,83,45,0.22)' }));
      sg.appendChild(svgEl('rect', { x: -3.5, y: -30, width: 7, height: 32, rx: 2, fill: '#92400e', stroke: '#451a03', 'stroke-width': 1.1 }));
      var signPts = dir > 0 ? '-12,-28 12,-28 20,-21 12,-14 -12,-14' : '12,-28 -12,-28 -20,-21 -12,-14 12,-14';
      sg.appendChild(svgEl('polygon', { points: signPts, fill: '#f59e0b', stroke: '#78350f', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }));
      sg.appendChild(svgEl('circle', { cx: 0, cy: -21, r: 2, fill: '#fef3c7' }));
      bgSvg.appendChild(sg);
    }

    function appendMushroomCluster(cx, cy, sc) {
      var mg = svgEl('g', { transform: 'translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') scale(' + sc.toFixed(2) + ')' });
      [
        { ox: -5, oy: 0, s: 1.0 },
        { ox: 8, oy: 3, s: 0.72 }
      ].forEach(function (m) {
        var gm = svgEl('g', { transform: 'translate(' + m.ox + ' ' + m.oy + ') scale(' + m.s + ')' });
        gm.appendChild(svgEl('rect', { x: -2.5, y: -8, width: 5, height: 9, rx: 2, fill: '#fef3c7' }));
        gm.appendChild(svgEl('path', { d: 'M-9 -7 Q0 -19 9 -7 Z', fill: '#ef4444', stroke: '#991b1b', 'stroke-width': 1 }));
        gm.appendChild(svgEl('circle', { cx: -3, cy: -11, r: 1.6, fill: '#ffffff' }));
        gm.appendChild(svgEl('circle', { cx: 3.5, cy: -10, r: 1.3, fill: '#ffffff' }));
        mg.appendChild(gm);
      });
      bgSvg.appendChild(mg);
    }

    var propRows = 14;
    for (var r = 0; r < propRows; r++) {
      var py = 275 + r * 134;
      var t = (py - 180) / 1960;
      var scale = 0.54 + t * 0.78;
      var rcx = roadCenterX(py);
      var rhw = roadHalfW(py);

      var lInner = rcx - rhw - (120 + (r % 2) * 52) * scale;
      var rInner = rcx + rhw + (120 + ((r + 1) % 2) * 52) * scale;

      if (r < 2) {
        if (lInner > 40) appendCosmicCrystal(bgSvg, lInner, py, scale * 1.15, '#38bdf8');
        if (rInner < VIEW_W - 40) appendCosmicCrystal(bgSvg, rInner, py + 24, scale * 1.15, '#c084fc');
        if (r === 1 && rInner + 85 < VIEW_W - 35) appendLowPolyPine(bgSvg, rInner + 85, py + 44, scale * 0.9);
      } else {
        // Richer paired tree groves along left and right hills (slightly more trees, softly rounded!)
        if (lInner > 45) {
          appendLowPolyPine(bgSvg, lInner, py + 6, scale);
          if (r % 2 === 0 && lInner - 78 * scale > 42) {
            appendLowPolyPine(bgSvg, lInner - 78 * scale, py - 18, scale * 0.86);
          }
        }
        if (rInner < VIEW_W - 45) {
          if (r % 2 === 1 || r % 3 === 0) {
            appendLowPolyPine(bgSvg, rInner, py + 10, scale);
          }
          if (r % 2 === 1 && rInner + 76 * scale < VIEW_W - 40) {
            appendLowPolyPine(bgSvg, rInner + 76 * scale, py - 14, scale * 0.88);
          }
        }

        // Waystones, signposts, mushrooms, boulders & flowering shrubs framing road bends
        if (r % 3 === 1 && rInner < VIEW_W - 60) {
          appendMapLantern(rcx + rhw + 44 * scale, py + 6, scale * 0.95);
        } else if (r % 3 === 2 && lInner > 60) {
          appendMapLantern(rcx - rhw - 44 * scale, py + 6, scale * 0.95);
        }
        if (r % 4 === 2 && lInner > 70) {
          appendMapSignpost(rcx - rhw - 34 * scale, py + 44, scale * 0.9, 1);
        } else if (r % 4 === 0 && rInner < VIEW_W - 70) {
          appendMapSignpost(rcx + rhw + 34 * scale, py + 44, scale * 0.9, -1);
        }
        if (r % 2 === 0 && lInner > 55) {
          appendMushroomCluster(lInner + 32 * scale, py + 24, scale * 1.05);
        } else if (rInner < VIEW_W - 55) {
          appendMushroomCluster(rInner - 28 * scale, py + 26, scale * 1.0);
        }
      }
      if (r % 3 === 2 && rInner < VIEW_W - 55) {
        appendLowPolyRock(bgSvg, rInner + 20 * scale, py + 26, scale * 0.85);
      }
      if (r >= 2 && r % 2 === 0) {
        appendShrubCluster(bgSvg, rcx + rhw + 66 * scale, py + 52, scale * 0.95);
      } else if (r >= 2 && lInner > 65) {
        appendShrubCluster(bgSvg, rcx - rhw - 66 * scale, py + 54, scale * 0.9);
      }
    }

    container.appendChild(bgSvg);

    // 10 All-3D Extruded Pedestal Stations along the winding cobblestone road (Level 1 bottom -> Level 10 top)
    var stationsLayer = el('div', 'road-stations-layer');
    for (var lvl = 1; lvl <= 10; lvl++) {
      (function (levelNum) {
        var sy = 1940 - (levelNum - 1) * 180; // 1940 down to 320 (clean margin at top & bottom)
        var sx = roadCenterX(sy);
        var t = (sy - 180) / 1960;
        var stScale = 0.84 + t * 0.28;

        var unlocked = levelNum <= saveData.unlockedLevel;
        var completed = saveData.completedLevels.indexOf(levelNum) !== -1;
        var isCurrent = levelNum === saveData.unlockedLevel && !completed;

        var st = document.createElement('button');
        st.type = 'button';
        st.className = 'road-station lvl-' + levelNum +
          (unlocked ? ' unlocked' : ' locked') +
          (completed ? ' completed' : '') +
          (isCurrent ? ' current' : '');
        st.disabled = !unlocked;
        st.style.left = ((sx / VIEW_W) * 100).toFixed(2) + '%';
        st.style.top = ((sy / VIEW_H) * 100).toFixed(2) + '%';
        st.style.setProperty('--st-scale', stScale.toFixed(2));
        st.setAttribute('aria-label', 'Level ' + levelNum + (completed ? ' completed' : (unlocked ? ' open' : ' locked')));
        st.title = unlocked ? 'Open Level ' + levelNum : 'Locked — complete Level ' + (levelNum - 1) + ' first';

        // Floating 3D Hex Gem badge matching the Cover Page hex gems (dimmed stone lock when locked)
        var hexWrap = el('div', 'station-hex-float');
        var gemSpec = MAP_GEM_SPECS[(levelNum - 1) % MAP_GEM_SPECS.length];
        if (!unlocked) {
          hexWrap.appendChild(el('span', 'station-lock-orb', '🔒'));
        } else {
          hexWrap.appendChild(createCoverHexGemSVG(gemSpec.sym, gemSpec.t, gemSpec.b, gemSpec.br));
        }
        st.appendChild(hexWrap);

        // 3 stars floating cleanly above the 3D pedestal
        var starsRow = el('div', 'station-stars');
        for (var sIdx = 0; sIdx < 3; sIdx++) {
          starsRow.appendChild(createMiniStarSVG(completed));
        }
        st.appendChild(starsRow);

        // True 3D extruded cylindrical pedestal
        var ped = el('div', 'station-pedestal');
        var topDisc = el('div', 'station-pad-inner');
        if (completed) {
          topDisc.appendChild(el('span', 'station-pad-mark', '✓'));
        } else if (unlocked) {
          topDisc.appendChild(el('span', 'station-pad-mark', String(levelNum)));
        } else {
          topDisc.appendChild(el('span', 'station-pad-mark', String(levelNum)));
        }
        ped.appendChild(topDisc);
        st.appendChild(ped);

        // Clean pill label beneath the pedestal (no hashtags)
        var pill = el('div', 'station-pill');
        var numDot = el('span', 'station-num-dot', String(levelNum));
        pill.appendChild(numDot);
        pill.appendChild(el('span', 'station-pill-text', 'Level ' + levelNum));
        st.appendChild(pill);

        // Hero Astro-Bot + Winged Hover-Bot stationed on current active pedestal
        if (isCurrent) {
          var pipPin = el('span', 'station-pip-pin');
          pipPin.setAttribute('aria-hidden', 'true');
          pipPin.appendChild(createClimberSVG(0.95));
          st.appendChild(pipPin);

          var mapBot = el('span', 'station-bot-pin');
          mapBot.setAttribute('aria-hidden', 'true');
          mapBot.appendChild(createBotSVG());
          st.appendChild(mapBot);
        }

        if (unlocked) {
          st.addEventListener('click', function () {
            onSelectLevel(levelNum);
          });
        }

        stationsLayer.appendChild(st);
      })(lvl);
    }
    container.appendChild(stationsLayer);
  }

  global.LoopLadder = global.LoopLadder || {};
  global.LoopLadder.UI = {
    BADGE_INFO: BADGE_INFO,
    createSymbolSVG: createSymbolSVG,
    renderOutputLines: renderOutputLines,
    renderCodeLines: renderCodeLines,
    renderCoverScene: renderCoverScene,
    renderRopeMap: renderRopeMap,
    renderLadderScene: renderLadderScene,
    spawnArenaBurst: spawnArenaBurst,
    renderBadges: renderBadges,
    renderTrophySVG: renderTrophySVG,
    spawnConfetti: spawnConfetti
  };
})(window);