'use strict';
// Cross-version saves, island jumps, the wearable stamp and the multi-part final.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const key='orchard-defense-v1';
async function test(browser){
  const p=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',error=>errors.push(error.message));
  p.on('requestfailed',r=>errors.push(r.url()));
  const tap=s=>p.locator(s+':visible').first().tap();
  const act=(a,c)=>tap('[data-action="'+a+'"]'+(c==null?'':'[data-index="'+c+'"]'));
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const run=async()=> (await read()).field9.runs[9];
  const load=async()=>{await p.reload();await act('resume');};
  const play=async()=>p.evaluate(async()=>{
    for(let n=0;n<65;n++){
      const $=s=>document.querySelector(s);
      if($('.q6-cleared')||$('#popup.result[open]'))return;
      if(!$('.busy9')){
        $('[data-q6=hint]').click();
        const tip=$('button.tip9');
        if(!tip)throw Error('No hint: '+$('.q6-note').textContent);
        tip.click();
      }
      await new Promise(requestAnimationFrame);
    }
    throw Error('Segment did not finish');
  });
  const result=()=>p.locator('#popup.result[open]').waitFor();
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await p.evaluate(k=>{
    const r={sound:false,stars:{'0-0':1,'0-3':3,'9-3':2},last:[0,4]};
    const deck=GardenCards.connect(r);
    GardenCards.unlock(deck,9);GardenCards.swap(deck,0,'wish');
    deck.runs[0]={seed:21,slots:deck.slots.slice(),selected:['sprout'],actions:[],aid:0,paid:1};
    localStorage.setItem(k,JSON.stringify(r));
  },key);
  await p.reload();
  await act('deck8');await tap('[data-al8-id=flare]');await tap('[data-al8-go]');
  assert.equal(await p.locator('[data-card8=sprout]').getAttribute('aria-pressed'),'true');
  const oldDeck=(await read()).deck8;
  await act('home');await act('passport9');await act('field9',0);
  await tap('[data-sh9-seed="0"]');await tap('[aria-label="射击数字 3"]');
  await p.reload();
  assert.match(await p.locator('.stop4 .q6-badge').textContent(),/续玩/);
  assert.match(await p.locator('.stop5 .q6-badge').textContent(),/续玩/);
  await act('resume');
  await tap('[data-sh9-seed="1"]');await tap('[aria-label="射击数字 7"]');await result();
  const won=await read();
  assert.equal(won.stars['0-5'],3);
  assert.equal(won.field9.runs[0],undefined);
  assert.equal(await p.locator('.p9-award').count(),1);
  assert.deepEqual(won.deck8,oldDeck);
  await act('camp');
  assert.equal(await p.locator('.q6-open').count(),1);
  await act('passport9');
  assert.equal(await p.locator('.p9-stamp.collected').count(),1);
  await act('pin9',0);await p.reload();
  assert.equal(await p.locator('.insignia .p9-medal').count(),1);
  await act('passport9');await act('stamp9',0);await act('field9',0);
  await play();await result();
  assert.equal(await p.locator('.p9-award').count(),0);
  assert.equal((await read()).tries['0-5'],2);
  assert.equal((await read()).stars['0-5'],3);
  console.log('PASS card checkpoint, separate progress, secret, stamp, pin and replay');
  await act('return-world');await act('passport9');await act('stamp9',9);
  await act('field9',9);
  await play();
  assert.equal((await run()).part,1);
  // Closing between a segment win and the continue button must not replay it.
  await load();
  assert.match(await p.locator('.q6-type').textContent(),/2 \/ 3/);
  const before=await run();
  assert.ok(before.paid>2);
  await tap('[data-q6=hint]');await tap('button.tip9');
  assert.equal((await run()).moves.length,1);
  await load();
  assert.equal((await run()).paid,before.paid+1);
  await tap('[data-q6=reset]');
  assert.equal((await run()).moves.length,1);
  await tap('[data-q6=reset]');
  assert.deepEqual((await run()).moves,[]);
  assert.equal((await run()).paid,before.paid);
  await play();await tap('.q6-next');
  await tap('[data-r9-action=quest]');
  await load();
  assert.match(await p.locator('.q6-type').textContent(),/3 \/ 3/);
  assert.deepEqual((await run()).moves,['quest']);
  await play();await result();
  const end=await read();
  assert.equal(end.field9.runs[9],undefined);
  assert.equal(end.stars['9-4'],2);
  assert.equal(end.stars['9-3'],2);
  assert.equal(end.field9.pinned,0);
  assert.deepEqual(end.deck8,oldDeck);
  assert.equal(await p.locator('[data-action=next]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS final checkpoint between all three stages and cumulative hints');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
