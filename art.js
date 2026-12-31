function scene(id) {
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
