'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {course, newRun, advance, count, stars} = require('../gold.js');

function drive(track,steer,fps) {
  const run=newRun();
  const events=[];
  let status;
  for (let frame=0; frame<fps*30; frame++) {
    // Give the player 300 ms to react after each group of coins.
    const row=track.rows.find(r=>r.time>run.time-.3);
    if (steer && row) run.lane=row.lane;
    status=advance(track,run,1/fps,e=>events.push(e));
    if (status!=='running') break;
  }
  return {run,status,events};
}

test('every gold run can earn all coins without taking damage at different frame rates',()=>{
  assert.equal(count,12);
  for (let i=0;i<count;i++) {
    const track=course(i);
    for (const fps of [15,60]) {
      const {run,status,events}=drive(track,true,fps);
      assert.equal(status,'won');
      assert.equal(run.lives,3);
      assert.equal(run.coins,24+i*3);
      assert.equal(stars(track,run),3);
      assert.ok(events.includes('magnet'));
      assert.ok(events.includes('shield'));
    }
    assert.equal(drive(track,false,30).status,'lost');
  }
});

test('magnet pulls coins across lanes while the shield absorbs only one hit',()=>{
  const track=course(0),run=newRun();
  const first=track.rows[6];
  run.next=6;
  run.time=first.time-.01;
  run.lane=first.lane;
  advance(track,run,.02,()=>{});
  assert.ok(run.magnet>run.time);
  run.lane=[0,1,2].find(l=>l!==first.lane && !track.rows[7].hazards.includes(l));
  advance(track,run,track.gap*.5,()=>{});
  assert.equal(run.coins,3);
  run.shield=true;
  for (const i of [10,13]) {
    const hazard=track.rows[i];
    run.time=hazard.time-.01;
    run.next=i;
    run.lane=hazard.hazards[0];
    advance(track,run,.02,()=>{});
    assert.equal(run.lives,i===10?3:2);
    assert.equal(run.shield,false);
  }
});
