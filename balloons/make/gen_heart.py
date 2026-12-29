import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from lib import *; from sim import *; from shapes import *; import os
def vol(X,T): return np.einsum('ij,ij->',X[T[:,0]],np.cross(X[T[:,1]],X[T[:,2]]))/6
def make():
    fresh(); ob,X,R,F=build(heartloops(),.0195,puff=.95); return ob,X,R,F
job=sys.argv[1]; t=time.time(); ob,X0,R,F=make(); seam=np.where(np.abs(X0[:,2])<.002)[0]; front=np.where(X0[:,2]>=.002)[0]; back=np.where(X0[:,2]<=-.002)[0]; T=np.array([f for f in F if len(f)==3])
if job=='full': X,_=relax(X0,R,F,.08,4600,kb=.6,damp=.965,ease=1600,seam=seam); np.save(f'{BASE}/heart_8.npy',X); print('full',len(X),round(time.time()-t),X[:,2].max(),np.ptp(X[:,0]))
if job.startswith('air'):
    X=np.load(f'{BASE}/heart_8.npy'); v=vol(X,T); k=int(job[3:]); X=X+np.random.default_rng(k).normal(0,.002,X.shape)
    X,_=relax(X,R,F,.05,2600,kb=.45,damp=.94,ease=0,seam=seam,left=v*[.07,.2,.36,.54,.75][k],front=front,back=back); np.save(f'{BASE}/heart_a{k}.npy',X); print(job,round(time.time()-t),'vol',round(vol(X,T)/v,2),'w',np.ptp(X[:,0]).round(2))
