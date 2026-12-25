import bpy,bmesh,math,random,struct,base64,json
from mathutils import Vector as V, Matrix as M, Euler
from mathutils.bvhtree import BVHTree
random.seed(4)
def hexc(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in(0,2,4))
PL,WOOD,MET,FURM,GLOS,PAP,CLO,WET,WAX,LEA,GRN,SKIN,KNIT,HAIR,DEN=range(15)
SK='#ffd3b4';HR='#a8683a';CREAM='#f6ecd8';NVD='#26406e'
CM={'#ffd3b4':SKIN,'#ffa892':SKIN,'#a8683a':HAIR,'#f6ecd8':KNIT,'#26406e':DEN,'#2e8f86':GLOS,'#d81f3c':PL,'#fdfdfb':CLO,'#2a1710':PL,'#12333a':GLOS,'#fdfdfd':GLOS,'#7a2a22':PL,'#141019':GLOS,'#4fb866':GLOS,'#0a070d':GLOS,'#ffe95c':GLOS,'#ff9f45':FURM,'#fff1d8':FURM,'#d9682a':FURM,'#ff8f9c':FURM,'#f3cf9c':WOOD,'#8a5a33':WOOD,'#8a5a40':WOOD,'#ffc933':MET,'#1b1b33':GLOS,'#15132b':GLOS,'#c9213c':LEA,'#e8384f':LEA,'#ffd24a':MET,'#3fae6a':GRN,'#5cc987':GRN,'#fff8e6':PAP,'#d6455a':GLOS,'#2a2a3d':WAX}
for c in '#d7dbe6 #a9afc2 #ccd3e2 #c8cfdd #e6ebf5 #dfe4ef #b8bfd0'.split():CM[c]=MET
def matid(n,c,t):
    if t:return {'scarf':KNIT,'mob':FURM,'boss':FURM,'bossL':FURM,'bossR':FURM,'flower':PAP,'crayon':WAX,'weapon':PL,'book':CLO,'pine':PAP,'star':MET,'lamp':PL,'eraser':PAP}.get(n,PL)
    if n=='body' and c=='#ffd24a':return MET
    if n in('mob','boss') and c=='#ffffff':return GLOS
    if n in('hat2',) and c=='#fff1d8':return CLO
    if n in('eraser','buddy'):return {'#ffffff':WAX}.get(c,PAP if n=='eraser' else (GLOS if c=='#1b1b33' else PAP))
    return CM.get(c,PL)
