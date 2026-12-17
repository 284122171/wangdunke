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

test('engraving spends shards and coins atomically, stops at tier three and preserves the item', () => {
  const s = H.create(), b = s.bag;
  assert.equal(b.shards, 0);
  b.shards = 21;
  reject(s, 'engrave', 'rifle', 1);
  act(s, 'craft', 'rifle');
  act(s, 'wear', 'rifle');
  for (const n of [undefined, -1, 0, 4, 1.5, '1', NaN]) reject(s, 'engrave', 'rifle', n);
  act(s, 'engrave', 'rifle', 1);
  assert.deepEqual([b.shards, s.coins, G.stats(s).attack], [18, 0, 2]);
  reject(s, 'engrave', 'rifle', 1);
  s.coins = 35;
  act(s, 'engrave', 'rifle', 1);
  assert.deepEqual([b.shards, s.coins, G.stats(s).attack], [12, 25, 3]);
  b.shards--;
  reject(s, 'engrave', 'rifle', 1);
  b.shards++;
  act(s, 'engrave', 'rifle', 1);
  assert.deepEqual([b.shards, s.coins, G.stats(s).attack], [0, 0, 4]);
  assert.equal(G.plan(s, 'engrave', 'rifle', 1), null);
  assert.deepEqual(b.gear.rifle, {copies:1, level:1, stars:1});
  assert.deepEqual(H.restore(JSON.stringify(s)), s);
});

test('switching and removal preserve paid tiers, only worn sockets affect combat and production', () => {
  const s = H.create(), b = s.bag;
  b.shards = 15;
  s.coins = 10;
  for (const id of ['rifle', 'jacket']) G.grant(s, id);
  act(s, 'engrave', 'rifle', 2);
  assert.equal(G.stats(s).hp, 0);
  act(s, 'wear', 'rifle');
  assert.deepEqual([G.stats(s).hp, G.stats(s).armor], [5, 0]);
  act(s, 'engrave', 'rifle', 2);
  assert.deepEqual([G.stats(s).hp, G.stats(s).armor], [10, 1]);
  act(s, 'engrave', 'rifle', 3);
  assert.deepEqual([G.stats(s).hp, G.stats(s).armor, G.stats(s).reload], [0, 0, 4]);
  assert.equal(H.batch(s, 'mill'), 37);
  act(s, 'engrave', 'jacket', 3);
  act(s, 'wear', 'jacket');
  assert.deepEqual([G.stats(s).reload, G.stats(s).production, H.batch(s, 'mill')], [7, 9, 39]);
  reject(s, 'engrave', 'rifle', 1);
  act(s, 'engrave', 'rifle', 2);
  assert.deepEqual([G.stats(s).armor, G.stats(s).reload], [1, 4]);
  act(s, 'engrave', 'rifle', 0);
  assert.equal(G.stats(s).armor, 0);
  assert.deepEqual(b.runes.rifle, {active:0, levels:[0, 2, 1]});
  const saved = H.restore(JSON.stringify(s));
  act(saved, 'engrave', 'rifle', 2);
  assert.deepEqual([saved.bag.shards, saved.coins, G.stats(saved).armor], [0, 0, 1]);
  act(saved, 'wear', 'rifle');
  assert.equal(G.stats(saved).armor, 0);
});

test('old inventories gain empty sockets and restore rejects impossible rune states', () => {
  const s = H.create();
  act(s, 'craft', 'rifle');
  act(s, 'wear', 'rifle');
  const legacy = structuredClone(s);
  delete legacy.bag.runes;
  delete legacy.bag.shards;
  assert.deepEqual(H.restore(JSON.stringify(legacy)), s);
  for (const mutate of [
    b => delete b.shards,
    b => delete b.runes,
    b => b.shards = -1,
    b => b.shards = 2.5,
    b => b.runes.rifle.active = 1,
    b => b.runes.rifle.active = 4,
    b => b.runes.rifle.levels[0] = 4,
    b => b.runes.rifle.levels.pop(),
    b => b.runes.cannon.levels[1] = 1,
    b => b.runes.rifle = null
  ]) {
    const bad = structuredClone(s);
    mutate(bad.bag);
    assert.equal(G.valid(bad), false, String(mutate));
    assert.equal(H.restore(JSON.stringify(bad)), null, String(mutate));
  }
});

test('regional gear comes only from its map and upgrades without spending dungeon pity', () => {
  const items = [
    ['thorn', '苍翠林海', 'weapon', 'rifle'], ['copper', '赤铜矿渊', 'armor', 'plate'],
    ['bone', '白骨遗城', 'charm', 'scope'], ['ember', '熔火裂谷', 'weapon', 'cannon'],
    ['tide', '沉船海湾', 'armor', 'jacket'], ['star', '星辉神殿', 'charm', 'pendant']
  ];
  assert.deepEqual(G.mapItems, items.map(([id]) => id));
  const s = H.create(), b = s.bag;
  const pity = {aurora:3, aegis:2, polaris:1};
  Object.assign(b.pity, pity);
  for (const key of Object.keys(b.mats)) b.mats[key] = 200;
  s.coins = 1000;
  b.shards = 18;
  for (const [i, [id, source, slot, common]] of items.entries()) {
    const item = G.items[id];
    assert.deepEqual([item.map, item.source, item.slot], [i+1, source, slot]);
    assert.ok(!G.rankGifts.includes(id) && !Object.values(G.lootTable).includes(id));
    reject(s, 'craft', id);
    reject(s, 'wear', id);
    G.grant(s, id);
    act(s, 'wear', id);
    reject(s, 'promote', id);
    act(s, 'engrave', id, 1);
    for (let level=2; level<=10; level++) act(s, 'temper', id);
    for (let stars=2; stars<=5; stars++) {
      for (let copy=1; copy<stars; copy++) G.grant(s, id);
      act(s, 'promote', id);
    }
    assert.deepEqual(b.gear[id], {copies:1, level:10, stars:5});
    assert.equal(b.equipped[slot], id);
    const base = G.itemStats(id, 10, 5);
    for (const [stat, value] of Object.entries(G.itemStats(common, 10, 5))) {
      assert.ok(base[stat] >= value, id+' '+stat);
    }
    const attack = G.stats(s).attack;
    act(s, 'wear', id);
    assert.equal(attack-G.stats(s).attack, (base.attack||0)+1);
    reject(s, 'craft', id);
    assert.deepEqual(b.pity, pity);
  }
  assert.deepEqual(H.restore(JSON.stringify(s)), s);
});

test('pre-map saves with and without runes migrate without resetting equipment or learned tiers', () => {
  const s = H.create();
  act(s, 'craft', 'rifle');
  act(s, 'wear', 'rifle');
  G.dungeonDrop(s, 'guard', false);
  for (const engraved of [false, true]) {
    if (engraved) {
      s.bag.shards = 7;
      act(s, 'engrave', 'rifle', 2);
    }
    const old = structuredClone(s);
    for (const id of G.mapItems) {
      delete old.bag.gear[id];
      delete old.bag.runes[id];
    }
    if (!engraved) {
      delete old.bag.runes;
      delete old.bag.shards;
    }
    assert.deepEqual(H.restore(JSON.stringify(old)), s);
  }
  delete s.bag.gear.star;
  delete s.bag.runes.star;
  assert.equal(H.restore(JSON.stringify(s)), null);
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
