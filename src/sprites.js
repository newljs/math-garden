// Original vector sprites. Keep paint servers local to each rendered instance.
(() => {
  'use strict';
  let serial = 0;
  function svg(name, variant = 0) {
    const uid = 'garden-' + ++serial + '-';
    const paints = new Map();
    const white = '#fffcef', ink = '#462735', bark = '#623621';
    const vine = '#23523c', night = '#312240', sea = '#203959';
    const gradient = (light, mid, dark) => {
      const key = light + mid + dark;
      if (!paints.has(key)) {
        const id = uid + paints.size;
        const paint = `<linearGradient id="${id}" x1=".32" y1="0" x2=".63" y2="1">
          <stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/>
          <stop offset="1" stop-color="${dark}"/></linearGradient>`;
        paints.set(key, { id, paint });
      }
      return 'url(#' + paints.get(key).id + ')';
    };
    const line = (width, color) => width ? ` stroke="${color}" stroke-width="${width}"` : '';
    const p = (d, fill, w = 3.8, color = ink) => `<path d="${d}" fill="${fill}"${line(w, color)}/>`;
    const mark = (d, fill) => p(d, fill, 0);
    const s = (d, color = ink, w = 3.1) => p(d, 'none', w, color);
    const e = (x, y, a, b, fill, w = 0, color = ink) =>
      `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}"${line(w, color)}/>`;
    const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
    const rotated = (a, x, y, content) => group(`rotate(${a} ${x} ${y})`, content);
    const at = (x, y, size, content) => group(`translate(${x} ${y}) scale(${size})`, content);
    const gold = () => gradient('#fff693', '#ffc038', '#f38122');
    const bronze = () => gradient('#ffc86b', '#c56c32', '#89442b');
    const cream = () => gradient('#fffef5', '#fff3c7', '#eda46a');
    const leaf = () => gradient('#e6ff78', '#85d943', '#3d9d43');
    const pine = () => gradient('#a3ee64', '#34ba71', '#137261');
    const red = () => gradient('#ff9874', '#ff4b4f', '#bd2246');
    const star = (x, y, r, color = white) =>
      at(x, y, r / 10, mark('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10', color));
    function eye(x, y, scale = 1, color = ink) {
      return at(x, y, scale, e(0, 0, 5.3, 7.8, color) +
        e(-1.3, -3.1, 2, 2.4, white) + e(1.7, 3.7, 1.1, 1.3, '#f8ad91'));
    }
    function smile(x, y, size = 1) {
      return at(x, y, size, p('M-6 -1 Q0 1 6 -1 Q5 7 0 7 Q-5 7 -6 -1Z', ink, 2.6) +
        mark('M-4 4 Q0 1 4 4 Q0 8 -4 4', '#ff8385'));
    }
    const cheeks = (x, y, gap, tint = '#ff9677') =>
      e(x, y, 6.4, 3.9, tint) + e(x + gap, y, 5.2, 3.5, tint);
    const feet = (a, b, hue, color = vine) =>
      rotated(-16, a, 102, e(a, 102, 13.5, 8.4, hue, 3.5, color)) +
      rotated(16, b, 102, e(b, 102, 13.5, 8.4, hue, 3.5, color));
    const shadow = (r = 43) => `<ellipse cx="60" cy="107" rx="${r}" ry="6.8" fill="#2a471c" opacity=".22"/>`;
    function flower(x, y, size, hue, color) {
      let petals = '';
      for (let j = 0; j < 5; j++) {
        petals += rotated(j * 72, 0, 0, e(0, -7, 6.2, 7.5, hue, 2.2, color));
      }
      return at(x, y, size, petals + e(0, 0, 5.2, 5.2, gold(), 1.8, bark) + e(-1.5, -2.4, 1.9, 1.3, white));
    }

    function bud() {
      const lime = gradient('#fcffa0', '#c6f151', '#6ab833');
      return shadow() + feet(38, 76, pine()) +
        p('M46 48 Q56 33 50 20 L60 18 Q63 31 56 45Z', pine(), 3.5, vine) +
        p('M55 27 C44 33 20 31 15 7 Q47 1 55 27Z', leaf(), 4, vine) +
        s('M32 16 Q47 19 55 27', '#5f9e33', 3.2) +
        p('M56 28 C61 3 87 1 99 9 Q88 34 56 28Z', pine(), 4, vine) +
        s('M57 27 Q68 19 80 16', '#388544', 3.2) +
        s('M73 11 Q78 9 86 9', '#f4ffa1', 3.5) +
        p('M33 79 Q17 62 6 71 Q12 93 35 91Z', leaf(), 3.8, vine) +
        p('M82 81 Q95 58 112 65 Q109 88 84 91Z', leaf(), 3.8, vine) +
        p('M39 77 Q29 84 33 100 Q53 108 80 100 Q89 89 75 73Z', pine(), 3.8, vine) +
        p('M41 84 L22 96 L32 97 L31 104 Q49 99 50 88Z', gold(), 3.3, bark) +
        p('M33 79 Q53 90 82 78 L81 90 Q62 101 34 91Z', gold(), 3.3, bark) +
        p('M20 62 C19 43 37 31 57 31 C79 31 99 42 99 62 C99 81 85 89 61 89 C37 89 20 81 20 62Z', lime, 4, vine) +
        mark('M23 65 Q29 83 64 83 Q90 82 97 65 Q94 87 62 87 Q27 87 23 65', '#86cb40') +
        s('M32 51 Q36 43 48 41', '#ffffc8', 5) + e(55, 39, 2.7, 2.1, white) +
        cheeks(42, 70, 46) + eye(51, 60) + eye(81, 59, .94) + smile(67, 68) +
        star(102, 38, 9, '#fff6ab') + e(94, 29, 2, 2, white);
    }
    function berry() {
      const blush = gradient('#ffad85', '#ff6056', '#e52749');
      return shadow() + feet(34, 66, bronze(), ink) +
        p('M14 72 L35 79 L28 101 L10 94Z', bronze(), 3.2, ink) +
        s('M15 86 L10 64 M22 85 L24 61', ink, 3.8) +
        p('M12 75 L5 70 L5 61 L12 67Z M23 70 L19 62 L24 55 L28 64Z', gold(), 2.5) +
        p('M27 74 Q32 103 50 104 Q75 104 76 77Z', pine(), 3.7, vine) +
        p('M43 77 Q37 94 14 99 L22 89 L15 86 Q23 80 35 80Z', leaf(), 3, vine) +
        p('M19 50 C18 30 33 22 52 24 C69 19 85 31 85 47 C87 68 71 90 55 91 C39 93 20 73 19 50Z', blush, 4) +
        mark('M22 53 Q34 83 60 84 Q73 81 80 64 Q70 91 52 89 Q32 84 22 53', '#d42d49') +
        s('M28 46 Q29 39 36 37', '#ffd8a8', 4.5) +
        p('M47 25 Q42 16 48 7 L58 9 Q53 17 56 24Z', pine(), 3.1, vine) +
        p('M53 22 Q66 9 80 21 L68 25 Q77 29 78 39 Q64 39 54 31 Q51 42 41 45 Q37 39 40 31 Q28 37 17 32 Q22 22 37 21 Q29 17 30 12 Q45 11 53 22Z', leaf(), 3.4, vine) +
        flower(25, 26, .71, cream(), bark) +
        [ [30,53], [34,64], [43,75], [54,81], [75,70], [80,43] ].map(([x,y]) =>
          rotated(12, x, y, e(x, y, 1.9, 3.5, '#ffe690'))).join('') +
        cheeks(43, 65, 33, '#ff9c82') + eye(50, 56, .96) + eye(72, 55, .87) +
        s('M43 47 L53 50 M68 49 L76 45', ink, 3) +
        s('M57 66 Q61 70 66 64', ink, 2.8) +
        s('M57 89 L91 77 M77 84 L91 77', vine, 10) +
        s('M57 89 L91 77 M77 84 L91 77', '#a0d841', 5) +
        s('M83 45 L75 76 L85 104', '#5a3340', 2.6) +
        s('M84 45 Q111 70 85 103', ink, 8) +
        s('M84 45 Q111 70 85 103', '#fbb13f', 3.7) +
        s('M69 78 L106 68', ink, 4) +
        p('M101 61 L116 66 L105 77Z', cream(), 3.3) +
        e(57, 86, 7.8, 7.8, leaf(), 3, vine) + e(95, 79, 7.2, 7.4, leaf(), 3, vine);
    }
    function mushroom() {
      const cap = gradient('#e8a4ff', '#ad64ef', '#6237b2');
      const glow = gradient('#f2ffff', '#64eee3', '#3793e4');
      return shadow() + feet(38, 68, bronze(), night) +
        p('M33 68 Q21 72 12 95 L25 92 L24 101 Q42 94 44 73Z', cap, 3.3, night) +
        p('M34 57 Q28 77 27 90 Q26 105 51 105 Q82 106 80 89 L74 55Z', cream(), 3.8, night) +
        p('M14 46 Q7 63 20 66 C43 72 84 62 93 57 Q105 49 93 42Z', '#d79acd', 3.8, night) +
        p('M35 49 Q26 59 26 71 Q28 88 55 88 Q83 89 83 70 Q82 53 69 44Z', cream(), 3.7, night) +
        p('M8 54 C10 31 26 11 47 10 C72 6 93 19 102 40 Q106 51 95 51 Q63 46 14 62 Q7 63 8 54Z', cap, 4.3, night) +
        mark('M11 51 Q48 35 98 43 L98 48 Q67 43 14 59 Q8 60 11 51', '#7740be') +
        rotated(-40, 34, 32, e(34, 32, 11.8, 8.7, '#ffedda')) +
        rotated(15, 65, 24, e(65, 24, 9, 6.2, '#ffedda')) + e(87, 36, 4.5, 4.2, '#ffedda') +
        s('M30 23 Q39 15 52 15', '#f9d4ff', 4.2) + star(51, 37, 8) +
        cheeks(39, 76, 36, '#ff9b8e') + eye(46, 68, .91, night) + eye(71, 66, .9, night) +
        s('M54 75 Q59 81 63 74', night, 2.7) +
        p('M29 83 Q53 94 80 79 L82 88 Q60 102 30 92Z', cap, 3.4, night) +
        p('M55 85 L62 92 L56 100 L48 93Z', gold(), 2.5, night) +
        e(30, 87, 7.2, 7.4, cream(), 3, night) + e(84, 86, 8.5, 7.7, cream(), 3, night) +
        e(99, 67, 13, 13, glow, 3.4, night) + star(98, 66, 10) + e(106, 71, 2, 2, white) +
        star(111, 49, 7, '#fff8a5') + e(111, 86, 2.1, 2.1, '#fffe9d');
    }
    function sun() {
      const petals = Array.from({length: 11}, (_, j) => rotated(j * (360 / 11), 49, 48,
        p('M38 25 Q37 12 49 4 Q62 12 60 25 L49 36Z', gold(), 3.3, bark) +
        s('M44 17 L48 12', '#ffffb1', 2.9))).join('');
      return shadow() + feet(37, 66, pine()) +
        p('M35 74 Q21 100 14 104 Q45 96 64 105 L87 100 L68 72Z', pine(), 3.6, vine) +
        p('M42 82 Q35 99 27 101 Q49 108 71 101 L63 81Z', leaf(), 3.3, vine) +
        p('M34 88 Q17 78 9 87 Q19 103 34 93Z', pine(), 3.2, vine) +
        petals + e(50, 48, 32, 30, cream(), 4, bark) +
        s('M29 38 Q33 28 43 27', white, 4.2) +
        cheeks(33, 58, 38, '#ffae77') + eye(41, 47, .99, bark) + eye(67, 47, .99, bark) +
        smile(55, 56, 1.05) +
        p('M42 77 L56 81 L68 76 L64 91 L55 87 L44 91Z', red(), 3, ink) +
        e(55, 84, 5, 5.2, gold(), 2.4, bark) +
        s('M88 104 L99 49', bark, 8.4) + s('M88 103 L99 50', '#feb446', 3.8) +
        e(98, 52, 7, 6, pine(), 3, vine) +
        p('M102 17 L106 29 L117 33 L107 40 L106 51 L98 43 L86 46 L90 34 L84 25 L96 26Z', gold(), 3.1, bark) +
        star(100, 33, 10) + star(90, 15, 6, '#fff698') +
        p('M73 89 Q78 79 93 77 L94 86 Q83 94 73 89Z', pine(), 3.4, vine) +
        e(93, 81, 7.1, 7.6, leaf(), 3.3, vine);
    }
    function cactus() {
      const jade = gradient('#aef89a', '#48d599', '#108b80');
      const glove = gradient('#ffba68', '#ff6d42', '#ca3543');
      function mitt(x, y, direction) {
        return group(`translate(${x} ${y}) rotate(${direction * 15}) scale(${direction} 1)`,
          p('M-10 6 L10 6 L10 17 L-9 17Z', cream(), 3.4) +
          p('M-11 9 Q-17 -2 -14 -11 Q-11 -20 0 -19 Q15 -18 14 -8 Q14 0 8 7Z', glove, 3.8) +
          s('M-8 -10 Q-6 -15 1 -14', '#ffe4a5', 3.4) +
          p('M7 -3 Q13 -10 17 -4 Q20 5 7 9', glove, 3.3));
      }
      return shadow() + feet(39, 78, pine()) +
        p('M38 78 Q22 95 19 72 M77 84 Q96 96 97 69', 'none', 19, vine) +
        s('M38 78 Q22 95 19 72 M77 84 Q96 96 97 69', '#42c895', 11) +
        p('M24 58 Q23 22 58 21 Q92 21 91 57 L88 84 Q86 104 59 104 Q29 104 27 84Z', jade, 4.1, vine) +
        s('M53 24 Q28 54 47 100 M69 25 Q87 55 73 99', '#28ac7a', 3) +
        s('M32 56 Q32 44 40 37', '#c8ffac', 4.2) +
        p('M24 31 L16 21 L35 26 M26 33 L7 35 L11 43 L27 42', gold(), 3.4, bark) +
        p('M24 34 Q57 45 90 32 L93 44 Q49 57 23 45Z', gold(), 3.5, bark) +
        flower(42, 23, 1.05, red(), ink) +
        p('M61 22 L67 12 L72 24 M82 28 L92 24 L88 35', cream(), 3, vine) +
        cheeks(42, 73, 38, '#f8a67c') + eye(51, 63, .94, vine) + eye(77, 62, .92, vine) +
        s('M44 53 L55 57 M73 56 L82 51', vine, 3.5) +
        p('M57 74 Q64 75 72 72 Q68 82 61 79Z', white, 2.7, vine) +
        s('M54 89 L58 93 L61 89 M72 85 L75 87', '#9cf2ac', 2.9) +
        mitt(99, 62, -1) + mitt(20, 74, 1);
    }
    function furFeet(x, y, coat, color = night) {
      return rotated(-14, x, 101, e(x, 101, 13, 9.4, coat, 3.8, color)) +
        rotated(12, y, 101, e(y, 101, 13, 9.4, coat, 3.8, color));
    }
    function monsterEyes(x, y, gap, color, fiery = false) {
      const iris = fiery ? '#ff852d' : color;
      function side(right) {
        return group(`translate(${right ? x + gap : x} ${y}) scale(${right ? 1 : -1} 1)`,
          p('M-10 -3 Q2 -6 11 -11 Q14 9 2 10 Q-9 11 -10 -3Z', white, 2.9, color) +
          e(right ? -2 : 2, 2.1, 4.8, 6.6, iris) +
          (fiery ? e(right ? -2 : 2, 2.1, 3.4, 5.1, color) : '') +
          e(right ? -3 : 3, -.2, 1.7, 1.7, white));
      }
      return side(false) + side(true);
    }
    function plum() {
      const fur = gradient('#edb3ff', '#bb79f9', '#7740c9');
      const dark = gradient('#a581ee', '#7048bb', '#562884');
      return shadow() + furFeet(34, 80, dark) +
        p('M25 51 Q9 45 14 21 Q28 19 43 35 M74 35 Q91 17 107 22 Q111 42 94 56', dark, 4, night) +
        p('M19 29 Q30 31 34 42 L24 48Z M85 39 Q91 32 101 29 L95 47Z', '#ff99be', 2.7, night) +
        p('M15 64 Q10 46 30 38 L24 31 Q37 26 47 32 Q43 20 63 13 L62 25 Q70 18 82 23 L77 30 Q99 31 102 54 L110 49 Q114 61 106 70 L113 70 Q113 81 102 85 L106 91 Q95 101 84 99 Q70 110 54 102 Q33 107 23 95 L14 95 L16 88 Q7 85 6 75 L13 76 L6 63Z', fur, 4.1, night) +
        mark('M14 77 Q25 95 37 90 L36 95 Q58 99 69 93 L68 98 Q99 93 104 67 L109 61 L104 72 L110 72 Q108 80 99 83 L103 90 Q92 98 82 97 Q68 107 54 100 Q31 106 23 93 L17 93 L19 87Z', '#8655d8') +
        s('M27 48 Q31 41 44 40 L41 37 M52 31 Q53 26 57 24', '#f4cbff', 4.1) +
        cheeks(22, 76, 54, '#ff95ba') + monsterEyes(35, 63, 29, night) +
        p('M39 80 Q49 85 60 78 Q59 93 49 93 Q40 91 39 80Z', night, 2.5, night) +
        mark('M44 89 Q49 84 55 88 Q50 94 44 89', '#ff8baf') +
        mark('M41 82 L47 83 L44 87Z M53 82 L59 80 L57 86Z', white) +
        s('M86 53 L91 48 M93 59 L98 56', '#7f4abb', 4) +
        p('M89 70 Q94 78 85 82 Q81 94 94 93 Q106 87 102 75', dark, 3.2, night);
    }
    function blue() {
      const fur = gradient('#a7f9ff', '#47caf5', '#3d6acb');
      const dark = gradient('#4597de', '#425bc0', '#293987');
      return shadow() + furFeet(32, 81, dark, sea) +
        p('M20 42 Q12 43 12 30 L33 34 M79 43 Q88 19 109 26 Q109 44 94 53', fur, 4, sea) +
        p('M90 40 L102 32 L97 44Z', '#bb87e4', 2.6, sea) +
        p('M21 51 Q17 39 39 33 L34 24 Q47 21 57 31 Q63 12 80 15 L73 25 L87 23 L82 34 Q100 40 102 60 L110 57 Q116 70 106 79 L111 80 Q108 92 95 94 C84 105 65 106 48 102 Q23 107 13 89 L6 90 L12 79 Q3 75 5 64 L13 66 Q13 56 21 51Z', fur, 4, sea) +
        mark('M15 82 Q45 98 74 90 L71 96 Q98 86 102 62 L110 60 Q113 70 103 80 L108 82 Q105 91 93 92 Q77 107 49 100 Q31 108 15 88Z', '#467ddc') +
        mark('M24 78 Q33 72 47 73 Q72 71 78 87 L82 86 Q78 103 52 101 Q35 106 20 92 L16 93 Q16 84 24 78', '#d6f7ff') +
        s('M58 39 L65 33 M73 38 L76 35', '#d2ffff', 4) +
        p('M26 48 Q17 34 29 6 Q39 28 52 44 Q42 54 26 48Z', cream(), 4, sea) +
        s('M24 33 Q30 36 40 31 M28 42 Q36 45 46 39', '#dfa05b', 3) +
        s('M84 56 L93 52 M88 65 L97 62', '#2961b2', 4.6) +
        cheeks(19, 77, 57, '#e998bb') + monsterEyes(32, 64, 29, sea) +
        p('M37 83 Q47 86 58 80 L54 91 L50 85 L42 85 L40 90Z', white, 2.2, sea) +
        p('M90 73 Q90 80 82 82 Q78 95 93 93 Q105 89 104 75', dark, 3.4, sea) +
        s('M87 91 L89 88 M94 91 L95 87', '#8fdbff', 2.4);
    }
    function boss() {
      const fur = gradient('#bf91ff', '#7851bc', '#49287b');
      const dark = gradient('#6c549b', '#51367a', '#291d4a');
      const gem = gradient('#ebf9ff', '#63eaff', '#1771c5');
      return shadow(50) +
        p('M79 65 Q109 69 116 101 L105 97 L109 107 L78 103 L54 86 L17 103 L5 104 L13 82 L34 58Z', red(), 3.8, night) +
        furFeet(32, 84, dark) +
        p('M25 59 Q9 55 6 31 Q20 40 38 37 M80 47 Q100 40 113 28 Q115 50 101 62Z', gold(), 4, night) +
        p('M18 55 Q21 36 38 30 Q64 22 84 35 Q99 38 103 59 L111 54 L109 69 L115 72 L106 79 L110 85 Q101 92 92 91 Q84 102 63 101 Q29 104 19 90 L9 90 L12 82 L5 78 L12 71 L6 64 L14 65 L11 54Z', fur, 4.2, night) +
        mark('M13 77 Q25 90 44 85 L40 91 Q88 93 96 52 L105 63 L108 60 L105 72 L110 73 L103 79 L107 84 L90 89 Q75 104 50 98 L20 88 L13 87 L16 81Z', '#523184') +
        s('M82 52 L91 49 M84 61 L96 58', '#523078', 4.5) +
        p('M14 83 Q32 93 50 92 Q77 93 88 83 L88 98 Q65 108 33 103 Q18 100 14 94Z', red(), 3.4, night) +
        p('M43 97 Q49 83 33 83 Q21 88 14 82 Q15 98 35 97Z M57 95 Q53 82 69 84 Q81 86 91 79 Q87 97 67 96Z', cream(), 3.4, night) +
        p('M50 85 L63 96 L50 109 L37 96Z', gold(), 3.1, night) +
        p('M50 90 L57 96 L50 104 L43 96Z', gem, 2, night) +
        p('M91 70 Q84 74 83 89 Q91 102 105 91 Q116 78 102 70', dark, 3.2, night) +
        s('M91 87 L96 84 M98 90 L102 86', '#c69dea', 3.3) +
        monsterEyes(33, 59, 31, night, true) +
        p('M37 74 Q48 80 63 72 Q61 86 50 86 Q41 86 37 74Z', night, 2.6, night) +
        mark('M44 83 Q50 78 58 82 Q50 87 44 83', '#ff7277') +
        mark('M39 76 L46 77 L43 82Z M54 76 L61 74 L58 82Z', white) +
        s('M21 48 Q29 49 41 54 M56 53 L77 46', night, 5.3) +
        rotated(7, 57, 34,
          p('M32 39 L25 11 L43 23 L56 5 L70 23 L89 11 L82 40Z', gold(), 3.8, night) +
          p('M31 35 Q55 32 83 34 L83 43 Q56 40 31 44Z', gold(), 3.1, night) +
          p('M56 15 L63 25 L56 31 L49 25Z', red(), 2.4, bark) +
          e(26, 12, 4.6, 4.6, gold(), 2.7, night) + e(88, 11, 4.6, 4.6, gold(), 2.7, night) +
          e(56, 8, 4.6, 4.6, gold(), 2.7, night) + star(45, 30, 8));
    }

    function house() {
      const wall = gradient('#fff4a8', '#ffd074', '#e59544');
      const roof = gradient('#ffbf55', '#ff8245', '#ce3f39');
      const door = gradient('#d88b47', '#a35630', '#723620');
      const glass = gradient('#eaffff', '#83e6e9', '#3baebd');
      return shadow(53) +
        p('M17 97 Q4 96 9 84 Q3 74 14 70 Q11 60 25 64 L100 65 Q115 64 111 76 Q119 80 111 89 Q114 101 99 100Z', leaf(), 3.4, vine) +
        p('M19 48 Q60 21 102 48 L100 96 Q69 108 21 96Z', wall, 4.1, bark) +
        p('M22 53 L99 52 L99 64 Q81 69 64 63 Q48 71 31 65 L22 69Z', '#db8042', 0) +
        s('M22 70 L39 70 M20 82 L36 82 M74 80 L100 80 M75 91 L99 91', '#edab52', 2.5) +
        p('M18 93 Q59 99 102 93 L101 102 Q63 108 19 102Z', bronze(), 3.5, bark) +
        p('M24 42 L25 19 L38 19 L40 40Z', bronze(), 3.8, bark) +
        p('M21 17 L40 17 L40 24 L21 24Z', wall, 3.3, bark) +
        p('M11 47 Q19 39 28 32 Q51 18 58 13 Q73 18 91 29 Q105 39 111 50 Q119 60 105 61 Q95 64 86 57 Q76 67 62 57 Q48 68 35 59 Q17 67 9 59 Q6 54 11 47Z', roof, 4.1, bark) +
        s('M58 22 Q44 31 35 50 M65 25 Q79 37 85 47 M61 38 L62 50', '#de5837', 3.4) +
        s('M18 47 L28 38 M41 42 L47 35 M73 38 L79 46', '#ffd172', 4) +
        p('M63 25 Q47 23 44 6 Q65 6 65 22 Q78 4 97 11 Q89 28 63 25Z', leaf(), 3.5, vine) +
        s('M66 24 L81 16 M64 24 L54 14', '#579932', 2.8) +
        p('M32 102 L32 79 A18 18 0 0 1 68 79 L68 102Z', door, 4, bark) +
        s('M44 66 L44 99 M56 66 L56 99', '#733522', 2.6) +
        p('M30 101 L30 80 C30 53 70 53 70 80 L70 101 L64 101 L64 80 C64 61 36 61 36 80 L36 101Z', cream(), 3.1, bark) +
        e(50, 78, 8.3, 8.3, glass, 3.1, bark) +
        s('M50 71 L50 85 M43 78 L57 78', bark, 1.9) + e(59, 92, 3.4, 3.4, gold(), 2, bark) +
        e(85, 75, 10.7, 10.7, cream(), 3.5, bark) + e(85, 75, 7.5, 7.5, glass, 2, bark) +
        s('M85 68 L85 82 M78 75 L92 75', bark, 2.2) +
        p('M31 101 L69 101 L74 109 L26 109Z', bronze(), 3.5, bark) +
        p('M30 105 Q8 109 6 95 Q10 91 18 94 Q18 83 29 85 Q35 91 35 101Z M78 103 Q72 90 82 89 Q86 83 94 88 Q100 79 110 88 Q118 95 108 104Z', pine(), 3.2, vine) +
        flower(17, 96, .53, cream(), bark) + flower(92, 94, .57, red(), ink) +
        flower(105, 101, .45, gold(), bark);
    }
    function acorn() {
      const shell = gradient('#fff691', '#ffc630', '#f28519');
      return rotated(21, 60, 57,
        p('M23 48 C22 80 37 97 55 105 L61 112 L67 105 C85 98 101 75 97 46Z', shell, 4.7, bark) +
        mark('M27 55 Q44 69 70 60 Q57 81 61 99 Q79 80 80 58 L95 53 Q94 85 62 105 Q32 95 27 55Z', '#ffa227') +
        s('M35 64 Q36 76 45 83', '#fff6a2', 5.1) +
        p('M56 30 Q50 19 54 9 L67 9 Q61 20 65 30Z', bronze(), 4, bark) +
        p('M60 26 Q66 2 97 4 Q94 25 60 26Z', leaf(), 4, vine) +
        s('M64 23 L81 13', '#4c9631', 3.6) +
        p('M17 44 Q23 21 58 21 Q98 21 103 43 Q108 51 99 56 Q86 60 78 54 Q72 58 62 58 Q54 58 47 54 Q36 62 20 55 Q13 52 17 44Z', bronze(), 4.4, bark) +
        s('M37 35 L43 42 L50 35 M54 32 L61 39 L68 32 M71 35 L78 42 L85 35', '#884623', 3.6) +
        s('M27 43 Q31 32 43 30', '#ffe297', 4.1) +
        star(60, 77, 17, '#fffefd')) +
        star(26, 29, 13, '#fff5a5') + star(97, 87, 11, '#fff5a5');
    }

    const render = {bud, berry, mushroom, sun, cactus, house, acorn, blue, plum, boss}[name];
    if (typeof render !== 'function') return '';
    const body = render();
    const defs = Array.from(paints.values(), item => item.paint).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false" stroke-linecap="round" stroke-linejoin="round"><defs>${defs}</defs>${body}</svg>`;
  }
  window.GardenArt = { svg };
})();
