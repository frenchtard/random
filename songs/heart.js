// No Other Heart · Last Ride
// A midway by the sea, on the last afternoon of the season. What looks
// like a picture for two is being watched from the third boat.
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
  const navy = "#122e45", cream = "#fff2cc", red = "#eb3928", teal = "#087e85", butter = "#ffca45";
  function shape(g, d, fill, line, px = 1) {
    // M L Q C Z in local coordinates.
    g.beginPath();
    for (let i = 0; i < d.length;) {
      switch (d[i++]) {
        case "M": g.moveTo(d[i++], d[i++]); break;
        case "L": g.lineTo(d[i++], d[i++]); break;
        case "Q": g.quadraticCurveTo(d[i++], d[i++], d[i++], d[i++]); break;
        case "C": g.bezierCurveTo(d[i++], d[i++], d[i++], d[i++], d[i++], d[i++]); break;
        case "Z": g.closePath(); break;
      }
    }
    paint(g, fill, line, px);
  }
  function rays(g, x, y, d, n, angle, c) {
    g.save(); g.translate(x, y); g.rotate(angle);
    for (let i = 0; i < n; i++) {
      g.rotate(TAU / n);
      shape(g, ["M", 0, 0, "L", d, 0, "L", d, d * PI / n, "Z"], c);
    }
    g.restore();
  }
  // One small deterministic speckle plate. No new random texture on a seek.
  let pulp;
  const papers = new WeakMap();
  function stock(g, W, H) {
    if (!pulp) {
      pulp = board(162, 162);
      const q = pulp.getContext("2d"), image = q.createImageData(162, 162), a = image.data;
      for (let i = 0; i < a.length; i += 4) {
        const c = rand(i + 1);
        a[i] = c > 0.51 ? 255 : 42; a[i+1] = c > 0.51 ? 242 : 30;
        a[i+2] = c > 0.51 ? 199 : 33; a[i+3] = 25 * abs(2 * c - 1);
      }
      q.putImageData(image, 0, 0);
    }
    g.save();
    const z = max(0.52, min(W, H) / 490);
    if (!papers.has(g)) papers.set(g, g.createPattern(pulp, "repeat"));
    g.scale(z,z); rect(g, papers.get(g), 0,0,W/z,H/z); g.restore();
  }
  function repeatSun(g, W, H, t, n, c) {
    const m = min(W,H);
    for (let i = 0; i < n; i++) {
      const x = W * rand(i + 16), y = H * rand(49 - i);
      const d = (0.017 + 0.035 * rand(14 + i)) * m;
      glint(g,x,y,d * (0.51 + 0.48 * sin(t*2.7 + i*7)),c,0.22*sin(i + t),0.72);
    }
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
        wire(g,red,4,0,-28,0,-14);g.restore();
      }
    }
    glint(g,151,-86,14+9*sin(t*4),cream);g.restore();
  }

  // The school moves one way. The red one works desperately against it.
  function shoal(g,W,H,t,u,k,n) {
    const m=min(W,H), wide=W>H*1.15;
    rect(g,shade(g,0,H,"#92fedb","#03afbc","#006488","#112d56","#091a41"),0,0,W,H);
    for(let i=0;i<10;i++){
      const x=W*(rand(i+8)+0.05*cos(t*0.8+i));
      shape(g,["M",x,0,"L",x+m*0.102,0,"L",x-m*0.36,H*0.69,"L",x-m*0.59,H*0.67], shade(g,0,H*.67,"#eaffd63a","#dafff100"));
    }
    for(let i=0;i<43;i++){
      const j=fract(rand(i+37)-t*(0.026+rand(i)*0.062));
      const x=(rand(i+13)+0.03*sin(t*2+i))*W, y=j*H, d=(rand(i)*0.018+0.003)*m;
      oval(g,x,y,d,d*0.97,0,"#a1f3ea1e","#e2fff390",m*0.002);
      disc(g,x-d*0.36,y-d*0.52,d*0.22,cream);
    }
    function fish(x,y,s,a,big,phase) {
      const tail=sin(t*6+phase)*0.23;
      g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
      if(!big) g.scale(-1,1);
      const mid=big?"#ff562b":"#ffd572",lo=big?"#c61d36":"#fb8143";
      g.save();g.translate(-40,0);g.rotate(tail);g.scale(0.88+0.09*cos(t*9+phase),1);
      shape(g,["M",4,0,"Q",-10,-17,-37,-28,"Q",-33,-7,-24,0,"Q",-33,9,-35,26,"Q",-11,18,4,0],lo);
      shape(g,["M",0,0,"Q",-16,-11,-31,-22,"L",-22,-1,"L",-30,20,"Z"],mid);
      g.restore();
      shape(g,["M",-26,-13,"Q",-28,-32,-11,-38,"L",12,-19,"M",-15,13,"L",-32,27,"L",8,22],lo);
      shape(g,["M",-45,0,"C",-18,-24,-2,-36,27,-22,"Q",46,-12,50,0,"Q",23,28,-7,22,"Q",-24,18,-45,0],shade(g,-20,45,mid,lo,"#ffd278"));
      if(big){
        shape(g,["M",-42,0,"Q",10,8,45,5,"Q",8,36,-42,0],"#ffdfa1");
        shape(g,["M",19,-22,"Q",-2,0,20,17],null,"#97273a",1.3);
        shape(g,["M",7,1,"Q",-9,20,-28,11,"Q",-17,-1,7,1],lo);
        for(let i=0;i<3;i++)wire(g,"#ffaf58",1,3,2,-23+i*5,10+i);
        oval(g,-2,-19,12,2,-0.18,"#ffe5ae");
      }
      disc(g,29,-5,7,cream);disc(g,30,-5,4.7,navy);disc(g,32,-7,1.8,"white");
      g.restore();
    }
    for(let i=0;i<27;i++) {
      const z=rand(i+21), x=fract(rand(i+3)-t*(0.051+z*0.045)) * (W+m*.39)-m*.20;
      const y=H*((i%3===0 ? 0.936 : 0.029+0.104*(i%2))+0.059*rand(6+i)+0.026*sin(t+x/m*3));
      g.save();g.globalAlpha=0.36+z*0.62;
      fish(x,y,m*(0.0007+0.00097*z),0.14*cos(t*1.1+i),false,i);g.restore();
    }
    const x=(wide?0.54:0.29)*W + u*W*(wide?0.26:0.45);
    fish(x,H*(wide?0.51:0.356)+0.036*m*cos(3*u+t*1.5),m*(0.0045+k*0.00019),0.19*sin(t*1.9),true,1);
  }
  // Light chases the rim independently of the axle. Each car hangs
  // from its own pin and rights itself as the pin goes over the top.
  function bigWheel(g, W, H, t, u, hit, n, calm) {
    if (calm) { u = 0.5; hit = 0; }
    const wide = W > H * 1.15, night = n % 2, dusk = night ? "#100e36" : "#07294a";
    const warm = "#ffda79", white = "#fff8d6", flame = night ? "#ff4377" : "#ea3037";
    const r = min(W * (wide ? 0.218 : 0.469), H * (wide ? 0.34 : 0.204)) / 100;
    const horizon = H * (wide ? 0.866 : 0.528), cx = W * (wide ? 0.744 : 0.5);
    const cy = horizon - 131 * r, w = W / r, h = H / r, x0 = -cx / r, y0 = -cy / r;
    const a = 0.19 * t, sunX = -83 + sin(t * 0.3) * 3, sunY = night ? -79 : 54 + 8 * u;
    function shape(c, ...pts) {
      g.beginPath(); g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i+1]);
      g.closePath(); paint(g, c);
    }
    g.save(); g.translate(cx, cy); g.scale(r, r); g.lineCap = "round";
    rect(g, night ? shade(g, y0, 131-y0, "#050e3e", "#29266e", "#9e3883", "#fe5f8c")
      : shade(g, y0, 131-y0, "#f45960", "#ff9476", "#ffc27d", "#fff4b4"), x0, y0, w, h);
    // The tangerine sun becomes a little pearl on the second ride.
    halo(g, sunX, sunY, night ? 69 : 118, night ? "#ffded26e" : "#ffe872f0");
    disc(g, sunX, sunY, night ? 16 : 43, white);
    if (night) {
      for (let i = 0; i < 68; i++) {
        const x = x0 + rand(i+7)*w, y = y0 + rand(i+100)*(80-y0);
        if (i % 8) disc(g, x, y, 0.5 + 0.32*cos(i+t), white);
        else glint(g, x, y, 3 + 2*sin(i+t), white);
      }
    }
    for (let i = 0; i < 9; i++) {
      const x = x0 - 80 + (w+160)*fract(rand(392+i)+t*(1+i%3)/(w+160));
      const y = 93 - rand(47+i)*(80-y0);
      g.save(); g.translate(x, y); g.scale(0.65+rand(i+8), 0.4+rand(i+10));
      g.beginPath(); g.moveTo(-47,0);
      g.bezierCurveTo(-15,-1,-31,-10,-15,-6);
      g.bezierCurveTo(-9,-25,7,-17,9,-7);
      g.bezierCurveTo(22,-12,26,-4,28,-3);
      g.lineTo(62,0); g.closePath(); paint(g, night ? "#eb78b02e" : "#fff3c581");
      wire(g, night ? "#ff94b440" : "#fff3c595", 0.9, -32, 3, 10, 3);
      g.restore();
    }
    if (!night) for (let i = 0; i < 4; i++) {
      const x = -90 + 8*sin(t*0.37+i*1.7), y = -99 + 13*i + 4*cos(t+i);
      const k = -3 + 3*sin(t*3+i);
      g.beginPath(); g.moveTo(x-7, y+k); g.quadraticCurveTo(x-2, y-3, x, y);
      g.quadraticCurveTo(x+2, y-4, x+6, y+k); g.quadraticCurveTo(x+3, y-5, x, y-2);
      g.quadraticCurveTo(x-2, y-5, x-7, y+k); paint(g, dusk);
    }
    for (let k = 0; k < 2; k++) {
      g.beginPath(); g.moveTo(x0-10,134);
      for (let i = 0; i <= 50; i++) {
        const x = x0 + w*i/50;
        g.lineTo(x, 115 + 10*k + (8-4*k)*cos(x/26-k) - rand(i+15*k)*7);
      }
      g.lineTo(x0+w,134);
      paint(g, night ? ["#9b3471","#512763"][k] : ["#ea735a","#9b4160"][k]);
    }
    // A ribbon of gold under the pier breaks into wind-driven wavelets.
    rect(g, night ? shade(g, 131, h*0.37, "#5c2684","#1b1755","#080d2c")
      : shade(g, 131, h*0.44, "#147898","#07497b","#062345","#041b35"), x0, 131, w, h);
    for (let i = 0; i < 180; i++) {
      const depth = fract(rand(i)*1.1 + t*0.056), k = sin(PI*depth);
      const y = 131 + depth*depth*(h+y0-131), x = x0 + rand(i+77)*w + 7*cos(i+t*2);
      const bright = abs(x0 + rand(i+77)*w + 83) < 14 + rand(i+62)*31 || (abs(x) < 82 && i % 4 === 1 && depth < 0.24);
      const c = bright ? [warm, white, "#ff8254"][i%3] : night ? "#f17bd35c" : "#72e0df63";
      oval(g, x, y, (4+11*rand(i+31))*k, (0.25+depth*0.6)*k, 0, c);
    }

    // Striped pavilions and their festoon lights.
    for (let i = -2; i <= 2; i++) {
      const x = 68*i, y = 95 + (i % 2)*10;
      rect(g, dusk, x-30,111,60,14);
      shape(dusk, x-36,112, x,y, x+36,112);
      for (let j = -4; j < 4; j += 2) shape(flame, x,y, x+9*j,111, x+9*j+8,111);
      wire(g, dusk, 1, x,y,x,y-13);
      shape(flame, x,y-13, x+13,y-12+2*sin(4*t+i), x,y-7);
      for (let j = -3; j < 4; j++) rect(g, j%2 ? warm : flame, x+8*j-2,114,4,6);
      for (let j = 0; j < 12; j++) disc(g, x-32+j*5.6,112,0.88,white);
    }
    rect(g, dusk, -165,122,330,6);
    for (let i = -12; i <= 12; i++) rect(g, dusk, i*13-1.6,126,3.2,9);
    wire(g, warm, 0.9,-165,123,165,123);
    for (let i = 0; i < 53; i++) {
      const x = (rand(i*3)-0.5)*314, d = fract(rand(i+6) + 0.27*t);
      const k = sin(PI*d);
      oval(g, x+3*cos(t*2+i), 135+d*20,6*k,0.52*k,0,i%3 ? dusk+"a8" : "#febe6eae");
    }
    g.scale(0.93,1);
    if (night) {
      const glow = palette(g.createRadialGradient(0,0,65,0,0,122),
        ["#ff678000", [0.55, "#ff567a86"], "#ffbf5b00"]);
      rect(g,glow,-122,-122,244,244);
    }
    g.save(); g.rotate(a);
    const count = 14, pitch = TAU/count;
    for (let i = 0; i < count; i++) {
      g.rotate(pitch);
      wire(g,dusk,0.91,0,0,0,-100,41.65,-86.5,0,-79,20.92,-92);
      wire(g,dusk,0.6,-21,-92,0,-79,0,-100,20.92,-92);
      wire(g,dusk,0.65,0,-100,-17,0,0,-100,17,0);
      wire(g,night ? "#f97394" : "#fff6cb",0.76,1,-17,1,-78);
    }
    for (const [radius, weight, color] of [[97,5,dusk],[97,2,flame],[92,1,dusk],[79,2,dusk],[79,1,warm],[36,1.3,dusk],[35,0.85,white]]) {
      g.beginPath(); g.arc(0,0,radius,0,TAU); paint(g,null,color,weight);
    }
    for (let i = 0; i < 112; i++) {
      const b = TAU*i/112, light = 0.5+0.5*cos(8*b+t*4);
      const x = cos(b), y = sin(b);
      disc(g,97*x,97*y,0.94+0.52*light,light < 0.3 ? "#ff8546" : white);
      if (i%2 === 0) disc(g,79*x,79*y,0.9,light < 0.5 ? white : flame);
      if (i%7 === 0) glint(g,97*x,97*y,(5+hit*6)*light**2,white);
    }
    g.restore();
    // Enameled cabins. Each has a domed roof, a striped tub and a gold lip.
    for (let i = 0; i < count; i++) {
      const b = a + pitch*i, c = [flame, "#009f9b", "#ffb417", "#eb4057"][i%4];
      g.save(); g.translate(sin(b)*100, -cos(b)*100);
      g.rotate(0.062*sin(b*2+t*1.6)+0.03*hit);
      disc(g,0,0,2.1,dusk); disc(g,0,0,1.3,warm);
      wire(g,dusk,1.7,-9,15,-9,6,0,0,9,6,9,15);
      wire(g,dusk,1.2,-4,6,-4,14,4,14,4,6);
      g.beginPath(); g.moveTo(-12,7); g.quadraticCurveTo(0,-5,12,7); g.closePath(); paint(g,c,dusk,1.3);
      shape("#fff0bdb0",-8,6,0,1.7,-4,6);
      wire(g,warm,1.1,-11,6.6,11,6.6);
      frame(g,-11,13,22,10,5,c,dusk,1.4);
      shape("#140e4557",4,14,10,14,9,20,6,22,3,22);
      wire(g,white,1.5,-11,14,11,14);
      wire(g,dusk,1,-8,20.6,8,20.6);
      disc(g,0,17.4,1.8,white); g.restore();
    }
    for (const sign of [-1,1]) {
      const x = sign*49;
      wire(g,dusk,7,x,123,0,0);
      wire(g,flame,3,x-sign,122,-sign,0);
      wire(g,warm,1.1,x-3*sign,122,-3*sign,0);
      for (let j = 0; j < 15; j++) disc(g,x*j/15,123*j/15,0.9,white);
    }
    halo(g,0,0,45,night ? "#fe3586b0" : "#ff851766");
    disc(g,0,0,18,dusk); disc(g,0,0,14.4,flame);
    for(let i=0;i<18;i++) disc(g,16*cos(i*TAU/18-a),16*sin(i*TAU/18-a),1.1,i%2 ? white : warm);
    g.scale(1+hit*0.14,1+hit*0.14);
    g.beginPath(); g.moveTo(0,9);
    g.bezierCurveTo(-21,-5,-5,-14,0,-6); g.bezierCurveTo(5,-14,21,-5,0,9);
    paint(g,white); g.restore();
  }
  // Under the beak of each boat lies the origin. Mirror the second
  // fibreglass mould and the water between their necks makes a heart.
  const swanCuts = new Map();
  function swanBoat(g, x, y, d, tilt, colour, t, reflection) {
    const red = colour === 2, blue = colour === 0;
    const dark = "#113650", light = red ? "#ff7361" : "#fffcdb", shade1 = red ? "#bd2034" : "#aad7cb";
    const stripe = red ? "#931933" : blue ? "#157ca3" : "#ffb12d", trim = red ? "#621730" : blue ? "#094973" : "#ce5838";
    const white = red ? "#f33936" : "#fff8de";
    const cut = (svg, c, s, w) => {
      if (!swanCuts.has(svg)) swanCuts.set(svg, new Path2D(svg));
      const p = swanCuts.get(svg);
      if (c) { g.fillStyle = c; g.fill(p); }
      if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(p); }
    };
    g.save(); g.translate(x, y); g.scale(d, abs(d) * (reflection ? -0.75 : 1)); g.rotate(tilt);
    g.lineJoin = g.lineCap = "round";
    // Cockpit and striped seat.
    cut("M-285-94Q-185-124-60-87L-68-42H-253Z", trim, dark, 3);
    cut("M-217-64L-232-136Q-234-149-226-150L-177-150Q-166-149-164-138L-150-100L-105-92V-68Z", stripe, dark, 3);
    cut("M-216-145L-203-145L-191-107L-204-107ZM-190-145L-178-145L-166-107L-177-107Z", "#ffedbb");
    wire(g, dark, 4, -101,-83,-122,-114);
    oval(g, -123,-114,2,17,.4,"#ffe7ae",dark,3);
    // Fluted tail, arched neck and forehead, all one contour.
    cut("M-23-236C-41-292-145-270-138-187C-133-119-75-117-88-93Q-105-84-165-82C-240-78-275-119-300-161Q-307-96-280-59Q-268-35-255-22Q-136 1-26-20Q-2-63-7-84C-12-114-95-148-96-193C-97-222-76-236-60-222Q-48-210-29-222Z", white,dark,3.8);
    cut("M-70-91C-41-106-124-135-126-202Q-127-238-93-254Q-137-236-136-192C-131-117-73-118-90-92Q-131-80-170-79Q-255-79-297-151Q-289-83-241-66L-83-50Z",shade1);
    cut("M-30-97C-44-123-114-155-102-208Q-111-181-99-161Q-78-126-30-97", light);
    cut("M-63-257Q-34-253-27-234L-48-237Q-57-248-71-247Z", red ? "#ff9982" : "#fff");
    cut("M-28-219Q-47-206-65-223Q-78-233-90-217Q-79-242-55-231Z",shade1);
    cut("M-23-239C-17-231-3-220-1-209Q-10-207-36-220L-40-237Z","#ff9b1e",dark,2.7);
    cut("M-25-224L-2-210L-32-219Z","#f44c22");
    cut("M-42-237L-29-240Q-22-247-18-233L-24-232Q-29-216-40-222Z",dark);
    disc(g,-48,-234,8,dark);disc(g,-46,-237,2.9,"#fff");
    cut("M-245-62C-200-53-145-117-99-77Q-63-53-128-39Q-205-24-245-62Z", shade1);
    for(let i=0;i<3;i++) {
      g.save(); g.translate(-111-i*7,-72+9*i);g.scale(1-i*.11,1);
      cut("M0-1C-44-26-78 24-149-18C-99 39-41-4 0-1Z", light);
      cut("M-1 0C-51-7-87 32-155-20Q-107 23-63 7Z",red?"#971632":"#63a7ad");g.restore();
    }
    // Saddle stripes, brass eye and varnished gunwale.
    cut("M-279-46Q-150-24-10-48Q-12-22-40-5Q-160 7-249-6Q-274-25-279-46Z",stripe,dark,4);
    cut("M-266-26Q-220-8-26-22L-41-6Q-149 4-247-7Z",trim);
    cut("M-279-49Q-172-24-9-51L-9-42Q-136-17-279-40Z","#ffeb9c",dark,2.4);
    disc(g,-44,-63,9,trim);disc(g,-44,-63,6,"#ffe7ab");disc(g,-44,-63,3.6,dark);
    if (!reflection) {
      // The rope fender swings independently as the hull rocks.
      g.save();g.translate(-213,-57);g.rotate(sin(t*3)*.07-tilt);
      wire(g,dark,4,-19,31,0,0,19,31);
      disc(g,0,0,3,"#fff7cc");
      for(let i=0;i<8;i++){
        g.beginPath();g.arc(0,31,17,i*PI/4,(i+1)*PI/4);
        g.lineCap="butt";paint(g,null,i%2?"#fff7da":red?"#2c81a1":"#ed4738",10);
      }
      g.restore();
    }
    g.restore();
  }
  function swanBay(g,W,H,t,u,hit,n,end) {
    const wide = W > H * 1.15, m = min(W,H), warm = end || n > 0;
    const colour = end || n >= 2 ? 2 : warm ? 1 : 0;
    const base = H * (end ? .425 : wide ? .61 : .515);
    const z = min(W/578, H*(wide ? .505:.439)/270);
    const shore = end ? .31*H : base-z*174;
    const sun = W*(end ? .33:.5), top = shore - (end ? .013 : warm ? .066 : .142)*m;
    const radius = min(m*.21, shore*.68);
    rect(g,shade(g,0,shore,...[
      ["#ef7974","#ffa279","#ffd57a"],["#ab4880","#f86050","#ffaf39"],["#212855","#963a69","#ff7351"]
    ][colour]),0,0,W,shore+1);
    disc(g,sun,top,radius,"#fff6b0");
    // Narrow streaks of high cloud and a flock riding the updraft.
    for(let i=0;i<13;i++) {
      const px = fract(rand(i+2)+t*.004)*(W+m*.55)-m*.27;
      const py = shore*(.09+.66*rand(i+9));
      oval(g,px,py,m*(.04+rand(i)*.23),m*(.003+rand(i+4)*.009),0,"#ffdfae6e");
    }
    for(let i=0;i<5;i++){
      const a=i*13.7,s=m*(.025+rand(i)*.017), lift=sin(t*3+i*1.7)*.4;
      g.save();g.translate((fract(t*.03+.25)*1.6-.3)*W+sin(a)*.1*m,shore*(.14+.24*rand(i))+m*.012*sin(t*2+a));
      g.scale(s,s);g.rotate(sin(t+i)*.3);
      g.beginPath();g.moveTo(-1,-.28+lift);g.quadraticCurveTo(-.34,-.6+lift,0,0);g.quadraticCurveTo(.36,-.58+lift,1,-.28+lift);
      paint(g,null,colour===2?"#ffdfa1":"#90383a",.13);g.restore();
    }
    // Cypress trees, villas and two headlands.
    for(const dir of [1,-1]){
      g.save();g.translate(dir===1?0:W,shore);g.scale(dir,1);
      const hill = dir===1 ? .35 : .235;
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-hill*m*.48);
      for(let i=1;i<=38;i++)g.lineTo(i*.01*W,-(1-i/38)*hill*m*(.42+.1*cos(i*.34+dir)+rand(i)*.07));
      g.lineTo(W*.42,0);paint(g,end?"#5c3157":"#bc5461");
      for(let i=0;i<30;i++){
        const x=rand(i+12)*W*.286,y=-hill*m*.25*(1-x/(W*.3)),w=m*(.013+.033*rand(i+3));
        if(i%3===0)oval(g,x,y,w*.18,w*1.24,0,end?"#171f47":"#1c5162");
        else{
          rect(g,end?"#834065":"#ffd585",x,y,w,-y);
          rect(g,end?"#5c3157":"#e17251",x,y,w*.34,-y);
          rect(g,end?"#392349":"#a73243",x-w*.1,y,w*1.2,-w*.16);
          rect(g,end?"#fff1a7":"#305569",x+w*.57,y+w*.13,w*.2,w*.23);
        }
      }
      g.beginPath();g.moveTo(0,0);g.lineTo(0,-m*.045);g.quadraticCurveTo(.09*W,-m*.014,.39*W,0);
      paint(g,end?"#171f47":"#1c5162");g.restore();
    }
    rect(g,shade(g,shore,H-shore,...(end ? ["#f87258","#5f4266","#1c2453","#111d39"] : warm ? ["#ff9762","#38758b","#133f55","#102441"] : ["#52cbc9","#178b96","#004f61","#073849"])),0,shore,W,H-shore);
    // Warm shards of the sun picked up by the waves.
    for(let i=0;i<61;i++){
      const a=i/60;
      const x=sun+sin(i*49+t*.59)*radius*(.54+a*.25);
      const y=shore+min(H-shore,.86*m)*a*a;
      oval(g,x,y,m*(.013+.10*rand(i))*(1+.33*sin(t*2+i)),m*(.002+.004*a),0,i%3?"#ffcf6955":"#fff7b293");
    }
    const show = (x,y,k,id) => {
      const amp = abs(k), phase = t*2.15+id*1.42;
      const tilt = sin(phase)*.021 + .012*hit;
      y+=amp*(4*sin(phase*.82)+2*hit);
      g.save();g.translate(x-k*144,y);
      oval(g,0,0,amp*168,amp*11,0,"#06214080");
      for(let j=0;j<3;j++){
        const wave=fract(j/3+t*.43);
        g.save();g.globalAlpha*=1-wave;g.beginPath();g.ellipse(0,0,amp*(153+wave*81),amp*(7+wave*27),0,0,TAU);paint(g,null,"#fffac1",3*amp);g.restore();
      }
      g.restore();
      g.save();g.globalAlpha*=end ? .25:.165;swanBoat(g,x,y,k,tilt,id,t,true);g.restore();
      swanBoat(g,x,y,k,tilt,id,t,false);
    };
    const away = smooth(u), pair = z*(end ? .64-.45*away : .93+.085*away+.015*hit);
    const middle = end ? W*(.5-.22*away) : W*.5 + .01*m*cos(t);
    const gap = pair*((end?8:51*(1-smooth(u*1.75)))+abs(2*sin(t*1.4)));
    const waterline = base + (end?m*.14*(1-away):0);
    show(middle-gap,waterline,pair,0);
    show(middle+gap,waterline,-pair,1);
    if(end){
      // The camera backs away until the third swan and the taut mooring line enter.
      const k = min(W*.752/300,H*.425/270);
      const slide = 1-smooth((u-.1)/.7);
      const x=W*(.53+.67*slide)-151*k + 6*k*cos(t*1.8), y=H*.81+H*.66*slide;
      show(x,y,-k,2);
      const dockX = W*(.32+.67*slide), dockY = H*(.955+.66*slide);
      const slope = -min(.18,.115*H/W);
      const postX = dockX + W*.6, postY = dockY + slope*W*.6-k*19;
      g.beginPath();g.moveTo(postX,postY);g.quadraticCurveTo(x+k*295,postY+21*k,x+k*268,y-k*42);paint(g,null,"#180e27",k*6);
      paint(g,null,"#e2895e",k*2);
      // Cherry and violet light, out of the sun.
      g.save();g.translate(dockX,dockY);g.transform(1,slope,.85,.7,0,0);
      for(let i=0;i<8;i++){
        rect(g,i%2?"#411f3a":"#39203a",0,i*38*k,W,36*k);
        rect(g,"#985050",0,i*38*k,W,k*3);
        disc(g,34*k,(i*38+18)*k,4*k,"#140e24");
      }
      g.restore();
      rect(g,side(g,postX-19*k,38*k,"#ca6662","#301832","#181329"),postX-19*k,postY-34*k,38*k,72*k);
      for(let j=0;j<3;j++){
        g.beginPath();g.ellipse(postX,postY+j*5*k,21*k,6*k,.03,0,PI);paint(g,null,"#da8062",4*k);
      }
      oval(g,postX,postY-34*k,19*k,6*k,0,"#743f4d","#ff976e",1.3*k);
    }
    for(let i=0;i<168;i++){
      const px=W*rand(i+83)+m*.023*cos(i*27+t);
      const a=rand(i+55), py=shore+(H-shore)*a+sin(i+t*2)*m*.004;
      if(end && py > waterline + pair*6 || py < waterline && abs(px-middle)<pair*307)continue;
      const p=sin(i*65+t*2.8);
      oval(g,px,py,m*(.01+.034*rand(i))*(1.1+p*.44),m*(.002+.003*a),0,i%2?"#0a1a393b":"#fff5b851");
      if(i%6===0&&p>.4&&(py<base+H*.09||end))glint(g,px,py,(p-.4)*.048*m,"#fffdce",0,.66);
    }
    if(!end) rect(g,shade(g,base,H-base,"#04253700","#04253777","#042537bb"),0,base,W,H-base);
  }
  const swanLake = (g,W,H,t,u,hit,n,calm) => swanBay(g,W,H,t,calm ? .8:u,hit,n,false);
  const swanEnd = (g,W,H,t,u,hit,n,calm) => swanBay(g,W,H,t,calm?1:u,hit,n,true);
  // The claw catches. On its return the latch gives way and the prize
  // disappears behind the tinted glass at the bottom of the cabinet.
  function prize(g, W, H, t, u, hit, n, calm) {
    const wide = W > H * 1.15, x = W * (wide ? .73 : .5), y = H * (wide ? .53 : .3);
    const s = wide ? min(W / 748, H / 407) : min(W / 450, H / 669);
    const line = "#101936", milk = "#fff7cd", gold = "#ffc732";
    if (calm) { t = hit = 0; }
    const k = calm ? .43 : u, late = n % 2, lift = late ? 1 : smooth((k - .16) / .64);
    const loose = late ? smooth((k - .48) / .19) : 1 - smooth(k / .22);
    const drop = late ? max(0, (k - .535) / .26) : 0;
    const dx = (calm ? 0 : sin(t * 2.8) * 7) + (late ? -14 + 31 * k : -14 * lift);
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
    g.translate(0,-201); g.rotate((calm ? 0 : sin(t * 2.8) * .052) - .035); g.translate(0,201);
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
  // Rock the frame and counter-rotate the reflected horizon.
  function romeo(g,W,H,t,u,hit,n,calm) {
    if (calm) { u = .6; hit = 0; }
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
  // Each word of doubt pulls a petal free. Their flight starts from
  // the word clocks so a long hold lets the breeze carry them away.
  function pluck(g, W, H, t, u, hit, n, calm, count, words) {
    const wide = W > H * 1.15, x = W * (wide ? .73 : .484), y = H * (wide ? .50 : .30);
    const s = wide ? min(W / 825, H / 438) : min(W / 431, H / 692);
    const deep = "#073530", warm = "#fff2a1";
    if (calm) { t = hit = 0; u = .21; }
    const wind = sin(t * 1.9) + .28 * sin(t * 3.5);
    const total = 19, skip = n ? 4 : 0;
    const free = !count && !words?.length;
    const off = free ? min(10, u * 11) : count;
    g.save();
    rect(g,shade(g,0,H,"#daed74","#8ec448","#2f913d","#0a5540",deep),0,0,W,H);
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
      leaf(a,234,140+185*h,rand(i)*.67-.34+.042*wind, i%2 ? "#317d3894" : "#35822c66");
      if (i%4) {
        const b = 165 - 161*h;
        wire(g,"#408035",1.3,a,239,a+wind*5,b);
        disc(g,a+wind*5,b,3+6*rand(i),i%3 ? "#fffac766" : "#ffc33a");
      }
    }
    for (let i=0; i<43; i++) {
      const a = i*20 - 415;
      leaf(a,325,163+173*rand(i+61),rand(i)*1.6-.8 + wind*.09,i%2 ? "#22673a" : "#0d5639");
    }
    // A tall flexing stem backlit on the right.
    const sway = wind * 10 - 4*hit, bob = sin(t*2.7)*3 + 2*hit;
    g.lineCap = "round";
    for (const [j,d,c] of [[0,15,deep],[2,11,"#588b2c"],[6,3,"#b8e563"]]) {
      g.beginPath(); g.moveTo(11+j,H/s); g.lineTo(11+j,254);
      g.bezierCurveTo(-2+j,207,69+j,109,sway+j,bob); paint(g,null,c,d);
    }
    for (const m of [-1,1]) {
      g.save(); g.scale(m,1);
      leaf(22*m,184+m*17,170+m*25,1.08+wind*.11,"#0a533b","#91b73b");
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
      if (calm) continue;
      const elapsed = free ? (off - q)*.32 : words?.[q] ? t-words[q].start : (off-q-hit)*.36;
      if (elapsed < 1.72) flying.push([i,max(0,elapsed)*.82]);
    }
    // Sunflower spiral of raised seed heads.
    halo(g,sway+44,bob-97,108,"#fff9b164");
    g.save(); g.translate(sway,bob); g.scale(1+hit*.048,1+hit*.048);
    disc(g,-2,5,57,"#96502277"); disc(g,0,0,56,"#8a4018");
    disc(g,0,-1,54,pool(g,11,-22,74,"#fff27a","#ffc300","#d45c16"));
    for (let i=0; i<145; i++) {
      const r = 4.2 * sqrt(i), a = i*2.39996, b = sin(a)*r, h = cos(a)*r;
      disc(g,b,h,3.8,h>22 ? "#aa4017" : "#da6715");
      disc(g,b+1,h-2,3.4,h<-14 || i<20 ? "#fff28c" : "#ffbc25");
    }
    g.restore();
    for (const [i,p] of flying) petal(i,p);
    for (let j=0;j<39;j++) {
      const a = rand(j+1)*571 - 300 + 21*sin(j+t), b = rand(j+12)*358-196 + cos(j*.6+t)*19;
      disc(g,a,b,.6+rand(j+20)*1.8,warm);
    }
    g.restore();
    if (wide) rect(g,side(g,0,W*.6,deep,"#073530f3","#073530d6","#07353000"),0,0,W*.6,H);
    else rect(g,shade(g,H*.465,H*.18,"#07353000","#073530c9",deep),0,H*.465,W,H*.535);
  }
  // A cone turning in the light. The drop is tethered to the cream
  // until the cue, then falls straight down under its own weight.
  function sundae(g, W, H, t, u, hit, n, calm) {
    if (calm) { u = 0.46; hit = 0; }
    const wide = W > 1.15 * H, alt = n % 2, white = "#fffde2", caramel = "#90331f";
    const pink = alt ? "#ffaf80" : "#ff93a2", shadePink = alt ? "#db5637" : "#de475d";
    const r = min(W * (wide ? 0.00225 : 0.0044), H * (wide ? 0.00315 : 0.00189));
    const X = W * (wide ? 0.264 : 0.5), Y = H * (wide ? 0.51 : 0.30);
    rect(g, pool(g,X,Y,r*238,alt ? "#ff9945" : "#ff9476",alt ? "#ff5142" : "#ff365c",alt ? "#e62146" : "#d70d57"),0,0,W,H);
    g.save(); g.translate(X,Y); g.scale(r,r);
    g.save(); g.rotate(t*0.058);
    for (let i=0;i<21;i++) {
      g.rotate(TAU/21);
      g.beginPath(); g.moveTo(0,0); g.lineTo(-45,560); g.lineTo(45,560);
      paint(g,"#fff57c17");
    }
    g.restore();
    for (let i=0;i<16;i++) {
      const a=i*TAU/16, d=90+36*rand(i+86), x=sin(a)*d, y=cos(a)*d;
      if (i%2) glint(g,x,y,10+6*cos(t*2+i)+hit*5,white,0.28*sin(i+t));
      else disc(g,x,y,2+1.6*cos(i+t),white);
    }
    const angle = -0.13+0.046*sin(t*1.65), length = 9+16*smooth(u/0.7)-10*smooth((u-0.7)/0.07);
    g.rotate(angle);
    // Honeycomb scoring narrows towards the cone tip.
    g.save();
    g.beginPath(); g.moveTo(-54,0); g.quadraticCurveTo(-3,6,54,0);
    g.lineTo(3,130); g.quadraticCurveTo(0,135,-3,130); g.closePath();
    paint(g,side(g,-54,108,"#c55d27","#ffd174","#f7a33a","#c25b22","#80331c"),caramel,2);
    g.clip();
    for (const sign of [-1,1]) {
      for (let i=0;i<15;i++) {
        const y = 154 - 230 * 0.86**i;
        for (const [dy,c] of [[2,"#9634149c"],[0,"#ffdf84ca"]]) {
          g.beginPath(); g.moveTo(-sign*64,y-64+dy);
          g.quadraticCurveTo(0,y+19+dy,sign*64,y+30+dy); paint(g,null,c,2.4);
        }
      }
    }
    rect(g,side(g,-54,108,"#99391665","#ffd66200","#9b311895"),-54,0,108,140);
    rect(g,shade(g,0,37,"#7c1426","#a336228e","#b92c1900"),-54,0,108,38);
    g.restore();
    g.beginPath(); g.moveTo(-55,2); g.quadraticCurveTo(0,11,55,2);
    g.lineTo(51,15); g.quadraticCurveTo(4,24,-51,15); g.closePath();
    paint(g,side(g,-52,104,"#ce7429","#ffda78","#dd7620","#9c351a"),caramel,1.7);
    function drip(x,y,d,b) {
      g.save(); g.translate(x,y);
      g.beginPath(); g.moveTo(-b*1.7,0);
      g.bezierCurveTo(0,0,-b*1.8,d+b,-1,d+b);
      g.bezierCurveTo(b*1.5,d+b,b*0.5,0,b*1.45,-4);
      paint(g,side(g,-b,b*2,white,"#ffd9bf",pink));
      oval(g,-b*0.5,d,b*0.21,b*0.46,0,"#ffffff"); g.restore();
    }
    drip(-36,4,10+13*u,6); drip(-21,6,7+2*u,4);
    drip(50,1,length,6);
    if (u > 0.7) {
      const v = (u-0.7)/0.3;
      g.save(); g.translate(50,26); g.rotate(-angle); g.translate(0,108*v*v);
      g.globalAlpha *= 1-smooth((v-0.72)/0.28);
      oval(g,0,0,5.1,7+3*sin(v*PI),0,side(g,-5,10,white,"#ffb498"));
      oval(g,-2,-2,1.2,3,0,"#ffffff"); g.restore();
    }
    // A ribbon of strawberry spirals through each turn of vanilla.
    g.translate(0,2*u);
    g.scale(1+hit*0.024,1-0.045*u+0.036*hit);
    const colors=["#e72037","#ffbd00","#119694","#83213d"];
    for (let i=0;i<3;i++) {
      g.save();
      const f=1-i*0.17;
      g.translate((i===1 ? 5 : -1)+i*cos(t*2),3-i*30);
      g.scale(f,f);
      g.beginPath(); g.moveTo(-53,-27);
      g.bezierCurveTo(-41,-39,45,-67,58,-27);
      g.bezierCurveTo(79,20,-28,20,-54,5);
      g.quadraticCurveTo(-74,-7,-53,-27);
      paint(g,pool(g,-25,-33,81,"#fffef2",white,"#ffd2a9",pink),shadePink,1);
      g.beginPath(); g.moveTo(-61,-16);
      g.bezierCurveTo(-49,11,37,-12,47,-39);
      g.quadraticCurveTo(55,-37,58,-26);
      g.bezierCurveTo(56,-3,-56,24,-61,-16);
      paint(g,side(g,-60,120,pink,"#ffd9c6",pink,shadePink));
      oval(g,-35,-16,17,4,-0.23,"#ffffff");
      for (let j=0;j<8;j++) {
        const k=i*23+j, x=-48+j*13+rand(k+521)*7;
        const y=-14-x*0.18+10*cos(j*2.7+i);
        g.save(); g.translate(x,y); g.rotate(rand(k+8)*PI);
        frame(g,-4,-1.7,8,3.4,1.7,colors[(i+j)%4]); g.restore();
      }
      g.restore();
    }
    g.beginPath(); g.moveTo(-36,-73);
    g.bezierCurveTo(-31,-102,11,-94,8,-118);
    g.bezierCurveTo(18,-111,48,-93,31,-79);
    g.bezierCurveTo(17,-66,-14,-65,-36,-73);
    paint(g,side(g,-32,69,"#ffd9b7",white,"#ffc5a2",pink),shadePink,0.8);
    // Glossy maraschino cherry and its curling stalk.
    for (let j = 0; j <= alt; j++) {
      g.save(); g.translate(j ? 16 : -21,j ? -102 : -97);
      g.rotate(0.13*sin(1.7*t + j) + (j ? 0.35 : -0.25));
      oval(g,1,16,19,4,0.14,"#d435385b");
      g.beginPath(); g.moveTo(0,-15);
      g.bezierCurveTo(-28,-26,-28,15,-2,19);
      g.bezierCurveTo(21,21,30,-20,0,-15);
      paint(g,pool(g,-9,-10,32,"#ff7b55","#ff191e","#c0002a","#7f0e2d","#e31e3c"),"#b01120",1);
      oval(g,1,-11,6,2.7,0.1,"#981431");
      g.beginPath(); g.moveTo(0,-11); g.bezierCurveTo(1,-35,31,-27,38,-42);
      paint(g,null,"#6b201d",2.4);
      oval(g,-11,-7,6,3,-0.86,"#fff2dc");
      glint(g,-14,-9,7+hit*6,white,0.2); g.restore();
    }
    g.restore();
  }
  // The ticket and the postcard share their transforms with the lyric layer.
  // Local space is 360 units across on a phone and 600 on a wide screen.
  function paperPose(g, W, H, t, u, post) {
    const wide = W > H * 1.15, w = wide ? 600 : 360, h = wide ? 275 : 452;
    const z = min(W * (wide ? 0.81 : 0.837) / w, H * (wide ? 0.735 : 0.84) / h);
    const enter = (1 - smooth(u / 0.23)) ** 2;
    g.translate(W*0.50,H*(0.50 + enter*0.081 + 0.009*sin(t*2.7)));
    g.rotate((post ? 0.081 : -0.112) + 0.022*sin(t*1.6) + 0.08*enter);
    g.scale(z,z);g.translate(-w/2,-h/2);
    return {w,h,wide};
  }
  function ticket(g,W,H,t,u,k,n,calm,count,words,rip) {
    const m=min(W,H);
    rect(g,shade(g,0,H,"#e83131","#ba1c31","#751731"),0,0,W,H);
    rays(g,W*.5,H*.48,W+H,23,0.13*t,"#ffb34e2f");
    repeatSun(g,W,H,t,36,"#ffcc6c");
    for(let i=0;i<42;i++){
      const off=rand(i+55), x=W*rand(i+13)+0.04*m*sin(t*2+i);
      const y=H*fract(off+t*(0.045+rand(i+1)*0.07));
      g.save();g.translate(x,y);g.rotate(i+t*2);g.scale(m*.001,m*.001);
      rect(g,[cream,teal,butter,"#ff9086"][i%4],-6,-10,13,22*sin(i+t*4));g.restore();
    }
    const {w,h,wide}=paperPose(g,W,H,t,u,false);
    g.lineJoin=g.lineCap="round";
    const a=wide?w-116:w, b=wide?h:h-111, dye=n%2?"#641c39":navy;
    const paper=n%2?"#a4e7d5":"#ffdd76", light=n%2?"#ddf8cf":"#fff0a7";
    // A row of alternating teeth along the tear. Rotate the stub about
    // the perforation at the instant of the last stressed word.
    function blank(w,h,tail) {
      g.beginPath();
      const r=15;
      // Concave corner punches and complementary teeth along the tear.
      function edge(x,y,dx,dy,teeth) {
        if(teeth){
          const count=Math.round((abs(dx)+abs(dy))/11);
          for(let i=0;i<count;i++){
            const f=(i+.5)/count;
            g.lineTo(x+dx*f-(dy?3:0),y+dy*f-(dx?3:0));
            g.lineTo(x+dx*(i+1)/count,y+dy*(i+1)/count);
          }
        }else g.lineTo(x+dx,y+dy);
      }
      g.moveTo(r,0); edge(r,0,w-2*r,0,!wide&&tail);
      g.arc(w,0,r,PI,PI/2,true);edge(w,r,0,h-2*r,wide&&!tail);
      g.arc(w,h,r,-PI/2,-PI,true);edge(w-r,h,2*r-w,0,!wide&&!tail);
      g.arc(0,h,r,0,-PI/2,true);edge(0,h-r,0,2*r-h,wide&&tail);
      g.arc(0,0,r,PI/2,0,true);g.closePath();
      paint(g,shade(g,0,h,paper,light,paper),dye,2);
      frame(g,11,11,w-22,h-22,16,null,dye,3);
      frame(g,16,16,w-32,h-32,14,null,dye,1.3);
    }
    blank(a,b,false);
    for(const dir of [1,-1]) {
      const y=dir===1?32:b-32;
      for(let j=-2;j<=2;j++){
        g.save();g.translate(a/2+j*24,y);g.rotate(PI/4);
        rect(g,j===0?red:dye,-5,-5,10,10);g.restore();
      }
      for(const side of [1,-1]){
        for(let l=-1;l<=1;l++)wire(g,dye,l?1:3,a/2+side*68,y+l*5,a/2+side*(a/2-34),y+l*5);
      }
    }
    g.setLineDash([5,4]);
    if(wide)wire(g,dye,1.5,a-4,9,a-4,h-9);else wire(g,dye,1.5,9,b-4,w-9,b-4);
    g.setLineDash([]);
    g.save();
    const drift=n%2?rip:0.048*rip;
    g.translate(wide?a+drift*111:-drift*71,wide?drift*144:b+drift*171);
    g.rotate(0.36*drift);
    if(wide){g.translate(116,0);g.rotate(PI/2)}
    const len=wide?h:w, deep=wide?116:111;
    blank(len,deep,true);
    g.translate(len/2,deep/2);
    for (let j=0;j<2;j++) {
      const dir=j?1:-1;
      for(let i=0;i<21;i++){
        const x=dir*(57+(len*0.5-89)*i/20);
        wire(g,dye,1+2*rand(i),x,-22,x,20-6*(i%3));
      }
    }
    disc(g,0,0,35,dye);disc(g,0,0,33,paper);disc(g,0,0,30,red);
    // A swan on the torn half, matching the boat on the water.
    shape(g,["M",-21,6,"Q",-10,1,7,6,"C",20,2,14,-14,7,-12,
      "Q",3,-12,1,-7,"L",-7,-5,"Q",-4,-20,7,-19,
      "C",21,-18,28,5,14,14,"Q",-6,23,-21,6],cream);
    disc(g,4,-15,1.3,dye);wire(g,dye,1.2,-4,-1,6,-3);
    wire(g,cream,1.6,-14,20,14,20);g.restore();
  }

  function postcard(g,W,H,t,u,k,n,calm,count,words,rip) {
    const m=min(W,H);
    rect(g,shade(g,0,H,"#094e71","#21869a","#034359"),0,0,W,H);
    for (let i=0;i<170;i++){
      const x=rand(i+3)*W,y=fract(rand(i+20)+t*0.045)*H;
      oval(g,x,y,m*0.071*(1+sin(t*3+i)),m*0.0039,0,i%3?"#8df8eb54":"#002c4e44");
      if(i%11===0)glint(g,x,y,abs(sin(t*1.4+i))*m*0.035,cream);
    }
    const {w,h,wide}=paperPose(g,W,H,t,u,true);
    rect(g,"#03193772",12,16,w,h);
    rect(g,shade(g,0,h,"#fff9de","#fff0ca","#e8c894"),0,0,w,h);
    g.save();g.beginPath();g.rect(5,5,w-10,h-10);g.clip();
    for(let i=-h;i<w;i+=21){
      shape(g,["M",i,h,"L",i+h,0,"L",i+h+12,0,"L",i+12,h],(i+h)%42?red:navy);
    }
    rect(g,shade(g,0,h,"#fff6d8","#f8eaca","#ffe9ba"),14,14,w-28,h-28);g.restore();
    const b=wide?18:137, e=wide?w-165:w-32;
    for(let j=1;j<=4;j++) wire(g,"#9253354a",1.33,30,b+j*(h-b-42)/4,e,b+j*(h-b-42)/4);
    if(wide)wire(g,"#aa543c75",1.6,w-147,30,w-147,h-30);
    g.save();g.translate(w-80,wide?88:82);g.rotate(0.053);
    rect(g,"#ad6a4766",-45,-53,93,115);rect(g,"#fffdf0",-47,-56,94,112);
    for(let i=-5;i<=5;i++) for(const d of [-1,1]){
      disc(g,47*d,i*10,3,"#f8e3b2");disc(g,i*8,56*d,2.4,"#f8e3b2");
    }
    rect(g,"#167d94",-40,-49,80,98);
    rect(g,shade(g,-46,90,"#087a96","#92d4c6","#fce09b"),-37,-46,74,92);
    disc(g,15,-18,17,"#fffbc9");
    rect(g,navy,-37,25,74,21);
    for(let i=0;i<9;i++)wire(g,"#6aac9c",1,-31+rand(i)*32,28+i*2,-19+rand(i)*45,28+i*2);
    shape(g,["M",-37,12,"L",-17,6,"L",11,12,"L",32,34,"L",-37,41],navy);
    shape(g,["M",-11,-21,"L",1,-21,"L",5,15,"L",-17,15],cream);
    for(const v of [-16,0])rect(g,red,-13-v/14,v,16+v*.18,7);
    rect(g,navy,-16,-23,22,3);rect(g,butter,-11,-33,12,10);
    shape(g,["M",-16,-33,"L",-5,-41,"L",6,-33],red);
    glint(g,-5,-29,6+7*(0.5+0.5*cos(t*4)),cream);
    g.restore();
    // A postmark descends on the final cue.
    const stamp=smooth(rip*3.1);
    g.save();g.globalAlpha*=stamp*.82;g.translate(wide?w-115:w-163,wide?159:98);
    g.rotate(-0.2);g.scale(1.3-.3*stamp,1.3-.3*stamp);
    for(const r of [30,36])oval(g,0,0,r,r,0,null,navy,2);
    for(let j=-2;j<=2;j++){
      const y=j*8;
      shape(g,["M",-23,y,"C",3,y-17,12,y+17,38,y,"C",66,y-17,77,y+17,99,y],null,navy,2.4);
    }
    g.restore();
    g.save();g.translate(wide?w-82:65,wide?222:81);g.rotate(-0.21+sin(t*1.7)*0.063);
    shape(g,["M",0,20,"C",-3,7,-37,-3,-23,-17,"Q",-9,-26,0,-6,"C",9,-34,44,-12,0,20],red);
    g.restore();
  }
  // Ink and lettering come off as a separate layer. The pier uses enamel
  // signs, old tickets have two weights of wood type, the card is handwritten.
  const editions = {
    midway:  ["gothic","yellowtail","lights",bigWheel],
    tuner:   ["righteous","slab","offset",radio],
    shoal:   ["poiret","bagel","water",shoal],
    sundae:  ["chango","shrikhand","sugar",sundae],
    romeo:   ["gothic","yellowtail","sun",romeo],
    jackpot: ["bungee","bungee","neon",prize],
    another: ["instrument","pinyon","script",swanLake],
    stub:    ["gothic","rye","press",ticket],
    pluck:   ["abril","abril","meadow",pluck],
    airmail: ["gochi","gochi","pen",postcard],
    dusk:    ["instrument","pinyon","script",swanEnd],
  };
  // On the second circuit the bulb letters take over the sign and
  // the hook on the ticket turns into a block of theatre type.
  const reprise = {
    midway:["yellowtail","bungee"], romeo:["abril","shrikhand"],
    another:["pinyon","instrument"], jackpot:["gothic","bungee"], stub:["rye","gothic"],
  };
  const lower = new Set(["yellowtail","pinyon","shrikhand","gochi","instrument","abril","righteous","bagel"]);
  const minor = /^(i|an?|was|you|to|of|my|as|is|it|or|the|and|like|that|if|me|this|on|in|your|for|her|his|do|will)$/i;
  const splitter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  let ruler;
  function fit(words, box, kind, nVisit) {
    if (!words.length) return [];
    ruler ??= board(1, 1).getContext("2d");
    const alt = nVisit%2 && reprise[kind];
    const [regular, feature] = alt || editions[kind];
    const finish = editions[kind][2];
    const focus = words.findIndex((w) => /^(heart|lover|sparkle|wrong|lose|low|another|prize|darling|sugar)\b/i.test(meant(w)));
    const main = focus >= 0 ? focus : max(0, words.findLastIndex((w) => !minor.test(meant(w))));
    const measured = words.map((w, index) => {
      const subject = index === main;
      const face = subject ? feature : (regular === "pinyon" && words.length>4 ? "abril" : regular);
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
      const gain = face === "pinyon" ? 1.28 : subject && face !== regular ? 1.23 : 1;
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
    const cache = new Map(), pad = finish === "script" || finish === "lights" ? 13 : 11;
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
      const aspect = min(finish === "press" || finish === "sun" ? 1.6 : 1.24, box.h / (total * factor));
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

  function write(g,p,t,finish,n) {
    const age=t-p.w.start;
    if (age<0) return;
    const held=max(0.055,p.w.end-p.w.start), v=clamp(age/held), on=v<1;
    const dt=age/min(0.34,held*0.94), settle=exp(-3.9*dt), hop=settle*cos(dt*6.8);
    const sway=sin(t*2.7 + p.x/89 + p.row);
    g.save();g.translate(p.x,p.y);g.scale(p.sx,p.sy);
    if(finish==="press"){
      g.translate(0,3*hop);g.scale(1+0.07*hop,1-0.09*hop);
    }else if(finish==="script"||finish==="water"){
      g.translate(-7*settle,9*settle+3.1*sway);g.rotate(0.017*sway);
    }else if(finish==="pen"){
      g.rotate(-0.027+0.034*sin(p.x*0.5));g.translate(-6*settle,0);
    }else if(finish==="neon"){
      g.translate(0,-8*hop);g.scale(1-0.08*hop,1+0.05*hop);
    }else {
      g.translate(0,7*hop-1.6*sway);g.rotate(0.037*hop);
      g.scale(1-0.095*hop,1+0.035*hop);
    }
    const h=p.up+p.down, x=p.left-p.width/2;
    g.font=p.font;g.textAlign="left";g.textBaseline="alphabetic";g.lineJoin="round";
    // Clip the full shaped word for held syllables. Keep cursive joins
    // and kerning intact. Never show a letter before its scheduled onset.
    if(p.steps.length && age<p.steps.at(-1).lag){
      const visible=p.steps.findLast((s)=>age>=s.lag);
      if(!visible){g.restore();return;}
      g.beginPath();g.rect(x-p.left-10,-p.up-24,visible.x+p.left+10,h+51);g.clip();
    }
    const fill=(c,a=0,b=0)=>{g.fillStyle=c;g.fillText(p.text,x+a,b)};
    const stroke=(c,b)=>{g.lineWidth=b;g.strokeStyle=c;g.strokeText(p.text,x,0)};
    switch(finish){
      case "lights":
        fill("#081931",4,9);stroke("#141934",10);stroke("#ee492e",5);
        fill(p.subject ? shade(g,-p.up,h,"#fff9cf","#ffd068","#ffac4b") : cream);
        if(on)glint(g,(v-.5)*p.width,-p.up+5,23*sin(v*PI),cream);
        break;
      case "offset":
        fill("#ec4817",-5,6);fill("#fff2be",2,3);fill(on?"#9e2030":navy);break;
      case "water":
        for(let i=3;i>0;i--)fill(["", "#40c6c6","#028399","#004874"][i],(1+sway)*i,3.8*i);
        stroke("#073550",5);if(p.face==="poiret")stroke("#fff6e3",1.3);fill(on?"#fff1a7":"#ecffe6");break;
      case "sugar":
        fill("#7e122b",4,9);stroke("#9b152d",10);stroke("#ff8799",5);fill(on?"#ffe484":cream);
        break;
      case "sun":
        fill("#ffcc44",2,6);stroke(cream,6);fill(p.subject?"#c61a26":navy);break;
      case "neon":
        fill("#dd2947",3,6);stroke("#180d30",8);stroke("#fa4653",4);
        fill(on?"#fff17a":p.subject?"#6efae8":"#fff7dd");
        if(on) rect(g,"#fff787",x,11,p.width*v,3);
        break;
      case "script":
        stroke("#073242",5);fill("#123046",1.3,3.7);
        if(p.face==="pinyon")stroke(p.subject?"#ffdb85":"#fff8df",.86);
        fill(p.subject?"#ffdb85":on?"#fff6b8":"#fff8df");
        break;
      case "press":
        fill("#b42c292f",-1,2.4);fill(p.subject?"#b32424":n%2?"#621738":navy);
        break;
      case "meadow":
        stroke("#033c3d",4);fill("#063a30",2,4);fill(on||p.subject?"#ffda57":"#fff8da");
        break;
      case "pen":
        fill(p.subject?"#bb302a":"#104e7b");
        if(p.subject){
          const a=clamp(age/min(0.47,held)), y=p.down+6;
          shape(g,["M",x,y,"Q",x+p.width*a*0.62,y-5,x+p.width*a,y+2],null,"#bd3029",2.5);
        }
        break;
    }
    g.restore();
  }
  function scene({ W,H }, words, { shot:s, until, title }) {
    const kind=s.scene, wide=W>1.15*H, n=s.visit||0;
    const [, , finish, draw]=editions[kind];
    const start=s.from||0, end=until??s.until??start+3, span=max(0.01,end-start);
    const progress=t=>clamp((t-start)/span);
    function area(x,y,w,h,angle=0){return {x:W*x,y:H*y,w:W*w,h:H*h,angle}}
    function bounds(){
      switch(kind){
        case "midway":return wide?area(.25,.50,.428,.713,-.086):area(.5,.732,.856,.395,-.092);
        case "tuner":return wide?area(.762,.49,.399,.71,.087):area(.5,.742,.85,.348,.045);
        case "sundae":return wide?area(.735,.50,.429,.7,-.112):area(.5,.731,.833,.352,-.103);
        case "romeo":return wide?area(.5,.782,.858,.292,-.02):area(.50,.722,.842,.428,-.09);
        case "jackpot":return wide?area(.261,.5,.386,.664):area(.5,.749,.774,.357);
        case "shoal":return wide?area(.254,.53,.398,.625,-.047):area(.5,.649,.862,.363,-.079);
        case "pluck":return wide?area(.26,.538,.411,.66,-.045):area(.5,.735,.858,.347,-.045);
        case "stub":return wide?{x:242,y:137.5,w:422,h:176}:{x:180,y:170.5,w:303,h:239};
        case "airmail":return wide?{x:226,y:138,w:392,h:196}:{x:180,y:270,w:290,h:234};
        default:return wide?area(.5,.805,.852,.265):area(.5,.753,.875,.354,-.032);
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
    const melt=cue(/^(down|melts?|drip)\b/i), lift=cue(/^(lose|drops?|prize)\b/i);
    const tear=words.at(-1)?.start??start+span*.57;
    // Keep both sides of a physical event on the right side of its cue.
    // The slow wind-up still fits if the syllable is very late in the shot.
    function sync(t,event,target){
      if(event==null)return progress(t);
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
      const u=kind==="sundae"?sync(t,melt,.70):kind==="jackpot"?sync(t,lift,n%2?.535:.22):progress(t);
      g.save();
      const rip=smooth((t-tear)/min(.82,max(.01,end-tear)));
      if (!words.length && !s.billing && kind!=="dusk") {
        // Instrumentals push in on the rides, using the space left by the singer.
        const scale=1.16+.14*smooth(u);
        const x=wide ? (kind==="tuner"||kind==="sundae" ? .2 : .8) : .5;
        g.translate((1-scale)*W*x,(1-scale)*H*(wide?.44:.04));g.scale(scale,scale);
      }
      draw(g,W,H,t,u,strength(t),n,false,count,words,rip);
      g.restore();
      stock(g,W,H);
    }
    function lyrics(g,t){
      if(!items.length)return;
      g.save();
      if(kind==="stub"||kind==="airmail")paperPose(g,W,H,t,progress(t),kind==="airmail");
      g.translate(box.x,box.y);g.rotate(box.angle||0);
      if(kind==="romeo")g.rotate(.042*sin(t*2));
      if(kind==="midway")g.rotate(.018*cos(t*1.6));
      for(const p of items)write(g,p,t,finish,n);
      g.restore();
    }
    return Object.assign((g,t)=>{art(g,t);lyrics(g,t)}, {art,lyrics});
  }

  const rides=["midway","tuner","sundae","shoal","romeo","pluck","airmail"];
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
    const trail=["tuner","shoal","airmail","sundae","romeo","pluck","midway"];
    for(const [i,l] of linesIn.entries()){
      const w=l.words, text=w.map(meant).join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
      const part=(pattern,first,next)=>{
        const j=w.findIndex((v,i)=>i>0&&pattern.test(meant(v)));
        if(j>0&&w[j].start-l.start>=.58&&l.end-w[j].start>=.38&&w[j].start>=max(...w.slice(0,j).map(p=>p.end))-.0001){
          phrase(first,l,w.slice(0,j));phrase(next,l,w.slice(j));
        }else phrase(first,l,w);
      };
      if(!i && text==="no other heart" && l.start<1)phrase("midway",l,w);
      else if(/\b(belongs?|another|together)\b/.test(text))phrase("another",l,w);
      else if(/\b(no other|ticket|admit|stub)\b/.test(text))phrase("stub",l,w);
      else if(/\b(sparkle|eyes|lights|wheel)\b/.test(text))phrase("midway",l,w);
      else if(/\b(lover|try|darling|sunglasses)\b/.test(text))phrase("romeo",l,w);
      else if(/\b(lose|win|prize|claw|drops?)\b/.test(text))phrase("jackpot",l,w);
      else if(/\b(low|tide|fish|current|sea)\b/.test(text))phrase("shoal",l,w);
      else if(/\b(down|melts?|drip|sugar)\b/.test(text))phrase("sundae",l,w);
      else if(/\b(wrong|stubborn|petals?|daisy)\b/.test(text))part(/^(rambl|help|doubt)/i,"pluck","airmail");
      else if(/\b(rambl\w*|postcard|dear|wish|place|write|away)\b/.test(text))phrase("airmail",l,w);
      else if(/\b(true|radio|station)\b/.test(text))phrase("tuner",l,w);
      else {
        if(trail[walk%trail.length]===program.at(-1)?.scene)walk++;
        phrase(trail[walk++%trail.length],l,w);
      }
    }
    function add(scene,from,part){
      // An instrumental insert must never consume the first sung variation.
      const id=part ? scene : "rest-"+scene;
      const visit=uses[id]||0;uses[id]=visit+1;
      shots.push({scene,from,way:0,visit,words:part?.words||[],label:part?.label||"No Other Heart",
        chorus:part?.chorus,wipe:"cut"});
    }
    function interlude(a,b,following){
      if(b<=a)return;
      const count=max(1,Math.round((b-a)/4.3));
      for(let j=0;j<count;j++){
        let set;
        do set=rides[rest++%rides.length];while(set==="airmail"||set===shots.at(-1)?.scene||(j===count-1&&set===following));
        add(set,a+(b-a)*j/count);
      }
    }
    for(const [i,l] of program.entries()){
      const prev=program[i-1];
      let at=min(l.first,max(prev?.last||0,l.first-.16));
      if(!i){
        if(at>=2.6){
          interlude(0,at,l.scene);
          if(shots[0].scene==="midway")shots[0].billing=true;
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
  // With no timed text the host generates title cards. Leave those words
  // intact and let the rides take turns beneath them.
  function stage(shots,end){
    shots.forEach((s,i)=>Object.assign(s,{scene:rides[i%rides.length],way:0,visit:Math.floor(i/rides.length),
      wipe:"cut",until:shots[i+1]?.from??end}));
  }
  return {
    id:"heart", name:"No Other Heart",
    match:(title,artists)=>/^no other heart\b/i.test(title)&&artists.some(a=>/^mac demarco$/i.test(a.trim())),
    casts:[{loud:["gothic"],voice:"yellowtail",odd:"gochi"}],
    needs:[...new Set(Object.values(editions).flatMap(([a,b])=>[a,b]))],
    hits:["stamp"],knock:0,shout:0,gusto:0,life:0,grit:.14,ways:[0],wipes:["cut"],
    only:{midway:1},titles:["midway"],rest:"midway",photos:[],
    inks:[{ground:navy,hero:cream,a:butter,b:red,mode:"source-over"}],
    scenes:Object.fromEntries(Object.keys(editions).map(id=>[id,scene])),
    script,stage
  };
});
