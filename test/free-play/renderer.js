// FREE PLAY  •  Shared renderer study. Absolute seconds in, a frame out.
// Only the two sample transports know the text. Scenes receive timed words.
function FreePlay(board){
'use strict';
const {sin,cos,min,max,abs,PI,floor,ceil,round,sqrt,hypot,exp,pow,atan2}=Math,T=2*PI;
const sat=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t,sq=x=>x*x;
const smooth=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)};
const decay=x=>exp(-max(0,x)),spring=x=>1-exp(-8*max(0,x))*cos(11*x);
function rng(s){let i=s|0;return ()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296)}
function hash(s){let v=2166136261;for(let i=0;i<s.length;i++)v=Math.imul(16777619,v^s.charCodeAt(i));return v>>>0}
const roman=s=>!/[\u0590-\u109f\u1780-\u17ff\u200d]/.test(s);
const cues=(rows)=>rows.map(([start,end,held,line])=>{
 const text=line.trim().normalize('NFC'),parts=text.split(/\s+/).filter(Boolean);
 const step=(end-start-held)/max(1,parts.length-1);
 return {text,start,end,words:parts.map((word,i)=>({text:word,space:true,start:start+step*i,end:i===parts.length-1?end:start+step*(i+1)}))}
});
const names={pin:'Pinball',lift:'Prize claw',drive:'Night run',disc:'Turntable',reel:'Reels',orbit:'Bumper',neon:'Afterglow',pay:'Tickets'};
const machine=['pin','lift','drive','disc','reel','orbit','neon','pay'];
// Assign different physical treatments to different phrase shapes. The
// search budgets one of each before a reprise. No lyric or track match.
function direct(lines){
 const memory=[],seen=new Map(),shots=[];let total=0;
 const metrics=lines.map((l,i)=>{
  const words=l.words.map(w=>({...w,text:String(w.sung??w.text).normalize('NFC')}));
  const key=words.map(w=>w.text.toLowerCase().replace(/[.,!?]+$/g,'')).join(' ');
  const count=words.length,dt=max(.1,l.end-l.start),last=words.at(-1),hold=last?last.end-last.start:0;
  let peak=0;for(let i=1;i<count;i++)peak=max(peak,1/max(.07,words[i].start-words[i-1].start));
  const lead=count?words.reduce((p,w,j)=>((w.end-w.start)*.82+w.text.length*.046>p.score?{j,score:(w.end-w.start)*.82+w.text.length*.046}:p),{j:0,score:-1}).j:0;
  const echo=key&&seen.has(key)?seen.get(key):-1;
  if(key)seen.set(key,i);
  const end=i===lines.length-1,progress=i/max(1,lines.length-1);
  const rec={...l,words,count,peak,hold,progress,echo,index:i,lead,seed:hash(key),total};
  total+=count;
  const short=1-sat((count-3)/3),long=smooth(.78,1.94,hold),fast=smooth(1.05,2.38,peak);
  const reasons={pin:i?'Bumper hits with each word':'Opening impact',lift:'Time to lift the held word',drive:'Quick, even pulse',disc:'Room for a slow turn',reel:'Each new word moves the reels',orbit:'A light for every word so far',neon:'A sustained ending',pay:'A record of the preceding phrases'};
  const scores={
   pin:(i===0?4.7:0)+1.4*fast+.44*count-.24*hold,
   lift:3.2*long+1.9*(1-abs(count-4)*.64)+.6*short+.5*(1-progress),
   drive:3*fast+1.6*min(count,5)-5+.7*(1-progress),
   disc:1.75*short+2.42*long+(1-progress)*.89,
   reel:2.4*fast+1.17*(count-4)+max(0,peak-2)*.75,
   orbit:1.84*progress+.7*fast+1.65*(1-abs(count-4)*.35)+(i===0?-5:0),
   neon:2.28*short+2.15*long+1.98*progress,
   pay:(end?9:-3)+1.62*progress
  };
  if(i===0&&long>.78&&short>.8){scores.disc+=3;scores.pin-=3}
  if(echo>=0){scores.orbit+=2.3;reasons.orbit='Earlier words return with more light'}
  return {rec,scores,reasons}
 });
 // Maximum-score assignment of cue shapes to the available set.
 for(let start=0;start<metrics.length;start+=machine.length){
  const batch=metrics.slice(start,start+machine.length),memo=new Map();
  function best(i,mask){
   if(i===batch.length)return {sum:0,list:[]};
   if(memo.has(mask))return memo.get(mask);
   let chosen={sum:-Infinity};
   machine.forEach((key,j)=>{
    if(mask&(1<<j))return;
    const tail=best(i+1,mask|(1<<j)),sum=batch[i].scores[key]+tail.sum;
    if(sum>chosen.sum)chosen={sum,list:[key,...tail.list]}
   });memo.set(mask,chosen);return chosen
  }
  const assignment=best(0,0).list;
  batch.forEach(({rec,reasons},i)=>{
   const kind=assignment[i];
   const signature=rec.words.map(w=>[w.start-rec.start,w.text.length]);
   shots.push({...rec,kind,reason:reasons[kind],memory:memory.slice(-8)});
   memory.push(signature)
  })
 }
 return shots
}
const dark='#101028',deep='#221136',cherry='#ff343d',ice='#80f7ed',milk='#fff2ca',gold='#ffd45d';
function stops(gr,cs){cs.forEach((c,i)=>gr.addColorStop(i/(cs.length-1),c));return gr}
const lin=(g,x,y,X,Y,...cs)=>stops(g.createLinearGradient(x,y,X,Y),cs);
const fade=(g,y,Y,...cs)=>lin(g,0,y,0,Y,...cs);
function draw(g,p,c,s,w){if(c){g.fillStyle=c;g.fill(p)}if(s&&w>0){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}}
function box(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function rect(g,c,x,y,w,h,r=0,s,l=1){const p=new Path2D();p.roundRect(x,y,w,h,r);draw(g,p,c,s,l);return p}
function oval(g,c,x,y,w,h=w,s,l=1,angle=0){const p=new Path2D();p.ellipse(x,y,abs(w),abs(h),angle,0,T);draw(g,p,c,s,l);return p}
function path(g,d,c,s,l=1){const p=new Path2D(d);draw(g,p,c,s,l);return p}
function line(g,s,l,...xy){const p=new Path2D();p.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)p.lineTo(xy[i],xy[i+1]);draw(g,p,null,s,l)}
function at(g,x,y,angle,fn,s=1,z=s){g.save();g.translate(x,y);if(angle)g.rotate(angle);if(s!==1||z!==1)g.scale(s,z);fn();g.restore()}
function flare(g,x,y,w,h,...cs){at(g,x,y,0,()=>box(g,stops(g.createRadialGradient(0,0,0,0,0,1),cs),-1,-1,2,2),w,h)}
function star(g,x,y,r,n,c,s,l=2,f=.55,angle=0){
 const p=new Path2D();for(let i=0;i<n*2;i++){let a=angle+i*PI/n,q=i%2?r*f:r;if(!i)p.moveTo(x+q*cos(a),y+q*sin(a));else p.lineTo(x+q*cos(a),y+q*sin(a))}p.closePath();draw(g,p,c,s,l);return p
}
function metal(g,y,h){return fade(g,y,y+h,'#24324c','#d6ffff','#f9fcff','#788da0','#23233b','#8899af','#fff5d5','#4a3041')}
function bolt(g,x,y,r=6){
 oval(g,'#0e0a21aa',x+2,y+2,r*1.14);oval(g,metal(g,y-r,r*2),x,y,r);line(g,dark,r*.23,x-r*.53,y-r*.4,x+r*.53,y+r*.4)
}
function ink(g,s,x,y,size,face='anton',c=milk){g.textAlign='center';g.textBaseline='middle';g.font=size+'px "'+face+'", sans-serif';g.fillStyle=c;g.fillText(s,x,y)}


