'use strict';
// Run standalone, or pass the packaged page as an argument to exercise its exact scripts.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function check(browser){
  const page=await browser.newPage({viewport:{width:1164,height:777},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  const tap=selector=>page.locator(selector+':visible').first().tap();
  await tap('[data-action=map]');
  await tap('[data-action=grade][data-index="1"]');
  await tap('[data-action=level][data-index="5"]');
  const stock=()=>page.locator('.sv9-store b').allTextContents().then(v=>v.map(Number));
  const moves=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('orchard-defense-v1')).field9.runs[1].moves);
  const act=i=>tap('[data-sv9="'+i+'"]');
  const control=k=>tap('[data-q6="'+k+'"]');
  const first=await stock();
  assert.deepEqual(first,[1,1,2]);
  await act(4);
  assert.deepEqual(await moves(),[],'Cannot pay for the first night yet');
  await act(0);await act(1);
  assert.deepEqual(await stock(),[4,4,2]);
  await act(2);
  assert.deepEqual(await stock(),[4,4,2],'No third action');
  await act(4);
  assert.deepEqual(await stock(),[2,2,1]);
  assert.deepEqual(await moves(),[0,1,4]);
  await page.reload();await tap('[data-action=resume]');
  assert.deepEqual(await stock(),[2,2,1],'Stock carried across a reload');
  await control('undo');
  assert.deepEqual(await stock(),[4,4,2]);
  await control('reset');await control('reset');
  assert.deepEqual(await moves(),[]);
  assert.deepEqual(await stock(),first);
  await act(2);await act(2);await control('hint');
  await tap('.sv9-back.tip9');
  assert.deepEqual(await moves(),[2]);
  await control('hint');await tap('.sv9-back.tip9');
  assert.deepEqual(await stock(),first,'Advice can recover even after two bad gathers');

  // Use the real scene dimensions for every weather sequence, including the final relay.
  await page.evaluate(()=>{
    window.board=document.querySelector('.quest-scene');
    window.start=(tier,variant,moves=[])=>{
      window.saved=moves;window.wins=0;
      window.game=Harbor.survive(board,{tier,variant,say:t=>{window.note=t;},win(){wins++;},sound(){},
        art:k=>GardenEvolution.art({growth:{bud:15}},k),
        session:{moves,save(x){window.saved=x;}}});
    };
    window.choose=i=>board.querySelector('[data-sv9="'+i+'"]').click();
    window.assist=()=>{
      game.hint();
      const el=board.querySelector('button.tip9');
      if(!el)throw Error('Missing survival hint');
      game.hint();
      if(board.querySelectorAll('button.tip9').length!==1)throw Error('Inconsistent hints');
      el.click();
    };
  });
  await page.evaluate(()=>{start(2,0);choose(3);});
  assert.deepEqual(await stock(),[2,3,1],'Construction uses two bundles now');
  assert.equal(await page.locator('.sv9-store small').last().textContent(),'今夜用 2','Tent saves a bundle on this windy night');
  await page.evaluate(()=>{choose(2);choose(4);});
  assert.deepEqual(await stock(),[0,1,3]);
  await page.evaluate(()=>start(2,0,saved));
  assert.deepEqual(await stock(),[0,1,3],'Construction replay');
  assert.equal(await page.locator('.sv9-store small').last().textContent(),'今夜用 1');
  await page.evaluate(()=>start(0,0,[0,'bad',1,4]));
  assert.deepEqual(await stock(),[4,1,2],'Discard invalid replay suffix');

  let total=0;
  for(const [width,height] of [[1164,777],[390,844],[320,568],[844,390]]){
    await page.setViewportSize({width,height});
    const count=await page.evaluate(()=>{
      let cleared=0;
      const frame=board.getBoundingClientRect();
      const checkFit=()=>{
        for(const el of board.querySelectorAll('button,.sv9-store,.sv9-row strong')){
          const b=el.getBoundingClientRect();
          if(b.left<frame.left-1||b.right>frame.right+1||b.top<frame.top-1||b.bottom>frame.bottom+1||
             el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2)throw Error('Bad fit '+el.outerHTML.slice(0,80));
        }
      };
      for(let tier=0;tier<4;tier++)for(let v=0;v<(tier?4:3);v++){
        start(tier,v);
        const forecast=board.querySelectorAll('[data-sv9-look]');
        if(forecast.length!==[3,4,5,5][tier])throw Error('Missing days');
        forecast[1].click();
        if(!note.includes('第 2 天')||saved.length)throw Error('Forecast modified game');
        for(let n=0;n<19&&!wins;n++){
          checkFit();
          if(!board.querySelector('.sv9-moon.sv9-dim')&&tier===3&&saved.filter(k=>k===4).length===4){
            const fruit=Number(board.querySelector('.sv9-store b').textContent);
            if(fruit<4)throw Error('Not enough fruit for the rescue crew');
          }
          assist();
        }
        if(wins!==1||saved.filter(k=>k===4).length!==forecast.length-1)throw Error('Failed '+tier+' / '+v);
        if(tier>=2&&!saved.includes(3))throw Error('Missing tent');
        if(tier===3&&Number(board.querySelector('.sv9-store b').textContent)<2)throw Error('Missing rescue stock');
        cleared++;
      }
      return cleared;
    });
    total+=count;
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{start(0,0);choose(0);choose(1);choose(4);choose(4);game.undo();});
  assert.equal(await page.evaluate(()=>game.busy()&&board.classList.contains('busy9')),true);
  await page.waitForFunction(()=>!game.busy());
  assert.deepEqual(await stock(),[2,2,1],'Animated night settles exactly once');
  assert.deepEqual(errors,[]);
  console.log('PASS survival, '+total+' guided runs, replay, rescue, costs, weather, layout and animated night');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
