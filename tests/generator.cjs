'use strict';

// Run with node tests/generator.cjs. Solve from displayed information, without
// reading the generator's hidden random parameters, answer or explanation.
const assert = require('node:assert/strict');
global.window = {};
require('../src/generator.js');
const {generate, topics, renderFigure} = window.GardenGenerator;
const numbers = s => (s.match(/\d+(?:\.\d+)?/g) || []).map(Number);
const range = (start, end) => Array.from({length:end - start + 1}, (_, i) => start + i);
const only = arr => {
  assert.equal(arr.length, 1);
  return arr[0];
};

const solvers = {
  等量代换([, a, b, c, x]) { return x * a * c / b; },
  余数定位([k, r, edge], text) {
    const step = text.includes('少于') ? -1 : 1;
    return range(1, k).map(i => edge+i*step).find(v => v%k === r);
  },
  周期推理(values, text) {
    const colors = text.match(/按(.+?)的顺序/)[1].split('、');
    const offset = values.length===1 ? 0 : values[0];
    for (let i=0; i<offset+values.at(-1)-1; i++) colors.push(colors.shift());
    return colors[0]+'色';
  },
  极端情况([red, blue, green, limit]) {
    let worst = 0;
    for (let i=0; i<=red; i++) for (let j=0; j<=blue; j++) for (let k=0; k<=green; k++) {
      if (i<limit && j<limit && k<limit) worst=Math.max(worst, i+j+k);
    }
    return worst+1;
  },
  移多补少([gap, target=0], text) {
    return only(range(1, gap).filter(v => gap-v-v === (text.includes('反而') ? -target : target)));
  },
  逆向还原([take, nights, left]) {
    return only(range(1, 30).filter(x => {
      for (let i=0; i<nights; i++) x=x*2-take;
      return x===left;
    }));
  },
  间隔计数([k, total, n]) { return (n-1)*total/(k-1); },
  终点判断([pos, rise, fall, target]) {
    for (let day=1; day<50; day++) {
      pos+=rise;
      if (pos>=target) return day;
      pos-=fall;
    }
    assert.fail('目标不可达');
  },
  数位统计([lo, hi, digit]) { return range(lo,hi).join('').split(String(digit)).length-1; },
  方阵分层([h,w,t]) {
    let replaced=0;
    for (let y=0;y<h;y++) for (let x=0;x<w;x++) if (Math.min(y,x,h-1-y,w-1-x)<t) replaced++;
    return replaced;
  },
  分类枚举(nums, text) {
    const floor = text.includes('不小于') ? nums.pop() : 10;
    return range(floor,99).filter(n => n%10!==Math.floor(n/10) &&
      nums.includes(n%10) && nums.includes(Math.floor(n/10))).length;
  },
  盈亏比较([a, extra, b, missing]) {
    const bags = only(range(1, 60).filter(k => k*a+extra===k*b-missing));
    return bags*b-missing;
  },
  行程比较(nums) {
    if (nums.length===3) nums.unshift(0);
    const [bridge, shortTime, tunnel, longTime]=nums;
    return only(range(1,1000).filter(v => (v+bridge)*longTime === (v+tunnel)*shortTime));
  },
  统筹安排([count, time, cap]) {
    // Find the shortest actual schedule. Each state counts untouched and
    // half-baked pancakes. Newly flipped pancakes cannot finish this round.
    let states=[[count,0]];
    for (let turn=1; turn<=2*count; turn++) {
      const next=new Map();
      for (const [fresh, half] of states) {
        for (let i=0; i<=Math.min(cap,fresh); i++) for (let j=0; j<=Math.min(cap-i,half); j++) {
          if (!i && !j) continue;
          const a=fresh-i, b=half+i-j;
          if (!a && !b) return time*turn;
          next.set(a*100+b,[a,b]);
        }
      }
      states=[...next.values()];
    }
    assert.fail('没有排程');
  },
  三角形边界([a,b,lo,hi]) {
    return range(lo,hi).filter(c => a+b>c && b+c>a && a+c>b).length;
  },
  平均数还原([n,avg,m,end]) {
    return ((n+m)*Math.round(end*10)-n*avg*10)/10;
  },
  假设替换([initial,total,gain,loss,score]) {
    return only(range(0,total).filter(k => initial+gain*k-loss*(total-k)===score));
  },
  小数区间([label,price,n], text) {
    const mass=range(1,500).filter(i => Math.round(i/10)===Math.round(label*10));
    return (text.includes('最多') ? mass.at(-1) : mass[0])*price*n/100;
  },
  共边建模([len,total],text) {
    const sides='〇一二三四五六七'.indexOf(text.match(/正(.)边形/)[1]);
    return only(range(1,30).filter(k => Math.round(len*10)*(sides*k-k+1)===Math.round(total*10)));
  },
  水量守恒([a,b,factor]) {
    return only(range(1,Math.round(a*10)).filter(k => Math.round(a*10)-k === factor*(Math.round(b*10)+k)))/10;
  },
  公倍数筛选([,a,b,skip]) {
    for (let t=skip+1; t<=skip+a*b; t++) if (t%a===0 && t%b===0) return t;
    assert.fail('不存在共同周期');
  },
  空间分类([n,faces]) {
    const edge=i => Number(i===0 || i===n-1);
    let count=0;
    for (let x=0;x<n;x++) for (let y=0;y<n;y++) for (let z=0;z<n;z++) {
      if (edge(x)+edge(y)+edge(z)===faces) count++;
    }
    return count;
  },
  分数筛选([den,lo,hi]) {
    return range(lo,hi).filter(num => !range(2,num).some(k => num%k===0 && den%k===0)).length;
  },
  比例变化([red,blue,drop,r,b]) {
    return only(range(drop+1,300).filter(v => red*v*b === blue*(v-drop)*r));
  },
  百分数基准(nums) {
    const [rise,cut,final]=nums.length===2 ? [nums[0],0,nums[1]] : nums;
    return only(range(1,1000).filter(initial => initial*(100+rise)*(100-cut)===final*10000));
  },
  分数倒推(nums) {
    if (nums.length===5) nums.splice(2,0,0);
    const [,first,extra,,second,final]=nums;
    return only(range(1,500).filter(x => {
      const remaining=x-x/first-extra;
      return x%first===0 && remaining%second===0 && remaining-remaining/second===final;
    }));
  },
  比例尺面积([,a,src,,b]) { return src*a*a/(b*b); },
  工程进度([workers,days,done,gone]) { return done+workers*(days-done)/(workers-gone); },
  排水体积([a,b,rise]) { return rise*a*a/(b*b); },
  必胜策略([start,,limit],text) {
    const wins=[text.includes('输')];
    for (let n=1;n<=start;n++) wins[n]=range(1,Math.min(n,limit)).some(k=>!wins[n-k]);
    return only(range(1,limit).filter(k => !wins[start-k]));
  },
  路径计数([width,height,blockedX,blockedY]) {
    const dp=Array(width+1).fill(0);
    dp[0]=1;
    for (let y=0;y<=height;y++) for (let x=1;x<=width;x++) {
      dp[x]=x===blockedX && y===blockedY ? 0 : dp[x]+dp[x-1];
    }
    return dp[width];
  },
  消长平衡([a,t,b,u,c]) {
    const growth=only(range(0,Math.min(a,b)-1).filter(k => (a-k)*t===(b-k)*u));
    return (b-growth)*u/(c-growth);
  },
  容斥计数([a,b,c,ab,ac,bc,all],text) {
    const singles=(a-ab-ac+all)+(b-ab-bc+all)+(c-ac-bc+all);
    const doubles=ab+ac+bc-3*all;
    if (text.includes('至少')) return singles+doubles+all;
    return text.includes('恰好') ? doubles : singles;
  },
  和差问题(nums, text) {
    if (text.includes('周长')) return (nums[0]/2 - nums[1])/2;
    if (text.includes('三个')) return nums[1] + nums[2] - nums[0];
    return (nums[0] - nums[1])/2;
  },
  和倍差倍(nums, text) {
    if (nums.length===3) return nums[0]/(1 + nums[1] + nums[2]);
    return text.includes('多') ? nums[0]/(nums[1] - 1) : nums[0]/(nums[1] + 1);
  },
  年龄问题(nums, text) {
    if (text.includes('和是')) return (nums[0] - 2*nums[1])/(nums[2] + 1) + nums[1];
    if (text.includes('倍')) return (nums[0] - nums[1])/(nums[2] - 1) - nums[1];
    return nums[0] - nums[1];
  },
  植树问题([length, gap], text) {
    const gaps = length/gap;
    if (text.includes('两侧')) return (gaps - 1)*2;
    if (text.includes('圆形')) return gaps;
    return gaps + 1;
  },
  鸡兔同笼([heads, legs], text) {
    if (text.includes('三轮车')) return 4*heads - legs;
    const rabbits = (legs - 2*heads)/2;
    return text.includes('鸡有几只') ? heads - rabbits : rabbits;
  },
  相遇追及(nums, text) {
    if (text.includes('还相距')) return (nums[0] - nums[3])/(nums[1] + nums[2]);
    if (text.includes('追上')) return nums[0]*nums[1]/(nums[2] - nums[0]);
    return nums[0]/(nums[1] + nums[2]);
  },
  浓度配比(nums, text) {
    if (text.includes('变成')) return nums[0]*nums[1]/nums[2] - nums[0];
    if (text.includes('再')) return nums[0]*nums[1]/(nums[0] + nums[2]);
    return nums[0]*100/(nums[0] + nums[1]);
  },
  最值问题(nums, text) {
    if (text.includes('篱笆')) {
      const semi = nums[0]/2;
      let best = 0;
      for (let a=1; a<semi; a++) best = Math.max(best, a*(semi - a));
      return best;
    }
    if (text.includes('积最大')) {
      const total = nums[0];
      return Math.floor(total/2)*Math.ceil(total/2);
    }
    const product = nums[0];
    let best = Infinity;
    for (let a=1; a*a<=product; a++) if (product%a===0) best = Math.min(best, a + product/a);
    return best;
  },
  找次品(nums, text) {
    if (text.includes('最多')) return 3**nums[0];
    let k = 1;
    while (3**k < nums[0]) k++;
    return k;
  },
  竖式谜(nums, text) {
    if (text.includes('第一个')) {
      const [b, k, c, e] = nums;
      return only(range(1,10).filter(a => {
        const p = (10*a + b)*k;
        return Math.floor(p/100)===c && p%10===e;
      }));
    }
    if (text.includes('相同')) {
      const [k, lead] = nums;
      return only(range(1,10).filter(x => x*k === 10*lead + x));
    }
    const [tens, add, total] = nums;
    return total - add - 10*tens;
  },
  握手排队(nums, text) {
    const fact = k => { let v=1; for (let i=2; i<=k; i++) v*=i; return v; };
    if (text.includes('各选')) return nums[0]*nums[1];
    if (text.includes('站成一排')) return fact(nums[0]) - fact(nums[0]-1);
    return nums[0]*(nums[0]-1)/2;
  },
  钟面角度([h, m=0]) {
    const raw = Math.abs(30*h + 0.5*m - 6*m);
    return Math.min(raw, 360 - raw);
  },
  日历推算(nums, text) {
    const days = '一二三四五六日';
    const start = text.match(/星期([一二三四五六日])/)[1];
    const shift = k => '星期' + days[(days.indexOf(start) + (k%7 + 7)%7)%7];
    if (text.includes('最后一天')) return shift(nums.at(-1) - 1);
    if (text.includes('某月')) return shift(nums.at(-1) - nums[0]);
    return shift(nums[0]);
  },
  数线段(_nums, _text, figure) {
    const groups = new Map();
    for (const item of figure.items) {
      if (item.type !== 'dot') continue;
      const y = item.cy ?? item.y;
      groups.set(y, (groups.get(y) || 0) + 1);
    }
    let total = 0;
    for (const count of groups.values()) total += count*(count-1)/2;
    return total;
  },
  数角(_nums, _text, figure) {
    const lines = figure.items.filter(item => item.type === 'line');
    let total = 0;
    for (const dot of figure.items) {
      if (dot.type !== 'dot') continue;
      const x = dot.cx ?? dot.x, y = dot.cy ?? dot.y;
      const rays = lines.filter(l => (l.x1 === x && l.y1 === y) || (l.x2 === x && l.y2 === y)).length;
      total += rays*(rays-1)/2;
    }
    return total;
  }
};

