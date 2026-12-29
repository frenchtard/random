# The things she left, modelled from simple solids. Each is rendered twice: once per lamp.
import sys,os,math,time,tempfile; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../balloons/make'))
import bpy,bmesh,numpy as np
from mathutils import Vector,Matrix
rng=np.random.default_rng(4); R=math.radians
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mat(name,col=.5,metal=0,rough=.5,bump=None,scale=20,strength=.2,coat=0,sheen=0,tex=None):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(col,col,col,1); b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Sheen Weight'].default_value=sheen
    if bump:
        tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); nt.links.new(tc.outputs['Object'],mp.inputs[0]); bu=nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value=strength; bu.inputs['Distance'].default_value=.02
        if bump=='rings': t=nt.nodes.new('ShaderNodeTexWave'); t.wave_type='RINGS'; t.rings_direction='Z'; t.inputs['Scale'].default_value=scale; t.inputs['Distortion'].default_value=0; out=t.outputs[1]
        elif bump=='leaves': t=nt.nodes.new('ShaderNodeTexWave'); t.bands_direction=tex or 'Z'; t.inputs['Scale'].default_value=scale; t.inputs['Distortion'].default_value=1.2; t.inputs['Detail'].default_value=3; out=t.outputs[1]
        elif bump=='brushed': t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; mp.inputs['Scale'].default_value=(30,30,1); out=t.outputs[0]
        elif bump=='weave': t=nt.nodes.new('ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value=scale; out=t.outputs[0]
        else: t=nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=scale; t.inputs['Detail'].default_value=8; out=t.outputs[0]
        nt.links.new(mp.outputs[0],t.inputs['Vector']); nt.links.new(out,bu.inputs['Height']); nt.links.new(bu.outputs[0],b.inputs['Normal'])
        if bump in('leaves','noise','grain'):
            rp=nt.nodes.new('ShaderNodeMapRange'); rp.inputs[3].default_value=col*.72; rp.inputs[4].default_value=min(1,col*1.12); nt.links.new(out,rp.inputs[0]); nt.links.new(rp.outputs[0],b.inputs['Base Color'])
    return m
def obj(name,me,m,loc=(0,0,0),rot=(0,0,0),parent=None,smooth=True):
    o=link(bpy.data.objects.new(name,me)); o.location=loc; o.rotation_euler=[R(a) for a in rot]; o.data.materials.append(m)
    if smooth: [setattr(p,'use_smooth',True) for p in me.polygons]
    if parent: o.parent=parent
    return o
def bev(o,w,n=4):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=n; b.limit_method='ANGLE'; b.angle_limit=R(35); b.harden_normals=True; return o
def mesh(f):
    bm=bmesh.new(); f(bm); me=bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); return me
def box(s,m,loc=(0,0,0),rot=(0,0,0),b=.02,parent=None,n=4):
    me=mesh(lambda bm:(bmesh.ops.create_cube(bm,size=1),bmesh.ops.scale(bm,vec=s,verts=bm.verts))); o=obj('box',me,m,loc,rot,parent); return bev(o,b,n) if b else o
def cyl(r,h,m,loc=(0,0,0),rot=(0,0,0),b=.01,parent=None,n=64,r2=None):
    me=mesh(lambda bm:bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)); o=obj('cyl',me,m,loc,rot,parent); return bev(o,b,3) if b else o
def lathe(pts,m,loc=(0,0,0),rot=(0,0,0),n=96,sub=0,parent=None):
    V=[];F=[];k=len(pts)
    for i in range(n):
        a=2*math.pi*i/n; V+=[(r*math.cos(a),r*math.sin(a),z) for r,z in pts]
    for i in range(n):
        for j in range(k-1): a=i*k+j; b=((i+1)%n)*k+j; F.append((a,b,b+1,a+1))
    me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); me.update(); o=obj('lathe',me,m,loc,rot,parent)
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o
def torus(r,t,m,loc=(0,0,0),rot=(0,0,0),parent=None,flat=1,n=96,k=24):
    pts=[(r+t*math.cos(2*math.pi*j/k),t*flat*math.sin(2*math.pi*j/k)) for j in range(k+1)]; return lathe(pts,m,loc,rot,n,parent=parent)
