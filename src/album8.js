// Cards move between the three free slots and the facing page. The collection
// is permanent, whereas changing a slot affects only the next adventure.
(() => {
  'use strict';
  const icon=k=>'<i>'+gIcon(k)+'</i>';
  const lock='<svg viewBox="0 0 32 32" aria-hidden="true" stroke="#632f1b" stroke-width="2.7">'+
    '<path d="M8 16V10a8 8 0 1 1 16 0v6" fill="none" stroke-width="5"/>'+
    '<path d="M8 16V10a8 8 0 1 1 16 0v6" fill="none" stroke="#fffbe1" stroke-width="2"/>'+
    '<rect x="3" y="12" width="26" height="18" rx="5" fill="#ffc44b"/><path d="M8 16h15" stroke="#fff996" stroke-linecap="round"/>'+
    '<circle cx="16" cy="21" r="2" fill="#632f1b"/><path d="M16 21v5"/></svg>';
  const types={attack:['攻击','swords'],guard:['防御','shield'],heal:['恢复','heart'],magic:['魔法','star']};
  // Pair each growing plant with an illustration of its own move.
  const moves={
    sprout:'<path fill="#ffba24" d="M3 4l12 6 5-8 2 10 10-2-7 8 8 6-11 1-2 8-6-8-11 4 7-11z"/><path fill="#fffcd7" stroke="none" d="M10 11l8 4 3-4v6l6 4-8 1-5 4 1-7z"/>',
    twins:'<path fill="#c69aff" d="M11 10l9 10-9 12L2 20z"/><path fill="#a8eeff" d="M23 2l9 11-9 12-9-12z"/><path stroke="white" d="M20 13l3-5"/>',
    leaf:'<path fill="#8cda3d" d="M17 2Q12 8 3 7q-1 19 14 25Q32 26 31 7q-9 1-14-5Z"/><path fill="none" d="M17 10v16m-5-10 5 4 6-6"/>',
    arrow:'<path stroke="#773622" stroke-width="6" d="M6 27L24 9"/><path stroke="#fff2b9" d="M6 27L24 9"/><path fill="#ff6374" d="M31 2l-4 17L15 7zM11 22l-9 2v7h8z"/>',
    thorns:'<path fill="#8ac443" d="M3 30L2 15l8 5L9 6l10 10L26 3l1 18 5-1-4 10z"/><path stroke="#ffffb2" d="M15 18l2 5m6-4v4"/>',
    bloom:'<path fill="#ffb10c" d="M17 1l4 7 7-2-1 8 6 4-7 4 1 7-7-2-4 6-4-7-7 1 2-7-6-4 7-4-2-7 8 3z"/><circle cx="17" cy="17" r="7" fill="#fff474"/>',
    flare:'<path fill="#ff5c20" d="M13 3q14 7 11 15l5-6q7 17-11 20Q2 33 4 17l5 5Q5 17 13 3Z"/><path fill="#ffed49" stroke="none" d="M16 14Q6 28 16 30q12-1 0-16Z"/>',
    trunk:'<path fill="#df9546" d="M17 2L3 7l3 17 11 8 11-8 3-17z"/><path d="M11 5l2 23m10-23-2 23M5 15h24"/><circle cx="17" cy="15" r="5" fill="#ffe374"/>',
    ram:'<path fill="#baeaff" d="M9 3L3 15l6 14 13-9 4-12z"/><path fill="#ffbd37" d="M16 18l11-15-1 10 7 1-14 17 3-11z"/>',
    nectar:'<path fill="#ffad03" d="M17 2q-26 29 0 30Q43 31 17 2Z"/><path stroke="#fff6a1" stroke-width="4" d="M14 15l-3 6"/>',
    spring:'<path fill="#ffed86" d="M20 2Q0 2 3 21q6 19 28 4Q9 24 20 2Z"/><path fill="#6ae9ff" d="M26 6q-13 15 0 15Q37 20 26 6Z"/>',
    ice:'<path fill="#8dfaff" d="M2 11l10 6L16 1l5 16 11-6-8 18-7 4-8-4z"/><path fill="none" stroke="#268ace" d="M12 18l5 10 4-10"/>',
    mirror:'<path fill="#89cc58" d="M4 30Q1 2 30 4 33 33 4 30Z"/><path d="M6 28L24 9"/><path fill="#faffff" d="M24 11l2 7 7 3-7 2-2 8-3-8-7-2 7-3z"/>',
    comet:'<path fill="#ff9335" d="M9 13L31 2l-8 14 8-4-11 15z"/><path fill="#ffef61" d="M10 11l6 6 8 1-5 6 1 8-8-3-8 2 2-8-4-7 7 1z"/>',
    pierce:'<path fill="#f3fcff" d="M3 25q-4-8 6-9 3-14 15-6 7 3 4 9 7 1 3 6Z"/><path fill="#ffbd35" d="M3 29L18 10l-5-3 18-5-4 17-4-5z"/>',
    wish:'<path fill="#ffde32" d="M17 1l5 10 11 1-8 8 2 11-10-5-10 5 2-11-8-8 11-1z"/><path fill="#ff738c" stroke-width="1.6" d="M17 15c-6-7-11 1 0 8 11-7 6-15 0-8Z"/>'
  };
  const move=c=>moves[c.id]?'<svg aria-hidden="true" class="al8-move" viewBox="0 0 34 34" stroke="#602d14" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+moves[c.id]+'</svg>':'';

  function mount(root,{cards,owned,slots,art,sound,swap,go}){
    const index=new Map(cards.map(c=>[c.id,c]));
    const fixed=cards.slice(0,3);
    const deck=slots.slice();
    const unlocked=new Set(owned);
    const spare=()=>cards.slice(3).filter(c=>!deck.includes(c.id));
    // Present usable cards before locked ones. Choose the first uncollected
    // card when the six starting cards are the only ones in the deck.
    const library=()=>spare().sort((a,b)=>Number(unlocked.has(b.id))-Number(unlocked.has(a.id)));
    const available=c=>unlocked.has(c.id)&&!deck.includes(c.id)&&!fixed.includes(c);
    let selected=spare().some(available)?index.get(deck[0]):library()[0],lastSwap=null;

    function card(c){
      const slot=deck.indexOf(c.id),locked=!unlocked.has(c.id);
      const changing=slot>=0&&available(selected);
      const status=locked?'通关 '+c.source+' 解锁':slot>=0?'可换牌':fixed.includes(c)?'基础牌':'已收集';
      const action=changing?'换下'+c.name+'，换上'+selected.name:c.name+'，'+status+'，消耗 '+c.cost+' 点能量，'+c.desc;
      const cls=['al8-card','al8-'+c.type,locked?'al8-locked':'',changing?'al8-target':''].join(' ');
      const effect=c.effect.length>8?c.effect.split(' ').map(t=>'<span>'+t+'</span>').join(' '):c.effect;
      const stamp=locked?'<span class="al8-source"><i>'+lock+'</i>'+c.source+'</span>':
        '<span class="al8-effect'+(c.effect.length>8?' al8-long':'')+'">'+effect+'</span>';
      return '<button type="button" class="'+cls+'" data-al8-id="'+c.id+'" '+
        (slot<0?'':'data-al8-slot="'+slot+'" ')+'aria-pressed="'+(c===selected)+'" aria-label="'+action+'">'+
        '<span class="al8-scene"><span class="al8-hero">'+art(c.art)+'</span>'+move(c)+'</span>'+
        '<span class="al8-energy">'+icon('bolt')+c.cost+'</span>'+
        '<strong>'+c.name+'</strong>'+stamp+'</button>';
    }

    function notes(){
      const c=selected;
      const [type,symbol]=types[c.type];
      let action,help;
      if(!unlocked.has(c.id)){
        action='<button type="button" class="primary" data-al8-go>前往 '+c.source+' ›</button>';
        help='首次通关 '+c.source+' 获得';
      }else if(available(c)){
        action='<button type="button" class="secondary" data-al8-cancel>取消换牌</button>';
        help='点一张发光的可换牌，用'+c.name+'替换它';
      }else if(lastSwap&&lastSwap.into===c.id){
        action='<button type="button" class="secondary" data-al8-undo>'+icon('reset')+'撤销换牌</button>';
        help='已换下'+index.get(lastSwap.from).name+'，新卡组下局生效';
      }else{
        if(fixed.includes(c))help='基础牌每回合都会出现，不能换下';
        else help=spare().some(available)?'先选一张已收集的备用牌，再点可换牌':'点带锁的备用牌，去闯关收集新牌';
        action='';
      }
      return '<div class="al8-info al8-'+c.type+'" aria-live="polite">'+
        '<b>'+icon(symbol)+c.name+'<small>'+type+'</small></b>'+
        '<div><strong>'+c.desc+'</strong><span>'+help+'</span></div>'+action+'</div>';
    }

    function draw(){
      const libraryCards=library();
      root.innerHTML='<span class="al8-total" aria-label="已收集 '+unlocked.size+' 张，共 '+cards.length+' 张">'+
        icon('star')+'收集 '+unlocked.size+' / '+cards.length+'</span>'+
        '<div class="al8-book">'+
          '<div class="al8-playing">'+
            '<div class="al8-title">'+icon('sprout')+'基础牌<small>每回合都有</small></div>'+
            '<div class="al8-row">'+fixed.map(card).join('')+'</div>'+
            '<div class="al8-title">'+icon('reset')+'可换牌<small>每回合抽 2 张</small></div>'+
            '<div class="al8-row">'+deck.map(id=>card(index.get(id))).join('')+'</div>'+
          '</div>'+
          '<div class="al8-spine" aria-hidden="true"><i></i><i></i><i></i></div>'+
          '<div class="al8-reserve">'+
            '<div class="al8-title">'+icon('book')+'备用牌<small>点卡牌看招式和获取关卡</small></div>'+
            '<div class="al8-row">'+libraryCards.map(card).join('')+'</div>'+
          '</div>'+
        '</div>'+notes();
    }

    function equip(slot,c,undo=false){
      const from=deck[slot];
      if(!available(c)||!swap(slot,c.id))return;
      deck[slot]=c.id;
      lastSwap=undo?null:{slot,from,into:c.id};
      selected=c;
      sound('plant');
    }
    root.onclick=e=>{
      const button=e.target.closest('button');
      if(!button)return;
      const data=button.dataset;
      if('al8Go' in data)return go(selected.chapter);
      if('al8Undo' in data&&lastSwap){
        equip(lastSwap.slot,index.get(lastSwap.from),true);
      }else if('al8Slot' in data&&available(selected)){
        equip(+data.al8Slot,selected);
      }else{
        selected='al8Cancel' in data?index.get(deck[0]):index.get(data.al8Id);
        sound('tap');
      }
      draw();
      if(!e.detail){
        const next=[...root.querySelectorAll('[data-al8-id]')].find(b=>b.dataset.al8Id===selected.id);
        next?.focus({preventScroll:true});
      }
    };
    draw();
  }
  window.GardenAlbum={mount};
})();
