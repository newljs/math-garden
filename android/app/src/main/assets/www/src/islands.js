// Three local puzzles. Each keeps the rules for checking a move and giving a hint together.
(() => {
  'use strict';
  const seq = n => Array.from({length:n},(_,i)=>i);
  const art = name => GardenArt.svg(name);
  const icon = name => '<i>'+gIcon(name)+'</i>';
  const button = (key,text,cl='',disabled=false) =>
    `<button type="button" data-isle="${key}" class="${cl}" ${disabled?'disabled':''}>${text}</button>`;

  // A bit indicates which shore holds a passenger. The skipper always travels.
  function riverPuzzle(level, random){
    const patterns = level===0 ? [
      [[0,1],[1,2]]
    ] : level===1 ? [
      [[0,1],[1,2],[0,2]],
      [[0,1],[1,2],[1,3],[3,4]],
      [[0,1],[1,2],[2,3],[3,0]]
    ] : [
      [[0,1],[1,2],[2,3],[3,4]],
      [[0,2],[1,2],[1,3],[2,3]],
      [[0,4],[1,4],[2,4],[3,4]]
    ];
    const edges = patterns[random(patterns.length)];
    const size = level===0?3:level===1&&!edges.flat().includes(4)?4:5;
    const max = (1<<size)-1, limit = size===3?1:2;
    const team = [['plum','紫团'],['bud','芽芽'],['acorn','橡果'],['blue','蓝兽'],['berry','草莓']];
    for(let i=4;i>0;i--){const j=random(i+1); [team[i],team[j]]=[team[j],team[i]];}
    const members = seq(size);
    const list = mask => members.filter(i=>mask>>i&1);
    const rivals = (mask,side) => edges.find(pair=>pair.every(i=>(mask>>i&1)===side));
    const moves = seq(max+1).filter(m=>list(m).length<=limit);
    const name = i=>team[i][1];
    function shortest(mask,side){
      const seen = new Set(), queue = [{mask,side,path:[]}];
      for(let i=0;i<queue.length;i++){
        const state=queue[i], key=state.mask*2+state.side;
        if(seen.has(key))continue;
        seen.add(key);
        if(state.mask===max && state.side===1)return state.path;
        for(const move of moves){
          if(move & (state.side ? ~state.mask : state.mask))continue;
          const next=state.mask^move;
          if(!rivals(next,state.side)) queue.push({mask:next,side:1-state.side,path:state.path.concat(move)});
        }
      }
      throw Error('River layout has no safe route');
    }
    return {size,team,limit,edges,members,list,rivals,name,shortest,max};
  }

  // In a seven-segment digit, a...g are top, upper right, lower right,
  // bottom, lower left, upper left and middle. The sign's h is vertical.
  const marks = {
    0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',
    6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','+':'gh','−':'g'
  };
  const slots = symbol => symbol==='='?'':'+−'.includes(symbol)?'h':'abcdefg';
  const segments = expression => [...expression].flatMap((symbol,i)=>[...slots(symbol)].map(s=>i+s));
  const hasStick = (exp,id)=>marks[exp[+id[0]]].includes(id[1]);
  function moved(exp,from,to){
    return [...exp].map((symbol,i)=>{
      if(i!==+from[0] && i!==+to[0])return symbol;
      const bits = [...marks[symbol]];
      if(i===+from[0])bits.splice(bits.indexOf(from[1]),1);
      if(i===+to[0])bits.push(to[1]);
      const code=bits.sort().join('');
      return Object.keys(marks).find(k=>marks[k]===code) || '?';
    }).join('');
  }
  const legal = exp => /^(0|[1-9]\d*)[+−](0|[1-9]\d*)=(0|[1-9]\d*)$/.test(exp);
  function values(exp){
    const [a,b,c]=exp.split(/[+−=]/).map(Number);
    return [exp.includes('+')?a+b:a-b,c];
  }
  function stickMoves(exp){
    const cells=segments(exp), moves=[];
    for(const from of cells.filter(k=>hasStick(exp,k))){
      for(const to of cells.filter(k=>!hasStick(exp,k))){
        const result=moved(exp,from,to);
        if(!legal(result))continue;
        const [left,right]=values(result);
        moves.push({from,to,result,ok:left===right});
      }
    }
    return moves;
  }
  function stickPuzzle(level,random){
    // Reverse a legal move from a true statement. Never serve a broken digit.
    const equations=[];
    for(let a=0;a<=(level===0?9:level===1?19:39);a++){
      for(let b=1;b<=(level===2?24:9);b++){
        for(const op of ['+','−']){
          const c=op==='+'?a+b:a-b;
          const eq=a+op+b+'='+c;
          if(c>=0 && eq.length===5+level)equations.push(eq);
        }
      }
    }
    const index=random(equations.length);
    for(let i=0;i<equations.length;i++){
      const eq=equations[(index+i)%equations.length];
      const candidates=stickMoves(eq).filter(m=>!m.ok && values(m.result)[0]>=0);
      if(!candidates.length)continue;
      const start=candidates[random(candidates.length)].result;
      const moves=stickMoves(start);
      return {start,moves,solutions:moves.filter(m=>m.ok)};
    }
    throw Error('No matchstick equation');
  }

  // Coastal regions form a cycle around a central district. An odd cycle
  // needs three colours of its own because all its regions border the centre.
  function mapPuzzle(level,random){
    const n = [4,6,random(2)?5:7][level];
    const count=n%2?4:3;
    const ids=seq(n+1);
    const edges=seq(n).flatMap(i=>[[i,(i+1)%n],[i,n]]);
    const adjacent=ids.map(id=>edges.filter(pair=>pair.includes(id)).map(([a,b])=>a===id?b:a));
    const colors=seq(count), first=random(n);
    const fixed=ids.map(()=>-1);
    fixed[first]=random(count);
    if(level===0)fixed[n]=(fixed[first]+1+random(count-1))%count;
    if(level===2)fixed[(first+1)%n]=(fixed[first]+1+random(count-1))%count;
    // Find a complete colouring retaining as much of the child's work as possible.
    function solve(filled){
      let best=null, cost=Infinity;
      const values=fixed.slice();
      function visit(edits){
        if(edits>=cost)return;
        const remaining=ids.filter(id=>values[id]<0);
        if(!remaining.length){best=values.slice();cost=edits;return;}
        const options=i=>colors.filter(c=>adjacent[i].every(j=>values[j]!==c));
        const id=remaining.sort((a,b)=>options(a).length-options(b).length||adjacent[b].length-adjacent[a].length)[0];
        for(const c of options(id)){
          values[id]=c;
          visit(edits+Number(filled[id]!==-1&&filled[id]!==c));
          values[id]=-1;
        }
      }
      visit(0);
      return best;
    }
    const rotation=random(360)*Math.PI/180;
    const point=(step,radial)=>{
      const t=rotation+(step/n)*2*Math.PI;
      return [Math.round(350+302*radial*Math.cos(t)),Math.round(235+204*radial*Math.sin(t))];
    };
    const inner=seq(n).map(i=>point(i,.39+random(9)*.01));
    const outer=seq(n).map(i=>point(i,.86+random(10)*.01));
    const areas=seq(n).map(i=>{
      const j=(i+1)%n;
      return {
        pts:[inner[i],outer[i],point(i+.23,.99),point(i+.46,1.02),point(i+.73,.97),outer[j],inner[j]],
        center:point(i+.5,n===4?.64:.68)
      };
    });
    areas.push({pts:inner,center:[350,235]});
    return {n,ids,areas,colors,edges,fixed,solve};
  }

  function mount(root, options){
    const {kind,chapter,stage,seed,onWin,onMiss,sound} = options;
    const level=chapter===9?stage:Math.min(2,Math.floor((chapter+stage)/4));
    let state=(Math.imul(seed|0,0x9e3779b1)^(chapter*317+stage*577+1957))>>>0;
    const random=n=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(n*state/4294967296);
    };
    const header={river:'小船渡河',sticks:'移动火柴',color:'海岛染色'}[kind];
    root.innerHTML=`<div class="islands is-${kind}"><div class="is-play"></div>
      <div class="is-note"><div class="is-head"><strong>${header}</strong><span></span></div>
        <div class="is-rule"></div><div class="is-info" role="status"></div>
        <div class="is-tools"></div><div class="is-submit"></div>
      </div></div>`;
    const get=s=>root.querySelector('.islands '+s);
    const board=get('.is-play');
    let note='',won=false,sent=false,guide=false;
    let game;
    function paint(){
      const ui=game.view();
      get('.is-head span').textContent=won?'闯关成功':ui.counter;
      get('.is-rule').innerHTML=ui.rule;
      get('.is-info').innerHTML=note || ui.tip;
      get('.is-info').classList.toggle('is-helping',guide||won);
      get('.is-tools').innerHTML=won?(game.more?.()?button('more','再找一种'):''):button('hint',icon('bulb')+'提示')+
        button('undo','撤销','',!ui.undo)+button('reset',icon('reset')+'重置');
      get('.is-submit').innerHTML=button(won?'done':'check',won?icon('check')+'完成':ui.submit,'is-big',!won&&!ui.ready)+
        (!won&&game.found?.size?button('done','收下成果'):'');
      board.inert=won;
    }
    function pass(text){
      won=true;
      note=text;
      sound('win');paint();
    }
    function miss(text){
      note=text;
      sound('ouch');paint();onMiss();
    }
    const act=key=>{
      if(key==='done'&&(won||game.found?.size)&&!sent){
        sent=true;
        onWin({bonus:!game.more?.(),goal:'找齐本题的不同解法可得三星！'});
        return;
      }
      if(won){
        if(key==='more'&&game.more?.()){
          won=false;guide=false;game.reset();note='已找到 '+[...game.found].join('、')+'。再试试其他移法！';paint();
        }
        return;
      }
      note='';
      guide=key==='hint';
      if(key==='check')return game.check();
      if(key==='reset')game.reset();
      else if(key==='undo')game.undo();
      else if(guide)note=game.hint();
      else game.select(key);
      sound(guide||key==='reset'||key==='undo'?'tap':'plant');paint();
    };
    root.onclick=e=>{
      const target=e.target.closest('[data-isle]');
      if(target && root.contains(target)&&!target.disabled)act(target.dataset.isle);
    };
    board.onkeydown=e=>{
      if(!['Enter',' '].includes(e.key)||!e.target.matches('g[data-isle]'))return;
      e.preventDefault();
      act(e.target.dataset.isle);
    };
    function river(){
      const {size,team,limit,edges,members,list,rivals,name,shortest,max}=riverPuzzle(level,random);
      const shortestCount=shortest(0,0).length;
      const history=[];
      let mask=0,side=0,passengers=0;
      const pairs=edges.map(([a,b])=>'<b>'+name(a)+' × '+name(b)+'</b>').join('');
      board.innerHTML=`<div class="is-river-scene ${size>3?'is-many':''}">
        <div class="is-bank is-start"><b>出发岸</b></div><div class="is-bank is-end"><b>目的岸</b></div>
        <div class="is-flow">${seq(12).map(i=>`<i style="left:${4+random(79)}%;top:${6+7.7*i}%"></i>`).join('')}</div>
        <div class="is-boat">
          <span>${art('mushroom')}</span>
          <svg viewBox="0 0 200 86" aria-hidden="true" stroke="#62331b" stroke-width="5" stroke-linejoin="round">
            <path d="M6 17 Q86 30 193 9 Q183 70 143 73 H52 Q15 67 6 17Z" fill="#c57330"/>
            <path d="M16 36 Q107 45 180 29 L174 40 Q98 59 24 49Z" stroke="none" fill="#ffce60"/>
            <path d="M6 17 Q89 25 194 8 L191 22 Q118 39 9 29Z" fill="#ffe697"/>
            <path d="M77 25 L37 65 L21 67 L7 52 L23 40 L33 40 L66 15Q83 9 77 25Z" fill="#f7a944"/>
            <circle cx="146" cy="48" r="10" fill="#fff8cf"/><circle cx="146" cy="48" r="6" stroke="none" fill="#40b7e7"/>
          </svg><b></b>
        </div>${members.map(i=>`<button type="button" class="is-friend" style="top:${10+(i+.5)*88/size}%" data-isle="ride${i}"><span>${art(team[i][0])}</span><b>${name(i)}</b></button>`).join('')}
      </div>`;
      const boat=get('.is-boat');
      const friends=Array.from(board.querySelectorAll('.is-friend'));
      const reset=()=>{mask=side=passengers=history.length=0;};
      function view(){
        const riding=list(passengers);
        const selected=riding.map(name).join('、');
        const suggested=guide?shortest(mask,side)[0]:0;
        friends.forEach((el,i)=>{
          const aboard=riding.indexOf(i);
          el.disabled=(mask>>i&1)!==side;
          el.classList.toggle('is-beckon',!!(suggested>>i&1));
          el.classList.toggle('is-aboard',aboard!==-1);
          el.setAttribute('aria-pressed',String(aboard!==-1));
          el.style.left=aboard===-1?((mask>>i&1)?88:12)+'%':
            ((side?58:42)+(aboard===0?0:11)+(riding.length===1?4:0))+'%';
        });
        boat.style.left=(side?58:42)+'%';
        boat.querySelector('b').textContent='乘客 '+riding.length+' / '+limit;
        return {
          counter:'已划 '+history.length+' 次',
          rule:'每次最多带 '+limit+' 位，可以独自划船。<br>没船长看管时，以下搭档不能同岸。<div class="is-pairs">'+pairs+'</div>',
          tip:passengers?'已上船：'+selected+'。点乘客可下船。':'点船边的伙伴上船，把大家都送到右岸。'+(side?'也可以独自返回。':''),
          ready:true,undo:!!(passengers||history.length),
          submit:passengers?(side?'载客返回 ←':'载客过河 →'):(side?'独自返回 ←':'独自过河 →')
        };
      }
      function select(key){
        const i=+key.slice(4);
        if((mask>>i&1)!==side)return;
        if((passengers>>i&1)||list(passengers).length<limit)passengers^=1<<i;
        else note='小船满了，点船上的伙伴让它下船。';
      }
      function check(){
        const dest=mask^passengers;
        const conflict=rivals(dest,side);
        if(conflict){
          passengers=0;
          return miss('这样会让'+conflict.map(name).join('和')+'独处。带走其中一位，别让它们同岸。');
        }
        history.push([mask,side]);
        mask=dest;side=1-side;passengers=0;
        if(mask===max && side===1){
          return pass('大家都到了！每次开船前，先确认留下的伙伴不冲突。最少划 '+shortestCount+' 次，你划了 '+history.length+' 次。');
        }
        sound('hit');paint();
      }
      function undo(){
        if(passengers)passengers=0;
        else if(history.length)[mask,side]=history.pop();
      }
      function hint(){
        const move=shortest(mask,side)[0];
        return '试着'+(move?'带上'+list(move).map(name).join('、'):'独自划船')+(side?'回左岸。':'去右岸。')+'留下的伙伴不冲突。';
      }
      return {reset,view,check,select,hint,undo};
    }

    function sticks(){
      // In the park, prefer equations with a second valid repair.
      let puzzle=stickPuzzle(level,random);
      for(let i=0;options.free&&i<12&&puzzle.solutions.length<2;i++)puzzle=stickPuzzle(level,random);
      const {start,moves,solutions}=puzzle;
      const found=new Set(),total=new Set(solutions.map(s=>s.result)).size;
      const more=()=>found.size<total;
      let from='',to='',highlight='';
      const reset=()=>{from=to=highlight='';};
      const pos={a:'顶部',b:'右上',c:'右下',d:'底部',e:'左下',f:'左上',g:'中间',h:'竖向'};
      const place=k=>'第 '+(Number(k[0])+1)+' 格'+pos[k[1]];
      function view(){
        const current=to?moved(start,from,to):start;
        const legalShape=legal(current);
        const picked=!!from&&!to;
        board.innerHTML=`<div class="is-chalk">
          <div class="is-chalk-top">${from?'已取 1 根':'只能移 1 根'}</div>
          <div class="is-sum size-${start.length}" aria-label="初始等式 ${start}">${[...start].map((symbol,i)=>{
            const op='+−'.includes(symbol);
            const mark= symbol==='='?'=':op?'<em></em>':'';
            return `<div class="is-digit ${symbol==='='?'is-equal':op?'is-sign':''}">${mark}${[...slots(symbol)].map(s=>{
              const k=i+s;
              const exists=hasStick(start,k);
              const here=exists?k!==from:k===to;
              const active= !to&&(exists||picked);
              const glow=guide&&highlight===k;
              const classes=['is-stick','is-s'+s,here?'is-wood':'',active&&!here?'is-vacant':'',glow?'is-highlight':''].join(' ');
              return `<button type="button" data-isle="pick${k}" class="${classes}" aria-label="${place(k)}${here?'火柴':'空位'}" ${active?'':'disabled'}><span></span></button>`;
            }).join('')}</div>`;
          }).join('')}</div>
          <div class="is-chalk-bottom">${picked?'<b></b> 手上有 1 根':!legalShape?'数字写法不对，撤销再放':to?'现在是　'+current:'符号「＝」固定'}</div>
        </div>`;
        return {
          counter:'解法收集 '+found.size+' / '+total,
          rule:'移动一根火柴，让等式成立。火柴可以旋转，＋ 和 − 可以互换。'+(level?'多位数首位不能是 0。':''),
          tip:to?(legalShape?'看看两边算出的结果一样吗？':'检查每一格，都要拼成完整的数字或符号。'):picked?'点亮起的空槽放下火柴。点原处可以放回。':'点一根火柴把它拿起，再点空槽放下。',
          undo:!!from,ready:!!to&&legalShape,submit:'检查等式'
        };
      }
      function undo(){if(to)to='';else reset();}
      function select(key){
        const k=key.slice(4);
        if(to)return;
        if(k===from)return reset();
        if(hasStick(start,k)){
          if(!moves.some(m=>m.from===k)){
            note='这根移动后拼不出完整的数字或符号。换一根吧。';
            return;
          }
          from=k;
        }else if(from)to=k;
      }
      function check(){
        if(!to)return;
        const result=moved(start,from,to);
        if(!legal(result))return;
        const [left,right]=values(result);
        if(left===right){
          if(found.has(result)){reset();note=result+' 已经找过了，换个移法吧！';paint();return;}
          found.add(result);
          return pass('发现 '+found.size+' / '+total+' 种解法 · '+[...found].join('、')+(more()?'。还可以再找！':'。全部找到啦！'));
        }
        reset();
        return miss(left<0?'左边不够减，右边是 '+right+'。火柴已放回，再试一次！':'左边是 '+left+'，右边是 '+right+'，还不相等。火柴已放回，再试一次！');
      }
      function hint(){
        const rest=solutions.filter(m=>!found.has(m.result));
        const solution=rest.find(m=>m.from===from)||rest[0];
        if(to && rest.some(m=>m.from===from&&m.to===to)){highlight='';return '左右两边已经相等，检查一下吧。';}
        if(to){to='';}
        if(from!==solution.from)from='';
        highlight=from?solution.to:solution.from;
        return from?'把这根火柴放到'+place(highlight)+'亮起的空槽。':'从左往右数，试着拿起'+place(highlight)+'的火柴。';
      }
      return {reset,view,select,check,undo,hint,found,more};
    }
    function color(){
      const {n,ids,areas,colors,edges,fixed,solve}=mapPuzzle(level,random);
      const palette=['#ff826e','#ffd955','#64ce8c','#9183eb'];
      const labels=['珊瑚红','柠檬黄','薄荷绿','葡萄紫'];
      const glyph=['●','▲','◆','★'];
      const label=id=>String.fromCharCode(65+id);
      let ink=colors.find(c=>!fixed.includes(c))??0, fill=fixed.slice(), help=-1, conflict=[];
      const history=[];
      function reset(){
        fill=fixed.slice(); history.length=0; conflict=[];
        ink=colors.find(c=>!fixed.includes(c))??0;
      }
      function undo(){
        if(history.length)fill=history.pop();
        conflict=[];
      }
      function view(){
        const done=fill.filter(c=>c!==-1).length;
        const outline=areas.slice(0,n).flatMap(({pts})=>pts.slice(1,-2)).map(v=>v.join(',')).join(' ');
        const path=pts=>pts.map(v=>v.join(',')).join(' ');
        board.innerHTML=`<div class="is-map-scene">
          <svg viewBox="0 0 700 470" stroke-linejoin="round" role="group" aria-label="彩色海岛">
            <polygon points="${outline}" stroke="#bcf8ed" stroke-width="37" fill="#55afa6"/>
            <polygon points="${outline}" stroke="#fff0b8" stroke-width="24" fill="#ffeea2"/>
            <polygon points="${outline}" stroke="#de9551" stroke-width="13" fill="#ffcf75" transform="translate(0 5)"/>
            ${areas.map(({pts,center:[x,y]},id)=>{
              const locked=fixed[id]!==-1, c=fill[id], tint=c<0?'#fff9d8':palette[c];
              const lit=guide&&help===id;
              const bad=conflict.includes(id);
              const status=lit?'#126baa':bad?'#be3218':'#694223';
              return `<g ${locked?'':'tabindex="0" role="button" data-isle="land'+id+'"'} aria-label="${label(id)}区 ${c<0?'未上色':labels[c]}${locked?' 已锁定':''}" class="${locked?'is-locked':'is-open'}">
                <polygon points="${path(pts)}" fill="${tint}" stroke="#704825" stroke-width="5"/>
                <circle cx="${x}" cy="${y}" r="28" stroke="${status}" stroke-width="${lit||bad?'8':'3'}" fill="#fffceb"/>
                <text x="${x}" y="${y+12}" font-size="33" fill="${status}" font-family="Arial,sans-serif" font-weight="900" text-anchor="middle">${label(id)}</text>
                ${c>=0?`<text x="${x-36}" y="${y+9}" font-size="24" fill="#482b23" text-anchor="middle">${glyph[c]}</text>`:''}
                ${locked?`<g transform="translate(${x+22} ${y-25})" stroke="#61321b" stroke-width="3"><path d="M-8 0 V-8 A8 8 0 0 1 8 -8 V0" fill="none"/><rect x="-13" y="-3" width="26" height="21" rx="5" fill="#ffc956"/><circle cy="7" r="2"/></g>`:''}
              </g>`;
            }).join('')}
          </svg></div>
          <div class="is-palette">${colors.map(c=>`<button type="button" data-isle="ink${c}" aria-pressed="${ink===c}" aria-label="${labels[c]}" style="--paint:${palette[c]}"><b>${glyph[c]}</b>${labels[c]}</button>`).join('')}</div>`;
        return {
          counter:done+' / '+ids.length+' 块',
          rule:'只用 '+colors.length+' 种颜色涂满海岛。共用一条边的两块地不能同色。小锁表示颜色固定。',
          tip:'先选颜料，再点一块地涂色。已经涂过的地也可以换色。',
          undo:!!history.length,ready:done===ids.length&&!conflict.length,submit:'检查地图'
        };
      }
      function select(key){
        if(key.startsWith('ink')){ink=+key.slice(3);return;}
        const id=+key.slice(4);
        if(fixed[id]!==-1||fill[id]===ink)return;
        history.push(fill.slice());
        fill[id]=ink;
        conflict=[];
      }
      function check(){
        if(fill.includes(-1))return;
        conflict=edges.find(([a,b])=>fill[a]===fill[b])||[];
        if(conflict.length)return miss(conflict.map(label).join(' 和 ')+' 共用一条边，但都涂了'+labels[fill[conflict[0]]]+'。把其中一块换个颜色吧！');
        pass('中心和每块外圈都相邻，要单独用一种颜色。外圈有 '+n+' 块，'+(n%2?'两色交替会在首尾相遇，还要第三色。':'正好能用两色交替。'));
      }
      function hint(){
        const solution=solve(fill);
        help=ids.find(i=>fill[i]!==-1&&solution[i]!==fill[i])??[n,...ids].find(i=>fill[i]!==solution[i]);
        if(help==null)return '每条边两侧的颜色都不同了，检查地图吧。';
        ink=solution[help];
        return '试着给 '+label(help)+' 区涂'+labels[ink]+'。'+(help===n?'中心和所有外圈都相邻。':'看看它与相邻区域的颜色是否不同。');
      }
      return {reset,view,select,check,undo,hint};
    }
    game=({river,sticks,color})[kind]();
    paint();
  }

  if(typeof window!=='undefined')window.GardenIslands={mount};
  if(typeof module!=='undefined' && module.exports){
    module.exports={riverPuzzle,stickPuzzle,mapPuzzle};
  }
})();

