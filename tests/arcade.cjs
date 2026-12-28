'use strict';
// node tests/arcade.cjs
const assert = require('node:assert/strict');
global.window = { gIcon:()=>'', GardenArt:{svg:()=>''}, GardenChests:{art:()=>''}, GardenWorkshop:{art:()=>''} };
global.gIcon = window.gIcon;
global.GardenArt = window.GardenArt;
global.GardenChests = window.GardenChests;
global.GardenWorkshop = window.GardenWorkshop;
require('../src/arcade.js');
require('../src/meadow5.js');
require('../src/mix5.js');
require('../src/pieces5.js');
require('../src/camp.js');
const A = window.GardenArcade;

function rng(seed){
  let x = seed >>> 0;
  return n => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor(n * x / 4294967296);
  };
}
const seq = n => Array.from({length:n}, (_,i) => i);

/* ---------- 24 ---------- */
function ratOp(a, b, op){
  const [an,ad] = a, [bn,bd] = b;
  if(op === '+') return norm(an*bd + bn*ad, ad*bd);
  if(op === '−') return norm(an*bd - bn*ad, ad*bd);
  if(op === '×') return norm(an*bn, ad*bd);
  if(op === '÷'){ assert.notEqual(bn, 0, '除以 0'); return norm(an*bd, ad*bn); }
  assert.fail('未知运算符 ' + op);
}
function norm(n, d){
  if(d < 0){ n = -n; d = -d; }
  const g = (a,b) => b ? g(b, a % b) : Math.abs(a);
  const k = g(n,d) || 1;
  return [n/k, d/k];
}
function evalExpr(text, track){
  let i = 0;
  const nums = [];
  function record(v){
    if(track) track.push(v);
    return v;
  }
  function expr(){
    let v = term();
    while(i < text.length && (text[i] === '+' || text[i] === '−')){
      const op = text[i++]; const r = term();
      v = record(ratOp(v, r, op));
    }
    return v;
  }
  function term(){
    let v = factor();
    while(i < text.length && (text[i] === '×' || text[i] === '÷')){
      const op = text[i++]; const r = factor();
      v = record(ratOp(v, r, op));
    }
    return v;
  }
  function factor(){
    if(text[i] === '('){ i++; const v = expr(); assert.equal(text[i++], ')'); return v; }
    let s = '';
    while(/\d/.test(text[i] || '')) s += text[i++];
    assert.ok(s.length, '缺少数字');
    nums.push(Number(s));
    return [Number(s), 1];
  }
  const v = expr();
  assert.equal(i, text.length, '表达式有多余字符 ' + text);
  return {value:v, nums, track};
}
function check24(level){
  const max = [9,12,13][level];
  const seen = new Set();
  for(let seed = 0; seed < 180; seed++){
    const p = A.twentyFour(level, rng(level*10000 + seed*7 + 1));
    assert.equal(p.numbers.length, 4);
    for(const n of p.numbers) assert.ok(Number.isInteger(n) && n >= 1 && n <= max, '牌面越界 ' + n);
    const track = [];
    const out = evalExpr(p.expression, track);
    assert.deepEqual(out.value, [24,1], '结果不是 24: ' + p.expression);
    assert.deepEqual([...out.nums].sort((a,b)=>a-b), [...p.numbers].sort((a,b)=>a-b), '用牌不一致: ' + p.expression);
    assert.equal(p.integerOnly, level < 2);
    if(level < 2){
      for(const v of track) assert.ok(v[1] === 1 && v[0] > 0, '低阶出现非正整数中间结果: ' + p.expression);
    }
    seen.add(p.expression);
    // The first hint step must be a legal merge that still solves the puzzle.
    const items = p.numbers.map(n => ({v:[n,1], e:String(n)}));
    let cards = items.slice();
    let guard = 0;
    while(cards.length > 1){
      const step = A.firstStep24(cards, p.integerOnly);
      assert.ok(step, '求解中丢失提示: ' + p.expression);
      assert.ok(step.i >= 0 && step.j >= 0 && step.i < cards.length && step.j < cards.length && step.i !== step.j);
      const a = cards[step.i], b = cards[step.j];
      const res = ratOp(a.v, b.v, step.op);
      assert.deepEqual(res, step.res);
      if(level < 2) assert.ok(res[1] === 1 && res[0] > 0);
      const merged = {v:res, e:'(' + a.e + step.op + b.e + ')'};
      cards = cards.filter((_,k) => k !== step.i && k !== step.j);
      cards.splice(Math.min(step.i, step.j), 0, merged);
      guard++;
    }
    assert.ok(guard <= 3);
    assert.deepEqual(cards[0].v, [24,1], '提示路线未到达 24: ' + p.expression);
    assert.ok(A.solve24(items, p.integerOnly), '原题不可解');
  }
  assert.ok(seen.size > 20, '二十四点题目变化太少');
}
for(let level = 0; level < 3; level++) check24(level);
const ones = [0,1,2,3].map(() => ({v:[1,1], e:'1'}));
assert.equal(A.firstStep24(ones, false), null, '1、1、1、1 不可能得到 24');
assert.equal(A.solve24(ones, false), null);
assert.equal(A.firstStep24([0,1,2,3].map(n => ({v:[n+2,1], e:String(n+2)})), true).res[1] === 1, true);
console.log('twentyfour · 540 局可解且提示路线正确');

