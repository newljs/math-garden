// Tiny painted game icons. No global SVG IDs or styles, even on repeated buttons.
(() => {
  'use strict';

  const ink = '#542b20';
  const path = (d, fill, stroke = 'none', w = 0) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const shape = (d, color, w = 4) => path(d, color, ink, w);
  const line = (d, color, w) => path(d, 'none', color, w);
  const dot = (x, y, r, color, border = 0) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${ink}" stroke-width="${border}"/>`;
  const stripe = (d, width, top, bottom, light, offset = 2.5) =>
    line(d, ink, width + 7) + line(d, bottom, width) +
    `<g transform="translate(0 -${offset})">${line(d, top, width - 2)}</g>` +
    `<g transform="translate(0 -${offset + 1.6})">${line(d, light, 2)}</g>`;

  const horn =
    shape('M9 20h8L32 8Q38 4 38 12V52Q38 60 32 56L17 44H9Q4 44 4 39V25Q4 20 9 20Z', '#ffb637') +
    path('M7 34Q21 37 35 24V54L18 42H9Q6 42 6 39Z', '#ed7a26') +
    line('M10 26h7l14-11', '#fff6af', 4) +
    line('M18 22V42', '#ae4f21', 3);

  const sword =
    shape('M19 38 41 10 58 6 54 23 26 45Z', '#e6fdff', 3.5) +
    path('M23 41 55 9 52.4 22 26.5 42.5Z', '#83c7ee') +
    line('M28 33 45 15', '#fff', 2.5) +
    line('M10 54 22 42', ink, 12) +
    line('M10 54 22 42', '#ab5439', 5) +
    line('M13 34 30 51', ink, 11) +
    line('M13 34 30 51', '#ffba28', 5) +
    line('M13 33 22 42', '#fff29a', 2) +
    dot(21.5, 42.5, 5, '#ff8d23', 2.8) +
    dot(9, 55, 4.8, '#ffd343', 3);

  const icons = {
    balloon:
      line('M29 46Q39 51 32 59',ink,3)+
      shape('M25 48L30 38L36 48Z','#fa7c35',3)+
      shape('M30 43C14 41 3 16 18 8S54 10 47 28Q41 43 30 43Z','#ff695d')+
      path('M15 26Q30 38 46 21Q42 37 31 41Q21 40 15 26Z','#df3941')+
      line('M20 17Q21 13 27 12','#fff2bc',4)+
      line('M45 44L30 29',ink,7)+line('M45 44L30 29','#fff4c5',2.5)+
      shape('M41 40L43 30L56 42V49L60 55L50 54L40 45Z','#7fe7d4',3),
    tent:
      shape('M6 52L24 12L44 15L60 50L38 55Z','#ff9644')+
      shape('M5 52L24 12L39 55Z','#ffe265')+
      shape('M17 52L24 32L31 54Z','#9c562b',3)+
      line('M24 12L28 5M24 12L21 5M4 55L8 49M39 56L36 49',ink,4)+
      line('M31 18L41 20L44 26','#fff4a2',3)+
      shape('M44 38L41 30L49 31L52 39Z','#75d8ce',2.5),
    helm:
      shape('M26 18Q31 1 48 4L45 8Q59 7 60 23Q47 15 35 26Z','#f96343')+
      shape('M11 37C6 8 50 5 52 31L54 48L38 54L29 59L11 49Z','#80bfe4')+
      path('M39 18Q52 22 50 40L36 50Z','#568bca')+
      line('M18 28Q20 21 30 20','#fffede',4)+
      shape('M5 33L41 31L35 54L26 60L8 51Z','#ffe275',3.5)+
      line('M14 40L16 48M23 39L24 51M32 38L31 47',ink,3.5)+dot(44,36,4,'#ffb834',2.5),
    compass:
      dot(32,9,6,'#ffd960',3.5)+dot(32,35,26,'#ffbe35',4)+dot(32,35,20,'#fff4c9',2.7)+
      shape('M17 49L26 29L46 20L38 41Z','#57cec2',3)+shape('M26 29L46 20L38 41Z','#fb5446',3)+dot(32,35,3,'#fff',2),
    passport:
      shape('M10 9L48 5L54 10V54L13 60Q6 59 6 54V15Q6 10 10 9Z','#ffcf70',3.5)+
      shape('M9 11L51 6Q56 5 56 11V52L15 57Q9 58 9 52Z','#159e99',3.5)+
      line('M15 13V54','#73f6d7',2.5)+
      dot(36,29,13,'#ffd450',2.6)+shape('M27 37L33 25L45 21L39 33Z','#fff6c3',2.5)+
      line('M27 48L46 46','#fff7bb',3),
    cards:
      shape('M5 17L30 6Q34 5 36 10L50 43L21 56Z','#69ddcf')+
      line('M11 20L28 13M13 26L21 23','#e7fffe',3)+
      shape('M23 10Q24 6 29 7L56 13Q61 14 60 19L52 55Q51 60 46 59L19 53Q14 52 15 47Z','#f58840')+
      shape('M28 13L54 19L47 52L21 46Z','#ffefab',2.7)+
      shape('M40 19L42 28L51 31L42 35L41 44L35 37L26 39L31 31L28 23L36 26Z','#ffd13b',2.8)+
      line('M29 10L48 14','#fffed0',2),
    grove:
      shape('M6 47L20 25H13L26 5L40 26H33L47 47Z','#77db75')+
      shape('M26 47L38 27H32L44 9L56 27H51L61 47Z','#229e79')+
      shape('M4 56Q23 38 44 46Q57 47 61 56Z','#a6e954')+
      shape('M33 57Q13 40 30 29Q42 25 41 37L32 46L47 58Z','#ffe17f',3)+
      dot(16,15,5,'#ffe862',2.7)+dot(51,37,4,'#fffbd7',2.2),
    tower:
      line('M30 8V28',ink,5) +
      shape('M31 6Q40 1 53 8L48 12L52 17Q42 12 31 17Z','#ff6155',3.4) +
      shape('M17 30H46L51 55H12Z','#ffe699') +
      path('M37 31L41 54H48L44 31Z','#e99b46') +
      line('M17 42H22M43 41H46M39 49H46M20 36H27','#d88c3e',2.6) +
      shape('M10 21H19V26H26V21H37V26H44V21H53V30L47 35H16L10 30Z','#71e5e9') +
      path('M13 30H50L46 33H17Z','#319dc4') +
      shape('M25 56V46A6 6 0 0 1 37 46V56Z','#994723',3.4) +
      shape('M8 58L12 53H51L55 58Z','#ffbc44',3.5),
    knight:
      shape('M14 48Q13 36 28 29L23 26L11 32L5 25L17 13L23 12L21 4L34 9Q53 9 55 28L52 48Z','#60d1db') +
      path('M16 46Q17 37 31 30L27 23L12 29L8 25L19 15L25 14L24 7L34 12Q48 20 38 33Q33 41 37 46Z','#fff6c2') +
      line('M39 16Q49 21 47 32','#ddfffc',3) +
      dot(23,19,2.7,ink) + dot(12,25,1.7,ink) +
      shape('M10 56L16 46H49L55 56Q56 59 52 59H13Q9 59 10 56Z','#ffb13c') +
      line('M18 51H42','#fff7a1',3.3),
    map:
      shape('M4 14 22 5 41 12 57 5Q60 4 60 8V49L42 59 22 52 7 59Q4 60 4 56Z', '#ffe9a0') +
      path('M22 7 41 14V56L22 50Z', '#f8c773') +
      path('M6 48 22 42 41 49 58 41V48L42 57 22 50 6 57Z', '#e59948') +
      line('M22 8V50M41 14V56', '#bf6b35', 2) +
      path('M7 26V16L20 9V17L15 19 13 24Z M43 48 47 42 54 40 57 34V47L43 54Z', '#8bc74d') +
      line('M12 41 15 36M21 32 25 34M31 36 35 34M39 29 41 26', '#864024', 3.8) +
      line('M42 17 53 28M53 17 42 28', ink, 7) +
      line('M42 17 53 28M53 17 42 28', '#ff5544', 3.5),
    heart:
      shape('M32 58C25 55 4 39 4 22C4 6 22 0 32 15C42 0 60 6 60 22C60 39 39 55 32 58Z', '#ff5451', 4.5) +
      path('M7 26C14 40 32 48 44 36Q55 27 57 17C62 33 39 52 32 55Q13 44 7 26Z', '#d42637') +
      line('M12 21Q14 13 22 15', '#fff7ce', 5) +
      dot(12.8, 28, 2, '#ffdbb9') + dot(47, 14, 2.5, '#ffb198'),
    star:
      shape('M28 7Q32 1 36 7L43 21 57 23Q64 24 59 30L48 41 50 55Q51 62 44 59L32 52 19 59Q13 62 14 55L16 41 5 30Q0 24 7 23L21 21Z', '#ffda32', 4.2) +
      path('M6 26Q22 37 42 30L59 26 46 40 48 58 32 49 16 58 18 40Z', '#ffac19') +
      path('M16 57 32 40 48 57 32 49Z', '#f48219') +
      line('M13 28 24 26 31 12', '#fff9b1', 4) + dot(36, 19, 2, '#fff191'),
    sound: horn +
      line('M45 23Q52 32 45 41M53 15Q67 32 53 49', ink, 6.5) +
      line('M45 23Q52 32 45 41M53 15Q67 32 53 49', '#fff7c6', 2.4),
    mute: horn +
      line('M46 24 59 40M59 24 46 40', ink, 8) +
      line('M46 24 59 40M59 24 46 40', '#ff6347', 3.5),
    help:
      stripe('M15 21C16 5 49 4 49 21C49 32 32 30 32 39', 12, '#fff4ae', '#eda135', '#fff') +
      dot(32, 54, 7, '#ffba3f', 4) + dot(32, 52, 4.5, '#fff4ae') + dot(31, 51, 2, '#fff'),
    bulb:
      line('M32 4V7M8 12 12 16M56 12 52 16M4 30H8M60 30H56', ink, 6) +
      line('M32 4V7M8 12 12 16M56 12 52 16M4 30H8M60 30H56', '#ffdd42', 2.5) +
      shape('M23 47C23 41 14 40 14 29C14 6 50 6 50 29C50 40 41 41 41 47V50H23Z', '#ffda34') +
      path('M17 32C24 41 44 37 47 24C50 36 40 39 39 46H25Q25 42 21 39Z', '#ffa326') +
      line('M29 45 26 31 32 35 38 31 35 45', '#cd6123', 2.8) +
      line('M21 28Q21 22 28 20', '#ffffdc', 4) +
      shape('M22 47H42L41 55 36 60H28L23 55Z', '#9fbcda') +
      line('M25 54 39 52', '#4c658a', 3),
    reset:
      shape('M17 15C34 -2 61 11 60 33C60 56 31 69 13 51Q9 47 14 43L17 40Q20 38 23 41C34 52 48 43 47 32Q45 16 26 23L33 30Q36 34 30 34H8Q4 34 4 30V9Q4 4 9 7Z', '#fff1a2') +
      path('M6 27H28L32 32H7ZM14 47Q32 58 47 45Q58 37 56 23C66 51 32 70 14 47Z', '#ffad37') +
      line('M23 15Q35 8 46 16', '#fff', 3),
    bolt:
      shape('M28 5Q29 3 32 3H49Q53 3 51 7L37 25H53Q57 25 54 30L21 60Q16 63 18 57L25 37H10Q6 37 9 32Z', '#ffe340', 4.5) +
      path('M48 6 32 28H53L21 57 36 33H14L30 29Z', '#ffac1d') +
      line('M18 28 33 9H40', '#ffffbf', 4),
    swords: `<g transform="translate(64 0) scale(-1 1)">${sword}</g>` + sword,
    shield:
      shape('M32 3Q43 11 57 12C59 39 51 53 32 61C13 53 5 39 7 12Q21 11 32 3Z', '#ffbb34') +
      shape('M32 12Q43 18 50 18C50 36 46 45 32 53C18 45 14 36 14 18Q21 18 32 12Z', '#4bbcff', 3.5) +
      path('M32 14Q43 20 48 20Q48 42 32 51Z', '#2573db') +
      line('M19 30 19 22 28 19', '#d9ffff', 3.5) +
      line('M11 15 24 11', '#fff2a2', 2.6),
    flag:
      shape('M12 12Q24 1 38 10Q48 14 59 8V36Q46 43 35 38Q23 31 12 40Z', '#ff5846') +
      path('M14 27Q24 20 36 27Q47 33 57 24V35Q46 41 36 36Q24 29 14 36Z', '#d12938') +
      line('M19 15Q25 11 33 15', '#ffb39a', 3.5) +
      line('M10 10V57', ink, 11) + line('M10 10V57', '#f5ad4d', 4.3) +
      dot(10, 9, 6, '#ffdd4b', 3.5),
    book:
      shape('M4 14H60V54Q44 51 32 59Q20 51 4 54Z', '#439ef0') +
      shape('M8 8Q19 4 32 13Q45 4 56 8V46Q42 43 32 51Q22 43 8 46Z', '#fff9dc', 3.6) +
      path('M10 37Q21 34 32 41Q43 32 54 32V44Q42 41 32 49Q21 41 10 44Z', '#f6d78b') +
      line('M32 14V48', '#b5753b', 3) +
      line('M14 18Q20 17 25 20M14 26Q20 25 25 28M39 20Q44 17 50 18M39 28Q44 25 50 26', '#b5753b', 3),
    crown:
      shape('M6 19 20 30 32 10 44 30 58 19 52 52H12Z', '#ffdd35') +
      path('M11 33 21 40 33 34 43 40 55 32 51 49H14Z', '#ff9e16') +
      shape('M11 45H53Q56 45 55 50L54 55H10L9 50Q8 45 11 45Z', '#ffbd21', 3.6) +
      line('M14 49H42', '#fff89e', 2.5) +
      dot(7, 19, 4.7, '#ffcd28', 3.4) + dot(57, 19, 4.7, '#ffcd28', 3.4) +
      dot(32, 9, 5.6, '#ffdd34', 3.4) + shape('M32 25 39 34 32 42 25 34Z', '#ff4a43', 2.5),
    close:
      line('M14 14 50 50M50 14 14 50', ink, 21) +
      line('M14 14 50 50M50 14 14 50', '#f08132', 13) +
      line('M14 12 50 48M50 12 14 48', '#fff2bf', 11) +
      line('M12 11 17 16M43 16 48 11', '#fff', 3),
    check:
      stripe('M11 33 25 48 53 16', 13, '#98ee42', '#43ae39', '#ecffa4'),
    sprout:
      line('M32 56Q32 36 44 24', ink, 9) + line('M32 56Q32 36 44 24', '#78bf37', 3.5) +
      shape('M33 36Q28 7 60 6Q62 37 33 36Z', '#a9e936') +
      path('M35 34Q54 24 57 12Q56 34 35 34Z', '#55b535') +
      line('M39 22Q41 16 48 15', '#e9ffae', 3.4) +
      shape('M32 45Q4 49 4 19Q32 16 32 45Z', '#90d735') +
      path('M6 23Q12 38 30 42Q10 46 6 23Z', '#46a83b') +
      line('M13 25Q19 25 22 30', '#ecffa5', 3.2),
    target:
      dot(29, 35, 26, '#ff6350', 4) +
      dot(29, 35, 18.5, '#fff3bf') + dot(29, 35, 11, '#ff533d') + dot(29, 35, 4.5, '#fff7cf') +
      line('M29 35 52 12', ink, 7) + line('M29 35 52 12', '#ffe193', 2.5) +
      shape('M44 20V11L52 3 53 11 61 12 53 20Z', '#48cef0', 3.5),
    drop:
      shape('M32 5C24 18 11 29 11 41C11 54 20 60 32 60C44 60 53 54 53 41C53 29 40 18 32 5Z', '#4fc3f7', 4.5) +
      path('M17 42C22 52 39 54 48 43C46 53 39 57 32 57C23 57 18 51 17 42Z', '#2395d6') +
      line('M20 36Q18 42 20 47', '#ffffff', 4.5) +
      dot(39, 46, 2.4, '#d4f6ff'),
    mirror:
      shape('M32 32C23 9 5 13 7 29C8 40 22 42 32 37Z', '#ff8fb5', 4) +
      shape('M32 32C41 9 59 13 57 29C56 40 42 42 32 37Z', '#ff8fb5', 4) +
      shape('M31 36C23 25 13 26 14 33C15 39 24 40 31 38Z', '#ffd15c', 3) +
      shape('M33 36C41 25 51 26 50 33C49 39 40 40 33 38Z', '#ffd15c', 3) +
      line('M32 21V50', ink, 5) + dot(32, 19, 3.4, ink) +
      line('M31 18Q26 10 22 12M33 18Q38 10 42 12', ink, 3.4),
    lantern:
      line('M22 18Q22 6 32 6Q42 6 42 18', ink, 5) +
      shape('M17 18H47L44 26H20Z', '#ffb43a', 4) +
      shape('M14 27H50Q53 27 53 31V46Q53 51 48 51H16Q11 51 11 46V31Q11 27 14 27Z', '#ffe36a', 4.4) +
      shape('M32 31Q39 39 32 47Q25 39 32 31Z', '#ff8a2a', 3) +
      dot(32, 40, 3.2, '#fff7bf') +
      shape('M19 51H45L42 59H22Z', '#ffb43a', 4) +
      line('M18 33Q18 30 22 30', '#ffffff', 3.4),
  };

  window.gIcon = name =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">${Object.hasOwn(icons, name) ? icons[name] : ''}</svg>`;
})();
