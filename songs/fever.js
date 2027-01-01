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

  // Eau de Fever • table-top stage. Model space is right handed, Y up.
  // Bake each instance into interleaved streams so a full set needs one opaque draw.
  const metalKinds="matte lacquer chrome gold glass fabric velvet light rubber ice text paper ground".split(" ");
  const vadd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit=a=>mul(a,1/(hypot(...a)||1)), mixV=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],u));
  const ZERO=[0,0,0],X3=[1,0,0],Y3=[0,1,0],Z3=[0,0,1],id3=[X3,Y3,Z3,ZERO];
  function color3(c){
    if(Array.isArray(c))return c;
    let d=c.slice(1);if(d.length<=4)d=d.split("").map(v=>v+v).join("");
    return [0,2,4].map(i=>parseInt(d.slice(i,i+2),16)/255);
  }
  function material(color,kind="lacquer",alpha=1){return {c:color3(color),i:max(0,metalKinds.indexOf(kind)),a:alpha};}
  function orient(r){
    if(!r)return id3;
    const [a,b,c]=r,A=cos(a),B=sin(a),C=cos(b),D=sin(b),E=cos(c),F=sin(c);
    return [[E*C,F*C,-D],[E*D*B-F*A,F*D*B+E*A,C*B],[E*D*A+F*B,F*D*A-E*B,C*A]];
  }
  function point3(m,p,isVector=false){
    const [a,b,c,t]=m,[x,y,z]=p,d=isVector?ZERO:t;
    return [a[0]*x+b[0]*y+c[0]*z+d[0],a[1]*x+b[1]*y+c[1]*z+d[1],a[2]*x+b[2]*y+c[2]*z+d[2]];
  }
  function transform3(m,p,r,s){
    const a=orient(r),b=typeof s==="number"?[s,s,s]:s;
    return [0,1,2].map(i=>point3(m,mul(a[i],b[i]),true)).concat([point3(m,p)]);
  }
  function view3(eye,aim,angle,roll,aspect){
    const f=unit(vsub(aim,eye)),x=unit(cross(f,abs(f[1])>.9999?Z3:Y3)),y=cross(x,f);
    const right=vadd(mul(x,cos(roll)),mul(y,sin(roll))),up=cross(right,f);
    const sy=1/Math.tan(angle*PI/360);
    return {eye,aim,forward:f,right,up,sx:sy/aspect,sy};
  }
  const stride=13;
  function geometryBank(){
    let V=new Float32Array(65536*stride),I=new Uint32Array(196608),A=new Uint32Array(65536);
    let used=0,ii=0,aa=0,M=id3,clear,view,stamp,surfaces=[],z,extras=[],transparent=[];
    function space(n,tri){
      if((used+n)*stride>V.length){const v=new Float32Array(max((used+n)*stride,V.length*2));v.set(V);V=v;}
      if(ii+aa+tri*3>I.length){const a=new Uint32Array(max(ii+aa+tri*3,I.length*2));a.set(I);I=a;}
      if(aa+tri*3>A.length){const a=new Uint32Array(max(aa+tri*3,A.length*2));a.set(A);A=a;}
    }
    const mat=(c,k,a)=>material(c,k,a),swatches=new Map();
    function get(m){
      if(typeof m!=="string")return m;
      if(!swatches.has(m)){if(swatches.size>256)swatches.clear();swatches.set(m,mat(m));}
      return swatches.get(m);
    }
    const group=(p,r,s,fn)=>{const saved=M;M=transform3(M,p,r,s);fn();M=saved;};
    function cam(eye,aim,angle=33,roll=0){
      const o=z.ctrl,attr=o.camera||{};
      const yaw=o.yaw||0,pitch=o.pitch||0;
      const d=vsub(eye,aim),L=hypot(...d)/max(.25,o.zoom||attr.push||1),h=Math.atan2(d[0],d[2])+yaw;
      const a=clamp(Math.asin(clamp(d[1]/(hypot(...d)||1),-1,1))+pitch,-1.53,1.53);
      aim=vadd(aim,[(attr.x||0)/-185,(attr.y||0)/185,0]);
      view=view3(vadd(aim,[sin(h)*cos(a)*L,sin(a)*L,cos(a)*cos(h)*L]),aim,angle,roll+(attr.roll||0),z.aspect);
    }
    function reset(info){
      M=id3;used=ii=aa=0;z=info;clear=[color3("#f8acc9"),color3("#6d316b")];stamp=null;surfaces=[];extras=[];transparent=[];
      cam([0,0,10],ZERO);
    }
    function finish(){
      const eye=view.eye,f=view.forward;
      for(const q of transparent)q.depth=dot(vsub(q.c,eye),f);
      transparent.sort((a,b)=>b.depth-a.depth);
      let count=ii;
      for(const q of transparent){I.set(A.subarray(q.start,q.end),count);count+=q.end-q.start;}
      return {v:V.subarray(0,used*stride),idx:I.subarray(0,count),opaque:ii,clear,view,stamp,surfaces,extras};
    }
    function put(x,y,h,nx,ny,nz,u,v,c,k,alpha){
      let j=used++*stride;
      V[j++]=x;V[j++]=y;V[j++]=h;
      const l=1/(sqrt(nx*nx+ny*ny+nz*nz)||1);
      V[j++]=nx*l;V[j++]=ny*l;V[j++]=nz*l;
      V[j++]=c[0];V[j++]=c[1];V[j++]=c[2];V[j++]=alpha;V[j++]=k;V[j++]=u;V[j]=v;
    }
    function mesh(nx,ny,pos,m,colors,norm){
      nx=max(1,round(nx));ny=max(1,round(ny));
      const mat=get(m),blend=mat.a<.999,off=used,w=nx+1,n=(ny+1)*w;
      space(n,2*nx*ny);
      const [a,b,c,d]=M,na=cross(b,c),nb=cross(c,a),nc=cross(a,b);
      const idx=blend?A:I,start=blend?aa:ii;
      let j=start;
      for(let y=0;y<=ny;y++){
        const v=y/ny;
        for(let x=0;x<=nx;x++){
          const u=x/nx,P=pos(u,v),X=P[0],Y=P[1],Z=P[2],N=norm?norm(u,v,P):ZERO;
          put(a[0]*X+b[0]*Y+c[0]*Z+d[0],a[1]*X+b[1]*Y+c[1]*Z+d[1],a[2]*X+b[2]*Y+c[2]*Z+d[2],
            na[0]*N[0]+nb[0]*N[1]+nc[0]*N[2],na[1]*N[0]+nb[1]*N[1]+nc[1]*N[2],na[2]*N[0]+nb[2]*N[1]+nc[2]*N[2],
            u,v,colors?colors(u,v,P):mat.c,mat.i,mat.a);
          if(x<nx&&y<ny){let i=off+y*w+x;idx[j++]=i;idx[j++]=i+1;idx[j++]=i+w;idx[j++]=i+1;idx[j++]=i+w+1;idx[j++]=i+w;}
        }
      }
      if(blend){const mid=(off+floor(n/2))*stride;
        transparent.push({start,end:j,c:[V[mid],V[mid+1],V[mid+2]]});aa=j;
      }else ii=j;
      if(!norm)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
        const p=(off+y*w+x)*stride,U=p+(x<nx?stride:0),L=p-(x?stride:0),T=p+(y<ny?w*stride:0),B=p-(y?w*stride:0);
        const ax=V[U]-V[L],ay=V[U+1]-V[L+1],az=V[U+2]-V[L+2],bx=V[T]-V[B],by=V[T+1]-V[B+1],bz=V[T+2]-V[B+2];
        const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx,k=1/(sqrt(cx*cx+cy*cy+cz*cz)||1);
        V[p+3]=cx*k;V[p+4]=cy*k;V[p+5]=cz*k;
      }
    }
    // Cache model-space vertices for rigid pieces. The key never includes
    // camera, transient transforms, lettering, colours or lighting.
    const pool=new Map();
    function rigid(key,p,r,size,m,make){
      let proto=pool.get(key);
      if(!proto){
        const prev=M,anchor=used,first=ii;M=id3;make();
        proto={v:V.slice(anchor*stride,used*stride),idx:I.slice(first,ii).map(i=>i-anchor)};
        used=anchor;ii=first;M=prev;
        if(pool.size>192)pool.delete(pool.keys().next().value);
        pool.set(key,proto);
      }
      const [x,y,t,d]=transform3(M,p,r,size),X=cross(y,t),Y=cross(t,x),Z=cross(x,y);
      const v=proto.v,index=proto.idx,material=get(m),blend=material.a<.999,off=used;
      space(v.length/stride,index.length/3);
      for(let j=0;j<v.length;j+=stride){
        const a=v[j],b=v[j+1],c=v[j+2],A=v[j+3],B=v[j+4],C=v[j+5];
        put(x[0]*a+y[0]*b+t[0]*c+d[0],x[1]*a+y[1]*b+t[1]*c+d[1],x[2]*a+y[2]*b+t[2]*c+d[2],
          X[0]*A+Y[0]*B+Z[0]*C,X[1]*A+Y[1]*B+Z[1]*C,X[2]*A+Y[2]*B+Z[2]*C,
          v[j+11],v[j+12],material.c,material.i,material.a);
      }
      const target=blend?A:I,start=blend?aa:ii;
      for(let j=0;j<index.length;j++)target[start+j]=index[j]+off;
      if(blend){aa+=index.length;transparent.push({start,end:aa,c:d});}else ii+=index.length;
    }
    function box(p,size,m,bevel=0,r=0){
      if(!bevel)return rigid("b",p,r,size,m,()=>rawBox(ZERO,[1,1,1],"#ffffff",0));
      rigid("b"+size.join("/")+":"+bevel,p,r,1,m,()=>rawBox(ZERO,size,"#ffffff",bevel));
    }
    function rawBox(p,size,m,bevel=0,r=0){
      const h=size.map(v=>max(.0001,abs(v)*.5)),b=min(...h,abs(bevel));
      group(p,r,1,()=>{
        for(let i=0;i<3;i++)for(let sign of [-1,1]){
          const a=(i+1)%3,c=(i+2)%3,N=[0,0,0];N[i]=sign;
          const val=(t,h)=>t===1||t===0?(2*t-1)*h:(t<.5?-1:1)*(h-b);
          const surface=(u,v)=>{
            const q=[0,0,0];q[i]=sign*h[i];q[a]=val(u,h[a]);q[c]=val(v,h[c]);if(!b)return q;
            const on=q.map((d,k)=>clamp(d,b-h[k],h[k]-b));return vadd(on,mul(unit(vsub(q,on)),b));
          };
          const normal=(u,v,q)=>b?q.map((d,k)=>d-clamp(d,b-h[k],h[k]-b)):N;
          mesh(b?3:1,b?3:1,surface,m,null,normal);
        }
      });
    }
    function ball(p,size,m,r=0,n=20){
      const pt=(u,v)=>{const a=u*TAU,b=(v-.5)*PI;return [sin(a)*cos(b),sin(b),cos(a)*cos(b)]};
      rigid("s"+n,p,r,size,m,()=>mesh(n,ceil3(n/2),pt,"#ffffff",null,(_,v,p)=>p));
    }
    function ring(p,R,r,m,rot=0,n=32){
      const N=(u,v)=>[cos(u*TAU)*cos(v*TAU),sin(u*TAU)*cos(v*TAU),sin(v*TAU)];
      rigid("r"+n+"/"+z.low+"/"+R+"/"+r,p,rot,1,m,()=>mesh(n,z.low?6:9,(u,v)=>[(R+r*cos(v*TAU))*cos(u*TAU),(R+r*cos(v*TAU))*sin(u*TAU),r*sin(v*TAU)],"#ffffff",null,N));
    }
    function cyl(p,R,h,m,r=0,n=24){
      const N=u=>[sin(u*TAU),0,cos(u*TAU)];
      rigid("c"+n,p,r,[R,h,R],m,()=>{
        mesh(n,1,(u,v)=>[sin(u*TAU),v-.5,cos(u*TAU)],"#ffffff",null,N);
        for(let i of [-1,1])mesh(n,1,(u,v)=>[v*sin(u*TAU),i*.5,v*cos(u*TAU)],"#ffffff",null,()=>Y3);
      });
    }
    function tube(pts,r,m,n=8){
      if(pts.length<2)return;
      const ax=[],ay=[];let last;
      for(let i=0;i<pts.length;i++){
        const d=unit(vsub(pts[min(i+1,pts.length-1)],pts[max(0,i-1)]));
        const first=last&&abs(dot(d,last))<.998?last:abs(d[1])<.9?Y3:X3;
        const b=unit(cross(d,first));ay.push(b);last=cross(b,d);ax.push(last);
      }
      const normal=(u,v)=>{let i=round(v*(pts.length-1));return vadd(mul(ax[i],cos(u*TAU)),mul(ay[i],sin(u*TAU)));};
      mesh(n,pts.length-1,(u,v)=>{const i=round(v*(pts.length-1));return vadd(pts[i],mul(normal(u,v),typeof r==="number"?r:r[i]));},m,null,normal);
    }
    function fur(tris,m){
      const a=get(m);space(tris.length*3,tris.length);
      const [X,Y,Z,T]=M;
      const coords=new Float64Array(9);
      for(const q of tris){
        for(let i=0;i<9;i+=3)for(let k=0;k<3;k++)coords[i+k]=X[k]*q[i]+Y[k]*q[i+1]+Z[k]*q[i+2]+T[k];
        const ax=coords[3]-coords[0],ay=coords[4]-coords[1],az=coords[5]-coords[2],bx=coords[6]-coords[0],by=coords[7]-coords[1],bz=coords[8]-coords[2];
        const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
        for(let i=0;i<9;i+=3){I[ii++]=used;put(coords[i],coords[i+1],coords[i+2],nx,ny,nz,0,0,a.c,a.i,1);}
      }
    }
    function typeMesh(nx,ny,fn,opts,w,h){
      const transform=M;
      stamp={opts,w,h};
      surfaces.push({...opts,w,h,at:(u,v)=>point3(transform,fn(u,v))});
      mesh(nx,ny,fn,mat("#ffffff","text"));
    }
    function type(p,w,h,opts,r=0,bend=0){
      group(p,r,1,()=>typeMesh(bend?32:1,1,(u,v)=>bend?[sin((u-.5)*bend)*w/bend,(v-.5)*h,(cos((u-.5)*bend)-1)*w/bend]:[(u-.5)*w,(v-.5)*h,0],opts,w,h));
    }
    return {mesh,reset,finish,group,box,ball,ring,cyl,tube,fur,cam,mat,rand,type,typeMesh,
      bg:(top,bottom)=>{clear=[color3(top),color3(bottom)]}};
  }
  const ceil3=Math.ceil;

  // One WebGL2 context for the whole reel. The last ad is rendered twice:
  // first as a moving print, then as a surface that bends in the bedroom.
  const tableVert=`#version 300 es
    precision highp float;
    layout(location=0) in vec3 pos;
    layout(location=1) in vec3 norm;
    layout(location=2) in vec4 tint;
    layout(location=3) in vec3 props;
    uniform vec3 eye,camX,camY,camZ,focus;
    uniform int mode;
    out vec3 wp,wn,detail,lightUV;
    out vec4 paint;
    void main(){
      vec3 p=pos-eye;
      vec3 q=pos-focus;
      vec3 light=normalize(vec3(-.54,.82,.62));
      vec3 across=normalize(vec3(.62,0.,.54));
      vec3 axis=cross(light,across);
      vec3 l=vec3(dot(q,across)/7.,dot(q,axis)/7.,-dot(q,light)/18.);
      lightUV=l*.5+.5;
      float z=dot(p,camZ);
      wp=pos;wn=norm;paint=tint;detail=props;
      if(mode==2){
        vec2 uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
        gl_Position=vec4(uv*2.-1.,0.,1.);detail=vec3(12.,uv);
      }else if(mode==1)gl_Position=vec4(l,1.);
      else gl_Position=vec4(dot(p,camX),dot(p,camY),z*1.0008-.08003,z);
    }`;
  const tableFrag=`#version 300 es
    precision highp float;
    precision highp int;
    in vec3 wp,wn,detail,lightUV;
    in vec4 paint;
    uniform vec3 eye,highC,lowC;
    uniform highp sampler2D letters,page,shadows;
    uniform int mode;
    uniform float grainSize;
    uniform int isolated;
    out vec4 pixel;
    float sq(float x){return x*x;}
    float shade(float nd){
      if(any(lessThan(lightUV,vec3(.002)))||any(greaterThan(lightUV,vec3(.998))))return 1.;
      vec2 s=1./vec2(textureSize(shadows,0));
      float a=0.;
      float compareDepth=lightUV.z-.0005-.0016*(1.-max(0.,nd));
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)a+=step(compareDepth,texture(shadows,lightUV.xy+vec2(float(i),float(j))*s).r);
      return .34+.66*a/9.;
    }
    float panel(vec3 r,vec3 d,float w,float h){
      vec3 a=normalize(cross(d,vec3(0.,1.,0.)));
      vec3 b=cross(d,a);
      return smoothstep(.18,.32,dot(d,r))*(1.-smoothstep(.72,1.0,abs(dot(r,a))/w))*(1.-smoothstep(.66,1.,abs(dot(r,b))/h));
    }
    void main(){
      if(mode==1){if(int(detail.x+.5)==10)discard;pixel=vec4(1.);return;}
      int id=int(detail.x+.5);
      vec2 uv=detail.yz;
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      if(mode==2){
        if(isolated==1){pixel=vec4(0.);return;}
        vec3 col=mix(lowC,highC,smoothstep(.02,.99,uv.y));
        col+=.062-.19*dot(uv-vec2(.5,.53),uv-vec2(.5,.53));
        pixel=vec4(col+grain*.015,1.);return;
      }
      vec3 n=normalize(wn+vec3(1e-8)),v=normalize(eye-wp);
      if(dot(n,v)<0.)n=-n;
      vec3 r=reflect(-v,n);
      vec3 l=normalize(vec3(-.54,.82,.62));
      float nd=dot(n,l);
      float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
      float vis=shade(nd);
      float diff=.45+.58*vis*max(0.,nd)+.13*n.y+.09*max(0.,-n.x);
      float spec=pow(max(0.,dot(n,normalize(l+v))),86.)*vis;
      vec3 sky=mix(lowC,highC,r.y*.5+.5);
      vec3 c=paint.rgb;
      float alpha=paint.a;
      if(id==10){
        vec4 mark=texture(letters,uv);
        if(mark.a<.16)discard;
        pixel=vec4(mark.rgb*(.94+.10*max(0.,nd)),1.);
        return;
      }
      if(isolated==1){pixel=id==11?texture(page,uv):vec4(0.);return;}
      if(id==11){
        c=texture(page,uv).rgb;
        float fibre=sin(uv.x*1420.)*sin(uv.y*928.);
        pixel=vec4(c*(.77+.21*vis+.055*n.y)+.034+grain*.065+fibre*.027,1.);return;
      }
      if(id==7){pixel=vec4(c,alpha);return;}
      vec3 base=c*(diff*vec3(1.02,.985,.99))+vec3(.095,.052,.13)*(1.-max(nd,0.))+.11*sky*rim;
      float left=panel(r,normalize(vec3(-.65,.45,.72)),.21,.69);
      float side=panel(r,normalize(vec3(.9,.22,.21)),.07,.71);
      float top=panel(r,normalize(vec3(-.12,.93,.35)),.8,.16);
      float strip=(left*.94+side*.86+top)*(.67+.33*vis);
      float bounce=max(0.,dot(n,normalize(vec3(.73,.14,-.96))));
      vec3 coat=vec3(.92,.97,1.)*(strip*.62+spec*.67+rim*.27+.20*bounce*bounce);
      if(id==1)base+=coat*.91;
      if(id==2||id==3||id==4||id==9){
        float band=smoothstep(-.075,.035,r.y);
        vec3 refl=mix(.53*lowC+vec3(.17,.14,.20),vec3(.18,.15,.25),smoothstep(-.9,-.08,r.y));
        refl=mix(refl,vec3(.86,.95,1.)-.32*sky*r.y,band);
        refl+=.8*exp(-abs(r.y+.15)*44.)+.22*rim+strip;
        if(id==2||id==3)base=mix(c*diff,c*refl,id==2 ? .87:.77)+coat*.64+.04;
        else{
          base=mix(c*(.8+.22*diff),refl,id==4 ? .23:.32)+coat;
          alpha=clamp(alpha+(1.-alpha)*(.54*rim+.30*strip+.36*spec),0.,1.);
        }
      }
      if(id==5||id==6){
        float weave=sin(wp.x*522.+wp.z*69.)*cos(wp.y*620.-wp.z*191.);
        base+=c*weave*.028+grain*.054+(id==6 ? .33:.20)*pow(rim,.52);
        base+=vec3(.20,.17,.22)*sq(bounce);
      }
      if(id==8)base+=.067*spec;
      pixel=vec4(base+grain*grainSize,alpha);
    }`;
  function makeTable(){
    const canvas=document.createElement("canvas");
    const gl=canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:false,antialias:true,preserveDrawingBuffer:false,depth:true,powerPreference:"high-performance"});
    if(!gl||typeof gl.VERSION!=="number"||!gl.createShader||typeof gl.createProgram!=="function")return null;
    const G=gl,program=G.createProgram();
    function attach(type,src){
      const shader=G.createShader(type);G.shaderSource(shader,src);G.compileShader(shader);
      if(!G.getShaderParameter(shader,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(shader));
      G.attachShader(program,shader);G.deleteShader(shader);
    }
    attach(G.VERTEX_SHADER,tableVert);attach(G.FRAGMENT_SHADER,tableFrag);
    G.linkProgram(program);
    if(!G.getProgramParameter(program,G.LINK_STATUS))throw Error(G.getProgramInfoLog(program));
    G.useProgram(program);
    const u={};
    for(const k of "eye camX camY camZ focus mode highC lowC letters page shadows grainSize isolated".split(" "))u[k]=G.getUniformLocation(program,k);
    const buffer=G.createBuffer(),indices=G.createBuffer();
    G.bindBuffer(G.ARRAY_BUFFER,buffer);G.bindBuffer(G.ELEMENT_ARRAY_BUFFER,indices);
    let offset=0;
    [3,3,4,3].forEach((size,i)=>{
      G.enableVertexAttribArray(i);G.vertexAttribPointer(i,size,G.FLOAT,false,stride*4,offset);offset+=size*4;
    });
    function bind(unit,t){G.activeTexture(G.TEXTURE0+unit);G.bindTexture(G.TEXTURE_2D,t);}
    function tex(unit,name,depth=false){
      const t=G.createTexture();bind(unit,t);G.uniform1i(u[name],unit);
      for(const p of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_2D,p,depth?G.NEAREST:G.LINEAR);
      for(const p of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,p,G.CLAMP_TO_EDGE);
      if(!depth)G.texImage2D(G.TEXTURE_2D,0,G.RGBA,1,1,0,G.RGBA,G.UNSIGNED_BYTE,new Uint8Array(4));
      return t;
    }
    const letters=tex(0,"letters"),page=tex(1,"page"),shadows=tex(2,"shadows",true);
    const target=G.createFramebuffer(),maxTex=G.getParameter(G.MAX_TEXTURE_SIZE);
    let S=0,vBytes=0,iBytes=0,checked=false,paperChecked=false;
    G.pixelStorei(G.UNPACK_FLIP_Y_WEBGL,true);
    G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    function draw(scene,w,h,label,low,solo){
      G.uniform1i(u.isolated,solo?1:0);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const {view,v,idx,opaque,clear}=scene;
      if(!idx.length)throw Error("empty stage");
      if(vBytes<v.byteLength){vBytes=2**Math.ceil(Math.log2(v.byteLength));G.bufferData(G.ARRAY_BUFFER,vBytes,G.DYNAMIC_DRAW);}
      if(iBytes<idx.byteLength){iBytes=2**Math.ceil(Math.log2(idx.byteLength));G.bufferData(G.ELEMENT_ARRAY_BUFFER,iBytes,G.DYNAMIC_DRAW);}
      G.bufferSubData(G.ARRAY_BUFFER,0,v);G.bufferSubData(G.ELEMENT_ARRAY_BUFFER,0,idx);
      if(label){
        bind(0,letters);G.texImage2D(G.TEXTURE_2D,0,G.RGBA,G.RGBA,G.UNSIGNED_BYTE,label);
      }
      G.uniform3fv(u.eye,view.eye);G.uniform3fv(u.camX,mul(view.right,view.sx));
      G.uniform3fv(u.camY,mul(view.up,view.sy));G.uniform3fv(u.camZ,view.forward);
      G.uniform3fv(u.focus,view.aim);G.uniform3fv(u.highC,clear[0]);G.uniform3fv(u.lowC,clear[1]);
      G.uniform1f(u.grainSize,low ? .009:.017);
      const n=min(maxTex,low?512:1536);
      G.bindFramebuffer(G.FRAMEBUFFER,target);
      if(S!==n){
        S=n;bind(2,shadows);
        G.texImage2D(G.TEXTURE_2D,0,G.DEPTH_COMPONENT24,S,S,0,G.DEPTH_COMPONENT,G.UNSIGNED_INT,null);
        G.framebufferTexture2D(G.FRAMEBUFFER,G.DEPTH_ATTACHMENT,G.TEXTURE_2D,shadows,0);
        G.drawBuffers([G.NONE]);G.readBuffer(G.NONE);
        if(G.checkFramebufferStatus(G.FRAMEBUFFER)!==G.FRAMEBUFFER_COMPLETE)throw Error("shadow map unavailable");
      }
      bind(2,letters);
      G.viewport(0,0,S,S);G.enable(G.DEPTH_TEST);G.depthMask(true);G.clear(G.DEPTH_BUFFER_BIT);
      G.uniform1i(u.mode,1);G.drawElements(G.TRIANGLES,opaque,G.UNSIGNED_INT,0);
      G.bindFramebuffer(G.FRAMEBUFFER,null);bind(2,shadows);
      G.viewport(0,0,w,h);G.disable(G.DEPTH_TEST);G.clear(G.DEPTH_BUFFER_BIT);
      G.uniform1i(u.mode,2);G.drawArrays(G.TRIANGLES,0,3);
      G.enable(G.DEPTH_TEST);G.uniform1i(u.mode,0);
      G.drawElements(G.TRIANGLES,opaque,G.UNSIGNED_INT,0);
      if(idx.length>opaque){
        G.enable(G.BLEND);G.blendFunc(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA);G.depthMask(false);
        G.drawElements(G.TRIANGLES,idx.length-opaque,G.UNSIGNED_INT,opaque*4);
        G.disable(G.BLEND);G.depthMask(true);
      }
      if(!checked&&G.getError()!==G.NO_ERROR)throw Error("WebGL drawing unavailable");
      checked=true;
      return canvas;
    }
    function copy(){
      bind(1,page);G.copyTexImage2D(G.TEXTURE_2D,0,G.RGBA,0,0,canvas.width,canvas.height,0);
      if(!paperChecked&&G.getError()!==G.NO_ERROR)throw Error("Could not expose the poster");
      paperChecked=true;
    }
    const dispose=()=>G.getExtension("WEBGL_lose_context")?.loseContext();
    return {draw,copy,canvas,dispose,lost:()=>G.isContextLost()};
  }

  const steps=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  const pinkGold=material("#ffbf87","gold"),mirror3=material("#f2faff","chrome"),glass3=material("#dafaff","glass",.16);
  function miniFlacon(s,p,H){
    s.group(p,0,H/5,()=>{
      const shell=(u,v)=>{
        const h=v*2-1,w=(1.68-.156*cos(4.5*h))*pow(max(0,1-h**8),.24);
        return [w*sin(TAU*u),h*1.77-.524,w*.53*cos(TAU*u)];
      };
      s.mesh(32,14,shell,material("#cf3a2a","lacquer"),(u,v,p)=>mixV([.18,.72,.92],[1,.176,.059],ease(.5+5*p[0]+sin(8*v))));
      s.group([0,-.52,0],0,[1.086,1.05,1.1],()=>s.mesh(28,12,(u,v)=>vadd(shell(u,v),[0,.52,0]),glass3));
      s.cyl([0,1.47,0],.49,.46,pinkGold);
      s.group([0,2.1,0],[0,0,-.16],[1.41,.84,1],()=>{
        s.ring(ZERO,.48,.19,material("#e42920","lacquer"));
        s.ring([0,0,.17],.48,.027,pinkGold);
      });
    });
  }
  function perfume(s,z){
    const {u,t,tall,key,ice,heat,k,low}=z;
    const {group,mesh,tube,cyl,ring,box,ball,mat}=s;
    const isIn=key==="intro",out=key==="outro",hot=heat,cold=ice,jump=ease(u);
    const approach=isIn?1-ease((u-.17)/.81):out?ease((u-.77)/.22):0;
    const tilt=.035*sin(t*2.7)+.035*k;
    const yaw=isIn?-.46+.56*jump:out?-.16+.46*jump:lerp(-.72,.53,ease(u))+.12;
    const radius=(tall?14.8:10.9)*(1-.068*sin(u*PI));
    const macro=[-.59,.29,2.98];
    const eye=[sin(yaw)*radius,.96+1.12*cos(u*PI),cos(yaw)*radius];
    if(out&&u<.55){windowScene(s,z);return;}
    s.cam(mixV(eye,macro,approach),mixV([0,.075,0],[-.44,.27,1.08],approach),tall?35:34,-.085+.15*jump);
    s.bg(cold?"#6385ac":hot?"#f0503f":"#8ec9e9",hot?"#ffe298":"#fbffff");
    const glass=mat("#b8efff","glass",.12),gold=hot?pinkGold:mirror3,red=mat("#da2413","lacquer");
    if(approach<.99){
      box([0,-3.04,-3],[31,.46,22],mat(hot?"#ec6543":"#7bbad5","matte"));
      for(let i=0;i<5;i++){
        ring([0,-2.788-i*.002,0],2.96+i*.77+.5*sin(u*3-i),.019+.013*(i%2),mat("#fffaff","light"),[PI/2,0,0],76);
      }
      cyl([0,-2.65,0],2.87,.31,gold,0,76);cyl([0,-2.48,0],2.85,.074,mat(hot?"#9e3024":"#bdd5da","chrome"),0,76);
      for(let i of [-1,1])box([i*6.4,-1.7,-5.7],[2.5,12,2],glass,.18,[.2,.23,i*.28]);
    }
    const squash=hot*(.06+.21*jump),height=1-squash;
    group([0,-.43-squash*1.95,0],[0,0,tilt+(hot ? .16*u:0)], [1+squash*.36,height,1],()=>{
      // A concave, scalloped cut on the shoulders. The two sides share a wavy thermal boundary.
      const surface=(a,v,margin=0)=>{
        const h=2*v-1,theta=a*TAU;
        const shoulder=pow(max(0,1-h**8),.24),belly=1.8-.17*cos(h*4.8)-.22*abs(h)**7;
        const w=belly*shoulder+margin;
        const rx=sin(theta),rz=cos(theta),sp=b=>Math.sign(b)*pow(abs(b),.66);
        const x=sp(rx)*w+.20*hot*sin(3*h+t*2);
        const y=h*1.922+.096*cos(2*theta)*h**9-.13*hot*h*sin(5*theta+3*t);
        return [x,y,sp(rz)*(.931*shoulder+margin)+.04*cos(theta*12)*abs(rx)**2];
      };
      const barrier=(y)=>-.08+.26*sin(t*2.1+y*2.25)+.38*k+(cold?1.52:hot?-1.42:0);
      const shade=(a,v,[x,y,h])=>{
        const q=ease(.5+7*(x-barrier(y))),light=clamp(.24+.54*v+.135*sin(11*a*TAU+.6*y)+.19*pow(abs(h),4));
        const iceTone=mixV([.018,.29,.55],[.66,.97,1],light),coral=mixV([.52,.012,.06],[1,.28,.052],light);
        let c=mixV(iceTone,coral,q);
        if(out)c=mixV([.33,.58,.72],[.97,1,1],light);
        return c;
      };
      const n=low?42:80;
      mesh(n,low?21:40,surface,mat("#86d6de","lacquer"),shade);
      mesh(n,25,(a,v)=>surface(a,v,.087),glass);
      for(let side of [-1,1]){
        const edge=steps(50,t=>surface(side*.25,.014+.972*t,.084));tube(edge,.025,gold,8);
        for(let i=0;i<6;i++)tube(steps(24,v=>surface(side*(.157+i*.012),.057+.887*v,.082)),.012,glass3,5);
      }
      for(let a of [.026,.977])tube(steps(66,t=>surface(t,a,.081)),.042,gold);
      const line=steps(38,v=>[barrier(3.2*v-1.6),3.2*v-1.6,.956-.06*(2*v-1)**6]);
      if(!out&&!cold&&!hot)tube(line,.014,mat("#fff2df","light"),5);
      const rng=rand(552);
      for(let j=0;j<(low?34:103);j++){
        let a=(rng()-.5)*.49,v=.09+.84*rng(),size=.013+.062*rng()**4;
        if(abs(a)<.114&&abs(v-.51)<.225)continue;
        v-=hot*.062*sin(t*6+j);
        const p=surface(a,v,.112);
        ball(p,[size,size*(1+hot*2.3),size],mat(j%2?"#a8e8ff":"#fff7dd","glass",.46),0,8);
      }
      if(isIn||out){
        const q=isIn?ease(u/.52):1-ease((u-.92)/.07),p=[-.46+.085*sin(q*PI*2),.9-1.81*q,1.037];
        tube(steps(21,v=>[-.46+.085*sin(q*v*TAU),.9-1.81*q*v,1.023]),.024,mat("#ffffff","glass",.46),6);
        ball(p,[.172,.22+.051*sin(8*q),.136],mat("#82e9fb","glass",.68),0,30);
        ball(vadd(p,[-.068,.085,.12]),[.024,.045,.02],mat("#ffffff","light"),0,10);
      }
      for(let i=0;i<4;i++)cyl([0,1.945+i*.114,0],.52+.105*(1-i%2),.112,i===1?red:pinkGold,0,48);
      group([0,2.66+.055*sin(t*2.6)-k*.085,0],[0,.09*sin(t*1.6),-.19],1,()=>{
        // Tilted enamel link and the narrow gold chase at each edge.
        group(ZERO,0,[1.34,.9,1],()=>{
          ring(ZERO,.48,.212,cold?mat("#b2e4ff","ice"):red,0,58);
          for(let d of [-1,1])ring([0,0,d*.19],.48,.026,pinkGold,0,54);
        });
      });
      if(!out)s.typeMesh(40,8,(x,y)=>{
        const a=(x-.5)*2.8;
        return [a,-.06+(y-.5)*1.61-.23*hot*sin(5*x+t),1.125-.148*a*a];
      },{font:"bodoni",ink:"#fffceb",edge:"#311320",mat:"print",house:isIn},2.8,1.6);
      if(hot)for(let i=0;i<11;i++){
        let p=surface(.105+i*.019,.33+.17*sin(i*7),.12);
        tube([p,[p[0],-1.44,p[2]],[p[0]*1.17,-2,p[2]+.16]],[.05,.11,.134],red);
        ball([p[0]*1.18,-2.01,p[2]+.16],[.73,.12,.43],red,0,14);
      }
    });
    if(cold){
      box([0,.01,0],[4.4,5.63,2.75],mat("#c0ecff","glass",.105),.21,[0,.08,-.027]);
      const rng=rand(333);for(let i=0;i<16;i++){
        const a=rng()*TAU,x=2*cos(a),y=2.61*sin(a);
        tube(steps(6,v=>[x*(1-.46*v)+.14*rng(),y*(1-.29*v)+.13*rng(),1.42-x*.08]),.008,mat("#faffff","light"),4);
      }
    }
  }

  function fountain(s,z){
    const {mesh,tube,cyl,ring,ball,mat}=s,{u,t,tall,low,heat,ice,k}=z;
    const a=lerp(-.58,.44,ease(u)),d=tall?max(11,6.99/z.aspect):9.1-1.96*sin(PI*u);
    const level=-1.52+2.35*ease(u)+heat*.89+.12*k,omega=t*(ice ? .05:1);
    s.bg(ice?"#e04b68":"#60001d",ice?"#eddbf2":"#ff0029");
    s.cam([d*sin(a),1.25+1.66*sin(u*PI),d*cos(a)],[0,-.14+.24*level,0],34,-.15+.24*u);
    const rim=mat("#ffdfcf","glass",.42),water=mat(ice?"#c7345a":"#7f0018","lacquer");
    const fluid=mat(ice?"#ffaac3":"#fd072c",ice?"ice":"lacquer");
    const rnd=rand(475),lips=mat("#ffdbc3","lacquer"),foam=mat("#ffc7cf","velvet");
    function glassWall(x,y){
      const theta=x*TAU,r=1.84+.18*y+.07*max(0,sin(theta*23))**8*(1-ease(y*3));return [r*sin(theta),-3.63+5.23*y,r*cos(theta)];
    }
    mesh(104,9,glassWall,mat("#ffdae6","glass",.125));
    for(let i=0;i<2;i++)ring([0,1.58+.086*i,0],2.026,.061-i*.021,rim,[PI/2,0,0],64);
    const pulse=x=>.073*sin(7*x+omega*5)+.047*cos(x*3-omega*6)+.06*k;
    mesh(70,13,(x,y)=>{
      let h=-3.6+(level+3.6+pulse(x*TAU))*y;
      const r=1.94+.033*y+.022*cos(23*x*TAU+omega);
      return [r*sin(x*TAU),h,r*cos(x*TAU)];
    },water,(x,y)=>mixV(ice?[.22,.05,.22]:[.21,.002,.025],ice?[.87,.4,.72]:[.96,.002,.051],clamp(.17+.71*y+.14*cos(x*TAU*7+omega))));
    mesh(72,10,(x,v)=>[1.965*v*sin(x*TAU),level+pulse(x*TAU)*v+.094*sin(v*13-omega*7),1.965*v*cos(x*TAU)],fluid);
    for(let i=0;i<4;i++)ring([-.59,level+i*.045,.05],.25+.124*i+.07*sin(omega*5),.034,lips,[1.57,.14,.026],32);
    const spout=v=>[-.6+.12*sin(2.4*v+omega*4)*(1-v),level+v*5,.07+.08*sin(v*7+omega*3)];
    for(let r=0;r<3;r++)tube(steps(34,v=>{
      const p=spout(v);
      return [p[0]+sin(omega*4-v*9+r*2)*.089,p[1],p[2]+cos(omega*4-v*9+r*2)*.089];
    }),steps(34,v=>(r===0 ? .178:.085)+.055*cos(omega*18+v*27)+.14*(1-v)**8),r===2?rim:fluid,12);
    if(ice)for(let i=0;i<7;i++)tube([[-.77+sin(i)*.19,1.9+i*.22,.25],[-1.16+i*.18,1.8+i*.19,.39]],[.082,.003],mirror3);
    const count=low?51:112;
    for(let i=0;i<count;i++){
      const angle=rnd()*TAU,r=i%3?1.86:rnd()*1.79,size=.044+rnd()**2*.18;
      const h=level+pulse(angle)+.05+.14*rnd()+heat*.15;
      ball([sin(angle)*r,h,cos(angle)*r],[size,size*.85,size],i%4?foam:lips,0,low?7:10);
      const f=(rnd()+omega*.42)%1,r2=2+.82*f;
      if(i%3===0)ball([sin(angle)*r2,level+(1.95+heat)*sin(f*PI),cos(angle)*r2],.03+.086*rnd(),i%2?fluid:rim,0,9);
    }
    for(let i=0;i<(low?25:54);i++){
      const angle=rnd()*TAU,rr=2.045;
      ball([sin(angle)*rr,lerp(-3.3,1.55,(rnd()+omega*.22)%1),cos(angle)*rr],.022+.068*rnd()**3,rim,0,8);
    }
    if(heat)for(let i=0;i<9;i++){
      const a=i/9*TAU,r=2.13,h=level+.2,l=1.7*ease((u-.34)*2)*(.5+sin(i)**2);
      tube(steps(12,v=>[sin(a)*(r-.23*(1-v)**5),h-l*v+.04*sin(v*9+t*2),cos(a)*(r-.23*(1-v)**5)]),steps(12,v=>.05+.076*v**2+.09*(1-v)**5),fluid);
    }
    s.typeMesh(46,8,(x,y)=>{
      const theta=(x-.5)*1.78+a*.53;
      return [sin(theta)*2.09,level*.53-.33+(y-.5)*1.12+.09*sin(omega*4+theta*7),cos(theta)*2.09];
    },{font:"instrument",mat:"syrup",ink:"#fff0d9",edge:"#6a0113"},3.7,1.12);
  }

  function cotton(s,z){
    const {mesh,tube,cyl,ring,ball,mat}=s,{u,t,tall,low,heat,ice,k}=z;
    s.bg(ice?"#a4bfca":"#afa6a0",heat?"#c04745":"#fcf5e9");
    const a=lerp(.56,-.52,ease(u)),d=tall?15.6:9.96-2.61*ease((u-.14)/.84);
    s.cam([d*sin(a),.12+1.54*sin(t*.71),d*cos(a)],[0,.15,0],34,.12*cos(u*PI));
    const chalk=mat("#fff6e8","fabric"),shell=mat("#e9e9dc","matte"),hem=mat("#cfbeb5","fabric"),thread=mat("#fffdf8","light");
    const wet=mat("#a60015","velvet"),stag=t*(ice ? .05:1),pull=.87+.12*sin(stag*3)-.14*k;
    const pos=(x,y,push=0)=>{
      const h=y*.204+.5,phase=stag*3.4+x*6.2+y*.64;
      const seam=exp(-6*(x+1.45)**2)+exp(-6*(x-1.45)**2);
      const flex=(1-ice*.83)*(.113*sin(phase)+.053*sin(phase*2.39)+.076*cos(3.2*x-y*1.72+stag));
      const dent=.26*k*cos(3*x-y)*exp(-.51*(x*x+y*y));
      return [x*(.96+(1-h)*(.075+.08*pull))+.16*sin(stag*2.2+y*.39)*(1-h),y-.7*heat*(1-h)**2+.046*sin(8*x+stag)*(1-h)+.06*sin(x*3+stag*3),
        .33+flex+dent-.224*seam-.58*(1-h)*cos(3*x+.56*stag)*.32+push];
    };
    const stain=(u,v,p)=>{
      const x=p[0]+.59,y=p[1]-.34+.84*heat;
      const d=hypot(x,y*(1-.37*heat)),q=Math.atan2(y,x);
      const r=.045+(1.25+.32*heat)*ease((z.u+.01)*1.12)+k*.118;
      const edge=r*(.86+.076*sin(q*9)+.079*cos(5*q)+.045*sin(x*31+y*22));
      let ink=ease((edge-d+.15)/.21);
      for(let j=1;j<=6;j++)ink=max(ink,ease((r*.096*j/5+.04-hypot(x+1.26*r*cos(7*j),y+1.39*r*sin(j*9)))/.08));
      return mixV([.99,.951,.906],[.63+.2*min(1,d),.007,.038],ink);
    };
    const collar=x=>2.21-.56*sqrt(max(0,1-(x/.82)**2))-.25*max(0,abs(x)-.85);
    const tail=x=>-2.37+.08*cos(x*2+stag);
    const cloth=(u,v)=>{let x=(u-.5)*3.95;return pos(x,lerp(tail(x),collar(x),v));};
    const hang=mat("#ad9888","chrome");
    tube([[-1.95,1.67,-.05],[0,2.38,-.16],[1.95,1.67,-.05],[-1.95,1.67,-.05]],.052,hang);
    tube(steps(29,v=>[.42*sin(v*4.86),2.79-.42*cos(v*4.86),-.16]),.052,hang);
    for(let i of [-1,1]){
      const arm=(u,v)=>pos(i*(1.68+.98*u+.58*v),.34-.39*u+1.7*v-.23*u*v,-.23*u-.143);
      mesh(16,14,arm,chalk);
      for(let h of [.88,.93,1])tube(steps(16,v=>arm(h,v)),.018,h===1?hem:thread,5);
    }
    mesh(low?56:107,low?49:90,cloth,chalk,stain);
    for(let d of [0,.064,.125])tube(steps(80,v=>{
      const x=(v-.5)*3.935;return pos(x,tail(x)+d,.026);
    }),d===0 ? .025:.009,hem,5);
    for(let i of [-1,1])tube(steps(45,v=>pos(i*1.96,lerp(-2.31,1.91,v),.019)),.015,hem,5);
    for(let i=0;i<5;i++)tube(steps(45,v=>pos(-.82*cos(v*PI),2.21-.56*sin(v*PI)-i*.035,.028)),i===4 ? .013:.024,i===4?hem:shell,7);
    s.box([0,1.958,.013],[.31,.43,.031],wet,.01);
    for(let j=0;j<4;j++)s.box([0,2.04-j*.048,.033],[.174,.012,.008],thread);
    if(ice)for(let i=0;i<4;i++)tube(steps(27,v=>pos(-1.6+i*.96+.14*sin(v*45+i),1.25-2.76*v,.043)),.014,mat("#a8b7c3","ice"),4);
    if(heat)for(let i=0;i<9;i++){
      const x=-1.24+.173*i;
      tube(steps(21,v=>pos(x+.04*sin(v*21),-.024-(1.26+sin(7*i)+.6*u)*v,.053)),.012+.027*sin(3*i)**2,wet,6);
    }
    s.typeMesh(66,22,(x,y)=>pos((x-.5)*3.32,(y-.5)*1.55-.036,.078),
      {font:"bodoni",ink:"#310b17",edge:"#fff8de",mat:"stitch"},3.32,1.55);
  }

  function paparazzi(s,z){
    const {mesh,tube,cyl,ring,box,ball,mat,group}=s,{u,t,tall,low,heat,ice,k}=z;
    const lens=mat(ice?"#a2baca":"#0e0719","lacquer"),steel=mirror3;
    const rubber=mat(ice?"#7d8ca5":"#170f1c","rubber"),body=mat(ice?"#acc9d7":"#282730","matte");
    const blue=mat("#371980","glass",.43);
    s.bg("#717284","#e9fafb");
    const d=tall?12.4:9.33,pan=-.98+1.96*ease(u);
    s.cam([pan*1.41,.7*sin(t*2),d-.6*sin(u*PI)],[pan*.38,.16,-.17],33,.105*sin(PI*u*2));
    const num=tall?2:3,nx=low?12:24;
    for(let i=-num;i<=num;i++)for(let j=-2;j<=2;j++){
      const n=(j+2)*7+i+3,active=n===[8,18,23,10,16][floor(u*2.7)%5];
      const flash=active?k*.95:0,rz=.08*sin(n*67+t*.89);
      let h=2.21*j+.13*sin(i*8+t),x=i*2.85+.65*(j%2);
      const hero=abs(i)<2&&abs(j)<2;
      if(!tall&&abs(j)===2&&abs(i)>1)continue;
      group([x,h,.086*x*x+.046*h*h-.93+flash*.57+sin(t*3+n*5)*.10], [.076*h+.038*sin(t*4+n),-.11*x+.071*cos(n+t),rz],1,()=>{
        box([0,0,-.52],[2.65,1.58,1.08],body,.14);
        box([-.97,0,.065],[.61,1.47,.38],rubber,.108);
        box([.14,.68,-.46],[2.24,.15,1.05],steel,.033);
        cyl([-.82,.92,-.46],.294,.211,steel,0,14);
        box([.43,.93,-.184],[1.41,.44,.47],steel,.08);
        box([.43,.951,.067],[1.23,.336,.188],mat(flash>.24?"#ffffff":"#aca8ae","light"),.052);
        const H=.63+.42*(.5+.5*cos(t*2+n))+flash*.44;
        cyl([.122,-.035,H*.46],.722,H,rubber,[PI/2,0,0],nx);
        for(let l=0;l<(hero?4:2);l++)cyl([.122,-.035,H-.061-l*.125],.738,.028,l%2?body:steel,[PI/2,0,0],nx);
        cyl([.122,-.035,H+.033],.576,.103,lens,[PI/2,0,0],nx);
        if(hero){
          ring([.122,-.035,H+.096],.65,.022,steel,0,24);
          ring([.122,-.035,H+.105],.413,.022,heat?pinkGold:blue,0,20);
          ball([.122,-.035,H+.058],[.39,.39,.166],lens,0,14);
          ball([-.057,.094,H+.187],[.111,.055,.025],mat("#ddfaff","light"),[0,0,.61],10);
          ball([.238,-.151,H+.203],.043,mat("#9565ec","light"),0,8);
          if(ice)ball([.122,-.035,H+.097],[.55,.55,.207],mat("#d1efff","glass",.55),0,13);
          for(let a=-4;a<=4;a++)box([.43+a*.123,.956,.165],[.016,.26,.011],steel);
          if(heat)for(let l=0;l<3;l++)ball([.132+l*.3,.85,.132],[.16,.19+.14*sin(n*32+t*5+l),.203],pinkGold,0,9);
        }
        if(flash>.04){
          const burst=mat("#fffee7","light",min(.95,flash*1.83));
          for(let a=0;a<4;a++)ball([.43,.95,.27],[.05+.123*flash,flash*1.81,.071],burst,[0,0,.22+a*PI/4],12);
        }
      });
    }
    const w=min(6.12,3.54*z.aspect);
    s.type([pan*.56,-.13,2.38+.16*k],w,tall?1.86:1.55,
      {font:"anton",mat:"flash",ink:"#fffceb",edge:"#1c0629"},[.031,-.112*pan,-.07],.66);
  }

