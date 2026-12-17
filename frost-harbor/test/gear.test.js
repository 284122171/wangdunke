'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');
const G = require('../gear.js');

function act(s, ...args) {
  const result = G.act(s, ...args);
  assert.ok(result.ok, args.join(' ') + ' — ' + result.msg);
  assert.ok(G.valid(s));
}

function reject(s, ...args) {
  const before = structuredClone(s);
  assert.equal(G.act(s, ...args).ok, false, args.join(' '));
  assert.deepEqual(s, before, 'A failed transaction must leave all balances unchanged');
}

test('synthesis charges resources for raw goods and three lower-tier pieces per refined good', () => {
  const s = H.create(), m = s.bag.mats;
  Object.assign(s.stock, {wood:160, coal:30});
  reject(s, 'synth', 'iron1', -1);
  reject(s, 'synth', 'iron4');
  act(s, 'synth', 'iron1', 5);
  assert.deepEqual([s.stock.wood, s.stock.coal, m.iron1], [0, 0, 15]);
  reject(s, 'synth', 'iron1');
  act(s, 'synth', 'iron2', 5);
  assert.deepEqual([m.iron1, m.iron2], [0, 5]);
  reject(s, 'synth', 'iron3', 5);
  act(s, 'synth', 'iron3');
  assert.deepEqual([m.iron2, m.iron3], [2, 1]);
  reject(s, 'synth', 'iron3');
  reject(s, 'craft', 'rifle');
});

test('crafting consumes the recipe once and equipment can only occupy its own slot', () => {
  const s = H.create();
  reject(s, 'wear', 'rifle');
  reject(s, 'craft', 'constructor');
  act(s, 'craft', 'rifle');
  assert.deepEqual(s.bag.gear.rifle, {copies:1, level:1, stars:1});
  assert.deepEqual([s.bag.mats.iron1, s.bag.mats.hide1], [6, 5]);
  assert.equal(G.stats(s).attack, 0);
  act(s, 'wear', 'rifle');
  assert.equal(G.stats(s).attack, 1);
  reject(s, 'craft', 'cannon');
  act(s, 'synth', 'iron1');
  act(s, 'craft', 'cannon');
  act(s, 'wear', 'cannon');
  assert.equal(s.bag.equipped.weapon, 'cannon');
  assert.equal(G.stats(s).attack, 2);
  assert.equal(G.stats(s).reload, 0);
  act(s, 'wear', 'cannon');
  assert.equal(s.bag.equipped.weapon, '');
  assert.equal(G.stats(s).attack, 0);
});

test('tempering to level ten charges coins and the correct material tiers without overdrafts', () => {
  const s = H.create(), m = s.bag.mats;
  act(s, 'craft', 'jacket');
  reject(s, 'temper', 'jacket'); // No coins
  s.coins = 108;
  Object.assign(m, {hide1:4, hide2:5, hide3:3});
  for (let level = 2; level < 10; level++) act(s, 'temper', 'jacket');
  assert.deepEqual([m.hide1, m.hide2, m.hide3, s.coins], [0, 0, 0, 20]);
  reject(s, 'temper', 'jacket');
  m.hide3 = 1;
  act(s, 'temper', 'jacket');
  assert.equal(s.bag.gear.jacket.level, 10);
  assert.deepEqual([s.coins, m.hide3], [0, 0]);
  assert.equal(G.plan(s, 'temper', 'jacket'), null);
});

test('five stars consume ten spares, preserve the equipped weapon and keep its level', () => {
  const s = H.create(), m = s.bag.mats;
  Object.assign(m, {iron1:45, hide1:11, core1:2, core2:1, core3:1});
  act(s, 'craft', 'rifle');
  act(s, 'wear', 'rifle');
  s.coins = 4;
  act(s, 'temper', 'rifle');
  for (let target = 2; target <= 5; target++) {
    reject(s, 'promote', 'rifle');
    for (let i = 1; i < target; i++) act(s, 'craft', 'rifle');
    act(s, 'promote', 'rifle');
    assert.deepEqual(s.bag.gear.rifle, {copies:1, level:2, stars:target});
  }
  assert.deepEqual([m.iron1, m.hide1, m.core1, m.core2, m.core3], [0, 0, 0, 0, 0]);
  assert.equal(G.stats(s).attack, 3);
  assert.equal(G.stats(s).reload, 6);
  assert.equal(G.plan(s, 'promote', 'rifle'), null);
  assert.deepEqual(H.restore(JSON.stringify(s)), s);
});

