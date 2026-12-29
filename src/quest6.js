// A location in the itinerary is the existing zero-based chapter-stage save key.
(() => {
  'use strict';
  window.Harbor ||= {};
  const families={
    canal:['机关解谜','drop','bud'], cargo:['运输救援','flag','berry'],
    beacon:['机关解谜','lantern','sun'], gear:['机关解谜','bolt','mushroom'],
    rail:['运输救援','flag','cactus'], shop:['模拟经营','heart','berry'],
    scout:['探索寻宝','map','mushroom'], build:['建造拼搭','mirror','cactus'],
    battle:['经典守园','swords','blue'], boss:['综合首领','crown','boss'],
    tower:['植物塔防','tower','cactus'], chess:['植物战棋','knight','cactus'],
    sling:['物理弹射','target','bud'],
    duel:['卡牌对战','cards','berry'], grove:['迷雾冒险','grove','mushroom'],
    shoot:['种子射击','balloon','berry'], survive:['荒岛生存','tent','bud'],
    rpg:['勇者冒险','helm','bud'], trial:['探险试炼','compass','bud']
  };
  function stage(kind,tier,title,focus,goal,how){
    const [category,icon,actor]=families[kind];
    return {kind,tier,title,focus,goal,how,category,icon,actor};
  }
  const fight=(title,focus,rule=-1)=>stage('battle',rule,title,focus);
  const canal=(n,title)=>stage('canal',n,title,'连通与分支',
    n?'山谷两处花田缺水。修通干渠和分岔口，让两朵花都开放。':'接通山泉，浇开两朵太阳花。码头还等着运走六筐光果呢！',
    '点有箭头的水渠，顺时针转四分之一圈。看看蓝色的水流到了哪里。');
  const cargo=(n,title)=>stage('cargo',n,title,n?'小数配重':'分组配重',
    n?'紫藤港要运送花蜜。两船各放三筐，重量要正好达到载重。':'把六筐光果送往灯塔。每船装三筐，重量刚好达到载重。',
    '点筐再点船，也可以拖上船。点船上的筐就能取回。');
  const beacon=(n,title)=>stage('beacon',n,title,'光线与方向',
    n?'雾里的群岛失去了航标。点亮三颗星星，再照亮灯塔。':'光果点亮了海边的光源。让光束穿过三颗星，再照进灯塔的圆窗。',
    '点圆镜改变方向。光线经过的星星会变成金色。');
  const rail=(n,title)=>stage('rail',n,title,n?'限程调度':'路线规划',
    n?'逐个送乘客到指定车站。注意每张车票要求的行程长度。':'把小动物送到同样图案的车站。一次送一位。',
    '点圆形道岔切换轨道，看亮线通往哪里。调好后点发车。');
  const shop=[
    stage('shop',0,'缤纷圣代','按单配料','按小熊的订单，给圣代补齐三种水果。','看订单上「已有」和「还要」的数字：点下方水果加料，点圣代上的水果取回。'),
    stage('shop',1,'分享蛋糕','分数与等分','按两位客人要的份额，分好整块蛋糕。','先点顾客，再点蛋糕块分给它。再点那块就收回。'),
    stage('shop',2,'野餐套餐','预算与搭配','每人一份相同的套餐，刚好用完野餐费。','每行选一种甜品或饮料，再点同一行可以更换。'),
    stage('shop',3,'小店找零','收银与找零','看小票算出应收的钱，再把零钱找给顾客。','点钱币或拖到托盘里找零，点托盘里的钱退回。')
  ];
  const builds=[
    stage('build',0,'彩砖地基','分解与组合','用四块彩砖铺满城堡的地基。','先选一块彩砖，再点地基上放白点的位置。'),
    stage('build',1,'护城木桥','测量与拼接','用完木板，把三座桥都铺到对岸。','先选木板，再点一座桥。每块木板都要刚好放得下。'),
    stage('build',2,'镜像双塔','轴对称','对照左塔，让两座塔左右对称。','点右塔的格子，依次换成石砖、彩窗或空格。'),
    stage('build',3,'星光花窗','相邻与联动','点亮整扇花窗，让星光照进大厅。','点一格，它和上下左右的窗格会一起变亮或熄灭。')
  ];
  const scouts=[
    stage('scout',0,'树屋寻钥','条件筛选','钥匙藏在六间树屋中的一间，找出它！','拆开三封信，点掉不符合线索的树屋。'),
    stage('scout',1,'花径排队','顺序推理','根据路牌线索，还原四位伙伴过花桥的顺序。','点伙伴依次上桥，点桥上的伙伴可取回。'),
    stage('scout',2,'林间足迹','运算规律','跟着脚印的运算规律，找到迷路的小兽。','按发亮的规则算下一步，只能走上下左右相邻格。'),
    stage('scout',3,'密林藏宝图','距离定位','用三个地标的距离交叉定位，挖出宝藏。','点地标看距离，横竖每格一步，点草地挖宝。')
  ];
  const gear=stage('gear',0,'星盘密码','周期与余数','遗迹大门有三枚星盘。让三个指针都停在头顶的金星上。','点下方齿轮，同时推动两个星盘。走满一圈会回到原位。');
  const boss=(title,focus,...steps)=>({...stage('boss',0,title,focus),steps});
  const tower=(n,title,focus,goal)=>stage('tower',n,title,focus,goal,
    '选植物，点草地上的加号种下。点「出击」，植物先攻击，怪兽再前进。');
  const chess=(n,title,focus,goal)=>stage('chess',n,title,focus,goal,
    '点植物，再点蓝格移动或点红框攻击。每株每回合可先走再打。');
  const sling=(n,title,focus,goal)=>stage('sling',n,title,focus,goal,
    '拖动画面瞄准，用加减键微调角度和力度。看准虚线再发射。');
  // Append new stops so that the three legacy save keys per island stay stable.
  const route=[
    [canal(0,'引水开花'),cargo(0,'光果装船'),beacon(0,'点亮灯塔'),
      tower(0,'苹果塔防','阳光分配','守住小屋！每漏过一只怪兽就少一颗心。')],
    [fight('松林守卫','多位数乘法'),shop[0],scouts[0],
      chess(0,'松林突围','距离与合击','4 回合内击退两只怪兽，保护两株植物。')],
    [builds[0],rail(0,'森林快车'),boss('风车大王','装船与连心',{...cargo(0,'运送补给'),goal:'风车大王截断了道路。装满两艘船，给守卫们送去光果。'},fight('连心守卫','隐藏目标',0)),
      sling(0,'种子大炮','角度与力度','发射种子，击破两颗星泡。')],
    [scouts[1],fight('高地守卫','乘除运算'),builds[1],
      tower(1,'云杉弯道','范围与群攻','怪兽结队进攻！用魔法菇同时打中多只。')],
    [shop[1],canal(1,'湖畔双泉'),fight('湖心防线','小数加减'),
      chess(1,'湖畔寻果','绕行与步数','4 回合内收集两颗橡果，保护两株植物。')],
    [cargo(1,'花蜜渡口'),shop[2],boss('幻影之王','追踪与引光',{...scouts[2],title:'追踪幻影',goal:'根据脚印找到幻影的藏身处，夺回被抢走的光源。'},beacon(2,'驱散迷雾')),
      sling(1,'越墙摘星','抛物线','让种子飞过石墙，击破两颗星泡。')],
    [builds[2],fight('梯田守卫','分数加减'),scouts[2],
      tower(2,'梯田急行','两步预测','怪兽每次跑两格，挡住最后的首领！')],
    [beacon(1,'星海引航'),shop[3],fight('星月防线','百分数'),
      chess(2,'星夜擒王','伤害与配合','4 回合内击败戴王冠的首领，保护两株植物。')],
    [rail(1,'云端列车'),builds[3],scouts[3],
      sling(2,'弹跳星谷','反弹','让种子从蘑菇上弹起，再击破两颗星泡。')],
    [fight('遗迹守卫','巧算与推理'),gear,boss('逆风王座','调度与逆风',rail(2,'最后一班车'),fight('逆风决战','反向计算',2))]
  ];
  const cardStages=[
    ['加倍出击','先加再翻倍','击退蓝角球。先出萌芽拳，再出双生术，把攻击变成 2 份，看看伤害变成多少。'],
    ['迷雾森林','选路与补给'],
    ['铁甲风车','破盾计算','铁甲兽每回合更换敌盾。攻击减去敌盾，才是实际伤害。'],
    ['云杉秘径','风险与收益'],
    ['潮汐攻防','攻守节奏','潮汐兽反击时强时弱。留意敌攻，适时打出叶盾。'],
    ['紫藤迷阵','护盾与回复'],
    ['彩虹连招','能量搭配','偶数回合多 1 点能量，试试同时打出攻击牌和护盾。'],
    ['星河寻踪','祝福组合'],
    ['云堡决斗','敌盾与连击','云堡王举起 4 点敌盾时，你也多 1 点能量。把握机会！'],
    ['遗迹远征','综合策略']
  ];
  cardStages.forEach(([title,focus,goal],i)=>{
    const grove=i%2===1;
    const q=stage(grove?'grove':'duel',i,title,focus,goal||'穿过四站，击败首领。体力会带到下一站，祝福在本次冒险有效。',
      grove?'选路线，打赢后挑一个祝福。精英更强，会给出稀有祝福。':
        '依次点牌，再点「出击」。再点已选的牌可取消。击败怪兽就能免受反击。');
    route[i].push(q);
  });
  // Keep the first 49 stage keys intact, including the shorter Olympiad route.
  const field=[
    [
      ['凑十气球','凑十配对','用两颗加法种子，打中两个数，合起来正好是 10。'],
      ['风谷靶场','加减搭配','用完两颗加法种子和一颗减法种子，正好达到目标。'],
      ['彩虹连射','加乘顺序','用两颗加法种子和一颗乘法种子命中目标。留意先后顺序。'],
      ['星空神射','混合运算','用完四颗种子，按出击顺序算出目标数。']
    ],
    [
      ['椰岛露营','分配与余量','采果、取水、捡柴，陪芽芽在海岛上度过 3 夜。'],
      ['雨林营地','天气与储备','看天气备物资，过 4 夜。晴天多采果，雨天多取水。'],
      ['风岛扎营','建造与节省','搭好帐篷，度过 5 夜。帐篷每晚省 1 捆柴。'],
      ['风暴求生','综合调度','搭好帐篷，度过 5 夜，还要留 2 个果子给救援队。']
    ],
    [
      ['风车勇者','攻防相减','收集 2 颗水晶，击败风车王。'],
      ['藤谷试炼','升级顺序','收集 3 颗水晶，击败藤谷王。'],
      ['云顶骑士','取整与补给','收集 3 颗水晶，击败云顶王。'],
      ['遗迹守望','综合决策','收集 3 颗水晶，击败遗迹王。']
    ]
  ];
  const instructions=[
    '先选种子，再点数字气球。每个气球只能打一次。点「定住」让气球停下。',
    '每天可行动两次。备齐今夜所需，再点过夜。剩余物资可以留到明天。',
    '接下太阳花的委托，点宝箱选装备。点怪兽看预计损失，再决定是否挑战。'
  ];
  const fieldStage=(kind,tier)=>stage(['shoot','survive','rpg'][kind],tier,...field[kind][tier],instructions[kind]);
  route.forEach((island,i)=>{
    const level=i===9?{...stage('trial',3,'星光试炼','三段挑战'),steps:field.map((_,k)=>fieldStage(k,3))}:
      fieldStage(i%3,Math.floor(i/3));
    island.push({...level,field:true});
  });
  const secrets=['river','scale','bee','square','mirror','gems','fence','bridge','push','twentyfour'];
  const completed=(record,c)=>route[c].filter((_,s)=>record.stars[c+'-'+s]>0).length;
  const maxStars=route.flat().length*3;
  function next(c,s,classic){
    const stops=classic?GardenMath.chapters[c].levels:route[c];
    if(s+1<stops.length)return [c,s+1];
    return c+1<route.length?[c+1,0]:null;
  }
  const bonus=(record,c)=>!!record.voyage?.secrets?.[c];
  function picture(q){
    if(q.kind==='cargo')return GardenCamp.games.find(x=>x.key==='river').pic();
    if(q.kind==='rail')return Harbor.railArt;
    if(q.kind==='build')return GardenArt.svg('house');
    if(q.kind==='shop')return GardenArt.svg('berry');
    if(q.kind==='battle'||q.kind==='boss')return GardenArt.svg(q.actor);
    return gIcon(q.icon);
  }
  function create(record,c,s,replay){
    const level=route[c][s],steps=level.steps||[level];
    const buddy=steps[0].kind==='battle'?null:steps[0].actor;
    const leader=GardenEvolution.leader(record);
    const aid=leader?GardenEvolution.rank(record,leader)-1:0;
    return {level,steps,buddy,leader,aid,replay,part:0,paid:0,summary:'',get step(){return steps[this.part];}};
  }
  window.GardenQuest={route,secrets,completed,bonus,picture,create,mount,next,maxStars};
  function mount(root,m,{art,sound,done,session}){
    const q=m.step,host=m.leader||m.buddy,actor=GardenMath.names[host];
    const boss=m.steps.length>1;
    const icon=k=>'<i>'+gIcon(k)+'</i>';
    root.dataset.kind=q.kind;
    root.innerHTML=`<div class="quest-scene ${q.kind}"></div>
      <aside class="q6-info">
        <b class="q6-type">${icon(boss&&!m.level.field?'crown':q.icon)}${boss?(m.level.field?q.category:'首领挑战')+' · '+(m.part+1)+' / '+m.steps.length:q.category}</b>
        <div class="q6-host">${art(host)}</div>
        <h2>${q.title}</h2>
        <p class="q6-task">${q.goal}</p>
        <p class="q6-note" role="status"></p>
        <b class="q6-aid"></b>
        <div class="q6-controls">
          <button data-q6="undo" class="secondary"><i><svg viewBox="0 0 64 64"><path d="M5 26 29 6V18Q61 17 58 55Q50 36 29 37V48Z" fill="#fff6c6" stroke="#6e3616" stroke-width="5" stroke-linejoin="round"/></svg></i>撤销</button>
          <button data-q6="reset" class="secondary">${icon('reset')}重来</button>
          <button data-q6="hint" class="primary">${icon('bulb')}提示</button>
        </div>
        <button class="primary q6-next" hidden>${m.part+1<m.steps.length?'前往'+m.steps[m.part+1].title+' ›':'领取奖励'}</button>
      </aside>`;
    const find=s=>root.querySelector(s),board=find('.quest-scene');
    const say=t=>{if(root.contains(board))find('.q6-note').textContent=t;};
    const FREE_HINTS=2;
    const aid=()=>find('.q6-aid').textContent=m.aid?actor+'帮忙 · 还可免费提示 '+m.aid+' 次':
      (!m.paid?'独立完成可得三星':
        m.paid<FREE_HINTS?'已用提示 '+m.paid+' / '+FREE_HINTS+' · 仍可三星':
        m.paid===FREE_HINTS?'已用提示 '+FREE_HINTS+' / '+FREE_HINTS+' · 再点提示会少一颗星':
        '通关可得两星 · 下次试试独立完成');
    let finished=false,claimed=false,shown=false,resetAt=null,justReset=false;
    const armReset=on=>{const b=find('[data-q6="reset"]');if(!b)return;b.classList.toggle('armed',on);b.innerHTML=icon('reset')+(on?'再点一次':'重来');};
    function finish(){
      if(!finished||claimed||!root.contains(board)||root.hidden||document.querySelector('#popup').open)return;
      claimed=true;done();
    }
    function win(text){
      if(finished||!root.contains(board))return;
      finished=true;board.inert=true;
      session?.advance?.();
      m.summary=text;say(text);
      find('.q6-info').classList.add('q6-cleared');
      find('.q6-aid').textContent='任务完成！';
      find('.q6-controls').hidden=true;
      find('.q6-next').hidden=false;
      find('.q6-next').onclick=finish;
      if(m.part+1===m.steps.length)setTimeout(finish,850);
      else sound('hit');
    }
    const variant=session?.variant??(m.replay+q.tier+Number(boss)*3);
    say(q.how);aid();
    const game=Harbor[q.kind](board,{variant,tier:q.tier,win,say,sound,art,session});
    function cancelReset(){
      if(resetAt!==null)armReset(false);
      resetAt=null;
    }
    const playing=()=>{shown=false;justReset=false;cancelReset();};
    board.addEventListener('click',playing,true);
    board.addEventListener('pointerdown',playing,true);
    find('.q6-controls').onclick=e=>{
      const k=e.target.closest('[data-q6]')?.dataset.q6;
      if(!k||finished||game.busy?.()||board.matches('.r6-moving')||board.querySelector('.cg-sail,.canal-done'))return;
      if(k==='reset'){
        // 2 秒内再点一次「重来」才会真的重来，避免误触丢失进度。
        const at=performance.now();
        if(resetAt===null||at-resetAt>2000){
          resetAt=at;armReset(true);
          say('再点一次「重来」，就会回到'+(boss?'这一段':'本关')+'的起点。');
          setTimeout(()=>{
            if(root.contains(board)&&resetAt===at){cancelReset();say(q.how);}
          },2000);
          sound('tap');
          return;
        }
        cancelReset();justReset=true;m.paid=session?.previousPaid||0;aid();shown=false;
        say(q.how);game.reset();session?.save?.([]);sound();
        return;
      }
      cancelReset();
      if(k==='hint'&&!shown){
        if(m.aid)m.aid--;else m.paid++;
        shown=true;aid();
        session?.save?.();
      }
      if(k==='undo'&&justReset){say('已重来，不能撤销上一步。');return;}
      if(k!=='hint')shown=false;
      game[k]();sound();
    };
  }
})();
