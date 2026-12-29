import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from lib import *; from sim import *; from shapes import *; import ink
fresh(); ob,X,R,F=build(heartloops(),.0195,puff=.95); m=studio(400,2.7); ob.data.materials.append(m); s=ob.modifiers.new("s",'SUBSURF'); s.levels=s.render_levels=1; bpy.context.scene.render.threads=1
for j in sys.argv[1:]:
    n,yaw,roll,px=j.split(','); px={'600':'900','1300':'1500'}.get(px,px); X=np.load(f'{BASE}/heart_{n}.npy'); X[:,1]+=.06; put(ob,X); L,a=shot(int(px),float(yaw),ob,40,float(roll)); np.savez_compressed(f'{BASE}/f_{n}_{yaw}_{roll}_{px}.npz',e=(ink.enc(L)*255).astype('u1'),a=(a*255).astype('u1'))
