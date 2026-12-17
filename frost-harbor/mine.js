// Six by six match game. Board coordinates are row-major, frost stays on the rock.
(() => {
  'use strict';
  const en = typeof harborEnglish !== 'undefined' && harborEnglish;
  const t = (zh, eng) => en ? eng : zh;
  const size = 6, length = size * size;
  const icons = ['gem', 'food', 'wood', 'coal', 'compass', 'helm'];
  const labels = en ? ['Gem', 'Food', 'Wood', 'Coal', 'Compass', 'Helm'] : ['冰晶', '口粮', '木材', '煤炭', '罗盘', '船舵'];
  const pockets = [7, 10, 25, 28];
  const heart = [8, 9, 13, 14, 15, 16, 19, 20, 21, 22, 26, 27];
  const wall = [6, 7, 8, 9, 10, 11, 24, 25, 26, 27, 28, 29];
  const ring = [1, 2, 3, 4, 6, 12, 18, 24, 11, 17, 23, 29, 31, 32, 33, 34];
  // Name, moves, variety, collection targets, icy squares.
  const stages = [
    [t('浅蓝矿脉', 'Blue Vein'), 12, 4, {gem: 9}],
    [t('补给小径', 'Supply Trail'), 14, 4, {food: 12, wood: 9}],
    [t('旧煤仓', 'Coal Pit'), 15, 5, {coal: 12, gem: 9}],
    [t('薄冰窟', 'Ice Cave'), 16, 4, {wood: 15}, pockets],
    [t('迷航暗礁', 'Blind Reef'), 17, 5, {compass: 15, coal: 12}],
    [t('冰封裂谷', 'Frozen Rift'), 18, 5, {food: 15}, wall],
    [t('沉船走廊', 'Shipwreck'), 20, 6, {helm: 12, wood: 12}],
    [t('蓝焰地心', 'Blue Flame'), 19, 5, {gem: 21, coal: 15}, heart],
    [t('遗失的航线', 'Lost Route'), 22, 6, {compass: 15, helm: 12}, pockets],
    [t('永冻回廊', 'Frost Hall'), 23, 5, {coal: 21}, ring],
    [t('船长密藏', 'Hidden Hoard'), 25, 6, {helm: 15, gem: 15}, wall],
    [t('极光宝库', 'Aurora Vault'), 28, 6, {gem: 18, compass: 15}, ring]
  ];
  const col = i => i % size;
  const row = i => Math.floor(i / size);
  const adjacent = (a, b) => Math.abs(col(a) - col(b)) + Math.abs(row(a) - row(b)) === 1;
  const swap = (b, a, c) => { [b[a], b[c]] = [b[c], b[a]]; };

  function matches(board) {
    const hit = new Set();
    let bonus = 0;
    for (const step of [1, size]) {
      for (let line = 0; line < size; line++) {
        const base = step === 1 ? line * size : line;
        for (let i = 0; i < size;) {
          const type = board[base + i * step];
          let j = i + 1;
          while (j < size && board[base + j * step] === type) j++;
          if (j - i >= 3) {
            bonus = Math.max(bonus, j - i);
            if (j - i >= 5) board.forEach((v, n) => { if (v === type) hit.add(n); });
            else if (j - i === 4) for (let n = 0; n < size; n++) hit.add(base + n * step);
            else for (let n = i; n < j; n++) hit.add(base + n * step);
          }
          i = j;
        }
      }
    }
    return { hit, bonus };
  }

  function hint(s) {
    let best = null, score = 0;
    const b = s.board;
    for (let i = 0; i < length; i++) {
      for (const j of [i + 1, i + size]) {
        if (j >= length || !adjacent(i, j) || b[i] === b[j]) continue;
        swap(b, i, j);
        const {hit} = matches(b);
        let value = hit.size;
        for (const n of hit) {
          if (s.ice.has(n)) value += 5;
          if (s.left[icons[b[n]]] > 0) value += 2;
        }
        swap(b, i, j);
        if (value > score) { best = [i, j]; score = value; }
      }
    }
    return best;
  }

  function shuffle(s) {
    const b = s.board;
    do {
      for (let i = 0; i < length; i++) {
        // Choose only colors that do not clear themselves on spawn.
        const colors = icons.slice(0, s.colors).map((_, j) => j).filter(c =>
          !(col(i) >= 2 && b[i-2] === c && b[i-1] === c) &&
          !(row(i) >= 2 && b[i-size] === c && b[i-2*size] === c));
        b[i] = colors[Math.floor(Math.random() * colors.length)];
      }
    } while (!hint(s));
  }

  function create(stage, stats = {}) {
    const [title, moves, colors, goals, ice = []] = stages[stage];
    const bonus = Number.isInteger(stats.mining) ? Math.max(0, Math.min(5, stats.mining)) : 0;
    const s = {title, moves: moves + bonus, bonus, colors, goals: {...goals}, ice: new Set(ice), board: [], shuffles: 2};
    if (ice.length) s.goals.ice = ice.length;
    s.left = {...s.goals};
    // Mining upgrades add turns without raising the original star thresholds.
    s.gold = Math.ceil(moves * 0.3);
    s.silver = Math.ceil(moves * 0.12);
    shuffle(s);
    return s;
  }

  function clear(s, hit) {
    for (const i of hit) {
      const key = icons[s.board[i]];
      if (s.left[key]) s.left[key]--;
      if (s.ice.delete(i)) s.left.ice--;
    }
    const drop = Array(length).fill(0);
    for (let c = 0; c < size; c++) {
      let gap = 0;
      for (let i = length - size + c; i >= 0; i -= size) {
        if (hit.has(i)) gap++;
        else if (gap) {
          s.board[i + gap * size] = s.board[i];
          drop[i + gap * size] = gap;
        }
      }
      for (let i = 0; i < gap; i++) {
        s.board[c + i * size] = Math.floor(Math.random() * s.colors);
        drop[c + i * size] = gap;
      }
    }
    return drop;
  }

  const complete = s => Object.values(s.left).every(n => !n);
  const stars = s => s.moves >= s.gold ? 3 : s.moves >= s.silver ? 2 : 1;

  const css = `
  .mineGame {text-align:center;font-size:14px;container-type:inline-size}
  .mineGame .mineTop,.mineGame .mineActions,.mineGame .mineGoals,.mineGame .mineRow {display:flex;align-items:center;gap:6px}
  .mineGame .mineTop {justify-content:space-between;color:#ffe5a1;font-weight:800;font-size:1.06em;margin-bottom:6px}
  .mineGame .mineStars {color:#ffda7d;font-size:.86em;font-weight:600}
  .mineGame .mineBoost {color:#80f6c1;font-size:.82em;white-space:nowrap}
  .mineGame .mineGoals {background:linear-gradient(180deg,#051929,#0b2a42);border:1px solid #305d77;border-radius:12px;
    padding:4px 7px;justify-content:space-around;gap:2px;margin-bottom:9px;font-size:clamp(12px,4.4cqw,17px);font-variant-numeric:tabular-nums}
  .mineGame .mineRow {font-weight:900;gap:3px}
  .mineGame .mineRow .art {width:1.92em;filter:drop-shadow(0 2px 1px #0009)}
  .mineGame .mineCount {color:#ffde8b;flex:none;display:grid;line-height:1.07;padding-right:8px;border-right:1px solid #3a5975}
  .mineGame .mineCount b {font-size:1.58em}
  .mineGame .mineCount span {font-size:.78em;letter-spacing:.16em}
  .mineGame .mineSnow {color:#c9fbff;font-size:1.55em;text-shadow:0 0 7px #00bbff}
  .mineGame .mineBoard {display:grid;grid-template-columns:repeat(6,1fr);width:min(100%,max(255px,54dvh));margin:auto;
    padding:5px;gap:3px;overflow:hidden;background:linear-gradient(#133f53,#021426) padding-box,var(--rim) border-box;
    box-shadow:inset 0 0 0 2px #00142d,0 3px 7px #0009;border:2px solid transparent;border-radius:14px;
    touch-action:none;user-select:none}
  .mineGame .minePiece {display:grid;place-items:center;position:relative;aspect-ratio:1;min-width:0;touch-action:none;
    border-radius:18%;background:radial-gradient(circle at 45% 42%,var(--tint),#081e39 102%);
    box-shadow:inset 0 1px 1px #bde7ff80,inset 0 -3px 3px #03102084,0 1px 1px #010b1d}
  .mineGame .minePiece .art {position:absolute;width:82%;filter:drop-shadow(0 2px 2px #001329a8)}
  .mineGame .minePiece[aria-pressed=true] {z-index:1;box-shadow:inset 0 0 0 3px #fff3a5,0 0 9px #fcb835;filter:brightness(1.3)}
  .mineGame .minePiece:focus-visible {outline-offset:-2px}
  .mineGame .minePiece.frost:after {content:'❄';position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px #b0efff,inset 0 0 9px 2px #68ddff;
    background:linear-gradient(130deg,#95e6ff24 45%,#aeebff66 46% 52%,#82d8ef20 53%);text-align:right;color:white;text-shadow:0 0 2px #003fab;
    font-size:clamp(13px,5cqw,20px);padding:0 3px}
  .mineGame .minePiece.suggest {box-shadow:inset 0 0 0 3px #8affd9,0 0 7px #18d0a9;animation:mineHint .62s ease-in-out infinite alternate}
  .mineGame .minePiece.crack {animation:mineCrush .17s ease-in forwards}
  .mineGame .minePiece.fall .art {animation:mineFall .18s ease-out}
  .mineGame .minePiece.exchange .art {animation:mineSwap .12s ease-in-out forwards;z-index:1}
  .mineGame .minePiece.returning .art {animation:mineSwapBack .12s ease-in-out;z-index:1}
  .mineGame .mineMsg {font-size:clamp(12px,4.35cqw,15px);line-height:2.3;min-height:2.3em;color:#d0ebff}
  .mineGame .mineMsg.prize {color:#ffe694;text-shadow:0 0 10px #ffa828aa;font-weight:900}
  .mineGame .mineActions {padding-bottom:3px;justify-content:center}
  .mineGame .mineActions button {flex:1;min-width:0;padding:.48em .2em;min-height:39px;gap:3px}
  .mineGame .mineActions .art {width:1.45em}
  .mineGame .mineActions .gold {flex:auto!important}
  .mineGame[lang=en] .mineTop {font-size:clamp(12px,4.65cqw,15px);flex-wrap:wrap;row-gap:2px}
  .mineGame[lang=en] .mineStars {font-size:.92em}
  .mineGame[lang=en] .mineCount span {letter-spacing:0}
  .mineGame[lang=en] .mineMsg {line-height:1.4;min-height:3.35em;display:grid;place-items:center}
  #content .mineGame[lang=en] .mineActions button {padding-inline:.18em;font-size:clamp(12px,4.8cqw,15px);gap:3px}
  @media(min-width:480px) and (max-height:520px) {
    .mineGame[lang=en] {display:grid;grid-template-columns:47% 1fr;align-items:center;column-gap:8px}
    .mineGame[lang=en] .mineBoard {grid-row:1/5;grid-column:1;width:min(100%,65dvh);gap:3px;padding:3px}
    .mineGame[lang=en] .mineTop {font-size:12px}
    .mineGame[lang=en] .mineGoals {font-size:11px;padding:3px;margin:0}
    .mineGame[lang=en] .mineRow .art {width:1.55em}
    .mineGame[lang=en] .mineMsg {font-size:12px;min-height:4.4em}
    .mineGame[lang=en] .mineActions {gap:4px}
    .mineGame[lang=en] .mineActions .art {display:none}
    #content .mineGame[lang=en] .mineActions button {font-size:12px}
    #content .mineGame[lang=en] [data-mine=mix] {flex:1.5}
  }
  @keyframes mineCrush {38%{filter:brightness(2);scale:1.06}100%{opacity:0;scale:.23}}
  @keyframes mineSwap {to{translate:var(--dx) var(--dy)}}
  @keyframes mineSwapBack {from{translate:var(--dx) var(--dy)}}
  @keyframes mineFall {from{translate:0 var(--fall)}}
  @keyframes mineHint {to{filter:brightness(1.62)}}
  @media(prefers-reduced-motion:reduce){.mineGame * {animation:none!important;transition:none!important}}
  `;

  function start(root, stage, win, rank, stats = {}) {
    const art = window.harborArt;
    const play = name => window.harborAudio?.play(name);
    const game = document.createElement('section');
    game.className = 'mineGame';
    game.lang = t('zh-CN', 'en');
    game.innerHTML = `<style>${css}</style><div class="mineTop"></div><div class="mineGoals"></div>
      <div class="mineBoard" role="group" aria-label="${t('矿洞棋盘', 'Gem Mine board')}"></div>
      <div class="mineMsg" role="status"></div><div class="mineActions"></div>`;
    root.replaceChildren(game);
    const top = game.querySelector('.mineTop'), goals = game.querySelector('.mineGoals');
    const board = game.querySelector('.mineBoard'), msg = game.querySelector('.mineMsg');
    const actions = game.querySelector('.mineActions');
    const tiles = icons.map(art), tints = ['#128ccd','#a04037','#a1622d','#695c9a','#197665','#985785'];
    const cells = Array.from({length}, (_, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.index = i;
      board.append(button);
      return button;
    });
    let s, selected, gesture, locked, failed, timer, dead = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!root.closest('.still');
    function after(ms, fn) {
      timer = setTimeout(() => { if (!dead) fn(); }, reduced ? 0 : ms);
    }
    function say(text, prize = false) {
      msg.textContent = text;
      msg.classList.toggle('prize', prize);
    }
    function busy(on) {
      locked = on;
      board.setAttribute('aria-busy', String(on));
      for (const button of actions.children) {
        button.disabled = on || (button.dataset.mine === 'mix' && !s.shuffles);
      }
    }
    function status() {
      const rank = stars(s);
      const left = rank === 3 ? s.gold : s.silver;
      const condition = rank === 1 ? t('完成目标', 'Meet goals') : t('需余 ' + left + ' 步', 'Keep ' + left + ' moves');
      const boost = s.bonus ? `<span class="mineBoost">${t('采矿 +' + s.bonus + ' 步', '+' + s.bonus + ' moves')}</span>` : '';
      top.innerHTML = `<span>${t('第 ' + (stage+1) + ' 关', stage+1)} · ${s.title}</span>${boost}<span class="mineStars">${'★'.repeat(rank)} ${condition}</span>`;
      goals.innerHTML = `<div class="mineCount"><b${s.moves <= 3 ? ' class="bad"' : ''}>${s.moves}</b><span>${t('步数', 'Moves')}</span></div>` +
        Object.entries(s.goals).map(([k, n]) => {
          const icon = k === 'ice' ? '<span class="mineSnow">❄</span>' : art(k);
          const title = k === 'ice' ? t('破冰', 'Break ice') : labels[icons.indexOf(k)];
          return `<span class="mineRow" aria-label="${title} ${n-s.left[k]}/${n}">${icon}${s.left[k] ? (n-s.left[k])+'/'+n : '<b class="ok">✓</b>'}</span>`;
        }).join('');
    }
    function draw(drop) {
      cells.forEach((cell, i) => {
        const id = s.board[i], frost = s.ice.has(i);
        cell.className = 'minePiece' + (frost ? ' frost' : '');
        cell.style.setProperty('--tint', tints[id]);
        cell.setAttribute('aria-label', en ?
          `Row ${row(i)+1}, column ${col(i)+1}, ${frost ? 'frozen ' : ''}${labels[id]}` :
          `第${row(i)+1}行第${col(i)+1}列 ${frost ? '冰封' : ''}${labels[id]}`);
        cell.setAttribute('aria-pressed', selected === i);
        cell.innerHTML = tiles[id];
        if (drop?.[i]) {
          cell.style.setProperty('--fall', (-130 * drop[i]) + '%');
          cell.classList.add('fall');
        }
      });
      status();
    }
    function restart() {
      s = create(stage, stats);
      selected = gesture = null;
      failed = false;
      actions.innerHTML = `<button type="button" class="cyan" data-mine="hint">${art('compass')}${t('提示', 'Hint')}</button>
        <button type="button" class="navBtn" data-mine="mix">${t('重排', 'Shuffle')} ×2</button>
        <button type="button" class="navBtn" data-mine="retry">${t('重试', 'Retry')}</button>`;
      busy(false);
      draw();
      say(s.ice.size ? t('消除带雪花的物资，打破冰层', 'Match tiles marked with a snowflake to break the ice.') :
        t('滑动或点选相邻两格，连成三个收集物资', 'Swipe or tap two adjacent tiles to swap. Match 3 to collect supplies.'));
    }
    function resolve(combo) {
      const {hit, bonus} = matches(s.board);
      if (hit.size) {
        const kind = bonus >= 5 ? t('五连全收', 'All of a kind') : bonus === 4 ? t('四连贯通', 'Line cleared') : t('收集物资', 'Collected');
        say(`${combo > 1 ? combo + t(' 连击 · ', '× combo · ') : ''}${kind}  +${hit.size}`, true);
        const first = icons[s.board[hit.values().next().value]];
        const sound = ['wood','coal','food'].includes(first) ? first : 'food';
        play(combo > 1 || bonus >= 4 ? 'quest' : sound);
        for (const i of hit) cells[i].classList.add('crack');
        after(170, () => {
          draw(clear(s, hit));
          after(190, () => resolve(combo + 1));
        });
      } else if (complete(s)) {
        board.setAttribute('aria-busy', 'false');
        say(t('目标达成！', 'Goals met!'), true);
        win(stars(s));
      } else if (!s.moves) {
        board.setAttribute('aria-busy', 'false');
        failed = true;
        say(t('步数用尽，四连可消除整行或整列', 'Out of moves. Match 4 to clear a row or column.'));
        actions.innerHTML = `<button type="button" class="gold" data-mine="retry">${t('再试一次', 'Try again')}</button>`;
        play('warning');
      } else {
        if (!hint(s)) {
          shuffle(s);
          draw();
          say(t('没有可消除的组合，已免费重排', 'No matches left. The board was shuffled for free.'));
        }
        busy(false);
      }
    }
    function exchange(i, j) {
      busy(true);
      selected = null;
      draw();
      for (const n of [i, j]) {
        const direction = n === i ? 1 : -1;
        const cell = cells[n];
        const pitch = cell.offsetWidth + 3;
        cell.style.setProperty('--dx', (col(j)-col(i))*direction*pitch + 'px');
        cell.style.setProperty('--dy', (row(j)-row(i))*direction*pitch + 'px');
        cell.classList.add('exchange');
      }
      swap(s.board, i, j);
      after(130, () => {
        if (!matches(s.board).hit.size) {
          swap(s.board, i, j);
          for (const n of [i, j]) cells[n].classList.replace('exchange', 'returning');
          say(t('无法消除，未扣步数', 'No match. No move used.'));
          after(130, () => busy(false));
          return;
        }
        s.moves--;
        draw();
        resolve(1);
      });
    }
    function select(i) {
      if (locked || dead) return;
      if (selected !== null && adjacent(selected, i)) return exchange(selected, i);
      selected = selected === i ? null : i;
      draw();
      play('tap');
    }
    board.onpointerdown = e => {
      const cell = e.target.closest('.minePiece');
      if (!cell || locked || !e.isPrimary || e.button !== 0) return;
      cell.setPointerCapture(e.pointerId);
      gesture = {x:e.clientX, y:e.clientY, index:+cell.dataset.index, id:e.pointerId};
    };
    board.onpointercancel = () => { gesture = null; };
    board.onpointerup = e => {
      if (locked || !gesture || e.pointerId !== gesture.id) return;
      const {x, y, index:i} = gesture;
      gesture = null;
      const dx = e.clientX - x, dy = e.clientY - y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return select(i);
      const j = i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * size);
      if (j >= 0 && j < length && adjacent(i, j)) exchange(i, j);
    };
    board.onclick = e => {
      // Enter, Space and assistive clicks have no pointer sequence.
      if (!e.detail && e.target.closest('.minePiece')) select(+e.target.closest('.minePiece').dataset.index);
    };
    actions.onclick = e => {
      const button = e.target.closest('[data-mine]');
      if (!button || dead) return;
      const action = button.dataset.mine;
      if (locked && !(failed && action === 'retry')) return;
      play('tap');
      if (action === 'retry') return restart();
      selected = gesture = null;
      if (action === 'mix' && s.shuffles) {
        shuffle(s);
        button.textContent = t('重排', 'Shuffle') + ' ×' + --s.shuffles;
        button.disabled = !s.shuffles;
        draw();
        say(t('已更换全部物资，步数不变', 'Board shuffled. No move used.'));
      } else if (action === 'hint') {
        draw();
        for (const i of hint(s)) cells[i].classList.add('suggest');
        say(t('交换发亮的两格，四连可消整行或整列', 'Swap the glowing tiles. Match 4 to clear a row or column.'));
      }
    };
    restart();
    return () => {
      dead = true;
      clearTimeout(timer);
      game.remove();
    };
  }

  if (typeof window !== 'undefined') window.mineTrial = {name:t('矿洞寻宝', 'Gem Mine'), count:stages.length, start};
  if (typeof module !== 'undefined') module.exports = {create, matches, swap, hint, clear, shuffle, complete, stars};
})();
