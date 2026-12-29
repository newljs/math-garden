// Each round has a planting phase, a volley, then a march. The hint planner and
// the animated board resolve exactly the same immutable round snapshots.
(() => {
  'use strict';
  const seeds = [
    {art:'bud',name:'芽芽',cost:3,power:2,reach:2,label:'近攻',color:'#83e538'},
    {art:'berry',name:'莓莓',cost:6,power:3,reach:5,label:'远攻',color:'#ff5466'},
    {art:'mushroom',name:'魔法菇',cost:5,power:2,reach:2,label:'群攻',color:'#cf82ff'}
  ];
  // A tile is column × 10 + row. Each entry in the queue is [round, health].
  const maps = [
    {road:[1,11,21,31,32,42,52,62],beds:[10,22,30,41,53],
      sun:6,gain:1,speed:1,queue:[[0,5],[2,7],[4,9],[6,12]]},
    {road:[2,12,11,10,20,30,40,41,42,52,62],beds:[1,21,23,31,43,51],
      sun:8,gain:1,speed:1,queue:[[0,9],[1,10],[2,12],[4,14],[5,15],[6,16],[7,18]]},
    {road:[0,1,2,12,22,32,31,30,40,50,51,52,53,63],beds:[11,13,20,33,41,43,61],
      sun:9,gain:2,speed:2,queue:[[0,7],[1,9],[2,12],[3,12],[4,15],[5,18],[7,27]]}
  ];
  const x = tile => Math.floor(tile/10), y = tile => tile%10;
  const distance2 = (a,b) => (x(a)-x(b))**2+(y(a)-y(b))**2;
  function garden(tier,variant){
    const map=maps[tier],flip=tile=>variant%2?10*x(tile)+3-y(tile):tile;
    const road=map.road.map(flip), beds=map.beds.map(flip);
    const foes=map.queue.map(([at,hp],i)=>{
      const boss=tier===2&&i===map.queue.length-1;
      return {at,hp:hp+(variant%3+i)%3,art:boss?'boss':(i%2?'plum':'blue'),loss:boss?2:1};
    });
    // Squared distances select adjacent and diagonal squares without rounding.
    const reach=beds.map(b=>seeds.map(s=>road.map((t,i)=>
      i%map.speed===0&&distance2(b,t)<=s.reach)));
    const start={turn:0,sun:map.sun,lives:2,towers:beds.map(()=>-1),hp:foes.map(m=>m.hp)};
    const pos=(s,i)=>(s.turn-foes[i].at)*map.speed;
    const active=(s,i)=>s.hp[i]>0&&pos(s,i)>=0;
    const cleared=s=>s.lives>0&&!s.hp.some(Boolean);
    function plant(s,b,k){
      const towers=s.towers.slice();
      towers[b]=k;
      return {...s,towers,sun:s.sun-seeds[k].cost};
    }
    function next(s,shots){
      const t={...s,turn:s.turn+1,sun:s.sun+map.gain,hp:s.hp.slice()};
      // Single shots favour the leading enemy, skipping any already knocked out.
      s.towers.forEach((k,b)=>{
        if(k===-1)return;
        for(let i=0;i<foes.length;i++){
          if(!t.hp[i]||!reach[b][k][pos(s,i)])continue;
          t.hp[i]=Math.max(0,t.hp[i]-seeds[k].power);
          shots?.push({b,k,i,dead:!t.hp[i]});
          if(k!==2)break;
        }
      });
      foes.forEach((m,i)=>{
        if(t.hp[i]&&pos(t,i)>=road.length-1){
          t.lives=Math.max(0,t.lives-m.loss);
          t.hp[i]=0;
        }
      });
      return t;
    }
    // Try high-coverage beds first. Waiting is legal even with spare sunlight.
    // Only recommend a move after playing that continuation through to victory.
    function plan(s){
      let budget=3200;
      const failed=new Set();
      function search(s,min){
        if(!s.lives||--budget<0)return null;
        if(cleared(s))return [];
        const id=[s.turn,s.lives,s.towers,s.hp,min].join('/');
        if(failed.has(id))return null;
        const actions=[];
        s.towers.forEach((k,b)=>{
          if(k>=0||b<min)return;
          seeds.forEach((seed,k)=>{
            if(seed.cost>s.sun)return;
            let score=0;
            for(let dt=0;dt<10;dt++){
              let hits=0;
              foes.forEach((m,i)=>{
                if(s.hp[i]&&reach[b][k][pos(s,i)+map.speed*dt])hits++;
              });
              score+=(k===2?hits:Math.min(1,hits))*seed.power/(dt+2);
            }
            if(score)actions.push({b,k,score:score/Math.sqrt(seed.cost)});
          });
        });
        actions.sort((a,b)=>b.score-a.score);
        actions.push(null);
        for(const move of actions){
          const path=move?search(plant(s,move.b,move.k),move.b+1):search(next(s),0);
          if(path)return [move,...path];
          if(budget<0)break;
        }
        failed.add(id);
        return null;
      }
      return search(s,0);
    }
    return {...map,road,beds,foes,reach,start,pos,active,cleared,plant,next,plan};
  }

  const sun='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 2 40 13 53 10 51 24 62 32 51 40 53 54 40 51 32 62 24 51 11 54 13 40 2 32 13 24 11 10 24 13Z" stroke="#9a480e" stroke-linejoin="round" stroke-width="3.4" fill="#ffac16"/><circle cx="32" cy="32" r="17" fill="#ffea43" stroke="#d67900" stroke-width="2.5"/><path d="M20 28Q24 18 34 20" stroke="#fffdd1" stroke-width="5" stroke-linecap="round" fill="none"/></svg>';
  const spot=t=>'left:'+((x(t)+.5)/7*100)+'%;top:'+((y(t)+.5)/4*100)+'%';
  function trail(road){
    const points=road.map(t=>[50+100*x(t),50+100*y(t)]);
    const line=points.map(p=>p.join(',')).join(' ');
    return '<svg class="tower7-trail" viewBox="0 0 700 400" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">'+
      [[84,'#6a852f'],[78,'#aa6334'],[70,'#fff0ac'],[61,'#efb667']].map(([size,color])=>
        '<polyline points="'+line+'" stroke="'+color+'" stroke-width="'+size+'"/>').join('')+
      '<polyline points="'+line+'" stroke="#ffd18a" stroke-width="48" stroke-dasharray="54 46" stroke-dashoffset="27"/>'+
      points.slice(0,-1).map(([a,b],i)=>{
        const [c,d]=points[i+1],angle=Math.atan2(d-b,c-a)*180/Math.PI;
        return '<path transform="translate('+a+' '+b+') rotate('+angle+')" d="M-6 -10L5 0L-6 10" stroke="#b5692b" stroke-width="9"/>';
      }).join('')+'</svg>';
  }

  function tower(root,{tier=0,variant=0,win,say,sound,art=name=>GardenArt.svg(name)}){
    const level=garden(tier,variant);
    const {road,beds,foes,gain,speed,pos,active,cleared,reach}=level;
    const world=document.createElement('div');
    world.className='tower7';
    root.replaceChildren(world);
    const history=[];
    // An already proved continuation stays available after following a hint.
    const plans=new WeakMap();
    let s=level.start,held=-1,focus=-1,advice=null,busy=false;
    const find=selector=>world.querySelector(selector);
    const blocked=()=>busy||cleared(s);
    const cost=k=>seeds[k].cost;
    const marker=(b,k)=>advice?.b===b&&advice?.k===k?' tower7-tip':'';
    function clear(){held=focus=-1;advice=null;}
    function draw(){
      const remain=s.hp.filter(Boolean).length;
      const lost=s.lives===0;
      const rewind=lost||advice?.back;
      const target=focus>=0?s.towers[focus]:-1;
      world.innerHTML='<div class="tower7-top">'+
        '<div class="tower7-sun" aria-label="阳光 '+s.sun+'，每回合增加 '+gain+'"><i>'+sun+'</i><b>'+s.sun+'</b><small>每回合 +'+gain+'</small></div>'+
        '<div class="tower7-status">第 '+(s.turn+1)+' 回合<span>还剩 '+remain+' 只</span></div>'+
        '<div class="tower7-hearts" aria-label="剩余 '+s.lives+' 颗心">'+[0,1].map(i=>'<i class="'+(i<s.lives?'':'tower7-lost')+'">'+gIcon('heart')+'</i>').join('')+'</div></div>'+
        '<div class="tower7-field">'+trail(road)+
        road.slice(0,-1).map((t,i)=>'<span class="tower7-ring'+(target>=0&&reach[focus][target][i]?' tower7-lit':'')+'" style="'+spot(t)+'"></span>').join('')+
        '<div class="tower7-home" style="'+spot(road.at(-1))+'">'+art('house')+'</div>'+
        beds.map((t,b)=>{
          const k=s.towers[b],name=k===-1?'种植位':seeds[k].name+'，查看射程';
          return '<button type="button" data-tower7-bed="'+b+'" class="tower7-bed'+
            (k>=0?' tower7-grown':(held>=0?' tower7-available':''))+(b===focus?' tower7-focus':'')+marker(b,held)+
            '" aria-label="第 '+(x(t)+1)+' 列第 '+(y(t)+1)+' 行，'+name+'" style="'+spot(t)+'">'+
            (k===-1?'<span>+</span>':art(seeds[k].art))+'</button>';
        }).join('')+
        foes.map((m,i)=>active(s,i)?'<div class="tower7-enemy" data-tower7-foe="'+i+'" style="'+spot(road[pos(s,i)])+
          '" aria-label="'+(m.loss===2?'首领':'怪兽')+'，血量 '+s.hp[i]+'">'+art(m.art)+'<b>'+s.hp[i]+'</b></div>':'').join('')+
        (lost?'<div class="tower7-defeat"><b>小屋失守了</b><span>撤销一步，或点「重来」</span></div>':'')+'</div>'+
        '<div class="tower7-deck">'+seeds.map((p,k)=>
          '<button type="button" class="tower7-card'+(s.sun<p.cost?' tower7-dim':'')+marker(-1,k)+'" data-tower7-seed="'+k+
          '" aria-label="'+p.name+'，消耗 '+p.cost+' 阳光，'+p.label+' '+p.power+'" aria-pressed="'+(held===k)+'">'+
          '<span>'+art(p.art)+'</span><b><i>'+sun+'</i>'+p.cost+'</b><strong>'+p.label+' '+p.power+'</strong></button>').join('')+
        '<button type="button" data-tower7-go class="tower7-fire'+(advice?.fire||advice?.back?' tower7-tip':'')+'">'+
          (rewind?'<b>撤销</b><small>上一步</small>':'<b>出击</b><small>怪兽走 '+speed+' 格</small>')+'</button></div>';
    }
    function describe(k){
      return seeds[k].name+['近攻一只，伤害 2。','射程更远，单次伤害 3。','群攻附近的怪兽，每只伤害 2。'][k];
    }
    function select(k){
      if(s.sun<cost(k)){
        clear();draw();say('还差 '+(cost(k)-s.sun)+' 阳光。每次出击后会得到 '+gain+' 阳光。');return;
      }
      held=held===k?-1:k;focus=-1;
      if(advice?.k!==k)advice=null;
      else advice={k,b:advice.bed};
      draw();sound('tap');
      say(held<0?'选植物，再点草地上的 ＋。':describe(k)+'点 ＋ 种下。');
    }
    function place(b){
      if(s.towers[b]>=0){
        focus=b;advice=null;draw();say(describe(s.towers[b])+'发光的路面就是射程。');return;
      }
      if(held<0){say('先选下方的植物，再点 ＋ 种下。');return;}
      history.push(s);
      const path=plans.get(s);
      s=level.plant(s,b,held);
      if(path?.[0]?.b===b&&path[0].k===held)plans.set(s,path.slice(1));
      const spent=cost(held);
      clear();focus=b;draw();sound('plant');
      say('阳光 '+(s.sun+spent)+' − '+spent+' = '+s.sun+'。发光的路面是射程，点「出击」！');
    }
    async function animate(t,shots){
      const field=find('.tower7-field'),rect=field.getBoundingClientRect();
      const delta=(a,b)=>'translate('+((x(b)-x(a))*rect.width/7)+'px,'+((y(b)-y(a))*rect.height/4)+'px)';
      const foe=i=>find('[data-tower7-foe="'+i+'"]');
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      if(shots.length){
        for(const {b,k,i,dead} of shots){
          const shot=document.createElement('span');
          shot.className='tower7-shot';
          shot.style.cssText=spot(beds[b])+';background:'+seeds[k].color;
          field.append(shot);
          shot.animate([{transform:'translate(0,0)'},{transform:delta(beds[b],road[pos(s,i)])}],{duration:225,fill:'forwards'});
          find('[data-tower7-bed="'+b+'"]').animate([{scale:1},{scale:1.23},{scale:1}],245);
          foe(i).animate([{filter:'brightness(2.2)',scale:1.14},{filter:'none',scale:dead?0:1}],{duration:200,delay:220,fill:'forwards'});
        }
        await wait(225);
        if(!root.contains(world))return;
        sound('hit');
        for(const el of field.querySelectorAll('.tower7-shot'))el.remove();
        for(const i of new Set(shots.map(hit=>hit.i))){
          foe(i).querySelector('b').textContent=t.hp[i];
          const hit=document.createElement('b');
          hit.className='tower7-damage';
          hit.textContent='−'+(s.hp[i]-t.hp[i]);
          hit.style.cssText=spot(road[pos(s,i)]);
          field.append(hit);
          hit.animate([{transform:'translateY(-45%)'},{transform:'translateY(-135%)',opacity:0}],{duration:500,fill:'forwards'});
        }
        await wait(190);
      }
      foes.forEach((m,i)=>{
        if(!active(s,i)||shots.some(hit=>hit.i===i&&hit.dead))return;
        const a=pos(s,i),end=Math.min(pos(t,i),road.length-1);
        // Keep both steps on the trail, including at a right-angle corner.
        const frames=road.slice(a,end+1).map(tile=>({transform:delta(road[a],tile)}));
        foe(i).animate(frames,{duration:320,fill:'forwards',easing:'ease-in-out'});
      });
      await wait(330);
      if(s.lives>t.lives&&root.contains(world)){
        sound('ouch');
        find('.tower7-home').animate([{rotate:'-12deg'},{rotate:'12deg'},{rotate:'0deg'}],200);
        await wait(200);
      }
    }
    async function fire(){
      const shots=[],t=level.next(s,shots),lost=s.lives-t.lives;
      busy=true;world.classList.add('tower7-busy');sound('fire');
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await animate(t,shots);
      if(!root.contains(world))return;
      const path=plans.get(s);
      if(path?.[0]===null)plans.set(t,path.slice(1));
      history.push(s);s=t;clear();busy=false;world.classList.remove('tower7-busy');draw();
      if(cleared(s)){win('守住小屋了！共用 '+s.turn+' 回合，还剩 '+s.lives+' 颗心。');return;}
      if(!s.lives){say('爱心用完了。撤销上一步，或重来调整布阵。');return;}
      const boss=foes.some((m,i)=>m.loss===2&&active(s,i));
      const arriving=foes.find(m=>m.at===s.turn+1);
      say(lost?'有怪兽闯进小屋！还剩 '+s.lives+' 颗心。':boss?'首领闯入会扣两颗心，快集中火力！':
        arriving?'阳光 +'+gain+'。下回合'+(arriving.loss===2?'首领':'新怪兽')+'登场，血量 '+arriving.hp+'。':
        '阳光 +'+gain+'。'+(s.sun>=3&&s.towers.includes(-1)?'可以再种一株，或留着阳光继续出击。':'点「出击」继续守卫小屋。'));
    }
    function undo(){
      if(blocked())return;
      if(history.length)s=history.pop();
      clear();draw();say('重新选植物，或点「出击」继续守卫。');
    }
    function reset(){
      if(blocked())return;
      s=level.start;history.length=0;clear();draw();
    }
    function hint(){
      if(blocked())return;
      if(!plans.has(s))plans.set(s,level.plan(s));
      const path=plans.get(s);
      focus=-1;
      if(!path){
        advice={back:true};say('退回一步，换个位置布阵吧。');
      }else if(!path[0]){
        advice={fire:true};say('现在点「出击」，让植物攻击并收集阳光。');
      }else{
        const {b,k}=path[0];
        advice=held===k?{b,k}:{b:-1,k,bed:b};
        say(held===k?'点发亮的 ＋ 种下'+seeds[k].name+'。':'选下面的'+seeds[k].name+'，花 '+cost(k)+' 阳光。');
      }
      draw();
    }
    world.onclick=e=>{
      const button=e.target.closest('button');
      if(!button||blocked())return;
      if(button.hasAttribute('data-tower7-go')){
        if(!s.lives||advice?.back)undo();else fire();
      }else if(s.lives){
        if(button.hasAttribute('data-tower7-seed'))select(+button.dataset.tower7Seed);
        else place(+button.dataset.tower7Bed);
      }
    };
    draw();
    return {undo,reset,hint,busy:()=>busy};
  }
  window.Harbor ||= {};
  window.Harbor.tower=tower;
})();