class Part:
    def __init__(s,name,pivot=(0,0,0)): s.name=name;s.p=V(pivot);s.obs=[]
    def _fin(s,me,col,tint,loc,rot,scale,sub=0,bev=0,sharp=40):
        ob=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(ob)
        if bev:
            m=ob.modifiers.new('b','BEVEL');m.width=bev;m.segments=3;m.limit_method='ANGLE'
        if sub:
            m=ob.modifiers.new('s','SUBSURF');m.levels=sub
        dg=bpy.context.evaluated_depsgraph_get()
        me2=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));bpy.data.objects.remove(ob)
        mat=M.Translation(V(loc))@Euler([math.radians(a) for a in rot]).to_matrix().to_4x4()@M.Diagonal((*((scale,)*3 if isinstance(scale,(int,float)) else scale),1))
        me2.transform(mat)
        if mat.determinant()<0: me2.flip_normals()
        for p in me2.polygons:p.use_smooth=True
        me2.set_sharp_from_angle(angle=math.radians(sharp)); me2.update()
        s.obs.append((me2,hexc(col),tint,matid(s.name,col,tint))); return s
    def bm(s,f,col,tint=0,loc=(0,0,0),rot=(0,0,0),scale=1,**k):
        b=bmesh.new();f(b);bmesh.ops.recalc_face_normals(b,faces=b.faces);me=bpy.data.meshes.new('m');b.to_mesh(me);b.free();return s._fin(me,col,tint,loc,rot,scale,**k)
    def ball(s,col,loc,scale,u=18,v=12,**k): return s.bm(lambda b:bmesh.ops.create_uvsphere(b,u_segments=u,v_segments=v,radius=1),col,loc=loc,scale=scale,sharp=80,**k)
    def box(s,col,loc,scale,bev=.05,**k):
        sc=scale
        return s.bm(lambda b:(bmesh.ops.create_cube(b,size=1),bmesh.ops.scale(b,vec=sc,verts=b.verts)),col,loc=loc,bev=bev,**k)
    def cone(s,col,loc,r1,r2,h,seg=16,sharp=40,**k): return s.bm(lambda b:bmesh.ops.create_cone(b,cap_ends=True,segments=seg,radius1=r1,radius2=r2,depth=h),col,loc=loc,sharp=sharp,**k)
    def lathe(s,prof,col,seg=20,bend=None,sharp=50,**k):
        def f(b):
            rings=[]
            for r,z in prof:
                rings.append([b.verts.new((0,0,z))] if r<1e-4 else [b.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for i in range(seg)])
            for A,B in zip(rings,rings[1:]):
                for i in range(seg):
                    j=(i+1)%seg
                    if len(A)==1 and len(B)==1:continue
                    if len(A)==1:b.faces.new((A[0],B[j],B[i]))
                    elif len(B)==1:b.faces.new((A[i],A[j],B[0]))
                    else:b.faces.new((A[i],A[j],B[j],B[i]))
            if len(rings[0])>1:b.faces.new(rings[0])
            if len(rings[-1])>1:b.faces.new(rings[-1])
            if bend:
                for v in b.verts: v.co=V(bend(v.co))
        return s.bm(f,col,sharp=sharp,**k)
    def tube(s,pts,r,col,seg=8,closed=False,**k):
        pts=[V(p) for p in pts];n=len(pts);rr=r if isinstance(r,list) else [r]*n
        def f(b):
            R=[]
            for i,p in enumerate(pts):
                t=((pts[(i+1)%n]-pts[i-1]) if closed else (pts[min(i+1,n-1)]-pts[max(i-1,0)])).normalized()
                a=t.cross(V((0,0,1)));a=a if a.length>.05 else t.cross(V((0,1,0)));a.normalize();c=t.cross(a)
                R.append([b.verts.new(p+(a*math.cos(2*math.pi*j/seg)+c*math.sin(2*math.pi*j/seg))*rr[i]) for j in range(seg)])
            for i in range(n if closed else n-1):
                A,B=R[i],R[(i+1)%n]
                for j in range(seg):b.faces.new((A[j],A[(j+1)%seg],B[(j+1)%seg],B[j]))
            if not closed:b.faces.new(R[0]);b.faces.new(R[-1])
        return s.bm(f,col,sharp=70,**k)
    def poly(s,pts,th,col,**k): # xz outline extruded in y
        def f(b):
            fc=b.faces.new([b.verts.new((x,-th/2,z)) for x,z in pts]);r=bmesh.ops.extrude_face_region(b,geom=[fc]);bmesh.ops.translate(b,vec=(0,th,0),verts=[v for v in r['geom'] if isinstance(v,bmesh.types.BMVert)])
        return s.bm(f,col,**k)
def circ(c,r,n=20,plane='xz',ry=None):
    ry=ry or r
    return [(c[0]+r*math.cos(2*math.pi*i/n),c[1],c[2]+ry*math.sin(2*math.pi*i/n)) for i in range(n)]
OUT={};BLOB=bytearray();STAT={}
dirs=[]
for i in range(40):
    z=(i+.5)/40;a=i*2.39996;r=math.sqrt(1-z*z);dirs.append(V((r*math.cos(a),r*math.sin(a),z)))
