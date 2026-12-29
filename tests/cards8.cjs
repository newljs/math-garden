// node tests/cards8.cjs — exercise the production rules and hint planner without a browser.
'use strict';
const assert=require('node:assert/strict');
global.window=global;
global.Harbor={};
require('../src/cards8.js');
require('../src/journey8.js');
const C=GardenCards,J=GardenJourney;
const initial=C.connect({}).slots;
const ids=items=>items.map(item=>item.id);
const seeds=[0,1,2,3,42,1357,4444,5000,0xffffffff,0xfffffffe];

// Six starter cards, three fixed slots and ten single-use chapter rewards.
const deck=C.connect({});
assert.deepEqual(deck.owned,['sprout','twins','leaf','arrow','thorns','bloom']);
assert.deepEqual(initial,['arrow','thorns','bloom']);
assert.equal(C.swap(deck,0,'flare'),false);
for(let tier=0;tier<10;tier++){
  const prize=C.unlock(deck,tier);
  assert.equal(prize,C.prize(tier));
  assert.equal(prize.chapter,tier);
  assert.equal(C.unlock(deck,tier),null);
}
assert.equal(deck.owned.length,16);
assert.deepEqual(deck.owned,ids(C.cards));
assert.equal(C.unlock(deck,10),null);
assert.equal(C.swap(deck,0,'flare'),true);
for(const [index,id] of [[-1,'ice'],[3,'ice'],[1.5,'ice'],[1,'sprout'],[2,'flare'],[0,'missing']]){
  assert.equal(C.swap(deck,index,id),false);
}
assert.deepEqual(C.connect({deck8:deck}).slots,['flare','thorns','bloom']);
const repaired=C.connect({deck8:{owned:['ram','ram','missing'],slots:['leaf','ram','ram','ice'],runs:[]}});
assert.deepEqual(repaired.slots,['ram','arrow','thorns']);
assert.deepEqual(repaired.runs,{});
assert.equal(repaired.owned.length,7);

// A turn can be replayed or undone. Bad moves must not mutate the prior position.
const first=C.create(0,0,initial);
const original=JSON.stringify(first);
assert.deepEqual(ids(C.hand(first)),['sprout','twins','leaf','arrow','thorns']);
const combo=['sprout','twins'];
assert.deepEqual(C.preview(first,combo),{
  attack:12,formula:'(3 + 3) × 2',damage:12,heal:0,shield:0,spent:3,incoming:5,pierce:false
});
assert.equal(C.preview(first,['twins','sprout']).attack,9);
for(const illegal of [['sprout','sprout'],['twins','arrow'],['bloom'],['missing']]){
  assert.equal(C.fire(first,illegal),undefined);
}
const next=C.fire(first,combo);
assert.deepEqual([next.turn,next.rounds,next.hp,next.enemyHp],[2,1,19,9]);
assert.deepEqual(ids(C.hand(next)),['sprout','twins','leaf','thorns','bloom']);
assert.equal(C.preview(next,combo).incoming,0);
const won=C.fire(next,combo);
assert.deepEqual([won.phase,won.hp,won.enemyHp],['won',19,0]);
assert.equal(C.fire(won,[]),undefined);
assert.equal(JSON.stringify(first),original);
const defended=C.fire(first,['leaf']);
assert.equal(defended.hp,first.maxHp);
assert.equal(C.preview(defended,[]).shield,0);
assert.equal(C.fire(defended,[]).hp,defended.hp-6);
assert.equal(C.fire({...first,hp:1},[]).phase,'lost');
assert.equal(C.recommend({...first,hp:1,hits:[99]}),null);
assert.equal(C.fire({...next,hp:2},['bloom']).hp,1,'heal before taking damage');
assert.equal(C.fire({...next,hp:23},['bloom']).hp,18,'healing cannot exceed maximum health');
assert.equal(C.stats({...first,turn:6}).intent,C.stats({...first,turn:3}).intent+2);
assert.equal(C.stats(C.create(6,0,initial)).energy,3);
assert.equal(C.stats({...C.create(6,0,initial),turn:2}).energy,4);

// Cards that depend on the attack or shield read their values at the moment of play.
const guarded=C.create(8,0,['ram','mirror','pierce']);
assert.deepEqual(C.stats(guarded),{energy:4,armor:4,intent:4});
assert.equal(C.preview(guarded,[]).damage,0);
assert.equal(C.preview(guarded,['leaf','ram']).damage,5);
assert.equal(C.preview(guarded,['ram','leaf']).damage,0);
assert.equal(C.preview(guarded,['sprout','mirror']).shield,6);
assert.equal(C.preview(guarded,['mirror','sprout']).shield,3);
const pierce=C.create(8,0,['pierce','spring','wish']);
assert.equal(C.preview(pierce,['pierce']).damage,7);
assert.equal(C.preview({...pierce,hp:15},['spring']).heal,5);
assert.equal(C.stats(C.fire(pierce,['pierce'])).energy,3);

