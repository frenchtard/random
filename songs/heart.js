// Mac DeMarco · No Other Heart · ROOM FOR TWO
Show.tailor((kit) => {
  "use strict";
  const { TAU, clamp, board } = kit;
  const { abs, sin, cos, exp, PI, min, max, sqrt } = Math;
  const smooth = (v) => (v = clamp(v), v * v * (3 - 2 * v));
  const fract = (x) => x - Math.floor(x);
  const rand = (i) => fract(sin(72.14 * i + 1.21) * 51782);
  const says = kit.says || ((w) => w.sung ?? w.text);
  const meant = kit.meant || ((w) => w.yours ? says(w) : w.part || w.text);
  function paint(g, fill, stroke, weight) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = weight; g.strokeStyle = stroke; g.stroke(); }
  }
  function rect(g, c, x, y, w, h) {
    g.fillStyle = c; g.fillRect(x, y, w, h);
  }
  function frame(g, x, y, w, h, r, c, line, px) {
    g.beginPath(); g.roundRect(x, y, w, h, r); paint(g, c, line, px);
  }
  function oval(g, x, y, w, h, a, fill, line, px) {
    g.beginPath(); g.ellipse(x, y, w, h, a, 0, TAU);
    paint(g, fill, line, px);
  }
  function disc(g, x, y, r, c) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); paint(g, c);
  }
  function wire(g, c, w, ...xy) {
    g.beginPath(); g.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    paint(g, null, c, w);
  }
  function palette(f, colors) {
    colors.forEach((c, i) => Array.isArray(c) ? f.addColorStop(...c) : f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  const shade = (g, y, h, ...c) => palette(g.createLinearGradient(0, y, 0, y + h), c);
  const side = (g, x, w, ...c) => palette(g.createLinearGradient(x, 0, x + w, 0), c);
  const pool = (g, x, y, r, ...c) => palette(g.createRadialGradient(x, y, 0, x, y, r), c);
  function halo(g, x, y, r, c) {
    if (r > 0) rect(g, pool(g, x, y, r, c, c.slice(0, 7) + "00"), x - r, y - r, r * 2, r * 2);
  }
  function glint(g, x, y, d, c = "#ffffff", a = 0, ratio = 0.64) {
    if (d < 0.1) return;
    g.save(); g.translate(x, y); g.rotate(a);
    halo(g, 0, 0, d * 0.8, c + "61");
    g.scale(d * ratio, d);
    g.beginPath(); g.moveTo(0, -1);
    g.bezierCurveTo(0.06, -0.084, 0.08, -0.048, 1, 0);
    g.bezierCurveTo(0.08, 0.048, 0.06, 0.084, 0, 1);
    g.bezierCurveTo(-0.06, 0.084, -0.08, 0.048, -1, 0);
    g.bezierCurveTo(-0.08, -0.048, -0.06, -0.084, 0, -1);
    paint(g, c); g.restore();
  }

  const cream = "#ffedc5", carbon = "#132736";
  function heart(g, x, y, d, fill, line, px = 1) {
    g.beginPath(); g.moveTo(x, y - .27*d);
    g.bezierCurveTo(x + .37*d, y - .8*d, x + .96*d, y - .18*d, x, y + .49*d);
    g.bezierCurveTo(x - .96*d, y - .18*d, x - .37*d, y - .8*d, x, y - .27*d);
    paint(g, fill,line,px);
  }
  function star(g, x,y,d,angle,c,points=8,depth=.68) {
    g.beginPath();
    for(let i=0;i<points*2;i++){
      const a=angle+i*PI/points, r=i%2 ? d*depth:d;
      g.lineTo(x+r*cos(a),y+r*sin(a));
    }
    g.closePath();paint(g,c);
  }
  function poly(g,c,...xy) {
    g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.closePath();g.fillStyle=c;g.fill();
  }
  const vermilion="#ed3e29", gold="#ffb33d", navy="#142e3c", lagoon="#229f9a", peach="#ff9765";
  // Three inks recur throughout the motel, from its sign and key tags to
  // the bellhop's uniform. The paper stays still even during a camera push.
  const teal="#097777", red=vermilion, butter="#ffce61", rust="#b32f2b";
  function palm(g,x,y,h,s,t,c){
    g.save();g.translate(x,y);g.scale(s*h/200,h/200);
    g.beginPath();g.moveTo(-7,0);g.quadraticCurveTo(11,-81,48,-195);
    g.lineTo(53,-195);g.quadraticCurveTo(22,-82,8,0);g.closePath();paint(g,c);
    g.translate(50,-191);
    for(let i=0;i<10;i++){
      g.save();g.rotate(i*.604+.065*sin(t*2+i));g.scale(.73+.24*rand(i),1);
      g.beginPath();g.moveTo(0,0);
      g.quadraticCurveTo(37,-34,86,10);
      for(let j=8;j>0;j--){
        const v=j/9;
        g.lineTo(j*9,13-43*v*(1-v)+v*3);
        g.lineTo(j*9-5,2-43*v*(1-v));
      }
      g.closePath();paint(g,c);g.restore();
    }
    disc(g,0,0,8,c);g.restore();
  }
  function strand(g,W,H,t,k,n){
    const dark=n%3===2, sun=n%3===1,S=min(W,H);
    const sky=dark?["#0c2036","#13485e","#287f87","#ff9175"]:
      sun?["#ee4232","#ff7046","#ffb65e","#ffe3a2"]:["#198d9a","#70d4bf","#ffe49f","#ff8757"];
    rect(g,shade(g,0,H*.88,...sky),0,0,W,H);
    const x=W*(.72-.11*k),y=H*(dark?.16:.68-.086*k);
    halo(g,x,y,S*.54,dark?"#fff0c692":"#ffe991ad");
    disc(g,x,y,S*(dark?.075:.247),cream);
    if(dark)disc(g,x+S*.031,y-S*.016,S*.069,"#204e63");
    for(let i=0;i<21;i++){
      const v=rand(i+9)*.74+.056,a=fract(rand(i+6)+t*.017);
      if(dark)glint(g,a*W,v*H,(.011+.01*cos(i*3+t*3))*S,cream,.07);
      else oval(g,(a*1.53-.27)*W,H*v,S*(.06+.29*rand(i+4)),S*(.001+.006*rand(i)),0,"#fff4c772");
    }
    for(let i=0;i<3;i++){
      const b=fract(t*.057+.043*i+.3),py=H*(.114+.018*sin(i*4)),f=3*cos(t*5-i*2);
      g.save();g.translate((b*1.4-.2)*W,py);g.scale(S/390,S/390);
      g.beginPath();g.moveTo(-11,f);g.quadraticCurveTo(-5,-5,0,2);g.quadraticCurveTo(5,-5,11,f);
      paint(g,null,dark?peach:navy,1.45);g.restore();
    }
    const line=dark?"#0c2433":"#185060",sea=H*.819;
    for(let i=0;i<2;i++)palm(g,i?W*.97:W*.035,sea,H*(i?.69:.64),i?-1:1,t+i,line);
    rect(g,shade(g,sea,H-sea,teal,navy),0,sea,W,H-sea);
    for(let i=0;i<112;i++){
      const h=fract(rand(i+10)+t*.024);
      rect(g,i%3?"#ffbb6e7c":"#82cec89e",(rand(i*3)-.045)*W+S*.011*sin(t*4+i),sea+(H-sea)*h*h,S*(.036+.126*rand(i+84)),.7+1.4*h);
    }
    // A row of sliding doors in reflected afternoon light.
    for(const dir of [-1,1]){
      g.save();g.translate(dir>0?0:W,H*.82);g.scale(dir,1);
      const w=W*.357,h=S*.152;
      rect(g,line,0,-h,w,h);rect(g,dark?rust:vermilion,0,-h,w,h*.16);
      rect(g,cream,0,-h,w,2);
      for(let i=0;i<5;i++){
        const a=i*w/5,b=w/5;
        rect(g,i===2?gold:dark?"#122838":"#4f9992",a+b*.12,-h*.7,b*.71,.51*h);
        rect(g,navy,a+b*.52,-h*.7,1,.54*h);rect(g,dark?peach:cream,a,-h*.82,b*.06,h*.82);
        if(i===2)rect(g,"#fff5b34a",a,1,b*.76,h*.48);
      }
      rect(g,navy,0,-.055*h,w,h*.066);g.restore();
    }
  }
  function boardPose(g,W,H,t,u){
    const wide=W>1.15*H;
    const w=wide?534:353,h=wide?173:274;
    const s=min(W*.902/w,H*(wide?.44:.495)/h)*(.971+.042*smooth(u));
    g.translate(W*.497,H*(wide?.494:.474)+min(W,H)*.005*sin(t*1.6));
    g.scale(s,s);g.rotate(-.061);
    return {w,h};
  }
  function sign(g,W,H,t,u,hit,n){
    const dark=n%3===2;
    strand(g,W,H,t,u,n);
    g.save();
    const {w,h}=boardPose(g,W,H,t,u),x=-w/2,y=-h/2;
    const edge=dark?"#42c6b7":gold;
    for(const i of [-1,1]){
      const a=i*w*.283;
      rect(g,navy,a-9,h*.31,18,4*H+1000);
      rect(g,teal,a-6,h*.31,4,4*H+1000);
    }
    const bulbs=(sx,sy,ex,ey,num)=>{
      for(let j=0;j<=num;j++){
        const a=sx+(ex-sx)*j/num,b=sy+(ey-sy)*j/num,lit=(j+Math.floor(t*8))%4!==0;
        disc(g,a,b,3.8,lit?"#fffbc9":"#7f3331");
        if(lit&&dark)halo(g,a,b,11,"#ffbe5587");
      }
    };
    frame(g,x-1,y+10,w+5,h+2,29,navy,navy,5);
    frame(g,x,y,w,h,24,vermilion,navy,3);
    frame(g,x+12,y+12,w-24,h-24,16,dark?"#102138":"#154454",edge,3.3);
    for(const i of [-1,1]){
      bulbs(x+25,i*(h*.5-6.8),-x-25,i*(h*.5-6.8),Math.floor(w/17));
      bulbs(i*(w/2-6.8),y+23,i*(w/2-6.8),-y-23,Math.floor(h/18));
    }
    // Two glowing hearts share a crown. On the last visit one stays off.
    const d=min(h*.31,74);
    for(let i of [-1,1]){
      const b=n%3===2&&i===1;
      g.save();g.translate(d*i*.423,y-d*.307);g.rotate(i*.28);
      const v=d*(1+.07*sin(t*3+i)+.105*hit);
      heart(g,0,2,v*1.19,navy,navy,5);
      heart(g,0,0,v,b?navy:rust,b?"#98634e":"#ff5136",7);
      if(!b){
        halo(g,0,0,d*.84,"#ff4025ad");
        heart(g,0,0,v,null,"#ffe5a0",3);
        glint(g,-.26*v,-.31*v,14+4*sin(3*t),cream);
      }
      g.restore();
    }
    g.translate(-w*.035,-y+22);
    const a=w*.36,tip=a+26;
    g.beginPath();g.moveTo(-a,-13);g.lineTo(a-12,-13);g.lineTo(a-11,-30);
    g.lineTo(tip,0);g.lineTo(a-11,30);g.lineTo(a-11,13);g.lineTo(-a,13);
    g.closePath();paint(g,vermilion,navy,4);
    bulbs(-a+10,0,a+7,0,15);
    g.restore();
  }
  function shutters(g,W,H,t,u,hit,n){
    sign(g,W,H,t,u,0,2);
    // The last guest is asleep on one of two pillows. Only his hat
    // occupies the other side. The two bulbs above stay mismatched.
    g.save();
    const {w,h}=boardPose(g,W,H,t,u);
    const k=min(w/333,h/201);
    g.scale(k,k);
    const breathe=sin(3*t);
    for(const d of [-1,1]){
      g.save();g.translate(71*d,2);g.rotate(d*.077);
      frame(g,-64,-61,128,134,29,"#091e2d",navy,3);
      frame(g,-65,-68,130,131,26,shade(g,-60,118,cream,"#ffd993","#de9962"),navy,3.8);
      frame(g,-59,-62,118,119,24,null,"#ca8851",1.3);
      for(let j=0;j<4;j++)for(const r of [-1,1]){
        wire(g,"#b5644066",1.7,r*61,-37+j*22,r*(55-rand(j+3)*11),-34+j*22);
      }
      if(d<0){
        g.rotate(-.166);g.scale(1-.014*breathe,1+.026*breathe);
        heart(g,0,9,108,"#4d1f2c56");
        heart(g,0,0,105,shade(g,-54,104,"#ff6c45",red,"#a91e2e"),navy,4);
        oval(g,-30,-27,10,4,-.54,"#fff2bb");
        for(const x of [-15,15]){
          g.beginPath();g.moveTo(x-9,-10);g.quadraticCurveTo(x,-1,x+9,-10);
          paint(g,null,navy,3.2);
        }
        oval(g,0,10,3.2,3.7+.8*breathe,0,navy);
        g.rotate(.166);
        for(let j=0;j<3;j++){
          const a=fract(t*.42+j/3);
          g.save();g.globalAlpha*=sin(a*PI);
          glint(g,7+34*a,-48-52*a,5+7*a,cream,.36*a);g.restore();
        }
      }else{
        g.rotate(.294);
        oval(g,0,17,40,9,0,"#87482a6b");
        oval(g,3,11,40,8,0,navy);
        frame(g,-29,-19,58,31,6,navy,navy,3);
        rect(g,red,-27,-13,54,13);
        wire(g,butter,2,-27,-12,27,-12);wire(g,butter,2,-27,1,27,1);
        oval(g,0,-18,28,5,0,teal,navy,3);
        heart(g,5,-6,13,butter,navy);
      }
      g.restore();
    }
    g.restore();
    const amount=smooth((u-.43)/.48);
    for(let i=0;i<13;i++){
      const a=H*i/13,b=H/13;
      const v=clamp(amount*1.25-i*.019);
      if(!v)continue;
      rect(g,"#0c202a",0,a,W,(b+2)*v);rect(g,"#1b3642",0,a,W,v*(1-amount)*b*.12);
    }
  }
  function wallpaper(g,W,H,t,colors,s=.32){
    const R=min(W,H),v=R*.076;
    rect(g,colors[0],0,0,W,H);
    g.save();g.translate(W*.5,H*.5);g.rotate(s);
    const d=Math.hypot(W,H)*.56;
    for(let i=-Math.ceil(d/v)-1;i<d/v+1;i++){
      const x=v*(i+.33*sin(t*.71));
      rect(g,colors[1],x,-d,v*.37,2*d);rect(g,colors[2],x+v*.49,-d,v*.066,2*d);
    }
    g.restore();
  }
  function tagPose(g,W,H,t,u){
    const wide=W>1.15*H;
    const z=min(W/(wide?687:398),H/(wide?446:638));
    g.translate(W*(wide?.60:.555),H*(wide?.104:.154));
    g.scale(z,z);g.rotate(-.08+.088*sin(t*2.15)-.12*exp(-u*4)*cos(u*8));
  }
  function checkIn(g,W,H,t,u,hit,n){
    const late=n%2;
    wallpaper(g,W,H,t,late?["#114352","#103a4b","#27767b"]:["#ffc674","#ffb65f","#fff0bf"],0);
    g.save();tagPose(g,W,H,t,u);
    const brass=(x,w)=>side(g,x,w,"#9f511f","#ffbd3e","#fffaaf","#f5ac33","#985a23","#ffbf40");
    const wide=W>1.15*H,y=wide?211:259;
    const roll=.66+.075*sin(t*2.15-.45)+hit*.034;
    // The ends of the loop follow the two holes as the key swings.
    const tip=y-(wide?155:191)+26;
    const ax=-13*cos(roll)-54*sin(roll),ay=-13*sin(roll)+54*cos(roll);
    const chain=()=>{
      g.beginPath();g.moveTo(ax,ay);
      g.bezierCurveTo(ax-6,-90,105,-62,41,tip-28);
      g.quadraticCurveTo(23,tip,0,tip);
    };
    g.beginPath();g.moveTo(0,tip);g.quadraticCurveTo(ax,tip-2,ax,ay);paint(g,null,navy,8);
    paint(g,null,brass(-50,90),5);
    for(let j=0;j<2;j++){
      g.save();
      if(!j){g.translate(19,22);g.globalAlpha*=.25;}
      const shadow=!j;
      g.save();g.rotate(roll);
      g.translate(-14,38);
      // A brass room key with a crown of notches cut out of its blade.
      const k=wide?273:319;
      const path=()=>{
        g.beginPath();g.moveTo(-44,28);g.lineTo(-51,68);g.lineTo(-33,91);g.lineTo(-17,96);
        g.lineTo(-17,k-8);g.lineTo(1,k+7);g.lineTo(18,k-6);
        for(let i=0;i<5;i++){
          const a=k-6-21*i;
          g.lineTo(i%2?-1:6,a-8);g.lineTo(19,a-19);
        }
        g.lineTo(21,94);g.lineTo(39,87);g.lineTo(52,58);g.lineTo(43,27);
        g.bezierCurveTo(22,-6,-22,-9,-44,28);g.closePath();
      };
      path();paint(g,shadow?navy:brass(-63,121),navy,4);
      if(!shadow){
        wire(g,rust,3,-8,104,-8,k-13);wire(g,cream,2,-11,110,-11,k-15);
        heart(g,0,55,43,navy,"#fff8c6",2.4);disc(g,1,16,7,navy);
        glint(g,-35,32,14+7*cos(t*4),cream);
      }
      g.restore();
      g.save();g.translate(0,y);
      const h=wide?155:191;
      const shape=()=>{
        g.beginPath();g.moveTo(0,-h);g.bezierCurveTo(26,-h,128,-74,128,0);
        g.bezierCurveTo(128,74,26,h,0,h);g.bezierCurveTo(-26,h,-128,74,-128,0);
        g.bezierCurveTo(-128,-74,-26,-h,0,-h);g.closePath();
      };
      shape();paint(g,shadow?navy:late?lagoon:vermilion,navy,7);
      if(!shadow){
        g.save();g.scale(.944,.955);shape();paint(g,null,cream,2.4);g.restore();
        g.save();g.scale(.901,.92);shape();paint(g,null,"#ffcf858c",1.3);g.restore();
        disc(g,0,-h+26,12,gold);disc(g,0,-h+26,7,navy);
        const yy=h*.65;
        heart(g,0,yy,37+hit*4,cream);glint(g,0,-h*.587,12+4*cos(t*4),cream);
        for(const d of [-1,1])wire(g,cream,2,d*24,yy,d*36,yy);
      }
      g.restore();
      g.restore();
    }
    g.lineCap="round";
    chain();paint(g,null,navy,9);paint(g,null,brass(-55,110),5.4);
    glint(g,45,2,12+6*sin(3*t),cream);
    g.restore();
  }
  function sparks(g,W,H,t,u,hit,n){
    const wide=W>H*1.15;
    const k=min(H/(wide?360:598),W/(wide?688:375));
    const a=wide?W*.73:W*.5,b=wide?H*.59:H*.38;
    rect(g,shade(g,0,H,"#142c3c","#173a46","#261d2a","#301623"),0,0,W,H);
    for(let j=0;j<36;j++)glint(g,rand(j+1)*W,fract(rand(j+6)-t*.037)*H,(2+3*sin(j+t*2))*k,gold);
    g.save();g.translate(a,b);g.scale(k,k);g.rotate(.086);
    const extinguish=n%2===1,lit=extinguish?1-smooth((u-.39)/.16):smooth(u*7.5);
    halo(g,-49,-82,259*lit,"#fc381986");
    for(let i of [1,-1]){
      g.save();g.translate(i*10,100);g.rotate(i*.267);
      const on=i<0?lit:extinguish?0:1-smooth((u-.37)/.19);
      const x=0,y=-165;
      g.rotate(.034*sin(t*2+i));
      rect(g,side(g,-7,14,"#d39044","#ffd889","#ffbf62","#965232"),-7,y,14,203);
      rect(g,shade(g,y+8,63,"#3d1a26","#894123","#68241a00"),-7,y+6,14,63);
      oval(g,0,y,12,18,0,i===1&&on<.5?"#35202c":red,"#e57946",1);
      const flick=.69*sin(t*5+i)+.31*cos(t*11);
      if(on>.01){
        g.save();g.translate(0,y);g.scale(on*(.92+hit*.155),on*(.78+.086*flick+hit*.21));
        halo(g,0,-43,159,"#ffab25d9");
        const flame=(c,s)=>{
          g.save();g.scale(s,s);g.beginPath();g.moveTo(-1,12);
          g.bezierCurveTo(-75,-15,-24,-81,14+28*flick,-142);
          g.bezierCurveTo(10+5*flick,-65,88,-35,21,5);
          g.quadraticCurveTo(9,12,-1,12);paint(g,c);g.restore();
        };
        flame("#ff4522",1.07);flame("#ffae28",.88);flame("#fff7b5",.65);
        heart(g,1,-17,32,red);g.restore();
      }
      if(on<.92&&(i>0||extinguish))for(let j=0;j<3;j++){
        g.save();g.globalAlpha=(1-on)*(.27-j*.06);
        g.beginPath();g.moveTo(x,y-13);
        for(let l=0;l<=39;l++)g.lineTo((5+l*.62)*sin(t*3-l*.27+j*.38),y-13-l*5);
        paint(g,null,cream,j+1);g.restore();
      }
      g.restore();
    }
    frame(g,-131,89,262,74,4,"#9e3029",navy,4);rect(g,red,-124,90,248,50);
    rect(g,cream,-131,108,262,36);rect(g,navy,-131,115,262,22);
    for(let i=0;i<47;i++)wire(g,"#ffe5a97d",1.6,i*5.45-131,136,i*5.45-121,116);
    heart(g,0,119,50,red,cream,2);
    g.restore();
  }
  // On the return the handset leaves the cradle. Calculate the cord socket
  // from that same rotation so it never parts company with the receiver.
  const callPaths=new Map();
  function telephone(g,W,H,t,u,hit,n,count){
    const wide=W>1.15*H,dusk=n%3===2,pickup=n%3===1,
      unit=min(W/(wide?832:394),H/(wide?461:696)),
      red="#f13b26",wine="#8a1d24",maroon="#4e1723",milk="#ffedc5",
      bright="#ff8051",ink="#112736",sun=dusk?"#ff924b":"#ffe9a7";
    const ring=(pickup?.13:1)*(.13+.77*max(0,sin(t*7.1))+.4*hit);
    const lift=pickup?smooth((u-.04)*2.1):0,roll=.022*ring*sin(t*49);
    const a=roll*2+lift*(-.24+.074*cos(5*t));
    const dx=16*lift+1.9*cos(47*t)*ring,dy=-81-abs(9.6*ring*cos(28*t))-lift*(75+6*sin(4*t));
    const sx=dx-130*cos(a)-10*sin(a),sy=dy-130*sin(a)+10*cos(a);
    function cut(d,c,s,w=2.65){
      if(!callPaths.has(d))callPaths.set(d,new Path2D(d));
      const p=callPaths.get(d);
      if(c){g.fillStyle=c;g.fill(p)}
      if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
    }
    g.save();g.lineCap=g.lineJoin="round";
    rect(g,dusk?shade(g,0,H,"#142638","#225962","#13333e"):shade(g,0,H,"#f8df99","#93dcc4","#238d91"),0,0,W,H);
    // Warm shafts of light from the blinds rake across the nightstand.
    const S=min(W,H);
    for(let i=-6;i<16;i++){
      const y=S*(i*.21+.047*cos(t*.85)+u*.063),h=.118*S;
      poly(g,dusk?"#7ed2b322":"#fff2c467",0,y,W,y-.35*W,W,y-.35*W+h,0,y+h);
    }
    g.translate(W*(wide?.748:.521),H*(wide?.574:.703));
    g.scale(unit,unit);g.rotate(-.128+roll);
    // A hard pool of ink is the contact print beneath the phone.
    cut("M-126 43 L74 24 L214 104 Q230 119 188 130 L-34 154 Q-74 159 -106 124 L-144 86 Z",dusk?"#0c1826":"#134958");
    cut("M-105 70 L127 70 L164 111 L-93 129 Z",ink);
    g.save();g.translate(sx,sy);
    g.beginPath();g.moveTo(5,0);g.bezierCurveTo(-34,-8,-39,19,-39,47);paint(g,null,ink,9);
    g.restore();
    // Coil hangs from the receiver and loops back under the base.
    g.beginPath();g.moveTo(sx-39,sy+47);
    for(let i=1;i<=29*14;i++){
      const k=i/(29*14),r=k*29*TAU;
      const x=(sx-39)*(1-k)-176*k+89*k**4;
      const y=(sy+47)*(1-k)+157*k+132*k**3-192*k**6;
      g.lineTo(x+10.9*sin(r),y+6.6*cos(r)-6.6);
    }
    paint(g,null,ink,5.3);paint(g,null,"#49848b",1.3);
    // The moulded plinth, top shell and two pairs of hooks.
    cut("M-147 71 L-143 102 Q-139 115 -117 117 H120 Q145 116 147 100 L148 71Z",maroon,ink,4);
    cut("M-91 -55 L-54 -72 H69 L100 -53 L147 63 Q156 91 120 96 H-117 Q-156 94 -146 64Z",shade(g,-60,162,"#ff9861",red,red,"#c42326"),ink,4);
    cut("M-91 -55 L-43 -72 L-84 -41 L-118 58 Q-126 77 -96 92 L-120 94 Q-154 89 -144 64Z",bright);
    cut("M45 -68 L100 -53 L145 62 Q153 87 126 92 H103 Q124 82 114 54 L82 -38Z",wine);
    cut("M-137 84 Q-105 100 132 90",null,"#ff8b52",2.4);
    cut("M-127 46 L-108 -5 Q-104 -11 -107 11 L-124 51Z",milk);
    for(const dir of [-1,1]){
      g.save();g.scale(dir,1);
      cut("M43 -32 L47 -74 Q47 -90 62 -86 L75 -60 H99 Q117 -60 119 -47 L117 -35 Q107 -21 47 -26Z",wine,ink);
      frame(g,51,-82,11,29,4,milk,ink,2);
      g.restore();
    }
    // Ivory dial with a dark revolving finger plate and brass stop.
    g.save();g.translate(0,19);g.scale(1,.86);
    disc(g,0,6,80,maroon);disc(g,0,0,79,ink);
    disc(g,0,0,76,shade(g,-73,154,milk,"#ffc669","#ffe6af"));
    disc(g,0,0,71,ink);disc(g,0,0,67,side(g,-62,114,"#284f55","#10232f","#284651"));
    g.save();g.rotate(pickup?.98*sin(PI*u)**2:.08*ring);
    for(let i=0;i<10;i++){
      g.save();g.rotate(.26-i*.535);
      disc(g,52,0,11.1,"#040e19");disc(g,52,1,9.7,milk);
      disc(g,52,-.4,8.35,shade(g,-8,16,"#dda057",milk));
      disc(g,52,0,2.7,wine);g.restore();
    }
    g.restore();
    disc(g,0,0,38,gold);disc(g,0,0,36,ink);
    disc(g,0,0,33,milk);disc(g,0,0,29,cream);
    heart(g,0,2,43+5*hit,red,wine,1.5);
    oval(g,-11,-10,5.2,2.8,-.52,milk);
    cut("M58 67 L29 40 Q24 32 36 34 L72 49 L75 62Z",gold,ink);
    disc(g,63,56,4.7,ink);disc(g,64,55,2,milk);
    glint(g,-50,55,12+5*cos(4*t),milk);
    g.restore();
    // The Bakelite handle is a single uninterrupted arched silhouette.
    g.save();g.translate(dx,dy);g.rotate(a);
    cut("M-141 -17 Q-132 -52 -90 -51 Q0 -78 90 -51 Q132 -52 141 -17 L149 19 Q138 40 77 35 Q64 31 69 5 L74 -2 Q0 -39 -74 -2 L-69 5 Q-64 31 -77 35 Q-138 40 -149 19Z",shade(g,-60,90,bright,red,"#e92c20",wine),ink,4);
    cut("M-82 -5 Q-3 -49 82 -5 L77 -1 Q0 -36 -77 0Z",wine);
    cut("M-89 -45 Q0 -74 83 -46 Q5 -62 -89 -39Z",milk);
    cut("M-37 -45 Q12 -54 49 -46",null,"#ffbe80",3);
    for(let j of [-1,1]){
      g.save();g.scale(j,1);g.translate(106,0);g.rotate(-.15);
      cut("M-33 -5 Q-31 -49 2 -47 Q29 -46 37 -9 L43 25 L-38 27Z",side(g,-31,68,wine,red,bright,red,wine),ink,2.7);
      oval(g,0,23,44,17,0,maroon,ink,3);
      oval(g,0,19,43,13,0,red,ink,2);
      oval(g,0,16,38,10,0,wine);
      oval(g,0,14,30,7,0,ink);
      for(let i=-3;i<=3;i++)disc(g,7.8*i,14,1.5,bright);
      cut("M-42 14 Q-46 6 -37 2 Q-19 -5 39 3",null,bright,5);
      cut("M-23 -19 Q-11 -50 12 -37 Q-8 -36 -14 -21Z",milk);
      g.restore();
    }
    glint(g,108,-34,11+6*hit,sun);
    g.restore();
    // Little descending pairs of marks make the ring legible without sound.
    if(ring>.2)for(let j of [-1,1]){
      g.save();g.scale(j,1);g.translate(122,-128);
      g.scale(.75+ring*.32,.75+ring*.32);
      for(let k=0;k<3;k++){
        g.rotate(.45);const r=27+14*(k&1);
        wire(g,ink,7,2,-14,4,-r);wire(g,sun,4,0,-14,2,-r);
      }
      g.restore();
    }
    g.restore();
  }
  // Milk bar. The second straw slides out as the float settles.
  function soda(g,W,H,t,u,hit,n,count) {
    const wide=W>1.15*H, lost=n%3===1, dusk=n%3===2;
    const k=min(W/(wide?652:349),H/(wide?445:651));
    const cx=W*(wide?.737:.5), cy=H*(wide?.519:.665);
    const mint="#a0e3ce", shell="#fff9dd", teal="#09646d", dark="#761f32", red="#cb2027";
    const ink=navy, slip=lost?smooth((u-.17)*1.51):0;
    g.save();g.lineCap=g.lineJoin="round";
    rect(g,dusk?shade(g,0,H,navy,"#166376",lagoon):
      shade(g,0,H,teal,lagoon,"#50ccbb",mint),0,0,W,H);
    g.translate(cx,cy);g.scale(k,k);
    const shelf=93;
    // Striped sun, bubbles caught in the light and a terrazzo counter.
    g.save();disc(g,0,4,162,dusk?"#e35e36":"#ffe49e");g.clip();
    for(let i=0;i<8;i++){
      const y=9+i*14;
      rect(g,dusk?"#b73638":"#ffba53",-170,y,340,2+i);
    }
    g.restore();
    for(let i=0;i<31;i++){
      const p=fract(rand(i+82)+t*(.204+.106*rand(i+94)));
      const a=sin(p*PI),x=(i%2?1:-1)*(86+rand(19+i)*104+9*sin(i+t*2.7)),y=97-p*274,d=a*(3+rand(i+69)*9);
      if(d<.4)continue;
      oval(g,x,y,d,d,0,"#ffef9f32",shell,1.4);disc(g,x-d*.36,y-d*.39,d*.21,shell);
    }
    rect(g,dusk?"#226474":"#ffdaa0",-W/k,shelf,2*W/k,H/k);
    wire(g,ink,3,-W/k,shelf,W/k,shelf);
    wire(g,shell,3,-W/k,shelf+4,W/k,shelf+4);
    for(let j=0;j<68;j++){
      const x=(rand(301+j)-.5)*W/k*2,y=103+92*rand(j+821);
      poly(g,[peach,lagoon,cream][j%3],x,y,x+8,y-2,x+10,y+2,x+4,y+2);
    }
    oval(g,53,169,119,24,-.073,dusk?navy:"#aa4c3a");
    oval(g,19,174,79,16,-.02,ink);
    g.translate(0,164);g.rotate(.017*sin(2*t)-.028*hit);g.translate(0,-164);
    function path(c,l,w,...pts){
      g.beginPath();g.moveTo(pts[0],pts[1]);
      for(let j=2;j<pts.length;j+=6)g.bezierCurveTo(...pts.slice(j,j+6));
      paint(g,c,l,w);
    }
    // A thick, fluted glass foot.
    oval(g,0,166,65,20,0,teal,ink,3);
    oval(g,0,162,64,18,0,side(g,-60,120,mint,shell,"#7abfb4",teal,mint),ink,2);
    path(mint,ink,2,-45,162,-8,147,-21,128,-23,109,-22,115,22,115,23,109,21,128,8,147,45,162,23,171,-19,171,-45,162);
    poly(g,teal,1,118,20,118,17,142,38,161,13,158);
    wire(g,shell,5,-12,128,-11,146,-27,159);
    oval(g,0,123,33,10,0,teal,ink,2);
    path(mint,ink,4,-94,-19,-80,20,-72,78,-48,108,-30,133,30,133,48,108,72,78,80,20,94,-19,84,-58,-84,-58,-94,-19);
    g.save();g.clip();
    rect(g,side(g,-95,190,teal,shell,mint,"#71c6bc",teal,mint),-100,-42,200,176);
    path(shade(g,0,124,dusk?"#ffba47":"#ff9474",vermilion,red,dark),ink,2,
      -85,-16,-74,19,-63,78,-43,103,-24,119,24,119,43,103,63,78,74,19,85,-16,75,-40,-75,-40,-85,-16);
    for(let i=0;i<50;i++){
      const p=fract(rand(i+64)+t*(.4+rand(i+7)*.4));
      disc(g,(rand(i+83)-.5)*(72+62*p),104-104*p,sin(p*PI)*(1+rand(17+i)*2.8),i%3?cream:gold);
    }
    for(let i=-4;i<=4;i++){
      const x=i*18,b=x*.595,l=113-abs(i)*2.7;
      poly(g,"#590b2b58",x-3,2,b-2,l,b+6,l-4,x+7,2);
      wire(g,"#ffffff76",2,x-4,9,b-2,l);
      wire(g,"#fff8cb93",3.1,x+1,19,b+(x-b)*.47,l*.48);
    }
    wire(g,shell,4,-77,14,-67,50);wire(g,shell,4,-64,58,-62,64);
    path("#fff9dd4c",null,0,-94,52,-54,74,25,53,96,23,55,61,-35,87,-82,68);
    wire(g,shell,2,78,18,73,36);
    g.restore();
    oval(g,0,-18,98,28,0,mint,ink,4);
    oval(g,0,-20,92,22,0,"#ff9572",teal,2);
    const lift=2.2*sin(3*t)+6*hit;
    function straw(d){
      g.save();g.translate(d*37,-40);
      const falls=d===1?slip:0;
      g.rotate(d*(.421+.66*falls+.033*cos(t*3+d)+.042*hit));
      g.translate(0,8*sin(t*3.4+d)+68*falls);
      const h=161;
      frame(g,-10,-h,20,h+37,3,cream,ink,3);
      for(let j=0;j<8;j++){
        const y=j*24-h+4;
        poly(g,vermilion,-8,y,8,y+9,8,y+20,-8,y+11);
      }
      rect(g,"#8c223e58",4,-h,4,h+34);
      oval(g,0,-h,10,4,0,dark,ink,2);oval(g,0,-h,8,2,0,red);
      g.restore();
    }
    straw(-1);straw(1);
    // Each scoop is piped in the opposite direction to the one below.
    g.save();g.translate(0,-13);g.scale(1,1+.004*lift-.13*slip);
    const drip=17+15*slip+7*sin(t*1.1);
    path("#ffc16e",dark,2,-79,-7,-82,12,-70,18,-62,15,-42,9,-59,drip+16,-44,drip+17,
      -32,drip+18,-46,9,-25,19,3,33,8,13,21,23,42,38,38,13,56,14,79,22,83,4,84,-11,77,-32,-77,-35,-79,-7);
    function scoop(x,y,w,h,d){
      g.save();g.translate(x+sin(t*3+d)*2,y);g.scale(d*w/100,h/55);
      path(shade(g,0,38,shell,cream,"#ffc971"),ink,3,-100,4,-100,-31,-42,-26,20,-38,55,-43,55,-52,54,-58,78,-48,114,-9,93,13,70,43,-99,44,-100,4);
      path("#fbb46c",null,0,-87,18,-25,22,66,8,77,-20,101,-3,92,20,57,23,26,32,-52,34,-87,18);
      path(null,"#fffefa",6,-81,-3,-69,-15,-38,-14,-8,-21);
      path(null,vermilion,5,-93,13,-42,25,48,7,82,-23);
      g.restore();
    }
    scoop(0,-12,90,54,1);scoop(-4,-48,72,46,-1);scoop(0,-79,50,45,1);
    g.translate(0,-128);g.rotate(-.124+.1*sin(3.2*t)+hit*.15);
    path(null,ink,4,1,-17,1,-35,18,-47,41,-48);
    path(mint,ink,2,21,-40,34,-57,58,-55,67,-46,50,-43,43,-28,21,-40);
    path(teal,null,0,22,-40,33,-47,50,-47,65,-46,50,-43,43,-28,22,-40);
    heart(g,0,0,67,side(g,-40,72,red,vermilion,"#fc4522",red),ink,3.8);
    path(null,shell,5,-29,-6,-29,-18,-22,-25,-14,-22);
    disc(g,-27,1,2.1,shell);glint(g,23,-20,9+lift,shell);
    g.restore();
    for(let j=0;j<5;j++){
      const x=[-94,96,59,-126,124][j],y=[-13,-21,154,-65,38][j];
      glint(g,x,y,max(0,cos(t*3.3+j*1.3))*(19+hit*7),shell,.09);
    }
    g.restore();
  }
  // The float uses an even-odd fill to let the ripples show through its centre.
  function floaties(g,W,H,t,u,hit,n,count) {
    const wide=W>1.15*H, night=n%3===1, sunset=n%3===2;
    const k=min(W/(wide?778:396),H/(wide?404:580)),unit=min(W,H)/392;
    const x=(wide?.734:.499)*W+k*(24*(u-.5)+7*cos(2*t));
    const y=(wide?.524:.361)*H+k*(10*sin(1.7*t)-5*hit);
    const a=(night?.17:-.19)+.34*(u-.5)+.095*sin(1.2*t);
    const ink=night?"#171b34":"#173243",light=night?"#aef9e4":cream;
    g.save();g.lineJoin=g.lineCap="round";
    rect(g,night?pool(g,x,y,H*.78,"#14b6aa","#117779","#154063","#132539"):
      shade(g,0,H,sunset?"#ffc474":"#a8f4dc",sunset?"#efa873":"#51d4c7",lagoon,"#087589"),0,0,W,H);
    // A tile floor and a loosely coupled moving net cast onto it.
    g.save();g.scale(unit,unit);g.rotate(-.08);
    const step=53, cols=Math.ceil(W/unit/step)+1,rows=Math.ceil((H+.08*W)/unit/step)+1;
    const left=-Math.ceil(.08*H/unit/step)-1;
    for(let i=left;i<cols;i++)wire(g,"#06546a27",1,i*step,-50,i*step,H/unit+W/unit*.08);
    for(let j=0;j<rows;j++)wire(g,"#06546a27",1,left*step,j*step,W/unit+200,j*step);
    function point(i,j){
      const b=2.3*i+4.3*j,c=7.21*i-3.1*j;
      return [step*i+17*sin(b+t)+10*cos(c-t),step*j+13*sin(3*c+t*1.5)+9*cos(b-t*1.1)];
    }
    const col=i=>Array.from({length:rows+1},(_,j)=>point(i,j));
    let points=col(left);
    for(let i=left;i<cols;i++){
      const next=col(i+1);
      for(let j=0;j<rows;j++){
        const [px,py]=points[j],b=i*3+j*.62;
        g.beginPath();
        for(let d=0;d<2;d++){
          const [qx,qy]=d?next[j]:points[j+1];
          const cx=(px+qx)*.5+(1-d)*13*cos(3*b+t);
          const cy=(py+qy)*.5+d*15*sin(.82*b-t*1.6);
          g.moveTo(px,py);g.quadraticCurveTo(cx,cy,qx,qy);
          g.quadraticCurveTo(cx+4.4*(1-d),cy+4.4*d,px,py);
        }
        paint(g,night?"#abffed23":"#fdfed249");
        const shine=sin(t*2.9+b+.29*i*j);
        if(shine>.73)glint(g,px,py,39*(shine-.73),light,.1);
      }
      points=next;
    }
    g.restore();
    // Two bands of sun-warmed coping with an inlaid checker.
    g.save();g.translate(W*.54,unit*24);g.rotate(.108);g.scale(unit,unit);
    rect(g,"#13283a52",-2*W/unit,5,4*W/unit,18);
    rect(g,night?"#60879a":cream,-2*W/unit,-188,4*W/unit,193);
    for(let j=-Math.ceil(W/unit/24);j<=Math.ceil(W/unit/24);j++){
      rect(g,j%2?navy:lagoon,24*j,-8,24,12);
      wire(g,"#34183555",.95,j*24,-160,j*24,3);
    }
    wire(g,light,2,-2*W/unit,4,2*W/unit,4);g.restore();
    // A frond falls over the top lip of the pool.
    function frond(px,py,angle,len,flip){
      g.save();g.translate(px,py);g.scale(unit*flip,unit);g.rotate(angle+.027*sin(t*1.4));g.scale(len,len);
      const c=night?"#072538":"#095d64";
      g.beginPath();g.moveTo(-20,-8);g.quadraticCurveTo(121,-6,226,79);
      g.quadraticCurveTo(118,2,-20,1);
      for(let d of [-1,1])for(let i=0;i<13;i++){
        const v=i/13,l=(1-v*.76)*(88+18*cos(i*4.8)),bx=v*219,by=v*v*74;
        const x0=bx+(d>0?11:0),x1=bx+(d>0?0:11);
        const x2=bx+42+26*v, y2=by+d*l+25*v;
        g.moveTo(x0,by+1);
        g.quadraticCurveTo(bx+(d>0?32:24),by+d*(d>0?.13:.57)*l,x2,y2);
        g.quadraticCurveTo(bx+(d>0?24:32),by+d*(d>0?.57:.13)*l,x1,by+1);
      }
      paint(g,c);g.restore();
    }
    g.save();g.globalAlpha=night?.93:.79;
    frond(W+13*unit,-1,-.03,1.24,-1);
    frond(W+11*unit,4*unit,.78,1.03,-1);
    frond(-22*unit,H*.33,-.74,.94,1);
    g.restore();
    g.translate(x,y);g.scale(k,k);g.rotate(a);
    function arc(d,dx,dy){
      g.moveTo(dx,dy-82*d);
      g.bezierCurveTo(dx+84*d,dy-201*d,dx+238*d,dy-63*d,dx+118*d,dy+47*d);
      g.lineTo(dx+18*d,dy+139*d);
      g.quadraticCurveTo(dx,dy+155*d,dx-18*d,dy+139*d);
      g.lineTo(dx-118*d,dy+47*d);
      g.bezierCurveTo(dx-238*d,dy-63*d,dx-84*d,dy-201*d,dx,dy-82*d);
      g.closePath();
    }
    function tube(d,h,depth,c,edge,width){
      g.beginPath();arc(d,0,depth);arc(h,0,depth-4);
      if(c){g.fillStyle=c;g.fill("evenodd")}
      if(edge){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
    }
    g.save();g.translate(23,26);tube(1.025,.42,0,"#03445f7e");g.restore();
    for(let i=0;i<3;i++){
      const v=fract(t*.47+i/3),r=172+41*v;
      g.save();g.scale(1,.907);g.globalAlpha=.83*(1-v);
      for(let f of [.54,2.4,4]){
        g.beginPath();g.arc(0,-4,r,f+.24*sin(t),f+.82+.11*cos(t*2));paint(g,null,light,2.7*(1-v));
      }g.restore();
    }
    tube(1,.424,10,night?"#781734":"#9d2834",ink,3.8);
    tube(1,.41,0,shade(g,-126,269,peach,vermilion,"#ab1430","#c42429"),ink,3.4);
    tube(.972,.431,-3,null,"#ff8b67",2.5);
    tube(.938,.472,-6,shade(g,-122,224,night?"#ff6760":"#ff8f54",vermilion,"#df1422"),null);
    tube(.796,.558,-13,null,"#ff663d",4);
    // Paired reflections follow the lobes and travel with the vinyl.
    for(const dir of [-1,1]){
      g.save();g.scale(dir,1);
      g.beginPath();g.moveTo(11,-78);g.bezierCurveTo(54,-145,147,-130,155,-51);
      g.bezierCurveTo(134,-101,85,-126,11,-78);paint(g,"#ffb37f");
      g.beginPath();g.moveTo(42,-85);g.bezierCurveTo(84,-131,148,-83,125,-29);
      g.bezierCurveTo(118,-76,102,-89,42,-85);paint(g,"#ff9569");
      g.beginPath();g.moveTo(18,-53);g.bezierCurveTo(57,-82,96,-44,78,-15);
      g.quadraticCurveTo(73,-65,18,-53);paint(g,"#b91825");
      g.beginPath();g.moveTo(118,28);g.lineTo(22,119);g.quadraticCurveTo(70,87,118,28);
      paint(g,"#ff8661");
      oval(g,83,-103,24,5.6,.02*dir,cream);
      oval(g,113,-92,8,4,.63,cream);
      g.restore();
    }
    // A clear vinyl air valve and a little pull tab.
    g.save();g.translate(-73,35);g.rotate(.66);
    oval(g,1,1,13,11,0,"#8a163477","#ff916c",1.3);
    frame(g,0,-4,16,8,2,"#f56c53","#9e1431",1);
    oval(g,0,0,8,7,0,"#ec3926","#a21130",1.75);
    oval(g,-2,-2,4.1,2.1,-.38,peach);
    oval(g,-4,-4,2.2,1.3,-.38,cream);
    g.restore();
    const slide=11*sin(1.7*t);
    glint(g,-82+slide,-101,24+6*hit+4*cos(4*t),cream,-.17);
    glint(g,107+slide,-97+.39*slide,17+4*sin(4*t),cream,.2);
    glint(g,47+slide,97-slide,13+7*cos(3*t),cream,.1);
    g.restore();
  }
  // A stamped, unsent postcard. The words follow the same paper transform
  // as the postage, but the art pass can always be exported on its own.
  function cardPose(g,W,H,t,u){
    const wide=W>H*1.15;
    const w=wide?534:340,h=wide?308:430;
    const k=min(W*.91/w,H*.827/h);
    g.translate(W*.497,H*.506+6*k*cos(t*1.74));
    g.rotate(-.083+.033*sin(t*1.74)-.19*exp(-u*15));
    g.scale(k,k);return {w,h};
  }
  function card(g,W,H,t,u,hit,n){
    wallpaper(g,W,H,t,n%2?["#ed714b","#dd5334","#ffb371"]:["#0c8586","#309e98","#6cc6b3"],-.56);
    g.save();
    const {w,h}=cardPose(g,W,H,t,u),x=-w/2,y=-h/2;
    frame(g,x+14,y+16,w,h,4,"#12353f7a");
    frame(g,x,y,w,h,4,shade(g,y,h,"#fff4cd","#ffedbf","#ffde9e"),navy,3);
    for(const dir of [-1,1]){
      g.save();g.scale(dir,dir);
      for(let i=0;i<Math.floor(w/30);i++){
        const a=x+5+i*30;
        poly(g,i%2?red:teal,a,y+14,a+8,y+5,a+26,y+5,a+18,y+14);
      }
      for(let i=0;i<Math.floor((h-24)/30);i++){
        const b=y+16+i*30;
        poly(g,i%2?teal:red,x+5,b+8,x+14,b,x+14,b+18,x+5,b+26);
      }
      g.restore();
    }
    for(let i=0;i<5;i++){
      const b=(i-2)*(h-171)*.213+9;
      wire(g,"#a16a423d",1.3,x+31,b,-x-31,b);
    }
    g.save();g.translate(-x-62,y+65);g.rotate(.102);
    frame(g,-31,-35,62,70,2,"#b5844a");
    frame(g,-32,-37,62,70,2,"#fff9e0");
    for(let i=0;i<=9;i++)for(let d of [-1,1]){
      disc(g,d*31-1,-33+i*7,2.1,cream);
      disc(g,-28+i*6,d*35-2,2.1,cream);
    }
    rect(g,red,-27,-32,52,60);
    rect(g,teal,-24,-29,46,54);
    disc(g,-1,-3,19,butter);heart(g,-1,-2,32,red,navy,1.3);
    g.restore();
    // The ink lands in two passes, slightly out of register.
    const pad=smooth((u-.17)*20);
    if(pad){
      g.save();g.translate(-x-107,y+65);g.rotate(-.189);g.globalAlpha*=.71*pad;
      for(let i=-2;i<3;i++){
        g.beginPath();
        for(let j=0;j<90;j++)g.lineTo(j-28,6*i+2.6*cos(j*.169));
        paint(g,null,navy,1.69);
      }
      for(let r of [22,26])oval(g,-55,0,r,r,0,null,navy,1.72);
      glint(g,-55,0,15,navy,.21);g.restore();
    }
    g.save();g.translate(x+74,-y-59);g.rotate(-.216);g.scale(1+hit*.05,1+hit*.05);
    g.beginPath();g.moveTo(-44,2);g.bezierCurveTo(-22,0,-15,-24,0,-12);
    g.bezierCurveTo(14,-25,27,0,46,-2);g.bezierCurveTo(25,27,-18,28,-44,2);paint(g,"#ce3126e6");
    g.beginPath();g.moveTo(-33,3);g.quadraticCurveTo(-18,1,1,4);g.quadraticCurveTo(24,1,36,-.5);
    g.quadraticCurveTo(5,13,-33,3);paint(g,"#ffdd9ccc");
    for(let i=0;i<51;i++){
      const a=rand(i+8)*65-32,b=(1-(a/36)**2)*rand(i+11)*31-10;
      wire(g,"#ffe5ae62",.8,a,b,a-.53,b+4*rand(i));
    }
    g.restore();
    for(let j=0;j<4;j++)wire(g,rust,2,-x-33-j*14,-y-48,-x-33-j*14,-y-30);
    g.restore();
  }

  // Beach-towel stripes bend together under the vinyl lettering.
  function air(g,W,H,t,u,hit,n){
    const late=n%3===1,S=min(W,H);
    rect(g,late?"#ffc469":cream,0,0,W,H);
    const colors=late?[navy,teal,lagoon,cream,peach,red]:[navy,lagoon,"#8ed0b7",butter,peach,red];
    for(const d of [1,-1]){
      g.save();g.translate(W*.5,H*.5);g.scale(d,d);
      for(let i=0;i<6;i++){
        g.beginPath();g.moveTo(-W*.52,H*.56);
        for(let j=0;j<=68;j++){
          const a=j/68-.5,r=a*.957-.085;
          const y=.418+.039*i-.57*r*r+.042*sin(6*r+t*2+d)-hit*.008;
          g.lineTo(a*W*1.042,y*H);
        }
        g.lineTo(W*.52,H*.56);paint(g,colors[i]);
      }
      for(let j=0;j<13;j++){
        const a=fract(j/13+t*.046)-.5,b=.421-.526*(a-.09)**2+.04*sin(6*(a-.09)+t*2+d);
        glint(g,a*W,H*b,S*(.012+.006*sin(j*6+t)),cream,.28);
      }
      g.restore();
    }
  }

  // The shoes touch down on alternating half-cycles. The second sprint
  // has become a shuffle. The tongue, hands and knees lag the gait.
  const runnerPaths = new Map();
  function runner(g, W, H, t, u, hit, n) {
    const wide = W>H*1.15, spent = n%2, night = "#122531", white = "#fffbe2", cream = "#fff0bc", blue = "#1c808b";
    const scale = max(.01,min(W/(wide?820:394), H/(wide?374:602)));
    const road = H*(wide?.781:.838), floor = road+43*scale;
    const time = t*(spent?1.16:2.24), phase = time*TAU;
    const reach=cos(phase), bounce=cos(2*phase), pulse=sin(phase);
    const x = W*(wide?.738:.485)+scale*(10*sin(t*2.35)+(spent?-1:1)*27*(u-.5));
    const y = (spent?-127:-151)-(spent?5:12)*bounce-6*hit;
    const tilt=(spent?.21:.12)+.039*sin(phase*2-.45)+hit*.038;
    function trace(d,c=night,s=null,w=4){
      if(!runnerPaths.has(d))runnerPaths.set(d,new Path2D(d));
      const p=runnerPaths.get(d);
      if(c){g.fillStyle=c;g.fill(p)}
      if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
    }
    g.save();
    g.lineJoin=g.lineCap="round";
    rect(g,shade(g,0,H,spent?"#ffa362":"#ffba51",cream,"#f69c4e"),0,0,W,H);
    // The arcade slides past the lobby. The porter's feet and brim run
    // faster than the doors in the background.
    const porch=road-scale*(wide?207:220);
    rect(g,spent?"#356071":"#53b9af",0,porch,W,road-porch);
    for(let i=-1;i<=W/(scale*215)+1;i++){
      g.save();g.translate((i-fract(time*.335))*215*scale,road);
      g.scale(scale,scale);
      rect(g,night,-18,-179,116,179);
      rect(g,spent?"#177479":"#158b89",-14,-174,107,174);
      frame(g,-2,-162,82,74,3,cream,night,3);
      rect(g,spent?"#ffc159":"#9de0c9",2,-158,74,65);
      for(let j=0;j<6;j++)rect(g,"#16354363",2,-153+j*10,74,4);
      heart(g,38,-58,28,"#ffe7a080");
      disc(g,79,-76,6,night);disc(g,78,-78,5,butter);
      rect(g,night,184,-208,8,211);rect(g,white,191,-211,15,211);
      for(let j=0;j<5;j++){
        const a=j*43,c=j%2?white:peach;
        frame(g,a,-218,43.3,36,13,c,night,1.8);
        rect(g,c,a,-221,43.5,23);
      }
      g.restore();
    }
    rect(g,cream,0,road,W,H-road);
    const travel=fract(-time*(spent?1.7:3.72))*2;
    const shift=fract(time*.25)*2;
    const row=i=>max(0,8.5*(1.68**(i+shift)-1));
    for(let i=-2; ;i++){
      const a=row(i), b=row(i+1), top=road+a*scale, bottom=road+b*scale;
      if(top>=H)break;
      if(!b)continue;
      const da=(21+1.6*a)*scale, db=(21+1.6*b)*scale;
      for(let j=2*Math.floor((-W/da-4)/2)+(i&1);j<W/da+2;j+=2){
        const q=j+travel;
        g.beginPath();g.moveTo(x+da*q,top);g.lineTo(x+da*(q+1),top);
        g.lineTo(x+db*(q+1),bottom);g.lineTo(x+db*q,bottom);g.closePath();paint(g,night);
      }
    }
    wire(g,night,4*scale,0,road,W,road);
    g.translate(x,floor);g.scale(scale,scale);
    oval(g,1,1,110-14*bounce,12,0,"#26133572");
    // Dissipating dust and broken speed lines.
    for(let i=0;i<8;i++){
      const p=fract(rand(i+20)+time*(.83+rand(i)*.45));
      const r=sin(PI*p)*(spent?7:16);
      g.save();g.translate(-40-190*p,-8-(i%3)*p*21);g.scale(r/10,r/10);
      trace("M-13 0 Q-16 -7 -8 -7 Q-5 -16 3 -8 C17 -10 14 5 5 5 Q1 13 -7 7 Q-14 8 -13 0",white,night,1.3);
      g.restore();
    }
    if(!spent)for(let i=0;i<12;i++){
      const a=fract(rand(i+2)+time*1.73), pos=-98-a*160;
      wire(g,i%2?night:white,1.4+rand(i+7)*2.1,pos,-64-i*15,pos-49*sin(a*PI),-64-i*15);
    }
    function limb(ax,ay,bx,by,cx,cy,r){
      g.beginPath();g.moveTo(ax,ay);g.quadraticCurveTo(bx,by,cx,cy);paint(g,null,night,r);
    }
    function foot(dir) {
      const f=dir*reach, s=pulse*dir;
      const ax=dir===1?-20:22, ay=y+59;
      const px=(spent?51:109)*f, py=spent?-27-10*(1-s):-25-29*(1-s)-21*f*f;
      const a=(spent?-.28:-.79)*f+.31*(1-s);
      limb(ax,ay,px*.52+27+48*max(0,-s),ay+25*s-10,px,py,14);
      g.save();g.translate(px,py);g.rotate(a);
      // White ribbed sock and a two-colour running shoe.
      frame(g,-11,-19,23,21,6,white,night,3);
      wire(g,blue,3,-8,-14,9,-14);
      trace("M-20 1 Q-15 -13 -3 -9 Q7 -5 16 -12 Q24 -13 27 -3 Q59 -12 64 6 Q72 24 48 26 L-15 26 Q-32 19 -20 1Z",white,night,4);
      trace("M-19 0 L-8 -7 L6 -5 L21 -9 L29 6 L35 15 L-23 16Z",blue);
      trace("M-18 10 L-3 1 L2 2 L-9 12 Z M-6 12 L7 2 L14 2 L4 12Z",white);
      wire(g,night,2.4,-23,16,45,17,63,12);
      wire(g,white,3.8,14,-4,23,-7);wire(g,white,3.8,18,3,28,-1);
      wire(g,night,2,33,-2,32,8,36,16);
      wire(g,night,2,-14,21,6,21);g.restore();
    }
    function glove(x,y,a) {
      g.save();g.translate(x,y);g.rotate(a);
      trace("M-19 18 Q-32 11 -24 -2 C-28 -18 -14 -26 -7 -24 Q5 -33 15 -23 Q26 -24 28 -12 Q38 -5 30 9 Q27 17 10 20 L-4 23 Z",white,night);
      trace("M-5 -24 Q-11 -18 -7 -10 M15 -23 Q9 -18 13 -9 M27 -12 Q21 -10 22 -5",null,night,2.6);
      trace("M-19 7 C-19 -3 -21 -16 -12 -15 Q-6 -15 -3 -8 C15 -10 15 3 2 6 L-1 10",white,night,3);
      frame(g,-17,16,36,12,6,cream,night,3.7);
      g.restore();
    }
    // Far leg, then the near one, both tucked behind the beating body.
    foot(-1);foot(1);
    const push=cos(phase-.22), dash=spent?.61:1;
    const farX=72+push*dash*73, farY=y+(spent?39:-8)-push*41*dash;
    limb(61,y+17,farX+2,farY+93,farX,farY,12);
    glove(farX,farY,.25+.28*push);

    g.save();g.translate(0,y);g.rotate(tilt);
    g.scale(1+.02*hit-.032*bounce,1+.03*hit+.037*bounce);
    trace("M-1 -65 C-33 -119 -115 -80 -99 -18 C-93 13 -54 30 -9 83 Q-2 92 8 81 C27 60 96 10 96 -39 C96 -94 41 -119 -1 -65 Z",
      shade(g,-91,162,"#ff4132","#fa1425","#e70c29"),night,6);
    trace("M-95 -34 C-93 -8 -72 22 -30 20 Q12 20 52 -7 Q75 -20 93 -41 C94 4 38 47 5 80 Q0 87 -6 80 C-61 20 -100 12 -95 -34","#bc0b2f");
    trace("M-86 -43 C-82 -69 -57 -86 -34 -77 Q-59 -70 -69 -46 Q-83 -29 -86 -43",white);
    oval(g,-86,-27,4.7,6,.22,"#ff9b7a");
    trace("M12 -67 Q40 -105 71 -76 Q47 -83 26 -64Z","#ffa074");
    g.save();g.translate(-40,-83);g.rotate(-.255-.065*pulse);
    oval(g,4,0,44,10,0,night);
    frame(g,-32,-33,64,33,7,night,night,4);
    rect(g,spent?blue:red,-30,-24,60,15);
    wire(g,butter,2,-30,-8,30,-8);wire(g,butter,2,-30,-24,30,-24);
    oval(g,0,-31,31,5,0,blue,night,3);
    heart(g,5,-16,15,butter,night,1);
    g.restore();
    // Pie-cut pupils chase the vanishing point; upper lids droop on the way back.
    const blink=1-.93*exp(-((fract(t*.57)-.6)**2)*1300);
    for(const i of [1,0]){
      const tx=7+38*i, ty=-37-i*3;
      g.save();g.translate(tx,ty);g.rotate(.15);g.scale(1,blink);
      oval(g,0,0,21,33,0,white,night,3.9);
      g.save();g.translate(8,3+1.6*pulse+(spent?9:0));
      g.scale(11,spent?13:18);
      g.beginPath();g.moveTo(0,0);g.arc(0,0,1,-1.96,TAU-2.94);g.closePath();paint(g,night);
      g.restore();
      if(spent)trace("M-21 -2 C-20 -44 21 -45 21 -2 Q-4 -9 -21 -2","#d8202a",night,3);
      g.restore();
    }
    trace(spent?"M-14 -73 Q-3 -68 7 -81 M32 -79 Q51 -67 66 -72":"M-10 -69 Q-3 -87 15 -81 M36 -81 Q56 -95 67 -74",null,night,5);
    g.save();g.translate(16,6);g.scale(1,1+.06*pulse+.14*hit);
    if(spent){
      oval(g,8,12,25,16,-.25,night);
      const hang=sin(phase-.72);
      g.save();g.rotate(.17*hang);g.scale(1,1+.09*cos(phase-.58));
      trace("M10 9 C45 -8 42 17 37 33 C32 50 58 54 46 69 C31 81 10 60 16 32 Q21 12 10 9","#ff7b99",night,3.5);
      trace("M27 21 Q20 41 28 49",null,"#bd213d",2.5);
      g.restore();
    }else{
      trace("M-36 -1 C-15 11 22 1 43 -12 C40 23 14 51 -13 35 Q-29 24 -36 -1",night,night,3);
      trace("M-6 33 Q-3 22 9 25 Q19 17 25 25 Q11 43 -6 33","#ff7795");
      trace("M-27 4 Q3 12 36 -5 L31 4 Q5 19 -23 12Z",white);
      trace("M-41 4 Q-39 -4 -30 -5",null,night,3.2);
    }
    g.restore();
    for(let j=0;j<3;j++)wire(g,night,2, -19-j*7,-6,-22-j*7,0);
    g.restore();
    const nx=-88-push*47*dash, ny=y+(spent?55:18)+push*14-17*pulse;
    limb(-54,y+9,-124-41*push*dash,y+84-23*pulse,nx,ny,14);
    glove(nx,ny,-.32-.33*push);
    for(let i=0;i<(spent?8:2);i++){
      const v=fract(t*2.1+i*.36);
      g.save();g.translate(-58-v*(105+i*4),y-58-53*sin(PI*v)+i*12);
      g.rotate(v*1.1-.29);const r=sin(v*PI);g.scale(r,r);
      trace("M10 0 Q-11 -10 -11 0 Q-11 10 10 0","#91eeff",night,2);g.restore();
    }
    g.restore();
  }
  // Each word of doubt pulls a petal free. Their flight starts from
  // the word clocks so a long hold lets the breeze carry them away.
  function pluck(g, W, H, t, u, hit, n, count, words) {
    const wide = W > H * 1.15, x = W * (wide ? .73 : .484), y = H * (wide ? .50 : .30);
    const s = wide ? min(W / 825, H / 438) : min(W / 431, H / 692);
    const deep = "#142e3c", warm = "#ffefbf";
    const wind = sin(t * 1.9) + .28 * sin(t * 3.5);
    const total = 19, skip = n ? 4 : 0;
    const free = !count && !words?.length;
    const off = free ? min(10, u * 11) : count;
    g.save();
    rect(g,shade(g,0,H,"#82e1c4","#32b9ae","#138b89","#135160",deep),0,0,W,H);
    g.translate(x, y); g.scale(s,s);
    halo(g, 58,-109, 318, "#ffec6e");
    for (let i=0;i<34;i++) {
      const px = rand(i+49)*681 - 368, py = rand(i+18)*372 - 209;
      disc(g,px + 6*sin(i+t), py+6*cos(i+t), 6+rand(i)*22,"#fff69630");
    }
    function leaf(a,b,d,r,c,vein) {
      g.save(); g.translate(a,b); g.rotate(r); g.scale(d,d);
      g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(-.29,-.48,-.42,-.49,0,-1);
      g.bezierCurveTo(.12,-.57,.36,-.54,0,0);
      paint(g,c);
      if (vein) {
        g.beginPath(); g.moveTo(0,0); g.bezierCurveTo(.04,-.36,-.14,-.59,0,-1);
        paint(g,"#fff57026",vein,.014);
        for (let j=0;j<4;j++) wire(g,vein,.008,-.034,-.22-j*.10,.094-j*.018,-.36-j*.10);
      }
      g.restore();
    }
    for (let i=0; i<49; i++) {
      const a = i * 18 - 432, h = rand(i+74);
      leaf(a,234,140+185*h,rand(i)*.67-.34+.042*wind, i%2 ? "#09777794" : "#35822c66");
      if (i%4) {
        const b = 165 - 161*h;
        wire(g,"#187773",1.3,a,239,a+wind*5,b);
        disc(g,a+wind*5,b,3+6*rand(i),i%3 ? "#fffac766" : "#ffc33a");
      }
    }
    for (let i=0; i<43; i++) {
      const a = i*20 - 415;
      leaf(a,325,163+173*rand(i+61),rand(i)*1.6-.8 + wind*.09,i%2 ? "#06565f" : "#0d5639");
    }
    // A tall flexing stem backlit on the right.
    const sway = wind * 10 - 4*hit, bob = sin(t*2.7)*3 + 2*hit;
    g.lineCap = "round";
    for (const [j,d,c] of [[0,15,deep],[2,11,"#588b2c"],[6,3,"#bde9b2"]]) {
      g.beginPath(); g.moveTo(11+j,H/s); g.lineTo(11+j,254);
      g.bezierCurveTo(-2+j,207,69+j,109,sway+j,bob); paint(g,null,c,d);
    }
    for (const m of [-1,1]) {
      g.save(); g.scale(m,1);
      leaf(22*m,184+m*17,170+m*25,1.08+wind*.11,"#0a533b","#46ada2");
      leaf(14*m,224,205,1.26+wind*.075,"#043f39","#518e49");
      g.restore();
    }
    // Each plume bends slightly differently, a fold and three veins inside the rim.
    const ivory = shade(g,-169,146,"#ffffed","#fff8d5","#fff3b1","#ffa823");
    const flax = shade(g,-164,142,"#fffecc","#ffdf78","#e68221");
    const turns = [0,2,1,18,6,9,13,7,5,8,10,3,4,11,12,16,14,17,15];
    function petal(i, flight) {
      const k = turns[i], r = (k+.2)*TAU/total - .41;
      const bend = sin(t * 2.5 + r * 2) * 5 + rand(k + 112) * 13 - 7;
      const len = .91 + rand(k+32)*.14;
      g.save();
      const p = flight, a = 1 - exp(-p * 6), spin = p * (i%2 ? -4 : 5);
      g.translate(sway + (p ? a * 113*sin(r) + p*270 : 0),
        bob + (p ? -a*118*cos(r) + p*p*190 - p*70 : 0));
      g.rotate(r + wind * .045);
      g.translate(0,-95*len); g.rotate(spin); g.translate(0,95*len);
      g.globalAlpha *= 1 - smooth((p - .9) * 2);
      g.scale((.9+rand(k+5)*.24)*(1-.14*p),len*(1-.20*p));
      g.beginPath(); g.moveTo(0,-29);
      g.bezierCurveTo(-9,-47,-35+bend,-112,-23+bend,-150);
      g.quadraticCurveTo(-14+bend,-174,bend,-162);
      g.bezierCurveTo(8+bend,-170,29+bend,-157,26+bend,-128);
      g.quadraticCurveTo(23+bend,-75,0,-29); g.closePath();
      paint(g,k%2 ? flax : ivory,"#ba682966",1.3);
      g.beginPath(); g.moveTo(0,-36);
      g.quadraticCurveTo(4+bend,-99,bend+1,-162);
      g.quadraticCurveTo(18+bend,-137,0,-36);
      paint(g,"#eca22e45");
      for (let j=-1;j<=1;j++) {
        g.beginPath(); g.moveTo(0,-40); g.quadraticCurveTo(j*16+bend,-121,j*10+bend,-145);
        paint(g,null,j ? "#b5672d33" : "#fffbd5",1.42);
      }
      g.restore();
    }
    const flying = [];
    for (let j=0;j<total;j++) {
      const i = turns.indexOf((j*2)%total);
      if (i<skip) continue;
      const q = i-skip;
      if (q>=off) { petal(i,0); continue; }
      const elapsed = free ? (off - q)*.32 : words?.[q] ? t-words[q].start : (off-q-hit)*.36;
      if (elapsed < 1.72) flying.push([i,max(0,elapsed)*.82]);
    }
    // Sunflower spiral of raised seed heads.
    halo(g,sway+44,bob-97,108,"#fff9b164");
    g.save(); g.translate(sway,bob); g.scale(1+hit*.048,1+hit*.048);
    disc(g,-2,5,57,"#96502277"); disc(g,0,0,56,"#85251a");
    disc(g,0,-1,54,pool(g,11,-22,74,"#fff27a","#ffc300","#d45c16"));
    for (let i=0; i<145; i++) {
      const r = 4.2 * sqrt(i), a = i*2.39996, b = sin(a)*r, h = cos(a)*r;
      disc(g,b,h,3.8,h>22 ? "#be3a22" : "#da6715");
      disc(g,b+1,h-2,3.4,h<-14 || i<20 ? "#fff28c" : "#ffbc25");
    }
    g.restore();
    for (const [i,p] of flying) petal(i,p);
    for (let j=0;j<39;j++) {
      const a = rand(j+1)*571 - 300 + 21*sin(j+t), b = rand(j+12)*358-196 + cos(j*.6+t)*19;
      disc(g,a,b,.6+rand(j+20)*1.8,warm);
    }
    g.restore();
    if (wide) rect(g,side(g,0,W*.6,deep,"#142e3cf3","#142e3cd6","#142e3c00"),0,0,W*.6,H);
    else rect(g,shade(g,H*.465,H*.18,"#142e3c00","#142e3cc9",deep),0,H*.465,W,H*.535);
  }
  // A suitcase radio on striped canvas. The tuning needle and the aerial
  // both respond, with a different station for each return.
  function radio(g,W,H,t,u,k,n) {
    const wide = W > H * 1.15, m = min(W,H), x = W * (wide ? 0.288 : 0.50), y = H * (wide ? 0.585 : 0.351);
    const z = min(W*(wide ? 0.49 : 0.834)/324,H*(wide ? 0.68 : 0.333)/204);
    rect(g,shade(g,0,H,"#f7b61d","#ffde65","#f6aa24"),0,0,W,H);
    g.save(); g.translate(W/2,H/2); g.rotate(-0.31);
    for (let i=-18; i<=18;i++) {
      const a = i * m*0.154 + sin(t)*m*0.014;
      rect(g,"#fff0b245",a,-H-W,m*0.055,(H+W)*2);
      rect(g,"#d9670c2c",a+m*0.065,-H-W,m*0.008,(H+W)*2);
    }
    g.restore();
    g.save(); g.translate(x,y); g.scale(z,z); g.rotate(-0.108 + 0.029*sin(t*2));
    g.lineJoin = g.lineCap = "round";
    frame(g,-139,-80,315,201,23,"#cc542e78");
    const a= -0.5+sin(t*1.1)*0.065-k*0.032;
    g.save(); g.translate(-118,-86); g.rotate(a);
    wire(g,navy,8,0,0,0,-94); wire(g,cream,2.4,-1,0,-1,-94);
    wire(g,navy,4,0,-94,0,-149); disc(g,0,-149,6,navy); disc(g,0,-151,3,cream);g.restore();
    frame(g,-110,-145,220,69,21,null,navy,14);
    frame(g,-110,-146,220,69,21,null,cream,6);
    for (const i of [-1,1]) {
      frame(g,i*110-10,-113,20,25,4,navy);
      frame(g,i*110-11,93,22,12,4,navy);
    }
    const caseColor=n%2?"#dd3725":"#159ca5";
    frame(g,-160,-99,320,197,17,navy,navy,5);
    frame(g,-160,-99,320,188,17,shade(g,-99,188,"#fff9ce",cream,"#ebbc75"),navy,4);
    frame(g,-152,-91,304,172,12,caseColor,navy,2);
    frame(g,-134,-74,268,37,5,"#f6d79e",navy,3);
    rect(g,"#205067",-129,-69,258,26);
    for(let i=0;i<49;i++) {
      const xx=-119+i*4.96;
      rect(g,i%6?cream:butter,xx,-66,i%6?1:2,i%6?7:13);
      if(i%6===0) rect(g,cream,xx-2,-50,5,2);
    }
    const tune=-75 + n%3*49 + 21*sin(t*1.6)+40*u+6*k;
    rect(g,red,tune-2,-71,5,30);rect(g,"#fffade49",-128,-69,257,6);
    frame(g,-132,-21,177,88,10,"#123449",cream,3);
    g.save();g.beginPath();g.roundRect(-130,-19,173,84,8);g.clip();
    for(let i=0;i<12;i++){
      const b=-15+i*7;
      rect(g,i%2?"#fbe4b6":"#faebb8",-132,b,180,3.8);
      rect(g,"#d07b37",-132,b+3,180,1.3);
    }
    for (let j=0;j<2;j++) {
      const d=24 + (k*6+5)*(1-j*0.2)+cos(t*6)*4;
      disc(g,-78+j*71,24,d,"#071c343d");
    }
    g.restore();
    for (const [xx,yy,r] of [[99,22,36],[60,56,8],[139,56,8]]) {
      disc(g,xx+2,yy+4,r+2,navy);disc(g,xx,yy,r,cream);disc(g,xx,yy,r*0.84,navy);
      disc(g,xx,yy,r*0.63,shade(g,yy-r,r*2,"#faffe7","#dd9441",cream));
      if (r>9) {
        g.save();g.translate(xx,yy);g.rotate(tune*0.023);
        wire(g,red,4,0,-28,0,-14);g.restore();heart(g,xx,yy+1,19+3*k,red);
      }
    }
    glint(g,151,-86,14+9*sin(t*4),cream);g.restore();
  }

  // Colour separations on a romance comic. The upper lid closes over
  // a rotating iris, and on the second look the reflection splits.
  const comicPaths = new Map(), comicScreens = new WeakMap();
  function starstruck(g,W,H,t,u,hit,n) {
    const wide=W>1.15*H, late=n%2, black="#102631", light="#fffce9";
    const base=late?"#ffce98":"#ffbf95", blush=late?"#b85743":"#ec6855";
    const hair=late?"#da352b":"#0d8683", tint=late?"#ffa456":"#83d8c2";
    const gem=late?"#ffbd13":"#ef2a21", cool=late?"#147984":"#0e525a";
    const z=min(W/(wide?820:445),H/(wide?378:678));
    const x=W*(wide?.262:.477), y=H*(wide?.51:.309);
    const top=-y/z, bottom=(H-y)/z, left=-x/z, right=(W-x)/z;
    function art(d,c=black,s=null,w=3.5) {
      if(!comicPaths.has(d))comicPaths.set(d,new Path2D(d));
      const p=comicPaths.get(d);
      if(c){g.fillStyle=c;g.fill(p)}
      if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}
      return p;
    }
    function dots(size,alpha) {
      if(!comicScreens.has(g)){
        const cv=board(32,32),q=cv.getContext("2d");
        disc(q,8,8,6.6,"#ab114e");disc(q,24,24,6.6,"#ab114e");
        comicScreens.set(g,g.createPattern(cv,"repeat"));
      }
      g.save();g.globalAlpha*=alpha;g.scale(size,size);
      rect(g,comicScreens.get(g),(left-500)/size,(top-500)/size,(right-left+1000)/size,(bottom-top+1000)/size);
      g.restore();
    }
    function star(a,b,r,tilt) {
      g.save();g.translate(a,b);g.rotate(tilt);g.scale(r,r);
      art("M0 -1 Q.1 -.11 .72 0 Q.08 .08 0 1 Q-.08 .09 -.72 0 Q-.13 -.08 0 -1Z",light);
      g.restore();
    }
    g.save();g.translate(x,y);g.scale(z,z);g.lineJoin=g.lineCap="round";
    rect(g,base,left-1,top-1,right-left+2,bottom-top+2);
    dots(.40,.16);
    g.save();g.translate(0,7*sin(t*1.72));
    const cheek=art("M-570 -252 Q-142 -38 -28 88 Q-92 201 -276 232 L-666 273 Z",blush);
    g.clip(cheek);dots(.5,.52);g.restore();

    // Black contours and broad reflective bands in the hair.
    g.save();g.translate(2*sin(t*2),4*sin(t*1.65));
    art("M-720 900 L-720 -680 L719 -680 L719 -184 C568 -141 322 -228 203 -182 Q123 -158 41 -196 C-120 -217 -215 -82 -177 79 Q-212 -2 -193 -68 C-252 48 -159 236 -208 354 Q-240 433 -217 889Z",hair,black,8);
    art("M-260 -372 Q-266 -37 -105 -179 Q-24 -234 39 -220 Q-201 -309 -207 33 Q-202 -243 -382 -109 Q-253 -166 -260 -372");
    art("M-220 -27 Q-219 -216 -28 -234 Q-180 -195 -220 -27 M-198 -63 Q-180 -194 -45 -209 Q-147 -187 -198 -63",tint);
    art("M-312 445 C-245 266 -289 137 -239 -84 Q-246 100 -205 201 Q-248 126 -254 75 Q-243 368 -312 445");
    art("M-193 41 Q-226 -109 -135 -166 Q-204 -120 -193 41 M-102 -174 Q-183 -140 -165 17 Q-207 -138 -102 -174");
    art("M-49 -288 Q163 -207 375 -286 C167 -215 189 -161 17 -201 Q130 -201 185 -232 Q16 -191 -49 -288");
    art("M25 -266 Q158 -218 291 -253 Q204 -234 186 -219 Q127 -244 25 -266",tint);
    art("M92 -187 Q187 -129 294 -210 C361 -253 549 -125 713 -163 Q509 -130 370 -172 Q306 -200 271 -174 Q167 -129 92 -187");
    art("M67 -185 Q166 -108 313 -205 Q166 -80 67 -185");
    g.restore();
    // Bridge of the nose near the border of the panel.
    if(!wide){
      art("M194 -102 C151 23 288 160 204 202 Q246 147 200 70 Q164 -15 194 -102");
      art("M185 61 Q246 136 211 166 Q219 124 185 61",light);
      art("M136 183 Q141 165 174 180 Q138 182 155 193Z");
    }
    g.save();g.rotate(late?-.078:.052);
    const open=1-exp(-((u-.17)**2)*380);
    const lift=2.3*sin(t*2.7)+3*hit;
    g.save();g.translate(0,lift-4*hit);
    if(late){
      art("M-154 -93 Q-124 -132 -64 -123 C18 -101 102 -94 140 -168 Q149 -149 143 -132 L152 -142 Q137 -88 70 -82 Q12 -75 -56 -103 Q-108 -119 -154 -93");
    }else{
      art("M-184 -81 Q-121 -174 -43 -158 Q79 -144 155 -101 Q152 -79 137 -80 Q19 -136 -58 -141 Q-107 -149 -184 -81");
      art("M83 -133 Q145 -116 157 -102 L65 -131 M104 -136 Q140 -124 154 -111Z");
    }
    g.restore();
    art("M-151 -14 Q-94 -131 33 -102 Q105 -86 143 7 Q84 -39 7 11 Q-92 15 -151 -14",blush);
    g.save();g.clip(art("M-151 -14 Q-94 -131 33 -102 Q105 -86 143 7 Q84 -39 7 11 Q-92 15 -151 -14",null));
    dots(.37,.58);g.restore();
    art("M-157 -32 C-97 -146 95 -121 137 -23 C85 -108 -76 -147 -157 -32");
    art("M-99 -74 Q-12 -132 81 -67 Q-11 -119 -99 -74");
    // Interpolate the upper lid down to exactly meet the lower lid.
    const ey=116-218*open+(late?24*open:0);
    const ey2=101-219*open+(late?18*open:0);
    g.beginPath();g.moveTo(-143,-8);
    g.bezierCurveTo(-80,ey,83,ey2,146,23);
    g.bezierCurveTo(83,101,-80,116,-143,-8);g.closePath();paint(g,light,black,4);
    g.save();g.clip();
    art("M-180 -120 L200 -124 L171 39 Q75 -57 -23 -40 Q-80 -38 -67 87 Q-187 91 -180 -120","#bee1cb");
    art("M116 52 Q121 27 154 21 L158 48Z",blush,black,2);
    g.save();g.translate(7 + 11*sin(3.1*t) + (late?-19:13),late?13:3+5*sin(2*t));
    disc(g,0,0,82,black);disc(g,0,0,76,cool);
    disc(g,0,0,71,late?"#7fd2c2":"#b4faea");
    g.save();g.rotate(t*.28);
    for(let i=0;i<60;i++){
      const d=42+23*rand(i+8)+hit*4;
      g.rotate(TAU/60);g.beginPath();g.moveTo(-5,73);g.lineTo(1,d);g.lineTo(5,73);
      paint(g,i%3?cool:light);
    }
    g.restore();
    disc(g,0,0,56,black);
    g.save();g.rotate(-.05+.054*sin(t*3));
    const z1=.94+.094*hit+.055*cos(t*5);
    g.scale(z1,z1);
    art("M0 -18 C-15 -51 -60 -35 -42 -4 Q-36 11 0 40 Q39 9 44 -9 C54 -42 12 -46 0 -18Z",gem,light,3);
    if(late)art("M0 -24 L11 -2 L-2 -3 L14 14 L2 16 L0 41 L-8 9 L1 9 L-14 -10 L-4 -9Z");
    oval(g,-25,-19,8,4,-.79,light);
    g.restore();
    star(-38,-40,24+6*sin(6*t),.1*sin(t*2));
    star(43,27,17+11*hit,.28);
    disc(g,-53,-11,5,light);disc(g,27,50,5,light);
    g.restore();
    g.restore();
    // A wing of eyeliner and individually curled eyelashes.
    g.beginPath();g.moveTo(-143,-8);g.bezierCurveTo(-80,ey-23,83,ey2-14,146,23);
    g.bezierCurveTo(83,ey2,-80,ey,-143,-8);g.closePath();paint(g,black);
    for(let i=0;i<15;i++){
      const p=.018+i*.059,a=1-p;
      const ex=-143*a*a*a-240*p*a*a+249*p*p*a+146*p*p*p;
      const y0=-8*a*a*a+3*ey*p*a*a+3*ey2*p*p*a+23*p*p*p;
      g.save();g.translate(ex,y0-4);g.rotate(-.97+1.57*p);
      g.scale(1.11-p*.49,1.42-.9*p);
      art("M-8 2 Q-6 -19 -20 -42 Q2 -17 5 0Z");
      g.restore();
    }
    art("M-144 -3 Q-168 -12 -197 -52 Q-157 -29 -122 -31Z");
    art("M-129 1 Q-163 -11 -186 -27 Q-151 -15 -137 -21Z");
    art("M-143 -8 C-80 112 83 98 146 23 C83 103 -80 123 -143 -8");
    for(let i=0;i<10;i++){
      const p=.04+.062*i, a=1-p;
      const x=-143*a*a*a-240*p*a*a+249*p*p*a+146*p*p*p;
      const y=-8*a*a*a+3*116*p*a*a+3*101*p*p*a+23*p*p*p;
      g.save();g.translate(x,y);g.rotate(.75-p);g.scale(1.1-p,1-p);
      art("M-5 -2 Q-7 18 -15 26 Q-3 17 4 -1Z");g.restore();
    }
    art("M-17 103 Q84 102 132 51 Q97 100 -17 103");
    // A specular tear beads up at the corner and peels away.
    const fall=clamp((u-.52)/.48), dropY=38+fall*fall*(bottom-19);
    const dropX=-95-85*smooth(fall*1.6)+10*sin(4*fall);
    if(late||u>.35){
      g.save();g.translate(dropX,dropY);
      const r=(.78+hit*.17+fall*.2)*(late?1:smooth((u-.35)/.17));
      g.scale(r,r);g.rotate(.24*(1-fall));
      art("M0 -25 C-10 -6 -27 13 -15 27 C1 42 21 29 18 11 Q14 -2 0 -25Z","#79e5ce",black,3);
      art("M-14 3 Q-15 33 17 14 Q13 32 0 31 Q-24 26 -14 3","#10606c");
      oval(g,-5,4,4,8,.35,light);disc(g,7,23,3,light);g.restore();
    }
    star(83,-65,11+hit*19,-.2);
    g.restore();g.restore();
  }
  // Rock the frame and counter-rotate the reflected horizon.
  function romeo(g,W,H,t,u,hit,n) {
    const wide = W > H * 1.15, m = min(W,H), night = n > 0;
    const dark = "#142e3c", light = "#fff8d5", rose = "#fc3033";
    const scale = min(W*.955/550, H*(wide ? .62 : .39)/274);
    const turn = .16*sin(t*1.67) + .05*hit;
    const tilt = (wide ? .04 : -.09) + .06*sin(t*2) - .08*hit;
    const bx = W*.5, by = H*(wide ? .325 : .33) - scale*(9*hit+6*cos(t*2));
    function fronds(x,y,k,c) {
      for(let j=0;j<8;j++){
        g.save();g.translate(x,y);
        g.rotate(j*TAU/8+.15*sin(t+j));g.scale(k*(j%3 ? 1 : .8),k);
        g.beginPath();g.moveTo(-2,1);g.quadraticCurveTo(14,-22,35,3);
        for(let i=8;i>0;i--){
          g.lineTo(i*4-1,4-.4*i*(9-i));
          g.lineTo(i*4-5,-.4*i*(9-i));
        }
        paint(g,c);g.restore();
      }
    }
    const back = night ? shade(g,0,H,"#ff7b5d","#ffbf83","#fff7b4") : shade(g,0,H,"#32bfbb","#91e5ce","#e1fad2");
    g.save();rect(g,back,0,0,W,H);
    // Palm shadows extend over the top of the postcard.
    for(let i=0;i<2;i++){
      g.save();g.globalAlpha*=.28;
      g.translate(i?W:0,i?H*.07:0);g.scale(i?-1:1,1);
      g.rotate(.25*sin(t*.9+i));
      fronds(-m*.02,0,m*(i ? .012 : .017),night?"#b44b40":"#056379");
      g.restore();
    }
    for(let i=0;i<9;i++){
      const x=rand(i+8)*W, y=fract(rand(i+6)-t*.03)*H;
      glint(g,x,y,(.011+.01*cos(i*7+t*3))*m,light);
    }
    g.translate(bx,by);g.rotate(tilt);g.scale(scale*cos(turn),scale);
    function rim(k,y) {
      g.beginPath();g.moveTo(0,y-68*k);
      g.bezierCurveTo(65*k,y-146*k,155*k,y-69*k,110*k,y+8*k);
      g.bezierCurveTo(86*k,y+51*k,15*k,y+106*k,0,y+106*k);
      g.bezierCurveTo(-15*k,y+106*k,-86*k,y+51*k,-110*k,y+8*k);
      g.bezierCurveTo(-155*k,y-69*k,-65*k,y-146*k,0,y-68*k);
    }
    for(const dir of [-1,1]) {
      g.save();g.translate(dir*132,0);
      rim(1,21);paint(g,"#5727403d");
      g.restore();
    }
    frame(g,-40,-40,80,31,15,"#611332",dark,3);
    frame(g,-40,-43,80,29,14,rose);
    frame(g,-30,-41,60,7,3,"#ffb582");
    for(const dir of [-1,1]){
      g.save();g.translate(dir*132,0);
      rim(1,8);paint(g,"#7c062e",dark,4);
      frame(g,dir*116-19,-52,38,33,7,"#981736",dark,3);
      frame(g,dir*116-19,-56,38,33,7,rose);
      disc(g,dir*128,-40,4,light);
      rim(1,0);paint(g,shade(g,-114,240,"#fe7957","#ff2329","#bb0829","#ff4231"),"#9d1625",3);
      rim(.975,-1);paint(g,null,"#ff8b6a",2);
      rim(.864,1);paint(g,null,"#ffb277",7);
      rim(.852,0);paint(g,dark,"#731627",6);
      g.save();rim(.834,0);g.clip();
      const p=sin(t*.72)*12 + dir*9 - turn*98;
      g.save();g.rotate(-tilt);
      rect(g,night ? shade(g,-90,105,"#111435","#aa4238","#ff8260") : shade(g,-90,110,"#12737b","#ff7171","#ffd049"),-145,-130,290,240);
      halo(g,p,0,65,"#ffbd56b4");disc(g,p,night?7:-4,night?21:32,light);
      for(let j=0;j<4;j++)oval(g,p+39*sin(13*j+t*.72),-10-j*7,47,1.3,0,"#ffab69aa");
      rect(g,shade(g,10,86,night?"#c44c45":"#51bcc4","#125062","#0d1832"),-140,10,280,110);
      for(let i=0;i<26;i++){
        const d=fract(i*.21+t*.047);
        oval(g,p+sin(i*71+t)*17,11+69*d,3+13*rand(i),.6+.5*d,0,i%3?"#ffbb6c":"#ffe9b2");
      }
      for(let i=0;i<3;i++){
        const x=-dir*17+23*i-23+21*sin(t*.74);
        const y=-29-i*6+5*cos(t*2+i), f=-4+4*cos(i+t*4);
        g.beginPath();g.moveTo(x-9,y+f);g.quadraticCurveTo(x-3,y-5,x,y);
        g.quadraticCurveTo(x+2,y-6,x+9,y+f);paint(g,null,light,2.1);
      }
      g.scale(dir,1);
      for(let i=0;i<2;i++){
        const x=52+24*i+dir*p*.41,y=-39+26*i+6*sin(t*2);
        g.beginPath();g.moveTo(56+i*21,38);g.quadraticCurveTo(x+23,4,x,y);g.quadraticCurveTo(x+27,4,67+i*27,38);paint(g,dark);
        fronds(x,y,i ? .77 : 1,dark);
      }
      g.beginPath();g.moveTo(-80,91);g.quadraticCurveTo(-12,63,46,26);g.lineTo(115,9);g.lineTo(122,110);g.lineTo(-80,110);paint(g,dark);
      g.restore();
      // A sharp blade of light passes over the curved glass.
      g.save();g.rotate(.39);g.translate(154*cos(t*1.9+dir*.6),0);
      rect(g,"#fffde638",-19,-150,32,300);rect(g,"#fffde64d",19,-150,7,300);g.restore();
      if(night&&dir>0){
        wire(g,"#1e163c",2.5,-50,-104,-33,-52,-18,-46,-6,-21,-19,5,21,29,22,47,42,71);
        wire(g,"#ffefcc",1.3,-49,-104,-32,-52,-17,-46,-5,-21,-18,5,22,29,23,47,43,71);
        wire(g,"#ffefcc",1,-18,5,-70,-2,-85,13,-104,15);
        wire(g,"#ffefcc",.9,-4,-21,12,-30,19,-27,62,-49);
      }
      g.restore();
      g.beginPath();g.moveTo(-101,-65);g.quadraticCurveTo(-64,-115,-12,-72);g.quadraticCurveTo(-69,-103,-101,-65);
      paint(g,"#fff6b8");
      glint(g,-73,-86,20+15*cos(t*4+dir)+18*hit,light,-tilt,.75);
      glint(g,32,81,12+9*cos(t*4-dir),light,-tilt,.68);
      g.restore();
    }
    g.restore();
  }
  // The claw catches. On its return the latch gives way and the prize
  // disappears behind the tinted glass at the bottom of the cabinet.
  function prize(g, W, H, t, u, hit, n) {
    const wide = W > H * 1.15, x = W * (wide ? .73 : .5), y = H * (wide ? .53 : .3);
    const s = wide ? min(W / 748, H / 407) : min(W / 450, H / 669);
    const line = "#102c37", milk = "#fff7cd", gold = "#ffc732";
    const k = u, late = n % 2, lift = late ? 1 : smooth((k - .16) / .64);
    const loose = late ? smooth((k - .48) / .19) : 1 - smooth(k / .22);
    const drop = late ? max(0, (k - .535) / .26) : 0;
    const dx = (sin(t * 2.8) * 7) + (late ? -14 + 31 * k : -14 * lift);
    const cy = y + s * (33 - lift * 55 - hit * 2);
    g.save();
    g.lineJoin = g.lineCap = "round";
    rect(g, line, 0, 0, W, H);
    g.save(); g.translate(x, y); g.scale(s, s);
    const radius = wide ? 335 : 305;
    halo(g, 0, 0, radius, late ? "#ff8461" : "#69dfca");
    const ray = pool(g, 0, 0, radius, "#fff39b68", "#fff39b28", "#fff39b00");
    g.save(); g.rotate(t * .072);
    for (let i = 0; i < 18; i++) {
      g.rotate(TAU / 18);
      g.beginPath(); g.moveTo(0,0); g.lineTo(-34, -radius); g.lineTo(27, -radius); g.closePath();
      paint(g, ray);
    }
    g.restore();
    for (let i = 0; i < 25; i++) {
      const a = i * 2.4, r = 132 + rand(i) * 80;
      glint(g, cos(a) * r, sin(a) * r, (6 + 5 * cos(i + t * 3)) * (1 + hit * .27), milk, a * .04);
    }
    g.restore();

    // Cable, socket and the ribbed spring that retracts the claws.
    g.save();
    g.translate(x + dx * s, cy); g.scale(s, s);
    const steel = (x, w) => side(g, x, w, "#1f3a41", "#8babbf", "#fff9db", "#a9cdcc", "#344968", "#2a324f", "#ffe4bf");
    rect(g, steel(-9, 18), -9, -H / s, 18, H / s - 165);
    for (let j = -182; j > -cy / s - 8; j -= 7) {
      wire(g, line, 3.5, -12, j, 12, j - 5);
      wire(g, milk, 1.8, -9, j, -2, j - 1.4);
    }
    g.translate(0,-201); g.rotate((sin(t * 2.8) * .052) - .035); g.translate(0,201);
    frame(g, -22, -217, 44, 75, 4, steel(-22, 44), line, 3);
    const bolt = (a, b, d) => {
      disc(g, a, b, d + 2, line); disc(g, a, b, d, steel(a - d, d * 2));
      wire(g, line, 2, a - d / 2, b + d / 2, a + d / 2, b - d / 2);
    };
    for (const sign of [-1, 1]) {
      g.save(); g.scale(sign, 1);
      g.translate(36, -145); g.rotate(-.43 * loose);
      g.beginPath(); g.moveTo(-8, -10); g.lineTo(13, -10); g.lineTo(119, 65);
      g.quadraticCurveTo(149, 166, 58, 205); g.lineTo(58,196);
      g.quadraticCurveTo(117, 153, 94, 82); g.lineTo(-10, 12); g.closePath();
      paint(g, shade(g, 0, 205, "#264260", "#8da9bf", milk, "#48627b", "#103d4a", "#8eb7c0", milk, "#6789a7"), line, 3);
      wire(g, milk, 3, 10, -5, 96, 56);
      wire(g, "#123f45", 2, 24, 19, 84, 61);
      bolt(105, 74, 15);
      g.restore();
    }
    // A cloth label, a deep gusset and two rows of running stitch.
    if (drop < 1.15) {
      g.save();
      g.translate(drop * 19, drop * drop * max(370, (wide ? .47 : .29) * H / s + 145));
      g.rotate(-.156 + .118 * sin(t * 3) * loose + .88 * drop);
      g.scale(1.025 + .04 * loose, 1 + .035 * lift - .04 * loose + .02 * hit);
      g.save(); g.translate(72, 39); g.rotate(.657);
      frame(g, -14, -20, 72, 35, 3, shade(g,-20,35,milk,"#fec477",milk),line,2);
      for (let i=0;i<3;i++) rect(g,"#f35c40",39+i*5,-18,2,31);
      disc(g,28,-2,7,"#ff6d36"); glint(g,28,-2,6,milk);
      g.restore();
      function heartPath() {
        g.beginPath(); g.moveTo(0, -60);
        g.bezierCurveTo(-37, -120, -125, -94, -125, -34);
        g.bezierCurveTo(-125, 22, -49, 74, -12, 100);
        g.quadraticCurveTo(1, 110, 14, 100);
        g.bezierCurveTo(71, 58, 129, 25, 129, -36);
        g.bezierCurveTo(129, -99, 38, -118, 0, -60); g.closePath();
      }
      g.save(); g.translate(8, 11); heartPath();
      paint(g, side(g, -130, 260, "#f32a36", "#770322", "#ce0b26", "#780830", "#ff6552"),line,4);
      g.setLineDash([2,6]); paint(g, null, "#e94846", 2); g.restore();
      heartPath();
      paint(g, shade(g,-92,196,"#ffb164","#f82932","#ca0621","#680627"), "#6d0728", 3);
      g.save(); g.clip();
      halo(g, -63, -49, 84, "#ffaf72");
      halo(g, 74, -40, 77, "#ff6253");
      halo(g, -5, -63, 54, "#95082bd7");
      g.save(); g.globalAlpha *= 1 - loose;
      halo(g, 5, -42, 37, "#5e092888");
      g.restore();
      halo(g, -29, 74, 71, "#ec2b3075");
      oval(g, 72, -75, 24, 4, .11, "#ffb27478");
      oval(g, -78, -69, 24, 6, -.35, "#ffebaa9e");
      oval(g, -105, -54, 6, 3, -.65, "#ffebaa91");
      for (let i=0;i<125;i++) {
        const a = rand(i)*243-120, b = rand(i+51)*186-91;
        wire(g,i%2 ? "#ffdad339" : "#6706253b",1.3,a,b,a+2.7,b-1.6);
      }
      g.restore();
      g.scale(.925,.92);
      heartPath(); paint(g,null,"#ab0b2888",3); g.setLineDash([5,6]); paint(g,null,"#ffc18d",1.65);
      g.restore();
    }
    g.save(); g.translate(0,-145); g.rotate(.13 + loose * .31);
    g.beginPath(); g.moveTo(-20, 0); g.lineTo(20,0); g.lineTo(14,79);
    g.quadraticCurveTo(19,113,2,121); g.quadraticCurveTo(-18,112,-14,79); g.closePath();
    paint(g, steel(-20,40), line, 3); bolt(0,79,12);
    g.restore();
    frame(g,-51,-188,102,53,14,steel(-51,102),line,4);
    frame(g,-54,-180,108,23,4,side(g,-54,108,"#ab3929","#ffe25e","#ffb30b","#9d3921"), line,2);
    wire(g,milk,3,-47,-175,-23,-175); bolt(-37,-141,10); bolt(37,-141,10); bolt(0,-139,14);
    glint(g,-30,-184,14+5*hit,milk);
    g.restore();

    if (!wide) rect(g, shade(g,.426*H,.165*H,"#102c3700",line),0,.426*H,W,.165*H);
    if (!wide) rect(g,line,0,H*.59,W,H*.41);
    // Two faint bands of window light pass over the glass.
    const sheen = W * (.12 + .04 * cos(.74 * t));
    for (const q of [0, .094]) {
      const px = sheen + q*W;
      wire(g, "#fffce012", q ? s * 4 : W * .065, px + .17*H, 0, px - .17*H, H);
    }
    // Warm chasing bulbs on fluted enamel rails.
    const d = min(W,H)/48;
    for (const sign of [-1,1]) {
      g.save(); if(sign<0) { g.translate(W,0);g.scale(-1,1); }
      g.scale(d,d);
      rect(g, side(g,0,2.25,"#ef4952","#a11537","#700833","#fed451","#f57f41"),0,0,2.25,H/d);
      for(let j=0;j<H/d+2;j+=3.13) {
        const on = smooth(.64 + .71 * sin(j * .4 + sign * t * 3));
        disc(g,.84,j,.9,line); disc(g,.84,j,.74,gold);
        disc(g,.84,j,.56,"#ee6928");
        if (on) {
          g.save(); g.globalAlpha *= on;
          halo(g,.84,j,2.5,"#ffc218c7"); disc(g,.84,j,.56,milk);
          g.restore();
        }
        disc(g,.7,j-.2,.21,"#fffcef");
      }
      g.restore();
    }
    g.restore();
  }
  // One small deterministic speckle plate. No new random texture on a seek.
  let pulp;
  const papers = new WeakMap();
  function stock(g, W, H) {
    if (!pulp) {
      pulp = board(162, 162);
      const q = pulp.getContext("2d"), image = q.getImageData(0, 0, 162, 162), a = image.data;
      for (let i = 0; i < a.length; i += 4) {
        const c = rand(i + 1);
        a[i] = c > 0.51 ? 255 : 42; a[i+1] = c > 0.51 ? 242 : 30;
        a[i+2] = c > 0.51 ? 199 : 33; a[i+3] = 29 * abs(2 * c - 1);
      }
      q.putImageData(image, 0, 0);
    }
    g.save();
    const z = max(0.52, min(W, H) / 490);
    if (!papers.has(g)) papers.set(g, g.createPattern(pulp, "repeat"));
    g.scale(z,z); rect(g, papers.get(g), 0,0,W/z,H/z); g.restore();
  }
  // Build curved normals from the live font's alpha mask. Three separable
  // box blurs round the letter edges. The moving type stays in lyrics(),
  // independent of the towel, including each held letter and spelling change.
  const inflatables=new Map();
  const lighting=[0,1,2].map(()=>new Uint32Array(192*192));
  function soften(src,tmp,w,h,r) {
    for(let i=0;i<w*h;i+=w) {
      let sum=0;
      for(let x=-r;x<w;x++){
        if(x+r<w)sum+=src[i+x+r];
        if(x>r)sum-=src[i+x-r-1];
        if(x>=0)tmp[i+x]=sum/(2*r+1);
      }
    }
    for(let x=0;x<w;x++) {
      let sum=0;
      for(let y=-r;y<h;y++){
        if(y+r<h)sum+=tmp[(y+r)*w+x];
        if(y>r)sum-=tmp[(y-r-1)*w+x];
        if(y>=0)src[y*w+x]=sum/(2*r+1);
      }
    }
  }
  function inflate(p,version) {
    const id=[p.font,p.text,version,p.width,p.up,p.down].join("|");
    if(inflatables.has(id))return inflatables.get(id);
    const scale=min(2,764/(p.width+24));
    const w=Math.ceil((p.width+24)*scale), h=Math.ceil((p.up+p.down+24)*scale);
    const cv=board(w,h), q=cv.getContext("2d",{willReadFrequently:true});
    q.scale(scale,scale); q.font=p.font; q.lineJoin="round";
    q.textBaseline="alphabetic";q.textAlign="left";q.lineWidth=3.8;
    q.strokeText(p.text,p.left+12,p.up+12);
    q.fillText(p.text,p.left+12,p.up+12);
    const pic=q.getImageData(0,0,w,h), rgba=pic.data;
    const z=new Float32Array(w*h), tmp=new Float32Array(w*h);
    for(let i=0;i<z.length;i++)z[i]=rgba[4*i+3]/255;
    const r=max(1,Math.round(7.2*scale));
    for(let pass=0;pass<3;pass++)soften(z,tmp,w,h,r);
    const chrome=version===1, lookup=lighting[version];
    const stops=chrome ?
      [[14,35,51],[18,87,104],[91,191,188],[255,245,219],[224,244,218],[11,130,142],[15,54,69],[211,152,91],[255,241,199],[255,255,235]]:
      version===2 ? [[66,0,30],[139,7,37],[199,16,29],[239,48,31],[255,77,32],[255,131,55],[255,197,105],[255,238,172]]:
      [[66,0,30],[139,0,37],[199,1,29],[236,9,36],[255,36,49],[255,63,63],[255,127,111],[255,229,187]];
    for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
      const i=y*w+x, j=4*i;
      if(!rgba[j+3])continue;
      const ax=(z[i-1]-z[i+1])*r*2.3,ay=(z[i-w]-z[i+w])*r*2.3;
      const nz=1/sqrt(1+ax*ax+ay*ay), nx=ax*nz,ny=ay*nz;
      // A studio reflection depends on the normal alone. Quantize at a
      // finer resolution than the highlights and reuse it across words.
      const key=((nx*95+95.5)|0)+192*((ny*95+95.5)|0);
      if(lookup[key]){
        const v=lookup[key]; rgba[j]=v&255; rgba[j+1]=(v>>>8)&255; rgba[j+2]=(v>>>16)&255;
        continue;
      }
      const lx=((key%192)-95)/95, ly=(((key/192)|0)-95)/95;
      const lz=sqrt(max(0,1-lx*lx-ly*ly)), edge=max(0,.64-lz);
      let value=chrome?.52-.42*ly+.055*cos(10*ly+lx):.155+.43*lz-.375*ly-.16*lx;
      value=clamp(value+edge*.18)* (stops.length-1);
      const a=min(stops.length-2,Math.floor(value)), blend=value-a;
      // Long strip lights, an opposing soft box and a thin hot edge.
      const strip=exp(-165*(ly+.705+.16*lx)**2-3.0*(lx+.29)**2);
      const spot=exp(-46*(lx+.38)**2-55*(ly+.48)**2);
      const bounce=exp(-135*(ly-.8)**2-5*(lx-.16)**2);
      const rim=exp(-250*(lz-.426)**2)*.35;
      const shine=min(1,strip*1.24+spot*.86+bounce*.58+rim);
      for(let k=0;k<3;k++){
        const base=stops[a][k]*(1-blend)+stops[a+1][k]*blend;
        rgba[j+k]=base+(255-base)*shine;
      }
      lookup[key]=rgba[j]|(rgba[j+1]<<8)|(rgba[j+2]<<16);
    }
    q.setTransform(1,0,0,1,0,0); q.putImageData(pic,0,0);
    const result={cv,scale};
    // Word-sized patches only. Repeated title cards share their material.
    if(inflatables.size>=12)inflatables.delete(inflatables.keys().next().value);
    inflatables.set(id,result);
    return result;
  }

  // The stationery, the sign and every sung word live on the editable
  // layer. Two faces and a finish per shot, all borrowed from the app.
  const editions = {
    inn:        ["gothic","yellowtail","marquee",sign],
    keys:       ["gothic","abril","brass",checkIn],
    swim:       ["shrikhand","shrikhand","jelly",floaties],
    dial:       ["gothic","bowlby","call",telephone],
    sipping:    ["shrikhand","modak","melt",soda],
    airmail:    ["grace","grace","letter",card],
    another:    ["instrument","pinyon","gold",sparks],
    helium:     ["bagel","bagel","helium",air],
    dash:       ["bowlby","faster","run",runner],
    romeo:      ["gothic","yellowtail","sun",romeo],
    wink:       ["londrina","marker","pow",starstruck],
    jackpot:    ["bungee","bungee","neon",prize],
    daisy:      ["garamond","gloock","bloom",pluck],
    transistor: ["gothic","anton","echo",radio],
    dusk:       ["gothic","yellowtail","marquee",shutters],
  };
  const reprise={
    romeo:["abril","shrikhand"], swim:["instrument","yellowtail"],
    jackpot:["gothic","bungee"], dial:["londrina","gothic"], dash:["londrina","bowlby"],
    another:["garamond","instrument"], transistor:["anton","gothic"], sipping:["modak","shrikhand"],
  };
  const lower=new Set(["yellowtail","pinyon","modak","shrikhand","instrument","abril","grace","garamond","gloock","londrina"]);
  const minor = /^(i|an?|was|you|to|of|my|as|is|it|or|the|and|like|that|if|me|this|on|in|your|for|her|his|do|will)$/i;
  const splitter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  let ruler;
  function fit(words, box, kind, nVisit) {
    if (!words.length) return [];
    ruler ??= board(1, 1).getContext("2d");
    const alt = nVisit%2 && reprise[kind];
    const [regular, feature] = alt || editions[kind];
    const finish = editions[kind][2];
    const focus = words.findIndex((w) => /^(heart|lover|sparkle|wrong|lose|low|another|prize|darling|sugar|cherry|run|pulse|stop|room|swim|kiss)\b/i.test(meant(w)));
    const main = focus >= 0 ? focus : max(0, words.findLastIndex((w) => !minor.test(meant(w))));
    const measured = words.map((w, index) => {
      const subject = index === main;
      const face = subject ? feature : regular;
      const font = '100px "' + face + '", "any100", sans-serif';
      ruler.font = font;
      let text = says(w);
      if (!lower.has(face)) text = text.toUpperCase();
      else if (subject || index === 0) text = text.replace(/^\p{Ll}/u, (s) => s.toUpperCase());
      const b = ruler.measureText(text);
      const left = max(0, b.actualBoundingBoxLeft || 0);
      const width = max(1, b.width, b.actualBoundingBoxRight || 0) + left;
      const up = max(52, b.actualBoundingBoxAscent || 0), down = max(4, b.actualBoundingBoxDescent || 0);
      const gap = index && words[index - 1].space !== false ? 26 : 0;
      const gain = finish === "helium" ? 1 : face === "pinyon" ? 1.28 : subject && face !== regular ? 1.23 : 1;
      const late = kit.lag && (w.over || w.run);
      const rtl = kit.RTL?.test(text);
      const steps = [];
      if (late && !rtl) {
        const chars = splitter ? [...splitter.segment(text)].map((s) => s.segment) : Array.from(text);
        let prefix = "";
        for (const [j, c] of chars.entries()) {
          prefix += c;
          steps.push({ x: ruler.measureText(prefix).width, lag: min(kit.lag(w, j), max(0, (w.end - w.start) * 0.96)) });
        }
      }
      return { w, text, font, face, width, left, up, down, gap, gain, subject, steps };
    });
    // Search a bounded set of word breaks. A long line stays legible on a
    // phone and a single word can occupy the entire field.
    const n = measured.length;
    const gaps = measured.map((p, i) => p.gap && i).filter(Boolean);
    const cuts = gaps.filter((_, i) => i % max(1, Math.ceil(gaps.length / 10)) === 0);
    const cache = new Map(), pad = finish === "jelly" || finish === "run" ? 13 : finish === "melt" ? 15 : finish === "helium" ? 7 : 10;
    function row(i, j) {
      const id = i * (n + 1) + j;
      if (cache.has(id)) return cache.get(id);
      const list = measured.slice(i, j);
      const width = list.reduce((s, p, a) => s + p.width * p.gain + (a ? p.gap : 0), 0);
      const up = max(...list.map((p) => p.up * p.gain)), down = max(...list.map((p) => p.down * p.gain));
      const height = up + down + pad * 2;
      const weight = list.every((p) => minor.test(p.text)) && n > list.length ? 0.74 : 1;
      const group = { list, width, height, up, target: box.w / (width + pad * 2), weight };
      cache.set(id, group); return group;
    }
    let best;
    for (let mask = 0; mask < 1 << cuts.length; mask++) {
      const limits = [0, ...cuts.filter((_, i) => mask & (1 << i)), n];
      if (limits.length > 7) continue;
      const rows = limits.slice(1).map((j, i) => row(limits[i], j));
      const least = min(...rows.map((r) => r.target));
      const widths = rows.map((r) => min(r.target, least * 2.8) * r.weight);
      const total = rows.reduce((a, r, i) => a + widths[i] * r.height, 0);
      const factor = min(1, box.h / total);
      const aspect = min(finish === "echo" || finish === "sun" ? 1.6 : 1.24, box.h / (total * factor));
      const area = rows.reduce((a, r, i) => a + r.width * r.height * (widths[i] * factor) ** 2 * aspect, 0);
      const score = (0.25 + area / (box.w * box.h)) * (least * factor) ** 0.39;
      if (!best || score > best.score) best = { score, factor, total, aspect, widths, rows };
    }
    let y = -best.total * best.factor * best.aspect / 2;
    best.rows.forEach((r, i) => {
      const sx = best.widths[i] * best.factor, sy = sx * best.aspect;
      let x = -r.width * sx / 2;
      for (const [j, p] of r.list.entries()) {
        x += (j ? p.gap : 0) * sx;
        p.x = x + (p.width * 0.5) * sx * p.gain;
        p.y = y + (pad + r.up) * sy;
        p.sx = sx * p.gain; p.sy = sy * p.gain;
        p.row = i;
        x += p.width * p.sx;
      }
      y += sy * r.height;
    });
    return measured;
  }

  // Slice a live word into thin columns and slow each one by a different
  // amount. A cutoff in write() still applies to every colour of the shadow.
  const inks=new Map();
  function ooze(g,p,t,age,visit) {
    const n=visit%2;
    const id=[p.text,p.font,n,p.width,p.up,p.down].join("|");
    let patch=inks.get(id);
    if(!patch){
      const w=p.width+32, h=p.up+p.down+44, z=min(2.5,1200/w);
      const cv=board(Math.ceil(w*z),Math.ceil(h*z)), q=cv.getContext("2d");
      q.scale(z,z);q.lineJoin="round";q.font=p.font;q.textBaseline="alphabetic";q.textAlign="left";
      const x=p.left+16,y=p.up+14;
      for(const [color,width,d] of [[n?"#101415":"#182b36",13,9],[n?"#ffb251":"#ff4e21",8,5],[n?"#13828a":"#573027",7,0]]){
        q.lineWidth=width;q.strokeStyle=color;q.strokeText(p.text,x,y+d);
      }
      q.fillStyle=n?"#fff2c3":p.subject?"#fff2bb":"#ffcb71";q.fillText(p.text,x,y);
      patch={cv,w,h};
      if(inks.size>=8)inks.delete(inks.keys().next().value);
      inks.set(id,patch);
    }
    const {cv,w,h}=patch;
    // Adjacent strips share an edge. A tiny overlap keeps the seams closed.
    const strips=min(74,Math.ceil(w/4)), swell=smooth(age/.56);
    for(let i=0;i<strips;i++){
      const a=i/strips, x=a*w, b=sin(t*3+x*.035+p.row*1.6);
      const wave=sin(x*.109-t*1.73);
      const y=5.1*b+2.7*wave+6*exp(-age*8);
      const drop=17.8*swell*max(0,sin(x*.076+sin(.88*t)))**6;
      g.drawImage(cv,cv.width*a,0,cv.width/strips,cv.height,x-w/2,-p.up-14+y,w/strips+.64,h+drop*.68);
    }
  }

  function write(g,p,t,finish,n) {
    const age=t-p.w.start;
    if(age<0)return;
    const held=max(.055,p.w.end-p.w.start), v=clamp(age/held), on=v<1;
    const dt=age/min(.36,held*.93), settle=exp(-3.9*dt), hop=settle*cos(dt*6.8);
    const sway=sin(t*2.7+p.x/89+p.row);
    g.save();g.translate(p.x,p.y);g.scale(p.sx,p.sy);
    if(finish==="helium"){
      g.translate(0,8*hop+2.8*sway);g.rotate(.017*sway-.036*hop);
      g.scale(1-.24*hop,1-.34*hop);
    }else if(finish==="jelly"){
      g.translate(-7*settle,9*settle+3.1*sway);g.rotate(.017*sway);
    }else if(finish==="neon"||finish==="pow"){
      g.translate(0,-8*hop);g.scale(1-.08*hop,1+.05*hop);
    }else if(finish==="run"||finish==="echo"){
      g.transform(1,0,-.091,1,-9*hop,finish==="run"?-3.1*cos(t*13+p.row):0);
    }else if(finish!=="brass"&&finish!=="letter"){
      g.translate(0,7*hop-1.6*sway);g.rotate(.037*hop);
      g.scale(1-.089*hop,1+.03*hop);
    }
    const h=p.up+p.down,x=p.left-p.width/2;
    g.font=p.font;g.textAlign="left";g.textBaseline="alphabetic";g.lineJoin="round";
    if(p.steps.length&&age<p.steps.at(-1).lag){
      const cut=p.steps.findLast(s=>age>=s.lag);
      if(!cut){g.restore();return;}
      g.beginPath();g.rect(x-p.left-18,-p.up-31,cut.x+p.left+18,h+70);g.clip();
    }
    const fill=(c,a=0,b=0)=>{g.fillStyle=c;g.fillText(p.text,x+a,b)};
    const stroke=(c,b)=>{g.lineWidth=b;g.strokeStyle=c;g.strokeText(p.text,x,0)};
    switch(finish){
      case "helium":{
        const {cv,scale}=inflate(p,n%3);
        g.drawImage(cv,-p.width/2-12,-p.up-12,cv.width/scale,cv.height/scale);
        const a=t*3+p.row*1.95;
        glint(g,-p.width*.32,-p.up+9,21*max(0,cos(a))**4,"#fff9df",.28);
        glint(g,p.width*.38,-p.up*.19,14*max(0,sin(a))**6,"#fffdea",-.13);
        break;
      }
      case "melt":ooze(g,p,t,age,n);break;
      case "run":
        fill("#18121a",4.9,8);stroke("#132736",10);stroke("#fff4d0",5);
        fill(p.subject?"#ed2a2a":"#132736");
        break;
      case "marquee":{
        fill("#082431",3,6);stroke(p.subject?"#c33625":teal,7);
        fill(p.subject?"#ffbb86":cream,1,1);
        fill(p.subject?"#fff1c8":"#fff7dd");
        if(on)glint(g,(v-.5)*p.width,-p.up+6,21*sin(v*PI),cream);
        break;
      }
      case "brass":
        fill("#5c281c9c",0,2);fill(shade(g,-p.up,h,cream,"#fff9ce",butter));
        if(on)glint(g,(v-.5)*p.width,-p.up+6,13*sin(v*PI),cream);
        break;
      case "call":
        stroke(n%3===2?navy:cream,6);fill(n%3===2?cream:p.subject?rust:navy);
        if(on)for(const d of [-1,1]){
          g.save();g.globalAlpha*=.55*(1-v);
          fill(red,d*(2+v*9),2*v);g.restore();
        }
        break;
      case "letter":
        fill(p.subject?rust:navy);
        if(p.subject){
          g.beginPath();g.moveTo(x,10+p.down);
          g.quadraticCurveTo(x+.45*p.width*v,4+p.down,x+p.width*smooth(age/.39),p.down+7);
          paint(g,null,rust,2.4);
        }
        break;
      case "bloom":
        stroke(navy,3);fill(p.subject?butter:cream);
        break;
      case "gold":
        stroke("#50261a",3.1);
        fill(shade(g,-p.up,h,"#fff9ca","#f9af56","#ffffd5","#edc173"));
        if(on)glint(g,(v-.5)*p.width,-p.up+5,23*sin(v*PI),cream);
        break;
      case "jelly":
        fill("#0b4d5e",3,6);stroke(navy,6);fill(on?"#fffcea":p.subject?cream:"#a1efe0");
        break;
      case "sun":fill("#ffbf42",2,6);stroke(cream,6);fill(p.subject?"#c61a26":"#13133c");break;
      case "neon":
        fill("#ce2e27",3,6);stroke("#180d30",8);stroke("#fa4653",4);
        fill(on?"#fff17a":p.subject?"#96edd0":"#fff7dd");
        if(on)rect(g,"#fff787",x,11,p.width*v,3);
        break;
      case "pow":
        fill("#131021",4,7);stroke("#132736",10);stroke("#fff0c8",5);
        fill(p.subject?"#d71f22":"#1c0c27");break;
      case "echo":
        stroke(cream,5);fill(on?rust:p.subject?red:navy);break;
    }
    g.restore();
  }
  function scene({ W,H }, words, { shot:s, until, title }) {
    const kind=s.scene, wide=W>1.15*H, n=s.material??s.visit??0;
    const [, , finish, draw]=editions[kind];
    const start=s.from||0, end=until??s.until??start+3, span=max(0.01,end-start);
    const progress=t=>clamp((t-start)/span);
    function area(x,y,w,h,angle=0){return {x:W*x,y:H*y,w:W*w,h:H*h,angle}}
    function bounds(){
      switch(kind){
        case "helium": return wide?area(.5,.501,.816,.72,-.04):area(.50,.515,.868,.663,-.075);
        case "inn":case "dusk":return {x:0,y:0,w:wide?463:291,h:wide?119:217};
        case "keys":return {x:0,y:wide?211:259,w:181,h:wide?98:142};
        case "airmail":return {x:0,y:9,w:wide?472:285,h:wide?118:245};
        case "sipping":case "dial":
          return wide?area(.25,.476,.404,.58,-.06):area(.495,.19,.814,.275,-.059);
        case "another":case "swim":case "daisy":
          return wide?area(.251,.48,.399,.59,-.079):area(.501,.77,.822,.302,-.063);
        case "transistor":
          return wide?area(.753,.48,.39,.45,-.087):area(.498,.761,.77,.262,-.082);
        case "dash":return wide?area(.261,.476,.419,.62,-.119):area(.502,H>W*1.35?.26:.234,.824,H>W*1.35?.35:.316,-.111);
        case "romeo":return wide?area(.5,.782,.858,.292,-.02):area(.50,.722,.842,.428,-.09);
        case "wink":return wide?area(.752,.536,.418,.67,-.05):area(.511,H>W*1.35?.72:.751,.807,.347,-.112);
        case "jackpot":return wide?area(.261,.5,.386,.664):area(.5,.749,.774,.357);
        default:return area(.5,.226,.73,.302);
      }
    }
    // An opening title belongs on the editable layer. It is not a sung
    // word, so the rehearsal and export cue lists stay untouched.
    const copy=s.billing ? (title || "No Other Heart").trim().split(/\s+/).map((text,i)=>{
      const step=min(.28,span*.128);
      return {text,start:start+i*step,end:start+(i+1)*step,space:true};
    }) : words;
    const box=bounds(), items=fit(copy,box,kind,n);
    const cue=(pattern)=>words.find(w=>pattern.test(meant(w)))?.start;
    const lift=cue(/^(lose|drops?|prize)\b/i), tear=cue(/^(eyes?|tears?)\b/i);
    const match=cue(/^(another|match(?:es)?)\b/i);
    function sync(t,event,target){
      if(event==null||event<=start+.03)return progress(t);
      if(t<event)return target*clamp((t-start)/max(.001,event-start));
      return target+(1-target)*clamp((t-event)/max(.001,end-event));
    }
    function strength(t){
      let k=0;
      for(const w of words)if(t>=w.start)k=max(k,exp((w.start-t)*7));
      return k;
    }
    function art(g,t){
      const count=words.reduce((v,w)=>v+(w.start<=t?1:0),0);
      const u=kind==="wink"?sync(t,tear,.52):kind==="jackpot"?sync(t,lift,n%2?.535:.22):
        kind==="another"?sync(t,match,.49):progress(t);
      g.save();
      draw(g,W,H,t,u,strength(t),n,count,words);
      g.restore();
      stock(g,W,H);
    }
    function lyrics(g,t){
      if(!items.length)return;
      g.save();
      if(kind==="inn"||kind==="dusk")boardPose(g,W,H,t,progress(t));
      if(kind==="keys")tagPose(g,W,H,t,progress(t));
      if(kind==="airmail")cardPose(g,W,H,t,progress(t));
      g.translate(box.x,box.y);g.rotate(box.angle||0);
      if(kind==="romeo")g.rotate(.042*sin(t*2));
      if(kind==="helium")g.rotate(.023*cos(t*1.6));
      if(kind==="transistor"){
        // Reprint only what can already be read. The outlines stack up
        // downstage on every onset, with a different rhythm on the return.
        for(let i=2;i>=1;i--)for(const dir of [-1,1]){
          g.save();g.translate(dir*W*.007*i,H*.055*i*dir*(1+.08*sin(t*2)));
          const k=1-i*.076;g.scale(k,k);g.globalAlpha*=.72-.15*i;
          for(const p of items){
            if(t<p.w.start+(p.steps.at(-1)?.lag||0)+i*.064)continue;
            g.save();g.translate(p.x,p.y);g.scale(p.sx,p.sy);g.font=p.font;
            g.textAlign="left";g.textBaseline="alphabetic";g.lineWidth=1.35;
            g.strokeStyle=n%2?rust:teal;
            g.strokeText(p.text,p.left-p.width/2,0);g.restore();
          }
          g.restore();
        }
      }
      for(const p of items)write(g,p,t,finish,n);
      g.restore();
    }
    return Object.assign((g,t)=>{art(g,t);lyrics(g,t)}, {art,lyrics});
  }

  const inserts=["swim","romeo","sipping","dial","dash","transistor","daisy","wink","jackpot"];
  const trail=["keys","dial","daisy","swim","sipping","romeo","airmail","transistor","jackpot","wink","dash","helium","inn"];
  function script({lines=[],duration=0}){
    // Reassemble host phrases before matching, without mutating anyone's
    // spelling or stored word timing. Keep overlapping vocals together.
    const linesIn=[];
    for(const l of lines){
      if(!l.words?.length)continue;
      const a=max(0,min(...l.words.map(w=>w.start))), b=max(a+.001,...l.words.map(w=>w.end??w.start));
      const latest=max(...l.words.map(w=>w.start));
      const prev=linesIn.at(-1);
      const same=prev&&l.line!=null&&l.line===prev.key;
      // Many files round the previous release a few ms into the next
      // entrance. Preserve the word data but cut at the entrance. A real
      // duet, or a previous word with no time to be read, stays together.
      const touching=prev && (prev.end-a>.040001 || a-prev.latest<.04);
      if(prev&&(same||touching)){
        prev.latest=max(prev.latest,latest);prev.end=max(prev.end,b);prev.words.push(...l.words);prev.chorus ||= l.chorus;
        if(!same)prev.label+=" / "+(l.label||l.text||"");
      }else linesIn.push({key:l.line,start:a,end:b,latest,words:l.words.slice(),label:l.label||l.text||"",chorus:l.chorus});
    }
    const program=[], uses={}, shots=[];
    const length=max(duration,linesIn.at(-1)?.end||0);
    let walk=0, rest=0;
    function phrase(scene,l,words){
      const first=max(0,words[0].start), last=max(first+.001,...words.map(w=>w.end??w.start));
      program.push({scene,words,first,last,label:l.label,chorus:l.chorus});
    }
    let chorus=0;
    for(const l of linesIn){
      const w=l.words, text=w.map(meant).join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
      const part=(pattern,first,next)=>{
        const j=w.findIndex((v,i)=>i>0&&pattern.test(meant(v)));
        if(j>0&&w[j].start-l.start>=.58&&l.end-w[j].start>=.38&&w[j].start>=max(...w.slice(0,j).map(p=>p.end))-.0001){
          phrase(first,l,w.slice(0,j));phrase(next,l,w.slice(j));
        }else phrase(first,l,w);
      };
      // The semantic anchors work on entire lines and on short timed
      // phrases. Save the cut for a strong syllable when the line allows it.
      if(/\bno other\b/.test(text))phrase(chorus++%2?"helium":"inn",l,w);
      else if(/\b(belongs?|another|match(?:es)?)\b/.test(text)){
        const at=w.findIndex(p=>/^(belongs?|another)\b/i.test(meant(p)));
        if(at>=2&&w[at].start-l.start>.68&&l.end-w[at].start>.39&&w[at].start>=max(...w.slice(0,at).map(p=>p.end))){
          phrase("daisy",l,w.slice(0,at));phrase("another",l,w.slice(at));
        }else phrase("another",l,w);
      }
      else if(/\bsparkle\b/.test(text))part(/^(right|back|eyes?)/i,"romeo","wink");
      else if(/\b(eyes?|tears?|wink|blink)\b/.test(text))phrase("wink",l,w);
      else if(/\b(lover|try|run|race|dash)\b/.test(text))phrase("dash",l,w);
      else if(/\b(lose|win|prize|claw|drops?)\b/.test(text))phrase("jackpot",l,w);
      else if(/\b(low|tide|deep|sea|swim|float|pool)\b/.test(text))phrase("swim",l,w);
      else if(/\b(down|melts?|drip|sugar|soda|cherry|straw)\b/.test(text))phrase("sipping",l,w);
      else if(/\b(wrong|ring|call|dial|phone)\b/.test(text))part(/^(to|help|think)\b/i,"dial","airmail");
      else if(/\b(stubborn|radio|pulse|heart)\b/.test(text))part(/^(rambl|doubt)/i,"transistor","helium");
      else if(/\b(rambl\w*|echo|away|talk|repeat)\b/.test(text))phrase("transistor",l,w);
      else if(/\b(true|keys?|check)\b/.test(text))phrase("keys",l,w);
      else if(/\b(glasses|darling|sunny|sunshine|place)\b/.test(text))phrase("romeo",l,w);
      else if(/\b(motel|room|vacancy|neon)\b/.test(text))phrase("inn",l,w);
      else if(/\b(daisy|petals?|maybe|love|doubt)\b/.test(text))phrase("daisy",l,w);
      else if(/\b(send|letter|postcard|kiss|help)\b/.test(text))phrase("airmail",l,w);
      else if(/\b(helium|balloons?|vinyl)\b/.test(text))phrase("helium",l,w);
      else {
        if(trail[walk%trail.length]===program.at(-1)?.scene)walk++;
        phrase(trail[walk++%trail.length],l,w);
      }
    }
    function add(scene,from,part){
      // An instrumental insert must never consume the first sung variation.
      const id=part ? scene : "rest-"+scene;
      const visit=uses[id]||0;uses[id]=visit+1;
      // The host rehearses one representative of each material offscreen.
      const material=visit+(scene==="inn"&&shots[0]?.billing?1:0);
      const thing=["inn","swim","sipping","dial","helium"].includes(scene)?material%3:material%2;
      shots.push({scene,from,way:0,visit,thing,material,words:part?.words||[],label:part?.label||"No Other Heart",
        chorus:part?.chorus,wipe:"cut"});
    }
    function interlude(a,b,following){
      if(b<=a)return;
      const count=max(1,Math.round((b-a)/3.45));
      for(let j=0;j<count;j++){
        let set="inn";
        if(shots.length){
          do set=inserts[rest++%inserts.length];
          while(set===shots.at(-1)?.scene||(j===count-1&&set===following));
        }
        add(set,a+(b-a)*j/count);
      }
    }
    for(const [i,l] of program.entries()){
      const prev=program[i-1];
      let at=min(l.first,max(prev?.last||0,l.first-.16));
      if(!i){
        if(at>=2.6){
          interlude(0,at,l.scene);
          if(shots[0].scene==="inn")shots[0].billing=true;
        }
        else at=0;
      }else if(at-prev.last>3.7)interlude(prev.last+.58,at,l.scene);
      add(l.scene,at,l);
    }
    const last=program.at(-1);
    if(!last||length-last.last>2.65){
      const a=last?last.last+.42:0;
      const end=length-a>8.5?length-5.8:a;
      interlude(a,end,"dusk");
      if(length>end)add("dusk",end);
    }
    shots.forEach((s,i)=>s.until=shots[i+1]?.from??length);
    return shots;
  }
  // The host supplies its own editable title cards when the words are missing.
  function stage(shots,end){
    shots.forEach((s,i)=>Object.assign(s,{scene:i?trail[(i-1)%trail.length]:"inn",way:0,visit:Math.floor(i/trail.length),
      wipe:"cut",until:shots[i+1]?.from??end}));
  }
  return {
    id:"heart", name:"No Other Heart",
    match:(title,artists)=>/^no other heart\b/i.test(title)&&artists.some(a=>/^mac demarco$/i.test(a.trim())),
    casts:[{loud:["bagel"],voice:"gothic",odd:"grace"}],
    needs:[...new Set(Object.values(editions).flatMap(([a,b])=>[a,b]))],
    hits:["stamp"],knock:0,shout:0,gusto:0,life:0,grit:.05,ways:[0],wipes:["cut"],
    only:{inn:1},titles:["inn"],rest:"inn",photos:[],
    inks:[{ground:navy,hero:cream,a:red,b:lagoon,mode:"source-over"}],
    scenes:Object.fromEntries(Object.keys(editions).map(id=>[id,scene])),
    script,stage
  };
});
