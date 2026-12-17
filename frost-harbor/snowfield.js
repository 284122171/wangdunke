// Snow, cart tracks and small scenery are drawn once, in world units.
(() => {
  'use strict';
  function random(seed) {
    return () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed/4294967296;
    };
  }

  function painter(c) {
    c.lineJoin = c.lineCap = 'round';
    function paint(color, stroke, width) {
      if (color) { c.fillStyle=color; c.fill(); }
      if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
    }
    function oval(x,y,rx,ry,color,angle=0,stroke=null,width=1) {
      c.beginPath();
      c.ellipse(x,y,rx,ry,angle,0,2*Math.PI);
      paint(color,stroke,width);
    }
    function line(color,width,...points) {
      c.beginPath();
      c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      paint(null,color,width);
    }
    function gradient(x,y,dx,dy,...colors) {
      const g=c.createLinearGradient(x,y,x+dx,y+dy);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    function path(d,color,stroke,width=1) {
      const p=new Path2D(d);
      if(color){c.fillStyle=color;c.fill(p);}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
    }
    function soft(x,y,w,h,color,angle=0) {
      c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      oval(0,0,1,1,g);
      c.restore();
    }
    return {oval,gradient,line,path,soft};
  }

  function ground(w,h,paths=[],plazas=[]) {
    const field=document.createElement('canvas');
    field.width=w;field.height=h;
    const c=field.getContext('2d'), rand=random(493),
      {oval,gradient,line,soft}=painter(c), area=w*h;
    c.fillStyle=gradient(0,0,w*.7,h,'#eef5ff','#c1dbff','#dceaff','#acc9f5');
    c.fillRect(0,0,w,h);
    // Large patches of skylight and shallow wind-carved ridges beneath the tracks.
    for(let i=0;i<area/18000;i++){
      const x=rand()*w,y=rand()*h,r=120+rand()*280;
      soft(x,y,r,r*.7,i%2?'#fafcffaf':'#659be56b',-.33);
    }
    for(let i=0;i<area/4200;i++){
      const x=rand()*w,y=rand()*h,r=14+rand()**2*127;
      c.save();c.translate(x,y);c.rotate(-.6+rand()*.8);c.scale(r,r*(.16+rand()*.22));
      soft(0,.32,1,.84,'#669ae442');
      soft(-.04,-.23,1,.82,'#ffffff9e');
      c.beginPath();c.moveTo(-1,.64);
      c.bezierCurveTo(-.33,-.15,.1,.36,1,-.52);
      c.bezierCurveTo(.15,.56,-.48,.1,-1,.64);
      c.fillStyle='#ffffff67';c.fill();
      c.restore();
    }

    // Round corners without moving the actual waypoints off the road.
    const road=new Path2D(), marks=[];
    for(const points of paths) {
      if(points.length<2)continue;
      road.moveTo(...points[0]);
      for(let i=1;i<points.length;i++){
        const a=points[Math.max(0,i-2)],b=points[i-1],d=points[i],e=points[Math.min(i+1,points.length-1)];
        const distance=Math.hypot(d[0]-b[0],d[1]-b[1]);
        const limit=(p,q)=>Math.min(.14,distance*.25/(Math.hypot(q[0]-p[0],q[1]-p[1])||1));
        const control=(p,q,f)=>[0,1].map(j=>(q[j]-p[j])*limit(p,q)*f);
        const [u,v]=control(a,d,1),[m,n]=control(b,e,-1);
        road.bezierCurveTo(b[0]+u,b[1]+v,d[0]+m,d[1]+n,...d);
        const steps=Math.ceil(distance/8);
        for(let j=0;j<steps;j++){
          const t=j/steps,k=1-t;
          const sample=(p,q,f,g)=>p*k**3+3*(p+f)*k*k*t+3*(q+g)*k*t*t+q*t**3;
          marks.push([sample(b[0],d[0],u,m),sample(b[1],d[1],v,n)]);
        }
      }
      marks.push(points.at(-1),null);
    }

    function stroke(width,color){
      c.lineWidth=width;c.strokeStyle=color;c.stroke(road);
    }
    for(const [width,color] of [[124,'#fbfdff24'],[106,'#ecf8ff4e'],[95,'#6e95d02e'],[85,'#3d69962c'],[74,'#54759e26'],[62,'#bec6d765']]){
      stroke(width,color);
    }
    for(const [x,y,r] of plazas) {
      soft(x,y,r*1.32,r*1.08,'#8cabcce8');
      soft(x-8,y-4,r,r*.75,'#d1d8eaad');
    }
    // Pairs of runners leave a bright compressed lip beside a blue groove.
    for(let i=0;i<marks.length-1;i++){
      if(!marks[i]||!marks[i+1])continue;
      const [x,y]=marks[i],[xx,yy]=marks[i+1],angle=Math.atan2(yy-y,xx-x);
      c.save();c.translate(x,y);c.rotate(angle);
      for(const sign of [-1,1]){
        const shift=sign*(12+Math.sin(i*.05)*2);
        if(rand()<.78) {
          line('#4e75a538',1.8,0,shift,10,shift);
          line('#f3faff5d',1.7,0,shift-1.65,10,shift-1.65);
        }
        soft(0,sign*(36+rand()*15),14+rand()*17,8+rand()*14,'#f6fcff87');
        if(rand()<.3)oval(0,sign*(28+rand()*10),2+rand()*3,1+rand(),'#6896c550');
      }
      if(i%2===0 && rand()<.74){
        const d=(i%4?2:-2)+6*Math.cos(i*.13);
        oval(0,d+.8,3.3,1.8,'#ecf5ff84',.12);
        oval(0,d,3.3,1.7,'#5673a65a',.12);
      }
      c.restore();
    }

    // Subtle frost and speckle are baked into the base instead of per-frame noise.
    for(let i=0;i<area/410;i++) {
      const x=rand()*w,y=rand()*h,r=.3+rand()**3*3;
      oval(x,y,r*1.6,r*.54,i%4?'#ffffff89':'#4281d138',-.24);
      if(i%35===0) {
        line('#ffffffc0',1.1,x-3,y,x+3,y);
        line('#ffffffea',1.1,x,y-3.9,x,y+3.9);
      }
    }
    const grain=document.createElement('canvas');
    grain.width=grain.height=192;
    const gc=grain.getContext('2d'),texture=gc.createImageData(192,192);
    for(let i=0;i<texture.data.length;i+=4){
      const v=rand()<.68?255:60;
      texture.data[i]=texture.data[i+1]=texture.data[i+2]=v;
      texture.data[i+3]=rand()*14;
    }
    gc.putImageData(texture,0,0);
    c.fillStyle=c.createPattern(grain,'repeat'); c.fillRect(0,0,w,h);
    return field;
  }

  const boxes={pine:[120,156],rock:[94,62],bush:[76,60],stump:[56,38],lamp:[96,98],fence:[108,56],drift:[46,27]};
  function makeProp(kind,variant) {
    const [w,h]=boxes[kind],canvas=document.createElement('canvas');
    canvas.width=w*2;canvas.height=h*2;
    const c=canvas.getContext('2d');
    c.scale(2,2);c.translate(w/2,h-5);
    const {path,gradient,soft,line,oval}=painter(c);
    const rand=random(784+variant*37051);
    const vertical=(y,d,...colors)=>gradient(0,y,0,d,...colors);
    const ice=(y,d)=>vertical(y,d,'#fffdf8','#f2fbff','#bcd9fa','#779bce');
    const bark=(x,d)=>gradient(x,0,d,0,'#562f29','#b16a3b','#98532f','#582d24','#432738');
    function snow(x,y,rx,ry,tilt=0) {
      c.save();c.translate(x,y);c.rotate(tilt);c.scale(rx,ry);
      path('M-1 0 Q-1 -.6 -.58 -.64 Q-.2 -1.18 .24 -.81 Q.72 -1 .81 -.32 Q1.12 -.12 .9 .43 Q.63 1 .08 .8 Q-.48 1.17 -.87 .54Z',
        gradient(0,-.88,.17,1.86,'#fffdf5','#f4faff','#c9e0ff','#809ed4'));
      oval(-.22,-.44,.53,.21,'#ffffffac',-.16);
      c.restore();
    }
    function pine() {
      path('M-7 -4L-5 -83H5L7 -6L10 -2Q0 2 -11 -3Z',bark(-7,14),'#243042');
      line('#fcc284a5',1.4,-3,-16,-5,-5);
      snow(-6,-3,8,3);
      const colors=['#19596a','#0a5965','#1a536a','#045466'];
      // Tapered sprays overlap like shingles, each ending in short needle clusters.
      function spray(dx,dy,thickness,light,cap) {
        c.save();
        c.scale(Math.sign(dx),1);
        c.rotate(Math.atan2(dy,Math.abs(dx)));
        c.scale(Math.hypot(dx,dy),thickness);
        const tree=vertical(-1,2,'#3a9492',colors[variant],'#075663','#072643');
        path('M0 -1 Q.5 -1 .9 -.3L1 .04 .9 .09 .99 .35 .8 .34 .87 .7 .67 .53 .72 .9 .45 .6 .56 1 .29 .7 .39 1.07 0 1Z',tree);
        for(let i=0;i<9;i++){
          const x=.15+rand()*.69,y=rand()*.35;
          path(`M${x} ${y} l.18 .62 -.22 -.43Z`,i%2?'#4fb7af80':'#021c398a');
        }
        if(cap){
          const load=light ? vertical(-1.33,1.72,'#fffef9','#eef8ff','#bed7fd','#7391c9'):
            vertical(-1.42,1.82,'#f7fbff','#cadaff','#93b7eb','#527eb4');
          path('M-.06 -1 Q.07 -1.62 .31 -1.33 Q.49 -1.45 .6 -.99 Q.87 -.96 .99 -.22 Q1.03 .12 .89 .01 Q.81 .42 .72 .07 Q.54 .4 .48 .12 Q.4 -.13 .35 -.02 Q.17 .52 .04 -.05Z',load);
          path('M.02 -.89 Q.14 -1.58 .29 -1.27 Q.46 -1.37 .58 -.88 Q.36 -1.06 .29 -.81 Q.15 -.63 .02 -.89Z',light?'#ffffffa8':'#ffffff4c');
        }
        c.restore();
      }
      const scale=[1,.93,1.04,.98][variant];
      c.scale(scale,1);
      for(let layer=0;layer<5;layer++){
        const y=-49-layer*17, radius=46-layer*7;
        c.save();
        c.translate((variant-1.5)*layer*.55,y);
        const thick=10.3-layer*.94;
        for(const side of [-1,1]) {
          spray(side*radius*.9,radius*.27+6,thick*.84,side<0,false);
          spray(side*(radius+rand()*3),radius*.42+5+rand()*5,thick,side<0,true);
          spray(side*radius*.72,radius*.53+9+rand()*4,thick*1.08,side<0,rand()>.25);
        }
        for(const side of [-1,1]){
          spray(side*radius*.47,radius*.59+10+rand()*5,thick*1.12,side<0,rand()>.14);
        }
        const side=(rand()>.5?1:-1);
        spray(side*radius*.35,radius*.53+12+rand()*3,thick*.9,side>0,true);
        c.translate(side*thick*.52,3);
        spray(-side*radius*.5,radius*.42+8+rand()*4,thick*1.12,side>0,true);
        c.restore();
      }
      const dx=(variant-1.5)*2;
      c.translate(dx,-134);
      path('M-7 17 L0 -4 9 18 3 15 4 25 -1 19 -8 26 -5 15Z','#0b4b5c');
      snow(-.8,6,5.5,9,.24);snow(-4,12,7,4,-.65);snow(4,12,7.5,4,.59);
    }

    function rock() {
      // The broken faces turn from cool reflected light to deep violet iron.
      function lump(x,y,size,flip) {
        c.save();c.translate(x,y);c.scale(flip*size,size);
        path('M-22 -8L-18 -26 -9 -36 7 -38 19 -26 22 -10 13 -1 0 2 -16 -1Z',
          vertical(-36,37,'#8392a9','#536581','#202c47','#182337'),'#1d3053',1.4);
        path('M-22 -8L-18 -26 -6 -24 -11 -9 -16 -1Z','#687e9d');
        path('M-11 -9L-6 -24 6 -21 9 -7 0 2Z',gradient(-9,-18,16,8,'#596584','#293552'));
        path('M5 -21L19 -26 22 -10 9 -7Z','#222e47');
        path('M-18 -26L-9 -36 8 -37 19 -26 5 -21 -6 -24Z','#a8bad4');
        line('#bdd2e9',1,-21,-9,-18,-22,-8,-24);
        line('#8393b8',1,-11,-10,-6,-23,4,-21);
        path('M-15 -12L-12 -20 -9 -18 -11 -16Z M-5 -14L2 -17 -2 -10 -5 -9Z M8 -14L15 -21 12 -15Z','#b5ceef');
        path('M-3 -14L-2 -9 3 -16Z M11 -15L12 -10 16 -18Z','#7788aa');
        path('M-19 -25Q-19 -32 -13 -34Q-10 -41 -1 -40Q10 -42 14 -35Q20 -32 19 -26Q15 -27 10 -25Q6 -21 3 -24Q0 -28 -3 -26Q-8 -29 -14 -25Q-17 -23 -19 -25Z',ice(-39,16));
        snow(-1,-35,12,5,-.08);c.restore();
      }
      if(variant&1)c.scale(-1,1);
      lump(18,-5,.78+rand()*.1,-1);
      lump(-5,-5,1.04+rand()*.09,1);
      lump(-26,-2,.55+rand()*.17,-1);
      lump(15,-1,.46+rand()*.16,1);
      snow(-11,-2,9,2.7);snow(32,-4,6,3);
    }
    function stump(){
      c.rotate((rand()-.5)*.2);
      path('M-14 -20L-16 -9 -21 -4 -18 -2 -11 -3 -6 1 6 1 11 -3 20 -2 20 -5 16 -9 14 -20Z',
        bark(-15,30),'#512f2e',1.4);
      for(let i=-12;i<=12;i+=4) {
        line('#361c257d',1.6,i,-18,i+rand()*2,-11,i*1.25,-5);
        line('#e6a46f9a',1,i-1,-14,i*1.17-1,-7);
      }
      oval(0,-20,15,6.4,'#eab775',0,'#6e3828',2);
      for(const r of [4,9,12])oval(-.6,-20,r,.41*r,null,0,'#c47e47');
      line('#7d3e29',1,14,-20,9,-19,5,-20);
      snow(-4,-24,12,4,-.08);snow(-12,-21,5.2,4.1,.4);snow(14,-4,9,4.3);
    }
    function bush(){
      for(let i=0;i<7;i++){
        const x=(i-3)*8,y=-38+Math.abs(x)*.71+rand()*4;
        line('#5b3d40',2.6,0,-1,x*.67,-11,x,y);
        line('#5b3d40',1.3,x*.72,-13,x+3,y+9,x+7,y+4);
      }
      for(let i=0;i<9;i++){
        const x=i<5?(i-2)*10:(i-6.5)*12;
        const y=(i<5?-34+Math.abs(x)*.56:-14)+rand()*5-2;
        const angle=(rand()-.5)*.86;
        for(let j=0;j<6;j++){
          const a=j*1.03;
          oval(x+Math.cos(a)*6,y+Math.sin(a)*4,6,3.7,vertical(y-7,14,'#488575','#1e5360','#0c3148'),a);
        }
        snow(x,y-5,9.5+rand()*2,5,angle);
        if(rand()>.23 || i===2) {
          for(const [dx,dy] of [[-3,1],[2,0],[.1,4]]){
            const u=x+dx,v=y+dy;
            oval(u,v,2.9,3,vertical(v-3,6,'#ffad67','#e8302a','#8d1231'),0,'#6e2330',.7);
            oval(u-1,v-1,.91,.87,'#ffe4ac');
          }
        }
      }
      snow(-15,-3,10,3.4);snow(10,-4,6,3,-.08);
    }
    function lamp(){
      soft(0,-51,44,40,'#ffa93298');
      path('M-6 -4L-4 -39H4L6 -3Q0 0 -6 -4Z',bark(-5,10),'#503031');
      line('#e9984d',1.2,-2,-33,-3,-9);
      for(const y of [-31,-10]){
        line('#243346',4,-5,y,5,y);
        line('#928878',1,-5,y-1,4,y-1);
      }
      snow(2,-3,10,4);snow(-6,-2,6,3);
      oval(0,-63,3,5,null,0,'#313547',2);
      path('M-11 -57L-8 -36 8 -36 11 -57Z',vertical(-57,21,'#d86922','#ffd75a','#fff8ac','#f38016'),'#402935',2.4);
      path('M-11 -57L-8 -36 -4 -36 -5 -57Z','#9c311c67');
      line('#663329',1.6,-5,-56,-4,-36);
      line('#663329',1.6,6,-56,5,-36);
      path('M-14 -56L-13 -60 0 -66 13 -60 14 -56Z M-10 -37H10V-34H-10Z',
        gradient(-13,0,26,0,'#2a3046','#937864','#433746','#223046'),'#242b3b');
      line('#f6b45a',1.3,-9,-37,9,-37);
      snow(0,-63,13,5.8,(rand()-.5)*.13);snow(variant%2?-9:9,-61,5,3.8);
      soft(0,-47,22,25,'#ffbb367e');
      soft(0,-46,7,10,'#fffde6');
    }
    function fence(){
      for(const y of [-28,-14]){
        c.save();c.translate(0,y);c.rotate((rand()-.5)*.025);
        c.fillStyle=vertical(-5,10,'#ffcf89','#bf7440','#885032','#57303a');
        c.fillRect(-47,-5,94,10);
        line('#65392e',1.5,-46,3,46,3);
        line('#ffd58b88',1,-45,-1,-10,0,14,-1,44,-1);
        for(let i=-37;i<=38;i+=19)snow(i,-5,12.5,2+rand()*2);
        c.restore();
      }
      for(const x of [-34,34]){
        c.save();c.translate(x,0);
        path('M-6 -2L-5 -38H5L6 -2Z',bark(-7,14),'#502d2b');
        line('#db8d4f',1,-3,-37,-3,-9);
        line('#68312b',1.2,0,-37,1,-15,0,-4);
        for(const y of [-28,-14]){
          oval(0,y,2,2.2,'#2e2c35');
          oval(-.5,y-1,.9,.9,'#ccc5b4');
        }
        snow(0,-38,8,5);snow(1,-3,10,4);
        c.restore();
      }
    }
    function drift(){
      if(variant&1)c.scale(-1,1);
      for(let i=0;i<8;i++){
        const x=rand()*17-5,y=-4-rand()*4;
        line(i%2?'#9d7b55':'#686472',1.35,x,-2,x+rand()*9-4,y-8*rand());
      }
      for(const x of [-12,-4,12]){
        const size=3+rand()*4;
        oval(x,-3,size,size*.61,vertical(-7,7,'#a9bcd8','#607ea2'));
        snow(x-1,-3-size*.48,size*.94,size*.38,-.12);
      }
      snow(1,-2,9,2.6);
    }
    ({pine,rock,stump,bush,lamp,fence,drift})[kind]();
    return canvas;
  }

  window.createSnowfield=function(){
    const cache=new Map();
    return {
      ground,
      prop(ctx,kind,variant=0){
        if(!Object.prototype.hasOwnProperty.call(boxes,kind))return;
        const v=(variant|0)&3,key=kind+v;
        if(!cache.has(key))cache.set(key,makeProp(kind,v));
        const [w,h]=boxes[kind];
        ctx.drawImage(cache.get(key),-w/2,5-h,w,h);
      }
    };
  };
})();
