// Three offline strategy games. The seed determines both the puzzle and tie breaks.
(() => {
  'use strict';
  const index = n => Array.from({length:n},(_,i)=>i);
  const kinds = ['bud','berry','mushroom','sun','cactus','acorn','blue','plum','house'];
  const flowers = ['芽芽','莓莓','魔法菇','太阳花','拳拳掌','橡果','蓝兽','毛球','树屋'];
  function field(size) {
    const width=size===4?2:3, height=size/width;
    const positions=index(size*size), row=i=>Math.floor(i/size), col=i=>i%size;
    const box=i=>Math.floor(row(i)/height)*height+Math.floor(col(i)/width);
    const peers=positions.map(i=>positions.filter(j=>j!==i && (row(i)===row(j)||col(i)===col(j)||box(i)===box(j))));
    const candidates=(grid,i)=>index(size).filter(v=>!peers[i].some(j=>grid[j]===v));
    const forced=grid=>grid.findIndex((v,i)=>v===-1&&candidates(grid,i).length===1);
    function deducible(puzzle) {
      const grid=puzzle.slice();
      while(grid.includes(-1)){
        const i=forced(grid);
        if(i<0)return false;
        grid[i]=candidates(grid,i)[0];
      }
      return true;
    }
    return {width,height,row,col,box,positions,peers,candidates,forced,deducible};
  }

  function random(seed) {
    let state = seed>>>0;
    return n => {
      state = (Math.imul(1664525,state)+1013904223)>>>0;
      return Math.floor(state / 4294967296 * n);
    };
  }

  function puzzle(kind,chapter,stage,seed,boardSize) {
    const rand = random(seed ^ (chapter+3)*8761 ^ (stage+1)*63181);
    const level = chapter===9 ? stage : chapter<2 ? 0 : chapter<6 ? 1 : 2;
    function shuffle(numbers) {
      for(let i=numbers.length-1; i>0; i--) {
        const j=rand(i+1);
        [numbers[i],numbers[j]]=[numbers[j],numbers[i]];
      }
      return numbers;
    }
    if (kind==='farm') {
      const heads = [5,10,18][level]+stage+rand([4,7,12][level]);
      const riders = level===2 ? 1+rand(3) : 0;
      const rabbits = riders+1+rand(heads-riders-2);
      return {heads, riders, feet:2*heads+2*rabbits-4*riders, level};
    }
    if (kind==='duel') {
      const limit = 2+level;
      const reverse = level===2 && (stage===2 || rand(2)===1);
      const rounds = 2+rand(2)+(stage===2?1:0);
      const total = rounds*(limit+1)+Number(reverse)+1+rand(limit);
      return {total,limit,reverse};
    }
    if (kind==='square') {
      const size=boardSize||4;
      const {width,height,positions,row,col,deducible}=field(size);
      const axis=group=>shuffle(index(size/group)).flatMap(i=>shuffle(index(group).map(k=>group*i+k)));
      const rows=axis(height),cols=axis(width),order=shuffle(index(size));
      const answer=positions.map(i=>{
        const r=rows[row(i)],c=cols[col(i)];
        return order[(width*(r%height)+Math.floor(r/height)+c)%size];
      });
      const given=answer.slice();
      const holes=size===4?[5,7,9][level]+(stage===2?1:0):size===6?16+rand(5):34+rand(7);
      for(const i of shuffle(positions.slice())){
        given[i]=-1;
        if(!deducible(given))given[i]=answer[i];
        if(given.filter(n=>n<0).length===holes)break;
      }
      return {answer,given,size};
    }
    throw new Error('未知的工坊项目 '+kind);
  }

  // Original chicken and rabbit stickers. Shared with the camp illustrations.
  function art(name) {
    const ink='#593225';
    const p=(d,fill,w=3.6)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
    const oval=(x,y,a,b,fill,w=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+fill+'" stroke="'+ink+'" stroke-width="'+w+'"/>';
    const eye=(x,y)=>oval(x,y,4.1,5.8,'#402636')+oval(x-1.3,y-2.3,1.6,1.8,'white');
    const cheeks=(x,y)=>oval(x,y,7.2,3.9,'#ff9383')+oval(120-x,y,7.2,3.9,'#ff9383');
    let body=oval(60,108,42,6,'#57320f38');
    if(name==='chick') {
      body+=p('M33 33Q20 13 42 17Q44 1 56 7Q64 8 64 20Q80 7 84 26L74 40Z','#ff594c')+
        oval(46,104,12,5,'#ff9419',3)+oval(74,104,12,5,'#ff9419',3)+
        p('M21 69 Q0 68 7 85 Q10 94 28 90 M94 70 Q115 53 113 71 Q111 85 94 87','#ffc42e')+
        p('M20 58 C20 10 100 12 100 59 Q110 104 62 104 Q8 105 20 58Z','#ffdb4d')+
        p('M21 72Q34 90 61 84 Q91 82 99 59 Q107 100 61 102 Q24 103 21 72Z','#ffb530',0)+
        oval(59,89,24,12,'#fff2a6')+
        p('M34 39Q43 29 54 32Q42 40 38 47Q29 52 34 39Z','#fff9ab',0)+
        cheeks(30,68)+eye(42,56)+eye(78,56)+
        p('M49 64Q60 51 71 64 Q61 82 49 64Z','#ff8c25',3)+
        p('M51 64Q60 61 69 64Q60 56 51 64Z','#ffd05a',0)+
        p('M31 80Q47 87 30 93','#ffcb3b',2.8);
    } else if(name==='rabbit') {
      body+=oval(98,87,11,10,'#fffef4',3)+
        p('M37 51C-3 5 32 -12 49 21L58 43L65 22C76 -11 113 5 83 48 Q109 60 96 85Q100 109 62 105Q15 108 23 78Q16 61 37 51Z','#fffdf3')+
        p('M39 42C16 14 31 7 43 24L51 40 M70 39C78 9 99 9 80 40','#ffaaa9',0)+
        p('M24 74Q40 93 66 89Q88 88 99 73Q94 105 68 103Q28 108 24 74Z','#ffd9c0',0)+
        oval(41,101,13,7,'#fffaea',3)+oval(77,101,13,7,'#fffaea',3)+
        p('M33 87Q39 76 48 87 M72 87Q80 77 87 87','none',2.7)+
        cheeks(31,75)+eye(43,64)+eye(77,64)+
        p('M53 70Q60 66 67 70 Q60 80 53 70Z','#fb877a',2.3)+
        p('M51 76Q55 82 60 76Q65 82 69 76','none',2.7)+
        p('M78 41L80 34 87 37 93 32 98 39 96 46 89 47 83 50Z','#fa7161',2.7)+
        oval(88,41,4,4,'#ffe047',2);
    } else return '';
    return '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
  }

  const icon = name => '<i>'+window.gIcon(name)+'</i>';
  const sprite = name => window.GardenArt.svg(name);
  const button = (cmd,text,disabled=false,attrs='') =>
    '<button type="button" data-work="'+cmd+'" '+attrs+(disabled?' disabled':'')+'>'+text+'</button>';

  // Common shell keeps the explanation visible until the player confirms.
  function mount(root,options) {
    const {kind,chapter,stage,seed,sound=()=>{},onWin,onMiss}=options;
    const size=options.free?[4,6,9][options.level]:4;
    const spec=puzzle(kind,chapter,stage,seed,size);
    if(options.two)spec.two=options.two;
    const titles={farm:'鸡兔同笼',duel:'橡果对决',square:'植物数独'};
    const stamps={farm:'book',duel:'swords',square:'sprout'};
    root.innerHTML='<div class="gw-game gw-'+kind+'"><div class="gw-play"></div>'+
      '<div class="gw-log"><div class="gw-title">'+icon(stamps[kind])+titles[kind]+'</div>'+
      '<div class="gw-rule"></div><div class="gw-controls"></div>'+
      '<div class="gw-feedback" role="status" aria-live="polite"></div><div class="gw-tools"></div></div></div>';
    const frame=root.firstElementChild;
    const get=name=>frame.querySelector('.gw-'+name);
    const play=get('play'), controls=get('controls');
    let won=false, busy=false;
    function note(message,tone='') {
      get('feedback').className='gw-feedback '+(tone?'gw-'+tone:'');
      get('feedback').textContent=message;
    }
    function tools(label='',blocked=false) {
      get('tools').innerHTML=won ? button('finish',icon('check')+'完成') :
        (options.two?'':button('hint',icon('bulb')+'提示',busy))+button('reset',icon('reset')+'重试',busy)+
        (label?button('test',label,busy||blocked):'');
    }
    const api={
      play,controls,note,tools,sound,
      rule(text){ get('rule').innerHTML=text; },
      waiting(value){ busy=value; },
      present(){ return frame===root.firstElementChild && root.isConnected; },
      win(message) {
        won=true;
        frame.classList.add('gw-won');
        frame.querySelectorAll('button').forEach(b=>b.disabled=true);
        note(message,'success'); tools(); sound('win');
      },
      miss(message) {
        note(message,'error'); sound('ouch');
        onMiss();
      }
    };
    const game={farm,duel,square}[kind](api,spec,seed);
    root.onclick=e=>{
      if(frame!==root.firstElementChild || busy) return;
      const b=e.target.closest('button[data-work]');
      if(!b || !frame.contains(b) || b.disabled) return;
      const cmd=b.dataset.work;
      if(won) {
        if(cmd==='finish') { b.disabled=true; onWin(api.result); }
        return;
      }
      if(cmd==='reset') { sound('tap'); game.reset(); }
      else if(cmd==='hint') { sound('tap'); game.hint(); }
      else { game.act(cmd); }
    };
    game.reset();
  }

  function farm(ui,{heads,riders,feet,level}) {
    const {play,controls,note,tools,sound}=ui;
    const totalFeet=feet+4*riders, rabbits=(totalFeet-2*heads)/2;
    let counts, hintStep, checked;
    ui.rule('鸡兔一共有 <b>'+heads+'</b> 只，'+(riders?'其中 <b>'+riders+'</b> 只兔子坐在车里。':'')+
      '草地上共有 <b>'+feet+'</b> 只脚。鸡和兔各有几只？');
    const names=['小鸡','兔子'];
    const panel = i => '<div class="gw-pen"><div class="gw-animal">'+art(i?'rabbit':'chick')+
      '</div><div class="gw-trait">'+names[i]+' · '+(i?4:2)+' 只脚</div><div class="gw-counter">'+
      button('less'+i,'−',counts[i]===0,'aria-label="减少一只'+names[i]+'"')+
      '<strong>'+counts[i]+'</strong>'+
      button('more'+i,'+',counts[i]===heads,'aria-label="增加一只'+names[i]+'"')+'</div></div>';
    const num = () => counts[0]+counts[1];
    function draw() {
      const ground=counts[0]*2+Math.max(0,counts[1]-riders)*4;
      play.innerHTML='<div class="gw-farm-data"><span>总只数 <b>'+num()+' / '+heads+'</b></span>'+
        '<span>草地上的脚 <b>'+(level===2&&!checked?'？':ground)+' / '+feet+'</b></span></div>'+
        '<div class="gw-pens">'+panel(0)+panel(1)+'</div>';
      controls.innerHTML=button('assume',icon('sprout')+'先假设全是鸡')+
        '<div class="gw-swap">'+button('toRabbit','鸡换兔',!counts[0])+
        (level?button('swap5','换 5 兔',counts[0]<5,'aria-label="五只鸡换成五只兔"'):'')+
        button('toChick','兔换鸡',!counts[1])+'</div>';
      tools('核对',checked||num()!==heads||counts[1]<riders);
    }
    function help() {
      if(num()<heads) note('先凑够 '+heads+' 只。点加号添动物，也可以先放满小鸡。');
      else if(counts[1]<riders) note('别忘了车上还有 '+riders+' 只兔子，先把它们也换出来。');
      else note('总只数够了！把一只鸡换成兔子，总脚数就会多 2。');
    }
    return {
      reset() { counts=[0,0]; hintStep=0; checked=false; draw(); help(); },
      hint() {
        const clues=[
          riders?'把车上的脚也算进来，一共有 '+feet+' + '+riders+' × 4 = '+totalFeet+' 只脚。':'一只鸡有两只脚。假设全是鸡，应该有几只脚？',
          '全是鸡就有 '+heads+' × 2 = '+heads*2+' 只脚，比实际少了 '+rabbits*2+' 只脚。',
          '每把一只鸡换成兔子，多 2 只脚。要多 '+rabbits*2+' 只脚，需要换几只？',
        ];
        note(clues[Math.min(2,hintStep++)],'hint');
      },
      act(cmd) {
        if(cmd==='test') {
          checked=true;
          draw();
          if(counts[1]===rabbits) {
            ui.win((riders?'算上车里的脚共 '+totalFeet+' 只。':'')+
              '全是鸡会少 '+(totalFeet-heads*2)+' 只脚。每换一只多 2 只脚，所以有 '+rabbits+' 只兔、'+(heads-rabbits)+' 只鸡。');
          } else {
            ui.miss('现在草地上的脚'+(counts[1]<rabbits?'少':'多')+'了 '+2*Math.abs(counts[1]-rabbits)+' 只。试着换一换。');
          }
          return;
        }
        if(cmd==='assume') counts=[heads,0];
        else if(cmd==='toRabbit'){ counts[0]--; counts[1]++; }
        else if(cmd==='swap5'){ counts[0]-=5; counts[1]+=5; }
        else if(cmd==='toChick'){ counts[1]--; counts[0]++; }
        else {
          const who=+cmd.slice(-1), delta=cmd.startsWith('more')?1:-1;
          if(delta>0 && num()===heads) counts[1-who]--;
          counts[who]+=delta;
        }
        checked=false; sound('plant'); draw(); help();
      }
    };
  }

  // Leave a multiple of (limit + 1), or one more when taking the last loses.
  function strategy(n,limit,reverse) { return (n-Number(reverse))%(limit+1); }

  function duel(ui,{total,limit,reverse,two},seed) {
    const {play,controls,note,tools,sound}=ui;
    const group=limit+1;
    const cols=total<=10?5:total<=18?6:7;
    play.style.setProperty('--gw-cols',cols);
    play.style.setProperty('--gw-rows',Math.ceil(total/cols));
    let left,history,thinking,lost;
    const rand=random(seed+931);
    const first=strategy(total,limit,reverse);
    const names=two?['芽芽队','紫球队']:['你','小怪'];
    const turn=i=>((two||1)-1+i)%2;
    ui.rule('一共有 <b>'+total+'</b> 颗橡果。'+names[turn(0)]+'先拿，每次拿 <b>1～'+limit+'</b> 颗。'+
      '<strong>拿到最后一颗的'+(reverse?'输':'赢')+'！</strong>');
    function draw() {
      const scores=[0,0];
      history.forEach((v,i)=>scores[turn(i)]+=v);
      const side=(i,name,pic)=>'<div class="gw-side"><i>'+sprite(pic)+'</i><b>'+name+' · '+scores[i]+'</b></div>';
      play.innerHTML='<div class="gw-arena">'+side(0,names[0],'bud')+
        '<div class="gw-left">还剩 <b>'+left+'</b> 颗</div>'+side(1,names[1],'plum')+'</div>'+
        '<div class="gw-pile">'+index(total).map(i=>'<i class="'+(i<left?'':'gw-gone')+'">'+
          (i<left?sprite('acorn'):'')+'</i>').join('')+'</div>'+
        '<div class="gw-history">'+(history.length? history.slice(two?-3:-4).map((n,i,arr)=>
          '<span>'+names[turn(i+history.length-arr.length)]+'拿 '+n+'</span>').join(''):two?'轮流取果，看看哪队能赢！':'先想一想，要留几颗给小怪？')+'</div>';
      controls.innerHTML=index(limit).map(i=>button('take'+(i+1),'拿 '+(i+1)+' 颗',thinking||lost||i>=left)).join('');
      ui.waiting(thinking); tools();
    }
    function finish(playerTookLast) {
      const victory=reverse!==playerTookLast;
      if(victory) {
        ui.win('先拿 '+first+' 颗，留 '+(total-first)+' 颗。之后和小怪每轮合拿 '+group+' 颗，'+
          (reverse?'就会留最后一颗给它。':'最后一颗就是你的。'));
      } else {
        lost=true; draw();
        ui.miss((reverse?'你拿到了最后一颗。':'最后一颗被小怪拿走了。')+'点重试，先想怎样凑成 '+group+'。');
      }
    }
    function move(n,player) {
      left-=n; history.push(n);
      thinking=!two&&player && left>0;
      draw(); sound(player?'plant':'hit');
      if(two){
        if(left===0){
          const winner=names[turn(history.length-1+Number(reverse))];
          ui.result={winner};
          ui.win(names[turn(history.length-1)]+'拿到最后一颗，'+winner+'获胜！');
        }else note('轮到'+names[turn(history.length)]+'。还剩 '+left+' 颗。','hint');
        return;
      }
      if(left===0) { finish(player); return; }
      if(player) {
        note('小怪在想该拿几颗……');
        setTimeout(reply,window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:540);
      } else {
        note('小怪拿了 '+n+' 颗。现在轮到你了！');
      }
    }
    function reply() {
      if(!ui.present()||!thinking) return;
      if(play.closest('[hidden]')) { setTimeout(reply,350); return; }
      const best=strategy(left,limit,reverse);
      move(best || 1+rand(Math.min(left,limit)),false);
    }
    return {
      reset() {
        history=[]; left=total; lost=false; thinking=false;
        draw(); note(two?'双人轮流拿。轮到'+names[turn(0)]+'！':'轮到你了！选一个按钮拿走橡果。');
      },
      hint() {
        const take=strategy(left,limit,reverse);
        if(lost) note('重试时先拿 '+first+' 颗，之后和小怪每轮合拿 '+group+' 颗。','hint');
        else if(!take) note('这一步已没有必胜拿法。重试时先拿 '+first+' 颗，再和小怪凑 '+group+'。','hint');
        else if(take===left) note('现在可以把剩下的橡果全部拿走！','hint');
        else note('拿 '+take+' 颗，留 '+(left-take)+' 颗。'+(left-take===1?'小怪只能拿最后一颗。':
          '接下来和小怪每轮合拿 '+group+' 颗。'),'hint');
      },
      act(cmd) { if(!lost&&!thinking && cmd.startsWith('take')) move(+cmd.slice(-1),true); }
    };
  }

  function square(ui,{answer,given,size}) {
    const {play,controls,note,tools,sound}=ui;
    const {width,height,positions,row,col,box,peers,forced,candidates}=field(size);
    let grid, active, checked, pencils=false,marks;
    play.closest('.gw-square').dataset.size=size;
    const empty=()=>grid.filter(v=>v===-1).length;
    const editable=i=>given[i]<0;
    const conflict=i=>grid[i]!==-1 && peers[i].some(j=>grid[j]===grid[i]);
    const label=i=>'第 '+(row(i)+1)+' 行第 '+(col(i)+1)+' 列';
    ui.rule('<b>'+size+' × '+size+'</b> 数独 · 每行、每列、每块 '+height+' × '+width+' 小田里，图案不能重复。');
    function draw() {
      play.innerHTML='<div class="gw-grid" style="--dim:'+size+'">'+positions.map(i=>{
        const classes=['gw-cell', editable(i)?'gw-open':'gw-given',i===active?'gw-active':'',
          conflict(i)?'gw-conflict':'',(Math.floor(row(i)/height)+Math.floor(col(i)/width))%2?'':'gw-moss',
          row(i)%height===0&&row(i)?'gw-rowbreak':'',col(i)%width===0&&col(i)?'gw-colbreak':''].join(' ');
        const notes=[...marks[i]].sort().map(v=>'<span>'+sprite(kinds[v])+'</span>').join('');
        const content=grid[i]>=0?sprite(kinds[grid[i]]):notes?'<div class="gw-marks">'+notes+'</div>':'<b>+</b>';
        return button('cell'+i,content,!editable(i),
          'class="'+classes+'" aria-label="'+label(i)+'，'+(flowers[grid[i]]||'空地')+'" aria-pressed="'+(i===active)+'"');
      }).join('')+'</div>';
      controls.innerHTML='<div class="gw-seeds">'+kinds.slice(0,size).map((name,i)=>
        button('seed'+i,'<i>'+sprite(name)+'</i><span>'+flowers[i]+'</span>',false,'aria-label="种下'+flowers[i]+'"')).join('')+
        '</div><div class="gw-erase"><span>还剩 <b>'+empty()+'</b> 格</span>'+button('pencil',pencils?'标记中':'做标记',false,'aria-pressed="'+pencils+'"')+button('erase','移除',grid[active]<0&&!marks[active]?.size)+'</div>';
      tools('核对',checked||empty()>0);
    }
    function selectNext() {
      const order=positions.map(i=>(active+i+1)%(size*size));
      const next=order.find(i=>grid[i]===-1);
      if(next!==undefined) active=next;
    }
    function guide() {
      const error=positions.find(i=>grid[i]>=0 && grid[i]!==answer[i]);
      if(error!==undefined) {
        active=error; draw();
        note(label(active)+'的植物需要调整。先移除它，再看看行、列和小田。','hint');
        return;
      }
      if(!empty()) { note('已经种满了，点核对检查吧！'); return; }
      active=forced(grid);
      pencils=false;
      draw();
      const n=answer[active];
      note(label(active)+'只能种'+flowers[n]+'。同行、同列或同块小田已排除其他图案。','hint');
    }
    return {
      reset() {
        marks=positions.map(()=>new Set());pencils=false;
        grid=given.slice(); active=grid.indexOf(-1); checked=false; draw();
        note('点空格再选图案。点「做标记」可记下候选，再点一次恢复种植。');
      },
      hint:guide,
      act(cmd) {
        if(cmd==='test') {
          checked=true;
          const wrong=positions.find(i=>editable(i)&&conflict(i));
          if(wrong===undefined) {
            active=-1; draw();
            ui.win('每个格子都能用排除法解开。把同行、同列和同一块小田已有的植物排除，剩下的就是答案。');
          } else {
            active=wrong; draw(); ui.miss('红框里的植物重复了。换一种，或点提示检查。');
          }
          return;
        }
        if(cmd==='pencil'){
          pencils=!pencils;draw();note(pencils?'标记模式 · 点图案添加或取消候选。':'种植模式 · 选图案填入格子。');return;
        }
        if(cmd.startsWith('cell')) { active=+cmd.slice(4); sound('tap'); }
        else {
          checked=false;
          const v=+cmd.slice(4);
          if(pencils&&cmd!=='erase'){
            if(grid[active]>=0)return note('先点一个空格，再标记候选。');
            const here=marks[active];
            if(here.has(v))here.delete(v);
            else if(candidates(grid,active).includes(v))here.add(v);
            else return note('这一行、列或小田已有这个图案。');
            draw();note('标记好后点「标记中」恢复种植。');return;
          }
          marks[active].clear();
          grid[active]=cmd==='erase'?-1:v;
          if(cmd!=='erase'&&!conflict(active)) selectNext();
          sound('plant');
        }
        draw();
        if(positions.some(conflict)) note('红框里有重复的植物。点浅色格可以重新种。','error');
        else note(empty()?label(active)+'已选中，看看哪一种还没出现？':'每块小田都种好了，点核对吧！');
      }
    };
  }

  window.GardenWorkshop={mount,art,puzzle,strategy,field};
})();
