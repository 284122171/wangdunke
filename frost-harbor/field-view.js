// Project a moving window of the snowfield onto a single canvas. Actors and props
// share the same ground plane and are drawn back to front at their foot positions.
function createFieldView(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  const field=createSnowfield();
  let floor,w,h,scale,ratio,left,top,marker,clock=0,shake=0,foot=0;
  const particles=[],marks=[],sprites={};
  const tau=Math.PI*2;
  const names={tower:'暖光塔',lodge:'旅舍',mill:'伐木场',garden:'暖棚'};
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
  function label(text,x,y,size=14,color='white',stroke='#103453'){
    c.font='900 '+size+'px "Microsoft YaHei",system-ui,sans-serif';c.textAlign='center';
    c.lineWidth=3.8;c.strokeStyle=stroke;c.strokeText(text,x,y);
    c.fillStyle=color;c.fillText(text,x,y);
  }
  function bar(x,y,width,ratio,color){
    c.fillStyle='#12304b';c.beginPath();c.roundRect(x-width*.5-2,y-2,width+4,9,5);c.fill();
    if(ratio>0){
      c.fillStyle=color;c.beginPath();c.roundRect(x-width*.5,y,width*Math.min(1,ratio),5,4);c.fill();
    }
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
  function drawProp(o,world,s){
    let kind=o.kind;
    if(o.down){
      if(kind!=='pine')return;
      kind='stump';
    }
    c.save();c.translate(o.x,o.y);
    const hero=world.hero;
    if(o.y>hero.y && o.y-hero.y<(o.h||135)+30 && Math.abs(o.x-hero.x)<(o.w||100)*.52+6)c.globalAlpha=.4;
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
  function drawActor(z,world){
    const player=z===world.hero;
    c.save();c.translate(z.x,z.y);
    if(player){
      oval(0,-1,28,10,'#49edff4d','#087baf',3);
      oval(0,-1,27,9,'','#bbffff',2);
      if(world.rolling)glow(0,-33,53,'#00ffffbd');
    }else{
      if(world.focus===z)oval(0,0,27*z.scale,11*z.scale,'','#f06428',3);
      c.scale(z.scale,z.scale);
    }
    z.time=clock;
    if(player)drawRanger(c,z);
    else drawWalker(c,z);
    c.restore();
    if(!player && z.hp>0){
      bar(z.x,z.y-82*z.scale,45*z.scale,z.hp/z.max,'#ff5748');
      if(z.kind==='boss')label('冰原尸王',z.x,z.y-91*z.scale,16,'#ffec90','#492449');
    }
  }
  function emit(event){
    const {x,y,type,text}=event;
    if(type==='pain')shake=.17;
    if(text){
      const color=({hit:'#ffe28c',pain:'#ff9483',heal:'#78ffad',coin:'#ffe360',win:'#ffd452',alarm:'#ffd372'})[type]||'#fff';
      particles.push({x,y:y-58,text,color,life:type==='hit'?.58:1.3,t:0});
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
      c.globalAlpha=Math.min(1,2.4*(1-u));
      if(p.text){
        const cx=Math.max(left+85,Math.min(left+w/scale-85,p.x));
        label(p.text,cx,p.y-u*68,Math.max(16,13/scale),p.color);
      }else if(p.burst){
        const r=190*Math.sqrt(u);
        oval(p.x,p.y,r,r,'#88efff70','#fff',5);
        oval(p.x,p.y,r*.8,r*.8,'','#3eeaff',2);
      }else{
        oval(p.x+p.dx*p.t,p.y+p.dy*p.t+p.t*p.t*225,3,3,p.color);
      }
      c.globalAlpha=1;
    }
  }
  function pointer(object,player){
    marker=null;
    if(!object)return;
    const px=object.x,py=object.y-(object.h||86)-8;
    const x=(px-left)*scale,y=(py-top)*scale;
    const safeTop=h<495?71:120, safeBottom=h<495?66:142;
    let tx=x,ty=y;
    let a=0;
    if(x<15||x>w-15||y<safeTop||y>h-safeBottom){
      const cx=(player.x-left)*scale,cy=(player.y-top)*scale;
      const dx=x-cx,dy=(object.y-top)*scale-cy;
      const fr=Math.min(1,(dx<0?18-cx:w-18-cx)/(dx||1),(dy<0?safeTop-cy:h-safeBottom-cy)/(dy||1));
      tx=cx+fr*dx;ty=cy+fr*dy;a=Math.atan2(dy,dx)-Math.PI/2;
    }
    marker={x:tx,y:ty,object};
    c.save();c.translate(tx,ty);c.rotate(a);c.translate(0,Math.sin(clock*4)*4);
    c.beginPath();c.moveTo(-12,-10);c.lineTo(0,-6);c.lineTo(12,-10);c.lineTo(0,6);c.closePath();
    c.strokeStyle='#65370c';c.lineWidth=5;c.stroke();c.fillStyle='#ffbd21';c.fill();
    line(-10,-10,0,-6,'#fff1a1',2);line(0,-6,10,-10,'#fff1a1',2);c.restore();
  }
  function paint(world,s,dt,motion){
    const {map,hero,foes,loot,shots}=world;
    if(!floor)floor=field.ground(map.width,map.height,map.paths,map.plazas);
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
    const visible=o=>o.x>=left-130&&o.x<=left+vw+130&&o.y>=top-50&&o.y<=top+vh+240;
    const objects=[...map.details.filter(visible),...map.objects.filter(visible)];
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
    const actors=[hero,...foes.filter(visible)];
    for(const z of actors){
      oval(z.x-3,z.y,23*(z.scale||1),9*(z.scale||1),'#19325f52');
      if(z.attack){
        const r=z.kind==='boss'?101:59;
        oval(z.x,z.y,r,r,'#ed393927','#dd3347',1.5);
        oval(z.x,z.y,r*z.attack,r*z.attack,'#df391540');
      }
    }
    if(world.strike){
      const {x,y,r,left:remaining}=world.strike;
      oval(x,y,r,r,'#ea27343b','#b31931',3);
      oval(x,y,r*(1-remaining/1.06),r*(1-remaining/1.06),'#ec184770','#fffeae');
      label('闪避！',x,y+49,16,'#fff7ad','#952331');
    }
    const dest=world.destination;
    if(dest)oval(dest.x,dest.y,16+3*Math.sin(clock*6),9,'#008ad466','#fff',2);
    const objective=world.objective();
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
      if(item.stride!==undefined)drawActor(item,world);
      else drawProp(item,world,s);
    }
    for(const shot of shots){
      const {x,y,dx,dy}=shot;
      line(x,y-31,x-dx*32,y-31-dy*32,'#ff942b',shot.heavy?9:6);
      line(x,y-31,x-dx*30,y-31-dy*30,'#fffcb0',3);
      glow(x,y-31,17,'#ffe359c9');
    }
    if(world.work)bar(hero.x,hero.y-90,64,world.progress,'#ffce4a');
    if(world.near&&names[world.near.kind]){
      const o=world.near;
      label(names[o.kind]+' Lv.'+s.level[o.kind],o.x,o.y+o.r*.38+15,15,'#ffea90');
    }
    effects(dt);
    c.setTransform(ratio,0,0,ratio,0,0);
    pointer(objective.target,hero);
    if(hero.hurt>0){
      const edge=c.createRadialGradient(w*.5,h*.55,45,w*.5,h*.55,Math.max(w,h)*.62);
      edge.addColorStop(0,'#d8243100');edge.addColorStop(1,'#e0213588');
      c.globalAlpha=hero.hurt;c.fillStyle=edge;c.fillRect(0,0,w,h);c.globalAlpha=1;
    }
    if(motion){
      c.fillStyle='#ffffffc7';c.beginPath();
      for(let i=0;i<88;i++){
        const x=(w*((.617*i)%1)+clock*(9+i%27)+Math.sin(i+clock)*15)%w;
        const y=(h*((.751*i)%1)+clock*(23+i%39))%h;
        c.moveTo(x,y);c.arc(x,y,.6+i%4*.45,0,tau);
      }
      c.fill();
    }
  }
  function point(x,y,tap){
    if(tap && marker && Math.hypot(marker.x-x,marker.y-y)<25){
      const o=marker.object;
      return {x:o.x,y:o.y-(o.h||65)*.4};
    }
    return {x:x/scale+left,y:y/scale+top};
  }
  return {paint,emit,point,reset:()=>{particles.length=marks.length=0;marker=null;foot=0}};
}