// The last counter in the shop. The hands pull the plate from either side.
// Jewellery, glove seams and five articulated fingers follow each wrist.
function shrine(s,z){
  const {sin,cos,sqrt,PI,atan,max,min,abs}=Math,T=2*PI;
  const {group,cyl,mesh,mat,ball,box,tube,ring}=s;
  const {u,t,k,tall,aspect,heat,ice,low}=z;
  const ramp=(a,b)=>{const x=max(0,min(1,(u-a)/(b-a)));return x*x*(3-2*x)};
  const cold=ice>.38, melt=heat>.38, drop=ice*ramp(.907,1),sink=heat*ramp(.08,.84);
  const reach=ramp(.015,.42),push=ramp(.32,.68),n=low?8:12;
  const gold=mat('#f9c45e','gold'),brass=mat('#a76a24','gold'),ivory=mat('#fff4d8','lacquer');
  const glass=mat(cold?'#bcf4ff':'#8de6bd','glass',cold ? .21:.105),sparkle=mat('#fff8d6','light');
  const crystal=mat('#c5f6ff','ice'),ruby=mat('#c30036','lacquer');
  const velvet=mat(cold?'#144d59':'#03422e','velvet'),ink=mat('#0a1921','lacquer');
  const rng=s.rand(787);
  const yaw=(.28-.46*ramp(0,1))*(tall ? .62:1)*(1-.75*ice);
  const dist=10.55-1.10*reach-.17*k;
  const W=min(2.72,max(1.84,2.095*aspect));
  const fovy=2*atan(max(2.83/(dist-.24),(W+.434)/((dist-1.77)*max(.31,aspect))))*180/PI;
  s.bg('#03191f','#007745');
  s.cam([dist*sin(yaw),1.85-1.57*ramp(0,.95),dist*cos(yaw)],[0,-.04-drop*.64,.22],fovy,.059-.104*push+.089*drop);
  
  const shake=heat*(.066*sin(53*u)+.084*k);
  const pull=(1-.92*ice)*((-.285+.54*push-.26*ramp(.72,.93))*(tall ? .48:1)+shake+.106*k*cos(13*u));
  const beam=(p,d,m)=>box(p,d,m);
  const gem=(p,r,m)=>ball(p,r,m,0,8);
  const flare=(x,y,d,r)=>{
    ball([x,y,d],[r,r*.102,.019],sparkle,0,7);
    ball([x,y,d],[r*.095,r*1.41,.019],sparkle,0,7);
  };
  function strand(count,fn,r,m){tube(Array.from({length:count+1},(_,i)=>fn(i/count)),r,m,low?4:6)}
  // Full-height velvet pleats, moving independently of the vitrine.
  mesh(low?72:164,8,(v,a)=>{
    const x=(v-.5)*24,y=(a-.5)*24;
    return [x,y,-3.1+.36*cos(6*x+.31*sin(.82*y+t))+.36*cos(2.35*x-.4*y)];
  },mat(cold?'#266a78':'#0b6340','velvet'));
  for(const a of [-1,1]){
    for(let i=0;i<3;i++)strand(20,f=>[a*(W+.36+6*f),2.8+.28*i-2.45*sin(f*PI),-2.02],i===0 ? .049:.022,gold);
    for(let i=0;i<12;i++){
      const v=i/13;
      gem([a*(W+.36+6*v),2.51-2.45*sin(v*PI),-2.02],.077,ivory);
    }
  }
  // The revolving stand has a bottle-green fluted drum and a polished gilt rim.
  cyl([0,-3.41,-.49],W+.06,4.27,velvet,0,56);
  for(const h of [-1.33,-1.49,-4.58,-4.76])cyl([0,h,-.49],W+.107,.084,gold,0,60);
  for(let i=-16;i<=16;i++){
    const a=PI*i/32;
    cyl([sin(a)*(W+.055),-3.013,cos(a)*(W+.055)-.49],.036,3.027,i%4?brass:gold,0,6);
  }
  // A cut crystal bell canopy. The crescent-shaped inlay falls with the case.
  group([0,-sink*1.73-drop*5.2,0],[.15*drop,.03*shake,-.19*sink+.67*drop],1,()=>{
    const r=tall?1.33:1.55;
    for(let j=0;j<2;j++){
      ring([0,.98,-.84],r+j*.125,j ? .027:.081,j?gold:brass,0,48);
    }
    for(let i=-12;i<=12;i++){
      const a=i/25*PI;
      gem([r*sin(a),.98+r*cos(a),-.76],i%3 ? .045:.077,i%3?ivory:ruby);
    }
    for(let i=0;i<3;i++)cyl([0,-.041+i*.083,0],.99-.079*i,.09,i===1?velvet:gold,0,32);
    miniFlacon(s,[0,1.065,.03],1.85);
    for(let i of [-1,1]){
      const x=i*(W-.27);
      for(const depth of [-.78,1.06]){
        cyl([x,.52,depth],.032,2.973,gold,0,8);
        for(let j=0;j<3;j++)cyl([x,1.84+j*.073,depth],.055+j*.021,.055,gold,0,10);
        gem([x,2.088,depth],.112,ivory);
      }
      beam([x,.47,.124],[.025,2.982,1.82],glass);
      beam([x,2.018,.124],[.087,.072,1.92],gold);
    }
    for(const depth of [-.78,1.06])beam([0,2.01,depth],[W*2-.42,.045,.052],gold);
    beam([0,2.008,.125],[W*2-.51,.019,1.8],glass);
    if(!cold)beam([0,.517,1.05],[W*2-.51,2.968,.018],glass);
    flare(-W+.27,2.07,1.184,.127+.075*k);
    flare(.83,.27,.54,.092+.041*sin(t*4));
  });
  const priceY=-.526-.17*sink-.043*k-3.77*drop;
  // A removable plaque with enamel corners. The line travels with the plaque.
  group([pull,priceY,1.21],[.061,.075*sin(t*2),.043*sin(9*u)+shake-.67*drop],1,()=>{
    box([0,0,.01],[2*W,1.409,.255],gold,.11);
    box([0,0,.121],[2*W-.15,1.238,.146],ink,.067);
    box([0,0,.203],[2*W-.293,1.126,.052],velvet,.022);
    for(const a of [-1,1]){
      beam([0,a*.568,.241],[2*W-.23,.023,.022],gold);
      for(const b of [-1,1]){
        gem([a*(W-.16),b*.57,.247],.073,gold);
        gem([a*(W-.16),b*.57,.295],.051,ruby);
      }
    }
    s.type([0,0,.282],2*W-.506,.953,{font:'bodoni',ink:'#ffedb5',edge:'#641e23',mat:'print'});
    flare(W-.17,.541,.345,.116);
  });
  // Parametric palms continue into splayed fingers. Fingertips arrive first,
  // then curl, then the thumb and wrist follow. Positive hand Y points at the case.
  function hand(p,turn,side,size,index){
    const white=index%3!==1,thumb=side*(index%2?-1:1);
    const color=mat(white?(cold?'#d9edfb':'#fff0d6'):(cold?'#183644':'#191327'),'fabric');
    const seam=mat(white?'#d7c2a8':'#433654','velvet');
    const stone=index%2?ruby:mat('#00c992','lacquer');
    const wave=sin(10*u+index*2.7),grip=(k*.61+.35*wave+.39*sink)*(1-ice);
    const curl=.19+.18*grip+.079*reach;
    group(p,[-.216-.097*grip,thumb*(.318+.082*wave*(1-ice)),turn],size,()=>{
      group([0,-1.902,0],0,[thumb,1,1],()=>{
        tube([[.17,-4,0],[.062,-1.88,0],[0,-.409,0],[0,.16,0]],[.482,.382,.275,.25],color,n);
        mesh(n,12,(v,j)=>{
          const a=v*T,sw=.241+.151*sin(j*2.35)+.022*sin(j*9);
          return [sw*cos(a),-.085+j*1.022,.172*sin(a)*(1+.159*sin(j*PI))-.051*j];
        },color);
        for(let i=0;i<4;i++){
          const x=(i-1.5)*.177,y=.79-.046*abs(i-1),len=[.981,1.083,.98,.79][i];
          const tilt=(i-1.37)*(.121-.032*grip)+.044*wave;
          const bend=curl*(.81+.14*i);
          const f=v=>[x+tilt*v,y+len*v-.068*bend*v*v,-.03-.35*bend*v-.55*bend*v*v*v];
          tube([f(0),f(.22),f(.54),f(.7),f(.91),f(1)],[.108,.099,.094,.084,.076,.059],color,n);
          gem(f(1),.061,color);
          if(i!==3){
            strand(7,v=>[x*(.58+.42*v),.125+.621*v,.116+.047*sin(PI*v)-.041*x*x],.008,seam);
          }
          if(i===2){
            const q=f(.319);
            group(q,[-bend*.4,0,-tilt],1,()=>{
              cyl([0,0,0],.115,.102,gold,0,n);
              gem([0,0,.137],[.097,.105,.061],gold);
              gem([0,0,.181],[.077,.083,.061],stone);
            });
          }
          if(cold&&i%2===0)gem(f(.96),.088,crystal);
        }
        // Opposable thumb, with the thenar mound blended into the palm.
        ball([-.293,.394,-.059],[.168,.352,.151],color,[.07,.05,.391],n);
        const point=[-.737+.074*grip,.948+.095*wave*(1-ice),-.235-.134*grip];
        tube([[-.288,.314,-.04],[-.493,.58,-.098],[-.61,.777,-.135],point],[.126,.119,.101,.079],color,n);
        gem(point,.079,color);
        for(let i=0;i<3;i++)cyl([0,-.1-i*.116,0],.279+i*.021,i===1 ? .121:.051,i===1?ink:gold,0,n+4);
        for(let j=0;j<7;j++){
          const a=(j-3)*.51;
          gem([.304*sin(a),-.22,.304*cos(a)],.064,index%2?ivory:gold);
        }
        if(index%2===0){
          ring([0,-.235,.33],.156,.027,gold,0,14);
          gem([0,-.235,.33],[.137,.148,.073],stone);
          flare(.04,-.169,.401,.067);
        }
      });
    });
  }
  for(const a of [-1,1]){
    const i=a===1?0:1;
    const edge=(1-reach)*(.869+.461*i);
    const tremor=(.127*sin(8*u+i*4)+k*.137)*(1-ice);
    // White elbows descend on the bottle. None of the wrists point at the lens.
    hand([a*(.52+.155*i+edge+tremor),1.24+.48*edge-.68*sink-2.37*drop,1.35],a*(2.44+.243*i+shake),a,.87-.125*i,i);
    // A matched pair fight over the corners of the travelling plate.
    hand([pull+a*(W-.365+edge-.038*k),priceY+.118+a*.119+shake,1.86],a*(1.723+tremor),a,tall ? .728:1.074,i+2);
    // From below we see the bracelets and long Opera gloves.
    hand([pull+a*(W*.46-.23*i),priceY-.354-edge-.156*drop,2.657],a*(.293+shake+.166*i),-a,tall ? .872:.964,i+4);
  }
  if(melt)for(let i=0;i<11;i++){
    const x=(rng()-.5)*W*1.89,y=priceY-.62,z0=1.414,l=(.163+.57*rng())*sink;
    if(l<.01)continue;
    tube([[x,y,z0],[x-.03,y-l*.6,z0],[x,y-l,z0]],[.067,.016,.046],gold,6);
    gem([x,y-l,z0],.063,gold);
  }
  if(cold){
    // A frozen pane splits about the last impact, then its triangular shards fall.
    const C=[.35,.8,1.698],r=W+.35,breaks=12;
    const edge=i=>{
      const a=i*T/breaks,dx=cos(a),dy=sin(a),v=min(r/(abs(dx)+.001),2.71/(abs(dy)+.001));
      return [dx*v,dy*v+.26,1.683];
    };
    for(let i=0;i<breaks;i++){
      const A=edge(i),B=edge(i+1);
      const drift=(rng()-.5)*2.21;
      group([drift*drop,-drop*(3.92+rng()*3.32),drop*1.85],[drop*drift,.83*drop,sin(i*2.7)*drop],1,()=>{
        mesh(1,1,(v,h)=>[C[0]+(A[0]*(1-v)+B[0]*v-C[0])*h,C[1]+(A[1]*(1-v)+B[1]*v-C[1])*h,1.698],glass);
        if(u>.08+.046*i){
          const q=Array.from({length:8},(_,j)=>{
            const f=j/7;
            return [C[0]+f*(A[0]-C[0])+(j%2 ? .091:0),C[1]+f*(A[1]-C[1])+.053*sin(j*8),1.729];
          });
          tube(q,[.013,.018,.012,.014,.014,.009,.009,.004],crystal,4);
        }
      });
    }
  }
}

