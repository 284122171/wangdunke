// 冰海领航 – each buoy occupies one bit, so even the largest chart has at
// most 49 × 8 states. The hint and the score use the very same sailing rule.
(() => {
  'use strict';
  const en = typeof harborEnglish !== 'undefined' && harborEnglish;
  const t = (zh, eng) => en ? eng : zh;
  const charts = [
    ['..#..','.....','...#L','.#.#.','.S...'],
    ['..#..','...#.','.#S..','.....','L.#..'],
    ['....#','..#..','.S.#.','.#..L','.....'],
    ['..#..','..o..','..S#.','.L...','#....'],
    ['......','..#.S.','#..#..','.....#','o.L...','..##..'],
    ['#....o','......','.....#','#.....','....#L','..S...'],
    ['..#.o.','..S...','....#.','.#....','.....L','##.o.#'],
    ['..#o..','##....','...S.#','L#....','...#..','#..o..'],
    ['L..#..','.S.#.o','......','..#..o','#...##','#...#.'],
    ['###...o','...S...','....##.','#.o....','......L','o.....#','..#..#.'],
    ['..##...','......o','o..#o.#','S#.....','.....##','..#L...','.......'],
    ['.L.##o.','.......','o##S...','.......','...#..#','#..###.','#o.....']
  ];
  const directions = [
    [t('左','left'),-1, 0,'ArrowLeft','a'], [t('上','up'),0,-1,'ArrowUp','w'],
    [t('下','down'), 0, 1,'ArrowDown','s'], [t('右','right'),1, 0,'ArrowRight','d']
  ];

  function chart(index) {
    const rows = charts[index];
    return readChart(rows.join(''),rows.length);
  }

  function readChart(cells,n) {
    const buoys = [...cells].flatMap((c,i) => c === 'o' ? [i] : []);
    return {
      cells, n, buoys, light:cells.indexOf('L'),
      origin:{pos:cells.indexOf('S'), missing:(1 << buoys.length)-1}
    };
  }

  function sail(board, state, dir) {
    const {n, cells, buoys, light} = board;
    const [,dx,dy] = directions[dir];
    let {pos,missing} = state;
    for (;;) {
      const x = pos%n + dx, y = Math.floor(pos/n) + dy;
      if (x < 0 || x >= n || y < 0 || y >= n || cells[y*n+x] === '#') break;
      pos = y*n+x;
      const buoy = buoys.indexOf(pos);
      if (buoy >= 0) missing &= ~(1 << buoy);
      if (!missing && pos === light) break;
    }
    return pos === state.pos ? null : {pos,missing};
  }

  function solve(board, from = board.origin) {
    const queue = [{state:from, path:[]}], seen = new Set();
    for (const {state,path} of queue) {
      if (state.pos === board.light && !state.missing) return path;
      const key = state.pos + board.cells.length * state.missing;
      if (seen.has(key)) continue;
      seen.add(key);
      for (let d = 0; d < directions.length; d++) {
        const next = sail(board,state,d);
        if (next) queue.push({state:next, path:[...path,d]});
      }
    }
    return null;
  }

  // Slides need not be reversible. Walk the state graph backwards from the
  // lit beacon to reject charts that strand players after a wrong turn.
  function recoverable(board) {
    const key = s => s.pos + board.cells.length * s.missing;
    const queue = [board.origin], incoming = new Map([[key(board.origin),[]]]);
    for (const s of queue) {
      if (key(s)===board.light) continue;
      for (let dir=0; dir<4; dir++) {
        const next = sail(board,s,dir);
        if (!next) continue;
        const k = key(next);
        if (!incoming.has(k)) {
          incoming.set(k,[]);
          queue.push(next);
        }
        incoming.get(k).push(key(s));
      }
    }
    const safe = new Set([board.light]);
    for (const k of safe) for (const p of incoming.get(k)) safe.add(p);
    return safe.size===incoming.size;
  }

  function dailyChart(day) {
    // A week builds from a short open-water run to three signals in a maze.
    // Use only the game day as a seed, so ranking up never alters today's map.
    const tier = (day-1)%7;
    const n = [5,5,6,6,6,7,7][tier], signals = [0,1,1,2,2,2,3][tier];
    let seed = Math.imul(day,0x9e3779b1) >>> 0;
    const pick = length => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return Math.floor(seed/4294967296*length);
    };
    let best, distance = Infinity;
    for (let attempt=0; attempt<48; attempt++) {
      const cells = Array(n*n).fill('.'), spaces = [...cells.keys()];
      const tiles = 'SL'+'o'.repeat(signals)+'#'.repeat(Math.floor(n*n/6)+pick(3));
      for (const tile of tiles) cells[spaces.splice(pick(spaces.length),1)[0]] = tile;
      const candidate = readChart(cells.join(''),n);
      const route = solve(candidate);
      if (!route || route.length<3 || route.length>15) continue;
      const diff = Math.abs(route.length-(tier+3));
      if (diff>=distance || !recoverable(candidate)) continue;
      if (diff<=1) return candidate;
      best = candidate;
      distance = diff;
    }
    return best || chart(tier+2);
  }

  // One map square is 64 SVG units. Symbols share the same lighting direction.
  const art = `
    <defs>
      <linearGradient id="itOcean" x2=".7" y2="1">
        <stop stop-color="#0d728e"/><stop offset=".45" stop-color="#075171"/><stop offset="1" stop-color="#062f56"/>
      </linearGradient>
      <linearGradient id="itIce" x2=".2" y2="1">
        <stop stop-color="#ffffff"/><stop offset=".45" stop-color="#b1eeff"/><stop offset="1" stop-color="#67bddf"/>
      </linearGradient>
      <linearGradient id="itRed" x2=".2" y2="1">
        <stop stop-color="#ffd880"/><stop offset=".4" stop-color="#ff6346"/><stop offset="1" stop-color="#ae1d28"/>
      </linearGradient>
      <linearGradient id="itGold">
        <stop stop-color="#b26320"/><stop offset=".35" stop-color="#fffaca"/><stop offset=".64" stop-color="#ffc84e"/><stop offset="1" stop-color="#a44c18"/>
      </linearGradient>
      <radialGradient id="itBeam">
        <stop stop-color="#fffac7"/><stop offset=".38" stop-color="#ffc126" stop-opacity=".75"/><stop offset="1" stop-color="#ffae00" stop-opacity="0"/>
      </radialGradient>
      <pattern id="itRipple" width="64" height="64" patternUnits="userSpaceOnUse">
        <path d="M13 14q4-3 9 0t8 0M34 43q4-3 10 0t8 0M32 48l4 0" fill="none" stroke="#d2ffff" opacity=".17" stroke-width="2" stroke-linecap="round"/>
        <path d="M64 0H0V64" stroke="#8dd9f9" opacity=".31" stroke-width="2" fill="none"/>
      </pattern>
      <g id="itBerg" stroke-linejoin="round">
        <path d="M4 25 10 46 27 59 45 55 60 44 58 20" fill="#3482c0" stroke="#063961" stroke-width="4"/>
        <path d="M4 25 10 46 27 59 46 55 60 44 58 20 31 11Z" fill="#468fc9"/>
        <path d="M5 26 25 38 27 59 13 49ZM41 32 39 56 44 54 53 33Z" fill="#84cbef"/>
        <path d="M4 26 14 12 37 5 57 15 59 32 43 44 23 45Z" fill="url(#itIce)" stroke="#efffff" stroke-width="2.5"/>
        <path d="M6 24 22 30 31 10 14 14ZM32 13 43 28 55 21 39 9Z" fill="#efffff"/>
        <path d="M33 20 30 31 37 36 24 33Z" fill="#639dca" opacity=".64"/>
        <path d="M8 52q22 18 48 0" fill="none" stroke="#5ac9ed" stroke-width="2" opacity=".64"/>
      </g>
      <g id="itShip" stroke-linejoin="round">
        <ellipse cx="32" cy="51" rx="31" ry="8" fill="#66e6fd" opacity=".47"/>
        <path d="M1 31 60 26 50 50Q31 57 9 51Z" fill="#532034" stroke="#031827" stroke-width="3"/>
        <path d="M4 33 59 28 49 46Q31 52 9 48Z" fill="url(#itRed)"/>
        <path d="M5 32 58 28" fill="none" stroke="#fff3c9" stroke-width="4"/>
        <path d="M11 30 12 17 23 17 23 12 42 12 46 29Z" fill="#ffe2ac" stroke="#512f2a" stroke-width="2"/>
        <path d="M16 17V5H24V17M21 13H44" stroke="#87251e" stroke-width="3" fill="#ff6b48"/>
        <path d="M26 17H42L44 24H26Z" fill="#164262"/><path d="M34 16V25" stroke="#fff" stroke-width="2"/>
        <path d="M14 10H25M13 18H23M22 10H44" stroke="#fff" stroke-width="3"/>
        <path d="M8 39h15m-11 4h9" stroke="#ffd699" stroke-width="2"/>
        <circle cx="43" cy="38" r="3.6" fill="#ffe8aa" stroke="#692323" stroke-width="1.6"/>
        <path d="M2 51 18 56H43L61 49M11 58l9 2" fill="none" stroke="#d8fbff" stroke-width="2.7" stroke-linecap="round"/>
      </g>
      <g id="itLight" stroke="#51381f" stroke-width="1.5">
        <ellipse cx="32" cy="55" rx="24" ry="6" fill="url(#itIce)" stroke="#84d9eb"/>
        <path d="M24 28 16 53Q30 59 48 53L40 28Z" fill="#1c636e"/>
        <path d="M24 30 19 52 28 53 29 31" fill="#318495" stroke="none"/>
        <path d="M27 56V46Q32 39 37 46V56Z" fill="#ffb331"/>
        <path d="M32 17V2L47 7 32 10" fill="#e9562b"/>
        <rect x="19" y="16" width="26" height="16" rx="3" fill="#ffb431"/>
        <path d="M13 33H51V37H13ZM15 17 32 8 49 17Z" fill="url(#itGold)"/>
        <path d="M24 17V31M40 17V31" fill="none" stroke-width="2.5"/>
        <rect x="28" y="20" width="8" height="10" fill="#ffffc9" stroke="none"/>
      </g>
      <g id="itSignal">
        <circle cx="32" cy="31" r="30" fill="url(#itBeam)"/>
        <ellipse cx="32" cy="45" rx="21" ry="8" fill="url(#itRed)" stroke="#6c3722" stroke-width="2"/>
        <path d="M18 41v9M46 41v9" stroke="#fffbdf" stroke-width="5"/>
        <rect x="23" y="20" width="18" height="23" rx="5" fill="#ffb320" stroke="#774223" stroke-width="2.5"/>
        <path d="M19 22 32 11 45 22Z" fill="url(#itGold)" stroke="#7a3303" stroke-width="2"/>
        <path d="M32 21 34 29 40 31 34 33 32 40 30 33 24 31 30 29Z" fill="#ffffc6"/>
        <path d="M14 51q16 11 36 0" stroke="#88ebff" stroke-width="2" fill="none"/>
      </g>
    </defs>`;

  const css = `
    #content .ice-game {display:grid;gap:9px;justify-items:center;color:#d6f2ff;line-height:1.36}
    #content .ice-game > * {margin:0}
    #content .ice-stat {display:flex;justify-content:space-between;align-items:center;width:100%;font-size:.86em;font-weight:700}
    #content .ice-stat b {color:#ffe396}
    #content .ice-game[lang=en] .ice-stat {flex-wrap:wrap;gap:3px 6px}
    #content .ice-game[lang=en] .ice-course {min-height:2.72em;display:grid;align-items:center}
    #content .ice-sea {display:block;touch-action:none;width:min(100%,max(212px,49dvh));height:auto;cursor:pointer;border-radius:16px;
      border:3px solid transparent;background:var(--rim);box-shadow:0 3px 6px #00152c;outline:1px solid #835220}
    #content .ice-course {font-size:.85em;text-align:center;color:#cfe9fc}
    #content .ice-answer {color:#ffe69a;font-weight:700}
    #content .ice-game section {display:grid;width:100%;gap:8px;grid-template-columns:repeat(4,1fr)}
    #content .ice-game aside {display:grid;width:100%;gap:8px;grid-template-columns:repeat(3,1fr)}
    #content .ice-game button {padding:6px;min-height:40px;font-size:.93em}
    #content .ice-game button[disabled] {opacity:.5}
    #content .ice-game button svg {width:1.7em;height:1.7em;color:#b3eeff}
    #content .ice-game .gold svg {color:#602f00}
    #content .ice-game .ice-dark {filter:grayscale(.85) brightness(.69)}
    #content .ice-boat {transition:transform .21s ease-out;pointer-events:none}
    @media(min-width:480px) and (max-height:500px) {
      #content .ice-game {grid-template-columns:48% 1fr;align-items:center;gap:6px}
      #content .ice-sea {grid-column:1;grid-row:1/5;width:min(100%,61dvh)}
      #content .ice-game section {gap:5px}
      #content .ice-game aside {gap:5px}
      #content .ice-game section button {padding:2px}
      #content .ice-course {font-size:.93em}
    }
    @media(prefers-reduced-motion:reduce){#content .ice-boat {transition:none}}
  `;

  function start(root, stage, win) {
    return play(root,chart(stage),t('第 '+(stage+1)+' 关','Level '+(stage+1)),win);
  }

  function daily(root, day, win, rank) {
    return play(root,dailyChart(day),t('第 '+day+' 天','Day '+day),win);
  }

  function play(root, board, title, win) {
    const {n,cells,buoys,origin,light} = board;
    const unit = 64, size = unit*n, best = solve(board).length;
    const xy = p => [(p%n)*unit,Math.floor(p/n)*unit];
    const symbol = (id,p) => `<use href="#it${id}" x="${xy(p)[0]}" y="${xy(p)[1]}"/>`;
    const history = [origin];
    let pointer, timer, finished = false;
    const controls = directions.map(([label,dx,dy],i) => `
      <button class="cyan" data-sail="${i}" aria-label="${t('向'+label+'航行','Sail '+label)}">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 12 17 12V4L30 16 17 28V20H3Z"
          fill="currentColor" transform="rotate(${Math.atan2(dy,dx)*180/Math.PI} 16 16)"/></svg>
      </button>`).join('');
    root.innerHTML = `<style>${css}</style><div class="ice-game" lang="${t('zh-CN','en')}">
      <div class="ice-stat"><b>${title}</b><span class="ice-steps"></span><span>${t('三星 ≤ '+best+' 步','★★★ ≤ '+best+' moves')}</span></div>
      <svg class="ice-sea" viewBox="0 0 ${size} ${size}" role="img" aria-label="${t('航道','Sea chart')}">
        ${art}
        <rect width="100%" height="100%" fill="url(#itOcean)"/>
        <rect width="100%" height="100%" fill="url(#itRipple)"/>
        ${[...cells].map((c,p)=>c==='#'?symbol('Berg',p):'').join('')}
        <g class="ice-dynamic"></g><g class="ice-boat">${symbol('Ship',0)}</g>
      </svg>
      <div class="ice-course" aria-live="polite"></div>
      <section>${controls}</section>
      <aside><button class="navBtn" data-sail="reset">${t('重开','Reset')}</button>
        <button class="navBtn" data-sail="undo">${t('撤回','Undo')}</button>
        <button class="navBtn" data-sail="hint">${t('提示','Hint')}</button></aside>
    </div>`;
    const find = sel => root.querySelector(sel);
    const sea = find('.ice-sea'), hint = find('.ice-course'), boat = find('.ice-boat');
    const buttons = [...root.querySelectorAll('section [data-sail]')];
    const current = () => history[history.length-1];

    function render(message) {
      const {pos,missing} = current();
      const [x,y] = xy(pos), [lx,ly] = xy(light);
      boat.style.transform = `translate(${x}px,${y}px)`;
      const needed = buoys.filter((p,i)=>missing&(1<<i));
      const stops = directions.map((_,i) => sail(board,current(),i));
      const route = stops.map((end,i)=>{
        buttons[i].disabled = !end || finished;
        if (!end || finished || end.pos===light || needed.includes(end.pos)) return '';
        const [a,b] = xy(end.pos);
        return `<circle cx="${a+32}" cy="${b+32}" r="5.5" fill="#a3f1ff" fill-opacity=".35" stroke="#a3f1ff" stroke-width="2"/>`;
      }).join('');
      find('.ice-dynamic').innerHTML = (missing ? '' :
        `<circle cx="${lx+32}" cy="${ly+26}" r="45" fill="url(#itBeam)"/>`) +
        `<g class="${missing?'ice-dark':''}">${symbol('Light',light)}</g>`+
        needed.map(p=>symbol('Signal',p)).join('')+route;

      const moves = history.length-1;
      find('.ice-steps').textContent = t('已走 '+moves+' 步',moves+(moves===1?' move':' moves'));
      find('[data-sail="undo"]').disabled = history.length===1 || finished;
      hint.textContent = message || (missing ?
        t('先经过浮标点灯，还差 '+needed.length+' 座。再驶向灯塔。',
          'Pass '+needed.length+(needed.length===1?' more buoy':' more buoys')+' to light the lighthouse. Then sail to it.') :
        t('滑动或点箭头，遇冰或边界停。驶向灯塔！',
          'Swipe or tap arrows to reach the lighthouse. Ice and edges stop you.'));
      hint.classList.toggle('ice-answer', Boolean(message));
      sea.setAttribute('aria-label',en ?
        `Ship at row ${y/unit+1}, column ${x/unit+1}. Lighthouse at row ${ly/unit+1}, column ${lx/unit+1}. Buoys left ${needed.length}.` :
        `船在第 ${y/unit+1} 行第 ${x/unit+1} 列，灯塔在第 ${ly/unit+1} 行第 ${lx/unit+1} 列，还差 ${needed.length} 座浮标`);
    }

    function command(input) {
      if (finished) return;
      buttons.forEach(btn=>btn.classList.replace('gold','cyan'));
      if (input === 'undo') {
        if (history.length>1) history.pop();
      } else if (input === 'reset') {
        history.length=1;
      } else if (input === 'hint') {
        const path = solve(board,current());
        if (!path) return render(t('前路不通，请撤回上一步。','No way through. Undo your last move.'));
        buttons[path[0]].classList.replace('cyan','gold');
        const way = directions[path[0]][0];
        return render(t('向'+way+'航行，最快还需 '+path.length+' 步。',
          'Sail '+way+'. Shortest route is '+path.length+(path.length===1?' move.':' moves.')));
      } else {
        const next = sail(board,current(),Number(input));
        if (!next) return render(t('这个方向被挡住了，请换个方向。','Blocked. Try another direction.'));
        history.push(next);
        if (next.pos===light && !next.missing) {
          finished=true;
          render(t('已抵达灯塔！','You reached the lighthouse!'));
          const extra = history.length-1-best;
          timer = setTimeout(()=>win(extra===0?3:extra<=2?2:1),300);
          return;
        }
      }
      render();
    }

    const controller = new AbortController();
    const opts = {signal:controller.signal};
    root.addEventListener('click',e=>{
      const btn = e.target.closest('[data-sail]');
      if (btn) command(btn.dataset.sail);
    },opts);
    document.addEventListener('keydown',e=>{
      if (e.altKey || e.metaKey || e.ctrlKey || !root.isConnected) return;
      const d = directions.findIndex(([, , ,key,letter])=>e.key===key || e.key.toLowerCase()===letter);
      if (d<0) return;
      e.preventDefault();
      if (!e.repeat) command(d);
    },opts);
    sea.addEventListener('pointerdown',e=>{
      if (!e.isPrimary || e.button!==0) return;
      pointer = e;
      sea.setPointerCapture(e.pointerId);
    },opts);
    sea.addEventListener('pointercancel',()=>{pointer=null;},opts);
    sea.addEventListener('pointerup',e=>{
      if (!pointer || pointer.pointerId!==e.pointerId) return;
      let dx = e.clientX-pointer.clientX, dy = e.clientY-pointer.clientY;
      pointer = null;
      if (Math.hypot(dx,dy)<12) {
        // A tap on a course dot, water tile or lighthouse chooses the dominant axis.
        const area = sea.getBoundingClientRect(), [x,y] = xy(current().pos);
        dx = e.clientX-area.left-(x+32)/size*area.width;
        dy = e.clientY-area.top-(y+32)/size*area.height;
        if (Math.hypot(dx,dy)<12) return;
      }
      command(Math.abs(dx)>Math.abs(dy) ? (dx>0?3:0) : (dy>0?2:1));
    },opts);

    render();
    return () => {
      finished=true;
      clearTimeout(timer);
      controller.abort();
      root.replaceChildren();
    };
  }
  if (typeof window !== 'undefined') window.iceTrial = {name:t('冰海领航','Ice Pilot'), count:charts.length, start, daily};
  if (typeof module !== 'undefined') module.exports = {chart, dailyChart, sail, solve, count:charts.length};
})();
