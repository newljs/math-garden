'use strict';

// Run with node tests/voyage.cjs. Simulate the browser's JSON save boundary.
const assert = require('node:assert/strict');
global.window = {};
require('../src/generator.js');
global.GardenGenerator = window.GardenGenerator;
require('../src/progress.js');
require('../src/engine.js');
const {GardenProgress, GardenMath: math} = window;
const copy = value => JSON.parse(JSON.stringify(value));

function session(initial = {}) {
  const record = copy(initial);
  let stored = JSON.stringify(record);
  const game = GardenProgress.connect(record, () => { stored = JSON.stringify(record); });
  return {record, game, saved: () => JSON.parse(stored)};
}

// A pre-voyage record must keep its old stars, preferences and puzzle cursors.
const legacy = {
  stars: {'0-0': 3, '9-1': 2}, tries: {'0-0': 7}, growth: {bud:11,berry:4},
  sound:false, last:[9,1], puzzles:{'2b':3}
};
{
  const {record, game, saved} = session(legacy);
  const {data} = game;
  assert.equal(data, record.voyage);
  assert.equal(data.coins, 15);
  assert.deepEqual(data.owned, ['house','bud']);
  assert.equal(data.pet, 'bud');
  assert.equal(data.petXP, 0);
  assert.ok(Number.isInteger(data.serial) && data.serial >= 0);
  assert.equal(game.spend('tree', 16), false);
  assert.equal(game.spend('bud', 2), false);
  assert.equal(data.coins, 15);
  assert.equal(game.gold(5), 5);
  assert.equal(saved().voyage.coins, 20);
  assert.equal(game.spend('tree',20), true);
  assert.equal(game.spend('tree',0), false);
  assert.deepEqual(saved().voyage.owned, ['house','bud','tree']);
  assert.equal(saved().voyage.coins, 0);
  game.mini('trail',0);
  game.mini('trail',2);
  game.mini('scale',0);
  game.battle(true,false);
  game.battle(false,true);
  game.battle(true,true);
  assert.deepEqual(data.mini, {trail:{clears:2,perfect:1},scale:{clears:1,perfect:1}});
  assert.equal(data.petXP, 3);
  assert.deepEqual([data.fights,data.hits,data.guided], [3,2,2]);
  const {voyage, ...unchanged} = saved();
  assert.deepEqual(unchanged, legacy);
  assert.deepEqual(voyage, data);
  assert.deepEqual(session(saved()).game.data, data);
  assert.deepEqual(session().game.data.owned, ['house','bud']);
}

// A generated question advances only its stage's sequence. Reloading must
// neither repeat a consumed seed nor skip one. Targeted practice still saves.
{
  const {game, saved} = session();
  game.data.serial = 2048;
  const expected = (c,s,seed,d,skill) => ({
    ...GardenGenerator.generate(c,s,seed,d,skill), generated:true,
    chapter:c, stage:s, difficulty:d
  });
  assert.deepEqual(game.create(0,0), expected(0,0,2048,0));
  assert.deepEqual(game.create(0,1), expected(0,1,2048,0));
  assert.deepEqual(game.create(9,2), expected(9,2,2048,0));
  const resumed = session(saved());
  const skill = GardenGenerator.topics(0,0)[3];
  assert.deepEqual(resumed.game.create(0,0,skill), expected(0,0,2049,0,skill));
  assert.deepEqual(resumed.saved().voyage.played, {'0-0':2,'0-1':1,'9-2':1});
  assert.equal(resumed.game.data.rounds, 0);
}

// Free practice cycles through the whole semester, even across a reload.
// The separate Olympiad chapter must keep the selected difficulty tier.
for(let c=0;c<10;c++){
  const {game,saved}=session({voyage:{coins:47,serial:20}});
  assert.equal(game.data.coins,47);
  const stages=c===9?[1]:[0,1,2];
  const skills=new Set(stages.flatMap(s=>GardenGenerator.topics(c,s)));
  const first=game.practice(c,1);
  const resumed=session(saved()).game;
  const group=[first,...Array.from({length:skills.size-1},()=>resumed.practice(c,1))];
  assert.deepEqual(new Set(group.map(q=>q.skill)),skills);
  for(const q of group){
    assert.ok(stages.includes(q.stage));
    assert.ok(GardenGenerator.topics(c,q.stage).includes(q.skill));
  }
  assert.equal(resumed.data.rounds,0);
}

{
  const {game}=session({voyage:{serial:143}});
  const q=game.create(0,0);
  game.firstTry(q,0,0,false,false);
  game.data.played['0-0']=0;
  const fresh=game.create(0,0,q.skill);
  assert.notEqual(fresh.prompt,q.prompt);
  assert.equal(fresh.skill,q.skill);
}

