# The heart: pumped up, cleaned up, and then with some of the air let out. `body` first, then the poses `a`, `b` and `c`, then `small`.
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from lib import *; from sim import *; from shapes import *; from puff import *; from scipy.spatial import cKDTree; from shapely.geometry import Polygon
ST=.024
def make(step=ST):
    fresh(); g=Polygon(heartloops()[0]); lp=[np.array(g.buffer(.05).buffer(-.05).exterior.coords)[:-1]]; ob,X0,R,F=build(lp,step,puff=.95); return X0,R,F,[resample(l,step) for l in lp]
vol=lambda X,T: np.einsum('ij,ij->',X[T[:,0]],np.cross(X[T[:,1]],X[T[:,2]]))/6
job=sys.argv[1]; t=time.time(); X0,R,F,lp=make(); seam=np.where(np.abs(X0[:,2])<.002)[0]; Z=X0[:,2]
if job=='body':
    X,_=relax(X0,R,F,.08,3000,kb=.6,damp=.965,ease=1300,seam=seam); L=lap(R,F); U=smooth(np.c_[Z,Z,Z]*np.abs(Z)[:,None],L,3e-5)[:,0]; near=smoothstep(.03,.16,np.abs(Z)); ZZ=Z*(1-near)+np.sign(Z)*np.sqrt(np.abs(U))*near; ZZ[seam]=0
    np.save(f'{BASE}/body.npy',finish(X,R,ZZ,F,lp,fine=6e-6,spread=.62)[0])
elif job in 'abc':
    # The same foil with less air: flatter and wider, and a little too big for what's in it, so it dents and creases.
    left,big,seed=dict(a=(.76,1.008,3),b=(.4,1.014,4),c=(.12,1.014,5))[job]; Y=np.load(f'{BASE}/body.npy'); T=np.array([f for f in F if len(f)==3]); front=np.where(Z>=.002)[0]; back=np.where(Z<=-.002)[0]
    G=Y.copy(); G[:,2]*=left; G[:,:2]+=(R[:,:2]-Y[:,:2])*(1-left)*.8; N=smooth(np.random.default_rng(seed).normal(0,1,Y.shape),lap(R,F),1e-3); X=G+N/N.std(0)*.012; X[seam]=G[seam]; Q=G*big; Q-=Q.mean(0)-G.mean(0)
    X,_=relax(X,Q,F,.05,1100,kb=.5,damp=.93,ease=0,seam=seam,left=vol(G,T)*.96,front=front,back=back); X[:,1]+=Y[:,1].min()-X[:,1].min(); np.save(f'{BASE}/air_{job}.npy',X)
else:
    Y=np.load(f'{BASE}/body.npy'); y=Y[:,1]; lo=y.min(); neck=1-smoothstep(lo+.2,lo+.42,y); P=[Y]+[(lambda X: X+(Y-X)*neck[:,None])(np.load(f'{BASE}/air_{a}.npy')) for a in 'abc']
    X=np.array(P)/np.ptp(Y[:,0]); m=(X[0].max(0)+X[0].min(0))/2; X[...,0]-=m[0]; X[...,1]-=m[1]+.05; np.savez(BASE+'/heart.npz',X=X,T=tris(F),adv=1.)
    # The same poses with far fewer corners, for crowds and shadows.
    X2,R2,F2,_=make(.058); side=lambda Z: np.sign(np.where(np.abs(Z)<.002,0,Z)); at=lambda R,Z: np.c_[R[:,:2],side(Z)*9]; d,i=cKDTree(at(R,Z)).query(at(R2,X2[:,2]),k=6); w=1/(d+1e-4)**2; w/=w.sum(1)[:,None]; np.savez(BASE+'/small.npz',X=np.array([(p[i]*w[...,None]).sum(1) for p in X]),T=tris(F2),adv=1.)
print(job,round(time.time()-t))
