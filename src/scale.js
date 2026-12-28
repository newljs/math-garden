// The odd acorn's weight is known to be either heavier or lighter for each puzzle.
(() => {
  'use strict';

  function mount(root, options) {
    const {chapter, stage, seed, sound, onWin, onMiss} = options;
    const counts = [[3,3,3],[3,4,5],[4,5,6],[5,6,7],[6,7,8],
      [7,8,9],[7,9,8],[8,9,9],[8,9,9],[6,8,9]];
    const n = counts[chapter][stage];
    const ids = Array.from({length:n}, (_,i)=>i+1);
    const maxTurns = n === 3 ? 1 : 2;
    const heavy = ((seed + chapter + stage) & 1) === 0;
    const weight = heavy ? '重' : '轻';
    const names = ['左盘','右盘','没称的'];
    let answer = (((seed >>> 1) + chapter*5 + stage*7) % n) + 1;
    let pool, pans, turns, step, next, picked, group, result, lesson, showHint, warning;
    const icon = name => '<i>'+gIcon(name)+'</i>';
    const btn = (action, text, style='', attrs='') =>
      `<button type="button" data-scale="${action}" class="sc-btn ${style}" ${attrs}>${text}</button>`;
    const fruit = id => `<span class="sc-nut">${GardenArt.svg('acorn')}<b>${id}</b></span>`;
    const base = `<svg viewBox="0 0 180 230" aria-hidden="true" stroke="#60351c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="90" cy="211" rx="88" ry="12" fill="#25562e" stroke="none" opacity=".28"/>
      <path d="M79 20 L101 20 106 144 Q114 179 137 182 L140 201 H40 L43 182 Q66 179 74 144Z" fill="#c57639"/>
      <path d="M88 45 L87 137 Q84 167 69 178" fill="none" stroke="#ffbe5c" stroke-width="8"/>
      <path d="M87 130 Q90 81 132 91 Q136 126 100 125 L95 136 Q95 151 83 138 Q46 142 44 104 Q79 97 87 130Z" fill="#6cce51"/>
      <path d="M61 115 L85 132 M98 115 L118 102" stroke="#38853a" stroke-width="4"/>
      <rect x="69" y="143" width="42" height="16" rx="7" fill="#ffbc37"/>
      <rect x="41" y="175" width="98" height="18" rx="9" fill="#ffcd60"/>
      <path d="M37 189 H143 Q155 189 162 203 Q164 211 152 211 H28 Q16 211 18 203 Q25 189 37 189Z" fill="#b66332"/>
      <path d="M33 198 H145" stroke="#ed9140" stroke-width="6"/>
    </svg>`;
    function pan(i) {
      return `<button type="button" class="sc-pan sc-p${i}" data-scale="pan${i}" aria-label="选择${names[i]}">
        <svg viewBox="0 0 220 175" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="#61351b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
          <path d="M19 129 L110 0 201 129" stroke-width="8"/>
          <path d="M19 129 L110 0 201 129" stroke="#ffd36f" stroke-width="3.5"/>
          <circle cx="110" cy="0" r="11" fill="#ffd659"/>
          <circle cx="110" cy="0" r="4" fill="#71462e" stroke="none"/>
          <ellipse cx="110" cy="130" rx="102" ry="11" fill="#995126"/>
          <path d="M10 131 Q14 168 102 170 Q202 171 210 131Z" fill="${i?'#da762d':'#208f90'}"/>
          <path d="M14 132 Q27 158 111 158 Q195 158 206 132" stroke="none" fill="${i?'#ffae39':'#44ccbc'}"/>
          <rect x="5" y="124" width="210" height="14" rx="7" fill="#ffbf39"/>
          <path d="M15 129 H200" stroke="#fff296" stroke-width="4"/>
        </svg>
        <span class="sc-load"></span><b class="sc-caption">${names[i]}</b>
      </button>`;
    }
    root.innerHTML = `<div class="scale-game">
      <div class="sc-machine">
        <div class="sc-base">${base}</div>
        <div class="sc-arm"><div class="sc-bar"></div>${pan(0)}${pan(1)}</div>
        <div class="sc-hub">${gIcon('star')}</div>
      </div>
      <div class="sc-paper">
        <div class="sc-title"><strong>找出唯一<span>偏${weight}</span>的橡果</strong><b></b></div>
        <div class="sc-info" role="status"></div>
        <div class="sc-controls"></div>
      </div>
      <div class="sc-tray ${n<6?'sc-few':''} ${n<4?'sc-three':''}"></div>
    </div>`;
    const get = s => root.querySelector('.scale-game '+s);
    const where = id => pans.findIndex(items=>items.includes(id));
    // Each later weighing can distinguish at most three groups: left, right, balanced.
    const minCount = () => Math.ceil((pool.length - 3 ** (turns-1))/2);
    const maxCount = () => Math.min(3 ** (turns-1), Math.floor(pool.length/2));

    function reset() {
      pool=ids.slice();
      turns=maxTurns;
      newLoad();
    }
    function newLoad() {
      step='load'; next=0; pans=[[],[]]; picked=0; group=-1;
      result=lesson=warning=''; showHint=false;
      paint();
    }
    function paint(){
      const loading = step==='load', choosing = step==='choose';
      const full = Math.max(...pans.map(a=>a.length));
      const equal = pans[0].length===pans[1].length;
      const ready = loading && equal && full>=minCount() && full<=maxCount();
      const possible = id => pool.includes(id);
      const active = loading || choosing;
      get('.sc-arm').style.setProperty('--tilt', group<0||group===2?'0deg':(group===0)===heavy?'-9deg':'9deg');
      pans.forEach((items,i)=>{
        const holder = get('.sc-p'+i);
        holder.classList.toggle('sc-current',loading && next===i && items.length<maxCount());
        holder.disabled=!loading;
        holder.querySelector('.sc-load').innerHTML = items.length
          ? items.map(fruit).join('')
          : loading ? '<span class="sc-plus">+</span>' : '';
        holder.querySelector('.sc-caption').textContent = names[i]+(items.length?' · '+items.length:'');
      });
      get('.sc-title b').textContent = '还可称 '+turns+' 次';
      get('.sc-tray').innerHTML = ids.map(id=>{
        const i=where(id);
        const used=loading && i!==-1;
        const label=used?'从'+names[i]+'收回':choosing?'选择':!possible(id)?'已排除':'放入'+names[next];
        return `<button type="button" data-scale="nut" data-num="${id}" aria-label="${label}${id}号果" aria-pressed="${used||picked===id}"
          class="sc-pick ${!possible(id)?'sc-out':''} ${picked===id?'sc-picked':''}"
          ${!active||!possible(id)?'disabled':''}>${fruit(id)}${used?'<b class="sc-tab">'+names[i]+'</b>':''}</button>`;
      }).join('');
      let controls='', info='';
      const tip=btn('hint',icon('bulb')+'提示','sc-aux');
      if(loading){
        const suggested=Math.round(pool.length/3);
        const first=pans[0].length+pans[1].length===0;
        info=first ? (turns===maxTurns?'点下方橡果，轮流放进左盘和右盘。':'只称亮着的橡果。点果子放到两边。')+'<br>两边颗数要一样多。'
          : ready ? '两边各有 '+full+' 颗，可以称了！<br>点已放的果子可以收回。'
          : equal ? '还有 '+(pool.length-2*full)+' 颗没称，太多啦！<br>试试每盘放 '+suggested+' 颗。'
          : '两边颗数要相同。<br>再点一颗放进'+names[next]+'。';
        if(showHint) info=pool.length===2?'只剩两颗，左右各放一颗。<br>看看哪边更'+weight+'。':
          '把 '+pool.length+' 颗尽量分成三组。<br>两盘各放 '+suggested+' 颗，剩下 '+(pool.length-2*suggested)+' 颗不称。';
        if(warning) info=warning;
        controls = tip + btn('clear',icon('reset')+'清空','sc-aux') +
          btn('weigh','称一称','sc-go',ready?'':'disabled');
      } else if(step==='group'){
        info='<strong>'+result+'</strong><br>'+(showHint?lesson:'偏'+weight+'的橡果在哪一组？');
        controls = tip + names.map((txt,i)=>btn('group'+i,txt,'sc-choice')).join('');
      } else if(choosing){
        info='<strong>'+result+'</strong><br>'+(showHint?lesson:'点下方编号，找出偏'+weight+'的橡果。');
        controls = tip + btn('submit',picked?'确认 '+picked+' 号':'确认答案','sc-go',picked?'':'disabled');
      } else {
        const win = step==='win';
        info='<strong>'+(win?'找到啦！'+answer+' 号偏'+weight+'。':'再想一想！')+'</strong><br>'+lesson;
        controls=win ? btn('done',icon('check')+'继续冒险','sc-go')
          : btn('retry',icon('reset')+'换一组再试','sc-go');
      }
      get('.sc-info').innerHTML=info;
      get('.sc-controls').innerHTML=controls;
    }
    function weigh(){
      const size=pans[0].length;
      if(size!==pans[1].length||size<minCount()||size>maxCount())return;
      turns--;
      group=where(answer)===-1?2:where(answer);
      const lower=(group===0)===heavy?0:1;
      result=group===2?'两盘一样重！':names[lower]+'低，'+names[lower]+'更重！';
      lesson=group===2?'两盘平衡，偏'+weight+'的果子在没称的那组。':
        names[lower]+'低，'+names[1-lower]+'高。偏'+weight+'的果子在'+names[group]+'。';
      const groupCount=group===2?pool.length-2*size:size;
      step=groupCount>1?'group':'choose';
      sound('plant');paint();
    }
    function finish(ok) {
      step=ok?'win':'miss';
      sound(ok?'win':'ouch'); paint();
      if(!ok)onMiss();
    }
    root.onclick = e => {
      const b=e.target.closest('button[data-scale]');
      if(!b||b.disabled||!root.contains(b))return;
      const action=b.dataset.scale;
      warning='';
      showHint=action==='hint'&&!showHint;
      if(action==='nut'){
        const id=+b.dataset.num;
        if(!pool.includes(id))return;
        if(step==='choose') picked=id;
        else if(step==='load'){
          const old=where(id);
          if(old!==-1){
            pans[old].splice(pans[old].indexOf(id),1);
            next=old;
          }else if(pans[next].length>=maxCount()){
            warning='每盘最多放 '+maxCount()+' 颗。<br>先点已放的果子收回。';
          }else{
            pans[next].push(id);
            next=pans[0].length<=pans[1].length?0:1;
          }
        }else return;
      }else if(action.startsWith('pan')&&step==='load'){
        next=Number(action.slice(-1));
        warning= pans[next].length===maxCount()?'这边已经放满啦！<br>点已放的果子可以收回。'
          :'已选'+names[next]+'，点下方橡果放入。<br>两边颗数要一样多。';
      }else if(action==='clear'&&step==='load'){
        sound('tap');return newLoad();
      }else if(action==='weigh'&&step==='load'){
        return weigh();
      }else if(action.startsWith('group')&&step==='group'){
        if(+action.slice(-1)!==group)return finish(false);
        pool=pool.filter(id=>group===2?where(id)===-1:where(id)===group);
        sound('hit');return newLoad();
      }else if(action==='submit'&&step==='choose'&&picked){
        return finish(picked===answer);
      }else if(action==='retry'&&step==='miss'){
        answer=answer%n+1;
        sound('tap');return reset();
      }else if(action==='done'&&step==='win'){
        step='done';b.disabled=true;
        return onWin();
      }else if(action!=='hint')return;
      sound(action==='nut'?'plant':'tap');paint();
    };
    reset();
  }
  window.GardenScale={mount};
})();

