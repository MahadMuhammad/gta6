"""Meridian S7, an original fastback. Run from app via blender -b -t 2 -P art/car.py,
then node art/pack-car.mjs. All dimensions are in metres. Front = -Z, up = Y."""
from math import sin,cos,pi,exp,sqrt
import os, bpy
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)

materials={}
def finish(name,rgb,roughness,metalness,glow=0):
    mat=materials[name]=bpy.data.materials.new(name)
    mat.use_nodes=True
    sh=mat.node_tree.nodes.get('Principled BSDF')
    color=tuple((int(rgb[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
    sh.inputs['Base Color'].default_value=color
    sh.inputs['Roughness'].default_value=roughness
    sh.inputs['Metallic'].default_value=metalness
    if glow:
        sh.inputs['Emission Color'].default_value=color
        sh.inputs['Emission Strength'].default_value=glow
finish('paint','d81b35',.207,.42)
finish('glass','182332',.114,.49)
finish('tire','15151b',.73,.04)
finish('trim','191c24',.41,.29)
finish('alloy','c2c6ce',.246,.71)
finish('plate','ffe8c2',.31,.13,.25)
finish('bezel','6c071f',.2,.32,.18)
finish('tail','ff112f',.2,.07,1.8)
finish('beam','ecf8ff',.13,.28,2.8)
finish('amber','ff8a20',.18,.12,1)
def xyz(p):return p[0],-p[2],p[1]
def node(name,o=(0,0,0),parent=None):
    ob=bpy.data.objects.new(name,None)
    bpy.context.scene.collection.objects.link(ob)
    ob.location=xyz(o)
    ob.parent=parent
    return ob
root=node("Coupe")
groups={root:[]}
def add(obj,mat):
    obj.data.materials.append(materials[mat])
    groups[group].append(obj)
def mesh(rows,mat,normal,smooth=True):
    verts=[p for r in rows for p in r]
    n=len(rows[0]); faces=[]
    for j in range(len(rows)-1):
        for i in range(n-1):
            k=j*n+i
            face=(k,k+1,k+1+n,k+n)
            a,b,c,d=[Vector(verts[h]) for h in face]
            norm=(c-a).cross(d-b)
            if norm.length<.00000001:continue
            if norm.dot(Vector(normal((a+b+c+d)*.25) if callable(normal) else normal))<0:face=face[::-1]
            faces.append(face)
    data=bpy.data.meshes.new(mat)
    data.from_pydata([xyz(v) for v in verts],[],faces)
    data.update()
    if smooth:
        for f in data.polygons:f.use_smooth=True
    obj=bpy.data.objects.new(mat,data)
    bpy.context.scene.collection.objects.link(obj)
    add(obj,mat)
def box(pos,size,mat,rad=.0,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(pos))
    o=bpy.context.object
    o.dimensions=(size[0],size[2],size[1])
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=xyz(rot)
    if rad:
        m=o.modifiers.new('machined edge','BEVEL')
        m.width=rad;m.segments=2;m.harden_normals=True
        bpy.ops.object.convert(target='MESH')
    add(o,mat)
def curve(points,r,mat,res=0):
    c=bpy.data.curves.new(mat,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res
    spline=c.splines.new('POLY');spline.points.add(len(points)-1)
    for k,p in enumerate(points):spline.points[k].co=(*xyz(p),1.)
    o=bpy.data.objects.new(mat,c);bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.convert(target='MESH')
    add(o,mat)
def series(a,b,n):return [a+(b-a)*i/n for i in range(n+1)]
def interpolate(z,points):
    # Cubic Hermite with centred derivatives
    for i in range(1,len(points)):
        a,b=points[i-1],points[i]
        if z<=b[0]:break
    prev=points[max(i-2,0)];nxt=points[min(i+1,len(points)-1)]
    l=b[0]-a[0];t=(z-a[0])/l
    return [a[j]*(1-3*t*t+2*t**3)+b[j]*(3*t*t-2*t**3)+
        (b[j]-prev[j])/(b[0]-prev[0])*l*t*(1-t)**2+
        (nxt[j]-a[j])/(nxt[0]-a[0])*l*t*t*(t-1)
        for j in range(1,len(a))]
group=root
# z, half track envelope, central hood and raised shoulder heights
contour=[(-2.26,.807,.685,.647),(-2.16,.898,.718,.718),(-1.87,.973,.756,.811),
 (-1.39,.992,.804,.88),(-.91,.948,.843,.864),(-.28,.923,.855,.869),(.39,.939,.874,.905),
 (1.04,.993,.89,.967),(1.43,1.004,.9,.98),(1.95,.96,.886,.942),(2.17,.91,.872,.904),(2.258,.847,.853,.862)]
axles=(-1.39,1.39)
def width(z):return interpolate(z,contour)[0]
def body(z,s,base=None):
    w,h,f=interpolate(z,contour)
    dz=min(abs(z-ax) for ax in axles)
    bottom=.17 if base is None else base
    gap=f-bottom
    def p(x,y):return (s*x,y,z)
    return [p(x*w,y) for x,y in [
        (0,h),(.21,h-.003),(.49,h-.008),(.626,h-.015),
        (.67,h-.019),(.717,h+.002),(.819,f-.012),(.865,f),(.914,f-.006),(.972,f-.029)
    ]]+[p(w+dw*min(1,gap/.4),f-gap*k) for dw,k in [
        (-.01,.097),(0,.17),(-.004,.21),(-.024,.46),(-.029,.68),(-.008,.891),(-.006,.954),(-.012,1)
    ]]
# Wheel arch lips run continuously into the fenders
for s in (-1,1):
    door=node('door'+str(s),(s*.938,.67,-.835),root)
    groups[door]=[]
    spans=[(-2.26,-1.799,7),(-.981,-.835,2),(-.835,.834,16),(.834,.981,2),(1.799,2.258,7)]
    strata=[]
    for a,b,n in spans:
        strata.append(([(z,.17) for z in series(a,b,n)],a==-.835))
    for axle in axles:
        arc=[(axle-.409*cos(t),.358+.41*sin(t)) for t in series(0,pi,28)]
        # Lift the boundaries gradually between vertical sill and arch
        arc=[(axle-.409,.17),(axle-.409,.289)]+arc+[(axle+.409,.289),(axle+.409,.17)]
        strata.append((arc,False))
        lip=[body(z,s,h)[-1] for z,h in arc]
        curve([(x+s*.004,y,z) for x,y,z in lip],.011,'paint')
        curve([(x-s*.013,y-.006,z) for x,y,z in lip],.017,'trim')
        mesh([[p,(s*.617,p[1],p[2])] for p in lip],'tire',lambda p:(0,.355-p.y,axle-p.z))
        mesh([[(s*.617,y,z),(s*.617,.168,z)] for z,y in arc],'tire',(s,0,0))
    for strip,isdoor in strata:
        # The vertical edges of the wheel holes only affect the side; exclude
        # repeated z positions from the upper deck.
        deck=sorted(set(round(z,7) for z,h in strip))
        if not isdoor:
            mesh([body(z,s)[:8] for z in deck],'paint',(0,1,0))
        group=door if isdoor else root
        mesh([body(z,s,h)[7:] for z,h in strip],'paint',(s,1,0))
        if isdoor:
            for z in [-.835,.834]:
                line=body(z,s)[7:]
                curve([(x+s*.001,y,z) for x,y,z in line],.005,'trim')
                mesh([line,[(s*.795,p[1],p[2]) for p in line]],'trim',(0,0,z))
            mesh([[(s*.795,.18,z),(s*.795,body(z,s)[7][1],z)] for z,h in strip],'trim',(-s,0,0))
            mesh([[(s*.795,body(z,s)[7][1],z),body(z,s)[7]] for z,h in strip],'trim',(0,1,0))
            box((s*.773,.529,.102),(.063,.091,.763),'trim',.022)
            box((s*.764,.717,-.22),(.047,.048,.191),'alloy',.013)
            curve([(s*.785,.644,-.66),(s*.785,.625,.12),(s*.785,.661,.742)],.008,'paint')
            box((s*.945,.744,.614),(.03,.046,.183),'trim',.014)
            box((s*.959,.746,.61),(.025,.023,.152),'alloy',.009)
        group=root
    box((s*.944,.161,0),(.097,.083,1.929),'trim',.024)
    curve([(s*(width(z)-.004),.233,z) for z in series(-.976,.97,14)],.013,'paint')
    curve([body(z,s)[4] for z in series(-2.253,-.951,14)],.004,'trim')
    # Cabin is a second loft. A and C pillars sit on continuous rebates.
    roof=[(-1.01,.819,.766,.818),(-.866,.933,.744,.856),(-.346,1.254,.663,1.189),(-.231,1.304,.659,1.248),
        (.087,1.348,.666,1.298),(.545,1.343,.679,1.302),(.795,1.292,.695,1.244),
        (1.412,1.041,.747,1.015),(1.83,.871,.81,.914)]
    def glass(z):
        h,w,h2=interpolate(z,roof)
        x0,y0,_=body(z,1)[7]
        def p(x,y):return (s*x,y,z)
        return [p(0,h),p(.39*w,h-.004),p(.72*w,h-.011),p(.927*w,h2+.025),p(.974*w,h2+.016),
           p(w,h2),p(w+.012,.95*h2+.05*y0),p(.47*w+.53*x0+.014,.47*h2+.53*y0),
           p(x0,y0),p(x0-.036,y0-.034)]
    for a,b,n,m in [(-1.01,-.338,9,'glass'),(-.338,.716,11,'paint'),(.716,1.83,13,'glass')]:
        rows=[glass(z) for z in series(a,b,n)]
        mesh([row[:4] for row in rows],m,(0,1,0))
        mesh([row[3:6] for row in rows],'paint',(s,.95,0))
        if m=='glass':
            curve([r[3] for r in rows],.009,'trim')
            for row in [rows[0],rows[-1]]:curve(row[:4],.01,'trim')
    for a,b,n,m in [(-1.01,-.835,2,'paint'),(-.835,.834,17,'glass'),(.834,1.277,5,'glass'),(1.277,1.83,6,'paint')]:
        if a==-.835:group=door
        rows=[glass(z)[5:] for z in series(a,b,n)]
        mesh(rows,m,(s,.3,0))
        if m=='glass':
            curve([r[0] for r in rows],.018,'paint')
            curve([r[3] for r in rows],.015,'trim')
            for row in [rows[0],rows[-1]]:curve(row[:4],.017,'trim')
        group=root
    curve([glass(z)[5] for z in series(-.91,-.311,8)],.032,'paint')
    curve(glass(.831)[5:9],.036,'trim')
    group=door
    curve([(s*.819,.896,-.602),(s*.954,.971,-.651),(s*1.006,.983,-.666)],.029,'trim')
    box((s*1.026,.998,-.674),(.201,.104,.147),'paint',.046,(0,-s*.24,0))
    box((s*1.032,1.,-.612),(.16,.075,.023),'glass',.011,(0,-s*.24,0))
    group=root
    for z in (-2.26,2.258):
        edge=body(z,s)
        mesh([edge[:8],[(p[0],.17,z) for p in edge[:8]]],'paint',(0,0,z))
        mesh([edge[7:],[(edge[7][0],p[1],z) for p in edge[7:]]],'paint',(0,0,z))
box((0,.181,0),(1.556,.109,4.44),'tire',.04)
# Door opening reveals a low cabin. Reuse existing finishes and mesh groups.
box((0,.484,.89),(1.641,.739,.121),'trim',.02)
box((0,.514,-.844),(1.61,.679,.11),'trim',.021)
box((0,.749,-.72),(1.474,.192,.297),'trim',.055)
box((0,.386,.027),(.247,.31,1.445),'trim',.056)
box((0,.523,-.154),(.183,.066,.185),'alloy',.023)
box((0,.596,-.154),(.067,.103,.072),'trim',.019)
for s in (-1,1):
    x=s*.425
    box((x,.353,.202),(.564,.167,.685),'trim',.07)
    box((x,.713,.471),(.501,.706,.138),'trim',.061,(.207,0,0))
    box((x,1.115,.562),(.319,.176,.133),'trim',.051,(.099,0,0))
    for k in (-1,1):
        box((x+k*.221,.444,.18),(.108,.14,.554),'trim',.05)
        box((x+k*.202,.712,.408),(.101,.599,.155),'trim',.045,(.2,0,0))
        curve([(x+k*.191,.489,.251),(x+k*.191,.668,.313),(x+k*.191,1.001,.411)],.006,'paint')
    box((s*.842,.211,0),(.203,.162,1.675),'trim',.023)
    box((s*.85,.293,.121),(.084,.015,.902),'alloy',.006)
# Steering column, rim, and three spokes
curve([(-.425+.166*cos(a),.787+.163*sin(a),-.422-.032*sin(a)) for a in series(0,2*pi,28)],.021,'trim',1)
box((-.425,.787,-.52),(.124,.094,.249),'trim',.019)
for a in (0,pi,1.5*pi):
    curve([(-.425,.787,-.422),(-.425+.165*cos(a),.787+.165*sin(a),-.422-.032*sin(a))],.017,'alloy')
# Twin blades in a smoked housing and a continuous red running light
box((0,.709,2.261),(1.639,.24,.092),'trim',.044)
box((0,.737,2.299),(1.576,.159,.045),'bezel',.02)
box((0,.792,2.326),(1.491,.022,.012),'tail',.006)
box((0,.449,2.261),(1.667,.298,.102),'paint',.049)
box((0,.239,2.267),(1.628,.167,.105),'trim',.038)
box((0,.61,2.302),(1.548,.046,.03),'trim',.009)
box((0,.477,2.312),(.592,.244,.044),'trim',.016)
box((0,.479,2.333),(.486,.203,.015),'alloy',.007)
box((0,.479,2.342),(.467,.188,.009),'plate',.003)
def label(text,y,w):
    bpy.ops.object.text_add(location=(0,-2.348,y),rotation=(pi/2,0,0))
    o=bpy.context.object;o.data.body=text;o.data.align_x='CENTER';o.data.align_y='CENTER'
    o.data.space_character=1.17;o.data.resolution_u=3
    bpy.context.view_layer.update()
    o.scale=(w/o.dimensions.x,)*3
    bpy.ops.object.convert(target='MESH')
    add(o,'trim')
label("MERCER",.458,.407)
label("PORT MERIDIAN",.542,.234)
# Raised spoiler with a kicked-up trailing edge
mesh([[(x,.975+.037*x*x+.026*t,1.971+.222*t-.071*x*x) for x in series(-.917,.917,18)]
        for t in [0,.5,1]],'paint',(0,1,0))
for t in [0,1]:
    curve([(x,.975+.037*x*x+.026*t,1.971+.222*t-.071*x*x) for x in series(-.917,.917,18)],.013,'paint')
box((0,.71,2.327),(.273,.039,.009),'trim',.004)
for x in [-.1,-.05,0,.05,.1]:
    box((x,.712,2.334),(.026,.03,.006),'alloy',0,(0,0,-.39))
# Split front bumper, central grille, DRLs
box((0,.396,-2.254),(1.516,.345,.111),'paint',.045)
box((0,.185,-2.266),(1.706,.065,.196),'trim',.029)
box((0,.33,-2.304),(.888,.219,.055),'trim',.026)
box((0,.557,-2.277),(.586,.115,.029),'trim',.014)
for i in [-1,0,1]:
    box((0,.555+.031*i,-2.295),(.555,.007,.009),'tire')
for j in range(-12,13):
    box((.033*j,.336,-2.335),(.009,.177,.009),'tire')
for j in range(6):box((0,.255+.031*j,-2.335),(.839,.007,.01),'tire')
for x in [-.31,-.155,0,.155,.31]:box((x,.205,2.313),(.023,.148,.104),'trim',.01)
for s in (-1,1):
    for j in range(2):
        x=s*(.584+.151*j)
        for r,z,mat in [(.067,2.31,'alloy'),(.053,2.317,'tire')]:
            bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=.113,location=(x,-z,.242),rotation=(pi/2,0,0))
            add(bpy.context.object,mat)
    for j in range(3):
        x=s*(.381+j*.133)
        box((x,.721,2.325),(.11,.093,.021),'trim',.01,(0,0,-s*.29))
        for i in [-1,0,1]:
            box((x+s*.022*i,.721+.022*i,2.336),(.093,.014,.009),'tail',.004,(0,0,-s*.29))
    box((s*.743,.724,2.327),(.027,.06,.022),'amber',.01)
    box((s*.635,.416,2.311),(.23,.034,.021),'bezel',.009)
    box((s*.556,.944,2.056),(.069,.123,.152),'trim',.025,(-.17,0,0))
    # Side markers hug the quarter panels
    curve([(s*.815,.757,2.265),(s*.898,.759,2.173),(s*.947,.759,2.021)],.017,'bezel')
    box((s*.562,.567,-2.262),(.497,.166,.125),'trim',.032,(0,0,s*.072))
    for j in range(3):
        box((s*(.406+j*.117),.565+.008*j,-2.322),(.073,.052,.029),'beam',.013)
    curve([(s*.347,.591,-2.333),(s*.408,.618,-2.333),(s*.739,.65,-2.333),(s*.769,.626,-2.333),(s*.753,.514,-2.333)],.011,'beam')
    box((s*.621,.341,-2.311),(.242,.185,.047),'trim',.018)
    for i in range(3):
        box((s*.616,.287+.043*i,-2.335),(.193,.01,.024),'tire')
    box((s*.63,.455,-2.312),(.175,.025,.033),'amber',.009)
    # Bumper returns, quarter-panel vents, and striped side markers
    for z0,z1 in [(-2.257,-1.815),(1.81,2.254)]:
        mesh([[(s*(width(z)-.005),.16,z),(s*(width(z)-.003),.245,z)] for z in series(z0,z1,6)],'trim',(s,0,0))
    for i in range(3):
        z=-.961+i*.038
        curve([(s*(width(z)-.004),.736,z),(s*(width(z)-.014),.63,z+.05)],.008,'trim')
    for y,z in [(.559,-2.249),(.741,2.24)]:
        curve([(s*(width(p)-.002),y,p) for p in series(z,.95*z,6)],.009,'amber' if z<0 else 'bezel')
    # Annular sidewalls, recessed gunmetal brake rotors and machined split spokes
    for axle in axles:
        group=node('wheel'+str(s)+'z'+str(axle),(s*.849,.356,axle),root)
        groups[group]=[]
        def turn(profile,mat,count=36):
            rows=[]
            for angle in series(0,2*pi,count):
                rows.append([(s*(.849+x),.356+r*sin(angle),axle+r*cos(angle)) for x,r in profile])
            mesh(rows,mat,lambda p:(s*(abs(p.x)-.849),p.y-.356,p.z-axle))
        turn([(-.117,.243),(-.13,.289),(-.121,.335),(-.094,.354),(.085,.354),(.113,.343),(.129,.312),(.132,.273),(.12,.252)],'tire')
        turn([(.126,.31),(.135,.317),(.126,.324)],'trim')
        turn([(.111,.252),(.134,.26),(.137,.253),(.127,.235),(.112,.231)],'alloy')
        turn([(.096,.225),(.115,.233),(.119,.227),(.122,.214)],'trim')
        turn([(.091,.201),(.095,.202),(.095,.01)],'trim',28)
        turn([(.083,.246),(.083,.01)],'tire',24)
        turn([(.139,.061),(.152,.058),(.152,.001)],'alloy',18)
        turn([(.154,.036),(.154,.001)],'trim',18)
        for j in range(5):
            th=2*pi*j/5
            for k in (-1,1):
                # Swept spoke widening into the hub
                rows=[]
                for radius,angle,half,dx in [(.048,th+.01*k,.019,.142),(.115,th+.111*k,.012,.134),(.225,th+.239*k,.008,.122),(.251,th+.243*k,.013,.118)]:
                    rows.append([(s*(.849+dx),.356+radius*sin(angle)+i*half*cos(angle),axle+radius*cos(angle)-i*half*sin(angle)) for i in [-1,1]])
                mesh(rows,'alloy',(s,0,0))
            box((s*.999,.356+.047*sin(th),axle+.047*cos(th)),(.011,.015,.015),'trim',0,(-th,0,0))
        group=root
# Batch parts by joint and finish; preserve local origins for runtime animation.
for joint,objects in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:ob.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.join()
    o=bpy.context.object
    o.name=joint.name+'Panels'
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    o.parent=joint
    o.location=-joint.location
bpy.ops.export_scene.gltf(filepath=os.path.abspath('/tmp/meridian-car.glb'), export_format='GLB',
    export_animations=False,export_cameras=False,export_lights=False,export_texcoords=False)
