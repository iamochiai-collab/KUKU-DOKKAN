# 本物っぽい背景（360度）を Blender Cycles で描く:  python3 pano.py 番号 幅 サンプル 出力
import bpy,bmesh,math,random,sys
from mathutils import Vector as V, noise, Matrix as M
K,W,SP,OUT=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;random.seed(K+3);R=random.uniform
S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=SP;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.transparent_max_bounces=4
S.render.resolution_x=W;S.render.resolution_y=W//2;S.render.image_settings.file_format='PNG';S.render.filepath=OUT
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast' if K<3 else 'None'
cd=bpy.data.cameras.new('c');cd.type='PANO'
try: cd.panorama_type='EQUIRECTANGULAR'
except Exception: cd.cycles.panorama_type='EQUIRECTANGULAR'
cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);cam.location=(0,0,1.7);cam.rotation_euler=(math.pi/2,0,0);S.camera=cam
def mat(name,col,rough=.8,metal=0,col2=None,scale=6,bump=0,emit=0,trans=0,det=6,stretch=(1,1,1)):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if trans:b.inputs['Transmission Weight'].default_value=trans
    if emit:b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=emit
    if col2 or bump:
        t=n.new('ShaderNodeTexCoord');mp=n.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=scale;no.inputs['Detail'].default_value=det
        l.new(t.outputs['Object'],mp.inputs[0]);l.new(mp.outputs[0],no.inputs['Vector'])
        if col2:
            r=n.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.35;r.color_ramp.elements[1].position=.65;r.color_ramp.elements[0].color=(*col,1);r.color_ramp.elements[1].color=(*col2,1);l.new(no.outputs[0],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color'])
        if bump:
            bp=n.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.3;l.new(no.outputs[0],bp.inputs['Height']);l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def randtint(m,cols):  # 物ごとに色をかえる
    n=m.node_tree.nodes;l=m.node_tree.links;b=next(x for x in n if x.type=='BSDF_PRINCIPLED');o=n.new('ShaderNodeObjectInfo');r=n.new('ShaderNodeValToRGB');e=r.color_ramp.elements
    while len(e)<len(cols):e.new(.5)
    for i,c in enumerate(cols):e[i].position=i/(len(cols)-1);e[i].color=(*c,1)
    l.new(o.outputs['Random'],r.inputs[0]);l.new(r.outputs[0],b.inputs['Base Color']);return m
def obj(me,loc=(0,0,0),rot=(0,0,0),sc=1):
    o=bpy.data.objects.new('o',me);o.location=loc;o.rotation_euler=rot;o.scale=(sc,)*3 if isinstance(sc,(int,float)) else sc;S.collection.objects.link(o);return o
def mesh(vs,fs,mats,mi=None,smooth=False):
    me=bpy.data.meshes.new('m');me.from_pydata(vs,[],fs)
    for m in mats:me.materials.append(m)
    if mi:me.polygons.foreach_set('material_index',mi)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(fs))
    me.update();return me
def grid(n,size,f,m):
    vs=[];fs=[]
    for j in range(n+1):
        for i in range(n+1):
            x=(i/n-.5)*size;y=(j/n-.5)*size;vs.append((x,y,f(x,y)))
    for j in range(n):
        for i in range(n):a=j*(n+1)+i;fs.append((a,a+1,a+n+2,a+n+1))
    return obj(mesh(vs,fs,[m],smooth=True))
