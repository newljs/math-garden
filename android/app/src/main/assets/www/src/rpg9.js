// Crystal quest. Search the same short, acyclic action tree used by the player.
(() => {
  'use strict';
  const levels=[
    {king:'风车王',hp:18,atk:4,def:1,heal:8,box:10,spring:3,rocks:[4,7,14],
      foes:[[2,10,4],[12,13,5],[9,25,6]]},
    {king:'藤谷王',hp:27,atk:5,def:1,heal:10,box:11,spring:2,rocks:[3,10,12,14],
      foes:[[1,15,6],[7,19,5],[13,20,5],[4,33,8]]},
    {king:'云顶王',hp:30,atk:6,def:2,heal:12,box:6,spring:4,rocks:[10,12,14],
      foes:[[2,17,6],[11,21,8],[13,25,7],[9,44,9]]},
    {king:'遗迹王',hp:42,atk:7,def:2,heal:14,box:12,spring:3,rocks:[4,7,10,14],
      foes:[[2,20,6],[11,26,8],[13,28,8],[9,40,10]]}
  ];
  const names=['蓝角球','紫毛团','火球兽'];
  const positions=Array.from({length:15},(_,i)=>i);
  const col=p=>p%5,row=p=>Math.floor(p/5);
  const near=positions.map(p=>positions.filter(q=>Math.abs(col(p)-col(q))+Math.abs(row(p)-row(q))===1));
  function world(tier,variant){
    const level=levels[tier];
    const cell=p=>(variant-tier)%2?col(p)+5*(2-row(p)):p;
    const rocks=level.rocks.map(cell);
    const need=level.foes.length-1;
    const monsters=level.foes.map(([p,hp,atk],i)=>({
      id:i===need?'king':'foe'+i,p:cell(p),hp,atk,
      name:i===need?level.king:names[i],art:i===need?'boss':['blue','plum','blue'][i]
    }));
    const initial={p:5,hp:level.hp,atk:level.atk,def:level.def,count:0,accepted:false,gear:'',drank:false,cleared:[]};
    function sites(s){
      const out=monsters.filter(m=>!s.cleared.includes(m.id));
      if(!s.accepted)out.push({id:'quest',name:'太阳花',p:cell(0)});
      if(!s.gear)out.push({id:'box',name:'装备箱',p:cell(level.box)});
      if(!s.drank)out.push({id:'spring',name:'泉水',p:cell(level.spring)});
      return out;
    }
    function paths(s,targets){
      const blocked=new Set(targets.map(t=>t.p));
      const routes={[s.p]:[s.p]},queue=[s.p];
      for(const p of queue)for(const q of near[p]){
        if(routes[q]||rocks.includes(q))continue;
        routes[q]=routes[p].concat(q);
        if(!blocked.has(q))queue.push(q);
      }
      return routes;
    }
    function options(s){
      const targets=sites(s),routes=paths(s,targets);
      return targets.map(t=>{
        const hits=t.hp?Math.ceil(t.hp/s.atk):0;
        const loss=hits?(hits-1)*Math.max(0,t.atk-s.def):0;
        const reason=!s.accepted&&t.id!=='quest'?'先接委托':t.id==='king'&&s.count<need?'还差 '+(need-s.count)+' 颗水晶':
          !routes[t.p]?'路被挡住了':loss>=s.hp?'体力不足':t.id==='spring'&&s.hp===level.hp?'体力已满':'';
        return {...t,hits,loss,reason,route:routes[t.p]};
      });
    }
    function apply(s,t,action){
      const next={...s,p:t.p};
      if(t.id==='quest')next.accepted=true;
      if(t.id==='box'){
        next.gear=action;
        if(action==='sword')next.atk+=3;else next.def+=2;
      }
      if(t.id==='spring'){
        next.drank=true;
        next.hp=Math.min(level.hp,s.hp+level.heal);
      }
      if(t.hp){
        next.hp-=t.loss;
        next.cleared=s.cleared.concat(t.id);
        if(t.id!=='king'){next.count++;next.atk++;}
      }
      return next;
    }
    const choices=t=>t.id==='box'?['sword','shield']:[t.id];
    function suggest(s){
      let best=null;
      for(const t of options(s)){
        if(t.reason)continue;
        for(const action of choices(t)){
          const next=apply(s,t,action);
          const hp=t.id==='king'?next.hp:suggest(next)?.hp;
          if(hp&&(!best||hp>best.hp))best={target:t.id,action,hp};
        }
      }
      return best;
    }
    return {level,initial,need,rocks,options,apply,choices,suggest};
  }
  const gem='<svg viewBox="0 0 64 64" stroke="#48265e" stroke-width="4" stroke-linejoin="round"><path d="M6 25 18 8H46L58 25 32 58Z" fill="#7afaff"/><path d="M7 25H57L32 56Z" fill="#426cee"/><path d="M22 25 32 9 42 25 32 55Z" fill="#31d4ff" stroke-width="2.5"/><path d="M16 20 21 13H25" fill="none" stroke="white" stroke-linecap="round"/></svg>';
  const spring='<svg viewBox="0 0 120 102" stroke-linejoin="round" stroke-linecap="round">'+
    '<ellipse cx="60" cy="71" rx="55" ry="24" stroke="#535156" stroke-width="4" fill="#bab8a6"/><ellipse cx="60" cy="64" rx="55" ry="23" stroke="#535156" stroke-width="4" fill="#ffebb1"/><ellipse cx="60" cy="66" rx="47" ry="17" fill="#38c7e9" stroke="#277398" stroke-width="3"/>'+
    '<path d="M25 62L18 39 34 19 55 16 68 5 90 13 102 40 90 60Z" fill="#8398a1" stroke="#43414c" stroke-width="4"/><path d="M26 37 36 21 56 19 68 8 84 13 72 25 54 25 48 37Z" fill="#bacbd4"/>'+
    '<path d="M17 37Q8 26 24 21Q29 5 50 12Q71 -9 92 9Q111 12 103 29Q90 35 85 22Q78 27 69 20L42 30Q38 44 17 37" stroke="#427130" stroke-width="3" fill="#96dd45"/>'+
    '<path d="M44 66Q56 52 47 33Q44 24 60 24Q79 24 76 35Q69 50 83 66" fill="#46ceff" stroke="#216887" stroke-width="3"/><path d="M54 33Q61 49 54 58M66 38 68 52M37 65Q37 60 45 62Q53 57 58 64Q64 59 73 62Q83 55 87 62M55 74H77M22 70H36" stroke="white" stroke-width="5" fill="none"/></svg>';
  const svg=(x,y,k,body)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>';
  const pine='<ellipse rx="52" ry="14" fill="#28683c" opacity=".45"/><path d="M-9 -53H10L15 0Q0 7 -16 0Z" fill="#a8683a" stroke="#624326" stroke-width="5"/>'+
    '<path d="M0 -119Q-9 -116 -35 -81L-20 -83 -48 -46 -31 -48 -59 -14Q-25 -8 0 -26Q32 -10 59 -15L31 -48 49 -46 20 -83 35 -81Q8 -116 0 -119Z" fill="#239162" stroke="#1a5a42" stroke-width="5"/>'+
    '<path d="M0 -115L-29 -84 -18 -86 -40 -53 -28 -55 -48 -24Q-14 -28 -3 -60L0 -32 23 -36 8 -64 23 -63 7 -92 20 -89Z" fill="#60c74a"/><path d="M0 -115L-30 -84 -19 -86 -31 -70 -5 -85 9 -82 4 -95 18 -93Z" fill="#c2ed73"/>';
  const mill='<path d="M-40 54 -26 -28Q0 -60 26 -28L40 54Z" fill="#fff1b6" stroke="#713f2b" stroke-width="5"/><path d="M-34 -22 -3 -59Q0 -62 3 -59L35 -22Q0 -13 -34 -22" fill="#ef5737" stroke="#713f2b" stroke-width="5"/><path d="M-12 54V36A12 12 0 0 1 12 36V54" fill="#a15e36" stroke="#713f2b" stroke-width="4"/>'+
    [0,90,180,270].map(a=>'<g transform="translate(0 -16) rotate('+(a+35)+')"><path d="M0 0V-60H-21L-16 -20H0" fill="#fff9d7" stroke="#673827" stroke-width="4"/><path d="M-15 -49H-3M-13 -35H-3" stroke="#d4ad7c" stroke-width="4"/></g>').join('')+
    '<circle cy="-16" r="9" fill="#ffc730" stroke="#783f26" stroke-width="4"/>';
  const ruin='<path d="M-56 48H56V63H-56ZM-46 48V-31L-24 -43 -17 -19V48ZM12 48V-55H46V48ZM5 -55H53V-69H5Z" fill="#d3c7ba" stroke="#584759" stroke-width="5"/>'+
    '<path d="M40 -46V44M-26 -19V40" stroke="#958699" stroke-width="8"/><path d="M-60 39Q-65 23 -47 21Q-38 11 -19 32Q4 26 -1 48H-51Z M19 -62Q23 -88 37 -74Q62 -79 56 -52Q42 -33 40 -61Z" fill="#96bf43" stroke="#487741" stroke-width="4"/>';
  const bush='<path d="M-30 0Q-47 -22 -22 -27Q-18 -45 -1 -41Q12 -57 23 -33Q39 -36 34 -15Q44 -5 25 2Z" fill="#26874f" stroke="#245f36" stroke-width="3"/><path d="M-30 -16Q-36 -26 -16 -25Q-17 -41 0 -36Q12 -55 21 -27Q31 -32 29 -21Q4 -28 -4 -15Q-19 -21 -30 -16" fill="#8bd94a"/>';
  const xy=p=>[100+col(p)*200,90+row(p)*180];
  const coords=p=>xy(p).join(' ');
  function terrain(tier,rocks){
    const trails=[],pads=[],items=[];
    for(const p of positions){
      const [x,y]=xy(p);
      if(rocks.includes(p)){
        const grove=svg(29,46,1,pine)+svg(-35,61,.81,pine)+svg(41,65,.68,bush);
        const landmark=tier===0?mill:ruin;
        const feature=p===rocks[0]&&tier!==1?landmark+svg(-41,66,.75,bush):grove;
        items.push(svg(x,y,1.05,feature));continue;
      }
      for(const q of near[p])if(q>p&&!rocks.includes(q))trails.push('M'+coords(p)+'L'+coords(q));
      pads.push(svg(x,y,1,'<ellipse cy="4" rx="67" ry="55" fill="#d6934e" stroke="#986238" stroke-width="3"/><ellipse cy="-5" rx="66" ry="53" fill="#ffdf9d" stroke="#dbab58" stroke-width="3"/><ellipse cy="-8" rx="54" ry="41" fill="#ffe9b6" stroke="#efc779" stroke-width="3"/><ellipse rx="10" ry="8" fill="#da9c5b"/>'));
    }
    const blossoms=Array.from({length:45},(_,i)=>{
      const x=(i*363)%1020,y=177*(i%4)+(i%5)*9-10;
      return svg(x,y,.66+(i%3)*.2,'<path d="M0 10Q-12 9 -15 -3Q-4 -3 0 6Q9 -5 16 0Q9 12 0 10" fill="#509437"/><path d="M1 -10q-5 -14 -10 -2q-9 4 0 8q5 12 10 1q9 9 10 -3q10 -10 -10 -4" fill="'+(i%2?'#ff8fa8':'#fff5d5')+'"/><circle cy="-7" r="4" fill="#ffb600"/>');
    }).join('');
    const fringe=Array.from({length:19},(_,i)=>svg(i*57,555-(i%3)*7,1.1,bush)+svg(1010-i*58,14+(i%4)*5,.85,bush)).join('');
    const d=trails.join('');
    return '<svg class="r9-land" viewBox="0 0 1000 540" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">'+
      '<g class="r9-flora">'+fringe+blossoms+'</g>'+
      ['#b57637','#f8cc79','#ffeaaf'].map((color,i)=>'<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+[48,41,8][i]+'" '+(i===2?'stroke-dasharray="12 21"':'')+'/>').join('')+
      pads.join('')+'<g class="r9-flora">'+items.join('')+'</g></svg>';
  }
  const icon=name=>'<i>'+(name==='gem'?gem:gIcon(name))+'</i>';
  const place=p=>'style="left:'+(10+20*col(p))+'%;top:'+((row(p)+.5)*100/3)+'%"';
  const actionLabel={quest:'接受委托',spring:'喝泉水',sword:'攻击 +3',shield:'防御 +2',back:'撤回一步'};
  function mount(board,{tier,variant,say,win,sound,art=GardenArt.svg,session}){
    const rules=world(tier,variant),{level,need}=rules;
    const background=terrain(tier,rules.rocks);
    let state=rules.initial,selected='quest',busy=false,finished=false;
    const states=[],moves=[];
    const options=()=>rules.options(state);
    const save=()=>session?.save(moves.slice());
    function perform(t,action){
      moves.push(action);states.push(state);
      state=rules.apply(state,t,action);
      selected='';
    }
    for(const action of session?.moves||[]){
      const t=options().find(t=>!t.reason&&rules.choices(t).includes(action));
      if(!t||t.id==='king')break;
      perform(t,action);
    }
    const portrait=t=>t.art?art(t.art):t.id==='box'?GardenChests.art('#ec5736',false):
      t.id==='quest'?art('sun'):spring;
    function title(t){
      if(t.hp)return t.name+' · 要打 '+t.hits+' 次';
      if(t.id==='quest')return '太阳花的委托';
      if(t.id==='spring')return '林中泉水 · 仅一次';
      return '选一件装备';
    }
    function description(t){
      if(t.hp)return t.hits===1?'一击获胜，不会受到反击。':
        '损失 ('+t.atk+' − '+state.def+') × '+(t.hits-1)+' = '+t.loss;
      if(t.id==='quest')return '请帮我找齐水晶，打败'+level.king+'！';
      if(t.id==='spring')return '回复 '+level.heal+' 点体力，最多补到 '+level.hp+'。';
      return '全程有效，只能选一件。';
    }
    function note(t){
      if(t.reason)return t.reason+'。'+(t.id==='king'&&state.count<need?'先打败小怪，集齐水晶吧！':
        t.loss>=state.hp?'换个目标，或者找泉水补给。':'点亮起的小路旁的目标。');
      if(t.hp)return '我方每次打 '+state.atk+' 点。怪兽体力 '+t.hp+'，'+(t.hits===1?'一击就能获胜！':
        '要打 '+t.hits+' 次。对手会反击 '+(t.hits-1)+' 次。');
      if(t.id==='box')return '宝剑能减少出手次数，盾牌能减少每次反击的伤害。';
      if(t.id==='spring')return '泉水只能喝一次。现在喝能补回 '+Math.min(level.heal,level.hp-state.hp)+' 点体力。';
      return '点「接受委托」，再点地图上的目标。芽芽会沿小路走过去。';
    }
    const intro=()=>!state.accepted?'先接下太阳花的委托。点地图上的怪兽可查看战斗损失。':
      state.count===need?'水晶集齐了！看看体力够不够挑战'+level.king+'。':
      '每击败一只小怪就能拿到一颗水晶，攻击也会加 1 点。';
    const button=(name,label,cls='')=>'<button type="button" class="r9-act '+cls+'" data-r9-action="'+name+'">'+label+'</button>';
    function footer(t){
      if(finished)return '<div class="r9-success">'+icon('crown')+'委托完成！'+icon('crown')+'</div>';
      if(!t)return '<i class="r9-face">'+art('sun')+'</i><div class="r9-text"><b>太阳花的委托</b><span>'+
        (state.count===need?'水晶集齐啦，快去挑战'+level.king+'！':'点亮起的目标，沿小路寻找水晶。')+'</span></div><b class="r9-level">'+icon('gem')+state.count+' / '+need+'</b>';
      const actions=t.reason?'<strong class="r9-caution">'+t.reason+'</strong>':t.id==='box'?
        button('sword',icon('swords')+actionLabel.sword)+button('shield',icon('shield')+actionLabel.shield,'r9-blue'):
        button(t.id,actionLabel[t.id]||'挑战');
      return '<i class="r9-face '+t.id+'">'+portrait(t)+'</i><div class="r9-text"><b>'+title(t)+'</b><span>'+description(t)+'</span></div>'+actions;
    }
    function token(t){
      const cls='r9-token '+t.id+(t.reason?' r9-locked':'')+(t.id===selected?' r9-selected':'');
      const info=t.hp?icon('heart')+t.hp+icon('swords')+t.atk:t.id==='spring'?icon('heart')+'+'+level.heal:t.id==='quest'?'委托':'装备';
      return '<button type="button" class="'+cls+'" data-r9-target="'+t.id+'" '+place(t.p)+' aria-pressed="'+(t.id===selected)+
        '" aria-label="'+t.name+(t.hp?'，体力 '+t.hp+'，攻击 '+t.atk:'')+(t.reason?'，'+t.reason:'')+'"><i class="r9-figure">'+portrait(t)+'</i><b>'+info+'</b>'+
        (t.hp&&t.id!=='king'?'<i class="r9-gem">'+gem+'</i>':t.id==='quest'?'<em>!</em>':'')+'</button>';
    }
    function draw(){
      const targets=options(),t=targets.find(t=>t.id===selected);
      const path=t?.route&&!t.reason?'<svg class="r9-trace" viewBox="0 0 1000 540" preserveAspectRatio="none"><path d="M'+t.route.map(coords).join(' L')+'" fill="none" stroke-linecap="round" stroke="#fff" stroke-width="16" stroke-dasharray="2 28"/></svg>':'';
      board.innerHTML='<div class="r9 r9-zone'+tier+'">'+
        '<div class="r9-stats"><span><i>'+art('bud')+'</i>'+ (state.count+1)+' 级</span>'+
        '<b aria-label="体力">'+icon('heart')+state.hp+' / '+level.hp+'</b><b>'+icon('swords')+'攻 '+state.atk+'</b><b>'+icon('shield')+'防 '+state.def+'</b><b>'+icon('gem')+state.count+' / '+need+'</b></div>'+
        '<div class="r9-map">'+background+path+targets.map(token).join('')+
        '<div class="r9-hero" '+place(state.p)+'><i>'+art('bud')+'</i>'+(state.gear?icon(state.gear==='sword'?'swords':'shield'):'')+'<b>芽芽</b></div>'+
        '</div><div class="r9-talk">'+footer(t)+'</div></div>';
    }
    function undo(){
      if(busy||finished)return;
      if(!moves.length)return say('还没出发。先接下太阳花的委托吧！');
      state=states.pop();moves.pop();selected=state.accepted?'':'quest';
      save();draw();say('已撤回。'+intro());
    }
    function reset(){
      if(busy||finished)return;
      moves.length=states.length=0;
      state=rules.initial;selected='quest';
      save();draw();say(intro());
    }
    function hint(){
      if(busy||finished)return;
      if(board.querySelector('[data-r9-action="back"]'))return;
      const plan=rules.suggest(state);
      board.querySelector('.tip9')?.classList.remove('tip9');
      if(!plan){
        selected='';draw();
        board.querySelector('.r9-talk').innerHTML='<div class="r9-text"><b>换个办法吧！</b><span>体力不够坚持到最后。</span></div>'+button('back',actionLabel.back,'tip9');
        say('点「撤回一步」，想想先打谁，什么时候补给。');return;
      }
      const t=options().find(t=>t.id===plan.target);
      const action=selected===t.id,key=action?plan.action:plan.target;
      board.querySelector('[data-r9-'+(action?'action':'target')+'="'+key+'"]').classList.add('tip9');
      say(action?plan.action==='shield'?'试试盾牌，每次反击少损失 2 点体力。':
        plan.action==='sword'?'选宝剑，攻击加 3 点，有机会少挨一次反击。':t.hp?'这次损失 '+t.loss+' 点体力，打赢后还剩 '+(state.hp-t.loss)+' 点。':note(t):
        '点「'+t.name+'」。'+(t.id==='box'?'选好装备再去战斗。':t.id==='spring'?'先补充体力再战。':'先看看要打几次。'));
    }
    async function animate(t){
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const hero=board.querySelector('.r9-hero');
      if(!hero?.animate)return;
      const frames=t.route.map(p=>({left:(10+20*col(p))+'%',top:((row(p)+.5)*100/3)+'%'}));
      const walking=hero.animate(frames,{duration:Math.min(630,135*(frames.length-1)),fill:'forwards'});
      await walking.finished;
      if(!board.isConnected)return;
      const token=board.querySelector('[data-r9-target="'+t.id+'"]');
      if(t.hp)sound('hit');
      await token.animate([{scale:1},{scale:1.1,rotate:'-12deg'},{scale:.4,rotate:'10deg',opacity:0}],{duration:210}).finished;
    }
    board.onclick=async e=>{
      if(busy||finished)return;
      const b=e.target.closest('button');
      if(!b)return;
      const {r9Action:action,r9Target:target}=b.dataset;
      if(action==='back')return undo();
      if(target){
        const t=options().find(t=>t.id===target);
        if(!state.accepted&&target!=='quest')return say('点右下方的「接受委托」，再去探险。');
        selected=target;draw();sound('tap');say(note(t));return;
      }
      const t=options().find(t=>t.id===selected&&!t.reason&&rules.choices(t).includes(action));
      if(!t)return;
      busy=true;board.classList.add('busy9');
      sound('plant');
      try{await animate(t);}finally{busy=false;board.classList.remove('busy9');}
      if(!board.isConnected)return;
      perform(t,action);finished=t.id==='king';draw();
      if(finished){
        win('芽芽收集了 '+need+' 颗水晶，击败'+level.king+'，还剩 '+state.hp+' 点体力！');return;
      }
      save();
      say(action==='quest'?(tier===3?'装备箱被挡住了。想想先击败哪只怪兽能拿到它。':'委托接好啦！点装备箱选宝剑或盾牌。'):
        action==='spring'?'泉水用完了，体力恢复到 '+state.hp+' 点。':t.hp?
        '击败'+t.name+'，获得一颗水晶，攻击 +1！'+(state.count===need?'可以挑战首领了。':''):
        (action==='sword'?'装备宝剑，攻击 +3。':'装备盾牌，防御 +2。')+'点一只怪兽看看。');
    };
    draw();say((moves.length?'接着上次玩。':'')+intro());
    return {undo,reset,hint,busy:()=>busy};
  }
  window.Harbor.rpg=mount;
})();
