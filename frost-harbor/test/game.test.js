'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');

function act(s, ...args) {
  const result = H.act(s, ...args);
  assert.ok(result.ok, args.join(' ') + ' — ' + result.msg);
  return result.gain;
}

function reject(s, ...args) {
  const before = structuredClone(s);
  assert.equal(H.act(s, ...args).ok, false, args.join(' '));
  assert.deepEqual(s, before, 'A rejected action must not change the save');
}

function advance(s, seconds) {
  const events = [];
  for (let i = 0; i < seconds; i++) events.push(...H.tick(s));
  return events.map(e => e.sound);
}

test('a new settlement can finish every goal by dawn on day four', () => {
  const s = H.create();
  const claim = () => act(s, 'claim');
  act(s, 'collect', 'mill');
  claim();
  act(s, 'upgrade', 'tower');
  claim();
  act(s, 'fuel');
  claim();
  act(s, 'depart', 0);
  advance(s, s.trip.left);
  act(s, 'return');
  claim();
  act(s, 'upgrade', 'lodge');
  claim();
  act(s, 'crew', 'mill', 1);
  act(s, 'crew', 'mill', 1);
  act(s, 'collect', 'mill');
  act(s, 'construct', 'sled');
  claim();

  advance(s, 40 - s.ticks); // Two automatic collections
  assert.deepEqual(s.bin, {mill: 0, kiln: 0, garden: 0});
  act(s, 'upgrade', 'tower');
  claim();
  act(s, 'construct', 'buoy');
  act(s, 'depart', 2);
  assert.equal(s.trip.total, H.routes[2].time / 2);
  const events = advance(s, s.trip.left);
  act(s, 'return');
  claim();
  act(s, 'construct', 'stove');
  reject(s, 'construct', 'sled'); // There are enough resources for a second one.
  reject(s, 'claim');

  events.push(...advance(s, 3 * H.DAY - s.ticks));
  assert.equal(events.filter(x => x === 'warning').length, 3);
  assert.equal(events.at(-1), 'win');
  assert.ok(s.fires > 1, 'Stove automatically refueled the tower');
  assert.equal(s.day, 4);
  assert.equal(s.victory, true);
  claim();
  assert.equal(s.goal, H.goals.length);
  reject(s, 'claim');
  assert.deepEqual(H.restore(JSON.stringify(s)), s);
});

test('time waits for the first action, workers increase yield and storage is bounded', () => {
  const s = H.create();
  advance(s, H.DAY);
  assert.deepEqual(s, H.create());
  act(s, 'collect', 'mill');
  reject(s, 'collect', 'mill');
  act(s, 'crew', 'mill', 1);
  act(s, 'crew', 'mill', 1);
  assert.equal(H.idle(s), 0);
  reject(s, 'crew', 'kiln', 1);
  act(s, 'crew', 'kiln', -1);
  reject(s, 'crew', 'kiln', -1);
  act(s, 'crew', 'mill', 1);
  assert.equal(s.crew.mill, 5);
  advance(s, 9);
  assert.equal(s.bin.mill, 0);
  advance(s, 1);
  assert.equal(s.bin.mill, 72);
  advance(s, 25);
  assert.equal(s.bin.mill, H.capacity(s, 'mill'));
});

test('locked routes, double dispatch and duplicate loot are rejected across a reload', () => {
  const s = H.create();
  reject(s, 'depart', 1);
  act(s, 'gift');
  act(s, 'depart', 0);
  reject(s, 'depart', 0);
  advance(s, 7);
  act(s, 'construct', 'buoy'); // Only future departures should be faster.
  const loaded = H.restore(JSON.stringify(s));
  assert.deepEqual(loaded, s);
  assert.equal(loaded.trip.left, 9);
  advance(loaded, loaded.trip.left - 1);
  reject(loaded, 'return');
  assert.deepEqual(advance(loaded, 1), ['horn']);
  assert.deepEqual(act(loaded, 'return'), H.routes[0].loot);
  reject(loaded, 'return');
  assert.deepEqual(loaded.stock, {wood: 40, food: 38, coal: 44, gem: 9});
  act(loaded, 'depart', 0);
  assert.equal(loaded.trip.left, 8);
});

test('insufficient funds and repeated purchases or gifts never debit or credit twice', () => {
  const s = H.create();
  reject(s, 'upgrade', 'tower');
  act(s, 'gift');
  reject(s, 'gift');
  act(s, 'collect', 'mill');
  act(s, 'construct', 'sled');
  reject(s, 'trade', 0);
  act(s, 'trade', 2);
  assert.deepEqual(s.stock, {wood: 24, food: 44, coal: 19, gem: 18});
  act(s, 'fuel');
  assert.equal(s.heat, 100);
  reject(s, 'fuel');
  advance(s, H.DAY);
  act(s, 'gift');
  assert.equal(s.gift, 2);
});

test('a blocked night still produces supplies and charges rations only once after recovery', () => {
  const s = H.create();
  Object.assign(s, {started: true, ticks: 2 * H.DAY - 1, elapsed: H.DAY - 1, day: 2, heat: 0});
  Object.assign(s.stock, {wood: 72, coal: 0, food: 0});
  assert.deepEqual(advance(s, 1), ['warning']);
  assert.equal(H.blockers(s).length, 3);
  assert.equal(H.period(s, 'kiln'), 24);
  assert.deepEqual(advance(s, 48), []);
  assert.equal(s.day, 2);
  assert.equal(s.elapsed, H.DAY);
  act(s, 'collect', 'kiln');
  act(s, 'collect', 'garden');
  act(s, 'upgrade', 'tower');
  act(s, 'fuel');
  const food = s.stock.food;
  advance(s, 2);
  assert.equal(s.day, 3);
  assert.equal(s.elapsed, 1);
  assert.equal(s.stock.food, food - 18);
  assert.equal(s.stock.gem, 20);
});

