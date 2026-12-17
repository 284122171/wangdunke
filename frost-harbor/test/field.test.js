'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');
const SnowPatrol = require('../field.js');

function patrol(s = H.create()) {
  const events = [];
  const w = SnowPatrol.create(s, e => events.push(e.type));
  function frames(n, controls = {}) {
    const input = {x:0, y:0, ...controls};
    for (let i = 0; i < n; i++) w.step(1/60, input);
  }
  function until(condition, input, limit = 600) {
    for (let i = 0; i < limit && !condition(); i++) frames(1, input);
    assert.ok(condition(), 'Timed out: ' + w.objective().label);
  }
  function checkpoint() {
    w.savePosition();
    const loaded = H.restore(JSON.stringify(s));
    assert.deepEqual(loaded, s);
    return loaded;
  }
  return {s, w, events, frames, until, checkpoint};
}

test('the field stays idle until input, steering cancels navigation and dashes have a cooldown', () => {
  const {s, w, frames, until, events} = patrol();
  const initial = structuredClone(s.field);
  frames(120);
  assert.deepEqual(s.field, initial);
  w.command(1052, 905, 'tap');
  assert.ok(w.destination);
  frames(1, {x:1});
  const walking = w.hero.x - initial.x;
  assert.ok(walking > 0);
  assert.equal(w.destination, null);
  const x = w.hero.x;
  frames(1, {x:1, dash:true});
  assert.ok(w.hero.x - x > 2 * walking);
  assert.ok(w.immune > 0);
  until(() => !w.rolling);
  frames(1, {dash:true});
  assert.equal(w.rolling, 0);
  until(() => !w.dashWait);
  frames(1, {x:-1, dash:true});
  assert.equal(events.filter(e => e === 'dash').length, 2);
});

test('a patrol can harvest, fight, light the beacon and finish the first boss after a reload', () => {
  const {s, w, until, checkpoint} = patrol();
  const tree = w.objective().target;
  const wood = s.stock.wood, coal = s.stock.coal, iron = s.bag.mats.iron1;
  w.command(1052, 905, 'tap');
  until(() => w.work === tree);
  assert.equal(s.stock.wood, wood);
  until(() => tree.down);
  assert.equal(s.stock.wood, wood + 24);
  assert.equal(s.woodTaken, 24);
  const rock = w.objective().target;
  assert.equal(rock.kind, 'rock');
  w.command(rock.x, rock.y - 10, 'tap');
  until(() => rock.down);
  assert.equal(s.stock.coal, coal + 16);
  assert.equal(s.bag.mats.iron1, iron + 1);

  until(() => !w.safe, {y:1});
  until(() => s.field.defeated >= 3, {fire:true});
  const beacon = w.objective().target;
  assert.equal(beacon, w.map.beacons[0]);
  w.command(beacon.x, beacon.y - 15, 'tap');
  until(() => s.field.burning);
  const next = patrol(checkpoint());
  assert.ok(next.w.map.objects[tree.id].down);
  assert.ok(next.w.map.objects[rock.id].down);
  assert.equal(next.w.foes.filter(z => z.kind === 'boss').length, 1);
  assert.equal(next.w.objective().target.kind, 'boss');
  next.until(() => next.s.field.round === 2, {fire:true});
  const f = next.s.field;
  assert.deepEqual([f.burning, f.trees, f.ores, f.defeated], [false, 0, 0, 0]);
  assert.equal(next.s.medals, s.medals + 2);
  assert.equal(next.s.stock.gem, s.stock.gem + 8);
  assert.equal(next.s.bag.mats.core1, s.bag.mats.core1 + 2);
  assert.equal(next.events.filter(e => e === 'win').length, 1);
  assert.equal(next.w.objective().target.kind, 'pine');
  assert.ok(!patrol(next.checkpoint()).w.foes.some(z => z.kind === 'boss'));
});

test('tapping a walker locks fire; coins require pickup and a killed enemy stays down on reload', () => {
  const {s, w, frames, until, checkpoint} = patrol();
  const enemy = w.foes[0];
  w.command(enemy.x, enemy.y - 5, 'tap');
  frames(1);
  assert.equal(w.focus, enemy);
  until(() => s.field.kills === 1);
  assert.equal(w.focus, null);
  assert.equal(s.coins, 0);
  assert.equal(w.loot.length, 2);
  w.command(w.loot[0].x, w.loot[0].y, 'tap');
  until(() => !w.loot.length);
  assert.equal(s.coins, 4);
  const loaded = patrol(checkpoint());
  assert.ok(!loaded.w.foes.some(z => z.id === enemy.id));
  assert.equal(loaded.w.loot.length, 0);
  assert.equal(loaded.s.coins, 4);
});

test('early beacon use is gated and ice burst cannot be spammed', () => {
  const first = patrol();
  first.frames(2, {use:true});
  assert.ok(first.w.burst > 0 && first.w.frozen > 0);
  assert.equal(first.events.filter(e => e === 'ice').length, 1);
  const {s, w, until, events} = patrol();
  const beacon = w.map.beacons[0];
  w.command(beacon.x, beacon.y - 10, 'tap');
  until(() => !w.destination);
  assert.ok(events.includes('info'));
  assert.equal(s.field.burning, false);
  assert.ok(!w.foes.some(z => z.kind === 'boss'));
});

test('rescue returns a fallen player to the tower at full health with temporary protection', () => {
  const injured=H.create();
  Object.assign(injured.field,{x:1235,y:1090});
  const {s, w, until, events, checkpoint} = patrol(injured);
  s.field.hp = 1;
  w.goTo({x:1235,y:1090});
  until(() => events.includes('rescue'));
  assert.equal(s.field.hp, 0);
  assert.ok(w.retreat > 0);
  const resumed = patrol(checkpoint());
  resumed.frames(120);
  assert.equal(resumed.s.field.hp, resumed.w.hero.max);
  assert.deepEqual([resumed.w.hero.x, resumed.w.hero.y], [1200, 930]);
  assert.ok(resumed.w.immune > 0);
  until(() => !w.retreat);
  assert.equal(s.field.hp, w.hero.max);
  assert.deepEqual([w.hero.x, w.hero.y], [1200, 930]);
  assert.ok(w.immune > 0);
});

test('legacy saves gain a default patrol, invalid patrol coordinates and cooldowns are rejected', () => {
  const legacy = H.create();
  delete legacy.field;
  assert.deepEqual(H.restore(JSON.stringify(legacy)), H.create());
  for (const change of [{x:0}, {y:1801}, {hp:-1}, {round:0}, {rests:[[1,500]]}, {rests:[[3]]}]) {
    const s = H.create();
    Object.assign(s.field, change);
    assert.equal(H.restore(JSON.stringify(s)), null, JSON.stringify(change));
  }
});
test('the boss locks a frost strike on the old position and a timely dash avoids it',()=>{
  for(const dash of [true,false]){
    const s=H.create();
    Object.assign(s.field,{burning:true,x:1540,y:1090});
    const {w,events,frames,until}=patrol(s);
    w.command(1540,1090);
    until(()=>w.strike);
    const before=s.field.hp,area={...w.strike};
    if(dash)frames(1,{x:-1,dash:true});
    until(()=>events.includes('shatter'));
    assert.ok(!w.strike);
    assert.equal(s.field.hp,dash?before:before-27);
    assert.equal(Math.hypot(w.hero.x-area.x,w.hero.y-area.y)>area.r,dash);
  }
});
