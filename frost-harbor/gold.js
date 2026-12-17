// 雪橇淘金. Each digit marks a safe three-coin stretch, from left to right.
// Timing is expressed in active gameplay seconds, independent of refresh rate.
(() => {
  'use strict';
  const en = typeof harborEnglish !== 'undefined' && harborEnglish;
  const t = (zh, eng) => en ? eng : zh;
  const flashes = {gold:'+1', hit:t('撞击','Hit!'), magnet:t('磁力','Magnet'), shield:t('护盾','Shield')};
  const controls = {ready:t('出发','Start'), paused:t('继续','Resume'), running:t('暂停','Pause'), lost:t('重试','Retry')};
  const paths = [
    '11220021','110021022','1220112001','10201122010',
    '112201021020','1100210220121','12201120012012','110020102210102',
    '1122010210200121','10122100201122010','120021020112211020','1120200122020121021'
  ];

  function course(stage) {
    const path=paths[stage], total=path.length*3;
    const gap=2.18-stage*.083, lead=2.55-stage*.046;
    const rows=[];
    for (let i=0;i<path.length;i++) {
      const lane=Number(path[i]), previous=Number(path[i-1]);
      const sides=[0,1,2].filter(l=>l!==lane);
      const hazards=[];
      if (i>=2 || (stage>3 && i>0)) {
        hazards.push(i%2 && previous!==lane ? previous : sides[(i+stage)%2]);
        if (stage>=5 && i%3===1) hazards.push(sides.find(l=>l!==hazards[0]));
      }
      for (let j=0;j<3;j++) {
        let power='';
        if (j===0 && i%7===2) power='magnet';
        if (j===0 && i%7===5) power='shield';
        rows.push({lane, time:lead*.8 + i*gap + j*gap*.206, power, hazards:j===1?hazards:[]});
      }
    }
    return {rows,lead,gap,total,need:Math.ceil(total*(.45+stage*.013)),end:rows[rows.length-1].time+.43};
  }

  function newRun() {
    return {time:0, next:0, coins:0, lane:1, lives:3, magnet:0, shield:false, immune:0};
  }

  function advance(track, run, seconds, emit) {
    run.time+=seconds;
    while (run.next<track.rows.length && track.rows[run.next].time<=run.time) {
      const r=track.rows[run.next++];
      if (r.hazards.includes(run.lane) && r.time>=run.immune) {
        if (run.shield) run.shield=false;
        else run.lives--;
        run.immune=r.time+1.15;
        emit('hit');
        if (run.lives===0) return 'lost';
      }
      const aligned=r.lane===run.lane;
      if (aligned || r.time<run.magnet) {
        run.coins++;
        if (aligned && r.power==='magnet') run.magnet=r.time+1.95*track.gap;
        if (aligned && r.power==='shield') run.shield=true;
        emit(aligned && r.power || 'gold');
      }
    }
    if (run.time>=track.end) return run.coins>=track.need?'won':'lost';
    return 'running';
  }
  const stars=(track,run)=>run.coins>=Math.ceil(track.total*.88)?3:run.coins>=Math.ceil(track.total*.7)?2:1;

  const W=432, H=490, horizon=106, line=330, mid=W/2;
  const tau=2*Math.PI;
  function graphics(c) {
    const fill=color=>{c.fillStyle=color;c.fill();};
    const dot=(x,y,r,color,ry=r)=>{c.beginPath();c.ellipse(x,y,r,ry,0,0,tau);fill(color);};
    const box=(x,y,w,h,r,color)=>{c.beginPath();c.roundRect(x,y,w,h,r);fill(color);};
    function path(pts,color,weight=0) {
      c.beginPath(); c.moveTo(pts[0],pts[1]);
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
      if (weight) {c.strokeStyle=color;c.lineWidth=weight;c.stroke();}
      else fill(color);
    }
    function fade(y,h,...colors) {
      const g=c.createLinearGradient(0,y,0,y+h);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function glow(x,y,r,color) {
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,'#ffdc5300');
      dot(x,y,r,g);
    }
    c.lineJoin=c.lineCap='round';
    return {box,dot,path,fade,glow};
  }

  // Cache the distant sky, mountains, cabins and ice road once per run.
  function backdrop(stage) {
    const base=document.createElement('canvas');
    base.width=W*2; base.height=H*2;
    const c=base.getContext('2d');
    c.scale(2,2);
    const {box,dot,path,fade,glow}=graphics(c);
    const skies=[['#083673','#61d1ed','#ffdeb4'],['#432f74','#ed6f85','#ffdc90'],
      ['#0b1741','#12647a','#57eccd'],['#142059','#685bb9','#ffd9cc']];
    box(0,0,W,124,0,fade(0,105,...skies[Math.floor(stage/3)]));
    for(let i=0;i<45;i++)dot((i*107)%432,(i*i*13)%77,.5+i%3*.34,'#effffcaa');
    glow(261,46,51,'#ffe595c7');
    dot(261,46,17,'#fff2c3');
    for (const [x,y,w] of [[99,21,200],[340,31,197],[211,56,153],[48,54,150],[417,59,182]]) {
      path([x-w/2,110,x,y,x+w/2,110],'#456795');
      path([x-w/2,110,x,y,x-w/14,82,x-w/7,70,x-w/5,111],'#91b8da');
      path([x-w/4,(110+y)/2,x,y,x+w/5,y+.4*(110-y),x+w/12,y+14,x+w/17,y+25,x-3,y+10,x-10,y+29,x-12,y+20],'#f0faff');
    }
    for(let i=0;i<88;i++) {
      const x=i*5, y=80+(i*23)%19;
      path([x-9,113,x,y,x+9,113],'#164469');
    }
    for(let i=0;i<4;i++) {
      const x=[100,134,264,304][i],y=88+i%2*5;
      box(x,y,27,21,1,'#642c29');
      path([x-4,y+5,x+13,y-12,x+31,y+5],'#3d3240');
      path([x-4,y+5,x+13,y-12,x+31,y+5],'#e4f7ff',4);
      for (const side of [4,16]) {
        glow(x+side,y+10,15,'#ffa02b');
        box(x+side,y+7,6,7,1,'#fff296');
      }
    }
    box(0,horizon,W,H,0,fade(horizon,H-horizon,'#cde6fa','#7bb1dc','#295881'));
    const road=[144,horizon,288,horizon,436,H,-4,H];
    path(road,fade(horizon,H-horizon,'#e1faff','#99c6eb','#bddcf0'));
    for (const side of [-1,1]) {
      path([mid+side*72,horizon,mid+side*220,H],'#effaff',7);
      path([mid+side*24,horizon,mid+side*73,H],'#f5fcff99',3);
    }
    return base;
  }

  function paint(canvas,stage,track) {
    const c=canvas.getContext('2d'), base=backdrop(stage);
    c.scale(2,2);
    const {box,dot,path,fade,glow}=graphics(c);
    const perspective=p=>.44+.56*p;
    const column=(lane,p)=>mid+(lane-1)*116*perspective(p);
    function pine(x,y,s) {
      c.save();c.translate(x,y);c.scale(s,s);
      dot(0,0,35,'#1035605e',9);
      box(-6,-45,12,44,4,'#623321');
      for(let i=0;i<3;i++) {
        const top=-67-i*21,w=39-i*8;
        path([-w,top+58,0,top,w,top+58,9,top+53,0,top+64,-10,top+52],'#09304a');
        path([-w,top+50,0,top,w,top+50,10,top+46,0,top+58,-11,top+46],'#0f5461');
        path([-w+1,top+50,0,top,w-2,top+49,10,top+33,0,top+45,-10,top+37],'#d6f3ff');
        path([-w+1,top+49,0,top,-9,top+32],'#fff');
        path([0,top+2,w-2,top+48,10,top+33,0,top+41],'#7da5d1');
      }
      c.restore();
    }
    function hazard(log) {
      dot(0,12,37,'#0c376970',12);
      if (log) {
        for (const [x,y] of [[-16,3],[8,10],[-8,-10]]) {
          c.save();c.translate(x,y);
          box(-20,-10,42,22,5,fade(-10,22,'#c08053','#7a331d','#451a18'));
          dot(17,0,7,'#5e271e',11);
          dot(17,0,5,'#e39650',9);
          dot(17,0,2,'#85441d',5);
          box(-21,-11,36,6,3,'#e2f7ff');
          c.restore();
        }
      } else {
        path([-33,13,-25,-17,-6,-32,21,-25,34,4,24,20,-17,21],'#1c3149');
        path([-33,12,-25,-17,-6,-32,21,-25,5,-5,-12,-6,-19,15],'#485b73');
        path([21,-25,34,4,29,9,13,2,5,-5],'#101f32');
        path([-27,-8,-7,-33,21,-25,25,-13,17,-15,10,-7,-4,-13,-14,-11,-15,-15],'#effaff');
      }
      path([-10,22,0,14,10,22],'#a22c24',8);
      path([-10,22,0,14,10,22],'#ff6942',4);
    }
    function token(time,power) {
      dot(0,15,19,'#2950775c',6);
      glow(0,0,31,'#fff57f');
      c.save();
      if (!power) c.scale(.76+.24*Math.cos(time*5),1);
      dot(0,1,21,'#965025');
      dot(0,-1,20,fade(-18,36,'#fffbc8','#ffb30a','#f58a04'));
      dot(0,-1,16,'#a45308');
      dot(0,0,15,power?'#09446f':fade(-15,30,'#d87703','#ffa600','#ffdb31'));
      if (power==='magnet') {
        path([-8,-6,-8,4,-6,7,0,10,6,7,8,4,8,-6],'#ff5352',6);
        path([-8,-8,-8,-4],'#d9fcff',6);path([8,-8,8,-4],'#d9fcff',6);
      } else if (power==='shield') {
        path([0,-12,-11,-7,-9,5,0,13,9,5,11,-7],'#eaffff');
        path([0,-9,-8,-5,-6,3,0,9,6,3,8,-5],'#00bbdc');
      } else {
        const points=[];
        for(let i=0;i<10;i++){
          const a=i*Math.PI/5,r=i%2?6:13;
          points.push(Math.sin(a)*r,-1-Math.cos(a)*r);
        }
        path(points,'#fff7a4');
        dot(-10,-15,3.4,'white');
      }
      c.restore();
    }
    function sled(t,shield,hit) {
      const stride=Math.sin(19*t), bounce=Math.cos(38*t)*1.6;
      dot(0,13,37,'#34598370',39);
      if(shield) {
        dot(0,0,49,'#77ffe755',64);
        c.strokeStyle='#f0fffd';c.lineWidth=3;c.stroke();
      }
      if (hit && Math.sin(t*25)<0) c.globalAlpha=.58;
      for(const side of [-1,1]) {
        path([side*16,2,side*20,42],'#824320',3.5);
        box(side*10-5,-12,10,28+side*stride*6,5,'#18263d');
        dot(side*10,13+side*stride*6,5,'#fff8de',7);
      }
      c.translate(0,bounce);
      dot(0,-8,18,'#23354c',25);
      dot(0,-7,14,'#526d80',22);
      path([-14,-12,0,1,14,-12],'#d53d2e',7);
      box(-4,-6,8,7,2,'#ffcd42');
      const wag=stride*6;
      path([0,10,10+wag,16,20+wag,7,17+wag,3],'#273d4e',10);
      path([20+wag,8,17+wag,3],'#fffae9',9);
      for(const side of [-1,1]) {
        path([side*17,-26,side*18,-53,side*3,-38],'#1a293f');
        path([side*14,-33,side*16,-47,side*8,-36],'#f5aa80');
      }
      dot(0,-31,21,'#203346',17);
      dot(0,-34,17,'#496376',12);
      path([-22,-34,-17,-25,-7,-19,0,-21,9,-19,19,-28,22,-32,20,-18,0,-12,-16,-16],'#fffaed');
      path([-18,-18,0,-14,18,-18],'#b4231b',7);
      path([-18,-18,0,-14,18,-18],'#ff5730',4);
      path([-14,-18,-22,-9+stride,-30,4+stride*5,-36,3,-26,-13],'#dd3521');
      c.translate(0,-bounce);
      for(const x of [-20,20]) box(x-3,22,6,34,3,'#61332a');
      box(-20,21,40,29,6,'#62301d');
      box(-19,19,38,25,5,'#ad5440');
      box(-15,23,30,17,4,'#6f301f');
      for(let i=0;i<3;i++)dot(i*9-9,29+i%2*4,6,'#ffcb42');
      box(-20,38,40,8,3,'#e79e45');
      path([-13,41,13,41],'#ffe5ac',1.6);
    }

    return (run, lane, flash) => {
      const t=run.time;
      c.drawImage(base,0,0,W,H);
      for(let i=0;i<12;i++) {
        const p=(i/12+t/track.lead*.6)%1;
        for(const side of [-1,1]){
          const x=mid+side*(24+p*49);
          path([x,107+p*380,x+side*2,114+p*392],'#3d7da871',1+p*3);
          const treeX=mid+side*(94+p*142+i%3*8);
          pine(treeX,horizon+p*430,.26+p*.94);
        }
      }
      for(let k=0;k<3;k++){
        const x=column(k,1);
        path([x-19,line+5,x,line-2,x+19,line+5],'#f5ffffa0',6);
      }
      for (let i=track.rows.length-1; i>=run.next; i--) {
        const row=track.rows[i], eta=row.time-t;
        if (eta>track.lead) continue;
        const p=(1-eta/track.lead)**1.35, s=perspective(p);
        const y=horizon+p*(line-horizon);
        for(const danger of row.hazards){
          c.save();c.translate(column(danger,p),y);c.scale(s,s);
          hazard((stage+i)%2);c.restore();
        }
        const x=column(row.lane,p);
        const pull=run.magnet>t?Math.max(0,1-eta/.32):0;
        c.save(); c.translate(x+(column(lane,1)-x)*pull,y-4);
        c.scale(s,s);token(t+i*.7,row.power);c.restore();
      }
      c.save();c.translate(column(lane,1),line+53);
      c.rotate((run.lane-lane)*.16);
      sled(t,run.shield,run.immune>t);
      c.restore();
      for(let i=0;i<42;i++) {
        dot((i*i*23+t*13)%W,(i*177+t*(19+i%7))%H,1+i%3*.49,'#ffffffa8');
      }
      if(flash && t-flash.start<.5){
        const dt=(t-flash.start)*2, hit=flash.kind==='hit';
        c.save();c.globalAlpha=1-dt;
        if(hit)box(0,0,W,H,0,'#e43c403d');
        c.translate(column(flash.lane,1),line-48-dt*40);
        for(let i=0;i<7;i++)dot(Math.sin(i*2.7)*44*dt,Math.cos(i*2.7)*43*dt,3,hit?'#fd4c40':'#fff831');
        c.font='bold 25px sans-serif';c.textAlign='center';
        const label=flashes[flash.kind];
        c.strokeStyle='#543014'; c.lineWidth=4;c.strokeText(label,0,0);
        c.fillStyle=hit?'#ffada4':'#ffec86';c.fillText(label,0,0);
        c.restore();
      }
    };
  }

  const css=`
    #content .sled-run {display:grid;gap:9px;justify-items:center;font-size:.93em}
    #content .sled-hud {width:100%;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#d7f8ff}
    #content .sled-hud b {color:#ffdb69}
    #content .sled-lives {color:#ff7462;letter-spacing:.1em}
    #content .sled-track {width:min(100%,max(197px,44dvh));position:relative;overflow:hidden;border:3px solid transparent;border-radius:15px;background:var(--rim);box-shadow:0 3px 5px #011126}
    #content .sled-track canvas {display:block;width:100%;height:auto;touch-action:none}
    #content .sled-banner {position:absolute;top:37%;width:100%;background:#041d38da;color:#ffe096;font-size:1.25em;font-weight:900;text-align:center;padding:.55em;pointer-events:none}
    #content .sled-meter {position:absolute;bottom:0;left:0;height:6px;width:100%;background:#0a1e30;pointer-events:none}
    #content .sled-meter i {display:block;height:100%;background:#ffcd56}
    #content .sled-controls {width:100%;display:grid;grid-template-columns:1fr 1fr 1fr;gap:9px}
    #content .sled-controls button {padding:.4em;font-size:1em}
    #content .sled-run[lang=en] .sled-controls button {padding-inline:.17em}
    #content .sled-run[lang=en] .sled-banner {line-height:1.25;text-wrap:balance}
    #content .sled-run[lang=en] .sled-tip {min-height:4.35em;display:grid;align-items:center}
    #content .sled-tip {font-size:.92em;text-align:center;color:#c6e2f7;line-height:1.45}
    @media(min-width:480px) and (max-height:520px) {
      #content .sled-run {grid-template-columns:48% auto;align-items:center}
      #content .sled-track {grid-row:1/4;grid-column:1;width:min(100%,52dvh)}
      #content .sled-controls {gap:4px}
      #content .sled-hud {flex-wrap:wrap;gap:4px;justify-content:center}
    }`;

  function start(root,stage,win) {
    const track=course(stage);
    root.innerHTML=`<style>${css}</style><div class="sled-run" lang="${t('zh-CN','en')}">
      <div class="sled-hud"><b></b><span class="sled-lives"></span><span class="sled-status"></span></div>
      <div class="sled-track">
        <canvas width="864" height="980" aria-label="${t('雪道，左右滑动或点击切换路线','Sled trail. Swipe left or right, or tap to change lanes.')}"></canvas>
        <div class="sled-banner" role="status"></div><div class="sled-meter"><i></i></div>
      </div>
      <div class="sled-tip"></div>
      <div class="sled-controls"><button class="cyan" aria-label="${t('向左换道','Move left')}">${t('向左','Left')}</button><button class="gold">${controls.ready}</button>
      <button class="cyan" aria-label="${t('向右换道','Move right')}">${t('向右','Right')}</button></div>
    </div>`;
    const find=s=>root.querySelector(s);
    const canvas=find('canvas'), banner=find('.sled-banner'), lives=find('.sled-lives');
    const status=find('.sled-status'), score=find('.sled-hud b'), progress=find('.sled-meter i');
    const [left,go,right]=root.querySelectorAll('.sled-controls button');
    const draw=paint(canvas,stage,track);
    let run=newRun(),lane=1,mode='ready',frame=0,last=0,flash,pointer;

    function show() {
      const running=mode==='running';
      const count=run.coins;
      const goal=track.need;
      score.textContent=count>=goal?t('达标 · '+count+' 枚','✓ '+count+' coins'):t('金币 ','Coins ')+count+' / '+goal;
      lives.textContent='♥'.repeat(run.lives)+'♡'.repeat(3-run.lives);
      lives.setAttribute('aria-label',t('剩余体力 ','Lives left ')+run.lives);
      const seconds=Math.max(0,Math.ceil(track.end-run.time));
      status.textContent=run.magnet>run.time?t('磁力 ','Magnet ')+Math.ceil(run.magnet-run.time)+t(' 秒','s'):
        run.shield?t('护盾就绪','Shield on'):t('剩余 '+seconds+' 秒',seconds+'s left');
      left.disabled=right.disabled=!running;
      go.textContent=controls[mode];
      banner.hidden=running;
      banner.textContent=mode==='lost'?
        (run.lives?t('金币不足，再试一次','Too few coins. Try again!'):t('雪橇受损，再试一次','Sled wrecked. Try again!')):
        mode==='paused'?t('已暂停','Paused'):t('收集 '+goal+' 枚金币并抵达终点','Finish with '+goal+' coins or more.');
      const goldGoal=Math.ceil(track.total*.88);
      find('.sled-tip').textContent=running?
        t('跟随金币，避开岩石和木桩。磁铁吸金，护盾挡一次撞击。',
          'Dodge rocks and stumps. Magnets pull coins in. Shields block one hit.') :
        t('点按雪道、左右滑动或按方向键换道。收集 '+goldGoal+' 枚金币可获三星。',
          'Tap, swipe or use the arrow keys to switch lanes. Collect '+goldGoal+' coins for 3 stars.');
    }
    function update(ts) {
      if(mode!=='running') return;
      const dt=last?Math.min(.08,(ts-last)/1000):0;
      last=ts;
      lane+= (run.lane-lane)*(1-Math.exp(-dt*19));
      const second=Math.floor(run.time),index=run.next;
      mode=advance(track,run,dt,kind=>{
        flash={kind,start:run.time,lane:run.lane};
        window.harborAudio?.play(kind==='hit'?'warning':'tap');
      });
      draw(run,lane,flash);
      progress.style.width=Math.min(100,100*run.time/track.end)+'%';
      if(mode==='won') return win(stars(track,run),run.coins);
      if(mode!=='running'||second!==Math.floor(run.time)||index!==run.next) show();
      if(mode==='running') frame=requestAnimationFrame(update);
    }
    function toggle() {
      if(mode==='running') {
        mode='paused';cancelAnimationFrame(frame);
      } else if(mode==='lost' || mode==='ready' || mode==='paused') {
        if(mode==='lost'){run=newRun();lane=1;flash=null;}
        mode='running';last=0;
        frame=requestAnimationFrame(update);
      }
      pointer=null;
      show();
    }
    function steer(to) {
      if(mode==='running') run.lane=Math.max(0,Math.min(2,to));
    }

    const controller=new AbortController(), options={signal:controller.signal};
    left.addEventListener('click',()=>steer(run.lane-1),options);
    right.addEventListener('click',()=>steer(run.lane+1),options);
    go.addEventListener('click',toggle,options);
    document.addEventListener('keydown',e=>{
      if(e.altKey || e.metaKey || e.ctrlKey || !root.isConnected)return;
      const key=e.key.toLowerCase();
      if(!['arrowleft','arrowright','a','d','p'].includes(key))return;
      e.preventDefault();
      if(e.repeat)return;
      if(key==='p')toggle();
      else steer(run.lane+(['arrowleft','a'].includes(key)?-1:1));
    },options);
    canvas.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || mode!=='running' || e.button!==0)return;
      pointer={x:e.clientX,id:e.pointerId,lane:run.lane,dragged:false};
      canvas.setPointerCapture(e.pointerId);
    },options);
    function drag(e) {
      if(!pointer || e.pointerId!==pointer.id)return;
      const dx=e.clientX-pointer.x;
      if(Math.abs(dx)<13&&!pointer.dragged)return;
      pointer.dragged=true;
      const distance=Math.abs(dx)>canvas.clientWidth*.38?2:Math.abs(dx)>12?1:0;
      steer(pointer.lane+Math.sign(dx)*distance);
    }
    canvas.addEventListener('pointermove',drag,options);
    canvas.addEventListener('pointerup',e=>{
      if(!pointer || e.pointerId!==pointer.id)return;
      drag(e);
      if(!pointer.dragged) {
        const rect=canvas.getBoundingClientRect();
        const relative=(e.clientX-rect.left)/rect.width-.5;
        const depth=Math.max(0,Math.min(1,((e.clientY-rect.top)/rect.height*H-horizon)/(line-horizon)));
        steer(Math.round(1+relative*W/(116*(.44+.56*depth))));
      }
      pointer=null;
    },options);
    canvas.addEventListener('pointercancel',()=>{pointer=null;},options);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden && mode==='running')toggle();
    },options);
    show();
    draw(run,lane);
    progress.style.width='0';
    return ()=>{
      mode='closed';
      cancelAnimationFrame(frame);
      controller.abort();
      root.replaceChildren();
    };
  }

  if(typeof window!=='undefined')window.goldTrial={name:t('雪橇淘金','Gold Rush'),count:paths.length,start};
  if(typeof module!=='undefined')module.exports={course,newRun,advance,stars,count:paths.length};
})();
