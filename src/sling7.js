// The preview, live seed and hints all follow one fixed-step flight in 800 × 475 units.
(() => {
  'use strict';
  const X=90,Y=385,R=12,ground=430,dt=1/160,g=600;
  const levels=[
    {targets:[[355,300],[705,220]],angle:40,power:80},
    {targets:[[540,240],[705,160]],angle:35,power:80,wall:[370,250,453,430]},
    {targets:[[470,200],[705,180]],angle:20,power:45,wall:[224,0,266,314],pad:[310,490,390]}
  ];
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const snap=(v,lo,hi)=>clamp(Math.round(v/5)*5,lo,hi);
  function trace({targets,wall,pad},{angle,power,mask}){
    const a=angle*Math.PI/180,dx=Math.cos(a),dy=-Math.sin(a);
    let x=X+60*dx,y=Y+60*dy,vx=7*power*dx,vy=7*power*dy;
    const points=[[x,y]];
    let bounce=-1,end='miss',hit=-1;
    while(x<800){
      const nextY=y+vy*dt+g*dt*dt/2;
      if(pad&&bounce<0&&y<pad[2]-R&&nextY>=pad[2]-R){
        // Find the contact instant, then add the mushroom's spring energy.
        const fallSpeed=Math.sqrt(vy*vy+2*g*(pad[2]-R-y));
        const time=(fallSpeed-vy)/g,contact=x+vx*time;
        if(contact>=pad[0]&&contact<=pad[1]){
          x=contact;y=pad[2]-R;vx*=.91;vy=-Math.hypot(fallSpeed*.75,430);
          bounce=points.length;
          points.push([x,y]);
          continue;
        }
      }
      x+=vx*dt;y=nextY;vy+=g*dt;
      points.push([x,y]);
      if(wall&&Math.hypot(x-clamp(x,wall[0],wall[2]),y-clamp(y,wall[1],wall[3]))<=R){end='wall';break;}
      if(pad&&bounce<0&&x>=pad[0]-R&&x<pad[1]&&y>pad[2]-R){end='short';break;}
      if(y<R){end='sky';break;}
      if(y>=ground-R||x>800)break;
      hit=targets.findIndex(([tx,ty],i)=>!(mask&(1<<i))&&(x-tx)**2+(y-ty)**2<=(33+R)**2);
      if(hit!==-1){end='hit';break;}
    }
    return {points,bounce,end,hit};
  }

  // Keep as much of the player's own aim as possible.
  function assist(level,state){
    let best,minimum=Infinity;
    for(let angle=10;angle<=75;angle+=5)for(let power=25;power<=100;power+=5){
      const cost=Math.abs(state.angle-angle)+Math.abs(state.power-power);
      if(cost>=minimum)continue;
      const aim={...state,angle,power};
      if(trace(level,aim).hit>=0){best=aim;minimum=cost;}
    }
    return best;
  }

  const gradient=(id,top,bottom)=>`<linearGradient id="sl7-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
  const place=(x,y,scale,body)=>`<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
  const cloud='<path d="M0 0Q-8-25 24-23C34-67 86-66 99-29Q127-36 136-13Q162-15 167 0Z" fill="#fffbe4"/>';
  const flower='<path d="M0 12V0" stroke="#358332" stroke-width="5"/><path d="M0 9Q-14 11-11 1Z" fill="#39833c"/><path d="M0-4C-15-19-21 3-7 1C-16 15 7 13 3 4C18 11 18-9 7-5C15-16-7-21 0-4" fill="#fffce2"/><circle cy="-2" r="5" fill="#ffaf12"/>';
  const tree='<rect x="-5" width="10" y="-51" height="56" rx="5" fill="#99704a"/><path d="M0-115Q-22-115-34-58Q-50-9 0-12Q47-13 34-56Q23-114 0-115" fill="#52b879"/><path d="M0-115Q-24-113-34-58Q-44-28-24-17Q-37-57 7-114" fill="#bbee76"/>';
  function valley(tier){
    const sky=[['#49c8ff','#fffdc9'],['#ff9f91','#fff4b6'],['#9789fb','#ffd1c3']][tier];
    return `<defs>
      ${gradient('sky',...sky)}${gradient('hills','#4bb8bd','#b2e58a')}${gradient('turf','#deff55','#67b528')}
      ${gradient('barrel','#a6f54d','#209162')}${gradient('rock','#bed5ea','#8593bf')}
      ${gradient('bubble','#adf6ff','#548bff')}${gradient('cap','#ff817a','#e32b43')}
    </defs>
    <rect width="800" height="475" fill="url(#sl7-sky)"/>
    <circle cx="110" cy="86" r="60" fill="#ffffbf" opacity=".24"/><circle cx="110" cy="86" r="45" fill="#fff488"/>
    <g opacity=".91">${place(-18,139,1.05,cloud)+place(273,72,.67,cloud)+place(435,203,1.17,cloud)+place(666,152,.98,cloud)}</g>
    <path d="M0 307Q98 170 185 275Q273 149 356 272Q421 206 524 295Q674 156 800 254V430H0" fill="url(#sl7-hills)"/>
    <path d="M0 312Q182 215 384 355Q686 202 800 305V438H0" fill="#84d480"/>
    ${[[39,343,1.16],[176,364,.63],[218,365,.88],[568,348,.52],[610,349,.72],[786,348,1.07]].map(p=>place(...p,tree)).join('')}
    <path d="M0 332Q226 376 477 345T800 332V438H0" fill="#bcdf51"/>
    <path d="M0 401Q183 330 439 385T800 376V440H0" fill="#8fcc39"/>
    <path d="M0 421Q177 394 364 419T800 403V449H0" fill="#63a737"/>
    ${[[24,414,1],[194,418,.8],[223,419,1.15],[514,416,.7],[690,414,1.13],[751,411,.82]].map(p=>place(...p,flower)).join('')}
    <rect y="432" width="800" height="45" fill="#bb6434"/>
    <path fill="url(#sl7-turf)" stroke="#507029" stroke-width="4" d="M-3 429H803V456Q766 472 735 453Q671 471 638 455Q607 485 556 454Q496 472 439 454Q368 474 320 454Q268 484 219 453Q171 471 103 454Q51 484-3 454Z"/>
    <path d="M0 433H800" stroke="#efff99" stroke-width="5"/>`;
  }
  function obstacle({wall,pad}){
    if(!wall)return '';
    const [x,y,x2,y2]=wall,width=x2-x,rows=pad?8:4,h=(y2-y)/rows;
    const rock=Array.from({length:rows},(_,i)=>place(x,y+i*h,1,`
      <rect width="${width}" height="${h}" rx="8" fill="url(#sl7-rock)" stroke="#52507a" stroke-width="4"/>
      <path d="M7 13Q7 6 14 6H${width-9}" stroke="#eef7ff" stroke-width="4" fill="none"/>
      <path d="M${width-24} ${h-7}h12" stroke="#777da8" stroke-width="5"/>`)).join('');
    if(!pad)return rock+place(x,y,1,'<path d="M-4 8Q-4-1 6-1H77Q88 0 87 11Q86 26 69 17Q67 36 49 21Q28 29 24 17Q-2 30-4 8" stroke="#486e32" stroke-width="3" fill="url(#sl7-turf)"/>');
    return rock+`<g class="sl7-mushroom" stroke="#70302d" stroke-width="4">
      <rect x="357" y="401" width="86" height="30" rx="10" fill="#fff1ad"/>
      <path fill="url(#sl7-cap)" d="M310 400Q310 390 323 390H477Q490 390 490 400V405Q490 416 477 416H323Q310 416 310 405Z"/>
      <path d="M322 395H478" stroke="#ffb896" stroke-width="4"/>
      <path d="M335 404H463" stroke="#fff5db" stroke-width="13" stroke-dasharray=".1 32"/>
      <path d="M382 374L400 359L418 374M382 352L400 337L418 352" fill="none" stroke="#fff8d5" stroke-width="10"/>
    </g>`;
  }
  const cannon=`
    <ellipse cx="86" cy="431" rx="75" ry="10" fill="#376621" opacity=".46"/>
    <g transform="translate(${X} ${Y})" stroke="#55301f" stroke-width="5">
      <g class="sl7-barrel">
        <path d="M-20-24H49V22H-20Z" fill="url(#sl7-barrel)"/>
        <path d="M4-15H36" stroke="#eeffb1" stroke-width="6"/>
        <rect x="36" y="-30" width="22" height="60" rx="9" fill="#ffbb2b"/>
        <path d="M45-21V-12" stroke="#fff39a"/>
      </g>
      <path d="M-13-30Q-62-27-56-63Q-26-71-13-30Z" fill="#8ed939"/>
      <path d="M-27-14Q-68 9-76-27Q-62-40-27-14Z" fill="#58bb32"/>
      <circle cx="-7" cy="-3" r="37" fill="url(#sl7-barrel)"/>
      <path d="M-31-17Q-26-29-15-30" stroke="#e1ffa5" stroke-width="7" fill="none"/>
      <path d="M-17-10V-5M6-10V-5M-10 2Q-4 8 2 2" stroke-width="5" fill="none"/>
      <path d="M-51 20H39V36H-51Z" fill="#de7934"/>
      ${[-36,25].map(x=>place(x,29,1,'<circle r="18" fill="#ffa72c"/><circle r="7" fill="#fff296" stroke-width="3"/>')).join('')}
    </g>`;
  const bubble=`<circle r="34" fill="url(#sl7-bubble)" fill-opacity=".84" stroke="#234486" stroke-width="4"/>
    <circle r="30" fill="none" stroke="#d6faff" stroke-width="3"/>
    <path d="M-23-14Q-17-24-7-25" stroke="white" stroke-width="6" fill="none"/>
    ${place(-25,-24,.78,gIcon('star').replace('<svg ','<svg width="64" height="64" '))}
    <path d="M32-35l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#fffde3"/>`;
  const dial=(key,label)=>`<div class="sl7-dial"><button data-sl="${key}-" aria-label="减小${label}">−</button>
    <div>${label}<b class="sl7-${key}"></b></div><button data-sl="${key}+" aria-label="增大${label}">+</button></div>`;

  Harbor.sling=function(root,{tier,variant=tier,win,say,sound}){
    const spec=levels[tier],offset=[0,12,-12,25][(variant-tier+4)%4];
    const level={...spec,targets:spec.targets.map(([x,y],i)=>[x+(i?-offset:offset),y-offset/2])};
    const initial={angle:level.angle,power:level.power,mask:0,shots:0},history=[];
    let state=initial,flight,drag=null,firing=false,finished=false,hintStep=0;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    root.innerHTML=`<div class="sl7-field" aria-label="拖动瞄准">
      <svg viewBox="0 0 800 475" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
        ${valley(tier)+obstacle(level)+cannon}
        <g class="sl7-aim" fill="none" stroke-dasharray="0.1 21"><path stroke="#254970" stroke-width="11"/><path stroke="white" stroke-width="6"/></g>
        ${level.targets.map(([x,y])=>place(x,y,1,`<g class="sl7-orb">${bubble}</g>`)).join('')}
        <g class="sl7-seed">${place(-17,-17,.283,GardenArt.svg('acorn').replace('<svg ','<svg width="120" height="120" '))}</g>
        <g class="sl7-pop"></g>
      </svg>
      <div class="sl7-meter"><i>${gIcon('star')}</i>星泡 <b></b></div>
    </div>
    <div class="sl7-tools">${dial('angle','角度')+dial('power','力度')}
      <button class="primary sl7-launch" data-sl="launch"><i>${gIcon('target')}</i>发射</button>
    </div>`;
    const find=s=>root.querySelector(s);
    const field=find('.sl7-field'),seed=find('.sl7-seed'),aim=find('.sl7-aim'),launch=find('.sl7-launch');
    const balls=[...root.querySelectorAll('.sl7-orb')];
    const busy=()=>firing||finished||!!drag;
    function draw(){
      const {angle,power,mask}=state;
      flight=trace(level,state);
      find('.sl7-barrel').setAttribute('transform',`rotate(${-angle})`);
      find('.sl7-angle').textContent=angle+'°';
      find('.sl7-power').textContent=power;
      find('.sl7-meter b').textContent=(mask===3?2:mask?1:0)+' / 2';
      balls.forEach((ball,i)=>{
        ball.style.display=(mask&(1<<i))?'none':'';
        ball.classList.toggle('sl7-lock',flight.hit===i&&!firing);
      });
      launch.classList.remove('sling7-tip');
      launch.disabled=firing||finished;
      for(const b of root.querySelectorAll('.sl7-dial button')){
        const k=b.dataset.sl;
        b.disabled=firing||finished||({'angle-':angle===10,'angle+':angle===75,'power-':power===25,'power+':power===100})[k];
      }
      const d='M'+flight.points.join('L');
      for(const path of aim.children)path.setAttribute('d',d);
      aim.style.visibility=finished?'hidden':'';
      seed.setAttribute('transform',`translate(${flight.points[0]})`);
    }
    function remember(s){
      history.push(s);
      if(history.length>100)history.shift();
    }
    function advice(){
      if(flight.hit>=0)return say('虚线碰到星泡了，点「发射」试试！');
      if(flight.end==='wall')return say(level.pad?'种子会撞上石柱，调低角度从下面飞过。':'种子会撞上石墙，抬高角度试试。');
      if(flight.end==='sky')return say('飞得太高了，减小角度或力度。');
      if(level.pad&&flight.bounce<0)return say('让虚线落在红蘑菇上，种子才能弹起来。');
      say('角度决定方向，力度越大飞得越远。看看虚线能碰到星泡吗？');
    }
    function point(e){
      const rect=field.getBoundingClientRect();
      const dx=Math.max(0,800*(e.clientX-rect.left)/rect.width-X),dy=Math.max(0,Y-475*(e.clientY-rect.top)/rect.height);
      if(Math.hypot(dx,dy)<20)return;
      const angle=snap(Math.atan2(dy,dx)*180/Math.PI,10,75),power=snap(Math.hypot(dx,dy)/3.4,25,100);
      if(angle===state.angle&&power===state.power)return;
      state={...state,angle,power};draw();advice();
    }
    field.onpointerdown=e=>{
      if(busy()||!e.isPrimary||e.button!==0)return;
      drag={id:e.pointerId,from:state};field.setPointerCapture(e.pointerId);point(e);
    };
    field.onpointermove=e=>{if(drag?.id===e.pointerId)point(e);};
    field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      // A slow WebView may coalesce the last moves of a quick swipe.
      if(e.type==='pointerup')point(e);
      if(state!==drag.from)remember(drag.from);
      drag=null;
    };
    find('.sl7-tools').onclick=e=>{
      const key=e.target.closest('button')?.dataset.sl;
      if(!key||busy())return;
      if(key==='launch')return fire();
      const prop=key.slice(0,-1);
      remember(state);state={...state,[prop]:state[prop]+(key.endsWith('+')?5:-5)};
      draw();sound();advice();
    };
    function flash(x,y,hit){
      const node=find('.sl7-pop');
      node.setAttribute('transform',`translate(${x} ${y})`);
      node.innerHTML=Array.from({length:10},(_,j)=>`<g transform="rotate(${j*36})"><path d="M0 -27V-49" stroke="${hit&&j%2?'#ffb213':'white'}" stroke-width="8"/></g>`).join('');
      if(reduced)node.innerHTML='';
      else node.animate([{opacity:1,scale:'.45'},{opacity:0,scale:'1.5'}],{duration:350,fill:'forwards'});
    }
    function fire(){
      firing=true;remember(state);draw();sound('fire');
      const {points,bounce,hit}=flight,start=performance.now(),last=points.length-1;
      let bounced=false;
      function frame(time){
        if(!root.contains(seed)||!root.isConnected)return;
        const k=reduced?last:clamp(Math.floor((time-start)/(dt*750)),0,last);
        if(!bounced&&bounce>=0&&k>=bounce){
          bounced=true;sound('plant');
          if(!reduced)find('.sl7-mushroom').animate([{translate:'0 0'},{translate:'0 7px'},{translate:'0 0'}],{duration:200});
        }
        seed.setAttribute('transform',`translate(${points[k]}) rotate(${k*3})`);
        if(k<last)return requestAnimationFrame(frame);
        firing=false;hintStep=0;
        const good=hit>=0;
        state={...state,shots:state.shots+1,mask:state.mask|(good?1<<hit:0)};
        finished=state.mask===3;
        flash(...(good?level.targets[hit]:points[last]),good);
        sound(good?'hit':'ouch');draw();
        if(finished)return win('两颗星泡都打中了！一共发射了 '+state.shots+' 次。');
        if(good)say('打中一颗！再调一调方向和力度，找下一颗。');
        else advice();
      }
      requestAnimationFrame(frame);
    }
    draw();
    return {
      busy,
      undo(){
        if(busy())return;
        if(!history.length)return say('还没调整过大炮，拖动画面试试看！');
        state=history.pop();draw();advice();
      },
      reset(){if(!busy()){hintStep=0;history.length=0;state=initial;draw();}},
      hint(){
        if(busy())return;
        if(flight.hit>=0){
          hintStep=0;launch.classList.add('sling7-tip');
          say(`试试角度 ${state.angle}°、力度 ${state.power}。${level.pad?'看看红蘑菇怎样让种子弹起。':'沿虚线看一遍，再点发射。'}`);
          return;
        }
        const target=assist(level,state);
        if(hintStep===0){
          hintStep=1;
          const a0=Math.max(10,Math.floor((target.angle-10)/5)*5),a1=Math.min(75,Math.ceil((target.angle+10)/5)*5);
          const p0=Math.max(25,Math.floor((target.power-10)/5)*5),p1=Math.min(100,Math.ceil((target.power+10)/5)*5);
          say('先把角度调到 '+a0+'°~'+a1+'°，力度调到 '+p0+'~'+p1+'；再点一次提示看准确数字。');
          return;
        }
        hintStep=0;remember(state);state=target;draw();
        launch.classList.add('sling7-tip');
        say(`试试角度 ${state.angle}°、力度 ${state.power}。${level.pad?'看看红蘑菇怎样让种子弹起。':'沿虚线看一遍，再点发射。'}`);
      }
    };
  };
})();
