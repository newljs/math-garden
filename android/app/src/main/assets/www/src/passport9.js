// New expeditions share the campaign's star keys. Never award a stamp twice.
(() => {
  'use strict';
  const routes=GardenQuest.route;
  const index=c=>routes[c].findIndex(level=>level.field);
  const stamps=[
    ['凑十射手','balloon','#ed685b'],['椰岛营员','tent','#319e83'],['风车勇者','helm','#449cdb'],
    ['风谷猎手','target','#d78824'],['雨林向导','drop','#449ed0'],['藤谷卫士','swords','#9c72cc'],
    ['连击高手','bolt','#df5743'],['营地工匠','shield','#269c9e'],['云顶骑士','crown','#8572cf'],
    ['星光领航员','compass','#3a70b9']
  ];
  function figure(kind){
    const svg=body=>'<svg viewBox="0 0 120 120" stroke="#5e301d" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
    if(kind==='shoot'){
      const ball=(x,y,a,color,sign)=>`<g transform="translate(${x} ${y}) rotate(${a})">
        <path d="M-5 30L0 19L6 30Z" fill="${color}"/>
        <path d="M0 24C-21 19-31-21-1-23C30-24 23 18 0 24Z" fill="${color}"/>
        <path d="M-12-10Q-9-16-3-16" stroke="#fff6ce" fill="none"/>
        <path d="${sign}" stroke="#fffde5" stroke-width="5"/></g>`;
      return svg(`<path d="M60 90Q30 77 29 58M60 88Q78 79 88 58M60 91V48" stroke-width="2.8" fill="none"/>
        ${ball(60,27,8,'#38b7ea','M-6 3L6-3M-3-6L3 6')}
        ${ball(28,46,-18,'#ff5b58','M-7 2H7M0-5V9')}
        ${ball(88,43,17,'#ffc535','M-7 2H7')}
        <path d="M40 89H78L75 113H43Z" fill="#e67532"/>
        <rect x="36" y="82" width="46" height="11" rx="4" fill="#ffcf58"/>
        <path d="M55 84H64V111H55Z" stroke="none" fill="#fff4ac"/>
        <path d="M58 82Q35 80 44 72Q55 63 58 82Q61 65 72 71Q79 79 58 82Z" fill="#96df57" stroke-width="3"/>`);
    }
    if(kind==='survive')return svg(`<path d="M72 20L78 98H106Q98 47 81 19Z" fill="#dd8b42"/>
      <path d="M75 43L89 39M78 60L96 55M80 79L99 72" fill="none" stroke-width="3"/>
      <path d="M76 26Q49 12 34 37Q32 4 68 16Q82-4 104 11L86 19Q111 13 116 43Q100 30 86 31Q91 43 84 50Z" fill="#6bcd53"/>
      <circle cx="73" cy="28" r="7" fill="#bd6229"/><circle cx="85" cy="29" r="7" fill="#c77934"/>
      <path d="M4 102L36 43L73 47L110 103L62 111Z" fill="#ff8439"/>
      <path d="M4 102L36 43L62 111Z" fill="#ffd855"/>
      <path d="M20 104L34 72L45 107Z" fill="#803f24"/>
      <path d="M31 38L39 49M40 37L34 47M4 106L9 94M65 114L59 103" stroke-width="5"/>
      <path d="M66 71L79 71L88 88L75 88Z" fill="#86e1eb" stroke-width="3"/>
      <path d="M48 51L70 54L76 63" stroke="#fff2a3" fill="none"/>`);
    if(kind==='rpg')return '<span class="p9-knight">'+GardenArt.svg('bud')+'<i>'+gIcon('shield')+'</i><i>'+gIcon('helm')+'</i></span>';
    return stamp(9);
  }
  const stamp=(c)=>`<span class="p9-medal" style="--enamel:${stamps[c][2]}" aria-hidden="true">
    <svg viewBox="0 0 104 109" fill="none" stroke="#66351e" stroke-linejoin="round" stroke-width="3.6">
      <path d="M25 61L12 100L29 95L39 106L54 65L68 106L79 95L95 100L78 61Z" fill="var(--enamel)"/>
      <path d="M38 65L27 92M66 65L78 92" stroke="#fff2b3" stroke-width="4"/>
      <path d="M52 3L62 9L74 8L81 17L92 22L93 34L99 44L94 55L94 66L84 73L78 84L66 85L55 92L44 87L32 87L25 78L13 74L12 62L5 52L10 41L9 29L19 22L24 12L37 11Z" fill="#ffba36"/>
      <circle cx="52" cy="47" r="37" fill="var(--enamel)" stroke="#fff2ac" stroke-width="4"/>
      <circle cx="52" cy="47" r="29" fill="#fff2bd" stroke-width="2.5"/>
      <path d="M9 23L16 21L19 12L22 20L30 22L22 25L19 33L16 26Z" fill="#fffde6" stroke-width="2"/>
    </svg>${gIcon(stamps[c][1])}</span>`;
  function connect(record,save){
    const old=record.field9;
    const data=record.field9={runs:{},pinned:null};
    const stars=c=>record.stars[c+'-'+index(c)]||0;
    const count=()=>stamps.filter((_,c)=>stars(c)>0).length;
    if(Number.isInteger(old?.pinned)&&stamps[old.pinned]&&stars(old.pinned))data.pinned=old.pinned;
    const valid=n=>Number.isSafeInteger(n)&&n>=0;
    routes.forEach((row,c)=>{
      const r=old?.runs?.[c];
      if(!r||!valid(r.part)||!valid(r.variant)||!Array.isArray(r.moves)||r.moves.length>256||
         !valid(r.paid)||!valid(r.previousPaid)||r.previousPaid>r.paid||!valid(r.aid))return;
      const level=row[index(c)],step=level.steps?.[r.part]||(!r.part&&level);
      if(step&&step.kind===r.kind)data.runs[c]=r;
    });
    function open(m,c,isCurrent){
      const r=data.runs[c];
      if(r){
        m.part=r.part;
        m.paid=r.paid;
        m.aid=Math.min(m.aid,r.aid);
      }
      const part=m.part,variant=r?.variant??m.replay;
      let active=true;
      // A new step gets its own history. Only its hints are cleared by a step reset.
      const session={
        variant,previousPaid:r?.previousPaid??m.paid,moves:r?.moves||[],
        save(moves=session.moves){
          if(!active||!isCurrent())return;
          session.moves=moves.slice();
          data.runs[c]={part,variant,moves:session.moves,kind:m.step.kind,
            previousPaid:session.previousPaid,paid:m.paid,aid:m.aid};
          save();
        },
        advance(){
          if(!isCurrent())return;
          active=false;
          const next=m.steps[part+1];
          if(!next)return;
          data.runs[c]={part:part+1,variant,moves:[],kind:next.kind,previousPaid:m.paid,paid:m.paid,aid:m.aid};
          save();
        }
      };
      session.save();
      return session;
    }
    function pin(c){
      if(!stars(c))return;
      data.pinned=data.pinned===c?null:c;
      save();
    }
    function prize(c){
      return `<div class="p9-award">${stamp(c)}<div><b>获得徽章 · ${stamps[c][0]}</b>
        <span>探险护照已收集 ${count()} / ${stamps.length} 枚</span></div></div>`;
    }
    function book(c){
      const card=(i)=>{
        const owned=stars(i)>0,level=routes[i][index(i)],pinned=i===data.pinned;
        return `<button data-action="stamp9" data-index="${i}" class="p9-stamp${owned?' collected':''}"
          aria-pressed="${c===i}" aria-label="${GardenCamp.worlds[i]}，${stamps[i][0]}，${owned?'已获得':'未获得'}">
          ${stamp(i)}<b>${GardenCamp.worlds[i]}</b>
          <small>${pinned?'已佩戴':data.runs[i]?'继续挑战':owned?stamps[i][0]:level.title}</small>
          ${owned?'<i>'+gIcon(pinned?'star':'check')+'</i>':''}</button>`;
      };
      const st=index(c),q=routes[c][st],r=data.runs[c],n=count();
      const name=(c===9?'奥':c+1)+'-'+(st+1)+'　'+q.title;
      const focus=r&&q.steps?'第 '+(r.part+1)+' 段 · '+q.steps[r.part].title:q.category+' · '+q.focus;
      return `<div class="p9-total">${gIcon('star')}${n} / ${stamps.length}</div>
        <div class="p9-pages">${stamps.map((_,i)=>card(i)).join('')}</div>
        <div class="p9-note">
          <div><strong>${name}</strong><span>${focus}</span></div>
          <div class="p9-options">
          ${stars(c)?`<button class="secondary" data-action="pin9" data-index="${c}">${data.pinned===c?'摘下徽章':'佩戴徽章'}</button>`:
              `<span>首次通关获得<br><b>${stamps[c][0]}</b></span>`}
          <button class="primary" data-action="field9" data-index="${c}">${r?'继续挑战':stars(c)?'再次挑战':'前往挑战'} ›</button></div>
        </div>
        <p class="p9-footer">${n===stamps.length?'十座岛的徽章集齐了！':n?'佩戴的徽章会出现在游戏标题旁。':'点一枚徽章选关，通关后可把它戴在游戏标题旁。'}</p>`;
    }
    return {open,book,pin,prize,index,stars,clear(c){delete data.runs[c];},
      emblem:()=>data.pinned===null?gIcon('sprout'):stamp(data.pinned)};
  }
  window.GardenPassport={connect,figure};
})();
