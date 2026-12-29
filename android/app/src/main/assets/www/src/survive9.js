// Weather, stocks and undo are deterministic. Save only the player's decisions.
(() => {
  'use strict';
  const weather={
    calm:{name:'和风',gain:[3,3,3],cost:[2,2,1]},
    sun:{name:'晴天',gain:[4,2,3],cost:[2,3,2]},
    rain:{name:'雨天',gain:[2,5,2],cost:[2,2,2]},
    wind:{name:'大风',gain:[3,3,4],cost:[2,2,3]}
  };
  const forecasts=[
    ['ccc'],['srsr','srrs','rsrs','rssr'],
    ['wsrwr','rwwrs','swrsw','rwsrw'],['wswsr','rwsws','srwws','swrsw']
  ];
  const labels=['果子','清水','木柴'],verbs=['采果','取水','捡柴','搭帐篷','过夜'];
  const BUILD=3,NIGHT=4;
  // Every action goes through this one transition, including forecast planning and replay.
  function island(tier,variant){
    const itinerary=forecasts[tier];
    const days=Array.from(itinerary[variant%itinerary.length],k=>({c:'calm',s:'sun',r:'rain',w:'wind'})[k]);
    const stock=tier?[[2,2,2],[2,3,3],[2,2,3]][tier-1]:[[1,1,2],[1,2,1],[2,1,1]][variant%3];
    const start={day:0,moves:2,stock,tent:false};
    const finished=s=>s.day===days.length;
    const last=s=>s.day===days.length-1;
    const needsTent=tier>=2;
    const reserve=s=>tier===3&&last(s)?2:0;
    const today=s=>weather[days[s.day]];
    function need(s){
      const [fruit,water,wood]=today(s).cost;
      return [fruit+reserve(s),water,wood-Number(s.tent)];
    }
    function act(s,choice){
      if(finished(s)||!Number.isInteger(choice)||choice<0||choice>NIGHT)return;
      const stock=s.stock.slice();
      if(choice===NIGHT){
        if(needsTent&&last(s)&&!s.tent)return;
        const bill=need(s);
        if(bill.some((v,i)=>v>stock[i]))return;
        return {...s,day:s.day+1,moves:2,stock:stock.map((v,i)=>v-bill[i]+(i?0:reserve(s)))};
      }
      if(!s.moves)return;
      if(choice===BUILD){
        if(!needsTent||s.tent||stock[2]<2)return;
        stock[2]-=2;
      }else stock[choice]+=today(s).gain[choice];
      return {...s,moves:s.moves-1,stock,tent:s.tent||choice===BUILD};
    }

    // Try urgent needs, then today's best harvest. Verify the entire future before
    // suggesting anything, including how many resources to carry into the last night.
    const cache=new Map();
    function guide(s){
      const key=[s.day,s.moves,...s.stock,+s.tent].join('/');
      if(cache.has(key))return cache.get(key);
      const {gain}=today(s),bill=need(s);
      const value=i=>10*Number(bill[i]>s.stock[i])+gain[i]-s.stock[i];
      const choices=[0,1,2].sort((a,b)=>value(b)-value(a));
      if(needsTent&&!s.tent)choices.unshift(BUILD);
      if(last(s))choices.unshift(NIGHT);else choices.push(NIGHT);
      const answer=choices.find(choice=>{
        const next=act(s,choice);
        return next&&(finished(next)||guide(next)!==undefined);
      });
      cache.set(key,answer);
      return answer;
    }
    return {start,days,finished,last,needsTent,today,need,reserve,act,guide};
  }
  const svg=(body,box='0 0 64 64')=>'<svg aria-hidden="true" viewBox="'+box+'" stroke="#622f19" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">'+body+'</svg>';
  const sun='<g stroke="#e67513"><path stroke-width="5" d="M32 3v6m0 46v6M3 32h6m46 0h6M12 12l4 4m32 32 4 4m0-40-4 4M16 48l-4 4"/><circle cx="32" cy="32" r="17" fill="#ffd537"/><path d="M21 31q1-9 11-10" stroke="#fffbb5"/></g>';
  const cloud='<path d="M14 39C0 38 0 19 15 19C20 3 44 4 48 19C65 18 65 39 51 39Z" fill="#d4edff" stroke="#33658b"/><path d="M16 24q2-2 5-2q3-9 14-9" stroke="#fff"/>';
  const log='<path d="M10 16 51 7c11-1 13 18 5 21L16 39" fill="#ce7435"/><ellipse cx="13" cy="27" rx="9" ry="12" transform="rotate(-13 13 27)" fill="#ffcb6c"/><path d="m12 24 2 6M27 19l20-5" stroke-width="3"/>';
  const tent='<path d="M2 53 22 11l23 5 17 34-17 5Z" fill="#f68c32"/><path d="M22 11 45 55 2 53Z" fill="#ffdf70"/><path d="M23 26 32 54 14 53Z" fill="#98432e"/><path d="M19 6l5 9m1-9-5 9M33 17l15 31" stroke-width="3"/>';
  const icons={
    calm:svg(sun+'<g transform="translate(0 17) scale(.9)">'+cloud+'</g>'),
    sun:svg(sun),
    rain:svg(cloud+'<path d="m18 47-4 8m18-8-5 12m20-12-4 8" stroke="#1b83e4" stroke-width="6"/>'),
    wind:svg('<g stroke="#277c94" stroke-width="6"><path d="M6 24h30C52 24 48 0 32 12M4 34h47c11 0 11-16 2-16M10 44h24c12 0 11 20-2 14"/></g>'),
    fruit:svg('<path d="M31 22Q25 10 36 5" stroke-width="6"/><path d="M31 17Q31 1 55 5Q50 21 31 17Z" fill="#97dc36"/><path fill="#f84a3c" d="M30 21C-3 3 2 70 31 58C60 72 69 3 30 21Z"/><path d="M17 35q0-7 6-8" stroke="#ffe6b1" stroke-width="6"/><path d="M30 51q13 3 19-11" stroke="#c92837" stroke-width="5"/>'),
    water:gIcon('drop'),
    wood:svg('<g transform="translate(0 21)">'+log+'</g>'+log),
    tent:svg(tent),
    moon:svg('<path d="M49 50C19 75-12 23 27 8Q17 42 49 50Z" fill="#ffda46"/><path d="M47 6l4 10 10 3-10 4-4 10-4-10-9-4 9-3Z" fill="#fff681" stroke-width="3"/>')
  };
  const draw=(x,y,k,body)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>';
  const palm=`
    <path fill="#ad5928" stroke="#753d25" stroke-width="7" d="M11 186Q23 72-22-1L8-7Q63 99 61 187Z"/>
    <path d="M13 17Q38 90 29 175" stroke="#ed9848" stroke-width="12"/>
    <path d="M17 132l34-6M13 98l35-6M8 65l31-7M-4 33l31-10" stroke="#773519" stroke-width="6"/>
    <g stroke="#2d6b32" stroke-width="6" fill="#71c542">
      <path d="M0 0Q-15-80-113-59Q-67-48-64-14L-55-34Q-33-2 0 0M0 0Q37-119 144-58Q93-53 74-23L69-39Q42-1 0 0"/>
      <path fill="#97de41" d="M0 0Q-67-71-155 43Q-116 21-82 34L-78 17L-69 33Q-39 25 0 0M0 0Q82-41 154 32Q80 6 85 38L67 18Q33 28 0 0"/>
      <path fill="#27aa67" d="M0 0Q-78-3-72 115L-39 75L-46 58L-32 68Q-9 47 0 0M0 0Q98 14 85 100L48 63L48 41L37 55Q7 46 0 0"/>
    </g>
    <path d="M5 0Q40-15 107 7M-7-2Q-53-28-100 13M7-14Q46-64 102-61" stroke="#cefa5d" stroke-width="6"/>
    <g fill="#ce8331" stroke="#6d3a17" stroke-width="5"><circle cx="-13" cy="14" r="18"/><circle cx="14" cy="18" r="19"/><circle cx="-4" cy="34" r="16"/></g>`;
  const bushes=`<path fill="#3db958" stroke="#39783b" stroke-width="5" d="M-70 0Q-118-105-31-40Q-40-128 12-49Q69-125 59-38Q129-76 74 0Z"/><path fill="#87db37" d="M-85 1Q-75-47-37-19Q-23-64 11-19Q54-60 76 0Z"/>`;
  const stars=Array.from({length:24},(_,i)=>'<circle cx="'+(i*137%1000)+'" cy="'+(13+i*73%175)+'" r="'+(2+i%3)+'"/>').join('');
  const waves=Array.from({length:31},(_,i)=>'<path d="M'+(i*83%981)+' '+(209+i*37%101)+'q17 5 37 0"/>').join('');
  const dots=Array.from({length:43},(_,i)=>'<ellipse cx="'+(i*143%973)+'" cy="'+(317+i*29%98)+'" rx="'+(3+i%8)+'" ry="3"/>').join('');
  // The island is painted in layers so the sky, sea and sand can change at sunset.
  const beach=svg(`
    <path d="M-5 210Q76 139 120 172Q214 126 277 184Q357 160 400 216M724 203Q760 118 822 158Q917 105 1000 170V209" fill="#5fbfaa"/>
    <path d="M0 210Q100 164 146 190Q193 160 244 210M650 210Q686 157 753 182Q836 120 967 203" fill="#35a991"/>
    <path d="M0 208H1000V419H0Z" fill="var(--sv9-sea)"/>
    <g stroke="#fffee1" opacity=".63" stroke-width="5">${waves}</g>
    <path d="M-20 320Q212 247 433 260T1020 344V439H-20Z" stroke="#e0fff4" stroke-width="22" fill="var(--sv9-sand)"/>
    <path d="M-20 342Q278 208 1020 352" stroke="#fff8b6" stroke-width="11" opacity=".6"/>
    <g fill="#bc7433" opacity=".35">${dots}</g>
    <path d="M245 134q15-12 25 5q6-16 22-11m19-20q9-5 16 4q5-10 16-7m319 47q11-10 21 2q6-12 16-9" stroke="#326477" stroke-width="5"/>
    <g class="sv9-trees">
      ${draw(933,135,.89,palm)}${draw(91,160,1,palm)}
      ${draw(38,351,1.14,bushes)}${draw(985,346,1,bushes)}
      ${draw(78,399,.8,bushes)}${draw(930,394,.91,bushes)}
    </g>
    <g fill="#8b411a" opacity=".28"><ellipse cx="322" cy="357" rx="110" ry="16"/><ellipse cx="536" cy="367" rx="106" ry="13"/><ellipse cx="773" cy="357" rx="107" ry="17"/></g>
    <g class="sv9-stars" fill="#fffacc">${stars}</g>
  `,'0 0 1000 410');
  const fire=svg(`
    <path d="M13 55 51 45m0 10L13 45" stroke-width="12"/><path d="M13 55 51 45m0 10L13 45" stroke="#a7682d" stroke-width="7"/>
    <circle cx="12" cy="54" r="5" fill="#ffdc75" stroke-width="2"/><circle cx="51" cy="54" r="5" fill="#ffdc75" stroke-width="2"/>
    <g class="sv9-flame"><path d="M25 47Q5 39 17 19Q21 26 25 22Q31 16 27 4Q43 11 40 25L46 19Q59 42 39 47Z" fill="#fc7022" stroke-width="3" stroke="#be3e16"/>
    <path d="M31 47Q17 45 25 32Q32 39 35 23Q46 43 34 47" fill="#ffed5f"/></g>`);
  function mount(board,{tier,variant,say,win,sound,art,session}){
    const map=island(tier,variant);
    let state=map.start,busy=false;
    const history=[],actions=[];
    function remember(choice,next){
      history.push(state);actions.push(choice);state=next;
    }
    for(const choice of session?.moves||[]){
      const next=map.act(state,choice);
      if(!next||map.finished(next))break;
      remember(choice,next);
    }
    const save=()=>session?.save(actions.slice());
    const short=()=>map.need(state).map((v,i)=>v>state.stock[i]?labels[i]+'差 '+(v-state.stock[i]):'').filter(Boolean);
    const missing=()=>{
      const list=short();
      if(map.last(state)&&map.needsTent&&!state.tent)list.push('还要搭帐篷');
      return list.join('，');
    };
    function describe(){
      if(map.finished(state))return '救援船来了，芽芽平安回家！';
      const lack=missing();
      if(!state.moves)return lack?lack+'。撤回一步再试吧。':'物资齐了，点「过夜」吧！';
      if(map.reserve(state))return '最后一夜用 2 个果子，还要留 2 个，一共要备 4 个。';
      if(map.needsTent&&!state.tent)return '花 2 捆柴搭帐篷，从今晚起每天少用 1 捆柴。';
      if(!actions.length)return '每天可以行动 2 次。'+(tier?'点上方天气图标看预报。':'看看今晚还缺什么，点下方按钮收集。');
      return lack?lack+'。先准备物资吧。':'今晚的物资够了，可以为明天留点余量。';
    }

    function draw(){
      const won=map.finished(state),day=won?state.day-1:state.day;
      const kind=map.days[day],info=weather[kind];
      const needs=won?[0,0,0]:map.need(state);
      const site=map.needsTent&&!state.tent;
      const ready=!won&&!missing(),stuck=!won&&!ready&&!state.moves;
      const symbols=['fruit','water','wood','tent','moon'];
      const text=info.gain.map(x=>'+'+x).concat(state.tent?'省 1 柴':'用 2 柴',ready?'已备齐':'待准备');
      const weatherLine=map.days.map((k,i)=>`<button class="${i===day?'sv9-current':i<day?'sv9-past':''}" data-sv9-look="${i}" aria-label="第${i+1}天，${weather[k].name}">${icons[k]}</button>`).join('');
      const cards=state.stock.map((v,i)=>{
        const ok=v>=needs[i];
        const caption=won?'剩余':i===0&&map.reserve(state)?'用 2 留 2':'今夜用 '+needs[i];
        return `<div class="sv9-store ${ok?'sv9-ok':'sv9-short'}">
          <i>${icons[symbols[i]]}</i><div><strong>${labels[i]} <b>${v}</b></strong><small>${caption}</small></div>
          <em>${ok?gIcon('check'):'差'+(needs[i]-v)}</em></div>`;
      }).join('');
      const buttons=(map.needsTent?[0,1,2,3,4]:[0,1,2,4]).map(i=>{
        const blocked=won||!map.act(state,i);
        return `<button data-sv9="${i}" class="sv9-${symbols[i]} ${blocked?'sv9-dim':''}" aria-label="${verbs[i]}，${text[i]}">
          <i>${icons[symbols[i]]}</i><strong>${i===BUILD&&state.tent?'已搭好':verbs[i]}</strong><span>${text[i]}</span></button>`;
      }).join('');
      board.innerHTML=`<div class="sv9 sv9-day-${kind}">
        <div class="sv9-island">
          <div class="sv9-sky"></div>${beach}
          <i class="sv9-orb">${icons.sun}</i><i class="sv9-evening">${icons.moon}</i>
          <div class="sv9-hero">${art('bud')}</div>
          <div class="sv9-fire">${fire}</div>
          <div class="${site?'sv9-site':'sv9-camp'}">${map.needsTent?icons.tent:art('house')}</div>
          <div class="sv9-air"></div>
        </div>
        <div class="sv9-row">
          <strong>第 ${day+1} / ${map.days.length} 天</strong>
          <div class="sv9-forecast">${weatherLine}</div>
          <strong>${won?'平安过夜':'行动 <i>'+gIcon('bolt')+'</i>'+state.moves+' / 2'}</strong>
        </div>
        <div class="sv9-supplies">${cards}</div>
        <div class="sv9-tools">${won?'<div class="sv9-safe"><i>'+gIcon('flag')+'</i>救援船来了！芽芽平安回家！</div>':buttons}</div>
        ${stuck?'<button class="sv9-back" data-sv9="back">物资不足 · 撤回一步</button>':''}
      </div>`;
    }
    function undo(){
      if(busy||!history.length)return;
      state=history.pop();actions.pop();save();draw();say(describe());
    }
    function reset(){
      if(busy)return;
      state=map.start;history.length=actions.length=0;save();draw();say(describe());
    }
    function backButton(){
      let el=board.querySelector('.sv9-back');
      if(!el){
        el=document.createElement('button');el.className='sv9-back';el.dataset.sv9='back';
        el.textContent='撤回一步';board.querySelector('.sv9').append(el);
      }
      return el;
    }
    function hint(){
      if(busy||map.finished(state))return;
      const move=map.guide(state);
      const el=move===undefined?backButton():board.querySelector('[data-sv9="'+move+'"]');
      el.classList.add('tip9');
      if(move===undefined)say('这样备货撑不到最后。先点亮框撤回一步，再换个计划。');
      else if(move===BUILD)say('现在搭帐篷，今夜就能省 1 捆柴，后面每晚都能省。');
      else if(move===NIGHT)say('物资够了。点「过夜」，扣掉今夜所需，留下多余的物资。');
      else {
        const gain=map.today(state).gain[move];
        say(verbs[move]+'，'+labels[move]+'会有 '+state.stock[move]+' + '+gain+' = '+(state.stock[move]+gain)+'。'+
          (state.stock[move]>=map.need(state)[move]?'趁今天多存一点。':'今晚要备 '+map.need(state)[move]+'。'));
      }
      save();
    }
    function play(choice){
      if(busy||map.finished(state))return;
      const next=map.act(state,choice);
      if(!next){
        if(choice===NIGHT)return say(missing()+'。先备齐再过夜。');
        if(choice===BUILD&&state.tent)return say('帐篷已经搭好，每晚都能省 1 捆柴。');
        if(!state.moves)return say(describe());
        return say('搭帐篷需要 2 捆木柴，先捡柴吧。');
      }
      if(choice!==NIGHT){
        sound('plant');
        remember(choice,next);save();draw();
        if(choice===BUILD)board.querySelector('.sv9-camp').classList.add('sv9-pop');
        else board.querySelectorAll('.sv9-store')[choice].classList.add('sv9-pop');
        say(choice===BUILD?'帐篷搭好了！过夜所需的木柴已经减少了 1 捆。':describe());
        return;
      }
      sound('hit');
      const finish=()=>{
        busy=false;board.classList.remove('busy9');
        if(!board.isConnected)return;
        remember(choice,next);
        if(map.finished(next)){
          draw();
          win('平安度过 '+map.days.length+' 夜，'+(tier===3?'带着 '+state.stock[0]+' 个果子等到了救援队！':'芽芽等到了救援船！'));
        }else{
          save();draw();say(describe());
        }
      };
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)return finish();
      busy=true;board.classList.add('busy9');
      board.querySelector('.sv9').classList.add('sv9-night');
      say('夜幕降临，篝火亮起来了。芽芽安心休息啦！');
      setTimeout(finish,860);
    }
    board.onclick=e=>{
      const button=e.target.closest('button');
      if(!button||busy||map.finished(state))return;
      if(button.hasAttribute('data-sv9-look')){
        const i=Number(button.dataset.sv9Look),f=weather[map.days[i]];
        const [a,b,c]=f.gain;
        say('第 '+(i+1)+' 天'+f.name+'。采果 +'+a+'，取水 +'+b+'，捡柴 +'+c+'。过夜用果 2、水 '+f.cost[1]+'、柴 '+(f.cost[2]-Number(state.tent))+'。');
        return;
      }
      if(button.dataset.sv9==='back')undo();else play(Number(button.dataset.sv9));
    };
    draw();say(describe());
    return {hint,undo,reset,busy:()=>busy};
  }
  window.Harbor ||= {};
  Harbor.survive=mount;
})();
