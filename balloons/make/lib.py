import os, sys, time, math, numpy as np, bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

def heart(n=400):
    P=[]
    for i in range(n):
        a=2*math.pi*i/n
        x=16*math.sin(a)**3; y=13*math.cos(a)-5*math.cos(2*a)-2*math.cos(3*a)-math.cos(4*a)
        P.append((x/16,y/16))
    return np.array(P)
def resample(P,step):
    Q=np.vstack([P,P[:1]]); d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; n=max(8,int(d[-1]/step)); s=np.linspace(0,d[-1],n,endpoint=False)
    return np.c_[np.interp(s,d,Q[:,0]),np.interp(s,d,Q[:,1])]
def inside(P,loops):
    c=np.zeros(len(P),bool)
    for L in loops:
        x0,y0=L.T; x1,y1=np.roll(L,-1,0).T
        for a,b,cx,d in zip(x0,y0,x1,y1):
            m=((b>P[:,1])!=(d>P[:,1])); 
            if m.any(): c[m]^=P[m,0]<(cx-a)*(P[m,1]-b)/(d-b)+a
    return c
def dist(P,loops):
    B=np.vstack(loops); from mathutils.kdtree import KDTree
    k=KDTree(len(B)); [k.insert((x,y,0),i) for i,(x,y) in enumerate(B)]; k.balance()
    return np.array([k.find((x,y,0))[2] for x,y in P])
def sheet(loops,step,rng):
    lo=np.min([l.min(0) for l in loops],0); hi=np.max([l.max(0) for l in loops],0); h=step*math.sqrt(3)/2; pts=[]
    for j,y in enumerate(np.arange(lo[1],hi[1],h)): pts+= [(x+(j%2)*step/2,y) for x in np.arange(lo[0],hi[0],step)]
    P=np.array(pts)+rng.uniform(-.12,.12,(len(pts),2))*step; P=P[inside(P,loops)]; P=P[dist(P,loops)>step*.62]
    B=np.vstack(loops); V=np.vstack([B,P]); E=[];o=0
    for l in loops: E+=[(o+i,o+(i+1)%len(l)) for i in range(len(l))]; o+=len(l)
    v,e,f,*_=delaunay_2d_cdt([Vector(p) for p in V],E,[],0,1e-7)
    v=np.array([tuple(p) for p in v]); C=np.array([v[list(t)].mean(0) for t in f]); keep=inside(C,loops)
    return v,[tuple(t) for t,k in zip(f,keep) if k],len(B)
# two sheets welded along the outline, and a thin flat hem outside the weld
def dome(v,f,nb):
    import scipy.sparse as sp, scipy.sparse.linalg as sl
    E=np.unique(np.sort(np.array([(a,b) for t in f for a,b in ((t[0],t[1]),(t[1],t[2]),(t[2],t[0]))]),1),axis=0); n=len(v); w=1/np.maximum(np.hypot(*(v[E[:,0]]-v[E[:,1]]).T),1e-6)**2
    A=sp.coo_matrix((w,(E[:,0],E[:,1])),(n,n)); A=(A+A.T).tocsr(); L=sp.diags(np.asarray(A.sum(1)).ravel())-A; I=np.arange(nb,n); u=np.zeros(n); u[I]=sl.spsolve(L[I][:,I].tocsc(),np.full(len(I),1.5)); return np.sqrt(np.maximum(u,0)*2)
def balloon(name,loops,step,hem=.03,seed=1,puff=.75):
    rng=np.random.default_rng(seed); loops=[resample(l,step) for l in loops]; v,f,nb=sheet(loops,step,rng); n=len(v)
    on=np.arange(n)<nb; back=np.where(on,np.arange(n),0); back[~on]=n+np.arange((~on).sum())
    z=dome(v,f,nb)*puff
    V=np.vstack([np.c_[v,np.where(on,0,z)],np.c_[v[~on],-z[~on]]]); F=[]
    for a,b,c in f:
        A,B,C=v[a],v[b],v[c]; ccw=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0
        t=(a,b,c) if ccw else (a,c,b); F.append(t); F.append((back[t[0]],back[t[2]],back[t[1]]))
    o=0; H=[]
    for l in loops:
        m=len(l); ar=np.sum(l[:,0]*np.roll(l[:,1],-1)-np.roll(l[:,0],-1)*l[:,1]); t=np.roll(l,-1,0)-np.roll(l,1,0); t/=np.linalg.norm(t,axis=1)[:,None]+1e-9
        hole=inside(l+np.c_[t[:,1],-t[:,0]]*step*.3,loops).mean()>.5; s=-1 if hole else 1
        q=l+s*np.c_[t[:,1],-t[:,0]]*hem; k=len(V)+len(H); H+=[(x,y,0) for x,y in q]
        for i in range(m):
            j=(i+1)%m; F+=[(o+i,k+i,k+j,o+j)] if s>0 else [(o+i,o+j,k+j,k+i)]
        o+=m
    N=len(V); V=np.vstack([V,H]); V[:,2]+=rng.uniform(-.0008,.0008,len(V)); print('dome',z.max().round(3))
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in V],[],F); me.update(); ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    ob.shape_key_add(name='Basis'); flat=ob.shape_key_add(name='flat'); W=V.copy(); W[:,2]=0; flat.data.foreach_set('co',W.astype('f').ravel()); flat.value=0; ob.active_shape_key_index=0
    g=ob.vertex_groups.new(name="air"); g.add([int(i) for i in range(nb,N)],1,'REPLACE'); g.add(list(range(nb)),.5,'REPLACE')
    for p in me.polygons: p.use_smooth=True
    return ob
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
