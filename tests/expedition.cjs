'use strict';

// Run with node tests/expedition.cjs. JSON round trips represent a relaunch.
const assert=require('node:assert/strict');
global.window={};
require('../src/engine.js');
const math=global.GardenMath=window.GardenMath;
require('../src/tactics.js');
require('../src/expedition.js');
const {GardenExpedition:sea,GardenTactics:play}=window;
const copy=value=>JSON.parse(JSON.stringify(value));
const rows=[0,1,2],empty=[[],[],[]],free=[false,false,false];
const permanent=['copy','armor','harvest','guide','bounty','heal'];
const consumables=['purse','shield','fruit','gift','double'];
const seen=new Set(),rules=new Set(),scouted=new Set();
let stations=0,boards=0,choices=0;

function verify(w,plan){
  const {goals,solution}=plan;
  assert.deepEqual([...goals].sort(),w.lanes.map(l=>l.goal).sort());
  if(w.rule!=='swap')assert.deepEqual(goals,w.lanes.map(l=>l.goal));
  assert.equal(solution.length,3);
  const used=solution.flat();
  assert.equal(new Set(used).size,used.length);
  solution.forEach((ids,r)=>{
    assert.ok(ids.length===1||ids.length===2);
    assert.equal(math.calculate(w,r,ids),goals[r]);
  });
}

function checkBoard(run){
  const {kind,stage,seed}=run.active;
  const before=copy(run),w=sea.board(run);
  assert.deepEqual(run,before);
  assert.deepEqual(sea.board(copy(run)),w);
  assert.equal(w.ch,run.ch);
  assert.equal(w.stage,stage);
  const mirror=sea.has(run,'copy');
  assert.equal(w.cards.length,mirror?6:5);
  if(mirror)assert.deepEqual(w.cards[5],{...w.cards[seed%5],reserve:true});
  verify(w,play.plan(w,empty,free));
  const base=w.cards.slice(0,5);
  assert.deepEqual(play.options(w,'mirror').map(c=>c.label),base.map(c=>c.label));
  const opposite={'+':'−','−':'+','×':'÷','÷':'×'};
  assert.deepEqual(play.options(w,'reverse').map(c=>c.label),base.map(c=>opposite[c.op]+c.num));
  assert.deepEqual(play.options(w,'sun'),math.fusions(w).map(item=>({...item,art:'sun'})));
  if(kind==='battle'){
    assert.equal(w.rule,'normal');
    assert.equal(play.discover(w,empty),undefined);
    const price=sea.has(run,'harvest')?6:3;
    const order=seed%2?[0,1]:[1,0];
    for(const [step,aim] of order.entries()){
      w.aim=aim;
      const plan=play.plan(w,empty,free),layout=w.strategies[aim];
      verify(w,plan);
      assert.deepEqual(plan.solution,layout);
      assert.deepEqual(play.bonus(w,layout,rows,price),{
        gold:aim===1?price:0,shield:aim===0&&!play.efficient(w,layout)?1:0
      });
      const expected={armor:aim===0,gold:aim===1,both:step===1};
      assert.deepEqual(play.discover(w,layout),expected);
      assert.deepEqual(play.discover(w,layout),expected);
    }
    assert.deepEqual(w.found,[true,true]);
  }else{
    const rule=['link','swap','reverse'][stage];
    const guided=kind==='boss'&&sea.has(run,'guide');
    (guided?scouted:rules).add(rule);
    assert.equal(!!w.scouted,guided);
    assert.equal(w.fog,rule==='reverse'&&!guided);
    assert.equal(w.rule,guided&&rule!=='reverse'?'normal':rule);
    assert.equal(play.discover(w,empty),undefined);
  }
  boards++;
}

