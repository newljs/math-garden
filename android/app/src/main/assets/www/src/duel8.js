// The card table is a view: the campaign owns the deck, calculations and turn history.
(() => {
  'use strict';
  const icon=name=>'<i>'+gIcon(name)+'</i>';
  const stars='<svg class="du8-glints" viewBox="0 0 100 70" fill="#fffcd9" aria-hidden="true">'+
    '<path d="M9 25Q10 34 17 35Q10 36 9 45Q8 36 1 35Q8 34 9 25M87 2Q88 14 97 15Q88 16 87 28Q86 16 77 15Q86 14 87 2M93 41L96 47L93 53L90 47Z"/>'+
    '<circle cx="76" cy="6" r="2"/><circle cx="7" cy="50" r="2"/></svg>';

  function health(name,hp,max,side){
    const left=Math.max(0,Math.min(100,hp*100/max));
    return '<div class="du8-health '+side+'" aria-label="'+name+'，'+(side==='du8-rival'?'血量':'体力')+' '+hp+' / '+max+'">'+
      '<span>'+name+'</span><div><i style="width:'+left+'%"></i><b>'+hp+' / '+max+'</b></div></div>';
  }
  function card(c,m,art){
    const pos=m.selected.indexOf(c.id);
    const blocked=pos<0&&c.cost>m.energy-m.preview.spent;
    const status=pos>=0?'已选第 '+(pos+1)+' 张，点按取消':blocked?'能量不足':'点按选中';
    // 较长的复合效果（如“攻击+2 护盾+2”）只在空格处换行，避免把词拆开。
    const effectHtml=c.effect.length>8?c.effect.split(' ').map(t=>'<span>'+t+'</span>').join(' '):c.effect;
    return '<button type="button" class="du8-card du8-'+c.type+(blocked?' du8-dim':'')+'" data-card8="'+c.id+
      '" aria-pressed="'+(pos>=0)+'" aria-label="'+c.name+'，消耗 '+c.cost+' 能量，'+c.desc+'，'+status+'" title="'+c.desc+'">'+
      '<span class="du8-cost">'+icon('bolt')+c.cost+'</span>'+
      '<span class="du8-art">'+stars+art(c.art)+'</span>'+
      '<strong>'+c.name+'</strong><b class="du8-effect'+(c.effect.length>6?' du8-tight':'')+(c.effect.length>8?' du8-long':'')+'">'+effectHtml+'</b>'+
      (pos>=0?'<span class="du8-order">'+(pos+1)+'</span>':'')+'</button>';
  }
  function render(board,m,{art,act}){
    const p=m.preview,hit=p.damage>=m.enemyHp;
    const risk=hit?'一击获胜':p.incoming?'我方将受 '+p.incoming+' 点伤害':'我方不掉体力';
    const formula=p.formula===String(p.attack)?'基础攻击 '+p.attack:p.formula+' = '+p.attack;
    const perks=m.boons.map(b=>'<span title="'+b.title+' · '+b.desc+'" aria-label="'+b.title+'，'+b.desc+'">'+art(b.art)+'</span>').join('');
    board.innerHTML=`<div class="du8-table">
      <div class="du8-field">
        ${health(m.heroName,m.hp,m.maxHp,'du8-ally')}
        <div class="du8-turn">${m.stage?'<small>'+m.stage+'</small>':''}第 ${m.turn} 回合</div>
        ${health(m.foeName,m.enemyHp,m.maxEnemyHp,'du8-rival')}
        <div class="du8-unit du8-hero">${art(m.hero)}</div>
        <div class="du8-unit du8-foe">${art(m.foe)}</div>
        <div class="du8-center">
          <div class="du8-intent">
            <span>${icon('swords')}敌攻 <b>${m.intent}</b></span>
            ${m.armor?'<span>'+icon('shield')+'敌盾 <b>'+m.armor+'</b></span>':''}
          </div>
          <b class="du8-risk ${!p.incoming||hit?'du8-safe':''}">${risk}</b>
          ${perks?'<div class="du8-perks">'+perks+'</div>':''}
        </div>
      </div>
      <div class="du8-counter">
        <div class="du8-energy"><span>${icon('bolt')}能量</span><b>${m.energy-p.spent} / ${m.energy}</b></div>
        <div class="du8-math" aria-live="polite">
          <strong style="font-size:${Math.min(4.1,87/formula.length)}cqw">${formula}</strong>
          <div><span>${icon('shield')}护盾 ${p.shield}</span>
            ${p.heal?'<span>'+icon('heart')+'恢复 '+p.heal+'</span>':''}
          </div>
        </div>
        <button type="button" class="du8-fire" data-fire8><strong>${icon('swords')}出击</strong><span>伤害 ${p.damage}</span></button>
      </div>
      <div class="du8-hand">${m.hand.map(c=>card(c,m,art)).join('')}</div>
      ${m.lost?'<div class="du8-lost"><b>体力用完啦</b><button type="button" data-back8>'+icon('reset')+'撤回上回合</button></div>':''}
    </div>`;
    const table=board.querySelector('.du8-table');
    if(m.lost){
      for(const el of table.querySelectorAll('[data-fire8],[data-card8]'))el.disabled=true;
    }
    table.onclick=e=>{
      const button=e.target.closest('button');
      if(!button||button.disabled||table.inert)return;
      if(button.hasAttribute('data-card8'))act('card',button.dataset.card8);
      else act(button.hasAttribute('data-back8')?'undo':'fire');
    };
  }

  async function animate(board,m){
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    const field=board.querySelector('.du8-field');
    if(!field?.animate)return;
    const p=m.preview,hero=field.querySelector('.du8-hero'),foe=field.querySelector('.du8-foe');
    async function strike(from,to,value,direction){
      if(!board.contains(field))return;
      const projectile=document.createElement('span');
      projectile.className='du8-shot';
      projectile.innerHTML=gIcon(direction>0?'star':'bolt');
      field.append(projectile);
      from.animate([{transform:'translateX(0)'},{transform:'translateX('+(-direction*10)+'%) rotate('+(-direction*8)+'deg)'},
        {transform:'translateX('+(direction*18)+'%)'},{transform:'translateX(0)'}],{duration:310,easing:'ease-in-out'});
      const dx=direction*field.clientWidth*.275;
      const flight=projectile.animate([
        {transform:'translateX('+(-dx)+'px) scale(.5)'},
        {transform:'translateY(-34%) scale(1.15) rotate(100deg)'},
        {transform:'translateX('+dx+'px) rotate(220deg)'}
      ],{duration:200,delay:85,fill:'both'});
      await flight.finished;
      projectile.remove();
      if(!board.contains(field))return;
      to.animate([{transform:'scale(1)'},{transform:'translateX('+(direction*15)+'%) scale(.9)',filter:'brightness(1.7)'},{transform:'scale(1)'}],225);
      const pop=document.createElement('span');
      pop.className='du8-hit';
      pop.innerHTML=value?'−'+value:gIcon('shield');
      to.append(pop);
      await pop.animate([{transform:'translateY(25%) scale(.65)'},{transform:'scale(1.16)'},{transform:'translateY(-30%)'}],200).finished;
    }
    await strike(hero,foe,p.damage,1);
    if(p.damage<m.enemyHp&&m.intent)await strike(foe,hero,p.incoming,-1);
  }
  window.GardenDuel={render,animate};
})();
