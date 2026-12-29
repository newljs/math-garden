// The woodland café. Each counter uses a small immutable state so hints and undo
// also work after the player changes their mind midway through an order.
(() => {
  'use strict';
  const svg=(body,box='0 0 100 100')=>`<svg viewBox="${box}" aria-hidden="true" stroke="#68371d" stroke-width="4.3" fill="none" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const sum=list=>list.reduce((a,b)=>a+b,0);
  const count=(list,n)=>list.filter(x=>x===n).length;
  const tip=(index,text)=>({index,text});
  const button=(index,label,body,cls='',extra='')=>`<button type="button" data-sh="${index}" class="${cls}" aria-label="${label}" ${extra}>${body}</button>`;
  const bear=svg(`
    <g fill="#e29447"><circle cx="19" cy="25" r="15"/><circle cx="81" cy="25" r="15"/></g>
    <g stroke="none" fill="#ffbb9c"><circle cx="19" cy="25" r="8"/><circle cx="81" cy="25" r="8"/></g>
    <path d="M8 60C7 28 25 16 50 16S93 28 92 60Q92 88 50 88T8 60Z" fill="#e89b50"/>
    <path d="M20 37Q34 15 65 23" stroke="#ffd689" stroke-width="5"/>
    <ellipse cx="50" cy="67" rx="24" ry="17" fill="#ffecba" stroke="none"/>
    <path d="M28 49v5M72 49v5" stroke-width="8"/>
    <path d="M18 62h7M75 62h7" stroke="#ff9980" stroke-width="6"/>
    <path d="M44 60Q50 56 56 60L50 65Z" fill="#68371d"/><path d="M50 65v3q-4 6-9 2M50 68q4 6 9 2" stroke-width="3"/>
  `);
  const fruits=['草莓','橙子','蓝莓'];
  const fruit=[
    svg(`<path d="M50 92C29 91 5 58 13 36Q19 15 50 23Q84 17 88 40C94 62 67 92 50 92Z" fill="#ef4047"/>
      <path d="M18 48Q19 22 45 27Q70 24 81 38Q78 60 46 78Q23 71 18 48Z" fill="#ff7070" stroke="none"/>
      <path d="M51 25Q46 11 56 6M50 22Q47 10 18 11L34 24L19 35L44 31L52 42L60 29L82 33L68 22L80 9Q58 10 50 22Z" fill="#8ed924" stroke="#456329"/>
      <path d="M31 48v3M49 55v4M69 46v3M57 73v2M71 62v2M34 65v2" stroke="#fff797" stroke-width="6"/>`),
    svg(`<circle cx="50" cy="51" r="41" fill="#ffad25"/><circle cx="50" cy="51" r="32" fill="#ffbd24" stroke="#fff5b2" stroke-width="6"/>
      <path d="M50 19V83M22 35L78 67M22 67L78 35" stroke="#fff5b2"/><circle cx="50" cy="51" r="6" fill="#fff5b2" stroke="none"/>
      <path d="M26 20Q39 7 53 11" stroke="#fff4c3" stroke-width="5"/>`),
    svg(`<path d="M50 27Q53 3 83 8Q77 32 50 27" fill="#84cf32" stroke="#456329"/>
      <circle cx="50" cy="56" r="36" fill="#595cc7" stroke="#3d285c"/><ellipse cx="47" cy="48" rx="30" ry="26" fill="#7a93ff" stroke="none"/>
      <path d="M53 29L61 39L71 38L66 48L72 56L59 54L51 61L49 51L39 48L48 41Z" stroke="#443483" fill="#483899"/>
      <ellipse cx="31" cy="43" rx="7" ry="10" transform="rotate(32 31 43)" fill="#fff" stroke="none"/>`)
  ];
  const cup=svg(`
    <ellipse cx="150" cy="262" rx="101" ry="12" fill="#58311c" opacity=".22" stroke="none"/>
    <path d="M202 107L243 4Q245 -1 251 3L263 9L219 109Z" fill="#ffecc4" stroke-width="5"/>
    <path d="M241 17L253 33M233 35L245 51M225 53L237 69" stroke="#ff645d" stroke-width="9"/>
    <path d="M25 159Q3 105 48 90Q29 46 90 42C109 -8 199 -3 208 42Q262 39 254 90Q303 103 275 163Z" fill="#ffc0bd" stroke-width="6"/>
    <path d="M28 149Q12 108 57 94Q43 47 96 51Q151 -17 202 50Q250 50 241 95Q283 104 274 150" fill="#fff2cb" stroke="none"/>
    <path d="M136 210L128 239Q82 241 85 254Q150 272 215 254Q218 241 172 239L164 210Z" fill="#83d9ec" stroke-width="6"/>
    <path d="M23 146Q37 226 149 230Q264 226 277 146Z" fill="#5ac2dc" stroke-width="6"/>
    <path d="M40 155Q72 227 220 207Q242 195 263 155" fill="#aff0f5" stroke="none"/>
    <path d="M53 170Q69 197 119 204" stroke="white" stroke-width="9"/>
    <rect x="15" y="136" width="270" height="23" rx="11" fill="#d5fafe" stroke-width="6"/>
    <path d="M142 179Q128 165 122 180Q118 192 150 208Q181 190 178 180Q172 165 158 179L150 186Z" fill="#ff8086"/>
  `,'0 0 300 278');
  const pastry=[
    svg('<path d="M11 39L89 21V78L13 89Z" fill="#ffb467"/><path d="M11 51L89 36V53L13 66Z" fill="#ff737c"/><path d="M11 39L57 9Q78 9 89 21L91 35L13 50Z" fill="#fff6cd"/><circle cx="52" cy="22" r="12" fill="#ff534b"/>'),
    svg('<path d="M18 51H82L76 89H24Z" fill="#e58944"/><path d="M32 55L36 84M48 56V86M64 55V84" stroke="#ffd066"/><path d="M12 48Q10 36 26 30Q25 16 42 16L56 5Q71 14 68 24Q90 25 88 46Q88 64 69 55Q50 69 32 55Q12 64 12 48Z" fill="#ffa6bf"/><path d="M26 33L60 26M41 46L75 39" stroke="#ffefcb" stroke-width="6"/>'),
    svg('<path d="M11 51A39 39 0 1 0 89 51A39 39 0 1 0 11 51M36 51A14 14 0 1 1 64 51A14 14 0 1 1 36 51" fill-rule="evenodd" fill="#e7a149"/><path d="M17 49A33 33 0 1 1 83 49A33 33 0 1 1 17 49M34 49A16 16 0 1 0 66 49A16 16 0 1 0 34 49" fill-rule="evenodd" stroke="none" fill="#9d562f"/><path d="M24 45L30 41M39 26L46 28M63 25L69 31M71 61L76 54M52 75L60 73M29 65L35 70" stroke="#ffe790"/>')
  ];
  const drinks=['#fbb743','#ff7e8e','#aaeb63'].map((c,i)=>svg(`
    <path d="M52 42L67 10H87" stroke-width="10"/><path d="M52 42L67 10H87" stroke-width="4" stroke="#fff4ce"/>
    <path d="M17 26H83L75 91H25Z" fill="#fdf4de"/><path d="M22 39Q29 33 47 39T78 38L71 86H29Z" fill="${c}" stroke="none"/>
    <path d="M31 43L35 72" stroke="#fff" stroke-width="6"/>
    <g transform="translate(37 40) scale(.42)">${fruit[[1,0,2][i]]}</g>`));
  const faces=()=>[bear,GardenWorkshop.art('rabbit')];
  const guestNames=['小熊','小兔'];
  const top=text=>`<div class="sh6-ticket">${bear}<b>${text}</b></div>`;

  function sundae(v){
    const orders=[[2,3,2],[3,2,3],[3,3,1],[2,2,2],[1,3,3],[3,1,2]];
    const goal=orders[v%orders.length],start=[v%3,(v+1)%3];
    const spots=[[17,35],[60,35],[38,35],[27,17],[49,17],[38,-1],[5,18],[71,18]];
    return {
      start,
      draw(s){
        return `<div class="sh6-order sh6-paper">${top('小熊的订单')}
          ${fruit.map((pic,i)=>{
            const now=count(s,i),need=goal[i];
            const label=now<need?['已有 '+now,'还要 '+(need-now)]:now===need?['已有 '+now,'够了']:['已有 '+now,'多了 '+(now-need)];
            return `<div class="sh6-line ${now===need?'sh6-ok':now>need?'sh6-over':''}">${pic}<b>${fruits[i]}</b><span>${label.map(t=>'<em>'+t+'</em>').join('')}</span></div>`;
          }).join('')}
          </div>
          <div class="sh6-sundae">${cup}${s.map((f,k)=>button('take'+k,'取回'+fruits[f],fruit[f],'sh6-fruit',`style="left:${spots[k][0]}%;top:${spots[k][1]}%"`)).join('')}</div>
          <div class="sh6-stock">${fruit.map((f,i)=>button('put'+i,'放一颗'+fruits[i],f+fruits[i])).join('')}</div>`;
      },
      move(s,k){
        if(k.startsWith('take'))return s.filter((_,i)=>i!==+k.slice(4));
        if(s.length===spots.length)return '放满了。取回多余的水果，再试试别的口味。';
        return [...s,+k.slice(3)];
      },
      result(s){return goal.every((n,i)=>count(s,i)===n)&&'三种水果都配好啦，小熊的圣代做好了！';},
      status(s){
        const off=goal.findIndex((n,i)=>count(s,i)>n);
        return off>=0?fruits[off]+'放多了，点圣代上的水果取回。':'按订单把每种水果加到「够了」；点圣代上的水果可以取回。';
      },
      hint(s){
        const off=goal.findIndex((n,i)=>count(s,i)>n);
        if(off>=0)return tip('take'+s.lastIndexOf(off),'先取回一颗'+fruits[off]+'。');
        const i=goal.findIndex((n,i)=>count(s,i)<n);
        return tip('put'+i,fruits[i]+'还差 '+(goal[i]-count(s,i))+' 颗。');
      }
    };
  }

  function cake(v){
    const [n,first]=[[8,3],[6,2],[8,6],[10,4],[6,5],[10,3],[8,2],[6,4]][v%8];
    const goals=[first,n-first];
    const fraction=num=>{
      let g=n;while(num%g||n%g)g--;
      return num/g+' / '+n/g;
    };
    const point=(i,r)=>[50+r*Math.sin(i*2*Math.PI/n),50-r*Math.cos(i*2*Math.PI/n)];
    const lines=series(n,i=>`<path d="M50 50L${point(i,45).join(' ')}" stroke="#b66948" stroke-width=".8"/>`);
    const plate=svg(`<circle cx="50" cy="50" r="49" fill="#d8faff" stroke-width="1.5"/>
      <circle cx="50" cy="50" r="45" fill="#ee8b44" stroke-width="1.1"/>
      <circle cx="50" cy="50" r="42" fill="#fff0cc" stroke="#ffbb8e" stroke-width="1.5"/>
      <circle cx="50" cy="50" r="39" stroke="#ef936c" stroke-width="2.8" stroke-dasharray="1 5"/> ${lines}`);
    return {
      start:{who:-1,cuts:Array(n).fill(-1)},
      draw({who,cuts}){
        const guests=faces();
        const customers=goals.map((m,i)=>button('who'+i,guestNames[i]+'需要 '+fraction(m)+' 块蛋糕',
          `${guests[i]}<span>${guestNames[i]}要 <strong>${fraction(m)}</strong><small>已分 ${count(cuts,i)} 份</small></span>`,
          'sh6-paper sh6-guest sh6-g'+i,`aria-pressed="${who===i}"`)).join('');
        const icing=cuts.map((guest,i)=>guest===-1?'':`<path d="M50 50L${point(i,44).join(' ')}A44 44 0 0 1 ${point(i+1,44).join(' ')}Z" fill="${guest?'#ffdbea':'#a3ebff'}" stroke="#9b5944" stroke-width=".8"/>`).join('');
        const buttons=cuts.map((guest,i)=>{
          const [x,y]=point(i+.5,28);
          return button('cut'+i,'第'+(i+1)+'份，'+(guest===-1?'待分配':'取回'+guestNames[guest]+'的蛋糕'),guest===-1?fruit[0]:guests[guest],
            'sh6-cut',`style="left:${x}%;top:${y}%;width:${n===10?17:20}%"`);
        }).join('');
        return `<div class="sh6-customers"><b>蛋糕共 ${n} 份</b>${customers}</div>
          <div class="sh6-cake">${plate}${svg(icing)}${buttons}</div>`;
      },
      move(s,k){
        if(k.startsWith('who'))return {...s,who:+k.slice(3)};
        const i=+k.slice(3),cuts=s.cuts.slice();
        if(cuts[i]===-1&&s.who===-1)return '先点左边的顾客，再分蛋糕。';
        cuts[i]=cuts[i]===-1?s.who:-1;
        return {...s,cuts};
      },
      result(s){return goals.every((n,i)=>count(s.cuts,i)===n)&&'小熊分到 '+first+' 份，小兔分到 '+(n-first)+' 份，正好分完！';},
      status(s){
        const i=goals.findIndex((m,j)=>count(s.cuts,j)>m);
        return i>=0?guestNames[i]+'分多了，点蛋糕上的头像就能取回。':s.who<0?'先选择一位顾客。':'正在给'+guestNames[s.who]+'分蛋糕。每一份是整块的 1/'+n+'。';
      },
      hint(s){
        const off=goals.findIndex((m,i)=>count(s.cuts,i)>m);
        if(off>=0)return tip('cut'+s.cuts.lastIndexOf(off),'从'+guestNames[off]+'那里收回一份。');
        const i=goals.findIndex((m,j)=>count(s.cuts,j)<m);
        if(i!==s.who)return tip('who'+i,'选'+guestNames[i]+'，它需要 '+n+' 份中的 '+goals[i]+' 份。');
        return tip('cut'+s.cuts.indexOf(-1),'给'+guestNames[i]+'再分一份。');
      }
    };
  }

  function picnic(v){
    // Every price pair has a distinct sum, so budget determines both items.
    const prices=[[5,8,12],[3,4,5]].map((row,i)=>row.map(x=>x+(v+i)%4));
    const target=[(v+1)%3,Math.floor(v/3)%3],people=3+v%4;
    const value=s=>sum(s.map((k,i)=>prices[i][k]||0));
    const per=value(target),budget=per*people;
    const food=[pastry,drinks],names=[['奶油蛋糕','纸杯蛋糕','甜甜圈'],['橙汁','草莓汁','蓝莓汁']];
    return {
      start:[-1,-1],
      draw(s){
        return `${top(people+' 人野餐　预算 '+budget+' 元')}
          <div class="sh6-menu">${food.map((row,i)=>`<b>${i?'饮料':'甜品'}</b>`+
            row.map((pic,k)=>button('pick'+(3*i+k),names[i][k]+prices[i][k]+'元',pic+'<span>'+prices[i][k]+' 元</span>',
              'sh6-paper sh6-choice',`aria-pressed="${s[i]===k}"`)).join('')).join('')}</div>
          <div class="sh6-bill">每份 ${value(s)} 元　·　${people} 份共 ${value(s)*people} 元</div>`;
      },
      move(s,k){const id=+k.slice(4),next=s.slice();next[Math.floor(id/3)]=id%3;return next;},
      result(s){return s.every(x=>x>=0)&&value(s)===per&&'每人 '+per+' 元，'+people+' 人正好花完 '+budget+' 元！';},
      status(s){
        if(s.every(k=>k===-1))return '先看看每个人的野餐费是多少。';
        if(s.includes(-1))return s[1]===-1?'再选一杯饮料配甜品。':'还差一份甜品。';
        return (value(s)<per?'还剩 ':'超过预算 ')+Math.abs(value(s)-per)*people+' 元，换个组合试试。';
      },
      hint(s){
        const i=s.findIndex((x,i)=>x!==target[i]);
        return tip('pick'+(3*i+target[i]),'每人有 '+per+' 元，选一份 '+prices[i][target[i]]+' 元的'+(i?'饮料。':'甜品。'));
      }
    };
  }

  function cashier(v){
    // Use jiao throughout, including change and comparisons.
    const [quantity,unit,drink,paid]=[[2,48,37,200],[3,35,23,200],[2,55,46,200],[4,32,55,200],[5,58,125,500],[2,46,33,200],[3,43,58,200],[4,95,47,500]][v%8];
    const bill=quantity*unit+drink,due=paid-bill,coins=[50,10,5,1];
    const amount=n=>n%10?(n/10).toFixed(1):String(n/10);
    const labels=['5 元','1 元','5 角','1 角'];
    const total=s=>sum(s.map((n,i)=>n*coins[i]));
    const coin=i=>svg(`
      <circle cx="50" cy="52" r="45" fill="${i%2?'#a6b8cc':'#e48a24'}"/>
      <circle cx="50" cy="47" r="43" fill="${i%2?'#ddebf4':'#ffdc54'}"/>
      <circle cx="50" cy="47" r="35" stroke="${i%2?'#95b0c2':'#efa62e'}" stroke-width="3.5"/>
      <path d="M21 22Q39 4 62 12" stroke="#fff8ce" stroke-width="6"/>
      <text x="50" y="58" font-size="30" stroke="none" font-weight="1000" text-anchor="middle" fill="#68371d">${labels[i].replace(' ','')}</text>`);
    return {
      start:[0,0,0,0],
      draw(s){
        return `<div class="sh6-paper sh6-receipt">
          <b>森林甜品店</b>
          <div>${pastry[1]} ${amount(unit)} 元 × ${quantity}</div>
          <div>${drinks[1]} ${amount(drink)} 元 × 1</div>
          <strong>实付 ${amount(paid)} 元</strong>
          </div>
          <div class="sh6-tray">
            <b>已找 ${amount(total(s))} 元</b>
            <div>${series(4,i=>s[i]?button('out'+i,'退回'+labels[i],coin(i)+'<span>×'+s[i]+'</span>'):'<span class="sh6-blank"></span>')}</div>
          </div>
          <div class="sh6-stock">${series(4,i=>button('in'+i,'找'+labels[i],coin(i),'sh6-cash'))}</div>`;
      },
      move(s,k){
        const i=+k.at(-1),next=s.slice();
        next[i]+=k.startsWith('in')?1:-1;
        if(total(next)>paid)return '找零不能超过实付金额。';
        return next;
      },
      result(s){return total(s)===due&&'应收 '+amount(bill)+' 元，找回 '+amount(due)+' 元。账目刚好！';},
      status(s){return total(s)>due?'找多了。点托盘里的钱可以取回。':'先算两样商品共多少钱，再从实付金额中减去。';},
      hint(s){
        const diff=due-total(s);
        if(diff<0){
          const i=s.findIndex(n=>n>0);
          return tip('out'+i,'找多了，先退回 '+labels[i]+'。');
        }
        const i=coins.findIndex(n=>n<=diff);
        return tip('in'+i,'应收 '+amount(bill)+' 元。还差 '+amount(diff)+' 元，放入 '+labels[i]+'。');
      }
    };
  }

  window.Harbor ||= {};
  window.Harbor.shop=function(root,{tier=0,variant=0,win,say,sound}){
    const game=[sundae,cake,picnic,cashier][tier](variant);
    const world=document.createElement('div'),history=[];
    world.className='sh6-store sh6-tier'+tier;
    root.replaceChildren(world);
    let state=game.start,done=false;
    const draw=()=>{world.innerHTML=game.draw(state);};
    function play(key){
      if(done)return;
      const next=game.move(state,key);
      if(typeof next==='string'){say(next);sound('ouch');return;}
      history.push(state);
      state=next;
      draw();
      const summary=game.result(state);
      if(summary){
        done=true;
        world.classList.add('shop6-done');
        win(summary);
      }else{
        say(game.status(state));sound('plant');
      }
    }
    world.onclick=e=>{
      if(done)return;
      const el=e.target.closest('[data-sh]');
      if(el)return play(el.dataset.sh);
      const cake=e.target.closest('.sh6-cake');
      if(cake){
        const b=cake.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
        if(Math.hypot(x,y)>.45||Math.hypot(x,y)<.04)return;
        const theta=(Math.atan2(x,-y)+Math.PI*2)%(Math.PI*2);
        play('cut'+Math.floor(state.cuts.length*theta/(Math.PI*2)));
      }
    };
    if(tier===3){
      let drag;
      world.onpointerdown=e=>{
        const b=e.target.closest('.sh6-cash');
        if(done||!b||!e.isPrimary||e.button!==0)return;
        drag={id:e.pointerId,b,x:e.clientX,y:e.clientY};
        b.setPointerCapture(e.pointerId);
      };
      const overTray=e=>!!document.elementFromPoint(e.clientX,e.clientY)?.closest('.sh6-tray');
      world.onpointermove=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){
          drag.ghost=document.createElement('span');
          drag.ghost.className='sh6-ghost';
          drag.ghost.innerHTML=drag.b.innerHTML;
          world.append(drag.ghost);
        }
        if(!drag.ghost)return;
        const b=world.getBoundingClientRect();
        drag.ghost.style.left=(e.clientX-b.left)+'px';
        drag.ghost.style.top=(e.clientY-b.top)+'px';
        world.classList.toggle('sh6-over-tray',overTray(e));
      };
      world.onpointerup=world.onpointercancel=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        const {b,ghost}=drag;drag=null;
        if(!ghost)return;
        ghost.remove();world.classList.remove('sh6-over-tray');
        // Replace the pressed button before its synthetic click can add a second coin.
        draw();
        if(e.type==='pointerup'&&overTray(e))play(b.dataset.sh);
      };
    }
    draw();
    return {
      hint(){
        if(done)return;
        const {index,text}=game.hint(state);
        world.querySelector('.shop-tip')?.classList.remove('shop-tip');
        world.querySelector('[data-sh="'+index+'"]').classList.add('shop-tip');
        say(text);
      },
      undo(){
        if(done)return;
        if(!history.length)return say('还没有动过，先试一试吧。');
        state=history.pop();draw();say(game.status(state));
      },
      reset(){
        if(done)return;
        state=game.start;history.length=0;draw();
      }
    };
  };
})();