// Try every pending choice on a separate save and retain one for the voyage.
function pickBoon(saved){
  assert.equal(saved.offer.length,3);
  assert.equal(new Set(saved.offer.map(p=>p.key)).size,3);
  const pending=copy(saved);
  assert.equal(sea.enter(pending,0),false);
  assert.equal(sea.choose(pending,3),undefined);
  assert.deepEqual(pending,saved);
  const outcomes=saved.offer.map((option,i)=>{
    const run=copy(saved),key=option.key;
    assert.equal(sea.has(run,key),false);
    if(key==='fruit')assert.ok(run.hearts<3);
    if(key==='shield')assert.ok(run.shields<3);
    assert.deepEqual(sea.choose(run,i),option);
    assert.equal(run.offer,null);
    assert.equal(run.coins,saved.coins+(key==='purse'?15:0));
    assert.equal(run.double,key==='double');
    assert.equal(run.hearts,key==='fruit'?3:saved.hearts);
    assert.equal(run.shields,key==='shield'?3:saved.shields);
    // The gift acts on the shared collection outside the voyage state.
    assert.deepEqual(run.boons,permanent.includes(key)?[...saved.boons,option]:saved.boons);
    const paid=copy(run);
    assert.equal(sea.choose(run,i),undefined);
    assert.deepEqual(run,paid);
    choices++;
    seen.add(key);
    return paid;
  });
  const next=saved.offer.findIndex(item=>permanent.includes(item.key));
  if(saved.boons.length<permanent.length)assert.ok(next>=0);
  return outcomes[next>=0?next:(saved.clears+saved.seed)%3];
}

function visit(saved,i,flawless){
  const run=copy(saved);
  assert.equal(sea.enter(run,i),true);
  const node=run.active;
  assert.deepEqual(node,{...saved.route[saved.step][i],index:i});
  const entered=copy(run);
  assert.equal(sea.enter(run,0),false);
  assert.deepEqual(run,entered);
  const {kind}=node;
  const fighting=['battle','boss','elite'].includes(kind);
  if(fighting)checkBoard(run);
  const extra=fighting?3:0;
  const bounty=(fighting||kind==='puzzle')&&flawless&&sea.has(run,'bounty');
  const amount=node.gold*(saved.double?2:1)+extra+(bounty?5:0);
  assert.equal(sea.complete(run,extra,flawless),amount);
  assert.equal(sea.complete(entered,extra,flawless),amount);
  assert.deepEqual(run,entered);
  assert.equal(run.coins,saved.coins+amount);
  assert.equal(run.double,false);
  const heal=kind==='rest'||kind==='boss'&&sea.has(run,'heal');
  const shield=kind==='rest'||kind==='puzzle'&&flawless;
  assert.equal(run.hearts,Math.min(3,saved.hearts+Number(heal)));
  assert.equal(run.shields,Math.min(3,saved.shields+Number(shield)));
  assert.equal(run.active,null);
  assert.equal(run.clears,saved.clears+1);
  assert.equal(run.step,(saved.step+1)%4);
  assert.equal(run.island,saved.island+Number(kind==='boss'));
  assert.deepEqual(run.picks,kind==='boss'?[]:[...saved.picks,i]);
  if(kind==='boss')assert.notDeepEqual(run.route,saved.route);
  else assert.deepEqual(run.route,saved.route);
  assert.equal(sea.complete(run,extra,flawless),0);
  assert.deepEqual(run,entered);
  stations++;
  if([1,3].includes(run.step))return pickBoon(copy(run));
  assert.equal(run.offer,null);
  return copy(run);
}

