'use strict';
// Run with Playwright on NODE_PATH. An optional argument selects the Android web mirror.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
    const tap=selector=>page.locator(selector+':visible').first().tap();
    const move=n=>tap('[data-c7="'+n+'"]');
    const hp=n=>page.locator('[data-c7="'+n+'"] .chess7-piece b').textContent();
    const undo=()=>tap('[data-q6="undo"]');
    const reset=async()=>{await tap('[data-q6="reset"]');await tap('[data-q6="reset"]');};
    const shot=async n=>{
      if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'chess'+n+'.png')});
    };
    await tap('[data-action="next-grade"]');
    await tap('[data-action="goto"][data-index="3"]');
    await shot(0);
    assert.equal(await page.locator('.chess7-selected').getAttribute('data-c7'),'6');
    await move(2); // A rock.
    await move(10); // Out of range.
    assert.equal(await hp(10),'4');
    await move('pick1');
    await move(14);
    assert.equal(await page.locator('.chess7-hit').getAttribute('data-c7'),'10');
    await move(10);
    assert.equal(await hp(10),'2');
    await undo();
    assert.equal(await hp(10),'4');
    await move(10);
    await move(8);
    await move('end');
    assert.equal(await hp(8),'6','a monster steps closer and deals 2 damage');
    await undo();
    assert.equal(await hp(8),'8','undo includes enemy actions');
    await reset();
    for(let i=0;i<4;i++)await move('end');
    assert.equal(await page.locator('.chess7-lost').count(),1);
    await move('back');
    assert.equal(await page.locator('.chess7-lost').count(),0);
    await reset();
    // Finish a real campaign mission by touch and check that settlement is reached.
    await page.emulateMedia({reducedMotion:'no-preference'});
    for(let i=0;i<26&&await page.locator('.q6-controls:visible').count();i++){
      await tap('[data-q6="hint"]');
      await tap('.chess7-tip');
    }
    await page.locator('#popup[open]').waitFor();
    // 前两次提示免费，之后用提示通关仍保底两星。
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('orchard-defense-v1')).stars['1-3']),2);
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.reload();

    // Exercise both orientations and replay layouts, including recovery from bad openings.
    for(const [width,height] of [[1164,777],[390,844]]){
      await page.setViewportSize({width,height});
      for(let tier=0;tier<3;tier++){
        await page.evaluate(tier=>{
          const host=document.querySelector('#quest');
          document.querySelector('#hub').hidden=true;
          document.querySelector('#game').dataset.view='quest';
          host.hidden=false;
          const record={stars:{},growth:{cactus:12,mushroom:12}};
          const mission=GardenQuest.create(record,1+3*tier,3,0);
          GardenQuest.mount(host,mission,{sound(){},done(){},art:k=>GardenEvolution.art(record,k)});
        },tier);
        await shot(tier+'-'+width);
        const overflow=await page.evaluate(()=>[...document.querySelectorAll('.chess7-tools button,.chess7-hud b,.chess7-tools strong')]
          .filter(b=>b.scrollWidth>b.clientWidth+2||b.scrollHeight>b.clientHeight+2).map(b=>b.textContent));
        assert.deepEqual(overflow,[],'layout '+width+' tier '+tier);
        await page.evaluate(tier=>{
          const root=document.createElement('div');
          for(let run=0;run<6;run++){
            let won=0;
            const mode=Harbor.chess(root,{tier,variant:tier+run,say(){},win(){won++;},sound(){}});
            if(run>=2){
              const times=run>=4?4:2;
              for(let i=0;i<times;i++)root.querySelector('[data-c7="end"]')?.click();
            }
            for(let step=0;step<36&&!won;step++){
              mode.hint();
              const hit=root.querySelector('.chess7-tip');
              if(!hit)throw Error('No hint on '+[tier,run,step]);
              hit.click();
            }
            if(won!==1)throw Error('No victory on '+[tier,run]);
          }
        },tier);
      }
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: chess7 campaign, movement, combat, defeat, rollback, hints, replays, tablet and portrait');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
