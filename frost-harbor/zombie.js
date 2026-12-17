// Ice Harbor siege. Positions are in logical canvas units; all timing is in seconds.
(() => {
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const W=400, H=380, WALL=310;
  const waves=[
    'wwwwwwwwww', 'wwrwwrwwwrww', 'wwrwawwwrwbww',
    'warwrwwrwwrawrw', 'wwrawrwrrawawrwr', 'rrwawwrwwwbrwrwaw',
    'wwaarrwawwwrrwarwwr', 'rawawarrrwwrawawrrww', 'wawrrawrwwabwrwrwawrwa',
    'warwarrrwwaaawwwrrwwrwar', 'wwrrwaraawrraarwwrwwawarwa', 'arwwrawrrwaawrrwwbwrwwaarwrr'
  ];
  const types={
    w:{name:t('冻尸','Walker'),hp:5,speed:36,size:1,hit:14,coat:'#297a8c',skin:'#88d8ad'},
    r:{name:t('疾行尸','Runner'),hp:3,speed:56,size:.86,hit:12,coat:'#c04a3c',skin:'#a5de75'},
    a:{name:t('铁甲尸','Brute'),hp:12,speed:29,size:1.18,hit:23,coat:'#62559e',skin:'#85ccdb'},
    b:{name:t('冰角尸王','Frosthorn'),hp:32,speed:18,size:1.69,hit:60,coat:'#63345e',skin:'#67cdda'}
  };
  const guns=[
    {name:t('步枪','Rifle'),interval:.144,reload:1.16,power:3},
    {name:t('霰弹枪','Shotgun'),interval:.48,reload:1.45,power:8}
  ];
  // The checkpoint alone reproduces a wave. Late waves vary formation instead of
  // continually raising health, movement speed or spawn frequency.
  const formations = [
    [t('疾行先锋','Runner Rush'),t('红衣疾行尸居多，先守住近处。','Shoot the nearest red runners first.'),'rwwrr','wrwrw'],
    [t('铁甲纵队','Iron Guard'),t('铁甲尸耐打，切换霰弹枪近距集火。','Use the shotgun on armored brutes up close.'),'awwwr','wwarw'],
    [t('双线突袭','Twin Strike'),t('敌人结伴来袭，冰爆弹能减速全场。','Enemies arrive in pairs. Use Ice Blast to slow them.'),'rwawr','wwrwa'],
    [t('极夜巡防','Night Watch'),t('敌群交替来袭，趁间隙提前换弹。','Reload between groups.'),'wwarw','rwwwr']
  ];
  const perks = [
    [t('扩容','Ammo'),t('步枪 +8 · 霰弹 +2','+8 rifle<br>+2 shotgun')],
    [t('急冻','Ice Blast'),t('冰爆冷却 5 秒','5s cooldown')],
    [t('加固','Reinforce'),t('耐久 +20','+20 HP')]
  ];
  function endlessPlan(completed) {
    const wave=completed+1, level=Math.min(9,Math.floor(completed*.7));
    let seed=wave%2147483646+1;
    const random=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
    const mode=(wave+random(4))%4;
    const [name,hint,...blocks]=formations[mode];
    const count=13+Math.min(14,Math.floor(completed*.9))+random(4);
    const enemies=[];
    while(enemies.length<count) {
      const group=[...blocks[random(blocks.length)]];
      while(group.length) enemies.push(group.splice(random(group.length),1)[0]);
    }
    enemies.length=count;
    if(wave%3===0) enemies[Math.floor(count*.65)]='b';
    if(wave%15===0) enemies[Math.floor(count*.19)]='b';
    const bosses=wave%15===0?2:wave%3===0?1:0;
    return {wave, level, pattern:enemies.join(''), mode, offset:random(5), direction:random(2)?3:2,
      title:bosses===2?t('双王围城','Twin Bosses'):bosses?t('冰角尸王','Frosthorn'):name,
      hint};
  }
  const durability=(rank,hp,fortified)=>100+5*(rank-1)+hp+(fortified?20:0);
  const breachDamage=(key,armor)=>Math.max(1,types[key].hit-armor);
  function begin(stage, rank=1, plan=null, perk=0, stats={}) {
    const {attack=0,armor=0,hp=0,grenade=0,reload=0}=stats;
    const max=durability(rank,hp,plan && perk===2);
    const capacity=[18+2*(rank-1),6+Math.floor(rank/2)];
    if(plan && perk===0) { capacity[0]+=8; capacity[1]+=2; }
    return {stage, plan, pattern:plan?.pattern||waves[stage], cooldown:plan && perk===1?5:8,
      max, hp:max, capacity, ammo:capacity.slice(), weapon:0,
      attack, armor, iceLevel:grenade, reloadScale:1-reload/100,
      bullets:0, killed:0, escaped:0, spawned:0, zombies:[], elapsed:0, next:.05,
      fire:0, reload:0, grenade:0, freeze:0, phase:'play', aim:{x:200,y:145}, trigger:false};
  }
  function spawn(s) {
    const i=s.spawned++, key=s.pattern[i], attr=types[key];
    const lane=(i*(s.plan?.direction??3)+2+Math.floor(i/5)+(s.plan?.offset??s.stage))%5;
    const max=attr.hp+Math.floor(s.stage/3)*(key==='b'?7:key==='a'?2:1);
    s.zombies.push({id:i,key,hp:max,max,age:0,origin:58+lane*71,x:58+lane*71,y:64,
      speed:attr.speed*(1+s.stage*.022),size:attr.size,flash:0});
    const spacing=s.plan?.mode===2 ? (i%2===0 ? .48 : 1.5) : (i%5===1 ? .58 : i%5===2 ? 1.25 : 1);
    s.next += (1.17-s.stage*.034) * (key==='b' ? (s.plan?2:1.55) : spacing);
  }
  const reloadTime=s=>guns[s.weapon].reload*s.reloadScale;
  function reload(s) {
    if(!s.reload && s.ammo[s.weapon]<s.capacity[s.weapon]) s.reload=reloadTime(s);
  }
  function swap(s) {
    s.weapon=1-s.weapon;
    s.reload=0;
    if(!s.ammo[s.weapon]) reload(s);
  }
  function target(s) {
    let best=null, distance=Infinity;
    for (const z of s.zombies) {
      const d=Math.hypot(s.aim.x-z.x,(s.aim.y-z.y)*.87);
      if(z.hp>0 && d<distance && d<27*z.size+13) { best=z;distance=d; }
    }
    return best;
  }
  function hurt(s,z,damage,emit) {
    z.hp=Math.max(0,z.hp-damage);
    z.flash=.095;
    if (!z.hp) s.killed++;
    emit(z.hp?'hit':'vanish',z.x,z.y);
  }
  function shoot(s,emit) {
    const w=s.weapon;
    if(s.fire>0 || s.reload || !s.ammo[w]) return;
    s.fire=guns[w].interval;
    if (!--s.ammo[w]) reload(s);
    s.bullets++;
    const mark=target(s), point=mark||s.aim;
    emit(w?'blast':'shot',point.x,point.y);
    for (const z of s.zombies) {
      if (z===mark) hurt(s,z,guns[w].power+s.attack,emit);
      else if(w && z.hp>0 && Math.hypot(z.x-point.x,z.y-point.y)<57) hurt(s,z,4,emit);
    }
  }
  function burst(s,emit) {
    if(s.grenade || !s.zombies.some(z=>z.hp>0)) return;
    s.grenade=s.cooldown;
    s.freeze=1.6+.15*s.iceLevel;
    emit('ice',200,190);
    for(const z of s.zombies) if(z.hp>0) hurt(s,z,7+s.iceLevel,emit);
  }
  function step(s,dt,emit) {
    if(s.phase!=='play') return;
    s.elapsed+=dt;
    for(const k of ['fire','reload','grenade','freeze']) {
      if(s[k]>0) {
        s[k]=Math.max(0,s[k]-dt);
        if(k==='reload' && !s[k]) s.ammo[s.weapon]=s.capacity[s.weapon];
      }
    }
    s.next-=dt;
    const total=s.pattern.length;
    if(s.next<=0 && s.spawned<total) spawn(s);
    if(s.trigger) shoot(s,emit);
    for(const z of s.zombies) {
      if(!z.hp) continue;
      z.flash=Math.max(0,z.flash-dt);
      z.age+=dt*(s.freeze ? .22 : 1);
      z.y=64+z.age*z.speed;
      z.size=types[z.key].size*(.84+z.y*.0009);
      z.x=z.origin+Math.sin(z.age*(z.key==='r'?2.1:1.7)+z.id)*(z.key==='r'?24:9);
      if(z.y+22*z.size>=WALL) {
        z.hp=0;
        s.hp=Math.max(0,s.hp-breachDamage(z.key,s.armor));
        s.escaped++;
        emit('breach',z.x,WALL);
      }
    }
    s.zombies=s.zombies.filter(z=>z.hp>0);
    if(!s.hp) s.phase='lost';
    else if(s.spawned===total && !s.zombies.length) s.phase=s.killed?'won':'lost';
  }
  const stars=s=>s.phase!=='won'?0:s.hp>=s.max*.8?3:s.hp>=s.max*.45?2:1;
  if(typeof module!=='undefined' && module.exports) {
    module.exports={begin,step,shoot,reload,swap,burst,stars,waves,endlessPlan};
    return;
  }

  // Sprites are painted at the size of the current device, terrain is cached once.
  function brushes(c) {
    const paint=(fill,stroke,width)=>{
      if(fill) { c.fillStyle=fill; c.fill(); }
      if(stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke(); }
    };
    const box=(x,y,w,h,r,...ink)=>{c.beginPath();c.roundRect(x,y,w,h,r);paint(...ink);};
    const oval=(x,y,w,h,...ink)=>{c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);paint(...ink);};
    const poly=(coords,...ink)=>{
      c.beginPath();
      for(let i=0;i<coords.length;i+=2) c.lineTo(coords[i],coords[i+1]);
      c.closePath();
      paint(...ink);
    };
    const wash=(top,y,height,bottom)=>{
      const gradient=c.createLinearGradient(0,y,0,y+height);
      gradient.addColorStop(0,top);gradient.addColorStop(1,bottom);
      return gradient;
    };
    return {box,oval,poly,wash};
  }

  function terrain(stage,scale) {
    const canvas=document.createElement('canvas');
    canvas.width=W*scale; canvas.height=H*scale;
    const c=canvas.getContext('2d'), {box,oval,poly,wash}=brushes(c);
    c.scale(scale,scale);
    let seed=stage+1;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    box(0,0,W,H,0,wash(['#114661','#173588','#462975','#18123a'][stage>>2],0,69,'#6bdeed'));
    oval(282,25,15,15,'#fffadb');
    for(let i=0;i<19;i++) {
      const x=random()*W, y=random()*36;
      poly([x-43,68,x,y,x+53,68],'#507aac');
      poly([x-14,y+17,x,y,x+20,y+21,x,y+12,x-6,y+21],'#b2edff');
    }
    box(0,49,400,335,0,wash('#558ab7',50,300,'#e4f8ff'));
    poly([95,49,305,49,405,344,-5,344],wash('#75abc7',49,284,'#c2e5fc'));
    for(let i=0;i<300;i++) {
      const x=random()*400,y=54+random()*256;
      oval(x,y,2+random()*10,1,i%2?'#e7faff4e':'#25578424');
    }
    for(const flip of [0,1]){
      c.save();
      if(flip) {c.translate(W,0);c.scale(-1,1);}
      for(let i=0;i<10;i++) {
        const x=i<4?12+i*20:random()*18-5;
        const y=i<4?61+random()*16:36*i-52, r=i<4?12:22;
        box(x-3,y-10,6,19,1,'#55343d');
        for(let l=2;l>=0;l--) {
          const end=y-r+l*r*.55,w=r*(.62+l*.17);
          poly([x-w,end,x,end-1.35*r,x+w,end,x,end+r*.18],'#154666');
          poly([x-w,end-3,x,end-1.35*r,x+w,end-3,x+5,end-6,x,end-2,x-7,end-6],'#dcefff');
        }
      }
      c.restore();
    }
    for(let i=0;i<2;i++) {
      const x=i?369:31;
      box(x-4,242,8,48,2,'#163750');
      box(x-9,235,18,19,4,'#ffbe52','#1c394d',3);
      box(x-3,238,6,13,3,'#fffadd');
      poly([x-14,236,x,226,x+14,236],'#193749');
      const glow=c.createRadialGradient(x,243,0,x,243,34);
      glow.addColorStop(0,'#ffbb5c99'); glow.addColorStop(1,'#ffba3a00');
      oval(x,243,34,34,glow);
    }
    box(0,WALL,400,70,0,wash('#406889',WALL,70,'#0b2138'));
    for(let i=0;i<=16;i++) {
      const x=i*25-11;
      box(x,WALL,24,34,4,wash('#edbb69',WALL,34,'#773e25'),'#482726',1.5);
      box(x-1,WALL-2,26,10,5,'#edfaff');
      oval(x+12,WALL+19,2.8,2.8,'#233855');
    }
    box(0,341,400,7,0,'#18304c');
    return canvas;
  }
  function zombie(c,b,z,icy) {
    const {box,poly,oval,wash}=b, ink='#122438';
    const {coat,skin}=types[z.key], swing=Math.sin(z.age*(z.key==='r'?15:9));
    const boss=z.key==='b', armor=z.key==='a'||boss, fast=z.key==='r';
    c.save();
    c.translate(z.x,z.y);
    c.scale(z.size,z.size);
    oval(0,23,20,5,'#0e3f6960');
    for (const side of [-1,1]) {
      box(7*side-5,9,10,14+side*3*swing,4,'#24334a',ink,1.6);
      box(7*side-6,16+side*3*swing,12,8,3,'#405467',ink,1.6);
    }
    c.translate(0,-Math.abs(swing)*2);
    box(-14,-6,28,24,7,wash(coat,0,19,'#1f354d'),ink,2);
    box(-1,2,2,15,1,'#ffe498');
    box(-14,10,28,5,2,'#714e3a');
    box(-4,9,8,7,1,'#f4b74d',ink,1);
    for(const side of [-1,1]) {
      c.save();
      c.translate(side*14,2);
      c.rotate(side*(.42+swing*side*.28));
      box(-5,-2,11,17,4,coat,ink,1.6);
      box(-6,5,13,5,2,'#e4e5da',ink,1.2);
      oval(0,14,6,5,skin,ink,1.6);
      c.restore();
    }
    c.rotate(swing*.075);
    oval(0,-10,19,17,'#e9e6d7',ink,2);
    box(-14,-22,28,26,10,wash(skin,-19,27,'#388579'),ink,1.8);
    for(const side of [-1,1]) {
      oval(side*7,-9,5.5,6,'#192c43');
      oval(side*7,-9,3,3.5,armor?'#ff794b':'#faff71');
      oval(side*7-1,-10,1,1,'#fff');
    }
    box(-6,-3,12,5,2,'#192038');
    box(-4,-3,3,3,1,'#fff');
    box(2,-3,2,2,0,'#fff');
    if(boss) {
      for(const d of [-1,1]) poly([d*10,-22,d*22,-23,d*26,-36,d*30,-22,d*23,-13,d*14,-13],
        wash('#ffffff',-34,24,'#16a8d4'),ink,1.6);
    }
    box(-16,-30,32,14,7,wash(armor?'#afcaee':coat,-30,15,armor?'#486380':'#223d54'),ink,2);
    box(-18,-21,36,6,2,armor?'#e4ac53':fast?'#ffbd65':'#467b98',ink,1.7);
    if(armor) {
      box(-2,-28,4,15,2,'#ffc758',ink,1);
      poly([-6,-23,0,-29,6,-23,0,-17],boss?'#ff5655':'#54fff8',ink,1.3);
    } else oval(-6,-29,6,4,'#f1fcff');
    if(icy || z.flash>0) oval(0,-4,21,29,z.flash>0?'#fff7a986':'#8ffcff66');
    const w=boss?55:31;
    box(-w/2,-41,w,5,2,'#192637');
    box(-w/2+1,-40,(w-2)*z.hp/z.max,3,1,boss?'#ff9d42':'#ff5752');
    c.restore();
  }

  function render(c,b,back,s,effects,clock) {
    const {box,poly,oval,wash}=b;
    c.drawImage(back,0,0,W,H);
    for(let i=0;i<55;i++) {
      const f=.6+(i%4)*.34;
      oval((i*137+clock*17)%400,(i*61+clock*(20+9*f))%380,f,f,'#ffffffcf');
    }
    for(const z of s.zombies) zombie(c,b,z,s.freeze>0);
    if (s.freeze>0) box(0,0,W,H,0,'#3ce6ff25');
    const mark=target(s), aim=mark||s.aim;
    const angle=Math.atan2(aim.x-200,354-aim.y);
    c.save();
    c.translate(200,355);
    oval(0,0,43,17,'#16354a');
    oval(0,-6,36,17,wash('#79a9b7',-20,30,'#264255'),'#e5ab59',3);
    c.rotate(angle);
    c.translate(0,s.fire>guns[s.weapon].interval-.07?4:0);
    const w=s.weapon?20:14;
    box(-w/2,-48,w,46,3,'#25394b','#101a2c',3);
    box(-w/2+3,-46,3,39,1,'#90aaba');
    box(-w/2-2,-43,w+4,6,1,'#eba846');
    if(s.weapon) box(0,-49,2,45,1,'#070d1d');
    oval(0,0,17,18,wash('#256487',-18,35,'#16324a'),'#162331',2);
    poly([0,-12,8,0,0,12,-8,0],'#ffc34c');
    c.restore();
    for (const e of effects) {
      const t=e.life/e.max;
      c.globalAlpha=t;
      if(e.type==='shot'||e.type==='blast') {
        const count=e.type==='blast'?2:0;
        for(let i=-count;i<=count;i++) {
          const px=e.x+i*18, py=e.y+Math.abs(i)*8;
          const dx=200+Math.sin(e.angle)*46,dy=354-Math.cos(e.angle)*46;
          poly([dx-2,dy,dx+2,dy,px,py],'#fff799','#ffb542',1);
          oval(dx,dy,12*t,12*t,'#ffdf68');
        }
      } else if(e.type==='breach') {
        box(0,WALL-25,400,60,0,wash('#fb412000',WALL-25,60,'#ff2d23'));
      } else if(e.type==='ice') {
        oval(e.x,e.y,300*(1-t),300*(1-t),'#c2f9ff99','#bdffff',8);
      } else {
        const radius=(e.type==='vanish'?35:16)*(1-t);
        for(let i=0;i<9;i++) {
          oval(e.x+radius*Math.cos(i*.7),e.y+radius*Math.sin(i*.7),2+t,2+t,
            i%2?'#fff2af':'#edfdff');
        }
      }
      c.globalAlpha=1;
    }
    const x=s.aim.x,y=s.aim.y;
    const cross=mark?'#ffcf40':'#fff';
    oval(x,y,15,15,null,'#122835',4);
    oval(x,y,15,15,null,cross,2);
    oval(x,y,2,2,cross);
    for(const sign of [-1,1]){
      box(x-1,y+sign*16-5,2,10,1,cross);
      box(x+sign*16-5,y-1,10,2,1,cross);
    }
    if(s.reload) {
      box(132,323,136,10,4,'#061a30');
      box(134,325,132*(1-s.reload/reloadTime(s)),6,3,'#ffd577');
    }
  }

  const styleText=`
    .fz {font-size:clamp(13px,3.6vw,16px);font-weight:700;color:#e6f6ff;text-align:center}
    .fz-status {display:flex;gap:7px;align-items:center;font-size:.92em;margin-bottom:7px}
    .fz-health {height:10px;flex:auto;border-radius:9px;background:#03182a;overflow:hidden}
    .fz-health i {display:block;height:100%;background:linear-gradient(#97fff4,#00b184)}
    .fz-wrap {position:relative;border-radius:15px;border:2px solid #8fb0c8;overflow:hidden;isolation:isolate}
    .fz-wrap canvas {display:block;width:100%;height:auto;max-height:54dvh;touch-action:none;cursor:crosshair}
    .fz-cover {position:absolute;inset:0;display:flex;align-items:center;justify-content:flex-end;flex-direction:column;
      gap:8px;padding:10px 14px;background:linear-gradient(transparent 5%,#001b320d 38%,#051d36f5 67%);text-shadow:0 1px 2px #001f33}
    .fz-cover strong {display:block;color:#ffe49e;font-size:1.3em}
    #content .fz-cover button.gold {min-width:60%;min-height:40px}
    .fz-keys {display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:10px 0 6px}
    .fz-keys button,.fz-status button {padding:6px;border-radius:10px;border:1px solid #6c9fbf;box-shadow:0 2px 2px #021222;
      color:white;background:linear-gradient(#295574,#103451);text-shadow:0 1px #00243c}
    .fz-keys button {min-height:49px}
    .fz-keys button:last-child {background:linear-gradient(#258ca7,#075776);border-color:#79daef}
    .fz-keys button:first-child {color:#ffdf9a;border-color:#f7c677}
    .fz-keys span {display:block;font-size:.82em;color:#c8e7fb;margin-top:3px}
    .fz-status button {font-size:.94em;padding:7px 11px}
    .fz-hint {font-size:.84em;color:#b6d6ee}
    .fz-gear {display:flex;justify-content:center;gap:2px .75em;flex-wrap:wrap;margin-bottom:5px;
      font-size:.84em;color:#ffdf96;overflow-wrap:anywhere}
    .fz-perks {display:flex;gap:5px;margin:10px 0 6px}
    .fz-perks button {min-width:0;flex:1;padding:7px 1px;border-radius:10px;background:#102c49;
      color:#cfebfd;border:1px solid #416684}
    .fz-perks button[aria-pressed="true"] {background:linear-gradient(#2e6072,#163950);color:#ffe394;border-color:#fcc969}
    .fz-perks span {display:block;font-size:.79em;font-weight:500;margin-top:3px}
    @media(max-height:520px) and (orientation:landscape) {
      .fz {display:grid;grid-template-columns:1fr 91px;column-gap:8px;align-items:center}
      .fz-status {grid-column:span 2;margin-bottom:5px}
      .fz-keys {grid-template-columns:1fr;margin:0}
      .fz-perks {flex-direction:column;margin:0}
      .fz-hint,.fz-gear {grid-column:span 2}
      .fz-cover {font-size:12px;padding:5px 10px;gap:3px}
      #content .fz-cover button.gold {min-height:32px;padding:.45em 1em}
    }
  `;

  function start(root,stage,win,rank=1,stats={},plan=null) {
    const style=document.createElement('style');
    style.textContent=styleText+(en?`
      .fz-keys{grid-template-columns:repeat(3,minmax(0,1fr))}
      .fz-keys button,.fz-perks button{padding-inline:2px;white-space:normal;overflow-wrap:anywhere}
      .fz-cover{font-size:.94em;padding-inline:8px;text-wrap:balance}
      .fz-cover strong{font-size:1.2em;overflow-wrap:anywhere}
      .fz-hint{text-wrap:pretty}
      @media(max-height:520px) and (orientation:landscape){
        .fz-keys{grid-template-columns:minmax(0,1fr)}
        .fz-keys button,.fz-perks button{font-size:13px}
        .fz-cover{font-size:12px;overflow:auto}
      }
    `:'');
    document.head.append(style);
    const box=document.createElement('div');
    box.className='fz';
    const pattern=plan?.pattern||waves[stage], hasBoss=pattern.includes('b');
    const headline=plan ? t('第 '+plan.wave+' 波','Wave '+plan.wave)+' · '+plan.title : (hasBoss?t('首领来袭 · 冰角尸王','Boss · Frosthorn'):t('守住冰港防线','Defend the Harbor'));
    const intro=plan?t('按住拖动射击，至少击退 1 只。<br>过波存档，失守只重试本波。','Hold and drag to fire. Stop at least one.<br>Every cleared wave is saved.'):t('按住拖动连射，打空自动换弹。<br>至少击退 1 只，保留 80% 耐久获三星。','Hold and drag to fire. Auto-reload.<br>Stop at least one. Keep 80% HP for 3 stars.');
    const hint=t('切换霰弹枪打击成群目标，冰爆弹能减速全场。','Use the shotgun on groups. Ice Blast slows all enemies.');
    box.innerHTML=`
      <div class="fz-status"><span class="fz-hp"></span><span class="fz-health"><i></i></span>
        <span class="fz-count"></span><button data-za="pause">${t('暂停','Pause')}</button></div>
      <div class="fz-wrap">
        <canvas tabindex="0" aria-label="${t('按住并拖动瞄准，或用方向键移动准星和空格键开枪','Hold and drag to fire, or use arrow keys to aim and Space to shoot')}"></canvas>
        <div class="fz-cover">
          <strong>${headline}</strong>
          <div>${intro}</div>
          <button class="gold" data-za="start">${t('开始守卫','Start')}</button>
        </div>
      </div>
      ${plan?`<div class="fz-perks" role="group" aria-label="${t('本波装配','Wave perks')}">
        ${perks.map(([name,desc],i)=>`<button data-za="perk${i}">${name}<span>${desc}</span></button>`).join('')}
        </div>`:''}
      <div class="fz-keys">
        <button data-za="swap" title="${t('Q 切换步枪和霰弹枪','Q · Swap rifle and shotgun')}"></button>
        <button data-za="reload" title="${t('R 重新装填','R · Reload')}"></button>
        <button data-za="ice" title="${t('G 发射冰爆弹','G · Ice Blast')}"></button>
      </div>
      <div class="fz-gear" hidden></div>
      <div class="fz-hint">${hint}</div>`;
    root.replaceChildren(box);
    const get=selector=>box.querySelector(selector);
    const canvas=get('canvas'), c=canvas.getContext('2d'), b=brushes(c);
    const scale=Math.min(2,window.devicePixelRatio||1);
    canvas.width=W*scale; canvas.height=H*scale;
    c.scale(scale,scale);
    const back=terrain(plan?plan.wave%16:stage,scale);
    let perk=0, s=begin(stage,rank,plan,perk,stats), frame=0, prev=0, stopped=false, pointer=null;
    const loss=breachDamage('b',s.armor);
    const waveHint=hasBoss?t('尸王突破扣 '+loss+' 耐久，集火拦截。','Stop the boss or lose '+loss+' HP.'):plan?.hint;
    const gear=[stats.weapon,s.attack&&t('攻击 +','ATK +')+s.attack,s.armor&&t('护甲 +','Armor +')+s.armor,
      stats.hp&&t('耐久 +','HP +')+stats.hp,s.iceLevel&&t('冰爆 +','Blast +')+s.iceLevel,stats.reload&&t('换弹 −','Reload −')+stats.reload+'%'].filter(Boolean);
    if(gear.length) {
      for(const item of gear) {
        const label=document.createElement('span');
        label.textContent=item;
        get('.fz-gear').append(label);
      }
      get('.fz-gear').hidden=false;
    }
    let effects=[];
    const keys=new Set(), listeners=new AbortController();
    const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:listeners.signal});
    const controls=Object.fromEntries([...box.querySelectorAll('[data-za]')].map(el=>[el.dataset.za,el]));
    const total=pattern.length;
    const sound=key=>window.harborAudio?.play(key);
    const label=(node,html)=>{
      if(node.dataset.label!==html) {
        node.dataset.label=html;
        node.innerHTML=html;
      }
    };
    let lastHud='';
    function hud() {
      const key=[s.hp,s.killed,s.phase,s.weapon,s.ammo[s.weapon],!!s.reload,Math.ceil(s.grenade),perk].join('/');
      if(lastHud===key) return;
      lastHud=key;
      label(get('.fz-hp'),t('耐久 ','HP ')+s.hp);
      const hp=get('.fz-health i');
      hp.style.width=(100*s.hp/s.max)+'%';
      hp.style.background=s.hp/s.max<.45?'#fa5b46':'';
      label(get('.fz-count'),t('击退 ','Stopped ')+s.killed+'/'+total);
      label(controls.swap,guns[s.weapon].name+'<span>'+t('切换武器','Swap')+'</span>');
      label(controls.reload,(s.reload?t('装填中','Loading'):t('换弹','Reload'))+'<span>'+s.ammo[s.weapon]+' / '+s.capacity[s.weapon]+'</span>');
      label(controls.ice,t('冰爆弹','Ice Blast')+'<span>'+(s.grenade?Math.ceil(s.grenade)+t(' 秒','s'):t('全屏减速','Slow all'))+'</span>');
      controls.ice.disabled=!!s.grenade||s.phase!=='play';
      controls.swap.disabled=s.phase!=='play';
      controls.reload.disabled=!!s.reload||s.ammo[s.weapon]===s.capacity[s.weapon]||s.phase!=='play';
      controls.pause.disabled=s.phase!=='play';
      if(plan) {
        const preparing=s.phase==='ready'||s.phase==='lost';
        get('.fz-keys').hidden=preparing;
        get('.fz-perks').hidden=!preparing;
        perks.forEach((_,i)=>controls['perk'+i].setAttribute('aria-pressed',String(i===perk)));
        get('.fz-hint').textContent=(preparing?t('本波选一项强化','Pick one perk'):perks[perk][0])+' · '+waveHint;
      }
    }
    function emit(type,x,y) {
      const max={shot:.1,blast:.15,ice:.52,hit:.17,vanish:.28,breach:.28}[type];
      effects.push({type,x,y,angle:Math.atan2(x-200,354-y),life:max,max});
      if(type==='shot'||type==='blast') {
        sound(type==='shot'?'rifle':'shotgun');
        if(s.reload) sound('reload');
      }
      else if(type==='ice') sound('grenade');
      else if(type==='breach') sound('warning');
    }
    function overlay(title,desc,button) {
      get('.fz-cover strong').textContent=title;
      get('.fz-cover div').textContent=desc;
      controls.start.textContent=button;
      get('.fz-cover').hidden=false;
      hud();
    }
    function release() {
      pointer=null;
      keys.clear();
      s.trigger=false;
    }
    function pause() {
      if(s.phase!=='play') return;
      cancelAnimationFrame(frame);
      s.phase='paused';
      release();
      overlay(t('战斗暂停','Paused'),t('当前击退 '+s.killed+' 只，防线耐久 '+s.hp+'。','Stopped '+s.killed+' · '+s.hp+' HP left'),t('继续战斗','Resume'));
    }
    function loop(now) {
      if(stopped||s.phase!=='play') return;
      const dt=Math.min(.1,Math.max(0,(now-prev)/1000));
      prev=now;
      s.aim.x=Math.max(0,Math.min(W,s.aim.x+dt*230*(keys.has('ArrowRight')-keys.has('ArrowLeft'))));
      s.aim.y=Math.max(0,Math.min(WALL,s.aim.y+dt*230*(keys.has('ArrowDown')-keys.has('ArrowUp'))));
      effects=effects.filter(e=>(e.life-=dt)>0);
      step(s,dt,emit);
      render(c,b,back,s,effects,s.elapsed);
      hud();
      if(s.phase==='won') {
        release();
        win(stars(s));
      } else if(s.phase==='lost') {
        release();
        if(s.hp) overlay(t('未击退敌人','No kills'),t('至少击退 1 只才能守住防线。按住拖动连射。','Stop at least one enemy to win. Hold and drag to fire.'),t('再战一次','Retry'));
        else overlay(t('防线失守','Overrun'),plan?t('已守住 '+(plan.wave-1)+' 波。更换强化，重试本波。','Waves cleared · '+(plan.wave-1)+'. Try another perk.'):
          t('击退 '+s.killed+' 只。优先消灭红衣疾行尸，换弹时可用冰爆弹。','Stopped '+s.killed+'. Hit runners first and use Ice Blast while reloading.'),t('再战一次','Retry'));
      } else frame=requestAnimationFrame(loop);
    }
    function action(key) {
      if(stopped) return;
      if(plan && key?.startsWith('perk') && (s.phase==='ready'||s.phase==='lost')) {
        perk=Number(key.slice(-1));
        if(s.phase==='ready') s.hp=s.max=durability(rank,stats.hp??0,perk===2);
        hud();
        sound('tap');
        return;
      }
      if(key==='start' && s.phase!=='play' && s.phase!=='won') {
        if(s.phase!=='paused') {
          s=begin(stage,rank,plan,perk,stats);
          effects=[];
        }
        s.phase='play';
        get('.fz-cover').hidden=true;
        hud();
        canvas.focus({preventScroll:true});
        prev=performance.now();
        frame=requestAnimationFrame(loop);
        return;
      }
      if(s.phase!=='play') return;
      if(key==='pause') pause();
      if(key==='reload' && !s.reload) {
        reload(s);
        if(s.reload) sound('reload');
      }
      if(key==='swap') { swap(s); sound('reload'); }
      if(key==='ice') burst(s,emit);
      hud();
    }
    listen(box,'click',e=>action(e.target.closest('[data-za]')?.dataset.za));
    function aim(e) {
      const r=canvas.getBoundingClientRect();
      s.aim.x=Math.min(W,Math.max(0,(e.clientX-r.left)*W/r.width));
      s.aim.y=Math.min(WALL,Math.max(0,(e.clientY-r.top)*H/r.height));
    }
    listen(canvas,'pointerdown',e=>{
      if(pointer!==null || s.phase!=='play' || e.button!==0) return;
      pointer=e.pointerId;
      canvas.setPointerCapture(pointer);
      s.trigger=true;
      aim(e);
      shoot(s,emit);
    });
    listen(canvas,'pointermove',e=>{
      if(pointer===e.pointerId || (pointer===null && e.pointerType==='mouse')) aim(e);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture']) {
      listen(canvas,name,e=>{
        if(e.pointerId===pointer) {
          pointer=null;
          s.trigger=keys.has('Space');
        }
      });
    }
    listen(canvas,'keydown',e=>{
      if(s.phase!=='play') return;
      const keyboard={KeyR:'reload',KeyG:'ice',KeyQ:'swap',KeyP:'pause'};
      if(e.code in keyboard) {
        if(!e.repeat) action(keyboard[e.code]);
      } else if(e.code==='Space'||e.code.startsWith('Arrow')){
        e.preventDefault();
        keys.add(e.code);
        if(e.code==='Space') s.trigger=true;
      }
    });
    listen(window,'keyup',e=>{
      keys.delete(e.code);
      if(e.code==='Space') s.trigger=pointer!==null;
    });
    listen(window,'blur',pause);
    listen(document,'visibilitychange',()=>{if(document.hidden) pause();});

    s.phase='ready';
    s.zombies=['w',hasBoss?'b':'a','r'].map((key,i)=>({
      key,x:100+i*100,y:126+(i===1?0:13),age:i,flash:0,hp:1,max:1,size:types[key].size*1.57
    }));
    render(c,b,back,s,[],0);
    hud();
    return ()=>{
      stopped=true;
      cancelAnimationFrame(frame);
      listeners.abort();
      box.remove();
      style.remove();
    };
  }
  function endless(root,completedWaves,onWaveCleared,rank=1,stats={}) {
    const plan=endlessPlan(completedWaves);
    return start(root,plan.level,()=>onWaveCleared(),rank,stats,plan);
  }
  window.zombieTrial={name:t('冰港尸潮','Icebound Horde'),count:waves.length,start,endless};
})();
