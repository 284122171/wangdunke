'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {begin, step, shoot, reload, swap, burst, stars, waves, endlessPlan} = require('../zombie.js');

const silent=()=>{};
const gear={attack:6,hp:45,armor:4,grenade:5,reload:30};

test('both guns gain direct damage and shorter reloads, shotgun splash stays unchanged',()=>{
  for(const shotgun of [false,true]) {
    const s=begin(0,1,null,0,gear);
    if(shotgun) swap(s);
    s.zombies=[{x:180,y:145,hp:32,size:1},{x:216,y:145,hp:32,size:1}];
    s.aim={x:180,y:145};
    shoot(s,silent);
    assert.equal(s.zombies[0].hp,32-(shotgun?14:9));
    assert.equal(s.zombies[1].hp,shotgun?28:32);
    reload(s);
    assert.equal(s.reload,(shotgun?1.45:1.16)*.7);
  }
  assert.deepEqual(begin(0,1,null,0,{repair:2,other:17}),begin(0));
});

test('gear stacks with endless perks, including ice damage and freeze duration',()=>{
  const plan=endlessPlan(14);
  const s=begin(plan.level,1,plan,1,gear);
  assert.equal(s.hp,145);
  assert.equal(begin(plan.level,1,plan,2,gear).max,165);
  s.zombies=[{hp:30},{hp:11}];
  burst(s,silent);
  assert.equal(s.zombies[0].hp,18);
  assert.equal(s.killed,1);
  assert.equal(s.freeze,2.35);
  assert.equal(s.grenade,5);
});

test('armor mitigates each breach, but intact defenses alone never award a win',()=>{
  for(const plan of [null,endlessPlan(0)]) {
    const s=begin(0,8,plan,2,gear);
    s.pattern='ww';
    for(let i=0;i<250;i++) step(s,.05,silent);
    assert.equal(s.hp,s.max-20);
    assert.equal(s.escaped,2);
    assert.equal(s.phase,'lost');
    assert.equal(stars(s),0);
  }
});

function wave(stage,play,plan=null,perk=0) {
  const s=begin(stage,play?1:8,plan,perk);
  let last=-1, reaction=0;
  for(let frame=0;frame<60*50 && s.phase==='play';frame++) {
    // Track the nearest breach. A new target costs 180 ms to acquire.
    const eta=z=>(310-z.y)/z.speed;
    const first=s.zombies.slice().sort((a,b)=>eta(a)-eta(b))[0];
    if(play && first) {
      if(last!==first.id) { last=first.id; reaction=.18; }
      reaction-=1/60;
      s.trigger=reaction<=0;
      s.aim={x:first.x,y:first.y};
      if(s.zombies.length>=3 || first.key==='b') burst(s,silent);
    } else s.trigger=false;
    step(s,1/60,silent);
  }
  return s;
}

test('all 12 waves are beatable at base rank, no wave clears while idle even at rank 8',()=>{
  assert.equal(waves.length,12);
  waves.forEach((pattern,i)=>{
    assert.equal(pattern.includes('b'),i%3===2);
    const s=wave(i,true);
    assert.equal(stars(s),3,'wave '+(i+1));
    assert.equal(s.killed+s.escaped,pattern.length);
    assert.equal(wave(i,false).phase,'lost');
  });
});

test('endless checkpoints replay the same wave, cap difficulty and remain beatable at rank 1',()=>{
  const samples=[...Array.from({length:45},(_,i)=>i), 99, 999, 9999, 10**12];
  const patterns=new Set();
  for(const completed of samples) {
    const plan=endlessPlan(completed);
    assert.equal(plan.wave,completed+1);
    assert.deepEqual(plan,endlessPlan(completed));
    assert.ok(plan.level<=9 && plan.pattern.length<=30);
    const bosses=plan.wave%15===0?2:plan.wave%3===0?1:0;
    assert.equal([...plan.pattern].filter(k=>k==='b').length,bosses);
    assert.equal(wave(plan.level,true,plan).phase,'won','wave '+plan.wave);
    assert.equal(wave(plan.level,false,plan,2).phase,'lost');
    patterns.add(plan.pattern);
  }
  assert.equal(patterns.size,samples.length);
});

test('perks apply to the current wave only, never to a campaign encounter',()=>{
  const plan=endlessPlan(14);
  const normal=begin(plan.level,1);
  const [mag,ice,wall]=[0,1,2].map(perk=>begin(plan.level,1,plan,perk));
  assert.deepEqual(mag.ammo,[26,8]);
  assert.deepEqual(ice.ammo,normal.ammo);
  assert.equal(wall.hp,normal.hp+20);
  assert.equal(wall.cooldown,8);
  step(ice,.07,silent);
  burst(ice,silent);
  assert.equal(ice.grenade,5);
  assert.deepEqual(begin(plan.level,1),normal);
});

test('switching guns cancels reload and preserves each magazine',()=>{
  const s=begin(0);
  shoot(s,silent);
  shoot(s,silent);
  assert.equal(s.ammo[0],17);
  reload(s);
  assert.ok(s.reload);
  swap(s);
  assert.equal(s.reload,0);
  assert.equal(s.ammo[1],6);
  swap(s);
  assert.equal(s.ammo[0],17);
  s.trigger=true;
  for(let i=0;i<200 && !s.reload;i++)step(s,1/60,silent);
  assert.equal(s.ammo[0],0);
  assert.ok(s.reload);
  s.trigger=false;
  for(let i=0;i<75;i++)step(s,1/60,silent);
  assert.equal(s.ammo[0],18);
});

test('ice burst only spends its cooldown on a live wave and pauses with the battle',()=>{
  const s=begin(0);
  burst(s,silent);
  assert.equal(s.grenade,0);
  step(s,.07,silent);
  burst(s,silent);
  assert.equal(s.killed,1);
  assert.ok(s.freeze>0);
  step(s,.1,silent);
  const before=structuredClone(s);
  burst(s,silent);
  assert.deepEqual(s,before);
  s.phase='paused';
  step(s,2,silent);
  assert.deepEqual(s,{...before,phase:'paused'});
});
