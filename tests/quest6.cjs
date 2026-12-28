'use strict';
// Use real controls for all 30 stages, including the three two-part encounters.
// Run with the same Playwright / Chrome installation as tests/ui.cjs.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const entry=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href;
const key='orchard-defense-v1';
async function test(browser){
  const p=await browser.newPage({viewport:{width:1164,height:777},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
  p.on('requestfailed',r=>errors.push(r.url()));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.setDefaultTimeout(12000);
  const btn=(act,n)=>'[data-action="'+act+'"]'+(n==null?'':'[data-index="'+n+'"]');
  const tap=sel=>p.locator(sel+':visible').first().tap();
  const act=(a,n)=>tap(btn(a,n));
  const read=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  await p.goto(entry);
  const old={last:[0,0],stars:{'0-0':3,'4-1':2},tries:{'0-0':4},growth:{berry:16,bud:3},captain:'berry',
    sound:false,bestSail:7,voyage:{coins:121,petXP:15,pet:'bud',owned:['house','bud','sun'],placed:[],startShield:true,mini:{fence:{clears:4,perfect:2}}}};
  await p.evaluate(([k,r])=>{r.expedition=GardenExpedition.create(2,91);localStorage.setItem(k,JSON.stringify(r));},[key,old]);
  await p.reload();
  const route=await p.evaluate(()=>GardenQuest.route.flat().map(q=>({title:q.title,cat:q.category,steps:(q.steps||[q]).map(p=>[p.kind,p.tier])})));
  const counts={};
  for(const [i,q] of route.entries()){
    counts[q.cat]=(counts[q.cat]||0)+1;
    if(i)assert.notEqual(route[i-1].cat,q.cat);
  }
  assert.deepEqual(counts,{'经典守园':6,'机关解谜':5,'探索寻宝':4,'模拟经营':4,'建造拼搭':4,'运输救援':4,'综合首领':3});
  assert.equal(new Set(route.map(q=>q.title)).size,30);
  await act('resume');
  await tap('[data-q6=hint]');
  assert.match(await p.locator('.q6-aid').textContent(),/1 次/);
  await tap('.canal-tip');
  const state=await p.locator('.canal-bed').innerHTML();
  await act('home');await act('resume');
  assert.equal(await p.locator('.canal-bed').innerHTML(),state);
  await tap('[data-q6=undo]');await tap('[data-q6=reset]');
  const expedition=(await read()).expedition;
  for(const [n,q] of route.entries()){
    const c=Math.floor(n/3),s=n%3;
    const oldSave=await read();
    for(const [part,[kind,tier]] of q.steps.entries()){
      if(kind==='battle'){
        const plan=await p.evaluate(([c,s,tier])=>{
          const w=tier===-1?GardenMath.strategyWave(c,s,0):GardenMath.makeWave(c,tier,2,0);
          return GardenMath.solve(w);
        },[c,s,tier]);
        assert.ok(plan);
        for(const [r,ids] of plan.entries())for(const id of ids){
          await tap('[data-card="'+id+'"]');
          await tap('[data-action=place][data-row="'+r+'"]');
        }
        await act('fire');
      }else{
        await p.locator('.quest-scene.'+kind).waitFor();
        const ok=await p.evaluate(()=>[...document.querySelectorAll('.quest-scene,.q6-info,.q6-controls')].every(x=>{
          const r=x.getBoundingClientRect();
          const fits=r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
          // Painted banks can bleed past a clipped scene. All interactions must fit.
          if(!fits)return false;
          if(!x.matches('.quest-scene'))return x.scrollHeight<=x.clientHeight+2;
          return [...x.querySelectorAll('button')].every(b=>{
            const box=b.getBoundingClientRect();
            return !box.width||(box.left>=r.left-1&&box.top>=r.top-1&&box.right<=r.right+1&&box.bottom<=r.bottom+1);
          });
        }));
        assert.ok(ok,'layout '+n+' '+kind);
        // Click exactly the suggested control, without accessing puzzle state.
        await p.evaluate(async kind=>{
          const $=s=>document.querySelector(s),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
          for(let i=0;i<70;i++){
            if($('.q6-cleared')||$('#popup').open)return;
            if($('.r6-moving,.canal-done,.cg-sail,.s6-done,.shop6-done,.b6-done')){await wait(80);continue;}
            $('[data-q6=hint]').click();
            const tip=$('.canal-tip,.bc-tip,.cg-prompt,.r6-tip,.shop-tip,button.s6-hint,.b6-tip');
            if(!tip){await wait(100);continue;}
            tip.click();
            if(kind==='cargo')$('.cg-goal .cg-label')?.click();
            await wait(15);
          }
          throw Error(kind+' did not finish: '+$('.q6-note')?.textContent);
        },kind);
        if(part+1<q.steps.length)await tap('.q6-next');
      }
    }
    await p.locator('#popup.result[open]').waitFor();
    const r=await read();
    const id=c+'-'+s;
    assert.equal(r.tries[id],(oldSave.tries[id]||0)+1);
    assert.ok(r.stars[id]>=Math.max(old.stars[id]||0,1));
    assert.ok(r.voyage.coins>oldSave.voyage.coins);
    assert.equal(r.voyage.petXP,oldSave.voyage.petXP+2);
    assert.ok(Object.keys(r.growth).some(k=>r.growth[k]>(oldSave.growth[k]||0)));
    assert.equal(r.captain,'berry');assert.deepEqual(r.expedition,expedition);
    assert.deepEqual(r.voyage.mini,old.voyage.mini);assert.equal(r.bestSail,7);
    if(n<3)assert.equal(r.voyage.startShield,true);
    if(n===3)assert.equal(r.voyage.startShield,false);
    assert.deepEqual(r.last,n<29?[Math.floor((n+1)/3),(n+1)%3]:[9,2]);
    console.log('PASS',n+1,q.title,r.stars[id]);
    if(n<29)await act('next');
  }
  await p.reload();await act('secret');
  await act('enter-secret');await p.locator('#playground .mini-root').waitFor();
  await act('home');await act('close');
  await act('map');await act('route');await act('grade',0);await act('level',0);
  await p.locator('#field .lane').first().waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS 30 stages, save compatibility, leader, secret, classic, errors=0');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
