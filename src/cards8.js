// Card catalogue, saved loadout and the deterministic rules shared by all ten encounters.
(() => {
  'use strict';
  const card=(id,name,art,cost,type,effect,desc,apply)=>({id,name,art,cost,type,effect,desc,apply});
  const cards=[
    card('sprout','萌芽拳','bud',1,'attack','攻击 +3','当前攻击加 3。',p=>p.add(3)),
    card('twins','双生术','mushroom',2,'magic','攻击 ×2','当前攻击翻倍。先加攻击再翻倍，伤害更高。',p=>p.times(2)),
    card('leaf','叶盾','cactus',1,'guard','护盾 +6','获得 6 点护盾，抵挡本回合的反击。',p=>p.shield+=6),
    card('arrow','莓果箭','berry',2,'attack','攻击 +5','当前攻击加 5。',p=>p.add(5)),
    card('thorns','荆棘','cactus',1,'guard','攻击+2 护盾+2','攻击和护盾各加 2。',p=>{p.add(2);p.shield+=2;}),
    card('bloom','暖阳','sun',1,'heal','回复 5','先回复 5 点体力，再承受反击。',p=>p.heal+=5),
    card('flare','火花箭','berry',1,'attack','攻击 +4','当前攻击加 4。',p=>p.add(4)),
    card('trunk','树皮甲','cactus',1,'guard','护盾 +9','获得 9 点护盾，只在本回合有效。',p=>p.shield+=9),
    card('ram','盾击','cactus',2,'magic','攻击 +盾','把已有护盾值加到攻击上，保留护盾。',p=>p.add(p.shield)),
    card('nectar','花蜜刺','berry',1,'heal','攻+3 回+3','攻击加 3，并回复 3 点体力。',p=>{p.add(3);p.heal+=3;}),
    card('spring','月光泉','sun',1,'heal','补回一半','回复已损失体力的一半，单数向上取整。',(p,s)=>p.heal+=Math.ceil((s.maxHp-s.hp)/2)),
    card('ice','冰晶斩','mushroom',2,'attack','攻+5 盾+6','攻击加 5，获得 6 点护盾。',p=>{p.add(5);p.shield+=6;}),
    card('mirror','镜叶','bud',2,'guard','护盾 +攻','获得与当前攻击相等的护盾。先提高攻击再出牌。',p=>p.shield+=p.attack),
    card('comet','流星雨','mushroom',2,'magic','攻击 ×3','当前攻击变为原来的 3 倍。',p=>p.times(3)),
    card('pierce','穿云箭','berry',1,'attack','破盾 +4','攻击加 4，本回合无视全部敌盾。',p=>{p.add(4);p.pierce=true;}),
    card('wish','星愿','sun',2,'heal','攻盾回 +4','攻击、护盾、体力各加 4。',p=>{p.add(4);p.shield+=4;p.heal+=4;})
  ];
  cards.forEach((c,i)=>{
    c.chapter=i<6?-1:i-6;
    c.source=i<6?'初始':i===15?'奥-4':(i-5)+'-5';
  });
  const byId=Object.fromEntries(cards.map(c=>[c.id,c]));
  const fixed=cards.slice(0,3).map(c=>c.id);
  const initial=cards.slice(0,6).map(c=>c.id);
  const prize=chapter=>cards[chapter+6];
  function connect(record){
    const data=record.deck8||{};
    const owned=cards.filter(c=>c.chapter<0||Array.isArray(data.owned)&&data.owned.includes(c.id)).map(c=>c.id);
    const valid=id=>owned.includes(id)&&!fixed.includes(id);
    const previous=Array.isArray(data.slots)?data.slots:[];
    const slots=[...new Set([...previous,...initial].filter(valid))].slice(0,3);
    const runs=data.runs&&typeof data.runs==='object'&&!Array.isArray(data.runs)?data.runs:{};
    return record.deck8={owned,slots,runs};
  }
  function swap(deck,index,id){
    if(!Number.isInteger(index)||index<0||index>=3||!deck.owned.includes(id)||fixed.includes(id)||deck.slots.includes(id))return false;
    deck.slots[index]=id;return true;
  }
  function unlock(deck,chapter){
    const c=prize(chapter);
    if(!c||deck.owned.includes(c.id))return null;
    deck.owned.push(c.id);return c;
  }

  const blessings=[
    ['power','坚果拳','bud','每回合基础攻击 +1'],
    ['shell','荆棘衣','cactus','每回合护盾 +2'],
    ['rain','甘露','sun','每回合回复 2 点体力'],
    ['spark','先手箭','berry','每场首回合基础攻击 +4'],
    ['fruit','长命果','acorn','体力上限 +8，回复 8 点'],
    ['pulse','回声菇','mushroom','偶数回合能量 +1'],
    ['nova','星火','sun','每回合能量 +1'],
    ['blade','破晓弓','berry','每回合基础攻击 +2'],
    ['stone','岩石甲','cactus','每回合护盾 +4']
  ].map(([id,title,art,desc],i)=>({id,title,art,desc,rare:i>=6}));
  // The same seed produces the same forks, enemies, draft choices and card rotation.
  function random(seed){
    let x=seed>>>0;
    return n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(n*x/4294967296);};
  }
  const direct=[
    ['蓝角球','blue',21,[5,6,7],[0]],
    ['铁甲兽','plum',30,[6,9,7],[2,0,3]],
    ['潮汐兽','blue',40,[4,13,5],[3,0,1]],
    ['虹光怪','plum',50,[8,11,8],[1,3,2]],
    ['云堡王','boss',51,[4,13,4],[4,0,1]]
  ];
  function chart(tier,seed){
    const roll=random(seed),n=Math.floor(tier/2);
    const pair=(a,b)=>roll(2)?[a,b]:[b,a];
    const foe=(kind,step)=>{
      const elite=kind==='elite',boss=kind==='boss',heavy=!!roll(2);
      const title=boss?['雾林王','山岭王','花妖王','星河王','遗迹王'][n]:
        elite?(heavy?'巨角卫':'紫晶卫'):(heavy?'蓝角球':'紫毛团');
      const hp=(boss?32+n*5:13+n*2+step*3)+(elite?6:0)+roll(4);
      const atk=(boss?6:3)+n+Number(elite)*2+step%3;
      const armor=n>1?1:0;
      const values=[title,boss?'boss':heavy?'blue':'plum',hp,
        heavy?[atk+1,atk-1,atk+2]:[atk-1,atk+3,atk],
        heavy?[armor,armor+1,0]:[armor+1,0,armor]];
      return {kind,title,art:values[1],values,desc:'血量 '+hp+(boss?' · 最终战':elite?' · 稀有祝福':' · 普通祝福')};
    };
    const rest={kind:'rest',title:'林间泉',art:'sun',desc:'回复 '+(10+n)+' 点体力',heal:10+n};
    const treasure={kind:'treasure',title:'树洞宝箱',art:'acorn',desc:'额外选一个祝福'};
    return [pair(foe('battle',0),foe('elite',0)),pair(rest,treasure),pair(foe('elite',2),foe('battle',2)),[foe('boss',3)]];
  }
  function offers(s,rare){
    const roll=random(s.seed+191*(s.step+1));
    const pool=blessings.filter(b=>!s.boons.includes(b));
    const pick=group=>group.splice(roll(group.length),1)[0];
    const common=pool.filter(b=>!b.rare);
    const special=pool.filter(b=>b.rare);
    return [pick(common),pick(rare?special:common),pick(common)];
  }
  const has=(s,id)=>Number(s.boons.some(b=>b.id===id));
  function enter(s,values){
    const [foeName,foe,hp,hits,armor]=values;
    return {...s,phase:'duel',foeName,foe,enemyHp:hp,maxEnemyHp:hp,hits,armor,turn:1};
  }
  function create(tier,seed,slots){
    const grove=tier%2===1,hp=grove?32:24;
    const s={tier,seed,slots:slots.slice(),phase:'map',picks:[],boons:[],hp,maxHp:hp,step:0,
      route:grove?chart(tier,seed):null,rounds:0};
    if(grove)return s;
    return enter(s,direct[tier/2]);
  }
  function path(s,index){
    const node=s.route?.[s.step]?.[index];
    if(s.phase!=='map'||!node)return;
    const t={...s,picks:s.picks.concat(index)};
    if(node.kind==='treasure')return {...t,phase:'offer',offer:offers(t,false)};
    if(node.kind==='rest')return {...t,hp:Math.min(t.maxHp,t.hp+node.heal),step:t.step+1};
    return enter(t,node.values);
  }
  function bless(s,index){
    const item=s.offer?.[index];
    if(s.phase!=='offer'||!item)return;
    const gain=item.id==='fruit'?8:0;
    return {...s,phase:'map',step:s.step+1,offer:null,boons:s.boons.concat(item),maxHp:s.maxHp+gain,hp:s.hp+gain};
  }
  function hand(s){
    const first=(s.seed+s.step+s.turn-1)%3;
    return [...fixed,s.slots[first],s.slots[(first+1)%3]].map(id=>byId[id]);
  }
  function stats(s){
    const i=s.turn-1;
    const energy=3+has(s,'nova')+Number(s.turn%2===0)*(has(s,'pulse')+Number(s.tier===6))
      +Number(s.tier===8&&s.armor[i%s.armor.length]===4);
    return {energy,armor:s.armor[i%s.armor.length],intent:s.hits[i%s.hits.length]+Math.max(0,s.turn-5)*2};
  }
  function preview(s,selected){
    const {intent,armor}=stats(s);
    const base=3+has(s,'power')+2*has(s,'blade')+4*has(s,'spark')*Number(s.turn===1);
    const p={attack:base,shield:2*has(s,'shell')+4*has(s,'stone'),heal:2*has(s,'rain'),spent:0,
      formula:String(base),pierce:false,
      add(n){this.attack+=n;this.formula+=' + '+n;},
      times(n){this.attack*=n;this.formula=(this.formula.includes('+')?'('+this.formula+')':this.formula)+' × '+n;}};
    for(const id of selected){
      const card=byId[id];
      card.apply(p,s);p.spent+=card.cost;
    }
    const damage=Math.max(0,p.attack-(p.pierce?0:armor));
    const heal=Math.min(p.heal,s.maxHp-s.hp);
    const incoming=damage>=s.enemyHp?0:Math.max(0,intent-p.shield);
    return {attack:p.attack,formula:p.formula,damage,heal,shield:p.shield,spent:p.spent,incoming,pierce:p.pierce};
  }
  function fire(s,selected){
    if(s.phase!=='duel'||new Set(selected).size!==selected.length)return;
    const available=hand(s);
    if(!selected.every(id=>available.some(c=>c.id===id)))return;
    const hit=preview(s,selected);
    if(hit.spent>stats(s).energy)return;
    const hp=Math.max(0,s.hp+hit.heal-hit.incoming);
    const t={...s,hp,rounds:s.rounds+1,enemyHp:Math.max(0,s.enemyHp-hit.damage)};
    if(!hp)return {...t,phase:'lost'};
    if(t.enemyHp)return {...t,turn:s.turn+1};
    if(!s.route||s.step===3)return {...t,phase:'won'};
    return {...t,phase:'offer',offer:offers(s,s.route[s.step][s.picks[s.step]].kind==='elite')};
  }
  // Keep the best remaining health for each possible damage value this turn.
  // Dominated choices cannot improve the next turn, whose hand is deterministic.
  function options(s){
    const available=hand(s),energy=stats(s).energy,best=new Map();
    function walk(ids,remaining){
      const hit=preview(s,ids);
      const hp=s.hp+hit.heal-hit.incoming;
      const damage=Math.min(hit.damage,s.enemyHp);
      if(hp>0&&(!best.has(damage)||hp>best.get(damage).hp))best.set(damage,{hp,damage,ids});
      for(const c of available)if(c.cost<=remaining&&!ids.includes(c.id))walk(ids.concat(c.id),remaining-c.cost);
    }
    walk([],energy);
    let highest=0;
    return [...best.values()].sort((a,b)=>b.damage-a.damage).filter(move=>{
      if(move.hp<=highest)return false;
      highest=move.hp;return true;
    });
  }
  // Search turns until the earliest safe win. Prefer more health for the next room.
  function recommend(s){
    let states=[{s}];
    for(let count=0;count<12&&states.length;count++){
      const next=new Map();
      for(const node of states)for(const move of options(node.s)){
        const left=node.s.enemyHp-move.damage;
        const prev=next.get(left);
        if(!prev||prev.s.hp<move.hp)next.set(left,{first:node.first||move.ids,s:{...node.s,enemyHp:left,hp:move.hp,turn:node.s.turn+1}});
      }
      if(next.has(0))return next.get(0).first;
      let highest=0;
      states=[...next.values()].sort((a,b)=>a.s.enemyHp-b.s.enemyHp).filter(n=>{
        if(n.s.hp<=highest)return false;
        highest=n.s.hp;return true;
      });
    }
    return null;
  }
  window.GardenCards={cards,byId,connect,swap,prize,unlock,create,path,bless,hand,stats,preview,fire,recommend};
})();
