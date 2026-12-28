// NODE_PATH=.workbuddy/v5/node_modules node tests/shop6.cjs [android/app/src/main/assets/www/index.html]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
  const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:1164,height:777},reducedMotion:'reduce'});
    page.setDefaultTimeout(5000);
    await page.goto(url);
    const stats=await page.evaluate(()=>{
      const root=document.createElement('div');
      root.style.cssText='width:720px;height:530px';
      root.className='quest-scene shop';
      document.body.replaceChildren(root);
      let checked=0,maxSteps=0;
      for(let tier=0;tier<4;tier++)for(let variant=0;variant<12;variant++){
        let wins=0;
        const api=Harbor.shop(root,{tier,variant,win:()=>wins++,say(){},sound(){}});
        const click=k=>root.querySelector('[data-sh="'+k+'"]').click();
        const original=root.innerHTML;
        api.hint();root.querySelector('.shop-tip').click();
        api.undo();
        if(root.innerHTML!==original)throw Error('Undo failed for '+tier);
        // Start again from an arbitrary legal but possibly incorrect placement.
        const tryBad=()=>[['put0','put0','put0'],['who1','cut0','cut1','cut2','cut3','cut4'],['pick1'],['in0','in0']][tier].forEach(click);
        tryBad();
        api.reset();
        if(root.innerHTML!==original)throw Error('Reset failed for '+tier);
        tryBad();
        let steps=0;
        while(!wins&&steps<20){
          api.hint();
          const actions=root.querySelectorAll('button.shop-tip');
          if(actions.length!==1)throw Error('Bad hint');
          actions[0].click();steps++;
        }
        if(wins!==1||!root.querySelector('.shop6-done'))throw Error('No win for '+tier+' / '+variant);
        api.undo();api.hint();api.reset();
        if(wins!==1)throw Error('Double settlement');
        checked++;maxSteps=Math.max(maxSteps,steps);
      }
      window.counter=Harbor.shop(root,{tier:3,variant:0,win(){},say(){},sound(){}});
      return {checked,maxSteps};
    });
    const drag=async selector=>{
      const cdp=await page.context().newCDPSession(page);
      const center=r=>({x:r.x+r.width/2,y:r.y+r.height/2});
      const a=center(await page.locator('[data-sh="in0"]').boundingBox());
      const b=center(await page.locator(selector).boundingBox());
      const event=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      await event('touchStart',[a]);
      await event('touchMove',[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}]);
      await event('touchMove',[b]);
      await event('touchEnd',[]);
      await cdp.detach();
    };
    const total=()=>page.locator('.sh6-tray b').innerText();
    await drag('.sh6-receipt');assert.equal(await total(),'已找 0 元');
    await drag('.sh6-tray');assert.equal(await total(),'已找 5 元');
    await page.locator('[data-sh="out0"]').click();assert.equal(await total(),'已找 0 元');
    for(const tier of [0,1,2,3]){
      await page.evaluate(tier=>{
        window.counter=Harbor.shop(document.querySelector('.quest-scene'),{tier,variant:tier,win(){},say(){},sound(){}});
      },tier);
      for(let n=0;n<16&&!await page.locator('.shop6-done').count();n++){
        await page.evaluate(()=>counter.hint());
        await page.locator('.shop-tip').tap();
      }
      assert.equal(await page.locator('.shop6-done').count(),1);
    }
    console.log('PASS shop6',stats,'touch and drag');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