def export(parts,ao=.6,maxd=.5,ground=True,strength=.75):
    vs=[];fs=[]
    for p in parts:
        for me,_,_,_ in p.obs:
            o=len(vs);vs+=[v.co.copy() for v in me.vertices];fs+=[[o+i for i in q.vertices] for q in me.polygons]
    zs=[v.z for v in vs];z0,z1=min(zs),max(zs)
    if ground:
        o=len(vs);vs+=[V((-9,-9,z0)),V((9,-9,z0)),V((9,9,z0)),V((-9,9,z0))];fs.append([o,o+1,o+2,o+3])
    bv=BVHTree.FromPolygons(vs,fs)
    def occ(p,n):
        q=n.to_track_quat('Z','Y');h=0
        for d in dirs:
            r=bv.ray_cast(p+n*.012,q@d,maxd)
            if r[0] is not None:h+=1-r[3]/maxd*.7
        return h/len(dirs)
    for p in parts:
        key={};P=[];N=[];C=[];I=[]
        for me,col,tint,mid in p.obs:
            me.calc_loop_triangles();cn=me.corner_normals;cache={}
            for t in me.loop_triangles:
                for li in t.loops:
                    vi=me.loops[li].vertex_index;n=V(cn[li].vector);k=(id(me),vi,round(n.x,1),round(n.y,1),round(n.z,1))
                    if k not in key:
                        key[k]=len(P);co=me.vertices[vi].co
                        a=1-strength*.8*occ(co,n); a=max(.32,a)
                        sh=V((a**.55,a**1.1,a**1.25)) if mid==SKIN else V((a**1.25,a**1.15,a**.95)) if not tint else V((a,a,a))
                        c=[min(1,col[j]*sh[j]) for j in range(3)]
                        if mid==SKIN and p.name in('head','blink') and co.y<0:
                            bl=max(0,1-math.hypot((abs(co.x)-.47)/.21,(co.z-1.375)/.15))**.7*.75
                            c=[c[0],c[1]*(1-bl*.42),c[2]*(1-bl*.30)]
                        P.append(co-p.p);N.append(n);C.append((*c,(tint*128+mid)/255))
                    I.append(key[k])
        mx=max(max(abs(x) for x in q) for q in P) or 1
        off=len(BLOB)
        for q in P: BLOB.extend(struct.pack('<3h',*[int(round(x/mx*32767)) for x in(q.x,q.z,-q.y)]))
        for n in N: BLOB.extend(struct.pack('<3b',*[int(round(max(-1,min(1,x))*127)) for x in(n.x,n.z,-n.y)]))
        for c in C: BLOB.extend(struct.pack('<4B',*[int(round(x*255)) for x in c]))
        BLOB.extend(b'\0'*(len(BLOB)%2))
        BLOB.extend(struct.pack('<%dH'%len(I),*I))
        BLOB.extend(b'\0'*(len(BLOB)%2))
        OUT[p.name]=[off,len(P),len(I),round(mx,5),[round(p.p.x,4),round(p.p.z,4),round(-p.p.y,4)]]
        STAT[p.name]=len(I)//3
S=lambda a:a
# ---------- hero kid ----------
FUR='#ff9f45';CR='#fff1d8';DK='#d9682a';NV='#1d2a5e';RED='#e8384f'
HC=V((0,0,1.62));HS=(.76,.66,.62)
def hp(az,el,off=1.0):   # 頭の表面の点（az:0=正面, el:上向き）
    a,e=math.radians(az),math.radians(el);z=math.sin(e);w=1+.10*max(0,-z+.15)
    return V((math.sin(a)*math.cos(e)*HS[0]*w,-math.cos(a)*math.cos(e)*HS[1],z*HS[2]))*off+HC
def headbm(b):
    bmesh.ops.create_uvsphere(b,u_segments=64,v_segments=44,radius=1)
    for v in b.verts:
        z=v.co.z;w=1+.10*max(0,-z+.15);v.co=V((v.co.x*HS[0]*w,v.co.y*HS[1],z*HS[2]*(1 if z>0 else .93)))+HC
def cap(cut,up=True):
    def f(b):
        bmesh.ops.create_uvsphere(b,u_segments=28,v_segments=22,radius=1)
        bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<cut],context='VERTS')
    return f
