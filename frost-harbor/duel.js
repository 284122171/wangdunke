// Frost Harbor • the lantern ring. The simulation runs at 120 Hz on a circular
// ground plane. Projection, particles, input devices and rewards live outside it.
(() => {
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const player=n=>en?'P'+n:n+'P';
  const radius=210, duration=60, tick=1/120, tau=Math.PI*2;
  const rivals=[
    [t('松针 · 弥朵','Mido'),t('新秀','Rookie'),t('守在远处，出枪较慢','Keeps her distance and fires slowly.')],
    [t('逐潮 · 凛舟','Linzhou'),t('精英','Elite'),t('绕圈射击，近身时会闪避','Circles you and dodges up close.')],
    [t('极光 · 银隼','Falcon'),t('大师','Master'),t('预判走位，冲刺躲开冰爆','Leads her shots and dodges ice blasts.')]
  ];
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const idle=()=>{};
  function match(mode='ai',tier=1,profile={}) {
    const {stats={},level=1}=profile;
    tier=mode==='local'?1:tier;
    const players=[0,1].map(i=>{
      const cpu=mode==='ai'&&i===1, geared=mode==='ai'&&!cpu;
      const growth=geared?Math.min(10,Math.max(0,level-1)):0;
      const hp=cpu?[140,166,180][tier-1]:168+(geared?Math.round((stats.hp||0)*.4)+growth:0);
      return {
        id:i,x:i?129:-129,y:0,vx:0,vy:0,dx:i?-1:1,dy:0,stride:0,
        hp,max:hp,power:cpu?[6,8,8][tier-1]:8+(geared?Math.floor((stats.attack||0)/2):0),
        armor:geared?Math.floor((stats.armor||0)/2):0,
        interval:cpu?[.84,.63,.60][tier-1]:.48,
        speed:cpu?[66,104,113][tier-1]:115,lead:cpu?[0,.32,.51][tier-1]:.48,
        fireCD:0,dashCD:0,spellCD:0,dash:0,fire:0,hurt:0,moving:false
      };
    });
    return {mode,tier,players,shots:[],spells:[],time:0,winner:null};
  }
  function brain(s) {
    const [target,ai]=s.players,t=s.time,n=s.tier;
    const d=distance(target,ai)||1, dx=(target.x-ai.x)/d,dy=(target.y-ai.y)/d;
    const advance=clamp((d-[214,133,88][n-1])/72,-1,1);
    const orbit=Math.sin(t*(.92+n*.23))*[.32,.85,1.25][n-1];
    const evade=s.spells.some(o=>o.id===0 && o.left<.29 && distance(o,ai)<72);
    return {x:dx*advance-dy*orbit-ai.x/500,y:dy*advance+dx*orbit-ai.y/500,
      attack:t>(4-n)*.34,spell:t>(4-n)*1.27,
      dash:n===3?evade||d<61:n===2&&d<93&&Math.sin(t*3)>.6};
  }
  function bound(p) {
    const f=radius/Math.max(radius,Math.hypot(p.x,p.y));
    p.x*=f;p.y*=f;
  }
  function step(s,commands=[],emit=idle) {
    if(s.winner!==null)return;
    s.time+=tick;
    const [a,b]=s.players;
    const controls=[commands[0]||{},s.mode==='ai'?brain(s):commands[1]||{}];
    // Resolve both movements first, then launch both attacks before damage.
    for(const p of s.players) {
      const cmd=controls[p.id], q=s.players[1-p.id];
      for(const k of ['dash','fireCD','dashCD','spellCD'])p[k]=Math.max(0,p[k]-tick);
      p.hurt=Math.max(0,p.hurt-tick*5);
      p.fire=Math.max(0,p.fire-tick*7);
      const len=Math.hypot(cmd.x||0,cmd.y||0);
      let dx=(cmd.x||0)/Math.max(1,len),dy=(cmd.y||0)/Math.max(1,len);
      if(cmd.dash&&!p.dashCD) {
        const d=distance(p,q)||1;
        if(len<.2){dx=(q.y-p.y)/d;dy=(p.x-q.x)/d;}
        const f=1/(Math.hypot(dx,dy)||1);
        p.dashX=dx*f;p.dashY=dy*f;
        p.dash=.22;p.dashCD=2.6;
        emit('dash',p);
      }
      p.vx=p.dash?p.dashX*448:dx*p.speed;
      p.vy=p.dash?p.dashY*448:dy*p.speed;
      p.x+=p.vx*tick;p.y+=p.vy*tick;
      p.moving=!!(p.vx||p.vy);
      p.stride+=Math.hypot(p.vx,p.vy)*tick*.112;
      bound(p);
    }
    const gap=distance(a,b);
    if(!a.dash&&!b.dash&&gap<39) {
      const dx=gap?(b.x-a.x)/gap:1,dy=gap?(b.y-a.y)/gap:0, push=(39-gap)*.5;
      a.x-=dx*push;a.y-=dy*push;b.x+=dx*push;b.y+=dy*push;bound(a);bound(b);
    }
    for(const p of s.players) {
      const q=s.players[1-p.id],cmd=controls[p.id];
      const speed=328,lead=q.dash?0:p.lead*distance(p,q)/speed;
      const x=q.x-p.x+lead*q.vx,y=q.y-p.y+lead*q.vy,d=Math.hypot(x,y)||1;
      p.dx=x/d;p.dy=y/d;
      if(p.dash)continue;
      if(cmd.attack&&!p.fireCD) {
        p.fireCD=p.interval;p.fire=1;
        s.shots.push({id:p.id,x:p.x+22*p.dx,y:p.y+22*p.dy,vx:speed*p.dx,vy:speed*p.dy});
        emit('shot',p);
      }
      if(cmd.spell&&!p.spellCD) {
        p.spellCD=5;
        const o={id:p.id,x:q.x+q.vx*lead*.4,y:q.y+q.vy*lead*.4,left:.72};
        bound(o);s.spells.push(o);emit('cast',o);
      }
    }
    function hit(p,amount) {
      if(p.dash)return;
      const dmg=Math.max(1,amount-p.armor);
      p.hp=Math.max(0,p.hp-dmg);p.hurt=1;emit('hit',p,dmg);
    }
    s.shots=s.shots.filter(o=>{
      o.x+=o.vx*tick;o.y+=o.vy*tick;
      const p=s.players[1-o.id];
      if(distance(p,o)<21) {hit(p,s.players[o.id].power);return false;}
      return Math.hypot(o.x,o.y)<radius+24;
    });
    s.spells=s.spells.filter(o=>{
      o.left-=tick;
      if(o.left>0)return true;
      const p=s.players[1-o.id];
      if(distance(p,o)<=71)hit(p,22);
      emit('blast',o);
      return false;
    });
    if(!a.hp||!b.hp||s.time>=duration) {
      const lead=a.hp*b.max-b.hp*a.max;
      s.winner=lead===0?0:lead>0?1:2;
    }
  }
  if(typeof module!=='undefined'&&module.exports) {
    module.exports={match,step,tick,brain};
    return;
  }

  const colors=['#eb5444','#207ade'],light=['#ffcf7e','#78faff'];
  const ellipse=(c,x,y,w,h,fill,line,width)=>{
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill();}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke();}
  };
  function arena() {
    const field=createSnowfield(),layer=field.ground(1360,1000);
    const c=layer.getContext('2d');
    c.translate(680,500);c.lineJoin=c.lineCap='round';
    const prop=(name,x,y,scale,i=0)=>{
      c.save();c.translate(x,y);c.scale(scale,scale);field.prop(c,name,i);c.restore();
    };
    // A snow-packed arena, etched brass inlays, cut-glass compass and signal flags.
    c.save();c.scale(1,.76);
    const blue=c.createRadialGradient(0,0,30,0,0,650);
    blue.addColorStop(0,'#fcffff44');blue.addColorStop(.4,'#87ceff35');blue.addColorStop(1,'#0b2e64bb');
    c.fillStyle=blue;c.fillRect(-680,-680,1360,1360);
    for(const [r,line,width] of [[232,'#56749e',13],[232,'#eaf8ff',9],[226,'#77b2cb',3],
      [213,'#367992',6],[213,'#ffdd81',3],[202,'#f9ffff',2],[96,'#6ab3ce80',3],[91,'#fff',1.4]]) {
      ellipse(c,0,0,r,r,null,line,width);
    }
    for(let i=0;i<32;i++) {
      c.rotate(tau/32);
      c.fillStyle=i%4?'#689dbd':'#cb7542';
      c.fillRect(-2,-225,4,i%4?6:15);
      if(i%4===3) {
        c.fillStyle='#80badb80';
        c.fill(new Path2D('M0-86 L15-22 L0-5 L-15-22Z'));
        c.fillStyle='#ffffffdd';
        c.fill(new Path2D('M0-86V-5L-15-22Z'));
        c.fillStyle='#317eaa';
        c.fill(new Path2D('M0-211L7-199L0-187L-7-199Z'));
        c.fillStyle='#ffe49e';
        c.fill(new Path2D('M0-207L4-199L0-192L-4-199Z'));
      }
    }
    ellipse(c,0,0,19,19,'#37779b88','#fff',2);
    ellipse(c,0,0,11,11,'#fffcdf','#e9b85c',3);
    c.restore();
    for(let i=-8;i<=8;i++){
      prop('pine',i*87,-220+(i%2)*23,1.2,i);
      prop('pine',i*80+35,380+(i%3)*25,.96,i);
    }
    for(let i=-2;i<=2;i++)prop('fence',i*86,-198,.97);
    for(const sign of [-1,1]){
      for(let i=-3;i<=4;i++) {
        prop('pine',sign*(347+(i%2)*60),i*105,1.2,i);
        prop('pine',sign*(492-(i%2)*70),i*115+60,1.5,i+1);
        prop('pine',sign*(580+(i%2)*60),i*98,1.3,i);
      }
      for(let i=-2;i<=2;i++)prop(i%2?'rock':'bush',sign*(279-Math.abs(i)*20),i*83,.82,i);
      for(const y of [-135,161])prop('lamp',sign*211,y,.88);
      c.save();c.scale(sign,1);c.translate(134,-164);
      c.fillStyle='#6d4250';c.fillRect(-3,-83,6,87);
      ellipse(c,0,-84,5,6,'#ffda63','#623f42',1);
      const banner=new Path2D('M0-80Q24-91 52-77L41-65L51-50Q22-59 0-47Z');
      c.fillStyle=colors[+(sign>0)];c.fill(banner);c.strokeStyle='#ffda7c';c.lineWidth=2;c.stroke(banner);
      c.fillStyle='#ffffd4';c.fill(new Path2D('M21-77L25-69L35-67L25-63L21-55L17-63L9-67L17-69Z'));
      c.restore();
    }
    for(let i=-2;i<=2;i++)prop('fence',i*82,245,.97);
    return layer;
  }

  // Tint the finished sprite in a single pass. Filtering every individual
  // brush stroke is prohibitively expensive on mobile canvas implementations.
  function rivalSprite(buffer,c,pose,tier) {
    const b=buffer.getContext('2d');
    b.setTransform(2,0,0,2,124,180);
    b.clearRect(-62,-90,124,100);
    drawRanger(b,pose);
    // The champions wear a pine sprig, a wave plume or a silver diadem.
    if(tier) {
      b.save();b.scale(pose.dx<0?-1:1,1);
      const bob=pose.moving?2.1*Math.cos(pose.stride)**2-1.4:0;
      b.translate(-12,-67+bob-(pose.fire||0));
      const crest=new Path2D([
        'M0 4L-10 1L-6-1L-11-5L-7-6L-9-12L-1-7L-4-6L2-2Z',
        'M0 4Q-15-3-10-13L-3-4L-2-14Q3-10 0 4Z',
        'M1 2L-11-5L-6-4L-8-15L0-7L4-13L3-2Z'
      ][tier-1]);
      b.fillStyle=['#7bea9a','#71eeff','#ede6ff'][tier-1];
      b.fill(crest);b.strokeStyle='#122239';b.lineWidth=1.2;b.stroke(crest);
      ellipse(b,0,1,2.9,2.9,'#ffbe49','#693746',1);b.restore();
    }
    const tint=[211,161,211,265][tier];
    c.save();c.filter='hue-rotate('+tint+'deg)';
    c.drawImage(buffer,0,106,248,94,-62,-37,124,47);
    c.restore();
    c.drawImage(buffer,0,0,248,106,-62,-90,124,53);
  }
  function fighter(c,p,time,tier,buffer) {
    c.save();
    c.translate(p.x,p.y*.76);
    ellipse(c,2,0,25,10,'#25477240');
    ellipse(c,0,-2,21,8,p.dash?'#fff':'#fff6',colors[p.id],2.5);
    if(p.dash) {
      for(let k=1;k<5;k++)ellipse(c,-p.dashX*k*11,-p.dashY*k*8,17-k,6-k,light[p.id]+'aa');
      c.globalAlpha=.74;
    }
    c.save();c.scale(.89,.89);
    const pose={...p,time,weapon:p.id&&tier===3?'aurora':p.id&&tier===2?'cannon':'rifle'};
    if(p.id)rivalSprite(buffer,c,pose,tier);
    else drawRanger(c,pose);
    c.restore();
    c.fillStyle=colors[p.id];
    c.fill(new Path2D('M-8-80L0-70L8-80Z'));
    c.font='bold 12px Arial';c.textAlign='center';c.lineWidth=3;
    c.strokeStyle='#142843';c.strokeText(player(p.id+1),0,-82);
    c.fillStyle='#fff';c.fillText(player(p.id+1),0,-82);
    c.restore();
  }

  function paint(c,scene,s,fx,time,w,h,scale,buffer,offset) {
    c.save();c.lineCap=c.lineJoin='round';
    const cy=h/2+21*scale+offset;
    c.translate(w/2,cy);c.scale(scale,scale);
    // Extend only the forest outside the ring on very wide or tall displays.
    const marginX=Math.max(0,w/(2*scale)-680),marginY=Math.max(0,Math.max(cy,h-cy)/scale-500);
    if(marginX||marginY) {
      const xs=[-680,-390,390,680],ys=[-500,-320,320,500];
      const u=[-680-marginX,-390,390,680+marginX],v=[-500-marginY,-320,320,500+marginY];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++) {
        c.drawImage(scene,680+xs[i],500+ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j],
          u[i],v[j],u[i+1]-u[i],v[j+1]-v[j]);
      }
    } else c.drawImage(scene,-680,-500);
    for(const o of s.spells) {
      const y=o.y*.76;
      ellipse(c,o.x,y,71,54,colors[o.id]+'35',colors[o.id],3);
      ellipse(c,o.x,y,71*(1-o.left/.72),54*(1-o.left/.72),colors[o.id]+'56','#fff',2);
      c.fillStyle='#fff';c.font='900 22px sans-serif';c.textAlign='center';c.fillText('!',o.x,y+7);
    }
    const [a,b]=s.players;
    const tier=s.mode==='ai'?s.tier:0;
    fighter(c,a.y<b.y?a:b,time,tier,buffer);
    fighter(c,a.y<b.y?b:a,time,tier,buffer);
    for(const o of s.shots) {
      c.beginPath();c.moveTo(o.x-o.vx*.07,(o.y-o.vy*.07)*.76-28);
      c.lineTo(o.x,o.y*.76-28);c.strokeStyle=colors[o.id];c.lineWidth=6;c.stroke();
      c.strokeStyle=light[o.id];c.lineWidth=3;c.stroke();
      ellipse(c,o.x,o.y*.76-28,4,4,'#fff',colors[o.id],1.5);
    }
    for(const e of fx) {
      c.save();c.translate(e.x,e.y*.76);
      const p=e.age/e.life;
      c.globalAlpha=1-p;
      if(e.type==='hit') {
        c.font='900 18px sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#261937';
        c.fillStyle='#fff4a6';c.strokeText('−'+e.damage,16,-60-43*p);c.fillText('−'+e.damage,16,-60-43*p);
      } else {
        const r=(e.type==='blast'?85:34)*(.5+p);
        ellipse(c,0,0,r,r*.76,'#ffffff70',light[e.id],5);
        if(e.type==='blast')for(let i=0;i<10;i++){
          const a=i*tau/10,x=Math.sin(a)*r*.68,y=Math.cos(a)*r*.53;
          c.fillStyle=light[e.id];c.beginPath();c.moveTo(x-6,y);
          c.lineTo(x+x*.27,y-58*Math.sin(p*Math.PI));c.lineTo(x+6,y);c.closePath();
          c.fill();c.strokeStyle='#fff';c.lineWidth=2;c.stroke();
        }
      }
      c.restore();
    }
    c.restore();
    for(let i=1;i<50;i++){
      const x=(i*211+time*13+10*Math.sin(i*time*.026))%w,y=(i*347+time*(i%4+1)*10)%h;
      ellipse(c,x,y,i%3+1,i%3+1,'#ffffffad');
    }
  }

  const css=`
    #duel {background:#103553;color:#fff;touch-action:none;overflow:hidden;isolation:isolate;
      text-shadow:0 2px 2px #081d37;--ring:#ffe19c;--size:clamp(50px,8dvh,70px)}
    #duel canvas.hd-scene,#duel .hd-shade,#duel .hd-modal {position:absolute;inset:0;width:100%;height:100%}
    #duel .hd-shade {pointer-events:none;background:linear-gradient(#092a4de0 0%,#092a4d00 19%,transparent 70%,#092a4dca)}
    .hd-bar {position:absolute;top:calc(10px + var(--safe-top));left:50%;transform:translateX(-50%);width:min(96%,780px);
      display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center}
    .hd-score,.hd-menu,.hd-btn,.hd-choice,.hd-action,.hd-clock,.hd-stick {background:var(--sky);border:1px solid #a4def9;border-radius:15px;box-shadow:inset 0 0 0 2px #041b32,0 3px 6px #03193b66}
    .hd-score {padding:8px 12px;font-size:clamp(11px,2.65vw,15px)}
    .hd-score b {display:flex;justify-content:space-between;gap:6px}
    .hd-score div {margin-top:5px;height:9px;background:#021326;border-radius:6px;overflow:hidden}
    .hd-score i {display:block;height:100%;background:linear-gradient(#ffdd89,#fc6553);transform-origin:left}
    .hd-score:last-child i {background:linear-gradient(#94fff7,#2588e4);transform-origin:right}
    .hd-clock {padding:4px 12px;color:var(--ring);font-size:12px}
    .hd-clock b {display:block;font:900 21px Arial}
    .hd-modal {display:grid;place-items:center;background:#06234080;backdrop-filter:blur(3px);padding:14px;overflow:auto}
    .hd-menu {width:min(100%,480px);padding:clamp(13px,3vw,24px);border:2px solid var(--ring);border-radius:23px;
      text-align:center;background:radial-gradient(ellipse at top,#1b627a,#0d3554 58%,#061a34);margin:auto}
    .hd-menu h2 {margin:0 0 .18em;color:var(--ring);font-size:clamp(22px,5.6vw,32px);letter-spacing:.1em}
    .hd-menu p {font-size:clamp(12px,3.1vw,15px);line-height:1.65;color:#c9eaff;margin:.55em 0}
    .hd-menu strong {color:var(--ring)}
    .hd-choices {display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:15px 0 8px}
    .hd-choice {color:#e0f3ff;padding:10px 5px;font-size:clamp(12px,3vw,16px);width:100%}
    .hd-choice canvas {display:block;width:100%;height:clamp(54px,12dvh,98px);object-fit:contain;pointer-events:none}
    .hd-choice small {color:#95dafa;display:block;font-weight:600;margin-top:5px}
    .hd-choice[aria-pressed=true],.hd-btn.hd-primary {background:linear-gradient(#ffecac,#ffca65 50%,#f2a23c 53%,#ffda83);border-color:#fff5be;
      color:#582514;text-shadow:0 1px 1px #ffffff77;box-shadow:inset 0 0 0 2px #b8702e,0 3px 2px #4f2815}
    .hd-choice[aria-pressed=true] small {color:#7a341e}
    .hd-buttons {display:flex;gap:9px;margin-top:13px}
    .hd-btn {padding:.76em .5em;flex:1}
    .hd-btn.hd-primary {flex:1.6}
    .hd-controls {position:absolute;bottom:calc(16px + var(--safe-bottom));left:50%;transform:translateX(-50%);
      width:min(94%,950px);display:flex;justify-content:center;gap:22px}
    .hd-pad {display:flex;align-items:center;justify-content:flex-end;gap:9px;width:100%;--tint:#ffe299}
    .hd-pad[data-p="1"] {--tint:#8df8ff}
    #duel .hd-stick,#duel .hd-action {position:relative;border-radius:50%;touch-action:none;flex:none;border:2px solid var(--tint);color:#fff}
    #duel .hd-action {width:var(--size);height:var(--size);font-size:clamp(12px,2vw,16px);
      background:linear-gradient(#49789b,#102f50);text-shadow:0 2px #142630}
    #duel .hd-action[data-key=attack] {width:calc(1.24 * var(--size));height:calc(1.24 * var(--size));background:linear-gradient(#fa9646,#a33835)}
    #duel .hd-pad[data-p="1"] .hd-action[data-key=attack] {background:linear-gradient(#22c7de,#1c56a5)}
    #duel .hd-action[data-key=spell] {background:linear-gradient(#55c9db,#14769e)}
    #duel .hd-action.cool {background:#1c2c46b8;border-color:#bccce9}
    .hd-action small,.hd-stick small {display:block;color:var(--tint);font-size:11px;margin-top:2px}
    .hd-stick {margin-right:auto;width:calc(1.42 * var(--size));height:calc(1.42 * var(--size));display:grid;place-items:center;
      background:#09233b85;font-size:12px;text-align:center}
    .hd-stick b {display:grid;align-content:center;width:69%;height:69%;border-radius:50%;background:linear-gradient(#275978,#0b2949);
      border:1px solid #cae9f9;pointer-events:none}
    .hd-call {position:absolute;inset:38% 0 auto;text-align:center;color:#fff0a6;font-weight:900;font-size:54px;text-shadow:0 2px 6px #001e45;pointer-events:none}
    @media(max-width:720px) and (orientation:portrait){
      .hd-controls.hd-pair {flex-direction:column-reverse;gap:8px;--size:50px}
      .hd-score {padding:8px 6px}.hd-bar {gap:5px}
    }
    @media(max-height:520px){
      .hd-controls {bottom:6px;--size:45px}.hd-bar {top:5px}.hd-pad {gap:5px}
      .hd-menu {padding:12px}.hd-menu p {margin:4px 0;font-size:12px}
      .hd-menu h2 {font-size:21px}.hd-choices {margin:4px 0}.hd-choice {padding:5px}
      .hd-choice canvas {height:43px}.hd-buttons {margin-top:6px}.hd-btn {padding:8px}
    }
    @media(max-width:610px) and (orientation:landscape){.hd-controls {--size:40px;gap:8px}}
  `;

  function start(root,profile={},onResult,onExit) {
    const englishStyles=`
      #duel .hd-modal{grid-template-columns:minmax(0,1fr);touch-action:pan-y}
      #duel .hd-choices{grid-template-columns:repeat(3,minmax(0,1fr))}
      #duel .hd-choice,#duel .hd-btn{min-width:0;white-space:normal;overflow-wrap:anywhere}
      #duel .hd-menu{min-width:0}
      #duel .hd-menu p{text-wrap:pretty}
      #duel .hd-clock{padding-inline:7px}
      #duel .hd-score b{gap:3px;flex-wrap:wrap}
      #duel .hd-controls{--size:min(17vw,clamp(50px,8dvh,70px))}
      @media(max-width:362px){#duel .hd-btn{font-size:14px;padding-inline:3px}}
      @media(max-height:520px){
        #duel .hd-controls{--size:clamp(40px,7.4vw,48px)}
        #duel .hd-action{font-size:11px}
        #duel .hd-stick small{font-size:9px}
      }
      @media(max-width:610px) and (orientation:landscape){
        #duel .hd-controls.hd-pair{--size:min(9vw,46px);gap:4px}
        #duel .hd-pair .hd-pad{gap:clamp(2px,1vw,5px)}
        #duel .hd-pair .hd-action{font-size:clamp(9px,2.45vw,12px)}
        #duel .hd-pair small{font-size:clamp(8px,1.9vw,10px)}
      }
      @media(max-width:420px) and (orientation:landscape){
        #duel .hd-pair .hd-stick small{display:none}
      }
    `;
    root.innerHTML=`<style>${css}${en?englishStyles:''}</style>
      <canvas class="hd-scene" aria-label="${t('雪地擂台','Frost Arena')}"></canvas><div class="hd-shade"></div>
      <div class="hd-bar" hidden>
        <div class="hd-score"><b><span></span><span></span></b><div><i></i></div></div>
        <button class="hd-clock" data-duel="pause"><b>60</b>${t('暂停','Pause')}</button>
        <div class="hd-score"><b><span></span><span></span></b><div><i></i></div></div>
      </div>
      <div class="hd-call" hidden></div>
      <div class="hd-controls" hidden>${[0,1].map(i=>`
        <div class="hd-pad" data-p="${i}">
          <div class="hd-stick" data-key="stick"><b>${player(i+1)}<small>${i?t('方向键','Arrows'):'WASD'}</small></b></div>
          <button class="hd-action" data-key="dash">${t('闪避','Dash')}<small>${i?'K':'G'}</small></button>
          <button class="hd-action" data-key="spell">${t('冰爆','Ice')}<small>${i?'L':'H'}</small></button>
          <button class="hd-action" data-key="attack">${t('射击','Fire')}<small>${i?'J':'F'}</small></button>
        </div>`).join('')}</div>
      <div class="hd-modal"><section class="hd-menu"></section></div>`;
    const el=q=>root.querySelector(q);
    const canvas=el('.hd-scene'),c=canvas.getContext('2d'),scene=arena();
    const buffer=document.createElement('canvas');
    buffer.width=248;buffer.height=200;
    const menu=el('.hd-menu'),modal=el('.hd-modal'),pads=el('.hd-controls'),hud=el('.hd-bar'),call=el('.hd-call');
    const bars=[...root.querySelectorAll('.hd-score')],hands=[...pads.children];
    const abort=new AbortController();
    const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:abort.signal});
    let mode='ai',tier=1,s=match(mode,tier,profile),phase='lobby',countdown=0;
    let stopped=false,frame=0,prev=0,carry=0,clock=0,fx=[],width,height,scale,offset,dpr;
    let wins=profile.wins||0;
    const keys=new Set(),pointers=new Map(),taps=[{},{}];
    const sound=name=>window.harborAudio?.play(name);
    const button=(id,label,primary=false)=>`<button class="hd-btn${primary?' hd-primary':''}" data-duel="${id}">${label}</button>`;
    function size() {
      width=root.clientWidth;height=root.clientHeight;
      dpr=Math.min(2,devicePixelRatio||1);
      canvas.width=width*dpr;canvas.height=height*dpr;
      const low=height<520;
      const top=(hud.hidden?60:hud.offsetHeight+14);
      const bottom=low?12:(pads.hidden?85:pads.offsetHeight+19);
      const usable=Math.max(160,height-top-bottom);
      scale=Math.min(width/484,usable/443);
      offset=(top-bottom)/2;
    }
    const controllerHelp=()=>mode==='local'?
      t('1P　WASD 移动，F / G / H 射击、闪避、冰爆。<br>2P　方向键移动，J / K / L 对应相同动作。','P1 moves with WASD, P2 with arrow keys.<br>Fire, dash, ice blast · P1 F/G/H · P2 J/K/L'):
      t('左侧摇杆或 WASD 移动，按住射击自动瞄准。<br>F 连射　G 闪避　H 冰爆','Move with the stick or WASD. Hold Fire to auto-aim.<br>F Fire · G Dash · H Ice Blast');
    function open(title,html) {
      modal.hidden=false;
      menu.innerHTML='<h2>'+title+'</h2>'+html;
      modal.scrollTop=0;
    }
    function select(id) {
      mode=id==='local'?'local':'ai';
      tier=mode==='ai'?Number(id.slice(-1)):1;
      for(const node of menu.querySelectorAll('.hd-choice'))node.setAttribute('aria-pressed',String(node.dataset.duel===id));
      const info=mode==='ai'?
        rivals[tier-1][2]+t(' · 胜利奖励 '+20*tier+' 金币、1 勋章、'+40*tier+' 经验',
          '<br>Win '+20*tier+' coins, 1 medal and '+40*tier+' XP.'):
        t('同屏双人 · 属性相同，支持多点触控，不计奖励','Shared screen · Equal stats · Multi-touch · No rewards');
      el('.hd-info').innerHTML='<strong>'+info+'</strong><br>'+controllerHelp();
    }
    function lobby() {
      phase='lobby';hud.hidden=pads.hidden=call.hidden=true;
      fx=[];s=match(mode,tier,profile);size();
      open(t('冰灯擂台','Frost Arena'),`
        <p>${t('等级 ','Lv. ')}${profile.level||1}${t('　对战胜场 ',' · Wins ')}${wins}${t('　入场最佳连胜 ',' · Best streak ')}${profile.best||0}</p>
        <div class="hd-choices">${rivals.map(([name,rank],i)=>`
          <button class="hd-choice" data-duel="tier${i+1}"><canvas width="190" height="172"></canvas>${name}<small>${rank}</small></button>`).join('')}</div>
        <button class="hd-choice" data-duel="local">${t('双人同屏 · 1P 对 2P','Local duel · P1 vs P2')}</button>
        <p class="hd-info"></p><p>${t('冰爆会锁定落点，闪避时免伤。60 秒后按剩余生命比例决胜。','Dash to avoid damage in the ice blast circle. After 60s, the higher HP percentage wins.')}</p>
        <div class="hd-buttons">${button('exit',t('返回雪原','Back'))}${button('start',t('进入擂台','Fight'),true)}</div>`);
      menu.querySelectorAll('canvas').forEach((node,i)=>{
        const b=node.getContext('2d');
        b.translate(84,167);b.scale(2,2);
        rivalSprite(buffer,b,{dx:.8,dy:.6,weapon:['rifle','cannon','aurora'][i]},i+1);
      });
      select(mode==='ai'?'tier'+tier:'local');
    }
    function release() {
      keys.clear();pointers.clear();
      for(let i=0;i<2;i++) {
        hands[i].querySelector('.hd-stick b').style.transform='';
        taps[i]={};
      }
    }
    function launch() {
      release();fx=[];s=match(mode,tier,profile);
      phase='play';countdown=1.6;carry=0;
      modal.hidden=true;pads.hidden=hud.hidden=false;
      hands[1].hidden=mode==='ai';pads.classList.toggle('hd-pair',mode==='local');
      bars[0].querySelector('span').textContent=mode==='ai'?t('1P · 巡卫','P1 · You'):t('1P · 红队','P1 · Red');
      bars[1].querySelector('span').textContent=mode==='ai'?rivals[tier-1][0]:t('2P · 蓝队','P2 · Blue');
      size();status();sound('horn');
    }
    function pause() {
      if(phase!=='play')return;
      release();phase='paused';call.hidden=true;
      open(t('对战暂停','Paused'),`<p>${controllerHelp()}</p><p>${t('切换对手或退出会结束本场，不计胜负。','Leaving or changing rivals ends this match with no result.')}</p>
        <div class="hd-buttons">${button('exit',t('退出','Exit'))}${button('lobby',t('选对手','Rivals'))}${button('resume',t('继续对战','Resume'),true)}</div>`);
    }
    function result() {
      phase='done';release();call.hidden=true;
      const {winner}=s,win=winner===1&&mode==='ai';
      if(win)wins++;
      const title=!winner?t('势均力敌','Draw'):mode==='local'?t(winner+'P 获胜','P'+winner+' wins'):win?t('擂台胜利','Victory'):t('惜败擂台','Defeat');
      const note=win?t(`获得 ${20*tier} 金币、1 勋章、${40*tier} 经验`,`Earned ${20*tier} coins, 1 medal and ${40*tier} XP.`):
        mode==='local'?t('同屏切磋，不计奖励','Local matches give no rewards.'):winner?t('看到对手的冰爆圈后，向侧面闪避。','Dash sideways to escape the ice blast circle.'):t('再决胜负吧。','Break the tie in a rematch.');
      open(title,`<p>${t('用时 ','')}${Math.min(60,Math.ceil(s.time))}${t(' 秒　剩余生命 ','s · HP left ')}${s.players[0].hp}${t(' 比 ',' vs ')}${s.players[1].hp}</p>
        <p><strong>${note}</strong></p><div class="hd-buttons">${button('exit',t('退出','Exit'))}${button('lobby',t('选对手','Rivals'))}${button('start',t('再战一场','Rematch'),true)}</div>`);
      sound(win||mode==='local'?'win':'warning');
      onResult({mode,winner,tier});
    }
    function text(node,value) {
      if(node.textContent!==String(value))node.textContent=value;
    }
    function status() {
      call.hidden=countdown<=0;
      if(countdown>0)text(call,countdown>.8?'2':'1');
      text(el('.hd-clock b'),Math.ceil(Math.max(0,duration-s.time)));
      s.players.forEach((p,i)=>{
        text(bars[i].querySelector('span:last-child'),p.hp+'/'+p.max);
        bars[i].querySelector('i').style.transform='scaleX('+p.hp/p.max+')';
        if(i&&mode==='ai')return;
        for(const [key,cd,k] of [['dash',p.dashCD,i?'K':'G'],['spell',p.spellCD,i?'L':'H'],['attack',p.fireCD,i?'J':'F']]){
          const btn=hands[i].querySelector('[data-key='+key+']');
          btn.classList.toggle('cool',cd>0);
          text(btn.firstElementChild,cd?(Math.ceil(cd*10)/10).toFixed(1)+'s':k);
        }
      });
    }
    function emit(type,unit,damage) {
      const {x,y,id}=unit;
      if(type!=='shot'&&type!=='cast')fx.push({type,x,y,id,damage,age:0,life:type==='hit'?.6:.4});
      if(type==='shot')sound('rifle');
      if(type==='blast')sound('grenade');
      if(type==='dash')sound('tap');
    }
    const bindings=[
      {x:['KeyD','KeyA'],y:['KeyS','KeyW'],attack:'KeyF',dash:'KeyG',spell:'KeyH'},
      {x:['ArrowRight','ArrowLeft'],y:['ArrowDown','ArrowUp'],attack:'KeyJ',dash:'KeyK',spell:'KeyL'}
    ];
    function read(i) {
      const b=bindings[i],axis=([pos,neg])=>+keys.has(pos)-keys.has(neg);
      const cmd={x:axis(b.x),y:axis(b.y),attack:keys.has(b.attack),dash:keys.has(b.dash),spell:keys.has(b.spell),...taps[i]};
      taps[i]={};
      for(const pointer of pointers.values())if(pointer.i===i) {
        if(pointer.key==='stick') {cmd.x=pointer.x;cmd.y=pointer.y;}
        else cmd[pointer.key]=true;
      }
      return cmd;
    }
    function run(now) {
      if(stopped)return;
      const dt=prev?Math.min(.08,(now-prev)/1000):0;
      prev=now;
      if(phase==='play'||phase==='lobby') {
        clock+=dt;
        if(phase==='play') {
          countdown=Math.max(0,countdown-dt);
          if(!countdown) {
            carry+=dt;
            while(carry>=tick&&s.winner===null) {
              step(s,[read(0),read(1)],emit);carry-=tick;
            }
            fx=fx.filter(e=>(e.age+=dt)<e.life);
          }
          status();
        }
        c.setTransform(dpr,0,0,dpr,0,0);
        paint(c,scene,s,fx,clock,width,height,scale,buffer,offset);
        if(s.winner!==null)result();
      }
      if(!stopped)frame=requestAnimationFrame(run);
    }
    function drag(e) {
      const active=pointers.get(e.pointerId);
      if(!active||active.key!=='stick')return;
      const r=active.button.getBoundingClientRect();
      const x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2;
      const len=Math.max(r.width*.33,Math.hypot(x,y));
      active.x=x/len;active.y=y/len;
      active.button.firstElementChild.style.transform='translate('+active.x*r.width*.32+'px,'+active.y*r.height*.32+'px)';
    }
    listen(pads,'pointerdown',e=>{
      const btn=e.target.closest('[data-key]');
      if(!btn||phase!=='play')return;
      const key=btn.dataset.key,i=+btn.closest('.hd-pad').dataset.p;
      btn.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{button:btn,i,key});
      if(key!=='stick')taps[i][key]=true;
      drag(e);e.preventDefault();
    });
    listen(pads,'pointermove',drag);
    for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(pads,event,e=>{
      const active=pointers.get(e.pointerId);
      if(active?.key==='stick')active.button.firstElementChild.style.transform='';
      pointers.delete(e.pointerId);
    });
    const codes=Object.values(bindings[0]).flat().concat(Object.values(bindings[1]).flat());
    function keyCode(code) {
      if(mode==='ai')return ({Space:'KeyF',ShiftLeft:'KeyG',ShiftRight:'KeyG',KeyE:'KeyH'})[code]||code;
      return code;
    }
    listen(window,'keydown',e=>{
      if(e.code==='Escape'||e.code==='KeyP'){
        if(!e.repeat&&phase==='play'){e.preventDefault();pause();}
        return;
      }
      const code=keyCode(e.code);
      if(!codes.includes(code)||phase!=='play')return;
      e.preventDefault();keys.add(code);
      if(!e.repeat)bindings.forEach((b,i)=>{
        for(const k of ['attack','dash','spell'])if(b[k]===code)taps[i][k]=true;
      });
    });
    listen(window,'keyup',e=>keys.delete(keyCode(e.code)));
    listen(root,'click',e=>{
      const id=e.target.closest('[data-duel]')?.dataset.duel;
      if(!id||stopped)return;
      if(id==='exit')onExit();
      else if(id==='pause')pause();
      else if(id==='resume') {phase='play';modal.hidden=true;countdown=1;}
      else if(id==='start')launch();
      else if(id==='lobby')lobby();
      else if(id==='local'||id.startsWith('tier'))select(id);
    });
    listen(window,'resize',size);
    listen(window,'blur',pause);
    listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
    lobby();frame=requestAnimationFrame(run);
    return ()=>{
      stopped=true;abort.abort();cancelAnimationFrame(frame);release();root.replaceChildren();
    };
  }
  window.HarborDuel={start};
})();
