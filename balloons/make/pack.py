import numpy as np,json,glob,os,re,shutil
from PIL import Image
from shapes import BASE,ROOT; B=BASE+'/'; ROOT+='/'; O=ROOT+'balloons/'
L=lambda n,y,r,p: np.load(f'{B}f_{n}_{y}_{r}_{p}.npz')
fr={f'heart-{i}':L('8',(i-6)*6,0,900) for i in range(13)}; fr.update({'heart-flat':L('a1',0,0,900),'heart-limp':L('a3',0,0,900),'heart-soft':L('a4',0,0,900)}); over=L('8',0,180,900); huge=L('8',0,0,1500)
fr={k:(v['e'],v['a']) for k,v in fr.items()}; fr['heart-over']=(over['e'][::-1,::-1],over['a'][::-1,::-1])  # turned back, so it lines up
U=np.max([a for _,a in fr.values()],0); ys=np.where(U.max(1)>3)[0]; xs=np.where(U.max(0)>3)[0]; m=lambda v,s:(v-450)/900*2.7
W=np.ptp(np.where(fr['heart-6'][1].max(0)>128)[0])/900*2.7
x0,x1,y0,y1=(xs[0]-3)//3*3,-(-(xs[-1]+4)//3)*3,(ys[0]-3)//3*3,-(-(ys[-1]+4)//3)*3; x0=max(x0,0);y0=max(y0,0);x1=min(x1,900);y1=min(y1,900)
box=[(x0-450)/900*2.7/W,(y0-450)/900*2.7/W,(x1-x0)/900*2.7/W,(y1-y0)/900*2.7/W]; neck=(np.where(fr['heart-6'][1].max(1)>128)[0][-1]-450)/900*2.7/W
def save(n,e,a,q): Image.fromarray(np.dstack([e,e,e,a]),'RGBA').save(O+n+'.webp',quality=q,alpha_quality=88,method=6)
for k,(e,a) in fr.items(): save(k,e[y0:y1,x0:x1],a[y0:y1,x0:x1],82)
s=5/3; q=lambda v:int(round(v*s)); save('heart-huge',huge['e'][q(y0):q(y1),q(x0):q(x1)],huge['a'][q(y0):q(y1),q(x0):q(x1)],84)
F={}
for j in sorted(glob.glob(B+'out/*.json')):
    c,v=json.load(open(j)); F[c]=[round(x,3) for x in v[:4]]; shutil.copy(j[:-4]+'webp',O)
print('letters',''.join(F),'box',np.round(box,3),'neck',round(neck,3),'W',W,(x1-x0,y1-y0))
p=ROOT+'songs/heart.js'; t=open(p).read()
meta='  // Where the pictures go. Hearts: left, top, width and height, and the end of the neck, in widths of a heart from its middle.\n  // Letters: left, top, width and height in ems, from where the letter starts on its line.\n  const BOX = %s, NECK = %s;\n  const FOIL = { %s };'%(json.dumps([round(float(v),4) for v in box]),round(float(neck),4),', '.join(f'{k}: {json.dumps(v)}' for k,v in F.items()))
t=t.replace('/*META*/',meta) if '/*META*/' in t else re.sub(r'  // Where the pictures go\..*?const FOIL = \{.*?\};',lambda _:meta,t,flags=re.S); open(p,'w').write(t)
sw=open(ROOT+'sw.js').read(); sw=re.sub(r'  "balloons/[^"]*\.webp",\n','',sw); names=sorted(os.path.basename(f) for f in glob.glob(O+'*.webp')); sw=sw.replace('  "photos/backlit.webp",\n',''.join(f'  "balloons/{n}",\n' for n in names)+'  "photos/backlit.webp",\n',1); open(ROOT+'sw.js','w').write(sw); print(len(names),'files',sum(os.path.getsize(O+n) for n in names)//1024,'KB')
