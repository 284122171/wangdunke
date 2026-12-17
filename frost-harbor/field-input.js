// Field-only controls. Keep independent pointer owners so steering, aiming and
// actions can overlap, even when a thumb slides off its original control.
(() => {
  'use strict';
  const codes = {
    KeyW:'up', ArrowUp:'up', KeyS:'down', ArrowDown:'down',
    KeyA:'left', ArrowLeft:'left', KeyD:'right', ArrowRight:'right',
    Space:'fire', ShiftLeft:'dash', ShiftRight:'dash', KeyE:'use',
    KeyQ:'skill1', KeyR:'skill2', KeyF:'drink'
  };

  window.createFieldInput = ({canvas, stick, knob, fire, dash, use, skill1, skill2, drink, active, target}) => {
    const buttons = {fire, dash, use, skill1, skill2, drink};
    const keys = new Set(), pointers = new Map();
    // A complete press/release between frames must still reach the simulation.
    const edges = Object.fromEntries(Object.keys(buttons).map(k=>[k,new Set()]));
    let steering = null, aiming = null, sx = 0, sy = 0;
    const playing = () => !document.hidden && active();
    function held(action) {
      for (const code of keys) if (codes[code] === action) return true;
      for (const p of pointers.values()) if (p.role === action) return true;
      return action === 'fire' && !!aiming;
    }
    function reflect() {
      for (const k in buttons) buttons[k].classList.toggle('pressed', held(k));
      stick.classList.toggle('pressed', !!steering);
    }
    function center() {
      sx = sy = 0;
      steering = null;
      stick.style.translate = '';
      knob.style.transform = '';
    }
    function releaseCapture(p) {
      if (p.el.hasPointerCapture(p.id)) p.el.releasePointerCapture(p.id);
    }
    function reset() {
      const oldAim = aiming;
      aiming = null;
      keys.clear();
      for (const edge of Object.values(edges)) edge.clear();
      const captures = Array.from(pointers.values());
      pointers.clear();
      captures.forEach(releaseCapture);
      center();
      reflect();
      if (oldAim && playing()) target(oldAim.x, oldAim.y, 'release');
    }
    function read() {
      if (!playing()) {
        reset();
        return {x:0, y:0, fire:false, dash:false, use:false};
      }
      const x = sx + held('right') - held('left');
      const y = sy + held('down') - held('up');
      const length = Math.max(1, Math.hypot(x, y));
      const input = {x:x/length, y:y/length, fire:held('fire'), dash:false, use:false};
      for (const action in edges) {
        if (edges[action].size) input[action] = true;
        edges[action].clear();
      }
      return input;
    }

    window.addEventListener('keydown', e => {
      if (!playing() || !Object.hasOwn(codes, e.code) || e.defaultPrevented ||
          e.isComposing || e.ctrlKey || e.altKey || e.metaKey ||
          e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
      e.preventDefault();
      if (e.repeat || keys.has(e.code)) return;
      keys.add(e.code);
      edges[codes[e.code]]?.add(e.code);
      reflect();
    });
    window.addEventListener('keyup', e => {
      if (keys.delete(e.code)) reflect();
    });
    window.addEventListener('blur', reset);
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });

    function beginStick(p) {
      const r = stick.getBoundingClientRect();
      const cx = r.left + r.width/2, cy = r.top + r.height/2;
      if (p.el === stick) {
        p.ox = cx;
        p.oy = cy;
      } else {
        stick.style.translate = (p.ox - cx) + 'px ' + (p.oy - cy) + 'px';
      }
      p.radius = Math.max(10, (Math.min(r.width, r.height) - knob.offsetWidth)/2);
      p.role = 'stick';
      steering = p;
    }
    function move(p, e) {
      p.x = e.clientX;
      p.y = e.clientY;
      const dx = p.x - p.ox, dy = p.y - p.oy;
      const length = Math.hypot(dx, dy);
      if (p.role === 'tap') {
        if (length < p.threshold) return;
        if (p.leftTouch && !steering) beginStick(p);
        else if (!aiming) {
          p.role = 'aim';
          aiming = p;
          edges.fire.add(p);
        } else p.role = 'ignore';
        reflect();
      }
      if (p === steering) {
        const scale = Math.min(1, Math.max(0, (length - 3)/(p.radius - 3))) / (length || 1);
        sx = dx * scale;
        sy = dy * scale;
        knob.style.transform = 'translate(' + sx*p.radius + 'px,' + sy*p.radius + 'px)';
      } else if (p === aiming) target(p.x, p.y, 'aim');
    }
    function down(e, role) {
      const rightMouse = role === 'tap' && e.pointerType === 'mouse' && e.button === 2;
      if (!playing() || (e.button !== 0 && !rightMouse) || pointers.has(e.pointerId) ||
          (role === 'stick' && steering) || (rightMouse && aiming)) return;
      e.preventDefault();
      const p = {el:e.currentTarget, id:e.pointerId, role, ox:e.clientX, oy:e.clientY, time:e.timeStamp};
      p.el.setPointerCapture(p.id);
      pointers.set(p.id, p);
      if (role === 'stick') beginStick(p);
      else if (rightMouse) {
        p.role = 'aim';
        aiming = p;
        edges.fire.add(p);
      } else if (role === 'tap') {
        const r = canvas.getBoundingClientRect();
        p.leftTouch = e.pointerType === 'touch' && p.ox < r.left + r.width/2;
        p.threshold = e.pointerType === 'mouse' ? 5 : 10;
      } else edges[role].add(p);
      reflect();
      move(p, e);
    }
    function finish(e) {
      const p = pointers.get(e.pointerId);
      if (!p || p.el !== e.currentTarget) return;
      if (!playing()) return reset();
      const canceled = e.type !== 'pointerup';
      if (!canceled && p.role === 'tap') move(p, e);
      pointers.delete(p.id);
      releaseCapture(p);
      if (canceled) for (const edge of Object.values(edges)) edge.delete(p);
      if (steering === p) center();
      if (aiming === p) aiming = null;
      reflect();
      if (p.role === 'aim') target(p.x, p.y, 'release');
      else if (!canceled && p.role === 'tap' && e.timeStamp - p.time < 500) {
        target(e.clientX, e.clientY, 'tap');
      }
    }

    for (const [role, el] of Object.entries({tap:canvas, stick, ...buttons})) {
      el.addEventListener('pointerdown', e => down(e, role));
      el.addEventListener('pointermove', e => {
        const p = pointers.get(e.pointerId);
        if (p && p.el === el && playing()) move(p, e);
      });
      for (const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type, finish);
      el.addEventListener('contextmenu', e => { if (playing()) e.preventDefault(); });
      if (edges[role]) el.addEventListener('click', e => {
        if (playing() && !e.detail) edges[role].add(role); // Keyboard / assistive activation
      });
    }
    return {read, reset};
  };
})();