// Preserve complete grapheme clusters. Measure ink (including italic
// overhangs), not merely advances. The next syllable never appears early.
const metrics=new Map(),painted=[];
const font=name=>'150px "'+name+'", "Arial Black", sans-serif';
function measure(g,raw,name,upper=false){
 const text=upper?raw.toUpperCase():raw,key=name+'~'+text;
 if(!metrics.has(key)){
  g.font=font(name);g.textAlign='left';g.textBaseline='alphabetic';
  const m=g.measureText(text),x=min(0,-(m.actualBoundingBoxLeft||0)),r=max(m.width,m.actualBoundingBoxRight||0);
  const a=m.actualBoundingBoxAscent||113,b=m.actualBoundingBoxDescent||0;
  if(metrics.size>1100)metrics.clear();
  metrics.set(key,{text,name,a,b,w:max(1,r-x),x})
 }
 return metrics.get(key)
}
function emboss(g,q,style,hit,phase){
 g.font=font(q.name);g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';
 const run=(c,y=0,l=0,x=0)=>{
  if(l){g.strokeStyle=c;g.lineWidth=l;g.strokeText(q.text,x,y)}
  else{g.fillStyle=c;g.fillText(q.text,x,y)}
 };
 switch(style){
 case 'turbo':
  run('#130a2a',14,25,4);run('#df2c30',9,20,3);run('#fff6d0',3,20);run('#19112e',1,10);
  run(fade(g,-q.a,q.b,'#fffde8','#fbd163','#ffad25'));break;
 case 'foam':
  run('#771332',12,26,3);run('#e14446',8,25);
  run('#fffbdf',-2,17);run('#e75129',0,8);
  if(!gel(g,q))run(fade(g,-q.a,q.b,'#fffef1','#ffdf7b','#f4ac47'));break;
 case 'chrome':
  run('#160d35',10,20,4);run(ice,5,16);run('#151034',2,11);run('#f3fcff',-1,4);
  run(fade(g,-q.a,q.b,'#97fff5','#48a9c1','#ffffff','#413055','#fe465b','#ffe6ab'));break;
 case 'flash':
  run('#451335',6,9,3);run('#fff5d5',0,2);run('#fff3bc');break;
 case 'tube':{
  run('#200c2f',5,9);
  const shade=hit>.43?'#ff8fa9':'#ff5166';
  for(let i=0;i<2;i++){
   g.save();g.shadowColor=shade;g.shadowBlur=g.canvas.height*(i ? .014:.032);
   run(i?'#ff4669':shade,0,i?7:13);g.restore()
  }
  run('#fff4cf',0,1.9);run('#fffddf');break
 }
 case 'dot':run('#210f38',6,15,2);run('#8d1c44',4,8);run('#240f38',0,6);run(fade(g,-q.a,q.b,'#ffffd3','#ffe783','#ff8144'));break;
 case 'stamp':run('#ff7856',2,2,2);run('#b32327');break;
 case 'red':run('#dd2c27');break;
 case 'mint':run('#121332',3,10);run(ice);break;
 case 'cream':run(milk);break;
 case 'ink':run(dark);break;
 case 'reel':run('#ffdfb4',4,4);run('#b42033');break;
 default:run(style)
 }
}
// A ribbon reallocates space when the next word physically lands. Its
// previous and current arrangements share the same height and centre.
function band(g,F,ids,x,y,W,H,face,style,upper=true,angle=0,mode='rise'){
 const {shot:s,i,t,motion:m}=F;
 const active=ids.filter(j=>j<=i);
 if(!active.length)return;
 const sub=active.map(j=>measure(g,s.words[j].text,face,upper)),joined=sub.some(v=>!roman(v.text));
 if(joined){
  sub.splice(0,sub.length,measure(g,sub.map(q=>q.text).join(' '),face,upper));
  active.splice(0,active.length,active.at(-1))
 }
 const a=max(...sub.map(q=>q.a)),b=max(...sub.map(q=>q.b)),gap=face==='jersey'?40:face==='anton'?36:face==='marker'?34:32;
 // Dense edits keep a moving group of legible words. Every arrival
 // keeps its cue; spent words leave from the start of the row.
 while(sub.length>1&&sub.reduce((n,q)=>n+q.w+gap,0)>W*4.5){
  const before=active[0];if(F.shot.words[before].end>F.t)break;
  sub.shift();active.shift()
 }
 const width=sub.reduce((tot,q)=>tot+q.w,0)+gap*(sub.length-1);
 const outline=['turbo','foam','chrome','tube'].includes(style)?29:9;
 const h=(a+b)+outline, enlarge=min(W/(width+outline),H/h);
 const fx=min(W/(width+outline),enlarge*1.14),fy=min(H/h,enlarge*1.18);
 let p=-width/2;
 at(g,x,y,angle,()=>{
  for(let k=0;k<sub.length;k++){
   const j=active[k],q=sub[k],w=s.words[j];
   const u=t-w.start,imp=decay(7*u)*m,land=spring(u/min(.31,max(.095,w.end-w.start)));
   const sign=j%2?1:-1;
   let dx=0,dy=0,sx=1,sy=1,turn=0;
   if(m){
    if(mode==='stamp'){sx=sy=1+.14*imp;turn=sign*.08*imp}
    else if(mode==='bounce'){sx=1.02+.11*imp;sy=.74+.26*land;dy=(1-land)*16}
    else if(mode==='slide'){dx=sign*(1-land)*min(14,q.w*.17);turn=sign*.055*imp}
    else if(mode==='roll'){dy=(1-land)*-20;sy=.66+.34*land}
    else {dy=(1-land)*16;sy=.84+.16*land}
    if(j===i&&w.end-w.start>.74)sy+=.032*smooth(.1,.87,u/(w.end-w.start));
   }
   at(g,p+q.w/2+dx,dy,turn,()=>{
    g.translate(-q.w/2-q.x,(a-b)/2);
    emboss(g,q,style,imp,F.u)
   },sx,sy);
   painted.push(j);p+=q.w+gap
  }
 },fx,fy)
}
function parts(F){
 const n=F.shot.count,tail=n>4?2:1,cut=max(0,n-tail);
 const all=Array.from({length:n},(_,i)=>i);
 return [all.slice(0,cut),all.slice(cut),all]
}
function event(shots,t){
 let idx=0;while(idx+1<shots.length&&t>=shots[idx+1].start)idx++;
 const s=shots[idx],next=shots[idx+1],w=s.words;
 let i=-1;while(i+1<w.length&&w[i+1].start<=t)i++;
 const u=max(0,t-s.start),age=i>=0?t-w[i].start:100;
 const gap=next?next.start-s.end:0;
 const wipe=gap>=.145-1e-7?smooth(next.start-min(.28,gap),next.start,t):0;
 return {shot:s,idx,i,u,t,age,progress:sat(u/(s.end-s.start)),wipe,next}
}
function frame(cv,shots,t,still=false){
 let f=event(shots,t),short=min(cv.width,cv.height),a=300*cv.width/short,b=300*cv.height/short;
 const m=still?0:1,hit=exp(-6.3*f.age)*m;
 return {...f,a,b,p:b>a,s:short/600,clock:still?1.38:f.u,hit,motion:m,step:f.shot.total+f.i+1}
}


