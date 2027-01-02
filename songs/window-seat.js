// Window Seat: the view from the train, and the carriage reflected in it. Drawn by Capri (see issue #45).
// Heights are 1 and the origin is at the top, in the middle. `board(w, h)` makes a canvas. The landscapes take a
// while, so this file is also the worker that makes them. Each frame is worked out from the time alone.
function makeWindowSeat(board) {
'use strict';
const {sin,cos,abs,min,max,pow,sqrt,exp,PI,floor,ceil,round,hypot}=Math;
const sat=x=>max(0,min(1,x)), mix=(x,y,t)=>x+(y-x)*t, sq=x=>x*x;
function ramp(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
function rnd(id){let n=(id+1)|0;return ()=>{n=Math.imul(n,1664525)+1013904223|0;return (n>>>0)/4294967296}}
const table=new Float32Array(65536), rand=rnd(7056);
for(let i=0;i<65536;i++)table[i]=rand();
function n(x,y){
 let a=floor(x),b=floor(y),u=x-a,v=y-b;
 u=u*u*(3-2*u);v=v*v*(3-2*v);
 const m=(a+256*b)&65535;
 return mix(mix(table[m],table[(m+1)&65535],u),mix(table[(m+256)&65535],table[(m+257)&65535],u),v)
}
function fb(x,y,oct=6,f=.52){
 let z=0,a=1-f;
 for(let i=0;i<oct;i++){z+=a*n(x,y);let t=x*1.72+y*1.12;y=1.72*y-1.12*x+21;x=t+18.3;a*=f}
 return z
}
function rgb(h){let a=parseInt(h,16);return [a>>16,a>>8&255,a&255]}
const colors=s=>s.split(' ').map(rgb);
function box(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function dot(g,c,x,y,r,q=r,rot=0){g.beginPath();g.ellipse(x,y,r,q,rot,0,PI*2);g.fillStyle=c;g.fill()}
function line(g,c,w,...xy){g.beginPath();g.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function path(g,c,...xy){g.beginPath();g.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);g.closePath();g.fillStyle=c;g.fill()}
function stops(g,cs){cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g}
function fade(g,a,b,...cs){return stops(g.createLinearGradient(0,a,0,b),cs)}
function shine(g,x,y,w,h,...cs){g.save();g.translate(x,y);g.scale(w,h);box(g,stops(g.createRadialGradient(0,0,0,0,0,1),cs),-1,-1,2,2);g.restore()}
const camera=[
 // ocean level, sun position, cloud coverage control, film stock
 [.71,-.32,.48,.41,'213e63 84aac1 ffd3aa 3d5874 b9c6cd fff2cc ffb073'],
 [.62,.37,.31,.568,'0463ae 60c4ef ffffe0 688ec5 fffff9 ffffea ffffed'],
 [.665,-.52,.23,.55,'145392 60bdec fff9df 91b7d0 fffdfe fffeff fff6ce'],
 null,
 [.595,.12,.485,.512,'3758a1 f79586 ffd98b 734967 ff9977 fff7cc ffa73b'],
 [1.32,-.43,.95,.48,'214595 867acc ffd49b 5c528f ff997a ffe6ac ffa467'],
 [.713,.32,.205,.57,'101337 544e92 fc998e 292751 b56484 ff968c fa6673'],
 // Further stops between hers: the same ground in other weather and at another hour.
 [.665,.42,.2,.43,'2c4058 7390a8 d5dfe6 3d5068 a9bac9 f4f8fb d8e4ee'],
 [.62,-.34,.3,.56,'1f62ad 86c0e2 fdf2da 8299b8 ffffff fffbea fff3cf'],
 [.665,.36,.27,.49,'0e3638 5b988a dfebd2 38625e b0ccbd f4f9e8 f0f4d2'],
 [.71,.44,.56,.38,'0c1730 33496b b98a80 141f38 5f7086 e8b894 e88d5c']
];
const LIKE=[0,1,2,3,4,5,6,2,1,2,0]; // which of hers each view is a turn on
const WIDTH=2.28; // overscan for landscape and portrait film backs
const cache=[];

// One exposure per stop. Each group is a bank of cloud, with its own
// position, width and rise. Leave a channel of sky behind the singer.
function paintRailSky(g, v, H) {
 const [sea,sx,sy]=camera[v], R=rnd(7481+v*153);
 // Zenith, haze, horizon, cloud base, reflected sky, sunlit ice, edge light.
 const pigment=[
  '243c63 819ab3 ffa481 2c4563 7692af f8b69e ffe2be',
  '065698 42b2e5 fff9d1 608fc0 b8d9ef fffef2 ffffe9',
  '155591 68c1f1 e7f7ff 7094c3 c7def0 fffdf9 fffbed',
  null,
  '31397a f98575 ffd36a 452f62 b34662 ff9a56 ffe8a1',
  '263975 9870ae ffbe8d 413876 935b96 ff9766 fff5bf',
  '0c1539 4d4a9a ff8776 211947 4f386d c95171 ffa88b',
  '2a4865 96afbf e8e4df 334563 8195ae d1dde6 fffbe1',
  '1b5494 79bfef fff4ca 547aad a2c8e8 fff8ea fff6dc',
  '0d424f 65a8a8 f4eed2 325561 74a1a2 cfdfcc fffbe7',
  '101930 455474 d98f79 111c3a 334562 9a7a83 ffc495'
 ][v].split(' ');
 const [zenith,blue,haze,,,ice,edge]=pigment.map(c=>'#'+c);
 const [, , ,a,b,c,e]=pigment.map(rgb);
 const banks=[
  [[-.92,.28,.58,.35],[-.3,.12,.33,.13],[.13,.18,.38,.28],[.82,.33,.63,.54],[-.87,.425,.36,.078],[.3,.39,.39,.052]],
  [[-.93,.35,.4,.23],[-.58,.38,.47,.29],[-.21,.4,.21,.115],[.69,.36,.37,.165],[1,.34,.31,.31],[.05,.34,.079,.025]],
  [[-.93,.26,.41,.13],[-.53,.28,.19,.04],[.65,.3,.36,.15],[1.04,.24,.34,.27],[.18,.18,.11,.018]],
  null,
  [[-.86,.33,.46,.38],[-.52,.279,.31,.112],[.83,.21,.6,.35],[.47,.31,.28,.089],[-.33,.435,.22,.03],[.56,.452,.42,.045]],
  [[.36,.898,.64,.46],[.23,.54,.35,.29],[.19,.32,.235,.234],[.62,.754,.42,.35],[-.81,.94,.56,.27],[-.78,.42,.26,.055],[-.57,.56,.12,.021]],
  [[-.91,.46,.48,.125],[-.47,.49,.36,.109],[.73,.46,.54,.165],[-.23,.38,.21,.021],[.2,.486,.19,.027]],
  [[-.98,.21,.52,.45],[-.45,.16,.51,.24],[.1,.1,.4,.2],[.94,.27,.54,.35],[.47,.28,.31,.085]],
  [[-.89,.4,.55,.31],[-.62,.29,.21,.11],[-.39,.38,.25,.082],[.49,.38,.49,.299],[.83,.31,.31,.38],[.018,.278,.14,.037]],
  [[-.94,.315,.38,.31],[-.53,.32,.49,.21],[.87,.26,.52,.28],[.22,.19,.14,.021]],
  [[-.9,.43,.63,.62],[-.41,.3,.41,.34],[.08,.256,.43,.47],[.89,.34,.61,.41],[-.24,.445,.37,.087],[.61,.425,.24,.062]]
 ][v];
 const low=v===4||v===5||v===6||v===10||v===0, dusk=v===6;
 const horizon=min(1.05,sea), bottom=dusk?.45:v===4?.49:.64;
 const grad=g.createLinearGradient(0,0,0,horizon);
 grad.addColorStop(0,zenith);grad.addColorStop(bottom,blue);grad.addColorStop(1,haze);
 box(g,grad,-1.16,-.01,2.32,1.02);
 if(!dusk){
  shine(g,sx,sy,.81,.62,edge+'e3',edge+'54',edge+'00');
  shine(g,sx,sy,.62,.107,'#fffad19d',edge+'2f',edge+'00');
  // Crepuscular light passing through breaks in the distant shelf.
  const rays=rnd(566+v);
  g.save();g.translate(sx,sy);
  for(let i=0;i<5;i++){
   const angle=mix(-2.87,-.25,rays());
   for(let j=0;j<8;j++){
    const height=.14+rays()*.84,spread=(.004+.08*rays()**3)*height;
    g.save();g.rotate(angle+.22*rays());
    const grad=g.createLinearGradient(0,0,height,0);
    grad.addColorStop(0,edge+'00');grad.addColorStop(.4,edge+(low?'11':'09'));grad.addColorStop(1,edge+'00');
    path(g,grad,0,0,height,-spread,height,spread);g.restore();
   }
  }
  g.restore();
 }
 // High, wind-torn cirrus below the ice-blue zenith.
 for(let j=0;j<20;j++){
  const x=R()*2.36-1.18,y=.07+R()*horizon*.7,scale=.13+R()*.38;
  for(let i=0;i<11;i++){
   const z=R()-.5,offset=x+z*scale,h=y+z*scale*(.18*x-.04)+.02*R();
   g.beginPath();g.moveTo(offset-scale*.43,h);
   g.quadraticCurveTo(offset,h-.022*scale,offset+scale*.48,h+scale*(.14*x-.013));
   g.quadraticCurveTo(offset,h-.01*scale,offset-scale*.43,h);
   g.fillStyle=(low?edge:ice)+(dusk?'04':'08');g.fill();
  }
 }
 // Signed relief. Build the crowns as overlapping domes, letting small
 // eddies merge at the shoulder. The painter can light the entire bank once.
 const S=min(920,H), W=round(S*2.28),pad=ceil(.06*S),Y=ceil(S*min(1,horizon+.04))+pad;
 const relief=new Float32Array(W*Y);
 function dome(x,y,w,h){
  const cx=x*S+W*.5,cy=y*S+pad,rx=w*S,ry=h*S;
  const lo=max(0,ceil(cx-rx)),hi=min(W-1,floor(cx+rx));
  const base=max(0,ceil(cy-ry)),top=min(Y-1,floor(cy+ry));
  const height=min(h,w)*.72+.012;
  for(let j=base;j<=top;j++){
   const z=1-sq((j-cy)/ry),k=j*W;
   for(let i=lo;i<=hi;i++){
    const q=(z-sq((i-cx)/rx))*height;
    if(q>relief[k+i])relief[k+i]=q;
   }
  }
 }
 function head(x,y,w,h){
  dome(x,y,w,h);
  for(let i=0;i<19;i++){
   const alpha=(R()-.5)*3.9,k=.1+.39*R()**2;
   const xx=x+w*sin(alpha)*.85,yy=y-h*cos(alpha)*.86;
   dome(xx,yy,w*k,h*k);
   for(let j=0;j<4;j++){
    const f=alpha+R()*2-1;
    dome(xx+w*k*.88*sin(f),yy-h*k*.91*cos(f),w*k*.35,h*k*.32);
   }
  }
 }
 const tuft=rnd(621+v);
 for(const [x,y,w,h] of banks){
  if(v!==5||h<.15)dome(x,y-.07*h,w,.16*h);
  const offset=(R()-.5)*.51;
  for(let i=0;i<11;i++){
   const u=(i+R())/5.5-1,p=.18+.86*max(0,1-abs(u-offset)*1.44);
   const k=p*(.37+R()*.46);
   head(x+w*u,y-h*k*.42,w*(.1+.26*k),h*k*.58);
  }
  head(x+w*offset,y-.52*h,w*.34,h*.43);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++){
    const u=.21+.38*tuft(),k=(1-u)*(.48+.48*tuft());
    const xx=x+w*(offset+s*u),yy=y-h*k*.57;
    dome(xx,yy,w*(.1+.19*k),h*k*.47);
    for(let j=0;j<14;j++){
     const f=(tuft()-.5)*3.9,z=.04+.097*tuft();
     dome(xx+w*.16*sin(f),yy-h*k*.43*cos(f),w*z,h*k*z*1.72);
    }
   }
  }
  for(let i=0;i<13;i++)dome(x+(R()-.5)*w*(v===5?1.32:2.42),y+h*(.12-.45*R()),w*(.04+R()*.18),h*(.005+.02*R()));
 }
 if(v===5){
  head(.063,.326,.125,.11);head(.273,.31,.152,.127);head(.388,.375,.104,.116);
  head(-.039,.516,.117,.112);head(.383,.526,.18,.148);head(.023,.658,.218,.14);
  head(.27,.53,.176,.162);head(.45,.426,.106,.08);head(-.054,.76,.283,.147);
 }
 // The lower bank thins into distant slips of the same colour.
 const wisps=rnd(202+v);
 for(let i=0;i<(low?25:32);i++){
  const x=wisps()*2.38-1.19,y=horizon*(.58+wisps()*.26),w=.028+wisps()*.21,h=.004+.012*wisps();
  for(let j=0;j<12;j++){
   const u=wisps()-.5,k=1.1-abs(u)*1.62;
   dome(x+w*u,y-h*k*wisps(),(.22+.39*wisps())*w*k,h*k*.68);
  }
 }
 const layer=board(W,Y),ctx=layer.getContext('2d'),im=ctx.createImageData(W,Y),pix=im.data;
 const grain=rnd(172+v), L=max(2,round(S*.024)),M=max(1,round(S*.004));
 const high=v===1||v===2||v===8||v===9;
 const tower=v===5, beam=floor(.053*S);
 const up=low?1:-1;
 for(let j=pad;j<Y;j++){
  const y=(j-pad)/S,z=j*W;
  for(let i=0;i<W;i++){
   if(relief[z+i]===0&&relief[z+i+M*W]===0&&relief[z+i-M*W]===0)continue;
   const x=(i-W*.5)/S;
   const f=n(29*x,36*y),m=n(x*71+f,y*83+f),p=n(151*x+3*m,175*y+f);
   const noise=(f-.5)*.54+(m-.5)*.32+(p-.5)*.21+(n(316*x,395*y)-.5)*.13;
   const oY=round(noise*S*.018),oX=round((m-.5)*S*.014);
   const pos=z+i+oX+oY*W;
   if(!relief[pos])continue;
   const d=relief[pos]+noise*.018-.0028;
   if(d<0)continue;
   const side=1-2*ramp(sx-.29,sx+.29,x);
   const local=relief[pos+W*up*M+round(side*M)]||0,far=relief[pos+W*up*L+round(side*L)]||0;
   const k=sat(.4+(relief[pos]-local)*25+(d-far)*4.1+noise*.25-.75*d);
   const rim=sat(1-d*53);
   const dist=1/(1+sq(x-sx)*7+sq(y-sy)*10);
   // Light travels through a bank before reaching its front. Look for an
   // opening in the direction of the sun at two scales. This also ties a
   // group of adjacent puffs together in one common cast shadow.
   const toward=round(beam*side),rise=round((tower?.46:.57)*beam*up)*W;
   const path=(relief[pos+toward+rise]||0)+(relief[pos+2*toward+2*rise]||0)*.62;
   const scatter=1/(1+path*58+d*7);
   const open=tower?scatter*1.22*(1-ramp(.14,.66,x)):
    sat(scatter*(.21+dist*.61)+.14*dist);
   const sunny=tower?.45*(1-ramp(.06,.68,x)):.35*dist;
   const warm=sat((k-.45)*1.4+open*.81+sunny*.26), tint=sat(.77*k+sunny+open*.26);
   const silver=sat((tower?.90*open:open*.43)*(.26+1.45*k)+(.39*dist+.11)*rim);
   const rough=(grain()-.5)*5;
   const o=(z+i)*4;
   for(let ch=0;ch<3;ch++){
    const shade=mix(mix(a[ch],b[ch],tint),c[ch],warm);
    pix[o+ch]=mix(shade,e[ch],silver)+rough;
   }
   pix[o+3]=255*ramp(0,.009,d)*(1-(high?.64:.52)*ramp(.55,.84,y/horizon));
  }
 }
 ctx.putImageData(im,0,0);g.drawImage(layer,-W*.5/S,-pad/S,W/S,Y/S);
 if(dusk){
  for(let j=0;j<325;j++){
   const x=2.28*R()-1.14,y=.41*R();
   dot(g,'#e4f3ff88',x,y,.00028+R()**8*.00075);
  }
  shine(g,sx,sy,.114,.114,'#ffd7af78','#fed7b300');
  g.beginPath();g.arc(sx,sy,.025,-.53,2.77);
  g.bezierCurveTo(sx-.012,sy+.013,sx+.012,sy+.015,sx+.0215,sy-.0127);
  g.fillStyle='#ffedc7';g.fill();
 }else{
  const sun=v===4;
  shine(g,sx,sy,.44,.34,edge+'cb',edge+'43',edge+'00');
  shine(g,sx,sy,.12,.12,'#fffae5cb',edge+'52',edge+'00');
  if(sun)dot(g,'#fffce1',sx,sy,.033);
 }
}

// The far bank. Each skyline has its own breaks, spurs and direction of light.
// The relief under it is a depth map. Read it towards the sun for cast shadows,
// and across the slope for ledges where snow can settle.
function paintRailPeaks(g,v,H){
 const route={
  // [crest, snow line, light side, ink / sunlit rock / distant air / ice / snow / forest / waterline haze]
  0:[[-120,25,-95,30,-84,16,-61,27,-54,23,-34,11,-29,13,-21,9,-9,16,5,21,17,19,32,28,42,27,54,34,73,28,80,31,96,23,120,31],.36,-1,'243b5a ac9590 f3d7bd 8ca1b4 fddbbc 142f48 6e899a'],
  2:[[-120,32,-89,24,-76,39,-67,32,-57,34,-47,24,-40,30,-37,29,-32,37,-26,34,-21,36,-16,45,-13,46,-9,55,-6,57,-4,52,-3,44,2,38,5,39,12,30,17,32,21,29,30,38,34,36,37,42,44,39,55,26,63,29,74,23,83,34,87,32,98,41,120,26],.30,-1,'1f385a 968983 c8ebff 84b5e3 fffff6 0e3947 82bbca'],
  4:[[-120,12,-92,7,-73,12,-54,5,-43,7,-25,3,7,1,25,2,45,6,56,4,70,10,84,8,90,11,120,6],.25,1,'603557 c27964 feb890 b47787 f99c82 331e41 9a5571'],
  6:[[-120,19,-94,16,-80,23,-68,14,-56,16,-43,8,-31,10,-16,6,-6,10,7,8,18,4,32,7,46,5,56,8,67,13,72,12,81,18,102,13,120,24],.32,1,'211f40 775676 f99b8c 975580 f99d89 10142b 57416a'],
  7:[[-120,45,-105,39,-91,42,-84,37,-73,47,-65,46,-60,40,-54,43,-39,29,-29,33,-21,36,-17,32,-12,34,-9,41,-5,42,-2,47,3,46,5,50,13,49,16,46,18,38,20,36,22,32,34,26,44,30,50,27,64,39,82,42,90,39,100,48,120,43],.20,1,'1c2c44 84929f e0eaf0 91aac0 fffff5 182b39 97abba'],
  9:[[-120,37,-97,27,-83,45,-76,48,-67,42,-53,33,-44,32,-40,23,-29,18,-20,20,-14,26,-11,28,-7,44,-4,45,1,43,4,32,5,25,11,21,18,14,31,20,35,28,37,37,50,43,54,51,60,53,68,48,77,39,85,42,93,30,120,43],.415,1,'0e313d 79998a d3f1df 8ebcb3 f6ffed 0a2b31 68a899'],
  10:[[-120,31,-100,33,-88,23,-82,28,-74,26,-69,32,-57,31,-49,36,-37,31,-23,25,-17,28,-8,22,3,16,10,21,23,12,41,6,56,8,64,16,73,13,82,17,96,28,120,21],.31,1,'101d39 5c6076 a699a2 5d6c89 c39790 081629 393f5b']
 }[v];
 if(!route)return;
 const [profile,snowAt,side,palette]=route,[ink,rock,haze,ice,white,forest,vapour]=colors(palette);
 const alpine=v===2||v===7||v===9, dusk=v===4||v===6;
 const sea=camera[v][0], unit=min(H,1080), W=round(unit*2.28), seed=127+v*37;
 const R=rnd(seed), fadeTo=(a,b,k)=>'rgb('+a.map((c,i)=>round(mix(c,b[i],k))).join(',')+')';
 const high=max(...profile.filter((_,i)=>i%2))*.01;
 function skyline(x){
  x*=100;
  let j=0;
  while(j<profile.length-4&&x>profile[j+2])j+=2;
  return mix(profile[j+1],profile[j+3],sat((x-profile[j])/(profile[j+2]-profile[j])))*.01;
 }
 g.save();
 g.beginPath();g.rect(-1.16,0,2.32,sea+.005);g.clip();
 // Outlying folds, blanched by a long path through the air.
 function fold(contour,fill,step){
  g.beginPath();g.moveTo(-1.16,sea+.02);
  for(let i=0;i<=step;i++){
   const x=(i/step-.5)*2.32,y=sea-contour(x);
   g.lineTo(x,y);
  }
  g.lineTo(1.16,sea+.02);g.closePath();g.fillStyle=fill;g.fill();
 }
 for(let layer=0;layer<2;layer++){
  const y=seed+layer*19;
  fold(x=>{
   const z=.2+.73*abs(2*n(x*3.1,y)-1)+.14*n(x*14,y)+.09*n(x*38,y)+.05*n(x*87,y)+.022*n(x*215,y);
   const h=high*(.35+z*.49-layer*.13);
   return v===4?h*(.36+.7*ramp(.04,.5,abs(x-.12))):h;
  },fade(g,sea-high,sea,fadeTo(ink,haze,.56-.18*layer),fadeTo(ink,haze,.89-.15*layer)),1190);
 }
 // Displace a broad, designed profile at successively smaller scales. Keep
 // the shallow ledges sharp and let each spur fan out towards the lakeside.
 const summit=sea-high-.051, rows=ceil((sea-summit+.009)*unit);
 const sheet=board(W,rows), q=sheet.getContext('2d'),im=q.createImageData(W,rows),d=im.data;
 const step=1/unit,depth=new Float32Array(W+2),previous=new Float32Array(W+2);
 const field=new Float32Array(4096);
 for(let i=0;i<4096;i++)field[i]=skyline((i-2048)/1460);
 const strength=alpine?1:dusk?.34:.69;
 const fjord=v===9;
 const [sunField,clearing]=colors(v===2?'779863 b8c86b':v===7?'8194a1 d5e6f4':
  fjord?'548975 9acfa1':v===0?'5b7076 cea485':v===10?'404065 c98279':v===4?'823a50 e98868':'442749 bd7164');
 // Every fold of the near land has a separate catchment. The forest rises
 // in clumps above the contour and a track follows it across the lit face.
 const crests=[],grade=[],track=new Float32Array(W+2);
 for(let j=0;j<3;j++){
  const orient=j%2===0?1:-1,k=seed+75*j, rise=high*(.65-.15*j);
  const top=new Float32Array(W+2),sun=new Float32Array(W+2);
  for(let i=1;i<=W;i++){
   const x=(i-1-W*.5)*step;
   const r=.39*n(x*3,k)+.155*n(x*9,k)+.07*n(x*38,k)+.036*n(x*81,k);
   const land=rise*(.09+.47*ramp(-.12,.96,x*orient)+r)*(v===4?.18+.82*ramp(.03,.61,abs(x-.12)):1);
   top[i]=land+(.001+.012*R()**3)*(dusk?.18:alpine?.62:.41);
   if(j===2&&alpine)track[i]=.025+.029*n(7*x,seed+266)+.008*n(41*x,seed+266)+.002*n(90*x,seed+266);
  }
  const span=max(4,round(unit*.043));
  for(let i=1;i<=W;i++){
   const slope=(top[min(W,i+span)]-top[max(1,i-span)])/(2*span*step);
   sun[i]=sat(.38-.74*side*slope+.29*(n(i*step*9,k)-.5));
  }
  crests.push(top);grade.push(sun);
 }
 for(let row=0;row<rows;row++){
  const h=sea-(summit+row*step),f=sat(h/high);
  const t=(high-h)*strength;
  for(let i=1;i<=W;i++){
   const x=(i-1-W*.5)*step;
   const bank=h<crests[2][i]?2:h<crests[1][i]?1:h<crests[0][i]?0:-1;
   if(bank>=0){
    const z=crests[bank][i]-h,tone=grade[bank][i],k=bank*133+seed;
    const l=x+1.01*z*side,u=n(20*l+k,24*h),jag=n(220*x+k,158*h);
    const leaves=.38*(u-.5)+.38*(n(67*l,95*h)-.5)+.28*(jag-.5)+.2*(R()-.5);
    const crown=ramp(.003,.018,z);
    const light=sat(.03+tone*.6+leaves)*crown;
    const open=ramp(.59,.82,u+leaves*.46+tone*.1)*light;
    const air=sat((2-bank)*.194+.033+(.35-.085*bank)*ramp(0,high*(.34-.036*bank),z));
    const trail=bank===2&&alpine?1-ramp(.00005,.00165,abs(h-track[i])):0;
    const o=4*(row*W+i-1);
    for(let c=0;c<3;c++){
     const colour=mix(mix(forest[c],sunField[c],light*.82),clearing[c],sat(open*.78+trail*(.17+.59*light)));
     d[o+c]=mix(colour,vapour[c],air)+leaves*17;
    }
    d[o+3]=255;
    depth[i]=-1;continue;
   }
   const drift=v===2?-.24:v===7?.21:v===9?.13:-.19;
   const spine=(x+drift*t)/(1+t*.48)+t*(.17*(n(x*4.3,seed+h*4.2)-.5)+.041*(n(x*21,seed+h*13)-.5));
   const curve=spine+.016*strength*(n(spine*19,h*14)-.5);
   const mark=curve*1460+2048,z=mark|0;
   if(field[z]+.065*strength<h){depth[i]=-1;continue}
   const p=curve*28+seed,j=h*22+seed;
   const m=1-abs(n(p*.48,j*.21)*2-1);
   const u=p+1.4*m+.38*n(p*1.7,j*.91), a=j+.55*n(p*.82,j*.5);
   const detail=.011*(abs(n(u*2.3,a*1.44)-.5)*2-.5)+.007*(n(4*p-1.6*a,2.9*a+u)-.5)+.0037*(n(8*p-1.2*j,6*a+u)-.5)+.0023*(n(17*p,j*11-4*p)-.5);
   const skyline=mix(field[z],field[z+1],mark-z);
   const shoulder=skyline-h;
   const rise=shoulder/(1+max(0,shoulder)*3.1/strength)+.04*strength*(1-f)*(n(x*7,h*12)-.5)+strength*(.046*(m-.55)+.029*(n(u,a*.56)-.5)+detail*1.63);
   depth[i]=rise*(fjord?.57:.8);
  }
  let shadow=-1;
  for(let z=0;z<W;z++){
   const i=side===1?W-z:z+1,relief=depth[i];
   shadow=max(shadow-step*.93,relief);
   if(relief<0){previous[i]=relief;continue}
   const dx=(max(depth[i+1],relief-.006)-max(depth[i-1],relief-.006))*unit*.5;
   const dy=(relief-max(previous[i],relief-.004))*unit;
   previous[i]=relief;
   const inv=1/sqrt(1+dx*dx+dy*dy);
   const x=(i-1-W*.5)*step;
   const snow=ramp(-.044,.018,h-snowAt+.285*(dy*inv-.56)+.11*(n(x*18+seed,h*15)-.5)+.047*(n(x*93,h*136)-.5));
   const face=sat((-.82*side*dx+.55*dy+.02)*inv);
   const direct=(1-ramp(0,.012,shadow-relief))*(.77+.23*n(6*x,h*5+seed));
   const light=sat(.09+.16*face+.98*face*direct);
   const shade=sat(.06+.13*face+.95*ramp(.10,.81,face)*direct+.13*(dy*inv)-.07);
   const air=.025+.63*(1-f)*(1-f)+.038*ramp(.18,.005,relief);
   const grain=(R()-.5)*8, o=4*(row*W+i-1);
   for(let c=0;c<3;c++){
    const colour=mix(mix(ink[c],rock[c],light),mix(ice[c],white[c],shade),snow);
    d[o+c]=mix(colour,haze[c],air)+grain;
   }
   d[o+3]=255;
  }
 }
 q.putImageData(im,0,0);g.drawImage(sheet,-1.14,summit,2.28,rows*step);
 // Fingers of mist drift between headlands.
 function bank(x,y,w,r){
  for(let i=0;i<19;i++){
   const l=R()-.5;
   g.globalAlpha=(.04+.23*R())*(1-abs(l));
   shine(g,x+l*w,y+r*(R()-.5),w*(.08+R()*.38),r*(.3+R()*.9),fadeTo(haze,white,.16),'rgba('+haze.join(',')+',0)');
  }
  g.globalAlpha=1;
 }
 for(let j=0;j<8;j++)bank(R()*2.2-1.1,sea-high*(.19+.44*R()),.25+.41*R(),high*(.021+.042*R()));
 if(fjord){
  // A thread of runoff, briefly visible in the shadow of the western crag.
  for(let j=0;j<4;j++){
   g.beginPath();
   for(let i=0;i<=70;i++){
    const l=i/70;
    const x=-.051-.046*l+.006*sin(9*l)+.0017*sin(32*l)+.003*j+.0013*R();
    g.lineTo(x,sea-.29+.19*l);
   }
   g.lineWidth=.0011;g.strokeStyle='#e2ffff51';g.stroke();
  }
  bank(-.094,sea-.105,.17,.025);
 }
 if(alpine)bank(-.25,sea-.07,.82,.018);
 g.restore();
}

// The lake district in May, and a dry high valley in July. All the tiny
// brush marks on the slopes and the flower heads are made on the worker.
function paintRailFields(g,v,H){
 const july=v===8, R=rnd(292+v*173), sun=july?-1:1, L=-1142, D=1142;
 g.save();g.scale(.001,.001);
 const haze=july?'#fff5ce':'#fffbdd';
 // The hills are layered with blue air. The low saddle is on the other
 // side in the second view and the two villages face opposite directions.
 function ridge(y,c,step=5){
  g.beginPath();g.moveTo(L,1020);
  for(let x=L;x<D;x+=step)g.lineTo(x,y(x));
  g.lineTo(D,y(D));g.lineTo(D,1020);g.closePath();g.fillStyle=c;g.fill()
 }
 function peak(x,a,w){return exp(-sq((x-a)/w))}
 for(let i=0;i<3;i++){
  const y=x=>{
   const z=july?-x:x;
   const a=july?116*peak(z,-532,324)+71*peak(z,780,375):160*peak(z,-740,411)+114*peak(z,920,378);
   return 500+29*i-(1-.22*i)*a+(64-i*9)*(fb((z+120*i)/235,17*v+i*4.8,6)-.48)
      -33*sin(z*.0064+i*2.7+v*.49)-10*cos(z*.018+i*8.3)
  };
  const blue=july?['#6d83a4','#566c8a','#3e6567']:['#5885a8','#3a7094','#376978'];
  ridge(y,fade(g,356,578,blue[i],'#b1ceca'),2.6);
  // Long spurs break up the sides of each distant ridge. The forest line
  // climbs higher on the shaded faces. Scatter only follows the slope.
  const rock=rnd(1962+v*113+i);
  for(let x=L;x<D;x+=1.75){
   const h=y(x)+1.4,edge=y(x+sun*34)-h;
   const depth=14+32*n(x*.023,i+74)+14*sin(x*.047+i*2.7)+36*rock();
   g.globalAlpha=min(.15,.013*abs(edge));
   const c=edge<0?'#36466f':'#fdffe0';
   const dx=depth*(.41+1.12*(n(x*.011,84)-.5))*sun;
   path(g,c,x,h,x+2,h+.9,x+dx*.44+3,depth*.53+h,x+dx+1,h+depth,x+dx*.44,h+depth*.51);
   if(h+depth<523)box(g,c,x+dx,h+depth,1.35,1+rock()*3)
  }
  // Narrow slopes catch the first light, with shadow in the gullies.
  for(let x=L;x<D;x+=2.1){
   const h=y(x),lit=y(x+sun*10)-h;
   if(lit<.4)continue;
   const d=(.3+.7*R())*(10+2.6*lit);
   g.globalAlpha=min(.32,lit*.024);
   path(g,haze,x,h,x+sun*3,h+lit*.37,x+sun*d*.43,h+d,x+sun*d*.21,h+d*.78)
  }
  g.globalAlpha=1;
  const tint=['#8dadcd18','#70989b47','#5985825a'][i];
  ridge(y,fade(g,340,581,tint,'#dbe1bf69'),3);
 }
 if(!july){
  box(g,fade(g,523,585,'#c7e8dc','#58a6b0'),L,525,D-L,68);
  for(let i=0;i<175;i++)box(g,'#ffffe584',R()*1320-600,526+R()*40,4+R()*38,.5+R())
 }
 const washes=july?[
  ['#7a9061','#92a75e','#babe67','#81975f','#a6b65c'],
  ['#909f45','#dabb58','#6d9051','#c4b553','#afbd64'],
  ['#698236','#a6ac3c','#be9336','#889936','#ceb546']
 ]:[
  ['#68966c','#8ab06e','#6c9b68','#88a861','#98b86d'],
  ['#78a045','#aed044','#81a53f','#629950','#b3c453'],
  ['#98b628','#80a02c','#bdd33d','#759933','#d6c738']
 ];
 function coppice(x,y,r,far){
  const colors=far?['#3a6559','#507461','#749161','#95ab6e']:['#193f3c','#2f593d','#497638','#71973e'];
  dot(g,far?'#24444144':'#1c37396b',x-r*.66*sun,y,1.7*r,r*.18);
  dot(g,colors[0],x,y-r*.61,r,r*.79);
  for(let i=0;i<6;i++){
   const q=R()*2-1,u=x+sun*q*r*.9,b=y-r*(.57+(.67-.36*abs(q))*R()),w=r*(.25+.33*R());
   dot(g,colors[q>.22?2:1],u,b,w,w*.91);
   if(w>2)dot(g,colors[3],u+sun*w*.31,b-.56*w,w*.61,w*.29,sun*.4)
  }
 }
 function spire(x,y,h){
  const w=h*(july?.078:.128);
  dot(g,'#1c352748',x-h*.37*sun,y,h*.42,w*.53);
  line(g,'#453931',w*.27,x,y,x,y-h*.46);
  g.beginPath();g.moveTo(x,y-h);
  for(let i=0;i<9;i++)g.lineTo(x-w*(.15+.78*sin(i*.27)+.14*R()),y-h*(.975-i*.107));
  for(let i=8;i>=0;i--)g.lineTo(x+w*(.15+.81*sin(i*.27)+.18*R()),y-h*(.976-i*.107));
  g.fillStyle=fade(g,y-h,y,july?'#354e34':'#5d802d','#143b32');g.fill();
  for(let i=0;i<12;i++){
   let u=R()*.76+.12;dot(g,'#a4b74878',x+sun*w*(.41+.36*R())*sin(u*3.1),y-h*u,w*(.12+.19*R()),w*.46)
  }
 }
 function house(x,y,w,bell){
  const h=bell?w*2.85:w*(.43+.2*R()),a=w*.32,b=bell?h*.52:w*.26;
  g.save();g.translate(x,y);g.scale(sun,1);
  path(g,'#3b3e374a',-w*1.35,2,w*.47,2,w*.17,-h*.67,-w*1.02,-h*.63);
  box(g,'#886963',-w*.56,-h,w*.78,h);
  path(g,'#ffdea2',w*.11,0,w*.11,-h,w*.11+a*.5,-h-b,w*.11+a,-h,w*.11+a,0);
  if(bell){
   path(g,'#423146',-w*.64,-h,0,-h-b,w*.54,-h);
   path(g,'#b56341',w*.08,-h,0,-h-b,w*.54,-h)
  }else path(g,july?'#984734':'#a4492b',-w*.65,-h,-w*.45,-h-b,w*.3,-h-b,w*.1,-h);
  if(!bell)line(g,'#ffd7a0',.87,-w*.44,-h-b,w*.28,-h-b,w*.5,-h);
  for(let i=0;i<(bell?1:3);i++)box(g,'#483747',-w*.49+w*i*.21,-h*.76,w*.072,h*.32);
  box(g,'#744932',w*.2,-h*.79,w*.1,h*.36);
  if(bell){
   dot(g,'#f9d99f',-w*.19,-h*.54,w*.18);
   line(g,'#424647',.7,0,-h-b,0,-h-b-4)
  }
  g.restore()
 }
 const slopes=[
  x=>533+24*sin(x*.006+v*.54)+12*cos(x*.011+.56*v)+5*n(x/23,17),
  x=>576+34*sin(x*.0054+v*.8)+13*cos(x*.009-.46*v)+6*n(x/30,52),
  x=>627+20*cos(x*.0066+v*.87)-24*sin(x*.0036+.5*v)+4*n(x/37,4)
 ];
 for(let j=0;j<3;j++){
  const y=slopes[j],palette=washes[j],near=j===2;
  for(let x=L;x<D;x+=7+R()*18)if(n(x/106,79+v+j)>.37)coppice(x,y(x)+2,2+R()*(6+j*4),!near);
  ridge(y,palette[0]);
  // Strips of farmland bend around each hill. Tractor lines converge uphill.
  for(let x=L-162;x<D;){
   const width=42+R()*167,dx=(x-(july?-270:340))*.00053+(R()-.5)*.8;
   g.save();g.beginPath();g.moveTo(x+dx*200,y(x)+200);
   for(let p=0;p<=width;p+=4)g.lineTo(x+p,y(x+p));
   g.lineTo(x+width+1,y(x+width));g.lineTo(x+width+dx*200+8,y(x)+200);
   g.closePath();g.fillStyle=palette[floor(R()*5)];g.fill();
   g.clip();
   if(R()<.72)for(let q=1;q<width;q+=3+1.6*j){
    const b=y(x+q);line(g,R()<.37?'#fff17132':'#28493d22',.68+.21*j,x+q,b,x+q+dx*148,b+148)
   }
   g.restore();
   if(R()<.45)for(let k=0;k<8;k++)coppice(x+dx*k*3,y(x)+k*3,1+R()*2.9,j===0);
   x+=width
  }
  for(let i=0;i<1400;i++){
   const x=L+R()*(D-L),d=R()*95;
   box(g,R()<.6?'#183e3124':'#fff79a4a',x,y(x)+d,1+R()*12,.65+R()*.8)
  }
  ridge(y,fade(g,480+j*41,645+j*41,['#d5e1ca5d','#fcf0bc39','#fbea890a'][j],'#194a467f'));
  if(j===1){
   const plaza=july?269:-230;
   g.beginPath();g.moveTo(plaza,y(plaza)+2);g.bezierCurveTo(plaza-44,583,plaza-127,600,plaza-83,610);
   g.bezierCurveTo(plaza-28,625,plaza+107,615,plaza+82,680);g.lineWidth=3.1;g.strokeStyle='#eedd9a';g.stroke();
   for(const at of [plaza,-734,751]){
    for(let i=0;i<16;i++){
     const x=at+R()*208-104;
     spire(x,y(x)+R()*22,8+R()*30)
    }
    for(let h=0;h<3;h++){
     for(let i=0;i<8;i++){
      const x=at+(R()-.5)*(h===1?184:135),b=y(x)+h*10;
      house(x,b,8+R()*(h+1)*6,false);coppice(x-10,b+3,3+R()*4,false)
     }
     if(!h)house(at,y(at)+3,plaza===at?(july?11:13):26,plaza===at)
    }
    for(let i=0;i<13;i++){
     const x=at+R()*225-112;coppice(x,y(x)+29,5+R()*8,false)
    }
   }
  }
 }
 const near=slopes[2];
 for(let j=0;j<15;j++){
  const x=-1070+j*151+R()*78;
  if(v===1&&abs(x-170)<160)continue;
  if(R()<.54)for(let i=0;i<5;i++){
   const a=x+R()*60;spire(a,near(a)+7,24+R()*47)
  }
 }
 // The last bank before the moving strips.
 const hedge=x=>659+14*sin(.012*x)+21*cos(.004*x+v)+4*n(x/28,v);
 ridge(hedge,fade(g,638,785,july?'#ac922e':'#c5c841','#648538','#21462a'));
 for(let i=0;i<3600;i++){
  const x=R()*2280-1140,y=hedge(x)+R()*119;
  box(g,july?(R()<.8?'#d82e26':'#ff7943'):(R()<.8?'#ffd432':'#fffb9b'),x,y,1+R()*4,1+R()*2)
 }
 shine(g,camera[v][1]*1000,464,533,214,'#fff6b42f','#fffde600');
 g.restore()
}

// Each band is periodic, and every blade or flower that crosses the seam
// paints the same anatomy at the opposite edge of the strip.
function railFieldBand(g,v,i,H){
 const W=2280,Y=390-i*100,july=v===8,R=rnd(539+i*541+v*47),tau=PI*2;
 const size=[.47,.76,1.32][i],phase=R()*tau;
 const rise=x=>[75,94,137][i]+sin(phase+x*tau*3/W)*13+12*cos(x*tau*5/W)+7*cos(x*tau*12/W+phase);
 const dark=['#5f7c30','#325d2e','#193f26'][i],bright=(july?['#a4a72e','#6b872d','#274c25']:['#bcc335','#7b982a','#3c5c23'])[i];
 g.save();g.scale(.001,.001);
 g.beginPath();g.moveTo(0,Y+4);
 for(let x=0;x<=W;x+=4)g.lineTo(x,rise(x));
 g.lineTo(W,Y+4);g.closePath();g.fillStyle=fade(g,80,Y,bright,dark,'#193d2d');g.fill();
 const rng=rnd(v*131+i*107);
 for(let j=0;j<390;j++){
  const x=rng()*W,d=rng()*100,b=rise(x)+d+11,w=11+rng()*38,tilt=(rng()-.5)*.51;
  const color=sin(x*tau*5/W+phase)*.7+sin(x*tau*9/W)*.3+rng()>.57?'#f7d52b27':'#04372628';
  wrap(x,49,1,u=>dot(g,color,u,b,w,5+5*d/100,tilt))
 }
 function wrap(x,r,seed,paint){
  paint(x,rnd(seed));
  if(x<r)paint(x+W,rnd(seed));
  if(x>W-r)paint(x-W,rnd(seed))
 }
 function blade(x,y,w,h,d,c){
  g.beginPath();g.moveTo(x-w,y);g.quadraticCurveTo(x-w+d*.26,y-h*.59,x+d,y-h);
  g.quadraticCurveTo(x+d*.36+w,y-h*.51,x+w,y);g.fillStyle=c;g.fill()
 }
 function bud(x,y,r){
  dot(g,'#426127',x,y,r*.54,r*.85,.45);dot(g,'#b3c43a',x+r*.08,y-r*.13,r*.26,r*.57,.36)
 }
 function bloom(x,y,r,P,lit){
  g.save();g.translate(x,y);g.rotate(P()*.96-.58);g.scale(r,r);
  const open=.44+P()*.45;
  if(july){
   // Translucent folded petals catch the sun at their torn upper edges.
   g.scale(1,open);
   dot(g,lit?'#ff8b4e':'#fb5d42',0,-.17,.76,.93);
   for(let k=-1;k<=1;k+=2){
    g.save();g.scale(k,1);
    g.beginPath();g.moveTo(0,.84);g.bezierCurveTo(-.5,.4,-.23,-.88,.5,-.88);
    g.lineTo(.65,-.79);g.lineTo(.73,-.84);g.lineTo(.95,-.62);g.lineTo(.99,-.48);
    g.bezierCurveTo(1.47,.05,.43,1.08,0,.84);
    g.fillStyle=k>0?(lit?'#ff5426':'#c61823'):(lit?'#ef2217':'#9a1227');g.fill();
    line(g,'#ff9b59',.07,.42,-.86,.62,-.75,.7,-.8,.89,-.61);
    if(i>0)for(let p=0;p<3;p++)line(g,'#7d0f273b',.06,0,.53,.42+p*.19,-.52+p*.12);
    g.restore()
   }
   dot(g,'#4c1329',0,.1,.48,.36);dot(g,'#240f25',0,0,.36,.33);
   dot(g,'#c4ab46',0,-.03,.14,.12);
   if(i>0)for(let p=0;p<7;p++)dot(g,'#f4af4e',.31*cos(p*.86),.25*sin(p*.86),.032);
   g.beginPath();g.moveTo(-.88,.41);g.quadraticCurveTo(-.27,open-.43,.94,.18);
   g.quadraticCurveTo(.29,1.72,-.88,.41);g.fillStyle=lit?'#eb2b19':'#a31725';g.fill();
   line(g,'#ff7743',.055,-.78,.44,-.16,open*.45,.68,.26)
  }else{
   const white=P()<.31;
   g.scale(1,open);
   const count=white?10:7;
   for(let k=0;k<count;k++){
    const a=k*tau/count,l=.53+P()*.16;
    dot(g,white?(k%3?'#fff9d6':'#d3d9b8'):(k%3?(lit?'#ffe327':'#e9ad0e'):'#fff680'),
      l*cos(a),l*sin(a),.48,.21+P()*.13,a)
   }
   dot(g,white?'#efae12':'#a4510e',0,0,.37);
   dot(g,white?'#ffe34a':'#f19510',.04,-.11,.29,.21);
   if(i>0)for(let p=0;p<4;p++)dot(g,'#fff8a0',.26*cos(p*1.82),.19*sin(p*1.82),.051);
  }
  g.restore()
 }
 const grass=['#204529','#40702e','#688725','#96ac2c','#c3cb35','#e0d351'];
 if(i===2){
  // Small patches of ripening ears stand a little higher in the gaps.
  for(let j=0;j<134;j++){
   const x=rng()*W,a=rng(),h=68+69*rng(),y=rise(x)+50+rng()*24;
   wrap(x,98,rng()*1e8,(u,P)=>{
    const lean=-.18-a*.44;
    const tx=u+h*lean,ty=y-h;
    line(g,'#d1bf547e',1.25,u,y,u+h*lean*.28,y-h*.51,tx,ty);
    for(let b=0;b<6;b++){
     const dx=(b%2?1:-1)*P()*5;
     dot(g,'#ffe79ea4',tx-dx*.29-b*lean*2,ty+b*2,1.25,4,-.54+dx*.17)
    }
   })
  }
 }
 for(let row=0;row<4;row++){
  for(let q=0;q<608-i*35;q++){
   const x=R()*W,sh=.5+.3*sin(phase+x*tau*5/W)+.15*sin(x*tau*9/W+row);
   const y=rise(x)+row*24+R()*41+11*size,h=(10+R()*47)*size;
   wrap(x,68,R()*1e8,(u,P)=>{
    for(let j=0;j<3;j++)blade(u,y,(.72+P()*2.6)*size,h*(1-.19*j),(P()-.71)*h*.86,
      grass[floor(sat(.12+P()*.59+sh*.54-.072*row-.077*i)*5.99)])
   })
  }
  for(let q=0;q<[258,158,73][i];q++){
   const x=R()*W,y=rise(x)+row*25+R()*28+38*size, h=(22+R()*67)*size;
   const r=(2.7+R()*9)*size,sh=.5+.32*sin(phase+x*tau*5/W)+.12*sin(x*tau*9/W+row);
   if(sh<.13&&R()<.68)continue;
   wrap(x,100,R()*1e8,(u,P)=>{
    const turn=(P()-.65)*.68,fx=u+h*turn,fy=y-h;
    const stem=sh>.5?'#759335':'#346224';
    line(g,stem,size*1.38,u,y,u+h*turn*.29,y-h*.6,fx,fy);
    if(i>0){
     blade(u,y-h*.2,size*1.75,h*.43,-h*.28,stem);
     blade(u+h*turn*.18,y-h*.45,size*1.42,h*.27,h*.19,'#95a734')
    }
    if(P()<.14)bud(fx,fy,r*.65);
    else if(i===0)dot(g,july?(sh>.4?'#fb3220':'#b82e29'):(P()<.25?'#fffbc1':'#ffd12a'),fx,fy,r,r*.64,-.28);
    else bloom(fx,fy,r,P,sh>.32)
   })
  }
 }
 g.restore()
}

// An inverted shoreline. Bake the broken light once, then shear the surface
// in broad ribbons at playback. Nothing here runs on a normal playback frame.
function railWater(g,v,H){
 const [sea,sx]=camera[v],r=rnd(821+v*37),hot=v===4, dusk=v===6||v===10;
 const cv=g.canvas, y0=round(sea*H),w=round(H*WIDTH),depth=H-y0;
 const source=board(w,y0),b=source.getContext('2d');
 b.drawImage(cv,0,0,w,y0,0,0,w,y0);
 const palettes={
  0:['#7a9bae64','#547895a8','#163452eb'],2:['#8bdad336','#109da487','#035478d9'],
  7:['#b8d7e365','#658898a1','#284162eb'],9:['#9ccfc733','#217b719e','#123a4ace'],
  10:['#5677ad3e','#273e6da3','#071833ef'],4:['#fff3cc2d','#f8746038','#502152c4'],
  6:['#e55f7e28','#3c457a9c','#100f34e8']
 };
 g.save();g.setTransform(1,0,0,1,0,0);g.beginPath();g.rect(0,y0,w,depth);g.clip();
 box(g,palettes[v][2].slice(0,7),0,y0,w,depth);
 for(let y=0;y<depth;y++){
   const h=y/depth,size=.44+4*h**1.45;
   const shift=H*(r()-.5)*size*.005;
   const ripple=.004*cos(94*h)+.002*sin(141*h)+.006*(r()-.5);
   const sy=min(y0-2,max(1,y0-(.004+.89*y/H+size*ripple)*H));
   g.drawImage(source,0,sy,w,2,shift,y0+y,w,1.08)
 }
 g.restore();
 box(g,fade(g,sea,1,...palettes[v]),-1.14,sea-.0005,2.28,.302+(.71-sea));
 const light=hot?sx:v===6?sx:-.26;
 if(hot||v===6){
  shine(g,light,sea+.18,hot?.21:.069,.29,hot?'#fff5b2e3':'#ffb38361',hot?'#ff9b7988':'#e96e702e','#ff9d7100');
 }
 g.save();
 for(let j=0;j<4900;j++){
   const f=r(),x=WIDTH*(r()-.5),y=sea+f*(1-sea);
   const length=(.004+.028*r()**2)*(.5+f*1.1),q=r();
   g.globalAlpha=(.11+.33*r())*(.1+.85*abs(sin(y*231+1.1*cos(x*8)+x*1.1)));
   box(g,q<.43?'#112747':hot?'#ffcec0':dusk?'#b8abdb':'#cffaff',x,y,length,.00037+.0018*r()*f);
 }
 for(let j=0;j<(hot?520:180);j++){
   const f=r(),x=light+(r()+r()+r()-1.5)*(.045+.26*f),y=sea+.002+f*(1-sea-.008);
   g.globalAlpha=(.25+.75*r())*(hot?.99:dusk?.44:.65);
   box(g,hot?'#ffffdd':v===6?'#ffbb77':'#d8f6ff',x,y,.002+(.013+.036*f)*r()**3,.00063+.003*f*r());
 }
 g.restore();
}
// The evening hamlet and two morning towns use the same roof geometry.
// Their docks, stepped streets and the clock tower are visible from the lake.
function lakeside(g,v){
 const sea=camera[v][0],r=rnd(229+v),late=v===6||v===10, dusk=v===6,lit=v===4;
 const cx=late?(dusk?-.174:.235):v===2?-.451:v===7?.44:v===9?-.5:lit?.63:.267;
 const span=dusk?.74:v===0||v===10?.43:.235;
 const high=dusk?.16:v===0||v===10?.09:.061;
 const land=late?'#191d38':lit?'#53324b':v===7?'#446076':v===9?'#164346':'#245069';
 const tree=late?'#10152c':lit?'#43223d':v===7?'#25445e':v===9?'#143d39':'#173e4a';
 const base=sea+.016,edge=x=>max(0,1-sq((x-cx)/span));
 const contour=x=>base-high*edge(x)*(.72+.13*cos(13*x)+.06*sin(31*x)+.12*n(48*x,28));
 g.save();
 g.beginPath();g.moveTo(cx-span,base);
 for(let x=cx-span;x<cx+span;x+=.002)g.lineTo(x,contour(x));
 g.lineTo(cx+span,base);g.closePath();g.fillStyle=land;g.fill();
 for(let i=0;i<380;i++){
   const x=cx+span*(r()*2-1),k=edge(x),h=(.003+r()**3*.035)*k;
   fir(g,x,contour(x)+.006*k,h,r()<.7?tree:land,700+i);
 }
 function house(x,y,w,bell){
   const h=w*(bell?2.91:.48+.6*r()),l=x-w*.5,b=y-h,a=w*(bell?.41:.29);
   const brick=late?['#442e48','#27213e','#3a2a3e','#624054']:lit?['#98545b','#de7861','#af5b58','#ce7c69']:['#dde7d8','#dfbd94','#acc1bc','#dbc4ac'];
   const roof=v===7?'#e7f4ff':late?'#170f2d':v===2?'#8f5446':'#493651';
   box(g,brick[floor(4*r())],l,b,w,h);
   path(g,'#0b17326b',l,b,l+w*.37,b-w*.16,l+w*.37,y,l,y);
   path(g,roof,l-w*.1,b,l+w*.24,b-a,l+w*.85,b-a,l+w*1.09,b,l+w*.4,b,l+w*.26,b-a*.62,l+.07*w,b);
   box(g,late?'#ec795b6e':'#ffefcc99',l+w*.22,b-a,w*.63,.001);
   if(bell){
    path(g,roof,l-w*.11,b,x,b-w*1.36,l+w*1.1,b);
    line(g,tree,.001,x,b-w*1.92,x,b);
    dot(g,late?'#fff4bf':'#f9e1b4',x,b+w*.44,w*.22);
    dot(g,'#523c52',x,b+w*.44,w*.12);
    if(late)shine(g,x,b+w*.44,.054,.041,'#ffb96380','#ffb96300');
   }
   for(let j=0;j<(bell?1:3);j++){
    const tx=l+w*(.17+.29*j),ty=y-w*(.29+r()*.13),on=r()<(late?.77:.22);
    box(g,on?'#ffda8b':'#192839',tx,ty,w*.11,w*.168);
    if(on&&late)shine(g,tx,ty,w*.4,w*.35,'#ffac4f92','#ff572300')
   }
 }
 const count=dusk?38:18;
 for(let j=0;j<3;j++){
  for(let i=0;i<count;i++){
   const x=cx+span*(i/count*1.78-.88+.044*r()),h=contour(x);
   const y=mix(h,base,.27+.31*j),w=(dusk?.018:.009)*(.66+1.23*r())*(.5+.5*edge(x));
   if(base-y>.0018)house(x,y,w,false)
  }
  if(j===0)house(cx,contour(cx)+high*.3,dusk?.021:.012,true);
 }
 line(g,tree,.003,cx-span,base,cx+span,base);
 for(let i=0;i<95;i++){
  const x=cx+span*(2*r()-1),y=base-.002;
  if(r()<.7)fir(g,x,base,(.005+.023*r()**2)*edge(x),tree,900+i);
  if(late&&i%3===0){
   dot(g,'#ffce87',x,y,.00127);
   shine(g,x,y,.018,.014,'#feb34892','#eb642100');
   for(let j=0;j<17;j++){
    const d=.002+.12*r()**2;
    box(g,j%3?'#ffa36170':'#fff6bb87',x-.004+(r()-.54)*d*.23,base+d,.002+.009*r(),.0006+.002*r())
   }
  }
 }
 if(v===2||v===9||v===7){
   const near=v===9?'#113137':v===7?'#223650':'#153948';
   for(const side of [-1,1]){
    const tip=side*(side*cx>0?.51:.328),y=base+.012+(side===1?.01:0);
    path(g,near,tip,y,side*1.17,y-.14,side*1.17,y+.042);
    for(let i=0;i<140;i++){
     const x=mix(tip,side*1.15,r()),f=abs(x-tip);
     fir(g,x,y-.095*f,(.025+.132*r())*sqrt(f),near,780+i)
    }
   }
 }
 g.restore()
}

// The worker packs each vista and its moving layers in a single transferable
// bitmap. Locations are recovered from width alone. Heights are in view units,
// even on a narrow phone. Two transparent pixels keep filtered tiles separate.
function layers(v,H){
 const bands=v===1||v===8?[.39,.29,.19]:v===5?[]:v===4?[.34,.27]:v===7?[.34]:[.38,.62];
 let end=H;
 const rows=bands.map((h,i)=>{
   const y=end+2,scale=v===1||v===8 ? 1 : i===0 ? .85 : .56;
   const height=round(H*h*scale),width=round(WIDTH*H*scale);
   end=y+height;return {y,width,height,h}
 });
 return {rows,end}
}
// Rough, uneven shelves of needles let specks of the open water through.
function spruce(g,x,h,ink,R){
 const lean=(R()-.5)*.11*h,foot=.66,spread=(.105+.116*R())*h;
 path(g,ink,x-h*.011,foot,x+lean,foot-h,x+h*.013,foot);
 g.fillStyle=ink;
 g.beginPath();
 for(let i=0;i<96;i++){
   const p=(i+R())/106,s=i%2?1:-1,tx=x+lean*(1-p),ty=foot-h*(1-p);
   const l=spread*(.015+.98*p**.82)*(.29+.78*R()),drop=l*(.08+R()*.38);
   g.moveTo(tx,ty);
   for(let j=1;j<=16;j++){
    const f=j/16;
    g.lineTo(tx+l*s*f,ty+drop*f*(1.9-f)-l*(.025+R()**3*.173))
   }
   for(let j=16;j>=0;j--){
    const f=j/16;
    g.lineTo(tx+l*s*f,ty+drop*f*(1.9-f)+l*(.048+R()*.25)*(1.3-f))
   }
   g.closePath()
 }
 g.fill()
}
function trackside(g,v){
 // In the Alps the first pines part and let the lake appear.
 const first=v===2,R=rnd(821+v);
 const ink=v===4?'#371c38':v===6?'#100e29':v===10?'#09122a':v===9?'#0c262c':v===2?'#0a1f2c':'#14293d';
 if(v===4){
  for(let i=0;i<5;i++){
   const x=(i+.48)*.45,seed=rnd(52*i+1);
   for(let j=0;j<52;j++){
    const u=x+(seed()-.5)*.32,h=seed()**2*.235*(1-abs(u-x)*4);
    const y=.28-h;
    line(g,ink,.002,u+.027,.275,u,y);
    for(let k=0;k<5;k++)dot(g,ink,u+seed()*.018,y+.073*seed(),.02*seed()+.006,.006,seed()*3);
    if(seed()>.55)continue;
    const c=['#d04a56','#bd3452','#ff8a78','#882140'][floor(seed()*4)];
    for(let k=0;k<7;k++)dot(g,c,u+.012*cos(k),y+.009*sin(k),.01,.006,k);
    dot(g,'#ffb465',u,y,.004)
   }
  }
  return
 }
 const grove=first?[[.68,5,.62],[1.04,7,.54],[1.42,3,.44]]:
   v===6?[[.26,2,.27],[.73,1,.46],[1.98,3,.34]]:
   v===9?[[.21,1,.49],[.72,4,.58],[1.82,2,.34]]:
   v===10?[[.56,6,.47],[1.11,1,.31],[1.78,4,.59]]:
   [[.36,5,.54],[1.26,1,.29],[1.87,3,.44]];
 for(const [center,amount,size] of grove)
  for(let j=0;j<amount;j++){
   const x=center+(j-(amount-1)*.5)*.042+.018*R();
   spruce(g,x,size*(.58+.45*R()),ink,R)
  }
}
// A different strip of ground passes close to the window at each stop.
function createPlate(v,H){
 if(v===3)return cabin(H);
 const W=round(WIDTH*H),layout=layers(v,H);
 const cv=board(W,layout.end),g=cv.getContext('2d');
 g.save();g.beginPath();g.rect(0,0,W,H);g.clip();
 g.setTransform(W/WIDTH,0,0,H,W/2,0);
 const field=v===1||v===8;
 paintRailSky(g,v,H);
 if(field)paintRailFields(g,v,H);
 else if(v!==5){paintRailPeaks(g,v,H);railWater(g,v,H)}
 g.restore();
 layout.rows.forEach(({width,height,y,h},i)=>{
   g.save();g.beginPath();g.rect(0,y,width,height);g.clip();
   g.setTransform(width/WIDTH,0,0,height/h,0,y);
   if(field)railFieldBand(g,v,i,H);
   else if(i===0){g.translate(WIDTH/2,.235-camera[v][0]);lakeside(g,v)}
   else trackside(g,v);
   g.restore()
 });
 return cv
}
const pieces=new Map();
let turn=0;
function remember(id,p){
 pieces.delete(id);p.seen=turn;pieces.set(id,p);return p
}
function begin(keep=18){
 turn++;
 for(const [id,p] of pieces){
  if(p.seen>=turn-keep)break;
  pieces.delete(id)
 }
}
// Draw an atlas tile with a subpixel origin. The extra fraction of a pixel
// conceals the filtered join on the fully opaque lower edges of flower beds.
function band(g,cv,v,i,top,d,repeat,wind=0){
 const H=round(cv.width/WIDTH);
 const row=layers(v,H).rows[i];if(!row||row.y+row.height>cv.height)return;
 let x=-WIDTH/2-d;
 if(repeat)x+=floor((-1.15-x)/WIDTH)*WIDTH;
 g.save();
 if(wind)g.transform(1,0,wind,1,-wind*(top+row.h),0);
 for(;x<1.17;x+=WIDTH){
  if(x+WIDTH>-1.17)g.drawImage(cv,0,row.y,row.width,row.height,x,top,WIDTH+.00032,row.h);
  if(!repeat)break
 }
 g.restore()
}
function far(g,cv,v,t,A){
 const k=LIKE[v],H=round(cv.width/WIDTH),W=cv.width;
 const offset=k===4?.045:k===2?-.048:k===6?-.026:0;
 const shift=offset+.162*Math.tanh((t-2.5)*(k===1?.108:k===5?.18:.051));
 const x=-WIDTH/2-shift;
 if(k===5){
  const y=-.074+.067*Math.tanh((t-2.5)*.45);
  g.drawImage(cv,0,0,W,H,x-.16,y,WIDTH+.32,1.16);
  return
 }
 g.drawImage(cv,0,0,W,H,x,0,WIDTH,1);
 if(k===1)return;
 // Break the reflected light at fourteen depths. The ripples are already
 // textured, so only a fraction of the surface moves at any one speed.
 const sea=camera[v][0],D=1-sea;
 for(let j=0;j<14;j++){
  const f=(j+.5)/14,y=sea+.004+f*f*D,h=D*(.009+.077*f);
  const a=f*(.003+.004*abs(sin(t+j*7.9)))*sin(2.4*t+17*j);
  const sy=max(sea+.001,y+.0024*sin(11*j+t*1.6));
  g.drawImage(cv,0,H*sy,W,h*H,x+a,y,WIDTH,h)
 }
 g.save();
 const hot=k===4,light=hot?camera[v][1]:v===6?.32:-.26;
 g.fillStyle=hot?'#fffee0':v===6?'#ffd293':'#c6edff';
 for(let i=0;i<34;i++){
  const f=(i+.5)/34,angle=i*51.722;
  const l=.5+.5*sin(t*(1.9+f*3.1)+angle);
  const tx=light-shift+(.054+f*.115)*cos(angle*4)+.007*sin(t+angle);
  g.globalAlpha=(hot?.86:v===6?.43:.37)*l*l;
  if(l>.18)g.fillRect(tx,sea+D*f+.0014*sin(t*2+angle),(.006+f*.014)*l,.0015)
 }
 g.restore();
 // The shore and its reflected lamps share an origin. Distant islands
 // move more slowly than the trees between the train and the lake.
 band(g,cv,v,0,sea-.235,.159*Math.tanh((t-2.5)*.185),false)
}
function track(g,v,t,A){
 const cv=cache[v];if(!cv)return;
 const firs=v===2;
 if(firs&&t>2.65)return;
 band(g,cv,v,1,.38,firs?t*1.04-.08:t*(v===9?.447:.69),!firs)
}
function blooms(g,t,A){
 if(cache[4])band(g,cache[4],4,1,.73,t*.49,true,.074*sin(t*1.6))
}
function meadow(g,t,A,poppies=false){
 const v=poppies?8:1,cv=cache[v];if(!cv)return;
 if(!poppies){
  for(let i=0;i<3;i++){
   const h=[.113,.217,.092][i],x=[-.52,.245,.54][i]-(t-2.5)*.032;
   const y=.61+.014*sin(i*7);
   g.save();g.translate(x,y);g.scale(h,h);
   path(g,'#ece8dc',-.017,0,-.008,-1,.012,-1,.022,0);
   path(g,'#557290',.004,-1,.012,-1,.022,0,.002,0);
   g.translate(0,-1);g.rotate(i*9.3+t*.72);
   for(let j=0;j<3;j++){
    path(g,'#4c7690',-.014,0,-.028,-.091,-.025,-.18,.012,-.521,.023,-.113,.007,0);
    path(g,'#fffbed',0,0,-.021,-.088,-.022,-.186,.01,-.528,.015,-.509,.011,-.116,.009,0);
    g.rotate(2*PI/3)
   }
   dot(g,'#fff5d6',0,0,.032);g.restore()
  }
 }
 for(let i=0;i<3;i++){
  const d=(t-2.5)*[.073,.187,.505][i];
  band(g,cv,v,i,.61+.1*i,d,true,.033*sin(t*1.83+i)+.022*cos(t*3.55+i))
 }
}

function fir(g,x,y,h,c,seed){
 const R=rnd(seed*28757+341),w=h*(.12+R()*.086);
 if(h>.119){
  const lean=(R()-.5)*.084*h;
  path(g,c,x-.016*h,y,x+lean,y-h,x+.016*h,y);
  g.beginPath();
  for(let i=0;i<55;i++){
   const j=i/57, side=i%2?1:-1;
   const ox=x+lean*(1-j),oy=y-h*(1-j),bw=w*side*(.33+.67*R())*(j+.091);
   const l=h*(.032+R()*.11)*sqrt(j);
   g.moveTo(ox,oy);
   for(let p=0;p<=10;p++){
    const a=(p+.01)/10;
    g.lineTo(ox+bw*a,oy+l*(a*(1.56-.6*a)-.28*R()))
   }
   for(let p=9;p>=0;p--){
    const a=(p+.04)/10;
    g.lineTo(ox+bw*a,oy+l*(1.17-.03*a+.54*R()))
   }
   g.closePath()
  }
  g.fillStyle=c;g.fill();return
 }
 box(g,c,x-.011*h,y-h*.86,h*.022,h*.86);
 g.beginPath();g.moveTo(x,y-h);
 for(let i=1;i<=29;i++){
  const j=i<15?i:29-i,p=j/16,side=i<15?1:-1;
  const a=w*p*(.69+.5*R());
  g.lineTo(x+side*a,y-h+h*p);g.lineTo(x+side*a*.41,y-h+h*(p-.033))
 }
 g.closePath();g.fillStyle=c;g.fill()
}

function watercraft(g,k,t){
 if(k!==4&&k!==2)return;
 const x=k===4?-.075-.016*t:.114-.014*t;
 const y=(k===4 ? .681:.707)+.0015*sin(t*3);
 g.save();g.translate(x,y);g.rotate(.052*sin(2*t));
 const dark=k===4?'#552438':'#155271';
 line(g,dark,.0013,0,.002,0,-.056);
 path(g,'#fff9e6',-.001,-.054,-.001,-.006,-.022,-.006);
 path(g,k===4?'#ffae79':'#fff3c8',.002,-.046,.003,-.006,.015,-.006);
 path(g,dark,-.023,-.003,.022,-.003,.012,.003,-.014,.003);
 for(let i=0;i<9;i++)box(g,'#fffbe571',-.009+.005*sin(4*t+i),.005+i*.003,.018-.0011*i,.0015);
 g.restore()
}

function birds(g,k,t,A){
 const R=rnd(884);
 for(let i=0;i<(k===5?23:9);i++){
  const z=1+R()*2.5;
  let x=(k===5?-.14:-.31)+(t-2)*(k===5 ? .18:.084)/z+R()*.38-.2;
  let y=(k===5 ? .36:.29)+.115*sin(i*.27)+.14*R()-.032*t+.018*sin(i+t*2/z);
  const s=(k===5 ? .043:.014)/z;
  const u=sin(t*(4.4+R())+i*14),lift=.51*u-.28;
  if(abs(x)>A/2+.06)continue;
  g.save();g.translate(x,y);g.scale(s,s);g.rotate(.26*sin(t+i));
  path(g,'#29203d',-1,lift,-.5,lift*.38-.2,0,-.055,.46,lift*.38-.2,.91,lift,.47,lift*.46,-.005,.13,-.51,lift*.46);g.restore()
 }
}
// A droplet holds a tiny inverted patch of sky. The track is stationary in
// window coordinates while the view moves behind the glass.
// Only the running drops are drawn every time; the rest are one picture.
function rain(g,t,A){
 const px=round(min(1500,g.canvas.height*(A<1?.7:1))),id='rain/'+A.toFixed(3)+'/'+px;let p=pieces.get(id);
 if(!p){
  p=board(ceil((A+.06)*px),ceil(1.02*px));const q=p.getContext('2d');
  q.scale(px,px);q.translate(A/2+.03,0);beads(q,t,A,false)
 }
 remember(id,p);
 g.drawImage(p,-A/2-.03,0,p.width/px,p.height/px);beads(g,t,A,true)
}
function beads(g,t,A,running){
 const R=rnd(681);
 for(let i=0;i<174;i++){
  const x=(R()-.5)*2.12,h=R(),size=.001+.011*R()**3;
  const fall=(i%9===1 ? .26*ramp(.4+i%4,2+i%4,t):0),y=h+fall;
  if((i%9===1)!==running||abs(x)>.51*A||y>1)continue;
  const u=x-fall*.061+sin(28*y)*.001;
  if(fall>.002)line(g,'#b3d5e22e',size*.84,x,h,u,y);
  dot(g,'#061b366e',u,y,size,size*(1.13+fall),.15);
  dot(g,'#b1daefa8',u,y+size*.39,size*.86,size*.64);
  dot(g,'#ffffffcd',u-size*.27,y-size*.67,size*.29,size*.17,-.37)
 }
}
function wire(g,t,A,k,late=k===6){
 // Moving poles support the two catenaries. Their sag and ties are locked
 // to pole spacing; an adjacent darker copy suggests motion blur.
 const gap=2.49,pos=t*1.19+.65,c=late?'#100e23':'#101a2b';
 for(let i=-1;i<ceil(pos/gap)+2;i++){
  const x=i*gap-pos;if(x>A/2+.44||x+gap<-A/2-.08)continue;
  const y=.066+.04*sin(i*.96);
  for(let j=0;j<2;j++){
   g.beginPath();g.moveTo(x,y+.051*j);g.quadraticCurveTo(x+gap/2,y+.21+.037*j,x+gap,.066+.04*sin((i+1)*.96)+.051*j);
   g.lineWidth=j ? .0016:.0026;g.strokeStyle=c;g.stroke()
  }
  box(g,'#13162942',x-.016,-.05,.05,1.1);box(g,c,x-.009,-.05,.021,1.1);
  line(g,c,.008,x,.21,x-.131,y-.015,x+.071,y-.015);
  line(g,c,.005,x,.35,x+.076,.27,x,.27);
  for(let j=0;j<5;j++)box(g,c,x-.127,y-.004+j*.009,.02,.005)
 }
}

// Rail carriage, viewed in the side pane. +x runs along the track, +y is
// up. A reflection in the side window preserves both axes. Loft the cloth
// and shell in 3D once, depth test them and resolve the light on the glass.
function cabin(H){
 H=min(H,760);
 const W=round(H*2.08),cv=board(W,H),g=cv.getContext('2d');
 const im=cv.data?{data:cv.data}:g.createImageData(W,H),p=im.data;
 const depth=new Float32Array(W*H);depth.fill(100);
 const R=rnd(93815);
 const gauss=x=>exp(-x*x);
 // Looking squarely through the side pane. One pitch per third of the
 // wide frame, with the same vertical datum for every seat and light.
 const pitch=16/27,scale=.708,centre=.146;
 // Distant wall and softly lit luggage rack, parallel to the track.
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const x=(i-W*.5)/H,y=j/H,u=x;
  const a=y;
  const bay=abs(u-pitch*round(u/pitch))*(.83/pitch);
  const head=.164;
  const light=gauss((a-.089)/.092)*(.56+.44*gauss(bay/.24));
  const tube=gauss((a-.075)/.006)*ramp(.39,.245,bay);
  const haze=gauss((a-.072)/.026)*ramp(.4,.217,bay);
  const rim=gauss((a-.147)/.004)+.38*gauss((a-.13)/.003);
  const drape=ramp(.31,.379,bay)*ramp(.11,.24,a)*ramp(.85,.31,a);
  const join=gauss((a-head-.14*pow(bay/.42,12))/.01);
  const b=.36*drape+.13*join+.24*rim;
  const plate=.38*light+.38*haze+1.07*tube+b;
  const dusk=gauss((a-.33)/.31)*(.45+.55*gauss((u-.24)/.28));
  const idx=4*(i+j*W);
  p[idx]=6+202*plate+16*dusk;
  p[idx+1]=9+129*plate+19*dusk+13*tube;
  p[idx+2]=20+73*plate+31*dusk+54*tube;p[idx+3]=255
 }
 // Orthographic side elevation. Depth controls occlusion only.
 function project(x,y,z){
  return [W*.5+H*scale*(x-centre),H*(.795-scale*y),z+1.85]
 }
 // Barycentric software rasterizer. Vertex colours include the facing,
 // upholstery type, grazing light and occlusion from neighbouring cushions.
 function tri(a,b,c,mat){
  const x0=max(0,ceil(min(a[0],b[0],c[0]))),x1=min(W-1,floor(max(a[0],b[0],c[0])));
  const y0=max(0,ceil(min(a[1],b[1],c[1]))),y1=min(H-1,floor(max(a[1],b[1],c[1])));
  if(x0>x1||y0>y1)return;
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
  if(abs(det)<1e-8)return;
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const u=((i-a[0])*ey-(j-a[1])*ex)/det,v=(dx*(j-a[1])-dy*(i-a[0]))/det,w=1-u-v;
   if(min(w,u,v)<-1e-6)continue;
   const k=i+j*W,dist=w*a[2]+u*b[2]+v*c[2];
   if(depth[k]<=dist)continue;
   depth[k]=dist;
   const s=w*a[6]+u*b[6]+v*c[6],t=w*a[7]+u*b[7]+v*c[7];
   let tex=1;
   if(mat===1||mat===2||mat===5){
    tex+=.076*(n(77*s,105*t)-.5)+.22*(R()-.5)+.06*cos(1350*s+762*t);
    if(mat===1)tex+=.17*(n(s*12,t*6)-.48)+.062*sin(127*s+33*t)*sin(201*t+102*s)
   }
   for(let z=0;z<3;z++)p[4*k+z]=tex*(w*a[3+z]+u*b[3+z]+v*c[3+z])
  }
 }
 const powers=(v,e)=>Math.sign(v)*pow(abs(v),e);
 function section(nodes,t){
  const j=min(nodes.length-2,floor(t)),a=nodes[max(0,j-1)],b=nodes[j],c=nodes[j+1],d=nodes[min(nodes.length-1,j+2)],x=t-j;
  return b.map((q,i)=>q+.5*x*(c[i]-a[i]+x*((2*a[i]-5*q+4*c[i]-d[i])+x*(3*(q-c[i])+d[i]-a[i]))))
 }
 // Materials in order: shell, moquette, rust velvet, brushed metal,
 // piping, soft black leather, graphite and bright stitching.
 const pal=colors('283145 17516a aa4b39 707481 d68a52 382d37 171c2a f2bd79');
 function chair(index){
  const X=index*pitch/scale,lean=-.224,amp=index===0?1.125:.81;
  function loft(nodes,mat,e=.69,axis=0,offset=0){
   nodes=nodes.map(([l,h,a,b,f=0])=>[l,h,a,b,f]);
   const M=44,N=(nodes.length-1)*4,grid=[];
   for(let j=0;j<=N;j++){
    const [l,h,a,b,wing=0]=section(nodes,j*(nodes.length-1)/N);
    const row=[];
    for(let i=0;i<M;i++){
     const angle=i*2*PI/M,c=powers(cos(angle),e),s=powers(sin(angle),e);
     let x,y,z;
     if(axis===0){
      y=l;x=h+a*c+wing*s*s+lean*l;
      z=b*s+offset;
      if(mat===1||mat===2){
       const hem=abs(z)-b*.81;
       x-=.005*gauss(hem/.008)*ramp(0,.35,c);
       x+=.0023*sin(62*y+9*s)*s*s;
       if(mat===1)x-=.006*gauss((abs(z)-.139)/.019)+.003*gauss((y-.324)/.014);
       if(mat===2)x-=.004*gauss((y-.612)/.015)
      }
     }else{
      x=l;y=h+a*c+wing*s*s;z=b*s+offset;
      if(mat===1)y-=.007*gauss((x-.22)/.09)*(1-s*s)
     }
     row.push([x,y,z])
    }
    grid.push(row)
   }
   const col=pal[mat];
   for(let j=0;j<=N;j++)for(let i=0;i<M;i++){
    const A=grid[j][(i+M-1)%M],B=grid[j][(i+1)%M],C=grid[max(0,j-1)][i],D=grid[min(N,j+1)][i];
    const ax=B[0]-A[0],ay=B[1]-A[1],az=B[2]-A[2],bx=D[0]-C[0],by=D[1]-C[1],bz=D[2]-C[2];
    let nx=by*az-bz*ay,ny=bz*ax-bx*az,nz=bx*ay-by*ax;
    const den=(axis===0?1:-1)/max(1e-9,hypot(nx,ny,nz));
    nx*=den;ny*=den;nz*=den;
    const v=grid[j][i],[x,y,z]=v;
    const out=project(x+X,y,z);
    const warm=sat(nx*.54+ny*.784+nz*.298),cool=sat(nz*-.9+ny*.31-nx*.25);
    const rim=pow(1-sat(-nz),3);
    const spec=pow(sat(.69*nx+.60*ny-.4*nz),mat===3?19:8);
    const ao=(.47+.53*ramp(-.18,.42,y))*(.55+.45*ramp(.026,.275,x+.235*y));
    const key=(.36+.84*ramp(.18,.79,y))*(.55+.5*gauss(X/.74));
    const shine=mat===3?1.26:mat===0 ? .34:mat===5 ? .46:.15;
    const tuck=(mat===1?
      .47*gauss((y-.535)/.078)+.81*gauss(y/.096)*gauss((x-.156)/.114)
      +.22*gauss((y-.08)/.12)*gauss((z+.169)/.061)*gauss((x-.29)/.17)
      +.14*gauss((y-.18)/.052)*gauss((x-.08)/.064):0);
    const direct=(.16+.63*warm+.28*cool)*ao*(1-tuck);
    const gloss=(shine*spec+.32*rim+.19*warm*warm)*key*(1-tuck);
    const blue=.18*cool*cool*(1-warm);
    const edge=pow(sat(.31*nx+.69*ny+.633*nz),5)*key;
    for(let k=0;k<3;k++){
     const light=col[k]*direct+gloss*[198,132,90][k]+blue*[57,98,149][k]+edge*[210,109,48][k];
     out.push([5,7,16][k]+light*amp)
    }
    out.push(x+z*.51,y+z*.22);
    v[3]=out
   }
   for(let j=1;j<=N;j++)for(let i=0;i<M;i++){
    const k=(i+1)%M,a=grid[j-1][i][3],b=grid[j][i][3],c=grid[j][k][3],d=grid[j-1][k][3];
    tri(a,b,c,mat);tri(a,c,d,mat)
   }
  }


  // Vertical lofts are [height, fore-aft centre, half-depth, half-width, flare].
  // For horizontal ones the first two axes swap.
  loft([[-.41,.148,.092,.146],[-.16,.129,.073,.144],[-.104,.126,.127,.164],[-.081,.15,.17,.177]],6);
  loft([[-.12,.03,.021,.12],[-.086,.072,.089,.235],[-.008,.02,.082,.241],[.145,-.005,.053,.248],[.39,-.017,.044,.252],[.578,-.007,.043,.245],[.756,.015,.048,.218],[.81,.024,.044,.182],[.835,.03,.009,.097]],0,.52);
  loft([[-.02,.04,.019,.19],[.04,.061,.061,.232,.021],[.129,.065,.069,.235,.034],[.246,.065,.067,.235,.048],[.39,.051,.056,.235,.048],[.525,.052,.054,.23,.041],[.61,.062,.047,.212,.032],[.64,.061,.022,.171]],1,.65);
  loft([[.535,.066,.014,.134],[.567,.068,.04,.198,.013],[.64,.074,.054,.224,.035],[.747,.077,.064,.228,.045],[.802,.068,.059,.213,.03],[.826,.056,.045,.179,.01],[.834,.045,.009,.084]],2,.72);
  for(let side of [-1,1]){
   const z=.209*side;
   loft([[.565,.10,.009,.013],[.607,.116,.048,.032],[.7,.131,.058,.041],[.752,.125,.057,.043],[.787,.117,.05,.04],[.801,.092,.022,.025]],2,.82,0,z);
   loft([[.058,.059,.002,.003],[.15,.053,.0037,.003],[.33,.038,.003,.003],[.482,.032,.003,.003],[.563,.044,.003,.003],[.63,.042,.003,.003],[.756,.067,.003,.003],[.798,.068,.003,.003]],4,.91,0,.243*side)
  }
  loft([[-.067,-.062,.012,.17],[.008,-.064,.047,.237],[.214,-.068,.038,.247],[.393,-.071,.024,.235],[.472,-.054,.012,.21]],0,.55,1);
  loft([[.024,-.002,.01,.179],[.086,.003,.052,.222,.016],[.245,-.004,.051,.239,.025],[.348,.008,.057,.237,.019],[.418,.01,.065,.222,.01],[.468,.001,.056,.209,.008],[.493,-.014,.016,.149]],1,.64,1);
  for(let side of [1,-1]){
   const z=.246*side;
   loft([[-.048,.033,.014,.022],[.024,.042,.046,.023],[.115,.048,.027,.02],[.181,.041,.019,.019],[.201,.082,.017,.023]],3,.54,0,z);
   loft([[.003,.202,.012,.014],[.041,.216,.035,.038],[.147,.215,.024,.034],[.296,.227,.017,.032],[.383,.222,.022,.03],[.4,.212,.008,.019]],6,.66,1,z);
   loft([[-.008,.221,.008,.022],[.04,.234,.022,.041],[.13,.237,.018,.042],[.267,.241,.019,.039],[.368,.244,.022,.04],[.393,.236,.014,.033],[.402,.229,.003,.017]],5,.69,1,z);
  }
 }

 // Separable running sum for optical diffusion. It is baked into the
 // reflection once rather than running a filter on the playback path.
 const tmp=new Uint8ClampedArray(p.length);
 function diffuse(radius,src,dst){
  const r=max(1,round(H*radius)),inv=1/(2*r+1);
  function pass(a,b,m,n,step,pitch){
   for(let j=0;j<n;j++){
    const start=j*pitch;
    let red=0,green=0,blue=0;
    for(let i=-r;i<=r;i++){
     const idx=start+max(0,i)*step;red+=a[idx];green+=a[idx+1];blue+=a[idx+2]
    }
    for(let i=0,k=start;i<m;i++,k+=step){
     b[k]=red*inv;b[k+1]=green*inv;b[k+2]=blue*inv;b[k+3]=255;
     const l=start+max(0,i-r)*step,h=start+min(m-1,i+r+1)*step;
     red+=a[h]-a[l];green+=a[h+1]-a[l+1];blue+=a[h+2]-a[l+2]
    }
   }
  }
  pass(src,tmp,W,H,4,4*W);pass(tmp,dst,H,W,4*W,4)
 }

 // The far seats sit directly behind the near ones in this elevation.
 diffuse(.009,p,p);diffuse(.009,p,p);
 chair(-1);chair(1);
 diffuse(.0042,p,p);
 chair(0);


 // Two faintly separated return paths through the laminated pane.
 // Highlights bleed further than the dark weave. Use a squared highlight response
 // for the broad halo to keep shadow detail off the clear parts of the pane.
 diffuse(.00164,p,p);
 const glow=new Uint8ClampedArray(p.length);
 for(let i=0;i<glow.length;i+=4)for(let k=0;k<3;k++)glow[i+k]=max(0,p[i+k]-34)**2/190;
 diffuse(.029,glow,glow);diffuse(.031,glow,glow);
 for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){
  const x=i/H-1.04,y=j/H,idx=4*(j*W+i);
  const sx=max(0,i-round(H*(.011+.005*x+.0016*sin(x*9+y*4)))),sy=max(0,j-round(H*(.004+.003*y)));
  const ghost=(sy*W+sx)*4;
  const pool=gauss((x+.152)/.31)*gauss((y-.244)/.225);
  const beam=.145*gauss((x+.145-y*.107)/.036)*gauss((y-.32)/.4);
  const ink=fb(14*x,5*y,3)-.45;
  const light=(1.03+ink*.19)*(.65+.35*gauss((x+.035)/.7));
  const fleck=(R()-.5)*5;
  for(let k=0;k<3;k++){
   let c=p[idx+k],other=max(0,p[ghost+k]-19);
   const v=c*.9+.176*other+.27*glow[idx+k];
   const scatter=(.081*pool+beam*.41)*[162,82,44][k];
   p[idx+k]=max(0,(v+scatter)*light+fleck-[4,6,9][k])
  }
 }
 if(!cv.data)g.putImageData(im,0,0);
 return cv
}


