(() => {
  const $=s=>document.querySelector(s);
  const chapters=[
    {type:'canal',title:'引水开花',hero:'bud',icon:'sprout',
      goal:'山泉断流了。接通水渠，让两朵太阳花都喝到水，结出光果。',
      how:'点一块水渠，顺时针转四分之一圈。蓝色的水会沿着接好的路流动。',reward:'太阳花结出六筐光果，快把它们运去码头！'},
    {type:'cargo',title:'光果装船',hero:'berry',icon:'map',
      goal:'灯塔等着补充能量。每艘船装三筐光果，重量要刚好达到载重。',
      how:'点筐再点船，也可以拖过去。点船上的筐就能取回。',reward:'两艘船顺利靠岸，光果点亮了海边的光源。'},
    {type:'beacon',title:'点亮灯塔',hero:'sun',icon:'lantern',
      goal:'海雾挡住了归途。让光束穿过三颗星星，再照进灯塔的窗口。',
      how:'点圆镜改变方向，观察光束在哪里转弯。金色的星星已经点亮。',reward:'灯塔亮了！借着你引来的这束光，小船终于回家了。'}
  ];
  const state=[null,null,null],finished=new Set();
  let level=0,variant=0,enabled=true,ctx;
  const icon=k=>'<i>'+gIcon(k)+'</i>';
  function sound(k='tap'){
    if(!enabled||!window.AudioContext)return;
    try{
      ctx ||= new AudioContext();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const [a,b,d]=({tap:[580,450,.07],plant:[330,840,.15],win:[520,1390,.42],ouch:[220,119,.12]})[k]||[440,650,.08];
      const at=ctx.currentTime,o=ctx.createOscillator(),v=ctx.createGain();
      o.type='sine';o.frequency.setValueAtTime(a,at);o.frequency.exponentialRampToValueAtTime(b,at+d);
      v.gain.setValueAtTime(.001,at);v.gain.linearRampToValueAtTime(.062,at+.012);v.gain.exponentialRampToValueAtTime(.001,at+d);
      o.connect(v);v.connect(ctx.destination);o.start(at);o.stop(at+d+.02);
    }catch{}
  }
  function nav(){
    $('nav').innerHTML=chapters.map((c,i)=>'<button data-hop="'+i+'" aria-pressed="'+(level===i)+'" class="'+
      (finished.has(i)?'cleared':'')+'">'+icon(finished.has(i)?'check':c.icon)+'<span>'+c.title+'</span></button>').join('');
  }
  function paint(){
    const s=state[level],c=chapters[level],all=finished.size===3;
    document.body.dataset.chapter=c.type;
    $('#stage').replaceChildren(s.node);
    $('#host').innerHTML=GardenArt.svg(s.won?'acorn':c.hero);
    $('#chapter').textContent=s.won?(all?'全岛通关':'任务完成'):'第 '+(level+1)+' 关 / 3';
    $('#heading').textContent=s.won?(all?'点亮归途！':c.title+'！'):c.title;
    $('#task').textContent=s.won?s.result:c.goal;
    $('#note').textContent=s.won?(all?chapters[2].reward:c.reward):s.message;
    $('#controls').hidden=s.won;
    $('#next').hidden=!s.won;
    $('#next').textContent=all?'换一组再玩':('前往'+chapters[nextIndex()].title+' ›');
    $('aside').classList.toggle('won',s.won);
    nav();
  }
  const nextIndex=()=>[1,2,3].map(n=>(level+n)%3).find(i=>!finished.has(i));
  function go(i){
    level=i;
    if(state[i])return paint();
    const c=chapters[i],node=document.createElement('div');
    node.className='harbor-scene '+c.type;
    const s=state[i]={node,won:false,message:c.how};
    paint();
    const say=text=>{s.message=text;if(state[level]===s&&!s.won)$('#note').textContent=text;};
    const win=text=>{
      if(s.won||s!==state[i])return;
      finished.add(i);s.won=true;s.result=text;node.inert=true;
      if(state[level]===s){sound('win');paint();}
      else if(state[level]?.won)paint();
      else nav();
    };
    s.game=Harbor[c.type](node,{win,say,sound,variant});
  }
  const audioIcon=()=>{
    $('#sound').innerHTML=gIcon(enabled?'sound':'mute');
    $('#sound').setAttribute('aria-label',enabled?'关闭音效':'开启音效');
  };
  $('#mark').innerHTML=gIcon('lantern');
  audioIcon();
  $('#sound').onclick=()=>{enabled=!enabled;audioIcon();sound();};
  $('#hint').innerHTML=icon('bulb')+'提示';
  $('#reset').innerHTML=icon('reset')+'重来';
  $('#undo').innerHTML='<i><svg viewBox="0 0 64 64"><path d="M5 26 29 6V18Q61 17 58 55Q50 36 29 37V48Z" fill="#fff6c6" stroke="#6e3616" stroke-width="5" stroke-linejoin="round"/></svg></i>撤销';
  for(const name of ['hint','undo','reset'])$('#'+name).onclick=()=>{
    const s=state[level];if(s.won)return;
    if(name==='reset')$('#note').textContent=s.message=chapters[level].how;
    s.game[name]();sound();
  };
  $('nav').onclick=e=>{const b=e.target.closest('[data-hop]');if(b){sound();go(+b.dataset.hop);}};
  $('#next').onclick=()=>{
    sound('plant');
    if(finished.size===3){finished.clear();state.fill(null);variant++;go(0);}
    else go(nextIndex());
  };
  go(0);
})();
