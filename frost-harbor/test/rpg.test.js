'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');
const G = require('../gear.js');
const R = require('../rpg.js');

function visit(s, npc, distance=0) {
  const {x, y} = R.who(npc);
  Object.assign(s.field, {x:x+distance, y});
}

function reload(s) {
  const restored = H.restore(JSON.stringify(s));
  assert.deepEqual(restored, s);
  return restored;
}

function reject(s, ...args) {
  const before = structuredClone(s);
  assert.ok(!R.task(s, ...args), args.join(' '));
  assert.deepEqual(s, before);
}

test('letters require a living courier within 72 units of the correct giver and recipient', () => {
  const s = H.create(), r = s.rpg;
  assert.equal(R.mark(r, 'warden'), '!');
  for (const id of ['0', 'constructor', -1, R.quests.length+1]) reject(s, 'track', id);
  visit(s, 'warden', 73);
  reject(s, 'take', 0, 'warden');
  visit(s, 'warden', 72);
  assert.ok(R.task(s, 'take', 0, 'warden'));
  assert.equal(R.mark(r, 'smith'), '?');
  assert.ok(R.at(r, 'smith').includes(R.quests[0]));
  reject(s, 'take', 0, 'warden');
  reject(s, 'turn', 0, 'warden');
  reject(s, 'turn', 0, 'smith');
  visit(s, 'smith', 73);
  reject(s, 'turn', 0, 'smith');
  visit(s, 'smith', 72);
  s.field.hp = 0;
  reject(s, 'turn', 0, 'smith');
  s.field.hp = 1;
  assert.ok(R.task(s, 'turn', 0, 'smith'));
  assert.equal(R.mark(r, 'smith'), '!');
  assert.deepEqual([s.coins, s.bag.shards, r.xp, s.bag.gear.rifle.copies], [20, 3, 40, 1]);
  reject(reload(s), 'turn', 0, 'smith');
});

test('the story unlocks in order, survives saves at hand-in and pays once per chapter', () => {
  let s = H.create();
  const story = R.quests.filter(q => q.main);
  assert.deepEqual(story.map(q => q.event), ['letter', 'pine', 'kill', 'chest', 'elite', 'boss']);
  for (const q of story) {
    const r = s.rpg, next = story[q.id+1];
    assert.equal(r.track, q.id);
    if (next) {
      assert.equal(R.stage(r, next), 'locked');
      visit(s, next.from);
      reject(s, 'take', next.id, next.from);
      reject(s, 'track', next.id);
    }
    R.record(s, q.event);
    assert.equal(r.count[q.id], 0);
    visit(s, q.from);
    assert.ok(R.task(s, 'take', q.id, q.from));
    visit(s, q.to);
    for (let i=0; i<q.need; i++) {
      assert.equal(R.stage(r, q), 'active');
      reject(s, 'turn', q.id, q.to);
      R.record(s, q.event);
    }
    R.record(s, q.event);
    assert.equal(r.count[q.id], q.need);
    assert.equal(R.stage(r, q), 'turn');
    s = reload(s);
    assert.ok(R.task(s, 'turn', q.id, q.to));
    assert.equal(R.stage(s.rpg, q), 'done');
    reject(s, 'turn', q.id, q.to);
    reject(s, 'track', q.id);
  }
  assert.equal(reload(s).rpg.track, R.quests.length);
  assert.deepEqual([s.coins, s.bag.shards, s.rpg.level, s.rpg.xp], [270, 27, 5, 100]);
  for (const id of ['rifle', 'jacket', 'scope', 'plate']) assert.equal(s.bag.gear[id].copies, 1);
});

test('optional missions progress independently and return tracking to the unfinished story', () => {
  const s = H.create(), r = s.rpg;
  const side = R.quests.filter(q => !q.main && q.event !== 'duel');
  for (const q of side) {
    visit(s, q.from);
    assert.ok(R.task(s, 'take', q.id, q.from));
  }
  assert.ok(R.task(s, 'track', R.quests.length));
  for (const q of side) {
    assert.equal(r.count[q.id], 0);
    assert.ok(R.task(s, 'track', q.id));
    for (let i=0; i<q.need; i++) R.record(s, q.event);
    visit(s, q.to);
    assert.ok(R.task(s, 'turn', q.id, q.to));
    assert.equal(r.track, 0);
    reject(s, 'take', q.id, q.from);
  }
  assert.equal(reload(s).rpg.potions, 6);
  assert.equal(s.bag.gear.pendant.copies, 1);
  assert.equal(R.stage(r, R.quests[0]), 'offer');
});

