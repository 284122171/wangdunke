// The field owns input and simulation only while it is visible. Menus, town and
// browser backgrounding suspend it. All game modes read the same inventory.
function createPatrol({state,save,options,active,onTalk}){
  const en=harborEnglish,t=(zh,english)=>en?english:zh;
  const verbs={传送:'Warp',交谈:'Talk',升级:'Boost',点火:'Light',冰爆:'Ice'};
  const $=id=>document.getElementById(id);
  const canvas=$('trail'),view=createFieldView(canvas);
  let current,world,frame=0,prev=0,elapsed=0,frameTime=0,dirty=false,startTime=0;
  const input=createFieldInput({canvas,active,stick:$('fieldStick'),knob:$('fieldKnob'),
    skill1:$('skill1'),skill2:$('skill2'),drink:$('drink'),
    fire:$('fire'),dash:$('dash'),use:$('use'),target(x,y,phase){
      const rect=canvas.getBoundingClientRect();
      const p=view.point(x-rect.left,y-rect.top,phase==='tap');
      if(p.tracked)return world.track(p.tracked);
      world.command(p.x,p.y+(phase==='aim'?31:0),phase);
    }});
  const sounds={chip:'wood',coin:'quest',chest:'quest',down:'coal',pain:'warning',ice:'grenade',
    alarm:'horn',shatter:'grenade',dash:'tap',rescue:'warning',heal:'food',win:'win',upgrade:'upgrade',
    ascend:'win',cleave:'shotgun',inferno:'grenade',bolt:'grenade',blizzard:'grenade',mend:'food',summon:'horn',warp:'quest'};
  function event(e){
    view.emit(e);
    if(e.type!=='hit')harborAudio.play(sounds[e.type]||e.type);
    if(['wood','coal','food','chest','coin','alarm','down','win','upgrade','rescue','warp','heal'].includes(e.type))dirty=true;
  }
  function checkpoint(){
    if(current!==state())return;
    world.savePosition();
    if(world.started||dirty)save();
    elapsed=0;dirty=false;
  }
  function text(el,value){
    if(el.textContent!==String(value))el.textContent=value;
  }
  const compact=n=>n<10000?n:(n/1000).toFixed(1)+'k';
  const stickHint=matchMedia('(pointer:coarse)').matches?t('点人物交谈 · 点任务指引寻路 · 出城可射击','Tap to talk · Follow a quest · Fight outside'):t('WASD 移动　空格射击　Shift 闪避　E 互动　Q / R 技能','WASD Move　Space Fire　Shift Dash　E Use　Q / R Skills');
  const button=(id,name,cd)=>{
    const b=$(id);
    const cooling=cd>0;
    b.classList.toggle('cooling',cooling);
    text(b.querySelector('b'),cooling?cd.toFixed(1)+'s':name);
  };
  function labels(){
    const s=current,f=s.field;
    const r=s.rpg,school=FrostRPG.schools[r.school],guide=world.guide();
    text($('pilot'),school.name+'  Lv.'+r.level);
    $('pilot').closest('button').dataset.rank=r.level;
    $('manaFill').style.width=r.mana+'%';
    text($('lifeValue'),f.hp+' / '+world.hero.max);
    $('lifeFill').style.width=(100*f.hp/world.hero.max)+'%';
    $('lifeFill').classList.toggle('wounded',f.hp<=world.hero.max*.33);
    text($('fieldCoins'),compact(s.coins));text($('fieldWood'),compact(s.stock.wood));text($('fieldCoal'),compact(s.stock.coal));
    text($('patrolNo'),guide.title);
    text($('patrolTask'),guide.label+' ›');
    text($('zone'),world.safe?world.region.name+t(' · 安全区',' · Safe'):(s.travel.id?world.region.name:t('雪原','Wilds'))+t(' · 战斗区',' · PvE'));
    $('zone').classList.toggle('danger',!world.safe);
    for(const [i,[type,name]] of school.skills.entries()){
      const id='skill'+(i+1),el=$(id);
      if(el.dataset.type!==type){
        el.dataset.type=type;el.style.setProperty('--aura',school.color);
        el.firstElementChild.innerHTML=TownViews.glyph(type);
        el.setAttribute('aria-label',name);
      }
      button(id,name,world.cool[i]);
    }
    button('drink','×'+r.potions,world.potionWait);
    button('dash',t('闪避','Dash'),world.dashWait);
    button('use',en?verbs[world.use]:world.use,world.use==='冰爆'?world.burst:0);
    const mode=world.use==='交谈'?'mail':world.use==='升级'?'hammer':world.use==='点火'?'wood':'snow';
    const icon=$('use').firstElementChild;
    if(icon.dataset.mode!==mode){
      icon.dataset.mode=mode;
      icon.innerHTML=mode==='snow'?harborSymbol(mode):harborArt(mode);
    }
    const n=world.near;
    let hint=(!world.started||startTime<5)?(s.travel.id?t('点任务指引寻路 · 进绿圈休整 · 点世界换图','Track a goal · Rest in green · World to travel'):stickHint):'';
    if(world.retreat)hint=t('正在返回安全区…','Returning to safety…');
    else if(world.use==='传送')hint=t('传送阵 · 选择地图','Warp Gate · Choose a region');
    else if(world.use==='交谈'&&n)hint=en?'Talk to '+n.name:'与'+n.role+n.name+'交谈';
    else if(world.safe&&$('fire').classList.contains('pressed'))hint=t('走出绿色光圈后可以射击','Leave the green ring to fire');
    else if(world.use==='升级'&&n){
      const p=Harbor.price(s,n.kind);
      hint=p?t('升级消耗 ','Cost ')+Object.entries(p).map(([k,v])=>v+' '+Harbor.names[k]).join(' · '):t('已达满级','Max level');
    }else if(world.use==='点火')hint=t('按点火键或轻点火堆','Press Light or tap the fire');
    text($('directionHint'),hint);
  }
  let radarTime=0;
  function loop(now){
    frame=0;
    if(!active())return;
    const dt=prev?Math.max(.001,Math.min(.08,(now-prev)/1000)):1/60;
    prev=now;
    const command=input.read();
    // Short substeps keep fast projectiles and dash collisions consistent at low FPS.
    const count=Math.ceil(dt*60);
    for(let i=0;i<count;i++){
      world.step(dt/count,command);
      command.drink=command.skill1=command.skill2=command.use=command.dash=false;
      if(world.conversation)break;
    }
    if(world.started)startTime+=dt;
    elapsed+=dt;frameTime+=dt;
    if(elapsed>=1 || dirty)checkpoint();
    if(frameTime>.062){labels();frameTime=0}
    view.paint(world,current,dt,options.motion);
    if(now>=radarTime){PatrolAtlas.draw($('mini'),world,current,false);radarTime=now+240}
    frame=requestAnimationFrame(loop);
    if(world.conversation){
      const id=world.conversation;world.conversation=null;
      onTalk(id);
    }
  }
  function update(){
    if(!active()){
      if(!frame)return;
      cancelAnimationFrame(frame);
      frame=prev=0;
      input.reset();
      if(world){world.cancel();checkpoint()}
      return;
    }
    if(!world||current!==state()||world.field!==state().field){
      current=state();
      const changed=world&&world.field!==current.field;
      world=SnowPatrol.create(current,event);
      view.reset();startTime=0;
      if(changed)view.emit({type:'warp',x:world.hero.x,y:world.hero.y,text:world.region.name});
    }
    world.refresh();
    frameTime=1;radarTime=0;
    if(!frame)frame=requestAnimationFrame(loop);
  }
  window.addEventListener('pagehide',checkpoint);
  window.addEventListener('pageshow',update);
  window.addEventListener('blur',()=>{input.reset();world?.cancel()});
  return {update,checkpoint,get world(){return world}};
}
