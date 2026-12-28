'use strict';
// node tests/pieces5.cjs
const assert=require('node:assert/strict');
const A=require('../src/pieces5.js');
const signature=poly=>[0,1].map(i=>Math.min(...poly.map(p=>p[i])));
const normal=poly=>{
  const [x,y]=signature(poly);
  return poly.map(([a,b])=>[a-x,b-y].join(',')).sort();
};
const area=poly=>Math.abs(poly.reduce((s,[x,y],i)=>{
  const [a,b]=poly[(i+1)%poly.length];return s+x*b-y*a;
},0))/2;

let layouts=0;
for(let seed=0;seed<A.patterns.length*2;seed++){
  const p=A.tangramPuzzle(2,seed);
  assert.equal(area(p.poly),16);
  assert.ok(p.solutions.length>0);
  for(const row of p.solutions) {
    assert.equal(row.length,7);
    let used=0n;
    const empty=new Array(7).fill(null);
    for(const s of row){
      const id=A.pieces.findIndex((t,i)=>s.type===t&&!empty[i]);
      assert.notEqual(id,-1);
      assert.equal(used&s.mask,0n);
      used|=s.mask;
      assert.deepEqual(normal(s.points),normal(A.form(s.type,s.dir)));
      assert.ok(A.targets(p,empty,id).includes(s));
      empty[id]=s;
    }
    assert.equal(used,(1n<<64n)-1n);
    layouts++;
  }
  for(const level of [0,1,2]){
    const game=A.tangramPuzzle(level,seed);
    const placed=new Array(7).fill(null);
    for(const id of [6,2,0,4,5,3,1]){
      const options=A.targets(game,placed,id);
      assert.ok(options.length);
      const s=options.at(-1);
      if(level<2)assert.ok(game.layouts[0].includes(s));
      const type=A.pieces[id];
      let dir=game.start[id];
      if((dir&4)!==(s.dir&4)){assert.equal(type,4);dir=A.canonical(type,dir^4);}
      for(let n=0;n<3&&dir!==s.dir;n++)dir=A.canonical(type,(dir&4)+(dir+1)%4);
      assert.equal(dir,s.dir);
      placed[id]=s;
    }
    assert.equal(new Set(placed).size,7);
  }
}
console.log('七巧花园 · '+A.patterns.length+' 个剪影及镜像，检验 '+layouts+' 种拼法与逐步吸附');
let games=0, pushes=0;
for(const [level,bank] of A.maps.entries()) for(let seed=0;seed<bank.length*4;seed++){
  const p=A.pushPuzzle(level,seed);
  assert.ok(p.goals.length===level+1&&p.start.boxes.length===level+1);
  assert.equal(A.reach(p,{boxes:[],player:p.start.player}).size,p.floor.size);
  assert.ok(p.best>=[2,4,7][level]);
  let s=p.start;
  for(const m of A.pushSolve(p,s)){
    const walk=A.reach(p,s);
    assert.ok(walk.has(m.stand));
    const path=[];
    for(let a=m.stand;a!==s.player;a=walk.get(a))path.push(a);
    for(const a of path.reverse()){
      const d=[0,1,2,3].find(d=>p.move(s.player,d)===a);
      const next=A.pushStep(p,s,d);
      assert.equal(next.player,a);
      assert.deepEqual(next.boxes,s.boxes);
      s=next;
    }
    assert.ok(s.boxes.includes(m.box));
    assert.equal(p.move(s.player,m.d),m.box);
    const next=A.pushStep(p,s,m.d);
    assert.equal(next.player,m.box);
    assert.ok(next.boxes.includes(m.to));
    assert.equal(next.pushes,s.pushes+1);
    s=next;
    assert.equal(A.pushSolve(p,s).length,p.best-s.pushes);
    pushes++;
  }
  assert.deepEqual(s.boxes.slice().sort(),p.goals.slice().sort());
  assert.equal(s.pushes,p.best);games++;
}
for(const kind of ['push','tangram'])assert.ok(A.pic(kind).includes('<svg'));
console.log('仓鼠搬家 · '+games+' 张地图，实际模拟 '+pushes+' 次推箱及沿途步行');
