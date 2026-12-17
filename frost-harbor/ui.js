(function(){
  'use strict';
  const H=Harbor, V=HarborViews, art=harborArt, svg=harborSymbol, audio=harborAudio;
  const $=id=>document.getElementById(id);
  const panel=$('panel'), content=$('content'), notice=$('notice');
  const vertical=matchMedia('(max-aspect-ratio:21/20)');
  const updateScene=createScene($('effects'));
  const key='frost-harbor.v1';
  const ui={sound:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,saved:true,selected:0};
  let s=H.create(), sync;
  try{
    sync=HarborSync.create(localStorage,key,H.restore);
    const save=localStorage.getItem(key);
    if(save){
      const restored=H.restore(save);
      if(restored) s=restored;
      else {
        localStorage.setItem(key+'.invalid',save);
        ui.invalid=true;
      }
    }
    const prefs=JSON.parse(localStorage.getItem(key+'.options'));
    if(prefs) {ui.sound=!!prefs.sound; ui.motion=!!prefs.motion}
  } catch {ui.saved=false}
  function save(){
    try {
      sync??=HarborSync.create(localStorage,key,H.restore);
      sync.save(s);
      localStorage.setItem(key+'.options',JSON.stringify({sound:ui.sound,motion:ui.motion}));
      ui.saved=true;
    }catch(error){
      if(ui.saved)message(error.code==='CONFLICT'?'其他窗口已更新存档，请导出备份后再刷新':'无法自动保存，请点头像导出存档');
      ui.saved=false;
    }
  }
  let stack=[],teardown=null, messageId, lastPanel;
  const current=()=>stack.at(-1);
  let onFoot=location.hash!=='#camp';
  const paused=()=>onFoot || document.hidden || stack.some(p=>['trials','levels','playing','won','reset','profile','captain','confirm','victory','bag'].includes(p));
  const patrol=createPatrol({state:()=>s,save,options:ui,active:()=>onFoot&&!document.hidden&&!panel.open});
  function switchMode(){
    if(panel.open)dismiss();
    onFoot=location.hash!=='#camp';
    $('game').hidden=onFoot;
    $('wild').hidden=!onFoot;
    document.body.classList.toggle('onFoot',onFoot);
    notice.replaceChildren();
    hud();
    if(!onFoot&&s.victory)go('victory');
  }
  window.addEventListener('hashchange',switchMode);
  const compact=n=>n<1000?n:n<1e6?(n/1000).toFixed(n<10000?1:0)+'K':(n/1e6).toFixed(1)+'M';
  let lastWeather='',layoutId='';
  const html=(el,str)=>{if(el._mark!==str){el.innerHTML=str;el._mark=str}};
  const text=(el,t)=>{if(el.textContent!==String(t))el.textContent=t};
  function message(msg,gain,materials){
    clearTimeout(messageId);
    (panel.open?panel:document.body).append(notice);
    notice.innerHTML=`<div>${V.escape(msg)}${gain?V.items(gain):''}${materials?'<div class="drops">'+gearViews.drops(materials)+'</div>':''}</div>`;
    messageId=setTimeout(()=>notice.replaceChildren(),2250);
  }
  function syncScene(){
    patrol.update();
    updateScene({wide:!vertical.matches,storm:H.storm(s),heat:s.heat,level:s.level.tower,motion:ui.motion,paused:paused()});
  }
  function playEffect(key,name){
    const el=$('mark-'+key)||$(key);
    if(!el||!ui.motion) return;
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  }
  // Coordinates in percentages of each painted world. Interactive areas stay attached on resize.
  const maps={
    wide:{
      tower:[50,43,21,54,50,73],mill:[79,36,25,26,80,22],garden:[82,67,20,25,82,52.5],
      kiln:[21,66,18,28,21,51],lodge:[20,32,18,26],voyage:[34,23,12,14,34,15],
      sled:[61,79],stove:[36,60],buoy:[64,27]
    },
    port:{
      tower:[51,39,38,35,51,60.3],mill:[84,34,27,17,78,27],garden:[82,67,33,18,81,56],
      kiln:[17,64,33,22,19,51],lodge:[15,30,31,20],voyage:[34,22,20,9,30,19],
      sled:[53,74.5],stove:[31,48],buoy:[70,20.5]
    }
  };
  const setXY=(x,y)=>`left:${x}%;top:${y}%`;
  function layout(){
    const mode=vertical.matches?'port':'wide';
    const id=mode+Object.values(s.built).join();
    if(id===layoutId) return;
    layoutId=id;
    let hits='',labels='';
    for(const [k,[x,y,w,h,tx,ty]] of Object.entries(maps[mode])){
      if(w){
        const name=H.buildings[k]?.name||'远征船';
        hits+=`<button class="hit" id="hit-${k}" data-do="open:${k}" aria-label="${name}" title="${name}" style="${setXY(x,y)};width:${w}%;height:${h}%"></button>`;
        if(tx) labels+=`<button class="marker" id="mark-${k}" style="${setXY(tx,ty)}" aria-label="${name}"></button>`;
      } else if(s.built[k]){
        hits+=`<button class="prop ${k}" data-do="open:build" aria-label="${H.projects[k].name}" style="${setXY(x,y)}">${art(k)}</button>`;
      }
    }
    $('places').innerHTML=hits;
    $('markers').innerHTML=labels;
  }
  function hud(){
    layout();
    syncScene();
    const g=H.goals[s.goal], done=g && g[3](s);
    const season=H.season(s);
    text($('quest'),g?g[0]:'航季委托');
    text($('chapter'),done?'已完成 · 领取奖励':g?'第 '+(s.goal+1)+' 章':season?.climate.name||'三夜守望');
    $('quest').closest('button').classList.toggle('done',!!done);
    $('gift').classList.toggle('dot',s.gift!==s.day);
    $('mail').classList.toggle('dot',!s.read);
    $('expedition').classList.toggle('dot',s.trip?.left===0);
    const weather=$('weather'), storm=H.storm(s);
    text($('day'),s.blocked?'风雪封港':`第 ${s.day} 天`+(storm?' · '+(H.DAY-s.elapsed)+'s':ui.speed>1?' · ×3':''));
    text($('temp'),H.temperature(s)+'°C');
    weather.classList.toggle('danger',storm);
    if(lastWeather!==String(storm)){
      lastWeather=String(storm);
      html($('sky'),svg(storm?'snow':'sun'));
    }
    text($('badge'),s.rank);
    const sound=$('sound');
    html(sound,svg(ui.sound?'sound':'mute'));
    html($('wildSound'),svg(ui.sound?'sound':'mute'));
    sound.setAttribute('aria-label',ui.sound?'关闭声音':'开启声音');
    for(const [k,name] of Object.entries(H.names)){
      text($('res-'+k),compact(s.stock[k]));
      $('res-'+k).parentElement.title=`${name} ${s.stock[k]}`;
    }
    const tower=$('mark-tower');
    tower.dataset.do='open:tower';
    tower.classList.toggle('cold',s.heat<H.minHeat(s));
    const p=H.price(s,'tower');
    html(tower,`<span class="plaque">暖光塔<b>Lv.${s.level.tower}</b>${p&&H.enough(s,p)?'<em></em>':''}<span class="heatStrip"><i style="width:${s.heat}%"></i></span></span>`);
    tower.setAttribute('aria-label',`暖光塔 ${s.level.tower} 级 · 热量 ${s.heat}`);
    for(const k of H.jobs){
      const n=s.bin[k],res=H.buildings[k].resource,el=$('mark-'+k);
      el.dataset.do=(n?'collect:':'open:')+k;
      el.setAttribute('aria-label',n?'收取'+H.names[res]+' '+n:'查看'+H.buildings[k].name);
      html(el,`<span class="drop ${n?'':'empty'}">${art(res)}${n?'+'+compact(n):Math.max(1,H.period(s,k)-s.work[k])+'s'}</span>`);
    }
    const ship=$('mark-voyage');
    ship.hidden=!s.trip;
    if(s.trip){
      ship.dataset.do=s.trip.left?'open:voyage':'return';
      html(ship,`<span class="drop${s.trip.left?'':' ready'}">${art('chest')}${s.trip.left?s.trip.left+'s':'收货'}</span>`);
    }
    document.body.classList.toggle('still',!ui.motion);
  }

  function splash(k,gain){
    if(!ui.motion || panel.open) return;
    const source=($('mark-'+k)||$('hit-'+k)||$('world')).getBoundingClientRect();
    const frame=$('game').getBoundingClientRect();
    const x=source.left+source.width/2-frame.left,y=source.top+source.height/2-frame.top;
    for(let i=0;i<16;i++){
      const spark=document.createElement('i'),a=Math.PI*i/8,d=25+Math.random()*54;
      spark.className='spark';
      spark.style.cssText=`left:${x}px;top:${y}px`;
      $('particles').append(spark);
      spark.animate([{transform:'scale(.2)'},{transform:`translate(${d*Math.sin(a)}px,${d*Math.cos(a)}px) scale(.9)`,offset:.6},{opacity:0,transform:`translate(${d*1.16*Math.sin(a)}px,${d*1.16*Math.cos(a)+16}px) scale(0)`}],{duration:540+Math.random()*250,easing:'ease-out'}).onfinish=()=>spark.remove();
    }
    if(!gain)return;
    const name=Object.keys(gain)[0], r=$('res-'+name).getBoundingClientRect();
    const fly=document.createElement('div');
    fly.className='fly';
    fly.innerHTML=art(name)+'+'+gain[name];
    fly.style.cssText=`left:${x-29}px;top:${y-12}px`;
    $('particles').append(fly);
    fly.animate([{transform:'translateY(0)'},{transform:'translateY(-42px) scale(1.1)',offset:.47},{transform:`translate(${r.left-frame.left-x}px,${r.top-frame.top-y}px) scale(.55)`,opacity:0}],{duration:810,easing:'ease-in'}).onfinish=()=>{fly.remove();playEffect('res-'+name,'pulse')};
  }

  const modules={ice:window.iceTrial,guard:window.guardTrial,mine:window.mineTrial,gold:window.goldTrial,zombie:window.zombieTrial};
  function leaveTrial(){
    if(teardown){teardown();teardown=null}
  }
  function startStage(stage,challenge=''){
    const trial=ui.trial;
    if(!['levels','trials','won'].includes(current()))return;
    if(!challenge && (!modules[trial] || !Number.isInteger(stage) || stage<0 || stage>=H.stages || (stage && !s.records[trial][stage-1])))return;
    if(challenge==='daily' && s.journey.chart===s.day)return;
    ui.stage=stage;
    ui.challenge=challenge;
    const attempt=challenge==='daily'?s.day:s.journey.wave+1;
    ui.stageTitle=challenge==='daily'?'每日海图 · 第 '+s.day+' 天':challenge==='endless'?'无尽尸潮 · 第 '+attempt+' 波':H.trialNames[trial]+' · 第 '+(stage+1)+' 关';
    if(current()==='won')stack.pop();
    stack.push('playing');
    paintPanel(true);
    let active=true;
    const finish=(stars,coins)=>{
      if(!active)return;
      const result=challenge?H.finishChallenge(s,challenge,attempt,stars):H.finishTrial(s,trial,stage,stars,coins);
      if(!result) return;
      ui.result=result;
      save();
      audio.play('win');
      leaveTrial();
      stack[stack.length-1]='won';
      hud();
      paintPanel(true);
    };
    const stats=Outfit.stats(s);
    const stop=challenge==='daily'?modules.ice.daily(content,s.day,finish,s.rank):
      challenge==='endless'?modules.zombie.endless(content,s.journey.wave,finish,s.rank,stats):
      modules[trial].start(content,stage,finish,s.rank,stats);
    teardown=()=>{active=false;stop?.()};
  }

  // Preserve controls during a one-second status update, including a pointer held on a button.
  function patchChildren(dst,src){
    const next=Array.from(src.childNodes);
    if(next.length!==dst.childNodes.length){dst.replaceChildren(...next);return}
    next.forEach((node,i)=>{
      const old=dst.childNodes[i];
      if(old.isEqualNode(node))return;
      if(old.nodeName!==node.nodeName || node.nodeType!==1){old.replaceWith(node);return}
      for(const {name} of [...old.attributes]) if(!node.hasAttribute(name))old.removeAttribute(name);
      for(const {name,value} of [...node.attributes]) if(old.getAttribute(name)!==value)old.setAttribute(name,value);
      patchChildren(old,node);
    });
  }
  function paintPanel(fresh=false){
    if(!current())return;
    const playing=current()==='playing';
    if(playing&&!fresh)return;
    const [title,body]=playing?[ui.stageTitle,'']:V.view(s,current(),ui);
    text($('panelTitle'),title);
    $('back').hidden=stack.length===1;
    if(fresh){
      lastPanel=body;
      content.innerHTML=body;
      notice.replaceChildren();
      panel.dataset.page=current();
      if(!panel.open) panel.showModal();
      content.scrollTop=0;
    }else if(lastPanel!==body){
      lastPanel=body;
      const tmp=document.createElement('template');
      tmp.innerHTML=body;
      patchChildren(content,tmp.content);
    }
    syncScene();
  }
  function go(page){
    if(page==='mail'){s.read=true;save();hud()}
    if(page==='goal' && !H.goals[s.goal])page='season';
    const before=stack.indexOf(page);
    if(before>=0) stack=stack.slice(0,before+1);
    else stack.push(page);
    paintPanel(true);
  }
  function dismiss(){
    leaveTrial();
    if(current()==='victory'){s.victory=false;save()}
    stack=[];
    panel.close();
    document.body.append(notice);
    notice.replaceChildren();
    hud();
  }
  function back(){
    leaveTrial();
    if(stack.length<2)return dismiss();
    stack.pop();
    paintPanel(true);
  }
  function exportSave(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;
    link.download=`极寒灯塔-第${s.day}天-${Date.now()}.json`;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  function importSave(){
    const file=document.createElement('input');
    file.type='file';file.accept='.json,application/json';
    file.onchange=async()=>{
      const data=file.files[0];
      if(!data)return;
      try{
        const load=data.size<100000 && H.restore(await data.text());
        if(!load)throw Error('bad save');
        if(current()!=='profile')return;
        ui.pending=load;
        go('confirm');
      }catch{message('存档无效，已保留原有进度')}
    };
    file.click();
  }
  function doAction(command){
    const [a,k,d]=command.split(':');
    audio.play('tap');
    switch(a){
      case 'camp':location.hash='camp';return;
      case 'field':location.hash='field';return;
      case 'open':
        if(k==='bag')ui.bagTab='equipment';
        return go(k);
      case 'tab':
        ui.bagTab=k;
        if(k==='forge' && ui.material===undefined)ui.material='iron1';
        return paintPanel(true);
      case 'books':ui.material='page1';ui.bagTab='forge';return paintPanel(true);
      case 'material':ui.material=k;return paintPanel();
      case 'openForge':
        ui.bagTab='forge';ui.material=Outfit.items[ui.item].main+'1';return go('bag');
      case 'inspect':ui.item=k;return go('item');
      case 'close': return dismiss();
      case 'home': return go('camp');
      case 'back': case 'picker': return back();
      case 'speed': ui.speed=ui.speed===1?3:1;hud();return paintPanel();
      case 'route':ui.selected=+k;return paintPanel();
      case 'sound':
        ui.sound=!ui.sound;audio.enable(ui.sound);audio.play('quest');save();hud();paintPanel();
        return message(ui.sound?'声音已开启':'已静音');
      case 'motion':ui.motion=!ui.motion;save();hud();return paintPanel();
      case 'export':return exportSave();
      case 'import':return importSave();
      case 'reset':case 'accept':
        s=a==='reset'?H.create():ui.pending;
        ui.speed=1;ui.pending=null;ui.selected=0;
        dismiss();save();
        if(!onFoot&&s.victory)go('victory');
        return message(a==='reset'?'新的航程开始了':'存档已导入');
      case 'levels':ui.trial=k;return go('levels');
      case 'start':return startStage(+k);
      case 'daily':case 'endless':return startStage(0,a);
      case 'all':
        dismiss();
        for(const b of H.jobs)if(s.bin[b])doAction('collect:'+b);
        return;
    }
    const arg=['depart','trade','shop','award','deliver'].includes(a)?Number(k):k;
    const inventory=['synth','learn','talent','respec','craft','wear','temper','promote'].includes(a);
    const {ok,msg,sound,gain,materials}=inventory?Outfit.act(s,a,k,d?Number(d):1):H.act(s,a,arg,Number(d));
    audio.play(sound);
    if(!ok)return message(msg);
    save();
    hud();
    if(['construct','depart','upgrade','gift','claim','return'].includes(a)){
      dismiss();
      if(a==='upgrade'||a==='construct')splash(k);
      if(a==='claim'&&H.goals[s.goal])playEffect(H.goals[s.goal][2],'highlight');
    }else paintPanel();
    if(a==='collect'&&!panel.open&&ui.motion)splash(k,gain);
    else if(msg||gain)message(msg,gain,materials);
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-do]');
    if(el&&!el.disabled)doAction(el.dataset.do);
  });
  panel.addEventListener('cancel',e=>{e.preventDefault();back()});
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const r=panel.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
  });
  $('bag').innerHTML=gearIcon('bag');
  $('wildBag').firstElementChild.innerHTML=gearIcon('bag');
  for(const el of document.querySelectorAll('[data-art]'))el.innerHTML=art(el.dataset.art);
  for(const el of document.querySelectorAll('[data-symbol]'))el.innerHTML=svg(el.dataset.symbol);
  $('resources').innerHTML=Object.entries(H.names).map(([k,name])=>`<button data-do="open:camp" aria-label="${name}库存">${art(k)}<b id="res-${k}"></b></button>`).join('')+'<button class="plus" aria-label="物资兑换" data-do="open:trade">+</button>';
  vertical.addEventListener('change',hud);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();syncScene()});
  window.addEventListener('pagehide',save);
  setInterval(()=>{
    if(paused()||!s.started)return;
    for(let step=0;step<ui.speed;step++){
      for(const e of H.tick(s)){message(e.msg);audio.play(e.sound)}
      if(s.victory){stack=[];go('victory');break}
    }
    hud();paintPanel();save();
  },1000);
  audio.enable(ui.sound);
  switchMode();
  if(ui.invalid)message('存档无法读取，已在本机保留原始数据');
  if(!ui.saved)message('浏览器未提供存储，可点头像导出进度');
})();
