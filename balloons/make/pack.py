# All the models in one file, `foil.bin`: for each, its corners in every pose (with how sheltered each corner is) and its triangles.
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); import numpy as np, struct, zlib, os, time
from shapes import BASE, ROOT; from puff import smoothstep; from mathutils import Vector; from mathutils.bvhtree import BVHTree
def normals(X,T):
    N=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); V=np.zeros_like(X); [np.add.at(V,T[:,i],N) for i in range(3)]; return V/np.maximum(np.linalg.norm(V,axis=1),1e-12)[:,None]
def sheltered(X,T,reach,rays=40):
    """how much of the room each corner sees, 0..1"""
    b=BVHTree.FromPolygons([tuple(p) for p in X],[tuple(int(i) for i in t) for t in T]); N=normals(X,T); rng=np.random.default_rng(1); D=rng.normal(size=(rays,3)); D/=np.linalg.norm(D,axis=1)[:,None]; o=np.zeros(len(X))
    for i,(p,n) in enumerate(zip(X,N)):
        q=D+n*1.02; q/=np.linalg.norm(q,axis=1)[:,None]; s=Vector(p+n*reach*.02); o[i]=sum(1 for d in q if b.ray_cast(s,Vector(d),reach)[0] is None)/rays
    return o
def order(T,n):
    """number the corners in the order the triangles use them, so the file squeezes well"""
    T=T[np.argsort(T.min(1),kind='stable')]; new=np.full(n,-1); k=0
    for i in T.ravel():
        if new[i]<0: new[i]=k; k+=1
    return new
def pack(models):
    out=bytearray(struct.pack('<H',len(models)))
    for name,poses,T,adv in models:
        n=len(poses[0][0]); C=np.vstack([p for p,_ in poses]); lo=C.min(0); hi=C.max(0); x=np.argsort(poses[0][0][:,1],kind='stable'); inv=np.empty(n,int); inv[x]=np.arange(n); T=inv[T]; T=np.array([np.roll(t,-int(np.argmin(t))) for t in T]); T=T[np.lexsort((T[:,2],T[:,1],T[:,0]))]
        out+=struct.pack('<HHHBxf6f',ord(name),n,len(T),len(poses),adv,*lo,*hi)
        for P,a in poses:
            q=np.round((P[x]-lo)/(hi-lo)*65535).astype(int)
            for i in range(3): d=np.diff(q[:,i],prepend=0)&0xffff; out+=(d&255).astype('u1').tobytes()+(d>>8).astype('u1').tobytes()
            out+=np.round(a[x]*255).astype('u1').tobytes()
        d=np.c_[np.diff(T[:,0],prepend=0),T[:,1]-T[:,0],T[:,2]-T[:,0]]&0xffff
        for i in range(3): out+=(d[:,i]&255).astype('u1').tobytes()+(d[:,i]>>8).astype('u1').tobytes()
    return bytes(out)
where=lambda ch: f'{BASE}/'+{'*':'heart','+':'small'}.get(ch,'letter_'+ch)+'.npz'
if __name__=='__main__':
    t=time.time(); what=sys.argv[1]
    if what=='shade':
        for ch in sys.argv[2:]:
            f=where(ch); d=dict(np.load(f)); d['A']=np.array([sheltered(X,d['T'],.55 if ch in '*+' else .22) for X in (d['X'] if ch in '*+' else [d['X']])]); np.savez(f,**d)
    else:
        M=[]
        for ch in '*+abcdefghijklmnopqrstuvwxyzH':
            d=np.load(where(ch)); X=d['X'] if ch in '*+' else [d['X']]; M.append((ch,list(zip(X,d['A'])),d['T'],float(d['adv'])))
        raw=pack(M); z=zlib.compress(raw,9); open(ROOT+'/balloons/foil.bin','wb').write(z); print(len(raw)//1024,'KB, squeezed to',len(z)//1024)
    print(what,round(time.time()-t))
