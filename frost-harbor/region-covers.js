// Seven miniature panoramas, painted back to front in 400 x 160 design units.
(() => {
  'use strict';
  const outlines=new Map();
  function drawRegionCover(canvas,id) {
    const c=canvas.getContext('2d'),tau=Math.PI*2;
    c.save();
    c.setTransform(canvas.width/400,0,0,canvas.height/160,0,0);
    c.lineJoin=c.lineCap='round';
    let seed=5781+id;
    function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    function stops(g,colors) {
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    const wash=(top,bottom,...colors)=>stops(c.createLinearGradient(0,top,0,bottom),colors);
    const across=(x,w,...colors)=>stops(c.createLinearGradient(x,0,x+w,0),colors);
    function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
    function path(d,fill,edge,width=1) {
      if(!outlines.has(d))outlines.set(d,new Path2D(d));
      const p=outlines.get(d);
      if(fill){c.fillStyle=fill;c.fill(p);}
      if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
    }
    function oval(x,y,w,h,color) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
    }
    function light(x,y,r,color) {
      const g=stops(c.createRadialGradient(x,y,0,x,y,r),[color,color.slice(0,7)+'00']);
      oval(x,y,r,r,g);
    }
    function at(x,y,s,draw,sy=s) {
      c.save();c.translate(x,y);c.scale(s,sy);draw();c.restore();
    }
    function sky(...colors) {box(0,0,400,160,wash(0,117,...colors));}
    function clouds(color) {
      for(let i=0;i<15;i++) {
        const x=rand()*470-40,y=rand()*75,s=.35+rand();
        at(x,y,s,()=>path('M-56 4Q-42 1-25 2Q-21-5-12-3Q3-18 18-4Q27-8 34 1Q45-1 55 3Z',color));
      }
    }
    function water(y,shimmer,...colors) {
      box(0,y,400,160-y,wash(y,170,...colors));
      for(let i=0;i<130;i++) {
        const depth=rand();
        oval(rand()*400,y+depth*(160-y),1+rand()*15,depth*.9+.3,shimmer);
      }
    }
    function mountain(x,y,s,rock,shade,snow) {
      at(x,y,s,()=>{
        path('M-129 98L-86 67L-77 53L-51 47L-33 24L-24 23L0 0L12 11L17 10L39 38L54 31L85 71L126 98Z',rock);
        path('M0 0L12 11L17 10L39 38L32 37L54 64L45 60L62 82L1 57L11 51L-13 42L3 19L-12 22Z',shade);
        path('M-70 68L-24 25L-30 41L-22 39ZM54 31L85 71L63 60Z',shade);
        path('M-47 44L-33 24L-24 23L0 0L12 11L17 10L37 36L14 22L15 28L1 13L-8 28L-19 33L-17 24L-36 42L-33 36ZM43 36L54 31L70 51L55 41L52 46Z',snow);
      });
    }
    function pine(x,y,h,lit,shade,snow) {
      at(x,y,h/100,()=>{
        box(-3,-28,6,29,shade);
        path('M0-100L18-58L10-59L24-36L15-38L32-10L6-14L0-10L-27-15L-15-31L-24-31L-10-56L-17-52Z',shade);
        path('M0-100L4-64L-1-67L-11-61L4-61L-1-56L4-41L-3-45L-19-36L-13-47L-3-49L-13-51L-17-52ZM-5-35L9-20L0-23L-6-18L-23-17Z',lit);
        if(snow)path('M0-100L13-66L3-70L0-65L-6-66L-14-60ZM-12-54L-3-49L13-55L19-42L6-45L-3-40L-20-38ZM-15-31L-5-27L13-34L23-20L7-24L3-18L-23-21Z',snow);
      });
    }
    function gulls(x,y,s) {
      at(x,y,s,()=>path('M-27 1Q-20-3-14 3Q-12-2-6-4M0-7Q6-9 11-3Q13-10 23-11M18 5Q21 3 25 7Q28 3 32 4',null,'#254968',1.6));
    }

    function harbor() {
      sky('#378ad1','#8cdafa','#f8f9ce');clouds('#ffffff8c');
      light(291,53,76,'#fff3a4');oval(291,53,20,20,'#fff9ca');
      mountain(63,18,1.15,'#acd1f0','#638fcc','#fff7ec');
      mountain(370,30,.84,'#b2d6f3','#75a5db','#fff');
      mountain(138,32,.95,'#88b3db','#507bc0','#f5feff');
      path('M0 90L58 64L102 83L150 74L205 103L260 93L360 71L400 65V117H0Z','#486cab');
      for(let i=0;i<31;i++)pine(i*14,111,12+rand()*27,'#4279a1','#335884');
      water(104,'#ecffff73','#c6f7ff','#46c5e6','#155fa4');
      for(let i=0;i<19;i++)oval(288+rand()*40-20,105+55*rand(),rand()*21,1,'#fff7c6af');
      path('M0 102Q73 88 119 105L158 128L125 130L152 144L0 166Z','#356188');
      path('M0 97Q58 89 122 102L157 123L127 121L102 126L79 115L0 143Z','#e4f7ff');
      path('M0 102Q58 103 117 109L130 116L77 132L0 139Z','#aac8e9');
      for(const [x,y,k] of [[37,110,1.24],[121,115,.88],[78,115,1.1]])at(x,y,k,()=>{
        box(-17,-19,34,19,'#804638');box(-14,-16,13,15,'#d5824b');
        path('M-23-16L-9-31H10L22-15H-1L-10-23Z','#a83a29','#44283e',1.5);
        path('M-23-16L-10-33L10-32L21-18L-.5-19L-9-28Z','#fff');
        for(const u of [-11,5,11])box(u,-12,4,7,'#ffdf62');
      });
      path('M168 122L186 107L217 101L250 105L263 117L258 122L291 134L282 145L361 155L400 129V160H0L113 133Z','#3f527a');
      path('M109 137L185 105L220 98L251 103L267 118L233 113L215 123L170 122L145 140Z','#f5fbfe');
      path('M165 125L194 121L166 149L112 158ZM217 123L238 116L289 135L259 133L213 152L228 131Z','#6098be');
      path('M153 148L176 132L170 146L180 143L170 158ZM249 125L263 129L236 137Z','#345a87');
      at(218,109,1,()=>{
        path('M-19 0L-11-64H11L19 0Z',across(-18,36,'#f8c9ac','#fff9e7','#a6bfdb','#5e76a1'),'#303e66',1.7);
        path('M-14-43Q0-39 14-43L16-29Q0-25-16-29Z',across(-15,30,'#fb7944','#e53c33','#922838'));
        path('M-6 1V-10Q0-18 6-10V1ZM-4-51V-58H3V-51Z','#1c3455');
        box(-11,-81,22,19,'#ffc431');box(-8,-79,16,12,'#fff8a8');
        path('M-17-82L0-94L17-82ZM-17-66H17L12-61H-12Z','#c13c2e','#253958',2);
        path('M-11-81V-64M11-81V-64M-5-81V-64M5-81V-64M0-95V-101',null,'#29344d',2);
        oval(0,-99,3,3,'#ffe277');
        path('M0-75L161-103L165-59Z',across(0,164,'#ffecaab3','#fff5a000'));
        light(0,-74,29,'#ffd966');oval(0,-74,5,6,'#fff');
      });
      gulls(328,40,.8);
      for(const [x,h] of [[361,87],[396,124],[18,69],[54,50]])pine(x,171,h,'#2a7697','#1e3e68','#e2f6ff');
      path('M0 149Q33 132 89 144L119 160H0ZM208 160Q252 139 276 146Q342 132 400 148V160Z','#cee9ff');
    }

    function grove() {
      sky('#42bba8','#d9f9a2','#fff4bc');light(210,28,92,'#fffdda');clouds('#f9ffd37e');
      for(let i=0;i<26;i++)pine(i*17,110,33+rand()*62,'#85cfa1','#68bd93');
      path('M0 67L66 50L100 73L143 57L192 65L230 61L281 44L312 63L400 26V135H0Z','#2e8778');
      for(let i=0;i<18;i++) {
        const x=rand()*400;
        if(x<140||x>253)pine(x,115,55+rand()*65,'#46a46e','#207362');
      }
      path('M78 104L134 69L172 60L207 70L237 59L266 61L289 112L261 125H125Z','#286361');
      path('M115 85Q157 46 203 63Q261 36 288 80L257 70L236 73L216 84L196 78L147 74Z','#9cdb5e');
      path('M161 66Q185 59 198 68L180 123H133Q161 95 161 66ZM207 65Q218 57 233 62L246 116H200Z',
        wash(60,114,'#f9ffde','#71dccc','#ddfff6'));
      path('M169 67Q169 82 152 110M181 67L171 100M222 67L230 105M216 71L218 91',null,'#fffec5',2.6);
      water(108,'#a9ffe97a','#a2efd1','#42bfba','#238ba2');
      for(let i=0;i<20;i++)oval(147+rand()*95,107+rand()*7,7+rand()*10,2+rand()*5,'#f2ffe8aa');
      path('M0 84Q82 76 145 107L82 122L178 142L155 160H0ZM400 85Q315 84 240 107L275 122L220 153L229 160H400Z','#146052');
      path('M0 70Q68 65 153 104L113 108L62 118L156 137L174 146L98 136L64 148L0 127ZM255 99L304 77L400 66V160H227L243 143L304 124L323 111Z',
        wash(83,158,'#def369','#79c446','#3c983d'));
      for(const side of [-1,1])at(side<0?30:363,143,-side,()=>{
        path('M-48 10Q12-23-6-79L-20-108L-6-123L5-96L3-155L33-158L26-99L47-116L74-122L46-105L23-77Q21-26 53-18L81 1L21-9L35 12L9 1Z',
          across(-10,48,'#233f42','#6e5936','#ad813a','#514a34'),'#1c4940',2);
        path('M13-118Q4-54 20-25L38-13M14-36L12-12L-7 0M2-39L-7-20',null,'#433d30',4);
        for(let j=0;j<12;j++) {
          const x=rand()*102-22,y=rand()*40-148;
          oval(x,y,38,22,'#136355');oval(x+8,y-8,32,19,'#3e9341');oval(x+14,y-17,22,12,'#98c948');
        }
        path('M55-149Q81-66 87-119M75-128Q87-81 99-122',null,'#2e7437',2);
      },1);
      for(let i=0;i<48;i++){
        const x=rand()*400,y=rand()*43+117;
        if(x<120||x>281){
          oval(x,y,6,3,'#387434');oval(x+1,y-3,4,2,'#adf151');
          if(i%3===0)oval(x+3,y-5,2,2,i%2?'#fffbc1':'#ff9563');
        }
      }
      path('M189 0L234 0L87 160H37ZM258 0L271 0L165 160H131Z',wash(0,160,'#fff5a441','#ffef8800'));
      for(let i=0;i<19;i++){const x=rand()*400,y=rand()*152;light(x,y,8,'#f2ff7d');oval(x,y,1,1,'#fffcb3');}
    }

    function gem(x,y,s,a,b) {
      at(x,y,s,()=>{
        path('M0-23L8-8L5 0H-4L-8-10Z',b,'#2b3348');
        path('M0-23L1-9L-4 0L-8-10Z',a);
        path('M0-23L3-11L-5-10Z','#ffffff91');
      });
    }
    function mine() {
      sky('#cd6657','#ffb258','#ffed94');clouds('#ffe09e5e');
      oval(276,57,26,26,'#fff59e');light(276,57,66,'#ffed8b');
      path('M0 22L66 45L99 39L111 68L153 74L156 43L164 40L171 23L187 27L198 67L262 79L294 66L298 46L357 43L400 29V160H0Z','#d0754a');
      path('M0 0L43 6L57 39L119 51L134 88L218 96L258 112L343 50L330 23L386 9L400 10V160H0Z',
        wash(6,160,'#f89655','#b64c39','#542e3b'));
      path('M0 0L23 7L26 60L13 82L44 96L51 137L0 142ZM63 47L87 65L79 104L118 122L61 115ZM400 27L365 34L354 94L376 82L367 140L400 150Z','#773a39');
      path('M0 38L128 60L103 63ZM0 80L149 104L71 99ZM400 42L330 71L375 61Z','#ffbe69');
      // A timber hoist over the shaft and a hanging bucket.
      path('M66 95L85 22L105 92M73 48L98 69L78 91M49 27L147 17M75 26L96 42L139 19',null,'#402637',6);
      path('M68 91L85 22M50 25L146 15',null,'#ffbc67',2);
      oval(137,19,8,8,'#733438');oval(137,19,4,4,'#fcb85e');
      path('M142 19V65L130 75H154L142 65M14 38L79 23',null,'#3d2835',2);
      path('M129 74H155L151 89H133Z','#543448','#281c2d',2);
      box(131,77,22,3,'#c87e58');
      path('M0 115L66 89L183 99L251 69L262 44L282 74L320 62L400 99V160H0Z','#6f3432');
      path('M170 133L190 81L206 66L241 67L271 130Z','#190f25','#51293a',7);
      path('M188 128L202 81L238 80L252 128',null,'#e9903e',8);
      path('M178 86L260 78M178 77L257 70',null,'#623539',8);
      path('M178 75L257 68M177 84L258 76',null,'#ffc665',2.5);
      for(const x of [191,250]){light(x,97,22,'#ff9e20');box(x-3,91,6,10,'#ffec66');}
      path('M0 110L209 125L295 112L400 126V160H0Z',wash(112,160,'#d78137','#612e35'));
      path('M219 112L99 160H314L231 112Z','#582735');
      path('M176 130L251 130M148 140H266M114 154H296',null,'#965539',7);
      path('M216 113L127 162M230 113L284 160',null,'#ffca76',4);
      path('M0 107L81 123L133 160H0ZM400 76L359 103L328 128L276 160H400Z','#3e2337');
      for(const [x,y,s] of [[337,121,2.3],[374,116,1.7],[350,135,1.4],[31,137,1.5],[60,146,2]])gem(x,y,s,'#ffcc66','#df522f');
      path('M0 130L22 124L46 135L57 131L77 142L92 139L122 160H0ZM293 160L310 141L325 144L345 124L353 127L378 106L400 108V160Z','#301d32');
      at(98,136,.8,()=>{
        for(const x of [-16,16]){oval(x,0,7,7,'#291627');oval(x,0,3,3,'#af7666');}
        path('M-21-25L-6-37L1-32L10-40L25-23Z','#34233b');
        path('M-29-26H29L24-4H-22Z',wash(-26,-4,'#e2a053','#a54c36','#672837'),'#3d2133',2);
        path('M-27-20H26M-25-11H23M-13-25L-9-5M14-25L10-5',null,'#4a3641',3);
        box(-30,-27,60,3,'#ffdf82');
      });
      for(let i=0;i<24;i++)oval(rand()*400,80+rand()*78,1.3,.9,'#ffb640');
    }

    function ruins() {
      sky('#30254d','#97689f','#e6a5ac');oval(235,49,37,37,'#ffedc7');light(235,54,75,'#ffd8a891');
      clouds('#e6b4cd35');
      mountain(59,20,1,'#855b8d','#724b86','#c69cbb');
      mountain(362,31,1,'#7c5891','#66498a','#b187b7');
      function tower(){
        path('M-17 0L-12-40L-17-49V-66L-11-65V-58H-4V-67H3V-58H10V-66L17-64V-49L12-40L16 0Z',
          across(-15,30,'#815b89','#422f63','#272848'),'#25223e',1.5);
        path('M-21-58L-7-79L0-104L5-82L18-59L7-63L0-58L-8-63Z','#373052');
        path('M0-104L-2-72L-14-62Z','#95769a');
        path('M-14-43H13M-12-18H12',null,'#665281',3);
        for(const x of [-7,2]){box(x,-35,4,11,'#56ffe4');light(x,-30,10,'#23eaca8a');}
      }
      path('M0 77L75 69L105 87L188 74L324 64L352 89L400 51V160H0Z','#4c4167');
      for(let i=0;i<12;i++)at(75+i*23,121,.25+rand()*.42,tower);
      at(239,113,.99,tower);at(276,124,.82,tower);at(205,129,.71,tower);
      path('M160 137L192 94L257 83L310 98L368 85L400 110V160H139Z','#28263e');
      box(0,108,400,52,wash(108,160,'#957cb600','#ad8fc9','#524673'));
      path('M0 88Q88 121 156 118L276 134L330 93L400 59V160H0Z','#2d2947');
      // Giant fossil half buried in a bluff, with exposed curved ribs.
      at(112,102,1,()=>{
        c.rotate(-.22);
        const bone=wash(-58,26,'#ffebc9','#c8a7a4','#6a5b7b');
        path('M-27-22Q-70-4-82-53Q-89-12-47 4L-30 0ZM25-22Q69-2 76-57Q87-6 41 3L29-2Z',bone,'#372844',2);
        path('M-39-5Q-51-50-12-57Q30-65 39-30L37-4L27 8L22 7L17 24L9 20L1 26L-5 20L-18 22L-20 9L-33 5Z',bone,'#412f4a',2);
        path('M-31-26L-5-16Q-6 3-27-4Q-36-10-31-26ZM32-24L6-16Q10 1 25-3Q35-7 32-24ZM0-10L6 3L1 1L-6 4Z','#29243e');
        path('M-6-56L1-44L-3-39L6-31L1-43L7-48ZM-10 21L-8 8L-5 20ZM10 21L8 11L7 21Z','#685175');
        for(const x of [-18,19]){light(x,-11,11,'#42ffdd');oval(x,-11,4,2,'#9bffe9');}
      });
      for(let i=0;i<4;i++)at(346+i*18,149,1-i*.082,()=>{
        path('M0 8Q5-51-36-74Q-14-51-17 5Z',wash(-75,0,'#dfbfc0','#726180','#42375c'),'#24233e',1.7);
      });
      path('M0 111L28 125L65 119L114 142L179 128L223 155L302 138L364 152L400 133V160H0Z','#191d36');
      gulls(175,33,.6);
      for(let i=0;i<24;i++){const x=rand()*400,y=103+rand()*57;light(x,y,7,'#39ffe4a9');oval(x,y,1,1,'#7affee');}
    }
    function rift() {
      sky('#460d35','#c62737','#ff9d3d');light(211,65,126,'#ffd037');
      for(let i=0;i<38;i++) {
        const x=210+(rand()-.5)*136;
        oval(x,rand()*25-8,20+rand()*34,12+rand()*15,'#57153296');
      }
      path('M0 34L51 71L78 48L104 76L132 57L176 98L236 81L318 51L358 71L400 36V138H0Z','#952038');
      path('M74 109L149 70L188 32L235 36L268 71L341 113Z',wash(31,109,'#b02729','#532036','#2a1531'));
      path('M97 104L167 76L195 33L179 75L218 47L204 99L241 67L283 111Z','#3c1833');
      path('M153 101L181 73L185 56L197 40L181 47L188 31L235 34L253 53L234 45L265 83L239 69L220 41L229 70L216 91L227 110H198L206 87L212 58L206 44L196 56L188 77Z',
        wash(31,115,'#fff8a7','#ffad18','#ff2e08'));
      path('M183 36Q193 28 201 30L198 18L206 25Q215 8 210 0Q225 14 220 24L232 20L224 30Q237 28 242 38Z','#ffdc46');
      path('M191 37L205 33L216 16L214 31L219 29L230 37L209 33L211 41L206 38L203 46L201 35Z','#fffcd3');
      path('M170 27Q189 18 198 30M224 17Q240 2 253 19M182 49L163 57L142 87M244 44L268 60L278 77L295 82',null,'#ff9739',2);
      light(212,36,41,'#fff57a');
      water(106,'#ffd033ad','#ffea67','#ff5021','#ce1626');
      path('M208 100Q121 115 203 120T239 135Q198 142 177 160H244Q300 141 262 123L195 116L222 105Z','#ffcc30');
      path('M201 110Q157 117 216 117Q289 124 253 135L210 155M174 130L187 127M131 143L156 147M259 153L275 141',null,'#fffda0',2.4);
      path('M150 146L170 132L195 139L202 148ZM233 110L254 100L273 110Z','#702033');
      path('M0 53L48 76L110 81L146 121L74 136L136 160H0ZM400 45L365 74L330 71L254 110L329 125L271 160H400Z','#31162e');
      for(const x of [1,36,71,103,325,358,393])at(x,140,.65+rand()*.65,()=>{
        path('M-22 0L-14-76L3-95L21-48L16-18L23 5Z','#24142b','#4e182e',2);
        path('M3-95L21-48L16-18L23 5L1-48L6-66Z','#942033');
        path('M3-95L14-63L7-72L10-50L0-67Z','#ff5a19');
      });
      for(let i=0;i<60;i++){
        const x=rand()*400,y=rand()*153;
        light(x,y,5,'#ff4c1280');oval(x,y,.7+rand(),1+rand()*1.5,'#ffb637');
      }
    }

    function bay() {
      sky('#137db7','#3dcfd4','#fff8c7');clouds('#ffffff97');
      light(133,45,71,'#ffffd3');oval(133,45,20,20,'#fffaca');
      path('M0 35L30 26L50 46L65 44L82 72L107 75L131 97L248 86L265 54L293 46L316 68L345 38L365 31L400 54V118H0Z','#588da9');
      path('M0 52L33 44L47 88L94 81L106 110H0ZM400 35L363 44L349 84L317 89L287 112H400Z','#306881');
      water(91,'#e5ffffa7','#bbf9e0','#10b1be','#166092');
      at(204,103,1,()=>{
        c.rotate(.21);
        path('M-78-33L-63-54L-38-53L-28-34L-32-16L-16-29L6-25L16-12L26-17L33-23L37-19L53-29L70-28L68-13L-60-3Z',
          wash(-54,-10,'#db9c49','#683739','#321c31'),'#412537',2);
        for(const x of [-65,-56,-47])box(x,-44,5,7,'#ffdf78');
        path('M-82-30L-76-6L-54 12H68L89-25L60-21L35-23L26-13L-13-17L-41-13L-56-33Z',
          wash(-28,11,'#e09750','#97513c','#362337'),'#382335',2);
        path('M-82-24L-46-20L-41-10L31-8L54-15L85-21M-72-8L-40 1L55 4L79-8',null,'#f4b764',2.3);
        for(let i=0;i<7;i++){oval(-52+i*17,-5,3.7,3.7,'#311d33');}
        path('M0-15V-92M-45-20L-53-58M56-18L69-60M-31-71H25M44-46L78-40M-68-45L-27-49',null,'#523337',4);
        path('M-84-30L-51-58L0-87L69-60L83-23M-77-23L-1-81L57-20',null,'#503344',1.2);
        path('M-30-70Q-21-53-36-29L-25-35L-19-24L-11-32L-6-23L13-26L16-41L23-30L29-32Q36-60 23-70Z',
          across(-31,67,'#ecb768','#fff5cf','#ffd894','#c68053'),'#684139',1.4);
        path('M-23-63Q-19-49-29-39L-14-42L-12-62ZM9-68Q20-51 12-30L18-44L26-39L24-65Z','#c04d39');
        path('M43-44L77-40Q79-33 72-25L61-30L49-27ZM-68-44L-29-47L-36-31L-43-36L-48-26L-60-38Z','#f5d190','#633f45');
        path('M1-92L29-96L20-89L31-84L1-81Z','#ac2c37','#622638');
      });
      gulls(92,39,1.1);
      path('M0 112Q77 97 143 108Q229 128 309 114Q378 110 400 100V160H0Z',wash(105,160,'#42dfd2','#127cb1','#124177'));
      path('M106 97L130 99L151 109L209 116L258 120L305 111L270 125L222 123L154 113L128 103Z','#dafdfa');
      path('M138 99L132 88L145 100L162 105L178 108L192 104L181 111L208 116L156 108Z','#f5fffc');
      path('M275 111L293 104L296 96L301 104L310 100L302 110Z','#dffff6');
      for(let i=0;i<32;i++){
        const x=rand()*400,y=120+Math.sin(x*.02-3)*6+rand()*29;
        at(x,y,.3+rand()*.75,()=>path('M-15 2Q0 2 3-3Q7-1 17-1L5 0Q2 3-15 2Z','#b4ffff'));
      }
      path('M0 68L32 90L42 121L67 115L101 160H0ZM400 60L353 77L338 117L300 124L287 160H400Z','#173a58');
      path('M0 68L32 90L42 121L19 109ZM353 77L399 61L365 83L352 112L338 117ZM301 125L338 116L310 137Z','#40879b');
      path('M0 61L34 85L18 83ZM337 89L356 69L400 56L389 72L372 69L370 76L353 77Z','#3e9a77');
      path('M0 132Q57 154 87 132L124 145L78 141L39 152ZM270 140Q301 138 315 125L319 132L364 141L321 138L305 143Z','#e3fff3');
    }

    function shrine() {
      sky('#151856','#4f40aa','#ffb1d7');
      path('M0 12Q90 65 173 20T395 22V0H0Z',wash(0,56,'#581d9500','#47faffae'));
      for(let i=0;i<105;i++){
        const x=rand()*400,y=rand()*102;
        if(i%10===0)light(x,y,9,'#78e6ff');
        oval(x,y,i%10===0?1.7:.82,.9,'#fff');
      }
      light(203,56,77,'#ffefffa9');
      oval(205,51,42,42,'#fff5eb');oval(219,43,39,39,'#927bd8');
      mountain(55,48,.85,'#8272c2','#514097','#b6a2ed');
      mountain(321,36,.9,'#9476c2','#654295','#dec2ea');
      for(let i=0;i<27;i++)oval(rand()*400,109+rand()*23,52,12,'#d3beff63');
      path('M0 118L68 98L124 115L208 87L321 114L400 92V160H0Z','#342867');
      box(117,70,167,53,'#312a62');
      for(let i=0;i<6;i++){
        const k=i*11;
        box(108-k,117+8*i,185+k*2,8,'#554596');
        box(108-k,117+8*i,185+k*2,3,'#d8bcfd');
      }
      path('M176 116V91Q177 76 201 63Q225 76 226 91V116Z',wash(73,116,'#5363ec','#70f9ff','#f5faff'),'#efbd79',3);
      function pillar() {
        box(-8,-55,16,54,across(-8,16,'#e1eaff','#a399d3','#493c88'));
        path('M-12-58H12L9-50H-9ZM-10-8H10L14 0H-14Z','#be86b8','#332d70',1.3);
        box(-12,-56,24,3,'#ffd376');box(-12,-5,24,3,'#ffcd77');
        path('M-4-47V-11',null,'#e1c8ff',1.5);
      }
      for(const x of [133,162,238,267])at(x,119,1,pillar);
      path('M107 65L150 45L178 43L200 26L221 43L250 46L294 65L271 71L232 63L200 51L165 63L132 71Z',
        wash(32,69,'#ffdfa0','#cf8090','#6c4fa6'),'#202557',2);
      path('M112 64L146 57L152 60L201 38L248 59L263 57L288 65L240 65L200 48L161 66Z','#ffe29d');
      at(201,48,1,()=>path('M0-32L5-8L24-1L6 4L0 26L-6 4L-24-1L-5-8Z','#ffdd6d','#815294',2));
      gem(201,55,.8,'#ffffde','#47ffff');light(201,45,26,'#fff588');
      light(200,101,39,'#a4fff8');
      for(const side of [-1,1])at(side<0?52:348,142,side*1.48,()=>{
        pillar();
        gem(0,-58,1.14,'#b2ffff','#9358eb');
        light(0,-78,24,'#7ff8ff');
        path('M-21 4L-17-4L-3-6L12-9L24-2L48 18H-41Z','#282460');
      },1.48);
      for(const x of [4,35,78,97,313,340,381,399])gem(x,160,rand()*1.4+.67,'#89ddff','#4b42ab');
    }
    [harbor,grove,mine,ruins,rift,bay,shrine][Number(id)]();
    const rim=stops(c.createRadialGradient(200,84,114,200,84,237),['#0e103300','#0d11313b','#07092199']);
    box(0,0,400,160,rim);
    c.restore();
  }
  window.drawRegionCover=drawRegionCover;
})();
