'use strict';

// Run with node tests/strategy.cjs. Check all physical plays, including
// answers the grade-aware hint solver might not suggest to the player.
const assert = require('node:assert/strict');
global.window = {};
require('../src/engine.js');
const math = window.GardenMath;
const intro = math.strategyWave(0,0,0);
assert.deepEqual(intro.lanes.map(l=>[l.base,l.goal]),[['2','1'],['3','6'],['5','12']]);
assert.deepEqual(intro.cards.map(c=>c.label),['+2','+3','×2','+5','÷2']);
assert.deepEqual(intro.strategies,[[[4],[1],[2,0]],[[4],[2],[0,3]]]);
assert.deepEqual(math.makeWave(0,0,0).lanes.map(l=>l.goal),['5','6','7']);

function rewards(w,plan) {
  let shields=Number(plan.flat().length===3), coins=0;
  for(const ids of plan) if(ids.length===2){
    if(ids.some(id=>'×÷'.includes(w.cards[id].op)))shields++;
    else coins+=3;
  }
  return [shields,coins];
}

function verify(w,plan,title){
  assert.equal(plan.length,3,title);
  const used=plan.flat();
  assert.equal(new Set(used).size,used.length,title);
  for(const [r,ids] of plan.entries()){
    assert.ok(ids.length===1||ids.length===2,title);
    assert.ok(ids.every(i=>Number.isInteger(i)&&i>=0&&i<w.cards.length),title);
    assert.ok(math.exact(w,r,ids),title);
  }
}

const plays=[];
for(let i=0;i<5;i++){
  plays.push([i]);
  for(let j=0;j<5;j++)if(j!==i)plays.push([i,j]);
}
function checkAllRewards(w,title){
  const options=w.lanes.map((_,r)=>plays.filter(ids=>math.exact(w,r,ids)));
  const results=new Set();
  for(const upper of options[0])for(const middle of options[1])for(const lower of options[2]){
    const plan=[upper,middle,lower],used=plan.flat();
    if(new Set(used).size!==used.length)continue;
    results.add(rewards(w,plan).join('/'));
  }
  assert.deepEqual(results,new Set(['1/0','0/3']),title);
}

let waves=0,locks=0,genMs=0;
const seeds=[...Array.from({length:100},(_,i)=>i),16777237,0xffffffff];
for(let ch=0;ch<10;ch++)for(let stage=0;stage<3;stage++){
  const boards=new Set();
  for(const seed of seeds){
    const title=[ch,stage,seed].join('/');
    const start=performance.now();
    const w=math.strategyWave(ch,stage,seed);
    genMs+=performance.now()-start;
    assert.deepEqual(w,math.strategyWave(ch,stage,seed),title);
    assert.deepEqual([w.ch,w.stage,w.wave,w.rule,w.fog],[ch,stage,0,'normal',false],title);
    assert.equal(w.lanes.length,3,title);
    assert.equal(new Set(w.lanes.map(l=>l.goal)).size,3,title);
    assert.ok(w.lanes.every(l=>l.goal!==l.base&&l.goal.length<=6),title);
    assert.equal(w.cards.length,5,title);
    assert.deepEqual(new Set(w.cards.map(c=>c.art)),new Set(Object.keys(math.names)),title);
    assert.ok(w.cards.every(c=>!c.reserve&&c.val[0]>0&&c.label.length<=6),title);
    assert.equal(new Set(w.cards.map(c=>c.label)).size,5,title);
    assert.equal(w.strategies.length,2,title);
    assert.deepEqual(w.strategies.map(p=>rewards(w,p)),[[1,0],[0,3]],title);
    const additive=ch===4||ch===6;
    assert.equal(w.cards.every(c=>'+−'.includes(c.op)),additive,title);
    assert.equal(w.strategies[0].flat().length,additive?3:4,title);
    verify(w,math.arrangement(w).solution,title);
    assert.ok(math.fusions(w).length>0,'双卡解应支持太阳花合成 '+title);
    checkAllRewards(w,title);
    for(const plan of w.strategies){
      verify(w,plan,title);
      // The solver preserves either correct strategy and can continue after
      // an imperfect attack, with any subset of correct lanes locked.
      assert.deepEqual(math.solve(w,plan),plan,title);
      if(seed<10)for(let mask=0;mask<8;mask++){
        const locked=plan.map((_,i)=>Boolean(mask&(1<<i)));
        const partial=plan.map((ids,i)=>locked[i]?ids:[]);
        const solution=math.arrangement(w,partial,locked).solution;
        verify(w,solution,title);
        locked.forEach((fixed,i)=>{if(fixed)assert.deepEqual(solution[i],plan[i],title);});
        locks++;
      }
    }
    // Changing only card positions or lane ordering is not a new puzzle.
    boards.add(JSON.stringify([w.lanes.map(l=>[l.base,l.goal]).sort(),w.cards.map(c=>c.label).sort()]));
    if(seed<10){
      const plan=w.strategies[0].map(ids=>ids.slice());
      const first=w.cards[plan[0][0]];
      math.reserve(w,first.label,first.art);
      plan[0][0]=5;
      verify(w,math.solve(w,plan,[true,false,false]),title);
    }
    waves++;
  }
  assert.ok(boards.size>=95,'重复布阵过多 '+ch+'/'+stage);
}
console.log('通过 · %d 组多解布阵 / %d 组锁定组合 / 平均生成 %s ms',waves,locks,(genMs/waves).toFixed(3));
