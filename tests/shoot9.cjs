'use strict';
// Run with the same Chrome / Playwright setup as tests/quest6.cjs.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function test(browser){
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1164,height:777},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.goto(pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href);
  const wins=await page.evaluate(async()=>{
    const board=document.createElement('div');
    board.className='quest-scene shoot';document.body.append(board);
    const find=q=>board.querySelector(q);
    const check=(b,msg)=>{if(!b)throw Error(msg);};
    let won=0;
    for(let tier=0;tier<4;tier++)for(let variant=0;variant<18;variant++){
      const session={moves:[],save(m){this.moves=m.slice();}};
      let settled=0;
      const start=()=>Harbor.shoot(board,{session,tier,variant,say(){},sound(){},win(){settled++;}});
      let game=start();
      const shots=board.querySelectorAll('[data-sh9-seed]').length;
      for(let k=0;k<shots*2;k++){
        const before=JSON.stringify(session.moves);
        game.hint();const tip=find('button.tip9');
        game.hint();
        check(tip&&tip===find('button.tip9')&&!tip.hidden&&!tip.disabled,'visible, repeatable hint');
        check(JSON.stringify(session.moves)===before,'hint did not take an action');
        tip.click();await Promise.resolve();
        if(k<shots*2-1){
          const count=board.querySelectorAll('[data-sh9-ball][hidden]').length;
          check(count===Math.floor((k+1)/2),'spent exactly one seed per target');
          const read=()=>JSON.stringify([
            find('.sh9-math').textContent,
            [...board.querySelectorAll('.sh9-ball')].map(el=>[el.textContent,el.hidden]),
            [...board.querySelectorAll('.sh9-ammo')].map(el=>[el.textContent,el.disabled,el.ariaPressed])
          ]);
          const state=read();
          game=start();check(read()===state,'checkpoint mismatch');
        }
      }
      check(settled===1,'failed tier '+tier+', variant '+variant);
      check(find('.sh9-math b').textContent===find('.sh9-goal b').textContent,'wrong score');
      game.reset();game.undo();game.hint();
      check(settled===1&&find('.sh9-done'),'cannot settle twice');
      won+=settled;
    }
    board.remove();return won;
  });
  assert.equal(wins,72);

  const tap=s=>page.locator(s).first().tap();
  const seed=i=>tap('[data-sh9-seed="'+i+'"]');
  const hit=i=>tap('[data-sh9-ball="'+i+'"]');
  const score=async()=>Number(await page.locator('.sh9-math b').textContent());
  const hint=()=>tap('[data-q6=hint]');
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('orchard-defense-v1')));
  await tap('[data-action=goto][data-index="5"]');
  await hit(0);
  assert.match(await page.locator('.q6-note').textContent(),/先选/);
  await seed(0);await hit(1); // 2 has no partner.
  assert.equal(await score(),2);
  await hint();await tap('.sh9-recall.tip9');
  assert.equal(await score(),0);
  await seed(0);await hit(0);await seed(1);
  await page.reload();await tap('[data-action=resume]');
  assert.equal(await score(),3);
  assert.equal(await page.locator('[data-sh9-seed="1"]').getAttribute('aria-pressed'),'true');
  await hit(2); // 3 + 6 misses the target.
  assert.equal(await score(),9);
  assert.equal(await page.locator('.sh9-recall:visible').count(),1);
  await tap('[data-q6=undo]');
  assert.equal(await score(),3);
  await seed(1);await hit(3);
  await page.locator('#popup.result[open]').waitFor();
  const save=await read();
  assert.equal(save.stars['0-5'],3);assert.equal(save.field9.runs[0],undefined);
  await tap('#popup.result .actions button');
  for(const [c,width,height] of [[3,1164,777],[6,390,844],[9,320,568]]){
    await page.setViewportSize({width,height});
    await tap('.board-name');await tap('[data-action=grade][data-index="'+c+'"]');
    await tap('[data-action=level][data-index="'+(c===9?4:5)+'"]');
    assert.ok(await page.evaluate(()=>{
      const b=document.querySelector('.quest-scene.shoot').getBoundingClientRect();
      return Array.from(document.querySelectorAll('.sh9-game button:not([hidden])')).every(el=>{
        const r=el.getBoundingClientRect();
        return r.x>=b.x&&r.y>=b.y&&r.right<=b.right&&r.bottom<=b.bottom&&
          el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      });
    }),'controls fit '+width+' × '+height);
    if(c===3){
      await seed(2);await hit(0);
      assert.match(await page.locator('.q6-note').textContent(),/不够减/);
      assert.equal(await score(),0);
      await seed(0);await hit(0);
      await tap('[data-q6=reset]');assert.equal(await score(),8);
      await tap('[data-q6=reset]');assert.equal(await score(),0);
    }
    if(c===6){
      await page.emulateMedia({reducedMotion:'no-preference'});
      await tap('.sh9-pause');
      assert.equal(await page.locator('.sh9-pause').textContent(),'放飞');
      await seed(0);await hit(1);
      assert.ok(await page.evaluate(()=>{
        const b=document.querySelector('.quest-scene.shoot');
        if(!b.matches('.busy9')||!b.querySelector('.sh9-projectile'))return false;
        b.querySelector('[data-sh9-ball="3"]').click();
        document.querySelector('[data-q6=undo]').click();return true;
      }),'flight locks controls');
      await page.locator('.shoot.busy9').waitFor({state:'hidden'});
      assert.equal(await score(),3);
      assert.equal(await page.locator('.sh9-ball[hidden]').count(),1);
      await page.emulateMedia({reducedMotion:'reduce'});
      await seed(2);await hit(4);
      assert.equal(await score(),27);
    }
    await tap('[data-action=home]');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS shoot9: 72 guided missions, save, undo, reset, negative guard, flight and touch sizes');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||process.env.CHROME_PATH});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
