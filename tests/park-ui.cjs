'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;
async function test(browser){
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1164,height:777},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  p.setDefaultTimeout(9000);
  const tap=s=>p.locator(s).tap();
  const panel=(a,i)=>tap('dialog[open] [data-action="'+a+'"]'+(i==null?'':'[data-index="'+i+'"]'));
  const solo=k=>tap('dialog[open] [data-kind="'+k+'"]');
  const ar=k=>tap('[data-ar="'+k+'"]'), work=k=>tap('[data-work="'+k+'"]'), isle=k=>tap('[data-isle="'+k+'"]');
  const snap=async name=>{if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.jpg'),quality:92,animations:'disabled'});};
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('orchard-defense-v1')).voyage);
  const open=()=>tap('#hub [data-action=arcade]');
  const home=()=>tap('header [data-action=home]');
  await p.addInitScript(()=>{Math.random=()=>.314159;});
  await p.goto(url);await open();
  assert.equal(await p.locator('.arcade-grid button').count(),20);
  await panel('medals');
  assert.equal(await p.locator('.pk-medals button').count(),5);
  await snap('medals');await panel('arcade');
  await panel('zone',5);
  assert.equal(await p.locator('.arcade-grid button').count(),3);
  await snap('daily');
  await panel('zone',-1);await panel('difficulty',0);
  await panel('together');
  const before=await state();
  assert.match(await p.locator('.gw-rule').innerText(),/芽芽队先拿/);
  for(let i=0;i<20&&!(await p.locator('[data-work=finish]').count());i++)await work('take1');
  await work('finish');await panel('again');
  assert.match(await p.locator('.gw-rule').innerText(),/紫球队先拿/);
  assert.deepEqual(await state(),before);
  await snap('duel');await home();
  // Reach the finish with a deliberate detour, then try the original puzzle again.
  for(const kind of ['pour','bridge']){
    await solo(kind);
    const plan=await p.evaluate(kind=>{
      let tick=(Math.imul(314159,0x9e3779b1)^(9*317+1957))>>>0;
      const rand=n=>{tick=(Math.imul(tick,1664525)+1013904223)>>>0;return Math.floor(n*tick/4294967296);};
      return kind==='pour'?GardenArcade.pourPuzzle(0,rand).path.map(op=>'op:'+op):
        GardenArcade.bridgePuzzle(0,rand).steps.flatMap(s=>s.movers.map(i=>'person'+i).concat('cross'));
    },kind);
    if(kind==='pour'){await ar('op:fill0');await ar('op:empty0');}
    else for(let i=0;i<2;i++){await ar('person0');await ar('cross');}
    for(const key of plan)await ar(key);
    await ar('review');assert.ok(await p.locator('.pk-review div').count()>=3);
    await snap(kind+'-review');
    assert.ok(!(await state()).mini[kind]);
    await ar('undo');await ar(plan.at(-1));await ar('retry');
    for(const key of plan)await ar(key);
    await ar('done');
    assert.equal((await state()).park.stars[kind],1,'review before replay acts as a hint');
    assert.equal((await state()).mini[kind].clears,1);
    await panel('arcade');
  }
  await solo('sticks');
  for(let i=0;i<8;i++){
    for(let j=0;j<2;j++){await isle('hint');await tap('.is-highlight');}
    await isle('check');
    if(!(await p.locator('[data-isle=more]').count()))break;
    await isle('more');
  }
  assert.match(await p.locator('.is-info').innerText(),/全部找到/);
  await snap('sticks');await isle('done');
  assert.equal((await state()).park.stars.sticks,1);
  await panel('arcade');await panel('gallery');await panel('picture',0);
  const heart=await p.evaluate(()=>GardenPark.pictures[0].solution);
  for(const [i,v] of heart.entries())if(v)await ar('cell'+i);
  await ar('check');await snap('picture');await ar('done');await panel('gallery');
  assert.equal(await p.locator('.collected').count(),1);
  await panel('arcade');
  await panel('difficulty',1);
  await solo('square');
  const puzzle=await p.evaluate(()=>GardenWorkshop.puzzle('square',9,1,314159,6));
  const cell=puzzle.given.indexOf(-1);
  await work('pencil');await work('seed'+puzzle.answer[cell]);
  assert.equal(await p.locator('.gw-marks').count(),1);
  await work('pencil');
  for(const [i,n] of puzzle.given.entries())if(n<0){await work('cell'+i);await work('seed'+puzzle.answer[i]);}
  await work('test');await work('finish');await panel('arcade');
  assert.equal((await state()).park.stars.square,3);
  await p.reload();await open();
  assert.equal((await state()).park.difficulty,1);
  assert.deepEqual((await state()).park.collection,[0]);
  await p.setViewportSize({width:777,height:1164});
  await panel('difficulty',2);
  await solo('square');
  assert.equal(await p.locator('.gw-cell').count(),81);
  await work('hint');await snap('square-portrait');await home();
  await panel('zone',4);await snap('zone-portrait');
  await panel('zone',-1);await snap('portrait');
  assert.deepEqual(errors,[]);
  console.log('Daily selection, two players, original puzzle replays, matchsticks, gallery, Sudoku and portrait controls passed.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
