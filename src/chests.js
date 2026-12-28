// Deduction by cases. A generated puzzle is published only after checking
// every possible hiding place, including every pair in the advanced puzzles.
(() => {
  'use strict';
  const range=n=>Array.from({length:n},(_,i)=>i);
  function puzzle(ch,st,seed){
    const band=ch===9?st:ch===0?0:ch<4?1:2;
    const n=band===0?3:4, gold=band===2 ? 2 : 1;
    const slots=range(n),sets=range(1<<n).map(mask=>slots.filter(i=>mask>>i&1)).filter(s=>s.length===gold);
    let state=(Math.imul(seed+19,1777)+ch*8191+st*3659)>>>0;
    const random=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return Math.floor(state*n/4294967296);};
    const pool=[];
    function add(text,test,hard=false){
      pool.push({text,test,hard});
    }
    for(const i of slots){
      add((i+1)+' 号箱有宝物',s=>s.includes(i));
      add((i+1)+' 号箱是空的',s=>!s.includes(i));
      if(band>0) {
        for(const j of slots.filter(k=>k>i)){
          const pair=(i+1)+' 号和 '+(j+1)+' 号';
          add(pair+'中恰有一个有宝物',s=>s.includes(i)!==s.includes(j),true);
          if(gold===2)add(pair+'都是空箱',s=>!s.includes(i)&&!s.includes(j),true);
        }
      }
    }
    if(band){
      add('两端至少有一个宝箱装着宝物',s=>s.includes(0)||s.includes(3),true);
      add('偶数号的箱子全是空的',s=>s.every(i=>i%2===0),true);
    }
    if(gold===2){
      add('两个藏有宝物的箱子紧挨着',s=>s[1]===s[0]+1,true);
      add('两个藏宝箱的号码相加是 5',s=>s[0]+s[1]===3,true);
      add('两个藏宝箱的号码相差 2',s=>s[1]-s[0]===2,true);
    }
    for(let attempt=0;attempt<400;attempt++){
      const available=pool.slice(),clues=slots.map(()=>available.splice(random(available.length),1)[0]);
      if(band && clues.filter(c=>c.hard).length<band)continue;
      if(band && new Set(clues.map(c=>sets.map(s=>+c.test(s)).join(''))).size<n)continue;
      const cases=sets.map(boxes=>{
        const truth=clues.map(c=>c.test(boxes));
        return {boxes,truth,count:truth.filter(Boolean).length};
      });
      const options=cases.filter(v=>v.count>0 && v.count<n && cases.filter(u=>u.count===v.count).length===1);
      if(!options.length)continue;
      const solution=options[random(options.length)];
      return {n,gold,cases,solution,clues:clues.map(c=>c.text)};
    }
    throw Error('未能生成唯一解的宝箱谜题');
  }
  // Hand-drawn wood, metal bands and a keyhole.
  const chestArt = (color,open)=>`<svg viewBox="0 0 160 126" aria-hidden="true" stroke="#543224" stroke-width="4" stroke-linejoin="round">
    <ellipse cx="80" cy="113" rx="73" ry="9" fill="#462804" opacity=".2" stroke="none"/>
    <g transform="rotate(${open?-7:0},15,64)">
      <path d="M15 62V40Q15 16 41 16H119Q145 16 145 40V62Z" fill="${color}"/>
      <path d="M17 40Q27 23 48 23H117Q132 24 140 37Z" fill="#fff" opacity=".27" stroke="none"/>
      <path d="M15 48H145V61H15Z" fill="#ffbb32"/>
      <path d="M32 50V31Q32 19 42 16H56Q48 26 48 33V50ZM108 50V31Q108 19 102 16H118Q124 23 124 33V50Z" fill="#ffe47a"/>
    </g>
    ${open?'<path d="M21 65L25 42L50 52L64 26L88 50L105 25L116 47L143 26L136 69Z" fill="#ffe66b" stroke="#ff9f1a"/>':''}
    <path d="M17 60H143L138 107Q137 113 128 113H30Q22 113 21 106Z" fill="${color}"/>
    <path d="M22 84H138" opacity=".5"/>
    <path d="M18 63H142L140 74H20ZM31 72H48L49 111H34ZM111 72H128L125 111H109Z" fill="#ffcc42"/>
    <path d="M25 104H135V112H25Z" fill="#ef9b20"/>
    <rect x="64" y="52" width="32" height="36" rx="9" fill="#ffe26b"/>
    <path d="M77 70a5 5 0 1 1 6 0l2 9H75Z" stroke="none" fill="#563333"/>
    <path d="M34 39L35 29M70 58H85" stroke="white" stroke-linecap="round"/>
  </svg>`;
  function mount(root,options){
    const {chapter,stage,seed,sound,onWin,onMiss}=options;
    const p=puzzle(chapter,stage,seed);
    const target=p.solution.count, marks=p.clues.map(()=>false), picked=new Set();
    const labels=['甲','乙','丙','丁'];
    const key=arr=>arr.map(i=>i+1).join('、')+' 号';
    const colors=['#db6146','#4b9bd1','#6dad43','#ac73d4'];
    const statement=c=>c.truth.map((x,i)=>x?labels[i]:'').filter(Boolean).join('、')||'没有';
    let won=false,help=0,note='';
    const instruction='点选 '+p.gold+' 个藏宝箱，再点亮说真话的 '+target+' 块木牌。';
    function paint(){
      root.innerHTML=`<section class="chest-game">
        <div class="chest-title">${gIcon('crown')}真假宝箱</div>
        <div class="chest-rule">共有 <b>${p.gold}</b> 个箱子藏着宝物，只有 <b>${target}</b> 块木牌说真话。</div>
        <div class="chest-set">${range(p.n).map(i=>`<button data-box="${i}" aria-pressed="${picked.has(i)}" ${won?'disabled':''}>
          ${chestArt(colors[i],picked.has(i))}<strong>${i+1} 号箱</strong></button>`).join('')}</div>
        <div class="planks">${p.clues.map((c,i)=>`<button data-claim="${i}" aria-pressed="${marks[i]}" ${won?'disabled':''}>
          <b>${labels[i]}</b><span>${c}</span><i>${marks[i]?'真':'？'}</i></button>`).join('')}</div>
        <div class="box-note" aria-live="polite">${note||instruction}</div>
        <div class="chest-actions">${won?'<button class="primary" data-open="go">收下宝物</button>':
          '<button class="secondary" data-open="hint">给点线索</button><button class="primary" data-open="test">打开宝箱</button>'}</div>
      </section>`;
    }
    function hint(){
      const c=p.cases.filter(x=>x!==p.solution)[Math.min(help-1,p.cases.length-2)];
      if(!help++)return '假设宝物在 '+key(p.cases[0].boxes)+'，逐句检查，真话会有几句？';
      if(help>p.cases.length)return '剩下的可能是 '+key(p.solution.boxes)+'。看看哪几块木牌说了真话？';
      return '若藏在 '+key(c.boxes)+'，真话有 '+c.count+' 句（需要 '+target+' 句），可以排除。';
    }
    function submit(){
      if(picked.size!==p.gold || marks.filter(Boolean).length!==target){note=instruction;return;}
      const guess=p.cases.find(c=>c.boxes.every(i=>picked.has(i)));
      if(guess===p.solution && marks.every((mark,i)=>mark===guess.truth[i])){
        won=true;
        note='找到啦！只有藏在 '+key(guess.boxes)+' 时，才恰好有 '+target+' 句真话（'+statement(guess)+'）。';
        sound('win');return;
      }
      const diff=guess.truth.findIndex((x,i)=>x!==marks[i]);
      note='假如藏在 '+key(guess.boxes)+'，'+labels[diff]+' 牌的说法就'+(guess.truth[diff]?'成立':'不成立')+'。再检查一下。';
      sound('ouch');onMiss();
    }
    root.onclick=e=>{
      const btn=e.target.closest('button');if(!btn || btn.disabled)return;
      const {box,claim,open}=btn.dataset;
      if(open==='go'&&won){onWin();return;}
      note='';sound('tap');
      if(box!=null){
        if(picked.has(+box))picked.delete(+box);
        else {if(picked.size===p.gold)picked.delete(picked.values().next().value);picked.add(+box);}
      }else if(claim!=null){
        if(!marks[+claim] && marks.filter(Boolean).length===target)note='点一下已亮起的木牌，就可以取消选择。';
        else marks[+claim]=!marks[+claim];
      }else if(open==='hint')note=hint();
      else if(open==='test')submit();
      paint();
    };
    paint();
  }
  window.GardenChests={mount,puzzle,art:chestArt};
})();
