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

  const card = (topic, prompt, hint, explanation, key, wrong, unit = '', figure = null) =>
    ({topic, prompt, hint, explanation, key, wrong, unit, ...(figure ? {figure} : {})});

  // 可选题图字段 figure：{view:[x,y,w,h] 或 [w,h], label, caption, items:[...]}。
  // items 支持 line / polyline / polygon / rect / circle / dot / text；公共样式键为 stroke、fill、width、dashed。
  const FIG_COLORS = {ink:'#5b3015', line:'#6a3a1c', green:'#6fb43e', leaf:'#c9e88a', paper:'#fff8de', yellow:'#ffd166', coral:'#ef6a52', blue:'#4aa7d8', white:'#fffdf3'};
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function figureNumber(v) {
    const n = Number(v);
    return Number.isFinite(n) ? String(+n.toFixed(2)) : null;
  }
  function figureColor(value, fallback) {
    if (value === 'none') return 'none';
    if (typeof value === 'string') {
      if (Object.prototype.hasOwnProperty.call(FIG_COLORS, value)) return FIG_COLORS[value];
      if (/^#[0-9a-f]{3,8}$/i.test(value)) return value;
    }
    return fallback;
  }
  function figureStroke(item, fill) {
    const width = Number.isFinite(Number(item.width)) && Number(item.width) > 0 ? Number(item.width) : 2.4;
    const dash = item.dashed ? ` stroke-dasharray="${figureNumber(width*1.4)} ${figureNumber(width*1.1)}"` : '';
    return `fill="${fill === undefined ? figureColor(item.fill, 'none') : fill}" stroke="${figureColor(item.stroke, FIG_COLORS.line)}" stroke-width="${figureNumber(width)}"${dash} stroke-linecap="round" stroke-linejoin="round"`;
  }
  function renderFigure(figure) {
    if (!figure || typeof figure !== 'object' || !Array.isArray(figure.items)) return '';
    const rawView = Array.isArray(figure.view) ? figure.view.map(Number) : [];
    const view = rawView.length === 4 ? rawView : rawView.length === 2 ? [0, 0, ...rawView] : [0, 0, 240, 160];
    if (view.some(v => !Number.isFinite(v)) || view[2] <= 0 || view[3] <= 0) return '';
    const parts = [];
    for (const item of figure.items) {
      if (!item || typeof item !== 'object') continue;
      if (item.type === 'line') {
        const pts = [item.x1, item.y1, item.x2, item.y2].map(figureNumber);
        if (pts.includes(null)) continue;
        parts.push(`<line x1="${pts[0]}" y1="${pts[1]}" x2="${pts[2]}" y2="${pts[3]}" ${figureStroke(item)}/>`);
      } else if (item.type === 'polyline' || item.type === 'polygon') {
        if (!Array.isArray(item.points)) continue;
        const pts = item.points.map(p => Array.isArray(p) ? [figureNumber(p[0]), figureNumber(p[1])] : null)
          .filter(p => p && !p.includes(null));
        if (pts.length < 2) continue;
        const closed = item.type === 'polygon' || !!item.closed;
        const fill = figureColor(item.fill, closed ? FIG_COLORS.leaf : 'none');
        parts.push(`<${closed ? 'polygon' : 'polyline'} points="${pts.map(p => p.join(',')).join(' ')}" ${figureStroke(item, fill)}/>`);
      } else if (item.type === 'rect') {
        const x = figureNumber(item.x), y = figureNumber(item.y), w = figureNumber(item.w), h = figureNumber(item.h);
        if ([x, y, w, h].includes(null) || Number(item.w) < 0 || Number(item.h) < 0) continue;
        const rx = Number(item.rx) > 0 ? ` rx="${figureNumber(item.rx)}"` : '';
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx} ${figureStroke(item, figureColor(item.fill, FIG_COLORS.paper))}/>`);
      } else if (item.type === 'circle') {
        const cx = figureNumber(item.cx), cy = figureNumber(item.cy), r = figureNumber(item.r);
        if ([cx, cy, r].includes(null) || Number(item.r) < 0) continue;
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" ${figureStroke(item)}/>`);
      } else if (item.type === 'dot') {
        const cx = figureNumber(item.cx ?? item.x), cy = figureNumber(item.cy ?? item.y);
        const r = figureNumber(item.r === undefined ? 2.6 : item.r);
        if ([cx, cy, r].includes(null) || (item.r !== undefined && Number(item.r) < 0)) continue;
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${figureColor(item.fill, FIG_COLORS.ink)}"/>`);
      } else if (item.type === 'text') {
        const x = figureNumber(item.x), y = figureNumber(item.y), size = figureNumber(item.size === undefined ? 10 : item.size);
        if ([x, y, size].includes(null) || item.text === undefined || item.text === null) continue;
        const anchor = ['start', 'middle', 'end'].includes(item.anchor) ? item.anchor : 'middle';
        const weight = item.bold || item.weight === 'bold' ? ' font-weight="700"' : '';
        parts.push(`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${figureColor(item.fill, FIG_COLORS.ink)}" stroke="none"${weight}>${escapeHtml(item.text)}</text>`);
      }
    }
    if (!parts.length) return '';
    const caption = figure.caption ? `<figcaption>${escapeHtml(figure.caption)}</figcaption>` : '';
    return `<figure class="q-figure"><svg viewBox="${view.map(v => figureNumber(v)).join(' ')}" role="img" aria-label="${escapeHtml(figure.label || '题目配图')}" focusable="false">${parts.join('')}</svg>${caption}</figure>`;
  }

  // 竖式谜只从唯一解模板中抽题：□b × k = c□e，给定 b、k、c、e 时首位只有一种填法。
  const vertical = (() => {
    const list = [];
    for (let k = 3; k <= 9; k++) for (let b = 1; b <= 9; b++)
      for (let c = 1; c <= 9; c++) for (let e = 0; e <= 9; e++) {
        const sols = [];
        for (let a = 1; a <= 9; a++) {
          const p = (10 * a + b) * k;
          if (Math.floor(p / 100) === c && p % 10 === e) sols.push(a);
        }
        if (sols.length === 1) list.push([b, k, c, e, sols[0]]);
      }
    return list;
  })();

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
      return card('彩虹长队', `一排${obj}按${colors.join('、')}的顺序反复排列，从${colors[0]}开始。${skip?`先从开头拿走 ${skip*each} 个。`:''}从余下的开头数，第 ${k} 个是什么颜色？`,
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
      return card('月光宝篮', `每夜篮中${obj}的数量变为两倍，随后在早晨拿走 ${a} 个。这样经过 ${times} 夜，最后一次拿完后还有 ${y} 个。第一夜前有几个？`,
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
      return card('换新计划', `${obj}排成长方阵，${h} 行，每行 ${w} 个。把最外侧连续 ${t} 圈（每圈指紧贴外边的一层）的${obj}全部换掉，共要换几个？`,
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
      return card('双面烘烤', `有 ${count} 张${obj}，每张两面都要烤。每轮 ${time} 分钟，每轮中每张饼最多烤一面，炉子每轮最多放 ${cap} 张。每轮后可换饼，最少用几分钟？`,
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
      return card('花架工坊', `${pick(['木匠','园丁','小熊'])}用每根长 ${length/10} 米的木棒搭一排正${'〇一二三四五六七'[sides]}边形花架。每边用一根，每添一个只与前一个共用一条边。一共用去 ${length*sticks/10} 米长的木棒，搭了几个？`,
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
      return card('封闭路口', `在方格路网上，从起点到${pick(['花园','树屋','营地'])}要沿格线向右走 ${x} 段、向上走 ${y} 段，只许向右或向上。从起点先向右 ${a} 段、再向上 ${b} 段到达的路口封闭。还有几种路线？`,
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
      return card(pick(['森林社团','兴趣小组']), `甲、乙、丙三组各有 ${counts.join('、')} 人。同时参加甲乙、甲丙、乙丙两组的各有 ${pairs.join('、')} 人，均含三组都参加的 ${all} 人。${['至少参加一组','恰好参加两组','只参加一组'][d]}的有几人？`,
        '先把三组都参加的人单独放出来。每一对重叠中，还剩多少人？',
        `两两重叠之和为 ${sum(pairs)}，扣掉三次 ${all} 得恰好两组 ${two} 人。总人次 ${sum(counts)} 减 ${two} × 2 和 ${all} × 3，得只参加一组 ${one} 人。共 ${total} 人。`,
        v,[total,two,one,sum(pairs),sum(counts)-sum(pairs),v+all,v+1],' 人');
    },

    和差问题({d,n,pick}) {
      if (d===0) {
        const small=n(6,20), diff=2*n(1,8), total=2*small+diff;
        const obj=pick(['苹果','橙子','梨','桃子']);
        return card('和差问题', `甲、乙两筐${obj}共 ${total} 个，甲筐比乙筐多 ${diff} 个。乙筐有几个？`,
          '把甲筐多出的先拿走，剩下的两份就一样多。',
          `从总数去掉多出的 ${diff} 个，剩 ${total-diff} 个正好是乙的 2 份，乙有 ${small} 个。`,
          small,[small+diff,Math.round(total/2),total-diff,small+1,small-1],' 个');
      }
      if (d===1) {
        const width=n(5,15), diff=2*n(1,6), length=width+diff, around=2*(width+length);
        return card('和差问题', `长方形周长 ${around} 厘米，长比宽多 ${diff} 厘米。宽是多少厘米？`,
          '周长先除以 2，得到长与宽的和，再用和差方法。',
          `长与宽的和是 ${around}÷2=${around/2} 厘米，宽是（${around/2}−${diff}）÷2=${width} 厘米。`,
          width,[length,around/2,width+diff+1,width+2,diff],' 厘米');
      }
      const e=n(6,15), a=n(5,14), c=n(5,14), total=a+e+c, first=a+e, second=e+c;
      return card('和差问题', `三个盒子共装 ${total} 颗糖，甲、乙两盒共 ${first} 颗，乙、丙两盒共 ${second} 颗。乙盒有多少颗？`,
        '把两个“两盒之和”相加，哪一盒被多算了一次？',
        `甲、乙加乙、丙共 ${first+second} 颗，比三盒总数 ${total} 颗多出的 ${e} 颗就是乙盒。`,
        e,[a,c,a+c,e+1,e-1],' 颗');
    },

    和倍差倍({d,n,pick}) {
      if (d===0) {
        const small=n(4,12), k=n(2,4), total=small*(k+1);
        const [obj,u]=pick([['贴纸','张'],['糖果','颗'],['花籽','粒'],['橡果','颗']]);
        return card('和倍差倍', `哥哥和妹妹共有 ${total} ${u}${obj}，哥哥是妹妹的 ${k} 倍。妹妹有几${u}？`,
          '把妹妹的看作 1 份，哥哥是几份？一共是几份？',
          `妹妹是 1 份，哥哥是 ${k} 份，共 ${k+1} 份。${total}÷${k+1}=${small} ${u}。`,
          small,[small*k,Math.round(total/2),small+1,k],' '+u);
      }
      if (d===1) {
        const small=n(4,12), k=n(3,5), diff=small*(k-1);
        const [a,b]=pick([['梨树','桃树'],['松树','柏树'],['柳树','杨树']]);
        return card('和倍差倍', `${a}比${b}多 ${diff} 棵，${a}是${b}的 ${k} 倍。${b}有几棵？`,
          '多出的棵数对应几份？先求出 1 份是多少。',
          `${a}比${b}多 ${k-1} 份，正好是 ${diff} 棵，1 份是 ${small} 棵。`,
          small,[small*k,small+diff,small+1,small-1,diff],' 棵');
      }
      const small=n(4,12), [a,b]=pick([[2,3],[2,4],[3,4]]), total=small*(1+a+b);
      return card('和倍差倍', `小鹿、小兔和小熊共有 ${total} 颗松果。小鹿是小兔的 ${a} 倍，小熊是小兔的 ${b} 倍。小兔有多少颗？`,
        '把小兔的松果看作 1 份，另外两只各占几份？',
        `小兔是 1 份，三只共 ${1+a+b} 份。${total}÷${1+a+b}=${small} 颗。`,
        small,[small*a,small*b,Math.round(total/2),small+1,small-1],' 颗');
    },

    年龄问题({d,n,pick}) {
      if (d===0) {
        const young=n(4,9), diff=n(3,7), years=n(2,6);
        return card('年龄问题', `今年姐姐 ${young+diff} 岁，妹妹 ${young} 岁。${years} 年后姐姐比妹妹大几岁？`,
          '两人同时长大，年龄差会变吗？',
          `年龄差始终不变，今年相差 ${young+diff}−${young}=${diff} 岁，${years} 年后还是 ${diff} 岁。`,
          diff,[diff+years,diff-years,diff+1,diff+2],' 岁');
      }
      if (d===1) {
        const child=n(5,9), k=pick([3,4]), years=n(2,8), final=child+years;
        const mother=child+final*(k-1);
        return card('年龄问题', `今年妈妈 ${mother} 岁，女儿 ${child} 岁。几年后妈妈的年龄正好是女儿的 ${k} 倍？`,
          '年龄差不变。倍数关系里，差对应几份？',
          `两人相差 ${mother-child} 岁。${k} 倍时女儿是差 ÷ ${k-1} = ${final} 岁，还要 ${years} 年。`,
          years,[mother-child,final,years+1,years+2,years-1],' 年');
      }
      const then=n(5,9), k=pick([4,5]), ago=n(2,6), now=then+ago, total=(k+1)*then+2*ago;
      return card('年龄问题', `今年父子年龄和是 ${total} 岁，${ago} 年前父亲的年龄是儿子的 ${k} 倍。今年儿子几岁？`,
        `先去掉两人各自减少的岁数，求出 ${ago} 年前的年龄和。`,
        `${ago} 年前年龄和是 ${total-2*ago} 岁，儿子是 ${then} 岁，今年 ${now} 岁。`,
        now,[then,now+1,now-1,then+2*ago,k*then],' 岁');
    },

    植树问题({d,n,pick}) {
      const gap=n(3,8);
      if (d===0) {
        const count=n(4,12), length=gap*count;
        return card('植树问题', `一条小路长 ${length} 米，每隔 ${gap} 米栽一棵树，两端都栽，共栽几棵？`,
          '先算有多少个间隔。两端都栽时，棵数比间隔数多几？',
          `${length}÷${gap}=${count} 个间隔，两端都栽，棵数比间隔数多 1，共 ${count+1} 棵。`,
          count+1,[count,count+2,count-1,length],' 棵');
      }
      if (d===1) {
        const count=n(5,12), length=gap*count;
        return card('植树问题', `圆形花坛周长 ${length} 米，每隔 ${gap} 米栽一棵月季，一共要栽几棵？`,
          '围成一圈时，第一棵和最后一棵会重合。棵数和间隔数是什么关系？',
          `一圈有 ${length}÷${gap}=${count} 个间隔。首尾相接，棵数和间隔数同样多，共 ${count} 棵。`,
          count,[count-1,count+1,count+2,gap],' 棵');
      }
      const count=n(5,12), length=gap*count;
      return card('植树问题', `在长 ${length} 米的路两侧每隔 ${gap} 米插一面彩旗，两端都不插，一共插几面？`,
        '每侧有几个间隔？两端都不插，每侧比间隔数少几？',
        `每侧有 ${length}÷${gap}=${count} 个间隔，少 1 面是 ${count-1} 面，两侧共 ${2*(count-1)} 面。`,
        2*(count-1),[count*2,(count+1)*2,count-1,2*count-1],' 面');
    },

    鸡兔同笼({d,n,pick}) {
      if (d===0) {
        const heads=n(8,15), rabbits=n(2,heads-3), legs=2*heads+2*rabbits;
        return card('鸡兔同笼', `鸡和兔关在同一个笼子里，共 ${heads} 只，共有 ${legs} 条腿。兔有几只？`,
          '假设全是鸡，腿会少多少？每换一只兔多几条腿？',
          `全当鸡有 ${2*heads} 条腿，少了 ${legs-2*heads} 条。每只兔比鸡多 2 条，兔有 ${rabbits} 只。`,
          rabbits,[heads-rabbits,rabbits+1,rabbits-1,rabbits+2,Math.round(heads/2)],' 只');
      }
      if (d===1) {
        const heads=n(15,40), rabbits=n(3,Math.floor(heads/2)), chickens=heads-rabbits, legs=2*chickens+4*rabbits;
        return card('鸡兔同笼', `农场里鸡和兔共 ${heads} 只，一共有 ${legs} 条腿。鸡有几只？`,
          '先假设全是兔，腿会多出多少？每换一只鸡少几条腿？',
          `全当兔有 ${4*heads} 条腿，多了 ${4*heads-legs} 条。每只鸡比兔少 2 条，鸡有 ${chickens} 只。`,
          chickens,[rabbits,chickens+1,chickens-1,chickens+2],' 只');
      }
      const total=n(10,22), trikes=n(3,total-4), cars=total-trikes, wheels=4*cars+3*trikes;
      return card('鸡兔同笼', `停车场有小汽车和三轮车共 ${total} 辆，共有 ${wheels} 个轮子。三轮车有几辆？`,
        '假设全是四轮小汽车，轮子会多出几个？换一辆三轮车少几个？',
        `全当小汽车有 ${4*total} 个轮子，多了 ${4*total-wheels} 个。每辆三轮车少 1 个，三轮车有 ${trikes} 辆。`,
        trikes,[cars,trikes+1,trikes-1,trikes+2],' 辆');
    },

    相遇追及({d,n,pick}) {
      if (d===0) {
        const t=n(2,8), a=n(4,8)*10, b=n(3,7)*10, dist=t*(a+b);
        return card('相遇追及', `小明和小红从相距 ${dist} 米的两地同时出发相向而行，小明每分钟走 ${a} 米，小红每分钟走 ${b} 米。几分钟后相遇？`,
          '两人越走越近。每分钟一共靠近多少米？',
          `两人每分钟共走 ${a}+${b}=${a+b} 米。${dist}÷${a+b}=${t} 分钟。`,
          t,[Math.round(dist/a*100)/100,t+1,t+2,t-1,a+b],' 分钟');
      }
      if (d===1) {
        const v1=pick([40,60]), gap=pick([10,20]), v2=v1+gap, lead=n(2,4), t=v1*lead/gap;
        return card('相遇追及', `弟弟以每分钟 ${v1} 米先走 ${lead} 分钟，哥哥从同地以每分钟 ${v2} 米去追。哥哥出发后几分钟追上弟弟？`,
          '先算弟弟领先多少米。哥哥每分钟能追近多少米？',
          `弟弟领先 ${v1}×${lead}=${v1*lead} 米。哥哥每分钟追近 ${gap} 米，要 ${t} 分钟。`,
          t,[lead,t+1,t+2,gap,t-1],' 分钟');
      }
      const a=n(4,7)*10, b=n(3,6)*10, gap=n(2,5)*10, t=n(2,6), dist=t*(a+b)+gap;
      return card('相遇追及', `两地相距 ${dist} 千米，甲车每小时行 ${a} 千米，乙车每小时行 ${b} 千米。两车同时从两地相向开出，几小时后还相距 ${gap} 千米？`,
        '还相距一段路，说明两车已经合走了多少千米？',
        `两车共走了 ${dist}−${gap}=${t*(a+b)} 千米，每小时合走 ${a+b} 千米，用时 ${t} 小时。`,
        t,[Math.round(dist/(a+b)*100)/100,t+1,t+2,t-1,Math.round((dist+gap)/(a+b)*100)/100],' 小时');
    },

    浓度配比({d,n,pick}) {
      const [solute,liquid]=pick([['糖','糖水'],['盐','盐水']]);
      if (d===0) {
        const total=pick([100,200]), p=pick([10,15,20,25]), s=total*p/100, w=total-s;
        return card('浓度配比', `把 ${s} 克${solute}放进 ${w} 克水中，得到的${liquid}浓度是多少？`,
          '浓度是溶质占溶液（溶质加水）的百分比，不是除以水的质量。',
          `${liquid}共 ${total} 克，其中${solute} ${s} 克，浓度 ${s}÷${total}=${p}%。`,
          p,[Math.round(100*s/w),p*2,p+5,p-5,p+10],'%');
      }
      if (d===1) {
        const [w,p,add]=pick([[200,10,50],[200,15,50],[200,15,100],[200,20,50],[300,20,100],[400,10,100],[400,15,100],[400,20,100]]);
        const sugar=w*p/100, v=sugar*100/(w+add);
        return card('浓度配比', `有 ${w} 克浓度为 ${p}% 的${liquid}，再加入 ${add} 克水后，浓度是多少？`,
          '加的是水，溶质的质量没有变。先算溶质有多少克。',
          `原来含${solute} ${w}×${p}%=${sugar} 克。加水后共 ${w+add} 克，浓度 ${sugar}÷${w+add}=${v}%。`,
          v,[p,Math.round(v/2),v+2,v-2,v+5],'%');
      }
      const [w,p,q]=pick([[150,20,15],[300,20,15],[100,20,10],[200,20,10],[300,20,10],[120,25,15],[240,25,15],[80,25,10],[160,25,10],[80,25,20],[160,25,20],[240,25,20]]);
      const salt=w*p/100, target=w*p/q, add=target-w;
      return card('浓度配比', `有 ${w} 克浓度 ${p}% 的${liquid}，要加水多少克，才能使浓度变成 ${q}%？`,
        '加水时溶质不变。先求溶质有多少克，再求新浓度下溶液应有多少克。',
        `含${solute} ${salt} 克。${q}% 时${liquid}应有 ${salt}÷${q}%=${target} 克，需加水 ${add} 克。`,
        add,[add+10,add-10,add*2,Math.round(add/2),salt],' 克');
    },

    最值问题({d,n,pick}) {
      if (d===0) {
        const side=n(6,12), around=4*side;
        return card('最值问题', `用长 ${around} 米的篱笆围成长方形或正方形菜地，边长都是整米数，面积最大是多少平方米？`,
          '长与宽的和是固定的。和不变时，长和宽越接近，面积越大。',
          `长与宽的和是 ${around}÷2=${2*side} 米，相等时都是 ${side} 米，面积最大 ${side*side} 平方米。`,
          side*side,[(side+1)**2,(side-1)**2,side*2,side*side+side,around],' 平方米');
      }
      if (d===1) {
        const half=n(8,20), total=2*half, v=half*half;
        return card('最值问题', `两个整数的和是 ${total}，它们的积最大是多少？`,
          '两个数越接近，积越大；相等时积最大。',
          `把 ${total} 平均分成 ${half} 和 ${half}，积最大，是 ${half}×${half}=${v}。`,
          v,[v-1,v+1,v+2,total*2,half],'');
      }
      const product=pick([36,48,54,56,60,63,64,72,80,84,96]);
      let best=[1,product], v=product+1;
      for(let a=1;a*a<=product;a++) if(product%a===0 && a+product/a<v){v=a+product/a;best=[a,product/a];}
      return card('最值问题', `两个正整数的积是 ${product}，它们的和最小是多少？`,
        '把积拆成两个因数。两个因数越接近，和越小。',
        `把 ${product} 拆成最接近的两个因数 ${best[0]}×${best[1]}，和最小是 ${v}。`,
        v,[v+1,v+2,v-1,Math.round(product/2)+2,8],'');
    },

    找次品({d,n,pick}) {
      if (d<2) {
        let shown, count;
        if (d===0) {
          const [whole,item]=pick([['零件','次品'],['小球','小球'],['纽扣','纽扣']]);
          count=n(4,9);
          shown=`${count} 个外表相同的${whole}中有 1 个${item}稍轻，用天平至少称几次一定能找出它？`;
        } else {
          const [u,obj]=pick([['盒','糖果'],['袋','饼干'],['瓶','果汁']]);
          count=n(10,26);
          shown=`${count} ${u}${obj}中有 1 ${u}稍轻，用天平至少称几次才能保证找出这${u}？`;
        }
        let k=1; while(3**k<count) k++;
        return card('找次品', shown,
          '每次把待测物品尽量平均分成 3 份去称。',
          `每次分 3 份。${count} 比 ${3**(k-1)} 多，不超过 ${3**k}，至少称 ${k} 次。`,
          k,[k+1,k-1,k+2,k+3],' 次');
      }
      const times=n(2,4), v=3**times;
      return card('找次品', `用天平称 ${times} 次，最多能从多少个外观相同的零件中找出 1 个较轻的次品？`,
        '每次称量有左重、右重、一样三种结果。倒着想能分成几份。',
        `每次最多把范围分成 3 份，${times} 次最多从 3 的 ${times} 次方找出，即 ${v} 个。`,
        v,[v-1,v+1,3*times,3**(times-1),v+2],' 个');
    },

    竖式谜({d,n,pick}) {
      if (d===0) {
        const tens=n(1,4), digit=n(1,8), add=n(5,9), total=10*tens+digit+add;
        return card('竖式谜', `在□里填数字，使 ${tens}□ + ${add} = ${total} 成立。□是几？`,
          `先把 ${tens}□ 看成一个两位数，用和减去加数，再看个位。`,
          `${tens}□ = ${total}−${add}=${10*tens+digit}，所以 □ 是 ${digit}。`,
          digit,range(9).map(i=>i+1).filter(v=>v!==digit),'');
      }
      if (d===1) {
        const [digit,k,lead]=pick([[5,3,1],[5,5,2],[2,6,1],[4,6,2],[6,6,3],[8,6,4],[5,7,3],[5,9,4]]);
        return card('竖式谜', `在□里填相同的数字，使 □ × ${k} = ${lead}□ 成立。□是几？`,
          '把算式写成 □×倍数 = 几十加 □，再解出 □。',
          `□ × ${k} = ${lead*10} + □，解得 □ = ${digit}。`,
          digit,range(9).map(i=>i+1).filter(v=>v!==digit),'');
      }
      const [b,k,c,e,a]=pick(vertical);
      return card('竖式谜', `在□里填数字，使 □${b} × ${k} = ${c}□${e} 成立，第一个□是几？`,
        '先估一估第一个□是几，再用乘积的百位和个位检验。',
        `因为 ${10*a+b} × ${k} = ${(10*a+b)*k}，所以第一个□填 ${a}。`,
        a,range(9).map(i=>i+1).filter(v=>v!==a),'');
    },

    握手排队({d,n,pick}) {
      if (d===0) {
        const count=n(4,8), v=count*(count-1)/2;
        return card('握手排队', `${count} 个小朋友每两人握一次手，一共要握几次手？`,
          '每个人要和其余几人握手？这样数会把每次握手重复算几遍？',
          `每人握 ${count-1} 次，共 ${count}×${count-1}÷2=${v} 次。`,
          v,[count*(count-1),count,v+1,v-1],' 次');
      }
      if (d===1) {
        const count=n(5,10), v=count*(count-1)/2, obj=pick(['球队','队伍']);
        return card('握手排队', `${count} 支${obj}进行单循环比赛（每两队赛一场），一共要赛几场？`,
          '和握手问题一样：每两队只赛一场，不分先后。',
          `每队赛 ${count-1} 场，共 ${count}×${count-1}÷2=${v} 场。`,
          v,[count*(count-1),count,v+1,v-1],' 场');
      }
      if (pick([0,1])===0) {
        const count=pick([4,5]), all=count===4?24:120, left=count===4?6:24, v=all-left;
        return card('握手排队', `${count} 名同学站成一排照相，小华不能站在最左边，一共有几种站法？`,
          '先算全部站法，再减去小华站在最左边的站法。',
          `${count} 人全排列有 ${all} 种，小华固定在最左有 ${left} 种，还剩 ${v} 种。`,
          v,[all,left,v+6,v-6,count*2],' 种');
      }
      const boys=n(3,5), girls=n(3,5), v=boys*girls;
      return card('握手排队', `从 ${boys} 名男生和 ${girls} 名女生中各选 1 人参加比赛，有几种选法？`,
        '选出的男生和女生是两步：先选谁，再选谁？',
        `男生有 ${boys} 种选法，女生有 ${girls} 种，共 ${boys}×${girls}=${v} 种。`,
        v,[boys+girls,boys+girls-1,v+1,v-1],' 种');
    },

    钟面角度({d,n,pick}) {
      const h=n(1,11), m=d===0?0:d===1?30:pick([20,40]);
      const raw=Math.abs(30*h+0.5*m-6*m), v=Math.min(raw,360-raw);
      return card('钟面角度', d===0?`${h} 点整，钟面上时针和分针的夹角是多少度？`:`${h} 点 ${m} 分，钟面上时针和分针的夹角是多少度？`,
        '分针每分钟走 6 度，时针每分钟走 0.5 度。分别算出它们的位置。',
        `分针指向 ${6*m}°，时针在 ${30*h+0.5*m}°，相差 ${raw}°，取较小夹角 ${v}°。`,
        v,[Math.abs(30*h-6*m)||v+15,v+15,v-15,v+30,360-v],'°');
    },

    日历推算({d,n,pick}) {
      const days=['一','二','三','四','五','六','日'];
      const start=pick(days), i=days.indexOf(start);
      const wrong=ans=>[1,2,3,4,5,6].filter(j=>j!==ans).slice(0,5).map(j=>'星期'+days[(i+j)%7]);
      if (d===0) {
        const k=n(8,30), ans=k%7, end=days[(i+ans)%7];
        return card('日历推算', `今天是星期${start}，再过 ${k} 天是星期几？`,
          '每过 7 天，星期几就会重复一次。先看还剩几天。',
          `${k} 天里去掉整周，余 ${ans} 天，从星期${start}往后数 ${ans} 天是星期${end}。`,
          '星期'+end,wrong(ans),'');
      }
      if (d===1) {
        const last=pick([28,29,30,31]), ans=(last-1)%7, end=days[(i+ans)%7];
        return card('日历推算', `某月 1 日是星期${start}，这个月有 ${last} 天，最后一天是星期几？`,
          '从 1 日到最后一天，一共经过了多少天？去整周后余几天？',
          `经过 ${last-1} 天，余 ${ans} 天，从星期${start}往后数 ${ans} 天是星期${end}。`,
          '星期'+end,wrong(ans),'');
      }
      const a=n(1,8), span=n(7,20), b=a+span, ans=span%7, end=days[(i+ans)%7];
      return card('日历推算', `某月 ${a} 日是星期${start}，这个月 ${b} 日是星期几？`,
        '先算两个日期相隔几天，每 7 天星期几重复一次。',
        `${a} 日到 ${b} 日相隔 ${span} 天，余 ${ans} 天，${b} 日是星期${end}。`,
        '星期'+end,wrong(ans),'');
    },

    数线段({d,n}) {
      const letters='ABCDEFGHIJK', c2=k=>k*(k-1)/2;
      const line=(items,y,x1,x2,count,start)=>{
        const xs=range(count).map(i=>Math.round(x1+i*(x2-x1)/(count-1)));
        items.push({type:'line',x1:xs[0],y1:y,x2:xs.at(-1),y2:y,width:3});
        xs.forEach((x,i)=>{
          items.push({type:'dot',x,y,r:4});
          items.push({type:'text',x,y:y-16,text:letters[start+i],size:14});
        });
      };
      if(d<2){
        const count=d===0?n(4,6):n(6,9), items=[];
        line(items,62,30,210,count,0);
        const v=c2(count);
        return card('数线段', '图中的点在同一条直线上，一共有多少条线段？',
          '每两个点确定一条线段。可以先固定最左边的端点，再逐个向右数。',
          `图中 ${count} 个点两两配对成线段：${count}×${count-1}÷2=${v} 条。`,
          v,[count,count-1,count*(count-1),v+1,v-1],' 条',
          {view:[0,0,240,100],label:`一条直线上有 ${count} 个点`,items});
      }
      const a=n(3,5), b=n(3,5), items=[];
      line(items,48,30,210,a,0);
      line(items,112,30,210,b,a);
      const ca=c2(a), cb=c2(b), v=ca+cb;
      return card('数线段', '图中的点分别在两条直线上，一共有多少条线段？',
        '两条直线上的点不能互相连线。分别数出每条线上的线段再相加。',
        `上面 ${a} 个点有 ${ca} 条线段，下面 ${b} 个点有 ${cb} 条，共 ${v} 条。`,
        v,[c2(a+b),a*b,v+1,v-1,ca,cb],' 条',
        {view:[0,0,240,150],label:`两条直线上分别有 ${a} 个点和 ${b} 个点`,items});
    },

    数角({d,n}) {
      const c2=k=>k*(k-1)/2;
      const fan=(items,vx,vy,count,step,label)=>{
        items.push({type:'dot',x:vx,y:vy,r:4});
        items.push({type:'text',x:label[0],y:label[1],text:label[2],size:14});
        for(let i=0;i<count;i++){
          const a=(20+i*step)*Math.PI/180;
          items.push({type:'line',x1:vx,y1:vy,x2:Math.round(vx+108*Math.cos(a)),y2:Math.round(vy-108*Math.sin(a)),width:3});
        }
      };
      if(d<2){
        const count=d===0?n(3,5):n(6,8), step=d===0?20:15, items=[];
        fan(items,100,150,count,step,[100,165,'O']);
        const v=c2(count);
        return card('数角', '图中以 O 为顶点，一共有多少个角？',
          '每两条射线夹成一个角。固定一条射线，数它能和后面几条射线组成角。',
          `以 O 为顶点有 ${count} 条射线，每两条组成一个角：${count}×${count-1}÷2=${v} 个。`,
          v,[count,count-1,count*(count-1),v+1,v-1],' 个',
          {view:[0,0,210,170],label:`从同一个顶点 O 引出 ${count} 条射线`,items});
      }
      const a=n(4,5), b=n(4,5), items=[];
      fan(items,60,150,a,20,[60,165,'O']);
      fan(items,255,150,b,20,[255,165,'P']);
      const ca=c2(a), cb=c2(b), v=ca+cb;
      return card('数角', '图中分别以 O、P 为顶点，一共有多少个角？',
        '分别数出 O 点和 P 点处的角，再相加；不同顶点的射线不能配对。',
        `O 点 ${a} 条射线有 ${ca} 个角，P 点 ${b} 条有 ${cb} 个，共 ${v} 个。`,
        v,[c2(a+b),a*b,v+1,v-1,ca,cb],' 个',
        {view:[0,0,360,170],label:`两个顶点分别引出 ${a} 条和 ${b} 条射线`,items});
    }
  };

  // 一个关卡轮换四类题起步，新类型直接追加到对应学期的关卡池。奥数按初、中、高阶安排不同的策略和知识点。
  const levels = [
    ['等量代换 周期推理 移多补少 余数定位', '余数定位 逆向还原 极端情况 周期推理', '极端情况 逆向还原 等量代换 移多补少'],
    ['间隔计数 移多补少 逆向还原 数位统计', '终点判断 余数定位 数位统计 间隔计数 和倍差倍', '数位统计 终点判断 极端情况 逆向还原'],
    ['分类枚举 余数定位 终点判断 周期推理 和差问题', '方阵分层 数位统计 分类枚举 间隔计数 和差问题 握手排队', '方阵分层 分类枚举 逆向还原 极端情况 和倍差倍 年龄问题 日历推算'],
    ['盈亏比较 间隔计数 方阵分层 分类枚举 年龄问题 数线段', '行程比较 终点判断 盈亏比较 数位统计 竖式谜 钟面角度 数角', '统筹安排 盈亏比较 行程比较 极端情况 相遇追及'],
    ['平均数还原 假设替换 三角形边界 盈亏比较 竖式谜', '三角形边界 分类枚举 统筹安排 行程比较 鸡兔同笼 握手排队', '假设替换 平均数还原 逆向还原 统筹安排 鸡兔同笼 相遇追及 最值问题'],
    ['小数区间 平均数还原 假设替换 共边建模 植树问题', '共边建模 水量守恒 盈亏比较 三角形边界 植树问题', '水量守恒 小数区间 统筹安排 行程比较 植树问题'],
    ['公倍数筛选 分数筛选 共边建模 极端情况 找次品', '空间分类 三角形边界 公倍数筛选 方阵分层 找次品', '分数筛选 空间分类 公倍数筛选 统筹安排 最值问题'],
    ['分数倒推 比例变化 分数筛选 水量守恒', '百分数基准 比例变化 小数区间 空间分类 浓度配比', '比例变化 分数倒推 百分数基准 公倍数筛选 浓度配比'],
    ['比例尺面积 排水体积 比例变化 百分数基准', '工程进度 排水体积 分数倒推 极端情况 浓度配比', '工程进度 比例尺面积 排水体积 百分数基准'],
    ['必胜策略 极端情况 逆向还原 周期推理 年龄问题 植树问题 握手排队 数线段 数角', '路径计数 盈亏比较 假设替换 统筹安排 相遇追及 最值问题', '消长平衡 容斥计数 工程进度 分数倒推 浓度配比']
  ];

  function topics(chapter,stage) {
    return levels[chapter][stage].split(' ');
  }

  function generate(chapter,stage,seed=0,difficulty=1,skill) {
    const pool=topics(chapter,stage);
    const type=pool.includes(skill) ? skill : pool[seed%pool.length];
    const rng=random((seed ^ ((chapter+1)*10007) ^ ((stage+1)*70001) ^ (difficulty*132721)) >>> 0);
    const {topic,prompt,hint,explanation,key,wrong,unit,figure}=forms[type]({...rng,d:difficulty});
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
    const question={topic,prompt,choices,answer:choices.indexOf(correct),explanation,hint,skill:type};
    if (figure) question.figure=figure;
    return question;
  }

  window.GardenGenerator={generate,topics,renderFigure};
})();