// The silk hare. Its asymmetrical button and soft sculpted ears move with the head.
// Tufts are short three-dimensional wedges drawn in batches, never screen-space fuzz.
function rabbit(s,z){
  const {sin,cos,sqrt,PI,max,min,atan,abs}=Math, tau=2*PI;
  const {mat,mesh,tube,ball,ring,group,cyl}=s;
  const {ice,heat,k,tall,aspect,u,t,low}=z;
  const ease=a=>a*a*(3-2*a), mix=(a,b,f)=>a+(b-a)*f;
  const warm=heat>.38, cold=ice>.38, breath=sin(t*3.1), sway=sin(t*6.2), q=ease(u);
  const frost=mat('#cdf4ff','ice'), pearl=mat('#fff8e9','lacquer'), gilt=mat('#ffca70','gold');
  const fur=mat(cold?'#e6f4ff':warm?'#eed3c6':'#fff1e0','fabric');
  const satin=mat(cold?'#929aca':'#ad74de','lacquer'), hem=mat('#fadaff','lacquer');
  const liner=mat(cold?'#ced6ed':'#eb9caa','velvet');
  const thread=mat('#572641','matte'), shine=mat('#fff9ec','light');
  const n=low?12:20, rng=s.rand(88391);
  const line=(N,f)=>Array.from({length:N+1},(_,i)=>f(i/N));
  function sew(N,f,r,m){tube(line(N,f),r,m,low?4:6)}
  function flare(x,y,z0,d){
    for(let i=0;i<2;i++)ball([x,y,z0],i?[d*.14,d,.012]:[d*.71,d*.14,.012],shine,0,8);
  }
  function tear(x,y,z0,d,length){
    tube([[x,y,z0],[x-.013,y-length*.66,z0+.043],[x,y-length,z0+.04]],[d*.49,d*.28,d*.62],cold?frost:pearl,6);
    ball([x,y-length,z0+.04],[d,d*1.35,d],cold?frost:pearl,0,9);
  }
  const tone=(list)=>list.map(hex=>mat(hex,'fabric'));
  const wool=tone(cold?['#ecfbff','#ffffff','#b5def1']:warm?['#ffeae0','#f4e3d3','#e5bcb9']:['#fff8ea','#ffffff','#ffdcd4']);
  function pile(p,d,count,len,hide=false){
    ball(p,d,fur,0,count>4000?n+10:n);
    const bunch=[[],[],[]],N=low?(count*.28|0):count;
    const dx=d[0],dy=d[1],dz=d[2], flow=.45+.35*sway,hit=(z.x||0)/900;
    for(let i=0;i<N;i++){
      const b=2*rng()-1,a=tau*rng(),rr=sqrt(1-b*b),ax=cos(a)*rr,az=sin(a)*rr;
      if(az<-.69)continue;
      const x=ax*dx,y=b*dy,h=az*dz;
      // The clear patch around the features leaves a short nap.
      const brush=hide&&az>.67&&abs(b)<.5 ? .24:1;
      const part=k*max(0,1.1-abs(ax-hit)*1.77)*max(0,.52-b);
      const l=len*brush*(.52+.71*rng())*(1+.58*ice-.43*heat)*(1-.42*part);
      const width=(.012+rng()*.016)*(low?1.75:1)*(1+.3*ice+.3*heat);
      const px=p[0]+x,py=p[1]+y,pz=p[2]+h,wx=width*cos(a*3+7*b),wy=width*sin(a*3+7*b);
      const curl=(.44+rng()*.65)*(.14*sin(ax*13+t*3)+flow*.24+part*.42);
      const tx=px+l*(ax*1.12+curl+.25*rng()-.125);
      const ty=py+l*(b*1.18-.25+.51*rng()-.2-.75*heat-.49*part)-heat*.05;
      const tz=pz+l*(az*.88+.35*rng()-.14);
      const bucket=rng();
      bunch[bucket<.52?0:bucket<.84?1:2].push([px-wx,py-wy,pz-width*.36,px+wx,py+wy,pz+width*.36,tx,ty,tz]);
    }
    for(let j=0;j<3;j++)if(bunch[j].length)s.fur(bunch[j],wool[j]);
  }
  const yaw=mix(-.373,.245,q)*(tall ? .76:1)*(1-ice*.48);
  const dist=tall?11.8:(9.05+.7*q-.14*k);
  const fovy=2*atan(max(2.59/(dist-.26),2.28/(max(.34,aspect)*(dist-1.8))))*180/PI;
  s.bg(cold?'#dbddff':warm?'#ef6e91':'#faadc8',cold?'#ffd4ec':warm?'#ffd9b1':'#ffd9dc');
  s.cam([sin(yaw)*dist,1.23-.84*q+.15*breath,cos(yaw)*dist],[0,tall ? .01:-.02,.13],fovy,-.05+.067*q);
  // A seated miniature on a pink velvet puff. Pads show in long frames.
  cyl([0,-3.99,0],3.05,.43,mat('#df759b','velvet'),0,56);
  ring([0,-3.81,0],3,.038,gilt,[PI/2,0,0],52);
  pile([0,-1.99,-.12],[1.56,1.6+.035*breath,1.30],tall?1750:800,.17);
  for(const a of [-1,1]){
    group([a*(tall?1.39:1.55),-1.11+.045*breath+.08*k,.63],[.42,0,-a*(.31+.12*k)],1,()=>{
      pile([0,0,0],[.516,.9,.61],1280,.15);
    });
    if(tall||aspect<1.38){
      group([a*1.03,-3.03,.82],[-.16,a*.18,a*-.29],1,()=>{
        pile([0,0,0],[.83,.81,.65],1170,.16);
        ball([0,-.11,.592],[.385,.31,.095],liner,0,16);
        for(let i=-1;i<=1;i++)ball([i*.235,.28-.07*abs(i),.592],[.103,.122,.066],liner,0,9);
      });
    }
  }
  const tilt=.046*sin(t*3)-.066*k-.066*heat;
  group([0,.27+.037*breath-.078*k,-.05],[.015+.025*sway-.06*k,.084*breath,tilt],[1+.036*k,1-.045*k-.064*heat,1],()=>{
    for(const a of [-1,1]){
      const high=tall&&a===1, limp=heat*(a===1 ? .92:1.55), lift=(a===1 ? .84:.68)+.17*ice-.22*heat;
      const span=high?1.06:tall?1.36:a>0?2.16:2.41;
      const rise=high?2.38:tall ? .56:a>0 ? .59:-.31;
      const flutter=(.08*sin(t*4+a*1.72)-.22*k)*(1-.9*ice);
      // A tapered bent ellipsoid whose cross-sections rotate along the bend.
      function ear(f,h){
        const x=a*(.78+f*span),y=.88+rise*f+sin(PI*f)*lift+f*f*(flutter-limp);
        const slope=rise+PI*cos(PI*f)*lift+2*f*(flutter-limp);
        const norm=1/sqrt(span*span+slope*slope);
        const r=sqrt(max(0,4*f*(1-f))),lat=r*(.45+.145*f)*sin(h);
        return [x+a*slope*norm*lat,y-span*norm*lat,-.19+.23*f+.18*f*f+.62*heat*f*f+.31*r*cos(h)];
      }
      mesh(n,n,(v,f)=>ear(f,v*tau),fur);
      mesh(10,n,(v,f)=>{
        const h=f*.82+.10,p=ear(h,(v-.5)*1.71*sin(PI*f)**.42);
        p[2]+=.022;return p;
      },liner);
      for(const side of [-1,1])sew(18,v=>ear(.10+v*.82,side*.86*sin(v*PI)**.42),.016,pearl);
      const fluffs=[];
      for(let j=0;j<(low?330:1240);j++){
        const f=.002+rng()*.996,h=.88+(tau-1.76)*rng(),pt=ear(f,h);
        let base=ear(min(1,f+.011),h),end=ear(min(1,f+.018+.05*rng()),h);
        const len=.071+rng()*.070;
        fluffs.push([...pt,...base,end[0]+a*len*f,end[1]-sin(h)*len-.065*heat,end[2]+cos(h)*len]);
      }
      s.fur(fluffs,wool[1]);
      if(cold||warm){
        const tip=ear(.91,1.2);
        tear(tip[0],tip[1],tip[2],.062,cold ? .23:.29+.3*(.5+.5*breath));
      }
    }
    pile([0,0,0],[1.76,1.39,1.31],13000,.146,true);
    // One glossy plum eye. Catch lights are inlaid in the surface.
    group([-.81,.08,1.152],[0,-.31,0],1,()=>{
      ball([0,0,0],[.345,.381,.206],thread,0,n);
      ball([0,.01,.063],[.318,.351,.205],mat('#250f27','lacquer'),0,n);
      ball([-.084,.144,.247],[.071,.055,.022],shine,0,10);
      ball([.126,.028,.248],.032,shine,0,9);
      sew(12,f=>[.203*sin((f-.5)*2),-.244*cos((f-.5)*2),.213],.021,mat('#973349','lacquer'));
      if(ice>.28||heat>.28)tear(-.06,-.316,.11,.056,.117+.23*heat*(.5+.5*breath));
    });
    // The second eye was lost and replaced by hand.
    group([.81,.074-.14*heat,1.148+.09*heat],[.03,.31-.12*heat,.1+.17*k+.31*heat],1,()=>{
      cyl([0,0,0],.414,.156,thread,[PI/2,0,0],32);
      cyl([0,0,.079],.355,.036,mat('#552944','lacquer'),[PI/2,0,0],32);
      ring([0,0,.099],.355,.038,mat('#8d4a7b','lacquer'));
      ring([0,0,.08],.397,.011,gilt);
      for(const a of [-1,1])for(const b of [-1,1]){
        ball([a*.147,b*.147,.098],[.070,.070,.012],mat('#1e1022','rubber'),0,9);
      }
      for(const a of [-1,1])for(let i=-1;i<=1;i++){
        sew(6,f=>[(f-.5)*.298+i*.017,(f-.5)*.292*a-a*i*.017,.099+(.05+(a>0 ? .043:0))*sin(PI*f)],.016,hem);
      }
      sew(19,f=>[.156+.29*sin(4*f),-.157-f*(.34+.31*heat),.1+.06*sin(5*f)],.012,hem);
    });
    // Tiny velvet muzzle and a berry glaze on the nose.
    for(const a of [-1,1]){
      ball([a*.274,-.235,1.237],[.433,.317,.22],fur,0,n);
      for(let j=0;j<3;j++)ball([a*(.392+j*.065),-.217+.052*sin(4*j),1.455-j*.018],.021,mat('#9a5964','velvet'),0,7);
      sew(14,f=>[a*.272*f,-.316-.071*sin(f*PI),1.474+.009*sin(PI*f)],.018,thread);
    }
    tube([[0,-.10,1.465],[0,-.32,1.473]],.022,thread,7);
    tube([[0,-.188,1.49],[0,-.086,1.49],[0,-.035,1.49],[0,-.008,1.49]],[.018,.164,.174,.071],mat('#992748','lacquer'),20);
    ball([-.049,-.041,1.659],[.049,.016,.011],shine,0,8);
    // Grosgrain bow, in two folded loops. The seam follows the edge.
    group([-1.26,.891,.89],[.018,-.22,.39-.095*sway-.22*heat],1,()=>{
      for(const a of [-1,1]){
        function flap(f,h){
          const d=.16+.295*sqrt(max(0,f))-.09*f;
          return [a*(.045+f*.79-.11*h*h*f),h*d-.16*heat*f*f,
            -.049+.18*sin(PI*f)+.122*cos(h*3.1)*f+.14*f*f+.064*sin(4*t+a)*f];
        }
        mesh(15,9,(v,r)=>flap(v,2*r-1),satin);
        for(let i of [-1,1])sew(12,f=>flap(f,i*.94),.016,hem);
        sew(14,f=>flap(1,2*f-1),.027,hem);
        mesh(14,4,(v,r)=>[a*(.055+.29*v+(r-.5)*.254),-.122-.74*v+v**5*abs(r-.5)*.26,.047+.144*sin(PI*v)+.25*v+.139*heat*v*v],satin);
      }
      ball([0,0,.15],[.19,.242,.175],satin,0,n);
      ring([0,.012,.293],.118,.021,gilt,0,20);
      ball([0,.012,.302],.104,pearl,0,12);
      flare(-.04,.061,.398,.086);
    });
    if(warm){
      // A seam coming open, with stuffing showing through it.
      const seam=f=>[1.31+.193*sin(f*3),.64-f*1.22,.72-.228*sin(PI*f)];
      sew(20,seam,.074,thread);
      for(let j=0;j<10;j++){
        const p=seam((j+.5)/10);
        if(j>=3&&j<=7){
          ball([p[0]+.13,p[1],p[2]+.18],[.246+.025*sin(j+t*4),.179,.24],fur,0,11);
        }else sew(4,f=>[p[0]+.26*(f-.5),p[1]+.077*(f-.5),p[2]+.089+.045*sin(PI*f)],.024,satin);
      }
    }
  });
  // Plush velvet prize sash pulled across the belly, with gold piping.
  // The text mesh and the hem evaluate the very same cloth surface.
  const width=tall?1.99:2.31;
  const silk=(x,h,push=0)=>{
    const w=x/width;
    const wave=sin(2.4*x+3*t)*(.043+.035*k)*(1-.9*ice);
    return [x,-1.23+wave+.119*w*w+.092*k-.092*heat+.54*h,
      1.776-.34*w*w+.058*cos(4*h)+.035*sin(t*4+w*6)*(1-ice)+push];
  };
  // The raised paws curl over the edge with each syllable.
  for(const a of [-1,1]){
    for(let i=-1;i<=1;i++){
      const p=silk(a*(width*.799+.18*i),1,.043);
      ball([p[0],p[1]+.052+.05*abs(i)-.012*k,p[2]-.083],[.129,.151,.22],fur,[-.22,0,a*.074*i],14);
    }
  }
  const border=mat(cold?'#c5ceff':'#bc94df','velvet');
  mesh(40,12,(v,h)=>silk((2*v-1)*width,2*h-1),border);
  for(const a of [-1,1]){
    sew(40,f=>silk((2*f-1)*width,a*.939,.013),.018,gilt);
    sew(40,f=>silk((2*f-1)*width,a,.008),.024,hem);
    function fall(v,r){
      const p=silk(a*width,r);
      return [p[0]+a*(.36*sin(4*v)+1.62*v*v+.23*v*r),
        p[1]+.34*sin(7*v)-.29*v+(.29*sin(t*4+a)-.45*heat)*v, p[2]-1.49*sin(v*PI*.88)-.29*v*r];
    }
    mesh(18,6,(v,h)=>fall(v,2*h-1),satin);
    for(const side of [-1,1])sew(18,v=>fall(v,side),.019,hem);
    if(cold){
      for(let j=0;j<6;j++){
        const [x,y,z0]=silk(a*(.43+.28*j),-.98,.04);
        const length=.13+.33*abs(sin(j*2.7));
        tube([[x,y,z0],[x-.025,y-length,z0]],[.071,.003],frost,6);
      }
    }
  }
  const half=tall?1.69:2.062;
  s.typeMesh(36,9,(v,r)=>silk((2*v-1)*half,(2*r-1)*.774,.041),
    {font:'any150',mat:'fur',ink:'#481736',edge:'#fff4f1'},half*2,.818);
}

