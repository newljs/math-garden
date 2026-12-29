// Keep a compact action log instead of serializing DOM, computed stats or rewards.
(() => {
  'use strict';
  const C=GardenCards;
  const isCardStage=q=>q.kind==='duel'||q.kind==='grove';
  const legal=(s,ids)=>Array.isArray(ids)&&ids.length<=5&&new Set(ids).size===ids.length&&
    ids.every(id=>C.hand(s).some(c=>c.id===id))&&C.preview(s,ids).spent<=C.stats(s).energy;
  function step(s,kind,arg){
    if(kind==='fire'&&Array.isArray(arg))return C.fire(s,arg);
    if(!Number.isInteger(arg)||arg<0||arg>2)return;
    if(kind==='path')return C.path(s,arg);
    if(kind==='bless')return C.bless(s,arg);
  }
  function recover(tier,deck,log){
    if(!Number.isInteger(log?.seed)||log.seed<0||!Array.isArray(log.slots)||log.slots.length!==3||
      new Set(log.slots).size!==3||!log.slots.every(id=>deck.owned.includes(id)&&!C.cards.slice(0,3).some(c=>c.id===id))||
      !Array.isArray(log.actions)||log.actions.length>150)return;
    let state=C.create(tier,log.seed,log.slots);
    const history=[];
    for(const action of log.actions){
      if(!Array.isArray(action))return;
      const next=step(state,action[0],action[1]);
      if(!next||next.phase==='won')return;
      history.push(state);state=next;
    }
    const selected=state.phase==='duel'&&legal(state,log.selected)?log.selected:[];
    return {seed:log.seed,slots:log.slots,state,actions:log.actions,history,selected};
  }
  function open(m,deck,save,seed){
    if(!isCardStage(m.step))return;
    const tier=m.step.tier,log=deck.runs[tier];
    const previous=recover(tier,deck,log);
    const data=previous||{seed,slots:deck.slots.slice(),state:C.create(tier,seed,deck.slots),actions:[],history:[],selected:[]};
    if(previous){
      m.paid=Number.isInteger(log.paid)?Math.max(0,log.paid):0;
      m.aid=Math.min(m.aid,Math.max(0,Number(log.aid)||0));
    }
    data.save=()=>{
      const {seed,slots,selected,actions}=data;
      deck.runs[tier]={seed,slots,selected,actions:actions.slice(),paid:m.paid,aid:m.aid};
      save();
    };
    data.save();
    return {m,data,resumed:!!previous};
  }
  const priority=['nova','blade','stone','shell','power','rain','pulse','fruit','spark'];
  function suggest(s){
    if(s.phase==='offer'){
      const ranks=s.offer.map(b=>priority.indexOf(b.id));
      return ['bless',ranks.indexOf(Math.min(...ranks))];
    }
    if(s.phase==='map'){
      const routes=s.route[s.step];
      return ['path',routes.findIndex(n=>!['elite','treasure'].includes(n.kind))];
    }
    return C.recommend(s);
  }
  // A risky fork may leave the next encounter unwinnable even on its first
  // turn. Only offer a rewind if the guide can finish from that checkpoint.
  function rescue(history){
    const last=history.at(-1)?.step;
    for(let i=history.length-1;i>=0;i--){
      let s=history[i];
      if(s.phase!=='map'&&!(s.phase==='duel'&&s.step===last))continue;
      while(s&&s.phase!=='won'){
        const plan=suggest(s);
        if(!plan)break;
        s=s.phase==='duel'?C.fire(s,plan):step(s,...plan);
      }
      if(s?.phase==='won')return i;
    }
    return 0;
  }
  function mount(board,{session,art,sound,say,win}){
    const {data:d,m,resumed}=session;
    const q=m.step,hero=m.leader||m.buddy;
    const ui={art,sound,act};
    let busy=false,finished=false;
    const plans=new WeakMap();
    function model(){
      const s=d.state;
      if(s.phase==='map'||s.phase==='offer')return {...s,title:q.title};
      return {...s,...C.stats(s),hero,heroName:GardenMath.names[hero],stage:s.route?'第 '+(s.step+1)+' 站':'',
        hand:C.hand(s),selected:d.selected,preview:C.preview(s,d.selected),lost:s.phase==='lost'};
    }
    function draw(){
      const v=model();
      if(v.phase==='map'||v.phase==='offer')GardenGrove.render(board,v,ui);
      else GardenDuel.render(board,v,ui);
    }
    function note(){
      const s=d.state;
      if(s.phase==='lost')return '体力用完了。撤回出击，试试多留一点能量防守。';
      if(s.phase==='offer')return '挑一个祝福。它只在这次冒险生效，遇到首领也能用。';
      if(s.phase==='map')return s.step===1?'选泉水恢复体力，或开宝箱多拿一个祝福。':
        s.step===3?'最后一站！带着收集的祝福挑战首领。':'普通路线更安全。打赢精英，可以选稀有祝福。';
      if(s.turn>5)return '对手正在变强，每回合多打 2 点。试试加法后接翻倍！';
      if(s.tier===0&&s.turn===1)return '先点萌芽拳，再点双生术。把攻击变成 2 份，最后点「出击」。';
      return '按出牌顺序计算攻击。敌攻 '+C.stats(s).intent+'，留意体力和护盾。';
    }
    function undo(){
      if(busy||finished)return;
      if(d.selected.length)d.selected=d.selected.slice(0,-1);
      else if(d.history.length){
        d.state=d.history.pop();
        const [kind,arg]=d.actions.pop();
        d.selected=kind==='fire'?arg:[];
      }else return say('还没有行动，先试试看吧！');
      draw();say(note());d.save();
    }
    async function act(kind,arg){
      if(busy||finished||!board.isConnected)return;
      if(kind==='undo')return undo();
      const s=d.state;
      if(kind==='card'){
        if(s.phase!=='duel')return;
        const remove=d.selected.includes(arg);
        const ids=remove?d.selected.filter(id=>id!==arg):[...d.selected,arg];
        if(!legal(s,ids))return say('能量不够了。再点一次已选牌可收回，或直接出击。');
        d.selected=ids;draw();sound('plant');
        const p=C.preview(s,ids);
        say(remove?'已收回'+C.byId[arg].name+'。可以重新安排出牌顺序。':
          C.byId[arg].desc+(p.damage>=s.enemyHp?'这次出击就能获胜！':p.spent===C.stats(s).energy?'能量用完了，点「出击」。':''));
        d.save();return;
      }
      if(kind==='fire')arg=d.selected;
      const t=step(s,kind,arg);
      if(!t)return;
      if(kind==='fire'){
        busy=true;
        board.classList.add('du8-moving');
        sound('fire');
        try{await GardenDuel.animate(board,model());}
        finally{busy=false;board.classList.remove('du8-moving');}
        if(!board.isConnected)return;
      }
      d.actions.push([kind,arg]);d.history.push(s);
      d.state=t;d.selected=[];
      sound(t.phase==='lost'?'ouch':kind==='fire'?'hit':'plant');
      if(t.phase==='won'){
        finished=true;
        // Leave the pre-victory checkpoint intact until the shared result dialog
        // awards the permanent card, stars and coins in one local save.
        draw();
        win((s.route?'穿过四站，':'')+'用了 '+t.rounds+' 回合，剩余 '+t.hp+' 点体力！');
        return;
      }
      d.save();draw();
      if(kind==='fire'&&t.phase==='duel'){
        const p=C.preview(s,arg);
        say('打出 '+p.damage+' 点伤害，'+(p.incoming?'受到 '+p.incoming+' 点反击。':'挡住了反击！')+
          (t.turn>5?'敌攻每回合增加 2 点。':'新一回合，能量补满了。'));
      }else if(kind==='bless')say('获得「'+s.offer[arg].title+'」，'+s.offer[arg].desc+'。选下一站吧！');
      else say(note());
    }
    function hint(){
      const s=d.state;
      d.save();
      if(board.querySelector('.gv8-inventory'))draw();
      const guide=(selector,text)=>{
        board.querySelector('.guide8')?.classList.remove('guide8');
        board.querySelector(selector)?.classList.add('guide8');say(text);
      };
      if(s.phase==='lost')return guide('[data-back8]','先撤回上回合，想想怎么挡住反击。');
      if(!plans.has(s))plans.set(s,suggest(s));
      const plan=plans.get(s);
      if(s.phase==='map')return guide('[data-path8="'+plan[1]+'"]','前往「'+s.route[s.step][plan[1]].title+'」，留些体力给首领。');
      if(s.phase==='offer')return guide('[data-bless8="'+plan[1]+'"]','试试「'+s.offer[plan[1]].title+'」，'+s.offer[plan[1]].desc+'。');
      if(!plan){
        let b=board.querySelector('.journey8-rewind');
        if(!b){
          b=document.createElement('button');b.className='journey8-rewind secondary';
          const i=rescue(d.history),target=d.history[i];
          if(!target)return say('试试重来，或在帮助里开新局。');
          b.textContent=target.phase==='map'?'回到第 '+(target.step+1)+' 站选路':'回到第 '+target.turn+' 回合';
          b.onclick=()=>{
            if(busy||finished)return;
            d.state=target;d.selected=[];d.actions.length=i;d.history.length=i;
            d.save();draw();say(note());
          };
          board.append(b);
        }
        return guide('.journey8-rewind','体力不够了。点亮框按钮，回到还有机会取胜的地方。');
      }
      const ids=d.selected;
      if(ids.some((id,i)=>id!==plan[i])){
        const id=ids.at(-1);
        return guide('[data-card8="'+id+'"]','先收回「'+C.byId[id].name+'」，调整出牌顺序。');
      }
      const next=plan[ids.length];
      if(next)return guide('[data-card8="'+next+'"]','点「'+C.byId[next].name+'」。'+C.byId[next].desc);
      guide('[data-fire8]','点「出击」，打出 '+C.preview(s,ids).damage+' 点伤害。');
    }
    function reset(){
      if(busy||finished)return;
      d.state=C.create(q.tier,d.seed,d.slots);d.selected=[];d.history=[];d.actions=[];
      d.save();draw();say(note());
    }
    draw();say((resumed?'接着上次玩。':'')+note());
    return {hint,undo,reset,busy:()=>busy};
  }
  window.GardenJourney={isCardStage,open,suggest};
  Harbor.duel=Harbor.grove=mount;
})();