// Hints count as assisted answers. One prompt occupies at most one slot,
// stays on the review list after assisted success, and clears independently.
{
  const {game, saved} = session();
  const q = game.create(6,1);
  const attempt = (ok,hinted) => game.firstTry(q,6,1,ok,hinted);
  attempt(false,false);
  attempt(false,true);
  assert.deepEqual(saved().voyage.errors, [q]);
  attempt(true,true);
  assert.deepEqual(saved().voyage.errors, [q]);
  assert.equal(game.data.trained, 0);
  const resumed = session(saved());
  const review = resumed.game.data.errors[0];
  resumed.game.firstTry(review,review.chapter,review.stage,true,false);
  resumed.game.firstTry(q,6,1,true,false);
  const log = resumed.saved().voyage;
  assert.deepEqual(log.errors, []);
  assert.deepEqual([log.trained,log.rounds,log.independent,log.hints], [1,5,2,2]);
  assert.deepEqual(log.skills['6-'+q.skill], {skill:q.skill,c:6,n:5,ok:3,hint:2,independent:2});
}

// The review buffer is bounded, newest first. Static riddles have no skill,
// so both their old topic and the chapter must survive the save round trip.
{
  const {game, saved} = session();
  const q = i => ({topic:'宝箱',prompt:'宝箱 '+i,choices:['甲','乙','丙','丁'],answer:i%4});
  for (let i=0; i<43; i++) game.firstTry(q(i),2,1,false,false);
  game.firstTry(q(12),2,1,false,true);
  game.firstTry(q(99),3,2,true,true);
  const log = saved().voyage;
  assert.equal(log.errors.length, 40);
  assert.deepEqual(log.errors[0], {...q(12),chapter:2,stage:1});
  assert.equal(log.errors[1].prompt, q(42).prompt);
  assert.equal(log.errors.at(-1).prompt, q(3).prompt);
  assert.equal(new Set(log.errors.map(r=>r.prompt)).size, 40);
  assert.equal(log.skills['2-宝箱'].n, 44);
  assert.equal(log.skills['3-宝箱'].n, 1);
}

// Only the last five independent outcomes in this chapter inform difficulty.
{
  const {game, saved} = session();
  const q = game.create(4,0);
  const history = [game.difficulty(4)];
  for (const outcome of ['win','win','win','miss','hint','win','win','hint','win','win']) {
    game.firstTry(q,4,0,outcome!=='miss',outcome==='hint');
    history.push(game.difficulty(4));
    assert.equal(game.difficulty(5), 0);
    assert.equal(game.create(4,1).difficulty, history.at(-1));
  }
  // 新记录不足两题时从热身档开始，之后才按最近五题升降。
  assert.deepEqual(history, [0,0,1,2,1,0,1,2,1,1,2]);
  const restored = session(saved()).game;
  assert.deepEqual(restored.data.recent[4], [true,true,false,true,true]);
  assert.equal(restored.difficulty(4), 2);
  assert.equal(restored.difficulty(5), 0);
}

function verifyPlan(w, plan, label) {
  assert.ok(plan, label);
  const physical = w.lanes.map(l => l.goal);
  assert.deepEqual([...plan.goals].sort(), [...physical].sort(), label);
  if (w.rule!=='swap') assert.deepEqual(plan.goals, physical, label);
  assert.equal(plan.solution.length, 3, label);
  const used = plan.solution.flat();
  assert.equal(new Set(used).size,used.length,label);
  for (const [r,ids] of plan.solution.entries()) {
    assert.ok(ids.length===1 || ids.length===2,label);
    assert.ok(ids.every(id=>Number.isInteger(id) && id>=0 && id<w.cards.length),label);
    assert.equal(math.calculate(w,r,ids),plan.goals[r],label);
  }
}

// Force a real sixth card into a joint solution, not just any optional
// increase in hand size. The other two rows must remain solvable without it.
function verifyReplacement(w, plan, row, label) {
  const layout = [[],[],[]];
  const locked = [false,false,false];
  layout[row] = [5];
  locked[row] = true;
  const view = {...w, lanes:w.lanes.map((l,i)=>({...l,goal:plan.goals[i]}))};
  const solution = math.solve(view,layout,locked);
  assert.ok(solution,label);
  assert.deepEqual(solution[row],[5],label);
  verifyPlan(view,{solution,goals:plan.goals},label);
}