// An empty two-seater. Rear coachwork is one oval loft, with inset headrests,
// a wraparound nameplate and a detachable hardtop. Forward is negative Z.
function roadster(s,z) {
  const {sin,cos,pow,exp,PI,max,min,abs,sqrt}=Math;
  const {mat,mesh,tube,cyl,ball,box,ring,group}=s;
  const {u,ice,heat,k,tall,low}=z, open=z.key==="roof", T=2*PI;
  const slow=1-.81*ice, now=z.age*slow;
  const step=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const points=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
  const eject=step((u-.065)/.39), arc=step(u*.93+.06);
  const thaw=heat*step(.16+.96*u), hot=heat>.38, wintry=ice>.38;
  const sway=sin(now*3.1)*.056, sink=.48*thaw;
  const ax= open?-2.8+6.6*arc:5.95-9.15*arc;
  const az=open?5.08+1.23*arc:5.1+1.19*sin(u*2.35);
  const ay= open ? .78+2.42*arc:.94+.99*sin(PI*u);
  const head=open?eject:0, aspect=z.aspect||(tall ? .462:16/9);
  const dist=tall?max(1.25,(open ? 1.04:.831)/aspect):max(open?1.06:1.055,(open?1.585:1.111)/aspect);
  const eye=[ax*dist,(ay-.6)*dist+.6,az*dist];
  const aim=[0,(open ? .73+1.12*head:.256)-sink*(open ? .55:.926),open?-.79:tall ? .135:-.46];
  const bank=open?-.064-.057*sin(u*5)+.07*k:.078-.141*arc;
  s.cam(eye,aim,tall?44:open?38:35,bank);
  s.bg(wintry?"#7faacc":open?"#ffbb10":"#5a137d",wintry?"#ffeeed":open?"#fff697":"#ff9222");
  const M=(color,kind)=>mat(color,kind);
  const paint=M(wintry?"#a8def1":open?"#09d3ed":hot?"#ff320b":"#ff690b","lacquer");
  const pearl=M(wintry?"#faffff":open?"#fff9d8":"#ffd6a2","lacquer");
  const seam=M(wintry?"#bad9ed":open?"#158eb1":"#a23117","fabric");
  const trim=M(wintry?"#8caac8":open?"#024966":"#51112c","lacquer");
  const chrome=M(wintry?"#c3dfea":"#e6e9ff","chrome"),gold=M("#ffbf65","gold");
  const black=M("#190e25","rubber"),tyre=M(wintry?"#657391":"#190f1b","rubber");
  const glass=mat(wintry?"#b8e3f7":open?"#3fc3d9":"#622872","glass",wintry ? .62:.28);
  const snow=M("#eeffff","ice");
  const ink=M(wintry?"#38668d":open?"#0c4967":"#401039","matte");
  const pale=M(wintry?"#f2fcff":open?"#ffeda1":"#ffc469","light");
  const rng=s.rand(1427);
  const lit=M(wintry?"#e1faff":open?"#ffffff":"#ffdd9b","light");
  const ground=-1.60;
  const sides=[-1,1];
  // Sun and the reflective coastal road. The skyline countertracks the pan.
  const horizon=wintry?"#b4d7f0":open?"#ffe438":"#ff7b21";
  const bg=M(horizon,"light"), ocean=M(wintry?"#9ad2ea":open?"#00abc9":"#a32b64","lacquer");
  const hX=-ax*4.06, hY=open?9:5.6;
  box([0,-11,-49],[512,30,.1],bg);
  for(let i=0;i<8;i++) {
    const y=4+i*.91, extent=(i+.5)*.11;
    box([0,y,-48],[512,.93-extent,.1],bg);
  }
  ball([hX,hY,-42],[8.6,8.6,.6],lit,0,36);
  for(let j=0;j<4;j++)box([hX,hY-1.6-j*1.41,-41.2],[17,.10+j*.077,.08],bg);
  box([0,-2.61,-18],[155,1.97,127],ocean);
  box([0,ground-.08,-17],[11.3,.14,75],M(wintry?"#ddeffc":open?"#447494":"#35203b","matte"));
  for (const sign of sides) {
    for(let j=0;j<2;j++)box([sign*(4.21+j*.2),ground,-18],[j ? .071:.14,.009,67],j?lit:pale);
    box([sign*5.36,-1.34,-19],[.13,.14,64],chrome);
    for(let j=0;j<10;j++) {
      const along=8-((j*5.8+3+55-now*10.4)%58);
      box([sign*5.36,-1.53,along],[.12,.35,.13],ink);
      box([sign*3.45,ground,along],[.1,.005,3.8],lit);
    }
    for(let j=0;j<18;j++) {
      const x=sign*(3+j*3.38), h=1.65+3.99*rng(),w=2+1.82*rng();
      box([x,h/2-1.55,-29-rng()*3],[w,h,2],ink);
      if(!low)for(let l=0;l<2;l++)
        box([x,-1.03+h*.50*l,-27.91],[w*.73,.055,.04],rng()>.44?pale:trim);
    }
    // Passing palms with long, split, bowed blades.
    for(let j=0;j<(low?2:3);j++){
      const along=4-((j*11.4+45-now*7.9+sign*2.6)%45.6), h=4.5+1.3*sin(j*13.8+sign);
      group([sign*6.28,ground,along],[0,sign*1.16+j,-sign*.095],1,()=>{
        tube([[0,0,0],[-.12,h*.58,0],[0,h,0]],[.16,.11,.086],ink,6);
        for(let n=0;n<8;n++){
          const a=n*2.38, dx=cos(a),dz=sin(a),rise=1.08+sin(n*2)*.61;
          mesh(6,2,(v,q)=>{
            const w=(q-.5)*.62*sin(v*PI);
            return [dx*2.03*v+dz*w,h+v*(rise*2.3-2.66*v)-abs(w)*.51,dz*2.03*v-dx*w];
          },ink);
        }
      });
    }
  }
  ball([0,ground-.022,-3],[3.32,.069,4.27],black,0,18);
  if(hot)for(let i=0;i<7;i++)
    ball([(rng()-.5)*5.84,ground,-rng()*2],[.39+rng()*.91,.035*thaw,.87*thaw],i%3?paint:chrome,0,12);

  const heave=.037*sin(21*now)+.012*sin(40*now)-sink;
  group([sway,heave,0],[0,.03*sin(now*2),-.013*sin(8*now)],1,()=>{
    const oval=(t,p=.46)=>Math.sign(t)*pow(abs(t),p);
    function contour(a,r=1) {
      return [2.57*oval(cos(a))*r,-.515+.755*oval(sin(a))*r,.25+.225*(1-r*r)];
    }
    function hull(v,ang) {
      const x=oval(cos(ang)),y=oval(sin(ang)),f=step(v*16),end=step((v-.88)/.12);
      const hip=sin(PI*v), bow=.14*cos(v*T*1.53-1.21);
      return [x*(2.57+.12*f+hip*(bow-.18)-.44*end),
              -.515+y*(.755+f*.092+.12*abs(x)*hip)-end*.19-.14*thaw*hip,
              .25-v*7.63];
    }
    mesh(low?22:29,low?24:36,(v,q)=>hull(v,T*q),paint);
    mesh(low?32:48,5,(u,v)=>contour(T*u,.001+.999*v),paint);
    // Twin coachlines over the deck. A very dark well holds the seats.
    for(const sign of sides) {
      for(const a of [1.32,1.235]){
        const theta=sign===1?a:PI-a;
        mesh(22,2,(v,w)=>{const p=hull(v,theta+(w-.5)*.033);p[1]+=.011;return p},pearl);
      }
      tube(points(21,v=>{const p=hull(v,sign===1 ? .061:PI-.061);p[0]+=.009*sign;return p}),.031,chrome,6);
      tube(points(17,v=>{const p=hull(v,sign===1 ? .61:PI-.61);p[1]+=.02;return p}),.053,pearl,6);
      box([sign*2.60,-.04,-3.18],[.12,.10,.55],chrome,.048);
      ball([sign*2.12,.29,-.29],[.415,.12,.799],paint,[.10,0,0],14);
    }
    box([0,.336,-3.10],[4.32,.26,3.32],chrome,.12);
    box([0,.375,-3.10],[4.19,.25,3.19],trim,.12);
    box([0,.415,-3.1],[3.99,.186,3.05],black,.084);
    // The rear fascia bows with the body. Several independent chrome lips.
    const inset=(a,r)=>[2.447*oval(cos(a),.58)*r,-.49+.533*oval(sin(a),.58)*r,.515-.13*r*r];
    mesh(48,5,(u,v)=>inset(u*T,.0001+v*.9999),trim);
    tube(points(48,v=>inset(T*v,1)),.039,chrome,7);
    function bumper(x) {return [x*2.614,-1.122+.045*x*x-.21*thaw*(.8+.2*sin(17*x)),.526-.378*pow(abs(x),4)]}
    tube(points(33,v=>bumper(2*v-1)),.116,chrome,10);
    tube(points(33,v=>{const p=bumper(2*v-1);p[2]+=.113;return p}),.015,black,5);
    tube(points(30,v=>[(2*v-1)*2.36,.137+.094*sin(v*PI),.314-.087*pow(2*v-1,4)]),.034,gold,6);
    if(!open)s.type([0,-.483,.606],3.29,.854,{font:"any100",ink:"#ffffff",edge:"#190c27",mat:"chrome"},0,.133);
    else for(let j=-2;j<3;j++)
      box([0,-.5+j*.133,.535],[2.93-.21*abs(j),.046,.043],j===0?pearl:chrome,.016);
    for(const side of sides){
      const x=side*1.968,y=-.47;
      const lens=M(wintry?"#bfdefa":"#d50c26","lacquer");
      const glow=M(wintry?"#ceffff":k>.57?"#fff4bf":"#ff4725","light");
      group([x,y,.405],[0,side*.149,0],1,()=>{
        cyl([0,0,.057],.411,.15,chrome,[PI/2,0,0],32);
        cyl([0,0,.149],.365,.04,black,[PI/2,0,0],32);
        ball([0,0,.176],[.329,.329,.127],lens,0,18);
        ring([0,0,.233],.275,.038,glow,0,24);
        ring([0,0,.287],.154,.017,lit,0,20);
        ball([0,0,.294],[.054,.054,.023],glow,0,10);
        if(!low)for(let n=0;n<16;n++)box([.221*sin(n*T/16),.221*cos(n*T/16),.269],[.017,.086,.02],lens,0,[0,0,-n*T/16]);
      });
      cyl([1.54*side,-1.315,.17],.132,.44,chrome,[PI/2,0,0],16);
      cyl([1.54*side,-1.315,.397],.103,.035,black,[PI/2,0,0],16);
      group([side*1.015,.468,-2.20],[-.22,side*.074,side*.041],[1,.914-.115*thaw,1],()=>{
        // Curved backs with hollows in the leather, piping and vertical flutes.
        const leather=M(wintry?"#edfcff":open?"#f7f0ce":"#ffcc99","fabric");
        const rib=(u,v)=>{
          const a=2*u-1,lobe=a*a,slump=exp(-6.3*lobe-16*(v-.58)**2);
          return [.737*a*(1-.18*v),1.032*v-.095*lobe-.038,.234+.077*lobe-.18*slump+.015*cos(u*T*10)];
        };
        box([0,.433,-.176],[1.499,1.03,.347],trim,.18);
        mesh(low?26:40,12,rib,leather);
        for(let i=0;i<=10;i+=low?2:1)tube(points(7,v=>rib(i/10,v)),i===0||i===10 ? .036:.008,seam,4);
        for(const m of sides){
          cyl([.288*m,1,0],.042,.305,chrome,0,8);
          ball([.7*m,.466,.131],[.129,.56,.165],pearl,[0,0,.14*m],14);
        }
        box([0,1.30,0],[1.23,.62,.544],leather,.21);
        const outer=(a,r)=>[.564*oval(cos(a),.7)*r,1.313+.266*oval(sin(a),.7)*r,.258];
        tube(points(26,p=>outer(T*p,1)),.018,seam,5);
        tube(points(21,p=>outer(T*p,.83)),.007,pearl,4);
        ball([0,1.311,.272],[.112,.074,.022],gold,0,10);
      });
    }

    if(hot) {
      // The exhaust-side chrome pulls into little rivulets and spreads on the road.
      for(let j=0;j<11;j++) {
        const a=(j-5)*.177;
        const p=bumper(a), A=.13*thaw*(.35+.47*(1+sin(j*26.53+now*4)));
        const tip=[p[0]-.03*sin(j*8),p[1]-.103-A,p[2]+.021];
        tube([p,[p[0],p[1]-.093,p[2]],tip],[.047,.031,.023],chrome,6);
        ball(tip,[.042,.059,.042],chrome,0,8);
      }
    }
    const wheelY=-.843;
    for(const dir of sides) {
      // Only the near pair of tyres can come above the beltline in these shots.
      for(const depth of [-1.23,-5.93]){
        if(low&&eye[0]*dir<0)continue;
        const center=[dir*(depth<-4?2.395:2.552),wheelY-thaw*.11,depth];
        group(center,[0,dir*PI/2,0],[1,.99-.18*thaw,1],()=>{
          cyl([0,0,0],.754,.42,tyre,[PI/2,0,0],low?16:26);
          if(eye[0]*dir<.56)return;
          ring([0,0,.209],.618,.116,tyre,0,low?18:32);
          cyl([0,0,.236],.504,.08,black,[PI/2,0,0],24);
          ring([0,0,.284],.457,.052,chrome,0,low?18:32);
          if(!low)ring([0,0,.316],.543,.018,pearl,0,28);
          group([0,0,.246],[0,0,dir*now*10.4/.743],1,()=>{
            for(let j=0;j<(low?6:9);j++) {
              const a=T*j/(low?6:9);
              box([.25*sin(a),.25*cos(a),.048],[.072,.369,.05],chrome,0,[0,0,.28-a]);
            }
            ball([0,0,.065],[.136,.136,.092],gold,0,10);
          });
        });
        if(eye[0]*dir>=.56)tube(points(19,v=>{
          const a=PI*v;
          return [center[0]+dir*.204,wheelY+.817*sin(a),depth+.82*cos(a)];
        }),.047,chrome,6);
      }
    }
    const pane=(u,v)=>{
      const x=u*2-1;
      return [(2.153-.337*v)*x,.421+1.517*v-.083*x*x,-4.961+.72*v+.309*x*x];
    };
    mesh(16,6,pane,glass);
    tube(points(22,u=>pane(u,1)),.067,chrome,8);
    tube(points(22,u=>pane(u,0)),.068,trim,7);
    for(const side of sides){
      const A=pane((side+1)*.5,0),B=pane((side+1)*.5,1);
      tube([A,B],.076,chrome,8);
      tube([A,[2.52*side,.661,-4.139]],.038,chrome,6);
      ball([side*2.53,.724,-4.105],[.392,.166,.201],paint,0,low?10:16);
      ball([side*2.53,.722,-4.01],[.311,.116,.112],chrome,0,12);
    }
    if(wintry){
      // A broken rose propagates through the windscreen, not the lettering.
      for(let j=0;j<12;j++){
        const a=j*T/12, len=.14+rng()*.211;
        tube(points(6,q=>{
          const p=pane(.64+q*len*cos(a)+.025*q*sin(23*q),.592+q*len*sin(a));
          p[2]+=.047;
          return p;
        }),.017,snow,4);
      }
      for(let j=0;j<13;j++){
        const x=(j/12-.5)*4.57;
        ball([x,.32+.08*sin(j*4),-.49],[.456,.09+.125*rng(),.79],snow,0,low?8:12);
        const H=.1+.11*rng();
        tube([[x,.25,.261],[x+.017,.245-H,.323]],[.071,.003],snow,6);
      }
    }
    // A hardtop with two flying buttresses. Pull it out of its sockets on the
    // cut to noon and let it twist away above the two missing passengers.
    const lift=open?eject*6.8:0, whip=.16*k*eject;
    if(lift<6.78)group([-lift*.33,2.184+lift,-2.814+lift*.19],
                        [.043+head*.555,.14*head,head*.7+whip],1,()=>{
      const canopy=(u,v)=>{
        const x=u*2-1,roll=pow(abs(x),4);
        return [x*(2.008+.102*v),.149-.277*roll-.105*(v*2-1)**2,(2*v-1)*1.768-.318*roll*(2*v-1)];
      };
      mesh(26,12,canopy,wintry?snow:paint);
      tube(points(31,v=>canopy(v,1)),.054,chrome,8);
      tube(points(31,v=>canopy(v,0)),.05,chrome,8);
      for(const dir of sides) {
        const col=(dir+1)*.5;
        tube(points(10,v=>canopy(col,v)),.055,pearl,6);
        mesh(2,7,(u,v)=>[dir*(2.081+.22*v),-.172-v*1.78,1.449+.133*v-u*(.294+.387*v)],paint);
        tube([[dir*2.10,-.151,1.454],[dir*2.32,-1.96,1.591]],.047,chrome,6);
        tube([[dir*1.84,-.14,-1.355],[dir*2.183,-1.76,-1.93]],.068,chrome,6);
      }
      if(wintry)for(let j=0;j<21;j++){
        const p=canopy((j+1)/22,1),len=.16+.292*(.5+.5*sin(j*17.53));
        tube([p,[p[0],p[1]-len,p[2]]],[.077,.003],snow,6);
      }
    });
    if(open) {
      const wind=step((u-.17)/.67);
      const H=1.05+.19*wind,W=tall?4.06:5.31;
      const label=(u,v)=>{
        const x=(u-.5)*W;
        return [x-.124*wind+.079*eject*sin(now*5+u*7),
                1.299+1.44*head+wind*.375+H*(v-.5)+.118*wind*sin(5.62*u-now*5)+.07*k,
                -.05-.13*x*x-.48*wind+.166*sin(now*4+u*6)];
      };
      s.typeMesh(22,4,label,{font:"any150",ink:"#fff8ce",edge:"#071747",mat:"stitch"},W,H);
      // The trailing ties mimic the lift of the letters.
      if(head>.08)for(let j=0;j<5;j++) {
        const dir=j%2===0?-1:1;
        mesh(12,1,(v,q)=>[dir*(2.41+j*.3+.376*sin(6*v+now*4)),
            1.14+v*head*(2.6+.77*j),-2.21-1.6*v+j*.58+.12*q+.62*sin(v*4+now*3.1)],j%2?chrome:paint);
      }
    }
  });
}

