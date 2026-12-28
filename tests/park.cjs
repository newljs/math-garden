'use strict';
const assert=require('node:assert/strict');
global.window={};
for(const file of ['camp','park','workshop','arcade','progress'])require('../src/'+file+'.js');
const {GardenCamp:C,GardenPark:P,GardenWorkshop:W,GardenArcade:A}=window;
const record={stars:{'2-1':3},voyage:{coins:72,mini:{farm:{clears:3,perfect:2}}}};
const log=window.GardenProgress.connect(record,()=>{}).data;
const park=P.connect(log);
assert.equal(park.difficulty,-1);
assert.deepEqual(P.groups.flatMap(g=>g[2]).sort(),C.games.map(g=>g.key).sort());
assert.equal(P.groups.length,5);
assert.equal(P.pictures.length,12);
for(const p of P.pictures){
  assert.equal(p.solution.length,p.n*p.n);
  const {rows,cols}=A.cluesOf(p.solution,p.n);
  assert(rows.concat(cols).every(a=>a.length>0));
  const solved=A.propagate(p.n,rows,cols,Array(p.n*p.n).fill(-1));
  assert(solved.ok);
  assert.deepEqual(solved.state,p.solution,p.name);
}
const visited=new Set();
for(let day=1;day<=20;day++){
  const d=P.daily(park,new Date(2026,0,day));
  assert.equal(new Set(d.keys).size,3);
  assert.equal(P.groups.filter(g=>g[2].some(k=>d.keys.includes(k))).length,3);
  d.keys.forEach(k=>visited.add(k));
}
assert.equal(visited.size,20);
const daily=P.daily(park);
assert.deepEqual(daily.keys.map(k=>P.finish(park,k,0,false).bonus),[0,0,12]);
assert.equal(P.finish(park,daily.keys[2],0,false).bonus,0);
assert.equal(P.finish(park,'pour',0,false,{bonus:false,record:'a',cost:7}).stars,2);
assert.equal(P.finish(park,'pour',0,false,{bonus:true,record:'a',cost:5}).stars,3);
assert.equal(P.finish(park,'pour',0,true,{record:'a',cost:8}).stars,1);
assert.equal(park.stars.pour,3);
assert.equal(park.best.a,5);
P.finish(park,'nonogram',0,false,{picture:0});
P.finish(park,'nonogram',0,false,{picture:0});
assert.deepEqual(park.collection,[0]);
assert.deepEqual(P.connect(JSON.parse(JSON.stringify(log))),park);
assert.deepEqual(log.mini.farm,{clears:3,perfect:2});
assert.equal(log.coins,72);
assert.equal(record.stars['2-1'],3);
console.log('五区、每日轮换、星星、最佳纪录、12 幅图鉴和旧存档通过');
for(const size of [4,6,9]){
  const h=size===9?3:2,w=size/h;
  for(let seed=0;seed<100;seed++){
    const {given,answer}=W.puzzle('square',9,seed%3,seed,size);
    const grid=given.slice();
    assert.equal(grid.length,size*size);
    // Independently derive the only legal value in a cell.
    while(grid.includes(-1)){
      const before=grid.filter(v=>v===-1).length;
      for(let i=0;i<grid.length;i++){
        if(grid[i]>=0)continue;
        const r=Math.floor(i/size),c=i%size;
        const seen=new Set();
        for(let k=0;k<size;k++){
          seen.add(grid[size*r+k]); seen.add(grid[k*size+c]);
          seen.add(grid[(r-r%h+Math.floor(k/w))*size+c-c%w+k%w]);
        }
        const opts=Array.from({length:size},(_,j)=>j).filter(v=>!seen.has(v));
        assert(opts.length);
        if(opts.length===1){grid[i]=opts[0];break;}
      }
      assert(grid.filter(v=>v===-1).length<before);
    }
    assert.deepEqual(grid,answer);
  }
  console.log(size+' × '+size+' 数独 100 局可逐步推导');
}
