// Spell damage and companion movement run at simulation speed, independently of VFX.
function createFieldMagic(s,world,{R,distance,direction,closest,actor,hurt,emit,signal}){
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,english)=>en?english:zh;
  const {hero,foes}=world,r=s.rpg,cd=world.cool=[0,0];
  let regen=0,potion=0,school=r.school;
  const mastery=()=>Math.min(5,Math.floor(r.practice[school]/12));
  function tick(dt){
    if(school!==r.school){world.wolf=null;school=r.school}
    for(const i of [0,1])cd[i]=Math.max(0,cd[i]-dt);
    world.potionWait=potion=Math.max(0,potion-dt);
    regen+=dt*(world.safe?15:6);
    if(regen>=1){r.mana=Math.min(100,r.mana+Math.floor(regen));regen%=1}
    const wolf=world.wolf;
    if(!wolf)return;
    if((wolf.left-=dt)<=0){world.wolf=null;return}
    const enemy=!world.safe&&closest(foes,hero,z=>z.hp>0&&distance(z,hero)<315&&!world.inside(z));
    const goal=enemy||{x:hero.x-42,y:hero.y+7};
    const d=distance(wolf,goal),u=direction(wolf,goal);
    wolf.moving=d>(enemy?37:6);
    wolf.cool-=dt;
    wolf.attack=Math.max(0,wolf.attack-3*dt);
    if(wolf.moving){
      const step=Math.min(310*dt,d);
      wolf.x+=step*u.x;wolf.y+=step*u.y;
      wolf.dx=u.x;wolf.dy=u.y;wolf.stride+=step/9;
    }else if(enemy&&wolf.cool<=0){
      wolf.cool=.7;wolf.attack=1;
      hurt(enemy,18+wolf.power);
    }
  }
  function drink(){
    if(potion>0||!r.potions||!s.field.hp||s.field.hp>=hero.max)return;
    potion=5;r.potions--;
    const hp=Math.min(hero.max-s.field.hp,60);
    s.field.hp+=hp;signal('heal',hero,t('热饮 +','Tonic +')+hp);
  }
  function cast(i,stats,focus){
    if(cd[i]>0)return;
    const [type,name,cost,delay]=R.schools[school].skills[i];
    const practice=world.safe&&type!=='mend'&&type!=='summon';
    if(!practice&&r.mana<cost)return signal('info',hero,t('法力不足','Low mana'));
    cd[i]=practice?1.4:delay;
    if(!practice)r.mana-=cost;
    if(!world.safe){R.record(s,'cast');r.practice[school]++}
    const power=stats.attack*2+mastery()*5+r.level;
    const valid=z=>!practice&&z.hp>0&&!world.inside(z)&&distance(hero,z)<420&&world.visibility(z);
    const target=focus&&valid(focus)?focus:closest(foes,hero,valid);
    const u=target?direction(hero,target):{x:hero.dx,y:hero.dy};
    hero.dx=u.x;hero.dy=u.y;
    let at=hero;
    const targets=[];
    if(practice)signal('info',hero,t('安全区演练 · 无伤害','Practice · no damage'));
    switch(type){
      case 'bolt':{
        let z=target;
        while(z&&targets.length<6){
          targets.push(z);
          z=closest(foes,z,e=>e.hp>0&&!world.inside(e)&&!targets.includes(e)&&distance(z,e)<255);
        }
        for(const [index,e] of targets.entries())hurt(e,42+power-4*index);
        if(!target)at={x:hero.x+u.x*86,y:hero.y+u.y*86};
        break;
      }
      case 'blizzard':
        at=target||{x:hero.x+u.x*70,y:hero.y+u.y*70};
        if(!practice)for(const z of foes)if(distance(z,at)<=150){
          z.chill=3;hurt(z,65+power);
        }
        break;
      case 'cleave':case 'inferno':
        if(!practice)for(const z of foes){
          const d=distance(z,hero),v=direction(hero,z);
          if(type==='inferno'&&d<=205)hurt(z,80+power);
          if(type==='cleave'&&d<=115&&v.x*u.x+v.y*u.y>-.15)hurt(z,65+power);
        }
        break;
      case 'summon':
        world.wolf={...actor(hero.x-36,hero.y,12),power,cool:0,left:30};
        at=world.wolf;break;
      case 'mend':{
        const hp=Math.min(hero.max-s.field.hp,45+power);
        s.field.hp+=hp;signal('heal',hero,'+'+hp);
      }
    }
    emit({type,x:at.x,y:at.y,dx:u.x,dy:u.y,targets});
  }
  return {tick,cast,drink};
}
if(typeof module!=='undefined')module.exports=createFieldMagic;
