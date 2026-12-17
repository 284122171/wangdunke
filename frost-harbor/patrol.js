// The field owns input and simulation only while it is visible. Menus, town and
// browser backgrounding suspend it. All game modes read the same inventory.
function createPatrol({state,save,options,active}){
  const $=id=>document.getElementById(id);
  const canvas=$('trail'),view=createFieldView(canvas);
  let current,world,frame=0,prev=0,elapsed=0,frameTime=0,dirty=false,startTime=0;
  const input=createFieldInput({canvas,active,stick:$('fieldStick'),knob:$('fieldKnob'),
    fire:$('fire'),dash:$('dash'),use:$('use'),target(x,y,phase){
      const rect=canvas.getBoundingClientRect();
      const p=view.point(x-rect.left,y-rect.top,phase==='tap');
      world.command(p.x,p.y+(phase==='aim'?31:0),phase);
    }});
  const sounds={chip:'wood',coin:'quest',chest:'quest',down:'coal',pain:'warning',ice:'grenade',
    alarm:'horn',shatter:'grenade',dash:'tap',rescue:'warning',heal:'food',win:'win',upgrade:'upgrade'};
  function event(e){
    view.emit(e);
    if(e.type!=='hit')harborAudio.play(sounds[e.type]||e.type);
    if(['wood','coal','food','chest','coin','alarm','down','win','upgrade','rescue'].includes(e.type))dirty=true;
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
  const stickHint=matchMedia('(pointer:coarse)').matches?'左手摇杆移动　右手按住射击':'WASD 移动　空格射击　Shift 闪避　E 冰爆';
  const button=(id,name,cd)=>{
    const b=$(id);
    const cooling=cd>0;
    b.classList.toggle('cooling',cooling);
    text(b.querySelector('b'),cooling?cd.toFixed(1)+'s':name);
  };
  function labels(){
    const s=current,f=s.field;
    text($('pilot'),'船长  Lv.'+s.rank);
    $('pilot').closest('button').dataset.rank=s.rank;
    text($('lifeValue'),f.hp+' / '+world.hero.max);
    $('lifeFill').style.width=(100*f.hp/world.hero.max)+'%';
    $('lifeFill').classList.toggle('wounded',f.hp<=world.hero.max*.33);
    text($('fieldCoins'),compact(s.coins));text($('fieldWood'),compact(s.stock.wood));text($('fieldCoal'),compact(s.stock.coal));
    text($('patrolNo'),'雪原巡逻 · 第 '+f.round+' 轮');
    text($('patrolTask'),world.objective().label);
    button('dash','闪避',world.dashWait);
    button('use',world.use,world.use==='冰爆'?world.burst:0);
    const mode=world.use==='升级'?'hammer':world.use==='点火'?'wood':'snow';
    const icon=$('use').firstElementChild;
    if(icon.dataset.mode!==mode){
      icon.dataset.mode=mode;
      icon.innerHTML=mode==='snow'?harborSymbol(mode):harborArt(mode);
    }
    const n=world.near;
    let hint=(!world.started||startTime<5)?stickHint:'';
    if(world.retreat)hint='正在返回暖光塔…';
    else if(world.use==='升级'&&n){
      const p=Harbor.price(s,n.kind);
      hint=p?'升级消耗 '+Object.entries(p).map(([k,v])=>v+' '+Harbor.names[k]).join(' · '):'已达满级';
    }else if(world.use==='点火')hint='按点火键或轻点火堆';
    text($('directionHint'),hint);
  }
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
      command.use=command.dash=false;
    }
    if(world.started)startTime+=dt;
    elapsed+=dt;frameTime+=dt;
    if(elapsed>=1 || dirty)checkpoint();
    if(frameTime>.062){labels();frameTime=0}
    view.paint(world,current,dt,options.motion);
    frame=requestAnimationFrame(loop);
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
    if(!world||current!==state()){
      current=state();
      world=SnowPatrol.create(current,event);
      view.reset();startTime=0;
    }
    world.refresh();
    frameTime=1;
    if(!frame)frame=requestAnimationFrame(loop);
  }
  window.addEventListener('pagehide',checkpoint);
  window.addEventListener('pageshow',update);
  window.addEventListener('blur',()=>{input.reset();world?.cancel()});
  return {update,checkpoint};
}
