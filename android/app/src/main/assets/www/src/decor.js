// Original garden objects. Paint-server ids are unique even when a scene
// and its miniature inventory icons are on screen at the same time.
(() => {
  'use strict';
  let serial = 0;
  function svg(name) {
    const uid='deco-'+(++serial)+'-';
    const paint=[];
    const chestnut='#5f3623', forest='#34522c';
    function gradient(a,b,c) {
      const id=uid+paint.length;
      paint.push('<linearGradient id="'+id+'" x1=".36" y1="0" x2=".55" y2="1"><stop stop-color="'+a+'"/><stop offset=".54" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>');
      return 'url(#'+id+')';
    }
    const leaf=gradient('#ecff78','#97d431','#52a539');
    const jade=gradient('#bbef4e','#65bb36','#24834b');
    const wood=gradient('#ffe79d','#e4a65c','#b36937');
    const brick=gradient('#ff9e55','#f85e39','#cb3933');
    const gold=gradient('#fff897','#ffca34','#ec7b19');
    const pink=gradient('#fff8fb','#ffb8da','#ff649d');
    const edge=(width,color)=>width?' stroke="'+color+'" stroke-width="'+width+'"':'';
    const p=(d,fill,width=3.6,color=chestnut)=>'<path d="'+d+'" fill="'+fill+'"'+edge(width,color)+'/>';
    const line=(d,color=chestnut,width=2.5)=>p(d,'none',width,color);
    const flat=(d,fill)=>p(d,fill,0);
    const oval=(x,y,a,b,fill,width=0,color=chestnut)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+fill+'"'+edge(width,color)+'/>';
    const dot=(x,y,r,fill,width=0)=>oval(x,y,r,r,fill,width);
    const group=(x,y,scale,rotate,body)=>'<g transform="translate('+x+' '+y+') rotate('+rotate+') scale('+scale+')">'+body+'</g>';
    const repeats=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
    const sparkle=(x,y,s)=>group(x,y,s,0,flat('M0-8Q1-1 6 0Q1 1 0 8Q-1 1 -6 0Q-1-1 0-8','#fffef6'));
    const glint=(d,width=2.8)=>line(d,'#fffbd7',width);
    const shadow=oval(75,122,68,12,'#37271320')+oval(75,122,58,9,'#44220922');
    const grass=p('M8 115Q10 102 39 104C69 94 143 97 142 115Q142 131 76 131Q10 131 8 115Z',leaf,3,forest)+
      flat('M10 115Q25 127 75 125Q125 126 140 115C139 135 12 134 10 115','#4e9a35');
    function tuft(x,y,s,r=0) {
      return group(x,y,s,r,p('M-11 1Q-14-10 -17-15Q-6-15 -2-8Q-1-17 6-21Q9-12 6-7Q11-13 19-12Q11-6 11 1Q0 5 -11 1Z',jade,2.8,forest)+
        flat('M-8 -2Q-10 -10 -13 -12L-5 -8 -1 -2ZM1 -4Q6 -16 4 -17L1 -12Z','#caf060'));
    }
    function petalLeaf(x,y,s,r) {
      return group(x,y,s,r,p('M0 0Q-13-17 1-31Q15-13 0 0Z',leaf,2.5,forest)+line('M0-2V-17','#419343',2));
    }
    function flower(x,y,s,color,turn=0) {
      return group(x,y,s,turn,
        repeats(5,i=>group(0,0,1,i*72,oval(0,-7,5.9,8,color,2.1)))+
        dot(0,0,5.8,gold,2.2)+dot(-1.6,-1.9,1.8,'#fffcd2')+oval(-1,-11,2.3,1.25,'#fffdec'));
    }
    function stone(x,y,s,r=0) {
      return group(x,y,s,r,p('M-14 2Q-13-8 -4-10Q9-14 15-2L16 2Q14 10 0 9Q-15 9 -14 2Z','#cec6af',2.7)+
        flat('M-12 4Q1 6 12-4Q19 7 4 7L-6 7Q-11 7-12 4Z','#9a948b')+glint('M-8-3Q-4-8 2-7',3));
    }
    function pond() {
      const water=gradient('#3e9ccb','#46dbe2','#adf8dd');
      const pad=(x,y,s,r)=>group(x,y,s,r,p('M-23 0C-23-16 24-16 24 1Q22 13 3 12L-1 3L-6 11Q-23 9-23 0Z',leaf,2.6,forest)+
        line('M-13-5L0 0 13-5M0-8V0L12 4','#509537',1.8)+glint('M-17-4Q-13-8-7-8',2.3));
      const lily=(x,y,s)=>group(x,y,s,0,
        p('M-6 -11 Q-10-23 0-35Q12-23 7-10Z',pink,2.9)+
        p('M-2 -5 Q-18-8-18-27Q-3-24 1-6Q6-24 19-27Q21-7 3-5Z',pink,2.8)+
        oval(0,-7,11,7,gold,2.8)+
        p('M-1 0Q-18 2-26-14Q-13-18-4-9Q-3-13 0-17Q4-13 5-9Q14-17 26-14Q19 2-1 0Z',pink,2.9)+
        glint('M-19-12L-12-11M13-11L19-12',2.3));
      return shadow+
        tuft(111,63,1.1,14)+tuft(40,49,1.42,-12)+tuft(73,53,1,-10)+
        line('M121 62Q119 39 131 24 M116 57Q115 32 109 16',forest,4.2)+
        group(132,23,1,23,oval(0,0,4.7,11,'#c17b36',2.5))+group(109,17,1,-11,oval(0,0,4.7,11,'#d48a37',2.5))+
        p('M7 86C7 55 47 39 80 45C122 43 147 64 144 87C147 113 114 130 74 130C32 130 5 112 7 86Z',jade,3.4,forest)+
        p('M13 86C14 58 49 48 78 50C117 48 139 69 138 85C139 108 110 121 76 121C43 122 13 111 13 86Z',water,3,'#496337')+
        line('M20 81Q25 62 52 58M27 101Q35 109 48 110M97 110Q118 106 121 98','#cffefe',3)+
        line('M25 89H37M91 96H101M85 57H96M117 83H125M80 102H84','#fffedc',2.6)+
        stone(31,54,.92,-25)+stone(51,45,.87,-12)+stone(65,47,.58,0)+
        stone(120,56,.86,22)+stone(135,69,.85,43)+
        pad(103,67,.9,20)+lily(102,66,.73)+
        pad(77,83,.63,-17)+pad(51,89,1.15,7)+lily(50,87,1.08)+
        pad(109,99,.7,-19)+
        stone(17,105,.9,40)+stone(34,116,.95,16)+stone(54,122,.73,4)+
        stone(109,119,.94,-15)+stone(132,107,.9,-30)+
        tuft(16,107,.81,-15)+tuft(126,120,.8,20)+tuft(81,127,.71,-12)+
        flower(123,111,.5,'#fffbe9')+flower(87,120,.45,'#fffbe9')+
        sparkle(85,63,.88)+sparkle(30,85,.68)+sparkle(73,107,1)+
        oval(64,18,11,4.5,'#d4fcff',1.9)+oval(86,15,10,4.3,'#b4f8ff',1.8)+
        line('M74 15L81 29','#553920',4)+dot(74,15,3.7,gold,1.9);
    }

    function wind() {
      const plaster=gradient('#fffbd4','#ffe390','#eba34d');
      const blade=line('M0 0V-48',chestnut,5)+
        p('M0-50L17-48 12-16 0-18Z','#fff9d3',3.1)+
        flat('M2-48L15-46 14-40 2-42Z','#ff9663')+
        line('M1-37L14-35M1-27L13-25','#d79755',2.2);
      const rotate=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? '' :
        '<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="17s" repeatCount="indefinite"/>';
      return shadow+grass+tuft(38,103,1.4)+tuft(116,110,1.22)+
        p('M50 51Q77 44 101 51L115 114Q78 127 36 114Z',plaster,3.9)+
        flat('M96 52L100 52 113 112Q104 117 93 116Q101 81 96 52Z','#cb7737')+
        flat('M49 62L102 62 104 72Q79 65 47 72Z','#d5843e')+
        p('M40 55Q52 23 75 12Q102 25 112 55L111 64Q72 58 38 64Z',brick,3.8)+
        p('M33 59Q65 52 116 59L114 67Q72 61 36 67Z',wood,3)+
        line('M54 48Q58 32 73 20M93 50Q91 36 81 24','#bb392a',2.6)+
        glint('M47 50Q53 35 62 30',3.1)+dot(75,13,6.3,gold,3)+
        p('M60 117V97Q61 82 75 82Q90 83 90 97V117Z',wood,3.5)+
        line('M69 89V115M80 89V114','#b36730',2.5)+dot(81,103,3,gold,2)+
        p('M56 117H94L99 123H52Z','#fbd496',2.7)+
        p('M92 78L102 76 104 88 94 90Z','#81d4ed',2.7)+line('M98 78L99 89M94 84L103 82',chestnut,1.8)+
        line('M47 90H54M50 84H58M98 102H105','#cf7a36',3.4)+
        '<g transform="translate(75 57)"><g transform="rotate(-31)"><g>'+rotate+repeats(4,i=>group(0,0,1,i*90,blade))+'</g></g></g>'+
        dot(75,57,11.4,wood,3.7)+dot(75,57,6.5,gold,2.5)+dot(73,55,2.5,'#ffffdc')+
        tuft(28,119,.9,-8)+tuft(113,119,1,15)+tuft(132,119,.77,25)+
        flower(36,112,.74,'#fffde5')+flower(21,115,.48,brick)+
        flower(116,110,.69,brick)+flower(128,118,.5,'#ffef86');
    }

    function flowers() {
      function stake(x,y,r) {
        return group(x,y,1,r,p('M-8 86L-8 0 0-8 8 0 8 86Z',wood,3)+
          line('M3 4L2 20M-4 11L-3 34','#bf7a3e',1.8)+glint('M-5 3L0-2',2.5));
      }
      function stem(x,y,s,c,r) {
        return group(x,y,s,r,line('M0 7Q4 30 -1 57',forest,5)+
          petalLeaf(1,42,.86,42)+petalLeaf(1,34,.85,-45)+flower(0,0,1.06,c,9));
      }
      const purple=gradient('#f6c0ff','#c485ff','#8b4cc6');
      return shadow+grass+
        p('M9 57L140 54 140 68 9 71Z',wood,3.5)+
        stake(25,41,-8)+stake(49,36,-3)+stake(75,31,0)+stake(100,37,4)+stake(125,43,7)+
        p('M7 76Q79 81 143 74L143 91Q76 96 7 90Z',wood)+
        line('M17 81Q74 86 132 80','#fff2be',2.4)+
        repeats(5,i=>dot(25+25*i,85-(i>2?2:0),2.45,'#865038'))+
        tuft(20,111,.9,-9)+tuft(134,114,.82,16)+tuft(75,115,1.5)+
        stem(18,70,.91,'#fff8e9',-8)+
        stem(45,57,1.12,brick,-10)+stem(72,37,1.35,gold,4)+
        stem(102,57,1.19,purple,11)+stem(132,70,.89,'#fff9eb',10)+
        tuft(34,112,1.3,-9)+tuft(98,116,1.36,6)+
        petalLeaf(48,114,1.1,-26)+petalLeaf(94,108,1.3,24)+
        flower(40,95,.9,pink,-12)+flower(111,96,.95,gold,-6)+
        flower(75,82,1.22,'#fffdf0',8)+flower(57,104,.64,purple)+flower(92,108,.75,brick)+
        p('M13 107Q76 114 137 107L133 122Q71 131 17 121Z',wood,3.6)+
        line('M23 112Q64 118 126 113','#ffe690',2.5)+
        dot(26,116,2.2,chestnut)+dot(124,116,2.2,chestnut)+
        tuft(23,125,.58,-25)+tuft(121,126,.53,14)+
        group(116,18,1,-20,
          p('M0 0Q-20-22-16-1Q-14 5-9 4Q-11 18 1 6Q13 16 10 3Q21 1 16-9Q11-16 0 0Z',pink,2.6)+
          dot(-9,-3,3,'#fffce2')+dot(10,-4,3,'#fffce2')+line('M0-1V8',chestnut,3.5));
    }

    function swing() {
      const bark=gradient('#dd9850','#b36531','#884122');
      const canopy=gradient('#c5f16c','#72c63e','#339345');
      function rope(x) {
        return line('M'+x+' 52V99',chestnut,5.4)+line('M'+x+' 52V99','#ffdb88',2.3)+
          repeats(5,i=>line('M'+(x-1)+' '+(67+i*6)+'l2-2','#b07539',1.4));
      }
      return shadow+grass+
        oval(102,119,24,4,'#50751566')+
        p('M38 43Q20 6 60 18Q81 0 103 20Q124 14 134 34Q152 41 142 62Q129 76 116 62Q109 68 96 60Q83 73 67 61Z',jade,3.4,forest)+
        p('M26 115Q49 99 41 73L23 50Q22 42 31 45L46 56 52 26 68 31 59 63Q80 54 117 56Q125 61 115 65Q65 66 60 87Q59 104 79 116Q64 123 55 115Q44 124 26 115Z',bark,3.9)+
        flat('M45 71Q54 79 47 99L39 111Q59 102 53 82Q54 68 76 63L56 67 51 49Z','#e1a154')+
        line('M49 89Q51 100 45 106M35 54L43 61M62 75L75 66','#8b4923',2.2)+
        rope(86)+rope(118)+
        p('M80 96L125 96 128 104Q107 110 78 104Z',wood,3.1)+
        glint('M85 99L119 99',2.4)+
        oval(86,96,3.2,2.7,gold,1.8)+oval(118,96,3.2,2.7,gold,1.8)+
        p('M12 34Q10 12 33 15Q45 2 62 11Q85-2 98 15Q120 12 126 36Q149 48 127 56Q115 60 103 51Q92 67 75 57Q57 68 44 56Q28 70 15 61Q-4 57 12 34Z',canopy,3.8,forest)+
        flat('M11 51Q22 56 27 46Q40 56 55 43Q74 54 81 44Q94 53 109 41Q116 52 134 48Q133 62 103 49Q93 63 76 55Q60 66 44 54Q18 71 11 51Z','#408d37')+
        p('M21 38Q15 26 30 22Q45 13 50 24Q58 10 71 16Q91 6 96 25Q117 19 119 35',leaf,2.6,forest)+
        flat('M21 37Q35 33 43 38Q58 30 67 35Q86 29 96 38Q110 30 119 34L115 27 91 23 74 19 55 24 36 23Z',leaf)+
        glint('M32 24Q37 20 42 22M58 22Q63 17 68 20M78 16Q84 14 88 19',3.5)+
        dot(30,43,6.4,brick,2.4)+dot(28,41,2,'#fff4bb')+line('M30 37L28 33',chestnut,2.1)+
        dot(86,38,6.8,brick,2.4)+dot(84,36,2,'#fff4bb')+line('M86 32L89 28',chestnut,2.1)+
        tuft(24,118,1.1,-16)+tuft(61,122,.71,10)+tuft(133,119,.72,19)+
        flower(36,114,.64,'#fff8f8')+flower(21,119,.5,gold)+flower(131,111,.49,pink);
    }
    const render={pond,wind,flowers,swing};
    if (!Object.hasOwn(render,name)) return '';
    const object=render[name]();
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 140" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" style="filter:drop-shadow(0px 2px 1.4px #4c250e33)">'+
      '<defs>'+paint.join('')+'</defs>'+object+'</svg>';
  }
  window.GardenDecor={svg};
})();