test('skills require higher-tier books and escalating gem payments, stopping at level five', () => {
  const s = H.create(), m = s.bag.mats;
  act(s, 'learn', 'mining');
  act(s, 'learn', 'mining');
  reject(s, 'learn', 'mining');
  Object.assign(m, {page2:2, page3:1});
  for (let i = 3; i <= 5; i++) act(s, 'learn', 'mining');
  assert.deepEqual([m.page1, m.page2, m.page3, s.stock.gem], [0, 0, 0, 0]);
  assert.equal(G.stats(s).mining, 5);
  assert.equal(G.plan(s, 'learn', 'mining'), null);
  reject(s, 'learn', 'unknown');
  assert.deepEqual(H.restore(JSON.stringify(s)), s);
});

test('rank and best trial stars grant limited points, respec fully refunds spent points', () => {
  const s = H.create();
  act(s, 'talent', 'logistics');
  assert.equal(H.batch(s, 'mill'), 37);
  reject(s, 'talent', 'assault');
  for (let stage = 0; stage < 4; stage++) H.finishTrial(s, 'mine', stage, 3);
  H.finishTrial(s, 'mine', 0, 3);
  assert.equal(G.free(s), 1);
  assert.ok(H.act(s, 'rank').ok);
  assert.equal(G.free(s), 2);
  act(s, 'respec');
  reject(s, 'respec');
  for (let i = 0; i < 3; i++) act(s, 'talent', 'assault');
  assert.deepEqual([G.stats(s).production, G.stats(s).attack, G.stats(s).reload], [0, 1, 6]);
  act(s, 'respec');
  assert.equal(G.free(s), 3);
  assert.equal(G.stats(s).attack, 0);
});

test('worn bonuses reach actual production, voyage cargo and trial payouts', () => {
  const s = H.create();
  s.level.mill = 5;
  act(s, 'synth', 'hide1');
  for (const item of ['jacket', 'pendant']) {
    act(s, 'craft', item);
    act(s, 'wear', item);
  }
  assert.equal(H.batch(s, 'mill'), 109);
  assert.equal(H.loot(s, 0).gem, 4);
  assert.ok(H.act(s, 'depart', 0).ok);
  for (let i = 0; i < H.routes[0].time; i++) H.tick(s);
  assert.equal(H.act(s, 'return').gain.gem, 4);
  assert.equal(H.finishTrial(s, 'ice', 0, 3).coins, 11);
  assert.equal(H.finishTrial(s, 'gold', 0, 1, 20).coins, 22);
  assert.equal(s.coins, 33);
  act(s, 'wear', 'pendant');
  assert.equal(H.loot(s, 0).gem, 3);
  assert.equal(H.finishTrial(s, 'ice', 0, 3).coins, 9);
});

test('restore migrates pre-inventory saves and rejects impossible inventory states', () => {
  const legacy = H.create();
  delete legacy.bag;
  assert.deepEqual(H.restore(JSON.stringify(legacy)), H.create());
  for (const mutate of [
    b => b.equipped.weapon = 'cannon',
    b => b.equipped.armor = 'rifle',
    b => b.equipped.weapon = 'unknown',
    b => b.gear.rifle.level = 11,
    b => b.gear.rifle.copies = 0,
    b => b.gear.rifle.stars = 6,
    b => b.skills.repair = 6,
    b => b.talents.logistics = 2,
    b => b.mats.core1 = -1,
    b => b.mats.page3 = 1.5
  ]) {
    const s = H.create();
    act(s, 'craft', 'rifle');
    mutate(s.bag);
    assert.equal(H.restore(JSON.stringify(s)), null, String(mutate));
  }
});
