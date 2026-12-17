'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');
const G = require('../gear.js');

const rewards = {zombie:'aurora',guard:'aurora',mine:'aegis',gold:'aegis',ice:'polaris'};

function reload(s) {
  const restored=H.restore(JSON.stringify(s));
  assert.deepEqual(restored,s);
  return restored;
}

function noPayout(s,attempt) {
  const before=structuredClone(s);
  const result=attempt();
  assert.ok(result===null || result.ok===false);
  assert.deepEqual(s,before);
}

test('each rank awards exactly one item without replacing or downgrading equipped gear', () => {
  const s=H.create();
  noPayout(s,()=>H.act(s,'rank'));
  s.medals=100;
  s.coins=4;
  const gifts=['rifle','jacket','scope','cannon','plate','pendant','rifle'];
  for (const [i,id] of gifts.entries()) {
    const before=structuredClone(s.bag);
    const result=H.act(s,'rank');
    assert.ok(result.ok);
    assert.equal(s.rank,i+2);
    assert.equal(result.equipment,id);
    const item=before.gear[id];
    if (!item.copies) item.level=item.stars=1;
    item.copies++;
    assert.deepEqual(s.bag,before);
    if (s.rank===2) {
      assert.ok(G.act(s,'wear','rifle').ok);
      assert.ok(G.act(s,'temper','rifle').ok);
    }
  }
  noPayout(s,()=>H.act(s,'rank'));
  assert.deepEqual(reload(s).bag.gear.rifle,{copies:2,level:2,stars:1});
});

test('only first clears at 3, 6, 9 and 12 give the milestone guarantee', () => {
  for (const [mode,id] of Object.entries(rewards)) {
    const s=H.create();
    for (let stage=0;stage<12;stage++) {
      const result=H.finishTrial(s,mode,stage,1,24);
      assert.equal(result.equipment,stage%3===2?id:'',mode+' stage '+(stage+1));
      assert.equal(s.bag.gear[id].copies,Math.floor((stage+1)/3));
      assert.equal(s.bag.pity[id],(stage+1)%3);
    }
    assert.equal(H.finishTrial(s,mode,11,3,24).equipment,'');
    assert.equal(s.bag.gear[id].copies,4);
    assert.equal(s.bag.pity[id],1);
    assert.deepEqual(s.bag.equipped,H.create().bag.equipped);
  }
});

test('pity is independent by item and shared across its modes, even across a reload', () => {
  let s=H.create();
  for (const mode of ['zombie','mine','guard','gold','ice','gold','ice'])
    assert.equal(H.finishTrial(s,mode,0,3,20).equipment,'');
  assert.equal(H.finishChallenge(s,'endless',1).equipment,'');
  assert.equal(H.finishChallenge(s,'daily',1,3).equipment,'');
  assert.deepEqual(s.bag.pity,{aurora:3,aegis:3,polaris:3});
  s=reload(s);
  noPayout(s,()=>H.finishTrial(s,'mine',2,3));
  noPayout(s,()=>H.finishTrial(s,'ice',0,0));
  noPayout(s,()=>H.finishChallenge(s,'endless',1));
  noPayout(s,()=>H.finishChallenge(s,'daily',1,3));
  assert.equal(H.finishTrial(s,'mine',0,1).equipment,'aegis');
  assert.deepEqual(s.bag.pity,{aurora:3,aegis:0,polaris:3});
  assert.equal(H.finishChallenge(s,'endless',2).equipment,'aurora');
  assert.equal(H.finishTrial(s,'ice',0,1).equipment,'polaris');
  assert.deepEqual(s.bag.pity,{aurora:0,aegis:0,polaris:0});
  // A boss wave drops even immediately after pity paid out.
  for (let wave=3;wave<=6;wave++) {
    assert.equal(H.finishChallenge(s,'endless',wave).equipment,wave%3===0?'aurora':'');
    noPayout(s,()=>H.finishChallenge(s,'endless',wave));
  }
  assert.equal(reload(s).bag.gear.aurora.copies,3);
});

test('an older inventory gains empty exclusive slots without losing crafted gear', () => {
  const s=H.create();
  assert.ok(G.act(s,'craft','rifle').ok);
  assert.ok(G.act(s,'wear','rifle').ok);
  const legacy=structuredClone(s);
  for (const id of ['aurora','aegis','polaris']) delete legacy.bag.gear[id];
  delete legacy.bag.pity;
  assert.deepEqual(H.restore(JSON.stringify(legacy)),s);
});

test('only a valid first daily settlement advances loot, even after saving', () => {
  let s=H.create();
  for (let day=1;day<=4;day++) {
    s.day=day;
    noPayout(s,()=>H.finishChallenge(s,'daily',day-1,2));
    noPayout(s,()=>H.finishChallenge(s,'daily',day+1,3));
    noPayout(s,()=>H.finishChallenge(s,'daily',day,4));
    assert.equal(H.finishChallenge(s,'daily',day,3).equipment,day===4?'polaris':'');
    assert.equal(s.bag.pity.polaris,day%4);
    s=reload(s);
    noPayout(s,()=>H.finishChallenge(s,'daily',day,1));
  }
  assert.equal(s.bag.gear.polaris.copies,1);
});

test('exclusive gear cannot be forged, but spare drops promote the original', () => {
  for (const mode of ['zombie','mine','ice']) {
    const s=H.create(), id=rewards[mode];
    for (const key of Object.keys(s.bag.mats)) s.bag.mats[key]=100;
    assert.equal(G.plan(s,'craft',id),null);
    noPayout(s,()=>G.act(s,'craft',id));
    // One replay makes the stage-three milestone and pity coincide.
    for (const stage of [0,0,1,2]) H.finishTrial(s,mode,stage,1);
    assert.deepEqual(s.bag.gear[id],{copies:1,level:1,stars:1});
    assert.equal(s.bag.pity[id],0);
    assert.ok(G.act(s,'wear',id).ok);
    noPayout(s,()=>G.act(s,'promote',id));
    for (let i=0;i<4;i++) H.finishTrial(s,mode,2,1);
    assert.equal(s.bag.gear[id].copies,2);
    noPayout(s,()=>G.act(s,'craft',id));
    assert.ok(G.act(s,'promote',id).ok);
    assert.equal(s.bag.equipped[G.items[id].slot],id);
    assert.deepEqual(reload(s).bag.gear[id],{copies:1,level:1,stars:2});
    s.bag.pity[id]=4;
    assert.equal(H.restore(JSON.stringify(s)),null);
  }
});