// Attach the interior to the glass. Screen blending lets the sky wash
// the carriage away in daylight without laying a grey veil on the frame.
// `from`: the left edge of what's dark enough outside to see it in.
function reflection(g,level,t,A,from=-1.05){
 const interior=cache[3];
 if(!interior||level<=0||from>A*.5+.03)return;
 const w=interior.width/interior.height;
 const dx=.0033*sin(1.37*t)+.0016*sin(3.43*t)+.004*(1-ramp(.56,1,A));
 const dy=.00086*cos(4.6*t)+.0023*sin(1.93*t);
 // Bring just the reflected row closer on wide screens. Keep the
 // whole profile in the narrower phone frame and leave the view outside fixed.
 const zoom=1+0.185*ramp(.72,16/9,A);
 g.save();
 if(from>-.99){g.beginPath();g.rect(from,0,2.4,1.05);g.clip()}
 g.globalCompositeOperation='screen';g.globalAlpha=level;
 g.drawImage(interior,-w*.5*zoom+dx,dy-.006-0.375*(zoom-1),w*zoom,1.014*zoom);
 g.restore()
}
// The dark outside, `t` seconds in. Pools of light pass from right to left at different depths.
// The light moves, but the falloff of each lamp is fixed. Keep these small
// soft gradients on the CPU until ready so a cut only needs texture draws.
function lamp(g,key,w,h,x,y,paint){
 const id='lamp/'+key;
 let pic=pieces.get(id);
 if(!pic){
   pic=board(ceil(260*w),ceil(290*h));
   const q=pic.getContext('2d',{willReadFrequently:true});
   q.scale(pic.width/w,pic.height/h);paint(q)
 }
 g.drawImage(remember(id,pic),x,y,w,h)
}
function tunnel(g,t,A){
 g.save();g.globalAlpha=ramp(0,.27,t);
 const hot=(.84+3.46-((t*1.95)%3.46))%3.46-1.42;
 const cool=(2.72+3.11-((t*1.52)%3.11))%3.11-1.52;
 lamp(g,'wall',2,1,-1,0,q=>box(q,fade(q,0,1,'#0e0e1e','#101227','#161326','#070e1d'),0,0,2,1));
 lamp(g,'blue',1.38,1.04,cool-.69,.048,q=>{
  shine(q,.69,.52,.69,.52,'#3565947a','#1a446928','#0d153000');
  shine(q,.69,.51,.52,.011,'#a8cded49','#9fb0ee00')
 });
 lamp(g,'amber',1.76,.74,hot-.88,-.028,q=>{
  shine(q,.88,.37,.88,.37,'#d6703650','#96453524','#72264700');
  shine(q,.88,.369,.495,.046,'#fda75dbf','#ff874535','#ff965c00');
  shine(q,.88,.369,.198,.01,'#fff2bda5','#ffb46b00')
 });
 for(let i=0;i<3;i++){
  const h=.619+.037*i+.005*sin(4*t+i*.71);
  line(g,'#d9b2b30e',.0023,-1,h+.047,0,h+.016,1,h-.012)
 }
 for(let i=0;i<4;i++){
  const a=((3.27+i*.81-t*2.52%3.24)%3.24)-1.62;
  if(abs(a)<A/2+.1)lamp(g,'post',.13,1,a-.06,0,q=>{
   box(q,stops(q.createLinearGradient(0,.5,.13,.5),['#04061500','#0406156a','#04061500']),0,0,.13,1)
  })
 }
 g.restore()
}
// Warm light brushes the seat through the glass.
function sweep(g,t){
 const l=ramp(.12,.95,t)*(1-ramp(1.77,2.63,t));if(l<=0)return;
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=.78*l;
 lamp(g,'welt',.84,.93,-.4,-.062,q=>{
  shine(q,.307,.323,.29,.315,'#fb914824','#e5975000');
  shine(q,.537,.824,.288,.075,'#9b789028','#f3915b00')
 });
 g.restore()
}
function spill(g,light){
 g.save();g.globalAlpha=light;
 lamp(g,'exit',3.2,1.86,-.85-.65*light,-.51,q=>{
  shine(q,1.6,.93,1.6,.93,'#fff1cfa2','#ffaa593e','#e7914300')
 });
 g.globalAlpha=light*light*.824;box(g,'#ffedcc',-1.2,0,2.4,1);g.restore()
}
function glass(g,k,t,A){
 const border=k===3?3:k===0||k===6?0:1;
 lamp(g,'glass/'+border+'/'+A.toFixed(4),A,1,-A/2,0,q=>{
   q.translate(A/2,0);frameGlass(q,k,A)
 });
 if(k===3)marks(g,t,A/2)
}
function frameGlass(g,k,A){
 const h=A/2;
 if(k===3||k===0||k===6){
  const reach=min(.087,h*.105);
  const edge=g.createLinearGradient(-h,0,-h+reach,0);
  box(g,stops(edge,['#020410ba','#10172440','#c3bdad21','#130f2300']),-h,0,reach,1);
  box(g,fade(g,.87,1,'#03061200','#0808172c','#fcae7d0f','#080817af'),-h,.87,A,.14);
 }
 const shade=g.createRadialGradient(0,.456,.082,0,.456,hypot(h,.59));
 shade.addColorStop(0,'#1c112000');shade.addColorStop(.62,'#19152e00');shade.addColorStop(1,k===3?'#000014cd':'#0a142d67');
 box(g,shade,-h-.01,0,A+.02,1)
}