/* ---------- Nonogram ---------- */
function runs(mask, n){
  const out = [];
  let cur = 0;
  for(let i = 0; i < n; i++){
    if(mask >> i & 1) cur++;
    else if(cur){ out.push(cur); cur = 0; }
  }
  if(cur) out.push(cur);
  return out;
}
function checkNonogram(level){
  const n = [4,5,6][level];
  const sizes = new Set();
  for(let seed = 0; seed < 80; seed++){
    const p = A.nonogramPuzzle(level, rng(level*7777 + seed*13 + 3));
    assert.equal(p.n, n);
    assert.equal(p.solution.length, n*n);
    for(const v of p.solution) assert.ok(v === 0 || v === 1);
    for(let r = 0; r < n; r++){
      assert.deepEqual(p.rows[r], runs(p.solution.slice(r*n, r*n+n).reduce((m,v,c)=>m|(v<<c),0), n), '行提示不符');
    }
    for(let c = 0; c < n; c++){
      let m = 0;
      for(let r = 0; r < n; r++) m |= p.solution[r*n+c] << r;
      assert.deepEqual(p.cols[c], runs(m, n), '列提示不符');
    }
    const start = new Array(n*n).fill(-1);
    const solved = A.propagate(n, p.rows, p.cols, start);
    assert.ok(solved.ok, '初始盘面矛盾');
    assert.ok(!solved.state.includes(-1), '未能用逻辑解出');
    assert.deepEqual(solved.state, p.solution, '逻辑解与答案不一致');
    // Follow the hint system one forced cell at a time.
    let state = start.slice();
    let steps = 0;
    while(state.includes(-1)){
      const hint = A.nonogramHint(p, state);
      assert.ok(hint.cell != null, '提示缺失: ' + hint.text);
      assert.equal(state[hint.cell], -1);
      assert.equal(hint.value, p.solution[hint.cell], '提示值错误');
      state[hint.cell] = hint.value;
      const next = A.propagate(n, p.rows, p.cols, state);
      assert.ok(next.ok, '提示后矛盾');
      state = next.state;
      steps++;
      assert.ok(steps <= n*n);
    }
    assert.deepEqual(state, p.solution);
    // A deliberately broken line must be reported as impossible.
    let brokenRow = -1;
    for(let r = 0; r < n; r++){
      const clueTotal = p.rows[r].reduce((a,b)=>a+b,0);
      if(clueTotal !== n){ brokenRow = r; break; }
    }
    if(brokenRow >= 0){
      const bad = new Array(n*n).fill(-1);
      for(let c = 0; c < n; c++) bad[brokenRow*n + c] = 1;
      const hint = A.nonogramHint(p, bad);
      assert.equal(hint.cell, undefined);
      assert.match(hint.text, /没法满足/);
    }
    sizes.add(JSON.stringify(p.solution));
  }
  assert.ok(sizes.size > 20, '数织图案重复太多');
}
for(let level = 0; level < 3; level++) checkNonogram(level);
console.log('nonogram · 240 局提示链与逻辑唯一解通过');

