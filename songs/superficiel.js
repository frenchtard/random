// Superficiel • BLOWSOM   /   NACRE
// A wind-up jewel on a lacquer turntable. The coating peels. The wings were cut
// from a packing box. Fold the set back into the camera's one good angle.
// The stage has no access to the lyrics. Its textures contain no type.
// The scene painter exposes .art(g,t) and .lyrics(g,t) for separate rehearsals.
// A line is cut into screenfuls. The camera goes to a new angle for each, and the words are part of the set, so
// they come and go with it. The wings beat on the words that matter, and the air reaches the letters.
// In the ad the words are pearl. Backstage they're the crew's labels, marker on torn tape.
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

  /* ---------- The camera ---------- */

  // Where each angle puts the butterfly (x, y, size, roll, and the point of it that's looked at), where that leaves
  // room for the words, and how far the dark flags come in from the top, bottom, left and right behind them.
  function angles(W, H) {
    const wide = W > H * 1.12, S = wide ? min(0.516 * W / 800, 0.735 * H / 590) : min(0.935 * W / 800, 0.432 * H / 600);
    const v = (x, y, s, r, fx, fy, boxes, flags) => ({ x: x * W, y: y * H, s: s * S, r, fx, fy, flags, boxes: boxes.map(([a, b, w, h]) => ({ x: a * W, y: b * H, w: w * W, h: h * H })) });
    const T = [0.5, 0.25, 0.92, 0.41], B = [0.5, 0.765, 0.92, 0.41], L = [0.255, 0.5, 0.465, 0.86], R = [0.745, 0.5, 0.465, 0.86];
    return wide ? {
      low: v(0.255, 0.46, 1.08, 0, 0, 0, [R], [0, 0, 0, 0.55]), high: v(0.745, 0.46, 1.08, 0, 0, 0, [L], [0, 0, 0.55, 0]),
      split: v(0.5, 0.47, 1, 0, 0, 0, [[0.165, 0.5, 0.3, 0.8], [0.835, 0.5, 0.3, 0.8]], [0, 0, 0.36, 0.36]),
      wing: v(0.25, 0.56, 3.3, 0.25, 231, -134, [R], [0, 0, 0, 0.56]), tail: v(0.76, 0.42, 3, -0.2, -186, 92, [L], [0, 0, 0.56, 0]),
      diag: v(0.235, 0.46, 1.62, -0.6, 40, -10, [R], [0, 0, 0, 0.55]), screw: { ...v(0.255, 0.46, 1, 0, 0, 0, [R], [0, 0, 0, 0.5]), screw: true },
    } : {
      low: v(0.5, 0.31, 1.06, 0, 0, 0, [B], [0, 0.47, 0, 0]), high: v(0.5, 0.715, 1.06, 0, 0, 0, [T], [0.5, 0, 0, 0]),
      split: v(0.5, 0.485, 1, 0, 0, 0, [[0.5, 0.165, 0.92, 0.25], [0.5, 0.85, 0.92, 0.25]], [0.31, 0.3, 0, 0]),
      wing: v(0.5, 0.72, 3.3, 0.25, 231, -134, [T], [0.52, 0, 0, 0]), tail: v(0.5, 0.29, 3, -0.2, -186, 92, [B], [0, 0.51, 0, 0]),
      diag: v(0.5, 0.31, 1.62, -0.6, 40, -10, [B], [0, 0.49, 0, 0]), screw: { ...v(0.5, 0.31, 1, 0, 0, 0, [B], [0, 0.45, 0, 0]), screw: true },
    };
  }
  const mix = (a, b, q) => ({ x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), s: a.s * (b.s / a.s) ** q, r: lerp(a.r, b.r, q), fx: lerp(a.fx, b.fx, q), fy: lerp(a.fy, b.fy, q), flags: a.flags.map((f, i) => clamp(lerp(f, b.flags[i], q))), screw: b.screw });
  /** The camera at any time, in any order. In the ad it glides. Backstage somebody shoves it. */
  function crane(moves, rough) {
    return (t) => {
      let pose = moves[0].view;
      for (const m of moves.slice(1)) {
        const u = t - m.at;
        if (u <= 0) break;
        const q = m.cut || pose.screw || m.view.screw ? 1 : rough ? 1 - Math.exp(-11 * u) * (cos(12 * u) + 0.9 * sin(12 * u)) : ease(u / m.over);
        pose = q === 1 ? m.view : mix(pose, m.view, q);
      }
      return pose;
    };
  }

  function benchAt({W,H,wide}) {
    const h=H*(wide?.565:.43), w=min(W*.86,h*(wide?1.55:1.03));
    return {x:(W-w)*.5,y:(H-h)*(wide?.32:.45),w,h};
  }
  function workbench(g,p,u,t) {
    const {W,H,m}=p, {x,y,w,h}=benchAt(p);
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
    const {W,H,m,S}=p, {gear,turn,pose}=v;
    if(gear>0){
      // The rig is further off than the butterfly, so the camera moves it less.
      g.save();g.translate(lerp(W*.5,pose.x,p.wide?.75:.2),lerp(H*.42,pose.y,.6));g.rotate(pose.r*.45);
      const near=(pose.s/S)**.3;g.scale(near,near);
      fixture(g,p.wide?W*.66:W,H,t,gear);
      g.restore();
    }
    const lift=13*sin(t*.95)-24*v.beat;
    g.save();
    g.translate(pose.x,pose.y);g.rotate(pose.r+.02*sin(t*.42));
    if(!pose.screw) {
      g.scale(pose.s,pose.s);g.translate(-pose.fx,-pose.fy);
      if(gear>0){
        g.save();g.globalAlpha*=gear;
        fill(g,-18,lift,36,325-lift,shade(g,-18,0,18,0,...steel));
        fill(g,-26,257,52,28,"#f35c25");g.restore();
      }
      turntable(g,W,H/pose.s,0,325,306+23*sin(t*.47),31,t);
      g.translate(0,lift);g.rotate(.038*sin(t*.75)+turn*.12);
      jewel(g,t,v);
    } else {
      // Extreme close-up of one screw head held in its setting.
      const r=pose.s*253*(1+.05*v.beat);
      turntable(g,W,H,0,325*pose.s,(306+23*sin(t*.47))*pose.s,31*pose.s,t);
      g.translate(0,lift*pose.s);
      const beads=(front)=>{
        // A slow orbit of seed pearls gives the close-up a scale of its own.
        g.save();g.rotate(-.42+.1*sin(t*.71));
        for(let j=0;j<52;j++){
          const a=TAU*j/52+t*.19, d=sin(a);
          if((d>=0)===front)pearl(g,r*1.65*cos(a),r*.78*d,r*(.068+.02*d),0,a,t);
        }
        g.restore();
      };
      beads(false);
      g.save();
      ellipse(g,0,0,r*1.18,r*1.18,shade(g,-r,-r,r,r,...gold));
      ellipse(g,0,0,r*1.105,r*1.105,"#241225");
      for(let j=0;j<46;j++){
        g.rotate(TAU/46);
        ellipse(g,r*1.126,0,r*.035,r*.012,"#f6c98a");
      }
      g.restore();
      pearl(g,0,0,r,v.slot,v.twist,t);
      beads(true);
      glimmer(g,r*-.37,-r*.43,r*.41,.9);
    }
    g.restore();
    // Black flags on stands keep the light off wherever the words are. Backstage the labels manage without.
    const dark=gear>.4?"#1e0a12":"#110a1b", deep=Math.round(lerp(240,96,gear)).toString(16).padStart(2,"0");
    pose.flags.forEach((f,i)=>{
      if(f<.02)return;
      const along=i<2?H:W, far=i%2?along*(1-f):along*f, soft=along*.15*(i%2?1:-1);
      g.fillStyle=i<2?shade(g,0,far,0,far+soft,dark+"00",dark+deep):shade(g,far,0,far+soft,0,dark+"00",dark+deep);
      if(i<2)g.fillRect(0,i%2?far:0,W,H*f);else g.fillRect(i%2?far:0,0,W*f,H);
    });
    if(v.frame>0) {
      const a=.026*m, dw=(1-v.frame)*W*.08;
      for(const sign of [-1,1])for(const dir of [-1,1]){
        const left=sign===1?a-dw:W-a+dw, top=dir===1?a-dw:H-a+dw;
        line(g,left,top,left+sign*a*2.7,top,LIME,m*.002);
        line(g,left,top,left,top+dir*a*2.7,LIME,m*.002);
      }
    }
  }

  // Pulled back from the ad to the monitor it's playing on. Paints the bench, and leaves `g` inside the picture.
  function pullback(g,p,c,t,bench) {
    const {W,H}=p, exit=c.cue==="monitor"&&c.to-c.release>.65 ? ramp(t,c.release,min(c.to-.08,c.release+2.55)) : 0;
    if(exit<=0)return;
    const b=bench?workbench(g,p,exit,t):benchAt(p);
    // Continuous pull-back from the same advertisement. Preserve aspect ratio.
    const endScale=min(b.w/W,b.h/H),z=lerp(1,endScale,exit);
    const left=(W-W*z)/2, top=lerp(0,b.y+(b.h-H*endScale)/2,exit);
    if(bench)fill(g,b.x,b.y,b.w,b.h,"#080610");
    g.translate(left,top);g.scale(z,z);g.beginPath();g.rect(0,0,W,H);g.clip();
  }

  // This pass receives geometry, a cue and times only. It also works without the singer.
  function stage(g,p,c,t) {
    const {W,H}=p;
    const {cue,known,from,to,hit}=c;
    const q=ramp(t,from,to), action=ramp(t,hit,min(to,hit+1.23));
    const post=known && cue!=="crop" && cue!=="monitor";
    const assemble=cue==="rig" ? lerp(c.rig[0],c.rig[1],q) : 0;
    const peeling=cue==="peel", twist=ramp(t,hit,hit+.38);
    const peel=peeling ? c.peeled(t) : post?1-assemble:0;
    const gear=ramp(peel,.38,.84);
    // The wings beat on the words that matter. The cardboard ones do it a notch at a time.
    const flap=c.beat(t), beat=gear>.5?Math.round(flap*4)/4:flap;
    const shine=max(cue==="glint"?sin(PI*action):.17+.13*sin(t*.72),.5*flap);
    const pose=c.camera(t);
    const v={
      peel,gear,shine,beat,pose,turn:cue==="side"?.56+.16*q:cue==="rig"?.51*(1-assemble):.11*sin(t*.73),
      flutter:.22+.18*sin(2.7*t)+.25*sin(PI*q)+.17*shine+.62*beat*min(1,(1.3*p.S/pose.s)**1.5),
      slot:peeling?twist:post?1-assemble:cue==="glint"?ramp(action,.12,.58):cue==="corner"?1:0,
      twist:-.4+(post?1:twist)*PI*.5,hint:peeling?1-peel:cue==="corner"?q:c.corner&&!known?1:0,
      frame:cue==="crop"?ramp(t,from,to-.2):0
    };
    g.save();g.beginPath();g.rect(0,0,W,H);g.clip();
    pullback(g,p,c,t,true);
    room(g,W,H,t,post&&cue!=="rig");
    if((peeling&&gear>0) || cue==="rig"){
      g.save();g.globalAlpha*=gear;room(g,W,H,t,true);g.restore();
    }
    gallery(g,p,v,t);
    g.restore();
  }

  /* ---------- The words ---------- */

  // In the ad they're engraved in pearl and lit as they're sung. Backstage they're the labels on the crates: marker on torn tape.
  const SMALL = /^(l[eao]?s?|une?|d[eu]s?|au|aux|et|ou|où|à|en|je|j|tu|il|elle|on|nous|vous|ils|elles|ce|c|ça|cet|cette|ces|mon|ma|mes|ton|ta|tes|son|sa|ses|ne|n|pas|que|qu|qui|se|me|te|si|y|est|es|a|ai|as|dans|sur|pour|par|the|an?|of|to|in|and|is|it)$/i;
  const small = (w) => SMALL.test(kit.says(w).replace(/[’'].*$|[^\p{L}]/gu, ""));
  const lasts = (words, i, until) => max(0.05, min(words[i].end, words[i + 1]?.start ?? until) - words[i].start);
  const letters = (s) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter("fr", { granularity: "grapheme" }).segment(s), (q) => q.segment) : Array.from(s));

  /** Cut a line into screenfuls, where the voice or the grammar leaves room. */
  function screenfuls(words, until, ideal) {
    const n = words.length, best = [0], back = [0];
    for (let j = 1; j <= n; j++) {
      best[j] = Infinity;
      for (let i = max(0, j - 8); i < j; i++) {
        const some = words.slice(i, j), size = some.reduce((s, w) => s + kit.says(w).length + 1, -1), time = (words[j]?.start ?? until) - words[i].start;
        let cost = ((size - ideal) / (size > ideal ? 7 : 11)) ** 2 + 0.35 + max(0, (0.85 - time) / 0.25) ** 2;
        if (j < n) { const last = words[j - 1]; if (small(last)) cost += 1.1; if (words[j].start - last.end > 0.18) cost -= 0.6; if (/[,;:.!?…]$/.test(kit.says(last))) cost -= 0.6; if (last.space === false) cost += 50; }
        if (some.length === 1 && n > 1 && !isTitle(some[0])) cost += 0.8;
        if (best[i] + cost < best[j]) { best[j] = best[i] + cost; back[j] = i; }
      }
    }
    const cuts = []; for (let j = n; j > 0; j = back[j]) cuts.unshift([back[j], j]);
    return cuts;
  }

  let ruler;
  const FACES = { serif: '100px "instrument", serif', tape: '100px "jost", sans-serif' };
  /** Rows that fill the box, each as big as it can be, with every letter's place in them. Sizes are out of 100. */
  function typeset(words, box, tape, focus, top = Infinity) {
    ruler ??= board(1, 1).getContext("2d");
    ruler.font = tape ? FACES.tape : FACES.serif;
    const pad = tape ? 17 : 0, gap = tape ? 7 : ruler.measureText(" ").width * 1.35;
    const set = words.map((word) => {
      const text = kit.says(word), title = isTitle(word), glyphs = [];
      if (kit.RTL?.test(text)) glyphs.push({ s: text, x: 0, w: ruler.measureText(text).width });
      else {
        // Only a run of letters knows how they're spaced.
        let head = "", x = 0;
        for (const s of letters(text.normalize("NFC"))) { head += s; const to = ruler.measureText(head).width; glyphs.push({ s: title && s === "i" ? "ı" : s, dot: title && s === "i", x, w: to - x }); x = to; }
      }
      const m = ruler.measureText(text), w = glyphs[glyphs.length - 1].x + glyphs[glyphs.length - 1].w;
      return { word, text, title, glyphs, w: w + pad * 2, ink: w, up: m.actualBoundingBoxAscent || 70, down: m.actualBoundingBoxDescent || 0 };
    });
    const lean = tape ? 0 : 0.095, air = tape ? 9 : 15;
    const n = set.length, most = tape ? 2.1 : 1.75; let best;
    for (let cut = 0; cut < 1 << max(0, n - 1); cut++) {
      const rows = [[set[0]]];
      let whole = true;
      for (let i = 1; i < n; i++) if (cut & (1 << (i - 1))) { if (words[i - 1].space === false) whole = false; rows.push([set[i]]); } else rows[rows.length - 1].push(set[i]);
      if (rows.length > 5 || (!whole && n > 1)) continue;
      const made = rows.map((r) => {
        const up = tape ? 84 : max(...r.map((p) => p.up)), down = tape ? 34 : max(...r.map((p) => p.down));
        return { r, up, down, w: r.reduce((s, p, i) => s + p.w + (i && words[set.indexOf(p) - 1].space !== false ? gap : 0), 0) + lean * up };
      });
      let k = made.map((q) => box.w / q.w); const least = min(...k); k = k.map((x) => min(x, least * most, top));
      // An "of the" is never the biggest thing on the screen.
      const minor = rows.map((row) => row.every((p) => small(p.word))), major = min(...k.filter((_, i) => !minor[i]));
      if (n > 1) k = k.map((x, i) => (minor[i] ? min(x, major) : x));
      const tall = made.reduce((s, q, i) => s + (q.up + q.down + (i ? air : 0)) * k[i], 0), fit = min(1, box.h / tall);
      k = k.map((x) => x * fit);
      const filled = made.reduce((s, q, i) => s + q.w * k[i] * (q.up + q.down) * k[i], 0) / (box.w * box.h), alone = made.some((q) => q.r.length === 1 && q.r[0].word === focus) ? 1.18 : 1, orphan = made.some((q) => n > 1 && q.r.every((p) => small(p.word))) ? 0.45 : 1;
      const score = min(...k) ** 0.8 * (0.35 + filled) * alone * orphan;
      if (!best || score > best.score) best = { made, k, score, tall: tall * fit };
    }
    // What's left of the height goes into the letters, up to a point.
    const z = clamp((box.h * 0.8) / best.tall, 1, tape ? 1.3 : 1.65), out = []; let y = box.y - (best.tall * z) / 2;
    best.made.forEach((q, i) => {
      const k = best.k[i], spare = box.w - q.w * k, side = (i % 2 ? 1 : -1) * (best.made.length > 1 ? (tape ? 0.5 : 0.28) : 0);
      y += ((i ? air * k : 0) + q.up * k) * z;
      let x = box.x - (q.w * k) / 2 + spare * side + lean * q.down * k;
      q.r.forEach((p, j) => {
        if (j && words[set.indexOf(p) - 1].space !== false) x += gap * k;
        out.push({ ...p, k, z, x: x + (p.w * k) / 2, y, row: i, up: q.up, down: q.down });
        x += p.w * k;
      });
      y += q.down * k * z;
    });
    return out;
  }

  // Words with a move of their own keep it, a little politer than usual.
  const ACTS = globalThis.Moves?.ACTS || {};
  const TAPES = [["#f6e3b4", "#d9bd83"], ["#fff6e0", "#dccca6"], ["#f6e3b4", "#d9bd83"], ["#ff7a45", "#c94a20"], ["#fff6e0", "#dccca6"], ["#2a2230", "#120d17"]];

  /** One word in pearl. `far` is how far it is from the butterfly, for when the wings stir the air. */
  function engraved(g, p, t, { enter, lasts, gust, retake, fell }) {
    const u = t - p.word.start;
    if (u < 0) return;
    const { k, ink } = p, n = p.glyphs.length, act = ACTS[p.word.act], step = p.word.over === undefined ? min(0.026, (0.3 * lasts) / n) : 0;
    const held = lasts > 0.55 ? ramp(u, 0.2, lasts) : 0, sung = clamp(u / lasts), wind = gust(p, t);
    g.save();
    g.translate(p.x + wind[0] * k, p.y + wind[1] * k); g.scale(k, k * p.z); g.rotate(wind[2]); g.transform(1, 0, -0.095, 1, 0, 0);
    g.font = FACES.serif; g.textAlign = "left"; g.textBaseline = "alphabetic";
    // The strip light crosses each word while it's sung and leaves it pearl.
    const lit = lerp(-ink * 0.75, ink * 0.85, sung), band = max(40, ink * 0.34);
    g.fillStyle = sung < 1 ? shade(g, lit - band, 14, lit + band, -14, PALE, [0.28, "#ffd2ee"], [0.42, "#c9b6ff"], [0.5, "#ffffff"], [0.6, "#a9f4ee"], [0.74, "#fff0b8"], [1, PALE]) : PALE;
    const poses = p.glyphs.map((c, i) => {
      const v = u - (step ? step * i : kit.lag(p.word, i));
      if (v < 0) return null;
      const q = 1 - (1 - clamp(v / 0.3)) ** 3, off = (c.x + c.w / 2 - ink / 2) / 100;
      let dx = off * 5 * held, dy = 0, r = 0, sx = 1, sy = 1, seen = 1, clip = false;
      if (enter === "rise") { dy = (1 - q) * 74; clip = q < 1; }
      else if (enter === "sink") { dy = (q - 1) * 80; clip = q < 1; }
      else if (enter === "spin") sx = max(0.04, sin((q * PI) / 2) * (1 + 0.1 * sin(PI * q)));
      else { sx = sy = lerp(0.35, 1, q); r = (1 - q) * 0.5 * (i % 2 ? 1 : -1); }
      // Never quite still: a swell goes along the line, as on something floating.
      const calm = clamp((v - 0.2) / 0.6), roll = (p.x / k + c.x) / 100 * 1.1 - t * 1.7;
      dy += 1.7 * calm * sin(roll) - 3.2 * held * sin(PI * sung); r += 0.013 * calm * cos(roll);
      if (act && v > 0) { const m = act(v, i, n, lasts, (i * 0.37) % 1, off); dx += m[0] * 62; dy += m[1] * 62; r += m[2] * 0.6; sx *= lerp(1, m[3], 0.7); sy *= lerp(1, m[4], 0.7); seen = max(0.65, m[5]); }
      return [c, dx, dy, r, sx, sy, seen, clip];
    });
    for (const pose of poses) {
      if (!pose) continue;
      const [c, dx, dy, r, sx, sy, seen, clip] = pose, mid = c.x + c.w / 2 - ink / 2;
      g.save(); g.globalAlpha *= seen;
      if (clip) { g.beginPath(); g.rect(-ink, enter === "rise" ? -140 : -p.up - 4, ink * 2 + 40, enter === "rise" ? 140 + p.down + 3 : 400); g.clip(); }
      g.translate(mid + dx, dy - 30); g.rotate(r); g.scale(sx, sy);
      g.fillText(c.s, -c.w / 2, 30);
      g.restore();
    }
    if (!p.title) { g.restore(); return; }
    // The dots on its i's are pearls. The first is only a pearl.
    let nth = 0;
    for (const pose of poses) {
      const last = pose && pose[0].dot ? nth++ : 0;
      if (!pose || !pose[0].dot) continue;
      const v = u - (step ? step * p.glyphs.indexOf(pose[0]) : kit.lag(p.word, p.glyphs.indexOf(pose[0]))), drop = 1 - clamp(v / 0.34), mid = pose[0].x + pose[0].w / 2 - ink / 2 + 1;
      let x = mid + pose[1], y = -66 + pose[2] - 90 * drop * drop + 9 * sin(PI * clamp((v - 0.34) / 0.3)) * -1, slot = 0, turn = 0.5;
      if (last && !retake) slot = 0.95 * sin(PI * clamp((u - 0.55) / 0.75));
      if (last && retake) { slot = 0.8; turn = 1.35 + 0.08 * sin(t * 2); y += 2.5; x += 1.6; }
      if (last && fell > 0) { x += 60 * fell; y += 900 * fell * fell; turn += fell * 9; }
      g.save(); g.translate(x, y); g.scale(1, 1 / p.z); g.translate(-x, -y);
      pearl(g, x, y, 8.2, slot, turn, t * 0.7 + nth);
      const wink = sin(PI * clamp((u - 0.25 - 0.4 * last) / 0.55));
      if (wink > 0) glimmer(g, x - 2, y - 3, 34, wink);
      g.restore();
    }
    g.restore();
  }

  /** One word on a strip of tape, slapped on. */
  function labelled(g, p, t, { lasts, gust, shove, coat }) {
    const u = t - p.word.start;
    if (u < 0) return;
    const { k } = p, n = p.glyphs.length, roll = dice(p.seed), act = ACTS[p.word.act], step = p.word.over === undefined ? min(0.012, (0.2 * lasts) / n) : 0;
    const q = coat ? 1 : 1 - (1 - clamp(u / 0.11)) ** 2, hit = coat ? 0 : Math.exp(-u / 0.09) * cos(u * 27), sung = u < lasts, [paper, edge] = sung ? [LIME, "#94b820"] : TAPES[p.title ? 1 : p.seed % TAPES.length];
    const wind = gust(p, t), tilt = (roll() - 0.5) * 0.085, side = roll() < 0.5 ? -1 : 1, w = p.w, top = -p.up - 1, h = p.up + p.down - 3;
    g.save();
    g.translate(p.x + wind[0] * 0.4 * k, p.y + (wind[1] * 0.3 + (roll() - 0.5) * 7) * k);
    g.scale(k, k * p.z);
    g.translate(-w / 2, -28); g.rotate((1 - q) * side * (0.1 + 30 / w)); g.scale(lerp(1.35, 1, q), lerp(1.35, 1, q)); g.translate(w / 2, 0); g.rotate(tilt + wind[2] * 0.6 + shove); g.scale(1 + 0.07 * hit, 1 - 0.1 * hit); g.translate(0, 28);
    // Torn, not cut. It comes off the roll as it goes down.
    const to = lerp(-w / 2 + 14, w / 2, coat ? 1 : clamp(u / max(0.09, p.word.over ? p.word.over + 0.05 : 0.09))), teeth = 6;
    const strip = (dx, dy, color) => {
      const tear = dice(p.seed + 5);
      g.beginPath(); g.moveTo(-w / 2 + tear() * 4, top + dy);
      for (let i = 0; i <= teeth; i++) g.lineTo(to + dx - tear() * 6, top + dy + (h * i) / teeth);
      for (let i = teeth; i >= 0; i--) g.lineTo(-w / 2 + dx + tear() * 6, top + dy + (h * i) / teeth);
      g.closePath(); g.fillStyle = color; g.fill();
    };
    strip(3, 6, "#17060c70"); strip(0, 0, shade(g, 0, top, 0, top + h, edge, [0.07, paper], [0.86, paper], edge));
    // The end that isn't stuck down lifts with every beat of the wings.
    const lift = 8 + 9 * Math.abs(wind[2]) * 14 + 3 * sin(t * 3 + p.seed), cx = to - 3;
    if (!sung || u > 0.2) { g.beginPath(); g.moveTo(cx, top); g.lineTo(cx - lift, top); g.lineTo(cx - 1, top + lift); g.closePath(); g.fillStyle = "#1a090f"; g.fill(); g.beginPath(); g.moveTo(cx - lift, top); g.lineTo(cx - lift * 0.86, top + lift * 0.86); g.lineTo(cx - 1, top + lift); g.closePath(); g.fillStyle = edge; g.fill(); }
    const ink = !sung && !p.title && p.seed % TAPES.length === 5 ? PALE : "#21101f";
    g.font = FACES.tape; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 5.2; g.lineJoin = "round";
    const poses = p.glyphs.map((c, i) => {
      const v = u - (step ? step * i : kit.lag(p.word, i));
      if (v < 0 || (to < w / 2 && c.x + c.w - p.ink / 2 > to)) return null;
      let dx = 0, dy = 0, r = 0, s = 1;
      if (act) { const m = act(v, i, n, lasts, (i * 0.37) % 1, (c.x + c.w / 2 - p.ink / 2) / 100); dx = m[0] * 34; dy = m[1] * 34; r = m[2] * 0.5; s = lerp(1, m[4], 0.5); }
      else if (lasts > 0.55 && sung) { dy = 2.6 * sin(t * 21 + i * 1.9) * clamp(v / 0.3); r = 0.03 * sin(t * 17 + i); }
      return [c, dx, dy, r, s];
    });
    // Outlined first, then filled: a marker is thicker than this face is.
    for (const mark of ["strokeText", "fillText"]) for (const pose of poses) {
      if (!pose) continue;
      const [c, dx, dy, r, s] = pose;
      g.save(); g.translate(c.x + c.w / 2 - p.ink / 2 + dx, dy - 28); g.rotate(r); g.scale(s, s); g[mark](c.s, -c.w / 2, 28); g.restore();
    }
    for (const pose of poses) if (pose && pose[0].dot) { g.save(); g.translate(pose[0].x + pose[0].w / 2 - p.ink / 2 + pose[1], pose[2] - 71); g.scale(1, 1 / p.z); pearl(g, 0, 0, 8.6, 1, 0.5 + 0.35 * sin(t * 1.3 + pose[0].x) + u * 0.6, t); g.restore(); }
    g.restore();
  }

  const CYCLE = ["low", "wing", "high", "diag", "split", "tail", "screw"];
  /** Which angle each screenful gets. A line that comes back gets the same ones, so you see what's different. */
  function route(cue, n, home, wide) {
    if (cue === "glint" || cue === "peel") return Array.from({ length: n }, (_, i) => (i === n - 1 ? (wide ? "low" : "split") : i % 2 ? "low" : "high"));
    if (cue === "monitor") return Array.from({ length: n }, (_, i) => ((n - 1 - i) % 2 ? "high" : "low"));
    if (cue === "close") return Array.from({ length: n }, (_, i) => CYCLE[(home + i) % CYCLE.length]);
    if (cue === "macro") return ["screw", "low", "wing"].slice(0, n);
    return Array.from({ length: n }, (_, i) => (i % 3 === 2 ? "split" : (i + home) % 2 ? "high" : "low"));
  }
  const RESTS = [["screw"], ["wing", "low"], ["diag", "high"], ["tail", "low"], ["screw"], ["wing", "diag"]];

  function scene({W,H},words,{shot,until,title}){
    const cue=shot.cue||(shot.scene==="bead"?"macro":"close");
    const from=shot.from,to=until??shot.until??shot.next?.from??from+4, untimed=shot.scene==="showroom";
    // Untimed showroom shots carry generic artist cards. Here the title alone models the campaign, for the full length of each shot.
    if(untimed){
      const name={text:title||"Superficiel"}, half=from+(to-from)*.5;
      words=to-from>4&&!["glint","peel","monitor"].includes(cue)?[{...name,start:from,end:half-.1},{...name,start:half,end:to}]:[{...name,start:from,end:half}];
    }
    const wide=W>H*1.12, p={W,H,m:min(W,H),wide,S:angles(W,H).screw.s}, views=angles(W,H);
    const focus=words.find(isTitle)||words[0], hit=focus?.start??from+.12*(to-from), last=words[words.length-1];
    // Leave the entire last syllable intact, even on a recording with no outro.
    const release=last?min(to,last.end+.18):from+(to-from)*.55;
    const span=clamp(to-hit,.08,1.66), known=!!shot.known, rig=shot.rig||[0,1], post=known&&cue!=="crop"&&cue!=="monitor";
    const peeled=(t)=>ramp(t,hit+.065*span,hit+.93*span);

    // Screenfuls of words, and the camera's way through them.
    const over=(i)=>lasts(words,i,i===words.length-1&&cue==="monitor"?release:to);
    const cuts=untimed?words.map((_,i)=>[i,i+1]):words.length?screenfuls(words,to,wide?21:18):[];
    const names=route(cue,cuts.length,shot.home||0,wide);
    if(untimed)names.forEach((_,i)=>{names[i]=cue==="macro"?(i?"wing":"screw"):cue==="glint"||cue==="peel"||cue==="monitor"?"low":["low","high","diag","tail"][((shot.k||0)*2+i)%4];});
    const pages=cuts.map(([a,b],i)=>{
      const some=words.slice(a,b), name=names[i]==="split"&&some.length<2?"low":names[i], view=views[name], times=some.map((_,j)=>over(a+j));
      const strong=some.find(isTitle)||some.reduce((x,w,j)=>small(w)||times[j]<=times[some.indexOf(x)]&&!small(x)?x:w,some[0]);
      let parts=[some];
      if(view.boxes.length>1){let at=some.indexOf(strong);if(at<1)at=max(1,Math.ceil(some.length/2));while(at<some.length-1&&some[at].space!==undefined&&some[at-1].space===false)at++;parts=[some.slice(0,at),some.slice(at)];}
      // Either side of the butterfly, the two halves are close to the same size, with the word that matters the larger.
      const lay=(tape)=>{const halves=parts.map((ws,j)=>typeset(ws,view.boxes[j],tape,strong));if(parts.length>1){const size=halves.map((h)=>max(...h.map((q)=>q.k))),main=parts[1].includes(strong)?1:0,cap=[1.9,1.9];cap[1-main]=1.15;halves.forEach((h,j)=>{const top=size[1-j]*cap[j];if(size[j]>top)halves[j]=typeset(parts[j],view.boxes[j],tape,strong,top);});}return halves.flat().map((q,j)=>({...q,seed:(words.indexOf(q.word)+1)*7+(shot.k||0)*3+j,lasts:times[some.indexOf(q.word)]}));};
      const start=some[0].start, end=cuts[i+1]?words[cuts[i+1][0]].start:Infinity;
      return {name,view,start,end,strong:strong.start,last:times[times.length-1],lay,enter:["rise","spin","sink","rise","bloom"][((shot.home||0)+i)%5]};
    });
    // With nobody singing it has the frame to itself.
    const still=(name)=>{const v=views[name],macro=v.s>p.S*2;return{...v,flags:[0,0,0,0],x:macro?v.x:W*.5,y:macro?v.y:H*(v.r?.5:.47),s:v.s*(macro||wide?1:1.12)};};
    const moves=pages.length?pages.map((q,i)=>{const time=min(q.end,to)-q.start;// It sets off while the last word before is still going, and cuts are on the beat.
      const cut=time<.6||q.name==="screw"||pages[i-1]?.name==="screw", early=min(post?.16:.28,.5*(pages[i-1]?.last||0));
      return{at:i?q.start-(cut?0:early):from,view:q.view,over:.45,cut};})
      :(cue==="macro"?RESTS[(shot.k||0)%RESTS.length]:cue==="side"?["diag","low"]:["low","high"]).map((name,i)=>({at:from+(to-from)*.12*i,view:still(name),over:max(1.2,(to-from)*.8)}));
    const glide=crane(moves,post&&pages.length>0);
    // Always pushing in, never quite level.
    const camera=(t)=>{const v=glide(t),u=clamp((t-from)/max(1,to-from));return{...v,s:v.s*(1+.07*u),r:v.r+(post?.03*sin(t*1.1):.022*sin(t*.5))};};
    const beats=pages.map((q)=>q.strong);
    const beat=(t)=>{let b=0;for(const a of beats){const u=t-a;if(u>=0&&u<1.1)b=max(b,sin(PI*min(1,u/.62))*Math.exp(-u*1.2)*1.35);}return clamp(b);};
    const c={cue,from,to,hit,release,known,corner:shot.corner,rig,peeled,camera,beat};
    const art=(g,t)=>stage(g,p,c,t);

    // 0 in pearl, 1 on tape. On the hook that breaks, and on the repair, it's both, with the edge of the nacre going across.
    const coat=(t)=>cue==="peel"?peeled(t):cue==="rig"?1-ramp(lerp(rig[0],rig[1],ramp(t,from,to)),.45,.8):post?1:0;
    // Air from the wings reaches the nearest letters first.
    const gust=(q,t)=>{
      const v=camera(t), dx=(q.x-v.x)/p.m, dy=(q.y-v.y)/p.m, far=Math.hypot(dx,dy)||1; let a=0;
      for(const b of beats){const u=t-b-.12-far*.22;if(u>0&&u<2.4&&q.word.start<b+.02)a+=Math.exp(-u*2.4)*sin(u*9);}
      return [dx/far*a*9,dy/far*a*9+1.2*sin(t*1.3+q.row*1.4),a*.05*(dx<0?-1:1)];
    };
    const lyrics=(g,t)=>{
      const leaves=min(release+1.7,max(release,to-.9)), wiped=cue==="monitor"?ramp(t,leaves,leaves+.6):0;
      if(!pages.length||wiped>=1)return;
      let i=pages.length-1;while(i>0&&pages[i].start>t)i--;
      g.save();g.beginPath();g.rect(0,0,W,H);g.clip();pullback(g,p,c,t,false);
      const show=(q)=>{
        const k=clamp(coat(t)), paint=(tape,a,b)=>{
          g.save();
          // The edge comes from the top right, as it does across the wings.
          if(a>0||b<1){const reach=W+H*.6,x0=lerp(-H*.3,reach,a),x1=lerp(-H*.3,reach,b);g.beginPath();g.moveTo(a>0?x0:-W,-9);g.lineTo(b<1?x1:W*3,-9);g.lineTo(b<1?x1-H*.6:W*3,H+9);g.lineTo(a>0?x0-H*.6:-W,H+9);g.closePath();g.clip();}
          const set=(q[tape?"tape":"pearl"]??=q.lay(tape));
          for(const part of set){
            const o={enter:q.enter,lasts:part.lasts,gust,retake:cue==="crop"||cue==="monitor",fell:cue==="monitor"&&part.word===last&&c.to-release>.65?clamp((t-release)/.8):0,coat:cue==="peel"||cue==="rig"};
            if(tape){let shove=0;for(const other of set){const u=t-other.word.start;if(other!==part&&u>0&&u<.8&&other.row===part.row&&other.word.start>part.word.start)shove+=Math.exp(-u*7)*sin(u*22)*.045;}labelled(g,part,t,{...o,shove});}
            else engraved(g,part,t,o);
          }
          g.restore();
        };
        g.save();
        const edge=1-k;
        if(k<1)paint(false,0,k>0?edge:1);
        if(k>0)paint(true,k<1?edge:0,1);
        g.restore();
      };
      if(wiped>0){g.beginPath();g.rect(W*wiped,0,W,H);g.clip();}
      // The words are part of the set, so when the camera leaves they go with it.
      const a=pages[i].view,b=glide(t),z=b.s/a.s;
      if(!a.screw&&!b.screw){g.translate(b.x,b.y);g.rotate(b.r-a.r);g.scale(z,z);const c=cos(a.r),d=sin(a.r),fx=(b.fx-a.fx)*a.s,fy=(b.fy-a.fy)*a.s;g.translate(-a.x-(fx*c-fy*d),-a.y-(fx*d+fy*c));}
      const slow=1+.035*clamp((t-pages[i].start)/5);
      g.translate(W/2,H/2);g.scale(slow,slow);g.translate(-W/2,-H/2);
      show(pages[i]);
      g.restore();
    };
    return Object.assign((g,t)=>{art(g,t);lyrics(g,t);},{art,lyrics});
  }

  function script({ lines, duration }) {
    const sung = lines.filter((l) => l.words.length), shots = [], N = sung.length, at = (i) => sung[i].words[0].start, stop = (i) => sung[i].words[sung[i].words.length - 1].end, end = duration || (N ? stop(N - 1) + 3 : 8), gap = (i) => (i + 1 < N ? at(i + 1) : end) - stop(i);
    if (!N) return shots;
    // The same line gets the same angles every time.
    const homes = new Map(), home = (l) => { const key = plainly(l.words.map((w) => w.text).join("")); if (!homes.has(key)) homes.set(key, homes.size * 2); return homes.get(key); };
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
      const known = peel >= 0 && i > peel, more = { words: l.words, label: l.label || l.text, chorus: l.chorus, known, corner, k: i, home: home(l) }; let cue = null;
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
