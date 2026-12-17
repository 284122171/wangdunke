// Hand-drawn residents of the harbor. Local coordinates run from the boots (0,0)
// to the crown of a hat around y = -74. The field owns shadows and interaction marks.
(() => {
  'use strict';
  const ink='#241b32', umber='#612d22', cream='#fff7de', honey='#ffce56', aqua='#92ffff';
  const cloth={
    warden: ['#5684af','#234477','#101932'],
    smith: ['#d57946','#84412b','#3f1c2b'],
    healer: ['#84de79','#2d9b69','#0d544d'],
    sage: ['#c695ff','#7f41cc','#32175b'],
    marshal: ['#ff865f','#cd223b','#6b112a'],
    scout: ['#65edda','#08999d','#104461']
  };
  const outlines=new Map();

  window.drawTownsfolk=function drawTownsfolk(c,id,time=0){
    if(!Object.hasOwn(cloth,id)) return;
    const warden=id==='warden', smith=id==='smith', healer=id==='healer';
    const sage=id==='sage', marshal=id==='marshal', scout=id==='scout';
    const beard=warden || smith;
    const seed=id.charCodeAt(1)*.38+id.length;
    const breath=Math.sin(time*2.3+seed), sway=Math.sin(time*1.6+seed*2);
    const blink=(time+seed)%4.2<.125;

    function p(d,fill,edge=ink,width=1.35){
      if(!outlines.has(d)) outlines.set(d,new Path2D(d));
      const path=outlines.get(d);
      if(fill){ c.fillStyle=fill; c.fill(path) }
      if(edge){ c.strokeStyle=edge; c.lineWidth=width; c.stroke(path) }
    }
    function oval(x,y,rx,ry,fill,edge,width=1.1){
      c.beginPath();
      c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      c.fillStyle=fill;
      c.fill();
      if(edge){ c.strokeStyle=edge; c.lineWidth=width; c.stroke() }
    }
    function shade(x,y,u,v,...colors){
      const fill=c.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color));
      return fill;
    }
    function at(x,y,angle,draw){
      c.save(); c.translate(x,y); c.rotate(angle); draw(); c.restore();
    }
    function mirror(draw){
      for(const side of [-1,1]){
        c.save(); c.scale(side,1); draw(side); c.restore();
      }
    }
    const coat=shade(-14,-42,9,-13,...cloth[id]);
    const steel=shade(-7,-6,6,5,'#ffffff','#bcd5e8','#5a7497','#243354');
    const brass=shade(-3,-6,3,6,cream,honey,'#b56119',honey);
    const hide=shade(-8,-6,5,5,'#d9965b','#844534','#351d2b');
    const fleece=shade(-5,-6,0,6,'#fffefb','#ffe6bd','#c19078');
    const azure=shade(-3,-5,3,5,'#d0ffff','#33d9ff','#2552b0');
    const hair=warden ? shade(-7,-4,0,20,'white','#fff6df','#a8b7ce') :
      smith ? shade(-6,-5,5,17,'#ffb34e','#e4501c','#8c251d') :
      sage ? shade(-2,-10,0,10,'#fffaff','#e2d7ff','#a877d2') :
      shade(-5,-8,0,9,'#87401e','#ae5426','#4d2223');
    function spark(x,y,r){
      at(x,y,0,()=>{
        c.scale(r/5,r/5);
        p('M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z',cream,null);
      });
    }
    function gem(x,y,color){
      at(x,y,0,()=>{
        p('M0-6 5 0 0 6-5 0Z',brass,ink,1);
        p('M0-4 3 0 0 4-3 0Z',color,umber,.7);
        p('M0-3 0 0-2 0Z',cream,null);
      });
    }
    function hand(x,y,angle){
      at(x,y,angle,()=>{
        oval(-2,1,5.5,5,hide,ink);
        oval(.6,-1,3.2,2.6,'#bb7654',umber,.9);
        oval(-.4,-2.2,1.4,.56,'#efb279');
        p('M-6 2-4 4M-3 1-1 4',null,umber,.9);
      });
    }

    function boots(){
      mirror(()=>at(smith?8.5:7,-5,0,()=>{
        p('M-5-16H5L6-4 9-1Q12 4 7 4H-5Z',marshal?steel:hide);
        p('M-6-9Q-1-7 6-9L7-5Q1-2-6-5Z',marshal?brass:fleece);
        p('M-5 2Q1 3 10 2L9 5H-5Z',ink,null);
        p('M-3-6Q1-5 4-6',null,cream,1.5);
        oval(7,1,1.8,.6,'#ffc798');
        p('M1-2H5V0H1Z',honey,umber,.8);
      }));
    }
    function cloak(){
      if(healer || sage || marshal){
        at(0,-36,sway*.035,()=>{
          p('M-13-6-24 25-14 23-8 29 8 25 20 28 17 4 10-7Z',
            shade(-22,1,15,26,cloth[id][1],cloth[id][2],ink));
          p('M-19 19-13 18-8 23M11 19 17 22',null,honey,1.7);
        });
      }
      if(scout){
        at(-17,-30,.09*sway,()=>{
          p('M-9-9H7L8 10Q3 14-10 11Z',hide);
          p('M-11-5H6V3L-9 5Z','#c8844b',umber);
          p('M-6-6H-2V7H-6Z',brass,umber,.8);
          p('M-7-17H7Q11-14 7-8H-8Z',fleece);
          oval(-7,-12,5,5,'#d18a4c',ink);
          oval(-7,-12,2.5,2.5,umber,cream,.9);
        });
      }
    }
    function torso(){
      // Bent sleeves follow the movement of the carried item.
      mirror(side=>at(12,-34,side*.04*breath,()=>{
        p('M-3-6Q6-7 10 4L12 12 3 17-6 10Z',
          shade(0,-5,2,13,...cloth[id]));
        p('M2 9 10 6 13 11 4 16Z',smith?hide:warden||marshal?brass:fleece);
      }));
      p('M-12-40Q0-45 12-40L17-15Q1-10-17-15Z',coat);
      if(smith){
        p('M-12-39H12L10-32 15-12Q4-8-16-12L-11-32Z',
          shade(-9,-39,7,-11,'#d8833c','#9d522c','#55251e'));
        mirror(()=>{
          p('M7-40H12L10-32H6Z','#472131');
          oval(8,-33,1.8,1.8,honey,umber);
        });
        p('M-10-23H9L7-15Q-2-12-9-15Z','#693024',umber);
        p('M-7-21H6',null,'#ec9e57',1.2);
        p('M-5-26V-18M1-28 3-18',null,'#c0d4de',2.5);
      }else if(warden){
        p('M-11-38 0-15 11-38',null,honey,1.7);
        p('M-16-19Q0-16 16-19',null,honey,2);
        p('M-16-16Q0-13 16-16',null,'#9c6639',1);
        mirror(()=>{
          p('M8-40 17-40 22-32 12-33Z',honey);
          for(const y of [-30,-24]) oval(5,y,1.8,1.8,honey,umber);
        });
      }else if(marshal){
        p('M-13-36-17-27 0-14 17-27 13-36Z',
          shade(-10,-35,12,-19,'#6b769a','#162449','#3a315e'));
        mirror(()=>{
          p('M4-32 17-43 23-35 22-27 14-31 5-24Z',honey);
          p('M9-33 16-39 20-34 20-31 15-34Z',coat,umber,.9);
          p('M1-23 10-28M1-18 9-23',null,honey,1.7);
        });
        gem(0,-30,'#f52e4b');
      }else if(sage){
        p('M-9-39 9-39 18-9Q7-5 0-7Q-9-6-17-9Z',coat);
        p('M-9-37 0-28 9-37M-15-13 0-9 15-13M0-28V-9',null,honey,1.7);
        gem(0,-23,azure);
      }else{
        if(healer) p('M-9-34H9L12-13Q0-10-12-13Z',shade(0,-30,0,-10,cream,'#ffcf81'));
        p('M-15-27Q0-25 15-27L15-22Q0-19-15-22Z',shade(0,-27,0,-21,'#995133','#46202b'));
        p('M-4-27H4V-21H-4Z',honey,umber,1);
        p('M-2-25H2V-23H-2Z',ink,null);
        p('M-17-18Q0-15 17-18V-13Q3-9-17-13Z',cream,umber,1);
      }
      if(!scout && !healer) hand(-16,-22+breath*.5,.25);
    }
    function face(){
      if(sage || healer || scout){
        p('M-19 7Q-23-15-2-18Q16-20 19-4L22 10 11 20-11 19Z',
          shade(-13,-19,6,15,...cloth[id]));
        if(!sage){
          p('M-19 6Q-21 11-17 14Q-18 18-11 17Q-6 22 0 19Q7 22 12 17Q19 18 18 12Q22 8 18 3Z',
            shade(0,5,0,20,cream,'#eecca0','#bf8370'));
        }
      }
      oval(0,-1,17.6,15.2,hair,ink);
      const skin=sage ? shade(0,-5,0,16,'#bc7356','#f5ab83','#b45848') :
        shade(0,-7,0,15,'#f3a366','#ffd9af','#fd9873');
      mirror(()=>oval(15,5,3.5,4,skin,umber));
      oval(0,2,15,13.5,skin,umber,1);
      if(beard){
        p('M-16 2Q-10 9-6 9H7Q12 8 16 2L16 11 12 12Q12 18 6 17L1 21-4 18Q-10 19-12 14L-16 12Z',hair,umber,1);
        p('M-9 12-6 15M4 12 1 17M11 9 9 13',null,smith?'#c53512':'#ac9889',1.5);
      }else{
        p('M-16 9Q-21-8-11-12Q5-20 15-10L17 6Q12 4 11-3L14 0Q5-2 2-7Q0-3-8-2L-6-5Q-12-4-12 6Z',
          hair,ink,1);
        p('M-15 2Q-13-4-9-5M6-7 11-4',null,sage?cream:'#f28d54',1.25);
      }
      mirror(()=>{
        oval(9,8,3.8,1.65,'#f8725c96');
        if(blink){
          p('M4 5Q7 7 10 5',null,ink,1.5);
        }else{
          oval(6.5,4,3.1,3.5,cream);
          oval(6.5,4.3,2.25,3,sage?'#6640c4':healer?'#176752':ink,ink,.7);
          oval(6,3,1,1,'white');
          p('M4 2Q6 0 10 2',null,ink,1.2);
        }
        p(marshal||smith?'M4 0 11-3':'M4-1Q8-3 11-1',null,warden?cream:smith?'#9a351a':ink,beard?2.6:1.1);
        if(healer||scout){
          oval(10,8,.55,.55,'#b95141');
          oval(7,8.4,.48,.48,'#b95141');
        }
      });
      if(beard){
        oval(0,12,3.2,1.5,umber);
        mirror(()=>p('M0 8Q6 4 11 10L9 10Q6 15 0 10Z',hair,umber,.9));
        oval(0,7.5,3.5,2.4,'#fc9768','#c45944',.75);
      }else{
        oval(0,8,1.4,.85,'#d35c43');
        p('M-3 10Q0 13 3 10',null,'#93312c',1.15);
      }
      if(marshal) p('M-12 4-10 9',null,'#b04b36',1);
    }

    function headgear(){
      if(warden){
        p('M-16-6-21-13Q-24-20-10-20Q9-24 18-18Q25-14 16-6Z',
          shade(0,-22,0,-6,'white','#dce8f8','#708bad'));
        p('M-16-11Q0-15 16-11L17-5Q0 1-17-5Z','#142c55');
        p('M-14-7Q0-11 14-7',null,honey,2.2);
        at(0,-11,0,()=>oval(0,0,5.5,5.4,brass,ink));
        p('M0-14V-8M-2-12H2M-3-10Q0-6 3-10',null,ink,1.3);
        p('M-17-15Q-15-18-7-18',null,'white',1.6);
      }else if(smith){
        p('M-17-7Q-22-15-12-15L-8-20-3-17Q2-23 8-18Q15-19 17-11L15-6Z',
          shade(0,-21,0,-8,'#ffc947','#df481a','#a83612'));
        p('M-17-7Q0-12 17-7',null,ink,5.5);
        mirror(()=>{
          oval(7.4,-9,7,6,brass,ink,1.5);
          oval(7.4,-9,5,4.4,'#253556',ink);
          p('M4-9 6-12H10L6-8Z','#79deff',null);
        });
      }else if(healer){
        mirror(()=>at(15,7,.11*sway,()=>{
          for(let i=0;i<3;i++) oval(i%2?1:0,i*4,3.2,3.5,hair,umber,.8);
          oval(0,10,3,1.5,honey,umber,.8);
        }));
        oval(-9,-17,5,5,cream,ink);
        p('M-17-7Q-16-21 2-18Q17-17 18-4Z',
          shade(-4,-19,0,-6,'#fffde2','#ffcc6a','#ce8135'));
        p('M-17-10Q-4-15 17-7L18-3Q2-9-18-4Z',cream,umber,1);
        p('M12-9Q5-12 7-17Q12-17 13-11Q17-19 21-15Q20-10 12-9Z','#44be55','#0c6144',1);
        for(const [x,y] of [[12,-8],[17,-7],[14,-4]]) oval(x,y,2.5,2.5,'#ff3f3f',umber,.85);
      }else if(sage){
        p('M-21 2-18-12Q-11-21 0-20Q11-21 18-12L21 2 16-2 14-8 0-5-14-8-16-2Z',
          shade(-9,-19,15,-4,'#bd9bff','#6941a4','#291846'));
        mirror(()=>{
          p('M14-6Q22-1 16 10L20 18Q12 19 12 8Z',hair,'#69409c',1);
          p('M0-6 14-9 18-2',null,honey,1.65);
          p('M4-13 11-14 14-11',null,'#e9beff',1.2);
        });
        gem(0,-9,azure);
      }else if(marshal){
        p('M-6-14Q-9-25-20-19Q-12-26 1-22L6-14Z','#f0433d');
        p('M-18 5Q-23-15-5-17H5Q23-15 18 5L12-5 0-3-12-5Z',
          shade(-11,-19,2,-3,'#ff9672','#e52338','#700828'));
        mirror(()=>{
          p('M11-6 22-14 18-4 20 7 15 13 13 1Z',brass,ink,1);
          p('M2-6 12-9 20-13',null,honey,2.4);
          p('M4-13 9-13',null,'#ffb466',1.4);
        });
        gem(0,-8,'#f52855');
      }else{
        p('M-20 4Q-22-15-5-18L8-19Q22-12 19 5Q16-7 1-8Q-14-8-20 4Z',
          shade(-15,-18,5,-4,...cloth[id]));
        p('M-17-3Q0-18 17-3',null,cream,3.8);
        at(-14,-9,0,()=>{
          oval(0,0,4.6,4.6,brass,ink);
          oval(0,0,3,3,azure,umber,.8);
          spark(0,0,2.8);
        });
      }
    }

    function equipment(){
      if(warden){
        at(18,-28+breath,-.85+.05*sway,()=>{
          p('M-9-3H11V3H-9Z',brass);
          p('M3-5 16-7V7L3 5Z',brass);
          oval(16,0,3.4,7,honey,ink);
          oval(16,0,2.1,4.7,shade(15,-4,17,4,aqua,'#15355b'),ink,.7);
          p('M5-3 12-4',null,cream,1.5);
          hand(-2,4,0);
        });
      }else if(smith){
        at(20,-25+breath,.20+.035*sway,()=>{
          p('M-2 13V-25H2V13Z',hide);
          hand(2,0,.3);
          c.scale(.88,1);
          p('M-11-29H11V-17H-11Z',shade(0,-29,0,-17,'#ecfbff','#708198','#26334d'));
          p('M-12-30H-7V-16H-12ZM7-30H12V-16H7Z',
            shade(0,-30,0,-16,'#fff','#839fc0','#344968'));
          p('M-4-30H4V-16H-4Z',honey,ink,1);
          oval(0,-23,2.3,2.3,ink);
          p('M-3-28H3',null,cream,1.7);
          spark(-10,-28,3+sway);
        });
      }else if(sage){
        at(24,-27,.04*sway,()=>{
          p('M-2 25V-25H2V25Z','#69459e');
          p('M-2-10 2-8M-2-5 2-3M-2 21H2',null,honey,2);
          p('M-3-14-10-28-4-24 0-19 8-28 5-15Z',honey);
          at(0,-29+breath,0,()=>{
            const light=c.createRadialGradient(0,0,1,0,0,14+breath);
            light.addColorStop(0,'#cffcff');
            light.addColorStop(.42,'#54eaff95');
            light.addColorStop(1,'#915cff00');
            oval(0,0,15,15,light);
            p('M0-10 6 0 0 9-6 0Z',azure,aqua);
            p('M0-9V0H-5Z',cream,null);
            spark(5,-7,3.4+sway);
          });
          hand(1,0,0);
        });
      }else if(marshal){
        at(21,-23+breath,.16+.04*sway,()=>{
          p('M-2 12V-12H2V12Z',hide);
          p('M-5-7-6-29 0-40 6-29 5-7Z',
            shade(-6,-16,6,-16,'#e7fbff','#7591b9','#203959'));
          p('M0-38V-7H-3L-5-29Z',cream,null);
          p('M-9-11 0-8 9-11 7-4H-7Z',honey);
          gem(0,-7,'#ef1f46');
          hand(2,2,.18);
          spark(-1,-29,2.5+breath);
        });
      }else if(healer){
        at(0,-23+.8*breath,.05*sway,()=>{
          mirror(()=>{
            p('M1-4Q4-14 13-13Q13-4 1-4Z','#56b939','#175738');
            p('M2-2Q6-9 16-6Q13 2 2-2Z','#81da44','#175738');
          });
          p('M0-4Q-6-14 0-17Q7-10 0-4Z','#cded75','#175738');
          oval(6,-6,3,3,'#fb4f4d',umber);
          oval(1,-5,3,3,'#ff653e',umber);
          p('M-13-3H13L10 10H-10Z',shade(0,-3,0,10,'#ffd98a','#d97a30','#844622'));
          p('M-10 2H10M-8 6H8M-5-2V8M5-2V8',null,umber,1.1);
          mirror(()=>hand(15,1,.2));
        });
      }else{
        at(0,-23+breath,.045*sway,()=>{
          p('M-15-9-5-6 4-9 15-6 13 9 5 6-4 9-14 7Z',fleece);
          p('M-5-5-4 7M4-8 5 6',null,'#b37d51',1);
          p('M-10 4-5 1-1 2 3-2',null,'#4889ae',1.7);
          p('M5-4 10 1M10-4 5 1',null,'#ca3626',2);
          mirror(()=>hand(16,1,.2));
        });
      }
    }

    c.save();
    c.lineCap=c.lineJoin='round';
    if(smith) c.scale(1.12,1);
    boots();
    c.translate(.45*sway,.72*breath);
    cloak();
    torso();
    at(0,-53+.32*breath,.03*sway,()=>{
      face();
      headgear();
    });
    equipment();
    c.restore();
  };
})();