test('invalid saves are rejected before resuming the simulation', () => {
  for (const raw of ['broken', 'null', '{}']) assert.equal(H.restore(raw), null);
  for (const change of [
    {v: 99}, {heat: 101}, {elapsed: H.DAY + 1}, {goal: H.goals.length + 1},
    {stock: {...H.create().stock, coal: -1}},
    {bin: {...H.create().bin, mill: 145}}, {level: {...H.create().level, tower: H.MAX_LEVEL + 1}},
    {crew: {mill: 6, kiln: 0, garden: 0}}, {crew: {mill: 4, kiln: 2, garden: 1}},
    {trip: {id: 0, total: 0, left: 0}}, {trip: {id: 0, total: 55, left: 2}},
    {trip: {id: 0, total: 16, left: 17}}, {trip: {id: 3, total: 16, left: 1}}
  ]) {
    const raw = JSON.stringify({...H.create(), ...change});
    assert.equal(H.restore(raw), null, JSON.stringify(change));
  }
});

test('trial records, supplies, coins and rank survive reload with no duplicate first-clear medals', () => {
  const s=H.create(), before=structuredClone(s);
  for (const args of [['gold',1,3,22],['ice',0,0],['mine',-1,2],['guard',0,4],['miss',0,2]]) {
    assert.equal(H.finishTrial(s,...args),null);
  }
  assert.deepEqual(s,before);
  assert.equal(H.finishTrial(s,'gold',0,1,12).coins,12);
  assert.equal(s.medals,2);
  reject(s,'shop',0);
  const upgrade=H.finishTrial(s,'gold',0,3,24);
  assert.equal(upgrade.medals,2);
  assert.equal(H.finishTrial(s,'gold',0,2,18).medals,0);
  assert.equal(s.coins,54);
  assert.equal(H.starCount(s),3);
  const wood=s.stock.wood;
  act(s,'shop',0);
  assert.equal(s.stock.wood,wood+72);
  assert.equal(s.coins,39);
  act(s,'rank');
  assert.equal(s.medals,2);
  reject(s,'rank');
  for(const mode in H.trialNames)for(let i=0;i<H.stages;i++)H.finishTrial(s,mode,i,3);
  assert.equal(H.starCount(s),180);
  act(s,'award',9);
  reject(s,'award',9);
  while(s.rank<8)act(s,'rank');
  reject(s,'rank');
  assert.deepEqual(H.restore(JSON.stringify(s)),s);
});

test('only one daily payout per simulation day and each endless wave is a checkpoint',()=>{
  let s=H.create();
  assert.equal(H.finishChallenge(s,'daily',2,3),null);
  assert.equal(H.finishChallenge(s,'daily',1,3).coins,30);
  assert.equal(H.finishChallenge(s,'daily',1,3),null);
  for(let wave=1;wave<=100;wave++){
    assert.equal(H.finishChallenge(s,'endless',wave+1),null);
    assert.equal(H.finishChallenge(s,'endless',wave).medals,wave%3===0?1:0);
    s=H.restore(JSON.stringify(s));
    const before=structuredClone(s);
    assert.equal(H.finishChallenge(s,'endless',wave),null);
    assert.deepEqual(s,before);
  }
  assert.equal(s.journey.wave,100);
  assert.equal(s.medals,34);
  advance(s,H.DAY);
  assert.equal(s.day,2);
  assert.equal(H.finishChallenge(s,'daily',1,3),null);
  assert.equal(H.finishChallenge(s,'daily',2,2).coins,25);
  const legacy=H.create();
  delete legacy.journey;
  assert.deepEqual(H.restore(JSON.stringify(legacy)),H.create());
});

test('season rewards pay once, deliveries extend the network and climate changes recur',()=>{
  let s=H.create();
  assert.equal(H.season(s),null);
  reject(s,'deliver',0);
  s.day=4;
  s.level.tower=5;
  s.built.stove=true;
  s.built.sled=true;
  Object.assign(s.stock,{food:50000,coal:50000,wood:50000,gem:1000});
  assert.equal(H.batch(s,'garden'),27);
  assert.equal(H.ration(s),36);
  assert.equal(H.season(s).focus,'zombie');
  for(let i=0;i<3;i++){
    act(s,'deliver',i);
    reject(s,'deliver',i);
  }
  assert.equal(s.coins,3*15+25);
  assert.equal(H.loot(s,0).gem,4);
  for(let i=0;i<3;i++){
    act(s,'depart',0);
    advance(s,s.trip.left);
    act(s,'return');
  }
  assert.equal(H.finishTrial(s,'zombie',0,3).bonus,'');
  assert.ok(H.finishChallenge(s,'endless',1).bonus);
  assert.equal(s.medals,4+3);
  assert.equal(s.coins,3*15+3*25+9+12);
  assert.equal(H.finishChallenge(s,'endless',2).bonus,'');
  assert.equal(s.medals,7);
  assert.equal(s.coins,3*15+3*25+9+24);
  advance(s,7*H.DAY-s.elapsed);
  assert.equal(s.day,11);
  assert.equal(H.minHeat(s),30);
  assert.equal(H.season(s).focus,'gold');
  assert.deepEqual(s.journey.week,{cargo:0,trips:0,clears:0});
  assert.equal(H.beacons(s),1);
  for(let week=3;week<=54;week++){
    advance(s,7*H.DAY);
    s=H.restore(JSON.stringify(s));
    assert.equal(H.season(s).week,week);
    if(week===3)assert.equal(H.loot(s,0).gem,16);
    if(week===4)assert.equal(H.minHeat(s),25);
  }
  assert.equal(s.day,375);
  assert.equal(s.journey.wave,2);
});