function verify(q) {
  assert.equal(q.choices.length,4);
  assert.equal(new Set(q.choices).size,4);
  assert.ok(q.topic.length>0 && q.prompt.length<=85 && q.hint.length>5 && q.explanation.length>10);
  assert.ok(q.explanation.length<=85 && q.hint.length<=45);
  assert.ok(q.choices.every(s => typeof s==='string' && s.length && s.length<=12));
  assert.doesNotMatch(JSON.stringify(q), /undefined|NaN|Infinity|\d\.\d{5}|\$\{|-\d/);
  if (q.figure !== undefined) {
    const html = renderFigure(q.figure);
    assert.match(html, /^<figure class="q-figure">/);
    assert.doesNotMatch(html, /undefined|NaN|Infinity/);
  }
  const expected=solvers[q.skill](numbers(q.prompt),q.prompt,q.figure);
  if (typeof expected==='number') assert.ok(Number.isFinite(expected) && expected>0);
  const matches=q.choices.map((str,i) => (typeof expected==='number'?parseFloat(str):str)===expected ? i : -1).filter(i=>i!==-1);
  assert.deepEqual(matches,[q.answer],JSON.stringify({q,expected}));
}

let checked=0;
const exercised=new Map();
for (let c=0;c<10;c++) for (let s=0;s<3;s++) {
  const types=topics(c,s);
  assert.ok(types.length>=4 && new Set(types).size===types.length);
  for (let d=0;d<3;d++) {
    const seen=new Set();
    for (let i=0;i<400;i++) {
      const seed=i<100 ? i : (Math.imul(c*10000+s*1000+d*400+i,2246822519) >>> 0);
      const q=generate(c,s,seed,d);
      if (i<types.length) seen.add(q.skill);
      assert.ok(types.includes(q.skill));
      if (i<10) {
        assert.deepEqual(q,generate(c,s,seed,d));
        assert.deepEqual(q,generate(c,s,seed,d,'无此类型'));
      }
      if (!exercised.has(q.skill)) exercised.set(q.skill,{positions:new Set(),prompts:new Set()});
      const stats=exercised.get(q.skill);
      stats.positions.add(q.answer);
      stats.prompts.add(q.prompt + (q.figure ? JSON.stringify(q.figure) : ''));
      verify(q);
      checked++;
    }
    assert.deepEqual(seen,new Set(types));
    for (const type of types) {
      const targeted=generate(c,s,42,d,type);
      assert.equal(targeted.skill,type);
      verify(targeted);
      checked++;
    }
  }
}
assert.deepEqual(new Set(exercised.keys()),new Set(Object.keys(solvers)));
let variations=0;
for (const [skill,stats] of exercised) {
  assert.equal(stats.positions.size,4,skill);
  assert.ok(stats.prompts.size>=10,skill);
  variations+=stats.prompts.size;
}
console.log('Verified',checked,'questions across',exercised.size,'skills and',variations,'different prompts.');

// Figure field contract: one renderer turns structured specs into SVG in both the
// quiz panel and the expedition puzzle; invalid items are skipped and text is escaped.
const figure = {
  view: [0, 0, 240, 120], label: '数线段', caption: '图 1',
  items: [
    {type:'line', x1:20, y1:80, x2:220, y2:80, width:3},
    {type:'dot', x:40, y:80},
    {type:'circle', cx:120, cy:40, r:18, fill:'leaf', stroke:'green'},
    {type:'rect', x:10, y:10, w:30, h:20, rx:4, fill:'paper', dashed:true},
    {type:'polygon', points:[[160,20],[200,20],[180,50]], fill:'yellow'},
    {type:'polyline', points:[[20,30],[60,30],[60,60]], stroke:'blue'},
    {type:'text', x:120, y:110, text:'<线段 & 端点>', size:12, fill:'ink', bold:true},
    {type:'unknown', x:1},
    {type:'line', x1:'x', y1:1, x2:2, y2:3},
    null
  ]
};
const html = renderFigure(figure);
assert.match(html, /^<figure class="q-figure"><svg viewBox="0 0 240 120" role="img" aria-label="数线段" focusable="false">/);
assert.match(html, /<line x1="20" y1="80" x2="220" y2="80"[^>]*stroke-width="3"/);
assert.match(html, /<circle cx="40" cy="80" r="2\.6" fill="#5b3015"\/>/);
assert.match(html, /<circle cx="120" cy="40" r="18" fill="#c9e88a" stroke="#6fb43e"/);
assert.match(html, /<rect x="10" y="10" width="30" height="20" rx="4"[^>]*stroke-dasharray=/);
assert.match(html, /<polygon points="160,20 200,20 180,50" fill="#ffd166"/);
assert.match(html, /<polyline points="20,30 60,30 60,60" fill="none" stroke="#4aa7d8"/);
assert.ok(html.includes('&lt;线段 &amp; 端点&gt;') && !html.includes('<线段'));
assert.ok(html.includes('<figcaption>图 1</figcaption>'));
assert.doesNotMatch(html, /undefined|NaN|Infinity|unknown/);
assert.equal(renderFigure(null), '');
assert.equal(renderFigure({items:[]}), '');
assert.equal(renderFigure({view:[0,0,0,10], items:[{type:'dot', x:1, y:1}]}), '');
assert.equal(renderFigure({view:[100,60], items:[{type:'dot', x:50, y:30}]}).includes('viewBox="0 0 100 60"'), true);
console.log('Figure renderer passed.');
