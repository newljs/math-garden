(() => {
  'use strict';
  // Results are derived from the cards actually deployed. The sample plans
  // only guide hints. A player can discover other, equally valid solutions.
  function bonus(w,layout,rows,price) {
    let gold=0,shield=0;
    for(const r of rows) {
      if(layout[r].length!==2)continue;
      if(layout[r].some(id=>'×÷'.includes(w.cards[id].op)))shield++;
      else gold+=price;
    }
    return {gold,shield};
  }
  function efficient(w,layout){
    return !!w.strategies && layout.every(row=>row.length===1&&row[0]<5);
  }
  function discover(w,layout) {
    if(!w.strategies || !layout.every((ids,r)=>GardenMath.exact(w,r,ids)))return;
    const {shield,gold}=bonus(w,layout,[0,1,2],3);
    const armor=!!shield||efficient(w,layout);
    // A single layout with both bonuses (via reinforcements) is not two solutions.
    const found=w.found??=[false,false];
    if(!layout.flat().some(id=>id>=5)){
      if(armor)found[0]=true;
      if(gold)found[1]=true;
    }
    return {armor,gold:!!gold,both:found.every(Boolean)};
  }
  function available(w,layout,locked,index) {
    return w.strategies[index].every((ids,r)=>!locked[r]||
      ids.length===layout[r].length&&ids.every(id=>layout[r].includes(id)));
  }
  function plan(w,layout,locked) {
    if(w.strategies && w.aim!=null && available(w,layout,locked,w.aim)){
      return {solution:w.strategies[w.aim].map((ids,r)=>locked[r]?layout[r]:ids),
        goals:w.lanes.map(l=>l.goal)};
    }
    return GardenMath.arrangement(w,layout,locked);
  }
  function hurt(hearts,shields,amount=1){
    const absorbed=Math.min(amount,shields);
    return {hearts:Math.max(0,hearts-amount+absorbed),shields:shields-absorbed,absorbed};
  }
  const inverse={'+':'−','−':'+','×':'÷','÷':'×'};
  function options(w,kind){
    if(kind==='sun')return GardenMath.fusions(w).map(o=>({...o,art:'sun'}));
    return w.cards.slice(0,5).map(c=>({art:c.art,label:kind==='mirror'?c.label:inverse[c.op]+c.num}));
  }
  window.GardenTactics={bonus,efficient,discover,available,plan,hurt,options};
})();
