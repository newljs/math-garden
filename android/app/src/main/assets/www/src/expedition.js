// The chart and the offers are determined by the voyage seed. A save contains
// only JSON data, including the branch already entered and any pending choice.
(() => {
  'use strict';
  const permanent = [
    ['copy','随行幼苗','每次布阵多一张随机复制牌','bud'],
    ['armor','仙掌甲','每次布阵开场多一面护盾','cactus'],
    ['harvest','丰收节','双加减连击奖励变为 6 金币','sun'],
    ['guide','星光灯','每次首领战驱散迷雾或解除换位、隐藏','berry'],
    ['bounty','金橡果','战斗和谜案无失误多得 5 金币','acorn'],
    ['heal','回春菇','每次击败首领恢复一颗心','mushroom']
  ];
  const supplies = [
    ['purse','沉船宝藏','立刻领取 15 金币','acorn'],
    ['shield','应急护盾','立刻补满三面护盾','cactus'],
    ['fruit','生命果','立刻回满爱心','berry'],
    ['gift','花园礼物','五种植物各获得 1 点经验','sun'],
    ['double','双倍赏金','下一站的基础金币翻倍','bud']
  ];
  const perk = ([key,title,desc,art]) => ({key,title,desc,art});
  const has = (run,key) => !!run?.boons.some(b=>b.key===key);
  function random(n){
    let x=n>>>0;
    return limit=>{
      x=(Math.imul(1664525,x)+1013904223)>>>0;
      return Math.floor((x/4294967296)*limit);
    };
  }
  function route(run) {
    const roll=random(run.seed + Math.imul(run.island,7919));
    const pair=(a,b)=>roll(2)?[a,b]:[b,a];
    const node=(kind,title,desc,art,gold,stage=roll(3))=>({
      kind,title,desc,art,gold,stage,seed:1+roll(999999)
    });
    // In addition-only chapters, reversing the two cards is immaterial.
    const rules=[0,1,2].slice(0,[4,6].includes(run.ch)?2:3);
    const boss=rules.splice(roll(rules.length),1)[0], elite=rules[roll(rules.length)];
    const rulesText=['连心','移形','逆风'];
    const cache=12+roll(10);
    const chart=[
      pair(node('battle','双解花田','选护盾或金币，找齐两解还有奖','bud',8),
        node('puzzle','森林谜案','解一道思维题，首答正确得盾','mushroom',7)),
      pair(node('chest','沉船寻宝','打开宝箱，收下金币','acorn',cache),
        node('rest','泉水营地','恢复一颗心，获得一面盾','house',3)),
      pair(node('elite',rulesText[elite]+'精英','首领规则，每次失误受两次伤害','blue',18,elite),
        node('battle','丰收山坡','多解布阵，连击可得奖励','sun',9)),
      [node('boss',rulesText[boss]+'首领',['推算隐藏目标，启航下一岛','交换目标数字，启航下一岛','先右后左计算，启航下一岛'][boss],'boss',24,boss)]
    ];
    // The harbour and the safer path to the boss also vary between islands.
    // Leave at least one multi-solution battle available on every chart.
    if(roll(2))chart[1][chart[1].findIndex(n=>n.kind==='rest')]=
      node('nursery','海角苗圃','选一株植物，给它 2 点经验','berry',4);
    if(run.island>1&&roll(2))chart[2][chart[2].findIndex(n=>n.kind==='battle')]=
      node('puzzle','山洞谜案','解一道思维题，首答正确得盾','mushroom',9);
    return chart;
  }
  function create(ch,seed,shield=false) {
    const run={ch,seed,island:1,step:0,clears:0,hearts:3,shields:Number(shield),
      coins:0,boons:[],picks:[],active:null,offer:null,double:false};
    run.route=route(run);
    return run;
  }
  function offers(run) {
    const roll=random(run.seed+run.clears*27811);
    const left=permanent.map(perk).filter(b=>!has(run,b.key));
    const available=supplies.map(perk).filter(b=>
      (b.key!=='fruit'||run.hearts<3)&&(b.key!=='shield'||run.shields<3));
    const choices=[];
    while(choices.length<3) {
      const pool=left.length && choices.length<2?left:available;
      choices.push(pool.splice(roll(pool.length),1)[0]);
    }
    return choices;
  }
  function enter(run,index) {
    const node=run.route[run.step][index];
    if(run.offer || run.active || !node || !run.hearts)return false;
    run.active={...node,index};
    return true;
  }
  function reward(run,n){
    run.coins+=n;
    return n;
  }
  function complete(run,extra=0,flawless=true) {
    const node=run.active;
    if(!node || !run.hearts)return 0;
    const battle=!['rest','chest','nursery'].includes(node.kind);
    const bonus=battle&&flawless&&has(run,'bounty')?5:0;
    const gold=node.gold*(run.double?2:1)+extra+bonus;
    run.double=false;
    if(node.kind==='rest'||node.kind==='boss'&&has(run,'heal'))run.hearts=Math.min(3,run.hearts+1);
    if(node.kind==='rest'||node.kind==='puzzle'&&flawless)run.shields++;
    run.shields=Math.min(3,run.shields);
    run.picks.push(node.index);
    run.active=null;
    run.clears++;
    run.step++;
    if(run.step===4){
      run.island++;
      run.step=0;
      run.picks=[];
      run.route=route(run);
    }else if(run.step===1||run.step===3)run.offer=offers(run);
    return reward(run,gold);
  }
  function choose(run,index) {
    const choice=run.offer?.[index];
    if(!choice)return;
    run.offer=null;
    switch(choice.key){
      case 'purse': reward(run,15);break;
      case 'shield':run.shields=3;break;
      case 'fruit':run.hearts=3;break;
      case 'double':run.double=true;break;
      case 'gift':break; // applied to the player's shared plant collection
      default:run.boons.push(choice);
    }
    return choice;
  }
  function board(run){
    const {kind,stage,seed}=run.active;
    const w=kind==='battle'?GardenMath.strategyWave(run.ch,stage,seed):GardenMath.makeWave(run.ch,stage,2,seed);
    if(kind==='boss'&&has(run,'guide'))GardenMath.scout(w);
    if(has(run,'copy')){
      const card=w.cards[seed%5];
      GardenMath.reserve(w,card.label,card.art);
    }
    return w;
  }
  window.GardenExpedition={create,enter,complete,choose,board,has};
})();