// Bake a short-lived relief from the *current* word mask. A two-pass
// distance field gives the vinyl its round inflated edges and grazing light.
// Text edits create a different mask; no artwork ever contains a lyric.
const reliefs=new Map();
function gel(g,q){
 const key=q.name+'/'+q.text;
 if(q.w>1570)return false;
 const pad=17,W=ceil(q.w)+pad*2,H=ceil(q.a+q.b)+pad*2;
 let cv=reliefs.get(key);
 if(!cv){
  cv=board(W,H);const c=cv.getContext('2d',{willReadFrequently:true});
  c.font=font(q.name);c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle='#fff';c.fillText(q.text,pad-q.x,pad+q.a);
  const img=cv.data?{data:cv.data}:c.getImageData(0,0,W,H),d=img.data;
  const field=new Float32Array(W*H);
  for(let i=0;i<field.length;i++)field[i]=d[i*4+3]>106?64:0;
  for(let pass=0;pass<=1;pass++){
   const k=pass?-1:1;
   for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
    const i=pass?(H-y-1)*W+(W-x-1):y*W+x;
    field[i]=min(field[i],field[i-k]+1,field[i-W*k]+1,field[i-W*k-k]+1.414,field[i-W*k+k]+1.414)
   }
  }
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
   const i=y*W+x,f=field[i];if(f<=0)continue;
   const k=i*4,bevel=1/(1+.08*f);
   const nx=.5*(field[i-1]-field[i+1])*bevel,ny=.5*(field[i-W]-field[i+W])*bevel;
   const light=sat(.49-.22*nx-.5*ny-y/H*.17);
   const glint=exp(-31*(sq(nx+.22)+sq(ny+.61)))+.31*exp(-89*sq(ny+.43))*sat(1-x/W);
   const rim=exp(-.85*f);
   d[k]=231+light*69+glint*65;
   d[k+1]=105+light*162+glint*111+rim*70;
   d[k+2]=20+light*84+glint*163+rim*114
  }
  if(!cv.data)c.putImageData(img,0,0);
  if(reliefs.size>27)reliefs.delete(reliefs.keys().next().value);
  reliefs.set(key,cv)
 }
 g.drawImage(cv,q.x-pad,-q.a-pad);return true
}

