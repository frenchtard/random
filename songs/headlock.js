// Imogen Heap · Headlock · DEAD PIXEL
Show.tailor((kit) => {
  "use strict";
  const { TAU, clamp, board } = kit;
  const { abs, sin, cos, exp, PI, min, max, sqrt } = Math;
  const smooth = (v) => (v = clamp(v), v * v * (3 - 2 * v));
  const { floor } = Math;
  const fract = (x) => x - floor(x);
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
  function poly(g,c,...xy) {
    g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.closePath();g.fillStyle=c;g.fill();
  }
  // Everything the ship knows about the outside fits in two pictures.
  // Cache only small seamless strips of cloud and a grain tile. No scene
  // keeps a private copy of the framebuffer or reads it back each frame.
  const burnt="#100b17", ivory="#fff2ca", hot="#ff4925";
  function label(g,text,x,y,h,c,face="vt",align="center",w=1000){
    g.save();g.font=h+"px "+face+", monospace";g.fillStyle=c;
    g.textBaseline="middle";g.textAlign=align;g.fillText(text,x,y,w);g.restore();
  }
  const clips=new Map();
  function still(key,w,h,fn){
    if(!clips.has(key)){
      const c=board(w,h);fn(c.getContext("2d"),w,h);clips.set(key,c);
    }
    return clips.get(key);
  }
  function screw(g,x,y,r){
    disc(g,x,y,r*1.1,"#0e0710");disc(g,x,y-.7,r*.82,shade(g,y-r,r*2,"#b07d5c","#402b32","#1c151b"));
    wire(g,"#21101c",r*.38,x-r*.55,y+r*.36,x+r*.55,y-r*.36);
  }
  function rollClouds(g,W,H,t,night){
    const cloud=still(night?"nimbus":"alto",224,80,(c,w,h)=>{
      const {imul,floor}=Math;
      const bound=v=>min(1,max(0,v)),ease=v=>v*v*(3-2*v);
      let seed=4517;
      const dice=()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296);
      const a=Array.from({length:4096},dice);
      function noise(x,y){
        const i=floor(x),j=floor(y),p=ease(x-i),q=ease(y-j);
        const row=k=>a[(k&63)*64+(i&63)]*(1-p)+a[(k&63)*64+((i+1)&63)]*p;
        return row(j)*(1-q)+row(j+1)*q;
      }
      const pic=c.createImageData(w,h),d=pic.data;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,v=y/h;
        let f=0;for(let k=1;k<=8;k*=2) f+=noise(x/w*8*k,y/12*k)*.56/k;
        const alpha=bound((f-.44+.07*sin(10*v)+.09*(v-.5)+dice()*.024)*6);
        const q=bound((f-.415)*3.9);
        d[i]=night?31+21*q:255-140*q;
        d[i+1]=night?55+7*q:170-152*q;
        d[i+2]=night?110-34*q:55-16*q;
        d[i+3]=255*alpha*(night?.56:.79);
      }
      c.putImageData(pic,0,0);
    });
    const ww=max(H*1.26,W),x=-fract(t*.009)*ww;
    g.drawImage(cloud,x,0,ww,H*.644);g.drawImage(cloud,x+ww,0,ww,H*.644);
  }
  function windowFilm(g,W,H,t,u,hit,n){
    const night=n%3===1,S=min(W,H),L=H*.57;
    const cx=W*(.52+.052*sin(t*.4)),cy=L-S*(.024+u*.044);
    const r=S*(night?.162:.192);
    rect(g,night?shade(g,0,L,"#050319","#152664","#3764a5","#e9aeac"):
      shade(g,0,L,"#1b0c2b","#872345","#ee4225","#ffa122","#ffb433"),0,0,W,H);
    if(night)for(let i=0;i<137;i++) {
      const x=rand(i)*W,y=rand(i+11)*L;
      rect(g,sin(2*t+i)>.2?"#e1faff":"#8ca3de",x,y,1+(i%11===0),1+(i%11===0));
    }
    rollClouds(g,W,H,t,night);
    halo(g,cx,cy,r*2.7,night?"#7edaff90":"#ff8b00ef");
    halo(g,cx,cy,r*1.32,night?"#badbffcf":"#ffe449");
    disc(g,cx,cy,r,night?pool(g,cx-r*.5,cy-r*.5,2*r,"#fffff0","#b1d5ff","#4f8ddb"):
      shade(g,cy-r,r*2,"#ffec70","#fffeed","#ffce2a"));
    if(night)for(let i=0;i<51;i++){
      const d=r*.77*sqrt(rand(31*i));
      disc(g,cx+d*sin(i*7),cy+d*cos(i*7),r*(.02+.14*rand(i)),"#1f4a8f1c");
    }
    // A wobbling reflection with short, broken bands of hot light.
    rect(g,night?shade(g,L,H-L,"#273c74","#0f1943","#10081c"):
      shade(g,L,H-L,"#ff601d","#ab2021","#551128","#110d18"),0,L,W,H-L+1);
    wire(g,night?"#8bb6ff":"#ffcf47",2,0,L,W,L);
    for(let i=0;i<250;i++){
      const d=rand(7+i),a=rand(300+i),p=i%3>0;
      const x=p?cx+(a-.5)*r*(.97+d)+.18*r*cos(t*3+i):a*W;
      const y=L+(H-L)*fract(d+t*.032)**1.85;
      const len=(.025+.26*rand(i+78))*S*(.58+.46*cos(4*t+i*.83));
      rect(g,p?(night?"#9acdfbba":"#ffbf27bf"):(night?"#080f2587":"#430b2687"),x-len/2,y,len,.8+1.6*d);
    }
  }
  function blackout(g,W,H,t,u,h){
    const f=smooth((u-.24)*2),r=max(.002,1-f),x=W*.822,y=H*.167;
    rect(g,"#050409",0,0,W,H);
    if(f<1){
      g.save();g.translate(x*(1-r),y*(1-r));g.scale(r,r);
      lounge(g,W,H,t,1,h,2,true);g.restore();
    }
    if(f>0){
      halo(g,x,y,32*f,"#fc895677");
      rect(g,"#fff9cc",x-1.6,y-1.6,3.2,3.2);
    }
  }
  // By the last return the camera is back in the rec room. The horizon
  // is still playing while the LCD bleeds and separates into wedges.
  function fracture(g,W,H,t,u){
    const R=min(W,H),v=smooth((u-.17)*3.2);
    if(!v)return;
    const x=W*.522,y=H*.572;
    const edges=[];
    for(let i=0;i<18;i++){
      const a=i/18*TAU+.18*rand(i+8),r=R*(.19+.45*rand(i+87))*v;
      edges.push([x+r*sin(a),y+r*cos(a)]);
    }
    for(const [i,[ex,ey]] of edges.entries()){
      const [ax,ay]=edges[(i+1)%edges.length];
      const k=.14+.67*rand(i+292);
      if(i%3!==0&&i!==1){
        g.save();g.globalAlpha=.65+.13*sin(t*5+i);
        const bleed=["#ff0065","#ed00c5","#ac00d0","#f1144e","#ff2501","#eeda14"];
        const p=.31+.23*rand(i+29),q=.14+.21*rand(i+476);
        poly(g,bleed[i%6],x,y,x+(ex-x)*k,y+(ey-y)*k,
          x+(ex-x)*p+(ax-x)*q,y+(ey-y)*p+(ay-y)*q,x+(ax-x)*q,y+(ay-y)*q);
        rect(g,bleed[(i+2)%6],x+(ex-x)*k,y+(ey-y)*k,3,abs(ey-y)*.071);
        g.restore();
      }
      let px=x,py=y;
      for(let j=1;j<=6;j++){
        const f=j/6,dx=x+(ex-x)*f+(.5-rand(6*i+j))*v*R*.047,dy=y+(ey-y)*f+(.5-rand(83+6*i+j))*v*R*.061;
        wire(g,"#fdb9917d",1.14,px+1,py,dx+1,dy);
        wire(g,"#220415",j<3?1.5:.82,px,py,dx,dy);
        if(j===3||j===5)wire(g,"#110514d4",.9,px,py,px+(ax-px)*.31,py+(ay-py)*.31,px+(ax-px)*.4,py+(ay-py)*.53);
        px=dx;py=dy;
      }
      if(i%3===0)rect(g,i%2?"#72ffeaad":"#ff007891",x+(ex-x)*.47,y+(ey-y)*.51,1.8,(ey-y)*.51);
    }
    disc(g,x,y,R*.014*v,"#32102c");
  }
  function lounge(g,W,H,t,u,hit,n,end=false){
    const S=min(W,H),wide=W>1.15*H,dying=n%3===2,night=n%3===1;
    const glow=night?"#7fa6ea":"#ff330e",dark=night?"#100f25":"#230313";
    const draw=end?1:dying?smooth(u*1.6):.2+.65*smooth(u);
    const l=W*(wide?.137:.055)*draw,y=H*(wide?.102:.091)*draw,base=H*(1-(wide?.217:.188)*draw);
    rect(g,shade(g,0,H,dark,"#110717",night?"#141737":"#4f0812",dark),0,0,W,H);
    // Curved front plate and a thin line of reflected light on each lip.
    g.save();g.beginPath();g.moveTo(l,y);
    g.quadraticCurveTo(W*.5,y+draw*H*.203,W-l,y*.84);
    g.lineTo(W-l*.77,base+H*.11*draw);
    g.quadraticCurveTo(W*.5,base-H*.109*draw,l*.79,base+H*.11*draw);
    g.closePath();paint(g,dark,"#13060f",S*.055);paint(g,null,glow,S*.025);
    paint(g,null,"#360511",S*.013);g.clip();
    windowFilm(g,W,H,t,u,hit,n);
    if(dying)fracture(g,W,H,t,end?1:u);
    g.restore();
    for(let j of [-1,1]){
      g.save();g.translate(W*.5+j*(W*.5-l),y*.75);
      g.scale(j,1);g.rotate(-.25);
      frame(g,-S*.058,-S*.059,S*.1,S*.154,.004*S,side(g,-S*.058,S*.1,glow,dark,"#1b0c1a"),dark,.005*S);
      disc(g,-.012*S,.042*S,.038*S,dark);disc(g,-.011*S,-.02*S,S*.016,"#0b0810");g.restore();
    }
    // Lounge furniture is nearer to the lens than the sky.
    const bottom=H*(1-draw*.177),unit=wide?H*.00165:W*.00245;
    g.save();g.translate(W*.5,bottom);
    g.scale(unit,unit);g.translate(0,(1-draw)*49);
    const red=night?"#3a5790":"#c5180c";
    function seat(x,y,w,turn){
      g.save();g.translate(x,y);g.rotate(turn);
      frame(g,-w*.46,9,w*.94,47,5,"#160414");
      frame(g,-w*.49,-30,w,57,13,shade(g,-30,57,glow,red,dark),dark,2);
      frame(g,-w*.49,12,w,38,10,shade(g,12,38,red,dark));
      for(let d of [-1,1])frame(g,d*(w/2-4)-10,-7,22,47,8,shade(g,-7,47,glow,red,dark));
      g.restore();
    }
    const p=W/unit;
    seat(-p*.328,28,p*.313,-.117);seat(p*.272,11,86,.15);
    wire(g,dark,5,-.32*p,64,-.33*p,4,-.29*p,-29);
    oval(g,-p*.29,-30,23,11,-.26,glow);
    halo(g,-p*.29,-28,43,glow+"99");
    poly(g,"#0e0511",-p*.59,130,48,15,104,28,-p*.27,148);
    poly(g,shade(g,20,90,night?"#202a4e":"#671117",dark),-p*.48,110,41,11,103,23,-p*.32,140);
    for(let i=0;i<5;i++){
      g.save();g.translate(-p*.17+i*12+sin(i)*28,60+sin(1.7*i)*13);g.rotate(i-.85);
      rect(g,shade(g,0,9,"#f9a15d","#902123","#190611"),0,0,18,8);g.restore();
    }
    for(let i=0;i<3;i++){
      const x=p*.32+22*i;
      rect(g,side(g,x,67,dark,night?"#313157":"#550a0c","#0b0913"),x,8-i*22,67,180);
      wire(g,red,2,x,65,x,8-i*22,x+67,8-i*22);
    }
    g.restore();
  }

  function casualty(g,W,H,t,u,hit,n,count){
    emergency(g,W,H,t,u,hit,n,count);
    if(n%2===0)return;
    fracture(g,W,H,t,u);
    const pic=kit.plate("curly",["#130413","#5e0808","#dd290c","#ffac55"],{contrast:1.04,lift:.026});
    if(!pic)return;
    const h=max(W*.36,H*.407)*(1+.12*smooth(u)),w=h*864/303;
    const x=-(w-W)*(.001+.015*smooth(u));
    g.drawImage(pic,x,H-h+H*.009,w,h);
    rect(g,shade(g,H*.8,H*.2,"#23021100","#130207b5"),0,H*.8,W,H*.2);
  }
  // Safety placards drift at different depths. The central strip of the
  // image is deliberately darker so the performed line can cross it.
  function emergency(g,W,H,t,u,hit,n,count){
    const R=min(W,H),L=max(W,H),wide=W>H*1.15;
    const signs=still("warnings"+(typeof document!=="undefined"&&document.fonts?.check?.("30px dela")?1:0),432,176,(c,w,h)=>{
      const black="#0b0109",red="#f20b16";
      rect(c,black,0,0,w,h);
      for(const y of [6,128]){
        c.save();c.beginPath();c.rect(4,y,w-8,42);c.clip();
        for(let i=-1;i<9;i++){
          const x=i*56-10;
          poly(c,red,x,y,x+30,y,x+58,y+42,x+28,y+42);
        }
        rect(c,black,129,y,174,42);rect(c,red,135,y+1,162,40);
        label(c,"WARNING",216,y+20,36,black,"dela","center",147);
        c.restore();
      }
      rect(c,red,3,53,w-6,70);
      label(c,"EMERGENCY",216,86,69,black,"dela","center",394);
      for(let j=0;j<840;j++){
        rect(c,j%4?"#17001855":"#ec142c44",w*rand(j),h*rand(j+47),.7+6*rand(j+77),1.72);
      }
      for(let j=0;j<h;j+=3)rect(c,"#18001138",0,j,w,1);
    });
    const stars=still("obscured",324,324,(c,w,h)=>{
      rect(c,"#0a040e",0,0,w,h);
      for(let i=0;i<78;i++){
        const a=i/76*TAU,r=(.17+.28*rand(i))*w;
        halo(c,w*.5+sin(a)*r,h*.5+cos(a)*r,24+rand(i+8)*52,i%3?"#57122c2a":"#7981af30");
      }
      for(let j=0;j<220;j++){
        const x=rand(j+53)*w,y=rand(j+95)*h;
        rect(c,j%3?"#ddd6fc91":"#ff8c6561",x,y,.4+rand(j)*1.24,.5+rand(j+27));
      }
    });
    const span=L*(1.025+.117*u);
    g.save();
    g.imageSmoothingEnabled=false;g.drawImage(stars,(W-span)*.5,(H-span)*.5,span,span);
    halo(g,W*.78,H*.19,R*.69,"#8513206d");
    // Rolling read errors smear isolated horizontal bands. The carrier
    // wave bends the entire board, including its type, in the same pass.
    function drift(id,x,y,width,tilt,depth){
      const phase=t*2+id*3.1,q=u-.48;
      const z=1+depth*(.53*q+.047*hit),w=width*z*R;
      const px=W*(.5+(x-.5)*z)+R*depth*.09*sin(phase*.47);
      const py=H*(.44+(y-.44)*z)+R*depth*.052*cos(phase*.65);
      const f=depth*.77+.14;
      g.save();g.translate(px,py);
      g.rotate(tilt+depth*(.13*sin(phase*.61)+q*.28));
      g.scale(w/432,w/432*(.88+.12*sin(phase*.34)));
      g.globalAlpha=min(1,f);
      rect(g,shade(g,-128,256,"#fa001100","#ec081666","#fa001100"),-220,-128,440,256);
      const bands=width<.39?1:width<.98?8:16;
      const drop=fract(.41*t+id*.372);
      for(let i=0;i<bands;i++){
        const a=floor(i*176/bands),b=floor((i+1)*176/bands);
        const j=i/bands,off=abs(drop-j)<.052;
        const d=(off?(1+hit)*16*sin(id+12*t):0)+depth*(3*sin(phase*3+13*j)+2*cos(32*j+phase));
        const s=1+depth*.09*(j-.5)*sin(phase);
        g.drawImage(signs,0,a,432,b-a,-216*s+d,a-88,432*s,b-a+.68);
        if(off)rect(g,"#f500185c",d-228,a-90,451,2);
      }
      g.restore();
    }
    const p=wide?.83:1;
    drift(0,.15,.28,.39,.18,.55);
    drift(1,.84,.64,.65,-.3,.52);
    drift(2,.64,.57,.23,.09,.63);
    drift(3,.61,.89,.76,.16,.74);
    drift(4,.26,.68,.59,-.21,.86);
    drift(5,.45,.122,wide?1.06:.83,.076,.95);
    drift(6,.99,.34,1.23*p,-.133,1.08);
    drift(7,-.011,.556,.90*p,.236,1.03);
    drift(8,.88,.902,1.32,-.06,1.27);
    halo(g,.5*W,.378*H,.59*R,"#090210ad");
    g.restore();
  }
  // Each cross member has a permanent position along the run. The camera
  // passes under the pipes and the loose harnesses, even on a seek.
  function hall(g,W,H,t,u,hit,n,count) {
    const alarm=n%3===1, roll=n%3===2, night=alarm||roll;
    const steel="#100f17", tar="#070914", charcoal="#231923",
      yellow=night?"#fa4321":"#eb9a3e", rim=night?"#fa201c":"#ffc278",
      sun=alarm?"#ff2410":roll?"#57dfa8":"#ffd68d",
      enamel=night?"#6a1e21":"#8a5336", rust=night?"#431622":"#47333a",
      white=alarm?"#ff9b67":roll?"#c2ffdf":"#fffee0", cyan=night?"#ec2f1e":"#4fd8cf";
    const travel=.9+u*(roll?7.2:3.85), angle=roll?PI*(.31+1.12*smooth(u)):.028*sin(t*1.6)+.012*hit;
    const lens=(min(W,H)*.86+max(W,H)*.12)/100;
    const cx=.5*W+min(W,H)*.025*sin(travel*2);
    const cy=H*.49+min(W,H)*.012*cos(travel*4);
    g.save();
    rect(g,tar,0,0,W,H);
    g.translate(cx,cy);g.rotate(angle);
    function rib(c,x,y,k){
      poly(g,c,-x*k,-y*k,x*k,-y*k,x*k,y*k,-x*k,y*k);
    }
    const back=lens/(21-travel);
    rib(steel,100,120,back);
    rib(rim,64,90,back);
    rib(charcoal,59,86,back);
    rib(tar,3,86,back);
    for(let i=9;i>=0;i--){
      const z=1+2*i-travel;
      if(z<=-1.5)continue;
      const near=max(.28,z), scale=lens/near, close=z<6;
      const at=r=>near/max(near,z+r*2), d=at(1);
      const a=at(.5), b=at(.23), far=at(.82), glow=i%4!==2;
      g.save();g.scale(scale,scale);
      // Roof panels, deck and their expansion seams.
      poly(g,steel,-101,-121,101,-121,101*d,-119*d,-101*d,-119*d);
      const deck=shade(g,120*d,120*(1-d),steel,night?"#61202a":"#785347",rust,steel);
      poly(g,deck,-101,121,101,121,101*d,119*d,-101*d,119*d);
      if(z>7.5){
        // Resolve just the lights and silhouette beyond the fifth rib.
        for(const s of [-1,1]){
          g.save();g.scale(s,1);
          poly(g,rust,101,-121,101,121,99*d,121*d,99*d,-121*d);
          poly(g,yellow,99,-8,99,9,99*d,9*d,99*d,-8*d);
          if(glow)poly(g,white,32*b,-115*b,39*b,-115*b,39*far,-115*far,32*far,-115*far);
          wire(g,steel,9,0,-115,51,-115,95,-72,95,84,62,117);
          wire(g,rim,1,50,-111,91,-70,91,83,54,119);
          rect(g,white,88,-68,5,17);rect(g,cyan,87,66,7,3);
          g.restore();
        }
        halo(g,0,0,145,night?"#ed2c1f23":"#ffc59029");
        g.restore(); continue;
      }
      if(glow){
        poly(g,shade(g,120*d,120*(1-d),sun+"00",sun+"36",sun+"00"),
          -35,120,35,120,18*d,120*d,-18*d,120*d);
        for(let l=0;l<(close?23:6);l++){
          const r=at(rand(i*83+l)), x=rand(l*17+i)*58-31;
          rect(g,sun+(l%3?"68":"24"),x*r,119*r,(3+rand(l)*13)*r,.63*r);
        }
      }
      if(close){
        wire(g,steel,1.3*a,-54*a,119*a,54*a,119*a);
        rect(g,steel,-1,120*d,2,120*(1-d));
        if(i%3===1){
          // A heavy hose trails from one bay to the next.
          g.beginPath();g.moveTo(-92*b,89*b);
          for(let l=0;l<=28;l++){
            const r=at(.36+l*.018);
            g.lineTo((-82+3.4*l+36*sin(.185*l))*r,117*r);
          }
          paint(g,null,tar,3*a);
        }
      }
      for(const s of [-1,1]){
        g.save();g.scale(s,1);
        // A bay recedes from unit scale to d. Deck rails and service runs.
        const strip=(c,x,y,w,f=1,v=d)=>poly(g,c,x*f,y*f,(x+w)*f,y*f,(x+w)*v,y*v,x*v,y*v);
        const slat=(c,x,y,h,f=1,v=d)=>poly(g,c,x*f,y*f,x*f,(y+h)*f,x*v,(y+h)*v,x*v,y*v);
        strip(tar,45,120,2);strip(rim+"96",47,120,1);
        strip(tar,63,120,18);strip(yellow,59,120,3);
        if(close)for(let l=0;l<14;l++){
          const r=at(l/14);
          wire(g,rust,.95*r,64*r,120*r,80*r,120*r);
        }
        strip(rust,22,-120,2);strip(rust,48,-120,3);
        strip(charcoal,55,-120,25);strip(enamel,57,-120,3);
        poly(g,side(g,96*d,101-96*d,steel,enamel,rust,steel),
          101,-121,101,121,99*d,121*d,99*d,-121*d);
        slat(tar,100,-118,37); slat(charcoal,100,66,54);
        slat(yellow,100,-8,17);slat(steel,100,-3,1);
        for(let k=0;k<2;k++){
          const y=k*13-113;
          slat(rust,92,y,9);slat(enamel,92,y+4,4);
          slat(rim,92,y+6,1);slat(tar,92,y+9,4);
        }
        slat(tar,96,60,8);slat(rim,96,62,1);
        if(close){
          slat(steel,95,33,11);
          slat(enamel,95,35,5);slat(rim,95,36,1);
          for(let l=0;l<4;l++){
            let r=at(.07+.035*l);
            wire(g,tar,2*r,99*r,-10*r,102*r,8*r);
          }
        }
        slat(tar,96,81,15);slat(enamel,96,83,4);
        if(close && z> -1.35){
          // Recessed doors, a jumble of enamel, louvres and terminal lights.
          const k=far;
          slat(tar,100,-72,145,b,k);slat(rust,100,-68,136,b-.01,k+.01);
          slat(steel,100,10,57,b-.01,k+.01);slat(tar,100,-68,140,a+.01,a-.01);
          slat(yellow,100,-15,6,b,k);
          if((i+s+1)%3){
            for(let l=0;l<5;l++)slat(steel,100,-56+l*5,3,a-.03,k+.04);
            slat(enamel,100,17,14,b-.02,a+.035);
          }else{
            slat(tar,100,-61,32,b-.02,k+.03);
            slat(cyan,100,-59,28,b-.03,k+.04);
            slat(steel,100,-59,29,a+.01,a-.01);
          }
          rect(g,tar,94*b,-17*b,6*b,20*b);
          rect(g,cyan,95*b,-15*b,4*b,6*b);
          rect(g,rim,97*b,-6*b,b,2*b);
        }
        // Exposed lights and their tracks.
        strip(rust,28,-115,15);strip(steel,31,-115,9);
        if(glow){
          strip(white,32,-115,7,b,far);
          strip(sun+"ac",39,-115,2,b,far);
          if(z>-.52)halo(g,36*a,-115*a,58*a,sun+"90");
        }
        // A deep bevel on each edge of the foreground rib.
        if(z>.3){
          const m=z/(z+.17);
          poly(g,charcoal,49*m,-110*m,89*m,-70*m,89*m,84*m,57*m,113*m,
            57,113,89,84,89,-70,49,-110);
          wire(g,enamel,2*m,49*m,-110*m,89*m,-70*m,89*m,84*m,57*m,113*m);
          poly(g,steel,47,-120,100,-120,100,120,52,120,90,83,90,-70,47,-110);
          wire(g,rust,5,50,-116,96,-72,96,84,62,117);
          wire(g,rim,1,50,-111,91,-70,91,83,54,119);
          wire(g,yellow,4,90,89,67,111);
          if(close){
            for(let l=0;l<4;l++){
              const x=88-l*5.7;
              wire(g,tar,2.7,x,176-x,x+1.3,181-x);
              disc(g,95,l*42-57,1.4,enamel);
            }
          }
          rect(g,tar,86,-70,9,23);rect(g,sun,88,-68,5,17);
          rect(g,white,89,-66,2,14);
          halo(g,90,-60,29,sun+"8a");
          rect(g,tar,86,64,10,8);rect(g,cyan,87,66,7,3);
        }
        g.restore();
      }
      if(z>.28){
        rect(g,steel,-52,-121,104,12);rect(g,rust,-51,-115,102,3);
        rect(g,rim,-49,-110,98,.85);
        if(i%2===1){
          // Insulated loops hung from mismatched brackets.
          for(let l=0;l<4;l++){
            g.beginPath();g.moveTo(-79+l*6,-88-l*4);
            g.bezierCurveTo(-69+l*5,-43-l*12,32+sin(t)*3,-110+l*5,72,-104);
            paint(g,null,l===1?enamel:tar,2.4-l*.34);
          }
        }
        rect(g,tar,-35,-109,70,6);
        for(let l=-1;l<=1;l++)rect(g,l?yellow:cyan,18*l-7,-107,14,2);
      }
      if(z<=7.5&&z>5.5)halo(g,0,0,155*d,night?"#fe14175a":"#f97e3860");
      g.restore();
    }
    if(night)halo(g,0,0,min(W,H)*.84,alarm?"#ff130d4d":"#ad06333c");
    if(alarm){
      const f=1-.5*cos(6*t);
      halo(g,W*.36*sin(6*t),-.14*H,.32*W*f,"#ff32146a");
    }
    g.restore();
  }
  // Five small sources of light. On the second pass the breeze finds
  // four of them. Smoke and candle stumps remain when the party is over.
  function party(g,W,H,t,u,hit,n,count) {
    const wide=W>1.15*H, cx=W*(wide?.737:.5), cy=H*(wide?.48:.65);
    const k=min(W*(wide?.45:.838)/300,H*(wide?.805:.53)/286)*(1+.106*u+.013*hit);
    const gone=n%3===2?1:n%3===1?smooth((u-.17)*1.95):0;
    const dark="#100920", shades=["#c02446","#eb993f","#984091","#2c8487"];
    rect(g,shade(g,0,H,dark,"#1e1028","#672135",dark),0,0,W,H);
    // Faded foil pennants. A loose string rocks overhead.
    const string=[];
    for(let i=0;i<14;i++){
      const x=W*(i/11-.08), y=H*(.007+.084*sin(PI*x/W)+.009*sin(t+i*.3));
      const dy=H*.011*cos(PI*x/W);
      string.push(x-W*.042,y-dy,x+W*.042,y+dy);
      const w=W*.042, h=min(W*.141,H*.097), v=x+h*.15*sin(1.7*t+.82*i);
      poly(g,shades[i%4],x-w,y-dy,x+w,y+dy,v,y+h);
      poly(g,"#1308217a",x-w,y-dy,x,y,v,y+h);
      wire(g,"#f89d6880",1,x+w,y+dy,v,y+h);
    }
    wire(g,"#82444d",1.3,...string);
    g.save();g.translate(cx,cy);g.scale(k,k);
    const d=max(W,H)/k+250;
    const alpha=g.globalAlpha;
    halo(g,12,10,326,"#4a1a64");
    g.globalAlpha=alpha*(1-gone);
    halo(g,12,10,326,"#ff3e1a95");
    g.globalAlpha=alpha;
    rect(g,shade(g,-27,238,"#241128","#a83938","#48132d",dark),-d,-27,d*2,d+27);
    wire(g,"#e97257",1,-d,-26,d,-26);
    for(let i=-6;i<=6;i++){
      wire(g,"#1c1027",3,i*68,-25,i*254,250);
      wire(g,"#ff9b775e",1,i*68+2,-25,i*254+2,250);
    }
    for(let y=-6;y<d;y+=32+y*.57)wire(g,"#1a1125",1,-d,y,d,y);
    halo(g,0,66,254,"#ffb34eab");
    // Strips of discarded foil catch the light on the table.
    for(let i=0;i<48;i++){
      const x=rand(i*4)*620-310,y=rand(7+i*2)*188;
      if(abs(x)<150&&y<155)continue;
      wire(g,i%4?shades[i%4]:"#ffcd8b",2,x,y,x+8*cos(i),y+5*sin(i));
    }
    // A foil platter with a serrated lip.
    oval(g,20,116,181,63,0,"#16091ace");
    const foil=side(g,-149,298,"#221029","#cb5654","#50203f","#ffbd76","#512340","#1b0e28","#f28d67");
    oval(g,0,101,149,58,0,foil);
    oval(g,0,92,149,57,0,"#411530","#ffc48e",2);
    for(let i=0;i<42;i++){
      const a=i*PI/42;
      wire(g,i%2?"#210e2b":"#ff9569",1.5,125*cos(a),90+49*sin(a),149*cos(a),93+57*sin(a));
    }
    // Rotate the decoration around the cylinder as the camera moves.
    const angle=.29*(u-.5)+.063*sin(t), lit=n%3===2?"#bc273e":"#ff9983";
    const icing=side(g,-125,250,"#e23150","#ff926a","#fff7b0",lit,"#d41d42","#571034","#e7394f");
    const layers=side(g,-123,246,"#310d2a","#9c254b","#e96053","#a32a48","#62123c","#270d24");
    for(let i=0;i<16;i++){
      const x=122*cos(i*PI/16), y=41*sin(i*PI/16), r=122*cos((i+1)*PI/16), z=41*sin((i+1)*PI/16);
      poly(g,layers,x,y,r-.7,z,r-.7,z+92,x,92+y);
      poly(g,"#411331af",x,y+60,r-.7,z+60,r-.7,z+69,x,69+y);
      if(i%2)poly(g,"#1a04211f",x,y,r,z,r,z+92,x,92+y);
      for(let j=0;j<4;j++){
        const s=i*7+j;
        rect(g,"#250c237d",x+(r-x)*rand(s),y+33+rand(s+34)*49,2+rand(s)*4,1.5);
      }
    }
    // A piped shell with three coarse folds.
    function cream(x,y,b) {
      poly(g,"#6e1737",x-b,y,x,y+5,x+b,y,x+2,y-b);
      poly(g,icing,x-b,y-2,x-b*.5,y-b*.7,x+2,y-b*1.35,x+b,y-2,x,y+2);
      poly(g,"#ffe7aab8",x-b,y-2,x+2,y-b*1.35,x-3,y-3);
      poly(g,"#73063280",x+2,y-b*1.35,x+b,y-2,x+5,y);
    }
    for(let i=0;i<21;i++)cream(121*cos(i*PI/20),94+41*sin(i*PI/20),11);
    for(let i=0;i<26;i++){
      const x=-125+i*10,h=39*sqrt(max(0,1-x*x/15625));
      const l=17+4*rand(i)+(i%3===0?36*rand(i+8):0)+gone*rand(i+9)*19;
      const c=n%3===2?"#ad102d":icing;
      frame(g,x-6,h-9,12,l+12,6,c);
      rect(g,"#fff9b555",x-4,h+10,2,max(1,l-13));
    }
    oval(g,0,0,126,43,0,pool(g,-18,-9,127,"#fff7b0",lit,"#c42346"),"#ffb37d",2);
    for(let i=0;i<34;i++){
      const a=angle+i*TAU/34;
      cream(117*cos(a),41*sin(a),13);
    }
    for(let i=0;i<9;i++){
      const a=angle+i*TAU/9,x=99*cos(a),y=33*sin(a)-6;
      disc(g,x,y,9,pool(g,x-4,y-5,14,"#ff873d","#e6002c","#520b30"));
      rect(g,"#fffaae",x-5,y-5,4,2);
    }
    // Cool the scene as the light goes out. Wax and embers stay bright.
    g.globalAlpha*=gone;
    rect(g,"#13072786",-d,-d,d*2,d*2);
    g.globalAlpha=alpha;
    const candles=[[-61,-9,62],[-1,-23,76],[58,-7,68],[-34,14,66],[36,16,56]];
    for(let i=0;i<5;i++){
      const [x0,y,h]=candles[i], x=x0-y*angle*3;
      const burn=i===1||n%3===0?1:n%3===2?0:1-smooth((u-.16-.117*i)*12);
      const breeze=sin(11*t+i)+.47*sin(19*t+i);
      oval(g,x,y+1,11,4,0,"#590d2c8a");
      g.save();g.translate(x,y);g.rotate(.052*sin(11*i+5));
      rect(g,side(g,-6,12,"#7e233a","#fff8ab","#ff7a56","#7b1634"),-6,-h,12,h);
      for(let j=5;j<h-9;j+=15)poly(g,i%2?"#e32354":"#583065",-6,-j,6,-j-6,6,-j-11,-6,-j-5);
      oval(g,0,-h,6,2,0,"#fff4bf");
      g.translate(0,-h-5);wire(g,"#49102c",2,0,6,1,0);
      if(burn<1){
        const trail=[];
        for(let j=0;j<15;j++){
          const a=j/14*(n%3===2?1:smooth((u-.15-.117*i)*5));
          trail.push(a*(17+9*sin(10*a-4*t+i)), -67*a);
        }
        g.globalAlpha=alpha*(1-burn);
        wire(g,shade(g,0,-67,"#ffe9c9b0","#ed94a100"),2,...trail);
        g.globalAlpha=alpha;
        disc(g,0,1,1.8,"#ff4318");
      }
      if(burn>0){
        g.globalAlpha=alpha*burn;
        const flame=28+3*breeze+hit*6, lean=breeze*3+12*(1-burn);
        halo(g,0,-11,75+4*breeze+15*hit,"#ff5317ba");
        halo(g,0,-10,28,"#ffba3aff");
        poly(g,"#ffcf38",-8,-5,-5,-15,lean,-flame,7,-13,7,-5,0,1);
        poly(g,"#ffffd3",-5,-4,lean*.71,-flame*.76,5,-4,0,0);
      }
      g.restore();
    }
    for(let i=0;i<29;i++){
      const a=i*11+t,x=(rand(i)-.5)*526,y=fract(rand(i+17)+t*.077)*468-235;
      if(abs(x)<130&&abs(y)<155)continue;
      wire(g,shades[i%4],3,x,y,x+8*cos(a),y+8*sin(a));
    }
    g.restore();
  }
  // Joint coordinates and colours taken from the supplied picture of
  // Polle. Cap, head, shoes and limbs have separate pivots. On the way
  // out of the badge the hooves find the ground on successive words.
  function courier(g,t,u,hit,n,walk){
    const dark="#190e1c",gold="#ffdb0d",brown="#97512c";
    function fur(x,y,r){return pool(g,x,y,r,"#e8bc78","#a56532","#512a1b","#251320");}
    function boot(x,y,r){return pool(g,x,y,r,"#778999","#2d404e","#101425",dark);}
    function rubber(x,y,w,h,ang){
      oval(g,x,y,w,h,ang,boot(x+w*.48,y-h*.43,w*1.6),dark,2);
      oval(g,x+w*.44,y-h*.58,w*.2,h*.084,ang+.15,"#a4a9b29c");
    }
    const a=walk?u*TAU*1.75:t*3.1;
    g.save();g.translate(-228,-240);
    const stride=walk?.5:.045;
    // The feet rock around the hips rather than scaling the whole figure.
    for(const d of [-1,1]){
      g.save();g.translate(d===1?281:199,344);g.rotate(d*stride*cos(a)+(d===1?.051:.524));
      const dy=95-(walk?18*max(0,d*sin(a)):0);
      wire(g,dark,24,0,0,0,dy);wire(g,side(g,-11,22,"#562811","#9c5e33","#c9934b"),21,0,0,0,dy);
      rubber(7,dy+9,37,29,.37);g.restore();
    }
    const rise=walk?-21*abs(cos(a)):-5*hit;
    g.translate(0,rise);
    oval(g,246,318,90,56,.15,fur(296,304,152),dark,3);
    for(const d of [-1,1]){
      const arm=d===1;
      g.save();g.translate(arm?290:201,arm?229:218);
      const tilt=arm?.562:.546+PI;
      g.rotate(tilt+(arm?.13:-.11)*sin(a)+.11*d*hit);
      wire(g,dark,24,0,0,113,0);wire(g,shade(g,-11,22,"#d8a464","#93572a","#432418"),22,0,0,113,0);
      frame(g,-15,-28,59,57,14,shade(g,-28,57,"#fff832","#e0b000","#64310d"),dark,2);
      rect(g,shade(g,-28,56,"#f85530","#bf0724","#510b17"),32,-27,13,55);
      g.translate(123,0);g.rotate(-tilt);
      rubber(0,0,arm?38:29,arm?25:33,arm?.26:.3);
      if(!arm){
        g.rotate(.44+.08*sin(t*4));
        oval(g,-30,-66,72,37,0,shade(g,-78,51,"#ffff63","#b88b04","#65331c"),dark,3);
        oval(g,-30,-78,72,31,0,shade(g,-105,65,"#950520","#e50827","#7d040e"));
        oval(g,-22,-76,57,22,0,shade(g,-94,44,"#830b13","#d68a00","#ffda00"));
        oval(g,-97,-78,44,18,.12,shade(g,-99,40,"#ff1b37","#850516"));
      }
      g.restore();
    }
    g.beginPath();g.moveTo(198,213);
    g.bezierCurveTo(203,257,148,253,157,320);
    g.bezierCurveTo(178,339,312,359,334,337);
    g.quadraticCurveTo(338,277,300,261);g.lineTo(287,215);
    paint(g,pool(g,304,267,166,"#fff837",gold,"#c18a00","#492212"),"#5e3018",2);
    rect(g,"#a00616",225,235,26,38);disc(g,238,262,4,"#f5d365");
    shoe(g,269,266,10,PI,"#663621",gold);
    g.translate(243,194);g.rotate(-.048+.073*sin(t*2.7)+.09*hit);g.translate(-243,-194);
    for(const d of [-1,1]){
      const x=246+37*d;
      poly(g,fur(x+d*21,40,52),x-14,84,x+d*16,31,x+d*27,40,x+d*25,81,x+14,97);
    }
    oval(g,252,131,69,76,-.015,fur(292,86,149),dark,2);
    g.beginPath();g.moveTo(216,84);g.bezierCurveTo(213,52,216,19,238,23);
    g.quadraticCurveTo(268,22,278,67);g.lineTo(267,65);g.lineTo(264,86);g.closePath();
    paint(g,boot(256,36,54));
    const blink=.04+.96*min(1,abs(sin(t*3.1+.63))*8);
    for(const d of [-1,1]){
      g.save();g.translate(232+d*24,129);
      g.beginPath();g.moveTo(-12,-31);g.quadraticCurveTo(-3,-40,14,-30);paint(g,null,"#421a12",3);
      g.scale(1,n%2===1?1:blink);
      oval(g,0,0,d===1?16:12,25,.03,shade(g,-24,50,"#fbffe8","#c2e0dc","#517482"));
      oval(g,-4+3*sin(t*.71),0,n%2?7:6,n%2?9:13,0,"#101a23");
      disc(g,-1,-9,2.4,ivory);g.restore();
    }
    g.beginPath();g.moveTo(269,187);g.lineTo(300,160);g.quadraticCurveTo(298,193,271,195);g.closePath();
    paint(g,"#eafddc",dark,4);
    disc(g,229,197,55,pool(g,268,175,105,"#fffcca","#e7c883","#916436","#53261f"));
    for(const d of [-1,1])oval(g,220+d*22,185,12,13,.4*d,fur(248,180,69),"#5d291c",2.4);
    g.restore();
  }
  // The return is a close-up at the wrong scale. The glints in Polle's
  // eyes track the light passing over the frame.
  function haunt(g,W,H,t,u,hit,n){
    const wide=W>1.15*H,S=min(W,H),v=smooth((u-.24)*2.1);
    const x=W*(wide?.748:.5),y=H*(wide?.50:.406),scale=S*(.00311+.00278*v+.00024*hit);
    rect(g,"#0c050e",0,0,W,H);
    halo(g,x,y,S*.94,"#e01418");
    for(let i=0;i<36;i++){
      const a=TAU*i/36+.18*t;
      poly(g,i%2?"#7a031659":"#19001281",x,y,x+W*2*sin(a),y+H*2*cos(a),x+W*2*sin(a+.11),y+H*2*cos(a+.11));
    }
    g.save();g.translate(x+S*.024*sin(3*t),y);
    g.rotate(-.08-.19*v+.069*cos(t*4));g.scale(scale,scale);
    g.translate(-13,99);courier(g,t,u,hit,1,false);g.restore();
    g.save();g.globalCompositeOperation="multiply";
    rect(g,shade(g,0,H,"#390820","#ff6538","#ff7b37","#850a2a","#170811"),0,0,W,H);
    g.restore();
    if(wide)rect(g,side(g,0,W*.625,"#0b0209","#1f0614d9","#1a041400"),0,0,W*.625,H);
    else rect(g,shade(g,H*.51,H*.49,"#1b040b00","#180211ce","#0c0209"),0,H*.51,W,H*.49);
    for(let j=0;j<21;j++){
      const r=S*(.011+.049*rand(j)),i=fract(rand(j+2)+t*.03);
      const x=W*rand(j*4+100);
      if(x>W*(wide?.48:.14)&&x<W*(wide?.971:.86))continue;
      shoe(g,x,i*H,r,j+t*.1,"#e63f2b77");
    }
  }
  // Print the supplied portrait twice, once on screen and once as an
  // occlusion mask on the echo layer. Masking must never erase the set.
  function portrait(g,W,H,t,u,n){
    const pic=kit.plate("jimmy",n%2?
      ["#04020c","#42051b","#b5171c","#ff6f40","#ffe5ae"]:
      ["#080619","#153846","#577e81","#c8ab92","#fff4d8"],{contrast:1.04,lift:.065});
    if(!pic)return;
    const wide=W>H*1.15,z=smooth(u);
    const h=(wide?1.06:.71)*H*(1+z*.18),w=h*.9;
    const x=W*(wide?.665:.5)-w*.5,y=H*(wide?.024:.159)-.046*H*z;
    g.drawImage(pic,x,y,w,h);
  }
  function monologue(g,W,H,t,u,hit,n){
    rect(g,n%2?"#14020b":"#09050c",0,0,W,H);
    portrait(g,W,H,t,u,n);
    rect(g,shade(g,.64*H,.34*H,"#06020b00","#06020bf7"),0,.64*H,W,.37*H);
  }
  let chorus;
  function behind(g,W,H,t,u,n,items,look){
    const visible=items.filter(p=>t>=p.w.start+(slowly(p.w)?lagged(p.w,p.glyphs.length-1):0));
    if(!visible.length)return;
    const text=visible.map((p,i)=>(i&&visible[i-1].w.space!==false?" ":"")+p.text.toUpperCase()).join("");
    const w=Math.ceil(W),h=Math.ceil(H);
    if(!chorus||chorus.width!==w||chorus.height!==h)chorus=board(w,h);
    const c=chorus.getContext("2d");
    c.clearRect(0,0,w,h);c.save();
    const tall=H>W;
    const lines=tall?18:13;
    let y=0;
    for(let i=0;i<lines;i++){
      const high=H*(i<2?.112:.79/(lines-2));
      c.font=(high*.963)+"px garamond, serif";
      c.textBaseline="middle";c.textAlign="left";
      const line=(text+"    ").repeat(max(1,Math.ceil(13/max(1,text.length))));
      const step=max(1,c.measureText(line).width);
      const x=-step*fract(.02+(i%2?.13:-.13)*t+i*.38);
      c.fillStyle=n%2?"#ff4028":"#ffefe9";
      c.globalAlpha=i<2?.96:.92-.4*(y/H);
      for(let j=0;j<20&&x+j*step<W;j++)c.fillText(line,x+j*step,y+high*.59);
      y+=high;
    }
    c.globalAlpha=1;c.globalCompositeOperation="destination-out";
    look?.(c,W,H,t);portrait(c,W,H,t,u,n);c.restore();
    g.save();
    for(let j=0;j<26;j++){
      const h1=Math.floor(h*j/26),h2=Math.floor(h*(j+1)/26);
      const d=(sin(j*3+t*4)+.43*cos(j-t*6))*(n%2?.008:.003);
      g.drawImage(chorus,0,h1,w,h2-h1,d*W,h1,W,h2-h1);
    }
    g.restore();
  }
  // The galley dispenser. Four packets drop, fan out, then in a later
  // cut tumble back through its broken window.
  function kitchen(g,W,H,t,u,hit,n,count){
    const wide=W>1.15*H,axe=n%3===1,loose=n%3===2;
    const k=min(W/(wide?676:357),H/(wide?348:562));
    const a=wide?W*.74:W*.5,b=wide?H*.51:H*.68;
    const edge=axe?"#fe5e31":"#5fcde3",low=axe?"#872135":"#114e75",ink="#090d1e";
    const d=max(0,u-.29),force=axe?exp(-13*d)*sin(d*80):0;
    rect(g,shade(g,0,H,ink,low,"#100e20"),0,0,W,H);
    g.save();g.translate(a,b);g.scale(k,k);
    g.translate(5*force,-7*force);
    halo(g,0,-66,298,edge+"a7");
    for(const dir of [-1,1]){
      g.save();g.scale(dir,1);
      rect(g,side(g,132,31,ink,edge,low,"#292439",ink),132,-H/k,31,H/k*2);
      for(let j=-5;j<6;j++){
        rect(g,ink,132,72*j,31,4);screw(g,146,72*j-12,4);
      }
      g.restore();
    }
    const steel=shade(g,-168,320,edge,"#3d4558","#10182a","#42566d",ink,low);
    frame(g,-153,-154,306,300,18,steel,ink,5);
    frame(g,-141,-142,282,260,11,ink,"#050814",4);
    frame(g,-133,-55,266,165,4,pool(g,0,-24,204,low,ink,"#030616"));
    for(let i=0;i<5;i++)rect(g,"#060a17",-126,-38+i*29,252,4);
    for(let i=0;i<8;i++){
      const x=-118+i*31;
      frame(g,x,-103,20,19,3,side(g,x,20,"#344354",ink,"#455764"));
    }
    const tube=axe?"#ff8760":"#b3fafe";
    frame(g,-110,-134,220,9,4,tube);
    rect(g,shade(g,-126,109,edge+"88",edge+"00"),-109,-126,218,109);
    wire(g,"#eaffff99",2,-132,-55,132,-55);
    wire(g,edge,2,-128,119,128,119);
    for(let i=0;i<14;i++)rect(g,ink,-64+i*9.5,124,5,12);
    for(const dir of [-1,1])screw(g,dir*125,132,5);
    for(let i=0;i<42;i++){
      const y=fract(t*.26+rand(i+9))*273-136;
      rect(g,i%3?tube+"60":edge,rand(i)*260-130,y,1,1+i%3);
    }

    function packet(i,x,y,r,s){
      const c=["#da840c","#d31e78","#189644","#008ccf"][i];
      const l=["#ffbc17","#f75ba5","#68cd3b","#23bbeb"][i];
      const name=["GELATIN","SWEETENER","TONIC","WATER"][i];
      g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);
      poly(g,"#05051b63",-47,-71,62,-69,58,87,-44,87);
      const foil=side(g,-54,108,"#9299af","#fff9d8","#ece3cf","#fffbed","#8e95aa");
      poly(g,foil,-54,-80,54,-80,51,2,54,80,-54,80,-51,-7);
      rect(g,c,-39,-53,91,41);rect(g,l,-39,-28,91,16);
      rect(g,c,-39,-9,91,21);rect(g,l,-16,12,68,19);rect(g,l+"80",12,31,40,22);
      label(g,"PONY EXPRESS",-22,-40,11,"#fff9e7","gothic","left",66);
      label(g,name,-23,3,20,"#fffdeb","gothic","left",66);
      for(const j of [-1,1]){
        for(let l=0;l<3;l++)wire(g,"#52538166",1,-52,j*(72+l*3),52,j*(72+l*3));
        poly(g,"#6865893a",54*j,-79,45*j,-36,38*j,-47);
        poly(g,"#3d34672a",54*j,78,50*j,11,41*j,48);
        wire(g,"#fff9f198",1,j*52,79,j*28,49,j*31,57);
      }
      const m=24*sin(t*3+i);
      poly(g,"#fffcec2e",m-20,-76,m-3,-76,m+19,73,m+13,76);
      g.restore();
    }
    if(!axe){
      if(loose)for(let i=0;i<12;i++){
        const f=fract(u*.83+rand(i+53)),s=.43+.53*rand(i+3);
        packet(i%4,(rand(i+5)-.5)*239,f*283-130,8*f+i,s);
      }
      for(let i=3;i>=0;i--){
        const v=clamp((u+.17-.071*(3-i))/.59),p=smooth(v),j=i-1.5;
        const x=j*(29+42*p),y=-83+119*p+15*abs(j)+sin(t*3+i)*4-4*hit;
        const r=j*.27+(i%2?1:-1)*PI*2*(1-p)+.05*sin(t*2+i);
        packet(i,x,y-34,r,(.30+.54*p)*(1+.04*hit));
      }
    }else{
      // The blade arrives first. Debris leaves from the impact point and
      // follows the same parabolas every time the transport is scrubbed.
      const rise=smooth(u/.29);
      if(d>0){
        halo(g,-54,-43,161,"#ff4a2098");
        for(let j=0;j<20;j++){
          const a=j*2.39,x=sin(a),y=cos(a),r=74+43*rand(j);
          poly(g,"#040410",-54,-43,-54+sin(a+.52)*60,-43+cos(a+.52)*60,-54+r*x,-43+r*y);
          wire(g,j%2?"#87b8c2":"#ff8b67",1,-54,-43,-54+87*x,-43+87*y,-54+103*x-14,-43+111*y);
          const f=d*(.42+.86*rand(j+1)),xx=-54+310*x*f,yy=-43+f*(270*y-242+872*f);
          poly(g,j%2?"#ffbe5e":"#a8e7fa",xx,yy,xx+5*x+3,yy+12*y,xx+15*x,yy+2);
        }
      }
      g.save();g.translate(48+95*(1-rise),96);g.rotate(-.53+(1-rise)*1.57+.084*force+.08*d);
      const wood=side(g,-16,32,"#4d2017","#ce7d31","#fbb444","#72321a","#220e1a");
      poly(g,wood,-10,-192,12,-192,16,61,-16,61,-9,11);
      rect(g,side(g,-11,22,"#090814","#4b3535","#170e14"),-11,-195,22,121);
      for(let i=0;i<4;i++)wire(g,"#32141b75",1,i*5-9,-72,i*6-8,56);
      poly(g,"#500c20",-64,-206,-30,-188,24,-189,35,-184,83,-174,41,-158,-61,-146);
      poly(g,shade(g,-208,59,"#ff9b59","#f32729","#8e091f"),-67,-211,-31,-193,21,-193,36,-185,83,-174,40,-162,-65,-150);
      poly(g,side(g,-67,19,"#ffefcc","#8599a5","#572538"),-67,-211,-51,-199,-46,-152,-65,-150);
      wire(g,"#fffdec",2,-67,-211,-65,-150);
      poly(g,"#72121b80",-50,-197,-39,-190,23,-189,-9,-185);
      g.restore();
    }
    g.restore();
  }
  // A broadcast for a single product. The glossy print stays dry while
  // the contents slosh on a separate plane behind its paper sleeve.
  function rinse(g,W,H,t,u,hit,n,count) {
    const wide=W>1.15*H, bad=n%3===1, uv=n%3===2;
    const [ink,deep,dye,sea,mint,gold,paper]=bad
      ? ["#0b0412","#290519","#80092b","#fb242f","#ff9159","#56ded1","#fff3ca"]
      : uv ? ["#0e061e","#230d48","#6222af","#d761e6","#a3edff","#fe7452","#fffccd"]
      : ["#06112b","#092c62","#006eb7","#08cbd2","#8bffd5","#ffc823","#fffeee"];
    const sz=min(wide?H*.00248:H*.00153,W*(wide?.00152:.0034));
    const dx=W*(wide?.747:.5)+sz*6*sin(t*2.7), dy=H*(wide?.51:.696)+sz*6*cos(t*3);
    const a=bad?-.24:.235, tilt=a+.095*sin(t*2.25)+.025*hit;
    const rad=Math.hypot(H,W);
    const bg=pool(g,dx,dy,rad*(bad?.43:.66),paper,mint,sea,dye,deep,ink);
    rect(g,bg,0,0,W,H);
    g.save();g.translate(dx,dy);
    for(let i=0;i<18;i++){
      const b=i*TAU/18+t*.135;
      poly(g,bad?"#ff8b372e":i%2?"#fff7b638":"#fff7b65a",0,0,rad*cos(b),rad*sin(b),rad*cos(b+.128),rad*sin(b+.128));
    }
    g.scale(sz,sz);
    // Airbrushed soda bubbles climbing through the bright rays.
    for(let i=1;i<=29;i++){
      const x=(i%2?1:-1)*(65+rand(i)*210)+8*sin(t*4+i);
      const y=228-490*fract(rand(i+1)+(t*.075)*(1+rand(22+i))),r=2+10*rand(i+8);
      oval(g,x,y,r,r,0,ink+"2a","#fffde2a6",1);
      oval(g,x-r*.36,y-r*.56,r*.32,r*.17,-.55,paper);
    }
    function star(x,y,r,rot){
      g.save();g.translate(x,y);g.rotate(rot);g.scale(r,r);
      poly(g,paper,0,-1.47,.16,-.16,.85,0,.14,.15,0,1.47,-.15,.15,-.85,0,-.16,-.16);g.restore();
    }
    function body(){
      g.beginPath();g.moveTo(-34,-114);
      g.bezierCurveTo(-35,-90,-77,-98,-81,-60);
      g.lineTo(-81,-44);g.quadraticCurveTo(-70,24,-81,102);
      g.lineTo(-80,142);g.quadraticCurveTo(-79,164,-60,165);
      g.quadraticCurveTo(0,175,60,165);g.quadraticCurveTo(79,164,80,142);
      g.lineTo(81,102);g.quadraticCurveTo(70,24,81,-44);
      g.lineTo(81,-60);g.bezierCurveTo(77,-98,35,-90,34,-114);g.closePath();
    }
    for(let i=0;i<8;i++){
      const x=(i%2?1:-1)*(wide?126+24*rand(i+2):min(W/(2*sz)-29,126+24*rand(i+2))),y=-133+82*(i>>1)+10*rand(22+i)+28*(i%2);
      if (!bad) star(x,y,5+11*(1+sin(t*5+i*3)),tilt*.5+.2*cos(t+i));
      else {
        // On the return the same eight glints blink, in order of the words.
        const h=12*(1-.98*hit*(i===count%8?1:.05));
        g.save();g.translate(x,y);g.rotate(-.08*i+.22);
        g.beginPath();g.moveTo(-20,0);g.quadraticCurveTo(0,-2*h,20,0);
        g.quadraticCurveTo(0,2*h,-20,0);paint(g,paper,ink,2.4);g.clip();
        const cx=-x*.045+2*sin(1.7*t+i);
        disc(g,cx,0,10,ink);disc(g,cx,0,8,sea);
        disc(g,cx,0,6,ink);disc(g,cx+3,-4,2,paper);g.restore();
      }
    }
    g.rotate(tilt);const zoom=.96+.05*smooth(u)+.016*hit;
    g.scale(zoom,zoom);
    const glass=side(g,-81,162,ink,deep,mint,sea,deep,ink,dye,deep,mint,ink);
    body();paint(g,ink+"d8",paper,3);
    g.save();g.clip();rect(g,glass,-82,-120,164,300);
    rect(g,pool(g,2,-68,88,mint,sea+"a6",ink+"47"),-80,-111,160,103);
    oval(g,0,-99,36,13,0,deep+"94",mint,2);
    // Level follows gravity plus one smaller reflected wave off the sides.
    g.save();g.translate(0,-45+7*sin(t*4));g.rotate(.108*sin(5*t)-tilt+.098*hit);
    const bounce=15*cos(t*5);
    function surface(d){
      g.beginPath();g.moveTo(-170,d);
      g.bezierCurveTo(-60,d-bounce,-47,d+bounce*2,-2,d);
      g.bezierCurveTo(35,d-bounce*2,60,d+bounce,155,d);
      g.lineTo(155,266);g.lineTo(-170,266);g.closePath();
    }
    surface(-11);paint(g,sea,paper,2);
    surface(0);paint(g,shade(g,0,231,dye,deep,ink,dye,sea,mint,dye),mint,3);g.clip();
    for(let i=0;i<44;i++)disc(g,rand(74+i)*180-90,219*fract(rand(i*7)-t*(.09+.1*rand(i))),.68+rand(8+i)*2.1,paper+"b8");
    g.restore();
    oval(g,0,154,75,11,0,deep+"cd",mint,2);
    for(const y of [111,123,136,-42,-56]){
      g.beginPath();g.moveTo(-86,y-9);g.quadraticCurveTo(-2,y+7,85,y-9);paint(g,null,ink+"94",6);paint(g,null,mint+"bb",2);
    }
    g.restore();
    // Offset chevrons, a pearl tooth against an enamel sun, no printed copy.
    g.save();
    g.beginPath();g.moveTo(-77,-40);g.quadraticCurveTo(0,-27,77,-40);
    g.quadraticCurveTo(72,52,80,99);g.quadraticCurveTo(0,113,-80,99);
    g.quadraticCurveTo(-72,52,-77,-40);g.closePath();
    paint(g,side(g,-78,156,dye,mint,paper,paper,paper,mint,dye),deep,2);g.clip();
    for(const [y,c] of [[-18,gold],[-25,ink],[45,deep],[66,sea],[75,ink],[92,gold]]){
      poly(g,c,-80,y,-6,y+22,80,y-9,80,y+31,-6,y+62,-80,y+40);
    }
    disc(g,-5,30,51,ink);disc(g,-5,30,46,gold);disc(g,-5,30,42,deep);
    disc(g,-5,30,39,dye);disc(g,-6,25,32,sea);
    g.translate(-5,29);
    g.rotate(-.16);
    g.beginPath();g.moveTo(0,-24);g.bezierCurveTo(-24,-39,-38,-19,-25,0);
    g.bezierCurveTo(-20,8,-20,32,-13,32);g.bezierCurveTo(-3,32,-7,7,0,7);
    g.bezierCurveTo(7,7,3,32,13,32);g.bezierCurveTo(20,32,20,8,25,0);
    g.bezierCurveTo(38,-19,24,-39,0,-24);
    paint(g,side(g,-29,58,mint,paper,paper,paper,mint),ink,4);
    if(bad){
      poly(g,ink,-10,-29,3,-15,-6,-10,5,10,-1,-9,10,-14,-9,-31);
      disc(g,10,-3,3,dye);rect(g,dye,9,-3,2,17);
    }
    g.restore();
    // Specular bands slide independently from the label.
    g.save();body();g.clip();
    const m=7*sin(t*1.7);
    rect(g,side(g,-81,162,ink,ink+"00",paper+"2c",paper+"09",ink+"00",ink+"5b",ink+"cc"),-81,-120,162,310);
    poly(g,paper+"92",-73,-58,-58+m,-69,-59+m,140,-67,147);
    poly(g,paper+"c4",-69,-69,-61,-79,-31,-91,-53,-75);
    poly(g,paper+"ba",70,-61,73,-50,72,120,67,133,66,33);
    oval(g,-53,154,14,2,.19,paper);g.restore();
    // Knurled, tamper-evident screw top.
    const cap=side(g,-41,82,ink,dye,deep,deep,ink,ink,deep);
    frame(g,-39,-124,78,15,4,cap,ink,2);oval(g,0,-110,40,4,0,ink,mint,1);
    frame(g,-41,-159,82,35,4,cap,ink,2);
    for(let i=-9;i<=9;i++){
      const x=40*sin(i*.157);
      wire(g,i<0?mint+"8d":dye,1.4,x,-156,x,-127);
      wire(g,ink+"ad",1,x+1.6,-155,x+1.6,-127);
    }
    oval(g,0,-159,40,5,0,deep,paper,1.5);
    oval(g,-4,-159,33,3,0,dye);
    star(-62,-76,17+11*hit,-tilt);star(68,109,18+9*sin(6*t),-.3);
    star(24,7,14+7*cos(t*4),-.22);
    g.restore();
  }
  // The hoofprints land on the glass in front of the badge.
  function shoe(g,x,y,r,angle,c,cut){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);
    g.beginPath();g.arc(0,0,.775,PI*.74,PI*2.26);g.strokeStyle=c;g.lineWidth=.405;g.stroke();
    if(cut)for(let i=-3;i<=3;i++)
      disc(g,.775*sin(i*.61),-.775*cos(i*.61),.065,cut);
    g.restore();
  }
  function lanyard(g,W,H,t,u,hit,n,count){
    const wide=W>1.15*H,S=min(W,H),ink="#2b1521",gold="#ffca43",peach="#ffe9bb";
    const k=min(H/(wide?431:690),W/(wide?654:370)),x=W*(wide?.748:.5),y=H*(wide?.51:.353);
    const bad=n%2===1;
    rect(g,shade(g,0,H,"#120e1c",bad?"#aa1720":"#b3462a",bad?"#410a18":"#792129","#1b0e1a"),0,0,W,H);
    for(let i=0;i<40;i++){
      const a=i/40*TAU+t*.047;
      poly(g,i%2?"#ef301626":"#ffb22524",x,y,x+W*2*sin(a),y+H*2*cos(a),x+W*2*sin(a+.089),y+H*2*cos(a+.089));
    }
    const a=sin(3.2*t)*.102-.089+.025*hit;
    g.save();g.translate(x,y);g.scale(k,k);g.translate(0,-340);g.rotate(a);g.translate(0,340);
    for(let i=-1;i<=1;i+=2){
      wire(g,"#2c121c",26,0,-169,i*130,-650);wire(g,"#db5642",17,0,-169,i*130,-650);
      wire(g,peach,1.5,0,-169,i*130,-650);
    }
    frame(g,-134,-156,290,359,11,"#220c19a5");
    frame(g,-145,-176,290,356,12,side(g,-145,290,"#f7b578","#fff6d2","#f3ac52"),"#2c0f1e",3);
    frame(g,-135,-165,270,334,6,bad?ink:gold,ink,2);
    frame(g,-27,-167,54,10,5,ink);
    frame(g,-13,-202,26,43,3,side(g,-13,26,ink,peach,"#9f6154",peach,ink),ink,2);
    screw(g,0,-188,6);
    rect(g,bad?"#ff391d":"#bf2823",-134,-149,268,36);
    label(g,"PONY  EXPRESS",0,-129,35,peach,"gothic","center",235);
    const color=bad?"#f83326":ink;
    // The wings flank the recessed portrait.
    disc(g,0,-32,67,color);disc(g,0,-32,62,peach);disc(g,0,-32,58,bad?"#140c17":"#da3a2a");
    for(let i=0;i<3;i++)for(let d of [-1,1]){
      const xx=62+4*sin(3*t),yy=-64+i*16;
      poly(g,color,d*54,yy+7,d*(xx+64-i*16),yy-16,d*(xx+53-i*16),yy-1,d*54,yy+18);
    }
    const escape=bad?smooth((u-.085)/.52):0;
    if(escape>.08)shoe(g,0,-35,47,PI,peach,bad?ink:"#c13b26");
    function pose(scale){
      g.save();g.scale(scale,scale);courier(g,t,u,hit,n,escape>0);g.restore();
    }
    if(!bad){
      g.save();g.translate(-3,-34+3*cos(t*4));pose(.319+.018*hit);g.restore();
    }
    rect(g,bad?gold:ink,-134,42,268,78);
    label(g,"POLLE",0,86,84,bad?ink:peach,"gothic","center",210);
    label(g,"CREW   /   00",-123,145,16,bad?gold:ink,"vt","left",95);
    for(let i=0;i<39;i++)rect(g,bad?gold:ink,-10+i*3.4,129,1+2*rand(i),28);
    g.beginPath();g.rect(-142,-173,284,350);g.clip();
    const slide=415-860*u;
    poly(g,"#ffffed44",slide-98,-181,slide-28,-181,slide-192,180,slide-262,180);
    g.restore();
    for(let i=0;i<(bad?6:0);i++){
      const v=clamp((u-.12-i*.118)*22);
      if(!v)continue;
      const xx=(wide?.79:.511)*W+(i%2?.185:-.18)*S;
      const yy=H*(wide?.98:.635)-i*S*.245;
      const scale=S*(bad?.156:.097)*(1.32-.32*v);
      shoe(g,xx,yy,scale,i%2?.41:-.31,bad?"#730819ee":"#3f121fb3");
      for(let j=0;j<20;j++){
        disc(g,xx+sin(j*3)*scale*(1+rand(j)*.42),yy+cos(j*3)*scale*1.12,scale*rand(j)*.081,"#440f1cc2");
      }
    }
    if(bad){
      const size=.32+.494*escape;
      const travel=escape*.131*W*sin(7.7*u-.3);
      g.save();g.translate(x-k*302*sin(a)*(1-escape)+travel,y-k*34*(1-escape));
      g.rotate((1-escape)*a-.048*escape*cos(12*t));
      pose(k*size);
      g.restore();
    }
  }

  // Optical reader, with the hold's four digits in the stationery.
  function receipt(g,W,H,t,u,hit,n,count,way){
    const bare=way==="bare";
    const S=min(W,H),w=W*1.21,h=H*.75,inv=n%2;
    const c=inv?"#5ee6d7":"#f4dea0",dark=inv?"#081b2a":"#310f18";
    rect(g,inv?"#061220":"#511320",0,0,W,H);
    g.save();g.translate(W*.5,H*.5);g.rotate(-.083);
    const y=S*(u-.5)*.064;
    rect(g,dark,-w,-2*h,2*w,4*h);rect(g,c,-w*.5,y-h*.5,w,h);
    for(let i=-25;i<26;i++){
      const a=w*i/47;
      for(let d of [-1,1])disc(g,a,y+d*h*.466,w*.0071,dark);
    }
    // When the words are the print, the paper's own ink steps back.
    if(bare)g.globalAlpha=.17;
    for(let i=0;i<133;i++){
      const x=w*(i/131-.5);
      const hi=(i%21<3?.204:.16)*h;
      rect(g,dark,x,y+h*.185,(.10+rand(i+9)*.81)*w/132,hi);
      if(rand(i+6)>.41)rect(g,dark,x,y-h*.414,w*.0038,h*.063);
    }
    g.globalAlpha=1;
    if(!bare)label(g,"4     5     1     7",0,y+h*.40,S*.067,dark);
    if(!bare)label(g,"CARGO   /   SCAN",0,y-h*.261,S*.071,dark,"vt","center",W*.69);
    g.restore();
    const scan=H*(.07+.86*u),ink=inv?"#adffea":"#ff1419";
    rect(g,shade(g,scan-.11*S,.22*S,ink+"00",ink+"b1",ink+"00"),0,scan-.11*S,W,.22*S);
    rect(g,ink,0,scan-2,W,4);rect(g,ivory,0,scan-1,W,1.7);
  }
  function warning(g,W,H,t,u,hit,n){
    const R=min(W,H),wide=W>1.15*H,A=W*(wide?.714:.5),B=H*(wide?.496:.622);
    const r=R*(wide?.457:.459),red=n%2===1,fg=red?"#ff442a":"#a8ffd1",accent=red?"#ffdf58":"#ff633b";
    rect(g,red?"#1a040f":"#031221",0,0,W,H);
    g.save();g.translate(A,B);g.scale(r,r);
    const line=(d,w,c)=>{
      g.beginPath();g.arc(0,0,d,0,TAU);paint(g,null,c,w);
    };
    disc(g,0,0,1.1,pool(g,0,0,1.14,red?"#b9141b":"#0b7868",red?"#460b1b":"#053033","#090c19"));
    for(let i=1;i<=5;i++)line(i*.183,.006,fg+"86");
    for(let i=0;i<64;i++){
      const a=TAU*i/64,x=cos(a),y=sin(a),v=i%4?.961:.923;
      wire(g,fg,.009,x*v,y*v,x,y);if(!(i%8))wire(g,fg+"61",.005,0,0,x*.92,y*.92);
    }
    const a=2.65*t;
    for(let i=0;i<22;i++){
      g.beginPath();g.moveTo(0,0);g.arc(0,0,.91,a-i*.048-.059,a-i*.048);g.closePath();
      g.globalAlpha=.44*(1-i/22)**2;paint(g,fg);
    }
    g.globalAlpha=1;
    for(let i=0;i<30;i++){
      const d=rand(i)*.78+.1,b=rand(i+4)*TAU;
      disc(g,d*cos(b),d*sin(b),.006+.012*rand(i*2),fg);
    }
    const z=1-smooth(u*.97),x=-.5*z,y=-.6*z;
    wire(g,accent,.014,-.52,-.624,.35,.42);
    disc(g,x,y,.048+.02*hit,accent);halo(g,x,y,.31,accent+"bc");
    g.translate(x,y);line(.12+.1*fract(2*t),.013,accent);
    for(let i of [-1,1])for(let j of [-1,1])wire(g,ivory,.015,i*.056,j*.16,i*.16,j*.16,i*.16,j*.056);
    g.restore();
    label(g,"TULPAR    /    "+(red?"IMPACT":"PROXIMITY"),A,B+r*1.15,R*.05,fg);
  }
  // A pair of opposed steel gates key off the actual title onset. The type
  // occupies the mechanical clearance and springs back with the pistons.
  function latch(u){
    return smooth(u/.47)+.081*exp(-max(0,u-.47)*21)*sin(max(0,u-.47)*51);
  }
  function bolt(g,W,H,t,u,hit,n){
    const S=min(W,H),v=latch(u),pole=n%3;
    const c=["#ffa333","#ff3220","#8ee7d9"][pole],pale=["#ffdf84","#ffb290","#e9fffc"][pole];
    const deep=["#48151a","#370616","#0e2736"][pole];
    rect(g,shade(g,0,H,deep,burnt,deep),0,0,W,H);
    for(let i=0;i<80;i++) {
      const px=rand(i)*W,py=fract(rand(7*i)+.1*t)*H;
      rect(g,c+"77",px,py,1+rand(i+8),1.3);
    }
    const a=H*(.49-.291*v);
    halo(g,W*.5,H*.5,.71*S,c+"62");
    for(const dir of [-1,1]){
      g.save();g.translate(W*.5,H*.5+a*dir);g.scale(1,dir);
      rect(g,shade(g,0,S*.51,"#371822","#7c4240","#301c2c","#100e19","#45202b"),-W/2,0,W,H*.6);
      for(const d of [-1,1]){
        g.save();g.scale(d,1);
        for(let i=0;i<3;i++){
          const x=W*(.215+.071*i);
          rect(g,side(g,x,.06*W,"#110e18","#5b5055",pale,"#66483e","#190c17"),x,S*.11,.06*W,H);
          rect(g,"#0e0a12",x,.28*S,.06*W,.033*S);
        }
        poly(g,deep,.205*W,.13*S,.49*W,.24*S,.49*W,H,.405*W,H,.405*W,S*.31,.205*W,S*.19);
        wire(g,"#bd8870",1,.205*W,.13*S,.49*W,.24*S,.49*W,H);
        g.restore();
      }
      const m=.214*W;
      rect(g,side(g,-m,m*2,"#21101c","#83594b","#583139","#281320"),-m,0,2*m,H);
      for(let j=0;j<12;j++){
        const y=S*(.26+.041*j);
        rect(g,"#ab7653",-m*.72,y,1.44*m,S*.024);
        rect(g,"#1b0c16",-m*.72,y,1.44*m,S*.018);
      }
      rect(g,shade(g,0,S*.13,"#fff5ba","#453028","#0f0b14","#413138","#7f5847","#160d17"),-W/2,0,W,S*.141);
      for(let i=-6;i<=6;i++){
        const x=i*.101*W;
        poly(g,c,x-W*.081,S*.021,x-W*.031,S*.021,x+W*.034,S*.088,x-W*.016,S*.088);
        screw(g,x,.113*S,S*.008);
      }
      rect(g,pale,-W*.452,0,W*.904,2);
      frame(g,-S*.188,S*.112,S*.376,S*.114,S*.011,"#110c13",c,1.3);
      rect(g,c,-S*.16,S*.14,S*.32,S*.055);
      if(dir===1)label(g,v>.96?"SEALED":"MANUAL",0,S*.171,S*.057,burnt);
      else for(let j=0;j<5;j++)rect(g,j<v*4.8?ivory:"#351322",S*(-.142+j*.061),S*.145,S*.04,S*.045);
      for(const d of [-1,1]){
        const x=W*.39*d;disc(g,x,.17*S,S*.041,burnt);
        disc(g,x,.17*S,S*.031,v>.96?hot:c);halo(g,x,.17*S,S*.173,hot+"97");
        for(let i=0;i<14&&u>.47;i++){
          const j=(u-.47),y=S*j*(-.36-rand(i+12)*.76+1.6*j);
          const z=x-d*S*j*(.68+rand(i+77)*1.21);
          wire(g,c,1,z,y,z-d*S*.032,y+.01*S);
        }
      }
      g.restore();
    }
  }

  // The same door hung sideways, or across the picture. It always covers the frame.
  const slope=(W,H)=>W>1.15*H?-.2:-.42;
  function gate(g,W,H,t,u,hit,n,count,way){
    if(way!=="side"&&way!=="slant")return bolt(g,W,H,t,u,hit,n);
    const a=way==="side"?PI/2:slope(W,H),w=W*abs(cos(a))+H*abs(sin(a)),h=W*abs(sin(a))+H*abs(cos(a));
    g.save();g.translate(W*.5,H*.5);g.rotate(a);g.translate(-w*.5,-h*.5);bolt(g,w,h,t,u,hit,n);g.restore();
  }

  // Radial fibres at the scale of a whole shot. At the second visit the
  // organic pupil resolves into the aperture of the monitoring camera.
  function witness(g,W,H,t,u,hit,n){
    const machine=n%2,wide=W>H*1.15,S=min(W,H),cy=H*(wide?.50:.376),cx=W*(wide?.71:.5);
    const r=S*(wide?.308:.344),base=machine?"#050917":"#4d0e24";
    rect(g,pool(g,cx,cy,r*2.7,machine?"#1a6f81":"#fb6a37",base,"#0f0813"),0,0,W,H);
    const blink=1-.986*Math.exp(-(((u-.26)*23)**2));
    g.save();g.translate(cx,cy);g.scale(r,r);
    if(machine) {
      for(let i=0;i<54;i++){
        g.rotate(TAU/54);
        rect(g,"#72918f",-.008,1.22,.016,i%3?.068:.13);
      }
      for(let i=0;i<8;i++){
        disc(g,0,0,1.21-.036*i, i%2?"#111323":"#658c98");
      }
      g.beginPath();g.arc(0,0,1,0,TAU);g.clip();
    }else{
      const lid=(v,c)=>{
        g.beginPath();g.moveTo(-1.88,.039);
        g.bezierCurveTo(-.71,-1.34*v,.62,-1.34*v,1.9,-.08);
        g.bezierCurveTo(.83,1.10*v,-.65,1.39*v,-1.88,.039);
        paint(g,c);
      };
      for(let j=3;j>=0;j--)lid(blink+.081*j,["#1b0c18","#ea6340","#810d1b","#340b19"][j]);
      lid(blink,pool(g,0,0,1.85,"#fffabc","#fff0c1","#e69978","#931126"));g.clip();
      for(let i=0;i<54;i++){
        let x=(i%2?-1:1)*1.5,y=rand(7+i)*2-1;
        g.beginPath();g.moveTo(x,y);
        for(let j=0;j<6;j++){x*=.89;y+=(rand(i*7+j)-.58)*.212;g.lineTo(x,y);}
        paint(g,null,"#ab251c62",.009);
      }
    }
    const x=machine?0:.46*Math.tanh(14*sin(3.43*u+1.83)),y=machine?0:.082*sin(t*3);
    g.translate(x,y);
    disc(g,0,0,1.002,"#0d0a1a");
    const iris=still("iris"+machine,298,298,(c)=>{
      c.translate(149,149);
      disc(c,0,0,144,pool(c,0,0,144,"#ffe7a4",machine?"#f95129":"#00efe1",machine?"#8b0d1e":"#2e6cb8","#060f20"));
      for(let j=0;j<575;j++){
        c.rotate(TAU/575);
        const a=rand(j)*40+43,b=144-rand(46+j)*25;
        wire(c,j%2?"#e0eab16e":"#080b2e88",rand(j+1)*2,0,a,rand(27+j)*7-3,a*.5+b*.5,0,b);
      }
    });
    g.drawImage(iris,-1,-1,2,2);
    if(machine)for(let i=0;i<7;i++){
      g.save();g.rotate(i*TAU/7+u*.88);
      poly(g,"#071523b2",-.54,-.84,.186,-.95,.49,-.766,.18,-.266,-.5,-.35);
      wire(g,"#b5efff",.008,-.53,-.35,.17,-.265,.49,-.766);g.restore();
    }
    disc(g,0,0,.37+.102*hit+.055*cos(t*3),"#04030b");
    g.rotate(-.16);
    rect(g,"#ffffedc7",-.49,-.47,.343,.22);rect(g,"#ffffed98",-.114,-.47,.155,.22);
    disc(g,.31,.33,.079,"#ffffffad");
    g.restore();
    if(machine){
      const x=wide?W*.69:W*.5,y=cy+1.49*r;
      label(g,"●   MEDICAL    /    01",x,y,S*.041,"#90fff5");
    }
    halo(g,cx+r*x-.23*r,cy-.43*r,r*.81,"#bfffff59");
  }
  // Packing foam expanding out of the air return. Static shaded facets on
  // a few reusable tiles keep the cost independent of the output density.
  function sealant(g,W,H,t,u,hit,n){
    const R=min(W,H),cold=n%2,steel=cold?"#53eadd":"#ff762a",dark=cold?"#081a25":"#260d1b";
    rect(g,dark,0,0,W,H);
    const r=R*.442;
    g.save();g.translate(W*.5,H*.5);
    disc(g,0,0,r*1.17,"#060613");disc(g,0,0,r*1.08,steel);disc(g,0,0,r*1.04,"#07070d");
    g.rotate((cold?1:-1)*t*2.35);
    for(let i=0;i<8;i++){
      g.rotate(TAU/8);
      g.beginPath();g.moveTo(0,0);g.lineTo(.18*r,-r);g.quadraticCurveTo(.8*r,-.92*r,.61*r,-.716*r);
      g.quadraticCurveTo(.016*r,-.15*r,.04*r,0);paint(g,side(g,0,r,dark,steel,"#2f1428"));
    }
    disc(g,0,0,r*.18,dark);g.restore();
    for(let i=0;i<20;i++)rect(g,"#110a136d",0,H*.5+r*(i/10-1),W,2);
    for(let k=0;k<88;k++){
      const side=k%4,s=rand(k+5),reach=(.16+.42*rand(k+13))*(.2+.67*smooth(u)+.095*hit);
      const depth=S=>S*(reach*.38-.11),x=side<2?s*W:side===2?depth(R):W-depth(R);
      const y=side>=2?s*H:side===0?depth(R):H-depth(R),size=R*(.074+.128*rand(k+83))*(.6+.55*smooth(u));
      const f=still("seal"+k%4+cold,80,80,(c)=>{
        const col=cold?["#faffed","#b3d9d3","#6c8291","#38415a","#181b36"]:["#fff6b8","#ffdbad","#f0926b","#922138","#3c1025"];
        const rim=Array.from({length:11},(_,i)=>{
          const a=i/11*TAU,d=39-rand(3*i+k%4)*6;
          return [40+d*sin(a),40+d*cos(a)];
        });
        poly(c,pool(c,24,17,62,...col),...rim.flat());
        for(let i=0;i<rim.length;i++){
          const a=rim[i],b=rim[(i+1)%rim.length];
          poly(c,i%3?"#fffae61a":"#30052c22",...a,...b,30,31);
        }
        for(let j=0;j<20;j++)disc(c,25+rand(j+1)*32,19+rand(j+2)*41,.3+rand(j)*1.6,"#51063738");
      });
      g.drawImage(f,x-size,y-size,size*2,size*2);
    }
  }

  // Winding down the transfer. Instants of bare type punctuate the rooms.
  function record(g,W,H,t,u,hit,n,count,way){
    const dark=n%2,ink=dark?"#ff381e":"#2b1321",paper=dark?"#0e0712":"#fff7dd";
    rect(g,paper,0,0,W,H);const S=min(W,H);
    for(let i=0;i<13;i++) {
      const x=rand(n*43+i)*W;
      rect(g,dark?"#ee311316":"#22091310",x,0,.7,H);
    }
    const a=H*(way==="bare"?.045:.21);
    for(const dir of [-1,1]){
      const x=W*(.5+.392*dir),y=H*(.5+.312*dir);
      wire(g,ink,1,x-.024*S,y,x+.024*S,y);wire(g,ink,1,x,y-.024*S,x,y+.024*S);
    }
    label(g,"T U L P A R    /    "+String(n+1).padStart(2,"0"),W*.5,a,S*.05,ink);
    label(g,dark?"AFTER THE CRASH":"BEFORE THE CRASH",W*.5,H-a,S*.05,ink);
    rect(g,ink,W*.39,H-a+S*.043,W*.22*u,S*.006);
  }
  // Primary voice, accent and the scene it is painted over. Prop copy
  // belongs to the sets. Anything actually sung stays in the second pass.
  const editions={
    viewport:["instrument","instrument",lounge],
    mayday:["gothic","dela",casualty],
    crossdeck:["gothic","anton",hall],
    manifest:["elite","vt",receipt],
    nightmare:["instrument","gothic",haunt],
    testimony:["garamond","instrument",monologue],
    absent:["gothic","slab",lanyard],
    kitchen:["gothic","jersey",kitchen],
    ration:["instrument","garamond",party],
    proximity:["vt","jersey",warning],
    deadbolt:["gothic","anton",gate],
    gargle:["dela","shrikhand",rinse],
    optic:["vt","instrument",witness],
    bulkhead:["gothic","dela",sealant],
    incident:["elite","elite",record],
    dropout:["instrument","instrument",blackout]
  };
  const reprise={
    viewport:["garamond","instrument"],crossdeck:["vt","gothic"],
    deadbolt:["anton","gothic"],absent:["jersey","anton"],
    optic:["vt","jersey"],gargle:["gothic","dela"],
    bulkhead:["vt","gothic"],ration:["garamond","instrument"]
  };
  const lower=new Set(["shrikhand","instrument","garamond","elite"]);
  const minor = /^(i|an?|was|you|to|of|my|as|is|it|or|the|and|like|that|if|me|this|on|in|your|for|her|his|do|will|at|by|be|we|so|but)$/i;
  const ACTS = globalThis.Moves?.ACTS || {};
  const splitter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const graphemes = (s) => splitter ? Array.from(splitter.segment(s), (q) => q.segment) : Array.from(s);
  // Scripts whose letters join up or stack are drawn a word at a time.
  const joined = (s) => kit.RTL?.test(s) || /[\u0900-\u109f\u1780-\u17ff]/.test(s);
  const lerp = (a, b, k) => a + (b - a) * k;
  const out = (v) => 1 - (1 - clamp(v)) ** 3;
  const spring = (v, f = 20, d = 8) => v < 0 ? 0 : sin(v * f) * exp(-v * d);
  const small = (w) => minor.test(says(w).replace(/[^\p{L}]/gu, ""));
  const lengthOf = (words) => words.map(says).join(" ").length;
  const slowly = (w) => kit.lag && (w.over || w.run);
  const lagged = (w, k) => min(kit.lag(w, k), max(0, (w.end - w.start) * 0.96));
  const focal = /^(headlock|eyes?|smile|lock|impact|cargo|start|watch|polle|hiding|step|afraid|better|believe|believing)\b/i;
  /** The word a shot is about. */
  function subjectOf(words) {
    const weigh = (w) => (focal.test(meant(w)) ? 6 : 0) + min(9, says(w).length) + (w.act ? 3 : 0) + min(1.5, w.end - w.start) * 4;
    return words.filter((w) => !small(w)).reduce((a, w) => !a || weigh(w) > weigh(a) ? w : a, null) || words.at(-1);
  }
  /** Where the word that `w` belongs to starts and ends, when it's sung in several parts. */
  function whole(words, w) {
    let a = words.indexOf(w), b = a + 1;
    while (a > 0 && words[a - 1].space === false) a--;
    while (b < words.length && words[b - 1].space === false) b++;
    return [a, b];
  }
  const titled = (words) => words.find((w) => /^(headlock|lock|sealed)\b/i.test(meant(w)));
  const facesOf = (kind, n) => (n % 2 && reprise[kind]) || editions[kind];

  let ruler;
  /** Rows that fill the box, with every letter's place. `reach` is how much taller than drawn a face may be pulled. */
  function fit(words, box, kind, n, { star, reach = 1.5, most = 6 } = {}) {
    if (!words.length) return [];
    ruler ??= board(1, 1).getContext("2d");
    const [regular, feature] = facesOf(kind, n);
    const [first, last] = words.includes(star) ? whole(words, star) : [-1, -1];
    const measured = words.map((w, index) => {
      const subject = index >= first && index < last, joins = index > 0 && words[index - 1].space === false, face = subject ? feature : regular;
      const font = '100px "' + face + '", "any100", sans-serif';
      ruler.font = font;
      let text = says(w);
      if (!lower.has(face)) text = text.toUpperCase();
      else if (!joins && (subject || index === 0)) text = text.replace(/^\p{Ll}/u, (s) => s.toUpperCase());
      const b = ruler.measureText(text), width = max(1, b.width);
      const glyphs = [];
      let head = "", from = 0;
      if (joined(text)) glyphs.push({ s: text, x: 0, w: width });
      else for (const s of graphemes(text)) { head += s; const to = ruler.measureText(head).width; glyphs.push({ s, x: from, w: to - from }); from = to; }
      return {
        w, text, font, face, subject, glyphs, width, up: max(52, b.actualBoundingBoxAscent || 0), down: max(4, b.actualBoundingBoxDescent || 0),
        gap: index && words[index - 1].space !== false ? 26 : 0, gain: subject && face !== regular ? 1.18 : 1,
        lasts: max(0.05, w.end - w.start),
      };
    });
    // A bounded set of word breaks, so a long line stays legible on a phone and a single word can take the whole field.
    const all = measured.length, gaps = measured.map((p, i) => p.gap && i).filter(Boolean);
    const cuts = gaps.filter((_, i) => i % max(1, Math.ceil(gaps.length / 10)) === 0);
    const cache = new Map(), pad = kind === "gargle" ? 13 : 10;
    function row(i, j) {
      const id = i * (all + 1) + j;
      if (cache.has(id)) return cache.get(id);
      const list = measured.slice(i, j), width = list.reduce((s, p, a) => s + p.width * p.gain + (a ? p.gap : 0), 0);
      const up = max(...list.map((p) => p.up * p.gain)), down = max(...list.map((p) => p.down * p.gain));
      const weight = list.every((p) => minor.test(p.text)) && all > list.length ? 0.74 : 1;
      const group = { list, width, height: up + down + pad * 2, up, target: box.w / (width + pad * 2), weight };
      cache.set(id, group); return group;
    }
    let best;
    for (let mask = 0; mask < 1 << cuts.length; mask++) {
      const limits = [0, ...cuts.filter((_, i) => mask & (1 << i)), all];
      if (limits.length > most + 1 && mask) continue;
      const rows = limits.slice(1).map((j, i) => row(limits[i], j)), least = min(...rows.map((r) => r.target));
      const widths = rows.map((r) => min(r.target, least * 2.8) * r.weight), total = rows.reduce((a, r, i) => a + widths[i] * r.height, 0);
      const factor = min(1, box.h / total), aspect = min(reach, box.h / (total * factor));
      const area = rows.reduce((a, r, i) => a + r.width * r.height * (widths[i] * factor) ** 2 * aspect, 0);
      const score = (0.25 + area / (box.w * box.h)) * (least * factor) ** 0.39 / (1 + 0.12 * (aspect - 1));
      if (!best || score > best.score) best = { score, factor, total, aspect, widths, rows };
    }
    const tall = best.total * best.factor * best.aspect;
    let y = box.sits ? box.h / 2 - tall : -tall / 2;
    best.rows.forEach((r, i) => {
      const sx = best.widths[i] * best.factor, sy = sx * best.aspect;
      let x = -r.width * sx / 2;
      for (const [j, p] of r.list.entries()) {
        x += (j ? p.gap : 0) * sx;
        p.x = x + p.width * 0.5 * sx * p.gain; p.y = y + (pad + r.up) * sy;
        p.sx = sx * p.gain; p.sy = sy * p.gain; p.row = i; p.wide = r.width * sx;
        x += p.width * p.sx;
      }
      y += sy * r.height;
    });
    return measured;
  }

  /** Letters around a curve: over the top of a dial, underneath it, or along a smile. */
  function curve(words, arcs, kind, n, star, { x, y, r, size, fan = 0.43, tall = 1.45 }) {
    ruler ??= board(1, 1).getContext("2d");
    const face = facesOf(kind, n)[0], font = `100px "${face}", "any100", sans-serif`, pieces = [];
    ruler.font = font;
    const show = (w) => lower.has(face) ? says(w) : says(w).toUpperCase(), gap = (w) => w.space === false ? 4 : 42;
    const long = (ws) => ws.reduce((a, w) => a + graphemes(show(w)).reduce((b, c) => b + ruler.measureText(c).width + 4, 0) + gap(w), 0);
    let k = size;
    for (const a of arcs) k = min(k, (TAU * fan * r) / long(a.words));
    arcs.forEach((arc, row) => {
      const dir = arc.under ? -1 : 1, R = r + ((arc.out || 0) * 106 + (arc.under ? 72 : 0)) * k * tall;
      let a = (arc.under ? PI / 2 : -PI / 2) - dir * long(arc.words) * k / R / 2;
      for (const w of arc.words) {
        graphemes(show(w)).forEach((s, i) => {
          const wide = ruler.measureText(s).width + 4, turn = a + dir * wide * k / R / 2; a += dir * wide * k / R;
          pieces.push({ w, text: s, nth: i, font, face, subject: w === star, glyphs: [{ s, x: 0, w: wide - 4 }], width: wide - 4, up: 78, down: 8, gain: 1, row, rot: turn + dir * PI / 2,
            x: x + cos(turn) * R, y: y + sin(turn) * R, sx: k, sy: k * tall, wide: r, lasts: max(0.05, w.end - w.start) });
        });
        a += dir * gap(w) * k / R;
      }
    });
    return pieces;
  }

  // How a letter arrives, `v` seconds after its cue: [across, down, turn, width, height] in hundredths of its size.
  // Each room has its own way: up from the water, down the corridor, dropped from the dispenser, blown up like foam.
  const ENTER = {
    viewport: (v) => { const p = out(v / 0.32); return [0, lerp(30, 0, p), 0, 1, lerp(0.42, 1, p) + 0.06 * spring(v - 0.2, 14, 6)]; },
    crossdeck: (v) => { const p = out(v / 0.15), s = lerp(0.3, 1, p) + 0.07 * spring(v - 0.1, 24, 9); return [0, lerp(-28, 0, p), 0, s, s]; },
    manifest: (v, i) => { const p = clamp(v / 0.045); return [0, lerp(-9, 0, p) + 3 * spring(v - 0.04, 50, 18), 0.035 * (rand(i + 3) - 0.5) * p, 1, 1]; },
    nightmare: (v, i) => { const p = out(v / 0.17); return [0, 16 * spring(v, 21, 6), 0.3 * (1 - p) * (i % 2 ? 1 : -1), lerp(1.7, 1, p), lerp(1.7, 1, p)]; },
    testimony: (v) => { const p = out(v / 0.4); return [lerp(24, 0, p), 0, 0, lerp(1.35, 1, p), lerp(0.75, 1, p)]; },
    absent: (v, i) => { const p = out(v / 0.12); return [0, lerp(-26, 0, p), 0.24 * spring(v, 17, 4.5) * (i % 2 ? 1 : -1), 1, 1]; },
    kitchen: (v, i) => { const p = clamp(v / 0.13); return [0, lerp(-95, 0, p * p) - 12 * abs(spring(v - 0.13, 15, 8)), 0.2 * (1 - p) * (i % 2 ? 1 : -1), 1, 1 - 0.24 * spring(v - 0.13, 24, 12)]; },
    ration: (v) => { const p = out(v / 0.3); return [0, lerp(20, 0, p), 0.02 * spring(v, 9, 3), 1, lerp(0.7, 1, p)]; },
    proximity: (v) => { const p = Math.floor(clamp(v / 0.13) * 4) / 4; return [lerp(-26, 0, p), 0, 0, lerp(1.8, 1, p), lerp(0.25, 1, p)]; },
    deadbolt: (v) => { const p = clamp(v / 0.07); return [0, 0, 0, lerp(1.25, 1, p) + 0.05 * spring(v - 0.05, 40, 13), lerp(0.4, 1, p) - 0.17 * spring(v - 0.05, 40, 11)]; },
    gargle: (v) => { const p = out(v / 0.1), s = lerp(0.35, 1, p) + 0.24 * spring(v - 0.06, 22, 8); return [0, 0, 0, s, s]; },
    optic: (v) => { const p = out(v / 0.22); return [0, 0, 0, lerp(0.15, 1, p), 1 + 0.09 * spring(v, 20, 8)]; },
    bulkhead: (v, i) => { const p = out(v / 0.3), s = lerp(0.2, 1, p) + 0.12 * spring(v - 0.16, 16, 6); return [0, 0, 0.09 * spring(v, 11, 4) * (i % 2 ? 1 : -1), s, s]; },
    incident: (v) => [0, 5 * spring(v, 60, 24), 0, 1, 1],
    mayday: (v, i) => { const p = Math.floor(clamp(v / 0.16) * 5) / 5; return [lerp(i % 2 ? 60 : -60, 0, p), 0, 0, 1, 1]; },
  };
  ENTER.dropout = ENTER.viewport;
  // And how it lives afterwards. Small enough to read through, never quite still.
  const alive = {
    viewport: (i, t) => [2 * sin(t * 1.7 + i * 0.5), 2.4 * sin(t * 2.2 + i * 0.7), 0, 1, 1],
    crossdeck: () => [0, 0, 0, 1, 1],
    manifest: () => [0, 0, 0, 1, 1],
    nightmare: (i, t) => [2.4 * sin(t * 9 + i * 2), 2.4 * cos(t * 8 + i * 3), 0.035 * sin(t * 5 + i * 1.7), 1, 1],
    testimony: (i, t) => [1.4 * sin(t * 1.3 + i * 0.3), 0, 0, 1, 1],
    absent: (i, t) => [0, 1.4 * sin(t * 4 + i), 0.026 * sin(t * 3.4 + i * 0.6), 1, 1],
    kitchen: () => [0, 0, 0, 1, 1],
    ration: (i, t) => [0, 1.8 * sin(t * 2.4 + i * 0.8), 0, 1, 1 + 0.022 * sin(t * 11 + i * 1.9)],
    proximity: () => [0, 0, 0, 1, 1],
    deadbolt: () => [0, 0, 0, 1, 1],
    gargle: (i, t) => { const s = 1 + 0.03 * sin(t * 5 + i * 0.9); return [0, 2.6 * sin(t * 4.2 + i * 0.7), 0.02 * sin(t * 3 + i), s, s]; },
    optic: (i, t) => [0, 0, 0, 1 + 0.02 * sin(t * 2 + i * 0.4), 1],
    bulkhead: (i, t) => { const s = 1 + 0.035 * sin(t * 2.1 + i * 1.3); return [0, 1.5 * sin(t * 1.6 + i), 0, s, s]; },
    incident: () => [0, 0, 0, 1, 1],
    mayday: (i, t) => [fract(t * 0.9 + i * 0.011) < 0.06 ? 7 : 0, 0, 0, 1, 1],
  };
  alive.dropout = alive.viewport;

  /** What the letters are made of. `pass` puts every letter down once. */
  function coat(g, pass, p, t, kind, n, on, kick) {
    const h = p.up + p.down, odd = n % 2, hop = kick * 0.9;
    const fill = (c, a = 0, b = 0) => { g.fillStyle = c; pass((s, x) => g.fillText(s, x + a, b)); };
    const line = (c, w, b = 0) => { g.lineWidth = w; g.strokeStyle = c; pass((s, x) => g.strokeText(s, x, b)); };
    switch (kind) {
      case "viewport": case "dropout": case "ration":
        line("#1e0412d0", 7); fill("#1e0918", 1, 3); fill(on ? "#fffcef" : kind === "viewport" && n % 3 === 1 ? "#c5edff" : kind === "ration" && p.subject ? "#ffc861" : ivory); break;
      case "testimony": line("#090611", 14); fill("#090611", 0, 6); fill(odd ? "#fff0c8" : on ? "#ff6345" : "#fff7e9"); break;
      case "gargle": {
        const edge = odd ? "#4c0015" : "#103062";
        line(edge, 13); fill(edge, 1, 8); line("#fffffa", 5);
        fill(shade(g, -p.up, h, "#ffffed", "#fff7c0", on ? "#ffbb16" : odd ? "#ff6655" : "#60f5ff")); break;
      }
      case "manifest": fill(p.subject ? (odd ? "#04304a" : "#c11d1d") : odd ? "#081b2a" : "#310f18"); break;
      case "incident": fill(odd ? "#ff381e" : p.subject ? "#c71f16" : "#260c16"); break;
      case "absent": line("#1b0a15", 9); fill(burnt, 0, 6); fill(on ? "#ffdf4a" : p.subject ? "#ffb52e" : ivory); break;
      case "deadbolt":
        line("#080513", 7); fill("#100817", 1.3, 5);
        fill(shade(g, -p.up, h, "#ffffe8", "#fff6d0", ["#ffac34", "#ff673d", "#9effff"][n % 3])); break;
      case "proximity": case "optic":
        line("#050b18", 8); fill("#070e1b", -1, 4); fill(odd ? hot : "#009ca4", 3 * hop + 1.9, -1);
        fill(on ? (odd ? ivory : "#9bfff2") : "#fbf5dc"); break;
      default: {
        const edge = kind === "bulkhead" ? "#da1c14" : odd ? "#ff1907" : "#bb2e0d";
        line("#0f0714", 9); fill(edge, 2.5, 4); fill(on ? "#ffe48a" : "#fff7ef");
      }
    }
  }
  function letter(g, p, t, kind, n, { ripple, chop } = {}) {
    const age = t - p.w.start;
    if (age < 0) return;
    const count = p.glyphs.length, slow = slowly(p.w), step = min(0.026, 0.34 * p.lasts / count);
    const act = ACTS[p.w.act], room = clamp(1.15 - p.width * p.sx / max(1, p.wide) * 0.95, 0.15, 1);
    // A note that's held pulls its word taller for as long as it lasts.
    const long = p.lasts > 0.45 ? smooth((age - 0.12) / (p.lasts * 0.9)) * (age < p.lasts ? 1 : exp((p.lasts - age) * 5)) : 0;
    const poses = [];
    for (let i = 0; i < count; i++) {
      const c = p.glyphs[i], k = (p.nth || 0) + i, v = age - (slow ? lagged(p.w, k) : step * k);
      if (v < 0) continue;
      const m = ENTER[kind](v, k), l = alive[kind](k + p.row * 3, t), pose = [c, m[0] + l[0], m[1] + l[1], m[2] + l[2], m[3] * l[3], m[4] * l[4] * (1 + 0.075 * long)];
      if (act) {
        const a = act(v, k, count, p.lasts, (k * 0.37) % 1, (c.x + c.w / 2 - p.width / 2) / 100);
        pose[1] += a[0] * 60 * room; pose[2] += a[1] * 46 * room; pose[3] += a[2] * 0.6 * room; pose[4] *= lerp(1, a[3], 0.7 * room); pose[5] *= lerp(1, a[4], 0.7 * room);
      }
      if (ripple) { pose[1] += 5 * sin(t * 4 + k * 1.1 + p.row); pose[5] *= 1 + 0.16 * sin(t * 3 + k); }
      poses.push(pose);
    }
    if (!poses.length) return;
    g.save();
    g.translate(p.x, p.y); if (p.rot) g.rotate(p.rot); g.scale(p.sx, p.sy);
    g.font = p.font; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    const pass = (put) => {
      for (const [c, dx, dy, r, kx, ky] of poses) {
        g.save(); g.translate(c.x + c.w / 2 - p.width / 2 + dx, dy);
        if (r) { g.translate(0, -36); g.rotate(r); g.translate(0, 36); }
        g.scale(kx, ky); put(c.s, -c.w / 2); g.restore();
      }
    };
    const paintAll = () => coat(g, pass, p, t, kind, n, t < p.w.end, exp(-9 * age));
    if (chop && t >= chop) {
      // The axe has been through here: the halves slide apart and stay apart.
      const k = out((t - chop) / 0.16) * (7 + 1.2 * sin(t * 3)), x = p.width, mid = -p.up * 0.45;
      for (const d of [-1, 1]) {
        g.save(); g.translate(d * k * 1.1, d * k * 0.35);
        g.beginPath();
        if (d < 0) { g.moveTo(-x * 2, -900); g.lineTo(x * 2, -900); g.lineTo(x * 2, mid - x * 0.24); g.lineTo(-x * 2, mid + x * 0.24); }
        else { g.moveTo(-x * 2, 900); g.lineTo(x * 2, 900); g.lineTo(x * 2, mid - x * 0.24); g.lineTo(-x * 2, mid + x * 0.24); }
        g.closePath(); g.clip(); paintAll(); g.restore();
      }
    } else paintAll();
    g.restore();
  }

  // Paint props on a small monitor, then letter at the full resolution
  // requested by the app. A single scratch surface handles all the shots.
  let monitor;
  function television(g,W,H,t,u,hit,n,count,kind,{look,door,veil}={}){
    const size=min(1,768/max(W,H),424/min(W,H));
    const w=max(1,Math.round(W*size)),h=max(1,Math.round(H*size));
    if(!monitor || monitor.width!==w || monitor.height!==h)monitor=board(w,h);
    const m=monitor.getContext("2d");
    m.save();m.clearRect(0,0,w,h);m.lineJoin="round";
    look?.(m,w,h,t);
    editions[kind][2](m,w,h,t,u,hit,n,count,door);m.restore();
    if(veil)rect(m,veil,0,0,w,h);
    // The persistent defect is in the display itself. The sunset and the
    // crack move behind it. The last shot collapses onto the same address.
    const film=still("grain",192,192,(c,x,y)=>{
      const pic=c.createImageData(x,y),d=pic.data;
      for(let j=0;j<x*y;j++){
        d[4*j]=d[4*j+1]=d[4*j+2]=rand(8+j)>.54?255:0;
        d[4*j+3]=rand(92+j)*36;
      }
      c.putImageData(pic,0,0);
    });
    m.save();
    const grain=m.createPattern(film,"repeat");
    m.translate(-Math.floor(fract(t*1.67)*192),-Math.floor(fract(t*3.1)*192));
    m.globalAlpha=kind==="dropout"?.69*(1-u):.84;
    if(grain)rect(m,grain,0,0,w+192,h+192);
    m.restore();
    rect(m,pool(m,w*.5,h*.47,Math.hypot(w,h)*.54,"#0e051300","#0b040900","#09030a77"),0,0,w,h);
    if(kind!=="dropout"){
      const strip=still("strip",12,3,(c)=>rect(c,"#1405151c",0,0,12,1));
      const bands=m.createPattern(strip,"repeat");if(bands)rect(m,bands,0,0,w,h);
      const py=fract(t*.234)*1.24*h;
      rect(m,shade(m,py-h*.21,h*.21,"#fff4d900","#fff4d90a","#fff4d901"),0,py-h*.21,w,h*.21);
      rect(m,"#030106",Math.floor(w*.822),Math.floor(h*.167),3,3);
    }
    g.save();g.imageSmoothingEnabled=false;
    g.drawImage(monitor,0,0,W,H);
    // Small tracking slips use absolute time so a seek always lands on
    // the same scanline. No white flash between cuts.
    if(kind!=="dropout" && (u<.033 || (n>0&&fract(t*.813)<.074))){
      for(let i=0;i<4;i++){
        const y=Math.floor(h*rand(i+Math.floor(t*13)));
        const high=min(h-y,2+i*4),d=(rand(i+3)-.5)*.11;
        g.drawImage(monitor,0,y,w,high,W*d,H*y/h,W,H*high/h);
      }
    }
    g.restore();
  }
  // How each room can be played. A view is where the camera looks, as shares of the picture, how close it is and how far it leans,
  // first as the shot opens and then as it ends. `snap` is how much closer it jumps on the word that matters. Only the picture moves:
  // the dead pixel belongs to the screen, so it stays where it is whatever the camera does.
  const takes = {
    viewport: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.46, 1.12, 0]] },
      { lay: "horizon", view: [[0.5, 0.57, 1.3, 0], [0.5, 0.57, 1.62, 0]] },
      { lay: "floor", view: [[0.5, 0.4, 1.25, 0], [0.5, 0.62, 1.4, 0]] },
      { lay: "hero", view: [[0.52, 0.5, 2.6, 0.05], [0.52, 0.53, 2, 0]], veil: "#1a051655" },
    ],
    crossdeck: [
      { lay: "tunnel", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.55, 0.05]] },
      { lay: "hall", view: [[0.5, 0.5, 1, 0.03], [0.5, 0.5, 1.3, -0.03]] },
      { lay: "hero", view: [[0.5, 0.5, 1.7, -0.22], [0.5, 0.5, 1.25, 0]], veil: "#0c060f66" },
      { lay: "steps", view: [[0.42, 0.5, 1.35, 0.14], [0.58, 0.5, 1.35, -0.06]] },
    ],
    manifest: [
      { lay: "home", ride: 1, view: [[0.5, 0.5, 1, 0], [0.5, 0.49, 1.07, 0.02]] },
      { lay: "spine", view: [[0.5, 0.5, 1, -1.49], [0.5, 0.48, 1, -1.45]], wide: [[0.4, 0.5, 1.5, 0.08], [0.6, 0.5, 1.5, 0.08]] },
      { lay: "full", view: [[0.42, 0.44, 1.7, 0.08], [0.56, 0.5, 1.5, 0.08]] },
      { lay: "reel", view: [[0.5, 0.42, 1.5, 0.083], [0.5, 0.56, 1.5, 0.083]] },
    ],
    absent: [
      { lay: "home", view: [[0.5, 0.4, 1, 0], [0.5, 0.38, 1.1, 0]] },
      { lay: "split", view: [[0.5, 0.36, 1.12, 0.04], [0.5, 0.36, 1.28, -0.03]], wide: [[0.6, 0.5, 1.3, 0], [0.68, 0.5, 1.5, 0]] },
      { lay: "hero", view: [[0.5, 0.42, 1.9, -0.12], [0.5, 0.36, 1.5, 0.04]], wide: [[0.68, 0.5, 1.9, -0.1], [0.66, 0.5, 1.5, 0]], veil: "#2a071455" },
      { lay: "steps", view: [[0.5, 0.2, 1.4, 0.06], [0.5, 0.46, 1.2, 0]] },
    ],
    kitchen: [
      { lay: "home", view: [[0.5, 0.56, 1, 0], [0.5, 0.6, 1.1, 0]] },
      { lay: "steps", view: [[0.5, 0.7, 1.5, 0], [0.5, 0.56, 1.2, 0]], wide: [[0.66, 0.5, 1.5, 0], [0.6, 0.5, 1.2, 0]] },
      { lay: "hero", view: [[0.5, 0.68, 1.6, -0.1], [0.5, 0.66, 1.85, 0]], wide: [[0.7, 0.5, 1.6, -0.1], [0.72, 0.5, 1.9, 0]], veil: "#0a061666" },
      { lay: "floor", view: [[0.5, 0.5, 1, 0], [0.5, 0.44, 1.14, 0]] },
    ],
    ration: [
      { lay: "candles", view: [[0.5, 0.45, 1.2, 0], [0.5, 0.42, 1.36, 0]], wide: [[0.5, 0.5, 1, 0], [0.54, 0.5, 1.12, 0]] },
      { lay: "home", view: [[0.5, 0.56, 1, 0], [0.5, 0.6, 1.14, 0]] },
      { lay: "hero", view: [[0.5, 0.46, 2.4, 0], [0.5, 0.54, 1.7, 0]], wide: [[0.72, 0.4, 2.2, 0], [0.7, 0.5, 1.7, 0]], veil: "#12071c77" },
      { lay: "split", view: [[0.5, 0.62, 1, 0.03], [0.5, 0.62, 1.16, -0.02]] },
    ],
    proximity: [
      { lay: "home", view: [[0.5, 0.56, 1, 0], [0.5, 0.6, 1.1, 0]] },
      { lay: "ring", view: [[0.5, 0.622, 1.33, 0], [0.5, 0.622, 1.33, 0.05]], wide: [[0.714, 0.496, 1.76, 0], [0.714, 0.496, 1.76, 0.05]] },
      { lay: "steps", view: [[0.3, 0.52, 1.8, 0.1], [0.62, 0.66, 1.8, -0.05]] },
      { lay: "cards", view: [[0.5, 0.62, 1.4, 0], [0.5, 0.62, 2.2, 0.12]], wide: [[0.7, 0.5, 1.4, 0], [0.7, 0.5, 2.2, 0.1]], veil: "#03101fa0" },
    ],
    deadbolt: [{ lay: "vise", door: "jaws" }, { lay: "vise", door: "side" }, { lay: "vise", door: "slant" }].map((x) => ({ ...x, snap: 0.09, view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.06, 0]] })),
    gargle: [
      { lay: "smile", view: [[0.5, 0.66, 1, -0.04], [0.5, 0.68, 1.1, 0.03]], wide: [[0.62, 0.5, 1.1, 0], [0.6, 0.5, 1.25, 0.03]] },
      { lay: "home", view: [[0.5, 0.6, 1, 0], [0.5, 0.62, 1.14, 0]] },
      { lay: "cards", view: [[0.5, 0.74, 1.7, 0.16], [0.5, 0.7, 1.4, -0.05]], wide: [[0.7, 0.5, 1.8, 0.1], [0.7, 0.5, 1.4, 0]] },
      { lay: "hero", view: [[0.5, 0.3, 1.4, 0], [0.5, 0.64, 1.3, 0]] },
    ],
    optic: [
      { lay: "home", view: [[0.5, 0.42, 1, 0], [0.5, 0.4, 1.16, 0]] },
      { lay: "pupil", follow: 1, view: [[0.5, 0.376, 2.5, 0], [0.5, 0.376, 3.3, 0]], wide: [[0.71, 0.5, 2.5, 0], [0.71, 0.5, 3.3, 0]] },
      { lay: "split", view: [[0.5, 0.376, 1.33, 0], [0.5, 0.376, 1.5, 0]], wide: [[0.7, 0.5, 1.5, 0], [0.66, 0.5, 1.3, 0]] },
      { lay: "hero", view: [[0.5, 0.376, 1.5, 0.1], [0.5, 0.376, 1.9, 0]], wide: [[0.71, 0.5, 1.6, 0.1], [0.71, 0.5, 2, 0]], veil: "#12041077" },
    ],
    bulkhead: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.12, 0]] },
      { lay: "tunnel", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.5, 0.3]] },
      { lay: "full", view: [[0.5, 0.5, 1.7, 0.2], [0.5, 0.5, 1.15, 0]], veil: "#12051066" },
      { lay: "hang", view: [[0.5, 0.42, 1.35, 0], [0.5, 0.56, 1.35, 0]], veil: "#12051044" },
    ],
    incident: [
      { lay: "full", snap: 0, view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]] },
      { lay: "spine", snap: 0, view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]] },
      { lay: "reel", snap: 0, view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]] },
      { lay: "hero", snap: 0, view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]] },
    ],
    nightmare: [
      { lay: "home", view: [[0.5, 0.42, 1, 0.04], [0.5, 0.4, 1.12, -0.05]] },
      { lay: "hero", view: [[0.5, 0.4, 1.5, 0.16], [0.5, 0.34, 1.9, -0.05]], wide: [[0.7, 0.5, 1.4, 0.1], [0.72, 0.46, 1.8, 0]], veil: "#1a020833" },
      { lay: "split", view: [[0.5, 0.4, 1.1, -0.05], [0.5, 0.41, 1.3, 0.06]] },
    ],
    testimony: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.48, 1.08, 0]] },
      { lay: "steps", view: [[0.5, 0.4, 1.5, 0], [0.5, 0.36, 1.3, 0]], wide: [[0.62, 0.4, 1.3, 0], [0.6, 0.42, 1.15, 0]] },
    ],
    mayday: [
      { lay: "tape", view: [[0.5, 0.5, 1, 0.05], [0.5, 0.5, 1.14, -0.05]] },
      { lay: "split", view: [[0.5, 0.56, 1, 0], [0.5, 0.62, 1.14, 0]] },
      { lay: "hero", view: [[0.5, 0.5, 1.5, 0.2], [0.5, 0.5, 1.2, 0]], veil: "#0a010a77" },
    ],
    dropout: [{ lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]] }],
  };
  // Shots without words get the same rooms from other seats.
  const subject = { absent: [0.5, 0.36], proximity: [0.5, 0.62], ration: [0.5, 0.6], optic: [0.5, 0.38], gargle: [0.5, 0.68], kitchen: [0.5, 0.68], nightmare: [0.5, 0.4], testimony: [0.5, 0.36] };
  const drifts = [[0, 0, 1, 0, 0, -0.02, 1.2, 0.02], [-0.05, 0, 1.5, -0.07, 0, 0, 1.08, 0], [-0.14, 0, 1.4, 0.02, 0.12, 0, 1.3, 0], [0, -0.06, 1.25, 0.05, 0, 0.05, 1.45, -0.02]];
  function drift(kind, i, wide) {
    const [x, y] = subject[kind] ? wide ? [0.71, 0.5] : subject[kind] : [0.5, 0.5], [a, b, c, d, e, f, z, r] = drifts[i % drifts.length];
    return [[x + a, y + b, c, d], [x + e, y + f, z, r]];
  }
  const suits = {
    tunnel: (n, c, d) => n > 1 && n < 10 && d / n > 0.2, cards: (n, c, d) => n > 1 && d / n > 0.17, pupil: (n, c, d) => n > 1 && d / n > 0.17,
    hero: (n, c) => n > 1 && n < 9 && c < 42, split: (n, c) => n > 1 && c < 48, steps: (n, c) => n > 2 && c < 46, floor: (n) => n > 2, hall: (n) => n > 2,
    ring: (n, c, d) => n > 1 && c > 8 && c < 40 && d > 0.7, smile: (n, c) => n > 1 && c > 6 && c < 36, candles: (n, c) => c < 36, hang: (n, c) => n > 1 && c < 40,
    reel: (n, c) => c > 17, spine: (n, c) => c < 42, full: (n, c) => c > 8, tape: (n) => n > 1,
  };
  const sizeUp = (words) => [words.length, lengthOf(words), max(...words.map((w) => w.end)) - words[0].start];
  const crossing = (words) => words.some((w, i) => i && w.start < words[i - 1].start);
  /** The next way to play a room that suits these words, and isn't laid out like either of the two shots before. */
  function casting(scene, words, from, recent) {
    const list = takes[scene], fits = (i) => !suits[list[i].lay] || suits[list[i].lay](...sizeUp(words));
    const order = list.map((_, i) => (from + i) % list.length), good = order.filter(fits);
    // The title gets the whole screen wherever it's sung.
    const big = titled(words) && scene !== "deadbolt" ? good.find((i) => list[i].lay === "hero") : undefined;
    if (big !== undefined) return big;
    return good.find((i) => !recent.includes(list[i].lay)) ?? good.find((i) => list[i].lay !== recent[0]) ?? good[0] ?? order[0];
  }

  function scene({ W, H }, words, { shot: s, until, title }) {
    const kind = s.scene, n = s.visit || 0, wide = W > 1.15 * H, S = min(W, H);
    const start = s.from || 0, end = until ?? s.until ?? start + 3, span = max(0.001, end - start);
    const copy = s.billing ? [{ text: title || "Headlock", start: start + 0.35, end }] : words, empty = !copy.length;
    const take = empty ? { lay: "home", view: kind === "dropout" ? takes.dropout[0].view : drift(kind, s.seat ?? n, wide) } : takes[kind][(s.take || 0) % takes[kind].length];
    const lock = titled(words), star = empty ? null : lock || subjectOf(copy), cue = star ? max(start, star.start) : null;
    const door = kind === "deadbolt" && lock;
    // Two voices at once can't be shown a card or a row at a time.
    const lay = kind === "deadbolt" ? (door ? "vise" : "home") : crossing(copy) && /tunnel|cards|pupil|reel/.test(take.lay) ? "full" : take.lay;

    // The blow in the picture lands on the word that matters: the jaws meet, the eye shuts, the axe goes in, the mascot lunges.
    const blow = { deadbolt: 0.47, optic: 0.26, kitchen: 0.29, nightmare: 0.3, bulkhead: 0.36 }[kind];
    function progress(t) {
      const late = cue != null && blow && (door || cue - start > 0.25) && cue < end - 0.1;
      if (!late) return clamp((t - start) / span);
      if (t < cue) {
        const x = clamp((t - start) / max(0.001, cue - start));
        if (!door) return blow * x;
        // The jaws creep, and then they don't.
        const v = 0.3 * x + 0.7 * clamp(1 - (cue - t) / min(0.24, max(0.05, cue - start))) ** 3;
        return blow * (0.5 - sin(Math.asin(1 - 2 * v) / 3));
      }
      const x = clamp((t - cue) / max(0.001, end - cue)), left = 1 - blow;
      return blow + left * (kind === "bulkhead" || kind === "nightmare" ? 0.6 * out((t - cue) / 0.25) + 0.4 * x : x);
    }
    const box = (x, y, w, h, turn = 0) => ({ x: x * W, y: y * H, w: w * W, h: h * H, turn });
    function placement() {
      switch (kind) {
        case "viewport": return box(0.5, wide ? 0.32 : 0.27, 0.84, wide ? 0.34 : 0.3);
        case "mayday": return box(0.5, n % 2 ? 0.305 : 0.436, 0.84, 0.36);
        case "crossdeck": return box(0.5, 0.485, 0.88, 0.56);
        case "manifest": return box(0.5, 0.465, 0.84, 0.27, -0.083);
        case "testimony": return wide ? box(0.245, 0.52, 0.42, 0.5) : box(0.5, 0.815, 0.89, 0.28);
        case "nightmare": case "absent": return wide ? box(0.245, 0.5, 0.42, 0.72, -0.05) : box(0.5, 0.8, 0.88, 0.3, -0.051);
        case "kitchen": case "ration": return wide ? box(0.24, 0.5, 0.42, 0.7) : box(0.5, 0.235, 0.88, 0.34);
        case "proximity": return wide ? box(0.225, 0.48, 0.38, 0.7) : box(0.5, 0.205, 0.86, 0.29);
        case "deadbolt": return box(0.5, 0.5, 0.884, 0.304);
        case "gargle": return wide ? box(0.239, 0.5, 0.42, 0.7, -0.09) : box(0.503, 0.215, 0.88, 0.33, -0.091);
        case "optic": return wide ? box(0.224, 0.493, 0.39, 0.66) : box(0.5, 0.8, 0.88, 0.29);
        case "bulkhead": return box(0.5, 0.5, 0.8, 0.4, -0.036);
        default: return box(0.5, 0.492, 0.84, 0.4);
      }
    }
    const count = empty ? 0 : lengthOf(copy), lean = (s.take || 0) % 2 ? 1 : -1, groups = [];
    function put(ws, b, more = {}) {
      if (!ws.length) return;
      // Turned, the words run up the box.
      if (more.turned) b = { ...b, w: b.h, h: b.w, turn: b.turn - PI / 2 };
      const o = { words: ws, box: b, first: min(...ws.map((w) => w.start)), ...more };
      const own = ws.includes(star) ? star : more.lead ? subjectOf(ws) : null;
      o.pieces ||= fit(ws, b, kind, n, { star: own, reach: more.reach, most: more.most });
      groups.push(o);
    }
    /** Rows of about the same length, small words with the next one. */
    function rows(k) {
      const list = [[]], goal = count / k;
      copy.forEach((w, i) => {
        const row = list.at(-1), so = lengthOf(row);
        if (row.length && list.length < k && so + says(w).length / 2 > goal && !small(row.at(-1)) && copy[i - 1].space !== false) list.push([w]); else row.push(w);
      });
      return list;
    }
    /** As few words at a time as can be read. */
    function phrases(least) {
      const list = [];
      for (const w of copy) { const c = list.at(-1); if (c && (w !== lock || c.at(-1).space === false) && (w.start - c[0].start < least || c.at(-1).space === false || (small(c.at(-1)) && lengthOf(c) < 8))) c.push(w); else list.push([w]); }
      if (list.length > 1 && end - list.at(-1)[0].start < least * 0.8) list.at(-2).push(...list.pop());
      return list;
    }
    const oneByOne = (b, more) => { const c = phrases(0.36); c.forEach((ws, i) => put(ws, typeof b === "function" ? b(i) : b, { lead: 1, reach: 2.6, most: 3, from: ws[0].start, until: (c[i + 1]?.[0].start ?? Infinity) + (more?.passing || 0), next: c[i + 1]?.[0].start ?? Infinity, ...more })); };
    if (!empty) {
      const [a0, a1] = whole(copy, star), before = copy.slice(0, a0), main = copy.slice(a0, a1), after = copy.slice(a1);
      if (lay === "vise") {
        // What comes before the title is in the way of the door. The title is what's left when it shuts.
        const side = take.door === "side", slant = take.door === "slant" ? slope(W, H) : 0;
        const shut = side ? box(0.5, 0.5, 0.37, 0.94) : slant ? { x: W / 2, y: H / 2, w: wide ? W * 0.76 : W * 0.88, h: (W * sin(-slant) + H * cos(slant)) * 0.33, turn: slant } : box(0.5, 0.5, 0.96, 0.37);
        const open = side ? box(0.5, 0.5, 0.86, wide ? 0.8 : 0.6) : slant ? { x: W / 2, y: H / 2, w: W * 0.94, h: H * (wide ? 0.66 : 0.6), turn: slant * 0.3 } : box(0.5, 0.5, 0.9, 0.62);
        put(before, open, { lead: 1, reach: 2.4, until: main[0].start, crush: side ? "x" : "y" });
        const turned = side && !wide, cut = after.length ? 0.64 : 1;
        if (turned) { put(main, { ...shut, h: shut.h * cut, y: shut.y + shut.h * (1 - cut) / 2 }, { reach: 3.4, turned }); put(after, { ...shut, h: shut.h * 0.32, y: shut.y - shut.h * 0.34 }, { reach: 2, turned }); }
        else { put(main, { ...shut, h: shut.h * cut, y: shut.y - shut.h * (1 - cut) / 2 }, { reach: 4.4 }); put(after, { ...shut, h: shut.h * 0.32, y: shut.y + shut.h * 0.34 }, { reach: 2 }); }
      } else if (lay === "horizon") put(copy, { ...box(0.5, wide ? 0.27 : 0.3, 0.88, wide ? 0.42 : 0.36), sits: 1 }, { reach: 2.1, mirror: 1 });
      else if (lay === "hero" && copy.length > main.length) {
        // The word that matters takes the screen, and the rest makes way.
        const a = before.length ? (wide ? 0.25 : 0.2) : 0.03, b = after.length ? (wide ? 0.25 : 0.19) : 0.03, turned = !wide && lengthOf(main) > 5;
        put(before, box(0.5, 0.03 + a / 2, 0.88, a - 0.05, 0.03 * lean), { reach: 1.9 });
        put(main, box(0.5, a + (1 - a - b) / 2 + 0.01, wide ? 0.88 : 0.84, 1 - a - b - 0.05, 0.03 * lean), { reach: 2.6, turned, swell: 1 });
        put(after, box(0.5, 0.975 - b / 2, 0.88, b - 0.05, 0.03 * lean), { reach: 1.9 });
      } else if (lay === "split") {
        const parts = rows(2);
        if (parts.length < 2) put(copy, placement(), { reach: 2 });
        else if (wide) { put(parts[0], box(0.17, 0.5, 0.3, 0.8, -0.04), { reach: 2 }); put(parts[1], box(0.83, 0.5, 0.3, 0.8, 0.04), { reach: 2 }); }
        else { put(parts[0], box(0.5, 0.15, 0.9, 0.23, -0.04), { reach: 2 }); put(parts[1], box(0.5, 0.855, 0.9, 0.23, -0.04), { reach: 2 }); }
      } else if (lay === "cards") oneByOne((i) => box(0.5, 0.5, 0.88, wide ? 0.76 : 0.54, i % 2 ? 0.06 : -0.07));
      else if (lay === "tunnel") oneByOne(box(0.5, 0.5, 0.82, wide ? 0.7 : 0.5), { passing: 0.15, depth: 1 });
      else if (lay === "pupil") oneByOne(box(0.5, 0.5, wide ? 0.72 * H / W : 0.7, wide ? 0.44 : 0.5 * W / H));
      else if (lay === "steps") {
        const parts = rows(min(copy.length, count > 26 && !wide ? 4 : 3)), k = parts.length;
        parts.forEach((r, i) => put(r, box(0.5 + (i % 2 ? 1 : -1) * lean * (wide ? 0.09 : 0.03), 0.07 + 0.86 * (i + 0.5) / k, wide ? 0.7 : 0.86, 0.86 / k * 0.84, (i % 2 ? 0.055 : -0.055) * lean), { reach: 2.2, most: 2 }));
      } else if (lay === "floor" || lay === "hall") {
        // On the water the nearer row is the bigger one. In the corridor there's a ceiling as well as a floor.
        const parts = rows(min(copy.length, wide ? 3 : 4)), k = parts.length, top = lay === "hall" ? 0.05 : wide ? 0.2 : 0.26;
        const q = parts.map((_, i) => lay === "hall" ? 1 + abs(i - (k - 1) / 2) * 0.9 : 1.36 ** i), sum = q.reduce((a, b) => a + b, 0), most = max(...q);
        let y = top;
        parts.forEach((r, i) => { const h = (0.96 - top) * q[i] / sum; put(r, box(0.5, y + h / 2, lerp(wide ? 0.42 : 0.5, 0.92, k < 2 ? 1 : (q[i] - 0.4) / (most - 0.4)), h * 0.86), { reach: 2.3, most: 2 }); y += h; });
      } else if (lay === "hang") {
        const parts = rows(wide ? min(4, copy.length) : count > 20 ? 3 : 2), k = parts.length;
        parts.forEach((r, i) => wide ? put(r, box(0.03 + 0.94 * (i + 0.5) / k, 0.5 + 0.03 * (i % 2 ? 1 : -1), 0.94 / k * 0.9, 0.84), { reach: 2.6 })
          : put(r, box(0.05 + 0.9 * (i + 0.5) / k, 0.5 + 0.015 * (i % 2 ? 1 : -1), 0.9 / k * 0.88, 0.9), { reach: 2.2, turned: 1, most: 1 }));
      } else if (lay === "spine") put(copy, box(0.5, 0.5, wide ? 0.9 : 0.8, wide ? 0.76 : 0.92), { turned: !wide, reach: 2.2, most: 3 });
      else if (lay === "candles") {
        // Each word is a candle on the cake, lit when it's sung.
        const wax = rows(min(4, copy.length));
        const k = wax.length;
        wax.forEach((ws, i) => put(ws, { ...box((wide ? 0.27 : 0.5) + (i - (k - 1) / 2) * min(wide ? 0.13 : 0.3, 0.92 / k), (wide ? 0.54 : 0.33) + 0.018 * (i % 2), min(wide ? 0.13 : 0.3, 0.92 / k) * 0.9, wide ? 0.72 : 0.56), sits: 0 }, { turned: 1, reach: 2.1, most: 1, wax: 1 }));
      } else if (lay === "reel") put(copy, box(0.5, 0.5, 0.9, count > 26 ? (wide ? 1.7 : 1.2) : wide ? 1.2 : 0.9), { reach: 2.1, most: 8, scroll: 1 });
      else if (lay === "full") put(copy, box(0.5, 0.5, 0.92, kind === "incident" ? 0.8 : 0.88, kind === "incident" ? 0 : 0.03 * lean), { reach: 2.3, most: 7 });
      else if (lay === "ring") {
        const [a, b = []] = rows(2);
        groups.push({ words: copy, first: copy[0].start, spin: 1, box: { x: W / 2, y: H / 2, w: S, h: S, turn: 0 }, pieces: curve(copy, [{ words: a }, ...b.length ? [{ words: b, under: 1 }] : []], kind, n, star, { x: 0, y: 0, r: S * 0.335, size: S * 0.0024 }) });
      } else if (lay === "smile") {
        // Rows of teeth.
        const teeth = rows(min(copy.length, count > 15 ? 3 : 2)), r = wide ? H * 0.62 : W * 0.72;
        groups.push({ words: copy, first: copy[0].start, sway: 1, box: { x: W * (wide ? 0.29 : 0.5), y: H * (wide ? 0.4 : 0.16) - r, w: S, h: S, turn: 0 }, pieces: curve(copy, teeth.map((ws, i) => ({ words: ws, under: 1, out: i })), kind, n, star, { x: 0, y: 0, r, size: S * 0.0036, fan: wide ? 0.27 : 0.18, tall: 1.6 }) });
      } else if (lay === "tape") {
        const parts = rows(min(copy.length, wide ? 2 : count > 22 ? 4 : 3)), k = parts.length;
        parts.forEach((r, i) => put(r, box(0.5, 0.5 + (i - (k - 1) / 2) * min(0.23, 0.86 / k), 0.9, min(0.23, 0.86 / k) * 0.66, (i % 2 ? 0.1 : -0.085)), { reach: 1.7, most: 1, tape: i + 1 }));
      } else put(copy, copy.length === 1 && kind !== "viewport" && kind !== "manifest" ? { ...placement(), h: placement().h * 1.15 } : placement(), { reach: kind === "deadbolt" || kind === "crossdeck" ? 2 : 1.6, tilt: 1 });
    }
    for (const o of groups) if (o.scroll) {
      const stops = [];
      for (const p of o.pieces) if (!stops[p.row]) stops[p.row] = { at: p.w.start, y: p.y - 0.36 * p.up * p.sy };
      const high = max(...o.pieces.map((p) => p.y)) - min(...o.pieces.map((p) => p.y - p.up * p.sy));
      o.stops = high > H * 0.6 && stops.length > 1 ? stops : null;
    }

    const gaze = (t) => kind === "optic" && n % 2 === 0 ? 0.46 * Math.tanh(14 * sin(3.43 * progress(t) + 1.83)) * S * (wide ? 0.308 : 0.344) / W : 0;
    /** Look somewhere in the picture without ever seeing past its edges. */
    function look(g, w, h, t) {
      const [[ax, ay, az, ar], [bx, by, bz, br]] = (wide && take.wide) || take.view, v = clamp((t - start) / span), u = 0.5 * v + 0.5 * (1 - (1 - v) ** 2);
      const a = lerp(ar, br, u), need = abs(cos(a)) + abs(sin(a)) * max(W / H, H / W);
      const near = cue == null || cue - start < 0.3 ? 0 : (take.snap ?? 0.07) * out((t - cue) / 0.26);
      const zoom = max(az * (bz / az) ** u, need) * (1 + near), q = 0.5 * need / zoom;
      const x = clamp(lerp(ax, bx, u) + (take.follow ? gaze(t) : 0), min(0.5, q), max(0.5, 1 - q)), y = clamp(lerp(ay, by, u), min(0.5, q), max(0.5, 1 - q));
      g.translate(w / 2, h / 2); g.rotate(a); g.scale(zoom, zoom); g.translate(-w * x, -h * y);
    }
    function art(g, t) {
      let hit = 0, sung = 0;
      for (const w of words) if (t >= w.start) { hit = max(hit, exp((w.start - t) * 7)); sung++; }
      television(g, W, H, t, progress(t), hit, n, sung, kind, { look, door: door ? take.door : !empty && (kind === "incident" || (kind === "manifest" && lay !== "home")) ? "bare" : "", veil: empty ? null : take.veil });
    }
    function lyrics(g, t) {
      if (empty) return;
      const u = progress(t);
      let recent;
      for (const w of copy) if (t >= w.start && (!recent || w.start > recent.start)) recent = w;
      if (!recent) return;
      const since = t - recent.start;
      if (kind === "testimony") behind(g, W, H, t, u, n, groups.flatMap((o) => o.pieces), look);
      g.save();
      if (take.ride) look(g, W, H, t);
      for (const o of groups) {
        if (t < o.first || t < (o.from ?? -Infinity) || t >= (o.until ?? Infinity)) continue;
        const b = o.box, age = t - o.first;
        g.save(); g.translate(b.x, b.y); g.rotate(b.turn);
        if (o.crush) {
          // As much room as the jaws leave.
          const room = (0.98 - 0.582 * latch(u)) * 0.92 / ((o.crush === "x" ? b.w / W : b.h / H));
          g.scale(o.crush === "x" ? min(1, room) : 1, o.crush === "y" ? min(1, room) : 1);
        } else if (lay === "vise") { const k = 1 + 0.045 * smooth((t - cue) / max(0.4, end - cue)) + 0.05 * spring(t - cue, 34, 9); g.scale(k, 2 - k); }
        if (o.depth) {
          const gone = max(0, t - o.next), k = lerp(0.35, 1, out(age / 0.18)) * (1 + 0.1 * min(1.6, age)) * (1 + 90 * gone ** 1.7);
          g.scale(k, k); g.globalAlpha = (1 - clamp(gone / 0.15)) ** 2; g.rotate((copy.indexOf(o.words[0]) % 2 ? 1 : -1) * (0.05 * exp(-6 * age) + gone * 0.8));
        } else if (o.swell || lay === "cards" || lay === "pupil") { const k = 1 + 0.05 * smooth(age / 1.6); g.scale(k, k); }
        if (o.spin) g.rotate(0.05 * sin(age * 1.3) - 0.03);
        if (o.sway) g.rotate(0.035 * sin(t * 2.6));
        if (o.tilt) {
          if (kind === "manifest") g.translate(0, (u - 0.5) * 0.064 * S);
          else if (kind === "bulkhead") g.scale(1 - 0.072 * u, 1 - 0.14 * u);
          else if (kind === "crossdeck") { const k = 0.92 + 0.12 * u; g.scale(k, k); }
          g.rotate(0.012 * sin(t * 1.9));
        }
        if (o.stops) {
          let y = o.stops[0].y;
          for (let i = 1; i < o.stops.length; i++) y = lerp(y, o.stops[i].y, smooth((t - o.stops[i].at + 0.06) / 0.24));
          g.translate(0, -y);
        }
        // The others give way a little when a word lands.
        if (!o.words.includes(recent) && since < 0.6 && lay !== "vise") g.translate(0, spring(since, 22, 8) * S * 0.008);
        if (o.tape) {
          const p = o.pieces[0], h = b.h * 1.22, x = lerp(o.tape % 2 ? -1 : 1, 0, out(age / 0.2)) * W * 1.4, dark = o.tape % 2 === 0;
          g.save(); g.translate(x, p.y - 0.36 * p.up * p.sy);
          rect(g, dark ? "#0b0109" : "#c40d14", -W, -h / 2, 2 * W, h);
          for (const e of [-1, 1]) for (let i = -18; i < 19; i++) { const q = i * W * 0.075 + fract(t * 0.35) * W * 0.075 * (o.tape % 2 ? 1 : -1), y = e * h * 0.44; poly(g, dark ? "#f20b16" : "#0b0109", q, y - h * 0.06, q + W * 0.036, y - h * 0.06, q + W * 0.06, y + h * 0.06, q + W * 0.024, y + h * 0.06); }
          g.restore();
        }
        if (o.mirror) {
          g.save(); g.translate(0, b.h / 2); g.scale(1, -0.62); g.translate(0, -b.h / 2); g.globalAlpha = 0.34;
          for (const p of o.pieces) letter(g, p, t, kind, n, { ripple: 1 });
          g.restore();
        }
        if (o.wax) {
          // The flame moves up the candle as its words are sung.
          const p = o.pieces.findLast((q) => t >= q.w.start), age = t - p.w.start, x = p.x + p.width * p.sx / 2, r = min(b.h * 0.55, S * 0.05) * out(age / 0.2), y = p.y - 0.36 * p.up * p.sy;
          g.save(); g.translate(x + r * 0.5, y); halo(g, r * 0.7, 0, r * 3.4, "#ffb53d88");
          g.rotate(0.12 * sin(t * 9 + x)); oval(g, r * 0.9, 0, r * (1.05 + 0.12 * sin(t * 13 + x)), r * 0.44, 0, "#ff8a2b"); oval(g, r * 0.72, 0, r * 0.62, r * 0.27, 0, "#fff3c4"); g.restore();
        }
        for (const p of o.pieces) letter(g, p, t, kind, n, { chop: kind === "kitchen" && n % 3 === 1 && p.w === star ? star.start + min(0.3, p.lasts * 0.6) : 0 });
        if (kind === "proximity" && o.words.includes(recent) && lay !== "ring") {
          // The sights close on whatever is being sung.
          const p = o.pieces.find((q) => q.w === recent), k = lerp(1.7, 1, out(since / 0.2)), x = (p.width * p.sx / 2 + S * 0.018) * k, y = (p.up * p.sy / 2 + S * 0.016) * k, m = p.y - p.up * p.sy / 2, l = min(x, y, S * 0.05);
          g.translate(p.x, m);
          for (const i of [-1, 1]) for (const j of [-1, 1]) wire(g, n % 2 ? "#ffdf58" : "#ff633b", max(1.6, S * 0.006), i * x, j * (y - l), i * x, j * y, i * (x - l), j * y);
        }
        g.restore();
      }
      g.restore();
    }
    return Object.assign((g, t) => { art(g, t); lyrics(g, t); }, { art, lyrics });
  }
  const inserts=["viewport","crossdeck","absent","proximity","ration","manifest","optic","bulkhead","gargle","kitchen","deadbolt","nightmare","testimony","mayday","incident"];
  // The door is kept for the title. Between its visits something else in the ship closes on the word.
  const quiet=inserts.filter(x=>x!=="deadbolt"&&x!=="incident");
  const clamps=["deadbolt","optic","deadbolt","kitchen","deadbolt","bulkhead"];
  // Which version of a room the title needs: the eye rather than the lens, the axe rather than the packets.
  const wants={optic:v=>v%2===0,kitchen:v=>v%3===1};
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
      program.push({scene,words,first,last,label:l.label,chorus:l.chorus,loose,title:!!titled(words)});
    }
    const trail=["viewport","crossdeck","manifest","absent","kitchen","ration","proximity","gargle","optic","bulkhead","incident"];
    const passes={},recent=[];
    let loose=false,titles=0;
    function cycle(key,...sets){
      const i=passes[key]||0;passes[key]=i+1;loose=true;
      return sets[i%sets.length];
    }
    function choose(text) {
      // These small anchors survive a different transcription or phrasing.
      loose=false;
      if(/\b(headlock|head lock|sealed)\b/.test(text)){
        const set=clamps[titles++%clamps.length],prev=program.at(-1);
        return prev?.scene===set&&!prev.loose?(set==="deadbolt"?"optic":"deadbolt"):set;
      }
      if(/\b(warning|emergency|alarm|distress|half|patient|curly|mayday)\b/.test(text))return "mayday";
      if(/\b(eyes?|watch|watching|monitor\w*|machines?|faces?)\b/.test(text))return "optic";
      if(/\b(blame|testimony|fault|responsibility|doubt|excuses?)\b/.test(text))return "testimony";
      if(/\b(fear|afraid|nightmare|escape)\b/.test(text))return "nightmare";
      if(/\b(foam|hiding|vent|dead)\b/.test(text))return "bulkhead";
      if(/\b(mix|packets?|axe|ingredients?|gelatin|pair)\b/.test(text))return "kitchen";
      if(/\b(delivery|polle|adventures?|hoofprints?|badge|pony)\b/.test(text))return "absent";
      if(/\b(flight|flied|flown|radar|impact|station)\b/.test(text))return "proximity";
      if(/\b(just one|birthday|candles?|cake|party|wish|intention)\b/.test(text))return "ration";
      if(/\b(smile|mint|rinse|wash|teeth|breath|fresh|bottle)\b/.test(text))return "gargle";
      if(/\b(signal|cargo|scan|boxes|parcel|code|tracking)\b/.test(text))return "manifest";
      if(/\b(door|walk\w*|hall|step|corridor|outside|ship|freight)\b/.test(text))return "crossdeck";
      if(/\b(distant|flickering|sun|moon|glass|scenery|window|condensation|sunset|night)\b/.test(text))return "viewport";
      if(/\b(weather|back|again)\b/.test(text))return "manifest";
      if(/\b(incident|crash|after|before|end|report)\b/.test(text))return "incident";
      if(/\b(late|start|heart|afraid)\b/.test(text))return cycle("run","proximity","crossdeck","absent","kitchen","bulkhead","manifest","ration","optic");
      if(/\b(believe|belief)\b/.test(text))return cycle("doubt","testimony","incident","mayday","testimony","gargle","mayday");
      if(/\b(better|know)\b/.test(text))return cycle("reply","ration","viewport","crossdeck","ration","viewport");
      loose=true;
      if(trail[walk%trail.length]===program.at(-1)?.scene)walk++;
      return trail[walk++%trail.length];
    }
    const clean=w=>w.map(meant).join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
    for(const l of linesIn){
      const w=l.words;
      const at=w.findIndex(p=>/^headlock\b/i.test(meant(p)));
      // Reserve a punch-in for the title and use its real leading edge.
      // No cross-cut through a held word or a short backing vocal.
      let j=at>0?at:w.findIndex((p,i)=>i>=2&&/^(condensation|hiding|intention|machines?|eye|faces|smile|step|outside|adventures?)\b/i.test(meant(p)));
      if(at>0){
        const heart=w.findIndex(p=>/^heart\b/i.test(meant(p)));
        j=heart>=0&&heart<at?heart:at>=4?at-2:0;
      }
      if(at<0&&j<0&&w.length>8)j=Math.floor(w.length/2);
      if(j>0&&w[j].start-l.start>=.67&&l.end-w[j].start>=.415&&
         w[j-1].space!==false&&w[j].start>=max(...w.slice(0,j).map(p=>p.end))-.001){
        const a=w.slice(0,j),b=w.slice(j);
        phrase(choose(clean(a)),l,a);phrase(choose(clean(b)),l,b);
      }else phrase(choose(clean(w)),l,w);
    }
    // A line that only fills in moves over when its room has just been seen, or is about to be.
    const near=i=>[program[i-3],program[i-2],program[i-1],program[i+1]].map(x=>x?.scene);
    const move=i=>{
      const seen=k=>program.slice(0,i).findLastIndex(o=>o.scene===k),free=trail.filter(k=>!near(i).includes(k));
      program[i].scene=free.sort((a,b)=>seen(a)-seen(b))[0]||program[i].scene;
    };
    program.forEach((x,i)=>{
      const clash=[program[i-1],program[i-2],program[i+1]].some(o=>o?.scene===x.scene);
      if(!x.loose||x.title||!clash)return;
      move(i);
    });
    // Two lines in a row can both ask for one room by name. The first keeps it, unless the second is the title.
    program.forEach((x,i)=>{if(i&&x.scene===program[i-1].scene)move(x.title?i-1:i);});
    function add(scene,from,part){
      const key=part?scene:"rest-"+scene;
      let visit=uses[key]||0;
      if(part?.title&&wants[scene])while(!wants[scene](visit))visit++;
      uses[key]=visit+1;
      let take=0;
      if(part){
        take=casting(scene,part.words,uses["take-"+scene]||0,recent);uses["take-"+scene]=take+1;
        recent.unshift(takes[scene][take].lay);recent.length=min(2,recent.length);
      }
      shots.push({scene,from,way:0,visit,take,seat:rest,thing:visit%3,words:part?.words||[],label:part?.label||"Headlock",chorus:part?.chorus,wipe:"cut"});
    }
    function interlude(a,b,following){
      if(b<=a)return;
      const count=max(1,Math.round((b-a)/3.35));
      for(let j=0;j<count;j++){
        let set;
        do set=quiet[rest++%quiet.length];while(set===shots.at(-1)?.scene||(j===count-1&&set===following&&shots.length));
        add(set,a+(b-a)*j/count);
      }
    }
    for(const [i,l] of program.entries()){
      const prev=program[i-1];
      let at=min(l.first,max(prev?.last||0,l.first-(l.scene==="deadbolt"?.36:.13)));
      if(!i){
        if(at>=2.6){interlude(0,at,l.scene);shots[0].billing=true;}
        else at=0;
      }else if(at-prev.last>3.7)interlude(prev.last+.58,at,l.scene);
      add(l.scene,at,l);
    }
    const last=program.at(-1);
    if(!last||length-last.last>2.65){
      const a=last?last.last+.42:0;
      const end=length-a>6.8?length-3.68:a;
      interlude(a,end,"dropout");
      if(length>end)add("dropout",end);
    }
    shots.forEach((s,i)=>s.until=shots[i+1]?.from??length);
    return shots;
  }
  function stage(shots,end){
    shots.forEach((s,i)=>Object.assign(s,{scene:inserts[i%inserts.length],way:0,visit:Math.floor(i/inserts.length),take:Math.floor(i/inserts.length)%takes[inserts[i%inserts.length]].length,seat:i,
      wipe:"cut",until:shots[i+1]?.from??end}));
  }
  return {
    id:"headlock",name:"Headlock",
    match:(title,artists)=>/^headlock(?:$|\s*[-–—(\[])/i.test(title.trim())&&artists.some(a=>/^imogen heap$/i.test(a.trim())),
    casts:[{loud:["anton"],voice:"instrument",odd:"vt"}],
    needs:[...new Set(Object.values(editions).flatMap(([a,b])=>[a,b]))],
    hits:["stamp"],knock:0,shout:0,gusto:.8,life:0,grit:0,ways:[0],wipes:["cut"],
    only:{viewport:1},titles:["viewport"],rest:"viewport",photos:["jimmy","curly"],
    inks:[{ground:"#150916",hero:ivory,a:"#ff6435",b:"#9cf5ef",mode:"source-over"}],
    scenes:Object.fromEntries(Object.keys(editions).map(id=>[id,scene])),
    script,stage
  };
});
