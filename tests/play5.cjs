'use strict';
// Run with Node + Playwright, optionally passing android/app/src/main/assets/www/index.html.
// Every action goes through the game UI. Use an isolated profile and repeatable puzzles.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;
const seed=314159;

async function play(browser){
  const page=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  page.setDefaultTimeout(5000);
  await page.addInitScript(n=>{Math.random=()=>n/1000000;},seed);
  const tap=selector=>page.locator(selector).tap();
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('orchard-defense-v1')).voyage);
  const action=(key,index)=>tap('dialog[open] [data-action="'+key+'"]'+(index==null?'':'[data-index="'+index+'"]'));
  const playKey=attr=>key=>tap('#playground [data-'+attr+'="'+key+'"]');
  const md=playKey('md'), mix=playKey('mix'), pieces=playKey('p5');
  const tile=kind=>'dialog.arcade[open] [data-action=solo][data-kind="'+kind+'"]';
  const open=()=>tap('#hub [data-action=arcade]');
  const shot=async name=>{
    if(process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,'play5-'+name+'.jpg'),quality:90,animations:'disabled'});
  };
  await page.goto(url);
  await open();
  assert.equal(await page.locator('.arcade-grid [data-action=solo]').count(),20);
  await action('difficulty',0);
  await shot('park');

  // Compute the tap sequence from public puzzle APIs or from visible hints.
  const cases=[
    ['fence',4,'md',3,async()=>{
      const corner=await page.evaluate(n=>{
        const p=GardenMeadow5.fencePuzzle(0,n), {x,y}=p.solutions[0];
        return (y-1)*p.cols+x-1;
      },seed);
      await tap('[data-md-cell="'+corner+'"]');
      await md('check');
    }],
    ['bee',4,'md',3,async()=>{
      const {code,repeat}=await page.evaluate(n=>GardenMeadow5.beePuzzle(0,n).example,seed);
      await md(code[0]);await md('undo');
      for(const op of code)await md(op);
      if(repeat>1)await md('repeat'+repeat);
      await md('step');await md('run');
    }],
    ['tangram',3,'p5',1,async()=>{
      for(let i=0;i<7;i++){
        await pieces('hint');
        // A triangle's bounding-box centre can be on its edge. Tap the actual centroid.
        const [x,y]=await page.locator('.p5-hint polygon').evaluate(poly=>{
          const vs=Array.from(poly.points), matrix=poly.getScreenCTM();
          const centre=axis=>vs.reduce((t,p)=>t+p[axis],0)/vs.length;
          const point=new DOMPoint(centre('x'),centre('y')).matrixTransform(matrix);
          return [point.x,point.y];
        });
        await page.touchscreen.tap(x,y);
        assert.equal(await page.locator('.p5-rack button:disabled').count(),i+1);
      }
    }],
    ['gems',0,'mix',1,async()=>{
      await mix('gem1');await mix('slot0');await mix('undo');await mix('reset');
      for(let i=0;i<24;i++){
        for(let j=0;j<3;j++)await mix('hint');
        await mix('check');
        assert.equal(await page.locator('.mx-record').count(),i+1);
        if(await page.locator('[data-mix=done]').isVisible())break;
      }
    }],
    ['juice',1,'mix',2,async()=>{
      const [order,orange]=await page.locator('.mx-ticket').evaluate(ticket=>[
        parseInt(ticket.querySelector('strong').textContent.match(/\d+/)[0],10),
        parseInt(ticket.querySelectorAll('div')[1].lastElementChild.textContent,10)
      ]);
      const quantities=[order/2,orange,order/2-orange];
      for(let i=0;i<order;i++)await mix('add0');
      await mix('check');
      assert.ok(await page.locator('[data-mix=check]').isDisabled());
      await mix('reset');
      for(const [i,n] of quantities.entries())for(let j=0;j<n;j++)await mix('add'+i);
      await mix('check');
    }],
    ['push',4,'p5',3,async()=>{
      const path=await page.evaluate(n=>{
        const p=GardenPieces5.pushPuzzle(0,n);
        return GardenPieces5.pushSolve(p,p.start);
      },seed);
      for(const {stand,box} of path){
        await pieces('cell'+stand);
        await pieces('cell'+box);
      }
    }]
  ];
  let points=0;
  for(const [kind,zone,attr,stars,solve] of cases){
    await action('zone',zone);
    assert.equal(await page.locator('.arcade-grid [data-action=solo]').count(),4);
    assert.ok(await page.locator(tile(kind)+' .pk-new').isVisible());
    const before=await read();
    assert.equal(before.park.difficulty,0);
    await tap(tile(kind));
    await page.locator('#game[data-view=solo] #playground .ar-game').waitFor();
    await shot(kind);
    await solve();
    const done=page.locator('#playground [data-'+attr+'=done]');
    await done.tap();
    await page.locator('dialog.free-win[open]').waitFor();
    assert.equal(await page.locator('dialog .stars i:not(.lost)').count(),stars,kind);
    const after=await read();
    assert.equal(after.park.stars[kind],stars,kind);
    assert.equal(after.mini[kind].clears,1);
    assert.equal(after.mini[kind].perfect,kind==='juice'?0:1);
    assert.equal(after.petXP,before.petXP+1);
    const dailyBonus=before.park.daily.done.length<3&&after.park.daily.done.length===3?12:0;
    assert.equal(after.coins,before.coins+(kind==='juice'?3:6)+dailyBonus);
    // A second event already queued on the now-covered completion button must have no effect.
    await done.dispatchEvent('click');
    assert.deepEqual(await read(),after,kind+' settled twice');
    await action('arcade');
    points+=stars;
    assert.equal(await page.locator(tile(kind)+' .pk-rank').textContent(),String(stars));
    assert.equal(await page.locator('.pk-score').textContent(),points+' / 60');
    console.log(kind+' · '+stars+' 星，触屏通关、奖励、返回乐园通过');
  }
  await action('close');
  await page.locator('#game[data-view=camp] #hub').waitFor();
  const saved=await read();
  await page.reload();await open();
  assert.deepEqual(await read(),saved);
  assert.equal(await page.locator('.pk-score').textContent(),points+' / 60');
  for(const [kind,,,stars] of cases){
    assert.equal(await page.locator(tile(kind)+' .pk-rank').textContent(),String(stars));
  }
  assert.deepEqual(errors,[]);
  console.log('六款独立结算与本地星级存档通过。');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{await play(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