// Chrome ball. A hemispherical normal reflects the strip lights, coloured
// floor and dark ceiling. This tiny environment map is shared by the toys.
let ball=null;
function chrome(g,x,y,r,t){
 if(!ball){
  const n=224;ball=board(n,n);const ctx=ball.getContext('2d');
  const img=ball.data?{data:ball.data}:ctx.createImageData(n,n),d=img.data;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const X=(i+.5)*2/n-1,Y=(j+.5)*2/n-1,q=1-X*X-Y*Y;if(q<=0)continue;
   const Z=sqrt(q),rx=2*X*Z,ry=2*Y*Z,rz=2*q-1,a=atan2(rx,rz),k=ry+.13*sin(3*a);
   const sh=exp(-sq((k-.13)/.24)),rim=pow(1-Z,2),red=exp(-sq((a-1.6)/.49)),blue=exp(-sq((a+1.35)/.48));
   const sky=sat(-k+.1);
   const lamp=255*(smooth(.145,.118,abs(ry+.58+rx*.21))*smooth(1.09,.75,abs(a))+.84*exp(-sq((rx+.81)/.052))+.89*exp(-sq((k-.13)/.038))+.73*exp(-sq((k-.82)/.12)));
   const o=4*(j*n+i);
   d[o]=31+lamp+100*sky+98*sh+149*red+rim*191;d[o+1]=24+lamp+139*sky+78*sh+106*blue+rim*163;d[o+2]=58+lamp+173*sky+86*sh+117*blue+rim*164;d[o+3]=255*sat(q*n*.5)
  }if(!ball.data)ctx.putImageData(img,0,0)
 }
 flare(g,x+8,y+r*.73,r*1.35,r*.61,'#03031ecc','#06082000');
 g.drawImage(ball,x-r,y-r,2*r,2*r);
 star(g,x-r*.34,y-r*.39,r*(.144+.045*sin(5*t)),4,'#ffffe8',null,0,.12,.19)
}
function rail(g,d,w=12){
 path(g,d,null,'#090723',w+8);path(g,d,null,'#4e4e74',w+2);path(g,d,null,'#91d5f6',w-2);
 g.save();g.translate(-1,-2);path(g,d,null,'#fffbea',w*.23);g.restore()
}
function pip(g,x,y,r,on,t){
 oval(g,'#18112d',x,y,r+3);oval(g,on?'#fb793d':'#4a2541',x,y,r);
 if(on){flare(g,x,y,r*3.1,r*3.1,'#ff9943ae','#ff610000');oval(g,'#fff5b5',x,y,r*.66)}
 oval(g,on?'#fff':'#934057',x-1.1,y-2.6,r*.34,r*.18)
}
function bumper(g,x,y,r,F,on){
 const H=F.hit*(on?1:.15);
 at(g,x,y,0,()=>{
  oval(g,'#0806208c',5,9,83);oval(g,metal(g,-81,163),0,1,80);oval(g,'#0c1027',0,0,70);
  oval(g,fade(g,-62,61,'#fb3038','#940627','#520d27'),0,4,64);
  oval(g,H>.33?'#fff9c4':'#ffce87',0,-2-H*7,62);
  oval(g,fade(g,-62,55,'#ff9673','#fc2337','#a2082e'),0,-5-7*H,57);
  oval(g,null,0,-6-7*H,44,44,'#ffd7af',2);
  star(g,0,-7-7*H,36,5,milk,'#b1223c',1,.47,-PI/2+F.step*.14);
  oval(g,'#fffcd773',-8,-49-H*7,25,4,null,0,-.18);
  if(H>.1)flare(g,0,-5,96,96,'#fffda75d','#ff5e2000')
 },r/80*(1-H*.057))
}
function pinArt(g,F){
 const {a,b,p,u,clock:t,hit:h,shot:s,i}=F;
 box(g,fade(g,-b,b,'#0d153e','#195ddb','#283ca3','#0e193d'),-a,-b,a*2,b*2);
 const x0=-.06*a,y0=-.065*b;
 for(let j=0;j<32;j++){
  const q=(j+t*.28)*T/32;
  line(g,j%2?'#3074de':'#90e4f040',3,x0+cos(q)*138,y0+sin(q)*138,x0+cos(q)*900,y0+sin(q)*900)
 }
 for(let side of [-1,1])at(g,0,0,0,()=>{
  const X=a-20,Y=b-14;
  for(let j=0;j<3;j++){
   const x=X-j*27;
   path(g,'M'+(x-119)+' '+(-b-40)+' Q'+(x-4)+' '+(-b+4)+' '+x+' '+(-b+106)+' V'+(Y-164)+' Q'+x+' '+(Y-85)+' '+(x-115)+' '+(Y-40)+' L92 '+(b+21),null,[cherry,milk,ice][j],j?9:35)
  }
  rail(g,'M'+(X-189)+' '+(-b-3)+' Q'+(X-32)+' '+(-b+35)+' '+(X-35)+' '+(-b+155)+' V'+(b-142)+' Q'+(X-59)+' '+(b-70)+' '+(X-187)+' '+(b+11));
  for(let j=0;j<9;j++)pip(g,X-12,-b*.59+j*b*.152,6,j<=2+F.step%8,t);
  const x=p?160:a*.7,y=-b+(p?151:107);
  bumper(g,x,y,p?84:78,F,(i+2)%2===(side===1?1:0));
  for(let j=0;j<5;j++)star(g,a*(p ? .81:.73)-j*23,b*(p ? .55:.6)+j*12,13-j,5,j%2?milk:gold,null,0,.45,t*.4);
 },side,1);
 for(let j=-4;j<=4;j++)pip(g,j*25,-b+29,7,j+5<=F.step,t);
 const arrowY=b-(p?170:78);
 for(const side of [-1,1]){
  const angle=side*(-.52+((i%2===0)===(side>0) ? .83*h:0));
  at(g,side*(p?215:285),arrowY,-angle,()=>{
   at(g,0,0,0,()=>{
    const d='M-10 -30 Q-45 0 -12 30 L149 19 Q181 1 152 -17 Z';
    g.save();g.translate(0,12);path(g,d,'#080b2e','#0f0925',8);g.restore();
    path(g,d,milk,'#971236',10);path(g,'M10 -15 L139 -8 Q158 0 139 9 L10 15 Z',cherry);
    bolt(g,-3,0,9)
   },-side,1)
  })
 }
}
function pinWords(g,F){
 const {a,b,p,hit:h}=F,[first,last]=parts(F);
 at(g,-9,p?-5:-9,-.112+.028*h,()=>{
  g.transform(1,0,-.135,1,0,0);
  const opening=F.i<2&&F.i>=0&&F.shot.words[F.i].text.length<=3;
  const radius=opening?(p?184:181):p?210:236;
  star(g,0,5,radius,13,opening?'#b01642':'#15358580',opening?milk:null,5,.65,.22+F.clock*.09);
  if(opening){
   star(g,0,5,radius*.92,13,'#ef2547',gold,4,.65,.22+F.clock*.09);
   for(let j=0;j<12;j++)at(g,0,0,j*T/12+F.clock*.32,()=>oval(g,gold,143,0,4))
  }
  const W=p?456:665;
  const a=settle(F,last);
  band(g,F,first,0,(p?-122:-88)*a,W*mix(.94,.88,a),mix(opening?196:159,p?90:68,a),'anton',a<.45?'turbo':'cream',true,0,'slide');
  band(g,F,last,0,p?53:61,W,p?195:174,'anton','turbo',true,0,'bounce')
 })
}
function pinFront(g,F){
 const {a,b,p,age,shot:s,i,clock:t}=F;
 const z=s.words[max(0,i)],phase=F.motion&&z?sat(age/max(.01,z.end-z.start)):.31;
 
 // Cross from bumper to bumper via the two flippers, away from the words.
 const pts=[[-.69,-.61],[-.59,.66],[.57,.67],[.7,-.606]],j=(i+4)%4;
 const z0=pts[j],z1=pts[(j+1)%4],q=phase;
 const x=a*mix(z0[0],z1[0],q)+(p?42:66)*sin(q*PI)*((j===0)?-1:j===2?1:0);
 const y=b*mix(z0[1],z1[1],q)+sin(PI*q)*(j===3?-51:j===1?27:-22);
 if(F.motion){
  for(let k=6;k>0;k--){
   const f=max(0,q-k*.018);
   const cx=a*mix(z0[0],z1[0],f)+(p?42:66)*sin(f*PI)*((j===0)?-1:j===2?1:0);
   const cy=b*mix(z0[1],z1[1],f)+sin(PI*f)*(j===3?-51:j===1?27:-22);
   oval(g,k%2?'#5effed54':'#fbe17470',cx,cy,(p?42:45)-k*3)
  }
 }
 chrome(g,x,y,p?46:51,t);
 if(F.hit>.21)for(let k=0;k<8;k++){let l=F.hit*(k%2?15:24),r=59+33*(1-F.hit);line(g,milk,2.4,x+r*cos(k*.78),y+r*sin(k*.78),x+(r+l)*cos(k*.78),y+(r+l)*sin(k*.78))}
}
function orbitArt(g,F){
 const {a,b,p,clock:t,hit:h,step}=F;
 box(g,fade(g,-b,b,'#ff493c','#c20e36','#640928'),-a,-b,2*a,2*b);
 const x=p?0:-a*.47,y=p?-199:-18,r=p?239:279;
 for(let j=0;j<24;j++)at(g,x,y,(j+t*.25)*T/24,()=>path(g,'M0 -140 L-30 -930 L32 -915Z','#ffe16f3c'));
 const tilt=-.45;
 at(g,x,y,tilt,()=>{
  oval(g,'#1c102c99',9,35,r+19);oval(g,metal(g,-r,r*2),0,0,r);
  oval(g,deep,0,0,r-11);oval(g,'#05526b',0,0,r-22);
  for(let i=0;i<32;i++)at(g,0,0,T*i/32,()=>{
   const q=step>i;pip(g,r-41,0,10,q,t);
   line(g,q?gold:ice,3,r-61,0,r-69,0)
  });
  const a=-.42+t*.54+F.step*.23;
  bumper(g,0,0,r-83,F,true);
  chrome(g,(r-78)*cos(a),(r-78)*sin(a),54,t)
 });
}
function orbitWords(g,F){
 const {p,a,b}=F,[one,two]=parts(F);
 const w=p?494:528,x=p?0:235,y=p?160:-6;
 at(g,x,y,-.133,()=>{
  rect(g,'#240e36',-w*.51,-137,w*1.02,301,30,milk,6);
  rect(g,'#183c64',-w*.5,-142,w,291,23,ice,3);
  for(let i=0;i<6;i++)line(g,'#09284f',3,-w*.49,-90+i*36,w*.49,-90+i*36);
  for(let i of [-1,1])for(let j of [-1,1])bolt(g,i*(w*.5-17),j*123,7);
  const j=settle(F,two);
  band(g,F,one,0,-76*j,w*.86,mix(145,72,j),'anton',j<.5?'chrome':'cream',true,0,'roll');
  band(g,F,two,0,53,w*.87,157,'anton','chrome',true,0,'stamp')
 })
}


