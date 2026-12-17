'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {match,step,tick}=require('../duel.js');

function run(s,controls=()=>[],seconds=61) {
  for(let i=0;i<seconds/tick&&s.winner===null;i++)step(s,controls(s));
  return s;
}

test('local duels have equal stats regardless of profile and either player can win',()=>{
  const local=match('local',3,{level:99,stats:{attack:6,hp:45,armor:4}});
  const [a,b]=local.players;
  for(const key of ['max','power','armor','speed','lead','interval'])assert.equal(a[key],b[key]);
  assert.equal(run(local,()=>[{attack:true}]).winner,1);
  assert.equal(run(match('local'),()=>[{}, {attack:true,spell:true}]).winner,2);
  assert.equal(run(match('local'),()=>[{attack:true},{attack:true}]).winner,0);
});

test('timeout compares health fractions, and a resolved match never advances',()=>{
  const s=match('local');
  assert.equal(run(s).winner,0);
  assert.ok(Math.abs(s.time-60)<.01);
  const snapshot=structuredClone(s);
  step(s,[{attack:true}]);
  assert.deepEqual(s,snapshot);
  const cpu=match('ai',1);
  cpu.players[0].hp-=5;
  cpu.time=60-tick/2;
  step(cpu);
  assert.equal(cpu.winner,2);
});

test('dash avoids a telegraphed strike, prevents firing, and respects cooldown and arena boundary',()=>{
  const s=match('local');
  step(s,[{spell:true}]);
  assert.equal(s.spells.length,1);
  run(s,()=>[{},{}],.6);
  step(s,[{spell:true},{dash:true,attack:true}]);
  assert.equal(s.spells.length,1);
  assert.equal(s.shots.length,0);
  run(s,()=>[{}, {dash:true}],.3);
  const p=s.players[1];
  assert.equal(p.hp,p.max);
  assert.ok(p.dashCD>2);
  assert.equal(p.dash,0);
  run(s,()=>[{}, {x:1,y:1}],.9);
  assert.ok(Math.hypot(p.x,p.y)<=210.0001);
});

test('solo bonuses increase starting health, shot damage and mitigation',()=>{
  const s=match('ai',1,{stats:{hp:45,attack:6,armor:4},level:21});
  const [a,b]=s.players;
  assert.equal(a.hp,196);
  assert.equal(a.power,11);
  assert.equal(a.armor,2);
  s.shots.push({id:1,x:a.x,y:a.y,vx:0,vy:0});
  step(s);
  assert.equal(a.hp,a.max-b.power+2);
});

test('all champions beat idle players, all can be defeated at level one by strafing and dodging',()=>{
  for(const tier of [1,2,3]) {
    assert.equal(run(match('ai',tier)).winner,2);
    const s=run(match('ai',tier),state=>{
      const [a,b]=state.players;
      const d=Math.hypot(a.x-b.x,a.y-b.y)||1;
      const dodge=state.spells.some(o=>o.id===1&&o.left<.22);
      return [{attack:true,spell:true,x:(a.y-b.y)/d,y:(b.x-a.x)/d,dash:dodge}];
    });
    assert.equal(s.winner,1,'tier '+tier);
  }
});
