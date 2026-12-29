# foil that can hardly stretch or squash, welded round the edge, with air inside: relaxed until it settles
import numpy as np, time
from lib import balloon
def build(loops,step,hem=.03,puff=1.0,seed=1):
    ob=balloon("b",loops,step,hem=hem,puff=puff,seed=seed); k=ob.data.shape_keys.key_blocks; n=len(ob.data.vertices); a=np.empty(n*3,'f'); k['Basis'].data.foreach_get('co',a); X=a.reshape(-1,3).astype(float).copy(); k['flat'].data.foreach_get('co',a); R=a.reshape(-1,3).astype(float).copy()
    F=[tuple(p.vertices) for p in ob.data.polygons]; return ob,X,R,F
def relax(X,R,F,p,steps,kb=.12,damp=.985,dt=.42,taps=(),kc=1.0,flop=0,ease=1500,seam=None,left=None,front=None,back=None):
    T=np.array([f for f in F if len(f)==3]); Q=[f for f in F if len(f)==4]; tri=[tuple(t) for t in T]+[t for q in Q for t in ((q[0],q[1],q[2]),(q[0],q[2],q[3]))]
    opp={}; [opp.setdefault((min(a,b),max(a,b)),[]).append(c) for t in tri for a,b,c in ((t[0],t[1],t[2]),(t[1],t[2],t[0]),(t[2],t[0],t[1]))]
    E=np.array(list(opp)); B=np.array([(v[i],v[j]) for v in opp.values() for i in range(len(v)) for j in range(i) if v[i]!=v[j]])
    rl=np.linalg.norm(R[E[:,0]]-R[E[:,1]],axis=1); rb=np.linalg.norm(R[B[:,0]]-R[B[:,1]],axis=1); ok=rb>rl.mean()*.8; B=B[ok]; rb=rb[ok]; n=len(X); V=np.zeros_like(X); a,b=E.T; c,d=B.T; I=np.r_[a,b,c,d]; J=T.ravel(order='F'); out={}; l0=np.linalg.norm(X[a]-X[b],axis=1); m0=np.linalg.norm(X[c]-X[d],axis=1); r1,b1=rl,rb; vol=lambda: np.einsum('ij,ij->',X[T[:,0]],np.cross(X[T[:,1]],X[T[:,2]]))/6; v0=vol()
    for s in range(1,steps+1):
        if s<=ease+1: k=min(1,s/max(1,ease)); rl=l0+(r1-l0)*k; rb=m0+(b1-m0)*k
        if s%5==1: P=p*min(6,max(.2,v0/max(vol(),1e-3))**1.4) if left is None else p*max(-1.2,min(1.2,5*(left/max(vol(),1e-3)-1)))
        D=X[b]-X[a]; l=np.sqrt((D*D).sum(1)); e=l-rl; f=np.where(e>0,1,kc)*e/l; G=X[d]-X[c]; m=np.sqrt((G*G).sum(1)); g=kb*(m-rb)/m
        fe=D*f[:,None]; fb=G*g[:,None]; N=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]])*(P/6); W=np.vstack([fe,-fe,fb,-fb]); acc=np.empty_like(X)
        for i in range(3): acc[:,i]=np.bincount(I,W[:,i],n)+np.bincount(J,np.tile(N[:,i],3),n)
        if flop: acc[:,1]-=flop
        V=(V+acc*dt)*damp; X=X+V*dt
        if seam is not None: X[seam,2]*=.97 if left is None else .995
        if front is not None: X[front,2]=np.maximum(X[front,2],.006); X[back,2]=np.minimum(X[back,2],-.006)
        if s%50==0: X-=X.mean(0)-R.mean(0); V-=V.mean(0)
        if s in taps: out[s]=X.copy()
    return X,out
