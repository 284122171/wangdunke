// The four infected share a walking rig. Paint the wool, steel and faces once,
// then pose the joints in world space each frame. The origin is between the boots.
(() => {
  'use strict';
  const ink='#162138', gold='#ffcf64', snow='#fff9e7';
  const coats={
    walker:{wool:['#52d6d6','#16758c','#123958'],skin:['#bdffcf','#61cbad','#377780'],scarf:'#df6038',eye:'#ffdf36'},
    runner:{wool:['#ff9661','#d63f33','#75203a'],skin:['#d6ff9c','#94dc70','#47886e'],scarf:'#ffb030',eye:'#d4ff34'},
    brute: {wool:['#ab8ee7','#644191','#292852'],skin:['#a8fffa','#66c0d4','#3a638b'],scarf:'#452954',eye:'#ff9231'},
    boss:  {wool:['#8976b1','#48335e','#201c3f'],skin:['#a9ffff','#4de4da','#266a86'],scarf:'#cb2844',eye:'#ff4836'}
  };
  const parts=new Map();

  // Transparent textures have a margin for antialiasing. All dimensions below
  // are logical world units, including each part's local pivot.
  function texture(x,y,w,h,draw) {
    const canvas=document.createElement('canvas');
    canvas.width=w*3;
    canvas.height=h*3;
    const c=canvas.getContext('2d');
    c.scale(3,3);
    c.translate(-x,-y);
    c.lineCap=c.lineJoin='round';
    function finish(fill,edge,line,path) {
      if(fill) { c.fillStyle=fill; path?c.fill(path):c.fill(); }
      if(edge) { c.lineWidth=line; c.strokeStyle=edge; path?c.stroke(path):c.stroke(); }
    }
    function shape(d,fill,edge=ink,line=1.1) {
      finish(fill,edge,line,new Path2D(d));
    }
    function oval(a,b,rx,ry,fill,edge,line=1) {
      c.beginPath();
      c.ellipse(a,b,rx,ry,0,0,Math.PI*2);
      finish(fill,edge,line);
    }
    function wash(a,b,u,v,...colors) {
      const g=c.createLinearGradient(a,b,u,v);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function pair(draw) {
      draw(1);
      c.save();
      c.scale(-1,1);
      draw(-1);
      c.restore();
    }
    const metal=wash(-9,-14,4,1,'#ecfaff','#84accf','#445477','#202941');
    const brass=wash(0,-13,0,-4,'#fff8b1','#fdb942','#b86334');
    const fur=wash(0,-12,0,3,'#fff','#f3e6ce','#aaa1a7');
    draw({c,shape,oval,wash,pair,metal,brass,fur});
    return ctx=>ctx.drawImage(canvas,x,y,w,h);
  }

  function outfit(kind) {
    const {wool,skin,scarf,eye}=coats[kind];
    const boss=kind==='boss', runner=kind==='runner', heavy=kind==='brute'||boss;

    const boot=texture(-7,-8,16,10,({shape,oval,wash})=>{
      shape('M-4-6H3L4-4Q8-4 7.5-1L6 0H-4.5Z',wash(-1,-6,0,0,'#97665c','#593543','#2e2232'));
      shape('M-5-1Q1 0 7-1V.2H-4Z',ink,null);
      shape('M-4.5-7L-.5-6L4-7V-4L-1-3L-5-4Z',heavy?'#abbcd6':'#f0ddbe',ink,.7);
      oval(4,-3,1.6,.55,'#ffc389');
      shape('M-2-4L-.6-5L.7-4',null,gold,.9);
    });
    const tail=texture(-28,-8,31,18,({shape})=>{
      shape('M2-3Q-9-1-15-5L-25-6L-21-1L-26 2L-17 1L-20 5Q-13 4-9 6L0 2Z',scarf);
      shape('M-2 0Q-9 2-16-3L-20-4L-17-.2L-12 1L-14 2L-6 4Z','#641f4688',null);
      shape('M-21-5L-16-4L-10-1',null,'#ffdd95',.9);
    });
    const body=[false,true].map(back=>texture(-19,-16,38,34,({shape,oval,wash,metal,fur})=>{
      if(boss) shape('M-12-10L-17 13L-11 11L-9 16L-2 12L11 15L10 11L17 14L12-10Z',
        wash(-14,-9,13,12,'#f14f4f','#a51a3f','#440f32'));
      shape('M-12-9Q0-15 12-9L14 11L9 10L8 15L4 11L0 14L-4 11L-9 14L-9 10L-14 12Z',
        wash(-7,-12,5,13,...wool),ink,1.4);
      shape('M-11-2L-5 6L-7 10L-11 5L-13 10Z',wool[2],null);
      shape('M9-2L12 8L9 7L7 3Z',wool[0],null);
      if(heavy) {
        shape('M-12-9L0-2L12-9L10 0L0 7L-10 0Z',metal);
        shape('M-10-4L0 1L10-4L9 0L0 5L-9 0Z',boss?'#e5a040':'#87adce',ink,.7);
        shape('M-3 0L0-3L3 0L0 4Z',boss?'#f73d4f':'#68feff',ink,.8);
      } else {
        shape('M-1-3V11',null,wool[0],1);
        shape('M-11-7L-7-8L9 6L5 8Z','#885343',ink,.8);
        shape('M-9-6L4 4',null,'#f3aa6e',.8);
        oval(3,-1,1,1,gold,ink,.5);
        shape('M-11 4L-6 3L-5 8L-10 9Z',wool[1],ink,.8);
        shape('M-10 5L-9 7M-8 5L-7 7',null,'#f6db9c',.6);
      }
      shape('M-13 3Q0 6 13 3L13 7Q0 11-13 7Z','#593648',ink,.85);
      shape('M-2.6 4H3V9H-2.6Z',gold,ink,.8);
      shape('M-1 5H2V7H-1Z','#875435',null);
      if(back) {
        shape('M-9-8Q-1-5 9-8V5L6 9H-7L-9 6Z',wash(0,-7,0,9,'#ae6748','#6d4143','#412b3c'));
        shape('M-8-4Q0-2 8-4L7 1L0 3L-8 1Z','#a95e47',ink,.85);
        shape('M-1-4H2V4H-1Z',gold,ink,.75);
      }
      shape('M-14-8L-10-13H11L14-7L12-2L9-4L8-1L1-3L-6 0L-10-4L-12-2Z',fur);
      shape('M-12-10Q0-4 13-10L12-5L5-2L-1-1L-11-5Z',scarf);
      shape('M-8-5L-2-3L7-4',null,'#ffe0b58c',1);
    }));
    const shoulder=heavy&&texture(-11,-14,22,23,({shape,oval,wash,metal})=>{
      if(boss) shape('M-2-4L-8-12L-7-4L-10-6L-9 1Z',wash(-7,-11,-6,0,'#e5ffff','#1d87b8'));
      shape('M-9 1Q-7-10 3-7L8 1L1 6L-8 5Z',metal);
      shape('M-8-1L1 1L6-2L8 1L1 6L-8 4Z',boss?gold:'#718eb1',ink,.9);
      oval(-5,1,1,1,'#fffabb',ink,.6);
      shape('M-5-4L0-6L4-4',null,'#e9ffff',1.2);
    });
    const fist=texture(-8,-9,17,18,({shape,oval,wash})=>{
      shape('M-6-4L-2-6L2-5L2 0L-2 2L-6 1Z',heavy?'#9ab6dc':'#fff5d6');
      shape('M-4-1L-4-4L-1-3Q2-5 4-3L5-1L6 2L5 5L3 3L2 6L0 4L-1 6L-5 3L-6 1Z',
        wash(-1,-4,1,5,...skin),ink,1);
      shape('M0 1L1 5M3 1L4 3M-3-2L-3 1L-1 1',null,skin[2],.8);
      oval(1,-2,1.8,.75,'#efffc9');
      if(boss) {
        shape('M-6-2L-1-4L4-3L5 0L0 2L-5 1Z',wash(-2,-4,2,1,gold,'#cc8839','#784735'),ink,.8);
        shape('M-3-2L0-3L2-1L0 1Z','#98433b',ink,.55);
        oval(-.4,-1.6,.7,.7,'#ffefa4');
      }
    });

    function head(yaw,snarl) {
      const back=yaw===3, side=yaw===2;
      return texture(-31,-28,62,49,({c,shape,oval,wash,pair,metal,brass,fur})=>{
        if(boss) pair(()=>{
          // Carved ice horns and hammered gold sockets.
          shape('M10-12L19-13L23-17L25-26L28-18L27-10L20-3L13-2Z',
            wash(19,-24,26,-5,'#f9ffff','#7af8ff','#298bd2','#2f4675'),ink,1.35);
          shape('M25-24L24-15L19-10L11-9L16-6L24-10L27-16Z','#c5fbff',null);
          shape('M18-5L26-13L27-17L26-11L21-6Z','#2368a9',null);
          shape('M14-13L19-14L23-6L17-2L13-6Z',brass,ink,.95);
          shape('M17-12L20-7',null,'#fff6a2',1.25);
        });
        // Worn fleece outline, broken locks of hair and frost-bitten ears.
        shape('M-13 9L-18 8L-17 4L-20 2L-18-3Q-20-8-14-12Q-9-18 0-16Q8-18 15-12Q20-8 18-4L20 0L17 5L18 9L14 8L12 12L8 10L5 13L0 11L-4 13L-8 10L-12 12Z',
          back?wash(0,-15,2,12,...wool):fur,ink,1.35);
        if(!back) {
          c.save();
          c.translate(side?4:yaw*2.1,.5);
          c.scale(side?.86:.99,1);
          shape('M-15-6Q-11-14 0-12Q16-12 16-2L15 5L13 8L10 11L6 12L2 14L-4 13L-8 11L-13 9L-14 5L-16 4Z',
            wash(0,-5,4,14,...skin),ink,1.45);
          shape('M-14-6Q-10-8-2-9L13-8L15-1L9-4L2-2L-4-4L-7-1L-11-3L-12 4L-15 1Z',skin[2],null);
          shape('M-13 5L-7 11L4 12L11 9L6 13L-3 13L-10 10Z',skin[2],null);
          shape('M-12-1Q-19-4-18 3L-15 6L-11 5',wash(-14,-2,-13,5,...skin),ink,.9);
          shape('M-16 1L-14 1L-13 4',null,skin[2],1);
          if(heavy) oval(-16,5,1.35,1.35,gold,ink,.7);
          shape('M-11-5L-13 3L-15 0L-17 1L-17-7L-11-12L8-11L14-7L13-2L10-5L6-3L5-5L-2-4L-6-1L-6-4Z',
            wash(-7,-9,2,1,'#779eb2','#394364','#242337'),ink,.85);
          c.translate(side?5:yaw*2.8,0);
          c.scale(side?.81:1,1);
          shape('M-10 6L-8 8L-10 9M-7 8L-8 10',null,'#316979',.75);
          shape('M-11 5L-8 6M8 6L11 5',null,'#c9fbea',.9);
          // Dark sockets trap the reflected light, leaving a hot central pupil.
          pair(sign=>{
            const far=side&&sign===1;
            const x=far?6:6.65;
            const r=far?3.6:heavy?5:4.6;
            c.save();
            c.translate(x,1.9);
            c.rotate(heavy?-.32:-.13);
            oval(0,.25,r+.8,5,'#21445a80');
            oval(0,0,r,4.5,'#11172e');
            const iris=c.createRadialGradient(0,0,.6,0,0,4.4);
            iris.addColorStop(0,snow);
            iris.addColorStop(.43,snarl?'#ff4e22':eye);
            iris.addColorStop(1,snarl?'#ff202000':eye+'00');
            oval(0,0,r,4.25,iris);
            oval(0,.05,snarl?2.4:1.9,snarl?2.85:2.35,snarl?'#fff39b':eye);
            oval(-.4,-.3,.93,1.38,'#ffffe5');
            if(heavy||snarl) shape('M-5-4L5-5L3-3L-4-1Z',ink,null);
            c.restore();
          });
          shape('M-1 5L0 3L1.4 5.6Z',skin[2],null);
          c.save();
          c.translate(.6,8);
          c.rotate(heavy?0:.095);
          c.scale(heavy?1.23:1,snarl?1.55:1);
          shape('M-6.1-.5Q0-3 6-.5L5 3Q1 5-5 3Z','#25192c',ink,.8);
          shape('M-3 3Q0 .5 3 3L0 3.8Z','#ca5a72',null);
          shape('M-5-.5L-2-1L-2.5 1.6L-4 2ZM.7-1L3-.6L2 1H.5Z',snow,null);
          if(heavy) shape('M-6 2L-5-3L-3 2ZM3 2L5-3L6 2Z',snow,'#594050',.45);
          c.restore();
          c.restore();
        } else {
          shape('M-14-2Q-8 7 3 6L11 4L6 9L-5 10L-13 6Z',wool[2],null);
          shape('M-7 5L-5 2L0 4L-3 8Z',wool[1],ink,.7);
          shape('M-6 5L-4 3M-4 7L-2 4',null,snow,.7);
        }

        if(heavy) {
          shape('M-18-1Q-19-18-4-19Q14-21 17-7L17 0L11-6L0-4L-13-7Z',metal,ink,1.4);
          shape('M-15-9L-9-16L0-18L12-13L-1-14L-9-12Z','#dbf6ff',null);
          shape('M-16-6L-10-12L-6-12L-10-7ZM8-13L13-10L15-6L9-7Z','#1e3252',null);
          shape('M-18-8L-12-9L0-7L12-9L18-8V-4L12-5L0-3L-12-5L-18-4Z',boss?brass:'#a4bdce');
          pair(sign=>{
            c.save();
            if(!back&&sign<0) c.translate(-yaw*1.1,0);
            shape('M-17-5L-13-5L-12 5L-15 9L-18 4Z',metal,ink,.9);
            oval(-14,-6.5,1.3,1.3,gold,ink,.7);
            shape('M-16 0L-15 5',null,'#9bd9ed',.7);
            c.restore();
          });
          c.save();c.translate(back?0:yaw*2.8,0);
          if(boss) {
            shape('M-7-14L-4-14L0-23L4-14L7-14L4-6L0-1L-4-6Z',brass,ink,1.15);
            shape('M0-15L3-9L0-5L-3-9Z',wash(1,-14,2,-5,'#ffd069','#ff3843','#971f42'),ink,.8);
            shape('M-1-10L0-13L1-10Z','#fff5b8',null);
          } else {
            shape('M-3-18L2-19L4-7L0-2L-4-7Z','#748da9',ink,.9);
            shape('M0-10L3-7L0-4L-3-7Z','#65ffff',ink,.8);
          }
          c.restore();
        } else {
          const cap=wash(-7,-19,2,-5,...wool);
          shape('M-17-6Q-17-19-5-19L3-20Q15-18 17-7L9-5L-3-6L-13-4Z',cap,ink,1.3);
          shape('M-13-11Q-12-16-4-17L2-18',null,wool[0],1.8);
          if(runner) {
            shape('M-15-12L-21-14L-18-16L-25-17L-19-20L-11-19L-5-16Z',cap);
            shape('M-17-8L15-9L18-4L-17-4Z','#602936');
            c.save();
            c.translate(back?0:yaw*2.7,-6.7);
            if(!back) pair(()=>{
              oval(6,0,5.8,4.35,'#874531',ink,1);
              oval(6,0,4.7,3.65,wash(4,-3,6,3,'#5fffef','#25788f','#203754'),gold,.85);
              shape('M3 1L6-2M6 1L8-1',null,'#dcfffb',.85);
            });
            c.restore();
          } else {
            shape('M-17-9Q-7-12 8-10L16-9L18-5L15-3Q-3-6-15-3L-18-4Z',cap,ink,1.15);
            shape('M-14-7L-14-5M-11-8L-11-6M-8-8L-8-6M7-8L7-6M10-8L10-6M13-7L13-5',null,wool[0],1);
            c.save();c.translate(back?0:yaw*3,-7);
            shape('M-3-3L3-3L3 3L-3 3Z','#e29a54',ink,.7);
            shape('M-1.5-1.5L1.5 1.5M-1.5 1.5L1.5-1.5',null,'#6c323a',.95);
            c.restore();
          }
          shape('M-13-14Q-10-19-6-18Q-4-21 1-19L7-18L9-15L4-16L2-14L-3-16L-7-14Z',snow,'#7eb4c5',.65);
        }
      });
    }
    const faces=[];
    function face(yaw,snarl) {
      const index=yaw+(snarl?4:0);
      return faces[index]||(faces[index]=head(yaw,snarl));
    }
    return {boot,body,shoulder,tail,fist,face};
  }

  function segment(c,x,y,u,v,width,color) {
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(u,v);
    c.lineWidth=width;
    c.strokeStyle=color;
    c.stroke();
  }
  function place(c,sprite,x,y,angle=0,sx=1,sy=sx) {
    c.save();
    c.translate(x,y);
    if(angle) c.rotate(angle);
    c.scale(sx,sy);
    sprite(c);
    c.restore();
  }
  window.drawWalker=function drawWalker(c,pose) {
    const {kind='walker',dx=0,dy=1,time=0,stride=0,moving=false,attack=0,hurt=0}=pose;
    if(!parts.has(kind)) parts.set(kind,outfit(kind));
    const art=parts.get(kind);
    const {wool}=coats[kind];
    const boss=kind==='boss', fast=kind==='runner', heavy=kind==='brute'||boss;
    const yaw=dy<-.78?3:dy<.26?2:dy<.9?1:0;
    const back=yaw===3, side=Math.abs(dx), width=boss?1.23:heavy?1.17:fast?.89:1;
    const gait=moving?Math.sin(stride):0, lift=moving?Math.cos(stride):0;
    const breath=Math.sin(time*(fast?4:2.8));
    // Pull the chest back and raise both claws before a short forward snap.
    const cock=Math.sin(attack*Math.PI), snap=Math.max(0,(attack-.68)/.32);
    const impulse=snap*snap*(3-2*snap);
    const thrust=impulse*9-cock*3-hurt*7;
    const sway=(1-side)*gait*(fast?1:1.7);
    const x=sway+side*((fast?4:1.7)+thrust);
    const y=-24+(moving?(gait*gait-.6)*(fast?3.6:2.3)+gait*(fast?0:1.1):breath*.55)
      +dy*thrust*.5+cock*2+hurt*1.5;
    const tilt=.055*gait+side*((fast?.19:.08)+.26*impulse-.13*cock-.27*hurt);
    c.save();
    c.lineJoin=c.lineCap='round';
    if(dx<0) c.scale(-1,1);

    function leg(sign) {
      const near=sign<0, swing=gait*sign, up=Math.max(0,lift*sign);
      const offset=sign*(6.6-4*side)*width;
      const ankleX=offset+swing*side*(fast?12:7)-side*up*2+side*impulse*4;
      const ankleY=dy*swing*(fast?5:3.5)-sign*side*1.4-up*(fast?7:near?5:3);
      const hipX=x*.45+offset*.76;
      const kneeX=(ankleX+hipX)*.5+side*(1.8+up*4);
      const kneeY=(y+ankleY)*.5-up;
      const thick=width*7.2;
      segment(c,hipX,y+7,kneeX,kneeY,thick+2,ink);
      segment(c,kneeX,kneeY,ankleX,ankleY-4,thick+2,ink);
      segment(c,hipX,y+7,kneeX,kneeY,thick,'#3c4660');
      segment(c,kneeX,kneeY,ankleX,ankleY-4,thick,near?'#465671':'#2d344d');
      place(c,art.boot,ankleX,ankleY,side*(.18*up-.13*swing)+(1-side)*sign*.06,
        (side<.38?sign:1)*width,width);
    }

    function arm(sign) {
      const near=sign<0, swing=sign*gait;
      const spread=(1-.65*side)*width;
      const shoulderX=x+sign*11.8*spread;
      const shoulderY=y-2-sign*side*3;
      const reach=(fast?7:11)-swing*(fast?12:4)*(1-attack)+impulse*15-cock*5;
      const handX=shoulderX+sign*((fast?6:8)+cock*5-impulse*4+hurt*5)*spread+side*reach;
      const handY=shoulderY+5+dy*reach*(dy>0?.18:.58)+swing*2-cock*14-impulse*5-hurt*6+breath;
      const elbowX=(shoulderX+handX)*.5-side*3+sign*3*spread;
      const elbowY=(shoulderY+handY)*.5+4.4;
      const thick=heavy?10.6:fast?7:8.4;
      segment(c,shoulderX,shoulderY,elbowX,elbowY,thick+2,ink);
      segment(c,elbowX,elbowY,handX,handY,thick+1,ink);
      segment(c,shoulderX,shoulderY,elbowX,elbowY,thick,wool[1]);
      segment(c,elbowX,elbowY,handX,handY,thick-1,wool[1]);
      segment(c,shoulderX,shoulderY-2,elbowX-1,elbowY-2,2.2,wool[0]);
      if(heavy) place(c,art.shoulder,shoulderX,shoulderY,tilt-sign*.08,-sign,1);
      const palm=heavy?1.26:fast?.87:1;
      place(c,art.fist,handX,handY,Math.atan2(elbowX-handX,handY-elbowY),sign*palm,palm);
    }

    leg(1);
    leg(-1);
    if(!back) place(c,art.tail,x-5,y-8,.18*breath+(fast?.2:.08)*gait-.2,fast?1.1:.8,1);
    if(yaw!==0) arm(1);
    if(back) arm(-1);
    // Head inertia lags the torso on the recovery step. Damage kicks the jaw up.
    const headX=x+side*(2+thrust*.42)+(moving?.9*lift:breath*.35);
    const headY=y+Math.max(-24.5,-21+dy*(2+thrust*.33)+gait*.6+impulse*1.8-cock*2.5-hurt*5);
    const nod=tilt*.6+.045*breath+.045*lift+.16*impulse-.14*cock-.28*hurt;
    const size=heavy?1.03:fast?.93:1;
    segment(c,x,y-8,headX,headY+5,13,ink);
    segment(c,x,y-8,headX,headY+5,11,coats[kind].scarf);
    place(c,art.body[+back],x,y,tilt,width,1);
    if(back) place(c,art.tail,x+1,y-6,.15*breath+.12*gait-.7);
    place(c,art.face(yaw,attack>.29),headX,headY,nod,size,size);
    if(yaw===0) arm(1);
    if(!back) arm(-1);
    c.restore();
  };
})();
