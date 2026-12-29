import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from lib import *; from sim import *; from shapes import *; import ink,json,os
from PIL import Image
EMPX=430; K=2.2
for ch in sys.argv[1:]:
    t=time.time(); fresh(); parts,adv=glyph(ch); allp=np.vstack([l for p in parts for l in p])*K; c=(allp.min(0)+allp.max(0))/2; size=np.ptp(allp,0).max()*1.1; obs=[]
    for p in parts:
        ob,X,R,F=build([l*K-c for l in p],.021,puff=.95,hem=.02); X,_=relax(X,R,F,.14,2700,kb=.35,damp=.96,ease=950,seam=np.where(np.abs(X[:,2])<.002)[0]); put(ob,X); obs.append(ob)
    m=studio(100,size); px=int(round(size/K*EMPX)); bpy.context.scene.render.threads=1
    for ob in obs: ob.data.materials.append(m); s=ob.modifiers.new("s",'SUBSURF'); s.levels=s.render_levels=1
    fr=[]
    for yaw in (-16,0,16):
        for ob in obs: ob.rotation_euler=(0,math.radians(yaw),0)
        L,a=shot(px,0,None,40); fr.append((ink.enc(L),a))
    al=np.max([a for _,a in fr],0); ys=np.where(al.max(1)>.01)[0]; xs=np.where(al.max(0)>.01)[0]; y0,y1,x0,x1=max(ys[0]-2,0),ys[-1]+3,max(xs[0]-2,0),xs[-1]+3
    im=Image.fromarray(np.hstack([np.dstack([e*255]*3+[a*255])[y0:y1,x0:x1] for e,a in fr]).astype('u1'),'RGBA'); n=('cap-' if ch.isupper() else '')+ch.lower(); im.save(f'{BASE}/out/{n}.webp',quality=80,alpha_quality=85,method=6)
    w,h=al[y0:y1,x0:x1].shape[::-1]; cx,cy=c/K; left=cx+(x0-px/2)/EMPX; top=cy-(y0-px/2)/EMPX
    json.dump([ch,[round(float(v),4) for v in (left,top,w/EMPX,h/EMPX,adv)]],open(f'{BASE}/out/{n}.json','w')); print(ch,len(X),im.size,os.path.getsize(f'{BASE}/out/{n}.webp')//1024,'KB',round(time.time()-t),'s',flush=True)
