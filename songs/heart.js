// Mac DeMarco · No Other Heart · HEART TROUBLE
// A different definition of a heart on every cut. Times are read from
// the song, including the physical cues, the returns and the final blink.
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

  const cream = "#fff4d5", carbon = "#130f18";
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

  // A soft studio sky for a title made of inflated type.
  function air(g,W,H,t,u,hit,n) {
    const m=min(W,H), night=n%3===1, sunset=n%3===2;
    const clouds=night?["#372456","#8864ad","#e590bb"]:sunset?["#ec6790","#ffae89","#fff7c0"]:["#60b7ed","#e6f4f3","#fffef8"];
    rect(g,shade(g,0,H,...(night?["#08002b","#321165","#d243aa"]:sunset?["#ff7276","#ffbd91","#ffee99"]:["#087ee9","#4fcffc","#b9edff"])),0,0,W,H);
    halo(g,.77*W,.13*H,.76*m,night?"#ff52bc74":"#fffcdea6");
    for(let i=0;i<8;i++){
      const r=m*(.11+.18*rand(i+5));
      const x=fract(i*.618+t*(.012+.006*rand(i+4)))*(W+r*3.2)-1.6*r;
      const y=H*(i<4?.91+.08*sin(i*2):.056*cos(i*4));
      g.save();g.translate(x,y);
      for(let j=0;j<7;j++){
        const d=r*(.40+.48*rand(i*3+j)), xx=(j-3)*r*.35, yy=d*rand(i+j*7)*.7;
        disc(g,xx,yy,d,pool(g,xx-d*.26,yy-d*.64,d*1.67,clouds[2],clouds[1],clouds[0]));
      }
      g.restore();
    }
    for(let i=0;i<31;i++){
      const x=rand(i+22)*W, y=fract(rand(i+123)-t*.044)*H, r=m*(.009+.027*rand(i));
      if(i%4){
        glint(g,x,y,r*(.5+.47*sin(i+t*2.9)+hit*.24),"#fffadd");
      }else {
        g.save();g.translate(x,y);g.rotate(sin(t+i)*.26);
        heart(g,0,0,r*2.4,night?"#ffcc6d":sunset?"#ff465b":"#fff7e9");
        g.restore();
      }
    }
  }

  // Build curved normals from the live font's alpha mask. Three separable
  // box blurs round the letter edges. The moving type stays in lyrics(),
  // independent of the sky, including each held letter and spelling change.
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
      [[12,8,37],[59,29,116],[168,117,220],[255,245,219],[200,222,255],[42,60,158],[16,8,62],[116,142,225],[242,249,255],[255,231,251]]:
      version===2 ? [[50,8,77],[46,26,151],[67,73,239],[36,109,245],[63,161,255],[124,223,248],[178,202,255],[236,251,255]]:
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

  // Psychedelic pool. Each band follows the same wandering contour.
  function lava(g,W,H,t,u,k,n) {
    const m=min(W,H), D=Math.hypot(W,H), x=W*(.47+.10*sin(.83*t)), y=H*(.49+.12*cos(t*.62));
    const dyes=n%2?["#002d36","#00e55d","#053bad","#ebfc34","#00ae6f","#0e188a","#0f8771"]:
        ["#ea3278","#fe6716","#ffe318","#fe9030","#e22063","#711390","#390855"];
    rect(g,dyes[0],0,0,W,H);
    const flow=fract(t*.48);
    for(let i=18;i>=0;i--){
      const rad=(i+flow)*D*.058;
      g.beginPath();
      for(let j=0;j<105;j++){
        const a=j*TAU/104;
        const r=rad*(1+.1*sin(a*4+rad/m*3-t*1.62)+.047*cos(a*7-t*.92)+.017*sin(a*13+t));
        g.lineTo(x+r*cos(a),y+r*sin(a));
      }
      g.closePath();paint(g,dyes[((i-Math.floor(t*.48))%7+7)%7]);
    }
    for(let i=0;i<16;i++){
      const x=rand(i+8)*W, y=fract(rand(i+9)+t*.085)*H, r=(.006+rand(i)*.034)*m;
      star(g,x,y,r*(1+.27*sin(i+t*3)),t+i,cream,6,.22);
    }
  }
  // The shoes touch down on alternating half-cycles. The second sprint
  // has become a shuffle. The tongue, hands and knees lag the gait.
  const runnerPaths = new Map();
  function runner(g, W, H, t, u, hit, n) {
    const wide = W>H*1.15, spent = n%2, night = "#181422", white = "#fffbe2", cream = "#fff0bc", blue = "#2958cb";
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
    rect(g,shade(g,0,H,"#ffdd24","#ffec45","#ffbe12"),0,0,W,H);
    // Strips of cloud bank over the horizon.
    for(let i=0;i<6;i++) {
      const px=(W+385*scale)*fract(rand(14+i)-time*(.025+i*.004))-160*scale;
      g.save();g.translate(px,road-(18+rand(i+9)*157)*scale);g.scale(scale,scale);
      g.globalAlpha*=.68;
      trace("M-91 0 Q-86 -12 -58 -12 Q-49 -29 -22 -21 C-13 -67 53 -51 53 -21 Q87 -25 91 -8 Q125 -7 127 0 Z",cream);
      wire(g,white,3,-126,10,57,10);wire(g,white,4,71,10,96,10);g.restore();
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
  // Anatomical copperplate. The second pull through the press is an X-ray.
  const organCuts = new Map();
  function organ(g,W,H,t,u,hit,n) {
    const blue=n%2, wide=W>1.15*H, d=min(H*(wide?.91:.58)/320,W*(wide?.415:.828)/254);
    const night=blue?"#000d35":"#0b070f", light=blue?"#eaffff":"#fff6ce";
    const gold=blue?"#67faff":"#ffcf6f", dark=blue?"#010b43":"#240c16", vein=blue?"#1deeff":"#4fa3b3";
    const red=blue?"#1591ff":"#eb3830";
    const beat=fract(t*1.22), lub=exp(-430*(beat-.16)**2), dub=exp(-260*(beat-.4)**2);
    const pulse=.82*lub+.48*dub+.26*hit, turn=sin(.91*t)*.94;
    const x=W*(wide?.266:.5), y=H*(wide?.5:.621)+d*4*cos(1.7*t);
    g.save();
    rect(g,night,0,0,W,H);
    halo(g,x,y,314*d,blue?"#0849f3ab":"#b00d2599");
    for(let i=0;i<148;i++){
      const a=rand(i+8)*W, b=H*fract(rand(i+38)-t*.011);
      if(wide?a>W*.54:b<H*.30) continue;
      if(i%11===2) glint(g,a,b,(4.5+3*sin(i+t*2))*d,gold,.12);
      else disc(g,a,b,(.3+.66*rand(i))*d,light);
    }
    g.translate(x,y);g.scale(d,d);
    g.lineJoin=g.lineCap="round";
    function cut(s,fill,line,w=1){
      let p=organCuts.get(s);
      if(!p) {p=new Path2D(s);organCuts.set(s,p)}
      if(fill){g.fillStyle=fill;g.fill(p)}
      if(line){g.lineWidth=w;g.strokeStyle=line;g.stroke(p)}
      return p;
    }
    function orbit(r,a,b,w,k=0){
      g.beginPath();g.arc(0,0,r,a,b);
      paint(g,null,k?gold+"7a":gold,w);
    }
    // A black sun with a fine, graduated brass limb.
    halo(g,0,0,192,blue?"#00fafaaf":"#ffab40c2");
    disc(g,0,0,125,blue?"#032072":"#1d0a11");
    g.save();g.rotate(.092*t);orbit(125,0,TAU,1.6);orbit(130,0,TAU,.6);
    orbit(134,1.2,4.7,.7,1);
    for(let i=0;i<144;i++){
      g.rotate(TAU/144);
      const h=i%12===0?37:i%3===0?17:6;
      wire(g,gold+"8e",i%3?.53:1,0,131,0,131+h*(.84+.18*sin(i+t*3)));
    }
    g.restore();
    g.save();g.rotate(-.53+sin(.51*t)*.17);
    oval(g,0,0,205,64,0,null,gold+"a4",.9);
    const a=1.36*t;
    glint(g,205*cos(a),64*sin(a),15,gold,.4);
    g.restore();
    // Crosshatch follows the contour of each plate.
    function hatch(p,x,y,w,h,angle,step,c){
      g.save();g.clip(p);g.translate(x,y);g.rotate(angle);g.beginPath();
      for(let j=-h;j<h;j+=step){
        g.moveTo(-w,j);g.quadraticCurveTo(-w*.1,j-w*.32,w,j+10*sin(j*.015));
      }
      paint(g,null,c,step*.24);g.restore();
    }
    const hot=blue?["#c6ffff","#41effb","#1371ff","#000f65","#00adff"]:["#ffdd9c","#fa6743","#d8242c","#651120","#c4352e"];
    const cold=blue?["#fcffff","#bdfafa","#239dfe","#0e42b5","#0df8ff"]:["#ccf7df","#56a5ba","#20587f","#182b4b","#448099"];

    g.save();g.translate(turn*4,-1.7*pulse);g.rotate(-.086+.043*cos(t));
    // Posterior vessels. The branches of the aortic arch fan towards the neck.
    const tube=(path,x,y,w,colors,angle)=>{
      const p=cut(path,side(g,x,w,...colors),dark,2.4);
      hatch(p,x+w*.5,y,w*1.17,64,angle,3.8,dark+"85");
      cut(path,null,colors[0]+"9f",.9);
    };
    tube("M31-56Q62-76 63-118L80-117Q78-88 84-74L96-64L86-38Z",48,-81,36,cold,-.23);
    tube("M-91-35Q-92-64-80-93L-79-119L-43-118Q-49-91-35-79L-42-34Z",-83,-88,42,cold,.04);
    tube("M-19-35L-30-89Q-44-133-41-151L-22-153Q-22-108-7-105L-11-159L5-158L8-121Q20-118 26-152L40-148Q34-116 51-107Q69-94 62-47Z",-36,-120,84,hot,.13);
    tube("M-51-23Q-56-58-47-87C-35-136 56-133 62-80L70-39L42-49L26-78Q6-105-7-84Q-18-72-9-44Z",-51,-81,102,hot,-.41);
    cut("M-44-47Q-53-114-7-115M-35-130L-36-145M-4-151L-2-129M30-128L34-141",null,light+"b5",2.4);
    cut("M-12-52Q-24-118 33-84M-21-60Q-29-93-11-99",null,dark+"84",2.6);
    for(const [x,y,a,r,c] of [[-61,-119,.023,18,cold],[-31,-152,-.07,9,hot],[-3,-159,.03,8,hot],[33,-150,.25,7,hot],[72,-118,.09,9,cold]]){
      oval(g,x,y,r,r*.25,a,dark,c[0],1.7);
      oval(g,x+1,y,r*.78,r*.17,a,c[3]);
    }
    cut("M39-61Q87-83 110-74L108-58L71-46L109-50L108-33L69-17Z",shade(g,-78,58,...hot),dark,2);
    cut("M65-63L106-73M70-41L107-48",null,light+"ae",1.3);
    const trunk=cut("M-38-11Q-19-43 4-68Q38-101 89-99L94-78Q39-74 35-31L24 0Z",shade(g,-100,84,...cold),dark,2.4);
    hatch(trunk,26,-52,109,55,.89,3.9,dark+"78");
    cut("M-14-35Q14-93 82-94",null,light+"cd",3);
    cut("M-3-34Q24-82 68-86M16-15Q24-60 51-75",null,cold[3],2);
    oval(g,92,-89,4.5,10.6,-.19,dark,cold[0],1.8);
    // The base is anchored. Shortening and torsion are strongest at the apex.
    g.translate(0,-38);g.transform(1-.05*pulse,0,.042*turn-.048*pulse,1-.10*pulse,0,0);g.translate(0,38);
    const tissue="M-91-52C-116-24-111 32-87 60Q-57 96-3 124C24 141 58 154 71 142Q99 121 106 64C112 27 99-21 72-40Q47-60 17-44Q-9-32-37-52Z";
    const body=cut(tissue,pool(g,-44,-1,167,...hot),dark,4);
    hatch(body,-2,32,211,164,.64,3.7,dark+"a7");
    hatch(body,-14,54,211,163,-.32,5.6,dark+"54");
    g.save();g.clip(body);
    const left=cut("M24-38Q-11-8 22 40Q56 99 55 124L64 153L107 130L137 35L98-36L53-62Z",pool(g,57,-11,140,...hot),dark,3);
    hatch(left,72,49,133,143,1.07,3.3,dark+"a7");
    hatch(left,106,88,103,87,-.57,5,dark+"90");
    cut("M32-27Q84-42 97 25Q113 99 66 137",null,light+"8e",3);
    cut("M-96 14Q-71 82-9 101M-81 19Q-54 76 8 103M-33 86Q-7 113 32 124",null,dark+"6c",2.4);
    cut("M-80-18Q-78 12-55 27M52-18Q73-11 78 13",null,light+"a0",2.6);
    if(blue){
      // An inverted exposure picks up the ventricular cavities.
      cut("M-72-8Q-21-24-1 35L28 102Q-76 61-72-8M48-8Q93-3 79 74L67 108Q20 21 48-8","#00103eaa","#84ffffb8",2);
    }
    g.restore();
    cut(tissue,null,gold,1.5);
    // Auricles fold over the roots.
    const ears=[
      ["M-91 1Q-112-2-106-30Q-101-75-73-76Q-60-81-39-69Q-17-69-27-48Q-39-37-51-44Q-72-33-76-11Z",-78,-56],
      ["M35-39Q40-63 66-60Q86-53 93-23Q64-34 51-23Q32-16 35-39Z",54,-53]
    ];
    for(const [s,x,y] of ears){
      const p=cut(s,pool(g,x,y,66,...hot),dark,2.8);
      hatch(p,x,y,81,62,-.52,3.6,dark+"ad");cut(s,null,light+"7f",1);
    }
    cut("M-98-28Q-94-64-70-70M43-44Q56-65 76-44",null,light+"bb",2.5);
    // Coronary arteries cast narrow shadows into the ventricular furrows.
    g.save();g.clip(body);g.translate(4*turn,0);
    function branch(s,w,c){
      cut(s,null,dark+"c8",w+2.2);cut(s,null,c,w);
      g.save();g.translate(-.4,-.23*w);cut(s,null,light+"bf",max(.5,w*.22));g.restore();
    }
    const branches=[
      "M15-38Q2-2-24 0T-58-8M-5-5Q-33-12-46-27",
      "M14-10Q20-23 42-16T84-18M37-16L51-7L74-6",
      "M24 33C36 15 34 9 60 8T91 28M54 9L63 21L84 30",
      "M21 21Q-13 30-20 15T-62 7M-19 18L-46 26L-61 20",
      "M38 61C53 29 67 33 83 46L96 42M73 40Q82 52 95 56",
      "M36 56C6 66 7 28-28 41L-46 37M-8 41Q-25 46-31 60L-41 64",
      "M42 77Q35 72 26 74L9 68Q-3 65-19 74M7 68Q-8 71 8 91",
      "M49 85Q64 51 84 68M64 65L70 82Q72 89 83 90",
      "M56 110C39 100 35 107 29 91M43 104L24 106L14 99",
      "M55 115Q72 100 72 88M-79 13Q-63 34-65 62M-46 71Q-45 82-23 101"
    ];
    for(let i=0;i<branches.length;i++)branch(branches[i],2.42-i*.117,i%3===0?vein:gold);
    branch("M-30-56C-57-22-88-33-83 8Q-70 73-3 93Q29 133 63 139",3.4,vein);
    branch("M20-38C-6-4 14 29 24 48C42 74 42 100 52 125",4.4,vein);
    branch("M26-42C5-4 15 14 30 39C51 77 48 92 61 133",5.2,red);
    branch("M18-32Q12-16 1-29Q-17-49-52-30Q-88-16-75 21Q-67 48-54 56",4.4,gold);
    g.restore();g.restore();
    for(let j=0;j<3;j++){
      const a=t*.3+j*2.09;
      glint(g,128*cos(a),128*sin(a),9+7*cos(a*3+hit),light,-.23);
    }
    g.restore();
  }
  // The striped bell is a translucent print made by wrapping scalloped
  // meridians over a dome. Cache only the two colourways. Everything
  // suspended below it follows a delayed wave from the current stroke.
  const bells = [], distant = [];
  function deepSea(g,W,H,t,u,hit,n) {
    const wide = W>H*1.15, m = min(W,H), warm = n%2;
    const glow = warm ? "#ff375c" : "#008cfa", rim = warm ? "#ffbd56" : "#37fffd";
    const milk = warm ? "#fff7ba" : "#dbfffb", ray = warm ? "#ff538e" : "#3bd6ff";
    const core = warm ? "#ff651b" : "#00dfed", dusk = warm ? "#5d073d" : "#042060";
    const floor = warm ? "#100323" : "#010722";
    if (!bells[warm]) {
      const map = board(768,540), b = map.getContext("2d");
      b.translate(384,340); b.scale(3.43,3.43);
      b.lineJoin = "round";
      const r = (a,v) => {
        const d = 99*sin(v*1.69), h = (1-cos(a*22))*.5, edge = v**13;
        const x = d * sin(a) * (1 - .026*h*v + .023*edge*h);
        const y = -84*cos(v*1.69) + .21*d*cos(a) + edge*(h*6 + sin(a*8)*1.5);
        return [x,y];
      };
      // The underside is visible through a translucent skirt.
      oval(b,0,9,97,21,0,pool(b,5,-12,116,milk,core+"af",glow+"72",dusk+"97"),ray+"ab",1.3);
      for (let j=0;j<20;j++) {
        const a=PI*j/20;
        wire(b,milk+"a9",.8,0,-12,93*cos(a),10-23*sin(a));
      }
      halo(b,0,-15,85,core+"c4");
      for(let j=0;j<9;j++) {
        const a=(j-4)*.68;
        oval(b,37*sin(a),-14+8*cos(a),9+abs(cos(a))*4,21,-a*.31,
          pool(b,37*sin(a),-11,19,milk,core+"ec",glow+"70"),milk+"82",.84);
      }
      b.beginPath();
      for(let i=0;i<=40;i++) b.lineTo(...r(-PI/2,i/40));
      for(let i=0;i<=165;i++) b.lineTo(...r((i/165-.5)*PI,1));
      for(let i=40;i>=0;i--) b.lineTo(...r(PI/2,i/40));
      b.closePath();
      paint(b,pool(b,0,6,101,dusk+"67",glow+"8f",core+"8b",ray+"c9",rim),milk,1);
      b.save(); b.clip();
      const mesh=shade(b,-84,121,milk+"fe",rim+"7e",ray+"20",glow+"36",dusk+"a1",core+"d9",milk);
      rect(b,mesh,-103,-89,206,137);
      for(let i=-11;i<11;i++){
        const a=i*PI/22;
        b.beginPath();
        for(let k=0;k<=35;k++) b.lineTo(...r(a,k/35));
        for(let k=35;k>=0;k--) b.lineTo(...r(a+PI/22,k/35));
        b.closePath();
        paint(b,i%2 ? shade(b,-78,128,rim+"a1",core+"6c",ray+"0f",milk+"88")
          : shade(b,-79,116,milk+"50",dusk+"66",dusk+"91",core+"ce"),rim+"44",.55);
        // Thread fine, diverging canals down the bell.
        for(let j=0;j<4;j++){
          b.beginPath();
          const branches = a+PI/22*(i%2 ? .98 : .02);
          for(let k=0;k<=44;k++){
            const v=.04+.96*k/44;
            b.lineTo(...r(branches+(i%2?-1:1)*j*.021*v*v+.003*sin(k*.29),v));
          }
          paint(b,null,j===0 ? milk+"d5" : rim+"93",j===0 ? .9 : .4);
        }
        for(let j=0;j<33;j++){
          const v=rand(j+i*93)*.73+.24;
          const [x,y]=r(a+rand(j+i*51)*PI/22,v);
          disc(b,x,y,(.17+rand(j*4-i)*.57)*v,milk+"a0");
        }
      }
      halo(b,-14,-65,60,rim+"8d");
      halo(b,-27,-73,34,milk+"94");
      halo(b,48,-53,43,core+"87");
      for(let i=0;i<80;i++){
        const a=rand(i)*TAU, s=12+rand(i+11)*40;
        oval(b,cos(a)*s-10,sin(a)*s*.23-64,.36+rand(i+2)*1.5,.61,-.3,milk+"78");
      }
      b.restore();
      for(let i=0;i<=132;i++){
        const [x,y]=r(PI*(i/132-.5),1);
        halo(b,x,y,8,core+"68");disc(b,x,y,rand(i)*1.25+.39,milk);
        disc(b,x,y-2.9,rand(i)*.56+.2,milk);
      }
      bells[warm]=map;
      const small=board(86,115), z=small.getContext("2d");
      z.translate(43,36);z.scale(1/3,1/3);
      halo(z,0,20,121,core+"85");
      z.beginPath();
      for(let j=-7;j<=7;j++){
        z.moveTo(j*13,3);
        z.bezierCurveTo(j*11,64,5*j,64,j*10+12*cos(j*3),125+94*rand(j));
      }
      paint(z,null,shade(z,0,210,ray,ray+"00"),2.9);
      z.drawImage(map,-384/3.43,-340/3.43,768/3.43,540/3.43);
      distant[warm]=small;
    }
    function jelly(x,y,size,tilt,o,seed,near){
      const time=t*1.73+seed, q=.5+.5*cos(time*1.45), lift=q*q*q;
      const span=1-.134*lift-.019*hit;
      g.save();g.globalAlpha*=o;g.translate(x,y);
      g.scale(size/100,size/100);g.rotate(tilt+.098*sin(time*.45));
      g.translate(7*sin(time*.59),10*sin(time*1.45-.7));
      if (!near) {
        g.scale(span,1+.08*lift);
        g.drawImage(distant[warm],-129,-109,258,345);
        g.restore();return;
      }
      halo(g,0,-13,174,glow+"74");
      const edge=shade(g,-8,296,ray+"a0",core+"db",rim+"98",glow+"00");
      // Hairlike tentacles trail the moving margin of the bell.
      const count=23;g.beginPath();
      for(let i=0;i<count;i++){
        const a=PI*(i/count-.5);
        const length=108+rand(i+seed)*215;
        const sway=rand(i+23)+.55;
        for(let j=0;j<=48;j++){
          const v=j/48,w=length*v;
          const d=19*sin(w*.025-time*.67+seed)+12*cos(w*.041+time*.6)+9*sin(a*5-v*9-time);
          const base=sin(a)*89*(1-.12*(.5+.5*cos(time*1.45-v*4))**3);
          const x=base*(1-v*.38)+(d+23*sin(a*3+time*.6)+6*cos(w*.095*sway+i-time))*smooth(v*3);
          if(j)g.lineTo(x,w+10+18*cos(a));
          else g.moveTo(x,10+18*cos(a));
        }
      }
      paint(g,null,edge,.57);
      // Ruffled ribbons fold over a sinuous core. Their two edges have
      // slightly different travelling waves, so the folds turn over.
      const folds=5;
      for(let i=0;i<folds;i++){
        const off=i-(folds-1)*.5;
        const length=111+rand(i+seed)*104;
        const silk=shade(g,0,length,milk+"ac",core+"c4",ray+"7d",rim+"00");
        const ridge=shade(g,0,length,ray+"df",milk+"cf",rim+"b5",ray+"00");
        function ribbon(v,dir){
          const h=length*v, f=time-h*.057+i*2.7;
          const drift=16*sin(h*.032-time*.67+seed)+10*cos(h*.039+time*.6);
          const d=off*18+drift*smooth(v*3)+9*cos(f);
          const w=(13.1-9*v)*(.74+.22*sin(f*2.1));
          const x=d+dir*w*(1+.45*cos(h*.61-time*3+i*8)) + 6*sin(h*.17-time*2+i);
          const y=h+5*sin(h*.25+dir*1.1-time*1.2);
          return [x,y];
        }
        const rows=98;
        g.beginPath();
        for(let j=0;j<=rows;j++)g.lineTo(...ribbon(j/rows,1));
        for(let j=rows;j>=0;j--)g.lineTo(...ribbon(j/rows,-1));
        g.closePath();paint(g,silk,ridge,1.1);
        {
          g.beginPath();
          for(let j=0;j<47;j++){
            const v=j/47;
            g.moveTo(...ribbon(v,-1));g.lineTo(...ribbon(v+.031,1));
          }
          paint(g,null,ridge,.53);
        }
      }
      g.scale(span,1+.086*lift);
      g.drawImage(bells[warm],-384/3.43,-340/3.43,768/3.43,540/3.43);
      halo(g,0,-8,103,rim+"35");
      halo(g,0,18,40+lift*17,milk+"65");
      g.restore();
    }

    rect(g,shade(g,0,H,warm?"#481554":"#033e79",floor,warm?"#09021f":"#000417"),0,0,W,H);
    halo(g,.36*W,-.2*m,m*.93,ray+"63");
    for(let i=0;i<23;i++){
      const x=W*(rand(i+3)+.033*sin(t*.4+i)), h=m*(.37+rand(i+2)*.72), w=m*(.022+rand(i+5)*.11);
      g.beginPath();g.moveTo(x,0);g.lineTo(x+w,0);g.lineTo(x+w-h*.43,h);g.lineTo(x-h*.5,h);
      paint(g,shade(g,0,h,ray+"13",rim+"00"));
    }
    const sign=warm?-1:1;
    g.save();
    if(warm){g.translate(W,0);g.scale(-1,1)}
    for(let i=0;i<8;i++){
      const a=i+7, z=.043+rand(i+21)*.066;
      const y=H*(fract(rand(a)-t*.011-.066*u)*1.23-.15);
      jelly(W*(rand(i+72)+.033*sin(t*.3+i)),y,m*z,.3*sin(i),.18+.28*rand(i+23),a,false);
    }
    if (wide){
      jelly(W*(.17+.025*u),H*(.49-.12*u),m*.236,-.34,.92,6,true);
      jelly(W*(.863-.02*u),H*(.35-.094*u),m*.292,.19,1,1,true);
    }else{
      jelly(W*(.298-.102*u),H*(.877-.066*u),m*.35,-.49,1,6,true);
      jelly(W*(.665+.10*u),H*(.239-.086*u),m*.365,.41,1,1,true);
    }
    g.restore();
    for(let i=0;i<243;i++){
      const a=i+61, d=rand(i+53), x=W*fract(rand(a)+sign*t*d*.006+.01*sin(t*.49+i));
      const y=H*fract(rand(i+128)-t*(.004+d*.017));
      const r=.0006*m*(1+4*rand(i)*d);
      g.save();g.globalAlpha*=.25+.58*d*(.5+.5*sin(t+i));
      if(i%11===0)halo(g,x,y,r*7,ray+"82");
      disc(g,x,y,r,i%6?rim:milk);
      g.restore();
    }
    const middle=wide ? side(g,0,W,floor+"00",floor+"16",floor+"b7",floor+"16",floor+"00")
      : shade(g,0,H,floor+"00",floor+"00",floor+"bc",floor+"00",floor+"00");
    rect(g,middle,0,0,W,H);
  }
  // Rock the frame and counter-rotate the reflected horizon.
  function romeo(g,W,H,t,u,hit,n) {
    const wide = W > H * 1.15, m = min(W,H), night = n > 0;
    const dark = "#131d42", light = "#fff8d5", rose = "#fc3033";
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
      rect(g,night ? shade(g,-90,105,"#111435","#91236a","#ff8260") : shade(g,-90,110,"#135687","#ff7171","#ffd049"),-145,-130,290,240);
      halo(g,p,0,65,"#ffbd56b4");disc(g,p,night?7:-4,night?21:32,light);
      for(let j=0;j<4;j++)oval(g,p+39*sin(13*j+t*.72),-10-j*7,47,1.3,0,"#ffab69aa");
      rect(g,shade(g,10,86,night?"#ae3f65":"#51bcc4","#273967","#0d1832"),-140,10,280,110);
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
    const line = "#101936", milk = "#fff7cd", gold = "#ffc732";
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
    halo(g, 0, 0, radius, late ? "#ff6387" : "#32efcf");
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
    const steel = (x, w) => side(g, x, w, "#20243c", "#8babbf", "#fff9db", "#a9cdcc", "#344968", "#2a324f", "#ffe4bf");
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
      paint(g, shade(g, 0, 205, "#264260", "#8da9bf", milk, "#48627b", "#14294d", "#8eb7c0", milk, "#6789a7"), line, 3);
      wire(g, milk, 3, 10, -5, 96, 56);
      wire(g, "#13233c", 2, 24, 19, 84, 61);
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

    if (!wide) rect(g, shade(g,.426*H,.165*H,"#10193600",line),0,.426*H,W,.165*H);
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
  // Colour separations on a romance comic. The upper lid closes over
  // a rotating iris, and on the second look the reflection splits.
  const comicPaths = new Map(), comicScreens = new WeakMap();
  function starstruck(g,W,H,t,u,hit,n) {
    const wide=W>1.15*H, late=n%2, black="#100d22", light="#fffce9";
    const base=late?"#f7d1fc":"#ffb9ad", blush=late?"#b466c0":"#fa5463";
    const hair=late?"#fc3068":"#1381ec", tint=late?"#ff8b9b":"#4ee5ff";
    const gem=late?"#ffbd13":"#ff197c", cool=late?"#7545de":"#2041b6";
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
    art("M-180 -120 L200 -124 L171 39 Q75 -57 -23 -40 Q-80 -38 -67 87 Q-187 91 -180 -120","#b6b8eb");
    art("M116 52 Q121 27 154 21 L158 48Z",blush,black,2);
    g.save();g.translate(7 + 11*sin(3.1*t) + (late?-19:13),late?13:3+5*sin(2*t));
    disc(g,0,0,82,black);disc(g,0,0,76,cool);
    disc(g,0,0,71,late?"#aa94ff":"#43eaf8");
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
      art("M0 -25 C-10 -6 -27 13 -15 27 C1 42 21 29 18 11 Q14 -2 0 -25Z","#30dafa",black,3);
      art("M-14 3 Q-15 33 17 14 Q13 32 0 31 Q-24 26 -14 3","#1185d5");
      oval(g,-5,4,4,8,.35,light);disc(g,7,23,3,light);g.restore();
    }
    star(83,-65,11+hit*19,-.2);
    g.restore();g.restore();
  }
  // The personals. At first the page is still settling under the reader's
  // thumb. The last word gets circled in red grease pencil in the type layer.
  function adPose(g,W,H,t,u){
    const wide=W>1.15*H;
    const w=wide?534:330, h=wide?222:326, z=min(W*(wide?.8:.85)/w,H*(wide?.72:.78)/h);
    g.translate(W*.5,H*(.5+.015*cos(t*1.94)));
    g.rotate(-.08+.02*sin(t*2)+.113*(1-smooth(u/.17)));
    const s=z*(.91+.09*smooth(u/.19));
    g.scale(s,s);
    return {w,h};
  }
  let broadsheet;
  const newsprint=new WeakMap();
  function personal(g,W,H,t,u,hit,n){
    if(!broadsheet){
      broadsheet=board(648,769);
      const q=broadsheet.getContext("2d");
      rect(q,"#eee8dc",0,0,648,769);
      for(let j=0;j<4;j++){
        const x=162*j+5;
        rect(q,"#150f12",x-3,0,1,769);
        for(let l=0;l<5;l++){
          const y=l*154;
          rect(q,"#262126",x,y,151,3);
          rect(q,"#262126",x+5,y+7,138,9);
          for(let k=0;k<15;k++){
            let left=x+4;
            for(let a=1;left<x+140;a++){
              const id=a*11+k*51+j*l*4+j*35;
              const w=min(x+147-left,4+rand(id)*31);
              rect(q,"#514842",left,y+20+k*8,w,4.7);
              for(let i=0;i<w;i+=3.5)rect(q,"#f7f2e89b",left+i,y+19+k*8,1,2+rand(id+i)*5);
              left+=w+3.1;
            }
          }
        }
      }
      for(let i=0;i<4700;i++)rect(q,i%2?"#44362727":"#fffaf277",648*rand(i+7),769*rand(5*i+2),1+i%4,1+i%2);
    }
    const {w,h}=adPose(g,W,H,t,u);
    if(!newsprint.has(g))newsprint.set(g,g.createPattern(broadsheet,"repeat"));
    const d=2*Math.hypot(W,H)/max(.001,min(W*.8/w,H*.72/h));
    const y=320*(1-smooth(u/.21));
    g.save();g.translate(0,y);
    rect(g,newsprint.get(g),-d,-d-y,2*d,2*d);
    g.restore();
    const paper=n%2?"#ffced7":"#fff9e9";
    rect(g,paper,-w/2,-h/2,w,h);
    for(const k of [3,8]) {
      g.strokeStyle="#151419";g.lineWidth=k===3?4:1.6;
      g.strokeRect(-w/2+k,-h/2+k,w-2*k,h-2*k);
    }
    for(const a of [-1,1]){
      const b=a*(h/2-24);
      heart(g,0,b,21+4*hit,"#191817");
      for(const v of [-1,1]){
        wire(g,"#242323",1,v*16,b,v*(w/2-24),b);
        disc(g,v*(w/2-24),b,3,"#171717");
      }
    }
    rect(g,side(g,-23,54,"#39363500","#51473210","#ffffff39","#fff4e900"),-23,-d,54,2*d);
  }

  // A rose torn out of a halftone print, with a second, reversed exposure.
  function torn(g,W,H,t,u,hit,n) {
    const m=min(W,H), cool=n%2;
    const ground=cool?"#181119":"#ed1530", edge=cool?"#c3d6fd":"#fdf7df";
    rect(g,ground,0,0,W,H);
    const large=kit.plate("rose",cool?["#1b0c2d","#3e3282","#ff60d2","#fff7e2"]:["#0c0a10","#151314","#8b8682","#fff9e6"],{contrast:1.48,dots:4});
    const little=kit.plate("rose",cool?["#070612","#ba2271","#efe2e0"]:["#ff5b50","#e80826","#4b0618"],{contrast:1.16,dots:6});
    const wide=W>H*1.15;
    function cut(pic,x,y,d,a){
      g.save();g.translate(x,y);g.rotate(a);
      if(pic)g.drawImage(pic,-d*.5,-d*pic.height/(2*pic.width),d,d*pic.height/pic.width);
      else heart(g,0,0,d*.64,edge);
      g.restore();
    }
    for(let i=0;i<28;i++){
      const y=rand(11+i)*H;
      rect(g,"#fcdabd58",rand(2+i)*W,y,.078*W*rand(i),.84);
    }
    g.save();g.rotate(-.21);rect(g,cool?"#ae419b":"#750b20",-W,.62*H,W*3,H);g.restore();
    const r=m*(wide?.87:.99)*(1+.095*u+.014*hit);
    cut(large,W*(wide?.751:.40),H*(wide?.41:.25),r,.21*sin(t*1.4)+u*.28);
    cut(little,W*(wide?.19:.75),H*(wide?.77:.86),r*.84,-.24-.15*cos(t*1.36));
    g.save();g.translate(W*.53,H*.531);g.rotate(-.132);
    const w=W*.6,h=H*(wide?.21:.152);
    g.beginPath();
    for(let j=0;j<2;j++)for(let i=0;i<=91;i++){
      const f=j?1-i/91:i/91;
      g.lineTo(w*(2*f-1),(j?1:-1)*h+rand(i+j*211)*m*.025);
    }
    g.closePath();paint(g,"#120e17");
    g.restore();
    for(let i=0;i<6;i++) {
      const x=rand(i+16)*W, y=fract(i*.61+t*.064)*H;
      star(g,x,y,(.014+.037*rand(i))*m,t+i,edge,5,.36);
    }
  }

  // A cascade of error dialogs. All window furniture is geometric. The
  // words in the front window are still sung, selectable text events.
  function deskPose(g,W,H){
    const wide=W>1.15*H;
    const w=wide?508:320, h=wide?237:338, z=min(W*(wide?.81:.866)/w,H*(wide?.698:.86)/h);
    g.translate(W/2,H*.513);g.scale(z,z);g.translate(-w/2,-h/2);
    return {w,h};
  }
  function desktop(g,W,H,t,u,hit,n,count) {
    const m=min(W,H);
    rect(g,shade(g,0,H,"#714eea","#efaaff","#7dcdff"),0,0,W,H);
    for(let i=0;i<43;i++){
      const x=W*fract(rand(i+33)+t*.04), y=H*rand(i+61), r=m*(.014+rand(i+7)*.034);
      wire(g,"#fffcee",1.3,x-r,y,x+r,y);
      wire(g,"#fffcee",1.3,x,y-r,x,y+r);
    }
    const {w,h}=deskPose(g,W,H);
    const stack=min(7,2+count);
    function bevel(x,y,w,h,inv=false){
      rect(g,inv?"#ffffff":"#343a4b",x,y,w,h);
      rect(g,inv?"#4a4b5a":"#ffffff",x,y,w-2,h-2);
      rect(g,"#d4d7e5",x+2,y+2,w-4,h-4);
    }
    function icon(x,y,d,broke){
      const grid=["01100110","11111111","11111111","11111111","01111110","00111100","00011000"];
      for(let j=0;j<7;j++)for(let i=0;i<8;i++){
        if(grid[j][i]==="0")continue;
        const split=broke ? (i<4-j%2?-1:1):0;
        const X=x+(i-4+split*.64)*d, Y=y+(j-3.5+(split<0?.3:0))*d;
        rect(g,"#701a57",X,Y,d+1,d+2);
        rect(g,i===1&&j===1?"white":i>4||j>2?"#ea1545":"#ff6179",X,Y,d+.3,d+.3);
      }
    }
    for(let i=stack;i>=0;i--){
      g.save();g.translate(-15*i+14*sin(i*1.4+t)*min(i,1),-14*i+11*cos(t+i)*min(i,1));
      bevel(0,0,w,h);
      rect(g,side(g,5,w-10,"#211e98","#1551ee","#ca57fe"),5,5,w-10,32);
      for(let j=0;j<3;j++)bevel(w-34-j*26,10,23,22);
      wire(g,carbon,2,w-29,15,w-16,27);wire(g,carbon,2,w-16,15,w-29,27);
      wire(g,carbon,2,w-80,26,w-68,26);
      g.strokeStyle=carbon;g.lineWidth=2;g.strokeRect(w-55,15,12,11);
      icon(23,21,2.7,false);
      g.restore();
    }
    rect(g,"#fff7ff",12,46,w-24,h-109);
    bevel(w/2-55,h-52,110,39,hit>.64);
    icon(w/2,h-33,3.8,n%2||u>.51);
    // The pointer misses the button once, then goes back for it.
    const px=w*.5+(w*.55)*(1-smooth(u/.73))+sin(t*3)*11;
    g.save();g.translate(px,h-39+10*sin(t*2)-hit*6);g.scale(1.7,1.7);
    g.beginPath();g.moveTo(0,0);g.lineTo(0,25);g.lineTo(6,19);g.lineTo(11,30);
    g.lineTo(16,28);g.lineTo(11,17);g.lineTo(20,17);g.closePath();paint(g,"white",carbon,1.8);g.restore();
  }

  function stackField(g,W,H,t,u,k,n) {
    const m=min(W,H);
    rect(g,n%2?"#001065":"#131114",0,0,W,H);
    g.save();g.translate(W/2,H/2);g.rotate(-.21);
    for(let j=-10;j<=10;j++){
      const x=j*m*.21+m*.17*fract(t*.47);
      wire(g,n%2?"#007bea":"#3f4030",.82,x,-2*H,x,2*H);
    }
    for(const sign of [-1,1]) {
      for(let j=-9;j<=9;j++){
        const x=m*(j+fract(t*sign))*.18,y=sign*H*.378;
        wire(g,n%2?"#ff9bb5":"#ebff12",.022*m,x,y-.038*m,x+.04*m*sign,y,x,y+.038*m);
      }
    }
    g.restore();
  }
  function irisOut(g,W,H,t,u,hit,n) {
    runner(g,W,H,t,u,hit,1);
    const wide=W>H*1.15, d=min(W/(wide?820:394),H/(wide?374:602));
    const x=(wide?.738:.485)*W+d*7*cos(t*2);
    const y=H*(wide?.781:.838)-d*145;
    // The iris tries to shut. He earns one second look.
    const r=(1-smooth(u/.55))*Math.hypot(W,H)+d*(123*(1-smooth((u-.5)/.18))+82*sin(PI*smooth((u-.68)/.30)));
    g.beginPath();g.rect(0,0,W,H);g.moveTo(x+r,y);g.arc(x,y,r,0,TAU,true);
    g.fillStyle="#130f18";g.fill("evenodd");
  }
  // Each set has its own type treatment and physical behaviour. All
  // foreground ink lives on lyrics(), from the want ad to the X-ray.
  const editions = {
    helium:   ["bagel","bagel","helium",air],
    personal: ["gothic","abril","news",personal],
    abyss:    ["instrument","pinyon","jelly",deepSea],
    liquid:   ["shrikhand","modak","melt",lava],
    dash:     ["bowlby","faster","run",runner],
    romeo:    ["gothic","yellowtail","sun",romeo],
    wink:     ["londrina","marker","pow",starstruck],
    jackpot:  ["bungee","bungee","neon",prize],
    valve:    ["garamond","gloock","gold",organ],
    another:  ["grace","grace","rip",torn],
    cancel:   ["vt","silkscreen","pixel",desktop],
    chatter:  ["gothic","anton","echo",stackField],
    dusk:     ["londrina","marker","pow",irisOut],
  };
  const reprise={
    romeo:["abril","shrikhand"], abyss:["garamond","instrument"],
    jackpot:["gothic","bungee"], valve:["vt","gothic"], dash:["londrina","bowlby"],
    another:["gothic","marker"], chatter:["anton","gothic"], liquid:["modak","shrikhand"],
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
    const focus = words.findIndex((w) => /^(heart|lover|sparkle|wrong|lose|low|another|prize|darling|sugar|crush|run|pulse|stop)\b/i.test(meant(w)));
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
      for(const [color,width,d] of [[n?"#101415":"#460564",13,9],[n?"#fe48ae":"#ff4e21",8,5],[n?"#061451":"#450936",7,0]]){
        q.lineWidth=width;q.strokeStyle=color;q.strokeText(p.text,x,y+d);
      }
      q.fillStyle=n?"#ffff89":p.subject?"#fff2bb":"#ffff56";q.fillText(p.text,x,y);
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
    }else if(finish!=="news"&&finish!=="pixel"){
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
        fill("#18121a",4.9,8);stroke("#15101b",9);stroke("#fff4d0",3);
        fill(p.subject?"#ed2a2a":"#18131c");
        break;
      case "news":{
        fill("#17151a");
        if(p.subject){
          const a=smooth(age/min(held,.57));
          g.beginPath();
          for(let i=0;i<=a*89;i++){
            const phase=i/89*6.99;
            g.lineTo((p.width*.53+1.6*sin(i*.36))*cos(phase),.5*(p.down-p.up)+(.611*h+2*cos(i*.36))*sin(phase)+i*.043);
          }
          paint(g,null,"#d50721dc",3.9);
        }
        break;
      }
      case "gold":
        stroke(n%2?"#00123c":"#2c061b",3.1);
        fill(shade(g,-p.up,h,...(n%2?["#ddffff","#62eaff","#ffffff"]:["#fff3ad","#ce904a","#ffffd5","#edc173"])));
        if(on)glint(g,(v-.5)*p.width,-p.up+5,23*sin(v*PI),n%2?"#5afaff":cream);
        break;
      case "jelly":{
        stroke("#001535",5);
        for(let i=2;i>=1;i--)fill(n%2?"#ff323c7d":"#00a4f980",i*1.4,2.4*i);
        const c=n%2?"#fff0b0":"#bbffff";
        if(p.face==="pinyon")stroke(c,1.26);
        fill(on?"#fffcea":c);
        break;
      }
      case "sun":fill("#ffbf42",2,6);stroke(cream,6);fill(p.subject?"#c61a26":"#13133c");break;
      case "neon":
        fill("#dd2947",3,6);stroke("#180d30",8);stroke("#fa4653",4);
        fill(on?"#fff17a":p.subject?"#6efae8":"#fff7dd");
        if(on)rect(g,"#fff787",x,11,p.width*v,3);
        break;
      case "pow":
        fill("#131021",4,7);stroke("#130831",10);stroke("#ffffff",5);
        fill(p.subject?"#ff0a3d":"#1c0c27");break;
      case "rip":
        stroke("#090912",5.2);fill(p.subject?(n%2?"#adff67":"#ffe141"):"#fffdf8");
        if(p.subject)wire(g,n%2?"#adff67":"#ffe141",2.4,x,10+p.down,x+p.width*smooth(age/.35),p.down+6);
        break;
      case "pixel":
        if(on){
          rect(g,"#1737ab",x-3,-p.up-3,p.width+6,h+7);fill("#fffaff");
        }else fill(p.subject?"#df1932":"#1b1660");
        break;
      case "echo":
        stroke("#10091c",4);fill(on?"#ffffec":n%2?"#ff95fc":"#e7ff12");break;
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
        case "personal": return {x:0,y:0,w:wide?435:270,h:wide?145:250};
        case "abyss":return wide?area(.50,.5,.5,.56,.035):area(.49,.519,.865,.313,-.078);
        case "liquid":return wide?area(.5,.5,.84,.68,-.042):area(.5,.494,.852,.676,-.064);
        case "dash":return wide?area(.261,.476,.419,.62,-.119):area(.502,H>W*1.35?.26:.234,.824,H>W*1.35?.35:.316,-.111);
        case "romeo":return wide?area(.5,.782,.858,.292,-.02):area(.50,.722,.842,.428,-.09);
        case "wink":return wide?area(.752,.536,.418,.67,-.05):area(.511,H>W*1.35?.72:.751,.807,.347,-.112);
        case "jackpot":return wide?area(.261,.5,.386,.664):area(.5,.749,.774,.357);
        case "valve":return wide?area(.743,.49,.426,.67):area(.5,.172,.832,.266);
        case "another":return wide?area(.503,.53,.85,.39,-.132):area(.503,.53,.847,.304,-.132);
        case "cancel":return {x:wide?254:160,y:wide?110:160,w:wide?451:272,h:wide?108:192};
        case "chatter":return area(.503,.502,.807,wide?.458:.395,-.138);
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
      const u=kind==="wink"?sync(t,tear,.52):kind==="jackpot"?sync(t,lift,n%2?.535:.22):progress(t);
      g.save();
      if (!words.length && !s.billing && kind!=="dusk") {
        // With no lyric to frame, push in for a close-up.
        const scale=1.13+.16*smooth(u);
        const x=wide?(kind==="valve"||kind==="wink"?.2:.8):.5;
        g.translate((1-scale)*W*x,(1-scale)*H*(wide?.44:kind==="valve"?.96:.01));
        g.scale(scale,scale);
      }
      draw(g,W,H,t,u,strength(t),n,count);
      g.restore();
    }
    function lyrics(g,t){
      if(!items.length)return;
      g.save();
      if(kind==="personal")adPose(g,W,H,t,progress(t));
      if(kind==="cancel")deskPose(g,W,H);
      g.translate(box.x,box.y);g.rotate(box.angle||0);
      if(kind==="romeo")g.rotate(.042*sin(t*2));
      if(kind==="helium")g.rotate(.023*cos(t*1.6));
      if(kind==="chatter"){
        // Reprint only what can already be read. The outlines stack up
        // downstage on every onset, with a different rhythm on the return.
        for(let i=4;i>=1;i--)for(const dir of [-1,1]){
          g.save();g.translate(dir*W*.007*i,H*.083*i*dir*(1+.08*sin(t*2)));
          const k=1-i*.076;g.scale(k,k);g.globalAlpha*=.72-.15*i;
          for(const p of items){
            if(t<p.w.start+(p.steps.at(-1)?.lag||0)+i*.064)continue;
            g.save();g.translate(p.x,p.y);g.scale(p.sx,p.sy);g.font=p.font;
            g.textAlign="left";g.textBaseline="alphabetic";g.lineWidth=1.35;
            g.strokeStyle=n%2?"#ff92ef":"#ebff12";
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

  const inserts=["helium","wink","abyss","valve","romeo","jackpot"];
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
    const trail=["personal","chatter","romeo","abyss","cancel","liquid","another","dash","valve","wink","helium","jackpot"];
    for(const [i,l] of linesIn.entries()){
      const w=l.words, text=w.map(meant).join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
      const part=(pattern,first,next)=>{
        const j=w.findIndex((v,i)=>i>0&&pattern.test(meant(v)));
        if(j>0&&w[j].start-l.start>=.58&&l.end-w[j].start>=.38&&w[j].start>=max(...w.slice(0,j).map(p=>p.end))-.0001){
          phrase(first,l,w.slice(0,j));phrase(next,l,w.slice(j));
        }else phrase(first,l,w);
      };
      // The semantic anchors work on entire lines and on short timed
      // phrases. Save the cut for a strong syllable when the line allows it.
      if(/\b(no other|helium|balloons?)\b/.test(text))phrase("helium",l,w);
      else if(/\b(belongs?|another|roses?)\b/.test(text)){
        const at=w.findIndex(p=>/^(belongs?|another)\b/i.test(meant(p)));
        if(at>=2&&w[at].start-l.start>.68&&l.end-w[at].start>.39&&w[at].start>=max(...w.slice(0,at).map(p=>p.end))){
          phrase("valve",l,w.slice(0,at));phrase("another",l,w.slice(at));
        }else phrase("another",l,w);
      }
      else if(/\bsparkle\b/.test(text))part(/^(right|back|eyes?)/i,"romeo","wink");
      else if(/\b(eyes?|tears?|wink|blink)\b/.test(text))phrase("wink",l,w);
      else if(/\b(lover|try|run|race|dash)\b/.test(text))phrase("dash",l,w);
      else if(/\b(lose|win|prize|claw|drops?)\b/.test(text))phrase("jackpot",l,w);
      else if(/\b(low|tide|deep|sea|jelly|float)\b/.test(text))phrase("abyss",l,w);
      else if(/\b(down|melts?|drip|sugar)\b/.test(text))phrase("liquid",l,w);
      else if(/\b(wrong|error|retry|cancel)\b/.test(text))part(/^(to|help|think)/i,"cancel","chatter");
      else if(/\b(stubborn|pulse|veins?|stethoscope|heart)\b/.test(text))part(/^(rambl|doubt)/i,"valve","chatter");
      else if(/\b(rambl\w*|echo|away|talk|repeat)\b/.test(text))phrase("chatter",l,w);
      else if(/\b(true|wanted|singles?)\b/.test(text))phrase("personal",l,w);
      else if(/\b(glasses|darling|sunny|sunshine|place)\b/.test(text))phrase("romeo",l,w);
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
      const material=visit+(scene==="helium"&&shots[0]?.billing?1:0);
      const thing=scene==="helium" ? material%3 : scene==="another"||scene==="abyss" ? material%2 : 0;
      shots.push({scene,from,way:0,visit,thing,material,words:part?.words||[],label:part?.label||"No Other Heart",
        chorus:part?.chorus,wipe:"cut"});
    }
    function interlude(a,b,following){
      if(b<=a)return;
      const count=max(1,Math.round((b-a)/4.3));
      for(let j=0;j<count;j++){
        let set;
        do set=inserts[rest++%inserts.length];while((set==="helium"&&shots.length>0)||set===shots.at(-1)?.scene||(j===count-1&&set===following));
        add(set,a+(b-a)*j/count);
      }
    }
    for(const [i,l] of program.entries()){
      const prev=program[i-1];
      let at=min(l.first,max(prev?.last||0,l.first-.16));
      if(!i){
        if(at>=2.6){
          interlude(0,at,l.scene);
          if(shots[0].scene==="helium")shots[0].billing=true;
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
    shots.forEach((s,i)=>Object.assign(s,{scene:inserts[i%inserts.length],way:0,visit:Math.floor(i/inserts.length),
      wipe:"cut",until:shots[i+1]?.from??end}));
  }
  return {
    id:"heart", name:"No Other Heart",
    match:(title,artists)=>/^no other heart\b/i.test(title)&&artists.some(a=>/^mac demarco$/i.test(a.trim())),
    casts:[{loud:["bagel"],voice:"gothic",odd:"grace"}],
    needs:[...new Set(Object.values(editions).flatMap(([a,b])=>[a,b]))],
    hits:["stamp"],knock:0,shout:0,gusto:0,life:0,grit:.05,ways:[0],wipes:["cut"],
    only:{helium:1},titles:["helium"],rest:"helium",photos:["rose"],
    inks:[{ground:"#131022",hero:cream,a:"#fe4268",b:"#9cf5ef",mode:"source-over"}],
    scenes:Object.fromEntries(Object.keys(editions).map(id=>[id,scene])),
    script,stage
  };
});
