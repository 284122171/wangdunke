'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const createRegionMap = require('../region-maps.js');
const createNavigation = require('../navigation.js');

const names = ['苍翠林海','赤铜矿渊','白骨遗城','熔火裂谷','沉船海湾','星辉神殿'];
const maps = names.map((_,i)=>createRegionMap(i+1));
const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('each region has distinct trails and reproducible object IDs for the respawn timers', () => {
  assert.equal(new Set(maps.map(m=>JSON.stringify(m.paths))).size,6);
  assert.equal(new Set(maps.map(m=>JSON.stringify(m.entry))).size,6);
  for (const map of maps) {
    assert.deepEqual(createRegionMap(map.region),map);
    assert.equal(map.name,names[map.region-1]);
    assert.deepEqual([map.width,map.height],[2400,1800]);
    assert.equal(map.beacons.length,3);
    assert.ok(map.objects.length<500);
    for (const [i,o] of map.objects.entries()) {
      assert.equal(o.id,i);
      assert.ok(o.x>=map.margin && o.x<=map.width-map.margin);
      assert.ok(o.y>=map.margin && o.y<=map.height-map.margin);
      if (o.kind==='beacon') assert.ok(map.beacons.includes(o));
    }
    for (const kind of ['pine','rock','bush','chest']) {
      assert.ok(map.objects.filter(o=>o.kind===kind).length>=3, map.name+kind);
    }
    const elites=map.spawns.filter(o=>o.elite);
    assert.deepEqual(elites.map(o=>o.spell).sort(),['cross','line','ring']);
    assert.ok(elites.every(o=>o.kind==='brute' && o.elite.length===4));
    assert.ok(map.spawns.filter(o=>o.kind==='runner').length>=3);
  }
  assert.equal(new Set(maps.flatMap(m=>m.spawns.filter(z=>z.elite).map(z=>z.elite))).size,18);
});

test('sanctuaries, return portals and boss spawn points stay clear of obstacles', () => {
  for (const {objects,spawns,entry,beacons,landmark} of maps) {
    const space=p=>Math.min(...objects.map(o=>distance(o,p)-o.r));
    assert.equal(entry.r,125);
    assert.ok(space(entry)>entry.r);
    assert.ok(space({x:entry.x-65,y:entry.y-65})>=90);
    assert.ok(distance(entry,landmark)<205);
    assert.deepEqual([landmark.r,landmark.w,landmark.h,landmark.scale],[48,132,160,1]);
    for (const z of spawns) {
      assert.ok(distance(entry,z)>350);
      assert.ok(space(z)>22);
    }
    for (const b of beacons) {
      const boss={x:b.x+110,y:b.y+45};
      assert.ok(space(boss)>25);
      assert.ok(distance(entry,boss)>350);
    }
  }
});

for (const map of maps) {
  test(map.name+' — all hunts, beacons and chests are reachable from the entrance', () => {
    const nav=createNavigation(map.width,map.height,map.margin,map.objects);
    const targets=[...map.spawns,...map.beacons,...map.objects.filter(o=>o.kind==='chest')];
    for (const t of targets) {
      const body={x:map.entry.x,y:map.entry.y,r:15};
      const route=nav.path(body,t.x,t.y);
      // Match patrol's four-unit turn tolerance, including on a tight corner.
      for (const p of route) {
        for (let frames=0;distance(body,p)>=4 && frames<900;frames++) {
          const step=Math.min(1,4.2/distance(body,p));
          nav.move(body,(p.x-body.x)*step,(p.y-body.y)*step);
        }
        assert.ok(distance(body,p)<4,'obstructed route to '+JSON.stringify(t));
      }
      const gap=distance(body,t)-(t.r?t.r+body.r:0);
      assert.ok(gap>=-1e-5 && gap<4,'unreachable target '+JSON.stringify(t));
    }
  });
}
