// Trail junctions, landmarks and ambushes are authored in world coordinates.
// A fixed seed fills the intervening clearings. Object and spawn order is
// repeatable because the patrol save references them by index.
function createRegionMap(id) {
  'use strict';
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const regions = [
    null,
    {
      name:t('苍翠林海','Greenveil Woods'), start:[405,1290], resources:[54,16,23],
      labels:[[t('鹿鸣坡','Elk Hill'),640,200],[t('雾松涧','Pine Run'),1930,265],[t('古藤洼地','Vine Hollow'),835,1570]],
      paths:[
        [[405,1290],[240,960],[380,675],[620,475],[995,575],[1230,900],[980,1240],[675,1430],[405,1290]],
        [[1230,900],[1260,520],[1590,365],[1990,480],[2160,830],[1940,1110],[1580,1170],[1230,900]],
        [[380,675],[700,830],[1230,900]],
        [[980,1240],[1230,1490],[1720,1510],[1940,1110]]
      ],
      beacons:[[620,475],[2160,830],[1230,1490]],
      elites:[[700,830,t('荆棘古树','Thorn')],[1590,365,t('雾隐枭卫','Mistowl')],[1720,1510,t('碧藤祭司','Ivy Sage')]],
      barriers:[['pine',500,940,910,1050],['pine',1490,735,1830,620],
        ['pine',1640,905,1910,805],['fence',780,355,1030,355]]
    },
    {
      name:t('赤铜矿渊','Copper Depths'), start:[370,520], resources:[17,50,14],
      labels:[[t('旧矿井','Old Mine'),en?820:770,260],[t('碎石沟','Ravine'),1540,345],[t('铜锈坑道','Rust Tunnel'),510,1505]],
      paths:[
        [[370,520],[370,890],[690,890],[690,1200],[970,1480],[1780,1480],[2010,1250],[2140,1120],
          [2140,550],[1840,250],[1170,250],[900,520],[370,520]],
        [[690,890],[1300,890],[1640,550],[2140,550]],
        [[1300,890],[1660,1250],[2010,1250]],
        [[900,520],[900,890],[900,1110],[1270,1480]]
      ],
      beacons:[[1170,250],[2140,1120],[970,1480]],
      elites:[[690,890,t('铜锤监工','Mallet')],[1640,550,t('裂岩甲兽','Cragjaw')],[1660,1250,t('熔金傀儡','Aurum')]],
      barriers:[['rock',565,710,805,710],['rock',1120,585,1345,360],
        ['fence',1060,700,1300,700],['rock',1635,860,1945,860],
        ['rock',1230,1150,1460,1380],['fence',325,1140,555,1140]]
    },
    {
      name:t('白骨遗城','Bonekeep'), start:[1200,1470], resources:[20,27,14],
      labels:[[t('西瓮城','West Gate'),570,170],[t('断魂街','Soul Row'),1640,685],[t('埋骨庭','Graveyard'),1880,1650]],
      paths:[
        [[1200,1470],[330,1470],[330,885],[330,300],[1200,300],[2070,300],[2070,885],[2070,1470],[1200,1470]],
        [[765,540],[1635,540],[1635,1210],[765,1210],[765,540]],
        [[1200,1470],[1200,1210],[1200,885],[1200,540],[1200,300]],
        [[330,885],[765,885],[1200,885],[1635,885],[2070,885]]
      ],
      beacons:[[330,885],[1200,300],[2070,885]],
      elites:[[765,540,t('白骨统领','Marrow')],[1200,885,t('朽冠城主','Rot King')],[1635,540,t('冥火将军','Hellfire')]],
      barriers:[['fence',500,660,500,740],['fence',500,1120,500,1360],
        ['fence',500,410,990,410],['fence',1410,410,1900,410],
        ['fence',1890,520,1890,750],['fence',1890,1050,1890,1360],
        ['fence',890,1045,1050,1045],['fence',1350,1045,1510,1045]]
    },
    {
      name:t('熔火裂谷','Ember Rift'), start:[1990,1320], resources:[18,43,13],
      labels:[[t('赤灰崖','Ash Bluff'),820,210],[t('熔铁口','The Vent'),1950,715],[t('烬石原','Ashfield'),485,1535]],
      paths:[
        [[1990,1320],[1550,1460],[1350,1170],[1200,945],[785,830],[960,480],[390,300]],
        [[1200,945],[1590,780],[1440,425],[1770,270],[1970,525],[2140,940],[1990,1320]],
        [[785,830],[520,1080],[785,1485],[1350,1170]],
        [[520,1080],[250,740],[390,300]],
        [[960,480],[1190,645],[1440,425]]
      ],
      beacons:[[390,300],[785,1485],[1770,270]],
      elites:[[1970,525,t('焦土战兽','Scorch')],[520,1080,t('赤焰魔使','Cinder')],[1200,945,t('焚岩巨人','Basalt')]],
      barriers:[['rock',480,520,695,690],['rock',820,1080,1110,1180],
        ['rock',1560,990,1830,890],['rock',1580,1100,1720,1305],
        ['rock',1010,195,1310,355],['rock',1660,475,1795,695]]
    },
    {
      name:t('沉船海湾','Shipwreck Bay'), start:[2000,515], resources:[36,23,20],
      labels:[[t('浅滩营地','Sandbar'),505,300],[t('断桅港','Mast Port'),1330,675],[t('海雾礁','Mist Reef'),1770,1565]],
      paths:[
        [[2000,515],[1560,245],[1200,290],[790,405],[440,675],[330,940],[530,1280],
          [980,1460],[1420,1510],[1820,1350],[2070,1130]],
        [[440,675],[790,745],[1120,910],[1610,910],[2070,1130]],
        [[790,405],[790,745],[760,1050],[530,1280]],
        [[1120,910],[1120,1210],[980,1460]],
        [[1820,1350],[1610,910],[1610,575],[2000,515]]
      ],
      beacons:[[330,940],[1560,245],[1820,1350]],
      elites:[[790,745,t('潮汐水手','Riptide')],[1120,1210,t('幽船舵手','Pilot')],[2070,1130,t('深海猎手','Harpoon')]],
      barriers:[['fence',990,475,1435,475],['fence',990,560,1240,560],
        ['fence',1280,1055,1500,1055],['fence',1280,1310,1530,1310],
        ['rock',905,990,905,1320],['rock',1815,740,2120,790]]
    },
    {
      name:t('星辉神殿','Starfall Temple'), start:[1200,905], resources:[19,34,15],
      labels:[[t('弦月阶','Moon Steps'),650,460],[t('朝星台','East Spire'),en?1700:1770,445],[t('天穹圣坛','Sky Altar'),1200,1505]],
      paths:[
        [[1200,195],[1500,620],[2130,670],[1650,1040],[1780,1545],[1200,1260],
          [620,1545],[750,1040],[270,670],[900,620],[1200,195]],
        [[900,620],[1200,620],[1500,620],[1650,1040],[1200,1260],[750,1040],[900,620]],
        [[1200,620],[1200,905],[1200,1260]],
        [[750,1040],[1200,905],[1650,1040]]
      ],
      beacons:[[1200,195],[620,1545],[1780,1545]],
      elites:[[270,670,t('弦月守卫','Luna')],[2130,670,t('落星执事','Vega')],[1200,1260,t('星陨先知','Oracle')]],
      barriers:[['rock',570,425,830,340],['rock',1570,340,1830,425],
        ['rock',340,1060,490,1220],['rock',1910,1220,2060,1060],
        ['fence',995,1610,1405,1610]]
    }
  ];
  const plan = regions[id];
  if (!Number.isInteger(id) || !plan) throw new RangeError('Unknown field region: ' + id);
  const width=2400, height=1800, margin=64;
  const entry={x:plan.start[0],y:plan.start[1],r:125};
  const {name,paths,labels} = plan;
  const objects=[], details=[], beacons=[], plazas=[[entry.x,entry.y,180]];
  const spawns=plan.elites.map(([x,y,elite],i)=>({kind:'brute',x,y,elite,spell:['line','ring','cross'][i]}));
  const sizes={pine:[22,100,135],rock:[26,78,50],bush:[20,60,45],lamp:[8,32,70],
    fence:[35,95,42],chest:[17,52,47],beacon:[24,70,78],landmark:[48,132,160]};
  let seed = 7823 + id*503;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  function add(kind,x,y,scale=1) {
    const [r,w,h]=sizes[kind];
    const o={id:objects.length,kind,x,y,r:r*scale,w:w*scale,h:h*scale,scale,
      variant:kind==='landmark'?id-1:Math.floor(random()*4),down:false};
    objects.push(o);
    return o;
  }
  const landmark=add('landmark',entry.x+150,entry.y-112);
  for(const [x,y] of plan.beacons) {
    beacons.push(add('beacon',x,y));
    plazas.push([x,y,115]);
  }
  for(const z of spawns) plazas.push([z.x,z.y,165]);
  const free=(x,y,gap)=>objects.every(o=>(o.x-x)**2+(o.y-y)**2>(o.r+gap)**2);
  const outside=(x,y,r)=> (x-entry.x)**2+(y-entry.y)**2>r*r;
  // Leave each arena and the patrol boss's arrival point unobstructed.
  const room=(x,y)=>outside(x,y,218) && beacons.every(b=>
    (x-b.x)**2+(y-b.y)**2>110**2 && (x-b.x-110)**2+(y-b.y-45)**2>98**2) &&
    spawns.every(p=>(x-p.x)**2+(y-p.y)**2>(p.elite?130:88)**2);
  for(const [kind,x1,y1,x2,y2] of plan.barriers) {
    const steps=Math.max(1,Math.floor(Math.hypot(x2-x1,y2-y1)/(sizes[kind][0]*2+3)));
    for(let i=0;i<=steps;i++) {
      const x=Math.round(x1+(x2-x1)*i/steps), y=Math.round(y1+(y2-y1)*i/steps);
      if (room(x,y) && free(x,y,sizes[kind][0])) add(kind,x,y);
    }
  }
  for (const [x,y] of plan.beacons) {
    for (const sign of [-1,1]) if (free(x+sign*88,y-85,35)) add('lamp',x+sign*88,y-85);
  }
  const trails=[];
  for(const trail of paths) for(let i=1;i<trail.length;i++) {
    const [x,y]=trail[i-1], dx=trail[i][0]-x, dy=trail[i][1]-y;
    trails.push({x,y,dx,dy,length2:dx*dx+dy*dy});
  }
  function onTrail(x,y) {
    return trails.some(t=>{
      const a=x-t.x,b=y-t.y;
      const u=Math.max(0,Math.min(1,(a*t.dx+b*t.dy)/t.length2));
      return (a-u*t.dx)**2+(b-u*t.dy)**2<72**2;
    });
  }
  // Three patrol types share the road network, with empty pockets for kiting.
  for(let i=0;i<480 && spawns.length<33;i++) {
    const t=trails[Math.floor(random()*trails.length)], u=random();
    const x=Math.round(t.x+u*t.dx+(random()-.5)*250);
    const y=Math.round(t.y+u*t.dy+(random()-.5)*250);
    if (x<125||x>2275||y<125||y>1675||!outside(x,y,355)||!free(x,y,70)) continue;
    if (spawns.some(p=>(x-p.x)**2+(y-p.y)**2<155**2)) continue;
    spawns.push({kind:['walker','runner','brute','walker'][spawns.length%4],x,y});
  }
  const [trees,ores,herbs]=plan.resources;
  for(const [kind,count] of [['chest',10],['pine',trees],['rock',ores],['bush',herbs]]) {
    let placed=0;
    for(let i=0;i<1200 && placed<count;i++) {
      const x=135+Math.floor(random()*2130), y=135+Math.floor(random()*1530);
      if(!free(x,y,75)||!room(x,y)||onTrail(x,y))continue;
      if(kind==='chest' && objects.some(o=>o.kind==='chest' && (x-o.x)**2+(y-o.y)**2<340**2))continue;
      add(kind,x,y,kind==='chest'?1:.8+random()*.46);
      placed++;
    }
  }
  const edge=(x,y)=>details.push({kind:id===1||id===5?'pine':'rock',x,y,
    scale:.85+random()*.64,variant:Math.floor(random()*4)});
  for(let x=0;x<width;x+=53){edge(x,random()*35);edge(x,height+random()*35)}
  for(let y=0;y<height;y+=56){edge(random()*25,y);edge(width-random()*25,y)}
  for(let i=0;i<235;i++) {
    const x=random()*width,y=random()*height;
    if(free(x,y,12))details.push({kind:'drift',x,y,scale:.4+random(),variant:i%4});
  }
  return {region:id,name,width,height,margin,entry,landmark,objects,spawns,details,paths,plazas,beacons,labels};
}
if(typeof module!=='undefined')module.exports=createRegionMap;
