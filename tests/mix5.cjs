'use strict';
const assert=require('node:assert/strict');
const M=require('../src/mix5.js');

// Read the visible order independently. In particular, "remaining" is always
// relative to the full cup, while recipe parts are fractions of the parts sum.
function fromTicket(p) {
  const units=p.labels.map(s=>parseInt(s,10));
  if(p.type==='ratio') {
    const count=units.reduce((a,b)=>a+b,0);
    return units.map(n=>n*p.total/count);
  }
  const [a,b]=p.labels.slice(0,2).map(s=>{
    if(s==='一半') return p.total/2;
    if(s.endsWith('勺')) return parseInt(s,10);
    if(s.endsWith('%')) return parseInt(s,10)*p.total/100;
    const [n,d]=s.split('/').map(Number);
    return n*p.total/d;
  });
  return [a,b,p.total-a-b];
}
const orders=new Set();
for(let l=0;l<3;l++) {
  for(let seed=0;seed<1000;seed++) {
    const p=M.juicePuzzle(l,seed);
    assert.deepEqual(p,M.juicePuzzle(l,seed));
    assert.deepEqual(fromTicket(p),p.portions);
    assert.equal(p.portions.reduce((a,b)=>a+b,0),p.total);
    assert.ok(p.total>=6&&p.total<=20);
    assert.ok(p.portions.every(n=>Number.isInteger(n)&&n>0));
    assert.equal(M.juiceClues(p).length,3);
    assert.ok(M.juiceClues(p).every(t=>t&&!/undefined|NaN/.test(t)));
    if(l===0) assert.equal(p.type,'half');
    if(l===1) assert.equal(p.type,'fraction');
    if(l===2) assert.ok(['percent','ratio'].includes(p.type));
    orders.add([p.type,...p.portions].join('-'));
  }
}
assert.ok(orders.size>125);
console.log('juice · '+orders.size+' 种订单，三档均可按提示整勺调配');

function verify(code,guess) {
  const exact=code.filter((v,i)=>guess[i]===v).length;
  const total=[0,1,2,3,4].reduce((n,c)=>n+
    Math.min(code.filter(x=>x===c).length,guess.filter(x=>x===c).length),0);
  assert.deepEqual(M.feedback(code,guess),{exact,moved:total-exact});
}
assert.deepEqual(M.feedback([0,1,2],[0,2,3]),{exact:1,moved:1});
assert.deepEqual(M.feedback([0,1,2],[1,0,2]),{exact:1,moved:2});
assert.deepEqual(M.feedback([0,1,0,2,2],[1,1,1,0,2]),{exact:2,moved:1});
for(let l=0;l<3;l++) {
  const config=M.gemPuzzle(l,0);
  const all=M.allCodes(config);
  const values=new Set(all.map(x=>x.join('')));
  assert.equal(all.length,[24,120,3125][l]);
  assert.equal(values.size,all.length);
  for(let i=0;i<all.length;i++) {
    const code=all[i];
    assert.equal(code.length,3+l);
    if(l<2) assert.equal(new Set(code).size,code.length);
    if(l<2) for(const guess of all) verify(code,guess);
    else for(let n=0;n<12;n++) verify(code,all[(i*151+n*373)%all.length]);
  }
  let max=0;
  for(let seed=0;seed<250;seed++) {
    const p=M.gemPuzzle(l,seed);
    assert.deepEqual(p,M.gemPuzzle(l,seed));
    assert.ok(values.has(p.secret.join('')));
    // Recreate the third hint using no private information from the lock.
    let pool=all;
    const history=[];
    for(;;) {
      const hints=M.gemClues(pool,history,p.colors);
      assert.equal(hints.length,3);
      assert.ok(hints.every(t=>t&&!/undefined|NaN/.test(t)));
      const guess=history.length?pool[0]:Array.from({length:p.size},(_,i)=>i);
      const row={guess,...M.feedback(p.secret,guess)};
      history.push(row);
      if(row.exact===p.size) break;
      const next=M.narrow(pool,row);
      assert.ok(next.length<pool.length);
      assert.ok(next.some(code=>code.join('')===p.secret.join('')));
      pool=next;
    }
    max=Math.max(max,history.length);
  }
  console.log('gems · '+config.size+' 格共 '+all.length+' 种密码，250 局均可按反馈推出，示范最多 '+max+' 次');
}
for(const k of ['juice','gems']) assert.match(M.pic(k),/^<svg .*<\/svg>$/);
