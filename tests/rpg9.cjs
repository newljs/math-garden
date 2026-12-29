'use strict';
// Run with Playwright. Supply the bundled index.html as argument to test an offline package.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const key='orchard-defense-v1';
async function test(browser){
  const p=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  p.setDefaultTimeout(6000);
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  const tap=sel=>p.locator(sel+':visible').first().tap();
  const act=(id,n)=>tap('[data-action="'+id+'"]'+(n==null?'':'[data-index="'+n+'"]'));
  const target=id=>tap('[data-r9-target="'+id+'"]');
  const perform=id=>tap('[data-r9-action="'+id+'"]');
  const control=id=>tap('[data-q6="'+id+'"]');
  const stats=()=>p.locator('.r9-stats b').allTextContents();
  const text=()=>p.locator('.r9-talk').textContent();
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href);
  await act('map');await act('grade',2);await act('level',5);
  await target('foe0');
  assert.match(await text(),/接受委托/);
  await perform('quest');
  await target('king');
  assert.match(await text(),/还差 2 颗水晶/);
  await target('spring');
  assert.match(await text(),/路被挡住/);
  await target('box');await perform('shield');
  assert.equal((await stats())[2],'防 3');
  await control('undo');
  await target('box');await perform('sword');
  await target('foe0');
  assert.match(await text(),/损失 \(4 − 1\) × 1 = 3/);
  await perform('foe0');
  assert.deepEqual(await stats(),['15 / 18','攻 8','防 1','1 / 2']);
  const checkpoint=(await read()).field9.runs[2];
  assert.deepEqual(checkpoint.moves,['quest','sword','foe0']);
  await p.reload();await act('resume');
  assert.deepEqual(await stats(),['15 / 18','攻 8','防 1','1 / 2']);
  await target('spring');await perform('spring');
  assert.equal((await stats())[0],'18 / 18');
  assert.equal(await p.locator('[data-r9-target=spring]').count(),0);
  await control('undo');await control('undo');
  assert.deepEqual(await stats(),['18 / 18','攻 7','防 1','0 / 2']);
  await control('reset');await control('reset');
  assert.deepEqual((await read()).field9.runs[2].moves,[]);
  assert.match(await text(),/接受委托/);
  await perform('quest');await target('box');await perform('sword');
  for(const id of ['foe0','foe1','spring']){
    await target(id);await perform(id);
  }
  await p.emulateMedia({reducedMotion:'no-preference'});
  await target('king');await perform('king');
  await p.locator('#popup.result[open]').waitFor();
  assert.equal((await read()).stars['2-5'],3);
  assert.equal((await read()).field9.runs[2],undefined);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.reload();
  console.log('PASS RPG quest, equipment, combat preview, leveling, one-use spring, undo, resume, reward');

  // Include mirrored replays and an intentionally losing sword choice on the last map.
  for(const [width,height] of [[1164,777],[390,844],[320,568],[844,390]]){
    await p.setViewportSize({width,height});
    const report=await p.evaluate(async()=>{
      const host=document.querySelector('#quest'),find=sel=>host.querySelector(sel);
      document.querySelector('#hub').hidden=true;
      document.querySelector('#game').dataset.view='quest';
      host.hidden=false;
      const report={wins:0,rewinds:0,issues:[]};
      for(const [c,s] of [[2,5],[5,5],[8,5],[9,4]])for(const variant of [0,1]){
        const mission=GardenQuest.create({growth:{}},c,s,variant);
        mission.part=mission.steps.length-1;
        const moves=c===9&&variant===1?['quest','foe1','sword']:['invalid'];
        const session={variant,moves,save(actions){if(actions)this.moves=actions;}};
        GardenQuest.mount(host,mission,{art:GardenArt.svg,sound(){},done(){},session});
        for(let i=0;i<35&&!find('.q6-cleared');i++){
          const ask=()=>find('[data-q6=hint]').click();
          ask();const tip=find('button.tip9');
          if(!tip)throw Error('Missing RPG hint at '+c+' after '+session.moves);
          ask();
          if(find('button.tip9').outerHTML!==tip.outerHTML)throw Error('Inconsistent hint at '+c);
          if(tip.dataset.r9Action==='back')report.rewinds++;
          for(const el of host.querySelectorAll('.r9 button,.q6-controls button,.r9-talk,.r9-stats,.q6-info')){
            const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
            if(!el.contains(document.elementFromPoint(x,y))||r.left<0||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1||
              (!el.matches('button')&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)))
                report.issues.push([c,i,el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
          }
          find('button.tip9').click();
          await new Promise(requestAnimationFrame);
        }
        if(find('.q6-cleared'))report.wins++;
      }
      return report;
    });
    assert.deepEqual(report.issues.slice(0,3),[],width+' layout');
    assert.equal(report.wins,8,width+' guided victories');
    assert.ok(report.rewinds>0,'wrong equipment must allow recovery');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 32 guided adventures including final trial, route reversal, rewind and phone layouts');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{await test(browser);}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
