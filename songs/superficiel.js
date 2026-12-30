// Superficiel • BLOWSOM   /   NACRE
// A wind-up jewel on a lacquer turntable. The coating peels. The wings were cut
// from a packing box. Fold the set back into the camera's one good angle.
// The stage has no access to the lyrics. Its textures contain no type.
// The scene painter exposes .art(g,t) and .lyrics(g,t) for separate rehearsals.
"use strict";
Show.tailor((kit) => {
  const { clamp, lerp, TAU, dice, board } = kit;
  const { sin, cos, min, max, PI } = Math;
  const NIGHT = "#100d19", PALE = "#fff4d8", LIME = "#daff52";
  const plainly = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const isTitle = (w) => /^superficiel(le)?s?$/.test(plainly(w.text));
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
  const ramp = (t, a, b) => ease((t - a) / max(0.001, b - a));
  const fill = (g, x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const stroke = (g, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(); };
  const line = (g, x, y, a, b, color, w) => { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); stroke(g, color, w); };
  const ellipse = (g, x, y, w, h, color, a = 0) => {
    g.beginPath(); g.ellipse(x, y, w, h, a, 0, TAU); g.fillStyle = color; g.fill();
  };
  function tint(grad, stops) {
    stops.forEach((v, i) => Array.isArray(v) ? grad.addColorStop(v[0], v[1]) : grad.addColorStop(i / (stops.length - 1), v));
    return grad;
  }
  const shade = (g, x, y, a, b, ...stops) => tint(g.createLinearGradient(x, y, a, b), stops);
  const lens = (g, x, y, r, ...stops) => tint(g.createRadialGradient(x, y, 0, x, y, r), stops);
  function glimmer(g, x, y, r, a = 1, hue = "#fffad2") {
    g.save(); g.globalAlpha *= a;
    ellipse(g, x, y, r, r, lens(g, x, y, r, hue, hue + "33", hue + "00"));
    g.translate(x, y); g.rotate(0.22);
    for (let k = 0; k < 2; k++) {
      ellipse(g, 0, 0, r * 0.035, r * (k ? 0.52 : 1.15), "#ffffec");
      g.rotate(PI / 2);
    }
    g.restore();
  }

  // At macro distance the pearls have a cool rim, a warm reflected floor and two soft boxes.
  function pearl(g, x, y, r, slot, a, phase) {
    g.save(); g.translate(x, y); g.scale(r, r);
    ellipse(g, 0, 0, 1, 1, lens(g, -0.31, -0.42, 1.54,
      "#ffffff", "#fff4d8", "#f7e6ea", "#b89ec2", "#66547e", "#292337", "#f7eca8"));
    g.clip();
    ellipse(g, 0, 0, 1, 1, lens(g, 0, 0, 1, "#ffe6b100", [0.66,"#fff8df03"], [0.86,"#98eaff42"], [0.965,"#fffdf5d9"], "#d6c1ed"));
    const wave = 0.13 * sin(phase);
    g.save(); g.rotate(-0.49 + wave);
    ellipse(g, wave, -0.52, 0.69, 0.067, "#ffffffef");
    ellipse(g, wave, -0.41, 0.57, 0.012, "#ffffffc9");
    ellipse(g, 0.16, 0.73, 0.36, 0.035, "#e5ff86c0");
    g.restore();
    g.beginPath(); g.arc(0, 0, 0.85, 5.0, 6.61); stroke(g, "#fffdf1b8", 0.028);
    if (slot > 0) {
      g.rotate(a); g.globalAlpha *= slot;
      fill(g, -1, -0.135, 2, 0.27, shade(g, 0, -0.135, 0, 0.135, "#221727", "#0f0810", "#584247", "#fff8d3"));
      line(g, -1, -0.14, 1, -0.14, "#fff9ec", 0.025);
    }
    g.restore();
  }

  // Wing space. Each cut has its own outline, veins, fringe and three layers of scales.
  const blades = [
    [[8,-22],[86,-151],[160,-207],[244,-247],[320,-267],[382,-259],[356,-209],[350,-156],[329,-110],[308,-65],[275,-32],[236,1],[176,26],[80,31],[10,14]],
    [[7,-4],[138,-25],[243,-32],[277,24],[268,87],[239,129],[213,169],[175,194],[153,274],[139,288],[133,260],[142,192],[112,185],[78,164],[45,128],[16,80],[7,14]]
  ];
  function contour(g, leaf) {
    g.beginPath(); g.moveTo(leaf[0][0], leaf[0][1]);
    for (let i = 1; i < leaf.length - 1; i++) {
      const [x,y] = leaf[i], [u,v] = leaf[i+1];
      g.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2);
    }
    g.lineTo(...leaf[leaf.length-1]); g.closePath();
  }
  function eye(g, x, y, r, a, long, dark) {
    g.save(); g.translate(x,y); g.rotate(a); g.scale(r, r*long);
    const rings = dark ? ["#32233f","#eecc76","#201427","#3a1645","#b167d5","#120b21","#edff88"] :
      ["#161020","#ffdf98","#362043","#b2eee2","#364871","#20162a","#ffbd94"];
    [1,.93,.87,.77,.71,.58,.22].forEach((size,i) => ellipse(g, i > 4 ? -.065 : 0,0,size,size,rings[i]));
    ellipse(g,.24,-.22,.13,.06,"#fff9ce",-.6);
    g.restore();
  }
  function enamel(g, lower, rand) {
    const dir = lower ? 1 : -1;
    const leaf = blades[+lower];
    g.save(); contour(g,leaf); g.clip();
    const foil = lower ? ["#21102e","#4c247d","#9266c6","#f596a7","#ffe7a4","#b4567c","#211332"] :
      ["#2f1654","#5655c8","#6bdcd9","#f6f7bb","#ffc2eb","#a48af9","#422269","#151225"];
    fill(g,0,-300,400,600,shade(g,20,0,320,dir*200,...foil));
    // Slim hand-shaped compartments, graduated from the root to the edge.
    const tips = lower ? [[300,13],[285,78],[255,125],[219,164],[181,204],[143,283],[113,212],[76,185],[36,148],[15,94]] :
      [[162,-231],[249,-275],[348,-287],[393,-261],[375,-207],[366,-147],[346,-91],[325,-53],[280,-15],[228,19],[170,43]];
    for (let i=0;i<tips.length-1;i++) {
      const [a,b]=tips[i], [c,d]=tips[i+1], x=(a+c)/2, y=(b+d)/2;
      const f=lower?-.16:.18, dx=y*f, dy=-x*f;
      g.beginPath(); g.moveTo(8,0);
      g.quadraticCurveTo(a*.57+dx,b*.57+dy,a,b);
      g.lineTo(c,d); g.quadraticCurveTo(c*.57+dx,d*.57+dy,8,0);
      g.fillStyle=shade(g,0,0,x,y,"#110930ed","#1a0a4b18",[.53,i%2?"#fff1c946":"#c7ffff24"],[.78,"#1d10329a"],"#100921");g.fill();
      stroke(g,"#2a113bc2",1.9);
      g.beginPath(); g.moveTo(26,dir*4);
      g.quadraticCurveTo(a*.57+dx+2,b*.57+dy+1,a+2,b+1);stroke(g,"#fffbd49f",1);
      const ang=Math.atan2(y,x);
      for(let j=0;j<3;j++){
        const s=.68+j*.066, u=1-s;
        const xx=u*u*8+2*s*u*(x*.57+dx)+s*s*x, yy=2*s*u*(y*.57+dy)+s*s*y;
        ellipse(g,xx,yy,j===0?10:4.7,j===0?3.8:2.1,j===2?"#fffae5":j?"#ffb28d":"#ece8a6",ang);
      }
    }
    // Hairline rays and individual reflective flakes. These never run per frame.
    for(let i=0;i<2400;i++){
      const a=rand()*(lower?1.52:1.04)+ (lower?-.1:-.99), d=rand()*(lower?290:437);
      const x=cos(a)*d+6, y=sin(a)*d, l=1+rand()*22;
      line(g,x,y,x+l*cos(a),y+l*sin(a),rand()<.52?"#fffdd244":"#1d063430",.2+rand()*.65);
    }
    for(let i=0;i<5100;i++){
      const x=rand()*385, y=(rand()*341-45)*dir;
      fill(g,x,y,rand()*1.8+.22,rand()*1.1+.2,i%3?"#ffface66":"#12144255");
    }
    if(lower) {
      eye(g,146,101,47,.66,.85,true);
      eye(g,214,56,17,.43,.75,false);
      ellipse(g,144,234,3.8,28,"#eeff81",.14);
    }else{
      eye(g,263,-142,38,-.60,.70,false);
      eye(g,309,-199,15,-.55,.70,true);
      g.beginPath(); g.moveTo(41,-47);g.quadraticCurveTo(121,-195,323,-230);stroke(g,"#fff4c282",3.3);
    }
    g.restore(); contour(g,leaf);stroke(g,"#241326",6);stroke(g,"#ecad85",2.4);stroke(g,"#fffbd3",.82);
  }
  function kraft(g,lower,rand) {
    const leaf=blades[+lower];
    g.save(); contour(g,leaf);g.clip();
    fill(g,0,-300,400,600,shade(g,15,-30,286,155,"#764129","#d39b55","#b97647","#edc98e"));
    for(let x=-175;x<496;x+=5.8)line(g,x,-315,x+98,315,"#2c131420",1.2);
    for(let k=0;k<7300;k++){
      const x=rand()*390,y=(rand()*345-50)*(lower?1:-1),u=rand()*4;
      line(g,x,y,x+u,y+rand()*2,k%3?"#5b2b1d32":"#fff7c245",.6);
    }
    const a=lower?.72:-.55;
    g.save();g.rotate(a);
    fill(g,0,-12,473,24,"#2b151853");
    fill(g,3,-17,470,25,shade(g,0,-17,0,8,"#ffe6b1","#cc925e","#824821"));
    for(let j=0;j<13;j++)line(g,0,-16+j*1.7,384,-15+j*1.8,"#4f2b1d35",.56);
    for(const d of [94,lower?202:321]){
      g.save(); g.translate(d,0); g.rotate(d===94?-.18:.17);
      fill(g,-23,-58,48,107,d===94?"#f35731ef":"#292735ed");
      for(let y=-55;y<44;y+=2)line(g,-22,y,23,y,"#fffada28",.46);
      line(g,-21,-58,-19,49,"#ffeecc8c",1.4);
      g.restore();
    }
    pearl(g,145,-4,9,1,1.3,1); g.restore();
    contour(g,leaf);stroke(g,"#462b1f",6);stroke(g,"#edcb95",2);
    g.restore();
  }

  // Four immutable text-free textures shared by every cue in this film.
  let wings;
  function paper() {
    if (wings) return wings;
    const rand = dice(4155);
    wings = [enamel,kraft].map(draw => [false,true].map(lower => {
      const c=board(800,720),g=c.getContext("2d");
      g.scale(2,2);g.translate(0,lower?56:300);
      draw(g,lower,rand);
      return c;
    }));
    return wings;
  }

  // Opening one wing in its hinge plane also changes the angle of incidence.
  // The travelling bar of light is clipped to the actual edge of each blade.
  function blade(g, lower, t, open, peel, light, hint) {
    const leaf=blades[+lower], y=lower?-56:-300;
    const peelEdge=590-830*peel, sheets=paper();
    g.save();
    g.transform(cos(open),.07*sin(open),0,1,0,0);
    if(peel>0) g.drawImage(sheets[1][+lower],0,y,400,360);
    if(peel<1){
      g.save();
      const cut=() => {
        g.translate(peelEdge,0); g.rotate(-.53);
      };
      if(peel>0){
        g.save();cut();g.beginPath();g.rect(-1200,-660,1200,1320);g.restore();g.clip();
      }
      g.drawImage(sheets[0][+lower],0,y,400,360);
      contour(g,leaf);g.clip();
      const at=210+212*sin(t*.94+open*1.35)+light*90;
      fill(g,0,y,400,360,shade(g,at-96,-20,at+106,-6,
        "#7a55ff00","#95f1f223","#fff5c875","#ff6cae22","#fff8d000"));
      fill(g,0,y,400,360,shade(g,0,0,270,120,"#20092e43","#3c155500","#26081524"));
      g.restore();
      if(peel>0){
        g.save(); contour(g,leaf);g.clip();cut();
        const lift=65*sin(PI*peel);
        fill(g,-lift,-680,lift*1.7,1360,shade(g,-lift,0,lift*.7,0,
          "#10082100","#25101ce0","#2a122199","#13082000"));
        fill(g,-lift*.8,-680,lift*.81,1360,shade(g,-lift*.8,0,0,0,
          "#261332","#e9ab76","#ffefbf","#fffef4","#fbcae1","#926ca4"));
        g.restore();
      }
    }
    if(hint>0 && !lower){
      g.save();contour(g,leaf);g.clip();
      const x=388-65*hint;
      g.beginPath();g.moveTo(x-15,-280);g.lineTo(x+65,-136);g.lineTo(410,-300);g.closePath();
      g.fillStyle=shade(g,x,-238,x+38,-257,"#351130","#fff8c0","#ffbc97","#62354b");g.fill();
      g.restore();
    }
    g.restore();
  }

  const gold = ["#321429","#f8b05a","#ffffd5","#c07741","#623121","#ffdf8a","#4b2437"];
  const steel = ["#1a1025","#666178","#e7feff","#776994","#211a2c","#786573","#ffddb0","#17152b"];
  function wheel(g,x,y,r,turn) {
    g.save();g.translate(x,y);
    const metal=shade(g,-r,-r,r,r,...gold);
    g.rotate(turn);g.beginPath();
    for(let i=0;i<64;i++){
      const a=i*TAU/64,d=(i%4<2?1:.85)*r;
      g.lineTo(d*cos(a),d*sin(a));
    }
    g.closePath();g.fillStyle=metal;g.fill();stroke(g,"#2b1d17",1.3);
    for(let i=0;i<6;i++) {
      g.rotate(TAU/6);ellipse(g,.54*r,0,.2*r,.16*r,"#381922");
    }
    pearl(g,0,0,r*.26,1,turn,0);g.restore();
  }

  function pin(g, t, slot, turn, light, motion) {
    // The porcelain antennae double as the handles of the screws.
    for(const side of [-1,1]){
      g.save();g.scale(side,1);g.rotate(.052*sin(2*t+side));
      const x=65+motion*5;
      g.beginPath();g.moveTo(6,-38);g.bezierCurveTo(23,-64,21,-118,x,-145);
      stroke(g,"#1d0d28",5);stroke(g,shade(g,0,-38,55,-142,...gold),3);
      pearl(g,x,-145,22,slot,turn+side*.6,t*.7);
      glimmer(g,x-10,-155,19+7*light,.54+.4*light);
      g.restore();
    }
    const alloy=shade(g,-20,0,21,0,...gold);
    for(let i=7;i>=0;i--){
      const r=15-1.28*i;
      ellipse(g,0,19+i*12,r,12,"#1d0a1c");ellipse(g,0,17+i*12,r-1,11,alloy);
    }
    ellipse(g,0,-9,24,49,"#120e22");ellipse(g,0,-10,22,47,alloy);
    ellipse(g,0,-11,14,31,lens(g,-6,-22,35,"#fff9b8","#cedd60","#497655","#151839"));
    ellipse(g,-5,-22,2.8,11,"#fffcb5",.24);
    pearl(g,0,-55,13,0,0,t);
  }

  // An orthographic camera looks down on a pair of articulated wings.
  // Yaw projects each wing differently. The loose lower pair trails the stroke.
  function jewel(g,t,pose) {
    const {turn,peel,shine,flutter,hint,gear}=pose;
    const drift=.16*sin(t*2.7)+.09*sin(t*4.4);
    for (const side of (turn>0?[1,-1]:[-1,1])){
      g.save();g.scale(side,1);
      const yaw=side*turn, top=yaw+flutter+drift, low=yaw+flutter*.74+.15*sin(t*2.7-.58);
      for(const lower of [true,false]){
        const hinge=lower?low:top;
        const open=clamp(hinge,-1.33,1.33);
        g.save();g.rotate((lower?.065:-.032)*sin(t*2.7-.31)+.052*flutter);
        blade(g,lower,t,open,clamp((peel-(side===1?0:.24))/.76),shine,side===1?hint:0);
        g.restore();
      }
      if(gear>0){
        g.save();g.globalAlpha*=gear;
        line(g,0,22,98*cos(top),-67,"#321920",10);
        line(g,0,20,98*cos(top),-69,"#e5bf84",3);
        wheel(g,48*cos(top),-11,28,t*.6);wheel(g,84*cos(top),-49,19,-t*.96);
        g.restore();
      }
      g.restore();
    }
    pin(g,t,pose.slot,pose.twist,shine,flutter);
    if(shine>.02)glimmer(g,258*cos(turn+flutter+drift),-146,49,shine);
  }

  // Reflections of the strip lights on a polished turntable.
  function turntable(g,W,H,x,y,w,r,t) {
    const lip=max(r*.42,H*.014), light=.35+.26*sin(t*.46);
    ellipse(g,x,y+lip*1.21,w*1.2,r*1.4,lens(g,x,y+lip,w*1.15,"#5ba53355","#7ffd3200"));
    g.save(); g.translate(x,y);
    const belt=shade(g,-w,0,w,0,"#202a0c",[.08,"#9abb31"],[light,"#e6ff5e"],[.71,"#8cb933"],[.96,"#37551d"],"#dcff58");
    fill(g,-w,0,2*w,lip,belt);ellipse(g,0,lip,w,r,belt);
    ellipse(g,0,0,w,r,"#fffbb0");
    ellipse(g,0,-lip*.14,w*.996,r,shade(g,0,-r,0,r,"#95b132","#d7fd49","#fdffa3"));
    ellipse(g,.04*w,-lip*.12,.72*w,r*.9,lens(g,0,0,.72*w,"#2a2e119a","#396c0f00"));
    const shine=sin(.9*t)*.78*w;
    ellipse(g,shine,r*.98+lip*.13,.09*w,.033*r,"#ffffcf85");
    g.restore();
  }
  function fixture(g,w,h,t,gear) {
    // Adjustable stands, braided leads and green gaffer tape on the back of the set.
    const m=min(w,h), rod=m*.009;
    g.save(); g.globalAlpha*=gear;
    for(const s of [-1,1]){
      g.save(); g.scale(s,1);
      const x=w*.422, y=-h*.31;
      fill(g,x-rod,-h,2*rod,2*h,shade(g,x-rod,0,x+rod,0,...steel));
      for(let j=0;j<3;j++){
        const a=y+j*h*.29;
        fill(g,x-rod*2.7,a,rod*5.4,rod*7,"#180e14");
        fill(g,x-rod*2.9,a+rod,rod*5.8,rod*1.8,"#f25927");
        pearl(g,x,a+rod*5,rod*1.2,1,-1,t);
      }
      const c=x*.7, v=y+.07*h;
      g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x*.7,y+h*.89,c*.8,v-h*.25,0,h*.04);
      stroke(g,"#180f18",rod*.85);stroke(g,"#916e4a",rod*.18);
      line(g,c,-h,c,v+sin(t)*rod,"#fee2ad",.65);
      fill(g,c-rod*3,v-rod*2,rod*6,rod*3,"#2e1728");
      line(g,c,v,c*.48,0,"#baa994",1);
      g.restore();
    }
    g.restore();
  }
  function dust(g,w,h,t,warm) {
    const roll=dice(936);
    for(let i=0;i<68;i++){
      const x=roll()*w+4*sin(t*.43+i), y=((roll()+t*(.004+roll()*.009))%1)*h;
      const r=roll()**3*min(w,h)*.0035+.35;
      ellipse(g,x,y,r,r,warm?"#ffe5b458":"#fff7ed5a");
    }
  }
  function room(g,W,H,t,warm) {
    if(warm){
      fill(g,0,0,W,H,shade(g,0,0,W*.24,H,"#301120","#962d1e","#5d1e1a","#210e1d"));
      fill(g,0,0,W,H,lens(g,W*.54,H*.33,W*.78,"#ffab40a0","#a71f0b22","#200315aa"));
      for(let i=0;i<6;i++) {
        const x=W*(.06+i*.188);
        line(g,x,0,x,H,"#160d184c",2);line(g,x+2,0,x+2,H,"#ffa47136",1);
      }
      g.save();g.translate(W*.19,H*.06);g.rotate(.42);
      const w=W*.042;
      fill(g,-w,0,2*w,H*1.52,shade(g,-w,0,w,0,"#ff9b4e00","#ffd45c31","#ff9b4e00"));
      g.restore();
    }else{
      fill(g,0,0,W,H,shade(g,0,0,W*.4,H,"#090916","#261644","#241233","#0b0815"));
      const x=W*(.38+.17*sin(.45*t)),y=H*.31;
      fill(g,0,0,W,H,lens(g,x,y,max(W,H)*.65,"#7971e5ab","#61248364","#09071500"));
      fill(g,0,0,W,H,lens(g,W*.94,H*.50,W*.61,"#d44f6b61","#42126700"));
    }
    dust(g,W,H,t,warm);
  }

  // Keep the hinge and the editorial block separate in every aspect ratio.
  function frame(W,H,kind) {
    const wide=W>H*1.12, m=min(W,H);
    const hero=wide ? {x:.278*W,y:.46*H,s:min(.516*W/800,.735*H/590)}
      : {x:W*.5,y:H*.318,s:min(.935*W/800,.432*H/600)};
    const box=wide ? {x:.763*W,y:H*.506,w:.406*W,h:.74*H}
      : {x:W*.5,y:H*.757,w:.898*W,h:.31*H};
    if(kind===1&&!wide) {box.y=H*.25;hero.y=H*.69;}
    return {W,H,m,wide,hero,box};
  }

  function workbench(g,p,u,t) {
    const {W,H,m,wide}=p;
    const h=H*(wide?.565:.43), w=min(W*.86,h*(wide?1.55:1.03));
    const x=(W-w)*.5,y=(H-h)*(wide?.32:.45);
    fill(g,0,0,W,H,shade(g,0,0,W*.3,H,"#230e1d","#732919","#cc6133","#561422"));
    for(let i=0;i<13;i++)line(g,0,y+h+m*.1+i*14,W,y+h+m*.1+i*14,"#2c0f113b",1);
    g.save();g.translate(W*.5,H*.42);fixture(g,W*.985,H,t,.84);g.restore();
    fill(g,x+w*.25,y+h*.81,w*.5,h*.34,shade(g,x,0,x+w,0,...steel));
    fill(g,x+w*.13,y+h*1.12,w*.74,h*.039,"#190d17");
    const b=.045*m;
    fill(g,x-b,y-b,w+2*b,h+2*b,shade(g,x,y,x+w,y+h,...steel));
    fill(g,x-b*.84,y-b*.84,w+b*1.68,h+b*1.68,"#150f1d");
    for(const dir of [1,-1])pearl(g,x+w*.5+dir*(w*.5+b*.46),y+h+b*.44,b*.20,1,-.38,t);
    ellipse(g,x+w*.07,y+h+b*.42,b*.12,b*.12,LIME);
    for(let j=0;j<12;j++)fill(g,x+w*(.70+.02*j),y+h+b*.2,w*.009,b*.5,"#48394c");
    const r=m*.053,step=ramp(u,.08,.92),cx=lerp(W+r,.60*W,1-(1-step)**2),cy=y+h*1.18+r;
    ellipse(g,cx,cy+r*.81,r*1.42,r*.27,"#200a20ae");
    pearl(g,cx,cy,r,1,1.1-9*step,t);
    return {x,y,w,h};
  }

  function gallery(g, p, v, t) {
    const {W,H,hero,wide,m}=p, {mode,gear,turn}=v;
    const back=mode===2||mode===1;
    const x=hero.x,y=hero.y,s=hero.s;
    if(gear>0){
      g.save();g.translate(x,y);
      fixture(g,min(W,wide?W*.61:W),H,t,gear);
      g.restore();
    }
    const lift=s*13*sin(t*.95), hover=y+lift;
    if(!back){
      const base=y+325*s;
      const r=31*s;
      if(gear>0){
        g.save();g.globalAlpha*=gear;
        fill(g,x-18*s,hover,36*s,base-hover,shade(g,x-18*s,0,x+18*s,0,...steel));
        fill(g,x-26*s,base-68*s,52*s,28*s,"#f35c25");g.restore();
      }
      turntable(g,W,H,x,base,(306+23*sin(t*.47))*s,r,t);
    }
    if(mode!==3) {
      g.save();
      g.translate(x,hover);
      if(mode===1){
        // A tracking macro across the eye in the right forewing.
        g.rotate(.25+sin(t*.42)*.1);
        const zoom=s*(3.3+sin(t*.7)*.22);
        g.scale(zoom,zoom); g.translate(-231-18*sin(t*.64),134);
      }else if(mode===2){
        // The product is shot on a diagonal so the train crosses the frame.
        g.rotate(-.64+.1*sin(t*.44));g.scale(s*1.58,s*1.58);g.translate(-40,10);
      }else {
        g.rotate(.038*sin(t*.75)+turn*.12);
        g.scale(s,s);
      }
      jewel(g,t,v);
      g.restore();
    } else {
      // Extreme close-up of one screw head held in its setting.
      const r=hero.s*253;
      g.save();g.translate(x,hover);
      // A slow orbit of seed pearls gives the close-up a scale of its own.
      g.save();g.rotate(-.42+.1*sin(t*.71));
      for(let j=0;j<52;j++){
        const a=TAU*j/52+t*.19, d=sin(a);
        if(d<0)pearl(g,r*1.65*cos(a),r*.78*d,r*(.068+.02*d),0,a,t);
      }
      g.restore();
      ellipse(g,0,0,r*1.18,r*1.18,shade(g,-r,-r,r,r,...gold));
      ellipse(g,0,0,r*1.105,r*1.105,"#241225");
      for(let j=0;j<46;j++){
        g.rotate(TAU/46);
        ellipse(g,r*1.126,0,r*.035,r*.012,"#f6c98a");
      }
      pearl(g,0,0,r,v.slot,v.twist,t);
      g.save();g.rotate(-.42+.1*sin(t*.71));
      for(let j=0;j<52;j++){
        const a=TAU*j/52+t*.19, d=sin(a);
        if(d>=0)pearl(g,r*1.65*cos(a),r*.78*d,r*(.068+.02*d),0,a,t);
      }
      g.restore();
      glimmer(g,r*-.37,-r*.43,r*.41,.9);
      g.restore();
    }
    // A broad flag leaves one region dark even as the wings cross behind it.
    if(back||wide||gear>0) {
      const darkness=gear>.4?"#1e0a12":"#110a1b";
      const shadow=wide ? shade(g,.445*W,0,.606*W,0,darkness+"00",darkness+"ee") :
        mode===1 ? shade(g,0,H*.5,0,H*.34,darkness+"00",darkness+"ee") :
        shade(g,0,H*.48,0,H*.615,darkness+"00",darkness+"f4");
      fill(g,0,0,W,H,shadow);
    }
    if(v.frame>0) {
      const a=.026*m, dw=(1-v.frame)*W*.08;
      for(const sign of [-1,1])for(const dir of [-1,1]){
        const left=sign===1?a-dw:W-a+dw, top=dir===1?a-dw:H-a+dw;
        line(g,left,top,left+sign*a*2.7,top,LIME,m*.002);
        line(g,left,top,left,top+dir*a*2.7,LIME,m*.002);
      }
    }
  }

  // This pass receives geometry, a cue and times only. It also works without the singer.
  function stage(g,p,c,t) {
    const {W,H}=p;
    const {cue,known,from,to,hit,release,mode}=c;
    const q=ramp(t,from,to), action=ramp(t,hit,min(to,hit+1.23));
    const post=known && cue!=="crop" && cue!=="monitor";
    const assemble=cue==="rig" ? lerp(c.rig[0],c.rig[1],q) : 0;
    const peeling=cue==="peel", twist=ramp(t,hit,hit+.38);
    const span=clamp(to-hit,.08,1.66);
    const peel=peeling ? ramp(t,hit+.065*span,hit+.93*span) : post?1-assemble:0;
    const gear=ramp(peel,.38,.84);
    const shine=cue==="glint"?sin(PI*action):.17+.13*sin(t*.72);
    const v={
      mode,peel,gear,shine,turn:cue==="side"?.56+.16*q:cue==="rig"?.51*(1-assemble):.11*sin(t*.73),
      flutter:.22+.18*sin(2.7*t)+.25*sin(PI*q)+.17*shine,
      slot:peeling?twist:post?1-assemble:cue==="glint"?ramp(action,.12,.58):cue==="corner"?1:0,
      twist:-.4+(post?1:twist)*PI*.5,hint:peeling?1-peel:cue==="corner"?q:c.corner&&!known?1:0,
      frame:cue==="crop"?ramp(t,from,to-.2):0
    };
    g.save();g.beginPath();g.rect(0,0,W,H);g.clip();
    const exit=cue==="monitor"&&to-release>.65 ? ramp(t,release,min(to-.08,release+2.55)) : 0;
    if(exit>0){
      const b=workbench(g,p,exit,t);
      // Continuous pull-back from the same advertisement. Preserve aspect ratio.
      const endScale=min(b.w/W,b.h/H),z=lerp(1,endScale,exit);
      const left=(W-W*z)/2, top=lerp(0,b.y+(b.h-H*endScale)/2,exit);
      fill(g,b.x,b.y,b.w,b.h,"#080610");
      g.translate(left,top);g.scale(z,z);g.beginPath();g.rect(0,0,W,H);g.clip();
    }
    room(g,W,H,t,post&&cue!=="rig");
    if((peeling&&gear>0) || cue==="rig"){
      g.save();g.globalAlpha*=gear;room(g,W,H,t,true);g.restore();
    }
    gallery(g,p,v,t);
    g.restore();
  }

  // Measure the whole line once to keep its baselines stationary. Paint each word
  // directly on the output canvas, only when its own timestamp has arrived.
  let ruler;
  function lettering(box,words,plain,release) {
    if(!words.length)return () => {};
    const font=plain?'160px "jost", sans-serif':'160px "instrument", serif';
    if(!ruler)ruler=board(1,1).getContext("2d");
    ruler.font=font;
    const gap=ruler.measureText(" ").width;
    let asc=0,desc=0;
    const parts=words.map((word,i)=>{
      const text=kit.says(word), m=ruler.measureText(text);
      asc=max(asc,m.actualBoundingBoxAscent||0);
      desc=max(desc,m.actualBoundingBoxDescent||0);
      return {word,text,w:m.width,space:i&&words[i-1].space!==false?gap:0,
        left:max(0,m.actualBoundingBoxLeft||0),right:max(0,(m.actualBoundingBoxRight||0)-m.width)};
    });
    asc=max(asc,98);desc=max(desc,12);
    const lead=max(148,asc+desc+9),lean=plain?0:.095;
    const total=parts.reduce((s,p)=>s+p.space+p.w,0);
    let best;
    // Try several measures. Prefer a single balanced block to a narrow orphan.
    for(let i=0;i<=24;i++){
      const target=total/(1+i/5),rows=[];
      for(const p of parts){
        let row=rows[rows.length-1];
        if(!row||(p.space&&row.w+p.space+p.w>target+1)){
          row={w:p.left,parts:[]};rows.push(row);
        }
        const x=row.w+(row.parts.length?p.space:0);
        row.parts.push({x,p});row.w=x+p.w;row.right=p.right;
      }
      const widths=rows.map(row=>row.w+row.right),height=asc+desc+(rows.length-1)*lead;
      const widest=max(...widths),s=min(box.w/(widest+lean*(asc+desc)+8),box.h/(height+12));
      const score=s*(.87+.13*min(...widths)/max(1,widest));
      if(!best||score>best.score)best={rows,s,score,height};
    }
    const {rows,s,height}=best;
    return (g,t)=>{
      if(t>=release)return;
      g.save();g.translate(box.x,box.y);g.scale(s,s);
      g.font=font;g.textAlign="left";g.textBaseline="alphabetic";
      rows.forEach((row,i)=>{
        const y=asc-height*.5+lead*i;
        const left=-(row.w+row.right+lean*(asc-desc))*.5;
        for(const {p,x} of row.parts){
          if(t<p.word.start)continue;
          const age=t-p.word.start,u=ramp(age,0,.14);
          g.save();g.translate(left+x,y+6*(1-u));g.transform(1,0,-lean,1,0,0);
          g.fillStyle=plain&&t<p.word.end?LIME:PALE;
          g.fillText(p.text,0,0);g.restore();
        }
      });
      g.restore();
    };
  }

  function scene({W,H},words,{shot,until,title}){
    const cue=shot.cue||(shot.scene==="bead"?"macro":"close");
    const mode=cue==="macro"?3:cue==="close"?[1,2,3][shot.look]||1:0;
    const from=shot.from,to=until??shot.until??shot.next?.from??from+4;
    // Untimed showroom shots carry generic artist cards. Here the title alone
    // models the campaign, for the full length of each shot.
    if(shot.scene==="showroom")words=[{text:title||"Superficiel",start:from,end:from+(to-from)*.5}];
    const focus=words.find(isTitle)||words[0];
    const hit=focus?.start??from+.12*(to-from);
    const last=words[words.length-1];
    // Leave the entire last syllable intact, even on a recording with no outro.
    const release=last?min(to,last.end+.18):from+(to-from)*.55;
    const p=frame(W,H,mode);
    const c={cue,mode,from,to,hit,release,known:!!shot.known,corner:shot.corner,rig:shot.rig||[0,1]};
    const plain=(c.known&&cue!=="monitor"&&cue!=="crop")||words.length>6;
    const lyrics=lettering(p.box,words,plain,cue==="monitor"?release:to);
    const art=(g,t)=>stage(g,p,c,t);
    return Object.assign((g,t)=>{art(g,t);lyrics(g,t);},{art,lyrics});
  }

  function script({ lines, duration }) {
    const sung = lines.filter((l) => l.words.length).map((l) => ({ ...l, words: l.words.map((w) => ({ ...w, act: undefined })) })), shots = [], N = sung.length, at = (i) => sung[i].words[0].start, stop = (i) => sung[i].words[sung[i].words.length - 1].end, end = duration || (N ? stop(N - 1) + 3 : 8), gap = (i) => (i + 1 < N ? at(i + 1) : end) - stop(i);
    if (!N) return shots;
    // Where it comes back: the title, or a chorus. Said twice in a row, it's one go.
    const goes = []; sung.forEach((l, i) => { const t = l.words.some(isTitle), last = goes[goes.length - 1]; if (!t && !l.opens) return; if (last && at(i) - last.t < 13 && (i - last.i < 5 || last.block === l.line)) { if (t && !last.title && i - last.i < 4) Object.assign(last, { i, title: true, t: at(i) }); return; } goes.push({ i, title: t, t: at(i) }); });
    const third = (q) => clamp(Math.round((N - 1) * q), 0, N - 1), held = (a, b) => { let k = a; for (let i = a; i <= b; i++) if (stop(i) - at(i) + gap(i) > stop(k) - at(k) + gap(k)) k = i; return k; };
    let glint, peel, repair; if (goes.length > 1) { glint = goes[0].i; peel = goes[1].i; repair = goes.length > 2 ? goes[goes.length - 1].i : null; } else { glint = goes.length && goes[0].i < N * 0.45 ? goes[0].i : N > 3 ? third(0.2) : -1; peel = N > 2 ? held(Math.max(glint + 1, third(0.4)), third(0.62)) : -1; }
    const tail = N - 1; if (repair === null || repair === undefined || repair <= peel) repair = Math.max(peel + 2, Math.min(tail - 1, third(0.82))); repair = Math.min(repair, Math.max(peel + 2, tail - Math.max(2, Math.round(N * 0.16)))); if (peel >= tail) peel = N > 3 ? tail - 1 : -1; repair = Math.min(Math.max(repair, peel + 1), tail);
    // By the last few lines it's all back in its place.
    const crop = peel < 0 ? N : Math.max(repair, tail - Math.max(1, Math.min(2, Math.floor((tail - repair) * 0.55)))), LOOKS = [0, 1, 2], used = { close: 0, wide: 0, side: 0, rest: 0 }; let run = 0, seenSide = false, corner = 0, cropped = false;
    const add = (from, scene, more) => { const prev = shots[shots.length - 1]; if (prev && from <= prev.from + 0.04) from = prev.from + 0.04; shots.push({ from, scene, words: [], label: "", way: 0, wipe: "cut", ...more }); };
    const rest = (from, until, i) => { const known = i >= peel && peel >= 0 && i < N && i >= 0, span = until - from, n = Math.max(1, Math.round(span / 6.5)), hold = i >= 0 ? sung[i].words : null; for (let j = 0; j < n; j++) { const a = from + (span * j) / n, k = used.rest++; if (known && i < crop && (!seenSide || j % 2 === 0)) { seenSide = true; add(a, "set", { cue: "side", hold, known, peel: 0.9, slots: [1, 1], k: used.side++ }); } else if (cropped) add(a, "set", { cue: "crop", hold, known, opened: true, k }); else add(a, "bead", { known, k }); } };
    if (at(0) > 1.6) rest(0, at(0) - 0.18, -1);
    sung.forEach((l, i) => {
      // A cut can lead a phrase only in the silence before it.
      const lead = i ? clamp(gap(i - 1), 0, 0.16) : 0.16;
      const from = shots.length ? at(i) - lead : 0;
      const known = peel >= 0 && i > peel, more = { words: l.words, label: l.label || l.text, chorus: l.chorus, known, corner, k: i }; let cue = null;
      if (i === tail && peel >= 0) cue = "monitor"; else if (i >= crop) cue = "crop"; else if (i === glint) cue = "glint"; else if (i === peel) cue = "peel"; else if (known && i >= repair) cue = "rig"; else if (known && !seenSide && i > peel + 1) { cue = "side"; seenSide = true; } else if (i === glint + 1 && peel > i) cue = "corner";
      if (cue === "rig") more.rig = [(i - repair) / Math.max(1, crop - repair), (i + 1 - repair) / Math.max(1, crop - repair)];
      if (cue === "crop" || cue === "monitor") { more.opened = cropped; cropped = true; }
      if (known) Object.assign(more, { peel: 0.9, slots: [1, 1] });
      if (cue) { add(from, "set", { ...more, cue }); run = 0; } else if (i === 0 || i === goes[0]?.i || run >= (known ? 2 : 3)) { add(from, "set", { ...more, cue: "wide" }); run = 0; } else { add(from, "close", { ...more, look: LOOKS[used.close++ % 3] }); run++; }
      if (cue === "corner") corner = 1;
      const pause = gap(i), stays = cue === "monitor" ? Infinity : cue === "peel" ? 1.9 : 0.9; if (pause > stays + 1.6 && i < tail) rest(stop(i) + stays, at(i + 1) - 0.18, i);
    });
    shots.forEach((s, i) => { s.until = shots[i + 1] ? shots[i + 1].from : end; });
    return shots;
  }

  // With nobody's timings to go by, the name goes through the whole thing on its own. What only happens once gets one shot, however long the song is.
  function telling(n) {
    if (n < 4) return ["glint", "wide", "glint"].slice(0, n);
    if (n < 7) return ["glint", "peel", ...(n > 4 ? ["side"] : []), "rig", ...(n > 5 ? ["crop"] : []), "monitor"];
    const spare = n - 7, share = [0.3, 0.55, 0.92, 1].map((x) => Math.round(spare * x)), some = (k, list) => Array.from({ length: share[k] - (share[k - 1] || 0) }, (_, i) => list[i % list.length]);
    return [...some(0, ["macro", "wide"]), "glint", "corner", ...some(1, ["macro", "wide", "glint"]), "peel", "side", ...some(2, ["wide", "macro", "side"]), "rig", "crop", ...some(3, ["crop"]), "monitor"];
  }
  function staging(shots, end) {
    // Too little left at the end to pull back from anything: the one before takes it.
    if (shots.length > 1 && end - shots[shots.length - 1].from < 3.5) { shots.pop(); shots[shots.length - 1].next = undefined; }
    if (shots.length) shots[shots.length - 1].until = end;
    const cues = telling(shots.length), at = (c) => { const i = cues.indexOf(c); return i < 0 ? Infinity : i; }, first = at("crop"), times = {};
    shots.forEach((s, i) => { const cue = cues[i], known = i > at("peel"); Object.assign(s, { cue, known, k: (times[cue] = (times[cue] ?? -1) + 1), corner: i > at("corner") ? 1 : 0, opened: i > first, ...(known && { peel: 0.9, slots: [1, 1] }), wipe: "cut" }); });
  }
  return {
    id: "superficiel", name: "Superficiel",
    match: (title, artists) => plainly(title) === "superficiel" && artists.some((a) => /^blowsom$/i.test(a.trim())),
    casts: [{ loud: ["instrument"], voice: "instrument", odd: "instrument" }], needs: ["instrument","jost"], hits: ["drift"], knock: 0, shout: 0, gusto: 0, grit: 0.08, ways: [0], wipes: ["cut"],
    only: { showroom: 1 }, titles: ["showroom"], rest: "showroom", photos: [], inks: [{ ground: NIGHT, hero: PALE, a: LIME, b: "#c5bfff", mode: "source-over" }],
    script, stage: staging, scenes: { set: scene, close: scene, bead: scene, showroom: scene },
  };
});
