'use strict';

// Run with node tests/check.cjs. The game scripts only need a window object.
const assert = require('node:assert/strict');
global.window = {};
require('../src/engine.js');
require('../src/curriculum.js');
require('../src/icons.js');
require('../src/riddles.js');
require('../src/chests.js');

const { GardenMath: math, MATH_QUIZ: quiz, gIcon } = window;
const keys = ['2b', '3a', '3b', '4a', '4b', '5a', '5b', '6a', '6b', 'olympiad'];
assert.deepEqual(math.chapters.map(c => c.key), keys);
assert.deepEqual(Object.keys(quiz).sort(), [...keys].sort());

// Re-read the visible numbers using BigInt. Comparing cross-products avoids
// relying on the same parser, rounding or formatter that generated the goal.
function ratio(text) {
  assert.match(text, /^-?\d+(?:\.\d+|\/\d+|%)?$/);
  if (text.endsWith('%')) return [BigInt(text.slice(0, -1)), 100n];
  if (text.includes('/')) {
    const [n, d] = text.split('/').map(BigInt);
    assert(d > 0n);
    return [n, d];
  }
  const decimals = text.split('.')[1] || '';
  return [BigInt(text.replace('.', '')), 10n ** BigInt(decimals.length)];
}

function verifyLane(w, r, ids, label) {
  assert(ids.length === 1 || ids.length === 2, label);
  const { base, goal } = w.lanes[r];
  let [a, b] = ratio(base);
  for (const id of w.rule==='reverse' ? [...ids].reverse() : ids) {
    assert(Number.isInteger(id) && id >= 0 && id < w.cards.length, label);
    const { op, num } = w.cards[id];
    const [c, d] = ratio(num);
    switch (op) {
      case '+': [a, b] = [a * d + b * c, b * d]; break;
      case '−': [a, b] = [a * d - b * c, b * d]; break;
      case '×': [a, b] = [a * c, b * d]; break;
      case '÷': [a, b] = [a * d, b * c]; break;
      default: assert.fail(label + ' 非法运算符 ' + op);
    }
    assert.notEqual(b, 0n, label);
  }
  const [n, d] = ratio(goal);
  assert.equal(a * d, n * b, label);
  assert.equal(math.calculate(w, r, ids), goal, label);
  assert.equal(math.exact(w, r, ids), true, label);
}

let waves = 0, lockCases = 0;
for (const [ch, chapter] of math.chapters.entries()) {
  assert.equal(chapter.index, ch);
  assert.equal(chapter.levels.length, 3);
  for (const [stage, name] of chapter.levels.entries()) {
    for (const wave of [0,2]) {
      const w = math.makeWave(ch, stage, wave);
      const title = chapter.grade + ' ' + name + ' 第' + (wave + 1) + '波';
      assert.equal(w.lanes.length, 3, title);
      assert.equal(w.cards.length, 5, title);
      if(wave===2) assert.equal(w.rule,['link','swap','reverse'][stage]);
      const plan = math.arrangement(w);
      assert.ok(plan, title);
      if (w.rule==='swap') assert.deepEqual([...plan.goals].sort(),[...w.original].sort());
      if (w.rule==='link') {
        const [p,q]=ratio(w.total);
        const [a,b]=w.lanes.reduce(([n,d],l)=>{const [x,y]=ratio(l.goal);return [n*y+x*d,d*y];},[0n,1n]);
        assert.equal(a*q,b*p,title);
      }
      w.lanes.forEach((l,i)=>l.goal=plan.goals[i]);
      const standard = plan.solution;
      assert.equal(standard?.length, 3, title);
      // All eight subsets, including no locks and all lanes locked.
      for (let mask = 0; mask < 8; mask++) {
        const label = title + ' 锁定掩码 ' + mask;
        const locked = [0, 1, 2].map(i => Boolean(mask & (1 << i)));
        const layout = locked.map((fixed, r) => fixed ? standard[r].slice() : []);
        const solution = math.solve(w, layout, locked);
        assert.equal(solution?.length, 3, label);
        const used = solution.flat();
        assert.equal(new Set(used).size, used.length, label + ' 重复用牌');
        for (let r = 0; r < 3; r++) {
          if (locked[r]) assert.deepEqual(solution[r], standard[r], label);
          verifyLane(w, r, solution[r], label + ' 第' + (r + 1) + '路');
        }
        lockCases++;
      }
      waves++;
    }
  }
}

const cases = [
  ['0.1', ['+0.2'], '0.3', '0.1 + 0.2'],
  ['1/3', ['+1/6'], '1/2', '1/3 + 1/6'],
  ['3/4', ['÷1/2'], '3/2', '3/4 ÷ 1/2'],
  ['3.5', ['−0.5', '÷0.4'], '7.5', '(3.5 − 0.5) ÷ 0.4'],
  ['10', ['×80%', '×25%'], '2', '10 × 80% × 25%'],
  ['2', ['+3', '×2'], '10', '(2 + 3) × 2'],
  ['2', ['×2', '+3'], '7', '2 × 2 + 3'],
];
for (const [base, labels, goal, expression] of cases) {
  const cards = labels.map(s => ({ op: s[0], num: s.slice(1), val: ratio(s.slice(1)).map(Number) }));
  const lanes = [{ base, goal, value: ratio(base).map(Number) }];
  verifyLane({ lanes, cards, frac: goal.includes('/') }, 0, cards.map((_, i) => i), expression);
  assert.equal(math.expression(base, cards), expression);
}

const prompts = new Set();
for (const key of keys) {
  assert(quiz[key].length >= (key === 'olympiad' ? 10 : 6), key);
  const riddles=window.GARDEN_RIDDLES[key];
  assert.equal(riddles.length,key==='olympiad'?18:6);
  for(const r of riddles)assert.ok(r.hint.length>5 && !r.hint.includes(r.explanation));
  for (const { topic, prompt, choices, answer, explanation } of quiz[key].concat(riddles)) {
    assert(Array.isArray(choices) && choices.length === 4, prompt);
    for (const text of [topic, prompt, explanation, ...choices]) {
      assert(typeof text === 'string' && text.trim(), key + ' 题目字段缺失');
    }
    assert(!prompts.has(prompt), '重复题目 ' + prompt);
    prompts.add(prompt);
    assert.equal(new Set(choices.map(s => s.trim())).size, 4, prompt);
    assert(Number.isInteger(answer) && answer >= 0 && answer < 4, prompt);
  }
}

let boxes=0;
for(let c=0;c<10;c++)for(let stage=0;stage<3;stage++)for(let i=0;i<100;i++){
  const p=window.GardenChests.puzzle(c,stage,i);
  assert.equal(p.cases.length,p.gold===1?p.n:6);
  assert.equal(p.cases.filter(v=>v.count===p.solution.count).length,1);
  assert.equal(p.solution.truth.filter(Boolean).length,p.solution.count);
  if(i<10)for(const wave of [0,2])assert.ok(math.arrangement(math.makeWave(c,stage,wave,i)));
  boxes++;
}
console.log('通过 · %d 局宝箱唯一解 / 600 组冒险布阵',boxes);
const icons = 'map heart star sound mute help bulb reset bolt swords shield flag book crown close check sprout target drop mirror lantern'.split(' ');
for (const name of icons) assert.match(gIcon(name), /^<svg\b[^>]*>.*<(?:path|circle)\b.*<\/svg>$/s, name);
console.log('通过 · %d 章 / %d 波 / %d 组锁定组合 / %d 个算式 / %d 道题结构 / %d 个图标',
  keys.length, waves, lockCases, cases.length, prompts.size, icons.length);

