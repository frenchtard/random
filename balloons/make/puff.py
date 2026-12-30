# Foil bunches up wherever the outline bends inwards, and it looks like a knot. So the body of a balloon is one clean
# puffed-up surface, and only the little pleats along its rounded edges are taken from the simulation.
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from scipy.spatial import cKDTree
def smoothstep(a,b,x): u=np.clip((x-a)/(b-a),0,1); return u*u*(3-2*u)
def tris(F): return np.array([t for f in F for t in ((f[0],f[1],f[2]),)+(((f[0],f[2],f[3]),) if len(f)==4 else ())])
def lap(R,F):
    T=tris(F); n=len(R); I=np.r_[T[:,0],T[:,1],T[:,2]]; J=np.r_[T[:,1],T[:,2],T[:,0]]; A=sp.coo_matrix((np.ones(len(I)),(I,J)),(n,n)).tocsr(); E=((A+A.T)>0).tocoo(); w=1/np.maximum(np.linalg.norm(R[E.row]-R[E.col],axis=1),1e-3)**2
    A=sp.coo_matrix((w,(E.row,E.col)),(n,n)).tocsr(); return (sp.diags(np.asarray(A.sum(1)).ravel())-A)/3
def smooth(X,L,lam): # everything finer than about lam**.25 goes
    n=len(X); lu=sl.splu((sp.eye(n)+lam*(L.T@L)).tocsc()); return np.c_[tuple(lu.solve(X[:,i]) for i in range(3))]
def dips(loops,R,reach,spread):
    """0..1: how near a place where the outline bends inwards"""
    P=[]
    for i,l in enumerate(loops):
        step=np.hypot(*(np.roll(l,-1,0)-l).T).mean(); k=max(1,int(round(reach/step))); a=l-np.roll(l,k,0); b=np.roll(l,-k,0)-l; turn=np.arctan2(a[:,0]*b[:,1]-a[:,1]*b[:,0],(a*b).sum(1)); area=.5*np.sum(l[:,0]*np.roll(l[:,1],-1)-np.roll(l[:,0],-1)*l[:,1])
        s=turn*np.sign(area)*(1 if i==0 else -1); P.append(l[s<-.12])
    P=np.vstack(P); return smoothstep(spread,spread*.4,cKDTree(P).query(R[:,:2])[0]) if len(P) else np.zeros(len(R))
def body(R,Z,fat):
    """the clean surface: R flat, Z the height of a soap film blown over the outline"""
    X=R.copy(); X[:,2]=Z*fat; return X
def finish(X,R,Z,F,loops,fine=6e-6,reach=.08,spread=.3,edge=.34):
    L=lap(R,F); S=smooth(X,L,fine); far=cKDTree(np.vstack(loops)).query(R[:,:2])[0]; k=np.maximum(dips(loops,R,reach,spread),smoothstep(edge*.45,edge,far)); q=np.abs(Z)>1e-4; fat=(X[q,2]*Z[q]).sum()/(Z[q]**2).sum()
    B=body(R,Z,fat); A=np.c_[R[:,:2],np.ones(len(R))]; M=np.linalg.lstsq(A,X[:,:2],rcond=None)[0]; M[0,1]=M[1,0]=0; B[:,:2]=A@M
    return B+(X-S)*(1-k)[:,None],k,fat
