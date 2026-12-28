// Track switches form a directed graph. Each target is generated from an actual journey.
(() => {
  'use strict';
  const engine=Harbor.railArt=`<svg viewBox="0 0 120 100" stroke="#522e22" stroke-width="4.5" stroke-linejoin="round">
    <path fill="#3685bc" d="M11 18H59V69H11Z"/><rect x="5" y="9" width="60" height="15" rx="7" fill="#f75d36"/>
    <rect x="21" y="31" width="26" height="25" rx="6" fill="#a6f4ff"/><path fill="#fff" d="M24 37H41L24 51Z" stroke="none"/>
    <path fill="#ffb52c" d="M76 52V28L69 17H98L91 28V52Z"/>
    <rect x="55" y="40" width="50" height="33" rx="10" fill="#f45235"/>
    <path stroke="#ffaf67" stroke-width="7" d="M62 49H97"/>
    <path fill="#ffd14a" d="M6 67H104L116 83H6Z"/>
    <circle cx="31" cy="79" r="17" fill="#5493bf"/><circle cx="31" cy="79" r="7" fill="#ffeea9"/>
    <circle cx="83" cy="79" r="15" fill="#5493bf"/><circle cx="83" cy="79" r="6" fill="#ffeea9"/>
    <path d="M31 79H83" stroke-linecap="round" stroke="#fdf7dc" stroke-width="5"/></svg>`;
  const points=[[162,305],[312,165],[312,450],[495,165],[495,450],[666,151],[666,306],[666,458]];
  const roads=[[1,2],[3,4],[3,4],[5,6],[6,7]];
  const animals=['rabbit','chick','bud'], names=['白兔','小鸡','芽芽'];
  const picture=i=>i===2?GardenArt.svg('bud'):GardenWorkshop.art(animals[i]);
  const at=([x,y])=>'left:'+x/7.4+'%;top:'+y/5.5+'%';
  const svg=s=>'<svg class="r6-svg" viewBox="0 0 740 550" preserveAspectRatio="none">'+s+'</svg>';
  const label=(text,pos)=>'<b class="r6-cost" style="'+at(pos)+'">'+text+'</b>';
  function journey(bits,dist){
    const route=[0];let cost=0;
    for(let i=0;i<3;i++){
      const id=route[i],b=bits[id];route.push(roads[id][b]);cost+=dist[id][b];
    }
    return {route,cost,end:route[3]-5};
  }
  Harbor.rail=function(root,{tier,variant,win,sound,say}){
    const dist=[[2,4],[2,6],[5,3],[2,4],[3,2]].map((r,i)=>r.map((n,j)=>n+(variant+i+j)%3));
    const options=Array.from({length:8},(_,i)=>{
      const b=(i>>1)&1,c=(i>>2)&1;
      return journey([i&1,b,b,c,c],dist);
    });
    const tickets=Array.from({length:tier===2?4:3},(_,i)=>{
      const end=(variant+i*(variant%2?1:2)+1)%3;
      const list=options.filter(p=>p.end===end);
      return list[(variant+i)%list.length];
    });
    const pick=tickets[0].end===2?0:1;
    let bits=[pick,pick,pick,pick,pick],turn=0,busy=false;
    const original=bits.slice(),history=[];
    const rail=roads.flatMap((edges,i)=>edges.map(j=>'M'+points[i]+' L'+points[j])).join(' ')+' M40 305H162';
    const track=svg('<g fill="none" stroke-linejoin="round">'+['#6b401c','#d68f4c','#6b432c','#ead0a6'].map((color,i)=>
      '<path d="'+rail+'" stroke="'+color+'" stroke-width="'+[29,23,16,10][i]+'" '+(i===1?'stroke-dasharray="9 7"':'')+'/>').join('')+
      '<path class="r6-line" stroke="#ff9b0e" stroke-width="15"/><path class="r6-line" stroke="#fff576" stroke-width="8"/></g>');
    const tags=tier?roads.flatMap((edges,i)=>edges.map((j,k)=>{
      const f=Math.abs(points[i][1]-points[j][1])>250?.29:.5;
      return label(dist[i][k],points[i].map((v,n)=>v+f*(points[j][n]-v)));
    })).join(''):'';
    root.innerHTML=track+tags+names.map((n,i)=>'<div class="r6-stop" style="'+at(points[i+5])+'"><span>'+picture(i)+'</span><strong>'+n+'站</strong></div>').join('')+
      roads.map((_,i)=>'<button class="r6-switch" data-switch="'+i+'" style="'+at(points[i])+'"><span>➜</span></button>').join('')+
      '<div class="r6-train" style="'+at([62,305])+'">'+engine+'</div><div class="r6-ticket"></div><button class="r6-go primary">发车</button>';
    const switches=[...root.querySelectorAll('.r6-switch')];
    const go=root.querySelector('.r6-go'),train=root.querySelector('.r6-train');
    function draw(){
      const {route}=journey(bits,dist);
      const ticket=tickets[turn];
      root.querySelector('.r6-ticket').innerHTML='<b>车票 '+(turn+1)+' / '+tickets.length+'</b><i>'+picture(ticket.end)+'</i>去'+names[ticket.end]+'站'+(tier?' · '+ticket.cost+' 里':'');
      train.style.cssText=at([62,305]);
      const d='M50 305L'+route.map(i=>points[i].join(',')).join(' ');
      root.querySelectorAll('.r6-line').forEach(el=>el.setAttribute('d',d));
      switches.forEach((button,i)=>{
        const [x,y]=points[i],[a,b]=points[roads[i][bits[i]]];
        button.firstElementChild.style.transform='rotate('+Math.atan2(b-y,a-x)+'rad)';
        button.classList.toggle('r6-lit',route.includes(i));
        button.setAttribute('aria-label','道岔 '+(i+1)+'，当前通往'+(b<y?'右上':b>y?'右下':'右方'));
      });
      root.querySelector('.r6-tip')?.classList.remove('r6-tip');
    }
    function snapshot(){history.push({bits:bits.slice(),turn});}
    switches.forEach((btn,i)=>btn.onclick=()=>{
      if(busy)return;
      snapshot();bits[i]^=1;sound('tap');draw();
      const p=journey(bits,dist);
      say('现在通往'+names[p.end]+'站。'+(tier?'加一加沿途三段里程，看看和车票是否相同。':'车站对了就点发车。'));
    });
    const fits=p=>p.end===tickets[turn].end&&(!tier||p.cost===tickets[turn].cost);
    go.onclick=()=>{
      if(busy)return;
      const p=journey(bits,dist);
      if(!fits(p)){
        sound('ouch');
        say(p.end!==tickets[turn].end?'这条线通往'+names[p.end]+'站，再拨一下道岔吧。':'这条线共 '+p.cost+' 里。试试从另一边绕过树林。');
        return;
      }
      busy=true;root.classList.add('r6-moving');sound('plant');
      root.querySelector('.r6-tip')?.classList.remove('r6-tip');
      const line=root.querySelector('.r6-line'),len=line.getTotalLength(),start=performance.now();
      const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:880;
      function drive(now){
        if(!root.contains(train))return;
        const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
        const pt=line.getPointAtLength(len*t);
        train.style.cssText=at([pt.x,pt.y]);
        if(t<1)return requestAnimationFrame(drive);
        sound('hit');
        if(turn===tickets.length-1)return win('最后一班列车准时到站，所有乘客都安全到家了！');
        snapshot();turn++;busy=false;root.classList.remove('r6-moving');draw();
        say('乘客到站啦！再帮'+names[tickets[turn].end]+'选一条合适的路线。');
      }
      requestAnimationFrame(drive);
    };
    draw();
    return {
      reset(){if(busy)return;history.length=0;turn=0;bits=original.slice();draw();},
      undo(){if(busy)return;if(!history.length)return say('先拨动一个圆形道岔吧。');({bits,turn}=history.pop());draw();say('退回一步，看看亮线和车票。');},
      hint(){
        if(busy)return;
        const changes=options.filter(fits).map(p=>p.route.slice(0,3).filter((id,i)=>roads[id][bits[id]]!==p.route[i+1]));
        const best=changes.sort((a,b)=>a.length-b.length)[0];
        (best.length?switches[best[0]]:go).classList.add('r6-tip');
        say(best.length?'点一下白圈里的道岔，让列车换条路。':'轨道已接好，点发车！');
      }
    };
  };

  // Each lever advances two dials. Breadth first search gives a shortest hint from any state.
  const pairs=[[0,1],[1,2],[0,2]];
  const tick=(v,k)=>v.map((x,i)=>(x+Number(pairs[k].includes(i)))%5);
  const zero=v=>v.every(x=>!x);
  function moves(v){
    const queue=[[v,[]]],seen=new Set([v.join()]);
    for(const [state,steps] of queue){
      if(zero(state))return steps;
      for(let k=0;k<3;k++){
        const next=tick(state,k);
        if(seen.has(next.join()))continue;
        seen.add(next.join());queue.push([next,steps.concat(k)]);
      }
    }
  }
  Harbor.gear=function(root,{variant,win,sound,say}){
    const init=[[2,1,2],[4,1,3],[1,3,2],[1,1,2],[4,3,1]][variant%5],history=[];
    const names=['红','蓝','绿'],colors=['#f1593d','#259ce4','#77b424'];
    let v=init;
    const rotation=init.slice();
    root.innerHTML='<div class="r6-arch">'+gIcon('crown')+'</div><div class="r6-discs">'+colors.map((c,i)=>
      '<div class="r6-disc" style="--tint:'+c+'"><svg viewBox="0 0 200 200">'+
      [0,1,2,3,4].map(j=>'<g transform="rotate('+j*72+' 100 100)">'+(j?
        '<circle cx="100" cy="29" r="13" fill="#f8d7a0" stroke="#6e3319" stroke-width="4"/>':
        '<path d="M100 3L107 17 125 20 112 32 115 48 100 41 85 48 88 32 75 20 93 17Z" fill="#ffd733" stroke="#fffec9" stroke-width="4"/>')+'</g>').join('')+
      '<g class="r6-hand"><path d="M100 40L119 78 110 76 110 110H90V76L81 78Z" fill="#fffcce" stroke="#602b27" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="100" r="13" fill="#ffc44d" stroke="#773d1a" stroke-width="6"/></g></svg><b>'+names[i]+'盘</b></div>').join('')+
      '</div><div class="r6-levers">'+pairs.map((p,k)=>'<button class="woodbtn" data-gear="'+k+'">'+p.map(i=>'<b style="background:'+colors[i]+'">'+names[i]+'</b>').join('')+' ↻ 1</button>').join('')+'</div>';
    const btn=[...root.querySelectorAll('[data-gear]')];
    function draw(){
      root.querySelector('.r6-tip')?.classList.remove('r6-tip');
      root.querySelectorAll('.r6-hand').forEach((el,i)=>{
        // Keep the displayed angle continuous across the fifth tick.
        const diff=(v[i]-rotation[i]%5+5)%5;
        rotation[i]+=diff>2?diff-5:diff;
        el.style.transform='rotate('+rotation[i]*72+'deg)';
        el.closest('.r6-disc').classList.toggle('r6-ok',!v[i]);
        el.closest('.r6-disc').setAttribute('aria-label',names[i]+'盘还差 '+(5-v[i])%5+' 格');
      });
    }
    btn.forEach((b,k)=>b.onclick=()=>{
      history.push(v);v=tick(v,k);sound('plant');draw();
      if(zero(v))win('三枚星盘对齐了！通往王座的大门缓缓打开。');
      else say('顺时针走到金星，红、蓝、绿盘还差 '+v.map(x=>(5-x)%5).join('、')+' 格。');
    });
    draw();
    return {
      hint(){const plan=moves(v);if(!plan.length)return;btn[plan[0]].classList.add('r6-tip');say('先转动亮起的这对齿轮。再走 '+plan.length+' 步就能对齐。');},
      undo(){if(history.length)v=history.pop();draw();say('齿轮已复位，转动一次会同时推动两个指针。');},
      reset(){history.length=0;v=init;draw();}
    };
  };
})();
