// NODE_PATH=.workbuddy/v5/node_modules node tests/album8.cjs [android/app/src/main/assets/www/index.html]
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1164,height:777},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'..',process.argv[2]||'index.html')).href);
    // Use the game's actual card data, sprites, styles and save normalization.
    // Replace the host modal so all ten chapter links can be checked in sequence.
    await page.evaluate(()=>{
      const popup=document.querySelector('#popup');
      popup.className='deck8';
      popup.querySelector('#panel').innerHTML='<button class="dismiss woodbtn round">'+gIcon('close')+'</button>'+
        '<h2 id="popTitle"><i>'+gIcon('book')+'</i>我的卡组</h2><div id="deck8-body"></div>';
      if(!popup.open)popup.showModal();
      window.albumTest={record:{},visits:[],swaps:0,load(n=0){
        const deck=GardenCards.connect(this.record);
        for(let ch=0;ch<n;ch++)GardenCards.unlock(deck,ch);
        GardenAlbum.mount(document.querySelector('#deck8-body'),{
          cards:GardenCards.cards,owned:deck.owned,slots:deck.slots,
          art:id=>GardenEvolution.art(this.record,id),sound(){},
          swap:(slot,id)=>{this.swaps++;return GardenCards.swap(deck,slot,id);},
          go:ch=>this.visits.push(ch)
        });
      }};
      albumTest.load();
    });
    const card=id=>page.locator('[data-al8-id="'+id+'"]');
    const slot=n=>page.locator('[data-al8-slot="'+n+'"]');
    const checkDeck=async(expected)=>{
      assert.equal(await page.locator('.al8-playing .al8-card').count(),6);
      assert.equal(await page.locator('.al8-reserve .al8-card').count(),10);
      assert.equal(await page.locator('[data-al8-slot]').count(),3);
      assert.equal(await page.evaluate(()=>new Set([...document.querySelectorAll('.al8-card')].map(b=>b.dataset.al8Id)).size),16);
      assert.deepEqual(await page.evaluate(()=>albumTest.record.deck8.slots),expected);
      assert.deepEqual(await page.locator('[data-al8-slot]').evaluateAll(els=>els.map(el=>el.dataset.al8Id)),expected);
    };
    const initial=['arrow','thorns','bloom'];
    await checkDeck(initial);
    assert.equal(await page.locator('.al8-locked').count(),10);
    assert.match(await page.locator('.al8-total').textContent(),/6 \/ 16/);
    assert.equal(await page.evaluate(()=>new Set([...document.querySelectorAll('.al8-move')].map(b=>b.innerHTML)).size),16);
    await page.evaluate(()=>{
      for(const c of GardenCards.cards){
        document.querySelector('[data-al8-id="'+c.id+'"]').click();
        if(document.querySelector('.al8-info strong').textContent!==c.desc)throw Error(c.id+' description');
        if(c.chapter>=0){
          const link=document.querySelector('[data-al8-go]');
          if(!link.textContent.includes(c.source))throw Error(c.id+' source');
          link.click();
        }
      }
    });
    assert.deepEqual(await page.evaluate(()=>albumTest.visits),Array.from({length:10},(_,i)=>i));
    await slot(0).tap();
    await checkDeck(initial);
    await page.evaluate(()=>albumTest.load(1));
    await slot(1).tap();
    await card('flare').tap();
    assert.equal(await page.locator('.al8-target').count(),3);
    await page.locator('[data-al8-cancel]').tap();
    await card('flare').tap();
    await card('sprout').tap();
    assert.equal(await page.evaluate(()=>albumTest.swaps),0);
    await card('flare').tap();
    await slot(1).tap();
    await checkDeck(['arrow','flare','bloom']);
    await page.locator('[data-al8-undo]').tap();
    await checkDeck(initial);
    await card('flare').tap();
    await slot(2).tap();
    await page.evaluate(()=>{
      albumTest.record=JSON.parse(JSON.stringify(albumTest.record));
      albumTest.load();
    });
    await checkDeck(['arrow','thorns','flare']);

    for(const [width,height] of [[844,390],[667,375],[1164,777],[390,844],[320,568],[777,1164]]){
      await page.setViewportSize({width,height});
      for(const n of [0,10]){
        const overflow=await page.evaluate(n=>{
          albumTest.record={};
          albumTest.load(n);
          document.querySelector('[data-al8-id="mirror"]').click();
          const selector='#popup,#panel,.al8-card,.al8-effect,.al8-source,.al8-info';
          return [...document.querySelectorAll(selector)].filter(el=>
            el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1
          ).map(el=>el.className);
        },n);
        assert.deepEqual(overflow,[],width+'×'+height+' / '+n+' unlocked');
      }
    }
    assert.match(await page.locator('.al8-total').textContent(),/16 \/ 16/);
    assert.deepEqual(errors,[]);
    console.log('Album 8 passed: 16 cards, 10 links, swap/cancel/undo/reload, 6 screen sizes.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
