'use strict';
// Standalone Playwright test. Uses the game's actual scripts and CSS and never
// reads a private game state or hard-codes the hint planner's chosen positions.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

async function check(browser){
  const page=await browser.newPage({viewport:{width:1164,height:777},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  const src=pathToFileURL(path.resolve(__dirname,'../src')+path.sep).href;
  await page.goto(src+'tower7.js');
  await page.setContent('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1">'+
    ['layout','style','quest6','tower7'].map(s=>'<link rel="stylesheet" href="'+src+s+'.css">').join('')+
    '<div id="quest"><div class="quest-scene tower"></div></div>'+
    ['sprites','icons','evolution','tower7'].map(s=>'<script src="'+src+s+'.js"></script>').join('')+'</html>');
  await page.evaluate(()=>{
    window.board=document.querySelector('.quest-scene');
    window.start=(tier,variant)=>{
      window.wins=0;
      window.game=Harbor.tower(board,{tier,variant,win(){wins++;},say(){},sound(){},
        art:name=>GardenEvolution.art({growth:{mushroom:14,bud:6,berry:12}},name)});
    };
    window.snapshot=()=>({
      sun:+board.querySelector('.tower7-sun b').textContent,
      hearts:board.querySelectorAll('.tower7-hearts i:not(.tower7-lost)').length,
      hp:[...board.querySelectorAll('.tower7-enemy b')].map(b=>+b.textContent),
      count:board.querySelectorAll('.tower7-grown').length,
      status:board.querySelector('.tower7-status').textContent
    });
    window.go=()=>board.querySelector('[data-tower7-go]').click();
    window.assist=()=>{
      game.hint();
      const hints=board.querySelectorAll('button.tower7-tip');
      if(hints.length!==1)throw Error('Expected one hint, got '+hints.length);
      hints[0].click();
    };
  });
  const read=()=>page.evaluate(()=>snapshot());
  const tap=selector=>page.locator(selector).tap();
  const seed=k=>'[data-tower7-seed="'+k+'"]',bed=b=>'[data-tower7-bed="'+b+'"]';
  await page.evaluate(()=>start(0,0));
  const before=await read();
  assert.deepEqual([before.sun,before.hearts,before.hp],[6,2,[5]]);
  await tap(seed(1));await tap(bed(0));
  assert.equal((await read()).sun,0);
  assert.equal(await page.locator('.tower7-lit').count(),4);
  await tap(seed(0));await tap(bed(1));
  assert.equal((await read()).count,1,'Cannot overspend');
  await tap('[data-tower7-go]');
  const fired=await read();
  assert.deepEqual([fired.sun,fired.hp],[1,[2]]);
  await page.evaluate(()=>{game.undo();game.undo();});
  assert.deepEqual(await read(),before,'Undo restores the volley, then the plant');
  await page.evaluate(()=>{start(1,0);go();});
  await tap(seed(2));await tap(bed(0));await tap('[data-tower7-go]');
  assert.deepEqual((await read()).hp,[7,9,14],'Mushroom attacks both enemies, then the next one appears');
  const short=await page.evaluate(()=>{
    start(0,0);
    document.querySelector('[data-tower7-seed="0"]').click();
    document.querySelector('[data-tower7-bed="0"]').click();
    return document.querySelectorAll('.tower7-lit').length;
  });
  assert.equal(short,3);
  // All terrain and health variants repeat every six plays. Check loss,
  // undo, reset and win from every one, at desktop and portrait tablet sizes.
  const turns=[];
  for(let variant=0;variant<6;variant++){
    await page.setViewportSize(variant%2?{width:390,height:844}:{width:1164,height:777});
    for(let tier=0;tier<3;tier++){
      const result=await page.evaluate(([tier,variant])=>{
        start(tier,variant);
        const initial=snapshot(),frame=board.getBoundingClientRect();
        const visible=()=>[...board.querySelectorAll('button,.tower7-top>div,.tower7-enemy,.tower7-home')].every(el=>{
          const r=el.getBoundingClientRect();
          return r.left>=frame.left-1&&r.top>=frame.top-1&&r.right<=frame.right+1&&r.bottom<=frame.bottom+1;
        });
        if(!visible())throw Error('Outside initial board');
        let lossTurns=0;
        while(!board.querySelector('.tower7-defeat')&&lossTurns++<21)go();
        if(wins||snapshot().hearts!==0)throw Error('Passing every turn must lose');
        game.undo();
        if(wins||snapshot().hearts!==1)throw Error('Undo failed after defeat');
        game.reset();
        if(JSON.stringify(initial)!==JSON.stringify(snapshot()))throw Error('Reset failed');
        let steps=0;
        while(!wins&&steps++<50){
          assist();
          if(!visible())throw Error('Outside board after step '+steps);
        }
        game.hint();game.undo();game.reset();go();
        return {steps,wins,hearts:snapshot().hearts,lossTurns};
      },[tier,variant]);
      assert.equal(result.wins,1,'Single victory, tier '+tier+' variant '+variant);
      assert.ok(result.hearts>0);
      turns.push(result.steps);
    }
  }
  // Normal animation must reject repeat fire, hints and undo until it settles.
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{start(2,0);assist();assist();go();go();game.hint();game.undo();game.reset();});
  assert.equal(await page.evaluate(()=>game.busy()),true);
  await page.waitForFunction(()=>!game.busy());
  const round=await read();
  assert.match(round.status,/第 2 回合/);
  assert.equal(round.count,1);
  assert.deepEqual(round.hp,[5,10]);
  assert.deepEqual(errors,[]);
  console.log('PASS tower7: 18 maps, '+Math.max(...turns)+' max hint clicks, touch, layout, combat, loss, undo, reset, animation lock.');
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
