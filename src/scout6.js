// Forest mysteries. All clues and hints are derived from the same board.
(() => {
  'use strict';
  const range=n=>Array.from({length:n},(_,i)=>i);
  const distance=(a,b,w)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w));
  const icon=name=>'<span class="s6-icon">'+gIcon(name)+'</span>';
  const art=name=>GardenArt.svg(name);
  const svg=(view,body)=>`<svg viewBox="0 0 ${view}" aria-hidden="true" stroke="#63341e" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const letter=svg('60 54',`
    <rect x="3" y="9" width="54" height="36" rx="5" fill="#ffe898"/>
    <path d="M7 41L30 21 53 41" fill="#fff4c5" stroke="#e2a54c"/>
    <path d="M5 12L30 33 55 12" fill="#fffcdb"/>
    <circle cx="30" cy="30" r="9" fill="#ef5645"/><circle cx="27" cy="27" r="3" fill="#ffb3a1" stroke="none"/>`);
  const paw=svg('60 60',`
    <g stroke="none" fill="currentColor"><ellipse cx="10" cy="24" rx="6" ry="9" transform="rotate(-30 10 24)"/>
    <ellipse cx="22" cy="14" rx="6" ry="9"/><ellipse cx="38" cy="14" rx="6" ry="9"/>
    <ellipse cx="50" cy="24" rx="6" ry="9" transform="rotate(30 50 24)"/>
    <path d="M12 47Q12 35 26 26Q30 22 34 26Q48 35 48 47Q46 58 34 53Q30 50 26 53Q14 58 12 47"/></g>`);
  const key=svg('64 64',`
    <path d="M37 35L16 56 7 47 12 42 17 47 22 42 17 37 29 25A17 17 0 1 1 37 35Z" fill="#ffbf15"/>
    <circle cx="45" cy="20" r="7" fill="#fffad6"/><path d="M37 12L41 9" stroke="#fffa83"/>`);
  const button=(id,cls,label,content,extra='')=>
    `<button type="button" data-scout="${id}" class="${cls}" aria-label="${label}" ${extra}>${content}</button>`;
  const poster=t=>'<span class="s6-scroll">'+t+'</span>';
  const loc=(i,w)=>`第 ${1+Math.floor(i/w)} 行第 ${1+i%w} 列`;

  function house(red,windows){
    const pane=x=>`<circle cx="${x}" cy="66" r="10" fill="#a5f2ff"/><path d="M${x} 57v18m-9-9h18" stroke-width="2.5"/>`;
    return svg('156 116',`
      <path d="M52 111L62 67 39 43 45 34 78 53 110 24 117 40 94 76 102 111" fill="#ad6738"/>
      <path d="M12 49Q-2 30 26 22Q53 0 76 19Q93 -2 117 14Q150 13 142 40Q160 60 130 68H22Q-5 69 12 49Z" fill="#68b132" stroke="#407e2b"/>
      <path d="M15 38Q20 23 36 23M110 19Q127 18 132 26" stroke="#b3ed53" fill="none" stroke-width="6"/>
      <path d="M36 47H120V86H36Z" fill="#ffd680"/><path d="M38 49H118" stroke="#c87836" stroke-width="6"/>
      <path d="M22 47Q50 5 77 5Q107 5 134 47Q126 56 112 48Q99 57 90 48Q78 57 66 48Q52 57 42 48Q29 56 22 47Z" fill="${red?'#f15d3b':'#2285d5'}"/>
      <path d="M42 33Q65 8 87 14" stroke="${red?'#ffa97e':'#84d7ff'}" stroke-width="6" fill="none"/>
      ${windows===1?pane(78):pane(58)+pane(98)}
      <rect x="23" y="81" width="110" height="10" rx="4" fill="#eb963e"/>
      <path d="M26 100Q12 104 15 87Q27 87 28 97Q36 85 45 94Q38 109 26 100Z" fill="#8ed138" stroke="#41772e"/>`);
  }
  function cottages(v,mix){
    // A bit denotes one mismatch. There is a decoy matching EACH pair of letters.
    const red=!!(v&1),panes=(v>>1&1)+1,odd=!(v&4);
    const clues=[(red?'红':'蓝')+'色屋顶',panes+' 扇圆窗','门牌是'+(odd?'单':'双')+'数'];
    let next=[12+v%5*10,11+v%5*10];
    const homes=mix([0,1,2,4,5,6]).map(mask=>{
      const id=Number(odd!==!!(mask&4)),num=next[id];
      next[id]+=2;
      return {mask,num,red:red!==!!(mask&1),panes:mask&2?3-panes:panes};
    });
    const initial={read:0,removed:[]};
    return {
      initial,
      render({read,removed}){
        const mail=clues.map((t,i)=>{
          const open=read&(1<<i);
          return button(6+i,'s6-letter '+(open?'s6-open':''),open?t:'打开第 '+(i+1)+' 封信',
            open?icon('check')+t:letter+'拆信 '+(i+1),open?'disabled':'');
        }).join('');
        const list=homes.map((h,i)=>{
          const gone=removed.includes(i);
          const desc=h.num+' 号，'+(h.red?'红':'蓝')+'屋顶，'+h.panes+' 扇窗';
          return button(i,'s6-house '+(gone?'s6-out':''),desc,
            house(h.red,h.panes)+poster(h.num+' 号')+(gone?'<span class="s6-x">×</span>':removed.length===5?'<span class="s6-key">'+key+'</span>':''),gone?'disabled':'');
        }).join('');
        return '<div class="s6-mails">'+mail+'</div><div class="s6-houses">'+list+'</div>';
      },
      play(s,i){
        if(i>=6){
          s.read|=1<<(i-6);
          return {note:'收到线索，'+clues[i-6]+'。点掉不符合条件的树屋。'};
        }
        if(!s.read)return {error:'先拆信读线索，再找出不符合条件的树屋。'};
        const {mask,num}=homes[i];
        if(!(s.read&mask))return {error:num+' 号符合已知线索，先留下它。'};
        s.removed.push(i);
        if(s.removed.length===5)return {win:'找到钥匙了！就在 '+homes.find(h=>!h.mask).num+' 号树屋。'};
        return {note:'排除了 '+num+' 号，还剩 '+(6-s.removed.length)+' 间树屋。'};
      },
      hint(s){
        const i=homes.findIndex((h,k)=>!s.removed.includes(k)&&(s.read&h.mask));
        if(i<0)return [6+clues.findIndex((_,k)=>!(s.read&(1<<k))),'先拆开发光的信，再看一条线索。'];
        const k=clues.findIndex((_,k)=>s.read&homes[i].mask&(1<<k));
        return [i,homes[i].num+' 号不符合「'+clues[k]+'」，可以排除。'];
      }
    };
  }

  function crossing(v,mix){
    const kinds=['bud','berry','sun','mushroom'],names=['芽芽','莓莓','太阳花','魔法菇'];
    const order=mix(range(4));
    if(order.every((a,i)=>a===i))order.push(order.shift());
    const name=i=>names[order[i]];
    const before=(i,j)=>[name(i)+'在'+name(j)+'前面',a=>a[i]<a[j]];
    const follows=(i,j)=>[name(j)+'紧跟'+name(i),a=>a[j]===a[i]+1];
    const apart=(i,j)=>[name(i)+'和'+name(j)+'之间隔一位',a=>Math.abs(a[i]-a[j])===2];
    const fixed=i=>[name(i)+'排第'+(i+1)+'位',a=>a[i]===i];
    const rules=mix([
      [follows(2,3),before(1,2),follows(0,1)],
      [before(0,2),apart(0,2),fixed(1)],
      [before(1,3),apart(0,2),follows(0,1)],
      [apart(1,3),follows(1,2),before(0,3)]
    ][v%4]);
    const failed=q=>rules.find(([,test])=>!test(order.map(x=>q.indexOf(x))));
    const hero=i=>art(kinds[i])+poster(names[i]);
    return {
      initial:{q:[]},
      render({q}){
        const wrong=q.length===4?failed(q):null;
        const signs=rules.map(rule=>'<div class="s6-sign '+(wrong===rule?'s6-bad':'')+'">'+icon('sprout')+rule[0]+'</div>').join('');
        const deck=range(4).map(i=>i<q.length?button(q[i],'s6-person',names[q[i]]+'，第 '+(i+1)+' 位，点此取回',hero(q[i])):
          '<span class="s6-empty">'+(i+1)+'</span>').join('');
        const bank=range(4).map(i=>q.includes(i)?'<span class="s6-seat">'+icon('check')+'</span>':button(i,'s6-person',names[i]+'上桥',hero(i))).join('');
        return '<div class="s6-clues">'+signs+'</div><div class="s6-deck">'+deck+'</div><div class="s6-bank">'+bank+'</div>';
      },
      play({q},i){
        if(q.includes(i)){q.splice(q.indexOf(i),1);return {note:'请回了'+names[i]+'，后面的伙伴会向前补位。'};}
        q.push(i);
        if(q.length===4){
          const miss=failed(q);
          return miss?{note:'再想想这条线索，'+miss[0]+'。',retry:true}:{win:'三条线索都对上了，四位伙伴一起过了花桥！'};
        }
        return {note:names[i]+'排在第 '+q.length+' 位，下一位轮到谁？'};
      },
      hint({q}){
        const i=q.findIndex((x,k)=>x!==order[k]);
        if(i>=0)return [q[i],'先请回第 '+(i+1)+' 位的'+names[q[i]]+'，再看看其他线索。'];
        return [order[q.length],'对照路牌，第 '+(q.length+1)+' 位应该是'+name(q.length)+'。'];
      }
    };
  }

  function tracks(v,mix){
    const w=5,mirror=i=>Math.floor(i/w)*w+(v&1?w-1-i%w:i%w);
    const trail=[[15,10,11,6,7,12,13,8,9,4],[0,1,6,11,12,7,8,13,14,19]][v>>1&1].map(mirror);
    const ops=[[3,0,-2],[0,-3,5],[5,-2,0],[4,0,-5]][v%4];
    const step=i=>ops[i%3]===0?'×2':ops[i%3]>0?'+'+ops[i%3]:'−'+(-ops[i%3]);
    const numbers=[4+v%6];
    for(let k=0;k<trail.length-1;k++){
      const op=ops[k%3],cur=numbers[k];
      numbers.push(op===0?cur*2:cur+op);
    }
    // No accidental alternate route via a decoy tile.
    const pool=mix(range(95).map(x=>x+3).filter(x=>!numbers.includes(x)));
    const field=range(20).map(i=>trail.includes(i)?numbers[trail.indexOf(i)]:pool.pop());
    const final=trail.length-1;
    return {
      initial:{idx:0},
      render({idx}){
        const bar=ops.map((_,k)=>'<span class="'+(idx%3===k&&idx<final?'s6-active':'')+'">'+step(k)+'</span>').join('<b>›</b>');
        const list=field.map((n,i)=>{
          const pos=trail.indexOf(i),past=pos>=0&&pos<=idx,now=pos===idx;
          const neighbor=!past&&distance(trail[idx],i,w)===1;
          return button(i,'s6-tile '+(now?'s6-current':past?'s6-visited':neighbor?'s6-near':''),loc(i,w)+'，'+n,
            (past?paw:'')+'<b>'+n+'</b>',past?'disabled':'');
        }).join('');
        return '<div class="s6-sequence">'+bar+'<strong>'+paw+idx+' / '+final+'</strong></div><div class="s6-grid s6-field">'+list+'</div>';
      },
      play(s,i){
        const k=s.idx;
        if(distance(i,trail[k],w)!==1)return {error:'只能走相邻的格子，不能斜走。'};
        if(field[i]!==numbers[k+1])return {error:'再算一次，'+numbers[k]+' '+step(k)+' 得多少？'};
        s.idx++;
        return s.idx===final?{win:'九步都走对了，终于追上了脚印的主人！'}:{note:'下一步请算 '+numbers[s.idx]+' '+step(s.idx)+'，找相邻的格子。'};
      },
      hint({idx}){
        return [trail[idx+1],numbers[idx]+' '+step(idx)+' = '+numbers[idx+1]+'，点发亮的格子。'];
      }
    };
  }

  function treasure(v,mix){
    const w=6,flip=i=>(v&1?5-i%w:i%w)+w*(v&2?4-Math.floor(i/w):Math.floor(i/w));
    const signs=mix([0,3,20].map(flip)),goal=flip([9,15,21][v%3]);
    const marks=['house','mushroom','sun'],names=['木屋','蘑菇','太阳花'];
    const dist=(i,j)=>distance(i,signs[j],w);
    const clue=j=>names[j]+' '+dist(goal,j)+' 步';
    const mark=j=>'<span class="s6-mark">'+art(marks[j])+'</span>';
    const unseen=s=>signs.findIndex((_,j)=>!(s.read&(1<<j)));
    return {
      initial:{read:0,ring:-1,dug:[]},
      render({read,ring,dug}){
        const cards=signs.map((i,j)=>button(i,'s6-point '+(ring===j?'s6-pick':''),names[j]+'距离',mark(j)+
          (read&(1<<j)?clue(j):names[j]+' ？'))).join('');
        const field=range(30).map(i=>{
          const j=signs.indexOf(i),near=ring>=0&&dist(i,ring)===dist(goal,ring),found=dug.includes(i);
          const cls=j>=0?'s6-site':found?'s6-dig':near?'s6-ring':'';
          const label=loc(i,w)+'，'+(j>=0?names[j]:found?'已挖过':'草地');
          return button(i,'s6-tile '+cls,label,j>=0?mark(j):found?i===goal?art('acorn'):'×':'',found?'disabled':'');
        }).join('');
        return '<div class="s6-mails">'+cards+'</div><div class="s6-grid s6-plot">'+field+'</div>';
      },
      play(s,i){
        const j=signs.indexOf(i);
        if(j>=0){
          s.read|=1<<j;s.ring=s.ring===j?-1:j;
          return {note:s.ring===j?'金色草地离'+names[j]+'恰好 '+dist(goal,j)+' 步。再对照其他地标。':'点任意地标，可再次查看距离。'};
        }
        if(unseen(s)>=0)return {error:'先点三个地标，收齐距离线索。'};
        s.dug.push(i);
        if(i===goal)return {win:'三个距离都对了！你挖出了金橡果！'};
        const miss=signs.findIndex((_,k)=>dist(i,k)!==dist(goal,k));
        s.ring=miss;
        return {note:'这里离'+names[miss]+'有 '+dist(i,miss)+' 步，应该是 '+dist(goal,miss)+' 步。',retry:true};
      },
      hint(s){
        const j=unseen(s);
        return j>=0?[signs[j],'点一下'+names[j]+'，看看宝藏离它有多远。']:[goal,'三条线索都指向'+loc(goal,w)+'，试着挖一挖。'];
      }
    };
  }

  window.Harbor ||= {};
  window.Harbor.scout=function(root,{tier,variant=0,win,say,sound}){
    let seed=(Math.imul(variant+1,2654435761)+tier)>>>0;
    function mix(items){
      for(let i=items.length-1;i>0;i--){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const j=Math.floor(seed/4294967296*(i+1));
        [items[i],items[j]]=[items[j],items[i]];
      }
      return items;
    }
    const task=[cottages,crossing,tracks,treasure][tier](variant,mix);
    const history=[];
    let state=task.initial,ended=false;
    const scene=document.createElement('div');
    scene.className='s6-scene s6-'+tier;
    root.replaceChildren(scene);
    const draw=()=>scene.innerHTML=task.render(state);
    scene.onclick=e=>{
      const btn=e.target.closest('button[data-scout]');
      if(ended||!btn||btn.disabled)return;
      const next=JSON.parse(JSON.stringify(state));
      const res=task.play(next,+btn.dataset.scout);
      if(res.error){sound('ouch');say(res.error);return;}
      history.push(state);state=next;draw();
      if(res.win){
        ended=true;scene.classList.add('s6-done');
        win(res.win);return;
      }
      sound(res.retry?'ouch':'plant');say(res.note);
    };
    draw();
    return {
      reset(){
        if(ended)return;
        history.length=0;state=task.initial;draw();say('回到起点了，换个思路再试一次。');
      },
      undo(){
        if(ended)return;
        if(!history.length)return say('还没动过，先试一试吧。');
        state=history.pop();draw();say('退回一步，看看还有哪些线索。');
      },
      hint(){
        if(ended)return;
        const [i,text]=task.hint(state);
        scene.querySelector('button.s6-hint')?.classList.remove('s6-hint');
        const hits=scene.querySelectorAll('button[data-scout="'+i+'"]');
        hits[hits.length-1].classList.add('s6-hint');say(text);
      }
    };
  };
})();
