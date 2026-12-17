// Coordinates are in world units at the feet of each sprite. Order is stable across saves.
function createFieldMap(){
  const en=typeof harborEnglish!=='undefined'&&harborEnglish;
  const t=(zh,eng)=>en?eng:zh;
  const width=2400,height=1800,margin=64;
  let seed=3059;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const paths=[
    [[0,980],[365,983],[715,826],[920,860],[1200,933],[1494,881],[1740,939],[2070,830],[2400,770]],
    [[1130,0],[1270,324],[1330,520],[1340,733],[1200,933],[1240,1160],[1050,1440],[1100,1800]],
    [[1200,741],[1200,933],[1370,1100],[1620,1120],[1860,1360],[2050,1460]],
    [[1250,1175],[1040,1215],[795,1150],[578,1260],[370,1480]],
    [[440,955],[398,740],[605,520],[890,430],[1280,480],[1670,300],[2070,420],[2160,796]],
    [[545,1260],[460,960]],[[1350,713],[1630,571],[1900,630],[2080,410]]
  ];
  const plazas=[[1200,890,235],[910,840,107],[1520,815,126],[825,1150,122],[1620,1110,113]];
  const objects=[],spawns=[],beacons=[],details=[];
  const sizes={tower:[84,225,237],lodge:[73,197,224],mill:[80,218,204],garden:[68,182,144],
    pine:[22,100,135],rock:[26,78,50],bush:[20,60,45],lamp:[8,32,70],fence:[35,95,42],chest:[17,52,47],beacon:[24,70,78]};
  const add=(kind,x,y,scale=1)=>{
    const [r,w,h]=sizes[kind];
    const o={id:objects.length,kind,x,y,r:r*scale,w:w*scale,h:h*scale,scale,variant:Math.floor(random()*4),down:false};
    if(kind==='beacon')beacons.push(o);
    objects.push(o);
    return o;
  };
  const tower=add('tower',1200,720);
  add('mill',879,792);
  add('lodge',1510,762);
  add('garden',820,1110);
  add('lodge',1850,548,.84);
  add('mill',513,1348,.85);
  add('lodge',570,461,.94);
  for(const [x,y] of [[1590,1090],[670,595],[603,1290],[1970,601],[1900,1460],[1200,265]])add('beacon',x,y);
  for(const [x,y] of [[1080,770],[1320,770],[957,875],[1428,822],[879,1180],[625,822],[1614,945],[1646,1066],[1800,1260],[653,509],[1300,460],[450,934]])add('lamp',x,y);
  for(const [x,y] of [[1020,755],[1380,755],[800,862],[777,1180],[1550,835],[1642,835],[655,1065],[560,1080],[1700,1275],[1910,645],[2010,645],[1360,1350]])add('fence',x,y);
  for(const [x,y,z] of [[1052,945,1.04],[993,1010,.87],[1365,793,.76],[1391,1140,1.1],[1003,1230,1.08],[934,1161,.7],[1475,1068,.89],[748,965,1.04],[747,718,1.14],[980,618,1.2],[1060,588,.9],[1390,552,1.15],[1604,689,1.22],[1677,699,.85],[1134,1340,1.16],[1195,1394,.94]])add('pine',x,y,z);
  for(const [x,y,z] of [[1334,1026,1.05],[990,797,.85],[766,916,1.1],[1366,1243,1],[1460,590,1],[1590,961,1.2]])add('rock',x,y,z);
  for(const [x,y] of [[1110,1088],[1299,828],[734,1120],[1442,1199],[935,936],[1671,1010]])add('bush',x,y);
  for(const [x,y] of [[1161,1209],[1414,690],[662,1048],[395,495],[1009,343],[1541,359],[2111,826],[1845,1520],[371,1530],[2194,204],[843,1444],[210,705],[2205,1197]])add('chest',x,y);
  function spawn(kind,x,y){spawns.push({kind,x,y})}
  spawn('walker',1460,910);
  spawn('walker',1246,1148);
  spawn('runner',930,1058);
  spawn('brute',1545,933);
  spawn('walker',766,793);
  spawn('walker',1610,1230);
  spawn('runner',1165,527);
  spawn('brute',559,760);
  const space=(x,y,gap)=>objects.every(o=>(o.x-x)**2+(o.y-y)**2>(o.r+gap)**2);
  function edge(x,y){
    details.push({kind:'pine',x,y,scale:.72+random()*.85,variant:Math.floor(random()*4)});
  }
  for(let i=0;i<width;i+=48){edge(i,random()*44);edge(i,height+random()*70)}
  for(let j=0;j<height;j+=52){edge(random()*33,j);edge(width-random()*33,j)}
  for(let i=0;i<270;i++){
    const x=Math.floor(random()*2140)+130,y=Math.floor(random()*1540)+130;
    if((x>690&&x<1700&&y>497&&y<1370)||!space(x,y,72))continue;
    const q=random();
    if(q<.17 && spawns.every(p=>Math.hypot(x-p.x,y-p.y)>136)){
      spawn(['brute','runner','walker'][i%3],x,y);
    }else if(spawns.every(p=>Math.hypot(x-p.x,y-p.y)>66)){
      add(q<.68?'pine':q<.87?'rock':'bush',x,y,.77+random()*.55);
    }
  }
  for(let i=0;i<248;i++){
    const x=random()*width,y=random()*height;
    if(space(x,y,13))details.push({kind:'drift',x,y,scale:.5+random()*.85,variant:i%4});
  }
  // Append to avoid renumbering saved respawn timers.
  for(const [x,y,elite,spell] of [[441,1020,t('霜牙猎首','Frostjaw'),'line'],[1740,547,t('极夜哨卫','Dusk'),'ring'],[1510,1490,t('裂冰巨灵','Iceborn'),'cross']])
    spawns.push({kind:'brute',x,y,elite,spell});
  return {width,height,margin,objects,spawns,details,paths,plazas,beacons,tower};
}
if(typeof module!=='undefined')module.exports=createFieldMap;