for(let ch=0;ch<10;ch++)for(const seed of [0,937,0xffffffff]){
  let run=sea.create(ch,seed,seed!==0);
  assert.deepEqual(run,sea.create(ch,seed,seed!==0));
  assert.notDeepEqual(run.route,sea.create(ch,seed+1).route);
  assert.deepEqual([run.hearts,run.shields,run.coins,run.clears],[3,Number(seed!==0),0,0]);
  for(let island=1;island<=8;island++){
    assert.equal(run.island,island);
    const types=run.route.map(fork=>fork.map(n=>n.kind).sort().join('+'));
    assert.equal(types[0],'battle+puzzle');
    assert.ok(['chest+rest','chest+nursery'].includes(types[1]));
    assert.ok(['battle+elite','elite+puzzle'].includes(types[2]));
    assert.equal(types[3],'boss');
    const elite=run.route[2].find(n=>n.kind==='elite'),boss=run.route[3][0];
    assert.notEqual(elite.stage,boss.stage);
    if(ch===4||ch===6)assert.ok(elite.stage!==2&&boss.stage!==2);
    // Alternate depleted and full inventories to exercise supply filtering.
    if(island%2===0){run.hearts=2;run.shields=0;}
    for(let step=0;step<4;step++){
      assert.equal(run.step,step);
      const fork=run.route[step];
      assert.equal(sea.enter(run,fork.length),false);
      const branches=fork.map((_,i)=>visit(run,i,(island+ch+i)%2===0));
      run=branches[(seed+island+step)%branches.length];
    }
    assert.equal(run.clears,island*4);
    if(island>=3)assert.equal(run.boons.length,permanent.length);
  }
}
assert.deepEqual(seen,new Set([...permanent,...consumables]));
assert.deepEqual(rules,new Set(['link','swap','reverse']));
assert.deepEqual(scouted,rules);

for(let hearts=0;hearts<=3;hearts++)for(let shields=0;shields<=3;shields++){
  for(const amount of [1,2,5]){
    const hit=play.hurt(hearts,shields,amount);
    assert.equal(hit.hearts,Math.max(0,hearts-Math.max(0,amount-shields)));
    assert.equal(hit.shields,Math.max(0,shields-amount));
    assert.equal(hit.absorbed,shields-hit.shields);
    if(amount===1)assert.deepEqual(play.hurt(hearts,shields),hit);
  }
}
{
  const run=sea.create(0,0);
  run.hearts=0;
  assert.equal(sea.enter(run,0),false);
  run.hearts=1;
  assert.ok(sea.enter(run,0));
  run.hearts=play.hurt(1,1,2).hearts;
  const dead=copy(run);
  assert.equal(sea.complete(run,30),0);
  assert.deepEqual(run,dead);
}

// A reinforcement can give both combo types without discovering both base
// solutions. Repeating the same discovery must not fill the other slot.
{
  const w=math.strategyWave(0,0,0);
  math.reserve(w,'−2','berry');
  const mixed=[[4],[3,5],[2,0]];
  verify(w,{goals:w.lanes.map(l=>l.goal),solution:mixed});
  assert.deepEqual(play.bonus(w,mixed,[1],6),{gold:6,shield:0});
  assert.deepEqual(play.bonus(w,mixed,[2],6),{gold:0,shield:1});
  assert.deepEqual(play.discover(w,mixed),{armor:true,gold:true,both:false});
  assert.deepEqual(w.found,[false,false]);
  play.discover(w,w.strategies[0]);
  assert.equal(play.discover(w,mixed).both,false);
  const resumed=copy(w);
  assert.equal(play.discover(resumed,resumed.strategies[1]).both,true);
  // Honor locked lanes even if the desired reward is no longer attainable.
  w.aim=1;
  const locked=[false,true,false],partial=[[],[1],[]];
  assert.equal(play.available(w,partial,locked,1),false);
  const fallback=play.plan(w,partial,locked);
  assert.deepEqual(fallback.solution[1],[1]);
  verify(w,fallback);
  const swapped=[[],[],[3,0]],last=[false,false,true];
  assert.equal(play.available(w,swapped,last,1),true);
  assert.deepEqual(play.plan(w,swapped,last).solution[2],[3,0]);
}
{
  const w=math.strategyWave(6,1,0);
  const layout=copy(w.strategies[0]);
  assert.equal(play.efficient(w,layout),true);
  const first=w.cards[layout[0][0]];
  math.reserve(w,first.label,first.art);
  layout[0][0]=5;
  assert.equal(play.efficient(w,layout),false);
  assert.equal(play.efficient(math.makeWave(0,0,0),[[1],[2],[0]]),false);
}
console.log('通过 · %d 站路线 / %d 场布阵 / %d 次强化选择 / 存档、生命、双解与奖励',stations,boards,choices);
