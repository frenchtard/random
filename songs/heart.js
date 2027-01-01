// No Other Heart · BORROWED AIR
// Three balloons, two strings that meet. He's red, she's blue, and hers is tied to somebody gold.
// The foil, the light and the lettering are ChatGPT's. Around them the camera travels with the singing, and a line
// that returns is staged another way. Geometry, foil, type and every pose are functions of the playhead.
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
  function expose(g,W,H,t,objects,m=min(W,H)) {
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
      const [v,e,n]=mesh(kind,s<m*.29||kind==="bead");
      gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);
      gl.vertexAttribPointer(attrs[0],3,gl.FLOAT,false,28,0);
      gl.vertexAttribPointer(attrs[1],3,gl.FLOAT,false,28,12);
      gl.vertexAttribPointer(attrs[2],1,gl.FLOAT,false,28,24);
      const [hue,dark,spec]=metal[dye];
      gl.uniform3fv(U.tint,hue);gl.uniform3fv(U.shade,dark);gl.uniform3fv(U.light,spec);
      gl.uniform4f(U.at,x,y,s,z);
      gl.uniform4f(U.turn,yaw,pitch,turn,.42*s/m);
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
  function lightBox(g,W,H,t,k,v={x:W/2,y:H/2},tall=H) {
    const [bright,mid,shadow] = [
      ["#fffaf0","#eae6d9","#b9c3be"],["#e1ebdf","#acc4c9","#7693a2"],
      ["#fff1c8","#f4cd9d","#ce8869"],["#c34f33","#99251c","#450c18"],
      ["#415f69","#182e39","#07121b"],["#303138","#15161c","#07080d"]
    ][k];
    const x=W*(.36+.08*sin(.63*t))-clamp((v.x/W-.5)*.3+.5)*W*.5+W*.25,y=H*(.16+.1*cos(t*.46))-(clamp((v.y/tall-.5)*.25+.5)-.5)*H;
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
  // `fine` is how many times sharper than the relief underneath, which is smooth enough to be blown up.
  function balloon(s,font,dye,fine=1) {
    const key=font+"/"+dye+"/"+s+"/"+fine;
    const loaded=document.fonts?.check(font,s) ?? true;
    if(loaded&&glyphs.has(key)) return glyphs.get(key);
    const q=ruler, margin=12;
    q.font=font;
    const a=q.measureText(s), x=Math.ceil(a.actualBoundingBoxLeft)+margin,y=Math.ceil(a.actualBoundingBoxAscent)+margin;
    const print=k=>{
      const c=canvas((x+a.actualBoundingBoxRight+margin)*k,(y+a.actualBoundingBoxDescent+margin)*k), g=c.getContext("2d",{willReadFrequently:true});
      g.scale?.(k,k);g.font=font;g.fillText(s,x,y);
      return [c,g,g.getImageData(0,0,c.width,c.height)];
    };
    const small=print(1), W=small[0].width, H=small[0].height, p=small[2].data;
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
    const gx=new Float32Array(z.length), gy=new Float32Array(z.length);
    for(let i=W+1;i<z.length-W-1;i++) { gx[i]=(z[i-1]-z[i+1])*.81; gy[i]=(z[i-W]-z[i+W])*.81; }
    const [c,g,image]=fine===1 ? small : print(fine), px=image.data, wide=c.width, high=c.height;
    const [main,dark,white]=metal[dye];
    for(let j=fine;j<high-fine*2;j++)for(let i=fine;i<wide-fine*2;i++) {
      const o=(j*wide+i)*4;
      if(!px[o+3])continue;
      // In between four points of the relief.
      const X=i/fine, Y=j/fine, x0=floor(X), y0=floor(Y), fx=X-x0, fy=Y-y0, n=y0*W+x0;
      const mix=f=>(f[n]*(1-fx)+f[n+1]*fx)*(1-fy)+(f[n+W]*(1-fx)+f[n+W+1]*fx)*fy;
      const u=mix(gx)+.12*X/W-.085+.036*sin(.15*Y+.29*X);
      const v=mix(gy)+.28*Y/H-.18+.049*sin(.175*X+.09*Y);
      const a=2/(1+u*u+v*v), h=-v*a+.2*u*a;
      const lum=.085+.90*smooth((h+.03)*1.6)+.19*smooth(-h*1.8)+.24*exp(-((h+.42)**2)*13);
      const sun=exp(-((u+.32)**2*4+(v+.48)**2*8)), s2=sun*sun;
      const shine=s2*s2*sun+.22*sun+.72*exp(-((u-.59)**2*265+v*v*2))+.4*exp(-((h+.91)**2)*175);
      const edge=clamp(1-mix(z)/7)*.56, hot=.24*(s2*s2*sun)**2;
      for(let k=0;k<3;k++)px[o+k]=255*(lerp(dark[k],main[k],lum)+white[k]*(shine+edge)+hot);
    }
    g.putImageData(image,0,0);
    const result={c,x,y,k:fine};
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
        bits.push({s,x,w:m.width,t,word,mask:Boolean(foil&&!join)});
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
    const {foil,tilt=0,slant=0,rows=3,mode="float",stroke=0,then,done,gone}=opts;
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
        return {...l,x:X,y:cy,k,colour,tilt,slant,mode,stroke,face,foil,then,done,gone};
      });
      groups.push({score,set});
    }
    return groups.sort((a,b)=>b.score-a.score)[0].set;
  }
  // Inflating a letter takes a while, so it's one a frame, before they're sung. A letter that's due doesn't wait.
  const inflated=(b,l)=>(b.mask=balloon(b.s,l.font,l.foil,min(3,Math.ceil(l.k*(kit.screen?.dpr||1)*.9))));
  function wordsOn(g,lines,t,age,strike,m,H) {
    for(const l of lines) {
      const next=l.foil&&age>.1&&l.bits.find(b=>b.mask===true);
      if(next)inflated(next,l);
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
        if(b.mask===true)inflated(b,l);
        // A foil letter takes as long to fill as it's sung for, within reason.
        const held=max(0,(b.word.end ?? b.t)-b.word.start), fill=b.mask ? clamp(held*.55,.3,1) : .26;
        const s=clamp(dt/fill),rise=ease(s),sign=i%2 ? 1 : -1, swell=held>.9 ? .05*smooth((t-b.word.start)/held) : 0;
        const x=b.x-l.left-l.w*.5, y=l.up-l.h*.5;
        const p=pulse(dt),a=l.mode==="sink"?1-smooth(dt*.7):0;
        const move=l.mode==="script" ? 0 : sin(t*2.35-i*.54)*(b.mask ? .038:.018);
        const lift=l.mode==="weigh" ? -.5*(1-rise)+.05*p : l.mode==="bounce" ? -p*.14 : l.mode==="sink" ? .076-.17*a : move;
        g.save();
        const carried=l.carry?.(i,t);
        g.globalAlpha*=clamp(dt/.09)*(l.gone ? 1-smooth((t-l.gone-i*.02)/.4) : 1);
        const dx=l.mode==="trail" ? min(60,.05*m/l.k)*(1-rise)*sign : 0;
        const dy=em*(lift+(1-rise)*(l.mode==="sink"?-.12:.12));
        // What becomes of the foil once the line is over: let go, swinging on its string, or out of air.
        const after=l.then ? max(0,t-l.done-(l.then==="swing" ? 0 : i*.24)) : 0;
        const up=l.then==="float" ? .10*after*after*H/l.k : 0, sag=l.then==="sag" ? smooth(after/2.6) : 0;
        const swing=l.then==="swing" ? .10*sin(t*1.5-i*.6)*smooth(after) : l.then==="float" ? .16*sin(after*1.3+i)*clamp(after) : 0;
        if(carried)g.translate(lerp(x+b.w/2,carried.x,carried.go),lerp(dy,carried.y,carried.go));
        else g.translate(x+b.w/2+dx+swing*60,dy-up+sag*em*.20);
        g.rotate((carried ? carried.turn*carried.go : 0)+swing+sag*.22*sign);
        if(carried){const k=1-carried.less*carried.go;g.scale(k,k);}
        g.scale(1+.06*sag,1-.52*sag);
        const scale=(b.mask ? .52+.48*rise+.14*p : .955+.045*rise)*(1+swell);
        if(l.mode==="shove")g.scale(1+.049*strike,1-.091*strike);
        g.rotate((b.mask ? .07 : .032)*p*sign+(l.mode==="trail" ? .055*sin(i+t*2.7):0));
        g.scale(scale,scale*(1+.045*p));
        if(b.mask)g.drawImage(b.mask.c,-b.w/2-b.mask.x,y-b.mask.y,b.mask.c.width/b.mask.k,b.mask.c.height/b.mask.k);
        else {
          if(l.stroke)g.strokeText(b.s,-b.w/2,y);
          g.fillText(b.s,-b.w/2,y);
        }
        g.restore();
      }
      g.restore();
    }
  }

  /* ---------- The camera ---------- */

  // A list of places to look at: [when, x, y, how close, tilt, seconds it takes]. x and y are in screens. Each move is
  // under way by its moment and the next one may start before it's done, so it never stops dead between two words.
  function camera(W, H, keys) {
    return t => {
      let [,x,y,z=1,r=0]=keys[0];
      for(let i=1;i<keys.length;i++) {
        const [at,a,b,c=1,d=0,long=1.3]=keys[i], u=smooth((t-at)/long+.5);
        x=lerp(x,a,u);y=lerp(y,b,u);z=lerp(z,c,u);r=lerp(r,d,u);
      }
      return { x:W*(x+.004*sin(t*.53)), y:H*(y+.006*sin(t*.41+1)), z:z*(1+.006*sin(t*.37)), r:r+.004*sin(t*.47+2) };
    };
  }
  const look = (g,v,W,H) => { g.translate(W/2,H/2);g.rotate(v.r);g.scale(v.z,v.z);g.translate(-v.x,-v.y); };
  // The same for what the graphics card draws.
  function seen(o,v,W,H) {
    const dx=(o.x-v.x)*v.z, dy=(o.y-v.y)*v.z, c=cos(v.r), s=sin(v.r);
    return {...o,x:W/2+dx*c-dy*s,y:H/2+dx*s+dy*c,s:o.s*v.z,turn:o.turn+v.r};
  }

  /* ---------- The scenes ---------- */

  // Places are fractions of the screen, and go past 1 where the camera travels. `n` counts how often a scene has been
  // on, so a line that returns finds another picture. On a phone held upright the balloon goes above the words.
  const order=["alone","rise","plenty","ask","low","hop","down","lover","shine","lose","another","others","wrong","help","stubborn","ramble","dusk"];
  const GROUNDS={ alone:[5], rise:[0], plenty:[2], ask:[0,1,4], low:[4], hop:[1], down:[3], lover:[2,3,2,4], shine:[5,5,5,3], lose:[1,2],
    another:[0,4,2], others:[1,3,5], wrong:[3], help:[2], stubborn:[0], ramble:[2], dusk:[5] };
  function scene(key) {
    return ({W,H},words,{shot,title,until})=>{
      const m=min(W,H), tall=H>W*1.09, from=shot.from, n=shot.n||0, deep=max(H,kit.screen?.h||0);
      const duration=max(.1,(until ?? shot.until ?? from+4)-from), end=from+duration;
      const hasTitle=!words.length&&(key==="rise"||key==="others");
      const set=hasTitle ? (title||"No Other Heart").split(/\s+/).map((text,i)=>({text,start:from+.3+i*.75,end:from+.95+i*.75,space:true})) : words;
      const last=set.at(-1)?.start ?? from, first=set[0]?.start ?? from, done=max(last+.2,set.at(-1)?.end ?? from);
      const line=[], flip=Boolean(n%2), side=flip ? -1 : 1;
      const colour=GROUNDS[key][n%GROUNDS[key].length], dark=colour>=RED;
      const ink=dark ? milk : coal, warm=dark ? "#f8d6a2" : rust, cool=dark ? "#cfe6ea" : sea;
      const put=(w,x,y,wide,high,face,c,o)=>line.push(...pack(w,[x*W,y*H,wide*W,high*H],face,c,o));
      const at=(re,otherwise)=>{const i=set.findIndex(w=>re.test(say(w)));return i<0?otherwise:i;};
      const heartIndex=at(/^\W*heart/i,set.length-1), hit=set[heartIndex]?.start ?? first;
      const pairIndex=at(/^another/i,set.length-1), paired=set[pairIndex]?.start ?? last;
      const lift=set[at(/^(?:help|lift|light)/i,set.length-1)]?.start ?? last;
      const letters=run=>run.reduce((a,w)=>a+say(w).length+1,0);
      // Every way to part the words in `k` runs, the most even first, for shots that travel from one to the next.
      const splits=k=>{
        const part=(list,k)=>k<2 ? [[list]] : list.slice(0,1-k).flatMap((w,i)=>part(list.slice(i+1),k-1).map(rest=>[list.slice(0,i+1),...rest]));
        const size=way=>Math.max(...way.map(letters));
        return part(set,k).sort((a,b)=>size(a)-size(b));
      };
      const start=(run,otherwise=last)=>run&&run.length?run[0].start:otherwise;
      let keys=[[0,.5,.5]], skip=0;
      // From one run of words to the next, each with a place to look at. `go` says how far along a move may be when the
      // last letter of the old run has faded in, how far it has to be at the first letter of the new one, and how much
      // further once half of that run is sung. Says no when one of the gaps is too short for that.
      const sung=run=>run.at(-1).start+(run.at(-1).over||0);
      const half=run=>{let n=0;const w=run.find(w=>(n+=say(w).length+1)*2>=letters(run));return w.start+(w.over||0);};
      const travel=(stops,longest,lead=0,[leave,meet,reach]=[.33,.54,.1])=>{
        stops=stops.filter(([run])=>run&&run.length);
        const path=[[0,...(stops[0]||[0,.5,.5]).slice(1)]];
        for(let i=1;i<stops.length;i++) {
          const [run,x,y,z=1,r=0]=stops[i], to=run[0].start, rest=to-sung(stops[i-1][0])-.1;
          const long=min(longest,rest/(meet-leave),reach ? (half(run)-to)/reach : longest);
          if(long<.55)return false;
          path.push([to-(meet-.5)*long-min(lead,rest-(meet-leave)*long),x,y,z,r,long]);
        }
        keys=path;return true;
      };
      // As many stops as the singing leaves time for, parting the line where it pauses.
      const climb=(place,...how)=>{
        for(let k=min(3,set.length,1+floor((last-first)/.9));k>1;k--) {
          const found=splits(k).find(way=>travel(way.map(place),...how));
          if(found)return found;
        }
        travel([set].map(place));return [set];
      };
      let knot=n%3;

      /* Where the words go, and where the camera goes to read them. */
      // The side the words are on, and the balloon's: left and right on a wide screen, below and above on a phone.
      const X=tall?.5:flip?.71:.29, BX=tall?.5:flip?.235:.765, BY=tall?.28:.47, Y=tall?.72:.5;
      const lead=set.slice(0,-1), final=set.slice(-1);
      switch(key) {
        case "alone": keys=[[0,.5,.60,1.75],[from+duration*.45,.5,.5,1,0,duration*.95]];break;
        case "rise": {
          const k=max(0,heartIndex);
          put(set.slice(0,k),tall?.42:.37,tall?.37:.25,tall?.66:.52,tall?.10:.19,"grace",ink,{rows:1,tilt:-.034,mode:"script"});
          put(set.slice(k),tall?.49:.45,tall?.55:.61,tall?.86:.80,tall?.3:.48,"instrument",warm,{rows:2,slant:-.16,tilt:-.047,mode:"script"});
          keys=[[0,tall?.45:.52,tall?.46:.45,1.1,-.03],[start(set.slice(k))+.1,.5,.52,1.06,0,1.8],[done+1.4,.5,.5,1,0,3]];break;
        }
        case "plenty": break;
        case "ask":
          if(n%3===2) { // she turns her back on him and goes
            put(lead,tall?.36:.25,tall?.40:.2,tall?.56:.36,tall?.1:.17,"grace",ink,{rows:1,tilt:-.05});
            put(final,.5,tall?.58:.62,.88,tall?.3:.6,"instrument",cool,{rows:1,slant:-.12});
            keys=[[0,.5,.5,1.12],[done,.5,.47,1,0,3]];
          } else {
            put(lead,X-(tall?0:.03),tall?.56:.21,tall?.6:.40,tall?.1:.18,"grace",ink,{rows:1,tilt:-.04});
            put(final,X,tall?.77:.61,tall?.9:.54,tall?.3:.55,flip?"grace":"instrument",flip?rust:cool,{rows:1,slant:flip?0:-.12,tilt:flip?-.06:0});
            keys=flip ? [[0,.5,.74],[first-.1,.5,.5,1,0,1.5],[done+.6,.49,.5,1.06,-.02,3]] : [[0,.51,.5,1.06],[last,.5,.5,1,0,1.6],[done+1,.47,.5,1.07,.015,3]];
          }
          break;
        case "low": { // every few words a storey down, next to the drop
          const r=climb((run,i)=>[run,.5,(tall?[.5,1.2,1.9]:[.5,1.3,2.1])[i],1,[0,.012,-.012][i]],1.4,.35);
          r.forEach((run,i)=>put(run,tall?.5:[.33,.37,.31][i],(tall?[.30,1.00,1.70]:[.5,1.3,2.1])[i],tall?.86:.56,tall?.3:.48,"instrument",ink,{slant:-.11,mode:"sink",rows:tall?3:2}));
          break;
        }
        case "hop":
          put(set,tall?.5:.725,tall?.74:.5,tall?.88:.49,tall?.40:.80,"grace",ink,{mode:"bounce",rows:4,tilt:-.06});
          keys=[[0,.49,.5,1.05,.03],[(first+last)/2,.5,.5,1,0,max(1.5,last-first)],[done+.8,.5,.5,1.05,-.03,3]];break;
        case "down": // the chain lets him down a little with every word, and the last one takes the weight
          put(lead,.5,tall?.63:.62,tall?.84:.70,tall?.13:.15,"any125",ink,{rows:tall?2:1,mode:"sink"});
          put(final,.5,tall?.83:.845,tall?.94:.80,tall?.22:.27,"any125",warm,{rows:1,mode:"weigh"});
          keys=[[0,.5,.24,1.08],[(first+last)/2,.5,.5,1,0,max(1.4,last-first+.8)],[done+.6,.5,.53,1.05,0,2.4]];break;
        case "lover": {
          const k=max(1,Math.ceil(set.length/2)), a=set.slice(0,k), b=set.slice(k), way=n%4;
          if(way===0) {
            put(a,.5,tall?.57:.64,tall?.84:.66,tall?.12:.2,"grace",ink,{rows:1,tilt:-.034,mode:"script"});
            put(b,.5,tall?.77:.865,tall?.9:.72,tall?.2:.23,"pinyon","#771915",{rows:1,mode:"script",stroke:1.75,tilt:-.04});
            keys=[[0,.5,.45,tall?1.1:1.15,tall?.02:.03],[first+.35,.5,.5,1,0,1.5],[done+.7,.5,.5,1.06,-.02,2.6]];
          } else if(way===2) {
            put(a,tall?.5:.27,tall?.6:.33,tall?.84:.47,tall?.13:.42,"grace",ink,{rows:tall?1:2,tilt:-.034,mode:"script"});
            put(b,tall?.5:.28,tall?.79:.75,tall?.9:.50,tall?.2:.34,"pinyon","#771915",{rows:1,mode:"script",stroke:1.75,tilt:-.04});
            keys=[[0,tall?.5:.51,.49,1.05,-.03],[first+.4,.5,.5,1,0,1.6],[done+.7,.5,.5,1.05,.02,2.6]];
          } else {
            put(set,.5,tall?.5:.49,way===1?.86:tall?.74:.66,tall?.38:way===1?.62:.50,"instrument",milk,{mode:"climb",slant:-.15,rows:tall?3:2});
            keys=way===1 ? [[0,.5,.5,1],[(from+end)/2,.5,.5,1.13,-.02,duration*1.4]] : [[0,.5,.5,1.5,.05],[first+.7,.5,.5,1,0,2.4]];
          }
          break;
        }
        case "shine": {
          const way=n%4;
          if(way===0||way===2) {
            put(lead,tall?.45:.36,tall?.37:way?.15:.23,tall?.72:.56,tall?.1:.17,"grace",ink,{rows:1,tilt:-.043,mode:"script"});
            put(final,.5,tall?.54:way?.47:.6,tall?.9:.84,tall?.26:.50,way?"instrument":"pinyon",way?"#f6d59a":milk,{rows:1,tilt:-.03,slant:way?-.12:0,mode:"script",stroke:way?0:1.9});
            keys=way ? [[0,.5,.2,1.1,.07],[(first+last)/2,.5,.5,1,-.01,2.2],[done+.5,.5,.52,1.05,-.04,2.2]] : [[0,.45,.5,.94],[last,.5,.5,1.05,0,2.6]];
          } else {
            const close=way===3;
            put(lead,.5,tall?(close?.42:.53):close?.3:.575,tall?.84:close?.46:.72,tall?.13:close?.3:.16,"grace",ink,{rows:close&&!tall?2:1,tilt:-.03,mode:"script"});
            put(final,.5,tall?(close?.6:.71):close?.66:.785,tall?.86:close?.50:.66,tall?.24:close?.40:.32,"instrument",dark&&close?"#f8d6a2":milk,{rows:1,slant:-.12,mode:"script"});
            keys=[[0,.5,.45,1.12],[last,.5,.5,1,0,2],[done+.5,.5,.5,1.05,0,2]];
          }
          break;
        }
        case "lose": // what he had gets away: up the first time, down the second
          put(set,X,Y,tall?.86:.52,tall?.36:.66,"instrument",warm,{mode:"climb",rows:2,slant:-.16});
          keys=[[0,.5,.5,1.06],[last,.5,.5,1,0,1.2],[max(done+1.2,end-2.3),.5,flip?1.42:-.42,1,0,2.3]];break;
        case "another": {
          const c=max(0,pairIndex-(pairIndex>1&&/^to$/i.test(say(set[pairIndex-1]))?1:0));
          const her=at(/^(?:her|she|his|he)\b/i,-1), b=her>0&&her<c ? her : Math.ceil(c/2);
          const A=set.slice(0,b), B=set.slice(b,c), C=set.slice(c);
          // With nothing in the middle, the end of the line moves up into its place.
          if(!B.length)skip=knot===0 ? (tall?1.05:.71) : knot===1 ? (tall?.80:.79) : 0;
          // Along her ribbon, down the string, or, when there's no time to go anywhere, all in one place.
          if(!(knot===0 ? travel([[A,.5,.5],[B,tall?1.55:1.4,.5],[C,(tall?2.60:2.11)-skip,.5]],tall?1.4:2,tall?.35:.2,tall?[.17,.56,.3]:[.3,.54,.2])
            : knot===1&&travel([[A,.5,.47],[B,.5,tall?1.34:1.26,1,.012],[C,.5,2.05-skip,1,-.01]],tall?1.5:2.1,tall?.35:.2)))knot=2;
          const way=knot;
          if(way===0) { // along her ribbon to where it goes
            put(A,tall?.5:.68,tall?.70:.5,tall?.84:.50,tall?.3:.56,"instrument",ink,{rows:2,slant:-.12,mode:"script"});
            put(B,tall?1.55:1.45,.76,tall?.86:.72,tall?.28:.36,"instrument",cool,{rows:2,slant:-.12,mode:"script"});
            put(C,(tall?2.62:2.16)-skip,.76,tall?.86:.62,tall?.24:.36,"instrument",rust,{rows:tall?2:1,slant:-.12,mode:"script"});
            if(!tall)keys.push([max(done+1.5,end-4.6),1.33-skip/2,.5,skip?.55:.40,0,3]);
          } else if(way===1) { // down the string, from the two of them to him
            put(A,tall?.5:.28,tall?.72:.45,tall?.84:.46,tall?.26:.56,"instrument",ink,{rows:2,slant:-.12,mode:"script"});
            put(B,tall?.5:.38,tall?1.32:1.25,tall?.88:.62,tall?.34:.62,"instrument",cool,{rows:2,slant:-.12,mode:"script"});
            put(C,tall?.5:.63,(tall?2.17:2.06)-skip,tall?.88:.60,tall?.24:.46,"instrument",warm,{rows:tall?2:1,slant:-.12,mode:"script"});
            keys.push([done+1.8,tall?.5:.44,2.05-skip,1.1,-.02,4]);
          } else {
            put(set.slice(0,pairIndex),tall?.5:.255,tall?.60:.34,tall?.86:.43,tall?.2:.50,"grace",ink,{rows:tall?2:3,tilt:-.04,mode:"script"});
            put(set.slice(pairIndex),tall?.5:.30,tall?.81:.80,tall?.92:.54,tall?.2:.34,"pinyon",dark?warm:"#771915",{rows:1,tilt:-.03,stroke:1.75,mode:"script"});
            keys=[[0,tall?.5:.51,.49,1.05],[first+.9,.5,.5,1,0,2.4],[done+2.2,tall?.5:.56,.48,1.1,.02,4.5]];
          }
          break;
        }
        case "others": {
          const i=max(0,heartIndex), way=n%3, loose=max(done+.5,end-(way===1?4:3.1)), gone=way===1?0:loose+.25;
          put(set.slice(0,i),.5,tall?.34:.19,tall?.72:.56,tall?.09:.16,"grace",ink,{rows:1,tilt:-.03,mode:"script",gone});
          put(set.slice(i,i+1),.5,tall?.5:.52,tall?.92:.86,tall?.26:.46,"bagel",ink,{foil:["claret","pearl","tide"][way],tilt:-.035,rows:1,then:["float","swing","sag"][way],done:loose});
          put(set.slice(i+1),.5,tall?.67:.85,.62,tall?.09:.17,"instrument",ink,{rows:1,slant:-.13,tilt:.01,gone});
          keys=[[[0,.5,.47,1.04],[0,.5,.45,1.11,.03],[0,.5,.5,.9]][way],[hit,.5,.5,1,0,1.8],[max(done+1.2,end-3.2),.5,way===0?.42:.5,[.94,1.05,1.06][way],[0,-.03,.02][way],4.5]];break;
        }
        case "wrong":
          put(set,X,Y,tall?.86:.54,tall?.38:.84,"instrument",ink,{mode:"shove",slant:.102,rows:2,tilt:.03});
          keys=[[0,.5,.5,1.06,-.03],[last+.35,.5,.5,1,.075,1.3]];break;
        case "help": { // and up: he pushes, a few words at a time
          const r=climb((run,i)=>[run,.5,(tall?[.5,-.1,-.7]:[.5,-.2,-.9])[i],1,[0,-.012,.012][i]],1.4,tall?.1:.35,[.33,.56,0]);
          r.forEach((run,i)=>put(run,tall?.5:[.70,.66,.71][i],(tall?[.74,.14,-.46]:[.5,-.2,-.9])[i],tall?.86:.54,tall?.3:.46,"grace",ink,{mode:"climb",rows:tall?3:2,tilt:-.041}));
          break;
        }
        case "stubborn": {
          const a=at(/^stubborn/i,0), z=max(a+1,heartIndex+1);
          put(set.slice(0,a),tall?.5:.30,tall?.49:.16,tall?.8:.50,tall?.08:.15,"grace",ink,{rows:1,tilt:-.03});
          put(set.slice(a,z),tall?.5:.31,tall?.69:.50,tall?.92:.58,tall?.28:.50,"bagel",rust,{rows:2,mode:"shove",tilt:-.045});
          put(set.slice(z),tall?.5:.33,tall?.90:.87,tall?.7:.44,tall?.1:.18,"grace",ink,{rows:1,tilt:-.03});
          keys=[[0,.5,.5,1.05,-.012],[start(set.slice(a,z)),.5,.5,1,0,2.2],[done+.5,.5,.5,1.05,.015,2.6]];break;
        }
        case "ramble":
          put(set,.5,.52,tall?.86:.80,tall?.4:.42,"grace","#52221b",{mode:"trail",rows:tall?2:1});
          keys=[[0,.5,.5,1.08],[(from+end)/2,.5,.5,.95,.02,duration]];break;
        case "dusk": keys=[[0,.5,.38],[from+duration*.38,.5,.6,1,0,duration*.5],[from+duration*.74,.5,.70,1.35,0,duration*.5]];break;
      }
      const view=camera(W,H,keys);

      // The little heart's way round the room, for the letters that go after it.
      const off=key==="ramble" ? max(last,min(done+.1,end-2.2)) : 0, away=max(1.4,end-off-.15);
      const way=u=>{const a=u*TAU*1.15-.5;return [W*(.89-1.42*u),H*((tall?.5:.49)-(tall?.2:.31)*cos(a)),.5*sin(a)];};
      if(key==="ramble") {
        let k=0;
        for(const l of line) {
          const before=k;k+=l.bits.length;
          l.carry=(i,t)=>{
            const u=clamp((t-off)/away), late=.055+(tall?.032:.025)*(before+i), go=smooth((u-.30-late)/.16);
            if(!go)return null;
            const [x,y]=way(max(0,u-late));
            return {go,less:tall?.68:.45,x:(x-l.x)/l.k,y:(y-l.y)/l.k,turn:.22*sin(t*2.6+i*.6)};
          };
        }
      }
      const impulse=t=>set.reduce((p,w)=>p+pulse(t-w.start),0);

      function art(g,t) {
        const age=max(0,t-from), progress=clamp(age/duration), kick=impulse(t), v=view(t);
        const bob=.025*m*sin(1.86*t+.62), sway=sin(1.16*t+.57), turn=.12*sway, yaw=.36*sin(1.38*t-.12);
        const objects=[], add=(...args)=>{const o=item(...args);objects.push(o);return o;};
        const heart=(dye,x,y,s,r,a,air=1,depth=0)=>add("heart",dye,x,y,s,r,a,.092*cos(1.68*t),air,1+.054*kick,1-.056*kick,depth);
        const flares=[], flash=(x,y,s)=>flares.push([x,y,s]);
        g.save();
        lightBox(g,W,deep,t,colour,v,H);
        look(g,v,W,H);
        switch(key) {
          case "alone": {
            const breath=([0,.27,.54].reduce((a,b)=>a+smooth((progress-b)/.182),0))/3;
            const s=m*(.48+.241*breath+.012*sin(3.2*t)), y=H*(.565-.134*breath)+bob;
            const o=heart("claret",W*.5+.045*m*sway,y,s,turn-.12,.41*cos(1.06*t),.28+.72*breath);
            tail(g,m,t,o,"red",1.14);break;
          }
          case "rise": {
            const x=W*(tall?.74:.865)+.022*m*sway, y=H*(tall?.20:.25)+bob*.72;
            const o=heart("claret",x,y,m*(tall?.42:.38),.31+turn,yaw+.14);
            silk(g,m,t,"red",[...tip(o),W*(tall?1.05:.93),H*.5,W*1.06,H*.80,W*.70,H*.895],.0042);
            silk(g,m,t,"red",[W*.70,H*.895,W*.34,H*(.985+.017*sway),W*.10,H*.80,-W*.25,H*.97],.0042);break;
          }
          case "plenty": {
            // Past a great many perfectly good ones, to her.
            const long=W*(tall?3.2:2.6), go=long*(.06+.94*smooth(progress*1.14)), came=smooth((progress-.62)/.3);
            for(let i=0;i<30;i++) {
              const d=.42+.72*noise(i+3), lane=(i%5)/4, mine=(i*.618%1)*long*1.25-.1*W;
              const near=abs(mine-long)<.5*m ? 1 : 0;
              const x=W*.5+(mine-go)*d, y=H*(.1+.8*lane)+.07*H*sin(i*5)+bob*cos(i)-near*came*.8*H*(lane<.5?1:-1);
              heart(i%3?"steel":"pearl",x,y,m*.36*d,turn+.3*sin(i*3),.9*sin(t*.9+i*1.7),1,(d-1)*.3);
            }
            const o=heart("tide",W*.5+long-go,H*.45+bob,m*(.60+.10*came),turn,yaw+PI*2*(1-came),1,.3);
            tail(g,m,t,o,"ink",.9);break;
          }
          case "ask": {
            const shy=n%3===2, a=smooth((t-last+.04)/.89)-.77*smooth((t-last-.74)/1.07);
            if(shy) {
              const u=smooth((t-last+.2)/max(1.6,end-last)), s=m*lerp(.86,.30,u);
              const o=heart("tide",W*lerp(tall?.5:.66,tall?.8:.86,u),H*lerp(tall?.26:.42,tall?.13:.17,u)+bob,s,-.16+turn,yaw+PI*1.1*smooth((t-last+.1)/1.3),1,-.1);
              tail(g,m,t,o,"ink",.8,1);break;
            }
            const s=m*(tall?.72:.98)*(1+.03*kick);
            const o=heart("tide",W*BX,H*BY+bob,s,.164*side+turn,yaw+.93*a*side);
            tail(g,m,t,o,"ink",tall?.2:1.05,-side);break;
          }
          case "low": {
            const y=v.y+(tall?.20:-.06)*H+bob*.38+.05*m*sin(t*1.1), s=m*(tall?.5:.66), x=W*(tall?.5:.80);
            for(let i=0;i<9;i++){
              const u=fraction(noise(i)+t*(.05+.05*noise(i+4))), d=.5+noise(i+9);
              add("drop",i%2?"steel":"tide",W*(tall?noise(i+20):i%3?.60+.42*noise(i+20):.04+.05*i),H*(2.6*u-.2)*1.02,m*(.05+.09*noise(i+2))*d,turn,yaw,0,1,1,1,-.1);
            }
            add("drop","tide",x,y,s,.095*sway,yaw,.12,.98,.98-.08*kick,1+.12*kick);break;
          }
          case "hop": {
            const x=W*(tall?.5:.215), y=H*(tall?.27:.45)+bob*.38, d=m*(tall?.66:.74);
            silk(g,m,t,"ink",[x,y,x+.22*d,y+.59*d,x-.308*d,y+.75*d,x+.05*d,y+(tall?.62:1.1)*d],tall?.008:.012);
            for(let i=0;i<9;i++){
              const a=i/9*TAU+.24*sin(t*.99)+.19*age,pluck=i===0 ? undefined : set[i-1]?.start;
              const u=pluck==null ? 0 : clamp((t-pluck)/1.9), drift=.9*d*u*u;
              const off=d*(.304+.018*kick+.033*u+.12*sin(PI*u));
              add("petal",i===0?"claret":"pearl",x+sin(a)*off+drift*.6*sin(a*3),y-cos(a)*off+drift,d*.453*(1-smooth((u-.8)/.2)),a+u*3,.22*sin(a)+u*5,-.17+.29*cos(t+i),1,.94,1,-.03);
            }
            add("bead","honey",x,y,.323*d*(1+.075*kick),turn,yaw,0,1,1,1,.088);break;
          }
          case "down": {
            // The line gains weight as each word lands. Alternate the link planes.
            const load=set.reduce((v,w)=>v+smooth((t-w.start)/.55),0)/max(1,set.length);
            const s=m*(tall?.56:.46), x=W*.5+.03*m*sway, y=H*lerp(tall?.02:-.16,tall?.19:.075,load)+m*.02*kick;
            const w=m*(tall?.174:.139),step=w*.805,sag=m*(.32+.09*load),span=W*.53;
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
            heart("tide",x,y+s*.459,s,turn*.7,yaw,.96-.2*load);break;
          }
          case "lover": {
            const act=n%4;
            if(act===1||act===3) {
              heart("claret",.5*W,(act===1?.60:.52)*H+bob,m*(act===1?1.62:tall?1.12:1.30)*(1+.05*kick),-.07+turn*.35,yaw*.5).lit=.74;break;
            }
            const bow=(x,y,s,depth=0)=>{
              const a=.096*sway-.062, roll=.23*sin(t*1.5)+.34*(1-ease(age/.79));
              for(const d of [-1,1]) {
                const sx=x+d*s*.34, sy=y+s*(.252+d*.031);
                silk(g,m,t,"red",[x,y,x+d*s*.18,y+s*.004,x+d*.058*s,y+s*.267,sx,sy],.021,d+1);
              }
              add("bow",act?"honey":"claret",x,y,s,a,roll,.09,1,1,1,depth);
              add("bead",act?"honey":"claret",x,y,s*.155,a,0,0,1,.97,1.14,depth+.097);
            };
            if(act===2) { // tied up with a bow
              const x=W*(tall?.5:.765), y=H*(tall?.31:.53)+bob*.5, s=m*(tall?.64:.90);
              const o=heart("claret",x,y,s,turn*.6,yaw*.6);tail(g,m,t,o,"red",tall?.2:.8);
              bow(x+.02*s*sway,y-s*.25,s*.52,.24);
            } else bow(W*.5,H*(tall?.3:.285)+bob*.32,m*(tall?.74:.74)*(1+kick*.05));
            break;
          }
          case "shine": {
            const act=n%4;
            if(act===1||act===3) { // a pair of them, looking back, and blinking on the word
              const close=act===3, blink=t<last ? 0 : exp(-(((t-last-.22)/.1)**2))+.9*exp(-(((t-last-.62)/.09)**2));
              for(const d of [-1,1]) {
                const x=W*(.5+d*(close?(tall?.34:.435):tall?.235:.19)), y=H*(close?(tall?(d<0?.2:.84):.5):tall?.33:.285)+bob*.5;
                const s=m*(close?(tall?.8:.98):tall?.46:.5)*(.9+.1*ease(age*1.5)+.03*kick);
                const o=add("star",close?"honey":"tide",x,y,s,d*.06*sway,.3*sin(t*.9),.1);o.sy=max(.06,1-blink);
                flash(x-.07*s,y-.1*s,.3*s*max(0,cos(t*2.2+d))**8*(1-clamp(blink)));
              }
              for(let i=0;i<(close?5:9);i++) {
                const x=W*(close?.3+.4*noise(i+50):(i%2?.02:.86)+.12*noise(i+50)), y=H*(close?(i%2?.95:.05):(i+.5)/9);
                add("star",["pearl","steel","honey"][i%3],x,y+bob*cos(i),m*(.05+.07*noise(i+60)),t*(i%2?.5:-.4)+i,.5*sin(t+i),.2);
              }
              break;
            }
            if(act===2) { // gold, coming down
              for(let i=0;i<22;i++) {
                const u=fraction(noise(i+70)+t*(.05+.05*noise(i+80))), d=.4+noise(i+90), x=W*((i+.5)/22+.04*sin(t*.6+i));
                const y=H*(-.55+2.1*u), clear=smooth(max((abs(y/H-.42)-.30)/.12,(abs(x/W-.5)-.40)/.06));
                add("star",i%4?"honey":"pearl",x,y,m*.2*d*clear,t*(i%2?.6:-.5)+i,.6*sin(t*1.3+i),.2,1,1,1,-.3);
              }
              break;
            }
            // Flying through them.
            for(let i=0;i<20;i++) {
              const u=fraction(noise(i+30)+age*.085), a=i*2.4, r=.42+.8*u*u, big=.06+.42*u*u+.05*noise(i);
              const x=W*(.5+r*cos(a)), y=H*(.5+r*sin(a)*1.05), s=m*big*smooth(u*7);
              add("star",["honey","pearl","tide","steel"][i%4],x,y,s,t*(i%2?.45:-.36)+i,.45*sin(t+i),.19,1,1,1,u-.9);
              if(s>.08*m)flash(x-.079*s,y-.12*s,.3*s*max(0,cos(t*3+i*1.65))**8);
            }
            break;
          }
          case "lose": {
            const u=clamp((t-last-.1)/max(1.2,end-last-.3)), v=u*u*(1.6-.6*u), x=W*BX+.08*m*sin(3*t)*u;
            if(!flip) {
              const y=H*BY+bob-H*v*.95;
              const o=heart("claret",x-W*(tall?0:.20)*v,y,m*(tall?.56:.66),.16+turn-v*.5,yaw+v*3.3);
              tail(g,m,t+u,o,"red",.5,-1);
            } else {
              const y=lerp(H*BY,H*(tall?1.6:1.62),v)+bob*(1-u), air=1-.93*smooth(u*1.25);
              shadow(g,W*lerp(BX,.5,v),H*(tall?1.72:1.80),m*.8*v,.8*v);
              const o=heart("claret",lerp(x,W*.5,v),y,m*(tall?.56:.66)*lerp(1,.9,u),turn+1.5*sin(u*7)*(1-u)*u*2+.35*v,yaw+v*5,air);
              o.pitch=.1+.8*smooth((u-.6)/.4);tail(g,m,t,o,"red",.5,-1);
            }
            break;
          }
          case "another": {
            const act=knot, u=smooth((t-paired+.55)/1.1), pull=pulse(t-paired-.35);
            const tie=(mid,y,s,spread=1)=>{ // blue, then gold, and one knot between their strings
              const bx=mid-.43*s*lerp(spread,1,u)-.052*s*pull, gx=lerp(mid+W*.9,mid+.43*s,u)-.107*s*pull, linkY=y+s*.771;
              const a=heart("tide",bx,y,s,.08+turn+.126*u,.37*u+yaw*.56,1,.04);
              const b=heart("honey",gx,y+.042*m*cos(t*2),s,-.21+turn,-.27-3*(1-u),1,-.04);
              const cx=lerp(mid+W*.55,mid,u);
              for(const [o,k,c] of [[a,1,"ink"],[b,-1,"gold"]]) {
                const [x,h]=tip(o);
                silk(g,m,t,c,[x,h,x-k*.12*s,h+.31*s,cx-k*.26*s,linkY+.053*s,cx,linkY],.006);
              }
              add("bow","claret",cx,linkY,s*.29*u,-.15+turn,yaw);
              return a;
            };
            if(act===0) {
              const s=m*(tall?.44:.48), mid=W*((tall?2.55:2.04)-skip), y=H*(tall?.33:.27)+bob*.55;
              const a=tie(mid,y,s,tall?1:1.5), him=heart("claret",W*(tall?.5:.22),H*(tall?.34:.44)-bob,m*(tall?.5:.56),-.14+turn,yaw);
              tail(g,m,t,him,"red",.9);
              // The long ribbon the camera follows.
              const [x0]=tip(a), from0=W*(tall?.1:.42), y0=H*(tall?1.02:.90);
              const on=y-.1*s, by=x0-.1*s;
              if(skip)silk(g,m,t,"ink",[from0-.5*W,y0+.05*H,from0+.1*W,y0,by-.35*W,on-.05*H,by,on],.0045);
              else {
                silk(g,m,t,"ink",[from0-.5*W,y0+.05*H,from0+.2*W,y0-.1*H,W*(tall?1.2:1.0),y0+.1*H,W*(tall?1.6:1.35),H*.55],.0045);
                silk(g,m,t,"ink",[W*(tall?1.6:1.35),H*.55,W*(tall?1.9:1.55),H*.18,x0-.3*W,H*.16,by,on],.0045);
              }
            } else if(act===1) {
              const s=m*(tall?.44:.54), mid=W*(tall?.5:.735), y=H*(tall?.28:.32)+bob*.55;
              const pairU=smooth((t-first+.6)/1.1), spin=.2*sin(t*.8);
              const a=heart("tide",mid-.43*s,y,s,.1+turn+.1*pairU,.3+spin,1,.04), b=heart("honey",mid+.43*s,y+.04*m*cos(t*2),s,-.2+turn,-.3+spin,1,-.04);
              const cx=mid, linkY=y+s*.771;
              for(const [o,k,c] of [[a,1,"ink"],[b,-1,"gold"]]) {const [x,h]=tip(o);silk(g,m,t,c,[x,h,x-k*.12*s,h+.31*s,cx-k*.26*s,linkY+.053*s,cx,linkY],.006);}
              add("bow","claret",cx,linkY,s*.29,-.15+turn,yaw);
              const hx=W*(tall?.5:.17), hy=H*((tall?1.86:2.02)-skip)+bob, h=m*(tall?.5:.56);
              if(skip)silk(g,m,t,"red",[cx,linkY,cx+.35*W,linkY+.22*H,hx+.45*W,hy-.42*H,hx+.02*h,hy-h*.27],.0045);
              else {
                silk(g,m,t,"red",[cx,linkY,cx+.2*W,H*1.15,W*(tall?1.05:1.0),H*1.35,W*(tall?.9:.86),H*1.55],.0045);
                silk(g,m,t,"red",[W*(tall?.9:.86),H*1.55,W*.70,H*1.76,W*(tall?.3:.42),H*(tall?1.5:1.56),hx+.02*h,hy-h*.27],.0045);
              }
              const sad=smooth((t-paired-.2)/2.6), him=heart("claret",hx,hy+.05*h*sad,h,-.1+turn,yaw,.95-.45*sad);
              tail(g,m,t,him,"red",.8);
            } else { // a slow dance
              const a=(t-first)*.85-.5, s=m*(tall?.48:.62), x=W*(tall?.5:.735), y=H*(tall?.27:.42)+bob*.5, far=.36*s;
              const one=[x+cos(a)*far,y+.06*s*sin(a),s*(1+.14*sin(a)),.3*sin(a)], two=[x-cos(a)*far,y-.06*s*sin(a),s*(1-.14*sin(a)),-.3*sin(a)];
              const o=heart("tide",one[0],one[1],one[2],.16*cos(a),.5*cos(a),1,one[3]), p=heart("honey",two[0],two[1],two[2],-.16*cos(a),-.5*cos(a),1,two[3]);
              const ky=y+s*.86;
              for(const [q,k,c] of [[o,1,"ink"],[p,-1,"gold"]]) {const [X,Y]=tip(q);silk(g,m,t,c,[X,Y,X+k*.2*s*sin(a),Y+.2*s,x-k*.2*s*cos(a),ky-.1*s,x,ky],.006);}
              add("bow","claret",x,ky,s*.27,turn,a);
              silk(g,m,t,"red",[x,ky,x+.1*s,ky+.3*s,x-.2*s,ky+.4*s,x+.05*s,ky+.8*s],.005);
            }
            break;
          }
          case "others": {
            const kind=n%3;
            const count=tall?14:20;
            for(let i=0;i<count;i++){
              const a=TAU*i/count+.086*sin(t*.71)+.03*cos(i*67)+kind*.28;
              const v=max(0,t-hit-.043*(i%7)),drift=v*v*.3,scale=1-smooth((v-1.5)/.9);
              // Push the perimeter outward. Nothing crosses the line as it disperses.
              const dx=cos(a),dy=sin(a), radius=.53/max(abs(dx),abs(dy));
              const x=W*(.5+(radius+drift+(tall ? .03:.0))*dx+.017*sin(i+t));
              const y=H*(.50+(radius+drift+.02)*dy+.013*sin(i*7+t)+(kind===2?.35*v*v:0));
              const size=m*(.19+.16*noise(i+2))*scale;
              const dye=["steel","pearl",kind===1?"honey":"tide","steel"][i%4];
              heart(dye,x,y,size,turn+.42*sin(i)+v*(i%2?1:-1),yaw+i*.51+v*2.7,kind===2?1-.94*smooth(v):1,-.02*i);
            }
            if(t>=hit&&kind<2)flash(W*(.5+.3*sin(hit)),H*(tall?.45:.36),m*.173*max(0,sin((t-hit)*3.1))**9);
            break;
          }
          case "wrong": {
            const u=smooth((t-last+.132)/.915),z=PI*u+.26*pulse(t-last-.56);
            const o=heart("pearl",W*BX,H*BY+bob,m*(tall?.64:.80),turn+z,yaw+sin(PI*u)*.8);
            const [dx,dy]=tip(o);
            silk(g,m,t,"silver",[dx,dy,dx-o.s*.43*sin(o.turn),dy+o.s*.43*cos(o.turn),
              o.x+side*m*.35,o.y+.41*m*cos(o.turn),o.x+.2*m*sin(t),o.y+m*(tall ? .5:.9)*cos(o.turn)],.005);
            break;
          }
          case "help": {
            const s=m*(tall?.34:.44), x=W*(tall?.5:.225)+s*.061*sin(t*3), y=v.y-(tall?.25:.02)*H+bob+.05*m*(1-smooth((t-lift)/1.1));
            const u=smooth((age+.11)/.93),sep=(.849-.34*u)*s*(tall?.8:1);
            const a=heart("tide",x+s*.20,y-sep*.53,s*.94,.22+turn,yaw,.40+.60*smooth((t-first)/max(1,lift-first)),-.026);
            const b=heart("claret",x-s*.18,y+sep*.53,s,-.29+turn,-yaw,1,.038);
            silk(g,m,t,"red",[a.x,a.y+s*.35,a.x+s*.55,a.y+s*.96,b.x-s*.47,b.y+s*.828,b.x+s*.06,b.y+s*.29],.005);
            tail(g,m,t,b,"red",.8);break;
          }
          case "stubborn": {
            const h=m*(tall ? .24:.56)*(1-.3*kick),d=m*(tall?.40:.52),base=H*(tall ? .43:.90);
            const x=W*(tall?.5:.80)+.026*m*sin(t*2), y=base-h*.93-d*.1;
            shadow(g,x,base,.67*m,.53);
            add("coil","steel",x,base-h*.482,m*.46,0,.19*sway,.06,1,1,h/(m*.46));
            heart("claret",x,y,d,turn+.3*kick,yaw,.98,.088);break;
          }
          case "ramble": {
            const u=clamp((t-off)/away), [x,y,a]=way(u), s=m*(.25-.10*u), far=.30;
            if(u>0)for(let i=0;i<4;i++){const p=j=>way(max(0,u-far*(i+j/3)/4));const q=[p(0),p(1),p(2),p(3)].flatMap(c=>[c[0],c[1]]);silk(g,m,t,"red",q,.0055,i*2);}
            const o=heart("claret",x,y,s,u>0?a+PI*.5+.4:turn,u>0?.52*sin(5*t):yaw,.98-.6*u);
            if(!u)tail(g,m,t,o,"red",.5);break;
          }
          case "dusk": {
            const u=smooth(progress*1.5), y=H*(.232-.80*u)+bob, s=m*(tall ? .347:.30);
            const x=W*(.5+.043*sway);
            for(const d of [-1,1]) {
              const X=x+d*s*.418;
              const tie=heart(d<0?"tide":"honey",X,y+.04*s*d,s,turn-.21*d,yaw*.65,1,d*.03);
              silk(g,m,t,d<0?"ink":"gold",[...tip(tie),X+d*s*.027,y+s*.657,x-d*s*.19,y+s*.75,x,y+s*.764],.004);
            }
            // It goes down with a heartbeat, slower and slower, and then there's one more.
            const f=smooth((progress-.10)/.66), size=m*(.47-.07*f), Y=lerp(H*.60,H*.827-.073*m,f);
            const beat=k=>exp(-(((progress-k)*duration/.16)**2)), thump=[.2,.27,.35,.44,.54,.66,.86].reduce((s,k)=>s+beat(k)+.6*beat(k+.34/duration),0);
            shadow(g,W*.5,H*.82,size*1.53,.81);
            const o=heart("claret",W*.5,Y+bob*(1-f),size*(1+.035*thump),turn*(1-f)+f*.32,yaw*(1-f)*.67-.08*f,1-.988*f+.10*thump*f);
            o.pitch=.16+f*.874;o.lit=1-.20*f+.25*thump;
            const [tx,ty]=tip(o);
            silk(g,m,t,"red",[tx,ty,o.x+.48*size,H*.91,o.x+.64*size,H*.784,o.x+size*1.021,H*.827],.004);
            break;
          }
        }
        g.restore();g.save();
        expose(g,W,deep,t,objects.map(o=>seen(o,v,W,H)),m);
        look(g,v,W,H);
        for(const [x,y,r] of flares)wink(g,x,y,r);
        g.restore();
        if(key==="dusk"){
          g.save();g.globalAlpha=smooth((progress-.92)/.08);g.fillStyle="#090d11";g.fillRect(-W*.2,-deep*.2,W*1.4,deep*1.4);g.restore();
        }
      }
      function lyrics(g,t) { g.save();look(g,view(t),W,H);wordsOn(g,line,t,max(0,t-from),impulse(t),m,H);g.restore(); }
      const draw=(g,t)=>{art(g,t);lyrics(g,t);};
      return Object.assign(draw,{art,lyrics});
    };
  }


  /* ---------- The film ---------- */

  function script({ lines, duration }) {
    const shots = [], add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; if (prev && prev.until > s.from) prev.until = s.from; s.wipe = "cut"; s.thing = s.words.map((w) => w.text).join(" "); shots.push(s); }; // `thing`: get each of these ready beforehand
    const count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), LABEL = "No Other Heart";
    const wait = (from, until) => { const parts = [["alone", SUN], ["rise", CREAM], ["plenty", SUN]], n = Math.max(1, Math.round((until - from) / 6.6)); for (let k = 0; k < n; k++) { const [scene, way] = parts[nth("wait") % 3]; add({ from: from + ((until - from) * k) / n, until: from + ((until - from) * (k + 1)) / n, scene, way, words: [], label: LABEL, n: 0 }); } };
    // Whole lines again, however they arrived.
    const whole = []; lines.forEach((l, i) => { const prev = whole[whole.length - 1], key = l.line ?? i; if (!l.words.length) return; const words = l.words.map((w) => ({ ...w, act: undefined })); if (prev && prev.key === key) { prev.words[prev.words.length - 1].space = true; prev.words.push(...words); prev.end = l.end; } else whole.push({ key, words, end: l.end, label: l.label, chorus: l.chorus }); });
    const PLOT = [[/belongs? to/, "another", [BLUE, CREAM, NIGHT]], [/no other heart/, "others", [SUN, RED, NIGHT]], [/wrong/, "wrong", [BLUE], /^to$/i, "help"], [/stubborn/, "stubborn", [CREAM], /^rambl/i, "ramble"], [/sparkle/, "shine", [NIGHT], /^right$/i, "shine"], [/lover boy/, "lover", [SUN, BLUE], /^lover$/i, "lover"], [/lose/, "lose", [BLUE, CREAM]], [/\blow\b/, "low", [BLUE]], [/place to go/, "hop", [CREAM]], [/you down/, "down", [SUN]]];
    whole.forEach((l, i) => {
      const next = whole[i + 1], text = l.words.map((w) => w.text).join(" ").toLowerCase(), [, scene, ways, cut, then] = PLOT.find(([re]) => re.test(text)) || [0, "ask", [CREAM, BLUE, SUN]], start = l.words[0].start, k = cut ? l.words.findIndex((w, j) => j && cut.test(w.text)) : -1, way = ways[nth(`way ${scene}`) % ways.length];
      if (!i && start > 5) wait(0, start - 0.2);
      const until = next ? next.words[0].start - 0.2 : duration, base = { label: l.label, chorus: l.chorus }, show = (scene, words, from, until) => add({ ...base, from: Math.max(0, from), until, scene, way, words, n: nth(scene) });
      if (k > 0) { const at = l.words[k].start - 0.13; show(scene, l.words.slice(0, k), start - 0.2, at); show(then, l.words.slice(k), at, until); } else show(scene, l.words, start - 0.2, until);
      if (next && next.words[0].start - l.end > 7) wait(l.end + 1.8, next.words[0].start - 0.2);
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
