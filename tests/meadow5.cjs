'use strict';
// node tests/meadow5.cjs
const assert=require('node:assert/strict');
const M=require('../src/meadow5.js');

// Independently count the physical borders and enumerate *all* correct
// corners, including ties where two rectangles have maximum area.
function checkFence(p) {
  const {level,cols,rows,budget,rock}=p;
  assert.equal(p.wall,level===2);
  assert.equal(Boolean(rock),p.wall);
  if(rock) assert.ok(rock.x>=1&&rock.x<=cols&&rock.y>=1&&rock.y<=rows);
  const allowed=[],blocked=[];
  for(let x=1;x<=cols;x++)for(let y=1;y<=rows;y++){
    let perimeter=0,covered=false;
    for(let i=1;i<=x;i++)for(let j=1;j<=y;j++){
      if(i===1)perimeter++;
      if(i===x)perimeter++;
      if(j===1&&!p.wall)perimeter++;
      if(j===y)perimeter++;
      if(rock&&rock.x===i&&rock.y===j)covered=true;
    }
    assert.deepEqual(M.measure(p,x,y),{x,y,used:perimeter,area:x*y,blocked:covered});
    if(perimeter===budget)(covered?blocked:allowed).push([x,y]);
  }
  if(level===2) assert.ok(allowed.length>=2&&blocked.length>=1);
  if(level) assert.equal(p.target,Math.max(...allowed.map(([x,y])=>x*y)));
  const good=allowed.filter(([x,y])=>x*y===p.target);
  assert.ok(good.length);
  assert.deepEqual(p.solutions.map(r=>[r.x,r.y]).sort(),good.sort());
  for(let x=0;x<=cols+1;x++)for(let y=0;y<=rows+1;y++){
    assert.equal(M.fenceResult(p,x,y)==='win',good.some(([w,h])=>x===w&&y===h));
  }
  assert.notEqual(M.fenceResult(p,2,1),'win');
}

// Compare the playback trace against an independent row/column simulation.
function runBee(p,code,repeat){
  let x=p.start%p.cols,y=Math.floor(p.start/p.cols);
  const route=[p.start];
  const flowers=new Set(p.flowers);
  for(let loop=0;loop<repeat;loop++)for(const op of code){
    if(op==='L')x--;
    if(op==='R')x++;
    if(op==='U')y--;
    if(op==='D')y++;
    if(x<0||x>=p.cols||y<0||y>=p.rows)return {cells:route,result:'edge',at:-1};
    const at=y*p.cols+x;
    if(p.rocks.includes(at))return {cells:route,result:'rock',at};
    flowers.delete(at);
    route.push(at);
  }
  return {cells:route,result:route.at(-1)!==p.home?'away':flowers.size?'missing':'win'};
}
function checkBee(p){
  const {level,example,limit,cols,rows,start,home,flowers,rocks}=p;
  const cells=[start,home,...flowers,...rocks];
  assert.equal(new Set(cells).size,cells.length);
  assert.ok(cells.every(v=>Number.isInteger(v)&&v>=0&&v<cols*rows));
  assert.equal(flowers.length,level+1);
  assert.ok(example.code.length<=limit);
  const demo=runBee(p,example.code,example.repeat);
  assert.equal(demo.result,'win');
  assert.deepEqual(M.trace(p,example.code,example.repeat),demo);
  assert.equal(new Set(demo.cells).size,demo.cells.length);
  if(level)assert.ok(example.repeat>1);
  for(const s of ['R','L','U','D','RU','UD','LLR','URD']){
    const n=s.length;
    assert.deepEqual(M.trace(p,s,n),runBee(p,s,n));
  }
  for(const [s,n] of [['R'.repeat(limit+1),1],['',1],['Q',2],['U',0],['U',1.5],['U',4]])
    assert.equal(M.trace(p,s,n).result,'invalid');
}

for(let level=0;level<3;level++){
  const fences=new Set(),maps=new Set();
  for(let seed=0;seed<600;seed++){
    const f=M.fencePuzzle(level,seed),b=M.beePuzzle(level,seed);
    assert.deepEqual(f,M.fencePuzzle(level,seed));
    assert.deepEqual(b,M.beePuzzle(level,seed));
    checkFence(f);
    checkBee(b);
    fences.add(JSON.stringify(f));
    maps.add(JSON.stringify(b));
  }
  assert.ok(fences.size>=7);
  assert.ok(maps.size>=500);
  console.log('第 '+(level+1)+' 档 · 600 局篱笆花圃、600 局蜜蜂编程已验证');
}
// Revisiting a cell is legal. An alternative to the example must pass.
const map={start:0,home:2,flowers:[4],rocks:[3],limit:4,cols:3,rows:2};
assert.equal(M.trace(map,'RDRU',1).result,'win');
assert.equal(M.trace(map,'RDUR',1).result,'win');
assert.equal(M.trace(map,'RR',1).result,'missing');
assert.equal(M.trace(map,'RRR',1).result,'edge');
assert.equal(M.trace(map,'D',1).result,'rock');
assert.equal(M.trace(map,'RD',1).result,'away');