// Behind the shoot • 12 sets. Height, focal axis and timing are in world units.
function firstVerse(s,z){
  const {box,ball,cyl,mesh,tube,ring,mat,group,bg,cam,type,typeMesh}=s;
  const {t,u,key,k,tall,aspect,age,low}=z;
  const {PI,cos,sin,abs,pow,sqrt,min,max,floor,exp}=Math, tau=2*PI;
  const ease=f=>{f=min(1,max(0,f));return f*f*(3-2*f)};
  const mix=(a,b,f)=>a+(b-a)*f;
  const points=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));
  const beam=(a,b,r,m,n=8)=>tube([a,b],r,m,n);
  const gold=mat('#f3b448','gold'), champagne=mat('#ffd680','gold'),ink=mat('#160e24','lacquer');
  const pearl=mat('#fff9ec','lacquer'),lit=mat('#fff5cc','light'),silver=mat('#dee9fd','chrome');
  const sides=[-1,1], R=s.rand(891);
  const narrow=tall?min(1,aspect/.56):min(1,aspect/1.53);
  const lens=(a,b)=>{const f=tall?b:a;return f+max(0,(1-narrow)*f*(tall ? .96:.92))};
  const dark=mat('#130b19','matte'),red=mat('#cb1426','lacquer');
  const cz=(p,r,h,m,n=36)=>cyl(p,r,h,m,[PI*.5,0,0],n);
  const bevelRing=(p,r,m,h=.045)=>ring(p,r,h,m,0,low?36:64);
  const arch=(x,y,j,r,z0,w,m)=>{
    const line=points(32,a=>[x-r*cos(a*PI),j+r*sin(a*PI),z0]);
    tube([[x-r,y,z0],...line,[x+r,y,z0]],w,m);
  };
  const makeDrop=(p,scale,m)=>{
    group(p,0,scale,()=>{
      ball([0,0,0],[.09,.124,.09],m,0,12);
      tube([[0,.01,0],[0,.14,0],[0,.245,0]],[.09,.04,.004],m);
      ball([-.036,.054,.072],.017,lit,0,8);
    });
  };
  const label=(font,ink,edge,mat='print')=>({font,ink,edge,mat});
  const walkPts=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  if(key==='runway'){
    // A mirror catwalk with a pair of receding light rigs and their reflections.
    bg('#2c0324','#c3314d');
    const q=ease(u),Z=8-4*q;
    cam([-.94+1.6*q,1.04-.37*q,Z],[0,1.28,-2.8-4*q],lens(32,44),-.058+.084*q);
    const ruby=mat('#be0b3d','lacquer'), fig=mat('#420422','lacquer'),rose=mat('#fb7299','light');
    box([0,-2.62,-9],[25,1.3,44],fig);
    box([0,-.055,-8],[6.9,.1,37],mat('#4b0218','glass',.38));
    for(let i=0;i<5;i++){
      const r=4+i*.52;
      arch(0,.1,2.1,r,-13-.82*i,.17,ruby);
      arch(0,.1,2.1,r-.13,-12.81-.82*i,.037,i%2?rose:lit);
    }
    for(const a of sides){
      for(let j=0;j<3;j++)box([a*(3.25+j*.14),.006,-10],[.054,.031,39],j===1?lit:gold);
      for(let i=0;i<14;i++){
        const d=5-i*1.67;
        box([a*4.85,3.8,d],[1.5,8,1.53],fig,.12,[0,a*.26,0]);
        box([a*4.01,2.9,d+.38],[.13,5.8,.13],i%4?rose:lit);
        for(let j=0;j<3;j++){
          box([a*(3.55+j*.44),.17+j*.18,d],[.38,.36+j*.36,1.6],ink,.032);
          ball([a*(3.47+j*.44),.35+j*.36,d+.16],.087,(i+j)%3===1?rose:lit,0,8);
        }
        box([a*2.52,-.003,d],[.064,.008,1.37],mat('#cc4c68','light'));
      }
    }
    for(let i=0;i<15;i++)box([0,.001,4-i*1.56],[6.42,.012,.014],gold);
    const stride=u*4.9+1.2;
    for(const d of sides){
      const f=stride+(d>0?PI:0),swing=max(0,sin(f)),zz=-5.77+5.33*u-1.08*cos(f);
      const step=(reflection)=>group([d*(1.07+.57*ease((u-.52)/.36)),(reflection?-1:1)*(.055+.52*swing),zz],[0,-d*.13,0],[1,reflection?-1:1,1],()=>{
        group([0,0,0],[.32*swing,0,.05*d],1,()=>{
          // High-gloss pointed pump, arched sole and needle heel.
          const shoe=reflection?fig:ruby;
          const profile=(a,b)=>{
            const h=ease((a-.34)/.48),w=(.066+.42*max(0,sin(PI*pow(max(0,a),.67)))**.61)*(1-.18*h),th=tau*b;
            return [w*cos(th),.21+h*1.02+(.137+.19*h)*sin(th),1.31-2.27*a];
          };
          mesh(34,20,profile,shoe);
          for(const j of [.05,.46])tube(points(30,a=>profile(a,j)),.031,gold);
          beam([0,.017,-.68],[0,1.14,-.64],[.055,.15],shoe,14);
          cyl([0,.067,-.68],.064,.119,gold);
          ball([0,1.41,-.49],[.36,.18,.39],ink,0,16);
          for(let j=0;j<2;j++)ring([0,1.53+j*.16,-.45],.4,.056,j?gold:ruby,[PI/2,0,0]);
        });
      });
      step(false);step(true);
    }
    mesh(94,8,(a,b)=>{
      const th=tau*a,frill=sin(th*14+u*5);
      const r=2.11-.58*b+.13*frill;
      return [cos(th)*r,2.26+b*4+.24*frill+.39*cos(th+u*6),-5.82+5.31*u+sin(th)*r*.77];
    },mat('#4d001f','velvet'));
    const travel=1-.66*ease((u-.45)/.55),height=mix(1.09,.736+.18*abs(sin(stride)),travel);
    type([(.62*q)*(.99-travel),height,Z-((tall?7.46:6.62)+.67*k)*travel],(tall?2.5:5.49*narrow)*travel,(tall?1.69:1.41)*travel,
      label('sixcaps','#fff7d4','#650c24','chrome'),[-.058,.09*cos(stride),.036*sin(stride)],.51);
    return;
  }
  if(key==='slip'){
    bg('#2b0d65','#e6bdf8');
    const q=ease(u),fall=3.3*u*u+.6*q,crack=ease((u-.73)/.26);
    cam([-2.34+4.01*q,2.4-1.11*fall,9.42],[0,.03-fall,0],lens(33,46),-.23+.48*q);
    const colors=['#8646db','#fea5ec','#7dfaff','#c0b5ff','#bde5ff','#5249b9','#fcf8ff','#872ab5'];
    for(let i=0;i<34;i++){
      const radius=.046+.082*R(),x=(R()-.5)*17,y=(R()-.5)*15;
      ball([x,y-u*.74,-2-4*R()],[radius,radius*1.25,radius],i%4?mat(colors[i%8],'chrome'):lit,0,9);
    }
    for(const d of sides){
      const glove=mat('#f7e4f2','fabric');
      group([d*(2.85+.9*q),1.75+.48*q,-.3],[.08,.32*d,d*(.16+.42*q)],[d,1,1],()=>{
        ball([.48,.97,.14],[.84,1.22,.49],glove,[0,0,-.64]);
        beam([.78,1.37,0],[3.32,3.98,-.38],[.63,.88],glove,18);
        for(let i=0;i<3;i++)ring([1.13+.14*i,1.72+.14*i,0],.67,.074,i===1?silver:gold,[1.57,-.785,0]);
        for(let j=0;j<4;j++){
          const a=[.56-.197*j,1.23-.13*j,.34-.16*j],b=[-.38-.19*j,.4+.16*j,.38-.14*j];
          const c=[-.96-.26*j,-.74+.45*j+q*.5,.31-.07*j],end=[c[0]-.36,c[1]+.077,.29-.035*j];
          tube([a,b,c,end],[.21,.2,.17,.138],glove,14);
          ball(end,.14,glove,0,12);
          if(j===1)ball(b,[.2,.23,.27],gold);
        }
        tube([[.59,.48,.21],[.23,-.12,.66],[-.41,-.52,.88],[-.77,-.88,.8]],[.33,.31,.23,.17],glove,18);
        ball([-.77,-.88,.8],.172,glove);
      });
    }
    group([0,.16-fall,0],[.17+q*.37,u*1.8,.4-.93*q],1,()=>{
      const pv=(j,r,y)=>[cos(j*tau/10)*r,y,sin(j*tau/10)*r];
      const facet=(a,b,c,color)=>mesh(1,1,(i,j)=>a.map((v,k)=>mix(mix(v,b[k],i),c[k],j)),mat(colors[(color+8)%8],'ice'));
      for(let j=0;j<10;j++){
        const a=pv(j,1.77,.32),b=pv(j+1,1.77,.32),c=pv(j-.5,.94,1.12),d=pv(j+.5,.94,1.12),e=pv(j+.5,1.24,-.48);
        const delta=[(a[0]+b[0])*.58*crack,(R()-.42)*3.1*crack,(a[2]+b[2])*.63*crack];
        group(delta,[crack*(R()-.5),crack*(R()-.5),crack*.27],1,()=>{
          facet(a,b,d,j);facet(a,c,d,4-j);facet(c,d,[0,1.15,0],10-j);
          facet(a,b,e,1+j);facet(a,e,[0,-1.98,0],2+j);facet(b,e,[0,-1.98,0],5-j);
          facet(a,pv(j-.5,1.24,-.48),e,4-j);
          beam(a,b,.012,lit);beam(a,d,.009,pearl);beam(e,b,.01,silver);
        });
      }
      for(let i=0;i<19&&crack>0;i++){
        const x=R()*2-1;
        box([x*(1+4*crack),3*crack*(R()-.5),2*crack*(R()-.45)],[.085,.095+.32*R(),.084],silver,0,[i*.74,crack*3,i*1.17]);
      }
    });
    type([0,.03-fall+.21*crack,2.2],tall?2.1:5.56*narrow,1.24+.32*crack,
      label('bodoni','#320b57','#f9f2ff'),[.01,.36*q-.19,-.21+.53*q+.15*crack],-.15+.26*crack);
    return;
  }
  if(key==='frame'){
    // A pleated lenticular print, with emissive windows and two wardrobes.
    bg('#090a26','#3645af');
    const tilt=.69*cos(PI*u),rev=ease((u-.28)/.43),W=tall?5.25:9.33;
    cam([sin(tilt)*9.56,1.01-1.93*u,cos(tilt)*9.56],[0,0,0],lens(32,49),.19*sin(u*tau+.3));
    const bright=mat('#e2e8ff','light'),hot=mat('#ff3d8d','light');
    for(let i=0;i<30;i++){
      const x=-13+i*.9,h=2+R()*7,q=-4.5-2*R();
      box([x,h/2-4.9,q],[.95,h,1],mat(i%2?'#151347':'#272357','matte'));
      for(let j=0;j<h-.25;j+=.5)for(let l=0;l<3;l++)if(R()>.39)
        box([x+(l-1)*.23,j-4.68,q+.52],[.115,.2,.018],R()<rev?hot:bright);
    }
    const a=mat('#3b237a','lacquer'),b=mat('#10378f','lacquer'),N=low?42:68;
    group([0,.14,0],[0,-tilt*.21,.055*cos(PI*u)],1,()=>{
      box([0,0,-.28],[W+.24,5.04,.26],silver,.07);
      for(let i=0;i<N;i++){
        const x=-W/2+i*W/N,w=W/N,h=.084+.029*cos(i*.56+u*5);
        for(let j=0;j<2;j++)mesh(1,1,(c,d)=>[x+w*(j+c)/2,(d-.5)*4.88,-.11+h*(j?1-c:c)],j===0?a:b);
      }
      for(let i=0;i<17;i++){
        const x=(i/16-.5)*W*.93,h=.32+R()*2.9;
        box([x,-2.36+h/2,.055],[W/18,h,.105],i%2?dark:ink);
        for(let j=0;j<h/.18-1;j++)if(R()>.28)box([x,-2.3+j*.18,.12],[W/22,.04,.021],R()<rev?hot:bright);
      }
      const x=(.5-u)*W*.38;
      group([x,.07,.45],[0,.45-1.22*u,-.09+.24*rev],1,()=>{
        beam([0,1.93,.01],[0,2.62,.01],.026,gold);
        tube([[-1.28,1.53,0],[0,1.91,0],[1.28,1.53,0],[-1.28,1.53,0]],.045,gold);
        const cut=(j,l)=>{
          const w=.43+.7*l*l+.27*cos(6*l)+.88*rev*(1-l)**3;
          return [w*cos(tau*j),-1.08+2.67*l+.082*cos(tau*j*8+5*u),.47*w*sin(tau*j)];
        };
        mesh(52,30,cut,rev>.5?mat('#f73975','velvet'):mat('#45b9eb','lacquer'));
        for(let i=0;i<3;i++)tube(points(40,j=>cut(j,.055*i)),.022,i===1?gold:bright);
        for(const d of sides)beam([d*.77,1.43,0],[d*(1.54-.27*rev),.42+.3*rev,.18],[.37,.19],ink,14);
      });
      const sw=tall?3.29:6.62*narrow;
      type([.46*sin(tau*u)*narrow,-.462+.26*cos(tau*u),1.49],sw,1.43,
        label('any150','#fbf3ff','#1e0841','flash'),[0,tilt*.26,.08],.4);
      for(const d of sides){
        box([d*W*.505,0,.25],[.13,5.04,.14],d===1?hot:silver);
        box([0,d*2.44,.24],[W,.065,.09],d===1?silver:hot);
      }
    });
    return;
  }
  if(key==='dress'){
    bg('#01292a','#3ab88f');
    const breath=.5+.5*cos(t*1.35+.3),turn=-.43+.75*u;
    cam([sin(turn)*10,1.56-2.5*u,cos(turn)*10],[0,-.1,0],lens(33,45),-.15+.25*u);
    const brass=mat('#d58b39','gold'),silk=mat('#fbdeae','fabric');
    box([0,-3.36,-1],[24,.52,16],mat('#104644','lacquer'));
    for(let i=0;i<32;i++){
      const a=i/31*PI,r=6.9;
      box([r*cos(a),1,-r*sin(a)],[.622,10,.5],mat(i%2?'#135d59':'#156d63','velvet'),.16,[0,a-1.57,0]);
      beam([r*cos(a),5,-r*sin(a)+.21],[r*cos(a),-3,-r*sin(a)+.21],.036,brass);
    }
    cyl([0,-2.98,0],1.05,.14,brass);
    cyl([0,-2.84,0],.73,.14,ink);
    cyl([0,-.29,0],.066,5.63,brass);
    ball([0,2.52,0],.129,brass);
    tube([[-1.42,1.8,0],[-.63,2.04,0],[0,2.22,0],[.63,2.04,0],[1.42,1.8,0],[-1.42,1.8,0]],.035,brass);
    const drape=(a,b,delta=0)=>{
      const th=(a-.5)*tau;
      const frill=.092*cos(16*th+4*b+.19*sin(3*t))+.042*sin(9*th+4*b+t);
      const w=.76+1.5*pow(max(0,1-b),2.15)+.43*ease((b-.68)/.25)+frill*(1-.76*b)+breath*.117;
      return [(w+delta)*sin(th)+.14*sin(2*t+b*3)*(1-b),
        -2.62+4.16*b+.14*cos(th*8+t*2)*(1-b)**3-.39*max(0,cos(th))**8*b**5,
        (.63*w+delta)*cos(th)];
    };
    for(let i=0;i<14;i++)tube(points(24,b=>drape(i/14,b,-.06)),.013,brass);
    for(let i=0;i<5;i++)tube(points(80,a=>drape(a,i/4,-.038)),.021,brass);
    const gauze=mat('#fff4d1','fabric',.49);
    mesh(low?64:98,26,(a,b)=>drape(a,b),gauze);
    mesh(98,12,(a,b)=>drape(a,.19+.42*b,.012),silk);
    for(let b of [0,.025,.19,.207,.582,.61,.983,1])tube(points(72,a=>drape(a,b,.025)),.018,brass);
    for(const d of sides){
      const o=drape(.5+d*.115,1,.028);
      tube([o,[d*.88,1.987,.11],[d*.875,1.987,-.19],drape(d>0 ? .89:.11,1)],.057,silk);
    }
    for(let j=0;j<68;j++)ball(drape(j/68,.968,.032),.037,pearl,0,8);
    // Gold embroidery lives on the breathing cloth.
    typeMesh(42,14,(a,b)=>drape(.5+(a-.5)*.303,.225+.339*b,.058),
      label('pinyon','#60291a','#ffe2a0','stitch'),2.57,1.39);
    return;
  }
  if(key==='corset'){
    bg('#4e061d','#07030a');
    const pull=.29*k+.74*ease(u),pulse=1+.13*k+.045*sin(t*12);
    cam([-1.54+3.04*u,1.63-3*u,8.7-u*.75],[0,0,.2],lens(39,51),.31-.53*u);
    const leather=mat('#410a27','lacquer'),darkRed=mat('#7a0926','velvet'),cord=mat('#f2b5b2','fabric');
    const gap=f=>1.83-.68*pull+.54*f*f+.037*sin(f*3+3*t);
    const panel=(a,b,d)=>[d*(gap(2*b-1)+a*4.77),7.5*(b-.5),.67+.116*cos(a*9*PI)-a*a*1.85-.24*cos(b*tau)];
    // Faceted red satin heart behind the closing laces.
    group([0,.04,-1.03],[.09,.27*sin(PI*u),-.13],pulse,()=>{
      const heart=(j,l)=>{
        const a=tau*j;
        return [1.73*sin(a)**3*sin(PI*l),(.92*cos(a)-.41*cos(2*a)-.21*cos(3*a)-.11*cos(4*a))*sin(PI*l),.92*cos(PI*l)];
      };
      mesh(54,24,heart,red);
      tube(points(56,j=>heart(j,.5)),.023,champagne);
    });
    for(const d of sides){
      mesh(76,24,(a,b)=>panel(a,b,d),leather);
      mesh(16,26,(a,b)=>walkPts(panel(.141*a,b,d),[0,0,.02]),darkRed);
      for(let j=0;j<9;j++)tube(points(24,b=>walkPts(panel(.11*j,b,d),[0,0,.026])),j<2 ? .031:.039,j<2?gold:ink);
      for(let j=0;j<9;j++){
        const point=(j,d)=>walkPts(panel(.045,(j+1)/10,d),[0,0,.077]);
        const p=point(j,d);
        cz(p,.179,.067,ink,18);
        ring(walkPts(p,[0,0,.051]),.146,.053,champagne,0,20);
        if(j===8)continue;
        // A silk ribbon with an actual over-under weave.
        const b=point(j+1,-d);
        const mid=(a,l)=>[mix(p[0],b[0],a),mix(p[1],b[1],a)+(l-.5)*.125,
          mix(p[2],b[2],a)+.15+sin(a*PI)*(.34-.14*pull+d*.08)];
        mesh(22,2,mid,cord);
        tube(points(17,a=>mid(a,.9)),.013,pearl,5);
      }
    }
    type([0,.016,1.87],(tall?2.83:5.8)-.93*pull,2.02+.18*pull,
      label('anton','#ffedcd','#55051a','stitch'),[0,0,.105*sin(PI*u)],.96-.42*pull);
    return;
  }
  if(key==='compact'){
    bg('#4d3881','#d6cadb');
    cam([2.12-4.1*u,2.23-.91*u,10.6],[0,.14,.56],lens(34,58),-.33+.47*u);
    const pearlGold=mat('#eeb797','gold'),shell=mat('#df91a3','lacquer'),lilac=mat('#c4caee','chrome');
    const r=2.57;
    // Open compact. A second mirrored lid catches the lip of the frame.
    group([0,-2.13,0],[.12,.13-.23*u,-.08],1,()=>{
      group([0,0,2.74],[-PI*.5,0,0],1,()=>{
        cz([0,0,0],r,.41,shell);
        bevelRing([0,0,.19],r-.08,pearlGold,.102);
        cz([0,0,.22],r-.32,.095,mat('#dc8186','matte'));
        bevelRing([0,0,.27],r-.28,gold);
      });
      for(let j=0;j<5;j++)cyl([-.84+.42*j,0,0],.144,.39,j%2?gold:shell,[0,0,1.57]);
      group([0,0,0],[-.48+.38*ease(u),0,0],1,()=>{
        cz([0,r,-.12],r,.29,shell,72);
        for(let i=0;i<4;i++)bevelRing([0,r,.067],r-.058-.09*i,i%2?pearlGold:silver,.054);
        for(let j=0;j<62;j++)ball([2.395*cos(tau*j/62),r+2.395*sin(tau*j/62),.127],.047,j%3?champagne:pearl,0,8);
        cz([0,r,.048],r-.32,.123,lilac,72);
        const o=[-.88,3.54,.18];
        for(let j=0;j<11;j++){
          const a=tau*j/11,dir=[cos(a),sin(a)],bx=o[0],by=o[1]-r,b=bx*dir[0]+by*dir[1];
          const len=-b+sqrt(b*b+2.19**2-bx*bx-by*by);
          const f=points(6,(a,i)=>[bx+dir[0]*a*len+.068*sin(i*7+j)*sin(PI*a),o[1]+dir[1]*a*len,.165]);
          tube(f,.018,j%2?ink:silver,5);
          tube(f.map(p=>walkPts(p,[.019,.021,.006])),.011,lit,5);
          if(j%2)beam(f[2],walkPts(f[3],[.2,R()*.25,.005]),.019,dark,5);
        }
        for(const [x,y,h] of [[-1.47,3.84,2.65],[-.84,4.35,1.6],[.98,4.39,3.46],[1.62,3.79,1.47]]){
          const l=h*(.12+.86*u);
          const line=points(17,a=>[x+.051*cos(3*a+3*x+t),y-l*a,.213]);
          tube(line,points(17,a=>.021+.075*(1-a)**3),ink);
          makeDrop(line.at(-1),.98,ink);
        }
        typeMesh(46,8,(a,b)=>[(a-.5)*4.01,2.51+(b-.5)*1.66+(a<.32 ? .086:a<.72?-.041:.045),.374+.049*cos(a*16)],
          label('instrument','#160327','#fff1ed'),4.01,1.66);
        box([0,5.14,.097],[.55,.18,.26],pearlGold,.081);
      });
    });
    return;
  }
  if(key==='receipt'){
    bg('#e84104','#ffb10c');
    cam([-2.03+4.83*u,1.37-.82*u,8.48],[0,.17,.29],lens(40,61),-.28-.08*sin(u*PI));
    const mandarin=mat('#ec4609','lacquer'),paper=mat('#fff6de','matte'),carbon=mat('#321a16','matte');
    box([0,2.44,-1.45],[7.28,2.14,2.62],mandarin,.36);
    box([0,1.89,-.102],[6.52,.68,.155],ink,.14);
    box([0,2.04,.002],[6.19,.062,.1],gold,.022);
    for(let i=0;i<36;i++)box([-2.85+.163*i,2.67,-.116],[.033,.59,.041],red,.02);
    for(const d of sides){
      box([3.27*d,2.31,.119],[.77,1.73,.42],gold,.08);
      for(let j=0;j<3;j++)cz([3.27*d,1.76+j*.52,.33],.112,.07,j===2?lit:ink);
      for(let j=0;j<9;j++){
        const a=.87*j+3.1*u;
        cyl([d*(4.35+.8*cos(a)),-3.38+j*.84,-1.12-.72*cos(a*3)],.47,.128,gold,[a,a*.22,a*.48],16);
      }
    }
    const feed=1.81+4.8*ease(u)+.079*k,off=feed*1.52;
    const strip=(a,b,h=0)=>{
      const y=1.88-b,fold=ease((b-2.87)/.97);
      return [(a-.5)*4.76+.31*sin(.91*b),y+.092*sin(2*b+9*a)*fold,
        .21+.157*b+.53*sin(1.39*b)*(1+.12*sin(4*t))+.148*a+.085*cos(6*a)*fold+.95*fold+h];
    };
    mesh(16,72,(a,b)=>strip(a,feed*(1-b)),paper);
    const patch=(x,y,w,h,m)=>mesh(4,3,(a,b)=>strip(x+a*w,y+h*(1-b),.027),m);
    const textY=min(feed*.53,2.25),H=1.18+.48*u;
    for(let i=0;i<38;i++){
      const y=(9+i*.253+off)%9;
      const n=.22+.38*R();
      if(y>feed-.14||abs(y-textY)<H*.61+.18)continue;
      patch(.069,y,n,.055,carbon);
      patch(.764,y,.153,.083,carbon);
    }
    for(let j=0;j<2;j++)patch(.058,textY+(j?1:-1)*H*.59,.87,.039,carbon);
    for(let j=0;j<46;j++){
      const x=.074+j*.018,y=feed-.78;
      if(y>textY+.75*H)patch(x,y,.002+.011*R(),.47,carbon);
      mesh(1,1,(a,b)=>strip(j/46+a/46,feed+.085*(1-b)*a),paper);
    }
    typeMesh(42,19,(a,b)=>strip(.103+a*.794,textY+(.5-b)*H,.043),label('jersey','#201218','#ffeacd'),3.79,H);
    return;
  }
  if(key==='ringbox'){
    bg('#101249','#2177a1');
    const open=ease((u+.024)*2.35),spin=.7-1.11*u;
    cam([sin(spin)*8.58,4.44-2.57*u,cos(spin)*8.58],[0,.21,.18],lens(40,62),.135-.21*u);
    const blue=mat('#073266','velvet'),sky=mat('#186bb3','velvet'),cream=mat('#fff1d2','fabric');
    box([0,-1.49,0],[24,.46,24],blue);
    for(let i=-9;i<10;i++)box([i*.88,-1.24,0],[.016,.005,20],sky);
    group([tall?-1.5:-3.11,-1.028,.24],[0,-.34+.076*sin(t*52),.022*sin(t*30)],[1,1,1],()=>{
      const phone=mat('#1decbd','light');
      box([0,0,0],[1.83,.24,3.55],silver,.115);
      box([0,.12,0],[1.76,.11,3.48],ink,.053);
      box([0,.171,0],[1.61,.034,3.24],mat('#122734','light'),.016);
      box([0,.206,-1.31],[.59,.05,.083],dark,.023);
      for(let j=0;j<4;j++)ring([0,.219,.12],.21+.53*((2.2*t+j*.25)%1),.012,phone,[1.57,0,0]);
      for(let j=0;j<2;j++)cyl([j*.9-.45,.22,1.16],.21,.045,j?phone:red);
    });
    group([tall?0:.51,-.14,.36],[0,-.117,0],1,()=>{
      box([0,-.6,0],[3.86,.97,2.95],blue,.275);
      box([0,-.17,0],[3.96,.21,2.94],gold,.075);
      box([0,-.069,0],[3.84,.18,2.84],sky,.082);
      for(const d of sides)box([0,.02,d*.59],[3.68,.37,1.098],blue,.164);
      box([0,-.384,1.493],[.72,.286,.115],champagne,.054);
      cz([0,-.382,1.55],.089,.07,ink);
      // A chess pawn rises on the velvet lift.
      group([0,.14,.23],[0,t,0],[1,.08+.82*open,1],()=>{
        const profile=[[0,.56],[.09,.61],[.22,.58],[.28,.49],[.36,.51],[.44,.38],[.65,.27],[.97,.2],[1.03,.33],[1.11,.34],[1.18,.219]];
        for(let i=1;i<profile.length;i++){
          const [a,r]=profile[i-1],[b,q]=profile[i];
          mesh(28,1,(v,w)=>[mix(r,q,w)*cos(v*tau),mix(a,b,w),mix(r,q,w)*sin(v*tau)],i===2||i===8?gold:pearl);
        }
        ball([0,1.48,0],.436,pearl,0,26);
        ring([0,1.163,0],.267,.034,gold,[PI/2,0,0]);
      });
      // Hinge runs along the rear long side. A live inscription travels from
      // the front clasp up onto the lining once the lid can be read.
      group([0,.196,-1.446],[(PI*.5-.035)*(1-open)-.26*open,0,0],1,()=>{
        box([0,1.462,-.32],[3.99,2.97,.71],blue,.291);
        box([0,1.454,.032],[3.78,2.83,.098],champagne,.049);
        box([0,1.468,.137],[3.61,2.64,.24],cream,.118);
        for(let i=0;i<24;i++)ball([(i%12-5.5)*.274,i<12 ? .39:2.55,.254],.045,gold,0,8);
        if(open>.82)type([0,1.993,.306],3.11,.847,label('bodoni','#09224d','#fff8e2'));
      });
      if(open<=.82)type([0,-.426,1.72],3.3,.57,label('bodoni','#ffe2a6','#141b38','chrome'));
    });
    return;
  }
  if(key==='revolving'){
    bg('#5f2d10','#d7b24d');
    const a=PI*.97*u+.4,camZ=tall?11.03:10.58;
    cam([camZ*sin(a),.77-1.74*u,camZ*cos(a)],[0,.05,0],lens(33,47),.13*cos(t*2.7));
    const brass=mat('#bc8325','gold'),onyx=mat('#141314','lacquer'),pane=mat('#b4e1d9','glass',.165);
    for(let i=0;i<26;i++){
      const b=tau*i/26,r=12.95;
      group([r*sin(b),0,r*cos(b)],[0,b,0],1,()=>{
        box([0,0,.4],[3.23,11,.48],onyx,.128);
        box([0,0,0],[1.93,9,.58],i%3?brass:ink,.13);
        box([0,0,-.34],[.24,10,.08],lit);
      });
    }
    for(const d of sides){
      cyl([0,2.85*d,0],4.7,.58,brass,0,72);
      cyl([0,2.63*d,0],4.38,.232,onyx,0,72);
      for(let i=0;i<4;i++)ring([0,(2.512+.137*i)*d,0],4.41+.12*i,.052,i===1?lit:champagne,[PI/2,0,0],72);
      ring([0,2.51*d,0],2.42,.082,lit,[PI/2,0,0],60);
    }
    cyl([0,0,0],.298,5.13,brass);
    const rotation=a+.11+tau*u;
    for(let i=0;i<4;i++)group([0,0,0],[0,rotation+PI*i/2,0],1,()=>{
      box([1.98,0,0],[3.83,4.83,.106],pane);
      for(const d of sides){
        box([2.12,d*2.28,0],[4.02,.16,.18],gold,.035);
        box([2.12,d*1.91,0],[4.02,.07,.155],brass,.03);
      }
      cyl([4.1,0,0],.133,5.13,brass);
      tube([[3.57,-1.07,0],[3.57,-1.07,.27],[3.57,.82,.27],[3.57,.82,0]],.069,silver);
      for(let j=0;j<8;j++)ball([.56+j*.429,-1.62,0],.048,lit,0,8);
    });
    // The courier band on the cylinder outruns each turning door.
    group([0,0,0],[0,a+(tall ? .237:narrow*.76)*(-.401+.812*u+.092*sin(tau*u)),0],1,()=>{
      const ribbon=(x,y)=>[4.473*sin((x-.5)*2.34),2.13*(y-.5),4.473*cos((x-.5)*2.34)];
      mesh(64,5,ribbon,mat('#063d32','glass',.283));
      for(const d of [0,1])tube(points(64,x=>ribbon(x,d)),.048,champagne);
      type([0,.06,4.513],tall?2.08:5.12*narrow,1.73,label('any150','#fff4d5','#40270d','chrome'),0,tall ? .461:1.135*narrow);
    });
    return;
  }
  if(key==='leap'){
    const f=u*u*(1.71-.71*u),fall=47*f,bluff=ease((u-.08)/.49),yaw=-.33+.94*bluff;
    bg('#0e0e37','#f05a79');
    // Freefall: a high advertising hoarding and a deep, illuminated street.
    const ey=2.06-fall,ez=9.6+3.46*bluff;
    cam([sin(yaw)*ez,ey,cos(yaw)*ez],[0,-fall-3.74*bluff,0],lens(39,55),-.17+.23*u+bluff*.83);
    const cold=mat('#6295f7','light'),cherry=mat('#e80057','light'),darkBlue=mat('#122041','matte');
    const tower=(x,y,q,w,h,d,m,i)=>{
      box([x,y-h*.5,q],[w,h,d],m);
      const n=low?3:6;
      for(let j=0;j<h-1&&j<35;j++){
        const color=j%8===0?cherry:j%4?cold:lit, yy=y-.47-j*1.73;
        if(yy>ey+18||yy<ey-31)continue;
        if(i%3===0){
          box([x,yy,q+d*.5+.024],[w*.88,.29,.037],color);
        }else for(let c=0;c<n;c++)if(sin(53*j+13*c+i*17)<.49)
          box([x+w*((.5+c)/n-.5),yy,q+d*.5+.012],[w*.57/n,.69,.038],color);
      }
    };
    tower(-.5,-4.03,-3.3,11.44,62,4.19,darkBlue,1);
    for(let i=0;i<13;i++){
      const d=(i%2?-1:1),j=floor(i/2);
      tower(d*(6.85+j*.41),5-j*4+R()*11,-5.24-4.1*j,4.77,76,3.98,i%3?ink:darkBlue,i);
    }
    for(const d of sides){
      for(let j=0;j<4;j++)box([d*(5.12-.12*j),-31,-.9],[.051,54,.073],j===2?cherry:cold);
      beam([d*3.25,-2.36,-.37],[d*3.25,-5,-.37],.136,ink);
      for(let i=0;i<3;i++){
        const x=d*(.9+1.23*i);
        box([x,2.38,.29],[.76,.34,.68],ink,.079,[.29,0,0]);
        box([x,2.26,.34],[.62,.24,.66],lit,.02,[.29,0,0]);
      }
    }
    box([0,0,-.58],[9.03,4.55,.37],ink,.084);
    box([0,0,-.37],[8.65,4.11,.085],mat('#ef3c6b','light'));
    for(let i=0;i<64;i++){
      const n=i%32,d=i<32?1:-1;
      ball([(n-15.5)*.274,d*2.15,-.297],.047,(n+floor(13*u))%5===0?pearl:lit,0,7);
    }
    if(f<.5)miniFlacon(s,[-2.85,.04,.27],3.41);
    // The title leaves the billboard before tumbling into the shaft below it.
    const y=-fall-2.67*bluff;
    group([(tall ? .23:1)*(.54+.28*bluff),y,1.31+1.18*bluff],[.12-.55*bluff,yaw*.72,-.16+.63*u],1,()=>{
      type([0,0,.24],tall?3.39:6.42*narrow,2.26,label('anton','#fff8e4','#23102d','flash'),0,.39);
      for(let i=0;i<20;i++){
        const a=tau*i/20;
        box([cos(a)*4.37,sin(a)*2.16,-.37+.8*sin(a*2+u*5)],[.092,.68+R()*.37,.029],i%3?cold:lit,0,[.47,0,.27*sin(a)]);
      }
    });
    box([0,-59.2,-4],[36,.2,36],darkBlue);
    for(let i=0;i<18;i++)box([2.31,-59.06,5-i*1.24],[4,.028,.29],pearl);
    return;
  }
  if(key==='curtain'){
    bg('#3a0020','#b10426');
    const q=ease((u-.32)/.72),z0=-.87;
    cam([-.71+1.4*u,.38+.56*sin(t*2),9.19-2*u],[0,-.05,-.36],lens(35,52),-.09+.175*q);
    const heavy=mat('#a6062c','velvet'),shadow=mat('#530729','velvet');
    for(let i=0;i<7;i++)arch(0,-6,1,1.77+i*.66,-5.72+i*.29,.16,i===1?lit:gold);
    box([0,-2.91,0],[22,.22,14],mat('#4f0a26','lacquer'));
    const fall=(a,b,d)=>[d*((1-q)*(1.57+2.86*sin(PI*b))-.115+a*(5.32+3.64*q)+.07*sin(8*t+a)-.05),
      -3.2+7.82*b,.82+.32*sin(17*PI*a+1.27*b+sin(2.4*t))+.22*cos(a*8+t)+.39*q];
    for(const d of sides){
      mesh(low?80:120,20,(a,b)=>fall(a,b,d),heavy);
      for(const x of [.004,.013,.024])tube(points(30,b=>walkPts(fall(x,b,d),[0,0,.056])),x<.01 ? .052:.021,champagne);
      for(let j=0;j<4;j++)tube(points(82,a=>walkPts(fall(a,.041+j*.017,d),[0,0,.04])),.021,j%2?shadow:gold);
      const tie=walkPts(fall(.092,.36,d),[0,0,.76]);
      const tail=[tie[0]-.43*d+.21*sin(5*t),tie[1]-1.12,tie[2]];
      tube([walkPts(tie,[d*1.3,-.24,-.54]),walkPts(tie,[d*.18,-.21,.134]),tie,tail],.057,gold);
      ball(tail,.151,gold);
      for(let i=0;i<12;i++){
        const a=i/12*tau;
        beam(tail,walkPts(tail,[.17*cos(a)+.11*sin(t*8),-.54,.17*sin(a)]),.034,gold);
      }
    }
    for(let i=0;i<3;i++)group([0,3.89+i*.65,1.33+i*.27],0,1,()=>{
      const bonnet=(a,b)=>[(a-.5)*13,-1.23*sin(a*PI)-.45+.123*cos(a*PI*32)+b*2.03,.22*sin(a*PI*34+t*.58)];
      mesh(100,5,bonnet,i===1?shadow:heavy);
      tube(points(90,a=>walkPts(bonnet(a,0),[0,0,.07])),.062,gold);
    });
    type([0,.09-.42*q,z0],tall?3.61:6.4*narrow,2.25,label('instrument','#ffd78d','#33021b','chrome'),[.016,0,.042*sin(t)],.46);
    return;
  }
  if(key==='cubicle'){
    // A public convenience elevated to an organ loft. No figures in the nave.
    const open=ease((u-.008)/.273),enter=ease((u-.073)/.85),chill=ease((u-.822)/.178);
    const blue=mat('#153781','lacquer'),tile=mat('#85c6bc','lacquer'),stone=mat('#485a65','matte');
    const china=mat('#eef1db','lacquer'),enamel=mat('#446c68','lacquer');
    const light=mat(chill>.55?'#c2edff':'#ffe19f','light'),awake=ease((u-.086)/.24);
    bg('#131c45','#432858');
    cam([.136*sin(t*.97)*(1-open)+.36*(1-enter),.37-1.11*enter,10.53-2.85*enter],
      [0,-.17-.26*(1-open),.07],lens(33,54),-.026*(1-open));
    box([0,-2.62,-.13],[23,.52,22],ink);
    box([0,2.4,-5.37],[22,13,.44],blue);
    for(let i=-13;i<=13;i++)for(let j=0;j<13;j++){
      const n=(j+i+32)%4;
      box([i*.74,-2.312,j*.82-4.9],[.712,.082,.782],n%2===0?ink:tile);
    }
    const palette=['#45185b','#9c2841','#c29864','#5d93cc','#183564','#463b96','#19959e','#ce6364'].map(v=>mat(v,'lacquer'));
    const M=low?9:15;
    for(let i=-M;i<=M;i++)for(let j=0;j<14;j++){
      const w=17/M*.5;
      box([i*w,-2+j*.64,-5.063],[w*.67,.418,.111],palette[(floor(8*R())+j)%8],0,[0,0,.785]);
    }
    // A warm rose window halos the little bottle. Leadwork follows every petal.
    const halo=[0,.92,-4.63];
    group(halo,[0,0,.027*sin(t)],1,()=>{
      cz([0,0,-.154],3.29,.21,blue,72);
      for(const r of [3.11,3.21,3.36])bevelRing([0,0,-.01],r,gold);
      for(let j=0;j<28;j++){
        const a=tau*j/28;
        group([0,0,0],[0,0,a],1,()=>{
          const ray=(f,b)=>[(f-.5)*(.196+.31*sin(b*PI)),1.12+b*1.94,.043*sin(PI*b)];
          mesh(3,12,ray,j%4===0?light:palette[(j*3)%8]);
          for(const d of [0,1])tube(points(10,b=>ray(d,b)),.023,champagne,5);
          ball([0,2.81,.046],.067,(j+floor(t*3))%5===0?gold:light,0,8);
        });
      }
      cz([0,0,.057],1.77,.121,light,72);
      for(let j=0;j<3;j++)bevelRing([0,0,.13],1.43+j*.16,j===1?champagne:gold,.024);
    });
    for(const d of sides){
      for(let j=0;j<4;j++){
        const z0=-4.23+j*1.89,w=4.49+j*.76;
        cyl([d*w,1.08,z0],.28,7.17,china,0,16);
        for(let l=0;l<4;l++)cyl([d*w,-2.05+l*.23,z0],.43-l*.043,.17,gold,0,16);
      }
      // Organ pipes lead down into a pair of fluted ceramic hand dryers.
      group([d*3.06,-.83,-1.34],[0,-d*.22,0],1,()=>{
        for(let j=0;j<9;j++){
          const x=(j-4)*.277,h=2.76+1.86*abs((j-4)/4)+.52*(j%2);
          cyl([x,.72+h*.5,-.4],.133,h,j%2?gold:champagne,0,12);
          for(let l=0;l<2;l++)cyl([x,h+.692-l*.206,-.4],.142,.081,j%2?silver:gold,0,12);
          box([x,h+.32,-.261],[.107,.145,.036],ink);
        }
        box([0,.13,-.09],[2.46,2.05,1.27],china,.32);
        box([0,.13,.495],[1.94,1.45,.284],silver,.138);
        box([0,.033,.617],[1.58,.886,.23],ink,.082);
        for(let j=0;j<9;j++)box([-.66+j*.165,.048,.736],[.073,.73,.081],gold,.031);
        box([0,-.871,.32],[1.65,.53,.73],china,.22);
        box([0,-1.07,.364],[1.4,.155,.48],dark,.041);
        cz([0,.683,.662],.089,.051,awake>.3?lit:red,14);
      });
    }
    for(let i=0;i<4;i++)arch(0,-2.5,1.36,4.52+i*.62,-4.1+i*.7,.092,i%2?champagne:gold);
    // Glazed basin and its chrome taps form the reliquary.
    for(let i=0;i<3;i++)box([0,-2.22+i*.19,-.12],[5.16-.48*i,.18,2.7-.41*i],i===1?champagne:china,.06);
    box([0,-1.187,-.211],[3.56,1.27,1.16],enamel,.16);
    for(let j=-9;j<=9;j++)box([j*.179,-1.2,.356],[.032,1.08,.044],gold);
    box([0,-.693,-.095],[3.93,.36,1.57],china,.17);
    box([0,-.47,-.095],[3.82,.103,1.47],gold,.043);
    for(const d of sides){
      const x=d*1.39;
      tube([[x,-.44,-.16],[x,-.056,-.12],[x,.048,.13],[x,-.017,.33],[x,-.153,.338]],.081,silver);
      cyl([x,-.19,-.11],.188,.104,china);
      cz([x,-.19,.079],.057,.042,d<0?blue:red);
      makeDrop([x,-.316+.068*cos(9*t+d),.34],.37,mat('#85eaff','ice'));
    }
    miniFlacon(s,[0,.64,-.086],2.08);
    // Letters in gilt on the altar; the stall hardware travels past the lens.
    type([0,-1.239,.932],tall?2.98:4.71,tall?1.26:1.074,label('fraktur','#ffedb9','#230f2e','print'),[-.038,0,0],.18);
    for(const d of sides){
      const x=d*3.62;
      group([x,-.047,4.12],[0,d*(-1.51)*open,0],1,()=>{
        box([-d*1.804,0,0],[3.58,7.06,.142],enamel,.054);
        box([-d*3.498,0,.095],[.053,6.99,.052],silver);
        box([-d*3.078,-.072,.107],[.634,.76,.116],stone,.049);
        cz([-d*3.107,0,.196],.175,.107,silver);
        cz([-d*3.107,0,.26],.088,.028,d===1?red:dark,16);
        box([-d*3.164,-.192,.287],[.667,.066,.094],gold,.021);
        for(let j=0;j<38;j++){
          const a=-d*(.165+2.86*R()),b=R()*5.28-2.64;
          beam([a,b,.081],[a-d*R()*.38,b+(R()-.55)*.34,.081],.005+.008*R(),j%3?stone:china,5);
        }
        for(let j=0;j<8;j++){
          const a=-d*(.694+1.91*R()),b=R()*4.6-2.31;
          tube(points(9,h=>[a+.263*sin(19*h+j),b+.39*h+.082*cos(h*18),.092]),.018,j%2?dark:pearl,5);
        }
      });
      if(chill>.006)for(let j=0;j<23;j++){
        const x=d*(.046+j*.183),h=chill*(.22+R()*1.23);
        beam([x,-2.4,2.11],[x-d*.16,-2.4+h,2.28],[.204,.004],j%4?mat('#c2faff','ice'):light,5);
      }
    }
    return;
  }
}

