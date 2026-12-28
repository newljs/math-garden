// 离线思维出题器。各题先构造可行的整数条件，再转成文字和选项。
(() => {
  'use strict';

  const range = n => Array.from({length: n}, (_, i) => i);
  const sum = xs => xs.reduce((a, b) => a + b, 0);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const clean = n => typeof n === 'number' ? String(+n.toFixed(4)) : n;

  function random(seed) {
    let state = seed >>> 0;
    function n(lo, hi) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return lo + Math.floor((state / 4294967296) * (hi - lo + 1));
    }
    function shuffle(list) {
      const arr = list.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = n(0, i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
    // 先推进几步，避免相邻种子的首个小范围取值一致。
    for (let i = 0; i < 5; i++) n(0, 1);
    return {n, pick: arr => arr[n(0, arr.length - 1)], shuffle};
  }

  const card = (topic, prompt, hint, explanation, key, wrong, unit = '') =>
    ({topic, prompt, hint, explanation, key, wrong, unit});

  // d 是难度，n(a,b) 取闭区间内的整数。每类题的首选干扰项来自常见误解。
  const forms = {
    等量代换({d,n,pick}) {
      const [a,b,c] = pick([['西瓜','梨','枣'],['南瓜','苹果','栗子'],['木箱','木盒','木块']]);
      const x = n(2,3+d), y = n(2,4+d), z = d ? 2 : 1, k = d===2 ? 2 : 1;
      const v = x*y*k;
      return card('天平小铺', `同种物品一样重。1 个${a}和 ${x} 个${b}一样重，${z} 个${b}和 ${z*y} 个${c}一样重。${k} 个${a}相当于几个${c}？`,
        `先把第二条线索变成“一个${b}有多重”，再换第一条线索。`,
        `每个${b}抵 ${y} 个${c}。${k} 个${a}抵 ${k*x} 个${b}，也就是 ${k*x} × ${y} = ${v} 个${c}。`,
        v, [x*y, x+y, k*x+y, v+x, v-y, k*x+y*z, v*2], ' 个');
    },

    余数定位({d,n,pick}) {
      const a = n(3+d,6+d), b = n(1,a-1), v = a*n(2+d,6+d)+b;
      const high = d===2, delta = n(1,a-1), limit = high ? v+delta : v-delta;
      const obj = pick(['桃子','贝壳','彩蛋','橙子']);
      return card('神秘小篮', `一篮${obj}每 ${a} 个装一盒，装满尽可能多的盒后还剩 ${b} 个。总数${high?'少于':'多于'} ${limit} 个，${high?'最多':'最少'}有几个？`,
        '把余下的先放旁边。每多装一整盒，总数会增加几个？',
        `符合余数的相邻数量有 ${v-a}、${v}、${v+a}。从 ${limit} 往${high?'小':'大'}找，最先碰到 ${v}，就是 ${(v-b)/a} 盒余 ${b} 个。`,
        v,[v-b, v+a, v-a, limit, v+1, v-1],' 个');
    },

    周期推理({d,n,shuffle,pick}) {
      const size = n(4,4+d), colors = shuffle(['红','黄','绿','蓝','橙','紫']).slice(0,size);
      const skip = d ? n(2,7) : 0, each = d===2 ? n(2,4) : 1;
      const k = n(6,19+d*4), pos = skip*each+k, index = (pos-1)%size;
      const obj = pick(['彩珠','彩球','彩灯']);
      return card('彩虹长队', `一排${obj}按${colors.join('、')}的顺序反复排列，从${colors[0]}开始。${skip?`先从开头拿走 ${skip} 组，每组 ${each} 个。`:''}从余下的开头数，第 ${k} 个是什么颜色？`,
        '想想它在最初的队伍中排第几，再按重复的一小段来分组。',
        `原来排第 ${pos}。每 ${size} 个一轮，前面有 ${Math.floor((pos-1)/size)} 整轮，它是下一轮第 ${index+1} 个，所以是${colors[index]}色。`,
        colors[index]+'色',colors.map(c=>c+'色'));
    },

    极端情况({d,n,pick}) {
      const k = d ? 2+d : n(2,3), counts = [n(k,k+4),n(k,k+3),d ? n(1,k-1) : n(k,5)];
      const worst = counts.map(v=>Math.min(v,k-1)), v = sum(worst)+1;
      const obj = pick(['珠子','卡片','积木','棋子']);
      return card('盲摸挑战', `袋中${obj}有红色 ${counts[0]} 个、蓝色 ${counts[1]} 个、绿色 ${counts[2]} 个。闭眼摸出不放回，至少摸几个能保证有 ${k} 个同色？`,
        '先想怎样尽量不凑齐同色。还要看每种颜色实际有几个。',
        `还没凑齐时，红、蓝、绿最多各取 ${worst.join('、')} 个，一共 ${v-1} 个。这种情况能做到，再摸一个才一定凑齐。`,
        v,[v-1,v+1,k,3*(k-1)+1,sum(counts),v-2],' 个');
    },

    移多补少({d,n,pick}) {
      const x = n(2,5+d*2), end = d ? n(1,x) : 0, diff = 2*x+(d===2?-end:end);
      const obj = pick(['星星','橡果','松子','宝石']);
      return card('口袋魔法', `甲比乙多 ${diff} 颗${obj}。甲给乙几颗后，${d===0?'两人就一样多':d===1?`甲比乙还多 ${end} 颗`:`乙反而比甲多 ${end} 颗`}？`,
        '每次递过去一颗，一个口袋少一颗，另一个口袋也有变化。',
        `每给一颗，甲的领先数就减少 2。要${d===2?'从领先变为落后':'达到目标'}，领先数要减少 ${x*2}，所以给 ${x} 颗。`,
        x,[x*2,diff,x+1,x-1,x+end,x+2],' 颗');
    },

    逆向还原({d,n,pick}) {
      const x=n(3,7+d), a=n(1,Math.min(4,x-1)), b=n(1,5), times=d+1;
      let y=x;
      for(let i=0;i<times;i++) y=2*y-a;
      const obj=pick(['蘑菇','松果','花苞']);
      return card('月光宝篮', `每夜篮中${obj}的数量变为两倍，每天一早拿走 ${a} 个。这样过了 ${times} 夜，最后一次拿走后还有 ${y} 个。第一夜前有几个？`,
        '从最后的数量往回走，先撤销早晨的动作，再撤销夜晚的变化。',
        `每次倒推都要先加回 ${a}，再除以 2。倒推 ${times} 次的数量变化是 ${[y,...range(times).map(i=>a+(y-a)/2**(i+1))].join(' → ')}。`,
        x,[x+a, x+1, x-1, x+b, x*2, x+a+1],' 个');
    },

    间隔计数({d,n,pick}) {
      const obj=pick(['钟声','鼓声','笛声']), a=n(3,6), b=n(a+1,9+3*d), gap=n(2,4+d);
      const v=(b-1)*gap;
      return card('森林回声', `${obj}每次间隔相同。响 ${a} 次，从第一声到最后一声用了 ${(a-1)*gap} 秒。响 ${b} 次，从第一声到最后一声要几秒？`,
        '把每一声画成一个点。时间用在点上，还是用在相邻两点之间？',
        `${a} 声有 ${a-1} 个间隔，每个间隔 ${gap} 秒。${b} 声有 ${b-1} 个间隔，合计 ${v} 秒。`,
        v,[b*gap,v-gap,v+1,v+gap*2,v-1],' 秒');
    },

    终点判断({d,n,pick}) {
      const obj=pick(['小蜗牛','小毛虫','小壁虎']), net=n(1,3+d), down=n(1,3+d), up=net+down;
      const day=n(3,6+2*d), start=d?n(1,5):0, target=start+(day-1)*net+up-n(0,net-1);
      return card('爬上树冠', `${obj}从离地 ${start} 米处出发，白天向上爬 ${up} 米，夜里滑下 ${down} 米。它第一次到达离地 ${target} 米处是第几天？`,
        '到顶的那天还需要计算夜里滑下的距离吗？',
        `一昼夜净爬 ${net} 米。第 ${day-1} 天最多到 ${start+(day-2)*net+up} 米，第 ${day} 天能到 ${start+(day-1)*net+up} 米，所以第 ${day} 天首次达到。`,
        day,[day+1,day-1,Math.ceil((target-start)/net),day+2,day-2],' 天');
    },

    数位统计({d,n,pick}) {
      const digit=d===2 ? 0 : n(1,7), lo=d ? n(1,20) : 1;
      const hi=d===2?n(118,196):n(10*digit+10,99);
      const positions=[1,10,100].map(p=>range(hi-lo+1).filter(i=>i+lo>=p&&Math.floor((i+lo)/p)%10===digit).length);
      const v=sum(positions), single=range(hi-lo+1).filter(i=>String(i+lo).includes(String(digit))).length;
      return card('印章工坊', `${pick(['树屋','花盆','书架'])}编号从 ${lo} 到 ${hi}，两端都算，不在开头补零。每印一个数字就盖一次章。数字 ${digit} 要盖多少次？`,
        '个位和十位分开数。同一个编号里，目标数字可能出现两次。',
        `个位有 ${positions[0]} 次，十位有 ${positions[1]} 次，百位有 ${positions[2]} 次。每次都单独计数，共 ${v} 次。`,
        v,[single,v-1,v+1,positions[0],positions[1],v+2],' 次');
    },

    方阵分层({d,n,pick}) {
      const t=1+d, w=n(2*t+2,2*t+7), h=n(w+1,w+6);
      const inner=(w-2*t)*(h-2*t), v=w*h-inner;
      const obj=pick(['地砖','花盆','彩灯']);
      return card('换新计划', `${obj}排成长方阵，${h} 行，每行 ${w} 个。把最外侧连续 ${t} 圈的${obj}全部换掉，共要换几个？`,
        '不妨反过来，先找出中间完全不需要更换的长方阵。',
        `两侧各去掉 ${t} 层，内圈剩 ${h-2*t} 行，每行 ${w-2*t} 个。总数 ${h*w} 减去 ${inner}，要换 ${v} 个。`,
        v,[inner,(h+w)*2*t,(h+w-2)*2*t,v-4,v+4,v+2],' 个');
    },

    分类枚举({d,n,shuffle}) {
      const a=shuffle(range(9).map(i=>i+1)).slice(0,n(3+d,5+d));
      if(d) a.push(0);
      const cards=shuffle(a), threshold=d===2?a[n(0,2)]*10:0;
      const eligible=cards.filter(c=>c>0&&c*10>=threshold), v=eligible.length*(a.length-1);
      return card('两位数密码', `有数字卡 ${cards.join('、')} 各一张。任选两张拼成一个两位数，首位不能是零。能拼出多少个${threshold?'不小于 '+threshold+' 的':''}不同两位数？`,
        '先固定十位，列出哪些数字能放在这个位置，再挑个位。',
        `十位可用 ${eligible.sort().join('、')}。每次用掉一张，个位都能从另外 ${a.length-1} 张里选，共 ${eligible.length} × ${a.length-1} = ${v} 个。`,
        v,[a.length**2,a.length*(a.length-1),eligible.length*a.length,v-1,v+1,v+eligible.length],' 个');
    },

    盈亏比较({d,n,pick}) {
      const bags=n(5,9+6*d), a=n(3,7+3*d), gap=n(1,2+2*d), extra=n(1,bags-1), missing=gap*bags-extra;
      const v=a*bags+extra, obj=pick(['种子','糖果','珍珠']);
      return card('分袋难题', `往同一批袋子装${obj}。每袋装 ${a} 粒，多出 ${extra} 粒。每袋装 ${a+gap} 粒，又缺 ${missing} 粒。共有多少粒${obj}？`,
        '从有多余到不够用，所有袋子的总需求增加了多少？',
        `需求增加 ${extra} + ${missing} = ${extra+missing} 粒，每袋多装 ${gap} 粒，共 ${bags} 袋。原有 ${a} × ${bags} + ${extra} = ${v} 粒。`,
        v,[a*bags,(a+gap)*bags,v+extra,v-missing,v+gap,v+1],' 粒');
    },

    行程比较({d,n,pick}) {
      const a=n(3,7+d), t=n(5,10+3*d), speed=n(2,6+2*d)*5;
      const b=d ? n(2,6) : 0, obj=pick(['小火车','观光列车','货运列车']);
      return card('穿越山谷', `一列${obj}匀速行驶。完全通过${b?`长 ${b*speed} 米的短桥`:'一根路灯杆'}用 ${a+b} 秒，完全通过长 ${(b+t)*speed} 米的隧道用 ${a+b+t} 秒。车长几米？`,
        '两次从车头进入到车尾离开都包括一个车长。两段路程相差多少？',
        `多走 ${t*speed} 米多用 ${t} 秒，速度是每秒 ${speed} 米。第一次共走 ${(a+b)*speed} 米，扣除 ${b*speed} 米，车长 ${a*speed} 米。`,
        a*speed,[speed,(a+b)*speed,(a+1)*speed,(a-1)*speed,(a+t)*speed,a*speed+10],' 米');
    },

    统筹安排({d,n,pick}) {
      const cap=2+d, count=cap*n(1,3)+n(1,cap-1), time=n(2,5+d);
      const turns=Math.ceil(2*count/cap), v=turns*time, obj=pick(['松饼','豆饼','玉米饼']);
      return card('双面烘烤', `有 ${count} 张${obj}，每张两面都要烤。每轮 ${time} 分钟，每张最多烤一面，炉子每轮最多放 ${cap} 张。每轮后可换饼，最少用几分钟？`,
        '按要烤的总面数计算最少轮数。把饼编号，试着轮流放入。',
        `共 ${2*count} 面，至少要 ${turns} 轮。把编号从头到尾写两遍，按每 ${cap} 个一轮分开，同轮不会重复，刚好 ${v} 分钟。`,
        v,[Math.ceil(count/cap)*2*time,(turns-1)*time,v+time,count*2*time,v+1,turns],' 分钟');
    },

    三角形边界({d,n,pick}) {
      const a=n(3,6+d*2), b=n(a+1,a*2+2);
      const lo=d?n(1,b-1):1, hi=d===2?n(b+1,b+a+1):b+a+2;
      const left=Math.max(lo,b-a+1), right=Math.min(hi,a+b-1), v=right-left+1;
      return card('屋顶选材', `两根${pick(['竹竿','木条','细棒'])}分别长 ${a} 厘米、${b} 厘米。第三根从 ${lo} 到 ${hi} 厘米的整数长度中选。能围成三角形的第三边有几种长度？`,
        '先考虑第三根最短能多短，再考虑它最长能多长。等号能取吗？',
        `第三边必须大于 ${b-a} 且小于 ${b+a}。再结合可选范围，${left} 到 ${right} 厘米都行，含两端共 ${v} 种。`,
        v,[v+1,v-1,v+2,hi-lo+1,2*a,2*a-1,v+3],' 种');
    },

    平均数还原({d,n,pick}) {
      const a=n(3,6+d), before=n(12,24)*10, delta=n(1,4)*(d===0?10:1);
      const add=d===2?2:1, after=before+delta, v=(after*(a+add)-before*a)/10;
      const obj=pick(['松鼠队','白兔队','小鹿队']);
      return card('新队员', `${obj}原有 ${a} 人，平均得 ${before/10} 分。加入 ${add} 人后，原队员得分不变，全队平均得 ${after/10} 分。新队员共得几分？`,
        '平均分不能直接相减。分别算出加入前和加入后全队的总分。',
        `现在共 ${a+add} 人，总分 ${after*(a+add)/10}。原来的总分是 ${before*a/10}，相减得到新队员的 ${v} 分。`,
        v,[after/10,delta/10,v+delta/10,v-delta/10,v+1,v-1],' 分');
    },

    假设替换({d,n,pick}) {
      const count=n(7,12+4*d), correct=n(2,count-2), plus=n(3,6+d), minus=n(1,2+d);
      const initial=minus*count+(d===2?n(2,15):0), score=initial+correct*plus-(count-correct)*minus;
      return card('星星擂台', `${pick(['小鹿','小熊','小兔'])}有 ${initial} 颗星，答了 ${count} 道题。答对一题加 ${plus} 颗，答错一题扣 ${minus} 颗。最后有 ${score} 颗，答对了几道？`,
        '假设全答错，再把一道错题换成对题。总分会多出几颗星？',
        `全答错还剩 ${initial-minus*count} 颗。每把一道错题改对会多 ${plus+minus} 颗。实际多了 ${correct*(plus+minus)} 颗，所以答对 ${correct} 道。`,
        correct,[count-correct,correct+1,correct-1,correct+2,correct-2],' 道');
    },

    小数区间({d,n,pick}) {
      const a=n(12,39), slots=d+1, price=n(2,6), min=10*a-5, max=min+9;
      const high=d===1, val=(high?max:min)*slots*price/100;
      return card('果酱标签', `每瓶${pick(['果酱','蜂蜜','花蜜'])}的实际质量用千克表示，都是两位小数，四舍五入到十分位都是 ${(a/10).toFixed(1)}。按每千克 ${price} 元算，${slots} 瓶${high?'最多':'最少'}值多少元？`,
        '先找所有能舍入到标签数的两位小数。上、下边界都能取到吗？',
        `每瓶可能重 ${min/100} 到 ${max/100} 千克。取${high?'最大':'最小'}值，${slots} 瓶共重 ${(high?max:min)*slots/100} 千克，值 ${val} 元。`,
        val,[a*slots*price/10,(high?min:max)*slots*price/100,val+0.01*slots*price,val-0.01*slots*price,val+0.1],' 元');
    },

    共边建模({d,n,pick}) {
      const sides=n(4,7), x=n(3,8+4*d), length=n(11,36), sticks=(sides-1)*x+1;
      return card('花架工坊', `${pick(['木匠','园丁','小熊'])}用每根长 ${length/10} 米的木棒搭一排正${'〇一二三四五六七'[sides]}边形花架。每边用一根，每添一个只共用前一个的一条边。共用木棒 ${length*sticks/10} 米，搭了几个？`,
        '先求木棒根数。第一个花架用几根，后面每个又要添几根？',
        `共用 ${sticks} 根。第一个占 ${sides} 根，后面每个添 ${sides-1} 根。剩下的 ${sticks-sides} 根可添 ${x-1} 个，一共有 ${x} 个。`,
        x,[x-1,x+1,Math.ceil(sticks/sides),x+2,x-2,sticks],' 个');
    },

    水量守恒({d,n,pick}) {
      const ratio=n(2,3+d), unit=n(21,56), take=n(7,unit-7);
      const left=ratio*unit+take, right=unit-take, obj=pick(['果汁','清水','牛奶']);
      return card('两桶调配', `甲桶有 ${left/10} 升${obj}，乙桶有 ${right/10} 升。从甲倒给乙几升后，甲的${obj}正好是乙的 ${ratio} 倍？全程没有洒出。`,
        '两桶的总量始终不变。先按最后的倍数分配，看看乙桶应该有多少。',
        `两桶共 ${(left+right)/10} 升。倒完后乙占 1 份，甲占 ${ratio} 份，每份 ${unit/10} 升。乙从 ${right/10} 升增至 ${unit/10} 升，需倒 ${take/10} 升。`,
        take/10,[unit/10,(left-right)/10,(left-ratio*right)/10,(take+1)/10,(take-1)/10,(take+unit)/10],' 升');
    },

    公倍数筛选({d,n,pick}) {
      const factor=n(2,3+d), a=factor*n(2,4), b=a+factor, cycle=a*b/gcd(a,b);
      const skip=d?cycle*n(1,d+1)-n(0,cycle-1):0, v=(Math.floor(skip/cycle)+1)*cycle;
      return card('星光信号', `两盏${pick(['星灯','彩灯','信号灯'])}从第 0 秒一起闪，之后分别每 ${a} 秒、${b} 秒闪一次。严格晚于第 ${skip} 秒的第一次同时闪光在第几秒？`,
        '先找一起闪光的最短周期。注意题目允许的时间从哪一秒开始。',
        `${a} 和 ${b} 的最小公倍数是 ${cycle}。同时闪光的时刻都是它的整数倍，刚超过 ${skip} 的第一个是 ${v}。`,
        v,[a*b,a+b,cycle,v+cycle,v-cycle,v+1,v+factor],' 秒');
    },

    空间分类({d,n,pick}) {
      const size=n(3+d,7+d), q=[2,1,0][d];
      const k=size-2, counts=[k**3,6*k*k,12*k,8];
      const why=[`去掉六个外层，内部每边还剩 ${k} 块，共 ${k} 的三次方`,`每个面去掉边缘，剩 ${k} × ${k} 块，共有六个面`,`在棱上但不在顶点，每条棱有 ${k} 块，共有十二条棱`];
      return card('彩色积木', `正方体六面都涂${pick(['红','蓝','绿'])}色，再沿每条棱 ${size} 等分，切成相同的小正方体。恰有 ${q} 个面被涂色的小正方体共有几块？`,
        '把顶点、棱的中间、面的内部和正方体里面分开考虑。',
        `${why[q]}，所以有 ${counts[q]} 块。`,counts[q],[...counts,size**3,6*size*size,12*size],' 块');
    },

    分数筛选({d,n,pick}) {
      const b=pick([[6,8,9,10,12],[12,14,15,16,18,20],[18,20,21,24,25,28,30]][d]);
      const lo=d?n(1,Math.floor(b/3)):1, hi=d===2?n(Math.ceil(2*b/3),b-1):b-1;
      const list=range(hi-lo+1).map(i=>i+lo).filter(v=>gcd(v,b)===1);
      return card('分数通行证', `分母固定为 ${b}，分子从 ${lo} 到 ${hi} 的整数中选，包含两端。写出的分数里有几个已经是最简分数？`,
        '分子和分母只要有大于一的公因数就能约分。先找分母的质因数。',
        `去掉与 ${b} 有公共质因数的数，可用的分子为 ${list.join('、')}，共 ${list.length} 个。`,
        list.length,[hi-lo+1,hi-lo+1-list.length,list.length+1,list.length-1,list.length+2,list.length+3],' 个');
    },

    比例变化({d,n,pick}) {
      const a=n(2,3+d), b=n(a+3,a+6), drop=n(1,1+d), unit=n(3,12);
      const same=d>0 ? 2 : 1, left=a*same, right=b*same;
      const obj=pick(['彩珠','卡片','纽扣']);
      return card('双色宝盒', `红、蓝两种${obj}的数量比是 ${left}∶${right}。取出 ${drop*unit} 个蓝色的，红、蓝数量比就变成 ${a}∶${b-drop}。原有多少个蓝色的？`,
        '红色数量没变。先让两次的比中，表示红色的份数相同。',
        `原来的比可写成 ${a}∶${b}。蓝色减少 ${drop} 份对应 ${drop*unit} 个，所以每份 ${unit} 个，原有 ${b} × ${unit} = ${b*unit} 个蓝色的。`,
        b*unit,[a*unit,(b-drop)*unit,(b+drop)*unit,b*drop*unit,b*unit+1,b*unit-1],' 个');
    },

    百分数基准({d,n,pick}) {
      const rise=pick([10,20,30,40,50]), cut=d?pick([10,20,30,40]):0;
      const x=n(1,4+d)*100, middle=x*(100+rise)/100, y=middle*(100-cut)/100;
      const obj=pick(['桃树','梨树','杏树']);
      return card('果园档案', `园中${obj}先比原来增加 ${rise}%，${cut?`又移走增加后总数的 ${cut}%，`:''}现在有 ${y} 棵。原来有多少棵？`,
        '每次变化时，百分数对应的整体是什么？从最后一次变化往前推。',
        `${cut?`移走前有 ${y} ÷ ${100-cut}% = ${middle} 棵。`:''}这时的 ${middle} 棵是原来的 ${100+rise}%，所以原有 ${x} 棵。`,
        x,[middle,y,x+10,x-10,x+rise,x+cut,x+100],' 棵');
    },

    分数倒推({d,n,pick}) {
      const a=n(2,4+d), b=n(2,5+d), u=n(2,5), bonus=d===2?n(1,Math.min(3,(a-1)*u-1))*b:0;
      const start=a*b*u, mid=(a-1)*b*u-bonus, end=mid*(b-1)/b;
      return card('翻页小精灵', `${pick(['小熊','小鹿','小兔'])}第一天读了整本书的 1/${a}${bonus?'，又多读了 '+bonus+' 页':''}。第二天读了余下的 1/${b}，还剩 ${end} 页。这本书有多少页？`,
        '把第二天开始时的页数当成一整份，先确定那时还没读多少页。',
        `第二天开始剩 ${end} ÷（${b-1}/${b}）= ${mid} 页。${bonus?'加回多读的 '+bonus+' 页，':''}${mid+bonus} 页占整本的 ${a-1}/${a}，所以共有 ${start} 页。`,
        start,[mid,mid+bonus,start+b,start-b,start+bonus,start+1,mid+a],' 页');
    },

    比例尺面积({d,n,pick}) {
      const a=n(1,3+d), b=a+n(1,3+d), k=n(1,4), scale=pick([100,1000,10000]);
      const v=b*b*k, src=a*a*k;
      return card('缩放地图', `同一片${pick(['花田','森林','果园'])}在比例尺 1∶${b*scale} 的图上占 ${src} 平方厘米。改画在比例尺 1∶${a*scale} 的图上，占多少平方厘米？`,
        '挑一个小正方形来想。长和宽在新图上各放大几倍？',
        `图上每段长度都变为原来的 ${b}/${a}，面积的倍数要乘两次。${src} ×（${b}/${a}）×（${b}/${a}）= ${v} 平方厘米。`,
        v,[a*b*k,src,v+b,v-b,v+1,v-1],' 平方厘米');
    },

    工程进度({d,n,pick}) {
      const teams=n(2,4+d), size=n(2,5), days=n(2,4+d), used=n(1,5);
      const before=(teams+1)*size, after=teams*size, left=teams*days, v=(teams+1)*days+used;
      return card('工期倒计时', `${before} 人原计划 ${left+used} 天完成${pick(['栽树','铺路','采摘'])}。做完 ${used} 天后调走 ${size} 人。每人每天工作量相同，实际从开始到完成一共要几天？`,
        '只给剩下的工作重新分配人手，最后别忘了已经做完的时间。',
        `余下的任务相当于一人做 ${before} × ${left} = ${before*left} 天。由 ${after} 人继续要 ${v-used} 天，加上已做的 ${used} 天，共 ${v} 天。`,
        v,[v-used,left+used,v+used,days,v+1,v-1],' 天');
    },

    排水体积({d,n,pick}) {
      const a=n(1,2+d), b=a+n(1,3), unit=n(1,4);
      const rise=b*b*unit, v=a*a*unit;
      return card('水面升高', `甲、乙两个直圆柱容器的内底面半径比为 ${a}∶${b}。各放一块体积相同的${pick(['石头','铁块','铜块'])}，都完全浸没且水未溢出。甲水面上升 ${rise} 厘米，乙上升几厘米？`,
        '排开的水体积相等。想想圆的半径比会怎样影响面积比。',
        `底面积比为 ${a*a}∶${b*b}。水面升高的距离与底面积成反比，乙升高 ${rise} × ${a*a}/${b*b} = ${v} 厘米。`,
        v,[a*b*unit,rise,v+a,v+1,v+b,v+unit],' 厘米');
    },

    必胜策略({d,n,pick}) {
      const max=n(4,4+d), goal=d===2?1:0, first=n(1,max), count=n(2,4)*(max+1)+first+goal;
      const obj=pick(['松果','栗子','核桃']);
      return card('最后一个', `两人轮流拿 ${count} 个${obj}，每次至少拿 1 个，最多 ${max} 个。拿走最后一个的人${goal?'输':'赢'}。你先手，第一步拿几个才能保证有办法获胜？`,
        '从最后剩下几个时最不想轮到自己开始想。怎样让一来一回拿走固定数量？',
        `先拿 ${first} 个，留下 ${count-first} 个。之后对手每拿一次，你都和他凑成 ${max+1} 个。最后${goal?'只剩一个给对手拿':'正好由你拿完'}。`,
        first,range(max).map(i=>i+1),' 个');
    },

    路径计数({d,n,pick}) {
      const x=n(3,3+d), y=n(2,3+d), a=n(1,x-1), b=n(1,y-1);
      const ways=(w,h)=>{let v=1;for(let i=1;i<=h;i++)v=v*(w+i)/i;return v;};
      const all=ways(x,y), before=ways(a,b), after=ways(x-a,y-b), v=all-before*after;
      return card('封闭路口', `到${pick(['花园','树屋','营地'])}要向右走 ${x} 格、向上走 ${y} 格，只许右移或上移。起点向右 ${a} 格再向上 ${b} 格的路口被封。还有几种路线？`,
        '给起点写上 1，封闭处写 0。每个路口的走法由哪两个方向合过来？',
        `逐格把左边和下边的路线数相加。也可从全部 ${all} 条中，减去经封闭点的 ${before} × ${after} 条，剩 ${v} 条。`,
        v,[all,before*after,all-before-after,v+1,v-1,v+2],' 种');
    },

    消长平衡({d,n,pick}) {
      const growth=n(1,4+d), unit=n(1,3+d), init=unit*12, a=growth+6, b=growth+3, c=growth+4;
      const obj=pick(['羊','鹿','兔']);
      return card('青草牧场', `牧草每天匀速生长，每只${obj}每天食量相同。原有草和新草正好够 ${a} 只吃 ${2*unit} 天，或 ${b} 只吃 ${4*unit} 天。换成 ${c} 只，可吃几天？`,
        '把每只每天的食量记作一份。两种吃法的总食量之差来自哪里？',
        `两次食量差 ${growth*2*unit} 份，相差 ${2*unit} 天，每天新长 ${growth} 份。原有 ${init} 份，${c} 只每天净吃 4 份，可吃 ${unit*3} 天。`,
        unit*3,[unit*2,unit*4,unit*3+1,unit*3-1,unit*6,growth+1],' 天');
    },

    容斥计数({d,n,pick}) {
      const a=n(3,8+d), b=n(3,8+d), c=n(3,8+d), ab=n(2,6), ac=n(2,6), bc=n(2,6), all=n(1,d+3);
      const one=a+b+c, two=ab+ac+bc, counts=[a+ab+ac+all,b+ab+bc+all,c+bc+ac+all];
      const pairs=[ab+all,ac+all,bc+all], total=one+two+all, v=[total,two,one][d];
      return card(pick(['森林社团','兴趣小组']), `甲、乙、丙三组各有 ${counts.join('、')} 人。甲乙、甲丙、乙丙都参加的各有 ${pairs.join('、')} 人，均含三组都参加的 ${all} 人。${['至少参加一组','恰好参加两组','只参加一组'][d]}的有几人？`,
        '先把三组都参加的人单独放出来。每一对重叠中，还剩多少人？',
        `两两重叠之和为 ${sum(pairs)}，扣掉三次 ${all} 得恰好两组 ${two} 人。总人次 ${sum(counts)} 减 ${two} × 2 和 ${all} × 3，得只参加一组 ${one} 人。共 ${total} 人。`,
        v,[total,two,one,sum(pairs),sum(counts)-sum(pairs),v+all,v+1],' 人');
    }
  };

  // 一个关卡轮换四类题。奥数按初、中、高阶安排不同的策略和知识点。
  const levels = [
    ['等量代换 周期推理 移多补少 余数定位', '余数定位 逆向还原 极端情况 周期推理', '极端情况 逆向还原 等量代换 移多补少'],
    ['间隔计数 移多补少 逆向还原 数位统计', '终点判断 余数定位 数位统计 间隔计数', '数位统计 终点判断 极端情况 逆向还原'],
    ['分类枚举 余数定位 终点判断 周期推理', '方阵分层 数位统计 分类枚举 间隔计数', '方阵分层 分类枚举 逆向还原 极端情况'],
    ['盈亏比较 间隔计数 方阵分层 分类枚举', '行程比较 终点判断 盈亏比较 数位统计', '统筹安排 盈亏比较 行程比较 极端情况'],
    ['平均数还原 假设替换 三角形边界 盈亏比较', '三角形边界 分类枚举 统筹安排 行程比较', '假设替换 平均数还原 逆向还原 统筹安排'],
    ['小数区间 平均数还原 假设替换 共边建模', '共边建模 水量守恒 盈亏比较 三角形边界', '水量守恒 小数区间 统筹安排 行程比较'],
    ['公倍数筛选 分数筛选 共边建模 极端情况', '空间分类 三角形边界 公倍数筛选 方阵分层', '分数筛选 空间分类 公倍数筛选 统筹安排'],
    ['分数倒推 比例变化 分数筛选 水量守恒', '百分数基准 比例变化 小数区间 空间分类', '比例变化 分数倒推 百分数基准 公倍数筛选'],
    ['比例尺面积 排水体积 比例变化 百分数基准', '工程进度 排水体积 分数倒推 极端情况', '工程进度 比例尺面积 排水体积 百分数基准'],
    ['必胜策略 极端情况 逆向还原 周期推理', '路径计数 盈亏比较 假设替换 统筹安排', '消长平衡 容斥计数 工程进度 分数倒推']
  ];

  function topics(chapter,stage) {
    return levels[chapter][stage].split(' ');
  }

  function generate(chapter,stage,seed=0,difficulty=1,skill) {
    const pool=topics(chapter,stage);
    const type=pool.includes(skill) ? skill : pool[seed%pool.length];
    const rng=random((seed ^ ((chapter+1)*10007) ^ ((stage+1)*70001) ^ (difficulty*132721)) >>> 0);
    const {topic,prompt,hint,explanation,key,wrong,unit}=forms[type]({...rng,d:difficulty});
    const correct=clean(key)+unit;
    const distractors=[];
    for (const value of wrong) {
      if (typeof value==='number' && value<=0) continue;
      const label=clean(value)+unit;
      if (label!==correct && !distractors.includes(label)) distractors.push(label);
    }
    // 部分常见误解偶尔会算出同一个数，用邻近的答案补足。
    for (let i=1;distractors.length<3;i++) {
      const label=clean(key+i)+unit;
      if (!distractors.includes(label)) distractors.push(label);
    }
    const choices=rng.shuffle([correct,...rng.shuffle(distractors.slice(0,5)).slice(0,3)]);
    return {topic,prompt,choices,answer:choices.indexOf(correct),explanation,hint,skill:type};
  }

  window.GardenGenerator={generate,topics};
})();
