// Juniper's menu illustrations. All shapes are local and scale with the card.
function food(id) {
  id = Number(id);
  if (!(id >= 1 && id <= 8)) id = 1;
  const prefix = 'dish-' + (food.next = (food.next || 0) + 1) + '-';
  const url = key => 'url(#' + prefix + key + ')';
  let seed = 37 * id + 9;
  const rnd = n => ((seed = (seed * 16807) % 2147483647) / 2147483647) * n;
  const rep = (n, fn) => Array.from({length:n}, (_,i) => fn(i)).join('');
  const g = (x,y,angle,s,body) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${body}</g>`;
  const e = (x,y,rx,ry,c,angle=0,a=1) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${a}" transform="rotate(${angle} ${x} ${y})"/>`;
  const dot = (x,y,r,c) => e(x,y,r,r,c);
  const path = (d,c,k='',w=1) => `<path d="${d}" fill="${c}" ${k?'stroke="'+k+'" stroke-width="'+w+'"':''} stroke-linecap="round" stroke-linejoin="round"/>`;
  const line = (d,c,w=1) => path(d,'none',c,w);
  const swatch = arr => arr[Math.floor(rnd(arr.length))];
  const grad = (key,colors,radial=false) => {
    const tag = radial?'radialGradient':'linearGradient';
    return '<'+tag+' id="'+prefix+key+'" '+(radial?'cx="36%" cy="28%" r="75%"':'x1="20%" x2="65%" y1="0%" y2="100%"')+'>'+
      colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')+'</'+tag+'>';
  };
  const bg = ['','#e2ebdb','#f6d9b6','#f2e7c5','#e1e9d3','#e6e4cf','#f0dec7','#f7e8c2','#f8ded8'][id];
  const cloth = ['','#b8cfae','#eab289','#dcd19e','#c9d5aa','#b9cfbe','#ddb993','#f1d485','#efb4ab'][id];
  const defs = grad('plate',['#fffef7','#fffdf6','#e3daca','#fffdf6','#d8d2c1'],true)+
    grad('dish',['#f7f4e9','#ece6dc','#ded8c8'],true)+
    grad('toast',['#ffde91','#e5a553','#c97637'])+
    grad('herb',['#b4cf67','#589d4d','#26704d'])+
    grad('soup',['#ffbd52','#f58c26','#ce571c'],true)+
    grad('drink',id===7?['#ffce53','#ec9220','#bd5319']:['#fb9381','#ce3651','#841444'],true)+
    grad('bread',['#fff3c4','#f7ce8c','#d79a5d'])+
    grad('grill',['#ffdf95','#e7a044','#b8592b'])+
    grad('salad',['#a4bc56','#528747','#204c3c'],true)+
    grad('potato',['#ffdb77','#eca348','#b8611c'],true)+
    `<clipPath id="${prefix}clip"><circle r="47"/></clipPath>`;
  const leaf = (x,y,angle=0,s=1,c=url('herb')) => g(x,y,angle,s,
    path('M0 0 Q-11 -6 0 -17 Q11 -9 0 0',c)+line('M0 0 Q1 -6 0 -13 M0 -5 L-3 -9 M0 -7 L3 -11','#d5de8e',.65));
  const sprig = (x,y,a,s) => g(x,y,a,s,line('M-1 8 Q3 -7 0 -31','#3a7048',1.3)+
    rep(5,i=>[-1,1].map(k=>e(k*3.1,-3-i*5,1.3,5.4,k===1?'#457e51':'#699154',k*38)).join('')));
  const scattered = (n,r,fn) => rep(n,i=>{const t=rnd(6.2832), d=Math.sqrt(rnd(1))*r;return fn(Math.cos(t)*d,Math.sin(t)*d,i);});
  const tomato = (x,y,a=0,s=1) => g(x,y,a,s,dot(1,1,7.2,'#94362d')+dot(0,0,7,'#ed5440')+dot(0,0,5.4,'#fa8260')+
    rep(3,i=>g(0,0,i*120,1,path('M0 0Q-6 -4 0 -5 Q6 -4 0 0','#c53427')+e(0,-3.4,.7,1.2,'#ffd589',24)))+dot(0,0,1.3,'#ffd58a'));
  const citrus=(x,y,a,s)=>g(x,y,a,s,dot(0,1,17.5,'#d79f28')+dot(0,0,17,'#fed34f')+dot(0,0,15.1,'#fff9cd')+
    rep(9,i=>g(0,0,i*40,1,path('M0 -1.5 L-4.2 -12.6 Q0 -14.5 4.2 -12.6Z',i%2?'#ffcc44':'#ffda6c')+line('M0 -3L1.2 -11','#fff4bc',.5))));
  const tossed = (x,y,s) => g(x,y,rnd(80),s,rep(7,i=>leaf(0,0,i*52,.64+rnd(.47),swatch(['#317b48','#649b42','#96b745','#457141','#608f49']))));
  const crumbs=(n,r)=>scattered(n,r,(x,y)=>e(x,y,.5+rnd(.65),.4+rnd(.5),swatch(['#77412a','#f9dea2','#af6631']),rnd(180)));
  const base = path('M-88 11L-52 -83L0 -83L-48 83L-88 83Z',cloth)+
    line('M-57 -80L-105 78M-6 -82L-56 82M-11 -83L-61 82','#fff8e6',1.3)+
    rep(8,i=>e(5+i*.86,6+i*.87,56-i*.6,55-i*.65,'#53432d',0,.028))+
    dot(1.7,2.8,56.5,'#bcb5a3')+dot(0,0,56.8,url('plate'))+dot(0,0,51,'#fefdf4')+dot(0,0,47.9,url('dish'));
  let body='';
  if (id===1 || id===3) {
    const bowl = dot(0,0,47,'#cfad73')+
      scattered(350,47,(x,y)=>e(x,y,2.7,1.1,swatch(['#fff3ce','#fff9e7','#f1da96','#efcf9d']),rnd(180)))+
      rep(8,i=>tossed(-36+i*6,-23+rnd(8),.82))+
      rep(6,i=>tossed(25+rnd(10),-28+i*9,.84))+
      g(-20,22,0,1,scattered(25,17,(x,y,i)=>dot(x,y,3.5,'#9e652a')+dot(x-.4,y-.6,3.2,swatch(['#edb65b','#ffd582','#ffca66']))+dot(x-1,y-1,.93,'#ffeab4')))+
      tomato(-29,-20,-15,1.15)+tomato(-9,-30,30)+tomato(-38,-4,24,.94)+
      rep(5,i=>g(10+i*5,27-i*3,i*9+8,1,path('M-10 -8Q-6 15 12 11Q-1 7 -4 -9Z','#387f43')+path('M-9 -9Q-5 13 12 10Q0 6 -3 -11Z','#c8d665')));
    let center;
    if (id===1) center=g(-2,-3,-26,1,rep(5,i=>g(0,-18+i*9,0,[.79,.98,1.04,.95,.76][i],
      path('M-24 3Q-28 -3 -20 -5L18 -5Q25 -4 24 3L21 6L-19 6Z','#904225')+
      path('M-24 2Q-27 -4 -19 -5L18 -5Q25 -4 24 2L19 4L-18 4Z',url('grill'))+
      rep(5,j=>line('M'+(-18+j*8)+' 3l4 -7','#a35227',1.7))+
      line('M-20 -3L14 -4','#ffe6ad',.8))))+crumbs(24,24);
    else center=rep(5,i=>g(-12+i*6,-3+Math.sin(i)*5,i*40,1,dot(0,1,10.5,'#764625')+dot(0,0,10,url('potato'))+crumbs(12,9)))+
       g(-3,1,12,1,rep(5,i=>line('M'+(-21+i*2)+' -17Q15 '+(-13+i*7)+' 20 17','#9d4262',1.7)))+
       scattered(14,32,(x,y)=>path(`M${x} ${y}l5 -1l1 4l-4 2Z`,'#fffae6'));
    body=base+`<g clip-path="${url('clip')}">${bowl+center}</g>`+leaf(3,2,-45,.68)+leaf(3,2,50,.58);
  } else if (id===2) {
    body=base+dot(0,0,47,'#bf531a')+dot(0,1,45.4,url('soup'))+
      line('M-28 10C-46 -24 23 -43 32 -9C41 26 -2 39 -19 15C-33 -9 8 -24 16 -5C25 9 6 17 -3 9','#fff0bd',3.2)+
      rep(10,i=>g(0,0,70+i*28,1,e(0,-35+rnd(4),1.1,2.1,'#ffecaa',38)))+
      crumbs(36,38)+rep(8,i=>e(rnd(28)-14,rnd(24)-12,1.9,4.3,'#455e34',rnd(180)))+
      leaf(-1,1,-63,.92)+leaf(-1,1,19,.9)+leaf(-1,1,100,.75)+
      g(34,24,33,.8,path('M-11 20L-13 -18Q-10 -30 0 -29Q13 -25 13 -17L12 19Q1 27 -11 20','#9b522d')+
        path('M-10 18L-11 -18Q-2 -34 10 -18L10 18Q0 22 -10 18',url('bread'))+crumbs(19,11));
  } else if (id===4) {
    const half = path('M-29 29L-28 -30Q-19 -35 -11 -23L30 23Q34 32 21 33Z','#a65a2c')+
      rep(6,i=>tossed(-19+i*8,22, .64))+
      line('M-25 -19L-24 20L24 25','#ed7451',9)+
      line('M-23 -23L-23 18L24 20','#fff1c2',8)+
      path('M-28 17L-27 -30Q-20 -37 -12 -29L28 12Q34 23 25 24L-20 24Z','#9e572f')+
      path('M-28 14L-27 -32Q-20 -39 -12 -31L28 10Q34 19 25 20L-20 20Z',url('toast'))+
      line('M-21 -25L-22 13L21 14','#f8ca7c',2.7)+
      rep(4,i=>line('M'+(-19+i*2)+' '+(-13+i*8)+'L'+(-10+i*9)+' '+(-17+i*8),'#985025',2.6))+
      g(-10,4,0,1,crumbs(13,13));
    body=base+tossed(20,-29,.86)+tossed(31,-16,.9)+g(-14,-10,-13,.9,half)+g(11,11,163,.85,half)+tomato(-29,27)+tomato(36,12,.85,.78);
  } else if (id===5) {
    const wrap=path('M-16 -20L-12 27Q-6 31 12 27L17 -18Z','#af7351')+
       path('M-16 -22L-12 25Q-6 31 12 25L17 -23Z',url('bread'))+
       path('M-15 -12Q-8 3 12 25L-12 25Z','#ffe6b6')+
       line('M-15 -13Q-6 9 12 23','#dca166',1.5)+
       e(0,-21,16.7,9.4,'#fff5d5')+e(0,-21,14.6,7.4,'#589442')+tossed(-6,-21,.7)+tossed(5,-22,.68)+
       tomato(-7,-22,13,.61)+e(6,-25,4,5,'#d2e3a5',54)+e(8,-19,3,6,'#f8bf64',26)+g(0,0,0,1,crumbs(13,11));
    body=base+tossed(-28,-20,.86)+tossed(-26,-6,.8)+tossed(22,14,.95)+g(-17,5,12,1.12,wrap)+g(14,-2,24,1.18,wrap)+tomato(31,22,44,1.04)+tomato(17,33,10,.78);
  } else if (id===6) {
    body=base+rep(15,i=>{const t=(i%10)*.628+(i<10?.1:.45),r=i<10?33:15;return g(r*Math.sin(t*(i<10?1:2)),r*Math.cos(t*(i<10?1:2)),rnd(360),.78+rnd(.35),
      path('M-9 -7Q5 -17 13 -5Q16 7 3 11Q-15 13 -9 -7','#965021')+
      path('M-9 -8Q5 -17 13 -6Q16 5 3 9Q-15 11 -9 -8',url('potato'))+
      line('M-7 -6Q0 -12 8 -7','#ffe08e',2.5)+crumbs(12,9))})+
      sprig(-16,19,28,1.1)+sprig(17,0,-73,.84)+sprig(11,28,63,.8);
  } else {
    const berry=(x,y,r)=>dot(x+.8,y+1,r,'#8a1b41')+dot(x,y,r,'#c42e44')+e(x-1,y-1.6,2,1,'#fc8f8b',-35);
    const ice=path('M-10 -7Q-10 -10 -7 -10L7 -10Q10 -10 10 -7L10 7Q10 10 7 10L-7 10Q-10 10 -10 7Z','#ffffff55','#ffffffa8',1.3)+line('M-7 4L-7 -6L5 -7','#ffffffb3',1.6);
    body=path('M-80 27L80 -43L80 70L-80 70Z',cloth)+
       rep(6,i=>e(13+i,14+i,47-i,49-i,'#865033',0,.043))+
       g(0,0,-22,1,path('M-54 -49L54 -49L54 49L-54 49Z','#fff9e587')+line('M-47 -49V49M43 -49V49','#ffffff',1.2))+
       dot(0,2,48,'#c7b6a5')+dot(0,0,48,'#fffdf1')+dot(0,0,45.2,'#eccdaa')+dot(0,0,43,url('drink'))+
       rep(22,i=>g(0,0,rnd(360),1,dot(0,-36+rnd(8),.5+rnd(1.2),'#fff5ccae')))+
       g(-16,-19,31,.99,ice)+g(9,-24,18,.92,ice)+g(21,4,-28,1.07,ice)+g(-14,15,-23,1.04,ice)+g(6,22,12,.88,ice)+
       line('M6 3L43 -58','#712d2c',5)+line('M6 3L43 -58','#ffe4b6',3)+
       (id===7?citrus(-26,-24,10,1.14)+citrus(3,4,31,.94):berry(-19,-11,7)+berry(13,4,6)+berry(24,12,6)+berry(-4,-22,5)+berry(-21,21,5)+citrus(32,23,10,.76))+
       leaf(-4,-3,-64,.95)+leaf(-4,-4,1,1)+leaf(-4,-3,85,.89)+
       line('M-40 17Q-45 5 -41 -6M15 -40Q23 -37 26 -34','#fff7eb',2);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="width:100%;height:100%;display:block;background:${bg}"><defs>${defs}</defs><rect width="160" height="140" fill="${bg}"/>${g(80,70,0,1,body)}${id<7?sprig(140,20,43,.57):''}</svg>`;
}