// Prize pile. Individual plush toys roll under their neighbours and
// compress as the winch takes the weight. The lifted word stays live.
function prize(g,x,y,r,c,v,rot,mascot){
 at(g,x,y,rot,()=>{
  const pile=(a,b,w,h)=>{
   const m=stops(g.createRadialGradient(a-w*.37,b-h*.5,0,a-w*.35,b-h*.44,w*1.52),['#fff2cb',c,c,v,'#3b143a']);
   oval(g,m,a,b,w,h);
  };
  if(mascot){
   for(let d of [-1,1]){pile(54*d,-55,34,32);oval(g,v,54*d,-57,19,17)}
   pile(0,0,85,74);pile(0,19,36,26);
   oval(g,'#40132b',0,10,12,8);
  }else{
   pile(0,0,76,76);
   const p=new Path2D();p.moveTo(-33,12);p.bezierCurveTo(-15,49,22,44,33,12);draw(g,p,null,'#3f142f',6)
  }
  for(const d of [-1,1]){
   oval(g,'#311431',d*24,-10,7,13);oval(g,milk,d*24-2,-15,2.1,3);
   oval(g,'#fa496572',d*45,7,13,6)
  }
  for(let j=0;j<20;j++){
   const a=j*.15+.04;line(g,'#fff5cd85',2.1,cos(a)*70,sin(a)*65,cos(a+.049)*70,sin(a+.049)*65)
  }
 },r/80)
}
function rig(F){
 const w=F.shot.words.at(-1),q=w?F.t-w.start:0,u=max(0,q),m=F.motion,t=F.clock;
 const take=m?smooth(-.23,.58,q):.6;
 const x=sin(t*1.8)*26;
 return {x,y:(F.p?30:37)+32*sin(t*.9)-95*take,
  turn:.048*sin(t*2.7)+m*exp(-2.2*u)*sin(9*u)*.125,grip:take}
}
function liftArt(g,F){
 const {a,b,p,clock:t,hit:h}=F;
 const C=fade(g,-b,b,'#921750','#fb4070','#ff8353','#ffc964');
 box(g,C,-a,-b,a*2,b*2);
 const {x,y,turn,grip}=rig(F);
 for(let i=0;i<19;i++){
  const u=(i-9)*61+sin(t*.72)*12;box(g,i%2?'#ffcd9a27':'#ff919528',u-14,-b,29,b*2)
 }
 flare(g,0,50,a*1.27,b*1.4,'#ffec9c92','#ff693800');
 for(let d of [-1,1]){
  const X=d*(a-23);rect(g,'#600836',X-16,-b,32,b*2,12);
  rect(g,lin(g,X-9,0,X+9,0,'#ff4e70','#fff8c6','#fe724a'),X-9,-b+28,18,b*2-56,9);
  for(let j=0;j<8;j++)star(g,d*(a-79+sin(t*.46+j*74)*24),-b+j*b*.26+29,11+j%3*7,4,'#fff2cd8a',null,0,.24,.14*j)
 }
 const palette=[['#69dfd5','#017fa9'],['#ff6e73','#a70f59'],['#ffce44','#e54b2b'],['#ffb4d4','#9d337b']];
 for(let i=0;i<2;i++)for(let j=-5;j<=5;j++){
  const X=j*146+i*57+6*sin(3+t+j),z=82+9*cos(j*3),Y=b-(i?7:90)-.0002*X*X+19*cos(j*1.3+2*i)+8*sin(t+j+i)+h*10;
  if(abs(X)>a+104)continue;
  prize(g,X,Y,z,...palette[(j+8+i*2)%4],.48*sin(j*28+1.5*i)+.05*sin(t+j),(i+j)%3===0)
 }
 // Coil retracts and closes the tongs around the hanging baseline.
 at(g,x,y,turn,()=>{
  const L=-123;
  line(g,'#241131',13,0,-b-200,0,L);
  for(let j=0;j<36;j++){const v=L-j*12; if(v+y<-b-32)break;oval(g,null,0,v,12,5,'#35253f',6,-.21);oval(g,null,0,v-1,12,4,'#c7dee5',1.8,-.21)}
  for(const d of [-1,1]){
   at(g,0,L,0,()=>{
    const x=93-grip*18;
    const curve='M0 10 Q'+x+' 34 '+x+' 89 Q'+x+' 110 50 135';
    path(g,curve,null,dark,19);path(g,curve,null,'#8e98b8',14);path(g,curve,null,'#fff5cf',4);
    bolt(g,x-1,85,10)
   },d,1)
  }
  rect(g,lin(g,-44,0,44,0,'#64233b','#ff5563','#ffcc78','#eb273e','#590c31'),-43,L-42,86,69,21,dark,6);
  rect(g,metal(g,L+6,21),-53,L+6,106,21,6,dark,3);
  bolt(g,0,L-16,15)
 })
}
function liftWords(g,F){
 const {p}=F,{x,y,turn}=rig(F),[upper,lower]=parts(F);
 const a=settle(F,lower),w=p?468:755;
 at(g,x,y,turn,()=>{
  const Y=p?36:20;
  const width=mix(w*.87,w*.66,a),height=mix(133,88,a),cy=mix(5,-16,a);
  for(let d of [-1,1]){
   line(g,dark,7,d*56,-5,d*width*.3,cy-height*.34);
   line(g,'#eee8df',3,d*56,-5,d*width*.3,cy-height*.34);
   if(a>0){
    line(g,dark,7,d*width*.26,cy,d*width*.26,Y+66);
    line(g,milk,3,d*width*.26,cy,d*width*.26,Y+66)
   }
  }
  rect(g,'#a21245',-width/2,cy-height/2+11,width,height,29);
  rect(g,fade(g,cy-68,cy+53,'#01728c','#125875','#1d3255'),-width/2,cy-height/2,width,height,29,milk,6);
  for(let d of [-1,1]){bolt(g,d*(width/2-21),cy,8);oval(g,null,51*d,-29,11,26,metal(g,-55,52),6)}
  band(g,F,upper,0,cy,width-64,height*.75,'marker','flash',false,-.03,'bounce');
  band(g,F,lower,0,Y+(p?82:82),w,p?164:150,'anton','foam',true,-.018,'bounce')
 })
}
function settle(F,tail){
 const w=F.shot.words[tail[0]];
 return !w?0:F.motion?smooth(-.18,0,F.t-w.start):+(F.t>=w.start)
}


// Night Run • the projected horizon banks with the meter. No random
// particle system. Every roadside post has a position in the same lane.
function driveArt(g,F){
 const {a,b,p,clock:t,hit:h}=F;
 const horizon=b*.195,vanish=100*sin(t*1.41),rise=F.progress*52;
 box(g,fade(g,-b,b,'#100d32','#312079','#e1366b','#1a1144','#0a102c'),-a,-b,2*a,2*b);
 const r=p?202:144;
 const sy=horizon-75-rise*.27;
 flare(g,vanish,sy,r*1.84,r*1.56,'#ffb766cc','#fa584888','#ff404000');
 for(let i=0;i<34;i++){
  const y=-r+2*r*i/34,w=sqrt(max(0,r*r-y*y));
  box(g,fade(g,sy-r,sy+r,'#fff688','#ff523c','#ff335f'),vanish-w,sy+y,2*w,2*r/34*(1.15-i*.017))
 }
 const R=rng(4333);
 for(let i=0;i<109;i++){
  const x=(R()-.5)*a*2.7-t*18,y=R()*(b+horizon)-b;
  if((x-vanish)**2+(y-sy)**2<r*r)continue;
  const l=.4+R()**6*4;star(g,x,y,l,4,ice,null,0,.26)
 }
 for(let row=0;row<2;row++){
  const speed=t*(63+row*83),C=['#38236b','#120f34'][row];
  for(let j=floor((-a+speed)/27)-1;j<(a+speed)/27+2;j++){
   const x=j*27-speed,h=30+(62+71*cos(j*4.782))*(.5+.5*abs(sin(j*11)))*min(1,abs((x-vanish)/197))*(1-row*.38);
   box(g,C,x,horizon-h,29,h+7);
   if(j%7===0)box(g,C,x+11,horizon-h-32,3,35);
   for(let z=0;z<h/12;z++)for(let q=0;q<2;q++)if(sin(j*73+q*7+z*28)>.3)box(g,row?ice:gold,x+6+q*10,horizon-h+5+z*11,5,3)
  }
 }
 box(g,fade(g,horizon,b,'#1a1247','#110f2b'),-a,horizon,2*a,b-horizon);
 const road=(z)=>vanish*(1-z)+41*sin(t+z*4)*z;
 for(let j=-15;j<=15;j++)line(g,'#ff4a99',1.8,road(0),horizon,road(1)+j*117,b);
 for(let j=0;j<20;j++){
  const q=(j+t*8)%20/20,z=q**3;line(g,'#df2689',.4+3*z,-a,horizon+z*(b-horizon),a,horizon+z*(b-horizon))
 }
 const d=new Path2D();d.moveTo(vanish,horizon);
 for(const side of [-1,1])for(let i=0;i<=26;i++){const z=side<0?i/26:1-i/26;d.lineTo(road(z)+side*(9+z*352),horizon+(b-horizon)*z)}
 d.closePath();draw(g,d,'#191537',ice,3);
 for(let j=0;j<11;j++){
  const q=((j+t*6)%11)/11,z=q*q,u=(q+.041)**2,yy=x=>horizon+(b-horizon)*x;
  for(let side of [-1,1]){
   line(g,milk,1+z*10,road(z)+side*z*116,yy(z),road(u)+side*u*116,yy(u));
   const x=road(z)+side*(12+z*408);
   box(g,dark,x-4*z,yy(z)-145*z,8*z,145*z);box(g,ice,x-14*z,yy(z)-146*z,28*z,21*z)
  }
 }
 // Rear of the little arcade car, sprung independently of the vanishing point.
 at(g,p?46*sin(t*3):117*sin(t*2.35),b-(p?157:79)+h*9,.045*sin(3*t),()=>{
  flare(g,0,45,214,44,'#e1208eb8','#ff004400');
  for(let d of [-1,1])rect(g,'#09051c',d*76-18,11,36,45,9);
  path(g,'M-98 31 L-101 -9 L-77 -21 L-56 -54 L55 -54 L78 -21 L102 -7 L97 33 L75 44 H-75Z',fade(g,-54,41,'#ffe7ab','#ff346c','#650a5b'),dark,7);
  path(g,'M-64 -19 L-50 -47 L49 -47 L63 -19Z','#241653',ice,4);
  for(let y=-42;y<-21;y+=7)line(g,'#b44386',2,-47,y,47,y);
  rect(g,dark,-91,-8,182,32,5);
  for(let d of [-1,1]){
   for(let j=0;j<3;j++)box(g,j===2?gold:'#ff4261',d*58-25+j*17,0,14,13);
   flare(g,d*57,6,59,25,'#ff9b816d','#e9004800')
  }
  rect(g,'#f9d984',-23,5,46,15,2);line(g,'#f37dbe',3,-85,32,85,32);
 },p?1.12:.9)
}
function driveWords(g,F){
 const [first,last]=parts(F),q=settle(F,last),Y=F.p?-132:-90,W=F.p?537:887;
 const lead=first.length>=4?first.slice(0,-2):first,rest=first.slice(lead.length);
 if(rest.length&&F.i>=rest[0]){
  band(g,F,lead,0,Y-93,W*.72,70,'jersey','mint',true,0,'slide');
  band(g,F,rest,0,Y-28,W*.69,74,'jersey','mint',true,0,'slide')
 }else band(g,F,first,0,Y-70*q,W*.94,mix(F.p?159:135,70,q),'jersey','mint',true,0,'slide');
 band(g,F,last,0,Y+(F.p?86:46),W,F.p?141:125,'jersey','dot',true,0,'roll');
 // Raster scan coarsens only the lit type bank.
 for(let y=Y-145;y<Y+147;y+=7)box(g,'#11092c42',-F.a,y,F.a*2,1.35)
}


