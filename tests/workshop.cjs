'use strict';

// Independent exhaustive checks for each puzzle family. Run node tests/workshop.cjs.
const assert=require('node:assert/strict');
global.window={};
require('../src/workshop.js');
const {puzzle,strategy,art}=window.GardenWorkshop;
const nums=n=>Array.from({length:n},(_,i)=>i);

function farm({heads,feet,riders}) {
  const solutions=nums(heads+1).filter(r=>r>=riders && (heads-r)*2+(r-riders)*4===feet);
  assert.equal(solutions.length,1);
  assert(solutions[0]>riders && solutions[0]<heads);
}

function duel({total,limit,reverse}) {
  // Derive winnability by backward induction without the game's remainder rule.
  const winning=[reverse];
  for(let i=1;i<=total;i++) {
    const good=nums(Math.min(i,limit)).map(n=>n+1).filter(n=>!winning[i-n]);
    winning.push(good.length>0);
    const move=strategy(i,limit,reverse);
    if(good.length) assert(good.includes(move));
    else assert.equal(move,0);
  }
  assert(winning[total]);
}

function square({given,answer}) {
  const grid=given.slice();
  assert.equal(grid.length,16);
  const missing=grid.filter(v=>v===-1).length;
  assert(missing>=5 && missing<=10);
  const rows=[0,0,0,0], cols=[0,0,0,0], boxes=[0,0,0,0];
  let count=0;
  function explore(i) {
    if(i===16) {
      count++;
      assert.deepEqual(grid,answer);
      return;
    }
    const row=i>>2,col=i%4,box=(row>>1)*2+(col>>1);
    const taken=rows[row]|cols[col]|boxes[box];
    for(let v=0;v<4;v++) {
      if(given[i]!==-1 && given[i]!==v)continue;
      const bit=1<<v;
      if(taken&bit)continue;
      grid[i]=v;
      rows[row]|=bit; cols[col]|=bit; boxes[box]|=bit;
      explore(i+1);
      rows[row]^=bit; cols[col]^=bit; boxes[box]^=bit;
    }
  }
  explore(0);
  assert.equal(count,1);
}

for(const name of ['chick','rabbit'])assert.match(art(name),/^<svg.*<\/svg>$/s);
for(const [kind,check] of Object.entries({farm,duel,square})) {
  let tested=0;
  for(let chapter=0;chapter<10;chapter++) {
    for(let stage=0;stage<3;stage++) {
      const variants=new Set();
      for(let seed=0;seed<100;seed++) {
        const game=puzzle(kind,chapter,stage,seed);
        check(game);
        variants.add(JSON.stringify(game));
        tested++;
      }
      assert(variants.size>=2);
    }
  }
  console.log(kind+' · '+tested+' 局通过');
}
