(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const {chapters, names, makeWave, calculate, exact, solve, expression, inOrder} = window.GardenMath;
  const T=GardenTactics, E=GardenExpedition, plants=GardenEvolution;
  const Q=GardenQuest;
  let mission=null,mapClassic=false;
  const art = name => plants.art(record,name);
  const icon = name => '<i class="icon">'+gIcon(name)+'</i>';
  const figureHtml = q => q && q.figure ? GardenGenerator.renderFigure(q.figure) : '';
  const stepsHtml = q => q && Array.isArray(q.steps) ? '<ol class="q-steps">'+q.steps.map(s=>'<li>'+s+'</li>').join('')+'</ol>' : '';
  const store = 'orchard-defense-v1';
  let record={stars:{}, tries:{}, growth:{}, sound:true};
  try { Object.assign(record, JSON.parse(localStorage.getItem(store)||'{}')); } catch {}
  function save(){try{localStorage.setItem(store, JSON.stringify(record));}catch{}}
  const C=GardenCards,deck=C.connect(record);
  const passport=GardenPassport.connect(record,save);
  const progress=GardenProgress.connect(record,save), log=progress.data;
  const park=GardenPark.connect(log);
  let zone=-1,freeSpec={};
  let adventureMisses=0,soloMisses=0,perk='',usedSkill='',usedHint=false,guard=0,lessonHint=false;
  let earnings=0,chain=0,relayScore=[0,0];
  let event=null,comboRows;
  let sea=false, suspended, preview, captainPick=false;
  const voyage=()=>record.expedition;
  const price=()=>event?.kind==='harvest'||(sea&&E.has(voyage(),'harvest'))?6:3;
  const encounters=[
    {title:'双生花开',note:'开局额外复制一张植物卡。',kind:'copy'},
    {title:'护盾雨',note:'开局获得两面护盾。',kind:'rain'},
    {title:'丰收节',note:'双加减连击的金币翻倍。',kind:'harvest'}
  ];
  const score=n=>{progress.gold(n);$('#purse').innerHTML=GardenCamp.coin()+log.coins;};
  const range = n => Array.from({length:n},(_,i)=>i);
  const wait = ms => new Promise(res=>setTimeout(res,ms));
  const fields = ['上路','中路','下路'];
  const stageKey = (c,s)=> c+'-'+s;
  const tag = (c,s) => (c===9?'奥':c+1)+'-'+(s+1);
  const allStars = c => Q.route[c].reduce((sum,_,i)=>sum+(record.stars[stageKey(c,i)]||0),0);
  // Practice and the older minigames still use three sets per semester.
  const practiceStage=()=>Math.min(st,chapters[ch].levels.length-1);
  let ch,st,wv,w,hearts,shields,misses,right,layout,locked,selected,focusRow,busy,openPanel,viewed,problem,answered,practice,problemIndex;
  let ctx, promotions;
  let surface='battle', started=false, side='', replay=0, swapFrom=-1, origin='map';
  let quizList=[],quizGrade='',quizMode='',firstHint=false,freeKind='';
  const pageTitle=()=>sea?'第 '+voyage().island+' 岛 · '+voyage().active.title:tag(ch,st)+'  '+(mission?.level.title||chapters[ch].levels[st]);
  const miniInfo=kind=>GardenCamp.games.find(g=>g.key===kind);
  const seed=()=>Math.floor(Math.random()*1000000);
  const challenge=(c,s)=> c===9?Math.min(2,s):c<2?0:c<6?1:2;
  const concealed=r=>w.fog || (w.rule==='link'&&r===1);
  function show(view) {
    surface=view;
    $('#game').dataset.view=view;
    $('#quest').hidden=view!=='quest';
    $('#hub').hidden=view!=='camp';$('#journey').hidden=view!=='side';$('#playground').hidden=view!=='solo';
    document.documentElement.style.setProperty('--season',[0,9,21,42,-18,75,-26,105,155,-48][ch]+'deg');
    $('#school').textContent=chapters[ch].grade;
    $('.board-name').setAttribute('aria-label',sea?'远征规则与强化':'切换年级和关卡');
    $('#level').textContent=view==='camp'?GardenCamp.worlds[ch]:view==='solo'?miniInfo(freeKind).name:pageTitle();
    const totalStars=chapters.reduce((s,_,i)=>s+allStars(i),0);
    const soloSecret=view==='solo'&&freeSpec.secret!=null;
    $('.nav-map').innerHTML=view==='camp'?icon('star')+totalStars:view==='solo'?(soloSecret?'<i>'+art('house')+'</i>回营地':icon('map')+'回乐园'):'<i>'+art('house')+'</i>回地图';
    $('.nav-map').setAttribute('aria-label',view==='camp'?'总星数 '+totalStars+'，点击查看关卡地图':view==='solo'?(soloSecret?'回营地':'回乐园'):'回地图');
    $('.nav-map').title=view==='camp'?'查看关卡地图':'';
    if(view==='camp'){
      $('#hub').innerHTML=GardenCamp.route(ch,st,started,i=>starLine(record.stars[stageKey(ch,i)]||0),log.pet,record,started&&!mission);
      $('#purse').innerHTML=GardenCamp.coin()+log.coins;
    }else if(view==='side'||view==='solo'){
      const info=miniInfo(view==='side'?side:freeKind);
      status();
      if(view==='solo'){
        $('#progress').textContent=freeSpec.secret!=null?'秘境':freeSpec.two?'双人对决':freeSpec.picture!=null?'数织图鉴':park.difficulty<0?'自由挑战':GardenPark.levels[park.difficulty+1]+'模式';
        $('#dots').innerHTML='';
      }
      say(info.tip);
    }else if(view==='battle')render();
  }
  function resume(){
    if(!started)return start(ch,st);
    show(mission&&mission.step.kind!=='battle'?'quest':side?'side':'battle');
  }
  function camp(){
    close();
    if(sea)leaveBattle();
    preview=null;
    $('#playground').replaceChildren();
    show('camp');
  }
  function setGrade(c){
    if(ch!==c){
      ch=c;st=0;started=false;side='';$('#journey').replaceChildren();
      mission=null;$('#quest').replaceChildren();
      record.last=[ch,st];save();
    }
    camp();
  }
  function encounter(kind,free,spec={}){
    const root=$(free?'#playground':'#journey');
    close();
    if(free){freeKind=kind;freeSpec=spec;soloMisses=0;
      if(spec.secret==null&&!park.seen.includes(kind)){park.seen.push(kind);save();}}
    else {adventureMisses=0;wv=1;side=kind;locked=[false,false,false];}
    show(free?'solo':'side');
    const mod={scale:window.GardenScale,trail:window.GardenTrail,chests:window.GardenChests,
      fence:window.GardenMeadow5,bee:window.GardenMeadow5,tangram:window.GardenPieces5,
      push:window.GardenPieces5,gems:window.GardenMix5,juice:window.GardenMix5}[kind]||
      (['duel','square','farm'].includes(kind)?window.GardenWorkshop:
        ['twentyfour','nonogram','pour','mirror','bridge'].includes(kind)?window.GardenArcade:window.GardenIslands);
    const node=document.createElement('div');node.className='mini-root';root.replaceChildren(node);
    // All legacy modules use the three Olympiad stages for fixed difficulty.
    const fixed=free&&park.difficulty>=0,level=fixed?park.difficulty:challenge(ch,st);
    let hinted=false,settled=false;
    const onHint=()=>{hinted=true;};
    node.addEventListener('click',e=>{
      if(e.target.closest('[data-work=hint],[data-ar=hint],[data-isle=hint],[data-open=hint],[data-scale=hint],[data-plan=hint]'))onHint();
    },true);
    mod.mount(node,{kind,chapter:fixed?9:ch,stage:fixed?level:practiceStage(),level,free,seed:seed(),sound:sfx,
      onHint,two:spec.two,picture:spec.picture,park,
      onBest(key,value){park.best[key]=value;save();},
      onWin(detail={}){
        if(settled||!node.isConnected||(!free&&!started))return;
        settled=true;
        if(spec.two){
          modal('free-win',icon('crown')+detail.winner+'获胜！','<p class="sub">下一局双方交换先手。</p><div class="actions">'+
            button('arcade','回乐园','secondary')+button('again','再比一局')+'</div>',false);
          return;
        }
        const result=GardenPark.finish(park,kind,free?soloMisses:adventureMisses,hinted,detail);
        if(result.bonus)score(result.bonus);
        progress.mini(kind,free?soloMisses:adventureMisses);
        if(free){
          const secret=spec.secret===ch&&!Q.bonus(record,ch);
          if(secret)(log.secrets||={})[ch]=true;
          const gift=(soloMisses?3:6)+(secret?12:0);
          score(gift);
          const next=GardenPark.daily(park).keys.find(k=>!park.daily.done.includes(k));
          modal('free-win',icon('star')+'挑战成功！','<div class="trophy">'+art('acorn')+'</div>'+
            starLine(result.stars)+'<p class="sub">'+miniInfo(kind).name+' · 金币 +'+gift+'　伙伴经验 +1</p>'+
            (secret?'<div class="focus-line">首次通过本岛秘境 · 含 12 枚奖励金币</div>':'')+
            '<p class="pk-result">'+(result.stars===3?'独立无误，三星达成！':hinted?'下次试试不看提示，挑战两星！':detail.bonus===false?detail.goal:'无失误完成即可获得三星。')+'</p>'+
            (result.bonus?'<div class="focus-line">每日挑战完成 · 金币 +12</div>':'')+
            (result.pic?'<div class="focus-line">「'+result.pic.name+'」已收入数织图鉴</div>':'')+
            '<div class="actions">'+button('camp','回地图','secondary')+button('arcade','换玩法','secondary')+
            (result.pic?button('gallery','看图鉴'):zone===5&&next?'<button class="primary" data-action="solo" data-kind="'+next+'">下一项</button>':button('again','再来一局'))+'</div>',false);
          return;
        }
        side='';root.replaceChildren();wave(2);
        if(result.bonus)say('每日挑战完成，额外获得 12 金币！','good');
      },
      onMiss(){
        if(!node.isConnected)return;
        if(free){soloMisses++;return;}
        if(hearts===0)return;
        adventureMisses++;
        misses++;
        if(shields)shields--;else hearts--;
        status();
        if(!hearts)results(false);
      }
    });
  }
  const rank=name=>plants.rank(record,name);
  function teamShield() {return Object.keys(names).every(name=>rank(name)>=2);}
  function grow() {
    for(const id of layout.flat()) {
      addXP(w.cards[id].art,1);
    }
  }
  function addXP(name,n){
    const before=rank(name);
    record.growth[name]=(record.growth[name]||0)+n;
    if(rank(name)>before)promotions.add(name);
  }
  function levelUp(){
    if(!promotions.size)return '';
    return '<div class="evo-toast">'+[...promotions].map(id=>'<span><i>'+art(id)+'</i>'+names[id]+
      (rank(id)===3?'已觉醒':'已进化')+'</span>').join('')+'</div>';
  }
  // Short synthesized game effects. Sound starts only from a player gesture.
  function sfx(kind='tap'){
    if(!record.sound || !window.AudioContext) return;
    try{
      ctx ||= new AudioContext();
      if(ctx.state==='suspended') ctx.resume();
      const [start,end,dur,type]=({
        tap:[510,710,.075,'sine'],plant:[360,1030,.15,'sine'],hit:[730,1450,.24,'sine'],
        fire:[820,80,.22,'triangle'],ouch:[205,64,.32,'triangle'],win:[560,1720,.48,'sine']
      })[kind];
      const osc=ctx.createOscillator(), vol=ctx.createGain(), now=ctx.currentTime;
      osc.type=type; osc.frequency.setValueAtTime(start,now); osc.frequency.exponentialRampToValueAtTime(end,now+dur);
      vol.gain.setValueAtTime(.0001,now); vol.gain.linearRampToValueAtTime(.11,now+.016);
      vol.gain.exponentialRampToValueAtTime(.0001,now+dur);
      osc.connect(vol).connect(ctx.destination);osc.start();osc.stop(now+dur+.01);
    } catch {}
  }
  const magicList={
    mirror:['双生芽','复制一张手牌，分给另一路','bud'],
    reverse:['反转菇','加减互换，乘除互换','mushroom'],
    wild:['彩虹果','自选一张加减 1 到 9 的牌','berry']
  };
  let extraPool=[],skillKey='';
  function magic(){
    if(surface!=='battle')return;
    const bonus=wv===2&&perk?'<div class="focus-line">'+perks[perk].title+' · '+perks[perk].desc+'</div>':'';
    modal('skill-menu',icon('sprout')+'植物技能',
      '<p class="sub">'+(usedSkill?'本波已经用过「'+usedSkill+'」啦。':'每波可用一次。新牌会加到手中，原来的牌也能用。')+'</p>'+
      (usedSkill?'':'<div class="skill-list">'+Object.entries(magicList).map(([kind,[title,desc,pic]])=>
        '<button data-action="skill-pick" data-kind="'+kind+'"><i>'+art(pic)+'</i><b>'+title+'</b><small>'+desc+'</small></button>').join('')+'</div>')+
      bonus+(event?'<div class="focus-line">'+event.title+' · '+event.note+'</div>':'')+
      '<p class="skill-note">同路双卡命中，含乘除就获得护盾，纯加减在通关时多得 '+price()+' 金币。</p>'+
      (plants.leader(record)?'<div class="actions">'+button('leader',icon('crown')+'领队技能','secondary')+'</div>':'<p class="sub">植物上阵积累 4 点经验，进化后解锁领队技能。</p>'));
  }
  function pickMagic(kind,fromCaptain=false){
    if((fromCaptain?w.captainUsed:usedSkill)||surface!=='battle')return;
    captainPick=fromCaptain;
    skillKey=kind;
    extraPool=kind==='wild'?['+','−'].flatMap(op=>range(9).map(i=>({label:op+(i+1),art:'berry'}))):
      T.options(w,kind);
    if(kind==='sun'&&rank('sun')===2)return addExtra(seed()%extraPool.length);
    modal('magic-pick',icon('bolt')+(fromCaptain?plants.traits[plants.leader(record)].title:magicList[kind][0]),
      '<p class="sub">点一下想要的运算，立即获得这张增援卡。</p>'+
      '<div class="extra-pool '+kind+'">'+extraPool.map(({art:name,label},i)=>
        '<button data-action="add-extra" data-index="'+i+'">'+(kind==='wild'?'':'<i>'+art(name)+'</i>')+label+
        (kind==='sun'?'<small>'+fields[extraPool[i].r]+'</small>':'')+'</button>').join('')+'</div>'+
      '<div class="actions">'+button(fromCaptain?'leader':'magic','返回','secondary')+'</div>');
  }
  function addExtra(i){
    if((captainPick?w.captainUsed:usedSkill)||!extraPool[i]||surface!=='battle')return;
    const card=extraPool[i];
    GardenMath.reserve(w,card.label,card.art);
    const shield=captainPick&&skillKey!=='sun'&&rank(plants.leader(record))===3;
    if(shield)shields++;
    if(captainPick)w.captainUsed=true;
    else usedSkill=magicList[skillKey][0];
    selected=w.cards.length-1;focusRow=-1;
    close();render();sfx('plant');
    say((shield?'护盾 +1！':'')+'已选中增援卡 '+card.label+'，点空位种下它。','good');
  }
  function leader(){
    const id=plants.leader(record);
    if(!id||surface!=='battle')return;
    const info=plants.traits[id];
    modal('leader',icon('crown')+'领队技能',
      '<div class="trophy">'+art(id)+'</div><p class="summary">'+names[id]+' Lv.'+rank(id)+' · '+info.title+'</p>'+
      '<div class="analysis">'+(id==='sun'&&!GardenMath.fusions(w).length?'没有可合成的双卡，本次获得一面护盾。':info['lv'+rank(id)])+'</div><p class="sub">'+
      (w.captainUsed?'本波已发动领队技能。':'每波可发动一次，植物技能仍可使用。')+'</p>'+
      '<div class="actions">'+button('close','返回','secondary')+(w.captainUsed?'':button('activate','发动技能'))+'</div>');
  }
  function activate(){
    const id=plants.leader(record);
    if(!id||surface!=='battle'||w.captainUsed)return;
    if(id==='bud'||id==='mushroom')return pickMagic(id==='bud'?'mirror':'reverse',true);
    if(id==='sun'&&GardenMath.fusions(w).length)return pickMagic('sun',true);
    let note;
    if(id==='berry'){
      const plan=T.plan(w,layout,locked);
      const swapRow=plan?.goals.findIndex((g,i)=>g!==w.lanes[i].goal)??-1;
      const r=plan?.solution.findIndex((ids,i)=>!locked[i]&&ids.join()!==layout[i].join())??-1;
      if(!plan||r<0&&swapRow<0){close();return say(plan?'准备好啦，出击吧！':'先收回手牌，再发动侦察。','hint');}
      if(swapRow>=0)note=fields[swapRow]+'的目标应为 '+plan.goals[swapRow]+'，先交换怪兽。';
      else {
        const ids=plan.solution[r], first=w.cards[inOrder(w,ids)[0]];
        note=rank(id)===3?fields[r]+' · '+equation(r,ids)+' = '+plan.goals[r]:
          '先看'+fields[r]+'，用 '+ids.length+' 张牌，第一步做'+({'+':'加法','−':'减法','×':'乘法','÷':'除法'})[first.op]+'。';
      }
      if(sea||!mission)usedHint=true;
    }else{
      const n=id==='cactus'&&rank(id)===3?2:1;
      shields+=n;
      note=(id==='sun'?'没有可合成的双卡，':'')+'获得 '+n+' 面护盾！';
    }
    w.captainUsed=true;
    close();render();say(note,'good');sfx('plant');
  }
  function arcade(){
    if(surface==='solo')camp();
    modal('arcade',icon('map')+'益智乐园',GardenPark.catalog(park,zone));
  }
  function gallery(){
    if(surface==='solo')camp();
    modal('pk-book',icon('book')+'数织图鉴',GardenPark.gallery(park)+
      '<div class="actions">'+button('arcade','回乐园','secondary')+'<button class="primary" data-action="solo" data-kind="nonogram">随机图案</button></div>');
  }
  function garden(){
    modal('garden',icon('sprout')+'我的家园',GardenJournal.garden(log));
  }
  function buy(id){
    const item=GardenJournal.items.find(row=>row[0]===id);
    if(!item||surface!=='camp')return;
    if(!log.owned.includes(id)&&!progress.spend(id,item[2]))return;
    if(item[3])log.pet=id;
    else if(log.placed.includes(id))log.placed=log.placed.filter(x=>x!==id);
    else log.placed.push(id);
    save();show('camp');garden();sfx('plant');
  }
  function report(){
    modal('report',icon('book')+'学习手册',GardenJournal.report(log));
  }
  function drill(i){
    const q=log.errors[i];
    if(!q?.generated)return;
    origin='report';
    practiceSet(range(3).map(()=>progress.create(q.chapter,q.stage,q.skill)),'similar',q.skill);
  }
  function surprise(){
    const now=Object.values(record.tries).reduce((s,n)=>s+n,0)+Object.values(log.mini).reduce((s,m)=>s+m.clears,0);
    const fresh=log.chestAt!==now;
    if(fresh){
      log.chestAt=now;
      const gifts=['松鼠送来 8 枚金币','伙伴找到甜果，经验 +3','守园精灵送来下一关的开局护盾'];
      const n=seed()%(log.startShield?2:3);
      log.chestNote=gifts[n];
      if(!n)score(8);
      else if(n===1)log.petXP+=3;
      else log.startShield=true;
      save();sfx('win');
    }
    modal('treasure',icon('star')+(fresh?'神秘宝箱':'宝箱正在补货'),
      '<div class="trophy">'+GardenChests.art('#d85143',fresh)+'</div><p class="summary">'+
      (fresh?'':'上次获得 · ')+log.chestNote+'</p><p class="sub">完成任意奇遇或通关后就能再开一次。</p>'+
      '<div class="actions">'+button('close','回地图','secondary')+button('arcade','去玩奇遇')+'</div>');
  }
  function init(){
    $$('[data-icon]').forEach(el=>el.innerHTML=gIcon(el.dataset.icon));
    $('.insignia').innerHTML=passport.emblem();
    $('.letters').innerHTML=[...'数学保卫战'].map((t,i)=>'<b data-letter="'+t+'" style="--tilt:'+[-7,3,-4,2,6][i]+'deg">'+t+'</b>').join('');
    $('#house').innerHTML=art('house');
    renderAudio();
    const last=record.last||[0,0];
    ch=chapters[last[0]]?last[0]:0;st=Q.route[ch][last[1]]?last[1]:0;
    show('camp');
  }
  function renderAudio(){
    $('#audio').innerHTML=gIcon(record.sound?'sound':'mute');
    $('#audio').title=record.sound?'关闭音效':'开启音效';
    $('#audio').setAttribute('aria-label',$('#audio').title);
  }
  function start(c,s,classic=false) {
    close();
    started=true;side='';ch=c;st=s;perk='';guard=earnings=chain=0;
    $('#journey').replaceChildren();
    $('#quest').replaceChildren();
    $('#playground').replaceChildren();
    record.last=[ch,st];save();replay=record.tries[stageKey(ch,st)]||0;
    mission=classic?null:Q.create(record,ch,st,replay);
    const fights=!mission||mission.steps.some(q=>q.kind==='battle');
    event=replay&&(!mission||mission.level.kind==='battle')?encounters[seed()%encounters.length]:null;
    hearts=3;shields=Number(teamShield())+Number(fights&&!!log.startShield);
    if(event?.kind==='rain')shields+=2;
    if(fights)log.startShield=false;
    save();misses=right=0;busy=false;usedHint=false;promotions=new Set();
    $('#school').textContent=chapters[ch].grade;
    if(mission)runStep();else wave(0);
    if(event)say(event.title+'！'+event.note,'good');
  }
  function runStep(){
    const current=mission;
    if(current.step.kind==='battle'){
      $('#quest').replaceChildren();
      return wave(current.step.tier<0?0:2);
    }
    show('quest');
    const session=current.level.field?passport.open(current,ch,()=>current===mission&&started):
      GardenJourney.open(current,deck,save,seed());
    Q.mount($('#quest'),current,{session,art,sound:sfx,done(){
      if(!started||surface!=='quest'||mission!==current)return;
      if(current.part+1<current.steps.length){current.part++;runStep();}
      else results(true);
    }});
  }
  function wave(i) {
    wv=i;swapFrom=-1;firstHint=false;
    const tutorial=ch===0&&st===0;
    w=i===0&&(!tutorial||replay)?GardenMath.strategyWave(ch,st,tutorial?replay-1:replay):makeWave(ch,mission?mission.step.tier:st,wv,replay);
    layout=[[],[],[]]; locked=[false,false,false];
    usedHint=false;usedSkill='';comboRows=new Set();
    if(i===0&&event?.kind==='copy'){
      const card=w.cards[seed()%5];
      GardenMath.reserve(w,card.label,card.art);
    }
    if(i===2){
      if(perk==='guard')shields+=2;
      if(perk==='scout')GardenMath.scout(w);
      if(perk==='fuse'){
        const merges=GardenMath.fusions(w);
        if(merges.length)GardenMath.reserve(w,merges[seed()%merges.length].label,'sun');
      }
      if(perk==='revive')guard=1;
    }
    selected=ch===0&&st===0&&i===0&&!replay?1:-1;focusRow=-1;
    show('battle');
    $$('.enemy').forEach((e,r)=>e.animate([{translate:'9rem 0',opacity:0},{translate:'0 0',opacity:1}],{duration:420+r*120,easing:'ease-out'}));
  }
  function status(){
    $('#hearts').innerHTML=range(3).map(i=>'<i class="'+(i<hearts?'':'lost')+'">'+gIcon('heart')+'</i>').join('');
    $('#hearts').setAttribute('aria-label','剩余爱心 '+hearts);
    $('#shield').innerHTML=shields?icon('shield')+'×'+shields:'';
    const step=sea?voyage().step:mission?mission.part:wv;
    $('#progress').textContent=sea?'第 '+(step+1)+' / 4 站':mission?(step?'首领决战':'守住三路'):'第 '+(step+1)+' / 3 波';
    $('#dots').innerHTML=range(sea?4:mission?mission.steps.length:3).map(i=>'<i class="'+(i<=step?'on':'')+'"></i>').join('');
  }
  const match = r=>exact(w,r,layout[r]);
  const calc = r=>calculate(w,r,layout[r]);
  const equation=(r,ids=layout[r])=>expression(w.lanes[r].base,inOrder(w,ids).map(id=>w.cards[id]));
  const inUse = id=>layout.findIndex(ids=>ids.includes(id));
  const shown = (n,cl='')=>'<b class="value '+cl+' len'+Math.min(5,String(n).length)+'">'+n+'</b>';
  function say(text,kind='') {
    $('#tip').className=kind;
    $('#tip').innerHTML=icon(kind==='good'?'check':kind==='hint'?'bulb':'target')+'<span>'+text+'</span>';
  }
  const shieldRule=()=>w.strategies[0].flat().length===3?'只用三张基础牌，守住三路':'同路放两张牌，包含乘或除';
  function plans(){
    if(!w.strategies)return;
    modal('plans',icon('target')+'一题多解',
      '<p class="sub">选一种打法，提示按它指路；出击时按你摆的牌发奖。</p>'+
      '<div class="plan-cards">'+[shieldRule(),'同路放两张加减牌'].map((rule,i)=>{
        const can=T.available(w,layout,locked,i);
        return '<button data-action="aim" data-index="'+i+'" '+(can?'':'disabled')+' aria-pressed="'+(w.aim===i)+'">'+
          '<i>'+gIcon(i?'star':'shield')+'</i><b>'+(i?'通关金币 +'+price():'护盾 +1')+'</b><span>'+rule+'</span><small>'+
          (!can?'已守住的路线无法改动':w.found?.[i]?'已发现':w.aim===i?'正在用这个提示':'用'+(i?'金币':'护盾')+'打法提示')+'</small></button>';
      }).join('')+'</div><p class="analysis">出击前只用基础牌找齐两种打法，多得 5 金币；重排保留已发现的打法；只用三张基础牌也能拿护盾。</p>'+
      '<div class="actions">'+button('close','继续布阵','secondary')+'</div>');
  }
  function tactics(){
    const tile=$('#strategy');
    tile.hidden=!w.strategies;
    $('#field').classList.toggle('has-plans',!!w.strategies);
    if(!w.strategies)return;
    const win=T.discover(w,layout);
    tile.innerHTML='<b>多解布阵</b>'+['护盾','金币'].map((name,i)=>'<span class="'+
      (w.found?.[i]?'found':w.aim===i?'aimed':'')+'">'+icon(i?'star':'shield')+name+' '+(w.found?.[i]?'✓':i?'+'+price(): '+1')+'</span>').join('');
    if(win){
      const text=[win.armor?'护盾':null,win.gold?'金币':null].filter(Boolean).join('和');
      say((text?text+'打法成功！':'三路命中！')+(win.both?'双解再得 5 金币，出击吧！':
        w.found.some(Boolean)&&!locked.some(Boolean)?'可出击，或重排找另一解 +5 金币。':'点击出击守住果园。'),'good');
    }
  }
  function tip(){
    if(w.scouted&& !layout.flat().length)return say('侦察成功，目标和战力都可见。'+(w.rule==='reverse'?'还是先算右卡！':'试着直接布阵吧！'),'hint');
    if(w.rule==='reverse')return say('逆风首领：从初始数开始，先算右卡，再算左卡！');
    if(w.rule==='swap'&&swapFrom>=0)return say('再点另一只怪兽，交换两路的目标数字。');
    if(layout.every((_,r)=>match(r)))return say('三路全部命中！点击「出击」守住果园。','good');
    if(w.rule==='link')return say('连心首领：三个目标合起来是 <em>'+w.total+'</em>。中路是多少？');
    if(w.rule==='swap')return say('移形首领：点两只怪兽交换数字，再搭配植物。');
    if(focusRow>=0) return say('已选'+fields[focusRow]+'，点一张下方的植物卡。');
    if(selected>=0) {
      if(!sea&&ch+st+wv+replay===0 && !layout.flat().length && selected===1)
        return say('已选 <em>＋3</em>，点上路的 <em>＋</em>，让战力等于 5！');
      return say('已选 '+w.cards[selected].label+'，点空位种下，战力要刚好等于怪兽数字。');
    }
    if(w.strategies){
      // 第一次进入 2-1 先教基础布阵，第二次进入或用过「多解布阵」后再引出多解。
      if(mission&&!replay&&w.aim==null)return say('选下方的牌，点空位种下，让每路战力等于怪兽数字！','hint');
      return say(w.aim===0?'护盾打法 · '+shieldRule():w.aim===1?'金币打法 · 同路用两张加减牌命中目标':'试试两种打法，点「多解布阵」选护盾或金币！','hint');
    }
    say('选下方植物，再点空位。让每路战力等于怪兽数字！');
  }
  function rows() {
    $('#lanes').innerHTML=w.lanes.map((lane,r)=>{
      const hit=locked[r]||!concealed(r)&&match(r);
      const target=w.rule==='link'&&r===1?'?':lane.goal;
      const badge=wv===2&&r===1&&w.rule!=='normal'?'<span class="boss-tag">'+({link:'三路合计 '+w.total,swap:'交换数字',reverse:'先右再左'})[w.rule]+'</span>':'';
      const cells=[0,1].map(j=>{
        const id=layout[r][j];
        const firstOpen=j===layout[r].length;
        if(id!=null){
          const c=w.cards[id];
          return '<button class="slot placed" data-action="take" data-row="'+r+'" data-slot="'+j+'" aria-label="收回'+fields[r]+c.label+'" '+(locked[r]?'disabled':'')+'><span>'+art(c.art)+'</span>'+shown(c.label)+'</button>';
        }
        const glowing=firstOpen && (focusRow===r||selected>=0 && !(match(r)&&!concealed(r)));
        return '<button class="slot empty '+(glowing?'lit ':'')+(focusRow===r&&firstOpen?'chosen':'')+'" data-action="place" data-row="'+r+'" data-slot="'+j+'" aria-label="'+fields[r]+'空位'+(j+1)+'" '+(locked[r]?'disabled':'')+'><span>+</span></button>';
      }).join('');
      return '<div class="lane '+(hit?'exact ':'')+(locked[r]?'cleared':'')+'" data-row="'+r+'">'+
        '<div class="seed"><span>'+art(lane.art)+'</span>'+shown(lane.base,'start')+'</div>'+cells+
        '<button class="power" data-action="formula" data-row="'+r+'" aria-label="'+fields[r]+'算式" title="查看算式">'+icon(hit?'check':'bolt')+shown(w.fog&&!locked[r]?'?':calc(r))+'</button>'+
        (badge||'<div class="trail"><i></i><i></i><i></i></div>')+
        (locked[r]?'<div class="saved">'+icon('check')+'已守住</div>':
        '<button class="enemy '+lane.foe+(swapFrom===r?' swapping':'')+'" data-action="'+(w.rule==='swap'?'swap':'formula')+'" data-row="'+r+'" aria-label="'+fields[r]+'怪兽目标'+target+'"><span>'+art(lane.foe)+'</span>'+shown(target,'hp')+'</button>')+
        '</div>';
    }).join('');
  }
  function hand(){
    $('#hand').dataset.size=w.cards.length;
    $('#hand').innerHTML=w.cards.map((c,i)=>{
      const used=inUse(i);
      return '<button class="card '+c.art+(selected===i?' selected':'')+(used>=0?' used':'')+'" aria-pressed="'+(selected===i)+'" data-action="card" data-card="'+i+'" title="'+names[c.art]+' '+c.label+(used>=0?' · '+fields[used]:'')+'" '+(locked[used]?'disabled':'')+'>'+
        '<span class="pic">'+art(c.art)+'</span>'+(c.reserve?'<span class="badge">'+gIcon('bolt')+'</span>':rank(c.art)>1?'<span class="badge">'+gIcon(rank(c.art)===3?'crown':'star')+'</span>':'')+'<span class="cardLabel '+(c.label.length>4?'long':'')+'">'+c.label+'</span>'+
        (used>=0?'<span class="where">'+fields[used]+'</span>':'')+'</button>';
    }).join('');
  }
  function render() {
    $('#field').dataset.rule=w.rule;
    status();rows();hand();tip();tactics();
    const id=plants.leader(record);
    $('#leader').hidden=!id;
    if(id)$('#leader').innerHTML='<i>'+art(id)+'</i><b>'+(w.captainUsed?'已发动':'领队技')+'</b>';
    $('#leader').classList.toggle('spent',!!w.captainUsed);
    const text=usedSkill||'植物技能';
    const caption=wv===2&&perk?perks[perk].title:usedSkill?'本波已使用':event?.title||'每波任选一次';
    $('#magic').innerHTML='<i>'+art(usedSkill?'bud':'mushroom')+'</i><span>'+text+'<small>'+caption+'</small></span>';
    $('#fire').classList.toggle('ready',!w.fog&&layout.every((_,r)=>match(r)));
    if(sea&&!busy)checkpoint();
  }
  function select(id) {
    const used=inUse(id);
    if(used>=0) {take(used,layout[used].indexOf(id));return;}
    if(focusRow!==-1) return plant(focusRow,id);
    selected=id;
    render(); sfx();
  }
  function plant(r,id=selected) {
    if(locked[r]) return;
    if(layout[r].length>=2) return say('每路最多两张卡，点已种下的植物可以收回。');
    if(id===-1) {focusRow=focusRow===r?-1:r; render();sfx();return;}
    if(inUse(id)!==-1)return;
    const c=w.cards[id];
    swapFrom=-1;
    // In reverse wind the left card is applied last, even after scouting.
    // Its dividend is unknown until the right card has been planted.
    if(ch===0 && w.rule!=='reverse' && c.op==='÷' && Number(calc(r))%Number(c.num)){
      const a=Number(calc(r)),b=Number(c.num);
      say(a+' ÷ '+b+' = '+Math.floor(a/b)+' 余 '+(a%b)+'，试试能整除的卡。','hint');
      return;
    }
    layout[r].push(id);selected=-1;focusRow=-1;
    render();sfx('plant');
    const planted=$$('.lane')[r].querySelectorAll('.placed');
    planted[planted.length-1].animate([{transform:'scale(.22) translateY(-60%)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:320});
    if(w.fog || layout.every((_,i)=>match(i)))return;
    if(w.rule==='link'&&r===1)return say('中路目标 = '+w.total+' − '+w.lanes[0].goal+' − '+w.lanes[2].goal+'。');
    if(w.rule==='swap')return tip();
    const text=equation(r)+' = '+calc(r);
    const matches=layout.map((_,i)=>match(i));
    if(match(r) && !solve(w,layout,matches))
      say(fields[r]+'算对了，其他路也需要这张卡，换个算法吧！','hint');
    else if(match(r)) say(text+'，'+fields[r]+'准备好了！','good');
    else say(text+'，目标是 '+w.lanes[r].goal+'。点植物可收回。');
  }
  function take(r,j){
    if(locked[r])return;
    layout[r].splice(j,1);
    if(ch===0 && w.rule!=='reverse' && layout[r].length && !Number.isInteger(Number(calc(r))))layout[r]=[];
    focusRow=-1;selected=-1;render();sfx();
  }
  function reset() {
    swapFrom=-1;layout=layout.map((ids,r)=>locked[r]?ids:[]);
    selected=focusRow=-1;render();sfx();
  }
  function hint(){
    usedHint=true;
    const plan=T.plan(w,layout,locked),sol=plan?.solution;
    const first=!firstHint;
    if(first&&['link','reverse'].includes(w.rule))firstHint=true;
    if(sea)checkpoint();
    if(plan && w.rule==='swap'){
      const diff=plan.goals.findIndex((v,i)=>v!==w.lanes[i].goal);
      if(diff>=0)return say('点'+fields[diff]+'和'+fields[w.lanes.findIndex(l=>l.goal===plan.goals[diff])]+'怪兽，交换它们的数字。','hint');
    }
    if(first && w.rule==='link'){
      return say('先从总数 '+w.total+' 里去掉上路和下路，剩下的就是中路。','hint');
    }
    if(!sol)return say('换一种分法吧，点「重排」试试。','hint');
    const r=layout.findIndex((ids,i)=>!locked[i] && ids.join()!==sol[i].join());
    if(r<0) return say('全部算对了，点击「出击」吧！','good');
    if(first&&w.rule==='reverse'){
      return say('比如先放 +2 再放 ×3，逆风会先乘 3 再加 2。','hint');
    }
    const needed=sol[r].find(i=>inUse(i)>=0&&inUse(i)!==r);
    const advice=needed===undefined?'':'先收回'+fields[inUse(needed)]+'的'+w.cards[needed].label+'。';
    if(w.rule==='reverse')return say(advice+fields[r]+'从左到右放 '+sol[r].map(i=>w.cards[i].label).join('、')+'，再倒着算。','hint');
    say(advice+fields[r]+'试试 '+equation(r,sol[r])+' = '+w.lanes[r].goal,'hint');
    $$('.lane')[r].animate([{filter:'brightness(1.35)'},{filter:'none'}],{duration:800,iterations:2});
    sfx();
  }
  function burst(node,count=14){
    const box=node.getBoundingClientRect(),fx=$('#fx'),b=fx.getBoundingClientRect();
    range(count).forEach(i=>{
      const s=document.createElement('span');
      s.className='spark';
      s.style.left=box.left-b.left+box.width*.5+'px';
      s.style.top=box.top-b.top+box.height*.5+'px';
      s.style.background=['#ffee46','#fff','#ffac29','#afffe8'][i%4];
      fx.append(s);
      const x=Math.sin(i*2.39)*(5+i%6),y=Math.cos(i*2.39)*(5+i%6);
      s.animate([{transform:'scale(0)'},{transform:'translate('+x+'rem,'+y+'rem) scale(1.4) rotate(90deg)',opacity:1,offset:.65},
        {transform:'translate('+x*1.2+'rem,'+(y+2)+'rem) scale(.6) rotate(180deg)',opacity:0}],{duration:600+i*8}).onfinish=()=>s.remove();
    });
  }
  async function fire() {
    const empty=fields.filter((_,i)=>!locked[i]&&!layout[i].length);
    if(empty.length)return say(empty.join('、')+'还缺植物，布好三路再出击！','hint');
    swapFrom=-1;busy=true; $('#game').inert=true;
    selected=focusRow=-1;
    render();
    const rows=$$('.lane'), active=range(3).filter(i=>!locked[i]);
    const missed=active.filter(i=>!match(i));
    const paired=active.filter(i=>match(i)&&layout[i].length===2&&!comboRows.has(i));
    const comboPay=T.bonus(w,layout,paired,price());
    paired.forEach(r=>comboRows.add(r));
    const protectedNow=comboPay.shield+Number(!missed.length&&T.efficient(w,layout));
    const double=!missed.length&&w.found?.every(Boolean);
    shields+=protectedNow;
    chain+=comboPay.gold+(double?5:0);
    progress.battle(!missed.length,usedHint);
    const combo=[protectedNow?'护盾 +'+protectedNow:'',comboPay.gold?'通关金币 +'+comboPay.gold:'',double?'双解奖励 +5 金币':''].filter(Boolean).join('　');
    say(combo||'植物小队，出击！');
    sfx('fire');
    for(const i of active) {
      const lane=rows[i],foe=lane.querySelector('.enemy');
      const ball=document.createElement('span');ball.className='ball';lane.append(ball);
      const distance=foe.offsetLeft+foe.offsetWidth*.42-ball.offsetLeft;
      lane.querySelectorAll('.seed,.placed').forEach(el=>el.animate([{rotate:'0deg'},{rotate:'-14deg'},{rotate:'19deg'},{rotate:'0deg'}],{duration:390}));
      ball.animate([{transform:'translateX(0) scale(.4)'},{transform:'translateX('+distance+'px) scale(1.3)'}],{duration:430,easing:'ease-in'}).onfinish=()=>ball.remove();
    }
    await wait(440);
    sfx(missed.length?'ouch':'hit');
    for(const i of active) {
      const foe=rows[i].querySelector('.enemy');
      if(match(i)){
        burst(foe);
        foe.animate([{scale:'1'},{scale:'1.25',rotate:'-15deg'},{scale:'0',rotate:'90deg',translate:'2rem -4rem'}],{duration:400,fill:'forwards'});
        locked[i]=true;
      }else{
        foe.animate([{translate:'0'},{translate:'-12rem',scale:'1.12'},{translate:'0'}],{duration:660});
      }
    }
    if(missed.length) {
      const saved=guard>0;
      if(saved)guard--;else misses++;
      const hurt=T.hurt(hearts,shields,saved?0:sea&&voyage().active.kind==='elite'?2:1);
      const lost=hearts-hurt.hearts;
      hearts=hurt.hearts;shields=hurt.shields;
      status();
      $('.home').animate([{translate:'-1rem'},{translate:'1rem'},{translate:'0'}],{duration:150,iterations:3});
      say((saved?'时光草抵消了失误！':lost?'失去 '+lost+' 颗心！':'护盾挡住了攻击！')+'再检查一下'+missed.map(i=>fields[i]).join('、')+'。');
    } else say(combo || (wv===2?'首领撤退了，果园安全了！':'精准命中，守住了第 '+(wv+1)+' 波！'),'good');
    await wait(940);
    busy=false;$('#game').inert=false;
    if(!hearts)return sea?endRun():results(false);
    if(missed.length) {
      // Never strand a later lane if a locally correct choice used a vital card.
      const stuck=!solve(w,layout,locked);
      if(stuck){locked=[false,false,false];layout=[[],[],[]];}
      else for(const i of missed)layout[i]=[];
      render();

      say(stuck?'卡片需要重新分配，已收回本波的植物。':missed.map(i=>fields[i]).join('、')+'还差一点，再试试！点灯泡可以看提示。','hint');
    } else {
      grow();
      if(double)log.dualClears=(log.dualClears||0)+1;
      if(sea)return land(chain,!misses);
      save();render();if(mission||wv===2)results(true);else quiz();
    }
  }

  // Dialogs keep focus and keyboard controls inside the current activity.
  function close(){
    if($('#popup').open)$('#popup').close();
    openPanel='';
  }
  function modal(type,title,content,canClose=true){
    openPanel=type;
    const pop=$('#popup');pop.className=type;
    $('#panel').innerHTML=(canClose?'<button class="dismiss woodbtn round" data-action="close" aria-label="关闭">'+gIcon('close')+'</button>':'')+
      '<h2 id="popTitle">'+title+'</h2>'+content;
    if(!pop.open)pop.showModal();
    else $('#panel button:not([disabled])')?.focus({preventScroll:true});
    pop.scrollTop=0;
  }
  const button=(act,txt,cl='primary')=>'<button class="'+cl+'" data-action="'+act+'">'+txt+'</button>';
  function starLine(n){
    return '<span class="stars">'+range(3).map(i=>'<i class="'+(n>i?'':'lost')+'">'+gIcon('star')+'</i>').join('')+'</span>';
  }
  function map(c,classic=false) {
    viewed=c;mapClassic=classic;
    const data=chapters[c];
    const total=chapters.reduce((s,_,idx)=>s+allStars(idx),0);
    modal('map',icon('map')+(classic?'经典路线':'数学大冒险'),
      '<div class="mapinfo"><span>选择年级，任意关卡都能玩</span><strong>'+icon('star')+total+' / '+Q.maxStars+'</strong></div>'+
      '<div class="chapters">'+chapters.map((v,i)=>'<button data-action="grade" data-index="'+i+'" class="'+(i===c?'active ':'')+(i===9?'olympic':'')+'">'+v.grade+'</button>').join('')+'</div>'+
      '<div class="stageList">'+(classic?data.levels.map((label,i)=>
        '<button data-action="level" data-index="'+i+'"><span>'+art(['bud','blue','boss'][i])+'</span><strong>'+tag(c,i)+'　'+label+'</strong><small>'+
        (c===9?['初阶','中阶','高阶'][i]:['连心','移形','逆风'][i])+' · '+data.topic+'</small>'+starLine(record.stars[stageKey(c,i)]||0)+'</button>'):
        Q.route[c].map((q,i)=>'<button data-action="level" data-index="'+i+'"'+(q.field?' class="p9-place"':'')+'><span>'+Q.picture(q)+'</span><strong>'+tag(c,i)+'　'+q.title+
          '</strong><small>'+q.category+' · '+q.focus+'</small>'+starLine(record.stars[stageKey(c,i)]||0)+'</button>')).join('')+
      '</div><div class="actions">'+button('route',icon(classic?'map':'swords')+(classic?'新冒险':'经典路线'),'secondary')+(surface==='camp'?button('set-grade','切换学期','secondary'):button('album','伙伴图鉴','secondary'))+button('practice',icon('book')+'学期练习','secondary')+'</div>'+
      '<small class="fineprint">'+(classic?'经典路线保留布阵、推理、奇遇和首领战。':'同岛任选三关通关即可解锁秘境。')+'两条路线的同编号关卡共享最高星级。</small>');
  }
  function secret(){
    const n=Q.completed(record,ch),item=miniInfo(Q.secrets[ch]);
    modal('treasure',icon('lantern')+GardenCamp.worlds[ch]+'秘境',
      '<div class="trophy">'+GardenChests.art('#7051b8',n>=3)+'</div>'+
      '<p class="sub">'+(n<3?'再通关本岛 '+(3-n)+' 个不同关卡，即可揭开隐藏任务。':item.name+' · '+item.brief)+'</p>'+
      '<p class="summary">'+(Q.bonus(record,ch)?'已经领取过宝藏，还可以再次挑战。':'首次完成秘境，额外获得 12 枚金币。')+'</p>'+
      '<div class="actions">'+button('close','回地图','secondary')+(n>=3?button('enter-secret','进入秘境'):'')+'</div>');
  }
  function album() {
    modal('album',icon('sprout')+'植物进化',plants.album(record));
  }
  function deckBook(){
    modal('deck8',icon('cards')+'我的卡组','<div id="deck8-body"></div>');
    GardenAlbum.mount($('#deck8-body'),{
      cards:C.cards,owned:deck.owned,slots:deck.slots,art,sound:sfx,
      swap(slot,id){
        if(!C.swap(deck,slot,id))return false;
        save();return true;
      },
      go(c){start(c,Q.route[c].findIndex(GardenJourney.isCardStage));}
    });
  }
  function openPassport(c){
    modal('passport9',icon('passport')+'探险护照',passport.book(c));
    $('#panel [data-action=stamp9][aria-pressed=true]').focus({preventScroll:true});
  }
  function help(){
    const duringSide=surface==='solo'||surface==='side';
    const cards=surface==='quest'&&GardenJourney.isCardStage(mission.step);
    const field=surface==='quest'&&mission.level.field;
    const tips={
      shoot:['balloon','算准每一发','从 0 开始，每次按所选种子进行一次运算，结果不能小于 0。用完全部种子时要正好命中目标。'],
      survive:['tent','给明天留一份','先看今晚需要什么，再看明天的天气。晴天适合采果，雨天适合取水。能搭帐篷时，花一次行动和 2 捆柴，以后每晚省 1 捆柴。'],
      rpg:['helm','先算损失','你先攻击，打败对手后它就不能反击。每次反击会扣掉敌攻减防御的体力，最低为 0。打败小怪可以升级，收齐水晶再挑战首领。'],
      tower:['tower','怎样守住小屋','芽芽近攻 2 点，莓莓远攻 3 点，魔法菇对射程内每只怪兽打出 2 点。点已种的植物看射程。普通怪兽进屋扣 1 颗心，首领扣 2 颗。'],
      chess:['knight','怎样走棋','横竖各走一格算两步。每株最多走两步，攻击后结束行动。魔法菇可以隔着障碍攻击。点「结束回合」后，怪兽走一步，贴身攻击 2 点。'],
      sling:['target','怎样瞄准','从炮口往右上方拖，拖得越远，力度越大。每次点加减键可调 5 度或 5 点力度。星泡边缘亮起时就能打中。']
    };
    const list=surface==='quest'?[
      [mission.step.icon,mission.step.title,mission.step.goal+mission.step.how],
      ...(cards?[
        ['cards','依次出牌','每回合有三张固定牌和两张轮换牌。能量每回合补满。先加攻击再翻倍，点已选的牌可收回。'],
        ['swords','攻防结算','攻击减去对方的盾，最低为零。击倒对手就不用挨打。护盾只留一回合。从第六回合起，敌攻每回合多 2 点。']
      ]:[]),
      ...(tips[mission.step.kind]?[tips[mission.step.kind]]:[]),
      ['star','赢得星星','通关保底一星。前两次普通提示不扣星，从第三次开始总共只扣一星。'+
        (mission.level.kind==='trial'?'三段合计提示次数。重做当前段只清空这一段的普通提示次数。':'面板上的「重来」会清空普通提示次数。')],
      ['sprout','领队帮忙','进化领队每关有一次免费提示，觉醒后有两次。完成任务时，向导植物可得到 2 点经验。'],
      ['map','暂停冒险',field?'每关自动保存。连点两次面板上的「重来」可重做当前任务。「本关重来」会清除整关进度，包括试炼中已完成的段落。':
        cards?'自动保存每关的进度和牌组。面板上点「重来」保留原局。点下方「本关重来」放弃进度，用最新卡组开新局。':'点回地图可暂时离开。选择继续冒险返回原处，切换关卡或关闭应用会重置本关。']
    ]:surface==='camp'||duringSide?[
      ['swords','数学大冒险','点木牌选关。前九岛的第四关轮流挑战塔防、战棋和弹射。同岛任选三关通关即可开启秘境。'],
      ['passport','植物探险队','点「探险护照」挑战种子射击、荒岛生存和勇者冒险。每座岛的最后一关都能收集一枚徽章。智慧遗迹还有连续三段的星光试炼。'],
      ['cards','收集卡牌','前九岛的第五关和奥数第四关是卡牌对战或迷雾冒险。首次通关获得一张新卡，点「我的卡组」可以换牌或前往挑战。'],
      ['map','智慧游乐岛','乐园有五个分区、20 款游戏。自由挑战可以单独选难度。通关一星，独立完成两星，无误并达成目标得三星。'],
      ['bulb','先猜想，再验证','想不到时看提示。答错一次能再想想，第二次会给出完整解法。'],
      ['sprout','植物进化','守园每张上阵卡得 1 点经验，探索任务也能培养植物。4 点进化，12 点觉醒。进化领队可以免费提示。'],
      ['crown','随机远征','点帆船选路线，每岛有四站。第一、三站有强化。金币逐站入账，远征自动保存。']
    ]:[
      ['sprout','每路最多追加两张卡','点已种的卡收回。点左上角的植物技能可以选一张增援卡。'],
      ['bolt','看清本关的运算顺序',w.rule==='reverse'?'逆风首领会颠倒顺序。先把右卡用在初始数上，然后才用左卡。':'按从左到右的顺序算。先 +3 再 ×2，初始值 2 会变成 (2 + 3) × 2 = 10。'],
      ['crown','同路两张卡能连击','同路双卡命中，含乘除加一面护盾，纯加减通关多得 '+price()+' 金币。'],
      ...(w.strategies?[['target','多解布阵','点多解布阵选提示方向。出击前只用基础牌找齐两种解，通关多得 5 金币。']]:[]),
      sea?['flag','随机远征','护盾优先抵挡伤害，精英失误受两次伤害。每站最多带走三面盾。'+(voyage().boons.map(b=>b.title+' · '+b.desc).join('。'))]:
      ['star','赢得三颗星',mission?'通关至少一星。任务每关前两次提示免费，第三次起用提示会让星级少一颗（最多少一颗，仍可得两星）；每次失误扣一星，本场用过战斗提示扣一星。首领前的任务提示也会计入。':'通关、战斗与奇遇无失误、推理第一次就答对各得一颗星。护盾可挡一次伤害。']
    ];
    modal('help',icon('book')+(surface==='quest'?mission.step.category+'指南':'守园指南'),
      '<div class="instructions">'+list.map(([a,b,c])=>'<div>'+icon(a)+'<p><b>'+b+'</b>'+c+'</p></div>').join('')+'</div>'+
      '<div class="actions">'+(sea?button('retire','结束远征','secondary'):surface==='battle'||surface==='side'||surface==='quest'?button('restart','本关重来','secondary'):'')+button('close','知道啦')+'</div>');
  }
  function mystery(){
    const tier=challenge(ch,st);
    origin='camp';
    modal('mystery',icon('bulb')+'奥数探案',
      '<p class="sub">'+chapters[ch].grade+' · 当前难度为'+['热身','进阶','挑战'][progress.difficulty(ch)]+'</p>'+
      '<div class="actions lab-head">'+button('endless',icon('bolt')+'天天新题')+button('relay','双人接力','secondary')+'</div>'+
      '<div class="cases">'+['初阶','中阶','高阶'].map((name,i)=>
        '<button class="case-file" data-action="case" data-index="'+i+'"><span>'+art(['bud','mushroom','boss'][i])+'</span>'+
        '<b>'+name+(i===tier?' · 推荐':'')+'</b><small>'+['找规律、排顺序','推理、枚举与巧算','分类讨论与策略'][i]+'</small><strong>6 题 ›</strong></button>').join('')+'</div>'+
      '<div class="actions">'+button('diagnose',icon('target')+'错步复核 · 6 题','secondary')+button('grade-quiz',chapters[ch].grade+'思维题','secondary')+'</div>');
  }
  function diagnose() {
    const tier=challenge(ch,st);
    // 错步复核按学期限定场景：二下只出鸡兔同笼，之后逐步加入植树、盈亏、浓度。
    const kinds=ch<2?['chicken']:ch<5?['chicken','tree']:ch<7?['chicken','tree','pl']:null;
    origin='lab';
    practiceSet(range(6).map(()=>progress.create(9,tier,'错步诊断',kinds?{kinds}:undefined)),'diagnose','错步复核');
  }
  function practiceSet(source,mode,label) {
    practice=true;quizMode=mode;quizGrade=label;
    quizList=source.slice();showProblem(0);
  }
  function quiz(){
    practice=false;quizMode='adventure';
    const key=chapters[ch].key;
    const bank=GARDEN_RIDDLES[key],tier=challenge(ch,st);
    const extra=GARDEN_RIDDLES.olympiad.slice(tier*6,tier*6+6);
    // Interleave grade-specific reasoning and Olympiad problems. Use a
    // persistent cursor so restarting a lost round doesn't recycle a clue.
    const pool=ch===9?extra:bank.flatMap((q,i)=>[q,extra[i]]);
    record.puzzles ||= {};
    const group=ch===9?'tier'+st:key;
    const next=record.puzzles[group]??(ch===9?0:st*2);
    if(next%3===0){
      quizList=[progress.create(ch,st)];
      showProblem(0);
    }else{
      const index=Math.floor(next/3)*2+(next%3-1);
      quizList=pool;showProblem(index%pool.length);
    }
    record.puzzles[group]=(next+1)%(pool.length*1.5);save();
  }
  let retried=false;
  function nextDynamic(){
    quizList.push(progress.practice(ch,practiceStage()));
    showProblem(quizList.length-1);
  }
  function dynamicQuiz(cooperate=false){
    origin='lab';practice=true;quizList=[];quizMode=cooperate?'relay':'endless';
    relayScore=[0,0];quizGrade=chapters[ch].grade;nextDynamic();
  }
  function relayEnd(){
    modal('relay-result',icon('star')+'双人接力完成',
      '<p class="sub">两人首次独立答对 '+(relayScore[0]+relayScore[1])+' / 6 题</p>'+
      '<div class="relay-pets"><div>'+art('bud')+'芽芽队　'+relayScore[0]+' / 3</div><div>'+art('berry')+'莓莓队　'+relayScore[1]+' / 3</div></div>'+
      '<div class="actions">'+button('close','回地图','secondary')+button('relay','再接力一轮')+'</div>');
  }
  function showProblem(index) {
    lessonHint=retried=answered=false;problemIndex=index;problem=quizList[index];
    const active=quizMode==='endless'||quizMode==='relay';
    const label=active?(quizMode==='relay'?['芽芽队','莓莓队'][index%2]+'答题 · '+(index+1)+' / 6':'第 '+(index+1)+' 题')+
      ' · '+['热身','进阶','挑战'][problem.difficulty]:practice?quizGrade+' · '+(index+1)+' / '+quizList.length:'答对获得护盾，下一波选路线和奖励';
    modal('quiz',icon(practice?'book':'shield')+(practice?({base:'课内练习',review:'错题回顾',relay:'双人接力',endless:'天天新题',similar:'同类挑战',diagnose:'错步复核'}[quizMode]||'奥数探案'):'森林谜案'),
      '<p class="sub">'+label+'</p><div class="question"><b>'+problem.topic+'</b><p>'+problem.prompt+'</p>'+figureHtml(problem)+stepsHtml(problem)+'</div>'+
      '<div class="answers">'+problem.choices.map((s,i)=>'<button data-action="answer" data-index="'+i+'"><b>'+'ABCD'[i]+'</b><span>'+s+'</span></button>').join('')+'</div>'+
      '<div id="feedback" aria-live="polite">'+(problem.hint?'<div class="actions">'+button('clue',icon('bulb')+'看一条线索','secondary')+'</div>':'')+'</div>',practice);
  }
  function clue(wrong){
    if(!wrong)lessonHint=true;
    $('#feedback').innerHTML='<div class="analysis"><b>'+(wrong?'再想一次。':'线索　')+'</b>'+problem.hint+'</div>';
  }
  function answer(i){
    if(answered)return;
    const ok=i===problem.answer;
    if(!retried){
      const chapter=problem.chapter??(quizMode==='base'?viewed:quizMode==='case'?9:ch);
      progress.firstTry(problem,chapter,problem.stage??practiceStage(),ok,lessonHint);
      if(ok&&!lessonHint){
        if(quizMode==='relay')relayScore[problemIndex%2]++;
        if(practice)score(2);
      }
    }
    sfx(ok?'hit':'ouch');
    if(!ok&&!retried&&problem.hint){
      retried=true;
      const bad=$$('.answers button')[i];bad.disabled=true;bad.classList.add('wrong');
      clue(true);return;
    }
    answered=true;
    if(ok&&!practice){if(!retried)right++;shields++;status();}
    $$('.answers button').forEach((b,j)=>{
      b.disabled=true;
      if(j===problem.answer)b.classList.add('correct');else if(j===i)b.classList.add('wrong');
    });
    const response=ok?(practice?(!retried&&!lessonHint?'答对啦！金币 +2':'答对啦！'):'答对啦！护盾 +1'):'正确答案是 '+problem.choices[problem.answer]+'。';
    const last=problemIndex+1>=quizList.length;
    $('#feedback').innerHTML='<div class="analysis"><b>'+response+'</b>　'+problem.explanation+'</div><div class="actions">'+
      (practice?button('return-set',origin==='map'?'回到地图':origin==='report'?'学习手册':'换组题','secondary')+
        (quizMode==='relay'&&problemIndex===5?button('relay-end','接力结果'):quizMode==='relay'||quizMode==='endless'?button('new-question',quizMode==='relay'?'交换答题':'下一题'):
        (last?'':button('another','下一题'))):button('advance','选择奇遇与奖励'))+'</div>';
    $('#feedback button:last-child').focus({preventScroll:true});
    if($('#popup').scrollHeight>$('#popup').clientHeight)$('#feedback').scrollIntoView({block:'nearest'});
  }
  const perks={
    fuse:{title:'太阳花合成',desc:'两张卡合为一张增援卡',art:'sun'},
    guard:{title:'仙人掌护盾',desc:'进入首领战时护盾 +2',art:'cactus'},
    scout:{title:'莓莓侦察',desc:'解除首领的隐藏或换位',art:'berry'},
    rich:{title:'金果悬赏',desc:'本关通关额外得 15 金币',art:'acorn'},
    revive:{title:'时光草',desc:'抵消首领战首次失误',art:'bud'}
  };
  const shuffle=items=>{
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){const j=seed()%(i+1);[a[i],a[j]]=[a[j],a[i]];}
    return a;
  };
  function fork(){
    const pool=GardenCamp.games;
    // Rotate through the whole pool: each stage offers three different
    // activities, and a first visit to this island meets nine distinct ones.
    const n=pool.length, stride=Math.ceil(n/3), base=(ch*3+replay)%n;
    const keys=shuffle([0,1,2].map(i=>pool[(base+st+i*stride)%n].key));
    const options=shuffle(['guard','rich','revive']);
    const canMerge=GardenMath.fusions(makeWave(ch,st,2,replay)).length;
    const gifts=shuffle([canMerge?'fuse':options[1],'scout',options[0]]);
    modal('fork',icon('map')+'选一条路去追首领',
      '<p class="sub">任选一项完成，带上这条路的奖励进入首领战</p><div class="fork-cards">'+GardenCamp.choices(keys)+'</div>',false);
    $$('.fork-cards button').forEach((b,i)=>{
      const key=gifts[i],p=perks[key];
      b.dataset.perk=key;
      b.insertAdjacentHTML('beforeend','<div class="prize"><i>'+art(p.art)+'</i><b>'+p.title+'</b><small>'+p.desc+'</small></div>');
    });
  }
  function returnSet(){if(origin==='map')map(viewed);else if(origin==='report')report();else mystery();}
  function results(win){
    if(!started)return;
    started=false;
    const earned=!win?0:mission?Math.max(1,3-Math.min(1,Math.max(0,mission.paid-2))-misses-Number(usedHint)):1+Number(!misses)+Number(right===1);
    const key=stageKey(ch,st),before=Q.completed(record,ch);
    const next=Q.next(ch,st,!mission);
    let growth='',reward=null,stamp=false;
    if(win){
      if(mission?.level.field){
        stamp=!passport.stars(ch);
        passport.clear(ch);
      }
      if(mission&&GardenJourney.isCardStage(mission.level)){
        delete deck.runs[ch];
        reward=C.unlock(deck,ch);
      }
      if(mission?.buddy){
        const {buddy,leader}=mission;
        addXP(buddy,2);
        growth=names[buddy]+'经验 +2';
        if(leader&&leader!==buddy){
          addXP(leader,1);growth+='　'+names[leader]+'经验 +1';
        }
      }
      record.stars[key]=Math.max(record.stars[key]||0,earned);
      record.tries[key]=(record.tries[key]||0)+1;
      earnings=8+earned*2+chain+(perk==='rich'?15:0);
      record.last=next||[ch,st];
      log.petXP+=2;score(earnings);
    }
    sfx(win?'win':'ouch');
    const opened=win&&before<3&&Q.completed(record,ch)===3;
    modal('result',win?(mission?mission.level.title+' · 成功！':'守护成功！'):'再来一次吧',
      (win?'<div class="loot">'+GardenCamp.coin()+'金币 +'+earnings+'　伙伴经验 +2</div>':'')+
      (stamp?passport.prize(ch):reward?'<div class="prize8"><i>'+art(reward.art)+'</i><div><b>新卡入册 · '+reward.name+'</b><strong>'+reward.effect+
        '</strong><small>回到营地，点「我的卡组」换上</small></div></div>':'<div class="trophy">'+art(win?'acorn':'plum')+'</div>')+starLine(earned)+
      (mission?(win?'<p class="sub">'+(growth||'上阵植物已获得经验')+'</p>':''):
        '<p class="sub">'+chapters[ch].levels[st]+'　·　推理首次答对 '+right+' / 1</p>')+
      '<p class="summary">'+(!win?'爱心用完了。用提示找找合适的卡片组合吧。':mission?
        (mission.step.kind==='battle'?'守住了三条路，果园安全啦！':mission.summary):
        earned===3?'精准出击，解谜全对！':'再挑战一次，试试全程无失误、推理答对。')+'</p>'+
      (opened?'<div class="focus-line">'+GardenCamp.worlds[ch]+'的秘境开启了！</div>':'')+
      levelUp()+
      '<div class="actions">'+button(opened&&next?.[0]!==ch?'camp':'return-world','回地图','secondary')+button('restart','再玩一次',win?'secondary':'primary')+
      (win&&next?button('next','下一关'):'')+'</div>',false);
  }
  function swap(r){
    if(locked[r])return;
    selected=focusRow=-1;
    if(swapFrom<0)swapFrom=r;
    else{
      const a=w.lanes[swapFrom],b=w.lanes[r];
      [a.goal,b.goal]=[b.goal,a.goal];swapFrom=-1;
    }
    render();
    $$('.enemy .hp').forEach(n=>n.animate([{scale:'.72'},{scale:'1'}],{duration:280}));
  }
  function formula(r){
    if(w.rule==='link'&&r===1)return say(equation(r)+' = '+calc(r)+'　目标 '+w.total+' − '+w.lanes[0].goal+' − '+w.lanes[2].goal,'hint');
    say(equation(r)+(w.fog&&!locked[r]?' = ?':' = '+calc(r))+'　目标 '+w.lanes[r].goal,'hint');
  }
  // Expedition battles use the same board and controls as the campaign. Keep
  // a suspended campaign in memory and checkpoint only the expedition to disk.
  function battleState(){
    return {ch,st,wv,w,hearts,shields,misses,layout,locked,selected,focusRow,replay,swapFrom,
      guard,chain,perk,usedSkill,usedHint,firstHint,event,comboRows:[...comboRows||[]],
      promotions:[...promotions||[]]};
  }
  function loadBattle(state){
    ({ch,st,wv,w,hearts,shields,misses,layout,locked,selected,focusRow,replay,swapFrom,
      guard,chain,perk,usedSkill,usedHint,firstHint,event}=state);
    comboRows=new Set(state.comboRows);
    promotions=new Set(state.promotions);
  }
  function checkpoint(){
    voyage().active.board=JSON.parse(JSON.stringify(battleState()));
    save();
  }
  function leaveBattle(){
    sea=false;
    loadBattle(suspended);
    suspended=null;
  }
  function sailBattle(run){
    close();
    suspended=battleState();sea=true;
    const a=run.active;
    if(a.board)loadBattle(JSON.parse(JSON.stringify(a.board)));
    else loadBattle({ch:run.ch,st:a.stage,wv:a.kind==='battle'?0:2,w:E.board(run),
      hearts:run.hearts,shields:run.shields+Number(E.has(run,'armor')),misses:0,
      layout:[[],[],[]],locked:[false,false,false],selected:-1,focusRow:-1,replay:a.seed,
      swapFrom:-1,guard:0,chain:0,perk:'',usedSkill:'',usedHint:false,firstHint:false,event:null});
    show('battle');
    if(a.kind==='elite'&&!layout.flat().length)say('精英出没！每次失误受两次伤害。'+a.title.slice(0,2)+'规则。','hint');
  }
  function expedition(){
    const run=voyage()||(preview??=E.create(ch,seed(),teamShield()));
    if(run.active){
      if(run.active.kind==='puzzle')return seaPuzzle();
      if(run.active.kind==='nursery')return nursery();
      return sailBattle(run);
    }
    if(run.offer)return modal('boons',icon('sprout')+'选择远征强化',GardenAtlas.pick(run,run.offer),false);
    const nurseryNode=run.route[1].find(n=>n.kind==='nursery');
    if(nurseryNode&&run.step<=1&&Object.keys(names).every(id=>rank(id)===3)){
      Object.assign(nurseryNode,{kind:'rest',title:'泉水营地',desc:'恢复一颗心，获得一面盾',art:'house',gold:3});
    }
    modal('atlas','<i>'+GardenAtlas.emblem()+'</i>植物大远征',GardenAtlas.route(run,record.bestSail||0),false);
  }
  function nursery(){
    modal('nursery',icon('sprout')+'海角苗圃',
      '<p class="sub">选一株植物浇水，获得 2 点经验。4 点进化，12 点觉醒。</p>'+
      '<div class="seedlings">'+Object.keys(names).map(id=>{
        const lv=rank(id),xp=record.growth[id]||0;
        const next=lv===3?'已觉醒':xp+2>=(lv===1?4:12)?(lv===1?'可进化':'可觉醒'):xp+' → '+(xp+2);
        return '<button data-action="water" data-kind="'+id+'"><i>'+art(id)+'</i><b>'+names[id]+'</b><small>'+next+'</small></button>';
      }).join('')+'</div><div class="actions">'+button('camp','回营地','secondary')+button('retire','结束远征','secondary')+'</div>',false);
  }
  function water(id){
    const a=voyage()?.active;
    if(a?.kind!=='nursery'||!Object.hasOwn(names,id))return;
    const lv=rank(id);
    record.growth[id]=(record.growth[id]||0)+2;
    a.art=id;
    const change=rank(id)>lv?(lv===1?'进化成功，已可带队！':'觉醒成功，领队技能升级！'):'';
    land(0,true,names[id]+'获得 2 点经验。'+change);
  }
  function sail(index){
    const run=voyage()||preview;
    if(!run||!E.enter(run,index))return;
    record.expedition=run;preview=null;
    const a=run.active;
    if(a.kind==='chest'||a.kind==='rest')return land();
    if(a.kind==='puzzle')a.question=progress.create(run.ch,a.stage);
    save();expedition();
  }
  function seaPuzzle(){
    const run=voyage(),a=run.active,q=a.question;
    const retry=a.wrong!=null;
    modal('quiz sea-quiz',icon('bulb')+'远征 · 森林谜案',
      '<p class="sub">爱心 '+run.hearts+'　护盾 '+run.shields+'　'+(retry?'跟着线索再想一想，这次不扣爱心。':'首答正确获得护盾，答错受一次伤害。')+'</p>'+
      '<div class="question"><b>'+q.topic+'</b><p>'+q.prompt+'</p>'+figureHtml(q)+stepsHtml(q)+'</div><div class="answers">'+
      q.choices.map((s,i)=>'<button data-action="sea-answer" data-index="'+i+'" '+(a.wrong===i?'disabled class="wrong"':'')+'><b>'+'ABCD'[i]+'</b>'+s+'</button>').join('')+'</div>'+
      (retry||a.hint?'<div class="analysis">'+q.hint+'</div>':'')+
      '<div class="actions">'+button('camp','回营地','secondary')+(!a.hint&&!retry?button('sea-hint','看线索','secondary'):'')+button('retire','结束远征','secondary')+'</div>',false);
  }
  function seaAnswer(i){
    const run=voyage(),a=run.active,q=a.question;
    const ok=q.answer===i, first=a.wrong==null;
    if(first)progress.firstTry(q,run.ch,a.stage,ok,!!a.hint);
    if(!ok&&first){
      a.wrong=i;
      if(run.shields)run.shields--;else run.hearts--;
      if(!run.hearts)return endRun(false,q.explanation);
      save();seaPuzzle();sfx('ouch');return;
    }
    if(ok)return land(0,first,(first?'首次答对，护盾 +1！':'答对啦！')+q.explanation);
    // Keep the route open after a second mistake, but award no question gold.
    a.gold=0;
    land(0,false,'答案是 '+q.choices[q.answer]+'。'+q.explanation);
  }
  function land(extra=0,flawless=true,detail=''){
    const run=voyage(),a=run.active;
    let up='';
    if(sea){
      run.hearts=hearts;run.shields=shields;
      up=levelUp();
      if(w.found?.every(Boolean))detail='发现两种解法，额外获得 5 金币！';
      leaveBattle();
    }
    const value=E.complete(run,extra,flawless);
    record.bestSail=Math.max(record.bestSail||0,run.clears);
    if(a.kind==='boss')log.petXP+=2;
    score(value);
    show('camp');
    const title=a.kind==='boss'?'抵达第 '+run.island+' 岛！':a.kind==='rest'?'休整完毕':a.kind==='chest'?'发现宝藏！':a.kind==='nursery'?'浇水完成！':'通过'+a.title+'！';
    const note=a.kind==='rest'?'泉水补充了体力和护盾。':a.kind==='boss'?'击退首领，伙伴经验 +2。':'';
    modal('land',icon('flag')+title,
      '<div class="trophy">'+(a.kind==='chest'?GardenChests.art('#d85143',true):art(a.art))+'</div>'+
      '<div class="loot">'+GardenCamp.coin()+' +'+value+'　'+icon('heart')+run.hearts+'　'+icon('shield')+run.shields+'</div>'+
      (detail||note?'<div class="analysis">'+note+detail+'</div>':'')+
      up+
      '<div class="actions">'+button('camp','回营地','secondary')+button('expedition',run.offer?'选强化':'继续航行')+'</div>',false);
    sfx('win');
  }
  function boon(index){
    const run=voyage(),choice=E.choose(run,index);
    if(!choice)return;
    if(choice.key==='gift')for(const id of Object.keys(names))record.growth[id]=(record.growth[id]||0)+1;
    if(choice.key==='purse')score(15);
    save();show('camp');expedition();sfx('plant');
  }
  function retire(){
    if(!voyage())return camp();
    modal('retire',icon('flag')+'结束本次远征？',
      '<p class="sub">获得的金币、植物经验和纪录都会保留。航线与本次强化将清空。</p>'+
      '<div class="actions">'+button('retire-yes','结束远征','secondary')+button('retire-no','继续远征')+'</div>',false);
  }
  function endRun(retired=false,explanation=''){
    const run=voyage();
    delete record.expedition;
    save();camp();
    modal('voyage-end',icon('flag')+(retired?'远征归来':'爱心用完了，回港休息吧'),
      '<div class="trophy">'+GardenAtlas.emblem()+'</div><p class="summary">抵达第 '+run.island+' 岛 · 通过 '+run.clears+' 站 · 收获 '+run.coins+' 金币</p>'+
      (explanation?'<div class="analysis">'+explanation+'</div>':'')+
      '<div class="actions">'+button('camp','回营地','secondary')+button('expedition','再出发')+'</div>');
  }
  function dismiss(){
    if(openPanel==='pk-book'||openPanel==='pk-awards')return arcade();
    if(openPanel==='retire')return sea?close():expedition();
    if(['atlas','boons','land','nursery','quiz sea-quiz'].includes(openPanel))return camp();
    if(openPanel==='album'){if(origin==='map')map(viewed);else close();return;}
    if(openPanel==='quiz'&&practice){returnSet();return;}
    if(openPanel==='fork'||openPanel==='free-win')return;
    if(openPanel==='magic-pick')return captainPick?leader():magic();
    if(openPanel==='quiz'||openPanel==='result')return;
    if(openPanel==='map'&&!started&&surface!=='solo')return camp();
    close();
  }
  $('#popup').addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  document.addEventListener('click',e=>{
    if(busy||e.target.closest('.card')===lastDrop?.el&&performance.now()<lastDrop.until)return;
    const b=e.target.closest('[data-action]');
    if(!b||b.disabled)return;
    const {action,row,slot,card,index}=b.dataset;
    switch(action) {
      case 'card':return select(+card);
      case 'place':return plant(+row);
      case 'take':return take(+row,+slot);
      case 'hint':return hint();
      case 'plans':return plans();
      case 'aim':
        w.aim=+index;close();selected=focusRow=-1;render();
        if(layout.flat().length)say('已选'+(w.aim?'金币':'护盾')+'打法。可点「重排」重新分牌，或点「提示」查看一步。','hint');
        break;
      case 'reset':return reset();
      case 'fire':return fire();
      case 'answer':return answer(+index);
      case 'formula':formula(+row);break;
      case 'audio':record.sound=!record.sound;save();renderAudio();break;
      case 'swap':swap(+row);break;
      case 'home':if(surface==='camp')map(ch);else if(surface==='solo'){const secret=freeSpec.secret!=null;camp();if(!secret)arcade();}else camp();break;
      case 'return-world':if(record.last)[ch,st]=record.last;camp();break;
      case 'goto':if(started&&mission&&st===+index)resume();else start(ch,+index);break;
      case 'secret':secret();break;
      case 'enter-secret':if(Q.completed(record,ch)>=3)encounter(Q.secrets[ch],true,{secret:ch});break;
      case 'prev-grade':(started?map:setGrade)((ch+9)%10);break;
      case 'next-grade':(started?map:setGrade)((ch+1)%10);break;
      case 'arcade':arcade();break;
      case 'zone':zone=+index;arcade();break;
      case 'difficulty':park.difficulty=+index;save();arcade();break;
      case 'gallery':gallery();break;
      case 'medals':modal('pk-awards',icon('crown')+'乐园勋章',GardenPark.medals(park)+
        '<div class="actions">'+button('arcade','回乐园','secondary')+'</div>');break;
      case 'picture':encounter('nonogram',true,{picture:+index});break;
      case 'together':encounter('duel',true,{two:1});break;
      case 'detect':mystery();break;
      case 'passport9':openPassport(ch);break;
      case 'stamp9':openPassport(+index);break;
      case 'pin9':
        passport.pin(+index);
        $('.insignia').innerHTML=passport.emblem();
        openPassport(+index);break;
      case 'field9':start(+index,passport.index(+index));break;
      case 'deck8':deckBook();break;
      case 'garden':garden();break;
      case 'report':report();break;
      case 'buy':buy(b.dataset.item);break;
      case 'surprise':surprise();break;
      case 'review':origin='report';practiceSet(log.errors.slice(),'review','错题回顾');break;
      case 'drill':drill(+index);break;
      case 'magic':magic();break;
      case 'leader':leader();break;
      case 'activate':return activate();
      case 'captain':
        if(!plants.traits[b.dataset.kind]||rank(b.dataset.kind)<2)return;
        record.captain=b.dataset.kind;save();
        if(surface==='camp')show('camp');
        else if(surface==='battle')render();
        album();break;
      case 'expedition':expedition();break;
      case 'sail':sail(+index);break;
      case 'boon':return boon(+index);
      case 'water':return water(b.dataset.kind);
      case 'sea-hint':voyage().active.hint=true;save();seaPuzzle();break;
      case 'sea-answer':return seaAnswer(+index);
      case 'retire':retire();break;
      case 'retire-yes':endRun(true);break;
      case 'retire-no':dismiss();break;
      case 'skill-pick':pickMagic(b.dataset.kind);break;
      case 'add-extra':addExtra(+index);break;
      case 'endless':dynamicQuiz();break;
      case 'relay':dynamicQuiz(true);break;
      case 'relay-end':relayEnd();break;
      case 'new-question':nextDynamic();break;
      case 'camp':camp();break;
      case 'resume':resume();break;
      case 'solo':if(b.dataset.kind==='mystery')mystery();else encounter(b.dataset.kind,true);break;
      case 'again':encounter(freeKind,true,freeSpec.two?{two:3-freeSpec.two}:{});break;
      case 'journey':perk=b.dataset.perk;encounter(b.dataset.kind,false);break;
      case 'map':if(sea)help();else map(ch);break;
      case 'route':map(viewed,!mapClassic);break;
      case 'grade':map(+index,mapClassic);break;
      case 'level':start(viewed,+index,mapClassic);break;
      case 'restart':
        if(mission?.level.field)passport.clear(ch);
        if(mission&&GardenJourney.isCardStage(mission.level))delete deck.runs[ch];
        start(ch,st,!mission);break;
      case 'next':start(...record.last,!mission);break;
      case 'set-grade':setGrade(viewed);break;
      case 'help':help();break;
      case 'album':origin=openPanel==='map'?'map':'camp';album();break;
      case 'close':dismiss();break;
      case 'practice':origin='map';practiceSet(MATH_QUIZ[chapters[viewed].key],'base',chapters[viewed].grade);break;
      case 'case':practiceSet(GARDEN_RIDDLES.olympiad.slice(+index*6,+index*6+6),'case',['初阶','中阶','高阶'][index]);break;
      case 'diagnose':diagnose();break;
      case 'grade-quiz':practiceSet(GARDEN_RIDDLES[chapters[ch].key],'grade',chapters[ch].grade);break;
      case 'clue':clue(false);break;
      case 'return-set':returnSet();break;
      case 'another':showProblem(problemIndex+1);break;
      case 'advance':fork();break;
    }
    sfx();
  });
  let drag=null,lastDrop=null;
  $('#hand').addEventListener('pointerdown',e=>{
    const el=e.target.closest('.card:not(.used)');
    if(!el || busy || !e.isPrimary || e.button!==0)return;
    lastDrop=null;
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,el};
    el.setPointerCapture(e.pointerId);
  });
  document.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(!drag.ghost && Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>9){
      drag.ghost=document.createElement('div');drag.ghost.className='ghost';
      const c=w.cards[+drag.el.dataset.card];drag.ghost.innerHTML=art(c.art)+shown(c.label);
      document.body.append(drag.ghost);
    }
    if(!drag.ghost)return;
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.lane');
    $$('.lane').forEach(l=>l.classList.toggle('drop',el===l));
  });
  function finishDrag(e){
    if(!drag||e.pointerId!==drag.id)return;
    const {ghost,el}=drag;drag=null;
    if(ghost){
      ghost.remove();lastDrop={el,until:performance.now()+180};
      $$('.lane').forEach(l=>l.classList.remove('drop'));
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.lane');
      if(e.type==='pointerup'&&target&&!busy&&!openPanel)plant(+target.dataset.row,+el.dataset.card);
    }
  }
  document.addEventListener('pointerup',finishDrag);
  document.addEventListener('pointercancel',finishDrag);
  document.addEventListener('keydown',e=>{
    if(surface!=='battle'||busy||openPanel||e.repeat||e.altKey||e.ctrlKey||e.metaKey||drag)return;
    if(/^[1-8]$/.test(e.key)&&Number(e.key)<=w.cards.length)select(Number(e.key)-1);
    if(e.key==='Escape'){selected=focusRow=-1;render();}
    if(e.key.toLowerCase()==='h')hint();
  });
  init();
})();


