'use strict';
// Run with Playwright on NODE_PATH. Covers touch interaction and all board variants
// from a selection of both valid and deliberately awkward openings.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(3000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
    await page.evaluate(()=>{
      document.body.innerHTML='<div id="test" style="position:relative;isolation:isolate;display:grid;container-type:size;width:710px;height:517px"></div>';
      window.begin=(tier,variant)=>{
        window.wins=0;
        window.fixture=Harbor.build(document.querySelector('#test'),{tier,variant,win:()=>window.wins++,say:()=>{},sound:()=>{}});
      };
    });
    for(let tier=0;tier<4;tier++){
      await page.evaluate(tier=>window.begin(tier,tier),tier);
      if(process.env.SHOTS)await page.locator('#test').screenshot({path:path.join(process.env.SHOTS,'build'+tier+'.png')});
      for(let move=0;move<30;move++){
        if(await page.evaluate(()=>window.wins))break;
        await page.evaluate(()=>window.fixture.hint());
        await page.locator('.b6-tip').tap();
        if(move===2)await page.evaluate(()=>window.fixture.undo());
        if(move===4)await page.evaluate(()=>window.fixture.reset());
      }
      assert.equal(await page.evaluate(()=>window.wins),1,'touch win '+tier);
    }
    await page.evaluate(()=>{
      for(let tier=0;tier<4;tier++)for(let v=0;v<40;v++){
        window.begin(tier,v);
        for(let t=0;t<6&&!window.wins;t++){
          const actions=document.querySelectorAll('button:not(:disabled)');
          actions[(v*37+t*13)%actions.length].click();
        }
        for(let t=0;t<48&&!window.wins;t++){
          window.fixture.hint();
          const el=document.querySelector('.b6-tip');
          if(!el||el.disabled)throw Error('Invalid hint '+[tier,v,t]);
          el.click();
        }
        if(window.wins!==1)throw Error('Failed '+[tier,v]);
      }
    });
    assert.deepEqual(errors,[]);
    console.log('PASS: touch, undo, reset, hint sequences on 160 boards');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
