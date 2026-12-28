/* Seven wooden tiles and a hamster's orchard. All puzzles run locally. */
(() => {
  'use strict';
  const seq = n => Array.from({length:n},(_,i)=>i);
  const svg = (box,body) => '<svg viewBox="'+box+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+body+'</svg>';
  const pts = poly => poly.map(p=>p.join(',')).join(' ');

  // A lattice square has four triangular slices. Tangram edges run along
  // lattice lines and diagonals, so each slice is entirely inside or outside.
  const forms=[
    [[0,0],[4,0],[2,2]], [[0,0],[2,0],[0,2]], [[0,0],[2,0],[1,1]],
    [[0,1],[1,0],[2,1],[1,2]], [[0,0],[2,0],[3,1],[1,1]]
  ];
  const pieces=[0,0,1,2,2,3,4];
  const colors=['#fa735d','#62c950','#ffaf32','#9372ea','#00bcb5','#ff719c','#4aabed'];
  const names=['红色大三角','绿色大三角','橙色中三角','紫色小三角','青色小三角','粉色方块','蓝色平行四边形'];
  const bounds = a => [0,1].map(i=>Math.max(...a.map(p=>p[i])));
  const shift = (a,x,y) => a.map(([u,v])=>[u+x,v+y]);
  function form(type,dir) {
    let poly=forms[type].map(([x,y])=>[dir>=4?-x:x,y]);
    for(let k=0;k<dir%4;k++) poly=poly.map(([x,y])=>[-y,x]);
    return shift(poly,-Math.min(...poly.map(p=>p[0])),-Math.min(...poly.map(p=>p[1])));
  }
  function contains(poly,x,y){
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [a,b]=poly[i], [u,v]=poly[j];
      if((b>y)!==(v>y) && x<(u-a)*(y-b)/(v-b)+a) inside=!inside;
    }
    return inside;
  }
  const slices=[[.5,.16],[.84,.5],[.5,.84],[.16,.5]];
  function tangramShape(title,poly){
    const [w,h]=bounds(poly), cells=[];
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) for(const [dx,dy] of slices) {
      if(contains(poly,x+dx,y+dy)) cells.push([x+dx,y+dy]);
    }
    if(cells.length!==64) return null;
    const all=(1n<<64n)-1n, byCell=seq(64).map(()=>[]);
    for(let type=0; type<forms.length; type++){
      const seen=new Set();
      for(let dir=0; dir<(type===4?8:4); dir++){
        const a=form(type,dir), [aw,ah]=bounds(a);
        for(let y=0; y<=h-ah; y++) for(let x=0; x<=w-aw; x++){
          const points=shift(a,x,y), match=[];
          let mask=0n;
          cells.forEach(([i,j],k)=>{
            if(!contains(points,i,j)) return;
            match.push(k); mask|=1n<<BigInt(k);
          });
          if(match.length!==[16,8,4,8,8][type]||seen.has(mask)) continue;
          seen.add(mask);
          const center=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
          const slot={type,dir,points,mask,center};
          for(const j of match) byCell[j].push(slot);
        }
      }
    }
    // Enumerate exact covers by branching on a sparsely covered slice.
    const solutions=[];
    const sort=byCell.map((c,i)=>[1n<<BigInt(i),c]).sort((a,b)=>a[1].length-b[1].length);
    const taken=[], left=[2,1,2,1,1];
    function solve(mask){
      if(mask===all){solutions.push(taken.slice());return;}
      const row=sort.find(([bit])=>!(bit&mask));
      for(const s of row[1]){
        if(!left[s.type] || (s.mask&mask)!==0n) continue;
        left[s.type]--; taken.push(s);
        solve(mask|s.mask);
        taken.pop(); left[s.type]++;
      }
    }
    solve(0n);
    return {title,poly,w,h,solutions};
  }
  const patterns=[
    ['魔法窗',[[0,0],[4,0],[4,4],[0,4]]],
    ['小帆船',[[0,4],[4,0],[4,4],[6,4],[4,6],[2,6]]],
    ['小猫咪',[[0,0],[1,1],[3,1],[4,0],[4,4],[3,5],[1,5],[0,4]]],
    ['小山峰',[[0,4],[4,0],[8,4]]],
    ['六角宝石',[[2,0],[4,2],[4,4],[2,6],[0,4],[0,2]]],
    ['红尾鱼',[[0,0],[1,1],[7,1],[8,2],[7,3],[1,3],[0,4]]],
    ['小狐狸',[[0,0],[2,2],[4,0],[4,4],[2,6],[0,4]]],
    ['蝴蝶结',[[0,0],[2,2],[0,4],[6,4],[4,2],[6,0]]],
    ['风向标',[[0,0],[4,0],[6,2],[4,4],[0,4],[2,2]]]
  ];
  function tangramPuzzle(level,seed) {
    const [title,shape]=patterns[seed%patterns.length];
    const w=bounds(shape)[0], n=Math.floor(seed/patterns.length);
    const poly=n%2 ? shape.map(([x,y])=>[w-x,y]) : shape;
    const p=tangramShape(title,poly);
    const index=(n>>1)%p.solutions.length;
    const start=pieces.map((t,i)=>!level?0:canonical(t,(n+seed+3*i)%(t===4?8:4)));
    return {...p,start,level,layouts:[...p.solutions.slice(index),...p.solutions.slice(0,index)]};
  }
  function canonical(t,d){
    if(t===3)return 0;
    if(t===4)return (d&4)+(d%2);
    return d%4;
  }
  // In guided play, use the visible seams. In silhouette mode every
  // possible dissection is accepted, including interchangeable triangles.
  function targets(p,placed,id){
    const options=new Set();
    for(const layout of p.level===2?p.layouts:p.layouts.slice(0,1)){
      if(placed.some(s=>s&&!layout.includes(s))) continue;
      for(const s of layout) if(!placed.includes(s)&&s.type===pieces[id]) options.add(s);
    }
    return [...options];
  }

  // The character may walk anywhere in its free region before a push.
  // Search one breadth-first layer per push, marking equivalent regions once.
  const DIR=[[0,-1],[1,0],[0,1],[-1,0]];
  const DIRNAME=['上','右','下','左'];
  function orchard(rows,transform=0) {
    const w=rows[0].length, h=rows.length, floor=new Set(), goals=[], boxes=[];
    let player;
    rows.forEach((row,y)=>[...row].forEach((tile,x)=>{
      if(tile==='#')return;
      const id=(transform&1?w-1-x:x)+(transform&2?h-1-y:y)*w;
      floor.add(id);
      if(tile==='o')goals.push(id);
      if(tile==='$')boxes.push(id);
      if(tile==='@')player=id;
    }));
    const move=(a,d)=>{
      const [dx,dy]=DIR[d], x=a%w+dx;
      const b=a+dx+dy*w;
      return x>=0&&x<w&&floor.has(b)?b:-1;
    };
    // Reverse pushes, ignoring other crates, rule out corners and blind alleys.
    const safe=new Set(goals);
    for(const g of safe)for(let d=0;d<4;d++){
      const box=move(g,d);
      if(box>=0&&move(box,d)>=0)safe.add(box);
    }
    return {w,h,floor,goals,move,safe,start:{player,boxes,pushes:0}};
  }
  function reach(p,{player,boxes}) {
    const walk=new Map([[player,null]]);
    for(const a of walk.keys()) for(let d=0;d<4;d++){
      const b=p.move(a,d);
      if(b>=0&&!walk.has(b)&&!boxes.includes(b))walk.set(b,a);
    }
    return walk;
  }
  function pushSolve(p,state) {
    if(state.boxes.some(a=>!p.safe.has(a)))return null;
    const seen=new Set(),queue=[];
    function add(s,path){
      const walk=reach(p,s);
      const key=[Math.min(...walk.keys()),...s.boxes.slice().sort((a,b)=>a-b)].join(',');
      if(seen.has(key))return;
      seen.add(key);
      queue.push({walk,boxes:s.boxes,path});
    }
    add(state,[]);
    for(let k=0;k<queue.length;k++){
      const {walk,boxes,path}=queue[k];
      if(boxes.every(a=>p.goals.includes(a)))return path;
      for(const [i,box] of boxes.entries())for(let d=0;d<4;d++){
        const stand=p.move(box,(d+2)%4), to=p.move(box,d);
        if(!walk.has(stand)||!p.safe.has(to)||boxes.includes(to))continue;
        const next=boxes.slice(); next[i]=to;
        add({player:box,boxes:next},path.concat({stand,box,d,to}));
      }
    }
    return null;
  }
  function pushStep(p,s,d){
    const player=p.move(s.player,d);
    if(player<0)return null;
    const i=s.boxes.indexOf(player);
    if(i<0)return {...s,player};
    const to=p.move(player,d);
    if(to<0||s.boxes.includes(to))return null;
    const boxes=s.boxes.slice();
    boxes[i]=to;
    return {player,boxes,pushes:s.pushes+1};
  }
  // . path, # hedge, o destination, $ box, @ hamster. Each map also
  // supports both mirrors, with no fixed orientation assumed by the solver.
  const maps=[
    [
      ['.@#..','#....','.$#..','..o..'],
      ['#....','#.$..','#@.o.','....#'],
      ['.....','@...#','.#$o.','...#.'],
      ['....#','.#$@.','#...o','.....'],
      ['.....','#@..o','..$##','.....'],
      ['.@o##','.....','#..$.','....#'],
      ['..#.#','.....','#.$.#','..@.o'],
      ['..#.#','.....','#@.$.','..o..'],
      ['..o.@','##.$.','...#.','.....'],
      ['o.#..','.$.#.','.#...','...@.']
    ],[
      ['....#.','o$$@..','.#...o','.#...#','.##...'],
      ['....o.','#.$.#.','..#..#','..$...','##@.o.'],
      ['#.#..#','..@#..','..$..o','...$.#','.#o#..'],
      ['...#.#','.#.@.#','.$..##','.o.$.o','#.....'],
      ['..##o.','..#..#','..$..#','.$.#..','@#o...'],
      ['#o....','...$$.','#.....','##@o##','......'],
      ['...o.#','......','.$@#..','o$.#..','.###..'],
      ['...###','#.....','..$...','..$.@o','.o###.'],
      ['#@..#.','.o$#..','#...$.','......','.#o#..'],
      ['.@#...','o#....','....$.','...$.#','##o#..']
    ],[
      ['##.....','##.....','o$..#o.','.$..o..','@#$.#..','...##..'],
      ['#o.....','....$##','##$..##','#.o.@$.','..#.o..','#......'],
      ['.#.....','.o$#...','#$.#.$.','#....##','o....@o','##....#'],
      ['..oo..#','.$$..@.','.$.....','..#..#.','o..#..#','.##..##'],
      ['#..#.##','...oo##','#.$$..#','@....$#','...o...','.......'],
      ['....o.#','o.$..##','#.##...','....$..','#....$.','##.#o.@'],
      ['#......','..#.$..','##.##o.','..o#.$.','o@$....','#....#.'],
      ['..#..o.','.$.@...','.#..#.#','.o$o..#','#..$..#','...##..'],
      ['.#....#','.o.$.o#','..##.#.','#@..$..','....$#.','.##.o..'],
      ['..##o##','.o$..#.','.$$...@','.......','#....#.','#.#...o']
    ]
  ];
  function pushPuzzle(level,seed){
    const list=maps[level], index=seed%list.length;
    const p=orchard(list[index],Math.floor(seed/list.length)%4);
    const path=pushSolve(p,p.start);
    return {...p,index,path,best:path.length};
  }

  // Local vector stickers use the same warm outlines as the garden cast.
  const hamster='<g stroke="#652e19" stroke-width="3.8">'+
    '<ellipse cx="50" cy="81" rx="35" ry="10" fill="#58271538" stroke="none"/>'+
    '<path fill="#ffa97a" d="M22 79Q15 89 31 88L43 79M78 79Q85 89 69 88L57 79"/>'+
    '<circle fill="#ffa331" cx="22" cy="24" r="16"/><circle fill="#ffa331" cx="78" cy="24" r="16"/>'+
    '<path fill="#fe977b" stroke-width="2.4" d="M16 33Q8 16 22 16Q30 17 30 29M84 33Q92 16 78 16Q70 17 70 29"/>'+
    '<path fill="#ffb63e" d="M10 47C10 6 90 6 90 47Q104 87 50 85Q-4 87 10 47Z"/>'+
    '<path fill="#fff6d6" stroke="none" d="M16 59Q38 57 43 36L50 15L57 36Q62 57 84 59Q90 81 50 82Q10 81 16 59Z"/>'+
    '<path fill="#ffeb98" stroke="none" d="M15 41Q18 17 45 17Q42 20 32 25L22 37Z"/>'+
    '<path stroke="#f78d85" stroke-width="8" d="M21 59h7M72 59h7"/>'+
    '<g fill="#462418" stroke="none"><ellipse cx="31" cy="46" rx="6" ry="8"/><ellipse cx="69" cy="46" rx="6" ry="8"/>'+
    '<circle fill="white" cx="29" cy="43" r="2.5"/><circle fill="white" cx="67" cy="43" r="2.5"/></g>'+
    '<path fill="#a6472e" stroke-width="2.4" d="M45 52Q50 49 55 52Q55 56 50 57Q45 56 45 52Z"/>'+
    '<path fill="none" stroke-width="2.7" d="M50 57Q46 63 42 59M50 57Q54 63 58 59"/>'+
    '<path fill="#ffbe90" stroke-width="3" d="M31 76C24 66 45 64 44 77Q36 82 31 76ZM69 76C76 66 55 64 56 77Q64 82 69 76Z"/></g>';
  const crate='<g stroke="#703716" stroke-width="4.4"><rect x="7" y="9" width="86" height="84" rx="12" fill="#bd652f"/>'+
    '<rect x="7" y="5" width="86" height="78" rx="12" fill="#ffca6b"/>'+
    '<rect x="17" y="15" width="66" height="58" rx="5" stroke-width="3" fill="#e98c3f"/>'+
    '<path stroke="#ad552e" stroke-width="3.3" d="M18 34H82M18 54H82"/>'+
    '<path fill="#ffdf85" stroke-width="3.7" d="M13 24L23 12L87 65L77 76ZM13 65L77 12L87 24L23 76Z"/>'+
    '<path stroke="#fff4bf" stroke-width="4" d="M24 62L73 21"/>'+
    '<path stroke-width="6" d="M18 16h1M81 16h1M18 72h1M81 72h1"/></g>';
  const bush='<path d="M13 79Q-4 71 11 47Q11 25 33 25Q48 6 67 24Q91 15 90 45Q108 72 80 77Q70 98 52 86Q32 101 13 79Z" fill="#398c41" stroke="#416429" stroke-width="4"/>'+
    '<path d="M10 50Q6 28 22 28Q25 7 43 14Q61 1 74 18Q91 20 88 33Q99 51 79 57Q70 72 56 62Q33 81 24 58Q12 62 10 50" fill="#75c338" stroke="#427e2d" stroke-width="3.4"/>'+
    '<path fill="#c8ed5d" d="M14 38Q19 31 25 31Q25 14 44 18Q61 3 73 23Q58 14 54 34Q38 22 32 38Q27 29 14 38Z"/>'+
    '<g fill="#ffeaa2"><circle cx="45" cy="34" r="3"/><circle cx="76" cy="43" r="4"/><circle cx="26" cy="47" r="3"/></g>';
  const badge='<g stroke="#794117" stroke-width="4"><circle cx="50" cy="50" r="42" fill="#ffe688"/><path fill="#ffb41b" d="M50 14L60 36L84 39L67 56L71 80L50 68L29 80L33 56L16 39L40 36Z"/></g>';
  const sticker = s=>svg('0 0 100 100',s);
  function tile(poly,i){
    const center=[0,1].map(j=>poly.reduce((v,p)=>v+p[j],0)/poly.length);
    const inset=poly.map(p=>p.map((x,j)=>x*.84+center[j]*.16));
    return '<polygon points="'+pts(poly)+'" fill="'+colors[i]+'" stroke="#5d321d" stroke-width=".065"/>'+
      '<polygon points="'+pts(inset)+'" fill="none" stroke="white" stroke-opacity=".42" stroke-width=".04"/>';
  }
  function pic(kind){
    if(kind==='push') return svg('0 0 120 110','<g transform="translate(1 9) scale(.96)">'+hamster+'</g><g transform="translate(58 45) scale(.6)">'+crate+'</g>');
    const p=tangramPuzzle(0,1), used=[];
    return svg('-.45 -.75 6.9 7.1',p.layouts[0].map(s=>{
      const i=pieces.findIndex((t,id)=>s.type===t&&!used.includes(id));
      used.push(i);return tile(s.points,i);
    }).join('')+'<path d="M0 6.2Q.75 5.8 1.5 6.2T3 6.2T4.5 6.2T6 6.2" stroke="#2786a8" fill="none" stroke-width=".25"/>');
  }
  const icon=name=>'<i>'+window.gIcon(name)+'</i>';
  const button=(k,text,extra='')=>'<button type="button" class="ar-btn '+extra+'" data-p5="'+k+'">'+text+'</button>';
  const undo='<i>'+svg('0 0 64 64','<path fill="#fffae7" d="M26 7 4 28 26 49V36Q53 34 59 56Q60 21 26 21Z" stroke="#71371d" stroke-width="5"/>')+'</i>';
  function mount(root,options){
    const {kind,chapter,stage,seed,sound=()=>{},onHint,onMiss,onWin}=options;
    const level=options.level??(chapter===9?stage:chapter<2?0:chapter<6?1:2);
    const puzzle=kind==='tangram';
    const title=puzzle?'七巧花园':'仓鼠搬家';
    const get=s=>root.querySelector(s);
    root.innerHTML='<section class="ar-game p5-game p5-'+kind+'"><div class="ar-play"></div>'+
      '<div class="ar-note"><div class="ar-head"><strong><span class="ar-title-ic">'+pic(kind)+'</span>'+title+
      '</strong><span class="ar-count"></span></div><div class="ar-rule"></div><div class="ar-info" role="status"></div>'+
      '<div class="ar-tools"><div class="p5-actions"></div><div class="ar-mini">'+
      button('hint',icon('bulb')+'提示')+button('undo',undo+'撤销')+button('reset',icon('reset')+'重置')+
      '</div></div><div class="ar-submit" hidden>'+
      (puzzle?'':'<div class="ar-mini">'+button('retry','原题再试')+button('back','撤销一步')+'</div>')+
      button('done',icon('check')+'完成','is-big')+'</div></div></section>';
    const board=get('.ar-play'), info=get('.ar-info');
    let won=false, sent=false, detail={};
    function note(text,help=false){
      info.classList.toggle('ar-helping',help);
      info.textContent=text;
    }
    function pass(text,score={}){
      won=true; detail=score;
      board.inert=true;
      get('.ar-tools').hidden=true;
      get('.ar-submit').hidden=false;
      get('.ar-game').classList.add('p5-won');
      note(text,true); sound('win');
    }
    function update(text,canUndo){
      get('.ar-count').textContent=text;
      get('[data-p5=undo]').disabled=!canUndo;
    }
    const ui={root,board,get,level,seed:seed>>>0,sound,pass,note,update,onMiss,
      locked:()=>won||!root.isConnected||!!root.closest('[hidden]')};
    const play=puzzle?tangram(ui):push(ui,options);
    root.onclick=e=>{
      const b=e.target.closest('[data-p5]');
      if(!b||b.disabled)return;
      const action=b.dataset.p5;
      if(won){
        if(action==='done'&&!sent){sent=true;onWin(detail);}
        else if(!sent&&!puzzle&&(action==='retry'||action==='back')){
          won=false;board.inert=false;detail={};
          get('.ar-tools').hidden=false;
          get('.ar-submit').hidden=true;
          get('.ar-game').classList.remove('p5-won');
          play(action==='retry'?'reset':'undo');
        }
        return;
      }
      if(action==='hint')onHint?.();
      play(action);
    };
  }

  function tangram({get,board,level,seed,sound,pass,update,note,locked}){
    const p=tangramPuzzle(level,seed);
    let dir=p.start.slice(), selected=0, placed=new Array(7).fill(null), history=[], hint=null, drag=null;
    const flash='<path fill="#fffaaa" stroke="#fa9a1a" stroke-width=".045" d="M0 -.34L.1 -.09L.31 0L.09 .09L0 .34L-.09 .09L-.31 0L-.09 -.09Z"/>';
    const sparkle=([x,y])=>'<g transform="translate('+x+' '+y+')">'+flash+'</g>';
    const vbox=[-.48,-.48,p.w+.96,p.h+.96].join(' ');
    board.innerHTML='<div class="p5-sheet"><svg class="p5-target" viewBox="'+vbox+'" aria-label="'+p.title+'拼图">'+
      '<polygon points="'+pts(p.poly)+'" class="p5-shadow"/><g class="p5-seams"></g><g class="p5-inset"></g>'+
      '<g class="p5-hint"></g><g class="p5-ghost"></g></svg></div><div class="p5-rack">'+
      pieces.map((t,i)=>'<button type="button" data-p5="piece'+i+'" aria-label="'+names[i]+'"></button>').join('')+'</div>';
    const target=get('.p5-target'), ghost=get('.p5-ghost'), aid=get('.p5-hint');
    const rack=[...board.querySelectorAll('.p5-rack button')];
    const arrow=svg('0 0 64 64','<path d="M57 32A24 24 0 1 1 39 9V3L59 17L39 28V20A13 13 0 1 0 46 32Z" fill="#5cc1e8" stroke="#6c3b1a" stroke-width="4"/>');
    const flip=svg('0 0 64 64','<path d="M26 9L3 54H26Z" fill="#81ce4e" stroke="#61371b" stroke-width="4"/><path d="M38 9L61 54H38Z" fill="#ffac36" stroke="#61371b" stroke-width="4"/>');
    get('.ar-rule').textContent=!level?'用七块拼出图案。选一块，再点空位或拖过去，方向会自动对齐。':
      '选一块，转到合适方向，再点空位或拖去拼合。蓝色块可以翻面。';
    get('.p5-actions').innerHTML=button('turn','<i>'+arrow+'</i>右转 90°')+button('flip','<i>'+flip+'</i>翻面');
    function line(s,cls='p5-glow'){
      return '<polygon class="'+cls+'" points="'+pts(s.points)+'"/>';
    }
    function draw(){
      get('.p5-seams').innerHTML=level===2?'':p.layouts[0].map(s=>line(s,'p5-seam')).join('');
      get('.p5-inset').innerHTML=placed.map((s,i)=>s?tile(s.points,i):'').join('');
      aid.innerHTML=hint?line(hint):'';
      update(p.title+' · '+history.length+' / 7',history.length>0);
      rack.forEach((b,i)=>{
        b.disabled=!!placed[i]; b.setAttribute('aria-pressed',i===selected);
        const poly=form(pieces[i],dir[i]), [w,h]=bounds(poly);
        b.innerHTML=svg([-.32,-.32,w+.64,h+.64].join(' '),tile(poly,i))+(placed[i]?'<i>'+window.gIcon('check')+'</i>':'');
      });
      get('[data-p5=turn]').disabled=pieces[selected]===3;
      get('[data-p5=flip]').disabled=pieces[selected]!==4;
    }
    const coords=e=>{
      const a=new DOMPoint(e.clientX,e.clientY).matrixTransform(target.getScreenCTM().inverse());
      return [a.x,a.y];
    };
    const possible=()=>targets(p,placed,selected);
    const fits=s=>!level||s.dir===dir[selected];
    function closest(x,y){
      const distance=s=>Math.hypot(s.center[0]-x,s.center[1]-y);
      const score=s=>distance(s)-(contains(s.points,x,y)?1:0)-(fits(s)?0.45:0)-(s===hint?0.6:0);
      return possible().filter(s=>contains(s.points,x,y)||distance(s)<.68).sort((a,b)=>score(a)-score(b))[0];
    }
    function tip(s){
      if(fits(s))return '点亮起的空位，放入'+names[selected]+'。';
      const flip=(s.dir&4)!==(dir[selected]&4), period=pieces[selected]===4?2:4;
      const turns=(s.dir-dir[selected]+8)%period;
      return names[selected]+(flip?'先翻面':'')+(turns?(flip?'，再':'')+'向右转 '+turns+' 次':'')+'，就能放入亮框。';
    }
    function focusPiece(i){
      if(i!==selected){selected=i;hint=null;}
      draw();
      note(hint?tip(hint):'选中了'+names[selected]+'，找一找它的位置。',!!hint);
    }
    function drop(x,y){
      const s=closest(x,y);
      if(!s||!fits(s)){
        aid.innerHTML=hint?line(hint):'';
        note(!s?'这里放不下，看看其他空位吧。':pieces[selected]===4?'试试右转或翻面，让斜边方向对齐。':'再转一转，让三角形的直角朝向空位。');
        return;
      }
      history.push(selected); placed[selected]=s; hint=null;
      selected=placed.findIndex(v=>!v);
      draw();
      if(selected===-1){
        aid.innerHTML=p.layouts.find(a=>placed.every(s=>a.includes(s))).map(s=>sparkle(s.center)).join('');
        return pass('七块拼好啦！一共用了 5 块三角形、1 块正方形和 1 块平行四边形。');
      }
      sound('plant');
      note('拼对了！接着试试'+names[selected]+'。',true);
    }
    function preview(e){
      const [x,y]=coords(e), s=closest(x,y);
      aid.innerHTML=s&&fits(s)?line(s):hint?line(hint):'';
      if(s&&fits(s)){ghost.innerHTML=tile(s.points,selected);return;}
      const poly=form(pieces[selected],dir[selected]);
      const dx=poly.reduce((a,b)=>a+b[0],0)/poly.length, dy=poly.reduce((a,b)=>a+b[1],0)/poly.length;
      ghost.innerHTML=tile(shift(poly,x-dx,y-dy),selected);
    }
    board.onpointerdown=e=>{
      if(locked()||!e.isPrimary||e.button!==0||drag)return;
      const b=e.target.closest('.p5-rack button');
      if(b?.disabled)return;
      if(b)focusPiece(+b.dataset.p5.slice(5));
      else if(!e.target.closest('.p5-sheet'))return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,rack:!!b,moved:false};
      board.setPointerCapture(e.pointerId);
    };
    board.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId||locked())return;
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6)drag.moved=true;
      if(drag.moved)preview(e);
    };
    board.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const active=drag; drag=null; ghost.innerHTML='';
      if(locked())return;
      if(active.rack&&!active.moved)return sound('tap');
      drop(...coords(e));
    };
    board.onlostpointercapture=board.onpointercancel=()=>{
      if(!drag)return;
      drag=null;ghost.innerHTML='';aid.innerHTML=hint?line(hint):'';
    };
    function run(action){
      if(drag)return;
      sound('tap');
      if(action.startsWith('piece'))return focusPiece(+action.slice(5));
      if(action==='hint'){
        hint=hint||possible().find(fits)||possible()[0];
        note(tip(hint),true);
      }else if(action==='turn'||action==='flip'){
        const d=dir[selected];
        dir[selected]=canonical(pieces[selected],action==='turn'?(d&4)+(d+1)%4:d^4);
        note(hint?tip(hint):names[selected]+(action==='turn'?'已右转 90°。':'已翻面。'),!!hint);
      }else if(action==='undo'&&history.length){
        selected=history.pop(); placed[selected]=null;hint=null;
        note('已取回'+names[selected]+'。');
      }else if(action==='reset'){
        placed.fill(null);history=[];selected=0;dir=p.start.slice();hint=null;
        note('先摆大三角，留意它最长的那条边。');
      }
      draw();
    }
    draw();note(level===2?'挑战剪影！先找能贴住外边的大三角。':'已选红色大三角。从最长的边开始试吧。');
    return run;
  }
  function push({root,get,board,level,seed,sound,pass,update,note,locked,onMiss},options){
    const p=pushPuzzle(level,seed), {w,h,goals}=p;
    const record='push-'+level+'-'+p.index;
    let best=options.park?.best?.[record];
    let state=p.start, history=[], hint=null, solution=p.path, busy=false;
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const arrow=svg('0 0 64 64','<path d="M8 33L32 8L56 33H43V56H21V33Z" fill="#fff9cb" stroke="#703615" stroke-width="5"/>');
    const position=id=>'translate('+(id%w*100)+'%,'+(Math.floor(id/w)*100)+'%)';
    const cells=seq(w*h).map(id=>{
      const wall=!p.floor.has(id), goal=goals.includes(id);
      return '<button type="button" class="p5-cell '+(wall?'p5-wall':goal?'p5-goal':'')+'" data-p5="cell'+id+'" '+
        (wall?'disabled aria-label="树篱"':'')+'>'+(wall?sticker(bush):goal?sticker(badge):'')+'</button>';
    });
    board.innerHTML='<div class="p5-mat" style="--w:'+w+';--h:'+h+'"><div class="p5-floor">'+cells.join('')+
      goals.map(()=>'<div class="p5-crate">'+sticker(crate)+'<b>'+window.gIcon('check')+'</b></div>').join('')+
      '<div class="p5-pet">'+sticker(hamster)+'</div><div class="p5-stand"></div><div class="p5-next"><i>'+arrow+'</i></div></div></div>';
    const player=get('.p5-pet'), stand=get('.p5-stand'), next=get('.p5-next');
    const crates=[...board.querySelectorAll('.p5-crate')], buttons=[...board.querySelectorAll('.p5-cell')];
    get('.p5-actions').innerHTML=DIR.map((_,d)=>button('move'+d,'<i style="rotate:'+d*90+'deg">'+arrow+'</i><span>'+DIRNAME[d]+'</span>','p5-move')).join('');
    function rules(){
      get('.ar-rule').innerHTML='把木箱推到星星上，每次只能推一箱，不能拉。最少推 <b>'+p.best+'</b> 次。'+
        (best?'个人最佳 '+best+' 次。':'');
    }
    function mark(){
      stand.hidden=next.hidden=!hint;
      if(!hint)return;
      stand.style.transform=position(hint.stand);
      next.style.transform=position(hint.box);
      next.firstElementChild.style.rotate=hint.d*90+'deg';
    }
    function paint(){
      player.style.transform=position(state.player);
      crates.forEach((node,i)=>{
        const id=state.boxes[i];
        node.style.transform=position(id);
        node.classList.toggle('p5-home',goals.includes(id));
      });
      buttons.forEach((b,id)=>{
        if(b.disabled)return;
        const label='第 '+(Math.floor(id/w)+1)+' 行第 '+(id%w+1)+' 列';
        const what=id===state.player?'仓鼠':state.boxes.includes(id)?'木箱':'';
        b.setAttribute('aria-label',label+'，'+(goals.includes(id)?'星位':'')+(what||'空地'));
        b.classList.toggle('p5-adj',DIR.some((d,i)=>p.move(state.player,i)===id&&pushStep(p,state,i)));
      });
      update('到位 '+state.boxes.filter(a=>goals.includes(a)).length+' / '+goals.length+' · 推了 '+state.pushes+' 次',history.length>0);
      mark();
    }
    function step(d){
      if(!solution)return note('箱子卡住了，点撤销回到上一步。');
      const s=pushStep(p,state,d);
      if(!s)return note('这里过不去，绕到箱子的另一边试试。');
      const pushing=s.pushes>state.pushes;
      history.push({state,solution});state=s;
      if(pushing){
        hint=null;
        const planned=solution[0];
        solution=planned.box===s.player&&planned.d===d?solution.slice(1):pushSolve(p,s);
      }
      paint();
      if(!solution){
        note('这一步把箱子卡住了。点撤销，再换个方向推。');
        sound('ouch');onMiss?.();return;
      }
      if(!solution.length){
        const bonus=s.pushes===p.best;
        best=Math.min(best??Infinity,s.pushes);
        options.onBest?.(record,best);rules();
        return pass('全部搬到啦！共推了 '+s.pushes+' 次。'+(bonus?'正好是最少次数！':'最少只需 '+p.best+' 次。'),
          {record,cost:s.pushes,bonus,goal:'试试只推 '+p.best+' 次完成搬家。'});
      }
      if(pushing)note(goals.includes(p.move(s.player,d))?'一只木箱到位啦！':'推好啦！留点空地，方便绕到箱子后面。',true);
      else if(hint)giveHint();
      else note('点相邻的箱子，就能往前推一格。');
      sound(pushing?'plant':'tap');
    }
    function giveHint(){
      if(!solution)return note('这一步把木箱卡住了，请撤销。');
      hint=solution[0];
      mark();
      note((state.player===hint.stand?'站对了！':'先走到蓝框里，')+'向'+DIRNAME[hint.d]+'推箭头指的木箱。还需推 '+solution.length+' 次。',true);
    }
    // Trace a walk around obstacles. Only a deliberate step can push a box.
    async function walkTo(id){
      if(!solution)return note('木箱已卡住，请撤销上一步。');
      const d=DIR.findIndex((_,i)=>p.move(state.player,i)===id);
      if(d!==-1)return step(d);
      if(id===state.player)return note('点空地走过去。也可以滑动棋盘走一格。');
      const walk=reach(p,state);
      if(!walk.has(id))return note(state.boxes.includes(id)?'先走到箱子旁边，再点击箱子。':'这里走不到，先找一条通路。');
      const path=[];
      for(let a=id;a!==state.player;a=walk.get(a))path.push(a);
      history.push({state,solution});busy=true;sound('tap');
      for(const a of path.reverse()){
        state={...state,player:a};
        player.style.transform=position(a);
        if(!reduce&&!locked())await new Promise(resolve=>setTimeout(resolve,105));
      }
      busy=false;paint();
      if(hint)giveHint();else note('走到了！点身边的木箱往前推。');
    }
    function run(action){
      if(action==='done'||locked())return;
      if(busy)return;
      if(action.startsWith('move'))return step(+action.slice(4));
      if(action.startsWith('cell'))return walkTo(+action.slice(4));
      sound('tap');
      if(action==='hint')return giveHint();
      if(action==='undo'&&history.length)({state,solution}=history.pop());
      if(action==='reset'){state=p.start;solution=p.path;history=[];}
      hint=null;paint();
      note(action==='undo'?'撤回一步，换个方向试试看。':'点空地走过去，点相邻木箱往前推。');
    }
    let from=null;
    board.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||locked()||busy)return;
      from=[e.clientX,e.clientY];
    };
    board.onpointermove=e=>{
      if(!from||!e.isPrimary||(!e.buttons&&e.pointerType==='mouse'))return;
      if(Math.hypot(e.clientX-from[0],e.clientY-from[1])>14)board.setPointerCapture(e.pointerId);
    };
    board.onpointercancel=()=>{from=null;};
    board.onpointerup=e=>{
      if(!from||!e.isPrimary||locked()||busy)return;
      const dx=e.clientX-from[0],dy=e.clientY-from[1];from=null;
      if(Math.hypot(dx,dy)<=14)return;
      run('move'+(Math.abs(dx)>Math.abs(dy)?dx>0?1:3:dy>0?2:0));
    };
    root.tabIndex=-1;
    root.onkeydown=e=>{
      const d=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(e.key);
      if(d<0||locked()||document.querySelector('dialog[open]'))return;
      e.preventDefault();run('move'+d);
    };
    rules();paint();note('点空地走过去，点身边的箱子推一格。也可以滑动棋盘。');
    root.focus({preventScroll:true});
    return run;
  }

  const api={mount,pic,patterns,tangramPuzzle,targets,pieces,form,canonical,maps,pushPuzzle,pushSolve,reach,pushStep};
  if(typeof window!=='undefined')window.GardenPieces5=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
