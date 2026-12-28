// Castle construction. All positions are flat integers, so undo can copy a small array.
(() => {
  'use strict';
  const range=n=>Array.from({length:n},(_,i)=>i);
  const grid=range(16);
  const row=i=>Math.floor(i/4),col=i=>i%4;
  const where=i=>'第'+(row(i)+1)+'行第'+(col(i)+1)+'列';
  const button=(id,title,css,html,off=false)=>'<button type="button" data-b6="'+id+'" aria-label="'+title+'" class="'+css+'"'+(off?' disabled':'')+'>'+html+'</button>';
  const symbol=(box,paths)=>'<svg viewBox="0 0 '+box+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">'+paths+'</svg>';
  const mark='<span class="b6-dot"></span>';
  const colors=['红','蓝','黄','绿'];
  const check='<span class="b6-check">'+gIcon('check')+'</span>';
  const stone=(k,dot=false)=>'<span class="b6-block b6-c'+k+'">'+(dot?mark:'')+'</span>';

  // Hints preserve the greatest possible number of the player's existing placements.
  function suggest(answers,state,selected){
    const cost=a=>state.reduce((s,v,j)=>s+Number(v!==-1&&a[j]!==v),0);
    const answer=answers.reduce((a,b)=>cost(a)<=cost(b)?a:b);
    const off=state.findIndex((v,i)=>v!==-1&&v!==answer[i]);
    const next=selected<0?state.indexOf(-1):selected;
    return {off,next,goal:answer[next]};
  }

  function foundation(v){
    const maps=['AABBACBBACCCDDDD','AABBAABBCDDDCCCD','AAABACCBDCCBDDDB','ABBBAABCADCCDDDC'];
    const layout=maps[v%maps.length];
    const pieces=range(4).map(j=>{
      const ids=grid.filter(i=>layout[i]==='ABCD'[(j+v+1)%4]).map(i=>{
        for(let t=0;t<Math.floor(v/4)%4;t++)i=4*col(i)+3-row(i);
        return i;
      }).sort((a,b)=>a-b);
      const minCol=Math.min(...ids.map(col));
      const offsets=ids.map(i=>[col(i)-col(ids[0]),row(i)-row(ids[0])]);
      const cells=grid.map(i=>{
        if(offsets.some(([dx,dy])=>col(i)+dx<0||col(i)+dx>3||row(i)+dy>3))return null;
        return offsets.map(([dx,dy])=>i+4*dy+dx);
      });
      const sketch='<span class="b6-preview" style="--bw:'+(Math.max(...ids.map(col))-minCol+1)+';--bh:'+(row(ids.at(-1))-row(ids[0])+1)+'">'+
        ids.map((i,k)=>'<span style="grid-area:'+(1+row(i)-row(ids[0]))+'/'+(1+col(i)-minCol)+'">'+stone(j,!k)+'</span>').join('')+'</span>';
      return {cells,sketch};
    });
    const answers=[];
    function fill(start,mask){
      if(start.length===4){answers.push(start);return;}
      pieces[start.length].cells.forEach((cells,i)=>{
        if(!cells)return;
        const bits=cells.reduce((s,k)=>s|(1<<k),0);
        if(!(mask&bits))fill([...start,i],mask|bits);
      });
    }
    fill([],0);
    const owner=(s,i)=>s.findIndex((n,j)=>n>=0&&pieces[j].cells[n].includes(i));
    const color=i=>colors[i]+'色彩砖';
    return {
      start:Array(4).fill(-1),title:'地基拼好了，城堡可以开工啦！',
      draw(s,held){
        const board=grid.map(i=>{
          const j=owner(s,i);
          return button('g'+i,where(i)+(j<0?'，空格':'，取回'+color(j)),'b6-slab',j<0?'':stone(j));
        }).join('');
        const tray=pieces.map((p,j)=>button('p'+j,color(j),'b6-box'+(held===j?' b6-pick':''),s[j]<0?p.sketch:check,s[j]>=0)).join('');
        return '<div class="b6-ground"><div class="b6-grid">'+board+'</div></div>'+
          '<div class="b6-cart">'+tray+'</div><span class="b6-count">'+(4-s.filter(k=>k<0).length)+' / 4</span>';
      },
      turn(s,key,i,held){
        if(key==='p')return {select:i,note:'白点要落在哪一格？选好后点地基。'};
        const j=owner(s,i);
        if(held===-1){
          if(j<0)return '先选右边的彩砖。点地基上的彩砖可取回。';
          s[j]=-1;return {note:'彩砖收回来了，换个位置试试。'};
        }
        const cells=pieces[held].cells[i];
        if(!cells)return '砖块伸出地基了！看看白点两边各有几格。';
        if(cells.some(k=>owner(s,k)>=0))return '两块彩砖不能重叠，换个空位试试。';
        s[held]=i;return {note:'点铺好的彩砖可以取回。',done:!s.includes(-1)};
      },
      hint(s,held){
        const {off,next,goal}=suggest(answers,s,held);
        if(off>=0)return held>=0?['p'+held,'再点一下选中的彩砖，先取消选择。']:['g'+s[off],'点发光处，取回'+color(off)+'。'];
        if(held<0)return ['p'+next,'试试先选'+color(next)+'。'];
        return ['g'+goal,'把白点对准'+where(goal)+'。'];
      }
    };
  }

  function bridges(v){
    const sets=[[[2,6],[3,4],[2,3,5]],[[3,6],[4,6],[2,2,4]],[[5,6],[2,5],[2,3,4]],[[3,5],[4,6],[2,4,5]]];
    const pairs=sets[v%sets.length],goals=pairs.map(a=>a.reduce((x,y)=>x+y));
    const values=range(7).map(j=>pairs.flat()[(3*j+v)%7]);
    const answers=[];
    function fit(path,left){
      if(path.length===values.length){answers.push(path);return;}
      const size=values[path.length];
      left.forEach((n,i)=>{if(n>=size)fit([...path,i],left.map((x,k)=>k===i?x-size:x));});
    }
    fit([],goals);
    const heroes=['bud','berry','sun'].map(key=>GardenArt.svg(key));
    const lengths=(s,i)=>values.reduce((a,n,j)=>a+(s[j]===i?n:0),0);
    const names=['上','中','下'];
    return {
      start:values.map(()=>-1),title:'三座桥都连到了对岸，伙伴们可以过河啦！',
      draw(s,held){
        const lanes=goals.map((goal,i)=>{
          const used=lengths(s,i);
          const planks=s.map((k,j)=>k===i?'<span class="b6-wood b6-c'+(j%4)+'" style="width:'+(values[j]/goal*100)+'%">'+values[j]+'</span>':'').join('');
          return button('r'+i,names[i]+'桥，需要'+goal+'，还差'+(goal-used),'b6-lane'+(used===goal?' b6-cross':''),
            '<span class="b6-traveler">'+heroes[i]+'</span><span class="b6-span" style="--gap:'+(100/goal)+'%">'+planks+'</span>'+
            '<span class="b6-sign">'+used+' / '+goal+'</span>');
        }).join('');
        const tray=values.map((k,i)=>button('p'+i,(s[i]<0?'':'从'+names[s[i]]+'桥取回')+'长'+k+'的木板','b6-wood b6-c'+(i%4)+(i===held?' b6-pick':'')+(s[i]>=0?' b6-used':''),s[i]<0?k:'<small>'+names[s[i]]+'桥</small>'+k)).join('');
        return '<div class="b6-stream"></div><div class="b6-river">'+lanes+'</div><div class="b6-pile">'+tray+'</div>';
      },
      turn(s,key,i,held){
        if(key==='p'&&s[i]>=0){s[i]=-1;return {note:'木板取回来了。换座桥试试。'};}
        if(key==='p')return {select:i,note:'选中了长 '+values[i]+' 的木板。哪座桥还放得下？'};
        const gap=goals[i]-lengths(s,i);
        if(held<0)return '这座桥还差 '+gap+' 格。先点下方的木板。';
        if(gap<values[held])return '还差 '+gap+' 格，木板有点长，换一块吧。';
        s[held]=i;
        const ok=answers.some(a=>a.every((n,j)=>s[j]===-1||s[j]===n));
        return {note:!ok?'剩下的木板拼不齐，试试撤销。':gap===values[held]?'这座桥架好啦！看看下一座。':'还差 '+(gap-values[held])+' 格，接着铺吧！',done:!s.includes(-1)};
      },
      hint(s,held){
        const {off,next,goal}=suggest(answers,s,held);
        if(off>=0)return ['p'+off,'点发光的木板，把它取回来。'];
        if(held<0)return ['p'+next,'试试长 '+values[next]+' 的木板。'];
        return ['r'+goal,'把它铺在'+names[goal]+'面这座桥上。'];
      }
    };
  }

  const roof=symbol('300 100','<g stroke="#653929" stroke-width="6"><path d="M149 63V9" fill="none"/><path d="M150 11Q185 0 212 17Q195 20 184 35L150 35Z" fill="#f46451"/><circle cx="149" cy="8" r="6" fill="#ffd349"/><path d="M6 46H54V67H87V46H131V67H169V46H213V67H246V46H294V93H6Z" fill="#fff0ad"/><rect x="4" y="81" width="292" height="16" rx="7" fill="#f49e4b"/></g>');
  function towers(v){
    const target=grid.map(i=>((i*7+Math.floor(i/3)*5+v*3)%11<2?0:((i+row(i)+v)%3===1?2:1)));
    const start=target.map((n,i)=>(n+([0,1,2,0,1,0,2][(i*3+v)%7]))%3);
    const reflect=i=>4*row(i)+3-col(i);
    const labels=['空格','石砖','彩窗'];
    const tile=n=>'<span class="b6-tile b6-t'+n+'">'+(n===2?'<span></span>':'')+'</span>';
    return {
      start,title:'两座塔左右对称，城堡的守卫就位啦！',
      draw(s){
        const tower=editable=>'<div class="b6-tower">'+roof+'<div class="b6-grid">'+
          grid.map(i=>editable?button('g'+i,where(i)+labels[s[i]],'b6-stone',tile(s[i])):tile(target[reflect(i)])).join('')+'</div></div>';
        return tower(false)+'<span class="b6-axis"></span>'+tower(true);
      },
      turn(s,key,i){
        s[i]=(s[i]+1)%3;
        return {note:'沿着金色虚线对折，从靠近中间的格子开始比。',done:s.every((n,j)=>target[j]===n)};
      },
      hint(s){
        const i=s.findIndex((n,j)=>n!==target[j]);
        return ['g'+i,'看左塔'+where(reflect(i))+'，把发光处换成'+labels[target[i]]+'。'];
      }
    };
  }

  // Reverse breadth-first search. A tap toggles itself and orthogonal neighbours,
  // so following the stored predecessor always shortens the solution by one.
  const toggles=grid.map(i=>grid.reduce((mask,j)=>mask|(Math.abs(col(i)-col(j))+Math.abs(row(i)-row(j))<=1?1<<j:0),0));
  let steps,starts;
  function windows(v){
    if(!steps){
      steps=new Map([[0,-1]]);
      starts=[];
      const queue=[[0,0]];
      for(let k=0;k<queue.length;k++){
        const [state,d]=queue[k];
        if(d>=4&&d<=6)starts.push(state);
        toggles.forEach((mask,i)=>{
          const next=state^mask;
          if(steps.has(next))return;
          queue.push([next,d+1]);steps.set(next,i);
        });
      }
    }
    const jewel=symbol('100 100','<path d="M50 3L66 34 97 50 66 66 50 97 34 66 3 50 34 34Z" stroke-width="4" stroke="currentColor" fill="currentColor"/><path d="M50 26L57 43 75 50 57 57 50 75 43 57 25 50 43 43Z" fill="#fff" opacity=".6"/>');
    return {
      start:[starts[(v*373+159)%starts.length]],title:'星光照进大厅，王国的晚宴可以开始啦！',
      draw(s){
        const pane=grid.map(i=>{
          const off=s[0]&(1<<i);
          return button('g'+i,where(i)+(off?'，熄灭':'，点亮'),'b6-glass'+(off?'':' b6-lit'),jewel);
        }).join('');
        return '<div class="b6-moon"></div><div class="b6-window"><div class="b6-grid">'+pane+'</div></div>';
      },
      turn(s,key,i){
        s[0]^=toggles[i];
        const count=grid.filter(j=>s[0]&(1<<j)).length;
        return {note:'还有 '+count+' 格没亮。相同的格子点两次会回到原样。',done:!s[0]};
      },
      hint(s){
        const i=steps.get(s[0]);
        return ['g'+i,'点'+where(i)+'，看看哪些相邻的窗格会改变。'];
      }
    };
  }

  window.Harbor ||= {};
  window.Harbor.build=function(root,{win,say,sound,variant=0,tier=0}){
    const game=[foundation,bridges,towers,windows][tier](variant);
    const board=document.createElement('div'),history=[];
    board.className='b6-stage b6-v'+tier;
    root.replaceChildren(board);
    let state=game.start.slice(),held=-1,done=false;
    const draw=()=>{board.innerHTML=game.draw(state,held);};
    board.onclick=e=>{
      const b=e.target.closest('[data-b6]');
      if(!b||done||b.disabled)return;
      const id=b.dataset.b6,before=state.slice();
      const move=game.turn(state,id[0],+id.slice(1),held);
      if(typeof move==='string'){say(move);sound('ouch');return;}
      if(move.select!=null){
        held=held===move.select?-1:move.select;
        say(held<0?'已取消选择。':move.note);sound('tap');
      }else{
        history.push(before);held=-1;
        if(!move.done)say(move.note);
        sound('plant');
      }
      draw();
      if(move.done){done=true;board.classList.add('b6-done');win(game.title);}
    };
    draw();
    return {
      hint(){
        if(done)return;
        const [id,note]=game.hint(state,held);
        board.querySelector('.b6-tip')?.classList.remove('b6-tip');
        board.querySelector('[data-b6="'+id+'"]').classList.add('b6-tip');say(note);
      },
      undo(){
        if(done)return;
        held=-1;
        if(history.length){state=history.pop();say('退回了上一步。');}
        else say('还没有移动过，试试看。');
        draw();
      },
      reset(){
        if(done)return;
        state=game.start.slice();held=-1;history.length=0;draw();
      }
    };
  };
})();
