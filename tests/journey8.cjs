// Real camp, card album, stage controls and local saves. Optional argument: packaged index.html.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const key='orchard-defense-v1';
const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;

async function test(browser){
  const p=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  const tap=selector=>p.locator(selector+':visible').first().tap();
  const act=k=>tap('[data-action="'+k+'"]');
  const control=k=>tap('[data-q6="'+k+'"]');
  const play=id=>tap('[data-card8="'+id+'"]');
  const album=id=>tap('[data-al8-id="'+id+'"]');
  const text=sel=>p.locator(sel).textContent();
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const run=async n=>(await read()).deck8.runs[n];
  const reload=async()=>{await p.reload();await act('resume');};
  const combo=async()=>{await play('sprout');await play('twins');await tap('[data-fire8]');};
  const reward=()=>p.locator('#popup.result[open]').waitFor();
  const initial=['arrow','thorns','bloom'];
  const equipped=['flare','thorns','bloom'];
  // Start with a pre-8.0 save. A fully grown leader gives two free hints.
  await p.goto(url);
  await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({
    sound:false,last:[0,0],stars:{'0-0':3},tries:{'0-0':1},growth:{berry:16},captain:'berry'
  })),key);
  await p.reload();
  await act('deck8');
  assert.equal(await p.locator('.al8-locked').count(),10);
  await album('flare');
  assert.match(await text('[data-al8-go]'),/1-5/);
  await tap('[data-al8-go]');
  assert.deepEqual((await read()).last,[0,4]);
  assert.equal(await p.locator('[data-card8]').count(),5);
  assert.equal((await run(0)).aid,2);
  await control('hint');await control('hint');
  assert.equal(await p.locator('[data-card8].guide8').count(),1);
  assert.equal((await run(0)).aid,1,'repeating the same hint is free');
  await play('sprout');
  await reload();
  assert.match(await text('.q6-aid'),/1 次/);
  assert.equal(await p.locator('[data-card8=sprout]').getAttribute('aria-pressed'),'true');
  await control('hint');
  assert.equal((await run(0)).aid,0);
  await play('twins');await play('leaf');
  assert.deepEqual((await run(0)).selected,['sprout','twins'],'cannot exceed three energy');
  assert.match(await text('.du8-math strong'),/\(3 \+ 3\) × 2 = 12/);
  await tap('[data-fire8]');
  await control('hint');
  const checkpoint=await run(0);
  assert.equal(checkpoint.paid,1);
  assert.deepEqual(checkpoint.actions,[['fire',['sprout','twins']]]);
  await reload();
  assert.deepEqual(await run(0),checkpoint);
  assert.match(await text('.q6-aid'),/仍可三星/);
  assert.equal(await text('.du8-rival b'),'9 / 21');
  assert.equal(await text('.du8-ally b'),'19 / 24');
  await control('undo');
  assert.deepEqual((await run(0)).selected,['sprout','twins']);
  assert.equal(await text('.du8-rival b'),'21 / 21');
  await control('undo');
  assert.deepEqual((await run(0)).selected,['sprout']);
  await control('reset');await control('reset');
  assert.deepEqual(await run(0),{...checkpoint,paid:0,actions:[],selected:[]});
  assert.match(await text('.q6-aid'),/独立完成可得三星/);
  // 前两次提示免费，第三次提示才扣星。点棋盘空白处（不改变牌局）让每次提示都计数。
  const blankTap=()=>p.evaluate(()=>document.querySelector('.quest-scene').click());
  await control('hint');
  assert.match(await text('.q6-aid'),/1 \/ 2 · 仍可三星/);
  await blankTap();
  await control('hint');
  assert.match(await text('.q6-aid'),/2 \/ 2 · 再点提示会少一颗星/);
  await blankTap();
  await control('hint');
  assert.equal((await run(0)).paid,3);
  assert.match(await text('.q6-aid'),/两星/);
  await combo();await combo();await reward();
  const first=await read();
  assert.equal(first.stars['0-4'],2);
  assert.equal(first.tries['0-4'],1);
  assert.deepEqual(first.last,[0,5]);
  assert.equal(first.deck8.runs[0],undefined);
  assert.match(await text('.prize8'),/火花箭/);
  assert.equal(first.deck8.owned.length,7);
  assert.ok(first.deck8.owned.includes('flare'));
  await act('restart');
  assert.equal((await run(0)).aid,2);
  await combo();await combo();await reward();
  const second=await read();
  assert.equal(second.stars['0-4'],3);
  assert.equal(second.tries['0-4'],2);
  assert.deepEqual(second.deck8.owned,first.deck8.owned);
  assert.equal(await p.locator('.prize8').count(),0);
  console.log('PASS duel hints, replayed turns, free hints, reward once and improved stars');

  await act('return-world');await act('deck8');
  await album('flare');await tap('[data-al8-slot="0"]');
  assert.deepEqual((await read()).deck8.slots,equipped);
  await p.reload();await act('deck8');
  assert.equal(await p.locator('[data-al8-slot="0"]').getAttribute('data-al8-id'),'flare');
  await album('trunk');await tap('[data-al8-go]');
  assert.deepEqual((await read()).last,[1,4]);
  assert.equal(await p.locator('[data-path8]').count(),2);
  const start=await run(1);
  assert.deepEqual(start.slots,equipped);
  await control('hint');
  assert.equal(await p.locator('[data-path8].guide8').count(),1);
  await tap('[data-gv8-node].gv8-battle');
  await control('undo');
  assert.deepEqual((await run(1)).actions,[]);
  await tap('[data-path8].gv8-battle');
  await combo();await combo();
  const gifts=()=>p.locator('[data-bless8] strong').allTextContents();
  const offered=await gifts();
  assert.equal(new Set(offered).size,3);
  await reload();
  assert.deepEqual(await gifts(),offered);
  await tap('[data-bless8="1"]');
  await tap('[data-gv8-pack]');
  assert.ok((await text('.gv8-inventory')).includes(offered[1]));
  await tap('.gv8-inventory');
  await control('undo');
  assert.deepEqual(await gifts(),offered);
  await tap('[data-bless8="1"]');
  await tap('[data-path8].gv8-treasure');
  assert.ok(!(await gifts()).includes(offered[1]));
  await tap('[data-bless8="0"]');
  assert.equal(await p.locator('[data-gv8-pack] i').count(),2);
  await control('undo');await control('undo');
  assert.equal(await p.locator('[data-gv8-pack] i').count(),1);
  await tap('[data-path8].gv8-rest');
  assert.match(await text('.gv8-head strong'),/3 \/ 4/);
  const forest=await run(1);
  // Mid-run deck changes must only take effect after a full restart.
  await act('home');await act('deck8');
  await album('arrow');await tap('[data-al8-slot="0"]');
  assert.deepEqual((await read()).deck8.slots,initial);
  await reload();
  assert.deepEqual(await run(1),forest);
  assert.match(await text('.gv8-head strong'),/3 \/ 4/);
  await control('reset');await control('reset');
  assert.deepEqual(await run(1),{...start,aid:1});
  assert.equal(await p.locator('[data-gv8-pack]').count(),0);
  await tap('[data-path8].gv8-elite');
  await act('help');await act('restart');
  const fresh=await run(1);
  assert.deepEqual(fresh.slots,initial);
  assert.equal(fresh.aid,2);
  assert.deepEqual(fresh.actions,[]);
  assert.match(await text('.gv8-head strong'),/1 \/ 4/);
  console.log('PASS deck persistence, map, blessings, rest, undo, reload, partial and full restart');

  // Finish all four stops with visible hint buttons, including the boss fight.
  await p.evaluate(async()=>{
    const find=s=>document.querySelector(s);
    for(let i=0;i<80;i++){
      if(find('.q6-cleared')||find('#popup').open)return;
      find('[data-q6=hint]').click();
      const button=find('.quest-scene button.guide8');
      if(!button)throw Error('Missing hint: '+find('.q6-note').textContent);
      button.click();
      await new Promise(requestAnimationFrame);
    }
    throw Error('Grove did not finish');
  });
  await reward();
  assert.match(await text('.prize8'),/树皮甲/);
  const completed=await read();
  assert.equal(completed.deck8.owned.length,8);
  assert.equal(completed.deck8.runs[1],undefined);
  assert.equal(completed.stars['1-4'],2,'hint-assisted grove keeps two stars');
  assert.deepEqual(completed.last,[1,5]);
  assert.equal(completed.stars['0-0'],3);
  console.log('PASS four-stop grove, chapter reward and old save compatibility');

  // At the cloud castle, three unguarded turns with this hand leave 3 HP and
  // no winning line. The hint must guide the player back to a solvable turn.
  await p.evaluate(k=>{
    const data=JSON.parse(localStorage.getItem(k));
    data.last=[8,4];
    data.deck8.runs[8]={seed:1,slots:data.deck8.slots,actions:[],aid:2,paid:0};
    localStorage.setItem(k,JSON.stringify(data));
  },key);
  await reload();
  for(let i=0;i<3;i++)await tap('[data-fire8]');
  await control('hint');
  await tap('.journey8-rewind.guide8');
  assert.equal((await run(8)).actions.length,2);
  await reload();
  await control('hint');
  await tap('[data-card8].guide8');
  assert.equal((await run(8)).selected.length,1);
  assert.deepEqual(errors,[]);
  console.log('PASS guided recovery from an unwinnable turn');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||process.env.CHROME_PATH});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
