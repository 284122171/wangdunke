'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {chart, dailyChart, sail, solve, count} = require('../ice.js');

test('each chart has an achievable three-star course', () => {
  const lengths = [2,3,4,4,5,6,7,8,9,10,12,14];
  assert.equal(count, lengths.length);
  lengths.forEach((optimal,index) => {
    const b = chart(index);
    const route = solve(b);
    assert.equal(route.length, optimal);
    const end = route.reduce((state,dir) => sail(b,state,dir), b.origin);
    assert.deepEqual(end, {pos:b.light, missing:0});
  });
});

test('any legal detour still has a route to shore', () => {
  const campaign = Array.from({length:count},(_,i)=>chart(i));
  const weekly = Array.from({length:7},(_,i)=>dailyChart(i+1));
  for (const b of [...campaign,...weekly]) {
    const seen = new Set(), queue = [b.origin];
    for (const state of queue) {
      const key = state.pos + ':' + state.missing;
      if (seen.has(key) || (state.pos===b.light && !state.missing)) continue;
      seen.add(key);
      assert.ok(solve(b,state), 'no way back on chart '+b.cells+' from '+key);
      for (let d=0; d<4; d++) {
        const next = sail(b,state,d);
        if (next) queue.push(next);
      }
    }
  }
});

test('daily routes repeat within a day, vary across days and can be finished', () => {
  const seen = new Set();
  for (const day of [...Array.from({length:365},(_,i)=>i+1),4096,10001]) {
    const b = dailyChart(day);
    assert.equal(dailyChart(day).cells,b.cells);
    assert.ok(!seen.has(b.cells));
    seen.add(b.cells);
    const path = solve(b);
    assert.ok(path.length>=3 && path.length<=15);
    assert.deepEqual(path.reduce((s,d)=>sail(b,s,d),b.origin),{pos:b.light,missing:0});
  }
});

test('collisions stop the ship and crossing a buoy activates it mid-slide', () => {
  const b = chart(3);
  assert.equal(sail(b,b.origin,3), null);
  const stop = sail(b,b.origin,1);
  assert.deepEqual(stop, {pos:b.buoys[0], missing:0});
  const openWater = {...b, cells:b.cells.replace('#','.')};
  assert.deepEqual(sail(openWater,b.origin,1), {pos:2, missing:0});
});
