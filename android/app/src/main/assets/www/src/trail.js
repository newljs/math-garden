// Forest trail: plan an optimal simple path through all the acorns.
(() => {
  'use strict';
  const sequence = n => Array.from({length:n}, (_,i) => i);

  // Reverse BFS on (cell, uncollected treasure mask) gives a lower bound.
  // The final search discards repeated cells, including the player's prefix.
  function solveBoard(cols, rows, start, home, acorns, rocks) {
    const count = cols * rows;
    const all = (1 << acorns.length) - 1;
    const bits = new Uint8Array(count);
    acorns.forEach((id,i) => bits[id] = 1 << i);
    const neighbors = sequence(count).map(id =>
      [id-cols, id+cols, id-1, id+1].filter(next => next >= 0 && next < count &&
        Math.abs(next % cols - id % cols) <= 1 && !rocks.includes(next)));
    const dist = new Int16Array(count * (all+1)).fill(-1);
    dist[home] = 0;
    const queue = [home];
    for (let i=0; i<queue.length; i++) {
      const key = queue[i], at = key % count, mask = Math.floor(key/count);
      const before = mask | bits[at];
      for (const prev of neighbors[at]) {
        if (prev === home || (bits[prev] & before)) continue;
        const next = before*count + prev;
        if (dist[next] !== -1) continue;
        dist[next] = dist[key]+1;
        queue.push(next);
      }
    }
    const budget = dist[all*count+start];
    function complete(prefix) {
      const path = prefix.slice();
      function visit(mask) {
        const pos = path[path.length-1];
        const remaining = budget - path.length + 1;
        if (dist[mask*count + pos] !== remaining) return false;
        if (pos === home) return !mask;
        if (remaining <= 0) return false;
        for (const next of neighbors[pos]) {
          if (path.includes(next)) continue;
          path.push(next);
          if (visit(mask & ~bits[next])) return true;
          path.pop();
        }
        return false;
      }
      return visit(prefix.reduce((mask,id) => mask & ~bits[id], all)) ? path : null;
    }
    return {cols, rows, start, home, rocks, acorns, neighbors, budget, complete};
  }

  function generate(chapter,stage,seed) {
    let state = (seed ^ (chapter+7)*38779 ^ (stage+3)*74779) >>> 0;
    function rand(limit) {
      state = (Math.imul(1664525,state) + 1013904223) >>> 0;
      return Math.floor(state/4294967296 * limit);
    }
    const tier = chapter === 9 ? stage : chapter <= 2 ? 0 : chapter <= 5 ? 1 : 2;
    const cols = 5+tier, rows = tier ? 5 : 4;
    const min = [7,10,13][tier]+stage;
    for (let attempt=0; attempt<100; attempt++) {
      const start = rand(rows)*cols, home = rand(rows)*cols+cols-1;
      const pool = sequence(rows*cols).filter(id => id !== start && id !== home);
      const take = () => pool.splice(rand(pool.length),1)[0];
      const acorns = Array.from({length:2+tier},take);
      const rocks = Array.from({length:3+tier*2},take);
      const board = solveBoard(cols,rows,start,home,acorns,rocks);
      if (board.budget < min || board.budget > min+3 || board.neighbors[start].length < 2) continue;
      const route = board.complete([start]);
      if (!route) continue;
      const turns = route.filter((id,n) => n >= 2 && id-route[n-1] !== route[n-1]-route[n-2]).length;
      if (turns >= 3+tier) return board;
    }
    // Fixed verified puzzles bound generation time even for unlucky seeds.
    return [
      () => solveBoard(5,4, 10,9, [1,18], [4,7,15]),
      () => solveBoard(6,5, 12,17, [1,20,10], [3,8,16,24,29]),
      () => solveBoard(7,5, 14,20, [1,30,4,26], [3,9,12,18,22,28,34]),
    ][tier]();
  }

  const art = name => window.GardenArt.svg(name);
  const icon = name => '<i>'+window.gIcon(name)+'</i>';
  const undo = '<i><svg viewBox="0 0 64 64" fill="#fff5c9" stroke="#65351d" stroke-linejoin="round" stroke-width="4"><path d="M5 26 27 6v12Q59 16 58 54Q52 35 27 36v12Z"/></svg></i>';
  function mount(root,{chapter, stage, seed, onWin, onMiss, sound=()=>{}}) {
    const board = generate(chapter,stage,seed);
    const {cols,rows,start,home,acorns,rocks,neighbors,budget} = board;
    const ids = sequence(cols*rows);
    let route = [start], phase = 'plan', hint = -1;
    const cells = ids.map(id => {
      const kind = id===home?'house':acorns.includes(id)?'acorn':rocks.includes(id)?'plum':'';
      const label = ({house:'小屋', acorn:'橡果', plum:'小怪'})[kind] || (id===start?'起点':'草地');
      return '<button type="button" data-cell="'+id+'" class="tg-cell tg-'+(kind || 'grass')+
        '" aria-label="第'+(Math.floor(id/cols)+1)+'行第'+(id%cols+1)+'列，'+label+'">'+
        (kind?'<span class="tg-art">'+art(kind)+'</span>':'')+'<b></b></button>';
    });
    root.innerHTML = '<div class="trail-game" style="--tg-cols:'+cols+';--tg-rows:'+rows+'">'+
      '<div class="tg-field"><div class="tg-grid">'+cells.join('')+
        '<svg class="tg-ink" viewBox="0 0 '+cols*100+' '+rows*100+'" preserveAspectRatio="none" aria-hidden="true">'+
        '<polyline fill="none" stroke="#a8672a" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>'+
        '<polyline fill="none" stroke="#ffdb6e" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/></svg>'+
        '<div class="tg-player">'+art('bud')+'</div></div></div>'+
      '<div class="tg-sign"><div class="tg-title">'+icon('map')+'林间寻路</div>'+
        '<div class="tg-stats"><div>'+icon('bolt')+'剩余 <b class="tg-left"></b> 步</div>'+
        '<div><i>'+art('acorn')+'</i>橡果 <b class="tg-got"></b></div></div>'+
        '<div class="tg-rule">每步上下左右走一格，<br>避开小怪，不走重复格。</div>'+
        '<div class="tg-note" role="status"></div>'+
        '<div class="tg-tools">'+
          '<button type="button" data-plan="hint">'+icon('bulb')+'提示</button>'+
          '<button type="button" data-plan="undo">'+undo+'撤销</button>'+
          '<button type="button" data-plan="clear">'+icon('reset')+'重排</button>'+
        '</div><button type="button" class="tg-go" data-plan="go"></button></div></div>';
    const game = root.firstElementChild;
    const get = s => game.querySelector(s);
    const tiles = [...game.querySelectorAll('.tg-cell')];
    const player = get('.tg-player'), note = get('.tg-note'), go = get('.tg-go');
    const current = () => route[route.length-1];
    const picked = () => acorns.filter(id => route.includes(id)).length;
    const stepsLeft = () => budget-route.length+1;
    const canMove = () => stepsLeft()>0 && current()!==home && neighbors[current()].some(id=>!route.includes(id));
    const solved = () => current()===home && picked()===acorns.length;
    function reason() {
      if (current()===home) return '到家太早，还有橡果没拿。';
      if (!stepsLeft()) return '步数用完了，还没到家。';
      return '前面没有能走的格子。';
    }
    function paint(message='') {
      const can = canMove(), won = phase==='won', busy = phase==='moving';
      const at = current();
      const xy = id => [id%cols,Math.floor(id/cols)];
      const points = route.map(id=>xy(id).map(n=>n*100+50).join(',')).join(' ');
      game.querySelectorAll('polyline').forEach(p=>p.setAttribute('points',points));
      player.style.left = ((at%cols+.5)/cols*100)+'%';
      player.style.top = ((Math.floor(at/cols)+.5)/rows*100)+'%';
      player.hidden = won;
      tiles.forEach((tile,id) => {
        const step = route.indexOf(id);
        const next = can && neighbors[at].includes(id) && step<0;
        tile.classList.toggle('tg-walked',step>=0);
        tile.classList.toggle('tg-next',next && !busy);
        tile.classList.toggle('tg-hint',hint===id);
        tile.classList.toggle('tg-here',at===id && !won);
        tile.disabled = phase!=='plan';
        tile.querySelector('b').textContent = step===0?'起':step>0?step:'';
      });
      get('.tg-left').textContent = stepsLeft();
      get('.tg-got').textContent = picked()+' / '+acorns.length;
      get('.tg-tools').querySelectorAll('button').forEach(b=>{
        b.disabled = phase!=='plan' || (b.dataset.plan!=='hint' && route.length===1);
      });
      note.classList.toggle('tg-alert',!can&&!solved()&&!busy);
      note.classList.toggle('tg-success',solved());
      note.textContent = message || (solved() ? '路线规划好了，点出发吧！' :
        !can ? reason()+'可以撤销再试。' : picked()===acorns.length ? '宝物到手！现在回小屋吧。' :
        route.length===1 ? '点芽芽旁的亮格规划路线。' : '点走过的格子可以退回那里。');
      go.disabled = busy || (!won && can);
      go.innerHTML = won ? icon('check')+'继续冒险' : busy ? '出发啦！' : icon('sprout')+'出发';
    }

    function guide() {
      let prefix = route.slice(), answer = board.complete(prefix);
      while (!answer && prefix.length>1) {
        prefix.pop();
        answer = board.complete(prefix);
      }
      if (prefix.length < route.length) {
        hint = prefix[prefix.length-1];
        return '这条路走不通。点蓝框退回 '+(route.length-prefix.length)+' 步。';
      }
      if (solved()) return '已经收齐橡果，可以出发啦！';
      hint = answer[route.length];
      const delta = hint-current();
      const direction = delta===1?'右':delta===-1?'左':delta===cols?'下':'上';
      const goalIndex = answer.findIndex((id,i)=>i>=route.length && (acorns.includes(id)||id===home));
      const to = answer[goalIndex]===home ? '小屋' : '下一颗橡果';
      return '先向'+direction+'走，沿这条路走 '+(goalIndex-route.length+1)+' 步到'+to+'。';
    }

    async function depart() {
      if (canMove()) return;
      const planned = route.slice();
      phase = 'moving';
      const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 118;
      if (delay) {
        for (let i=1; i<=planned.length; i++) {
          if (root.firstElementChild !== game) return;
          route = planned.slice(0,i);
          if (acorns.includes(current())) sound('plant');
          paint('芽芽正在赶路……');
          await new Promise(resolve=>setTimeout(resolve,i===1?220:delay));
          // A campaign trail can stay mounted while an expedition owns the HUD.
          while(root.isConnected&&root.closest('[hidden]')){
            await new Promise(resolve=>setTimeout(resolve,350));
          }
          if(!root.isConnected)return;
        }
      }
      if (root.firstElementChild !== game) return;
      if (!solved()) {
        const why = reason();
        phase = 'plan';
        route = [start];
        sound('ouch');
        paint(why+'再规划一次吧！');
        onMiss();
        return;
      }
      phase = 'won';
      const lengths = [];
      let last = 0;
      route.forEach((id,i)=>{
        if (acorns.includes(id)||id===home) { lengths.push(i-last); last=i; }
      });
      sound('win');
      paint('按橡果分段，'+lengths.join(' + ')+' = '+budget+' 步。这是最短路线！');
    }

    root.onclick = e => {
      if (root.firstElementChild !== game) return;
      const b = e.target.closest('button');
      if (!b || b.disabled || !game.contains(b)) return;
      if (phase==='won' && b===go) { phase='done'; go.disabled=true; onWin(); return; }
      if (phase!=='plan') return;
      hint = -1;
      switch(b.dataset.plan) {
        case 'go': depart(); return;
        case 'undo': route.pop(); break;
        case 'clear': route=[start]; break;
        case 'hint': sound('tap'); paint(guide()); return;
        default: {
          const id = Number(b.dataset.cell);
          if (id===current()) return;
          if (route.includes(id)) route.splice(route.indexOf(id)+1);
          else if (rocks.includes(id)) { paint('小怪守着这格，绕开它吧！'); return; }
          else if (!canMove()) { paint('先撤销一步，或点重排重新规划。'); return; }
          else if (!neighbors[current()].includes(id)) { paint('只能走到相邻亮格，不能斜走哦。'); return; }
          else route.push(id);
          sound(acorns.includes(id)?'plant':'tap');
          paint();
          return;
        }
      }
      sound('tap');
      paint();
    };
    paint();
  }

  window.GardenTrail = { mount };
})();
