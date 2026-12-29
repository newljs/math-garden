'use strict';
// Use real controls for all 59 stages, including the three two-part encounters and the three-part finale.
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
  const route=await p.evaluate(()=>GardenQuest.route.flatMap((island,c)=>island.map((q,s)=>({
    c,s,title:q.title,cat:q.category,steps:(q.steps||[q]).map(p=>[p.kind,p.tier])
  }))));
  const counts={};
  for(const [i,q] of route.entries()){
    counts[q.cat]=(counts[q.cat]||0)+1;
    if(i)assert.notEqual(route[i-1].cat,q.cat);
  }
  assert.deepEqual(counts,{'经典守园':6,'机关解谜':5,'探索寻宝':4,'模拟经营':4,'建造拼搭':4,'运输救援':4,'综合首领':3,
    '植物塔防':3,'植物战棋':3,'物理弹射':3,'卡牌对战':5,'迷雾冒险':5,'种子射击':3,'荒岛生存':3,'勇者冒险':3,'探险试炼':1});
  assert.equal(new Set(route.map(q=>q.title)).size,59);
  assert.deepEqual(route.filter(q=>q.s===3&&q.c<9).map(q=>q.steps[0]),
    Array.from({length:9},(_,i)=>[['tower','chess','sling'][i%3],Math.floor(i/3)]));
  assert.deepEqual(route.filter(q=>q.s===5).map(q=>q.steps[0]),
    Array.from({length:9},(_,i)=>[['shoot','survive','rpg'][i%3],Math.floor(i/3)]));
  assert.deepEqual(route.at(-1).steps,[['shoot',3],['survive',3],['rpg',3]]);
  await act('resume');
  await tap('[data-q6=hint]');
  assert.match(await p.locator('.q6-aid').textContent(),/1 次/);
  await tap('.canal-tip');
  const state=await p.locator('.canal-bed').innerHTML();
  await act('home');await act('resume');
  assert.equal(await p.locator('.canal-bed').innerHTML(),state);
  await tap('[data-q6=undo]');await tap('[data-q6=reset]');await tap('[data-q6=reset]');
  const expedition=(await read()).expedition;
  for(const [n,q] of route.entries()){
    const {c,s}=q;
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
          for(let i=0;i<120;i++){
            if($('.q6-cleared')||$('#popup').open)return;
            if($('.r6-moving,.canal-done,.cg-sail,.s6-done,.shop6-done,.b6-done,.busy9,.du8-moving,.tower7-busy,.sl7-launch:disabled')){await wait(80);continue;}
            $('[data-q6=hint]').click();
            const tip=$('.canal-tip,.bc-tip,.cg-prompt,.r6-tip,.shop-tip,button.s6-hint,.b6-tip,.tower7-tip,.chess7-tip,.sling7-tip,.guide8,button.tip9');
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
    if(c===0)assert.equal(r.voyage.startShield,true);
    if(c===1&&s===0)assert.equal(r.voyage.startShield,false);
    if(q.cat==='卡牌对战'||q.cat==='迷雾冒险'){
      assert.equal(r.deck8.owned.length,7+c);
      assert.equal(r.deck8.runs[c],undefined);
      assert.equal(await p.locator('.prize8').count(),1);
    }
    if(s===5||c===9&&s===4){
      assert.equal(r.field9.runs[c],undefined);
      assert.equal(await p.locator('.p9-award').count(),1);
      assert.equal(r.deck8.owned.length,7+c);
    }
    const next=route[n+1];
    assert.deepEqual(r.last,next?[next.c,next.s]:[9,4]);
    assert.equal(await p.locator('[data-action=next]').count(),Number(!!next));
    console.log('PASS',n+1,q.title,r.stars[id]);
    if(next)await act('next');
  }
  await p.reload();await act('secret');
  await act('enter-secret');await p.locator('#playground .mini-root').waitFor();
  await act('home');
  // Completing all stops must not relock the secret. A fourth stop can
  // also be the third unique clear, without affecting the classic route.
  const full=await read();
  const load=async data=>{
    await p.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,data]);
    await p.reload();
  };
  await load({...full,last:[0,3]});
  assert.equal(await p.locator('.isle-stop').count(),6);
  assert.match(await p.locator('[data-action=resume]').textContent(),/1-4/);
  await act('secret');await act('enter-secret');
  await p.locator('#playground .mini-root').waitFor();
  await load({...full,last:[0,3],stars:{'0-0':3,'0-2':2,'0-3':1}});
  assert.equal(await p.locator('.q6-open').count(),1);
  await act('map');
  assert.equal(await p.locator('.mapinfo strong').textContent(),'6 / 177');
  assert.equal(await p.locator('.stageList button').count(),6);
  await act('route');
  assert.equal(await p.locator('.stageList button').count(),3);
  assert.deepEqual(await p.evaluate(()=>GardenQuest.next(0,2,true)),[1,0]);
  await act('close');
  await act('detect');await act('endless');await p.locator('.quiz .question').waitFor();
  await p.reload();
  await act('resume');
  await tap('[data-tower7-seed="1"]');await tap('[data-tower7-bed="0"]');
  await act('home');await act('resume');
  assert.equal(await p.locator('.tower7-grown').count(),1);
  await act('home');
  await act('map');await act('route');await act('grade',0);await act('level',0);
  await p.locator('#field .lane').first().waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS 59 stages, save compatibility, leader, secret, classic, errors=0');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
  try{await test(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