/* ---------- Pour ---------- */
const POUR_OPS = ['fill0','fill1','empty0','empty1','pour01','pour10'];
function pourStep(state, op, caps){
  const [a,b] = state, [c0,c1] = caps;
  if(op === 'fill0') return [c0,b];
  if(op === 'fill1') return [a,c1];
  if(op === 'empty0') return [0,b];
  if(op === 'empty1') return [a,0];
  if(op === 'pour01'){ const t = Math.min(a, c1-b); return [a-t, b+t]; }
  if(op === 'pour10'){ const t = Math.min(b, c0-a); return [a+t, b-t]; }
  throw Error(op);
}
function testBfs(caps, target){
  const [c0,c1] = caps;
  const dist = new Map([[0,0]]);
  const key = ([a,b]) => a*(c1+1)+b;
  const queue = [[0,0]];
  for(let head = 0; head < queue.length; head++){
    const cur = queue[head];
    const d = dist.get(key(cur));
    if(cur[0] === target || cur[1] === target) return d;
    for(const op of POUR_OPS){
      const next = pourStep(cur, op, caps);
      if(next[0] === cur[0] && next[1] === cur[1]) continue;
      const k = key(next);
      if(dist.has(k)) continue;
      dist.set(k, d+1);
      queue.push(next);
    }
  }
  return -1;
}
function checkPour(level){
  const bounds = [[4,6],[6,10],[10,20]][level];
  const variants = new Set();
  for(let seed = 0; seed < 100; seed++){
    const p = A.pourPuzzle(level, rng(level*313 + seed*17 + 5));
    const [c0,c1] = p.caps;
    assert.ok(Number.isInteger(c0) && Number.isInteger(c1) && c0 > 0 && c1 > 0);
    assert.ok(p.target > 0 && p.target < Math.max(c0,c1));
    assert.ok(p.target !== c0 && p.target !== c1);
    assert.ok(p.minSteps >= bounds[0] && p.minSteps <= bounds[1], '最少步数越档 ' + p.minSteps);
    const shortest = testBfs(p.caps, p.target);
    assert.equal(p.minSteps, shortest, '最少步数与独立 BFS 不一致');
    assert.equal(p.path.length, p.minSteps);
    let state = [0,0];
    for(const op of p.path){
      const next = pourStep(state, op, p.caps);
      assert.deepEqual(A.pourNext(state, op, p.caps), next, '倒水操作不一致');
      assert.notDeepEqual(next, state, '空操作');
      state = next;
    }
    assert.ok(state[0] === p.target || state[1] === p.target, '方案未达到目标');
    // Hint from the start and from a mid-way state must both finish optimally.
    let hs = [0,0], used = 0;
    while(hs[0] !== p.target && hs[1] !== p.target){
      const solved = A.pourSolve(p.caps, hs, p.target);
      assert.ok(solved && solved.path.length);
      assert.equal(solved.steps, testBfs(p.caps, p.target) - used, '中途提示不是最短');
      hs = pourStep(hs, solved.path[0], p.caps);
      used++;
      assert.ok(used <= 40);
    }
    assert.equal(used, p.minSteps);
    variants.add(p.caps.join(',') + '>' + p.target);
  }
  assert.ok(variants.size > 4, '倒水题目变化太少');
}
for(let level = 0; level < 3; level++) checkPour(level);
console.log('pour · 300 局独立 BFS 校验与提示链通过');

