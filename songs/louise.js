// Louise · CAT EYES — TV Girl
// Two silhouettes, fleeting contact, one heart left swinging. Everything is
// inked from paths. Even the tiny pictures in the film strip are drawn here.
Show.tailor((kit) => {
  "use strict";
  const { TAU, clamp } = kit;
  const { PI, sin, cos, min, max, abs, exp, floor } = Math;
  const K = "#100a19", U = "#1c1540", B = "#2443bb", C = "#5586ff", I = "#aecffc";
  const V = "#741441", R = "#df1651", P = "#ff4486", L = "#ffacc4", F = "#fff1df";
  const text = w => (kit.says ? kit.says(w) : (w.sung ?? w.text)).normalize("NFC");
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  const ease = x => 1 - (1 - clamp(x)) ** 3;
  const wave = x => x < 0 ? 0 : exp(-5*x)*sin(14*x);
  // Arrives a little too far, then settles.
  const back = x => (x = clamp(x), 1 + 2.3*(x-1)**3 + 1.3*(x-1)**2);
  const bounce = x => x >= 1 ? 1 : 1 - abs(cos(x*PI*2.5))*(1-x)**2;
  const noise = x => (x = sin(x*97.65+0.33)*27354.745, x-floor(x));
  const rect = (g,c,x,y,w,h) => {g.fillStyle=c; g.fillRect(x,y,w,h);};
  function at(g,x,y,r,s,fn,v=s) {
    g.save(); g.translate(x,y); if(r) g.rotate(r); g.scale(s,v); fn(); g.restore();
  }
  function dot(g,c,x,y,r,w=0,h=r) {
    g.beginPath(); g.ellipse(x,y,r,h,0,0,TAU);
    if(w){g.strokeStyle=c; g.lineWidth=w; g.stroke();}
    else {g.fillStyle=c;g.fill();}
  }
  function line(g,c,w,...pts) {
    g.beginPath(); g.moveTo(pts[0],pts[1]); for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.strokeStyle=c; g.lineWidth=w;g.stroke();
  }
  const paths = new Map();
  function shape(d) {
    if(!paths.has(d)) paths.set(d,new Path2D(d));
    return paths.get(d);
  }
  function ink(g,c,d,w=0) {
    const p=shape(d);
    if(!w){g.fillStyle=c;g.fill(p);}else{g.strokeStyle=c;g.lineWidth=w;g.stroke(p);}
  }
  function crop(g,x,y,w,h) { g.beginPath(); g.rect(x,y,w,h);g.clip(); }
  function star(g,x,y,r,c,a=0) {
    at(g,x,y,a,r/100,()=>ink(g,c,"M0 -116 Q7 -11 85 0 Q7 9 0 116 Q-7 11 -85 0 Q-7 -10 0 -116"));
  }
  function heart(g,x,y,s,c,a=0) {
    at(g,x,y,a,s/96,()=>ink(g,c,"M0 85 C-20 58 -96 19 -96 -31 C-96 -86 -33 -107 0 -53 C33 -107 96 -86 96 -31 C96 19 20 58 0 85"));
  }
  const tiles = new Map();
  // A fixed screen for lithographic shadows and an independent paper tooth.
  function screen(g,key) {
    if(tiles.has(key)) return tiles.get(key);
    const paper=key==="tooth", n=paper?251:10, canvas=kit.board ? kit.board(n,n) : document.createElement("canvas");
    canvas.width=canvas.height=n;
    const c=canvas.getContext("2d");
    if(paper) {
      const px=c.createImageData(n,n);
      let seed=72496;
      for(let j=0;j<px.data.length;j+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        px.data[j]=px.data[j+1]=px.data[j+2]=(seed&1024)?255:0;
        px.data[j+3]=floor((seed>>>24)*.155);
      }
      c.putImageData(px,0,0);
    } else {
      dot(c,key,2.5,2.5,1.52);dot(c,key,7.5,7.5,1.52);
    }
    const p=g.createPattern(canvas,"repeat");
    tiles.set(key,p);
    return p;
  }
  function grain(g,W,H) {
    g.save();g.globalCompositeOperation="source-over";g.globalAlpha=.52;
    rect(g,screen(g,"tooth"),0,0,W,1.5*H);g.restore(); // and on under the player
  }
  function torn(g,x,y,w,h,c,seed) {
    g.beginPath();
    for(let edge=0;edge<2;edge++)for(let i=0;i<=100;i++){
      const u=edge?100-i:i;
      const X=x+w*u/100, Y=y+edge*h+6*(noise(seed+u+edge*211)-.5)+3*sin(u*.32+seed);
      if(!edge&&!i)g.moveTo(X,Y);else g.lineTo(X,Y);
    }
    g.closePath();g.fillStyle=c;g.fill();
  }

  // Three independently moving pieces. Positive x points at the other cat.
  const coat="M-176 -39 C-110 156 -395 153 -420 472 Q-417 633 -303 740 L171 747 Q44 504 112 267 Q86 207 138 78Z";
  const head="M-197 -12 Q-191 -71 -153 -108 Q-222 -241 -188 -397 Q-54 -307 -17 -190 Q7 -196 38 -187 L136 -345 Q190 -219 148 -108 Q156 -47 225 -17 L220 12 Q204 17 200 44 Q190 73 153 72 Q138 123 26 135 Q-66 132 -127 100 L-108 127 Q-160 116 -181 70 L-208 89 L-199 35 L-224 43Z";
  function charm(g,t,hit,scale=1) {
    at(g,-137,-83,.18*sin(t*3.1)+.14*hit,scale,()=>{
      dot(g,K,0,58,40,11,64);dot(g,F,0,58,40,5,64);
      dot(g,F,0,0,10);dot(g,P,0,0,5);
      dot(g,F,0,124,10,3);heart(g,0,149,25,P);heart(g,-4,144,12,L);
      star(g,33,91,16+6*sin(6*t),F);
    });
  }
  function feline(g,t,blue,shut,hit,earring=true,shadow=false) {
    const low=blue?B:V, high=blue?C:P, light=blue?I:L;
    const turn=.048*sin(t*1.67+(blue ? .6:0))-.029*hit;
    ink(g,K,coat);ink(g,high,coat,7);
    if(!shadow) {
      g.save();g.clip(shape(coat));
      ink(g,low,"M-357 202 Q75 309 -70 -23 L198 81 L128 567 Q48 160 -357 202");
      ink(g,screen(g,high),coat);
      ink(g,high,"M-211 82 Q-91 166 121 69 L102 134 Q-34 247 -237 139Z");
      ink(g,F,"M-177 116 Q-15 196 143 98 Q-13 216 -177 116");
      for(let j=0;j<21;j++){
        g.beginPath();g.moveTo(-152+j*4,160+j);
        g.bezierCurveTo(-247+j*9,272,-450+j*19,290,-362+j*11,557);
        g.strokeStyle=j%5?low:high;g.lineWidth=j%5?2:4;g.stroke();
      }
      g.restore();
    }
    at(g,0,3*sin(t*2),turn,1,()=>{
      ink(g,K,head);ink(g,high,head,7);
      if(!shadow) {
        ink(g,high,"M-188 -383 Q-40 -232 -23 -147 Q-67 -193 -128 -174Z");
        ink(g,low,"M-170 -341 Q-105 -250 -69 -179 Q-117 -189 -132 -188Z");
        ink(g,high,"M41 -184 L133 -331 Q141 -246 119 -152 Q85 -190 41 -184");
        ink(g,low,"M72 -178 L130 -295 L116 -164Z");
        ink(g,high,"M-149 -105 Q-36 -229 115 -151 Q156 -42 223 -16 L207 24 Q192 66 138 63 Q114 119 27 133 Q96 84 54 37 C35 -25 -29 -94 -149 -105");
        ink(g,screen(g,low),"M-146 -104 Q-26 -204 118 -151 Q146 -49 214 -14 L112 -19 L45 31 Q5 -90 -146 -104");
        ink(g,K,"M-93 -148 Q-47 -155 14 -107 L-65 -176Z M-21 -179 L60 -111 L14 -188Z M52 -188 L94 -124 L95 -172Z");
        ink(g,light,"M59 48 Q140 -17 203 13 Q207 52 151 59 Q94 110 74 105Z");
        ink(g,K,"M180 -14 L226 -18 L207 10 Q196 4 180 -14 M157 48 Q187 47 199 19 Q178 60 157 48");
        at(g,55,-55,.112,1,()=>{
          // Squeeze the iris with the lid. Both taper into the same lash.
          const lid=1-smooth(shut);
          at(g,0,1,0,1,()=>{
            ink(g,K,"M-94 -54 C-36 -14 14 -65 70 -14 Q14 53 -51 -8Z");
            ink(g,F,"M-56 -21 Q10 -45 61 -12 Q4 27 -56 -21");
            dot(g,blue?P:C,15,-14,21,0,18);
            ink(g,K,"M20 -33 Q4 -14 21 5 Q35 -14 20 -33");
            dot(g,F,11,-22,5);
          },max(.0001,lid));
          if(shut>.1) {
            g.globalAlpha*=smooth((shut-.1)/.58);
            ink(g,K,"M-99 -37 Q-8 9 67 -13 Q2 49 -99 -37");
            ink(g,K,"M-71 -18 L-105 -49 L-52 -16 M-55 -13 L-80 -43 L-39 -12");
          }
        });
        for(let i=0;i<3;i++) {
          g.beginPath();g.moveTo(98,24+i*12);g.quadraticCurveTo(-61,-1+i*29,-285-i*20,13+i*62+6*sin(t));
          g.strokeStyle=i===1?light:F;g.lineWidth=i===1?4:2.5;g.stroke();
          dot(g,K,116+i*11,24+(i%2)*11,3);
        }
        if(!blue&&earring)charm(g,t,hit);
        if(blue)star(g,-133,-57,22+6*sin(t*3),I,.16);
      }
    });
  }
  function tails(g,t,beat,spread) {
    // At rest, the inner edge of each tail draws half the same heart.
    for(const dir of [-1,1]){
      const blue=dir>0,col=blue?C:P, tip=5+spread*175+4*sin(2*t+dir), rise=14*sin(2*t+dir)+beat*31;
      at(g,0,0,0,dir,()=>{
        g.beginPath();g.moveTo(1340,475);
        g.bezierCurveTo(700,577,412,322,235,135);
        g.bezierCurveTo(744,-293,207,-559,tip,-207+rise);
        g.bezierCurveTo(tip-7,-179+rise,tip+24,-170+rise,tip+46,-195+rise);
        g.bezierCurveTo(286,-436,538,-211,104,144);
        g.bezierCurveTo(327,514,831,587,1369,836);
        g.fillStyle=col;g.fill();g.lineWidth=7;g.strokeStyle=K;g.stroke();
        g.save();g.clip();
        rect(g,screen(g,blue?B:V),-15,-487,1530,1450);
        for(let j=0;j<11;j++){
          at(g,165+j*74,173+j*37,.42,1,()=>{
            ink(g,K,"M-37 -85 Q-13 -12 -46 101 Q39 26 24 -104Z");
          });
        }
        g.restore();
        g.beginPath();g.moveTo(tip+14,-203+rise);
        g.bezierCurveTo(201,-480,664,-303,195,139);
        g.bezierCurveTo(344,336,861,635,1264,663);
        g.lineWidth=4;g.strokeStyle=blue?I:L;g.stroke();
        star(g,tip+40,-239+rise,21+beat*9,F,-.31);
      },1);
    }
  }

  // A cut-paper eye. The pupil tracks the next cue. The lashes follow the
  // closing lid, while the iris and its reflection remain at full size.
  const almond="M-311 26 Q-18 -218 305 -15 Q38 188 -311 26";
  function eye(g,t,look,blink,hot,tear=false) {
    const open=1-.983*blink, dy=blink*51;
    const accent=hot?P:C, dark=hot?R:B;
    at(g,0,dy,0,1,()=>{
      ink(g,K,almond);
      g.save();g.clip(shape(almond));
      rect(g,F,-340,-240,680,480);ink(g,screen(g,accent), "M-302 15 Q-10 -206 310 -13 Q-39 -126 -302 56");
      at(g,look*92,-11,0,1,()=>{
        dot(g,K,0,0,115);dot(g,dark,0,0,106);dot(g,accent,0,0,99);
        for(let i=0;i<99;i++){
          const a=TAU*i/99,s=62+noise(i)*21;
          line(g,i%4?dark:K,1+i%3,s*cos(a),s*sin(a),103*cos(a),103*sin(a));
        }
        const slit=.61+.115*cos(t*1.35);
        at(g,0,0,0,slit,()=>ink(g,K,"M0 -105 Q-111 -3 0 105 Q111 -3 0 -105"),1);
        heart(g,0,3,24,hot?I:L,-.10);
        star(g,-46,-26,34,F,.08);dot(g,F,-20,-42,7);dot(g,F,40,26,10);
      },1/open);
      g.restore();
      ink(g,K, "M-354 -35 C-278 56 -147 -178 76 -109 Q226 -85 353 -84 L299 -13 Q-1 -188 -309 39Z");
      ink(g,K, "M-315 25 Q41 175 318 -26 Q53 205 -315 25");
    },open);
    for(let i=0;i<17;i++){
      const u=i/16,x=-284+564*u, y=dy+open*(24-432*u*(1-u)-41*u)-12*open;
      at(g,x,y,(u-.5)*1.57-blink*.92,1,()=>{
        ink(g,K,"M-13 6 Q-9 -32 -26 -69 Q6 -39 8 7");
      },.56+.54*u+.26*sin(i*1.63));
    }
    for(let i=0;i<11;i++){
      const u=i/10,x=-223+440*u,y=dy+open*(43-38*u+245*u*(1-u));
      line(g,K,4,x,y,x+38*(u-.5),y+11+11*noise(i));
    }
    ink(g,K,"M-308 -96 Q-92 -238 107 -180 Q-97 -207 -308 -96 M162 -167 Q248 -137 350 -189 Q274 -124 162 -167");
    if(tear)at(g,148,91+((t*.75)%1)**2*332,-.06,.7,()=>{
      ink(g,B,"M0 -46 C-6 -26 -68 36 0 43 C67 37 7 -24 0 -46");
      star(g,-11,12,15,F);
    });
  }
  function lips(g,t,p) {
    const gape=13+23*(1+sin(t*5.1))+.75*p*83;
    const outline="M-344 -8 C-228 -34 -131 -157 -24 -114 C6 -100 20 -115 48 -123 C136 -158 232 -55 336 -8 Q166 -41 1 -12 Q-164 -54 -344 -8";
    ink(g,K,"M-346 -9 Q0 -135 338 -9 Q-11 236 -346 -9");
    at(g,0,-15,0,1,()=>{
      ink(g,F,"M-257 -36 L241 -37 Q204 19 142 6 Q96 23 72 8 Q15 23 1 6 Q-60 24 -77 9 Q-121 26 -154 9 Q-213 15 -257 -36");
      for(let j=-2;j<=2;j++)line(g,K,2.4,j*73,-27,j*73,10);
    },.52+gape/39);
    at(g,0,0,0,1,()=>{
      ink(g,R,"M-343 -8 C-236 43 -209 152 -54 157 Q178 181 336 -8 Q149 66 8 49 Q-177 66 -343 -8");
      ink(g,P,"M-246 37 Q-70 73 237 29 Q27 255 -246 37");
      ink(g,screen(g,V),"M-343 -8 Q-143 131 -4 131 Q207 125 336 -8 Q61 346 -343 -8");
      for(let i=0;i<21;i++){
        const x=(i-10)*18;
        line(g,R,1.8,x,59-13*(x/180)**2,x*1.09,93+noise(i)*19-42*(x/180)**2);
      }
      ink(g,L,"M-126 90 Q-76 75 13 83 Q-91 81 -105 109 M65 72 Q116 59 141 69 L102 80");
      star(g,90,82,18+5*sin(7*t),F);
    },.52+gape/114);
    ink(g,R,outline);ink(g,screen(g,V),outline);
    ink(g,P,"M-335 -7 Q-127 -163 -16 -81 Q72 -150 230 -51 Q150 -89 37 -40 Q-89 -74 -335 -7");
    ink(g,K,"M-332 -9 Q-92 -51 -22 -23 Q98 -46 338 -8 Q181 -22 44 -1 Q10 13 -46 2 Q-206 -33 -332 -9");
    ink(g,L,"M-214 -57 Q-119 -140 -69 -100 Q-145 -101 -214 -57");
    dot(g,K,273,-124,12);
    ink(g,V,"M-306 -7 Q-227 -13 -164 9 Q-236 0 -256 11");
    ink(g,V,"M161 0 Q280 -17 331 -8 L255 8 Q236 -4 161 0");
  }
  function disc(g,t,r) {
    at(g,0,0,0,r/440,()=>{
      dot(g,K,0,0,447);
      for(let i=0;i<56;i++){
        const rad=434-i*5.25;
        dot(g,i%13===0?I:U,0,0,rad,i%13===0?1:2.4);
      }
      at(g,0,0,t*1.98,1,()=>{
        for(let i=0;i<2;i++){
          g.rotate(PI);
          for(let j=-28;j<=28;j++){
            const a=j*.009, col=abs(j)<5?C:B;
            g.globalAlpha=.12+.48*(1-abs(j)/29);
            line(g,col,2,130*cos(a),130*sin(a),439*cos(a),439*sin(a));
          }
        }
        g.globalAlpha=1;
        dot(g,P,0,0,146);dot(g,K,0,0,133,2);
        for(let j=0;j<7;j++) {g.rotate(TAU/7);heart(g,0,-96,18,K);}
        dot(g,F,0,0,45);dot(g,K,0,0,16);
      });
    });
  }
  function tornHeart(g,t,rift,sewn=true) {
    // The stitches pull free on the return.
    for(const dir of [-1,1]){
      at(g,dir*rift*111,dir*rift*26,.135*dir*rift,dir,()=>{
        const half="M0 -235 C90 -420 379 -385 404 -170 C439 31 200 171 0 352 L32 198 L-25 104 L33 8 L-15 -59 L12 -130Z";
        ink(g,V,half);ink(g,screen(g,K),half);
        at(g,-8,-17,0,.98,()=>ink(g,P,half));
        g.save();g.clip(shape(half));
        rect(g,dir<0?R:B,-415,-396,870,805);
        at(g,163,-40,.12*t,1.3,()=>rose(g,t,.65,dir>0));g.restore();
        ink(g,F,half,6);
      },1);
    }
    if(sewn)for(let i=0;i<6;i++) {
      const x=15*cos(i*2.35), y=-198+i*87;
      for(const d of [-1,1]){
        const a=x+d*(59+rift*(159-.26*y)),b=y+d*rift*43;
        dot(g,F,a,b,12);dot(g,K,a,b,7);
        g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(a-d*24,b-30+20*sin(i+t),x+rift*d*100,y+28+rift*(i%2?-41:62));
        g.strokeStyle=i%2?F:L;g.lineWidth=7;g.stroke();
      }
    }
  }
  function perforate(g,w,h,c) {
    for(let y=-h/2;y<h/2;y+=40)for(const d of [-1,1])rect(g,c,d*(w/2-20)-9,y+8,18,24);
  }

  // Three whorls of curled petals move out from the bud under pressure.
  function rose(g,t,bloom,cool) {
    const low=cool?U:V, high=cool?C:P, light=cool?I:L, core=cool?B:R;
    const petal="M-112 -48 C-280 -120 -147 -322 -34 -281 C58 -327 157 -263 152 -178 Q149 -45 39 -5 Q-53 16 -112 -48";
    for(let k=0;k<3;k++){
      const n=6-k, scale=[1,.72,.44][k]*(.89+.11*bloom);
      for(let j=0;j<n;j++){
        const angle=j*TAU/n+1.6*k+.05*sin(2*t+j+k)+.126*bloom*(1-k);
        at(g,0,0,angle,scale,()=>{
          ink(g,core,petal);ink(g,K,petal,6);
          ink(g,screen(g,low),petal);
          ink(g,high,"M-158 -89 C-242 -244 -103 -307 -39 -277 C52 -327 134 -263 146 -193 Q45 -145 30 -110 Q-95 -93 -158 -89");
          ink(g,light,"M-169 -177 Q-165 -266 -61 -252 Q-78 -227 8 -213 Q-114 -244 -169 -177 M-24 -273 Q81 -313 120 -237 Q48 -263 -24 -273");
          ink(g,low,"M-122 -80 Q-90 -195 129 -197 Q-1 -147 -29 -52Z");
          ink(g,core,"M-79 -103 Q-41 -148 33 -165 Q-27 -142 -79 -103");
          for(let l=0;l<5;l++){
            g.beginPath();g.moveTo(-162+l*6,-130+l*7);g.quadraticCurveTo(-127,-191,-36-l*5,-186);
            g.lineWidth=2;g.strokeStyle=core;g.stroke();
          }
        });
      }
    }
    dot(g,low,0,0,53);ink(g,light,"M-38 26 Q-72 -41 26 -41 Q-43 -16 -12 23 Q24 18 2 -15 Q75 -12 28 27Z");
  }
  function moth(g,t,cool,flap) {
    const main=cool?C:P,shade=cool?B:R,light=cool?I:L;
    for(const dir of [-1,1]){
      const k=.225+.775*abs(cos(flap+dir*.06));
      at(g,0,0,dir*(.064*sin(flap*2.0)-.025),dir*k,()=>{
        const lower="M13 -14 Q177 -23 157 85 Q117 137 86 119 Q69 158 54 143 Q24 144 13 -14";
        const upper="M7 23 Q62 -141 226 -143 C231 -63 186 39 150 31 Q66 76 7 23";
        ink(g,shade,lower);ink(g,light,lower,4);
        ink(g,K,"M14 -10 Q153 40 122 95 Q78 123 14 -10");
        heart(g,85,76,23,light,.4);
        ink(g,main,upper);ink(g,K,upper,8);ink(g,light,upper,3);
        ink(g,screen(g,K),upper);
        ink(g,K,"M5 10 Q37 -73 193 -119 Q158 -40 5 10");
        ink(g,light,"M156 -117 Q167 -129 220 -135 L185 -70 L201 -119Z M14 13 Q86 33 155 -7 Q129 58 14 13");
        dot(g,K,128,-47,53);dot(g,light,128,-47,43);dot(g,shade,131,-47,32);dot(g,K,133,-47,21);
        star(g,127,-51,15,F);dot(g,F,148,-38,5);
        for(let i=0;i<5;i++)dot(g,light,45+i*22,39+i*.8,4);
        ink(g,light,"M3 -43 Q15 -101 65 -102",3);dot(g,light,65,-102,6);
      },1);
    }
    dot(g,K,0,10,14,0,75);dot(g,F,0,-41,9);
    for(let j=0;j<5;j++)line(g,light,4,-9,3+j*12,9,3+j*12);
  }
  function flower(g,t,p,turn) {
    for(let j=0;j<5;j++){
      at(g,0,0,j*TAU/5+.1*t+turn,.99,()=>{
        ink(g,B,"M0 -63 Q-203 -168 -112 -392 Q28 -302 0 -63");
        ink(g,screen(g,I),"M-9 -103 Q-203 -168 -112 -392 L-9 -103");
        ink(g,K,"M-10 -98 Q-62 -258 -112 -392",5);
        for(let k=0;k<7;k++)line(g,K,3,-54-k*6,-175-k*25,-26-k*11,-231-k*23);
      });
    }
    at(g,0,0,turn-t*.13,.995+.038*p,()=>rose(g,t,p+smooth(t*1.3),false));
    at(g,140*cos(t*1.42),-84-125*sin(t*1.6),-.21+.17*cos(t*2.12),.79,()=>moth(g,t,true,t*5.2));
  }
  function heel(g,blue,t) {
    const c=blue?C:P, shade=blue?B:R,shine=blue?I:L;
    // The arch stays rigid as the shoe pitches around the toe.
    const shoe="M-212 -311 Q-167 -345 -99 -316 C-65 -274 16 -149 72 -127 Q109 -134 134 -106 L226 -71 Q269 -52 210 -25 Q180 0 70 0 Q20 4 -19 -72 Q-87 -205 -143 -202 L-169 -8 L-200 -7 Q-183 -199 -217 -241 Q-232 -283 -212 -311Z";
    ink(g,K,shoe,11);ink(g,c,shoe);ink(g,screen(g,shade),shoe);
    ink(g,K,"M-207 -304 C-80 -354 -37 -125 82 -119 Q64 -89 18 -101 Q-129 -247 -207 -304");
    ink(g,shade,"M-204 -288 Q-138 -257 -58 -135 Q-26 -80 1 -58 Q-64 -103 -114 -199 Q-211 -171 -204 -288");
    ink(g,K,"M-204 -239 C-105 -286 -31 1 77 -19 Q158 -11 240 -50 Q189 6 62 0 C-46 6 -46 -196 -145 -192 L-178 -7 L-187 -7 L-171 -208Z");
    ink(g,shine,"M-208 -290 Q-173 -246 -183 -227 Q-212 -227 -208 -290 M68 -54 Q166 -84 194 -64 Q81 -66 68 -54");
    ink(g,F,"M-185 -310 Q-151 -323 -114 -295 Q-161 -306 -185 -295 M-199 -266 L-189 -241 L-201 -237 M-103 -219 Q-82 -194 -60 -157 L-102 -209");
    ink(g,K,"M-8 -123 Q51 -180 61 -114 Q-12 -218 -4 -149 Q105 -234 62 -107 L63 -85Z");
    heart(g,53,-124,24,shine,.12);star(g,52,-127,14+5*cos(3*t),F);
    line(g,K,10,-202,-5,-164,-5);
    for(let j=0;j<10;j++)dot(g,F,68+j*12,-30-.089*j*j,2.4);
  }

  function phone(g,t,hit) {
    // The spring in the dial releases after the word. The receiver rattles
    // against two fixed cradle hooks, with the lead tethered to the left cup.
    const lift=32*hit+7*cos(28*t),r=.085*sin(20*t)+hit*.12;
    const shell="M-319 259 Q-347 255 -342 193 L-224 -104 L-215 -210 Q-209 -242 -164 -206 L-144 -160 L141 -160 L161 -204 Q196 -247 212 -222 L226 -90 L342 189 Q353 255 312 259Z";
    g.save();g.lineCap="round";
    for(const [color,w] of [[K,16],[F,5]]) {
      g.beginPath();g.moveTo(-235,218);g.bezierCurveTo(-537,421,-343,51,-415,-43);g.lineTo(-320,-161-lift-310*sin(r));
      g.lineWidth=w;g.strokeStyle=color;g.stroke();
    }
    for(let i=0;i<16;i++) {
      const px=-404+19*sin(.3*i+t),py=231-i*(17+lift*.044);
      dot(g,K,px,py,32,12,13);dot(g,C,px-2,py-2,32,3,13);
    }
    at(g,0,22,0,1,()=>ink(g,K,shell,15));
    ink(g,K,shell,14);ink(g,R,shell);ink(g,screen(g,K),shell);
    ink(g,P,"M-306 178 L-203 -113 Q-4 -87 204 -113 L297 179Z");
    ink(g,L,"M-285 165 L-199 -109 L-158 -105 L-246 166Z M228 102 L198 -90 L266 122Z");
    ink(g,K,"M-334 190 L336 191 L340 220 L-341 212Z");
    line(g,L,4,-293,232,261,231);
    dot(g,K,0,38,172);dot(g,F,0,33,160);dot(g,R,0,33,149,4);
    at(g,0,33,-1.23*hit-.2*sin(t*3),1,()=>{
      for(let j=0;j<10;j++){
        g.rotate(.529);
        dot(g,K,0,-115,25);dot(g,B,-1,-118,20);dot(g,K,0,-120,16);
        dot(g,F,-6,-129,4);
      }
    });
    dot(g,K,0,33,77);dot(g,C,0,33,68);dot(g,screen(g,B),0,33,68);
    heart(g,0,34,41,K);heart(g,-3,31,37,P);star(g,16,19,12,F);
    ink(g,K,"M127 -55 L177 -40 L124 18 L100 4Z");dot(g,F,140,-23,8);
    at(g,0,-237-lift,r,1,()=>{
      const grip="M-355 42 Q-365 -108 -227 -134 Q0 -187 235 -130 Q370 -110 352 49 L223 40 Q212 -45 124 -47 L-109 -46 Q-200 -45 -223 37Z";
      ink(g,K,grip,16);ink(g,R,grip);ink(g,screen(g,K),grip);
      ink(g,P,"M-350 12 Q-356 -110 -204 -130 Q0 -173 232 -123 Q341 -104 346 -25 C198 -113 -203 -124 -350 12");
      ink(g,F,"M-273 -101 Q-118 -164 99 -136 Q-158 -126 -273 -79 M126 -133 Q207 -122 252 -106 L149 -119Z");
      for(const d of [-1,1])at(g,282*d,27,d*.185,1,()=>{
        rect(g,K,-92,-24,184,69);rect(g,P,-84,-16,168,41);rect(g,L,-66,-16,19,38);
        dot(g,K,0,41,95,0,25);dot(g,F,0,48,87,0,17);
        for(let i=-4;i<=4;i++)dot(g,K,i*16,48,5);
      });
      star(g,235,-112,31+22*hit,F);
    });
    g.restore();
  }

  function frames(g,t,p) {
    // Cat-eye acetate. The little pin heads also hold the legs in place.
    for(const dir of [-1,1])at(g,0,0,0,dir,()=>{
      const rim="M15 -22 Q181 -89 512 -167 Q503 -87 459 22 Q459 234 260 231 Q101 227 65 96 Q53 35 -7 33 L-7 -16Z";
      at(g,0,14,0,1,()=>ink(g,K,rim,14));
      ink(g,K,rim,14);ink(g,B,rim);ink(g,screen(g,U),rim);
      ink(g,C,"M32 -10 Q198 -90 502 -152 Q479 -13 428 -10 Q375 -75 203 -27 L41 56Z");
      ink(g,I,"M56 -3 Q218 -79 476 -125 Q346 -75 301 -75Z M88 75 Q158 275 379 162 Q295 263 176 199Z");
      ink(g,F,"M244 -69 L419 -113 L305 -69 M81 85 Q146 230 280 209 Q115 221 81 85");
      at(g,242,67,-.094,1,()=>{
        dot(g,K,0,0,190,0,124);dot(g,dir>0?P:I,0,0,176,3,108);
        ink(g,B,"M-72 105 Q76 70 148 -40 Q158 108 -72 105");
      });
      for(let i=0;i<3;i++){dot(g,K,433-26*i,-64+i*6,11);dot(g,F,431-26*i,-66+i*6,7);}
      star(g,452,-120,24+13*cos(t*4+dir)+8*p,F);
    },1);
    ink(g,B,"M-54 -34 Q0 -8 54 -34 L55 49 Q0 16 -55 49Z");
    ink(g,I,"M-53 -28 Q0 -4 52 -28 Q0 9 -53 -28");
  }

  function linen(g,W,H,t,warm) {
    const low=warm?V:U, mid=warm?R:B, high=warm?P:C;
    rect(g,mid,-.1*W,0,1.2*W,1.4*H);
    for(let i=0;i<12;i++){
      const y=H*(.39+i*.066), ripple=sin(t*.72+i*.5)*.084*H;
      g.beginPath();g.moveTo(-.1*W,y);
      g.bezierCurveTo(.4*W,y+ripple,.6*W,y-.241*H-ripple,1.1*W,y-.014*H);
      g.lineTo(1.1*W,1.4*H);g.lineTo(-.1*W,1.4*H);g.closePath();
      g.fillStyle=i%3===0?low:i%3===1?mid:high;g.fill();
      if(i%3===2){g.fillStyle=screen(g,low);g.fill();}
    }
  }

  // Print the four repeating negatives once. Only drawings are cached, never
  // a lyric or timing-dependent pose. The train uses live poses instead.
  const negatives=[];
  function still(g,index) {
    if(!negatives[index]) {
      const strip=kit.board(477,587), p=strip.getContext("2d");
      p.save();p.scale(1.5,1.5);p.translate(159,197);
      rect(p,index%2?P:I,-161,-197,322,393);
      negative(p,0,index,false);
      p.restore();
      negatives[index]=strip;
    }
    g.drawImage(negatives[index],-159,-197,318,391);
  }
  function negative(g,t,kind,live) {
    // Different compositions in the film perforations, all ink, no portraits.
    switch(kind){
      case 0:
        dot(g,F,29,0,157);
        at(g,-37,41,-.09,.55,()=>feline(g,t,false,.95,.1)); break;
      case 4:
        dot(g,F,29,0,157);break;
      case 1:
        at(g,6,-3,-.17,.71,()=>rose(g,t,.9,true)); break;
      case 2:
        rect(g,K,-178,-205,356,412);dot(g,P,0,0,143);
        at(g,0,0,-.17,.766,()=>moth(g,t,true,live?t*3.2:.26)); break;
      default:
        dot(g,F,-75,-40,189);
        at(g,12,63,.095,-.63,()=>feline(g,t,true,.13,0,false),.63);break;
    }
  }

  // Type occupies the negative space each object leaves. The same transform
  // is used for the printed surface and its live lettering during a seek.
  function stageFor(key,W,H,n,play=0) {
    const wide=W>1.17*H, alt=n%2===1;
    const box=(cx,cy,w,h,font,c,edge,angle=0,mode="print")=>
      ({x:cx*W,y:cy*H,w:w*W,h:h*H,font,c,edge,angle,mode});
    const pair=(a,b)=>box(...(wide?a:b));
    const under=(font,c,edge,a=0,mode)=>pair([.5,.789,.81,.284,font,c,edge,a,mode],[.5,.747,.882,.344,font,c,edge,a,mode]);
    const side=(left,font,c,edge,a=0,mode)=>pair([left ? .263:.737,.501,.428,.632,font,c,edge,a,mode],[.5,.736,.852,.355,font,c,edge,a,mode]);
    switch(key){
      case "titles": return under("pinyon",F,K,-.094,"sign");
      case "name": return under(alt?"any150":"pinyon",alt?K:F,alt?L:K,-.058,alt?"echo":"sign");
      case "leader":return play
        ? {...side(false,"bagel",F,K,-.08,"spoken"),from:wide?[-.49*W,0]:[0,-.40*H]}
        : side(false,"bagel",F,K,-.08,"echo");
      case "whisper":return play
        ? pair([.20,.5,.345,.72,"grace",F,K,.03,"wire"],[.5,.80,.86,.30,"grace",F,K,.03,"wire"])
        : side(true,"grace",L,K,.023,"wire");
      // Two cats. Above their backs, beside a cold shoulder or under two noses.
      case "cats":
        if(play===1)return pair([.255,.49,.42,.70,"instrument",F,K,-.02,"drift"],[.5,.235,.86,.34,"instrument",F,K,-.02,"drift"]);
        if(play===2)return pair([.5,.34,.47,.50,"bagel",F,K,-.03,"echo"],[.5,.235,.86,.32,"bagel",F,K,-.03,"echo"]);
        if(play===3)return pair([.25,.49,.40,.70,"instrument",K,L,-.05,"lean"],[.5,.80,.88,.28,"instrument",F,K,-.04,"lean"]);
        if(play===4)return pair([.5,.85,.86,.23,"bagel",F,K,-.03,"step"],[.5,.80,.88,.28,"bagel",F,K,-.03,"step"]);
        return pair([.5,.80,.80,.30,"bagel",F,K,-.03,"step"],[.5,.80,.88,.28,"bagel",F,K,-.03,"step"]);
      case "dance":
        if(play===2)return pair([.315,.47,.55,.74,"any50",K,L,.05,"kick"],[.5,.255,.9,.38,"any50",K,L,.05,"kick"]);
        if(play===1)return pair([.27,.37,.441,.56,"any50",F,K,.11,"step"],[.5,.226,.875,.309,"any50",F,K,.08,"step"]);
        return pair([.73,.37,.441,.526,"any50",F,K,-.156,"step"],[.5,.226,.875,.309,"any50",F,K,-.08,"step"]);
      case "bed":return play
        ? pair([.5,.755,.84,.38,"instrument",F,K,.025,"lie"],[.5,.70,.86,.40,"instrument",F,K,.025,"lie"])
        : pair([.5,.72,.78,.36,"instrument",F,K,-.085,"climb"],[.5,.69,.84,.38,"instrument",F,K,-.085,"climb"]);
      case "lenses":return under("any150",K,F,.05,"echo");
      case "heart":return play===1&&wide
        ? box(.5,.5,.42,.62,"instrument",F,K,-.03,"topple")
        : side(play===2,"instrument",F,R,.03,"topple");
      case "cameo":return side(true,"instrument",K,L,-.072,"drift");
      case "pair":return pair([.5,.51,.70,.44,"pinyon",F,K,-.075,"sign"],[.5,.51,.92,.36,"pinyon",F,K,-.075,"sign"]);
      case "card":return box(.5,.501,.777,wide ? .403:.212,"bagel",K,F,-.09,"ransom");
      case "sheet":return pair([.547,.499,.792,.359,"any100",F,K,-.089,"cut"],[.5,.514,.89,.241,"any100",F,K,-.089,"cut"]);
      case "facade":return box(.50,.50,.811,wide ? .336:.263,"any50",K,L,0,"shutter");
      case "train":return pair([.5,.27,.87,.337,"any150",F,B,.01,"speed"],[.5,.295,.88,.338,"any150",F,B,.01,"speed"]);
      case "tricolour":return side(play===1,"grace",B,F,-.117,"stamp");
      case "leaving":return side(true,"instrument",F,K,-.044,"drift");
      default:return under("grace",F,K);
    }
  }
  function scene({W,H},words,{shot:s,until=s.until}) {
    const key=s.scene, play=s.play||0, wide=W>1.17*H, from=s.from||0, end=until??from+4;
    const take=s.n??s.visit??0, alt=take%2===1, size=min(H,W/1.15)/1000;
    const lensText=key==="lenses" && words.length>1 && words.length<=4 && words.every(w=>text(w).length<14);
    // The glasses drop in and touch down a fifth of the way through their bounce.
    // With a word due sooner than that, the shot opens that much further along.
    const land=lensText ? max(0,.2-max(0,min(...words.map(w=>w.start))-from)/.62) : 0;
    function glasses(g,t,fn) {
      const tilt=sin(t*1.65), pulse=wave(t-from);
      // Stack two macro views on a phone. Each centres its own lens so the
      // visible type is the same size as the desktop composition.
      if(lensText && H/W>1.31) {
        for(const d of [-1,1]){
          const k=min(W/438,H/928)*(1+.018*pulse);
          at(g,W*.5,H*(.5+.244*d),d*.106+tilt*.035,k,()=>{
            g.translate(-242*d,-67);fn(d);
          });
        }
        return;
      }
      const k=size*(lensText?min(W/1130/size,1.97):(wide?1.212:.99))*(1+.032*pulse);
      at(g,W*.5,H*(lensText ? .495:wide ? .34:.392)-H*.9*(1-bounce((t-from)/.62+land)),.055+tilt*.027,k,()=>fn(0));
    }
    const box=stageFor(key,W,H,take,play);
    const leaving=key==="leaving", title=key==="titles"&&!words.length;
    const start=leaving?(s.departure??from):from, stop=leaving?(s.stop??end):end;
    const span=max(.01,stop-start);
    const time=t=>clamp((t-start)/span);
    function beat(t){
      let z=0;
      for(const w of words)if(t>=w.start && t<w.start+.56)z=max(z,sin(min(PI,(t-w.start)*8))*exp(-3.9*(t-w.start))*1.93);
      return z;
    }
    // The word a shot turns on, and how long after it's sung. Without one, the last word.
    const turn=words.find(w=>/\b(dead|hell|france|love|dance)\b/i.test(text(w)))||words.at(-1);
    const since=t=>turn ? t-turn.start : t-start-span*.45;
    // Everything drifts closer while it's sung. Her eye and the lenses swallow the picture, if the singing leaves time.
    const sung=max(start,...words.map(w=>w.end)), spare=end-sung;
    const through=words.length && spare>.5 && (key==="name"||lensText) ? min(.5,spare-.1) : 0;
    const focus=key==="name" ? [W*.5,H*(wide ? .369:.389)] : H/W>1.31 ? [W*.5,H*.744] : [W*.5+.2*size*1000,H*.5];
    function camera(g,t) {
      const u=time(t), q=through ? clamp((t-end+through)/through) : 0, z=(1+.045*u)*15**(q*q);
      const roll=(take%2?-1:1)*(.011-.022*u)*(words.length?1:1.6);
      const cx=words.length&&!lensText&&q===0 ? box.x : W*.5, cy=words.length&&!lensText&&q===0 ? box.y : H*.5;
      const x=through ? focus[0]*smooth(q*3)+W*.5*(1-smooth(q*3)) : cx, y=through ? focus[1]*smooth(q*3)+H*.5*(1-smooth(q*3)) : cy;
      g.translate(x,y);g.rotate(roll*(1-q));g.scale(z,z);g.translate(-x,-y);
    }
    function art(g,t) {
      const u=time(t), a=max(0,t-start), hit=beat(t), pulse=wave(a), tilt=sin(t*1.65), arrive=1-ease(a/.53);
      const canvas=(color)=>rect(g,color,-W,-H,3*W,3*H);
      const weave=(color)=>rect(g,screen(g,color),-W*.1,-H*.1,W*1.2,H*1.5);
      const unit=(x,y,f,k=1,r=0)=>at(g,x*W,y*H,r,size*k,f);
      // The thing itself makes an entrance: [from x, from y, turned by, scale it starts at, seconds].
      const prop=(way,x,y,f,k=1,r=0)=>{
        const [dx,dy,dr,z,long=.5]=way, e=back(a/long), o=1-e;
        unit(x+dx*o,y+dy*o,f,k*(z+(1-z)*e),r+dr*o);
      };
      const spikes=(x,y,col,k=1)=>{
        unit(x,y,()=>{
          for(let j=0;j<29;j++){
            g.rotate(TAU/29);
            ink(g,col,j%2?"M-14 -265 L-47 -1789 L25 -1789 Z":"M0 -240 L-112 -1900 L14 -1900 Z");
          }
        },k,t*.028);
      };
      g.save();g.globalCompositeOperation="source-over"; g.lineJoin="round";
      const finish=()=>{g.restore();grain(g,W,H);g.restore();};
      g.save();camera(g,t);
      // Instrumental inserts are scored even with no words. All three are
      // close-ups of moving details from the verses, framed for the full glass.
      if(s.interlude!=null && !words.length && !s.place){
        const shot=s.interlude%3;
        canvas([K,P,B][shot]);
        if(shot===0){
          unit(.5,.5,()=>{
            disc(g,a,636+124*ease(u));
            for(let j=0;j<21;j++) {
              const x=222*cos(TAU*j/21+a*.61),y=222*sin(TAU*j/21+a*.61);
              star(g,x,y,8+j%4*4,F,j);
            }
          },1,-.17);
        } else if(shot===1) {
          spikes(.5,.5,V);
          unit(.5,.5,()=>flower(g,a,.42+sin(a*3)*.4,.03),1+smooth(u)*.53,.73*u);
        } else {
          unit(.5,.5,()=>{
            dot(g,P,0,0,233);dot(g,screen(g,K),0,0,233);
            eye(g,t,.73*sin(2*t),1-smooth(abs(u-.62)*9),false,true);
          },1.42+.18*u,-.08);
        }
        finish();return;
      }
      switch(key) {
        case "titles":
        case "leaving": {
          const out=leaving, shift=out?smooth(span>9 ? (u-.10)/.38:(u-.24)/.61):1-smooth(a/.81);
          canvas(K);
          const cx=out?(wide ? .75:.50):.50, cy=wide ? .451:.35;
          if(!out) {
            for(const dir of [-1,1]) {
              rect(g,dir<0?V:U,dir<0?-W*.1:W*.5,-H*.1,W*.6,H*1.5);
              rect(g,screen(g,K),dir<0?-W*.1:W*.5,-H*.1,W*.6,H*1.5);
              unit(.5,cy,()=>{
                for(let j=0;j<12;j++){
                  const x=dir*(386+360*noise(78+j)), y=-367+660*noise(13+j);
                  star(g,x,y,10+7*sin(t*3+j),dir<0?L:I);
                }
              });
            }
          }
          unit(cx,cy,()=>{
            if(out) {
              dot(g,B,0,0,397);dot(g,screen(g,K),0,0,397);
              for(let j=0;j<6;j++)dot(g,C,0,0,412+j*10,1.3);
              g.save();g.beginPath();g.arc(0,0,397,0,TAU);g.clip();
              at(g,1,71,-.03,.921,()=>{
                const fade=smooth(shift*2.35);
                if(fade>0){g.save();g.globalAlpha=fade;ink(g,K,coat);ink(g,K,head);g.restore();}
                at(g,shift*994,-shift*19,0,1,()=>feline(g,t,false,smooth(u*4),0,false));
                charm(g,t,hit,1.24);
              });
              g.restore();
            } else {
              const reach=235+115*shift+10*cos(3*u)+(s.place?0:85*smooth((u-.59)/.41));
              dot(g,F,0,0,373);dot(g,F,0,0,386,3);
              dot(g,L,0,0,404+6*sin(3*t),1.6);
              if(!wide){dot(g,L,0,0,504,2);g.beginPath();g.arc(0,0,504,0,TAU);g.clip();}
              for(const d of [-1,1]){
                const closed=smooth((u-(d<0 ? .18:.22))/.17)*(1-smooth((u-(d<0 ? .52:.79))/.12));
                at(g,reach*d,2+sin(t*1.28+d)*5,d*-.025,-d,()=>feline(g,t,d>0,closed,hit),1);
              }
              star(g,0,-13,8+6*sin(u*PI),K);
              heart(g,0,-153+20*tilt,33+12*tilt,R,.13*tilt);
            }
          },wide?1.012:1.04);
          if(out && u>.88 && s.final!==false && stop-ending>2.6){g.globalAlpha=smooth((u-.88)/.12);canvas(K);g.globalAlpha=1;}
          break;
        }
        case "cats": {
          const paper=(y)=>{if(!wide&&words.length){torn(g,-W*.1,H*y,W*1.2,H*.6,K,57);line(g,L,H*.003,-W*.1,H*(y+.02),W*1.1,H*(y+.02));}};
          const near=back(a/.6);
          if(play===1) { // one of them, and a lot of sky
            canvas(U);weave(K);
            unit(wide ? .74:.5,wide ? .52:.66,()=>{
              for(let j=0;j<40;j++)star(g,(noise(j+9)-.62)*2300,(noise(j+70)-.55)*1500,7+12*noise(j+5)+5*sin(j+2*t),j%4?I:L);
              dot(g,F,0,-20,430);dot(g,screen(g,I),0,-20,430);
              dot(g,F,0,-20,452,3);
            },wide?1:1.1);
            const far=1.32-.42*smooth(u);
            unit(wide ? .745:.5,1,()=>at(g,20,-610,0,1,()=>feline(g,t,false,smooth((u-.55)/.1),hit*.5)),(wide ? .86:1.15)*far*(.8+.2*near));
          } else if(play===2) { // back to back, and the gap grows
            const edge=W*.5;
            rect(g,B,-W,-H,W+edge,3*H);rect(g,R,edge,-H,2*W,3*H);weave(K);
            const gap=(wide ? .325:.235)+.05*u, y=wide ? .60:.715;
            for(const d of [-1,1])unit(.5+d*(gap*near),y,()=>at(g,0,0,0,d,()=>feline(g,t+d,d>0,d>0?1:smooth((u-.4)/.1)*(1-smooth((u-.8)/.1)),hit),1),wide?1:1);
          } else if(play===3) { // a cold shoulder, and one look back
            canvas(alt?I:P);spikes(wide ? .74:.5,wide ? .5:.33,alt?C:R);
            const peek=s.peek ? smooth((since(t)-.05)/.12) : 0;
            unit((wide ? .735:.53)+.5*(1-near),wide ? .50:.345,()=>{
              dot(g,F,40,-40,wide?440:430);dot(g,screen(g,I),40,-40,wide?440:430);
              at(g,0,0,-.05+.03*tilt-.05*(1-peek),1,()=>feline(g,t,true,1-.75*peek,hit));
            },(wide?1.16:1.1)*(1+.05*u));
            paper(.63);
          } else { // nose to nose, or, at the end, each their own way
            const part=play===4, go=part ? smooth((u-.5)/.5)**1.4 : 0, flip=part ? cos(PI*smooth((u-.36)/.1)) : 1;
            canvas(part?V:L);
            if(part)rect(g,U,W*.5,-H,2*W,3*H);weave(part?K:P);
            unit(.5,wide ? .43:.36,()=>{
              const lift=part&&wide&&words.length ? 1:0; // leaves the last words a dark floor
              dot(g,F,0,-90*lift,400-100*lift);dot(g,part?L:K,0,-90*lift,418-100*lift,4);
              for(const d of [-1,1]){
                const reach=236+300*(1-near)-7*hit+5*sin(1.6*t)+go*1500;
                const shut=smooth((u-(d<0 ? .30:.36))/.07)*(1-smooth((u-(d<0 ? .62:.74))/.07));
                at(g,reach*d,0,d*(-.02+.02*hit),-d*(abs(flip)<.03 ? .03:flip),()=>feline(g,t,d>0,shut,hit),1);
              }
              if(part)at(g,0,-178+1500*clamp((u-.5)/.5)**2,1.2*go,1,()=>heart(g,0,0,40+5*tilt,R));
              else heart(g,0,-178-30*hit,34+30*hit+8*sin(t*3),R,.1*tilt);
            },wide?1.03:.95);
            paper(.63);
          }
          break;
        }
        case "name": {
          canvas(alt?L:B);
          const cx=.5,cy=wide ? .369:.389;
          prop([0,0,-.25,.55],cx,cy,()=>{
            const arc=alt?P:K;
            for(let j=0;j<6;j++)dot(g,arc,0,0,226+14*j+9*tilt,3,226+14*j+9*tilt);
            for(let j=0;j<46;j++){
              const r=268+72*noise(j)+11*sin(t*4+j*.48);
              at(g,0,0,TAU*j/46+t*.033,1,()=>{
                if(j%6===0)star(g,0,-r,15,F);else line(g,alt?B:L,j%2?3:6,0,-248,0,-r);
              });
            }
            dot(g,alt?C:P,0,0,245); dot(g,screen(g,K),0,0,245);
            const blink=1-smooth(abs(a-.23)/.17)*smooth(abs(u-.77)/.06);
            eye(g,t,.46*sin(t*2.35)+.21*hit,blink,alt,alt);
          },(wide?1.313:1.40)*(1+.04*hit+.037*pulse),-.105+.03*tilt);
          break;
        }
        case "leader": {
          canvas(alt?B:R);
          const x=wide ? .254:.5,y=wide ? .49:.334;
          spikes(x,y,alt?U:V);
          prop([wide?-.5:0,wide?0:-.5,-.5,.9],x,y,()=>{
            dot(g,L,0,0,383);dot(g,screen(g,R),0,0,383);
            lips(g,t,min(1,hit));
            for(let i=0;i<3;i++)star(g,336+35*i,46-i*71,12+23*hit+7*cos(t*3+i),F);
          },wide?1.065:1.29,-.225+.1*hit+.022*tilt);
          break;
        }
        case "dance": {
          if(play===2) { // one shoe, and it isn't dancing. Every word gets the toe.
            canvas(alt?I:L);spikes(wide ? .80:.62,wide ? .62:.72,alt?C:P,.9);
            const swing=beat(t)*.34, last=smooth((t-sung)/.16);
            prop([.5,.2,.9,1],(wide ? .84:.60)-.05*swing-.10*last,wide ? .66:.79,()=>{
              at(g,0,0,-.34-swing-.5*last,-1,()=>heel(g,!alt,t),1);
            },wide?1.95:2.1);
            break;
          }
          canvas(alt?R:B);weave(K);
          const from=play===1, lone=s.lone, x=wide ? (from ? .733:.267):.49,y=wide ? .79:.764;
          prop([0,.55,0,1,.45],x,y,()=>{
            at(g,0,0,-.041,1,()=>disc(g,t,wide?806:672),.33);
            const cycle=t*5;
            for(const i of lone?[0]:[1,0]){
              const step=sin(cycle+i*PI), h=max(0,step)**2;
              const px=(i?139:lone?0:-106)+39*h*sin(cycle*2.7),py=i?-15:75;
              dot(g,i?U:V,px,py,206-40*h,0,24);
              at(g,px,py,0,1,()=>{
                at(g,0,-13-h*154-16*hit,.054-h*.23+hit*.043,(i?-1.03:1.03)*(from?-1:1),()=>heel(g,!!i,t),1.27);
                if(step<-.4)for(let k=0;k<4;k++)line(g,F,4,-222-25*k,-24+11*k,-245-37*k,-32+12*k);
              });
            }
            star(g,-216,-353-40*tilt,39+14*sin(t*5),F);
          },wide ? .999:1.21,.021*sin(t));
          break;
        }
        case "pair": {
          const loose=play===1;
          canvas(loose?V:K);
          unit(.50,.50,()=>{
            for(let i=0;i<7;i++)dot(g,i%2?B:loose?R:V,0,0,317+i*21+25*sin(t+i*.3),2,298+i*10);
            heart(g,0,-18,260+31*hit,loose?K:R,.07*tilt);
            at(g,0,-18,.07*tilt,(260+31*hit)/96,()=>ink(g,screen(g,K),"M0 85 C-20 58 -96 19 -96 -31 C-96 -86 -33 -107 0 -53 C33 -107 96 -86 96 -31 C96 19 20 58 0 85"));
            tails(g,t,hit,loose ? .12+1.7*smooth((u-.12)/.8) : .1+1.9*(1-ease(a/(words.length?1.1:span*.6))));
          },wide?1.13:1.074);
          break;
        }
        case "cameo": {
          canvas(alt?I:L);
          prop([0,0,-1.1,.35,.7],wide ? .756:.495,wide ? .502:.331,()=>{
            dot(g,K,0,0,401);dot(g,F,0,0,415,4);
            flower(g,a,hit,take*.61);
            for(let j=0;j<6;j++)star(g,418*cos(1.047*j+.37),412*sin(1.047*j+.37),21+13*sin(3*t+j),K);
          },(wide?1.008:1.108)*(1+.081*pulse),-.12+.11*tilt);
          break;
        }
        case "heart": {
          canvas(alt?V:K);
          const apart=play===1&&wide, rip=s.breaks||alt ? bounce(since(t)/.5)*(since(t)>0) : 0;
          const x=apart ? .5:wide ? (play===2 ? .725:.275):.498,y=wide ? .51:.323;
          prop([0,0,.5,1.7,.42],x,y,()=>{
            if(!apart)for(let i=0;i<19;i++){const ho=(i-9)*45;line(g,alt?R:V,i%3?2:6,-361,ho,351,ho);}
            tornHeart(g,t,apart ? 3.7+5*max(0,W/(1780*size)-1)+.2*tilt+.75*rip : rip*(1+.12*u)+.07*hit,!apart);
          },(wide ? apart ? .95:.70:.84)*(1+.078*hit),(apart?0:-.156)+.05*tilt*(apart ? .4:1));
          break;
        }

        case "whisper": {
          if(play===1) { // what she's staring at stares back from the middle of the dial
            canvas(B);weave(K);
            prop([0,.9,.3,1],wide ? .715:.5,wide ? .46:.335,()=>{
              for(let i=0;i<5;i++)dot(g,i%2?C:P,0,0,180+((a*150+i*120)%600),4);
              phone(g,t,hit*.5);
              at(g,0,33,-.05,.235,()=>{dot(g,K,0,0,330);eye(g,t,wide?-.9+.3*tilt:.3*tilt,1-smooth(abs(u-.55)*16),true);});
            },wide?1.42:1.15,.05+.02*tilt);
            break;
          }
          canvas(U);weave(C);
          const x=wide&&words.length ? .747:.5,y=wide||!words.length ? .50:.31;
          prop([0,-.8,-.3,1,.42],x,y,()=>{
            for(let i=0;i<6;i++)dot(g,i%2?P:B,0,0,100+((a*205+i*86)%515),i%2?4:19);
            dot(g,P,0,0,329);
            // With nobody left to answer it rings in bursts.
            const ring=words.length ? hit : max(0,sin(a*2.6))*(.55+.45*sin(a*47));
            at(g,0,73,-.081+.032*ring,.96,()=>phone(g,t,ring));
            for(let j=0;j<3;j++)at(g,215,-223,-.48+j*.44,1,()=>line(g,F,8,0,-55,0,-108-63*ring));
          },(wide ? .919:1.048)*(words.length?1:1.15),-.092+.015*tilt);
          break;
        }
        case "lenses": {
          canvas(alt?I:P);
          if(lensText && H/W>1.31)at(g,W*.5,H*.497,.067,1,()=>torn(g,-W,0,W*2,H,alt?P:I,89));
          glasses(g,t,which=>{
            frames(g,t,hit);
            for(const i of [-1,1]){
              if(which && which!==i)continue;
              const x=i*242, y=67;
              at(g,x,y,-.094*i,.498,()=>{
                if(lensText){
                  dot(g,K,0,0,336,0,161);dot(g,i===1?P:C,0,0,328,4,152);
                  ink(g,"#ffffff40","M-294 -47 Q-224 -131 -43 -134 Q-210 -110 -294 -47");
                  return;
                }
                dot(g,L,0,0,320,0,164);
                eye(g,t,.55*sin(t*1.3)+.19*hit,1-smooth(abs(u-(i>0 ? .46:.57))*14),i===1);
              });
            }
            star(g,450,-97,62+hit*27,F,.04);star(g,-400,-66,32+19*tilt,F);
          });
          break;
        }
        case "bed": {
          canvas(K);
          const moon=alt?P:I;
          unit(.5,(wide ? .34:.32)+(play?0:.16*(1-ease(a/1.6))),()=>{
            for(let j=0;j<49;j++){
              const x=(noise(j+44)-.5)*2048,y=(noise(j+202)-.5)*1210;
              star(g,x,y,8+14*noise(j+55)+6*sin(j+2*t),j%3?I:L);
            }
            dot(g,moon,0,0,246);
            dot(g,K,101+63*tilt,-52,211);
            at(g,46*sin(t*1.63),-20+35*cos(3*t),.26*tilt,1,()=>moth(g,t,alt,t*4.42));
          },wide?1:1.39,-.24+.04*tilt);
          // The torn edge of the linen is the horizon.
          g.save();g.beginPath();g.moveTo(-2,H);
          for(let j=0;j<=155;j++){
            const q=j/155;
            g.lineTo(q*W,(.516+.057*sin(7*q+t*.66)+.038*sin(12*q+t)+.014*noise(j))*H);
          }
          g.lineTo(W*1.1,H*.55);g.lineTo(W*1.1,H*1.4);g.lineTo(-W*.1,H*1.4);g.lineTo(-W*.1,H*.55);g.clip();
          rect(g,B,-W*.1,0,W*1.2,H*1.4);
          linen(g,W,H,t,alt);
          g.restore(); break;
        }
        case "sheet": {
          canvas(alt?R:B);weave(K);
          const panel=wide?max(W/4.15,H*.41):W*.523;
          at(g,W*.5,H*.5,.135,panel/408,()=>{
            for(let i=-3;i<=3;i++){
              const x=i*432+(wide?0:199);
              if(abs(x)*panel/408>W*.5+panel*.59+H*.08) continue;
              const travel=(a*172+83*i+270*arrive)*(i%2?-1:1);
              const row=floor(travel/402), shift=travel-row*402;
              at(g,x,shift,0,1,()=>{
                rect(g,K,-206,-2050,412,4100);
                perforate(g,411,3800,alt?L:C);
                for(let j=-4;j<=4;j++){
                  if(abs((j*402+shift)*panel/408)>H*.68+panel)continue;
                  const frame=((j-row+i+(alt?1:0))%4+4)%4, gone=alt&&!frame&&u>.25;
                  at(g,0,j*402,0,1,()=>still(g,gone?4:frame));
                }
              });
            }
          });
          if(words.length)at(g,box.x,box.y,box.angle,1,()=>{
            torn(g,-W*.75,-box.h*.58,1.5*W,box.h*1.16,K,92);
            line(g,L,H*.004,-W*.65,-box.h*.50,W*.65,-box.h*.50);
          });
          break;
        }
        case "card": {
          // A cropped mouth physically opens past the torn strips.
          canvas(alt?I:L);
          at(g,W*.5,H*.497,box.angle,W/900,()=>{
            const breath=wave(a)*.11+.086*hit+.011*sin(4*t), open=.25+.75*back(a/.4);
            const k=(wide ? .859:1.55)*(1+breath);
            at(g,0,0,0,1,()=>{
              const outline="M-490 0 C-311 -63 -198 -290 0 -186 C194 -287 335 -72 490 0 C260 38 283 243 -9 239 C-217 238 -265 80 -490 0";
              ink(g,R,outline);ink(g,screen(g,V),outline);
              ink(g,P,"M-418 -17 Q-147 -249 -9 -158 Q128 -249 352 -66 Q223 -121 51 -95 Q-156 -127 -418 -17");
              ink(g,P,"M-300 62 Q0 168 292 57 Q35 316 -300 62");
              for(let i=0;i<34;i++){
                const x=-234+i*14;
                line(g,R,2,x,89-21*(x/219)**2,x*1.1,147+noise(i)*32-79*(x/219)**2);
              }
              ink(g,L,"M-194 127 Q-65 193 30 157 Q-58 207 -194 127 M-208 -150 Q-137 -224 -35 -172 Q-133 -187 -208 -150");
              ink(g,K,"M-489 0 Q-266 -152 -11 -109 Q214 -164 489 0 Q31 232 -489 0");
              star(g,127,144,26+hit*21,F);star(g,198,120,14,F);
            },k*open);
          });
          break;
        }
        case "facade": {
          canvas(K);
          const w=wide?max(.216*W,.37*H):.58*W;
          for(let i=-3;i<=3;i++)for(const d of [-1,1]){
            const j=i*11+d,calm=.25+.75*smooth(.5+.5*cos(j+(words.length?4:1.6)*t));
            // Nobody's paying: the blinds come down one after another.
            const q=calm*(play||!words.length ? 1-smooth((u*1.25-noise(j+3)*.9)/.12) : smooth(a/.5-noise(j)*.5));
            const x=W*.5+i*w+sin(t*.72)*w*.16, y=H*(.5+d*(!words.length ? .25:wide ? .35:.338));
            const h=H*(!words.length ? .52:wide ? .344:.395);
            if(x<-w||x>W+w)continue;
            at(g,x,y,0,1,()=>{
              crop(g,-w*.464,-h/2,.928*w,h);rect(g,j%3?P:B,-w,-h,2*w,2*h);
              if(i%2)at(g,0,.24*h,.04*tilt,d*w/879,()=>feline(g,t,d>0,q,hit,false),w/879);
              else at(g,0,h*.02,0,w/773,()=>eye(g,t,.6*sin(j+t),q*.94,d===1));
              rect(g,K,-w,-h*.5,2*w,.39*h*(1-q));
              line(g,K,6,-w*.47,0,w*.47,0);
              for(const m of [-1,1])line(g,K,6,m*w*.35,-h,m*w*.35,h);
            });
          }
          if(words.length)rect(g,play?I:L,-W*.1,H*.5-box.h*.55,W*1.2,box.h*1.1);
          break;
        }
        case "train": {
          canvas(alt?P:B);
          const h=wide?H*.537:H*.403, w=h*1.28;
          const rail=H*(words.length ? (wide ? .735:.71) : .5);
          for(let j=0;j<14;j++)line(g,j%3===0?I:K,H*(.001+.001*j),-W*.1,rail+(j-2)*h/11,W*1.1,rail+(j-2)*h/11);
          const speed=(.42*a+.092*a*a+arrive*.5);
          for(let i=-2;i<W/w+2;i++){
            const q=i+floor(speed), x=(i+.45-speed%1)*w;
            if(x<-w||x>W+w)continue;
            at(g,x,rail,0,w/550,()=>{
              rect(g,K,-274,-195,548,378);rect(g,F,-249,-163,498,315);
              crop(g,-237,-151,474,291);rect(g,q%2?L:I,-240,-152,480,300);
              dot(g,q%2?R:B,164,1,180);
              at(g,-36,27,-.11,1.22,()=>negative(g,t,words.length?(q%4+4)%4:q%3===1?0:4,true));
              for(let j=0;j<4;j++)line(g,"#fff4e466",j===1?26:6,-117+j*32,-160,-314+j*32,160);
            });
          }
          break;
        }
        case "tricolour": {
          canvas(F);
          const flip=play===1&&wide;
          prop([0,0,-.55,1.9,.38],wide ? (flip ? .731:.269):.5,wide ? .497:.32,()=>{
            rect(g,K,-373,-420,746,840);
            for(const d of [-1,1]){
              for(let i=-8;i<=8;i++)dot(g,F,i*44,420*d,13);
              for(let i=-9;i<=9;i++)dot(g,F,373*d,i*44,13);
            }
            rect(g,P,-331,-377,662,754);rect(g,B,-331,-377,267,754);
            rect(g,F,-99,-377,194,754);
            g.save();crop(g,-319,-361,638,722);
            if(play===1) { // she has left the stamp too
              dot(g,F,-20,10,250);at(g,-54,107,-.037,1.064,()=>{ink(g,K,coat);ink(g,K,head);charm(g,t,hit,1.1);});
            } else at(g,-54,107,-.037,1.064,()=>feline(g,t,false,smooth(u*1.64),hit,true));g.restore();
            const mark=clamp(since(t)/.16);
            if(mark>0)at(g,203,164,.22+.5*(1-mark),(3-2*ease(mark))*(1+.12*wave(since(t)-.16)),()=>{
              for(let j=0;j<4;j++)dot(g,K,0,0,157-j*13,j===1?8:3);
              for(let j=0;j<4;j++){
                g.beginPath();g.moveTo(117,-47+j*33);
                g.bezierCurveTo(194,-93+j*33,257,-4+j*33,378,-66+j*33);g.lineWidth=7;g.strokeStyle=K;g.stroke();
              }
              heart(g,0,0,68,K);
            });
          },wide ? .956:1.04,(flip?-1:1)*.132+.052*tilt);break;
        }
      }
      finish();
    }

    const ending=max(start,...words.map(w=>w.end));
    const fin=leaving && s.final!==false && stop-ending>2.6 ? (stop-start>9&&!words.length ? stop-5.4 : ending+min(1.48,(stop-ending)*.4)) : Infinity;
    const run=title?[{text:s.title||"Louise",start:from,end}]:words;
    let setting,credit,finish,optics;
    function lyrics(g,t) {
      const age=t-from;
      g.save();camera(g,t);g.textAlign="left";g.textBaseline="alphabetic";g.lineJoin="round";
      if(t>=fin) {
        const f=wide?{x:W*.273,y:H*.496,w:W*.392,h:H*.44}:{x:W*.5,y:H*.742,w:W*.74,h:H*.241};
        finish??=typeset(g,[{text:"FIN",start:fin,end:stop}],{...f,font:"instrument",c:F,edge:K,angle:0,mode:"drift"});
        g.globalAlpha=1-smooth((t-stop+.66)/.66); finish(g,t,0);
      } else if(lensText) {
        const mid=Math.ceil(run.length/2);
        glasses(g,t,which=>{
          optics??=[run.slice(0,mid),run.slice(mid)].map((part,i)=>{
            const d=i*2-1;
            return typeset(g,part,{x:242*d,y:67,w:252,h:100,font:"instrument",c:i?L:I,edge:K,angle:-.094*d,mode:"drift"});
          });
          for(const [i,lens] of optics.entries())if(!which||which===2*i-1)lens(g,t,beat(t));
        });
      } else if(run.length){
        setting??=typeset(g,run,{...box,turn,stop:end,floor:H,wall:W});
        setting(g,t,beat(t));
      }
      if(title && age>.27) {
        credit??=typeset(g,[{text:s.artist||"TV Girl",start:from+.27,end}],
          {x:.5*W,y:wide ? .173*H:.098*H,w:wide ? .124*H:.42*W,h:.073*H,font:"grace",c:wide?K:F,edge:wide?F:K,angle:-.05,mode:"wire"});
        credit(g,t,0);
      }
      g.restore();
    }
    const draw=(g,t)=>{art(g,t);lyrics(g,t);};
    return Object.assign(draw,{art,lyrics});
  }

  // Solve the breaks at 100 em pixels using the actual ink extents. Words
  // don't move to a new line as the sentence fills in. Rebuild on a font load
  // or Studio replan, never write back to the lyric store.
  const splitter=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
  function typeset(g,words,b) {
    const {font,mode,c,edge}=b, script=font==="pinyon", block=/^any/.test(font);
    const family='100px "'+font+'", "signs", sans-serif';
    g.font=family;
    const pieces=words.map((word,i)=>{
      const s=text(word), m=g.measureText(s), w=m.width;
      const a=m.actualBoundingBoxAscent||74,d=m.actualBoundingBoxDescent??21;
      const letters=word.run||word.over?Array.from(splitter?splitter.segment(s):s,l=>l.segment??l):null;
      const due=letters?.map((_,k)=>kit.lag?kit.lag(word,k):0);
      const gap=words[i-1]?.space===false?0:(script?19:mode==="ransom"?29:21);
      return {word,i,s,w,a,d,gap,letters,due,left:m.actualBoundingBoxLeft??0,right:m.actualBoundingBoxRight??w};
    });
    const grow=script||mode==="ransom"?1:block||font==="bagel"?1.75:font==="instrument"?1.5:1.35;
    let best;
    const pad=mode==="ransom"?28:mode==="step"?18:mode==="wire"?15:script?12:mode==="echo"?11:mode==="cut"?13:7;
    for(let n=1;n<=min(6,pieces.length);n++){
      const rows=[];let pos=0;
      for(let j=0;j<n;j++){
        const rem=pieces.slice(pos), ideal=rem.reduce((v,p,k)=>v+p.w+(k?p.gap:0),0)/(n-j);
        let q=0,up=0,down=0;const items=[];
        do {
          const e=pieces[pos],space=items.length?e.gap:0;
          if(items.length && n-j>1 && (pieces.length-pos<=n-j-1 || abs(q-ideal)<abs(q+space+e.w-ideal)))break;
          items.push({...e,x:q+space});q+=space+e.w;
          pos++;up=max(up,e.a);down=max(down,e.d);
        }while(pos<pieces.length);
        const first=items[0],last=items.at(-1), l=-first.left,r=last.x+last.right;
        rows.push({items,up,high:max(57,up+down),cx:(l+r)*.5,w:r-l});
      }
      // Short rows are set bigger, to about the width of the longest.
      const width=max(...rows.map(r=>r.w));let height=-pad,inked=0;
      for(const r of rows){r.r=min(grow,width/max(1,r.w));r.y=height+pad+r.up*r.r;height+=r.high*r.r+pad;inked+=r.r*r.w;}
      const k=min(b.w/max(1,width+pad*2),b.h/max(1,height+pad*2));
      const score=k*inked/rows.reduce((v,r)=>v+r.w,0)*(1-.038*(n-1))*(n>1 && rows.at(-1).w<width*.24 ? .87:1);
      if(!best||best.score<score)best={rows,score,k,height};
    }
    const {k,height,rows}=best;
    // Kicked off the picture once it's all sung, when there's time for that.
    const last=max(...words.map(w=>w.end)), fling=mode==="kick"&&b.stop-last>.55 ? last+.12 : Infinity;
    return (g,t,hit)=>{
      const drift=mode==="drift"||mode==="climb"||mode==="lie"||mode==="lean",jump=mode==="step",print=mode==="ransom",run=mode==="speed";
      const rock=wave(t-words[0].start);
      const rot=b.angle+(mode==="stamp"?rock*.1:drift ? .01*sin(t):0);
      at(g,b.x,b.y,rot,k,()=>{
        g.font=family;
        if(script && words.length===1 && words[0].end-words[0].start>.4 && !words[0].run && !words[0].over) {
          const wipe=ease((t-words[0].start)/min(.46,(words[0].end-words[0].start)*.68));
          const l=best.rows[0].w+.001;
          if(wipe<1)crop(g,-.65*l,-height, l*(.28+1.02*wipe),height*2.2);
        }
        for(const [j,row] of rows.entries()){
          const y=row.y-height*.5;
          for(const [h,p] of row.items.entries()) {
            const dt=t-p.word.start;
            if(dt<0)continue;
            let s=p.s;
            if(p.letters){
              let count=0;while(count<p.due.length&&p.due[count]<=dt+1e-8)count++;
              if(!count)continue;
              s=p.letters.slice(0,count).join("");
            }
            const enter=1-ease(dt/.284), spring=wave(dt);
            const R=row.r, x=(p.x-row.cx+p.w/2)*R, step=(h+j)%2?-1:1;
            const room=max(0,b.w/(2*k)-x-p.w*R/2);
            let dx=run?enter*min(83,room):mode==="cut"?step*enter*12:script?-14*enter:0;
            let dy=jump?(rows.length===1?-32*spring+7*step*hit:-9*spring+2*step*hit):drift?(4*sin(t*1.5+p.i*.6)+13*enter):mode==="wire"?5*sin(t*4+p.i*.9):print?step*29*enter:mode==="topple"?0:8*enter;
            let angle=print ? .038*step+.16*spring:jump ? .025*spring:0, grown=1, hinge=0;
            if(mode==="climb")dy=min(dy+70*(1-back(dt/.42)),max(0,(b.floor-b.y)/k-y-x*sin(rot)-abs(p.w*R/2*sin(rot))-p.d*R-12)); // pulls itself up
            else if(mode==="lie"){angle=-min(1.15,210/(p.w*R),max(0,b.x/k+x-p.w*R/2)/(p.a*R))*(1-bounce(dt/.55));hinge=1;} // lies down, from as far up as there's room for
            else if(mode==="lean")dx-=26*(1-back(dt/.4));
            else if(mode==="spoken"){const q=1-ease(dt/.36);dx+=(b.from[0]/k-x)*q;dy+=(b.from[1]/k-y)*q;grown=1-.82*q;angle=step*.3*q;}
            else if(mode==="topple"){
              const o=1-back(dt/.3);grown=1+min(.5,2*max(0,min(b.x/k+x,(b.wall-b.x)/k-x)-p.w*R/2-24)/(p.w*R))*o;
              if(p.word===b.turn&&words.length>1){angle=.11*bounce((dt-.12)/.6);hinge=1;}
            } else if(mode==="kick"){
              const o=1-back(dt/.34);dx+=min(90,room)*o-9*hit;angle=-.35*o+.012*step*hit;
              const f=max(0,t-fling-p.i*.03);
              if(f>0){dx-=2600*f*(.5+f)*b.h/(500*k);dy-=(900*f-1500*f*f)*(.6+.2*(p.i%3));angle-=f*(4+p.i%3);}
            }
            at(g,x+dx,y+dy,0,R,()=>{
              // Round the foot of its first letter, or round the middle.
              if(hinge)g.translate(-p.w/2,0);
              g.rotate(angle);
              if(hinge)g.translate(p.w/2,0);
              const s1=grown*(1+(script ? .032:.063)*spring);g.scale(s1,grown*(1+(jump && rows.length===1 ? .18:.058)*spring));
              const x=-p.w/2;
              if(print){
                const paper=p.i%3===0?F:p.i%3===1?K:B;
                torn(g,x-8,-p.a-5,p.w+16,p.a+p.d+13,paper,p.i*9);
                g.fillStyle=paper===F?K:F;g.fillText(s,x,0);
                return;
              }
              if(mode==="echo"||mode==="kick"||mode==="spoken"||run||jump){
                for(let z=3;z;z--){
                  g.lineWidth=2;g.strokeStyle=z===1?edge:z===2?P:I;
                  g.strokeText(s,x+z*(run?-1:1)*(3+enter*7),z*(3+hit*2));
                }
              }
              if(mode==="cut"||mode==="wire"||mode==="topple"){
                g.fillStyle=mode==="wire"?B:P;g.fillText(s,x-2-8*enter,2);
              }
              const sw=script?4.7:drift?4.3:mode==="cut"||mode==="topple"?0:2.8;
              if(sw){g.lineWidth=sw;g.strokeStyle=edge;g.strokeText(s,x,0);}
              if(script){g.strokeStyle=c;g.lineWidth=.87;g.strokeText(s,x,0);}
              g.fillStyle=c;g.fillText(s,x,0);
            });
          }
        }
      });
    };
  }

  function script({ lines, duration, title = "Louise", artist = "TV Girl" }) {
    const cues = [];
    for (const l of lines) {
      if (!l.words?.length) continue;
      const start = Math.min(...l.words.map((w) => w.start)), end = Math.max(...l.words.map((w) => w.end));
      const prev = cues.at(-1), label = l.label || l.text || l.words.map(text).join(" ");
      if (prev && (start <= prev.start || start < prev.end - 1e-6)) {
        prev.words.push(...l.words); prev.end = Math.max(end, prev.end);
        if (!prev.label.includes(label)) prev.label += " / " + label;
        prev.chorus ||= l.chorus;
      } else cues.push({ start, end, label, lead: l.words.length, words: l.words.slice(), chorus: l.chorus });
    }
    if (!cues.length) return [];
    const end = Math.max(duration || 0, cues.at(-1).end), shots = [];
    const add = (from, scene, fields) => shots.push({ from, scene, index: shots.length, way: 0, words: [], wipe: "cut", label: "", ...fields });
    const talk = cues.slice(0, 4).findIndex((l, i) => cues[i + 1]?.start - l.end > 5);
    const lastHook = cues.map((l) => !!l.chorus).lastIndexOf(true);
    const remaining = cues.length - 1 - lastHook;
    // Leave room for complete verses when the file only recognises one hook.
    const tail = end - cues.at(-1).end > 17;
    const exit = lastHook < 0 || !remaining ? cues.length : Math.max(lastHook + 1, cues.length - 3);
    const visits = {};
    const ordinary = ["cameo", "card", "pair", "lenses", "leader", "bed", "tricolour", "facade"];
    let take = 0, plain = 0, hasTitle = false, departure, insert = 0;
    // What a line is about decides the set and how it's played. The second list is for when it comes round again.
    const PLOT = [
      [/\bdance\b/, [["dance"], ["dance", 1, { n: 1 }]], [["dance", 1, { lone: 1, n: 0 }], ["dance", 0, { lone: 1, n: 1 }]]],
      [/\bpuppy\b/, [["cats"]], [["cats", 2]]],
      [/\bfrance\b/, [["tricolour"]], [["tricolour", 1]]],
      [/\banybody's friend\b/, [["pair"]], [["pair", 1]]],
      [/\b(dead|hell)\b/, [["heart"]], [["heart", 2]], [["heart", 1, { n: 1 }]]],
      [/\bclimb/, [["bed"]]], [/\bbeside\b/, [["bed", 1, { n: 1 }]]],
      [/\bwhisper/, [["leader", 1]]], [/\banswer\b/, [["whisper"]]],
      [/\bwhatever\b/, [["cats", 3], ["cameo"]]], [/\beven if\b/, [["cats", 3, { peek: 1, n: 1 }]]],
      [/\bcountry\b/, [["train"]]], [/\bphone\b/, [["whisper", 1]]], [/\bapartment\b/, [["facade"]]],
      [/\balone\b/, [["cats", 1]]], [/\battention\b/, [["lenses"]]], [/\bfriends\b/, [["cats", 2]]],
      [/\bstreets?\b/, [["dance", 2]]], [/\brent\b/, [["facade", 1]]],
      [/\bbed\b/, [["bed"]]], [/\brose\b/, [["cameo"]]], [/\bcurtain\b/, [["card"]]],
    ];
    const played = {};
    let now;
    function instrumental(a,b) {
      // Four or five seconds each, and nothing twice in a row: the record, her pictures, the moth, the rose, two tails.
      const n = b-a<3.2 ? 0 : Math.max(1,Math.round((b-a)/4.5));
      for (let j=0;j<n;j++,insert++) {
        const [scene, place, view = insert] = [["pair",0,0],["sheet",1],["bed",1],["cameo",0,1],["pair",1],["card",0,2]][insert%6];
        add(a+(b-a)*j/n, scene, { interlude: view, place, label: title, visit: 0 });
      }
    }
    for (const [i, l] of cues.entries()) {
      const before = cues[i - 1], min = before?.end || 0;
      const from = Math.max(l.start - 0.13, min);
      if (from - min > 5 && !hasTitle && i < exit) {
        const start = before ? min + 0.21 : 0;
        add(start, "titles", { title, artist, label: title + " / " + artist });
        instrumental(Math.min(start+6,from),from);
        hasTitle = true;
      } else if (from-min>6.6 && i<=exit && before) {
        instrumental(min+1.25,from-(i===exit ? 1.4 : 0));
      }
      const said = l.words.map(text).join(" "), label = l.label;
      let name, play = 0, more;
      // Cues of one line are played in turn. A line that's been sung before gets its second list.
      const plot = PLOT.find(([re]) => re.test(label.toLowerCase().replace(/\u2019/g, "'")));
      if (i >= exit && !tail) {
        name = "leaving";
        departure ??= Math.min(from, Math.max(min, l.start - 1.4));
      } else if (i >= exit && i === cues.length - 1 && !plot) { name = "cats"; play = 4; }
      else if (i <= talk && !hasTitle) name = "leader";
      else if (/^\W*louise\b/i.test(said) && l.lead <= 4) name = ["name", "sheet", "lenses"][take++ % 3];
      else if (plot) {
        const seen = played[plot[0]] ||= { rounds: 0, last: -9, step: 0 };
        if (now === plot && seen.last === i - 1 && seen.label === label) seen.step++; else { seen.rounds++; seen.step = 0; }
        Object.assign(seen, { last: i, label });
        const list = plot[Math.min(seen.rounds, plot.length - 1)];
        [name, play = 0, more] = list[seen.step % list.length];
      } else {
        name = ordinary[plain++ % ordinary.length];
        if (shots.at(-1)?.scene === name) name = ordinary[plain++ % ordinary.length];
      }
      now = plot;
      add(shots.length ? (name === "leaving" && i === exit ? departure : from) : 0, name, {
        label, words: l.words, chorus: l.chorus, play, ...more, visit: name === "leaving" ? 0 : (visits[name+play] = (visits[name+play] || 0) + 1) - 1, take, departure,
        breaks: /\b(dead|hell)\b/i.test(label), stop: end, final: i === cues.length - 1,
      });
    }
    const over = cues.at(-1).end + 0.24;
    if (tail) {
      // A long way out: they part, then everything they shared carries on without them, and the last look is hers.
      const list = [["cats", 4], ["train"], ["whisper"], ["facade"]].slice(shots.at(-1).play === 4 ? 1 : 0), leave = end - Math.min(15, (end-over)*.42);
      list.forEach(([scene, play = 0], j) => add(over+(leave-over)*j/list.length, scene, { play, place: 1, interlude: insert++, label: title, visit: 0 }));
      add(leave, "leaving", { take, stop: end, final: true, label: title, departure: leave });
    } else if (exit === cues.length && end - cues.at(-1).end > 3.2) add(over, "leaving", { take, stop: end, final: true });
    shots.forEach((s, i) => { s.until = shots[i + 1]?.from ?? end; });
    return shots;
  }
  // With no timed text, the player's title and artist fill the exposures.
  function stage(shots, end) {
    const order = ["titles", "name", "cameo", "whisper", "card", "dance", "sheet", "bed", "train", "lenses", "heart", "pair"];
    for (const [i, s] of shots.entries()) {
      const final = i === shots.length - 1;
      Object.assign(s, { scene: final && i ? "leaving" : order[i % order.length], index: i, take: Math.ceil(i / 4),
        visit: floor(i/order.length), wipe: "cut", title: "Louise", artist: "TV Girl",
        until: shots[i + 1]?.from ?? end, final, stop: end });
    }
  }

  return {
    id: "louise", name: "Louise",
    match: (title, artists) => /^louise$/i.test(title) && artists.some((a) => /^tv girl$/i.test(a.trim())),
    casts: [{ loud: ["any", "bagel"], voice: "instrument", odd: "pinyon" }],
    needs: ["grace"], hits: ["drift"], knock: 0, shout: 0, gusto: 0, grit: .04, life: 0, ways: [0], wipes: ["cut"],
    only: { cameo: 1 }, titles: ["cameo"], rest: "cameo",
    photos: [],
    inks: [{ ground: K, hero: F, a: P, b: C, mode: "source-over" }],
    scenes: { leader: scene, titles: scene, card: scene, cameo: scene, pair: scene, name: scene, sheet: scene, lenses: scene,
      whisper: scene, bed: scene, facade: scene, train: scene, tricolour: scene, heart: scene, dance: scene, cats: scene, leaving: scene },
    script, stage,
  };
});
