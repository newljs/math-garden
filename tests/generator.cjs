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
const gridInfo = figure => {
  const lines = figure.items.filter(item => item.type === 'line');
  const xs = [...new Set(lines.filter(l => l.x1 === l.x2).map(l => l.x1))].sort((a, b) => a - b);
  const ys = [...new Set(lines.filter(l => l.y1 === l.y2).map(l => l.y1))].sort((a, b) => a - b);
  return {cols: xs.length - 1, rows: ys.length - 1, xs, ys, star: figure.items.find(item => item.type === 'rect' && item.fill === 'yellow')};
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
    if (text.includes('一家三口')) { const [total,gap,kid]=nums; return (total-gap-kid)/2; }
    if (text.includes('三人')) {
      if (text.includes('几年后')) { const [a,b,c,total]=nums; return (total-a-b-c)/3; }
      const [a,b,c,years]=nums;
      return a+b+c+3*years;
    }
    if (text.includes('两人')) { const [a,b,years]=nums; return a+b+2*years; }
    if (text.includes('倍')) {
      if (text.includes('比') && text.includes('大')) { const [k,gap]=nums; return gap/(k-1); }
      if (text.includes('和是')) {
        if (text.includes('年前')) { const [total,ago,k]=nums; return (total-2*ago)/(k+1)+ago; }
        const [total,k]=nums;
        return total/(k+1);
      }
      const [older,younger,k]=nums;
      if (text.includes('年前')) return (k*younger-older)/(k-1);
      return (older-younger)/(k-1)-younger;
    }
    return nums[0]-nums[1];
  },
  植树问题(nums, text) {
    const [a, b, c] = nums;
    if (text.includes('级台阶')) return a*(c-b);
    if (text.includes('小路长多少米')) return (a-1)*b;
    if (text.includes('相距几米')) return a/(b-1);
    if (text.includes('周长是多少')) return a*b;
    if (text.includes('正方形')) return 4*(a/b);
    const gaps = a/b;
    if (text.includes('两侧')) return text.includes('两端都装') ? (gaps+1)*2 : (gaps-1)*2;
    if (text.includes('一端栽')) return gaps;
    if (text.includes('两端都不栽')) return gaps-1;
    if (text.includes('圆形')) return gaps;
    return gaps + 1;
  },
  鸡兔同笼(nums, text) {
    if (text.includes('瓷瓶')) { const [total,fee,fine,pay]=nums; return (fee*total-pay)/(fee+fine); }
    if (text.includes('三分球')) { const [total,points]=nums; return points-2*total; }
    if (text.includes('蜘蛛')) { const [, , heads, legs]=nums; return (legs-6*heads)/2; }
    if (text.includes('三轮车')) { const [heads, wheels]=nums; return 4*heads-wheels; }
    if (text.includes('兔腿比鸡腿多')) { const [heads, diff]=nums; return (diff+2*heads)/6; }
    if (text.includes('比') && text.includes('多') && !text.includes('腿')) {
      const [diff, heads]=nums;
      return (heads-diff)/2;
    }
    const [heads, legs] = nums;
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
    const shift = (start, k) => '星期' + days[(days.indexOf(start) + (k%7 + 7)%7)%7];
    if (text.includes('有几个星期')) {
      const m = text.match(/某月 1 日是星期([一二三四五六日])，这个月有 (\d+) 天。这个月有几个星期([一二三四五六日])/);
      const start = days.indexOf(m[1]), D = Number(m[2]), target = days.indexOf(m[3]);
      let count = 0;
      for (let i=0; i<D; i++) if ((start+i)%7 === target) count++;
      return count;
    }
    if (text.includes('闰年')) {
      const m = text.match(/2 月 1 日是星期([一二三四五六日])/);
      return shift(m[1], 29);
    }
    if (text.includes('今年')) {
      const m = text.match(/今年的 (\d+) 月 (\d+) 日是星期([一二三四五六日])，(\d+) 月 (\d+) 日是星期几/);
      const len = [0,31,28,31,30,31,30,31,31,30,31,30,31][Number(m[1])];
      return shift(m[3], len - Number(m[2]) + Number(m[5]));
    }
    const start = text.match(/星期([一二三四五六日])/)[1];
    if (text.includes('周')) return shift(start, 7*Number(text.match(/再过 (\d+) 周/)[1]));
    if (text.includes('最后一天')) return shift(start, Number(text.match(/这个月有 (\d+) 天/)[1]) - 1);
    if (text.includes('今天')) return shift(start, Number(text.match(/再过 (\d+) 天/)[1]));
    const m = text.match(/某月 (\d+) 日是星期([一二三四五六日])，这个月 (\d+) 日/);
    return shift(m[2], Number(m[3]) - Number(m[1]));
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
  },
  数长方形(_nums, _text, figure) {
    const {cols, rows, xs, ys, star} = gridInfo(figure);
    if (!star) return cols*(cols+1)/2 * rows*(rows+1)/2;
    const c = xs.indexOf(star.x), r = ys.indexOf(star.y);
    return (c+1)*(cols-c)*(r+1)*(rows-r);
  },
  数正方形(_nums, _text, figure) {
    const {cols, rows, xs, ys, star} = gridInfo(figure);
    if (!star) {
      let total = 0;
      for (let k=1; k<=Math.min(cols,rows); k++) total += (cols-k+1)*(rows-k+1);
      return total;
    }
    const c = xs.indexOf(star.x), r = ys.indexOf(star.y);
    let total = 0;
    for (let k=1; k<=Math.min(cols,rows); k++) {
      const top = Math.max(0, r-k+1), bottom = Math.min(r, rows-k);
      const left = Math.max(0, c-k+1), right = Math.min(c, cols-k);
      if (bottom >= top && right >= left) total += (bottom-top+1)*(right-left+1);
    }
    return total;
  },
  数阵图(_nums, _text, figure) {
    const circles = figure.items.filter(item => item.type === 'circle');
    const lines = figure.items.filter(item => item.type === 'line');
    const texts = figure.items.filter(item => item.type === 'text');
    if (_text.includes('中心可以填')) {
      const n = circles.length, k = lines.length, total = n*(n+1)/2, found = [];
      for (let c = 1; c <= n; c++) {
        const rest = total - c;
        if (rest % k) continue;
        const target = rest / k;
        const pool = range(1, n).filter(v => v !== c);
        let ok = true;
        while (pool.length) {
          const a = pool.shift();
          const j = pool.indexOf(target - a);
          if (j < 0) { ok = false; break; }
          pool.splice(j, 1);
        }
        if (ok) found.push(c);
      }
      return found.slice(0, -1).join('、') + ' 或 ' + found.at(-1);
    }
    const values = new Map();
    for (const t of texts) {
      let best = null, dist = Infinity;
      for (const c of circles) {
        const d = Math.hypot(c.cx - t.x, c.cy - t.y);
        if (d < dist) { dist = d; best = c; }
      }
      assert.ok(best && dist < 20, '数阵图文字未落在圆圈内');
      values.set(best.cx + ',' + best.cy, String(t.text));
    }
    const cx = (lines[0].x1 + lines[0].x2)/2, cy = (lines[0].y1 + lines[0].y2)/2;
    const center = Number(values.get(cx + ',' + cy));
    if (_text.includes('和是多少')) {
      const l = lines[0];
      return center + Number(values.get(l.x1 + ',' + l.y1)) + Number(values.get(l.x2 + ',' + l.y2));
    }
    let sum = null;
    for (const l of lines) {
      const a = values.get(l.x1 + ',' + l.y1), b = values.get(l.x2 + ',' + l.y2);
      if (/^\d+$/.test(a || '') && /^\d+$/.test(b || '')) { sum = center + Number(a) + Number(b); break; }
    }
    const aKey = [...values.entries()].find(([, v]) => v === 'A')[0];
    const [ax, ay] = aKey.split(',').map(Number);
    const line = lines.find(l => (l.x1 === ax && l.y1 === ay) || (l.x2 === ax && l.y2 === ay));
    const [ox, oy] = (line.x1 === ax && line.y1 === ay) ? [line.x2, line.y2] : [line.x1, line.y1];
    return sum - center - Number(values.get(ox + ',' + oy));
  },
  幻方(_nums, _text, figure) {
    const {xs, ys} = gridInfo(figure);
    const cells = Array.from({length:3}, () => Array(3).fill(null));
    for (const item of figure.items) {
      if (item.type !== 'text') continue;
      const c = Math.max(0, Math.min(2, Math.floor((item.x - xs[0]) / (xs[1] - xs[0]))));
      const r = Math.max(0, Math.min(2, Math.floor((item.y - ys[0]) / (ys[1] - ys[0]))));
      cells[r][c] = String(item.text);
    }
    const lines = [
      [0,1,2].map(c => cells[0][c]), [0,1,2].map(c => cells[1][c]), [0,1,2].map(c => cells[2][c]),
      [0,1,2].map(r => cells[r][0]), [0,1,2].map(r => cells[r][1]), [0,1,2].map(r => cells[r][2]),
      [cells[0][0], cells[1][1], cells[2][2]], [cells[0][2], cells[1][1], cells[2][0]]
    ];
    if (_text.includes('这个和是多少')) {
      return Number(cells[0][0]) + Number(cells[0][1]) + Number(cells[0][2]);
    }
    if (_text.includes('空格应填几')) {
      let sum = null;
      for (const line of lines) {
        const vals = line.map(v => /^\d+$/.test(v || '') ? Number(v) : null);
        if (sum === null && vals.every(v => v !== null)) sum = vals[0] + vals[1] + vals[2];
      }
      let visible = 0;
      for (const row of cells) for (const v of row) if (/^\d+$/.test(v || '')) visible += Number(v);
      return 3*sum - visible;
    }
    let center = null, corner = null;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if (!/^\d+$/.test(cells[r][c] || '')) continue;
      if (r === 1 && c === 1) center = Number(cells[r][c]); else corner = Number(cells[r][c]);
    }
    return 2*center - corner;
  },
  找规律(seq) {
    const n = seq.length;
    const predictions = new Set();
    const ap = seq[1] - seq[0];
    if (seq.every((v, i) => i === 0 || v - seq[i-1] === ap)) predictions.add(seq[n-1] + ap);
    if (seq[0] > 0 && seq[1] % seq[0] === 0) {
      const r = seq[1] / seq[0];
      if (r >= 2 && seq.every((v, i) => i === 0 || v === seq[i-1] * r)) predictions.add(seq[n-1] * r);
    }
    const d1 = seq.slice(1).map((v, i) => v - seq[i]);
    if (d1.length >= 3) {
      const dd = d1[1] - d1[0];
      if (dd !== 0 && d1.every((v, i) => i === 0 || v - d1[i-1] === dd)) predictions.add(seq[n-1] + d1.at(-1) + dd);
    }
    if (n >= 4 && seq.every((v, i) => i < 2 || v === seq[i-1] + seq[i-2])) predictions.add(seq[n-1] + seq[n-2]);
    if (n === 6) {
      const evens = seq.filter((_, i) => i % 2 === 0);
      const odds = seq.filter((_, i) => i % 2 === 1);
      const next = arr => {
        const step = arr[1] - arr[0];
        if (arr.every((v, i) => i === 0 || v - arr[i-1] === step)) return arr.at(-1) + step;
        if (arr[0] > 0 && arr[1] % arr[0] === 0) {
          const r = arr[1] / arr[0];
          if (r >= 2 && arr.every((v, i) => i === 0 || v === arr[i-1] * r)) return arr.at(-1) * r;
        }
        return null;
      };
      const e = next(evens), o = next(odds);
      if (e !== null && o !== null) predictions.add(e);
    }
    return only([...predictions]);
  },
  巧算(nums, text) {
    if (text.includes('…')) {
      const first = nums[0], step = nums[1] - nums[0], last = nums.at(-1);
      const count = (last - first) / step + 1;
      return (first + last) * count / 2;
    }
    if (text.includes('÷')) return nums[0] / nums[1] / nums[2];
    if (text.includes('×') && text.includes('+')) {
      const [a, b, a2, c] = nums;
      assert.equal(a, a2);
      return a * (b + c);
    }
    if (text.includes('×')) return nums[0] * nums[1];
    if (text.includes('−')) return nums[0] - nums[1] - nums[2];
    return nums.reduce((a, b) => a + b, 0);
  },
  网格图形(_nums, _text, figure) {
    const rects = figure.items.filter(item => item.type === 'rect' && item.fill === 'yellow');
    const keys = new Set(rects.map(r => r.x + ',' + r.y));
    const side = rects[0].w;
    let perimeter = 0;
    for (const r of rects) {
      if (!keys.has((r.x - side) + ',' + r.y)) perimeter++;
      if (!keys.has((r.x + side) + ',' + r.y)) perimeter++;
      if (!keys.has(r.x + ',' + (r.y - side))) perimeter++;
      if (!keys.has(r.x + ',' + (r.y + side))) perimeter++;
    }
    return _text.includes('面积') ? rects.length : perimeter;
  },
  排队顺序(_nums, text) {
    const [head, clueText, question] = text.split('。');
    const names = head.replace(/排队$/, '').split('、');
    const tests = clueText.split('，').map(clue => {
      let m = clue.match(/^(.+)在(.+)前面$/);
      if (m) return o => o.indexOf(m[1]) < o.indexOf(m[2]);
      m = clue.match(/^(.+)排在(.+)后面$/);
      if (m) return o => o.indexOf(m[1]) > o.indexOf(m[2]);
      m = clue.match(/^(.+)与(.+)相邻$/);
      if (m) return o => Math.abs(o.indexOf(m[1]) - o.indexOf(m[2])) === 1;
      m = clue.match(/^(.+)不在两端$/);
      if (m) return o => { const i = o.indexOf(m[1]); return i > 0 && i < o.length - 1; };
      m = clue.match(/^(.+)和(.+)中间隔一人$/);
      if (m) return o => Math.abs(o.indexOf(m[1]) - o.indexOf(m[2])) === 2;
      assert.fail('无法解析线索 ' + clue);
    });
    const perms = names.reduce((acc, x) => acc.flatMap(o => range(0, o.length).map(i => [...o.slice(0, i), x, ...o.slice(i)])), [[]]);
    const order = only(perms.filter(o => tests.every(t => t(o))));
    if (question === '谁排第一？') return order[0];
    if (question === '谁排最后？') return order.at(-1);
    if (question === '谁排正中间？') return order[Math.floor(order.length / 2)];
    const m = question.match(/^(.+)排第几？$/);
    assert.ok(m, question);
    return order.indexOf(m[1]) + 1;
  },
  真假话(_nums, text) {
    const [head, statementText, tail] = text.split('。');
    const names = head.match(/^(.+?)中有一人/)[1].split('、');
    const claims = new Map();
    for (const seg of statementText.split('；')) {
      const at = seg.indexOf('：');
      claims.set(seg.slice(0, at), seg.slice(at + 1));
    }
    const speakers = [...claims.keys()];
    const needed = tail.includes('假话') ? speakers.length - 1 : tail.includes('两句真话') ? 2 : 1;
    const candidates = names.filter(culprit => {
      const memo = new Map();
      const truth = name => {
        if (memo.has(name)) return memo.get(name);
        const claim = claims.get(name);
        let val;
        if (claim === '不是我') val = culprit !== name;
        else if (claim.startsWith('不是')) val = culprit !== claim.slice(2);
        else if (claim.startsWith('是')) val = culprit === claim.slice(1);
        else if (claim.endsWith('在说谎')) val = !truth(claim.slice(0, -3));
        else if (claim.endsWith('说的是真话')) val = truth(claim.slice(0, -5));
        else assert.fail('无法解析陈述 ' + claim);
        memo.set(name, val);
        return val;
      };
      return speakers.filter(truth).length === needed;
    });
    return only(candidates);
  },
  奇偶分析(nums, text) {
    if (text.includes('杯子')) {
      const [cups, per] = nums;
      const seen = new Set([0]), queue = [[0, 0]];
      while (queue.length) {
        const [down, moves] = queue.shift();
        if (down === cups) return moves;
        for (let x = Math.max(0, per - (cups - down)); x <= Math.min(down, per); x++) {
          const next = down + per - 2 * x;
          if (!seen.has(next)) { seen.add(next); queue.push([next, moves + 1]); }
        }
      }
      assert.fail('翻杯子不可达');
    }
    const n = nums[0];
    return text.includes('全亮') ? n - Math.floor(Math.sqrt(n)) : Math.floor(Math.sqrt(n));
  },
  行程变式(nums, text) {
    if (text.includes('火车')) return (nums[0] + nums[2]) / nums[1];
    if (text.includes('静水')) return nums[2] / (text.includes('顺水') ? nums[0] + nums[1] : nums[0] - nums[1]);
    return text.includes('同向') ? nums[0] / (nums[1] - nums[2]) : nums[0] / (nums[1] + nums[2]);
  },
  阴影面积(nums, text, figure) {
    assert.ok(figure && Array.isArray(figure.items) && figure.items.length > 2, '阴影面积必须带图');
    if (text.includes('剪去一个')) return nums[0] * nums[1] - nums[2] * nums[3] / 2;
    if (text.includes('左上角')) return nums[0] * nums[1] - nums[2] * nums[3] / 2 - nums[4] * nums[5] / 2;
    return nums[1] * nums[2] / 2;
  },
  质数约数(nums, text) {
    const g = (x, y) => y ? g(y, x % y) : x;
    if (text.includes('彩带')) return g(nums[0], nums[1]);
    if (text.includes('同时发车')) {
      const m = [...text.matchAll(/每 (\d+) 分钟/g)].map(x => +x[1]);
      return m[0] / g(m[0], m[1]) * m[1];
    }
    if (text.includes('约数')) {
      const expr = text.match(/=\s*([\d×]+)\s*。/)[1];
      const counts = {};
      for (const p of expr.split('×').map(Number)) counts[p] = (counts[p] || 0) + 1;
      return Object.values(counts).reduce((a, c) => a * (c + 1), 1);
    }
    const n = Number(text.match(/…×(\d+)/)[1]);
    return Math.floor(n / 5) + Math.floor(n / 25);
  },
  利润折扣(nums, text) {
    const cn = {一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9};
    const round = x => Math.round(x * 100) / 100;
    const disc = cn[text.match(/打(.)折/)[1]];
    if (text.includes('现价')) return round(nums[0] * disc / 10);
    if (text.includes('原价是多少')) return round(nums[0] / (disc / 10));
    const markup = nums[0], profit = nums[nums.length - 1];
    return round(profit / (((100 + markup) * disc - 1000) / 1000));
  },
  数三角形(_nums, text) {
    const seg = Number(text.match(/把底边分成 (\d+) 段/)[1]);
    const m = text.match(/内部还有 (\d+) 条与底边平行的线/);
    return ((m ? Number(m[1]) : 0) + 1) * seg * (seg + 1) / 2;
  },
  一笔画(_nums, _text, figure) {
    const deg = new Map();
    for (const l of figure.items) if (l.type === 'line') {
      for (const k of [`${l.x1},${l.y1}`, `${l.x2},${l.y2}`]) deg.set(k, (deg.get(k) || 0) + 1);
    }
    const odd = [...deg.values()].filter(v => v % 2).length;
    return odd ? odd / 2 : 1;
  },
  列表推理(_nums, text) {
    const head = text.match(/^(.+?)分别拿(.+?)。/);
    const people = head[1].split('、'), items = head[2].split('、');
    const body = text.slice(head[0].length);
    const P = people.join('|'), I = items.join('|'), idx = s => items.indexOf(s);
    const pairs = [...body.matchAll(new RegExp(`(${P})既不拿(${I})，也不拿(${I})`, 'g'))].map(m => [people.indexOf(m[1]), idx(m[2]), idx(m[3])]);
    const negA = [...body.matchAll(new RegExp(`(${P})不拿(${I})`, 'g'))].map(m => [people.indexOf(m[1]), idx(m[2])]);
    const negB = [...body.matchAll(new RegExp(`拿(${I})的不是(${P})`, 'g'))].map(m => [people.indexOf(m[2]), idx(m[1])]);
    const negC = [...body.matchAll(new RegExp(`(${P})拿的不是(${I})`, 'g'))].map(m => [people.indexOf(m[1]), idx(m[2])]);
    const positive = [...body.matchAll(new RegExp(`(${P})拿(?:的是)?(${I})`, 'g'))].map(m => [people.indexOf(m[1]), idx(m[2])]);
    const all = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
    const ok = p => pairs.every(([a,i,j]) => p[a] !== i && p[a] !== j)
      && [...negA, ...negB, ...negC].every(([a,i]) => p[a] !== i)
      && positive.every(([a,i]) => p[a] === i);
    const perm = only(all.filter(ok));
    const result = people.map((p,i) => p + items[perm[i]]).join('、');
    if (body.includes('谁拿什么')) return result;
    const who = body.match(/谁拿(.+?)？/)[1];
    return people[perm.indexOf(idx(who))];
  },
  乘法原理(nums, text) {
    if (text.includes('选法')) return nums[0] * nums[1];
    const cards = text.match(/数字卡 (.+?) 各一张/)[1].split('、').map(Number);
    const even = text.includes('四位偶数'), len = even ? 4 : 3;
    let count = 0;
    const used = new Array(cards.length).fill(false);
    const walk = (depth, last) => {
      if (depth === len) { if (!even || last % 2 === 0) count++; return; }
      for (let i = 0; i < cards.length; i++) if (!used[i]) {
        if (depth === 0 && cards[i] === 0) continue;
        used[i] = true; walk(depth + 1, cards[i]); used[i] = false;
      }
    };
    walk(0, 0);
    return count;
  },
  整除特征(nums, text) {
    const askMax = text.includes('最大'), cnLen = {三: 3, 四: 4};
    if (text.includes('能同时被')) {
      const m = text.match(/能同时被 (.+?) 整除的(最大|最小)([三四])位数/);
      const divs = m[1].match(/\d+/g).map(Number), len = cnLen[m[3]], max = m[2] === '最大';
      let v = max ? 10 ** len - 1 : 10 ** (len - 1);
      while (divs.some(d => v % d)) v += max ? -1 : 1;
      return v;
    }
    if (text.includes('同时是')) {
      const m = text.match(/(\d)□(\d)□ 同时是 2、3、5 的倍数/);
      const a = +m[1], b = +m[2], list = [];
      for (let x = 0; x < 10; x++) for (let y = 0; y < 10; y++) {
        const v = a * 1000 + x * 100 + b * 10 + y;
        if (v % 2 === 0 && v % 3 === 0 && v % 5 === 0) list.push(v);
      }
      return askMax ? Math.max(...list) : Math.min(...list);
    }
    const tpl = text.match(/使[三四]位数 ([0-9□]+) 是 3 的倍数/)[1];
    const at = tpl.indexOf('□'), list = [];
    for (let x = 0; x < 10; x++) {
      if (at === 0 && x === 0) continue;
      if (Number(tpl.replace('□', String(x))) % 3 === 0) list.push(x);
    }
    return askMax ? Math.max(...list) : Math.min(...list);
  },
  立体图形(nums, text) {
    if (text.includes('拼成')) return 2 * nums[0] * nums[0];
    if (text.includes('切成两个')) {
      const [a, b, c] = nums.slice().sort((x, y) => y - x);
      return text.includes('最多') ? 2 * a * b : 2 * b * c;
    }
    const cut = nums[0] - 2;
    if (text.includes('两面涂色')) return 12 * cut;
    if (text.includes('一面涂色')) return 6 * cut * cut;
    return cut * cut * cut;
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

// 错步诊断不在三档题池里，由“错步复核”按种子单独出题，这里单独校验。
const diagLabels=['第 1 步','第 2 步','第 3 步','没有错误'];
const diagPositions=new Set(), diagPrompts=new Set(), diagTopics=new Set();
for (const d of [0,1,2]) for (let seed=0;seed<600;seed++) {
  const q=generate(9,2,seed,d,'错步诊断');
  assert.equal(q.skill,'错步诊断');
  assert.equal(q.choices.length,4);
  assert.deepEqual([...q.choices].sort(),[...diagLabels].sort());
  assert.ok(q.topic.startsWith('错步诊断 · ')&&q.topic.length>8);
  assert.ok(q.prompt.length<=85&&q.prompt.endsWith('从第几步开始出错？'));
  assert.ok(q.hint.length>5&&q.hint.length<=45);
  assert.ok(q.explanation.length>10&&q.explanation.length<=85);
  assert.ok(Array.isArray(q.steps)&&q.steps.length===3);
  assert.ok(q.steps.every(s=>typeof s==='string'&&s.length>5&&s.length<=46));
  assert.equal(q.figure,undefined);
  assert.doesNotMatch(JSON.stringify(q),/undefined|NaN|Infinity|\$\{|-\d/);
  assert.deepEqual(q,generate(9,2,seed,d,'错步诊断'));
  diagPositions.add(q.choices[q.answer]);
  diagPrompts.add(q.prompt+'\n'+q.steps.join('|'));
  diagTopics.add(q.topic);
}
assert.deepEqual(diagPositions,new Set(diagLabels));
assert.ok(diagPrompts.size>=100,'错步诊断题面变化不足: '+diagPrompts.size);
assert.deepEqual(diagTopics,new Set(['错步诊断 · 植树问题','错步诊断 · 鸡兔同笼','错步诊断 · 盈亏比较','错步诊断 · 浓度配比']));
console.log('Diagnosis passed: 1800 questions,',diagPrompts.size,'variants, topics:',[...diagTopics].join(' '));

// 错步复核按学期限定场景：kinds 只保留允许的场景（二下只出鸡兔同笼）。
for (const [kinds, expect] of [[['chicken'], ['错步诊断 · 鸡兔同笼']], [['chicken', 'tree'], ['错步诊断 · 鸡兔同笼', '错步诊断 · 植树问题']]]) {
  const seen = new Set();
  for (const d of [0, 1, 2]) for (let seed = 0; seed < 60; seed++) {
    const q = generate(9, 2, seed, d, '错步诊断', { kinds });
    assert.equal(q.skill, '错步诊断');
    assert.ok(q.topic.startsWith('错步诊断 · '));
    seen.add(q.topic);
  }
  assert.deepEqual([...seen].sort(), [...expect].sort());
}
assert.deepEqual(generate(9, 2, 5, 1, '错步诊断'), generate(9, 2, 5, 1, '错步诊断', { kinds: ['tree', 'chicken', 'pl', 'conc'] }));
console.log('Diagnosis semester filter passed: chicken-only and chicken+tree pools');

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