// A translucent pressed record. A fixed reflection travels over moving
// grooves, while the stylus advances with each onset.
function discArt(g,F){
 const {a,b,p,clock:t,shot:s,i,hit:h}=F;
 box(g,fade(g,-b,b,'#f9e3ac','#fff0cf','#eac18b'),-a,-b,a*2,b*2);
 for(let i=0;i<19;i++)line(g,'#bd53162d',1,-a,-b+61*i,a,-b+61*i-296);
 const r=p?360:352,x=p?-11:-a*.56,y=p?-b*.57:25;
 flare(g,x+21,y+35,r*1.15,r*1.12,'#872122af','#91233194','#8f0d1500');
 oval(g,'#530e2c',x+3,y+10,r);
 oval(g,fade(g,y-r,y+r,'#f43835','#8e0e28','#e81f32','#8f0c1a'),x,y,r,r,'#781830',7);
 at(g,x,y,0,()=>{
  const col=stops(g.createRadialGradient(0,0,r*.39,0,0,r),['#fa4a27','#a0062f','#fe2c38','#940519','#ec3028','#8e0724','#f62929']);
  oval(g,col,0,0,r-9);
  const a=t*3.68;
  for(let k=0;k<105;k++){
   let l=128+k*2.06;oval(g,null,1.6*cos(a),1.6*sin(a),l,l,k%21===0?'#41061799':k%4?'#ffcd8145':'#57042f87',k%21===0?2.9:.77)
  }
  for(let j=0;j<6;j++){
   let a=t*.043+j*PI/3-.5;
   const P=new Path2D();P.moveTo(0,0);P.arc(0,0,r-3,a,a+(j%2 ? .13:.33));P.closePath();
   draw(g,P,lin(g,r*cos(a),r*sin(a),r*cos(a+.33),r*sin(a+.33),'#ffdfb000','#ffefc25c','#ffedd200'))
  }
  at(g,0,0,a,()=>{
   oval(g,deep,0,0,126);oval(g,milk,0,0,115);
   for(let i=0;i<12;i++)at(g,0,0,T*i/12,()=>star(g,91,0,12,5,'#dc263d',null,0,.4));
   oval(g,cherry,0,0,64);star(g,0,0,50,5,milk,null,0,.45);
  });
  bolt(g,0,0,14)
 });
 // Pivot, lift, counterweight and cartridge.
 const ax=x+(p?245:333),ay=y-(p?182:201);
 at(g,ax,ay,.28+.28*F.progress+.05*h,()=>{
  oval(g,'#44122866',4,7,49);oval(g,metal(g,-47,94),0,0,44);
  line(g,'#5c283584',16,9,1,1,192,-45,248);line(g,dark,15,0,0,-8,188,-52,245);
  line(g,'#b3c2ca',10,0,0,-8,188,-52,245);line(g,'#ffffff',3,-3,0,-12,188,-56,245);
  rect(g,'#21152e',-18,-80,36,65,6);bolt(g,0,0,22);
  at(g,-50,243,.74,()=>{rect(g,dark,-19,-25,38,61,6);rect(g,milk,-13,-22,26,34,4);box(g,cherry,-15,17,30,19)})
 });
}
function discWords(g,F){
 const [one,two]=parts(F),v=settle(F,two),x=F.p?0:F.a*.515,y=F.p?242:26,w=F.p?494:435;
 const angle=-.092+.015*sin(F.clock*2);
 at(g,x,y,angle,()=>{
  band(g,F,one,0,-126*v,w*.88,mix(145,82,v),'bodoni','ink',true,0,'rise');
  band(g,F,two,0,44,w*.91,213,'pinyon','red',false,-.04,'rise');
  if(v>.51){
   const q=F.motion?sat(F.age*2.3):1;
   path(g,'M-137 181 Q'+(-82+q*116)+' 151 '+(-134+q*290)+' '+(179-28*q),null,'#db1a26',4);
   star(g,151,-206,18+F.hit*6,4,'#de1927',null,0,.18)
  }
 })
}


