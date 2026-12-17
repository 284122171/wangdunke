// Real-time play lives in world coordinates. Only the compact expedition checkpoint
// belongs to the shared save. Walk cycles, pointer targets and bullets are transient.
const SnowPatrol = (() => {
  'use strict';
  const node=typeof module!=='undefined';
  const makeMap=node?require('./field-map.js'):createFieldMap;
  const navigate=node?require('./navigation.js'):createNavigation;
  const H=node?require('./game.js'):Harbor;
  const G=node?require('./gear.js'):Outfit;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const close=(a,b)=>distance(a,b)-a.r-b.r;
  function direction(a,b){
    const d=distance(a,b)||1;
    return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};
  }
  function closest(items,p,accept){
    let best=null,d=Infinity;
    for(const item of items){
      if(!accept(item))continue;
      const range=distance(p,item);
      if(range<d){d=range;best=item}
    }
    return best;
  }
  const traits={
    walker:[32,42,10,1], runner:[24,72,8,.88], brute:[65,33,17,1.25],boss:[225,48,24,1.62]
  };
  const harvest={pine:['wood',24,'木材'],rock:['coal',16,'煤炭'],bush:['food',10,'口粮']};
  const canTake=o=>!!harvest[o.kind]||o.kind==='chest';
  const actor=(x,y,r)=>({x,y,r,dx:1,dy:0,moving:false,stride:0,hurt:0,attack:0});
  function create(s,emit=()=>{}){
    const map=makeMap(), f=s.field, nav=navigate(map.width,map.height,map.margin,map.objects);
    const hero=actor(f.x,f.y,15);
    const cooldowns=new Map(f.rests||[]);
    const entities=map.objects;
    let stats,stepTime=0,clock=f.clock,started=false;
    let route=[],goal=null,lock=null,work=null,progress=0,manual=null;
    let retreat=f.hp?0:1.5,rest=0,immune=0,burst=0,frozen=0,rolling=0,dashWait=0,delay=0,dashDir={};
    const shots=[],loot=[],foes=[];
    const world={map,hero,foes,shots,loot,step,command,cancel,refresh,objective,savePosition,started:false,
      destination:null,focus:null,work:null,progress:0,visibility:()=>true};
    const signal=(type,at,text='',amount=0)=>emit({type,x:at.x,y:at.y,text,amount});
    const beacon=()=>map.beacons[(f.round-1)%map.beacons.length];
    function refresh(){
      stats=G.stats(s);
      hero.weapon=s.bag.equipped.weapon||'rifle';
      hero.max=100+(s.rank-1)*5+stats.hp;
      f.hp=Math.min(f.hp,hero.max);
    }
    function savePosition(){
      f.x=Math.round(hero.x); f.y=Math.round(hero.y);
      f.clock=Math.floor(clock);
      f.rests=cooldowns.size?[...cooldowns]:null;
    }
    function spawn(o,i){
      const [base,speed,damage,size]=traits[o.kind],hp=base+Math.min(f.round-1,20)*(o.kind==='boss'?12:2);
      const z={...actor(o.x,o.y,15*size),kind:o.kind,id:i,scale:size,max:hp,hp,speed,damage,dx:-1,
        path:[],think:0,swing:0,cool:0,awake:o.kind==='boss',origin:o};
      nav.move(z,0,0);
      foes.push(z);
      return z;
    }
    function awaken(){
      const mark=beacon();
      spawn({x:mark.x+110,y:mark.y+45,kind:'boss'},-1);
    }
    refresh();
    for(const o of entities)o.down=cooldowns.has(o.id);
    for(const [i,o] of map.spawns.entries())if(!cooldowns.has(500+i))spawn(o,i);
    if(f.burning)awaken();
    nav.move(hero,0,0);
    function renew(){
      for(const [key,t] of cooldowns){
        if(t>clock)continue;
        if(key>=500){
          const point=map.spawns[key-500];
          if(point&&distance(hero,point)<310)continue;
          if(point)spawn(point,key-500);
        }else{
          const o=entities[key];
          if(o&&distance(hero,o)<100)continue;
          if(o)o.down=false;
        }
        cooldowns.delete(key);
      }
    }
    function cancel(){
      route=[];goal=lock=manual=work=world.destination=null;progress=0;
      hero.moving=false;
    }
    function command(x,y,phase='tap'){
      if(phase==='release'){manual=null;return}
      if(retreat)return;
      started=true;
      if(phase==='aim'){lock=null;manual={x,y};return}
      const point={x,y};
      const foe=closest(foes,point,z=>Math.hypot(z.x-x,(z.y-y-30*z.scale)*.76)<40*z.scale);
      cancel();
      if(foe){
        lock=foe;
        if(distance(hero,foe)>425||!world.visibility(foe)){
          route=nav.path(hero,foe.x,foe.y);
          world.destination=route.at(-1)||null;
        }
        return;
      }
      goal=closest(entities,point,o=>!o.down && (canTake(o)||o.kind==='beacon'||H.buildings[o.kind]) &&
        Math.abs(o.x-x)<o.w*.47 && y>o.y-o.h*.92 && y<o.y+18);
      const dest=goal||point;
      route=nav.path(hero,dest.x,dest.y);
      world.destination=route.at(-1)||null;
    }
    function objective(){
      const stage=f.round;
      if(f.burning)return {label:'击败冰原尸王',target:foes.find(z=>z.kind==='boss')};
      if(!f.trees)return {label:'靠近雪松，自动伐木',target:closest(entities,hero,o=>!o.down&&o.kind==='pine')};
      if(!f.ores)return {label:'靠近黑岩，开采煤炭',target:closest(entities,hero,o=>!o.down&&o.kind==='rock')};
      const n=Math.min(7,2+stage);
      if(f.defeated<n)return {label:'击退冰尸  '+f.defeated+' / '+n,target:closest(foes,hero,z=>z.hp>0)};
      return {label:'前往火堆，点燃信标',target:beacon()};
    }
    function advance(body,dx,dy){
      const {x,y}=body;
      nav.move(body,dx,dy);
      const d=Math.hypot(body.x-x,body.y-y);
      body.stride+=d/8;
      body.moving=d>.015;
      return d;
    }
    function follow(body,path,speed){
      while(path.length&&distance(body,path[0])<4)path.shift();
      if(!path.length)return null;
      const u=direction(body,path[0]);
      const d=Math.min(speed,distance(body,path[0]));
      return {x:u.x*d,y:u.y*d};
    }
    function collect(o){
      o.down=true;
      cooldowns.set(o.id,Math.floor(clock)+(o.kind==='chest'?110:48));
      if(o.kind==='chest'){
        s.coins+=15;s.stock.gem+=3;s.bag.mats.page1++;
        signal('chest',o,'金币 +15  冰晶 +3  技能书 +1');
      }else{
        const [item,n,title]=harvest[o.kind];
        const amount=n+Math.floor(n*stats.production/100);
        s.stock[item]+=amount;
        if(item==='wood'){f.trees++;s.woodTaken+=amount}
        if(item==='coal'){f.ores++;s.bag.mats.iron1++}
        if(item==='food')f.hp=Math.min(hero.max,f.hp+35);
        signal(item,o,title+' +'+amount+(item==='food'?'  回复生命':item==='coal'?'  寒铁 +1':''));
      }
      if(goal===o){goal=null;route=[]}
      work=null;progress=0;
    }
    function interact(o){
      if(!o || o.down || close(hero,o)>47)return;
      if(o.kind==='beacon' && o===beacon() && !f.burning){
        if(objective().target!==o)return signal('info',hero,'先完成左上方的巡逻目标');
        f.burning=true;
        awaken();signal('alarm',o,'信标已点燃，尸王来袭！');
      }else if(H.buildings[o.kind]){
        const result=H.act(s,'upgrade',o.kind);
        signal(result.ok?'upgrade':'info',hero,result.msg);
      }
    }
    function findNearby(){
      return closest(entities,hero,o=>!o.down && close(hero,o)<=38 &&
        (canTake(o)||H.buildings[o.kind]||o===beacon()&&!f.burning));
    }
    function harvestNearby(o,dt){
      if(work!==o){work=o;progress=0}
      if(!work)return;
      const old=progress;
      progress+=dt*(o.kind==='chest'||o.kind==='bush'?2.4:1+stats.mining*.08);
      if(Math.floor((old+.1)*3)!==Math.floor((progress+.1)*3))signal('chip',work);
      hero.chop=progress*3%1;
      const a=direction(hero,work);
      hero.dx=a.x;hero.dy=a.y;
      if(progress>=1)collect(work);
    }
    function hurt(z,amount){
      if(z.hp<=0)return;
      z.hp-=amount;z.hurt=1;z.awake=true;z.think=0;
      signal('hit',z,'−'+amount);
      if(z.hp>0)return;
      if(lock===z)lock=null;
      f.kills++;
      if(z.kind==='boss'){
        world.strike=null;
        f.round++;f.defeated=f.trees=f.ores=0;f.burning=false;
        s.medals+=2;s.stock.gem+=8;s.bag.mats.core1+=2;
        signal('win',z,'巡逻完成！勋章 +2  冰晶 +8');
      }else{
        f.defeated++;
        cooldowns.set(500+z.id,Math.floor(clock)+32);
        signal('down',z);
      }
      const total=z.kind==='boss'?7:z.kind==='brute'?4:2;
      for(let i=0;i<total;i++){
        const angle=i*Math.PI*2/total+.4;
        loot.push({x:z.x,y:z.y,age:0,vx:Math.cos(angle)*94,vy:Math.sin(angle)*90,value:z.kind==='boss'?4:2});
      }
    }
    function updateLoot(dt){
      let gold=0;
      for(let i=loot.length-1;i>=0;i--){
        const l=loot[i],d=distance(hero,l);
        l.age+=dt;
        if(l.age<.32){l.x+=l.vx*dt;l.y+=l.vy*dt}
        else if(d<108){
          if(d<26){gold+=l.value;loot.splice(i,1);continue}
          const u=direction(l,hero);
          l.x+=u.x*480*dt;l.y+=u.y*480*dt;
        }
      }
      if(gold){s.coins+=gold;signal('coin',hero,'金币 +'+gold)}
    }
    function shoot(z){
      const weapon=hero.weapon;
      const heavy=weapon==='cannon';
      delay=(heavy ? .44 : .18)*(1-stats.reload/150);
      const u=direction(hero,z);
      hero.dx=u.x;hero.dy=u.y;hero.fire=1;
      shots.push({x:hero.x+u.x*30,y:hero.y+u.y*30,dx:u.x,dy:u.y,age:0,heavy,damage:(heavy?32:11)+s.rank+stats.attack*2});
      signal(heavy?'shotgun':'rifle',hero);
    }
    function flight(dt){
      for(let i=shots.length-1;i>=0;i--){
        const shot=shots[i];
        shot.age+=dt;
        shot.x+=shot.dx*700*dt;shot.y+=shot.dy*700*dt;
        const z=foes.find(e=>e.hp>0&&distance(shot,e)<e.r+10);
        if(z){
          hurt(z,shot.damage);
          if(shot.heavy)for(const e of foes)if(e!==z && distance(shot,e)<74)hurt(e,12);
        }
        if(z||shot.age>.77)shots.splice(i,1);
      }
    }
    function damagePlayer(power){
      if(immune||retreat)return;
      const damage=Math.max(1,power-stats.armor);
      f.hp=Math.max(0,f.hp-damage);hero.hurt=1;immune=.52;rest=0;
      signal('pain',hero,'−'+damage);
      if(!f.hp){retreat=1.5;world.strike=null;cancel();signal('rescue',hero,'救援队正在带你回灯塔…')}
    }
    function frostStrike(z,dt,range){
      z.cast=(z.cast??.5)-dt;
      if(z.cast<=0&&range<360){
        world.strike={x:hero.x,y:hero.y,r:76,left:1.06};
        z.cast=3;
      }
      const area=world.strike;
      if(!area)return;
      area.left-=dt;
      if(area.left<=0){
        signal('shatter',area);
        if(distance(hero,area)<area.r)damagePlayer(27);
        world.strike=null;
      }
    }
    function bite(z,dt){
      z.moving=false;z.hurt=Math.max(0,z.hurt-dt*5);
      if(!started||retreat||z.hp<=0)return;
      const range=distance(hero,z),boss=z.kind==='boss',reach=boss?94:52;
      if(range<236)z.awake=true;
      if(!boss&&range>430)z.awake=false;
      if(!z.awake)return;
      if(boss)frostStrike(z,dt,range);
      if(frozen>0)dt*=.23;
      const v=direction(z,hero);
      z.dx=v.x;z.dy=v.y;z.cool-=dt;
      if(z.swing>0){
        z.swing-=dt; z.attack=1-z.swing/.56;
        if(z.swing<=0){
          z.attack=0;z.cool=.72;
          if(range<=reach+7)damagePlayer(z.damage);
        }
      }else if(range<reach && z.cool<=0){
        z.swing=.56;z.attack=.001;
      }else if(range>reach-12){
        z.think-=dt;
        if(z.think<=0){
          z.think=.55;
          z.path=nav.path(z,hero.x,hero.y);
        }
        const step=follow(z,z.path,z.speed*dt)||{x:v.x*z.speed*dt,y:v.y*z.speed*dt};
        advance(z,step.x,step.y);
      }
    }
    function step(dt,input){
      world.time=stepTime+=dt;
      const steer=input.x||input.y;
      if(steer||input.fire||input.dash||input.use)started=true;
      world.started=started;
      if(started)clock+=dt;
      renew();
      hero.chop=0;hero.moving=false;
      hero.fire=Math.max(0,(hero.fire||0)-dt*7);
      hero.hurt=Math.max(0,hero.hurt-dt*3);
      immune=Math.max(0,immune-dt);
      rolling=Math.max(0,rolling-dt);
      burst=Math.max(0,burst-dt);frozen=Math.max(0,frozen-dt);
      dashWait=Math.max(0,dashWait-dt);
      delay=Math.max(0,delay-dt);
      if(retreat){
        retreat=Math.max(0,retreat-dt);
        if(!retreat){
          hero.x=1200;hero.y=930;f.hp=hero.max;immune=4;
          for(const z of foes){z.x=z.origin.x;z.y=z.origin.y;z.swing=z.attack=z.think=0;z.awake=z.kind==='boss'}
        }
        Object.assign(world,{retreat,immune});savePosition();return;
      }
      if(steer){route=[];goal=null}
      if(input.dash&&!dashWait){
        dashDir=steer?direction({x:0,y:0},input):{x:hero.dx,y:hero.dy};
        rolling=.165;dashWait=1.65;immune=.3;
        signal('dash',hero);
      }
      const speed=183*dt;
      const vel=rolling?{x:dashDir.x*680*dt,y:dashDir.y*680*dt}:
        steer?{x:input.x*speed,y:input.y*speed}:follow(hero,route,speed);
      if(vel && advance(hero,vel.x,vel.y)){
        const l=Math.hypot(vel.x,vel.y);hero.dx=vel.x/l;hero.dy=vel.y/l;
      }
      if(goal && close(hero,goal)<24)route=[];
      if(lock&&route.length&&distance(hero,lock)<425&&world.visibility(lock))route=[];
      if(!route.length)world.destination=null;
      if(lock && !route.length && (distance(hero,lock)>490 || !world.visibility(lock)))lock=null;
      const fire=input.fire||(lock&&!route.length);
      let o=goal&&close(hero,goal)<38?goal:findNearby();
      if(fire && !rolling){
        const auto=(!route.length&&lock)||closest(foes,hero,z=>z.hp>0 && distance(hero,z)<450 && world.visibility(z));
        const aim=manual||auto||{x:hero.x+hero.dx*100,y:hero.y+hero.dy*100};
        if(!delay)shoot(aim);
        else Object.assign(hero,{dx:direction(hero,aim).x,dy:direction(hero,aim).y});
      }
      if(!fire&&!rolling&&!steer&&!route.length&&goal===o&&o?.kind==='beacon'){
        interact(o);goal=null;
      }
      if(input.use){
        if(o&&!canTake(o))interact(o);
        else if(!burst){
          burst=6;frozen=1.2+stats.grenade*.15;signal('ice',hero);
          for(const z of foes)if(distance(z,hero)<190)hurt(z,24+stats.grenade*5);
        }
      }
      harvestNearby(!fire&&!rolling&&!hero.moving&&started&&o&&canTake(o)?o:null,dt);
      flight(dt);
      for(const z of foes)bite(z,dt);
      for(let i=foes.length-1;i>=0;i--)if(foes[i].hp<=0)foes.splice(i,1);
      updateLoot(dt);
      if(f.hp<hero.max && !retreat && close(hero,map.tower)<58 && (rest+=dt)>.35){
        rest=0;f.hp=Math.min(hero.max,f.hp+6);signal('heal',hero,'+6');
      }
      if(o?.down||o===beacon()&&f.burning)o=null;
      world.near=o;
      world.use=o?.kind==='beacon'?'点火':H.buildings[o?.kind]?'升级':'冰爆';
      world.focus=lock;world.work=work;world.progress=progress;
      Object.assign(world,{rolling,dashWait,burst,frozen,retreat,immune,beacon:beacon()});
      f.x=Math.round(hero.x);f.y=Math.round(hero.y);
      if(Math.floor(clock)!==f.clock)savePosition();
    }
    return world;
  }
  return {create};
})();
if(typeof module!=='undefined')module.exports=SnowPatrol;
