// Project a moving window of the snowfield onto a single canvas. Actors and props
// share the same ground plane and are drawn back to front at their foot positions.
function createFieldView(canvas){
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const c=canvas.getContext('2d',{alpha:false});
  const field=createSnowfield();
  const fx=createSpellFX();
  const spells=new Set(['cleave','inferno','bolt','blizzard','mend','summon','ascend','warp']);
  let floor,w,h,scale,ratio,left,top,marker,clock=0,shake=0,foot=0;
  const particles=[],marks=[],tags=[],sprites={};
  const tau=Math.PI*2;
  const names={tower:t('暖光塔','Beacon'),lodge:t('旅舍','Lodge'),mill:t('伐木场','Sawmill'),garden:t('暖棚','Greenhouse')};
  const tips={
    line:t('裂风 · 侧移','Gust · Sidestep'),
    ring:t('极夜 · 躲进内圈或跑出外圈','Ring · Move in or out'),
    circle:t('寒星 · 离开红圈','Star · Leave the circle'),
    cross:t('裂地 · 斜向闪避','Cross · Dodge diagonally')
  };
  const atlas=new Image();
  atlas.onload=()=>{
    const frames={tower:[7,2,390,416],lodge:[397,1,345,414],mill:[750,40,404,373],garden:[1156,107,373,306],chest:[1129,815,171,160]};
    for(const [kind,[x,y,a,b]] of Object.entries(frames)){
      const surface=document.createElement('canvas');
      surface.width=a;surface.height=b;
      const ctx=surface.getContext('2d');
      ctx.drawImage(atlas,x,y,a,b,0,0,a,b);
      // Key out the blue studio backdrop in the game's existing texture atlas.
      try{
        const image=ctx.getImageData(0,0,a,b), pixels=image.data;
        for(let i=0;i<pixels.length;i+=4){
          const r=pixels[i],g=pixels[i+1],blue=pixels[i+2];
          if(r<26&&g<41&&blue<75&&blue-r>14&&blue>g*1.3)pixels[i+3]=0;
        }
        ctx.putImageData(image,0,0);
      } catch {
        // Some browsers disallow texture readback on file:// checkouts.
        ctx.globalCompositeOperation='destination-in';
        ctx.beginPath();ctx.ellipse(a/2,b*.6,a*.5,b*.55,0,0,tau);ctx.fill();
      }
      sprites[kind]=surface;
    }
  };
  atlas.src=getComputedStyle(document.documentElement).getPropertyValue('--field-atlas').trim().replace(/^url\(["']?|["']?\)$/g,'');
  function oval(x,y,rx,ry,color,line='',size=2){
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);
    if(color){c.fillStyle=color;c.fill()}
    if(line){c.lineWidth=size;c.strokeStyle=line;c.stroke()}
  }
  function line(x,y,a,b,color,width=2){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function label(text,x,y,size=14,color='white',stroke='#103453',limit=10000){
    c.font='900 '+size+'px "Microsoft YaHei",system-ui,sans-serif';c.textAlign='center';
    c.lineWidth=3.8;c.strokeStyle=stroke;c.strokeText(text,x,y,limit);
    c.fillStyle=color;c.fillText(text,x,y,limit);
  }
  // Project edge labels in world units. Never squeeze an entire translated
  // name into the portion of the sprite left visible near the camera edge.
  function worldLabel(text,x,y,size,color,stroke){
    if(!en)return label(text,x,y,size,color,stroke);
    if(x<left||x>left+w/scale||y<top-size||y>top+h/scale+size)return;
    c.font='900 '+size+'px "Microsoft YaHei",system-ui,sans-serif';
    const limit=(w-12)/scale,half=Math.min(limit,c.measureText(text).width)/2+5/scale;
    x=Math.max(left+half,Math.min(left+w/scale-half,x));
    y=Math.max(top+size+3,Math.min(top+h/scale-size*.35-3,y));
    label(text,x,y,size,color,stroke,limit);
  }
  function bar(x,y,width,ratio,color){
    c.fillStyle='#12304b';c.beginPath();c.roundRect(x-width*.5-2,y-2,width+4,9,5);c.fill();
    if(ratio>0){
      c.fillStyle=color;c.beginPath();c.roundRect(x-width*.5,y,width*Math.min(1,ratio),5,4);c.fill();
    }
  }
  // This circle uses the same ground-plane radius as the sanctuary's healing check.
  const runes=[
    'M0 6V-6L-4 -2M0 -6L4 -2M-3 2L0 4L3 2',
    'M-4 -5L4 5M4 -5L-4 5M0 -6V-3M0 3V6',
    'M0 6V-6L4 -2L0 1L-4 -2Z',
    'M-4 -5V4L4 -4V5M-4 -2L4 2'
  ].map(path=>new Path2D(path));
  function sanctuary(zone,motion){
    const {x,y,r}=zone;
    if(x+r<left||x-r>left+w/scale||y+r<top||y-r>top+h/scale)return;
    c.save();c.translate(x,y);
    const halo=c.createRadialGradient(0,0,r-40,0,0,r+9);
    halo.addColorStop(0,'#4fffb50c');halo.addColorStop(.6,'#10c98947');
    halo.addColorStop(.8,'#91ffcda1');halo.addColorStop(1,'#64ffc600');
    oval(0,0,r+9,r+9,halo);
    oval(0,0,r,r,'','#168e77ad',4);
    oval(0,0,r,r,'','#d4ffde',2);
    oval(0,0,r-22,r-22,'','#1aa98588',1.3);
    for(let i=0;i<24;i++){
      const pulse=motion?Math.cos(clock*2+i*tau/8):0;
      c.save();c.rotate(i*tau/24);c.translate(0,11-r);
      if(i%2){
        c.rotate(tau/8);
        c.fillStyle='#ffffc1';c.strokeStyle='#269d80';c.lineWidth=1.25;
        c.fillRect(-2.6,-2.6,5.2,5.2);c.strokeRect(-2.6,-2.6,5.2,5.2);
      }else{
        const shape=runes[i/2%runes.length];
        c.lineWidth=3.6;c.strokeStyle='#178a76a3';c.stroke(shape);
        c.lineWidth=1.7;c.strokeStyle='#edffde';c.stroke(shape);
        oval(0,-11,2.6+pulse,2.6+pulse,'#f2fff1');
      }
      c.restore();
    }
    c.restore();
  }
  function eliteAura(z,motion){
    c.save();c.translate(z.x,z.y);
    glow(0,-42,83,'#c921d69a');
    oval(0,0,44,17,'#9415cd66','#a31488',4);
    oval(0,0,44,17,'','#ffc3e6',1.8);
    oval(0,0,36,13,'','#ffbf56',1.8);
    for(let i=0;i<9;i++){
      const a=i*tau/9+(motion?clock*.65:0);
      const x=43*Math.cos(a),y=17*Math.sin(a),rise=5+4*Math.sin(a*4);
      line(x,y,x,y-rise,'#b11d888a',4);
      oval(x,y-rise,2,3.2,'#fff9a3','#b11d88',1.2);
    }
    c.restore();
  }
  function campfire(lit){
    for(const d of [-1,1]){
      line(-22,-10+9*d,22,-10-9*d,'#472233',12);
      line(-22,-10+9*d,22,-10-9*d,'#ad6132',8);
    }
    for(let i=0;i<10;i++){
      const a=tau*i/10;
      oval(27*Math.sin(a),12*Math.cos(a),8,6,'#495271','#304467');
      oval(27*Math.sin(a),12*Math.cos(a)-3,7,3,'#cedbe6');
    }
    if(!lit)return;
    glow(0,-25,94,'#ff853798');
    for(let i=0;i<12;i++){
      const a=(i/12+clock*.9)%1;
      oval(Math.sin(i*28+clock*8)*10,-16-a*46,11-a*9,19-a*16,i%2?'#ffb30d':'#ff5608');
    }
    oval(0,-22,9,17,'#fff3a4');
  }
  function drawProp(o,world,s,npcs){
    let kind=o.kind;
    if(o.down){
      if(kind!=='pine')return;
      kind='stump';
    }
    c.save();c.translate(o.x,o.y);
    const covers=z=>o.y>z.y && o.y-z.y<(o.h||135)+30 && Math.abs(o.x-z.x)<(o.w||100)*.52+6;
    if(covers(world.hero)||npcs.some(covers))c.globalAlpha=.35;
    if(world.map.region&&kind!=='beacon'&&kind!=='chest'){
      c.save();
      c.scale(o.scale||1,o.scale||1);
      if(world.work===o)c.rotate(.04*Math.sin(clock*27));
      const painted=RegionArt.prop(c,kind,o.variant,world.map.region,clock);
      c.restore();
      if(painted){c.restore();return}
    }
    if(sprites[kind]){
      const offset=kind==='chest'?7:o.r*.38;
      c.drawImage(sprites[kind],-o.w/2,offset-o.h,o.w,o.h);
      if(kind==='tower'){
        const beam=clock*1.9;
        glow(0,-o.h*.56,75+8*Math.sin(beam),'#ffcd58bb');
        glow(12,-38,39,'#ffb73899');
      }
      if(kind==='chest')glow(0,-16,39+Math.cos(clock*3)*6,'#ffe97952');
    }else if(kind==='beacon')campfire(o===world.beacon&&s.field.burning);
    else{
      c.scale(o.scale,o.scale);
      if(world.work===o)c.rotate(.04*Math.sin(clock*27));
      field.prop(c,kind,o.variant);
      if(kind==='lamp')glow(0,-54,40,'#ffd25b69');
    }
    c.restore();
  }
  function drawActor(z,world,motion){
    const player=z===world.hero;
    c.save();c.translate(z.x,z.y);
    if(z.npc){
      if(z.y>world.hero.y&&z.y-world.hero.y<65&&Math.abs(z.x-world.hero.x)<31)c.globalAlpha=.5;
      if(z.id==='gate'){
        glow(0,-32,54,'#5afaffa9');
        oval(0,-5,33,11,'#16506faa','#66efff',3);
        oval(0,-33,22,34,'#165588cc','#ddffff',5);
        oval(0,-33,18,30,'#53c8ffd0','#24fac8',3);
        for(let i=0;i<8;i++){
          const a=i*tau/8+(motion?clock:0);
          oval(Math.cos(a)*24,-33+Math.sin(a)*35,3,3,'#fff8ab','#ab5904',1.4);
        }
        label('✦',0,-32,29,'#fffcd5','#0b96c5');
      }else drawTownsfolk(c,z.id,motion?clock:0);
    }else if(z===world.wolf){
      drawSpirit(c,{...z,time:clock});
    }else if(player){
      glow(0,-38,56,'#edffffc4');
      oval(0,-1,28,10,'#49edff4d','#087baf',3);
      oval(0,-1,27,9,'','#bbffff',2);
      if(world.rolling)glow(0,-33,53,'#00ffffbd');
      drawRanger(c,{...z,time:clock});
    }else{
      if(world.focus===z)oval(0,0,27*z.scale,11*z.scale,'','#f06428',3);
      c.scale(z.scale,z.scale);
      drawWalker(c,{...z,time:clock});
    }
    c.restore();
    if(!player && z.hp>0){
      bar(z.x,z.y-82*z.scale,45*z.scale,z.hp/z.max,z.elite?'#ff53af':'#ff5748');
      if(z.kind==='boss')worldLabel(world.region.boss,z.x,z.y-91*z.scale,16,'#ffec90','#492449');
    }
  }
  function emit(event){
    const {x,y,type,text}=event;
    if(spells.has(type))fx.add(event);
    if(type==='pain')shake=.17;
    if(text){
      const color=({hit:'#ffe28c',pain:'#ff9483',heal:'#78ffad',coin:'#ffe360',win:'#ffd452',alarm:'#ffd372',
        xp:'#a2ffda',drop:'#ffc5fd',ascend:'#fff58b',warp:'#a2ffff'})[type]||'#fff';
      const lift=({xp:85,drop:112,ascend:145,win:143,warp:101})[type]||58;
      particles.push({x,y:y-lift,type,text,color,life:type==='hit'?.58:lift>80?1.75:1.3,t:0});
    }
    if(type==='ice')particles.push({x,y,burst:true,life:.5,t:0});
    const colors={shatter:'#466cd8',hit:'#ffca58',chip:'#ad5c29',wood:'#dc893f',coal:'#536176',down:'#81eaff',win:'#ffd045',dash:'#ffffff',coin:'#ffd025',upgrade:'#ffdb7a',ice:'#57f8ff'};
    if(colors[type]){
      const count=type==='hit'||type==='chip'?5:type==='win'?38:15;
      for(let i=0;i<count;i++){
        const a=i*tau/count,speed=60+(i*27)%130;
        particles.push({x,y:y-29,color:i%3?colors[type]:'#fff',dx:Math.sin(a)*speed,dy:Math.cos(a)*speed-49,life:.43,t:0});
      }
    }
  }
  function effects(dt){
    for(let i=particles.length-1;i>=0;i--){
      const p=particles[i];p.t+=dt;
      const u=p.t/p.life;
      if(u>=1){particles.splice(i,1);continue}
      if(p.text)continue;
      c.globalAlpha=Math.min(1,2.4*(1-u));
      if(p.burst){
        const r=190*Math.sqrt(u);
        oval(p.x,p.y,r,r,'#88efff70','#fff',5);
        oval(p.x,p.y,r*.8,r*.8,'','#3eeaff',2);
      }else{
        oval(p.x+p.dx*p.t,p.y+p.dy*p.t+p.t*p.t*225,3,3,p.color);
      }
      c.globalAlpha=1;
    }
  }
  // Work in CSS pixels here so the labels stay readable at the smallest zoom.
  const overlaps=(a,b)=>Math.abs(a.x-b.x)<a.hw+b.hw+3&&Math.abs(a.y-b.y)<a.hh+b.hh+3;
  const titleFont='bold 13px Arial,sans-serif', roleFont='bold 11px Arial,sans-serif';
  const controls=[...document.querySelectorAll('#wild .vitals,#wild .supply,#wild .trailLinks,#wild .trailGoal,#wild .radar,#wild .fieldShortcuts button,#wild .moves button,#fieldStick')];
  function nameplates(actors,hero,s,target){
    tags.length=0;
    const u=Math.max(.89,Math.min(scale/.8,1),Math.min(scale,1.25));
    const occupied=actors.filter(z=>z.npc||z===hero).map(z=>({
      x:(z.x-left)*scale,y:(z.y-top-43)*scale,hw:21*scale,hh:31*scale
    }));
    for(const el of controls){
      const r=el.getBoundingClientRect();
      if(r.width)occupied.push({x:r.left+r.width/2,y:r.top+r.height/2,hw:r.width/2,hh:r.height/2});
    }
    c.save();c.textAlign='center';c.textBaseline='middle';
    for(const z of actors){
      if(!z.npc&&!z.elite)continue;
      const mark=z.npc?FrostRPG.mark(s.rpg,z.id):'';
      const active=z===target;
      const title=z.elite?t('精英 · ','Elite · ')+z.elite:z.id==='gate'&&en?z.name+' '+z.role:z.name;
      const role=en && z.npc && z.id!=='gate' && z.role;
      let hw=(z.elite?49:mark?37.5:30)*u;
      if(en){
        c.font=titleFont;
        let textWidth=c.measureText(title).width;
        if(role){
          c.font=roleFont;
          textWidth=Math.max(textWidth,c.measureText(role).width);
        }
        hw=Math.ceil(textWidth+(mark?32:16))*u/2;
      }
      const hh=(role?16:11)*u;
      const x=(z.x-left)*scale;
      const y=(z.y-top-(z.elite?82*z.scale:z.h+5))*scale-hh-3;
      if(x<0||x>w||y<-hh||y>h-hh)continue;
      const origin=Math.max(hw+3,Math.min(w-hw-3,x));
      const tag={object:z,x:en?origin:x,y:en?Math.max(hh+2,y):y,hw,hh};
      // Keep labels away from neighbouring faces. Prefer a short sideways
      // nudge, then stack above if the captain steps between two villagers.
      if(z.npc || en || z.elite){
        const step=2*hh+5;
        const below=(z.y-top)*scale+hh+8;
        let placed=false;
        for(const row of [y,y-step,below,y-2*step,below+step]){
          if(row<hh+2||row>h-hh-2)continue;
          const xs=[origin];
          for(const b of occupied){
            if(Math.abs(b.y-row)<b.hh+hh+3)xs.push(b.x+b.hw+hw+4,b.x-b.hw-hw-4);
          }
          xs.sort((a,b)=>Math.abs(a-origin)-Math.abs(b-origin));
          const cx=xs.find(a=>Math.abs(a-origin)<=hw&&a>=hw+2&&a<=w-hw-2&&
            !occupied.some(b=>overlaps({x:a,y:row,hw,hh},b)));
          if(cx!==undefined){tag.x=cx;tag.y=row;tag.below=row>=below;placed=true;break}
        }
        if(!placed&&occupied.some(b=>overlaps(tag,b)))continue;
      }
      tags.push(tag);occupied.push(tag);
      const trim=active?'#ffe178':z.elite?'#ffb46e':'#a0f5ec';
      c.save();c.translate(tag.x,tag.y);c.scale(u,u);
      const width=hw/u,height=hh/u;
      if(z.npc){
        const tail=Math.max(7-width,Math.min(width-7,(x-tag.x)/u));
        const d=tag.below?-1:1;
        line(tail,d*(height-1),tail,d*(height+3),trim,3);
      }
      c.beginPath();c.roundRect(-width,-height,width*2,height*2,9);
      c.fillStyle=z.elite?'#520f44':active?'#523315':'#0a354af2';c.fill();
      c.strokeStyle=trim;c.lineWidth=active?2:1.4;c.stroke();
      if(en){
        // The second line keeps occupations visible in a crowded settlement.
        const centre=mark?-9:0;
        c.font=titleFont;c.fillStyle=z.elite?'#ffe5a2':'#fff';
        c.fillText(title,centre,role?-5.5:.5);
        if(role){
          c.font=roleFont;c.fillStyle=active?'#ffe178':'#93f3ec';
          c.fillText(role,centre,7);
        }
      }else if(z.elite){
        c.font='900 13px system-ui,sans-serif';c.fillStyle='#ffe5a2';
        c.fillText(title,0,.5);
      }else{
        c.font='900 12px system-ui,sans-serif';c.fillStyle='#fff';
        c.fillText(z.name,15.5-width,.5);
        c.fillStyle=active?'#ffe178':'#93f3ec';c.fillText(z.role,42.5-width,.5);
      }
      if(mark){
        oval(width-11,0,8,8,mark==='!'?'#ffd34e':'#69ffc0','#fffad5',1);
        c.font='1000 14px system-ui,sans-serif';c.fillStyle='#253241';
        c.fillText(mark,width-11,0);
      }
      c.restore();
    }
    c.restore();
  }
  function floatingText(){
    const occupied=tags.slice();
    if(marker)occupied.push({...marker,hw:14,hh:12});
    c.save();c.textBaseline='middle';
    for(const p of particles){
      if(!p.text)continue;
      const u=p.t/p.life;
      const size=(p.type==='ascend'?18:14)*Math.max(1,Math.min(1.5,scale));
      c.font='900 '+size+'px "Microsoft YaHei",system-ui,sans-serif';
      const lines=[];
      if(en && c.measureText(p.text).width>w-16){
        let row='';
        for(const word of p.text.split(/\s+/)){
          const test=row?row+' '+word:word;
          if(row&&c.measureText(test).width>w-16){lines.push(row);row=word}
          else row=test;
        }
        lines.push(row);
      }else lines.push(p.text);
      const hw=Math.min(w-12,Math.max(...lines.map(line=>c.measureText(line).width)))*.5+4;
      const hh=size*.55*lines.length;
      const x=Math.max(hw,Math.min(w-hw,(p.x-left)*scale));
      const box={x,y:(p.y-top-u*68)*scale,hw,hh};
      // A single hit may produce damage, XP, equipment and a level all at once.
      for(let i=0;i<=occupied.length;i++){
        const hit=occupied.find(b=>overlaps(box,b));
        if(!hit)break;
        box.y=hit.y-hit.hh-hh-4;
      }
      occupied.push(box);
      c.globalAlpha=Math.min(1,2.4*(1-u));
      lines.forEach((line,i)=>label(line,x,box.y+(i-(lines.length-1)*.5)*size*1.1,
        size,p.color,p.type==='ascend'?'#81351a':'#103453',w-12));
    }
    c.restore();
  }
  function pointer(object,player){
    marker=null;
    if(!object)return;
    const tag=tags.find(b=>b.object===object);
    const height=object.h||(object.kind==='boss'?110:88)*(object.scale||1);
    const x=tag?tag.x:(object.x-left)*scale;
    const y=tag&&!tag.below?tag.y-tag.hh-16:(object.y-top-height)*scale-14;
    const safeTop=h<495?77:Math.min(180,h*.28),safeBottom=h<495?66:142;
    let tx=x,ty=y;
    let a=0;
    if(x<18||x>w-18||y<(tag?18:safeTop)||y>h-safeBottom){
      const cx=Math.max(18,Math.min(w-18,(player.x-left)*scale));
      const cy=Math.max(safeTop,Math.min(h-safeBottom,(player.y-top)*scale));
      const dx=x-cx,dy=y-cy;
      const fr=Math.min(dx?(dx<0?18-cx:w-18-cx)/dx:Infinity,dy?(dy<0?safeTop-cy:h-safeBottom-cy)/dy:Infinity);
      tx=cx+fr*dx;ty=cy+fr*dy;a=Math.atan2(dy,dx)-Math.PI/2;
    }
    for(let i=0;i<tags.length;i++){
      const hit=tags.find(b=>overlaps({x:tx,y:ty,hw:14,hh:12},b));
      if(!hit)break;
      ty=hit.y+(ty<h*.5?1:-1)*(hit.hh+16);
    }
    marker={x:tx,y:ty,object};
    c.save();c.translate(tx,ty);c.rotate(a);c.translate(0,Math.sin(clock*4)*4);
    c.beginPath();c.moveTo(-12,-10);c.lineTo(0,-6);c.lineTo(12,-10);c.lineTo(0,6);c.closePath();
    c.strokeStyle='#65370c';c.lineWidth=5;c.stroke();c.fillStyle='#ffbd21';c.fill();
    line(-10,-10,0,-6,'#fff1a1',2);line(0,-6,10,-10,'#fff1a1',2);c.restore();
  }
  function danger(a){
    const progress=1-a.left/a.duration;
    c.save();c.translate(a.x,a.y);c.rotate(a.angle);
    c.fillStyle='rgba(235,34,65,'+(.18+.28*progress)+')';
    c.strokeStyle='#c91d39';c.lineWidth=2.5;
    c.beginPath();
    if(a.kind==='line')c.rect(-320,-38,640,76);
    else if(a.kind==='cross'){
      c.moveTo(-210,-42);
      for(let i=0;i<4;i++){
        c.lineTo(-42,-42);c.lineTo(-42,-210);c.lineTo(42,-210);c.rotate(Math.PI/2);
      }
      c.closePath();
    }else{
      c.arc(0,0,a.r,0,tau);
      if(a.kind==='ring'){c.moveTo(80,0);c.arc(0,0,80,0,tau,true)}
    }
    c.fill('evenodd');c.stroke();c.clip('evenodd');
    c.lineWidth=3;c.strokeStyle='#ffedb760';c.beginPath();
    for(let x=-700;x<700;x+=26){c.moveTo(x,-380);c.lineTo(x+400,380)}
    c.stroke();c.restore();
  }
  function paint(world,s,dt,motion){
    const {map,hero,foes,loot,shots,wolf}=world;
    if(!floor)floor=map.region?RegionArt.ground(map):field.ground(map.width,map.height,map.paths,map.plazas);
    clock+=dt;
    w=canvas.clientWidth;h=canvas.clientHeight;
    ratio=Math.min(window.devicePixelRatio||1,2);
    if(!w||!h)return;
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    }
    scale=Math.max(w/map.width,h/map.height,Math.min(1.55,Math.max(.71,Math.min(w/488,h/670))));
    const vw=w/scale,vh=h/scale;
    left=Math.max(0,Math.min(map.width-vw,hero.x-vw*.5));
    top=Math.max(0,Math.min(map.height-vh,hero.y-vh*.55));
    shake=Math.max(0,shake-dt);
    if(shake&&motion){left+=shake*18*Math.sin(clock*109);top+=shake*18*Math.cos(clock*83)}
    world.visibility=z=>z.x>=left+15 && z.x<=left+vw-15 && z.y>=top+20 && z.y<=top+vh+18;
    c.setTransform(ratio*scale,0,0,ratio*scale,-left*ratio*scale,-top*ratio*scale);
    c.lineCap=c.lineJoin='round';
    c.drawImage(floor,0,0);
    sanctuary(world.safeZone,motion);
    const visible=o=>o.x>=left-130&&o.x<=left+vw+130&&o.y>=top-50&&o.y<=top+vh+240;
    const objects=[...map.details.filter(visible),...map.objects.filter(visible)];
    const npcs=world.npcs.filter(visible);
    if(hero.moving && clock-foot>.096){
      foot=clock;
      marks.push({x:hero.x+(marks.length%2?6:-6),y:hero.y,time:clock});
    }
    while(marks.length && clock-marks[0].time>4)marks.shift();
    for(const m of marks)oval(m.x,m.y,3.5,5.5,'#487cad59');
    for(const o of objects){
      if(o.down||o.kind==='drift')continue;
      const size=o.w||110;
      oval(o.x-size*.06,o.y+1,size*.46,size*.14,'#3d65983b');
      oval(o.x,o.y,size*.3,size*.1,'#3157854a');
    }
    const actors=[...npcs,hero,...foes.filter(visible)];
    const attacks=foes.filter(z=>z.special);
    for(const z of attacks)danger(z.special);
    if(wolf&&visible(wolf))actors.push(wolf);
    for(const z of actors){
      oval(z.x-3,z.y,23*(z.scale||1),9*(z.scale||1),'#19325f52');
      if(z.elite)eliteAura(z,motion);
      if(z.attack&&z!==wolf){
        const r=z.kind==='boss'?101:z.elite?84:59;
        oval(z.x,z.y,r,r,'#ed393927','#dd3347',1.5);
        oval(z.x,z.y,r*z.attack,r*z.attack,'#df391540');
      }
    }
    if(world.strike){
      const {x,y,r,left:remaining}=world.strike;
      oval(x,y,r,r,'#ea27343b','#b31931',3);
      oval(x,y,r*(1-remaining/1.06),r*(1-remaining/1.06),'#ec184770','#fffeae');
      worldLabel(t('闪避！','Dodge!'),x,y+49,16,'#fff7ad','#952331');
    }
    const dest=world.destination;
    if(dest)oval(dest.x,dest.y,16+3*Math.sin(clock*6),9,'#008ad466','#fff',2);
    const objective=world.guide();
    if(objective.target){
      const t=objective.target;
      oval(t.x,t.y,38,13,'#ffc33745','#f8aa24',2);
    }
    for(const l of loot){
      oval(l.x,l.y,11,4,'#67490a50');
      c.save();c.translate(l.x,l.y-12-3*Math.sin(clock*5+l.x));
      glow(0,0,21,'#ffe872dc');
      oval(0,0,10,11,'#fff18a','#ac5905',2);oval(0,0,7,8,'#ffbc13','#ffe45e');
      line(0,-4,0,4,'#fff79e',3);c.restore();
    }
    const layers=objects.concat(actors).sort((a,b)=>a.y-b.y);
    for(const item of layers){
      if(item.npc||item.stride!==undefined)drawActor(item,world,motion);
      else drawProp(item,world,s,npcs);
    }
    for(const shot of shots){
      const {x,y,dx,dy}=shot;
      line(x,y-31,x-dx*32,y-31-dy*32,'#ff942b',shot.heavy?9:6);
      line(x,y-31,x-dx*30,y-31-dy*30,'#fffcb0',3);
      glow(x,y-31,17,'#ffe359c9');
    }
    fx.draw(c,dt,motion);
    if(attacks.length){
      const a=attacks[0].special;
      worldLabel(tips[a.kind]+' '+a.left.toFixed(1)+'s',hero.x,hero.y-107,Math.max(15,13/scale),'#fff6ba','#942244');
    }
    if(world.work)bar(hero.x,hero.y-90,64,world.progress,'#ffce4a');
    if(world.near&&names[world.near.kind]){
      const o=world.near;
      worldLabel(names[o.kind]+' Lv.'+s.level[o.kind],o.x,o.y+o.r*.38+15,15,'#ffea90');
    }
    effects(dt);
    c.setTransform(ratio,0,0,ratio,0,0);
    nameplates(actors,hero,s,objective.target);
    pointer(objective.target,hero);
    floatingText();
    if(hero.hurt>0){
      const edge=c.createRadialGradient(w*.5,h*.55,45,w*.5,h*.55,Math.max(w,h)*.62);
      edge.addColorStop(0,'#d8243100');edge.addColorStop(1,'#e0213588');
      c.globalAlpha=hero.hurt;c.fillStyle=edge;c.fillRect(0,0,w,h);c.globalAlpha=1;
    }
    if(motion){
      c.fillStyle=map.region?world.region.color+'af':'#ffffffc7';c.beginPath();
      for(let i=0;i<88;i++){
        const x=(w*((.617*i)%1)+clock*(9+i%27)+Math.sin(i+clock)*15)%w;
        const y=(h*((.751*i)%1)+clock*(23+i%39))%h;
        c.moveTo(x,y);c.arc(x,y,.6+i%4*.45,0,tau);
      }
      c.fill();
    }
  }
  function point(x,y,tap){
    if(tap){
      const tag=tags.find(b=>Math.abs(x-b.x)<=b.hw+2&&Math.abs(y-b.y)<=b.hh+2);
      const o=tag?.object||(marker&&Math.hypot(marker.x-x,marker.y-y)<25&&marker.object);
      if(o)return {x:o.x,y:o.y-(o.h||65)*.4,tracked:tag?null:o};
    }
    return {x:x/scale+left,y:y/scale+top};
  }
  return {paint,emit,point,reset:()=>{particles.length=marks.length=tags.length=0;marker=floor=null;foot=0;fx.reset()}};
}
