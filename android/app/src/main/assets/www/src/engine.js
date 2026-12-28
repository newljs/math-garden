/* All combat values are exact rational numbers. No eval or floating point comparisons. */
(() => {
  'use strict';
  const chapters = [
    ['2b','二年级下册','萌芽小径','表内除法','余数果园','花谷大王'],
    ['3a','三年级上册','松果山坡','多位数乘法','蜂糖小路','松林守卫'],
    ['3b','三年级下册','风车田野','除法与小数','溪水磨坊','风车堡垒'],
    ['4a','四年级上册','云杉栈道','乘除运算','飞瀑吊桥','巨岩要塞'],
    ['4b','四年级下册','翡翠湖畔','小数加减','琥珀水湾','湖心城堡'],
    ['5a','五年级上册','紫藤花架','小数乘除','萤火山谷','藤蔓王座'],
    ['5b','五年级下册','彩虹梯田','分数加减','月牙山泉','彩虹之巅'],
    ['6a','六年级上册','星光树林','分数与百分数','水晶洞穴','星月城门'],
    ['6b','六年级下册','天空花园','比例与折扣','流云长廊','天际王冠'],
    ['olympiad','奥数挑战','奇思林地','巧算与推理','巧算迷宫','智者高塔'],
  ].map(([key,grade,first,topic,second,third],i)=>({
    key, grade, topic, levels:[first,second,third], index:i
  }));
  const names = {bud:'芽芽',berry:'莓莓',mushroom:'魔法菇',sun:'太阳花',cactus:'拳拳掌'};
  const plantOrder = ['bud','berry','mushroom','sun','cactus'];
  function gcd(a,b) {return b ? gcd(b,a%b) : Math.abs(a);}
  function rat(n,d=1) {
    if (!d) throw Error('除数不能为零');
    const k=gcd(n,d)*(d<0?-1:1);
    return [n/k,d/k];
  }
  function parse(v) {
    const s=String(v);
    if(s.endsWith('%')) return rat(+s.slice(0,-1),100);
    if(s.includes('/')) {const [n,d]=s.split('/');return rat(+n,+d);}
    const d=10**(s.split('.')[1]||'').length;
    return rat(Math.round(+s*d),d);
  }
  function format([n,d],frac=false) {
    if(d===1) return String(n);
    if(!frac && 10000%d===0) return String(n/d);
    return n+'/'+d;
  }
  function apply([a,b],{op,val:[c,d]}) {
    switch(op) {
      case '+':return rat(a*d+c*b,b*d);
      case '−':return rat(a*d-c*b,b*d);
      case '×':return rat(a*c,b*d);
      case '÷':return rat(a*d,b*c);
      default:throw Error(op);
    }
  }
  function evaluate(start, cards) {return cards.reduce(apply, start);}
  function expression(base, cards) {
    let text=String(base);
    cards.forEach((c,i)=>{
      if(i && '+−'.includes(cards[i-1].op) && '×÷'.includes(c.op)) text='('+text+')';
      text+=' '+c.op+' '+c.num;
    });
    return text;
  }
  const card = (s,i) => ({art:plantOrder[i],label:s,op:s[0],num:s.slice(1),val:parse(s.slice(1))});
  // Each recipe supplies three starts and a five-card hand. Pick a solvable
  // layout before revealing the goals. The first wave teaches single-card play.
  function recipe(ch,k) {
    const n=k+1, m=k%3+2, t=k%4+2;
    switch(ch) {
      case 0: return k===0? [[2,3,5],['+2','+3','×2','+5','÷2']] :
        [[m+1,t+1,m*t],['+'+m,'+'+(t+1),'×'+m,'+5','÷'+t]];
      case 1: return [[11+n,20+n,12*m],['+12','+'+(10+n),'×'+m,'+30','−8']];
      case 2: return [[30+n,10*m,12*t],['+0.5','+'+(10+n),'×'+m,'+1.2','÷'+t]];
      case 3: return [[125+n,25*m,32*t],['+125','+75','×'+(m*5),'−25','÷'+t]];
      case 4: return [[1+n/10,4+t/10,5+m/10],['+0.25','+1.5','−0.8','+2.75','−1.25']];
      case 5: return [[n+0.5,m+0.5,t+1],['+1.25','−0.5','×1.5','×0.4','÷0.5']];
      case 6: return [['1/'+m,'3/4',n+'/6'],['+1/2','+1/3','−1/4','+1/6','−1/6']];
      case 7: return [[m*3,t*4,n*2],['+1/2','×3/4','×2/3','×50%','÷1/2']];
      case 8: return [[m*10,20*t,20*n],['+10','×80%','×1.5','×25%','÷0.5']];
      case 9: return k<3?[[7+n,5+m,4*t],['+9','−3','×2','+11','÷2']]:
        k<6?[[25*n,15*m,12*t],['+25','−15','×4','×8','÷3']]:
        [[50*n,72*m,25*t],['−25','×125%','×4','+75','÷2']];
    }
  }
  function inOrder(w,ids){
    return w.rule==='reverse'?[...ids].reverse():ids;
  }
  function sumGoals(w) {
    const sum=w.lanes.reduce((a,l)=>apply(a,{op:'+',val:parse(l.goal)}),[0,1]);
    return format(sum,w.frac);
  }
  function calculate(w,r,ids) {
    return format(evaluate(w.lanes[r].value,inOrder(w,ids).map(i=>w.cards[i])),w.frac);
  }
  function exact(w,r,ids) {return calculate(w,r,ids)===w.lanes[r].goal;}
  const indexes=[0,1,2,3,4];
  const pairs=indexes.flatMap(a=>indexes.filter(b=>b!==a).map(b=>[a,b]));
  const singles=indexes.map(a=>[a]);
  // Keep required steps within the arithmetic for the semester. Other
  // mathematically exact layouts are also accepted when the player finds one.
  function appropriate(w,row,ids) {
    const {ch,cards,lanes}=w;
    let v=lanes[row].value;
    for(const id of inOrder(w,ids)){
      const card=cards[id];
      if(ch===0 && card.op==='×' && v[0]>9) return false;
      if(ch===2 && '×÷'.includes(card.op) && v[1]!==1) return false;
      v=apply(v,card);
      if(v[0]<=0) return false;
      if((ch<=1 || ch===3 || ch===9&&w.stage<2) && v[1]!==1) return false;
      if(ch===0 && (v[0]>81 || card.op==='÷'&&v[0]>9))return false;
      if(ch===2 && card.op==='÷' && v[1]!==1)return false;
    }
    return true;
  }
  function makeWave(ch,stage,wave,replay=0) {
    const k=stage*3+wave;
    const [basis,labels]=recipe(ch,k);
    const cards=labels.map(card);
    const frac=ch===6||ch===7;
    const lanes=basis.map((a,i)=>({
      value:parse(a),base:format(parse(a),frac),art:plantOrder[(i+[0,0,1][i]+k)%5],
      foe:wave===2 && i===1?'boss':(i+k)%2?'blue':'plum'
    }));
    const w={ch,stage,wave,frac,cards,lanes,fog:stage===2 && wave===2};
    let seed=(ch*2399+k*173+867+replay*6571)%65536;
    const shuffle=list=>{
      const arr=list.slice();
      for(let i=arr.length-1;i>0;i--){
        seed=(seed*1664525+1013904223)>>>0;
        const j=seed%(i+1);
        [arr[i],arr[j]]=[arr[j],arr[i]];
      }
      return arr;
    };
    const count=k===0?3:(k===1||k===3)?4:5;
    const order=shuffle([0,1,2]);
    function pick(i,used) {
      if(i===3) return true;
      const row=order[i];
      for(const ids of shuffle(i<count-3?pairs:singles)){
        if(ids.some(c=>used.includes(c))) continue;
        if(!appropriate(w,row,ids))continue;
        const goal=calculate(w,row,ids);
        if(goal===lanes[row].base || goal.length>6 || lanes.some(l=>l.goal===goal))continue;
        lanes[row].goal=goal;
        if(pick(i+1,used.concat(ids))) return true;
        delete lanes[row].goal;
      }
      return false;
    }
    if(ch===0 && k===0 && !replay) {
      ['5','6','7'].forEach((v,i)=>lanes[i].goal=v);
    } else if(!pick(0,[])) throw Error('无法生成关卡 '+ch+'-'+k);
    // The arithmetic is generated in evaluation order first. Reversing a
    // card pair or moving the enemies is a separate, visible boss action.
    if(replay>0) {
      seed=(seed+replay*6301)>>>0;
      w.cards=shuffle(cards);
      w.lanes=shuffle(lanes);
      if(wave===2){
        const boss=w.lanes.findIndex(l=>l.foe==='boss');
        [w.lanes[boss].foe,w.lanes[1].foe]=[w.lanes[1].foe,w.lanes[boss].foe];
      }
    }
    w.rule=wave===2?['link','swap','reverse'][stage]:'normal';
    if(w.rule==='link') w.total=sumGoals(w);
    if(w.rule==='swap') {
      w.original=w.lanes.map(l=>l.goal);
      const [a,b,c]=w.original;
      [w.lanes[0].goal,w.lanes[1].goal,w.lanes[2].goal]=replay%2?[c,a,b]:[b,c,a];
    }
    return w;
  }
  // Look for the completion requiring the fewest edits to the current board.
  function candidates(w){
    if(w.cards.length===5)return [...singles,...pairs];
    return w.cards.flatMap((_,i)=>[[i],...w.cards.flatMap((_,j)=>i===j?[]:[[i,j]])]);
  }
  // Construct a fork in the arithmetic itself. On two different starts, the
  // same multiplier can be replaced by two different additions/subtractions.
  // Pair it with the offset for a shield, or use it alone for a coin combo.
  function strategyRecipe(ch,stage,int,pick,intro) {
    const frac=ch===6||ch===7;
    const signed=([n,d])=>(n<0?'−':'+')+format(rat(Math.abs(n),d),frac);
    if(ch===4||ch===6){
      // A single delta and its two parts compete for the same lane. Saving
      // two cards earns the shield in these addition/subtraction semesters.
      const unit=ch===4?100:pick([6,8,10,12,15,16,18,20]);
      const start=()=>format(rat(int(unit,unit*3),unit),frac);
      const delta=()=>int(1,unit-1)*pick([1,-1]);
      const a=int(1,unit-1),b=delta();
      return [[start(),start(),start()],[a,b,a+b,delta(),delta()].map(n=>signed([n,unit])),
        [[[3],[4],[2]],[[3],[4],[0,1]]]];
    }
    const t=int(2,6),mult=pick([2,3,4,5]);
    const change=n=>pick(['+','−'])+n;
    // [fixed-lane start, two interchangeable starts, offset, scale, fixed card]
    function mixed(){
      switch(ch){
        case 0:return intro?[2,3,5,'+2','×2','÷2']:
          [t*int(1,9),int(2,9),int(2,9),change(int(1,9)),'×'+mult,'÷'+t];
        case 1:return [int(30,99),int(11,35),int(12,40),change(int(3,18)),'×'+mult,'−'+int(5,25)];
        case 2:return [int(12,50),t*int(3,12),t*int(3,12),change(int(1,9)/10),'÷'+t,'+'+int(1,9)+'.5'];
        case 3:return [t*int(12,70),int(12,50),int(15,60),change(int(1,8)*5),'×'+pick([10,12,15,20]),'÷'+t];
        case 5:return [int(3,18)/2,int(2,20)/2,int(3,25)/2,change(int(1,6)/4),pick(['×1.5','×0.4','÷0.5','÷2.5']),'÷0.8'];
        case 7:return [int(3,24),int(3,18),int(2,16),change(pick(['1/2','1/3','1/4','3/4'])),pick(['×2/3','×3/4','÷1/2']),'×50%'];
        case 8:return [int(2,24)*5,int(2,20)*10,int(2,24)*10,change(int(1,6)*5),pick(['×75%','×80%','×125%','×150%']),pick(['×1.5','÷0.5'])];
        case 9:
          if(stage===0)return [2*int(3,15),int(4,13),int(4,15),change(int(2,9)),'×'+mult,'÷2'];
          if(stage===1)return [3*int(12,60),int(2,12)*5,int(3,16)*5,change(int(1,7)*5),pick(['×4','×8']),'÷3'];
          return [int(2,10)*50,int(5,25)*20,int(6,21)*20,change(int(1,5)*25),pick(['×125%','×75%']),'÷2'];
      }
    }
    const [z,x,y,offset,scale,fixed]=mixed();
    const first=!intro&&ch!==2&&pick([true,false]);
    const delta=v=>signed(apply(apply(v,card(scale)),{op:'−',val:v}));
    const yScale=first?apply(parse(y),card(offset)):parse(y);
    return [[z,x,y],[offset,delta(parse(x)),scale,delta(yScale),fixed],
      [[[4],[1],first?[0,2]:[2,0]],[[4],[2],[0,3]]]];
  }
  function strategyWave(ch,stage,seed=0){
    const intro=ch===0&&stage===0&&seed===0,frac=ch===6||ch===7;
    let state=(Math.imul(seed,2654435761)+ch*2399+stage*173+867)>>>0;
    function int(lo,hi){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return lo+Math.floor(state/4294967296*(hi-lo+1));
    }
    const pick=list=>list[int(0,list.length-1)];
    function order(n){
      const list=indexes.slice(0,n);
      if(!intro)for(let i=n-1;i>0;i--){
        const j=int(0,i);
        [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    }
    for(let attempt=0;attempt<64;attempt++){
      const [basis,labels,plans]=strategyRecipe(ch,stage,int,pick,intro);
      if(new Set(basis).size!==3||new Set(labels).size!==5||labels.some(s=>s==='+0'||s.length>6))continue;
      const hand=order(5),rows=order(3);
      const cards=hand.map((id,i)=>card(labels[id],i));
      const lanes=rows.map((r,i)=>{
        const value=parse(basis[r]);
        return {value,base:format(value,frac),art:plantOrder[(i*2+stage)%5],foe:i===1?'blue':'plum'};
      });
      const strategies=plans.map(plan=>rows.map(r=>plan[r].map(id=>hand.indexOf(id))));
      const w={ch,stage,wave:0,frac,cards,lanes,fog:false,rule:'normal',strategies};
      lanes.forEach((l,r)=>l.goal=calculate(w,r,strategies[0][r]));
      if(new Set(lanes.map(l=>l.goal)).size!==3||lanes.some(l=>l.goal===l.base||l.goal.length>6))continue;
      if(!strategies.every(plan=>plan.every((ids,r)=>appropriate(w,r,ids)&&exact(w,r,ids))))continue;
      // Reject any five-card solution, even outside the hint solver's grade
      // filters. With at most four cards a player can earn only one bonus.
      const options=lanes.map((_,r)=>candidates(w).filter(ids=>exact(w,r,ids)));
      if(options[0].some(a=>options[1].some(b=>options[2].some(c=>
        a.length+b.length+c.length===5&&new Set([...a,...b,...c]).size===5))))continue;
      return w;
    }
    if(seed!==0)return strategyWave(ch,stage,0);
    throw Error('无法生成多解布阵 '+ch+'-'+stage);
  }
  function solve(w,layout=[[],[],[]],locked=[false,false,false]) {
    const options=w.lanes.map((_,r)=>locked[r]?[layout[r]]:candidates(w).filter(ids=>exact(w,r,ids)&&appropriate(w,r,ids)));
    let best=null,cost=Infinity;
    function search(rows,used,score) {
      if(score>=cost) return;
      const r=rows.length;
      if(r===3) {best=rows;cost=score;return;}
      for(const ids of options[r]) {
        if(ids.some(i=>used.includes(i)))continue;
        const edits=layout[r].reduce((n,id,j)=>n+(ids[j]===id?0:3),0);
        search([...rows,ids],[...used,...ids],score+edits+ids.length);
      }
    }
    search([],[],0);
    return best;
  }
  // Hint for a shuffled wave. Accept any of the six assignments with a
  // valid joint solution, preferring the smallest change to the current one.
  function arrangement(w,layout=[[],[],[]],locked=[false,false,false]){
    const solution=solve(w,layout,locked);
    if(solution)return {solution,goals:w.lanes.map(l=>l.goal)};
    if(w.rule!=='swap')return null;
    for(const order of [[1,0,2],[2,1,0],[0,2,1],[1,2,0],[2,0,1]]) {
      const lanes=w.lanes.map((l,i)=>({...l,goal:w.lanes[order[i]].goal}));
      const solution=solve({...w,lanes},layout);
      if(solution)return {solution,goals:lanes.map(l=>l.goal)};
    }
    return null;
  }
  // One reserve card. It is optional: the normal five still solve each wave.
  // A fusion card mimics the net change of a legal pair on one specific lane.
  function reserve(w,label,art) {
    const chip=card(label,0);
    chip.art=art;chip.reserve=true;
    w.cards.push(chip);
  }
  function fusions(w) {
    const view={...w,cards:w.cards.slice(0,5)};
    const plan=arrangement(view);
    if(!plan)return [];
    const options=[];
    for(const solution of w.strategies||[plan.solution])for(const [r,ids] of solution.entries()){
      if(ids.length!==2||options.some(option=>option.r===r))continue;
      const [a,b]=w.lanes[r].value,[c,d]=parse(plan.goals[r]);
      const delta=c*b-a*d;
      const label=(delta>0?'+':'−')+format(rat(Math.abs(delta),b*d),w.frac);
      options.push({label,formula:expression(w.lanes[r].base,inOrder(w,ids).map(i=>w.cards[i])),r});
    }
    return options;
  }
  function scout(w){
    if(w.rule==='swap'){
      w.lanes.forEach((l,i)=>{l.goal=w.original[i];});
      w.rule='normal';
    }else if(w.rule==='reverse')w.fog=false;
    else if(w.rule==='link')w.rule='normal';
    w.scouted=true;
  }
  window.GardenMath={reserve,fusions,scout,chapters,names,makeWave,strategyWave,calculate,exact,solve,expression,inOrder,arrangement};
})();



