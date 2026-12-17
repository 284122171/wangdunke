// Shared paint and original vector artwork for the equipment desk.
(() => {
  'use strict';
  const materials = {
    gold:  'fffacc ffd864 f7a632 99501c ffbf45',
    wood:  'ffd482 dd883a ad5228 6f2e1c',
    hide:  'f5964c bf5728 77331d 401e23',
    metal: 'e6f8ff 9eb6d3 ffffff 748ca9 3f587d',
    steel: '8caac7 324869 172440 567699',
    ice:   'f6ffff 53faff 009fe7 2751b6',
    sea:   '55e7f2 137fbc 093d78 091e44',
    red:   'ffb167 f44b35 b61d30 6c1232',
    prism: 'fff0ff ff8fee f021b8 8515ce 313ab3',
    dusk:  '9c75ff 463590 251a55 0e143c',
    leaf:  'eeff9c 6fdf65 18a35b 10503f',
    bronze:'ffe8b4 f99957 b03f2b 6c2c23 f29855',
    lava:  'fffbbb ffc838 ff5017 b40b17',
    wave:  'cdffef 3cebd5 078ca4 123f82',
    fur:   'ffffff ffeace c9976c'
  };
  const paint = name => Object.hasOwn(materials, name) ? 'url(#fh-' + name + ')' : name;
  const ink = '#17182b', dark = '#552723', brown = '#803d1a', brass = '#ffd367';
  const snow = '#fffde9', cyan = '#86ffff', blue = '#153a68';

  // A single palette avoids duplicate IDs and keeps repeated icons identical on HUD updates.
  function mount() {
    const defs = Object.entries(materials).map(([name, stops]) => {
      const colors = stops.split(' ');
      return '<linearGradient id="fh-' + name + '" x2="22%" y2="100%">' +
        colors.map((c,i) => '<stop offset="' + i / (colors.length - 1) + '" stop-color="#' + c + '"/>').join('') +
        '</linearGradient>';
    }).join('');
    document.body.insertAdjacentHTML('beforeend',
      '<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs>' + defs + '</defs></svg>');
  }

  const style = (fill, stroke, size) => ' fill="' + paint(fill) + '" stroke="' + paint(stroke) + '" stroke-width="' + size + '"/>';
  const p = (d, fill, stroke = ink, width = 3) => '<path d="' + d + '"' + style(fill,stroke,width);
  const line = (d, stroke, width = 2) => p(d,'none',stroke,width);
  const flat = (d, fill) => p(d,fill,'none');
  const dot = (x,y,r,fill,stroke = 'none',width = 2) =>
    '<circle cx="' + x + '" cy="' + y + '" r="' + r + '"' + style(fill,stroke,width);
  const group = (transform, body) => '<g transform="' + transform + '">' + body + '</g>';
  const mirror = body => body + group('translate(100 0) scale(-1 1)',body);
  const star = (x,y,r,fill = snow) => group('translate('+x+' '+y+') scale('+r/10+')',
    flat('M0-10 2-2 9 0 2 2 0 10-2 2-9 0-2-2Z',fill));
  const snowflake = (x,y) => group('translate('+x+' '+y+')',
    [0,60,120].map(angle => group('rotate('+angle+')',
      line('M0-16V16M-4-13 0-9 4-13M-4 13 0 9 4 13',snow,3.2))).join(''));

  const icons = {};
  icons.bag =
    mirror(p('M18 47Q5 44 5 55L4 77Q4 87 20 88Z','hide') +
      p('M5 52Q12 48 19 52V62H5Z','wood',dark,2) + dot(11,62,2.5,brass,dark,1)) +
    p('M16 34Q16 22 32 20H68Q84 21 84 34L86 80Q86 94 72 94H28Q14 94 14 80Z','hide') +
    p('M13 33Q14 21 28 21H72Q86 21 87 33L83 49Q48 64 17 49Z','wood',dark) +
    line('M17 43Q48 57 83 43','#ffce79',2) +
    p('M50 31 59 39 50 47 41 39Z','gold',dark,1.5) + dot(50,39,3,'#3d262e') +
    p('M23 7H76Q89 7 89 19Q89 29 78 30H24Q11 29 11 18Q11 7 23 7Z','sea') +
    line('M19 12H74',cyan,3) + dot(78,18,9,'sea',blue) + dot(78,18,4,blue,cyan,1.2) +
    mirror(p('M27 6H36V51L31 57 26 50Z','hide',dark,2) +
      p('M23 36H39V48H23Z','gold',dark,2) + line('M28 42H34',dark,3)) +
    p('M29 60H71Q76 60 76 68V82Q76 88 66 88H34Q24 88 24 82V68Q24 60 29 60Z','wood',dark) +
    p('M25 63H75V72Q50 80 25 72Z','hide',dark,2) +
    line('M29 64H70','#ffb76b',2.5) +
    p('M42 68H58V82H42Z','gold',dark,2) + dot(50,75,2.5,dark) + star(70,36,7);

  const ingot = p('M0 20 28 6 51 9 57 26 24 42-3 37Z','steel') +
    p('M0 20 28 6 51 9 23 24Z','metal',blue,2) +
    p('M0 20 23 24 24 42-3 37Z','#9db9d6',blue,2) +
    line('M2 21 23 24 49 10',snow,2.7) + line('M23 25 24 38','#d9f9ff');
  icons.iron = group('translate(40 37)',ingot) + group('translate(7 48)',ingot) +
    group('translate(22 16)',ingot) + star(26,32,11) + star(74,12,8);

  icons.hide = p('M32 9Q49 20 68 9L72 22 90 24 82 37 79 35Q69 51 86 63L94 63 81 82 66 75 68 83 57 79 50 94 42 80 32 84 34 75 18 82 6 63 15 62Q30 47 20 35L16 38 9 23 28 21Z','fur') +
    p('M34 17Q49 26 66 17L69 26 82 29Q64 52 86 67L79 75 65 67 49 83 35 67 21 75 14 67Q37 52 18 29L32 26Z','wood',brown,2) +
    flat('M43 26Q52 33 59 26L56 36 70 33 60 47 64 60 56 57 50 69 42 55 36 61 40 46 32 33 46 37Z','hide') +
    line('M23 30 29 36M26 43 29 47M22 65 27 60M69 32 74 29M71 58 76 64M37 64 44 71','#ffe49a',2.5);

  icons.core = p('M34 4H66L92 30V69L66 95H34L8 69V30Z','metal') +
    p('M34 10H66L86 32V67L66 89H34L14 67V32Z','steel',blue,2) +
    mirror(p('M6 36H20V64H6Z','gold') + line('M10 40V57',snow)) +
    dot(50,50,32,'sea',ink,4) + dot(50,50,27,'ice',cyan,3) +
    p('M50 23 34 49 50 76 66 49Z','ice',snow,2) +
    flat('M50 23V49H34Z',snow) + flat('M50 49H66L50 76Z','#086bc9') + star(49,48,11) +
    line('M41 11H59M41 88H59',cyan,4) + star(78,29,10);

  icons.page = group('rotate(12 50 50)',
    p('M23 11H80V87H24Q13 86 13 77V20Q13 11 23 11Z','hide') +
    p('M24 69H80V83H24Q12 76 24 69Z','fur',dark,2) + line('M30 77H78','#a36435') +
    p('M54 73H69V93L61 86 54 93Z','red',dark,2) +
    p('M26 9H84V71H25Q14 71 14 79V21Q14 9 26 9Z','sea') +
    line('M26 12V68M32 16H78V64H32Z',brass,3) +
    p('M66 10H84V28ZM84 53V71H66Z','gold',brown,1.6) +
    dot(55,40,13,blue,brass) + star(55,40,21,'gold') + dot(55,40,4,'ice',snow,1));

  icons.rifle = group('translate(52 48) scale(.9) rotate(-41)',
    p('M-15-6H17L14 17H3L1 6H-6L-12 18H-20Z','steel') +
    p('M7-8H54V3H7Z','metal') + p('M48-11H60V5H48Z','steel') +
    p('M-53-10H-29L-20-6H38V5H-25L-53 16Z','wood') +
    p('M-59-11H-52V17H-59Z','metal') + line('M-47-5H-32M-47 5-36 2','#ffda80',2.5) +
    p('M-21-11H8V7H-21Z','steel') + dot(-14,-2,3,brass) + line('M-6-2H2',snow) +
    p('M-8-17H6V-9H-8Z','gold',ink,2) + p('M-19-23H20V-15H-19Z','metal') +
    p('M12-27H24V-11H12ZM-22-25H-14V-13H-22Z','steel',ink,2) + line('M21-24V-14',cyan,3) +
    line('M14-3H32',brass,2.7));

  icons.cannon = group('translate(44 54) scale(.92) rotate(-37)',
    p('M-27 4H-6L-16 31-34 30ZM-2 11H13L15 27H1Z','steel') +
    line('M-22 16-26 25',brass,4) +
    p('M-41-14H-10L8-21H44V17H-41L-47 6V-4Z','steel') +
    p('M-37-19H-9V18H-37Z','sea') + p('M-31-17H-17V15H-31ZM2-15H40V11H2Z','ice',blue,2) +
    line('M8-9H39M8 2H39',snow,3) +
    p('M-12-23H2V20H-12ZM30-24H40V18H30Z','gold',ink,2.5) +
    p('M40-21 55-25V20L40 15Z','metal') +
    p('M50-19H56V15H50Z','ice',blue,2) + dot(-5,0,6,blue,ink) + dot(-5,0,3,cyan) + star(54,-9,12));

  icons.jacket =
    mirror(p('M32 22Q15 23 11 43L4 68 21 75 34 49Z','red') +
      line('M14 45 25 50M10 57 22 62','#8c2932',2.5) +
      p('M6 62 25 69 20 82 3 75Z','fur')) +
    p('M26 31H74L80 88Q51 96 20 88Z','red') +
    line('M26 55H74M25 67H75M24 77H76','#921d35',2.3) +
    p('M21 79Q50 84 79 79L82 91Q50 97 18 91Z','fur') +
    p('M47 37H53V86H47Z','gold',dark,1.6) +
    p('M28 29Q17 7 39 5H61Q83 7 72 29L50 46Z','hide') +
    p('M29 19Q50 9 71 19L50 41Z','steel') +
    mirror(p('M50 37Q34 27 33 11Q20 9 21 22Q12 27 24 33Q22 42 34 41L36 46 50 51Z','fur',dark,2.4) +
      line('M32 67 38 62',brass,3)) + dot(50,45,5,'gold',dark);

  icons.plate = p('M25 15H75L85 41 75 86 50 94 25 86 15 41Z','steel') +
    p('M23 25Q50 39 77 25L77 60 50 74 23 60Z','metal') +
    mirror(p('M45 34 20 21 27 54 48 66Z','steel',blue,2) +
      p('M35 19 24 9Q7 10 4 34L16 48 29 43Z','metal') +
      p('M4 34 24 30 29 40 15 47 4 43Z','gold',ink,2) +
      line('M11 27Q16 14 23 14',snow,3) + line('M25 69 48 80M27 78 48 88','#9dbbd6',3)) +
    p('M30 11Q50 16 70 11L64 27 50 36 36 27Z','gold') +
    flat('M37 16H63L50 28Z',ink) + p('M50 30 62 42 50 63 38 42Z','gold',ink,2) +
    p('M50 35 56 42 50 54 44 42Z','ice',snow,1.5) + star(77,13,9);

  icons.scope = group('translate(49 51) scale(.94) rotate(-39)',
    p('M-30-14H41V14H-30Z','steel') +
    p('M-2-24H15V-11H-2Z','metal') + p('M22-17 47-20V20L22 17Z','steel') +
    p('M35-20H43V20H35ZM-16-19H-8V19H-16Z','gold',ink,2) +
    dot(7,0,11,'metal',ink) + dot(7,0,6,'steel',ink) + line('M4 2 10-2',snow,2.5) +
    dot(-27,0,27,'steel',ink,3) + dot(-27,0,22,'gold',ink) +
    dot(-27,0,18,'sea',blue) + dot(-23,-6,7,'#8bfffba6') +
    group('rotate(39 -27 0)',line('M-43 0H-11M-27-16V16',cyan,2.4) + dot(-27,0,3,'#ffeb7d')));

  icons.pendant =
    mirror(line('M17 7Q24 26 49 27',ink,9) + line('M17 7Q24 26 49 27',brass,5) +
      line('M22 6 15 10M27 15 21 20M36 20 31 26',brown,3)) +
    dot(50,29,15,'gold',ink,3) + dot(50,29,8,'ice',dark) +
    p('M43 42V73Q30 73 24 60L32 55 8 51 7 77 15 70Q24 87 50 95Q76 87 85 70L93 77 92 51 68 55 76 60Q70 73 57 73V42Z','gold') +
    p('M29 40H71V51H29Z','gold',dark,2) +
    line('M33 43H65M47 54V81M26 76Q31 81 41 83',snow,3) + star(54,24,9);

  icons.grenade = group('rotate(24 50 50)',
    dot(71,17,11,'none',ink,8) + dot(71,17,11,'none',brass,4) +
    p('M30 11H64L80 36 74 44 59 24H31Z','metal') +
    p('M35 14H61V37H35Z','steel') + p('M29 29H67V43H29Z','gold') +
    p('M25 36H72L84 57 78 81 65 93H32L18 80 13 57Z','sea') +
    line('M19 49H78M19 76H78M36 39Q26 67 39 89M62 39Q72 67 59 89',cyan,2.5) +
    dot(49,63,19,'ice',blue,3) + snowflake(49,63) + star(25,45,9));

  const handle = p('M44 24H56L58 95H42Z','wood') + line('M48 39V84','#ffd794',2.4) +
    p('M42 82H58V93H42Z','gold',dark,2);
  icons.repair = group('translate(0 6) rotate(-43 50 50)',
    p('M44 37Q27 28 39 7L45 22 56 21 60 6Q77 26 57 38L59 88Q49 99 41 88Z','metal') +
    line('M50 42V75',blue,4) + dot(50,85,4,ink)) +
    group('translate(0 6) rotate(42 50 50)',handle +
      p('M22 12H68L82 27 63 26 60 33H22Z','metal') +
      p('M17 9H30V36H17ZM42 9H56V34H42Z','gold',ink,2)) + star(80,43,11);
  icons.mining = group('rotate(41 50 50)', handle +
    p('M3 42Q18 8 50 10Q82 8 97 42Q49 17 3 42Z','metal') +
    line('M20 26Q49 6 80 26',snow,3) +
    p('M40 6H60V35L50 39 40 35Z','gold') + dot(50,23,6,'ice',blue)) +
    star(12,41,11,brass) + star(74,84,8);

  icons.assault = group('translate(50 50) rotate(42)',
    p('M-7 12H7V51H-7Z','red') + line('M-6 28 6 22M-6 37 6 31M-6 46 6 40',brass,2.6) +
    dot(0,51,9,'gold',ink,3) +
    p('M0-59 15-37 10 20H-10L-15-37Z','metal') +
    flat('M0-55V14H-6L-11-36Z',snow) + flat('M0-39 6-27 3 17H0Z',blue) +
    p('M-28 9-12 15H12L28 9 25 24H-25Z','gold') +
    p('M0 8 11 19 0 30-11 19Z','red',ink,2) + star(-2,17,5));
  icons.bulwark = p('M50 4Q69 15 91 17L88 54Q82 82 50 96Q18 82 12 54L9 17Q31 15 50 4Z','gold') +
    p('M50 15 80 25 77 55Q70 76 50 84Q30 76 23 55L20 25Z','sea',dark,2.5) +
    flat('M50 17 23 27 26 54Q32 72 50 81Z','#50d5ff73') +
    mirror(dot(16,23,3,snow,brown,1.6) + dot(21,60,3,snow,brown,1.6)) +
    p('M50 26 57 41 72 43 61 55 64 70 50 62 36 70 39 55 28 43 43 41Z','gold',dark,2) +
    flat('M50 30V49L34 45 45 43Z',snow) + star(76,17,11);
  icons.logistics = p('M6 22 55 7 94 21V76L45 94 6 78Z','wood') +
    p('M6 22 55 7 94 21 45 39Z','#ffbb58',dark,2) +
    p('M6 22 45 39V94L6 78Z','hide',dark,2.5) +
    line('M19 30V80M32 35V85M60 39V85M77 34V79M24 28 71 13M38 32 83 17',brown,2.5) +
    p('M47 80 84 27 93 33 55 88Z','wood',dark,2) +
    p('M7 30 43 76V89L7 45Z','wood',dark,2) +
    line('M8 24 45 39 93 22M47 80 84 27','#ffe283',2.5) +
    p('M36 35 45 38 54 35V52L45 56 36 52ZM36 79 45 82 54 79V90L45 94 36 90ZM6 22 15 26V41L6 38ZM85 25 94 21V36L85 39ZM85 67 94 63V76L85 79ZM6 65 15 69V81L6 77Z','metal',ink,2) +
    dot(45,46,3,ink) + dot(45,87,2.5,ink);

  // The legendary set shares gold filigree, amethyst and cut crystal.
  icons.aurora = group('translate(49 50) rotate(-39) scale(.85)',
    p('M-30 3H-9L-21 41-38 37-29 19-52 11-45-9Z','dusk') +
    p('M-37 31-18 36-21 42-40 38ZM-45-17H24L32-9H-30L-35 12-53 17-53-13Z','gold') +
    line('M-27 8-33 29M-15 24Q-6 30 1 11',brass,3) +
    line('M-28 26-24 17M-46-6V6','#ff77ed',3.5) +
    p('M-12-16H46V8H-15L-23-2Z','prism',ink,3) +
    line('M-2-8H39','#fff2ff',4) + line('M-4 2H41','#ff80e4',2.5) +
    p('M30-21 50-17 55-24 55 13 49 8 30 13 36-1Z','gold') +
    p('M40-13H48L50 4H40Z','dusk',brown,1.6) + line('M45-9V1',cyan,2.8) +
    p('M-23-9-39-30-15-23-6-10 23-21 12-5 23 6 3 10-8 17-29 3Z','gold') +
    flat('M-31-23-17-19-14-12ZM-2-4 14-15 6-4 13 3-1 4Z','dusk') +
    p('M-13-19-2-4-12 11-24-4Z','prism',ink,2.2) +
    star(-13,-5,9) + star(52,-8,11) + star(8,-19,6,'#ffbaff'));

  icons.aegis = mirror(p('M24 34 44 64 32 84 10 93 16 68 7 73 14 42Z','red') +
    line('M15 85 27 69M12 67 16 61',brass,2.6)) +
    p('M22 23H78L84 49 70 73 74 85 50 95 26 85 30 73 16 49Z','dusk') +
    p('M30 7Q50 13 70 7L65 26 50 39 35 26Z','gold') +
    flat('M37 14H63L50 29Z',ink) +
    mirror(p('M4 44 9 25 5 10 27 18 40 32 25 50 16 46 12 54Z','gold') +
      p('M9 37 15 29 12 19 25 24 32 32 21 41Z','red',dark,1.8) +
      p('M26 37 51 50 51 75 24 55 22 48 40 56Z','gold',ink,2) +
      line('M30 66 48 78M33 78 49 87','#ffb63d',3) +
      line('M10 15 25 21M29 42 41 49',snow,2)) +
    p('M50 27 65 43 50 69 35 43Z','gold') +
    p('M50 33 60 44 50 61 40 44Z','prism',dark,1.6) +
    flat('M50 35V44H42Z',snow) + star(51,44,7) + star(80,19,10);

  icons.polaris = dot(50,50,39,'gold',ink,3) + dot(50,50,33,'dusk',brown) +
    [0,90,180,270].map(deg => group('rotate('+deg+' 50 50)',
      p('M16 16 43 26 50 50 26 43Z','gold',ink,2) +
      p('M23 23 37 29 29 37Z','prism',dark,1.5) + dot(24,39,2.3,snow))).join('') +
    p('M50 3 64 36 97 50 64 64 50 97 36 64 3 50 36 36Z','gold',ink,2.5) +
    p('M50 14 60 40 86 50 60 60 50 86 40 60 14 50 40 40Z','ice',snow,2) +
    flat('M50 15V50L60 40ZM50 50H85L60 60ZM50 50V85L40 60ZM50 50H15L40 40Z','#174bdc') +
    dot(50,50,13,'sea',cyan,2) + star(50,50,17) + star(78,22,9);

  // Regional trophies. Silhouettes and accents echo each landscape.
  icons.thorn = group('rotate(36 50 50)',
    line('M6 54 50 71 94 54',ink,5) + line('M6 54 50 71 94 54',snow,2) +
    p('M42 32H58L56 71 61 92 39 96 44 72Z','wood') +
    p('M39 84 59 80 62 93 38 97ZM41 60H59V70H41Z','gold',ink,2) +
    mirror(p('M46 26 27 23 30 31 14 35 6 27 8 42 3 57 18 51 25 39 23 50 45 41Z','leaf') +
      line('M9 50Q18 34 40 33','#dbfd84',3) +
      p('M28 31 21 18 36 27Z','gold',ink,2) + dot(9,52,4,'gold',ink,2)) +
    line('M50 16V59',dark,7) + line('M50 16V59',brass,3) +
    p('M50 2 62 23 50 18 38 23Z','metal') + flat('M50 5V16L59 20Z',snow) +
    p('M50 29 63 40 50 56 37 40Z','gold') +
    p('M50 35 56 40 50 48 44 40Z','leaf',ink,1.6) + star(51,38,8));

  icons.copper =
    p('M23 18H77L85 43 72 66 76 84 50 94 24 84 28 66 15 43Z','steel') +
    p('M28 9Q50 17 72 9L68 27 50 36 32 27Z','bronze') +
    flat('M35 16Q50 20 65 16L50 30Z',ink) +
    [0,11,22].map(y=>group('translate(0 '+y+')',
      p('M26 48 50 55 74 48 72 60 50 69 28 60Z','bronze',ink,2) +
      line('M30 53 50 60 70 53','#ffce86',2.6))).join('') +
    mirror(p('M4 45V25L16 13 33 16 40 35 21 54Z','bronze') +
      p('M4 36 15 37 27 30 31 38 17 47 4 45Z','gold',dark,2) +
      line('M9 28 18 19 27 20','#ffe5b0',3) + dot(18,28,3,brass,dark,1.5) +
      p('M22 38 33 29 50 38 50 64 23 53Z','bronze') +
      line('M27 41 42 49','#ffdb9c',3)) +
    p('M50 32 62 38V52L50 60 38 52V38Z','gold') +
    dot(50,45,8,ink) + dot(50,45,5,'wave') + star(49,44,6) + star(80,20,9);

  icons.bone = group('rotate(-18 50 50)',
    dot(50,58,30,'none',ink,20) + dot(50,58,30,'none','bronze',14) +
    line('M21 67Q32 98 65 87M71 79 78 68','#fff2ad',4) +
    mirror(p('M25 43 11 48 16 61 31 57Z','gold',ink,2) +
      p('M27 26Q13 29 14 9Q1 28 24 40Z','fur',ink,2.6)) +
    p('M21 32Q21 7 50 6Q79 7 79 32L74 48 65 51 61 61H39L35 51 26 48Z','fur') +
    mirror(p('M28 32 45 36Q45 50 31 44Z','dusk',ink,2) +
      dot(37,39,3,cyan) + line('M44 60V54M27 27 33 18','#926338',2.6)) +
    flat('M50 42 55 51 50 49 45 51Z',ink) +
    p('M50 10 59 20 50 31 41 20Z','gold',dark,2) +
    p('M50 14 55 20 50 26 45 20Z','prism',ink,1.6) + star(52,18,7) + star(77,75,10));

  icons.ember = group('translate(46 54) rotate(-33) scale(.87)',
    p('M-32 7H6L-8 22H-16L-24 39-41 32Z','bronze') +
    line('M-25 15-32 30',ink,4) +
    p('M-49-11-36-23-10-19 3-26 43-21V21H-42L-49 12Z','steel') +
    p('M-38-19-17-15V14L-39 17ZM-9-17H40V14H-9Z','lava',ink,2) +
    p('M-13-22 3-24 10-7 3 17H-12L-5-3ZM10-21H20L27-5 19 18H10L16-3Z','bronze') +
    p('M25-26 44-21 54-28V25L42 18 25 22 32-2Z','bronze') +
    line('M38-14V11',brass,4) + line('M48-16V12',ink,5) +
    dot(-27,0,16,'steel',ink,3) + dot(-27,0,12,'red',brass,2) +
    p('M-29 9Q-37 5-34-5L-30-1Q-23-6-26-11Q-11 4-26 10L-27 3Z','gold',dark,1.3) +
    p('M54-14 63-19 59-7 72-1 61 4 66 12 54 9Z','lava',dark,2) +
    star(56,-2,13) + star(14,-31,8,brass));

  icons.tide =
    p('M23 27 32 13Q50 21 68 13L77 27 71 81 50 94 29 81Z','sea') +
    p('M26 11 50 28 74 11 71 27 50 42 29 27Z','metal') +
    [0,12,24].map(y=>group('translate(0 '+y+')',
      p('M25 43Q35 54 50 47Q65 54 75 43L70 59 50 68 30 59Z','wave',blue,2.4) +
      line('M32 54 50 61 68 54',cyan,2.6))).join('') +
    mirror(p('M36 34 17 7 16 21 3 17 8 34 3 39 12 57 26 44Z','wave') +
      line('M10 26 22 36M12 41 17 43M21 19 28 30',snow,2.5) +
      p('M50 36 31 24 18 38 28 51 50 63Z','sea',ink,2.2) +
      p('M50 43 37 36 20 32 26 46 37 50 50 61Z','gold',ink,2.2) +
      line('M28 39 44 47','#fff8bb',2.4)) +
    p('M50 25 64 39 59 55 50 66 41 55 36 39Z','wave') +
    dot(50,43,10,'fur',brass,2.5) + dot(47,40,4,snow) + star(45,38,8) + star(78,24,10);

  icons.star =
    mirror(line('M16 7Q25 24 48 28',ink,9) + line('M16 7Q25 24 48 28',brass,5) +
      line('M17 13 22 9M25 22 30 16M37 27 40 21',brown,2.5)) +
    dot(50,28,12,'gold',ink,3) + dot(50,28,6,'prism',dark,2) +
    p('M18 26Q4 72 50 79Q83 80 92 44Q99 91 50 93Q-5 86 18 26Z','gold') +
    line('M17 66Q25 83 46 87M71 84Q82 79 86 69',snow,3) +
    p('M52 29 61 43 83 38 72 58 79 73 54 67 33 76 36 56 20 45 44 44Z','dusk') +
    p('M52 24 61 44 81 51 62 58 51 81 42 59 22 51 43 44Z','gold',ink,2) +
    p('M52 34 58 46 71 51 58 56 51 70 46 56 33 51 46 47Z','prism',dark,1.5) +
    star(52,51,13) + star(80,20,11,brass) + star(93,31,5) + star(17,75,7);

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded',mount,{once:true});
  window.gearIcon = id => Object.hasOwn(icons,id)
    ? '<svg class="gearIcon" aria-hidden="true" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">' + icons[id] + '</svg>'
    : '';
})();
