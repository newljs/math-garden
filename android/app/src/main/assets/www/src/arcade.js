// Five arcade puzzles: 24, nonogram, water pouring, mirror symmetry and bridge.
// Pure generators stay at the top of each section so tests can run them in Node.
(() => {
  'use strict';
  const seq = n => Array.from({length:n}, (_,i) => i);
  const gcd = (a,b) => b ? gcd(b, a % b) : Math.abs(a);
  const rat = (n,d=1) => { if(d<0){n=-n;d=-d;} const g=gcd(n,d)||1; return [n/g,d/g]; };
  const show = ([n,d]) => d===1 ? String(n) : n+'/'+d;
  const pretty = e => e.startsWith('(') && e.endsWith(')') ? e.slice(1,-1) : e;

  /* ---------- 24 ---------- */
  const OPS = ['+','−','×','÷'];
  function combine(a,b,op){
    switch(op){
      case '+': return rat(a[0]*b[1]+b[0]*a[1], a[1]*b[1]);
      case '−': return rat(a[0]*b[1]-b[0]*a[1], a[1]*b[1]);
      case '×': return rat(a[0]*b[0], a[1]*b[1]);
      case '÷': return b[0]===0 ? null : rat(a[0]*b[1], a[1]*b[0]);
    }
    return null;
  }
  function solve24(items, integerOnly=false){
    if(items.length===1) return items[0].v[0]===24*items[0].v[1] ? items[0].e : null;
    for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++){
      for(const op of ['+','×','−','÷']){
        const pairs=(op==='−'||op==='÷') ? [[items[i],items[j]],[items[j],items[i]]] : [[items[i],items[j]]];
        for(const [x,y] of pairs){
          if(op==='÷'&&y.v[0]===0) continue;
          const v=combine(x.v,y.v,op);
          if(integerOnly&&(v[1]!==1||v[0]<=0)) continue;
          const e='('+x.e+op+y.e+')';
          const rest=items.filter((_,k)=>k!==i&&k!==j).concat([{v,e}]);
          const got=solve24(rest,integerOnly);
          if(got) return got;
        }
      }
    }
    return null;
  }
  function firstStep24(items, integerOnly=false){
    for(let i=0;i<items.length;i++) for(let j=i+1;j<items.length;j++){
      for(const op of ['+','×','−','÷']){
        const pairs=(op==='−'||op==='÷') ? [[i,j],[j,i]] : [[i,j]];
        for(const [a,b] of pairs){
          if(op==='÷'&&items[b].v[0]===0) continue;
          const v=combine(items[a].v,items[b].v,op);
          if(integerOnly&&(v[1]!==1||v[0]<=0)) continue;
          const rest=items.filter((_,k)=>k!==i&&k!==j).concat([{v,e:'('+items[a].e+op+items[b].e+')'}]);
          if(solve24(rest,integerOnly)) return {i:a,j:b,op,res:v};
        }
      }
    }
    return null;
  }
  function twentyFour(level, random){
    const max=[9,12,13][level], integerOnly=level<2;
    for(let attempt=0;attempt<240;attempt++){
      const numbers=seq(4).map(()=>1+random(max));
      if(new Set(numbers).size<2) continue;
      const items=numbers.map(n=>({v:[n,1],e:String(n)}));
      const raw=solve24(items, integerOnly);
      if(raw) return {numbers, expression:pretty(raw), integerOnly, solution:raw};
    }
    const fallback=integerOnly ? [3,3,2,2] : level===1 ? [1,2,3,4] : [3,3,8,8];
    const raw=solve24(fallback.map(n=>({v:[n,1],e:String(n)})), integerOnly);
    if(!raw) throw Error('24 点题目生成失败');
    return {numbers:fallback.slice(), expression:pretty(raw), integerOnly, solution:raw};
  }

  /* ---------- Nonogram ---------- */
  const lineCache=new Map();
  function lineOptions(clue, n){
    const key=n+'|'+clue.join(',');
    if(lineCache.has(key)) return lineCache.get(key);
    const out=[];
    function rec(idx,start,mask){
      if(idx===clue.length){out.push(mask);return;}
      let after=clue.length-1-idx;
      for(let k=idx+1;k<clue.length;k++) after+=clue[k];
      for(let s=start;s+clue[idx]+after<=n;s++){
        let m=mask;
        for(let k=0;k<clue[idx];k++) m|=1<<(s+k);
        rec(idx+1,s+clue[idx]+1,m);
      }
    }
    rec(0,0,0);
    lineCache.set(key,out);
    return out;
  }
  function runsOf(mask, n){
    const runs=[]; let cur=0;
    for(let i=0;i<n;i++){
      if(mask>>i&1) cur++;
      else if(cur){runs.push(cur);cur=0;}
    }
    if(cur) runs.push(cur);
    return runs;
  }
  function analyzeLine(clue, n, k1, k0){
    const opts=lineOptions(clue,n).filter(m=>(m&k1)===k1&&(m&k0)===0);
    if(!opts.length) return {bad:true};
    let all=opts[0], any=opts[0];
    for(let i=1;i<opts.length;i++){all&=opts[i];any|=opts[i];}
    return {options:opts.length, must1:all, must0:((1<<n)-1)&~any};
  }
  function lineBitsFrom(state, n, type, index){
    let k1=0,k0=0;
    for(let k=0;k<n;k++){
      const id=type==='row' ? index*n+k : k*n+index;
      if(state[id]===1) k1|=1<<k;
      else if(state[id]===0) k0|=1<<k;
    }
    return [k1,k0];
  }
  function propagate(n, rows, cols, state){
    const s=state.slice();
    let changed=true;
    while(changed){
      changed=false;
      for(const [type,clues] of [['row',rows],['col',cols]]){
        for(let index=0;index<n;index++){
          const [k1,k0]=lineBitsFrom(s,n,type,index);
          const a=analyzeLine(clues[index],n,k1,k0);
          if(a.bad) return {ok:false, state:s};
          for(let k=0;k<n;k++){
            const id=type==='row' ? index*n+k : k*n+index;
            if(s[id]!==-1) continue;
            const bit=1<<k;
            if(a.must1&bit){s[id]=1;changed=true;}
            else if(a.must0&bit){s[id]=0;changed=true;}
          }
        }
      }
    }
    return {ok:true, state:s};
  }
  function cluesOf(grid, n){
    const rows=seq(n).map(r=>runsOf(grid.slice(r*n,r*n+n).reduce((m,v,c)=>m|(v<<c),0),n));
    const cols=seq(n).map(c=>{
      let m=0; for(let r=0;r<n;r++) m|=grid[r*n+c]<<r;
      return runsOf(m,n);
    });
    return {rows,cols};
  }
  function nonogramPuzzle(level, random){
    const n=[4,5,6][level];
    for(let attempt=0;attempt<600;attempt++){
      const grid=seq(n*n).map(()=>random(100)<55?1:0);
      const filled=grid.reduce((a,b)=>a+b,0);
      if(filled<n*n*0.32||filled>n*n*0.78) continue;
      const {rows,cols}=cluesOf(grid,n);
      if(rows.some(c=>!c.length)||cols.some(c=>!c.length)) continue;
      const solved=propagate(n,rows,cols,new Array(n*n).fill(-1));
      if(!solved.ok||solved.state.includes(-1)) continue;
      if(!rows.flat().concat(cols.flat()).some(v=>v>=2)) continue;
      return {n,rows,cols,solution:grid};
    }
    const fallback={
      4:['1111','1001','1001','1111'],
      5:['11111','10001','10101','10001','11111'],
      6:['111111','100001','101101','101101','100001','111111']
    }[n];
    const grid=fallback.flatMap(row=>[...row].map(Number));
    const {rows,cols}=cluesOf(grid,n);
    return {n,rows,cols,solution:grid};
  }
  function nonogramHint(p, state){
    const {n,rows,cols}=p;
    let forced=null, unique=null;
    for(const [type,clues] of [['row',rows],['col',cols]]){
      for(let index=0;index<n;index++){
        const [k1,k0]=lineBitsFrom(state,n,type,index);
        const a=analyzeLine(clues[index],n,k1,k0);
        const unit=type==='row'?'行':'列';
        if(a.bad) return {
          line:{type,index},
          text:'第 '+(index+1)+' '+unit+'已经没法满足提示 '+clues[index].join('、')+' 了。检查这一'+unit+'里涂色和打叉的格子吧。'
        };
        for(let k=0;k<n;k++){
          const id=type==='row' ? index*n+k : k*n+index;
          if(state[id]!==-1) continue;
          const bit=1<<k;
          const value=(a.must1&bit)?1:(a.must0&bit)?0:-1;
          if(value<0) continue;
          const cand={line:{type,index},cell:id,value,options:a.options,clue:clues[index]};
          if(a.options===1&&!unique) unique=cand;
          if(!forced) forced=cand;
        }
      }
    }
    const pick=unique||forced;
    if(!pick) return {text:'按现在的进度，还没有哪一行或哪一列能确定下一格。先检查有没有涂错，或者撤销一步再想想。'};
    const unit=pick.line.type==='row'?'行':'列';
    const how=pick.options===1?'只有一种排法':'决定了';
    return {
      line:pick.line, cell:pick.cell, value:pick.value,
      text:'第 '+(pick.line.index+1)+' '+unit+'的提示 '+pick.clue.join('、')+' '+how+'：这一格要'+(pick.value===1?'涂上叶子':'打叉')+'。'
    };
  }

  /* ---------- Pour ---------- */
  const POUR_OPS=['fill0','fill1','empty0','empty1','pour01','pour10'];
  function pourNext([a,b], op, [c0,c1]){
    switch(op){
      case 'fill0': return [c0,b];
      case 'fill1': return [a,c1];
      case 'empty0': return [0,b];
      case 'empty1': return [a,0];
      case 'pour01': {const t=Math.min(a,c1-b);return [a-t,b+t];}
      case 'pour10': {const t=Math.min(b,c0-a);return [a+t,b-t];}
    }
    return [a,b];
  }
  function pourSolve(caps, start, target){
    const [c0,c1]=caps;
    const total=(c0+1)*(c1+1);
    const index=([a,b])=>a*(c1+1)+b;
    const startKey=index(start);
    const prev=new Array(total).fill(null), seen=new Array(total).fill(false);
    const queue=[start]; seen[startKey]=true;
    for(let head=0;head<queue.length;head++){
      const cur=queue[head];
      if(cur[0]===target||cur[1]===target){
        const path=[]; let k=index(cur);
        while(k!==startKey){const p=prev[k];path.unshift(p.op);k=p.from;}
        return {steps:path.length, path, goal:cur};
      }
      for(const op of POUR_OPS){
        const next=pourNext(cur,op,caps);
        if(next[0]===cur[0]&&next[1]===cur[1]) continue;
        const nk=index(next);
        if(seen[nk]) continue;
        seen[nk]=true; prev[nk]={from:index(cur),op}; queue.push(next);
      }
    }
    return null;
  }
  function pourPuzzle(level, random){
    const pools=[
      [[3,5],[4,5],[2,5],[3,7]],
      [[4,7],[5,7],[3,8],[4,9],[5,8]],
      [[5,11],[7,12],[5,13],[8,13],[6,11],[9,14],[7,15]]
    ][level];
    const bounds=[[4,6],[6,10],[10,20]][level];
    const candidates=[];
    for(const [c0,c1] of pools){
      for(let target=1;target<Math.max(c0,c1);target++){
        if(target===c0||target===c1) continue;
        const solved=pourSolve([c0,c1],[0,0],target);
        if(!solved||solved.steps<bounds[0]||solved.steps>bounds[1]) continue;
        candidates.push({caps:[c0,c1],target,minSteps:solved.steps,path:solved.path});
      }
    }
    if(!candidates.length){
      const fallback=[[3,5,4],[4,7,2],[5,11,6]][level];
      const solved=pourSolve([fallback[0],fallback[1]],[0,0],fallback[2]);
      return {caps:[fallback[0],fallback[1]],target:fallback[2],minSteps:solved.steps,path:solved.path};
    }
    return candidates[random(candidates.length)];
  }

  /* ---------- Mirror ---------- */
  const PALETTE=[
    {name:'珊瑚红花',fill:'#ff7a66',svg:'<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13" fill="#ff7a66" stroke="#6b2b22" stroke-width="3"/><circle cx="15" cy="15" r="4" fill="#ffd9d2"/></svg>'},
    {name:'湖水蓝叶',fill:'#49a9e6',svg:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6C31 12 33 25 20 35C7 25 9 12 20 6Z" fill="#49a9e6" stroke="#1c4f77" stroke-width="3" stroke-linejoin="round"/><path d="M20 10V31" fill="none" stroke="#1c4f77" stroke-width="2.4" stroke-linecap="round"/></svg>'},
    {name:'阳光黄星',fill:'#ffd044',svg:'<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5 25 15 36 16 28 24 30 35 20 30 10 35 12 24 4 16 15 15Z" fill="#ffd044" stroke="#7a5112" stroke-width="3" stroke-linejoin="round"/></svg>'}
  ];
  function mirrorIndex(n, axis, id){
    const r=Math.floor(id/n), c=id%n;
    return axis==='v' ? r*n+(n-1-c) : (n-1-r)*n+c;
  }
  function mirrorPuzzle(level, random){
    const n=[4,6,8][level], colors=[1,2,3][level];
    const axis=level===0 ? 'v' : (random(2) ? 'v' : 'h');
    for(let attempt=0;attempt<200;attempt++){
      const solution=new Array(n*n).fill(-1), given=new Array(n*n).fill(false);
      const pairs=[], seen=new Set();
      for(let i=0;i<n*n;i++){
        const j=mirrorIndex(n,axis,i);
        if(seen.has(i)||seen.has(j)) continue;
        seen.add(i); seen.add(j); pairs.push([i,j]);
      }
      let filled=0;
      for(const [a,b] of pairs){
        if(random(100)<55){const col=random(colors);solution[a]=solution[b]=col;filled++;}
      }
      if(filled<pairs.length*0.3||filled>pairs.length*0.8) continue;
      let onA=0, onB=0;
      for(const [a,b] of pairs){
        if(solution[a]<0) continue;
        if(random(2)){given[a]=true;onA++;} else {given[b]=true;onB++;}
      }
      if(filled>=4&&(onA===0||onB===0)) continue;
      return {n,axis,colors,solution,given};
    }
    const solution=new Array(n*n).fill(-1), given=new Array(n*n).fill(false);
    const seen=new Set(); let k=0;
    for(let i=0;i<n*n;i++){
      const j=mirrorIndex(n,axis,i);
      if(seen.has(i)||seen.has(j)) continue;
      seen.add(i); seen.add(j);
      if(k%3!==0){
        const col=k%colors;
        solution[i]=solution[j]=col;
        given[k%2?j:i]=true;
      }
      k++;
    }
    return {n,axis,colors,solution,given};
  }
  function mirrorHint(p, fill){
    const {n,axis,solution,given}=p;
    let target=-1;
    for(let i=0;i<n*n;i++) if(!given[i]&&solution[i]>=0&&fill[i]!==solution[i]){target=i;break;}
    if(target<0) for(let i=0;i<n*n;i++) if(!given[i]&&solution[i]<0&&fill[i]>=0){target=i;break;}
    if(target<0) return {cell:-1, text:'已经补全啦，点「检查图案」看看。'};
    const r=Math.floor(target/n)+1, c=target%n+1;
    if(solution[target]<0) return {cell:target, text:'第 '+r+' 行第 '+c+' 列不属于要补的图案，点一下把它擦掉。'};
    const m=mirrorIndex(n,axis,target);
    const mr=Math.floor(m/n)+1, mc=m%n+1;
    const name=PALETTE[solution[target]].name;
    return {cell:target, ink:solution[target], text:'第 '+mr+' 行第 '+mc+' 列涂的是'+name+'。它对称的位置（第 '+r+' 行第 '+c+' 列）也要涂成'+name+'。'};
  }

  /* ---------- Bridge ---------- */
  function bridgeSolve(times, startMask=0, startSide=0){
    const n=times.length, all=(1<<n)-1, total=1<<(n+1);
    const start=startMask*2+startSide, goal=all*2+1;
    const dist=new Array(total).fill(Infinity), prev=new Array(total).fill(null), done=new Array(total).fill(false);
    dist[start]=0;
    for(let iter=0;iter<total;iter++){
      let u=-1;
      for(let k=0;k<total;k++) if(!done[k]&&dist[k]<Infinity&&(u<0||dist[k]<dist[u])) u=k;
      if(u<0) break;
      done[u]=true;
      if(u===goal) break;
      const mask=Math.floor(u/2), side=u%2;
      const avail=seq(n).filter(i=>((mask>>i)&1)===side);
      for(let a=0;a<avail.length;a++) for(let b=a;b<avail.length;b++){
        const movers=a===b?[avail[a]]:[avail[a],avail[b]];
        const bits=movers.reduce((m,i)=>m|(1<<i),0);
        const cost=Math.max(...movers.map(i=>times[i]));
        const nextMask=side===0 ? mask|bits : mask&~bits;
        const v=nextMask*2+(1-side);
        if(dist[u]+cost<dist[v]){
          dist[v]=dist[u]+cost;
          prev[v]={from:u,movers,cost};
        }
      }
    }
    const steps=[]; let cur=goal;
    while(cur!==start&&prev[cur]){
      const p=prev[cur];
      steps.unshift({movers:p.movers.slice(),cost:p.cost,toFar:(p.from%2)===0});
      cur=p.from;
    }
    return {time:dist[goal], steps};
  }
  function bridgePuzzle(level, random){
    const count=[3,4,5][level], max=[6,10,12][level];
    const names=['芽芽','莓莓','魔法菇','太阳花','拳拳掌'];
    let last=null;
    for(let attempt=0;attempt<160;attempt++){
      const pool=seq(max).map(i=>i+1);
      for(let i=pool.length-1;i>0;i--){const j=random(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
      const times=pool.slice(0,count).sort((a,b)=>a-b);
      const solved=bridgeSolve(times);
      last={times,names:names.slice(0,count),minTime:solved.time,steps:solved.steps};
      const naive=times.slice(1).reduce((a,b)=>a+b,0)+(count-2)*times[0];
      if(level<2||solved.time<naive) return last;
    }
    return last;
  }

  /* ---------- Browser shell ---------- */
  const TITLES={twentyfour:['二十四点','star'],nonogram:['数织花园','sprout'],pour:['量杯倒水','drop'],mirror:['对称补全','mirror'],bridge:['提灯过桥','lantern']};
  const ic=name=>'<i>'+window.gIcon(name)+'</i>';
  const undoMark='<i><svg viewBox="0 0 64 64" fill="#fff5c9" stroke="#65351d" stroke-linejoin="round" stroke-width="4" aria-hidden="true"><path d="M5 26 27 6v12Q59 16 58 54Q52 35 27 36v12Z"/></svg></i>';
  const leafArt='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 34V18" fill="none" stroke="#2f6b23" stroke-width="3.4" stroke-linecap="round"/><path d="M20 20C12 20 8 14 7 8c7-1 13 3 13 12Z" fill="#7fd44f" stroke="#2f6b23" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 24c8 0 12-5 13-11-7-1-13 3-13 11Z" fill="#a8e66a" stroke="#2f6b23" stroke-width="2.6" stroke-linejoin="round"/></svg>';
  const lampArt='<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28" fill="#fff5a8" opacity=".55"/><path d="M20 20Q20 7 30 7Q40 7 40 20" fill="none" stroke="#6b3d1d" stroke-width="4" stroke-linecap="round"/><rect x="18" y="18" width="24" height="8" rx="3" fill="#ffb43a" stroke="#6b3d1d" stroke-width="3"/><rect x="15" y="26" width="30" height="24" rx="8" fill="#ffe26a" stroke="#6b3d1d" stroke-width="3.4"/><path d="M30 31Q37 38 30 45Q23 38 30 31Z" fill="#ff7f2a" stroke="#a84312" stroke-width="2"/><rect x="20" y="50" width="20" height="6" rx="3" fill="#ffb43a" stroke="#6b3d1d" stroke-width="3"/></svg>';

  function build24({board,host,level,random}){
    const CARD_ART=['bud','berry','mushroom','sun','cactus'];
    const puzzle=twentyFour(level,random);
    const initial=puzzle.numbers.map((n,i)=>({v:rat(n,1),e:String(n),art:CARD_ART[i%CARD_ART.length]}));
    const clone=cards=>cards.map(c=>({v:c.v.slice(),e:c.e,art:c.art}));
    const integerOnly=puzzle.integerOnly;
    let cards=clone(initial), pick=-1, op='', history=[], hintPair=[], hintOp='';
    const reset=()=>{cards=clone(initial);pick=-1;op='';history=[];hintPair=[];hintOp='';};
    const clearHint=()=>{hintPair=[];hintOp='';};
    function view(){
      board.innerHTML='<div class="ar-24">'+
        '<div class="ar-24-goal"><i class="ar-24-medal">'+ic('star')+'</i><span><small>凑出</small><b>24</b></span></div>'+
        '<div class="ar-24-cards">'+cards.map((c,i)=>{
          const merged=c.e!==String(c.v[0])||c.v[1]!==1;
          return '<button type="button" class="ar-24-card '+(pick===i?'is-pick':'')+' '+(hintPair.includes(i)?'is-hint':'')+'" data-ar="card'+i+'" aria-pressed="'+(pick===i)+'" aria-label="第 '+(i+1)+' 张牌，'+show(c.v)+'">'+
            '<span class="ar-card-art" aria-hidden="true">'+window.GardenArt.svg(c.art)+'</span>'+
            '<b>'+show(c.v)+'</b>'+(merged?'<small>'+pretty(c.e)+'</small>':'')+'</button>';
        }).join('')+'</div>'+
        '<div class="ar-24-ops">'+OPS.map((s,i)=>'<button type="button" class="ar-op ar-op-'+i+' '+(op===s?'is-on':'')+' '+(hintOp===s?'is-hint':'')+'" data-ar="op'+i+'" '+(pick<0?'disabled':'')+' aria-label="运算符 '+s+'">'+s+'</button>').join('')+'</div>'+
        '<span class="ar-mascot" aria-hidden="true">'+window.GardenArt.svg('bud')+'</span>'+
        '</div>';
      const one=cards.length===1;
      return {
        counter:one?'算出 24 了吗？':'还剩 '+cards.length+' 张牌',
        rule:'四张牌都要用，每张只能用一次。用 ＋ − × ÷ 把结果算成 24。'+(integerOnly?'<br>这一关先只用整数结果，不出现分数。':''),
        tip:one?'点「检查 24 点」看看最后的结果。':pick<0?'先点一张牌，再点运算符，最后点另一张牌合成。':'已选 '+show(cards[pick].v)+'。点运算符，再点另一张牌。',
        tools:'<div class="ar-mini"><button type="button" class="ar-btn" data-ar="hint">'+ic('bulb')+'提示</button>'+
          '<button type="button" class="ar-btn" data-ar="undo" '+(history.length?'':'disabled')+'>'+undoMark+'撤销</button>'+
          '<button type="button" class="ar-btn" data-ar="reset" '+(pick>=0||op||history.length?'':'disabled')+'>'+ic('reset')+'重置</button></div>',
        submit:'<button type="button" class="ar-btn is-big" data-ar="check" '+(one?'':'disabled')+'>'+ic('check')+'检查 24 点</button>'
      };
    }
    function select(key){
      if(key.startsWith('card')){
        const i=+key.slice(4);
        if(pick<0){pick=i;op='';hintPair=[];hintOp='';return;}
        if(pick===i){pick=-1;op='';return;}
        if(!op){pick=i;return;}
        const a=cards[pick], b=cards[i];
        const v=combine(a.v,b.v,op);
        if(!v){host.setNote('0 不能做除数。换一对牌或换一种算法试试。');pick=i;op='';return;}
        if(integerOnly&&(v[1]!==1||v[0]<=0)){
          host.setNote(v[1]!==1?'这一关先只用整数，'+show(a.v)+' '+op+' '+show(b.v)+' 会得到分数 '+show(v)+'。换一对牌试试。':'这一关先只用正数结果，'+show(a.v)+' '+op+' '+show(b.v)+' 得到 '+show(v)+'。换一对牌试试。');
          pick=i;op='';return;
        }
        history.push(clone(cards));
        const merged={v,e:'('+a.e+op+b.e+')',art:a.art};
        cards=cards.filter((_,k)=>k!==pick&&k!==i);
        cards.splice(Math.min(pick,i),0,merged);
        pick=-1;op='';clearHint();
      } else if(key.startsWith('op')){
        if(pick<0) return;
        op=OPS[+key.slice(2)];
        hintPair=[];hintOp='';
      }
    }
    function undo(){const last=history.pop();if(last){cards=last;pick=-1;op='';}clearHint();}
    function hint(depth){
      if(cards.length===1)
        return cards[0].v[0]===24&&cards[0].v[1]===1?'已经是 24 了，点「检查 24 点」吧。':'只剩一张牌了，现在的结果是 '+show(cards[0].v)+'，不是 24。撤销一步重新组合吧。';
      const step=firstStep24(cards,integerOnly);
      if(!step) return '按现在这几张牌已经凑不出 24 了，撤销一步换一种算法吧。';
      if(depth===1)return '先看看能不能凑成 3 × 8 或 4 × 6，也可以用加减法接近 24。再点提示看一对牌。';
      if(depth===2){
        hintPair=[step.i,step.j];
        return '先想想这两张牌能合成什么数。再点提示可以看到运算符。';
      }
      hintPair=[step.i,step.j];hintOp=step.op;pick=step.i;op=step.op;
      return '先把 '+show(cards[step.i].v)+' 和 '+show(cards[step.j].v)+' 用 '+step.op+' 合成 '+show(step.res)+'。已经帮你选好了，点另一张牌试试。';
    }
    function check(){
      if(cards.length!==1) return;
      const c=cards[0];
      if(c.v[0]===24&&c.v[1]===1) host.pass('算对啦！'+pretty(c.e)+' = 24。');
      else host.miss('现在的结果是 '+show(c.v)+'，还不是 24。点撤销退回一步，或换一种算法。');
    }
    return {view,reset,select,undo,hint,check,clearHint};
  }

  function buildNonogram({board,host,level,random,options}){
    const pic=window.GardenPark.pictures[options.picture];
    const p=pic?{...pic,...cluesOf(pic.solution,pic.n)}:nonogramPuzzle(level,random);
    const {n,rows,cols,solution}=p;
    let state=new Array(n*n).fill(-1), history=[], hintCell=-1, hintLine=null;
    const reset=()=>{state=new Array(n*n).fill(-1);history=[];clearHint();};
    const clearHint=()=>{hintCell=-1;hintLine=null;};
    function view(){
      const clue=(list,cls,lit)=>'<div class="ar-clue '+cls+' '+(lit?'is-lit':'')+'">'+list.map(v=>'<b>'+v+'</b>').join('')+'</div>';
      const rowsHtml=seq(n).map(r=>{
        const cells=seq(n).map(c=>{
          const id=r*n+c, v=state[id];
          if(pic&&host.won)return '<span class="ar-nono-cell pk-painted" style="--paint:'+
            (window.GardenPark.colors[pic.paint[id]]||'#fff5ca')+';transition-delay:'+r*.04+'s"></span>';
          return '<button type="button" class="ar-nono-cell '+(v===1?'is-filled':'')+' '+(v===0?'is-cross':'')+' '+(hintCell===id?'is-hint':'')+'" data-ar="cell'+id+'" aria-label="第 '+(r+1)+' 行第 '+(c+1)+' 列，'+(v===1?'已涂色':v===0?'打叉':'空白')+'">'+
            (v===1?leafArt:v===0?'<i></i>':'')+'</button>';
        }).join('');
        return clue(rows[r],'ar-row',hintLine&&hintLine.type==='row'&&hintLine.index===r)+cells;
      }).join('');
      board.innerHTML='<div class="ar-nono-board">'+
        (options.free&&!pic&&!host.won?'<button class="ar-btn pk-pick" data-action="gallery">'+ic('book')+'图鉴</button>':'')+
        '<span class="ar-mascot ar-mascot-r" aria-hidden="true">'+window.GardenArt.svg('berry')+'</span>'+
        '<div class="ar-nono" style="--n:'+n+'">'+
        '<div class="ar-clue ar-corner"><b>'+n+'×'+n+'</b></div>'+
        cols.map((list,c)=>clue(list,'ar-col',hintLine&&hintLine.type==='col'&&hintLine.index===c)).join('')+rowsHtml+
        '</div></div>';
      return {
        counter:(pic?pic.name+' · ':'')+'已涂 '+state.filter(v=>v===1).length+' 格',
        rule:'每行左边的数字、每列上边的数字，表示连续涂色的格数。数字之间至少空一格。点格子循环切换：空白 → 涂色 → 打叉 → 空白。',
        tip:'打叉只是帮你记住“这里不涂”，不会影响检查。点「提示」看看哪一行或哪一列能先确定一格。',
        tools:'<div class="ar-mini"><button type="button" class="ar-btn" data-ar="hint">'+ic('bulb')+'提示</button>'+
          '<button type="button" class="ar-btn" data-ar="undo" '+(history.length?'':'disabled')+'>'+undoMark+'撤销</button>'+
          '<button type="button" class="ar-btn" data-ar="reset" '+(history.length?'':'disabled')+'>'+ic('reset')+'重置</button></div>',
        submit:'<button type="button" class="ar-btn is-big" data-ar="check">'+ic('check')+'检查图案</button>'
      };
    }
    function select(key){
      if(!key.startsWith('cell')) return;
      const i=+key.slice(4);
      history.push(state.slice());
      state[i]=state[i]===-1?1:state[i]===1?0:-1;
      clearHint();
    }
    function undo(){const last=history.pop();if(last)state=last;clearHint();}
    function hint(){
      const h=nonogramHint(p,state);
      if(h.cell!=null){hintCell=h.cell;hintLine=h.line;} else clearHint();
      return h.text;
    }
    function check(){
      let missing=0, extra=0;
      for(let i=0;i<n*n;i++){
        if(solution[i]===1&&state[i]!==1) missing++;
        else if(solution[i]===0&&state[i]===1) extra++;
      }
      if(!missing&&!extra) return host.pass(pic?'「'+pic.name+'」上色啦！点完成收入图鉴。':'图案完成啦！每一行、每一列的提示都对上了。',{picture:pic?.id});
      const bits=[];
      if(missing) bits.push('还有 '+missing+' 格该涂色却没涂');
      if(extra) bits.push('多涂了 '+extra+' 格');
      host.miss(bits.join('，')+'。对照行和列的数字提示再想想，打叉的格子不参与判定。');
    }
    return {view,reset,select,undo,hint,check,clearHint};
  }

  function buildPour({board,host,level,random}){
    const puzzle=pourPuzzle(level,random);
    const {caps,target,minSteps}=puzzle;
    let state=[0,0], steps=0, history=[], hintOp='';
    const reset=()=>{state=[0,0];steps=0;history=[];hintOp='';};
    const clearHint=()=>{hintOp='';};
    const label=op=>{
      switch(op){
        case 'fill0': return '装满 '+caps[0]+' 升杯';
        case 'fill1': return '装满 '+caps[1]+' 升杯';
        case 'empty0': return '倒空 '+caps[0]+' 升杯';
        case 'empty1': return '倒空 '+caps[1]+' 升杯';
        case 'pour01': return caps[0]+' 升杯 → '+caps[1]+' 升杯';
        case 'pour10': return caps[1]+' 升杯 → '+caps[0]+' 升杯';
      }
      return op;
    };
    const jug=i=>{
      const top=42, bottom=276, y=bottom-(state[i]/caps[i])*(bottom-top);
      let water='';
      if(state[i]>0){
        water='<g clip-path="url(#ar-jugclip-'+i+')">'+
          '<path d="M34 '+(y+5)+' Q50 '+(y-6)+' 66 '+(y+1)+' T98 '+(y+1)+' T130 '+(y+1)+' T156 '+(y+3)+' V284 H34 Z" fill="#48b8ea"/>'+
          '<path d="M34 '+(y+26)+' Q52 '+(y+17)+' 70 '+(y+24)+' T106 '+(y+24)+' T156 '+(y+25)+' V284 H34 Z" fill="#2ea2d8" opacity=".55"/>'+
          '<path d="M36 '+(y+4)+' Q50 '+(y-5)+' 66 '+(y+2)+' T98 '+(y+2)+' T130 '+(y+2)+' T154 '+(y+4)+'" fill="none" stroke="#d3f5ff" stroke-width="5" stroke-linecap="round"/>'+
          '<circle cx="66" cy="'+(y+52)+'" r="6" fill="#8fe0fa" opacity=".75"/><circle cx="104" cy="'+(y+86)+'" r="4" fill="#8fe0fa" opacity=".7"/><circle cx="84" cy="'+(y+124)+'" r="5" fill="#8fe0fa" opacity=".6"/>'+
        '</g>';
      }
      const glass='M28 30 L154 30 L142 66 L136 268 Q134 290 108 290 H66 Q40 290 38 268 L32 66 Z';
      const clip='M40 42 L142 42 L136 68 L130 264 Q129 278 112 278 H70 Q53 278 52 264 L46 68 Z';
      return '<svg class="ar-jug-svg" viewBox="0 0 190 300" aria-hidden="true">'+
        '<defs><clipPath id="ar-jugclip-'+i+'"><path d="'+clip+'"/></clipPath></defs>'+
        '<path d="M146 78 Q188 84 188 130 Q188 178 140 182" fill="none" stroke="#6b4527" stroke-width="16" stroke-linecap="round"/>'+
        '<path d="M146 78 Q188 84 188 130 Q188 178 140 182" fill="none" stroke="#d7f2fa" stroke-width="7" stroke-linecap="round"/>'+
        '<path d="'+glass+'" fill="#eefbff" fill-opacity=".62" stroke="#5a4a35" stroke-width="6" stroke-linejoin="round"/>'+
        water+
        '<path d="'+glass+'" fill="none" stroke="#5a4a35" stroke-width="6" stroke-linejoin="round"/>'+
        '<rect x="22" y="14" width="138" height="20" rx="10" fill="#fff9e2" stroke="#5a4a35" stroke-width="5"/>'+
        '<path d="M42 40 Q62 54 60 78" fill="none" stroke="#ffffff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/>'+
        '<path d="M48 92 L51 244" fill="none" stroke="#ffffff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>'+
      '</svg>';
    };
    function view(){
      board.innerHTML='<div class="ar-pour">'+
        '<div class="ar-pour-goal">'+ic('drop')+'<span>量出</span><b>'+target+'</b><span>升水</span></div>'+
        '<div class="ar-jugs">'+[0,1].map(i=>'<div class="ar-jug"><div class="ar-jug-glass" aria-label="'+caps[i]+' 升杯里有 '+state[i]+' 升水">'+jug(i)+
          '<span class="ar-jug-amount"><b>'+state[i]+'</b><small>/ '+caps[i]+' 升</small></span></div><strong>'+caps[i]+' 升杯</strong></div>').join('')+'</div>'+
        '</div>';
      const ops=POUR_OPS.map(op=>{
        const next=pourNext(state,op,caps);
        const same=(next[0]===state[0]&&next[1]===state[1])||host.won;
        return '<button type="button" class="ar-btn ar-op-pour '+(hintOp===op?'is-hint':'')+'" data-ar="op:'+op+'" '+(same?'disabled':'')+'>'+label(op)+'</button>';
      }).join('');
      return {
        counter:'已操作 '+steps+' 次 · 最少 '+minSteps+' 次',
        rule:'两只杯子没有刻度。可以把杯子装满、倒空，或把一只杯子的水倒进另一只，直到倒空或倒满。量出正好 '+target+' 升水。',
        tip:'点按钮操作两只杯子。量到目标后会自动判定，也可以撤销重来。',
        tools:'<div class="ar-op-grid">'+ops+'</div><div class="ar-mini">'+
          '<button type="button" class="ar-btn" data-ar="hint">'+ic('bulb')+'提示</button>'+
          '<button type="button" class="ar-btn" data-ar="undo" '+(history.length?'':'disabled')+'>'+undoMark+'撤销</button>'+
          '<button type="button" class="ar-btn" data-ar="reset" '+(steps?'':'disabled')+'>'+ic('reset')+'重置</button></div>',
        submit:''
      };
    }
    function select(key){
      if(!key.startsWith('op:')) return;
      const op=key.slice(3);
      const next=pourNext(state,op,caps);
      if(next[0]===state[0]&&next[1]===state[1]) return;
      history.push({state:state.slice(),steps});
      state=next;steps++;clearHint();
      if(state[0]===target||state[1]===target){
        const extra=steps>minSteps?'比最少次数多 '+(steps-minSteps)+' 次。':'正好是最少次数！';
        let cups=[0,0];
        const review=puzzle.path.map(op=>{
          cups=pourNext(cups,op,caps);
          return label(op)+'　<b>'+cups.join(' / ')+' 升</b>';
        });
        host.pass('量出 '+target+' 升水了！'+extra,{record:'pour-'+caps.join('-')+'-'+target,
          cost:steps,min:minSteps,unit:'步',review});
      }
    }
    function undo(){const last=history.pop();if(last){state=last.state;steps=last.steps;}clearHint();}
    function hint(depth){
      const solved=pourSolve(caps,state,target);
      if(!solved||!solved.path.length) return '已经量到目标了。';
      if(depth===1)return '倒水时，小杯还差多少才满？想想大杯能剩下多少。再点一次看下一步。';
      hintOp=solved.path[0];
      return '下一步：'+label(hintOp)+'。照这样做还需要 '+solved.steps+' 步。';
    }
    function check(){}
    return {view,reset,select,undo,hint,check,clearHint};
  }

  function buildMirror({board,host,level,random}){
    const p=mirrorPuzzle(level,random);
    const {n,axis,colors,solution,given}=p;
    let fill=solution.map((c,i)=>given[i]?c:-1), ink=0, history=[], hintCell=-1;
    const reset=()=>{fill=solution.map((c,i)=>given[i]?c:-1);ink=0;history=[];hintCell=-1;};
    const clearHint=()=>{hintCell=-1;};
    function view(){
      const cells=seq(n*n).map(i=>{
        const r=Math.floor(i/n), c=i%n, v=fill[i], locked=given[i];
        return '<button type="button" class="ar-mirror-cell '+(locked?'is-given':'')+' '+(v>=0?'has-ink':'')+' '+(hintCell===i?'is-hint':'')+'" data-ar="cell'+i+'" '+(locked?'disabled':'')+' aria-label="第 '+(r+1)+' 行第 '+(c+1)+' 列，'+(locked?'已画好':v<0?'空白':'已涂'+PALETTE[v].name)+'">'+
          (v>=0?PALETTE[v].svg:'')+'</button>';
      }).join('');
      board.innerHTML='<div class="ar-mirror-wrap">'+
        '<div class="ar-mirror-stage"><div class="ar-mirror-board" style="--n:'+n+'">'+
        '<div class="ar-mirror-grid">'+cells+'</div><i class="ar-mirror-axis '+axis+'" aria-hidden="true"></i></div></div>'+
        '<div class="ar-mirror-palette">'+seq(colors).map(k=>'<button type="button" class="ar-paint '+(ink===k?'is-on':'')+'" style="--paint:'+PALETTE[k].fill+'" data-ar="ink'+k+'" aria-pressed="'+(ink===k)+'">'+PALETTE[k].svg+'<span>'+PALETTE[k].name+'</span></button>').join('')+'</div></div>';
      let need=0, done=0;
      for(let i=0;i<n*n;i++) if(!given[i]&&solution[i]>=0){need++;if(fill[i]===solution[i])done++;}
      return {
        counter:'还差 '+(need-done)+' 格',
        rule:'沿中间'+(axis==='v'?'竖直的虚线':'水平的虚线')+'对折，两边的图案要完全重合。点一种颜料，再点空格；再点一次可以擦掉。',
        tip:'已经画好的格子右上角有小圆点，不能修改。看看空格在对称轴另一边的位置是什么，照着涂上相同的颜料。',
        tools:'<div class="ar-mini"><button type="button" class="ar-btn" data-ar="hint">'+ic('bulb')+'提示</button>'+
          '<button type="button" class="ar-btn" data-ar="undo" '+(history.length?'':'disabled')+'>'+undoMark+'撤销</button>'+
          '<button type="button" class="ar-btn" data-ar="reset" '+(history.length?'':'disabled')+'>'+ic('reset')+'重置</button></div>',
        submit:'<button type="button" class="ar-btn is-big" data-ar="check" '+(history.length?'':'disabled')+'>'+ic('check')+'检查图案</button>'
      };
    }
    function select(key){
      if(key.startsWith('ink')){ink=+key.slice(3);hintCell=-1;return;}
      if(!key.startsWith('cell')) return;
      const i=+key.slice(4);
      if(given[i]) return;
      history.push(fill.slice());
      fill[i]=fill[i]===ink?-1:ink;
      hintCell=-1;
    }
    function undo(){const last=history.pop();if(last)fill=last;hintCell=-1;}
    function hint(){
      const h=mirrorHint(p,fill);
      hintCell=h.cell;
      if(h.ink!=null) ink=h.ink;
      return h.text;
    }
    function check(){
      let wrong=0;
      for(let i=0;i<n*n;i++) if(fill[i]!==solution[i]) wrong++;
      if(!wrong) return host.pass('补全啦！沿'+(axis==='v'?'竖线':'横线')+'对折，两边的格子和颜色完全重合。');
      host.miss('还有 '+wrong+' 格不对。位置和颜色都要和对称的另一半一样；不属于图案的空白格不要涂。');
    }
    return {view,reset,select,undo,hint,check,clearHint};
  }

  function buildBridge({board,host,level,random}){
    const puzzle=bridgePuzzle(level,random);
    const {times,minTime}=puzzle;
    const names=['芽芽','莓莓','魔法菇','太阳花','拳拳掌'];
    const arts=['bud','berry','mushroom','sun','cactus'];
    const all=(1<<times.length)-1;
    let mask=0, side=0, elapsed=0, selected=[], history=[], hintMovers=[];
    const reset=()=>{mask=0;side=0;elapsed=0;selected=[];history=[];hintMovers=[];};
    const clearHint=()=>{hintMovers=[];};
    const person=(i,active)=>{
      const chosen=selected.includes(i);
      return '<button type="button" class="ar-person '+(chosen?'is-picked':'')+' '+(hintMovers.includes(i)?'is-hint':'')+'" data-ar="person'+i+'" '+(active?'':'disabled')+' aria-pressed="'+chosen+'" aria-label="'+names[i]+'，'+times[i]+' 分钟'+(chosen?'，已选':'')+'">'+
        '<span class="ar-who">'+window.GardenArt.svg(arts[i])+'</span><b>'+names[i]+'</b><em>'+times[i]+' 分</em></button>';
    };
    function view(){
      const left=seq(times.length).filter(i=>!(mask>>i&1)).map(i=>person(i,side===0)).join('');
      const right=seq(times.length).filter(i=>(mask>>i&1)).map(i=>person(i,side===1)).join('');
      board.innerHTML='<div class="ar-bridge-scene">'+
        '<div class="ar-bank ar-bank-l"><span class="ar-bank-name">'+ic('flag')+'出发岸</span><div class="ar-people">'+left+'</div></div>'+
        '<div class="ar-span"><div class="ar-lamp '+(side?'is-right':'is-left')+'">'+lampArt+'</div></div>'+
        '<div class="ar-bank ar-bank-r"><span class="ar-bank-name">'+ic('star')+'对岸</span><div class="ar-people">'+right+'</div></div></div>';
      const picked=selected.map(i=>names[i]).join('、');
      return {
        counter:'已用 '+elapsed+' 分钟 · 最少 '+minTime+' 分钟',
        rule:'每次最多两位一起过桥，要有提灯的人带着走。过桥用时按较慢的那位算，提灯的人要把灯带回来接人。让所有人都到对岸，用时越短越好。',
        tip:selected.length?'已选：'+picked+'。点「'+(side===0?'提灯过桥 →':'提灯返回 ←')+'」让它们移动。':'提灯在'+(side===0?'出发岸':'对岸')+'。点选 1 到 2 位，再点「'+(side===0?'提灯过桥 →':'提灯返回 ←')+'」。',
        tools:'<div class="ar-mini"><button type="button" class="ar-btn" data-ar="hint">'+ic('bulb')+'提示</button>'+
          '<button type="button" class="ar-btn" data-ar="undo" '+(history.length?'':'disabled')+'>'+undoMark+'撤销</button>'+
          '<button type="button" class="ar-btn" data-ar="reset" '+(history.length?'':'disabled')+'>'+ic('reset')+'重置</button></div>',
        submit:'<button type="button" class="ar-btn is-big" data-ar="cross" '+(selected.length?'':'disabled')+'>'+(side===0?'提灯过桥 →':'提灯返回 ←')+'</button>'
      };
    }
    function select(key){
      if(key.startsWith('person')){
        const i=+key.slice(6);
        if(((mask>>i)&1)!==side) return;
        const at=selected.indexOf(i);
        if(at>=0) selected.splice(at,1);
        else {selected.push(i);if(selected.length>2)selected.shift();}
        hintMovers=[];
      } else if(key==='cross'){
        if(!selected.length) return;
        const movers=selected.slice();
        const bits=movers.reduce((b,i)=>b|(1<<i),0);
        const cost=Math.max(...movers.map(i=>times[i]));
        history.push({mask,side,elapsed,selected:selected.slice()});
        mask=side===0 ? mask|bits : mask&~bits;
        side=1-side;elapsed+=cost;selected=[];hintMovers=[];
        if(mask===all&&side===1){
          const extra=elapsed===minTime?'正好是最短时间！':'还能节省 '+(elapsed-minTime)+' 分钟。';
          let total=0;
          const review=puzzle.steps.map(s=>{
            total+=s.cost;
            return s.movers.map(i=>names[i]).join('、')+(s.toFar?'过桥':'返回')+' +'+s.cost+'　<b>共 '+total+' 分</b>';
          });
          host.pass('全部过桥啦！'+extra,{record:'bridge-'+times.join('-'),cost:elapsed,min:minTime,unit:'分',review});
        }
      }
    }
    function undo(){
      const last=history.pop();
      if(last){mask=last.mask;side=last.side;elapsed=last.elapsed;selected=last.selected;}
      hintMovers=[];
    }
    function hint(depth){
      const solved=bridgeSolve(times,mask,side);
      if(!solved||!solved.steps.length) return '所有人都到对岸了。';
      const step=solved.steps[0];
      if(depth===1)return side?'送灯也要花时间。谁回来，能给下一轮留出更多时间？':'两位一起走只算较慢的一位。想想让谁同行更省时。';
      if(depth===2){hintMovers=step.movers.slice();return '试试亮起的伙伴。再点一次提示可帮你选好。';}
      hintMovers=step.movers.slice();selected=step.movers.slice();
      const who=step.movers.map(i=>names[i]+'（'+times[i]+' 分）').join('、');
      const dir=step.toFar?'过桥':'提灯返回';
      return '下一步：'+who+(step.movers.length===2?' 一起 ':' ')+dir+'，用 '+step.cost+' 分钟。已经帮你选好了，点「'+(step.toFar?'提灯过桥 →':'提灯返回 ←')+'」。';
    }
    function check(){}
    return {view,reset,select,undo,hint,check,clearHint};
  }

  function mount(root, options){
    const {kind,chapter,stage,seed,onWin,onMiss,sound=()=>{}} = options;
    const level=chapter===9 ? stage : chapter<2 ? 0 : chapter<6 ? 1 : 2;
    let tick=(Math.imul(seed|0,0x9e3779b1)^(chapter*317+stage*577+1957))>>>0;
    const random=n=>{tick=(Math.imul(tick,1664525)+1013904223)>>>0;return Math.floor(n*tick/4294967296);};
    const [title,titleIcon]=TITLES[kind];
    root.innerHTML='<div class="ar-game ar-'+kind+'"><div class="ar-play"></div>'+
      '<div class="ar-note"><div class="ar-head"><strong><span class="ar-title-ic">'+ic(titleIcon)+'</span>'+title+'</strong><span class="ar-count"></span></div>'+
      '<div class="ar-rule"></div><div class="ar-info" role="status"></div>'+
      '<div class="ar-tools"></div><div class="ar-submit"></div></div></div>';
    const get=s=>root.querySelector('.ar-game '+s);
    const board=get('.ar-play');
    let note='', won=false, sent=false, guide=false, game,detail={},reviewing=false,reviewed=false,depth=0;
    function paint(){
      const ui=game.view();
      get('.ar-count').textContent=won?'闯关成功':ui.counter;
      get('.ar-rule').innerHTML=won&&detail.record?
        '本局 '+detail.cost+detail.unit+' · 最优 '+detail.min+detail.unit+' · 最佳 '+detail.best+detail.unit:ui.rule;
      get('.ar-info').innerHTML=note||ui.tip;
      get('.ar-info').classList.toggle('ar-helping',guide||won);
      if(won){
        get('.ar-tools').innerHTML=detail.review?
          (reviewing?'<div class="pk-review">'+detail.review.map((s,i)=>'<div>'+(i+1)+'. '+s+'</div>').join('')+'</div>':'')+
          '<div class="ar-mini"><button class="ar-btn" data-ar="review">'+(reviewing?'收起复盘':'最优复盘')+'</button>'+
          '<button class="ar-btn" data-ar="retry">原题再试</button><button class="ar-btn" data-ar="undo">撤销</button></div>':'';
        get('.ar-submit').innerHTML='<button type="button" class="ar-btn is-big" data-ar="done">'+ic('check')+'完成</button>';
      }else{
        get('.ar-tools').innerHTML=ui.tools||'';
        get('.ar-submit').innerHTML=ui.submit||'';
      }
      board.inert=won;
    }
    const host={
      setNote(text){note=text;},
      pass(text,result={}){
        won=true;note=text;detail=result;reviewing=false;
        if(detail.record){
          detail.bonus=detail.cost===detail.min;
          detail.goal='用最优方案完成可得三星！';
          detail.best=Math.min(options.park?.best[detail.record]??Infinity,detail.cost);
          options.onBest?.(detail.record,detail.best);
        }
        sound('win');paint();
      },
      miss(text){note=text;sound('ouch');paint();onMiss();},
      paint,sound,
      get won(){return won;}
    };
    const builders={twentyfour:build24,nonogram:buildNonogram,pour:buildPour,mirror:buildMirror,bridge:buildBridge};
    game=builders[kind]({board,host,level,random,options});
    const act=key=>{
      if(won){
        if(key==='done'&&!sent){sent=true;onWin(detail);}
        else if(detail.review&&key==='review'){reviewing=!reviewing;reviewed=true;paint();}
        else if(detail.review&&(key==='retry'||key==='undo')){
          if(reviewed)options.onHint?.();
          won=reviewing=guide=false;note='';depth=0;detail={};
          if(key==='retry')game.reset();else game.undo();
          paint();
        }
        return;
      }
      note='';
      guide=key==='hint';
      depth=guide?depth+1:0;
      if(key==='check') return game.check();
      if(key==='reset') game.reset();
      else if(key==='undo') game.undo();
      else if(key==='hint') note=game.hint(depth);
      else {
        if(key!=='hint'&&game.clearHint) game.clearHint();
        game.select(key);
      }
      if(won) return;
      sound(guide||key==='reset'||key==='undo'?'tap':'plant');
      paint();
    };
    root.onclick=e=>{
      const b=e.target.closest('[data-ar]');
      if(!b||b.disabled||!root.contains(b)) return;
      act(b.dataset.ar);
    };
    paint();
  }

  const api={mount,twentyFour,solve24,firstStep24,OPS,nonogramPuzzle,nonogramHint,propagate,cluesOf,lineOptions,
    pourPuzzle,pourSolve,pourNext,POUR_OPS,
    mirrorPuzzle,mirrorHint,mirrorIndex,PALETTE,
    bridgePuzzle,bridgeSolve};
  window.GardenArcade=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})();
