// A mirror changes the path of the live beam. Layouts list mirrors in solution order for hints.
(() => {
  const charts=[
    {mirrors:[[1,3,1],[1,1,1],[3,1,0],[3,2,0],[4,2,1],[4,0,1]],stars:[[1,2],[2,1],[4,1]],flips:[1,2,4,5]},
    {mirrors:[[0,3,1],[0,0,1],[2,0,0],[2,2,0],[4,2,1],[4,0,1]],stars:[[0,1],[1,0],[3,2]],flips:[0,1,3,4,5]},
    {mirrors:[[0,3,1],[0,1,1],[3,1,0],[3,3,1],[2,3,0],[2,0,1]],stars:[[0,2],[3,2],[2,2]],flips:[1,2,3,4,5]}
  ];
  const X=x=>130+x*100, Y=y=>94+y*100;
  const dots=Array.from({length:95},(_,i)=>
    '<circle cx="'+((i*167+19)%740)+'" cy="'+((i*i*13+7)%366)+'" r="'+(i%4*.48+.65)+'" opacity="'+(.25+i%5*.1)+'"/>').join('');
  const sea=Array.from({length:48},(_,i)=>
    '<path d="M'+(i*167%740)+' '+(448+i*47%96)+' q8 5 '+(17+i%5*4)+' 0"/>').join('');
  const sky=`
    <defs>
      <linearGradient id="bc-sky" x2="0" y2="1">
        <stop stop-color="#17174c"/><stop offset=".65" stop-color="#325496"/><stop offset="1" stop-color="#e5a5bf"/>
      </linearGradient>
      <linearGradient id="bc-sea" x2="0" y2="1">
        <stop stop-color="#3fb9d6"/><stop offset="1" stop-color="#115193"/>
      </linearGradient>
      <linearGradient id="bc-tower"><stop stop-color="#ffe4ae"/><stop offset=".4" stop-color="#fffbe5"/><stop offset="1" stop-color="#c79e89"/></linearGradient>
      <radialGradient id="bc-light"><stop stop-color="#fff9ae"/><stop offset="1" stop-color="#ffb800" stop-opacity="0"/></radialGradient>
      <linearGradient id="bc-cast"><stop stop-color="#fffad1" stop-opacity="0"/><stop offset="1" stop-color="#fffad1" stop-opacity=".89"/></linearGradient>
    </defs>
    <path fill="url(#bc-sky)" d="M0 0H740V460H0Z"/>
    <g fill="#fffeeb">${dots}</g>
    <circle cx="47" cy="56" r="60" fill="url(#bc-light)" opacity=".28"/>
    <path d="M54 25A30 30 0 1 0 77 68Q37 76 54 25" fill="#ffefac"/>
    <path d="M0 393Q85 343 181 390T340 379T515 390Q621 344 740 321V460H0" fill="#655e9f"/>
    <path d="M0 410Q60 372 130 413Q260 362 425 418Q630 380 740 348V450H0" fill="#2f4c86"/>
    <path d="M0 440H740V540H0Z" fill="url(#bc-sea)"/>
    <g stroke="#aaeff7" stroke-width="3.5" opacity=".54" fill="none" stroke-linecap="round">${sea}</g>
    <g stroke="#172849" stroke-width="5" stroke-linejoin="round">
      <path d="M517 454L555 408 592 391 655 379 740 385V468Z" fill="#425684"/>
      <path d="M546 421Q549 398 573 401Q568 370 600 378L705 371Q732 340 751 362V429Q661 404 546 421" fill="#3f907f"/>
      <path d="M581 390L620 135H680L714 390Q650 405 581 390" fill="url(#bc-tower)"/>
      <path d="M611 196Q648 205 687 196L695 251Q652 261 602 251Z M593 317Q654 328 704 317L710 351Q653 363 588 351Z" fill="#e55c4c" stroke="none"/>
      <path d="M633 397V360A17 17 0 0 1 667 360V397Z" fill="#7f4738"/>
      <circle cx="650" cy="287" r="17" fill="#437296"/><circle cx="645" cy="282" r="6" fill="white" stroke="none"/>
      <rect x="617" y="61" width="66" height="69" rx="4" fill="#487098"/>
      <path d="M602 64L650 25 698 64Z" fill="#ed6c51"/>
      <path d="M617 57L650 32 638 57" fill="#ffbe75" stroke="none"/>
      <path d="M650 25V11"/><circle cx="650" cy="13" r="7" fill="#ffca41"/>
      <rect x="600" y="124" width="100" height="19" rx="7" fill="#f38a4f"/>
      <circle cx="650" cy="94" r="16" fill="#9ce5f5"/>
    </g>
    <g class="bc-end">
      <path d="M650 94L-20 -94V81Z" fill="url(#bc-cast)"/>
      <circle cx="650" cy="94" r="105" fill="url(#bc-light)"/>
      <circle cx="650" cy="94" r="18" fill="#fffcd0"/>
    </g>
    <g class="bc-boat" stroke="#3d324d" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
      <path d="M235 498H336L317 518H257Z" fill="#da7243"/>
      <path d="M278 498V448L245 488H278M290 455V488H318Z" fill="#fff6c9"/>
      <path d="M278 449L304 442 278 437Z" fill="#f46858"/>
      <path d="M233 518Q282 524 339 518" fill="none" stroke="#aeedfa" stroke-width="4"/>
    </g>
    <path d="M130 94H530M130 194H530M130 294H530M130 394H530M130 94V394M230 94V394M330 94V394M430 94V394M530 94V394"
      fill="none" stroke="#b1f2ff" stroke-width="3" stroke-opacity=".36" stroke-linecap="round" stroke-dasharray="2 12"/>
    <g class="bc-rays" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <polyline stroke="#ffb83b" stroke-width="24" opacity=".27"/>
      <polyline stroke="#ffb62e" stroke-width="13"/>
      <polyline stroke="#fff2a6" stroke-width="8"/>
      <polyline class="bc-flow" stroke="#fff" stroke-width="6" stroke-dasharray="8 44"/>
    </g>
    <g transform="translate(50 394)">
      <path d="M-42 43L-32 12H32L42 43Z" fill="#a55e3e" stroke="#452751" stroke-width="5"/>
      <circle r="64" fill="url(#bc-light)"/>
      <path d="M0 -36L10 -24 26 -26 24 -10 36 0 24 10 26 26 10 24 0 36 -10 24 -26 26 -24 10 -36 0 -24 -10 -26 -26 -10 -24Z" fill="#ffb42d" stroke="#ad571c" stroke-width="4"/>
      <circle r="20" fill="#fffc92" stroke="#fff9c4" stroke-width="4"/>
      <path d="M-9 -5v4M9 -5v4M-4 6q4 5 8 0" stroke="#74431e" fill="none" stroke-width="4" stroke-linecap="round"/>
    </g>`;
  const mirror=`<svg viewBox="0 0 90 90" aria-hidden="true">
    <circle cx="45" cy="45" r="42" fill="#d47b2b" stroke="#502d23" stroke-width="5"/>
    <circle cx="45" cy="42" r="38" fill="#ffc949" stroke="#ffe798" stroke-width="3"/>
    <circle cx="45" cy="44" r="31" fill="#195184" stroke="#92451a" stroke-width="3"/>
    <g class="bc-turn">
      <path d="M24 24L66 66" stroke="#142544" stroke-width="23" stroke-linecap="round"/>
      <path d="M24 24L66 66" stroke="#5ddbee" stroke-width="16" stroke-linecap="round"/>
      <path d="M26 21L68 63" stroke="#efffff" stroke-width="7" stroke-linecap="round"/>
      <path d="M38 49L49 38M47 57L57 47" stroke="#fff" stroke-width="4" opacity=".7"/>
    </g>
  </svg>`;
  function star([x,y],on){
    return '<g transform="translate('+X(x)+' '+Y(y)+')">'+
      (on?'<circle r="51" fill="url(#bc-light)"/>':'')+
      '<path d="M0 -28L9 -10 29 -8 15 6 18 26 0 17 -18 26 -15 6 -29 -8 -9 -10Z" fill="'+(on?'#ffdc30':'#415993')+
      '" stroke="'+(on?'#fff9ae':'#b2e7ff')+'" stroke-width="4" stroke-linejoin="round"/>'+
      '<path d="M-6 -3v4M6 -3v4" stroke="'+(on?'#89400a':'#b2e7ff')+'" stroke-width="4" stroke-linecap="round"/></g>';
  }

  window.Harbor.beacon=function(root,{win,say,sound,variant=0}){
    const {mirrors,stars,flips}=charts[variant%charts.length];
    const init=mirrors.map((m,i)=>m[2]^Number(flips.includes(i)));
    const turns=init.slice(),moves=[];
    root.innerHTML='<svg class="bc-view" viewBox="0 0 740 540" preserveAspectRatio="none" aria-hidden="true">'+sky+
      '<g class="bc-stars"></g></svg>'+mirrors.map(([x,y],i)=>
        '<button data-mirror="'+i+'" style="left:'+X(x)/7.4+'%;top:'+Y(y)/5.4+'%">'+mirror+'</button>').join('');
    const buttons=Array.from(root.querySelectorAll('[data-mirror]'));
    function draw(tell=true){
      const path=['50,394'],lit=new Set(),active=new Set(),visited=new Set();
      let x=-1,y=3,dx=1,dy=0,target=false;
      // Follow a ray until it leaves the grid or reaches a previously traced directed edge.
      while(true){
        x+=dx;y+=dy;
        if(x<0||y<0||x>4||y>3){
          target=x===5&&y===0;
          path.push([target?650:x<0?-2:x>4?590:X(x),y<0?-2:y>3?543:Y(y)].join(','));
          break;
        }
        const key=[x,y,dx,dy].join(',');
        if(visited.has(key))break;
        visited.add(key);
        const s=stars.findIndex(p=>p[0]===x&&p[1]===y);
        if(s!==-1)lit.add(s);
        const i=mirrors.findIndex(p=>p[0]===x&&p[1]===y);
        if(i===-1)continue;
        path.push([X(x),Y(y)].join(','));
        active.add(i);
        [dx,dy]=turns[i]?[-dy,-dx]:[dy,dx];
      }
      for(const line of root.querySelectorAll('polyline'))line.setAttribute('points',path.join(' '));
      root.querySelector('.bc-stars').innerHTML=stars.map((pos,i)=>star(pos,lit.has(i))).join('');
      buttons.forEach((b,i)=>{
        const [c,r]=mirrors[i];
        b.classList.remove('bc-tip');
        b.classList.toggle('bc-slash',!!turns[i]);
        b.classList.toggle('bc-on',active.has(i));
        b.setAttribute('aria-label','第'+(r+1)+'行第'+(c+1)+'列，'+(turns[i]?'右上':'右下')+'斜镜，'+(active.has(i)?'有光':'无光'));
      });
      if(target&&lit.size===stars.length){
        root.classList.add('bc-home');
        win('三颗星星都亮了，光束正好照进了灯塔！');
      }else if(tell){
        say(target?'光到了灯塔，还差 '+(3-lit.size)+' 颗星星。换条路试试。':
          lit.size===3?'三颗星星全亮了！把光引向灯塔的圆窗。':
          '点亮了 '+lit.size+' / 3 颗星星。看看哪面镜子能把光送往下一颗星。');
      }
    }
    buttons.forEach((b,i)=>b.onclick=()=>{
      moves.push(i);turns[i]^=1;sound('plant');draw();
    });
    draw(false);
    return {
      hint(){
        const i=mirrors.findIndex((m,j)=>m[2]!==turns[j]);
        if(i<0)return;
        buttons.forEach((b,j)=>b.classList.toggle('bc-tip',i===j));
        say('点一下白圈里的镜子，看看光线会转向哪里。');
      },
      undo(){
        if(!moves.length)return say('还没有转过镜子，试试点一面圆镜。');
        turns[moves.pop()]^=1;draw();
      },
      reset(){moves.length=0;turns.splice(0,turns.length,...init);draw(false);}
    };
  };
})();
