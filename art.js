import { covers } from './store.js';

export const ICONS = {
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  heart: 'M12 21C-6 10 5 -2 12 6C19 -2 30 10 12 21Z',
  star: 'M12 2L15 8.5L22 9L17 14L18.4 21L12 17.5L5.6 21L7 14L2 9L9 8.5Z',
  globe: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  down: 'M6 9L12 15L18 9',
  back: 'M20 12H4M11 5L4 12L11 19',
  play: 'M6 3L21 12L6 21Z',
  pause: 'M6 4H9V20H6ZM15 4H18V20H15Z',
  clock: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L16 14',
  sun: 'M18 12A6 6 0 1 1 6 12A6 6 0 1 1 18 12M12 1V3M12 21V23M1 12H3M21 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
  volume: 'M11 5L6 9H2V15H6L11 19V5ZM15.5 8.5Q18 12 15.5 15.5M18.5 5.5Q22.5 12 18.5 18.5',
  snail: 'M3 18H19A3 3 0 0 0 21 13M13 18A5 5 0 1 1 13 8A3 3 0 1 1 10 11M19 13L21 9M17 13L18 9',
  echo: 'M4 12A8 8 0 0 1 18 7M20 12A8 8 0 0 1 6 17M15 7H18V4M9 17H6V20',
  basket: 'M5 10L8 4M19 10L16 4M3 10H21L19 20H5L3 10ZM9 14V17M15 14V17',
  sparkle: 'M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z',
  flame: 'M12 2C14 6 19 8 19 14A7 7 0 0 1 5 14C5 10 8 8 9 5C10 7 12 7 12 2Z',
  tree: 'M12 22V14M7 15A5 5 0 1 1 10 6A4.5 4.5 0 1 1 16 7A4.5 4.5 0 1 1 17 15Z'
};

export function icon(name, fill = 'none') {
  return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" fill="${fill}"><path d="${ICONS[name] || ICONS.star}"/></svg>`;
}

export function illustration(story) {
  if (covers.has(story.id)) {
    return `<img class="art" alt="" src="${covers.get(story.id)}">`;
  }
  return scene((story.art ?? 0) % 7);
}

