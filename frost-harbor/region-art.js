// Region scenery is generated once per visit. All paths, material detail and
// ground ornaments live in one opaque surface, props keep their foot anchors.
(() => {
  'use strict';
  const tau=Math.PI*2;
  function seeded(seed){
    return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  function brush(c){
    c.lineJoin=c.lineCap='round';
    function path(d,fill,stroke,width=1){
      const p=typeof d==='string'?new Path2D(d):d;
      if(fill){c.fillStyle=fill;c.fill(p)}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
    }
    function oval(x,y,rx,ry,fill,a=0,stroke,width=1){
      c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
    }
    function line(color,width,...points){
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    function grad(x1,y1,x2,y2,...colors){
      const g=c.createLinearGradient(x1,y1,x2,y2);
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
      return g;
    }
    function glow(x,y,rx,ry,color){
      c.save();c.translate(x,y);c.scale(rx,ry);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    return {path,oval,line,grad,glow};
  }
  // Four tones for the ground, a light and a dark wash, then verge and road.
  const palettes=[
    null,
    ['#367963','#65b85a','#2c916c','#82b74d','#d4f66c','#155258','#88974a','#dcb46b'],
    ['#643546','#bb7353','#813f36','#4e3446','#ffa550','#342342','#573339','#b67044'],
    ['#394658','#85807b','#525469','#564c65','#c1d3bb','#212b42','#354152','#8b8785'],
    ['#301d37','#593044','#231c36','#5e2834','#ed461d','#190e2b','#24172e','#66404c'],
    ['#17aaad','#6ce3d1','#0fa0b6','#39c3ce','#97ffff','#047c9b','#b4824c','#deb065'],
    ['#241d59','#4860a6','#563474','#302959','#669afa','#170c3e','#29204f','#8d91cc']
  ];
  // Thin irregular plates under the ruins, basalt field, and temple.
  function paving(c,b,id,w,h,rng){
    const {path,grad,line}=b;
    if(id===6){
      const radius=45,d=radius*Math.sqrt(3);
      for(let col=0;col<=w/(radius*1.5)+1;col++)for(let row=-1;row<=h/d+1;row++){
        const x=col*radius*1.5,y=(row+col%2*.5)*d;
        c.save();c.translate(x,y);
        const hex='M44 0L22 38H-22L-44 0L-22 -38H22Z';
        path(hex,grad(-20,-38,23,38,rng()<.5?'#77b4ff31':'#e1aaff29','#10093544'),'#17114f9c',1.7);
        line('#90bffe79',1.3,-42,0,-21,-36,20,-36);
        if(rng()<.085){
          c.scale(.82,.82);path(hex,null,'#ffdd9e70',1.6);
          path('M0 -24L5 -6L18 0L5 5L0 24L-5 5L-18 0L-5 -6Z','#d6ddff9e','#e6b96489',2);
        }
        c.restore();
      }
      return;
    }
    if(id===3){
      for(let row=0;row<h/54+1;row++){
        for(let x=-(row%2)*44;x<w;x+=88){
          const y=row*54;
          c.save();c.translate(x,y);
          path('M5 0H80L87 5V46L81 53H8L1 47V6Z',grad(0,0,68,54,'#d6e8ef24','#17193326'),'#17273775',2.5);
          line('#fdf8dc42',1.7,4,42,4,7,9,3,78,3);
          if(rng()<.26)line('#22213787',1.9,18,1,28,17,25,22,42,30,39,47);
          if(rng()<.33)path('M1 20Q17 35 27 30L22 42L44 53H9L1 47Z','#2639475c');
          c.restore();
        }
      }
      return;
    }
    for(let i=0;i<1750;i++){
      c.save();c.translate(w*rng(),h*rng());c.rotate(rng()*.8-.4);
      const s=.3+rng()**2*1.45;c.scale(s,s*(.4+rng()*.6));
      const plate='M-48 -8L-31 -32L19 -35L53 -2L33 26L-19 34L-42 15Z';
      path(plate,grad(0,-32,0,25,'#fec3a717','#150f2b30'),'#110d2052',1.9);
      line('#ffa86c3a',1.3,-47,-8,-30,-31,18,-34);
      c.restore();
    }
  }
  // Fissures have a dark raised lip on ore seams and a hot centre in the rift.
  function fissures(c,b,id,w,h,rng){
    const {path,glow,oval}=b,lava=id===4;
    for(let i=0;i<(lava?79:65);i++){
      let x=rng()*w,y=rng()*h;
      const angle=rng()*tau,spine=new Path2D();
      spine.moveTo(x,y);
      for(let j=0;j<8;j++){
        const a=angle+rng()*2-1,d=16+rng()*38;
        x+=Math.cos(a)*d;y+=Math.sin(a)*d;spine.lineTo(x,y);
        if(j===2||j===5){
          const u=x+Math.cos(a+1.4)*27,v=y+Math.sin(a+1.4)*27;
          spine.lineTo(u,v);spine.lineTo(u+Math.cos(a)*21,v+Math.sin(a)*21);spine.moveTo(x,y);
        }
        if(lava&&j%2===0)glow(x,y,78,62,'#ff3d1367');
        if(!lava&&j%3===0)oval(x-6,y+7,12,6,'#ed8a3762',a);
      }
      const size=1+rng()**2*(lava?6:3);
      path(spine,null,'#1b132884',size*3+2);
      path(spine,null,lava?'#db3820':'#623532',size*2);
      path(spine,null,lava?'#ff8b18':'#e78344',size);
      path(spine,null,lava?'#ffed77':'#fed582',size*.37);
    }
  }
  function shore(c,b,w,h,rng){
    const {path,line,oval,grad,glow}=b;
    // Broad bands of shallow tidal pools. All water on this ground is fordable.
    for(let i=0;i<3200;i++){
      const x=rng()*w,y=rng()*h;
      line('#d6ffff66',1+rng()*2,x,y,x+4+rng()*21,y-1);
    }
    const sand=new Path2D();
    for(let i=0;i<63;i++){
      const x=rng()*w,y=rng()*h,rx=104+rng()*139,ry=76+rng()*100;
      const phase=rng()*tau;
      for(let j=0;j<84;j++){
        const a=tau*j/84,r=1+.13*Math.sin(3*a+phase)+.07*Math.sin(5*a-phase)+.042*Math.sin(8*a);
        const px=x+Math.cos(a)*r*rx,py=y+Math.sin(a)*r*ry;
        if(j===0)sand.moveTo(px,py);
        else sand.lineTo(px,py);
      }
      sand.closePath();
    }
    c.save();
    path(sand,null,'#bfffff42',63);path(sand,null,'#c2ffff66',34);
    path(sand,null,'#fff4c492',19);
    path(sand,null,'#fff8dd',6);
    c.setLineDash([6,6,24,5,13,2]);path(sand,null,'#ffffffa9',12);c.setLineDash([]);
    // Paint all the sand last, so the tide only traces the outer coastline.
    path(sand,grad(0,0,w,h,'#ffc985','#ffdf9b','#eaab67','#ffe1a6'));
    c.clip(sand);
    for(let i=0;i<420;i++){
      const x=w*rng(),y=h*rng(),r=26+rng()*68;
      glow(x,y,2*r,r,i%2?'#fff8b56a':'#ce814542');
      oval(x,y,r,r*.09,'#fff5c453',-.15);
    }
    c.restore();
  }
  function roads(c,b,map,rng,p){
    const {path,line,oval,glow}=b,id=map.region;
    const road=new Path2D(),steps=[];
    // Preserve every junction. Sample the tangent for planks, rails and inlays.
    for(const points of map.paths){
      if(points.length<2)continue;
      road.moveTo(...points[0]);
      let spare=0;
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[x2,y2]=points[i];
        road.lineTo(x2,y2);
        const a=Math.atan2(y2-y,x2-x),d=Math.hypot(x2-x,y2-y);
        for(;spare<d;spare+=17)steps.push([x+Math.cos(a)*spare,y+Math.sin(a)*spare,a]);
        spare-=d;
      }
    }
    const bay=id===5,mine=id===2,star=id===6,forest=id===1;
    for(const [width,tint] of [[108,p[6]+'4c'],[94,p[6]+'83'],[84,p[6]],[75,p[7]]])path(road,null,tint,width);
    if(star||id===3){
      path(road,null,star?'#e6b688':'#b1afaf',77);path(road,null,p[6],71);
      path(road,null,p[7],63);
    }
    if(bay)path(road,null,'#864a37',79);
    for(let i=0;i<steps.length;i++){
      const [x,y,a]=steps[i];
      c.save();c.translate(x,y);c.rotate(a);
      if(mine||bay){
        const r=bay?36+rng()*5:27;
        const half=bay?8:5;
        c.rotate(rng()*.05-.025);
        c.fillStyle=i%3?(bay?'#cf894e':'#6d3731'):(bay?'#dc995f':'#975040');
        c.fillRect(-half,-r,half*2,r*2);
        line(bay?'#ffc980':'#d78647',2,-half+1,-r,-half+1,r);
        line('#5625337d',1.5,1,-r*.7,-1,-7,2,r*.8);
        for(const d of [-1,1])oval(0,d*(bay?29:21),1.75,1.75,'#523238');
      }else if(star||id===3){
        if(i%2===0)line(p[6]+'b3',1.7,0,-30,0,30);
        if(i%2===0)line('#ffffff54',1.6,2,-29,2,29);
        if(star&&i%4===1)path('M-12 0L0 -6L12 0L0 6Z','#4c4785','#ffe490',2);
        if(id===3&&i%3===0)line('#454554a6',1.7,0,0,14,0,11,6,25,3,34,5);
      }else{
        const r=16+rng()*23;
        glow(0,0,r,37,forest?'#ffda8c97':'#ff936d25');
        if(i%2)oval(0,7,5,2.7,forest?'#97602854':'#220e2f52');
        if(i%2===0)oval(0,-7,5,2.7,forest?'#97602854':'#220e2f52');
      }
      if(!bay)for(const sign of [-1,1]){
        const dy=sign*(39+rng()*10),r=3+rng()*6;
        if(!star&&id!==3)glow(0,dy,25,23,p[6]+'b0');
        if(!star&&rng()<.5){
          oval(0,dy,r,r*.45,'#24142746');
          oval(-1,dy-1,r*.7,r*.29,'#ffe7b875');
        }
      }
      c.restore();
    }
    if(mine){
      // Negative-space pair of steel rails with timber sleepers showing through.
      for(const [x,y,a] of steps){
        c.save();c.translate(x,y);c.rotate(a);
        for(const d of [-15,15]){
          line('#301e2b',6,-9,d,10,d);line('#878395',4,-9,d,10,d);line('#ffe3b3',1.6,-9,d-1,10,d-1);
        }
        c.restore();
      }
    }
    for(const [x,y,r] of map.plazas){
      glow(x,y,r*1.28,r*1.1,p[7]+'cf');glow(x,y,r,r*.7,p[7]+'b7');
      if(!forest){
        oval(x,y,r*.68,r*.52,p[7]+'72',0,p[6]+'7a',4);
        oval(x,y,r*.63,r*.48,null,0,'#fff0c35c',2);
      }
    }
  }
  function camp(c,b,map,p){
    const {path,line,oval,grad}=b,{x,y,r}=map.entry;
    const trim=map.region===4?'#ffb246':map.region===3?'#e2def4':'#ffe9a7';
    c.save();c.translate(x,y);
    const size=(r||125)*.62;c.scale(size/78,size/78);
    oval(0,0,78,78,p[6]+'bb',0,p[6],5);
    oval(0,0,74,74,grad(0,-70,0,70,p[7]+'e0',p[6]+'af'),0,trim,2);
    oval(0,0,60,60,null,0,trim+'99',2);
    for(let i=0;i<16;i++){
      c.rotate(tau/16);
      if(i%4===0)path('M-8 -45L0 -72L8 -45L0 -35Z',trim+'bd',p[6],2);
      else if(i%2===0)path('M-5 -55L0 -70L5 -55L0 -46Z',trim+'a3');
      else line(trim+'bd',2,0,-72,0,-65);
    }
    oval(0,0,23,23,null,0,trim+'bd',2);
    c.restore();
  }
  function ground(map){
    const {width:w,height:h,region:id}=map;
    const p=palettes[id],rng=seeded(8353+id*511),surface=document.createElement('canvas');
    surface.width=w;surface.height=h;
    const c=surface.getContext('2d',{alpha:false}),b=brush(c),{oval,line,glow,grad}=b;
    c.fillStyle=grad(0,0,w*.63,h,...p.slice(0,4));c.fillRect(0,0,w,h);
    for(let i=0;i<265;i++){
      const x=rng()*w,y=rng()*h,r=93+rng()*272;
      glow(x,y,r*1.26,r*.83,p[4+i%2]+'74');
    }
    if(id===5)shore(c,b,w,h,rng);
    if(id===3||id===6||id===4||id===2)paving(c,b,id,w,h,rng);
    if(id===2||id===4)fissures(c,b,id,w,h,rng);
    if(id===1)for(let i=0;i<2300;i++){
      const x=w*rng(),y=h*rng();
      oval(x,y,12+rng()*30,6+rng()*10,i%2?'#205e481c':'#dbff8b1a',-.23);
      for(let j=-1;j<=1;j++){
        const px=x+j*3;
        line(i%3?'#216a4a85':'#dbff8d99',1+rng()*2,px,y,px+j*4,y-4-rng()*6);
      }
    }
    if(id===6)for(let i=0;i<60;i++){
      let x=w*rng(),y=h*rng();
      for(let j=0;j<6;j++){
        const a=rng()*tau,nx=x+Math.cos(a)*72,ny=y+Math.sin(a)*72;
        line('#a1dbff86',1.4,x,y,nx,ny);
        glow(x,y,12,12,'#71faffc0');oval(x,y,2,2,'#fff9c2');
        x=nx;y=ny;
      }
    }
    roads(c,b,map,rng,p);
    camp(c,b,map,p);
    // Surface grain and a few glints at world scale, never redrawn per frame.
    for(let i=0;i<7800;i++){
      const x=w*rng(),y=h*rng(),s=.4+rng()**3*2.7;
      oval(x,y,s*1.45,s*.63,i%3?'#ffffde50':'#110d2940',-.35);
      if(i%50===0){
        const shine=id===4?'#ffc74a':id===1?'#ffff8d':'#f4ffff';
        line(shine,1.3,x-3,y,x+3,y);line(shine,1.3,x,y-4,x,y+4);
      }
    }
    return surface;
  }
  const ink='#281b31',bark='#45242a';
  const gems=[
    null,['#e2ffa4','#5ed891','#10705a'],['#fff590','#ff893b','#963334'],
    ['#eafaff','#b1bed7','#375778'],['#fff686','#ff5614','#a10b36'],
    ['#eafffe','#28efd5','#1177ac'],['#fff6ff','#c76dff','#5927c9']
  ];
  function crystal(c,b,x,y,s,rotation,id){
    const {path,line,grad}=b,[light,mid,dark]=gems[id];
    c.save();c.translate(x,y);c.rotate(rotation);c.scale(s,s);
    path('M-8 -4L-8 -26L1 -37L10 -27L7 -5L0 0Z',grad(-4,-33,3,-2,light,mid,dark),ink,2.4);
    path('M-8 -26L1 -37L10 -27L0 -22Z',light);
    path('M0 -22L10 -27L7 -5L0 0Z',dark+'a0');
    line('#ffffffcd',1.75,-7,-26,0,-22,8,-26);
    line(light,1.6,0,-20,0,-6);
    c.restore();
  }
  function rock(c,b,id,v){
    const {path,line,grad,glow}=b;
    const surface=[
      null,['#d6efaa','#6c8f7f','#314b5a'],['#f8b381','#975643','#4c3040'],
      ['#e9dec9','#9296ac','#494763'],['#cc6f65','#563d56','#1e1735'],
      ['#ffe3a6','#bf876b','#665277'],['#cecdfd','#736caf','#363369']
    ][id];
    function lump(x,y,s){
      c.save();c.translate(x,y);c.scale(s,s);
      path('M-27 -9L-21 -28L-11 -35L16 -33L26 -15L24 -7L2 0L-17 -1Z',
        grad(-6,-30,3,0,...surface),ink,2.5);
      path('M-21 -28L-11 -35L16 -33L7 -21L-9 -19Z',surface[0]);
      path('M7 -21L16 -33L26 -15L24 -7L4 -1Z',surface[2]+'dc');
      line('#fff5d082',2,-19,-26,-10,-20,4,-22);
      line(ink+'86',1.6,-3,-17,-9,-10,-7,-4);
      c.restore();
    }
    lump(2,-6,1.06);
    glow(-2,-26,36,32,gems[id][1]+'ce');
    crystal(c,b,-2,-16,.88+v*.065,.05+v*.07,id);
    crystal(c,b,-7,-18,.68,-.68,id);
    crystal(c,b,10,-13,.54,.79,id);
    lump(-22,-1,.6);lump(21,0,.7);
    if(id===1)path('M-36 -12Q-35 -26 -17 -22Q-5 -27 -3 -14Q-13 -17 -13 -9Q-24 -15 -30 -9Z',
      grad(-23,-23,-23,-8,'#e3f760','#348350'),'#215339',1.5);
    if(id===4)line('#ff9720',2,16,-20,13,-15,22,-11,17,-7);
    crystal(c,b,-3,1,.54,-.28,id);
  }
  function greenery(c,b,x,y,s,palette){
    const {path,grad,oval}=b;
    c.save();c.translate(x,y);c.scale(s,s);
    path('M-33 -1Q-39 -14 -24 -19Q-26 -28 -11 -27Q-1 -37 11 -26Q26 -29 26 -15Q38 -11 32 -1Q36 9 21 10Q15 21 0 14Q-9 24 -21 14Q-35 16 -33 -1Z',
      grad(-8,-28,4,16,...palette),ink,2.4);
    path('M-32 -7Q-31 -16 -22 -17Q-20 -28 -10 -24Q-1 -36 12 -23Q24 -29 23 -12Q17 -19 10 -12Q-1 -18 -8 -11Q-20 -15 -24 -6Z',palette[0]+'99');
    path('M-28 7Q-22 10 -15 2Q-5 10 6 4Q20 12 33 -4Q33 10 21 10Q14 20 0 13Q-9 23 -21 13Z',palette[2]+'b3');
    for(const [x,y] of [[-21,-8],[7,-18],[-9,2],[19,-1],[-7,-21]]){
      oval(x,y,4.4,2.5,palette[0],-.6);
      oval(x+5,y,3,1.8,palette[0],.47);
    }
    c.restore();
  }
  const foliage=[
    null,['#e0f750','#55b73e','#066351'],['#ffcb58','#d35733','#7e2732'],
    ['#f0f4d9','#9b99b4','#414569'],['#ffb934','#f73722','#741543'],
    ['#c5fa3f','#31b563','#006c5e'],['#faafff','#8b5dea','#373099']
  ];
  function bush(c,b,id,v){
    const {oval}=b;
    greenery(c,b,-3,-14,.8,foliage[id]);
    greenery(c,b,14,-10,.48,foliage[id]);
    const fruit=id===4?'#ffda44':id===6?'#48fff2':'#ff435a';
    for(let i=0;i<7;i++){
      const x=i*6-19,y=-11-(i*13+v*9)%17;
      oval(x,y,4.7,4.5,fruit,0,'#541f3d',1.6);
      oval(x-1,y-1.6,2,1.24,'#fff2ce',-.42);
    }
  }
  function stump(c,b,id){
    const {path,line,grad,oval}=b;
    path('M-23 -2L-14 -12L-14 -23H15L15 -14L22 -5L17 -4L10 -8L8 0L-3 -2L-13 0L-10 -7Z',
      grad(-17,0,14,0,bark,'#cf8154',bark),ink,2.6);
    oval(0,-22,15.5,6.5,'#ffce80',0,bark,3);
    oval(0,-22,8.5,3,null,0,'#a2542a',1.6);
    line('#653631',1.8,-11,-28,-6,-23);
    if(id===1||id===5)greenery(c,b,15,-4,.24,foliage[id]);
  }
  function tree(c,b,id,v){
    const {path,oval,grad,line,glow}=b;
    const flip=v%2?-1:1;
    c.save();c.scale(flip,1);
    if(id===5){
      // Bent palm with banded bark, split fronds and coconuts.
      path('M-16 -1Q11 -35 -16 -93L-5 -97Q25 -38 13 -9L24 -1L2 -6L-4 0Z',
        grad(-12,-38,18,-46,'#6c352b','#fec065','#8a492b','#452133'),ink,3);
      for(let i=0;i<8;i++){
        const x=6-Math.pow(i/7,2)*15,y=-13-10*i;
        line('#60352c',3,x-8,y+1,x+5,y+4);
        line('#ffcd83',1.5,x-7,y-1,x+4,y+2);
      }
      c.translate(-8,-95);
      for(const [a,s] of [[-2.3,.84],[-1.6,.69],[-.74,.85],[-.02,1.04],[.44,.96],[2.93,.84],[2.37,.81]]){
        c.save();c.rotate(a);c.scale(s,s);
        path('M-5 2Q23 -29 59 9Q39 1 34 6L33 1L28 8L25 3L22 11Q9 12 -5 2Z',
          grad(11,-11,15,11,'#dbf653','#39b249','#005f5c'),'#184441',2.8);
        path('M0 2Q22 -9 48 3',null,'#d8f45b',1.9);c.restore();
      }
      for(const [x,y] of [[-8,7],[6,10],[-2,17]]){
        oval(x,y,7,8,grad(x-2,y-7,x+2,y+7,'#f4af5c','#8d422d',bark),.2,bark,2);
        oval(x-2,y-3,2.5,1.5,'#ffe4ac');
      }
      c.restore();return;
    }
    const ghost=id===3,lava=id===4,star=id===6;
    const wood=ghost?['#484464','#bac1ca','#696790','#2e254a']:lava?['#31162e','#914139','#512336','#251936']:
      star?['#58347a','#fff8aa','#c37472','#462169']:['#572930','#d48b49','#8a5033','#442032'];
    const trunk=grad(-13,-20,13,-20,...wood);
    const trunkShape='M-27 -1L-16 -14L-9 -43L-19 -58L-37 -67L-47 -87L-36 -77L-28 -74L-32 -96L-23 -72L-7 -61L-9 -75L-4 -100L-17 -113L-14 -128L-10 -116L1 -109L15 -133L6 -100L8 -78L26 -90L32 -113L34 -91L45 -95L31 -83L13 -65L6 -49L10 -17L26 -2L6 -8L3 1L-9 -7Z';
    path(star?'M-27 -1L-14 -14L-8 -53H8L10 -17L26 -2L6 -8L3 1L-9 -7Z':trunkShape,trunk,ink,3);
    path('M-20 -7L-7 -34L-5 -52L-2 -36L-7 -11L-9 -14Z',wood[1]);
    line(wood[0],2.2,3,-21,-1,-41,3,-54);
    if(ghost||lava){
      const light=ghost?'#72ffeb':'#ff9726';
      path('M-5 -12L-2 -25L-6 -36L3 -53L-2 -32L2 -28Z',light);
      line(light,1.7,0,-66,17,-79,26,-86);
      for(const [x,y] of [[-32,-77],[31,-99],[-5,-115],[10,-58]]){
        glow(x,y,26,28,ghost?'#94ffd57a':'#ff261295');
        if(ghost){
          line(ink,1.3,x,y,x,y+16);
          oval(x,y+17,4,5,light,0,'#254755',1.3);
          oval(x-1,y+15,1.8,2.6,'#ffffde');
        }else{
          path('M'+x+' '+y+'q-9 -6 3 -19q-2 8 3 10q6 11 -6 9',grad(x,y-17,x,y,'#ff3512','#ffd74e'));
          oval(x+1,y-4,2,4,'#fffab1');
        }
      }
      if(ghost){
        path('M-10 -65L-16 -71L-24 -70L-21 -64L-14 -61Z','#e8d5b3',ink,2);
        oval(-16,-67,1.7,1.6,ink);
      }
    }else if(id===2){
      function cap(x,y,s){
        c.save();c.translate(x,y);c.scale(s,s);
        oval(0,0,45,14,grad(0,-8,0,15,'#b65429','#ffd27a','#b9502e'),0,bark,2.4);
        for(let i=-4;i<=4;i++)line('#8c3929',1.8,i*2,-4,i*9,12-i*i*.3);
        path('M-47 -1Q-38 -38 -4 -39Q29 -41 46 -1Q7 -14 -47 -1Z',grad(-4,-40,1,-1,'#fff295','#fe993c','#cd3526','#7b2d31'),ink,3);
        path('M-46 -1Q-2 -13 46 -1',null,'#ffdc79',3);
        for(const [i,j,r] of [[-25,-22,5],[9,-30,6],[24,-17,4],[-7,-14,3],[-33,-12,2]]){
          oval(i,j,r*1.48,r*.75,'#ffe6ac',i*.02);
        }
        c.restore();
      }
      cap(2,-96,1);cap(-24,-63,.5);cap(23,-73,.6);
    }else if(star){
      for(let i=0;i<3;i++){
        c.save();c.translate(0,-47-i*29);
        const s=1-i*.18;c.scale(s,s);
        path('M0 -48L24 -18L45 -1L25 -2L32 9L9 3L0 14L-9 3L-33 9L-25 -2L-45 -1L-19 -23Z',
          grad(-2,-35,2,11,'#f7befe','#9662f4','#392e9f'),ink,3.8);
        path('M-42 -2L-24 -3L-30 7L-9 1L0 12L10 1L30 7L23 -3L42 -2',null,'#ffd591',2.8);
        crystal(c,b,0,3,.48,0,6);c.restore();
      }
      glow(1,-123,33,36,'#78ffffbb');
      path('M0 -145L5 -129L16 -125L4 -121L0 -106L-4 -121L-15 -125L-5 -129Z','#fffdb8','#895a91',2);
    }else{
      for(const [x,y,s] of [[-21,-71,.91],[22,-85,.89],[-11,-108,1],[12,-70,.72],[-1,-91,.83]]){
        greenery(c,b,x,y,s,foliage[1]);
      }
      for(const [x,y] of [[-34,-74],[-28,-78],[23,-58],[8,-106],[-14,-92]]){
        oval(x,y,3.3,3.7,'#ff7633',0,'#872e29',1.5);oval(x-1,y-1,1.3,1.4,'#fff6bf');
      }
    }
    c.restore();
  }
  function scatter(c,b,id,v){
    const {path,line,oval,glow}=b;
    const a=v*.4-.6;
    c.save();c.scale(v%2?-1:1,1);
    oval(0,-1,16,4,'#2719363d');
    if(id===1){
      for(let i=-2;i<=2;i++)line('#236741',2.4,0,0,7*i,-3-((i+3)*7+v)%10);
      for(let i=0;i<2;i++){
        const x=i*11-6,y=i*4-10;
        for(let j=0;j<5;j++)oval(x+4*Math.cos(j*tau/5),y+4*Math.sin(j*tau/5),2.9,2.4,v===1?'#ffd3de':'#fffee3');
        oval(x,y,2.4,2.4,'#ffae27');
      }
    }else if(id===3){
      c.rotate(a);c.translate(0,-3);
      path('M-9 -3Q-19 -11 -16 -3Q-18 4 -10 0L8 0Q14 5 14 0Q17 -7 9 -3Z','#e9dec3','#463b53',1.6);
      if(v%2){
        oval(0,-7,8,7,'#fff6d6',0,'#443455',1.5);
        oval(-3,-6,2.3,2.7,ink);oval(3,-6,2.3,2.7,ink);
      }
    }else if(id===5){
      if(v%2){
        path('M0 -16L4 -8L13 -7L5 -3L7 4L0 0L-8 4L-5 -4L-14 -7L-3 -9Z','#ff7748','#bb4a31',1.5);
        oval(0,-6,2,2,'#ffd68d');
      }else{
        path('M-5 0Q-21 -15 -6 -15Q2 -21 8 -14Q19 -12 5 0Z','#fff2c8','#aa704e',1.5);
        for(let i=-1;i<=1;i++)line('#ffa67f',1.5,0,-1,i*7,-13);
      }
    }else{
      for(let i=0;i<3;i++)oval(i*8-10,-4+i,5,3,i%2?'#645371':'#343550',a,ink,1);
      if(v!==3){
        glow(3,-9,18,14,gems[id][1]+'99');
        crystal(c,b,3,0,.44,a,id);crystal(c,b,7,1,.3,.8,id);
      }
    }
    c.restore();
  }
  function lamp(c,b,id){
    const {path,grad,oval,line,glow}=b;
    const [light,mid]=gems[id];
    const post=grad(-8,0,8,0,'#482838','#ad7162','#462737');
    path('M-11 1L-11 -8L-4 -12L-4 -43H5V-12L11 -8V1Z',post,ink,2.7);
    line('#e4a359',3,-6,-15,6,-15);
    glow(0,-53,42,42,mid+'99');
    if(id===3||id===4||id===6){
      crystal(c,b,0,-42,.87,0,id);
      path('M-16 -58L-5 -47L0 -43L5 -47L16 -58L9 -38H-9Z','#db9550',ink,2.5);
      line(light,2,-7,-41,7,-41);
    }else{
      path('M-9 -38L-12 -62H12L9 -38Z',grad(0,-60,0,-37,light,'#fffddd',mid),ink,3);
      path('M-16 -61L-7 -71L0 -74L8 -71L16 -61Z',post,ink,2.7);
      line('#ffce70',2.7,-13,-62,13,-62);
      line('#954828',1.7,0,-60,0,-40);
      oval(0,-73,3,3,'#fdbb42',0,ink,1.5);
    }
  }
  function fence(c,b,id){
    const {path,line,grad,oval}=b;
    const iron=id===3||id===4||id===6;
    const tone=iron?'#766580':'#b56736',rim=iron?'#afa6c4':'#eca35f';
    for(const y of [-24,-11]){
      line(ink,10,-43,y,43,y);
      line(tone,6,-43,y,43,y);
      line(rim,2,-42,y-2,42,y-2);
    }
    for(const x of [-33,0,33]){
      c.save();c.translate(x,0);
      path('M-6 0V-34L0 -40L6 -34V0Z',grad(-6,0,6,0,tone,rim,tone,ink),ink,2.6);
      line(ink,4,-6,-30,6,-30);line(rim,2,-6,-30,6,-30);
      if(iron)path('M0 -47L7 -36L0 -30L-7 -36Z',gems[id][1],ink,2);
      for(const y of [-23,-10])oval(0,y,1.75,1.75,'#faf3c7',0,bark,1);
      c.restore();
    }
  }
  // Landmarks fit a 148 x 175 sprite with the foot of the plinth at (0,0).
  function landmark(c,id,b){
    const {path,oval,line,grad,glow}=b;
    const ink='#21182e',bone='#fff4cb',gold='#ffce57',dark='#472335';
    const fill=(d,f,s=ink,w=2.5)=>path(d,f,s,w);
    const disc=(x,y,r,f,s=ink,w=1.7)=>oval(x,y,r,r,f,0,s,w);
    const paint=(x,y,z,t,...colors)=>grad(x,y,z,t,...colors);
    const brass=paint(-38,-63,38,-40,'#9c4926','#ffb230','#fff49d','#f19923','#ab4127');
    function pair(draw){
      c.save();draw();c.scale(-1,1);draw();c.restore();
    }
    function glint(x,y,r,color){
      c.save();c.translate(x,y);c.scale(r,r);
      path('M0 -1Q.1 -.1 .7 0Q.1 .1 0 1Q-.1 .1 -.7 0Q-.1 -.1 0 -1',color);
      c.restore();
    }
    function skull(){
      fill('M-20 6C-31 -2 -25 -24 0 -24C25 -24 31 -2 20 6L15 7L13 18L-13 18L-15 7Z',
        paint(-6,-23,3,18,'#ffffed','#ecd69d','#b08a6b'));
      pair(()=>{
        oval(10,-3,7,7.7,ink,.33);
        line(ink,2,5,18,5,12);
      });
      path('M-3 8L0 1L3 8Z',ink);
      path('M-19 -10Q-13 -22 1 -21Q-9 -18 -19 -10','#fff');
    }
    c.save();
    if(id===1){
      // A crooked chimney and overlapping spotted cap over a hollow stem.
      oval(0,-4,57,12,'#20543a');
      oval(-4,-8,54,10,'#70aa38');
      fill('M24 -114L25 -142L22 -146L23 -151L42 -151L42 -144L38 -141L41 -102Z',
        paint(23,0,41,0,'#974337','#e77d4c','#823431'));
      line('#ffd098',2,24,-145,39,-145);
      line('#884030',2,26,-137,39,-137);
      fill('M-48 -5Q-24 -38 -40 -88L34 -87Q23 -30 45 -8Q0 3 -48 -5Z',
        paint(-41,0,40,0,'#a45d3e','#ffcf85','#fff0b7','#f9c479','#a85a44'));
      fill('M-36 -65Q-12 -52 31 -62L36 -90L-41 -91Z','#955041',dark,1.5);
      fill('M-17 -5L-18 -34C-18 -53 16 -53 16 -35L16 -5Z',
        paint(-17,0,16,0,'#754225','#d48a44','#864427'),dark,4);
      for(const x of [-9,1,10])line('#773e26',1.4,x,-7,x,-40);
      disc(-1,-33,8,'#ffb726',dark,2.4);
      disc(9,-19,2.7,gold);
      line('#753421',2,-7,-33,5,-33);
      line('#753421',2,-1,-39,-1,-27);
      pair(()=>{
        oval(25,-32,7,10,'#ffb217',0,dark,2.8);
        oval(25,-34,5,6,'#fff881');
        line(dark,1.8,19,-32,31,-32);line(dark,1.8,25,-42,25,-22);
        glow(25,-32,19,20,'#ffb62575');
      });
      oval(0,-82,64,17,'#ffbc72',0,ink,3);
      for(let i=-6;i<=6;i++)line('#cd754c',2,i*7,-87,i*10,-76+.22*(36-i*i));
      fill('M-65 -83C-60 -107 -34 -107 -27 -139C-17 -160 12 -155 22 -135C35 -106 60 -110 65 -84Q65 -72 39 -79Q13 -74 -11 -81Q-32 -76 -47 -80Q-63 -71 -65 -83Z',
        paint(-12,-151,5,-75,'#ff9f60','#fa4436','#bf1930','#721b38'),ink,3);
      path('M-63 -83Q-42 -100 -28 -109Q-20 -119 -12 -135Q-17 -103 -63 -83','#ff7950');
      for(const [x,y,r,a] of [[-12,-136,9,-.58],[12,-124,6,.44],[-26,-103,7,-.44],[0,-98,11,.1],[34,-98,9,.52],[-47,-88,5,0],[52,-88,4,0]]){
        oval(x,y,r,r*.71,'#ffc978',a);oval(x-1,y-2,r*.93,r*.59,bone,a);
      }
      pair(()=>{
        path('M32 -77Q51 -69 39 -53Q31 -40 50 -37Q61 -37 57 -54',null,'#185c33',3);
        for(const [x,y,a] of [[37,-62,.7],[48,-66,-.72],[52,-37,-.6],[40,-48,.8],[34,-16,.6],[46,-19,-1],[52,-11,-.4],[26,-10,-.45]]){
          oval(x,y,9,4,'#90d539',a,'#1a592a',1.7);
        }
        disc(40,-16,4,'#fff378','#f08b20');
        glint(55,-61,6,'#fff485');
      });
      oval(-2,-4,21,4,'#c1a47c',0,dark,1.6);
      glow(-1,-33,27,24,'#ffc42877');
    }else if(id===2){
      // A braced drift entrance with ruby ore between the sleepers.
      fill('M-67 -16L-62 -62L-48 -75L-53 -100L-27 -135L-12 -128L10 -150L42 -123L46 -87L64 -74L69 -12L49 1L-53 1Z',
        paint(-35,-130,38,-12,'#b56c53','#693936','#42303f','#281d37'),ink,3);
      path('M-53 -98L-27 -134L-13 -126L9 -148L39 -123L6 -130L-5 -114L-26 -121Z','#e5925e');
      path('M-34 -11V-63Q0 -116 34 -63V-11Z','#150f23');
      glow(0,-24,36,28,'#fa670cb0');
      for(let i=0;i<6;i++){
        const w=7+5*i;
        line('#280e19',6,-w,-36+8*i,w,-36+8*i);
        line('#a5592d',3,-w,-37+8*i,w,-37+8*i);
      }
      pair(()=>{
        line(ink,6,6,-33,21,4);line('#bbac95',3,6,-33,21,4);
        fill('M32 -91L52 -90L49 -8L30 -8Z',paint(31,0,51,0,'#85422c','#d58140','#7c3825'));
        line('#6b2f1a',1.7,39,-59,36,-15);
        fill('M5 -81L16 -88L46 -52L43 -40Z','#b05c2f');
        for(const y of [-46,-15]){
          fill('M30 '+y+'h21v8h-21Z','#65595f',ink,2);
          disc(41,y+4,2,'#f4bd7d',dark,1);
        }
        for(const [x,y,a] of [[52,-4,-.3],[57,-3,.4],[28,-1,.08]]){
          c.save();c.translate(x,y);c.rotate(a);
          fill('M-7 -3L-9 -19L0 -30L6 -20L6 -6Z','#d54920',ink,2);
          path('M-7 -18L0 -29L-2 -8Z','#ffa52e');
          line('#ffeb80',1.7,-6,-18,0,-27);c.restore();
        }
      });
      fill('M-54 -100L53 -98L56 -76L-56 -78Z',paint(0,-100,0,-76,'#ffbd63','#bb612c','#78332a'));
      line('#ffb14d',2,-49,-94,46,-92);
      for(const x of [-44,44])disc(x,-86,4,'#737283');
      disc(0,-96,29,'#723c31',ink,3);
      disc(0,-96,24,'#382634','#e89438',2);
      pair(()=>{
        line(ink,9,-19,-74,12,-109);line('#e39145',5,-19,-74,12,-109);
        fill('M-12 -125Q19 -125 26 -89L8 -106Z',paint(0,-125,0,-89,'#fff7cb','#b9c3cc','#5b5064'),ink,2);
      });
      fill('M-11 -59H8L5 -43H-7Z','#ffb32a');
      line(dark,2,0,-65,0,-60);
      glow(-2,-53,31,28,'#ff8a0cd9');
      oval(-2,-51,4,6,'#fff9ae');
    }else if(id===3){
      // Broken sepulchre flanked by the last spires of the old city.
      const stone=paint(-51,-120,26,-6,'#85828d','#494359','#211f35','#4f5061');
      pair(()=>{
        fill('M29 -11L34 -105L42 -112L48 -146L55 -113L60 -105L63 -24L57 -9Z',stone);
        path('M47 -132L42 -110L37 -103H46Z','#b4a89e');
        line('#232035',6,35,-95,59,-95);line('#a09092',2,36,-98,58,-98);
        fill('M43 -40V-79L49 -88L54 -78V-42Z','#0b132c');
        line('#58f6d6',2,49,-75,49,-61);
        glow(49,-68,18,26,'#24f5b699');
      });
      fill('M-50 -5L-52 -47L-39 -95L0 -133L39 -95L52 -47L50 -5Z',stone);
      fill('M-52 -86L-15 -136L-10 -131L1 -146L52 -86L44 -80L0 -125L-45 -79Z','#9a8490',ink,3);
      line('#d5bba9',2,-49,-86,-15,-133);
      fill('M-62 -22L-45 -38L45 -38L62 -22V-8L53 0H-53L-62 -8Z',stone);
      line('#a0909e',3,-59,-22,59,-22);
      for(let i=-3;i<=3;i++){
        const x=i*15;
        line('#151932',2,x,-20,x-2,-1);
        glint(x+6,-12,6,'#3bcaa2');
      }
      c.save();c.translate(0,-67);c.scale(1.87,1.87);skull();c.restore();
      pair(()=>{
        path('M32 -82C52 -96 39 -123 22 -122C55 -142 74 -87 44 -72Z',paint(0,-124,0,-72,'#fff1b4','#e4b180','#865f55'),ink,2.4);
        glow(18,-70,24,26,'#19f5c9c9');
        oval(18,-71,4,7,'#61ffda');glint(18,-71,6,'#fff');
        fill('M35 -2L41 -19L51 -21L62 -33L68 -6L63 0Z',stone);
        path('M37 -5L44 -18L51 -19L61 -30L54 -11Z','#958998');
      });
      line('#68454e',2,-6,-110,-1,-100,-8,-94,-3,-88);
      glow(0,-12,37,17,'#24f5b680');
    }else if(id===4){
      // Volcanic glass and an oversized, ember-lit sword.
      const basalt=paint(-16,-71,2,-7,'#90414a','#512438','#22182e');
      oval(0,-9,66,15,'#98251a',0,ink,2);
      oval(0,-9,61,11,'#ff7815');
      oval(0,-8,55,7,'#ffed55');
      pair(()=>{
        fill('M16 -16L28 -64L54 -89L52 -67L46 -46L65 -53L62 -24L45 -7Z',basalt);
        path('M22 -32L33 -65L50 -84L41 -64L44 -51Z','#f34e1a');
        line(gold,1.6,32,-56,37,-66,49,-80);
        path('M42 -27L61 -48L58 -31Z','#be3419');
        fill('M35 -90Q43 -106 42 -114Q56 -99 45 -90L38 -86Z','#ff5d10','#a9291c',1.5);
        path('M40 -88L45 -103L47 -92Z','#ffdf26');
      });
      glow(0,-69,69,75,'#ff5d0ddb');
      fill('M-18 -108H18L15 -55L0 -19L-15 -55Z',
        paint(-18,0,18,0,'#ffefbb','#fe8b3b','#7b1526','#bb2118','#ff8b22','#fff599'),ink,3);
      path('M-9 -99L0 -44L9 -99L0 -89Z','#ffbc24');
      path('M-3 -82L0 -56L4 -82L0 -78Z','#fff8b4');
      fill('M-6 -107V-148H6V-107Z','#963534');
      for(let y=-141;y<-116;y+=7)line('#ffb234',3,-6,y,6,y-4);
      fill('M0 -162L10 -151L0 -141L-10 -151Z',brass);
      disc(0,-151,4,'#fa4529');
      fill('M-39 -128L-20 -112L0 -116L20 -112L39 -128L35 -105L18 -98L0 -86L-18 -98L-35 -105Z',brass,ink,3);
      pair(()=>{
        path('M15 -106L35 -119L29 -108L22 -105Z','#b53315');
        line('#fff7ac',2,15,-109,23,-110,36,-123);
      });
      fill('M0 -120L12 -106L0 -91L-12 -106Z','#ef3514');
      path('M0 -115L8 -106L0 -97L-7 -106Z',gold);
      glint(0,-106,9,'#fff');
      fill('M-57 -8L-46 -29L-31 -32L-22 -49L19 -50L39 -29L49 -28L58 -8L38 3H-34Z',basalt,ink,3);
      path('M-41 -24L-23 -48L19 -48L35 -28L14 -33L-4 -28L-23 -34Z','#b33c29');
      oval(0,-43,21,4,'#ff6808');
      oval(0,-43,14,1.8,'#fff39d');
      for(const [x,y,u,v] of [[-9,-40,-25,-14],[13,-42,37,-18],[4,-36,1,-7]]){
        line('#ff450b',5,x,y,u,y+7,u-8,y+10,u,v);
        line('#ffcf24',2,x,y,u,y+7,u-8,y+10,u,v);
      }
      glow(0,-41,44,13,'#ff7c0659');
    }else if(id===5){
      // The wreck lists to port over shallow turquoise surf.
      oval(1,-6,68,13,'#1489a2');
      oval(0,-8,59,11,'#74e6d3');
      c.save();c.translate(-3,-9);c.rotate(-.16);
      line(ink,11,4,-20,4,-144);line('#995a35',6,4,-20,4,-144);
      line('#ffe29b',2,2,-20,2,-144);
      fill('M6 -145Q23 -152 35 -139Q46 -130 58 -134L47 -124L53 -112Q39 -108 28 -119Q20 -126 6 -120Z','#29233a');
      c.save();c.translate(23,-134);c.rotate(.31);c.scale(.35,.35);skull();c.restore();
      line('#4b2526',2,-49,-34,4,-128,58,-43);
      line(ink,9,-41,-103,47,-103);line('#a85b36',4,-42,-104,47,-104);
      fill('M-35 -102H40Q25 -80 38 -57L27 -58L21 -71L19 -55L-2 -58L-10 -77L-13 -58L-40 -55Q-52 -78 -35 -102Z',
        paint(0,-102,0,-54,'#dfad72','#ffefb2','#e6b87d','#b0734b'));
      path('M-36 -101L-21 -101Q-33 -76 -25 -58L-40 -56Q-51 -76 -36 -101M7 -101H21Q9 -77 19 -56L6 -58Q-5 -81 7 -101','#c73631');
      line('#fff4c8',2,-35,-98,36,-98);
      fill('M-62 -56L-30 -42L6 -40L11 -30L14 -41L52 -50L65 -57Q62 -24 38 -1Q0 7 -38 -3Q-55 -22 -62 -56Z',
        paint(-8,-50,-1,4,'#d28441','#99502f','#5f2e29','#382135'),ink,3);
      path('M-58 -42Q0 -19 61 -42M-50 -23Q0 -8 53 -24M-42 -10Q0 0 44 -11',null,'#432435',2);
      line('#f9ba4a',3,-60,-53,-31,-40,5,-38);
      line('#ffdfa3',3,16,-39,51,-48,62,-54);
      for(const x of [-38,-14,12,36]){
        const y=-19-Math.abs(x)*.23;
        disc(x,y,7,ink,'#a36131',3);
        oval(x-1,y,5,5,'#ff9c24');oval(x-2,y-2,3,2,'#fff792');
      }
      c.restore();
      line(ink,8,47,-44,54,-15);
      line('#98a1b1',4,47,-44,54,-15);
      disc(46,-46,6,'#975731','#26213a',3);
      line('#292438',6,39,-34,59,-39);
      path('M38 -19Q56 4 67 -28L59 -20M38 -19L41 -11',null,ink,6);
      path('M38 -19Q56 4 67 -28M39 -34L59 -39',null,'#acb6c2',2.7);
      path('M-67 -6Q-61 -15 -49 -8Q-43 -3 -32 -5Q-50 1 -56 -5Q-61 -9 -67 -6M-21 2Q-10 -4 2 1Q16 4 30 -2Q13 7 0 3Q-11 0 -21 2M49 1Q59 -8 69 -6L60 -2Z','#edfffd');
    }else if(id===6){
      // An armillary sphere suspended above the temple's marble terrace.
      const marble=paint(-35,-43,32,-12,'#a3afff','#fcf5ff','#a8b1ec','#6960ac','#4a367b');
      const trim=paint(-40,-134,38,-55,'#b66031','#ffe677','#fff7bd','#ef9926','#fcdb66');
      glow(0,-93,70,68,'#6c63ffdf');
      fill('M-62 -10L-52 -26L0 -37L52 -26L62 -10L46 1L0 6L-46 1Z',marble);
      fill('M-58 -21L-49 -32L0 -42L49 -32L58 -21L42 -11L0 -5L-42 -11Z',trim);
      oval(0,-26,52,13,marble,0,ink,2);
      oval(0,-30,46,11,'#47349e',0,bone,2);
      pair(()=>{
        fill('M25 -27Q43 -45 36 -88L49 -109L54 -80L47 -27L37 -21Z',marble);
        fill('M33 -81L49 -112L59 -78L46 -69Z',trim);
        path('M41 -81L48 -98L53 -80L46 -75Z','#6642d2');
        line('#ffdb71',3,44,-67,41,-36);
        disc(37,-31,5,'#633cd6',bone,2);
        glint(47,-83,7,'#bdfcff');
      });
      fill('M-23 -31L0 -55L23 -31L0 -21Z',trim);
      disc(0,-93,53,'#282577dc',ink,3);
      disc(0,-93,51,null,trim,6);
      disc(0,-93,43,null,'#b9c7ff',1);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        line('#ffe888',1.7,47*Math.cos(a),-93+47*Math.sin(a),42*Math.cos(a),-93+42*Math.sin(a));
      }
      oval(0,-93,65,23,null,-.51,ink,6);
      oval(0,-93,65,23,null,-.51,trim,3.6);
      oval(0,-93,61,19,null,.6,'#94caff',1.8);
      disc(0,-93,26,'#5845c9','#7ae9ff',2);
      glow(0,-93,43,44,'#38feffed');
      fill('M0 -134L9 -102L36 -93L9 -85L0 -52L-9 -85L-36 -93L-9 -102Z',trim,'#5a3096',2);
      glint(0,-93,33,'#fffea3');glint(0,-93,25,'#fff');
      fill('M0 -162L10 -146L0 -132L-10 -146Z',trim);
      disc(0,-146,4,'#53fdff','#594199',1);
      for(const [x,y] of [[-50,-66],[48,-121],[-31,-117],[27,-68]]){
        glow(x,y,13,13,'#5ff7fffc');glint(x,y,8,'#fff');
      }
      disc(0,-28,8,'#6446e8',gold,2);
      glint(0,-28,7,'#c4ffff');
    }
    c.restore();
  }
  const sizes={pine:[132,160],rock:[96,76],stump:[68,42],bush:[76,57],lamp:[94,106],fence:[110,65],drift:[50,37],landmark:[162,190]};
  const draw={pine:tree,rock,bush,lamp,stump,fence,drift:scatter};
  const sprites=new Map();
  let active=0;
  function prop(c,kind,variant,id,time=0){
    if(!palettes[id]||!Object.hasOwn(sizes,kind))return false;
    if(active!==id){sprites.clear();active=id}
    const v=variant&3,key=kind+v,[w,h]=sizes[kind];
    if(!sprites.has(key)){
      const sprite=document.createElement('canvas');
      sprite.width=w*2;sprite.height=h*2;
      const ctx=sprite.getContext('2d'),b=brush(ctx);
      ctx.scale(2,2);ctx.translate(w/2,h-10);
      if(kind==='landmark')landmark(ctx,id,b);
      else draw[kind](ctx,b,id,v);
      sprites.set(key,sprite);
    }
    c.drawImage(sprites.get(key),-w/2,10-h,w,h);
    if(kind==='landmark'||kind==='lamp'){
      c.save();
      const {glow,oval}=brush(c);
      const lum=gems[id][0],alpha=c.globalAlpha;
      if(kind==='lamp')glow(0,-52,23+Math.sin(time*4)*3,23,lum+'73');
      else for(let i=0;i<9;i++){
        const phase=(i*.618+time*.19)%1;
        const x=Math.sin(i*19)*62+Math.cos(time+i)*5,y=-13-phase*132;
        c.globalAlpha=alpha*Math.sin(phase*Math.PI);
        glow(x,y,9,9,lum+'bd');oval(x,y,1.8,1.8,'#fffed4');
      }
      c.restore();
    }
    return true;
  }
  window.RegionArt={ground,prop};
})();
