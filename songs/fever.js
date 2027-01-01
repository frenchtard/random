// Buckshot & fakemink • EAU DE FEVER
// The campaign catches the fever. All surfaces are drawn in short-edge units,
// centred on the camera. No network, footage, or history-dependent simulation.
Show.tailor(kit=>{
  "use strict";
  const {board,lerp,clamp,TAU}=kit, {sin,cos,abs,min,max,exp,PI,sqrt,pow,floor,round,hypot}=Math;
  const says=kit.says||(w=>w.sung??w.text);
  const split=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
  const chars=s=>split?Array.from(split.segment(s),v=>v.segment):Array.from(s);
  function rand(seed){let i=(seed|0)||1;return ()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296);}
  function ease(t){const q=clamp(t);return q*q*(3-2*q);}
  function at(g,x,y,angle,sx,sy,draw){g.save();g.translate(x,y);g.rotate(angle);g.scale(sx,sy);draw();g.restore();}
  function fade(g,a,draw){if(a<=0)return;g.save();g.globalAlpha*=clamp(a);draw();g.restore();}
  function clip(g,d,draw){g.save();g.clip(typeof d==="string"?new Path2D(d):d);draw();g.restore();}
  function stops(c,colors){colors.forEach((v,i)=>c.addColorStop(i/max(1,colors.length-1),v));return c;}
  function linear(g,x,y,u,v,...colors){return stops(g.createLinearGradient(x,y,u,v),colors);}
  function glow(g,x,y,r,...colors){return stops(g.createRadialGradient(x,y,0,x,y,max(.01,r)),colors);}
  function bar(g,x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h);}
  function paint(g,p,c,s,w=1){
    if(c){g.fillStyle=c;g.fill(p);}
    if(s&&w>0){g.strokeStyle=s;g.lineWidth=w;g.stroke(p);}
  }
  function path(g,d,...style){paint(g,typeof d==="string"?new Path2D(d):d,...style);}
  function oval(g,x,y,rx,ry,...style){const p=new Path2D();p.ellipse(x,y,abs(rx),abs(ry),0,0,TAU);paint(g,p,...style);}
  function panel(g,x,y,w,h,r,...style){const d=new Path2D();d.roundRect(x,y,w,h,r);paint(g,d,...style);}
  function sweep(g,z,...colors){const {W,H}=z;bar(g,-W,-H,2*W,2*H,linear(g,-W*.4,-H*.49,W*.22,H*.49,...colors));}
  const gold=(g,x,w)=>linear(g,x,0,x+w,0,"#391c0d","#b36119","#fff5b4","#e39322","#603105","#ffeb98","#fff","#a36910","#31111a");
  function pearl(g,x,y,r,ink="#4290a1"){
    oval(g,x+3,y+r*.24,r,r*.99,"#36011129");
    oval(g,x,y,r,r,glow(g,x-r*.28,y-r*.33,1.36*r,"#ffffffbd","#fbffff36",ink+"46",ink+"94","#ffffffd8"),"#ffffff81",r*.049);
    oval(g,x-r*.32,y-r*.47,r*.21,r*.125,"#fff");
    oval(g,x+r*.23,y+r*.69,r*.33,r*.096,"#ffffffc4");
  }
  function glint(g,x,y,r,angle=.12){
    at(g,x,y,angle,r,r,()=>{
      oval(g,0,0,1.45,1.45,glow(g,0,0,1.4,"#fff","#fff4","#fff0"));
      path(g,"M-1 0Q-.045 -.035 0 -1.23Q.027 -.04 1 0Q.045 .032 0 1.24Q-.032 .045 -1 0","#fff");
    });
  }
  function fracture(g,x,y,len,ratio=1,ink="#ffffffc9"){
    const dice=rand(454);
    for(let i=0;i<8;i++){
      const a=i*TAU/8+dice()*.6, f=len*(.55+dice()*.45);
      at(g,x,y,a,1,1,()=>{
        let d="M0 0";
        for(let j=1;j<=9;j++){
          const X=f*j/9,Y=(dice()-.5)*f*.12;
          if(j<9*ratio)d+="L"+X+" "+Y;
          if(j%3===0&&j<ratio*8)path(g,"M"+X+" "+Y+"l"+(f*.19)+" "+f*(.37*dice()-.2),null,ink,1.3);
        }
        path(g,d,null,"#22557059",5);path(g,d,null,ink,2.4);
      });
    }
  }
  let speck;
  function paperGrain(g,z){
    if(!speck){
      speck=board(172,172);const c=speck.getContext("2d"),r=rand(162);
      for(let j=0;j<8000;j++)bar(c,floor(172*r()),floor(172*r()),1,1,j%2?"#1a00131b":"#ffffff34");
    }
    fade(g,.48,()=>bar(g,-z.W,-z.H,2*z.W,2*z.H,g.createPattern(speck,"repeat")));
  }
  function mast(g,x,y,w,ink="#17121e"){
    g.save();g.font='200px "bodoni", Georgia, serif';g.textAlign="center";g.textBaseline="middle";
    const m=g.measureText("FEVER").width;
    at(g,x,y,0,w/m,w/m,()=>{g.fillStyle=ink;g.fillText("FEVER",0,0);});g.restore();
  }

  // Material type. Only metrics and the attachment points of individual fibres
  // are cached. Every glyph is drawn live from the current Studio spelling.
  const materialNames=["syrup","fur","stitch","chrome","ice","flash","smoke","print"];
  const seals=new Map();
  function seams(face,c,advance){
    const id=face+"/"+c;
    if(seals.has(id))return seals.get(id);
    const w=round(advance*.48+40),h=112;
    const g=board(w,h).getContext("2d",{willReadFrequently:true}),points=[];
    if(!g.getImageData)return points;
    g.scale(.48,.48);g.font=face;g.textAlign="center";g.fillText(c,w/.96,165);
    const d=g.getImageData(0,0,w,h).data;
    for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){
      const n=(j*w+i)*4+3;
      if(d[n]>128&&(d[n+4]<128||d[n-4]<128||d[n-4*w]<128||d[n+4*w]<128))
        points.push([(i-w/2)/.48,j/.48-165]);
    }
    if(seals.size>220)seals.clear();
    seals.set(id,points);return points;
  }
  function fitWords(words,boundaries=[]){
    const saved=new Map(),measure=board(1,1).getContext("2d");
    function pack(font,w,h){
      const id=font+"_"+round(16*w/h);
      if(saved.has(id))return saved.get(id);
      const face='160px "'+font+'", "any100", sans-serif';
      measure.font=face;
      let join=false;
      const units=[];
      for(const word of words){
        const s=says(word);
        const unit=join&&!boundaries.includes(word)&&units.length?units.pop():{a:[],span:0};
        const together=/[\u0590-\u109f\u1780-\u17ff\u200d]/.test(s)||(font==="pinyon"&&!word.over&&!word.run);
        const seq=together?[s]:chars(s);
        for(let i=0;i<seq.length;i++){
          const c=seq[i],m=measure.measureText(c),advance=m.width;
          unit.a.push({c,advance,x:unit.span+advance/2,up:m.actualBoundingBoxAscent||115,
            down:m.actualBoundingBoxDescent||0,left:unit.span-(m.actualBoundingBoxLeft||0),
            right:unit.span+(m.actualBoundingBoxRight||advance),time:word.start+(kit.lag?kit.lag(word,i):0)});
          unit.span+=advance+(font==="bodoni"?-.7:font==="sixcaps"?5:1);
        }
        if(unit.a.length)units.push(unit);
        join=word.space===false;
      }
      const total=units.reduce((s,v)=>s+v.span+39,0);
      let best;
      for(let N=1;N<=min(5,units.length);N++){
        const avg=total/N,rows=[];let row;
        units.forEach((v,i)=>{
          const remaining=units.length-i,need=N-rows.length;
          if(!row||(need>0&&remaining>=need&&(remaining===need||row.span+.46*v.span>avg))){
            row={lo:0,hi:0,a:[],span:0,up:0,down:0};rows.push(row);
          }
          if(row.a.length)row.span+=39;
          for(const d of v.a){
            row.lo=min(row.lo,row.span+d.left);row.hi=max(row.hi,row.span+d.right);row.up=max(row.up,d.up);row.down=max(row.down,d.down);
            row.a.push({...d,x:row.span+d.x});
          }
          row.span+=v.span;
        });
        const height=rows.reduce((s,r)=>s+r.up+r.down+23,0)-23;
        const width=max(1,...rows.map(r=>r.hi-r.lo));
        const score=min(w/width,h/max(1,height))*(1-.025*N);
        if(!best||score>best.score)best={rows,height,width,score,face};
      }
      if(saved.size>18)saved.clear();
      saved.set(id,best);return best;
    }
    return function inscribe(g,z,opt){
      const {x=0,y=0,w=z.W*.78,h=z.H*.31,mat="print",font="bodoni",angle=0,wave=0,bend=0,ink="#22141b",edge}=opt;
      if(!(w>0&&h>0)||!words.length)return;
      const b=pack(font,w,h);
      if(!b)return;
      const {t,k,ice,heat,wear,u}=z;
      const sy=min(h/max(1,b.height),w/b.width*(font==="pinyon"?1.07:1.55));
      const vertical=min(1,h/(sy*b.height+abs(bend)*1.5+abs(wave)*2+18*heat));
      at(g,x,y,angle,.946,vertical*.934,()=>{
        let yy=-b.height*.5;
        g.font=b.face;g.textAlign="center";g.textBaseline="alphabetic";g.lineJoin="round";
        for(const row of b.rows){
          yy+=row.up;
          const sx=min(w/max(1,row.hi-row.lo),sy*(font==="pinyon"?1.11:1.45));
          const center=(row.lo+row.hi)*.5;
          for(const a of row.a){
            const elapsed=t-a.time;
            if(elapsed<0)continue;
            const X=(a.x-center)*sx,f=2*X/w,H=exp(-elapsed*13),pick=sin(t*3+f*3);
            const drop=(mat==="syrup"?-27*H+9*pick:mat==="smoke"?13-26*ease(elapsed):0);
            const dy=bend*(f*f-.35)+wave*pick+heat*8*sin(t*4+f*7)+drop;
            // Keep the live ink on the surface as the jersey stretches or as
            // lettering sinks through the meniscus.
            const drag=mat==="syrup"?5*sin(3*t+f*7)*ease(elapsed*3):0;
            const tilt=(.004*bend*f+.00095*wave*cos(f*3+t*3))*(1-ice)+ice*H*.07*(f<0?1:-1);
            const stretch=1+H*(ice>.5 ? .026:.09)+heat*.064*sin(f*9+2*t);
            at(g,X+drag,yy*sy+dy,tilt,sx,sy*stretch,()=>{
              const down=a.down,top=-a.up;
              const stroke=(color,width,x=0,y=0)=>{g.strokeStyle=color;g.lineWidth=width;g.strokeText(a.c,x,y);};
              let fill=ink;
              if(mat==="chrome"){
                const q=18*sin(t*2+f*1.5);
                fill=linear(g,0,top-18+q,2,down+28+q,"#1b111d","#e5e3ff","#fff","#9696aa","#261227","#674353","#f4cd9d","#fff","#654758");
                stroke("#190622ac",12,5,8);stroke(edge||"#fff3da",9);stroke("#fff5d8",2.3);
              }else if(mat==="syrup"){
                fill=linear(g,0,top,0,down,ink,"#fff9e2",ink,"#f6a997");
                stroke("#5e0819",16,1,7);stroke(edge||"#981325",8);stroke("#ffe8c9",3,-1,-1);
              }else if(mat==="ice"){
                fill=linear(g,0,top,0,down+4,ink,"#293e50","#151021","#66302f");
                stroke(edge||"#fdffff",7);stroke("#15202b",1.3);
              }else if(mat==="flash"){
                fill=elapsed<.12?"#fff":ink;stroke(edge||"#fff",9);stroke("#262527",1);
              }else if(mat==="smoke"){
                stroke(edge||"#ffffff5e",13);stroke("#ffffff57",6);
              }else if(mat==="stitch"){
                stroke(edge||"#ffffffca",11,1,2);stroke(ink,2.1);
              }else if(mat==="fur"){
                stroke(edge||"#752446",12);stroke(ink,6);
              }else if(edge)stroke(edge,4);
              if(ice>.28){
                stroke("#ffffffbd",3.1,1,-1);
                const r=sin(a.x*47);
                path(g,"M"+(-a.advance*.24)+" "+(top*.29)+"l"+(12*r)+" 12l-3 9",null,"#ffffffbd",2.2);
              }
              g.fillStyle=fill;g.fillText(a.c,0,0);
              if(mat==="syrup"){
                const h=top*(.43+.06*sin(t*4+f*8));
                clip(g,"M-"+(a.advance*.59)+" "+h+"h"+(1.18*a.advance)+"v"+(-h+down)+"h-"+(1.18*a.advance)+"Z",()=>{
                  g.fillStyle="#ffdab4";g.fillText(a.c,4*sin(5*t+f*4),1);
                });
              }
              if(mat==="fur"||mat==="stitch"){
                const p=seams(b.face,a.c,a.advance),fur=mat==="fur";
                for(let j=0;j<p.length;j+=fur?3:6){
                  const [a,b]=p[j],q=sin(j*179.53),len=fur?(7+q*4)*(1-.66*k):3;
                  const d=new Path2D();d.moveTo(a,b);d.lineTo(a+len*(.6*sin(t*4+j)+heat),b+(fur?-1:1)*len);
                  paint(g,d,null,j%2===0?ink:"#fff9",fur?1.14:1.36);
                }
              }
              if(heat>.08&&a.advance>16){
                const len=heat*(11+12*(1+sin(t*3+f*13)));
                bar(g,-3,down-4,5,len,ink);oval(g,0,down+len-5,3.8,6,ink);
              }
              if(wear>.43)bar(g,-a.advance*.47,top*.37,a.advance*.95,1.3,"#fff9eb6b");
            });
          }
          yy+=row.down+23;
        }
      });
    };
  }

  // A hollow scalloped flask. The stopper is a tilted lozenge of coral glass
  // on a fluted gold collar. The flat face will also be the press plate.
  function flask(g,z,mark,empty=false){
    const {ice,heat,k,t,u}=z,rng=rand(886),b=92*heat*(.4+u*.6);
    const edge=-288+486*u+43*sin(t*2)+76*k-291*heat+410*ice;
    const body="M-91 -263C-182 -207 -348 -287 -388 -129Q-408 -56 -361 24C-303 102 -462 253 -337 372Q-286 410 -140 394Q-80 388 0 412Q68 424 167 394Q"+(404+b)+" 408 "+(368+b)+" "+(203+b)+"C354 98 307 82 366 -35Q425 -190 281 -231C215 -249 144 -221 88 -263Z";
    const lip="M-84 -227Q-138 -190 -279 -194Q-392 -163 -328 -34C-271 89 -376 201 -317 317Q-266 373 -150 344Q-46 365 44 367L244 349Q"+(330+b)+" 338 "+(325+b)+" "+(218+b)+"C291 93 277 19 338 -99Q338 -193 252 -194Q117 -189 84 -227Z";
    const line=linear(g,-380,-100,390,31,"#255064","#fff","#5d9bb4","#f6ffff","#fffbec","#fc7347","#671322","#ffbd87","#fff","#772519");
    at(g,48,53,.01,1,1,()=>path(g,body,"#3e112f66"));
    path(g,body,line,"#242b3b",5);
    clip(g,body,()=>{
      for(let j=0;j<13;j++)at(g,0,6,0,1-j*.009,1-j*.01,()=>path(g,body,null,j%4?"#fff4":"#04052a4d",j%4?1:6));
      path(g,lip,linear(g,-90,-205,88,398,"#addde9","#ffffff","#7fb6cf","#e3eff8","#83a3b8"),"#fff",8);
      clip(g,lip,()=>{
        if(!empty){
          const level=-152+25*sin(2*t)+b;
          bar(g,-460,level,990,710,linear(g,-372,42,392,88,"#9f1134","#fa3b29","#ff7042","#ff391e","#fb2314","#930512"));
          oval(g,0,level,367,28,linear(g,-370,0,370,0,"#ff3618","#ffe689","#ff8562","#ff4726","#ffbea3"),"#ffe0ba",4);
          for(let j=0;j<56;j++){
            const x=rng()*685-342,y=level+12+(490*rng()+t*(4+rng()*28))%465;
            pearl(g,x,y,1+rng()**4*9,"#7f120b");
          }
        }
        // Soft frost front with a broken, crystalline boundary.
        if(!empty) {
          let cut="M-512 -320L"+edge+" -320";
          for(let j=-319;j<=460;j+=11)cut+="L"+(edge+21*sin(j*.018+t)+27*rng())+" "+j;
          cut+="H-512Z";
          clip(g,cut,()=>{
            bar(g,-482,-339,1125,811,linear(g,-130,-188,153,372,"#5daacd","#e1feff","#ace3ec","#87bdd0","#eefaff"));
            for(let j=0;j<140;j++){
              const x=rng()*780-390,y=rng()*662-243;
              path(g,"M"+x+" "+y+"l"+(rng()*78)+" "+(-rng()*92)+"l"+(rng()*20)+" 44Z",j%2?"#ffffff38":"#117a9a16");
            }
          });
          path(g,cut,null,"#ffffffb0",5);
          // Palm and fingertips fog the reverse of the face.
          fade(g,ease(u*2.7)*.69*(1-ice*.83),()=>at(g,137,123,-.27,1,1,()=>{
            const smudge=glow(g,0,0,150,"#fffcad","#ffa456bb","#ff5e3a00");
            oval(g,0,0,149,150,smudge);
            for(let j=-2;j<3;j++)at(g,j*56,-99+10*j*j,j*.19,1,1,()=>{
              at(g,0,-58,0,.32,1,()=>oval(g,0,0,97,108,glow(g,0,0,101,"#fff8bc","#ffbb78ac","#ffbf6a00")));
            });
          }));
        }
        path(g,"M-36 -313Q9 -162 -17 33T-82 390",null,"#5d293228",15);
        path(g,"M-36 -313Q9 -162 -17 33T-82 390",null,"#fffdde62",6);
        for(let i=0;i<2;i++){
          const x=-381+i*682;
          path(g,"M"+x+" -258q77 224 3 394t21 262l51 -22q-35 -91 0 -231t-15 -426Z","#fff7");
        }
      });
      path(g,"M-352 -53C-394 -204 -258 -221 -168 -209Q-310 -188 -352 -53M-346 145Q-389 306 -271 356L-326 311Z","#fff");
      path(g,"M297 -207Q373 -151 349 -80M345 169Q400 344 219 363M-144 376Q31 415 168 371",null,"#fffdf3",9);
    });
    bar(g,-85,-352,170,102,gold(g,-85,170));
    for(let i=0;i<39;i++)bar(g,-82+i*4.25,-304,1.35,47,i%2?"#ffffffc0":"#460800aa");
    for(let j=0;j<2;j++)panel(g,-102,-319+j*56,204,14,7,gold(g,-101,202),"#663932",2);
    at(g,-8,-373,-.158-.03*sin(t*2)+heat*.17,1,1,()=>{
      panel(g,-200,-65,400,128,64,linear(g,0,-65,7,67,"#931127","#ff5832","#ff160e","#a6000f","#4f001b","#ff5333"),"#680816",4);
      panel(g,-184,-54,357,71,40,linear(g,-154,0,168,0,"#ff9b7f","#ff4c2b","#ff3f1c","#d70a17"));
      oval(g,-85,-40,79,6,"#fff6db");oval(g,-161,-25,11,7,"#fff");
      path(g,"M117 -49Q214 -19 155 32",null,"#ffafa3",5);
      glint(g,-132,-40,33);
    });
    if(mark)mast(g,0,63,526,"#290f21");
  }
  function bottle(g,z){
    const {W,H,tall,t,u,k,heat,ice,art}=z;
    const intro=z.key==="intro", reveal=intro?ease((u-.17)/.81):1;
    const s=(tall?1.12:1.04)*(1+.12*(1-u)+5.2*(1-reveal)**2);
    const a=lerp(-.34,-.065,reveal)+.052*sin(t*1.98)+heat*.09;
    const bx=-(1-reveal)*s*(-196),by=-(1-reveal)*s*lerp(2,98,ease(u*2.7))+H*(tall ? .04:.02);
    if(art){
      sweep(g,z,"#83c8d8","#eefeff","#b7e9f4","#76bace");
      path(g,"M"+(-W)+" "+H*.18+"L"+W+" "+(-H*.27)+"V"+H+"H"+(-W)+"Z","#ffffff29");
      oval(g,110,392*s,551*s,98*s,glow(g,77,360*s,542*s,"#66153991","#d21e2847","#e16b2100"));
    }
    at(g,bx,by,a,s,s*(1-.12*heat*u),()=>{
      if(art){
        fade(g,ice,()=>{
          path(g,"M-471 -408L-362 -478L418 -467L480 -338L446 421L-418 467L-472 377Z",linear(g,-442,0,453,152,"#76aebd","#ecfffe","#a2dbf4","#fff","#719ab3"),"#fff",9);
          path(g,"M-450 -399L-343 -433L389 -439L-280 -293Z","#fff9");
        });
        flask(g,z,false);
        if(intro)fade(g,ease((u-.035)/.29),()=>mast(g,0,63,526,"#290f21"));
      }
      z.say({x:0,y:73,w:583,h:369,mat:"ice",font:"bodoni",ink:"#24111a",edge:"#fff8df",wave:heat*8,bend:12*heat});
      if(!art)return;
      const dice=rand(482);
      for(let i=0;i<84;i++){
        const x=dice()*630-315,y=-177+((dice()*509+t*(i%9===1?52:1)*(1-ice))%509);
        if(abs(x)>213||abs(y-66)>142||i%12===0)pearl(g,x,y,dice()**3*16+2);
      }
      glint(g,-324,-182,40+29*sin(4*t));
      glint(g,302,325,42+32*k);
      if(intro){
        const q=ease(u*1.62),y=-24+242*q;
        path(g,"M-201 -28Q-207 9 -198 "+y,null,"#eaffff99",17);
        pearl(g,-198,y,5+23*ease(u*7));
      }
      fade(g,ice,()=>{
        path(g,"M-464 -404L-430 432L-348 351L-366 -274L113 -455L-366 -458Z","#e8ffffa3");
        path(g,"M430 -380L321 298L16 427L434 415Z","#e8ffffbe");
        fracture(g,-262,231,342,.6+u*.38);
        fracture(g,361,-231,181,u);
      });
      fade(g,heat,()=>{
        for(let i=0;i<5;i++){
          const x=-262+i*125,y=361+138*(.5+.5*sin(2*t+i));
          path(g,"M"+(x-22)+" 370Q"+x+" 400 "+(x-9)+" "+y+"q8 29 18 0L"+(x+17)+" 369",linear(g,x-21,0,x+18,0,"#87202e","#ff5930","#ffc77a","#ff4119"));
        }
      });
    });
  }

  function pour(g,z){
    const {W,H,tall,t,u,k,heat,ice,art}=z;
    const rx=min(W*.47,736), top=-H*.5;
    const level=H*(.39-.68*ease(.08+u*.88)-heat*.26*u)+k*18;
    const x0=-rx*.17+rx*.31*sin(t*2),jet=q=>x0*(1-.55*q)+36*sin(4*q+t*4)*(1-ice);
    function ribbon(front){
      const pts=new Path2D();
      for(let j=0;j<=88;j++){
        const q=j/88,x=2*rx*q-rx;
        const y=level+sin(x*.013+t*5)*13*(1-ice)+sin(x*.043-t*6)*(5+k*17)-exp(-(((x-jet(1))/113)**2))*(28+k*30)+(front?28:-2);
        pts.lineTo(x,y);
      }
      pts.lineTo(rx,H);pts.lineTo(-rx,H);pts.closePath();
      paint(g,pts,front?linear(g,0,level,0,level+H*.41,"#ff436133","#a900293b","#42052627"):linear(g,-rx*.64,level,rx*.26,level+H*.67,"#ff2342","#99001f","#520014","#260118","#62001d"),"#ffb1b8",4);
    }
    function foam(front) {
      const r=rand(front?94:126),N=front?95:168;
      for(let i=0;i<N;i++){
        const x=(r()*2-1)*rx,s=(2+pow(r(),2)*24)*(1+heat*.66);
        if(front&&abs(x)<rx*.65&&i%10!==1)continue;
        const y=level+(front?16:-19)+sin(t*4+.014*x)*13-r()**3*(40+heat*105)-k*16;
        oval(g,x,y,s,s*.85,glow(g,x-s*.3,y-s*.28,s*1.28,"#fff9e9","#ffced1","#ff90aa","#db2347","#ffecde"),"#fff9df94",1.3);
      }
    }
    if(art){
      sweep(g,z,"#7c001d","#ec0032","#ff3347","#b6002b");
      at(g,-23,18,-.034,1,1,()=>{
        panel(g,-rx,top-125,2*rx,H+260,168,linear(g,-rx,0,rx,0,"#3e0019","#de0730","#ff5163","#e30425","#ff494b","#9a0029","#440014"),"#ffced6",9);
      });
      const bottom=lerp(level+10,top+H*.32,ice), d=bottom-top+54;
      const syrup=linear(g,x0-100,0,x0+100,0,"#ff8b89","#730520","#260011","#630019","#230311","#f23547","#fff4d2");
      for(let i=-1;i<=1;i++){
        const D=new Path2D();
        for(let j=0;j<=54;j++){
          const q=j/54, x=jet(q)+i*59*(1-.46*q)+ice*(q>.63?128*ease((u-.39)*4):0);
          D.lineTo(x,top-54+d*q+ice*(q>.63?91*ease((u-.39)*4):0));
        }
        if(i===0&&ice>.25) {
          const y=top+d*.63-51;
          clip(g,"M-980 "+(y-5)+"H980V-4000H-980ZM-980 "+(y+18+ice*53*u)+"H980V4000H-980Z",()=>paint(g,D,null,syrup,108));
          continue;
        }
        paint(g,D,null,i===0?syrup:i<0?"#ffeacc":"#480018",i===0?109:9);
      }
      if(ice>.2)fracture(g,jet(.61),top+d*.61-54,108,u*1.8);
      ribbon(false);foam(false);
      for(let j=0;j<68;j++) {
        const x=rx*sin(j*77.1)+13*sin(t+j),q=(j*.137+t*(.16+.018*(j%9))*(1-ice))%1;
        pearl(g,x,lerp(H*.53,level,q),3+j%19,"#540016");
      }
    }
    const y=max(-H*.253,min(H*.239,level+H*(u*.26-.113)));
    z.say({x:0,y,w:1.55*rx,h:min(H*.335,484),mat:"syrup",font:"any100",ink:"#ffeed1",edge:"#4b031d",wave:18+13*k,bend:28*sin(t*2)});
    if(art){
      ribbon(true);foam(true);
      for(let j=0;j<19;j++){
        const a=t*3.4+j,q=(j*.117+t*(1-ice)*.63)%1;
        const x=jet(1)+(j%2?1:-1)*q*(110+26*j),y=level-57-(111+8*j+heat*123)*4*q*(1-q);
        pearl(g,x,y,6+15*(.5+.5*sin(a)),"#9d0024");
      }
      for(const i of [-1,1])at(g,rx*i,0,0,i,1,()=>{
        bar(g,-88,top,130,H,linear(g,-88,0,42,0,"#fff0","#fff8","#5000178a","#ffe2e747","#fff","#d40021"));
        panel(g,-116,top+43,13,H*.53,7,"#fffc");
        panel(g,-148,H*.32,9,H*.24,5,"#ffdcdd9c");
      });
      fade(g,heat*ease((u-.72)/.28),()=>{bar(g,-W,-H,W*2,H*2,"#a60022");foam(true);});
    }
  }

  // Cashmere: a single reusable combed pelt, with a second layer of moving guard hairs.
  function mink(g,z) {
    const {W,H,t,k,ice,heat,age,tall}=z, w=W/2,h=H/2;
    const sway=sin(2.3*t)*(1-ice*.85), S=tall?1.13:min(1.34,W/1150);
    const cy=tall?-H*.126:-92, tx=sin(t*1.6)*23, roll=-.083+.045*sway+.083*k;
    const by=tall ? .224*H:248, bw=min(W*.79,1230), bh=tall?min(.275*H,426):268;
    const mauve="#52254f", cream="#fffbf3", lavender="#a789bd";
    const pelt=()=>{
      if(mink.pelt)return mink.pelt;
      const c=board(1000,800), p=c.getContext("2d"), r=rand(1934);
      p.translate(500,400);p.scale(1.25,1.25);
      oval(p,0,0,336,244,glow(p,-74,-95,342,"#fffdf9","#fff9ed","#e5d3d9","#ac8da9"));
      p.lineCap="round";
      for(let j=0;j<31000;j++){
        const a=TAU*r(),b=sqrt(r()),x=334*cos(a)*b,y=241*sin(a)*b;
        const q=.7*sin(x*.034+y*.02)+.42*sin(y*.102+x*.052);
        const dir=Math.atan2(y+51,x)+.24*q+.67*(r()-.5), l=(9+r()**3*35)*(.85+.36*b);
        const value=.55+.23*r()-.22*(x*.0016+y*.003)-.19*b*b+.28*(r()-.5)+.055*q;
        p.strokeStyle=value<.21?"#77527274":value<.33?"#a27e9e9c":value<.45?"#c5aabb96":value<.55?"#ead8d5be":value<.68?"#fff1e0cf":"#fffefce8";
        p.lineWidth=j<9400?2.45:.46+r()*.94;
        p.beginPath();p.moveTo(x,y);
        p.quadraticCurveTo(x+.62*l*cos(dir+.24),y+.62*l*sin(dir+.24),x+l*cos(dir),y+l*sin(dir));p.stroke();
      }
      return mink.pelt=c;
    };
    function fluff(x,y,a,sx,sy){
      at(g,x,y,a,sx,sy,()=>g.drawImage(pelt(),-400,-320,800,640));
    }
    function satin(x,y,a,sx,sy) {
      at(g,x,y,a,sx,sy,()=>{
        const D="M0 0 C54 -30 147 -132 189 -67 Q249 0 196 77 C166 121 51 9 0 13Z";
        path(g,D,linear(g,0,-103,24,90,"#684478","#bc9cdf","#fff3ff","#a980d0","#715091","#e3bdfb","#a685ce"),"#8a629d",2);
        clip(g,D,()=>{
          path(g,"M-5 4Q113 -70 188 -57Q106 -51 4 14",linear(g,15,0,184,-43,"#704477","#f4e3ff","#b490c5"));
          path(g,"M-5 10Q147 7 211 81Q161 37 25 6",linear(g,0,0,135,0,"#66457f","#fffaff"));
          path(g,"M170 -82 Q113 23 201 78 Q159 10 170 -82","#573b7040");
        });
        path(g,"M7 3 C53 -29 145 -122 187 -65",null,"#ffecff",4);
      });
    }
    if(z.art){
      bar(g,-w,-h,W,H,linear(g,-w,-h,w,h,"#ffd7e1","#f5b5ce","#ffcfda","#e99bb2"));
      for(const d of [-1,1]) at(g,0,0,d*.12,d,1,()=>{
        path(g,"M"+(.19*W)+" "+(-H)+" Q"+(.12*W)+" 0 "+(.56*W)+" "+H+" L"+W+" "+H+" V"+(-H)+"Z",linear(g,.18*W,0,.62*W,-.2*H,"#9f44610d","#fffafe63","#fabbcf11","#b1356522"));
      });
      oval(g,50,cy+96,w*.85,h*1.3,glow(g,100,cy+77,w*.75,"#7f1948be","#8c245358","#74214600"));
      if(tall)fluff(0,H*.074,-.07,1.04,H/1420);
      fluff(0,by+146,.02,bw/535,1.76);
      if(tall)at(g,tx*.46,H*.059+11*sway,roll*.52,1,1,()=>{
        const d="M-272 -42 Q-14 -7 270 -57L282 16Q-24 64 -277 30Z";
        path(g,d,linear(g,0,-58,7,48,"#462544","#9667af","#debef1","#b588ce","#6c3e80","#e6c6fd"),"#713d7a",3);
        path(g,"M-255 -36 Q6 -2 257 -49",null,"#f9e4ff",3);
        at(g,-23,14,.12*sway,.79,.79,()=>{
          for(const d of [-1,1]) {
            at(g,0,9,d*.17,d,1,()=>{
              path(g,"M0 -3Q55 95 121 132L71 128L57 167Q16 90 0 0",linear(g,2,61,97,36,"#9060af","#ebceff","#825496"));
            });
            satin(0,0,d*.12,d,1);
          }
          oval(g,0,5,35,45,linear(g,-30,3,33,1,"#613869","#efcfff","#ffeaff","#b487ca","#5f3875"));
        });
      });
      at(g,tx,cy,roll,S,S,()=>{
        for(const d of [-1,1]) {
          const a=d*(.49+.15*sway+.16*k+.46*heat);
          at(g,158*d,-121,a,1,1,()=>{
            fluff(0,-231,0,.31,1.05);
            oval(g,0,-227,66,201,linear(g,-67,0,75,0,"#fff9ee","#b07a9c","#faafbf","#ffd3dc","#fa91ab","#fff7eb"));
            oval(g,-8,-237,32,158,glow(g,0,-224,165,"#df6e90","#f5a1bc00"));
          });
        }
        fluff(17,12,0,1.01,1.03);
        fluff(-6,-4,0,1,1+.019*sway-.027*k);
        const r=rand(272);
        for(let i=0;i<404;i++){
          const a=r()*TAU,x=337*cos(a),y=242*sin(a);
          const hit=k*exp(-abs(x*S-z.x)/205), j=a+.16*sin(a*12+3*t)+.64*hit;
          const l=(18+27*r()+ice*36+heat*18)*(1-.5*hit);
          const dx=l*cos(j)*(1-.76*heat),dy=l*(sin(j)+heat*.97);
          g.beginPath();g.moveTo(x-3,y-3);g.quadraticCurveTo(x+.53*dx-4,y+.3*dy+8*sway,x+dx,y+dy);
          g.lineWidth=.6+r()*1.25+ice*2;g.strokeStyle=ice>.5?"#e6faffbb":i%3?"#fffaedf0":"#b493b07a";g.stroke();
        }
        for(const d of [-1,1]){
          const x=d*168,y=-30+d*5;
          oval(g,x,y,102,92,glow(g,x,y,93,"#381737cf","#82526a6a","#7f325300"));
          if(d<0){
            oval(g,x,y,65,66,linear(g,x-60,y-63,x+35,y+65,"#efeaf7","#947192","#26152a","#efa9b8","#441f3a"));
            oval(g,x,y-2,56,57,glow(g,x+28,y+34,99,"#d04f75","#59223f","#130d1d","#362837"));
            oval(g,x-11+7*sway,y-4,38,43,"#110d14");
            oval(g,x-18,y-25,17,13,"#fffefa");oval(g,x+9,y-13,6,6,"white");
            path(g,"M-206 -33Q-204 -65 -169 -76",null,"#ffffffa8",3);
          }else{
            oval(g,x,y,62,62,linear(g,100,-77,212,27,"#dfb6fe","#39203f","#714169","#1c1122"));
            oval(g,x,y,48,48,"#462540","#f9d1ff",3);
            for(const i of [-1,1]){
              const q="M"+(x-28)+" "+(y-28*i)+"L"+(x+28)+" "+(y+28*i);
              path(g,q,null,"#220c25",15);path(g,q,null,"#f8acd6",10);
              path(g,q,null,"#ffe7ed",3);
            }
            path(g,"M199 5 Q234 11 222 64 Q212 91 261 "+(98+sway*17),null,"#79304c",3);
          }
        }
        fluff(-43,72,-.16,.244,.24);fluff(43,72,.16,.244,.24);
        path(g,"M-42 14 Q-39 -2 0 2 Q60 0 39 22 Q8 64 -6 52 Q-37 33 -42 14",linear(g,0,2,2,54,"#fceafa","#d891b2","#874565","#49223e"));
        oval(g,-16,11,12,4,"#ffffff");
        path(g,"M0 52L0 71 Q-29 94 -43 78 M0 71Q22 88 43 75",null,mauve,4);
        if(heat>0)fade(g,heat,()=>{
          path(g,"M-91 -246 Q-130 -169 -70 -117 Q-117 -158 -53 -246","#a16075","#6d2b4d",3);
          for(let j=0;j<9;j++)fluff(-92+21*sin(j),-193+23*cos(j*3),0,.087,.08);
          for(let j=0;j<8;j++)path(g,"M"+(-118+3*j)+" "+(-232+14*j)+"l"+(57-5*j)+" -9",null,cream,3);
        });
        at(g,-258,-164,.29+.053*sway,.57,.57,()=>{satin(0,0,.26,1,1);satin(0,0,-.04,-1,1);oval(g,0,4,34,41,linear(g,-32,0,29,0,mauve,lavender,"#fff4fc",lavender,mauve));});
      });
    }
    z.say({x:0,y:by,w:bw,h:bh,font:"any125",mat:"fur",ink:"#713376",edge:"#fff7ee",bend:20+8*sway,wave:8+14*k,angle:-.049});
    if(z.art) {
      for(const d of [-1,1]){
        const v=by+.5*bh+64+15*d*sway-20*k;
        fluff(d*(.484*bw),v,-d*.38,.41,.42);
      }
      const dx=tx-199*S,dy=cy+19*S+(heat*81+17)*z.u;
      oval(g,dx,dy,13,18,glow(g,dx-3,dy-9,24,"#ffffff","#ffd3eb","#913960","#ffefee"),"#831944",1.3);
      oval(g,dx-3,dy-8,3,5,cream);
    }
  }

  // A jersey stretched across the lens. One shared jacquard tile makes the
  // capillary edge and the shaded side of each fold read as the same cloth.
  function tee(g,z) {
    const {W,H,t,u,tall,k,heat,ice}=z,w=W/2,h=H/2;
    const red="#d6001c", milk="#f5f2eb", thread="#ada599", wet="#8f0016";
    const slack=(1-ice*.85)*(.5+.5*cos(u*TAU)+.56*heat);
    const tug=sin(t*3)*slack, roll=-.063+.031*tug-.045*k;
    const py=H*(tall ? .102:.119)+26*tug-27*k+u*u*heat*60;
    const fw=min(W*.81,1650), fh=min(H*.445,tall?580:425);
    const warp=slack*32-35*k, ox=-fw*.252+18*tug,oy=py-fh*.255+24*k;
    const burst=max(0,(u-.055)/.945), R=(6+193*sqrt(burst)+heat*85)*(1-.46*ice);
    function rib() {
      if(!tee.rib){
        const c=board(144,144),p=c.getContext("2d"),r=rand(771);
        for(let i=-1;i<=19;i++){
          for(let j=-1;j<=13;j++){
            const x=8*i,y=j*12;
            p.strokeStyle="rgba(68,53,43,"+(.045+.047*r())+")";p.lineWidth=1.6;
            p.beginPath();p.moveTo(x,y);p.quadraticCurveTo(x,y+5,x+4,y+12);p.quadraticCurveTo(x+8,y+5,x+8,y);p.stroke();
            p.strokeStyle="#ffffff78";p.beginPath();p.moveTo(x+2,y);p.lineTo(x+4,y+7);p.stroke();
          }
        }
        tee.rib=c;
      }
      return g.createPattern(tee.rib,"repeat");
    }
    function fold(x,y,a,s,long,front){
      at(g,x,y,a,1,1,()=>{
        const d="M0 "+(-long)+" Q"+(-s*1.14)+" "+(-long*.18)+" "+(-s*.65)+" 0 Q"+(-s*.21)+" "+(long*.4)+" "+(-s*1.34)+" "+long+" Q"+(s*1.1)+" "+(long*.33)+" "+(s*.74)+" "+(-long*.02)+" Q"+(.12*s)+" "+(-long*.62)+" 0 "+(-long);
        path(g,d,linear(g,-s,0,s*.82,0,"#a3958400",front?"#5744392a":"#47362a4d","#46393312",front?"#ffffff36":"#ffffffaa","#ffffff00"));
      });
    }
    function drape(front){
      for(const d of [-1,1]){
        for(let j=0;j<4;j++) {
          const a=d*(.37+.192*j+.075*tug+.069*k);
          fold(d*(w*(.344+.182*j)+43*tug),h*(.09+.13*j),a,(52+31*j)*(1+.12*slack),H*(.74+.13*j),front);
        }
      }
      fold(-w*.26,h*.645,.99+.085*tug,128+28*slack,w*.85,front);
      fold(.25*w,.7*h,-1.23+.065*tug,64,w*.86,front);
    }
    if(z.art) {
      bar(g,-w,-h,W,H,linear(g,-w,-h,w,h,"#cec9c1","#fffefd","#eae6df","#fffefa","#d8d1c5"));
      drape(false);
      at(g,-.085*W,-h+31*tug-14*k,roll,1+.027*k,1+.026*slack,()=>{
        const a=min(W*.352,610),b=min(260,H*.183),s=b*.296;
        oval(g,9,25,a+s,b+s,"#52483c26");
        oval(g,0,0,a+s,b+s,linear(g,0,-b,0,b+s,"#eee9df","#b8b0a1","#fdfcf8","#e2ddd5","#ffffff","#bfb6ab"),"#b1a99c",1.3);
        for(let i=0;i<320;i++){
          const q=PI*i/319;
          g.beginPath();g.moveTo((a+2)*cos(q),(b+3)*sin(q));g.lineTo((a+s-4)*cos(q),(b+s-5)*sin(q));
          g.strokeStyle=i%2?"#7d756b38":"#ffffff99";g.lineWidth=2;g.stroke();
        }
        oval(g,0,0,a,b,linear(g,0,-b,0,b,"#322a25","#78736b","#cec8be","#8a8173"),"#7e776b",4);
        g.save();g.setLineDash([6,5]);
        for(const a2 of [s+6,s+15])oval(g,0,0,a+a2,b+a2,null,"#958f84",1.5);
        g.restore();
        // Two layers of folded grosgrain inside the empty neck.
        at(g,a*.31,b*.25,.09,1,1,()=>{
          bar(g,-69,-85,144,148,"#3d181d2b");
          bar(g,-75,-92,144,148,linear(g,-73,-5,62,-5,wet,red,"#fc253a",red,wet));
          g.save();g.setLineDash([3,5]);g.strokeStyle="#fff6dc";g.lineWidth=1.2;g.strokeRect(-67,-81,127,128);g.restore();
          for(let j=0;j<4;j++)bar(g,-50,21-j*8,88-j*14,2,"#ffced2");
        });
      });
      if(burst>0)at(g,ox,oy,roll,R,R*(1+.33*heat),()=>{
        const rng=rand(47);
        for(let i=0;i<28;i++){
          const q=rng()*TAU,d=.75+rng()*.46,r=.046+.34*rng();
          oval(g,cos(q)*d,sin(q)*d,r,r,glow(g,cos(q)*d,sin(q)*d,r,"#b30019a6","#da102455","#dd000000"));
        }
        g.beginPath();
        for(let i=0;i<480;i++){
          const q=i*TAU/480,r=.952+.059*sin(q*7+u)+.038*sin(q*17)+.093*rng();
          g.lineTo(cos(q)*r,sin(q)*r);
        }
        g.closePath();g.fillStyle=glow(g,-.18,-.21,1.30,"#9f0017","#c0001a",red,"#ea061d","#e805245d");g.fill();
        for(let j=0;j<73;j++){
          const q=TAU*rng(),d=.95+rng()*.57,r=.002+.026*rng()**4;
          oval(g,d*cos(q),d*sin(q),r,r*1.4,red);
        }
        if(heat>0)for(let i=0;i<8;i++){
          const a=rng()-.5,b=.5+heat*u*(.48+rng()*1.7);
          oval(g,a,b*.5,.014+rng()*.036,b*.5,"#c3001c99");
          oval(g,a,b,.023,.042,"#c70620b0");
        }
      });
      if(ice>.06)fade(g,ice,()=>{
        const r=rand(38);
        g.beginPath();g.moveTo(w,-h);
        for(let j=0;j<66;j++)g.lineTo(w-.99*W*j/66,-h+H*j/51+22*(r()-.5));
        g.lineWidth=3;g.strokeStyle="#aca6a3";g.stroke();
        g.translate(-3,-2);g.strokeStyle="#ffffff";g.stroke();g.translate(3,2);
      });
    }
    z.say({x:0,y:py,w:fw,h:fh,font:"bodoni",mat:"stitch",ink:red,edge:milk,angle:roll,bend:warp,wave:13*slack+11*k});
    if(z.art) {
      at(g,0,py,roll,1+.024*k,1-.054*k,()=>bar(g,-W,-H,W*2,H*2,rib()));
      drape(true);
      const f=clamp(u/.143);
      const dx=ox+20*(1-f),dy=lerp(-h-30,oy,f)+6*sin(3*t),r=18+12*(1-f);
      if(u<.88)fade(g,1-clamp((u-.34)*2),()=>{
        oval(g,dx+6,dy+8,r+4,r+4,"#5b051b37");
        oval(g,dx,dy,r,r*(1.34-f*.42),glow(g,dx-6,dy-9,r*1.58,"#ff7b78",red,"#740012","#da1426"));
        oval(g,dx-5,dy-8,5,3,"#fff8e9");
      });
    }
  }

  // Coachwork. A single rearward tracking rig for both takes.
  function drive(g,z){ coach(g,z,false); }
  function roof(g,z){ coach(g,z,true); }
  function coach(g,z,noon){
    const {W,H,t,u,age,k,ice,heat,tall}=z, w=W/2,h=H/2,
      lift=noon?1-pow(1-clamp(age/.48),3):0,
      s=min(W/1170,H/840)*(1.02+.1*u), bob=4*sin(t*12)+5*k+heat*74*u,
      mid=(noon ? .19 : .021)*H+bob, chrome=(a,b)=>linear(g,0,a,0,b,"#ebfcff","#5a85b1","#fff","#fff","#282137","#10121c","#efb8b2","#fff"),
      enamel=(a,b)=>linear(g,0,a,0,b,...(noon?["#faffff","#73fffe","#08bac7","#047583","#062640"]:["#fff2be","#ff891a","#e63815","#9c0f22","#330e31"]));
    if(z.art){
      bar(g,-w,-h,W,H,linear(g,0,-h,0,mid,...(noon?["#ffbd06","#ffdf13","#fff89a"]:["#47117a","#af3289","#ff7043","#ffac26","#ffd587"])));
      const sunX=W*(.25-.36*u);
      oval(g,sunX,-.22*H,202,202,noon?"#ffffee":"#fff7b2");
      for(let j=0;j<20;j++)bar(g,-w,-.18*H+j*10,W,1+j*.21,noon?"#ffed3f":"#ff8025");
      for(let j=0;j<2;j++){
        const rng=rand(134+j);
        for(let i=0;i<46;i++){
          const x=((i*106+3000-age*(110+170*j))%4876+4876)%4876-2438;
          const top=mid-90-rng()*H*(.24-.08*j);
          bar(g,x,top,111,mid-top,j?"#291437":"#69254e");
          for(let a=0;a<5;a++)bar(g,x+5,top+8+a*13,91,3,noon?"#00d9d4":"#fa7945");
        }
      }
      bar(g,-w,mid-45,W,h-mid+50,linear(g,0,mid-45,0,h,"#1b092b","#552353","#210c3f"));
      for(let a=-4;a<=4;a++)if(a)for(let j=0;j<5;j++){
        const p=((j+age*3)%5)/5,q=p+.09;
        path(g,"M"+a*p*750+" "+(mid+p*p*h)+" l"+(a*68)+" "+((q*q-p*p)*h)+" h"+18*p+"Z","#ffdf84");
      }
      at(g,0,mid,0,s,s,()=>{
        const frame="M-548 16 Q-517 -197 -441 -311 Q-421 -339 -362 -341 Q0 -369 362 -341 Q421 -339 441 -311 Q517 -197 548 16Z";
        path(g,frame,"#07112862","#170d20",44);
        path(g,frame,null,chrome(-340,4),17);
        path(g,"M-66 -288L-11 -287L-7 -347H7L11 -287H66Q79 -268 63 -250H-63Q-79 -268 -66 -288","#180e29","#fff6e3",4);
        for(const a of [-1,1])at(g,288*a,0,.03*a,1,1,()=>{
          const chair="M-179 30 Q-175 -87 -145 -129 Q-133 -151 -65 -159 L-64 -179 Q-132 -176 -123 -225 L-113 -281 Q-100 -313 0 -308 Q100 -313 113 -281 L123 -225 Q132 -176 64 -179 L65 -159 Q133 -151 145 -129 Q175 -87 179 30Z";
          path(g,chair,linear(g,-160,0,160,0,"#39172f","#ffdbad","#fff2d6","#e7ae89","#542438","#190c23"),"#260d21",11);
          path(g,chair,null,"#ffdfaa",3);
          oval(g,0,-236,96,55,glow(g,a*17,-245,88,"#442032","#c28a77","#ffc79700"));
          for(let i=-5;i<=5;i++){
            const x=i*21;path(g,"M"+x+" -128 q"+(-i*4)+" 48 0 145",null,"#5f2e39",6);
            bar(g,x-4,-126,2,130,"#ffe7cc");
          }
          path(g,"M-119 -126Q-148 -64 -131 5 M-106 -259Q-96 -292 -22 -293",null,"#fff8df",6);
        });
        if(noon){
          const Y=-lift*H*1.6/s;
          at(g,0,Y,.13*lift,1,1,()=>{
            bar(g,-W/s,-H/s,W*2/s,H/s-76,"#13233a");
            bar(g,-W/s,-117,2*W/s,54,chrome(-117,-63));
          });
        }
        for(const a of [-1,1]){
          oval(g,570*a,313+heat*45,113,196,"#15091e");
          oval(g,580*a,457+heat*72,110+heat*133,32+heat*32,"#170920");
        }
        const shell="M-775 408 L-755 78 Q-739 -61 -567 -58 Q0 -10 567 -58 Q739 -61 755 78 L775 408 Q0 495 -775 408Z";
        path(g,shell,enamel(-54,452),"#200e2a",9);
        clip(g,shell,()=>{
          for(let j=0;j<5;j++)at(g,-1100+((j*490+age*545)%2300),-100,.5,1,1,()=>bar(g,0,0,85,720,"#fff4c813"));
          path(g,"M-760 69 Q0 120 760 69 L768 350 Q0 423 -768 350Z",linear(g,0,76,0,385,"#130821","#2b122e","#070819"),chrome(69,348),15);
          for(let i=0;i<26;i++)bar(g,-740,116+i*9,1480,2,"#bfaedf29");
          for(const a of [-1,1])at(g,a*636,219,0,1,1,()=>{
            oval(g,0,0,110,110,chrome(-110,110));
            oval(g,0,0,98,98,"#1c1126");
            oval(g,0,0,89,89,glow(g,-22,-19,101,"#fffad3","#ff8c17","#ff1713","#7c0018"),"#ffdfa4",4);
            for(let i=0;i<8;i++)oval(g,0,0,10+i*10,10+i*10,null,"#70001d99",3);
            oval(g,-25,-44,37,11,"#fffdec");
          });
          path(g,"M-766 0 Q0 60 766 0",null,chrome(0,37),25);
          path(g,"M-770 390 Q0 "+(453+heat*102)+" 770 390",null,chrome(388,451),35);
          if(ice)fade(g,ice,()=>{
            for(let i=-55;i<56;i++){
              const y=13-abs(i)*.45;
              oval(g,i*14,y,29,18+15*abs(sin(i*12)),"#edffff");
            }
          });
        });
        if(heat)for(let j=-10;j<=10;j++){
          const y=392+32*cos(j*.15),len=heat*(100+78*sin(j*168+t*2));
          bar(g,j*66,y,8,len,linear(g,j*66,0,j*66+8,0,"#22102a","#ffffff","#98514b"));
          oval(g,j*66+4,y+len,7,10,"#fff5ce");
        }
      });
      if(ice)fade(g,ice,()=>{
        const rng=rand(224);
        for(let j=0;j<21;j++){
          let x=-.23*W,y=-.21*H,d="M"+x+" "+y;
          for(let i=0;i<11;i++){x+=cos(j*2.35)*58+rng()*68-34;y+=sin(j*2.35)*43+rng()*47-24;d+="L"+x+" "+y}
          path(g,d,null,"#e4fdffbd",rng()*4);
        }
      });
    }
    z.say(noon?{x:0,y:H*(.27-.47*lift)-k*44,w:W*(tall ? .795 : .88),h:H*.32,font:"any150",mat:"print",ink:"#03273d",edge:"#faffff",angle:-.09,wave:24+23*k,bend:47}:{x:0,y:min(mid+218*s,h-144*s),w:955*s,h:206*s,font:"any125",mat:"chrome",bend:13*s});
  }
  function flash(g,z){
    const {W,H,t,u,k,heat,ice,age}=z, pitch=466,chosen=round(z.x/pitch),row=round(z.y/408);
    if(z.art){
      bar(g,-W/2,-H/2,W,H,"#050609");
      for(let j=-floor(H/816)-1;j<=floor(H/816)+1;j++)for(let i=-floor(W/932)-1;i<=floor(W/932)+1;i++){
        const f=i===chosen&&j===row?k:0,dx=(i+sin(j*3.1)*.17)*pitch,dy=j*408;
        at(g,dx,dy+30*sin(i+t*2+j)+23*f,.17*sin(5*i+2*j+t*.4),1,1,()=>{
          const silver=(a,b)=>linear(g,0,a,0,b,"#fff","#8b929b","#f5f8fe","#4d4d56","#232627","#dde0e5","#9496a1");
          const body="M-224 174V-98Q-224 -121 -194 -121H-67L-43 -157H67L96 -121H195Q221 -121 221 -97V174Z";
          path(g,body,silver(-162,174),"#070a10",10);
          bar(g,-222,-66,446,214,"#181819");
          for(let a=-217;a<222;a+=8)bar(g,a,-60,2,204,"#3d4045");
          bar(g,-216,-158,96,39,silver(-158,-119));
          for(let a=-212;a<-121;a+=6)bar(g,a,-155,2,31,"#38363b");
          bar(g,-27,-132,75,37,"#191b20");
          bar(g,56,-241,155,121,"#0a0a11");
          bar(g,65,-231,137,97,silver(-234,-136));
          bar(g,72,-224,123,83,f>.3?"white":"#d4d6da");
          for(let a=0;a<15;a++)bar(g,75+8*a,-223,4,80,f>.3?"#fff":"#ffffffaa");
          at(g,0,45,0,1,1,()=>{
            oval(g,0,0,151,151,silver(-150,150),"#090907",10);
            oval(g,0,0,140,140,"#111217");
            for(let a=0;a<85;a++)at(g,0,0,a*TAU/85,1,1,()=>bar(g,0,122,3,14,"#7e8087"));
            oval(g,0,0,116,116,glow(g,12,24,124,"#010007","#070a12","#262836","#7a8399","#060714"),"#b2b5bc",4);
            for(let a=0;a<9;a++)at(g,0,0,a*TAU/9+t*.36,1,1,()=>path(g,"M0 104Q-42 71 -47 "+(50-33*f)+"L-51 88Z","#1c2028","#5a606b",1));
            oval(g,0,0,66-34*f,66-34*f,"#000");
            oval(g,27+13*sin(t),-57,43,14,"#f1ffffbd");
            oval(g,-50,37,11,8,"#fff");
            if(ice)oval(g,0,0,113,113,glow(g,0,0,113,"#ddeeff33","#cce7ff99","#f2faffdd"));
          });
          if(heat)for(let a=0;a<8;a++)oval(g,67+a*16,-142+22*sin(a+t*3),9,15+12*heat,"#eff8ff99","#fff",3);
          if(f)fade(g,f,()=>oval(g,131,-181,365,365,glow(g,131,-181,365,"#fff","#fffffff5","#ffffff00")));
        });
      }
      bar(g,-W/2,-H/2,W,H,linear(g,0,-H/2,0,H/2,"#0000","#07080d22","#020207c0","#07080d11","#0000"));
    }
    z.say({x:0,y:-11*k,w:W*.91,h:H*.38,font:"anton",mat:"flash",ink:"#f4f4ed",edge:"#030307",angle:-.05});
  }

  function counter(g,z){
    const {W,H,t,age,u,k,ice,heat}=z, w=W/2,h=H/2,
      sink=heat*u*u*132, y=sink+13*k,x=sin(age*4.3)*W*.066*(1-ice*.8),
      gold=(a,b)=>linear(g,0,a,0,b,"#673502","#ffdfa7","#fffde5","#d79635","#4f2703","#e7bc65"),
      reach=(a,b,d,j)=>{
        const n=1-ice*.84, push=k*34*n+58*sin(j*1.7+t*3.4)*n;
        at(g,a+cos(d)*push,b+sin(d)*push,d,.94,.94,()=>{
          const fabric=(a,b)=>linear(g,0,a,0,b,...(j%3===0?["#f4fcfe","#b2bcb2","#748d85","#edf8ee","#5b726f"]:["#035c47","#082a2c","#071013","#032820","#039069"]));
          path(g,"M-1160 -126L-361 -93Q-259 -108 -164 -94L-146 82Q-242 113 -359 80L-1160 118Z",fabric(-126,118),"#031810",5);
          for(let i=0;i<4;i++){
            const l=[-21,0,-10,-48][i],dy=(i-1.6)*44;
            at(g,-160,dy,(i-1.5)*(.17+.14*sin(t*3+j)*n),1,1,()=>{
              const end=160+l-13*k;
              path(g,"M-44 -28Q27 -25 83 -20L"+end+" -17Q"+(end+33)+" 4 "+end+" 18L41 24L-44 23Z",fabric(-24,23),"#09231c",2);
              path(g,"M-34 -11Q30 -14 77 -8",null,"#f9ffecaa",2);
              if(i===2)bar(g,35,-23,18,45,gold(-23,22));
              if(ice)oval(g,end,0,27,17,"#d4ffff99");
            });
          }
          path(g,"M-256 37Q-143 41 -85 109Q-18 126 -73 154Q-201 141 -293 80",fabric(37,148),"#032c21",3);
          for(let m=0;m<3;m++)bar(g,-370+m*15,-93,9,180,gold(-93,87));
        });
      };
    if(z.art){
      bar(g,-w,-h,W,H,glow(g,0,0,max(w,h)*1.3,"#189865","#065138","#001e13"));
      for(let i=-21;i<22;i++)at(g,0,0,.25+i*.013,1,1,()=>bar(g,i*110,-H,110,H*2,linear(g,i*110,0,i*110+110,0,"#00000012","#07050556","#baffd021","#00000018")));
      reach(-.28*w,-.19*h,.92,0);reach(.29*w,-.21*h,2.14,1);
      at(g,0,y,.09*heat*u,1,1,()=>{
        const caseD="M"+(-w*.86)+" "+(-h*.33)+"h"+(W*.86)+"l"+(W*.055)+" "+(H*.39)+"h"+(-W*.97)+"Z";
        path(g,caseD,linear(g,0,-h*.33,0,h*.45,"#eaffff73","#001c17ba","#006243e3","#041e16e1"),gold(-h*.33,h*.45),20);
        for(let i=0;i<4;i++)bar(g,-w,h*.45+19*i,W,18,gold(h*.45+19*i,h*.45+19*i+18));
        for(const a of [-1,1])path(g,"M"+a*w*.86+" "+(-h*.33)+"L"+a*w*.97+" "+h*.45,null,"#ffffdf",6);
        at(g,sin(t*1.6)*w,-h,.5,1,1,()=>bar(g,0,0,91,3*H,"#f5fff923"));
      });
    }
    z.say({x,y:y+11,w:W*.73,h:H*.29,font:"bodoni",mat:"print",ink:"#ffecad",edge:"#012615",angle:.035*sin(age*4)+.09*heat*u});
    if(z.art){
      reach(-w*.63,h*.18+y,-.28,2);reach(w*.63,-.04*h+y,PI-.26,3);
      reach(.08*w,h*.41+y,-1.82,4);reach(.62*w,h*.49+y,-2.27,5);
    }
  }

