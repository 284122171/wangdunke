'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const createNavigation = require('../navigation.js');

function close(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-5, actual + ' != ' + expected);
}

// Check whole segments independently of the planner, then walk them in frames.
function walk(nav, body, points, objects) {
  for (const p of points) {
    const dx = p.x - body.x, dy = p.y - body.y;
    const distance = Math.hypot(dx, dy);
    assert.ok(distance > 0);
    for (const o of objects) {
      if (o.down || !o.r) continue;
      const t = Math.max(0, Math.min(1, ((o.x - body.x) * dx + (o.y - body.y) * dy) / distance ** 2));
      const separation = Math.hypot(body.x + t * dx - o.x, body.y + t * dy - o.y);
      assert.ok(separation >= body.r + o.r - 1e-5, 'route clips an obstacle');
    }
    const frames = Math.ceil(distance / 11);
    for (let i = 0; i < frames; i++) nav.move(body, dx / frames, dy / frames);
    close(body.x, p.x);
    close(body.y, p.y);
  }
}

test('open terrain gives one exact waypoint, ignores empty footprints and clamps to the map', () => {
  const body = {x:100, y:100, r:15};
  const nav = createNavigation(2400, 1800, 58, [{x:200, y:200, r:0}, {x:300, y:300, r:70, down:1}]);
  assert.deepEqual(nav.path(body, 450, 450), [{x:450, y:450}]);
  assert.deepEqual(nav.path(body, 100, 100), []);
  assert.deepEqual(nav.path(body, 2500, -5), [{x:2342, y:58}]);
  assert.deepEqual(body, {x:100, y:100, r:15});
  assert.equal(nav.move(body, -250, 500), body);
  assert.deepEqual(body, {x:58, y:600, r:15});
  nav.move(body, -10, 2000);
  assert.deepEqual(body, {x:58, y:1742, r:15});
});

test('a fast step cannot tunnel and an oblique step retains tangential movement', () => {
  const nav = createNavigation(400, 320, 20, [{x:200, y:160, r:50}]);
  const body = {x:45, y:160, r:15};
  nav.move(body, 300, 0);
  close(body.x, 135);
  nav.move(body, 8, 7);
  close(body.x, 135);
  close(body.y, 167);
  nav.move(body, -6, 3);
  close(body.x, 129);
  close(body.y, 170);
});

test('a resource centre is approached at its near rim, including after a detour', () => {
  const target = {x:450, y:230, r:40}, rock = {x:230, y:230, r:65, down:true};
  const nav = createNavigation(540, 450, 20, [target, rock]);
  const body = {x:45, y:230, r:15};
  assert.deepEqual(nav.path(body, 450, 230), [{x:395, y:230}]);
  rock.down = false;
  const route = nav.path(body, 450, 230);
  assert.ok(route.length > 1);
  walk(nav, body, route, [target, rock]);
  close(Math.hypot(body.x - 450, body.y - 230), 55);
  assert.deepEqual(nav.path(body, 450, 230), []);
});

test('harvest, regrowth and changes in footprint are reflected on the next click', () => {
  const objects = [{x:200, y:160, r:50}];
  const nav = createNavigation(400, 320, 20, objects);
  const body = {x:45, y:160, r:15};
  for (const r of [50, 65, 20]) {
    objects[0].r = r;
    objects[0].down = false;
    const path = nav.path(body, 340, 160);
    assert.ok(path.length >= 2);
    walk(nav, {...body}, path, objects);
    assert.deepEqual(path.at(-1), {x:340, y:160});
    objects[0].down = 5;
    assert.deepEqual(nav.path(body, 340, 160), [{x:340, y:160}]);
  }
  objects[0].down = false;
  const standing = {x:200, y:160, r:15};
  nav.move(standing, 0, 0);
  close(Math.hypot(standing.x - 200, standing.y - 160), 35);
});

test('a blocked boundary cannot be crossed and opening a gap restores the route', () => {
  const wall = Array.from({length:6}, (_, i) => ({x:260, y:20 + i * 70, r:30}));
  const nav = createNavigation(520, 390, 20, wall);
  const start = {x:48, y:160, r:15}, body = {...start};
  walk(nav, body, nav.path(body, 450, 160), wall);
  assert.ok(body.x > start.x && body.x < 260);
  wall[4].down = true;
  const route = nav.path(start, 450, 160);
  walk(nav, start, route, wall);
  close(start.x, 450);
  close(start.y, 160);
});

test('an off-centre tap selects the nearest point on the far rim', () => {
  const rock = {x:200, y:160, r:50};
  const nav = createNavigation(400, 320, 20, [rock]);
  const body = {x:45, y:160, r:15};
  walk(nav, body, nav.path(body, 215, 180), [rock]);
  close(body.x, 239);
  close(body.y, 212);
});

test('regrowth beside a wall pushes the player back into open terrain', () => {
  const rock = {x:45, y:160, r:30};
  const nav = createNavigation(400, 320, 20, [rock]);
  const body = {x:20, y:160, r:15};
  nav.move(body, 0, 0);
  assert.ok(body.x >= 20);
  close(Math.hypot(body.x - 45, body.y - 160), 45);
});