// Empty spaces after the campaign. In the bedroom XY is the floor and +Z
// points at the ceiling. Turning that whole set on its side reveals the wall.
function afterParty(s,z) {
  const {mesh,tube,cyl,ring,ball,box,mat,group,bg}=s;
  const {sin,cos,abs,min,max,sqrt,exp,PI,pow}=Math;
  const {key,u,k,tall,low,age:t}=z,T=2*PI,A=z.aspect||(tall ? .462:16/9);
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
  const e=smooth(u),rng=s.rand(647),lr=[-1,1];
  function view(eye,aim,fov,roll,need) {
    const wide=need/max(.3,A);
    s.cam(eye,aim,2*Math.atan(Math.tan(fov*PI/360)*max(1,wide))*180/PI,roll);
  }
  const route=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const gold=mat("#fbc57c","gold"),silver=mat("#edf6ff","chrome");
  const shell=mat("#f9e3ce","lacquer"),plum=mat("#310d29","velvet");
  const rose=mat("#9b2043","fabric"),linen=mat("#ffd8cc","fabric");
  const belge=mat("#ffecbb","light"),wine=mat("#400c2e","lacquer");
  const night=mat("#100b22","matte"),jade=mat("#17666b","lacquer");
  const light=mat("#fff6e3","light"),pink=mat("#ff968b","lacquer");
  const haze=mat("#e6feff","glass",.25);
  function card(x,y,a,w,h){
    const l=mat(a>.2?"#efb1a2":"#ffdcca","matte");
    box([x,y,.014],[w,h,.019],l,0,[0,0,a]);
  }
  const curve=(x,y,w,h,z0,n=2.7)=>route(40,v=>{
    const a=cos(v*T),b=sin(v*T),round=q=>Math.sign(q)*pow(abs(q),2/n);
    return [x+w*round(a),y+h*round(b),z0];
  });
  function drop(x,y,z0,r) {
    group([x,y,z0],0,r,()=>{
      mesh(low?12:22,12,(q,v)=>{
        const w=sin(PI*v)*(1.43-.87*v);
        return [w*cos(T*q),3.12*v-1.23,w*sin(T*q)];
      },mat("#a8e8ec","glass",.41));
      ball([-.467,.21,.76],[.129,.332,.091],light,[0,0,-.335],10);
      tube(route(9,f=>[.775*sin(.84+f),-.22-f*.53,.63-.264*f]),.031,silver,5);
    });
  }

  if(key==="blank") {
    // All the specular colour drains out. A slight depression in foam holds
    // the words for a beat, then springs back into shape.
    bg("#e9e9e5","#fbfaf3");
    view([-.84+.92*e,.22-u*.26,8.52],[0,0,0],34,.014-.028*e,tall ? .83:1.04);
    const ivory=mat("#f8f6ea","light");
    box([0,0,-1.84],[31,22,.12],ivory);
    for(const dir of lr) {
      mesh(32,16,(a,b)=>{
        const d=a*a;
        return [dir*(2.08+6*a+.38*sin(4*b+.83*a+t*.143)),(b-.5)*17,
           .16+.32*d+.448*sin(19*a+.73*b+t*.17)+.058*cos(33*a-b)];
      },mat("#fefdf8","matte"));
    }
    const pad=(a,b)=>{
      const x=2*a-1,y=2*b-1,d=x*x+y*y;
      return [(tall?2.89:3.88)*x,3.98*y,
        .326+.41*exp(-d*1.77)-(.34+.054*k)*exp(-4*d)+.018*sin(13*d-t*.48)*exp(-1.72*d)];
    };
    mesh(low?26:44,32,pad,mat("#f8f7ed","matte"));
    ball([0,.951-.18*e,.709],.083,mat("#e1e2db","matte"),0,12);
    s.type([0,.077-.105*e,.768],tall?2.848:4.15,.84,{font:"instrument",mat:"print",ink:"#454040",edge:"#f6f7f1"});
    return;
  }
  if(key==="ceiling"||key==="sideways") {
    const vertical=key==="ceiling";
    const g=1.03*smooth((u-.04)/.32)-2.01*smooth((u-.32)/.44)+1.21*smooth((u-.75)/.31);
    const roll=vertical ? .14-.68*e:g;
    bg("#5c2038","#130d29");
    if(vertical)view([1.51-2.62*e,-.953+1.53*e,8.42+.4*e],[0,-.3,0],38,.017,tall ? .991:1.12);
    else view([.97*cos(4*u),1.68+.54*e,6.45+.53*e],[0,.81,-1.68],41,-g*.18,tall ? .985:1.149);
    const oak=mat("#893e37","lacquer"),wood=mat("#582543","lacquer");
    const damask=mat("#b85765","fabric"),pledge=mat("#0e353f","velvet");
    group([0,0,0],[vertical?0:-PI/2-.078,0,roll],1,()=>{
      box([0,0,-1.544],[10.84,8.59,.204],wood);
      for(let j=0;j<20;j++){
        const x=-5.15+j*.54;
        box([x,0,-1.431],[.524,8.5,.035],j%4===0?wood:oak);
        for(let l=0;l<3;l++)box([x,-3.55+.79*(j%3)+2.29*l,-1.408],[.532,.019,.012],plum);
      }
      box([0,-.296,-1.374],[6.17,6.117,.063],pledge,.022);
      for(let n=0;n<3;n++)tube(curve(0,-.296,3.00-n*.085,2.994-n*.085,-1.320,13),.016,n===1?rose:gold,5);
      box([0,3.61,1.12],[10.92,.184,6.08],rose);
      if(!vertical)box([0,0,4.139],[10.921,9.3,.14],plum);
      for(let n=0;n<25;n++)box([-5.27+.44*n,3.501,1.117],[.163,.031,5.871],damask);
      for(const dir of lr) {
        box([5.30*dir,0,.61],[.16,8.12,4.63],damask);
        box([0,3.492,dir*2.214+.904],[10.66,.08,.113],gold);
        box([5.16*dir,0,-1.31],[.192,8.06,.228],wood,.036);
        mesh(low?26:48,10,(a,b)=>[dir*(4.89+.137*sin(42*a+.96*b+t*.42)+.153*cos(a*7)),
          5.42*(a-.5)+.73,-1.312+b*4.85+.074*cos(19*a)],dir<0?linen:rose);
      }
      // Night table, opal lamp, loose post, one side of the bed undisturbed.
      for(const dir of lr)group([dir*2.951,1.56,-.92],0,1,()=>{
        box([0,0,0],[1.44,1.51,.951],wood,.123);
        box([0,0,.46],[1.54,1.58,.11],gold,.039);
        box([0,0,.52],[1.491,1.499,.066],oak,.014);
        if(dir<0) {
          cyl([0,0,.601],.326,.074,gold,[PI/2,0,0]);
          cyl([0,0,.832],.052,.517,gold,[PI/2,0,0]);
          ball([0,0,1.145],.28,belge,0,16);
          mesh(32,4,(a,b)=>{
            const r=.54-.272*b+.026*cos(16*T*a);
            return [r*cos(T*a),r*sin(T*a),1.008+b*.542];
          },mat("#ffb755","light"));
          ring([0,0,1.569],.264,.022,gold,0,20);
        } else {
          for(let n=0;n<3;n++)group([-.13*n,-.18*n,.56+n*.034],[0,0,-.53+n*.36],.68,()=>card(0,0,n*.1,1.34,.88));
          ball([.059,-.06,.71],[.206,.119,.078],wine,0,14);
        }
      });
      // Scalloped headboard. The bed faces the camera only on the ceiling shot.
      box([0,.139,-.78],[3.99,5.19,.982],plum,.181);
      box([0,.146,-.391],[4.05,5.21,.586],linen,.236);
      for(let j=-4;j<=4;j++) {
        const roof=.631+.362*cos(j*.38);
        box([j*.452,2.656,-.109],[.475,.307,2.03*roof],rose,.15);
        ball([j*.452,2.643,roof-.172],[.223,.168,.218],rose,0,10);
        ball([j*.452,2.441,.278],.043,gold,0,8);
      }
      for(const dir of lr)group([dir*.932,1.674,.097],[dir*.074,-.068,dir*.157],1,()=>{
        box([0,0,0],[1.704,1.183,.40],linen,.197);
        tube(curve(0,0,.804,.534,.143,4.98),.017,damask,5);
        if(dir>0)box([.133,-.064,.197],[.962,.584,.25],pledge,.12,[0,0,.21]);
      });
      const quilt=(a,b)=>{
        const x=(a*2-1),y=2*b-1;
        return [2.216*x,-.723+1.91*y+.117*cos(3.21*x),.06-.305*pow(x,10)-.337*pow(1-b,9)
          +.065*cos(16*x+y*1.85+t*.372)+.067*cos(9*x+5*y-t*.318)+.22*exp(-3.29*(x+.48)**2-1.32*y*y)];
      };
      mesh(low?24:48,22,quilt,mat("#e4888a","fabric"));
      mesh(37,6,(a,b)=>{const p=quilt(a,.84+.151*b);p[2]+=.018+.073*sin(PI*b);return p},linen);
      tube(route(32,a=>{const p=quilt(a,.841);p[2]+=.051;return p}),.023,rose,6);
      if(vertical) {
        s.typeMesh(26,9,(a,b)=>{
          const p=quilt(.074+.852*a,.316+.343*b);
          p[2]+=.041;return p;
        },{font:"bodoni",ink:"#4e0725",edge:"#ffdebc",mat:"stitch"},3.773,1.304);
      }else{
        const q=sin(T*u-.43),a=q*(tall ? .213:.70),b=1.626+.101*sin(t*4);
        group([a,3.32,b],[PI/2,0,0],1,()=>{
          box([0,0,-.071],[5.16,1.789,.087],gold,.031);
          box([0,0,-.017],[5.019,1.682,.047],pledge,.018);
          s.type([-.098*k,.039,.102],tall?3.89:4.62,1.207,{font:"any150",ink:"#fef5c0",edge:"#390c32",mat:"print"},[0,0,-q*.05]);
        });
        for(let i=0;i<9;i++){
          const a=t*1.377+i*2.1;
          group([3.97*cos(a),1.2*sin(2.4*a),.019+.714*sin(a)], [a,i+a,i*.83+t],.68,()=>card(0,0,.2,1.04,.666));
        }
      }
    });
    if(vertical) {
      const falling=smooth((u-.27)/.61),rising=smooth((u-.853)/.14);
      const x=.743-.84*e,y=.72+.252*sin(t)-falling*.178;
      if(falling<.996)drop(x,y,5.137-4.852*falling,(.19+.23*smooth(u*4))*(1-.46*falling));
      if(rising>.008)ring([x,y,.386],.05+rising*.64,.019,haze,0,24);
    }
    return;
  }

  if(key==="bag") {
    // A hand-set lattice of puffed leather. Gold teeth keep one secret closed.
    bg("#ca193e","#ff9772");
    const inhale=smooth((u-.078)/.522),speak=.04+.173*k+.24*sin(u*2.52)**2;
    view([2.624-4.48*e,.712-.62*e,7.53+.67*e],[0,.396,0],38,-.051+.095*e,tall?1.06:1.33);
    const hide=mat("#681139","lacquer"),purse=mat("#891c47","fabric");
    const scarlet=mat("#ff3447","lacquer"),lip=mat("#b50839","lacquer");
    box([0,-1.689,0],[32,.19,26],mat("#bb313c","lacquer"));
    const arch=(a,dz)=>[1.377*cos(a*PI),.976+1.663*sin(a*PI),dz];
    for(const dir of lr){
      tube(route(32,a=>arch(a,.287*dir)),.114,hide,9);
      tube(route(32,a=>{const p=arch(a,.287*dir+.102);p[1]+=.035;return p}),.019,gold,5);
      ring([dir*1.358,.952,.355],.198,.052,gold,0,20);
      box([dir*1.35,.714,.611],[.292,.724,.162],hide,.078);
      ball([dir*1.35,.452,.715],.078,gold,0,12);
    }
    box([0,-.35,-.049],[4.271,2.447,1.336],hide,.394);
    function face(a,b){
      const x=a*2-1,y=2*b-1;
      const quilt=sin(PI*(x*3.59+y*1.991))*sin(PI*(x*3.59-y*1.991));
      return [x*(2.25-.228*b),-.343+1.101*y,
        .769-.169*x*x-.115*y*y+.11*abs(quilt)+.065*k];
    }
    mesh(low?39:83,low?23:47,face,purse);
    for(const dir of lr) {
      ring([dir*2.081,.591,1.015],.124,.033,gold,0,14);
      tube([[dir*1.989,.62,.553],[dir*2.081,.591,1.015]],.027,gold,6);
      tube(route(20,a=>face(a,.5+dir*.5)),.058,gold,6);
      tube(route(16,b=>face(.5+dir*.5,b)),.051,hide,6);
    }
    for(let i=1;i<12;i++)for(let j=1;j<6;j++){
      if((i+j)%2)continue;
      const p=face(i/12,j/6);
      p[2]+=.086;
      ball(p,.044,gold,0,8);
    }
    const lash=v=>[-2.098*cos(PI*v),.58-1.719*sin(PI*v),1.015+.086*sin(v*PI)];
    if(low)tube(route(37,lash),.046,gold,6);
    else for(let j=0;j<=32;j++) {
      const a=j/32;
      const roll=Math.atan2(-1.72*cos(a*PI),2.1*sin(a*PI));
      group(lash(a),[0,0,roll],[1.54,1,1],()=>ring([0,0,0],.083,.022,gold,[j%2 ? .925:0,0,0],10));
    }
    group([0,.323,1.024],[0,.13-.261*e,-.106+.119*u],1,()=>{
      ball([0,0,0],[1.03,.389,.262],gold,0,24);
      ball([0,-.02,.16],[.899,.257+speak*.438,.205],night,0,22);
      for(const dir of lr){
        mesh(34,11,(a,b)=>{
          const x=a*2-1,bulge=sqrt(max(0,1-x*x)),q=sin(PI*b)*bulge;
          const bow=dir>0 ? .134*exp(-19*(abs(x)-.299)**2):.072*exp(-5*x*x);
          return [x*1.006,dir*(speak*.524+(.272+bow)*b)*bulge+.086*x*x,.247+.145*bulge+.176*q];
        },dir>0?lip:scarlet);
        tube(route(19,a=>{
          const x=a*2-1;
          return [x*.803,dir*speak*.492*sqrt(1-.62*x*x)+.049*x*x,.394];
        }),.021,gold,5);
      }
    });
    const F=.245+.859*inhale+.041*k;
    group([.196-.517*e,.36+1.035*inhale,1.731+.657*inhale],[-.054,.262-.451*e,.091-.137*e],F,()=>{
      s.type([0,0,0],tall?2.611:3.34,.874,{font:"pinyon",ink:"#fff7da",edge:"#450422",mat:"smoke"},0,.24);
    });
    return;
  }
  if(key==="dresser") {
    bg("#6e0e35","#2f0f27");
    view([-2.993+5.183*e,1.614-.953*e,8.064],[.12,.123,.02],34,-.096+.196*e,tall?1.084:1.295);
    const blush=mat("#edaf9b","matte"),cardboard=mat("#ed5b37","matte");
    const mint=mat("#609c88","matte"),damson=mat("#980d28","fabric");
    box([0,-2.323,0],[17,1.354,9],wine,.123);
    for(let i=0;i<8;i++)box([0,-1.573,-4.01+i*1.23],[18,.142,1.216],i%2?wine:plum,.047);
    for(const dir of lr)for(let i=0;i<4;i++){
      const colour=[cardboard,blush,jade,rose][(i+(dir+1))%4];
      group([dir*(2.351+rng()*1.23),-.873+i*.956,-2.023-rng()*1.207],[0,dir*(.167+rng()*.516),.053*sin(i)],.954,()=>{
        box([0,0,0],[3.528,.968,2.242],colour,.029);
        box([0,.42,0],[3.615,.263,2.326],colour,.033);
        box([0,.288,0],[3.648,.039,2.329],gold);
        box([0,0,0],[.323,1.069,2.336],i%2?gold:linen);
        for(const m of lr)
          tube(route(21,a=>[m*.29*(1+cos(T*a)),.574+.395*sin(PI*a),.189*sin(T*a)]),.051,gold,6);
      });
    }
    for(let j=0;j<7;j++){
      group([(rng()-.5)*8,-1.438+rng()*.131,-.64+rng()*2],[-PI/2,j*.741,.084*sin(j*2.589)],.774,()=>{
        box([0,0,0],[2.975,1.666,.274],mint,.041);
        box([0,0,0],[.411,1.682,.302],shell,.014);
        for(let l=0;l<3;l++)box([0,0,-.096+l*.078],[2.983,1.679,.009],jade);
      });
    }
    // A single, unmarked banknote kites in the air above all the bundles.
    group([.201-.225*e,.148+.298*sin(u*5.4),.719],[.083*cos(t*3),.207-.414*e,.183-.375*e],1,()=>{
      const cash=(a,b,h=0)=>{
        const x=2*a-1,y=2*b-1;
        return [x*2.661,1.215*y+.143*sin(3.21*x+t*2),
          h+.231*sin(x*3.871+t*3.6)+.113*cos(3*y+t)*x];
      };
      mesh(43,14,(a,b)=>cash(a,b),mint);
      for(const dir of lr) {
        for(let n=0;n<3;n++) {
          tube(route(26,v=>cash(.029+v*.942,.5+dir*(.445-n*.021),.018)),.012,jade,4);
          tube(route(8,v=>cash(.5+dir*(.471-n*.012),.055+v*.89,.019)),.013,jade,4);
        }
        for(const end of lr)ball(cash(.5+dir*.411,.5+end*.349,.026),[.158,.111,.015],jade,0,10);
      }
      for(let j=0;j<(low?5:12);j++)tube(route(44,a=>{
        const angle=T*a+j*.229;
        return cash(.5+.309*cos(angle)*cos(j*.187)-.076*sin(angle)*sin(j*.187),
          .5+.057*cos(angle)*sin(j*.187)+.29*sin(angle)*cos(j*.187),.013);
      }),.009,mat("#86a885","matte"),4);
      const R=.034+.288*smooth(u*1.442)+.017*k;
      mesh(32,9,(a,b)=>{
        const size=b*R*(1+.07*sin(8*a*T)+.048*sin(13*a*T));
        return cash(.282+size*.693*cos(a*T),.552+size*1.393*sin(a*T),.027);
      },damson);
      for(let j=0;j<9;j++){
        const a=rng()*T,r=(.042+.219*e)*(.726+rng()*.48);
        ball(cash(.263+r*cos(a),.544+r*1.19*sin(a),.043),.021+rng()*.031,damson,0,9);
      }
      s.typeMesh(29,8,(a,b)=>cash(.103+.794*a,.259+b*.487,.067),
        {font:"bodoni",ink:"#fff7da",edge:"#11352c",mat:"print"},4.22,1.196);
    });
    return;
  }

  if(key==="water"){
    bg("#003657","#021534");
    view([-1.38+2.771*e,.39-1.026*e,7.916],[0,.126-u*.41,0],39,.124-.251*e,tall?1.031:1.324);
    const pool=mat("#0387a5","lacquer"),limpid=mat("#9aeefa","light");
    // Seen from underneath. A folded line on every third crest casts a bright caustic.
    const tide=(a,b)=>{
      const x=(a-.5)*25,y=(b-.5)*24;
      return [x,2.053+.327*sin(x*1.337+y*.729+t)+.127*sin(y*2.462+1.53*x-t*.67),y];
    };
    mesh(low?28:59,low?23:45,tide,pool);
    for(let i=0;i<16;i++)
      tube(route(37,a=>{const p=tide(a,.083+i/18);p[1]-=.073;return p}),.019,i%3?limpid:light,5);
    for(let j=0;j<13;j++){
      const m=mat(j%2?"#32a4b7":"#2491c5","glass",.087);
      mesh(4,1,(a,b)=>[1.209*j-9.16+b*4.242+a*.886,2.12-16*b,-6.31+j*.071],m);
    }
    for(let j=0;j<(low?22:47);j++) {
      const base=-6.166+rng()*12.332,h=rng()*8.736-6.871;
      const r=.047+.433*pow(rng(),4),d=4.18-rng()*12.14;
      const x=base+.346*cos(1.7*t+j),y=h+t*(.278+.523*r)+.073*sin(2.16*t+j);
      if(y>2.21)continue;
      group([x,y,d],[0,t*.32,sin(j)],r,()=>{
        ball([0,0,0],[1,.939,1],haze,0,low?8:12);
        ball([-.411,.498,.636],[.151,.26,.061],limpid,[0,0,-.496],8);
        if(!low)tube(route(6,q=>[.816*sin(1.58+1.248*q),.79*cos(1.58+1.248*q),.603]),.054,limpid,4);
      });
    }
    const line=(a,b)=>{
      const x=(a-.5)*(tall?4.22:5.834);
      return [x+.11*sin(t+x*.73+b*2),.965-2.613*e+(b-.5)*1.559+.141*sin(x*1.87-t*1.95),
          .396-u*.924+.359*sin(x*2.86+t+b*1.79)];
    };
    s.typeMesh(38,9,line,{font:"instrument",mat:"smoke",ink:"#d4ffff",edge:"#144c80"},tall?4.22:5.834,1.559);
    mesh(48,21,(a,b)=>{
      const p=a*19+t;
      return [(a-.5)*19,(b-.5)*13,1.326+.139*sin(p*1.63+b*3.125)+.036*cos(p+23*b)];
    },mat("#15869f","glass",.087));
    return;
  }
  if(key==="dead"){
    // Same 6.90 m path and inlaid twin strips as the first verse runway.
    // The arch is dead now. Only a single inspection lamp is still lit.
    bg("#151124","#070514");
    view([1.727-e*2.896,1.446-.68*e,7.014+u*1.581],[0,1.15,-3.93],35,.019-.051*e,tall?1.09:1.185);
    const mute=mat("#433544","matte"),seat=mat("#be8189","fabric");
    box([0,-.391,-12.1],[71,.415,53],night);
    box([0,-.104,-12.1],[6.9,.186,51],mat("#420422","lacquer"));
    for(const dir of lr) {
      for(const dc of [-.07,.07])box([(3.281+dc)*dir,0,-12],[.033,.057,50],gold);
      box([dir*3.281,-.012,-12],[.101,.049,50],mute);
      for(let j=0;j<4;j++) {
        const d=dir===1?-2-j*4.411:-.431-j*4.149;
        group([dir*(3.48+.358*rng()),0,d],[0,dir*(-.724+.81*rng()),.029*dir],.804,()=>{
          for(let n=0;n<3+(j%2);n++){
            group([n*.027,n*.236,-.114*n],[0,.062*n,-.032*n],1,()=>{
              for(const m of lr)tube([[.66*m,.014,.61],[.532*m,.847,.45],[.532*m,.854,-.488],[.662*m,.012,-.74]],.029,silver,6);
              box([0,.956,0],[1.26,.152,1.108],seat,.072);
              for(const m of lr)tube([[.498*m,.838,-.459],[.54*m,1.96,-.831]],.026,gold,5);
              box([0,1.714,-.781],[1.189,.509,.128],seat,.051,[-.276,0,0]);
            });
          }
        });
      }
    }
    for(let j=0;j<4;j++){
      const d=-6-4.12*j;
      const arch=[[-5.37,0,d],...route(28,a=>[-5.37*cos(a*PI),2.289+5.37*sin(a*PI),d]),[5.37,0,d]];
      tube(arch,.176,mute,8);
      tube(arch.map(p=>[p[0],p[1],p[2]+.176]),.022,gold,4);
    }
    group([-1.805,1.164,-1.103],[0,-.231,0],1,()=>{
      cyl([0,.466,0],.047,3.124,mute,0,12);
      for(let i=0;i<3;i++)tube([[0,-.375,0],[.747*sin(T*i/3),-1.141,.747*cos(T*i/3)]],.033,silver,6);
      group([0,1.872,0],[.694,-.39,.082],1,()=>{
        box([0,0,0],[1.43,.816,.312],night,.078);
        box([0,0,.172],[1.277,.676,.063],gold,.019);
        box([0,0,.214],[1.187,.571,.04],belge);
        for(let i=0;i<7;i++)box([-.507+i*.169,0,.248],[.019,.662,.018],silver);
      });
      const cone=(a,b)=>[b*.586+(.524+1.767*b)*cos(T*a),1.751-2.862*b,(.16+1.101*b)*sin(T*a)+.163+2.86*b];
      mesh(27,4,cone,mat("#fff6dc","light",.083));
      ball([.586,-1.126,3.012],[2.312,.021,1.464],mat("#f7d8b2","glass",.367),0,26);
    });
    // The old lightweight sign hangs crooked from two cords.
    group([.551-.339*u,1.46+.054*sin(t*3),-.338],[.034,.061-.129*e,-.118+.036*sin(t*3)],1,()=>{
      for(const dir of lr)tube([[dir*1.842,.596,0],[dir*1.961,7.214,0]],.011,silver,4);
      box([0,0,0],[4.461,1.244,.065],mute,.03);
      box([0,0,.041],[4.354,1.133,.031],night);
      s.type([0,0,.068],4.138,.996,{font:"sixcaps",ink:"#f8dbc9",edge:"#392132",mat:"print"});
    });
    return;
  }

  // Inside the front door. The paper comes through the slot before its edge
  // rolls up to the lens. Sunlight catches the peephole and the safety chain.
  bg("#231128","#200e1b");
  view([1.96-2.458*e,1.06-e*1.492,7.327-1.17*e],[0,.263-.614*e,.171],43,.046-.072*e,tall?1.199:1.41);
  const wood=mat("#2b4544","lacquer"),dark=mat("#0f292f","matte"),rug=mat("#c78e57","fabric");
  box([0,.385,-.653],[19,14,.641],plum);
  for(let j=-13;j<=13;j++)box([j*.491,.096,-.283],[.129,12,.157],rose);
  box([0,.429,-.163],[5.763,5.917,.368],wood,.032);
  for(const dir of lr){
    box([dir*2.927,.461,-.01],[.167,6.261,.286],gold,.041);
    box([dir*3.144,.461,-.073],[.361,6.294,.441],wine,.068);
    for(const Y of [-1.527,1.674]) {
      box([dir*1.315,Y,.049],[2.161,Y<0?1.185:2.66,.111],dark,.041);
      box([dir*1.315,Y,.118],[1.976,Y<0 ? .982:2.462,.151],wood,.072);
    }
  }
  box([0,3.394,0],[6.362,.29,.45],wine,.082);
  box([0,-2.564,-.642],[23,.164,27],wood);
  box([0,-2.467,1.929],[5.043,.044,2.843],rug,.021);
  box([0,-2.385,.106],[5.83,.061,.043],belge);
  ring([-.281,1.924,.267],.152,.061,gold,0,22);
  cyl([-.281,1.924,.261],.101,.082,belge,[PI/2,0,0],18);
  mesh(22,4,(a,b)=>[-.281-1.426*b+(.065+.231*b)*cos(a*T),1.924-.914*b+(.065+.231*b)*sin(a*T),.31+4*b],mat("#fff0b6","glass",.106));
  box([2.371,.778,.244],[.579,1.209,.067],gold,.03);
  ball([2.367,.768,.466],[.279,.279,.268],gold,0,20);
  box([2.139,1.716,.244],[1.117,.232,.149],gold,.047);
  box([2.139,1.716,.339],[.944,.074,.025],dark,.011);
  box([3.051,1.935,.214],[.166,.513,.169],gold,.051);
  for(let i=0;i<=12;i++) {
    const a=i/12;
    group([1.781+1.275*a,1.717+.209*a-.414*sin(PI*a),.38+.086*sin(PI*a+t*3)],
      [0,0,Math.atan2(.209-1.3*cos(PI*a),1.274)],[1.532,1,1],()=>ring([0,0,0],.057,.019,gold,[i%2 ? .94:0,0,0],10));
  }
  for(let j=0;j<20;j++){
    group([(rng()-.5)*3.819,-2.38+.028*j,1.109+rng()*1.714],[-PI/2,0,(rng()-.5)*1.842],.86,()=>{
      box([0,0,0],[1.781,1.263,.022],j%4===0?pink:linen);
      box([0,0,.019],[1.621,.986,.012],j%3===0?jade:rose);
      box([0,0,.028],[.82,.411,.013],pink,.005);
      box([0,.286,.027],[.239,.148,.014],gold);
    });
  }
  box([0,-.12,.224],[3.933,.465,.126],gold,.049);
  box([0,-.119,.309],[3.731,.244,.09],night,.041);
  const fly=smooth((u-.673)/.359),open=smooth((u+.066)/.527);
  const paper=(a,b)=>{
    const x=(a-.5)*3.452,y=1-b;
    return [x*(1-.144*fly)-.249*fly,-.079-y*(.803+open*.854)+fly*(1.16-.322*y)+.079*sin(4*a+5*b+t)*y,
           .375+y*(.419+open*.674)+fly*(1.963+.059*x*x-.348*y)+(.161-.393*fly)*sin(PI*y)];
  };
  mesh(22,20,paper,linen);
  mesh(19,15,(a,b)=>{const p=paper(.031+.938*a,.048+.904*b);p[2]+=.018;return p},mat("#124747","matte"));
  s.typeMesh(24,7,(a,b)=>{const p=paper(.074+.852*a,.209+.571*b);p[2]+=.052;return p},
    {font:"bodoni",ink:"#ffe9bf",edge:"#301538",mat:"print"},2.941,1.02);
  box([0,.084,.368],[3.874,.19,.192],gold,.028,[.47*open,0,0]);
}

  function bedroom3(s,z){
    const {mesh,tube,cyl,ring,box,ball,mat,group}=s,{aspect,u,t,tall,wear,ctrl}=z;
    const i=campaign.indexOf(z.key),a=[-.067,.056,.128,-.08,.04,.113,-.035,-.106][i],q=ease(u);
    // Film the same wall in one direction. Each page stays pinned at its top.
    const spacing=tall?4.6:8.7,mid=spacing*i;
    const size=tall?3.92:7.8,h=size/aspect,scale=tall?max(1,h/6.6):1;
    s.reset({...z,ctrl:{...ctrl,yaw:0,pitch:0,zoom:1,camera:{}}});
    const plum=mat("#362134","matte"),silk=mat("#ac6f79","velvet"),tape=mat("#ebd29d","matte",.74);
    const move=(u-.5)*size*.22;
    s.cam([mid+move-.58,.12*cos(t)+.44*sin(i),tall?13.5*scale:10.4],[mid+move*.3,0,0],33,-a*.31);
    s.bg("#40303e","#966767");
    box([mid,0,-1.89],[36,16,.21],plum);
    for(let j=-15;j<=15;j++){
      box([mid+j*.87,0,-1.72],[.069,16,.056],mat("#774355","matte"));
      for(let d of [-1,1])box([mid+j*.87+.089*d,0,-1.72],[.012,16,.054],pinkGold);
    }
    const rng=rand(64+i);
    for(let j=0;j<14;j++){
      group([mid+(rng()-.5)*size*2,(rng()-.5)*h*1.6,-1.34+.012*j],[0,0,.8*rng()-.4],1,()=>{
        box(ZERO,[1.92,2.38,.05],j%2?"#bea89d":"#a094aa");
        box([0,.17,.041],[1.68,1.77,.029],j%2?"#844155":"#433249");
        ball([.06,1.13,.079],.091,pinkGold,0,8);
      });
    }
    for(let j of [-1,1])box([mid+j*spacing,.14,-.33],[size,h,.087],silk,0,[0,0,.061*j]);
    group([mid,0,0],[-.046,.134*cos(i*7),a],1,()=>{
      const bend=(r,v)=>.08*sin(r*11+t*.39)*(1-v)+.23*(1-v)**3+.25*abs(r-.5)*2;
      if(i===6){
        box([0,0,-.08],[size+.45,h+.55,.39],mat("#0e1020","rubber"),.18);
        box([0,-h/2-.155,.113],[.38,.046,.045],mirror3);
      }else box([0,0,-.184],[size+.11,h+.166,.04],mat("#f8ecd5","matte"));
      const sheet=(x,y)=>{
        const tear=i===6?0:.136*abs(sin(187*x+i))*(1-y)**18;
        return [size*(x-.5),h*(y-.5)+tear,i===6 ? .15:bend(x,y)+.036];
      };
      mesh(80,16,sheet,mat("#ffffff","paper"));
      if(i!==6){
        for(let side of [-1,1]){
          const x=side*size*.411;
          box([x,h*.49,.348],[1.08,.31,.033],tape,.013,[0,0,.168*side]);
          ball([x,h*.47,.39],.08,pinkGold,0,10);
        }
        if(i===3||i===7)ring([size*.32,-h*.32,.48],.621,.035,mat("#942013","matte",.4),[.3,0,0]);
      }
    });
    box([mid,-h*.60-.17,-.28],[21,.28,4.36],mat("#58352b","lacquer"));
    for(let j=-1;j<2;j++){
      const p=mid+j*size*.55;
      if(i===0||i===7)miniFlacon(s,[p+size*.46,-h*.6+.56,.69],1.22);
      else cyl([p+size*.54,-h*.6+.38,.57],.413,.86,glass3,0,16);
    }
    return s.finish();
  }
  function windowScene(s,z){
    const {mesh,tube,cyl,ring,box,ball,mat,group}=s,{u,t,tall}=z;
    const q=ease((u-.086)/.282),d=tall?max(12,6.94/z.aspect):9.9;
    s.bg("#343257","#bbdeed");s.cam([1.54-3.1*ease(u*1.8),.13,d],[0,.04,0],34,.024*sin(7*u));
    const night=mat("#253043","light"),rail=mat("#3a3845","chrome");
    box([0,0,-2.61],[20,12,.1],mat("#adcee0","light"));
    for(let i=-5;i<6;i++)box([i*1.27,-3.18,-2.38],[1.15,1.2+1.6*cos(i*4)**2,.73],night);
    group([-.36+.1*sin(t),-1.05,-1.66],[0,-.4,0],1,()=>{
      ball([0,-.274,0],[1.47,.643,.665],night,0,29);box([0,-1.12,0],[2.86,1.82,.81],night,.39);
      cyl([0,.565,0],.307,.946,night);ball([0,1.366,0],[.564,.74,.601],night,0,36);
    });
    box([0,0,-.46],[16,12,.058],mat("#c8e8ee","light",.285));
    for(let l of [-1,1]){
      box([l*3.86,0,-.36],[.23,9,.36],rail,.04);
      box([0,l*2.83,-.35],[13,.13,.37],rail,.04);
      box([l*5.96,0,-.1],[3.62,13,.4],night,.08);
    }
    const rng=rand(88);
    for(let i=0;i<165;i++){
      const x=(rng()-.5)*7.5,y=5.6*((rng()-t*.012+5)%1-.5),a=.014+.052*rng()**4;
      ball([x,y,-.294],[a,a*1.53,a],glass3,0,6);
    }
    if(q<1){
      group([0,-6*q,.12],[.21*q,0,-.19*q],1,()=>{
        const card=mat("#ebad9c","matte");
        box([0,0,0],[7.38,5.55,.085],card,.036);
        miniFlacon(s,ZERO,3.8);
        cyl([0,2.65,.23],.181,7.44,card,[0,0,1.57]);
        for(let i=0;i<4;i++)if(u>i*.025)box([1.86*i-2.78,0,.97],[1.88,5.69,.041],mat("#160e28","matte",.74));
      });
    }
    if(u<.5||z.age<z.lastEnd)s.type([0,-.43,1.3],tall?3.64:5.54,1.63,{font:"pinyon",mat:"smoke",edge:"#18304e",ink:"#ffffff"},[0,0,.093]);
  }

  function setupStage(s,z){
    s.reset(z);
    switch(z.key){
    case "intro":case "bottle":case "outro": perfume(s,z);break;
    case "pour": fountain(s,z);break;
    case "mink": rabbit(s,z);break;
    case "tee": cotton(s,z);break;
    case "drive":case "roof":roadster(s,z);break;
    case "flash":paparazzi(s,z);break;
    case "counter":shrine(s,z);break;
    default:if(first.includes(z.key))firstVerse(s,z);else afterParty(s,z);
    }
    return s.finish();
  }
  let copyPaper;
  function inkMap(stamp,z,print,quality){
    if(!stamp)return null;
    const {w,h,opts}=stamp;
    const width=quality|| (z.low?768:1600),height=clamp(round(width*h/w),72,width);
    if(!copyPaper||copyPaper.width!==width||copyPaper.height!==height)copyPaper=board(width,height);
    const g=copyPaper.getContext("2d");g.clearRect(0,0,width,height);g.save();g.translate(width/2,height/2);
    const unit=width/1300;g.scale(unit,unit);
    const spec={...opts,x:0,y:0,w:width/unit*.965,h:height/unit*.935};
    if(opts.house){
      if(z.layer!=="lyrics"){g.fillStyle="#fff6e2";g.font="394px bodoni,serif";g.textAlign="center";g.textBaseline="middle";
        g.globalAlpha=ease((z.u-.23)/.17);const label="FEVER",w=g.measureText(label).width;g.scale(min(1,1210/max(1,w)),1);g.fillText(label,0,26);}
    }else if(z.layer!=="art"){
      if(z.ctrl.write)z.ctrl.write(g,z,spec,()=>print(g,z,spec));else print(g,z,spec);
    }
    g.restore();return copyPaper;
  }

  // Context lifetime follows the custom style. The 2D painter takes over on loss.
  let cinema,bank3,reason3;
  function shutdown3(){
    if(cinema)cinema.dispose();
    cinema=undefined;bank3=null;copyPaper=null;reason3="";
  }
  function stage3(g,z,print,width,height,surfaces){
    const opt=z.ctrl;
    if(opt.flat===true||typeof document==="undefined")return false;
    let active=false;
    try{
      if(cinema===undefined){
        cinema=makeTable();
        if(cinema){
          const current=cinema;
          current.canvas.addEventListener("webglcontextlost",event=>{
            event.preventDefault();
            if(cinema===current){cinema=null;reason3="3D context lost";}
          },{once:true});
        }
        if(!cinema)reason3="WebGL 2 unavailable";
      }
      if(!cinema||cinema.lost())return false;
      active=true;
      const bank=bank3||(bank3=geometryBank());
      const base=setupStage(bank,z);
      if(surfaces){
        for(const a of base.surfaces){
          const cam=base.view;
          surfaces.push({...a,view:cam,project:(u,v)=>{
            const d=vsub(a.at(u,v),cam.eye),Z=max(.04,dot(d,cam.forward));
            return [width*.5*(1+cam.sx*dot(d,cam.right)/Z),height*.5*(1-cam.sy*dot(d,cam.up)/Z),Z];
          }});
        }
        return true;
      }
      const ratio=min(1,(z.low?1300:2880)/max(width,height));
      const w=max(1,round(width*ratio)),h=max(1,round(height*ratio)),solo=z.layer==="lyrics";
      const label=inkMap(base.stamp,z,print);
      const canvas=cinema.draw(base,w,h,label,z.low,solo);
      if(z.wear>.01&&z.index>=0){
        if(z.wear<.999)g.drawImage(canvas,0,0,width,height);
        cinema.copy();
        cinema.draw(bedroom3(bank,z),w,h,null,z.low,solo);
      }
      g.save();
      if(z.wear>.01&&z.index>=0&&z.wear<.999)g.globalAlpha*=z.wear;
      g.drawImage(canvas,0,0,width,height);
      if(!solo&&!opt.noJoin){
        const edge=min(width,height);
        g.save();g.translate(width*.5,height*.5);g.scale(edge/1000,edge/1000);
        join(g,z);
        g.restore();
      }
      g.restore();
      return true;
    }catch(error){
      if(active&&opt.strict)throw error;
      reason3=String(error?.message||error);
      if(typeof console!=="undefined")console.warn("Eau de Fever • using the illustrated version",error);
      cinema=null;
      return false;
    }
  }
  function status3(){
    return {running:!!cinema&&!cinema.lost(),reason:reason3||""};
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
        z.aspect=width/height;z.ctrl=opt;z.low=opt.low??max(width,height)<1000;
        if(stage3(g,z,print,width,height,surfaces))return;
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
    eau:{campaign,first,second,keys,materials:materialNames,take,geometryBank,setupStage,bedroom3,status:status3,dispose:shutdown3}
  };
});