head=Part('head',(0,0,1.12));blink=Part('blink',(0,0,1.12))
head.bm(headbm,SK,sharp=120)
EY=-.455;EZ=1.625
for x in(-1,1):
    head.ball(SK,(x*.755,.03,1.55),(.085,.13,.155),u=18,v=14);head.ball('#ffa892',(x*.80,-.035,1.55),(.045,.075,.095),u=14,v=10)
    head.ball('#fdfdfd',(x*.285,EY,EZ),(.205,.165,.232),u=36,v=26)
    ix=x*.262
    head.ball('#12333a',(ix,EY-.093,EZ-.005),(.148,.090,.168),u=30,v=20)
    head.ball('#2e8f86',(ix,EY-.100,EZ-.007),(.134,.089,.153),u=30,v=20)
    head.ball('#0a070d',(ix,EY-.110,EZ-.005),(.096,.088,.113),u=24,v=16)
    head.ball('#ffffff',(ix+.052,EY-.188,EZ+.066),(.040,.014,.046),u=14,v=10)
    head.ball('#ffffff',(ix-.050,EY-.188,EZ-.066),(.021,.009,.024),u=10,v=8)
    head.bm(cap(.72),SK,loc=(x*.285,EY,EZ),scale=(.216,.182,.246),rot=(-30,0,0),sharp=120)
    head.tube([(x*(.285-.205*math.cos(t)),EY-.110*math.sin(t)-.035,EZ+.110+.100*math.sin(t)) for t in [i*math.pi/12 for i in range(1,12)]],[.004,.008,.011,.013,.014,.014,.014,.014,.013,.011,.006],'#2a1710',seg=6)
    blink.bm(cap(-.62),SK,loc=(x*.285,EY,EZ),scale=(.220,.215,.250),rot=(28,0,0),sharp=120)
    blink.tube([(x*.285-.17*math.cos(t),EY-.185*math.sin(t)-.02,EZ-.045-.05*math.sin(t)) for t in [i*math.pi/12 for i in range(1,12)]],.013,'#2a1710',seg=6)
    # 太い まるメガネ
    head.tube([(x*.292+.272*math.cos(i*math.pi/20),-.690+.035*abs(math.cos(i*math.pi/20)),EZ+.272*math.sin(i*math.pi/20)) for i in range(40)],.040,'#d81f3c',seg=12,closed=True)
    head.tube([(x*.545,-.655,EZ+.05),(x*.67,-.52,EZ+.05),(x*.765,-.20,EZ+.03),(x*.79,.04,EZ+.02)],[.040,.036,.028,.024],'#d81f3c',seg=10)
    head.tube([hp(x*15,35.5,1.03),hp(x*22,38.5,1.045),hp(x*30,36,1.03)],[.016,.026,.014],HR,seg=8)
head.tube([(-.055,-.700,EZ+.055),(0,-.712,EZ+.085),(.055,-.700,EZ+.055)],.034,'#d81f3c',seg=12)
head.ball('#ffa892',(0,-.672,1.490),(.058,.052,.045),u=20,v=14)
head.tube([hp(a,-22.5-8*math.cos(a/15*math.pi/2),1.006) for a in range(-15,16,2)],[.007]+[.0155]*14+[.007],'#7a2a22',seg=8)
# 髪：ふくらんだ かみたば を ならべる
def hcap(b):
    bmesh.ops.create_uvsphere(b,u_segments=40,v_segments=28,radius=1)
    bmesh.ops.delete(b,geom=[v for v in b.verts if (v.co.z<.56 if v.co.y<-.25 else v.co.z<-.42 if v.co.y>.12 else v.co.z<.12)],context='VERTS')
head.bm(hcap,HR,loc=HC,scale=(HS[0]*1.045,HS[1]*1.06,HS[2]*1.06),sharp=120)
def lock(az0,az1,e0,e1,rad,lift=1.08,tip=1.10,n=9):
    P_=[];Q=[]
    for i in range(n):
        t=i/(n-1);P_.append(hp(az0+(az1-az0)*t**1.3,e0+(e1-e0)*t,lift+(tip-lift)*t+.05*math.sin(t*math.pi)));Q.append(rad*(.35+.95*math.sin(min(1,t*1.5+.25)*math.pi/2))*(1-t**3.2)+.004)
    head.tube(P_,Q,HR,seg=10)
random.seed(8)
for a0,a1,e1,rd,tp in((-62,-70,14,.13,1.13),(-46,-60,30,.135,1.18),(-30,-46,41,.14,1.22),(-8,-26,46,.15,1.25),(14,-2,47,.14,1.22),(30,22,45,.14,1.22),(44,44,36,.135,1.18),(60,66,16,.13,1.14)):lock(a0+16,a1,78,e1,rd,1.08,tp)
for k in range(13):
    a=74+k*17.7;lock(a*.96+6,a+random.uniform(-9,9),74,random.uniform(-36,-20) if 100<a<262 else 0,.15,1.08,1.22)