// THE SHOOT / THE BODY / THE HUSTLE / THE FALL
// Everything in this pass is cut from curves, foil, glass and thread. No sprites, clocks or text copies.
const vOne=(()=>{
  const brass=(g,a,b,c,d)=>linear(g,a,b,c,d,'#4e2208','#d49737','#ffe398','#fffbec','#d99736','#724018','#310f06','#eca54c','#fff2b6','#93561d');
  const steel=(g,a,b,c,d)=>linear(g,a,b,c,d,'#20202f','#8c8ba7','#fff','#c8d6e5','#30323f','#0d0e18','#899bb0','#fff','#7b7897');
  const pos=(n,d=1)=>n-d*floor(n/d);
  function stroke(g,d,c,w=1){path(g,d,null,c,w)}
  function prism(g,x,y,w,h,ang,col,a=1){
    at(g,x,y,ang,w,h,()=>fade(g,a,()=>path(g,'M0 -1 Q.033 -.064 1 0 Q.04 .035 0 1 Q-.038 .05 -1 0 Q-.034 -.04 0 -1Z',col)))
  }
  function disk(g,x,y,r,cb){g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();cb();g.restore()}
  function drop(g,x,y,r,col,sy=1){
    at(g,x,y,0,r,r*sy,()=>{
      oval(g,.19,.28,.98,1,'#10041545');
      oval(g,0,0,1,1,glow(g,.25,.58,1.52,'#ffffffaa',col,'#180b284d'), '#ffffff66',.045);
      oval(g,-.34,-.53,.29,.145,'#fffffff2');oval(g,.53,.42,.09,.11,'#ffffffd0')
    })
  }
  function sew(g,d,ink,w,dash,unit=1){
    g.save();g.setLineDash([dash,unit]);stroke(g,d,ink,w);g.restore()
  }
  function rail(g,x,y,u,v,col,w=2){stroke(g,'M'+x+' '+y+' L'+u+' '+v,col,w)}
  function ground(g,z,fill){bar(g,-z.W*.52,-z.H*.52,z.W*1.04,z.H*1.04,fill)}
  function grain(g,W,H,seed,n,col,size=1){
    const R=rand(seed);
    for(let i=0;i<n;++i){const x=(R()-.5)*W,y=(R()-.5)*H;bar(g,x,y,size*(1+3*R()),size,col)}
  }

  // A floor-level vanishing point. Two oxblood pumps cross the lens at different depths.
  function pump(g,phase,v){
    const reflected=v<0;
    g.save();g.scale(1,v);
    const leather=linear(g,-85,-260,5,0,'#1c0318','#8e0b29','#ef1535','#690023','#1c0412','#b20a21');
    const shoe='M-215 -210 Q-179 -210 -157 -201 C-113 -177 -37 -50 31 -48 L68 -73 C115 -36 195 -40 226 -16 Q168 10 5 0 C-94 -24 -103 -159 -165 -133 L-186 -1 L-195 -2 L-199 -132 Q-224 -159 -215 -210Z';
    path(g,'M-239 -706 L-65 -706 C-81 -488 -194 -237 -128 -167 C-91 -117 -28 -55 65 -56 L61 -32 L-19 -17 L-191 -156Z',linear(g,-212,-270,-67,-232,'#07050e','#18142b','#585065','#211c34','#07070e'));
    path(g,'M-390 -768 L-8 -765 Q-59 -497 -48 -370 L-107 -330 Q-250 -313 -315 -383Z',linear(g,-300,-360,-100,-335,'#170826','#5c3052','#250d31','#980934','#1d0b26'));
    stroke(g,'M-310 -393 Q-220 -334 -108 -342 L-48 -382','#ffddea82',4);
    path(g,shoe,leather,'#180415',4);
    clip(g,shoe,()=>{
      path(g,'M-217 -216 C-204 -168 -173 -189 -143 -167 C-58 -91 -95 3 98 -16 L166 4 L-212 75Z','#1b001b83');
      stroke(g,'M-206 -186 Q-157 -189 -118 -138 C-100 -120 -82 -79 -56 -57 M69 -53 Q132 -31 179 -27','#ff9eae',7);
      stroke(g,'M-201 -190 Q-175 -195 -147 -170 M88 -46 L115 -38 M-190 -129 L-191 -14','#fff',3);
      stroke(g,'M-210 -113 Q-136 -177 -92 -84 C0 61 153 -4 232 -20','#ff4870',6);
      rail(g,-224,-139,234,-5,'#fff6',1.8);
    });
    rail(g,-198,-7,-184,-7,'#e2af62',6);
    if(!reflected){
      at(g,-160,-209,.22,1,1,()=>{
        bar(g,-48,-11,110,24,'#500416');bar(g,-45,-9,109,4,'#fd9394');
        for(let i=0;i<8;i++){const x=i*12-36;oval(g,x,0,4.7,5,steel(g,x-4,-4,x+4,4))}
      });
      prism(g,-146,-204,21,39,.32,'#fff',.63+.32*sin(phase))
    }
    g.restore()
  }
  function catwalk(g,z){
    const {W,H,tall,t,u,k,heat,ice}=z;
    const hy=-H*.255,walk=z.age*1.55+t*.12,tempo=.5-.5*cos(walk*PI);
    if(z.art){
      ground(g,z,linear(g,0,-H*.5,0,H*.5,'#0e061c','#260c28','#6f1644','#370525','#090919'));
      bar(g,-W*.51,-.5*H,W*1.02,.52*H,glow(g,-.08*W,hy,H*.48,'#fffdef','#ff797c','#b9103f','#21031900'));
      bar(g,-W*.51,hy,W*1.02,.8*H,linear(g,0,hy,0,H*.5,'#ed4366','#560327','#25071f','#120c20'));
      const R=rand(602);
      for(const s of [-1,1]){
        for(let j=0;j<15;j++){
          const d=pow((j+1)/15,2),x=s*(.084+.48*d)*W,y=hy+173*d,h=35+d*488;
          bar(g,x-5-d*9,y-h,5+15*d,h,linear(g,x-4,y,x+12*d,y,'#080710','#ff9991','#3d0c28'));
          const r=6+14*d;
          oval(g,x,y-h,r*3.4,r*3.4,glow(g,x,y-h,3.4*r,'#fff','#ff81655e','#fa006600'));
          oval(g,x,y-h,r,.65*r,ice>.6?'#f4fcff':'#fff0cf');
          bar(g,x-r*.4,y+11,r*.8,h*1.34,linear(g,x,y+11,x,y+h*1.34,'#fda29b50','#ff667000'))
        }
      }
      const floorPath='M'+(-W*.067)+' '+hy+' h'+W*.134+' L'+(.84*W)+' '+(.6*H)+' H'+(-.84*W)+'Z';
      path(g,floorPath,linear(g,-.45*W,0,.4*W,0,'#190a28','#8d2a59','#220f32','#f592a1','#641638','#140813','#8b2156'),'#ff9b80',5);
      clip(g,floorPath,()=>{
        for(let j=-4;j<=4;j++)rail(g,j*.016*W,hy,j*.2*W,.6*H,'#1607186b',2);
        for(let j=0;j<8;j++){
          const d=pow(pos((j+u*.85)/8),2);bar(g,-W*.53,hy+d*H*.81,W*1.06,2,'#0f00157a')
        }
        for(let j=0;j<205;j++){
          const y=hy+R()*H*.8,x=(R()-.5)*W;
          bar(g,x,y,2+R()*72,1+R()*3,j%3?'#fff5fb2b':'#12091a5a')
        }
        bar(g,-W*.54,hy,W*1.08,H*.8,linear(g,0,hy,0,.46*H,'#ffb8a19a','#25021a07','#080819af'));
      });
      for(let j=0;j<20;j++){
        const d=pos(u*1.7+j*.433),x=(R()-.5)*W*.97,y=hy+d*d*H*.82;
        oval(g,x,y,8+d*48,1+d*4,null,'#ffcddd60',1.2)
      }
    }
    function step(i){
      const frac=pos(walk*.4+i*.5), swing=sin(frac*PI);
      const x=(i?1:-1)*W*(.72-.465*swing),y=hy+H*(.035+.15*swing+.03*i)-65*pow(abs(sin(walk*PI+i*1.7)),3),s=(.48+.85*frac)*(tall ? .84:1);
      at(g,x,y,0,(i?-1:1)*s,s,()=>{
        oval(g,-14,0,243,13,'#0c001789');
        fade(g,.38,()=>pump(g,walk,-.71));pump(g,walk,1)
      })
    }
    if(z.art) step(0);
    z.say({x:W*.023*sin(walk*PI),y:H*(.075+.115*u)+23*tempo,w:W*(.55+.28*u),h:H*(tall ? .24:.225)+27*k,font:'sixcaps',mat:'chrome',bend:-27,wave:13+heat*8,edge:'#21061d'});
    if(z.art){
      step(1);
      const x=z.x*.57,y=H*.37+32*sin(t);
      for(let i=1;i<=3;i++)oval(g,x,y,i*(31+21*k),i*(2+k*2),null,'#ffeeda7a',1.5);
      drop(g,x+3,y-12-30*k,6,'#b62359',2);
      prism(g,-W*.19,hy-45,43,86,.18,'#fff',.5+.45*k)
    }
  }

  // A brilliant-cut citrine sliding through a bruised violet opera glove.
  function fallStone(g,z){
    const {W,H,u,t,tall,k,ice,wear}=z,down=clamp((u-.09)/.82),burst=clamp((u-.73)*4.1);
    const ax=(u-.51)*W*.162, ay=-.23*H+H*(.51*down*down+.049*sin(u*PI));
    const sw=min(W/815,H/820)*(tall ? .87:1.04),spin=.28-.71*u;
    const R=rand(918);
    function glove(front){
      at(g,-.013*W,-.28*H,-.24-.085*down,sw,sw,()=>{
        const satin=linear(g,0,-238,35,72,'#170f2b','#391569','#886fbf','#655098','#2e114f','#1b0e34');
        if(!front){
          path(g,'M-836 -699 C-621 -576 -314 -452 -190 -319 C-90 -308 75 -281 228 -200 C309 -159 417 -36 370 -12 Q344 4 269 -44 Q190 -85 100 -101 C293 -31 303 61 267 62 Q231 64 148 15 L43 -7 L-208 57 Q-354 -17 -448 -166 L-903 -232Z',satin,'#261536',4);
          stroke(g,'M-535 -361 Q-142 -180 1 -184 C203 -180 207 -132 358 -41 M-122 -153 Q145 -116 262 35','#d4c3ff8c',9);
          for(let j=0;j<6;j++)stroke(g,'M'+(-480+j*16)+' -197 q98 -19 150 -144','#1203258c',5);
        }else{
          at(g,-90-92*down,10+34*down,.31*down,1,1,()=>{
            path(g,'M-400 -175 Q-325 -80 -190 -125 Q-138 -146 -38 -127 C14 -113 34 -55 5 -33 Q-51 -7 -99 -26 Q-112 38 -169 77 C-290 133 -358 -42 -400 -175Z',linear(g,-180,-126,-129,95,'#2d1847','#79649c','#ad9fd2','#443361','#19092b'));
            sew(g,'M-359 -130 Q-250 112 -183 53 Q-136 17 -120 -35 L-19 -53','#eee7ff9a',2,5,5);
            stroke(g,'M-280 -20 Q-186 3 -146 -63 M-222 10 Q-154 -8 -139 -60','#22113472',5)
          })
        }
      })
    }
    if(z.art){
      ground(g,z,linear(g,-W*.25,-H*.5,.34*W,H*.4,'#5027bf','#9460ff','#ce9af9','#9576ee'));
      for(let j=0;j<14;j++){
        const x=(R()-.5)*W*1.3;
        at(g,x,0,.4+.16*sin(.7*t+j),1,1,()=>bar(g,-11,-H,22+R()*88,H*2,j%2?'#ffffff0d':'#24114a10'))
      }
      glove(false);
      at(g,ax,ay,spin,sw*(1-.18*burst),sw*(1-.18*burst),()=>{
        const rim=[[-381,-56],[-255,-195],[202,-202],[372,-70],[0,278]],inner=[[-210,-54],[-145,-137],[135,-140],[192,-64],[0,96]];
        const facets=[];
        for(let i=0;i<5;i++){
          const n=(i+1)%5;facets.push([rim[i],rim[n],inner[i]],[inner[i],inner[n],rim[n]],[inner[i],inner[n],[0,-24]])
        }
        const ink=['#fff7c0','#f29717','#fffbd4','#ffcb43','#af3d00','#ffeda3','#fb7911','#884110'];
        for(const [i,pts] of facets.entries()){
          const dx=R()-.5,dy=R()-.23,a=R()-.5,dist=burst*(470+R()*372);
          at(g,dist*dx,dist*dy+burst*burst*144,a*burst,1,1,()=>{
            const [p,q,h]=pts;
            const face=linear(g,p[0],p[1],(h[0]+q[0])*.5,(h[1]+q[1])*.5,ink[(i+2)%8],ink[(i*3+1)%8],i%4?'#ffde78':'#ffffe8');
            path(g,'M'+p+' L'+q+' '+h+' Z',face,'#fff0ad',2.4);
            if(i%2===0)rail(g,p[0],p[1],lerp(q[0],h[0],.42),lerp(q[1],h[1],.42),'#fffce276',3)
          })
        }
        prism(g,249+burst*95,-151,67,109,.3+spin,'#fffef1',.84+.15*cos(t*7))
      })
    }
    const type={x:ax,y:ay-17*sw,w:min(.81*W,657*sw),h:sw*210,angle:spin*(1-.5*burst),font:'bodoni',mat:'print',ink:'#371439',edge:'#fff6da',wave:burst*13,bend:9*burst};
    if(burst<.001)z.say(type);
    else {
      // The leading phrase stays clear. The right edge of the live line breaks into two falling pieces.
      const split=type.x+.227*type.w;
      const seam=[[split-17*sw,-H],[split+14*sw,type.y-51*sw],[split-19*sw,type.y+14*sw],[split+8*sw,type.y+65*sw],[split-15*sw,H]];
      const tip=seam[2],edge=[W,type.y-28*sw];
      const fragments=[
        [[[-W,-H],...seam,[-W,H]],-7,-3],
        [[...seam.slice(0,3),[split+113*sw,type.y-11*sw],edge,[W,-H]],30,-67],
        [[tip,...seam.slice(3),[W,H],edge,[split+113*sw,type.y-11*sw]],62,72]
      ];
      for(const [pts,dx,dy] of fragments){
        g.save();g.translate(dx*sw*burst,dy*sw*burst);
        clip(g,'M'+pts.join(' L')+'Z',()=>z.say(type));
        g.restore()
      }
    }
    if(z.art){
      glove(true);
      for(let j=0;j<14;j++){
        const x=(R()-.5)*W*.94,y=(R()-.5)*H+burst*24;
        prism(g,x,y,3+R()*12,7+R()*27,spin,'#fff9e0',.26+.54*burst+.17*k)
      }
      drop(g,ax-107*sw,ay+sw*246+22*sin(t*4),10,'#ffc020',1.65+ice)
    }
  }


  // A lenticular print under an acrylic sheet. Adjacent ribs flip across competing exposures.
  function street(g,z){
    const {W,H,t,u,tall,k}=z;
    const turn=sin((u-.1)*TAU+.18*sin(t*2)),skew=.104*turn;
    const palettes=[
      ['#241070','#8362f9','#f83a84','#fbfe53','#140e33','#e19af2'],
      ['#032751','#087ab3','#1debc6','#ffe5ef','#082633','#e3ffff'],
      ['#14092a','#a11b49','#ff5438','#fff5a0','#1b0c1e','#feb681']
    ];
    const which=turn>.33?2:turn<-.33?0:1,colors=palettes[which];
    if(z.art){
      ground(g,z,linear(g,0,-H*.5,0,H*.5,...colors.slice(0,3)));
      const moonX=W*(.19+.23*turn);
      oval(g,moonX,-.205*H,202,202,glow(g,moonX,-.22*H,218,'#fff',colors[3],colors[5]));
      for(let layer=0;layer<3;layer++){
        const R=rand(390+layer*7+which),pitch=34+39*layer;
        const count=Math.ceil(W*.73/pitch);
        for(let i=-count;i<=count;i++){
          const x=i*pitch-.45*pitch+turn*(layer+1)*29;
          const mag=layer*.12,top=H*(.195+.098*layer-(.45+mag)*R()),h=H*.65-top;
          const tone=layer===2?colors[4]:layer?colors[0]:colors[1];
          bar(g,x,top,pitch-.8,h,tone);
          bar(g,x,top,pitch*.2,h,'#03041e75');
          rail(g,x+pitch-4,top,x+pitch-4,top+h,colors[2],2);
          if(R()>.48){bar(g,x+.35*pitch,top-19,.6*pitch,21,tone);rail(g,x+.7*pitch,top,x+.7*pitch,top-62,tone,3)}
          const rows=min(tall?19:11,floor(h/20));
          for(let j=0;j<rows;j++){
            if(R()>.4)bar(g,x+pitch*.24,top+8+j*20,R()*.51*pitch+2,j%3?3:7,j%4?colors[2]:colors[3])
          }
        }
      }
      at(g,-W*.09*turn,0,skew,min(W/850,H/834),H/886,()=>{
        const dresses=[
          'M-28 -332 C-226 -408 -341 -192 -220 -89 L-135 -57 L-221 250 Q-107 333 230 269 L114 -51 C316 -73 218 -347 51 -314 L6 -223Z',
          'M-19 -322 L-282 -265 L-189 -129 L-114 -171 L-110 54 L-188 493 L-29 497 L7 129 L67 539 L203 518 L91 30 L112 -178 L214 -115 L278 -246 L29 -320 L-1 -158Z',
          'M-127 -332 Q0 -236 129 -347 L75 -59 L403 199 Q292 370 -32 421 Q-244 405 -360 279 Q-100 -10 -85 -77Z'
        ];
        path(g,dresses[which],colors[4],colors[3],5);
        clip(g,dresses[which],()=>{
          for(let j=-9;j<10;j++){
            const x=j*24;
            stroke(g,'M'+x+' -343 Q'+x*.32+' -100 '+x+' 57 L'+x*1.78+' 470',j%3?'#ffffff19':colors[2],j%3?8:3)
          }
          path(g,'M-330 -25 L281 -68 L445 93 L-390 171Z',colors[4]);
          stroke(g,'M-154 -299 L21 -139 L165 -318 M-171 -266 L10 -94 L140 -286',colors[3],3)
        })
      });
      const p=24;
      for(let j=0;j<W/p+3;++j){
        const x=-W*.53+j*p, v=.05+.8*pow(abs(sin(j*.037+turn*1.4)),10);
        bar(g,x,-H*.51,p*v,H*1.02,colors[2]+'43');
        bar(g,x+12,-H*.51,3,H*1.02,'#05062e25')
      }
    }
    z.say({x:W*.064*turn,y:H*(.012-.08*turn),w:W*(.857+.028*k),h:H*(tall ? .255:.28),mat:'print',font:['anton','any150','instrument'][which],ink:colors[3],edge:colors[4],angle:skew,wave:14*k,bend:turn*13});
    if(z.art){
      const offset=pos(turn*99,15);
      for(let x=-.53*W+offset;x<W*.52;x+=15){
        bar(g,x,-H*.51,1.6,H*1.02,'#ffffff3a');bar(g,x+3,-H*.51,1.6,H*1.02,'#0c002f37')
      }
      at(g,-turn*W*.55,0,.18,1,1,()=>{
        bar(g,-140,-H*.76,280,H*1.52,linear(g,-140,0,140,0,'#ffffff00','#ffffff33','#ffffff00'))
      });
      for(const s of [-1,1]){
        bar(g,s*W*.474-12,-H*.6,24,H*1.2,steel(g,s*W*.474-12,0,s*W*.474+12,0));
        drop(g,s*W*.451,s*H*.26+u*u*123,11,colors[2],1.6)
      }
    }
  }

  // Nothing in the garment but a brass stand, a hoop of wire and trapped air.
  function organza(g,z){
    const {W,H,t,tall,u,k,heat,ice,x,y}=z;
    const breath=(.5-.5*cos(t*1.22))*(1-.65*ice);
    const sx=(tall ? .87:1.04)*(1+breath*.056),sy=H/1050;
    const rib=(j)=>{
      const q=j/10;
      return 'M'+(q*255)+' -325 C'+(q*500+50*breath)+' -206 '+(q*(321+101*breath))+' -130 '+(q*306)+' -35 S'+(q*511+53*sin(t+j*.45))+' 284 '+(q*718+58*sin(.86*t))+' 595'
    };
    const shell='M-81 -359 Q-212 -371 -310 -278 C-261 -169 -315 -79 -312 -28 C-360 121 -613 295 -708 591 L768 598 C583 218 379 147 312 -33 Q291 -197 314 -285 Q235 -370 79 -359 Q-6 -200 -81 -359Z';
    if(z.art){
      ground(g,z,linear(g,-.45*W,-.48*H,.48*W,.42*H,'#0d554b','#0a7c6f','#59c4a4','#0b695f','#06473d'));
      bar(g,-W*.52,-H*.52,W*1.04,H*1.04,glow(g,-120,-130,685,'#d7ffd3cc','#a1ffc94d','#faffed00'));
      at(g,0,0,0,sx,sy,()=>{
        bar(g,-13,-300,26,862,brass(g,-13,0,13,0));
        stroke(g,'M0 -389 C-76 -390 -58 -506 4 -481 Q32 -474 25 -443 M-321 -277 L-4 -392 L322 -277 L-319 -277',brass(g,-89,-451,63,-223),9);
        oval(g,0,-370,31,16,brass(g,-27,-380,31,-379));
        for(let j=0;j<5;j++){
          const y=-206+j*164;
          const r=272+(j<2?16+29*breath:31*j);
          oval(g,0,y,r,27+j*6,'#7ba5961c',brass(g,-r,0,r,0),3.7)
        }
        for(const s of [-1,1]){
          stroke(g,'M'+s*98+' -341 C'+s*320+' -233 '+s*245+' -88 '+s*279+' 1 S'+s*370+' 308 '+s*432+' 510','#73543395',3)
        }
        path(g,shell,linear(g,-347,-50,346,26,'#d9fccd94','#fbffeeca','#ecf6c982','#fcffefee','#d7ecbf8e'),'#fffde2',4);
        clip(g,shell,()=>{
          for(let j=-11;j<=11;j++){
            const width=15+11*sin(.48*j+t*.72);
            stroke(g,rib(j),'#0842361e',width*1.4);
            stroke(g,rib(j+.24),'#fffdfba0',width);
            for(let f=0;f<3;f++)stroke(g,rib(j+.28+f*.115),'#fffefda3',1.25)
          }
          for(let j=0;j<23;j++){
            const y=-291+j*38;
            stroke(g,'M-620 '+y+' Q0 '+(y+117*Math.cos(j*.17+breath))+' 648 '+y,'#3565512a',1)
          }
          for(let j=0;j<170;j++){
            const xx=(j%12-5.5)*73+25*sin(j*4),yy=(floor(j/12)-4)*58;
            oval(g,xx,yy,2.4,2.8,'#fffceada')
          }
        });
        const neck='M-305 -275 Q-245 -361 -84 -356 Q-5 -199 85 -355 Q268 -347 307 -273';
        stroke(g,neck,'#e1e9bd',13);sew(g,neck,'#fffff8',6,8,7);
        for(let j=-3;j<=3;j++)oval(g,j*14,-273-1.6*j*j,8,8,glow(g,j*14-3,-278-1.6*j*j,11,'#ffffff','#f5eaca','#706736'))
      })
    }
    z.say({x:14*sin(t*.71),y:sy*(33+18*breath),w:min(.82*W,820*sx),h:215*sy,angle:-.05,mat:'stitch',font:'pinyon',ink:'#075646',edge:'#fffce9',bend:26*breath,wave:10+9*breath});
    if(z.art){
      at(g,0,0,0,sx,sy,()=>{
        for(const s of [-1,1]){
          const hem=rib(9.9*s);
          stroke(g,hem,'#f8ffda50',55);stroke(g,hem,'#f5fff3',4);
          sew(g,rib(9.8*s),'#a2af80',1.7,4,5)
        }
        const ax=163+breath*62,ay=76+141*u;
        drop(g,ax,ay,11,'#32665470',1.68+heat);
        for(let j=0;j<15;j++){
          const d=686+j*23;
          stroke(g,'M-680 '+(d-346)+' Q-75 '+(d-475+36*sin(t))+' 716 '+(d-405),j%2?'#ffffff28':'#faffd379',6+j*.4)
        }
      })
    }
  }

  // Lacquered panels over a pulse. Individual eyelets, under-crossings and waxed round cord.
  function fastening(g,z){
    const {W,H,t,tall,k,u,heat,ice}=z;
    const beat=pow(.5-.5*cos(11.9*t),6),rate=.58*k+.36*beat;
    const room=(.31-u*.137-.028*rate)*W,open=.091*W;
    const step=H*.142;
    function anchor(i,s){return [s*(room+open*pow(abs((i-4)/4),1.6)),step*(i-4)]}
    function lace(i,s,forward){
      const [x,y]=anchor(i,s),[a,b]=anchor(i+1,-s),bow=(13-9*u)*(forward?1:-1);
      const d='M'+x+' '+y+' Q0 '+((y+b)*.5+bow)+' '+a+' '+b;
      stroke(g,d,'#22020de3',25);stroke(g,d,forward?'#4b071b':'#24091c',20);
      stroke(g,d,forward?'#8f1732':'#43071d',11);sew(g,d,'#ffb99383',3.3,1.9,4);
      stroke(g,'M'+(x*.92)+' '+(y-2+step*.038)+' Q0 '+((y+b)*.5+bow-9)+' '+(a*.88)+' '+(b-8-step*.05),'#ffd0ba78',2.4)
    }
    if(z.art){
      ground(g,z,glow(g,0,0,(.58+rate*.19)*H,'#fffaa6','#ff5422','#f30a1b','#760011','#2c0610'));
      at(g,0,0,0,1+rate*.24,1+rate*.145,()=>{
        path(g,'M0 225 C-38 173 -243 92 -230 -70 C-222 -199 -65 -192 0 -95 C68 -187 222 -210 230 -71 C244 76 72 159 0 225Z',glow(g,-59,-95,344,'#ffded1','#ff3602','#970018'),'#fff5b871',4)
      });
      for(const s of [-1,1]){
        const edgeX=room-47;
        const panel='M'+edgeX+' 0 Q'+edgeX+' '+(-.25*H)+' '+(edgeX+open*.95)+' '+(-.57*H)+' H'+W*.7+' V'+H*.57+' H'+(edgeX+open*.95)+' Q'+edgeX+' '+H*.25+' '+edgeX+' 0Z';
        at(g,0,0,0,s,1,()=>{
          const cover=linear(g,edgeX,0,.61*W,-.037*H,'#0a0813','#6b565d','#170d18','#060516','#423341','#0d0a15','#544754','#070513');
          path(g,panel,cover,'#00020b',10);
          clip(g,panel,()=>{
            for(let i=0;i<5;i++){
              const xx=edgeX+85+i*W*.115;
              const bs='M'+(xx+open)+' '+(-H*.53)+' Q'+(xx-open)+' 0 '+(xx+open)+' '+H*.53;
              stroke(g,bs,'#07061193',38);stroke(g,bs,'#fffaf547',9);sew(g,bs,'#f7d8c87d',2,5,4)
            }
            for(let j=0;j<56;j++){
              const yy=(j/55-.5)*H;
              stroke(g,'M'+edgeX+' '+yy+' Q'+W*.43+' '+(yy+53)+' '+W*.61+' '+yy,'#ffffff0d',2)
            }
            stroke(g,panel,'#ffbbb4a1',13);stroke(g,panel,'#3f1926',5);
            for(let j=0;j<=8;j++){
              const [x,y]=anchor(j,1);
              oval(g,x+4,y+6,30,30,'#05020f9f');
              oval(g,x,y,27,27,brass(g,x-21,y-19,x+21,y+19),'#fff1c9',1.7);
              oval(g,x,y,16,15,'#1a0210','#ad6e45',3);
              if(j===3||j===6)prism(g,x-15,y-21,23,41,.16,'#fff',.53+.42*beat)
            }
          })
        })
      }
      for(let i=0;i<8;i++){lace(i,i%2?1:-1,false);if(i!==3&&i!==4) lace(i,i%2?-1:1,true)}
    }
    z.say({x:0,y:5,w:W*(.795-.15*u-.055*rate),h:step*(1.71+.28*rate),wave:5*rate,font:'anton',mat:'flash',ink:'#fff1d2',edge:'#39061d',bend:11*rate});
    if(z.art){
      for(const i of [3,4]){
        const s=i===3?-1:1,[x,y]=anchor(i,s),[a,b]=anchor(i+1,-s);
        for(const p of [[x,y,a,b],[a,b,x,y]]){
          const [x1,y1,x2,y2]=p;
          const d='M'+x1+' '+y1+' L'+lerp(x1,x2,.11)+' '+lerp(y1,y2,.11);
          stroke(g,d,'#58091d',20);sew(g,d,'#df3750',9,3,2)
        }
      }
      const [xx,yy]=anchor(5,1);
      drop(g,xx+29,yy+59+36*rate,11,'#f01527',1.48+rate)
    }
  }


  // A cracked clamshell compact. Reflections split differently in every silvered shard.
  function vanity(g,z){
    const {W,H,t,u,tall,k,wear,ice}=z;
    const r=min(.447*W,.469*H),cx=tall?-.018*W:-.048*W,cy=tall?-.041*H:-.045*H;
    const tilt=-.21+.068*sin(t*1.9), s=r/440;
    const start=[117,-61],edges=[[-382,-358],[-26,-525],[194,-500],[463,-240],[532,105],[348,454],[-29,515],[-427,329],[-528,39],[-493,-205]];
    function pieces(i){
      const [x,y]=edges[i],w=sin(77*i+41)*26;
      const p=lerp(start[0],x,.46)+w,q=lerp(start[1],y,.46)-w*.68;
      return [start,[p,q],[p-w*.8,q+16],[lerp(117,x,.77),lerp(-61,y,.77)-w*.4],[x,y]]
    }
    function seam(i){return 'M'+pieces(i).join(' L')}
    function ink(x,y,amount,rad){
      const d=rad,tip=amount;
      path(g,'M'+(x-d*1.3)+' '+y+' Q'+(x+2*d)+' '+(y+28)+' '+(x-d*.32)+' '+(y+tip-27)+' C'+(x-d*1.8)+' '+(y+tip+9)+' '+(x+1.15*d)+' '+(y+tip+14)+' '+(x+d*.56)+' '+(y+tip-18)+' C'+(x+d*.22)+' '+(y+.51*tip)+' '+(x+2*d)+' '+(y+d)+' '+(x+3*d)+' '+y+'Z',linear(g,x-d,y,x+d,y,'#0c101c','#292638','#0c0819'));
      oval(g,x-d*.19,y+amount-11,d*.19,5,'#c3d3f0')
    }
    if(z.art){
      ground(g,z,linear(g,-W*.42,-H*.43,W*.21,H*.47,'#382762','#b1a6dd','#53437a','#dac0f0','#7e68b0'));
      const R=rand(176);
      for(let j=0;j<20;j++){
        const x=(R()-.5)*W*1.27;
        stroke(g,'M'+x+' '+(-H*.64)+' q-480 292 211 '+H*1.26,j%3?'#1f003019':'#fffefa39',4+34*R())
      }
      at(g,cx,cy,tilt,s,s,()=>{
        oval(g,17,25,467,468,'#1c102bab');
        oval(g,0,0,467,467,steel(g,-414,-266,384,305),'#342038',4);
        oval(g,0,0,451,452,steel(g,-109,449,91,-411),'#eee6ff',3.3);
        oval(g,0,0,429,429,'#250d24','#a19cb0',5);
        for(let i=0;i<96;i++){
          const a=i/96*TAU;
          oval(g,440*cos(a),440*sin(a),3.1,3.1,i%3?'#fcfcfc95':'#242031')
        }
        disk(g,0,0,421,()=>{
          for(let i=0;i<edges.length;i++){
            const p=edges[i],q=edges[(i+1)%edges.length],o=34*sin(i*7)+106*sin(t*1.72);
            const face=linear(g,-315+o,-246,319+o,295,'#545687','#cbdef9','#edf8ff','#b4cde8','#f4f3fa','#f8e4ed','#9a9dc1');
            path(g,'M117 -61 L'+p+' L'+q+'Z',face,'#efeff6',3)
          }
          for(let j=0;j<3;j++){
            const tx=-355+j*245+68*sin(t*.9);
            rail(g,tx+70,-429,tx-259,421,'#ffffff5e',j===1?52:18)
          }
          for(let i=0;i<edges.length;i++){
            stroke(g,seam(i),'#8487aa',4);
            stroke(g,seam(i),'#fffbff',1.8);
            if(i%2)stroke(g,'M117 -61 l'+((i-3)*16)+' '+(i*9)+' l-19 -5 -64 41','#3b3e6c6e',1.3)
          }
          path(g,'M-330 -193 Q-198 -280 -82 -193 Q-122 -129 -183 -159 Q-246 -195 -330 -193Z','#191724');
          for(let j=0;j<49;j++){
            const x=-326+j*4.79,y=-191-43*sin(PI*j/49);
            stroke(g,'M'+x+' '+y+' q-16 8 -'+(20+R()*35)+' -'+(7+R()*30),'#1a1328',1.6+R()*2)
          }
          ink(-254,-188,86+225*u,9);
          ink(-193,-186,92+92*u*u,6);
          ink(-295,-174,129+385*pow(u,1.52),16);
          for(let j=0;j<17;j++)oval(g,-303+R()*41,-190+R()*297,1+R()*4,2+R()*9,'#3f2a4d5c');
          grain(g,848,844,37,310,'#ffffff68',1)
        });
        for(const x of [-96,0,96]){
          bar(g,x-45,421,90,54,steel(g,0,420,0,475));bar(g,x-42,421,1.2,54,'#333')
        }
        oval(g,0,680,451,230,steel(g,-174,489,139,836),'#2d1f39',7);
        oval(g,0,681,410,203,linear(g,-66,501,47,764,'#b57265','#e6ac90','#fcc9a3'),'#573243',10);
        oval(g,0,689,372,181,null,'#fff4cf92',4)
      })
    }
    const type={x:cx+14*s,y:cy+27*s,w:r*1.68,h:r*.58,font:'instrument',mat:'print',ink:'#180f2c',edge:'#e9eef8',angle:tilt+.026,wave:7*k,bend:10};
    const seamWorld=pieces(1).reverse().concat(pieces(6).slice(1)).map(([x,y])=>[cx+s*(x*cos(tilt)-y*sin(tilt)),cy+s*(x*sin(tilt)+y*cos(tilt))]);
    for(const side of [-1,1]){
      const crack='M'+[side*W,-H]+' L'+seamWorld.join(' L')+' L'+[side*W,H]+'Z';
      const offset=side===1?s*(7+3.5*sin(t*3)+8*k):0;
      clip(g,crack,()=>z.say({...type,x:type.x+offset*.21,y:type.y+offset,angle:type.angle+(side>0 ? .019*k:0)}))
    }
    if(z.art)at(g,cx,cy,tilt,s,s,()=>{
      disk(g,0,0,421,()=>{
        for(const i of [1,3,6,8]){
          const d=seam(i);
          stroke(g,d,'#1110339c',2.5+2*k);
          g.save();g.translate(-3,-1);stroke(g,d,'#fff',1.7);g.restore()
        }
        for(const p of [[117,-61],[126,-63],[110,-53]])prism(g,...p,5,20,.62,'#fff');
        ink(296,-242,237+u*293,7.3);
        drop(g,-259,64+234*pow(u,1.5),12,'#45405c',1.57)
      });
      prism(g,302,-346,65,112,.24,'#fff',.8+.19*cos(t*4));
      prism(g,-425,128,24,61,-.3,'#fff')
    })
  }

  // The till bites the roll. A moving tape, a shadow underneath, an accordion of printed stock on top.
  function till(g,z){
    const {W,H,t,tall,u,k}=z;
    const theta=-.115+.047*sin(t*2.7),fw=min(W*.815,1260),dx=.035*W*cos(t*.85);
    const top=-H*.36,feed=H*(.315+.39*u)+9*k;
    const y0=H*(.185+.045*sin(t*3));
    const l=-fw*.5,r=fw*.5, pace=H*.055;
    const fold=clamp((u-.24)*2.1);
    function tickets(g){
      const R=rand(701);
      for(let i=0;i<80;i++){
        const w=2+5*R(),x=fw*(-.425+i*.0106),ht=H*(.072+.019*R());
        if(i%7!==3)bar(g,x,-ht,w,ht,'#171313')
      }
    }
    if(z.art){
      ground(g,z,linear(g,-.44*W,0,.37*W,H*.4,'#f95900','#ff891d','#ff4b11'));
      grain(g,W,H,30,485,'#ffe4b648',2);
      at(g,dx,0,theta,1,1,()=>{
        const rim=.62*fw;
        bar(g,-rim-13,-H*.75,rim*2.1,H*.57,'#45171280');
        bar(g,-rim,-H*.72,rim*2,H*.51,linear(g,0,-H*.55,0,-H*.22,'#363e51','#15192b','#2d2c3b','#090c1c','#4f5059'));
        for(let i=0;i<31;i++){
          const x=(-.533+i*.034)*fw;
          bar(g,x,top-112,7,67,'#020817');bar(g,x+7,top-111,2,68,'#abb4dd4a')
        }
        bar(g,l-25,top-11,fw+50,45,'#0c0c14');bar(g,l-18,top+19,fw+36,7,'#252128');
        for(const s of [-1,1]){
          const x=s*fw*.56;
          oval(g,x,top+7,14,14,steel(g,x-14,top,x+14,top));
          rail(g,x-8,top+10,x+7,top+4,'#10151f',3)
        }
        for(let j=0;j<5;j++)oval(g,r-163+j*29,top-33,6,6,j===floor(pos(t*5,5))?'#eaff6c':'#8fa61b');
        const end=y0+97;
        bar(g,l+33,top+34,fw,end-top-10,'#4e170d8c');
        bar(g,l,top,fw,end-top,linear(g,l,0,r,0,'#e1dec4','#fffef6','#f6f1dc','#fffffa','#faf7e9','#d9d4c3'));
        const d='M'+l+' '+top+' H'+r+' V'+end+' H'+l+'Z';
        clip(g,d,()=>{
          for(let i=0;i<23;i++){
            const y=top+pos(i*pace+feed,pace*23),R=rand(311+i);
            if(y>-.139*H&&y<.146*H||y>end+96)continue;
            if(i%7===1){at(g,0,y,0,1,.59,()=>tickets(g));continue}
            if(i%6===5){sew(g,'M'+(l+40)+' '+y+' h'+(fw-80),'#302c27',3,9,6);continue}
            const n=3+floor(R()*7);
            for(let j=0;j<n;j++){
              const x=l+fw*(.065+j*.045);
              bar(g,x,y,fw*.038*R()+4,4+10*R(),'#2d2b37')
            }
            for(let j=0;j<6;j++){
              const x=r-fw*(.09+j*.027);
              bar(g,x,y,fw*.014,9+4*R(),'#171132')
            }
            rail(g,l+.106*fw,y+19,r-.071*fw,y+19,'#63583e4c',1.4)
          }
          for(const s of [-1,1]){
            const xx=s*.474*fw;
            rail(g,xx,top,xx,end,'#aa351d7a',2);
            for(let j=0;j<24;j++)oval(g,xx,top+pos(j*.039*H+feed,.936*H),4.6,4.6,'#ed540e')
          }
          for(let j=0;j<12;j++){
            const yy=-H*.14+j*.023*H;
            rail(g,-.415*fw,yy,.415*fw,yy,'#7b695320',1)
          }
          grain(g,fw,H,808,408,'#5e3c1a2c',1.1)
        });
        bar(g,l,top,fw,35,linear(g,0,top,0,top+35,'#130d13ac','#6a624300'))
      })
    }
    z.say({x:dx,y:6-11*k,w:fw*.828,h:.206*H,font:'jersey',mat:'print',angle:theta,ink:'#17203a',edge:'#fffef2',bend:7,wave:3});
    if(z.art)at(g,dx,0,theta,1,1,()=>{
      const y=y0+19,bt=H*.64;
      path(g,'M'+l+' '+y+' H'+r+' L'+(r+128*fold)+' '+bt+' H'+(l+126*fold)+'Z',linear(g,0,y,0,bt,'#fff8ea','#c2b9a2','#f8edd8','#ebe3ce','#fffcf4'));
      for(let j=0;j<4;j++){
        const yy=y+j*41,stretch=33+10*sin(t*4+j*.7),offset=fold*48*(j%2+.4*j);
        path(g,'M'+(l+offset)+' '+yy+' h'+fw+' l'+(stretch-71)+' 54 h'+(-fw)+'Z',linear(g,0,yy,0,yy+54,'#fff9e9','#d9ccb4','#ad9e88'));
        rail(g,l+offset+21,yy+1,r+offset-15,yy+1,'#ffffffeb',3);
        sew(g,'M'+(l+offset+56)+' '+(yy+18)+' h'+(fw-99),'#23193594',3,12,5)
      }
      at(g,fold*73,bt*.89,.024,.91,.94,()=>tickets(g));
      drop(g,fw*.373,y+60+36*u,12,'#ed4a1f',1.46)
    })
  }

  // Missed call. The velvet presentation case contains a gilded chess pawn.
  function wager(g,z){
    const {W,H,t,tall,u,k}=z;
    const open=clamp((u+.06)*2.8),lift=1-pow(1-open,3),vib=sin(t*82)*(.5+.5*sin(t*9));
    const rx=tall?W*.04:W*.08,ry=tall?H*.081:H*.068,s=min(W/891,H/914)*1.04;
    const roll=.071*sin(t*.73)-.067;
    const velvet=(dy)=>linear(g,-381,dy,405,dy+100,'#1d020e','#831831','#d54052','#8d081e','#3d0010','#a00829');
    function pawn(){
      const p='M0 -325 C-77 -325 -89 -237 -28 -217 Q-41 -203 -70 -193 Q-87 -178 -56 -153 Q-38 -84 -104 -45 Q-140 -39 -129 -13 Q-159 2 -143 19 Q-109 52 0 52 Q109 52 143 19 Q159 2 129 -13 Q140 -39 104 -45 Q38 -84 56 -153 Q87 -178 70 -193 Q41 -203 28 -217 C89 -237 77 -325 0 -325Z';
      path(g,p,brass(g,-120,-50,118,-39),'#371412',5);
      clip(g,p,()=>{
        oval(g,0,-269,59,57,glow(g,-21,-292,86,'#fff','#ffec93','#e3a650','#652006','#f8bc54'));
        oval(g,19,-245,43,12,'#4920146b');
        oval(g,-25,-293,16,6,'#fff9ee');
        for(const [y,r] of [[-202,63],[-167,78],[-47,124],[-17,142],[4,157]]){
          const d='M'+(-r)+' '+y+' q'+r+' 29 '+2*r+' 0';
          stroke(g,d,'#401207',8);
          g.save();g.translate(0,5);stroke(g,d,'#fffad3',4);g.restore()
        }
        stroke(g,'M-33 -149 Q-38 -92 -80 -57','#fff4ba',9)
      });
      prism(g,-34,-316,39,67,.23,'#fff',.63+.32*sin(3*t));
    }
    if(z.art){
      ground(g,z,linear(g,-W*.45,-H*.33,W*.43,H*.45,'#121b52','#1154ad','#3782dd','#002373'));
      for(let j=-4;j<=4;j++){
        const y=j*147;
        stroke(g,'M'+(-W*.62)+' '+y+' Q80 '+(y+390)+' '+W*.6+' '+(y+64),'#06124242',42);
        stroke(g,'M'+(-W*.62)+' '+(y-45)+' Q80 '+(y+350)+' '+W*.6+' '+(y+17),'#aacdff40',4)
      }
      at(g,-W*(tall ? .242:.305)+9*vib,-H*(tall ? .227:.053),-.4+.033*vib,.92,.92,()=>{
        const tel='M-141 -305 H141 Q179 -305 179 -263 V264 Q179 304 141 304 H-141 Q-179 304 -179 264 V-263 Q-179 -305 -141 -305Z';
        path(g,tel,'#051533',steel(g,-175,-268,175,277),13);
        at(g,0,0,0,.91,.94,()=>path(g,tel,linear(g,0,-264,-115,251,'#092546','#246cae','#36b3c9','#123f55')));
        bar(g,-41,-277,82,9,'#061329');
        for(let j=0;j<3;j++){
          const r=68+pos(t*77+j*39,115);
          oval(g,0,-61,r,r,null,'#deffff8c',2)
        }
        at(g,0,-61,.24*vib,1,1,()=>{
          path(g,'M-61 -8 Q-71 -26 -35 -33 Q4 -39 46 -29 Q67 -22 55 -3 L46 13 L23 7 L24 -9 Q0 -16 -25 -8 L-27 8 L-47 15Z','#eeffff')
        });
        oval(g,-76,205,29,29,'#ff424c');oval(g,72,206,29,29,'#2be1a6');
        for(let j=0;j<4;j++){
          const x=-219-j*23-vib*4;
          stroke(g,'M'+x+' -137 q-35 92 0 199','#acdeff8a',3.4)
        }
      });
      at(g,rx,ry,roll,s,s,()=>{
        oval(g,31,264,478,127,'#0814347d');
        at(g,0,-75+38*(1-lift),0,1,.17+.83*lift,()=>{
          const lid='M-369 33 L-406 -310 Q-419 -435 -307 -452 C-89 -474 92 -469 299 -451 Q413 -433 392 -327 L367 34Z';
          path(g,lid,velvet(-130),'#450a20',9);
          at(g,0,-21,0,.88,.855,()=>{
            path(g,lid,glow(g,-73,-238,421,'#dc3444','#8d1021','#450311','#1e040c'),'#ea8f78',3);
            sew(g,lid,'#f1ba9c',3,6,5)
          });
          for(let i=0;i<12;i++){
            const x=(i-5.5)*50;
            stroke(g,'M'+x+' -359 Q'+x*.65+' -331 '+x*.7+' -210','#00001524',4.4)
          }
        });
        const base='M-365 -81 Q-412 -69 -432 118 Q-453 260 -382 291 Q0 367 384 291 Q447 252 432 121 Q407 -67 368 -81Z';
        path(g,base,velvet(118),'#360718',7);
        stroke(g,'M-424 117 Q-44 205 424 117',brass(g,-432,72,432,115),6);
        oval(g,0,28,377,107,glow(g,0,65,351,'#27020e','#4e0010','#9e132a'),'#ff839643',4);
        oval(g,-7,43,174,28,'#1100099a');
        at(g,0,39*(1-lift),0,.87,.49+.46*lift,()=>pawn());
        at(g,0,231,0,1,1,()=>grain(g,744,157,861,365,'#ffd7bc36',1.7))
      })
    }
    z.say({x:rx-15*s,y:ry+227*s,w:722*s,h:141*s,font:'fraktur',mat:'stitch',ink:'#ffe3a2',edge:'#4c0117',angle:roll,bend:-23,wave:3});
    if(z.art)at(g,rx,ry,roll,s,s,()=>{
      for(const q of [-1,1]){
        const xx=q*341,yy=119-3*k;
        oval(g,xx,yy,18,14,brass(g,xx-13,yy-9,xx+9,yy+17));
        oval(g,xx,yy,5,5,'#730e11')
      }
      drop(g,277,56+57*u,11,'#eb3144',1.34)
    })
  }


  // Brass hotel revolving door, looking through one cylinder into another.
  function rotor(g,z){
    const {W,H,t,tall,u,k,heat,ice}=z;
    const rx=.58*W,ry=.121*H,top=-H*.375,bt=H*.345,angle=u*TAU-.58;
    const axis=sin(.7*t)*.036*W;
    function shaft(x,y,h,w){
      bar(g,x-w*.5,y,w,h,brass(g,x-w*.5,y,x+w*.5,y));
      rail(g,x-.31*w,y,x-.31*w,y+h,'#fff5b8c2',2);
      for(const d of [4,11,h-15,h-8]){
        bar(g,x-w*.56,y+d,w*1.12,5,'#632d0cb5');
        rail(g,x-w*.53,y+d,x+w*.53,y+d,'#fffed599',1.8)
      }
    }
    function door(a,front){
      const f=sin(a);
      if(front!==(f>0))return;
      const x=axis+rx*cos(a),off=f*ry,w=19+9*f,len=bt-top;
      const shape='M'+axis+' '+top+' L'+x+' '+(top+off)+' V'+(bt+off)+' L'+axis+' '+bt+'Z';
      path(g,shape,front?linear(g,axis,top,x,bt,'#00271c22','#eafbc01b','#faffef13','#2c405633'):'#f7ffba21','#faffe785',2.4);
      clip(g,shape,()=>{
        const posX=lerp(axis,x,.25+.18*cos(t+a));
        rail(g,posX,top-ry,posX-W*.2,bt+ry,'#ffffe229',front?32:87);
        rail(g,posX+27,top-ry,posX+27-W*.2,bt+ry,'#fafcbd42',3)
      });
      const trim=brass(g,axis,top,x,top+off);
      rail(g,axis,top,x,top+off,trim,w);
      rail(g,axis,bt,x,bt+off,trim,w+7);
      if(!front||abs(x-axis)>.16*W) {
        shaft(x,top+off,len,w);
        const yy=lerp(top,bt,.71);
        const p=lerp(axis,x,.4);
        const col=brass(g,p,yy+off*.4,x,yy+off);
        rail(g,p,yy+off*.4,x,yy+off,col,w*.73);
        rail(g,p,yy+off*.4-3,x,yy+off-3,'#fff5c88c',2);
        if(front) {
          prism(g,x-w*.22,yy+off,31,66,.08,'#fff',.46+.47*k);
          drop(g,x-18,yy+off+32,9,'#49635797',1.8)
        }
      }else{
        // The glint keeps crossing in front of the word when the solid stile goes edge-on.
        fade(g,clamp(.19+abs(x-axis)/(.2*W)),()=>shaft(x,top+off,len,w*.55))
      }
    }
    if(z.art){
      ground(g,z,linear(g,0,-H*.5,0,H*.5,'#12100c','#66521b','#e2f6c6','#9aae77','#384226','#101b14'));
      const r=rand(217);
      for(let j=0;j<20;j++){
        const xx=(pos(j/20+u*.44,1)-.5)*W*1.07,wd=16+r()*76;
        bar(g,xx,-H*.51,wd,H*1.04,j%3?'#1e2b1d93':'#ffffff41');
        for(let l=0;l<5;l++)bar(g,xx,H*(-.32+.17*l),wd-7,10,j%2?'#172716a0':'#b990596c')
      }
      oval(g,axis,bt,rx,ry*1.56,linear(g,0,bt-ry,0,bt+ry,'#152318','#958353','#e4bc73','#261912'), '#190e00',9);
      for(let j=0;j<11;j++)oval(g,axis,bt,rx*(1-j*.044),ry*(1.28-j*.055),null,j%3?'#392612af':'#ffeba298',3);
      oval(g,axis,top,rx*1.03,ry+27,linear(g,-rx,top,rx,top,'#483622','#b87829','#120e00','#ab8b5a','#221108'));
      oval(g,axis,top,rx*.93,ry*.87,'#0e2018',brass(g,-rx,top,rx,top),12);
      for(let i=0;i<8;i++){
        const a=i/8*TAU+angle;
        oval(g,axis+rx*.71*cos(a),top+ry*.58*sin(a),26,9,'#fff9ce','#8c541e',4)
      }
      for(let i=0;i<4;i++)door(angle+i*PI*.5,false);
      shaft(axis,top,bt-top,69);
      const rim=brass(g,-W*.5,top,W*.5,top);
      stroke(g,'M'+(-W*.56)+' '+top+' Q'+axis+' '+(top+ry*1.98)+' '+W*.58+' '+top,rim,48);
      stroke(g,'M'+(-W*.56)+' '+(top+5)+' Q'+axis+' '+(top+ry*1.98)+' '+W*.58+' '+(top+5),'#fff9dcdf',4)
    }
    z.say({x:W*.112*cos(angle),y:H*.03*sin(angle),w:W*(.711+.082*sin(angle)),h:H*(.19+.051*sin(angle)),font:'any125',mat:'chrome',angle:.078*sin(angle),edge:'#0f251b',bend:38*cos(angle),wave:4*k});
    if(z.art){
      for(let i=0;i<4;i++)door(angle+i*PI*.5,true);
      for(const s of [-1,1])shaft(s*W*.473,-H*.56,H*1.12,70)
    }
  }

  // The drop grows huge at the billboard lip, then keeps pace with a long dive past the windows.
  function highrise(g,z){
    const {W,H,t,tall,u,k}=z;
    const dive=pow(u,1.52),travel=H*(3.25*dive+.18*u);
    const drift=W*(.06-.18*u),yy=-.135*H-travel;
    const posterW=.86*W;
    function poster(){
      const w=posterW,h=.555*H,l=-w*.5,r=w*.5,top=-h*.5;
      for(let i=0;i<11;i++){
        const x=l+w*i/10;
        rail(g,x,top,x,h*1.38,'#171334',13);rail(g,x+4,top,x+4,h*1.38,'#756d98',2.6);
        if(i<10){
          rail(g,x,h*.45,x+w/10,h*1.1,'#36234c',6);rail(g,x+w/10,h*.45,x,h*1.1,'#221636',6)
        }
      }
      bar(g,l-10,top-10,w+20,h+20,'#110e2a');
      bar(g,l,top,w,h,linear(g,l,top,r,h*.4,'#ffe8c8','#fff8de','#ffceb3','#ffaf92'));
      const b=min(w/960,h/475);
      at(g,w*.239,-h*.017,-.24,b,b,()=>{
        const flacon='M-86 -194 L86 -194 L86 -118 Q176 -112 167 -63 L147 167 Q142 188 123 188 H-123 Q-142 188 -147 167 L-167 -63 Q-176 -112 -86 -118Z';
        path(g,flacon,linear(g,-158,0,163,0,'#cc0924','#ff5127','#ff9983','#ff5225','#c71024'),'#7d1326',6);
        bar(g,-88,-214,176,77,steel(g,-88,0,88,0));
        stroke(g,'M-79 -102 Q-145 -101 -143 -46 L-127 133 M-113 153 L88 154','#fff1d3',12);
        prism(g,-92,-99,52,84,.27,'#fff')
      });
      for(let j=0;j<5;j++){
        const x=l+(j+.53)*w/5;
        rail(g,x,top,x,top-25,'#1c112b',7);
        bar(g,x-48,top-39,96,18,'#211635');
        bar(g,x-40,top-24,80,5,'#fff5cd');
        path(g,'M'+(x-28)+' '+top+' l-65 '+h*.88+' h186 L'+(x+28)+' '+top+'Z',linear(g,x,top,x,top+h,'#fffbea92','#fff7db00'))
      }
      for(let j=1;j<6;j++)rail(g,l+j*w/6,top,l+j*w/6,h*.5,'#bd594139',2);
      bar(g,l-41,h*.48,w+57,19,'#2a1835')
    }
    function block(s,j,fast){
      const r=rand(631+11*j+s*9),m=fast?1:.27;
      const x=s*W*(fast ? .48+j*.123:.163+j*.19)+drift*m;
      const h=H*(fast ? .82+.08*j:.47+.035*j),w=W*(fast ? .24:.207);
      const top=H*(fast ? .49+.27*j:.21-.305*j)-travel*m;
      if(top>H*.51)return;
      const wall=fast?'#101027':'#43396d',fin=fast?'#383765':'#8172ba';
      at(g,x,top,.046*s,s,1,()=>{
        bar(g,-w*.5,0,w,H*4.97,wall);
        bar(g,-w*.5,0,w*.244,H*4.97,fin);
        bar(g,-w*.526,-20,w*1.04,21,'#1b162c');
        for(let i=0;i<5;i++){
          const xx=w*(-.45+.2*i);
          bar(g,xx-3,0,3,H*4.8,fast?'#d18c6f':'#7e72aa')
        }
        const count=floor((.56*H-top)/(h/7))+1;
        for(let row=0;row<=count;row++){
          const y=row*h/7+23;
          for(let l=0;l<5;l++){
            const light=r()>.62;
            if(y+top<-.55*H||y+top>.55*H)continue;
            const x=w*(-.45+.2*l);
            bar(g,x,y,w*.137,h*.085,light?(l%3?'#ffd3a0':'#ff6e4a'):'#0f102e');
            bar(g,x,y+h*.082,w*.152,3,'#de966f');
            if(light)bar(g,x+.06*w,y,4,h*.084,wall)
          }
          if(row%4===0)bar(g,-w*.53,y-11,w*1.09,12,'#080e23')
        }
      })
    }
    if(z.art){
      ground(g,z,linear(g,0,-H*.53,0,H*.53,'#5443d4','#9a8cf3','#f69bba','#ff7640'));
      const r=rand(357);
      for(let i=0;i<17;i++){
        const xx=(r()-.5)*W,yy=H*(.07+r()*.45)-travel*.113;
        bar(g,xx,yy,W*.092,H*1.4,'#3724595e');
        rail(g,xx,yy,xx+W*.085,yy,'#ffb3b0',3);bar(g,xx+21,yy-44,3,44,'#4d4166')
      }
      for(const s of [-1,1])for(let i=2;i>=0;i--)block(s,i,false);
      if(yy>-.5*H-H*.78)at(g,-.06*W,yy,-.054,1,1,poster);
      for(let i=0;i<34;i++){
        const x=(r()-.5)*W,y=H*(pos(i*.923-4*dive)-.5);
        rail(g,x,y,x+2,y-14-u*97,i%4?'#fff5e843':'#ffb69e85',1+r()*2)
      }
    }
    const p=clamp((u-.11)*1.61);
    z.say({x:W*(-.111+.16*p),y:H*(-.13+.34*pow(p,1.6)),w:W*(.622+.183*p),h:H*(.25+.11*p),font:'anton',mat:p>.12?'flash':'print',ink:p>.12?'#fff3c7':'#4a1543',edge:p>.12?'#171233':'#ffe6b4',angle:-.049-.073*sin(6*p),wave:27*p,bend:17*p});
    if(z.art){
      for(const s of [-1,1]){block(s,1,true);block(s,0,true)}
      const x=W*(.179-.042*sin(t*4)),y=H*(.132+.183*u);
      drop(g,x,y,18+16*dive,'#ed5f45',1.26+u);
      prism(g,x-16,y-20,14,32,.16,'#fff');
      for(let i=0;i<3;i++){
        const y=H*(pos(-dive*2.7+.66+i*.28,1.45)-.61);
        if(u>.33){
          const x=(i%2?1:-1)*.477*W;
          at(g,x,y,i%2?-.11:.14,1,1,()=>{
            bar(g,-.109*W,-5,.218*W,17,'#17102a');bar(g,-.109*W,-6,.218*W,3,'#e89474');
            for(let j=0;j<11;j++)bar(g,W*(-.102+j*.02),-48,3,46,'#141028');
            bar(g,-.107*W,-49,W*.214,3,'#2f1e36')
          })
        }
      }
    }
  }

  // Theatre red, not photographic grain: broad velvet pile gullies and metallic twisted bullion.
  function velour(g,z){
    const {W,H,u,t,k,heat,ice,tall}=z;
    const close=clamp(.232*u+.768*pow(u,5));
    const gap=W*(.427-.463*close),fall=H*(.012+.07*u*u);
    const hemY=-H*.28;
    function textile(s,rear){
      const pitch=(tall?109:131)*(rear ? .8:.96),n=Math.ceil(W*.73/pitch)+3;
      at(g,0,0,0,s,1,()=>{
        const edge=rear?-.093*W:gap;
        const bend=rear ? .034*W:.097*W;
        const wind=sin(t*1.42+s)*14+k*7;
        function contour(a,rev){
          const x=edge+a*pitch,top=x-42,bottom=x+wind+sin(a*1.08+t)*24;
          const nx=x+bend+21*cos(t*.81+a*.52)-21*close,ny=-H*.05+12*sin(a*.25+t);
          const ax=x-bend*.38, ay=H*.37+fall;
          const A=[top,-H*.64],B=[nx,ny],C=[ax,ay],D=[bottom,H*.64];
          return rev?' L'+D+' C'+C+' '+B+' '+A:'M'+A+' C'+B+' '+C+' '+D
        }
        for(let j=n;j>=0;j--){
          const xx=edge+j*pitch;
          const d=contour(j,false)+contour(j+1.06,true)+'Z';
          const dye=rear?['#1b0523','#4c0729','#92062d','#611037','#28051f','#13071b']:['#240313','#6a0525','#bc0d36','#ee3556','#ad0c34','#720628','#3f041e','#23071c'];
          const paint=linear(g,xx-16,H*.4,xx+pitch,H*.32,...dye);
          path(g,d,paint,paint,3);
          clip(g,d,()=>{
            stroke(g,contour(j+.51,false),'#ff819928',pitch*.42);
            stroke(g,contour(j+.37,false),'#ff779842',pitch*.1);
            stroke(g,contour(j+.028,false),'#1301185f',pitch*.21);
            for(let l=1;l<11;l++)stroke(g,contour(j+l*.0902,false),l%3?'#ff80880e':'#3501142b',1.2);
            bar(g,xx-100,-.56*H,pitch+227,1.12*H,linear(g,0,-.5*H,0,.51*H,'#12031161','#ef003000','#ef386315','#35041564'))
          })
        }
        if(!rear){
          const d=contour(.002,false);
          stroke(g,d,'#280010',14);stroke(g,d,'#f4747a',5.1);sew(g,contour(.09,false),'#faa885',2,5,4);
          const x=gap+W*.115+26*sin(t*.71),y=.246*H;
          const cord='M'+(.69*W)+' '+(-H*.394)+' Q'+(.54*W)+' '+(H*.174)+' '+x+' '+y+' q-16 62 2 103';
          stroke(g,cord,'#4a0f1f',25);
          stroke(g,cord,brass(g,0,-H*.23,0,H*.39),18);
          sew(g,cord,'#ffdda0',8,3,6);
          const a=.1*sin(t*2.4+s)+.044*k;
          at(g,x+2,y+97,a,1,1,()=>{
            const R=rand(289);
            for(let j=0;j<44;j++){
              const end=-48+j*2.3,ly=113+28*R();
              const d='M'+end*.29+' 14 Q'+(end*.67+12*sin(t+j*.07))+' 62 '+end+' '+ly;
              stroke(g,d,j%3?'#d59040':'#ffe498',2+R()*2)
            }
            oval(g,0,2,28,33,brass(g,-26,-8,24,10),'#3a0920',2.5);
            for(let j=0;j<3;j++)bar(g,-28,20+j*6,56,6,brass(g,-28,0,28,0));
            prism(g,-13,-13,15,37,.22,'#fff3b7');
            if(s===1)drop(g,24,142+15*sin(t*3),9,'#ffc469',1.51)
          })
        }
      })
    }
    if(z.art){
      ground(g,z,'#4d0625');textile(-1,true);textile(1,true);
      bar(g,-W*.51,-.55*H,W*1.02,1.1*H,glow(g,.03*W,hemY+H*.28,.73*H,'#ff2d673d','#4c0b3727','#14011793'));
      for(let j=-1;j<2;j++){
        const x=.38*W*j;
        const d='M'+(x-.25*W)+' '+(-H*.54)+' Q'+x+' '+(-H*(.17+.055*j*j))+' '+(x+.25*W)+' '+(-.54*H);
        stroke(g,d,'#2b0519',67);stroke(g,d,'#761333',48);stroke(g,d,'#a92138',17);
        sew(g,d,'#fdd29d',4,8,4)
      }
    }
    z.say({x:9*sin(t*1.7),y:H*(-.205+.306*(1-pow(1-u,3))),w:W*(.717-.133*close),h:H*(tall ? .245:.29),font:'bodoni',mat:'stitch',ink:'#ffe7a9',edge:'#350322',wave:13+5*k,bend:-19});
    if(z.art){textile(-1,false);textile(1,false)}
  }
  return {catwalk,fallStone,street,organza,fastening,vanity,till,wager,rotor,highrise,velour}
})();
function runway(g,z){vOne.catwalk(g,z)}
function slip(g,z){vOne.fallStone(g,z)}
function frame(g,z){vOne.street(g,z)}
function dress(g,z){vOne.organza(g,z)}
function corset(g,z){vOne.fastening(g,z)}
function compact(g,z){vOne.vanity(g,z)}
function receipt(g,z){vOne.till(g,z)}
function ringbox(g,z){vOne.wager(g,z)}
function revolving(g,z){vOne.rotor(g,z)}
function leap(g,z){vOne.highrise(g,z)}
function curtain(g,z){vOne.velour(g,z)}

  // A bathroom door opens onto the cathedral of the campaign.
  function cubicle(g,z){
    const {W,H,tall,t,u,art}=z;
    const open=ease((u-.04)/.32), door=W*(1-open)*.5;
    const s=min(W/1210,H/1170),rng=rand(388);
    if(art){
      sweep(g,z,"#170d41","#593e99","#ff9444","#1b153a");
      // The blue-and-gold tiles turn into a stained-glass apse.
      for(let j=0;j<20;j++)for(let i=-16;i<16;i++){
        const w=max(W/32,H/20),x=w*i,y=-H/2+w*j;
        const tint=["#556bbe","#d5e0dc","#543979","#e2a443","#3caed2","#9d342e"];
        bar(g,x,y,w-2,w-2,tint[floor(rng()*6)]+"91");
        path(g,"M"+x+" "+y+"l"+(w-2)+" "+(w-2)+"h"+(2-w)+"Z","#0908383b");
      }
      at(g,0,0,0,s,s,()=>{
        for(let i=0;i<6;i++) {
          const r=620-48*i;
          const d="M-"+r+" 690V-70Q-"+r+" -370 0 "+(-r-78)+"Q"+r+" -370 "+r+" -70V690";
          path(g,d,i===5?linear(g,0,-445,0,512,"#3e2e8b","#ff982f","#fff6ad","#f76b35","#4a1448"):null,i%2?"#fff0a1":"#371d50",27);
        }
        for(const i of [-1,1])at(g,0,0,0,i,1,()=>{
          for(let j=0;j<9;j++){
            const x=370+j*42,y=-92-j*43;
            panel(g,x,y,39,581-y,16,gold(g,x,39),"#532312",3);
            oval(g,x+19.5,y+20,14,9,"#261341","#ffed99",3);
            bar(g,x+5,y+48,30,7,"#481d22");
          }
          // Chrome air dryers with banks of organ pipes.
          panel(g,382,76,306,330,49,linear(g,388,98,596,411,"#322364","#f5ffff","#73bbe4","#201043","#fff","#73bede"),"#ffefa7",8);
          panel(g,413,252,238,91,16,"#1b103e","#fff1a7",6);
          for(let j=0;j<14;j++)bar(g,429+15*j,259,7,76,gold(g,429+15*j,8));
        });
        oval(g,0,-62,566,560,glow(g,0,-65,568,"#fff","#fff99cd6","#fff38c4b","#ffeb8600"));
        for(let j=-5;j<=5;j++) {
          const x=j*61;
          path(g,"M0 -440L"+x+" 364l"+(36+7*sin(t*4+j))+" 0Z","#fff7b745");
        }
        for(let j=0;j<5;j++)bar(g,-369-j*43,263+j*69,738+j*86,65,linear(g,0,263+j*69,0,328+j*69,"#fff9b7","#cf8e44","#411237"));
        at(g,0,40,.028*sin(t*3),.53,.53,()=>flask(g,z,true));
        glint(g,-82,-168,100+52*sin(t*4));
      });
    }
    z.say({x:0,y:H*.315,w:W*.76,h:H*.22,font:"fraktur",mat:"print",ink:"#41133b",edge:"#ffebb0",bend:-40});
    if(!art)return;
    for(const i of [-1,1])at(g,i*(W*.495-door),0,0,i,1,()=>{
      const w=W*.56;
      bar(g,0,-H,w,H*2,linear(g,0,0,w,0,"#193833","#708179","#577470","#2a4848"));
      bar(g,0,-H,10,2*H,"#9fe4c2");
      for(let j=0;j<76;j++){
        const x=rng()*w,y=rng()*H-H*.5;
        path(g,"M"+x+" "+y+"l"+(rng()*78)+" "+(rng()*28-14),null,"#ffebc36a",rng()*3);
      }
      for(let j=0;j<6;j++)at(g,w*(.1+.77*rng()),(rng()-.5)*H,rng()*2-.8,.6+rng(),.65,()=>{
        path(g,"M-66 37Q64 -67 43 -100L-41 56L66 -13M-79 86L92 9M-21 -87L41 69",null,j%2?"#321530":"#d2d7a1",5);
      });
      panel(g,15,-42,131,117,6,gold(g,16,130),"#252b34",6);
      oval(g,76,8,35,35,"#17232d","#fff7c0",4);
      bar(g,35,3,111,12,"#d6ddd4");
    });
    fade(g,ease((u-.76)/.24),()=>bar(g,-W,H*.29,W*2,H*.28,linear(g,0,H*.29,0,H*.5,"#defcff00","#eaffff","#73cbeb")));
  }

  function bag(g,z){
    const {W,H,u,t,k,art}=z;
    const s=min(W/1130,H/839),q=ease(u*2.7),Y=54+22*sin(3*t);
    if(art){
      sweep(g,z,"#4d121b","#ee6432","#ffae43","#e3290b");
      at(g,0,Y,-.065,s,s,()=>{
        const d="M-628 495L-570 -164Q-539 -211 -430 -202H432Q544 -212 574 -147L636 500Z";
        for(const i of [1,-1]){
          const h="M-307 -126C-355 -715 320 -715 290 -126";
          at(g,0,i*68,0,1,1,()=>{path(g,h,null,"#300b22",79);path(g,h,null,"#911432",51);path(g,h,null,"#ed6a66",8);});
        }
        path(g,d,linear(g,-530,-182,380,388,"#240521","#83112d","#3e0718","#690b26","#140419"),"#270a16",14);
        clip(g,d,()=>{
          for(let j=-11;j<12;j++)for(const i of [-1,1])path(g,"M"+(j*92)+" -230l"+(i*774)+" 810",null,i<0?"#f552723c":"#09000aaa",12);
          path(g,"M-600 -232Q0 472 600 -232",null,"#27051e",78);
          path(g,"M-600 -234Q0 460 600 -234",null,"#ff8b67",6);
        });
        at(g,0,67,0,1,1,()=>{
          oval(g,0,0,291,80+102*q+16*k,"#13061a",gold(g,-305,611),24);
          for(let i of [-1,1])at(g,0,-i*(45+125*q+22*k),0,1,i,()=>{
            path(g,"M-317 52Q-103 -117 0 -41Q97 -137 317 52Q0 -5 -317 52",gold(g,-320,644),"#45171b",6);
          });
          glint(g,108,-96-q*90,80);
        });
      });
    }
    const a=.21+.79*ease(u*2);
    z.say({x:0,y:Y+32-u*174,w:W*.777*a,h:H*.34*a,angle:-.07,mat:"smoke",font:"instrument",ink:"#ffefd7",edge:"#42091c",wave:12});
  }

  function dresser(g,z){
    const {W,H,t,k,art,u}=z;
    if(art){
      sweep(g,z,"#381325","#ff6644","#541130");
      for(let j=0;j<7;j++)at(g,W*.54*sin(j*12.01),-H/2+H*j/6,sin(j*2.4)*.36,1,1,()=>{
        bar(g,-400,-142,800,285,j%2?"#ff7741":"#d791bf");
        bar(g,-400,-107,800,13,"#712331");
        mast(g,0,21,298,"#61201d");
        bar(g,-261,-142,49,285,gold(g,-261,49));
      });
    }
    at(g,0,35*sin(t*3),.105-.19*u,1,1,()=>{
      const w=W*.79,h=min(w*.516,H*.62);
      if(art){
        for(let j=5;j>=0;j--)at(g,-j*11,j*21,.072*j,1,1,()=>{
          bar(g,-w/2,-h/2,w,h,j%2?"#8e907e":"#d5e4bd");
          panel(g,-w*.476,-h*.442,.952*w,h*.884,15,null,"#256251",5);
        });
        for(let j=0;j<24;j++)oval(g,0,0,w*(.427-j*.007),h*(.331+.044*sin(j)),null,"#2578775d",2);
        for(let i of [-1,1])for(let j of [-1,1])oval(g,i*w*.417,j*h*.324,h*.091,h*.091,"#18534d","#c0ebbc",8);
        const x=-w*.32,r=h*(.066+.42*u);
        oval(g,x,-h*.207,r,r,glow(g,x,-h*.207,r,"#b80021","#b40027cf","#f50e2021"));
        for(let j=1;j<=6;j++)pearl(g,x+j*36,h*.33*sin(j*18),12+j*3,"#d10018");
      }
      z.say({x:0,y:0,w:w*.813,h:h*.48,font:"bodoni",ink:"#153b2e",edge:"#dce4ad",mat:"print"});
    });
  }

  // The same apartment in plan, perspective and reflection. In the last
  // campaign we cross the wall in eighths and see moving ads on the paper.
  function bedroom(g,z){
    const {W,H,t,u,tall}=z;
    sweep(g,z,"#30233f","#8d5975","#b98979","#e9ae83");
    const R=max(W,H)*.844;
    for(let i=-16;i<=16;i++)bar(g,i*R/13,-R,2,2*R,"#3e2e4d66");
    at(g,-W*.163,H*.01,.063,1,1,()=>{
      panel(g,-W*.38,-H*.39,W*.76,H*.78,54,"#33233a");
      panel(g,-W*.37,-H*.38,W*.74,H*.724,57,linear(g,-W*.42,0,W*.33,121,"#963e57","#f5b293","#d36e64","#822343"));
      for(let j=0;j<2;j++)at(g,(j-.5)*W*.31,-H*.2,.04-j*.093,1,1,()=>{
        panel(g,-W*.147,-H*.108,W*.294,H*.216,46,glow(g,0,0,W*.148,"#fff4c9","#ecbbaf","#b97680"));
        oval(g,0,0,92,55,glow(g,0,0,93,"#6e375d55","#fff0"));
      });
      for(let j=0;j<12;j++){
        const y=H*.02+j*H*.026;
        path(g,"M"+(-W*.36)+" "+y+"q"+W*.18+" "+(-44+23*sin(j*4))+" "+W*.36+" 0t"+W*.36+" 0",null,"#66143138",27);
      }
    });
    bar(g,W*.258,-H*.37,W*.272,H*.44,"#2e2140");
    oval(g,W*.39,-H*.21,111,111,"#fff1c8","#70404b",6);
    for(let j=0;j<7;j++)at(g,W*.35,H*.13+j*31,j*.39-1,1,1,()=>{
      bar(g,-109,-64,218,128,j%2?"#dfebdc":"#cb7769");mast(g,0,0,156);
    });
    for(let j=-4;j<=5;j++)at(g,0,j*136,-.34,1,1,()=>bar(g,-W,0,W*2,64,"#160c353c"));
  }
  function blank(g,z){
    if(z.art)sweep(g,z,"#dbdcd8","#dbdcd8");
    z.say({x:0,y:8-z.u*12,w:z.W*.64,h:z.H*.135,mat:"print",font:"instrument",ink:"#595955"});
    if(z.art)oval(g,11,z.H*.21+z.u*9,6,6,"#a4a6a4");
  }
  function ceiling(g,z){
    const {W,H,art,t,u,k}=z;
    if(art){
      at(g,0,0,.126*sin(t),1.18-.13*u,1.18-.13*u,()=>bedroom(g,z));
      bar(g,-W,-H,2*W,2*H,"#16093351");
    }
    const a=1-.8*ease((u-.35)/.56);
    z.say({x:0,y:H*(.11-.23*u),angle:-.085+.17*u,w:W*(.54+a*.21),h:H*.24,font:"instrument",mat:"smoke",ink:"#ffe6d4",edge:"#392737"});
    if(art){
      const R=(158+k*21)*a;
      pearl(g,-W*.16+116*u,-H*.29+H*.57*u*u,R);
    }
  }
  function sideways(g,z){
    const {W,H,t,u,art}=z;
    const turn=(ease(u*4)+ease(u*4-1)-ease(u*4-2)*2+ease(u*4-3))*PI/2;
    if(art)at(g,0,0,turn,1.28,1.28,()=>bedroom(g,{...z,W:max(W,H),H:max(W,H)}));
    z.say({x:sin(turn)*W*.11,y:H*.23*cos(turn),angle:.15*sin(turn*1.6),w:W*.74,h:H*.26,font:"any125",mat:"print",ink:"#feead2",edge:"#321931"});
  }
  function water(g,z){
    const {W,H,t,u,art}=z;
    if(art){
      sweep(g,z,"#256384","#109496","#083b65","#151237");
      for(let j=0;j<31;j++) {
        const x=(j/30-.5)*W;
        path(g,"M"+x+" "+(-H*.53)+"q"+(127*sin(t+j))+" 540 -146 "+H*1.2+"l-"+(21+15*sin(j))+" 0Z","#a7ffff1e");
      }
      for(let j=0;j<23;j++){
        const y=H*(j/23-.5);
        path(g,"M"+(-W/2)+" "+y+"q"+W*.26+" "+(56*sin(t*.71+j))+" "+W*.5+" 0t"+W*.5+" 0",null,"#caffec2d",7+j%7);
      }
    }
    z.say({x:0,y:H*(.38*u-.22),wave:24,bend:41*sin(2*t),w:W*.81,h:H*.33,font:"pinyon",mat:"smoke",ink:"#ddffff",edge:"#44c5d5"});
    if(art)for(let j=0;j<33;j++)pearl(g,.48*W*sin(14.86*j+t*.16),H*(.51-((j*.136+t*(.04+j*.0017))%1)),3+j*j%37,"#004378");
  }
  function dead(g,z){
    const {W,H,u,t,art}=z;
    if(art){
      sweep(g,z,"#000511","#292341","#51424b");
      const d="M-72 "+(-H*.12)+"L"+(-W*.47)+" "+H*.6+"H"+W*.47+"L72 "+(-H*.12)+"Z";
      path(g,d,linear(g,0,-H*.12,0,H*.5,"#fce5b5","#75594f","#251d32"));
      for(let i of [-1,1])for(let j=0;j<7;j++)at(g,i*(198+86*j),56*j-43,.12*i,.68+j*.136,.68+j*.136,()=>{
        for(let l=0;l<3;l++){
          panel(g,-62,-139-l*19,124,111,18,"#171723","#9b8985",2);
          path(g,"M-66 77V-14H66V77M-67 -128V-14",null,"#9e7d6a",5);
        }
      });
      path(g,"M0 -240L-240 311H240Z","#fff8d520");
      bar(g,-3,-H*.5-50,6,H*.5-235,"#090411");
      oval(g,0,-236,217,217,glow(g,0,-236,215,"#fff","#ffa87e55","#ff970000"));
      oval(g,0,-233,33,40,"#fff7dd");
    }
    z.say({x:0,y:H*(.133+u*.102),w:W*(.51+.18*u),h:H*.227,bend:9,font:"bodoni",mat:"print",ink:"#f7dbc3",edge:"#2d1820"});
  }
  function door(g,z){
    const {W,H,art,t,u}=z;
    if(art){
      sweep(g,z,"#15142b","#241725","#654135");
      const w=min(W*.93,H*1.15);
      panel(g,-w/2,-H*.56,w,H*.88,9,linear(g,-w*.5,0,w*.5,0,"#382e41","#715347","#412733"),"#110f24",29);
      for(let i=-1;i<=1;i+=2)panel(g,i*w*.219-w*.18,-H*.457,w*.36,H*.689,9,null,"#230f2269",23);
      bar(g,-w/2,H*.325,w,19,"#fff9af");
      oval(g,0,-H*.231,213,213,glow(g,0,-H*.231,212,"#ffeda6","#ffb54849","#ff8b1000"));
      oval(g,0,-H*.231,58,58,gold(g,-55,110));oval(g,0,-H*.231,37,37,"#fffde2");
      for(let i=0;i<14;i++){
        const x=w*(.581-i*.024),y=-H*.121+81*sin(i*PI/13);
        oval(g,x,y,w*.022,i%2?7:19,null,"#211722",14);
        oval(g,x-2,y-2,w*.022,i%2?7:19,null,gold(g,x-23,46),9);
      }
      for(let i=0;i<15;i++)at(g,W*.35*sin(14*i),H*.392+60*cos(i),.31*sin(i*6.6),1,1,()=>{
        bar(g,-166,-66,333,131,i%2?"#c9b8ab":"#efa095");mast(g,0,0,184);
      });
    }
    z.say({x:0,y:.121*H,w:min(W*.816,H*1.04),h:H*.255,mat:"print",ink:"#fff5d5",edge:"#250d19",font:"sixcaps"});
    if(art){
      const a=ease((u-.65)/.35);
      at(g,0,H*.4*(1-a),.28*(1-a),1+W*a/383,1+H*a/169,()=>{
        bar(g,-230,-104,460,208,"#cff0ee");mast(g,0,0,319);
      });
    }
  }
  function outro(g,z){
    const {W,H,t,u,art}=z,peel=ease((u-.12)/.359),near=ease((u-.746)/.25);
    if(art) {
      sweep(g,z,"#272036","#635673","#191e3f");
      const fw=W*.865,fh=H*.86;
      bar(g,-fw/2,-fh/2,fw,fh,linear(g,0,-fh/2,0,fh/2,"#768ca6","#d1dfd3","#cfeef8","#737897"));
      fade(g,peel,()=>{
        // Opaque frosting and a featureless, backlit shape.
        at(g,-.1*W,H*.15,0,1.02,1.02,()=>{
          for(let i=9;i>=0;i--)fade(g,.12,()=>at(g,0,0,0,1+i*.054,1+i*.035,()=>{
            path(g,"M-324 512Q-334 36 -195 -47L-80 -79V-151C-178 -229 -149 -393 -18 -398C132 -408 152 -231 73 -153L73 -88L195 -45Q339 -3 314 512Z","#182334");
          }));
        });
        bar(g,-W/2,-H/2,W,H,"#e8ffff23");
        const r=rand(63);
        for(let i=0;i<166;i++)pearl(g,(r()-.5)*fw,((r()+t*.006)%1-.5)*fh,2+9*r()**4);
      });
      if(peel<1){
        const y=-H*.44+peel*H;
        at(g,0,y,.176*peel,1,1,()=>{
          bar(g,-fw*.5,0,fw,fh,"#fdced0");
          at(g,0,fh*.478,0,.772,.772,()=>flask(g,z,true));
          bar(g,-fw*.5,0,fw,13+88*peel,linear(g,0,0,0,97,"#302245","#f7eed4","#e88b88"));
        });
        for(let i=0;i<4;i++)fade(g,.53*ease(u*27-i),()=>bar(g,-W/2+W*i/4,-H/2,W*.25,H,"#091126"));
      }
    }
    if(art)fade(g,ease((u-.43)/.28),()=>{
      bar(g,-W,-H,W*2,H*2,linear(g,-W*.5,0,W*.5,0,"#74b9cc","#e5feff","#b7e9f4"));
      at(g,0,-32-near*H*1.6,PI*ease((u-.62)/.18),.88,.88,()=>flask(g,z,false,true));
      const y=lerp(340,641,ease((u-.787)/.096))-near*H*1.6;
      if(u>.759)pearl(g,0,y+ease((u-.799)/.079)*H*1.21,6+27*ease((u-.763)/.037));
      if(near>.56)fade(g,ease((near-.56)/.42),()=>bottle(g,{...z,art:true,key:"intro",u:0,t:0,k:0,age:0,say:()=>{}}));
    });
    if(u<.475||z.age<z.lastEnd)z.say({x:0,y:-H*.125,w:W*.763,h:H*.225,mat:"smoke",ink:"#fffde9",edge:"#789198",font:"pinyon",wave:6});
  }

  function poster(g,z,draw){
    const {W,H,t,u,wear,art,index}=z;
    const i=index%8,n=wear,q=ease(u),dx=(.5-q)*W*.19;
    const a=([-.084,.144,-.056,-.125,.064,-.09,.04,-.045][i]+.014*sin(t*2))*n;
    const scale=1-n*([.22,.31,.2,.26,.23,.265,.33,.222][i]);
    const pw=W*.5,ph=H*.5;
    if(art){
      bedroom(g,{...z,W:W*1.63,H:H*1.64});
      bar(g,-W,-H,2*W,2*H,"#190d2782");
      for(let j=-1;j<=1;j+=2)at(g,dx+j*W*.75,0,-a*.64,.61,.8,()=>{
        bar(g,-pw,-ph,W,H,j<0?"#dde2d8":"#e6b3ae");mast(g,0,0,W*.67);
      });
      if(i===6) {
        panel(g,-W*.401,-H*.403,W*.802,H*.817,21,"#142031","#6f849a",15);
        bar(g,-pw,H*.412,W,65,"#8595ac");
      }
    }
    at(g,dx,H*.033*sin(i*12.3+t*.68),a,scale,scale,()=>{
      const dice=rand(502+i);
      let d="M"+(-pw)+" "+(-ph)+"H"+pw+"V"+ph;
      for(let j=1;j<=68;j++)d+="L"+(pw-W*j/68)+" "+(ph-dice()*(i%2?34:13));
      d+="Z";
      if(art){
        at(g,27,42,0,1.02,1.02,()=>path(g,d,"#170b247d"));
        path(g,d,"#fff5db","#f8e6c6",29);
      }
      clip(g,d,()=>{
        draw();
        if(!art)return;
        bar(g,-pw,-ph,W,H,linear(g,-pw,ph,pw,-ph,"#301c5661","#fff3d330","#36183629","#fceacd46"));
        const fold=sin(i*7.26)*W*.22;
        bar(g,fold-54,-ph,96,H,linear(g,fold-54,0,fold+42,0,"#37152100","#4c244472","#ffffe1a3","#ffefca00"));
        bar(g,-pw,54,W,26,linear(g,0,54,0,80,"#1d0f373c","#fff9","#1d0f3700"));
        if(i===1||i===5){
          const x=pw*.62,y=ph*.57;
          oval(g,x,y,185,158,"#91aaab43","#faebe8db",11);
          oval(g,x-9,y+10,176,154,null,"#311a3d8e",8);
          oval(g,x,y-58,195,149,"#cfeffd22","#fff9",9);
          pearl(g,x-135,y+118,23);
        }
        if(i===6)for(let y=-ph;y<ph;y+=8)bar(g,-pw,y,W,2,"#182c4172");
      });
      if(!art)return;
      if(i!==6)for(let j of [-1,1])at(g,j*pw*.832,-ph,-.41*j,.95,1,()=>{
        bar(g,-102,-38,204,76,"#ffeeccab");
        for(let l=0;l<9;l++)bar(g,-101,-32+8*l,201,1,"#fff5");
      });
      const flap=(78+44*sin(t*2)+u*139)*(i===7?1.31:.63);
      path(g,"M"+pw+" "+(ph-flap)+"q"+(-flap*.7)+" "+(flap*.2)+" "+(-flap)+" "+flap+"h"+flap+"Z",linear(g,pw-flap,ph-flap,pw,ph,"#1b1325","#765a5a","#fff4d5","#a97964"));
    });
  }

  // Joins only use the current clock. There is no preceding framebuffer to lose
  // on a rewind. Shards at the freeze/melt cut travel through the shot boundary.
  function join(g,z){
    const {key,age,span,pass,W,H,u}=z;
    const elapsed=age, left=span-age;
    if((key==="counter"&&pass===1&&left<.55)||(key==="bottle"&&pass===2&&elapsed<.53)){
      const a=key==="counter"?-left:elapsed,q=clamp((a+.54)/1.07);
      fade(g,min(1,q*2.7)*clamp((1-q)*4),()=>{
        if(a<0)fracture(g,z.x,z.y,max(W,H),q*2);
        for(let j=-2;j<19;j++){
          const w=W/15,x=-W*.5+j*w,y=H*(3.46*q*q-1.42+.093*sin(j*77));
          const d="M"+x+" "+y+"l"+(w*1.43)+" "+(-54+47*cos(j))+"v"+H+"l"+(-w*.8)+" "+(72*sin(j))+"Z";
          path(g,d,linear(g,x,y,x+w,y+H,"#d1fffff4","#abf0fc","#d3fbffed","#ff5837"),"#fff",3);
        }
      });
    }
    if(key==="pour"&&pass===2&&left<.34||key==="mink"&&pass===2&&age<.39){
      const f=key==="pour"?1-left/.34:1+age/.39;
      for(let j=0;j<20;j++){
        const w=W/19,x=j*w-W*.5,y=H*(f-1.5)+sin(j*3)*34;
        panel(g,x,y,w+4,H+45,w*.39,"#bd0529");
      }
    }
    if(key==="tee"&&pass===2&&age<.48)pearl(g,-W*.22,-H*.5+H*.66*(age/.48)**2,38,"#ba0023");
    if(key==="cubicle"&&age<.36){
      for(const i of [-1,1])at(g,i*W*.53*ease(age/.36),0,0,i,1,()=>bar(g,0,-H,W,H*2,linear(g,0,0,W*.45,0,"#44051d","#93042b","#2a001d")));
    }
    if(key==="bottle"&&pass===3&&age<.31)bar(g,-W/2+W*ease(age/.31),-H/2,W,H,"#d7f0ec");
    if(key==="intro"&&left<.156)fade(g,.72*ease(1-left/.156),()=>bar(g,-W,-H,W*2,H*2,"#fff"));
  }

  function prepare(key,draw) {
    return function mount({W:width,H:height},words,{shot,title,until}){
      const scale=min(width,height)/1000,W=width/scale,H=height/scale;
      const from=shot.from,span=max(.05,(until??shot.until??from+2.1)-from);
      const print=fitWords(words,shot.boundaries),lastEnd=words.reduce((a,w)=>max(a,(w.end??w.start)-from),0);
      function render(g,t,opt={},layer="all",surfaces=null){
        const age=max(0,t-from),pass=shot.pass??0,index=campaign.indexOf(key);
        const u=clamp(opt.progress??age/span),temp=max(-1,min(1,opt.temperature??shot.temperature??0));
        const ice=max(-temp,0),heat=max(temp,0),wear=clamp(opt.wear??shot.wear??0);
        let k=0,hit=0;
        words.forEach((v,i)=>{const a=t-v.start;if(a>=0&&a<.83){const f=exp(-6*a)*(.35+.65*sin(min(a*27,1.57)));if(f>k){k=f;hit=i;}}});
        const impact=opt.impact||{};
        const z={W,H,tall:W<H,key,pass,index,u,t,age,span,lastEnd,temp,ice,heat,wear,k:clamp(impact.strength??k),
          x:impact.x??(hit/max(1,words.length-1)-.5)*W*.46,y:impact.y??0,layer,art:layer!=="lyrics"};
        z.say=opts=>{
          if(surfaces){const m=g.getTransform?.();surfaces.push({...opts,matrix:m?[m.a,m.b,m.c,m.d,m.e,m.f]:null});return;}
          if(layer==="art")return;
          if(opt.write)opt.write(g,z,opts,()=>print(g,z,opts));
          else print(g,z,opts);
        };
        g.save();g.translate(width*.5,height*.5);g.scale(scale,scale);
        g.lineCap=g.lineJoin="round";
        const cam=opt.camera||{},zoom=max(.2,cam.push??1),roll=cam.roll??0;
        const x=cam.x??0,y=cam.y??0;
        if(z.art) {
          bar(g,-W/2,-H/2,W,H,grounds[key]||"#422038");
          if(zoom<1||x||y||roll)at(g,x*.24,y*.24,roll*.22,1.43,1.43,()=>sweep(g,z,grounds[key]||"#35163c","#958393"));
        }
        at(g,x,y,roll,zoom,zoom,()=>{
          if(index>=0&&wear>0)poster(g,z,()=>draw(g,z));else draw(g,z);
        });
        if(z.art){
          if(ice>.01)fade(g,.12*ice,()=>bar(g,-W/2,-H/2,W,H,"#e8ffff"));
          if(!opt.noJoin)join(g,z);
          if(!opt.clean)paperGrain(g,z);
        }
        g.restore();
      }
      const artist=(g,t,over)=>render(g,t,over,"art"),lyrics=(g,t,over)=>render(g,t,over,"lyrics");
      const frame=(g,t)=>render(g,t);
      return Object.assign(frame,{art:artist,lyrics,render,surfaces(t,opt={}){
        const result=[];render(board(1,1).getContext("2d"),t,opt,"lyrics",result);return result;
      }});
    };
  }

  const campaign=["bottle","pour","mink","tee","drive","roof","flash","counter"];
  const first=["runway","slip","frame","dress","corset","compact","receipt","ringbox","revolving","leap","curtain","cubicle"];
  const second=["blank","ceiling","bag","dresser","sideways","water","dead","door"];
  const sets={intro:bottle,bottle,pour,mink,tee,drive,roof,flash,counter,runway,slip,frame,dress,corset,compact,receipt,ringbox,revolving,leap,curtain,cubicle,blank,ceiling,bag,dresser,sideways,water,dead,door,outro};
  const grounds={intro:"#cdeff6",bottle:"#cdeff6",pour:"#c6002b",mink:"#f8c3d5",tee:"#f3f1ec",drive:"#ff7a18",roof:"#ffd520",flash:"#c9ccd3",counter:"#0b5a3c",runway:"#490020",slip:"#8662ca",frame:"#1a1944",dress:"#168474",corset:"#5a0728",compact:"#bab9df",receipt:"#f86500",ringbox:"#183762",revolving:"#907431",leap:"#1b1a52",curtain:"#740e30",cubicle:"#5c2583",blank:"#dadbd8",ceiling:"#683844",bag:"#d24523",dresser:"#981427",sideways:"#9c4660",water:"#035977",dead:"#19172e",door:"#473234",outro:"#acc9db"};
  const nameOf=k=>"eau"+k[0].toUpperCase()+k.slice(1);
  const keys=Object.keys(sets);
  const inks=keys.map(k=>({ground:grounds[k],a:"#ff5735",b:"#87cae2",hero:"#fff3e0",mode:"source-over"}));
  function phrase(words,boundaries,read){
    return words.map((w,i)=>(i>0&&(words[i-1].space!==false||boundaries.includes(w))?" ":"")+read(w)).join("");
  }
  function take(key,from,until,words,pass=0,boundaries=[]){
    const ad=campaign.includes(key);
    return {scene:nameOf(key),key,from,until,words,pass,boundaries,way:keys.indexOf(key),force:ad ? .94:.6,
      label:words.length?phrase(words,boundaries,says):"FEVER",chorus:ad,wipe:"cut",
      temperature:ad?[0,-1,1,0][pass%4]:0,wear:ad&&pass>=3?1:0};
  }

  // The lexical anchors date from the original FEVER cut. No fixed Spotify
  // times here. Silent reels can also call take() with a requested set/edition.
  const adCues=[[/\b(litre|liter|pour\w*|soda)\b/,"pour"],[/\b(bunny|rabbit|fluffy)\b/,"mink"],
    [/\b(tee|shirt|nose\w*|blood)\b/,"tee"],[/\b(top off|roof|convertible)\b/,"roof"],[/\b(driv\w*|summer|car)\b/,"drive"],
    [/\b(shots?|flash\w*)\b/,"flash"],[/\b(beg\w*|buy\w*|counter)\b/,"counter"]];
  const cues=[[/\b(bathroom|toilet|sins?|stall|pray\w*|god)\b/,"cubicle"],[/\bcurtain/,"curtain"],
    [/\b(leap|faith)\b/,"leap"],[/\bsideways|backwards/,"sideways"],[/\b(heart|chest)\b/,"corset"],
    [/\b(breath\w*|skin|bones?)\b/,"dress"],[/\b(tears?|cry\w*|mirror)\b/,"compact"],[/\b(ceiling|leak)\b/,"ceiling"],
    [/\b(dresser|boxes|notes?)\b/,"dresser"],[/\b(bag|handbag|purse)\b/,"bag"],[/\b(house|door|outside)\b/,"door"],
    [/\b(hustle|ring|marry\w*)\b/,"ringbox"],[/\b(price\w*|receipt|numbers?)\b/,"receipt"],
    [/\bfast life\b/,"revolving"],[/\b(city|frame|changes?)\b/,"frame"],[/\b(slip\w*|drop\w*)\b/,"slip"],
    [/\b(water|underwater|sink\w*)\b/,"water"],[/\b(feeling\w*|numb)\b/,"blank"]];
  function script({lines,duration}){
    const rows=[];
    for(const l of lines){
      if(!l.words.length)continue;
      const start=min(l.start,...l.words.map(w=>w.start)),end=max(l.end,...l.words.map(w=>w.end??w.start)),last=rows.at(-1);
      const same=last&&l.line!=null&&l.line===last.line;
      if(last&&(same||start<last.end||start<=last.start)){
        if(!same)last.boundaries.push(l.words[0]);
        last.end=max(last.end,end);last.words=last.words.concat(l.words);last.line=l.line;
      }else rows.push({start,end,line:l.line,words:l.words.slice(),boundaries:[]});
    }
    const shots=[];if(!rows.length)return shots;
    const stop=max(rows.at(-1).end,duration||0);
    function add(key,from,words=[],pass=0,boundaries=[]){
      if(shots.length)shots.at(-1).until=from;
      shots.push(take(key,from,stop,words,pass,boundaries));
    }
    let pass=-1,slot=8,verse=0;
    const opener=/\bcold\b.*\bhot\b/i;
    const phrases=rows.map(r=>phrase(r.words,r.boundaries,w=>w.text).toLowerCase());
    const openings=phrases.map((s,i)=>opener.test(s)?i:-1).filter(i=>i>=0);
    if(rows[0].start>1)add("intro",0);
    for(let i=0;i<rows.length;i++){
      const {start,words,boundaries}=rows[i],s=phrases[i],prev=rows[i-1];
      const from=max(start-.105,prev?prev.end:-1);
      if(prev&&from-prev.end>4.1&&pass<3)add(pass===2?"blank":"frame",prev.end+.29);
      if(opener.test(s)){pass=min(3,pass+1);slot=0;verse=0;}
      let key;
      if(pass>=3&&slot>=8&&i===rows.length-1&&words.length<=2){
        key="outro";
      }else if(slot<8){
        const anchor=adCues.find(([re])=>re.test(s))?.[1];
        const idx=campaign.indexOf(anchor);
        key=slot===0?"bottle":idx>=slot?anchor:campaign[slot];
        slot=campaign.indexOf(key)+1;
      }else{
        const late=pass>=2,order=late?second:first;
        const to=enableEnd(i);
        const estimate=floor(verse*order.length/max(1,to-i+verse));
        const match=cues.find(([re])=>re.test(s))?.[1];
        key=/\b(runways?|paris|model\w*)\b/.test(s)?(late?"dead":"runway"):
          match||adCues.find(([re])=>re.test(s))?.[1]||order[min(order.length-1,estimate)];
        verse++;
      }
      add(key,key==="outro"&&prev?min(from,prev.end+.18):from,words,max(0,pass),boundaries);
    }
    function enableEnd(i){return openings.find(k=>k>i)??rows.length;}
    if(stop-rows.at(-1).end>2.6&&shots.at(-1).key!=="outro")add("outro",rows.at(-1).end+.16);
    return shots;
  }

  return {
    id:"fever",name:"Fever",
    match: (title, artists) => /^fever( [([]?solo[)\]]?)?$/i.test(title.trim()) && artists.some((a) => /\b(fakemink|buckshot)\b/i.test(a)),
    casts:[{loud:["any","anton"],voice:"bodoni",odd:"instrument"}],
    needs:["pinyon","jersey","marker","sixcaps","fraktur"],
    hits:["slam","punch","whip"],knock:0,shout:0,gusto:0,grit:0,ways:[0,1,2],wipes:["cut"],
    odds:{},titles:["crowd","tunnel","wheel"],photos:[],inks,script,
    scenes:Object.fromEntries(keys.map(k=>[nameOf(k),prepare(k,sets[k])])),
    eau:{campaign,first,second,keys,materials:materialNames,take}
  };
});
