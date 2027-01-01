// Last service. The street is out of focus. Everything on this side of the glass is sharp.
(function () {
  "use strict";
  Show.system(Heartbroken.environment({
    id: "night-bus", at: [-.3,.2,.3,-.25,-.85,-.6,.8], variants: 3,
    build(kit, identity) {
      const {sin, cos, PI, floor, min, max} = Math;
      const frac = x => x - floor(x), clamp = n => min(1,max(0,n));
      const route = kit.variant, dice = kit.random(0);
      const [ink, dusk, neon, flame, red, frost] = [
        ["#03091a","#145877","#00cafa","#ff9c46","#ff3027","#cbf9ff"],
        ["#080e21","#4b436a","#6d94ff","#ffac4f","#ff3c22","#ffeada"],
        ["#110b20","#63304e","#00d8cd","#fd804a","#ff1542","#ccffea"],
      ][route];
      const offset = dice(), speed = (.8 + dice()*.45) * [1,1.18,1.38][route];
      const flip = dice() < .5, tint = dice() < .4 ? flame : frost;
      let scene;

      function sheet(w,h,k,paint) {
        const c = kit.board(Math.ceil(w*k),Math.ceil(h*k)), g = c.getContext("2d");
        g.scale(c.width/w,c.height/h);
        paint(g);
        return c;
      }
      function ramp(f, ...colors) {
        colors.forEach((v,i) => f.addColorStop(i/(colors.length-1),v));
        return f;
      }
      function rect(g,c,x,y,w,h) { g.fillStyle=c; g.fillRect(x,y,w,h); }
      function trace(g,c,x,y,u,v,d) {
        g.strokeStyle=c; g.lineWidth=d; g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
      }
      function glow(g,x,y,w,h,c,a,ring=false) {
        g.save(); g.translate(x,y); g.scale(w,h); g.globalAlpha*=a;
        const f=g.createRadialGradient(0,0,0,0,0,1);
        if (ring) {
          f.addColorStop(0,c+"bb"); f.addColorStop(.63,c+"8e");
          f.addColorStop(.8,c+"cd"); f.addColorStop(.93,c+"27");
        } else {
          f.addColorStop(0,c); f.addColorStop(.17,c+"97"); f.addColorStop(.5,c+"32");
        }
        f.addColorStop(1,c+"00"); rect(g,f,-1,-1,2,2); g.restore();
      }
      function lamp(g,x,y,r,c,a=1) {
        glow(g,x,y,r*5,r*4,c,.72*a);
        glow(g,x,y,r,r*.91,c,a,true);
        glow(g,x,y,r*.54,r*.5,"#fffbea",a*.86);
      }
      // Lower-frequency strips repeat beyond the window seal. They have independent speeds.
      function skyline(g,W,H,r) {
        const y=H*.65;
        rect(g,ramp(g.createLinearGradient(0,0,0,H),ink,dusk,"#10263d",ink),0,0,W,H);
        g.globalCompositeOperation="lighter";
        glow(g,W*.37,y,W*.36,H*.59,neon,.67); glow(g,W*.81,y,W*.19,H*.4,red,.49);
        if (route!==2) {
          for(let x=0;x<W;) {
            const w=32+r()*120,h=H*(.04+r()**2*(route ? .22 : .54)),top=y-h;
            g.globalCompositeOperation="source-over";
            rect(g,"#040924bb",x,top,w,h);
            rect(g,"#06132391",x+w*.1,top-12,w*.37,12);
            trace(g,"#04102eaa",x+w*.46,top,x+w*.46,top-48,4);
            g.globalCompositeOperation="lighter";
            if(h>.3*H) lamp(g,x+w*.46,top-48,5,red);
            const col=r()<.5 ? neon : flame;
            for(let j=top+17;j<y;j+=23) {
              const strength=.12+r()*.4;
              for(let i=x+9;i<x+w-9;i+=19) if(r()<.4) {
                glow(g,i,j,11,8,col,strength,true);
                if(r()<.16) glow(g,i,j,33,28,col,.3);
              }
            }
            if(h>.32*H && r()>.45) {
              const c=r()>.45 ? red : neon;
              glow(g,x+10,top+h*.49,30,h*.69,c,.39);
              for(let j=top+8;j<y-25;j+=27) glow(g,x+10,j,9,15,c,.8,true);
            }
            x+=w+1+r()*8;
          }
          if(route===1) {
            // A suspension bridge punctuated by two aircraft lights.
            const cable=x=>H*(.55-.42*cos(PI*2*x/W)**4);
            g.globalCompositeOperation="source-over";
            rect(g,"#0a0c1a",0,H*.59,W,H*.035);
            for(let x=0;x<W;x+=W/56) {
              trace(g,"#0c1027ce",x,cable(x),x,H*.61,3);
              trace(g,"#0a0d21",x,cable(x),x+W/56,cable(x+W/56),7);
              glow(g,x,cable(x),10,10,flame,.97,true);
            }
            for(let x of [0,W/2,W]) {
              rect(g,"#060a16",x-18,H*.087,36,H*.61);
              rect(g,"#ac5b324a",x-18,H*.087,6,H*.61);
              g.globalCompositeOperation="lighter"; lamp(g,x,H*.088,20,red);
              g.globalCompositeOperation="source-over";
            }
          }
        } else {
          // Ribbed tunnel lining, two fluorescent bands and a recessed service passage.
          g.globalCompositeOperation="source-over";
          for(let x=0;x<W+H*.28;x+=W/18) {
            g.beginPath(); g.moveTo(x-H*.25,0); g.quadraticCurveTo(x,H*.14,x,H*.5);
            g.lineTo(x,H*.72); g.strokeStyle="#070712cc"; g.lineWidth=17; g.stroke();
            rect(g,"#e5989d5a",x-11,H*.35,3,H*.32);
          }
          rect(g,"#13061e",0,H*.37,W,H*.072); rect(g,"#390b1d",0,H*.56,W,H*.032);
          rect(g,"#060b18",W*.3,H*.24,W*.21,H*.47);
          rect(g,"#21545e",W*.32,H*.29,W*.17,H*.4);
          rect(g,"#061321",W*.34,H*.31,W*.15,H*.4);
          g.globalCompositeOperation="lighter";
          glow(g,W*.385,H*.28,W*.31,H*.5,neon,.8);
          for(let i=0;i<10;i++) {
            const x=W*(i+.5)/10;
            glow(g,x,H*.16,W*.106,H*.15,flame,.76);
            glow(g,x,H*.16,W*.05,H*.018,flame,1,true);
            glow(g,x,H*.16,W*.045,H*.008,"#fffac5",1,true);
            if(i!==3&&i!==4) glow(g,x,H*.56,W*.12,H*.024,red,.77);
          }
        }
        g.globalCompositeOperation="source-over";
        rect(g,ramp(g.createLinearGradient(0,y,0,H),"#0d1c30",ink,"#020611"),0,y,W,H-y);
        rect(g,ramp(g.createLinearGradient(0,y-H*.37,0,y+H*.09),"#183a6200","#18375d21",dusk+"73","#05122a00"),0,y-H*.37,W,H*.46);
        if(route===2) {
          rect(g,"#130818",0,0,22,y);
          rect(g,"#130818",W-22,0,22,y);
        }
        g.globalCompositeOperation="lighter";
        for(let i=0;i<72;i++) {
          const x=r()*W, c=[flame,neon,red,frost][i%4], rad=3+r()**2*21;
          lamp(g,x,y-9-r()*.11*H,rad,c,.2+r()*.55);
          glow(g,x,y+.09*H,rad*1.7,.22*H,c,.22);
        }
      }
      function street(g,W,H,r) {
        const y=H*.68;
        for(let j=0;j<4;j++) {
          const x=(j+.4+r()*.2)*W/4, u=x+54, h=H*(.16+r()*.21);
          const c=j===1 ? neon : flame;
          g.globalCompositeOperation="source-over";
          if(route!==2) {
            trace(g,"#041021ed",x,y,x,h+40,13);
            trace(g,"#041021ed",x,h+42,u,h,11);
          } else rect(g,"#14091d",x-24,0,50,y);
          g.globalCompositeOperation="lighter";
          lamp(g,u,h,24+r()*19,c); glow(g,u,h,216,6,c,.62);
          glow(g,u,h+H*.23,85,H*.39,c,.35);
          glow(g,u,y+H*.13,57,H*.23,c,.33);
          if(j===2) for(let d=0;d<3;d++) lamp(g,x+13,h+96+d*38,14,d ? red : neon,d ? .18 : .92);
        }
        const n=W>H?13:8;
        for(let i=0;i<n;i++) {
          const x=(i+.11+r()*.76)*W/n, c=r()>.29 ? red : frost;
          const a=.33+r()*.53, s=11+r()**1.5*27, v=y+(r()-.28)*.089*H;
          g.globalCompositeOperation="source-over";
          glow(g,x,v-7,s*4.6,s*2.9,"#010518",.96);
          glow(g,x,v+s*.68,s*2.6,s*.62,"#010518",.81);
          g.globalCompositeOperation="lighter";
          glow(g,x,v,s*3.2,s*.32,c,.5*a);
          glow(g,x,v-1.08*s,s*1.19,s*.21,c,.57*a,true);
          for(const pos of [x-s,x+s]) {
            lamp(g,pos,v,s*(.42+.41*r()),c,a);
            glow(g,pos,v+H*.126,s*1.18,H*.172,c,a*.63);
            for(let j=0;j<18;j++) glow(g,pos+(r()-.5)*s,v+20+r()*H*.21,4+r()*s,2+r()*9,c,r()*.34);
          }
        }
      }

      function lens(k) {
        const r=kit.random(52+k);
        return sheet(80,108,1,g=>{
          g.translate(40,54); g.rotate((r()-.5)*.49);
          g.beginPath(); g.moveTo(0,32); g.bezierCurveTo(-31,34,-34,3,-23,-15);
          g.bezierCurveTo(-9,-32-r()*20,12,-40-r()*13,24,-15);
          g.bezierCurveTo(35,12,23,33,0,32); g.closePath();
          g.lineWidth=6; g.strokeStyle="#07142d87"; g.stroke();
          g.lineWidth=1.6; g.strokeStyle="#bbfaffb8"; g.stroke(); g.clip();
          rect(g,ramp(g.createLinearGradient(0,-37,0,33),"#d0efffb6","#12335569","#02071a90",
            "#03091beb","#21577ed4","#affaee86","#091a2bec"),-40,-54,80,108);
          g.globalCompositeOperation="lighter";
          glow(g,-6,19,30,7,frost,.56); glow(g,9,-26,15,4,frost,.84);
          for(let j=0;j<7;j++) glow(g,r()*38-21,r()*16+5,2+r()*6,1+r()*6,j%3?frost:flame,.56,true);
          rect(g,"#f7ffff",11,-25,4,3);
        });
      }
      function makeGlass(W,H,drops) {
        const r=kit.random(81);
        return sheet(W,H,1,g=>{
          for(let j=0;j<4200;j++) {
            const x=r()*W,y=r()*H,d=j<430 ? 4+r()**3*16 : 1+r()**5*5;
            g.globalAlpha=(.4+r()*.58)*(.6+.4*Math.abs(2*x/W-1));
            const h=d*(1.15+r()*.42);
            g.drawImage(drops[j%5],x-d,y-h,d*2,h*2);
            if(j>=430) rect(g,"#b7eeffa1",x,y,d*.46,.75);
          }
        });
      }
      function run(k,drop) {
        const r=kit.random(90+k);
        return sheet(78,364,1,g=>{
          g.lineCap="round";
          const a=r()*5, x=y=>39+6*sin(.047*y+a)+1.4*sin(y*.22)+5*cos(.021*y);
          g.beginPath();
          for(let y=0;y<=316;y+=4) g.lineTo(x(y),y);
          g.lineWidth=11; g.strokeStyle=ramp(g.createLinearGradient(0,0,0,314),"#00132d00","#020c2474"); g.stroke();
          g.lineWidth=1.6; g.strokeStyle=ramp(g.createLinearGradient(0,0,0,314),"#dcf7ff00","#e0f7ff92"); g.stroke();
          for(let j=0;j<20;j++) {
            const y=20+280*r(),d=(1+r()*6)*y/250;
            g.drawImage(drop,x(y)-d,y-d*1.7,d*2,d*3.4);
          }
          g.drawImage(drop,x(316)-23,276,46,74);
        });
      }
      function breath(g) {
        const r=kit.random(380);
        glow(g,272,253,273,240,frost,.54); glow(g,217,274,170,159,frost,.22);
        // A fingertip starts a heart in the mist. The other half has run.
        g.translate(260,240); g.rotate(-.27); g.lineCap="round";
        for(let half=0;half<2;half++) {
          g.beginPath();
          if(!half) {
            g.moveTo(-2,-24); g.bezierCurveTo(-47,-143,-154,-79,-114,-8);
            g.quadraticCurveTo(-96,33,7,111);
          } else {
            g.moveTo(6,-33);g.bezierCurveTo(37,-123,146,-112,113,-32);
            g.quadraticCurveTo(107,-13,70,21);
          }
          g.globalCompositeOperation="destination-out";
          g.strokeStyle=half ? "#00000071" : "#000000d8"; g.lineWidth=26; g.stroke();
          for(let j=0;j<24;j++) {
            g.save(); g.translate(20*r()-10,24*r()-12); g.strokeStyle="#00000061"; g.lineWidth=.2+r()*1.8; g.stroke(); g.restore();
          }
          g.globalCompositeOperation="source-over";
          g.save(); g.translate(-3,13); g.lineWidth=1.4; g.strokeStyle="#ebffff50"; g.stroke(); g.restore();
        }
      }
      function inside(g,W,H) {
        const thick=W*.044;
        g.save(); g.translate(W*.966,0); g.transform(1,0,-.061,1,0,0);
        rect(g,ramp(g.createLinearGradient(-thick,0,thick,0),"#00000b00","#010418ed","#041123","#010619"),-thick,0,thick*2,H);
        rect(g,"#040816",thick,0,W*.4,H); rect(g,"#76abc35e",-thick*.42,0,3,H);
        for(let i=1;i<6;i++) for(let y=0;y<H;y+=11)
          rect(g,"#00091ccd",-thick*.52-i*10,y,6-i,6-i);
        // A chrome grab rail picks up the overhead strips.
        rect(g,ramp(g.createLinearGradient(0,0,32,0),"#150d12","#713628","#fdb66f","#7a3928","#2b1624","#080f23"),0,0,32,H);
        rect(g,ramp(g.createLinearGradient(0,0,0,H),"#0105158d","#04061837","#020219bf","#03071556","#010418bd"),0,0,32,H);
        rect(g,"#060b19",-4,H*.21,41,39); rect(g,"#8effff59",-3,H*.21,39,2);
        g.restore();
        g.save(); g.transform(1,-.034,0,1,0,0);
        rect(g,"#010513",0,0,W,H*.035);
        rect(g,"#90c7dc40",0,H*.037,W,2);
        rect(g,"#020614",0,H*.977,W,H*.1); rect(g,"#80b7cc44",0,H*.976,W,2);
        rect(g,"#0310288f",0,H*.96,W,12);
        g.restore();
        g.save(); g.transform(1,.092,.01,1,0,0);
        glow(g,W*.24,H*.056,W*.39,55,tint,.19);
        rect(g,"#cef7ff1d",W*.037,H*.046,W*.374,12);
        rect(g,"#ceeeff36",W*.039,H*.046,W*.37,3);
        rect(g,"#cef7ff20",W*.038,H*.071,W*.373,5);
        g.restore();
        const shade=g.createRadialGradient(.5*W,.5*H,.26*min(W,H),.5*W,.5*H,.57*max(W,H));
        rect(g,ramp(shade,"#02041600","#0104140c","#010313a8"),0,0,W,H);
      }
      function prepare(W,H) {
        const drops=Array.from({length:5},(_,i)=>lens(i)),r=kit.random(301);
        const sky=sheet(W*1.5,H,.34,g=>skyline(g,W*1.5,H,kit.random(4)));
        const lane=sheet(W*1.5,H,.38,g=>street(g,W*1.5,H,kit.random(5)));
        const beams=[frost,flame,red].map(c=>sheet(460,340,.55,g=>{
          g.globalCompositeOperation="lighter";
          lamp(g,174,90,44,c); lamp(g,286,90,41,c);
          glow(g,230,90,230,8,c,.77); glow(g,230,145,200,125,c,.29);
          for(const x of [174,286]) glow(g,x,225,48,114,c,.62);
        }));
        return { W,H,sky,lane,beams, glass:makeGlass(W,H,drops), mist:sheet(540,494,1,breath),
          trim:sheet(W,H,.8,g=>inside(g,W,H)),runs:drops.map((d,i)=>run(i,d)),
          streams:Array.from({length:34},()=>[r()*W,r(),.054+r()*.128,.38+r()*.75,r()]) };
      }
      function scroll(g,strip,W,H,d) {
        const span=1.5*W,x=-frac(d)*span;
        g.drawImage(strip,x,0,span+1,H);
        if(x+span<W) g.drawImage(strip,x+span,0,span+1,H);
      }
      return {
        paint(g,W,H,t,s,section) {
          if(!scene||scene.W!==W||scene.H!==H) scene=prepare(W,H);
          const p=scene, u=t*speed, full=s.budget===2, rain=clamp(s.storm);
          g.beginPath(); g.rect(0,0,W,H); g.clip();
          if(flip) {g.translate(W,0);g.scale(-1,1);}
          g.save();
          g.translate(-8,-8+(full ? 2*sin(3.2*u)+sin(9*u) : 0));
          g.scale((W+16)/W,(H+16)/H);
          scroll(g,p.sky,W,H,offset+u*[.011,.023,.067][route]);
          scroll(g,p.lane,W,H,offset*.47+u*(route===2 ? .097 : .061));
          g.globalCompositeOperation="lighter";
          for(let i=0;i<(full ? 3 : 1);i++) {
            const x=frac(offset+i*.328+u*[.102,-.156,-.043][i])*(W+520)-260;
            g.globalAlpha=clamp(.65+.13*s.hit+.13*s.energy-.12*i);
            g.drawImage(p.beams[i],x-230,H*(.647+.024*i),460,340);
          }
          g.restore();
          rect(g,"#03112533",0,0,W,H);
          g.globalAlpha=.66-.44*rain+.08*s.hold;
          const m=W>H?700:680;
          g.drawImage(p.mist,W*(W>H?.22:.41)-m*.5,H*(W>H?.44:.235)-m*.46,m,m*.92);
          g.globalAlpha=.53+.47*rain;
          g.drawImage(p.glass,0,0,W,H);
          for(let i=0;i<(full ? 34 : 10);i++) {
            const [x,b,v,k,a]=p.streams[i], f=frac(b+t*v);
            const y=(H+440)*(f**1.56-.024*sin(f*PI*8+i))-38;
            g.globalAlpha=clamp((rain+.12-a*.79)*3.3);
            if(g.globalAlpha>0) g.drawImage(p.runs[i%5],x-39*k,y-316*k,78*k,364*k);
          }
          g.globalAlpha=1;
          g.drawImage(p.trim,0,0,W,H);
        },
        drop(){ scene=null; }
      };
    }
  }));
})();
