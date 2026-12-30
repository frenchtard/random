# The alphabet, in Shrikhand, a balloon each.
import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from lib import *; from sim import *; from shapes import *; from puff import *
ST,K=.034,2.2 # worked out at the size of a heart, then shrunk back to ems
def letter(ch,steps=2200):
    parts,adv=glyph(ch); out=[]
    for loops in parts:
        loops=[l*K for l in loops]; fresh(); ob,X,R,F=build(loops,ST,hem=.024,puff=.95); Z=X[:,2].copy(); seam=np.where(np.abs(Z)<.002)[0]; Y,_=relax(X,R,F,.12,steps,kb=.6,damp=.965,ease=steps//3,seam=seam); lp=[resample(l,ST) for l in loops]
        L=lap(R,F); ZZ=smooth(np.c_[Z,Z,Z],L,1.5e-6)[:,0]; ZZ[seam]=0; Q,k,fat=finish(Y,R,ZZ,F,lp,fine=2.5e-5,reach=.075,spread=.42); out.append((Q/K,F,fat))
    return out,adv
if __name__=='__main__':
    for ch in sys.argv[1:]:
        t=time.time(); parts,adv=letter(ch); V=np.vstack([p[0] for p in parts]); o=0; F=[]
        for Q,f,fat in parts: F+=[tuple(i+o for i in t_) for t_ in f]; o+=len(Q)
        T=tris(F); np.savez(f'{BASE}/letter_{ch}.npz',X=V,T=T,adv=adv); print(ch,len(V),len(T),[round(p[2],2) for p in parts],round(time.time()-t),flush=True)