def tube(P,r,m,parent=None,loc=(0,0,0),rot=(0,0,0),cyclic=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=6; s=c.splines.new('NURBS'); s.points.add(len(P)-1); s.use_endpoint_u=True; s.order_u=4; s.use_cyclic_u=cyclic
    for q,p in zip(s.points,P): q.co=(*p,1)
    o=link(bpy.data.objects.new('t',c)); c.materials.append(m); o.location=loc; o.rotation_euler=[R(a) for a in rot]; o.parent=parent; return o
def cut(o,c):
    x=o.modifiers.new('x','BOOLEAN'); x.object=c; x.solver='EXACT'; c.hide_render=True; o.modifiers.move(len(o.modifiers)-1,0)
def root(rot=(0,0,0),loc=(0,0,0),s=1): o=link(bpy.data.objects.new('root',None)); o.rotation_euler=[R(a) for a in rot]; o.location=loc; o.scale=(s,)*3; return o
def grid(f,nu,nv,m,parent=None,thick=0,loc=(0,0,0),rot=(0,0,0),sub=0):
    V=[f(i/nu,j/nv) for i in range(nu+1) for j in range(nv+1)]; F=[(i*(nv+1)+j,(i+1)*(nv+1)+j,(i+1)*(nv+1)+j+1,i*(nv+1)+j+1) for i in range(nu) for j in range(nv)]
    me=bpy.data.meshes.new('g'); me.from_pydata(V,[],F); me.update(); o=obj('g',me,m,loc,rot,parent)
    if thick: t=o.modifiers.new('t','SOLIDIFY'); t.thickness=thick; t.offset=0
    if sub: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=sub
    return o

steel=lambda r=.22: mat('steel',.75,1,r,'brushed',14,.05)
def cigarette(p,L=.8,r=.05,parent=None,ash=.0):
    pa=mat('paper',.85,0,.8,'grain',40,.08); fi=mat('filter',.42,0,.8,'grain',60,.3); as_=mat('ash',.3,0,1,'noise',60,1)
    g=link(bpy.data.objects.new('cig',None)); g.parent=parent; g.matrix_local=p
    cyl(r,L*.68,pa,(0,0,L*.16),b=.003,parent=g,n=32); cyl(r*1.012,L*.32,fi,(0,0,-L*.34),b=.006,parent=g,n=32); cyl(r*1.018,.012,mat('gold',.7,1,.3),(0,0,-L*.18),b=0,parent=g,n=32)
    if ash: cyl(r*.96,ash,as_,(0,0,L*.5+ash/2),b=.014,parent=g,n=32,r2=r*.8)
    return g

def lighter(open=False):
    g=root((0,0,-26),(0,0,-.05 if not open else -.32),1.2); m=steel(.3); w,d,h,l=1.0,.34,1.0,.62
    box((w,d,h),m,(0,0,-.31),b=.075,parent=g,n=6)
    cyl(.035,.3,m,(-w/2-.005,0,.2),(0,0,0),parent=g,b=.008)
    if not open: box((w,d,l),m,(0,0,.515),b=.075,parent=g,n=6)
    else:
        p=link(bpy.data.objects.new('hinge',None)); p.parent=g; p.location=(-w/2,0,.2); p.rotation_euler=(0,R(-128),0); lid=box((w,d,l),m,(w/2,0,.315),b=.075,parent=p,n=6); hole=box((w-.07,d-.07,l),m,(w/2,0,.27),b=.05,parent=p); cut(lid,hole)
        s=steel(.3); ch=box((.52,.25,.44),s,(.08,0,.38),b=.05,parent=g); inner=box((.46,.2,.5),s,(.08,0,.45),b=.04,parent=g); cut(ch,inner)
        for x in (-.08,.04,.16,.28)[:4]:
            for z in (.32,.47):
                if (x,z)!=(9,9): cut(ch,cyl(.036,1,s,(x-.02,0,z),(90,0,0),b=0,parent=g,n=24))
        box((w-.1,d-.09,.04),s,(0,0,.2),b=.01,parent=g)
        wheel=cyl(.105,.13,steel(.35),(-.27,0,.44),(90,0,0),b=.008,parent=g)
        for i in range(30): a=2*math.pi*i/30; box((.016,.135,.02),s,(-.27+.107*math.cos(a),0,.44+.107*math.sin(a)),(0,-math.degrees(a)+90,0),b=0,parent=g)
        box((.07,.16,.3),s,(-.27,0,.3),b=.02,parent=g); tube([(.1,0,.2),(.1,0,.4),(.11,0,.5),(.1,.01,.6)],.03,mat('wick',.55,0,1,'grain',60,.6),parent=g)
def book():
    g=root((70,0,-26),(0,0,0),1.25); c=mat('cloth',.34,0,.62,'weave',160,.25); p=mat('pages',.8,0,.85,'leaves',26,.5,tex='Z'); f=mat('foil',.8,1,.25); w,h,t=1.12,1.62,.44
    for z in (-t/2,t/2): box((w,h,.045),c,(.03,0,z),b=.014,parent=g)
    grid(lambda u,v:(-w/2+.03-.1*math.sin(math.pi*u),(v-.5)*h,(u-.5)*(t+.04)),16,2,c,g,.045)
    box((w-.08,h-.09,t-.05),p,(.0,0,0),b=.01,parent=g); 
    for y in (h/2-.14,-h/2+.14): box((w*.74,.018,.012),f,(.05,y,t/2+.022),b=0,parent=g)
    for x in (-w*.37+.05,w*.37+.05): box((.018,h-.262,.012),f,(x,0,t/2+.022),b=0,parent=g)
    for y,l in ((.3,.5),(.18,.62),(.02,.3)): box((l,.05,.012),f,(.05,y,t/2+.022),b=.01,parent=g)
def record():
    g=root((74,0,-14),(0,0,0),1.12); v=mat('vinyl',.02,0,.28,'rings',26,.16,coat=.4); s=mat('sleeve',.42,0,.5,'grain',30,.06)
    box((1.9,1.9,.035),s,(-.42,0,-.06),b=.01,parent=g); lathe([(.09,0),(.33,.004),(.34,0),(.36,.006),(.9,.006),(.915,.002),(.92,-.004),(.92,-.014),(.09,-.014)],v,(.36,0,.03),parent=g,n=160)
    lathe([(.022,.004),(.33,.006),(.335,.002)],mat('label',.75,0,.6),(.36,0,.034),parent=g); torus(.24,.006,mat('l2',.2),(.36,0,.042),parent=g,flat=.2); torus(.12,.005,mat('l3',.2),(.36,0,.042),parent=g,flat=.2)
def ring(r=.72,parent=None,loc=(0,0,0),rot=(0,0,0),s=1,stone=True):
    g=parent if parent and False else link(bpy.data.objects.new('ring',None)); g.location=loc; g.rotation_euler=[R(a) for a in rot]; g.scale=(s,)*3; g.parent=parent; m=mat('silver',.86,1,.1)
    lathe([(r-.055,-.1),(r+.03,-.115),(r+.075,-.07),(r+.085,0),(r+.075,.07),(r+.03,.115),(r-.055,.1),(r-.075,0),(r-.055,-.1)],m,parent=g,n=128,sub=1)
    if stone:
        box((.17,.52,.4),m,(r+.12,0,0),b=.07,parent=g,n=6); box((.06,.4,.29),mat('onyx',.015,0,.06,coat=1),(r+.205,0,0),b=.028,parent=g,n=6)
def ringA():
    g=root((118,0,24),(0,0,-.06),1.2); ring(parent=g,rot=(0,0,68))
def jewelbox():
    g=root((0,0,-30),(0,0,-.42),1.12); o=mat('lacquer',.09,0,.22,'grain',8,.02,coat=.6); v=mat('velvet',.32,0,1,'grain',90,.3,sheen=1); br=mat('brass',.8,1,.24); W,D,H=1.7,1.12,.52
    b=box((W,D,H),o,(0,0,0),b=.035,parent=g); cut(b,box((W-.14,D-.14,H),o,(0,0,.12),b=.03,parent=g)); box((W-.16,D-.16,.18),v,(0,0,.02),b=.06,parent=g)
    for i in range(3): tube([(-W/2+.12,-.36+i*.3,.13),(-W/4,-.36+i*.3,.17),(0,-.36+i*.3,.17),(W/4,-.36+i*.3,.17),(W/2-.12,-.36+i*.3,.13)],.085,v,parent=g)
    p=link(bpy.data.objects.new('h',None)); p.parent=g; p.location=(0,D/2,H/2); p.rotation_euler=(R(-104),0,0); l=box((W,D,.2),o,(0,-D/2,.1),b=.035,parent=p); cut(l,box((W-.14,D-.14,.2),o,(0,-D/2,.03),b=.03,parent=p)); box((W-.16,D-.16,.05),mat('mirror',.7,1,.3),(0,-D/2,.12),b=.01,parent=p)
    for x,y,a in ((-.55,-.21,8),(-.14,-.2,-10),(.3,-.21,5),(.6,.09,12),(-.36,.1,-6),(.12,.1,3)): ring(parent=g,loc=(x,y,.29),rot=(90,-90,a),s=.2)
    box((.16,.03,.14),br,(0,-D/2-.012,.12),b=.012,parent=g)
def colosseum():
    g=root((0,0,0),(0,0,-.34),1.0); gl=mat('glass',.05,0,.09,coat=1); lathe([(0,-.22),(1.24,-.22),(1.34,-.16),(1.36,0),(1.3,.05),(1.2,.05),(1.12,-.06),(1.0,-.12),(0,-.12)],gl,parent=g,sub=1,n=120)
    ash=mat('ash',.32,0,1,'noise',30,1.2); grid(lambda u,v:(u*1.0*math.cos(v*2*math.pi),u*1.0*math.sin(v*2*math.pi),-.115+.035*math.sin(u*17+v*31)*(1-u)+.03*math.sin(v*63)*u*(1-u)*2),14,72,ash,g)
    L=.42; r=.042; tiers=[(0,28),(1,28),(2,28)]
    for k,n in tiers:
        rad=.93-.035*k; z=-.1+k*(L+r*2.1)
        for i in range(n):
            a=2*math.pi*i/n
            # the famous broken side
            top=3 if math.cos(a+2.25)>-.25 else 2 if math.cos(a+2.25)>-.72 else 1
            if k>=top: continue
            t=rng.normal(0,1.6,2); M=Matrix.Translation((rad*math.cos(a),rad*math.sin(a),z+L/2))@Matrix.Rotation(R(t[0]),4,'X')@Matrix.Rotation(R(t[1]),4,'Y')@(Matrix.Rotation(math.pi,4,'X') if k%2==0 else Matrix.Identity(4)); cigarette(M,L,r,g)
            if i%2==0 or True:
                b=a+math.pi/n; ln=2*rad*math.sin(math.pi/n)*1.12
                M=Matrix.Translation((rad*math.cos(b),rad*math.sin(b),z+L+r))@Matrix.Rotation(b,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'); q=link(bpy.data.objects.new('q',None)); q.parent=g; q.matrix_local=M; cyl(r,ln,mat('p2',.8,0,.8) if i%3 else mat('p3',.42,0,.8,'grain',60,.3),b=.004,parent=q,n=24)
    for i in range(9):
        a,q=rng.uniform(0,6.3),rng.uniform(.1,.62); cigarette(Matrix.Translation((q*math.cos(a),q*math.sin(a),-.05))@Matrix.Rotation(rng.uniform(0,6.3),4,'Z')@Matrix.Rotation(R(86),4,'X'),.26,r,g,ash=.05)
def pillow():
    from lib import resample; from sim import build,relax
    a=np.linspace(0,2*np.pi,400,endpoint=False); e=.26; P=np.c_[np.sign(np.cos(a))*np.abs(np.cos(a))**e*1.25,np.sign(np.sin(a))*np.abs(np.sin(a))**e*.85]
    ob,X,R0,F=build([P],.035,hem=.02,puff=.8); X,_=relax(X,R0,F,.02,1700,kb=.2,damp=.95,ease=700); k=np.exp(-(((X[:,0]+.1)/.52)**2+((X[:,1]-.05)/.36)**2)); X[:,2]-=np.where(X[:,2]>0,k*X[:,2]*.5,0)
    X[:,2]+=.012*np.sin(X[:,0]*9+np.sin(X[:,1]*7)*2)*(X[:,2]>.05); ob.shape_key_clear(); ob.data.vertices.foreach_set('co',X.astype('f').ravel()); ob.data.update(); ob.data.materials.append(mat('cotton',.82,0,.95,'weave',220,.12,sheen=.4)); s=ob.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=2; ob.rotation_euler=(R(34),0,R(-8)); ob.scale=(1.12,)*3
def lentils():
    g=root((0,0,24),(-.1,0,-.42),1.1); c=mat('card',.55,0,.75,'grain',26,.1); W,D,H=.92,.34,1.36
    p=link(bpy.data.objects.new('h',None)); p.parent=g; p.location=(-.5,0,.24); p.rotation_euler=(0,R(74),0)
    b=box((W,D,H),c,(0,0,0),b=.012,parent=p); cut(b,box((W-.03,D-.03,H),c,(0,0,.05),b=0,parent=p))
    for s,ax in ((1,1),(-1,1)): box((W,.24,.014),c,(0,s*(D/2+.09),H/2+.07),(s*-52,0,0),b=.004,parent=p)
    box((W+.012,D+.012,.5),mat('band',.1,0,.55),(0,0,-.12),b=.012,parent=p)
    for z in (.2,-.44): box((W+.014,D+.014,.03),mat('ln',.85,0,.55),(0,0,z),b=.004,parent=p)
    me=mesh(lambda bm:(bmesh.ops.create_uvsphere(bm,u_segments=18,v_segments=10,radius=.05),bmesh.ops.scale(bm,vec=(1,1,.42),verts=bm.verts))); [setattr(q,'use_smooth',True) for q in me.polygons]; ms=[mat(f'len{i}',c0,0,.42,'grain',14,.06) for i,c0 in enumerate((.3,.42,.55))]; mes=[]
    for m in ms: q=me.copy(); q.materials.append(m); mes.append(q)
    hgt={}
    for i in range(1500):
        u=rng.random()**.62; a=rng.normal(0,.62); x=.18+u*1.35*math.cos(a)*1.0; y=u*.95*math.sin(a); cell=(round(x/.062),round(y/.062)); n=hgt.get(cell,0); lim=int(1+6*math.exp(-((x-.28)/.34)**2-(y/.24)**2))
        if n>=lim: continue
        hgt[cell]=n+1; o=link(bpy.data.objects.new('le',mes[i%3])); o.parent=g; o.location=(x,y,-.2+n*.036); o.rotation_euler=(rng.normal(0,.35+.25*n),rng.normal(0,.35+.25*n),rng.uniform(0,6))
def carton():
    g=root((0,0,-32),(0,0,-.28),1.12); c=mat('kraft',.5,0,.85,'grain',18,.12); W,D,H=1.5,1.15,1.0; t=.03
    for s,l,r in (((W,t,H),(0,-D/2,0),0),((W,t,H),(0,D/2,0),0),((t,D,H),(-W/2,0,0),0),((t,D,H),(W/2,0,0),0),((W,D,t),(0,0,-H/2),0)): box(s,c,l,b=.006,parent=g)
    for ax,s in (('x',-1),('x',1),('y',-1),('y',1)):
        if ax=='x': p=link(bpy.data.objects.new('f',None)); p.parent=g; p.location=(s*W/2,0,H/2); p.rotation_euler=(0,R(s*(118 if s>0 else 128)-0),0); box((t,D,.56),c,(0,0,.28),b=.006,parent=p)
        else: p=link(bpy.data.objects.new('f',None)); p.parent=g; p.location=(0,s*D/2,H/2); p.rotation_euler=(R(-s*(124 if s<0 else 38)),0,0); box((W,t,.56),c,(0,0,.28),b=.006,parent=p)
    box((.3,t+.008,H*.42),mat('tape',.72,0,.25),(0,-D/2,.3),b=.002,parent=g)
def keys():
    g=root((76,0,8),(0,0,.4),1.18); m=mat('brass',.8,1,.24,'grain',10,.04); s=mat('st',.8,1,.16); torus(.42,.03,s,(0,.1,0),parent=g); torus(.42,.03,s,(.0,.1,.05),(3,2,0),parent=g)
    for a,l,k in ((-31,1.0,0),(27,.9,2)):
        p=link(bpy.data.objects.new('k',None)); p.parent=g; p.location=(.42*math.sin(R(a)),.1-.42*math.cos(R(a)),.02+.05*k); p.rotation_euler=(R(6*(k-1)),R(12*(k-1)),R(a*.8))
        h=cyl(.27,.055,m,(0,-.16,0),b=.014,parent=p) if k!=1 else box((.46,.42,.055),m,(0,-.16,0),b=.05,parent=p); cut(h,cyl(.075,.3,m,(0,-.02,0),b=0,parent=p,n=32)); b=box((.13,l,.05),m,(0,-.34-l/2,0),b=.012,parent=p); 
        for i in range(6): cut(b,box((.09,.08,.3),m,(.075+.02*((i*7+k*3)%4)/3,-.52-i*(l-.3)/6,0),(0,0,45),b=0,parent=p))
        cut(b,box((.024,l*.95,.03),m,(-.02,-.4-l/2,.032),b=0,parent=p))
def mug():
    g=root((0,0,-28),(-.12,0,-.1),1.25); m=mat('glaze',.62,0,.16,coat=.5); lathe([(0,-.66),(.5,-.66),(.56,-.62),(.58,-.5),(.6,.6),(.585,.65),(.55,.65),(.53,.6),(.52,-.5),(.4,-.56),(0,-.56)],m,parent=g,sub=1); tube([(.56,0,.42),(.8,0,.46),(1.02,0,.32),(1.03,0,-.05),(.9,0,-.34),(.56,0,-.4)],.075,m,parent=g); cyl(.53,.01,mat('coffee',.03,0,.05,coat=1),(0,0,.36),b=0,parent=g)
    torus(.602,.012,mat('band',.1,0,.3),(0,0,.44),parent=g,flat=2)
def tape():
    g=root((68,0,-20),(0,0,0),1.3); m=mat('shell',.16,0,.36,'grain',60,.05); l=mat('label',.8,0,.6); s=box((1.9,1.2,.2),m,b=.045,parent=g)
    lab=box((1.62,.74,.03),l,(0,.1,.095),b=.05,parent=g); win=box((.86,.27,.3),m,(0,.06,.1),b=.05,parent=g); cut(lab,win); box((.8,.22,.02),mat('film',.03,0,.08,coat=1),(0,.06,.098),b=.01,parent=g)
    for x in (-.42,.42):
        c=cyl(.15,.5,m,(x,.06,0),b=0,parent=g); cut(lab,c); cut(s,c); torus(.13,.018,l,(x,.06,.09),parent=g)
        for i in range(6): a=i*math.pi/3; box((.05,.03,.1),l,(x+.1*math.cos(a),.06+.1*math.sin(a),.07),(0,0,math.degrees(a)),b=.004,parent=g)
    for y in (.4,.33): box((1.36,.012,.012),mat('ln',.2),(0,y,.111),b=0,parent=g)
    for x in (-.5,-.3,.3,.5): cut(s,cyl(.045,.5,m,(x,-.47,0),b=0,parent=g,n=32))
    for x in (-.86,.86):
        for y in (-.5,.5): cyl(.035,.02,mat('sc',.7,1,.3),(x,y,.1),b=.006,parent=g)
ALL={'lighter':lighter,'lit':lambda:lighter(True),'book':book,'record':record,'ring':ringA,'jewels':jewelbox,'ruin':colosseum,'pillow':pillow,'lentils':lentils,'carton':carton,'keys':keys,'mug':mug,'tape':tape}
VIEW={'ruin':(0,-7,3.7),'jewels':(0,-7,3.6),'lentils':(0,-7,3.6),'carton':(0,-7,3.7),'mug':(0,-7,2.6),'lighter':(0,-7.4,1.7),'lit':(0,-7.4,1.7)}
def stage(px,cam,samples):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=samples; sc.cycles.use_denoising=True; sc.cycles.max_bounces=5; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=px; sc.view_settings.view_transform='Raw'; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('T','4'))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; next(n for n in w.node_tree.nodes if n.type=='BACKGROUND').inputs[0].default_value=(.012,.012,.012,1)
    c=bpy.data.cameras.new('c'); c.lens=78; o=link(bpy.data.objects.new('c',c)); o.location=cam; o.rotation_euler=(-Vector(cam)).to_track_quat('-Z','Y').to_euler(); sc.camera=o
def lamp(loc,size,power,at=(0,0,0)):
    l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; o=link(bpy.data.objects.new('l',l)); o.location=loc; o.rotation_euler=(Vector(at)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def pixels(px):
    sc=bpy.context.scene; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_mode='RGBA'; sc.render.image_settings.color_depth='32'; f=tempfile.mktemp(suffix='.exr'); sc.render.filepath=f; bpy.ops.render.render(write_still=True); im=bpy.data.images.load(f); a=np.empty(px*px*4,'f'); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); a=a.reshape(px,px,4)[::-1]; al=np.clip(a[...,3],0,1); return a[...,:3]/np.maximum(al,1e-3)[...,None],al
def shot(px): c,al=pixels(px); return c.mean(2),al
def relief(px):
    # Which way every bit of it faces (red, green) and how far off it is (blue), so the page can turn it and relight it.
    m=bpy.data.materials.new('relief'); m.use_nodes=True; nt=m.node_tree; nt.nodes.clear(); N=nt.nodes.new; geo=N('ShaderNodeNewGeometry'); tr=N('ShaderNodeVectorTransform'); tr.vector_type='NORMAL'; tr.convert_from='WORLD'; tr.convert_to='CAMERA'; nt.links.new(geo.outputs['Normal'],tr.inputs[0])
    sp=N('ShaderNodeSeparateXYZ'); nt.links.new(tr.outputs[0],sp.inputs[0]); cam=N('ShaderNodeCameraData'); mix=N('ShaderNodeCombineXYZ')
    for i,(src,k,add) in enumerate([(sp.outputs[0],.5,.5),(sp.outputs[1],.5,.5),(cam.outputs['View Z Depth'],.2,-1.0)]):
        q=N('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; q.inputs[1].default_value=k; q.inputs[2].default_value=add; nt.links.new(src,q.inputs[0]); nt.links.new(q.outputs[0],mix.inputs[i])
    e=N('ShaderNodeEmission'); nt.links.new(mix.outputs[0],e.inputs[0]); o=N('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],o.inputs[0])
    sc=bpy.context.scene; bpy.context.view_layer.material_override=m; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.cycles.max_bounces=0; return pixels(px)
if __name__=='__main__':
    px,samples=int(sys.argv[1]),int(sys.argv[2]); out=os.path.abspath(sys.argv[3]); os.makedirs(out,exist_ok=True)
    for n in sys.argv[4:]:
        t=time.time(); bpy.ops.wm.read_factory_settings(use_empty=True); ALL[n](); stage(px,VIEW.get(n,(0,-7.4,2.0)),samples)
        if os.environ.get('RELIEF'): v,al=relief(px); np.savez_compressed(f'{out}/{n}-relief.npz',v=v.astype('f2'),al=al.astype('f2')); print('OK relief',n,round(time.time()-t),'s',flush=True); continue
        A=[lamp((-4.2,-2.6,3.4),(2.2,3.2),560),lamp((-1.2,-6.5,5.5),(2.5,1.2),90),lamp((-5.2,-6.2,.2),(3.4,2.2),130)]; B=[lamp((4.4,.6,2.4),(1.6,3.6),760),lamp((2.6,3.6,3.2),(3,1.4),260),lamp((6.2,-3.6,-.6),(1.1,5),90)]; P=[]
        for on,off in ((A,B),(B,A)):
            for l in on: l.hide_render=False
            for l in off: l.hide_render=True
            L,al=shot(px); P.append(L)
        np.savez_compressed(f'{out}/{n}.npz',a=P[0].astype('f2'),b=P[1].astype('f2'),al=al.astype('f2')); print('OK',n,round(time.time()-t),'s',flush=True)