function marks(g,t,h){
   // Sparse marks on the near glass stay fixed while tunnel lights pass.
   const R=rnd(937);
   for(let j=0;j<125;j++){
    const x=(R()-.5)*1.84,y=R(),s=.0002+.0016*R()**3;
    if(abs(x)>h)continue;
    const pulse=.5+.5*cos(t*4.11+x*3.7);
    g.globalAlpha=.09+(.11+.13*x)*pulse;
    dot(g,'#ffddb4',x,y,s,s*1.32)
   }
   g.globalAlpha=1
}
// Sun across the window's double glazing. Flare follows the camera, with
// a second image offset a fraction of a degree from the first.
function lastSun(g,u,A){
 const x=.12-(u-2.5)*.008-.045,y=.485+.002*sin(1.3*u+4);
 const q=.66+.24*sin(u*1.24)+.1*sin(u*4);
 g.save();g.globalAlpha=q;
 shine(g,x,y,.225,.225,'#fffed9ac','#ffb75138','#ff804610','#ff563000');
 shine(g,x,y,.77,.033,'#fff8c34f','#ffb24314','#fc947300');
 shine(g,x-.036,y-.02,.055,.053,'#fff09639','#feb67500');
 for(let i=0;i<4;i++){
  const z=i*.25+.47,ax=x-(.31+sin(u*.52)*.08)*z,ay=y+.24*z;
  dot(g,['#ffc46c10','#ffb75c15','#ffcda81c','#6ed2cd29'][i],ax,ay,[.041,.013,.028,.056][i])
 }
 g.restore()
}
function swift(g,u){
 const a=ramp(.94,3.98,u);
 if(!a||a===1)return;
 // One bird peels off the flock, banks, then passes close to the window.
 const x=-1.24+a*2.52,y=.33-.19*sin(PI*a)+.074*sin(PI*2*a);
 const span=.032+.092*ramp(.28,.99,a);
 const wing=.35*sin(u*6)-.09;
 g.save();g.translate(x,y);g.rotate(-.27*cos(PI*a)+.13*sin(u*2));g.scale(span,span);
 g.beginPath();g.moveTo(-1,wing);
 g.quadraticCurveTo(-.47,wing*.39-.27,0,-.071);
 g.quadraticCurveTo(.47,wing*.4-.29,1,wing);
 g.quadraticCurveTo(.54,wing*.35-.09,.048,.045);
 g.lineTo(.11,.23);g.lineTo(-.02,.16);g.lineTo(-.14,.24);g.lineTo(-.067,.046);
 g.quadraticCurveTo(-.56,wing*.31-.12,-1,wing);g.closePath();g.fillStyle='#1b1832';g.fill();
 g.restore()
}
// Near trees whip past. `time` is 0 as they fill the window, which is when to change what's behind them.
// A bank of trees right beside the track. At 0 it fills the whole window, so
// the view can change behind it.
function ribbon(g,time,c='#0d2130'){
 if(abs(time)>.46)return;
 const x=-time*5.2,px=ceil((g.canvas.height||8)*.5),id='ribbon'+c+'/'+px;let p=pieces.get(id);
 if(!p){ // it goes by so fast that half the detail will do
  p=board(ceil(2.8*px),ceil(1.05*px));const q=p.getContext('2d');q.scale(px,px);q.translate(1.4,0);
  for(let j=0;j<17;j++)fir(q,(j-8)*.118,1.21,.8+n(18,37*j)*.66-.02*abs(j-8),c,487+j*11);
  box(q,c,-.98,.9,1.96,.15)
 }
 remember(id,p);
 g.save();
 g.globalAlpha=ramp(.1,.035,abs(time));box(g,c,-1.3,0,2.6,1);
 g.globalAlpha=1;
 g.drawImage(p,x-1.4,0,p.width/px,p.height/px);
 g.restore()
}

return {camera,LIKE,createPlate,cache,pieces,remember,begin,far,track,watercraft,meadow,birds,rain,wire,blooms,fir,reflection,tunnel,sweep,spill,glass,lastSun,swift,ribbon,tools:{lamp,sat,mix,ramp,rnd,n,colors,box,dot,line,path,fade,shine,stops}};
}

// As a worker: asked for [view, height], it answers { view, plate }.
if(typeof document==='undefined'&&typeof importScripts==='function'){
 const art=makeWindowSeat((w,h)=>new OffscreenCanvas(w,h));
 onmessage=({data:[view,height]})=>{const plate=art.createPlate(view,height).transferToImageBitmap();postMessage({view,plate},[plate])};
}