function fruit(g,x,y,r,n){
 at(g,x,y,-.09,()=>{
  if(n%3===0){
   path(g,'M-27 21 Q-24 -10 18 -53 Q50 -29 34 27',null,'#47213e',6);
   path(g,'M15 -49 Q-14 -73 -51 -38 Q-30 -19 15 -49Z','#198354','#06414d',4);
   for(let d of [-1,1]){
    let cx=d*28,cy=d*5+19;
    oval(g,'#d3904e',cx,cy+6,32,31);
    oval(g,stops(g.createRadialGradient(cx-9,cy-15,0,cx-7,cy-13,43),['#ffbb8e','#ff392c','#c70b29','#660d31']),cx,cy,32,30);
    oval(g,'#fff2d6',cx-11,cy-11,9,5,null,0,-.7);
   }
  }else if(n%3===1){
   path(g,'M-58 -6 Q-55 -53 5 -46 Q41 -41 54 -14 Q74 -12 54 3 Q45 44 -15 43 Q-42 41 -58 12 Q-75 7 -58 -6',fade(g,-46,46,'#fff5b4','#ffc915','#db6312'),'#b44520',4);
   oval(g,milk,-11,-29,25,5,null,0,-.09)
  }else star(g,0,0,64,5,fade(g,-55,55,'#fff5d5',gold,'#f77d14'),'#b34325',5,.5,-1.6)
 },r/65)
}
function reelArt(g,F){
 const {a,b,p,i,hit:h,clock:t}=F;
 box(g,fade(g,-b,b,'#510a3b','#e42634','#730c2c','#180d31'),-a,-b,a*2,b*2);
 const W=p?510:899,H=p?770:379;
 for(let j=0;j<20;j++){
  const y=-b+j*60;
  line(g,'#f353502e',16,-a,y,a,y-290)
 }
 rect(g,metal(g,-H/2-55,H+110),-W/2-42,-H/2-56,W+84,H+112,68,dark,6);
 rect(g,fade(g,-H/2,H/2,'#9b0622','#f64530','#7a0a23'),-W/2-28,-H/2-42,W+56,H+84,53,'#722139',4);
 rect(g,'#200f24',-W/2,-H/2,W,H,30,'#ffb74a',6);
 for(let d of [-1,1]){
  for(let j=0;j<15;j++){
   const x=(j-7)*(W-58)/14;pip(g,x,(H/2+21)*d,8,(j+i+F.idx)%4!==2,t)
  }
  for(let j=-1;j<=1;j++)fruit(g,107*j,(H/2+(p?99:75))*d,32+h*7,j+1)
 }
}
function reelWords(g,F){
 const {i,p,age,shot:s,hit:h}=F;
 const width=p?472:283,height=p?235:349;
 for(let j=0;j<3;j++){
  const idx=max(0,i-2)+j;
  const x=p?0:(j-1)*294,y=p?(j-1)*248:0;
  at(g,x,y,0,()=>{
   const base=fade(g,-height/2,height/2,'#60293a','#ebaf68','#fff3c9','#fffbea','#ffedb9','#d3a05f','#773d3f');
   const r=rect(g,base,-width/2,-height/2,width,height,18);
   g.save();g.clip(r);
   const v=idx===i ? .145*(1-spring(age/.42))*F.motion:0;
   for(let row=-2;row<=2;row++){
    const yp=(row-v)*height*.55;
    line(g,'#69283b4f',2,-width/2,yp-height*.27,width/2,yp-height*.27);
    if(!row&&idx<=i){
     const is=idx===i;
     if(is)rect(g,'#ffaf512e',-width/2,yp-height*.25,width,height*.5,12,'#fc6448',4);
     band(g,F,[idx],0,yp,width*.88,height*.42,'anton',is?'reel':'ink',true,0,'roll')
    }else if(abs(yp)<height*.77)fruit(g,0,yp,min(height*.197,61),abs(row*4+j+s.index+(idx>i?i:0)))
   }
   box(g,'#ffffff3b',-width/2,-height*.34,width,height*.08);
   box(g,lin(g,-width/2,0,width/2,0,'#65143566','#fc854000','#ffd87500','#791f362a'),-width*.5,-height*.5,width,height);
   g.restore();
   if(idx===i)for(let d of [-1,1])path(g,'M'+d*width*.5+' -15 L'+d*(width*.5-17)+' 0 L'+d*width*.5+' 15Z',cherry)
  });
  
 }
}


// Gas-discharge tubing and a broken reflection on the pavement.
function tube(g,d,c,lineWidth){
 for(let q=0;q<3;q++){
  g.save();g.globalAlpha=q===0 ? .135:q===1 ? .36:.91;g.shadowBlur=q===2?0:g.canvas.height*(q ? .02:.046);
  g.shadowColor=c;path(g,d,null,c,lineWidth*[4.6,2.1,1][q]);g.restore()
 }
 path(g,d,null,'#fff5d8',lineWidth*.31)
}
function neonArt(g,F){
 const {a,b,p,hit:h,clock:t}=F;
 box(g,fade(g,-b,b,'#070d26','#1e163e','#321334','#080923'),-a,-b,a*2,b*2);
 const R=rng(317);
 for(let j=0;j<64;j++){
  const x=(R()-.5)*a*2.7+.036*a*t,y=(R()*1.7-.85)*b,r=2+R()**3*29;
  if(abs(x)<a*.54&&abs(y)<b*.58)continue;
  const c=[ice,'#fa3076','#ffce74','#584ffe'][j%4];
  flare(g,x,y,r*2,r*2,c+'48',c+'00');oval(g,c+'42',x,y,r)
 }
 const lower=p?299:160;
 flare(g,-127,-106,571,441,'#cd175572','#77134600');
 at(g,0,p?-107:-47,.065,()=>{
  for(let d of [-1,1]){
   const x=d*(p?235:351);
   line(g,'#09051b',9,x,-b*1.35,x,-105);
   const D='M'+x+' '+(-b*1.34)+' V-141';path(g,D,null,'#645483',2)
  }
  const r=p?265:411;
  const back='M'+(-r+40)+' -134 H'+(r-40)+' Q'+r+' -134 '+r+' -94 V78 Q'+r+' 128 '+(r-49)+' 128 H'+(-r+44)+' Q'+(-r)+' 128 '+(-r)+' 75 V-94 Q'+(-r)+' -134 '+(-r+40)+' -134';
  path(g,back,'#0c0c2be3','#081022',24);tube(g,back,'#14dffb',6);
  for(let d of [-1,1])for(let i=0;i<4;i++){const x=d*(r-46),y=-81+i*51;oval(g,'#11112e',x,y,9);oval(g,F.step>i?milk:cherry,x,y,4.6)}
 });
 const heart='M0 85 C-169 -26 -51 -118 0 -50 C51 -118 167 -28 0 85Z';
 at(g,p?159:a*.58,p?-273:-182,.218+.023*sin(t*3),()=>{
  path(g,heart,'#300924','#0a091a',21);tube(g,heart,'#fd254b',10)
 },.76+.15*h+.05*sin(3*t));
 const y=lower;
 box(g,fade(g,y,b,'#0c0b27','#141330','#080a1b'),-a,y,a*2,b-y);
 for(let i=0;i<274;i++){
  const v=R(),x=(R()-.5)*(p?420:798),l=R()**2*71+2;
  const c=['#ff3e80','#44effe','#ffdfab'][i%3];
  box(g,c+(v>.6?'33':'6f'),x+11*sin(t*4+v*45),y+v**1.25*(b-y),l*(v+.44),.6+R()*3)
 }
 for(let i=0;i<89;i++){
  const x=(R()-.5)*2*a,y=(R()*b*2+t*400)%(b*2)-b;
  line(g,'#b1e6fa33',1,x,y,x-5,y+R()*21)
 }
}
function neonWords(g,F){
 const {a,b,p,t,shot:s}=F,[first,last]=parts(F),q=settle(F,last);
 at(g,0,p?-107:-47,.065,()=>{
  band(g,F,first,0,-76*q,p?396:630,mix(134,61,q),'anton','mint',true,0,'slide');
  band(g,F,last,0,34,p?369:619,132,'marker','tube',false,-.068,'rise')
 });
 // The same layout is sampled for the wet ground, never a prewritten word.
 const y=p?299:160;
 g.save();g.globalAlpha=.34;
 at(g,8*sin(F.clock*3),y+(p?76:49),-.03,()=>{
  band(g,F,F.i>=last[0]?last:first,0,0,p?394:604,138,'marker','#ff4272',false,-.036)
 },1,-.41);g.restore()
}