for a,e,rd in((20,50,.13),(-20,52,.13),(60,46,.13),(-60,44,.13),(100,40,.14),(-100,38,.14),(145,44,.14),(-145,40,.14),(180,34,.14)):lock(a-22,a+10,82,e,rd,1.14,1.34)
head.tube([(.02,.0,2.24),(.05,.02,2.44),(.17,.0,2.60),(.33,-.03,2.56)],[.07,.075,.055,.004],HR,seg=8)
head.tube([(-.03,.03,2.24),(-.07,.06,2.35),(-.16,.05,2.40)],[.04,.034,.004],HR,seg=8)
body=Part('body',(0,0,.55))
body.lathe([(0,.47),(.33,.47),(.40,.50),(.425,.56),(.415,.70),(.375,.86),(.30,.99),(.20,1.08),(0,1.12)],CREAM,seg=40,sharp=80)
body.tube([(.405*math.cos(i*math.pi/20),.405*math.sin(i*math.pi/20),.505) for i in range(40)],.045,CREAM,seg=10,closed=True)
body.lathe([(0,.36),(.30,.36),(.36,.40),(.36,.50),(0,.52)],NVD,seg=32,sharp=80)
body.box(RED,(0,.47,.80),(.60,.30,.60),bev=.09);body.box('#c9213c',(0,.55,.93),(.63,.22,.42),bev=.08);body.box('#ffd24a',(0,.67,.72),(.12,.05,.09),bev=.02)
for x in(-1,1): body.tube([(x*.2,.30,1.05),(x*.26,.02,1.10),(x*.30,-.27,.97),(x*.34,-.33,.76),(x*.40,-.12,.60),(x*.34,.30,.56)],.036,'#c9213c')
scarf=Part('scarf',(0,0,1.06))
scarf.tube([(.355*math.cos(a*math.pi/18),.325*math.sin(a*math.pi/18),1.045+.025*math.sin(a*math.pi/9+1)) for a in range(36)],.115,'#ffffff',seg=16,closed=True,tint=1)
scarf.ball('#ffffff',(.17,.30,1.07),(.13,.11,.11),u=14,v=10,tint=1)
parts=[head,body,scarf]
for n,x in(('armL',1),('armR',-1)):
    a=Part(n,(x*.32,0,.96));a.tube([(x*.27,0,.98),(x*.36,-.01,.86),(x*.42,-.03,.72),(x*.445,-.045,.64)],[.11,.13,.135,.13],CREAM,seg=20)
    a.tube([(x*.44,-.04,.655),(x*.452,-.05,.605)],[.128,.124],CREAM,seg=18)
    a.ball(SK,(x*.46,-.06,.52),(.115,.115,.115),u=20,v=14);a.ball(SK,(x*.39,-.145,.55),(.045,.055,.065),u=12,v=10,rot=(20,x*25,0))
    for q in(-1,0,1):a.ball(SK,(x*.475+q*.055,-.125,.455),(.040,.055,.05),u=12,v=10)
    parts.append(a)
for n,x in(('legL',1),('legR',-1)):
    a=Part(n,(x*.18,0,.46));a.tube([(x*.17,0,.48),(x*.185,0,.35),(x*.19,0,.29)],[.17,.18,.185],NVD,seg=20);a.tube([(x*.19,0,.32),(x*.19,0,.17)],[.10,.095],SK,seg=16);a.tube([(x*.19,0,.235),(x*.19,0,.14)],[.112,.108],'#fdfdfb',seg=16)
    a.ball('#d81f3c',(x*.19,-.02,.115),(.155,.20,.115),u=24,v=16);a.ball('#ffffff',(x*.19,-.155,.095),(.152,.135,.092),u=24,v=16);a.box('#ffffff',(x*.19,-.07,.032),(.315,.47,.065),bev=.03)
    for q in range(3):a.tube([(x*.19-.07,-.045-q*.035,.205-q*.014),(x*.19+.07,-.045-q*.035,.205-q*.014)],.013,'#ffffff',seg=6)
    parts.append(a)
export(parts,maxd=.40,strength=.75);export([blink],ground=False,strength=.3)
# giant pencil weapon (along z, grip at origin)
w=Part('weapon')
def pencil(p,L,r,z0,tint=1,col='#ffffff',seg=6,band=True):
    p.cone(col,(0,0,z0+L/2),r,r,L,seg=seg,tint=tint,sharp=30)
    p.cone('#f3cf9c',(0,0,z0+L+r*1.25),r*1.0,r*.36,r*2.5,seg=seg*2,sharp=60)
    p.cone('#2a2a3d' if not tint else '#ffffff',(0,0,z0+L+r*3.0),r*.37,r*.03,r*1.1,seg=seg*2,tint=tint,sharp=60)
    if band:
        p.cone('#d7dbe6',(0,0,z0-r*.35),r*1.06,r*1.06,r*.8,seg=16);p.cone('#a9afc2',(0,0,z0-r*.35),r*1.12,r*1.12,r*.14,seg=16)
        p.cone('#ff8fa3',(0,0,z0-r*1.35),r*.98,r*.98,r*1.3,seg=16,bev=.25*r)
