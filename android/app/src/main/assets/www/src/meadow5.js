// The garden and the apiary share a frame. Their puzzles and move checkers
// are pure so the same rules can be exercised without a browser.
(() => {
  'use strict';
  const all = n => Array.from({length:n},(_,i)=>i);
  function random(seed) {
    let state = (Math.imul(seed|0,0x9e3779b1)+7051)>>>0;
    return n => {
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(n*state/4294967296);
    };
  }
  function measure(p,x,y) {
    const used=(p.wall?x:2*x)+2*y;
    const blocked=!!p.rock && p.rock.x<=x && p.rock.y<=y;
    return {x,y,used,blocked,area:x*y};
  }
  function rectangles(p) {
    return all(p.cols*p.rows).map(i=>measure(p,i%p.cols+1,1+Math.floor(i/p.cols)))
      .filter(r=>r.used===p.budget && !r.blocked);
  }
  function fencePuzzle(level,seed) {
    const rand=random(seed);
    const p={level,cols:6+level,rows:level?6:5,wall:level===2,rock:null};
    if(level===0){
      const x=2+rand(4), y=2+rand(3);
      p.budget=2*(x+y);
      p.target=x*y;
    } else if(level===1) {
      p.budget=12+rand(7)*2;
    } else {
      p.budget=11+rand(6);
      const open=rectangles(p);
      // A rock must exclude at least one legal size and still leave a choice.
      const rocks=all(p.cols*p.rows).map(i=>({x:1+i%p.cols,y:1+Math.floor(i/p.cols)}))
        .filter(rock=>{
          const n=open.filter(r=>r.x<rock.x || r.y<rock.y).length;
          return n>=2 && n<open.length && (rock.x>2 || rock.y>2);
        });
      p.rock=rocks[rand(rocks.length)];
    }
    const valid=rectangles(p);
    if(level) p.target=Math.max(...valid.map(r=>r.area));
    p.solutions=valid.filter(r=>r.area===p.target);
    return p;
  }
  function fenceResult(p,x,y) {
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||x>p.cols||y>p.rows) return 'outside';
    const r=measure(p,x,y);
    return r.blocked?'rock':r.used!==p.budget?'budget':r.area!==p.target?'area':'win';
  }

  const delta={R:[1,0],D:[0,1],L:[-1,0],U:[0,-1]};
  const direction={R:'右',D:'下',L:'左',U:'上'};
  function move(p,cell,op) {
    const [dx,dy]=delta[op];
    const x=cell%p.cols+dx, y=Math.floor(cell/p.cols)+dy;
    return x<0||x>=p.cols||y<0||y>=p.rows ? -1 : y*p.cols+x;
  }
  function beePuzzle(level,seed) {
    const rand=random(seed);
    // Construct a route before sampling any obstacles. Reflection preserves
    // the command budget and the loop, but changes the on-screen directions.
    const patterns=[
      ['RRUUR','RUURU','RURRU','UURRR','URRRU','RURUR','RRRUU','RRURU','URRUR'],
      ['RRU','RUR','URR','UUR','URU','RUU'],
      ['RRUU','URRU','UURR','RUUR','RRRU','RRUR','RURR','URRR','URDR','RURD','RRU','URR','RUR']
    ][level];
    const p={level,cols:[5,5,7][level],rows:[4,5,5][level],limit:[5,3,4][level]};
    const pattern=patterns[rand(patterns.length)];
    const repeat=level===0?1:level===1?2:pattern.includes('D')||pattern.length===3?3:2;
    const flipX=rand(2), flipY=rand(2);
    const flip={R:flipX?'L':'R',U:flipY?'D':'U',D:flipY?'U':'D'};
    const code=[...pattern].map(op=>flip[op]).join('');
    const path=[[0,0]];
    for(const op of code.repeat(repeat)){
      const [x,y]=path[path.length-1], [dx,dy]=delta[op];
      path.push([x+dx,y+dy]);
    }
    const offset=(axis,size)=>{
      const v=path.map(xy=>xy[axis]), min=Math.min(...v);
      return rand(size-Math.max(...v)+min)-min;
    };
    const ox=offset(0,p.cols),oy=offset(1,p.rows);
    const cells=path.map(([x,y])=>(y+oy)*p.cols+(x+ox));
    p.start=cells[0]; p.home=cells[cells.length-1];
    function sample(pool,n) {
      return all(n).map(()=>pool.splice(rand(pool.length),1)[0]);
    }
    p.flowers=sample(cells.slice(1,-1),level+1);
    p.rocks=sample(all(p.cols*p.rows).filter(i=>!cells.includes(i)),[2,4,7][level]);
    p.example={code,repeat};
    return p;
  }
  // Return a trace up to the first error. Both single-stepping and playback
  // use it. The example is never consulted when accepting a solution.
  function trace(p,code,repeat) {
    const cells=[p.start];
    if(!code.length || code.length>p.limit || /[^LRUD]/.test(code) ||
       !Number.isInteger(repeat) || repeat<1 || repeat>3) return {cells,result:'invalid'};
    for(const op of code.repeat(repeat)) {
      const next=move(p,cells[cells.length-1],op);
      if(next===-1 || p.rocks.includes(next)) return {cells,result:next===-1?'edge':'rock',at:next};
      cells.push(next);
    }
    const result=cells[cells.length-1]!==p.home?'away':
      p.flowers.some(id=>!cells.includes(id))?'missing':'win';
    return {cells,result};
  }

  // Small painted cut-outs, with no shared SVG IDs when several games are mounted.
  const svg=(content,extent='0 0 100 100')=>'<svg viewBox="'+extent+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+content+'</svg>';
  const blossom=(fill='#ff7759')=>
    '<g stroke="#36542a" stroke-width="4"><path d="M49 87Q20 89 16 63Q38 60 49 79Q58 59 85 64Q83 89 49 87Z" fill="#6bd03e"/>'+
    '<path d="M30 72Q47 78 49 86L72 73" stroke="#418920" stroke-width="3" fill="none"/></g>'+
    '<path d="M50 20C71-5 91 23 76 37C106 49 87 79 65 65C63 92 31 89 34 65C12 77-3 45 24 37C8 15 36-3 50 20Z" fill="'+fill+'" stroke="#803823" stroke-width="4"/>'+
    '<path d="M23 26Q24 16 34 18" fill="none" stroke="#fff5d0" stroke-width="5"/>'+
    '<circle cx="50" cy="43" r="17" fill="#ffca24" stroke="#993e18" stroke-width="4"/><ellipse cx="45" cy="36" rx="6" ry="3" fill="#fffab1"/>';
  const flowers=['#ff7955','#ffadce','#fffadd','#ff9870'].map(c=>svg(blossom(c)));
  const rock=svg('<path d="M8 73L13 48L33 26L57 20L82 36L94 72L75 84H23Z" fill="#78708d" stroke="#413551" stroke-width="5"/>'+
    '<path d="M15 67L18 49L35 29L56 23L78 37L59 54L53 74Z" fill="#b8b4cc"/>'+
    '<path d="M19 48L35 30L55 25L58 43Z" fill="#e6e1ec"/><path d="M7 81Q2 58 21 75Q23 60 32 84Z" fill="#a8e754" stroke="#426e26" stroke-width="3.4"/>');
  const bee=svg('<g stroke="#56351d" stroke-width="3.6">'+
    '<path d="M43 41C7 40 6 14 21 10C36 5 43 24 43 41Z" fill="#a7e7ff"/>'+
    '<path d="M39 40C26 8 55-1 59 14Q64 27 39 40Z" fill="#e1f9ff"/>'+
    '<path d="M21 51L4 61L27 67Z" fill="#643420"/>'+
    '<ellipse cx="41" cy="59" rx="31" ry="25" fill="#ffbd19"/>'+
    '<path d="M30 36Q19 59 31 82L41 84Q28 59 43 34Z" fill="#703b25" stroke="none"/>'+
    '<path d="M62 36Q58 21 51 19M76 34Q78 19 85 19" fill="none"/>'+
    '<circle cx="51" cy="18" r="3" fill="#7a432f"/><circle cx="86" cy="18" r="3" fill="#7a432f"/>'+
    '<path d="M40 60C40 23 94 23 95 57C97 93 40 93 40 60Z" fill="#ffe45c"/>'+
    '<path d="M49 67Q68 89 90 66Q87 81 69 81Q55 81 49 67Z" fill="#ffba23" stroke="none"/>'+
    '<path d="M64 64Q68 70 74 64" fill="none" stroke-width="3"/></g>'+
    [58,80].map(x=>'<ellipse cx="'+x+'" cy="54" rx="3.2" ry="5.2" fill="#482631"/><circle cx="'+(x-1)+'" cy="52" r="1.3" fill="white"/>').join('')+
    '<path d="M50 48Q54 40 62 40" fill="none" stroke="#fffad6" stroke-width="4"/><path d="M52 63H57M82 63H87" stroke="#fc8f51" stroke-width="5"/>');
  const hive=svg('<ellipse cx="50" cy="86" rx="43" ry="7" fill="#423c233f"/>'+
    '<g stroke="#743d1b" stroke-width="4"><path d="M51 19Q50 1 67 4Q73 22 51 19M50 17Q28 20 31 6Q46 2 50 17" fill="#74c732"/>'+
    [19,33,47,61].map((y,i)=>'<rect x="'+(27-5*i)+'" y="'+y+'" width="'+(46+i*10)+'" height="23" rx="12" fill="'+['#ffe670','#ffcb38','#ffaf1e','#e28216'][i]+'"/>').join('')+
    '<path d="M36 84V67C36 48 64 48 64 67V84Z" fill="#532a1b"/></g>'+
    '<path d="M36 26H48M28 41H40M23 55H30" stroke="#fff4a0" stroke-width="5"/>');
  const fenceArt=svg('<ellipse cx="50" cy="80" rx="47" ry="14" fill="#97d63e" stroke="#397629" stroke-width="3.5"/>'+
    '<g transform="translate(24 2) scale(.62)">'+blossom()+'</g><g transform="translate(-3 17) scale(.5)">'+blossom('#fff9d9')+'</g>'+
    '<g stroke="#743c21" stroke-width="3.7"><rect x="4" y="59" width="92" height="14" rx="4" fill="#e78e31"/>'+
    [12,43,74].map(x=>'<g transform="translate('+x+' 43)"><path d="M0 9L7 0L14 9V40H0Z" fill="#ffce70"/><circle cx="7" cy="22" r="2.2" fill="#a9612a" stroke="none"/></g>').join('')+'</g>');
  const pic=kind=>kind==='fence'?fenceArt:bee;
  const arrow=op=>svg('<path transform="rotate('+['R','D','L','U'].indexOf(op)*90+' 50 50)" d="M11 37H50V15L90 50L50 85V63H11Z" fill="#fffde1" stroke="#553317" stroke-width="7"/>');
  const btn=(key,label,disabled=false,cls='',attrs='')=>'<button type="button" data-md="'+key+'" class="ar-btn '+cls+'" '+attrs+(disabled?' disabled':'')+'>'+label+'</button>';
  const ic=name=>'<i>'+window.gIcon(name)+'</i>';
  const shortcuts=(canUndo,canReset,busy=false)=>'<div class="ar-mini">'+btn('hint',ic('bulb')+'提示',busy)+
    btn('undo','撤销',!canUndo||busy)+btn('reset',ic('reset')+'重置',!canReset)+'</div>';

  function mount(root,options) {
    const {kind,chapter,stage,seed,sound=()=>{},onWin,onMiss,onHint=()=>{}}=options;
    const level=options.level??(chapter===9?stage:chapter<2?0:chapter<6?1:2);
    const isFence=kind==='fence';
    const p=(isFence?fencePuzzle:beePuzzle)(level,seed);
    const title=isFence?'篱笆花圃':'蜜蜂编程';
    root.innerHTML='<section class="ar-game md-game md-'+kind+'">'+
      '<div class="ar-play"></div><div class="ar-note">'+
      '<div class="ar-head"><strong><span class="ar-title-ic">'+pic(kind)+'</span>'+title+'</strong><span class="ar-count"></span></div>'+
      '<div class="ar-rule"></div><div class="ar-info" role="status"></div>'+
      '<div class="ar-tools"></div><div class="ar-submit"></div></div></section>';
    const get=s=>root.querySelector(s);
    const board=get('.ar-play'), tools=get('.ar-tools'), submit=get('.ar-submit');
    const rule=get('.ar-rule'), count=get('.ar-count'), info=get('.ar-info');
    const note=(text,help=false)=>{
      info.textContent=text;
      info.classList.toggle('ar-helping',help);
    };
    let won=false,sent=false;
    function pass(text) {
      won=true;
      note(text,true);
      count.textContent='闯关成功';
      tools.replaceChildren();
      submit.innerHTML=btn('done',ic('check')+'完成',false,'is-big');
      board.inert=true;
      root.firstElementChild.classList.add('md-won');
      sound('win');
    }
    function miss(text) {
      note(text);sound('ouch');onMiss();
    }
    const game={root,get,board,tools,submit,rule,count,note,pass,miss,p,sound};
    const act=(isFence?buildFence:buildBee)(game);
    root.onclick=e=>{
      const b=e.target.closest('[data-md]');
      if(!b || b.disabled || !root.contains(b))return;
      const key=b.dataset.md;
      if(won){
        if(key==='done'&&!sent){sent=true;onWin();}
        return;
      }
      if(key==='hint')onHint();
      sound('tap');
      act(key);
    };
  }
  const gridMarkup=(p,cells,layers,extra='')=>
    '<div class="md-field"><div class="md-grid '+extra+'" style="--mx:'+p.cols+';--my:'+p.rows+'">'+cells+layers+'</div></div>';
  function buildFence({get,board,tools,submit,rule,count,note,pass,miss,p,sound}) {
    const {cols,rows,wall,level,budget,target}=p;
    const cells=all(cols*rows).map(i=>{
      const x=1+i%cols,y=1+Math.floor(i/cols);
      const hard=p.rock && p.rock.x===x && p.rock.y===y;
      const art=hard?rock:flowers[(x*3+y*5)%flowers.length];
      return '<button type="button" class="md-cell '+(hard?'md-rock':'md-soil')+'" data-md-cell="'+i+
        '" aria-label="横 '+x+' 格，竖 '+y+' 格'+(hard?'，有岩石':'')+'"><span>'+art+'</span></button>';
    }).join('');
    const handle=svg('<path d="M23 49V23H49M51 77H77V51M23 23L77 77" stroke="#fffde5" stroke-width="10" fill="none"/>');
    board.innerHTML='<div class="md-caption"><span>篱笆 <b class="md-length"></b> 段</span><span>花朵 <b class="md-size"></b> 株</span></div>'+
      gridMarkup(p,cells,(wall?'<div class="md-wall" aria-label="上边是墙"></div>':'')+
      '<div class="md-pen"><div class="md-post"></div><span class="md-handle" aria-hidden="true">'+handle+'</span></div>',wall?'md-walled':'');
    const grid=get('.md-grid'),pen=get('.md-pen');
    const tiles=[...grid.querySelectorAll('.md-cell')];
    let x=2,y=1,history=[],drag=null,help=0;
    const prompt='点格子或拖动蓝色圆钮，改变花圃大小。';
    const best=p.solutions[0];
    count.textContent=level?'挑战最多花朵':'目标 '+target+' 株';
    rule.innerHTML='用完 <b>'+budget+' 段</b>篱笆，从左上角围出长方形。'+
      (wall?'上边靠墙不用围，避开岩石。':'')+(level?'怎样种的花最多？':'每格种一株，刚好种下 '+target+' 株花。');
    submit.innerHTML=btn('check','检查花圃',false,'is-big');
    const controls=(key,dim,value,max)=>
      '<div class="md-control">'+btn(key+'-', '−',value===1,'','aria-label="'+dim+'减少一格"')+
      '<span>'+dim+' <b>'+value+'</b> 格</span>'+btn(key+'+', '＋',value===max,'','aria-label="'+dim+'增加一格"')+'</div>';
    function draw(){
      const r=measure(p,x,y);
      const length=get('.md-length');
      length.textContent=r.used+' / '+budget;
      length.parentElement.className=r.used===budget?'md-ready':r.used>budget?'md-over':'';
      get('.md-size').textContent=String(r.area-Number(r.blocked));
      pen.style.width=x*100/cols+'%';pen.style.height=y*100/rows+'%';
      pen.style.setProperty('--x',x);pen.style.setProperty('--y',y);
      tiles.forEach((tile,i)=>{
        tile.classList.toggle('md-in',i%cols<x && Math.floor(i/cols)<y);
        tile.setAttribute('aria-pressed',String(i===(y-1)*cols+x-1));
      });
      if(!tools.children.length){
        tools.innerHTML='<div class="md-controls">'+controls('x','横',x,cols)+controls('y','竖',y,rows)+'</div>'+
          shortcuts(false,false);
      }
      tools.querySelectorAll('.md-control b').forEach((b,i)=>b.textContent=i?y:x);
      const disabled={'x-':x===1,'x+':x===cols,'y-':y===1,'y+':y===rows,
        undo:!history.length,reset:!history.length&&x===2&&y===1};
      for(const key in disabled)tools.querySelector('[data-md="'+key+'"]').disabled=disabled[key];
    }
    function update(nx,ny){
      x=nx;y=ny;
      grid.querySelector('.md-example')?.classList.remove('md-example');
      draw();
      const r=measure(p,x,y);
      if(r.blocked) note('岩石挡住了一格，试着把它留在篱笆外。');
      else note('横 '+x+' × 竖 '+y+' = '+r.area+' 株。'+(r.used===budget?'篱笆刚好用完！':
        r.used<budget?'还剩 '+(budget-r.used)+' 段篱笆。':'多用了 '+(r.used-budget)+' 段篱笆。'),r.used===budget);
    }
    function commit(nx,ny){
      if(x===nx&&y===ny)return;
      history.push([x,y]);
      update(nx,ny);
      sound('plant');
    }
    function position(e) {
      const rect=grid.getBoundingClientRect();
      const at=(n,max)=>Math.min(max,Math.max(1,Math.floor(n)+1));
      const nx=at((e.clientX-drag.dx-rect.left)/rect.width*cols,cols);
      const ny=at((e.clientY-drag.dy-rect.top)/rect.height*rows,rows);
      if(x!==nx||y!==ny) update(nx,ny);
    }
    // One gesture is one history entry, irrespective of how many grid lines
    // the finger crosses. Picking the round handle preserves the grab offset.
    grid.onpointerdown=e=>{
      if(e.button!==0||drag||board.inert)return;
      const corner=e.target.closest('.md-handle'), rect=grid.getBoundingClientRect();
      drag={id:e.pointerId,x,y,dx:0,dy:0};
      if(corner){
        drag.dx=e.clientX-rect.left-(x-.5)*rect.width/cols;
        drag.dy=e.clientY-rect.top-(y-.5)*rect.height/rows;
      }
      grid.setPointerCapture(e.pointerId);
      grid.classList.add('md-dragging');
      position(e);
    };
    grid.onpointermove=e=>{if(drag?.id===e.pointerId)position(e);};
    grid.onpointerup=grid.onpointercancel=grid.onlostpointercapture=e=>{
      if(drag?.id!==e.pointerId)return;
      if(e.type==='pointerup')position(e);
      else update(drag.x,drag.y);
      if(x!==drag.x||y!==drag.y){
        history.push([drag.x,drag.y]);draw();sound('plant');
      }
      drag=null;
      grid.classList.remove('md-dragging');
    };
    grid.onclick=e=>{
      const tile=e.target.closest('[data-md-cell]');
      if(!tile||e.detail!==0||drag)return;
      const i=Number(tile.dataset.mdCell);
      commit(1+i%cols,1+Math.floor(i/cols));
    };
    function hint(){
      const lines=[
        wall?'上边不放篱笆，算一条横边和两条竖边的总长。':'先把篱笆分成两半，一条横边加一条竖边是 '+budget/2+' 格。',
        wall?'固定竖边试试。竖边长 '+best.y+' 格，剩下几段围横边？':
          level?'长和宽越接近，围出的面积越大。':'试试横着种 '+best.x+' 株，要种几行？',
        '试着点亮圈。横 '+best.x+' 格、竖 '+best.y+' 格，看看能种多少株。'
      ];
      if(help>=2)tiles[(best.y-1)*cols+best.x-1].classList.add('md-example');
      note(lines[Math.min(help++,2)],true);
    }
    draw();note(prompt);
    return key=>{
      if(drag)return;
      if(key==='hint')return hint();
      if(key==='undo'&&history.length)return update(...history.pop());
      if(key==='reset'){history=[];help=0;update(2,1);note(prompt);return;}
      if(key==='check'){
        const r=measure(p,x,y);
        switch(fenceResult(p,x,y)){
          case 'win': return pass((wall?x+' + 2 × '+y:'('+x+' + '+y+') × 2')+' = '+budget+' 段。'+
            x+' × '+y+' = '+target+' 株，'+(level?'种得最多！':'全部种好啦！'));
          case 'rock': return miss('花圃里有岩石，不能在它上面种花。把它留在外面吧。');
          case 'budget': return miss('你用了 '+r.used+' 段，要刚好用完 '+budget+' 段哦。');
          case 'area': return miss(level?'围得刚好！试试另一种长宽搭配，还能多种几株。':
            '现在有 '+r.area+' 株，目标是 '+target+' 株。调整一下长宽吧。');
        }
      }
      const n=key[1]==='+'?1:-1;
      if(key[0]==='x')commit(x+n,y);
      if(key[0]==='y')commit(x,y+n);
    };
  }

  function buildBee({root,get,board,tools,submit,rule,count,note,pass,miss,p,sound}) {
    const {cols,rows,level,limit}=p;
    const short=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const label=id=>p.rocks.includes(id)?'岩石':p.flowers.includes(id)?'花朵':id===p.home?'蜂巢':id===p.start?'起点':'';
    const art={'岩石':rock,'花朵':flowers[0],'蜂巢':hive};
    const cells=all(cols*rows).map(i=>{
      const what=label(i);
      return '<div class="md-cell '+(what==='花朵'?'md-nectar':what==='蜂巢'?'md-home':'')+'"'+
        (what?' role="img" aria-label="第 '+(Math.floor(i/cols)+1)+' 行第 '+(i%cols+1)+' 列，'+what+'"':'')+
        '><span>'+(art[what]||'')+'</span>'+(what==='起点'?'<b>起</b>':'')+'</div>';
    }).join('');
    board.innerHTML=gridMarkup(p,cells,
      '<svg class="md-track" viewBox="0 0 '+(cols*100)+' '+(rows*100)+'" preserveAspectRatio="none" aria-hidden="true">'+
      '<polyline fill="none" stroke="#87502a" stroke-width="20" stroke-linejoin="round" stroke-linecap="round"/>'+
      '<polyline fill="none" stroke="#fff391" stroke-width="12" stroke-linejoin="round" stroke-linecap="round"/></svg>'+
      '<div class="md-flyer">'+bee+'</div>')+
      '<div class="md-script"><div class="md-strip"></div><span class="md-times"></span></div>';
    const tiles=[...board.querySelectorAll('.md-cell')],flyer=get('.md-flyer');
    const tracks=[...board.querySelectorAll('polyline')];
    const strip=get('.md-strip');
    const programHint=level?'观察花和蜂巢之间的路线，找一组能重复的方向。':'点方向排好指令，再运行。点下方指令可删除。';
    rule.innerHTML='避开岩石，飞过每朵花，最后停在蜂巢。'+
      (level?'最多排 <b>'+limit+' 张</b>指令，整组可重复。':'每张方向牌飞一格。');
    let code='',repeat=1,history=[],state='edit',step=0,plan,help=0,timer;
    const isPlaying=()=>state==='playing';
    function draw(){
      const playing=isPlaying();
      const path=step?plan.cells.slice(0,step+1):[p.start];
      const cell=path[path.length-1];
      const gathered=p.flowers.filter(id=>path.includes(id));
      count.textContent='采蜜 '+gathered.length+' / '+p.flowers.length+' 朵';
      const points=path.map(id=>((id%cols)*100+50)+','+(Math.floor(id/cols)*100+50)).join(' ');
      tracks.forEach(poly=>poly.setAttribute('points',points));
      tiles.forEach((tile,id)=>{
        tile.classList.toggle('md-taken',gathered.includes(id));
        tile.classList.toggle('md-hit',state==='fail' && plan.at===id);
      });
      flyer.style.transform='translate('+(cell%cols*100)+'%,'+Math.floor(cell/cols)*100+'%)';
      flyer.classList.toggle('md-left',step?code[(step-1)%code.length]==='L':p.start%cols>p.home%cols);
      const active=state==='edit'?-1:(step-1)%code.length;
      strip.innerHTML=all(limit).map(i=>i<code.length?
        btn('drop'+i,arrow(code[i]),playing,'md-ins md-'+code[i]+(i===active?' md-active':'')+(state==='fail'&&i===active?' md-error':''),
         'aria-label="删除第 '+(i+1)+' 条，向'+direction[code[i]]+'"'):'<span class="md-slot">'+(i+1)+'</span>').join('');
      get('.md-times').textContent='× '+repeat;
      // A pointer may be down on Pause or Reset as the next frame arrives.
      // Keep both controls mounted during uninterrupted playback.
      if(playing && submit.querySelector('[data-md="run"][data-playing]'))return;
      tools.innerHTML='<div class="md-pad">'+['L','U','D','R'].map(op=>btn(op,arrow(op),playing||code.length>=limit,
        'md-ins md-'+op,'aria-label="向'+direction[op]+'"')).join('')+'</div>'+
        '<div class="md-repeat">整组执行'+[1,2,3].map(n=>btn('repeat'+n,n+' 次',playing,'','aria-pressed="'+(n===repeat)+'"')).join('')+'</div>'+
        shortcuts(history.length,code||repeat!==1,playing);
      submit.innerHTML=btn('step','单步',!code||playing)+
        btn('run',playing?'暂停':state==='paused'?'继续飞':state==='fail'?'再飞一次':'运行',!code,'is-big',playing?'data-playing':'');
    }
    function edit(text){
      clearTimeout(timer);state='edit';step=0;plan=null;
      draw();
      note(text||(!code?programHint:'每轮 '+code.length+' 步，执行 '+repeat+' 次，共飞 '+code.length*repeat+' 步。点已排的指令可删除。'));
    }
    function schedule(){
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if(!root.isConnected||!isPlaying())return;
        // Do not consume an adventure heart in the background.
        if(document.hidden||root.closest('[hidden]')||document.querySelector('dialog[open]')){schedule();return;}
        advance();
      },short?90:510);
    }
    function advance(){
      step++;
      const end=step===code.length*repeat||step===plan.cells.length;
      const msg='第 '+Math.ceil(step/code.length)+' 轮，第 '+((step-1)%code.length+1)+' 张向'+direction[code[(step-1)%code.length]]+'。';
      if(end && plan.result!=='win'){
        state='fail';draw();
        const reason={rock:msg+'撞到岩石了。',edge:msg+'飞出花田了。',away:'飞完了，还没停在蜂巢。',missing:'到了蜂巢，还漏了花。'};
        return miss(reason[plan.result]+'点方向牌可删除。');
      }
      draw();
      if(end){
        strip.querySelectorAll('button').forEach(b=>b.disabled=true);
        return pass('采齐花蜜回家啦！'+code.length+' 张指令执行 '+repeat+' 次，共飞 '+step+' 步。');
      }
      sound('plant');
      note(msg+(isPlaying()?'小蜜蜂在采蜜！':'可以单步检查，或点继续飞。'),true);
      if(isPlaying())schedule();
    }
    function hint(){
      const ex=p.example;
      const lines=[
        level?'不用给每一步都放一张牌。找一段能从头重复的飞行路线。':'先看看花在哪一行、哪一列，经过花以后再飞到蜂巢。',
        '一种飞法是用 '+ex.code.length+' 张牌，先向'+direction[ex.code[0]]+'，整组执行 '+ex.repeat+' 次。',
        '试试「'+[...ex.code].map(op=>direction[op]).join('、')+'」，整组执行 '+ex.repeat+' 次。'
      ];
      note(lines[Math.min(help++,2)],true);
    }
    edit();
    return key=>{
      if(key==='reset'){
        code='';repeat=1;history=[];help=0;edit();return;
      }
      if(isPlaying()){
        if(key==='run'){
          clearTimeout(timer);state='paused';draw();note('已暂停。可以单步检查，也可以修改程序。');
        }
        return;
      }
      if(key==='hint')return hint();
      if((key==='run'||key==='step')&&code){
        if(state!=='paused'){
          if(step)edit();
          plan=trace(p,code,repeat);
        }
        state=key==='run'?'playing':'paused';
        if(isPlaying()){
          draw();note('准备起飞，看看每张指令把蜜蜂送到哪里。');
          schedule();
        }else advance();
        return;
      }
      if(key==='undo'&&history.length){
        [code,repeat]=history.pop();
      }else{
        const prev=[code,repeat];
        if(key in delta&&code.length<limit)code+=key;
        else if(key.startsWith('drop')){const i=Number(key.slice(4));code=code.slice(0,i)+code.slice(i+1);}
        else if(key.startsWith('repeat'))repeat=Number(key.slice(6));
        if(code===prev[0]&&repeat===prev[1])return;
        history.push(prev);
      }
      edit();
    };
  }

  const api={mount,pic,fencePuzzle,measure,fenceResult,beePuzzle,trace};
  if(typeof window!=='undefined')window.GardenMeadow5=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
