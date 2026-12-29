// 离线思维出题器。各题先构造可行的整数条件，再转成文字和选项。
(() => {
  'use strict';

  const range = n => Array.from({length: n}, (_, i) => i);
  const sum = xs => xs.reduce((a, b) => a + b, 0);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const clean = n => typeof n === 'number' ? String(+n.toFixed(4)) : n;

  function random(seed) {
    let state = seed >>> 0;
    function n(lo, hi) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return lo + Math.floor((state / 4294967296) * (hi - lo + 1));
    }
    function shuffle(list) {
      const arr = list.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = n(0, i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    // 先推进几步，避免相邻种子的首个小范围取值一致。
    for (let i = 0; i < 5; i++) n(0, 1);
    return {n, pick: arr => arr[n(0, arr.length - 1)], shuffle};
  }

  // 题图坐标统一保留两位小数，避免 JSON 指纹里出现长浮点串。
  function tidyFigure(fig) {
    const r = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    return {...fig, view: fig.view.map(r), items: fig.items.map(it => {
      const out = {...it};
      for (const k of ['x1', 'y1', 'x2', 'y2', 'x', 'y', 'w', 'h', 'cx', 'cy', 'r', 'rx', 'size', 'width']) {
        if (k in out) out[k] = r(out[k]);
      }
      if (Array.isArray(out.points)) out.points = out.points.map(p => p.map(r));
      return out;
    })};
  }

  const card = (topic, prompt, hint, explanation, key, wrong, unit = '', figure = null, extra = null) =>
    ({topic, prompt, hint, explanation, key, wrong, unit, ...(figure ? {figure: tidyFigure(figure)} : {}), ...(extra || {})});

  // 可选题图字段 figure：{view:[x,y,w,h] 或 [w,h], label, caption, items:[...]}。
  // items 支持 line / polyline / polygon / rect / circle / dot / text；公共样式键为 stroke、fill、width、dashed。
  const FIG_COLORS = {ink:'#5b3015', line:'#6a3a1c', green:'#6fb43e', leaf:'#c9e88a', paper:'#fff8de', yellow:'#ffd166', coral:'#ef6a52', blue:'#4aa7d8', white:'#fffdf3'};
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function figureNumber(v) {
    const n = Number(v);
    return Number.isFinite(n) ? String(+n.toFixed(2)) : null;
  }
  function figureColor(value, fallback) {
    if (value === 'none') return 'none';
    if (typeof value === 'string') {
      if (Object.prototype.hasOwnProperty.call(FIG_COLORS, value)) return FIG_COLORS[value];
      if (/^#[0-9a-f]{3,8}$/i.test(value)) return value;
    }
    return fallback;
  }
  function figureStroke(item, fill) {
    const width = Number.isFinite(Number(item.width)) && Number(item.width) > 0 ? Number(item.width) : 2.4;
    const dash = item.dashed ? ` stroke-dasharray="${figureNumber(width*1.4)} ${figureNumber(width*1.1)}"` : '';
    return `fill="${fill === undefined ? figureColor(item.fill, 'none') : fill}" stroke="${figureColor(item.stroke, FIG_COLORS.line)}" stroke-width="${figureNumber(width)}"${dash} stroke-linecap="round" stroke-linejoin="round"`;
  }
  function renderFigure(figure) {
    if (!figure || typeof figure !== 'object' || !Array.isArray(figure.items)) return '';
    const rawView = Array.isArray(figure.view) ? figure.view.map(Number) : [];
    const view = rawView.length === 4 ? rawView : rawView.length === 2 ? [0, 0, ...rawView] : [0, 0, 240, 160];
    if (view.some(v => !Number.isFinite(v)) || view[2] <= 0 || view[3] <= 0) return '';
    const parts = [];
    for (const item of figure.items) {
      if (!item || typeof item !== 'object') continue;
      if (item.type === 'line') {
        const pts = [item.x1, item.y1, item.x2, item.y2].map(figureNumber);
        if (pts.includes(null)) continue;
        parts.push(`<line x1="${pts[0]}" y1="${pts[1]}" x2="${pts[2]}" y2="${pts[3]}" ${figureStroke(item)}/>`);
      } else if (item.type === 'polyline' || item.type === 'polygon') {
        if (!Array.isArray(item.points)) continue;
        const pts = item.points.map(p => Array.isArray(p) ? [figureNumber(p[0]), figureNumber(p[1])] : null)
          .filter(p => p && !p.includes(null));
        if (pts.length < 2) continue;
        const closed = item.type === 'polygon' || !!item.closed;
        const fill = figureColor(item.fill, closed ? FIG_COLORS.leaf : 'none');
        parts.push(`<${closed ? 'polygon' : 'polyline'} points="${pts.map(p => p.join(',')).join(' ')}" ${figureStroke(item, fill)}/>`);
      } else if (item.type === 'rect') {
        const x = figureNumber(item.x), y = figureNumber(item.y), w = figureNumber(item.w), h = figureNumber(item.h);
        if ([x, y, w, h].includes(null) || Number(item.w) < 0 || Number(item.h) < 0) continue;
        const rx = Number(item.rx) > 0 ? ` rx="${figureNumber(item.rx)}"` : '';
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx} ${figureStroke(item, figureColor(item.fill, FIG_COLORS.paper))}/>`);
      } else if (item.type === 'circle') {
        const cx = figureNumber(item.cx), cy = figureNumber(item.cy), r = figureNumber(item.r);
        if ([cx, cy, r].includes(null) || Number(item.r) < 0) continue;
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" ${figureStroke(item)}/>`);
      } else if (item.type === 'dot') {
        const cx = figureNumber(item.cx ?? item.x), cy = figureNumber(item.cy ?? item.y);
        const r = figureNumber(item.r === undefined ? 2.6 : item.r);
        if ([cx, cy, r].includes(null) || (item.r !== undefined && Number(item.r) < 0)) continue;
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${figureColor(item.fill, FIG_COLORS.ink)}"/>`);
      } else if (item.type === 'text') {
        const x = figureNumber(item.x), y = figureNumber(item.y), size = figureNumber(item.size === undefined ? 10 : item.size);
        if ([x, y, size].includes(null) || item.text === undefined || item.text === null) continue;
        const anchor = ['start', 'middle', 'end'].includes(item.anchor) ? item.anchor : 'middle';
        const weight = item.bold || item.weight === 'bold' ? ' font-weight="700"' : '';
        parts.push(`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${figureColor(item.fill, FIG_COLORS.ink)}" stroke="none"${weight}>${escapeHtml(item.text)}</text>`);
      }
    }
    if (!parts.length) return '';
    const caption = figure.caption ? `<figcaption>${escapeHtml(figure.caption)}</figcaption>` : '';
    return `<figure class="q-figure"><svg viewBox="${view.map(v => figureNumber(v)).join(' ')}" role="img" aria-label="${escapeHtml(figure.label || '题目配图')}" focusable="false">${parts.join('')}</svg>${caption}</figure>`;
  }

  // 竖式谜只从唯一解模板中抽题：□b × k = c□e，给定 b、k、c、e 时首位只有一种填法。
  const vertical = (() => {
    const list = [];
    for (let k = 3; k <= 9; k++) for (let b = 1; b <= 9; b++)
      for (let c = 1; c <= 9; c++) for (let e = 0; e <= 9; e++) {
        const sols = [];
        for (let a = 1; a <= 9; a++) {
          const p = (10 * a + b) * k;
          if (Math.floor(p / 100) === c && p % 10 === e) sols.push(a);
        }
        if (sols.length === 1) list.push([b, k, c, e, sols[0]]);
      }
    return list;
  })();

  // 方格图：m 列 n 行，可选在某一格画 ★。线条和格子坐标都是整数。
  function lattice(m, rows, star) {
    const cell = 30, x0 = 20, y0 = 20, items = [];
    for (let x = 0; x <= m; x++) items.push({type:'line', x1:x0+x*cell, y1:y0, x2:x0+x*cell, y2:y0+rows*cell, width:2.6});
    for (let y = 0; y <= rows; y++) items.push({type:'line', x1:x0, y1:y0+y*cell, x2:x0+m*cell, y2:y0+y*cell, width:2.6});
    if (star) {
      const x = x0 + star.c*cell, y = y0 + star.r*cell;
      items.push({type:'rect', x, y, w:cell, h:cell, rx:4, fill:'yellow', stroke:'line', width:2.6});
      items.push({type:'text', x:x+cell/2, y:y+cell/2+5, text:'★', size:16, fill:'ink'});
    }
    return {
      view:[0, 0, m*cell+2*x0, rows*cell+2*y0],
      label:`由 ${m} 列 ${rows} 行小方格组成的方格图${star ? '，其中一格标有★' : ''}`,
      items
    };
  }

  function loShu(v, add = 0) {
    let g = [[8,1,6],[3,5,7],[4,9,2]];
    const turn = grid => grid.map((row, i) => row.map((_, j) => grid[2-j][i]));
    for (let i = 0; i < (v & 3); i++) g = turn(g);
    if (v & 4) g = g.map(row => [...row].reverse());
    if (add) g = g.map(row => row.map(x => x + add));
    return g;
  }

  function magicSquare(cells) {
    const cell = 42, x0 = 20, y0 = 20, items = [];
    for (let i = 0; i <= 3; i++) {
      items.push({type:'line', x1:x0+i*cell, y1:y0, x2:x0+i*cell, y2:y0+3*cell, width:2.8});
      items.push({type:'line', x1:x0, y1:y0+i*cell, x2:x0+3*cell, y2:y0+i*cell, width:2.8});
    }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const v = cells[r][c];
      if (v === null || v === undefined || v === '') continue;
      items.push({type:'text', x:x0+c*cell+cell/2, y:y0+r*cell+cell/2+6, text:String(v), size:18,
        fill:(v === '?' || v === 'A') ? 'coral' : 'ink'});
    }
    return {view:[0, 0, 3*cell+2*x0, 3*cell+2*y0], label:'三阶幻方方格图', items};
  }

  function starFigure(k, center, pairs) {
    const cx = 110, cy = 110, R = 80, r = 17, items = [], pts = [];
    for (let j = 0; j < 2*k; j++) {
      const a = j*Math.PI/k;
      pts.push([Math.round(cx+R*Math.cos(a)), Math.round(cy-R*Math.sin(a))]);
    }
    const circle = (x, y, v) => {
      items.push({type:'circle', cx:x, cy:y, r, fill:'white', stroke:'line', width:2.6});
      if (v !== null && v !== undefined && v !== '')
        items.push({type:'text', x, y:y+5, text:String(v), size:15, fill:(v === 'A' || v === '?') ? 'coral' : 'ink'});
    };
    for (let i = 0; i < k; i++) {
      const p = pts[i], q = pts[i+k];
      items.push({type:'line', x1:p[0], y1:p[1], x2:q[0], y2:q[1], width:3});
    }
    circle(cx, cy, center);
    for (let i = 0; i < k; i++) {
      const p = pts[i], q = pts[i+k];
      circle(p[0], p[1], pairs ? pairs[i][0] : null);
      circle(q[0], q[1], pairs ? pairs[i][1] : null);
    }
    return {view:[0, 0, 220, 220], label:`${k === 3 ? '七' : '九'}圆圈数阵，${k} 条直线都经过中心`, items};
  }

  // 方格阴影图：cells 为 [行, 列] 列表，单位方格边长 1。
  function gridShape(cols, rows, cells) {
    const cell = 24, x0 = 20, y0 = 20, items = [];
    for (let x = 0; x <= cols; x++) items.push({type:'line', x1:x0+x*cell, y1:y0, x2:x0+x*cell, y2:y0+rows*cell, width:1.8});
    for (let y = 0; y <= rows; y++) items.push({type:'line', x1:x0, y1:y0+y*cell, x2:x0+cols*cell, y2:y0+y*cell, width:1.8});
    for (const [r, c] of cells)
      items.push({type:'rect', x:x0+c*cell, y:y0+r*cell, w:cell, h:cell, fill:'yellow', stroke:'line', width:2});
    return {view:[0, 0, cols*cell+2*x0, rows*cell+2*y0], label:'方格图，阴影部分由若干小方格组成', items};
  }

  // ---------- 题图：钟面、竖式、植树示意、面积阴影 ----------
  function clockFigure(h, m) {
    const cx = 100, cy = 100, R = 86, items = [];
    items.push({type:'circle', cx, cy, r:R, fill:'paper', stroke:'line', width:3});
    for (let i = 1; i <= 12; i++) {
      const a = i * Math.PI / 6;
      items.push({type:'line', x1:cx+(R-5)*Math.sin(a), y1:cy-(R-5)*Math.cos(a),
        x2:cx+(R-12)*Math.sin(a), y2:cy-(R-12)*Math.cos(a), width:2.2, stroke:'line'});
      items.push({type:'text', x:cx+(R-25)*Math.sin(a), y:cy-(R-25)*Math.cos(a)+4.6, text:String(i), size:12, fill:'ink'});
    }
    const rad = deg => deg * Math.PI / 180;
    const hour = (h % 12) * 30 + m * 0.5, min = m * 6;
    items.push({type:'line', x1:cx, y1:cy, x2:cx+38*Math.sin(rad(hour)), y2:cy-38*Math.cos(rad(hour)), width:5, stroke:'ink'});
    items.push({type:'line', x1:cx, y1:cy, x2:cx+56*Math.sin(rad(min)), y2:cy-56*Math.cos(rad(min)), width:3, stroke:'coral'});
    items.push({type:'dot', cx, cy, r:4.5, fill:'ink'});
    return {view:[0, 0, 200, 200], label:`钟面显示 ${h} 点${m ? ' ' + m + ' 分' : '整'}`, items};
  }

  function verticalFigure(rows, label) {
    const cellW = 30, rowH = 34, x0 = 18, y0 = 14;
    const cols = Math.max(...rows.map(r => r.length));
    const width = x0 * 2 + cols * cellW, height = y0 * 2 + rows.length * rowH + 6;
    const items = [];
    rows.forEach((row, i) => {
      row.forEach((sym, j) => {
        const cx = x0 + (cols - row.length + j + 0.5) * cellW, top = y0 + i * rowH;
        if (sym === '□') {
          items.push({type:'rect', x:cx-9, y:top+5, w:18, h:22, rx:4, fill:'white', stroke:'coral', width:2.2});
        } else if (sym !== '') {
          items.push({type:'text', x:cx, y:top+24, text:sym, size:19, fill:'ink'});
        }
      });
    });
    const ly = y0 + 2 * rowH - 3;
    items.push({type:'line', x1:x0, y1:ly, x2:width-x0, y2:ly, width:2.6, stroke:'line'});
    return {view:[0, 0, width, height], label, items};
  }

  function treeFigure(o) {
    const items = [];
    const tree = (x, y, dir = -1, size = 1) => {
      if (size < 0.8) {
        items.push({type:'circle', cx:x, cy:y, r:4.2, fill:'green', stroke:'line', width:1.6});
        return;
      }
      items.push({type:'line', x1:x, y1:y, x2:x, y2:y+dir*9, width:2.6, stroke:'line'});
      items.push({type:'circle', cx:x, cy:y+dir*16, r:6.5, fill:'green', stroke:'line', width:1.8});
    };
    const flag = (x, y, dir = -1) => {
      items.push({type:'line', x1:x, y1:y, x2:x, y2:y+dir*16, width:2.6, stroke:'line'});
      items.push({type:'polygon', points:[[x, y+dir*16], [x+10, y+dir*12], [x, y+dir*7]], fill:'coral', stroke:'line', width:1.6});
    };
    const lamp = (x, y, dir = -1) => {
      items.push({type:'line', x1:x, y1:y, x2:x, y2:y+dir*15, width:2.6, stroke:'line'});
      items.push({type:'circle', cx:x, cy:y+dir*19, r:5.2, fill:'yellow', stroke:'line', width:1.8});
    };
    const kind = o.kind;
    if (kind === '两端' || kind === '一端' || kind === '都不栽' || kind === '全长' || kind === '间距') {
      const x0 = 34, x1 = 346, gy = 142;
      items.push({type:'line', x1:x0, y1:gy, x2:x1, y2:gy, width:3.4, stroke:'line'});
      const count = o.count;
      const intervals = (kind === '两端' || kind === '一端' || kind === '都不栽') ? count : count - 1;
      const step = (x1 - x0) / intervals;
      let trees;
      if (kind === '两端') trees = range(count + 1);
      else if (kind === '一端') trees = range(count);
      else if (kind === '都不栽') trees = range(count - 1).map(i => i + 1);
      else trees = range(count);
      for (const i of trees) tree(x0 + i * step, gy);
      const text = {两端:'小路一侧两端都栽', 一端:'小路一侧只栽一端（右端不栽）', 都不栽:'小路一侧两端都不栽', 全长:`一侧从头到尾共 ${count} 棵树`, 间距:`一侧从头到尾共 ${count} 棵树`}[kind];
      return {view:[0, 0, 380, 190], label:text, caption:text, items};
    }
    if (kind === '圆形' || kind === '圆形周长') {
      const cx = 110, cy = 108, R = 82;
      items.push({type:'circle', cx, cy, r:R, fill:'none', stroke:'line', width:3});
      for (let i = 0; i < o.count; i++) {
        const a = 2 * Math.PI * i / o.count - Math.PI / 2;
        items.push({type:'circle', cx:cx+R*Math.cos(a), cy:cy+R*Math.sin(a), r:5, fill:'green', stroke:'line', width:1.6});
      }
      const text = `圆形花坛一周共 ${o.count} 棵树`;
      return {view:[0, 0, 220, 220], label:text, caption:text, items};
    }
    if (kind === '两侧都不插' || kind === '两侧都装') {
      const x0 = 34, x1 = 346, top = 142, bottom = 168;
      items.push({type:'rect', x:x0, y:top, w:x1-x0, h:bottom-top, fill:'paper', stroke:'line', width:2});
      const n = o.count, step = (x1 - x0) / n;
      const idx = kind === '两侧都装' ? range(n + 1) : range(n - 1).map(i => i + 1);
      for (const i of idx) {
        const x = x0 + i * step;
        if (kind === '两侧都装') { lamp(x, top, -1); lamp(x, bottom, 1); }
        else { flag(x, top, -1); flag(x, bottom, 1); }
      }
      const text = kind === '两侧都装' ? '小路两侧都装路灯，两端都装' : '小路两侧都插彩旗，两端都不插';
      return {view:[0, 0, 380, 230], label:text, caption:text, items};
    }
    if (kind === '正方形') {
      const left = 52, right = 196, top = 38, bottom = 182;
      items.push({type:'rect', x:left, y:top, w:right-left, h:bottom-top, fill:'none', stroke:'line', width:3});
      const n = o.count, side = right - left, step = side / n, pts = [];
      for (let i = 0; i < n; i++) pts.push([left + i * step, bottom]);
      for (let j = 0; j < n; j++) pts.push([right, bottom - j * step]);
      for (let i = 0; i < n; i++) pts.push([right - i * step, top]);
      for (let j = 0; j < n; j++) pts.push([left, top + j * step]);
      for (const [x, y] of pts) tree(x, y, -1, 0.7);
      const text = `正方形花坛，每边 ${n} 个间隔，四角都栽`;
      return {view:[0, 0, 250, 220], label:text, caption:text, items};
    }
    // 爬楼
    const fh = 16, x0 = 28, w = 96, base = 190, to = o.to, from = o.from;
    for (let i = 1; i <= to; i++) {
      const y = base - i * fh, hot = i > from && i <= to;
      items.push({type:'rect', x:x0, y, w, h:fh, rx:2, fill:hot ? 'yellow' : 'paper', stroke:'line', width:1.6});
      items.push({type:'text', x:x0+w+22, y:y+12, text:`${i} 楼`, size:11, fill:'ink'});
    }
    const text = `每层 ${o.per} 级台阶，从 ${from} 楼走到 ${to} 楼`;
    return {view:[0, 0, 210, 200], label:text, caption:text, items};
  }

  function areaFigure(o) {
    const items = [];
    if (o.kind === 'cut') {
      const {a, b, x, y} = o;
      const s = Math.min(210 / a, 140 / b);
      const ox = 50, oy = 190, W = a * s, H = b * s, rx = ox + W, ty = oy - H;
      items.push({type:'rect', x:ox, y:ty, w:W, h:H, fill:'yellow', stroke:'line', width:3});
      items.push({type:'polygon', points:[[rx, ty], [rx - x * s, ty], [rx, ty + y * s]], fill:'paper', stroke:'line', width:2.6});
      items.push({type:'text', x:rx - x * s / 2, y:ty - 8, text:`${x} 厘米`, size:12, fill:'ink'});
      items.push({type:'text', x:rx + 8, y:ty + y * s / 2 + 4, text:`${y} 厘米`, size:12, fill:'ink', anchor:'start'});
      return {view:[0, 0, 380, 220], label:`长 ${a} 厘米、宽 ${b} 厘米的长方形，右上角剪去直角边为 ${x}、${y} 厘米的三角形`, caption:'黄色是剩下的阴影部分', items};
    }
    if (o.kind === 'corners') {
      const {a, b, p, q, r, t} = o;
      const s = Math.min(220 / a, 136 / b);
      const ox = 56, oy = 184, W = a * s, H = b * s, rx = ox + W, ty = oy - H;
      items.push({type:'rect', x:ox, y:ty, w:W, h:H, fill:'yellow', stroke:'line', width:3});
      items.push({type:'polygon', points:[[ox, ty], [ox + p * s, ty], [ox, ty + q * s]], fill:'paper', stroke:'line', width:2.6});
      items.push({type:'polygon', points:[[rx, oy], [rx - r * s, oy], [rx, oy - t * s]], fill:'paper', stroke:'line', width:2.6});
      items.push({type:'text', x:ox + p * s / 2, y:ty - 6, text:String(p), size:12, fill:'ink'});
      items.push({type:'text', x:ox - 10, y:ty + q * s / 2 + 4, text:String(q), size:12, fill:'ink', anchor:'end'});
      items.push({type:'text', x:rx - r * s / 2, y:oy + 16, text:String(r), size:12, fill:'ink'});
      items.push({type:'text', x:rx + 8, y:oy - t * s / 2 + 4, text:String(t), size:12, fill:'ink', anchor:'start'});
      return {view:[0, 0, 380, 220], label:`长 ${a} 厘米、宽 ${b} 厘米的长方形，左上角和右下角各剪去一个直角三角形，直角边已在图中标出`, caption:'图中数字是两个空白三角形的直角边长（厘米）', items};
    }
    const {a, c, h} = o;
    const s = Math.min(230 / c, 130 / h);
    const ox = 60, oy = 188, W = c * s, H = h * s, topW = a * s;
    const BL = [ox, oy], BR = [ox + W, oy], TR = [ox + topW, oy - H], TL = [ox, oy - H];
    items.push({type:'polygon', points:[BL, BR, TR, TL], fill:'paper', stroke:'line', width:3});
    items.push({type:'polygon', points:[BL, BR, TR], fill:'yellow', stroke:'line', width:2.2});
    items.push({type:'text', x:ox + topW / 2, y:oy - H - 9, text:`上底 ${a} 厘米`, size:12, fill:'ink'});
    items.push({type:'text', x:ox + W / 2, y:oy + 20, text:`下底 ${c} 厘米`, size:12, fill:'ink'});
    items.push({type:'text', x:ox - 10, y:oy - H / 2 + 4, text:`高 ${h} 厘米`, size:12, fill:'ink', anchor:'end'});
    return {view:[0, 0, 380, 225], label:`上底 ${a} 厘米、下底 ${c} 厘米、高 ${h} 厘米的直角梯形，连接上底右端与下底左端，下方为阴影三角形`, caption:'黄色是阴影三角形', items};
  }

  // ---------- 题图：数三角形、一笔画 ----------
  function triangleFigure(n, extra) {
    const ax = 180, ay = 24, bx = 32, by = 176, cx = 328;
    const items = [{type:'polygon', points:[[ax, ay], [bx, by], [cx, by]], fill:'none', stroke:'line', width:3.2}];
    for (let i = 1; i < n; i++) {
      const px = bx + (cx - bx) * i / n;
      items.push({type:'line', x1:ax, y1:ay, x2:px, y2:by, width:2, stroke:'line'});
    }
    const fracs = extra === 0 ? [] : extra === 1 ? [0.56] : [0.4, 0.66];
    for (const f of fracs) {
      const y = ay + (by - ay) * f;
      items.push({type:'line', x1:ax + (bx - ax) * f, y1:y, x2:ax + (cx - ax) * f, y2:y, width:2.2, stroke:'line'});
    }
    const cap = `底边分成 ${n} 段${extra ? `，内部另有 ${extra} 条与底边平行的线` : ''}`;
    return {view:[0, 0, 360, 200], label:cap, caption:cap, items};
  }

  function strokeFigure(edges) {
    const items = [], pts = new Map(), cap = '黑点是线段的端点，数一数每个黑点连着几条线';
    for (const [a, b] of edges) {
      items.push({type:'line', x1:a[0], y1:a[1], x2:b[0], y2:b[1], width:3, stroke:'line'});
      pts.set(a.join(','), a);
      pts.set(b.join(','), b);
    }
    for (const p of pts.values()) items.push({type:'dot', cx:p[0], cy:p[1], r:3.2, fill:'ink'});
    return {view:[0, 0, 240, 210], label:cap, caption:cap, items};
  }

  function gridEdges(cols, rows) {
    const cellW = Math.min(46, 156 / cols), cellH = 40;
    const x0 = (240 - cols * cellW) / 2, y0 = (206 - rows * cellH) / 2, edges = [];
    const pt = (c, r) => [x0 + c * cellW, y0 + r * cellH];
    for (let r = 0; r <= rows; r++) for (let c = 0; c < cols; c++) edges.push([pt(c, r), pt(c + 1, r)]);
    for (let c = 0; c <= cols; c++) for (let r = 0; r < rows; r++) edges.push([pt(c, r), pt(c, r + 1)]);
    return edges;
  }

  function strokePreset(kind) {
    if (kind === '五角星') {
      const pts = range(5).map(i => {
        const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
        return [Math.round(120 + 74 * Math.cos(a)), Math.round(112 + 74 * Math.sin(a))];
      });
      return {edges: range(5).map(i => [pts[i], pts[(i + 2) % 5]]), caption:'五角星的五个顶点两两连线'};
    }
    if (kind === '房子') {
      const P = {bl:[60, 176], br:[180, 176], tr:[180, 104], tl:[60, 104], top:[120, 40]};
      return {edges:[[P.bl, P.br], [P.br, P.tr], [P.tr, P.tl], [P.tl, P.bl], [P.tl, P.top], [P.top, P.tr]], caption:'正方形上面加一个三角形屋顶'};
    }
    if (kind === '三角形') {
      const P = {l:[40, 172], r:[200, 172], top:[120, 44], mid:[120, 172]};
      return {edges:[[P.l, P.top], [P.top, P.r], [P.l, P.mid], [P.mid, P.r], [P.top, P.mid]], caption:'三角形中间加一条从顶点到底边的线'};
    }
    const grids = {'日':[1, 2], '田':[2, 2], '目':[1, 3], '2×3':[2, 3], '3×2':[3, 2], '3×3':[3, 3], '4×2':[4, 2], '2×4':[2, 4]};
    const [cols, rows] = grids[kind];
    return {edges: gridEdges(cols, rows), caption:`${cols} 列 ${rows} 行小方格组成的方格图`};
  }

  function countOdd(edges) {
    const deg = new Map(), key = p => p[0] + ',' + p[1];
    for (const [a, b] of edges) {
      deg.set(key(a), (deg.get(key(a)) || 0) + 1);
      deg.set(key(b), (deg.get(key(b)) || 0) + 1);
    }
    return [...deg.values()].filter(v => v % 2).length;
  }

  // ---------- 错步诊断的四类三步解法模板 ----------
  function diagnosis(o) {
    const labels = ['第 1 步', '第 2 步', '第 3 步', '没有错误'];
    const answer = o.bad < 0 ? '没有错误' : labels[o.bad];
    return card('错步诊断 · ' + o.topic, o.scenario + '小助手的解法如下，从第几步开始出错？', o.hint, o.explanation,
      answer, labels.filter(x => x !== answer), '', null, {steps: o.steps});
  }

  function diagTree({n, pick}) {
    const gap = pick([4, 5, 6, 8]), count = n(4, 8), L = gap * count;
    const perSide = count + 1, total = perSide * 2;
    const kind = pick(['ok', 'step1', 'step2', 'step3']);
    let s1 = `间隔数：${L} ÷ ${gap} = ${count}（个）`;
    let s2 = `每侧棵数：${count} + 1 = ${perSide}（棵）`;
    let s3 = `两侧共栽：${perSide} × 2 = ${total}（棵）`;
    let bad = -1;
    if (kind === 'step1') {
      bad = 0;
      s1 = `间隔数：${L} ÷ ${gap} + 1 = ${count + 1}（个）`;
      s2 = `每侧棵数：${count + 1} + 1 = ${count + 2}（棵）`;
      s3 = `两侧共栽：${count + 2} × 2 = ${total + 2}（棵）`;
    } else if (kind === 'step2') {
      bad = 1;
      s2 = `每侧棵数：和间隔数一样多，${count}（棵）`;
      s3 = `两侧共栽：${count} × 2 = ${2 * count}（棵）`;
    } else if (kind === 'step3') {
      bad = 2;
      s3 = `两侧共栽：${perSide}（棵）`;
    }
    let explanation;
    if (bad < 0) explanation = `三步都对：${L}÷${gap}=${count} 个间隔，每侧 ${perSide} 棵，两侧 ${total} 棵。`;
    else if (bad === 0) explanation = `间隔数应是 ${L}÷${gap}=${count}，第 1 步不该再加 1。每侧 ${perSide} 棵，两侧 ${total} 棵。`;
    else if (bad === 1) explanation = `两端都栽，每侧应比间隔数多 1：${count}+1=${perSide} 棵。第 2 步漏了加 1，两侧应 ${total} 棵。`;
    else explanation = `每侧 ${perSide} 棵，小路有两侧，共 ${perSide}×2=${total} 棵。第 3 步只算了一侧。`;
    return diagnosis({
      topic:'植树问题', scenario:`小路长 ${L} 米，两侧每隔 ${gap} 米栽一棵树，两端都栽，共栽几棵？`,
      steps:[s1, s2, s3], bad, hint:'先想一侧栽几棵：间隔数加 1；再想路有几侧。', explanation
    });
  }

  function diagChicken({n, pick}) {
    const heads = n(4, 7) * 2, rabbits = n(2, heads / 2 - 1), chickens = heads - rabbits;
    const legs = 2 * chickens + 4 * rabbits, diff = legs - 2 * heads;
    const kind = pick(['ok', 'div4', 'rabbitAsk', 'subHeads']);
    let steps = [
      `假设全是鸡：${heads} × 2 = ${2 * heads}（条腿）`,
      `比实际少：${legs} − ${2 * heads} = ${diff}（条腿）`,
      `每只兔多 2 条腿，兔：${diff} ÷ 2 = ${rabbits}（只）`
    ];
    let bad = -1;
    if (kind === 'div4') {
      const rr = rabbits % 2 === 0 ? rabbits : rabbits + 1;
      if (rr >= heads - 1) return diagChicken({n, pick});
      const cc = heads - rr, ll = 2 * cc + 4 * rr, dd = ll - 2 * heads;
      steps = [
        `假设全是鸡：${heads} × 2 = ${2 * heads}（条腿）`,
        `比实际少：${ll} − ${2 * heads} = ${dd}（条腿）`,
        `每只兔有 4 条腿，兔：${dd} ÷ 4 = ${dd / 4}（只）`
      ];
      bad = 2;
      return diagnosis({
        topic:'鸡兔同笼', scenario:`笼里鸡和兔共 ${heads} 只，一共 ${ll} 条腿，兔有几只？`, steps, bad,
        hint:'假设全是鸡后，少的腿是谁多出来的？每只兔多几条？',
        explanation:`兔比鸡多 2 条腿，不是 4 条。${heads} 只里有 ${rr} 只兔。第 3 步该用 ${2 * rr} ÷ 2 = ${rr} 只。`
      });
    }
    if (kind === 'rabbitAsk') {
      steps = [
        `假设全是兔：${heads} × 4 = ${4 * heads}（条腿）`,
        `比实际多：${4 * heads} − ${legs} = ${4 * heads - legs}（条腿）`,
        `每只鸡少 2 条腿，兔：${4 * heads - legs} ÷ 2 = ${(4 * heads - legs) / 2}（只）`
      ];
      bad = 2;
      return diagnosis({
        topic:'鸡兔同笼', scenario:`笼里鸡和兔共 ${heads} 只，一共 ${legs} 条腿，兔有几只？`, steps, bad,
        hint:'假设全是兔，多出来的腿是鸡“少算”的。算出的结果是谁的只数？',
        explanation:`前两步对，但 ${4 * heads - legs} ÷ 2 = ${chickens} 算的是鸡。兔应是 ${heads} − ${chickens} = ${rabbits} 只。`
      });
    }
    if (kind === 'subHeads') {
      const wrongDiff = legs - heads;
      steps = [
        `假设全是鸡：${heads} × 2 = ${2 * heads}（条腿）`,
        `比实际少：${legs} − ${heads} = ${wrongDiff}（条腿）`,
        `每只兔多 2 条腿，兔：${wrongDiff} ÷ 2 = ${wrongDiff / 2}（只）`
      ];
      bad = 1;
      return diagnosis({
        topic:'鸡兔同笼', scenario:`笼里鸡和兔共 ${heads} 只，一共 ${legs} 条腿，兔有几只？`, steps, bad,
        hint:'假设全是鸡，一共该有多少条腿？要用实际腿数减去它。',
        explanation:`假设全是鸡有 ${2 * heads} 条腿，第 2 步应 ${legs} − ${2 * heads} = ${diff}。兔 ${diff} ÷ 2 = ${rabbits} 只。`
      });
    }
    return diagnosis({
      topic:'鸡兔同笼', scenario:`笼里鸡和兔共 ${heads} 只，一共 ${legs} 条腿，兔有几只？`, steps, bad,
      hint:'假设全是鸡，少的腿都是兔多出来的。',
      explanation:`三步都对：${heads}×2=${2 * heads}，${legs}−${2 * heads}=${diff}，${diff}÷2=${rabbits} 只兔。`
    });
  }

  function diagProfitLoss({n, pick}) {
    const gap = pick([2, 3, 4]), bags = n(5, 9), a = n(3, 5), per2 = a + gap;
    let extra;
    if (gap === 2) extra = n(1, bags - 1);
    else if (gap === 3) extra = pick(range(Math.floor((bags - 1) / 3)).map(i => (i + 1) * 3));
    else extra = pick(range(Math.floor((bags - 1) / 2)).map(i => (i + 2) * 2).filter(v => v <= bags - 1));
    if (!extra || extra >= bags) return diagProfitLoss({n, pick});
    const missing = gap * bags - extra, total = a * bags + extra;
    const kind = pick(['ok', 'step2', 'step3']);
    let s1 = `每袋多装：${per2} − ${a} = ${gap}（粒）`;
    let s2 = `一共多需要：${extra} + ${missing} = ${extra + missing}（粒），袋数：${extra + missing} ÷ ${gap} = ${bags}（袋）`;
    let s3 = `种子总数：${a} × ${bags} + ${extra} = ${total}（粒）`;
    let bad = -1;
    if (kind === 'step2') {
      bad = 1;
      const diff2 = missing - extra, bagsW = diff2 / gap, totalW = a * bagsW + extra;
      s2 = `一共相差：${missing} − ${extra} = ${diff2}（粒），袋数：${diff2} ÷ ${gap} = ${bagsW}（袋）`;
      s3 = `种子总数：${a} × ${bagsW} + ${extra} = ${totalW}（粒）`;
    } else if (kind === 'step3') {
      bad = 2;
      s3 = `种子总数：${a} × ${bags} = ${a * bags}（粒）`;
    }
    let explanation;
    if (bad < 0) explanation = `三步都对：每袋差 ${gap} 粒，总共差 ${extra}+${missing}=${extra + missing} 粒，${bags} 袋，共 ${total} 粒。`;
    else if (bad === 1) explanation = `多出的 ${extra} 粒和缺少的 ${missing} 粒要相加：${extra}+${missing}=${extra + missing}，${extra + missing}÷${gap}=${bags} 袋，共 ${total} 粒。第 2 步错在相减。`;
    else explanation = `袋数 ${bags} 袋，总数应是 ${a}×${bags}+${extra}=${total} 粒。第 3 步漏了多出的 ${extra} 粒。`;
    return diagnosis({
      topic:'盈亏比较', scenario:`往袋里装种子，每袋 ${a} 粒多 ${extra} 粒，每袋 ${per2} 粒缺 ${missing} 粒，共有几粒？`,
      steps:[s1, s2, s3], bad, hint:'从“多出”到“还缺”，两次需求一共差了多少粒？', explanation
    });
  }

  function diagConcentration({n, pick}) {
    const type = pick(['water', 'sugar']);
    const [w, p, add, v] = pick(type === 'water'
      ? [[200, 10, 50, 8], [200, 15, 50, 12], [200, 20, 50, 16], [300, 20, 100, 15], [400, 10, 100, 8], [400, 15, 100, 12], [400, 20, 100, 16], [200, 15, 100, 10]]
      : [[200, 10, 50, 28], [200, 20, 50, 36], [100, 10, 20, 25], [100, 20, 25, 36], [200, 10, 100, 40], [300, 10, 100, 32.5]]);
    const solute = w * p / 100;
    const kind = pick(['ok', 'step2', 'step3']);
    if (type === 'water') {
      const steps = [
        `原来含糖：${w} × ${p}% = ${solute}（克）`,
        `加水后糖水：${w} + ${add} = ${w + add}（克）`,
        `含糖率：${solute} ÷ ${w + add} = ${v}%`
      ];
      let bad = -1, explanation;
      if (kind === 'step2') {
        bad = 1;
        steps[1] = `加水后糖水还是 ${w}（克）`;
        steps[2] = `含糖率：${solute} ÷ ${w} = ${p}%`;
        explanation = `加了水，糖水总量变成 ${w}+${add}=${w + add} 克。第 2 步没算新重量，含糖率应为 ${solute}÷${w + add}=${v}%。`;
      } else if (kind === 'step3') {
        bad = 2;
        steps[2] = `含糖率：${solute} ÷ ${w} = ${p}%`;
        explanation = `糖水总量已经是 ${w + add} 克，第 3 步不该再除以 ${w}。${solute}÷${w + add}=${v}%。`;
      } else {
        explanation = `三步都对：糖 ${solute} 克不变，糖水变为 ${w + add} 克，含糖率 ${solute}÷${w + add}=${v}%。`;
      }
      return diagnosis({
        topic:'浓度配比', scenario:`有 ${w} 克含糖 ${p}% 的糖水，加入 ${add} 克水后，含糖率是多少？`,
        steps, bad, hint:'加水后，糖变了吗？糖水总重量变了吗？', explanation
      });
    }
    const steps = [
      `原来含糖：${w} × ${p}% = ${solute}（克）`,
      `加糖后：糖 ${solute} + ${add} = ${solute + add} 克，糖水 ${w} + ${add} = ${w + add} 克`,
      `含糖率：${solute + add} ÷ ${w + add} = ${v}%`
    ];
    const wrongRate = Math.round((solute + add) / w * 1000) / 10;
    let bad = -1, explanation;
    if (kind === 'step2') {
      bad = 1;
      steps[1] = `加糖后：糖 ${solute} + ${add} = ${solute + add} 克，糖水还是 ${w} 克`;
      steps[2] = `含糖率：${solute + add} ÷ ${w} = ${wrongRate}%`;
      explanation = `加进去的糖也会使糖水变重：${w}+${add}=${w + add} 克。第 2 步没更新糖水重量，含糖率应为 ${v}%。`;
    } else if (kind === 'step3') {
      bad = 2;
      steps[2] = `含糖率：${solute + add} ÷ ${w} = ${wrongRate}%`;
      explanation = `糖水总重已是 ${w + add} 克，第 3 步不该除以 ${w}。正确含糖率 ${v}%。`;
    } else {
      explanation = `三步都对：糖 ${solute + add} 克，糖水 ${w + add} 克，含糖率 ${v}%。`;
    }
    return diagnosis({
      topic:'浓度配比', scenario:`有 ${w} 克含糖 ${p}% 的糖水，加入 ${add} 克糖后，含糖率是多少？`,
      steps, bad, hint:'加的是糖：糖和糖水总重量都变了吗？', explanation
    });
  }

  // d 是难度，n(a,b) 取闭区间内的整数。每类题的首选干扰项来自常见误解。
  const forms = {
    等量代换({d,n,pick}) {
      const [a,b,c] = pick([['西瓜','梨','枣'],['南瓜','苹果','栗子'],['木箱','木盒','木块']]);
      const x = n(2,3+d), y = n(2,4+d), z = d ? 2 : 1, k = d===2 ? 2 : 1;
      const v = x*y*k;
      return card('天平小铺', `同种物品一样重。1 个${a}和 ${x} 个${b}一样重，${z} 个${b}和 ${z*y} 个${c}一样重。${k} 个${a}相当于几个${c}？`,
        `先把第二条线索变成“一个${b}有多重”，再换第一条线索。`,
        `每个${b}抵 ${y} 个${c}。${k} 个${a}抵 ${k*x} 个${b}，也就是 ${k*x} × ${y} = ${v} 个${c}。`,
        v, [x*y, x+y, k*x+y, v+x, v-y, k*x+y*z, v*2], ' 个');
    },

    余数定位({d,n,pick}) {
      const a = n(3+d,6+d), b = n(1,a-1), v = a*n(2+d,6+d)+b;
      const high = d===2, delta = n(1,a-1), limit = high ? v+delta : v-delta;
      const obj = pick(['桃子','贝壳','彩蛋','橙子']);
      return card('神秘小篮', `一篮${obj}每 ${a} 个装一盒，装满尽可能多的盒后还剩 ${b} 个。总数${high?'少于':'多于'} ${limit} 个，${high?'最多':'最少'}有几个？`,
        '把余下的先放旁边。每多装一整盒，总数会增加几个？',
        `符合余数的相邻数量有 ${v-a}、${v}、${v+a}。从 ${limit} 往${high?'小':'大'}找，最先碰到 ${v}，就是 ${(v-b)/a} 盒余 ${b} 个。`,
        v,[v-b, v+a, v-a, limit, v+1, v-1],' 个');
    },

    周期推理({d,n,shuffle,pick}) {
      const size = n(4,4+d), colors = shuffle(['红','黄','绿','蓝','橙','紫']).slice(0,size);
      const skip = d ? n(2,7) : 0, each = d===2 ? n(2,4) : 1;
      const k = n(6,19+d*4), pos = skip*each+k, index = (pos-1)%size;
      const obj = pick(['彩珠','彩球','彩灯']);
      return card('彩虹长队', `一排${obj}按${colors.join('、')}的顺序反复排列，从${colors[0]}开始。${skip?`先从开头拿走 ${skip*each} 个。`:''}从余下的开头数，第 ${k} 个是什么颜色？`,
        '想想它在最初的队伍中排第几，再按重复的一小段来分组。',
        `原来排第 ${pos}。每 ${size} 个一轮，前面有 ${Math.floor((pos-1)/size)} 整轮，它是下一轮第 ${index+1} 个，所以是${colors[index]}色。`,
        colors[index]+'色',colors.map(c=>c+'色'));
    },

    极端情况({d,n,pick}) {
      const k = d ? 2+d : n(2,3), counts = [n(k,k+4),n(k,k+3),d ? n(1,k-1) : n(k,5)];
      const worst = counts.map(v=>Math.min(v,k-1)), v = sum(worst)+1;
      const obj = pick(['珠子','卡片','积木','棋子']);
      return card('盲摸挑战', `袋中${obj}有红色 ${counts[0]} 个、蓝色 ${counts[1]} 个、绿色 ${counts[2]} 个。闭眼摸出不放回，至少摸几个能保证有 ${k} 个同色？`,
        '先想怎样尽量不凑齐同色。还要看每种颜色实际有几个。',
        `还没凑齐时，红、蓝、绿最多各取 ${worst.join('、')} 个，一共 ${v-1} 个。这种情况能做到，再摸一个才一定凑齐。`,
        v,[v-1,v+1,k,3*(k-1)+1,sum(counts),v-2],' 个');
    },

    移多补少({d,n,pick}) {
      const x = n(2,5+d*2), end = d ? n(1,x) : 0, diff = 2*x+(d===2?-end:end);
      const obj = pick(['星星','橡果','松子','宝石']);
      return card('口袋魔法', `甲比乙多 ${diff} 颗${obj}。甲给乙几颗后，${d===0?'两人就一样多':d===1?`甲比乙还多 ${end} 颗`:`乙反而比甲多 ${end} 颗`}？`,
        '每次递过去一颗，一个口袋少一颗，另一个口袋也有变化。',
        `每给一颗，甲的领先数就减少 2。要${d===2?'从领先变为落后':'达到目标'}，领先数要减少 ${x*2}，所以给 ${x} 颗。`,
        x,[x*2,diff,x+1,x-1,x+end,x+2],' 颗');
    },

    逆向还原({d,n,pick}) {
      const x=n(3,7+d), a=n(1,Math.min(4,x-1)), b=n(1,5), times=d+1;
      let y=x;
      for(let i=0;i<times;i++) y=2*y-a;
      const obj=pick(['蘑菇','松果','花苞']);
      return card('月光宝篮', `每夜篮中${obj}的数量变为两倍，随后在早晨拿走 ${a} 个。这样经过 ${times} 夜，最后一次拿完后还有 ${y} 个。第一夜前有几个？`,
        '从最后的数量往回走，先撤销早晨的动作，再撤销夜晚的变化。',
        `每次倒推都要先加回 ${a}，再除以 2。倒推 ${times} 次的数量变化是 ${[y,...range(times).map(i=>a+(y-a)/2**(i+1))].join(' → ')}。`,
        x,[x+a, x+1, x-1, x+b, x*2, x+a+1],' 个');
    },

    间隔计数({d,n,pick}) {
      const obj=pick(['钟声','鼓声','笛声']), a=n(3,6), b=n(a+1,9+3*d), gap=n(2,4+d);
      const v=(b-1)*gap;
      return card('森林回声', `${obj}每次间隔相同。响 ${a} 次，从第一声到最后一声用了 ${(a-1)*gap} 秒。响 ${b} 次，从第一声到最后一声要几秒？`,
        '把每一声画成一个点。时间用在点上，还是用在相邻两点之间？',
        `${a} 声有 ${a-1} 个间隔，每个间隔 ${gap} 秒。${b} 声有 ${b-1} 个间隔，合计 ${v} 秒。`,
        v,[b*gap,v-gap,v+1,v+gap*2,v-1],' 秒');
    },

    终点判断({d,n,pick}) {
      const obj=pick(['小蜗牛','小毛虫','小壁虎']), net=n(1,3+d), down=n(1,3+d), up=net+down;
      const day=n(3,6+2*d), start=d?n(1,5):0, target=start+(day-1)*net+up-n(0,net-1);
      return card('爬上树冠', `${obj}从离地 ${start} 米处出发，白天向上爬 ${up} 米，夜里滑下 ${down} 米。它第一次到达离地 ${target} 米处是第几天？`,
        '到顶的那天还需要计算夜里滑下的距离吗？',
        `一昼夜净爬 ${net} 米。第 ${day-1} 天最多到 ${start+(day-2)*net+up} 米，第 ${day} 天能到 ${start+(day-1)*net+up} 米，所以第 ${day} 天首次达到。`,
        day,[day+1,day-1,Math.ceil((target-start)/net),day+2,day-2],' 天');
    },

    数位统计({d,n,pick}) {
      const digit=d===2 ? 0 : n(1,7), lo=d ? n(1,20) : 1;
      const hi=d===2?n(118,196):n(10*digit+10,99);
      const positions=[1,10,100].map(p=>range(hi-lo+1).filter(i=>i+lo>=p&&Math.floor((i+lo)/p)%10===digit).length);
      const v=sum(positions), single=range(hi-lo+1).filter(i=>String(i+lo).includes(String(digit))).length;
      return card('印章工坊', `${pick(['树屋','花盆','书架'])}编号从 ${lo} 到 ${hi}，两端都算，不在开头补零。每印一个数字就盖一次章。数字 ${digit} 要盖多少次？`,
        '个位和十位分开数。同一个编号里，目标数字可能出现两次。',
        `个位有 ${positions[0]} 次，十位有 ${positions[1]} 次，百位有 ${positions[2]} 次。每次都单独计数，共 ${v} 次。`,
        v,[single,v-1,v+1,positions[0],positions[1],v+2],' 次');
    },

    方阵分层({d,n,pick}) {
      const t=1+d, w=n(2*t+2,2*t+7), h=n(w+1,w+6);
      const inner=(w-2*t)*(h-2*t), v=w*h-inner;
      const obj=pick(['地砖','花盆','彩灯']);
      return card('换新计划', `${obj}排成长方阵，${h} 行，每行 ${w} 个。把最外侧连续 ${t} 圈（每圈指紧贴外边的一层）的${obj}全部换掉，共要换几个？`,
        '不妨反过来，先找出中间完全不需要更换的长方阵。',
        `两侧各去掉 ${t} 层，内圈剩 ${h-2*t} 行，每行 ${w-2*t} 个。总数 ${h*w} 减去 ${inner}，要换 ${v} 个。`,
        v,[inner,(h+w)*2*t,(h+w-2)*2*t,v-4,v+4,v+2],' 个');
    },

    分类枚举({d,n,shuffle}) {
      const a=shuffle(range(9).map(i=>i+1)).slice(0,n(3+d,5+d));
      if(d) a.push(0);
      const cards=shuffle(a), threshold=d===2?a[n(0,2)]*10:0;
      const eligible=cards.filter(c=>c>0&&c*10>=threshold), v=eligible.length*(a.length-1);
      return card('两位数密码', `有数字卡 ${cards.join('、')} 各一张。任选两张拼成一个两位数，首位不能是零。能拼出多少个${threshold?'不小于 '+threshold+' 的':''}不同两位数？`,
        '先固定十位，列出哪些数字能放在这个位置，再挑个位。',
        `十位可用 ${eligible.sort().join('、')}。每次用掉一张，个位都能从另外 ${a.length-1} 张里选，共 ${eligible.length} × ${a.length-1} = ${v} 个。`,
        v,[a.length**2,a.length*(a.length-1),eligible.length*a.length,v-1,v+1,v+eligible.length],' 个');
    },

    盈亏比较({d,n,pick}) {
      const bags=n(5,9+6*d), a=n(3,7+3*d), gap=n(1,2+2*d), extra=n(1,bags-1), missing=gap*bags-extra;
      const v=a*bags+extra, obj=pick(['种子','糖果','珍珠']);
      return card('分袋难题', `往同一批袋子装${obj}。每袋装 ${a} 粒，多出 ${extra} 粒。每袋装 ${a+gap} 粒，又缺 ${missing} 粒。共有多少粒${obj}？`,
        '从有多余到不够用，所有袋子的总需求增加了多少？',
        `需求增加 ${extra} + ${missing} = ${extra+missing} 粒，每袋多装 ${gap} 粒，共 ${bags} 袋。原有 ${a} × ${bags} + ${extra} = ${v} 粒。`,
        v,[a*bags,(a+gap)*bags,v+extra,v-missing,v+gap,v+1],' 粒');
    },

    行程比较({d,n,pick}) {
      const a=n(3,7+d), t=n(5,10+3*d), speed=n(2,6+2*d)*5;
      const b=d ? n(2,6) : 0, obj=pick(['小火车','观光列车','货运列车']);
      return card('穿越山谷', `一列${obj}匀速行驶。完全通过${b?`长 ${b*speed} 米的短桥`:'一根路灯杆'}用 ${a+b} 秒，完全通过长 ${(b+t)*speed} 米的隧道用 ${a+b+t} 秒。车长几米？`,
        '两次从车头进入到车尾离开都包括一个车长。两段路程相差多少？',
        `多走 ${t*speed} 米多用 ${t} 秒，速度是每秒 ${speed} 米。第一次共走 ${(a+b)*speed} 米，扣除 ${b*speed} 米，车长 ${a*speed} 米。`,
        a*speed,[speed,(a+b)*speed,(a+1)*speed,(a-1)*speed,(a+t)*speed,a*speed+10],' 米');
    },

    统筹安排({d,n,pick}) {
      const cap=2+d, count=cap*n(1,3)+n(1,cap-1), time=n(2,5+d);
      const turns=Math.ceil(2*count/cap), v=turns*time, obj=pick(['松饼','豆饼','玉米饼']);
      return card('双面烘烤', `有 ${count} 张${obj}，每张两面都要烤。每轮 ${time} 分钟，每轮中每张饼最多烤一面，炉子每轮最多放 ${cap} 张。每轮后可换饼，最少用几分钟？`,
        '按要烤的总面数计算最少轮数。把饼编号，试着轮流放入。',
        `共 ${2*count} 面，至少要 ${turns} 轮。把编号从头到尾写两遍，按每 ${cap} 个一轮分开，同轮不会重复，刚好 ${v} 分钟。`,
        v,[Math.ceil(count/cap)*2*time,(turns-1)*time,v+time,count*2*time,v+1,turns],' 分钟');
    },

    三角形边界({d,n,pick}) {
      const a=n(3,6+d*2), b=n(a+1,a*2+2);
      const lo=d?n(1,b-1):1, hi=d===2?n(b+1,b+a+1):b+a+2;
      const left=Math.max(lo,b-a+1), right=Math.min(hi,a+b-1), v=right-left+1;
      return card('屋顶选材', `两根${pick(['竹竿','木条','细棒'])}分别长 ${a} 厘米、${b} 厘米。第三根从 ${lo} 到 ${hi} 厘米的整数长度中选。能围成三角形的第三边有几种长度？`,
        '先考虑第三根最短能多短，再考虑它最长能多长。等号能取吗？',
        `第三边必须大于 ${b-a} 且小于 ${b+a}。再结合可选范围，${left} 到 ${right} 厘米都行，含两端共 ${v} 种。`,
        v,[v+1,v-1,v+2,hi-lo+1,2*a,2*a-1,v+3],' 种');
    },

    平均数还原({d,n,pick}) {
      const a=n(3,6+d), before=n(12,24)*10, delta=n(1,4)*(d===0?10:1);
      const add=d===2?2:1, after=before+delta, v=(after*(a+add)-before*a)/10;
      const obj=pick(['松鼠队','白兔队','小鹿队']);
      return card('新队员', `${obj}原有 ${a} 人，平均得 ${before/10} 分。加入 ${add} 人后，原队员得分不变，全队平均得 ${after/10} 分。新队员共得几分？`,
        '平均分不能直接相减。分别算出加入前和加入后全队的总分。',
        `现在共 ${a+add} 人，总分 ${after*(a+add)/10}。原来的总分是 ${before*a/10}，相减得到新队员的 ${v} 分。`,
        v,[after/10,delta/10,v+delta/10,v-delta/10,v+1,v-1],' 分');
    },

    假设替换({d,n,pick}) {
      const count=n(7,12+4*d), correct=n(2,count-2), plus=n(3,6+d), minus=n(1,2+d);
      const initial=minus*count+(d===2?n(2,15):0), score=initial+correct*plus-(count-correct)*minus;
      return card('星星擂台', `${pick(['小鹿','小熊','小兔'])}有 ${initial} 颗星，答了 ${count} 道题。答对一题加 ${plus} 颗，答错一题扣 ${minus} 颗。最后有 ${score} 颗，答对了几道？`,
        '假设全答错，再把一道错题换成对题。总分会多出几颗星？',
        `全答错还剩 ${initial-minus*count} 颗。每把一道错题改对会多 ${plus+minus} 颗。实际多了 ${correct*(plus+minus)} 颗，所以答对 ${correct} 道。`,
        correct,[count-correct,correct+1,correct-1,correct+2,correct-2],' 道');
    },

    小数区间({d,n,pick}) {
      const a=n(12,39), slots=d+1, price=n(2,6), min=10*a-5, max=min+9;
      const high=d===1, val=(high?max:min)*slots*price/100;
      return card('果酱标签', `每瓶${pick(['果酱','蜂蜜','花蜜'])}的实际质量用千克表示，都是两位小数，四舍五入到十分位都是 ${(a/10).toFixed(1)}。按每千克 ${price} 元算，${slots} 瓶${high?'最多':'最少'}值多少元？`,
        '先找所有能舍入到标签数的两位小数。上、下边界都能取到吗？',
        `每瓶可能重 ${min/100} 到 ${max/100} 千克。取${high?'最大':'最小'}值，${slots} 瓶共重 ${(high?max:min)*slots/100} 千克，值 ${val} 元。`,
        val,[a*slots*price/10,(high?min:max)*slots*price/100,val+0.01*slots*price,val-0.01*slots*price,val+0.1],' 元');
    },

    共边建模({d,n,pick}) {
      const sides=n(4,7), x=n(3,8+4*d), length=n(11,36), sticks=(sides-1)*x+1;
      return card('花架工坊', `${pick(['木匠','园丁','小熊'])}用每根长 ${length/10} 米的木棒搭一排正${'〇一二三四五六七'[sides]}边形花架。每边用一根，每添一个只与前一个共用一条边。一共用去 ${length*sticks/10} 米长的木棒，搭了几个？`,
        '先求木棒根数。第一个花架用几根，后面每个又要添几根？',
        `共用 ${sticks} 根。第一个占 ${sides} 根，后面每个添 ${sides-1} 根。剩下的 ${sticks-sides} 根可添 ${x-1} 个，一共有 ${x} 个。`,
        x,[x-1,x+1,Math.ceil(sticks/sides),x+2,x-2,sticks],' 个');
    },

    水量守恒({d,n,pick}) {
      const ratio=n(2,3+d), unit=n(21,56), take=n(7,unit-7);
      const left=ratio*unit+take, right=unit-take, obj=pick(['果汁','清水','牛奶']);
      return card('两桶调配', `甲桶有 ${left/10} 升${obj}，乙桶有 ${right/10} 升。从甲倒给乙几升后，甲的${obj}正好是乙的 ${ratio} 倍？全程没有洒出。`,
        '两桶的总量始终不变。先按最后的倍数分配，看看乙桶应该有多少。',
        `两桶共 ${(left+right)/10} 升。倒完后乙占 1 份，甲占 ${ratio} 份，每份 ${unit/10} 升。乙从 ${right/10} 升增至 ${unit/10} 升，需倒 ${take/10} 升。`,
        take/10,[unit/10,(left-right)/10,(left-ratio*right)/10,(take+1)/10,(take-1)/10,(take+unit)/10],' 升');
    },

    公倍数筛选({d,n,pick}) {
      const factor=n(2,3+d), a=factor*n(2,4), b=a+factor, cycle=a*b/gcd(a,b);
      const skip=d?cycle*n(1,d+1)-n(0,cycle-1):0, v=(Math.floor(skip/cycle)+1)*cycle;
      return card('星光信号', `两盏${pick(['星灯','彩灯','信号灯'])}从第 0 秒一起闪，之后分别每 ${a} 秒、${b} 秒闪一次。严格晚于第 ${skip} 秒的第一次同时闪光在第几秒？`,
        '先找一起闪光的最短周期。注意题目允许的时间从哪一秒开始。',
        `${a} 和 ${b} 的最小公倍数是 ${cycle}。同时闪光的时刻都是它的整数倍，刚超过 ${skip} 的第一个是 ${v}。`,
        v,[a*b,a+b,cycle,v+cycle,v-cycle,v+1,v+factor],' 秒');
    },

    空间分类({d,n,pick}) {
      const size=n(3+d,7+d), q=[2,1,0][d];
      const k=size-2, counts=[k**3,6*k*k,12*k,8];
      const why=[`去掉六个外层，内部每边还剩 ${k} 块，共 ${k} 的三次方`,`每个面去掉边缘，剩 ${k} × ${k} 块，共有六个面`,`在棱上但不在顶点，每条棱有 ${k} 块，共有十二条棱`];
      return card('彩色积木', `正方体六面都涂${pick(['红','蓝','绿'])}色，再沿每条棱 ${size} 等分，切成相同的小正方体。恰有 ${q} 个面被涂色的小正方体共有几块？`,
        '把顶点、棱的中间、面的内部和正方体里面分开考虑。',
        `${why[q]}，所以有 ${counts[q]} 块。`,counts[q],[...counts,size**3,6*size*size,12*size],' 块');
    },

    分数筛选({d,n,pick}) {
      const b=pick([[6,8,9,10,12],[12,14,15,16,18,20],[18,20,21,24,25,28,30]][d]);
      const lo=d?n(1,Math.floor(b/3)):1, hi=d===2?n(Math.ceil(2*b/3),b-1):b-1;
      const list=range(hi-lo+1).map(i=>i+lo).filter(v=>gcd(v,b)===1);
      return card('分数通行证', `分母固定为 ${b}，分子从 ${lo} 到 ${hi} 的整数中选，包含两端。写出的分数里有几个已经是最简分数？`,
        '分子和分母只要有大于一的公因数就能约分。先找分母的质因数。',
        `去掉与 ${b} 有公共质因数的数，可用的分子为 ${list.join('、')}，共 ${list.length} 个。`,
        list.length,[hi-lo+1,hi-lo+1-list.length,list.length+1,list.length-1,list.length+2,list.length+3],' 个');
    },

    比例变化({d,n,pick}) {
      const a=n(2,3+d), b=n(a+3,a+6), drop=n(1,1+d), unit=n(3,12);
      const same=d>0 ? 2 : 1, left=a*same, right=b*same;
      const obj=pick(['彩珠','卡片','纽扣']);
      return card('双色宝盒', `红、蓝两种${obj}的数量比是 ${left}∶${right}。取出 ${drop*unit} 个蓝色的，红、蓝数量比就变成 ${a}∶${b-drop}。原有多少个蓝色的？`,
        '红色数量没变。先让两次的比中，表示红色的份数相同。',
        `原来的比可写成 ${a}∶${b}。蓝色减少 ${drop} 份对应 ${drop*unit} 个，所以每份 ${unit} 个，原有 ${b} × ${unit} = ${b*unit} 个蓝色的。`,
        b*unit,[a*unit,(b-drop)*unit,(b+drop)*unit,b*drop*unit,b*unit+1,b*unit-1],' 个');
    },

    百分数基准({d,n,pick}) {
      const rise=pick([10,20,30,40,50]), cut=d?pick([10,20,30,40]):0;
      const x=n(1,4+d)*100, middle=x*(100+rise)/100, y=middle*(100-cut)/100;
      const obj=pick(['桃树','梨树','杏树']);
      return card('果园档案', `园中${obj}先比原来增加 ${rise}%，${cut?`又移走增加后总数的 ${cut}%，`:''}现在有 ${y} 棵。原来有多少棵？`,
        '每次变化时，百分数对应的整体是什么？从最后一次变化往前推。',
        `${cut?`移走前有 ${y} ÷ ${100-cut}% = ${middle} 棵。`:''}这时的 ${middle} 棵是原来的 ${100+rise}%，所以原有 ${x} 棵。`,
        x,[middle,y,x+10,x-10,x+rise,x+cut,x+100],' 棵');
    },

    分数倒推({d,n,pick}) {
      const a=n(2,4+d), b=n(2,5+d), u=n(2,5), bonus=d===2?n(1,Math.min(3,(a-1)*u-1))*b:0;
      const start=a*b*u, mid=(a-1)*b*u-bonus, end=mid*(b-1)/b;
      return card('翻页小精灵', `${pick(['小熊','小鹿','小兔'])}第一天读了整本书的 1/${a}${bonus?'，又多读了 '+bonus+' 页':''}。第二天读了余下的 1/${b}，还剩 ${end} 页。这本书有多少页？`,
        '把第二天开始时的页数当成一整份，先确定那时还没读多少页。',
        `第二天开始剩 ${end} ÷（${b-1}/${b}）= ${mid} 页。${bonus?'加回多读的 '+bonus+' 页，':''}${mid+bonus} 页占整本的 ${a-1}/${a}，所以共有 ${start} 页。`,
        start,[mid,mid+bonus,start+b,start-b,start+bonus,start+1,mid+a],' 页');
    },

    比例尺面积({d,n,pick}) {
      const a=n(1,3+d), b=a+n(1,3+d), k=n(1,4), scale=pick([100,1000,10000]);
      const v=b*b*k, src=a*a*k;
      return card('缩放地图', `同一片${pick(['花田','森林','果园'])}在比例尺 1∶${b*scale} 的图上占 ${src} 平方厘米。改画在比例尺 1∶${a*scale} 的图上，占多少平方厘米？`,
        '挑一个小正方形来想。长和宽在新图上各放大几倍？',
        `图上每段长度都变为原来的 ${b}/${a}，面积的倍数要乘两次。${src} ×（${b}/${a}）×（${b}/${a}）= ${v} 平方厘米。`,
        v,[a*b*k,src,v+b,v-b,v+1,v-1],' 平方厘米');
    },

    工程进度({d,n,pick}) {
      const teams=n(2,4+d), size=n(2,5), days=n(2,4+d), used=n(1,5);
      const before=(teams+1)*size, after=teams*size, left=teams*days, v=(teams+1)*days+used;
      return card('工期倒计时', `${before} 人原计划 ${left+used} 天完成${pick(['栽树','铺路','采摘'])}。做完 ${used} 天后调走 ${size} 人。每人每天工作量相同，实际从开始到完成一共要几天？`,
        '只给剩下的工作重新分配人手，最后别忘了已经做完的时间。',
        `余下的任务相当于一人做 ${before} × ${left} = ${before*left} 天。由 ${after} 人继续要 ${v-used} 天，加上已做的 ${used} 天，共 ${v} 天。`,
        v,[v-used,left+used,v+used,days,v+1,v-1],' 天');
    },

    排水体积({d,n,pick}) {
      const a=n(1,2+d), b=a+n(1,3), unit=n(1,4);
      const rise=b*b*unit, v=a*a*unit;
      return card('水面升高', `甲、乙两个直圆柱容器的内底面半径比为 ${a}∶${b}。各放一块体积相同的${pick(['石头','铁块','铜块'])}，都完全浸没且水未溢出。甲水面上升 ${rise} 厘米，乙上升几厘米？`,
        '排开的水体积相等。想想圆的半径比会怎样影响面积比。',
        `底面积比为 ${a*a}∶${b*b}。水面升高的距离与底面积成反比，乙升高 ${rise} × ${a*a}/${b*b} = ${v} 厘米。`,
        v,[a*b*unit,rise,v+a,v+1,v+b,v+unit],' 厘米');
    },

    必胜策略({d,n,pick}) {
      const max=n(4,4+d), goal=d===2?1:0, first=n(1,max), count=n(2,4)*(max+1)+first+goal;
      const obj=pick(['松果','栗子','核桃']);
      return card('最后一个', `两人轮流拿 ${count} 个${obj}，每次至少拿 1 个，最多 ${max} 个。拿走最后一个的人${goal?'输':'赢'}。你先手，第一步拿几个才能保证有办法获胜？`,
        '从最后剩下几个时最不想轮到自己开始想。怎样让一来一回拿走固定数量？',
        `先拿 ${first} 个，留下 ${count-first} 个。之后对手每拿一次，你都和他凑成 ${max+1} 个。最后${goal?'只剩一个给对手拿':'正好由你拿完'}。`,
        first,range(max).map(i=>i+1),' 个');
    },

    路径计数({d,n,pick}) {
      const x=n(3,3+d), y=n(2,3+d), a=n(1,x-1), b=n(1,y-1);
      const ways=(w,h)=>{let v=1;for(let i=1;i<=h;i++)v=v*(w+i)/i;return v;};
      const all=ways(x,y), before=ways(a,b), after=ways(x-a,y-b), v=all-before*after;
      return card('封闭路口', `在方格路网上，从起点到${pick(['花园','树屋','营地'])}要沿格线向右走 ${x} 段、向上走 ${y} 段，只许向右或向上。从起点先向右 ${a} 段、再向上 ${b} 段到达的路口封闭。还有几种路线？`,
        '给起点写上 1，封闭处写 0。每个路口的走法由哪两个方向合过来？',
        `逐格把左边和下边的路线数相加。也可从全部 ${all} 条中，减去经封闭点的 ${before} × ${after} 条，剩 ${v} 条。`,
        v,[all,before*after,all-before-after,v+1,v-1,v+2],' 种');
    },

    消长平衡({d,n,pick}) {
      const growth=n(1,4+d), unit=n(1,3+d), init=unit*12, a=growth+6, b=growth+3, c=growth+4;
      const obj=pick(['羊','鹿','兔']);
      return card('青草牧场', `牧草每天匀速生长，每只${obj}每天食量相同。原有草和新草正好够 ${a} 只吃 ${2*unit} 天，或 ${b} 只吃 ${4*unit} 天。换成 ${c} 只，可吃几天？`,
        '把每只每天的食量记作一份。两种吃法的总食量之差来自哪里？',
        `两次食量差 ${growth*2*unit} 份，相差 ${2*unit} 天，每天新长 ${growth} 份。原有 ${init} 份，${c} 只每天净吃 4 份，可吃 ${unit*3} 天。`,
        unit*3,[unit*2,unit*4,unit*3+1,unit*3-1,unit*6,growth+1],' 天');
    },

    容斥计数({d,n,pick}) {
      const a=n(3,8+d), b=n(3,8+d), c=n(3,8+d), ab=n(2,6), ac=n(2,6), bc=n(2,6), all=n(1,d+3);
      const one=a+b+c, two=ab+ac+bc, counts=[a+ab+ac+all,b+ab+bc+all,c+bc+ac+all];
      const pairs=[ab+all,ac+all,bc+all], total=one+two+all, v=[total,two,one][d];
      return card(pick(['森林社团','兴趣小组']), `甲、乙、丙三组各有 ${counts.join('、')} 人。同时参加甲乙、甲丙、乙丙两组的各有 ${pairs.join('、')} 人，均含三组都参加的 ${all} 人。${['至少参加一组','恰好参加两组','只参加一组'][d]}的有几人？`,
        '先把三组都参加的人单独放出来。每一对重叠中，还剩多少人？',
        `两两重叠之和为 ${sum(pairs)}，扣掉三次 ${all} 得恰好两组 ${two} 人。总人次 ${sum(counts)} 减 ${two} × 2 和 ${all} × 3，得只参加一组 ${one} 人。共 ${total} 人。`,
        v,[total,two,one,sum(pairs),sum(counts)-sum(pairs),v+all,v+1],' 人');
    },

    和差问题({d,n,pick}) {
      if (d===0) {
        const small=n(6,20), diff=2*n(1,8), total=2*small+diff;
        const obj=pick(['苹果','橙子','梨','桃子']);
        return card('和差问题', `甲、乙两筐${obj}共 ${total} 个，甲筐比乙筐多 ${diff} 个。乙筐有几个？`,
          '把甲筐多出的先拿走，剩下的两份就一样多。',
          `从总数去掉多出的 ${diff} 个，剩 ${total-diff} 个正好是乙的 2 份，乙有 ${small} 个。`,
          small,[small+diff,Math.round(total/2),total-diff,small+1,small-1],' 个');
      }
      if (d===1) {
        const width=n(5,15), diff=2*n(1,6), length=width+diff, around=2*(width+length);
        return card('和差问题', `长方形周长 ${around} 厘米，长比宽多 ${diff} 厘米。宽是多少厘米？`,
          '周长先除以 2，得到长与宽的和，再用和差方法。',
          `长与宽的和是 ${around}÷2=${around/2} 厘米，宽是（${around/2}−${diff}）÷2=${width} 厘米。`,
          width,[length,around/2,width+diff+1,width+2,diff],' 厘米');
      }
      const e=n(6,15), a=n(5,14), c=n(5,14), total=a+e+c, first=a+e, second=e+c;
      return card('和差问题', `三个盒子共装 ${total} 颗糖，甲、乙两盒共 ${first} 颗，乙、丙两盒共 ${second} 颗。乙盒有多少颗？`,
        '把两个“两盒之和”相加，哪一盒被多算了一次？',
        `甲、乙加乙、丙共 ${first+second} 颗，比三盒总数 ${total} 颗多出的 ${e} 颗就是乙盒。`,
        e,[a,c,a+c,e+1,e-1],' 颗');
    },

    和倍差倍({d,n,pick}) {
      if (d===0) {
        const small=n(4,12), k=n(2,4), total=small*(k+1);
        const [obj,u]=pick([['贴纸','张'],['糖果','颗'],['花籽','粒'],['橡果','颗']]);
        return card('和倍差倍', `哥哥和妹妹共有 ${total} ${u}${obj}，哥哥是妹妹的 ${k} 倍。妹妹有几${u}？`,
          '把妹妹的看作 1 份，哥哥是几份？一共是几份？',
          `妹妹是 1 份，哥哥是 ${k} 份，共 ${k+1} 份。${total}÷${k+1}=${small} ${u}。`,
          small,[small*k,Math.round(total/2),small+1,k],' '+u);
      }
      if (d===1) {
        const small=n(4,12), k=n(3,5), diff=small*(k-1);
        const [a,b]=pick([['梨树','桃树'],['松树','柏树'],['柳树','杨树']]);
        return card('和倍差倍', `${a}比${b}多 ${diff} 棵，${a}是${b}的 ${k} 倍。${b}有几棵？`,
          '多出的棵数对应几份？先求出 1 份是多少。',
          `${a}比${b}多 ${k-1} 份，正好是 ${diff} 棵，1 份是 ${small} 棵。`,
          small,[small*k,small+diff,small+1,small-1,diff],' 棵');
      }
      const small=n(4,12), [a,b]=pick([[2,3],[2,4],[3,4]]), total=small*(1+a+b);
      return card('和倍差倍', `小鹿、小兔和小熊共有 ${total} 颗松果。小鹿是小兔的 ${a} 倍，小熊是小兔的 ${b} 倍。小兔有多少颗？`,
        '把小兔的松果看作 1 份，另外两只各占几份？',
        `小兔是 1 份，三只共 ${1+a+b} 份。${total}÷${1+a+b}=${small} 颗。`,
        small,[small*a,small*b,Math.round(total/2),small+1,small-1],' 颗');
    },

    年龄问题({d,n,pick}) {
      if (d===0) {
        const kind=pick(['差','两人和','三人和']);
        if(kind==='差'){
          const young=n(4,9), diff=n(3,7), years=n(2,6);
          return card('年龄问题', `今年姐姐 ${young+diff} 岁，妹妹 ${young} 岁。${years} 年后姐姐比妹妹大几岁？`,
            '两人同时长大，年龄差会变吗？',
            `年龄差始终不变，今年相差 ${young+diff}−${young}=${diff} 岁，${years} 年后还是 ${diff} 岁。`,
            diff,[diff+years,diff-years,diff+1,diff+2],' 岁');
        }
        if(kind==='两人和'){
          const mother=n(28,40), child=n(5,10), years=n(2,8), v=mother+child+2*years;
          return card('年龄问题', `今年妈妈 ${mother} 岁，女儿 ${child} 岁。${years} 年后两人的年龄和是多少岁？`,
            '每过一年，两个人一共增加几岁？',
            `今年年龄和是 ${mother+child} 岁，${years} 年两人共增加 ${2*years} 岁，共 ${v} 岁。`,
            v,[mother+child+years,v+2,v-2,mother+child,v+4],' 岁');
        }
        const father=n(32,40), mother=n(28,38), kid=n(5,10), years=n(2,6), v=father+mother+kid+3*years;
        return card('年龄问题', `今年爸爸 ${father} 岁、妈妈 ${mother} 岁、小明 ${kid} 岁。${years} 年后三人的年龄和是多少岁？`,
          '每过一年，三个人一共增加几岁？',
          `今年年龄和是 ${father+mother+kid} 岁，${years} 年三人共增加 ${3*years} 岁，共 ${v} 岁。`,
          v,[father+mother+kid+2*years,v+3,v-3,father+mother+kid,v+6],' 岁');
      }
      if (d===1) {
        const kind=pick(['后倍','前倍','倍数差','倍数和']);
        if(kind==='后倍'){
          const child=n(5,9), k=pick([3,4]), years=n(2,8), final=child+years;
          const mother=child+final*(k-1);
          return card('年龄问题', `今年妈妈 ${mother} 岁，女儿 ${child} 岁。几年后妈妈的年龄正好是女儿的 ${k} 倍？`,
            '年龄差不变。倍数关系里，差对应几份？',
            `两人相差 ${mother-child} 岁。${k} 倍时女儿是差 ÷ ${k-1} = ${final} 岁，还要 ${years} 年。`,
            years,[mother-child,final,years+1,years+2,years-1],' 年');
        }
        if(kind==='前倍'){
          const child=n(10,14), k=pick([3,4]), years=n(2,4), then=child-years;
          const mother=child+then*(k-1);
          return card('年龄问题', `今年妈妈 ${mother} 岁，女儿 ${child} 岁。几年前妈妈的年龄正好是女儿的 ${k} 倍？`,
            '年龄差不变。几年前的倍数关系里，差对应几份？',
            `年龄差 ${mother-child} 不变。${k} 倍时女儿是差 ÷ ${k-1} = ${then} 岁，比现在小 ${years} 岁。`,
            years,[mother-child,then,years+1,years-1,years+2],' 年');
        }
        if(kind==='倍数差'){
          const k=pick([3,4,5]), son=n(6,12), gap=(k-1)*son;
          return card('年龄问题', `今年父亲的年龄是儿子的 ${k} 倍，父亲比儿子大 ${gap} 岁。今年儿子几岁？`,
            '年龄差正好对应儿子年龄的几份？',
            `父亲比儿子多 ${k-1} 倍，正好是多出的 ${gap} 岁，儿子是 ${gap}÷${k-1}=${son} 岁。`,
            son,[son*k,son+1,son-1,son+2,gap],' 岁');
        }
        const k=pick([3,4,5]), son=n(5,12), total=son*(k+1);
        return card('年龄问题', `父子年龄和是 ${total} 岁，爸爸的年龄是儿子的 ${k} 倍。今年儿子几岁？`,
          '把儿子的年龄看作 1 份，两人一共是几份？',
          `儿子是 1 份，爸爸是 ${k} 份，共 ${k+1} 份。${total}÷${k+1}=${son} 岁。`,
          son,[son*k,son+1,son-1,son+2,son*2],' 岁');
      }
      const kind=pick(['和倍','三人','三口']);
      if(kind==='和倍'){
        const then=n(5,9), k=pick([4,5]), ago=n(2,6), now=then+ago, total=(k+1)*then+2*ago;
        return card('年龄问题', `今年父子年龄和是 ${total} 岁，${ago} 年前父亲的年龄是儿子的 ${k} 倍。今年儿子几岁？`,
          `先去掉两人各自减少的岁数，求出 ${ago} 年前的年龄和。`,
          `${ago} 年前年龄和是 ${total-2*ago} 岁，儿子是 ${then} 岁，今年 ${now} 岁。`,
          now,[then,now+1,now-1,then+2*ago,k*then],' 岁');
      }
      if(kind==='三人'){
        const a=n(6,10), b=n(7,12), c=n(5,9), years=n(2,6), total=a+b+c+3*years;
        return card('年龄问题', `今年甲 ${a} 岁、乙 ${b} 岁、丙 ${c} 岁。几年后三人的年龄和是 ${total} 岁？`,
          '每过一年三人的年龄和增加几岁？先算还差多少岁。',
          `今年年龄和是 ${a+b+c} 岁，还差 ${total-a-b-c} 岁，每年增加 3 岁，要 ${years} 年。`,
          years,[years+1,years-1,years+2,years*2,years*3],' 年');
      }
      const mom=n(26,36), gap=n(2,5), dad=mom+gap, kid=n(5,10), total=mom+dad+kid;
      return card('年龄问题', `今年一家三口年龄和是 ${total} 岁，爸爸比妈妈大 ${gap} 岁，小明 ${kid} 岁。妈妈今年几岁？`,
        '先从小明出发，减去爸爸比妈妈多的岁数，剩下的正好是妈妈年龄的 2 倍。',
        `爸爸和妈妈共 ${total-kid} 岁，减去相差的 ${gap} 岁是 ${total-kid-gap} 岁，妈妈是 ${mom} 岁。`,
        mom,[mom+gap,mom+1,mom-1,kid+gap,mom+2],' 岁');
    },

    植树问题({d,n,pick}) {
      if (d===0) {
        const kind=pick(['两端','一端','都不栽']);
        const gap=n(3,8), count=n(4,12), length=gap*count;
        if (kind==='两端') {
          return card('植树问题', `一条小路长 ${length} 米，每隔 ${gap} 米栽一棵树，两端都栽，共栽几棵？`,
            '先算有多少个间隔。两端都栽时，棵数比间隔数多几？',
            `${length}÷${gap}=${count} 个间隔，两端都栽，棵数比间隔数多 1，共 ${count+1} 棵。`,
            count+1,[count,count+2,count-1,length],' 棵',treeFigure({kind:'两端',length,gap,count}));
        }
        if (kind==='一端') {
          return card('植树问题', `一条小路长 ${length} 米，每隔 ${gap} 米栽一棵树，一端栽、另一端不栽，共栽几棵？`,
            '一端栽一端不栽时，棵数和间隔数有什么关系？',
            `${length}÷${gap}=${count} 个间隔，一端栽另一端不栽，棵数等于间隔数，共 ${count} 棵。`,
            count,[count-1,count+1,count+2,gap],' 棵',treeFigure({kind:'一端',length,gap,count}));
        }
        return card('植树问题', `一条小路长 ${length} 米，每隔 ${gap} 米栽一棵树，两端都不栽，共栽几棵？`,
          '两端都不栽时，棵数比间隔数多还是少？',
          `${length}÷${gap}=${count} 个间隔，两端都不栽，棵数比间隔数少 1，共 ${count-1} 棵。`,
          count-1,[count,count+1,count-2,gap],' 棵',treeFigure({kind:'都不栽',length,gap,count}));
      }
      if (d===1) {
        const kind=pick(['圆形','全长','间距','圆形周长','爬楼']);
        const gap=n(3,8), count=n(5,12);
        if (kind==='圆形') {
          const length=gap*count;
          return card('植树问题', `圆形花坛周长 ${length} 米，每隔 ${gap} 米栽一棵月季，一共要栽几棵？`,
            '围成一圈时，第一棵和最后一棵会重合。棵数和间隔数是什么关系？',
            `一圈有 ${length}÷${gap}=${count} 个间隔。首尾相接，棵数和间隔数同样多，共 ${count} 棵。`,
            count,[count-1,count+1,count+2,gap],' 棵',treeFigure({kind:'圆形',length,gap,count}));
        }
        if (kind==='全长') {
          const length=(count-1)*gap;
          return card('植树问题', `一条小路一侧从头到尾栽了 ${count} 棵树，相邻两棵相距 ${gap} 米。小路长多少米？`,
            '从头到尾两端都栽，棵数比间隔数多 1。',
            `${count} 棵树有 ${count-1} 个间隔，每个 ${gap} 米，小路长 ${length} 米。`,
            length,[count*gap,length+gap,length-gap,gap],' 米',treeFigure({kind:'全长',count}));
        }
        if (kind==='间距') {
          const length=(count-1)*gap;
          return card('植树问题', `一条小路长 ${length} 米，一侧从头到尾栽了 ${count} 棵树。相邻两棵相距几米？`,
            '两端都栽时，间隔数比棵数少 1。',
            `${count} 棵树有 ${count-1} 个间隔，${length}÷${count-1}=${gap} 米。`,
            gap,[Math.round(length/count*100)/100,gap+1,gap-1,gap+2],' 米',treeFigure({kind:'间距',count}));
        }
        if (kind==='圆形周长') {
          const length=count*gap;
          return card('植树问题', `圆形花坛周围一共栽了 ${count} 棵树，相邻两棵相距 ${gap} 米。花坛周长是多少米？`,
            '围成一圈时，棵数和间隔数同样多。',
            `${count} 棵树有 ${count} 个间隔，每个 ${gap} 米，周长 ${count}×${gap}=${length} 米。`,
            length,[(count-1)*gap,(count+1)*gap,length+gap,gap],' 米',treeFigure({kind:'圆形周长',count}));
        }
        const per=n(12,20), from=n(1,4), to=from+n(2,5), v=per*(to-from);
        return card('植树问题', `一栋楼相邻两层之间都有 ${per} 级台阶。小明从 ${from} 楼走到 ${to} 楼，一共要走几级台阶？`,
          '从几楼走到几楼，实际经过了几层楼梯？',
          `从 ${from} 楼到 ${to} 楼跨了 ${to-from} 层楼梯，每层 ${per} 级，共 ${v} 级。`,
          v,[per*(to-from+1),per*to,v+per,v-per,v+2],' 级',treeFigure({kind:'爬楼',per,from,to}));
      }
      const kind=pick(['两侧都不插','两侧都装','正方形']);
      const gap=n(3,8), count=n(5,12), length=gap*count;
      if (kind==='两侧都不插') {
        return card('植树问题', `在长 ${length} 米的路两侧每隔 ${gap} 米插一面彩旗，两端都不插，一共插几面？`,
          '每侧有几个间隔？两端都不插，每侧比间隔数少几？',
          `每侧有 ${length}÷${gap}=${count} 个间隔，少 1 面是 ${count-1} 面，两侧共 ${2*(count-1)} 面。`,
          2*(count-1),[count*2,(count+1)*2,count-1,2*count-1],' 面',treeFigure({kind:'两侧都不插',length,gap,count}));
      }
      if (kind==='两侧都装') {
        return card('植树问题', `在长 ${length} 米的路两侧每隔 ${gap} 米装一盏路灯，两端都装，一共要装几盏？`,
          '每侧有几个间隔？两端都装时，每侧比间隔数多几？',
          `每侧有 ${count} 个间隔，多 1 盏是 ${count+1} 盏，两侧共 ${2*(count+1)} 盏。`,
          2*(count+1),[count*2,(count+2)*2,2*(count-1),count+1],' 盏',treeFigure({kind:'两侧都装',length,gap,count}));
      }
      return card('植树问题', `一个正方形花坛边长 ${length} 米，沿四周每隔 ${gap} 米栽一棵花，四个角都栽，一共要栽几棵？`,
        '四个角上相邻两条边共用一棵花，数一数每条边有几个间隔。',
        `每条边有 ${count} 个间隔，四周首尾相接共 ${4*count} 棵，四角不重复数。`,
        4*count,[4*count+4,4*count-4,4*count+2,4*count-2,count+1],' 棵',treeFigure({kind:'正方形',length,gap,count}));
    },

    鸡兔同笼({d,n,pick}) {
      if (d===0) {
        const kind=pick(['笼','差']);
        if(kind==='笼'){
          const heads=n(8,15), rabbits=n(2,heads-3), legs=2*heads+2*rabbits;
          return card('鸡兔同笼', `鸡和兔关在同一个笼子里，共 ${heads} 只，共有 ${legs} 条腿。兔有几只？`,
            '假设全是鸡，腿会少多少？每换一只兔多几条腿？',
            `全当鸡有 ${2*heads} 条腿，少了 ${legs-2*heads} 条。每只兔比鸡多 2 条，兔有 ${rabbits} 只。`,
            rabbits,[heads-rabbits,rabbits+1,rabbits-1,rabbits+2,Math.round(heads/2)],' 只');
        }
        const small=n(4,12), diff=n(2,6), heads=2*small+diff;
        const [more,less]=pick([['鸡','兔'],['兔','鸡']]);
        return card('鸡兔同笼', `${more}比${less}多 ${diff} 只，${more}和${less}共 ${heads} 只。${less}有几只？`,
          '把多的先拿走，剩下的正好分成一样多的两份。',
          `去掉多出的 ${diff} 只，还剩 ${heads-diff} 只，平均分成 2 份，${less}有 ${small} 只。`,
          small,[small+diff,Math.round(heads/2),small+1,small-1,diff],' 只');
      }
      if (d===1) {
        const kind=pick(['笼','腿差','蜘蛛','投篮']);
        if(kind==='笼'){
          const heads=n(15,40), rabbits=n(3,Math.floor(heads/2)), chickens=heads-rabbits, legs=2*chickens+4*rabbits;
          return card('鸡兔同笼', `农场里鸡和兔共 ${heads} 只，一共有 ${legs} 条腿。鸡有几只？`,
            '先假设全是兔，腿会多出多少？每换一只鸡少几条腿？',
            `全当兔有 ${4*heads} 条腿，多了 ${4*heads-legs} 条。每只鸡比兔少 2 条，鸡有 ${chickens} 只。`,
            chickens,[rabbits,chickens+1,chickens-1,chickens+2],' 只');
        }
        if(kind==='腿差'){
          const rabbits=n(4,10), chickens=n(2,6), heads=rabbits+chickens, diff=4*rabbits-2*chickens;
          return card('鸡兔同笼', `鸡和兔共有 ${heads} 只，兔腿比鸡腿多 ${diff} 条。兔有几只？`,
            '用总只数表示鸡腿数，再把兔腿和鸡腿的差列成式子。',
            `腿差加 2 倍总只数，正好是 6 倍的兔数：(${diff}+2×${heads})÷6=${rabbits} 只。`,
            rabbits,[chickens,rabbits+1,rabbits-1,rabbits+2,heads],' 只');
        }
        if(kind==='蜘蛛'){
          const heads=n(10,18), spiders=n(3,heads-4), flies=heads-spiders, legs=8*spiders+6*flies;
          return card('鸡兔同笼', `蜘蛛有 8 条腿，蜻蜓有 6 条腿。它们共有 ${heads} 只，一共有 ${legs} 条腿。蜘蛛有几只？`,
            '假设全是 6 条腿的蜻蜓，腿会少多少？每只蜘蛛多 2 条腿。',
            `全当蜻蜓有 ${6*heads} 条腿，少了 ${legs-6*heads} 条。每只蜘蛛多 2 条，蜘蛛有 ${spiders} 只。`,
            spiders,[flies,spiders+1,spiders-1,spiders+2,Math.round(heads/2)],' 只');
        }
        const total=n(8,15), threes=n(2,total-3), twos=total-threes, points=2*twos+3*threes;
        return card('鸡兔同笼', `在一场比赛中，小明投中两分球和三分球共 ${total} 个，一共得了 ${points} 分。三分球投中几个？`,
          '假设全部投中两分球，总分比实际少多少？每换一个三分球多几分？',
          `全按两分球算得 ${2*total} 分，少了 ${points-2*total} 分；每个三分球多 1 分，三分球有 ${threes} 个。`,
          threes,[twos,threes+1,threes-1,threes+2,Math.round(total/2)],' 个');
      }
      if(pick([0,1])===0){
        const total=n(10,22), trikes=n(3,total-4), cars=total-trikes, wheels=4*cars+3*trikes;
        return card('鸡兔同笼', `停车场有小汽车和三轮车共 ${total} 辆，共有 ${wheels} 个轮子。三轮车有几辆？`,
          '假设全是四轮小汽车，轮子会多出几个？换一辆三轮车少几个？',
          `全当小汽车有 ${4*total} 个轮子，多了 ${4*total-wheels} 个。每辆三轮车少 1 个，三轮车有 ${trikes} 辆。`,
          trikes,[cars,trikes+1,trikes-1,trikes+2],' 辆');
      }
      const total=n(18,30), broken=n(2,6), fee=pick([2,3,5]), fine=pick([1,2,3]);
      const pay=fee*(total-broken)-fine*broken;
      return card('鸡兔同笼', `搬运 ${total} 个瓷瓶，每个运费 ${fee} 元，损坏一个不但没有运费还要赔 ${fine} 元。最后得到 ${pay} 元，损坏了几个？`,
        '假设一个也没损坏，应得多少元？每损坏一个，实际会少拿多少元？',
        `全没损坏应得 ${fee*total} 元，实际少了 ${fee*total-pay} 元，每损坏一个少 ${fee+fine} 元，损坏 ${broken} 个。`,
        broken,[total-broken,broken+1,broken-1,broken+2,Math.round((fee*total-pay)/fine)],' 个');
    },

    相遇追及({d,n,pick}) {
      if (d===0) {
        const t=n(2,8), a=n(4,8)*10, b=n(3,7)*10, dist=t*(a+b);
        return card('相遇追及', `小明和小红从相距 ${dist} 米的两地同时出发相向而行，小明每分钟走 ${a} 米，小红每分钟走 ${b} 米。几分钟后相遇？`,
          '两人越走越近。每分钟一共靠近多少米？',
          `两人每分钟共走 ${a}+${b}=${a+b} 米。${dist}÷${a+b}=${t} 分钟。`,
          t,[Math.round(dist/a*100)/100,t+1,t+2,t-1,a+b],' 分钟');
      }
      if (d===1) {
        const v1=pick([40,60]), gap=pick([10,20]), v2=v1+gap, lead=n(2,4), t=v1*lead/gap;
        return card('相遇追及', `弟弟以每分钟 ${v1} 米先走 ${lead} 分钟，哥哥从同地以每分钟 ${v2} 米去追。哥哥出发后几分钟追上弟弟？`,
          '先算弟弟领先多少米。哥哥每分钟能追近多少米？',
          `弟弟领先 ${v1}×${lead}=${v1*lead} 米。哥哥每分钟追近 ${gap} 米，要 ${t} 分钟。`,
          t,[lead,t+1,t+2,gap,t-1],' 分钟');
      }
      const a=n(4,7)*10, b=n(3,6)*10, gap=n(2,5)*10, t=n(2,6), dist=t*(a+b)+gap;
      return card('相遇追及', `两地相距 ${dist} 千米，甲车每小时行 ${a} 千米，乙车每小时行 ${b} 千米。两车同时从两地相向开出，几小时后还相距 ${gap} 千米？`,
        '还相距一段路，说明两车已经合走了多少千米？',
        `两车共走了 ${dist}−${gap}=${t*(a+b)} 千米，每小时合走 ${a+b} 千米，用时 ${t} 小时。`,
        t,[Math.round(dist/(a+b)*100)/100,t+1,t+2,t-1,Math.round((dist+gap)/(a+b)*100)/100],' 小时');
    },

    浓度配比({d,n,pick}) {
      const [solute,liquid]=pick([['糖','糖水'],['盐','盐水']]);
      if (d===0) {
        const total=pick([100,200]), p=pick([10,15,20,25]), s=total*p/100, w=total-s;
        return card('浓度配比', `把 ${s} 克${solute}放进 ${w} 克水中，得到的${liquid}浓度是多少？`,
          '浓度是溶质占溶液（溶质加水）的百分比，不是除以水的质量。',
          `${liquid}共 ${total} 克，其中${solute} ${s} 克，浓度 ${s}÷${total}=${p}%。`,
          p,[Math.round(100*s/w),p*2,p+5,p-5,p+10],'%');
      }
      if (d===1) {
        const [w,p,add]=pick([[200,10,50],[200,15,50],[200,15,100],[200,20,50],[300,20,100],[400,10,100],[400,15,100],[400,20,100]]);
        const sugar=w*p/100, v=sugar*100/(w+add);
        return card('浓度配比', `有 ${w} 克浓度为 ${p}% 的${liquid}，再加入 ${add} 克水后，浓度是多少？`,
          '加的是水，溶质的质量没有变。先算溶质有多少克。',
          `原来含${solute} ${w}×${p}%=${sugar} 克。加水后共 ${w+add} 克，浓度 ${sugar}÷${w+add}=${v}%。`,
          v,[p,Math.round(v/2),v+2,v-2,v+5],'%');
      }
      const [w,p,q]=pick([[150,20,15],[300,20,15],[100,20,10],[200,20,10],[300,20,10],[120,25,15],[240,25,15],[80,25,10],[160,25,10],[80,25,20],[160,25,20],[240,25,20]]);
      const salt=w*p/100, target=w*p/q, add=target-w;
      return card('浓度配比', `有 ${w} 克浓度 ${p}% 的${liquid}，要加水多少克，才能使浓度变成 ${q}%？`,
        '加水时溶质不变。先求溶质有多少克，再求新浓度下溶液应有多少克。',
        `含${solute} ${salt} 克。${q}% 时${liquid}应有 ${salt}÷${q}%=${target} 克，需加水 ${add} 克。`,
        add,[add+10,add-10,add*2,Math.round(add/2),salt],' 克');
    },

    最值问题({d,n,pick}) {
      if (d===0) {
        const side=n(6,12), around=4*side;
        return card('最值问题', `用长 ${around} 米的篱笆围成长方形或正方形菜地，边长都是整米数，面积最大是多少平方米？`,
          '长与宽的和是固定的。和不变时，长和宽越接近，面积越大。',
          `长与宽的和是 ${around}÷2=${2*side} 米，相等时都是 ${side} 米，面积最大 ${side*side} 平方米。`,
          side*side,[(side+1)**2,(side-1)**2,side*2,side*side+side,around],' 平方米');
      }
      if (d===1) {
        const half=n(8,20), total=2*half, v=half*half;
        return card('最值问题', `两个整数的和是 ${total}，它们的积最大是多少？`,
          '两个数越接近，积越大；相等时积最大。',
          `把 ${total} 平均分成 ${half} 和 ${half}，积最大，是 ${half}×${half}=${v}。`,
          v,[v-1,v+1,v+2,total*2,half],'');
      }
      const product=pick([36,48,54,56,60,63,64,72,80,84,96]);
      let best=[1,product], v=product+1;
      for(let a=1;a*a<=product;a++) if(product%a===0 && a+product/a<v){v=a+product/a;best=[a,product/a];}
      return card('最值问题', `两个正整数的积是 ${product}，它们的和最小是多少？`,
        '把积拆成两个因数。两个因数越接近，和越小。',
        `把 ${product} 拆成最接近的两个因数 ${best[0]}×${best[1]}，和最小是 ${v}。`,
        v,[v+1,v+2,v-1,Math.round(product/2)+2,8],'');
    },

    找次品({d,n,pick}) {
      if (d<2) {
        let shown, count;
        if (d===0) {
          const [whole,item]=pick([['零件','次品'],['小球','小球'],['纽扣','纽扣']]);
          count=n(4,9);
          shown=`${count} 个外表相同的${whole}中有 1 个${item}稍轻，用天平至少称几次一定能找出它？`;
        } else {
          const [u,obj]=pick([['盒','糖果'],['袋','饼干'],['瓶','果汁']]);
          count=n(10,26);
          shown=`${count} ${u}${obj}中有 1 ${u}稍轻，用天平至少称几次才能保证找出这${u}？`;
        }
        let k=1; while(3**k<count) k++;
        return card('找次品', shown,
          '每次把待测物品尽量平均分成 3 份去称。',
          `每次分 3 份。${count} 比 ${3**(k-1)} 多，不超过 ${3**k}，至少称 ${k} 次。`,
          k,[k+1,k-1,k+2,k+3],' 次');
      }
      const times=n(2,4), v=3**times;
      return card('找次品', `用天平称 ${times} 次，最多能从多少个外观相同的零件中找出 1 个较轻的次品？`,
        '每次称量有左重、右重、一样三种结果。倒着想能分成几份。',
        `每次最多把范围分成 3 份，${times} 次最多从 3 的 ${times} 次方找出，即 ${v} 个。`,
        v,[v-1,v+1,3*times,3**(times-1),v+2],' 个');
    },

    竖式谜({d,n,pick}) {
      if (d===0) {
        const tens=n(1,4), digit=n(1,8), add=n(5,9), total=10*tens+digit+add;
        return card('竖式谜', `在□里填数字，使 ${tens}□ + ${add} = ${total} 成立。□是几？`,
          `先把 ${tens}□ 看成一个两位数，用和减去加数，再看个位。`,
          `${tens}□ = ${total}−${add}=${10*tens+digit}，所以 □ 是 ${digit}。`,
          digit,range(9).map(i=>i+1).filter(v=>v!==digit),'',verticalFigure([[String(tens),'□'],['+',String(add)],String(total).split('')],`加法竖式 ${tens}□ + ${add} = ${total}`));
      }
      if (d===1) {
        const [digit,k,lead]=pick([[5,3,1],[5,5,2],[2,6,1],[4,6,2],[6,6,3],[8,6,4],[5,7,3],[5,9,4]]);
        return card('竖式谜', `在□里填相同的数字，使 □ × ${k} = ${lead}□ 成立。□是几？`,
          '把算式写成 □×倍数 = 几十加 □，再解出 □。',
          `□ × ${k} = ${lead*10} + □，解得 □ = ${digit}。`,
          digit,range(9).map(i=>i+1).filter(v=>v!==digit),'',verticalFigure([['□'],['×',String(k)],[String(lead),'□']],`乘法竖式 □ × ${k} = ${lead}□`));
      }
      const [b,k,c,e,a]=pick(vertical);
      return card('竖式谜', `在□里填数字，使 □${b} × ${k} = ${c}□${e} 成立，第一个□是几？`,
        '先估一估第一个□是几，再用乘积的百位和个位检验。',
        `因为 ${10*a+b} × ${k} = ${(10*a+b)*k}，所以第一个□填 ${a}。`,
        a,range(9).map(i=>i+1).filter(v=>v!==a),'',verticalFigure([['□',String(b)],['×','',String(k)],[String(c),'□',String(e)]],`乘法竖式 □${b} × ${k} = ${c}□${e}`));
    },

    握手排队({d,n,pick}) {
      if (d===0) {
        const count=n(4,8), v=count*(count-1)/2;
        return card('握手排队', `${count} 个小朋友每两人握一次手，一共要握几次手？`,
          '每个人要和其余几人握手？这样数会把每次握手重复算几遍？',
          `每人握 ${count-1} 次，共 ${count}×${count-1}÷2=${v} 次。`,
          v,[count*(count-1),count,v+1,v-1],' 次');
      }
      if (d===1) {
        const count=n(5,10), v=count*(count-1)/2, obj=pick(['球队','队伍']);
        return card('握手排队', `${count} 支${obj}进行单循环比赛（每两队赛一场），一共要赛几场？`,
          '和握手问题一样：每两队只赛一场，不分先后。',
          `每队赛 ${count-1} 场，共 ${count}×${count-1}÷2=${v} 场。`,
          v,[count*(count-1),count,v+1,v-1],' 场');
      }
      if (pick([0,1])===0) {
        const count=pick([4,5]), all=count===4?24:120, left=count===4?6:24, v=all-left;
        return card('握手排队', `${count} 名同学站成一排照相，小华不能站在最左边，一共有几种站法？`,
          '先算全部站法，再减去小华站在最左边的站法。',
          `${count} 人全排列有 ${all} 种，小华固定在最左有 ${left} 种，还剩 ${v} 种。`,
          v,[all,left,v+6,v-6,count*2],' 种');
      }
      const boys=n(3,5), girls=n(3,5), v=boys*girls;
      return card('握手排队', `从 ${boys} 名男生和 ${girls} 名女生中各选 1 人参加比赛，有几种选法？`,
        '选出的男生和女生是两步：先选谁，再选谁？',
        `男生有 ${boys} 种选法，女生有 ${girls} 种，共 ${boys}×${girls}=${v} 种。`,
        v,[boys+girls,boys+girls-1,v+1,v-1],' 种');
    },

    钟面角度({d,n,pick}) {
      const h=n(1,11), m=d===0?0:d===1?30:pick([20,40]);
      const raw=Math.abs(30*h+0.5*m-6*m), v=Math.min(raw,360-raw);
      return card('钟面角度', d===0?`${h} 点整，钟面上时针和分针的夹角是多少度？`:`${h} 点 ${m} 分，钟面上时针和分针的夹角是多少度？`,
        '分针每分钟走 6 度，时针每分钟走 0.5 度。分别算出它们的位置。',
        `分针指向 ${6*m}°，时针在 ${30*h+0.5*m}°，相差 ${raw}°，取较小夹角 ${v}°。`,
        v,[Math.abs(30*h-6*m)||v+15,v+15,v-15,v+30,360-v],'°',clockFigure(h,m));
    },

    日历推算({d,n,pick}) {
      const days=['一','二','三','四','五','六','日'];
      const start=pick(days), i=days.indexOf(start);
      const wrong=ans=>[1,2,3,4,5,6].filter(j=>j!==ans).slice(0,5).map(j=>'星期'+days[(i+j)%7]);
      if (d===0) {
        if (pick([0,1])===0) {
          const k=n(8,30), ans=k%7, end=days[(i+ans)%7];
          return card('日历推算', `今天是星期${start}，再过 ${k} 天是星期几？`,
            '每过 7 天，星期几就会重复一次。先看还剩几天。',
            `${k} 天里去掉整周，余 ${ans} 天，从星期${start}往后数 ${ans} 天是星期${end}。`,
            '星期'+end,wrong(ans),'');
        }
        const w=n(2,9);
        return card('日历推算', `今天是星期${start}，再过 ${w} 周是星期几？`,
          '每 7 天星期几循环一次，整周后星期几会变吗？',
          `${w} 周正好是 ${w*7} 天，包含整周，星期几不变，还是星期${start}。`,
          '星期'+start,wrong(0),'');
      }
      if (d===1) {
        const kind=pick(['最后一天','闰年二月','出现次数']);
        if (kind==='最后一天') {
          const last=pick([28,29,30,31]), ans=(last-1)%7, end=days[(i+ans)%7];
          return card('日历推算', `某月 1 日是星期${start}，这个月有 ${last} 天，最后一天是星期几？`,
            '从 1 日到最后一天，一共经过了多少天？去整周后余几天？',
            `经过 ${last-1} 天，余 ${ans} 天，从星期${start}往后数 ${ans} 天是星期${end}。`,
            '星期'+end,wrong(ans),'');
        }
        if (kind==='闰年二月') {
          const end=days[(i+29)%7];
          return card('日历推算', `某闰年 2 月 1 日是星期${start}，这一年的 3 月 1 日是星期几？`,
            '闰年 2 月有 29 天。从 2 月 1 日到 3 月 1 日经过了多少天？',
            `闰年 2 月有 29 天，从 2 月 1 日到 3 月 1 日经过 29 天，29÷7 余 1，是星期${end}。`,
            '星期'+end,wrong(29%7),'');
        }
        const last=pick([28,29,30,31]), targetIdx=n(0,6), target=days[targetIdx];
        let count=0; for(let j=0;j<last;j++) if((i+j)%7===targetIdx) count++;
        const full=Math.floor(last/7), rem=last%7;
        return card('日历推算', `某月 1 日是星期${start}，这个月有 ${last} 天。这个月有几个星期${target}？`,
          '先算这个月有几周，再看多出的几天分别是星期几。',
          rem?`${last} 天是 ${full} 周余 ${rem} 天，余下的 ${rem} 天从星期${start}数起，共有 ${count} 个星期${target}。`:`${last} 天正好是 ${full} 周，每个星期${target}都出现 ${count} 次。`,
          count,[count+1,count-1,count+2,4,5],'');
      }
      if (pick([0,1])===0) {
        const a=n(1,8), span=n(7,20), b=a+span, ans=span%7, end=days[(i+ans)%7];
        return card('日历推算', `某月 ${a} 日是星期${start}，这个月 ${b} 日是星期几？`,
          '先算两个日期相隔几天，每 7 天星期几重复一次。',
          `${a} 日到 ${b} 日相隔 ${span} 天，余 ${ans} 天，${b} 日是星期${end}。`,
          '星期'+end,wrong(ans),'');
      }
      const months=[1,3,4,5,6,7,8,9,10,11], lens=[0,31,28,31,30,31,30,31,31,30,31,30,31];
      const m=pick(months), next=m+1, a=n(2,14), b=n(2,12);
      const diff=lens[m]-a+b, ans=diff%7, end=days[(i+ans)%7];
      return card('日历推算', `今年的 ${m} 月 ${a} 日是星期${start}，${next} 月 ${b} 日是星期几？`,
        `先想 ${m} 月共有多少天。从 ${a} 日到下个月 ${b} 日相隔几天？`,
        `${m} 月还有 ${lens[m]-a} 天，再加 ${b} 天共 ${diff} 天，余 ${ans} 天，是星期${end}。`,
        '星期'+end,wrong(ans),'');
    },

    数线段({d,n}) {
      const letters='ABCDEFGHIJK', c2=k=>k*(k-1)/2;
      const line=(items,y,x1,x2,count,start)=>{
        const xs=range(count).map(i=>Math.round(x1+i*(x2-x1)/(count-1)));
        items.push({type:'line',x1:xs[0],y1:y,x2:xs.at(-1),y2:y,width:3});
        xs.forEach((x,i)=>{
          items.push({type:'dot',x,y,r:4});
          items.push({type:'text',x,y:y-16,text:letters[start+i],size:14});
        });
      };
      if(d<2){
        const count=d===0?n(4,6):n(6,9), items=[];
        line(items,62,30,210,count,0);
        const v=c2(count);
        return card('数线段', '图中的点在同一条直线上，一共有多少条线段？',
          '每两个点确定一条线段。可以先固定最左边的端点，再逐个向右数。',
          `图中 ${count} 个点两两配对成线段：${count}×${count-1}÷2=${v} 条。`,
          v,[count,count-1,count*(count-1),v+1,v-1],' 条',
          {view:[0,0,240,100],label:`一条直线上有 ${count} 个点`,items});
      }
      const a=n(3,5), b=n(3,5), items=[];
      line(items,48,30,210,a,0);
      line(items,112,30,210,b,a);
      const ca=c2(a), cb=c2(b), v=ca+cb;
      return card('数线段', '图中的点分别在两条直线上，一共有多少条线段？',
        '两条直线上的点不能互相连线。分别数出每条线上的线段再相加。',
        `上面 ${a} 个点有 ${ca} 条线段，下面 ${b} 个点有 ${cb} 条，共 ${v} 条。`,
        v,[c2(a+b),a*b,v+1,v-1,ca,cb],' 条',
        {view:[0,0,240,150],label:`两条直线上分别有 ${a} 个点和 ${b} 个点`,items});
    },

    数角({d,n}) {
      const c2=k=>k*(k-1)/2;
      const fan=(items,vx,vy,count,step,label)=>{
        items.push({type:'dot',x:vx,y:vy,r:4});
        items.push({type:'text',x:label[0],y:label[1],text:label[2],size:14});
        for(let i=0;i<count;i++){
          const a=(20+i*step)*Math.PI/180;
          items.push({type:'line',x1:vx,y1:vy,x2:Math.round(vx+108*Math.cos(a)),y2:Math.round(vy-108*Math.sin(a)),width:3});
        }
      };
      if(d<2){
        const count=d===0?n(3,5):n(6,8), step=d===0?20:15, items=[];
        fan(items,100,150,count,step,[100,165,'O']);
        const v=c2(count);
        return card('数角', '图中以 O 为顶点，一共有多少个角？',
          '每两条射线夹成一个角。固定一条射线，数它能和后面几条射线组成角。',
          `以 O 为顶点有 ${count} 条射线，每两条组成一个角：${count}×${count-1}÷2=${v} 个。`,
          v,[count,count-1,count*(count-1),v+1,v-1],' 个',
          {view:[0,0,210,170],label:`从同一个顶点 O 引出 ${count} 条射线`,items});
      }
      const a=n(4,5), b=n(4,5), items=[];
      fan(items,60,150,a,20,[60,165,'O']);
      fan(items,255,150,b,20,[255,165,'P']);
      const ca=c2(a), cb=c2(b), v=ca+cb;
      return card('数角', '图中分别以 O、P 为顶点，一共有多少个角？',
        '分别数出 O 点和 P 点处的角，再相加；不同顶点的射线不能配对。',
        `O 点 ${a} 条射线有 ${ca} 个角，P 点 ${b} 条有 ${cb} 个，共 ${v} 个。`,
        v,[c2(a+b),a*b,v+1,v-1,ca,cb],' 个',
        {view:[0,0,360,170],label:`两个顶点分别引出 ${a} 条和 ${b} 条射线`,items});
    },

    数长方形({d,n}) {
      const totalRect=(m,rows)=>m*(m+1)/2*rows*(rows+1)/2;
      if(d<2){
        let m, rows;
        if(d===0){ m=n(2,3); rows=n(2,3); }
        else { [m,rows]=[[3,4],[4,3],[4,4]][n(0,2)]; }
        const v=totalRect(m,rows);
        return card('数长方形', '图中一共有多少个长方形（含正方形）？',
          '长方形由两条竖线和两条横线围成。分别算一算竖线、横线各有几种选法。',
          `${m+1} 条竖线选 2 条有 ${m*(m+1)/2} 种，${rows+1} 条横线选 2 条有 ${rows*(rows+1)/2} 种，共 ${v} 个。`,
          v,[m*rows,(m+1)*(rows+1),v+1,v-1,v+m,v-rows],' 个',lattice(m,rows));
      }
      const m=n(3,4), rows=n(3,4), row=n(0,rows-1), col=n(0,m-1);
      const v=(col+1)*(m-col)*(row+1)*(rows-row);
      return card('数长方形', '图中包含★的长方形或正方形一共有多少个？',
        '围住★的长方形，上下左右四条边各有几种选法？把它们相乘。',
        `含★的小格，左、右竖线分别有 ${col+1}、${m-col} 条可选，上、下横线分别有 ${row+1}、${rows-row} 条，共 ${v} 个。`,
        v,[totalRect(m,rows),m*rows,v+1,v-1,v+2,row+col+2],' 个',lattice(m,rows,{r:row,c:col}));
    },

    数正方形({d,n}) {
      const totalSquares=(m,rows)=>{let s=0;for(let k=1;k<=Math.min(m,rows);k++)s+=(m-k+1)*(rows-k+1);return s;};
      if(d<2){
        let m, rows;
        if(d===0){ const k=n(2,3); m=rows=k; }
        else { [m,rows]=[[2,3],[3,2],[2,4],[4,2],[3,4],[4,3]][n(0,5)]; }
        const v=totalSquares(m,rows);
        const terms=range(Math.min(m,rows)).map(k=>(m-k)*(rows-k)).join(' + ');
        return card('数正方形', '图中一共有多少个正方形？',
          '按边长分类：先数 1×1 的小正方形，再数由 4 格、9 格拼成的大正方形。',
          `按边长从小到大数：${terms} = ${v} 个。`,
          v,[m*rows,v+1,v-1,v+2,(m+1)*(rows+1)],' 个',lattice(m,rows));
      }
      const m=n(3,4), rows=n(3,4), row=n(0,rows-1), col=n(0,m-1);
      const counts=[];
      for(let k=1;k<=Math.min(m,rows);k++){
        const top=Math.max(0,row-k+1), bottom=Math.min(row,rows-k);
        const left=Math.max(0,col-k+1), right=Math.min(col,m-k);
        if(bottom>=top&&right>=left) counts.push((bottom-top+1)*(right-left+1));
      }
      const v=sum(counts);
      return card('数正方形', '图中包含★的正方形一共有多少个？',
        '按边长分类：分别数出 1 格、2 格…中能盖住★的有几个。',
        `按边长从小到大数包含★的：${counts.join(' + ')} = ${v} 个。`,
        v,[totalSquares(m,rows),m*rows,v+1,v-1,v+2],' 个',lattice(m,rows,{r:row,c:col}));
    },

    数阵图({d,n,pick,shuffle}) {
      const pairs={1:[[2,7],[3,6],[4,5]],4:[[1,7],[2,6],[3,5]],7:[[1,6],[2,5],[3,4]]};
      if(d===2){
        const key='1、5 或 9';
        return card('数阵图', '把 1~9 这 9 个数填入图中的 9 个圆圈，使 4 条直线上三个数之和都相等。中心可以填哪些数？',
          '先算 1~9 的总和。4 条线的和加起来，中心被多算了几次？',
          '1~9 的和是 45。若中心是 c，4 条线的总和是 45+3c，必须能被 4 整除，检验得中心可填 1、5 或 9。',
          key,['只能是 5','1 或 9','1、3 或 9','2、5 或 8','1、5 或 7'],'',starFigure(4,null,null));
      }
      if(d===0){
        const c=pick([1,4,7]), oriented=shuffle(pairs[c].map(p=>p.slice())).map(p=>shuffle(p));
        const S=c+oriented[0][0]+oriented[0][1];
        return card('数阵图', '把 1~7 填入图中的 7 个圆圈，使每条直线上的三个数之和相等。每条直线上的和是多少？',
          '每条直线都经过中心。任选一条完整的直线，把三个数加起来。',
          `中心是 ${c}，每条直线两端的数配对后和都是 ${S-c}，每条线三个数和为 ${c}+${S-c}=${S}。`,
          S,[c,10,12,14,S+1,S-2],'',starFigure(3,c,oriented));
      }
      const c=pick([1,4,7]), oriented=shuffle(pairs[c].map(p=>p.slice())).map(p=>shuffle(p));
      const complete=oriented[0], partial=oriented[1], shown=partial[0], answer=partial[1];
      const S=c+complete[0]+complete[1];
      return card('数阵图', '把 1~7 填入图中的 7 个圆圈，使每条直线上的三个数之和相等。A 处应填几？',
        '先找一条三个数都齐全的直线，求出每条线的和。',
        `完整的一条线三数和是 ${c}+${complete[0]}+${complete[1]}=${S}。另一条线已有中心 ${c} 和 ${shown}，A = ${S}−${c}−${shown}=${answer}。`,
        answer,[shown,c,S,answer+1,answer-1,answer+2],'',starFigure(3,c,[complete,[shown,'A'],['?','?']]));
    },

    幻方({d,n}) {
      if(d===0){
        const a=n(1,4), g=loShu(n(0,7),a-1), S=3*(a+4);
        return card('幻方', `把 ${a} 到 ${a+8} 这 9 个数填入 3×3 方格，每行、每列和两条对角线的和都相等。这个和是多少？`,
          '三阶幻方的幻和等于中心数的 3 倍，也等于这 9 个数总和的三分之一。',
          `9 个数的总和是 ${9*(a+4)}，分成 3 行，每行 ${S}；中心数 ${a+4}，3×${a+4}=${S}。`,
          S,[S+3,S-3,S+6,9*(a+4),a+4],'',magicSquare(g));
      }
      if(d===1){
        const a=n(1,3), g=loShu(n(0,7),a-1), S=3*(a+4);
        const miss=n(0,8), mr=Math.floor(miss/3), mc=miss%3;
        const answer=g[mr][mc];
        const others=g[mr].filter((_,c)=>c!==mc);
        const cells=g.map((row,r)=>row.map((v,c)=>r===mr&&c===mc?'?':v));
        return card('幻方', '图中是一个三阶幻方，每行、每列和每条对角线上的三个数之和相等。空格应填几？',
          '先找一条三个数都已知的行、列或对角线，求出幻和。',
          `完整的一条线三数和是 ${S}。空格所在行已有 ${others[0]} 和 ${others[1]}，空格 = ${S}−${others[0]}−${others[1]}=${answer}。`,
          answer,[answer+1,answer-1,answer+3,answer-3,a+4],'',magicSquare(cells));
      }
      const a=n(1,3), g=loShu(n(0,7),a-1), center=a+4;
      const corners=[[0,0],[0,2],[2,0],[2,2]], [r,c]=corners[n(0,3)];
      const value=g[r][c], answer=g[2-r][2-c];
      const cells=Array.from({length:3},()=>Array(3).fill(''));
      cells[1][1]=center; cells[r][c]=value; cells[2-r][2-c]='A';
      return card('幻方', '图中是三阶幻方，每行、每列和每条对角线上的三个数之和都相等。A 处应填几？',
        '中心数和对角线上相对的两个格子有什么关系？',
        `三阶幻方里相对的两格之和是中心数的 2 倍：${center}×2−${value}=${answer}。`,
        answer,[value,center,answer+1,answer-1,answer+2],'',magicSquare(cells));
    },

    找规律({d,n,pick,shuffle}) {
      const prompt=seq=>`找规律填数：${seq.join('、')}、（　）。括号里应填几？`;
      if(d===0){
        const a=n(1,9), diff=n(2,6), seq=range(5).map(i=>a+i*diff), v=a+5*diff;
        return card('找规律', prompt(seq),
          '先看相邻两个数相差多少，再接着往下加。',
          `相邻两数都相差 ${diff}，${seq[4]} + ${diff} = ${v}。`,
          v,[seq[4],v+1,v-1,v+diff,v-2],'');
      }
      if(d===1){
        const kind=pick(['倍','差','和']);
        if(kind==='倍'){
          const r=pick([2,3]), a=n(1,r===2?4:3), seq=range(5).map(i=>a*r**i), v=a*r**5;
          return card('找规律', prompt(seq),
            '看看后一个数是前一个数的几倍。',
            `后一个数都是前一个数的 ${r} 倍，${seq[4]} × ${r} = ${v}。`,
            v,[seq[4],v+1,v-1,v+seq[0],v-r],'');
        }
        if(kind==='差'){
          const a=n(1,9), b=n(2,5), dd=pick([1,2,3]), seq=[a];
          let step=b;
          for(let i=0;i<4;i++){ seq.push(seq.at(-1)+step); step+=dd; }
          const v=seq.at(-1)+step;
          return card('找规律', prompt(seq),
            '先看相邻两数的差，再看这些差每次增加多少。',
            `相邻两数的差依次是 ${[b,b+dd,b+2*dd,b+3*dd,b+4*dd].join('、')}，${seq.at(-1)} + ${step} = ${v}。`,
            v,[seq.at(-1),v+dd,v-dd,v+1,v-1],'');
        }
        const x=n(1,5), y=n(2,6), seq=[x,y];
        while(seq.length<5) seq.push(seq.at(-1)+seq.at(-2));
        const v=seq.at(-1)+seq.at(-2);
        return card('找规律', prompt(seq),
          '试试把前面相邻的两个数加起来，看能不能得到后面的数。',
          `从第三个数起，每个数等于前两个数之和，${seq.at(-2)} + ${seq.at(-1)} = ${v}。`,
          v,[seq.at(-1),v+1,v-1,seq.at(-1)+seq.at(-3),v-x],'');
      }
      const x=n(1,9), p=n(2,6), y=n(1,9);
      let q=n(2,6);
      if(q===p) q=q===6?5:q+1;
      const seq=[x,y,x+p,y+q,x+2*p,y+2*q];
      const v=x+3*p;
      return card('找规律', prompt(seq),
        '隔一个数看一组：第奇数个和第奇数个比，第偶数个和第偶数个比。',
        `第 1、3、5、7 个数依次加 ${p}，第 2、4、6 个数依次加 ${q}，下一项是 ${x+2*p} + ${p} = ${v}。`,
        v,[y+3*q,x+2*p,v+p,v-q,v+1],'');
    },

    巧算({d,n,pick,shuffle}) {
      if(d===0){
        const a=n(12,40), b=n(41,49), extra=n(1,5)*10;
        const nums=shuffle([a,100-a,b,100-b,extra]);
        const v=200+extra;
        return card('巧算', `巧算：${nums.join(' + ')} = ?`,
          '找一找哪两个数能凑成整百，先配对相加再算。',
          `(${a} + ${100-a}) + (${b} + ${100-b}) + ${extra} = 100 + 100 + ${extra} = ${v}。`,
          v,[200,v+10,v-10,extra,v+20],'');
      }
      if(d===1){
        const kind=pick(['和','积','减']);
        if(kind==='和'){
          const last=pick([20,24,25,30,40,50]), v=last*(last+1)/2;
          return card('巧算', `巧算：1 + 2 + 3 + … + ${last} = ?`,
            '首尾配对：1 和最后一项配成一对，看看一共有多少对、还剩谁。',
            `首尾配对，每对都是 ${1+last}，共 ${last} 个数，${last} × ${1+last} ÷ 2 = ${v}。`,
            v,[last*(last+1),last*last,v+last,v-1,v+10],'');
        }
        if(kind==='积'){
          const a=n(12,49), b=n(2,4), c=10-b, v=a*10;
          return card('巧算', `巧算：${a} × ${b} + ${a} × ${c} = ?`,
            '两个乘法都有相同的因数，先把另外两个因数相加，再乘公因数。',
            `提取公因数 ${a}：${a} × (${b} + ${c}) = ${a} × 10 = ${v}。`,
            v,[a*b+c,a+b+c,v+10,v-a,a*b*c],'');
        }
        const b=n(22,49), c=100-b, A=n(150,400), v=A-100;
        return card('巧算', `巧算：${A} − ${b} − ${c} = ?`,
          '后两个数能凑成整百，先把它们加起来，再从第一个数里减去。',
          `先算 ${b} + ${c} = 100，再算 ${A} − 100 = ${v}。`,
          v,[A-b,A-b+c,v+10,v-10,A-100-b],'');
      }
      const kind=pick(['等差','乘','除']);
      if(kind==='等差'){
        const step=n(2,4), count=n(6,12), last=step*count, v=(step+last)*count/2;
        return card('巧算', `巧算：${step} + ${step*2} + ${step*3} + … + ${last} = ?`,
          '这是等差数列。先数一共有多少项，再用（首项＋末项）× 项数 ÷ 2。',
          `每项增加 ${step}，共 ${count} 项，(${step} + ${last}) × ${count} ÷ 2 = ${v}。`,
          v,[(step+last)*count,last*count,v+step,v-step,v+10],'');
      }
      if(kind==='乘'){
        const [a,f]=pick([[25,4],[25,8],[125,4],[125,8]]), q=n(2,9), b=f*q, v=a*b;
        return card('巧算', `巧算：${a} × ${b} = ?`,
          `先拆出 ${f} 和另一个数，利用 ${a} × ${f} = ${a*f} 凑成整百整千。`,
          `把 ${b} 看成 ${f} × ${q}，${a} × ${f} = ${a*f}，再乘 ${q} 得 ${v}。`,
          v,[a*f+q,a+b,v+10,v-a,a*f],'');
      }
      const b=n(4,9), c=n(4,9), k=n(3,12), A=b*c*k, v=k;
      return card('巧算', `巧算：${A} ÷ ${b} ÷ ${c} = ?`,
        '连续除以两个数，可以先算出两个除数的积，再一次除。',
        `${b} × ${c} = ${b*c}，${A} ÷ ${b*c} = ${v}。`,
        v,[A/b,A/c,v+1,v-1,v+2],'');
    },

    网格图形({d,n,pick}) {
      const cells=[];
      let cols, rows, type, dims;
      const measure=list=>{
        const set=new Set(list.map(([r,c])=>r+','+c));
        let perimeter=0;
        for(const [r,c] of list){
          if(!set.has((r-1)+','+c)) perimeter++;
          if(!set.has((r+1)+','+c)) perimeter++;
          if(!set.has(r+','+(c-1))) perimeter++;
          if(!set.has(r+','+(c+1))) perimeter++;
        }
        return {area:list.length,perimeter};
      };
      if(d===0){
        cols=n(2,5); rows=n(2,4); type='rect'; dims=[cols,rows];
        for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) cells.push([r,c]);
      } else if(d===1){
        cols=n(4,6); rows=n(3,5);
        const cutW=n(1,cols-2), cutH=n(1,rows-1); type='L'; dims=[cols,rows,cutW,cutH];
        for(let r=0;r<rows;r++) for(let c=0;c<cols;c++)
          if(!(r<cutH&&c>=cols-cutW)) cells.push([r,c]);
      } else if(pick([0,1])===0){
        cols=n(4,6); rows=n(3,4);
        const notchW=n(1,cols-2), depth=n(1,rows-1), left=n(1,cols-notchW-1);
        type='U'; dims=[cols,rows,notchW,depth,left];
        for(let r=0;r<rows;r++) for(let c=0;c<cols;c++)
          if(!(r<depth&&c>=left&&c<left+notchW)) cells.push([r,c]);
      } else {
        const arm=n(1,2), side=2*arm+1;
        cols=rows=side; type='cross'; dims=[arm];
        for(let r=0;r<side;r++) for(let c=0;c<side;c++)
          if((r===arm&&Math.abs(c-arm)<=arm)||(c===arm&&Math.abs(r-arm)<=arm)) cells.push([r,c]);
      }
      const {area,perimeter}=measure(cells);
      const askArea=pick(['面积','周长'])==='面积';
      const prompt=askArea?'每个小方格的边长是 1 厘米。阴影部分的面积是多少平方厘米？':'每个小方格的边长是 1 厘米。阴影部分的周长是多少厘米？';
      const hint=askArea?'面积就是数一数阴影部分有多少个小方格。':'周长只数图形最外圈的边长，内部格线不算。';
      let explanation;
      if(d===0){
        explanation=askArea
          ?`每格 1 平方厘米，共 ${cols}×${rows}=${area} 格，面积 ${area} 平方厘米。`
          :`长 ${cols} 厘米、宽 ${rows} 厘米，周长 2×(${cols}+${rows})=${perimeter} 厘米。`;
      } else if(d===1){
        const [, , cutW, cutH]=dims;
        explanation=askArea
          ?`大长方形 ${cols}×${rows} 去掉缺角 ${cutW}×${cutH}：${cols*rows}−${cutW*cutH}=${area} 平方厘米。`
          :`缺角处两条边正好补到原长方形的边，周长仍是 2×(${cols}+${rows})=${perimeter} 厘米。`;
      } else if(type==='U'){
        const [, , notchW, depth]=dims;
        explanation=askArea
          ?`大长方形 ${cols}×${rows} 共 ${cols*rows} 格，去掉缺口 ${notchW}×${depth}=${notchW*depth} 格，剩 ${area} 平方厘米。`
          :`周长等于原长方形周长加两条缺口竖边：2×(${cols}+${rows})+2×${depth}=${perimeter} 厘米。`;
      } else {
        explanation=askArea
          ?`十字形由 ${area} 个小方格拼成，面积是 ${area} 平方厘米。`
          :`十字形由 ${area} 个小方格拼成，只数最外圈边线共 ${perimeter} 厘米。`;
      }
      const alt=askArea?perimeter:area;
      const wrong=askArea
        ?[perimeter,area+1,area-1,area+2,cols*rows]
        :[area,perimeter+2,perimeter-2,perimeter+4,d===1?perimeter+2*(dims[2]+dims[3]):perimeter+1];
      return card('网格图形', prompt, hint, explanation, askArea?area:perimeter, wrong, askArea?' 平方厘米':' 厘米', gridShape(cols,rows,cells));
    },

    排队顺序({d,n,pick,shuffle}) {
      const count=d===2?5:4;
      const names=['甲','乙','丙','丁','戊'].slice(0,count);
      const all=names.reduce((acc,x)=>acc.flatMap(o=>range(o.length+1).map(i=>[...o.slice(0,i),x,...o.slice(i)])),[[]]);
      const order=pick(all), pos=name=>order.indexOf(name);
      let pool=[];
      for(let i=0;i<count;i++) for(let j=i+1;j<count;j++){
        const a=names[i], b=names[j];
        if(pos(a)<pos(b))
          pool.push(pick([{text:`${a}在${b}前面`,test:o=>o.indexOf(a)<o.indexOf(b)},{text:`${b}排在${a}后面`,test:o=>o.indexOf(b)>o.indexOf(a)}]));
        else
          pool.push(pick([{text:`${b}在${a}前面`,test:o=>o.indexOf(b)<o.indexOf(a)},{text:`${a}排在${b}后面`,test:o=>o.indexOf(a)>o.indexOf(b)}]));
        if(d>=1&&Math.abs(pos(a)-pos(b))===1)
          pool.push({text:`${a}与${b}相邻`,test:o=>Math.abs(o.indexOf(a)-o.indexOf(b))===1});
        if(d===2&&Math.abs(pos(a)-pos(b))===2)
          pool.push({text:`${a}和${b}中间隔一人`,test:o=>Math.abs(o.indexOf(a)-o.indexOf(b))===2});
      }
      if(d>=1) for(const a of names) if(pos(a)>0&&pos(a)<count-1)
        pool.push({text:`${a}不在两端`,test:o=>o.indexOf(a)>0&&o.indexOf(a)<count-1});
      shuffle(pool);
      const chosen=[];
      let left=all;
      for(const clue of pool){
        if(left.length===1) break;
        const next=left.filter(clue.test);
        if(next.length<left.length){ chosen.push(clue); left=next; }
      }
      // 去掉重复约束，只保留推出唯一顺序所需的最少线索。
      for(let i=chosen.length-1;i>=0;i--){
        const rest=chosen.filter((_,j)=>j!==i);
        if(all.filter(o=>rest.every(clue=>clue.test(o))).length===1) chosen.splice(i,1);
      }
      const qKind=pick(d===2?['first','last','middle','pos']:['first','last','pos']);
      let question, answer, wrong, conclusion;
      if(qKind==='first'){ question='谁排第一？'; answer=order[0]; conclusion=`排第一的是${answer}`; wrong=names.filter(x=>x!==answer); }
      else if(qKind==='last'){ question='谁排最后？'; answer=order[count-1]; conclusion=`排最后的是${answer}`; wrong=names.filter(x=>x!==answer); }
      else if(qKind==='middle'){ question='谁排正中间？'; answer=order[2]; conclusion=`排正中间的是${answer}`; wrong=names.filter(x=>x!==answer); }
      else {
        const who=pick(names); answer=pos(who)+1; question=`${who}排第几？`; conclusion=`${who}排第 ${answer}`;
        wrong=range(count).map(i=>i+1).filter(v=>v!==answer);
      }
      const hint=qKind==='pos'?'先假设一种排队顺序，检查所有条件是否都满足。':'先找到最确定的条件，再逐一排除不可能的位置。';
      return card('排队顺序', `${names.join('、')}排队。${chosen.map(clue=>clue.text).join('，')}。${question}`,
        hint, `符合条件的排队顺序是 ${order.join('、')}，${conclusion}。`, answer, wrong, '');
    },

    真假话({d,pick,shuffle}) {
      const names=['甲','乙','丙','丁'];
      const speakers=names.slice(0,d===0?3:4);
      const k=d===0?1:d===1?pick([1,3]):pick([1,2,3]);
      const rule=k===1?'只有一句真话':k===2?'只有两句真话':'只有一句假话';
      const evalClaim=(claims,base,claim,culprit)=>{
        const val=s=>{
          const c=claims[s];
          if(c==='不是我') return culprit!==s;
          if(c.startsWith('不是')) return culprit!==c.slice(2);
          return culprit===c.slice(1);
        };
        if(claim==='不是我') return culprit!==base;
        if(claim.startsWith('不是')) return culprit!==claim.slice(2);
        if(claim.startsWith('是')) return culprit===claim.slice(1);
        if(claim.endsWith('在说谎')) return !val(claim.slice(0,-3));
        return val(claim.slice(0,-5));
      };
      const emit=(claims,answer)=>{
        const text=`甲、乙、丙、丁中有一人拿了苹果。${speakers.map(s=>s+'：'+claims[s]).join('；')}。${rule}，是谁拿了苹果？`;
        return card('真假话', text,
          '假设某一个人拿了苹果，逐一检查每句话的真假和句数。',
          `逐一检验可知，只有${answer}拿了苹果时恰好${rule.replace('只有','有')}，其他三人都不符合。`,
          answer,names.filter(x=>x!==answer),'');
      };
      for(let attempt=0;attempt<200;attempt++){
        const claims={};
        for(const s of speakers){
          const others=names.filter(x=>x!==s), kind=pick(['我','是','不是']);
          claims[s]=kind==='我'?'不是我':kind==='是'?'是'+pick(others):'不是'+pick(others);
        }
        if(d===2){
          const m=pick(speakers), r=pick(speakers.filter(x=>x!==m));
          claims[m]=pick(['谎','真'])==='谎'?r+'在说谎':r+'说的是真话';
        }
        const verdicts=names.filter(culprit=>{
          let truth=0;
          for(const s of speakers) if(evalClaim(claims,s,claims[s],culprit)) truth++;
          return truth===k;
        });
        if(verdicts.length===1) return emit(claims,verdicts[0]);
      }
      const fixed=speakers.length===3
        ?['乙',{'甲':'不是我','乙':'不是我','丙':'是甲'}]
        :k===1?['乙',{'甲':'不是我','乙':'不是我','丙':'是甲','丁':'是甲'}]
        :k===2?['甲',{'甲':'不是我','乙':'不是我','丙':'不是我','丁':'不是甲'}]
        :['甲',{'甲':'不是我','乙':'不是我','丙':'是甲','丁':'是甲'}];
      return emit(fixed[1],fixed[0]);
    },

    奇偶分析({d,n,pick}) {
      if (d === 1) {
        let found = null;
        for (let attempt = 0; attempt < 80 && !found; attempt++) {
          const cups = n(5, 9), per = n(2, cups - 1);
          let min = null;
          const info = [];
          for (let k = 1; k <= 12; k++) {
            const oddMax = k % 2 ? k : k - 1, total = k * per;
            info[k] = {k, total, oddMax};
            if (min !== null) continue;
            if (total < cups) { info[k].why = 'few'; continue; }
            if (total > cups * oddMax) { info[k].why = 'cap'; continue; }
            if ((total - cups) % 2) { info[k].why = 'parity'; continue; }
            min = k;
          }
          if (min !== null && min >= 2 && min <= 8) found = {cups, per, min, fail: info[min - 1]};
        }
        if (!found) found = {cups: 5, per: 3, min: 3, fail: {k: 2, total: 6, why: 'cap', oddMax: 1}};
        const {cups, per, min, fail} = found;
        const why = fail.why === 'few' ? `不够 ${cups} 只杯各翻一次`
          : fail.why === 'cap' ? `每只杯最多翻 ${fail.oddMax} 次，分不完`
          : `与 ${cups} 只杯各翻奇数次的奇偶不符`;
        return card('奇偶分析', `桌上 ${cups} 只杯子，杯口全朝上。每次同时翻动 ${per} 只，最少翻几次能让杯口全部朝下？`,
          '每只杯子要被翻奇数次。翻的次数少时，每只杯最多能分到几次？',
          `每只杯要翻奇数次。翻 ${min - 1} 次共 ${fail.total} 只次，${why}；翻 ${min} 次共 ${min * per} 只次正好分完。`,
          min, [min - 1, min + 1, Math.ceil(cups / per), 2, min + 2], ' 次');
      }
      const count = d === 0 ? n(6, 12) : n(16, 30), sq = Math.floor(Math.sqrt(count));
      const squares = range(sq).map(i => (i + 1) * (i + 1)).join('、');
      if (d === 0) {
        const v = count - sq;
        return card('奇偶分析', `有 ${count} 盏灯，编号 1～${count}，开始全亮。依次拨动编号为 1 的倍数、2 的倍数……${count} 的倍数各一次。最后亮着几盏？`,
          '第几号灯会被拨动几次？想一想，哪些数的约数个数是奇数？',
          `第 k 号灯被拨动它的约数个数次。只有平方数 ${squares} 的约数有奇数个，这 ${sq} 盏变灭，亮着 ${v} 盏。`,
          v, [sq, count - 1, Math.floor(count / 2), v + 1, v - 1], ' 盏');
      }
      return card('奇偶分析', `有 ${count} 盏灯，编号 1～${count}，开始全灭。依次拨动编号为 1 的倍数、2 的倍数……${count} 的倍数各一次。最后亮着几盏？`,
        '每盏灯被拨动的次数等于它编号的约数个数。哪些数有奇数个约数？',
        `第 k 号灯被拨动它的约数个数次。约数个数为奇数的只有平方数 ${squares}，所以亮着 ${sq} 盏。`,
        sq, [count - sq, Math.floor(count / 2), sq + 1, sq - 1, sq + 2], ' 盏');
    },

    行程变式({d,n,pick}) {
      if (d === 0) {
        const speed = pick([15, 16, 18, 20, 24, 25]), trainT = n(3, 6), bridgeT = n(8, 20);
        const trainLen = speed * trainT, bridgeLen = speed * bridgeT, total = trainT + bridgeT;
        const bridge = pick(['大桥', '铁桥', '长桥']);
        return card('火车过桥',
          `一列长 ${trainLen} 米的火车以每秒 ${speed} 米的速度通过一座长 ${bridgeLen} 米的${bridge}。从车头上桥到车尾离桥要几秒？`,
          '车头上桥到车尾离桥，火车走的路程只是桥长吗？还差什么？',
          `火车完全过桥要走 车长 + 桥长 = ${trainLen} + ${bridgeLen} = ${trainLen + bridgeLen} 米，用时 ${total} 秒。`,
          total, [bridgeT, trainT, total + 1, total - 1, bridgeT - trainT], ' 秒');
      }
      if (d === 1) {
        const still = pick([16, 18, 20, 22, 24]), flow = pick([2, 3, 4]), dir = pick(['顺水', '逆水']);
        const speed = dir === '顺水' ? still + flow : still - flow;
        const hours = n(3, 7), dist = speed * hours;
        const other = dir === '顺水' ? still - flow : still + flow;
        const r2 = v => Math.round(v * 100) / 100;
        return card('流水行船',
          `一只小船在静水中每小时行 ${still} 千米，水流每小时 ${flow} 千米。它${dir}航行 ${dist} 千米，需要几小时？`,
          `${dir}时，船的速度 = 静水速度 ${dir === '顺水' ? '加上' : '减去'}水流速度。`,
          `${dir}速度 = ${still} ${dir === '顺水' ? '+' : '−'} ${flow} = ${speed} 千米/时，${dist} ÷ ${speed} = ${hours} 小时。`,
          hours, [r2(dist / still), r2(dist / other), hours + 1, hours - 1, hours + 2], ' 小时');
      }
      const track = pick([120, 160, 180, 240, 300, 360, 400]), mode = pick(['同向', '反向']);
      let a, b, rel;
      if (mode === '同向') {
        const opts = range(7).map(i => i + 2).filter(v => track % v === 0);
        rel = pick(opts);
        b = n(2, 6); a = b + rel;
      } else {
        const opts = range(10).map(i => i + 5).filter(v => track % v === 0 && v >= 6 && v <= 14);
        const s = pick(opts);
        a = n(3, s - 3); b = s - a;
        if (b < 2) { b = 2; a = s - 2; }
        if (a === b) { a += 1; b -= 1; }
        rel = s;
      }
      const t = track / rel;
      const cross = Math.round(track / (mode === '同向' ? a + b : Math.abs(a - b)) * 100) / 100;
      const question = mode === '同向' ? '兔第一次追上鹿要几秒？' : '它们第一次相遇要几秒？';
      return card('环形跑道', `环形跑道一圈 ${track} 米。兔每秒跑 ${a} 米，鹿每秒跑 ${b} 米，它们从同一点同时${mode}出发，${question}`,
        mode === '同向' ? '第一次追上时，快者比慢者多跑了整整几圈？' : '第一次相遇时，两人合起来正好跑了多少圈？',
        mode === '同向'
          ? `同向时兔每秒追近 ${a} − ${b} = ${rel} 米，追上一圈要 ${track} ÷ ${rel} = ${t} 秒。`
          : `反向时它们每秒共跑 ${a} + ${b} = ${rel} 米，合跑一圈要 ${track} ÷ ${rel} = ${t} 秒。`,
        t, [cross, Math.round(track / a * 100) / 100, Math.round(track / b * 100) / 100, t + 1, t + 2], ' 秒');
    },

    阴影面积({d,n,pick}) {
      if (d === 0) {
        const a = n(8, 14), b = n(6, 10);
        const x = pick(range(Math.floor((a - 2) / 2)).map(i => i + 2).filter(v => v % 2 === 0));
        const y0 = pick(range(Math.floor((b - 2) / 2)).map(i => i + 2));
        const y = y0 % 2 === 0 ? y0 : (y0 + 1 <= b - 2 ? y0 + 1 : y0 - 1);
        const v = a * b - x * y / 2;
        return card('阴影面积',
          `一张长 ${a} 厘米、宽 ${b} 厘米的长方形纸，剪去一个直角边分别是 ${x} 厘米、${y} 厘米的直角三角形（如图）。剩下阴影部分的面积是多少平方厘米？`,
          '先算长方形面积，再算剪去的直角三角形面积；三角形要除以 2。',
          `长方形 ${a}×${b}=${a * b}，剪去的三角形 ${x}×${y}÷2=${x * y / 2}，剩下 ${a * b} − ${x * y / 2} = ${v} 平方厘米。`,
          v, [a * b, a * b - x * y, x * y / 2, v + 2, v - 2, (a - x) * (b - y)], ' 平方厘米', areaFigure({kind: 'cut', a, b, x, y}));
      }
      if (d === 1) {
        const a = n(10, 14), b = n(7, 10);
        let p = n(2, Math.floor((a - 2) / 2)), r = n(2, Math.floor((a - 2) / 2));
        let q = n(2, Math.floor((b - 2) / 2)), t = n(2, Math.floor((b - 2) / 2));
        if (p % 2 && q % 2) q = q + 1 <= Math.floor((b - 2) / 2) ? q + 1 : q - 1;
        if (r % 2 && t % 2) t = t + 1 <= Math.floor((b - 2) / 2) ? t + 1 : t - 1;
        const pq = p * q, rt = r * t, v = a * b - pq / 2 - rt / 2;
        return card('阴影面积',
          `长方形长 ${a} 厘米、宽 ${b} 厘米。剪去左上角直角边为 ${p}、${q} 厘米和右下角直角边为 ${r}、${t} 厘米的两个三角形（如图），阴影面积是多少平方厘米？`,
          '阴影面积 = 长方形面积 − 两个空白直角三角形的面积。',
          `长方形 ${a}×${b}=${a * b}；两个空白三角形 ${p}×${q}÷2=${pq / 2}，${r}×${t}÷2=${rt / 2}；阴影 ${v} 平方厘米。`,
          v, [a * b, a * b - pq - rt, pq / 2 + rt / 2, v + 2, v - 2, (a - p - r) * b / 2], ' 平方厘米', areaFigure({kind: 'corners', a, b, p, q, r, t}));
      }
      const a = n(4, 8), c = n(a + 3, a + 9);
      let h = n(5, 10);
      if ((c * h) % 2) h += 1;
      const v = c * h / 2;
      return card('阴影面积',
        `一个直角梯形的上底是 ${a} 厘米，下底是 ${c} 厘米，高是 ${h} 厘米。连接上底右端和下底左端的线段，阴影三角形的面积是多少？`,
        '阴影三角形的底是梯形的哪条边？它对应的高又在哪里？',
        `阴影三角形的底是梯形下底 ${c} 厘米，高就是梯形的高 ${h} 厘米，面积 ${c}×${h}÷2=${v} 平方厘米。`,
        v, [(a + c) * h / 2, a * h / 2, (c - a) * h / 2, v + 2, v - 2, c + h], ' 平方厘米', areaFigure({kind: 'trap', a, c, h}));
    },

    质数约数({d,n,pick}) {
      if (d === 0) {
        if (pick([0, 1]) === 0) {
          const g = pick([4, 6, 8, 9, 12]), pair = pick([[2, 3], [3, 4], [3, 5], [4, 5], [2, 5], [5, 6]]);
          const A = g * pair[0], B = g * pair[1];
          return card('质数约数',
            `两根彩带分别长 ${A} 厘米和 ${B} 厘米。要把它们剪成同样长的小段且没有剩余，每段最长是多少厘米？`,
            '每段的长要同时是两根彩带长的因数。要求“最长”，就是求什么？',
            `${A} 和 ${B} 的最大公因数是 ${g}，所以每段最长 ${g} 厘米。`,
            g, [g * 2, Math.min(A, B), A, B, g + 2], ' 厘米');
        }
        const [a, b] = pick([[4, 6], [6, 8], [8, 12], [6, 9], [9, 12], [10, 15], [8, 10], [12, 18]]);
        const l = a / gcd(a, b) * b;
        return card('质数约数',
          `1 路车每 ${a} 分钟发一辆，2 路车每 ${b} 分钟发一辆。两路车同时发车后，至少再过多少分钟又同时发车？`,
          '再次同时发车的时间，必须既是发车间隔的倍数，也是另一个间隔的倍数。',
          `${a} 和 ${b} 的最小公倍数是 ${l}，所以至少再过 ${l} 分钟又同时发车。`,
          l, [a * b, Math.max(a, b), l + a, l - a, l / 2], ' 分钟');
      }
      if (d === 1) {
        const primes = pick([
          [2, 2, 2, 3, 3], [2, 2, 3, 3], [2, 2, 2, 3], [2, 3, 3], [2, 3, 5], [2, 2, 3, 5],
          [2, 3, 3, 5], [2, 2, 5, 5], [2, 2, 2, 2, 3], [3, 3, 5], [2, 2, 3, 3, 5]
        ]);
        const value = primes.reduce((x, y) => x * y, 1);
        const counts = {};
        primes.forEach(p => counts[p] = (counts[p] || 0) + 1);
        const keys = Object.keys(counts).map(Number).sort((x, y) => x - y);
        const v = keys.reduce((acc, p) => acc * (counts[p] + 1), 1);
        const desc = keys.map(p => `${p} 可选 0～${counts[p]} 个`).join('，');
        const ways = keys.map(p => counts[p] + 1).join('×');
        return card('质数约数',
          `把 ${value} 分解质因数：${value} = ${primes.join('×')}。${value} 一共有多少个约数？`,
          '每个约数是从每个质因数里选几个相乘得到的，包括一个也不选。',
          `${value} 的约数由 ${keys.join('、')} 相乘得到：${desc}，共 ${ways}=${v} 个。`,
          v, [primes.length, v + 1, v - 1, v - 2, keys.reduce((a, p) => a + counts[p], 0)], ' 个');
      }
      const upper = pick([15, 20, 25, 30, 35, 40, 45, 50]);
      const fives = Math.floor(upper / 5), extra = Math.floor(upper / 25), v = fives + extra;
      return card('质数约数',
        `1×2×3×…×${upper} 的积的末尾一共有几个 0？`,
        '末尾的 0 来自一对 2 和 5 相乘。因数 2 很多，数一数有几个因数 5。',
        extra
          ? `1～${upper} 中 5 的倍数有 ${fives} 个，25 的倍数又各多 1 个 5，共 ${v} 个因数 5，末尾有 ${v} 个 0。`
          : `1～${upper} 中 5 的倍数有 ${fives} 个，每个提供 1 个因数 5，共 ${v} 个，末尾有 ${v} 个 0。`,
        v, [fives, Math.floor(upper / 10), v + 1, v - 1, Math.floor(upper / 25)], ' 个');
    },

    利润折扣({d,n,pick}) {
      const cn = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
      if (d === 0) {
        const price = n(6, 24) * 10, disc = pick([5, 6, 7, 8, 9]), sale = price * disc / 10;
        return card('利润折扣', `一件商品原价 ${price} 元，商场打${cn[disc]}折出售。现价是多少元？`,
          `打${cn[disc]}折就是按原价的 ${disc * 10}% 出售，用原价乘这个百分数。`,
          `${price} × ${disc * 10}% = ${sale} 元，打${cn[disc]}折就是按原价的 ${disc * 10}% 卖。`,
          sale, [price - sale, sale + 10, sale - 10, price, Math.round(sale * 1.1)], ' 元');
      }
      if (d === 1) {
        const price = n(6, 24) * 20, disc = pick([6, 7, 8, 9]), sale = price * disc / 10;
        return card('利润折扣', `一本书打${cn[disc]}折后卖 ${sale} 元。这本书的原价是多少元？`,
          `打${cn[disc]}折后卖的是原价的 ${disc * 10}%，已知一个数的百分之几是多少，求原价用什么方法？`,
          `打${cn[disc]}折就是原价的 ${disc * 10}%。原价 = ${sale} ÷ ${disc * 10}% = ${price} 元。`,
          price, [sale, sale + 20, sale - 20, Math.round(sale * disc / 10), price + 20], ' 元');
      }
      const [markup, disc, rate] = pick([[20, 9, 8], [30, 8, 4], [30, 9, 17], [40, 8, 12], [40, 9, 26], [50, 7, 5], [50, 8, 20], [50, 9, 35], [60, 7, 12], [60, 8, 28]]);
      const k = n(1, 4), cost = k * 100, profit = rate * k;
      const tagged = 1 + markup / 100, saleRate = 1 + rate / 100;
      return card('利润折扣',
        `一件商品按进价加价 ${markup}% 标价，再打${cn[disc]}折出售，结果赚了 ${profit} 元。这件商品的进价是多少元？`,
        '把进价看作 1，先算出标价是进价的几倍，再算打折后卖价是进价的百分之几。',
        `把进价看作 1：标价 ${clean(tagged)}，打${cn[disc]}折后卖 ${clean(tagged)}×${clean(disc / 10)}=${clean(saleRate)}，赚 ${rate}%。${profit}÷${rate}%=${cost} 元。`,
        cost, [cost + 100, cost - 100, cost + 200, Math.round(cost * tagged), profit * 2], ' 元');
    },

    错步诊断({d,n,pick,kinds}) {
      const pool = [['tree', 'chicken'], ['tree', 'chicken', 'pl'], ['tree', 'pl', 'conc']][d];
      const allowed = kinds && kinds.length ? pool.filter(k => kinds.includes(k)) : pool;
      const kind = pick(allowed.length ? allowed : kinds);
      if (kind === 'tree') return diagTree({n, pick});
      if (kind === 'chicken') return diagChicken({n, pick});
      if (kind === 'pl') return diagProfitLoss({n, pick});
      return diagConcentration({n, pick});
    },

    数三角形({d,n,pick}) {
      const extra = d === 0 ? 0 : d === 1 ? 1 : 2;
      const seg = d === 0 ? n(3, 6) : d === 1 ? n(3, 5) : n(2, 4);
      const per = seg * (seg + 1) / 2, v = (extra + 1) * per, cevians = seg - 1;
      const prompt = extra === 0
        ? `如图，从三角形顶点向底边引了 ${cevians} 条线段，把底边分成 ${seg} 段。图中一共有多少个三角形？`
        : `如图，从三角形顶点向底边引了 ${cevians} 条线段，把底边分成 ${seg} 段，内部还有 ${extra} 条与底边平行的线。图中一共有多少个三角形？`;
      const hint = extra === 0
        ? '底边上的每一段都能当底。任意选一段或连续几段，都能和顶点组成一个三角形。'
        : '先只看一层：每条横线（包括底边）上能数出多少三角形？共有几层？';
      const explain = extra === 0
        ? `底边分成 ${seg} 段，连续段共有 ${seg}×${seg+1}÷2=${per} 个，每个都和顶点组成一个三角形，共 ${v} 个。`
        : `每条与底边平行的线（包括底边）上都能数出 ${seg}×${seg+1}÷2=${per} 个三角形，共 ${extra+1} 层，${extra+1}×${per}=${v} 个。`;
      const wrong = extra === 0 ? [v + seg, v - seg, seg * seg, seg * (seg + 1), v + 2] : [per, v + seg, v - seg, (extra + 1) * seg * seg, v + 2];
      return card('数三角形', prompt, hint, explain, v, wrong, ' 个', triangleFigure(seg, extra));
    },

    一笔画({d,n,pick}) {
      const kinds = d === 0
        ? ['五角星', '房子', '三角形', '日', '田']
        : d === 1 ? ['田', '目', '2×3', '3×2'] : ['3×3', '4×2', '2×4', '3×2'];
      const preset = strokePreset(pick(kinds));
      const odd = countOdd(preset.edges), v = odd ? odd / 2 : 1;
      const explain = odd === 0
        ? '图中没有奇点，每个黑点都连着偶数条线，可以从任意一点出发一笔画完。'
        : `图中有 ${odd} 个奇点（连着奇数条线的点）。每笔最多消去 2 个奇点，至少 ${odd}÷2=${v} 笔，从一个奇点画到另一个即可。`;
      return card('一笔画', '如图，至少画几笔才能把每条线都画一遍？（笔不离纸，每条线只画一次）',
        '数一数每个黑点连着几条线；连着奇数条线的点叫奇点，一笔最多消去 2 个奇点。',
        explain, v, [v + 1, v + 2, v + 3, odd || v + 4, v - 1, odd + 1], ' 笔', strokeFigure(preset.edges));
    },

    列表推理({d,pick,shuffle}) {
      const people = pick([['小明','小红','小刚'],['小兔','小熊','小鹿']]);
      const items = ['苹果','梨','桃'];
      const all = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
      const truth = pick(all);
      const optionText = perm => people.map((p, i) => p + items[perm[i]]).join('、');
      const pool = [];
      for (let p = 0; p < 3; p++) for (let i = 0; i < 3; i++) {
        const isTrue = truth[p] === i;
        if (isTrue && d > 0) continue;
        const text = pick(isTrue
          ? [`${people[p]}拿${items[i]}`, `${people[p]}拿的是${items[i]}`]
          : [`${people[p]}不拿${items[i]}`, `拿${items[i]}的不是${people[p]}`, `${people[p]}拿的不是${items[i]}`]);
        pool.push({text, test: perm => (perm[p] === i) === isTrue, pair: false, yes: isTrue, neg: !isTrue, p, i});
      }
      if (d === 2) for (let p = 0; p < 3; p++) {
        const neg = [0,1,2].filter(i => i !== truth[p]);
        pool.push({
          text:`${people[p]}既不拿${items[neg[0]]}，也不拿${items[neg[1]]}`,
          test: perm => perm[p] !== neg[0] && perm[p] !== neg[1], pair: true, neg: true, p, i: truth[p], ex: neg
        });
      }
      const minClues = d === 0 ? 2 : 3, targetItem = pick(items);
      for (let attempt = 0; attempt < 120; attempt++) {
        let cands = all.slice(), picked = [], covered = new Set();
        for (const clue of shuffle(pool)) {
          if (cands.length === 1 || picked.length >= 4) break;
          const keys = clue.neg ? (clue.pair ? clue.ex.map(i => clue.p + ':' + i) : [clue.p + ':' + clue.i]) : [];
          if (keys.some(k => covered.has(k)) || (clue.yes && picked.some(c => c.yes && c.p === clue.p))) continue;
          const next = cands.filter(clue.test);
          if (next.length < cands.length) {
            picked.push(clue); cands = next;
            keys.forEach(k => covered.add(k));
          }
        }
        if (cands.length !== 1 || picked.length < minClues) continue;
        for (let i = picked.length - 1; i >= 0 && picked.length > minClues; i--) {
          const rest = picked.filter((_, j) => j !== i);
          if (all.filter(perm => rest.every(c => c.test(perm))).length === 1) picked = rest;
        }
        const revealed = new Set(picked.filter(c => c.yes).map(c => c.i));
        const askItem = d < 2 && revealed.has(items.indexOf(targetItem))
          ? items.find((_, i) => !revealed.has(i))
          : targetItem;
        const prompt = `${people.join('、')}分别拿${items.join('、')}。${picked.map(c => c.text).join('；')}。${d === 2 ? '谁拿什么？' : `谁拿${askItem}？`}`;
        if (prompt.length > 85) continue;
        const result = optionText(truth);
        const pair = picked.find(c => c.pair), yes = picked.find(c => c.yes);
        let forced = -1;
        for (let p = 0; p < 3 && forced < 0; p++) {
          const ex = new Set(picked.filter(c => c.neg && c.p === p).map(c => c.i));
          if (ex.size === 2) forced = p;
        }
        let explain;
        if (pair) explain = `由“${pair.text}”可知${people[pair.p]}只能拿${items[pair.i]}，再排除其余，得 ${result}。`;
        else if (forced >= 0) explain = `由线索排除，${people[forced]}只能拿${items[truth[forced]]}；再排除其余，得 ${result}。`;
        else if (yes) explain = `由“${yes.text}”先定下一人，再结合其他线索排除，得 ${result}。`;
        else explain = `把不可能的格子打 ×，逐步排除后得到：${result}。`;
        if (d === 2) return card('列表推理', prompt, '先在 3×3 表格里把不可能的格子打 ×，再逐步排除。', explain, result, all.filter(p => p !== truth).map(optionText), '');
        const ti = items.indexOf(askItem), answer = people[truth.indexOf(ti)];
        return card('列表推理', prompt, '先在 3×3 表格里把不可能的格子打 ×，再逐步排除。', explain, answer, people.filter(x => x !== answer), '');
      }
      // 兜底题：正常随机不会走到这里。
      const people2 = ['小明','小红','小刚'], items2 = ['苹果','梨','桃'], truth2 = [2,1,0];
      const result2 = people2.map((p, i) => p + items2[truth2[i]]).join('、');
      const prompt2 = '小明、小红、小刚分别拿苹果、梨、桃。小明不拿苹果；小红既不拿苹果，也不拿桃。谁拿梨？';
      if (d === 2) return card('列表推理', prompt2.replace('谁拿梨？', '谁拿什么？'), '先在 3×3 表格里把不可能的格子打 ×，再逐步排除。',
        `由“小红既不拿苹果，也不拿桃”可知小红只能拿梨，再排除得 ${result2}。`, result2, all.filter(p => p.join() !== '2,1,0').map(optionText), '');
      return card('列表推理', prompt2, '先在 3×3 表格里把不可能的格子打 ×，再逐步排除。',
        `由“小红既不拿苹果，也不拿桃”可知小红只能拿梨，其余也可依次定出。`, '小红', ['小明','小刚'], '');
    },

    乘法原理({d,n,pick,shuffle}) {
      if (d === 0) {
        const [a, b, o1, o2] = pick([[3, 4, '上衣', '裤子'], [2, 5, '主食', '饮料'], [4, 3, '帽子', '围巾'], [3, 5, '绘本', '书签'], [4, 2, '花盆', '花苗']]);
        const v = a * b;
        return card('乘法原理', `有 ${a} 种${o1}和 ${b} 种${o2}，每样各选 1 种配成一套。一共有多少种不同的选法？`,
          '先选第一种有几种？每选定一种，第二种各有几种选法？',
          `选${o1}有 ${a} 种，每种${o1}都能配 ${b} 种${o2}，共 ${a}×${b}=${v} 种。`,
          v, [a + b, v + a, v + b, v - 1, v + 1], ' 种');
      }
      const countNums = (arr, len, evenOnly) => {
        let count = 0;
        const used = new Array(arr.length).fill(false);
        const walk = (depth, last) => {
          if (depth === len) { if (!evenOnly || last % 2 === 0) count++; return; }
          for (let i = 0; i < arr.length; i++) if (!used[i]) {
            if (depth === 0 && arr[i] === 0) continue;
            used[i] = true; walk(depth + 1, arr[i]); used[i] = false;
          }
        };
        walk(0, 0);
        return count;
      };
      const pool = shuffle(range(9).map(i => i + 1));
      if (d === 1) {
        const k = pick([4, 5]), digits = pool.slice(0, k).sort((x, y) => x - y);
        const v = k * (k - 1) * (k - 2);
        return card('乘法原理', `用数字卡 ${digits.join('、')} 各一张，能组成多少个没有重复数字的三位数？`,
          '先定百位有几种选法？选定百位后，十位和个位各还有几种？',
          `百位有 ${k} 种，十位有 ${k - 1} 种，个位有 ${k - 2} 种，共 ${k}×${k - 1}×${k - 2}=${v} 个。`,
          v, [k * k * k, k * (k - 1), k * (k - 1) * 4, v - k, v + k], ' 个');
      }
      if (pick([0, 1]) === 0) {
        const k = pick([4, 5]), cards = [0, ...pool.slice(0, k - 1)].sort((x, y) => x - y);
        const v = (k - 1) * (k - 1) * (k - 2);
        return card('乘法原理', `用数字卡 ${cards.join('、')} 各一张，能组成多少个没有重复数字的三位数？`,
          '百位不能是 0。先定百位有几种选法，再定十位和个位。',
          `百位不能是 0，有 ${k - 1} 种；十位有 ${k - 1} 种，个位有 ${k - 2} 种，共 ${k - 1}×${k - 1}×${k - 2}=${v} 个。`,
          v, [k * (k - 1) * (k - 2), (k - 1) * (k - 2) * 2, v + 6, v - 6, v + 2, v - 2], ' 个');
      }
      const cards = pick([[0,2,3,5],[0,2,4,5],[0,2,4,6],[0,1,2,3],[0,1,3,4],[0,3,4,5],[0,2,5,7]]);
      const v = countNums(cards, 4, true), total4 = countNums(cards, 4, false);
      const evens = cards.filter(x => x > 0 && x % 2 === 0);
      return card('乘法原理', `用数字卡 ${cards.join('、')} 各一张，能组成多少个没有重复数字的四位偶数？`,
        '先按个位是不是 0 分两类，再看首位不能是 0。',
        `个位是 0 的有 6 个；个位是 ${evens.join('、')} 时各有 4 个，共 6+${evens.length}×4=${v} 个。`,
        v, [total4, 24, v - 2, v + 2, v / 2, total4 - 2], ' 个');
    },

    整除特征({d,n,pick}) {
      const cnNum = ['', '', '二', '三', '四'];
      if (d === 0) {
        for (let attempt = 0; attempt < 80; attempt++) {
          const len = pick([3, 4]), pos = n(0, len - 1);
          const digits = range(len).map(() => n(0, 9));
          digits[0] = n(1, 9);
          const cands = range(10).filter(x => {
            if (pos === 0 && x === 0) return false;
            const arr = digits.slice(); arr[pos] = x;
            return arr.reduce((a, c) => a * 10 + c, 0) % 3 === 0;
          });
          const askMax = pick([0, 1]) === 1;
          const ans = askMax ? Math.max(...cands) : Math.min(...cands);
          if (cands.length < 2 || ans === 0) continue;
          const tpl = digits.map((v, i) => i === pos ? '□' : String(v)).join('');
          const known = sum(digits) - digits[pos];
          return card('整除特征', `在□里填一个数字，使${len === 3 ? '三' : '四'}位数 ${tpl} 是 3 的倍数。□里${askMax ? '最大' : '最小'}能填几？`,
            '各位数字相加的和是 3 的倍数，这个数就是 3 的倍数。',
            `已知数字的和是 ${known}，加上□后要能被 3 整除，□可填 ${cands.join('、')}，${askMax ? '最大' : '最小'}填 ${ans}。`,
            ans, [ans - 1, ans + 1, ans + 2, ans + 3, 9 - ans], '');
        }
        return card('整除特征', '在□里填一个数字，使四位数 5□24 是 3 的倍数。□里最大能填几？',
          '各位数字相加的和是 3 的倍数，这个数就是 3 的倍数。',
          '已知数字的和是 11，加上□后要能被 3 整除，□可填 1、4、7，最大填 7。', 7, [6, 8, 9, 1, 2], '');
      }
      if (d === 1) {
        const a = n(1, 9), b = n(0, 9);
        const cands = range(10).filter(x => (a + x + b) % 3 === 0);
        const askMax = pick([0, 1]) === 1;
        const x = askMax ? Math.max(...cands) : Math.min(...cands);
        const num = dgt => 1000 * a + 100 * dgt + 10 * b;
        const v = num(x), others = cands.filter(c => c !== x).map(num);
        return card('整除特征', `一个四位数 ${a}□${b}□ 同时是 2、3、5 的倍数，这个四位数${askMax ? '最大' : '最小'}是多少？`,
          '同时是 2、5 的倍数，个位一定是 0；再看各位数字之和能不能被 3 整除。',
          `个位只能是 0；各位和 ${a + b}+□ 要是 3 的倍数，□可填 ${cands.join('、')}，${askMax ? '最大' : '最小'}是 ${v}。`,
          v, [...others, v + 100, v - 100, v + 10, v - 10, v + 5], '');
      }
      const cases = [
        {divs:[2, 3, 5], len:4, max:false}, {divs:[2, 3, 5], len:3, max:true},
        {divs:[3, 4], len:3, max:true}, {divs:[3, 4], len:4, max:false},
        {divs:[4, 9], len:3, max:true}, {divs:[4, 9], len:4, max:true},
        {divs:[2, 5, 9], len:4, max:false}
      ];
      const c = pick(cases), l = c.divs.reduce((x, y) => x / gcd(x, y) * y, 1);
      const lo = 10 ** (c.len - 1), hi = 10 ** c.len - 1;
      let v = c.max ? hi : lo;
      while (c.divs.some(q => v % q)) v += c.max ? -1 : 1;
      const names = c.divs.length === 2 ? `${c.divs[0]} 和 ${c.divs[1]}` : `${c.divs.slice(0, -1).join('、')} 和 ${c.divs.at(-1)}`;
      return card('整除特征', `能同时被 ${names} 整除的${c.max ? '最大' : '最小'}${cnNum[c.len]}位数是多少？`,
        `同时被几个数整除，就是它们公倍数 ${l} 的倍数。再${c.max ? '从大到小' : '从小到大'}找。`,
        `同时被 ${c.divs.join('、')} 整除的数就是 ${l} 的倍数，${c.max ? '从最大' : '从最小'}的${cnNum[c.len]}位数开始找，第一个是 ${v}。`,
        v, [v + l, v - l, v + 1, v - 1, v + 2 * l], '');
    },

    立体图形({d,n,pick}) {
      if (d === 0) {
        const s = n(2, 6);
        return card('立体图形', `把两个棱长都是 ${s} 厘米的正方体拼成一个长方体，表面积减少了多少平方厘米？`,
          '拼在一起后，哪几个面被遮住了？减少了几个这样的面？',
          `两个正方体贴合处各遮住一个 ${s}×${s} 的面，一共减少 2×${s}×${s}=${2 * s * s} 平方厘米。`,
          2 * s * s, [s * s, 4 * s * s, 2 * s * s + 2 * s, 6 * s * s, 2 * s * s - 2 * s], ' 平方厘米');
      }
      if (d === 1) {
        const a = n(6, 12), b = n(4, a - 1), c = n(2, b - 1);
        const askMax = pick([0, 1]) === 1, v = askMax ? 2 * a * b : 2 * b * c;
        const face = askMax ? `${a}×${b}` : `${b}×${c}`;
        return card('立体图形', `把一个长 ${a} 厘米、宽 ${b} 厘米、高 ${c} 厘米的长方体切成两个完全一样的长方体，表面积${askMax ? '最多' : '最少'}增加多少平方厘米？`,
          '切一刀会多出两个完全一样的面。要让增加最多（少），该沿哪个面切？',
          `沿平行于${askMax ? '最大面' : '最小面'}（${face}）的方向切，多出 2 个面，增加 2×${face}=${v} 平方厘米。`,
          v, [2 * a * c, 2 * b * c, a * b, v * 2, v + a, v - a], ' 平方厘米');
      }
      const side = pick([3, 4, 5, 6]), kind = pick(['两面', '一面', '没有']), cut = side - 2;
      const v = kind === '两面' ? 12 * cut : kind === '一面' ? 6 * cut * cut : cut * cut * cut;
      const what = kind === '没有' ? '没有涂色' : `${kind}涂色`;
      const hint = '先去掉表面一层。两面涂色在棱上，一面涂色在面上，没涂色的藏在里面。';
      const prompt = `把棱长 ${side} 厘米的正方体表面涂上颜色，再切成棱长 1 厘米的小正方体。${what}的小正方体有多少个？`;
      if (kind === '两面') return card('立体图形', prompt, hint,
        `每条棱上除去两端的 2 个，剩 ${cut} 个；12 条棱共 12×${cut}=${v} 个。`,
        v, [12 * cut + 12, 6 * cut * cut, cut * cut * cut, 8, 12 * cut - 12], ' 个');
      if (kind === '一面') return card('立体图形', prompt, hint,
        `每个面去掉四周一圈，剩 ${cut}×${cut} 个；6 个面共 6×${cut}×${cut}=${v} 个。`,
        v, [cut * cut * cut, 12 * cut, 6 * cut, v + 6, v * 2, 8], ' 个');
      return card('立体图形', prompt, hint,
        `去掉表面一层，里面是棱长 ${cut} 厘米的正方体，共 ${cut}×${cut}×${cut}=${v} 个。`,
        v, [6 * cut * cut, 12 * cut, cut * cut, v + cut, 8, v + 1], ' 个');
    }
  };

  // 一个关卡轮换四类题起步，新类型直接追加到对应学期的关卡池。奥数按初、中、高阶安排不同的策略和知识点。
  const levels = [
    ['等量代换 周期推理 移多补少 余数定位', '余数定位 逆向还原 极端情况 周期推理', '极端情况 逆向还原 等量代换 移多补少'],
    ['间隔计数 移多补少 逆向还原 数位统计', '终点判断 余数定位 数位统计 间隔计数 和倍差倍', '数位统计 终点判断 极端情况 逆向还原'],
    ['分类枚举 余数定位 终点判断 周期推理 和差问题 找规律', '方阵分层 数位统计 分类枚举 间隔计数 和差问题 握手排队 排队顺序 真假话', '方阵分层 分类枚举 逆向还原 极端情况 和倍差倍 年龄问题 日历推算'],
    ['盈亏比较 间隔计数 方阵分层 分类枚举 年龄问题 数线段 数长方形 网格图形', '行程比较 终点判断 盈亏比较 数位统计 竖式谜 钟面角度 数角 数正方形', '统筹安排 盈亏比较 行程比较 极端情况 相遇追及 幻方'],
    ['平均数还原 假设替换 三角形边界 盈亏比较 竖式谜 巧算', '三角形边界 分类枚举 统筹安排 行程比较 鸡兔同笼 握手排队 数阵图', '假设替换 平均数还原 逆向还原 统筹安排 鸡兔同笼 相遇追及 最值问题'],
    ['小数区间 平均数还原 假设替换 共边建模 植树问题', '共边建模 水量守恒 盈亏比较 三角形边界 植树问题', '水量守恒 小数区间 统筹安排 行程比较 植树问题'],
    ['公倍数筛选 分数筛选 共边建模 极端情况 找次品', '空间分类 三角形边界 公倍数筛选 方阵分层 找次品', '分数筛选 空间分类 公倍数筛选 统筹安排 最值问题'],
    ['分数倒推 比例变化 分数筛选 水量守恒', '百分数基准 比例变化 小数区间 空间分类 浓度配比', '比例变化 分数倒推 百分数基准 公倍数筛选 浓度配比'],
    ['比例尺面积 排水体积 比例变化 百分数基准', '工程进度 排水体积 分数倒推 极端情况 浓度配比', '工程进度 比例尺面积 排水体积 百分数基准'],
    ['必胜策略 极端情况 逆向还原 周期推理 年龄问题 植树问题 握手排队 数线段 数角 数长方形 数正方形 幻方 找规律 网格图形 数三角形 一笔画', '路径计数 盈亏比较 假设替换 统筹安排 相遇追及 最值问题 数阵图 巧算 排队顺序 真假话 列表推理 乘法原理 整除特征', '消长平衡 容斥计数 工程进度 分数倒推 浓度配比 奇偶分析 行程变式 阴影面积 质数约数 利润折扣 立体图形']
  ];

  function topics(chapter,stage) {
    return levels[chapter][stage].split(' ');
  }

  function generate(chapter,stage,seed=0,difficulty=1,skill,opts) {
    const pool=topics(chapter,stage);
    // 指定题型若命中 forms 就直接出该类型，错步诊断等池外题型也能按需生成；未命中仍按原规则轮换。
    const type=skill&&forms[skill] ? skill : pool[seed%pool.length];
    const rng=random((seed ^ ((chapter+1)*10007) ^ ((stage+1)*70001) ^ (difficulty*132721)) >>> 0);
    const {topic,prompt,hint,explanation,key,wrong,unit,figure,...extra}=forms[type]({...rng,d:difficulty,...(opts&&opts.kinds?{kinds:opts.kinds}:{})});
    const correct=clean(key)+unit;
    const distractors=[];
    for (const value of wrong) {
      if (typeof value==='number' && value<=0) continue;
      const label=clean(value)+unit;
      if (label!==correct && !distractors.includes(label)) distractors.push(label);
    }
    // 部分常见误解偶尔会算出同一个数，用邻近的答案补足。
    for (let i=1;distractors.length<3;i++) {
      const label=clean(key+i)+unit;
      if (!distractors.includes(label)) distractors.push(label);
    }
    // 错步复核的四个选项固定按「第 1 步 → 第 2 步 → 第 3 步 → 没有错误」排列，低年级不用再换算乱序。
    const choices=type==='错步诊断'?['第 1 步','第 2 步','第 3 步','没有错误']:rng.shuffle([correct,...rng.shuffle(distractors.slice(0,5)).slice(0,3)]);
    const question={topic,prompt,choices,answer:choices.indexOf(correct),explanation,hint,skill:type,...extra};
    if (figure) question.figure=figure;
    return question;
  }

  window.GardenGenerator={generate,topics,renderFigure};
})();
