'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../game.js');
const Sync = require('../sync.js');

const key = 'frost-harbor.v1';
function fixture() {
  const files = new Map();
  const storage = {getItem:k => files.get(k) ?? null, setItem:(k,v) => files.set(k,v)};
  const open = () => Sync.create(storage, key, H.restore);
  return {files, open, sync:open(), s:H.create()};
}

test('offline saves keep the original format, skip duplicate changes and coalesce ticks', async () => {
  const {files, s, sync, open} = fixture();
  assert.equal(sync.status().dirty, false);
  s.started = true;
  for (let i = 0; i < 100; i++) {
    H.tick(s);
    sync.save(s);
  }
  assert.deepEqual(sync.save(structuredClone(s)), {revision:100, ack:0, version:0, dirty:true});
  assert.equal(files.get(key), JSON.stringify(s));
  assert.equal(files.size, 2);
  assert.ok(files.get(key + '.sync').length < JSON.stringify(s).length * 2);
  const result = await open().flush(async request => {
    assert.equal(request.base, 0);
    assert.equal(request.revision, 100);
    assert.deepEqual(H.restore(request.raw), s);
    return {id:request.id, version:1};
  });
  assert.deepEqual(result, {revision:100, ack:100, version:1, dirty:false});
  await sync.flush(() => assert.fail('already backed up'));
});

test('an in-flight upload acknowledges only its own revision, not later local progress', async () => {
  const {sync, s, files} = fixture();
  sync.save(s);
  let finish;
  const first = sync.flush(({id}) => new Promise(resolve => { finish = () => resolve({id,version:1}); }));
  assert.equal(sync.flush(() => assert.fail('duplicate request')), first);
  assert.throws(() => sync.applyRemote({version:5, raw:JSON.stringify(s)},
    {expectedRevision:1, replaceDirty:true}), {code:'CONFLICT'});
  s.coins++;
  sync.save(s);
  finish();
  assert.deepEqual(await first, {revision:2, ack:1, version:1, dirty:true});
  assert.equal(files.get(key), JSON.stringify(s));
  const next = await sync.flush(async ({base, id, raw}) => {
    assert.equal(base, 1);
    assert.deepEqual(H.restore(raw), s);
    return {id, version:2};
  });
  assert.equal(next.dirty, false);
});

test('after a lost response and restart, retry preserves id and payload before sending newer data', async () => {
  const {sync, open, s} = fixture();
  sync.save(s);
  let lost;
  await assert.rejects(sync.flush(async p => { lost = p; throw new Error('offline'); }), /offline/);
  s.stock.wood++;
  sync.save(s);
  const retry = open();
  const ack = await retry.flush(async p => {
    assert.deepEqual(p, lost);
    return {id:p.id, version:1};
  });
  assert.equal(ack.dirty, true);
  await retry.flush(async p => {
    assert.notEqual(p.id, lost.id);
    assert.equal(p.base, 1);
    assert.deepEqual(H.restore(p.raw), s);
    return {id:p.id, version:2};
  });
});

test('conflicts, malformed acknowledgments and stale tabs do not overwrite progress', async () => {
  const {sync, s, open, files} = fixture();
  const stale = open();
  const status = sync.save(s);
  assert.throws(() => stale.save({...s, day:5}), {code:'CONFLICT'});
  await assert.rejects(sync.flush(async () => ({id:'other', version:1})));
  await assert.rejects(sync.flush(async ({id}) => ({id, version:0})));
  await assert.rejects(sync.flush(async ({base}) => {
    assert.equal(base, 0);
    return {conflict:true};
  }), {code:'CONFLICT'});
  assert.deepEqual(sync.status(), status);
  assert.equal(files.get(key), JSON.stringify(s));
});

test('restore validates data, version and local revision, requiring opt-in for unsent changes', async () => {
  const {sync, files, s} = fixture();
  const snapshot = {version:3, raw:JSON.stringify({...s, coins:32})};
  const conflict = {code:'CONFLICT'};
  const {revision} = sync.save(s);
  const opt = {expectedRevision:revision, replaceDirty:true};
  assert.throws(() => sync.applyRemote({...snapshot,raw:'{}'}, opt));
  assert.throws(() => sync.applyRemote(snapshot, {expectedRevision:revision}), conflict);
  s.coins = 12;
  sync.save(s);
  assert.throws(() => sync.applyRemote(snapshot, opt), conflict);
  assert.equal(files.get(key), JSON.stringify(s));
  const restored = sync.applyRemote(snapshot, {expectedRevision:2, replaceDirty:true});
  assert.deepEqual(restored, JSON.parse(snapshot.raw));
  assert.deepEqual(sync.status(), {revision:3, ack:3, version:3, dirty:false});
  assert.throws(() => sync.applyRemote({...snapshot,version:2}, {expectedRevision:3}), conflict);
  await sync.flush(() => assert.fail('restoring must not cause a new upload'));
});

test('an existing local save with no metadata is never treated as a clean remote copy', async () => {
  const {files, open, s} = fixture();
  files.set(key, JSON.stringify(s));
  const legacy = open();
  assert.equal(legacy.status().dirty, true);
  await legacy.flush(async ({id}) => ({id,version:4}));
  s.coins++;
  files.set(key, JSON.stringify(s)); // External write or interrupted checkpoint.
  assert.deepEqual(open().status(), {revision:2, ack:1, version:4, dirty:true});
});

test('local saving remains possible after an interrupted metadata write', () => {
  const storage = new Map();
  let full = false;
  const sync = Sync.create({
    getItem:k => storage.get(k) ?? null,
    setItem(k, v) {
      if (full && k !== key) throw new Error('quota');
      storage.set(k, v);
    }
  }, key, H.restore);
  const s = H.create();
  sync.save(s);
  full = true;
  for (let i = 0; i < 2; i++) {
    s.coins++;
    assert.throws(() => sync.save(s), /quota/);
    assert.equal(storage.get(key), JSON.stringify(s));
  }
  full = false;
  s.coins++;
  assert.equal(sync.save(s).dirty, true);
  assert.equal(storage.get(key), JSON.stringify(s));
});