pencil(w,1.75,.155,-.45);export([w],ground=False)
# ---------- enemy ----------
e=Part('mob')
def drop(co):
    k=max(0,co.z-.70);return (co.x+k*k*1.0,co.y+k*.10,co.z-k*k*.35)
e.lathe([(0,.05),(.28,.06),(.43,.22),(.47,.42),(.41,.62),(.26,.78),(.13,.89),(.06,1.00),(0,1.06)],'#ffffff',seg=16,bend=drop,tint=1,sharp=120)
for x in(-1,1):
    e.ball('#fdfdfd',(x*.165,-.45,.47),(.125,.075,.150),u=14,v=10)
    e.ball('#15132b',(x*.150,-.505,.465),(.082,.040,.106),u=12,v=8)
    e.ball('#ffffff',(x*.150+.03,-.545,.515),(.027,.010,.034),u=8,v=6)
    e.ball('#ff8fa8',(x*.300,-.43,.335),(.070,.035,.045),u=10,v=6)
    e.ball('#e4defa',(x*.17,-.08,.05),(.12,.17,.075),u=8,v=6,tint=1)
e.tube([(-.05,-.512,.335),(0,-.518,.310),(.05,-.512,.335)],.014,'#4a2a5a',seg=5)
export([e],maxd=.4,strength=.55)
# ---------- boss ----------
b=Part('boss',(0,0,0))
def bd(co):
    k=max(0,co.z-2.3);return(co.x+k*.0,co.y+k*.2,co.z)
b.lathe([(0,.1),(1.05,.12),(1.45,.45),(1.55,.95),(1.42,1.55),(1.12,2.1),(.75,2.5),(.35,2.72),(0,2.78)],'#ffffff',seg=32,tint=1,sharp=80,bend=bd)
b.ball('#ffffff',(0,-.55,.85),(1.0,.92,.62),u=24,v=14,tint=1)
for x in(-1,1):
    b.ball('#ffe95c',(x*.46,-1.14,1.72),(.30,.16,.32),u=18,v=12)
    b.ball('#15132b',(x*.40,-1.285,1.69),(.12,.05,.17),u=14,v=10)
    b.ball('#ffffff',(x*.40+.05,-1.33,1.77),(.04,.02,.05),u=8,v=6)
    b.tube([(x*.18,-1.36,1.90),(x*.48,-1.28,2.08),(x*.82,-1.02,2.20)],[.07,.10,.05],'#15132b',seg=8)
    b.ball('#c9c4e6',(x*.62,-.35,.16),(.42,.58,.24),u=16,v=10,tint=1)
b.tube([(-.52,-1.33,1.18),(-.25,-1.44,1.05),(.0,-1.47,1.02),(.25,-1.44,1.05),(.52,-1.33,1.18)],[.03,.09,.11,.09,.03],'#15132b',seg=8)
for x in(-.24,.24): b.cone('#ffffff',(x,-1.49,1.07),.075,.0,.18,seg=8,rot=(180,0,0))
bp=[b]
for n,x in(('bossL',1),('bossR',-1)):
    a=Part(n,(x*1.35,0,1.45));a.tube([(x*1.25,0,1.45),(x*1.62,-.08,1.28),(x*1.85,-.22,1.0)],[.26,.28,.30],'#ffffff',seg=14,tint=1)
    a.ball('#ffffff',(x*1.93,-.30,.82),(.42,.42,.40),u=18,v=12,tint=1)
    for i in(-1,0,1): a.ball('#c9c4e6',(x*1.93+i*.2,-.66,.78),(.12,.12,.15),u=10,v=8,tint=1)
    bp.append(a)
export(bp,maxd=1,strength=.65)
G='#ffc933'
h=Part('hat1');h.cone(G,(0,0,.18),.62,.68,.36,seg=24)
for i in range(6):
    a=i*math.pi/3+.52;h.cone(G,(.62*math.cos(a),.62*math.sin(a),.52),.2,.02,.5,seg=8);h.ball(RED,(.62*math.cos(a),.62*math.sin(a),.80),.09,u=10,v=8)
h.ball('#46c7f0',(0,-.64,.19),(.13,.07,.13),u=12,v=8);export([h],ground=False)
h=Part('hat2') # paint palette beret + brush
h.lathe([(.55,0),(.62,.08),(.95,.22),(.98,.36),(.7,.52),(.2,.58),(0,.58)],'#fff1d8',seg=26)
for i,c in enumerate(['#ff4f6d','#ffc933','#35c98b','#3aa0ff','#a565f0']):
    a=-2.6+i*.55;h.ball(c,(.62*math.cos(a),.62*math.sin(a),.50),(.17,.17,.1),u=12,v=8)
