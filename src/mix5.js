// Hand-drawn juice counter and jewel lock. All puzzle rules are local and deterministic.
(() => {
  'use strict';
  const seq = n => Array.from({length:n}, (_, i) => i);
  const sum = xs => xs.reduce((a,b) => a+b, 0);
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const rng = seed => {
    let state = Math.imul(seed ^ 0x5a76a19c, 0x9e3779b1) >>> 0;
    return n => {
      state = (Math.imul(state,1664525) + 1013904223) >>> 0;
      return Math.floor(n*state/4294967296);
    };
  };
  function shuffle(xs, rand) {
    for (let i=xs.length-1; i>0; i--) {
      const j=rand(i+1);
      [xs[i],xs[j]]=[xs[j],xs[i]];
    }
    return xs;
  }

  const fruits = ['草莓','橙子','蓝莓'];
  const stones = ['红钻','蓝晶','绿玉','黄玉','紫心'];
  function juicePuzzle(level, seed) {
    const rand = rng(seed);
    let total, portions, type;
    if (level===0) {
      type='half';
      total=[6,8,10,12][rand(4)];
      const second=1+rand(total/2-1);
      portions=[total/2,second,total/2-second];
    } else {
      // Parts are selected before scaling. The displayed percentages and all scoop counts are exact.
      type=level===1 ? 'fraction' : rand(2) ? 'ratio' : 'percent';
      const recipes={
        fraction:[[3,2,1],[1,2,1],[2,2,1],[1,1,1],[2,1,3],[2,1,5]],
        ratio:[[3,2,1],[1,2,4],[3,1,4],[2,3,4],[1,2,5],[3,1,1]],
        percent:[[1,1,2],[1,2,2],[3,1,1],[5,3,2],[6,3,1],[2,1,7],[3,3,4]]
      }[type];
      const parts=shuffle(recipes[rand(recipes.length)].slice(),rand);
      const step=sum(parts);
      const min=type==='ratio' ? 2 : Math.ceil(10/step);
      const factor=min+rand(Math.floor((level===1 ? 16 : 20)/step)-min+1);
      portions=parts.map(n=>n*factor);
      total=sum(portions);
    }
    const common=portions.reduce(gcd);
    const ratio=portions.map(n=>n/common);
    const labels=portions.map((n,i)=>{
      if(type==='ratio') return ratio[i]+' 份';
      if(i===2) return '剩下的';
      if(type==='half') return i===0 ? '一半' : n+' 勺';
      if(type==='percent') return (n*100/total)+'%';
      const k=gcd(n,total);
      return n/k+'/'+total/k;
    });
    return {total,portions,type,labels,ratio};
  }
  function juiceClues(p) {
    const {total,portions:[a,b,c],type,labels,ratio}=p;
    const parts=sum(ratio), each=total/parts;
    let first, second;
    if(type==='ratio') {
      first='先把三种果汁的份数相加，再算每份要装几勺。';
      second=ratio.join(' ＋ ')+' ＝ '+parts+' 份。每份 '+total+' ÷ '+parts+' ＝ '+each+' 勺，草莓占 '+ratio[0]+' 份。';
    } else if(type==='half') {
      first='把一整杯平分成两份，一份就是一半。先加草莓吧！';
      second='草莓需要 '+total+' ÷ 2 ＝ '+a+' 勺。再加 '+b+' 勺橙子，还能装几勺？';
    } else {
      first=type==='percent' ? '把整杯看作 100%，先算出草莓占几勺。' : '把整杯按分母平分，再看分子要取几份。';
      second='草莓 '+total+' × '+labels[0]+' ＝ '+a+' 勺。橙子占整杯的 '+labels[1]+'，再算算看。';
    }
    return [first,second,'草莓 '+a+' 勺，橙子 '+b+' 勺，蓝莓 '+total+' − '+a+' − '+b+' ＝ '+c+' 勺。'];
  }

  // Count exact matches first, then pair the remaining gems at most once, even with duplicates.
  function feedback(secret, guess) {
    const stock=[0,0,0,0,0];
    let exact=0, moved=0;
    for(let i=0; i<secret.length; i++) {
      if(secret[i]===guess[i]) exact++;
      else stock[secret[i]]++;
    }
    for(let i=0; i<guess.length; i++) {
      if(secret[i]!==guess[i] && stock[guess[i]]>0) {
        stock[guess[i]]--;
        moved++;
      }
    }
    return {exact,moved};
  }
  function gemPuzzle(level, seed) {
    const size=3+level, colors=level===0?4:5, repeat=level===2;
    const rand=rng(seed);
    const secret=repeat ? seq(size).map(()=>rand(colors)) : shuffle(seq(colors),rand).slice(0,size);
    return {size,colors,repeat,secret};
  }
  function allCodes({size,colors,repeat}) {
    let rows=[[]];
    for(let i=0;i<size;i++) {
      rows=rows.flatMap(row=>seq(colors).filter(c=>repeat||!row.includes(c)).map(c=>row.concat(c)));
    }
    return rows;
  }
  function narrow(pool,row) {
    return pool.filter(code=>{
      const result=feedback(code,row.guess);
      return result.exact===row.exact && result.moved===row.moved;
    });
  }
  // Only observed feedback is used in advice. The hidden code is not available to this function.
  function gemClues(pool,history,colors) {
    const last=history[history.length-1];
    let first='先用不同颜色试一串，看看能猜中几种宝石。';
    if(last) {
      const used=last.exact+last.moved;
      if(!used) first='上一串的宝石都不在密码里，试试其他颜色。';
      else if(used===last.guess.length) first='上一串的宝石全选对了！只需要调换位置。';
      else first='上一串有 '+used+' 颗选对了，其中 '+last.moved+' 颗要换位置。';
    }
    const code=pool[0];
    const fixed=code.findIndex((c,i)=>pool.every(row=>row[i]===c));
    const absent=seq(colors).find(c=>pool.every(row=>!row.includes(c)));
    let second='可以用线索排除不可能的组合。再点一次提示，我帮你试排一串。';
    if(fixed!==-1) second='根据已有线索，第 '+(fixed+1)+' 格一定是'+stones[code[fixed]]+'。再点提示试排一串。';
    else if(absent!=null) second='对照前面的记录，'+stones[absent]+'可以排除。再点提示试排一串。';
    else if(last) {
      const i=code.findIndex((_,i)=>pool.every(row=>row[i]!==last.guess[i]));
      if(i!==-1) second='第 '+(i+1)+' 格不能是'+stones[last.guess[i]]+'。再点提示试排一串。';
    }
    return [first,second,pool.length===1?'只剩这一种可能了，检查密码吧！':'已排好一种符合线索的组合。检查后看看还能排除哪些。'];
  }

  // Illustrations use local coordinates, without SVG IDs, so they can be repeated on the map and board.
  const svg=(inside,box='0 0 100 100')=>'<svg viewBox="'+box+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+inside+'</svg>';
  const path=(d,color,stroke='none',width=0)=>'<path d="'+d+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const circle=(x,y,r,color,stroke='none',width=0)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const group=(t,body)=>'<g transform="'+t+'">'+body+'</g>';
  const sparkle=(x,y,s)=>group('translate('+x+' '+y+') scale('+s+')',path('M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12Z','#fffad7'));
  const leaf=path('M47 25Q46 7 74 6Q75 27 47 25Z','#92d745','#4e5d1b',4)+path('M50 23L64 14','none','#4b8d34',3);
  const wheel=circle(50,50,40,'#ff9b21','#9d4515',4)+circle(50,50,34,'#fff4b3')+
    seq(8).map(i=>group('rotate('+i*45+' 50 50)',path('M47 44L39 23Q50 18 61 23L53 44Q50 42 47 44Z',i%2?'#ffc43d':'#ffa32e'))).join('')+
    path('M20 40Q23 27 37 22','none','#fff9cf',4);
  const fruitArt=[
    path('M50 24Q82 11 89 39C94 60 67 93 50 94C33 93 6 60 11 39Q18 11 50 24Z','#ff514a','#773322',5)+
      path('M18 58Q56 93 85 38C89 54 64 89 50 90Q36 88 18 58Z','#df2d42')+
      [[31,44],[52,53],[70,42],[38,66],[58,72]].map(([x,y])=>path('M'+x+' '+y+'l1 4','none','#ffe8a0',4)).join('')+
      path('M19 44Q19 37 26 33','none','#ffdcbd',6)+
      path('M48 22Q39 12 25 10L30 21L13 28Q26 35 42 30L50 42L58 30Q71 35 86 27L69 20L75 9Q60 9 54 21L53 6L46 6Z','#8ad444','#445520',4),
    group('translate(0 9) scale(.96)',wheel)+leaf+sparkle(80,33,.6),
    leaf+group('translate(106 3) scale(-1 1)',leaf)+
      [[35,48],[67,49],[49,70]].map(([x,y])=>group('translate('+x+' '+y+')',
        circle(0,0,25,'#728cef','#403065',4)+path('M-21 4Q3 20 22 -8Q23 6 13 17Q-10 31 -21 4Z','#4b54c3')+
        path('M-14 -12Q-9 -19 -2 -19','none','#b7deff',5)+path('M3 -8L7 -4L13 -5L10 1L12 6L5 5L1 9L0 3L-6 0L1 -3Z','#43367d'))).join('')
  ];
  const cuts=[
    [[50,4],[84,29],[95,47],[50,96],[5,47],[16,29]],
    [[25,11],[75,11],[96,45],[75,88],[25,88],[4,45]],
    [[12,23],[25,10],[76,10],[89,23],[89,77],[76,90],[25,90],[12,77]],
    [[50,6],[95,77],[87,87],[13,87],[5,77]],
    [[50,26],[63,13],[83,14],[96,31],[91,56],[50,93],[9,56],[4,31],[17,14],[37,13]]
  ];
  const facets=[
    ['#802931','#fe3550','#ffb2a6','#ff7485','#cc1446','#a70c3f'],
    ['#1e4778','#248df7','#a1faff','#4fdcff','#2765dc','#27399b'],
    ['#165747','#22c85a','#d7ff93','#7aef87','#029952','#017467'],
    ['#8f4312','#ffbf1c','#ffff9b','#ffe462','#f88c08','#da540e'],
    ['#532768','#bc54ef','#f6c3ff','#e487ff','#9231d5','#6226a9']
  ];
  const gems=cuts.map((points,k)=>{
    const [edge,body,shine,lit,dark,deep]=facets[k];
    const inner=points.map(([x,y])=>[Math.round(x*.58+21),Math.round(y*.58+19)]);
    const poly=(ps,fill,line='none',w=0)=>path('M'+ps.map(p=>p.join(' ')).join('L')+'Z',fill,line,w);
    return poly(points,body)+points.map((pt,i)=>{
      const j=(i+1)%points.length;
      const y=(pt[1]+points[j][1])/2;
      return poly([pt,points[j],inner[i]],y<35?shine:y<60?lit:deep)+
        poly([inner[i],points[j],inner[j]],y<35?lit:dark);
    }).join('')+
      poly(inner,body,'#ffffff60',2)+poly(points,'none',edge,5)+
      sparkle(k===3?42:33,k===3?45:32,1.02)+circle(55,58,3,'#fff6bd');
  });
  function pic(kind) {
    if(kind==='gems') return svg(group('translate(35 3) scale(.80)',gems[1])+group('translate(0 43) scale(.66)',gems[2])+
      group('translate(59 46) scale(.7)',gems[0])+sparkle(22,22,1.25),'0 0 128 116');
    return svg(path('M77 63L93 9H114','none','#713226',10)+path('M77 63L93 9H114','none','#fe5c6b',5)+
      path('M30 32H98L90 97Q89 108 76 108H52Q40 108 39 97Z','#fff6d8','#67371e',5)+
      path('M37 43H91L89 62H39Z','#ff6251')+path('M39 62H89L86 81H42Z','#ffc133')+
      path('M42 81H86L84 96Q83 101 77 101H51Q45 101 44 96Z','#7d72e3')+
      path('M54 52L58 91','none','#ffffff9c',6)+
      group('translate(2 0) scale(.58)',wheel)+group('translate(75 62) scale(.54)',fruitArt[0]),'0 0 128 116');
  }

  function glass(total) {
    const lines=seq(total-1).map(i=>path('M155 '+(240-(i+1)*163/total)+'h-'+((i+1)%5?10:19),'none','#405c7f',2.6)).join('');
    const outline=path('M38 65V231Q38 251 58 251H142Q162 251 162 231V65','none','#553520',5)+
      path('M42 73V227Q42 246 57 246H144Q158 246 158 227V73','none','#b9eaff',6)+
      path('M112 131L153 16H191','none','#8e3d33',13)+path('M112 131L153 16H191','none','#ff7162',8)+
      path('M133 71L139 54M145 37L150 22M163 16H179','none','#fff5ce',8);
    const shell=path('M37 61H163Q169 61 169 68Q169 75 163 75H37Q31 75 31 68Q31 61 37 61Z','#d8f5ff','#64432d',4)+
      path('M42 66H101M111 66H125','none','#fff',4)+
      group('translate(-5 8) scale(.86)',wheel)+group('translate(-4 -1) rotate(26 46 24)',leaf)+lines+
      path('M56 96V158M56 172V186','none','#ffffffbd',8)+path('M144 222V231H98','none','#ffffff65',5)+
      sparkle(153,107,1.04)+sparkle(144,93,.5);
    const layers=fruits.map((_,i)=>'<div class="mx-liquid mx-flavor'+i+'"></div>').join('');
    return '<div class="mx-glass">'+svg(outline,'0 0 200 280')+
      '<div class="mx-fill">'+layers+'</div><div class="mx-front">'+svg(shell,'0 0 200 280')+'</div></div>';
  }

  function juiceGame(board,p,host) {
    const {total,portions,type,labels}=p;
    const history=[];
    let amounts=[0,0,0], help=0, checked=false;
    const clues=juiceClues(p);
    const food=i=>'<span class="mx-fruit">'+svg(fruitArt[i])+'</span>';
    board.innerHTML='<div class="mx-shop"><div class="mx-awning"></div><div class="mx-display">'+
      '<div class="mx-ticket"><strong>'+ (type==='ratio'?'配比单':'今日订单') +' · '+total+' 勺</strong>'+
      fruits.map((name,i)=>'<div>'+food(i)+'<b>'+name+'</b><span>'+labels[i]+'</span></div>').join('')+'</div>'+
      glass(total)+'</div><div class="mx-counter">'+fruits.map((name,i)=>
        '<div class="mx-control"><button data-mix="remove'+i+'" aria-label="'+name+'减一勺">−</button>'+
        '<button data-mix="add'+i+'" aria-label="'+name+'加一勺">'+food(i)+'<span><b>'+name+
        '</b><span class="mx-portions"></span></span><em>＋</em></button></div>').join('')+'</div></div>';
    const liquids=board.querySelectorAll('.mx-liquid');
    const counts=board.querySelectorAll('.mx-portions');
    const btn=key=>board.querySelector('[data-mix="'+key+'"]');
    const rule=type==='ratio'?'按配比单分完整杯。每份的勺数相同，一份可以有好几勺。':
      '每勺一样多。按订单装好草莓和橙子，剩下的全加蓝莓。';
    function view() {
      const n=sum(amounts);
      for(let i=0;i<3;i++) {
        liquids[i].style.height=(100*amounts[i]/total)+'%';
        counts[i].textContent=amounts[i]+' 勺';
        btn('add'+i).disabled=n===total;
        btn('remove'+i).disabled=amounts[i]===0;
      }
      return {
        rule,counter:'已装 '+n+' / '+total+' 勺',
        tip:n===total?'满杯啦！对照订单检查三种果汁的勺数。':'点水果加一勺，点减号收回一勺。还能装 '+(total-n)+' 勺。',
        submit:'送出果汁', ready:n===total&&!checked, undo:history.length>0, reset:n>0
      };
    }
    function act(key) {
      if(key==='hint') return clues[Math.min(help++,2)];
      if(key==='check') {
        if(checked||sum(amounts)!==total) return;
        const i=amounts.findIndex((n,i)=>n!==portions[i]);
        if(i===-1) return host.pass('调好啦！'+portions.join(' ＋ ')+' ＝ '+total+' 勺。'+
          (type==='ratio'?'每份正好 '+total/sum(p.ratio)+' 勺。':'每种果汁都刚刚好！'));
        checked=true;
        return host.miss(fruits[i]+(amounts[i]>portions[i]?'太多了，先减一勺。':'还不够，先减一点别的果汁。')+'再核对订单吧。');
      }
      if(key==='undo') amounts=history.pop()||amounts;
      else if(key==='reset') { amounts=[0,0,0]; history.length=0; }
      else if(/^(add|remove)[0-2]$/.test(key)) {
        const i=Number(key.slice(-1)), add=key.startsWith('add');
        if(add?sum(amounts)>=total:amounts[i]===0) return;
        history.push(amounts.slice());
        amounts[i]+=add?1:-1;
      }
      checked=false;
    }
    return {view,act};
  }

  function gemGame(board,p,host) {
    const {size,colors,repeat,secret}=p;
    const goal=[5,7,10][size-3];
    const history=[], edits=[];
    let pool=allCodes(p), slots=Array(size).fill(-1), cursor=0, help=0;
    const art=i=>svg(gems[i]);
    const codeName=code=>code.map(i=>stones[i]).join('、');
    const display=(n,what)=>'<b class="mx-'+what+'">'+n+'</b>';
    const chest=open=>window.GardenChests.art('#cc5747',open);
    const btn=(key,body,label)=>'<button data-mix="'+key+'" aria-label="'+label+'">'+body+'</button>';
    const rule=(repeat?'同色可重复。':'每种颜色只能用一次。')+'归位表示颜色和位置都对，换位表示颜色对、位置不对。';
    board.innerHTML='<div class="mx-vault"><div class="mx-ledger"><div class="mx-legend"><b>试过的密码</b>'+
      display('归位','exact')+display('换位','moved')+'</div><div class="mx-records" role="log"></div></div>'+
      '<div class="mx-lock"></div><div class="mx-palette">'+seq(colors).map(i=>btn('gem'+i,'<span>'+art(i)+'</span>'+stones[i],'放入'+stones[i])).join('')+
      '</div></div>';
    const log=board.querySelector('.mx-records');
    const rack=board.querySelector('.mx-lock');
    const palette=board.querySelectorAll('.mx-palette button');
    log.innerHTML='<div class="mx-treasure"><span>'+chest(false)+'</span>试一串密码，收集开箱线索</div>';
    function addRow(row) {
      if(history.length===1) log.replaceChildren();
      log.insertAdjacentHTML('beforeend','<div class="mx-record" aria-label="第 '+history.length+' 次，'+codeName(row.guess)+
        '，归位 '+row.exact+' 颗，换位 '+row.moved+' 颗"><span><small>'+history.length+'</small>'+
        row.guess.map(i=>'<i>'+art(i)+'</i>').join('')+'</span>'+display(row.exact,'exact')+display(row.moved,'moved')+'</div>');
      log.scrollTop=log.scrollHeight;
    }
    function view() {
      const used=size-slots.filter(x=>x<0).length;
      rack.innerHTML=slots.map((n,i)=>btn('slot'+i,n<0?String(i+1):art(n),'第 '+(i+1)+' 格，'+(n<0?'空格':stones[n]+'，点按取回'))).join('');
      if(cursor>=0) rack.children[cursor].classList.add('mx-active');
      if(history.length && history[history.length-1].exact===size) {
        rack.insertAdjacentHTML('afterbegin','<span class="mx-open">'+chest(true)+'</span>');
      }
      palette.forEach((b,i)=>{b.disabled=used===size||(!repeat&&slots.includes(i));});
      return {
        counter:'已试 '+history.length+' 次 · 目标 '+goal+' 次内',
        rule,tip:used===size?'排好了！可以检查密码，或点格子取回宝石。':'点宝石放进亮起的格子，点已放的宝石可取回。'+(repeat?'可以多选同一种。':''),
        submit:'检查密码', ready:used===size, undo:edits.length>0, reset:used>0
      };
    }
    const save=()=>edits.push({slots:slots.slice(),cursor});
    function act(key) {
      if(key==='hint') {
        const rank=Math.min(help++,2);
        const candidate=history.length ? pool[0] : seq(size);
        if(rank===2 && slots.join('')!==candidate.join('')) {
          save(); slots=candidate.slice(); cursor=-1;
        }
        return gemClues(pool,history,colors)[rank];
      }
      if(key==='undo') {
        const prev=edits.pop();
        if(prev) { slots=prev.slots; cursor=prev.cursor; }
      } else if(key==='reset') {
        edits.length=0; slots.fill(-1); cursor=0;
        return '这一串清空了，试过的密码和线索还在。';
      } else if(key==='check' && !slots.includes(-1)) {
        const tried=history.findIndex(row=>row.guess.join('')===slots.join(''));
        if(tried>=0) return '第 '+(tried+1)+' 次试过这一串了。点格子取回宝石，换一串试试。';
        const row={guess:slots.slice(),...feedback(secret,slots)};
        history.push(row); addRow(row);
        if(row.exact===size) {
          return host.pass('宝库打开啦！你试了 '+history.length+' 次。'+codeName(slots)+'全都归位了！',
            {bonus:history.length<=goal,goal:'在 '+goal+' 次内独立打开宝库，就能拿到三星！',record:'gems-'+size,cost:history.length});
        }
        const before=pool.length;
        pool=narrow(pool,row);
        slots.fill(-1); cursor=0; edits.length=0; help=0;
        return row.exact+' 颗归位，'+row.moved+' 颗换位。'+(before===pool.length?'这串没有新线索，再换一串试试。':'还剩 '+pool.length+' 种可能。');
      } else if(/^slot[0-4]$/.test(key)) {
        const i=+key.slice(-1);
        if(i>=size) return;
        if(slots[i]>=0) { save(); slots[i]=-1; }
        cursor=i;
      } else if(/^gem[0-4]$/.test(key)) {
        const i=+key.slice(-1);
        if(cursor<0||i>=colors||(!repeat&&slots.includes(i))) return;
        save(); slots[cursor]=i; cursor=slots.indexOf(-1);
      }
    }
    return {view,act};
  }

  function mount(root,options) {
    const {kind,chapter=0,stage=0,seed=0,sound=()=>{},onWin,onMiss,onHint}=options;
    const level=options.level??(chapter===9 ? stage : chapter<2 ? 0 : chapter<6 ? 1 : 2);
    const puzzleSeed=seed^(chapter*104729+stage*877);
    const juice=kind==='juice';
    const title=juice?'果汁调配师':'宝石密码';
    const button=(key,body,disabled=false,big=false)=>'<button type="button" data-mix="'+key+'" class="ar-btn'+
      (big?' is-big':'')+'" '+(disabled?'disabled':'')+'>'+body+'</button>';
    const icon=name=>'<i>'+window.gIcon(name)+'</i>';
    const back='<i>'+svg(path('M40 14L7 45L40 73V54Q71 51 90 85Q88 31 40 32Z','#fff1ab','#70391a',7))+'</i>';
    root.innerHTML='<div class="ar-game mx-game mx-'+kind+'"><div class="ar-play"></div><div class="ar-note">'+
      '<div class="ar-head"><strong><span class="ar-title-ic">'+pic(kind)+'</span>'+title+'</strong><span class="ar-count"></span></div>'+
      '<div class="ar-rule"></div><div class="ar-info" role="status"></div><div class="ar-tools"></div><div class="ar-submit"></div></div></div>';
    const find=sel=>root.querySelector(sel), board=find('.ar-play');
    let won=false, sent=false, result={};
    const host={
      pass(message,detail={}) { won=true; result=detail; sound('win'); return message; },
      miss(message) { sound('ouch'); onMiss?.(); return message; }
    };
    const game=juice ? juiceGame(board,juicePuzzle(level,puzzleSeed),host) : gemGame(board,gemPuzzle(level,puzzleSeed),host);
    function paint(message,help=false) {
      const ui=game.view();
      find('.ar-count').textContent=won?'挑战成功':ui.counter;
      find('.ar-rule').textContent=ui.rule;
      find('.ar-info').textContent=message||ui.tip;
      find('.ar-info').classList.toggle('ar-helping',won||help);
      find('.ar-tools').innerHTML=won?'':'<div class="ar-mini">'+button('hint',icon('bulb')+'提示')+
        button('undo',back+'撤销',!ui.undo)+button('reset',icon('reset')+'重置',!ui.reset)+'</div>';
      find('.ar-submit').innerHTML=won ? button('done',icon('check')+'完成',false,true) : button('check',ui.submit,!ui.ready,true);
      board.inert=won;
      board.classList.toggle('mx-won',won);
    }
    root.onclick=e=>{
      const b=e.target.closest('[data-mix]');
      if(!b||b.disabled||!root.contains(b)) return;
      const key=b.dataset.mix;
      if(won) {
        if(key==='done'&&!sent) {sent=true; onWin(result);}
        return;
      }
      if(key==='hint') onHint?.();
      if(key!=='check'||!juice) sound(key==='hint'||key==='undo'||key==='reset'?'tap':'plant');
      paint(game.act(key),key==='hint');
    };
    paint();
  }
  const api={mount,pic,juicePuzzle,juiceClues,gemPuzzle,feedback,allCodes,narrow,gemClues};
  if(typeof window!=='undefined') window.GardenMix5=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})();
