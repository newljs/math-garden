// A level is a tree of connected, orthogonal ditch segments. The blueprint
// drives hints only. Every rotation checks actual water flow from the spring.
(() => {
  'use strict';
  const maps=[
    [[5,6,11,12,7,8,3,4],[12,13,18,19]],
    [[10,11,6,7,2,3,4],[7,12,13,18,19]],
    [[5,6,1,2,7,8,9],[7,12,17,18,13,14]],
    [[10,11,16,17,12,13,8,9],[13,18,19]]
  ];
  const steps=[-5,1,5,-1];
  const shift=(mask,n)=>((mask<<n)|(mask>>(4-n)))&15;
  const next=(cell,d)=>{
    if(d===1&&cell%5===4||d===3&&cell%5===0)return -1;
    return cell+steps[d];
  };
  function level(variant){
    const [a,b]=maps[variant%maps.length];
    const shape=Array(20).fill(0);
    for(const path of [a,b])for(let i=1;i<path.length;i++){
      const x=path[i-1],y=path[i],dir=steps.indexOf(y-x);
      shape[x]|=1<<dir;
      shape[y]|=1<<((dir+2)%4);
    }
    const order=[...a.slice(1,-1),...b.slice(1,-1)];
    let twists=[11,12,7,3,18];
    if(variant){
      const list=order.slice(1);
      let x=variant+17;
      for(let i=list.length-1;i>0;i--){
        x=(Math.imul(x,1664525)+1013904223)>>>0;
        const j=x%(i+1);
        [list[i],list[j]]=[list[j],list[i]];
      }
      twists=list.slice(0,4+(variant%3));
    }
    return {start:a[0],ends:[a.at(-1),b.at(-1)],shape,order,
      initial:shape.map((_,i)=>twists.includes(i)?-1:0)};
  }
  function water(p,rotations){
    const mask=p.shape.map((v,i)=>shift(v,rotations[i]&3));
    const wet=new Set([p.start]);
    for(const x of wet){
      steps.forEach((_,d)=>{
        const y=next(x,d);
        if((mask[x]&(1<<d))&&(mask[y]&(1<<((d+2)%4))))wet.add(y);
      });
    }
    return {wet,mask};
  }
  const svg=body=>'<svg viewBox="0 0 100 100" aria-hidden="true" stroke-linejoin="round">'+body+'</svg>';
  const rock='<path fill="#7e9850" d="M14 70Q12 64 49 64T90 71Q84 84 51 84T14 70"/>'+
    '<path d="M15 65 25 40 47 28 68 32 83 50 87 70 63 79 27 75Z" fill="#8587a1" stroke="#535065" stroke-width="4"/>'+
    '<path fill="#c2c5d5" d="M18 64 27 41 47 30 66 34 58 50 40 55 34 70Z"/>'+
    '<path fill="#efeff3" d="M29 41 47 32 65 35 54 45 33 50Z"/>'+
    '<path fill="#645e7f" d="M58 75 75 56 80 51 85 68 64 77Z"/>'+
    '<path fill="#a0d92b" stroke="#567c23" stroke-width="3" d="M23 76Q5 69 7 58Q17 57 22 68Q19 49 33 47Q39 58 26 70Q37 63 45 70Q38 81 23 76Z"/>';
  const spring=svg(rock+
    '<path fill="#51dafe" stroke="#177aa1" stroke-width="4" d="M82 60Q96 80 75 86T34 79Q22 64 47 62Z"/>'+
    '<path fill="#408aa6" stroke="#423f59" stroke-width="4" d="M36 54Q32 32 49 32T65 55Z"/>'+
    '<path d="M37 45Q66 40 65 54Q68 69 77 74Q62 83 45 74Q52 71 47 53Z" fill="#3ab8ed" stroke="#1581b8" stroke-width="3"/>'+
    '<path fill="none" stroke="#c2ffff" stroke-width="5" stroke-linecap="round" d="M43 46Q58 45 58 60M41 71Q48 65 57 73Q62 68 70 73M82 66l1 -3"/>'+
    '<path fill="#70ceef" stroke="#18699e" stroke-width="3" d="M32 3Q8 27 32 32Q53 28 32 3Z"/><circle cx="26" cy="22" r="3" fill="white"/>');
  const bud=svg('<ellipse cx="50" cy="87" rx="35" ry="8" fill="#513d213f"/>'+
    '<path fill="#75b83c" stroke="#416523" stroke-width="4" d="M46 84Q12 90 9 57Q30 49 46 73V50H54V72Q68 48 91 54Q91 85 54 85Z"/>'+
    '<path fill="#efa636" stroke="#9d5221" stroke-width="4" d="M23 24 36 31 49 11 62 31 78 23Q86 61 51 65T23 24Z"/>'+
    '<path fill="#ffe469" d="M29 32Q40 40 54 42Q70 49 69 57Q32 72 29 32Z"/>'+
    '<path d="M46 39v4M60 39v4" stroke="#7d3d1b" stroke-width="4" stroke-linecap="round"/>');
  const daisies=svg('<path d="M29 73Q21 52 7 54Q11 77 29 73Q54 78 52 59Q37 57 29 73Z" fill="#4ca132" stroke="#448229" stroke-width="3"/>'+
    [[64,40,1],[32,55,.76],[73,70,.58]].map(([x,y,s])=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+
      Array.from({length:6},(_,i)=>'<ellipse cy="-13" ry="10" rx="8" transform="rotate('+i*60+')" stroke="#c49944" stroke-width="2" fill="#fffdef"/>').join('')+
      '<circle r="10" fill="#ffd334" stroke="#cf8023" stroke-width="2.5"/></g>').join(''));
  function channel(mask){
    const ends=['50 -2','102 50','50 102','-2 50'];
    const paths=ends.flatMap((end,i)=>mask>>i&1?['M50 50L'+end]:[]).join('');
    return svg('<g stroke-linecap="round" fill="none">'+
      [['#795029',48],['#ffe18a',41],['#dda552',36],['#704529',30],['#af7438',23]].map(([color,w])=>
        '<path d="'+paths+'" stroke="'+color+'" stroke-width="'+w+'"/>').join('')+
      '<g class="canal-stream"><path stroke="#1287bb" stroke-width="28" d="'+paths+'"/>'+
      '<path stroke="#36d9fa" stroke-width="21" d="'+paths+'"/>'+
      '<path class="canal-light" stroke="#c3ffff" stroke-dasharray="9 23" stroke-width="4.5" d="'+paths+'"/></g></g>');
  }
  function canal(root,{win,say,sound,variant=0}){
    const p=level(variant);
    let turns=p.initial.slice(),history=[],finished=false;
    const bed=document.createElement('div');
    bed.className='canal-bed';
    root.replaceChildren(bed);
    const cells=p.shape.map((m,i)=>{
      const moving=p.order.includes(i);
      const tile=document.createElement(moving?'button':'div');
      tile.className='canal-cell '+(moving?'canal-turn':m?'canal-bank':'canal-lawn');
      if(moving){
        tile.dataset.canal=i;
        tile.type='button';
      }
      if(m){
        tile.innerHTML='<div class="canal-pipe">'+channel(m)+'</div>';
        if(moving)tile.innerHTML+='<span class="canal-rotate">'+svg('<path d="M78 48A31 31 0 1 1 59 20" fill="none" stroke="#fff9db" stroke-width="14" stroke-linecap="round"/><path fill="#fff9db" d="M96 47 53 42 83 7Z"/>')+'</span>';
        else if(i===p.start)tile.innerHTML+='<div class="canal-source">'+spring+'</div>';
        else tile.innerHTML+='<div class="canal-bud">'+bud+'</div><div class="canal-bloom">'+window.GardenArt.svg('sun')+'</div>';
      }else tile.innerHTML=i%3===0?svg(rock):i%2?daisies:'';
      bed.append(tile);return tile;
    });
    function paint(){
      const {wet,mask}=water(p,turns);
      cells.forEach((el,i)=>{
        el.classList.remove('canal-tip');
        el.classList.toggle('canal-wet',wet.has(i));
        if(p.order.includes(i)){
          el.firstElementChild.style.transform='rotate('+turns[i]*90+'deg)';
          el.setAttribute('aria-label','第 '+(1+Math.floor(i/5))+' 行第 '+(1+i%5)+' 列，'+
            ['上','右','下','左'].filter((_,d)=>mask[i]>>d&1).join('、')+'相通，点按顺时针旋转');
        }
      });
      return p.ends.filter(i=>wet.has(i)).length;
    }
    bed.onclick=e=>{
      if(finished)return;
      const tile=e.target.closest('[data-canal]');
      if(!tile){
        if(e.target.closest('.canal-bank,.canal-lawn'))say('这一段水渠是固定的，不用转。');
        return;
      }
      const i=Number(tile.dataset.canal);
      turns[i]++;history.push(i);
      const n=paint();
      sound(n?'plant':'tap');
      if(n<2)return say(n?'一朵开了！沿着分岔口，给另一朵也送去泉水。':'看看蓝色的水流停在哪儿，转动断开处的水渠。');
      finished=true;
      bed.classList.add('canal-done');
      setTimeout(()=>{if(root.contains(bed))win('泉水流到了两块花田，太阳花都开啦！');},850);
    };
    paint();
    return {
      undo(){
        if(finished)return;
        if(!history.length)return say('点有旋转标记的水渠，让泉水流向花苞。');
        turns[history.pop()]--;paint();say('退回一步。试试让相邻的两段水渠对齐。');
      },
      reset(){
        if(finished)return;
        turns=p.initial.slice();history=[];paint();say('从山泉出发，让两朵太阳花一起开放。');
      },
      hint(){
        if(finished)return;
        const {mask}=water(p,turns);
        const i=p.order.find(j=>mask[j]!==p.shape[j]);
        if(i===undefined)return;
        cells[i].classList.add('canal-tip');
        const dirs=['上','右','下','左'].filter((_,d)=>p.shape[i]>>d&1);
        say('转动闪光的水渠，接通'+dirs.join('、')+'方。');
      }
    };
  }
  window.Harbor ||= {};
  window.Harbor.canal=canal;
})();
