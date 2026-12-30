import numpy as np
from lib import heart
import os
BASE=os.environ.get('WORK','work'); os.makedirs(BASE,exist_ok=True); ROOT=os.environ.get('ROOT') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def heartloops():
    P=heart(); lo=P[:,1].min(); u=np.clip((P[:,1]-lo)/(.62-lo),0,1); P[:,0]+=np.sign(P[:,0])*.13*np.sin(np.pi*u)**2*np.minimum(1,np.abs(P[:,0])*4); P[:,1]*=1.1; i=np.argmin(P[:,1]); y0=P[i,1]; order=np.r_[np.arange(i+1,len(P)),np.arange(0,i)]; Q=P[order]; Q=Q[Q[:,1]>y0+.075]; s=1 if Q[0][0]>Q[-1][0] else -1
    return [np.vstack([Q,np.array([[-.05*s,y0-.02],[-.062*s,y0-.17],[.062*s,y0-.17],[.05*s,y0-.02]])])]
_f=None
SLIM=dict(s=-.02,z=-.02,k=-.013,y=-.013,x=-.012,f=-.014,a=-.004,t=0,g=.008) # fattened, their gaps would close up into little holes
def glyph(ch,grow=None):
    if grow is None: grow=SLIM.get(ch,.022)
    global _f
    from fontTools.ttLib import TTFont; from fontTools.pens.recordingPen import DecomposingRecordingPen; from shapely.geometry import Polygon; from shapely.ops import unary_union
    if _f is None: _f=TTFont(ROOT+'/vendor/fonts/shrikhand.woff2')
    gs=_f.getGlyphSet(); n=_f.getBestCmap()[ord(ch)]; pen=DecomposingRecordingPen(gs); gs[n].draw(pen); C=[];cur=[]
    for op,a in pen.value:
        if op=='moveTo': cur=[a[0]]
        elif op=='lineTo': cur.append(a[0])
        elif op=='qCurveTo':
            pts=list(a); p0=cur[-1]
            for i in range(len(pts)-1):
                c=pts[i]; e=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                for t in np.linspace(0,1,9)[1:]: cur.append(((1-t)**2*p0[0]+2*t*(1-t)*c[0]+t*t*e[0],(1-t)**2*p0[1]+2*t*(1-t)*c[1]+t*t*e[1]))
                p0=e
        elif op=='curveTo':
            p0=cur[-1]; b,c,e=a
            for t in np.linspace(0,1,13)[1:]: cur.append(tuple((1-t)**3*p0[k]+3*t*(1-t)**2*b[k]+3*t*t*(1-t)*c[k]+t**3*e[k] for k in (0,1)))
        elif op in('closePath','endPath'): C.append(np.array(cur,float)/_f['head'].unitsPerEm)
    area=lambda P:.5*np.sum(P[:,0]*np.roll(P[:,1],-1)-np.roll(P[:,0],-1)*P[:,1]); big=max(C,key=lambda c:abs(area(c))); sg=np.sign(area(big))
    sh=unary_union([Polygon(c).buffer(0) for c in C if np.sign(area(c))==sg])
    for c in C:
        if np.sign(area(c))!=sg: sh=sh.difference(Polygon(c).buffer(0))
    outer=sh.buffer(grow+.012).buffer(-.012)
    if ch in 'ea':  # or the eye closes up
        for h in sh.interiors: outer=outer.difference(Polygon(h).buffer(.034))
    sh=outer.simplify(.0008); parts=list(sh.geoms) if hasattr(sh,'geoms') else [sh]
    return [[np.array(p.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in p.interiors if abs(area(np.array(h.coords)[:-1]))>.0006] for p in parts], gs[n].width/_f['head'].unitsPerEm
