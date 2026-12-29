import bpy, math, sys, time, numpy as np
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
def blow(ob,press,frames,stiff=60,bend=.02,quality=8,mass=.1,shrink=0,damp=2,gravity=0):
    sc=bpy.context.scene; m=ob.modifiers.new("c",'CLOTH'); s=m.settings; s.quality=quality; s.mass=mass; s.air_damping=damp
    s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.6; s.bending_stiffness=bend; s.tension_damping=s.compression_damping=s.shear_damping=5; s.bending_damping=.5
    s.use_pressure=True; s.vertex_group_pressure="air"; s.rest_shape_key=ob.data.shape_keys.key_blocks['flat']; s.shrink_min=shrink; s.effector_weights.gravity=gravity
    for f,p in press: s.uniform_pressure_force=p; s.keyframe_insert("uniform_pressure_force",frame=f)
    m.collision_settings.use_collision=False; m.collision_settings.use_self_collision=False
    m.point_cache.frame_start=1; m.point_cache.frame_end=frames; sc.frame_start=1; sc.frame_end=frames
    out={}
    for f in range(1,frames+1):
        sc.frame_set(f); yield f,ob
def snapshot(ob):
    e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); a=np.empty(len(m.vertices)*3,'f'); m.vertices.foreach_get("co",a); e.to_mesh_clear(); return a.reshape(-1,3)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def light(name,loc,size,power,at=(0,0,0),col=(1,1,1),spread=None):
    l=bpy.data.lights.new(name,'AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=col; o=bpy.data.objects.new(name,l); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o); return o
def studio(px,ortho,samples=48,rough=.13):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.max_bounces=6; sc.render.film_transparent=True
    sc.render.resolution_x=sc.render.resolution_y=px; sc.render.resolution_percentage=100; sc.view_settings.view_transform='Raw'; sc.render.threads_mode='FIXED'; sc.render.threads=4
    w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; nt=w.node_tree; bg=next(n for n in nt.nodes if n.type=='BACKGROUND')
    # soft room: bright above, dim below, darker behind the camera's shoulders
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); ramp=nt.nodes.new('ShaderNodeValToRGB'); mp=nt.nodes.new('ShaderNodeMapRange'); mp.inputs[1].default_value=-1; mp.inputs[2].default_value=1
    nt.links.new(tc.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs['Y'],mp.inputs[0]); nt.links.new(mp.outputs[0],ramp.inputs[0]); nt.links.new(ramp.outputs[0],bg.inputs[0])
    r=ramp.color_ramp; r.elements[0].position=0; r.elements[0].color=(.42,.42,.42,1); r.elements[1].position=1; r.elements[1].color=(1.1,1.1,1.1,1)
    for p,c in ((.25,.50),(.45,.26),(.54,.62),(.75,1.0)): e=r.elements.new(p); e.color=(c,c,c,1)
    cam=bpy.data.cameras.new("c"); cam.type='ORTHO' if ortho else 'PERSP'; o=bpy.data.objects.new("c",cam); sc.collection.objects.link(o); sc.camera=o; o.location=(0,0,9)
    if ortho: cam.ortho_scale=ortho
    light("window",(-3.6,3.6,4.2),(2.6,2.6),420); light("strip",(4.6,.6,2.2),(.7,4.6),190); light("top",(.4,5.4,.6),(5,1.1),170); light("low",(-1.5,-5,2.6),(3.6,.6),36)
    m=bpy.data.materials.new("foil"); m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.82,.82,.82,1); b.inputs['Metallic'].default_value=1; b.inputs['Roughness'].default_value=rough
    return m
def put(ob,co):
    if ob.data.shape_keys: ob.shape_key_clear()
    ob.data.vertices.foreach_set("co",co.astype('f').ravel()); ob.data.update()

def shot(px,yaw=0,ob=None,samples=48,roll=0):
    """-> luminance (linear) and alpha, straight"""
    import os,tempfile
    sc=bpy.context.scene; sc.render.resolution_x=sc.render.resolution_y=px; sc.cycles.samples=samples; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='32'
    if ob is not None: ob.rotation_euler=(0,math.radians(yaw),math.radians(roll))
    f=tempfile.mktemp(suffix='.exr'); sc.render.filepath=f; bpy.ops.render.render(write_still=True); im=bpy.data.images.load(f); a=np.empty(px*px*4,'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f)
    a=a.reshape(px,px,4)[::-1]; al=np.clip(a[...,3],0,1); return a[...,:3].mean(2)/np.maximum(al,1e-3),al