function coin(g,x,y,r,t){
 at(g,x,y,t*.24,()=>{
  const q=.19+.81*abs(cos(t)),w=59*q;
  for(let i=11;i>0;i-=3)oval(g,i%2?'#78312b':'#c05c24',i,6,w,59);
  oval(g,fade(g,-62,61,'#ffe886','#ffc12f','#c33c14'),0,0,w,59,'#ffec99',3);
  oval(g,null,0,0,w*.8,47,'#923217',3);oval(g,null,0,-2,w*.78,46,'#fff5b0',3);
  at(g,0,0,0,()=>{star(g,2,4,36,5,'#893315',null,0,.52,-1.54);star(g,0,0,35,5,'#fff19c',null,0,.52,-1.54)},q,1)
 },r/62)
}
function payArt(g,F){
 const {a,b,p,clock:t,hit:h}=F;
 box(g,fade(g,-b,b,'#09434e','#03ad99','#065466'),-a,-b,a*2,b*2);
 const R=rng(411);
 for(let k=0;k<34;k++){
  const y=(R()*b*2+t*(105+R()*161))%(2*b+185)-b-93;
  const x=(R()-.5)*a*2.35;
  coin(g,x,y,29+R()*52,t*2.71+k*7)
 }
 for(let d of [-1,1])at(g,-d*a*.79,-b*.1,d*.26,()=>{
  box(g,'#0e122c66',-48,-b*1.35,145,b*2.7);box(g,d>0?'#f55740':'#ffc95e',-56,-b*1.35,145,b*2.7);
  for(let j=0;j<21;j++){
   const y=((j*74+t*62)%(b*2.7))-b*1.35;
   star(g,11,y,26,6,'#a72a35',null,0,.46,.36);
   oval(g,deep,-52,y,9);oval(g,deep,88,y,9)
  }
 });
}
function payWords(g,F){
 const {p,hit:h,shot:s,i,clock:t}=F,[first,last]=parts(F),settled=settle(F,last);
 const w=p?453:765,H=p?633:407,L=-w/2,R=w/2,Y=-H/2;
 const angle=-.089+.024*sin(2*t)-.036*h;
 at(g,0,(-13+6*sin(3*t))+16*h,angle,()=>{
  rect(g,'#06142b6e',L+17,Y+24,w,H,11);
  const a=new Path2D();a.moveTo(L,Y);a.lineTo(R,Y);
  for(let j=0;j<17;j++)a.arc(R,Y+(j+.5)*H/17,6,-PI/2,-1.5*PI,true);
  a.lineTo(R,-Y);a.lineTo(L,-Y);
  for(let j=16;j>=0;j--)a.arc(L,Y+(j+.5)*H/17,6,PI/2,-PI/2,true);
  a.closePath();draw(g,a,lin(g,L,Y,R,-Y,'#eeac70','#fff5cd','#ffebb5','#ffdb95'));
  const clr='#ab2426';
  rect(g,null,L+21,Y+17,w-42,H-34,14,clr,4);
  rect(g,null,L+28,Y+24,w-56,H-48,11,clr,1.7);
  for(let j=0;j<13;j++){
   const x=(j-6)*(w-118)/12;
   star(g,x,Y+58,9+(j===6?8:0),5,clr,null,0,.47,-PI/2)
  }
  line(g,clr,3,L+43,Y+85,R-43,Y+85);
  const hist=[...s.memory,s.words.slice(0,i+1).map(w=>[w.start-s.start,w.text.length])];
  // Each punched cluster encodes a phrase. Onset position and word length
  // form the barcode. The last group prints itself as you watch.
  const v=-Y-66,bw=(w-96)/max(1,hist.length);
  for(let k=0;k<hist.length;k++){
   const bars=hist[k],x=L+48+k*bw;
   for(let j=0;j<bars.length;j++){
    const [moment,length]=bars[j],xx=x+sat(moment/4)*(bw-7);
    box(g,clr,xx,v-11,min(7,bw/7,1.4+length*.77),24);
    if(k===hist.length-1)box(g,'#371336',xx,v-14,2,31)
   }
  }
  for(let x=L+42;x<R-40;x+=13)line(g,clr,2,x,v-29,x+6,v-29);
  band(g,F,first,0,-(p?127:57)*settled,w*.77,mix(p?182:136,p?106:57,settled),'anton','ink',true,0,'stamp');
  band(g,F,last,0,p?58:35,w*.82,p?243:131,'anton','stamp',true,-.015,'stamp');
  if(i>=0)coin(g,R-19,-Y-50,57+9*h,t*.81+3.1)
 });
}

function art(g,F){
 switch(F.shot.kind){
 case 'pin':return pinArt(g,F);
 case 'orbit':return orbitArt(g,F);
 case 'lift':return liftArt(g,F);
 case 'drive':return driveArt(g,F);
 case 'disc':return discArt(g,F);
 case 'reel':return reelArt(g,F);
 case 'neon':return neonArt(g,F);
 case 'pay':return payArt(g,F)
 }
}
function lyrics(g,F){
 switch(F.shot.kind){
 case 'pin':return pinWords(g,F);
 case 'orbit':return orbitWords(g,F);
 case 'lift':return liftWords(g,F);
 case 'drive':return driveWords(g,F);
 case 'disc':return discWords(g,F);
 case 'reel':return reelWords(g,F);
 case 'neon':return neonWords(g,F);
 case 'pay':return payWords(g,F)
 }
}
function view(cv,shots,t,opts={}){
 const F=frame(cv,shots,t,opts.still),g=cv.getContext('2d');
 painted.length=0;g.save();g.translate(cv.width/2,cv.height/2);g.scale(F.s,F.s);
 g.lineCap='round';g.lineJoin='round';
 art(g,F);if(!opts.hide)lyrics(g,F);
 if(F.shot.kind==='pin')pinFront(g,F);
 if(!opts.still&&F.wipe){
  const u=F.wipe,k=F.shot.kind;
  // Only spend actual rests. Let the machine we are leaving own the cut.
  if(k==='neon'||k==='lift'){
   const n=k==='neon'?2:12,H=F.b*2/n;
   for(let j=0;j<n;j++){
    const yc=-F.b+(j+.5)*H;
    box(g,dark,-F.a,yc-u*H/2,2*F.a,H*u+.5);
    box(g,k==='lift'?milk:ice,-F.a,yc+u*H/2-2,2*F.a,2)
   }
  }else if(k==='disc'||k==='orbit'){
   const radius=1.38*(F.a+F.b)*u;
   const x=F.p?0:-F.a*.5,y=F.p?-.41*F.b:0;
   oval(g,k==='disc'?milk:'#115688',x,y,radius);
   oval(g,cherry,x,y,radius*.92);
   star(g,x,y,radius*.55,5,milk,null,0,.46,1.3*u)
  }else for(let i=0;i<7;i++){
   const h=F.b*2/7;
   const width=2*F.a*smooth(i*.043,.74+i*.043,u);
   box(g,i%2?cherry:'#f74a43',i%2?F.a-width:-F.a,i*h-F.b-.4,width,h+1)
  }
 }
 g.restore();return {cue:F.idx,word:F.i,progress:F.progress,painted:painted.slice(),kind:F.shot.kind}
}
return {view,frame,art,lyrics,cues,direct,metrics,names}
}
if(typeof module!=='undefined'&&module.exports)module.exports=FreePlay;
