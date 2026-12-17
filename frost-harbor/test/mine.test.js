'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const mine = require('../mine.js');

const board = () => Array.from({length:36}, (_, i) => (Math.floor(i / 6) + i % 6) % 6);

test('mining adds turns on each new board without moving the star thresholds', () => {
  for (let stage = 0; stage < 12; stage++) {
    const base = mine.create(stage);
    for (let mining = 0; mining <= 5; mining++) {
      const run = mine.create(stage, {mining});
      assert.equal(run.moves, base.moves + mining);
      assert.equal(run.gold, base.gold);
      assert.equal(run.silver, base.silver);
      for (let used = 0; used <= base.moves; used++) {
        assert.ok(mine.stars({...run, moves:run.moves-used}) >= mine.stars({...base, moves:base.moves-used}));
      }
    }
  }
  assert.equal(mine.create(0, {mining:5}).moves, 17);
  assert.equal(mine.create(0, {mining:-2}).moves, 12);
  assert.equal(mine.create(0, {mining:99}).moves, 17);
});

test('runs respect row boundaries, four clears a line and five clears one type', () => {
  const b = board();
  b[4] = b[5] = b[6] = 4;
  assert.equal(mine.matches(b).hit.size, 0);
  const four = board().fill(0, 0, 4);
  assert.deepEqual(mine.matches(four).hit, new Set([0, 1, 2, 3, 4, 5]));
  const five = board().fill(0, 0, 5);
  const {hit} = mine.matches(five);
  assert.equal(hit.size, 10);
  for (let i = 0; i < 36; i++) assert.equal(hit.has(i), five[i] === 0);
});

test('crossing matches collect once, break ice on site and drop the column above', () => {
  const b = board();
  b[16] = b[26] = 3; // End both runs at exactly three.
  for (const i of [8, 13, 14, 15, 20]) b[i] = 0;
  const state = {board:b, ice:new Set([8, 26]), left:{ice:2, gem:8}, colors:6};
  const {hit} = mine.matches(b);
  assert.deepEqual(hit, new Set([8, 13, 14, 15, 20]));
  const drop = mine.clear(state, hit);
  assert.deepEqual(state.left, {ice:1, gem:3});
  assert.deepEqual(state.ice, new Set([26]));
  assert.equal(drop[20], 3);
  assert.equal(b[20], 2);
});

test('all twelve stages have playable boards and a winning path using the actual hints', t => {
  let seed = 12345;
  t.mock.method(Math, 'random', () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2**32;
  });
  for (let stage = 0; stage < 12; stage++) {
    let won = false;
    for (let attempt = 0; attempt < 16 && !won; attempt++) {
      const s = mine.create(stage);
      assert.equal(mine.matches(s.board).hit.size, 0);
      assert.ok(mine.hint(s));
      while (s.moves && !mine.complete(s)) {
        if (!mine.hint(s)) mine.shuffle(s);
        const before = s.board.slice();
        const pair = mine.hint(s);
        assert.deepEqual(s.board, before);
        mine.swap(s.board, ...pair);
        s.moves--;
        let {hit} = mine.matches(s.board);
        assert.ok(hit.size >= 3);
        while (hit.size) {
          mine.clear(s, hit);
          hit = mine.matches(s.board).hit;
        }
      }
      won = mine.complete(s);
      if (won) assert.ok([1, 2, 3].includes(mine.stars(s)));
    }
    assert.ok(won, 'stage ' + (stage + 1));
  }
});