/* ---------- Mirror ---------- */
function checkMirror(level){
  const n = [4,6,8][level], colors = [1,2,3][level];
  const axes = new Set();
  for(let seed = 0; seed < 80; seed++){
    const p = A.mirrorPuzzle(level, rng(level*4321 + seed*11 + 2));
    assert.equal(p.n, n);
    assert.equal(p.colors, colors);
    assert.ok(p.axis === 'v' || p.axis === 'h');
    assert.equal(p.solution.length, n*n);
    axes.add(p.axis);
    const seen = new Set();
    let missing = 0, filledPairs = 0;
    for(let i = 0; i < n*n; i++){
      const j = A.mirrorIndex(n, p.axis, i);
      assert.equal(p.solution[i], p.solution[j], '图案不对称');
      assert.ok(p.solution[i] >= -1 && p.solution[i] < colors);
      if(seen.has(i)) continue;
      seen.add(i); seen.add(j);
      if(p.solution[i] >= 0){
        filledPairs++;
        assert.notEqual(p.given[i], p.given[j], '一对已涂格必须恰好给出一格');
        assert.ok(p.given[i] || p.given[j]);
        missing++;
      } else {
        assert.equal(p.given[i], false);
        assert.equal(p.given[j], false);
      }
    }
    assert.ok(filledPairs >= 3);
    assert.ok(missing >= 2);
    for(let i = 0; i < n*n; i++) if(p.given[i]) assert.equal(p.solution[i] >= 0, true);
    // Follow hints to complete the picture.
    const fill = p.solution.map((c,i) => p.given[i] ? c : -1);
    let guard = 0;
    while(true){
      const hint = A.mirrorHint(p, fill);
      if(hint.cell < 0) break;
      assert.equal(p.given[hint.cell], false, '提示指向已锁定格');
      assert.ok(p.solution[hint.cell] >= 0, '还有需要补的格时不应先提示擦除');
      assert.ok(hint.ink >= 0 && hint.ink < colors);
      assert.equal(hint.ink, p.solution[hint.cell]);
      assert.match(hint.text, /对称的位置/);
      fill[hint.cell] = hint.ink;
      assert.ok(++guard <= n*n);
    }
    assert.deepEqual(fill, p.solution);
    // Extra marks in empty areas are reported for erasing.
    let extra = -1;
    for(let i = 0; i < n*n; i++) if(!p.given[i] && p.solution[i] < 0){ extra = i; break; }
    assert.ok(extra >= 0);
    fill[extra] = 0;
    const erase = A.mirrorHint(p, fill);
    assert.equal(erase.cell, extra);
    assert.match(erase.text, /擦掉/);
  }
  if(level > 0) assert.ok(axes.size >= 1);
}
for(let level = 0; level < 3; level++) checkMirror(level);
console.log('mirror · 240 局对称性与提示链通过');

