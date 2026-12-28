// The expedition map is a view of the saved route. Painting it never rolls new encounters.
(() => {
  'use strict';
  const icon = name => '<i>' + gIcon(name) + '</i>';
  const art = item => item.kind === 'chest' || item.key === 'purse'
    ? GardenChests.art('#d85143', item.key === 'purse') : GardenArt.svg(item.art);

  // A sprout on a red-striped sail makes the same ship recognizable at dock and at sea.
  function emblem() {
    return `<svg viewBox="0 0 120 120" aria-hidden="true" stroke="#572f1b" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">
      <path fill="#b06c35" d="M50 84V10a4 4 0 0 1 8 0v74Z"/>
      <path fill="#83d632" d="M54 7q20 7 35-1l-5 9 9 4q-20 10-39 3Z"/>
      <path d="m58 11 16 1" stroke="#e2ff80" stroke-width="2.5"/>
      <path fill="#fff9dc" d="M45 24Q8 46 9 77q11-6 36-6Z"/>
      <path fill="#fb8a33" stroke="none" d="M42 32Q15 50 13 72l11-3q-2-20 18-37"/>
      <path fill="#ffefd0" d="M56 23Q69 50 54 74q32-8 55-2Q96 33 56 23Z"/>
      <path fill="#fffef4" stroke="none" d="M61 27q11 23-1 43 15-5 32-5-4-23-31-38Z"/>
      <path fill="#f95635" stroke="none" d="M62 27Q85 36 92 68l14 2Q92 36 62 27Z"/>
      <path fill="#91d931" stroke-width="2.4" d="M78 56q-15 0-13-12 9 1 12 9-1-11 9-13 4 13-8 16Z"/>
      <path d="m78 55-3 6" stroke-width="2.4"/>
      <path fill="#d77733" d="M12 82q53 7 96-7-8 25-31 31H35Q19 99 12 82Z"/>
      <path fill="#ffb12b" d="M12 77q50 6 96-8 8-1 4 8Q56 95 12 85q-7-6 0-8Z"/>
      <path d="M16 80q32 4 59-1M92 76l13-3" stroke="#fff3a4" stroke-width="2.5" fill="none"/>
      <g fill="#fff098" stroke-width="3"><circle cx="39" cy="95" r="4"/><circle cx="59" cy="95" r="4"/><circle cx="79" cy="92" r="4"/></g>
      <path fill="#68def9" stroke="#1e6689" stroke-width="3.6" d="M6 99q10 6 20-1 14 13 30 2 17 9 29-3 13 5 29-8-5 23-49 25-41 3-59-15Z"/>
      <path fill="none" d="M21 102q14 12 35 3 17 6 30-4 8 2 17-2" stroke="#fffdfa" stroke-width="3.5"/>
    </svg>`;
  }

  function island(kind) {
    const [lawn, shade] = kind === 'boss' ? ['#eac6ff', '#ae6ee0'] :
      kind === 'elite' ? ['#ffd162', '#ed8b43'] : ['#b7ed57', '#76b638'];
    return `<svg class="atlas-land" viewBox="0 0 152 64" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
      <ellipse cx="76" cy="40" rx="74" ry="22" fill="#1a96b5" opacity=".54"/>
      <ellipse cx="76" cy="37" rx="71" ry="21" fill="#b4fff3" stroke="#ecffef" stroke-width="3"/>
      <path d="M14 22h124l-5 16q-3 7-19 9-6 7-25 5Q62 57 47 50q-27-2-29-14Z" fill="#c8783e" stroke="#703f24" stroke-width="3.5"/>
      <path d="m27 31 5 10m21-7 1 12m17-11v14m32-15-3 13m17-16-2 10" stroke="#f7b057" stroke-width="7"/>
      <path d="M13 19Q19 5 53 6q14-8 39-3 26-1 35 8 17 1 13 15-5 8-16 8-13 12-43 8-26 4-41-4Q8 34 13 19Z" fill="${shade}" stroke="#683e20" stroke-width="3.5"/>
      <ellipse cx="75" cy="19" rx="58" ry="15" fill="${lawn}"/>
      <path d="M23 19q6-6 18-7m72 16 9-4" fill="none" stroke="#fffdab" stroke-width="4"/>
      <g stroke="#45762d" stroke-width="2.8" fill="#82d537">
        <path d="M29 26Q14 29 13 15q9-2 14 7-7-10 1-18 8 4 4 16 5-8 11-5-2 11-14 11Z"/>
        <path d="M125 21q-13-1-14-12 8-1 13 7 2-12 12-10 0 11-11 15Z"/>
      </g>
      <g fill="#fffc94" stroke="#995125" stroke-width="1.8"><circle cx="33" cy="24" r="3.5"/><circle cx="123" cy="20" r="3"/></g>
    </svg>`;
  }

  // Shared coordinates keep the dashed paths attached to the islands in both orientations.
  function chart(run) {
    const {route, step, picks} = run;
    const start = [60, 150];
    const point = (s, i) => s < 0 ? start : route[s].length === 1 ? [890,150] : [196 + 226 * s, i ? 223 : 73];
    const last = point(step - 1, picks[step - 1]);
    const boatX = step ? last[0] + (route[step].length === 1 ? 88 : 111) : start[0];
    const boat = [boatX, start[1]];
    const path = (from, to, style) => {
      const [x,y] = from, [u,v] = to, middle = (x + u) / 2;
      return `<path class="${style}" d="M${x} ${y} C${middle} ${y} ${middle} ${v} ${u} ${v}"/>`;
    };
    let paths = step ? path(last, boat, 'sailed') : '', stops = '';
    route.forEach((fork, s) => {
      fork.forEach((node, i) => {
        const here = point(s,i), current = s === step, taken = s < step && picks[s] === i;
        if (taken) paths += path(point(s - 1,picks[s - 1]), here, 'sailed');
        if (current) paths += path(boat, here, 'ahead');
        if (s > step) route[s-1].forEach((_, j) => { paths += path(point(s-1,j), here, 'later'); });
        const state = current ? 'active' : s > step ? 'later' : taken ? 'done' : 'passed';
        const label = {battle:'布阵', puzzle:'谜案', rest:'休整', nursery:'苗圃', chest:'宝箱', elite:'精英', boss:'首领'}[node.kind];
        const tag = current ? 'button' : 'span';
        const action = current ? `data-action="sail" data-index="${i}" aria-label="前往${node.title}"` : '';
        stops += `<${tag} class="atlas-islet ${state} ${node.kind}" ${action} style="left:${here[0]/10}%; top:${here[1]/3}%">
          ${island(node.kind)}<span class="atlas-figure">${art(node)}</span>
          <span class="atlas-name">${taken ? icon('check') : ''}${label}</span>
        </${tag}>`;
      });
    });
    return `<div class="atlas-sea">
      <svg aria-hidden="true" viewBox="0 0 1000 300" preserveAspectRatio="none" fill="none" stroke-linecap="round">
        <g stroke="#fff" stroke-opacity=".46" stroke-width="4">
          <path d="M-8 47q14 8 28 0 14 8 28 0m259-8q11 7 22 0 11 7 22 0m198 121q11 7 22 0 11 7 22 0m-553 99q11 8 22 0 11 8 22 0m675-219q12 7 24 0 12 7 24 0m-89 211q15 7 30 0 15 7 30 0m-410 23q11 7 22 0 11 7 22 0m600-134q10 7 20 0 10 7 20 0"/>
          <path d="M17 61h12m273 175h11m-6-89h19M534 62h24m404 90h21M830 247h15M975 8h18M544 246h17M57 277h15"/>
        </g>
        <g stroke="#edfefa" stroke-width="4" opacity=".6">
          <path d="M47 4v20M37 14h20M248 160v13m-6-6h12M507 221v14m-7-7h14M728 81v12m-6-6h12M892 254v20m-10-10h20"/>
          <circle cx="292" cy="235" r="4"/><circle cx="583" cy="40" r="5"/><circle cx="32" cy="219" r="4"/>
        </g>
        <g transform="translate(951 51)" stroke="#157996" opacity=".50" stroke-width="2.8">
          <circle r="29"/><circle r="24"/><path d="M0-39 7-7 39 0 7 7 0 39-7 7-39 0-7-7Z" fill="#feffd6"/><circle r="5" fill="#157996"/>
        </g>
        <g class="atlas-tracks">${paths}</g>
      </svg>
      ${stops}
      <span class="atlas-ship" style="left:${boatX/10}%; top:50%">${emblem()}</span>
    </div>`;
  }

  function heading(run) {
    const stat = (img, value, name) => `<span aria-label="${name} ${value}">${img}${value}</span>`;
    return `<div class="atlas-log">
      <strong>第 ${run.island} 岛</strong><b>${GardenMath.chapters[run.ch].grade}</b>
      ${stat(icon('heart'), run.hearts, '爱心')}
      ${stat(icon('shield'), run.shields, '护盾')}
      ${stat(GardenCamp.coin(), run.coins, '本次远征金币')}
    </div>`;
  }

  function perks(boons) {
    if (!boons.length) return '';
    return `<details class="atlas-perks">
      <summary><b>已获强化 × ${boons.length}</b><span>${boons.map(b=>b.title).join(' · ')}</span></summary>
      ${boons.map(b => `<div><i>${art(b)}</i><strong>${b.title}</strong><span>${b.desc}</span></div>`).join('')}
    </details>`;
  }

  function route(run, best) {
    const options = run.route[run.step];
    const gold = node => node.gold ? `<span class="atlas-bounty">${GardenCamp.coin()}+${node.gold * (run.double ? 2 : 1)}</span>` : '';
    return `${heading(run)}
      ${chart(run)}
      <div class="atlas-sign"><strong>第 ${run.step + 1} / ${run.route.length} 站</strong>${options.length === 1 ? '准备迎战岛屿首领' : '选择下一站'}${run.double ? '<b>双倍赏金</b>' : ''}</div>
      <div class="atlas-options">${options.map((node, i) => `
        <button class="atlas-choice ${node.kind}" data-action="sail" data-index="${i}">
          <i>${art(node)}</i><span><strong>${node.title}</strong>${gold(node)}<small>${node.desc}</small></span><b aria-hidden="true">›</b>
        </button>`).join('')}
      </div>
      ${perks(run.boons)}
      <div class="atlas-actions">
        ${run.clears?'<button data-action="retire">结束远征</button>':'<span>选路线后自动存档</span>'}
        <span>已过 ${run.clears} 站　最佳 ${best} 站</span>
        <button class="secondary" data-action="camp">${icon('map')}回营地</button>
      </div>`;
  }

  function pick(run, choices) {
    return `${heading(run)}
      <p class="sub">任选一项强化或补给，本次远征有效。</p>
      <div class="atlas-gifts">${choices.map((item, i) => `
        <button class="atlas-blessing" data-action="boon" data-index="${i}">
          <span class="atlas-aura"><i>${art(item)}</i></span>
          <strong>${item.title}</strong><small>${item.desc}</small>
        </button>`).join('')}
      </div>
      ${perks(run.boons)}`;
  }
  window.GardenAtlas = {emblem, route, pick};
})();
