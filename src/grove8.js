// The path is a view of the saved run. Repainting never draws a new reward.
(() => {
  'use strict';
  const icon=name=>'<i>'+gIcon(name)+'</i>';
  const regalia={nova:'bolt',blade:'swords',stone:'shield'};
  const caption={battle:'对战',elite:'精英',rest:'休息',treasure:'宝箱',boss:'首领'};
  const scene=(x,y,size,body)=>'<g transform="translate('+x+' '+y+') scale('+size+')">'+body+'</g>';
  function picture(node,art){
    if(node.kind==='treasure')return GardenChests.art('#dd6037');
    return art(node.art)+(node.kind==='elite'?'<span class="gv8-crown">'+gIcon('crown')+'</span>':'');
  }
  // Small pines, mushrooms and glowing spores frame the forest trails.
  const pine=`<ellipse cy="-2" rx="32" ry="10" fill="#245740" opacity=".35"/>
    <path d="M-7-27H8V-3Q0 2-7-3Z" fill="#c57933" stroke="#6c4528" stroke-width="4"/>
    <path d="M-18-54Q-30-55-21-67Q-7-103 0-103T23-67Q31-54 18-54L29-37Q32-28 20-29L33-16Q43-4 0-8Q-42-4-34-16L-20-29Q-32-27-28-37Z" fill="#278a65" stroke="#1a5947" stroke-width="4"/>
    <path d="M-16-56Q-27-55-20-66L-4-98Q1-105 7-94L17-75L2-86L-6-72L-4-62L-14-61L-15-48L-6-49L-15-34L-24-35Z" fill="#ade56e"/>
    <path d="M-21-33Q-4-30 8-39L4-46L19-50L29-35L17-33L28-20L10-24L3-18L-5-25L-17-23L-11-30Z" fill="#53b969"/>
    <path d="M-14-56Q-6-55 0-63L6-57L15-58M-18-32Q-9-29-2-36L6-31L16-33" stroke="#1a6845" stroke-width="3" fill="none"/>`;
  const cap=`<ellipse rx="19" ry="5" fill="#235c40" opacity=".32"/>
    <path d="M-5-19L-9-2Q1 3 9-2L5-19Z" fill="#fff3c1" stroke="#774933" stroke-width="3"/>
    <path d="M-17-12C-25-20-9-37 0-37S26-18 17-12Q0-5-17-12" fill="#fa7049" stroke="#843c27" stroke-width="3"/>
    <path d="M-16-19Q-8-34 3-34" fill="none" stroke="#ffb471" stroke-width="4"/>
    <circle cx="-6" cy="-22" r="5" fill="#fff9dd"/><circle cx="9" cy="-17" r="3" fill="#ffedba"/>`;
  const grove=[[37,130,1.3],[85,88,.83],[302,89,.76],[508,108,.88],[709,90,.94],
    [919,153,.84],[969,168,1.4],[51,505,1.3],[94,484,.88],[294,510,.97],
    [505,496,.7],[720,529,1.16],[939,503,1.3],[890,461,.84]]
    .map(([x,y,r])=>scene(x,y,r,pine)).join('')+
    [[101,139,.77],[276,111,.72],[486,101,.58],[749,124,.91],[899,152,.68],
      [82,426,.83],[330,465,.75],[719,433,1],[929,438,.75]].map(([x,y,r])=>scene(x,y,r,cap)).join('');
  const glints=Array.from({length:21},(_,i)=>
    '<circle cx="'+(23+i*139%965)+'" cy="'+(11+i*87%490)+'" r="'+(2+i%4)+'" fill="#ffffac"/>').join('');

  function hud(m,art){
    const blessings=m.boons.map(b=>'<i>'+art(b.art)+'</i>').join('');
    const step=m.phase==='offer'?'挑选祝福':'第 '+(m.step+1)+' / '+m.route.length+' 站';
    return `<div class="gv8-head">
      <span aria-label="体力 ${m.hp}，上限 ${m.maxHp}">${icon('heart')}${m.hp} / ${m.maxHp}</span>
      <strong>${icon(m.phase==='offer'?'star':'flag')}${step}</strong>
      ${blessings?`<button type="button" data-gv8-pack aria-expanded="false" aria-label="查看已有的祝福">祝福${blessings}</button>`:
        '<span>'+icon('sprout')+'祝福 0</span>'}
    </div>`;
  }
  function chart(m,art){
    // SVG and buttons share one coordinate system. Each fork reconverges
    // before the next decision, so changing sides never requires a crossing.
    let paths='',nodes='';
    m.route.forEach((fork,s)=>fork.forEach((node,i)=>{
      const active=m.step===s,done=s<m.step&&m.picks[s]===i;
      const status=active?'now':s>m.step?'later':done?'done':'passed';
      const boss=node.kind==='boss';
      const x=boss?849:183+s*216,y=boss?250:i?375:125;
      const from=s===0?38:75+s*216,end=x+108;
      const d=boss?'M'+from+' 250H'+x:
        `M${from} 250C${from+25} 250 ${x-79} ${y} ${x} ${y}S${end-35} 250 ${end} 250`;
      const hue=done?'#67db8c':active?'#ffbc38':'#ecce88';
      paths+=`<g opacity="${status==='passed'?0.24:1}">
        <path d="${d}" stroke="#795124" stroke-width="33"/>
        <path d="${d}" stroke="${hue}" stroke-width="25"/>
        <path d="${d}" stroke="#fffbd1" stroke-width="6" stroke-dasharray="4 22"/>
      </g>`;
      const tag=active?'button':'span';
      const attrs=active?`type="button" data-gv8-node="${i}" aria-label="前往${node.title}，${node.desc}"`:'';
      nodes+=`<${tag} ${attrs} class="gv8-node gv8-${status} gv8-${node.kind}" style="left:${x/10}%;top:${y/5}%">
        <span class="gv8-pad"></span>
        <span class="gv8-pic">${picture(node,art)}</span>
        <b>${done?icon('check'):''}${active?node.title:caption[node.kind]}</b>
      </${tag}>`;
    }));
    const choices=m.route[m.step].map((node,i)=>
      `<button type="button" class="gv8-option gv8-${node.kind}" data-path8="${i}">
        <i>${picture(node,art)}</i><span><strong>${node.title}</strong><small>${node.desc}</small></span>
        <b aria-hidden="true">›</b>
      </button>`).join('');
    return `<div class="gv8-map">
      <svg viewBox="0 0 1000 500" fill="none" aria-hidden="true" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">
        ${grove+glints+paths}
      </svg>
      <i class="gv8-start">${gIcon('flag')}</i>${nodes}
    </div><div class="gv8-options">${choices}</div>`;
  }
  function offers(m,art){
    const cards=m.offer.map((b,i)=>`<button type="button" class="gv8-gift${b.rare?' gv8-rare':''}" data-bless8="${i}">
      <span class="gv8-portrait">
        <i>${art(b.art)}</i>
        <svg viewBox="0 0 200 180" aria-hidden="true" fill="#fff9b2" stroke="#e8912f" stroke-width="2" stroke-linejoin="round">
          <path d="M26 27L31 40L42 44L30 48L26 63L21 49L10 44L22 40Z M172 99L176 114L189 119L177 123L172 138L167 123L155 119L167 114Z"/>
          <circle cx="165" cy="35" r="5"/><circle cx="38" cy="124" r="4"/>
        </svg>
        ${b.rare?'<span class="gv8-ribbon">'+gIcon('crown')+'稀有</span><span class="gv8-badge">'+gIcon(regalia[b.id]||'star')+'</span>':''}
      </span>
      <strong>${b.title}</strong><small>${b.desc}</small>
      <b>选这个</b>
    </button>`).join('');
    return `<div class="gv8-reward">
      <strong>选一个祝福，带去下一站</strong>
      <div class="gv8-gifts">${cards}</div>
    </div>`;
  }
  function render(board,m,{art,act,sound}){
    const root=document.createElement('div');
    root.className='gv8 gv8-'+m.phase+'-view';
    root.innerHTML=hud(m,art)+(m.phase==='offer'?offers(m,art):chart(m,art));
    const pack=root.querySelector('[data-gv8-pack]');
    root.onclick=e=>{
      const open=root.querySelector('.gv8-inventory');
      if(open){
        sound?.('tap');
        open.remove();pack.setAttribute('aria-expanded','false');pack.focus({preventScroll:true});return;
      }
      const b=e.target.closest('button');
      if(!b)return;
      if(b===pack){
        sound?.('tap');
        const panel=document.createElement('button');
        panel.type='button';panel.className='gv8-inventory';
        panel.onkeydown=e=>{if(e.key==='Escape')panel.click();};
        panel.innerHTML='<span><strong>本次冒险的祝福'+icon('close')+'</strong>'+
          m.boons.map(item=>'<span><i>'+art(item.art)+'</i><b>'+item.title+'</b>'+item.desc+'</span>').join('')+'</span>';
        pack.setAttribute('aria-expanded','true');root.append(panel);panel.focus({preventScroll:true});
      }else if(b.dataset.bless8!==undefined)act('bless',+b.dataset.bless8);
      else act('path',+(b.dataset.path8??b.dataset.gv8Node));
    };
    board.replaceChildren(root);
  }
  window.GardenGrove={render};
})();
