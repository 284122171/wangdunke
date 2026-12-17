// 雪原守卫 · deterministic convoy encounters. No timers affect combat outcomes.
(() => {
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  // A = normal, H = heavy, P = piercing, G = armored, V = exposed, R = regenerate.
  const encounters = [
    [t('雪岭灰狼','Ridge Wolf'),  38, 'AAHV',   5], [t('冰川白熊','Glacier Bear'),  50, 'VHAHA',  6], [t('雪岩巨像','Snow Golem'),  60, 'AGHVH',  7],
    [t('尖牙猎狼','Fang Wolf'),  61, 'PAHAV',  6], [t('黑礁巨熊','Reef Bear'),  70, 'HAVHR',  8], [t('风蚀石卫','Stone Guard'),  80, 'GGVHA',  9],
    [t('霜刃狼王','Frost Alpha'),  80, 'PAPHVR',10], [t('赤爪暴熊','Redclaw Bear'),  90, 'GHARVH',11], [t('冰棘巨灵','Ice Titan'), 102, 'GHGVHA',12],
    [t('极夜魔狼','Night Wolf'), 100, 'PAHVPG',11], [t('裂冰熊王','Icebreaker'), 112, 'HHVRGA',13], [t('永冻领主','Frost Lord'), 125, 'GHVPGHA',14]
  ];
  function initial(stage, rank = 1, stats = {}) {
    const [name, life, moves, target] = encounters[stage];
    const {attack=0, armor=0, hp=0, repair=0} = stats;
    const max=44+4*rank+hp;
    return {stage, name, life, moves, target, enemy:life, rank, attack, armor, repair,
      max, hp:max, turn:0, charge:0, kit:true};
  }
  function move(s, ahead = 0) {
    const chapter = Math.floor(s.stage/3), turn = s.turn+ahead;
    const key = s.moves[turn % s.moves.length];
    const [name, hit, note] = {
      A: [[t('撕咬','Bite'),t('拍击','Swipe'),t('挥拳','Punch')][s.stage%3], 6+chapter, t('可用盾反击','Shield to counter')],
      H: [t('重击','Heavy blow'), 17+chapter*2, t('架盾抵挡伤害','Raise your shield')],
      P: [t('突刺','Pierce'), 5+chapter, t('无视护盾','Ignores shields')],
      G: [t('铁壁','Guard'), 9+chapter, t('弩箭伤害减 8','Bolt damage −8')],
      V: [t('蓄力','Windup'), 0, t('弩箭伤害翻倍','Bolt damage ×2')],
      R: [t('回春','Regen'), 0, t('恢复 12 生命','Restores 12 HP')]
    }[key];
    return {key, name, hit:hit?Math.max(1,hit-s.armor):0, note};
  }
  function choices(s) {
    const m = move(s);
    const arrow = (9+s.rank+s.attack)*(m.key==='V'?2:1) - (m.key==='G'?8:0);
    const fire = 22+2*s.rank+s.attack, counter = 4+s.repair, heal = 24+4*s.repair;
    const canBlock = m.hit && m.key !== 'P';
    return [
      {key:'bolt',name:t('连弩','Crossbow'),power:arrow,desc:t('伤害 '+arrow+' · 聚能',arrow+' dmg · +1 heat')},
      {key:'shield',name:t('架盾','Shield'),power:canBlock?counter:0,desc:canBlock?t('格挡 20 · 反击 '+counter,'Block 20 · Hit '+counter):t('无法反击 · 聚能','No counter · +1')},
      {key:'fire',name:t('燃火炮','Cannon'),power:fire,desc:t('伤害 '+fire+' · 耗能 3',fire+' dmg · −3 heat'),disabled:s.charge<3},
      {key:'fix',name:t('修理包','Repair kit'),power:0,heal,desc:s.kit?t('恢复 '+heal+' · 限一次','+'+heal+' HP · Once'):t('本场已使用','Used'),disabled:!s.kit || s.hp===s.max}
    ];
  }

  function play(s, index) {
    const action = choices(s)[index];
    if (!action || action.disabled || s.enemy<=0 || s.hp<=0) return s;
    const m = move(s);
    const next = {...s, turn:s.turn+1};
    const shield = action.key==='shield' && m.key!=='P';
    next.charge = action.key==='fire' ? 0 : Math.min(3,s.charge+1);
    if (action.key==='fix') {
      next.kit=false;
      next.hp=Math.min(s.max,s.hp+action.heal);
    }
    next.enemy=Math.max(0,s.enemy-action.power);
    if (next.enemy>0) {
      if (m.key==='R') next.enemy=Math.min(s.life,next.enemy+12);
      next.hp=Math.max(0,next.hp-Math.max(0,m.hit-(shield?20:0)));
    }
    return next;
  }
  function stars(s) {
    if (s.enemy>0) return 0;
    if (s.hp*10<s.max*4) return 1;
    return s.hp*10>=s.max*7 && s.turn<=s.target ? 3 : 2;
  }

  if (typeof module!=='undefined' && module.exports) {
    module.exports={initial, move, choices, play, stars, encounters};
    return;
  }
  // Mirrored silhouettes keep the hand-painted crests and shoulder plates centered.
  const mirror = part => `<g>${part}</g><g transform="translate(220 0) scale(-1 1)">${part}</g>`;
  const fur='url(#fg-fur)', snow='url(#fg-snow)', brass='url(#fg-gold)', ice='url(#fg-ice)', shade='url(#fg-rock)';
  const plates=mirror(`
    <path fill="${shade}" d="M70 85Q27 79 13 126L8 142Q28 136 48 153L79 137Z"/>
    <path fill="${brass}" d="M65 82Q27 74 9 124Q44 115 64 140L78 104Z"/>
    <path fill="${fur}" d="M63 87Q31 84 18 116Q45 112 62 132L74 109Z"/>
    <path fill="${ice}" d="M40 94L53 101L42 113L32 102Z"/>
    <path d="M27 108L34 95L51 89" stroke="white" fill="none" opacity=".7"/>
    <path fill="${brass}" d="M55 120L110 150V164L65 148Z"/>
  `);
  const eyes=mirror(`
    <path d="M73 75L103 83Q93 100 76 84Z" fill="#0d213c"/>
    <path d="M77 79L98 84Q88 93 77 79Z" fill="var(--fg-eye)" stroke="none"/>
    <path d="M87 82L89 87L91 83" stroke-width="1.5"/>
    <circle cx="83" cy="82" r="1.3" fill="white" stroke="none"/>
  `);
  function animal(bear) {
    const ears=bear?`
      <circle cx="62" cy="39" r="23" fill="${snow}"/>
      <circle cx="62" cy="39" r="14" fill="#405478"/>
      <path fill="${brass}" d="M39 42L56 49L52 57L39 51Z"/>
    `:`
      <path d="M50 60L45 27L50 6Q73 19 87 47Z" fill="${fur}"/>
      <path d="M54 57L52 19L78 51Z" fill="#664665"/>
      <path d="M55 56L57 32L64 42L66 38L73 52Z" fill="${snow}" stroke="none"/>
      <path d="M47 36L54 39L53 48L47 44Z" fill="${brass}"/>
    `;
    const head=bear
      ? 'M110 26C70 26 52 46 49 76L41 100L48 98L46 116L57 111Q68 142 110 144Q152 142 163 111L174 116L172 98L179 100L171 76C168 46 150 26 110 26Z'
      : 'M110 26L85 21L91 31L66 43L33 73L49 71L26 99L48 95L34 120L57 112L61 132L78 124L87 142L93 137L110 151L127 137L133 142L142 124L159 132L163 112L186 120L172 95L194 99L171 71L187 73L154 43L129 31L135 21Z';
    return `${mirror(ears)}<path fill="${bear?snow:fur}" d="${head}"/>`+mirror(`
      <path stroke="none" fill="${bear?fur:snow}" d="M76 89L62 79L69 94L51 89L64 102L52 104L76 116L71 124L109 137L110 100Z"/>
      <path stroke="none" fill="#aac7e3" opacity=".5" d="M76 55L105 39L91 54L99 55L72 65Z"/>
      <path fill="#263958" d="M68 69L95 75L104 81L99 88L69 81L61 73L73 75Z"/>
      <path fill="none" stroke="#fff" stroke-width="2" opacity=".8" d="M72 67L94 73"/>
    `)+eyes+`
      <path fill="${snow}" d="M110 60L124 90Q153 101 135 123L110 135L85 123Q67 101 96 90Z" stroke="none"/>
      <path fill="#351d35" d="M82 107Q97 115 110 107Q123 115 138 107Q127 134 110 131Q93 134 82 107Z"/>
      <path fill="#de6d73" d="M98 124Q110 116 122 124Q110 132 98 124Z" stroke="none"/>
      ${mirror(`<path fill="#fff9e9" stroke-width="1.4" d="M86 109L98 111L93 126Z"/><path fill="#fff" stroke="none" d="M99 111L107 110L104 116Z"/>`)}
      <path d="M96 97Q110 90 124 97L119 103L110 108L101 103Z" fill="#153450"/>
      <path d="M102 97L112 96" stroke="#779db8" stroke-width="3"/>
      <path fill="${brass}" d="M110 30L122 44L110 63L98 44Z"/>
      <path fill="${ice}" d="M110 35L117 44L110 55L103 44Z"/>
    `;
  }
  function colossus() {
    return mirror(`
      <path fill="${ice}" d="M75 103L29 85L21 29L49 55L65 17L81 59Z"/>
      <path fill="${shade}" d="M33 97L54 63L49 42L89 34L99 16L110 13V123L82 140L64 113Z"/>
      <path fill="${fur}" d="M51 44L97 44L110 13L105 62L82 66L56 58Z"/>
      <path fill="${brass}" d="M48 56L103 68L110 82L70 68L49 65Z"/>
      <path fill="#031d35" d="M58 70L110 80V126L83 113Z"/>
      <path fill="var(--fg-eye)" stroke="none" d="M71 73L105 82L96 89L81 85Z"/>
      <path fill="${fur}" d="M62 78L77 98L97 105L83 124L46 99Z"/>
      <path fill="${shade}" d="M21 84L33 60L55 76L61 99L19 114L9 103Z"/>
      <path fill="${ice}" d="M58 39L53 5L77 32L80 44Z"/>
    `)+`
      <path fill="${ice}" d="M110 6L132 41L110 78L88 41Z"/>
      <path fill="white" opacity=".7" stroke="none" d="M110 12L110 64L95 41Z"/>
      <path fill="${brass}" d="M110 88L120 108L145 98L137 129L110 145L83 129L75 98L100 108Z"/>
      <path fill="${shade}" d="M85 109L110 117L135 109L128 127L110 135L92 127Z"/>
      <path fill="none" stroke="#9af9fe" d="M96 117L100 125M110 119V130M124 117L120 125"/>
    `;
  }
  function portrait(s) {
    const ch=Math.floor(s.stage/3);
    const grad=(id,light,mid,dark)=>`<linearGradient id="fg-${id}" x2=".18" y2="1"><stop stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
    return `<svg class="fg-enemy" viewBox="0 0 220 170" aria-hidden="true"><defs>
      ${grad('rock','#5ba4b9','#2a536f','#102840')}
      ${grad('gold','#fff1a4','#e8ac4c','#954821')}
      ${grad('snow','#fff','#def5ff','#709aba')}
      ${grad('ice','#f2ffff','#2ed2fb','#1966a8')}
      ${grad('fur','#c6eaff',['#718ab2','#897298','#438f96','#8e4556'][ch],'#29395c')}
    </defs><ellipse cx="110" cy="154" rx="92" ry="13" fill="#09223e70"/>
    <g stroke="#162d45" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" style="--fg-eye:${['#ffdd50','#ff8648','#76fafd','#ff462e'][ch]}">
    <ellipse fill="${fur}" cx="110" cy="128" rx="66" ry="31"/>${plates}
    ${s.stage%3===2?colossus():animal(s.stage%3===1)}
    ${mirror(`<path fill="${s.stage%3===1?snow:fur}" d="M19 149Q25 128 39 130Q59 127 69 149L66 155Q44 161 17 156Z"/>
    <path d="M31 144L25 157M43 144L39 159M55 143L54 158" fill="none" stroke="#17334a" stroke-width="3"/>
    <path fill="#d7ebfb" stroke-width="1" d="M21 152L28 147L24 161ZM33 154L39 147L37 163ZM48 154L53 147L52 162Z"/>`)}
    </g></svg>`;
  }

  const styles = `
    .fg-trial{font-size:clamp(13px,3.7vw,16px);color:#effbff;text-shadow:0 1px 2px #031a2c}
    .fg-scene{position:relative;overflow:hidden;height:clamp(149px,26dvh,208px);border:2px solid #92cce0;border-radius:16px;isolation:isolate}
    .fg-scene:before{content:'';position:absolute;inset:-4px;filter:blur(1.5px);
      background:linear-gradient(#00163799,transparent 50%,#09244a44),var(--bay) center/cover}
    .fg-scene:after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 14px #011a43b3;pointer-events:none}
    .fg-enemy{position:absolute;height:78%;width:100%;left:0;bottom:0;filter:drop-shadow(0 3px 3px #02203a55);
      animation:fg-breath 3s ease-in-out infinite;transform-origin:50% 93%}
    @keyframes fg-breath{50%{transform:scaleY(1.035) translateY(-1px)}}
    .fg-foe{position:absolute;inset:0 0 auto;padding:5px 11px 6px;background:#04233ce8;font-weight:850}
    .fg-pair{display:flex;justify-content:space-between;align-items:center;gap:5px;line-height:1.35}
    .fg-bar{margin-top:4px;height:8px;overflow:hidden;border-radius:5px;background:#031324;box-shadow:0 1px #497a90}
    .fg-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(#ffb38f,#f15040 70%);transition:width .18s}
    .fg-caravan{position:relative;margin-top:11px}
    .fg-caravan .fg-bar i{background:linear-gradient(#a0ffe0,#00b795 70%)}
    .fg-gear{margin-top:5px;color:#ffdf96;text-align:center;font-size:.84em;overflow-wrap:anywhere}
    .fg-plan{margin:8px 0 0;padding:8px 10px;background:linear-gradient(120deg,#0e3d61,#0c2943);border:1px solid #335d7a;border-radius:13px}
    .fg-next{display:block;font-size:.88em;color:#b8d9e9;margin-top:4px}
    .fg-plan strong{color:#ffe194}
    .fg-round{font-size:.84em;color:#b2e0f6}
    .fg-hp{font:700 .98em Arial,sans-serif;letter-spacing:.04em}
    .fg-charge{display:flex;gap:4px;align-items:center;font-size:.87em;padding-right:2px}
    .fg-charge i{display:block;width:11px;height:14px;transform:skew(-12deg);border-radius:2px;background:#051a2b;border:1px solid #487797}
    .fg-charge .fg-full{background:linear-gradient(#fff79d,#ff9519);border-color:#ffc259;box-shadow:0 0 4px #ff9004}
    .fg-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
    .fg-skill{display:flex;align-items:center;text-align:left;gap:6px;padding:8px 7px;min-height:57px;text-shadow:0 1px 2px #031427;
      border-radius:13px;color:white;background:linear-gradient(#2b6a90,#144668 50%,#0b3756 52%,#184d71);
      border:1px solid #95cce5;box-shadow:inset 0 0 0 2px #103856,0 2px 2px #020f20}
    .fg-skill svg{height:2.1em;width:2.1em;filter:drop-shadow(0 2px 1px #03163477)}
    .fg-skill em{display:block;font-size:.78em;color:#d8edff;font-weight:500;font-style:normal;margin-top:3px}
    .fg-skill[data-move="2"]{background:linear-gradient(#bf632a,#8b3d16 50%,#6d2b12 51%,#9d4b12);border-color:#ffd477;box-shadow:inset 0 0 0 2px #64311c,0 0 9px #ffb43366}
    .fg-skill[data-move="3"]{background:linear-gradient(#147671,#085856 50%,#05494c 52%,#135953);border-color:#89ecd7}
    .fg-skill:disabled{filter:saturate(.35) brightness(.77);box-shadow:none}
    .fg-guide{font-size:.84em;text-align:center;color:#b3d7ea;line-height:1.6;margin-top:10px}
    .fg-guide b{color:#ffde93}
    .fg-tip{position:absolute;left:50%;top:48%;font-weight:900;font-size:1.6em;color:#fff4a4;z-index:2;white-space:nowrap;
      text-shadow:1px 1px 2px #40260e,-1px -1px 2px #40260e,0 1px 5px #000;opacity:0;pointer-events:none}
    .fg-caravan .fg-tip{left:42%;top:0;font-size:1.25em;color:#ffaf97}
    .fg-lost{text-align:center;padding:8px;margin-top:9px;background:#321f32;border-radius:14px;border:1px solid #93413d}
    .fg-lost strong{color:#ffce92;display:block}
    #content .fg-lost button{width:100%;margin-top:9px}
    @media(max-width:362px){.fg-skill{padding:7px 5px;gap:3px}.fg-skill svg{width:1.85em;height:1.85em}}
    @media(prefers-reduced-motion:reduce){.fg-enemy{animation:none}.fg-bar i{transition:none}}
  `;
  function icon(k) {
    const drawings = {
      bolt:`<path fill="#c88d4c" d="M26 18L34 26L12 47L5 40Z"/>
        <path fill="#ffd26b" d="M5 4L16 14L34 32L43 44Q43 24 31 15Q20 4 5 4Z"/>
        <path fill="#c4f6ff" d="M15 30L33 12L29 8L46 2L40 19L36 15L18 34Z"/>`,
      shield:`<path fill="#ffd771" d="M24 2L44 8V24Q40 40 24 46Q8 40 4 24V8Z"/>
        <path fill="#36a0cd" d="M24 8L39 13V23Q36 35 24 40Q12 35 9 23V13Z"/>
        <path fill="#d8fbff" d="M24 11L29 22L24 36L19 22Z"/>`,
      fire:`<path fill="#ffaa33" d="M12 42Q3 33 10 17L17 23Q15 10 26 3Q25 12 34 20L39 15Q49 41 29 45Z"/>
        <path fill="#fff6a8" stroke="none" d="M19 43Q10 36 22 24L24 15Q36 30 29 41Q24 45 19 43Z"/>`,
      fix:`<rect x="16" y="5" width="16" height="13" rx="4" fill="#ffcd75"/>
        <rect x="4" y="13" width="40" height="30" rx="7" fill="#efe9d7"/>
        <path fill="#cf503b" stroke="none" d="M20 17H28V24H35V32H28V39H20V32H13V24H20Z"/>`
    };
    return `<svg viewBox="0 0 48 48" aria-hidden="true" stroke="#122b44" stroke-width="2" stroke-linejoin="round">${drawings[k]}</svg>`;
  }

  function start(root,stage,win,rank=1,stats={}) {
    const style=document.createElement('style');
    style.textContent=styles+(en?`
      .fg-skill{min-width:0;white-space:normal;padding-inline:5px;gap:4px}
      .fg-skill span,.fg-skill em{min-width:0;overflow-wrap:anywhere}
      .fg-skill svg{width:1.7em;height:1.7em}
      .fg-next,.fg-guide{text-wrap:pretty}
      .fg-hp,.fg-round,.fg-charge{white-space:nowrap}
      @media(max-width:362px){.fg-skill em{font-size:10px}.fg-skill svg{width:1.5em;height:1.5em}}
    `:'');
    document.head.append(style);
    let s=initial(stage,rank,stats), finished=false;
    const battle=document.createElement('div');
    battle.className='fg-trial';
    battle.innerHTML=`
      <div class="fg-scene">
        ${portrait(s)}
        <div class="fg-foe">
          <div class="fg-pair"><b>${t('第 '+(stage+1)+' 关','Stage '+(stage+1))} · ${s.name}</b><span class="fg-hp"></span></div>
          <div class="fg-bar"><i></i></div>
        </div>
        <span class="fg-tip" aria-hidden="true"></span>
      </div>
      <div class="fg-plan" aria-live="polite"></div>
      <div class="fg-caravan">
        <div class="fg-pair"><b>${t('车队耐久 · Lv.','Convoy Lv.')}${s.rank}</b><span class="fg-hp"></span><span class="fg-charge">${t('热能','Heat')} <i></i><i></i><i></i></span></div>
        <div class="fg-bar"><i></i></div>
        <div class="fg-gear" hidden></div>
        <span class="fg-tip" aria-hidden="true"></span>
      </div>
      <div class="fg-controls">${choices(s).map((a,i)=>`
        <button class="fg-skill" data-move="${i}">${icon(a.key)}<span>${a.name}<em></em></span></button>
        `).join('')}</div>
      <div class="fg-lost" hidden>
        <strong>${t('车队受损，护送失败','Convoy lost')}</strong>
        <span class="fg-next">${t('重击前先架盾，遇到突刺就抢攻。修理包每场可用一次。','Block heavy blows and attack when the enemy pierces. You have one repair kit per fight.')}</span>
        <button class="gold" data-move="retry">${t('重新挑战','Retry')}</button>
      </div>
      <div class="fg-guide">${t('先手护送车队，除炮击外每招积攒 1 热能。','You act first. All moves except the cannon add 1 heat.')}<br>
        <b>${t('三星目标','3 stars')}</b>${t('　'+s.target+' 回合内击退敌人，剩余耐久 ≥ '+Math.ceil(s.max*.7),' · Win in '+s.target+' turns or fewer with at least '+Math.ceil(s.max*.7)+' HP.')}</div>`;
    root.replaceChildren(battle);
    const get = selector=>battle.querySelector(selector);
    const gear=[stats.weapon,s.attack&&t('攻击 +','ATK +')+s.attack,s.armor&&t('护甲 +','Armor +')+s.armor,
      stats.hp&&t('耐久 +','HP +')+stats.hp,s.repair&&t('抢修'+s.repair+'级','Repair Lv. '+s.repair)].filter(Boolean);
    if(gear.length) {
      get('.fg-gear').textContent=gear.join(' · ');
      get('.fg-gear').hidden=false;
    }
    const buttons = [...battle.querySelectorAll('.fg-skill')];
    function vitals(selector,hp,total) {
      get(selector+' .fg-hp').textContent=hp+' / '+total;
      get(selector+' .fg-bar i').style.width=(hp/total*100)+'%';
    }
    function render() {
      vitals('.fg-foe',s.enemy,s.life);
      vitals('.fg-caravan',s.hp,s.max);
      battle.querySelectorAll('.fg-charge i').forEach((el,i)=>el.classList.toggle('fg-full',s.charge>i));
      get('.fg-charge').setAttribute('aria-label',t('热能 ','Heat ')+s.charge+' / 3');
      const turn=move(s), after=move(s,1);
      const summary=m=>m.name+(m.hit?' −'+m.hit:'');
      get('.fg-plan').innerHTML=`<div class="fg-pair">
        <strong>${t('敌方','Enemy')} · ${summary(turn)}</strong><span class="fg-round">${t('回合','Turn')} ${s.turn+1}</span>
        </div><div class="fg-next">${turn.note}${t('　｜　下回合',' · Next')} · ${summary(after)}</div>`;
      choices(s).forEach((a,i)=>{
        buttons[i].disabled=!!a.disabled;
        buttons[i].querySelector('em').textContent=a.desc;
      });
      get('.fg-plan').hidden=get('.fg-controls').hidden=s.hp===0;
      get('.fg-lost').hidden=s.hp>0;
    }

    function animate(node,frames,ms) {
      if(!node.animate || node.closest('.still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      node.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
      node.animate(frames,{duration:ms,easing:'ease-out'});
    }
    function impact(panel,text) {
      const tip=get(panel+' .fg-tip');
      tip.textContent=text;
      animate(tip,[
        {transform:'translate(-50%,0) scale(.8)',opacity:0},
        {transform:'translate(-50%,-30%) scale(1.15)',opacity:1,offset:.14},
        {transform:'translate(-50%,-65%)',opacity:1,offset:.7},
        {transform:'translate(-50%,-115%)',opacity:0}
      ],690);
    }
    function onClick(e) {
      const button=e.target.closest('[data-move]');
      if(!button || finished) return;
      if(button.dataset.move==='retry') {
        s=initial(stage,rank,stats);
        render();
        return;
      }
      const index=Number(button.dataset.move);
      const old=s;
      s=play(s,index);
      if(s===old) return;
      render();
      if(s.enemy===0) {
        finished=true;
        win(stars(s));
        return;
      }
      if (s.enemy!==old.enemy) {
        impact('.fg-scene',s.enemy<old.enemy?'−'+(old.enemy-s.enemy):'+'+(s.enemy-old.enemy));
        animate(get('.fg-enemy'),[
          {translate:'-6px 1px',filter:'brightness(2)'},
          {translate:'4px -3px',filter:'brightness(1.3)'},
          {translate:'0 0',filter:'brightness(1)'}
        ],260);
      }
      const delta=s.hp-old.hp;
      if(delta || index===1) impact('.fg-caravan',delta>0?'+'+delta:delta<0?'−'+(-delta):t('格挡','Blocked'));
      if(index===2) animate(get('.fg-scene'),[{filter:'brightness(2.4) sepia(.5)'},{filter:'none'}],330);
      window.harborAudio?.play(!s.hp?'warning':index===2?'coal':index===3?'food':'tap');
    }
    render();
    battle.addEventListener('click',onClick);
    return ()=>{
      finished=true;
      battle.removeEventListener('click',onClick);
      battle.remove();
      style.remove();
    };
  }

  window.guardTrial={name:t('雪原守卫','Convoy Guard'),count:encounters.length,start};
})();