test('only level-ups refill health and mana, carrying excess XP across levels up to level 50', () => {
  const s = H.create(), r = s.rpg;
  G.grant(s, 'jacket');
  assert.ok(G.act(s, 'wear', 'jacket').ok);
  s.rank = 2;
  s.field.hp = 12;
  r.mana = 17;
  assert.equal(R.xp(s, 99), false);
  assert.deepEqual([s.field.hp, r.mana], [12, 17]);
  assert.equal(R.xp(s, 1+130+12), true);
  assert.deepEqual([r.level, r.xp, s.field.hp, r.mana], [3, 12, 119, 100]);
  assert.equal(R.xp(s, 100000), true);
  assert.deepEqual([r.level, r.xp, s.field.hp], [50, 0, R.maxHP(s)]);
  r.mana = 11;
  assert.equal(R.xp(s, 100), false);
  assert.deepEqual([r.level, r.xp, r.mana], [50, 0, 11]);
  reload(s);
});

test('only AI wins advance the arena mission, with tier rewards, streaks, losses and draws', () => {
  const s = H.create(), r = s.rpg;
  const q = R.quests.find(q => q.event === 'duel');
  visit(s, q.from);
  assert.ok(R.task(s, 'take', q.id, q.from));
  const before = structuredClone(s);
  R.duel(s, {mode:'local', tier:1, winner:1});
  R.duel(s, {mode:'ai', tier:4, winner:1});
  assert.deepEqual(s, before);
  const fight = (tier, winner) => R.duel(s, {mode:'ai', tier, winner});
  fight(1, 2);
  assert.equal(r.count[q.id], 0);
  fight(1, 1);
  fight(2, 1);
  assert.deepEqual([r.wins, r.streak, r.best], [2, 2, 2]);
  const streak = structuredClone(s);
  fight(2, null);
  R.duel(s, {mode:'local', tier:1, winner:2});
  assert.deepEqual(s, streak);
  fight(2, 0);
  assert.deepEqual([r.streak, r.losses], [0, 1]);
  fight(3, 1);
  fight(3, 2);
  assert.deepEqual([r.wins, r.losses, r.streak, r.best], [3, 2, 0, 2]);
  assert.deepEqual([s.coins, s.medals, r.level, r.xp], [120, 3, 3, 10]);
  assert.equal(r.count[q.id], 1);
  assert.ok(R.task(reload(s), 'turn', q.id, q.to));
});

test('restore migrates pre-RPG saves and refuses invalid progression, objectives and arena records', () => {
  const s = H.create(), legacy = structuredClone(s);
  delete legacy.rpg;
  assert.deepEqual(H.restore(JSON.stringify(legacy)), s);
  for (const mutate of [
    r => r.level = 0,
    r => r.level = 51,
    r => r.xp = R.xpGoal(r),
    r => { r.level=50; r.xp=1; },
    r => r.school = R.schools.length,
    r => r.mana = 101,
    r => r.potions = -1,
    r => r.practice.pop(),
    r => r.count[1] = 1,
    r => r.state[1] = 1,
    r => r.state[0] = 3,
    r => r.state[0] = 2, // Still tracking a completed chapter
    r => { r.state[0]=2; r.state[1]=2; r.track=2; }, // No pine trees recorded
    r => { r.state[0]=1; r.count[0]=1; },
    r => r.track = 1,
    r => r.track = R.quests.length+1,
    r => r.wins = 1,
    r => r.best = 1,
    r => r.streak = 1
  ]) {
    const bad = structuredClone(s);
    mutate(bad.rpg);
    assert.equal(H.restore(JSON.stringify(bad)), null, String(mutate));
  }
});