export function scene(id) {
  const [sky, hill, leaf, dark, fur, light] = [
    ['#c8f1df','#99dcc0','#39ae86','#146b60','#ff982b','#fff2cf'],
    ['#ffdf88','#efb75c','#85aa49','#26785a','#914525','#ffcd92'],
    ['#ade6f6','#82cbd9','#47aca5','#236f78','#809bdb','#b7c8f9'],
    ['#ffbf99','#ec8763','#bc5e43','#783842','#ffb538','#ffe6a2'],
    ['#d9caff','#aba2df','#7974b5','#55488c','#438cc2','#a6ebfa'],
    ['#ffd5de','#efa4a6','#9fba6a','#457859','#fff5dd','#f9bba7'],
    ['#c7edaa','#94d197','#52aa86','#166554','#97ce55','#d4ee92']
  ][id];
  const ink = '#462724';
  const oval = (x,y,a,b,c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
  const path = (d,c) => `<path d="${d}" fill="${c}"/>`;
  const line = (d,w=3,c=ink) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const move = (x,y,r,s,art) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`;
  const mirror = art => art + `<g transform="scale(-1 1)">${art}</g>`;
  const plant = (x,y,r,s,c) => move(x,y,r,s,
    path('M0 0Q-55 -49 0 -112Q51 -55 0 0',c)+line('M0 -3V-80M0 -29L15 -43M0 -45L-14 -58',2,'#ffffff42'));
  const eyes = mirror(oval(30,2,6,8,ink)+oval(28,0,2,2,'white')+oval(44,15,10,5,'#ff817684'));
  const muzzle = oval(0,23,34,21,light)+path('M-10 13Q0 9 10 13Q0 30 -10 13',ink)+line('M0 20Q-7 31 -15 24M0 20Q7 31 15 24');
  const ear = mirror(oval(50,-43,23,23,id===0?ink:fur)+oval(50,-43,14,14,light));
  const stripes = mirror(path('M10 -60Q12 -39 19 -31L25 -57M-7 -62L0 -30L7 -62M-66 -16L-43 -9L-66 -4M-66 3L-50 9L-63 17',ink));
  const book = mirror(path('M0 8L-78 -12L-67 46L0 65','#104d55')+
    path('M0 4Q-21 -10 -73 -16L-62 39Q-26 42 0 59','#fff1c9')+
    path('M0 10L-79 -8L-67 43L0 63','#138b82')+
    line('M-6 14L-6 56',2,'#65bfb2')+oval(-72,20,15,12,fur)+line('M-70 15l-1 5m-6 -6l-1 5',2,'#bc5921'));
  const bird = (c) => oval(0,0,45,49,c)+oval(0,21,32,27,'#fff2ca')+
    move(0,-9,0,.81,eyes)+path('M-10 0L0 -5L10 0L0 11','#ff9a22')+path('M0 -42Q-22 -71 -1 -55Q14 -68 5 -42',c);
  let animal = oval(0,75,62,63,fur);
  if (id===3) animal+=Array.from({length:12},(_,i)=>move(0,0,i*30,1,oval(0,-68,35,37,'#ba4720'))).join('')+oval(0,0,87,88,'#d85a21');
  if (id===2) animal+=mirror(oval(63,4,50,65,fur)+oval(70,3,32,48,light));
  if (id===5) animal+=mirror(move(30,-62,15,1,oval(0,0,19,51,fur)+oval(0,0,10,39,light)));
  if (id===6) animal+=oval(0,93,105,65,dark)+mirror(oval(41,78,29,22,leaf));
  if ([0,1,3].includes(id)) animal+=ear;
  animal+=oval(0,0,67,62,fur);
  if (id===0) animal+=stripes+mirror(oval(29,26,32,19,light)+line('M25 -19l8 -2',4));
  if (id===1) animal+=mirror(oval(22,0,34,37,light))+oval(0,23,43,28,light)+path('M-18 -54Q-5 -87 9 -71L3 -64Q21 -74 19 -55',fur);
  animal+=eyes;
  if (id===2) animal+=line('M0 15C0 93 65 94 75 48',29,'#9fb9f0')+line('M-6 24h12M-4 33h12M1 43l10 -3',2,'#526bb0');
  else if (id===1 || id===6) animal+=line('M-16 20Q0 39 16 20',4)+mirror(oval(5,12,2,2,ink));
  else animal+=muzzle;
  if (id===0) animal+=move(0,61,0,1,book);
  if (id===4) animal=move(-48,0,10,1,bird(fur))+move(48,6,-12,.9,bird('#ed7667'))+oval(0,58,118,28,'#915637')+line('M-103 51Q0 88 104 51',6,'#d08d49');
  const butterfly = mirror(oval(7,-6,7,10,'#ff9646')+oval(6,5,5,6,'#ffca39'))+line('M0 -7V8');
  const foliage = mirror(plant(194,220,-39,1.25,leaf)+plant(180,228,-7,1.5,dark)+plant(164,222,-71,.95,dark)+plant(130,241,-36,.8,leaf)+
    move(175,181,10,.7,line('M0 0V40',4,dark)+mirror(oval(5,0,6,7,'#fff6d1'))+oval(0,-6,6,6,'white')+oval(0,0,4,4,'#ffb022')));
  return `<svg class="art" viewBox="0 0 400 220" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <rect width="400" height="220" fill="${sky}"/>
    ${oval(285,74,51,51,'#fff7c0')+oval(90,64,48,8,'#ffffff88')+oval(94,58,22,13,'#ffffff88')}
    ${path('M0 150Q70 49 186 145Q304 46 400 119V220H0',hill)+path('M0 136Q109 180 223 158T400 140V220H0',leaf)}
    ${move(200,0,0,1,mirror(plant(200,-14,142,1,dark)+plant(180,-24,198,1,leaf)+plant(173,-10,237,.9,dark)))}
    ${id===1?line('M0 190Q103 167 328 207',21,'#864624')+line('M91 0Q85 30 105 56',3,dark)+oval(105,62,14,21,'#ff881f'):''}
    ${id===5?line('M310 55Q370 150 215 204',2)+path('M310 19L337 47L310 88L283 47','#ed5455'):move(94,103,-32,.8,butterfly)}
    ${move(201,id===0?99:id===5?136:119,id===1?-9:5,id===0?.98:1,animal)}
    ${move(200,0,0,1,foliage)+move(308,97,28,.64,butterfly)}
  </svg>`;
}

export function treeStageInfo(stars, tr) {
  const milestones = [
    { at: 0, key: 'stageSeedling' },
    { at: 3, key: 'stageSapling' },
    { at: 7, key: 'stageBlossom' },
    { at: 12, key: 'stageMighty' }
  ];
  let current = milestones[0];
  let next = null;
  for (const m of milestones) {
    if (stars >= m.at) current = m;
    else if (!next) next = m;
  }
  return {
    stageName: tr(current.key),
    hint: next ? tr('nextUnlock', { n: next.at - stars }) : tr('maxUnlock')
  };
}

export function livingTreeSvg(stars) {
  const blossomSpots = [
    [170, 96], [235, 86], [202, 68], [148, 120], [262, 114],
    [188, 118], [224, 108], [160, 82], [248, 78], [205, 95]
  ];
  const mangoSpots = [[156, 138], [248, 134], [198, 132], [222, 144]];
  const trunkHeight = stars < 3 ? 65 : stars < 7 ? 95 : 115;
  const trunkTop = 212 - trunkHeight;
  const canopyScale = stars < 3 ? 0.52 : stars < 7 ? 0.8 : stars < 12 ? 0.96 : 1.08;

  const blossoms = blossomSpots.slice(0, Math.min(stars, blossomSpots.length)).map(([x, y], i) =>
    `<g transform="translate(${x} ${y})">
      <circle r="7" fill="${i % 2 ? '#ffd1e8' : '#fff3b0'}"/>
      <circle r="3" fill="#ff922b"/>
    </g>`
  ).join('');

  const mangoCount = Math.min(Math.floor(stars / 3), mangoSpots.length);
  const mangoes = mangoSpots.slice(0, mangoCount).map(([x, y]) =>
    `<g transform="translate(${x} ${y})">
      <path d="M0 -10V-3" stroke="#3b5e2b" stroke-width="2"/>
      <ellipse cx="0" cy="4" rx="7" ry="10" fill="#ff9f1c"/>
      <ellipse cx="-2" cy="1" rx="2.5" ry="4" fill="#ffe066" opacity=".7"/>
    </g>`
  ).join('');

  const butterfly = stars >= 1 ? `
    <g transform="translate(92 92) rotate(-18)">
      <ellipse cx="-6" cy="-4" rx="6" ry="8" fill="#ff9646"/>
      <ellipse cx="6" cy="-4" rx="6" ry="8" fill="#ff9646"/>
      <ellipse cx="-5" cy="4" rx="4" ry="5" fill="#ffca39"/>
      <ellipse cx="5" cy="4" rx="4" ry="5" fill="#ffca39"/>
      <path d="M0 -6V7" stroke="#462724" stroke-width="2" stroke-linecap="round"/>
    </g>` : '';

  const birdVisitor = stars >= 4 ? `
    <g transform="translate(278 96) scale(0.42)">
      <ellipse cx="0" cy="0" rx="34" ry="36" fill="#438cc2"/>
      <ellipse cx="0" cy="14" rx="23" ry="19" fill="#fff2ca"/>
      <circle cx="-10" cy="-6" r="4" fill="#462724"/><circle cx="10" cy="-6" r="4" fill="#462724"/>
      <path d="M-7 2L0 -3L7 2L0 9Z" fill="#ff9a22"/>
    </g>` : '';

  const rabbitVisitor = stars >= 8 ? `
    <g transform="translate(118 198) scale(0.45)">
      <ellipse cx="-14" cy="-42" rx="10" ry="26" fill="#fff5dd"/><ellipse cx="-14" cy="-42" rx="5" ry="18" fill="#f9bba7"/>
      <ellipse cx="14" cy="-42" rx="10" ry="26" fill="#fff5dd"/><ellipse cx="14" cy="-42" rx="5" ry="18" fill="#f9bba7"/>
      <ellipse cx="0" cy="0" rx="36" ry="33" fill="#fff5dd"/>
      <circle cx="-12" cy="-3" r="4" fill="#462724"/><circle cx="12" cy="-3" r="4" fill="#462724"/>
      <circle cx="0" cy="6" r="4" fill="#e56b6f"/>
    </g>` : '';

  const tigerVisitor = stars >= 12 ? `
    <g transform="translate(304 198) scale(0.46)">
      <circle cx="-24" cy="-26" r="12" fill="#ff982b"/><circle cx="24" cy="-26" r="12" fill="#ff982b"/>
      <ellipse cx="0" cy="0" rx="38" ry="34" fill="#ff982b"/>
      <ellipse cx="0" cy="12" rx="20" ry="13" fill="#fff2cf"/>
      <circle cx="-13" cy="-3" r="4" fill="#462724"/><circle cx="13" cy="-3" r="4" fill="#462724"/>
      <path d="M-5 7H5L0 13Z" fill="#462724"/>
    </g>` : '';

  return `<svg class="tree-scene" viewBox="0 0 400 240" aria-hidden="true">
    <rect width="400" height="240" rx="20" fill="#d8f5e6"/>
    <circle cx="332" cy="52" r="32" fill="#fff5b8"/>
    <ellipse cx="86" cy="48" rx="36" ry="10" fill="#ffffffaa"/>
    <path d="M0 188Q110 156 210 182T400 176V240H0Z" fill="#95d9b2"/>
    <path d="M0 205Q140 185 260 204T400 196V240H0Z" fill="#48b382"/>
    <path d="M186 215Q196 ${trunkTop + 35} 194 ${trunkTop}H210Q208 ${trunkTop + 35} 220 215Z" fill="#7c4a2d"/>
    ${stars >= 3 ? `<path d="M198 ${trunkTop + 26}L166 ${trunkTop + 4}M206 ${trunkTop + 22}L242 ${trunkTop + 2}" stroke="#7c4a2d" stroke-width="8" stroke-linecap="round"/>` : ''}
    <g transform="translate(202 ${trunkTop}) scale(${canopyScale})">
      <ellipse cx="-44" cy="6" rx="44" ry="36" fill="#2c966f"/>
      <ellipse cx="46" cy="6" rx="44" ry="36" fill="#2c966f"/>
      <ellipse cx="0" cy="-26" rx="56" ry="44" fill="#39ae86"/>
      <ellipse cx="-24" cy="-6" rx="38" ry="30" fill="#52c294"/>
      <ellipse cx="26" cy="-8" rx="38" ry="30" fill="#43b589"/>
    </g>
    ${stars >= 3 ? blossoms : ''}
    ${mangoes}
    ${butterfly}
    ${birdVisitor}
    ${rabbitVisitor}
    ${tigerVisitor}
  </svg>`;
}
