// No Other Heart · BORROWED AIR
// Three balloons, two strings that meet. Keep Claude's cuts and the listener's
// original cues. Geometry, foil, type and every pose are functions of the playhead.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, TAU } = kit;
  const { abs, sin, cos, PI, exp, sqrt, min, max, pow, hypot, floor } = Math;
  const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  const ease = x => 1 - (1 - clamp(x)) ** 3;
  const pulse = x => x <= 0 ? 0 : exp(-4.3 * x) * sin(10 * x);
  const fraction = x => x - floor(x), noise = i => fraction(sin(i * 83.316 + 9) * 14297.33);
  const canvas = (w, h) => {
    const c = document.createElement("canvas");
    c.width = max(1, Math.round(w)); c.height = max(1, Math.round(h));
    return c;
  };
  const milk = "#f9f4e5", coal = "#171b20", rust = "#a22c20", sea = "#324d58";
  const [CREAM, BLUE, SUN, RED, NIGHT] = [0, 1, 2, 3, 4];
  const INKS = ["#e6e2d6", "#a9c1c6", "#eec897", "#932521", "#1a2931"].map((ground, i) =>
    ({ ground, hero: i < RED ? coal : milk, a: i < RED ? rust : "#acd0d5", b: "#dcad71", mode: "source-over" }));

  // Balloons are closed, double-sided shells with a narrow welded flange.
  // Position is in diameters. +y points down, +z comes out of the picture.
  const metal = {
    claret: [[.72,.094,.069], [.115,.005,.014], [1,.51,.28]],
    tide:   [[.375,.576,.658], [.014,.065,.115], [.74,.95,1]],
    honey:  [[.90,.64,.31], [.16,.063,.017], [1,.92,.62]],
    pearl:  [[.95,.927,.84], [.23,.20,.175], [1,.99,.97]],
    steel:  [[.76,.81,.82], [.041,.065,.086], [.92,.97,1]],
    black:  [[.24,.27,.29], [.004,.01,.018], [.78,.81,.91]]
  };

  function outline(kind, a) {
    const x = sin(a), y = -cos(a);
    if (kind === "heart") {
      // The lobes lean out and the point is softly pinched.
      const k = abs(a) / PI, b = k < .51, u = b ? k / .51 : (k - .51) / .49, v = 1-u;
      const X = b ? 3*v*v*u*.193 + 3*v*u*u*.51 + u*u*u*.5 :
        .5*v*v*v + 3*v*v*u*.49 + 3*v*u*u*.196;
      const Y = b ? -.292*v*v*v - 3*v*v*u*.582 - 3*v*u*u*.459 - .167*u*u*u :
        -.167*v*v*v + 3*v*v*u*.072 + 3*v*u*u*.30 + .46*u*u*u;
      return [a < 0 ? -X : X,Y];
    }
    if (kind === "star") {
      const r = .5 / (1 + 1.65 * (sqrt(.02 + sin(2*a)**2) - .14));
      return [x*r,y*r];
    }
    if (kind === "drop") return [.353*x*(1+.47*y), .5*y];
    if (kind === "petal") return [.28*x*(1-.38*y),.5*y];
    return [.5*x,.5*y];
  }

  function inflate(kind, small) {
    const A = small ? 84 : 352, R = small ? 16 : 54;
    const points = [], indices = [], face = (R+1)*A;
    const sphere = kind === "bead", star = kind === "star", petal = kind === "petal";
    const puff = sphere ? .5 : star ? .102 : petal ? .17 : kind === "drop" ? .277 : .216;
    for (let side = 0; side < 2; side++) {
      for (let j = 0; j <= R; j++) {
        const u = min(1, j/(R-3)), theta = u*PI/2;
        const edge = max(0, j-R+3)/3, rho = sphere ? sin(j/R*PI*.5) : .976*sin(theta) + edge*.024;
        for (let i=0; i<A; i++) {
          const a = TAU*(i/A-.5), [ox,oy] = outline(kind,a);
          const w = kind==="heart" ? .55*(1-rho*rho) : star ? .54*(1-rho) : 0;
          const x = lerp(ox,(star ? .24 : .43)*sin(a),w)*rho;
          let y = lerp(oy,-(star ? .24 : .36)*cos(a),w)*rho;
          if(kind==="heart") y-=.178*rho*(sqrt(ox*ox+(.63*(1-rho))**2)-abs(ox))*(1-smooth(abs(a)/1.4));
          const ridge = a + .036*sin(7*a+.5) + .061*sin(4*a+rho*2) + .065*sin(3*a)*rho;
          const fold = sin(48*ridge+2*sin(17*a))*.55 + .31*sin(76*ridge+.9) + .14*sin(112*ridge+.3);
          const seam = edge ? .0017+.0013*cos(edge*TAU) : 0;
          const texture = (smooth((rho-.62)/.36)*.006*fold + .0022*rho*rho*sin(17*a+rho*4)) *
            (1-.76*edge) * (.78+.22*sin(13*a));
          const height = sphere ? .5*cos(j/R*PI*.5) : puff*cos(theta)*(star ? 1-.105*rho*cos(a*4) : 1)
            + texture + seam + .002*sin(x*18+2*y)*sin(y*14);
          const z = (side ? -1 : 1) * (sphere ? height : max(.0004,height));
          points.push(x,y,z,0,0,0, sphere ? 0 : rho);
          if (j < R) {
            const l = side*face + j*A, b = l+i, c = l+(i+1)%A;
            indices.push(b,b+A,c,c,b+A,c+A);
          } else if (side) {
            const b = j*A+i, c = j*A+(i+1)%A;
            indices.push(b,b+face,c,c,b+face,c+face);
          }
        }
      }
    }
    // Local tangents preserve the pinched creases and different front/back normals.
    for (let side=0; side<2; side++) for (let j=0; j<=R; j++) for (let i=0; i<A; i++) {
      const k = (side*face+j*A+i)*7, next = k+(i===A-1 ? 1-A : 1)*7, prev = k+(i ? -1 : A-1)*7;
      const out = k+(j===R ? 0 : A*7), inside = k-(j ? A*7 : 0);
      const ax=points[out]-points[inside],ay=points[out+1]-points[inside+1],az=points[out+2]-points[inside+2];
      const bx=points[next]-points[prev],by=points[next+1]-points[prev+1],bz=points[next+2]-points[prev+2];
      const nx = ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
      const d=(side ? -1 : 1)/max(1e-10,hypot(nx,ny,nz));
      points[k+3]=nx*d; points[k+4]=ny*d; points[k+5]=j ? nz*d : (side ? -1 : 1);
    }
    return [points,indices];
  }

  // Swept round tubing for chain links, the knotted bow and the spring.
  function twist(kind) {
    const points=[], indices=[], A=kind==="bow" ? 280 : 140, B=24;
    function center(a) {
      if (kind==="bow") return [.46*sin(a),-.19*sin(2*a)-.15*sin(a)**2,.09*cos(a)];
      if (kind==="coil") return [.37*cos(5*a),.91*(a/TAU-.5),.30*sin(5*a)];
      return [.335*sin(a),-.49*cos(a),0];
    }
    const width = kind==="bow" ? .056 : kind==="coil" ? .029 : .052;
    for (let i=0;i<=A;i++) {
      const t=i/A*TAU,[x,y,z]=center(t),[px,py,pz]=center(t+.001);
      const h=hypot(px-x,py-y), d=hypot(h,pz-z), a=(px-x)/h, b=(py-y)/h, c=(pz-z)/d;
      for (let j=0;j<B;j++) {
        const u=j/B*TAU, nx=-b*cos(u)-a*c*sin(u), ny=a*cos(u)-b*c*sin(u), nz=h/d*sin(u);
        points.push(x+nx*width,y+ny*width,z+nz*width,nx,ny,nz,0);
        const p=i*B+j,q=i*B+(j+1)%B;
        if(i<A) indices.push(p,p+B,q,q,p+B,q+B);
      }
    }
    return [points,indices];
  }

  const vert = `
    attribute vec3 pos,normal;
    attribute float rim;
    uniform vec2 span;
    uniform vec4 at,turn,deform;
    varying vec3 N,P;
    varying float edge;
    vec2 rot(vec2 p,float a) { return mat2(cos(a),sin(a),-sin(a),cos(a))*p; }
    void main() {
      vec3 p=pos, n=normal;
      float air=deform.x, f=1.-air, r=deform.w, sx=deform.y, sy=deform.z;
      // Collapse from the upper lobes. Sliding folds catch the light as air escapes.
      float k=13.*p.x+7.*p.y+r;
      float l=24.*p.x-10.*p.y-r*.5;
      float bend=.5-p.y;
      p.z*=1.-.84*f;
      p.z+=f*bend*(.047*sin(k)+.016*sin(l));
      n.z/=1.-.84*f;
      n.xy-=n.z*f*bend*(vec2(.611,.329)*cos(k)+vec2(.384,-.16)*cos(l));
      p.y+=f*bend*(.33+.041*sin(k));
      p.x+=.12*f*bend*bend*sin(r);
      p.xy*=vec2(sx,sy);
      n.xy/=vec2(sx,sy);
      p.xz=rot(p.xz,turn.x);n.xz=rot(n.xz,turn.x);
      p.yz=rot(p.yz,turn.y);n.yz=rot(n.yz,turn.y);
      p.xy=rot(p.xy,turn.z);n.xy=rot(n.xy,turn.z);
      edge=rim; N=normalize(n); P=p;
      vec2 s=at.xy+p.xy*at.z*(1.+p.z*.14);
      gl_Position=vec4((s/span*2.-1.)*vec2(1.,-1.),clamp(-p.z*turn.w-at.w,-.99,.99),1.);
    }`;
  const frag = `
    precision highp float;
    uniform vec3 tint,shade,light;
    uniform vec2 phase;
    varying vec3 N,P;
    varying float edge;
    float strip(float s, float c, float w, float f){
      return 1.-smoothstep(w-f,w+f,abs(s-c));
    }
    void main() {
      vec3 view=normalize(vec3(-P.xy*.24,1.));
      vec3 n=normalize(N);
      vec3 d=reflect(-view,n);
      float x=d.x+.09*sin(phase.x*.82), y=-d.y+.04*sin(phase.x*.47)+.10*x;
      float z=d.z;
      // A ragged, cold horizon in the silver. Warm bounce from below.
      float wave=.021*sin(11.*x+7.*z)+.009*sin(25.*x-4.*y+phase.x);
      float h=y+wave;
      float sky=smoothstep(-.04,.52,h);
      float pool=smoothstep(.04,.77,-h);
      float floorLight=strip(h,-.37,.19,.16)*(.59+.34*x);
      float rim=pow(1.-clamp(dot(n,view),0.,1.),2.);
      float l=.025 + .92*sky + .14*pool + .40*floorLight;
      l+=.23*strip(h,-.18,.025,.02)*smoothstep(-.45,.2,x);
      l+=.22*strip(h,.22,.07,.07);
      l*=1.-.50*smoothstep(.25,.84,z)*strip(x,.28,.22,.08);
      vec3 col=mix(shade,tint,l);
      col+=.13*tint*(1.-sky)*(.5+.5*sin(h*14.+x*3.));
      col*=mix(vec3(1.09,.92,.82),vec3(.93,1.,1.05),sky);
      // Tall white cards, a dark flag, the broken strip along the bottom.
      float a=strip(x+.36*y,-.414,.22,.021)*strip(y,.53,.26,.033)*smoothstep(.05,.46,z);
      float b=strip(x-.22*y,.694,.052,.017)*strip(y,.20,.53,.047)*smoothstep(.04,.4,z);
      float c=strip(y+.31*x,-.63,.036,.027)*strip(x,-.4,.28,.13)*smoothstep(-.3,.28,z);
      float f=strip(x+.12*y,-.837,.029,.016)*strip(y,.05,.4,.073)*smoothstep(-.58,.08,z);
      float glare=pow(max(0.,dot(d,normalize(vec3(-.44,-.56,.68)))),18.);
      float sun=pow(max(0.,dot(d,normalize(vec3(-.44,-.56,.68)))),150.);
      col+=light*(a*(.21+.53*glare)+.90*b+.76*c+.68*f+.14*glare)+vec3(1.,.96,.89)*sun*.82;
      col+=light*(.72*rim+.37*strip(y,.88,.042,.026)*smoothstep(-.3,.65,x));
      col+=vec3(.92,.98,1.)*.41*strip(x-.16*y,.86,.021,.006)*strip(y,.05,.35,.03);
      float seam=smoothstep(.974,.984,edge);
      col=mix(col, mix(tint,shade,.24)+light*(.10+.17*sin(520.*edge)+.24*sin(142.*P.x+36.*P.y)),seam*.85);
      col+=light*.34*strip(edge,.991,.0019,.0015);
      col+=.016*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
      gl_FragColor=vec4(col*phase.y,1.);
    }`;

  let rig, failed=false;
  function studio() {
    if(rig || failed) return rig;
    const c=canvas(1,1);
    const gl=c.getContext("webgl",{alpha:true,antialias:true,premultipliedAlpha:true});
    if(!gl){failed=true;return;}
    const program=gl.createProgram();
    function compile(kind,source) {
      const s=gl.createShader(kind);
      gl.shaderSource(s,source); gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s); gl.deleteShader(s);
    }
    try {
      compile(gl.VERTEX_SHADER,vert); compile(gl.FRAGMENT_SHADER,frag);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    } catch(e) { console.warn("Borrowed Air",e); failed=true; return; }
    gl.useProgram(program); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const handles = new Map(), U={};
    for (const id of ["span","at","turn","deform","phase","tint","shade","light"]) U[id]=gl.getUniformLocation(program,id);
    const attrs=["pos","normal","rim"].map(k=>gl.getAttribLocation(program,k));
    for (const i of attrs) gl.enableVertexAttribArray(i);
    function mesh(kind,lite) {
      const key=kind+lite;
      if(handles.has(key)) return handles.get(key);
      const [data,idx]=["bow","coil","link"].includes(kind) ? twist(kind) : inflate(kind,lite);
      function send(target,values) {
        const buf=gl.createBuffer(); gl.bindBuffer(target,buf); gl.bufferData(target,values,gl.STATIC_DRAW); return buf;
      }
      const result=[send(gl.ARRAY_BUFFER,new Float32Array(data)),send(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx)),idx.length];
      handles.set(key,result); return result;
    }
    c.addEventListener("webglcontextlost",e=>{ e.preventDefault(); if(rig?.gl===gl) { failed=true; rig=null; } });
    c.addEventListener("webglcontextrestored",()=>{failed=false;});
    return rig = {c,gl,U,attrs,mesh};
  }
  function flat(g,o) {
    const {x,y,s,kind,dye,turn,yaw,pitch,sx,sy,air}=o;
    g.save();g.translate(x,y);g.rotate(turn);
    g.scale(s*sx*hypot(cos(yaw),.34*sin(yaw)),s*sy*hypot(cos(pitch),.4*sin(pitch))*(.67+.33*air));
    const [main,dark,white]=metal[dye].map(c=>"rgb("+c.map(v=>Math.round(v*255)).join(",")+")");
    const wash=g.createLinearGradient(-.2,-.4,.2,.4);
    [white,main,dark,main,dark,white].forEach((a,i)=>wash.addColorStop([0,.31,.54,.73,.96,1][i],a));
    g.beginPath();
    for(let i=0;i<=160;i++){
      const a=i/160*TAU;
      const p=kind==="link" ? [.335*sin(a),-.49*cos(a)] : kind==="bow" ? [.46*sin(a),-.19*sin(2*a)-.15*sin(a)**2] :
        kind==="coil" ? [.37*cos(a*5),.91*(a/TAU-.5)] : outline(kind,a-PI);
      g.lineTo(...p);
    }
    if(["bow","coil","link"].includes(kind)){g.lineWidth=.09;g.strokeStyle=wash;g.stroke();}
    else {g.fillStyle=wash;g.fill();g.lineWidth=.007;g.strokeStyle=main;g.stroke();}
    g.restore();
  }
  function expose(g,W,H,t,objects) {
    if(!objects.length) return;
    const r=studio();
    if(!r){for(const o of objects) flat(g,o);return;}
    const {gl,c,U,attrs,mesh}=r;
    const k=min(kit.screen?.dpr || 1,sqrt(4.2e6/(W*H)),4096/max(W,H));
    const w=max(1,Math.round(W*k)), h=max(1,Math.round(H*k));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h);}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(U.span,W,H);
    for(const o of objects) {
      const {x,y,s,kind,dye,turn,yaw,pitch,sx,sy,air,z,lit}=o;
      if(s<.5||x<-s||x>W+s||y<-s||y>H+s) continue;
      const [v,e,n]=mesh(kind,s<min(W,H)*.29||kind==="bead");
      gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);
      gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,28,0);
      gl.vertexAttribPointer(attrs[1],3,gl.FLOAT,false,28,12);
      gl.vertexAttribPointer(attrs[2],1,gl.FLOAT,false,28,24);
      const [hue,dark,spec]=metal[dye];
      gl.uniform3fv(U.tint,hue);gl.uniform3fv(U.shade,dark);gl.uniform3fv(U.light,spec);
      gl.uniform4f(U.at,x,y,s,z);
      gl.uniform4f(U.turn,yaw,pitch,turn,.42*s/min(W,H));
      gl.uniform4f(U.deform,air,sx,sy,t*1.25);
      gl.uniform2f(U.phase,t,lit);
      gl.drawElements(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0);
    }
    g.drawImage(c,0,0,W,H);
  }
  function item(kind,dye,x,y,s,turn=0,yaw=0,pitch=0,air=1,sx=1,sy=1,z=0,lit=1) {
    return {kind,dye,x,y,s,turn,yaw,pitch,air,sx,sy,z,lit};
  }


  // Light fields only. No floor line or scenery. Reuse a single static grain tile.
  let grain;
  function lightBox(g,W,H,t,k) {
    const [bright,mid,shadow] = [
      ["#fffaf0","#eae6d9","#b9c3be"],["#e1ebdf","#acc4c9","#7693a2"],
      ["#fff1c8","#f4cd9d","#ce8869"],["#c34f33","#99251c","#450c18"],
      ["#415f69","#182e39","#07121b"],["#303138","#15161c","#07080d"]
    ][k];
    const x=W*(.36+.08*sin(.63*t)),y=H*(.16+.1*cos(t*.46));
    const a=g.createRadialGradient(x,y,0,x,y,hypot(W,H)*.8);
    a.addColorStop(0,bright);a.addColorStop(.51,mid);a.addColorStop(1,shadow);
    g.fillStyle=a; g.fillRect(-W*.2,-H*.2,W*1.4,H*1.4);
    if(!grain) {
      const c=canvas(256,256), q=c.getContext("2d"), image=q.createImageData(256,256);
      for(let i=0;i<image.data.length;i+=4) {
        image.data[i]=image.data[i+1]=image.data[i+2]=noise(i)*255;
        image.data[i+3]=255;
      }
      q.putImageData(image,0,0);grain=q.createPattern(c,"repeat");
    }
    g.save();g.fillStyle=grain;g.globalCompositeOperation="overlay";g.globalAlpha=.086;
    g.fillRect(-W*.2,-H*.2,W*1.4,H*1.4);g.restore();
  }
  // Thread has two differently coloured sides. Each twist turns edge-on and
  // catches a sliver of light. Draw the same cubic twice to get its bright hem.
  function silk(g,m,t,colour,curve,width=.005,phase=0) {
    const [x,y,a,b,c,d,u,v]=curve, stops={
      red:["#550f15","#ba3828","#ffb290","#981e17"],
      ink:["#0c1a21","#365966","#def4ff","#5a7783"],
      silver:["#627986","#e4edf1","#ffffff","#92a1a1"],
      gold:["#734014","#dca65a","#fff6c1","#b57533"]
    }[colour];
    const len=hypot(a-x,b-y)+hypot(c-a,d-b)+hypot(u-c,v-d), N=min(150,max(32,Math.ceil(len/m*60)));
    const path=[], edge=[];
    for(let i=0;i<=N;i++) {
      const f=i/N,h=1-f;
      const X=h*h*h*x+3*h*h*f*a+3*h*f*f*c+f*f*f*u, Y=h*h*h*y+3*h*h*f*b+3*h*f*f*d+f*f*f*v;
      const dx=h*h*(a-x)+2*h*f*(c-a)+f*f*(u-c),dy=h*h*(b-y)+2*h*f*(d-b)+f*f*(v-d);
      const turn=f*len/m*6+t*1.3+phase, w=m*width*(.12+.88*abs(sin(turn)))/max(.001,hypot(dx,dy));
      path.push([X+dy*w,Y-dx*w]);edge.push([X-dy*w,Y+dx*w]);
    }
    const l=g.createLinearGradient(x,y,u,v);
    for(let i=0;i<17;i++) l.addColorStop(i/16,stops[floor(i+phase)%4]);
    g.beginPath();for(const p of path)g.lineTo(...p);for(let i=N;i>=0;i--)g.lineTo(...edge[i]);g.closePath();
    g.fillStyle=l;g.fill();g.lineWidth=max(.48,m*width*.16);g.strokeStyle=stops[1];g.stroke();
  }
  // Project the pinched tip through the same turns as the mesh. Otherwise
  // its string comes loose exactly when the balloon tips over.
  function tip(o) {
    const y=.454*o.sy, z=y*sin(o.pitch);
    const d=y*cos(o.pitch)*o.s*(1+.14*z);
    return [o.x-d*sin(o.turn),o.y+d*cos(o.turn)];
  }
  function tail(g,m,t,o,colour,length=1,side=1) {
    const [x,y]=tip(o);
    const l=o.s*length, k=side*l*(.16+.034*sin(t*2)), a=x+k*.31, b=y+l*.5;
    silk(g,m,t,colour,[x,y,x-k*.64,y+l*.33,x+1.6*k,y+l*.29,a,b],.006);
    silk(g,m,t,colour,[a,b,a-1.52*k,b+l*.24,a-k*.19,b-l*.21,x+k+.12*l*sin(t),y+l],.006,2);
    g.save();g.translate(x,y);g.rotate(o.turn);g.scale(o.s,o.s);
    g.beginPath();g.moveTo(-.019,-.027);g.lineTo(.018,-.024);g.lineTo(.012,.009);g.lineTo(.032,.036);g.lineTo(-.031,.034);g.lineTo(-.014,.012);g.closePath();
    const band=g.createLinearGradient(-.03,0,.03,0);
    const colors=metal[o.dye];
    [1,0,2,0,1].forEach((q,i)=>band.addColorStop(i*.25,"rgb("+colors[q].map(n=>n*255).join(",")+")"));
    g.fillStyle=band;g.fill();g.restore();
    return [x+k+.12*l*sin(t),y+l];
  }
  function wink(g,x,y,r) {
    if(r<.5)return;
    g.save();g.translate(x,y);g.rotate(.26);
    const h=g.createRadialGradient(0,0,0,0,0,r);
    h.addColorStop(0,"#fffdf9");h.addColorStop(.19,"#ffe7c672");h.addColorStop(1,"#fffada00");
    g.fillStyle=h;g.fillRect(-r,-r,r*2,r*2);
    g.beginPath();g.moveTo(0,-r);
    for(let i=0;i<4;i++){g.quadraticCurveTo(0,0,r,0);g.rotate(PI/2);}
    g.fillStyle=milk;g.fill();g.restore();
  }
  function shadow(g,x,y,w,k=1) {
    g.save();g.translate(x,y);g.scale(w,w*.115);
    const r=g.createRadialGradient(0,0,0,0,0,.5);
    r.addColorStop(0,"#100a0c");r.addColorStop(.52,"#100a0c65");r.addColorStop(1,"#100a0c00");
    g.globalAlpha*=clamp(.46*k);g.fillStyle=r;g.fillRect(-.5,-.5,1,1);g.restore();
  }


  // Type stays live. Inflate the actual character mask, including corrections,
  // rather than substituting a small alphabet of prefabricated word meshes.
  const glyphs = new Map(), em = 240;
  let ruler;
  const say = kit.says || (w=>w.sung ?? w.text);
  const split = typeof Intl!=="undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined,{granularity:"grapheme"}) : null;
  const letters = s=>split ? Array.from(split.segment(s),q=>q.segment) : Array.from(s);
  function balloon(s,font,dye) {
    const key=font+"/"+dye+"/"+s;
    const loaded=document.fonts?.check(font,s) ?? true;
    if(loaded&&glyphs.has(key)) return glyphs.get(key);
    const q=ruler, margin=12;
    q.font=font;
    const a=q.measureText(s), x=Math.ceil(a.actualBoundingBoxLeft)+margin,y=Math.ceil(a.actualBoundingBoxAscent)+margin;
    const c=canvas(x+a.actualBoundingBoxRight+margin,y+a.actualBoundingBoxDescent+margin);
    const g=c.getContext("2d",{willReadFrequently:true}), W=c.width,H=c.height;
    g.font=font;g.fillText(s,x,y);
    const image=g.getImageData(0,0,W,H), p=image.data;
    const z=new Float32Array(W*H), r=sqrt(2);
    // Two-pass distance to the outline, followed by a softened shoulder.
    for(let i=0;i<z.length;i++) z[i]=p[4*i+3]===255?1e3:p[4*i+3]/255;
    for(let j=1;j<H-1;j++)for(let i=j*W+1;i<(j+1)*W-1;i++)
      z[i]=min(z[i],z[i-1]+1,z[i-W]+1,z[i-W-1]+r,z[i-W+1]+r);
    for(let j=H-2;j>0;j--)for(let i=(j+1)*W-2;i>j*W;i--)
      z[i]=min(z[i],z[i+1]+1,z[i+W]+1,z[i+W-1]+r,z[i+W+1]+r);
    const buf=new Float32Array(z.length);
    for(let i=0;i<z.length;i++) z[i]=sqrt(z[i]*16);
    for(let k=0;k<4;k++){
      for(let i=2;i<z.length-2;i++) buf[i]=(z[i-2]+2*z[i-1]+3*z[i]+2*z[i+1]+z[i+2])/9;
      for(let i=2*W;i<z.length-2*W;i++) z[i]=(buf[i-2*W]+2*buf[i-W]+3*buf[i]+2*buf[i+W]+buf[i+2*W])/9;
    }
    const [main,dark,white]=metal[dye];
    for(let i=W+1;i<z.length-W-1;i++) {
      if(!p[i*4+3])continue;
      const X=i%W,Y=floor(i/W);
      const u=(z[i-1]-z[i+1])*.81+.12*X/W-.085+.036*sin(.15*Y+.29*X);
      const v=(z[i-W]-z[i+W])*.81+.28*Y/H-.18+.049*sin(.175*X+.09*Y);
      const a=2/(1+u*u+v*v), h=-v*a+.2*u*a;
      const lum=.085+.90*smooth((h+.03)*1.6)+.19*smooth(-h*1.8)+.24*exp(-((h+.42)**2)*13);
      const sun=exp(-((u+.32)**2*4+(v+.48)**2*8));
      const shine=pow(sun,5)+.22*sun+.72*exp(-((u-.59)**2*265+v*v*2))+.4*exp(-((h+.91)**2)*175);
      const edge=clamp(1-z[i]/7)*.56;
      for(let n=0;n<3;n++)p[i*4+n]=255*(lerp(dark[n],main[n],lum)+white[n]*(shine+edge)+.24*pow(sun,10));
    }
    g.putImageData(image,0,0);
    const result={c,x,y};
    if(glyphs.size>=48)glyphs.delete(glyphs.keys().next().value);
    if(loaded)glyphs.set(key,result);return result;
  }

  // Every row is measured from the ink bounds, including serif overhangs.
  function setLine(words,face,foil) {
    const q=ruler||(ruler=canvas(1,1).getContext("2d"));
    const font=em+'px "'+face+'", "Segoe UI", sans-serif';
    q.font=font; q.textAlign="left"; q.textBaseline="alphabetic";
    const bits=[];
    let pen=0,left=Infinity,right=-Infinity,up=0,down=0;
    for(const word of words){
      const str=say(word), run=letters(str);
      const join=/[\u0590-\u109f\u1780-\u17ff\u200d]/.test(str);
      const chars=join ? [str] : run;
      let part="";
      chars.forEach((s,i)=>{
        const m=q.measureText(s);
        // Keep the side bearings of cursive pairs intact.
        const x=pen+q.measureText(part+s).width-m.width+(foil ? i*em*.012 : 0);
        const lag=kit.lag && (word.run||word.over) ? kit.lag(word,i) : 0;
        const t=word.start+min(max(0,(word.end ?? word.start)-word.start-.012),lag);
        bits.push({s,x,w:m.width,t,word,mask:foil&&!join ? balloon(s,font,foil) : null});
        left=min(left,x-m.actualBoundingBoxLeft);right=max(right,x+m.actualBoundingBoxRight);
        up=max(up,m.actualBoundingBoxAscent);down=max(down,m.actualBoundingBoxDescent);
        part+=s;
      });
      pen+=q.measureText(str).width+(foil ? chars.length*em*.012 : 0)+(word.space!==false ? q.measureText(" ").width : 0);
    }
    return {font,bits,left,up,w:max(1,right-left),h:max(1,up+down)};
  }

  function pack(words,box,face,colour,opts={}) {
    if(!words.length)return [];
    const {foil,tilt=0,slant=0,rows=3,mode="float",stroke=0}=opts;
    const [X,Y,W,H]=box, groups=[];
    const total=words.reduce((a,w)=>a+say(w).length+1,0);
    for(let n=1;n<=min(rows,words.length);n++){
      let i=0,used=0;
      const lines=[];
      for(let j=0;j<n;j++){
        const start=i;
        do { used+=say(words[i]).length+1; i++; }
        while(i<words.length-(n-j-1) && (j===n-1||used+(say(words[i]).length+1)/2<total*(j+1)/n));
        lines.push(setLine(words.slice(start,i),face,foil));
      }
      const gap=.075*em, h=lines.reduce((s,l)=>s+l.h,0)+gap*(n-1);
      const ks=lines.map(l=>min(W/(l.w+abs(slant)*l.h), H/h*1.14));
      const bh=lines.reduce((s,l,i)=>s+l.h*ks[i],0)+gap*min(...ks)*(n-1);
      const fit=min(1,H/bh);
      const score=lines.reduce((s,l,i)=>s+l.w*l.h*(ks[i]*fit)**2,0)/(1+(n-1)*.12);
      let y=Y-bh*fit/2;
      const set=lines.map((l,i)=>{
        const k=ks[i]*fit;
        const cy=y+l.h*k/2;
        y+=l.h*k+gap*min(...ks)*fit;
        return {...l,x:X,y:cy,k,colour,tilt,slant,mode,stroke,face,foil};
      });
      groups.push({score,set});
    }
    return groups.sort((a,b)=>b.score-a.score)[0].set;
  }
  function wordsOn(g,lines,t,age,strike,m) {
    for(const l of lines) {
      g.save();g.translate(l.x,l.y);
      const drift=sin(1.43*t+l.y/m)*.008;
      g.rotate(l.tilt+drift);
      if(l.mode==="shove")g.translate(strike*m*.027,0);
      if(l.mode==="climb")g.translate(0,-m*.063*smooth(age*.61));
      g.scale(l.k,l.k);g.transform(1,0,l.slant,1,0,0);
      g.font=l.font;g.textAlign="left";g.textBaseline="alphabetic";
      g.fillStyle=l.colour;g.lineJoin="round";g.strokeStyle=l.colour;g.lineWidth=l.stroke;
      for(let i=0;i<l.bits.length;i++) {
        const b=l.bits[i], dt=t-b.t;
        if(dt<0)continue;
        const s=clamp(dt/.26),rise=ease(s),sign=i%2 ? 1 : -1;
        const x=b.x-l.left-l.w*.5, y=l.up-l.h*.5;
        const p=pulse(dt),a=l.mode==="sink"?1-smooth(dt*.7):0;
        const move=l.mode==="script" ? 0 : sin(t*2.35-i*.54)*(b.mask ? .038:.018);
        const lift=l.mode==="bounce" ? -p*.14 : l.mode==="sink" ? .076-.17*a : move;
        g.save();
        g.globalAlpha*=clamp(dt/.072);
        const dx=l.mode==="trail" ? 60*(1-rise)*sign : 0;
        const dy=em*(lift+(1-rise)*(l.mode==="sink"?-.12:.12));
        g.translate(x+b.w/2+dx,dy);
        const scale=b.mask ? .74+.26*rise+.16*p : .955+.045*rise;
        if(l.mode==="shove")g.scale(1+.049*strike,1-.091*strike);
        g.rotate((b.mask ? .07 : .032)*p*sign+(l.mode==="trail" ? .055*sin(i+t*2.7):0));
        g.scale(scale,scale*(1+.045*p));
        if(b.mask)g.drawImage(b.mask.c,-b.w/2-b.mask.x,y-b.mask.y);
        else {
          if(l.stroke)g.strokeText(b.s,-b.w/2,y);
          g.fillText(b.s,-b.w/2,y);
        }
        g.restore();
      }
      g.restore();
    }
  }

  // One factory for both the app and the study. Positions below are fractions
  // of the current frame. The portrait cut re-blocks the action above the type.
  const order=["alone","rise","ask","low","hop","down","lover","shine","lose","another","others","wrong","help","stubborn","ramble","dusk"];
  function scene(key) {
    return ({W,H},words,{shot,title,until})=>{
      const m=min(W,H), tall=H>W*1.09, from=shot.from, n=shot.n||0;
      const duration=max(.1,(until ?? shot.until ?? from+4)-from);
      const hasTitle=!words.length&&(key==="rise"||key==="others");
      const set=hasTitle ? (title||"No Other Heart").split(/\s+/).map((text,i)=>({text,start:from+.14+i*.34,end:from+.45+i*.34,space:true})) : words;
      const last=set.at(-1)?.start ?? from, first=set[0]?.start ?? from;
      const line=[], flip=Boolean(n%2), side=flip ? -1 : 1;
      const colour=[0,0,flip?1:0,4,1,1,flip?3:2,5,0,flip?4:0,[1,3,5][n%3],3,1,0,2,5][order.indexOf(key)];
      const black=colour>=RED ? milk : coal, red=colour>=RED ? "#f8d6a2" : rust;
      const box=(x,y,w,h)=>[x*W,y*H,w*W,h*H];
      const put=(w,b,f,c,o)=>line.push(...pack(w,b,f,c,o));
      const splitAt=(lead,main,style,part=set.length-1)=>{
        const start=part>0?set.slice(0,part):[], end=set.slice(max(0,part));
        put(start,lead,"grace",style.small||black,{rows:start.length>5?2:1,tilt:-.034,mode:"script"});
        put(end,main,style.face||"instrument",style.colour||black,style);
      };
      const sideBox=(left=false)=>tall ? box(.5,.744,.84,.34) : box(left ? .719:.281,.5,.422,.68);
      const soloX=tall?W*.5:W*(flip ? .267:.733), soloY=tall?H*.293:H*.465;
      const size=m*(tall ? .746:min(.70,.40*W/H));
      const lift=set.find(w=>/^(?:help|lift|light)/i.test(w.text))?.start ?? last;
      const heartIndex=set.findIndex(w=>/^heart/i.test(w.text)), mainIndex=heartIndex<0 ? set.length-1 : heartIndex;
      const hit=set[mainIndex]?.start ?? first;
      const paired=set.find(w=>/^another/i.test(w.text))?.start ?? last;

      // Choose a treatment, then measure once; animation never changes line breaks.
      switch(key) {
        case "rise":
          splitAt(box(tall ? .41:.452,tall ? .385:.257,tall ? .59:.65,tall ? .111:.146),box(.477,tall ? .589:.584,.807,tall ? .30:.405),
            {face:"instrument",colour:rust,slant:-.16,rows:1,tilt:-.047,mode:"script"},mainIndex);break;
        case "ask": {
          const X=tall ? .5:flip ? .719:.281;
          splitAt(box(X,tall ? .639:.34,tall ? .71:.38,tall ? .10:.112),box(X,tall ? .777:.569,tall ? .84:.434,tall ? .215:.325),
            {face:flip?"grace":"instrument",colour:flip?coal:sea,slant:flip?0:-.12,rows:1,tilt:flip?-.06:0});break;
        }
        case "low":
          put(set,sideBox(flip),"instrument",milk,{slant:-.11,mode:"sink",rows:tall?3:4});break;
        case "hop":
          put(set,sideBox(!flip),"grace",coal,{mode:"bounce",rows:3,tilt:-.078});break;
        case "down":
          put(set,box(.5,tall ? .735:.716,tall ? .82:.855,tall ? .328:.284),"any125",coal,
            {mode:"sink",rows:tall?3:2,slant:-.072});break;
        case "lover":
          if(!flip) splitAt(box(.5,tall ? .594:.584,.60,.09),box(.5,tall ? .751:.785,.74,.238),
            {face:"pinyon",colour:"#771915",rows:1,mode:"script",stroke:1.75,tilt:-.07});
          else put(set,box(.5,.542,.72,tall ? .317:.39),"instrument",milk,{mode:"climb",slant:-.15,rows:2});break;
        case "shine":
          splitAt(box(.48,tall ? .388:.298,.57,.13),box(.485,.56,.643,tall ? .242:.315),
            {face:flip?"instrument":"pinyon",colour:milk,slant:flip?-.12:0,tilt:-.043,rows:1,mode:"script",stroke:flip?0:1.9});break;
        case "lose":
          put(set,sideBox(!flip),"instrument",rust,{mode:"climb",rows:2,slant:-.16});break;
        case "another":
          put(set,box(.5,tall ? .776:.808,.864,tall ? .267:.22),"instrument",black,{rows:tall?3:2,slant:-.12,mode:"script"});break;
        case "others": {
          const i=max(0,mainIndex);
          put(set.slice(0,i),box(.5,tall ? .355:.236,.62,.129),"grace",black,{rows:1,tilt:-.04,mode:"script"});
          put(set.slice(i,i+1),box(.495,tall ? .503:.512,.83,tall ? .247:.32),"bagel",black,{foil:["claret","pearl","tide"][n%3],tilt:-.05,rows:1});
          put(set.slice(i+1),box(.52,tall ? .684:.793,.72,.135),"instrument",black,{rows:1,slant:-.13});break;
        }
        case "wrong":
          put(set,sideBox(flip),"instrument",milk,{mode:"shove",slant:.102,rows:2,tilt:.057});break;
        case "help":
          put(set,sideBox(!flip),"grace",coal,{mode:"climb",rows:3,tilt:-.041});break;
        case "stubborn":
          put(set,sideBox(flip),"bagel",rust,{rows:3,mode:"shove",tilt:-.07});break;
        case "ramble":
          put(set,box(.5,.516,tall ? .719:.754,tall ? .33:.329),"grace","#52221b",{mode:"trail",rows:tall?3:1});break;
      }
      const impulse=t=>set.reduce((p,w)=>p+pulse(t-w.start),0);
      function art(g,t) {
        const age=max(0,t-from), progress=clamp(age/duration), kick=impulse(t);
        const bob=.025*m*sin(1.86*t+.62), sway=sin(1.16*t+.57), turn=.12*sway, yaw=.36*sin(1.38*t-.12);
        const objects=[], add=(...args)=>{const o=item(...args);objects.push(o);return o;};
        const heart=(dye,x,y,s,r,a,air=1,depth=0)=>add("heart",dye,x,y,s,r,a,.092*cos(1.68*t),air,1+.054*kick,1-.056*kick,depth);
        const flares=[], flash=(x,y,s)=>flares.push([x,y,s]);
        const across=tall?W*.5:W-soloX;
        g.save();
        lightBox(g,W,H,t,colour);
        switch(key) {
          case "alone": {
            const breath=([0,.27,.54].reduce((a,b)=>a+smooth((progress-b)/.182),0))/3;
            const s=m*(.48+.241*breath+.012*sin(3.2*t)), y=H*(.565-.134*breath)+bob;
            const o=heart("claret",W*.5+.045*m*sway,y,s,turn-.12,.41*cos(1.06*t),.28+.72*breath);
            tail(g,m,t,o,"red",1.14);
            shadow(g,W*.5,H*.91,s*(1.16-.48*breath),.8-.53*breath);break;
          }
          case "rise": {
            const x=W*(tall ? .73:.815)+.022*m*sway, y=H*(tall ? .20:.232)+bob*.72;
            const o=heart("claret",x,y,m*(tall ? .39:.30),.31+turn,yaw+.14);
            silk(g,m,t,"red",[...tip(o),W*(tall?1.05:.86),H*.456,W*(tall?1.07:1.04),H*.773,W*.689,H*.849],.0042);
            silk(g,m,t,"red",[W*.689,H*.849,W*.305,H*(.94+.017*sway),W*.12,H*.742,-W*.04,H*.939],.0042);break;
          }
          case "ask": {
            const a=smooth((t-last+.04)/.89)-.77*smooth((t-last-.74)/1.07);
            const o=heart("tide",soloX,soloY+bob,size*(1+.037*kick),.164*side+turn,yaw+.93*a*side);
            tail(g,m,t,o,"ink",tall ? .194:1.19,-side);break;
          }
          case "low": {
            const fall=smooth((t-first)/max(.6,last-first+.27)), y=soloY+(.2*fall-.1)*m+bob*.38;
            const s=size*.824;
            add("drop","tide",soloX,y,s,.095*sway,yaw,.12,.98,.98-.08*kick,1+.12*kick);
            for(let i=0;i<5;i++){
              const u=fraction(t*.38+i*.213);
              const x=soloX+side*s*(i%2?-.49:.5)*(.89+noise(i)*.27);
              add("drop",i%2?"steel":"tide",x,soloY+s*(u*1.5-.75),s*(.074+.128*noise(i+9))*sin(PI*u),turn,yaw);
            }
            shadow(g,soloX,soloY+.562*size,.51*s,.65*fall);break;
          }
          case "hop": {
            const x=across, y=soloY+bob*.38, d=size*1.014;
            const spine=[x,y,x+.22*d,y+.59*d,x-.308*d,H*.813,x+.05*d,H*1.09];
            if(!tall)silk(g,m,t,"ink",spine,.012);
            for(let i=0;i<9;i++){
              const a=i/9*TAU+.24*sin(t*.99)+.19*age,pluck=i===0 ? undefined : set[i-1]?.start;
              const u=pluck==null ? 0 : clamp((t-pluck)/1.37), drift=.56*d*u*u;
              const off=d*(.304+.018*kick+.033*u+.12*sin(PI*u));
              add("petal",i===0?"claret":"pearl",x+sin(a)*off+drift*.29,y-cos(a)*off+drift,d*.453*(1-smooth((u-.69)/.31)),a+u*3,.22*sin(a)+u*4,-.17+.29*cos(t+i),1,.94,1,-.03);
            }
            add("bead","honey",x,y,.323*d*(1+.075*kick),turn,yaw,0,1,1,1,.088);break;
          }
          case "down": {
            // The line gains weight as each word lands. Alternate the link planes.
            const load=set.reduce((v,w)=>v+smooth((t-w.start)/.48),0)/max(1,set.length);
            const x=W*.5+.042*m*sway,y=H*(tall ? .179:.141)+m*(.055*load+.014*kick);
            const s=m*(tall ? .57:.387),w=m*(tall ? .174:.139),step=w*.805;
            const sag=m*(.32+.061*load), span=W*.53;
            // Space centres by distance along the curve, including its steep ends.
            for(const sign of [-1,1]){
              let r=0;
              for(let j=0;r<W*.64&&j<64;j++){
                const u=r/span, slope=-2*sag*u/span;
                if(j||sign===1)add("link",j===0?"honey":"steel",x+sign*r,y-sag*u*u,w,PI*.5+sign*Math.atan(slope),
                  j%2===0?1.06+.20*sin(2*t+j*.27):.16+.21*cos(1.7*t+j),0,1,1,1,-.114);
                r+=step/hypot(1,slope-sag*step/(span*span*hypot(1,slope)));
              }
            }
            add("link","honey",x,y+s*.12,w,.041*sway,.39,0,1,.97,1.26,-.033);
            heart("tide",x,y+s*.459,s,turn*.7,yaw,.96-.18*load);
            break;
          }
          case "lover": {
            if(flip) {
              const d=m*(1.38+smooth(age*.74)*.32+.076*kick);
              heart("claret",.5*W,.613*H+bob,d,-.07+turn*.35,yaw*.51).lit=.86;
              break;
            }
            const x=W*.5,y=H*(tall? .334:.311)+bob*.32, s=min(.791*W,.784*m)*(1+kick*.063);
            const a=.096*sway-.062, roll=.23*sin(t*1.5)+.34*(1-ease(age/.79));
            for(const d of [-1,1]) {
              const sx=x+d*s*.34, sy=y+s*(.252+d*.031);
              silk(g,m,t,"red",[x,y,x+d*s*.18,y+s*.004,x+d*.058*s,y+s*.267,sx,sy],.021,d+1);
            }
            add("bow","claret",x,y,s,a,roll,.09);
            add("bead","claret",x,y,s*.155,a,0,0,1,.97,1.14,.097);
            break;
          }

          case "shine": {
            // Centre stays dark. Star balloons move inward at different depths.
            const stars=[[.08,.32,.50],[.198,.817,.22],[.79,.154,.218],[.952,.62,.483],[.64,.946,.127],[.296,.076,.105]];
            stars.forEach(([a,b,r],i)=>{
              const x=W*(tall ? [.12,.16,.68,.879,.393,.806][i] : a);
              const y=H*(tall ? [.172,.78,.109,.822,.055,.696][i] : b)+bob*cos(i);
              const s=m*r*(.84+.17*ease(age*2)+.066*kick);
              add("star",["honey","pearl","tide","steel"][(i+n)%4],x,y,s,t*(i%2 ? .45:-.36)+i,.45*sin(t+i),.19);
              flash(x-.079*s,y-.12*s,.314*s*max(0,cos(t*3+i*1.65))**8);
            });
            break;
          }
          case "lose": {
            const u=clamp((t-last)/max(.9,duration-(last-from))), v=u*u;
            const x=across+.08*m*sin(3*t)*u,y=soloY+bob-H*v*.98;
            const o=heart("claret",x,y,size*.76,.16+turn-v*1.6,yaw+v*3.3);
            const [endX,endY]=tail(g,m,t+u,o,"red",.38,-1);
            const slack=smooth(u*2);
            const tx=lerp(endX,across+side*m*.69,slack), ty=lerp(endY,soloY+size*.61+.51*m,slack);
            silk(g,m,t,"red",[tx,ty,tx+side*.074*m,ty+.061*m,
              across+side*m*(tall?1.19:.35),H*(tall ? .41:.623),across+side*m*(tall ? .92:.27),H*1.18],.005);
            break;
          }
          case "another": {
            // Follow blue's string out to the right. Gold was there all along.
            const u=smooth((t-paired+.49)/.94), pull=pulse(t-paired-.29);
            const s=m*(tall ? .433:.415), mid=W*(.55-.05*u), y=H*(tall ? .31:.29)+bob*.55;
            const bx=mid-.43*s*u-.052*s*pull, gx=lerp(W*1.34,mid+.43*s,u)-.107*s*pull;
            const linkY=y+s*.771;
            const redX=lerp(W*.167,-s*.44,smooth((t-paired+.02)/1.57));
            const alone=heart("claret",redX,y+.23*s+bob,s*.446,-.21+turn,yaw,.81-.58*u);
            tail(g,m,t,alone,"red",.75);
            const a=heart("tide",bx,y,s,.08+turn+.126*u,.37*u+yaw*.56,1,.04);
            const b=heart("honey",gx,y+.042*m*cos(t*2),s,-.21+turn,-.27-3*(1-u),1,-.04);
            const cx=lerp(1.05*W,mid,u);
            for(const [o,k,c] of [[a,1,"ink"],[b,-1,"gold"]]) {
              const [x,h]=tip(o);
              silk(g,m,t,c,[x,h,x-k*.12*s,h+.31*s,cx-k*.26*s,linkY+.053*s,cx,linkY],.006);
            }
            add("bow","claret",cx,linkY,s*.29*u,-.15+turn,yaw);break;
          }
          case "others": {
            const kind=n%3;
            const count=tall?12:16;
            for(let i=0;i<count;i++){
              const a=TAU*i/count+.086*sin(t*.71)+.03*cos(i*67)+kind*.28;
              const v=max(0,t-hit-.043*(i%7)),drift=v*v*.54,scale=1-smooth((v-1.11)/.66);
              // Push the perimeter outward. Nothing crosses the line as it disperses.
              const dx=cos(a),dy=sin(a), radius=.508/max(abs(dx),abs(dy));
              const offset=kind===1 ? .10*sin(a*2.7+age) : 0;
              const x=W*(.5+(radius+drift+(tall ? .049:.01))*dx+.017*sin(i+t)+offset*abs(dy));
              const fan=kind===1 ? .14*max(0,sin(age*2)) : 0;
              const y=H*(.50+(radius+drift+.013)*dy+.013*sin(i*7+t)-fan*abs(dx));
              const size=m*(.177+.137*noise(i+2))*scale;
              const dye=["steel","pearl",kind===1?"honey":"tide","steel"][i%4];
              heart(dye,x,y,size,turn+.42*sin(i)+v*(i%2?1:-1),yaw+i*.51+v*2.7,kind===2?1-.94*smooth(v):1,-.02*i);
            }
            if(t>=hit)flash(W*.73,H*.37,m*.173*max(0,sin((t-hit)*3.1))**9);
            break;
          }
          case "wrong": {
            const u=smooth((t-last+.132)/.915),z=PI*u+.26*pulse(t-last-.56);
            const o=heart("pearl",soloX,soloY+bob,size*.89,turn+z,yaw+sin(PI*u)*.8);
            const [dx,dy]=tip(o);
            silk(g,m,t,"silver",[dx,dy,dx-o.s*.43*sin(o.turn),dy+o.s*.43*cos(o.turn),
              o.x+side*m*.49,o.y+.41*m*cos(o.turn),o.x+.25*m*sin(t),o.y+m*(tall ? .50:.728)*cos(o.turn)],.005);
            break;
          }
          case "help": {
            const s=size*.585, y=soloY+bob-(tall ? .098:.084)*m*smooth((t-lift+.25)/1.09);
            const x=across+s*.061*sin(t*3);
            const u=smooth((age+.11)/.93),sep=(.849-.32*u)*s;
            const a=heart("tide",x+s*.22,y-sep*.53,s*.91,.22+turn,yaw,.44+.56*u,-.026);
            const b=heart("claret",x-s*.18,y+sep*.53,s,-.29+turn,-yaw,1,.038);
            silk(g,m,t,"red",[a.x,a.y+s*.35,a.x+s*.55,a.y+s*.96,b.x-s*.47,b.y+s*.828,b.x+s*.06,b.y+s*.29],.005);
            break;
          }
          case "stubborn": {
            const h=m*(tall ? .391:.522)*(1-.257*kick),d=size*.563,base=H*(tall ? .501:.843);
            const x=soloX+.026*m*sin(t*2), y=base-h*.93;
            shadow(g,x,base,.67*m,.53);
            add("coil","steel",x,base-h*.482,m*.46,0,.19*sway,.06,1,1,h/(m*.46));
            heart("claret",x,y,d,turn+.22*kick,yaw,.98,.088);break;
          }
          case "ramble": {
            const u=smooth(progress),a=u*TAU*1.05-PI*.45;
            const x=W*(.5+.451*cos(a)), y=H*(.5+.355*sin(a));
            const s=m*(.212-.104*u);
            silk(g,m,t,"red",[x,y,x+W*.46*sin(a),y-H*.36*cos(a),W*(.5+.463*cos(a-1.62)+.389*sin(a-1.62)),H*(.5+.379*sin(a-1.62)-.30*cos(a-1.62)),W*(.5+.458*cos(a-2.57)),H*(.5+.361*sin(a-2.57))],.006);
            heart("claret",x,y,s,a+.41,.52*sin(5*t),.96-.70*u);break;
          }
          case "dusk": {
            const u=smooth(progress*1.61), y=H*(.232-.676*u)+bob, s=m*(tall ? .347:.271);
            const x=W*(.5+.043*sway);
            for(const d of [-1,1]) {
              const X=x+d*s*.418;
              const tie=heart(d<0?"tide":"honey",X,y+.04*s*d,s,turn-.21*d,yaw*.65,1,d*.03);
              silk(g,m,t,d<0?"ink":"gold",[...tip(tie),X+d*s*.027,y+s*.657,x-d*s*.19,y+s*.75,x,y+s*.764],.004);
            }
            const f=smooth((progress-.069)/.72), size=m*(.45-.078*f), Y=lerp(H*.59,H*.827-.073*m,f);
            shadow(g,W*.5,H*.82,size*1.53,.81);
            const o=heart("claret",W*.5,Y+bob*(1-f),size,turn*(1-f)+f*.32,yaw*(1-f)*.67-.08*f,1-.988*f);
            o.pitch=.16+f*.874;o.lit=1-.20*f;
            const [tx,ty]=tip(o);
            silk(g,m,t,"red",[tx,ty,o.x+.48*size,H*.91,o.x+.64*size,H*.784,o.x+size*1.021,H*.827],.004);
            break;
          }
        }
        expose(g,W,H,t,objects);
        for(const [x,y,r] of flares)wink(g,x,y,r);
        if(key==="dusk"){
          g.globalAlpha=smooth((progress-.886)/.114);g.fillStyle="#090d11";g.fillRect(0,0,W,H);
        }
        g.restore();
      }
      function lyrics(g,t) { wordsOn(g,line,t,max(0,t-from),impulse(t),m); }
      const draw=(g,t)=>{art(g,t);lyrics(g,t);};
      return Object.assign(draw,{art,lyrics});
    };
  }


  /* ---------- The film ---------- */

  function script({ lines, duration }) {
    const shots = [], add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; s.wipe = "cut"; s.thing = s.words.map((w) => w.text).join(" "); shots.push(s); }; // `thing`: get each of these ready beforehand
    const count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), LABEL = "No Other Heart";
    const wait = (from, until) => { const parts = [["alone", SUN], ["rise", CREAM], ["others", BLUE]], n = Math.max(1, Math.round((until - from) / 6.6)); for (let k = 0; k < n; k++) { const [scene, way] = parts[nth("wait") % 3]; add({ from: from + ((until - from) * k) / n, until: from + ((until - from) * (k + 1)) / n, scene, way, words: [], label: LABEL, n: 0 }); } };
    // Whole lines again, however they arrived.
    const whole = []; lines.forEach((l, i) => { const prev = whole[whole.length - 1], key = l.line ?? i; if (!l.words.length) return; const words = l.words.map((w) => ({ ...w, act: undefined })); if (prev && prev.key === key) { prev.words[prev.words.length - 1].space = true; prev.words.push(...words); prev.end = l.end; } else whole.push({ key, words, end: l.end, label: l.label, chorus: l.chorus }); });
    const PLOT = [[/belongs? to/, "another", [BLUE, CREAM, NIGHT]], [/no other heart/, "others", [SUN, RED, NIGHT]], [/wrong/, "wrong", [BLUE], /^to$/i, "help"], [/stubborn/, "stubborn", [CREAM], /^rambl/i, "ramble"], [/sparkle/, "shine", [NIGHT], /^right$/i, "shine"], [/lover boy/, "lover", [SUN, BLUE], /^lover$/i, "lover"], [/lose/, "lose", [BLUE, CREAM]], [/\blow\b/, "low", [BLUE]], [/place to go/, "hop", [CREAM]], [/you down/, "down", [SUN]]];
    // Anticipate a cut only in the silence before the cue. A Studio edit can
    // leave a whole word shorter than the usual lead. For overlapping voices
    // the incoming cue still takes precedence at its own start.
    const boundary = (out, incoming, lead) =>
      max(0, min(incoming.start, max(incoming.start - lead, out?.end ?? 0)));
    const starts = whole.map((line, i) => boundary(whole[i - 1]?.words.at(-1), line.words[0], 0.2));
    whole.forEach((l, i) => {
      const next = whole[i + 1], text = l.words.map((w) => w.text).join(" ").toLowerCase();
      const [, scene, ways, cut, then] = PLOT.find(([re]) => re.test(text)) || [0, "ask", [CREAM, BLUE, SUN]];
      const k = cut ? l.words.findIndex((w, j) => j && cut.test(w.text)) : -1;
      const way = ways[nth(`way ${scene}`) % ways.length], from = starts[i], until = starts[i + 1] ?? duration;
      const show = (scene, words, from, until) =>
        add({ label: l.label, chorus: l.chorus, from, until, scene, way, words, n: nth(scene) });
      if (!i && l.words[0].start > 5) wait(0, from);
      if (k > 0) {
        const at = boundary(l.words[k - 1], l.words[k], 0.13);
        show(scene, l.words.slice(0, k), from, at);
        show(then, l.words.slice(k), at, until);
      } else show(scene, l.words, from, until);
      if (next && next.words[0].start - l.end > 7) wait(l.end + 1.8, until);
      if (!next && duration - l.end > 3) add({ from: l.end + 0.7, until: duration, scene: "dusk", way: NIGHT, words: [], label: LABEL });
    });
    return shots;
  }

  return {
    id: "heart", name: "No Other Heart",
    match: (title, artists) => /^no other heart\b/i.test(title) && artists.some((a) => /^mac demarco$/i.test(a)),
    casts: [{ loud: ["instrument","bagel"], voice: "grace", odd: "pinyon" }],
    // show.js falls back to full-size speckles on zero. Keep only a trace here.
    needs: ["any125"], hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: .045,
    ways: [CREAM, BLUE, SUN, RED, NIGHT], wipes: ["cut"], odds: {}, titles: ["rise"],
    photos: [], inks: INKS, scenes: Object.fromEntries(order.map(name=>[name,scene(name)])), script,
  };
});