h.tube([(.2,.2,.5),(.75,.3,1.35)],.06,'#8a5a33');h.ball('#3aa0ff',(.83,.31,1.48),(.11,.11,.2),u=10,v=8,rot=(0,30,0));export([h],ground=False)
h=Part('hat3') # scissor horns
for x in(-1,1):
    h.poly([(0,0),(.16,.05),(.42,.9),(.62,1.5),(.2,1.0),(-.08,.2)],.09,'#e6ebf5',loc=(x*.42,0,0),scale=(x,1,1),bev=.02)
    h.tube(circ((x*.45,0,-.05),.24,18),.085,'#ff7a2e',closed=True)
export([h],ground=False)
h=Part('hat4') # demon king crown
h.cone('#5b3fd1',(0,0,.2),.66,.74,.4,seg=24);h.cone(G,(0,0,.04),.72,.72,.1,seg=24);h.cone(G,(0,0,.40),.79,.79,.1,seg=24)
for x in(-1,1): h.tube([(x*.6,0,.25),(x*1.05,0,.45),(x*1.35,-.05,.95),(x*1.2,-.1,1.5)],[.2,.18,.13,.02],'#f4e9ff',seg=12)
h.poly([(.0+(.42 if i%2==0 else .19)*math.sin(i*math.pi/5),.75+(.42 if i%2==0 else .19)*math.cos(i*math.pi/5)) for i in range(10)],.14,'#ffe95c',loc=(0,-.66,0),bev=.03);export([h],ground=False)
# buddy eraser
p=Part('buddy');p.box('#ffffff',(0,0,.62),(.46,.30,.34),bev=.09);p.box('#3a7bff',(0,0,.32),(.50,.34,.40),bev=.05);p.box('#ffffff',(0,0,.32),(.515,.352,.13),bev=.02)
for x in(-1,1):
    p.ball('#1b1b33',(x*.1,-.16,.65),(.035,.02,.05),u=10,v=8);p.ball('#ff9aa8',(x*.17,-.15,.58),(.04,.02,.025),u=8,v=6);p.ball('#ffffff',(x*.36,0,.42),(.17,.05,.1),u=10,v=8,rot=(0,x*-25,0))
export([p],ground=False)
# ---------- props ----------
def prop(n,f,**k):
    p=Part(n);f(p);export([p],**{**dict(maxd=1.2,strength=.7),**k})
prop('pencil',lambda p:pencil(p,5,.42,0,band=False))
def crayon(p):
    p.cone('#ffffff',(0,0,1.4),.42,.42,2.8,seg=18,tint=1);p.cone('#ffffff',(0,0,3.15),.36,.14,.7,seg=18,tint=1,bev=.05)
    for z in(.5,2.45):p.cone('#33305a',(0,0,z),.435,.435,.12,seg=18)
prop('crayon',crayon)
def brush(p):
    p.lathe([(0,0),(.16,.05),(.2,1.2),(.15,2.8),(.2,3.4)],'#ffffff',seg=12,tint=1);p.cone('#ccd3e2',(0,0,3.75),.21,.27,.75,seg=14)
    p.lathe([(.25,4.05),(.42,4.5),(.44,4.9),(.28,5.4),(.06,5.9),(0,5.95)],'#f2e2c4',seg=14);p.lathe([(.445,4.88),(.30,5.41),(.08,5.93),(0,5.99)],'#ffffff',seg=14,tint=1)
prop('brush',brush)
def tube_(p):
    p.poly([(-.62,0),(.62,0),(.5,2.1),(-.5,2.1)],.52,'#fbfaf5',bev=.16);p.box('#c8cfdd',(0,0,.06),(1.34,.3,.24),bev=.04);p.box('#ffffff',(0,0,1.05),(1.13,.56,.75),bev=.05,tint=1)
    p.cone('#ffffff',(0,0,2.38),.26,.22,.55,seg=12,tint=1)
