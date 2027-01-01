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
function createPlate(k,H){
 if(k===3)return cabin(H);
 const W=round(WIDTH*H),cv=board(W,H),g=cv.getContext('2d');
 const im=cv.data?{data:cv.data}:g.createImageData(W,H),d=im.data;
 const view=k,[sea,sx,sy,density,pal]=camera[view];k=LIKE[view];
 const [top,mid,low,storm,cloud,lit,sun]=colors(pal);
 const R=rnd(177+view);
 const Y=min(H,ceil(sea*H)+2);
 // Perspective cloud deck, anvil tops, edge scatter, and the sun behind them.
 for(let j=0;j<Y;j++){
  const y=j/H,h=sat((y+.015)/sea),p=pow(h,.86);
  const a=ramp(.0,.78,p),b=ramp(.51,1.005,p);
  const ar=mix(mix(top[0],mid[0],a),low[0],b);
  const ag=mix(mix(top[1],mid[1],a),low[1],b);
  const ab=mix(mix(top[2],mid[2],a),low[2],b);
  for(let i=0;i<W;i++){
   const x=(i-W/2)/H,rad=hypot(x-sx,y-sy),v=4*(k===5 ? .72:1)/(.43+sea-y);
   const u=x*v+7+11*view, w=19+view*5+y*v*1.21;
   const bend=fb(u*.86+2,w,3)-.47;
   const ux=u+bend*.84,vy=w+bend*.75;
   let f=fb(ux,vy,7,.54);
   let field=f-density+.04*sin(w*1.21)-.09*ramp(.84,1,h);
   const layer=ramp(-.036,.016,field);
   const diffuse=fb(ux+.092*(1-2*ramp(sx-.21,sx+.21,x)),vy-.132,4,.53);
   const light=sat(.66+(f-diffuse)*3.1-field*1.9-.33*b+.2*bend);
   let edge=sq(sat(1-field*9))*(.21+sat(.88-rad*1.2));
   const mist=.38*ramp(.62,1,h), c=layer*(1-mist);
   const halo=k===6?0:(k===4?1.26:k===0 ? .34:k===5 ? .76:.36)/(1+rad*rad*(k===4?18:12));
   const orb=k===4?1.65*ramp(.035,.032,rad)+.56/(1+rad*rad*470):0;
   const grain=(R()-.5)*5;
   for(let z=0;z<3;z++){
    const sky=z===0?ar:z===1?ag:ab;
    const over=mix(mix(storm[z],cloud[z],light),lit[z],edge);
    let col=mix(sky,over,c);
    col+=halo*(sun[z]-.63*col)*(1-.56*c)+orb*lit[z]+grain;
    d[(j*W+i)*4+z]=col
   }
   d[(j*W+i)*4+3]=255
  }
 }


 // Heightfield, scan converted from the back ridge towards the viewer.
 // Each row has its own depth, silhouettes hide the far faces. Normals and
 // local slope drive snow, warm rock, cloud shadow and atmospheric extinction.
 function land(seed,base,span,rough,palette,bias=0){
  const [shadow,light,haze,frost,ice]=colors(palette);
  const old=new Float32Array(W), prev=new Int32Array(W);prev.fill(Y);
  const rows=max(36,ceil(H*span*1.48)), snow=k===2, pasture=k===1;
  for(let m=0;m<=rows;m++){
   const l=m/rows,z=1.28-.53*l,t=seed*4.2+l*span*4;
   const high=ramp(0,.35,l)*(1-ramp(.34,1,l));
   let left=base;
   for(let i=0;i<W;i++){
    const x=(i-W/2)/H;
    const u=x*z*2.7+seed*3,v=t+.2*x;
    let f=0,amp=.56,a=u,b=v;
    if(pasture)f=.066+.84*fb(a*1.52,b*1.28,5,.399)+.116*sin(8.67*x+seed);
    else for(let j=0;j<7;j++){
     let r=1-abs(n(a,b)*2-1);f+=amp*r*r;
     const o=a*1.86+b*.87;a=b*1.86-a*.87+4.4;b=o+7;amp*=rough
    }
    const ridge=snow ? .38+.59*max(0,1-abs(x+.19)*2.65,.83-abs(x-.17)*2.7,.7-abs(x+.62)*1.84):k===4?min(1,max(0,abs(x-.12)-.21)*2.05):.62+bias*x;
    let alt=max(0,(ridge+f*(pasture ? .83:1.04)-.42)*span*high);
    let y=base-alt;
    let dx=(left-y)*H,dz=(old[i]-y)*rows/span*.72;
    old[i]=left=y;
    let row=max(0,floor(y*H)),end=prev[i];
    prev[i]=row;
    if(row<=end) continue;
    const steep=sqrt(1+dx*dx+dz*dz),diffuse=sat((-.86*dx+.41-.21*dz)/steep);
    const detail=n(710*x+8*l,450*y);
    let exposure=pow(diffuse,.8)*.89+.14*detail;
    const aerial=sat(.075+(.34-.33*l)+.4*(1-sat(alt/span*1.36)));
    let white=0;
    if(snow) white=ramp(.415,.65,alt/span+.18*f+.103*detail-.079*min(3,steep)+.13*diffuse-.02);
    if(pasture)exposure=sat(.086+.6*diffuse+.7*(n(u*3.1,v*3.1)-.5)+.134*detail);
    for(let o=0;o<3;o++){
     let color=mix(shadow[o],light[o],exposure);
     if(white)color=mix(color,mix(ice[o],frost[o],sat(diffuse*1.45+.1)),white);
     color=mix(color,haze[o],aerial);
     for(let q=end;q<=min(Y-1,row);q++)d[(q*W+i)*4+o]=color
    }
   }
  }
 }
 if(k===0){
  const late=view===10;
  land(late?31:24,.672,.25,.5,late?'1b2743 4a5570 c08c80':'384f6a 8295a1 ffd1ac');
  land(late?52:43,.71,.181,.46,late?'0a1730 26334f 5d6d86':'102e4c 425575 8daebe',-.36)
 }else if(k===1){
  const late=view===8;
  land(late?37:13,.59,.255,.46,late?'5b82a0 b4c88c d6e5de':'386688 a2c07b c2e2e4');
  land(late?91:74,.63,.197,.38,late?'2b4834 8c9f4b b6c89c':'194836 7f9b37 a1c785',late?-.12:.12)
 }else if(k===2){
  const [a,b,c,d]=view===7?[29,61,'4a5f7a 93a8bd c3d1dc f6fafd a9bfd4','1c2c44 5b6878 a5b7c6 f4f8fb 8aa3bc']:view===9?[19,46,'2f5a58 8bab9c cfe0cc eef5e8 a6c5b6','0f2f2e 4b6b5c 98bca8 e6f1e2 84aa9b']:[8,17,'34548b 89b7df b6d7f0 fffafe b7dafa','112c54 686c77 86c8e1 fffffb 77aadb'];
  land(a,.57,.266,.48,c);
  land(b,.659,.338,.47,d)
 }else if(k===4){
  land(58,.594,.103,.51,'603f66 985674 ffaa7b');
  land(72,.60,.084,.48,'402c54 62547b ff9972')
 }else if(k===6){
  land(2,.689,.19,.54,'281946 583f63 ff927b');
  land(23,.715,.142,.54,'130f38 282349 a75e74',-.14)
 }
 if(!cv.data)g.putImageData(im,0,0);
 g.save();g.translate(W/2,0);g.scale(H,H);
 if(k===6){
  for(let j=0;j<375;j++){g.globalAlpha=.18+R()*.68;dot(g,'#e1edff',2.24*R()-1.12,.47*R(),.00022+R()**6*.001)}
  g.globalAlpha=1;
  shine(g,sx,sy,.116,.116,'#ffdea661','#fdc6ad00');
  g.beginPath();g.arc(sx,sy,.025,-.53,2.77);g.bezierCurveTo(sx-.012,sy+.013,sx+.012,sy+.015,sx+.0215,sy-.0127);g.fillStyle='#ffedc7';g.fill()
 }
 g.restore();
 return cv
}


