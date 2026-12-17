(() => {
  'use strict';

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const epsilon = 1e-7;

  // Sweep the body centre against expanded circles. Touching is allowed,
  // including a tangent step starting exactly on the rim.
  function sweep(x, y, dx, dy, radius, objects) {
    const length2 = dx * dx + dy * dy;
    if (!length2) return null;
    let hit = null, t = 1;
    for (const o of objects) {
      if (o.down || !(o.r > 0)) continue;
      const ox = o.x - x, oy = o.y - y, r = radius + o.r;
      const dot = ox * dx + oy * dy;
      if (dot <= epsilon) continue;
      const cross = ox * dy - oy * dx;
      const discriminant = r * r - cross * cross / length2;
      if (discriminant <= epsilon) continue;
      const entry = dot / length2 - Math.sqrt(discriminant / length2);
      if (entry < t - 1e-11) {
        t = Math.max(0, entry);
        hit = {t, nx: (dx * t - ox) / r, ny: (dy * t - oy) / r};
      }
    }
    return hit;
  }

  // Small priority queue for the A* frontier.
  function push(heap, node) {
    let i = heap.length;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= node.f) break;
      heap[i] = heap[p];
      i = p;
    }
    heap[i] = node;
  }

  function pop(heap) {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && heap[child + 1].f < heap[child].f) child++;
        if (heap[child].f >= last.f) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return first;
  }

  function createNavigation(width, height, margin, objects) {
    const right = width - margin, bottom = height - margin;
    const boundX = x => clamp(x, margin, right);
    const boundY = y => clamp(y, margin, bottom);

    function move(body, dx, dy) {
      const r = body.r;
      let x = boundX(body.x), y = boundY(body.y);
      // A resource may have respawned on a stationary character.
      for (let pass = 0; pass < 4; pass++) {
        let changed = false;
        for (const o of objects) {
          if (o.down || !(o.r > 0)) continue;
          const vx = x - o.x, vy = y - o.y, limit = r + o.r;
          const d2 = vx * vx + vy * vy;
          if (d2 >= limit * limit - epsilon) continue;
          const d = Math.sqrt(d2);
          x = o.x + (d ? vx / d : 1) * limit;
          y = o.y + (d ? vy / d : 0) * limit;
          if (x !== boundX(x) || y !== boundY(y)) {
            // The outward normal points through a wall. Escape inwards.
            const angle = Math.atan2(height / 2 - o.y, width / 2 - o.x);
            x = boundX(o.x + Math.cos(angle) * limit);
            y = boundY(o.y + Math.sin(angle) * limit);
          }
          changed = true;
        }
        if (!changed) break;
      }
      // Keep the unspent tangential motion, checking for further contacts
      // along the slide (including a wall and a circle in the same frame).
      for (let i = 0; i < 5 && dx * dx + dy * dy > epsilon; i++) {
        let hit = sweep(x, y, dx, dy, r, objects);
        if (x + dx < margin || x + dx > right) {
          const t = (boundX(x + dx) - x) / dx;
          if (!hit || t < hit.t) hit = {t, nx: dx > 0 ? -1 : 1, ny: 0};
        }
        if (y + dy < margin || y + dy > bottom) {
          const t = (boundY(y + dy) - y) / dy;
          if (!hit || t < hit.t) hit = {t, nx: 0, ny: dy > 0 ? -1 : 1};
        }
        if (!hit) { x += dx; y += dy; break; }
        const {t, nx, ny} = hit;
        x += dx * t;
        y += dy * t;
        const normal = dx * nx + dy * ny;
        dx = (dx - normal * nx) * (1 - t);
        dy = (dy - normal * ny) * (1 - t);
      }
      body.x = boundX(x);
      body.y = boundY(y);
      return body;
    }

    // Keep only the circles that can intersect a single grid edge. Harvesting
    // toggles o.down immediately without rebuilding the index.
    const cols = Math.ceil((right - margin) / 16) + 1;
    const rows = Math.ceil((bottom - margin) / 16) + 1;
    const sx = (right - margin) / (cols - 1), sy = (bottom - margin) / (rows - 1);
    const nearby = new Array(cols * rows), cost = new Float64Array(cols * rows);
    let indexed = [], maxRadius = 0;
    function index(r) {
      if (maxRadius >= r && indexed.length === objects.length && indexed.every((old, i) => {
        const o = objects[i];
        return old.o === o && old.x === o.x && old.y === o.y && old.r === o.r;
      })) return;
      maxRadius = Math.max(r, 24);
      indexed = objects.map(o => ({o, x:o.x, y:o.y, r:o.r}));
      nearby.fill(null);
      for (const o of objects) {
        if (!(o.r > 0)) continue;
        const range = o.r + maxRadius + Math.max(sx, sy);
        const left = Math.max(0, Math.ceil((o.x - range - margin) / sx));
        const top = Math.max(0, Math.ceil((o.y - range - margin) / sy));
        for (let j = top; j < rows && margin + j * sy <= o.y + range; j++) {
          for (let i = left; i < cols && margin + i * sx <= o.x + range; i++) {
            (nearby[j * cols + i] ||= []).push(o);
          }
        }
      }
    }

    function path(body, tx, ty) {
      const r = body.r;
      let x = boundX(tx), y = boundY(ty);
      const start = move({x:body.x, y:body.y, r}, 0, 0);
      let closest = 0, edge;
      for (const o of objects) {
        if (o.down || !(o.r > 0)) continue;
        const d = Math.hypot(x - o.x, y - o.y);
        if (o.r + r - d <= closest) continue;
        closest = o.r + r - d;
        edge = d > epsilon && {x:x + (x - o.x) * closest / d, y:y + (y - o.y) * closest / d};
      }
      // For an off-centre tap, the nearest point on the rim is unique. Aim
      // there if it's open, so the search needn't sample every approach angle.
      if (edge && boundX(edge.x) === edge.x && boundY(edge.y) === edge.y &&
          !objects.some(o => !o.down && o.r > 0 && Math.hypot(edge.x - o.x, edge.y - o.y) < r + o.r - epsilon)) {
        x = edge.x;
        y = edge.y;
        closest = 0;
      }
      // A tap on a tree or building should stop on its reachable perimeter.
      function approach(from) {
        const dx = x - from.x, dy = y - from.y;
        const hit = sweep(from.x, from.y, dx, dy, r, objects);
        if (!hit) return {x, y};
        return {x:from.x + dx * hit.t, y:from.y + dy * hit.t};
      }
      const distance = p => Math.hypot(x - p.x, y - p.y);
      let end = approach(start), best = start;
      if (distance(end) > closest + epsilon) {
        index(r);
        cost.fill(Infinity);
        const heap = [];
        function visit(from, i, j, obstacles) {
          if (i < 0 || j < 0 || i >= cols || j >= rows) return;
          const id = j * cols + i, px = margin + i * sx, py = margin + j * sy;
          const dx = px - from.x, dy = py - from.y;
          const g = (from.g || 0) + Math.sqrt(dx * dx + dy * dy);
          if (g >= cost[id] - epsilon) return;
          if (obstacles && sweep(from.x, from.y, dx, dy, r, obstacles)) return;
          cost[id] = g;
          const h = Math.sqrt((x - px) ** 2 + (y - py) ** 2);
          push(heap, {x:px, y:py, i, j, id, g, h, f:g + h, parent:from});
        }
        // Connect the exact start to visible nodes, even when its nearest
        // grid point is blocked or on the far side of a thin obstacle.
        const ci = Math.round((start.x - margin) / sx), cj = Math.round((start.y - margin) / sy);
        for (let j = cj - 1; j <= cj + 1; j++) {
          for (let i = ci - 1; i <= ci + 1; i++) visit(start, i, j, objects);
        }
        let bestDistance = distance(end);
        while (heap.length) {
          const node = pop(heap);
          if (node.g !== cost[node.id]) continue;
          if (node.h < bestDistance || node.h <= closest + 32) {
            const p = approach(node), d = distance(p);
            if (d < bestDistance) {
              best = node;
              end = p;
              bestDistance = d;
              if (d <= closest + epsilon) break;
            }
          }
          for (let j = node.j - 1; j <= node.j + 1; j++) {
            for (let i = node.i - 1; i <= node.i + 1; i++) {
              visit(node, i, j, nearby[node.id]);
            }
          }
        }
      }
      // Pull each waypoint as far forward as straight-line visibility permits.
      const reverse = [end], result = [];
      for (let node = best; node !== start; node = node.parent) reverse.push(node);
      let from = start;
      for (let i = reverse.length - 1; i >= 0;) {
        let j = 0;
        while (j < i && sweep(from.x, from.y, reverse[j].x - from.x, reverse[j].y - from.y, r, objects)) j++;
        const p = reverse[j];
        if (Math.hypot(p.x - from.x, p.y - from.y) > epsilon) result.push({x:p.x, y:p.y});
        from = p;
        i = j - 1;
      }
      return result;
    }

    return {move, path};
  }

  if (typeof window !== 'undefined') window.createNavigation = createNavigation;
  if (typeof module !== 'undefined' && module.exports) module.exports = createNavigation;
})();
