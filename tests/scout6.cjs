'use strict';
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
async function check(browser){
  const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:720,height:530},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(6000);
  const base=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  await page.goto(base);
  await page.setContent('<html lang="zh-CN"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    ['layout','style','quest6','scout6'].map(s=>'<link rel="stylesheet" href="src/'+s+'.css">').join('')+
    '<div class="quest-scene scout" style="width:100vw;height:100vh"></div>'+
    ['sprites','icons','scout6'].map(s=>'<script src="src/'+s+'.js"></script>').join('')+'</html>');
  await page.evaluate(()=>{
    window.board=document.querySelector('.scout');
    window.start=(tier,variant)=>{
      window.wins=0;
      window.game=Harbor.scout(board,{tier,variant,win(){window.wins++;},say(){},sound(){}});
    };
    window.assist=()=>{
      game.hint();
      const marked=board.querySelectorAll('button.s6-hint:enabled');
      if(marked.length!==1)throw Error('Hint count '+marked.length+' on '+board.className);
      return marked[0];
    };
  });
  const snapshot=async tag=>{
    if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'scout-'+tag+'.jpg'),quality:90});
  };
  for(const tier of [0,1,2,3]){
    await page.evaluate(t=>window.start(t,t),tier);
    await snapshot(tier);
    await page.evaluate(()=>{window.assist().click();game.undo();window.assist().click();game.reset();});
    for(let n=0;n<11;n++){
      if(await page.evaluate(()=>window.wins))break;
      await page.evaluate(()=>{window.assist();});
      await page.locator('.s6-hint').tap();
      if(n===2)await snapshot(tier+'-mid');
    }
    assert.equal(await page.evaluate(()=>window.wins),1);
  }
  await page.setViewportSize({width:337,height:259});
  const checked=await page.evaluate(()=>{
    // Solve the rendered clues independently of the hints, which know the seed.
    const distance=(i,j,n)=>Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n));
    const permutations=a=>a.length?a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(p=>[x,...p])):[[]];
    function possibilities(t){
      const all=s=>Array.from(board.querySelectorAll(s));
      const clue=b=>b.textContent.trim();
      const integer=b=>Number(clue(b).match(/\d+/)[0]);
      if(t===0){
        for(let i=0;i<3;i++)all('.s6-letter')[i].click();
        const [roof,windows,odd]=all('.s6-letter').map(clue);
        return all('.s6-house').filter(b=>{
          const text=b.getAttribute('aria-label');
          return text.includes(roof[0]+'屋顶')&&text.includes(windows[0]+' 扇窗')&&integer(b)%2===Number(odd.includes('单'));
        }).length;
      }
      if(t===1){
        const rules=all('.s6-sign').map(clue);
        return permutations(all('.s6-person').map(clue)).filter(queue=>rules.every(text=>{
          const [a,b]=queue.filter(n=>text.includes(n)).sort((p,q)=>text.indexOf(p)-text.indexOf(q));
          const diff=queue.indexOf(b)-queue.indexOf(a);
          if(text.includes('第'))return queue.indexOf(a)+1===Number(text.match(/\d/)[0]);
          if(text.includes('隔'))return Math.abs(diff)===2;
          return text.includes('紧跟')?diff===-1:diff>0;
        })).length;
      }
      if(t===2){
        const steps=all('.s6-sequence span').map(clue);
        const tiles=all('.s6-tile'),values=tiles.map(integer);
        function paths(i,seen){
          if(seen.length===9)return 1;
          const op=steps[seen.length%3],n=Number(op.slice(1));
          const want=op[0]==='×'?values[i]*n:op[0]==='+'?values[i]+n:values[i]-n;
          return tiles.reduce((a,b,j)=>a+(!seen.includes(j)&&distance(i,j,5)===1&&values[j]===want?paths(j,[...seen,i]):0),0);
        }
        return paths(tiles.findIndex(b=>b.classList.contains('s6-current')),[]);
      }
      for(let i=0;i<3;i++)all('.s6-point')[i].click();
      return all('.s6-tile').filter((b,i)=>all('.s6-point').every(p=>distance(i,+p.dataset.scout,6)===integer(p))).length;
    }
    let attempts=0;
    for(let tier=0;tier<4;tier++)for(let v=0;v<24;v++){
      start(tier,v);
      if(possibilities(tier)!==1)throw Error('Expected one solution at '+tier+'/'+v);
      game.reset();
      const frame=board.getBoundingClientRect();
      for(const el of board.querySelectorAll('button')){
        const box=el.getBoundingClientRect();
        if(box.x<frame.x||box.y<frame.y||box.right>frame.right||box.bottom>frame.bottom)throw Error('Outside board: '+el.className);
      }
      const labels=()=>Array.from(board.querySelectorAll('button'),b=>b.getAttribute('aria-label')+b.disabled).join('|');
      const initial=labels();
      assist().click();game.undo();
      if(initial!==labels())throw Error('Undo failed');
      assist().click();game.reset();
      if(initial!==labels())throw Error('Reset failed');
      if(tier===1&&v%2===0){
        for(let j=0;j<4;j++)board.querySelector('button[data-scout="'+j+'"]').click();
        if(wins)throw Error('Starting order should be shuffled.');
      }
      for(let k=0;k<12&&!wins;k++)assist().click();
      if(wins!==1)throw Error('No solution at '+tier+'/'+v);
      attempts++;
    }
    return attempts;
  });
  assert.deepEqual(errors,[]);
  console.log('PASS scout6: 4 touch levels and '+checked+' small-screen boards with hints, undo and reset');
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
