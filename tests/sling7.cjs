// NODE_PATH=.workbuddy/v5/node_modules node tests/sling7.cjs [android/app/src/main/assets/www/index.html]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||process.env.CHROME_PATH});
  try{
    const url=pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href;
    const page=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    const result=await page.evaluate(async()=>{
      const board=document.createElement('div');
      document.body.append(board);
      const check=(value,label)=>{if(!value)throw Error(label);};
      let wins=0,bounces=0;
      for(let tier=0;tier<3;tier++)for(let v=0;v<4;v++){
        let settled=0;
        const api=Harbor.sling(board,{tier,variant:tier+v,win(){settled++;},say(){},sound(signal){if(signal==='plant')bounces++;}});
        const find=selector=>board.querySelector(selector);
        const visible=()=>board.querySelectorAll('.sl7-orb:not([style*="none"])').length;
        const shoot=async()=>{
          find('.sl7-launch').click();
          check(api.busy()&&find('.sl7-launch').disabled,'launch lock');
          await new Promise(requestAnimationFrame);
        };
        const initial=find('.sl7-aim path').getAttribute('d');
        await shoot();
        check(visible()===2&&!api.busy(),'initial miss');
        find('[data-sl="angle+"]').click();
        check(initial!==find('.sl7-aim path').getAttribute('d'),'angle adjustment');
        api.undo();
        check(initial===find('.sl7-aim path').getAttribute('d'),'undo adjustment');
        api.hint();api.hint();await shoot();
        check(visible()===1,'first hit');
        api.undo();
        check(visible()===2,'undo restores the bubble');
        api.reset();
        check(initial===find('.sl7-aim path').getAttribute('d'),'reset restores preview');
        for(let i=0;i<2;i++){
          api.hint();api.hint();
          check(find('.sl7-launch.sling7-tip')&&find('.sl7-lock'),'hint locks onto a bubble');
          await shoot();
          check(visible()===1-i,'exactly one bubble burst');
          if(!i)check(!find('.sl7-lock'),'second bubble needs another trajectory');
        }
        api.undo();api.reset();api.hint();api.hint();find('.sl7-launch').click();
        check(settled===1&&visible()===0,'single settlement');
        wins+=settled;
      }
      board.remove();
      return {wins,bounces};
    });
    assert.deepEqual(result,{wins:12,bounces:12});

    // Play through the real map with touch, including one drag and a three-star win.
    const tap=selector=>page.locator(selector).tap();
    const cdp=await page.context().newCDPSession(page);
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    for(let tier=0;tier<3;tier++){
      if(tier===2)await page.setViewportSize({width:390,height:844});
      const chapter=2+3*tier;
      await tap('.board-name');
      await tap('[data-action=grade][data-index="'+chapter+'"]');
      await tap('[data-action=level][data-index="3"]');
      const box=await page.locator('.sl7-field').boundingBox();
      assert.ok(box);
      const star=await page.locator('.sl7-orb svg').first().boundingBox();
      const seed=await page.locator('.sl7-seed svg').boundingBox();
      assert.ok(star.width<box.width*.08&&seed.width<box.width*.06,'nested sprites remain inside their bubbles and cannon');
      const point=(type,x,y)=>touch(type,box.x+box.width*x/800,box.y+box.height*y/475);
      await point('touchStart',90,385);
      await point('touchMove',320,155);
      await touch('touchEnd');
      assert.equal(await page.locator('.sl7-angle').innerText(),'45°');
      await tap('[data-q6=undo]');
      // A busy device can send a release at a different position from the
      // last move. Check that the final coordinates still set the launch.
      if(tier===0){
        await page.mouse.move(box.x+box.width*90/800,box.y+box.height*385/475);
        await page.mouse.down();
        await page.locator('.sl7-field').dispatchEvent('pointerup',{
          pointerId:1,isPrimary:true,clientX:box.x+box.width*369/800,clientY:box.y+box.height*190/475
        });
        await page.mouse.up();
        assert.equal(await page.locator('.sl7-angle').innerText(),'35°');
        assert.equal(await page.locator('.sl7-power').innerText(),'100');
        await tap('[data-q6=undo]');
      }
      const aim=async(angle,power)=>{
        for(const [key,goal] of [['angle',angle],['power',power]]){
          const delta=(goal-parseInt(await page.locator('.sl7-'+key).innerText(),10))/5;
          for(let i=0;i<Math.abs(delta);i++)await tap('[data-sl="'+key+(delta>0?'+':'-')+'"]');
        }
        assert.equal(await page.locator('.sl7-lock').count(),1);
        await tap('.sl7-launch');
      };
      const pairs=[[[15,100],[35,100]],[[35,100],[40,100]],[[15,60],[10,75]]][tier];
      await aim(...pairs[0]);
      await page.locator('.sl7-launch:enabled').waitFor();
      await aim(...pairs[1]);
      await page.locator('#popup[open] [data-action=next]').waitFor();
      assert.equal(await page.evaluate(c=>JSON.parse(localStorage.getItem('orchard-defense-v1')).stars[c+'-3'],chapter),3);
      await tap('[data-action="return-world"],[data-action="camp"]');
    }
    assert.deepEqual(errors,[]);
    console.log('Sling 7: 12 layouts solved; 3 touch stages cleared without hints, portrait and landscape.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
