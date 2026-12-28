'use strict';
// Optional end-to-end smoke test. Use an isolated Chromium profile and local
// files, so no server, live browser session or player data is needed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;
async function test(browser) {
  const page=await browser.newPage({viewport:{width:1164,height:777},reducedMotion:'reduce',hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});
  page.setDefaultTimeout(5000);
  const tap=selector=>page.locator(selector).first().tap();
  const act=(name,suffix='')=>tap('[data-action="'+name+'"]'+suffix+':visible');
  const wait=selector=>page.locator(selector).first().waitFor();
  const rec=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('orchard-defense-v1')));
  const run=async()=> (await rec()).expedition;
  const seed=async value=>{
    await page.evaluate(obj=>localStorage.setItem('orchard-defense-v1',JSON.stringify(obj)),value);
    await page.reload();
  };
  const shot=async name=>{
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,name+'.jpg'),quality:92,animations:'disabled'});
  };
  const plant=async layout=>{
    for(const [r,ids] of layout.entries())for(const id of ids){
      await tap('[data-card="'+id+'"]');
      await tap('[data-row="'+r+'"].empty');
    }
  };
  const fire=async selector=>{await tap('#fire');await wait(selector);};
  const current=async()=> (await run()).active.board;
  const fight=async()=>{
    const {w}=await current();
    const plan=await page.evaluate(w=>GardenMath.arrangement(w),w);
    const goals=w.lanes.map(l=>l.goal);
    for(const [r,g] of plan.goals.entries()){
      const other=goals.indexOf(g);
      if(other===r)continue;
      await tap('.enemy[data-row="'+r+'"]');await tap('.enemy[data-row="'+other+'"]');
      [goals[r],goals[other]]=[goals[other],goals[r]];
    }
    await plant(plan.solution);
    const planted=await current();
    assert.deepEqual(planted.layout,plan.solution,JSON.stringify({rule:w.rule,scout:w.scouted,plan}));
    assert.ok(planted.layout.every((ids,r)=>ids.length>0));
    assert.deepEqual(planted.w.lanes.map(l=>l.goal),plan.goals);
    await fire('dialog.land[open]');
  };
  const next=async()=>{
    await tap('dialog [data-action=expedition]');
    if((await run()).offer)await tap('.atlas-blessing');
    await wait('.atlas-choice');
  };
  await page.goto(url);
  await shot('camp');
  await act('resume');
  await wait('#quest .canal-bed');
  await act('home');
  // The original tutorial and multi-wave campaign now live on the classic route.
  await act('map');await act('route');await act('level','[data-index="0"]');
  await tap('.empty');
  assert.equal(await page.locator('.placed').count(),1);
  await act('home');
  await tap('.set-sail');
  await shot('atlas');
  await tap('.atlas-choice.battle');
  await tap('#strategy');await shot('plans');await act('aim','[data-index="0"]');
  const w=(await current()).w;
  await plant(w.strategies[0]);
  assert.deepEqual((await current()).w.found,[true,false]);
  await act('home');await act('resume');
  assert.equal(await page.locator('.placed').count(),1);
  await plant([[],[2],[0]]);
  await fire('dialog.quiz[open]');
  await act('answer');
  if(!await page.locator('[data-action=advance]').count())await tap('[data-action=answer]:enabled');
  await act('advance');await wait('dialog.fork');
  await tap('[data-action=journey]');
  await act('home');
  await tap('.set-sail');
  assert.deepEqual((await current()).layout,w.strategies[0]);
  await act('home');await act('resume');
  await wait('#journey .mini-root');await act('home');
  await page.reload();await tap('.set-sail');
  assert.equal(await page.locator('.placed').count(),w.strategies[0].flat().length);
  await act('reset');await act('plans');await act('aim','[data-index="1"]');await act('hint');
  await plant(w.strategies[1]);
  await shot('dual');
  assert.deepEqual((await current()).w.found,[true,true]);
  await fire('dialog.land');
  assert.equal((await run()).coins,16);
  assert.equal((await rec()).voyage.dualClears,1);
  await tap('dialog [data-action=expedition]');await shot('boons');
  const offer=(await run()).offer;
  await page.reload();await tap('.set-sail');
  assert.deepEqual((await run()).offer,offer);
  await tap('.atlas-blessing');await tap('.atlas-choice.chest');await next();
  await tap('.atlas-choice.elite');await fight();await next();
  await tap('.atlas-choice.boss');await fight();await next();
  assert.equal((await run()).island,2);
  assert.equal((await rec()).bestSail,4);
  await tap('.atlas-choice.puzzle');
  const correct=(await run()).active.question.answer;
  await act('sea-hint');await act('sea-answer','[data-index="'+((correct+1)%4)+'"]');
  const retry=await run();
  await page.reload();await tap('.set-sail');assert.deepEqual(await run(),retry);
  await act('sea-answer','[data-index="'+correct+'"]');await next();
  await act('retire');await act('retire-no');await act('retire');await act('retire-yes');
  assert.ok(!(await run()));
  assert.equal((await rec()).bestSail,5);
  console.log('Tutorial, suspended campaign, dual rewards, expedition, reload, puzzle retry and retirement passed.');
  const old={growth:{bud:12,berry:4,mushroom:13,sun:12,cactus:11},sound:false,
    stars:{'0-0':3},tries:{'0-0':1},voyage:{coins:128,petXP:8}};
  await seed(old);
  await tap('.map-friend');await shot('evolution');await tap('.dismiss');
  for(const id of Object.keys(old.growth)){
    await tap('.map-friend');
    const button=page.locator('[data-action=captain][data-kind="'+id+'"]');
    if(await button.isEnabled())await button.tap();
    await tap('.dismiss');await act('map');await act('route');await act('level','[data-index="0"]');
    await tap('#leader');await act('activate');
    if(await page.locator('dialog.magic-pick[open]').count())await act('add-extra');
    assert.equal(await page.locator('#leader.spent').count(),1,id);
    await tap('#leader');assert.equal(await page.locator('[data-action=activate]').count(),0);
    await tap('.dismiss');await act('magic');await act('skill-pick');await act('add-extra');
    assert.ok(await page.locator('.card').count()>=6);
    await act('home');
  }
  assert.equal((await rec()).voyage.coins,128);
  assert.equal((await rec()).stars['0-0'],3);
  await tap('.set-sail');await tap('.atlas-choice.battle');await shot('battle');
  await tap('#leader');await act('activate');
  await page.reload();await tap('.set-sail');
  assert.ok((await current()).w.captainUsed);
  await page.setViewportSize({width:390,height:844});
  await shot('phone');await tap('#strategy');await act('aim');await act('reset');
  await act('home');await tap('.set-sail');await act('help');await act('retire');await act('retire-yes');
  assert.ok(!(await run()));
  // Exercise a scouted reverse boss whose left-hand division would be
  // incorrectly rejected by a check based on placement order.
  const reverse=await page.evaluate(()=>{
    const r=GardenExpedition.create(0,8);
    r.boons=[{key:'guide',title:'星光灯',art:'berry'}];
    r.step=r.clears=3;r.picks=[0,1,0];
    const a=r.route[3][0];a.stage=2;a.title='逆风首领';
    for(let n=1;n<100;n++){
      a.seed=n;
      const w=GardenMath.makeWave(0,2,2,n);
      if(GardenMath.solve(w).some(([l,h],i)=>h!=null&&w.cards[l].op==='÷'&&Number(w.lanes[i].base)%Number(w.cards[l].num)))return r;
    }
  });
  assert.ok(reverse);
  await seed({...old,expedition:reverse});
  await tap('.set-sail');await tap('.atlas-choice.boss');
  assert.ok((await current()).w.scouted);
  await fight();
  assert.equal((await run()).island,2);
  const nursery=await page.evaluate(()=>{
    for(let i=0;i<100;i++){
      const r=GardenExpedition.create(6,i);
      if(!r.route[1].some(n=>n.kind==='nursery'))continue;
      r.step=r.clears=1;r.picks=[0];
      return r;
    }
  });
  assert.ok(nursery);
  await seed({growth:{sun:2},expedition:nursery});
  await tap('.set-sail');await tap('.atlas-choice.nursery');
  await page.reload();await tap('.set-sail');await act('water','[data-kind="sun"]');
  assert.equal((await rec()).growth.sun,4);
  await act('camp');await tap('.map-friend');
  assert.equal(await page.locator('.evo-sun button').getAttribute('aria-pressed'),'true');
  await tap('.dismiss');await act('map');await act('route');await act('grade','[data-index="6"]');await act('level');
  await tap('#leader');await act('activate');
  assert.equal(await page.locator('.card').count(),6);
  console.log('Scouted reverse boss, nursery promotion and fraction fusion passed.');
  assert.deepEqual(errors,[]);
  console.log('Legacy save, five captains, skill stacking, portrait controls and expedition skill restore passed.');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
