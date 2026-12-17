'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {initial, move, choices, play, stars, encounters} = require('../guard.js');

test('gear alters both attack previews and applied damage, including vulnerable and piercing turns', () => {
  const stats={attack:6, armor:4, hp:45};
  const s=initial(0,1,stats);
  assert.equal(s.max,93);
  assert.equal(s.hp,s.max);
  assert.equal(choices(s)[0].power,16);
  assert.equal(play(s,0).enemy,22);
  assert.equal(play({...s,charge:3},2).enemy,8);
  assert.equal(move(s).hit,2);
  assert.equal(play(s,0).hp,91);
  assert.equal(play(s,1).hp,s.hp);
  const exposed=initial(1,1,stats);
  assert.equal(choices(exposed)[0].power,32);
  assert.equal(play(exposed,0).hp,exposed.hp);
  const piercing=initial(3,1,stats);
  assert.equal(play(piercing,1).hp,piercing.max-2);
  assert.deepEqual(initial(0,1,{grenade:4,other:99}),initial(0));
});

test('repair mastery improves counter and healing without restoring blocked attacks or extra kits', () => {
  const s=initial(0,1,{repair:5,hp:45});
  assert.equal(play(s,1).enemy,s.enemy-9);
  const piercing=initial(3,1,{repair:5});
  assert.equal(play(piercing,1).enemy,piercing.enemy);
  const damaged={...s,hp:20};
  assert.equal(play(damaged,3).hp,20+44-6);
  assert.equal(play({...s,hp:70},3).hp,s.max-6);
  assert.equal(play(damaged,3).kit,false);
});

test('every encounter can earn three stars without upgrading the captain', () => {
  assert.equal(encounters.length, 12);
  for (let i=0; i<encounters.length; i++) {
    const start = initial(i);
    let states = [start], best = 0;
    for (let turn=0; turn<start.target && best<3; turn++) {
      // At a fixed turn, keep the best durability for each enemy/charge/kit combination.
      const reachable = new Map();
      for (const s of states) {
        for (let a=0; a<4; a++) {
          const n = play(s,a);
          if (n===s || n.hp===0) continue;
          if (!n.enemy) {
            best = Math.max(best, stars(n));
            continue;
          }
          const key=[n.enemy,n.charge,n.kit].join('/');
          if (!reachable.has(key) || reachable.get(key).hp<n.hp) reachable.set(key,n);
        }
      }
      states = [...reachable.values()];
    }
    assert.equal(best,3,start.name);
  }
});

test('block and repair respect intent, energy limits and once-per-fight use', () => {
  const s=initial(0);
  assert.equal(play(s,2),s);
  assert.equal(play(s,3),s);
  const shield=play(s,1);
  assert.equal(shield.enemy,s.enemy-4);
  assert.equal(shield.hp,s.hp);
  const piercing=initial(3);
  assert.equal(play(piercing,1).enemy,piercing.enemy);
  assert.equal(play(piercing,1).hp,piercing.hp-6);
  const repaired=play(play(s,0),3);
  assert.equal(play(repaired,3),repaired);
  const charged=play(repaired,1);
  assert.equal(charged.charge,3);
  const fired=play(charged,2);
  assert.equal(fired.charge,0);
  assert.equal(fired.enemy,0);
  assert.equal(play(fired,0),fired);
});

test('a lost convoy cannot attack again, and captain training affects the next attempt', () => {
  let s=initial(11);
  for(let i=0;i<10;i++) s=play(s,0);
  assert.equal(s.hp,0);
  assert.equal(play(s,3),s);
  assert.equal(stars(s),0);
  const low=initial(0), high=initial(0,8);
  assert.equal(high.max-low.max,28);
  assert.equal(choices(high)[0].power-choices(low)[0].power,7);
  assert.equal(choices(high)[2].power-choices(low)[2].power,14);
});
