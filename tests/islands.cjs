'use strict';
// node tests/islands.cjs
const assert = require('node:assert/strict');
const {riverPuzzle,stickPuzzle,mapPuzzle} = require('../src/islands.js');
const glyph = {
  0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',
  7:'abc',8:'abcdefg',9:'abcdfg','+':'gh','−':'g','=':''
};
function wood(eq) {
  return new Set([...eq].flatMap((ch,i)=>[...glyph[ch]].map(s=>String(i)+s)));
}
function equal(eq) {
  const match = eq.match(/^(0|[1-9]\d*)([+−])(0|[1-9]\d*)=(0|[1-9]\d*)$/);
  assert.ok(match,'Illegal notation '+eq);
  const [,a,op,b,c] = match;
  return (op==='+' ? Number(a)+Number(b) : Number(a)-Number(b))===Number(c);
}
function testMatches(puzzle) {
  const original=wood(puzzle.start);
  assert.ok(!equal(puzzle.start));
  assert.ok(puzzle.solutions.length>0);
  for(const move of puzzle.moves) {
    const changed=wood(move.result);
    assert.deepEqual([...original].filter(s=>!changed.has(s)),[move.from]);
    assert.deepEqual([...changed].filter(s=>!original.has(s)),[move.to]);
    assert.equal(move.ok,equal(move.result));
  }
}
function testBoat(puzzle) {
  const {shortest,members,edges,limit,max}=puzzle;
  // Any safe move, including a detour, must leave the hint button usable.
  const reached=new Set(), queue=[[0,0]];
  const same=(bank,mask,i)=>((mask >> i)&1)===bank;
  function legal(mask,bank,ride) {
    const chosen=members.filter(i=>ride>>i&1);
    if(chosen.length>limit||chosen.some(i=>!same(bank,mask,i)))return false;
    return edges.every(pair=>pair.some(i=>!same(bank,mask^ride,i)));
  }
  for(const [shore,bank] of queue) {
    const key=shore*2+bank;
    if(reached.has(key))continue;
    reached.add(key);
    let pos=shore, boat=bank;
    for(const ride of shortest(shore,bank)) {
      assert.ok(legal(pos,boat,ride));
      pos ^= ride;
      boat=1-boat;
    }
    assert.equal(pos,max);
    assert.equal(boat,1);
    for(let ride=0;ride<=max;ride++){
      if(legal(shore,bank,ride))queue.push([shore^ride,1-bank]);
    }
  }
}
function testMap(puzzle,random) {
  const {edges,ids,colors,fixed,areas,solve}=puzzle;
  const solved=solve(fixed);
  for(const id of ids) {
    assert.ok(colors.includes(solved[id]));
    if(fixed[id]!==-1)assert.equal(solved[id],fixed[id]);
    // Derive all shared edges from the actual vertices used to paint the island.
    for(let j=id+1;j<ids.length;j++) {
      const shared=areas[id].pts.filter(a=>areas[j].pts.some(b=>a[0]===b[0]&&a[1]===b[1]));
      assert.equal(shared.length>=2,edges.some(pair=>pair.includes(id)&&pair.includes(j)));
    }
  }
  const changed=solve(fixed.map(c=>c===-1?random(colors.length):c));
  for(const [a,b] of edges){
    assert.notEqual(solved[a],solved[b]);
    assert.notEqual(changed[a],changed[b]);
  }
}
let count=0;
for(let level=0;level<3;level++) {
  const examples=new Set();
  for(let seed=0;seed<72;seed++){
    let x=seed*19037;
    const random=n=>{
      x=(Math.imul(x,1664525)+1013904223)>>>0;
      return Math.floor(n*x/4294967296);
    };
    const sticks=stickPuzzle(level,random);
    examples.add(sticks.start);
    testMatches(sticks);
    testBoat(riverPuzzle(level,random));
    testMap(mapPuzzle(level,random),random);
    count+=3;
  }
  assert.ok(examples.size>25);
}
console.log('Island puzzle generation and hints validated for '+count+' scenarios.');