// Check both branches of each fork, including drafts the default guide skips.
function choose(s,kind){
  const i=s.route[s.step].findIndex(n=>n.kind===kind);
  assert.notEqual(i,-1,kind);
  return C.path(s,i);
}
function finishRoom(s){
  return C.fire({...s,enemyHp:1},combo);
}
function checkOffer(s,rare){
  assert.equal(s.phase,'offer');
  assert.equal(s.offer.length,3);
  assert.equal(s.offer.filter(b=>b.rare).length,rare?1:0);
  assert.equal(new Set(ids([...s.offer,...s.boons])).size,3+s.boons.length);
}
const drafts={},routes=new Set();
for(const seed of seeds){
  const map=C.create(1,seed,initial);
  assert.deepEqual(map,C.create(1,seed,initial));
  routes.add(JSON.stringify(map.route));
  assert.equal(C.path(map,2),undefined);
  assert.equal(C.fire(map,[]),undefined);
  assert.equal(C.bless(map,0),undefined);
  for(const kind of ['battle','elite']){
    const offer=finishRoom(choose(map,kind));
    assert.deepEqual(offer,finishRoom(choose(map,kind)));
    checkOffer(offer,kind==='elite');
    assert.equal(C.bless(offer,3),undefined);
    offer.offer.forEach((boon,i)=>{
      const picked=C.bless(offer,i);
      drafts[boon.id]=boon;
      assert.deepEqual(ids(picked.boons),[boon.id]);
      assert.equal(picked.step,1);
      const bonus=boon.id==='fruit'?8:0;
      assert.deepEqual([picked.hp,picked.maxHp],[offer.hp+bonus,offer.maxHp+bonus]);
    });
    const fork=C.bless(offer,0);
    assert.equal(choose({...fork,hp:1},'rest').hp,11);
    assert.equal(choose(fork,'rest').hp,fork.maxHp);
    const treasure=choose(fork,'treasure');
    checkOffer(treasure,false);
    const third=C.bless(treasure,1);
    const elite=finishRoom(choose(third,'elite'));
    checkOffer(elite,true);
    const boss=choose(C.bless(elite,2),'boss');
    assert.equal(boss.boons.length,3);
    assert.equal(finishRoom(boss).phase,'won');
  }
}
assert.ok(routes.size>1);
const buffed={...first,hp:10,boons:[drafts.spark,drafts.blade,drafts.power]};
assert.equal(C.preview(buffed,[]).attack,10);
assert.equal(C.preview({...buffed,turn:2},[]).attack,6);
assert.equal(C.fire({...buffed,boons:[drafts.shell,drafts.stone,drafts.rain]},[]).hp,12);
const charged={...first,boons:[drafts.nova,drafts.pulse]};
assert.equal(C.stats(charged).energy,4);
assert.equal(C.stats({...charged,turn:2}).energy,5);

// Check a saved run replays with its original deck even after a loadout change.
const saved=C.connect({});
const open=seed=>J.open({step:{kind:'duel',tier:0},aid:3,paid:1},saved,()=>{},seed);
const run=open(0).data;
run.actions.push(['fire',combo]);
run.selected=['leaf'];
run.save();
C.unlock(saved,0);
C.swap(saved,0,'flare');
const resumed=open(1);
assert.equal(resumed.resumed,true);
assert.deepEqual(resumed.data.state,next);
assert.deepEqual(resumed.data.history,[first]);
assert.deepEqual(resumed.data.selected,['leaf']);
saved.runs[0].actions.push(['fire',['leaf','leaf']]);
assert.equal(open(2).resumed,false);

// Play every move suggested by the same guide the campaign uses. Report the
// exact deck, seed and stage on failure so the run can be reproduced.
function play(tier,seed,slots){
  let s=C.create(tier,seed,slots);
  const label='tier '+tier+', seed '+seed+', slots '+slots.join(',');
  for(let i=0;i<50&&s.phase!=='won';i++){
    const plan=J.suggest(s);
    assert.ok(plan,label+', no plan at step '+s.step+', turn '+s.turn);
    if(s.phase==='duel'){
      const hit=C.preview(s,plan);
      assert.ok(hit.spent<=C.stats(s).energy,label);
      const next=C.fire(s,plan);
      assert.ok(next,label);
      assert.equal(next.hp,s.hp+hit.heal-hit.incoming,label);
      assert.equal(next.enemyHp,Math.max(0,s.enemyHp-hit.damage),label);
      s=next;
    }else{
      const kind=s.phase==='map'?'path':'bless';
      assert.equal(plan[0],kind,label);
      s=C[kind](s,plan[1]);
    }
    assert.ok(s&&s.hp>0&&s.hp<=s.maxHp,label);
  }
  assert.equal(s.phase,'won',label);
}
let wins=0;
for(const slots of [initial,['flare','trunk','ram'],['mirror','pierce','comet'],['ice','nectar','wish'],['spring','bloom','trunk']]){
  for(const seed of seeds)for(let tier=0;tier<10;tier++){
    play(tier,seed,slots);
    wins++;
  }
}
console.log('Card rules, deck, journey and replay passed. Guided wins:',wins);
