/* 光果装船 — no save state outside the current chapter. */
(() => {
  'use strict';
  const orders = [[6,2,3,5,4,4],[5,3,4,5,4,7],[5,7,3,8,4,5],[8,4,6,6,9,5]];
  const names = ['蓝船','红船'];
  const fruit = (x,y,r) => '<g transform="translate('+x+' '+y+') rotate('+r+')">'+
    '<path d="M0 -9Q-5 -22 8 -26" fill="none" stroke-width="4"/>'+
    '<path d="M1 -12Q8 -29 22 -19Q17 -7 1 -12Z" fill="#90dd35" stroke="#456927" stroke-width="2.8"/>'+
    '<path d="M0 -10C-24 -22 -24 10 -9 17Q-5 20 0 17Q12 22 18 6C22 -9 11 -16 0 -10Z" fill="#ffad15" stroke="#9e3d0b" stroke-width="3"/>'+
    '<path d="M-15 0Q-12 -13 -1 -8Q11 -12 15 -4Q2 15 -15 0Z" fill="#ffe94c" stroke="none"/>'+
    '<ellipse cx="-8" cy="-4" rx="4.5" ry="3" fill="white" stroke="none"/></g>';
  const basket = n => '<svg viewBox="0 0 100 103" stroke="#692e14" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    '<ellipse cx="50" cy="96" rx="36" ry="5" opacity=".21" stroke="none" fill="#66381a"/>'+
    '<path d="M7 46Q6 36 23 35H78Q96 36 93 46L84 89Q80 97 70 97H29Q16 96 15 87Z" fill="#ce6c24" stroke-width="4"/>'+
    '<path d="M13 54L21 89H78L87 55" fill="#ffb540" stroke="none"/>'+
    '<path d="M23 55L27 91M39 54L41 95M61 54L59 95M78 54L73 91M16 70H83M18 82H81" stroke="#bb6025" stroke-width="3"/>'+
    fruit(26,33,-25)+fruit(72,32,20)+fruit(51,29,-8)+
    '<rect x="5" y="43" width="90" height="13" rx="6" fill="#ffca55" stroke-width="4"/>'+
    '<path d="M12 47H85" stroke="#fff0a4" stroke-width="3"/>'+
    '<rect x="21" y="48" width="58" height="45" rx="13" stroke-width="3.4" fill="#fff7cd"/>'+
    '<text fill="#6b3015" stroke="none" text-anchor="middle" font-weight="1000" font-size="'+(String(n).length>2?30:42)+'" font-family="Arial,sans-serif" x="50" y="86">'+n+'</text></svg>';
  const ship = i => '<svg class="cg-boatpic" viewBox="0 0 300 200" preserveAspectRatio="none" fill="none" stroke="#67341d" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    '<ellipse cx="150" cy="178" rx="128" ry="16" fill="#006d7a" opacity=".42" stroke="none"/>'+
    '<path d="M46 122L56 51Q58 47 69 47H230Q243 48 244 53L254 122Z" fill="#a65f32"/>'+
    '<path d="M59 46H240" stroke-width="14"/><path d="M59 46H240" stroke="#ffca71" stroke-width="6"/>'+
    '<path d="M13 109Q25 132 33 151Q45 181 89 181H213Q253 181 271 147L290 109L245 120H55Z" fill="#c06a31"/>'+
    '<path d="M29 131Q40 156 60 161Q150 172 242 161Q262 149 273 131Z" fill="#f99d41" stroke-width="3"/>'+
    '<path d="M37 146Q150 166 265 146M75 150L80 165M154 156V169M225 151L221 165" stroke-width="2.6" stroke="#ae5322"/>'+
    '<path d="M12 106Q150 129 288 106L282 127Q150 153 18 127Z" fill="var(--cg-hue)"/>'+
    '<path d="M19 111Q150 132 281 111" stroke="#fff2bd" stroke-width="4"/>'+
    '<g fill="#ffd256" stroke-width="3"><circle cx="38" cy="121" r="5"/><circle cx="263" cy="121" r="5"/></g>'+
    '<path d="M18 178Q36 170 58 178T98 179M180 184Q205 192 239 180T288 176M45 190H69" stroke="#d1ffff" stroke-width="5"/>'+
    '<g transform="translate('+(i?265:35)+' 8) scale('+(i?-1:1)+' 1)"><path d="M0 91V4" stroke-width="8"/><path d="M0 91V4" stroke-width="3" stroke="#ffbd57"/>'+
    '<path d="M0 4Q16 -2 29 5T59 5L47 21L56 33Q41 39 26 33T0 32Z" fill="var(--cg-hue)" stroke-width="3.4"/>'+
    '<path d="M20 9L23 15L30 16L25 21L26 28L20 25L14 28L15 21L10 16L17 15Z" stroke="none" fill="#fff4a5"/></g></svg>';

  window.Harbor ||= {};
  window.Harbor.cargo = function(root,{win,say,sound,variant=0,tier=0}){
    // Store tenths as integers. Both allowed loads and hints stay exact.
    const weights=orders[variant%orders.length].map(w=>tier?10+w:w);
    const qty=n=>tier?(n/10).toFixed(1):n;
    const goods=tier?'花蜜':'光果';
    const cap=weights.reduce((s,n)=>s+n,0)/2;
    const placements=[];
    // Enumerate both sides of every valid division for hints from partial boards.
    for(let m=1;m<63;m++){
      const chosen=weights.filter((_,i)=>(m>>i)&1);
      if(chosen.length===3&&chosen.reduce((s,n)=>s+n,0)===cap)
        placements.push(weights.map((_,i)=>(m>>i)&1));
    }
    const world=document.createElement('div');
    world.className='cg-scene';
    root.replaceChildren(world);
    const history=[];
    let held=-1, where=weights.map(()=>-1), suggested=-1, destination=-1;
    let won=false,drag=null,ignoreUntil=0;
    const load=i=>weights.reduce((sum,w,j)=>sum+(where[j]===i?w:0),0);
    const basketButton=j=>'<button type="button" class="cg-basket'+(j===suggested?' cg-prompt':'')+'" data-basket="'+j+
      '" aria-label="'+qty(weights[j])+' 斤，'+(where[j]===-1?'岸上':names[where[j]]+'，点此取回')+'" aria-pressed="'+(held===j)+'">'+basket(qty(weights[j]))+'</button>';
    function draw(){
      world.innerHTML=names.map((name,i)=>{
        const total=load(i), ids=weights.map((_,j)=>j).filter(j=>where[j]===i);
        return '<div class="cg-boat cg-side'+i+(total===cap?' cg-full':'')+(i===destination?' cg-goal':'')+'">'+
          '<button type="button" data-boat="'+i+'" aria-label="'+name+'，已装 '+qty(total)+' 斤，载重 '+qty(cap)+' 斤">'+ship(i)+
          '<span class="cg-label">'+name+' 已装 <b>'+qty(total)+'</b> / '+qty(cap)+' 斤</span>'+
          '<span class="cg-fill"><span style="width:'+(100*total/cap)+'%"></span></span></button>'+
          '<div class="cg-onboard">'+[0,1,2].map(k=>ids[k]!==undefined?basketButton(ids[k]):'<span class="cg-blank">+</span>').join('')+'</div></div>';
      }).join('')+'<div class="cg-dock">'+weights.map((_,j)=>where[j]===-1?basketButton(j):'<span class="cg-stamp">✓</span>').join('')+'</div>';
    }
    function clear(){held=suggested=destination=-1;}
    function move(j,i){
      const last=where[j];
      if(i===last||won)return;
      if(i!==-1){
        if(load(i)+weights[j]>cap){
          held=j; suggested=-1; destination=-1;
          draw();say(names[i]+'还差 '+qty((cap-load(i)))+' 斤就满，这筐有 '+qty(weights[j])+' 斤。换一筐试试！');return;
        }
        if(where.filter(v=>v===i).length===3){
          say(names[i]+'已经放了三筐。点船上的筐取回，再换一筐。');return;
        }
      }
      history.push(where.slice());where[j]=i;clear();draw();sound('plant');
      if(!where.includes(-1)){
        won=true;
        world.classList.add('cg-sail');
        say('两艘船都装满了，出发！');
        const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?0:940;
        setTimeout(()=>{if(root.contains(world))win('每艘船都装了 '+qty(cap)+' 斤，'+goods+'已顺利送达！');},delay);
      }else if(i===-1)say(goods+'回到码头了，可以换一艘船。');
      else if(!placements.some(p=>where.every((v,k)=>v<0||p[k]===v)))say('剩下的筐没法刚好装满。点船上的筐取回试试。');
      else say(load(i)===cap?names[i]+'已满载！再装好另一艘。':names[i]+'还差 '+qty((cap-load(i)))+' 斤就满。');
    }
    function hint(){
      if(won)return;
      const wrong=p=>where.reduce((s,v,k)=>s+Number(v>=0&&p[k]!==v),0);
      const best=placements.reduce((a,b)=>wrong(a)<=wrong(b)?a:b);
      clear();
      const off=where.findIndex((v,k)=>v>=0&&v!==best[k]);
      if(off!==-1){
        suggested=off;
        say('先取回'+names[where[off]]+'上发亮的 '+qty(weights[off])+' 斤'+goods+'。');
      }else{
        suggested=where.findIndex(v=>v===-1);destination=best[suggested];
        say('试把发亮的 '+qty(weights[suggested])+' 斤'+goods+'放到'+names[destination]+'。');
      }
      draw();
    }
    world.onclick=e=>{
      if(won||performance.now()<ignoreUntil)return;
      const b=e.target.closest('[data-basket]'), boat=e.target.closest('[data-boat]');
      if(b){
        const j=Number(b.dataset.basket);
        if(where[j]!==-1){move(j,-1);return;}
        const prev=held;
        if(suggested!==j)clear();
        held=prev===j?-1:j;
        say(held===-1?'再选一筐'+goods+'吧。':'选中 '+qty(weights[j])+' 斤，点一下想装的船。');
        draw();sound('tap');
      }else if(boat){
        const i=Number(boat.dataset.boat);
        if(held===-1)say(names[i]+'还能装 '+qty((cap-load(i)))+' 斤。点选岸上的筐。');
        else move(held,i);
      }
    };
    world.onpointerdown=e=>{
      const b=e.target.closest('[data-basket]');
      if(won||!e.isPrimary||e.button!==0||!b)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,j:+b.dataset.basket,b};
      b.setPointerCapture(e.pointerId);
    };
    world.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
        drag.ghost=document.createElement('span');drag.ghost.className='cg-ghost';
        drag.ghost.innerHTML=basket(qty(weights[drag.j]));world.append(drag.ghost);
      }
      if(!drag.ghost)return;
      const box=world.getBoundingClientRect();
      drag.ghost.style.left=(e.clientX-box.left)+'px';drag.ghost.style.top=(e.clientY-box.top)+'px';
      const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('.cg-boat');
      world.querySelectorAll('.cg-boat').forEach(el=>el.classList.toggle('cg-over',el===over));
    };
    function drop(e){
      if(!drag||drag.id!==e.pointerId)return;
      const {j,ghost}=drag;drag=null;
      if(!ghost)return;
      ghost.remove();ignoreUntil=performance.now()+100;
      world.querySelectorAll('.cg-over').forEach(el=>el.classList.remove('cg-over'));
      if(e.type!=='pointerup')return;
      const el=document.elementFromPoint(e.clientX,e.clientY),boat=el?.closest('.cg-boat');
      if(boat&&world.contains(boat))move(j,+boat.querySelector('button[data-boat]').dataset.boat);
      else if(el?.closest('.cg-dock'))move(j,-1);
    }
    world.onpointerup=world.onpointercancel=drop;
    draw();
    return {
      hint,
      undo(){if(won)return;clear();if(history.length)where=history.pop();draw();say('看看两艘船各还差几斤。');},
      reset(){if(won)return;clear();where.fill(-1);history.length=0;draw();say('每船放三筐，刚好装满 '+qty(cap)+' 斤。');}
    };
  };
})();
