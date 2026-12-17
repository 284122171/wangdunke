// Both map sizes use the same 400 x 300 chart. Only the live pins and
// annotations are repainted when the player moves.
(() => {
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const layers = new WeakMap();
  const ink = '#06192b', gold = '#ffda72', ice = '#c5f9ff';
  const font = en ? 'Arial, sans-serif' : '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  // Centre, midtone, edge, relief, lettering, and the trail's material.
  const inks = [
    ['#386d7d','#224964','#0a213a','#4b9b9d','#c2ebef','#638991'],
    ['#4e905c','#1d5a47','#0b272c','#85c569','#deffbb','#ae975e'],
    ['#8e5344','#533039','#261934','#ef944c','#ffddac','#9b6857'],
    ['#74778a','#3d415e','#171b32','#a59ab9','#eee4ff','#878596'],
    ['#8c3641','#4e2138','#160f28','#ff5d2c','#ffd2a2','#854b45'],
    ['#299da9','#126581','#0c284a','#61dbe6','#d8fffc','#bd935a'],
    ['#654b9e','#37386d','#140d3c','#b391ff','#f6dcff','#897bb7']
  ];

  function pen(c) {
    c.lineJoin = c.lineCap = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    function paint(fill, stroke, width) {
      if (fill) { c.fillStyle = fill; c.fill() }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke() }
    }
    function path(points, fill, stroke, width = 1) {
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
      if (fill) c.closePath();
      paint(fill, stroke, width);
    }
    function dot(x, y, r, fill, stroke, width = 1) {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      paint(fill, stroke, width);
    }
    function halo(x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      c.fillStyle = g;
      c.fillRect(x-r, y-r, r*2, r*2);
    }
    function label(text, x, y, size, color, outline = ink) {
      c.font = 'bold ' + size + 'px ' + font;
      c.strokeStyle = outline;
      c.lineWidth = 3;
      c.strokeText(text, x, y);
      c.fillStyle = color;
      c.fillText(text, x, y);
    }
    return {path, dot, halo, label};
  }

  function landscape(canvas, map, large, sx, sy) {
    const paper = document.createElement('canvas');
    paper.width = canvas.width;
    paper.height = canvas.height;
    const c = paper.getContext('2d');
    c.scale(paper.width / 400, paper.height / 300);
    const {path, dot, halo, label} = pen(c);
    const id = map.region || 0;
    const [base, mid, shadow, accent, light, track] = inks[id] || inks[0];
    const g = c.createRadialGradient(200, 140, 3, 200, 150, 244);
    g.addColorStop(0, base);
    g.addColorStop(.62, mid);
    g.addColorStop(1, shadow);
    c.fillStyle = g;
    c.fillRect(0, 0, 400, 300);

    // The ink texture follows the ground beneath each region's roads.
    for (const d of map.details) {
      if (d.kind !== 'drift') continue;
      const x = d.x*sx, y = d.y*sy, w = d.scale*13;
      if (id===4 && d.variant===1) {
        path([x-w,y+5,x,y,x-3,y-3,x+w,y-9],null,'#ff743674',1.3);
      } else if (id===5) {
        path([x-w,y,x-w*.5,y+2,x,y,x+w*.6,y+2,x+w,y],null,'#aeffff56');
      } else if (id===6) {
        dot(x,y,d.scale*.9,light+'7d');
        if (d.variant===1) halo(x,y,7,'#f8baff84');
      } else {
        path([x-w,y+2, x,y-1, x+w,y-2, x+2,y+1],light+'10');
        dot(x-w,y+2,.6,light+'54');
      }
    }
    for (const [x,y,r] of [[25,60,74],[355,10,74],[42,295,70],[401,245,63]]) {
      halo(x,y,r*1.5,id ? accent+'55' : '#147d8c91');
      for (let j=0; j<4; j++) {
        const points = [];
        for (let i=0; i<=72; i++) {
          const angle = Math.PI*i/36;
          const size = r*(1-j*.18+.07*Math.sin(4*angle+x)+.03*Math.cos(9*angle+y));
          points.push(x+Math.cos(angle)*size, y+Math.sin(angle)*size*.78);
        }
        path(points,accent+'0c',light+'25',.75);
      }
    }
    for (let i=50; i<400; i+=50) {
      path([i,0,i,300],null,'#d5fdff14',.7);
      path([0,i,400,i],null,'#d5fdff14',.7);
    }
    for (const [x,y,r] of map.plazas) halo(x*sx,y*sy,r*sx*1.6,light+'34');
    const roads=map.paths.map(trail=>trail.flatMap(([x,y])=>[x*sx,y*sy]));
    for (const [width, color] of [[7,shadow+'84'],[5,light+'98'],[3,track]]) {
      for (const trail of roads) path(trail,null,color,width);
    }
    if (id===5 || id===2) {
      c.lineCap='butt';
      c.setLineDash([1.2,2.4]);
      for (const trail of roads) path(trail,null,shadow+'88',4.8);
      c.lineCap='round';
    } else {
      c.setLineDash([1,4]);
      for (const trail of roads) path(trail,null,light+'ac',1);
    }
    c.setLineDash([]);

    function peak(x, y, h) {
      c.save(); c.translate(x,y); c.scale(h,h);
      path([-1,0, -.45,-.5, 0,-1, .45,-.42, 1,0, 0,.13], '#1b425b','#10334c',.06);
      path([-1,0, -.45,-.5, 0,-1, -.11,-.45, .05,-.25], '#6297ad');
      path([-.6,-.37, 0,-1, .46,-.4, .13,-.59, -.03,-.43, -.16,-.62], '#c0e5ef');
      c.restore();
    }
    if (!id) for (const [x,y] of [[94,24],[296,27],[21,251],[361,279]]) {
      peak(x-16,y+5,14); peak(x+15,y+4,12); peak(x,y+6,22);
    }
    function emblem(x,y) {
      c.save(); c.translate(x,y-6);
      halo(0,0,19,accent+'cb');
      if (id===1) {
        path([0,8,0,-3],null,'#52321f',4);
        for (const [px,py] of [[-4,0],[4,0],[0,-5]]) dot(px,py,5,'#5aab53',light);
      } else if (id===2) {
        path([0,8,-7,-3,-3,-10,4,-8,7,-1],'#ca6327',light,1.5);
        path([0,8,-2,-3,4,-8,2,-2],'#ffb051');
      } else if (id===3) {
        dot(0,-2,8,'#e3dcc7',ink);
        path([-4,0,-4,7,4,7,4,0],'#e3dcc7');
        for (const px of [-3,3]) dot(px,-2,2,ink);
      } else if (id===4) {
        path([-10,6,-3,-5,4,-5,10,6],'#602939',light,1.3);
        path([-5,2,-2,-6,1,-12,4,-4,0,0,0,-4],'#ff9626');
      } else if (id===5) {
        path([-10,2,10,2,5,7,-5,7],'#aa643a',light);
        path([0,-10,-7,0,0,0,0,-10,7,0,2,0],'#fff5d9');
      } else {
        path([-9,0,-3,-3,0,-12,3,-3,9,0,3,3,0,11,-3,3],gold,ink);
        dot(0,0,2.5,light);
      }
      c.restore();
    }
    for (const o of [...map.details, ...map.objects]) {
      const x = o.x*sx, y = o.y*sy;
      if (o.kind === 'pine') {
        const h = (large ? 5.6 : 7)*o.scale;
        path([x-h*.67,y+1,x,y-h*1.5,x+h*.67,y+1,x,y+2],shadow);
        path([x-h*.52,y,x,y-h*1.5,x,y+1],accent);
        path([x-h*.4,y-h*.65,x,y-h*1.5,x+h*.35,y-h*.7,x,y-h*.88],light+'c8');
      } else if (o.kind === 'rock') {
        path([x-4,y,x-1,y-4,x+2,y-3,x+4,y,x,y+2],id?mid:'#55778f',shadow);
        path([x-4,y,x-1,y-4,x+2,y-3,x,y-2],id?accent:'#a9d7eb');
      } else if (o.kind==='fence' && id) {
        path([x-6,y,x+6,y],null,shadow,4);
        path([x-6,y-1,x+6,y-1],null,light+'9a',1.5);
      } else if (o.kind==='landmark') {
        emblem(x,y);
      } else if (o.kind === 'tower') {
        halo(x,y-8,24,'#ffc452c7');
        path([x-6,y+3,x-3,y-14,x+3,y-14,x+6,y+3],'#eddfc2',ink,1.6);
        path([x-5,y-11,x-5,y-17,x,y-21,x+5,y-17,x+5,y-11],'#ffb040',ink,1.5);
        dot(x,y-14,2.3,'#fffac0');
      } else if (['lodge','mill','garden'].includes(o.kind)) {
        path([x-7,y+3,x-7,y-5,x,y-11,x+7,y-5,x+7,y+3],'#754f43',ink,1.5);
        path([x-9,y-3,x,y-12,x+9,y-3],null,'#cae7ec',2.4);
        path([x-3,y-1,x+3,y-1],null,'#ffd685',2.3);
      }
    }
    if (large) {
      if (id && map.name) {
        const y = id===6 ? 13 : 16;
        label(map.name,200,y,14,'#ffedb7',shadow);
        const start = Math.max(37, c.measureText(map.name).width/2 + 9);
        for (const side of [-1,1]) {
          path([200+side*start,y,200+side*(start+23),y],null,gold);
          dot(200+side*start,y,2,gold);
        }
      }
      const labels = map.labels?.map(([name,x,y])=>[name,x*sx,y*sy]) ||
        [[t('霜松岭','Pine Ridge'),89,43],[t('北风隘口','North Pass'),289,45],
          [t('雪橇谷','Sled Vale'),63,278],[t('冰痕荒原','Ice Flats'),290,274]];
      for (const [name,x,y] of labels) {
        label(name,x,y,11.5,light,shadow+'e8');
      }
      // Brass north rose and bearings along the inner edge of the paper.
      dot(24,32,12,'#092839c9','#d2b374',1);
      for (let i=0; i<4; i++) {
        c.save(); c.translate(24,32); c.rotate(i*Math.PI/2);
        path([-3,0,0,-16,3,0],i ? '#bda373' : '#ffda80');
        path([-3,0,0,-16,0,0],'#fff1bf');
        c.restore();
      }
      dot(24,32,2.6,ink,gold);
      label('N',24,10,10,gold);
      for(let i=10; i<400; i+=10) {
        const n = i%50 ? 2 : 5;
        for (const y of [3,297]) path([i,y,i,y+(y===3?n:-n)],null,'#f7d99187',.8);
        if (i<300) for (const x of [3,397]) path([x,i,x+(x===3?n:-n),i],null,'#f7d99187',.8);
      }
    }
    c.strokeStyle = '#e0c48796';
    c.lineWidth = large ? 1 : 2;
    c.strokeRect(2.5,2.5,395,295);
    return {paper, map, large};
  }

  function draw(canvas, world, s, large = false) {
    const {map, hero, foes = [], npcs = [], safeZone = map.entry, tracked} = world;
    const sx = 400/map.width, sy = 300/map.height;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth*dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight*dpr));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    let layer = layers.get(canvas);
    if (!layer || layer.map !== map || layer.large !== large || layer.paper.width !== w || layer.paper.height !== h) {
      layer = landscape(canvas, map, large, sx, sy);
      layers.set(canvas, layer);
    }
    const c = canvas.getContext('2d');
    c.save();
    c.setTransform(1,0,0,1,0,0);
    c.drawImage(layer.paper,0,0);
    c.scale(w/400,h/300);
    const {path,dot,halo,label} = pen(c);
    const hx = hero.x*sx, hy = hero.y*sy;
    const k = large ? 1 : 1.7;
    if (safeZone) {
      const x = safeZone.x*sx, y = safeZone.y*sy, r = safeZone.r*sx;
      dot(x,y,r,'#00d76a43','#5effad',1.6*k);
      if (large && r>4) {
        c.setLineDash([1,4]); dot(x,y,r-3,null,'#bcffcc'); c.setLineDash([]);
      }
    }
    const beacons=map.beacons || [];
    const beacon = world.beacon || beacons[((s?.field?.round || 1)-1) % beacons.length];
    // Reserve space for pins before laying out the larger map's labels.
    const busy = [], npcHits = [];
    if (large) {
      busy.push([hx,hy,11,11,8]);
      if (tracked) busy.push([tracked.x*sx,tracked.y*sy,14,14,7]);
      if (beacon) busy.push([beacon.x*sx,beacon.y*sy-3,8,9,3]);
      if (map.tower) busy.push([map.tower.x*sx,map.tower.y*sy-10,7,11,2]);
    }
    for (const o of map.objects) {
      if (o.kind !== 'chest' || o.down) continue;
      if (large) busy.push([o.x*sx,o.y*sy,5,4,1]);
      c.save(); c.translate(o.x*sx,o.y*sy); c.scale(k,k);
      path([-5,3,-5,-2,-3,-4,3,-4,5,-2,5,3], '#b77137',ink,1.6);
      path([-4,-2,-2,-3,3,-3,4,-2,4,0,-4,0],'#ffb86a');
      path([0,0,0,1],null,'#fff1b1',2);
      c.restore();
    }
    if (map.region) for (const b of beacons) {
      if (b===beacon || (b.x===beacon?.x && b.y===beacon?.y)) continue;
      const x=b.x*sx, y=b.y*sy;
      dot(x,y,4*k,'#543627',gold,1.2*k);
      path([x-2*k,y+k,x,y-3*k,x+2*k,y+k],null,'#ffd483',1.5*k);
    }
    if (beacon) {
      c.save(); c.translate(beacon.x*sx,beacon.y*sy); c.scale(k,k);
      halo(0,-2,15,'#ff8838ee');
      path([0,5,-5,3,-6,-3,-3,-2,0,-11,4,-4,5,-5,6,1,3,5],'#ff7222',ink,1.6);
      path([-2,3,-3,0,-1,1,1,-5,3,1,1,4],'#fff6b1');
      c.restore();
    }
    for (const z of foes) {
      if (z.hp <= 0) continue;
      const x = z.x*sx, y = z.y*sy;
      if (large) busy.push([x,y,4,4,2]);
      if (z.kind === 'boss' || z.elite) {
        const r = 6*k;
        path([x-r,y,x,y-r,x+r,y,x,y+r],'#ff48ae',ink,1.7*k);
        dot(x,y,1.8*k,'#ffe1f6');
      } else dot(x,y,3*k,map.region===4 ? '#ff9399' : '#ff5357','#420f26',1.3*k);
    }
    for (const p of npcs) {
      const x = p.x*sx, y = p.y*sy;
      dot(x,y,5*k,'#ffe14e',ink,1.5*k);
      dot(x,y,1.8*k,'#7b460f');
      if (large) {
        busy.push([x,y,6,6,8]);
        npcHits.push({x,y,half:7,npc:p});
      }
    }
    if (large) for (const p of npcs) {
      const x = p.x*sx, y = p.y*sy;
      c.font = 'bold 12px ' + font;
      const half = c.measureText(p.name).width/2 + 2;
      const side = x<200 ? -1 : 1, above = y<150 ? -1 : 1;
      let best = Infinity, tx, ty;
      for (const [a,b] of [[0,above],[side,0],[0,-above],[-side,0],
          [side,above],[side,-above],[-side,above],[-side,-above]]) {
        const px = Math.max(half+5,Math.min(395-half,x+a*(half+8)));
        const py = Math.max(13,Math.min(287,y+b*15));
        let score = 0;
        for (const [cx,cy,rx,ry,weight] of busy) {
          const ox = rx+half-Math.abs(cx-px), oy = ry+8-Math.abs(cy-py);
          if (ox>0 && oy>0) score += Math.min(ox,oy)*weight;
        }
        if (score<best) { best=score; tx=px; ty=py; }
        if (!score) break;
      }
      busy.push([tx,ty,half,8,10]);
      npcHits.push({x:tx,y:ty,half,npc:p});
      label(p.name,tx,ty,12,'#fff3aa');
    }
    if (tracked) {
      const x = tracked.x*sx, y = tracked.y*sy, r = large ? 10 : 15;
      dot(x,y,r,null,ink,3.5*k);
      dot(x,y,r,null,gold,1.9*k);
      for (const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        path([x+a*(r-2),y+b*(r-2),x+a*(r+4),y+b*(r+4)],null,'#fff5aa',2*k);
      }
    }
    c.translate(hx,hy);
    c.rotate(Math.atan2(hero.dy || 0,hero.dx || 0));
    c.scale(k,k);
    halo(0,0,17,'#00eaffc2');
    const arrow = [10,0,-7,-7,-4,0,-7,7];
    path(arrow,'#28edff','#051834',4);
    path([-4,0,10,0,-7,7],'#0384ff');
    path([...arrow,10,0],null,ice,1.5);
    c.restore();

    // The dialog can move after drawing (scrolling, keyboard or animation).
    // Resolve the CSS rectangle on tap so neither DPR nor scroll offsets leak in.
    return (clientX,clientY) => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return null;
      const x = (clientX-box.left)/box.width, y = (clientY-box.top)/box.height;
      if (!(x>=0 && x<=1 && y>=0 && y<=1)) return null;
      // Labels can sit away from their pin. Either tap reaches the same NPC.
      const hit = npcHits.find(p=>Math.abs(x*400-p.x)<=p.half && Math.abs(y*300-p.y)<=8);
      if (hit) return hit.npc;
      return {x:x*map.width,y:y*map.height};
    };
  }

  window.PatrolAtlas = {draw};
})();
