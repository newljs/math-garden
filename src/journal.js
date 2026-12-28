(() => {
  'use strict';
  const g = name => GardenArt.svg(name);
  const pict = name => ['chick','rabbit'].includes(name)?GardenWorkshop.art(name):g(name);
  const decor = name => GardenDecor.svg(name);
  const coin=()=>GardenCamp.coin();
  const items=[
    ['flowers','小花园',10],['swing','秋千树',20],['pond','睡莲池',30],['wind','小风车',45],
    ['bud','芽芽',0,1],['chick','小黄鸡',18,1],['rabbit','团团兔',26,1],['plum','紫毛球',36,1]
  ];
  const petLevel=xp=>xp>=18?3:xp>=6?2:1;
  function garden(log){
    const pet=items.find(row=>row[0]===log.pet);
    const lv=petLevel(log.petXP);
    const gauge=lv===3?'已满级':log.petXP+' / '+(lv===1?6:18);
    return `<div class="yard-top"><b>${coin()} ${log.coins}</b><span>${pet[1]} · Lv.${lv}　${gauge}</span></div>
      <div class="yard">
        <div class="cottage">${g('house')}</div>
        ${log.placed.map(k=>'<div class="decor '+k+'">'+decor(k)+'</div>').join('')}
        <div class="mascot grow${lv}">${pict(pet[0])}${lv>1?'<i>'+gIcon(lv===2?'star':'crown')+'</i>':''}</div>
      </div>
      <div class="yard-shop">${items.map(([k,title,cost,pet])=>{
        const have=log.owned.includes(k);
        const on=pet?log.pet===k:log.placed.includes(k);
        return `<button data-action="buy" data-item="${k}" class="${on?'built':''}" ${!have&&log.coins<cost||on&&pet?'disabled':''}>
          <span>${pet?pict(k):decor(k)}</span><b>${title}</b><small>${!have?coin()+cost:on?pet?'跟随中':'收起':pet?'换伙伴':'摆放'}</small>
        </button>`;
      }).join('')}</div><p class="yard-note">通关、解谜和奇遇都能赚金币。通关加 2 点伙伴经验，完成奇遇加 1 点。</p>`;
  }
  function report(log) {
    const n=log.rounds, rate=n=>Math.round(n*100)+'%';
    const entries=Object.values(log.skills).sort((a,b)=>a.independent/a.n-b.independent/b.n||b.n-a.n);
    const work=GardenCamp.games.filter(x=>log.mini[x.key]);
    const cards=[['首次作答',n],['独立答对',log.independent],['先看线索',log.hints],['错题攻克',log.trained]];
    const weak=log.errors.map((q,i)=>({q,i})).filter(({q})=>q.generated);
    return '<div class="metrics">'+cards.map(([label,val])=>'<div><b>'+val+'</b><small>'+label+'</small></div>').join('')+'</div>'+
      '<div class="actions"><button class="secondary" data-action="review" '+(log.errors.length?'':'disabled')+'>错题回顾（'+log.errors.length+'）</button>'+
      (weak.length?'<button class="primary" data-action="drill" data-index="'+weak[0].i+'">同类再练</button>':'<button class="primary" data-action="endless">天天新题</button>')+'</div>'+
      '<p class="report-note">独立答对指没看线索且首次就选对。错题需独立重做正确才移出，最近保留 40 题。</p>'+
      '<div class="study-body">'+(weak.length?'<div class="focus-line">同类再练 · '+weak[0].q.skill+'　换一组条件试试看</div>':'')+
      (entries.length?'<h3>知识点表现</h3><div class="study-row"><span>内容</span><span>独立答对</span><span>先看线索</span></div>'+
      entries.map(a=>'<div class="study-row"><b>'+GardenMath.chapters[a.c].grade+' · '+a.skill+'</b><span>'+a.independent+' / '+a.n+'</span><span>'+a.hint+' 次</span></div>').join(''):
        '<div class="focus-line">还没有答题记录，先试试「天天新题」吧。</div>')+
      '<h3>布阵与奇遇</h3><p>双解成功 '+(log.dualClears||0)+' 次。布阵出击 '+log.fights+' 次，'+(log.fights?'全部命中占 '+rate(log.hits/log.fights)+'，其中':'')+'用过提示的出击共 '+log.guided+' 次。</p>'+
      work.map(g=>'<p>'+g.name+' · 完成 '+log.mini[g.key].clears+' 局，其中 '+log.mini[g.key].perfect+' 局无失误</p>').join('')+
      '<p class="report-note">数据仅保存在本浏览器，统计从第三版开始。</p></div>';
  }
  window.GardenJournal={garden,items,report};
})();
