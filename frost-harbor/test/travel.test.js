'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const H=require('../game.js');
const G=require('../gear.js');
const R=require('../rpg.js');
const P=require('../field.js');
const {list}=require('../regions.js');

test('travel resumes each region, keeps shared stats and never claims a town mission remotely',()=>{
  const s=H.create(),town=s.field;
  assert.ok(H.enterRegion(s,2));
  Object.assign(s.field,{hp:59,round:2,kills:8,ores:2,clock:245,rests:[[34,261]]});
  s.travel.marks[2]=2;
  const world=P.create(s);
  assert.equal(world.guide().label,'开采矿石 2/3');
  assert.equal(world.safe,true);
  assert.equal(H.enterRegion(s,2),false);
  assert.ok(H.enterRegion(s,5));
  assert.equal(s.field.hp,59);
  assert.equal(s.field.round,1);
  assert.equal(s.field.kills,0);
  const n=R.who('warden');
  s.field.x=n.x;s.field.y=n.y;
  assert.ok(!R.task(s,'take',0,n.id));
  s.field.hp=80;
  const reload=H.restore(JSON.stringify(s));
  assert.deepEqual(reload,s);
  assert.ok(H.enterRegion(reload,2));
  assert.deepEqual([reload.field.kills,reload.field.round,reload.field.hp],[8,2,80]);
  assert.deepEqual(reload.field.rests,[[34,261]]);
  assert.equal(P.create(reload).guide().label,'开采矿石 2/3');
  assert.ok(H.enterRegion(reload,0));
  assert.deepEqual(reload.field,{...town,hp:80});
});

test('old saves gain region checkpoints and malformed map progress fails validation',()=>{
  const s=H.create();
  delete s.travel;
  assert.deepEqual(H.restore(JSON.stringify(s)),H.create());
  for(const mutate of [
    t=>t.id=10, t=>t.id=2, t=>t.saved[6]={}, t=>t.saved[0]=H.create().field,
    t=>t.hunts[4]=[true,true,true], t=>t.marks[5]=3, t=>t.elites[6]=-1,
    t=>t.saved[1]={...H.create().field,x:3000},t=>t.saved[2]={...H.create().field,rests:[[2,60000]]}
  ]){
    const bad=H.create();mutate(bad.travel);
    assert.equal(H.restore(JSON.stringify(bad)),null,mutate.toString());
  }
  for(const id of [null,'1',0,NaN,-1,7])assert.equal(H.enterRegion(H.create(),id),false);
});

for(const [id,area] of list.entries())if(id)test(area.name+' can be completed with movement, skills and the regional objective',()=>{
  const s=H.create(),drops=[];
  s.rpg.level=12;
  H.enterRegion(s,id);
  const w=P.create(s,e=>{if(e.type==='drop')drops.push(e.text)});
  assert.equal(w.map.name,area.name);
  assert.equal(G.items[area.item].map,id);
  assert.equal(G.items[area.item].source,area.name);
  const tick=(input={})=>w.step(1/60,{x:0,y:0,...input});
  for(let i=0;i<30&&s.field.round===1;i++){
    const goal=w.guide(),p=goal.target;
    assert.ok(p,goal.label);
    w.track(p);
    for(let frame=0;frame<1450;frame++){
      const fight=p.hp>0&&!w.destination;
      tick({fire:fight||!!w.destination,skill1:fight&&!w.cool[0]&&s.rpg.mana>=18,
        skill2:fight&&!w.cool[1]&&s.rpg.mana>=35,drink:s.field.hp<60});
      if(p.down||p.hp<=0||p.kind==='beacon'&&s.field.burning||!s.field.hp)break;
      assert.ok(frame<1449,'stuck at '+goal.label);
    }
    while(w.retreat)tick();
  }
  assert.equal(s.field.round,2);
  assert.equal(s.travel.marks[id],0);
  assert.equal(s.bag.gear[area.item].copies,1+Math.floor(s.travel.elites[id]/3));
  assert.ok(drops.every(drop=>[area.item,area.common].some(key=>drop.startsWith(G.items[key].name))));
  w.savePosition();
  assert.deepEqual(H.restore(JSON.stringify(s)),s);
});

test('elite tracking requires manual fire and the player can evade all three special attacks',()=>{
  for(const kind of ['line','ring','cross'])for(const dodge of [false,true]){
    const s=H.create(),w=P.create(s),z=w.foes.find(o=>o.origin.spell===kind);
    // Isolate the telegraph on clear terrain.
    w.foes.splice(0,w.foes.length,z);
    w.hero.x=1640;w.hero.y=1160;z.x=1780;z.y=1160;
    w.track(z);
    for(let frame=0;frame<120&&!z.special;frame++)w.step(1/60,{x:0,y:0});
    assert.equal(z.special.kind,kind);
    assert.equal(z.hp,z.max);
    assert.equal(w.shots.length,0);
    for(let frame=0;frame<100&&z.special;frame++){
      const dx=kind==='line'?0:kind==='cross'?-.7:1;
      const dy=kind==='line'?1:kind==='cross'?.7:0;
      w.step(1/60,{x:dodge?dx:0,y:dodge?dy:0});
    }
    assert.equal(z.special,null);
    assert.equal(s.field.hp,dodge?100:68,kind);
  }
});

test('relic collection counts distinct drops, retains milestones on reload and excludes regular gear',()=>{
  const s=H.create();
  G.grant(s,'rifle');
  for(let i=1;i<list.length;i++){
    G.grant(s,list[i].item);
    G.grant(s,list[i].item);
    assert.equal(R.collection(s).count,i);
    assert.equal(R.maxHP(s),100+Math.floor(i/2)*5);
    assert.deepEqual(H.restore(JSON.stringify(s)),s);
  }
  assert.equal(R.collection(s).hp,15);
});
