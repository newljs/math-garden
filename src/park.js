// 智慧游乐岛 · 目录、每日挑战和本地收藏。主线星星与乐园星星分别保存。
(() => {
  'use strict';
  const groups=[
    ['逻辑森林','bulb',['scale','chests','square','gems']],
    ['数字城堡','house',['farm','sticks','twentyfour','juice']],
    ['策略山谷','swords',['river','duel','pour','bridge']],
    ['图形花园','sprout',['nonogram','mirror','tangram','color']],
    ['空间工坊','map',['trail','fence','push','bee']]
  ];
  const fresh=['fence','bee','tangram','gems','juice','push'];
  const levels=['跟随学期','简单','进阶','挑战'];
  const ic=name=>'<i>'+(name==='house'?window.GardenArt.svg('house'):window.gIcon(name))+'</i>';
  // Each numbered pixel has a colour for the completed picture. The player solves a binary nonogram.
  const pictures=[
    ['小花','0110 1331 1331 0110'],
    ['小树','0220 0220 2222 0660'],
    ['小屋','0110 1111 0330 0360'],
    ['蘑菇','01110 11511 11111 06660 06660'],
    ['郁金香','10101 11111 01110 20202 02220'],
    ['爱心','01010 11111 11111 01110 00100'],
    ['苹果','000220 006000 011110 115111 111111 011110'],
    ['松树','002200 022220 002200 022220 222222 006600'],
    ['蝴蝶','440044 444444 033330 044440 444444 440044'],
    ['向日葵','00333300 03333330 33666633 33666633 03333330 00333300 22022022 02222220'],
    ['团团兔','05500550 05500550 05500550 55555555 56555565 55511555 05555550 00555500'],
    ['橡果','00002200 00066000 06666660 66666666 03333330 03333330 00333300 00033000']
  ].map(([name,rows],id)=>{
    const paint=rows.replaceAll(' ','').split('').map(Number);
    return {id,name,n:rows.split(' ').length,paint,solution:paint.map(x=>+!!x)};
  });
  const colors=['transparent','#f66152','#74bc39','#ffbd22','#a583ed','#fff9d8','#804124'];
  function pictureArt(p){
    return '<svg viewBox="0 0 '+p.n+' '+p.n+'" aria-hidden="true">'+p.paint.map((v,i)=>v?
      '<rect rx=".12" x="'+(i%p.n)+'" y="'+Math.floor(i/p.n)+'" width="1.01" height="1.01" fill="'+colors[v]+'"/>':'').join('')+'</svg>';
  }
  function connect(log){
    const park=log.park ||= {difficulty:-1,stars:{},collection:[],best:{},daily:null,seen:[]};
    if(!Array.isArray(park.seen))park.seen=[];
    return park;
  }
  function daily(park,date=new Date()){
    const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
    if(park.daily?.day!==day){
      const keys=[0,1,2].map(i=>groups[(day+2*i)%groups.length][2][(Math.floor(day/5)+i)%4]);
      park.daily={day,keys,done:[]};
    }
    return park.daily;
  }
  function finish(park,kind,misses,hinted,detail={}){
    const stars=hinted?1:misses||detail.bonus===false?2:3;
    park.stars[kind]=Math.max(stars,park.stars[kind]||0);
    const today=daily(park);
    let bonus=0;
    if(today.keys.includes(kind)&&!today.done.includes(kind)){
      today.done.push(kind);
      if(today.done.length===today.keys.length)bonus=12;
    }
    const pic=pictures[detail.picture];
    if(pic&&!park.collection.includes(pic.id))park.collection.push(pic.id);
    if(detail.record)park.best[detail.record]=Math.min(detail.cost,park.best[detail.record]??Infinity);
    return {stars,bonus,pic};
  }
  function catalog(park,group){
    const today=daily(park);
    const all=fresh.concat(window.GardenCamp.games.map(g=>g.key).filter(k=>!fresh.includes(k)));
    const keys=group===-1?all:group===5?today.keys:groups[group][2];
    const button=(i,label,icon)=>'<button data-action="zone" data-index="'+i+'" aria-pressed="'+(group===i)+'">'+ic(icon)+label+'</button>';
    const badge=k=>{
      const stars=park.stars[k];
      return (stars?'<span class="pk-rank" aria-label="'+stars+' 星">'+ic('star')+stars+'</span>':
        fresh.includes(k)&&!park.seen.includes(k)?'<span class="pk-new">新</span>':'')+
        (group===5&&today.done.includes(k)?'<span class="pk-tick">'+ic('check')+'</span>':'');
    };
    return '<button class="pk-score" data-action="medals" aria-label="查看乐园勋章">'+ic('star')+Object.values(park.stars).reduce((a,b)=>a+b,0)+' / 60</button>'+
      '<div class="pk-links">'+button(5,'每日 '+today.done.length+'/3','flag')+
      '<button data-action="gallery">'+ic('book')+'图鉴 '+park.collection.length+'/'+pictures.length+'</button></div>'+
      '<div class="pk-zones">'+button(-1,'全部 20','crown')+groups.map(([name,icon],i)=>button(i,name,icon)).join('')+'</div>'+
      '<div class="pk-shelf '+(group===-1?'':'pk-filtered')+'">'+
      (group===5?'<div class="pk-daily">'+(today.done.length===3?'今日挑战完成，已额外获得 12 金币！':'今天玩通这三款，额外获得 12 金币')+'</div>':'')+
      '<div class="arcade-grid">'+window.GardenCamp.gameGrid(keys,badge)+'</div></div>'+
      '<div class="pk-settings"><span>自由挑战</span>'+levels.map((l,i)=>
        '<button data-action="difficulty" data-index="'+(i-1)+'" aria-pressed="'+(park.difficulty===i-1)+'">'+l+'</button>').join('')+
      '<button data-action="together">'+ic('swords')+'双人对决</button></div>';
  }
  function medals(park){
    const titles=['森林小侦探','城堡算术师','山谷指挥官','花园艺术家','空间建筑师'];
    return '<p class="sub">每个分区玩通四款游戏，点亮一枚勋章。集满 12 星升级为金牌！</p>'+
      '<div class="pk-medals">'+groups.map(([name,icon,keys],index)=>{
        const cleared=keys.filter(k=>park.stars[k]).length;
        const stars=keys.reduce((n,k)=>n+(park.stars[k]||0),0);
        return '<button data-action="zone" data-index="'+index+'" class="'+(stars===12?'gold':cleared===4?'earned':'')+'">'+
          '<span>'+ic(stars===12?'crown':icon)+'</span><strong>'+titles[index]+'</strong><small>'+name+' · '+cleared+'/4</small><b>'+ic('star')+stars+'/12</b></button>';
      }).join('')+'</div><p class="pk-result">完成得一星，不看提示得两星。再做到无失误并达成关卡目标，就能拿到三星。</p>';
  }
  function gallery(park){
    return '<p class="sub">选一幅图案开始数织，完成后收藏。已收集 '+park.collection.length+' / '+pictures.length+'</p>'+
      '<div class="pk-gallery">'+pictures.map(p=>{
        const have=park.collection.includes(p.id);
        return '<button data-action="picture" data-index="'+p.id+'" class="'+(have?'collected':'')+'">'+
          '<span>'+pictureArt(p)+'</span><strong>'+p.name+'</strong><small>'+p.n+' × '+p.n+(have?' · 已收藏':'')+'</small></button>';
      }).join('')+'</div>';
  }
  window.GardenPark={groups,levels,connect,daily,finish,catalog,pictures,colors,gallery,medals};
})();
