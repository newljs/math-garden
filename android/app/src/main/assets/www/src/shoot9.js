// Each shot uses one physical seed and one balloon. The running total is the
// left operand of the next shot, including when the next seed multiplies it.
(() => {
  'use strict';
  const stages=[
    {seeds:'++',rounds:[[10,3,2,6,7,5],[10,1,4,8,3,6],[10,7,8,1,5,2]]},
    {seeds:'++−',rounds:[[16,8,4,12,7,6,10],[19,11,8,6,14,4,3],[21,7,12,16,9,4,6]]},
    {seeds:'++×',rounds:[[35,6,3,5,2,9,8],[46,4,9,6,8,5,2],[54,6,2,4,7,5,9]]},
    {seeds:'++−×',rounds:[[67,9,4,6,8,3,7],[53,8,9,7,4,3,2],[79,6,7,8,3,5,9]]}
  ];
  const name={'+':'加法','−':'减法','×':'乘法'};
  const color={'+':'green','−':'blue','×':'pink'};
  const calculate=(a,op,b)=>op==='+'?a+b:op==='−'?a-b:a*b;
  function course(tier,variant){
    const {seeds,rounds}=stages[tier];
    const [target,...nums]=rounds[variant%rounds.length];
    const shift=Math.floor(variant/rounds.length)%nums.length;
    return {seeds,target,nums:nums.slice(shift).concat(nums.slice(0,shift))};
  }
  const empty=()=>({total:0,steps:[],formula:'0'});
  function shoot(level,s,slot,ball){
    if(!Number.isInteger(slot)||!Number.isInteger(ball))return;
    const op=level.seeds[slot],n=level.nums[ball];
    if(!op||!n||s.steps.some(([i,j])=>i===slot||j===ball))return;
    const total=calculate(s.total,op,n);
    if(total<0)return;
    const base=op==='×'&&s.steps.length>1?'('+s.formula+')':s.formula;
    const formula=s.steps.length||op!=='+'?base+op+n:String(n);
    return {total,formula,steps:s.steps.concat([[slot,ball]])};
  }
  // Preserve a chosen seed if a route from it still exists. Consider equal
  // unused seeds only once at each depth. The longest round has four shots.
  function plan(level,state,chosen){
    const {seeds,nums,target}=level;
    function reachable(s){
      if(s.steps.length===seeds.length)return s.total===target;
      const seen=new Set();
      for(let k=0;k<seeds.length;k++){
        const slot=s===state&&chosen>=0?(chosen+k)%seeds.length:k;
        const op=seeds[slot];
        if(seen.has(op)||s.steps.some(([i])=>i===slot))continue;
        seen.add(op);
        for(let j=0;j<nums.length;j++){
          const t=shoot(level,s,slot,j);
          if(t&&reachable(t))return [slot,j];
        }
      }
      return false;
    }
    return reachable(state);
  }

  const at=(x,y,k,body)=>`<g transform="translate(${x} ${y}) scale(${k})">${body}</g>`;
  const grad=(id,a,b)=>`<linearGradient id="sh9-${id}" x2="0" y2="1">
      <stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const cloud='<path fill="#d7faff" d="M4 4Q-9-19 20-28Q22-54 47-48Q60-84 92-57Q113-65 124-40Q150-44 166-20Q183-23 181 0Q126 11 4 4Z"/>'+
    '<path fill="#fffdeb" d="M0-1Q-7-23 17-30Q26-60 50-52Q63-85 93-63Q110-68 124-46Q151-47 162-26Q177-25 179-12Q125 3 0-1Z"/>';
  const fir='<path fill="#3b6653" d="M-6-76H6V2H-6Z"/><path fill="#34875d" d="M0-135Q-29-88-19-86Q-40-51-23-51Q-65-3 1-13Q58-4 24-50Q41-54 20-88Q35-90 0-135"/>'+
    '<path fill="#73bd53" d="M0-135Q-29-88-19-86Q-40-51-23-51Q-65-3-5-13L9-37L-13-33L3-64L-11-62Z"/>';
  const daisy='<path d="M0 1V20M0 15Q-15 14-11 8Q-4 6 0 15" fill="#409442" stroke="#347b3a" stroke-width="4"/>'+
    '<path fill="#fffecb" d="M-3-6C-7-18 9-18 4-6C19-11 20 6 6 4C14 17-4 17 0 7C-10 18-19 2-6 2C-19-4-9-14-3-6"/><circle r="5.5" fill="#ff9d13"/>';
  const colors=[['#188fe9','#c9faf6','#5fbf9d','#a1dd4d'],['#ff9976','#fff3bd','#b59ac2','#f3c650'],
    ['#699beb','#def6ff','#7692ca','#a7d649'],['#292764','#8673d5','#5653a2','#4f9b90']];
  function landscape(tier){
    const [sky,light,ridge,grass]=colors[tier];
    const night=tier===3;
    const flags=['#fe5d5d','#ffcc27','#4ee5be','#ff897f','#b18aee','#ffcb42'];
    const bunting='<path d="M0 116Q118 210 260 75" stroke="#735037" fill="none" stroke-width="4"/>'+
      flags.map((c,i)=>{
        const t=(i+.4)/6,x=236*t+24*t*t,y=116+188*t-229*t*t;
        return `<path d="M${x-17} ${y}l17 33 17-33Z" fill="${c}" transform="rotate(${34-13*i} ${x} ${y})"/>`;
      }).join('');
    const skyDetail=night?Array.from({length:31},(_,i)=>at((i*163)%800,(i*97)%272+96,i%3*.26+.36,
      '<path d="M-10 0L-2-2L0-13L2-2L10 0L2 2L0 13L-2 2Z" fill="#fff9b3"/>')).join(''):
      at(-53,239,1.1,cloud)+at(209,200,.75,cloud)+at(608,231,1.35,cloud)+at(367,281,.95,cloud);
    const rainbow=['#f6869b','#ffb652','#f7e963','#7ada9d','#9189ff'].map((color,i)=>
      `<path d="M-40 399Q374 ${-134+28*i} 835 361" fill="none" stroke="${color}" stroke-width="18"/>`).join('');
    return `<svg class="sh9-view" viewBox="0 0 800 500" preserveAspectRatio="none" aria-hidden="true">
      <defs>${grad('sky',sky,light)+grad('hills',ridge,light)+grad('turf',grass,night?'#385b77':'#5aa83b')}</defs>
      <rect width="800" height="500" fill="url(#sh9-sky)"/>
      <g fill="#fff8a6"><circle cx="400" cy="194" r="110" opacity=".11"/><circle cx="400" cy="194" r="80" opacity=".25"/>
      <circle cx="400" cy="194" r="62" fill="#fff7b7"/></g>
      ${tier===2?rainbow:''}
      <g opacity=".92">${skyDetail}</g>
      <path d="M0 376L120 234L173 278L215 202L312 315L399 265L530 318L618 201L699 283L767 220L800 255V500H0Z" fill="url(#sh9-hills)"/>
      <path fill="${night?'#c2bbea':'#fffde4'}" d="M171 282L215 202L273 269L234 247L225 270L209 241ZM557 282L618 201L682 266L648 254L628 270L606 246Z"/>
      <path fill="${ridge}" d="M0 320Q60 261 217 348Q364 259 530 353Q697 224 800 320V500H0Z"/>
      <path fill="${night?'#3f6d78':'#79c570'}" d="M0 373Q205 297 472 363Q661 313 800 340V500H0Z"/>
      ${[[0,404,1.36],[52,404,.92],[109,397,.69],[325,399,.43],[491,391,.42],[668,390,.62],[735,390,.96],[799,420,1.36]].map(p=>at(...p,fir)).join('')}
      <path fill="url(#sh9-turf)" d="M0 375Q159 340 480 415Q697 345 800 365V500H0Z"/>
      <path fill="url(#sh9-turf)" d="M0 432Q196 425 427 410Q660 325 800 401V500H0Z"/>
      <path d="M0 442Q174 364 400 458T800 420V500H0Z" fill="${night?'#28445a':'#589437'}"/>
      ${[[26,459,.7],[63,405,.89],[98,429,.61],[127,396,.5],[168,430,.6],[198,464,.92],[291,431,.59],[665,452,.87],[688,432,.54],[752,391,.75],[770,430,1.07]].map(p=>at(...p,daisy)).join('')}
      <g transform="translate(0 -44)">${bunting}</g><g transform="translate(800 -44) scale(-1 1)">${bunting}</g>
    </svg>`;
  }
  const paint=[['#ff9b8c','#e62a4d'],['#79f4ff','#1681d6'],['#ffe67d','#ff961d'],
    ['#b3ff75','#28b973'],['#e4b1ff','#8a45d9'],['#ffbada','#ec4b9c']];
  function balloon(i,n,pos){
    const [x,y,range]=pos,[light,base]=paint[i];
    return `<button type="button" class="sh9-ball" data-sh9-ball="${i}" aria-label="射击数字 ${n}"
      style="left:${x}%;top:${y}%;--range:${range}cqw;--speed:${4+i%3*.64}s;--delay:-${i*2.29+1.1}s">
      <svg viewBox="0 0 120 120" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <defs>${grad('ball'+i,light,base)}</defs>
        <path d="M60 111C41 125 73 128 51 143" stroke="#7a4430" fill="none" stroke-width="3.4"/>
        <path d="M60 100L50 118L70 118Z" fill="${base}" stroke="#602f22" stroke-width="4"/>
        <path fill="url(#sh9-ball${i})" stroke="#612f22" stroke-width="4.5" d="M60 4C-20 4 1 91 51 108Q60 112 69 108C119 91 140 4 60 4Z"/>
        <path fill="${base}" d="M13 58Q60 117 107 58Q105 81 67 105Q60 109 53 105Q16 83 13 58Z"/>
        <circle cx="60" cy="54" r="33" stroke="${base}" stroke-width="3.4" fill="#fff9da"/>
        <path d="M24 29Q34 16 49 15" fill="none" stroke="white" stroke-width="7"/>
        <circle cx="20" cy="39" r="3.5" fill="#fff"/>
        <path fill="#fff" opacity=".53" d="M100 39L102 47L110 49L102 51L100 59L98 51L90 49L98 47Z"/>
      </svg><b>${n}</b></button>`;
  }
  const launcher=`<div class="sh9-gun">
    <svg viewBox="0 0 180 137" stroke="#61321e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
      <defs>${grad('gun','#c2f85c','#338f46')+grad('brass','#fff681','#fd8f18')}</defs>
      <ellipse fill="#213e24" opacity=".36" cx="90" cy="125" rx="77" ry="9" stroke="none"/>
      <path fill="#658939" d="M89 103Q5 117 9 45Q73 51 89 103M91 103Q175 117 171 45Q107 51 91 103Z"/>
      <path fill="#afdf41" d="M89 103Q5 117 9 45Q41 76 89 103M91 103Q175 117 171 45Q131 90 91 103Z"/>
      <g class="sh9-nozzle">
        <path fill="url(#sh9-gun)" d="M61 18H119L127 87H53Z"/>
        <path stroke="#f3ffa6" d="M71 36L69 58"/>
        <rect x="49" y="5" width="82" height="26" rx="11" fill="url(#sh9-brass)"/>
        <path stroke="#fffdb6" d="M62 13H113"/>
      </g>
      <circle cx="90" cy="87" r="38" fill="url(#sh9-gun)"/>
      <path fill="none" stroke="#efff9c" d="M63 73Q69 61 83 60"/>
      <path fill="none" d="M75 80V85M105 80V85M85 91Q90 96 95 91"/>
      <rect x="24" y="105" width="132" height="22" rx="9" fill="#d38436"/>
      <path d="M34 113H146" stroke="#ffc857"/>
      ${[44,136].map(x=>at(x,109,1,'<circle r="21" fill="url(#sh9-brass)"/><circle r="7.5" fill="#99633c" stroke-width="4"/>')).join('')}
    </svg></div>`;

  Harbor.shoot=function(board,{tier,variant=0,session,win,say,sound}){
    const level=course(tier,variant);
    const {seeds,nums,target}=level;
    const history=[];
    let s=empty(),chosen=-1,firing=false,won=false,paused=false;
    const motion=matchMedia('(prefers-reduced-motion:reduce)');
    const save=()=>session?.save(chosen<0?s.steps:s.steps.concat([[chosen,-1]]));
    // Restore only a legal prefix. The optional last entry records a loaded seed.
    for(const entry of session?.moves||[]){
      if(!Array.isArray(entry))break;
      const [i,j]=entry;
      if(j===-1){
        if(Number.isInteger(i)&&seeds[i]&&!s.steps.some(([k])=>k===i))chosen=i;
        break;
      }
      const t=shoot(level,s,i,j);
      if(!t||(t.steps.length===seeds.length&&t.total===target))break;
      history.push(s);s=t;
    }
    const points=tier?[[13,31,3.45],[38,31,3.45],[62,31,3.45],[87,31,3.45],[25,61,6.6],[75,61,6.6]]:
      [[20,31,6],[50,31,6],[80,31,6],[25,61,6.6],[75,61,6.6]];
    board.innerHTML=`<div class="sh9-game">
      <div class="sh9-sky">${landscape(tier)}
        <div class="sh9-hud">
          <div class="sh9-goal"><i>${gIcon('target')}</i>目标 <b>${target}</b></div>
          <div class="sh9-math" role="status"></div>
          <button type="button" class="sh9-pause" aria-pressed="false">定住</button>
        </div>
        ${launcher}
        ${nums.map((n,i)=>balloon(i,n,points[i])).join('')}
        <button type="button" class="sh9-recall" hidden>撤回上一发</button>
      </div>
      <div class="sh9-tray">
        ${[...seeds].map((op,i)=>`<button type="button" class="sh9-ammo sh9-${color[op]}" data-sh9-seed="${i}">
          <span class="sh9-kernel">${op}</span><b>${name[op]}</b>
        </button>`).join('')}
      </div>
    </div>`;
    const find=q=>board.querySelector(q);
    const sky=find('.sh9-sky'),gun=find('.sh9-gun'),nozzle=find('.sh9-nozzle');
    const math=find('.sh9-math'),pause=find('.sh9-pause'),recall=find('.sh9-recall');
    const ammo=Array.from(board.querySelectorAll('.sh9-ammo'));
    const balls=Array.from(board.querySelectorAll('.sh9-ball'));
    const busy=()=>firing||won;
    const clearHint=()=>board.querySelector('.tip9')?.classList.remove('tip9');
    function draw(){
      clearHint();
      const full=s.steps.length===seeds.length;
      recall.textContent='撤回上一发';
      recall.hidden=!full||won;
      math.innerHTML=(s.steps.length>1?'<span>'+s.formula+' = </span>':'<span>当前</span>')+'<b>'+s.total+'</b>';
      math.classList.toggle('sh9-compact',s.formula.length>7);
      math.classList.toggle('sh9-done',won);
      ammo.forEach((button,i)=>{
        const shot=s.steps.find(([slot])=>slot===i);
        button.disabled=!!shot;
        button.setAttribute('aria-pressed',String(chosen===i));
        button.querySelector('b').textContent=shot?nums[shot[1]]:name[seeds[i]];
        button.setAttribute('aria-label',name[seeds[i]]+'种子'+(shot?'已打中 '+nums[shot[1]]:''));
      });
      balls.forEach((b,j)=>{b.hidden=s.steps.some(([,idx])=>idx===j);b.disabled=full;});
      sky.classList.toggle('sh9-loaded',chosen>=0);
      nozzle.style.transform='';
    }
    function undo(){
      if(busy())return;
      if(chosen>=0){chosen=-1;say('种子已经收回，选另一颗试试。');}
      else if(history.length){
        s=history.pop();say('气球回来啦！现在是 '+s.total+'，目标是 '+target+'。');
      }else return say('还没射出种子，先选一颗试试。');
      draw();save();
    }
    function reset(){
      if(busy())return;
      history.length=0;s=empty();chosen=-1;
      draw();save();say('从 0 出发，先选一颗种子，再点数字气球。');
    }
    function hint(){
      if(busy())return;
      clearHint();
      const move=plan(level,s,chosen);
      if(!move){
        recall.textContent=chosen>=0?'收回种子':'撤回上一发';
        recall.hidden=false;recall.classList.add('tip9');
        return say(chosen>=0?'还需要调整前面的出击。先收回种子。':'这样很难得到 '+target+'，撤回一发换个数试试。');
      }
      const [slot,j]=move,op=seeds[slot];
      if(chosen===slot){
        balls[j].classList.add('tip9');
        say('试试打中 '+nums[j]+'，算一算 '+s.total+' '+op+' '+nums[j]+' 是多少？');
      }else{
        ammo[slot].classList.add('tip9');
        say('现在是 '+s.total+'，先选发光的'+name[op]+'种子。');
      }
    }
    function aim(ball){
      const field=sky.getBoundingClientRect(),a=gun.getBoundingClientRect(),b=ball.getBoundingClientRect();
      const x=a.left+a.width/2-field.left,y=a.top+a.height*87/137-field.top;
      const dx=b.left+b.width/2-field.left-x,dy=b.top+b.height*.45-field.top-y;
      nozzle.style.transform='rotate('+Math.atan2(dx,-dy)+'rad)';
      return {x,y,dx,dy};
    }
    async function launch(ball,op){
      const {x,y,dx,dy}=aim(ball);
      if(motion.matches||!ball.animate)return;
      const pip=document.createElement('span');
      pip.className='sh9-projectile sh9-kernel sh9-'+color[op];
      pip.style.left=x+'px';pip.style.top=y+'px';pip.textContent=op;sky.append(pip);
      gun.animate([{translate:'0 0'},{translate:'0 10%'},{translate:'0 0'}],{duration:280});
      await pip.animate([{transform:'scale(.22)'},{transform:'translate('+dx+'px,'+dy+'px) scale(1.1)'}],
        {duration:260,easing:'ease-out'}).finished;
      pip.remove();
      const burst=document.createElement('span');
      burst.className='sh9-burst';burst.style.left=x+dx+'px';burst.style.top=y+dy+'px';
      burst.innerHTML=gIcon('star');
      sky.append(burst);
      const pop=ball.animate([{transform:'scale(1)'},{transform:'scale(1.23)'},{transform:'scale(.12)',opacity:0}],
        {duration:190,fill:'forwards'});
      await pop.finished;pop.cancel();
      burst.remove();
    }
    async function fire(j){
      if(busy())return;
      if(chosen<0)return say('先选下方的一颗种子，再点数字气球。');
      const t=shoot(level,s,chosen,j);
      if(!t)return say('当前只有 '+s.total+'，不够减去 '+nums[j]+'。换个小一点的数，或改选加法。');
      const op=seeds[chosen];
      clearHint();firing=true;board.classList.add('busy9');sound('fire');
      try{await launch(balls[j],op);}
      finally{board.classList.remove('busy9');firing=false;}
      if(!board.isConnected)return;
      const hit=s.total+' '+op+' '+nums[j]+' = '+t.total+'。';
      history.push(s);s=t;chosen=-1;
      const left=seeds.length-s.steps.length;
      won=!left&&s.total===target;
      draw();sound('hit');
      if(won)return win(s.formula+' = '+target+'，最后一发正好命中！');
      save();
      say(hit+(left?'还剩 '+left+' 颗种子，目标是 '+target+'。':'目标是 '+target+'，撤回上一发再试试。'));
    }
    balls.forEach((ball,j)=>{
      ball.onclick=()=>fire(j);
      ball.onpointerenter=()=>{if(chosen>=0&&!busy())aim(ball);};
    });
    ammo.forEach((seed,i)=>{
      seed.onclick=()=>{
        if(busy())return;
        chosen=chosen===i?-1:i;
        draw();save();sound('plant');
        say(chosen<0?'种子已收回。':'已装上'+name[seeds[i]]+'种子。点气球，算一算 '+s.total+' '+seeds[i]+' □。');
      };
    });
    pause.onclick=()=>{
      if(busy())return;
      paused=!paused;sky.classList.toggle('sh9-fixed',paused);
      pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'放飞':'定住';sound('tap');
    };
    recall.onclick=undo;
    draw();
    if(s.steps.length||chosen>=0)say('接着上次玩。当前是 '+s.total+'，目标是 '+target+'。');
    return {busy,undo,reset,hint};
  };
})();