def box(vs,fs,mi,x0,x1,y0,y1,z0,z1,i=0):
    o=len(vs);vs+=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
    for f in((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):fs.append(tuple(o+a for a in f));mi.append(i)
def tree(bark,leaf,h=6,n=5200,r=2.3,ls=.16):
    vs=[];fs=[];mi=[]
    def limb(p,q,a,b):
        p,q=V(p),V(q);d=(q-p).normalized();u=d.orthogonal().normalized();w=d.cross(u);o=len(vs)
        for c,k in((p,a),(q,b)):
            for i in range(8):t=i*math.pi/4;vs.append(tuple(c+(u*math.cos(t)+w*math.sin(t))*k))
        for i in range(8):j=(i+1)%8;fs.append((o+i,o+j,o+8+j,o+8+i));mi.append(0)
    top=V((R(-.2,.2),R(-.2,.2),h*.55));limb((0,0,-.2),top,.24,.15);cl=[]
    for i in range(11):
        a=i*2.4;q=V((math.cos(a)*r*R(.25,.8),math.sin(a)*r*R(.25,.8),h*R(.5,.98)));limb(top-V((0,0,R(0,h*.2))),q,.1,.03);cl.append((q,r*R(.42,.66)))
    for i in range(n):
        c,cr=cl[i%len(cl)];d=V((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized();p=c+d*cr*R(.55,1)**.5;p.z=c.z+(p.z-c.z)*.75
        u=(d.orthogonal().normalized()+V((R(-.6,.6),)*3)).normalized();w=d.cross(u);s=ls*R(.6,1.3);o=len(vs);vs+=[tuple(p-u*s),tuple(p+w*s*.55),tuple(p+u*s),tuple(p-w*s*.55)];fs.append((o,o+1,o+2,o+3));mi.append(1)
    return mesh(vs,fs,[bark,leaf],mi)
def tuft(m,n=150,h=.3,sp=.55):
    vs=[];fs=[]
    for i in range(n):
        a=R(0,7);r=sp*math.sqrt(R(0,1));x,y=math.cos(a)*r,math.sin(a)*r;k=h*R(.5,1.2);b=R(0,7);dx,dy=math.cos(b),math.sin(b);w=.008;o=len(vs);l=k*R(.15,.6)
        vs+=[(x-dy*w,y+dx*w,0),(x+dy*w,y-dx*w,0),(x+dx*l*.35+dy*w*.7,y+dy*l*.35-dx*w*.7,k*.6),(x+dx*l*.35-dy*w*.7,y+dy*l*.35+dx*w*.7,k*.6),(x+dx*l,y+dy*l,k)];fs+=[(o,o+1,o+2,o+3),(o+3,o+2,o+4)]
    return mesh(vs,fs,[m])
def world(top,hor,strength,cloud=.5,tint=(1,1,1)):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;n=w.node_tree.nodes;l=w.node_tree.links;bg=next(x for x in n if x.type=='BACKGROUND');sk=n.new('ShaderNodeTexSky')
    n.remove(sk)
    tc=n.new('ShaderNodeTexCoord');sx=n.new('ShaderNodeSeparateXYZ');l.new(tc.outputs['Generated'],sx.inputs[0])
    def ma(op,a,b=None,c=None):
        m=n.new('ShaderNodeMath');m.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if isinstance(v,(int,float)):m.inputs[i].default_value=v
            else:l.new(v,m.inputs[i])
        return m.outputs[0]
    z=ma('ADD',ma('MAXIMUM',sx.outputs[2],0),.13);cb=n.new('ShaderNodeCombineXYZ');l.new(ma('DIVIDE',sx.outputs[0],z),cb.inputs[0]);l.new(ma('DIVIDE',sx.outputs[1],z),cb.inputs[1])
    no=n.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=.95;no.inputs['Detail'].default_value=9;no.inputs['Roughness'].default_value=.56;l.new(cb.outputs[0],no.inputs['Vector'])
    rp=n.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].position=1-cloud-.02;rp.color_ramp.elements[1].position=1-cloud+.16;l.new(no.outputs[0],rp.inputs[0])
    sh=n.new('ShaderNodeValToRGB');sh.color_ramp.elements[0].position=1-cloud+.05;sh.color_ramp.elements[1].position=1-cloud+.32;sh.color_ramp.elements[0].color=(*tint,1);sh.color_ramp.elements[1].color=(*[c*.5 for c in tint],1);l.new(no.outputs[0],sh.inputs[0])
    m1=n.new('ShaderNodeBackground');l.new(sh.outputs[0],m1.inputs[0]);m1.inputs[1].default_value=strength*1.15
    gr=n.new('ShaderNodeValToRGB');e=gr.color_ramp.elements;e[0].position=0;e[0].color=(*hor,1);e[1].position=.75;e[1].color=(*top,1);q=e.new(.22);q.color=(*[a*.55+b*.45 for a,b in zip(hor,top)],1);l.new(sx.outputs[2],gr.inputs[0]);l.new(gr.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=strength
    mx=n.new('ShaderNodeMixShader');fa=ma('MULTIPLY',rp.outputs[0],ma('MINIMUM',ma('MULTIPLY',ma('MAXIMUM',sx.outputs[2],0),7),.92));l.new(fa,mx.inputs[0]);l.new(bg.outputs[0],mx.inputs[1]);l.new(m1.outputs[0],mx.inputs[2]);l.new(mx.outputs[0],next(x for x in n if x.type=='OUTPUT_WORLD').inputs[0])
def sunl(el,e,col,ang=1.2):
    d=bpy.data.lights.new('s','SUN');d.energy=e;d.color=col;d.angle=math.radians(ang);o=obj(d);a=math.radians(el);o.rotation_euler=(-V((math.cos(a)*.707,-math.cos(a)*.707,math.sin(a)))).to_track_quat('-Z','Y').to_euler()
def ringpts(n,r0,r1):
    for i in range(n):a=R(0,2*math.pi);r=math.sqrt(R(r0*r0,r1*r1));yield math.cos(a)*r,math.sin(a)*r
if K==0:
    world((.07,.24,.72),(.62,.80,.98),1.25,.5,(1,1,1.03));sunl(42,6.5,(1,.94,.84))
    H=lambda x,y:max(0,math.hypot(x,y)-16)**1.25*.035*(1+noise.noise(V((x*.03,y*.03,0))))+noise.noise(V((x*.15,y*.15,3)))*.12
    grid(220,320,H,mat('g',(.045,.13,.02),.95,col2=(.11,.22,.035),scale=.4,bump=.6))
    MT=lambda x,y:max(-8,(math.hypot(x,y)-170)*.55)*(.55+.75*abs(noise.fractal(V((x*.008,y*.008,5)),1,2,6)))
    grid(200,900,lambda x,y:MT(x,y)-6,mat('mt',(.07,.14,.11),1,col2=(.14,.2,.16),scale=.05))
    lf=randtint(mat('lf',(.1,.25,.03),.55),[(.035,.12,.012),(.07,.2,.02),(.13,.27,.03)]);bk=mat('bk',(.09,.055,.03),.95,col2=(.03,.02,.012),scale=9,bump=.8)
    T=[tree(bk,lf,R(5,7.5)) for _ in range(4)]
    for x,y in ringpts(330,19,130):obj(random.choice(T),(x,y,H(x,y)),(0,0,R(0,7)),R(.8,1.5))
    gr=randtint(mat('gr',(.1,.3,.04),.6),[(.05,.16,.015),(.1,.25,.03),(.2,.32,.06)]);G=[tuft(gr) for _ in range(4)]
    for x,y in ringpts(9000,1,26):obj(random.choice(G),(x,y,H(x,y)),(0,0,R(0,7)),R(.7,1.3))
if K==1:
    world((.03,.24,.70),(.60,.84,.98),1.25,.42,(1,1,1.02));sunl(50,4.0,(1,.95,.86))
    H=lambda x,y:-.0016*max(0,-x-6)**2-.02+noise.noise(V((x*.25,y*.25,0)))*.06+max(0,x-10)*.05
    grid(260,120,H,mat('sd',(.44,.30,.16),.95,col2=(.56,.41,.24),scale=2.5,bump=.35))
    w=mat('sea',(.0,.16,.2),.08,scale=.55,bump=.55,stretch=(1,.45,1));b=next(x for x in w.node_tree.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(.004,.17,.2,1);grid(2,3000,lambda x,y:-.32,w)
    fo=mat('foam',(.9,.95,.95),.6)
    gm=mat('isl',(.05,.11,.05),1,col2=(.16,.15,.1),scale=.12)
    for x,y,r,h in((-260,-90,60,26),(-330,60,95,40),(-240,150,40,15),(-420,-230,110,45)):
        vs=[];fs=[];n=48
        for j in range(n+1):
            for i in range(n+1):
                u,v=i/n*2-1,j/n*2-1;d=math.hypot(u,v);vs.append((x+u*r,y+v*r*1.4,max(-3,h*(max(0,1-d)**.8)*(.6+.8*abs(noise.fractal(V((u*2+x,v*2,1)),1,2,6))) -1.5)))
        for j in range(n):
            for i in range(n):a=j*(n+1)+i;fs.append((a,a+1,a+n+2,a+n+1))
        obj(mesh(vs,fs,[gm],smooth=True))
    pl=randtint(mat('pl',(.1,.25,.03),.45),[(.04,.13,.015),(.1,.22,.03),(.16,.25,.05)]);bk=mat('bk',(.28,.19,.11),.95,col2=(.12,.08,.05),scale=14,bump=.8,stretch=(.2,.2,2))
    def palm():
        vs=[];fs=[];mi=[];h=R(6,8);ln=R(.5,2);pts=[V((ln*(t/9)**2,0,h*t/9)) for t in range(10)]
        for t,p in enumerate(pts):
            k=.2-.09*t/9;vs+= [(p.x+k*math.cos(i*math.pi/4),k*math.sin(i*math.pi/4),p.z) for i in range(8)]
            if t:
                for i in range(8):a=(t-1)*8;j=(i+1)%8;fs.append((a+i,a+j,a+8+j,a+8+i));mi.append(0)
        c=pts[-1]
        for f in range(17):
            a=f*2.4;up=R(.1,.9);L=R(2.4,3.3);d=V((math.cos(a),math.sin(a),0));s=V((-d.y,d.x,0))
            for q in range(34):
                t=q/34;p=c+d*L*t+V((0,0,up*L*t*(1-t)*2-1.5*t*t*(1.5-up)));
                for g in(-1,1):
                    le=.75*math.sin(math.pi*(t*.86+.1));o=len(vs);e=p+s*g*le+d*le*.45-V((0,0,le*.45));vs+=[tuple(p),tuple(p+d*.07),tuple(e)];fs.append((o,o+1,o+2));mi.append(1)
        return mesh(vs,fs,[bk,pl],mi)
    P=[palm() for _ in range(4)]
    for x,y in((-15,-11),(-17,-15),(-13,14),(-17,19),(-9,-19),(-6,22),(3,-22),(12,18),(14,-14),(20,3),(22,-8),(18,12),(-12,-24),(6,25)):obj(random.choice(P),(x,y,H(x,y)-.1),(0,0,R(0,7)),R(.9,1.25))
if K==2:
    world((.16,.12,.36),(1,.50,.20),1.35,.5,(1.0,.42,.26));sunl(17,8.5,(1,.55,.26),2)
    H=lambda x,y:max(0,math.hypot(x,y)-15)**1.3*.03*(1+noise.noise(V((x*.03,y*.03,0))))+noise.noise(V((x*.15,y*.15,3)))*.1
    grid(200,320,H,mat('g',(.16,.07,.025),.95,col2=(.3,.14,.04),scale=.8,bump=.7))
    MT=lambda x,y:max(-8,(math.hypot(x,y)-150)*.6)*(.6+.9*abs(noise.fractal(V((x*.007,y*.007,9)),1,2,7)))
    grid(220,900,lambda x,y:MT(x,y)-6,mat('mt',(.12,.05,.05),1,col2=(.22,.09,.06),scale=.05))
    lf=randtint(mat('lf',(.5,.1,.02),.55),[(.42,.03,.015),(.62,.13,.015),(.75,.32,.03),(.3,.04,.02)]);bk=mat('bk',(.07,.04,.025),.95,bump=.7,scale=9)
    T=[tree(bk,lf,R(5,7.5)) for _ in range(4)]
    for x,y in ringpts(330,18,125):obj(random.choice(T),(x,y,H(x,y)),(0,0,R(0,7)),R(.8,1.5))
    lm=randtint(mat('lm',(.5,.1,.02),.6),[(.5,.05,.02),(.7,.2,.03),(.75,.4,.06),(.3,.1,.03)]);vs=[];fs=[]
    for i in range(140):
        x,y=R(-1,1),R(-1,1);a=R(0,7);s=R(.05,.1);u=V((math.cos(a),math.sin(a),R(-.4,.4)))*s;w=V((-math.sin(a),math.cos(a),R(-.4,.4)))*s*.7;p=V((x,y,R(.02,.08)));o=len(vs);vs+=[tuple(p-u),tuple(p+w),tuple(p+u),tuple(p-w)];fs.append((o,o+1,o+2,o+3))
    L=mesh(vs,fs,[lm])
    for x,y in ringpts(2600,1,28):obj(L,(x,y,H(x,y)),(0,0,R(0,7)),1)
if K==3:
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;next(x for x in w.node_tree.nodes if x.type=='BACKGROUND').inputs[0].default_value=(.02,.03,.09,1)
    wd=mat('wd',(.13,.055,.024),.42,col2=(.25,.115,.05),scale=2.2,bump=.12,stretch=(1,1,7),det=8);fl=mat('fl',(.1,.045,.02),.28,col2=(.2,.095,.045),scale=1.6,bump=.08,stretch=(.6,7,1),det=8);wl=mat('wl',(.08,.06,.1),.9)
    grid(1,46,lambda x,y:0,fl);grid(1,46,lambda x,y:18,wl)
    bk=randtint(mat('book',(.5,.1,.1),.55),[(.22,.02,.02),(.03,.07,.2),(.35,.2,.06),(.03,.14,.08),(.4,.33,.22),(.13,.03,.13),(.45,.09,.03)]);pg=mat('pg',(.7,.62,.45),.9);gd=mat('gd',(.8,.5,.15),.3,1)
    def shelf():
        vs=[];fs=[];mi=[];w_,h_,d=3.0,8.4,.55
        box(vs,fs,mi,-d,0,-w_/2-.08,-w_/2,0,h_);box(vs,fs,mi,-d,0,w_/2,w_/2+.08,0,h_);box(vs,fs,mi,-d,-d+.04,-w_/2,w_/2,0,h_);box(vs,fs,mi,-d-.1,.12,-w_/2-.2,w_/2+.2,h_,h_+.28)
        for i in range(11):box(vs,fs,mi,-d,0,-w_/2,w_/2,.12+i*.8,.19+i*.8)
        return mesh(vs,fs,[wd],mi)
    SH=shelf();BB=[]
    for _ in range(14):
        vs=[];fs=[];mi=[];h=R(.42,.64);t=R(.05,.14);d=R(.32,.44);box(vs,fs,mi,-d,0,-t/2,t/2,0,h,0);box(vs,fs,mi,-d+.01,-.01,-t/2+.012,t/2-.012,h,h+.004,1)
        for z in(.12,.85):box(vs,fs,mi,0,.004,-t/2,t/2,h*z,h*z+.02,2)
        BB.append((mesh(vs,fs,[bk,pg,gd],mi),t))
    for i in range(26):
        a=i/26*2*math.pi;c,s_=math.cos(a),math.sin(a);rr=13.2;p=V((-c*rr,-s_*rr,0));rot=a;obj(SH,p,(0,0,rot));obj(SH,p+V((0,0,8.7)),(0,0,rot))
        for k in range(20):
            y=-1.46
            while y<1.38:
                m,t=random.choice(BB);
                if R(0,1)<.05:y+=R(.1,.35);continue
                q=V((-.05,y+t/2,.19+(k%10)*.8+(8.7 if k>9 else 0)));q.rotate(M.Rotation(rot,3,'Z').to_euler());obj(m,p+q,(R(-.0,.05),0,rot));y+=t+.004
    lp=mat('lp',(1,.62,.25),emit=14)
    for i in range(13):
        a=(i+.5)/13*2*math.pi;x,y=-math.cos(a)*11.6,-math.sin(a)*11.6
        for z in(3.4,11.6):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=.2,location=(x,y,z));bpy.context.object.data.materials.append(lp)
            d=bpy.data.lights.new('p','POINT');d.energy=240;d.color=(1,.63,.32);d.shadow_soft_size=.25;obj(d,(x*.94,y*.94,z+.1))
    d=bpy.data.lights.new('m','AREA');d.energy=700;d.size=9;d.color=(.45,.55,1);obj(d,(0,0,12.5))
if len(sys.argv)>5 and sys.argv[5]=='top':
    cd.type='ORTHO';cd.ortho_scale=7;cam.location=(3,3,9);cam.rotation_euler=(0,0,0);S.render.resolution_y=W
    if K==0:
        for x,y in ringpts(2600,0,9):obj(random.choice(G),(x+3,y+3,0),(0,0,R(0,7)),R(.35,.6))
    if K==2:
        for x,y in ringpts(500,0,8):obj(L,(x+3,y+3,0),(0,0,R(0,7)),1)
elif len(sys.argv)>5:S.render.use_border=True;S.render.border_min_x=0;S.render.border_max_x=.5;S.render.border_min_y=.40;S.render.border_max_y=.90;S.render.use_crop_to_border=False
bpy.ops.render.render(write_still=True);print('OK',K)
