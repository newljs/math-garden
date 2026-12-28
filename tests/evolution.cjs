'use strict';

const assert = require('node:assert/strict');
global.window = {};
require('../src/icons.js');
require('../src/sprites.js');
require('../src/engine.js');
require('../src/evolution.js');
const {GardenEvolution: evo, GardenArt: art, GardenMath: math} = window;
const names = Object.keys(math.names);
assert.deepEqual(Object.keys(evo.traits), names);
assert.equal(evo.rank({},'bud'),1);
assert.equal(evo.leader({}),'');

// GardenArt assigns new paint IDs every time a sprite is drawn.
const normalise = svg => svg.replace(/garden-\d+-/g, 'garden-');
const ids = new Set();
for (const name of names) {
  const skill = evo.traits[name];
  for (const key of ['title','lv2','lv3']) assert.ok(skill[key].length);
  const stages = new Set();
  for (const [xp,level] of [[0,1],[3,1],[4,2],[11,2],[12,3],[9999,3]]) {
    const record = {growth:{[name]:xp}};
    assert.equal(evo.rank(record,name),level);
    assert.equal(evo.leader(record),level === 1 ? '' : name);
    const svg = evo.art(record,name);
    assert.equal(svg.match(/<svg\b/g).length,1);
    assert.equal(svg.match(/<\/svg>/g).length,1);
    assert.match(svg,/viewBox="0 0 120 120"/);
    assert.doesNotMatch(svg,/undefined|NaN/);
    const local = new Set();
    for (const [,id] of svg.matchAll(/ id="([^"]+)"/g)) {
      assert.ok(!ids.has(id));
      ids.add(id);
      local.add(id);
    }
    for (const [,paint] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(local.has(paint));
    const form = normalise(svg);
    assert.equal(form === normalise(art.svg(name)),level === 1);
    stages.add(form);
    assert.equal(stages.size,level);
  }
}
for (const name of ['boss','house','acorn','plum','blue','unknown']) {
  const record = {growth:{[name]:20},captain:name};
  assert.equal(evo.leader(record),'');
  assert.equal(normalise(evo.art(record,name)),normalise(art.svg(name)));
}

// All 243 possible plant-level combinations, with and without a stored captain.
for (let mask=0; mask<3 ** names.length; mask++) {
  const growth = Object.fromEntries(names.map((name,i) => [name,[3,4,12][Math.floor(mask/3**i)%3]]));
  const eligible = names.filter(name => growth[name] >= 4);
  for (const captain of [...names,undefined,'house']) {
    const record = {growth,captain};
    const expected = eligible.includes(captain) ? captain : eligible[0] || '';
    assert.equal(evo.leader(record),expected);
    assert.equal(record.captain,captain);
  }
}
for (const record of [
  {},
  {growth:{bud:4,berry:3,mushroom:11,cactus:20},captain:'berry'},
  {growth:{bud:4,berry:7,mushroom:11,sun:4,cactus:20},captain:'cactus'}
]) {
  const saved = JSON.stringify(record);
  const html = evo.album(record);
  const captain = evo.leader(record);
  const buttons = [...html.matchAll(/<button [^>]*data-action="captain"[^>]*>/g)].map(([tag])=>tag);
  assert.equal(buttons.length,5);
  assert.equal(buttons.filter(button=>button.includes('aria-pressed="true"')).length,captain?1:0);
  for (const name of names) {
    const button = buttons.find(tag=>tag.includes('data-kind="'+name+'"'));
    assert.equal(button.includes('disabled'),name===captain || evo.rank(record,name)===1);
    assert.equal(button.includes('aria-pressed="true"'),name===captain);
    assert.ok(html.includes(evo.traits[name].title));
  }
  assert.equal(html.includes('全队已进化'),names.every(name=>evo.rank(record,name)>=2));
  assert.match(html,/data-action="close"/);
  assert.equal(JSON.stringify(record),saved);
}

console.log('Plant evolution, artwork, album and captain selection passed.');
