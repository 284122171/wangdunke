// World-space spell art. Timelines are local to a cast and use seconds, never frame counts.
(() => {
  'use strict';
  const {sin,cos,PI}=Math, tau=2*PI;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const out=t=>1-(1-clamp(t))**3;
  const noise=i=>{const n=sin(618.33*i+12.77)*4519.07;return n-Math.floor(n)};
  const paths=new Map();

  function brush(c) {
    c.lineJoin=c.lineCap='round';
    function path(d,color,edge,w=1) {
      if(!paths.has(d))paths.set(d,new Path2D(d));
      const p=paths.get(d);
      if(color){c.fillStyle=color;c.fill(p)}
      if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
    }
    function grad(x,y,u,v,...colors) {
      const g=c.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function oval(x,y,w,h,color,edge,size=1) {
      c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
      if(color){c.fillStyle=color;c.fill()}
      if(edge){c.lineWidth=size;c.strokeStyle=edge;c.stroke()}
    }
    function line(points,...strokes) {
      c.beginPath();c.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      for(let j=0;j<strokes.length;j+=2){
        c.strokeStyle=strokes[j];c.lineWidth=strokes[j+1];c.stroke();
      }
    }
    function glow(x,y,w,h,color) {
      c.save();c.translate(x,y);c.scale(w,h);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    }
    function star(x,y,r,color,edge) {
      c.save();c.translate(x,y);c.scale(r,r);
      path('M0 -1Q.08 -.08 .77 0Q.08 .08 0 1Q-.08 .08 -.77 0Q-.08 -.08 0 -1Z',color,edge,.1);
      c.restore();
    }
    return {path,grad,oval,line,star,glow};
  }

  // A ribbon has two curved edges, pinched tips, and a thicker leading shoulder.
  function ribbon(c,r,head,length,width,color,rough=0) {
    c.beginPath();
    const steps=rough?64:40;
    for(let i=0;i<=steps;i++){
      const f=i/steps, a=head-length*f, d=r+width*.28*sin(PI*f);
      c.lineTo(d*cos(a),d*sin(a));
    }
    for(let i=steps;i>=0;i--){
      const f=i/steps, a=head-length*f;
      const flicker=rough*(.5+.26*sin(f*35)+.13*sin(f*59)+.11*noise(i));
      const d=r-width*Math.pow(sin(PI*f),.63)*(1.12-.85*f+flicker);
      c.lineTo(d*cos(a),d*sin(a));
    }
    c.closePath();c.fillStyle=color;c.fill();
  }

  function flames(b,t,r,angle,span,n) {
    const {c,path}=b;
    for(let i=0;i<n;i++){
      const a=angle-span*noise(i), f=(t*1.7+noise(i+41))%1;
      const d=r*(.77+.26*noise(i+14))+f*34;
      c.save();c.translate(cos(a)*d,sin(a)*d-f*f*32);
      c.rotate(a+.7);c.scale(1-f,1-f);
      path('M-2 0L6 -3 15 0 4 2Z',i%2?'#fff592':'#ff8520','#ed4019',1.5);
      c.restore();
    }
  }

  function cleave(b,t,e){
    const {c,line,star,path,grad,glow,motion}=b;
    const a=Math.atan2(e.dy,e.dx), h=a-1.35+2.85*out(t*1.51), sweep=Math.min(2.65,9*t);
    const r=104+14*out(t);
    c.translate(0,-31);
    c.scale(1,.88);
    ribbon(c,r+4,h,sweep,54,'#b035245e',.44);
    ribbon(c,r+2,h,sweep,38,'#f66413dd',.57);
    ribbon(c,r,h,sweep,26,'#ffbd1c',.55);
    ribbon(c,r-1,h,sweep*.95,14,'#ffffc5');
    ribbon(c,r+8,h-.19,sweep*.72,3.7,'#fff8ac');
    ribbon(c,r-29,h-.32,sweep*.63,6,'#ffe655');
    if(motion)flames(b,t,r,h,sweep,21);
    c.rotate(h);
    glow(r-16,0,51,35,'#ff9817da');
    line([17,1,60,1],'#944621',10,'#ffbe2d',6,'#fff6c5',2);
    path('M54 -7Q83 -4 124 5Q106 15 54 7Z',grad(54,-7,54,9,'#ff6f09','#ffe461','#fff','#fff9bc'),'#cb480f',1.5);
    path('M46 -17L59 -10 65 0 59 10 46 17 52 0Z','#ffd233','#a74620',2);
    ovalGem(b,56,0);
    star(117,6,19,'#fff','#ffc124');
  }

  function ovalGem({oval},x,y){
    oval(x,y,5,5,'#a23319','#fff8af',2);oval(x-1,y-1,2,2,'#fff5c7');
  }

  function inferno(b,t) {
    const {c,path,glow,grad,star,motion}=b;
    const head=t*9.6,r=68+133*out(t*3.2);
    glow(0,-14,r*1.27,r,'#ff651f54');
    c.translate(0,-17);c.scale(1,.9);
    for(let j=0;j<2;j++){
      const a=head+j*PI;
      ribbon(c,r+9,a+.06,3.64,68,'#b31a348a',.55);
      ribbon(c,r+4,a,3.44,55,'#f43418',.69);
      ribbon(c,r+1,a,3.25,39,'#ff8517',.83);
      ribbon(c,r-3,a,3.07,27,'#ffd735',.45);
      ribbon(c,r-7,a,3,14,'#fffad3');
      ribbon(c,r+16,a-.34,2.56,5,'#ffb525');
      ribbon(c,r-66,a+.12,2.96,19,'#ff6416cc',.55);
      ribbon(c,r-65,a,2.58,6,'#fff07a');
      if(motion)flames(b,t,r,a,PI,39);
      // Twin firebirds lead the sweep. Wing feathers stream opposite the turn.
      c.save();c.rotate(a);c.translate(r-16,0);c.rotate(PI/2);
      glow(0,0,78,65,'#ffbc19df');
      path('M23 -6Q17 -19 -11 -15L-3 -21Q-30 -20 -64 -41L-52 -21L-82 -32Q-71 -7 -14 5Q-35 9 -63 1Q-44 24 -3 17Q12 16 17 2L33 3Z',
        grad(2,-31,2,17,'#d62c19','#ff7711','#ffe338','#fa550f'),'#ab2521',1.5);
      path('M25 -3Q12 -17 -15 -10L-9 -6L-51 -25Q-45 -14 -24 -8L-62 -18Q-44 -1 -12 1L-38 10Q-1 18 9 1L14 -3Z','#fff490');
      path('M-33 -5Q-8 2 17 -5Q12 1 3 2L-12 8L-7 3Z','#fff');
      path('M10 -8L18 -7 12 -4Z','#762037');
      star(23,-2,11,'#fff8b5');c.restore();
    }
    if(motion&&r>116){
      for(let i=0;i<6;i++){
        c.save();c.rotate(i*PI/3+head*1.11);c.translate(r-87,0);c.rotate(.5);
        path('M-30 0L-18 -2L-20 -12L-9 -5L17 -6L41 0L17 6L-9 5L-20 12L-18 2Z',
          grad(-23,0,30,0,'#e63115','#ff8913','#ffeb7a'),'#ce371a',1.4);
        path('M-8 0L18 -4L39 0L17 1Z','#fff');
        c.restore();
      }
    }
    if(motion){
      for(let i=0;i<11;i++){
        const a=head*.61+i*tau/11,d=r*(.46+.23*noise(i+8));
        star(cos(a)*d,sin(a)*d-27*t,3+8*noise(i),'#ffec6b','#e65b15');
      }
    }
  }

  function bolt(b,t,e){
    const {c,line,glow,star,oval,motion}=b;
    const frame=Math.floor(t*14);
    function fork(x,y,u,v,seed,split) {
      const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)||1;
      const steps=Math.max(4,Math.ceil(d/26)),points=[x,y];
      for(let j=1;j<steps;j++){
        const f=j/steps,s=seed*33+j+frame*.33;
        const jitter=(noise(s)-.5)*Math.min(45,d*.32);
        const xx=x+dx*f-dy*jitter/d,yy=y+dy*f+dx*jitter/d;
        points.push(xx,yy);
        if(split&&motion&&j%3===2)fork(xx,yy,xx+130*(noise(s+55)-.5),yy+27+43*noise(s+5),s,false);
      }
      points.push(u,v);
      if(split)line(points,'#4541e934',29,'#34218abc',10,'#6460ff',8,'#32deff',5,'#ffffff',3);
      else line(points,'#7160fbcc',4,'#e3fdff',1.6);
    }
    const points=e.targets.length?e.targets:[e];
    for(let i=0;i<points.length;i++){
      const f=clamp((t-i*.07)*10);
      if(!f)break;
      const target=points[i],last=points[i-1];
      const x=target.x-e.x,y=target.y-e.y-26;
      const u=i?last.x-e.x:x+55,v=i?last.y-e.y-26:y-970;
      fork(u,v,u+(x-u)*f,v+(y-v)*f,i+1,true);
      glow(x,y,48,52,'#4122f7cc');
      glow(x,y,37,37,'#50edfffc');
      oval(x,y+21,39*f,13*f,null,'#392cafb8',3);
      oval(x,y+21,38*f,13*f,null,'#9dffff',1.5);
      c.save();c.translate(x,y);c.rotate(.5+frame*.08);
      star(0,0,f*(28+6*sin(frame*3)),'#fff','#68cbff');
      c.rotate(.69);star(0,0,f*19,'#eafaff');c.restore();
    }
  }

  const sigils=[
    'M-4 -6L0 -10 4 -6 0 -2Z M0 -2V8L4 4',
    'M-5 6L0 -9 5 6M-4 2H4',
    'M-4 -6V1L0 5 4 1V-6M0 -9V9',
    'M0 9V-8L5 -4 0 1M-5 -4L0 1'
  ];
  // The two counter-rotating bands stay on the ground plane.
  function seal(b,r,a,base,light,n) {
    const {c,oval,path,glow}=b;
    c.save();c.scale(1,.69);c.rotate(a);
    glow(0,0,r*1.18,r*1.18,base+'71');
    oval(0,0,r,r,base+'33',base+'99',5);
    for(const k of [1,.94,.71,.675])oval(0,0,k*r,k*r,null,light,k===1?2.7:1.35);
    for(let i=0;i<n;i++){
      c.rotate(tau/n);c.save();c.translate(0,-r*.82);c.scale(r/93,r/93);
      path(sigils[i%4],null,base,4.4);
      path(sigils[i%4],null,light,1.93);
      c.restore();
    }
    c.rotate(-2*a);
    for(let i=0;i<6;i++){
      c.rotate(PI/3);c.save();c.scale(r,r);
      path('M-.34 -.58L0 -.39 .34 -.58M0 -.63L.05 -.52 0 -.45 -.05 -.52Z',null,light,.015);
      path('M0 -1.08L.035 -.99 0 -.91 -.035 -.99Z',light,base,.013);
      c.restore();
    }
    c.restore();
  }

  function crystal(b,x,y,h,w,angle) {
    const {c,grad,path}=b;
    c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);
    path('M0 0L-1 -.16 -.84 -.67 .18 -1 .89 -.65 1 -.17Z',
      grad(-1,-.5,.9,-.37,'#4473c4','#0baad9','#bffeff','#1374d5'),'#2151a1',.065);
    path('M-.84 -.67L.18 -1 .89 -.65 .16 -.57Z','#ccffff');
    path('M.18 -1L-.21 -.63 -.84 -.67Z','#fff');
    path('M.16 -.57L.89 -.65 1 -.17 .34 -.1Z','#1664d0bd');
    path('M.16 -.57L.89 -.65 1 -.17Z','#58dfff');
    path('M-.84 -.67L-.21 -.63 .13 -.1Z','#60ecff');
    path('M-.21 -.63L.16 -.57 .35 -.09Z M-.78 -.5L.47 -.33 -.77 -.42Z','#fff');
    c.restore();
  }

  function blizzard(b,t){
    const {c,oval,glow,star,motion}=b;
    const r=150*out(t*5), lift=out((t-.12)*4), burst=out((t-.56)*2.5);
    seal(b,r,t*.8,'#164cc3','#a0ffff',18);
    glow(0,-32,133,112,'#29ceffaf');
    oval(0,0,r*.87,r*.57,null,'#d6feff',2);
    if(!lift)return;
    for(let i=-3;i<=3;i++){
      const a=i*.49;
      const x=sin(a)*(82+burst*37),y=-cos(a)*34;
      crystal(b,x,y,(67+40*noise(i))*lift,14+7*noise(16+i),a*.49);
    }
    c.save();
    c.globalAlpha*=1-clamp((t-.54)*7);
    for(const side of [-1,1])crystal(b,side*27,14,96*lift,23,side*.5);
    crystal(b,0,19,155*lift,33,-.08);
    star(-3,20-130*lift,18,'#fff','#81ffff');c.restore();
    for(let i=-2;i<=2;i++){
      const a=i*.65;
      crystal(b,sin(a)*86,cos(a)*52,(26+24*noise(i))*lift,13,a*.56);
    }
    if(motion)for(let i=0;i<26;i++){
      const a=i*tau/26,d=31+burst*(66+45*noise(i));
      const x=d*cos(a),y=d*sin(a)*.62-53*lift-57*burst;
      if(burst)crystal(b,x,y,12+noise(98+i)*17,4+noise(i)*5,a+4*burst);
      else star(cos(a)*r*.94,sin(a)*r*.63-15*t,4+noise(i)*8,'#fff','#2790cc');
    }
  }

  function mend(b,t) {
    const {c,path,oval,grad,star,glow,motion}=b;
    const r=105*out(t*3.8);
    c.save();c.scale(1,.67);
    glow(0,0,127,127,'#00ba65b8');
    oval(0,0,r,r,'#00946642','#047961',4);
    oval(0,0,r,r,null,'#e7ff8b',2);
    c.rotate(t*1.53);
    for(let j=0;j<2;j++){
      c.rotate(-t*2.8);c.scale(.84,.84);
      c.globalAlpha*=.88;
      for(let i=0;i<8;i++){
        c.rotate(PI/4);c.save();c.translate(0,-29);c.scale(r/95,r/95);
        path('M0 0Q-30 -22 0 -72Q30 -22 0 0Z',
          grad(0,-65,0,0,j?'#fffd84':'#a5ff57','#28d989','#038f6677'),'#005f55',2.3);
        path('M0 0Q-3 -38 0 -72Q24 -28 0 0Z','#beffb881','#f8ffb4',1.3);
        c.restore();
      }
    }
    c.restore();
    glow(0,-47,57,76,'#9dff755c');
    for(let i=0;i<8;i++){
      const a=t*3+i*tau/8,f=motion?(t+noise(i))%1:.57;
      const x=cos(a)*r*.84,y=sin(a)*r*.5-96*f;
      if(i%2){
        c.save();c.translate(x,y);
        path('M-3 -9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z','#f7ffae','#0a845b',2);
        c.restore();
      }else star(x,y,12,'#fff9a3','#069263');
    }
    for(let i=0;i<2;i++){
      c.save();c.translate(0,-81*t-i*31);c.scale(1,.36);
      ribbon(c,60,8*t+i*PI,4.32,7,'#f4ff6c');
      ribbon(c,61,8*t+i*PI,4.3,3,'#fff');c.restore();
    }
  }

  function portal(b,t,e){
    const {c,line,grad,glow,star,motion}=b;
    const violet=e.type==='summon',r=(violet?60:48)*out(t*5);
    const base=violet?'#5818af':'#064a9b',light=violet?'#ffacff':'#61f9ff';
    seal(b,r,t*2.6,base,light,12);
    glow(0,-17,r*1.2,67,base+'69');
    glow(0,-24,r,65,light+'55');
    for(let i=0;i<8;i++){
      const a=i*tau/8+4*t,x=r*.75*cos(a),y=sin(a)*r*.45;
      const h=(violet?80:124)*sin(t*PI)*(.64+noise(i)*.66);
      line([x,y,x,y-h],grad(x,y,x,y-h,base+'93',light+'13'),11,
        grad(x,y,x,y-h,'#ffffff',light+'00'),2);
    }
    for(let i=0;i<3;i++){
      const f=(t*1.2+i/3)%1;
      c.save();c.translate(0,-f*(violet?71:115));c.scale(1,.53);
      ribbon(c,r*(1-f*.41),i*2+9*t,5.7,13,base+'ce');
      ribbon(c,r*(1-f*.41),i*2+9*t,5.45,7,light);
      ribbon(c,r*(1-f*.41),i*2+9*t,4.8,2,'#fff');c.restore();
    }
    if(motion)for(let i=0;i<19;i++){
      const a=i*3+t*5,f=(noise(i)+t)%1;
      star(r*cos(a),r*sin(a)*.48-98*f,3+noise(i-5)*8,i%2?'#fff':light,base);
    }
  }

  function ascend(b,t){
    const {c,path,line,grad,glow,star,oval,motion}=b;
    const y=-67-54*out(t*1.3);
    glow(0,-65,96,145,'#ffb21b6f');
    for(let i=-5;i<=5;i++){
      if(Math.abs(i)<2)continue;
      const h=out(t*4)*(110+84*noise(i));
      line([i*8,0,i*14,-h],grad(0,-h,0,0,'#ffdc2600','#ffc83396','#fff593aa'),10,
        grad(0,-h,0,0,'#fffdac00','#fff6a7','#ffc32e'),2);
    }
    oval(0,0,61,24,null,'#e17a1c',6);
    oval(0,0,61,24,null,'#fff963',3);
    c.save();c.translate(0,y);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);c.rotate(sin(6*t)*.17);
      path('M0 0Q39 -8 71 -36Q65 -15 46 -10L58 -12Q49 -1 34 -1L41 0Q32 11 4 8Z',
        grad(0,-22,0,10,'#fffbd6','#ffd537','#ff9426'),'#b25614',2);
      path('M13 3Q25 2 61 -25Q39 1 13 3Z','#fff9c7');
      c.restore();
    }
    path('M0 -24L26 2H13V14H-13V2H-26Z',grad(0,-22,0,14,'#fffdd2','#ffe238','#f87510'),'#9d481b',3);
    path('M-19 0L0 -19 19 0 0 -10Z','#fff');
    star(1,-20,13,'#fff','#ffcf36');c.restore();
    if(motion)for(let i=0;i<20;i++)star(78*cos(i*5),-155*((noise(i)+t)%1),3+8*noise(i-7),'#fff47e','#da7625');
  }

  // Duration and the representative pose used when animation is disabled.
  const spells={
    cleave:[.34,.42,cleave],inferno:[.86,.48,inferno],bolt:[.55,.46,bolt],
    blizzard:[.91,.46,blizzard],mend:[.96,.46,mend],summon:[.86,.53,portal],
    ascend:[1.08,.54,ascend],warp:[.49,.44,portal]
  };
  window.createSpellFX=function(){
    const casts=[];
    function add({type,x,y,dx=1,dy=0,targets=[]}){
      if(!Object.hasOwn(spells,type))return;
      // Snapshot targets at impact. Their simulation objects may move or despawn.
      casts.push({type,x,y,dx,dy,targets:targets.slice(0,6).map(p=>({x:p.x,y:p.y})),age:0});
    }
    function draw(c,dt,motion=true){
      if(!casts.length)return;
      c.save();
      const b={...brush(c),c,motion};
      for(let i=casts.length-1;i>=0;i--){
        const e=casts[i],[duration,key,paint]=spells[e.type];
        const progress=(e.age+=dt)/(duration*(motion?1:.65));
        if(progress>=1){casts.splice(i,1);continue}
        if(progress===0)continue;
        c.save();c.translate(e.x,e.y);
        c.globalAlpha*=clamp((1-progress)*3.5)*(motion?1:.75);
        paint(b,motion?progress:key,e);
        c.restore();
      }
      c.restore();
    }
    return {add,draw,reset(){casts.length=0}};
  };

  // Four planted paws use diagonal trot pairs. Body, brush and ears follow the gait.
  window.drawSpirit=function(c,pose={}){
    const {dx=1,dy=0,moving=false,stride=0,time=0,attack=0}=pose;
    const run=moving?1:0,side=Math.min(1,Math.abs(dx));
    const step=sin(stride)*run,reach=cos(stride)*run,lunge=sin(PI*clamp(attack));
    const bob=run?1.8-3.5*step*step:.8*sin(3*time);
    const ink='#232957',violet='#6751cb',cyan='#68fffb',white='#f5ffff';
    c.save();
    const {path,grad,line,glow,star,oval}=brush(c);
    c.scale(dx<0?-1:1,1);
    glow(0,-20,55,41,'#7939f897');
    glow(0,-19,44,37,'#06faffbd');
    oval(0,-2,24,6,'#2c2e7157','#88fffd',1.2);
    const pelt=grad(0,-33,1,-12,'#c3fffc','#40d7ef','#565ec9','#382984');
    const flank=grad(0,-26,1,-7,'#31358d','#7d5ada','#91e7fe');
    const ice=grad(0,-32,0,-8,white,'#b8ffff','#7db1ee');
    const length=side*.33+.67;
    function paw(front,near){
      const sign=front===near?1:-1,up=Math.max(0,step*sign);
      const hip=(front?10:-12)*length+(near?3:-3)+3*lunge;
      const foot=hip+7*sign*reach+(front?6:-5)*lunge;
      const y=(near?-3:-6)-5*up;
      const pts=[hip,-19+bob,hip+(front?-1:4),-13+bob,foot-(front?1:3),y-5,foot,y];
      line(pts,ink,7.5,near?'#6858c4':'#39378b',5);
      oval(foot+1.1,y,4.5,2.6,near?'#9beeff':'#746dcc',ink,1.2);
      if(near)line([foot-1,y-3,foot+1,y-1],cyan,1.8);
    }
    paw(false,false);paw(true,false);
    c.save();c.translate(4*lunge,bob);
    c.save();c.translate(-13*length,-21);c.rotate(.25*sin(time*3.7)+.13*step-.24*lunge);
    path('M4 -3Q-2 -12 -13 -10Q-24 -9 -24 -20Q-32 -12 -28 -5L-32 -8Q-29 2 -20 3L-24 5Q-12 9 -3 2L1 4Z',
      grad(-21,-15,-8,9,white,'#22f5f8','#4368dd','#732cc5'),ink,1.5);
    path('M-3 -4Q-8 -9 -17 -8L-14 -6Q-26 -7 -24 -17Q-30 -9 -23 -5L-27 -5Q-19 2 -12 -3L-16 0Z',white);
    line([-8,-3,-14,0,-11,-3,-18,-1],cyan,1);
    c.restore();
    c.save();c.scale(length,1);
    path('M-18 -12Q-24 -31 -9 -29L4 -30L15 -37Q22 -28 18 -13L12 -9L1 -15Q-6 -12 -12 -14L-16 -10Z',pelt,ink,1.5);
    path('M-16 -24Q-8 -32 8 -27L3 -24L7 -22L-7 -23L-4 -26Z','#e1ffff');
    path('M-15 -15L-8 -23L-7 -19L2 -21L6 -15L-10 -14Z',flank);
    line([-13,-17,-8,-22,-9,-19,-4,-20],cyan,1.3);
    c.restore();c.restore();
    paw(false,true);paw(true,true);

    c.translate(12*length+6*lunge,-29+bob-3*lunge);
    c.rotate(-.16*lunge+.04*step);
    path('M-8 -4L-19 3L-12 4L-17 11L-11 10L-10 16L-6 13L1 21L5 16L8 19L12 8L9 -3Z',
      grad(-11,2,9,16,'#4e3dba','#696ede','#aaffff'),ink,1.4);
    path('M-9 -3L-11 6L-5 4L-7 10L-3 9L1 16L4 11L7 15L10 6L6 -1Z',ice);
    line([-9,4,1,10,10,6],ink,4,'#ffbd52',2.4);
    path('M2 7L6 11L2 16L-2 11Z','#6b25ba','#fff190',1.4);
    oval(1.8,10.5,1,1.7,white);
    c.translate(side*2,dy*3);c.rotate(dy*.15);
    const mask=grad(-3,-19,6,5,'#aaffff','#3cbde9','#4541ae','#39287e');
    path('M2 -10L10 -20L12 -7L10 0Z',mask,ink,1.4);
    path('M6 -9L9 -16L10 -8Z','#a05edf');
    path('M-13 1L-8 -8L-11 -22L-4 -18L1 -13Q10 -15 13 -5L18 -1L16 3L11 6L5 8L-2 6L-10 8L-8 4L-15 5Z',
      mask,ink,1.65);
    path('M-5 -9L-9 -19L-1 -13Z','#7327b0',cyan,1);
    path('M-11 -1L2 -6L-1 -2L6 1L10 -3L17 0L14 4L8 6L4 9L0 5L-6 6L-4 3L-11 3L-6 0Z',
      grad(0,-4,0,8,white,'#d6ffff','#77c2ef'));
    path('M-1 -13L-4 -8L3 -10L6 -6L7 -11L11 -7L9 -12L3 -13Z',cyan);
    if(dy>-.76){
      path('M-1 -6L7 -5L9 -1Q1 1 -1 -6Z','#191d53');
      path('M2 -5L7 -4L6 -2Q3 -1 2 -5Z',cyan);
      oval(5,-3.7,1,1.3,white);
      path('M13 -2L19 -2L17 1L14 1Z',ink);
      line([8,3,12,4,16,2],ink,1.1);
      path('M7 -9L9 -12L11 -9L9 -6Z','#ffdb5a','#743989',.85);
    }else{
      path('M-9 -8L1 -14L10 -11L14 -3L11 3L5 8L-5 4L-2 2L-9 1L-6 -3Z',mask);
      path('M-5 -6L5 -10L11 -6L7 -7L5 -4L1 -7Z',cyan);
    }
    if(attack>0){
      glow(12,-2,28,26,'#14fffcc0');
      star(13,-2,2+10*attack,'#ffffff',cyan);
    }
    for(let i=0;i<3;i++){
      const f=(time*.68+i/3)%1;
      star(-28-14*sin(f*4+i),20-f*28,1.8+2*sin(f*PI),cyan,violet);
    }
    c.restore();
  };
})();
