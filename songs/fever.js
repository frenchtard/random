// FEVER · COLD SWEAT — Buckshot & fakemink
// The infrared camera gets into a box of bootleg jewellery. All of the plating,
// reflections, silhouettes and type are drawn here. No photos or baked words.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, TAU, board, lag } = kit;
  const { sin, cos, abs, sqrt, exp, max, min, PI } = Math;
  const says = kit.says || (w => w.sung ?? w.text);
  const split = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const glyphs = s => split ? Array.from(split.segment(s), x => x.segment) : Array.from(s);
  const stops = [
    // violet iron, ultramarine, incandescent, silver negative, sour green
    "06021b 19065d 510bc2 a308bb fa1067 ff4124 ff9226 fff239 ffffd9",
    "010522 051984 123bf7 126aff 09befa 54fff9 adffed e2ffff ffffff",
    "140012 410026 84002c e20027 ff2911 ff6300 ffad00 fff337 ffffee",
    "edeecf aacbde 7492fb 4536f4 2016ae 100d5b 180537 140320 08021b",
    "020e21 08286b 154caa 007d9b 00b88d 12fa85 b6ff3d f1ff84 fffff4",
    "080217 24053d 58096e a11793 fb2189 ff575c ff9591 ffdde2 fffffa"
  ].map(row => row.split(" ").map(h => "#" + h));
  const inks = stops.map(p => ({ground:p[0], hero:p[8], a:p[5], b:p[2], mode:"source-over"}));
  function ramp(g, colors) {
    colors.forEach((v,i) => g.addColorStop(i / (colors.length-1), v));
    return g;
  }
  const linear = (g,x,y,u,v,...colors) => ramp(g.createLinearGradient(x,y,u,v),colors);
  const glow = (g,x,y,r,...colors) => ramp(g.createRadialGradient(x,y,0,x,y,r),colors);
  function paint(g,shape,fill,line,w=1) {
    if (fill) {g.fillStyle=fill;g.fill(shape);}
    if (line && w>0) {g.strokeStyle=line;g.lineWidth=w;g.stroke(shape);}
  }
  function path(g,d,...style) { paint(g,new Path2D(d),...style); }
  function oval(g,x,y,w,h,...style) {
    const d=new Path2D();
    d.ellipse(x,y,max(.001,w),max(.001,h),0,0,TAU);
    paint(g,d,...style);
  }
  function at(g,x,y,a,sx,sy,f) {
    g.save();g.translate(x,y);g.rotate(a);g.scale(sx,sy);f();g.restore();
  }
  function fade(g,q,f) {
    if (q<=0) return;
    g.save();g.globalAlpha*=clamp(q);f();g.restore();
  }
  function clip(g,d,f) {g.save();g.clip(new Path2D(d));f();g.restore();}
  function bar(g,x,y,w,h,col) { g.fillStyle=col; g.fillRect(x,y,w,h); }
  function star(g,x,y,r,n,a,col,ratio=.38,line,w) {
    const d=new Path2D();
    for(let i=0;i<2*n;i++){
      const b=a+i*PI/n, s=r*(i%2 ? ratio : 1);
      d[i?"lineTo":"moveTo"](x+cos(b)*s,y+sin(b)*s);
    }
    d.closePath();paint(g,d,col,line,w);
  }
  function flare(g,x,y,s,a=0,c="#ffffff") {
    at(g,x,y,a,s,s,()=>{
      oval(g,0,0,1.3,1.3,glow(g,0,0,1.3,c+"bc",c+"25",c+"00"));
      star(g,0,0,1.2,4,0,c,.07);
      star(g,0,0,.49,4,.78,c,.045);
    });
  }
  const metal = (g,p,x,y,u,v) => linear(g,x,y,u,v,p[2],p[6],p[8],p[5],p[1],p[2],p[6],p[7],p[3]);
  function tube(g,d,p,r,shift=0) {
    path(g,d,null,p[0],r+4);path(g,d,null,p[3],r);
    g.save();g.translate(-r*.1,-r*.12);
    path(g,d,null,p[5+shift],r*.63);g.translate(-r*.09,-r*.11);
    path(g,d,null,p[7],r*.31);path(g,d,null,p[8],r*.105);g.restore();
  }
  // An enamel bead keeps its dark side away from the key light.
  function bead(g,p,x,y,r,heat=1) {
    oval(g,x,y,r,r,ramp(g.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r),
      [p[8],p[6+heat],p[3+heat],p[2],p[1],p[5]]),p[0],r*.04);
    oval(g,x-r*.37,y-r*.46,r*.2,r*.125,p[8]);
  }
  function chain(g,p,x,y,u,v,s,t) {
    const n=max(2,Math.ceil(Math.hypot(u-x,v-y)/(s*2.15)));
    for(let j=0;j<=n;j++){
      const q=j/n;
      bead(g,p,lerp(x,u,q)+sin(PI*q)*32*sin(t*3),lerp(y,v,q)+sin(PI*q)*23,s,j%2);
    }
  }
  function ring(g,p,x,y,r,w) {
    oval(g,x,y,r,r,null,p[0],w+4);
    oval(g,x,y,r,r,null,metal(g,p,x-r,y-r,x+r,y+r),w);
    oval(g,x,y,r+w*.31,r+w*.31,null,p[8],w*.08);
  }
  function halo(g,p,x,y,s,i=4) {
    oval(g,x,y,s,s,glow(g,x,y,s,p[i]+"cd",p[i-1]+"62",p[1]+"00"));
  }
  function burst(g,p,n,inner,outer,a=0) {
    for(let i=0;i<n;i++) {
      const l=outer*(.76+.24*cos(i*27.34));
      at(g,0,0,a+i*TAU/n,1,1,()=>{
        path(g,"M"+inner+" -8L"+l+" 0L"+inner+" 8Z",linear(g,inner,0,l,0,p[5],p[2],p[2]+"00"));
      });
    }
  }

  // Cold-pressed vinyl mascot. The far ear bends after each syllable, the ring
  // is threaded behind the ear, the catch light rolls around the glass eye.
  function rabbit(g,{p,t,k,n,u},sleep=false) {
    const z=sin(t*3.1), a=.135*sin(t*2.7)+.095*k, lean=n%2 ? .16 : -.17;
    if (!sleep) {
      halo(g,p,0,24,654,4);
      burst(g,p,36,320,874,t*.16);

    }
    at(g,0,42+24*z-25*k,lean+a,1+.05*k,1-.045*k,()=>{
      if(!sleep) {
        chain(g,p,-150+90*z,-1300,0,-205,18,t);
        ring(g,p,0,-186,41,13);
      }
      for(const i of [-1,1]) {
        at(g,i*115,-100,i*(.26+.1*z+.12*abs(i-1)*k),1,1,()=>{
          const d="M-65 59C-92 -81 -96 -353 -8 -365C84 -375 96 -148 63 58Z";
          path(g,d,metal(g,p,-86,0,88,0),p[0],14);
          path(g,"M-36 38Q-61 -315 -6 -333Q51 -317 34 46Z",linear(g,-44,0,44,0,p[5],p[2],p[1],p[4],p[7]));
          path(g,"M-56 -173Q-64 -288 -24 -338",null,p[8],6);
          if(i===1){
            ring(g,p,51,-269,39,12);
            ring(g,p,72,-201,28,10);
            bead(g,p,72,-238,10);
          }else{
            for(let j=0;j<3;j++) bead(g,p,-65,-242+j*40,13);
          }
        });
      }
      const head="M0 -162C-160 -170 -280 -60 -310 93C-353 300 -183 361 0 358C213 362 348 285 309 94C275 -69 169 -165 0 -162Z";
      path(g,head,glow(g,-33,-2,384,p[8],p[7],p[6],p[5],p[4],p[2],p[5]),p[0],18);
      path(g,head,null,p[6],6);
      clip(g,head,()=>{
        halo(g,p,168,152,207,6);
        path(g,"M-288 170Q-214 341 42 326Q-213 381 -288 170",p[7]);
        path(g,"M-265 21Q-190 -131 -55 -129Q-178 -101 -265 21",p[8]);
        for(const i of [-1,1]){
          const x=i*141+22*sin(t*2.1), y=68+sin(t*3.6)*11;
          if(sleep) {path(g,"M"+(x-66)+" 80q64 55 132 0",null,p[0],17);continue;}
          at(g,x,y,i*.12,1,1,()=>{
            if(i<0){
              for(const a of [-.78,.78]) at(g,0,0,a,1,1,()=>tube(g,"M-68 0H68",p,29));
            }else{
              oval(g,0,0,80,89,p[0],p[6],7);
              oval(g,0,0,67,76,glow(g,12,65,112,p[4],p[1],p[0]));
              star(g,0,0,62,5,t*.93,p[8],.43);
              oval(g,-43,-51,14,10,"#ffffff");oval(g,-55,-28,6,6,p[8]);
            }
          });
          for(let j=0;j<3;j++)path(g,"M"+(x-34+29*j)+" 167l-13 22",null,p[2],7);
        }
        path(g,"M-28 139Q0 128 28 139Q19 166 0 169Q-23 160 -28 139",p[0]);
        path(g,"M0 166V194Q-31 244 -72 201M0 194Q31 244 72 201",null,p[0],10);
        path(g,"M-22 203L-15 225M33 209L28 234M54 209L63 227",null,p[0],6);
        if(n && !sleep) for(const i of [-1,1]) drop(g,p,i*136,175+110*((u*2+(i+1)*.18)%1),27);
      });
      if(n && !sleep) {
        at(g,-124,45,.11,1,1,()=>{
          path(g,"M-89 -47L61 56",null,p[0],26);
          for(let j=-2;j<=2;j++)bead(g,p,j*29-13,j*20+5,10);
        });
      }
      if(!sleep) {
        ring(g,p,-44,315,38,12);bead(g,p,-38,351,12);
        flare(g,172,-301,60+20*z,.2);flare(g,-43,354,36);
      }
    });
  }

  function drop(g,p,x,y,r) {
    at(g,x,y,0,r/100,r/100,()=>{
      const d="M0 -192C18 -106 99 -35 99 32A99 100 0 0 1 -99 32C-99 -35 -17 -106 0 -192Z";
      path(g,d,glow(g,15,82,193,p[8],p[6],p[4],p[2],p[1],p[5]),p[7],3);
      path(g,"M-72 60Q-97 11 -34 -64Q-62 -1 -72 60M-32 99Q-2 84 54 72Q34 116 -32 99",p[8]);
      oval(g,-37,-20,11,15,p[8]);
    });
  }

  function eye(g,{p,t,k,u,n}) {
    const x=sin(t*2.5)*103+74*k;
    for(const i of [-1,1]) for(let j=0;j<5;j++) {
      const q=1+j*.14;
      at(g,0,0,0,q,q*i,()=>path(g,"M-622 14Q-360 -374 0 -281T622 3",null,p[4-j%3],18-j*3));
    }
    const lid="M-570 0C-270 -354 236 -334 570 0C241 314 -215 330 -570 0Z";
    const blink=1-.96*exp(-(((u-.68)*34)**2));
    at(g,0,0,-.074,1,blink,()=>{
      path(g,lid,p[8],p[0],40);
      clip(g,lid,()=>{
        bar(g,-600,-290,1200,580,glow(g,x,0,570,p[8],p[7],p[5],p[3]));
        at(g,x,0,0,1,1,()=>{
          oval(g,0,0,252,252,glow(g,0,0,258,p[1],p[3],p[8],p[6],p[2],p[0]),p[1],9);
          for(let j=0;j<114;j++){
            const a=j*TAU/114+t*.06;
            path(g,"M"+cos(a)*123+" "+sin(a)*123+"L"+cos(a+.12)*(220+25*sin(j*77))+" "+sin(a+.12)*(220+25*sin(j*77)),null,p[2+j%6],j%4+1);
          }
          oval(g,0,0,113+25*k,124+26*k,p[0]);
          star(g,0,0,99+25*k,n%2?5:4,-t*.77,p[8],.23);
          oval(g,-115,-105,51,30,"#ffffff");oval(g,-62,-63,15,12,p[8]);
        });
      });
      path(g,lid,null,p[0],21);
      for(let j=-5;j<=5;j++){
        const X=j*97,Y=-231+6.6*j*j;
        path(g,"M"+X+" "+Y+"l"+(j*21-25)+" -136l"+(51-j*21)+" 134Z",p[0]);
      }
    });
    for(let i=0;i<3;i++) {
      const q=(t*.75+i*.337)%1;
      drop(g,p,-260+235*i,242+q*q*650,52-21*q);
    }
    flare(g,x-100,-126,102+40*sin(t*7),-.1);
  }

  function wheel(g,{p,t,k,age}) {
    // Brake disc, stationary calliper and moving seven-spoke rim.
    const a=age*3.1+sin(age*4)*.26;
    at(g,0,0,-.17,.82+.12*sin(2*t),1,()=>{
      for(let j=0;j<4;j++) oval(g,70-21*j,0,492,492,p[0],p[j===0?5:2],6);
      oval(g,0,0,488,488,glow(g,0,0,490,p[0],p[0],p[0],p[1],p[0],p[2]),p[0],7);
      for(let j=0;j<56;j++) at(g,0,0,a+j*TAU/56,1,1,()=>path(g,"M420 0L470 24L492 14",null,p[j%5?1:3],9));
      ring(g,p,0,0,381,42);
      oval(g,0,0,304,304,metal(g,p,-208,-240,220,257));
      for(let j=0;j<44;j++)at(g,0,0,j*TAU/44+a,1,1,()=>oval(g,277,0,11,11,p[0]));
      path(g,"M-357 -102Q-330 -227 -239 -242L-192 -162Q-210 -14 -160 56L-289 140L-352 34Z",stops[2][4],p[0],9);
      for(let j=0;j<7;j++)at(g,0,0,a+j*TAU/7,1,1,()=>{
        const d="M-50 -40C-16 -155 -222 -319 -94 -361Q-123 -275 11 -164Q51 -258 119 -338L157 -328Q18 -134 64 -46Z";
        path(g,d,metal(g,p,-133,-234,85,-273),p[0],9);
        path(g,"M-23 -65Q-33 -201 -116 -278Q10 -163 21 -73",p[7]);
        path(g,"M-75 -181Q-60 -166 -49 -115",null,p[8],5);
        bead(g,p,0,104,17);
      });
      bead(g,p,0,0,88);star(g,0,0,80,5,-a,p[0],.36,p[8],4);
      flare(g,-220,-322,90+65*k,a*.2);flare(g,287,247,40);
    });
  }
  function turbine(g,{p,t,age,k}) {
    const a=age*2.7+.38*sin(t*3);
    halo(g,p,0,0,850);ring(g,p,0,0,475,29);
    for(let i=0;i<5;i++) {
      const d="M-60 -86C-300 -460 59 -538 270 -356C343 -275 136 -338 40 -42Z";
      at(g,0,0,a+i*TAU/5,1,1,()=>{
        path(g,d,metal(g,p,-192,-170,224,-386),p[0],11);
        path(g,"M-91 -190Q-228 -477 213 -385Q-140 -369 -91 -190",p[7]);
        for(let j=0;j<3;j++)path(g,"M-82 "+(-190-j*36)+"Q-48 -345 241 -350",null,p[3],5);
      });
    }
    for(let i=0;i<6;i++)oval(g,0,0,139+i*52,139+i*52,null,p[0]+"97",5);
    for(let i=0;i<13;i++)at(g,0,0,i*TAU/13,1,1,()=>path(g,"M76 0Q207 33 468 0",null,p[0],6));
    bead(g,p,0,0,125+12*k);star(g,0,0,79,6,a,p[1],.32,p[7],5);
    flare(g,-312,-354,85);
  }
  function iris(g,{p,k,t,age}) {
    const a=age*.36+sin(t*3)*.07;
    ring(g,p,0,0,480,68);
    for(let j=0;j<100;j++){
      at(g,0,0,a+j*TAU/100,1,1,()=>bar(g,455,-3,j%5?17:38,7,p[0]));
    }
    clip(g,"M-448 0a448 448 0 1 1 896 0a448 448 0 1 1 -896 0",()=>{
      const open=196+99*sin(t*5)-110*k;
      for(let i=0;i<9;i++) at(g,0,0,a+i*TAU/9,1,1,()=>{
        path(g,"M"+open+" -30Q364 -331 531 -193L498 243L"+(open*.76)+" "+(open*.645)+"Z",metal(g,p,open,-43,421,195),p[0],8);
      });
      oval(g,0,0,open,open,p[0],p[6],4);
      oval(g,0,0,open*.78,open*.78,glow(g,-41,-28,140,p[8],p[5],p[2],p[0]));
      flare(g,-37,-41,120+380*k,.18);
    });
    for(let i=0;i<4;i++) flare(g,cos(a+i*1.57)*472,sin(a+i*1.57)*472,57+i*16);
  }

  function bottle(g,{p,t,k,u}) {
    const body="M-85 -370C-69 -237 -205 -269 -210 -127L-224 306Q-229 401 -130 414L133 414Q227 396 223 305L209 -127C203 -264 78 -240 85 -370Z";
    const turn=.24*sin(t*2.7)-.14+.09*k;
    at(g,0,0,turn,1,1,()=>{
      path(g,body,metal(g,p,-210,0,214,22),p[0],19);
      clip(g,body,()=>{
        const y=-175+u*444;
        at(g,0,y,-turn*1.3,1,1,()=>{
          path(g,"M-392 11Q-161 -60 -7 0T480 10V980H-392Z",linear(g,0,0,0,563,p[7],p[5],p[4],p[1]));
          for(let j=0;j<27;j++){
            const Y=571-(t*(113+2*j)+j*127)%550;
            oval(g,210*sin(j*77+t*.3),Y,4+j%9,4+j%9,null,p[7],2);
          }
        });
        path(g,"M-145 -186L-166 330M-106 -211L-115 306M196 0L207 249",null,p[8]+"a5",16);
        path(g,"M-73 -336Q-83 -243 -169 -203L-106 -226Q-69 -250 -73 -336",p[8]);
        bar(g,-227,-52,454,245,linear(g,-224,0,230,0,p[5],p[1],p[0],p[0],p[3]));
        for(const y of [-37,175]) bar(g,-221,y,442,6,p[7]);
        star(g,0,67,113,8,t*.5,p[5],.35,p[8],4);
        oval(g,0,65,56,56,p[0]);drop(g,p,0,71,29);
        for(let j=0;j<4;j++)path(g,"M-223 "+(340+j*17)+"q220 19 446 0",null,p[1],6);
      });
      path(g,body,null,p[7],5);
      for(let i=0;i<3;i++)bar(g,-103,-438+i*33,206,29,metal(g,p,-105,0,104,0));
      for(let i=-6;i<=6;i++)bar(g,i*15,-437,5,61,p[0]+"80");
      flare(g,-174,-174,84+60*k,.19);
      for(let j=0;j<9;j++)drop(g,p,174*sin(j*34),-83+((j*111+t*42)%394),7+j%7);
    });
  }

  function grille(g,{p,k,t,n}) {
    // The hinges open on word attacks. A narrower bite for a longer hold.
    const jaw=92*k+15*sin(6*t);
    oval(g,0,0,710,280+jaw,p[0]);
    for(const side of [1,-1]) at(g,0,-side*(117+jaw),0,1,side,()=>{
      const lip="M-730 96C-507 45 -192 -398 0 -208C193 -393 523 52 730 96Q553 120 0 115Q-555 120 -730 96Z";
      path(g,lip,linear(g,0,-273,0,124,p[2],p[6],p[5],p[3],p[1]),p[0],14);
      path(g,"M-460 -30Q-229 -243 -22 -171Q-187 -204 -460 -30M124 -177Q223 -221 345 -119Q218 -185 124 -177",p[7]);
      path(g,"M-730 96Q-496 -157 0 -122Q505 -157 730 96L746 123H-746Z",p[0]);
    });
    for(const side of [1,-1]) at(g,0,-side*(173+jaw),0,1,side,()=>{
      for(let j=4;j>=0;j--)for(const i of [-1,1]){
        const x=i*(79+149*j-5*j*j);
        at(g,x,21-4*j*j,-i*.068*j,1-.08*j,side===1?1:.77,()=>{
          const fang=j===2;
          const d=fang?"M-74 -74Q-12 -144 70 -91Q96 29 10 151Q-9 181 -27 136Q-79 51 -74 -74Z":"M-69 -94Q-17 -129 62 -98Q90 -44 71 50Q65 88 -57 80Q-91 74 -69 -94Z";
          path(g,d,metal(g,p,-71,-14,93,-49),p[0],9);
          path(g,"M-58 -75Q-11 -105 50 -88L-50 -63Q-62 -20 -56 32Z",p[8]);
          if((j+side+n)%2!==0){
            star(g,0,0,56,4,t*.45+i,p[0],.25,p[7],4);bead(g,p,0,0,17);
          }
        });
      }
    });
    flare(g,-360,-84-jaw,91+71*k,.19);
    flare(g,140,126+jaw,69+37*sin(6*t),-.14);
  }

  function pulse(g,{p,k,t,n}) {
    const beat=1+.09*k+.045*max(0,sin(11*t))**6;
    at(g,0,4,.1*sin(t*3),beat,beat,()=>{
      const d="M0 372C-130 263 -457 51 -383 -202C-338 -352 -115 -386 0 -207C140 -413 370 -316 393 -161C436 60 162 226 0 372Z";
      for(let j=1;j<=4;j++) {
        const q=1+.48*((j/4+t*.63)%1);
        at(g,0,0,0,q,q,()=>fade(g,(1.48-q)*1.8,()=>path(g,d,null,p[4],9)));
      }
      path(g,d,glow(g,-116,-98,508,p[8],p[7],p[6],p[5],p[3],p[2],p[6]),p[0],17);
      path(g,d,null,p[7],5);
      path(g,"M-346 -74C-371 -269 -165 -381 -64 -226C-169 -297 -297 -254 -346 -74M30 -153Q145 -399 316 -232Q146 -327 30 -153",p[8]);
      path(g,"M-16 313C134 123 315 92 339 -124Q407 12 -16 313",p[5]);
      for(let j=0;j<3;j++) {
        const y=-73+j*69;
        for(const i of [-1,1])bead(g,p,i*46,y,21);
        tube(g,"M-46 "+y+"l92 38M46 "+y+"l-92 38",stops[1],11);
      }
      // A slanted strand of razor wire with a travelling highlight.
      at(g,0,0,-.4+.12*sin(2*t),1,1,()=>{
        tube(g,"M-472 -80Q-488 164 0 171Q484 166 480 -80",stops[1],19);
        for(let i=-5;i<=5;i++) {
          const X=i*77,Y=172-i*i*3.1;
          at(g,X,Y,-.07*i+.22*sin(t*4+i),1,1,()=>{
            path(g,"M-26 -13L-44 -53L13 -12L46 -20L23 -4L49 53L-10 11L-55 27L-14 -1Z",metal(g,stops[1],0,-26,0,27),p[0],3);
          });
        }
        flare(g,344*sin(t*2),141,91);
      });
      if(n)for(let i=-1;i<=1;i++)drop(g,p,i*116,337+310*((t*.9+i*.31+1)%1),27);
    });
  }

  function hand(g,{p,k,t}) {
    const d="M-140 512Q-146 318 -209 241L-370 35Q-406 -26 -345 -40Q-313 -54 -203 48L-250 -288Q-259 -357 -203 -359Q-175 -364 -161 -315L-108 -97L-113 -401Q-104 -466 -60 -451Q-25 -450 -18 -398L8 -108L41 -363Q52 -423 102 -410Q139 -399 134 -341L107 -67L185 -249Q206 -298 240 -280Q282 -264 263 -201L211 -5Q208 202 140 298L140 512Z";
    for(let i=3;i>0;i--) at(g,i*44,6*i,.053*i,1,1,()=>path(g,d,null,p[5-i],10));
    path(g,d,glow(g,17,85,475,p[8],p[7],p[6],p[3],p[1],p[5]),p[6],8);
    clip(g,d,()=>{
      for(const [x,y,a] of [[-211,-314,-.18],[-68,-404,-.09],[88,-367,.11],[222,-238,.3],[-333,3,-.67]]) {
        at(g,x,y,a,1,1,()=>{
          for(let j=0;j<4;j++)oval(g,0,7+j*67,41-j,63,glow(g,0,7+j*67,56,p[7-j],p[5-j],p[3]+"00"));
          for(let j=0;j<7;j++) oval(g,0,0,5+4*j,8+6*j,null,p[3],2);
        });
      }
      for(let j=0;j<13;j++)oval(g,-97,233,200-j*9,191-j*8,null,p[3]+"68",3);
      star(g,0,76,151+43*k,5,.23*sin(t*3)-PI/2,p[0],.46,p[8],8);
      star(g,0,76,78,5,.23*sin(t*3)-PI/2,p[5],.46);
      for(let j=0;j<3;j++)bar(g,-222,340+30*j,470,22,metal(g,p,-140,0,154,0));
    });
    flare(g,-134,354,56);
  }

  function key(g,{p,t,k}) {
    const a=sin(t*3)*.33+.36-.15*k;
    chain(g,p,-62,-991,354*sin(a)-90*cos(a),-354*cos(a)-90*sin(a),16,t);
    at(g,0,0,a,.83+.17*cos(t*4),1,()=>{
      const d="M-58 -120V432L0 480L92 389L32 335L96 286L39 232L96 184L56 149L83 124L64 57V-120Z";
      path(g,d,metal(g,p,-60,0,90,0),p[0],14);
      path(g,"M-36 -17V402M-20 1V377",null,p[8],5);
      const h="M0 22C-77 -25 -308 -203 -218 -315Q-132 -423 0 -308Q141 -423 218 -315C309 -203 77 -25 0 22Z";
      path(g,h,metal(g,p,-114,-330,108,-88),p[0],15);
      at(g,0,-80,0,.62,.62,()=>path(g,h,p[0],p[6],13));
      ring(g,p,-90,-357,99,19);
      star(g,0,-205,88,4,-t,p[8],.14);flare(g,-191,-300,65+.45*k);
      for(let j=0;j<4;j++)bar(g,-103,-18+j*22,205,20,metal(g,p,-101,0,102,0));
    });
  }

  function dicePair(g,{p,t,k,age}) {
    // Orthographic tumbling solids. The face transform also carries the pips.
    const marks=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
    for(let i=0;i<2;i++) {
      const a=age*2.15+i*1.8,b=t*.84+i, z=i?1:-1;
      const axes=[[cos(a),sin(a)*sin(b),-sin(a)*cos(b)],[0,cos(b),sin(b)],[sin(a),-cos(a)*sin(b),cos(a)*cos(b)]];
      const s=(i?172:216)*(1+.07*k);
      at(g,z*217,z*(190+52*sin(t*3)),z*.22+t*.37,s,s,()=>{
        axes.forEach(([x,y,d],j)=>{
          if(abs(d)<.002)return;
          const sign=Math.sign(d),[a,b]=axes[(j+1)%3],[c,e]=axes[(j+2)%3];
          g.save();g.transform(a,b,c,e,x*sign,y*sign);
          const f=new Path2D();f.roundRect(-1,-1,2,2,.17);
          paint(g,f,linear(g,-1,-1,.95,1,p[7-j],p[5-j],p[2+j],p[1]),p[0],.068);
          paint(g,f,null,p[7],.023);
          for(const m of marks[sign>0 ? j+1 : 6-j]){
            const u=(m%3-1)*.55,v=(Math.floor(m/3)-1)*.55;
            if(m===4)star(g,u,v,.31,5,-1.57,p[0],.43,p[7],.017);
            else {oval(g,u,v,.185,.185,p[0],p[7],.018);oval(g,u+.03,v+.07,.11,.056,p[3]);}
          }
          g.restore();
        });
      });
    }
  }

  function jersey(g,{p,t,k}) {
    const d="M-143 -419C-51 -358 53 -359 143 -419L318 -367L517 -82L318 53L239 -36L280 423Q0 472 -280 423L-239 -36L-318 53L-517 -82L-318 -367Z";
    const a=.07*sin(t*3);
    at(g,0,-k*23,a,1,1+.03*k,()=>{
      path(g,d,linear(g,-383,-13,365,61,p[3],p[1],p[4],p[2],p[1],p[3],p[2],p[5],p[1]),p[6],9);
      clip(g,d,()=>{
        for(const i of [1,-1])at(g,0,0,0,i,1,()=>{
          path(g,"M153 -427Q303 -346 216 -95L411 -317Z",p[5]);
          path(g,"M133 -431Q132 -334 283 -243L203 -418",p[7]);
          path(g,"M297 71L514 -94M271 37L498 -126",null,p[7],21);
          path(g,"M261 -117Q195 -32 211 232L159 64Q200 339 266 437",p[1]);
          star(g,140,-211,46,5,-1.57,p[7]);
        });
        for(let i=0;i<2;i++)path(g,"M-297 "+(358+i*35)+"q292 43 594 0",null,p[6+i],19);
        for(let j=0;j<6;j++) {
          const X=-250+92*j;
          path(g,"M"+X+" -402q"+(70*sin(t*4+j))+" 360 6 850l33 -1Z",p[0]+"59");
        }
        for(let j=-380;j<428;j+=10)bar(g,-465,j,921,1,p[8]+"23");
      });
      path(g,"M-138 -391Q0 -202 138 -391M-130 -401Q0 -251 130 -401",null,p[7],18);
    });
  }
  function zip(g,{p,u,t,k}) {
    const y=lerp(392,-474,u)+20*sin(t*6)-32*k;
    for(const i of [-1,1]) at(g,0,0,0,i,1,()=>{
      const d="M-1 "+y+" Q230 "+(y+48)+" 905 740L1722 756V-1590H-1Z";
      path(g,d,linear(g,0,0,548,0,p[1],p[3],p[2],p[0]),p[4],27);
      for(let j=-19;j<14;j++){
        const Y=j*59+12*i, a=Y-y;
        const x=a<=0?0:1.55*a-.00036*a*a;
        at(g,x,Y,a<=0?0:-.78,1,1,()=>{
          const d="M-18 -14H16V-21H98V21H16V14H-18Z";
          path(g,d,metal(g,p,0,-20,0,26),p[0],5);
        });
      }
    });
    at(g,0,y,0,1,1,()=>{
      path(g,"M-120 -88H120L78 113H-78Z",metal(g,p,-113,36,111,-24),p[0],11);
      at(g,0,0,.22*sin(t*5),1,1,()=>{
        tube(g,"M-37 0L-61 212Q0 275 61 212L37 0Z",p,29);
        bead(g,p,0,0,47);flare(g,-22,-12,56);
      });
    });
  }
  function wings(g,{p,t,k}) {
    const a=.12*sin(t*5)+k*.22;
    for(const i of [-1,1]) at(g,i*88,42,0,i,1,()=>{
      for(let j=10;j>=0;j--)at(g,0,0,a+j*.117,1-j*.038,1,()=>{
        const d="M0 45Q160 -225 537 -354Q458 -144 168 -29L351 -79Q178 57 0 45Z";
        path(g,d,metal(g,p,203,-228,317,-33),p[0],11);
        path(g,"M0 31Q187 -173 489 -312Q183 -156 0 31",p[8]);
      });
    });
    ring(g,p,0,0,154,32);
    star(g,0,0,230,4,t*.44,metal(g,p,-100,0,109,0),.24,p[0],10);
    bead(g,p,0,0,49);
    flare(g,-39,-9,73+141*k);
  }

  function sun(g,{p,t,k,n,age}) {
    const cold=stops[n%2?4:1], hot=stops[n%2?5:2];
    if(n%2) {
      // The second exposure blows out, then closes like a shutter.
      const q=1+.13*k+.21*sin(age*4),a=t*.49;
      for(let j=12;j>=1;j--) {
        const col=j%2?hot:cold;
        at(g,0,0,a+j*.19,1,1,()=>{
          const r=(244+j*47)*q;
          star(g,0,0,r,9,0,col[j%2?2:1],.76,col[7-j%5],7);
        });
      }
      at(g,0,0,-a,1,1,()=>{
        ring(g,hot,0,0,393*q,55);bead(g,cold,0,0,359*q);
        for(let i=0;i<8;i++)bead(g,hot,393*q*cos(i*PI/4),393*q*sin(i*PI/4),29);
      });
      return;
    }
    for(const i of [-1,1]) {
      const col=i<0?cold:hot;
      g.save();
      const cut=new Path2D("M-91 -2200L27 -226L-53 2L58 -20L-18 205L140 2200L"+(3500*i)+" 2200L"+(3500*i)+" -2200Z");
      g.clip(cut);
      halo(g,col,106*i,0,1240,5);
      const q=1+.09*k;
      at(g,0,0,i*t*.16,q,q,()=>{
        star(g,0,0,671+37*sin(t*4),n%2?17:24,0,glow(g,0,0,713,col[1],col[2],col[7],col[4]),.54,col[6],4);
        for(let j=0;j<7;j++)oval(g,0,0,222+21*j,222+21*j,null,col[7-j],9);
        oval(g,0,0,228,228,glow(g,-41,-80,300,col[8],col[7],col[4],col[2],col[6]));
      });
      g.restore();
    }
  }
  function atom(g,{p,t,k,age}) {
    halo(g,p,0,0,817,4);
    for(let i=0;i<3;i++)at(g,0,0,i*PI/3+age*.28,1,1,()=>{
      const a=i*TAU/3+age*2.9;
      oval(g,0,0,602,154,null,metal(g,p,-507,0,524,0),16);
      bead(g,p,602*cos(a),154*sin(a),44+22*sin(a));
    });
    burst(g,p,44,138,547,t*.27);
    star(g,0,0,464+63*k,8,t*.54,metal(g,p,-340,-115,339,126),.26,p[6],4);
    bead(g,p,0,0,122);flare(g,-68,-75,174);
  }
  function comet(g,{t,k,p,u}) {
    const a=sin(t*3)*.125;
    // The winged badge sheds its wings. The central star goes into free fall.
    at(g,-101+207*(1-u),-83+156*u,a+.37,1,1,()=>{
      for(let j=0;j<21;j++) {
        const y=380*sin(j*8.15),s=863+419*sin(t*4.5+j*8);
        path(g,"M-116 "+y+" Q99 "+(y*.26)+" "+s+" "+(y-s*.56)+"L-51 "+(y*.5)+"Z",linear(g,-85,0,s,0,p[5],p[2],p[1]+"00"));
      }
      at(g,-145,27,t*1.72,1,1,()=>{
        star(g,0,0,405+63*k,5,0,metal(g,p,-220,-128,214,105),.47,p[0],14);
        star(g,0,0,290,5,0,p[0],.4,p[6],8);
        star(g,0,0,202,5,0,p[7],.34);
        bead(g,p,0,0,68);
        flare(g,-164,36,117+.34*k);
      });
    });
  }
  function scope(g,{p,k,t,n,u,W,H,S}) {
    const L=max(W,H)/S;
    for(let j=0;j<3;j++){
      const d=new Path2D(), cycle=t*3+j*.26;
      for(let x=-L;x<=L;x+=7) {
        const a=x/192+cycle, z=sin(a)*cos(a*.37+t);
        const y=(242+118*k)*z**7+18*sin(a*2)-j*38;
        d.lineTo(x,y);
      }
      paint(g,d,null,p[7-2*j],16-4*j);
    }
    for(let i=-16;i<=16;i++) {
      const h=57+200*(.5+.5*cos(i*.36-t*3))**4;
      for(let j=0;j<h/30;j++)bar(g,i*61,393-30*j,48,20,p[2+j%6]);
    }
  }
  // Family, framing, base heat ramp, rake, type finish.
  const plates = {
    boot:    [atom,    "any150","across", 1,-.12,"cut"],
    coldhot: [sun,     "anton", "split",  0,-.07,"split"],
    bottle:  [bottle,  "fraktur","right", 4, .04,"liquid"],
    bunny:   [rabbit,  "mania", "left",   0,-.1, "ink"],
    tee:     [jersey,  "any50", "chest",  2, 0,  "team"],
    drive:   [wheel,   "any50","left",   2,-.12,"speed"],
    impact:  [grille,  "any150","mouth",  0, .01,"grill"],
    hands:   [hand,    "marker","right",  3,-.13,"ink"],
    runway:  [iris,    "sixcaps","left",  5, .04,"cut"],
    pulse:   [pulse,   "fraktur","right", 2,-.09,"gold"],
    breath:  [wings,   "pinyon","lower",  1,-.08,"liquid"],
    tears:   [eye,     "any100","lower",  5, .03,"liquid"],
    curtain: [zip,     "sixcaps","across",0,-.08,"cut"],
    fall:    [comet,   "mania", "above",  3, .04,"ink"],
    stall:   [scope,   "jersey","across", 4,-.08,"split"],
    ceiling: [turbine, "neon",  "right",  1,-.03,"liquid"],
    tumble:  [dicePair,"jersey","left",   3,-.13,"team"],
    home:    [key,     "pinyon","right",  1,-.14,"gold"],
    breaks:  [rabbit,  "jersey","lower",  1, 0,  "fade"]
  };

  function layout(name,W,H,n) {
    const [,font,place,way,rot,effect]=plates[name], tall=W<H, narrow=W/H<1.32;
    const left=(place==="left")!==(n%2===1);
    let x=.5,y=.5,S=1,tx=.5,ty=.5,width=.84,height=.45;
    if(place==="left"||place==="right") {
      if(narrow) {
        y=.332;ty=.763;width=.796;height=.266;S=min(1.05,H/1570);
      }else{
        x=left ? .262:.738;tx=1-x;width=.408;height=.57;S=min(.95,W/1700);
      }
      if(name==="drive")S*=1.17;
      if(name==="bunny")S*=.966;
      if(name==="tumble")S*=.784;
      if(name==="home")S*=.92;
    }else if(place==="above"||place==="lower") {
      const top=place==="above";
      y=top ? .669:.364;ty=top ? .207:.777;
      S=name==="tears"?min(1.17,W/1140):min(.91,W/1220);width=.78;height=.233;
      if(tall){S*=1.05;if(name==='breath'){y=.39;ty=.682;}if(top)ty=.26;}
      if(name==="breaks")S=tall ? .95:.82;
    }else if(place==="chest") {
      S=tall?1.49:1.13;
      width=S*380/W;height=S*353/H;ty=.5+46*S/H;
    }else if(place==="mouth") {
      S=tall?1.37:1.134;
      height=tall ? .19:.201;width=.71;
    }else if(place==="split") {
      S=tall?1.08:.95;height=tall ? .55:.6;width=.786;
    }else if(place==="across"){
      height=tall ? .408:.436;width=.756;
    }
    return {font,rot,effect,place,x:W*x,y:H*y,S,bx:W*tx,by:H*ty,bw:width*W,bh:height*H,tall};
  }

  // Lay out the whole line just once. Each glyph keeps its own source word,
  // anticipation-free entrance and authored hold. Blank space reserves future ink.
  function lettering(words,l,boundaries=[]) {
    if(!words.length)return ()=>{};
    const {font,effect,bx,by,bw,bh,rot}=l;
    const script=font==="pinyon", gothic=font==="fraktur";
    const face='160px "'+font+'", "any100", sans-serif';
    const probe=board(1,1).getContext("2d");probe.font=face;
    const units=[],gap=script?33:39;
    let join=false;
    for(const word of words){
      let s=says(word);
      if(!script&&!gothic&&!word.yours&&word.sung==null)s=s.toUpperCase();
      const seq=/[\u0590-\u109f\u1780-\u17ff\u200d]/.test(s)?[s]:glyphs(s);
      // The script face needs joining strokes. Shape each word as a unit unless
      // an authored run asks for staggered letters.
      const letters=script&&!word.over&&!word.run?[s]:seq;
      // 'space' follows the token. Never wrap between parts of a split word.
      const unit=(join&&!boundaries.includes(word)&&units.pop())||{chars:[],w:0,gap};
      join=word.space===false;
      for(let j=0;j<letters.length;j++){
        const c=letters[j],m=probe.measureText(c),advance=m.width;
        const time=word.start+(lag?lag(word,j):0);
        const dx=unit.w+advance*.5;
        unit.chars.push({c,dx,advance,time,top:m.actualBoundingBoxAscent||119,bottom:m.actualBoundingBoxDescent||0,
          left:unit.w-(m.actualBoundingBoxLeft||0),right:unit.w+(m.actualBoundingBoxRight||advance)});
        unit.w+=advance+(script?0:font==="sixcaps"?5:1);
      }
      if(unit.chars.length)units.push(unit);
    }
    if(!units.length)return ()=>{};
    const pack=rows=>{
      const aim=(units.reduce((s,u)=>s+u.w+u.gap,0)-rows*gap)/rows;
      const arr=[];let row;
      for(let i=0;i<units.length;i++){
        const u=units[i];
        if(!row||(arr.length<rows&&units.length-i>=rows-arr.length &&
            (row.w+(u.gap+u.w)*.48>aim || units.length-i===rows-arr.length))){
          row={w:0,chars:[],top:0,bottom:0,lo:0,hi:0};arr.push(row);
        }
        if(row.chars.length)row.w+=u.gap;
        for(const a of u.chars) {
          row.chars.push({...a,x:row.w+a.dx});
          row.lo=min(row.lo,row.w+a.left);row.hi=max(row.hi,row.w+a.right);
          row.top=max(row.top,a.top);row.bottom=max(row.bottom,a.bottom);
        }
        row.w+=u.w;
      }
      const h=arr.reduce((s,r)=>s+r.top+r.bottom,0)+22*(arr.length-1);
      const w=max(...arr.map(r=>r.hi-r.lo),1);
      const ax=bw/w,ay=bh/h;
      return {arr,h,w,ax,ay,score:min(ax,ay)*.8+min(ax,ay*1.35)*.2};
    };
    let best=pack(1);
    const count=effect==="grill"?(!l.tall&&units.length<=2?1:2):l.tall||l.place==="chest"?4:3;
    for(let i=2;i<=min(units.length,count);i++) {
      const row=pack(i);
      if(row.score>best.score*1.04)best=row;
    }
    const {arr,h,ax,ay}=best;
    const sy=min(ay,ax*(script?1.12:1.65));
    const thick=script?2:gothic?3:font==="sixcaps"?3.2:1.3;
    const skew=effect==="speed"||effect==="cut"?-.13:0;
    return function type(g,z) {
      const {p,t,k,age,u,n}=z;
      const team=l.place==="chest", shake=team ? .07*sin(t*3):0;
      const tilt=rot+shake+(effect==="team"&&!team ? .033*sin(t*4):effect==="ink" ? .025*k:effect==="split" ? .045*sin(t*3):0);
      const offset=team?(-23*k*l.S):0;
      const stretch=1+.02*k, extra=effect==="fade"?clamp((1-u)*7):1;
      const padding=abs(sin(tilt))*.65;
      const zoom=min(1,(z.W*.95)/(bw+bh*padding),(z.H*.92)/(bh+bw*padding));
      fade(g,extra,()=>at(g,bx,by+offset,tilt,zoom*stretch,zoom*sy*stretch,()=>{
        g.font=face;g.textAlign="center";g.textBaseline="alphabetic";g.lineJoin="round";
        let y=-h*.5;
        for(const row of arr) {
          y+=row.top;
          // Reserve room for the italic overhang on narrow lines and bound the
          // entrance in screen space. A short word can be much larger than its em.
          const span=max(1,row.hi-row.lo);
          const safe=skew&&span<260?span+abs(skew)*row.top*1.8:span;
          const sx=min(bw/safe,sy*(script?1.16:effect==="grill"?1.4:1.72));
          const mid=(row.hi+row.lo)*.5;
          at(g,0,y,0,sx,1,()=>{
            g.transform(1,0,skew,1,0,0);
            const roll=sin(t*3.1)*.12;
            const foil=linear(g,0,-row.top*(1.17+roll),0,max(9,row.bottom)+row.top*(.22-roll),p[7],p[8],p[7],p[4],p[8],p[7]);
            const cold=linear(g,0,-row.top,0,2,"#f7ffff","#84fffd","#388bff","#dcffff");
            const fire=linear(g,0,-row.top,0,3,"#ffffed","#fff990","#ffae12","#ff4817");
            for(const a of row.chars) {
              const d=t-a.time;
              if(d<0)continue;
              const hit=exp(-14*d),x=a.x-mid;
              const dy=team?sin(t*4+x*.018)*7:effect==="liquid"?sin(x*.01+t*4)*6:0;
              const lift=(effect==="speed"?0:14*hit)+dy+(effect==="grill"?4*cos(x*.011+t*5):0);
              const scale=1+hit*.13+(effect==='cut' ? .076*sin(x*.01+t*3):0);
              const cool=effect==="split"&&(arr.length>1?row===arr[0]:x<0);
              const fill=effect==="split"?(cool?cold:fire):d<.115?p[8]:
                ["gold","grill","cut","speed"].includes(effect)?foil:
                effect==="ink"?p[8]:p[d>.92?7:8];
              const drift=effect==="speed"?-58*hit+7*sin(t*5):effect==="split"?(cool?1:-1)*(12*sin(t*3)+29*hit):0;
              const limit=(l.tall ? .041:.068)*bw/sx;
              const slide=max(-limit,min(drift,limit));
              const angle=effect==="ink" ? .085*sin(x*.21)*exp(-4*d):0;
              at(g,x+slide,lift,angle,1,scale,()=>{
                const stroke=(color,w,dx,dy)=>{g.strokeStyle=color;g.lineWidth=w;g.strokeText(a.c,dx,dy);};
                if(effect==="speed") {
                  if(a===row.chars[0])for(let j=0;j<4;j++)bar(g,-a.advance*.5-80-31*sin(t*8+j),-row.top*.86+23*j,79+30*sin(t*8+j),5,p[3+j]);
                  stroke(p[4],12,-10,9);
                }
                if(effect==="cut"||effect==="team")stroke(p[4],13,-10,11);
                if(effect==="ink")stroke(p[4],15,4,6);
                if(effect==="liquid")stroke(p[4],11,0,5+5*sin(x*.02+t*4));
                stroke(p[0],effect==="grill"?15:10,0,0);
                if(thick>1)stroke(fill,thick,0,0);
                g.fillStyle=fill;g.fillText(a.c,0,0);
              });
            }
          });
          y+=row.bottom+22;
        }
      }));
    };
  }

  // Light leaks and screen printing. Keep the grain on a single small tile.
  let grain;
  function emulsion(g,W,H,t) {
    if(!grain) {
      grain=board(144,144);
      const c=grain.getContext("2d");let seed=721;
      for(let j=0;j<3900;j++) {
        seed=(seed*16807)%2147483647;
        bar(c,seed%144,(seed>>10)%144,1,1,j%2?"#00000051":"#ffffff3a");
      }
      for(let j=0;j<144;j+=4)bar(c,0,j,144,1,"#00000020");
    }
    const x=-Math.floor(t*13)%144;
    g.save();g.translate(x,0);
    g.fillStyle=g.createPattern(grain,"repeat");g.fillRect(0,0,W-x,H);g.restore();
  }

  function field(g,name,z,l) {
    const {W,H,p,t,k,u,age,n}=z, {x,y,S}=l;
    bar(g,0,0,W,H,p[0]);
    if(name==="coldhot") {
      bar(g,0,0,W,H,n%2?linear(g,0,0,0,H,stops[4][3],p[0],stops[5][3]):linear(g,0,0,W,0,stops[1][2],stops[1][0],stops[2][0],stops[2][2]));
    }else if(name==="boot"||name==="stall"||name==="hands"){
      for(let i=0;i<W;i+=69)bar(g,i,0,1.5,H,p[2]+"63");
      for(let j=0;j<H;j+=69)bar(g,0,j,W,1.5,p[2]+"63");
      halo(g,p,x,y,838,3);
    }else if(name==="drive"||name==="fall"||name==="runway"){
      bar(g,0,0,W,H,linear(g,0,0,0,H,p[1],p[0],p[2],p[1]));
      at(g,0,0,-.17,1,1,()=>{
        for(let i=0;i<38;i++){
          const a=((age*(1+i%5*.28)+i*.73)%1)*W*1.65;
          const h=H*1.5*((i*.393)%1);
          bar(g,a-W*.79,h,W*.64,2+i%8,linear(g,a-W*.79,0,a-W*.15,0,p[0]+"00",p[2+i%5]));
        }
      });
    }else if(name==="tee"||name==="bottle"||name==="tumble") {
      at(g,x,y,age*.1,1,1,()=>burst(g,p,34,144,max(W,H)*1.6));
      halo(g,p,x,y,702,5);
    }else if(name==="pulse"||name==="tears"||name==="bunny") {
      bar(g,0,0,W,H,linear(g,0,0,0,H,p[0],p[2],p[0]));
      halo(g,p,x,y,742,5);
    }else {
      halo(g,p,x,y,912,3);
    }
    const depth=1+.086*exp(-age*6)+.018*k;
    // Keep the letters in place while the subject crosses the lens.
    const arrival=exp(-age*6.4), late=clamp((u-.66)/.34)**3;
    const rush=name==="bunny"&&n%2 ? .54*late:name==="runway" ? .62*arrival:
      name==="tears" ? .2*(1-u):name==="pulse" ? .33*arrival:0;
    const move=name==="drive"?(l.x<W/2?-1:1)*(-620*arrival+290*late):0;
    const lift=name==="bottle"||name==="tumble"?-400*arrival:name==="breath"?108*arrival:
      name==="bunny"?-185*arrival:0;
    const art=plates[name][0];
    at(g,x+move,y+lift,0,S*(depth+rush),S*(depth+rush),()=>{
      if(name==="breaks") {
        fade(g,clamp((.77-u)*2.65),()=>rabbit(g,z,true));
      }else art(g,z);
    });
    fade(g,.4,()=>emulsion(g,W,H,t));
    // Only the temperature survives the last exposure.
    if(name==="breaks") {
      fade(g,clamp((u-.55)*3.1),()=>{
        g.font='190px "jersey", monospace';g.fillStyle=p[8];g.textAlign="center";g.textBaseline="middle";
        g.fillText(z.temp.toFixed(1)+"°",W*.5,H*.456);
      });
    }else {
      g.save();g.translate(44,H-42);
      g.font='39px "jersey", monospace';g.textAlign="left";g.textBaseline="middle";
      const label=z.temp.toFixed(1)+"°C";
      g.strokeStyle=p[0];g.lineWidth=7;g.strokeText(label,0,0);
      g.fillStyle=p[8];g.fillText(label,0,0);
      for(let j=0;j<16;j++)bar(g,121+j*8,6,6,-(6+(j%4===0?8:3)),p[1+Math.floor(j/2)]);
      const q=clamp((z.temp-36.6)/4.3);
      bar(g,121+q*120,-17,5,31,p[8]);g.restore();
    }
  }

  function scene(name) {
    return function prepare({W:width,H:height},words,{shot,title,until}) {
      const px=min(width,height)/1000,W=width/px,H=height/px;
      const {from,n=0,way,fever}=shot, duration=max(.05,(until??shot.until??from+3)-from);
      const l=layout(name,W,H,n),p=stops[way]||stops[plates[name][3]];
      const set=!words.length&&name==="boot"?[{text:title||"FEVER",start:from,end:from+duration}]:words;
      const print=lettering(set,l,shot.boundaries);
      function state(t) {
        const age=max(0,t-from),u=clamp(age/duration);
        let k=0;
        for(const word of words) {
          const d=t-word.start;
          if(d>=0&&d<.8)k=max(k,exp(-6*d)*(.24+.76*sin(min(d*21,PI/2))));
        }
        return {W,H,S:l.S,t,age,u,k,n,p,temp:fever?fever(t):36.6};
      }
      function layer(g,t,draw) {
        g.save();g.scale(px,px);g.lineJoin=g.lineCap="round";
        draw(g,state(t));g.restore();
      }
      const art=(g,t)=>layer(g,t,(c,z)=>field(c,name,z,l));
      const lyrics=(g,t)=>layer(g,t,print);
      const draw=(g,t)=>{art(g,t);lyrics(g,t);};
      return Object.assign(draw,{art,lyrics});
    };
  }

  // Keep the existing cue vocabulary so timing and lyric edits survive the cut.
  const CUES = [
    [/\bcold\b.*\bhot\b/, "coldhot"], [/\blitre|liter\b/, "bottle"], [/\bbunny\b/, "bunny"], [/\bblood\b|\btee\b/, "tee"], [/\bdrivin|\btop off\b|\bfast life\b/, "drive"],
    [/\bwait\b/, "hands"], [/\bsideways\b/, "tumble"], [/\b(leap|fallin\w*)\b/, "fall"], [/\bcurtain\b/, "curtain"], [/\b(bathroom|sins)\b/, "stall"], [/\bceiling\b/, "ceiling"], [/\bhouse\b/, "home"],
    [/\b(heart|chest)\b/, "pulse"], [/\bbreath\b/, "breath"], [/\b(tears|cryin\w*)\b/, "tears"], [/\b(moments|frame|runways?|paris)\b/, "runway"],
  ];
  const other=["impact","tumble","runway","stall","breath","tee","bunny","pulse","ceiling","curtain"];
  function phrase(words,boundaries,read) {
    return words.map((w,i)=>(i>0&&(words[i-1].space!==false||boundaries.includes(w))?" ":"")+read(w)).join("");
  }
  function script({lines,duration,title="FEVER"}) {
    const whole=[];
    for(const l of lines){
      if(!l.words.length)continue;
      const start=min(l.start,...l.words.map(w=>w.start)),end=max(l.end,...l.words.map(w=>w.end??w.start));
      const last=whole[whole.length-1];
      if(last&&((l.line!=null&&l.line===last.line)||start<last.end||start<=last.start)){
        if(last.line!==l.line||l.line==null)last.boundaries.push(l.words[0]);
        last.end=max(last.end,end);last.words=last.words.concat(l.words);last.chorus||=l.chorus;last.line=l.line;
      }else whole.push({start,end,line:l.line,boundaries:[],words:l.words.slice(),chorus:l.chorus});
    }
    if(!whole.length)return [];
    const first=whole[0].start, end=whole[whole.length-1].end, stop=max(end,duration||end);
    const fever=t=>{
      const rise=clamp((t-first)/max(.01,end-first))**.81;
      const cool=clamp((t-end)/max(.1,(stop-end)*.77));
      return 36.6+(4.1*rise+.08*sin(t*3)*rise)*(1-cool*cool*(3-2*cool));
    };
    let cursor=0;
    const shots=[],takes=new Map(), memory=new Map();
    function add(name,from,words=[],chorus=false,boundaries=[]){
      const prev=shots[shots.length-1],n=takes.get(name)||0;
      takes.set(name,n+1);
      const base=plates[name][3];
      let way=n&&name!=="breaks"?[base,5,1,2,4,0][n%6]:base;
      if(name==="coldhot")way=n%2?2:0;
      else if(prev&&prev.way===way&&name!=="breaks")way=way===2?0:2;
      if(prev)prev.until=from;
      shots.push({scene:name,from,until:stop,way,n,fever,words,chorus,boundaries,force:chorus?1:.64,wipe:"cut",
        label:words.length?phrase(words,boundaries,says):title});
    }
    if(first>2.5)add("boot",0);
    for(let i=0;i<whole.length;i++) {
      const {start,words,chorus,boundaries}=whole[i],last=whole[i-1];
      const said=phrase(words,boundaries,w=>w.text).toLowerCase();
      const from=max(start-.12,last?last.end:-1);
      if(last&&from-last.end>3.9)add(i%2?"ceiling":"breath",last.end+.32);
      let name=CUES.find(([re])=>re.test(said))?.[1]||memory.get(said);
      if(!name){
        do {name=other[cursor++%other.length];} while(shots[shots.length-1]?.scene===name);
        memory.set(said,name);
      }
      add(name,from,words,chorus,boundaries);
    }
    if(stop-end>2.4)add("breaks",end+.18);
    return shots;
  }
  return {
    id:"fever",name:"Fever",
    match: (title, artists) => /^fever( [([]?solo[)\]]?)?$/i.test(title.trim()) && artists.some((a) => /\b(fakemink|buckshot)\b/i.test(a)),
    casts:[{loud:["any","anton"],voice:"any",odd:"jersey"}],
    needs:["fraktur","mania","neon","marker","sixcaps","pinyon"],
    hits:["slam","punch","whip"],knock:0,shout:0,gusto:0,grit:.03,ways:[0,1,2],wipes:["cut"],
    odds:{},titles:["crowd","tunnel","wheel"],photos:[],inks,
    scenes:Object.fromEntries(Object.keys(plates).map(name=>[name,scene(name)])),script
  };
});
