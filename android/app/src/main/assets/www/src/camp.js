(() => {
  'use strict';
  const art=name=>['rabbit','chick'].includes(name)?GardenWorkshop.art(name):GardenArt.svg(name);
  const icon=name=>'<i>'+gIcon(name)+'</i>';
  const scale='<svg viewBox="0 0 172 128" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" stroke="#64371c" stroke-width="5">'+
    '<path d="M84 15V108" stroke-width="15"/><path d="M84 14V108" stroke="#ffdc58" stroke-width="7"/>'+
    '<path d="M53 104H115L126 118H42Z" fill="#ffae32"/><path d="M25 40L147 18" stroke-width="14"/><path d="M25 39L147 17" stroke="#fdc347" stroke-width="6"/>'+
    '<path d="M6 85L29 39 52 85ZM119 64L141 19 165 64Z" fill="none" stroke-width="3"/>'+
    '<path d="M4 83H56Q30 122 4 83ZM115 63H168Q143 103 115 63Z" fill="#ffba3e"/>'+
    '<circle cx="84" cy="28" r="15" fill="#fff17e"/><circle cx="84" cy="28" r="6" fill="#ff9c2f" stroke="none"/></svg>';
  const games=[
    {key:'scale',name:'天平寻宝',brief:'称一称，找出特别的橡果',tip:'用天平找出唯一的特殊果子',pic:()=>scale+'<span>'+art('acorn')+'</span>'},
    {key:'trail',name:'林间寻路',brief:'步数有限，别走回头路',tip:'收齐宝物，带芽芽回家',pic:()=>gIcon('map')+'<span>'+art('bud')+'</span>'},
    {key:'chests',name:'真假宝箱',brief:'谁在说真话？找出藏金处',tip:'找出藏宝箱和说真话的木牌',pic:()=>GardenChests.art('#d85143',true)+'<span>'+gIcon('star')+'</span>'},
    {key:'farm',name:'鸡兔同笼',brief:'数头和脚，找出小动物',tip:'头和脚的总数都要刚好对上',pic:()=>GardenWorkshop.art('rabbit')+'<span>'+GardenWorkshop.art('chick')+'</span>'},
    {key:'river',name:'小船渡河',brief:'安排乘客，安全送到对岸',tip:'留在岸上的伙伴也要安全',pic:()=>boat},
    {key:'square',name:'植物数独',brief:'每块田里不能重样',tip:'每行、每列和每块田都不能重复',pic:()=>'<b class="sudoku-icon">'+['berry','sun','bud','mushroom'].map(art).join('')+'</b>'},
    {key:'sticks',name:'火柴魔法',brief:'移动一根，修好等式',tip:'移一根火柴，让等式成立',pic:()=>matches},
    {key:'color',name:'彩虹地图',brief:'相邻区域涂不同颜色',tip:'让共用边界的区域颜色不同',pic:()=>palette},
    {key:'duel',name:'橡果对决',brief:'轮流取果，发现必胜方法',tip:'先看谁拿到最后一颗会赢',pic:()=>art('plum')+'<span>'+art('acorn')+'</span>'},
    {key:'twentyfour',name:'二十四点',brief:'四张牌，算出 24',tip:'用加减乘除把四张牌算成 24',pic:()=>pic24},
    {key:'nonogram',name:'数织花园',brief:'按行列数字涂出图案',tip:'行列数字表示连续涂色的格数',pic:()=>picNono},
    {key:'pour',name:'量杯倒水',brief:'两只杯子量出目标水量',tip:'倒来倒去，量出正好目标升数',pic:()=>picPour},
    {key:'mirror',name:'对称补全',brief:'照着对称轴补齐图案',tip:'让对称轴两边的图案完全重合',pic:()=>picMirror},
    {key:'bridge',name:'提灯过桥',brief:'安排顺序，全队最快过桥',tip:'每次最多两位，按慢的那位计时',pic:()=>picBridge},
    {key:'fence',name:'篱笆花圃',brief:'拉动篱笆，围出花圃',tip:'数一数，围好花圃能种几株花？',pic:()=>window.GardenMeadow5.pic('fence')},
    {key:'bee',name:'蜜蜂编程',brief:'编排指令，采蜜回家',tip:'排好方向指令，让蜜蜂采蜜回家',pic:()=>window.GardenMeadow5.pic('bee')},
    {key:'tangram',name:'七巧花园',brief:'转动拼块，拼出剪影',tip:'试试旋转、翻面，把拼块放进轮廓',pic:()=>window.GardenPieces5.pic('tangram')},
    {key:'gems',name:'宝石密码',brief:'根据线索排列宝石',tip:'用每次尝试的线索推断宝石顺序',pic:()=>window.GardenMix5.pic('gems')},
    {key:'juice',name:'果汁调配师',brief:'看懂配方，调出果汁',tip:'看看订单，每种水果要加几份？',pic:()=>window.GardenMix5.pic('juice')},
    {key:'push',name:'仓鼠搬家',brief:'帮小仓鼠推箱入位',tip:'箱子只能推，小心不要推到死角',pic:()=>window.GardenPieces5.pic('push')}
  ];
  const boat='<svg viewBox="0 0 120 115" stroke="#613823" stroke-linejoin="round" stroke-width="4"><path d="M60 9V89" stroke-width="7"/><path d="M62 7L85 15L62 24Z" fill="#fe6459"/><path d="M53 20L11 68Q30 62 53 69Z" fill="#fff3bd"/><path d="M68 31Q99 51 101 74Q83 66 68 72Z" fill="#ffbf4e"/><path d="M6 76Q48 86 115 75L94 100H25Z" fill="#da7931"/><path d="M10 98Q23 89 35 98T60 98T85 98T110 98" stroke="#227fa1" stroke-linecap="round" fill="none" stroke-width="9"/></svg>';
  const matches='<svg viewBox="0 0 120 115" stroke="#75321e" stroke-width="4">'+[0,1,2].map(i=>'<g transform="rotate('+(i*32-32)+' 60 75)"><rect x="55" y="20" width="10" height="87" rx="4" fill="#ffde7b"/><ellipse cx="60" cy="22" rx="10" ry="15" fill="#ef5140"/></g>').join('')+'</svg>';
  const palette='<svg viewBox="0 0 120 115" stroke="#713919" stroke-width="4" stroke-linejoin="round"><path d="M10 33L43 12L64 47L26 68L8 59Z" fill="#ff8969"/><path d="M43 12L92 15L110 47L85 64L64 47Z" fill="#ffc737"/><path d="M26 68L64 47L85 64L72 103L37 94Z" fill="#69d984"/><path d="M85 64L110 47L106 91L72 103Z" fill="#62c6f9"/></svg>';
  const pic24='<svg viewBox="0 0 120 110" stroke="#6a3a1c" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    '<g transform="rotate(-9 38 58)"><rect x="10" y="30" width="40" height="56" rx="9" fill="#fff6cf"/><text x="30" y="67" font-size="27" font-weight="900" fill="#6a3a1c" stroke="none" text-anchor="middle" font-family="Trebuchet MS,Arial,sans-serif">6</text></g>'+
    '<g transform="rotate(8 82 58)"><rect x="70" y="28" width="40" height="56" rx="9" fill="#ffd979"/><text x="90" y="65" font-size="27" font-weight="900" fill="#6a3a1c" stroke="none" text-anchor="middle" font-family="Trebuchet MS,Arial,sans-serif">4</text></g>'+
    '<circle cx="60" cy="58" r="16" fill="#ff9d32"/><path d="M53 51L67 65M67 51L53 65" stroke="#fff8cc" stroke-width="5"/></svg>';
  const picNono='<svg viewBox="0 0 120 115" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    '<rect x="19" y="13" width="82" height="82" rx="11" fill="#fff8d8" stroke="#7b4520" stroke-width="4"/>'+
    [[25,19,0],[43,19,1],[61,19,1],[79,19,0],
     [25,37,1],[43,37,1],[61,37,1],[79,37,1],
     [25,55,0],[43,55,1],[61,55,1],[79,55,0],
     [25,73,0],[43,73,0],[61,73,1],[79,73,0]].map(([x,y,on])=>
      `<rect x="${x}" y="${y}" width="16" height="16" rx="4" fill="${on?'#7fd04f':'#fffdf0'}" stroke="${on?'#4f8f35':'#c8995f'}" stroke-width="${on?2.6:2}"/>`).join('')+'</svg>';
  const picPour='<svg viewBox="0 0 120 115" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    '<path d="M14 42H46V82Q46 96 34 96H26Q14 96 14 82Z" fill="#fff9df" stroke="#2a6782" stroke-width="4"/>'+
    '<path d="M18 66H42V82Q42 92 34 92H26Q18 92 18 82Z" fill="#58c6ee" stroke="none"/>'+
    '<path d="M14 42H46V82Q46 96 34 96H26Q14 96 14 82Z" fill="none" stroke="#2a6782" stroke-width="4"/>'+
    '<path d="M64 22H106V84Q106 96 94 96H76Q64 96 64 84Z" fill="#fff9df" stroke="#2a6782" stroke-width="4"/>'+
    '<path d="M68 54H102V84Q102 92 94 92H76Q68 92 68 84Z" fill="#58c6ee" stroke="none"/>'+
    '<path d="M64 22H106V84Q106 96 94 96H76Q64 96 64 84Z" fill="none" stroke="#2a6782" stroke-width="4"/>'+
    '<path d="M72 70H86M92 70H99" stroke="#d9f6ff" stroke-width="3"/>'+
    '<path d="M50 48Q57 42 58 34" fill="none" stroke="#58c6ee" stroke-width="4" stroke-dasharray="2 7"/></svg>';
  const picMirror='<svg viewBox="0 0 120 115" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    [[22,18,'#ff7a66'],[41,18,'#49a9e6'],[60,18,'#49a9e6'],[79,18,'#ff7a66'],
     [22,37,'#49a9e6'],[41,37,'#ffd044'],[60,37,'#ffd044'],[79,37,'#49a9e6'],
     [22,56,'#49a9e6'],[41,56,'#ffd044'],[60,56,'#ffd044'],[79,56,'#49a9e6'],
     [22,75,'#ff7a66'],[41,75,'#49a9e6'],[60,75,'#49a9e6'],[79,75,'#ff7a66']].map(([x,y,fill])=>
      `<rect x="${x}" y="${y}" width="17" height="17" rx="4.5" fill="${fill}" stroke="#6a3a1c" stroke-width="3"/>`).join('')+
    '<path d="M60 7V104" stroke="#fff6c2" stroke-width="8"/><path d="M60 7V104" stroke="#d84f34" stroke-width="3.6" stroke-dasharray="6 7"/></svg>';
  const picBridge='<svg viewBox="0 0 120 115" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
    '<rect x="6" y="74" width="108" height="30" rx="13" fill="#67cdea" stroke="#2a6782" stroke-width="4"/>'+
    '<path d="M14 72Q60 34 106 72" fill="none" stroke="#6b3a1b" stroke-width="13"/>'+
    '<path d="M14 72Q60 34 106 72" fill="none" stroke="#e7a85c" stroke-width="6"/>'+
    '<path d="M12 74H108" stroke="#6b3a1b" stroke-width="6"/>'+
    '<g><circle cx="38" cy="55" r="9" fill="#a9e64f" stroke="#3d7a2a" stroke-width="3.4"/><path d="M38 46Q34 37 41 36Q46 40 42 47" fill="#6ec541" stroke="#3d7a2a" stroke-width="3"/><circle cx="35" cy="55" r="1.6" fill="#2c4a1f" stroke="none"/><circle cx="42" cy="55" r="1.6" fill="#2c4a1f" stroke="none"/></g>'+
    '<g><circle cx="82" cy="55" r="9" fill="#ff9c8c" stroke="#7a3529" stroke-width="3.4"/><path d="M82 46Q86 37 79 36Q74 40 78 47" fill="#ff7a66" stroke="#7a3529" stroke-width="3"/><circle cx="79" cy="55" r="1.6" fill="#5b241c" stroke="none"/><circle cx="86" cy="55" r="1.6" fill="#5b241c" stroke="none"/></g>'+
    '<g transform="translate(60 22)"><circle r="13" fill="#fff2a0" opacity=".72"/><rect x="-8" y="-8" width="16" height="19" rx="5" fill="#ffe26a" stroke="#6b3d1d" stroke-width="3.4"/><path d="M-5 -8Q-5 -16 0 -16Q5 -16 5 -8" fill="none" stroke="#6b3d1d" stroke-width="3"/><path d="M0 -3Q5 3 0 8Q-5 3 0 -3Z" fill="#ff7f2a" stroke="none"/><rect x="-6" y="11" width="12" height="4" rx="2" fill="#ffb43a" stroke="#6b3d1d" stroke-width="2.6"/></g></svg>';
  const tile=(g,action,badge='')=>`<button class="camp-tile ${g.key}-tile" data-action="${action}" data-kind="${g.key}">
    <span class="mini-pic">${g.pic()}</span><strong>${g.name}</strong><small>${g.brief}</small>${badge}</button>`;
  const worlds=['苹果岛','松果港','风车平原','云杉高地','翡翠湖','紫藤山谷','彩虹梯田','星光群岛','天空之城','智慧遗迹'];
  function route(ch,st,started,stars,pet,record,classic=false){
    const Q=GardenQuest, levels=Q.route[ch], cleared=Q.completed(record,ch);
    const tag=i=>(ch===9?'奥':ch+1)+'-'+(i+1);
    const sign=(index,body)=>'<button class="isle-stop stop'+index+'" data-action="goto" data-index="'+index+'">'+body+'</button>';
    const five=levels.length===5;
    const checkpoint=q=>q.field?record.field9.runs[ch]:GardenJourney.isCardStage(q)&&record.deck8.runs[ch];
    const badge=q=>checkpoint(q)?'续玩':({duel:'卡牌',rpg:'勇者'})[q.kind]||q.category.slice(-2);
    const trail=five?'M-42 456 C70 425 82 285 140 285 C230 285 230 165 320 165 S410 285 500 285 S590 165 680 165 S770 285 860 285 Q990 285 1060 65':
      'M-42 456 Q42 305 120 305 C195 305 200 165 272 165 S348 305 424 305 S500 165 576 165 S652 305 728 305 S804 165 880 165 Q960 165 1070 42';
    const narrow=five?'M-40 514 Q38 410 112 410 C200 410 338 464 338 410 S425 240 338 240 S112 315 112 240 S30 85 112 85 Q198 85 256 -60':
      'M-40 514 Q40 407 103 407 C187 407 255 431 347 407 S438 250 347 250 S190 279 103 250 S14 92 103 92 S267 115 347 92 Q430 64 470 -25';
    const path=(d,box,cl)=>'<svg class="map-road '+cl+'" viewBox="0 0 '+box+'" preserveAspectRatio="none" aria-hidden="true">'+
      ['edge','sand','dots'].map(k=>'<path class="'+k+'" d="'+d+'"/>').join('')+'</svg>';
    return `<div class="isle ${five?'five-stops':'six-stops'}">
      ${path(trail,'1000 500','wide')}${path(narrow,'450 500','narrow')}
      ${levels.map((level,i)=>sign(i,`<span class="stop-pad"></span>
        <span class="stop-figure">${level.field?GardenPassport.figure(level.kind):art(i===0?pet:level.actor)}</span>
        <span class="q6-badge" aria-label="${level.category}">${icon(level.icon)}${i>=3?'<b>'+badge(level)+'</b>':''}</span>
        <span class="stop-banner"><b>${tag(i)}</b>${level.title}</span>${stars(i)}
        ${i===st?'<i class="pointer"></i>':''}`)).join('')}
      <button class="q6-secret ${cleared>=3?'q6-open':''}" data-action="secret">
        ${icon(cleared>=3?'crown':'lantern')}<span>${cleared>=3?(Q.bonus(record,ch)?'秘境 ✓':'隐藏关'):'秘境 '+cleared+'/3'}</span>
      </button>
      <button class="map-bonus" data-action="surprise" aria-label="神秘宝箱">${GardenChests.art('#c65136',false)}<b>?</b></button>
      <button class="p9-open" data-action="passport9">${icon('passport')}<b>探险护照</b></button>
      <button class="map-friend" data-action="album">${GardenEvolution.art(record,GardenEvolution.leader(record)||'berry')}<b>植物进化</b></button>
      <button class="set-sail" data-action="expedition">
        <i>${GardenAtlas.emblem()}</i><span>${record.expedition?'继续远征':'随机远征'}<small>${record.expedition?'第 '+record.expedition.island+' 岛 · 第 '+(record.expedition.step+1)+' 站':'植物大远征'}</small></span>
      </button>
      <button class="chapter-arrow west" data-action="prev-grade" aria-label="上一学期">‹</button>
      <button class="chapter-arrow east" data-action="next-grade" aria-label="下一学期">›</button>
    </div>
    <div class="isle-nav timber">
      <button data-action="arcade">${icon('map')}<span>益智乐园<small>智慧游乐岛 · 9.0</small></span></button>
      <button data-action="detect"><i>${art('mushroom')}</i>奥数探案</button>
      <button data-action="resume" class="primary">${icon(classic?'swords':levels[st].icon)}<span>${started||checkpoint(levels[st])?'继续冒险':'开始冒险'}<small>${tag(st)}　${classic?GardenMath.chapters[ch].levels[st]:levels[st].title}</small></span></button>
      <button data-action="deck8">${icon('cards')}<span>我的卡组<small>已收集 ${record.deck8.owned.length} / ${GardenCards.cards.length}</small></span></button>
      <button data-action="garden"><i>${art('house')}</i>我的家园</button>
      <button data-action="report">${icon('book')}学习手册</button>
    </div>`;
  }
  const gameGrid=(keys=games.map(g=>g.key),badge=()=>'')=>keys.map(key=>tile(games.find(g=>g.key===key),'solo',badge(key))).join('');
  const choices=keys=>keys.map(k=>tile(games.find(g=>g.key===k),'journey')).join('');
  window.GardenCamp={games,worlds,route,gameGrid,choices,coin:()=>'<i class="goldcoin">'+gIcon('star')+'</i>'};
})();