prop('tube',tube_)
prop('eraser',lambda p:(p.box('#ffffff',(0,0,.5),(1.9,1.0,.95),bev=.16),p.box('#ffffff',(-.3,0,.5),(1.25,1.04,.99),bev=.05,tint=1),p.box('#fffaf0',(-.3,0,.5),(.35,1.06,1.01),bev=.03)))
def ruler(p):
    p.box('#ffffff',(0,0,.55),(4,.14,1.1),bev=.05,tint=1)
    for i in range(19):p.box('#33305a',(-1.8+i*.2,-.06,1.1-(.17 if i%5 else .28)/1),(.035,.06,(.3 if i%5 else .52)),bev=0)
prop('ruler',ruler)
def book(p):
    p.box('#fff8e6',(.05,0,.3),(2.2,1.5,.46),bev=.03);p.box('#ffffff',(0,0,.56),(2.4,1.7,.09),bev=.04,tint=1);p.box('#ffffff',(0,0,.045),(2.4,1.7,.09),bev=.04,tint=1);p.box('#ffffff',(-1.16,0,.3),(.12,1.7,.58),bev=.05,tint=1);p.box('#ffd24a',(-1.225,0,.3),(.03,1.1,.2),bev=0)
prop('book',book)
def pine(p):
    p.cone('#8a5a40',(0,0,.3),.2,.16,.6,seg=6)
    for i in range(3):p.cone('#ffffff',(0,0,1.0+i*.75),1.15-i*.28,.08,1.15,seg=8,rot=(0,0,i*20),tint=1,sharp=5)
prop('pine',pine)
def flower(p):
    p.tube([(0,0,0),(.04,0,.5),(0,0,.95)],.05,'#3fae6a',seg=6);p.ball('#5cc987',(.18,0,.3),(.2,.09,.05),u=10,v=6,rot=(0,-30,0))
    for i in range(6):a=i*math.pi/3;p.ball('#ffffff',(.24*math.cos(a),-.02,1.05+.24*math.sin(a)),(.16,.07,.16),u=10,v=6,tint=1)
    p.ball('#ffd24a',(0,-.05,1.05),(.14,.09,.14),u=10,v=6)
prop('flower',flower)
def cloud(p):
    for x,z,r in((-1.3,.55,.6),(-.5,.85,.9),(.5,.95,.8),(1.3,.55,.62),(0,.45,.8)):p.ball('#ffffff',(x,0,z),(r,r*.7,r*.85),u=16,v=10,tint=1)
prop('cloud',cloud,strength=.35)
def lamp(p):
    p.cone('#4a3a8a',(0,0,.1),.5,.42,.2,seg=18,bev=.04);p.tube([(0,0,.2),(0,0,2.3),(.12,-.05,2.75),(.45,-.2,3.0)],.075,'#4a3a8a')
    p.lathe([(.62,-.25),(.5,.1),(.22,.42),(.1,.5),(0,.5)],'#ffffff',seg=18,tint=1,loc=(.62,-.3,2.82),rot=(18,22,0));p.ball('#fff3b0',(.56,-.33,2.66),.27,u=14,v=10)
prop('lamp',lamp)
def hill(p): p.lathe([(5,0),(4.6,1.2),(3.6,2.5),(2.0,3.4),(.7,3.75),(0,3.8)],'#ffffff',seg=26,tint=1,sharp=90)
prop('hill',hill,strength=.2)
prop('star',lambda p:p.poly([((.6 if i%2==0 else .28)*math.sin(i*math.pi/5),(.6 if i%2==0 else .28)*math.cos(i*math.pi/5)) for i in range(10)],.26,'#ffffff',tint=1,bev=.07),ground=False,strength=.2)
def bucket(p):
    p.cone('#dfe4ef',(0,0,.55),.55,.68,1.1,seg=22);p.cone('#ffffff',(0,0,1.09),.60,.60,.06,seg=22,tint=1);p.tube([(.69*math.cos(i*math.pi/12),.69*math.sin(i*math.pi/12),1.1) for i in range(24)],.05,'#b8bfd0',closed=True,seg=6)
    for x,l in((-.3,.5),(.05,.75),(.35,.38)):p.ball('#ffffff',(x,-.62+abs(x)*.25,1.0-l*.4),(.12,.08,l*.55),u=10,v=8,tint=1)
prop('bucket',bucket)
open('models.js','w').write('// Blenderで作った3Dモデル（build.py から書き出し）\nexport const META='+json.dumps(OUT)+';\nexport const DATA="'+base64.b64encode(bytes(BLOB)).decode()+'";\n')
print(STAT,len(BLOB))
