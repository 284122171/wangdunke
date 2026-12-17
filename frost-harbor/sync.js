// Opt-in backup of the offline save only. Online inventory and rewards never use this data.
(() => {
  'use strict';
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  const summary = ({revision, ack, version}) => ({revision, ack, version, dirty: revision !== ack});
  const conflict = () => Object.assign(new Error('存档已变化，需重新核对版本'), {code:'CONFLICT'});

  function create(storage, key, validate) {
    const meta = key + '.sync';
    let flight = null;
    // One checkpoint, plus at most one unacknowledged request. The raw mirror detects
    // interrupted writes between the two keys and saves made by pre-sync versions.
    function read() {
      const raw = storage.getItem(key);
      const text = storage.getItem(meta);
      let m;
      try { m = JSON.parse(text); } catch { /* Treat damaged metadata as an unlinked save. */ }
      if (!m || !integer(m.revision) || !integer(m.ack) || m.ack > m.revision || !integer(m.version)) {
        return {raw, revision:raw === null ? 0 : 1, ack:0, version:0, pending:null};
      }
      if (m.raw !== raw) {
        m.raw = raw;
        m.revision++;
      }
      return m;
    }
    const persist = m => storage.setItem(meta, JSON.stringify(m));
    let seen = read();
    const changed = m => m.revision !== seen.revision || m.raw !== seen.raw;
    function write(m, raw) {
      storage.setItem(key, raw);
      seen = {...m, raw, revision:m.revision + 1};
      try { persist(seen); }
      catch (error) {
        // If the metadata write ran out of space, the primary local save still succeeded.
        seen = read();
        throw error;
      }
    }
    function save(state) {
      const raw = JSON.stringify(state);
      const m = read();
      if (raw !== m.raw) {
        if (changed(m)) throw conflict();
        write(m, raw);
      } else seen = m;
      return summary(seen);
    }
    function checked(raw) {
      const state = typeof raw === 'string' && raw.length < 100000 && validate(raw);
      if (!state) throw new Error('无效的单机存档');
      return state;
    }

    // push must deduplicate id before atomically requiring base === the server's
    // current version (0 means absent). Return {id, version} or {conflict:true}.
    async function upload(push) {
      const m = read();
      if (m.ack === m.revision) return summary(m);
      if (!m.pending) {
        const id = globalThis.crypto.getRandomValues(new Uint32Array(4)).join('-');
        m.pending = {id, base:m.version, revision:m.revision, raw:m.raw};
      }
      const p = m.pending;
      if (typeof p.id !== 'string' || !p.id || p.base !== m.version || !integer(p.revision) ||
          p.revision <= m.ack || p.revision > m.revision || (p.revision === m.revision && p.raw !== m.raw)) {
        throw conflict();
      }
      checked(p.raw);
      persist(m); // Even a lost response or restart must retry the identical request.
      const reply = await push({id:p.id, base:p.base, revision:p.revision, raw:p.raw});
      const latest = read();
      if (reply?.conflict || latest.pending?.id !== p.id || latest.version !== p.base) throw conflict();
      if (reply?.id !== p.id || !integer(reply.version) || reply.version <= p.base) {
        throw new Error('无效的备份确认');
      }
      latest.version = reply.version;
      latest.ack = p.revision; // New saves made during upload remain dirty.
      latest.pending = null;
      persist(latest);
      return summary(latest);
    }
    function flush(push) {
      if (!flight) flight = upload(push).finally(() => { flight = null; });
      return flight;
    }

    // Capture expectedRevision before requesting a remote copy. Replacing unsent
    // progress requires separate explicit consent, even when the remote is newer.
    function applyRemote(snapshot, {expectedRevision, replaceDirty = false} = {}) {
      const m = read();
      if (flight || changed(m) || expectedRevision !== m.revision ||
          !integer(snapshot?.version) || snapshot.version <= m.version ||
          (m.revision !== m.ack && replaceDirty !== true)) throw conflict();
      const state = checked(snapshot.raw);
      write({...m, ack:m.revision + 1, version:snapshot.version, pending:null}, JSON.stringify(state));
      return state;
    }
    return {save, status:() => summary(read()), flush, applyRemote};
  }

  const api = {create};
  if (typeof window !== 'undefined') window.HarborSync = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
