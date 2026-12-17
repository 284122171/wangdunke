'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');
const R = require('../rpg.js');
const SnowPatrol = require('../field.js');

function scene({x=1200, y=930, hp=100, school=0} = {}) {
  const s = H.create(), events = [];
  Object.assign(s.field, {x, y, hp});
  s.rpg.school = school;
  const w = SnowPatrol.create(s, event => events.push(event));
  function step(input = {}) { w.step(1/60, input); }
  function until(done, label, limit = 360) {
    for (let i=0; i<limit && !done(); i++) step();
    assert.ok(done(), label + ' at (' + s.field.x + ', ' + s.field.y + ')');
  }
  function reload() {
    w.savePosition();
    const loaded = H.restore(JSON.stringify(s));
    assert.deepEqual(loaded, s);
    return SnowPatrol.create(loaded);
  }
  return {s, w, events, step, until, reload};
}

test('safe-zone training neither harms nearby enemies nor consumes mana or earns practice', () => {
  // The walker outside the eastern edge is close enough to be hit by either spell.
  const {s, w, events, step, until} = scene({x:1350, hp:60});
  assert.ok(w.safe);
  const health = w.foes.map(z => z.hp);
  step({fire:true, skill1:true, skill2:true});
  assert.ok(events.some(e => e.type === 'bolt'));
  assert.ok(events.some(e => e.type === 'blizzard'));
  assert.equal(w.shots.length, 0);
  assert.deepEqual(s.rpg.practice, [0, 0, 0]);
  assert.equal(s.rpg.mana, 100);
  until(() => s.field.hp === w.hero.max, 'recover in town');
  assert.deepEqual(w.foes.map(z => z.hp), health);
  assert.ok(!events.some(e => ['hit', 'pain', 'rifle'].includes(e.type)));
});

test('a tap on each NPC walks around the lighthouse and opens the right conversation', () => {
  for (const npc of R.npcs) {
    const {s, w, step} = scene({x:1200, y:560});
    const tower = w.map.tower;
    w.command(npc.x, npc.y - 40, 'tap');
    assert.ok(w.destination, npc.id);
    for (let i=0; i<360 && !w.conversation; i++) {
      step();
      const d = Math.hypot(w.hero.x - tower.x, w.hero.y - tower.y);
      assert.ok(d + 1e-6 >= w.hero.r + tower.r, 'crossed the lighthouse on the way to ' + npc.id);
    }
    assert.equal(w.conversation, npc.id);
    assert.equal(w.destination, null);
    assert.ok(R.nearby(s, npc.id), npc.id);
  }
});

test('following the guide delivers the letter, finds two distinct trees and returns to the warden', () => {
  const {s, w, until, reload} = scene();
  function visit(id, action) {
    const target = w.guide().target;
    assert.equal(target.id, id);
    w.goTo(target);
    until(() => w.conversation, id);
    assert.equal(w.conversation, id);
    assert.ok(R.task(s, action, s.rpg.track, w.conversation));
    w.conversation = null;
  }
  visit('warden', 'take');
  visit('smith', 'turn');
  visit('smith', 'take');
  for (let i=1; i<=2; i++) {
    const tree = w.guide().target;
    assert.equal(tree.kind, 'pine');
    assert.ok(!tree.down);
    w.goTo(tree);
    until(() => tree.down, 'fell tree ' + tree.id);
    assert.equal(s.rpg.count[s.rpg.track], i);
  }
  visit('warden', 'turn');
  assert.equal(s.rpg.level, 2);
  assert.equal(reload().guide().target.id, 'warden');
});

test('lightning chains to a second enemy, blizzard finishes it, and cooldowns block duplicate casts', () => {
  const {s, w, step, events, until} = scene(R.who('sage'));
  const quest = R.quests.find(q => q.event === 'cast');
  assert.ok(R.task(s, 'take', quest.id, 'sage'));
  w.goTo({x:1425, y:930});
  until(() => !w.destination, 'leave the safe zone');
  assert.ok(!w.safe);
  step({skill1:true});
  const chain = events.find(e => e.type === 'bolt').targets;
  assert.ok(chain.length >= 2);
  assert.equal(new Set(chain).size, chain.length);
  assert.equal(s.field.kills, 1);
  assert.ok(chain[1].hp > 0 && chain[1].hp < chain[1].max);
  step({skill1:true, skill2:true});
  step({skill1:true, skill2:true});
  assert.deepEqual(events.map(e => e.type).filter(t => t === 'bolt' || t === 'blizzard'), ['bolt', 'blizzard']);
  assert.ok(w.cool.every(cd => cd > 0));
  assert.equal(s.field.kills, 2);
  assert.deepEqual(s.rpg.practice, [2, 0, 0]);
  assert.equal(s.rpg.count[quest.id], 2);
  assert.equal(s.rpg.mana, 100 - R.schools[0].skills[0][2] - R.schools[0].skills[1][2]);
});