// Far travel and reflection. Compute in height units so turning the phone
// changes the composition without squashing the coast or the sun.
function far(g,cv,v,t,A){
 const k=LIKE[v],[sea,sx]=camera[v];
 const dy=k===5?0:.002*sin(1.3*t+k);
 const shift=(t-2.5)*(k===5 ? .035:k===1 ? .021:.008)+(k===2?-.08:k===6 ? .145:k===4 ? .045:0);
 const b=cv.width/cv.height,x=-b/2-shift;
 if(k===5)g.drawImage(cv,x,-.136+.025*t,b*1.15,1.15);
 else g.drawImage(cv,x,dy,b,1);
 if(k===5)return;
 if(dy>0)g.drawImage(cv,0,0,cv.width,1,x,-.004,b,dy+.004);
 const Y=sea+dy;
 if(k===1){box(g,v===8?'#3c5a30':'#456334',-1.2,Y-.006,2.4,.51);return}
 // Wind fragments the reflected panorama. Reflections stretch with incidence.
 const edge=sea-.007;
 const wave=k===4 ? .017:k===2 ? .003:.009;
 const depth=min(185,round(.32*cv.height));
 for(let row=0;row<depth;row++){
  const l=row/depth,q=l*l*.78+.22*l,j=Y-.005+q*(1.027-Y);
  const a=wave*(.26+q)*(sin(10*t+row*2.4)+sin(row*11-6*t));
  const size=(.26+1.6*l)*(1.03-Y)/depth;
  const source=(edge-q*(.93-Y)*1.26+a)*cv.height;
  g.drawImage(cv,0,source,cv.width,max(1,size*cv.height),x+a*1.52,j,b,size+.001)
 }
 const wb=v===10?['#3b506c8c','#0d1c32f2']:v===9?['#63a89270','#0e3a38d4']:v===7?['#8ea5b87a','#3c5068d0']:k===0?['#628ba576','#193e58ee']:k===2?['#0cd8b154','#005179ac']:k===6?['#39375677','#18143bee']:['#ffc07812','#d7506e33','#472851e9'];
 box(g,fade(g,Y,1,...wb),-1.2,Y-.006,2.4,.55);
 const R=rnd(144*k+17);
 if(k===4)shine(g,sx-shift,Y+.12,.188,.32,'#fffadaaf','#ffaf4960','#fd455000');
 for(let i=0;i<720;i++){
  const a=R(),hot=k===4&&i<465;
  const u=hot?sx-shift+(R()+R()+R()-1.5)*(.034+a*.226):R()*2.2-1.1;
  const h=Y+(1-Y)*a, dx=(.0008+.016*R())*(.28+1.2*a);
  const glob=sin(t*(2+3*R())+i),height=(.0006+.0022*a)*R()+.00046;
  if(abs(u)>A/2+.03)continue;
  g.globalAlpha=(.51+.49*glob)*(hot ? .96:.32);
  box(g,hot?'#ffffda':i%4===0?'#142d52':'#fffad3',u+.011*glob*a,h,dx,height)
 }
 g.globalAlpha=1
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
function village(g,x,y,w,k,id){
 const R=rnd(id+410);
 const h=w*(.4+R()*.54),wall=k===6?'#35233e':k===0?'#5d6e7c':'#ecd8b4';
 box(g,wall,x,y-h,w,h);box(g,'#10193772',x+w*.57,y-h,w*.43,h);
 path(g,k===6?'#211630':k===0?'#263651':'#a85337',x-w*.1,y-h,x+.22*w,y-h-w*.28,x+.84*w,y-h-w*.28,x+1.12*w,y-h);
 for(let i=0;i<4;i++)for(let j=0;j<2;j++){
  const xx=x+w*(.05+i*.244),yy=y-h*.83+j*h*.45,lit=R()<(k===6 ? .51:k===0 ? .37:0);
  box(g,lit?'#ffcd76':'#192b49',xx,yy,w*.121,h*.189)
 }
}
// Scenery that only slides by is drawn once, in pieces half a height wide,
// and the pieces are moved. `paint(q,from,to)` draws the world between two
// places; `d` is how far the world has gone.
// One piece a frame is made before it's needed: `spare.left` says whether this
// frame still has time for one.
// `lean`: [how far, from which height], for grass in the wind.
const pieces=new Map(),spare={left:0,turn:0,keep:16},used=[];
function blank(w,h){
 let i=-1;used.forEach((c,j)=>{if(c.width===w&&c.height>=h&&c.height<=h+128&&(i<0||c.height<used[i].height))i=j});
 if(i<0)return board(w,h);
 const c=used.splice(i,1)[0],q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalAlpha=1;q.clearRect(0,0,w,c.height);return c
}
function strip(g,key,d,A,top,high,paint,lean){
 const px=round(min(1500,g.canvas.height*(A<1?.7:1))),W=.5,e=2/px,cw=ceil((W+2*e)*px),ch=ceil(high*px);
 const piece=c=>{
  const id=key+'/'+c+'/'+px;let p=pieces.get(id);
  if(p)pieces.delete(id);
  else{
   if(g.idle&&spare.left--<1)return null;
   p=blank(cw,ceil(ch/64)*64);const q=p.getContext('2d'); // a few sizes, so that boards can be used again
   q.scale(px,px);q.translate(e-c*W,-top);paint(q,c*W-e,(c+1)*W+e);
  }
  p.seen=spare.turn;pieces.set(id,p);return p
 };
 let c=floor((d-A/2-.03)/W);
 if(lean&&!g.idle){g.save();g.transform(1,0,-lean[0],1,lean[0]*lean[1],0)}
 for(;c*W-d<A/2+.03;c++){
  const p=piece(c);if(p&&!g.idle)g.drawImage(p,0,0,cw,ch,c*W-d-e,top,cw/px,ch/px)
 }
 if(lean&&!g.idle)g.restore();
 // The next one along, before it's needed. `piece` does its own counting when idle.
 if(pieces.has(key+'/'+c+'/'+px))piece(c);else if(spare.left>0){if(!g.idle)spare.left--;piece(c)}
 // Nothing scrolls back, so a board that's been out of sight for a moment is free for the next picture. Oldest first.
 for(const [id,p] of pieces){if(p.seen>=spare.turn-spare.keep)break;pieces.delete(id);used.push(p);if(used.length>24)used.shift()}
}
// Goes through the motions of a view that isn't on yet, for its pieces.
const idle=new Proxy({idle:true,canvas:{height:0}},{get:(o,k)=>k in o?o[k]:k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});
function ahead(v,A,height,t=0){
 idle.canvas.height=height;
 if(v!==5&&v!==3)foreshore(idle,v,t,A);
 if(v===1||v===8)meadow(idle,0,A,v===8);
 if(v===4)blooms(idle,0,A);
 if(v===0||v===10)rain(idle,t,A)
}
function foreshore(g,v,t,A){
 const k=LIKE[v];
 const speed=[.026,.061,.034,0,.03,0,.052][k];
 if(!speed)return;
 const q=speed*t;
 // The land never changes, so it's drawn once and moved. What the water does to its reflection is
 // one of four slightly different drifts, and each has its own pictures.
 const wet=k===1?0:4,turn=2*PI/4;
 for(let l=0;l<2;l++){
  const d=q*(1+l*.69), step=.0031+l*.002;
  const sea=camera[k][0];
  const base=k===2 ? .672:k===1 ? .675:sea+.023;
  const top=(x)=>{
   let hill=.28+.64*fb(x*3.1,14.6+17*k+l,5,.51);
   if(k===2||k===4)hill*=ramp(.18,.79,abs(x-(k===4 ? .21:.03)-l*.1));
   if(k===6)hill*=.1+1.6*ramp(.09,.96,abs(x-.39));
   return hill*(k===1 ? .087:k===6 ? .22:k===0 ? .216:k===2 ? .193:.14)
  };
  const c=(v===7?['#4d6175','#34475c']:v===9?['#1e4a46','#11322f']:v===8?['#4a7040','#2a4a30']:v===10?['#1b2a44','#111d33']:k===6?['#34254c','#211937']:k===2?['#176380','#114455']:k===4?['#7c4457','#401f42']:k===0?['#39566d','#233854']:['#467444','#244e34'])[l];
  const end=round((-A/2-.095+d)/step)+ceil((A+.19)/step);
  const across=(from,to,each)=>{for(let p=floor((from-.06)/step);p*step<to+.06;p++){const x=p*step,alt=top(x);if(alt>=.006)each(x,alt,rnd((p*85231+k)*9+l),base+.016*l+.016*sin(x*3+.4*l)*ramp(0,.15,alt))}};
  strip(g,'land'+v+l,d,A,base-.32,.37,(q,a,b)=>across(a,b,(x,alt,R,bottom)=>{
   const y=base-alt+.016*l;
   box(q,c,x,y,step+.001,bottom-y);
   if(k===4||k===1){if(k===4)for(let j=0;j<15;j++)R();dot(q,c,x,y,.005+.009*R(),.005+.012*R())}
  }));
  for(let w=0;w<wet;w++)strip(g,'wet'+v+l+w,d-.01*sin(4*t+(w+.5)*turn),A,base-.02,.25,(q,a,b)=>across(a,b,(x,alt,R,bottom)=>{
   const c2=v===9?'#0f3d3a5e':v===7?'#3c50685e':k===2?'#00517355':k===4?'#5c2d495e':'#170f326a';
   for(let j=0;j<5;j++){
    const a=R(),long=R(),high=R();
    if(floor(17*a%(2*PI)/turn)===w)box(q,j===1?'#ffe2b328':c2,x-.011,bottom+alt*.67*a,.004+long*.03,.001+high*.004)
   }
  }));
  // The trees and houses stand still on it.
  if(k!==4&&k!==1)strip(g,'shore'+v+l,d,A,base-.36,.42,(q,a,b)=>{
   for(let p=floor((a-.06)/step);p*step<b+.06;p++){
    const x=p*step,alt=top(x),y=base-alt+.016*l;
    if(alt<.006)continue;
    const R=rnd((p*85231+k)*9+l);
    for(let j=0;j<15;j++)R();
    if(k===6&&l===1&&R()<.33)for(let m=0;m<9;m++)R();
    box(q,c,x,y,step+.001,alt);
    if((k===0||k===6)&&p%3===0&&R()>.33)village(q,x,y+.017+alt*.54*R(),.011+.028*R(),k,p);
    fir(q,x,y+.004,.008+(.013+l*.008)*R(),c,p)
   }
  });
  // The lit windows, and their light on the water, which drifts one way or the other.
  if(k===6&&l===1)for(let w=0;w<2;w++)strip(g,'lit'+v+w,d-.002*sin(4*t+(w?2.56:-.3)),A,base-.34,.46,(q,a,b)=>across(a,b,(x,alt,R)=>{
   for(let j=0;j<15;j++)R();
   if(R()>=.33)return;
   const u=base-alt+.016+R()*.65*alt;
   if(!w){shine(q,x,u,.018,.012,'#ff93409f','#ff510000');box(q,'#ffcf83',x,u,.005,.0032)}
   for(let m=0;m<8;m++){const fall=.076*R();if(m%2===w)box(q,'#f3974977',x,base+.016+fall,.006,.0016)}
  }));
 }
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


// A turbine's blades with their shadow, drawn once per size and turned.
function rotor(g,i,h){
 const size=max(8,ceil(1.24*h*(g.canvas.height||8))),id='rotor'+i+'/'+size;let p=pieces.get(id);
 if(p){p.seen=spare.turn;pieces.delete(id);pieces.set(id,p);return p}
 p=board(size,size);p.seen=spare.turn;const q=p.getContext('2d'),k=size/1.24;
 q.translate(size/2,size/2);q.scale(k,k);q.shadowColor='#193874eb';q.shadowBlur=(g.canvas.height||8)*.007;
 for(let j=0;j<3;j++){
  path(q,'#5280a8',-.007,0,-.035,-.095,-.027,-.189,0,-.525,.007,-.52,.012,-.11,0,0);
  path(q,'#fffaeb',0,0,-.026,-.095,-.024,-.186,.006,-.519,.021,-.51,.017,-.119,.009,0);
  q.rotate(2*PI/3)
 }
 dot(q,'#fff5d6',0,0,.032);pieces.set(id,p);return p
}
function meadow(g,t,A,poppies=false){
 // A moving pinhole camera looking across a field. Each row has a fixed
 // world-space scatter, not a resampled sequence of dots. Nearest flowers
 // cross the frame much faster than the turbine behind them.
 for(let i=0;i<5;i++){
  const h=[.081,.143,.247,.118,.14][i];
  const x=[-.65,-.33,.185,.58,.91][i]-(t-2)*h*.36;
  const y=.619+.015*sin(i*32);
  g.save();g.translate(x,y);g.scale(h,h);
  path(g,'#e1e2d6',-.024,0,-.01,-1,.012,-1,.024,0);
  path(g,'#6390a5',.006,-1,.012,-1,.024,0,.002,0);
  g.translate(0,-1);g.rotate(i*9.3+t*.74);
  g.drawImage(rotor(g,i,h),-.62,-.62,1.24,1.24);g.restore()
 }
 for(let q=0;q<26;q++){
  const depth=1/(.045+.975*sq(q/25)),speed=.847/depth;
  const off=t*speed,step=(.005+.036/depth);
  const bottom=.627+.45/depth;
  const lift=x=>.046*sin(x*4.2+q*.07)+.024*sin(x*7-q*.29);
  const height=.012+.114/depth;
  const row=(g,a,b,half)=>{
   for(let i=floor(a/step);i<b/step;i++){
    const x=i*step,y=bottom+lift(x);
    const sh=n(i*step*3.1+q*.31,q*.17)+.18*sin(i*step*2.7+.3*q)+.1*(rnd(i*7919+q*31)()-.5);
    const R=rnd(16263*i+q*512);
    const c=poppies?(sh>.41?(q<12?'#8fa548':q<22?'#5c7631':'#2b4422'):'#2f4f30'):sh>.41?(q<12?'#a1af35':q<22?'#718731':'#314b22'):'#335635';
    if(half!==1)box(g,c,x,y,step+.003,.073+.23/depth);
    if(half!==undefined&&(i&1)!==half)continue;
    for(let j=0;j<3;j++){
     const u=x+R()*step,h=height*(.35+.95*R()),l=h*(half===undefined?.137*sin(2.1*q+i+q*.15)-.22:-.22);
     const r=(.001+.014/depth)*(.56+.58*R());
     line(g,R()<.37?(poppies?'#a9c05a':'#bdd34a'):poppies?'#5d7838':'#70843a',r*.31,u,y+.015,u+l*.5,y-h*.51,u+l,y-h);
     if(R()>.22)dot(g,sh<.35?(poppies?'#98182a':'#c79323'):R()<.67?(poppies?'#e5382c':'#ffc519'):poppies?'#ff7d5a':'#fff87d',u+l,y-h,r*1.3,r*.72,-.26);
     if(q>17&&R()<.17)dot(g,poppies?'#ffd3a8':'#fff787',u+l+r*.72,y-h-.81*r,r*.87,r*.49)
    }
   }
  };
  // Each row only shows until the next one begins. Near the track every other tuft leans its own way in the wind.
  const from=bottom-.075-height*1.35,tall=min(.2+height*1.35,1.08-from);
  if(q<13)strip(g,'field'+q+poppies,off,A,from,tall,(g,a,b)=>row(g,a-.06,b+.06));
  else for(let half=0;half<2;half++)strip(g,'grass'+q+half+poppies,off,A,from,half?min(tall,bottom+.1-from):tall,(g,a,b)=>row(g,a-.06,b+.06,half),[.137*sin(3*t+q*.15+half*2.2),bottom])
 }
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
 if(p)pieces.delete(id);
 else if(!g.idle||spare.left-->0){
  p=board(ceil((A+.06)*px),ceil(1.02*px));const q=p.getContext('2d');
  q.scale(px,px);q.translate(A/2+.03,0);beads(q,t,A,false)
 }
 if(!p)return;
 p.seen=spare.turn;pieces.set(id,p);
 if(g.idle)return;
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
function blooms(g,t,A){
 for(let q=0;q<3;q++){
  const dx=t*(.22+.26*q), step=.017+.012*q;
  g.save();g.translate(0,.054*sin(t*.54+q));
  strip(g,'bloom'+q,dx,A,.66,.62,(g,from,to)=>{for(let j=floor((from-.15)/step);j<(to+.15)/step;j++){
   const x=j*step,R=rnd(q*1021+j*17083);
   const v=n(j*step*2.72,q*6.2),y=1.045-.16*v-.056*q*v;
   const r=.021+q*.013;
   dot(g,'#271b35',x,y+.05,r*2,r*2.1);
   for(let a=0;a<8;a++){
    const X=x+(R()-.5)*r*3,Y=y-(R()-.29)*r*2;
    dot(g,R()>.62?'#4a3348':'#2b1d32',X,Y,r*.68,r*.34,R()*3);
    if(R()>.49||v<.48)continue;
    const c=['#ff8570','#e43667','#ad1447','#f89e85'][a%4];
    for(let b=0;b<6;b++)dot(g,c,X+(R()-.5)*r,Y-r*R(),r*.32,r*.22,R()*3);
    dot(g,'#ffcf94',X,Y-r*.48,r*.073)
   }
  }});
  g.restore()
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
function tunnel(g,t,A){
  g.save();g.globalAlpha=ramp(0,.27,t);
  const hot=(.84+3.46-((t*1.95)%3.46))%3.46-1.42;
  const cool=(2.72+3.11-((t*1.52)%3.11))%3.11-1.52;
  box(g,fade(g,0,1,'#0e0e1e','#101227','#161326','#070e1d'),-1.12,0,2.24,1);
  shine(g,cool,.568,.69,.52,'#3565947a','#1a446928','#0d153000');
  shine(g,hot,.342,.88,.37,'#d6703650','#96453524','#72264700');
  shine(g,hot,.341,.495,.046,'#fda75dbf','#ff874535','#ff965c00');
  shine(g,hot,.341,.198,.01,'#fff2bda5','#ffb46b00');
  shine(g,cool,.558,.52,.011,'#a8cded49','#9fb0ee00');
  for(let i=0;i<3;i++){
   const h=.619+.037*i+.005*sin(4*t+i*.71);
   const cable=stops(g.createLinearGradient(-1,0,1,0),['#ffcd7a00','#c6a9bc0c','#ebbc9313','#dfd1ae00']);
   line(g,cable,.0023,-1,h+.047,0,h+.016,1,h-.012)
  }
  for(let i=0;i<4;i++){
   const a=((3.27+i*.81-t*2.52%3.24)%3.24)-1.62;
   const shade=stops(g.createLinearGradient(a-.057,.5,a+.065,.5),['#04061500','#0406156a','#04061500']);
   box(g,shade,a-.06,0,.13,1)
  }
  g.restore()
}
// Warm light sweeps along the welt. A passing glow stays faint on the
// near face of the glass, in front of the silhouette.
function sweep(g,t){
 const l=ramp(.12,.95,t)*(1-ramp(1.77,2.63,t));
 g.save();g.globalCompositeOperation='screen';g.globalAlpha=.78*l;
 shine(g,-.093,.261,.29,.315,'#fb914824','#e5975000');
 shine(g,.137,.762,.288,.075,'#9b789028','#f3915b00');
 g.restore()
}
// Daylight at the far end, as the train comes out: `light` goes from 0 to 1.
function spill(g,light){
 g.save();g.globalAlpha=light;
 shine(g,.75-.65*light,.42,1.6,.93,'#fff1cfa2','#ffaa593e','#e7914300');
 g.globalAlpha=light*light*.824;box(g,'#ffedcc',-1.2,0,2.4,1);g.restore()
}
function glass(g,k,t,A){
 const h=A/2;
 if(k===3||k===0||k===6){
  const reach=min(.087,h*.105);
  const edge=g.createLinearGradient(-h,0,-h+reach,0);
  box(g,stops(edge,['#020410ba','#10172440','#c3bdad21','#130f2300']),-h,0,reach,1);
  box(g,fade(g,.87,1,'#03061200','#0808172c','#fcae7d0f','#080817af'),-h,.87,A,.14);
  if(k===3){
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
 }
 const shade=g.createRadialGradient(0,.456,.082,0,.456,hypot(h,.59));
 shade.addColorStop(0,'#1c112000');shade.addColorStop(.62,'#19152e00');shade.addColorStop(1,k===3?'#000014cd':'#0a142d67');
 box(g,shade,-h-.01,0,A+.02,1)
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
 if(p)pieces.delete(id);
 else{ // it goes by so fast that half the detail will do
  p=board(ceil(2.8*px),ceil(1.05*px));const q=p.getContext('2d');q.scale(px,px);q.translate(1.4,0);
  for(let j=0;j<17;j++)fir(q,(j-8)*.118,1.21,.8+n(18,37*j)*.66-.02*abs(j-8),c,487+j*11);
  box(q,c,-.98,.9,1.96,.15)
 }
 p.seen=spare.turn;pieces.set(id,p);
 g.save();
 g.globalAlpha=ramp(.1,.035,abs(time));box(g,c,-1.3,0,2.6,1);
 g.globalAlpha=1;
 g.drawImage(p,x-1.4,0,p.width/px,p.height/px);
 g.restore()
}

return {camera,LIKE,createPlate,cache,pieces,used,spare,strip,idle,ahead,far,foreshore,watercraft,meadow,birds,rain,wire,blooms,fir,reflection,tunnel,sweep,spill,glass,lastSun,swift,ribbon,tools:{sat,mix,ramp,rnd,n,colors,box,dot,line,path,fade,shine,stops}};
}

// As a worker: asked for [view, height], it answers { view, plate }.
if(typeof document==='undefined'&&typeof importScripts==='function'){
 const art=makeWindowSeat((w,h)=>new OffscreenCanvas(w,h));
 onmessage=({data:[view,height]})=>{const plate=art.createPlate(view,height).transferToImageBitmap();postMessage({view,plate},[plate])};
}
