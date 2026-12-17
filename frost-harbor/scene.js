(() => {
  'use strict';

  // Distances along the road drive the gait, so footsteps stay in sync on turns.
  function route(kind, size, offset, points) {
    let length = 0;
    const legs = points.slice(1).map(([x, y], i) => {
      const [ax, ay] = points[i];
      const distance = Math.hypot(x - ax, y - ay);
      length += distance;
      return {ax, ay, dx: x - ax, dy: y - ay, distance, end: length};
    });
    return {kind, size, offset, length, legs};
  }

  // All anchors are in pixels of the two original paintings, not viewport pixels.
  const landscape = {
    w: 1672, h: 941, beacon: [837, 311, 143],
    lamps: [[155,343],[326,375],[418,236],[547,256],[622,355],[677,431],[572,504],
      [782,545],[900,544],[839,496],[990,433],[1022,371],[1054,313],[1104,507],
      [1345,378],[1576,355],[1142,681],[1060,813],[580,818],[427,638]],
    // chimney base, horizontal drift and rise
    smoke: [[274,154,18,75],[540,155,-45,43],[1492,231,30,62],[306,481,-3,49],[1378,503,12,45]],
    // stretches of open sea
    water: [[973,1317,220,254],[982,1136,257,292],[975,1044,292,322],
      [526,671,331,378],[691,761,206,254],[510,664,262,280]],
    roads: [
      route('fish', 38, 0.45, [[382,435],[471,459],[520,478],[529,497],[470,530],[436,552]]),
      route('wood', 41, 1.3, [[1067,432],[1104,461],[1186,481],[1258,508],[1268,531]]),
      route('engineer', 52, 0.29, [[494,629],[602,653],[679,688],[717,718],[751,742]]),
      route('garden', 53, 1.73, [[1119,638],[1015,676],[942,710],[873,755]]),
      route('wood', 60, 0.56, [[432,756],[518,779],[612,780],[700,770],[782,812],[824,854]])
    ]
  };
  const portrait = {
    w: 941, h: 1671, beacon: [484, 555, 155],
    lamps: [[112,585],[247,399],[324,507],[436,405],[658,465],[611,614],[286,694],
      [426,818],[547,817],[645,706],[908,701],[235,941],[228,1104],[617,1159]],
    smoke: [[59,302,37,70],[285,296,-38,55],[112,883,14,58],[870,952,20,57]],
    water: [[648,919,372,416],[689,818,417,459],[280,396,481,519],
      [333,403,411,435],[445,476,360,405],[517,605,402,420]],
    roads: [
      route('fish', 56, 0.39, [[173,653],[229,671],[248,690],[176,735],[116,775]]),
      route('wood', 64, 1.56, [[668,700],[706,735],[764,773],[834,807],[864,845]]),
      route('engineer', 76, 0.24, [[179,929],[241,968],[311,995],[373,1031],[393,1077]]),
      route('garden', 77, 1.87, [[768,929],[708,963],[635,998],[568,1030],[527,1069]]),
      route('wood', 85, 0.67, [[218,1247],[270,1264],[355,1246],[420,1214],[485,1175]])
    ]
  };

  function texture(size, stops) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = size;
    const g = tile.getContext('2d');
    const r = size / 2;
    const fill = g.createRadialGradient(r, r, 0, r, r, r);
    for (const [at, color] of stops) fill.addColorStop(at, color);
    g.fillStyle = fill;
    g.fillRect(0, 0, size, size);
    return tile;
  }

  // A feathered cone drawn once. Its projection follows the rotating lantern.
  function makeBeam() {
    const tile = document.createElement('canvas');
    tile.width = 512;
    tile.height = 128;
    const g = tile.getContext('2d');
    const fade = g.createLinearGradient(0, 0, 512, 0);
    fade.addColorStop(0, '#ffefab23');
    fade.addColorStop(0.5, '#fff5b50d');
    fade.addColorStop(1, '#ffedce00');
    g.fillStyle = fade;
    for (let width = 10; width <= 64; width += 4) {
      g.beginPath();
      g.moveTo(0, 58);
      g.lineTo(512, 64 - width);
      g.lineTo(512, 64 + width);
      g.lineTo(0, 70);
      g.fill();
    }
    return tile;
  }

  function walkers(ctx, map, time, aspect, motion) {
    for (const {kind, size, offset, length, legs} of map.roads) {
      const travel = length / (size * 0.78);
      const period = travel + 1.6; // pause at each loading point
      const clock = (time + offset * travel) % (period * 2);
      const reverse = clock >= period;
      const t = Math.min(clock % period / travel, 1);
      const distance = (reverse ? 1 - t : t) * length;
      const leg = legs.find(s => s.end >= distance);
      const ratio = 1 - (leg.end - distance) / leg.distance;
      const x = leg.ax + leg.dx * ratio;
      const y = leg.ay + leg.dy * ratio;
      const scale = 1 + (y / map.h - 0.65) * 0.48;
      const direction = (leg.dx < 0) !== reverse ? -1 : 1;
      const walking = motion && t < 1;
      const phase = walking ? t * length / (size * 0.6) * 2 * Math.PI : time * 2;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(aspect, 1);
      window.drawVillager(ctx, 0, 0, size * scale, phase, kind, direction, walking);
      ctx.restore();
    }
  }

  window.createScene = function createScene(canvas) {
    const ctx = canvas.getContext('2d');
    const glow = texture(128, [[0,'#fff9c6'],[0.2,'#ffd855ad'],[0.55,'#ff8c2a47'],[1,'#ff7d1800']]);
    const puff = texture(64, [[0,'#d9e9ff'],[0.45,'#daebff99'],[1,'#dae9ff00']]);
    const beam = makeBeam();
    const flakes = Array.from({length: 440}, () => ({
      u: Math.random(), v: Math.random(), speed: 0.62 + Math.random() * 0.84
    }));
    const state = {wide: false, heat: 100, level: 1, paused: false, motion: true, storm: false};
    let clock = 0, last = 0, frame = 0, dirty = true;

    function draw() {
      const map = state.wide ? landscape : portrait;
      const {w, h, beacon: [cx, cy, radius]} = map;
      const sx = canvas.width / w, sy = canvas.height / h;
      const heat = Math.max(0, Math.min(1, state.heat / 100));
      const storm = state.storm;
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      ctx.clearRect(0, 0, w, h);

      for (const [x, y, spread, rise] of map.smoke) {
        for (let i = 0; i < 7; i++) {
          const t = (clock * 0.32 + i / 7 + x * 0.01) % 1;
          const r = 8 + t * 20;
          const drift = t * (spread + 7 * Math.sin(3 * clock - 8 * t) + (storm ? 32 : 0));
          ctx.globalAlpha = 0.25 * (1 - t) * (0.4 + heat);
          ctx.drawImage(puff, x + drift - r, y - rise * t - r, r * 2, r * 2);
        }
      }

      ctx.fillStyle = '#cffbff';
      for (const [x1, x2, y1, y2] of map.water) {
        for (let i = 0; i < 8; i++) {
          const x = x1 + (x2 - x1) * (i + 0.4) / 8;
          const y = y1 + (y2 - y1) * ((i * 0.618 + x1) % 1);
          const light = Math.max(0, Math.cos(clock * 3.8 + x * 0.87)) ** 6;
          ctx.globalAlpha = light * 0.9;
          ctx.fillRect(x - 9 * light, y, 18 * light, 1.8);
          if (i % 3 === 0) ctx.fillRect(x, y - 5 * light, 1.6, 10 * light);
        }
      }
      ctx.globalAlpha = 1;
      walkers(ctx, map, clock, Math.sqrt(sy / sx), state.motion);

      if (storm || heat < 0.36) {
        const blue = ctx.createLinearGradient(0, 0, 0, h);
        blue.addColorStop(0, '#061a4eab');
        blue.addColorStop(0.65, '#0e2d6b65');
        blue.addColorStop(1, '#0f2058ab');
        ctx.globalAlpha = storm ? 0.78 + (1 - heat) * 0.22 : 0.7 * (1 - heat / 0.36);
        ctx.fillStyle = blue;
        ctx.fillRect(0, 0, w, h);
      }

      for (const [x, y] of map.lamps) {
        const r = (state.wide ? 34 : 40) + 1.5 * Math.cos(clock * 6 + x);
        ctx.globalAlpha = (0.28 + heat * 0.56) * (0.96 + 0.04 * Math.cos(8 * clock + y));
        ctx.drawImage(glow, x - r, y - r, r * 2, r * 2);
      }
      const angle = clock * 0.52 - 0.65;
      const dx = Math.cos(angle), dy = Math.sin(angle) * 0.2;
      const range = 0.8 + 0.13 * Math.min(5, state.level);
      const length = w * range * (state.wide ? 0.52 : 0.77) * Math.hypot(dx, dy);
      const power = Math.min(1, 0.25 + heat * 0.52 + state.level * 0.05);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.globalAlpha = power * (storm ? 0.84 : 0.56);
      const half = length * 0.12 + 14;
      ctx.drawImage(beam, 0, -half, length, 2 * half);
      ctx.restore();
      const halo = radius * (1 + 0.22 * Math.sin(angle) + 0.03 * Math.sin(3 * clock));
      ctx.globalAlpha = power * 0.74;
      ctx.drawImage(glow, cx - halo, cy - halo, halo * 2, halo * 2);

      // Batch three depths of snow rather than painting each particle separately.
      ctx.fillStyle = ctx.strokeStyle = '#f5fbff';
      const count = storm ? flakes.length : 146;
      for (let layer = 0; layer < 3; layer++) {
        const speed = (storm ? 192 : 29) * (1 + 0.56 * layer);
        const wind = storm ? 1.45 : 0.23;
        const r = (0.9 + layer * 0.7) * (state.wide ? 1 : 1.25);
        ctx.globalAlpha = 0.36 + layer * 0.21;
        ctx.lineWidth = r;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = layer; i < count; i += 3) {
          const f = flakes[i];
          const fall = clock * speed * f.speed;
          const x = (w * f.u + fall * wind + 18 + 16 * Math.sin(clock + i)) % (w + 24) - 12;
          const y = (h * f.v + fall) % (h + 24) - 12;
          ctx.moveTo(x, y);
          if (storm) ctx.lineTo(x + r * 5 * f.speed, y + r * 3 * f.speed);
          else ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        if (storm) ctx.stroke();
        else ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function schedule() {
      if (!frame && !document.hidden && canvas.width && canvas.height) frame = requestAnimationFrame(tick);
    }
    function tick(now) {
      frame = 0;
      const active = state.motion && !state.paused;
      if (!active || !last || now - last >= 32) {
        if (active && last) clock += Math.min(0.1, (now - last) / 1000);
        last = active ? now : 0;
        dirty = false;
        draw();
      }
      if (active) schedule();
    }
    function resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2500000 / (w * h)));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      dirty = true;
      schedule();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener('visibilitychange', () => {
      last = 0;
      if (!document.hidden) schedule();
    });
    resize();
    return function update(props) {
      for (const key in state) {
        if (props[key] !== undefined && state[key] !== props[key]) {
          state[key] = props[key];
          dirty = true;
        }
      }
      if (dirty) schedule();
    };
  };
})();
