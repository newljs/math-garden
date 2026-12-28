// All forms are derived from the existing growth counters, including old saves.
(() => {
  'use strict';

  const traits = {
    bud:      {title:'双生叶',   lv2:'复制一张卡',           lv3:'复制一张卡，护盾 +1'},
    berry:    {title:'瞄准镜',   lv2:'提示先算哪一路',       lv3:'显示一路完整解法'},
    mushroom: {title:'反转术',   lv2:'复制一张卡，加减或乘除互换', lv3:'复制并反转，护盾 +1'},
    sun:      {title:'阳光合成', lv2:'随机得一张合成卡',     lv3:'自选一张合成卡'},
    cactus:   {title:'铁拳护盾', lv2:'获得一面护盾',         lv3:'获得两面护盾'}
  };
  const plants = Object.keys(traits);
  const experience = (record, name) => Math.max(0, Math.floor(record.growth?.[name]) || 0);
  function rank(record, name) {
    const xp = experience(record, name);
    return xp >= 12 ? 3 : xp >= 4 ? 2 : 1;
  }
  function leader(record) {
    const unlocked = name => rank(record, name) >= 2;
    return plants.includes(record.captain) && unlocked(record.captain)
      ? record.captain : plants.find(unlocked) || '';
  }

  // Accessories share the 120 × 120 frame and stroke style of GardenArt.
  const ink = '#502639', gold = '#ffc83b', pearl = '#fffce4', aqua = '#5ff3f2';
  const path = (d,fill,stroke = ink,width = 3) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d,color,width = 2.4) => path(d,'none',color,width);
  const paint = (d,color) => path(d,color,'none',0);
  const dot = (x,y,r,fill,stroke = 'none',width = 0) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const at = (x,y,angle,size,content) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">${content}</g>`;
  const mirror = shape => shape + `<g transform="translate(120 0) scale(-1 1)">${shape}</g>`;
  const sparkle = (x,y,r,color = pearl) =>
    at(x,y,0,r/10,paint('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10Z',color));
  const gem = (x,y,r,hue = aqua) =>
    dot(x,y,r,gold,ink,2.2) + dot(x,y,r*.64,hue,ink,1.6) + dot(x-r*.18,y-r*.24,r*.23,pearl);
  const flower = (x,y,r) => at(x,y,0,r,
    path('M0 -8 C6 -18 15 -9 9 -3 C21 -2 14 12 6 7 C8 18 -7 18 -6 7 C-15 12 -20 -2 -9 -3 C-15 -10 -5 -17 0 -8Z','#ff829e') +
    paint('M0 -7L3 -2L8 -1L4 2L5 7L0 4L-5 7L-4 2L-8 -1L-3 -2Z','#ffe5ba') +
    dot(0,0,4.7,gold,ink,1.9) + dot(-1,-1.5,1.7,pearl));

  // Keep the original faces and poses. Return layers behind and in front of each sprite.
  const forms = {
    bud(awake) {
      const wings = mirror(
        path('M30 73Q3 66 4 31Q29 34 34 57Q31 46 16 49Q24 51 30 73Z','#8aeccc','#225549') +
        line('M10 40Q14 52 27 61',pearl,3.3) + sparkle(14,31,7));
      const scarf = path('M30 82Q54 94 85 81L80 94Q54 105 33 93Z','#36d2c4','#1b524d') +
        line('M39 89Q53 95 73 89','#b4fff3') + gem(59,94,7.5,'#fd6690');
      return [awake ? wings : '', scarf + flower(56,25,1) +
        (awake ? flower(35,24,.72) + flower(77,23,.76) + sparkle(101,43,12) + sparkle(110,30,6,gold) : '')];
    },
    berry(awake) {
      const feather = path('M22 35Q2 25 7 4L18 9L16 14L23 12Q29 23 22 35Z','#24ced7') +
        line('M12 12L22 31',pearl);
      const cap = path('M18 33Q23 5 57 4Q78 3 92 16L82 17L85 23Q54 22 32 37Z','#168471','#163e37') +
        paint('M27 21Q43 3 77 12Q48 12 27 21Z','#62d58b') +
        path('M23 31Q55 17 89 22Q76 34 34 38Z',gold,ink,2.6) +
        line('M39 29L71 24',pearl);
      const lens = dot(72,55,14,'#8ffcff47',ink,6) + dot(72,55,14,'none',gold,3.2) +
        line('M63 52Q64 47 70 46',pearl,2.8) + line('M86 55L91 53',ink,3.4);
      const arrow = path('M98 59L117 65L105 79L104 71L98 70Z',aqua) +
        line('M104 65L111 66',pearl,2);
      return ['', (awake ? cap + arrow + sparkle(99,26,10,gold) + sparkle(109,18,6) : '') +
        feather + gem(23,31,8.2,'#ff4768') + lens];
    },
    mushroom(awake) {
      const cape = path('M37 65Q20 60 6 91L19 90L10 104Q32 108 50 91M67 78L91 75Q90 91 110 99L91 102L96 109Q70 107 67 91','#6b3ec1','#302040') +
        sparkle(95,95,6);
      const moon = path('M37 15A14 14 0 1 0 49 34Q29 37 37 15Z',gold,'#46204d',2.4) +
        line('M29 23Q26 28 29 33',pearl) + sparkle(44,24,7);
      const brim = path('M8 51Q57 32 101 40L102 50Q51 45 11 62Z','#45228a','#302040') +
        line('M13 55Q52 40 98 45',gold,2.8) + gem(61,46,9);
      const orbit = line('M87 61C66 71 77 83 102 74Q119 68 117 58Q115 55 109 56','#432049',6) +
        line('M87 61C66 71 77 83 102 74Q119 68 117 58Q115 55 109 56',gold,3) +
        sparkle(108,75,8) + sparkle(94,29,13,pearl) + sparkle(105,20,7,aqua) + sparkle(79,15,8,gold);
      return [awake ? cape : '', moon + brim + (awake ? orbit : '')];
    },
    sun(awake) {
      const wings = path('M74 89Q77 53 115 51Q114 67 104 72L114 71Q113 82 88 92Z',pearl,'#7b4226') +
        line('M91 76L104 63','#efac36',3.4);
      const tiara = path('M29 15L44 21L53 5L62 21L78 14L71 31Q56 26 37 32Z',gold,'#773922') +
        line('M36 22L44 26M65 25L71 21',pearl) + gem(54,25,8,'#ff666b');
      const wand = path('M99 42L105 53L115 60L104 61L99 54L92 61L84 58Z','#ff5353') +
        gem(99,39,8,'#ff6964') + sparkle(95,33,6);
      const rays = Array.from({length:11},(_,i) => at(49,48,i*360/11,1,
        paint('M-6 -36L0 -42L6 -36L0 -31Z','#fa722d') + dot(0,-38,1.8,pearl))).join('');
      return [awake ? wings : '', (awake ? rays + sparkle(103,11,8) + sparkle(13,87,8,gold) : '') + tiara + wand];
    },
    cactus(awake) {
      const cape = mirror(path('M38 56Q33 79 6 101L25 99L22 109Q41 110 58 99Z','#e74449') +
        line('M19 96L28 90','#ffbf55'));
      const shield = (x,y,angle) => at(x,y,angle,1,
        path('M-12 -7L0 -12L12 -7Q13 8 0 14Q-13 8 -12 -7Z',gold) +
        path('M-7 -4L0 -7L7 -4Q8 5 0 9Q-8 5 -7 -4Z','#277ecc','#253e60',1.8) +
        paint('M-6 -3L0 -6V7Q-6 4 -6 -3Z','#74eafa') + sparkle(0,0,5));
      const helmet = path('M25 37Q26 10 59 11Q89 10 93 37L61 47Z','#3077b9','#243659') +
        path('M49 15L60 4L71 15L60 44Z',gold) +
        path('M22 28L59 39L96 27L93 39L60 50L25 39Z',gold) +
        mirror(path('M31 36Q8 33 5 9L20 20L18 12Q29 16 34 29Z',pearl,'#253454')) +
        gem(60,37,10,'#f64d4f') + sparkle(51,30,6);
      const belt = path('M32 86Q57 95 85 86L82 96Q61 105 35 96Z','#224a73') + gem(59,95,8);
      return [awake ? cape : '', (awake ? helmet : '') + belt + shield(17,70,-16) + shield(101,58,15)];
    }
  };

  function art(record,name) {
    const sprite = window.GardenArt.svg(name);
    const level = rank(record,name);
    if (level === 1 || !plants.includes(name)) return sprite;
    const [back,front] = forms[name](level === 3);
    return sprite.replace('</defs>', '</defs>' + back).replace('</svg>', front + '</svg>');
  }

  const icon = name => '<i>' + window.gIcon(name) + '</i>';
  // Keep the action and its bonus on separate lines on narrow cards.
  const effect = text => '<span>' + text.replace('，', '，<wbr>') + '</span>';
  function album(record) {
    const current = leader(record);
    const count = plants.filter(name => rank(record,name) > 1).length;
    function panel(name) {
      const label = window.GardenMath.names[name], skill = traits[name];
      const level = rank(record,name), xp = Math.min(experience(record,name),12);
      const goal = level === 1 ? 4 : 12;
      const active = name === current, locked = level === 1;
      const button = active ? '带队中' : locked ? '进化后带队' : '选为领队';
      return `<article class="evo-plant evo-${name}${active?' evo-active':''}" aria-label="${label}">
        <div class="evo-scene">
          <b>Lv.${level} ${['','幼苗','进化','觉醒'][level]}</b>
          <span>${art(record,name)}</span>${active ? icon('crown') : ''}
        </div>
        <div class="evo-data">
          <h3>${label}<small>${skill.title}</small></h3>
          <div class="evo-xp"><span role="progressbar" aria-label="${label}经验" aria-valuenow="${xp}" aria-valuemin="0" aria-valuemax="${goal}"><b style="width:${100*xp/goal}%"></b></span>${level===3?'已满级':xp+' / '+goal}</div>
          <p class="${level===2?'evo-now':''}">${icon('star')}${effect(skill.lv2)}</p>
          <p class="${level===3?'evo-now':''}">${icon('crown')}${effect(skill.lv3)}</p>
        </div>
        <button type="button" data-action="captain" data-kind="${name}" aria-pressed="${active}" aria-label="${label}，${button}" ${active||locked?'disabled':''}>${button}</button>
      </article>`;
    }
    return `<div class="evo-intro">
        <span>${icon('sprout')}守住一波，每张上阵卡加 1 点经验</span>
        <span>${icon('star')}4 点进化，可当领队</span>
        <span>${icon('crown')}12 点觉醒，领队技升级</span>
      </div>
      <div class="evo-grid">${plants.map(panel).join('')}</div>
      <div class="evo-notes">
        <b>${icon('shield')}${count===5?'全队已进化，每关开局多一面护盾！':'已进化 '+count+' / 5，全队进化后每关开局多一面护盾'}</b>
        <span>选一位领队。每波布阵可用一次领队技，原有技能照常使用。</span>
        <span>没有双卡可以合成时，太阳花会送你一面护盾。</span>
      </div>
      <div class="actions"><button class="primary" data-action="close">知道啦</button></div>`;
  }
  window.GardenEvolution = {rank, leader, traits, art, album};
})();
