// Two plant pieces share a turn. The hint search runs the same rules as the board.
(() => {
  'use strict';
  const cells=Array.from({length:24},(_,i)=>i);
  const row=i=>Math.floor(i/6),col=i=>i%6;
  const distance=(a,b)=>Math.abs(col(a)-col(b))+Math.abs(row(a)-row(b));
  const neighbors=cells.map(p=>[p-1,p+1,p-6,p+6].filter(t=>t>=0&&t<24&&distance(t,p)===1));
  const turns=4;
  const maps=[
    {rocks:[2,15,19],water:[],fruit:[],foes:[['blue',10,4],['plum',23,6]],goal:'击退',prize:'松林小路畅通了，两位伙伴都平安无事！'},
    {rocks:[],water:[8,9,14,15],fruit:[5,23],foes:[['plum',4,4],['blue',22,4]],goal:'收集',prize:'两颗橡果都找到了，伙伴们一起回家啦！'},
    {rocks:[4,13,21],water:[8,16],fruit:[],foes:[['plum',9,4],['blue',20,4],['boss',11,12]],goal:'擒王',prize:'首领认输啦，两位伙伴守住了星光群岛！'}
  ];
  const names={cactus:'拳拳掌',mushroom:'魔法菇',blue:'蓝怪',plum:'紫怪',boss:'首领'};
  const hero=(sprite,pos,hp,reach,power)=>({sprite,pos,hp,reach,power,moved:false,done:false});
  const alive=unit=>unit.hp>0;
  const canHit=(actor,unit)=>alive(unit)&&distance(actor.pos,unit.pos)<=actor.reach;
  const over=s=>s.allies.some(u=>!alive(u))||s.turn>turns;
  const copy=s=>({...s,allies:s.allies.map(u=>({...u})),foes:s.foes.map(u=>({...u}))});
  const damage=(u,n)=>{u.hp=Math.max(0,u.hp-n);};

  function match(tier,variant){
    const map=maps[tier];
    const pos=p=>(variant-tier)%2?(3-row(p))*6+col(p):p;
    const rocks=map.rocks.map(pos),water=map.water.map(pos);
    const walls=new Set([...rocks,...water]);
    const start=()=>({
      turn:1,fruit:map.fruit.map(pos),
      allies:[hero('cactus',pos(6),8,1,4),hero('mushroom',pos(12),6,3,2)],
      foes:map.foes.map(([sprite,p,hp])=>({sprite,pos:pos(p),hp}))
    });
    const won=s=>tier===1?!s.fruit.length:!s.foes.some(u=>alive(u)&&(tier!==2||u.sprite==='boss'));
    // Return length and first step of each shortest walk. Units and terrain block walking,
    // but the mushroom's ranged spores can fly over any square.
    function paths(s,u,limit){
      const closed=new Set([...walls,u.pos]);
      for(const v of [...s.allies,...s.foes])if(alive(v))closed.add(v.pos);
      const paths=[{pos:u.pos,steps:0,first:u.pos}];
      for(const at of paths){
        if(at.steps===limit)break;
        for(const p of neighbors[at.pos])if(!closed.has(p)){
          closed.add(p);
          paths.push({pos:p,steps:at.steps+1,first:at.steps?at.first:p});
        }
      }
      return paths;
    }
    function enemyTurn(s){
      for(const foe of s.foes.filter(alive)){
        for(const at of paths(s,foe)){
          const target=s.allies.find(u=>distance(u.pos,at.pos)===1);
          if(!target)continue;
          foe.pos=at.first;
          if(at.steps<=1)damage(target,2);
          if(!alive(target))return;
          break;
        }
      }
      s.turn++;
      for(const u of s.allies)u.moved=u.done=false;
    }
    function choices(s,index){
      const u=s.allies[index];
      if(u.done)return [];
      const moves=u.moved?[]:paths(s,u,2).slice(1).map(({pos,steps,first})=>({index,pos,steps,first}));
      s.foes.forEach((v,target)=>{
        if(canHit(u,v))moves.push({index,pos:v.pos,target});
      });
      return moves;
    }
    function play(state,action){
      const s=copy(state);
      if(action.end)enemyTurn(s);
      else{
        const u=s.allies[action.index];
        if(action.steps){
          u.pos=action.pos;
          u.moved=true;
          s.fruit=s.fruit.filter(p=>p!==u.pos);
        }else{
          damage(s.foes[action.target],u.power);
          u.done=true;
        }
        // A teammate can finish the last reachable foe while a moved piece is waiting to fire.
        for(const ally of s.allies)if(ally.moved&&!s.foes.some(v=>canHit(ally,v)))ally.done=true;
      }
      return s;
    }
    // Explore attacks and moves towards the objective first. Limit costly searches
    // in lost positions on tablets, and let the player rewind a step in that case.
    function suggest(state){
      const visited=new Set();
      const end={end:true};
      function find(s){
        if(won(s))return true;
        if(over(s)||visited.size>=1800)return false;
        const key=[s.turn,...s.fruit,-1,...s.allies.flatMap(u=>[u.pos,u.hp,+u.moved,+u.done]),...s.foes.flatMap(v=>[v.pos,v.hp])].join();
        if(visited.has(key))return false;
        visited.add(key);
        const actions=[...choices(s,0),...choices(s,1)];
        const goals=tier===1?s.fruit:s.foes.filter(v=>alive(v)&&(tier!==2||v.sprite==='boss')).map(v=>v.pos);
        for(const a of actions){
          const u=s.allies[a.index];
          if(a.steps){
            a.rank=10-Math.min(...goals.map(p=>distance(a.pos,p)));
            if(s.fruit.includes(a.pos))a.rank+=30;
            if(s.foes.some(v=>canHit({...u,pos:a.pos},v)))a.rank+=tier===1?0:4;
          }else{
            const v=s.foes[a.target];
            a.rank=(u.power>=v.hp?26:15)+(v.sprite==='boss'?12:0);
          }
        }
        actions.sort((a,b)=>b.rank-a.rank);
        actions.push(end);
        return actions.find(a=>find(play(s,a)));
      }
      return find(state);
    }
    return {map,rocks,water,start,won,choices,play,suggest};
  }

  const rock='<svg viewBox="0 0 100 90" stroke-linejoin="round"><ellipse cx="50" cy="76" rx="43" ry="9" fill="#365425" opacity=".3"/><path fill="#9396a3" stroke="#4a4250" stroke-width="4" d="M10 66L23 29 54 15 75 27 85 60 67 76 25 75Z"/><path fill="#dcdad6" d="M25 31L54 18 71 28 52 39 33 40 15 58Z"/><path fill="#6f7184" d="M73 30L83 60 67 73 39 73 59 63 57 42Z"/><path fill="#a0d854" stroke="#467329" stroke-width="3" d="M21 33L27 23 40 21Q54 4 65 18L76 26Q75 36 57 32L48 38 40 33Q20 42 21 33Z"/><path fill="#b9b8b6" stroke="#4a4250" stroke-width="3" d="M60 74L67 59 85 54 95 71 86 79 67 79Z"/></svg>';
  const pond='<svg viewBox="0 0 100 90"><path fill="none" stroke="#beffff" stroke-width="4" stroke-linecap="round" d="M10 30q10 5 19 0t18 0M50 67q9 4 17 0t16 0"/><path fill="#9ad94e" stroke="#4b8c27" stroke-width="3" d="M61 36L83 34A23 15 0 1 1 67 22Z"/><path fill="#ffafcb" stroke="#c95185" stroke-width="2" d="M60 32Q45 33 43 20L53 22 58 10 65 21 76 17Q73 34 60 32Z"/></svg>';
  const icon=k=>'<i>'+gIcon(k)+'</i>';
  const button=(key,cls,label,body)=>'<button type="button" data-c7="'+key+'" class="'+cls+'" aria-label="'+label+'">'+body+'</button>';
  window.Harbor.chess=(board,{tier,variant,win,say,sound,art=GardenArt.svg})=>{
    const rules=match(tier,variant),{map}=rules,history=[];
    let state=rules.start(),selected=0;
    const pick=i=>board.querySelector('[data-c7="'+i+'"]');
    function draw(previous,action){
      const s=state,u=s.allies[selected],lost=over(s),won=rules.won(s);
      const actions=lost||won?[]:rules.choices(s,selected);
      const left=s.foes.filter(alive).length;
      const objective=[map.goal+' '+(2-left)+'/2',map.goal+' '+(2-s.fruit.length)+'/2','首领血量 '+s.foes.at(-1).hp][tier];
      const status='<div class="chess7-hud"><b>'+icon('flag')+'回合 '+Math.min(turns,s.turn)+' / '+turns+'</b><b>'+
        icon(['target','sprout','crown'][tier])+objective+'</b><b>'+icon('swords')+'怪兽走 1 格，近攻 2</b></div>';
      const grid=cells.map(p=>{
        const ally=s.allies.find(v=>v.pos===p),foe=s.foes.find(v=>alive(v)&&v.pos===p),unit=ally||foe;
        const action=actions.find(a=>a.pos===p),nut=s.fruit.includes(p);
        let label='第'+(row(p)+1)+'行第'+(col(p)+1)+'列',css='chess7-cell',html='';
        if(rules.rocks.includes(p)){html=rock;label+='，石头';}
        if(rules.water.includes(p)){html=pond;css+=' chess7-water';label+='，池塘';}
        if(nut){
          html='<span class="chess7-nut">'+art('acorn')+'</span>';
          label+='，橡果';
          if(unit)css+=' chess7-covered';
        }
        if(action?.steps){
          css+=' chess7-go';label+='，移动'+action.steps+'格';
          html+='<b class="chess7-count">'+action.steps+'</b>';
        }
        if(unit){
          const active=unit===u&&!u.done&&!lost&&!won;
          css+=ally?' chess7-friend':' chess7-monster';
          if(active)css+=' chess7-selected';
          if(unit.done)css+=' chess7-spent';
          if(action){css+=' chess7-hit';label+='，可攻击';}
          label+='，'+names[unit.sprite]+(ally?'体力':'血量')+unit.hp;
          html+='<span class="chess7-piece">'+art(unit.sprite)+'<b>'+unit.hp+'</b></span>';
          if(action)html+='<span class="chess7-attack">'+icon('swords')+'</span>';
          if(unit.done)html+='<span class="chess7-finished">'+icon('check')+'</span>';
        }
        return button(p,css,label,html);
      }).join('');
      const cards=s.allies.map((v,i)=>{
        const active=i===selected&&!v.done&&!lost;
        const label=names[v.sprite],status=v.done?'已行动':v.moved?'可攻击':'走 2 格';
        return button('pick'+i,'chess7-card'+(active?' chess7-active':v.done?' chess7-rest':''),label+'，'+status+'，射程'+v.reach+'格，伤害'+v.power,
          '<span>'+art(v.sprite)+'</span><b>'+label+'<small>'+status+'</small></b><strong>射程 '+v.reach+' 格　伤害 '+v.power+'</strong>');
      }).join('');
      const ready=s.allies.every(v=>v.done);
      const end=lost?button('back','chess7-end chess7-back','撤回上一步','撤回上步'):
        button('end','chess7-end'+(ready?' chess7-ready':''),'结束回合',icon('flag')+'结束回合');
      const result=lost?'<b class="chess7-lost">'+(s.turn>turns?'回合用完了':'伙伴需要休息')+'，撤回再试试！</b>':'';
      board.innerHTML='<div class="chess7-board chess7-map'+tier+'">'+status+'<div class="chess7-grid">'+grid+result+'</div>'+
        '<div class="chess7-tools">'+cards+end+'</div></div>';
      if(previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches)animate(previous,action);
    }
    function animate(before,action){
      const offset=(to,p)=>{
        const from=pick(p);
        return {transform:'translate('+(from.offsetLeft-to.offsetLeft)+'px,'+(from.offsetTop-to.offsetTop)+'px)'};
      };
      const arrive={transform:'translate(0,0)'};
      if(action.target!=null){
        const cell=pick(action.pos);
        const shot=document.createElement('span');
        shot.className='chess7-shot';
        cell.append(shot);
        shot.animate([offset(cell,before.allies[action.index].pos),arrive],{duration:165,easing:'ease-in',fill:'forwards'}).onfinish=()=>shot.remove();
      }
      const old=[...before.allies,...before.foes];
      [...state.allies,...state.foes].forEach((u,i)=>{
        const from=old[i],cell=pick(u.pos);
        let piece=cell.querySelector('.chess7-piece');
        if(!piece&&alive(from)){
          piece=document.createElement('span');
          piece.className='chess7-piece';
          piece.innerHTML=art(u.sprite);
          cell.append(piece);
          piece.animate([{opacity:1},{opacity:0,transform:'translateY(-30%) scale(.4)'}],{duration:320,delay:165,fill:'forwards'}).onfinish=()=>piece.remove();
        }
        if(u.pos!==from.pos){
          const route=[offset(cell,from.pos)];
          if(action.steps===2)route.push(offset(cell,action.first));
          cell.style.zIndex=3;
          piece.animate([...route,arrive],{duration:270,easing:'ease-out'});
        }
        if(from.hp>u.hp){
          const number=document.createElement('span');
          number.className='chess7-damage';
          number.textContent='−'+(from.hp-u.hp);
          number.style.animationDelay=action.end?'240ms':'165ms';
          cell.append(number);
        }
      });
    }
    function explain(){
      const s=state,u=s.allies[selected];
      if(over(s))return say('撤回上一步，或点「重来」重新布阵。');
      if(u.done)return say(s.turn===turns?'回合快用完了，试试撤回一步换个走法。':'两株植物都行动了。结束回合后，怪兽会走近并攻击。');
      if(u.moved)return say('点红框里的怪兽，'+names[u.sprite]+'可以造成 '+u.power+' 点伤害。');
      say(names[u.sprite]+'能走 2 格，蓝格数字是步数。'+(u.reach===1?'贴近怪兽再出拳！':'横竖相加不超过 3 格就能打！'));
    }
    function undo(){
      if(!history.length)return say('还没走棋，点蓝格移动吧。');
      ({state,selected}=history.pop());draw();explain();
    }
    function act(action){
      const last=state;
      history.push({state,selected});
      state=rules.play(state,action);
      const damageTaken=last.allies.reduce((sum,u,i)=>sum+u.hp-state.allies[i].hp,0);
      if(action.end)selected=0;
      else if(state.allies[selected].done&&!state.allies[1-selected].done)selected=1-selected;
      draw(last,action);
      sound(damageTaken?'ouch':action.end?'tap':action.steps?'plant':'hit');
      if(rules.won(state))return win(map.prize);
      if(action.end&&!over(state))return say((damageTaken?'怪兽反击，队伍体力共减少 '+damageTaken+' 点。':'怪兽没打中！')+'轮到你了，点植物换人。');
      explain();
    }
    board.onclick=e=>{
      const key=e.target.closest('[data-c7]')?.dataset.c7;
      if(!key||rules.won(state))return;
      board.querySelector('.chess7-tip')?.classList.remove('chess7-tip');
      if(key==='back')return undo();
      if(over(state))return;
      if(key==='end')return act({end:true});
      const index=state.allies.findIndex((v,i)=>v.pos===+key||key==='pick'+i);
      if(index>=0){
        if(state.allies[index].done)return say('这株植物已行动，下回合可以再出发。');
        selected=index;draw();sound();return explain();
      }
      const action=rules.choices(state,selected).find(a=>a.pos===+key);
      if(action)return act(action);
      const v=state.allies[selected];
      if(v.done)return explain();
      if(state.foes.some(u=>alive(u)&&u.pos===+key))return say('相距 '+distance(v.pos,+key)+' 格，'+names[v.sprite]+'的射程是 '+v.reach+' 格。先走近一点。');
      if(rules.water.includes(+key)||rules.rocks.includes(+key))return say('石头和池塘不能踩。绕开它们，横竖走。');
      explain();
    };
    draw();
    return {
      undo,
      reset(){state=rules.start();selected=0;history.length=0;draw();},
      hint(){
        const action=!over(state)&&rules.suggest(state);
        let key,text;
        if(!action){
          if(!pick('back'))board.querySelector('.chess7-hud').insertAdjacentHTML('beforeend',button('back','chess7-end chess7-back','撤回上一步','撤回上步'));
          key='back';text='这一步很难取胜，先撤回再换条路。';
        }else if(action.end){
          key='end';text='结束回合，让怪兽靠近。';
        }else if(action.index!==selected){
          key='pick'+action.index;text='先选'+names[state.allies[action.index].sprite]+'行动。';
        }else{
          key=action.pos;
          const v=state.allies[selected];
          text=action.steps?names[v.sprite]+'走 '+action.steps+' 格，落在闪光的位置。':
            '相距 '+distance(v.pos,action.pos)+' 格，点闪光的怪兽，打出 '+v.power+' 点伤害。';
        }
        pick(key).classList.add('chess7-tip');say(text);
      }
    };
  };
})();
