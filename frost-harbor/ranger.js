// The ranger is a jointed vector figure. (0, 0) is the midpoint between the boots.
(() => {
  'use strict';
  const paths = new Map();
  const ink = '#271d30', wine = '#681728', leather = '#572c22', honey = '#ffc553';
  const cream = '#fffae7', gold = '#d58823', sea = '#137d92';

  window.drawRanger = function drawRanger(c, pose) {
    const {dx=1, dy=0, moving, stride=0, time=0, fire=0, hurt=0, chop=0, weapon='rifle'} = pose;
    const side = Math.abs(dx), back = dy < -0.5;
    const step = moving ? Math.cos(stride) : 0;
    const lift = moving ? Math.sin(stride) : 0;
    const breath = moving ? 2.1 * step * step - 1.4 : Math.sin(time * 3) * 0.64;
    const swing = Math.sin(chop * Math.PI);
    const lean = (moving ? 1.8 : 0) + swing * 2.5 - fire * 3;

    // Cache fixed silhouettes only. Joint positions are computed each frame.
    function path(d, color, border = ink, width = 1.35) {
      if (!paths.has(d)) paths.set(d, new Path2D(d));
      const shape = paths.get(d);
      if (color) {
        c.fillStyle = color;
        c.fill(shape);
      }
      if (border) {
        c.strokeStyle = border;
        c.lineWidth = width;
        c.stroke(shape);
      }
    }
    function oval(x,y,rx,ry,color,border,width=1.1) {
      c.beginPath();
      c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      c.fillStyle=color;
      c.fill();
      if (border) {
        c.strokeStyle=border;
        c.lineWidth=width;
        c.stroke();
      }
    }
    function shade(x,y,u,v,...stops) {
      const g=c.createLinearGradient(x,y,u,v);
      stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color));
      return g;
    }
    function limb(x,y,u,v,a,b,width,color) {
      c.beginPath();
      c.moveTo(x,y);
      c.lineTo(u,v);
      c.lineTo(a,b);
      c.strokeStyle=color;
      c.lineWidth=width;
      c.stroke();
    }
    const coat = shade(-16,-42,11,-19,'#ff8867','#e52c35','#8d1329',wine);
    const fur = shade(-9,-8,2,4,'#ffffff','#fff0ce','#bb9480');
    const metal = shade(0,-4,0,4,'#f8fffa','#789bb5','#233555','#6486a7');
    const brass = shade(0,-6,2,5,cream,honey,'#aa5b15',honey);
    const brown = shade(-4,-6,1,6,'#bc7d56','#704036','#352032');

    function boot(sign) {
      const rise = Math.max(0,-sign*lift);
      const hip = -sign * (6.6 - (moving?4:1.6)*side);
      const foot = hip + sign*step*side*10;
      const ground = -1.4 + sign*side*1.1 + sign*step*dy*5.3 - 6*rise;
      const knee = (hip+foot)/2 + side*(1 + 5*rise);
      const y = -11 + sign*step*dy*2 - rise*5;
      limb(hip,-20,knee,y,foot,ground-4,10.4,ink);
      limb(hip,-20,knee,y,foot,ground-4,8.2,'#42506a');
      c.save();
      c.translate(foot,ground-4);
      c.rotate(side*(0.33*rise - 0.20*sign*step));
      c.scale(0.85+0.15*side,1);
      path('M-5-5H5L6-2Q11-1 10 4Q3 6-6 4Z',brown);
      path('M-6 2Q2 4 10 2V4Q3 6-6 4Z','#24192a',null);
      path('M-5-7Q1-6 6-7L7-3Q6-2 4-3L3-2-1-3Q-7-1-5-7Z',fur,ink,0.85);
      oval(1,-1.3,1.7,1.2,honey,leather,0.6);
      oval(6.3,0.7,2.2,0.65,'#f6b674');
      c.restore();
    }

    function pack() {
      c.save();
      c.translate(back ? -side*11 : -side*14,-30 + lift*0.7);
      c.rotate(-0.11*side);
      c.scale(back ? 1 : 0.76,1);
      path('M-11-8Q-11-13 0-13Q11-13 11-8L12 8Q10 13-10 11Z',brown);
      path('M-10-5H10L9 2Q0 6-9 2Z','#be7040',leather,1);
      path('M-2-3H2V7H-2Z',leather,null);
      path('M-3 0H3V4H-3Z',brass,ink,0.8);
      path('M-9 1V7L-5 8M9 1V7L5 8',null,'#dc935e',1.2);
      path('M-10-14H11Q16-10 11-6H-10Z',shade(0,-14,0,-6,cream,'#d49a57','#80432c'));
      oval(-10,-10,4,4.4,'#d9985d',ink);
      oval(-10,-10,2,2,'#70432e',cream,0.6);
      path('M-4-14V-6M7-14V-6',null,leather,2.3);
      c.restore();
    }

    function parka() {
      path('M-12-39Q0-46 12-39L16-17Q3-12-16-17Z',coat);
      path('M-13-34Q-7-32 0-33M-14-29Q-9-27 2-28M-13-22Q-7-20 0-21',null,wine,1);
      path('M-13-37Q-7-33-10-24M10-38Q13-32 11-24',null,leather,3);
      path('M-16-20Q0-16 16-20L17-15Q15-13 12-14L9-13 6-14Q2-11-2-13Q-7-12-9-14Q-14-12-17-15Z',
        shade(0,-20,0,-13,cream,'#ffe9cb','#bd9383'),ink,1.1);
      path('M-14-28Q0-25 14-28L15-23Q0-20-15-23Z',leather,ink,0.9);
      c.save();
      c.translate(side*8,0);
      path('M-4-28H4V-21H-4Z',honey,leather,0.8);
      path('M-2-26H2V-23H-2Z',leather,null);
      c.restore();
    }

    function head() {
      c.save();
      c.translate(0.6*lift+1.2*side,-55 + swing*1.5 - fire);
      c.rotate(0.034*lift + 0.08*swing - 0.05*fire);
      const hood = shade(-10,-19,6,20,'#ff9377','#d72e38','#84172f');
      path('M-20 2Q-21-19-1-19Q19-20 20 2Q19 14 12 18L-9 19Q-20 16-20 2Z',hood);
      if (back) {
        path('M-16 1Q-18-15 0-18Q17-18 17 1L11 9H-10Z',
          shade(-3,-18,0,8,'#c4784f','#843c27','#402035'));
        path('M-9-3Q-9-11-3-17M9-4Q9-12 3-17',null,'#5c2a24',1.5);
        path('M-7-6Q-7-12-2-17M11-6Q11-11 6-15',null,'#efa267',0.9);
        path('M-18-4Q-3-1 18-5L19 1Q3 5-19 1Z',leather);
        path('M-5-3H4V3H-5Z',brass,ink,0.9);
        path('M-3-1H2V1H-3Z',leather,null);
        oval(16,-3,2.8,4.8,brass,ink,0.9);
        oval(16.7,-3,1.6,3.3,sea);
        path('M-14 3Q2 11 15 2L16 13Q0 20-17 13Z','#5b2d23',null);
        path('M-20 5Q-14 2-10 8Q-7 6-2 10Q3 6 8 8Q13 3 19 6L16 14Q12 18 7 16Q0 20-9 17Q-17 17-20 5Z',
          shade(0,5,0,18,cream,'#f7d9bc','#ac847b'));
        c.restore();
        return;
      }
      c.translate(2.5*side,dy*1.5);
      // Cloud-like ermine border, then the chocolate leather flight cap.
      path('M-18 10Q-23 7-19 2Q-23-3-18-7Q-20-13-13-13Q-10-20-5-17Q0-22 5-17Q13-19 14-13Q21-13 18-7Q22-4 19 2Q23 9 18 11Q17 17 11 16Q9 21 4 19Q-1 23-6 19Q-11 22-14 16Q-20 17-18 10Z',
        shade(-5,-13,0,21,'#fff','#fff3d7','#c7a08b'),ink,1);
      oval(0,1,16.6,16.4,'#472333',leather);
      c.translate(2.7*side,0);
      const skin=shade(1,0,0,17,'#ffcf9e','#ffd4ac','#e88062');
      oval(-13,8,3,3.6,'#e89770',leather,0.7);
      path('M-13 4Q-13-8 2-8Q15-7 14 5Q17 15 3 17Q-12 18-13 4Z',skin,leather,0.85);
      for (const sign of [-1,1]) {
        const x = sign*6.4 + 1.8*side;
        oval(x,10.4,3.4,1.7,'#ee73648f');
        oval(x-1,10,0.65,0.45,'#fff4cb');
        if ((time+0.7)%4.4<0.115) {
          limb(x-2,7,x,7.6,x+2,7,1.25,ink);
        } else {
          oval(x,6.6,2.7,3.4,cream);
          oval(x+side*0.4,6.7,2.1,3.05,'#163846',ink,0.65);
          oval(x+0.2,5.7,0.95,1,'white');
          limb(x-2,4.8,x,3.8,x+2.4,4.7,1.05,ink);
        }
        limb(x-2.3,1.6,x,1.1,x+1.7,1.5,1.05,leather);
      }
      c.save();
      c.translate(side*2.3,0);
      oval(1,9.9,1.1,0.77,'#dc7554');
      path('M-2 12Q1 14.8 4 11.6',null,'#973c39',1);
      c.restore();
      path('M-17 8Q-22-13-3-13Q14-17 16 0L17 9Q11 2 11-4Q3-2 1-6Q-3 2-10 2Q-9 10-15 13Q-13 9-17 8Z',
        shade(-1,-8,1,8,'#64311e','#9d5532','#431d24'),leather,0.9);
      path('M-14 4Q-8 0-5-5M9-5 14-1',null,'#de9061',1);
      c.translate(-side*2.5,0);
      path('M-17-6Q-14-20 2-18Q15-18 17-7Q-1-13-17-6Z',brown,leather,1);
      path('M-19-4Q-2-11 18-7',null,leather,5);
      path('M-17-5Q-1-11 17-8',null,honey,1);
      for (const sign of [-1,1]) {
        c.save();
        c.translate(7.4*sign+side*3,-11);
        c.rotate(0.27*sign);
        oval(0,0,7.5,6.6,brass,ink,1.3);
        oval(0,0,5.6,4.7,shade(-1,-5,2,5,'#66e5fa','#214779','#091931'),leather,1);
        path('M-4 0Q-3-4 2-3L-1-1Z',cream,null);
        oval(2.6,2.1,1.1,0.65,'#51d8ff');
        c.restore();
      }
      c.restore();
    }

    // Aim along a foreshortened ground vector. Hands are attached to the gun,
    // with elbows independently following the trigger and the fore-end.
    const angle = Math.atan2(30*dy,37*side) + 0.035*step - fire*0.09 -
      (chop ? 1.8*Math.sin(2*Math.PI*chop)*(1-chop*0.64) : 0);
    // At due north the muzzle emerges just past the far edge of the hood.
    const overhead = Math.max(0,(-dy-0.8)*5);
    const reach = Math.hypot(37*side,30*dy) + 14*overhead;
    const shoulder = Math.min(1,Math.max(0,-1.6*dy-0.3));
    const gx = 1.8 + 7*shoulder - 4*fire*Math.cos(angle) + (weapon==='thorn'&&!chop?3*side:0);
    const gy = -31 + lift*1.2 - fire*2 - 3*fire*Math.sin(angle);
    function thorn() {
      const vine=shade(0,-6,0,6,'#d5ff7b','#52af52','#145344');
      const leaf=shade(16,-8,29,-17,'#056749','#7edc42','#fff89c');
      // Releasing the string straightens the two recurved limbs.
      const draw=8+14*fire;
      limb(15,-18,draw,-1,15,18,2.4,'#194632');
      limb(15,-18,draw,-1,15,18,1,'#f1ffb6');
      path('M-11-4L14-4L28 0L11 4L5 9L1 10L2 3L-10 5Z',brown);
      path('M-6-3H26V1H-3Z',vine);
      for (const sign of [-1,1]) {
        c.save();c.scale(1,sign*.82);c.rotate(fire*.18);
        path('M21 1Q28-10 14-23L20-20L20-24L28-14L32-17L30-8L34-10L28 1Z',leaf,ink,1.35);
        path('M23 0Q28-10 17-20L23-16L28-8L26 0Z','#caff80',null);
        path('M19-4L25-8L31-4L27-1Z',brass,leather,1);
        oval(26,-5,2.3,2.4,'#5fffc3','#115551',1);
        c.restore();
      }
      path('M6-3H33L32 2H6Z',brass);
      path('M8 0H41',null,'#1c6c4b',2.6);
      path('M8-1H41',null,'#effdaf',1.1);
      path('M32-5L45 0L32 5L35 0Z',vine,ink,1.1);
      path('M34-4L44 0L36-1Z',cream,null);
      path('M3-3L-2-9L9-5L14-2L14 1Z',vine);
    }
    function ember() {
      const slag=shade(0,-10,0,10,'#dc8259','#553648','#272035','#6d3034');
      const lava=shade(0,-8,0,8,'#ff6224','#ffe934','#fffcc9','#ff7a14','#e32622');
      path('M-12-6L2-4H34V5H4L-10 7Z',slag);
      path('M3 2H10L7 10H1Z',brown);
      path('M-5-8L7-12L15-6L27-8L32-12L40-10V10L32 12L27 8L10 6L3 8L-4 4Z',slag);
      path('M5-5L16-7H34V7H16L5 4Z',lava,'#7b201f');
      for(const x of [12,19,26]){
        c.save();c.translate(x,0);
        path('M-3-8H1L5 7H1Z',slag);
        path('M-3-7L1 6',null,'#ffbd47',.9);
        c.restore();
      }
      path('M-3-6L4-14L12-6L9-1L3 4L-4 0Z',brass);
      path('M4-11L9-6L4 0L-1-6Z',lava,ink,1);
      path('M30-10L35-13L41-10V10L35 13L30 10L33 4V-4Z',slag);
      path('M30-9L34-6L32 0L34 6L30 9',null,honey,1.8);
      oval(40,0,3.5,9.6,'#f89928',ink);
      oval(40,0,2.3,7.9,'#962528',leather,.7);
      oval(40,0,1.5,6,fire>.1?'#fffbd4':'#ff7517');
    }
    function gun() {
      c.save();
      c.translate(gx,gy);
      c.rotate(angle);
      if (chop) {
        c.scale(1 + 0.38*overhead,1);
        path('M-6-2H32V2H-6Z',brass,leather);
        path('M23-4Q32-8 33-16Q40-3 30 14L23 11 27 5 25 2Z',metal);
        path('M31-9Q34-2 28 12',null,cream,1.6);
        path('M24-4H30V4H24Z',brass);
      } else if (weapon==='thorn' || weapon==='ember') {
        c.scale(reach/37,1);
        if (weapon==='thorn') thorn();
        else ember();
      } else {
        c.scale(reach/37,1);
        const magic = weapon==='aurora', heavy = weapon==='cannon' || magic;
        const trim = heavy ? brass : metal;
        const crystal = magic ? '#ff77fa' : '#62f7ff';
        path('M-10-4 2-3 8 3H2L-10 6Z',brown);
        path('M3 1H9L6 9H2Z',metal);
        path('M2-4H36V3H2Z',metal);
        path('M0-5H12V4H0Z',trim);
        path('M-1-9H14V-5H-1Z',shade(0,-9,0,-5,'#bedaed','#32405b'));
        path('M10-10H14V-4H10Z',honey);
        if (heavy) {
          path('M11-6H35V6H11Z',shade(0,-6,0,6,cream,crystal,magic?'#9b198e':'#0a599e'));
          path('M11-8 18-5 16 0 18 5 11 8ZM29-7 36-9V9L29 7Z',brass);
          path('M20-2H28',null,cream,1.7);
          if (magic) {
            path('M12-6 9-13 21-5Z',honey);
            path('M5-5 10 0 5 5 0 0Z',crystal,ink,0.85);
          }
        } else {
          path('M13-1H24V4H13Z',brown);
          path('M30-5H37V4H30Z',metal);
          path('M14-2H29',null,cream,1.4);
        }
      }
      c.restore();
    }

    function arm(near,glove) {
      const sign=near?-1:1;
      const hand=near?1:14;
      const sx=sign*(10+side*2);
      const hx=gx+hand*Math.cos(angle)-3*Math.sin(angle);
      const hy=gy+hand*Math.sin(angle)+3*Math.cos(angle);
      const ex=(sx+hx)/2+sign*3;
      const ey=(-36+hy)/2+6+sign*1.5*step;
      if (!glove) {
        limb(sx,-36,ex,ey,hx,hy,11,ink);
        limb(sx,-36,ex,ey,hx,hy,8.8,coat);
        return;
      }
      c.save();
      c.translate(hx,hy);
      c.rotate(Math.atan2(hy-ey,hx-ex));
      const armLength=Math.hypot(hx-ex,hy-ey);
      limb(-armLength,0,-5,0,-1,0,10.8,ink);
      limb(-armLength,0,-5,0,-1,0,8.5,shade(0,-4,0,4,'#fa5549','#c12a35',wine));
      oval(-5,0,3,5.3,fur,leather,0.8);
      oval(0,0,4.9,4.6,brown,ink);
      oval(1,-2.6,2.5,1.7,'#ba8260',leather,0.6);
      c.restore();
    }

    c.save();
    c.lineJoin=c.lineCap='round';
    if (dx<0) c.scale(-1,1);
    const first=step*dy*5.3+side*1.1>0?-1:1;
    boot(first);
    boot(-first);
    c.translate(lean*side,breath+lean*dy*0.42);
    // Two scarf tails flutter independently behind her shoulder.
    c.save();
    c.translate(-9,-37);
    c.rotate(0.13*Math.sin(time*5)+0.22*lift+0.18*dy);
    c.scale(moving?1:0.76,1);
    path('M5 3Q-6-5-17 6L-22 5-19 12Q-12 12-10 7L-3 11Z',sea);
    path('M6 1Q-5-8-17-3L-26-6-22 1-25 3Q-8 1-3 7Z',
      shade(-15,-5,-13,7,'#71faff','#10859d','#124168'));
    path('M-18-3-17 2',null,honey,1.5);
    c.restore();
    if (!back) pack();
    arm(false,false);
    arm(true,false);
    if (back) {
      gun();
      arm(false,true);
      arm(true,true);
    }
    parka();
    if (back) pack();
    head();
    if (!back) {
      gun();
      arm(false,true);
      arm(true,true);
    }
    if (fire>0 && !chop) {
      c.save();
      c.translate(gx,gy);
      c.rotate(angle);
      c.translate(reach*(weapon==='thorn'?1.2:weapon==='ember'?1.1:1),0);
      c.scale(0.4+fire,0.4+fire);
      c.globalAlpha*=Math.min(1,fire*2);
      const color=weapon==='thorn'?'#8dff68':weapon==='ember'?'#ff4924':
        weapon==='aurora'?'#ff68ff':weapon==='cannon'?'#78fcff':'#ffb529';
      if(weapon==='ember') {
        path('M-3-5L11-10L10-6L28-3L16 0L21 7L8 5L6 10L-3 4Z','#ff411aab',null);
        path('M-1-4L23-2L12 1L16 5L-2 3Z',honey,null);
      } else if(weapon==='thorn') {
        path('M-1 0L11-8L7-2L25 0L7 2L11 8Z','#119d6d',null);
      }
      path('M-2 0 4-7 5-2 17-1 10 2 12 7 5 4 1 8Z',color,null);
      path('M0 0 5-3 4-1 12-1 6 1 5 4Z',cream,null);
      c.restore();
    }
    if (hurt>0) {
      c.globalAlpha*=hurt;
      const flash=c.createRadialGradient(0,-40,0,0,-40,37);
      flash.addColorStop(0,'#fffbf4ed');
      flash.addColorStop(0.6,'#ff644498');
      flash.addColorStop(1,'#fd233300');
      oval(0,-40,37,37,flash);
    }
    c.restore();
  };
})();
