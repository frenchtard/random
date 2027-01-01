// Louise · AFTERIMAGE — TV Girl
// A portrait under two printing plates. The observer sees fragments in high
// definition. Every time he tries to put them together she slips out of register.
Show.tailor((kit) => {
  "use strict";
  const { TAU, plate, place, clamp } = kit;
  const { PI, sin, cos, min, max, abs, exp, floor } = Math;
  const K = "#100a19", U = "#1c1540", B = "#2443bb", C = "#5586ff", I = "#aecffc";
  const V = "#741441", R = "#df1651", P = "#ff4486", L = "#ffacc4", F = "#fff1df";
  const sunset = [K, "#460f33", "#a61548", P, L], mono = [K, U, B, C, I], kiss = [K, V, R, P, F];
  const text = w => (kit.says ? kit.says(w) : (w.sung ?? w.text)).normalize("NFC");
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  const ease = x => 1 - (1 - clamp(x)) ** 3;
  const wave = x => x < 0 ? 0 : exp(-5*x)*sin(14*x);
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
    rect(g,screen(g,"tooth"),0,0,W,H);g.restore();
  }
  function press(g,id,x,y,w,palette=sunset,a=0,flip=false,ax=.5,ay=.5) {
    const p=plate(id,palette,{contrast:1.35,dots:4});
    if(p) place(g,p,x,y,{w,turn:a,flip,ax,ay});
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
  // The head is a cut mask. Each layer has a different sweep of hair, light,
  // shadow and a swinging pendant, so a held note can pull the inks apart.
  const profile="M-454 920 C-480 260 -537 -75 -443 -297 C-349 -518 -65 -494 58 -388 C141 -317 152 -176 143 -129 C128 -80 169 -37 205 6 C224 33 185 40 158 45 Q150 58 166 75 Q167 84 150 92 Q165 109 142 122 Q135 133 146 159 C157 212 78 203 13 193 C-31 192 -54 314 -49 336 Q-29 422 237 920Z";
  const hair="M157 -324 C103 -282 87 -189 -94 -145 C-220 -111 -170 21 -222 76 C-304 151 -123 321 -264 446 Q-330 521 -231 591 L-766 976 L-836 -276 L-434 -612 L19 -583Z";
  // A second cut, with a square chin and a very different hairline.
  function other(g,t) {
    const head="M-490 700 L-362 143 Q-513 -206 -368 -391 C-236 -552 26 -478 111 -336 Q163 -243 134 -110 C126 -72 162 -60 206 -5 Q219 18 153 29 L151 50 Q175 55 155 76 Q171 86 149 97 L149 142 C167 207 115 206 76 211 L17 213 L-17 276 Q-17 420 385 700Z";
    ink(g,B,head);
    at(g,-13,0,0,1,()=>{
      ink(g,C,head);g.save();g.clip(shape(head));
      ink(g,I,"M-66 -311 L204 -412 L266 -41 L139 176 L4 185 L-114 119 L-140 -136Z");
      ink(g,screen(g,B),head);
      ink(g,K,"M-483 111 Q-371 64 -295 -10 Q-191 -138 -118 -48 L-91 49 L-58 21 L-37 -85 Q-83 -157 -35 -219 Q52 -197 176 -275 L111 -555 L-528 -549Z");
      ink(g,B,"M-48 38 Q-29 89 21 94 L160 104 Q206 195 30 233 L-43 295 L-146 157Z");
      ink(g,screen(g,K),"M-172 3 Q-149 131 194 83 L185 223 L-74 256Z");
      ink(g,C,"M108 29 L134 12 L152 25Z M-191 -1 Q-200 -69 -116 -53 L-104 62 Q-136 105 -191 -1");
      ink(g,K,"M-171 -19 Q-109 -82 -127 43 Q-129 -47 -171 -19 M-8 -123 Q71 -178 130 -136 L116 -116 L48 -129Z M0 -70 Q42 -37 125 -69 Q78 -29 0 -70 M69 69 L172 61 L158 76Z");
      ink(g,U,"M-473 160 L-175 228 L-31 383 L-30 531 L123 635 L-459 708Z");
      for(let j=0;j<21;j++){
        g.beginPath();g.moveTo(-527+j*13,57-j*9);g.bezierCurveTo(-194,-48,-276,-479+j*10,74,-411+j*7);
        g.strokeStyle=j%4?B:C;g.lineWidth=j%4?1.7:4;g.stroke();
      }
      g.restore();
      ink(g,K,"M-153 -321 Q120 -607 174 -261 Q142 -342 45 -306 Q173 -328 141 -171 Q125 -267 33 -247 L-97 -190Z");
    });
  }
  function face(g,t,light,ink1,shade,slip,ring,silhouette=false) {
    at(g,-slip,8,0,1,()=>ink(g,shade,profile));
    ink(g,light,profile);
    if(silhouette)return;
    g.save();g.clip(shape(profile));
    ink(g,screen(g,shade),profile);
    ink(g,ink1,"M-102 -139 Q32 -146 107 -403 Q56 -216 -40 -123 Q-138 -54 -48 88 Q-12 139 96 186 Q-108 141 -58 382 L-300 402 L-339 -112Z");
    ink(g,K,hair);
    for(let i=0;i<42;i++){
      const y=-340+i*5+10*sin(t*.71+i*.37);
      g.beginPath();g.moveTo(106-i*3,-507);
      g.bezierCurveTo(89-i*5,y,-389+i*4,y-64,-342+i*3,45+i*6);
      g.bezierCurveTo(-314+i*5,250,-477+i*5,362,-420+i*6,527);
      g.lineWidth=i%8?1.15:4;g.strokeStyle=i%4?ink1:shade;g.stroke();
    }
    ink(g,K,"M-20 -123 Q67 -180 127 -143 L118 -127 Q76 -142 -20 -123");
    ink(g,K,"M4 -61 Q71 -28 134 -82 Q112 -61 156 -78 Q97 -23 4 -61");
    for(let j=0;j<7;j++)line(g,K,2.8,81+j*8,-51-j*2,102+j*9,-55-j*5);
    ink(g,ink1,"M86 -32 Q117 -31 132 -57 Q125 -29 86 -32 M126 31 Q161 6 169 39 L159 42 Q141 29 126 31");
    ink(g,shade,"M82 88 Q141 50 164 78 L147 95 L158 105 Q112 129 82 88");
    ink(g,K,"M68 84 Q116 94 166 85 L156 96 Q92 94 68 84");
    ink(g,F,"M124 108 Q141 103 146 108 L129 112");
    ink(g,K,"M4 193 L-43 290 L-68 201 L-26 159Z");
    g.restore();
    // Two flyaways reach outside the cut.
    for(let i=0;i<4;i++){
      g.beginPath(); g.moveTo(117-i*10,-350);g.bezierCurveTo(160+i*9,-137,-58+i*15,-198,-122,-58+9*sin(t+i));
      g.lineWidth=i===0?5:1.5;g.strokeStyle=K;g.stroke();
    }
    if(!ring)return;
    at(g,-139,38,.22*sin(t*2.7)+slip*.003,1,()=>{
      dot(g,K,0,82,60,13,99);dot(g,F,-3,79,60,6,99);dot(g,F,0,0,14);dot(g,light,2,2,8);
      heart(g,0,200,27,shade);star(g,43,145,30+10*sin(4*t),F);
    });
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
        dot(g,K,0,0,61+4*sin(2*t));heart(g,0,3,31,hot?I:L,-.1);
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
  function tornHeart(g,t,rift) {
    // Letters stay on the unbroken centre, staples pull free on the return.
    for(const dir of [-1,1]){
      at(g,dir*rift*111,dir*rift*26,.135*dir*rift,dir,()=>{
        const half="M0 -235 C90 -420 379 -385 404 -170 C439 31 200 171 0 352 L32 198 L-25 104 L33 8 L-15 -59 L12 -130Z";
        ink(g,V,half);ink(g,screen(g,K),half);
        at(g,-8,-17,0,.98,()=>ink(g,P,half));
        g.save();g.clip(shape(half));
        press(g,"rose",157,-41,707,dir<0?kiss:mono,.09+t*.09);g.restore();
        ink(g,F,half,6);
      },1);
    }
    for(let i=0;i<6;i++) {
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
  function flower(g,t,p,turn) {
    for(let i=0;i<3;i++){
      const a=i*TAU/3+.16*t;
      at(g,0,0,a,.9,()=>{
        ink(g,B,"M4 35 Q-165 -185 -109 -431 Q39 -289 4 35");
        ink(g,screen(g,I),"M4 35 Q-165 -185 -109 -431 L-3 15");
        ink(g,K,"M-1 35 Q-65 -176 -109 -431",4);
        for(let j=1;j<11;j++)line(g,K,2,-j*10,-j*36,-j*10+44,-j*36-85);
      });
    }
    const w=611+42*p+23*sin(2*t);
    press(g,"rose",0,0,w,kiss,turn-.12*t);
    for(const d of [-1,1]){
      const f=.24+.76*abs(cos(6*t)), y=-91+40*sin(4*t);
      g.save();crop(g,d<0?-500:0,y-144,500,304);
      press(g,"moth",0,y,357*f+90,mono,0);g.restore();
    }
  }

  // Type occupies the negative space each object leaves. The same transform
  // is used for the printed surface and its live lettering during a seek.
  function stageFor(key,W,H,n) {
    const wide=W>1.17*H, alt=n%2===1;
    const box=(cx,cy,w,h,font,c,edge,angle=0,mode="print")=>
      ({x:cx*W,y:cy*H,w:w*W,h:h*H,font,c,edge,angle,mode});
    const pair=(a,b)=>box(...(wide?a:b));
    const under=(font,c,edge,a=0,mode)=>pair([.5,.789,.81,.284,font,c,edge,a,mode],[.5,.747,.882,.344,font,c,edge,a,mode]);
    const side=(left,font,c,edge,a=0,mode)=>pair([left ? .263:.737,.501,.428,.632,font,c,edge,a,mode],[.5,.736,.852,.355,font,c,edge,a,mode]);
    switch(key){
      case "titles": return under("pinyon",F,K,-.094,"sign");
      case "name": return under(alt?"any150":"pinyon",alt?K:F,alt?L:K,-.058,alt?"echo":"sign");
      case "leader":return side(false,"bagel",F,K,-.08,"echo");
      case "whisper":return side(true,"grace",L,K,.023,"wire");
      case "dance":return pair([.73,.37,.441,.526,"any50",F,K,-.156,"step"],[.5,.226,.875,.309,"any50",F,K,-.08,"step"]);
      case "bed":return pair([.50,.73,.752,.35,"instrument",F,K,-.03,"drift"],[.5,.688,.793,.35,"instrument",F,K,-.03,"drift"]);
      case "lenses":return under("any150",K,F,.05,"echo");
      case "heart":return side(false,"instrument",F,R,.03,"cut");
      case "cameo":return side(true,"instrument",K,L,-.072,"drift");
      case "pair":return pair([.5,.51,.616,.358,"pinyon",F,K,-.075,"sign"],[.5,.51,.812,.29,"pinyon",F,K,-.075,"sign"]);
      case "card":return box(.5,.501,.777,wide ? .403:.212,"bagel",K,F,-.09,"ransom");
      case "sheet":return pair([.547,.499,.792,.359,"any100",F,K,-.089,"cut"],[.5,.514,.89,.241,"any100",F,K,-.089,"cut"]);
      case "facade":return box(.50,.50,.811,wide ? .336:.263,"any50",K,L,0,"shutter");
      case "train":return pair([.5,.27,.87,.337,"any150",F,B,.01,"speed"],[.5,.295,.88,.338,"any150",F,B,.01,"speed"]);
      case "tricolour":return side(false,"grace",B,F,-.117,"stamp");
      case "leaving":return side(true,"instrument",F,K,-.044,"drift");
      default:return under("grace",F,K);
    }
  }
  function scene({W,H},words,{shot:s,until=s.until}) {
    const key=s.scene, wide=W>1.17*H, from=s.from||0, end=until??from+4;
    const take=s.n??s.visit??0, alt=take%2===1, size=min(H,W/1.15)/1000;
    const lensText=key==="lenses" && words.length>1 && words.length<=6 && words.every(w=>text(w).length<14);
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
      at(g,W*.5,H*(lensText ? .495:wide ? .34:.392),.055+tilt*.027,k,()=>fn(0));
    }
    const box=stageFor(key,W,H,take);
    const leaving=key==="leaving", title=key==="titles"&&!words.length;
    const start=leaving?(s.departure??from):from, stop=leaving?(s.stop??end):end;
    const span=max(.01,stop-start);
    const time=t=>clamp((t-start)/span);
    function beat(t){
      let z=0;
      for(const w of words)if(t>=w.start && t<w.start+.56)z=max(z,sin(min(PI,(t-w.start)*8))*exp(-3.9*(t-w.start))*1.93);
      return z;
    }
    function art(g,t) {
      const u=time(t), a=max(0,t-start), hit=beat(t), pulse=wave(a), tilt=sin(t*1.65), arrive=1-ease(a/.53);
      const canvas=(color)=>rect(g,color,-W,-H,3*W,3*H);
      const unit=(x,y,f,k=1,r=0)=>at(g,x*W,y*H,r,size*k,f);
      const spikes=(x,y,col,k=1)=>{
        unit(x,y,()=>{
          for(let j=0;j<29;j++){
            g.rotate(TAU/29);
            ink(g,col,j%2?"M-14 -265 L-47 -1789 L25 -1789 Z":"M0 -240 L-112 -1900 L14 -1900 Z");
          }
        },k,t*.028);
      };
      g.save();g.globalCompositeOperation="source-over"; g.lineJoin="round";
      // Instrumental inserts are scored even with no words. All three are
      // close-ups of moving details from the verses, framed for the full glass.
      if(s.interlude!=null && !words.length){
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
        grain(g,W,H);g.restore();return;
      }
      switch(key) {
        case "titles":
        case "leaving": {
          const out=leaving, shift=out?smooth((u-.24)/.61):1-smooth(a/.81);
          canvas(out?K:P);
          const cx=out?(wide ? .758:.50):.50, cy=wide ? .41:.35;
          if(!out) {
            rect(g,B,W*.5,-H,W,H*3); rect(g,screen(g,K),0,0,W,H);
          }
          unit(cx,cy,()=>{
            if(out) {
              dot(g,alt?R:B,0,0,423);dot(g,screen(g,K),0,0,423);
              for(let j=0;j<6;j++)dot(g,C,0,0,441+j*11,1.3);
              g.save();g.beginPath();g.arc(0,0,423,0,TAU);g.clip();
              at(g,-26+shift*1200,63,-.12+tilt*.027,.97,()=>face(g,t,P,R,F,28*shift+5,false));
              if(shift>.1)at(g,-26,63,-.12,.97,()=>{g.globalAlpha=smooth(shift*3);ink(g,K,profile);});
              g.restore();
              at(g,-156,117,.16*sin(2*t),1,()=>{
                dot(g,F,0,12,52,5,71);heart(g,0,101,32,P);star(g,40,67,26+7*tilt,F);
              });
            } else {
              if(!wide){
                dot(g,F,0,0,522,6);dot(g,K,0,0,531,4);
                g.beginPath();g.arc(0,0,511,0,TAU);g.clip();
              }
              const reach=227+140*shift+13*cos(3*u)-4*hit+59*smooth((u-.66)/.34);
              dot(g,K,0,0,415);
              at(g,-reach,21,-.093+.022*tilt,1,()=>face(g,t,L,P,B,26*shift+6,true));
              at(g,reach-6,13,.071-.015*tilt,-.986,()=>other(g,t),.986);
              star(g,0,26,27+10*tilt,F,t*.17);
            }
          },wide?1.12:1.021);
          if(out && u>.88 && s.final!==false && stop-ending>2.6){g.globalAlpha=smooth((u-.88)/.12);canvas(K);g.globalAlpha=1;}
          break;
        }
        case "name": {
          canvas(alt?L:B);
          const cx=.5,cy=wide ? .369:.389;
          unit(cx,cy,()=>{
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
          unit(x,y,()=>{
            dot(g,L,0,0,383);dot(g,screen(g,R),0,0,383);
            lips(g,t,min(1,hit));
            for(let i=0;i<3;i++)star(g,336+35*i,46-i*71,12+23*hit+7*cos(t*3+i),F);
          },wide?1.065:1.29,-.225+.1*hit+.022*tilt);
          break;
        }
        case "dance": {
          canvas(alt?R:B);rect(g,screen(g,K),0,0,W,H);
          const x=wide ? .267:.49,y=wide ? .79:.764;
          unit(x,y,()=>{
            at(g,0,0,-.041,1,()=>disc(g,t,wide?806:672),.33);
            const cycle=t*5;
            for(const i of [1,0]){
              const step=sin(cycle+i*PI), h=max(0,step)**2;
              const px=(i?139:-106)+39*h*sin(cycle*2.7),py=i?-15:75;
              dot(g,i?U:V,px,py,206-40*h,0,24);
              at(g,px,py,0,1,()=>{
                press(g,"heel",0,-240-h*152-20*hit,476,i?mono:kiss,.09-h*.328+hit*.048,!!i);
                if(step<-.4)for(let k=0;k<4;k++)line(g,F,4,-222-25*k,-24+11*k,-245-37*k,-32+12*k);
              });
            }
            star(g,-216,-353-40*tilt,39+14*sin(t*5),F);
          },wide ? .999:1.21,.021*sin(t));
          break;
        }
        case "pair": {
          canvas(K);const lean=.073*tilt+.026*hit;
          unit(.50,.50,()=>{
            for(let i=0;i<7;i++)dot(g,i%2?B:V,0,0,317+i*21+25*sin(t+i*.3),2,298+i*10);
            heart(g,0,0,242+31*hit,R,.07*tilt);
            at(g,0,0,.07*tilt,(242+31*hit)/96,()=>ink(g,screen(g,K),"M0 85 C-20 58 -96 19 -96 -31 C-96 -86 -33 -107 0 -53 C33 -107 96 -86 96 -31 C96 19 20 58 0 85"));
          },wide?1.12:1.21);
          const grip=.159*arrive+.027*tilt;
          press(g,"nails",W*(.61-grip),H*(wide ? .227:.241),W*(wide ? .837:.922),sunset,.04+lean,false,1,.5);
          press(g,"palm",W*(.44+grip),H*(wide ? .842:.781),W*(wide ? .763:.941),mono,.048-lean,true,1,.49);
          unit(.5,.5,()=>{
            const x=76-59*tilt, h=wide?240:445;
            g.beginPath();g.moveTo(x,-h);g.bezierCurveTo(x-455,-h+17,-410,h+82,-x,h);
            g.bezierCurveTo(450,h-7,407,-h-89,x,-h);g.strokeStyle=P;g.lineWidth=6;g.stroke();
            star(g,x,-h,34+12*tilt,F);star(g,-x,h,28,F);
          });
          break;
        }
        case "cameo": {
          canvas(alt?I:L);
          unit(wide ? .756:.495,wide ? .502:.331,()=>{
            dot(g,K,0,0,401);dot(g,F,0,0,415,4);
            flower(g,a,hit,take*.61);
            for(let j=0;j<6;j++)star(g,418*cos(1.047*j+.37),412*sin(1.047*j+.37),21+13*sin(3*t+j),K);
          },(wide?1.008:1.108)*(1+.081*pulse),-.12+.11*tilt);
          break;
        }
        case "heart": {
          canvas(K);const x=wide ? .265:.498,y=wide ? .51:.323;
          unit(x,y,()=>{
            for(let i=0;i<19;i++){const ho=(i-9)*45;line(g,V,i%3?2:6,-361,ho,351,ho);}
            tornHeart(g,t,s.breaks||alt?smooth((u-.21)/.65):.07*hit);
          },(wide ? .791:.904)*(1+.078*hit),-.156+.05*tilt);
          break;
        }

        case "whisper": {
          canvas(U);rect(g,screen(g,C),0,0,W,H);
          const x=wide ? .747:.47,y=wide ? .50:.31;
          unit(x,y,()=>{
            for(let i=0;i<6;i++)dot(g,i%2?P:B,0,0,100+((a*205+i*86)%515),i%2?4:19);
            dot(g,P,0,0,329);
            press(g,"phone",-39,39,894,[K,V,P,L,F],-.17+.079*hit+.019*sin(t*24));
            for(let j=0;j<3;j++)at(g,215,-223,-.48+j*.44,1,()=>line(g,F,8,0,-55,0,-108-63*hit));
          },wide ? .919:1.048,-.092+.015*tilt);
          break;
        }
        case "lenses": {
          canvas(alt?I:P);
          if(lensText && H/W>1.31)at(g,W*.5,H*.497,.067,1,()=>torn(g,-W,0,W*2,H,alt?P:I,89));
          glasses(g,t,which=>{
            press(g,"wayfarer",0,0,1050,[K,U,B,C,F],0);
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
          unit(.5,wide ? .34:.32,()=>{
            for(let j=0;j<49;j++){
              const x=(noise(j+44)-.5)*2048,y=(noise(j+202)-.5)*1210;
              star(g,x,y,8+14*noise(j+55)+6*sin(j+2*t),j%3?I:L);
            }
            dot(g,moon,0,0,246);
            dot(g,K,101+63*tilt,-52,211);
            press(g,"moth",28*sin(t),-16,(314+179*abs(sin(t*4.4))),alt?mono:kiss,.26*tilt);
          },wide?1:1.39,-.24+.04*tilt);
          // The torn edge of the linen is the horizon.
          g.save();g.beginPath();g.moveTo(-2,H);
          for(let j=0;j<=155;j++){
            const q=j/155;
            g.lineTo(q*W,(.516+.057*sin(7*q+t*.66)+.038*sin(12*q+t)+.014*noise(j))*H);
          }
          g.lineTo(W,H);g.clip();
          rect(g,B,0,0,W,H);
          press(g,"sheets",W*(.52+.024*tilt),H*.76,max(W*1.24,H*1.08),alt?sunset:mono,-.095);
          g.restore(); break;
        }
        case "sheet": {
          canvas(alt?R:B);rect(g,screen(g,K),0,0,W,H);
          const frames=["braid","rose","nails","backlit"];
          const panel=wide?max(W/4.15,H*.41):W*.523;
          at(g,W*.5,H*.5,.135,panel/408,()=>{
            for(let i=-3;i<=3;i++){
              const x=i*432+(wide?0:199);
              const shift=((a*172+83*i+270*arrive)*(i%2?-1:1))%402;
              at(g,x,shift,0,1,()=>{
                rect(g,K,-206,-2050,412,4100);
                perforate(g,411,3800,alt?L:C);
                for(let j=-4;j<=4;j++){
                  if(abs((j*402+shift)*panel/408)>H*.68+panel)continue;
                  const frame=(12+j+i+(alt?1:0))%4;
                  at(g,0,j*402,0,1,()=>{
                    crop(g,-159,-197,318,391);rect(g,frame%2?P:I,-161,-197,322,393);
                    press(g,frames[frame],0,0,[327,427,986,652][frame],frame%2?mono:sunset,frame===2?-.7:0);
                  });
                }
              });
            }
          });
          at(g,box.x,box.y,box.angle,1,()=>{
            torn(g,-W*.75,-box.h*.58,1.5*W,box.h*1.16,K,92);
            line(g,L,H*.004,-W*.65,-box.h*.50,W*.65,-box.h*.50);
          });
          break;
        }
        case "card": {
          // A cropped mouth physically opens past the torn strips.
          canvas(alt?I:L);
          at(g,W*.5,H*.497,box.angle,W/900,()=>{
            const breath=wave(a)*.11+.086*hit+.011*sin(4*t);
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
            },k);
          });
          break;
        }
        case "facade": {
          canvas(K);
          const w=wide?max(.216*W,.37*H):.58*W;
          for(let i=-3;i<=3;i++)for(const d of [-1,1]){
            const j=i*11+d,q=.25+.75*smooth(.5+.5*cos(j+4*t));
            const x=W*.5+i*w+sin(t*.72)*w*.16, y=H*(.5+d*(wide ? .35:.338));
            const h=H*(wide ? .344:.395);
            if(x<-w||x>W+w)continue;
            at(g,x,y,0,1,()=>{
              crop(g,-w*.464,-h/2,.928*w,h);rect(g,j%3?P:B,-w,-h,2*w,2*h);
              if(i%2)press(g,"backlit",0,0,max(w,h*1.51),d===1?mono:kiss);
              else at(g,0,h*.02,0,w/773,()=>eye(g,t,.6*sin(j+t),q*.94,d===1));
              rect(g,K,-w,-h*.5,2*w,.39*h*(1-q));
              line(g,K,6,-w*.47,0,w*.47,0);
              for(const m of [-1,1])line(g,K,6,m*w*.35,-h,m*w*.35,h);
            });
          }
          rect(g,L,0,H*.5-box.h*.55,W,box.h*1.1);break;
        }
        case "train": {
          canvas(alt?P:B);
          const h=wide?H*.537:H*.403, w=h*1.28;
          const rail=H*(wide ? .735:.71);
          for(let j=0;j<14;j++)line(g,j%3===0?I:K,H*(.001+.001*j),0,rail+(j-2)*h/11,W,rail+(j-2)*h/11);
          const speed=(.42*a+.092*a*a+arrive*.5);
          for(let i=-2;i<W/w+2;i++){
            const q=i+floor(speed), x=(i+.45-speed%1)*w;
            if(x<-w||x>W+w)continue;
            at(g,x,rail,0,w/550,()=>{
              rect(g,K,-274,-195,548,378);rect(g,F,-249,-163,498,315);
              crop(g,-237,-151,474,291);rect(g,q%2?L:I,-240,-152,480,300);
              dot(g,q%2?R:B,164,1,180);
              if(q%3===0)at(g,-26,40,-.11,.48,()=>face(g,t,L,P,B,12,true));
              else press(g,q%2?"braid":"rose",-37,24,q%2?266:326,q%2?mono:sunset);
              for(let j=0;j<4;j++)line(g,"#fff4e466",j===1?26:6,-117+j*32,-160,-314+j*32,160);
            });
          }
          break;
        }
        case "tricolour": {
          canvas(F);
          unit(wide ? .269:.5,wide ? .497:.32,()=>{
            rect(g,K,-373,-420,746,840);
            for(const d of [-1,1]){
              for(let i=-8;i<=8;i++)dot(g,F,i*44,420*d,13);
              for(let i=-9;i<=9;i++)dot(g,F,373*d,i*44,13);
            }
            rect(g,P,-331,-377,662,754);rect(g,B,-331,-377,267,754);
            rect(g,F,-99,-377,194,754);
            g.save();crop(g,-319,-361,638,722);
            at(g,48,57,-.03,.82,()=>face(g,t,L,R,B,19*tilt+12,true));g.restore();
            at(g,203+47*arrive,164+46*arrive,.22,1+.12*pulse,()=>{
              for(let j=0;j<4;j++)dot(g,K,0,0,157-j*13,j===1?8:3);
              for(let j=0;j<4;j++){
                g.beginPath();g.moveTo(117,-47+j*33);
                g.bezierCurveTo(194,-93+j*33,257,-4+j*33,378,-66+j*33);g.lineWidth=7;g.strokeStyle=K;g.stroke();
              }
              heart(g,0,0,68,K);
            });
          },wide ? .956:1.04,.132+.052*tilt);break;
        }
      }
      grain(g,W,H);g.restore();
    }

    const ending=max(start,...words.map(w=>w.end));
    const fin=leaving && s.final!==false && stop-ending>2.6 ? ending+min(1.48,(stop-ending)*.4) : Infinity;
    const run=title?[{text:s.title||"Louise",start:from,end}]:words;
    let setting,credit,finish,optics;
    function lyrics(g,t) {
      const age=t-from;
      g.save();g.textAlign="left";g.textBaseline="alphabetic";g.lineJoin="round";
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
        setting??=typeset(g,run,box);
        setting(g,t,beat(t));
      }
      if(title && age>.27) {
        credit??=typeset(g,[{text:s.artist||"TV Girl",start:from+.27,end}],
          {x:.5*W,y:wide ? .093*H:.121*H,w:wide ? .19*W:.42*W,h:.082*H,font:"grace",c:F,edge:K,angle:-.05,mode:"wire"});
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
    let best;
    const pad=mode==="ransom"?20:mode==="step"?18:mode==="wire"?15:script?10:mode==="echo"?11:7;
    for(let n=1;n<=min(6,pieces.length);n++){
      const rows=[];let pos=0, width=0, height=-pad;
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
        const rowH=max(57,up+down), y=height+pad+up;
        height+=rowH+pad; width=max(width,r-l);
        rows.push({items,y,cx:(l+r)*.5,w:r-l});
      }
      const k=min(b.w/max(1,width+pad*2),b.h/max(1,height+pad*2));
      const score=k*(1-.038*(n-1))*(n>1 && rows.at(-1).w<width*.24 ? .87:1);
      if(!best||best.score<score)best={rows,score,k,height};
    }
    const {k,height,rows}=best;
    return (g,t,hit)=>{
      const drift=mode==="drift",jump=mode==="step",print=mode==="ransom",run=mode==="speed";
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
            const x=p.x-row.cx+p.w/2, step=(h+j)%2?-1:1;
            const room=max(0,b.w/(2*k)-x-p.w/2);
            const dx=run?enter*min(83,room):mode==="cut"?step*enter*26:script?-14*enter:0;
            const dy=jump?(rows.length===1?-32*spring+7*step*hit:-9*spring+2*step*hit):drift?(4*sin(t*1.5+p.i*.6)+13*enter):mode==="wire"?5*sin(t*4+p.i*.9):print?step*29*enter:8*enter;
            const angle=print ? .038*step+.16*spring:jump ? .025*spring:0;
            at(g,x+dx,y+dy,angle,1+(script ? .032:.063)*spring,()=>{
              const x=-p.w/2;
              if(print){
                const paper=p.i%3===0?F:p.i%3===1?K:B;
                torn(g,x-8,-p.a-5,p.w+16,p.a+p.d+13,paper,p.i*9);
                g.fillStyle=paper===F?K:F;g.fillText(s,x,0);
                return;
              }
              if(mode==="echo"||run||jump){
                for(let z=3;z;z--){
                  g.lineWidth=2;g.strokeStyle=z===1?edge:z===2?P:I;
                  g.strokeText(s,x+z*(run?-1:1)*(3+enter*7),z*(3+hit*2));
                }
              }
              if(mode==="cut"||mode==="wire"){
                g.fillStyle=mode==="cut"?P:B;g.fillText(s,x-2-8*enter,2);
              }
              const sw=script?4.7:mode==="drift"?4.3:mode==="cut"?0:2.8;
              if(sw){g.lineWidth=sw;g.strokeStyle=edge;g.strokeText(s,x,0);}
              if(script){g.strokeStyle=c;g.lineWidth=.87;g.strokeText(s,x,0);}
              g.fillStyle=c;g.fillText(s,x,0);
            },1+(jump && rows.length===1 ? .18:.058)*spring);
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
    const exit = lastHook < 0 || !remaining ? cues.length : Math.max(lastHook + 1, cues.length - 3);
    const visits = {};
    const ordinary = ["cameo", "card", "pair", "lenses", "leader", "bed", "tricolour", "facade"];
    let take = 0, plain = 0, hasTitle = false, departure, insert = 0;
    function instrumental(a,b) {
      const n = Math.floor((b-a)/3.2);
      for (let j=0;j<n;j++,insert++) {
        const scene = ["pair","cameo","card"][insert%3];
        add(a+(b-a)*j/n, scene, { interlude: insert, label: title });
      }
    }
    for (const [i, l] of cues.entries()) {
      const before = cues[i - 1], min = before?.end || 0;
      const from = Math.max(l.start - 0.13, min);
      if (from - min > 5 && !hasTitle && i < exit) {
        const start = before ? min + 0.21 : 0;
        add(start, "titles", { title, artist, label: title + " / " + artist });
        instrumental(start+4.4,from);
        hasTitle = true;
      } else if (from-min>6.6 && i<=exit && before) {
        instrumental(min+1.25,from-(i===exit ? 1.4 : 0));
      }
      const said = l.words.map(text).join(" "), label = l.label;
      let name;
      if (i >= exit) {
        name = "leaving";
        departure ??= Math.min(from, Math.max(min, l.start - 1.4));
      } else if (i <= talk && !hasTitle) name = "leader";
      else if (/^\W*louise\b/i.test(said) && l.lead <= 4) name = ["name", "sheet", "lenses"][take++ % 3];
      else if (/\bdance\b/i.test(label)) name = "dance";
      else if (/\b(phone|whisper\w*|answer|whatever|even if)\b/i.test(label)) name = "whisper";
      else if (/\b(bed|beside)\b/i.test(label)) name = "bed";
      else if (/\bcountry\b/i.test(label)) name = "train";
      else if (/\brose\b/i.test(label)) name = "cameo";
      else if (/\bcurtain\b/i.test(label)) name = "card";
      else if (/\battention\b/i.test(label)) name = "lenses";
      else if (/\b(apartment|streets?|rent)\b/i.test(label)) name = "facade";
      else if (/\bfrance\b/i.test(label)) name = "tricolour";
      else if (/\b(dead|puppy|hell)\b/i.test(label)) name = "heart";
      else {
        name = ordinary[plain++ % ordinary.length];
        if (shots.at(-1)?.scene === name) name = ordinary[plain++ % ordinary.length];
      }
      add(shots.length ? (name === "leaving" && i === exit ? departure : from) : 0, name, {
        label, words: l.words, chorus: l.chorus, visit: name === "leaving" ? 0 : (visits[name] = (visits[name] || 0) + 1) - 1, take, departure,
        breaks: /\b(dead|hell)\b/i.test(label), stop: end, final: i === cues.length - 1,
      });
    }
    if (exit === cues.length && end - cues.at(-1).end > 3.2) {
      add(cues.at(-1).end + 0.24, "leaving", { take, stop: end, final: true });
    }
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
    photos: ["braid", "backlit", "wayfarer", "heel", "rose", "phone", "nails", "palm", "sheets", "moth"],
    inks: [{ ground: K, hero: F, a: P, b: C, mode: "source-over" }],
    scenes: { leader: scene, titles: scene, card: scene, cameo: scene, pair: scene, name: scene, sheet: scene, lenses: scene,
      whisper: scene, bed: scene, facade: scene, train: scene, tricolour: scene, heart: scene, dance: scene, leaving: scene },
    script, stage,
  };
});