let waves=0, reserves=0, fusions=0, stacked=0;
const inverse = {'+':'−','−':'+','×':'÷','÷':'×'};
const inverted = new Set();
const wildLabels = new Set();
const fusionChapters = new Set();
const bossRules = new Set();
for (const chapter of math.chapters) for (let stage=0;stage<3;stage++) {
  for (let wave=0;wave<3;wave++) for (const replay of [0,1,2,3,4,5,9,16,23,41,101,999]) {
    const w = math.makeWave(chapter.index,stage,wave,replay);
    const label = [chapter.key,stage,wave,replay].join('/');
    const untouched = copy(w);
    const plan = math.arrangement(w);
    verifyPlan(w,plan,label);
    const options = math.fusions(w);
    assert.deepEqual(w,untouched,label);
    assert.deepEqual(options.map(o=>o.r),plan.solution.flatMap((ids,i)=>ids.length===2?[i]:[]),label);

    // A copy of a used card guarantees one legal solution employing the
    // reserve, even in waves without pairs available for fusion.
    const spare = copy(w);
    const original = plan.solution[0][0];
    math.reserve(spare,w.cards[original].label,'bud');
    assert.equal(spare.cards.length,6,label);
    assert.deepEqual(spare.cards.slice(0,5),w.cards,label);
    assert.deepEqual(spare.cards[5],{...w.cards[original],art:'bud',reserve:true},label);
    assert.deepEqual(math.fusions(spare),options,label);
    const replacement=copy(plan);
    replacement.solution[0][0]=5;
    verifyPlan(spare,replacement,label);
    verifyPlan(spare,math.arrangement(spare),label);
    reserves++;

    // Reverse every original operator, including fractions and percentages.
    // For reverse bosses place the inverse first so it evaluates second.
    for (const [i,card] of w.cards.entries()) {
      const inverseHand={...w,cards:w.cards.slice()};
      const op=inverse[card.op];
      assert.ok(op,label);
      math.reserve(inverseHand,op+card.num,card.art);
      inverted.add(card.op);
      const order=w.rule==='reverse'?[5,i]:[i,5];
      assert.equal(math.calculate(inverseHand,0,order),w.lanes[0].base,label);
      verifyPlan(inverseHand,math.arrangement(inverseHand),label);
      reserves++;
    }
    // Cover both signs and the endpoints of the wild-card picker.
    const wild={...w,cards:w.cards.slice()};
    const wildLabel=(replay%2 ? '+' : '−')+(1+(replay+stage*3+wave)%9);
    wildLabels.add(wildLabel);
    math.reserve(wild,wildLabel,'berry');
    assert.equal(wild.cards[5].label,wildLabel,label);
    verifyPlan(wild,math.arrangement(wild),label);
    reserves++;

    for (const op of options) {
      const fusion = copy(w);
      const row = op.r;
      const ids = plan.solution[row].slice();
      if (w.rule==='reverse') ids.reverse();
      assert.equal(op.formula,math.expression(w.lanes[row].base,ids.map(i=>w.cards[i])),label);
      assert.match(op.label,/^[+−]\d+(?:\.\d+|\/\d+)?$/,label);
      math.reserve(fusion,op.label,'sun');
      assert.equal(math.calculate(fusion,row,[5]),plan.goals[row],label);
      verifyReplacement(fusion,plan,row,label);
      verifyPlan(fusion,math.arrangement(fusion),label);
      // A fusion reward does not consume the player's reinforcement skill.
      // Demonstrate a valid board using both extra cards simultaneously.
      const other=(row+1)%3;
      const twin=w.cards[plan.solution[other][0]];
      math.reserve(fusion,twin.label,twin.art);
      assert.equal(fusion.cards.length,7,label);
      const both=copy(plan);
      both.solution[row]=[5];
      both.solution[other][0]=6;
      verifyPlan(fusion,both,label);
      verifyPlan(fusion,math.arrangement(fusion),label);
      assert.deepEqual(math.fusions(fusion),options,label);
      stacked++;
      fusionChapters.add(chapter.index);
      fusions++;
    }

    // Scouting restores swapped targets, uncovers links, and lifts reverse
    // fog without disabling reverse arithmetic. It never consumes a card.
    if (wave===2) bossRules.add(w.rule);
    const hand = copy(spare.cards);
    math.scout(spare);
    assert.equal(spare.scouted,true,label);
    assert.equal(spare.rule,w.rule==='reverse'?'reverse':'normal',label);
    assert.equal(spare.fog,false,label);
    assert.deepEqual(spare.cards,hand,label);
    assert.deepEqual(spare.lanes.map(l=>l.goal),w.original || w.lanes.map(l=>l.goal),label);
    verifyPlan(spare,math.arrangement(spare),label);
    const once = copy(spare);
    math.scout(spare);
    assert.deepEqual(spare,once,label);
    const basic = {...spare,cards:spare.cards.slice(0,5)};
    const scouted = math.arrangement(basic);
    verifyPlan(basic,scouted,label);
    for (const op of math.fusions(basic)) {
      const after = copy(basic);
      math.reserve(after,op.label,'sun');
      verifyReplacement(after,scouted,op.r,label);
    }
    waves++;
  }
}
assert.equal(fusionChapters.size,math.chapters.length);
assert.deepEqual(bossRules,new Set(['link','swap','reverse']));
assert.deepEqual(inverted,new Set(Object.keys(inverse)));
assert.equal(wildLabels.size,18);
console.log('Progress, migration, review and adaptive difficulty passed.');
console.log('Verified %d scouted waves, %d reserve hands, %d fusions and %d seven-card hands.',waves,reserves,fusions,stacked);