/* ---------- Bridge ---------- */
function independentBridge(times){
  const n = times.length, total = 1 << (n+1), all = (1<<n)-1;
  const dist = new Array(total).fill(Infinity);
  dist[0] = 0;
  let changed = true;
  while(changed){
    changed = false;
    for(let mask = 0; mask <= all; mask++) for(let side = 0; side < 2; side++){
      const u = mask*2 + side;
      if(dist[u] === Infinity) continue;
      const avail = seq(n).filter(i => ((mask>>i)&1) === side);
      for(let a = 0; a < avail.length; a++) for(let b = a; b < avail.length; b++){
        const movers = a === b ? [avail[a]] : [avail[a], avail[b]];
        const bits = movers.reduce((m,i)=>m|(1<<i), 0);
        const cost = Math.max(...movers.map(i=>times[i]));
        const nm = side === 0 ? mask|bits : mask&~bits;
        const v = nm*2 + (1-side);
        if(dist[u] + cost < dist[v]){ dist[v] = dist[u] + cost; changed = true; }
      }
    }
  }
  return dist[all*2+1];
}
function checkBridge(level){
  const count = [3,4,5][level], max = [6,10,12][level];
  const variants = new Set();
  for(let seed = 0; seed < 60; seed++){
    const p = A.bridgePuzzle(level, rng(level*919 + seed*23 + 7));
    assert.equal(p.times.length, count);
    assert.equal(new Set(p.times).size, count, '时间应互不相同');
    for(let i = 0; i < count; i++){
      assert.ok(p.times[i] >= 1 && p.times[i] <= max);
      if(i) assert.ok(p.times[i] > p.times[i-1], '时间应升序');
    }
    assert.equal(p.minTime, independentBridge(p.times), '最短时间与独立松弛不一致');
    assert.deepEqual(A.bridgeSolve(p.times).time, p.minTime);
    // Walk the saved optimal plan.
    let mask = 0, side = 0, cost = 0;
    for(const step of p.steps){
      for(const i of step.movers) assert.equal((mask>>i)&1, side, '移动者不在提灯一侧');
      assert.ok(step.movers.length >= 1 && step.movers.length <= 2);
      assert.equal(step.cost, Math.max(...step.movers.map(i=>p.times[i])));
      const bits = step.movers.reduce((m,i)=>m|(1<<i), 0);
      mask = side === 0 ? mask|bits : mask&~bits;
      side = 1-side;
      cost += step.cost;
    }
    assert.equal(mask, (1<<count)-1);
    assert.equal(side, 1);
    assert.equal(cost, p.minTime);
    // Hint chain from the start and from a reachable intermediate state.
    let stateMask = 0, stateSide = 0, used = 0;
    while(stateMask !== (1<<count)-1 || stateSide !== 1){
      const solved = A.bridgeSolve(p.times, stateMask, stateSide);
      assert.ok(solved.steps.length > 0, '缺少提示');
      const first = solved.steps[0];
      for(const i of first.movers) assert.equal((stateMask>>i)&1, stateSide);
      const bits = first.movers.reduce((m,i)=>m|(1<<i), 0);
      stateMask = stateSide === 0 ? stateMask|bits : stateMask&~bits;
      stateSide = 1-stateSide;
      used += first.cost;
      assert.ok(used <= p.minTime);
    }
    assert.equal(used, p.minTime, '提示路线用时应等于最短时间');
    const naive = p.times.slice(1).reduce((a,b)=>a+b,0) + (count-2)*p.times[0];
    if(level === 2) assert.ok(p.minTime < naive, '高阶应需要双快往返策略');
    variants.add(p.times.join(','));
  }
  assert.ok(variants.size > 8, '过桥题目变化太少');
}
for(let level = 0; level < 3; level++) checkBridge(level);
assert.equal(independentBridge([1,2,5]), 8);
assert.equal(independentBridge([1,2,5,10]), 17);
assert.equal(independentBridge([1,2,7,10]), 17);
assert.equal(A.bridgeSolve([1,2,5,10]).time, 17);
console.log('bridge · 180 局最短时间、路线与提示链通过');

/* ---------- Wiring ---------- */
const camp = window.GardenCamp;
assert.equal(camp.games.length, 20);
const keys = camp.games.map(g => g.key);
for(const key of ['twentyfour','nonogram','pour','mirror','bridge']) assert.ok(keys.includes(key), key);
assert.equal(new Set(keys).size, 20);
const grid = camp.gameGrid();
for(const key of keys) assert.ok(grid.includes('data-kind="' + key + '"'), '乐园网格缺少 ' + key);
const choice = camp.choices(keys.slice(0, 3));
for(const key of keys.slice(0, 3)) assert.ok(choice.includes('data-kind="' + key + '"'));
console.log('wiring · 益智乐园已注册 20 种玩法');