test('cleave only hits the forward enemy while inferno reaches behind the hero', () => {
  // Stand between a walker and a brute, both within melee range.
  const {s, w, step, events} = scene({x:1495, school:1});
  const behind = w.foes.find(z => z.kind === 'brute' && Math.hypot(z.x-w.hero.x, z.y-w.hero.y)<100);
  step({skill1:true});
  assert.ok(w.hero.dx < 0);
  assert.equal(s.field.kills, 1);
  assert.equal(behind.hp, behind.max);
  step({skill2:true});
  assert.equal(s.field.kills, 2);
  assert.ok(!w.foes.includes(behind));
  assert.ok(events.some(e => e.type === 'cleave'));
  assert.ok(events.some(e => e.type === 'inferno'));
  assert.deepEqual(s.rpg.practice, [0, 2, 0]);
});

test('insufficient mana does not trigger damage, practice or cooldown', () => {
  const {s, w, step, events} = scene({x:1425});
  s.rpg.mana = 0;
  step({skill1:true, skill2:true});
  assert.deepEqual(w.cool, [0, 0]);
  assert.equal(s.rpg.practice[0], 0);
  assert.ok(!events.some(e => ['hit', 'bolt', 'blizzard'].includes(e.type)));
  assert.ok(events.some(e => e.type === 'info'));
});

test('mend restores life and the spirit wolf pursues and kills without player fire', () => {
  const {s, w, step, until, events} = scene({x:1425, hp:25, school:2});
  step({skill1:true});
  const start = w.wolf.x;
  step({skill2:true});
  assert.ok(s.field.hp >= 70);
  assert.ok(w.wolf.moving && w.wolf.x > start);
  assert.deepEqual(s.rpg.practice, [0, 0, 2]);
  until(() => s.field.kills === 1, 'wolf attack', 120);
  assert.ok(w.wolf.attack > 0);
  assert.ok(s.rpg.xp > 0);
  assert.ok(!events.some(e => ['rifle', 'shotgun'].includes(e.type)));
});

test('a summoned companion expires after thirty seconds, or on switching schools', () => {
  for (const switchSchool of [false, true]) {
    const {s, w, step} = scene({school:2});
    step({skill1:true});
    if (switchSchool) s.rpg.school = 0;
    else for (let i=0; i<1799; i++) step();
    assert.ok(w.wolf);
    step();
    step();
    assert.equal(w.wolf, null);
    assert.equal(s.field.kills, 0);
  }
});

test('an elite can be chilled and defeated for gear, XP, shards and collectible coins only once', () => {
  const {s, w, events, step, until, reload} = scene({x:1750, y:480});
  const elite = w.foes.find(z => z.elite && Math.hypot(z.x-w.hero.x, z.y-w.hero.y)<100);
  assert.ok(elite);
  step({skill1:true});
  step({skill2:true});
  assert.ok(elite.chill > 0 && elite.hp > 0 && elite.hp < elite.max);
  w.goTo(elite);
  until(() => !w.foes.includes(elite), 'defeat ' + elite.elite);
  assert.equal(s.rpg.xp, 75);
  assert.equal(s.bag.shards, 4);
  assert.equal(Object.values(s.bag.gear).reduce((n, g) => n + g.copies, 0), 1);
  assert.equal(events.filter(e => e.type === 'drop').length, 1);
  assert.ok(w.loot.length && !s.coins);
  const coins = w.loot.reduce((n, l) => n + l.value, 0);
  until(() => !w.loot.length, 'pick up gold');
  assert.equal(s.coins, coins);
  const resumed = reload();
  assert.ok(!resumed.foes.some(z => z.id === elite.id));
  assert.equal(resumed.loot.length, 0);
});

test('recall clears an active route, shots and wolf, and persists the safe return point', () => {
  const {s, w, events, step, reload} = scene({x:1425, school:2});
  step({skill1:true});
  w.goTo(R.who('scout'));
  step({fire:true});
  assert.ok(!w.safe && w.destination && w.shots.length && w.wolf);
  w.recall();
  assert.ok(events.some(e => e.type === 'warp'));
  assert.deepEqual([s.field.x, s.field.y], [1200, 930]);
  assert.ok(w.safe && !w.destination && !w.shots.length && !w.wolf);
  for (let i=0; i<120; i++) step();
  assert.deepEqual([w.hero.x, w.hero.y], [1200, 930]);
  assert.equal(s.field.kills, 0);
  assert.ok(reload().safe);
});
