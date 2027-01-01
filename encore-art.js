// Original Canvas 2D artwork. No page, transport, grain or typography here.
"use strict";
globalThis.EncoreArt = (() => {
  // Three nocturnes. All motion is a function of the song clock.
  function NightVibes(board) {
  'use strict';
  const {sin,cos,abs,min,max,PI,hypot,sqrt,pow,floor,ceil,exp,atan2}=Math,T=2*PI;
  const cl=x=>min(1,max(0,x)),fract=x=>x-floor(x),smooth=x=>(x=cl(x),x*x*(3-2*x)),mix=(x,y,t)=>x+(y-x)*t;
  const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function rect(g,col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function dot(g,col,x,y,r){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,T);g.fill()}
  function ramp(gr,...cs){cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c));return gr}
  function gradient(g,H,...colors){return ramp(g.createLinearGradient(0,0,0,H),...colors)}
  const mists=new Map();
  function haze(g,x,y,w,h,col,op){
   g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha*=op;
   let z=mists.get(col);
   if(!z){z=g.createRadialGradient(0,0,0,0,0,1);z.addColorStop(0,col);z.addColorStop(.51,col+'5a');z.addColorStop(1,col+'00');mists.set(col,z)}
   rect(g,z,-1,-1,2,2);g.restore()
  }
  const flares=new Map();
  function spot(g,x,y,r,col,a=1,sy=1,blur=0){
   if(r<.2||a<=.001||x<-r*2||y<-r*2)return;
   const key=col+'-'+blur;let c=flares.get(key);
   if(!c){
    c=board(144,144);const z=c.getContext('2d'),f=z.createRadialGradient(72,72,0,72,72,72);
    for(const [p,alpha] of blur===2?[[0,1],[.12,.8],[.31,.39],[.57,.14],[1,0]]:blur===1?[[0,.96],[.26,.91],[.41,.84],[.51,.50],[.62,.16],[.73,.062],[1,0]]:[[0,.72],[.27,.69],[.43,.78],[.47,.86],[.49,1],[.515,.26],[.55,.105],[.65,.048],[1,0]]) f.addColorStop(p,col+Math.round(255*alpha).toString(16).padStart(2,'0'));
    rect(z,f,0,0,144,144);
    flares.set(key,c)
   }
   const prev=g.globalAlpha;g.globalAlpha=cl(a)*prev;g.drawImage(c,x-r*2,y-2*r*sy,4*r,4*r*sy);g.globalAlpha=prev
  }
  function vignette(g,W,H,a){
   g.save();g.translate(W*.5,H*.5);g.scale(W*.72,H*.72);g.globalAlpha=a;
   const f=g.createRadialGradient(0,0,.24,0,0,1);f.addColorStop(0,'#00010900');f.addColorStop(.63,'#00010958');f.addColorStop(1,'#000109f8');rect(g,f,-1,-1,2,2);g.restore()
  }
  // HEARTBROKEN • a side window, on the last bus across town
  let pane,glass,night,cast,water,stamp,sky,skyPalette;
  function lens(k){
   const c=board(88,116),g=c.getContext('2d'),r=rng(14+k);
   g.translate(44,61);g.rotate((r()-.5)*.51);
   const p=new Path2D(),a=r()*12,b=r()*9;
   p.moveTo(-2,33);p.bezierCurveTo(-31,34,-35,7,-24,-14-a);p.bezierCurveTo(-15,-32-a,13,-48-b,22,-16-b);p.bezierCurveTo(35,12,23,33,-2,33);
   g.save();g.shadowColor='#020512db';g.shadowBlur=6;g.shadowOffsetY=3;g.fillStyle='#020619aa';g.fill(p);g.restore();
   g.clip(p);
   let f=g.createLinearGradient(0,-39,0,34);
   for(const [y,col] of [[0,'#c7eafa6a'],[.11,'#172436ad'],[.27,'#0d182d48'],[.42,'#01050e45'],[.6,'#010619ed'],[.74,'#76adbc52'],[.89,'#a5e0eea1'],[1,'#101427da']])f.addColorStop(y,col);
   rect(g,f,-44,-60,88,120);g.globalCompositeOperation='screen';
   for(let i=0;i<8;i++)spot(g,r()*51-26,3+r()*17,1+r()*4,i%3?'#a1e4ff':'#fff4d9',.22+r()*.45,1.3,1);
   haze(g,-13,20,19,7,'#ebfbff',.52);haze(g,5,-29,15,4,'#c4f9ff',.49);
   dot(g,'#fefaffc9',9,-26,2.1);dot(g,'#e3f8ff70',-19,9,1.8);
   g.strokeStyle='#e3faff72';g.lineWidth=1.35;g.stroke(p);return c
  }
  function wetPane(W,H){
   if(pane?.width===W&&pane.height===H)return;
   pane=board(W,H);glass=board(W,H);cast=board(W,H);night=board(W,H);water=board(W,H);
   stamp ||= Array.from({length:7},(_,i)=>lens(i));
   const p=pane.getContext('2d'),m=glass.getContext('2d'),r=rng(14735);
   for(let i=0;i<7300;i++){
    const x=r()*W,y=r()*H,big=i<520;
    const sz=big?3.6+pow(r(),4)*14:.5+4*pow(r(),4);
    const a=sz*.93*(.88+.3*r()),b=sz*(.98+r()*.42);
    p.globalAlpha=big ? .66+r()*.32:.22+.56*r();
    p.drawImage(stamp[i%7],x-a,y-1.42*b,2*a,2.64*b);
    if(!big){p.fillStyle='#d5efff88';p.fillRect(x,y,sz*.37,.47);continue}
    m.globalAlpha=.4+r()*.52;m.beginPath();m.ellipse(x,y-1,a*.54,b*.68,-.08,0,T);m.fill();
   }
  }
  function city(g,W,H,t,v){
   const k=v.palette,bright=['#b5ebff','#ffddb6','#c7acff'][k],cold=['#1498e1','#d86523','#7337ff'][k],tail=['#ff2518','#fd1b43','#ff3288'][k],
   dawn=['#1b5684','#80434f','#32297f'][k],r=rng(62),tall=H>W;
   // The lit city sky always starts at integer coordinates in the same full-size
   // sensor. Only its foreground moves. Keep both pools of light in the plate.
   if(!sky||sky.width!==W||sky.height!==H||skyPalette!==k){
    sky=board(W,H);skyPalette=k;
    const bg=sky.getContext('2d',{alpha:false});
    rect(bg,gradient(bg,H,'#031022',dawn,'#11273e','#080d1a','#020713'),0,0,W,H);
    bg.globalCompositeOperation='lighter';
    haze(bg,W*.63,H*.32,W*.55,H*.34,cold,.34);
    haze(bg,W*.04,H*.57,W*.46,H*.3,tail,.38);
   }
   g.drawImage(sky,0,0);
   const horizon=H*(.657+.008*sin(.52*t));
   for(let i=0;i<34;i++){
    const x=fract(r()-t*.012)*(W+300)-150,y=horizon-H*(.07+r()*.72),w=48+124*r();
    g.globalCompositeOperation='source-over';rect(g,'#02091a85',x,y,w,horizon-y);
    g.globalCompositeOperation='lighter';
    let f=r()>.36?bright:'#ffd28d';
    for(let j=0;j<10;j++){let hy=y+14+j*27;if(hy>horizon)break;
     const a=6+14*r();
     if(r()<.59)spot(g,x+w*r(),hy,a,f,.05+r()*.35,.7,1);
    }
    if(i%4===0)spot(g,x+w*.75,y,6,tail,.82,1,1);
   }
   for(let i=0;i<70;i++){
    const near=pow(r(),2),x=fract(r()-(.014+near*.038)*t)*(W+300)-150,c=i%4===0?tail:i%3===0?'#ffca86':i%4===1?bright:cold;
    const radius=(8+near*35)*(tall?1.14:1),y=horizon-25-r()*145;
    spot(g,x,y,radius,c,.18+r()*.5,1,i%4===0?1:0);
    spot(g,x,horizon+65,radius*.98,c,.15,3.8,2);
   }
   // Continuous rows of sodium and brake lights at different optical depths.
   for(let i=0;i<13;i++){
    const x=fract(i*.618-t*(.037+(i%3)*.016))*(W+460)-230;
    const y=horizon+(i%3)*29-34+12*cos(i*24+t*.38),c=i%4===1?bright:tail;
    const rad=17+i%4*11;
    spot(g,x,y,rad*2.9,c,.7,1.17,2);spot(g,x,y,rad,c,.75,1,0);
    spot(g,x+rad*1.9,y+3,rad*.92,c,.9);
    spot(g,x+rad*.6,y+H*.198,rad*.94,c,.4,4.7,2);
    spot(g,x+rad*1.9,y+H*.17,rad*.76,c,.21,5.1,2)
   }
   for(let j=0;j<5;j++){
    const x=fract(j*.2-t*.036+.08)*(W+700)-350;
    const y=H*(.2+.06*sin(j*6.9+t*.21));
    const c=j%3===1?bright:'#ffa653';
    g.globalCompositeOperation='source-over';rect(g,'#030916b0',x-24,y-6,13,horizon-y);
    g.globalCompositeOperation='lighter';
    spot(g,x,y,150,c,.60,1,2);spot(g,x,y,45,c,.80,.96);
    spot(g,x-4,y,31,'#fff6b8',.45,.9,1);
    spot(g,x,y,187,c,.25,.041,2);
   }
   // Moving pools of light caught in the glass.
   const x=(W+880)*fract(.18+t*.07)-440,Y=H*.75;
   spot(g,x,Y,207,bright,.42,.67,2);spot(g,x,Y,57,bright,.86,1);
   spot(g,x+138,Y,61,bright,.85,1);spot(g,x+44,Y,320,bright,.46,.042,2);
   for(let i=0;i<3;i++){
    const x=fract(.25+i/3-t*.112)*(W+840)-420,y=H*(.24+.085*i);
    if(i!==1){
     const c=i?cold:tail;
     for(let j=0;j<4;j++)spot(g,x,y+j*42,52,c,.63,.94,1);
     spot(g,x,y+50,169,c,.45,1.1,2);
    }else{
     g.globalCompositeOperation='source-over';rect(g,'#02030c91',x-91,-10,116,H+20);g.globalCompositeOperation='lighter';
     spot(g,x,y,45,bright,.14,10,2)
    }
   }
   g.globalCompositeOperation='source-over'
  }
  let breath,writing;
  function condensation(g,W,H,t,v){
   const age=fract((t+1.53)/15)*15,side=W>H;

   if(!breath){
    breath=board(800,800);
    writing=[new Path2D('M393 365 C369 259 244 230 237 321 C229 408 317 441 412 538'),
             new Path2D('M382 352 C392 323 439 210 529 237 C596 260 555 364 520 420 Q476 484 410 558')];
   }
   const z=breath.getContext('2d');z.clearRect(0,0,800,800);
   haze(z,400,400,396,372,'#b1d6e8',.38+.045*cos(t*.7));
   haze(z,409,420,297,282,'#c7e9f4',.27+.069*Number(v.chorus));
   const r=rng(182);
   // The paths are traced from the top and disappear independently.
   for(let j=0;j<2;j++){
    const fall=j?1-smooth((age-6.5)/3.2):1-smooth((age-10)/3),fraction=smooth((age-j*1.11)/(j?1.61:1.53));
    if(fall===0||fraction===0)continue;
    const line=writing[j];
    z.save();z.lineCap='round';z.lineJoin='round';z.setLineDash([max(.01,525*fraction),900]);
    function sweep(mode,col,d,x,y,alpha){
     z.save();z.translate(x,y);z.globalCompositeOperation=mode;z.globalAlpha=cl(alpha*fall);z.lineWidth=d;z.strokeStyle=col;z.stroke(line);z.restore()
    }
    if(fraction>0){
     sweep('destination-out','#000',47,0,0,.32);sweep('destination-out','#000',39,0,0,.47);
     sweep('destination-out','#000',31,0,0,.79);
     sweep('source-over','#f0f8ff',1.25,0,18.3,.28);
     for(let h=0;h<26;h++){
      const dx=r()*40-20;
      sweep('destination-out','#000',.35+r()*1.7,dx,r()*21-10,.06+.38*r())
     }
    }
    z.restore()
   }
   g.save();g.translate(side?W*.222:W*.42,side?H*.433:H*.276);g.rotate(-.214);
   const sw=side?884:959;
   g.drawImage(breath,-sw/2,-sw/2,sw,sw);
   if(age>2.71&&age<11.1){
    const y=157+(age-2.71)**2*18.5,x=9-.192*(y-157)+4*sin(.047*y);
    g.globalAlpha=cl((age-2.71)*2)*cl((11.1-age)/2);g.strokeStyle='#d5effe62';g.lineCap='round';g.lineWidth=2.2;
    g.beginPath();g.moveTo(12,154);for(let u=155;u<=y;u+=4)g.lineTo(9-.192*(u-157)+4*sin(.047*u),u);g.stroke();g.drawImage(stamp[3],x-14,y-27,28,54)
   }
   g.restore()
  }
  function sad(g,W,H,t,v){
   wetPane(W,H);
   const n=night.getContext('2d',{alpha:false}),z=cast.getContext('2d'),drops=water.getContext('2d');
   city(n,W,H,t,v);
   // Out of focus behind the screen of water. Blur once, on a half-size sensor.
   z.clearRect(0,0,ceil(W*.558)+2,ceil(H*.38)+2);z.drawImage(n.canvas,0,0,W*.38,H*.38);
   z.drawImage(z.canvas,0,0,W*.38,H*.38,W*.46,0,W*.098,H*.098);
   g.drawImage(cast,W*.46,0,W*.098,H*.098,-11,-11,W+22,H+22);
   g.globalAlpha=.35;g.drawImage(cast,0,0,W*.38,H*.38,-11,-11,W+22,H+22);g.globalAlpha=1;
   rect(g,'#040b1e33',0,0,W,H);
   condensation(g,W,H,t,v);g.drawImage(pane,0,0);
   drops.clearRect(0,0,W,H);drops.drawImage(glass,0,0);
   const r=rng(2374);
   for(let i=0;i<39;i++){
    const rate=.057+r()*.175,p=fract(t*rate+r()),sx=r()*W;
    const rr=3+r()*14,dy=p**1.72+.012*sin(22*p+i),y=(dy*1.32-.09)*H;
    const path=u=>sx+7*sin(13*u+i)+2.5*sin(37*u+i*4)+.97*sin(103*u+i);
    const x=path(dy),a=rr*(.8+.38*p),b=a*(1.16+.86*p+.22*sin(t*7+i));
    g.save();g.lineCap='round';g.lineJoin='round';
    g.beginPath();g.moveTo(x,y);
    const len=.054+p*.23;
    for(let j=1;j<=23;j++){
     const u=dy-j*len/23,X=path(u),Y=(u*1.32-.09)*H;
     g.lineTo(X,Y);
     if(j%4===1){const rad=rr*(1-j/26)*.55;g.drawImage(stamp[j%7],X-rad,Y-rad*1.5,2*rad,3*rad)}
    }
    g.lineWidth=rr*.7;g.strokeStyle='#040a1740';g.stroke();g.lineWidth=rr*.21;g.strokeStyle='#accbda32';g.stroke();g.lineWidth=.85;g.strokeStyle='#dcf9ff4f';g.stroke();
    g.drawImage(stamp[i%7],x-a,y-b*1.42,a*2,b*2.64);
    drops.beginPath();drops.ellipse(x,y-.05*b,.54*a,.67*b,0,0,T);drops.fill();g.restore()
   }
   drops.globalCompositeOperation='source-in';drops.save();drops.translate(W*.99,H*1.04);drops.scale(-1,-1);drops.drawImage(night,-.08*W,-.03*H,W*1.17,H*1.12);drops.restore();drops.globalCompositeOperation='source-over';
   g.globalCompositeOperation='lighter';g.globalAlpha=.64;g.drawImage(water,0,0);
   g.globalAlpha=1;g.globalCompositeOperation='source-over';
   haze(g,W*.05,H*.58,W*.32,H*.6,'#fa3115',.05+v.hit*.13+v.hold*.09+(v.chorus ? .2:0));vignette(g,W,H,.83);
  }

  // DARK • a congregation of rooks in front of a black sun
  let vapour,cityLayers=[],dkey;
  function clouds(){
   if(vapour)return vapour;
   const c=board(768,320),g=c.getContext('2d'),im=g.createImageData(c.width,c.height),r=rng(211),data=im.data;
   const cells=Float32Array.from({length:65536},()=>r());
   // Separable interpolation. Reuse adjacent lattice rows across every scanline
   // in the same cell. The six octaves still accumulate in the original order.
   const w=c.width,h=c.height,field=new Float64Array(w*h),u=new Float64Array(w);
   let prev=new Float64Array(w),next=new Float64Array(w),am=.6;
   for(let f=1;f<=32;f*=2){
    const n=5*f;
    const row=(dst,k)=>{
     for(let i=0;i<w;i++){
      const x=i/w*5*f,a=floor(x),b=(a+1)%n;
      dst[i]=mix(cells[a+k*256],cells[b+k*256],u[i]);
     }
    };
    for(let i=0;i<w;i++)u[i]=smooth(fract(i/w*5*f));
    row(next,0);
    let last=-1;
    for(let j=0;j<h;j++){
     const y=j/h*4*f,k=floor(y),v=smooth(y-k);
     if(k!==last){const swap=prev;prev=next;next=swap;row(next,k+1);last=k}
     for(let i=0;i<w;i++)field[j*w+i]+=mix(prev[i],next[i],v)*am;
    }
    am*=.52;
   }
   for(let j=0;j<h;j++){
    const edge=sin(PI*j/h)**.78;
    for(let i=0;i<w;i++){const idx=j*w+i;data[4*idx+3]=255*smooth((field[idx]-.27)*1.44)*edge}
   }
   g.putImageData(im,0,0);vapour=c;return c
  }
  function steeple(g,x,y,w,h,ink,lamp,r){
   g.save();g.translate(x,y);g.scale(w/100,h/400);
   g.fillStyle=ink;
   const p=new Path2D('M-51 450 L-51 202 L-59 201 L-59 192 L-53 190 L-47 107 L-41 190 L-32 190 L-28 160 L-32 157 L-32 150 L-24 148 L-6 79 L0 22 L6 79 L24 148 L32 150 L32 157 L28 160 L32 190 L41 190 L47 107 L53 190 L59 192 L59 201 L51 202 L51 450Z');
   g.fill(p);g.fillRect(-1.5,0,3,68);g.fillRect(-9,17,18,3);
   for(let a=-1;a<=1;a+=2){
    rect(g,ink,40*a-4,198,8,198);rect(g,ink,46*a-1,86,2,68);
    for(let k=0;k<8;k++){let x=a*(12+k*2.75),y=100+k*9;rect(g,ink,x-1,y,3,6)}
   }
   for(let k=-1;k<=1;k++)if(r()>.3){
    let x=k*18,s=7+r()*40;g.fillStyle=lamp;g.globalAlpha=r()*.74+.13;
    g.beginPath();g.moveTo(x-3,237+s);g.lineTo(x-3,231);g.lineTo(x,221);g.lineTo(x+3,231);g.lineTo(x+3,237+s);g.fill();
   }
   g.globalAlpha=1;
   for(let k=0;k<11;k++)rect(g,ink,-54+k*10,184+r()*8,6,9);
   if(w>75){
    dot(g,lamp,0,308,15);dot(g,ink,0,308,13);
    for(let k=0;k<8;k++)dot(g,lamp,8*cos(k*T/8),308+8*sin(k*T/8),1.9);
    rect(g,ink,-63,330,126,6);rect(g,ink,-64,340,128,3)
   }
   g.restore()
  }
  function skyline(W,H,pal){
   const key=W+'/'+pal;
   if(key===dkey)return;
   dkey=key;cityLayers=[];
   const tall=H>W,r=rng(73);
   for(let l=0;l<=2;l++){
    const c=board(W+340,H),g=c.getContext('2d'),ink=['#180710','#100911','#03050b'][l];
    const lamp=['#ffc16b','#f2d3ff','#affff8'][pal];
    for(let x=-10;x<c.width+50;){
     const f=abs(x/c.width-.5),w=(11+27*r())*(1+l*.69),y=H*(.8+.11*l-.48*f*f-(.04+.03*l)*r());
     rect(g,ink,x,y,w,H-y);
     g.beginPath();g.moveTo(x,y+1);g.lineTo(x+w*.6,y-r()*w*.8);g.lineTo(x+w,y+1);g.fill();
     if(r()<.4)rect(g,ink,x+w*.12,y-r()*46,3,85);
     for(let j=0;j<4;j++)if(r()>.66){g.globalAlpha=.6*r();rect(g,lamp,x+w*r(),y+12+r()*90,1.1+r(),2+r()*4);g.globalAlpha=1}
     x+=w-.7
    }
    for(let side of [-1,1]){
     const count=[14,7,3][l];
     for(let k=0;k<count;k++){
      const u=(k+.5)/count;
      let x=170+W*(.5+side*(l===2 ? .37+u*.17:u*.56));
      const peak=H*(.72+l*.112-u*u*.18-r()*.14);
      steeple(g,x,peak,(18+r()*28)*(1+.82*l),H-peak,ink,lamp,r)
     }
     if(l===2){
      let x=170+W*(.5+side*(tall ? .425:.435)),y=H*(side===1 ? .59:.39);
      steeple(g,x,y,side===1?101:130,H-y,ink,lamp,r);
      steeple(g,x+side*72,y+110,50,H-y-110,ink,lamp,r)
     }
    }
    cityLayers.push(c)
   }
  }
  function raven(g,x,y,w,t,tilt,dir){
   const flap=sin(t),sweep=cos(t),dy=flap*.54;
   g.save();g.translate(x,y);g.rotate(tilt);g.scale(w*dir,w);
   g.beginPath();
   g.moveTo(-.33,.08);g.lineTo(-.22,-.027);
   g.bezierCurveTo(-.39,dy*.66-.14,-.59,dy-.22,-1.03,dy*1.14-.09);
   g.quadraticCurveTo(-.65,dy-.36,-.46,dy*.74-.3);
   g.quadraticCurveTo(-.24,dy*.52-.31,-.02,-.16);g.lineTo(.11,-.18);g.lineTo(.24,-.117);
   g.bezierCurveTo(.47,dy*.87-.47,.65,dy-.3,1.06,dy*1.24-.12);
   g.lineTo(.84,dy*1.12-.091);g.lineTo(.9,dy*1.12-.035);
   g.quadraticCurveTo(.6,dy-.18,.27,-.015);g.lineTo(.068,.056);g.lineTo(-.12,.19+sweep*.03);g.lineTo(-.11,.105);g.closePath();g.fill();g.restore()
  }
  let rays;
  function dark(g,W,H,t,v){
   const k=v.palette,tall=H>W;
   const [top,sky,fire,hot,bright]=[['#100813','#861324','#f03c18','#ffae4d','#fff3b7'],['#0e0511','#52112c','#c13452','#ff6f68','#fcebd8'],['#070e1c','#192d4a','#387294','#60d3cf','#e4ffff']][k];
   const x=W*(tall ? .52:.6)+21*sin(t*.2),y=H*(tall ? .316:.36)+9*sin(t*.26),R=(tall?233:187)*(1+.034*sin(.45*t)+.088*v.chorus+.019*v.hold),pulse=.25*v.hit+.25*v.hold;
   rect(g,gradient(g,H,top,sky,fire,sky,top),0,0,W,H);
   const c=clouds();skyline(W,H,k);
   function fog(y,w,h,speed,opacity,mode='multiply'){
    g.save();g.globalCompositeOperation=mode;g.globalAlpha=opacity;const xp=-fract(speed*t/w)*w;
    for(let q=xp;q<W;q+=w)g.drawImage(c,q,y,w+1,h);g.restore()
   }
   fog(-.23*H,W*1.22,H*.77,28,.76);
   fog(.22*H,W*1.34,H*.76,-13,.86);
   g.save();g.globalCompositeOperation='lighter';
   haze(g,x,y,R*3.1,R*2.7,fire,.86+pulse);
   haze(g,x,y,R*1.46,R*1.46,hot,.81);
   if(!rays){
    const r=rng(532);
    rays=Array.from({length:630},()=>{
     const a=T*r();
     return {a,cs:cos(a),sn:sin(a),p:r()**3,inner:.896+.08*r(),alpha:.06+.22*r(),width:.48+1.4*r()};
    });
   }
   for(let i=0;i<630;i++){
    const {a,cs,sn,p,inner,alpha,width}=rays[i];
    const w=R*(1.042+p*.33+.02*sin(a*22+t)),Y=R*inner,tip=a+.016*sin(i+t);
    g.globalAlpha=alpha;if(i%6<2)g.strokeStyle=i%6===0?bright:hot;
    g.lineWidth=width;g.beginPath();g.moveTo(x+Y*cs,y+Y*sn);g.lineTo(x+w*cos(tip),y+w*sin(tip));g.stroke()
   }
   g.globalAlpha=1;
   for(let i=0;i<6;i++){
    g.lineWidth=[54,21,10,5,3,1.5][i];g.strokeStyle=i>2?bright:hot;
    g.globalAlpha=[.096,.18,.42,.71,.98,1][i];g.beginPath();g.arc(x,y,R+1,0,T);g.stroke()
   }
   g.restore();dot(g,'#0b070f',x,y,R-1);
   const eclipse=g.createRadialGradient(x+R*.3,y-R*.23,0,x+R*.3,y-R*.23,R*1.42);
   eclipse.addColorStop(.15,'#03020b');eclipse.addColorStop(.74,top);eclipse.addColorStop(1,sky);dot(g,eclipse,x,y,R-1);
   // A single bead of daylight travels around the obscured rim.
   const theta=2.1-.12*t;g.globalCompositeOperation='lighter';
   spot(g,x+R*cos(theta),y+R*sin(theta),R*.36,hot,.78,1,2);
   spot(g,x+R*cos(theta),y+R*sin(theta),R*.52,bright,.89,.036,2);
   g.globalCompositeOperation='source-over';
   fog(y-.99*R,W*1.17,H*.78,39,.33);
   for(let i=0;i<3;i++){
    g.globalAlpha=[.52,.8,1][i];g.drawImage(cityLayers[i],-170-(10+25*i)*sin(.12*t),0);g.globalAlpha=1;
    if(i<2){haze(g,x,H*(.84+.07*i),W*.85,H*.17,fire,.48);fog(H*(.61+.102*i),W*.92,H*.46,22+i*12,.54)}
   }
   g.fillStyle='#070712';const r=rng(970);
   for(let i=0;i<119;i++){
    const d=r(),u=6.28*r()+.24*t*(.57+d*.66),span=(.52+d*1.57)*(1+.24*v.chorus),a=X=>X*R*span;
    const X=x+a(cos(u))*(tall?1:1.55)+r()*60,Y=y+a(.46*sin(u)-.32*cos(u))+(r()-.53)*R*.95+10*sin(3*t+i);
    raven(g,X,Y,2.1+11*d**3,t*(4+2*d)+i,sin(u*2+i)*.37-.15,i%2?1:-1)
   }
   for(let j=0;j<5;j++){
    const p=fract(t/(6.2+j)+j*.237),z=smooth(p);
    raven(g,W*1.2-z*W*1.42,H*(.69-p*.37+.15*sin(j*113+p*4)),10+pow((j+1)/5,3)*57,4.7*t+j,cos(p*T)*.36+.19,1)
   }
   g.globalCompositeOperation='lighter';
   for(let i=0;i<127;i++){
    const z=r()**2,xx=W*fract(r()+t*.006*(z+.5)),yy=H*(1-fract(r()+t*.039*(z+.44)));
    g.globalAlpha=r()*.87;rect(g,i%2?hot:bright,xx+sin(i+t)*7,yy,.6+z*2,.85+z*3)
   }
   g.globalAlpha=1;g.globalCompositeOperation='source-over';vignette(g,W,H,.78)
  }
  // SULTRY • ruby, gold and moving silk
  const satinSets=[
   ['#0c020a','#310313','#7d031f','#df1335','#ff8465','#ffdd96','#ff3c33'],
   ['#100207','#4f0e03','#983111','#ed6125','#ffc17e','#fff4ba','#ff902a'],
   ['#050318','#150739','#39106b','#87288a','#f483c6','#ffe2d0','#fa50ad']];
  // Keep the jitter from the seeded weave. No per-frame parsing or rounding of
  // the palette endpoints and no quantisation of the animated colour ramp.
  let weave,bytes,ramps;
  function makeWeave(){
   const r=rng(495);
   bytes=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));
   ramps=satinSets.map(set=>set.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))));
   weave=Array.from({length:13},()=>{
    const spread=225+135*r(),phase=r()*4;
    const threads=Array.from({length:78},(_,j)=>{
     const f=j/77;
     return {f,m:sin(PI*f),alpha:smooth(7*(1-f))*smooth(f*3.2),jitter:.026*r()};
    });
    return {spread,phase,threads}
   })
  }
  function velvet(g,W,H,t,v,cols){
   const [black,shadow,half,mid,edge]=cols;
   rect(g,black,0,0,W,H);
   if(!weave)makeWeave();
   const a=.43+.075*cos(.24*t),ramp=ramps[v.palette];
   const halfW=W*.5+12,halfH=H*.5+12,ca=cos(a),sa=sin(a);
   g.save();g.translate(W*.5,H*.5);g.rotate(a);
   // Each fold has its own direction, trough and shifting grazing highlight.
   for(let i=0;i<13;i++){
    const fold=weave[i],center=(i-6)*158,lean=sin(t*.423+i*1.4)*65,spread=fold.spread+32*cos(t*.27+i*1.23),
          base=center+72*sin(i+t*.31),phi=fold.phase+t*.31,w=sin(phi),b=80*sin(phi*.9);
    const cp=cos(phi),sp=sin(phi*.86+i),x=base+88*w,dx=base+lean*2,dy=base+b+65*cp;
    const glint=(.62+.23*w+.09*v.hold+.06*v.hit),shine=.52+.19*sin(phi+.14*t);
    g.lineWidth=spread/77*2.15;
    for(let j=0;j<=77;j++){
     const {f,m,alpha,jitter}=fold.threads[j];
     if(!alpha)continue;
     const u=f*spread,X=x+u,D=dx+u*.88,E=dy+u*1.33,A=X+90*m*sp,B=E-84*m*cp;
     const C=D+130+u*.44,F=D+u*.43;
     // Every point lies in the convex hull of these six control points.
     if(min(X,A,C,E,B-120,F)>halfW*ca+halfH*sa||max(X,A,C,E,B-120,F)<-halfW*ca-halfH*sa)continue;
     const p=new Path2D();p.moveTo(X,-1360);p.bezierCurveTo(A,-660,C,30,E,400);p.quadraticCurveTo(B-120,750,F,1350);
     let bright=exp(-(((f-shine)/.115)**2)),fine=exp(-(((f-shine+.022)/.036)**2)),fall=exp(-(((f-shine-.14)/.28)**2));
     const L=cl((.34*m+.19*fall+.33*bright+.21*fine)*glint+jitter);
     const idx=L*4,n=min(3,floor(idx)),u1=idx-n;
     g.strokeStyle=blendNight(ramp[n],ramp[n+1],u1);g.globalAlpha=alpha;
     g.stroke(p);
    }
   }
   g.globalAlpha=1;
   g.restore();g.globalCompositeOperation='multiply';
   haze(g,W*.15,H*.52,W*.77,H*.66,black,.79);
   haze(g,W*.72,-9,W*.58,H*.43,black,.72);
   g.globalCompositeOperation='source-over'
  }
  function blendNight(a,b,u){return '#'+bytes[Math.round(mix(a[0],b[0],u))]+bytes[Math.round(mix(a[1],b[1],u))]+bytes[Math.round(mix(a[2],b[2],u))]}
  function twinkle(g,x,y,r,a){
   if(a<.03)return;
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=cl(a);
   spot(g,x,y,r*.92,'#ffb467',.58,1,2);
   g.translate(x,y);g.rotate(-.25);g.fillStyle='#fffae4';
   for(let i=0;i<4;i++){g.rotate(PI/2);g.beginPath();g.moveTo(-2,0);g.lineTo(0,-r*(i%2 ? .56:1));g.lineTo(2,0);g.fill()}
   dot(g,'#ffffff',0,0,2.1);g.restore()
  }
  let shell;
  function pearl(g,x,y,r){
   if(!shell){
    shell=board(100,100);const z=shell.getContext('2d'),f=z.createRadialGradient(36,33,1,50,50,46);
    [ [0,'#fffbea'],[.16,'#fff1c9'],[.38,'#f1caa4'],[.67,'#a85e47'],[.8,'#5d2527'],[.87,'#833c2d'],[.96,'#ffca88'],[1,'#461519'] ].forEach(([a,col])=>f.addColorStop(a,col));
    dot(z,f,50,50,46);dot(z,'#ffffff',31,28,8);dot(z,'#fff9de',43,22,3);
    z.beginPath();z.arc(49,50,33,.2,1.96);z.lineWidth=2;z.strokeStyle='#ffdcc6b5';z.stroke()
   }
   g.drawImage(shell,x-r,y-r,2*r,2*r)
  }
  const links=new Map();
  function chain(g,t,X,Y,X2,Y2,S,R,beads,seed,W,H){
   const len=hypot(X-X2,Y-Y2)+abs(S)*1.24;
   const num=ceil(len/(R*(beads?1.9:1))),r=rng(seed);
   g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo((X+X2)/2,(Y+Y2)*.5+S*2,X2,Y2);
   g.lineWidth=R*.32;g.strokeStyle='#f8b05f';g.stroke();const gl=[];
   const margin=R*1.5+8;
   let shapes;
   if(!beads){
    if(!links.has(R))links.set(R,[.24,.66].map(s=>{const p=new Path2D();p.ellipse(0,0,R*1.05,R*s,0,0,T);return p}));
    shapes=links.get(R);
   }
   for(let i=0;i<=num;i++){
    const p=i/num,x=mix(X,X2,p),y=mix(Y,Y2,p)+4*S*p*(1-p);
    // Glints travel beyond the chain, so only cull the links themselves.
    if(x>=-margin&&x<=W+margin&&y>=-margin&&y<=H+margin){
     if(beads)pearl(g,x,y,R);
     else{
      const bias=sin(i*1.719+t*1.9+seed);
      g.save();g.translate(x,y);g.rotate(atan2(Y2-Y+4*S*(1-2*p),X2-X));
      g.strokeStyle=bias>.62?'#fffbd9':bias<-.1?'#8f4819':'#e2a04b';g.lineWidth=R*.48;
      g.stroke(shapes[i%2]);
      rect(g,'#ffe9b2',-R*.71,-R*.56,R*.73,R*.26);g.restore()
     }
    }
    const phase=r()*T;
    if(r()>.88){
     const q=sin(phase+t*.89)**10;
     if(q>.32)gl.push([x-R*.3,y-R*.4,2.7*R*q,q*.84])
    }
   }
   for(const v of gl)twinkle(g,...v)
  }
  function jewel(g,x,y,size,t,v,cols){
   const sway=.29*sin(t*1.23)+.045*sin(t*1.7),scale=size/236;
   g.save();g.translate(x,y);g.rotate(sway*.58);g.scale(scale*(1-.28*sin(.86*t)**2),scale);
   const outline=new Path2D('M0 10 C-20 65 -90 119 -90 172 C-90 222 -51 261 0 261 C51 261 90 222 90 172 C90 119 20 65 0 10Z');
   const gold=ramp(g.createLinearGradient(-94,42,99,228),'#783514','#ffec93','#fffced','#b55d19','#6a250b','#fff5aa','#c4782e','#fff2c4','#61251b');
   g.strokeStyle='#180612';g.lineWidth=21;g.stroke(outline);g.strokeStyle=gold;g.lineWidth=15;g.stroke(outline);
   g.lineWidth=6;g.strokeStyle='#43141a';g.stroke(outline);g.fillStyle=cols[2];g.fill(outline);
   g.save();g.clip(outline);
   const points=[[0,10],[34,71],[62,102],[83,138],[93,177],[85,209],[60,242],[27,265],[-22,265],[-61,242],[-86,211],[-94,177],[-83,136],[-64,100],[-33,71]];
   const center=[16*sin(.92*t),170],len=points.length,r=rng(13);
   function facet(A,B,C,k){
    const u=.5+.5*sin(t*(.67+r()*.4)+k*4.235+r()*2),ell=u**3;
    const col=ell>.95?cols[5]:ell>.55?cols[4]:ell>.32?cols[6]:ell>.19?cols[3]:ell>.1?cols[2]:cols[1];
    const grad=ramp(g.createLinearGradient(A[0],A[1],C[0],C[1]),col,ell<.14?cols[0]:r()>.5?cols[3]:cols[2]);
    g.beginPath();g.moveTo(...A);g.lineTo(...B);g.lineTo(...C);g.closePath();g.fillStyle=grad;g.fill();g.strokeStyle=grad;g.lineWidth=1;g.stroke();
    if(ell>.68){g.strokeStyle='#fffab473';g.lineWidth=.85;g.stroke()}
   }
   const ring=(p,k)=>[mix(center[0],p[0],k),mix(center[1],p[1],k)];
   for(let i=0;i<len;i++){
    const A=points[i],B=points[(i+1)%len],C=ring(A,i%2 ? .66:.43),D=ring(B,((i+1)%len)%2 ? .66:.43);
    facet(A,B,C,i);facet(C,B,D,17+i);facet(C,D,center,31+i)
   }
   g.globalCompositeOperation='screen';haze(g,0,219,90,88,cols[6],.77+.2*v.hold);
   g.globalAlpha=.22;g.fillStyle='#fffaca';g.beginPath();g.moveTo(-81,145);g.lineTo(28,78);g.lineTo(31,83);g.lineTo(-91,169);g.fill();g.restore();
   for(let i=0;i<len;i++){const p=points[i];pearl(g,p[0],p[1],i%4?4.5:7)}
   g.beginPath();g.ellipse(0,3,11,21,0,0,T);g.strokeStyle=gold;g.lineWidth=6;g.stroke();
   twinkle(g,-83,136,35+31*v.hit,.4+.5*sin(t*2.25));twinkle(g,60,243,40+58*v.hold,.52+.45*cos(t*2.04));g.restore()
  }
  function sultry(g,W,H,t,v){
   const cols=satinSets[v.palette],tall=H>W;
   velvet(g,W,H,t,v,cols);
   const swing=sin(t*1.23+.6),x=W*(tall ? .72:.799)+swing*51,y=H*(tall ? .183:.301)+11*cos(t*2.46+1.2)-v.hold*9;
   haze(g,x,y+100,405,460,cols[6],.23+(v.chorus ? .19:0));
   chain(g,t,-60,-88,W+112,-313,H*.34+24*sin(.57*t),5.5,false,65,W,H);
   chain(g,t,x,y,W*1.15,-198,H*.047,7.8,false,67,W,H);
   chain(g,t,x,y,W*.37,-193,H*.052,8,false,16,W,H);
   jewel(g,x,y,tall?295:258,t,v,cols);
   chain(g,t,-110,H*.52+27*sin(.72*t),W*1.12,H*.99,247+46*sin(t*.71),6.2,false,12,W,H);
   chain(g,t,-80,H*.65,W*1.17,H*.78,255+28*cos(t*.62),17,true,88,W,H);
   if(v.chorus)chain(g,t,W*.54,-125,W+178,.26*H,132+16*sin(t),12,true,43,W,H);
   vignette(g,W,H,.59)
  }
  return {sad,dark,sultry}
  }


  function PopVibes(board) {
  'use strict';
  const {sin,cos,PI,max,min,abs,sqrt,floor,round,pow,exp,hypot}=Math, TAU=PI*2;
  let seed=397;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const cache=new Map(),rand=Array.from({length:500},()=>Array.from({length:8},rnd));
  function plate(key,w,h,paint){if(!cache.has(key)){let cv=board(w,h);paint(cv.getContext('2d'));cache.set(key,cv)}return cache.get(key)}
  function grad(gr,stops){for(let j=0;j<stops.length;j++){let v=stops[j];Array.isArray(v)?gr.addColorStop(v[0],v[1]):gr.addColorStop(j/(stops.length-1),v)}return gr}
  const lin=(g,x,y,X,Y,...stops)=>grad(g.createLinearGradient(x,y,X,Y),stops);
  const rad=(g,x,y,r,...stops)=>grad(g.createRadialGradient(x,y,0,x,y,r),stops);
  function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function oval(g,c,x,y,a,b=a,rot=0){g.beginPath();g.ellipse(x,y,a,b,rot,0,TAU);g.fillStyle=c;g.fill()}
  // Leaves and twinkles repeat unchanged. Keep their outlines instead of reparsing SVG every frame.
  const outlines=new Map();
  function shape(g,p,c,s,w=1){
    if(typeof p==='string'){
      const id=p;
      p=outlines.get(id);
      if(!p){
        p=new Path2D(id);
        if(outlines.size<64)outlines.set(id,p)
      }
    }
    if(c){g.fillStyle=c;g.fill(p)}if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}return p}
  function halo(g,x,y,w,h,c){const f=plate('glow'+c,192,192,b=>rect(b,rad(b,96,96,96,c,[.22,c+'ae'],[.56,c+'40'],[1,c+'00']),0,0,192,192));g.drawImage(f,x-w,y-h,w*2,h*2)}
  function cross(g,x,y,r,turn,c='#ffdcc1',a=1){
   const art=plate('glint'+c,320,320,b=>{
     b.translate(160,160);
     rect(b,rad(b,0,0,150,c,[.09,c+'a0'],[.22,c+'38'],[.6,c+'09'],[1,c+'00']),-160,-160,320,320);
     for(let j=0;j<4;j++){
      shape(b,'M0 -7 Q14 -2 158 0 Q14 2 0 7Z',lin(b,0,0,158,0,'#ffffff','#fffef2ce',c+'00'));
      b.rotate(PI/2)
     }
     oval(b,'#fff',0,0,7);
   });
   g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(turn);g.drawImage(art,-r,-r,r*2,r*2);g.restore()
  }
  const clubs=[
   ['#140624','#480e63','#882fff','#ff259e','#ffc65d','#fdaffd'],
   ['#1b0515','#631334','#ff4e36','#ff0088','#ffcb59','#ffeeaf'],
   ['#040d2a','#0d2f68','#2060ff','#9a57fa','#66ffe5','#bdfcff']
  ];
  const rows=25,tiles=[];
  for(let i=0;i<rows;i++){
   const phi=PI*((i+.5)/rows-.5),n=round(cos(phi)*rows*2);
   let row={y:sin(phi),r:cos(phi),u:sin(phi-PI*.478/rows),b:sin(phi+PI*.478/rows),ru:cos(phi-PI*.478/rows),rb:cos(phi+PI*.478/rows),n,cols:[]};
   for(let j=0;j<n;j++){
    const theta=TAU*(j+.5)/n;
    row.cols.push({S:sin(theta),C:cos(theta),l:sin(theta-PI*.96/n),m:cos(theta-PI*.96/n),r:sin(theta+PI*.96/n),q:cos(theta+PI*.96/n),k:rnd(),f:rnd()})
   }
   tiles.push(row)
  }
  function color(c){let x=parseInt(c.slice(1),16);return [x>>16,(x>>8)&255,x&255]}
  const lights=clubs.map(p=>p.map(color));
  function mirrored(g,t,X,Y,R,p,v,W){
   const chorus=v.chorus?sin(v.phase*PI)**2:0;
   const cols=lights[v.palette],spin=t*(.26)+.08*sin(.9*t)+chorus*.37,s=sin(spin),c=cos(spin),tilt=-.235+.035*cos(t*.64)-chorus*.23,stars=[];
   g.save();g.translate(X,Y);g.rotate(tilt);g.scale(R,R);
   oval(g,rad(g,-.16,-.16,1.3,'#070310','#0b031d',p[1],p[5]),0,0,1.001);
   const flash=(v.chorus ? .2:0)+v.hit*.65;
   // Mirror tiles on the far side of the crop cast no pixels. Keep their glints,
   // which can still reach into frame. Allow for mitres, antialiasing and the tilt.
   const ct=cos(tilt),st=sin(tilt),guard=.04*R+3,beamX=.11*sin(t);
   g.lineWidth=.0029;
   const ax=.39+.15*sin(.7*t)-.54*chorus,ay=-.40+.12*sin(.39*t)+.18*chorus;
   const spec=(x,y,k)=>max(0,1-(x*x+y*y)*k);
   for(const row of tiles){
    const {y,r,u,b,ru,rb}=row;
    for(const d of row.cols){
     const z=d.C*c-d.S*s;if(z<-.001)continue;
     const x=(d.S*c+d.C*s)*r,l=d.l*c+d.m*s,j=d.r*c+d.q*s;
     const lx=ru*l,rx=ru*j,bx=rb*j,bl=rb*l;
     const px=x+(d.k-.5)*.043,py=y+(d.f-.5)*.057;
     const cold=spec(px+.56,py-.42,4.7),warm=spec(px-ax,py-ay,6.1),pink=spec(px+.53,py+.42,5.1),lav=spec(px-.43,py-.64,9.5);
     const rim=pow(1-z*r,3);
     const horiz=py-.12*sin(px*5+t*.34)-.15*cos(px*1.6);
     const slat=min(1,max(0,2-abs(horiz)*33,1.3-abs(horiz-.116)*36));
     const beam=min(1,max(0,1.55-abs(px-py*.64-.53-beamX)*22,1.5-abs(px-py*.64+.54)*28));
     let k=2,hot=max(warm,cold,pink,lav);
     if(warm===hot&&hot>0)k=4;else if(cold===hot&&hot>0)k=2;else if(pink===hot&&hot>0)k=3;else if(lav===hot&&hot>0)k=5;
     else k=slat?4:(beam?5:px*py>0?3:2);
     const lit=cols[k],f=d.f*.7+d.k*.3;
     const a=(.043+f*f*.35+hot*(.27+f*1.24)+slat*.78+beam*.69+rim*.52)*(1+flash*.16);
     const bling=pow(hot,12)*(.47+f*1.04)+rim*.38+max(0,f-.85)*1.3+max(slat,beam)*f*f*f*.86;
     if(bling>.29||d.k>.92)stars.push([x,y,bling,d.k,d.f,k]);
     if(X+R*(ct*min(lx,rx,bx,bl)-st*u)>W+guard || Y+R*(st*min(lx,rx,bx,bl)+ct*b)<-guard)continue;
     const shine=round(bling*255);
     g.beginPath();g.moveTo(lx,u);g.lineTo(rx,u);g.lineTo(bx,b);g.lineTo(bl,b);g.closePath();
     g.fillStyle='rgb('+min(255,round(lit[0]*a)+shine+5)+','+min(255,round(lit[1]*a)+shine+2)+','+min(255,round(lit[2]*a)+shine+8)+')';g.fill();
     g.beginPath();g.moveTo(bl,b);g.lineTo(lx,u);g.lineTo(rx,u);g.strokeStyle=a>.62?'#fff5fbca':'#f1e2ff54';g.stroke();
    }
   }
   g.globalCompositeOperation='lighter';
   for(const [x,y,j,k,f,i] of stars){
    const tw=pow(.5+.5*cos(t*3.1+k*50+f*12),4),rr=.035+(.085+min(j,.99)*.38)*tw*(1+flash*.4);
    if(rr>.08)cross(g,x,y,rr,.01+i*.04,p[i],.67+tw*.32)
   }
   g.globalAlpha=.38+flash*.2;halo(g,ax,ay,.54,.48,p[4]);halo(g,-.58,-.45,.54,.56,p[3]);
   g.globalAlpha=.81;cross(g,ax,ay,.72+flash*.24,.03,p[4]);cross(g,-.59,.48,.39+flash*.24,.04,p[5]);g.restore()
  }
  function party(g,W,H,t,v){
   const p=clubs[v.palette],portrait=W<H,flash=v.hit*.56+(v.chorus ? .22:0)+v.energy*.16;
   const show=v.chorus?sin(v.phase*PI)**2:0;
   const x=W*(portrait ? .69:.831)+22*sin(t*.4)-22*show,y=H*(portrait ? .124:.217)+11*sin(t*.54)+17*show,R=(portrait?344:410)*(1+v.hold*.045+.016*flash+.048*show);
   const bg=plate('room'+W+v.palette,W,H,b=>{
    rect(b,lin(b,0,0,W,H,p[1],p[0],p[0],'#070311'),0,0,W,H);
    b.globalCompositeOperation='lighter';
    b.globalAlpha=.47;halo(b,W*.94,H*.17,640,630,p[3]);halo(b,0,H*.82,650,510,p[2]);
    b.globalAlpha=.35;halo(b,0,H*.2,540,340,p[3]);halo(b,W*.9,H,570,410,p[2]);
    for(let i=0;i<98;i++){
     let [a,e,r,c,d]=rand[i];
     b.globalAlpha=.02+.17*d*d;
     rect(b,lin(b,0,0,0,H,p[d>.4?3:2]+'00',p[d>.4?3:2],p[3]+'00'),W*(a>.5?1-.3*e:.3*e),0,r*7+.5,H)
    }
   });
   g.drawImage(bg,0,0);g.save();g.globalCompositeOperation='lighter';
   const n=hypot(W,H)*1.1,beam=v.chorus&&lin(g,0,0,0,H,p[4],[.65,p[4]+'50'],[1,p[4]+'00']);
   const lamp=(sx,sy,rot,col,w,intensity)=>{
    g.save();g.translate(sx,sy);g.rotate(rot);g.globalAlpha=intensity;
    let rays=plate('beam'+col,400,400,b=>{
     const ray=lin(b,0,0,0,400,col,[.32,col+'8f'],[1,col+'00']);
     for(let i=0;i<2;i++){
      b.save();b.translate(200,0);b.scale(i===1?-1:1,1);
      for(let j=0;j<28;j++){
       let f=j/28;b.globalAlpha=.037;
       b.beginPath();b.moveTo(0,0);b.lineTo(198*(.04+f*f),400);b.lineTo(-1,400);
       b.fillStyle=ray;b.fill()
      }b.restore()
     }
    });
    g.drawImage(rays,-w,0,w*2,n);g.restore()
   };
   const lowX=W*.04,lowY=H*.81;
   for(let j=0;j<6;j++){
    const angle0=2.75+j*.35+.37*sin(t*.59+j*.6);
    lamp(lowX,lowY,angle0,p[j%2===0?2:3],130+j*32,.49+.14*flash);
    lamp(x,y,1.32+j*.31+.23*sin(t*.54+j*.6),p[2+j%3],135+j*39,.32+.18*flash)
   }
   // Two banks of choreographed spots open like a fan. The amber highlight
   // on the mirrored surface travels from the downstage bank to its opposite.
   if(v.chorus){
    for(let bank=0;bank<2;bank++){
     const X=bank ? .955*W:.04*W,Y=.808*H;
     for(let j=0;j<7;j++){
      const rot=PI+(bank?-1:1)*(.081+j*(.08+.088*show)+.14*sin(t*1.83+bank));
      lamp(X,Y,rot,p[j%2?4:5],58+11*(j%3),(.64+.32*flash)*(.18+.82*show));
      g.save();g.translate(X,Y);g.rotate(rot);g.globalAlpha=.44*show;
      g.beginPath();g.moveTo(0,0);g.lineTo(-8,H);g.lineTo(9,H);g.fillStyle=beam;g.fill();g.restore()
     }
    }
   }
   for(let i=0;i<490;i++){
    const [a,b,c,d,e,f,h]=rand[i];
    const px=((a+t*.035*(.61+e))%1)*W;
    const py=H*(b+.047*sin(t*.57+a*6.28));
    const q=(.8+flash*.45)*(.15+.81*pow(.5+.5*sin(t*(1.71+f)+a*47+b*29),3))*min(1,.1+pow(abs(px/W-.5)*2,2.4)+pow(abs(py/H-.5)*2,3));
    const col=p[2+floor(4*c)],r=1.5+d*d*11;
    if(i<220){
     g.save();g.translate(px,py);g.rotate(.53*e+px/W*.88-.7);
     g.globalAlpha=.5*q;halo(g,0,0,r*2.7,r*2.3,col);
     g.globalAlpha=.88*q;rect(g,col,-r*.82,-r*.54,r*1.64,r*1.08);g.restore()
    } else {
     g.globalAlpha=q;oval(g,col,px,py,r*.24);
     if(q>.17)cross(g,px,py,8+r*3.2,.17,col)
    }
   }
   // The projected flecks flatten towards the vanishing line.
   for(let i=0;i<290;i++){
    const [a,b,c,d,e,f]=rand[i],z=b*b;
    const px=W*(((a+.085*t)%1)-.5)*(1+.64*z)+W*.5,py=H*(.78+.23*z);
    const col=p[c<show*.7?4:2+floor(c*4)],r=3+z*(7+28*e);
    if(px+r*2 < -3 || px-r*2 > W+3 || py-r*.46 > H+3)continue;
    g.globalAlpha=(.15+.68*z)*(.38+.55*cos(t*1.81+d*27)**2)*(1+flash*.16);
    halo(g,px,py,r*2,r*.46,col);rect(g,col,px-r,py-r*.08,2*r,r*.16)
   }
   for(const [sx,sy,k,sz] of [[lowX,lowY,3,200],[W*.947,H*.793,2,120],[W*.121,H*.092,4,91],[W*.021,H*.29,2,64]]){
     g.globalAlpha=.76;halo(g,sx,sy,sz*1.51,sz*1.14,p[k]);halo(g,sx,sy,sz*2.5,sz*.092,p[k]);
     g.globalAlpha=1;cross(g,sx,sy,sz*(1.2+flash*.49),-.21,p[k])
   }
   g.globalAlpha=.58+.24*flash;halo(g,x,y,R*1.46,R*1.46,p[3]);g.restore();
   mirrored(g,t,x,y,R,p,v,W);
  }

  const sweets=[
   ['#ffd0d9','#ff819f','#ff3979','#c0094e','#ff0038','#55011c','#800022','#ff7859','#fff1d2','#174d3e','#87d98d','#fff8e6'],
   ['#ffddd0','#ff906d','#ff4e3b','#b51132','#ff210b','#670020','#a30213','#ff9943','#fff1bb','#194736','#bad965','#fff8db'],
   ['#facedf','#fa85d9','#ea33ab','#8c1967','#fb0755','#3a0034','#6f0050','#ff718a','#fff3ec','#23346e','#7ae4dc','#fff6fc']
  ];
  function stipple(g,w,h,step,c,falloff){
   g.beginPath();
   for(let row=0;row*step<h;row++){
    let y=row*step;
    for(let x=(row%2)*step*.5;x<w;x+=step){
     let r=falloff(x,y)*step*.48;
     if(r<.28)continue;
     g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)
    }
   }
   g.fillStyle=c;g.fill()
  }
  function berry(p,side){
   return plate('berry'+p[0]+side,720,720,b=>{
    b.translate(360,360);b.scale(3.2,3.2);
    const ruby='M -5 -83 C 23 -89 36 -104 65 -89 C 103 -70 109 -18 94 27 C 82 66 44 99 10 101 C -30 105 -75 81 -93 32 C -108 -7 -99 -69 -68 -85 C -43 -99 -30 -87 -5 -83Z';
    let path=shape(b,ruby,rad(b,-29,-51,165,p[7],[.23,p[4]],[.44,p[4]],[.65,p[6]],[.825,p[5]],[.90,p[6]],[1,p[2]]),p[5],1.6);
    b.save();b.clip(path);
    // A soft translucent core behind a glossy, dark skin.
    rect(b,rad(b,-33,12,105,p[7]+'bd',[.46,p[4]+'b0'],[.76,p[6]+'22'],[1,p[5]+'00']),-110,-105,220,220);
    b.save();b.translate(1,23);b.rotate(.13);b.scale(1,.8);
    rect(b,rad(b,-6,-2,119,p[4]+'00',[.55,p[5]+'00'],[.77,p[5]+'9d'],[.96,p[3]+'2f'],[1,p[5]+'00']),-112,-144,224,288);b.restore();
    b.save();b.translate(-2,-66);b.rotate(-.08);b.scale(1,.39);
    rect(b,rad(b,4,0,67,p[5],[.25,p[5]+'ea'],[.48,p[6]+'92'],[.75,p[4]+'16'],[1,p[6]+'00']),-82,-90,164,188);b.restore();
    shape(b,'M-41 -67 Q -17 -63 -7 -70 Q 21 -83 48 -66 Q 19 -76 3 -63 Q-10 -58 -41 -67Z',p[5]+'ab');
    shape(b,'M-47 -67 Q-12 -54 7 -65 Q15 -69 27 -67 Q16 -67 7 -63 Q-11 -52 -47 -67Z',p[7]+'dd');
    // Narrow caustic at the rim and the soft-box mirrored in the surface.
    shape(b,'M-99 -21 C-107 43 -46 106 5 102 C47 100 75 68 90 43 C38 113 -73 109 -99 -21Z',lin(b,-80,39,50,91,p[2],p[7],p[8],p[7],p[4]));
    shape(b,'M35 -95 C75 -102 110 -48 97 6 C100 -42 72 -82 35 -95Z',p[8]+'b2');
    shape(b,'M68 -75 C100 -45 94 2 80 20 C83 -5 85 -31 68 -75Z',lin(b,80,-73,86,20,p[11]+'b0',p[7]+'20'));
    shape(b,'M-84 -39 C-75 -69 -43 -91 -25 -77 C-40 -76 -44 -56 -28 -52 C-47 -30 -68 -2 -82 -4 C-89 -9 -89 -24 -84 -39Z',lin(b,-80,-64,-49,-7,p[11]+'f4',p[8]+'be',p[8]+'12'));
    shape(b,'M-79 -42 Q-69 -68 -44 -73 Q-53 -70 -56 -60 Q-70 -55 -79 -42Z','#fff');
    shape(b,'M-26 -45 C-4 -46 5 -34 -19 -33 C-33 -31 -39 -37 -26 -45Z',p[11]);
    oval(b,'#fff',-46,-24,5.1,3.5,-.4);
    oval(b,p[11]+'cc',-76,6,2.4,6.6,-.19);
    shape(b,'M35 -83 Q60 -87 75 -61 Q53 -76 38 -73 Q26 -76 35 -83Z',p[11]+'d9');
    shape(b,'M42 78 Q69 61 85 23 Q75 63 42 78Z',p[8]+'ca');
    shape(b,'M8 96 Q22 86 37 84 Q25 96 8 96Z',p[11]+'db');
    if(side===1){
     rect(b,rad(b,-90,12,65,p[5]+'b6',p[3]+'61',p[6]+'00'),-100,-100,155,200);
     shape(b,'M-92 -18 Q-84 39 -44 65 Q-82 58 -92 -18Z',p[2]+'db')
    }
    b.restore()
   })
  }
  function leaf(g,p,x,y,r,rot){
   g.save();g.translate(x,y);g.rotate(rot);g.scale(r/100,r/100);
   const leaf='M0 0 C-47 -50 -105 -22 -150 -6 C-96 12 -51 67 0 0Z';
   let cp=shape(g,leaf,lin(g,-74,-33,-74,36,p[9],p[10],p[9]),p[9],2);
   g.clip(cp);
   shape(g,'M12 5 C-55 -13 -93 0 -163 -6 L-154 66 L0 60Z',p[9]);
   for(let i=0;i<9;i++){
    const x=-9-14*i;
    shape(g,'M'+x+' -1 q -13 -4 -28 -29',null,p[9]+'68',1);
    shape(g,'M'+x+' -2 q -13 8 -24 40',null,p[10]+'65',1)
   }
   shape(g,'M2 0 Q-38 -8 -95 -4 Q-46 -11 2 -4Z',p[11]);
   shape(g,'M-94 -19 Q-57 -35 -16 -12 Q-55 -29 -94 -19Z',p[8]+'ba');
   g.restore()
  }
  function pair(g,p,x,y,R,t,v,k){
   // On the first approach the right berry hops out of the way. On the
   // second they meet and the two stems flex on the rebound.
   const phase=(t*.201+k*.08)%1;
   const pulse=(p,b,w)=>exp(-((p-b)**2)/(w*w));
   const ask=pulse(phase,.294,.095),dodge=pulse(phase,.325,.075),ouch=pulse(phase,.422,.079);
   const fling=v.chorus?sin(v.phase*PI)**2:0;
   const peck=max(pulse(phase,.745,.119),fling),rebound=pulse(phase,.898,.048)+(v.chorus?pulse(v.phase,.783,.088):0);
   const kiss=min(1,.12+.95*peck+.26*v.hit+.12*v.hold),rhythm=.62*sin(t*1.63+k)+.34*sin(t*.71);
   const pivotX=x+R*(k ? .1:.46),pivotY=y-R*3.13;
   const tilt=rhythm*.098+v.hit*.028-.044*fling+.044*ouch;
   g.save();g.translate(pivotX,pivotY);g.rotate(tilt);g.translate(x-pivotX,y-pivotY);
   g.scale(R/100,R/100);g.lineCap='round';g.lineJoin='round';
   const joint=[(pivotX-x)/R*100,-313],sx=joint[0],sy=joint[1];
   // Preserve the skin-to-skin separation when a word happens exactly
   // during the feint. The gap closes as the stems pull the berries level.
   const avoid=dodge*(1-peck),attempt=ask*(1-peck);
   const leftLean=-11*ouch+46*attempt,rightLean=23*avoid-10*attempt;
   const rise=(23+11*sin(t*1.12+k))*(1-.59*kiss);
   const dyLeft=rise+kiss*8+2-17*attempt+6*ouch-rebound*8-fling*13;
   const dyRight=-rise+kiss*8-2-49*avoid-rebound*8-fling*13;
   const separation=sqrt(max(0,(199-6*kiss+8*avoid)**2-(dyLeft-dyRight)**2));
   const gap=max(separation,242-62*kiss+24*rebound+rightLean-leftLean);
   const mid=-14+(rightLean+leftLean)*.5;
   const arms=[];
   for(let i=0;i<2;i++){
    const d=i*2-1;
    const dx=mid+gap*.5*d,dy=i?dyRight:dyLeft;
    const a=-d*(.25-.079*kiss)+tilt*.3+(i ? .20*avoid:-.27*attempt)+d*rebound*.12;
    const ax=dx+67*sin(a)-6*cos(a),ay=dy-67*cos(a)-6*sin(a);
    const stem=new Path2D();stem.moveTo(sx,sy);stem.bezierCurveTo(sx+(18+fling*69+rebound*12)*d,sy+88,ax+(-22+fling*88+rebound*14)*d-15,ay-91,ax,ay);
    const art=berry(p,i);
    arms.push({dx,dy,a,stem,art,ax,ay})
   }
   for(const {dx,dy,a,art} of arms){
    g.save();g.translate(dx+10,dy+13);g.rotate(a);
    g.globalAlpha=.35;g.globalCompositeOperation='multiply';
    g.drawImage(art,-112.5,-112.5,225,225);g.restore()
   }
   for(const {dx,dy,a,stem,art,ax,ay} of arms){
    g.save();g.translate(dx,dy);g.rotate(a);g.drawImage(art,-112.5,-112.5,225,225);g.restore();
    shape(g,stem,null,p[9],8.3);
    g.save();g.translate(-1.45,-1);shape(g,stem,null,p[10],2.65);g.restore();
    oval(g,p[5],ax,ay+1,7,2.2,-.12);
    oval(g,p[9],ax,ay,4.2,1.8);
    cross(g,dx-48,dy-60,26+13*cos(t*2.1+dx)+v.hit*29,.13,p[8])
   }
   leaf(g,p,sx,sy+21,123,.235+.14*sin(t*.98+k));
   leaf(g,p,sx+3,sy+16,77,2.87+.05*sin(t*1.1+k));
   shape(g,'M'+sx+' '+sy+'q6 8 1 32',null,p[9],12);
   oval(g,p[10],sx,sy,6,3,-.48);
   // Little ink accents press outwards when the two fruits touch.
   if(kiss>.64){
    g.save();g.translate(mid+9,48);g.scale((kiss-.64)*2.56,(kiss-.64)*2.56);
    for(let i=-1;i<=1;i++){g.save();g.rotate(i*.54+.22);shape(g,'M0 25 Q10 52 3 62 Q-6 69 -5 55Z',p[11]);g.restore()}
    g.restore()
   }
   if(v.chorus){
    // A fizzy spray from the point of contact.
    for(let i=0;i<17;i++){
     const [a,b,c]=rand[i],age=(v.phase-.345-a*.156)*2.65;
     if(age<=0||age>=1)continue;
     const dx=mid+7+(b-.5)*age*209,dy=-41-(105+83*c)*sin(age*PI*.72);
     const sz=(6+14*a)*sin(age*PI)**.7;
     if(i%3===0)twinkle(g,dx,dy,sz*1.72,p[11],age*.67);
     else{
      g.strokeStyle=p[3];g.lineWidth=.92;oval(g,p[11],dx,dy,sz*.78,sz*.78);g.stroke();
      oval(g,p[2],dx+sz*.18,dy+sz*.12,sz*.36,sz*.36)
     }
    }
   }
   g.restore()
  }
  function twinkle(g,x,y,r,c,a=0){
   g.save();g.translate(x,y);g.scale(r,r);g.rotate(a);
   shape(g,'M0 -1.32 Q.12 -.1 1 0 Q.14 .1 0 1.32 Q-.14 .1 -1 0 Q-.12 -.1 0 -1.32Z',c);
   g.restore()
  }
  function flirty(g,W,H,t,v){
   const p=sweets[v.palette],tall=W<H;
   rect(g,lin(g,0,0,W,H,p[1],p[0],p[0],p[1]),0,0,W,H);
   const pop=v.hit*.9+v.energy*.3+(v.chorus ? .2:0);
   const bands=[p[11],p[2],p[11],p[3],p[2],p[0],p[2],p[11],p[2],p[3],p[1],p[11],p[2],p[11],p[3]];
   // Peeling bands of color wind around the empty center.
   for(let k=0;k<2;k++){
    g.save();if(k){g.translate(W,H);g.rotate(PI)}
    for(let i=0;i<15;i++){
     const off=i*31+cos(.87*t+.61*i+k)*10+(v.hold-.5)*17;
     const wave=new Path2D();wave.moveTo(-2,H*.14);wave.lineTo(-2,H*1.03);
     wave.lineTo(W*1.09,H*1.03);
     wave.bezierCurveTo(W*.79,H*.86+off*.66,W*.60,H*.68+off,W*.29,H*.72+off);
     wave.bezierCurveTo(W*.09,H*.754+off,-.07*W+off*.24,H*.75+off,W*(-.002),H*.21+off*1.4);
     wave.closePath();
     shape(g,wave,bands[i])
    }
    g.restore()
   }
   const dots=plate('dots'+p[0]+W,W,H,b=>{
    stipple(b,W,H,11,p[3]+'72',(x,y)=>min(.92,max(0,sin(x/W*PI*1.26-y/H*PI*.86-.07)*.77+.2)*(.21+.83*abs(x/W-.5)*2)));
    stipple(b,W,H,11,p[11]+'bb',(x,y)=>max(0,.82*sin(y/H*PI*1.46-x/W*PI*1.1+.08))*(.2+.67*abs(y/H-.5)*2));
   });
   g.drawImage(dots,0,0);
   for(let i=0;i<53;i++){
    const [a,b,c,d,e]=rand[i],x=W*a,y=H*(1.07-((b+t*.048*(1+c))%1)*1.14);
    if(abs(a-.5)<.31&&abs(y/H-.5)<.28)continue;
    const r=2+d*d*13,tilt=d-.5+t*.22;
    if(i<14){
     g.beginPath();g.arc(x,y,r*1.6,0,TAU);g.lineWidth=2;g.strokeStyle=p[11];g.stroke();
     oval(g,p[11],x-r*.63,y-r*.87,r*.49,r*.23,-.52)
    }else if(i<31)twinkle(g,x,y,r*(1.2+.3*cos(t*1.73+e*5)),p[11],tilt);
    else oval(g,i%2?p[11]:p[2],x,y,r*.54)
   }
   if(!tall){
    pair(g,p,W*.039,H*.293,141,t+.68,v,1);
    pair(g,p,W*.841,H*.707,181,t,v,0)
   } else {
    pair(g,p,W*.224,H*.143,139,t+.68,v,1);
    pair(g,p,W*.598,H*.883,154,t,v,0)
   }
   for(let i=0;i<4;i++){
    const [x,y,a]=[[.119,.621,.08],[.862,.404,.22],[.632,.91,.12],[.154,.13,.04]][i];
    twinkle(g,W*x,H*y,(43+pop*12)*(1+.29*sin(t*1.82+i*2)),p[11],a)
   }
  }
  return {party,flirty}
  }


  // Lido and Slag. Procedural scenery for Big Lyrics. One cache per material,
  // never one per time, so seeking and changing the canvas size stay cheap.
  function FireVibes(board) {
    'use strict';
    const {sin,cos,min,max,abs,PI,floor,pow,sqrt,exp}=Math, TAU=2*PI;
    function dice(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
    function fill(g,color,x,y,w,h){g.fillStyle=color;g.fillRect(x,y,w,h)}
    function poly(g,col,...v){
      g.beginPath();g.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
      g.closePath();g.fillStyle=col;g.fill()
    }
    function disk(g,col,x,y,r,b=r,tilt=0){g.beginPath();g.ellipse(x,y,r,b,tilt,0,TAU);g.fillStyle=col;g.fill()}
    function stroke(g,col,w,...v){
      g.beginPath();g.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
      g.lineWidth=w;g.strokeStyle=col;g.stroke()
    }
    function grad(g,x,y,w,h,...colors){
      const l=g.createLinearGradient(x,y,x+w,y+h);colors.forEach((v,i)=>l.addColorStop(i/(colors.length-1),v));return l
    }
    function put(g,x,y,a,k=1){g.save();g.translate(x,y);if(a)g.rotate(a);if(k!==1)g.scale(k,k)}
    const summer=[
      ['#0c87be','#6adae6','#fff0ad','#fff9de','#ffda1b','#ff452b','#062e51','#146385','#25abab','#69ede1','#05a7bd','#0283a4','#00a8b1','#ffbc75','#ff9754','#bb412b'],
      ['#ed667b','#ffa174','#ffe7a7','#fffae5','#fff05b','#e3325a','#37234f','#675478','#b1637e','#ffd0a2','#36a6aa','#007295','#00a29c','#ffe384','#ec8a4c','#b72d51'],
      ['#3951c4','#878cfa','#ffd7c3','#fff6df','#ffca26','#fc5435','#151e58','#3c419c','#7768c3','#8be7fa','#419ae7','#1954ae','#1982df','#ffd76f','#ffa16c','#aa3443']
    ];
    // Tiny buildings cut into the edges of a headland. Their roofs follow
    // the hillside, interrupted by dense, very dark Mediterranean cypress.
    function coast(g,w,h,c,R,near) {
      const [, , ,paper,,red,night,marine,pine, , , , ,tan,apricot]=c;
      function rise(x){return h*(1-x/w)*(.81+.1*sin(x*.023)+.06*cos(x*.058))}
      const sky=[];
      for(let i=0;i<60;i++){let x=i*w/60;sky.push(x,-rise(x)-R()*6)}
      poly(g,near?marine:pine,0,2,...sky,w,1);
      if(!near)return;
      for(let k=0;k<54;k++) {
        const x=R()*w*.94,y=-rise(x),b=6+R()*35;
        poly(g,[night,pine,marine,marine][floor(R()*4)],x,y,x+b,y+R()*28,x+b*.38,0,x-b*.7,0)
      }
      for(let u=0;u<3;u++){
        let x=-12;
        while(x<w*(.69+.07*u)){
          const sz=(.72+R()*.72)*(1+.22*u),b=sz*(8+13*R()),a=sz*(10+R()*15),y=-rise(x)*(.89-.29*u)+R()*6;
          if(R()<.21){
            for(let l=0;l<3;l++)disk(g,night,x+l*6,y-11,4+R()*4,16+R()*29,.1*R());
          } else {
            const wall=[paper,paper,apricot,tan,red][floor(R()*5)];
            fill(g,wall,x,y-a,b,a);fill(g,night,x,y-a,b*.3,a);
            poly(g,R()<.5?red:apricot,x-3,y-a,x+b*.14,y-a-5*sz,x+b*.83,y-a-5*sz,x+b+2,y-a);
            for(let j=0;j<2;j++)for(let v=0;v<2;v++)fill(g,night,x+(.42+j*.3)*b,y-a+(.15+v*.45)*a,sz*2,sz*4)
          }
          x+=b+R()*3
        }
      }
      for(let n=0;n<40;n++){let x=R()*w*.93,b=4+R()*19;
        poly(g,n%4?night:marine,x-b,1,x-b*.3,-R()*9-3,x+b*.32,-R()*10,x+b,1)}
    }
    let scenic;
    function shore(W,H,p,c) {
      if(scenic&&scenic.w===W&&scenic.h===H&&scenic.p===p)return scenic;
      const [, , ,iv,lemon]=c,tall=H>W,R=dice(7823);
      const y=H*(tall ? .255:.28),x=W*(tall ? .745:.781),r=tall?147:134;
      const bg=board(W+100,H+60),g=bg.getContext('2d');
      g.translate(50,30);
      fill(g,grad(g,0,-10,0,y+18,c[0],c[1],c[2]),-50,-30,W+100,y+36);
      fill(g,grad(g,0,y,0,H-y,c[9],c[10],c[11],c[12]),-50,y,W+100,H-y+30);
      const y0=y-r*.59;
      const rays=g.createRadialGradient(x,y0,r,x,y0,tall?1250:1180);
      rays.addColorStop(0,'#ffffcb21');rays.addColorStop(.52,'#ffffcb15');rays.addColorStop(1,'#ffffcb00');
      for(let i=0;i<22;i++){
        const a=i/22*TAU,l=1680;
        poly(g,rays,x,y0,x+l*cos(a),y0+l*sin(a),x+l*cos(a+.13),y0+l*sin(a+.13));
      }
      g.save();g.beginPath();g.rect(0,-H,W+50,H+y);g.clip();
      disk(g,'#fffeb727',x,y0,r+31);
      disk(g,'#fffad14a',x,y0,r+10);
      disk(g,lemon,x,y0,r);disk(g,'#fff7b243',x+2,y0-4,r*.93);
      g.restore();
      // Flat strokes in the distance, longer than the contours of the coast.
      for(let i=0;i<12;i++){
        const u=R()*W,h=R()*y*.7+12,z=R()*170+40;
        poly(g,iv+'9c',u-z,h,u-20,h-R()*3,u+z*.48,h-1,u+z*.6,h-4,u+z,h-1,u+34,h+2);
      }
      put(g,W+50,y+1,0);g.scale(-1,1);coast(g,W*.208+50,70,c,R,false);g.restore();
      put(g,-50,y+2,0);g.beginPath();g.rect(0,-H,W,H);g.clip();
      coast(g,W*.37+50,165,c,R,false);coast(g,W*.272+50,tall?227:179,c,R,true);g.restore();
      stroke(g,iv+'93',2,W*.28,y,W*.83,y);
      // A very fine two-colour screen burn around the sky and sea.
      const grain=[c[6]+'1d',iv+'29'];
      for(let i=0;i<26500;i++) {
        let u=R()*(W+100)-50,h=R()*(H+60)-30;
        let s=R()**5*3+.4;
        fill(g,grain[i%2],u,h,s*(h>y?1.8:1),s*.72);
      }
      const marks=[],inks=[c[8],c[9],c[10],c[6],c[9]];
      for(let i=0;i<346;i++){
        let z=R()**1.65,u=R()*(W+200)-100;
        const w=(.07+z)*(20+150*R());
        marks.push({u,w,a:R()*TAU,s:.4+R()*1.7,j:2*R()-1,col:inks[i%5],
          base:y+z*(H-y),sway:6+z*28,rise:2+z*14,depth:.6+z*12})
      }
      const glints=[];
      for(let i=0;i<228;i++) {
        let z=R()**1.75,u=i%5?x+(R()+R()-1)*(.18+.21*z)*W:R()*W;
        glints.push({u,z,w:6+R()*(28+68*z),a:R()*TAU,rate:2.5+(R()+.42)*1.6,
          base:y+z*(H-y),sway:11+17*z,h:1+z*4.4});
      }
      return scenic={w:W,h:H,p,bg,x,y,r,y0,marks,glints}
    }
    function star(g,c,x,y,r){
      put(g,x,y,.13,r);g.beginPath();g.moveTo(0,-1.3);
      g.quadraticCurveTo(.04,-.09,.84,0);g.quadraticCurveTo(.04,.04,0,1.3);
      g.quadraticCurveTo(-.04,.04,-.84,0);g.quadraticCurveTo(-.04,-.09,0,-1.3);g.fillStyle=c;g.fill();g.restore()
    }
    function sea(g,W,H,t,v,c,s){
      const {x,y,marks,glints}=s;
      for(let i=0;i<15;i++){
        const h=y+1+i*3.47+sin(t*1.6+i*.5),q=x+sin(t*2.7+i*2.3)*(5+2*i),w=(16-i)*6.9;
        g.globalAlpha=(1-i/15)*.71;poly(g,i%3?c[4]:c[3],q-w,h,q+w,h-.7,q+w*.81,h+2.7,q-w*.67,h+3)
      }
      for(const o of marks){
        const {w,a,s:rate,j}=o,f=t*rate+a,q=sin(f);
        const u=o.u+q*o.sway,h=o.base+o.rise*cos(f*.71),b=o.depth*(1.2+.49*q);
        g.globalAlpha=(.28+.07*q)*(v.lyrics&&abs(u-W/2)<W*.27 ? .48:1);
        poly(g,o.col,u-w,h,u-w*.62,h-b*.61,u-w*.35,h-b*.4,u+w*.12,h-b,u+w*.32,h-b*.84,
          u+w,h+b*j,u+w*.22,h+b*.25,u-w*.28,h+b*.61,u-w*.09,h+b*.23)
      }
      for(let i=0;i<glints.length;i++){
        const {z,u,w,a,rate,base,sway,h}=glints[i],f=t*rate+a,q1=cos(f),shine=min(1,max(0,.34+.53*q1+.135*v.hit+.23*v.hold));
        if(shine<=.015)continue;
        const X=u+sin(f*.67)*sway,Y=base+z*7*q1,r=w*shine;
        const hush=v.lyrics&&abs(X-W/2)<W*.273&&Y>H*.32&&Y<H*.71;
        g.globalAlpha=shine*(hush ? .19:1);
        poly(g,i%6?c[3]:c[4],X-r,Y,X,Y-h,X+r*.61,Y-h*.22,X+r,Y,X+r*.13,Y+h*.42,X-r*.65,Y+h*.59);
        if(!hush&&i%(v.chorus?5:7)===0&&shine>.43)star(g,c[3],X,Y,((shine-.43)*2)*(11+z*16+v.hit*9));
      }
      g.globalAlpha=1;
    }
    function sail(g,u,y,k,t,c,red){
      put(g,u,y+1.6*sin(t*1.6),.028*cos(t*1.6),k);
      const ivory=c[3];
      for(let i=0;i<9;i++){
        const h=i*5+5,dx=sin(t*3+i*8)*7;
        fill(g,(red?c[5]:ivory)+'79',dx-22+i*1.2,h,44-i*4,2+1.4*cos(t*3+i))
      }
      stroke(g,c[6],1.6,0,0,0,-109);
      poly(g,c[6],-36,-9,45,-9,31,0,-25,0);
      poly(g,red?c[5]:ivory,3,-98,37,-17,3,-15);
      poly(g,ivory,-3,-102,-5,-14,-42,-14);
      poly(g,c[5],0,-109,12,-107,0,-104);
      g.restore()
    }
    function birds(g,W,H,t,c) {
      for(let i=0;i<5;i++){
        const q=1+i*.014,dx=(i%2?1:-1)*i*23;
        let x=(((t*26+dx+W*.38+250)%(W+500)))-250,y=H*(.121-.018*i+.024*(i%2))+10*cos(.6*t+i);
        put(g,x,y,.09+.13*sin(.65*t+i),q*(1.13-.125*i));
        const b=-7+7*sin(2*t+i);
        g.beginPath();g.moveTo(-26,b);g.quadraticCurveTo(-9,b-2,0,-2);g.quadraticCurveTo(8,b-8,25,b-11);
        g.quadraticCurveTo(7,b-4,0,3);g.quadraticCurveTo(-9,b+3,-26,b);g.fillStyle=c[6];g.fill();
        g.restore();
      }
    }
    // The crossing only happens in a chorus. This is a second timeline,
    // independent of the line lengths, so a held note can open up the wake.
    function runabout(g,W,H,t,v,c,s){
      const tall=H>W,u=((t*.156+.16)%1),x=-210+(W+660)*u;
      if(x<-190||x>W+446)return;
      const R=dice(188),[,,,ivory,lemon,red,navy,,,foam]=c;
      const y=s.y+(tall?117:91)+(tall?161:99)*max(0,sin(u*PI*.96-1.11))**2,scale=(tall ? .9:.81)+.21*u;
      const splash=1+v.hit*.48+v.hold*.44;
      put(g,x,y,0,scale);
      const wake=grad(g,-740,0,702,0,ivory+'00',ivory+'7a',ivory);
      poly(g,wake,30,1,-200,20,-170,20,-412,36,-337,35,-740,64,-620,47,-197,7,-770,7,-452,-1,-372,1,-192,-2);
      for(let i=0;i<42;i++){
        const a=(R()+t*.88)%1,dx=a*(210+398*R()),dy=5+.109*dx*R();
        g.globalAlpha=1-a;
        poly(g,i%2?foam:ivory,-dx,dy,-dx-40,dy-1,-dx+22,dy-3,-dx+38,dy)
      }
      g.globalAlpha=1;
      put(g,0,1.4*cos(t*8),-.044-.021*sin(t*9)-.014*v.hit);
      poly(g,navy,-84,-33,107,-36,59,1,-72,1);
      poly(g,red,-82,-36,108,-36,80,-14,-77,-11);
      poly(g,ivory,-89,-38,26,-40,114,-44,93,-32,-86,-27);
      poly(g,c[14],-80,-43,-35,-42,0,-40,-86,-34);
      poly(g,navy,3,-40,-6,-64,23,-59,37,-40);
      poly(g,foam,6,-41,-3,-59,20,-56,30,-41);
      poly(g,ivory,10,-43,3,-57,8,-56,17,-43);
      fill(g,ivory,-4,-64,5,23);
      stroke(g,navy,2,-77,-39,-89,-70);
      poly(g,red,-89,-69,-117,-67+4*sin(11*t),-123,-52,-86,-54);
      poly(g,ivory,-89,-69,-100,-68,-96,-54,-86,-54);
      stroke(g,ivory,2,-67,-24,87,-30);
      for(let i=0;i<3;i++)disk(g,navy,-52+18*i,-20,5,3);
      g.restore();
      for(let i=0;i<74;i++){
        const a=(R()+t*(1.15+.81*R()))%1,dx=a*(55+R()*152),dy=4*a*(1-a)*(5+55*R()**2)*splash;
        disk(g,ivory,-46-dx,-dy+2,1.1+R()*4,.7+R()*2,-.18)
      }
      poly(g,ivory,83,-8,39,4,-78,9,-174,2,-97,-6,-142,-21,-44,-3,27,0);
      star(g,ivory,29,-52,7+v.hit*15);g.restore()
    }
    // Segments are projected from one canopy, with bowed seams,
    // scalloped valances, a rib under each seam, and a distinct sunward edge.
    function parasol(g,x,y,r,tilt,phase,c,accent,dark){
      put(g,x,y,tilt,r);
      const n=20,step=TAU/n,iv=c[3];
      disk(g,dark,0,.052,1,.46);
      const X=a=>cos(a),Y=a=>sin(a)*.452;
      let h=-.226;
      for(let i=0;i<n;i++){
        const a=i*step+phase,b=a+step,u=a+step/2;
        if(Y(u)<-.06)continue;
        let left=X(a),right=X(b),l=Y(a),r=Y(b),mid=X(u),m=Y(u),wave=.015*sin(u*6+phase*12);
        g.beginPath();g.moveTo(left,l-.03);g.lineTo(left,l+.071);
        g.quadraticCurveTo(mid,m+.179+wave,right,r+.071);
        g.lineTo(right,r-.03);g.closePath();g.fillStyle=i%2?c[13]:dark;g.fill();
        g.lineWidth=.004;g.strokeStyle=iv+'77';g.stroke()
      }
      disk(g,iv,0,0,1,.452);
      for(let i=0;i<n;i++){
        const a=i*step+phase,b=a+step,u=a+step/2;
        let left=X(a),right=X(b),l=Y(a),r=Y(b),mid=X(u),m=Y(u);
        g.beginPath();g.moveTo(-.04,h);
        g.quadraticCurveTo(left*.64,h*.72+l*.54-.06,left,l);
        g.quadraticCurveTo(mid*1.04,m*1.04+.012,right,r);
        g.quadraticCurveTo(right*.64,h*.72+r*.54-.06,-.04,h);g.closePath();
        g.fillStyle=i%2?iv:accent;g.fill();g.lineWidth=.002;g.strokeStyle=g.fillStyle;g.stroke();
        g.fillStyle=c[6];g.globalAlpha=.015+.095*(1+sin(u-.9));g.fill();g.globalAlpha=1;
        if(i%2===0)poly(g,iv+'39',-.04,h,left,l,left*.933+mid*.067,l*.933+m*.067)
      }
      disk(g,c[6]+'3d',-.065,h+.01,.079,.03);
      disk(g,accent,-.04,h,.06,.034);
      disk(g,iv,-.04,h-.023,.036,.034);
      fill(g,iv,-.052,h-.067,.024,.049);
      g.restore()
    }
    function lido(g,W,H,t,v,c){
      const tall=H>W,A=H*(tall ? .96:1.04),B=H*(tall ? .65:.665);
      const Y=x=>A+x/W*(B-A),iv=c[3],navy=c[6];
      poly(g,c[7],-120,Y(-120)+8,W+120,Y(W+120)+8,W+120,H+100,-120,H+100);
      poly(g,c[13],-120,Y(-120),W+120,Y(W+120),W+120,H+100,-120,H+100);
      for(let i=-1;i<20;i++){
        const u=W*i/17,x=W/2+(u-W/2)*2.1+66;
        stroke(g,c[14],3,u,Y(u),x,H+100);
      }
      for(let i=1;i<6;i++)stroke(g,c[14],3,-120,Y(-120)+66*i,W+120,Y(W+120)+66*i);
      stroke(g,iv,20,-120,Y(-120),W+120,Y(W+120));
      stroke(g,c[14],6,-120,Y(-120)+17,W+120,Y(W+120)+17);
      // Two chrome hoops fold back over the bright lip of the lido.
      const u=W*(tall ? .31:.38),k=tall ? .9:1;
      put(g,u,Y(u),0,k);
      for(let n=0;n<2;n++){
        const x=n*79,y=x*(B-A)/W;
        disk(g,navy,x,y+21,13,5);
        g.beginPath();g.moveTo(x,y+21);g.lineTo(x,y-48);g.bezierCurveTo(x,y-109,x-54,y-124,x-54,y-53);g.lineTo(x-54,y-9);
        g.lineWidth=12;g.strokeStyle=navy;g.stroke();g.lineWidth=7;g.strokeStyle=iv;g.stroke();
        stroke(g,c[7],3,x-2,y+21,x-2,y-46)
      }
      g.restore();
      // Cast the moving elliptical shadows in front of the poles.
      const ax=W*(tall ? .911:.862),ay=H*(tall ? .762:.78),ar=tall?330:336;
      disk(g,c[7],ax-98,ay+214,ar*.91,ar*.246,-.21);
      disk(g,c[7],W*.04,H*1.06,260,83,-.2);
      stroke(g,navy,14,ax,ay,ax+4,ay+218);
      stroke(g,iv,6,ax+3,ay,ax+7,ay+218);
      disk(g,iv,ax,ay+218,20,7);
      const breeze=.075*sin(t*.71)+.02*sin(t*1.42),beat=v.hit*.018;
      parasol(g,W*1.03,H*.62,tall?151:153,-.18,.27+breeze,c,c[4],c[14]);
      parasol(g,ax,ay,ar*(1+.012*v.hit),-.12+.012*sin(t*1.76)-beat,.22+.08*sin(.81*t)+.086*v.hold+(v.chorus ? .37*t:0),c,c[5],c[15]);
      parasol(g,W*.017,H*(tall ? .875:.925),tall?262:305,.19+.023*cos(t),-.31-.12*sin(.53*t)+beat,c,c[4],c[14]);
    }
    function sunny(g,W,H,t,v){
      const p=v.palette||0,c=summer[p],s=shore(W,H,p,c),zoom=1+.013*cos(t*.46)+.026*v.chorus+.002*v.hit+.011;
      g.save();fill(g,c[9],0,0,W,H);
      put(g,W/2,H/2,0,zoom); g.translate(-W/2,-H/2);
      const X=11*sin(t*.38),Y=4*sin(t*.56);
      g.translate(X,Y);
      g.drawImage(s.bg,-50,-30);
      // Print a second, moving sunburst in the margins on long notes.
      if(v.hold>.01||v.chorus){
        const amount=.08*v.hold+.06*v.chorus;
        put(g,s.x,s.y0,t*.117);g.globalAlpha=amount;
        for(let j=0;j<20;j++){
          const b=s.r*(1.29+.18*v.hit+.17*sin(j*2.7+t*2));
          poly(g,c[3],s.r,-6,b,-15,b*1.28,6,s.r,5);g.rotate(TAU/20)
        }
        g.restore();
      }
      birds(g,W,H,t,c);
      sea(g,W,H,t,v,c,s);
      sail(g,W*.369+W*.069*sin(.19*t),s.y+25,.51,t,c,false);
      sail(g,W*.428+W*.064*sin(.19*t),s.y+10,.32,t+.77,c,true);
      sail(g,W*.84+W*.057*sin(.23*t+1),s.y+H*.103,1.11,t+.5,c,false);
      if(v.chorus)runabout(g,W,H,t,v,c,s);
      g.translate(1.35*X,1.35*Y);
      lido(g,W,H,t,v,c);
      g.restore();g.restore()
    }
    // Heat bloom, incandescent scale, dark pressed steel. The steel and smoke
    // are static seeded materials, moved in opposing directions at runtime.
    const foundry=[
      ['#09090d','#3d0b08','#b61006','#ff3704','#ff9c21','#fff6c2','#435163','#f75b2e'],
      ['#0c090f','#45050d','#b60025','#ff174a','#ffa434','#fffbd0','#60415e','#ff546b'],
      ['#080e1a','#271544','#640bb6','#fa2752','#ff793d','#fff8e6','#37486b','#d947ae']
    ];
    function rgba(c){return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))}
    function halo(color){
      const c=board(128,128),g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
      for(const [a,q] of [[0,'ff'],[.11,'ca'],[.26,'73'],[.51,'27'],[.77,'09'],[1,'00']])r.addColorStop(a,color+q);
      fill(g,r,0,0,128,128);
      return c
    }
    function flare(g,o,x,y,w,h,alpha){
      g.globalAlpha=min(1,max(0,alpha));g.drawImage(o,x-w,y-h,w*2,h*2)
    }
    // Seamless, domain-distorted turbulence at five scales for the rolling
    // smoke. The smaller eddies ride on top of the larger pressure waves.
    let ash;
    function smoke(){
      if(ash)return ash;
      const R=dice(9712),L=384,N=256,r=new Float32Array(N*N);
      ash=new Float32Array(L*L);
      for(let i=0;i<r.length;i++)r[i]=R();
      function noise(x,y,n){
        // All displaced coordinates are small and nonnegative.
        const U=x*n,V=y*n,X=U|0,Y=V|0,a=U-X,b=V-Y,u=a*a*(3-2*a),v=b*b*(3-2*b);
        const h=X&(n-1),k=(X+1)&(n-1),q=(Y&(n-1))*N,s=((Y+1)&(n-1))*N;
        return (r[q+h]*(1-u)+r[q+k]*u)*(1-v)+(r[s+h]*(1-u)+r[s+k]*u)*v
      }
      for(let row=0,i=0;row<L;row++){
        const y=row/L;
        for(let col=0;col<L;col++,i++){
          const x=col/L;
          const kx=x+.24*noise(x,y,4)+.04*noise(x,y,16),ky=y+.21*noise(x+.32,y,4)+.056*noise(x,y+.13,16);
          const dx=kx+.07*noise(kx,ky,8),dy=ky+.07*noise(kx+.47,ky,8);
          let h=0;
          for(let k=0;k<5;k++)h+=((k===0 ? .34:k===1 ? .26:k===2 ? .18:k===3 ? .135:.085))*noise(dx,dy,8<<k);
          ash[i]=max(0,min(1,h*1.67-.36+R()*.044));
        }
      }
      return ash
    }
    function furnace(c){
      const a=smoke(),r=board(384,384),g=r.getContext('2d'),data=g.createImageData(384,384),d=data.data,
        ramp=[c[0],c[1],c[2],c[3],c[4],c[5]].map(rgba);
      for(let i=0;i<a.length;i++){
        const t=a[i]*4.999,j=floor(t),s=t-j,k=i*4;
        for(let k0=0;k0<3;k0++)d[k+k0]=(1-s)*ramp[j][k0]+s*ramp[j+1][k0];
        const x=i%384,y=floor(i/384),dist=min(x,383-x,y,383-y);
        d[k+3]=255*min(1,a[i]*1.3)*min(1,dist/37);
      }
      g.putImageData(data,0,0);return r
    }
    function steel(c,R,j){
      const w=1430,h=486,layer=board(w,h),g=layer.getContext('2d');
      const [black,blood,oxide,fire,orange,white,gray,rust]=c, edge=[],
        spine=(x)=>h-85-x*.043-48*(x/1560)**3+19*sin(.009*x+j*15);
      let jump=0;
      for(let i=0;i<216;i++){
        const x=i*6;
        if(R()<.12)jump=(R()-.5)*26;
        edge.push(x,spine(x)+jump+(R()-.5)*10)
      }
      edge.push(1354,spine(1354)-25,1418,spine(1418)-30);
      const edgePath=()=>{g.beginPath();g.moveTo(edge[0],edge[1]);for(let i=2;i<edge.length;i+=2)g.lineTo(edge[i],edge[i+1])};
      const hot=grad(g,0,0,1400,0,fire,orange,white,orange,white,fire,white);
      for(const [col,alpha,b] of [[oxide,.23,65],[fire,.51,28],[fire,.94,12],[hot,.99,5]]){
        edgePath();g.strokeStyle=col;g.globalAlpha=alpha;g.lineWidth=b;g.stroke()
      }
      g.globalAlpha=1;
      g.save();
      edgePath();g.lineTo(1150,201);g.lineTo(1030,210);g.lineTo(737,80);g.lineTo(420,121);
      g.lineTo(0,16);g.closePath();g.clip();
      fill(g,grad(g,0,65,21,348,black,gray,black,'#080810',blood,oxide),0,0,w,h);
      // Cold cut faces and torn bevels. The dark oxide catches highlights
      // both from the point of impact and from the cold ambient light.
      poly(g,'#0c0c13',0,13,916,112,1240,248,0,283);
      poly(g,grad(g,0,195,0,190,black,'#15141c','#09080f'),0,289,1184,184,1392,256,0,395);
      poly(g,gray+'7c',730,296,933,251,1415,241);
      poly(g,oxide,808,349,1418,221,1418,271,1156,316,1106,296);
      poly(g,black,500,295,1355,229,1255,276,258,332);
      const shades=[black,gray,gray,black,black,rust],scratches=[gray+'46','#fae6e619',black+'7b',black+'bc'];
      const spark=rust+'91',fleck=black+'8b',dust=gray+'55';
      for(let k=0;k<256;k++){
        const x=R()*w,y=R()*h,u=(R()**2)*950+20,a=u*(R()*.19-.20);
        g.globalAlpha=R()**3*.36;
        poly(g,shades[k%6],x,y,x+u,y+a,x-60,y+5+R()*50)
      }
      g.globalAlpha=1;
      for(let i=0;i<2200;i++){
        const x=R()*w,y=R()*h,u=R()**4*282+3,a=-u*(.07+.03*R());
        stroke(g,scratches[i%4],.4+R()**4*1.4,x,y,x+u,y+a)
      }
      for(let i=0;i<3900;i++){
        const x=R()*w,y=R()*h,s=1+R()**6*12,lit=y>spine(x)-75&&R()<.22;
        fill(g,lit?spark:i%4?fleck:dust,x,y,s,.55+s*.37)
      }
      // Chipped scale and veins of white heat, concentrated on the cutting edge.
      for(let i=0;i<edge.length-4;i+=2){
        let x=edge[i],y=edge[i+1];
        if(R()<.55){
          const d=R()**3*29+2;
          poly(g,R()<.37?orange:fire,x-4,y,x+d*2,y-d,x+13,y-5,x+20,y+4,x+2,y+5)
        }
        if(R()<.12){
          for(let l=0;l<5;l++){
            let nx=x+R()*44-14,ny=y-3-R()*11;
            stroke(g,l===0?orange:fire,2.4-l*.4,x,y,nx,ny);x=nx;y=ny
          }
        }
      }
      edgePath();g.strokeStyle=hot;g.lineWidth=7;g.stroke();
      g.restore();
      // Fractured glowing chips trapped in the shadow of each plate.
      for(let i=0;i<200;i++){
        const k=floor(R()*edge.length/2)*2,x=edge[k],y=edge[k+1]+R()**3*42;
        poly(g,[fire,orange,black,black,black,white][i%6],x-2,y-2,x+4+R()*15,y-3,x+4,y+R()*6)
      }
      return layer
    }
    let forge;
    function tools(p){
      if(forge&&forge.p===p)return forge;
      const c=foundry[p],R=dice(32878),tones=[c[3],c[4],c[5],c[3],c[3],c[7],c[5]];
      const sparks=Array.from({length:442},(_,i)=>({
        age:R(),speed:.29+R()**1.5*.85,sign:i%2?1:-1,spin:TAU*R(),lift:R()*2-1,span:R()**2,seed:R(),
        size:.35+R()**3*3,scatter:R(),tone:tones[i%7]
      }));
      for(const s of sparks){
        s.origin=-385+sin(s.spin)*145;
        s.run=290+700*s.span;
        s.height=sin(s.spin*3)*31;
        s.rise=s.lift*(280+525*s.scatter);
        s.flicker=5+s.seed*17;
      }
      return forge={p,c,hot:halo(c[3]),glow:halo(c[4]),core:halo(c[5]),fog:furnace(c),a:steel(c,R,0),b:steel(c,R,1),sparks};
    }
    // A fan of streaks from each bite into the surface, then the larger
    // scales of hot metal turning in the air as they fly past the lens.
    function showers(g,d,t,v,bias,power,heat){
      const {c,sparks,hot,core}=d;
      g.globalCompositeOperation='lighter';
      const count=v.chorus?sparks.length:324,reach=.87+v.hit*.92+.53*heat,brightness=.78+power*.4;
      for(let i=0;i<count;i++){
        const s=sparks[i],a=(t*s.speed+s.age)%1,k=a*a,side=s.sign;
        const x=side*(s.origin+s.run*a+690*k);
        const y=side*(-bias+43+s.height+s.rise*a-130*k+sin(t*3+s.spin)*9*a);
        if(abs(x)>984||abs(y)>775)continue;
        let fade=min(1,a*9,(1-a)*4)*(.85+.28*sin(s.spin+t*s.flicker));
        if(abs(x)<450&&abs(y)<166)fade*=v.lyrics ? .29:.89;
        const r=s.size*(.55+3.1*k),l=(1.1+16*s.span+65*k*s.span)*reach,dy=l*s.lift*.51;
        if(i%5===0||s.size>2.65){
          flare(g,hot,x,y,r*14+5,r*9+2,fade*.56);
        }
        g.globalAlpha=min(1,fade*brightness);
        if(i%13===0){
          const cx=r*cos(s.spin+t*8),cy=1.6*r*sin(s.spin+t*8);
          poly(g,s.tone,x-cx,y-cy,x+cx*1.41,y+cy*.58,x+cx*.78-cy,y+cy+cx*.46,x-cx-cy*.38,y-cy+cx*.66)
        } else {
          const u=x-l*side,b=y-dy*side;
          poly(g,s.tone,u,b,x,y-r*.56,x+r,y,x-r*.23,y+r*.53);
          if(i%7===1)fill(g,c[5],x-r*.5,y-r*.5,r,r)
        }
      }
      for(let i=0;i<17;i++){
        const s=sparks[i],life=(t*(.24+s.speed*.14)+s.seed)%1,side=s.sign,r=(25+42*s.age)*(.38+life);
        const x=side*(-110+life*891),y=side*(-bias-50+s.lift*life*442);
        flare(g,s.span>.66?core:hot,x,y,r*1.63,r,min(life,1-life)*(.26+power*.39));
      }
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
      // Close passing chips show a black crust turning on an incandescent
      // foil edge. Their apparent size grows rapidly on the way to the lens.
      for(let j=0;j<(v.chorus?33:15);j++){
        const s=sparks[7+2*j],side=j%2?1:-1,q=(t*(.33+.36*s.speed)+s.scatter)%1;
        const x=side*(-487+(410+965*s.span)*q+221*q*q);
        const y=side*(-bias+s.lift*q*(170+306*s.seed)-66*q*q);
        const volume=1+q*q*q*17,spin=s.spin+t*(5-10*s.scatter);
        const f=min(1,q*13,(1-q)*5)*(abs(y)<163&&abs(x)<414?(v.lyrics ? .09:.47):1);
        put(g,x,y,spin*.48,volume*(.59+s.age));
        g.globalAlpha=f;g.scale(1,.27+.72*abs(sin(spin)));
        poly(g,c[3],-2.1,-.28,-.73,-.84,1.3,-.48,2.1,.36,-.65,.67);
        poly(g,c[0],-2.1,-.28,-.73,-.84,1.3,-.48,.65,.14,-.38,.46);
        poly(g,c[5],-2.1,-.28,-.65,.67,.67,.49,-.55,.29);
        g.restore();
      }
    }
    function fierce(g,W,H,t,v){
      const d=tools(v.palette||0),{c,fog,hot,glow,core}=d;
      const hit=v.hit,power=.46+v.energy*.39+hit*.72+v.hold*.27,heat=v.chorus?1:0,
            zoom=1+.027*hit+.027*sin(t*1.1)+.016*heat,phase=.5-.5*cos(v.phase*TAU),
            bias=319-heat*37-17*v.hold-(v.lyrics?14:33)*hit+24*cos(.88*t);
      const angle=-.343+.054*sin(t*.71)-.023*hit;
      g.save();
      fill(g,c[0],0,0,W,H);
      g.translate(W/2+hit*6*sin(t*93),H/2+hit*5*sin(t*126));g.rotate((H>W?PI/2:0)+angle);g.scale(zoom,zoom);
      d.sky ||= grad(g,0,-580,0,1160,c[2],c[1],c[0],c[1],c[2]);
      fill(g,d.sky,-1100,-850,2200,1700);
      // Smoke twists between the edges. Mirrored furnace light gathers along
      // both faces but leaves the central band readable through a heavy hit.
      for(const side of [1,-1]){
        g.save();g.scale(side,side);
        const sx=64*sin(t*.57+side),sy=28*sin(t*1.32+side);
        g.globalCompositeOperation='lighter';
        flare(g,hot,-280+sx,-bias,950,341+power*96,.61+power*.24);
        g.globalAlpha=.43+.034*hit+.18*heat;
        g.drawImage(fog,-1200+sx,-733+sy,2440,830);
        g.globalAlpha=.15+.06*v.hold;
        g.drawImage(fog,-950-2*sx,-497-sy,1660,690);
        flare(g,hot,-248+sx,-bias,918,166,.56);
        flare(g,glow,-390+sx,-bias,429,122,.78+.2*heat);
        g.globalCompositeOperation='source-over';g.globalAlpha=1;
        g.restore();
      }
      const shade=v.lyrics?'underWords':'underBreak';
      d[shade] ||= grad(g,0,-290,0,580,c[0]+'00',c[0]+(v.lyrics?'be':'78'),c[0]+(v.lyrics?'ef':'c5'),c[0]+(v.lyrics?'be':'78'),c[0]+'00');
      fill(g,d[shade],-1050,-290,2100,580);
      for(const side of [1,-1]){
        g.save();g.scale(side,side);
        const dx=62*sin(t*.72+side*.4)+61*hit+phase*18,dy=-bias+25*sin(.92*t+side);
        // Counter moving slabs expose a shower of scale between the layers.
        put(g,-1190+dx*.38,dy-482,.051*cos(.9*t)-.022);
        g.drawImage(d.b,0,0,1795,489);g.restore();
        put(g,-1160-dx*.86,dy-612,-.084+.017*sin(t*1.23));
        g.drawImage(d.a,0,0,1810,655);g.restore();
        put(g,-1145+dx,dy-514,.086+hit*.037);
        g.drawImage(d.a,0,0,1390,622);g.restore();
        put(g,-1132+dx*1.61,dy-485,.073-.019*cos(t*.81));
        g.drawImage(d.b,0,0,833,681);g.restore();
        g.globalCompositeOperation='lighter';
        const x=-356+106*sin(t*1.67+side*.47)+36*hit,y=dy+22;
        flare(g,hot,x,y,585,195,.57+.2*power);
        flare(g,glow,x,y,333,64,.55+.23*power);
        flare(g,core,x,y,201+power*169,5+power*11,.38+.39*power);
        flare(g,core,x,y,75+power*56,16+power*19,.49+.35*power);
        flare(g,core,x,y,31+power*22,29+power*19,hit*.9);
        if(v.chorus){
          const q=(t*.39+.23*side+4)%1,on=min(1,q*11,(1-q)*8);
          const X=-780+1160*q,Y=dy+14+.108*(X+330);
          flare(g,hot,X,Y,381,159,.9*on);
          flare(g,glow,X,Y,353,33,.98*on);
          flare(g,core,X,Y,241,7,.99*on);
          for(let i=0;i<42;i++){
            const s=d.sparks[i],u=(t*(2.45+s.speed)+s.age)%1,reach=330+280*s.span;
            const a=X-u*reach,b=Y+u*(74+130*s.lift-64*u);
            g.globalAlpha=(1-u)*on*min(1,.57+hit);const line=5+76*u*s.age;
            poly(g,s.tone,a,b,a+line,b-(74+130*s.lift-112*u)*line/reach,a+.62,b+s.size)
          }
        }
        g.restore()
      }
      showers(g,d,t,v,bias,power,heat);
      g.restore()
    }
    return {sunny,fierce};
  }


  // Two little theatres of light. All swells, lifts and drifts are absolute functions of time.
  function SoftVibes(board) {
    'use strict';
    const {sin,cos,abs,min,max,pow,sqrt,exp,floor,PI,round}=Math, TAU=2*PI;
    const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    const hex=Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'));
    const a=(c,o)=>c+hex[round(max(0,min(1,o))*255)];
    const stops=(p,cs)=>{cs.forEach((c,i)=>p.addColorStop(i/(cs.length-1),c));return p};
    const line=(g,x,y,X,Y,...cs)=>stops(g.createLinearGradient(x,y,X,Y),cs);
    const vert=(g,h,...cs)=>line(g,0,0,0,h,...cs);
    // Each halo is a unit disc transformed at draw time. Reuse the exact
    // colour stops (including their original eight-bit alpha) across frames.
    const discs=new Map();
    function radial(g,x,y,w,h,...cs){
      g.save();g.translate(x,y);g.scale(w,h);
      const key=cs.join('|');
      let glow=discs.get(key);
      if(!glow){
        glow=stops(g.createRadialGradient(0,0,0,0,0,1),cs);
        if(discs.size>=1024)discs.delete(discs.keys().next().value);
        discs.set(key,glow)
      }
      g.fillStyle=glow;
      g.fillRect(-1,-1,2,2);g.restore()
    }
    function dot(g,x,y,r,c,h=r,rot=0){
      g.beginPath();g.ellipse(x,y,r,h,rot,0,TAU);g.fillStyle=c;g.fill()
    }
    function pen(g,c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
    function fill(g,c){g.fillStyle=c;g.fill()}
    const mod=(a,b)=>a-b*floor(a/b);
    const smooth=n=>(n=max(0,min(1,n)),n*n*(3-2*n));
    const memory=new Map();
    function layer(key,W,H,art){
      if(memory.has(key))return memory.get(key);
      const cv=board(round(W),round(H)),g=cv.getContext('2d');
      art(g,cv.width,cv.height);if(memory.size>=18)memory.delete(memory.keys().next().value);
      memory.set(key,cv);return cv
    }
    // An uneven, refracting surface high above the bells.
    const seas=[
      ['#060323','#0d0a31','#2d1d60','#1e2362','#1b2864','#6840df','#64caff','#ff87f1','#ffe896'],
      ['#140624','#240c39','#421544','#361446','#592666','#c245a5','#ff9cad','#ff765c','#ffebb2'],
      ['#020e22','#032035','#07364e','#043b5f','#074764','#087dae','#75fff1','#9d93ff','#f9fdae']
    ];
    function ocean(g,W,H,q){
      const R=seed(345),[base,deep,mist,light,bay,iris,blue,rose]=q;
      g.fillStyle=vert(g,H,bay,light,deep,base);g.fillRect(0,0,W,H);
      radial(g,W*.15,H*.52,W*.53,H*.74,a(iris,.34),a(iris,.11),a(iris,0));
      radial(g,W*.80,H*.30,W*.48,H*.72,a(blue,.31),a(iris,.18),a(iris,0));
      radial(g,W*.45,H*.52,W*.39,H*.74,a(base,.78),a(base,.55),a(base,0));
      g.globalCompositeOperation='lighter';
      for(let i=0;i<96;i++){
        const side=R()<.8?1:-1,y=R()*H,x=side===1?W*(.55+R()*.61):W*(R()*.45-.1),r=30+R()*220,c=R()<.68?iris:blue;
        radial(g,x,y,r,r*.75,a(c,.055),a(c,.015),a(c,0))
      }
      for(let j=0;j<320;j++){
        const s=R()<.76,x=W*(s ? .56+R()*.5:-.08+R()*.42),l=H*(.4+R()*.9),ray=R()**3*95+4;
        const X=x+(x-W*(s ? .95:.23))*.6-l*(s ? .30:.20);
        g.beginPath();g.moveTo(x,0);g.lineTo(x+ray,0);g.lineTo(X+ray*2,l);g.lineTo(X,l);
        const c=R()<.72?blue:iris;fill(g,vert(g,l,a(c,.009+R()*.015),a(c,.004),a(c,0)))
      }
      // Soften the rays below the surface before suspending the in-focus flecks.
      const fog=board(round(W/4),round(H/4)),blur=fog.getContext('2d');
      blur.drawImage(g.canvas,0,0,fog.width,fog.height);
      g.globalCompositeOperation='source-over';g.drawImage(fog,0,0,W,H);
      g.globalCompositeOperation='lighter';
      for(let i=0;i<3400;i++){
        const x=R()*W,y=R()*H;
        dot(g,x,y,R()**4*1.35+.19,a(R()<.5?blue:rose,.04+R()**2*.26))
      }
      for(let i=0;i<140;i++){
        const x=R()*W,y=R()*H,r=R()**3*31+2;
        radial(g,x,y,r,r,a(blue,.075),a(iris,.048),a(iris,0))
      }
    }
    // Etched semicircular bell. Radial canals curve around a convex cap.
    function cap(g,q,id){
      const ice=q[6],plum=q[5],silk=q[7],pearl='#fff6f1',R=seed(763+(typeof id==='number'?id:41));
      g.scale(2,2);g.translate(160,166);g.lineJoin='round';g.lineCap='round';
      const p=(u,v)=>{
        const e=sin(v*PI*.5),flute=pow(v,5)*cos(12*PI*u),w=e*(1+.006*flute);
        return [123*u*w-11*(1-v),-118*cos(v*PI*.50)+sqrt(1-u*u)*w*34+4.7*flute-9*pow(u,2)*pow(v,4)]
      };
      g.beginPath();for(let j=0;j<=32;j++)g.lineTo(...p(1,1-j/32));
      for(let j=0;j<=32;j++)g.lineTo(...p(-1,j/32));
      for(let j=0;j<=168;j++)g.lineTo(...p(2*j/168-1,1));g.closePath();
      fill(g,line(g,0,-125,0,39,a(ice,.72),a(plum,.64),a(plum,.34),a(silk,.18),a(ice,.35)));
      pen(g,a(pearl,.66),1.9);g.save();g.clip();g.globalCompositeOperation='lighter';
      radial(g,-34,-104,123,60,a(pearl,.34),a(ice,.16),a(ice,0));
      radial(g,68,-19,116,100,a(silk,.20),a(silk,.04),a(silk,0));
      // Irregular branching capillaries. Tighter spacing toward the rim.
      for(let j=0;j<218;j++){
        const u=sin((j/217-.5)*PI),start=R()*.27,off=R()*PI,main=j%14===0;
        g.beginPath();
        for(let k=0;k<=32;k++){
          const v=start+(1-start)*k/32;
          g.lineTo(...p(u+sin(v*8+off)*.025*(1-u*u),v))
        }
        pen(g,a(j%4===0?pearl:j%3===0?silk:ice,main ? .52:.032+R()*.146),main?1.17:.32+R()*.65)
      }
      for(let i=0;i<1300;i++){
        const u=R()*2-1,v=.11+.89*R(),[x,y]=p(u,v);
        dot(g,x,y,.25+R()**5*1.3,a(R()<.32?silk:pearl,.08+.67*R()**3))
      }
      for(let j=0;j<5;j++){
        g.beginPath();for(let k=0;k<=80;k++)g.lineTo(...p(2*k/80-1,.965-.011*j));
        pen(g,a(j===0?pearl:ice,j===0 ? .85:.19),j===0?1.7:1)
      }
      for(let j=0;j<32;j++){
        const u=sin((j/32-.5)*PI);
        g.beginPath();
        for(let k=0;k<15;k++){
          const v=.72+.017*k;
          g.lineTo(...p(u+.017*sin(k*.54)*(1-u*u),v))
        }
        pen(g,a(j%2?silk:ice,.44),.6)
      }
      g.restore();
      for(let i=0;i<16;i++){
        const [x,y]=p(2*(i+.5)/16-1,1);
        dot(g,x,y,1.3,a(pearl,.82));radial(g,x,y,7,8,a(silk,.5),a(plum,0))
      }
    }
    // Seeded anatomy, computed once per specimen and palette. Motion below
    // still visits every point at its original time, including after a seek.
    const archive=new Map();
    function anatomy(g,idx,q,pal,big,mid){
      const key=pal+':'+idx;
      if(archive.has(key))return archive.get(key);
      const [,,,,,iris,blue,pink,gold]=q,white='#fff7ff',R=seed(422+idx);
      const ct=big?51:mid?24:11,filaments=[],arms=[];
      for(let j=0;j<ct;j++){
        const ang=TAU*(j+.5)/ct,root=cos(ang)*105,cy=sin(ang)*24,ph=R()*5;
        const length=150+R()*296+R()*116;
        const cl=j%5===2?gold:j%3===1?blue:j%4===0?white:pink;
        const start=a(cl,.06+R()*.32),middle=a(cl,.30+R()*.25),end=a(iris,0);
        const width=big ? .47+R()**3*1.45:1.75+R()*1.3;
        filaments.push({ang,root,cy,ph,length,start,middle,end,width})
      }
      for(let j=0;j<(big?4:2);j++){
        const len=197+R()*167,root=(j-(big?1.5:.5))*(big?26:42),n=big?132:26;
        const w=10+R()*10,ph=R()*6,col=j%2?pink:blue;
        const body=vert(g,len,a(col,.12),a(col,.13),a(iris,0));
        const edge=vert(g,len,a(white,.22),a(col,.43),a(iris,0));
        const fold=vert(g,len,a(col,.18),a(col,.20),a(col,0));
        const points=Array.from({length:n+1},(_,i)=>{
          const u=i/n,d=len*u;
          return {u,d,h:w*pow(1-u,.62),y:d+10,wave:7*sin(ph+i*.21)}
        });
        arms.push({root,n,ph,points,body,edge,fold})
      }
      const result={filaments,arms};
      // One slot per animal in the current palette.
      if(archive.size>=15)archive.delete(archive.keys().next().value);
      archive.set(key,result);
      return result
    }
    const ends=new Float64Array(4*133);
    function jelly(g,x,y,z,bend,clock,effort,idx,q,pal,depth=1){
      const [,,,,,iris,blue,pink,gold]=q;
      const big=z>.51,mid=z>.27,stroke=sin(clock);
      const {filaments,arms}=anatomy(g,idx,q,pal,big,mid);
      const current=sin(clock*.4-.5+idx);
      g.save();g.translate(x,y+z*13*cos(clock));g.scale(z,z);g.rotate(bend+.07*sin(clock*.57));
      g.globalAlpha=depth;
      const spread=1.02-.16*stroke-.09*effort,height=1+.09*stroke+.07*effort;
      g.lineCap='round';g.lineJoin='round';
      g.globalCompositeOperation='lighter';
      radial(g,0,-28,236,206,a(blue,.25+effort*.12),a(iris,.19),a(iris,0));
      radial(g,0,142,146,365,a(pink,.125),a(iris,.09),a(iris,0));
      dot(g,0,2,118*spread,a(iris,.24),30);
      // Filaments trail their point of attachment with a traveling bend.
      for(const {ang,root,cy,ph,length,start,middle,end,width} of filaments){
        const len=length*(1+.065*sin(clock-.4+ph));
        const col=line(g,0,0,0,len,start,middle,end);
        g.beginPath();
        const n=big?29:15;
        for(let i=0;i<=n;i++){
          const v=i/n,d=v*len,f=clock-d*.018,wave=sin(f);
          const xx=(root*(1.015-.16*wave-.5*v)+v*(35*sin(f+ph)+22*sin(d*.029+ang+clock))+v*v*(96*current+44*sin(d*.014-clock)))-29*sin(d*.021-clock*.7)*v;
          const yy=cy+d+15*v*wave;
          g.lineTo(xx,yy)
        }
        pen(g,col,width)
      }
      // Reuse a single pair of edge buffers for each pleated arm.
      for(const {root,n,ph,points,body,edge,fold} of arms){
        g.beginPath();
        for(let i=0;i<=n;i++){
          const {u,d,h,y}=points[i],s=clock*.85-d*.026+ph,wave=sin(s);
          const cx=root*(1+.23*wave)+11*wave+12*sin(s*.39+ph)+u*54*sin(clock*.45-d*.012+idx)+u*u*43*current;
          const dX=h*(.69+.40*sin(s*1.3)+.17*cos(s*5)),at=i*4;
          ends[at]=cx-dX*(1+.36*cos(s*7.3));ends[at+1]=y+5*sin(s*5.7);
          ends[at+2]=cx+dX*(1+.43*sin(s*6.4));ends[at+3]=y+5*cos(s*5.4);
          g.lineTo(ends[at],ends[at+1])
        }
        for(let i=n*4;i>=0;i-=4)g.lineTo(ends[i+2],ends[i+3]);
        g.closePath();fill(g,body);pen(g,edge,1.21);
        g.beginPath();for(let i=1;i<n;i++){
          const at=i*4,x=ends[at],y=ends[at+1],px=ends[at-2],py=ends[at-1];
          g.moveTo(x,y);
          g.quadraticCurveTo((x+px)*.5,(y+py)*.5+points[i].wave,px,py)
        }
        pen(g,fold,.72)
      }
      radial(g,0,-7,98,79,a(gold,.43),a(pink,.29),a(iris,0));
      for(let j=0;j<4;j++){
        const a1=j*PI*.5+clock*.16;
        g.save();g.translate(0,-13);g.scale(1,.58);g.rotate(a1);
        g.beginPath();g.ellipse(33,0,26,17,0,0,TAU);
        pen(g,a(pink,.18),9);pen(g,a(gold,.58),2.2);g.restore()
      }
      const bell=layer('dome'+pal,640,460,b=>cap(b,q,pal));
      g.globalCompositeOperation='source-over';g.drawImage(bell,-160*spread,-166*height,320*spread,230*height);
      g.restore()
    }
    function dreamy(g,W,H,t,v){
      const pal=v.palette|0,q=seas[pal],tall=W<H,R=seed(723),effort=.38*v.hit+.46*v.hold+.16*v.energy;
      g.save();g.drawImage(layer('deep'+pal+tall,W,H,(b,w,h)=>ocean(b,w,h,q)),0,0,W,H);
      g.globalCompositeOperation='lighter';
      for(let i=0;i<11;i++){
        const s=.075+R()**2*.29,x=(.04+.92*R())*W+28*sin(t*.30+i),y=mod(R()*(H+370)-t*(7+24*s),H+370)-220;
        const shade=smooth((.29-abs(x/W-.5))/.13)*smooth((.34-abs(y/H-.5))/.16);
        const op=(.14+R()*.32)*(1-.68*shade);
        jelly(g,x,y,s,.55*sin(i*7),t*(1.33+s*.52)+i,effort,i,q,pal,op)
      }
      // At first the little one shelters among the threads. A sustained phrase
      // brings it alongside, one stroke late. In the chorus it leads the ascent.
      const drift=.27*t,arc=sin(PI*v.phase)**2;
      const call=arc*(v.chorus ? .92:.28)+.24*v.hold*arc;
      const px=W*(tall ? .8:.827)+36*cos(drift+1.6),py=H*(tall ? .206:.35)+72*sin(drift+1.9)-19*call;
      const pupil=[...q];pupil[5]=q[7];pupil[6]=q[8];pupil[7]=q[7];
      const catchup=.5-.5*cos(t*.62+.65);
      const cx=px-(tall?184:211)-47*catchup-42*call,cy=py+(tall?212:244)-139*catchup-130*call;
      jelly(g,W*(tall ? .13:.137)+27*sin(drift),H*(tall ? .68:.607)+62*sin(drift-.19)-37*call,tall ? .98:1.06,.38+.13*cos(drift),1.75*t+2.6+.15*call,effort,56,q,pal,.89);
      jelly(g,px,py,tall?1.57:1.79,-.245+.20*sin(drift)-.07*call,1.65*t+.3,effort,23,q,pal);
      // A chain of glimmering bubbles reveals the path taken by the youngster.
      for(let i=0;i<18;i++){
        const u=mod(i/18+t*.31,1),x=cx+u*63*cos(4*u-.75*t),y=cy+u*229;
        const op=(.4+.55*call)*sin(u*PI)*(.6+.4*sin(11*u+1.3*t));
        radial(g,x,y,10,10,a(q[8],op*.64),a(q[7],0));dot(g,x,y,1.4+sin(i*44),a(q[8],op))
      }
      jelly(g,cx,cy,.48,-.17+.46*sin(.59*t+.2)+.17*call,1.65*t-.88+.3*sin(t),effort,45,pupil,'p'+pal,.93);
      jelly(g,W*.062-39*cos(drift),H*(tall ? .17:.19)+50*sin(drift-.19),.54,.12,t*1.52,effort,81,q,pal,.68);
      for(let j=0;j<288;j++){
        const d=R()**3,r=.6+d*2.7,x=R()*W+14*sin(t*.55+R()*6),y=mod(R()*(H+30)-t*(8+29*d),H+30)-15;
        const c=j%4<2?q[8]:j%4===2?q[7]:q[6],o=.22+.78*pow(.5+.5*cos(t*(.67+d)+j),3);
        if(d>.32)radial(g,x,y,4.7*r,4.7*r,a(c,o*.33),a(c,0));
        dot(g,x,y,r*.58,a(c,o*.86))
      }
      g.restore()
    }

    // Last glow on the water. Extensive distance layers are painted once.
    const vesper=[
      ['#151736','#422349','#94435d','#da7168','#ffa16e','#ffca87','#ff9156','#7c3d56','#321e3c','#191631','#ff9753','#ffe8a4'],
      ['#2b142f','#6f223b','#b44438','#e96d39','#ff9d49','#ffcf80','#ffb47c','#8c384c','#522340','#281833','#ff8434','#fff4ba'],
      ['#080e32','#1c2955','#42416e','#875983','#d37489','#ffc19c','#ff9878','#4b3b66','#26244b','#121630','#ff7948','#ffdcac']
    ];
    function lake(g,W,H,q){
      const R=seed(902713),h=.79*H,HH=H-h,c=q[5],warm=q[10],side=q[8];
      g.fillStyle=vert(g,h,q[0],q[1],q[2],q[3],q[4],q[5]);g.fillRect(0,0,W,H);
      radial(g,W*.78,h*.94,.58*W,.42*H,a(c,.72),a(q[4],.25),a(q[4],0));
      // Clouds brushed across the light in ragged shelves. Text remains in the colour wash.
      for(let i=0;i<56;i++){
        const left=R()>.47,k=i/56;
        const x=(left?R()**2*.91:1-R()**2*.87)*W,y=(.03+.865*k)*h,w=(.12+R()*.38)*W,th=(.01+R()*.066)*(1-.84*k)*H;
        const lc=[q[2],q[3],q[4],q[5]][floor(k*3.99)];
        g.save();g.translate(x,y);g.rotate(-.07+.06*k);
        for(let j=0;j<20;j++){
          const d=R()-.5,rr=1.04-abs(d)*1.66,dx=w*d,dy=rr*th*(.32-R()*.94),rw=w*(.04+R()*.24),rh=th*(.20+R()*.46)*rr;
          radial(g,dx,dy+rh*.59,rw*1.35,rh*1.25,a(lc,.065),a(lc,.034),a(lc,0));
          dot(g,dx,dy,rw,a(side,.034),rh);
          if(j%2===0)dot(g,dx,dy+rh*.83,rw*.87,a(lc,.098),rh*.139)
        }
        g.restore()
      }
      for(let i=0;i<950;i++){
        const y=R()**1.5*.66;
        dot(g,R()*W,y*H,.25+R()**4*1.02,a(c,(.68-y)*R()*.76))
      }
      // Silhouettes with receding ridgelines, broken tree tops and islands.
      const tree=(x,y,n,col)=>{
        g.beginPath();g.moveTo(x,y-n);
        for(let i=1;i<7;i++){
          g.lineTo(x+n*(i*.033+R()*.035),y-n*(1-i*.20));g.lineTo(x+n*.064,y-n*(1-i*.17))
        }
        for(let i=6;i>0;i--){
          g.lineTo(x-n*(i*.033+R()*.035),y-n*(1-i*.20));g.lineTo(x-n*.064,y-n*(1-i*.17))
        }g.closePath();fill(g,col)
      };
      for(let i=0;i<6;i++){
        const offset=R()*13,op=.22+.13*i,col=i===0?q[7]:i<3?q[8]:q[9];
        const air=vert(g,h,q[8],col,col,i>3?col:q[7]),ridge=[];
        const dx=2;
        let jitter=0;
        for(let x=-4;x<W+dx*2;x+=dx){
          jitter=jitter*.978+R()-.5;
          const f=x/W,u=sin(9*f+offset)*.54+.25*sin(23*f+offset)+sin(56*f+offset)*.085+sin(73*f+2)*.041+jitter*.033;
          const coast=(.04+.087*abs(f-.58))*(1-i*.078);
          const y=h+H*((i-4.25)*.038+.026-u*coast-abs(f-.56)**2*.38);
          ridge.push([x,y])
        }
        g.globalAlpha=op;
        g.beginPath();g.moveTo(-2,h);for(const r of ridge)g.lineTo(...r);g.lineTo(W+2,h);g.closePath();
        fill(g,air);
        if(i>=2)for(const [x,y] of ridge){
          if(y>h||R()>.56)continue;tree(x,y+3,R()**2*(i-1)*3.2+2,col)
        }
        g.globalAlpha=1;
        if(i<4)radial(g,W*.58,h*(.78+.044*i),.43*W,.07*H,a(q[4],.22),a(q[3],.1),a(q[3],0))
      }
      g.fillStyle=q[9];g.fillRect(0,h-2,W,4);
      for(let i=0;i<46;i++){
        const x=R()*W,y=h-6-R()**2*H*.06,w=R()*22;
        for(let j=0;j<7;j++){
          const dx=x+(R()-.5)*w*2,dy=y+R()*3;
          radial(g,dx,dy,7,5,a(warm,.35),a(warm,0));
          dot(g,dx,dy,R()*.92+.46,a(c,R()*.84+.15),R()+.43)
        }
      }
      // Reflection laid in uneven strips across a dusky violet lake.
      g.fillStyle=vert(g,H,q[7],q[8],q[8],q[9]);g.fillRect(0,h,W,HH);
      for(let i=0;i<HH;i+=1){
        const f=i/HH,j=(R()-.5)*(1+f*32);
        g.globalAlpha=.73-.36*f;
        g.drawImage(g.canvas,0,h-1.6*i-2, W,1.4,-20+j,h+i,W+40,1.23)
      }
      g.globalAlpha=1;
      g.fillStyle=line(g,0,h,0,H,a(q[7],0),a(q[9],.69));g.fillRect(0,h,W,HH);
      for(let i=0;i<2800;i++){
        const x=R()*W,f=R(),y=h+f*HH;
        dot(g,x,y,1+R()**3*29,a(R()>.5?q[3]:q[9],.04+R()*.19),.14+f*R()*.9)
      }
      for(let i=0;i<19;i++){
        const x=R()*W;
        for(let j=0;j<26;j++){
          const f=R()**1.55;
          dot(g,x+(R()-.5)*f*65,h+HH*f*.82,1+R()*6,a(q[5],R()*.55*(1-f)),.25+R()*.61)
        }
      }
      // Foreground bay cuts into the light.
      for(const side of [0,1]){
        g.save();g.translate(side*W,0);if(side)g.scale(-1,1);
        const width=(side ? .142:.263)*W;
        g.beginPath();g.moveTo(0,h+H*.057);
        for(let x=0;x<width;x+=2)g.lineTo(x,h+(.057-.023*x/width)*H+R()*2);
        for(let x=width;x>=0;x-=2)g.lineTo(x,h+(.04-.112*(1-x/width)**1.2)*H-R()*7);fill(g,q[9]);
        for(let j=0;j<260;j++){
          const f=R();tree(width*f,h+(.04-.10*(1-f)**1.2)*H,R()**1.6*(1-f)*H*.124+5,q[9])
        }
        g.restore()
      }
    }
    // Folded mulberry-paper envelope lit through the open base.
    function shade(g,q,id){
      const R=seed(301+id),iron='#66292c',red=id%2===0?'#b82e20':'#d14427',amber=q[10],sun=q[11],peach='#ffd28c';
      g.scale(2,2);g.translate(108,150);g.lineJoin='round';
      const side=(u)=>72+12*sin(PI*u)-22*u*u+.94*cos(11*u);
      const pt=(s,u)=>[side(u)*sin(s),-110+209*u+(-9+u*28)*cos(s)];
      g.beginPath();for(let i=0;i<=36;i++)g.lineTo(...pt((i/36-.5)*PI,0));
      for(let i=0;i<=34;i++)g.lineTo(...pt(PI*.5,i/34));
      for(let i=0;i<=40;i++)g.lineTo(...pt(PI*(.5-i/40),1));
      for(let i=0;i<=34;i++)g.lineTo(...pt(-PI*.5,1-i/34));g.closePath();
      fill(g,line(g,0,-117,0,120,red,'#f25c26',amber,peach,sun));
      pen(g,a(iron,.56),1.2);
      g.save();g.clip();
      radial(g,-4,68,124,165,'#fffed6',a(sun,.71),a(amber,0));
      g.fillStyle=line(g,-82,0,82,0,a(iron,.51),a(red,.19),a(sun,.06),a(amber,.06),a(red,.26),a(iron,.54));g.fillRect(-90,-135,180,270);
      // Tissue fibres, wrinkles, glued folds.
      for(let i=0;i<1450;i++){
        const x=170*R()-85,y=260*R()-125,len=R()**3*12+1;
        dot(g,x,y,len,a(i%2?iron:sun,.024+R()*.059),.17+R()*.69,PI*.49+(R()-.5)*.8)
      }
      for(let i=0;i<94;i++){
        const s=(R()-.5)*PI,ym=R()*.85,l=.1+R()*.4;
        g.beginPath();for(let j=0;j<9;j++){const [x,y]=pt(s,ym+j*l/8);g.lineTo(x+R()*2,y)}
        pen(g,a(i%2?sun:iron,.09+R()*.12),R()+.24)
      }
      for(let i=0;i<11;i++){
        const s=PI*(i/10-.5);
        g.beginPath();for(let j=0;j<=32;j++)g.lineTo(...pt(s,j/32));
        pen(g,a(iron,.14),2.7);pen(g,a(iron,.31),.82);g.translate(1.3,0);pen(g,a(sun,.38),.88);g.translate(-1.3,0)
      }
      for(let i=0;i<11;i++){
        const u=i/10;
        g.beginPath();for(let j=0;j<=50;j++)g.lineTo(...pt(PI*(j/50-.5),u));
        pen(g,a(iron,i%5===0 ? .37:.18),i%5===0?1.21:.57);
        g.translate(0,1.2);pen(g,a(sun,.45),.77);g.translate(0,-1.2)
      }
      // An individually inked flowering sprig, fading where the flame shines through.
      function plum(x,y,s){
        for(let i=0;i<5;i++){
          const t=i*TAU/5+x;
          dot(g,x+cos(t)*s*.56,y+sin(t)*s*.56,s*.51,a(iron,.57),s*.39,t);
          dot(g,x+cos(t)*s*.4,y+sin(t)*s*.4,s*.07,a(peach,.78))
        }dot(g,x,y,s*.16,a(peach,.88))
      }
      function twigs(x,y,th,n,d){
        const X=x+cos(th)*n,Y=y+sin(th)*n;
        g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);pen(g,a(iron,.70),.26+d*.41);
        if(d<5&&R()>.19)plum(X,Y,1.5+R()*5);
        if(d<1)return;
        twigs(X,Y,th+(R()-.54)*.84,n*(.69+R()*.24),d-1);
        if(d>2&&R()>.14)twigs(X,Y,th+(R()>.5?1:-1)*(.49+R()*.50),n*.73,d-2)
      }
      if(id%2){g.scale(-1,1)}twigs(-82,-18,-.43,33,7);twigs(-85,-28,-1.15,27,6);
      if(id%2){g.scale(-1,1)}
      radial(g,0,68,66,100,a('#fffcec',.69),a(sun,.04),a(amber,0));
      g.restore();
      // Overlapping rolled paper lips catch the last direct light.
      g.beginPath();for(let i=0;i<=36;i++)g.lineTo(...pt((i/36-.5)*PI,.018));pen(g,a(iron,.49),2.6);
      for(let j=0;j<20;j++){
        const an=PI*(j/20-.5),bn=an+.05*PI;
        g.beginPath();g.moveTo(...pt(an,.885));g.quadraticCurveTo(...pt((an+bn)*.5,.95),...pt(bn,.885));pen(g,a(iron,.37),.84);
        const [x,y]=pt((an+bn)*.5,.903);dot(g,x,y,.81,'#fff6b8')
      }
      dot(g,0,99,51,iron,18.75);pen(g,a(sun,.82),1);
      dot(g,0,99,47,line(g,0,82,0,116,'#ffb239','#fa6628','#832621'),15.8);
      g.beginPath();g.moveTo(-48,97);g.lineTo(48,100);g.moveTo(0,83);g.lineTo(2,115);pen(g,iron,1.7);
      dot(g,0,99,10,iron,4.6)
    }
    function lantern(g,x,y,r,t,i,q,pal,beat,op=1){
      const s=r/78,k=t*.81+i*2.9,flick=.5+.3*sin(6.7*t+i)+.16*sin(13.45*t+i*3),c=q[10],h=q[11];
      g.save();g.translate(x,y);g.rotate(.102*cos(k)+.049*sin(k*.7));g.scale(s,s);g.globalAlpha=op;
      g.globalCompositeOperation='lighter';
      radial(g,0,24,280,340,a(c,.27+.14*beat),a(c,.12),a(c,.03),a(c,0));
      g.globalCompositeOperation='source-over';
      const paper=layer('paper'+pal+'-'+i%2,432,600,b=>shade(b,q,i%2));
      const image=r>19?paper:layer('far'+pal+'-'+i%2,18,25,b=>{b.imageSmoothingQuality='high';b.drawImage(paper,0,0,18,25)});
      g.drawImage(image,-108,-150,216,300);
      g.globalCompositeOperation='lighter';
      radial(g,0,52,84,150,a(h,.07+.11*beat+.056*flick),a(c,.026),a(c,0));
      radial(g,1,93,61,44,a(h,.62+.27*flick),a(c,.25),a(c,0));
      dot(g,1,93,4.5,'#fff2b0',3+flick*5,.18*cos(k));
      g.restore()
    }
    // Ink-red silk ties. The two lanterns take turns towing a loop of thread.
    function tie(x,y,r,t,i,side){
      const scale=r/78,k=t*.81+i*2.9,angle=.102*cos(k)+.049*sin(k*.7);
      return [x+scale*(44*side*cos(angle)-103*sin(angle)),y+scale*(44*side*sin(angle)+103*cos(angle))]
    }
    function wishes(g,start,end,t,q,c){
      const [x,y]=start,[X,Y]=end;
      const lo=max(y,Y)+60+26*cos(t*.9)+32*c,wind=29*cos(t*.77);
      g.save();
      g.beginPath();g.moveTo(x,y);
      g.bezierCurveTo(x+wind,lo+40,X+wind,lo+25,X,Y);
      pen(g,'#88272b',2.45);
      g.translate(-.41,-.5);pen(g,'#ffb470',.93);g.translate(.41,.5);
      const px=.50*(x+X)+.75*wind,py=(y+Y)*.125+lo*.75+24.4;
      g.translate(px,py);g.rotate(-.16*sin(t*1.41)+.06*wind/10);
      for(const dir of [-1,1]){
        g.beginPath();g.moveTo(0,0);
        g.bezierCurveTo(10*dir,-7,dir*22,12,0,0);pen(g,'#bb2421',2.4);
        const shift=9*sin(t*1.9+dir)+8*dir;
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(shift*.65,10,shift+7,17,shift,28+dir*6);
        pen(g,'#a72f21',2.6);pen(g,'#fa6027',1)
      }
      dot(g,0,2,3,q[11]);
      g.globalCompositeOperation='lighter';radial(g,0,0,26,26,a(q[10],.24+.32*c),a(q[10],0));
      g.restore()
    }
    // Fragments of the three closest lamps, seen through the crossing ripples.
    let ripples;
    function fragments(){
      const R=seed(8181);
      return Array.from({length:68},()=>{
        const f=R();
        return {f,rate:1.9+R(),offset:(R()-.5)*.81,spread:.5+f*.79,wobble:.4*sin(8*f),ease:smooth(f*3.1),size:.026+R()**2*.18}
      })
    }
    function glimmer(g,x,y,H,q,t,r,strength){
      const w=r*.94,start=H*(.863+.026*(.54-y/H)),h=H*.16;
      ripples ||= fragments();
      g.save();
      g.globalCompositeOperation='lighter';
      const base=H*.968;
      radial(g,x,base,w,h*.75,a(q[10],.24*strength),a(q[10],.099*strength),a(q[10],0));
      for(let j=0;j<68;j++){
        const {f,rate,offset,spread,wobble,ease,size}=ripples[j];
        const a1=t*rate+j*4.86,xx=x+w*(offset+sin(a1)*.067)*spread,yy=start+h*f+3*sin(a1+f*10);
        const u=.5+.5*cos(a1+wobble),op=strength*(.1+.4*u)*ease;
        dot(g,xx,yy,size*w,a(j%6===0?q[11]:q[10],op),.25+u*.88,.04*sin(a1))
      }
      g.restore()
    }
    function tender(g,W,H,t,v){
      const tall=H>W,pal=v.palette|0,q=vesper[pal],R=seed(9237),beat=.64*v.hit+.28*v.hold+.08*v.energy;
      g.save();
      g.drawImage(layer('lake'+pal+tall,W,H,(b,w,h)=>lake(b,w,h,q)),0,0,W,H);
      const water=H*.79;
      g.globalCompositeOperation='lighter';
      for(let i=0;i<185;i++){
        const f=R()**1.47,dx=(R()-.5)*(.35+f)*218;
        const u=.5+.5*cos(t*(1.71+R())+i),x=W*[.26,.59,.79,.86][i%4]+dx+7*sin(t*1.1+i);
        dot(g,x,water+H*.204*f+1.2*cos(i+t),1+R()*9+u*3,a(q[10],.38*u*(1-.82*f)),.38+R()*.54)
      }
      g.globalCompositeOperation='source-over';
      for(let i=0;i<93;i++){
        const p=R()**2,r=1.26+7*p,dx=R()*W,x=dx+11*sin(.36*t+i),u=mod(R()+(5+15*p)*t/H,1);
        const y=water-.05*H-H*.82*u;
        const quiet=smooth((.32-abs(x/W-.5))/.13)*smooth((.25-abs(y/H-.49))/.13);
        const op=(.88-.69*quiet)*min(1,u*7);
        if(y<-4*r)continue;
        if(r>4.1)lantern(g,x,y,r,t,i,q,pal,beat,op);
        else{
          radial(g,x,y,4.2*r,5.1*r,a(q[10],.72*op),a(q[10],.17*op),a(q[10],0));
          dot(g,x,y,r*.84,a(q[11],op),r*1.26)
        }
      }
      const sw=t*.25;
      for(let i=0;i<12;i++){
        const z=R(),r=8+z*16,x=(i%2 ? .77+.22*R():.22*R())*W+28*sin(sw+i*7);
        const u=mod(R()+t*(14+z*15)/H,1),y=H*(.772-.89*u);
        lantern(g,x,y,r,t,i,q,pal,beat,min(.92,u*12))
      }
      // The nearest lanterns rise together as the camera drifts with them.
      const drift=.27*t,arc=sin(PI*v.phase)**2;
      const close=(v.chorus ? .92:.29)*arc+.18*v.hold*arc;
      const x=W*(tall ? .113:.147)+24*sin(sw+.7),y=H*(tall ? .643:.538)+H*.096*cos(drift+.8)-18*close;
      const r=tall?74:77,pairSize=tall?36:39;
      const X=x+(tall?157:181)+23*sin(.57*t+.6)-(tall?18:32)*close;
      const Y=y+64+59*cos(drift+.51)-74*close;
      const x3=W*(tall ? .824:.864)+35*cos(sw+.58),y3=H*(tall ? .194:.294)+H*.099*cos(drift+1.48);
      glimmer(g,x,y,H,q,t,r,.63+.18*beat);
      glimmer(g,X,Y,H,q,t+3,pairSize,.31+.29*close);
      glimmer(g,x3,y3,H,q,t+5,tall?110:117,.56+.22*beat);
      lantern(g,W*.31+17*cos(sw),H*.183+H*.079*sin(drift+.4),tall?27:29,t,6,q,pal,beat);
      lantern(g,W*.73+21*sin(sw),H*.669+H*.046*cos(drift+2.67),tall?33:39,t,9,q,pal,beat);
      wishes(g,tie(x,y,r,t,15,1),tie(X,Y,pairSize,t,12,-1),t,q,close);
      lantern(g,X,Y,pairSize,t,12,q,pal,beat);
      lantern(g,x,y,r,t,15,q,pal,beat);
      lantern(g,x3,y3,tall?110:117,t,24,q,pal,beat);
      for(let i=0;i<74;i++){
        const px=R()*W,py=mod(R()*(H+80)-t*R()*22,H+80)-40,sz=.7+R()**4*2.9;
        const x=px+14*cos(i+t*.48),o=(.53+.45*sin(i+t))*R();
        radial(g,x,py,sz*5,sz*5,a(q[10],o*.54),a(q[10],0));
        dot(g,x,py,sz,a(q[11],o))
      }
      g.restore()
    }
    return {dreamy,tender}
  }

  // Instantiate only the active family. A change of atmosphere releases the old textures.
  const families = {
    sad: NightVibes, dark: NightVibes, sultry: NightVibes,
    party: PopVibes, flirty: PopVibes, sunny: FireVibes,
    fierce: FireVibes, dreamy: SoftVibes, tender: SoftVibes,
  };
  const supports = key => Object.hasOwn(families, key);
  const paint = (key, board) => supports(key) ? families[key](board)[key] : null;
  paint.supports = supports;
  return paint;
})();
