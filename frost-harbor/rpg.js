// Mission definitions never enter a save. Only their stable indices and counters do.
const FrostRPG=(()=>{
  'use strict';
  const gear=typeof module!=='undefined'?require('./gear.js'):Outfit;
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const zone={x:1190,y:882,r:174};
  const safe=(p,area=zone)=>Math.hypot(p.x-area.x,p.y-area.y)<=area.r;
  const npcs=[
    ['warden','沈舟','镇守','灯塔的绿光能拦住冰尸。在光圈里歇歇脚，回满生命再出发。',1126,853],
    ['smith','老铁','铁匠','拿到装备记得穿上。带回符石碎片，我能在武器、护甲和饰品上刻下符文。',1026,841],
    ['sage','星澜','导师','闪电会在敌群间跳跃，焰刃适合近身。独自远行时，带上灵狼吧。',1260,853],
    ['marshal','凌霄','擂主','来练练手？可挑战三档守擂者，或和身边的朋友同屏切磋。',1304,944],
    ['healer','白芷','药师','雪地里的红果能疗伤。带上几瓶热饮，遇险时记得喝。',1136,1028],
    ['scout','隼羽','斥候','地图上标着三只精英。躲开红色预警，每猎杀三只不同的精英都能领一份悬赏。',1537,1040]
  ].map(([id,name,role,line,x,y])=>({id,name,role,line,x,y,npc:true,h:73,r:12}));
  const who=id=>npcs.find(n=>n.id===id);
  const nearby=(s,id)=>{const n=who(id);return !s.travel.id&&!!n&&s.field.hp>0&&Math.hypot(s.field.x-n.x,s.field.y-n.y)<=72};
  const schools=[
    {name:'雷法',color:'#7bdcff',skills:[
      ['bolt','连锁雷击',18,3,'落雷击中最近的敌人，最多跳跃五次。'],
      ['blizzard','冰星风暴',35,8,'在目标处降下冰晶，重创并减速范围内的敌人。']]},
    {name:'焰卫',color:'#ffaf64',skills:[
      ['cleave','焚风斩',10,1.5,'朝最近的敌人挥剑，劈斩前方扇形区域。'],
      ['inferno','赤焰旋风',30,5,'旋转炎刃，击中身边一整圈的敌人。']]},
    {name:'灵契',color:'#adfcd7',skills:[
      ['summon','灵狼出阵',30,15,'召来跟随你的灵狼，自动攻击附近敌人，持续 30 秒。'],
      ['mend','回春阵',24,8,'就地施放治疗术，恢复至少 45 点生命。']]}
  ];
  const story=[
    ['风雪急信','warden','smith','letter',0,'把信交给老铁','雪原东边的信标熄了。我写好了修缮清单，帮我交给西边的铁匠。',40,20,3,'rifle'],
    ['雪松为炬','smith','warden','pine',2,'采伐雪松','信标缺少干柴。砍两棵雪松，我会把火把送到沈舟那里。',65,25,1,'jacket'],
    ['东门尸影','warden','scout','kill',4,'击败冰尸','斥候被困在东边的雪道。清掉四只冰尸，去找隼羽报平安。',90,30,2],
    ['失落的航志','scout','sage','chest',1,'搜寻宝箱','先遣队把航志封进雪原的补给箱里。取一份带给星澜，她能认出上面的符号。',105,40,3,'scope'],
    ['雪域猎手','sage','scout','elite',1,'击败一名精英','航志上记着三只精英的巢穴。去击败其中一只，让隼羽确认你的战果。',140,55,6],
    ['重燃北境','scout','warden','boss',1,'击败冰原尸王','跟随巡逻指引，伐木、采煤、清理冰尸，再点燃信标。趁尸王现身击败它！',240,100,12,'plate']
  ];
  const side=[
    ['深雪药圃','healer','healer','bush',2,'采摘红果','我想为伤员熬一锅热汤。帮我摘两丛红果吧。',50,20,2],
    ['淬火之煤','smith','smith','rock',3,'开采黑岩','煤炭快用完了，去附近开采三块黑岩，我送你一件饰品。',70,30,3,'pendant'],
    ['初试锋芒','sage','sage','cast',4,'施放流派技能','走出安全区，试着施展四次流派技能。注意蓝色法力条。',65,20,3],
    ['擂台扬名','marshal','marshal','duel',1,'战胜电脑擂主','在任意难度赢一场单人擂台。我会把你的名字写进战报。',80,30,4],
    ['雪地追踪','scout','scout','runner',2,'消灭疾行尸','戴头巾的疾行尸脚步很快。追踪两只，解救被围困的队伍。',85,30,3],
    ['铸甲大师','smith','smith','engrave',1,'铭刻一次符文','打开一件已拥有的装备，花费碎片铭刻或强化一次符文。',50,25,3],
    ['远征回响','warden','warden','trial',2,'通过任意副本','去营地的挑战副本赢两场，带回船员的消息。重复通关也算。',100,40,3]
  ];
  const quests=story.concat(side).map(([name,from,to,event,need,goal,line,xp,coins,shards,item],id)=>
    ({id,name,from,to,event,need,goal,line,xp,coins,shards,item,main:id<story.length}));
  if(en){
    const people=[
      ['Shen','Capt.','The green ring keeps the undead out. Rest here to recover your health.'],
      ['Bram','Smith','Equip your gear. I can engrave runes on it with the shards you find.'],
      ['Lyra','Mage','Try lightning against a crowd or blades up close. For long trips, bring a spirit wolf.'],
      ['Rhea','Arena','Test yourself against three champions or play a friend on this device.'],
      ['Iris','Medic','Berries heal you. Take some warm tonics for the road.'],
      ['Hawk','Scout','Elite foes are marked on the map. Defeat all three in one region to collect a bounty.']
    ];
    npcs.forEach((n,i)=>{[n.name,n.role,n.line]=people[i]});
    const styles=[
      ['Storm',['Arc Bolt','Lightning jumps from the nearest foe to up to five others.'],['Blizzard','Shower an area with ice, damaging and slowing enemies.']],
      ['Blade',['Slash','Strike a wide arc in front of you.'],['Inferno','Spin flaming blades around you, hitting nearby foes.']],
      ['Spirit',['Wolf','Call a spirit wolf that follows you and attacks for 30 seconds.'],['Heal','Restore at least 45 HP.']]
    ];
    schools.forEach((school,i)=>{
      school.name=styles[i][0];
      school.skills.forEach((skill,j)=>{[skill[1],skill[4]]=styles[i][j+1]});
    });
    const script=[
      ['Urgent Mail','Deliver the letter','The beacon to the east has gone dark. Take my list of repairs to Bram, the smith to the west.'],
      ['Torchwood','Cut pines','We need dry timber. Cut two pines and I’ll get the torches to Shen.'],
      ['East Gate','Slay foes','Our scout is trapped on the east road. Defeat four enemies and check on Hawk.'],
      ['Lost Log','Find a chest','The crew hid their log in a supply chest. Bring a copy to Lyra. She can read the symbols.'],
      ['The Hunt','Slay an elite','The log marks three elite lairs. Defeat one and report to Hawk.'],
      ['Rekindled','Slay Frost King','Follow the patrol trail. Gather fuel, thin the horde, then light the beacon to lure out the Frost King.'],
      ['Herbalist','Pick berries','Gather berries from two bushes for my soup. The wounded need it.'],
      ['Hot Coals','Mine ore','Mine three rocks to fuel the forge. I have a charm for you.'],
      ['First Cast','Cast skills','Use your skills four times outside the safe zone. Watch your blue mana bar.'],
      ['Arena Star','Win vs. CPU','Beat any champion in a solo match for a place in the arena records.'],
      ['Snow Tracks','Hunt runners','Hunt two fast runners with red ribbons to clear a path for our crew.'],
      ['Runesmith','Engrave gear','Open an owned item in your bag. Spend shards to engrave or improve a rune.'],
      ['Far Shores','Clear dungeons','Win two dungeon runs. You can play the same stage twice.']
    ];
    quests.forEach((q,i)=>{[q.name,q.goal,q.line]=script[i]});
  }
  const create=()=>({level:1,xp:0,mana:100,school:0,practice:[0,0,0],potions:3,track:0,
    hunt:[false,false,false],bounties:0,
    state:quests.map(()=>0),count:quests.map(()=>0),wins:0,losses:0,streak:0,best:0});
  const xpGoal=r=>70+30*r.level;
  function collection(s){
    const count=gear.mapItems.filter(k=>s.bag.gear[k].copies>0).length;
    const tier=Math.floor(count/2);
    const title=(en?['Rookie','Pathfinder','Relic Hunter','Star Captain']:['初行者','开拓先锋','秘宝猎手','星海领航者'])[tier];
    return {count,title,hp:5*tier};
  }
  const maxHP=s=>Math.min(300,100+(s.rank-1)*5+gear.stats(s).hp+(s.rpg.level-1)*3+collection(s).hp);
  const available=(r,q)=>!q.main||!q.id||r.state[q.id-1]===2;
  const ready=(r,q)=>r.state[q.id]===1&&r.count[q.id]===q.need;
  function valid(s){
    const r=s.rpg,t=quests[r.track];
    return r.level>=1&&r.level<=50&&r.xp<xpGoal(r)&&r.mana<=100&&r.school<schools.length&&
      (r.level<50||r.xp===0)&&!r.hunt.every(Boolean)&&r.streak<=r.best&&r.best<=r.wins&&(!r.wins||r.best>0)&&
      (r.track===quests.length||t&&available(r,t)&&r.state[t.id]!==2)&&
      quests.every(q=>r.state[q.id]<=2&&(!r.state[q.id]?!r.count[q.id]:available(r,q))&&
        r.count[q.id]<=q.need&&(r.state[q.id]!==2||r.count[q.id]===q.need));
  }
  function stage(r,q){
    if(!available(r,q))return 'locked';
    if(!r.state[q.id])return 'offer';
    if(r.state[q.id]===2)return 'done';
    return ready(r,q)?'turn':'active';
  }
  function at(r,id){
    return quests.filter(q=>{
      const st=stage(r,q);
      return st==='turn'?q.to===id:(st==='offer'||st==='active')&&q.from===id;
    });
  }
  function mark(r,id){
    const list=at(r,id);
    if(list.some(q=>ready(r,q)))return '?';
    return list.some(q=>!r.state[q.id])?'!':'';
  }
  function record(s,event){
    const r=s.rpg;
    for(const q of quests)if(q.event===event&&r.state[q.id]===1&&r.count[q.id]<q.need)r.count[q.id]++;
  }
  function xp(s,n){
    const r=s.rpg,old=r.level;
    r.xp+=n;
    while(r.level<50&&r.xp>=xpGoal(r)){r.xp-=xpGoal(r);r.level++}
    if(r.level===50)r.xp=0;
    if(r.level>old){r.mana=100;s.field.hp=maxHP(s)}
    return r.level>old;
  }
  const reward=q=>(en?q.xp+' XP · '+q.coins+' coins · '+q.shards+(q.shards===1?' shard':' shards'):
    q.xp+' 经验 · '+q.coins+' 金币 · '+q.shards+' 符石碎片')+(q.item?' · '+gear.items[q.item].name:'');
  function task(s,action,id,npc){
    if(!Number.isInteger(id))return;
    const r=s.rpg,q=quests[id];
    if(action==='track'&&id===quests.length){r.track=id;return en?'Tracking patrol':'追踪雪原巡逻'}
    if(!q||!available(r,q)||r.state[id]===2)return;
    if(action==='track'){r.track=id;return (en?'Tracking ':'追踪')+q.name}
    if(!nearby(s,npc))return;
    if(action==='take'&&stage(r,q)==='offer'&&npc===q.from){
      r.state[id]=1;r.track=id;return (en?'Accepted · ':'已接取 · ')+q.name;
    }
    if(action!=='turn'||npc!==q.to||!ready(r,q))return;
    r.state[id]=2;
    s.coins+=q.coins;s.bag.shards+=q.shards;
    if(q.item)gear.grant(s,q.item);
    if(q.event==='bush')r.potions+=3;
    if(r.track===id)r.track=quests.find(t=>t.main&&r.state[t.id]!==2)?.id??quests.length;
    const up=xp(s,q.xp);
    return (up?(en?'Lv.':'升至 Lv.')+r.level+'! ':'')+reward(q)+(q.event==='bush'?(en?' · 3 tonics':' · 热饮 ×3'):'');
  }
  function duel(s,result){
    if(result?.mode!=='ai'||![1,2,3].includes(result.tier)||![0,1,2].includes(result.winner))return;
    const r=s.rpg,t=result.tier;
    if(result.winner!==1){r.streak=0;if(result.winner===2)r.losses++;return}
    r.wins++;r.best=Math.max(r.best,++r.streak);
    s.coins+=20*t;s.medals++;xp(s,40*t);record(s,'duel');
  }
  return {create,valid,zone,safe,npcs,who,nearby,schools,quests,stage,at,mark,record,xp,xpGoal,collection,maxHP,reward,task,duel};
})();
if(typeof module!=='undefined')module.exports=FrostRPG;
