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

  // Each region has its own materials. The scarf and trim also distinguish
  // a fast scout from a guard or monarch at the smallest camera scale.
  const materials=[
    null,
    {wool:['#cdff65','#488e36','#0f4032'],skin:['#d4c66d','#99703a','#4f3a23'],eye:'#caff4c',trim:'#93e848'},
    {wool:['#ffd066','#b05b22','#4a2530'],skin:['#e9b789','#a46c53','#492d36'],eye:'#50fff6',trim:'#ffa126'},
    {wool:['#b2b1d7','#655788','#2a2149'],skin:['#fffde3','#e3d5ad','#82665a'],eye:'#a9fbff',trim:'#e9d8a8'},
    {wool:['#ff893d','#ae2630','#361837'],skin:['#ad4641','#4e2231','#200f2b'],eye:'#ffdb30',trim:'#ff6522'},
    {wool:['#7bd7e9','#275687','#1a2045'],skin:['#adffe8','#579b95','#25465a'],eye:'#ffcf4f',trim:'#ec3544'},
    {wool:['#fffde6','#c8bcff','#6653a4'],skin:['#9684e3','#4b418b','#231a48'],eye:'#fff87d',trim:'#68f7ff'}
  ];

  // Plumes, weapons and wings sit behind the shoulders. They pitch with the
  // running cycle independently of the face.
  function mantle(region,boss,heavy) {
    return texture(-46,-39,92,62,({c,pair,shape,wash,metal,brass})=>{
      if(region===1){
        pair(()=>{
          shape('M11 9Q26 5 26-14Q28-20 34-15Q37-11 32-8Q28-8 30-12',null,ink,4);
          shape('M11 9Q26 5 26-14Q28-20 34-15Q37-11 32-8Q28-8 30-12',null,'#98cb3b',2);
          const leaf=wash(29,-14,25,6,'#cfff51','#398932','#154136');
          shape('M14-4Q27-7 28-25Q13-19 14-4ZM18 5Q22-5 39-4Q33 6 18 5ZM12 5Q24 4 28 17Q14 16 12 5Z',leaf);
          shape('M16-8L25-20M22 3L34-2M15 7L24 14',null,'#d6ff70',1);
        });
      }else if(region===2){
        function pick(){
          shape('M-24-22L-20-25L17 13L12 17Z',wash(-21,-23,-24,-20,'#e29d62','#693332'));
          shape('M-38-8Q-33-30-10-35L-17-29L-19-23L-25-18L-31-16Z',metal);
          shape('M-36-13L-31-21L-22-29L-15-32',null,'#f2fcff',1.4);
          shape('M-29-25L-23-30L-16-22L-23-17Z',brass);
          shape('M-26-24L-23-27L-19-23L-22-20Z','#ff8238');
        }
        if(heavy)pair(pick);
        else pick();
      }else if(region===3){
        pair(()=>{
          shape('M3 13L-24-18Q-32-15-31-21Q-31-24-27-24Q-29-30-24-30Q-19-29-20-22L8 9Z','#ede2c6');
          shape('M-26-22L-21-21L-7-6',null,'#a2816b',1.4);
          if(boss)shape('M-25-23Q-39-18-38 6L-33-2L-31 0L-29-12Z',metal);
        });
      }else if(region===4){
        pair(()=>{
          shape('M3 17Q27 23 35 4L28 6Q42-8 32-31Q31-19 24-17L20-26L7-7Z',
            wash(16,-24,22,16,'#fff445','#ff7023','#c72225','#601934'));
          shape('M14 15Q30 5 32-14L27-9L24-13Q22-2 12 1Z','#ffde42',null);
        });
      }else if(region===5){
        function sabre(){
          shape('M-21-9Q-38-25-32-37Q-23-17-14-15Z',metal);
          shape('M-31-30L-28-22L-20-14',null,'#fff6cf',1.3);
          shape('M-26-10L-16-20L-10-17L-21-5Z',brass);
          shape('M-20-12L-15-16L-3-2L-9 3Z','#843530');
        }
        if(boss)pair(sabre);
        else sabre();
      }else{
        pair(()=>{
          const wing=wash(25,-31,19,5,'#fffdf0','#abf7ff','#706ae2','#4d358d');
          shape('M10 6Q35 4 38-4L27-3Q42-8 43-19L30-12Q43-23 43-36Q33-22 15-21Z',wing);
          shape('M17-17Q30-18 39-27L27-14L37-17L23-7L30-7L17 0Z','#fff4d4',null);
          shape('M12 8L14-18L28-22L19-9L25-10Z',brass);
        });
      }
    });
  }

  function regionFace(art,region,kind,palette,yaw,snarl) {
    const {c,shape,oval,wash,pair,metal,brass}=art;
    const {skin,wool,eye,trim}=palette;
    const boss=kind==='boss',heavy=boss||kind==='brute',fast=kind==='runner',back=yaw===3;
    const turn=back?0:yaw*2.7;
    const plate=wash(-7,-19,6,-3,...wool);
    const bone=wash(-6,-13,4,12,'#fffde8','#f8efcc','#a38477');
    const sun=wash(-4,-24,1,-3,'#fffedb','#ffcc4a','#ac5815');
    const lava=wash(2,-25,1,-5,'#ffcd25','#ff650b','#d52026','#591738');
    const leaf=wash(-2,-21,2,-3,'#e8ff7d','#7bc838','#166b3d','#153535');

    // Elements that project beyond the silhouette of the skull.
    if(region===1 && heavy)pair(()=>{
      shape('M11-3L20-18L20-28L24-22L23-16L32-22L31-16L24-9L18 0Z',wash(14,-14,21,-8,'#edbb5c','#955736','#5f341d'));
      shape('M15-5L22-17L22-22M22-15L29-19',null,'#ffdf8b',1);
      if(boss)shape('M24-9Q32-11 34-4Q26-2 24-9ZM22-21Q26-29 31-26Q30-20 22-21Z',leaf);
    });
    if(region===2 && boss)pair(()=>{
      shape('M14-14L25-17L30-7L17-2Z',metal);
      shape('M22-16L33-24L30-9L26-6Z',sun);
      shape('M25-15L31-18M26-11L30-13',null,'#873e21',1.45);
    });
    if(region===3 && heavy)pair(()=>{
      shape('M12-13Q25-11 29-26Q35-6 16-2Z',bone,ink,1.4);
      shape('M16-7L23-10L28-16L27-10L21-5Z','#af8774',null);
    });
    if(region===4){
      shape('M-17 0Q-25-12-18-22L-15-14L-11-27L-5-19L2-30L6-21L15-26L14-17L20-21Q24-10 17 1Z',lava);
      shape('M-11-7L-10-20L-5-15L2-26L5-15L13-20L10-6Z','#fff24c',null);
      if(heavy)pair(()=>{
        shape('M11-12L18-14L24-18L29-27L30-12L21-2L14 0Z',wash(17,-16,25,-5,'#f97326','#542031','#290f29'));
        shape('M15-10L24-14L27-20L26-12L17-6Z','#ff9224',null);
      });
    }
    if(region===6){
      oval(0,-17,heavy?23:18,7,null,'#83428d',4);
      oval(0,-17,heavy?23:18,7,null,'#ffdc69',2.5);
      oval(0,-17,heavy?23:18,7,null,'#ffffce',.9);
      if(heavy)pair(()=>{
        shape('M11-7Q24-10 32-22L31-12L26-7L32-9L26-2L18 2Z',bone);
        shape('M17-4L29-15M17-2L25-4',null,'#b68242',1.2);
      });
    }
    // A turn compresses the far cheek. Eye sockets, masks and jaw share this transform.
    const outline='M-17-4Q-17-17-1-17Q16-18 17-6L16 4L12 9L9 9L7 14L-7 14L-11 9L-15 8Z';
    shape(outline,back?plate:wash(-7,-13,3,14,...skin),ink,1.6);
    if(back){
      if(region===1){
        pair(()=>shape('M1-6L13-9Q15-3 10 3L9 1L7 8L2 4Z',leaf));
        shape('M-5-8H5L0 10Z',leaf);
      }else if(region===2){
        shape('M-14-5H14V0H-14Z',metal);
        shape('M-6-6H6V8H-6Z',sun);
        shape('M-3-2H3M-3 1H3M-3 4H3',null,ink,1.7);
      }else if(region===3){
        pair(()=>shape('M-10-6L-8-8L8 4L11 4L10 7L7 8L-8-4L-11-3Z',bone));
        oval(0,-1,6,5,bone,ink);pair(()=>oval(2.5,-1,1.75,2.4,ink));
      }else if(region===4){
        pair(()=>shape('M0 9L5 3L11 4L9 0L13-5',null,'#ff710c',1.6));
        shape('M-2 1L0-2L2 1L0 7Z','#ffde32',null);
      }else if(region===5){
        shape('M-13-7L-10 0L-3-2L-1 3L4-1L6 1L12-6Z','#733036');
        shape('M-9-7L0-6L-5 11L-8 5L-13 9Z','#eb2936');
      }else{
        pair(()=>shape('M0-5L13-4L5 1L10 2L0 8Z',bone));
        shape('M0-5L4 2L0 9L-4 2Z',sun);
      }
    }
    if(!back){
      c.save();c.translate(turn,0);c.scale(1-.12*yaw,1);
      if(region===1){
        shape('M-13-5L-7 9L0 15L9 10L14-6L1-11Z',wash(-4,-9,4,14,'#e6a64e','#a76029','#59302a'));
        shape('M-14-4L-12 2L-12 6M-2-8L0-1L3-7M11-6L10 0L12 6M-8 6L-5 11',null,'#61311d',1.35);
      }else if(region===3){
        shape('M-15-5Q-2-20 14-6L14 7L8 8L8 13L-8 13L-9 8L-15 7Z',bone,ink,.85);
        shape('M-10-9L-6-5L-7-3L-3 1',null,'#947467',1.1);
      }else if(region===4){
        shape('M-13-5L-9-9L-1-4L8-10L14-4L11 6L5 12L-6 12L-14 6Z','#361b32');
        shape('M-12-5L-9 3L-15 1L-9 8M11-6L8 2L14 0L9 7',null,'#ff7321',1.7);
      }else if(region===6){
        shape('M-15-9L0-3L15-9L12 6L0 14L-12 6Z','#201e54');
        shape('M-13 1L-14 7L-3 13L0 8L4 13L14 6V1L8 6L1 4L-6 7Z',bone);
      }
      pair(sign=>{
        c.save();c.translate(6.6,1);
        if(region===5 && sign<0){
          shape('M-6-5L6-4V1Q1 9-5 3Z','#282034');
          shape('M-6-4L6-3',null,'#ad7944',1);
          c.restore();return;
        }
        c.rotate(heavy?-.24:-.13);
        const r=region===3?5.65:4.9;
        oval(0,0,r,5,'#0e1022',region===2?gold:ink,region===2?1.7:.85);
        const hot=snarl?'#ff542e':eye;
        oval(.4,.15,3.9,3.7,hot+'5e');
        if(region===6||region===4){
          shape('M-4 1L5-3L2 2L-2 3Z',hot,null);
          shape('M-2 1L3-1L1 1Z',snow,null);
        }else{
          oval(.4,.3,snarl?3:2.1,snarl?3.1:2.55,hot);
          oval(-.1,-.25,.9,1.3,snow);
        }
        if(heavy||fast||snarl)shape('M-6-6L5-5L-4-1Z',ink,null);
        c.restore();
      });
      if(region===2){
        shape('M-11 6L-5 3H5L10 7L6 14L-5 14Z',metal);
        pair(()=>oval(8,8,3.8,3.9,'#62372b',gold,1));
        shape('M-3 7V11M0 6V12M3 7V11',null,ink,1.7);
      }else if(region===3){
        shape('M-2 6L0 2L2 6L0 5Z M-8 8L8 8L6 12H-6Z',ink,null);
        for(let i=-2;i<=2;i++)oval(i*2.7,8,1.13,snarl?1.12:2.08,snow,ink,.45);
      }else if(region===6){
        shape('M0 3L5 8L0 13L-5 8Z',sun);
        shape('M0 5L2 8L0 11L-2 8Z',trim,null);
      }else{
        c.save();c.translate(0,8);c.scale(1,snarl?1.7:1);
        shape('M-8-1Q0-3 8-1L5 3L-4 3Z',region===4?'#ff8e18':ink,ink,.8);
        shape('M-7-1L-4-1L-5 2ZM4-1H7L5 2ZM-1 3L1 .6L2 3Z',region===4?'#fff26b':snow,null);
        c.restore();
      }
      if(region===5){
        shape('M-2-1L-14-9',null,'#292235',2);
        oval(-13,6,1.9,2.9,null,gold,1.45);
        if(heavy)shape('M-12 7L-7 12L-2 11L4 12L11 7L8 15L6 13L2 18L-2 15L-5 18L-10 13Z','#552e30');
      }
      c.restore();
    }

    // Regional headgear remains visible from behind.
    if(region===1){
      shape('M-19-6L-16-17L-9-14L-8-23L-1-19L5-25L9-15L17-18L19-5L10-7L6-4L1-6L-4-2L-9-6L-14-4Z',leaf);
      pair(()=>{
        shape('M0-7Q4-20 16-19Q10-9 0-7ZM12-8Q17-14 23-11Q22-1 12-8ZM15-4Q21-3 19 6Q13 3 15-4Z',leaf);
        shape('M4-10L11-16M16-8L20-9',null,'#e4ff89',1.05);
        oval(13,-10,2.3,2.6,'#e04438',ink,.75);
        oval(12.4,-11,.9,.8,snow);
      });
      if(heavy){
        shape('M-8-13L-3-18L1-24L6-16L9-11L1-3Z',sun);
        shape('M1-18L5-12L1-7L-3-12Z','#2eff96');
      }else if(fast)shape('M-9-10Q-21-15-22-27Q-8-22-9-10Z',leaf);
    }else if(region===2){
      const copper=wash(-2,-21,3,-6,'#fff598','#ffb238','#c86527','#853924');
      shape('M-18-6Q-18-19-4-21H5Q19-18 18-6Z',copper,ink,1.35);
      shape('M-11-8L-8-17M-4-10L-2-20M10-9L8-17',null,'#883827',1.5);
      shape('M-20-8Q-5-11 20-8L22-5L20-3Q2-6-19-3Z',copper);
      shape('M-16-7L12-8',null,'#fff4b2',1.35);
      if(!back){
        c.save();c.translate(turn,-12);
        const r=boss?9:heavy?7:5.8;
        oval(0,0,r,r,metal,ink,1.5);
        oval(0,0,r-1.9,r-1.9,fast?'#ff7523':'#ffd444',ink,.9);
        oval(-.3,-.4,r-3.6,r-3.6,'#fffed0');
        if(boss)shape('M0-14L2-2L13 0L2 2L0 13L-2 2L-12 0L-2-2Z',snow,null);
        c.restore();
      }
    }else if(region===3){
      shape('M-18 2Q-22-20 0-19Q20-20 18 2L13-8L3-12L-9-11Z',plate);
      if(heavy){
        shape('M-16-6L-21-20L-9-15L-6-23L0-17L7-23L10-15L20-21L15-6L0-3Z',boss?sun:metal);
        shape('M-15-10L-6-9L0-6L7-9L15-10',null,ink,1.3);
        if(boss)shape('M0-27L6-13L0-4L-6-13Z','#ba43f3',ink,1.5);
        shape('M0-18L3-13L0-10L-3-13Z',snow,null);
      }else if(fast){
        shape('M-18-8L-6-11L15-9L16-5L2-6L-14-5L-23-1L-20-6L-26-9Z','#8e3561');
      }
    }else if(region===4){
      shape('M-18-5L-19-15L-10-11L-5-17L1-10L8-17L14-12L19-17L16-3L9-6L0 0L-10-6Z',plate);
      shape('M-16-10L-6-7L0-3L8-9L5-4L0-1L-8-6Z','#fff050',null);
      if(boss){
        shape('M0-21L6-12L0-3L-7-11Z',sun);
        shape('M0-18L3-12L0-7L-4-12Z','#ff4723');
        shape('M0-15L1-12L0-10L-2-12Z','#fffc99',null);
      }
    }else if(region===5){
      shape('M-18-8L-22-13L-26-8L-21-8L-24-2L-17-5Q-5-2 17-5Q15-21-3-19Q-14-18-18-8Z',
        wash(-9,-16,1,-4,'#ff7670','#c82b3f','#6c1235'));
      shape('M-17-9Q1-14 16-9',null,'#ffe888',1.2);
      if(!fast){
        if(boss){
          shape('M10-13Q16-32 33-28L26-24L30-22L25-22L26-17L17-18L15-13Z',
            wash(31,-27,19,-15,'#ffdf7c','#fe403d','#9c1755'));
          shape('M12-12Q16-22 28-26',null,snow,.9);
        }
        shape('M-18-5L-25-18L-12-15Q0-33 12-15L25-18L18-5Q0-10-18-5Z',plate,ink,1.5);
        shape('M-23-16L-12-13Q0-30 11-13L22-16M-17-7L-4-9H4L17-7',null,gold,1.55);
        if(!back){
          c.save();c.translate(turn,-14);
          oval(0,0,5.3,4.3,snow,ink,.8);
          oval(-2,0,1.4,1.8,ink);oval(2,0,1.4,1.8,ink);
          shape('M-3 2V5H3V2',snow,ink,.7);
          c.restore();
        }
      }
    }else{
      pair(()=>{
        shape('M0-14L13-20L10-13L20-15L16-5L9-7L0-2Z',bone);
        shape('M0-9L10-11L17-12L11-8L0-5Z',sun,ink,.8);
      });
      shape('M0-23L8-12L0 0L-8-12Z',sun);
      shape('M0-17L4-11L0-5L-4-11Z',wash(0,-16,1,-6,'#eeffff','#42ddff','#5541c9'));
      if(boss)shape('M0-29L2-19L9-18L2-16L0-10L-2-16L-9-18L-2-19Z',snow,'#b26123',.8);
    }
    if(fast){
      // The common red headband makes sprinters identifiable across regions.
      shape('M-15-8Q-26-6-33-15L-26-14L-29-20Q-23-20-14-14Z','#db2934');
      shape('M-17-6L-19-12L-4-9L-4-6Z','#fa5431');
      shape('M-16-10L-24-15',null,'#ffd567',1.2);
    }
  }

  function outfit(kind,region) {
    const boss=kind==='boss', runner=kind==='runner', heavy=kind==='brute'||boss;
    const palette=materials[region]||coats[kind];
    const {wool,skin,eye}=palette;
    const scarf=region?(runner?'#ec4831':boss?gold:palette.trim):palette.scarf;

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
        region?wash(-14,-9,13,12,wool[0],wool[1],wool[2]):wash(-14,-9,13,12,'#f14f4f','#a51a3f','#440f32'));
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
      if(region===3&&!back){
        shape('M-8-1Q0 4 8-1M-8 2Q0 7 8 2M0-2V5',null,'#fff6d9',1.6);
      }else if(region===4){
        shape('M-11-1L-6 2L-7 5L-4 9L-5 14M9-2L6 2L9 6L6 11',null,'#ff931e',1.6);
      }else if(region){
        shape('M-5 2L0-3L5 2L0 7Z',scarf,ink,.85);
        shape('M-2 2L0 0L2 2L0 4Z',eye,null);
      }
    }));
    const shoulder=heavy&&texture(-11,-14,22,23,({shape,oval,wash,metal})=>{
      if(boss) shape('M-2-4L-8-12L-7-4L-10-6L-9 1Z',region?scarf:wash(-7,-11,-6,0,'#e5ffff','#1d87b8'));
      shape('M-9 1Q-7-10 3-7L8 1L1 6L-8 5Z',region?wash(0,-7,0,3,...wool):metal);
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
      if(region)return texture(-36,-32,72,54,art=>regionFace(art,region,kind,palette,yaw,snarl));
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
    return {boot,body,shoulder,tail,fist,face,wool,scarf,backpiece:region&&mantle(region,boss,heavy)};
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
    const region=Number.isInteger(pose.region)&&materials[pose.region]?pose.region:0;
    const key=region+kind;
    if(!parts.has(key)) parts.set(key,outfit(kind,region));
    const art=parts.get(key);
    const {wool}=art;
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
    if(art.backpiece){
      const span=boss?1:heavy?.85:fast?.67:.71;
      place(c,art.backpiece,x,y-6,tilt-.06*breath,span,span);
    }else if(!back) place(c,art.tail,x-5,y-8,.18*breath+(fast?.2:.08)*gait-.2,fast?1.1:.8,1);
    if(yaw!==0) arm(1);
    if(back) arm(-1);
    // Head inertia lags the torso on the recovery step. Damage kicks the jaw up.
    const headX=x+side*(2+thrust*.42)+(moving?.9*lift:breath*.35);
    const headY=y+Math.max(-24.5,-21+dy*(2+thrust*.33)+gait*.6+impulse*1.8-cock*2.5-hurt*5);
    const nod=tilt*.6+.045*breath+.045*lift+.16*impulse-.14*cock-.28*hurt;
    const size=heavy?1.03:fast?.93:1;
    segment(c,x,y-8,headX,headY+5,13,ink);
    segment(c,x,y-8,headX,headY+5,11,art.scarf);
    place(c,art.body[+back],x,y,tilt,width,1);
    if(back) place(c,art.tail,x+1,y-6,.15*breath+.12*gait-.7);
    place(c,art.face(yaw,attack>.29),headX,headY,nod,size,size);
    if(yaw===0) arm(1);
    if(!back) arm(-1);
    c.restore();
  };
})();
