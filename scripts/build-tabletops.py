"""Run from the repo with Blender --background --factory-startup --python scripts/build-tabletops.py."""
from pathlib import Path
import json
from math import cos, sin, pi, radians
import random
import bpy
import bmesh
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'tabletops'
OUT.mkdir(exist_ok=True)
SOURCE = ROOT / 'output' / 'blender'
SOURCE.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene
random.seed(251)
plum, dark, wood, oak, sand, gold, cream, flame = '351326','532336','844230','b06437','d99859','f2b529','fff0cf','ffcf68'
clay, wine, fern, leaf = 'dd553b','902944','375546','779044'
materials, shapes = {}, {}


def start():
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    shapes.clear()



def material(hexcode):
    if hexcode not in materials:
        m = bpy.data.materials.new(hexcode)
        c = tuple((v/255)**2.2 for v in bytes.fromhex(hexcode)) + (1,)
        m.diffuse_color = c
        m.use_nodes = True
        shader = m.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = c
        if hexcode == flame:
            shader.inputs['Emission Color'].default_value = c
            shader.inputs['Emission Strength'].default_value = 3
        materials[hexcode] = m
    return materials[hexcode]


def put(x,y,z,w,d,h,c,kind='box',angle=0):
    if (kind,c) not in shapes:
        mesh = bpy.data.meshes.new(kind+'-'+c)
        bm = bmesh.new()
        if kind == 'box':
            bmesh.ops.create_cube(bm,size=1)
        elif kind == 'bud':
            bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.56)
        else:
            bmesh.ops.create_cone(bm,cap_ends=True,segments=12 if kind!='roof' else 4,
                radius1=.5,radius2={'roof':0,'pot':.36,'disc':.5,'cone':.04}[kind],depth=1)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        mesh.materials.append(material(c))
        shapes[kind,c] = mesh
    obj = bpy.data.objects.new(kind,shapes[kind,c])
    scene.collection.objects.link(obj)
    obj.location=(x,-y,z+h/2)
    obj.scale=(w,d,h)
    obj.rotation_euler.z=angle
    return obj


def disc(x,y,z,r,h,c,kind='disc'):
    put(x,y,z,r,r,h,c,kind)


def tree(x,y,s):
    disc(x,y,0,.29*s,.43*s,clay,'pot')
    for k in range(5):
        disc(x+.15*s*cos(k*1.26),y+.15*s*sin(k*1.26),.31*s,.34*s,(.48+.09*(k%3))*s,
             leaf if k%2 else fern,'bud')
    disc(x,y,.5*s,.44*s,.56*s,leaf,'bud')


def lamp(x,y,z):
    disc(x,y,z,.22,.07,dark)
    disc(x,y,z+.07,.155,.24,flame)
    disc(x,y,z+.31,.23,.11,gold,'cone')


def room(i,x,y):
    # Cutaway front walls leave the corridor and its doorway visible.
    accent = [fern,wine,clay,wine,clay,fern,clay,fern,wine][i]
    put(x,y,0,3.84,3.05,.06,dark)
    for j in range(12):
        for k in range(3):
            col=random.choice([wood,oak,'985437','a65a39'])
            put(x+(k-1)*1.22,y+(j-5.5)*.238,.06,1.209,.229,.02,col)
    put(x,y-1.45,.07,3.84,.16,1.1,wood)
    for z,c in [(.12,dark),(.39,oak),(1.16,sand),(1.23,gold)]:
        put(x,y-1.43,z,3.88,.2,.055,c)
    for sign in [-1,1]:
        put(x+sign*1.88,y,.06,.13,3,.62,wood)
        put(x+sign*1.88,y,.67,.17,3,.08,sand)
        for j in [-1.38,1.34]:
            put(x+sign*1.84,y+j,.07,.25,.25,1,dark)
            put(x+sign*1.84,y+j,1.07,.3,.3,.1,gold)
        wx=x+sign*1.02
        put(wx,y-1.33,.43,.65,.065,.68,dark)
        for a in [-1,1]:
            put(wx+a*.13,y-1.28,.51,.205,.045,.53,flame)
            put(wx+a*.34,y-1.23,.42,.135,.15,.77,accent)
        put(wx,y-1.22,.74,.55,.04,.053,wood)
        put(wx,y-1.21,.43,.78,.15,.075,gold)
    # Paired brass doorposts and a low cornice.
    for off,w in [(-1.62,.55),(.9,1.98)]:
        put(x+off,y+1.43,.08,w,.14,.2,wood)
        put(x+off,y+1.43,.28,w,.16,.04,sand)
    for off in [-1.33,-.09]:
        put(x+off,y+1.4,.08,.16,.18,.4,dark)
        lamp(x+off,y+1.4,.48)
    for z,w,d,c in [(.081,2.67,1.98,accent),(.09,2.51,1.83,sand),(.1,2.4,1.7,accent)]:
        put(x,y,z,w,d,.009,c)
    for a in range(7):
        for b in [-1,1]:
            put(x+(a-3)*.31,y+b*.74,.11,.09,.09,.01,gold,angle=pi/4)
    tree(x+1.48,y-.88,.82)
    # Built-in benches, copper bath fittings and individual workshop props.
    if i == 0:
        for side in [-1,1]:
            for k in range(4):
                put(x+side*1.06,y-.6+.35*k,.12,.42,.32,.1,cream if k%2 else sand)
            disc(x+side*.87,y-.85,.12,.09,.61,gold)
            disc(x+side*.87,y-.85,.73,.2,.12,cream,'bud')
    if i in [3,8]:
        for side in [-1,1]:
            put(x+1.32*side,y+.18,.12,.52,1.48,.3,dark)
            put(x+1.57*side,y+.18,.28,.16,1.51,.46,accent)
            for k in range(3):
                put(x+1.29*side,y-.28+.46*k,.42,.36,.43,.14,accent)
            for k in [-1,1]:
                put(x+1.32*side,y+.18+k*.71,.36,.53,.14,.28,oak)
                put(x+1.34*side,y+.18+k*.43,.55,.24,.24,.12,sand,angle=pi/4)
    if i==5:
        put(x,y-1.04,.12,1.2,.53,.85,wood)
        put(x,y-.75,.22,.82,.09,.42,plum)
        for k in range(7):
            a=k*pi/6
            put(x+.47*cos(a),y-.71,.54+.33*sin(a),.18,.16,.15,sand)
        for k in range(4):
            disc(x-.21+.14*k,y-.67,.29,.15,.18+.07*(k%2),flame,'cone')
    if i==1:
        for k in range(2):
            put(x+1.3,y+.18+k*.68,.12,.62,.6,.33,wood)
            for m in range(9):
                disc(x+1.12+m%3*.17,y+k*.68+m//3*.17,.45,.18,.19,clay if k else leaf,'bud')
    if i==7:
        for k in range(4):
            put(x+1.4,y+.31,.11+.13*k,.31,1.36,.105,wood if k%2 else sand)
    if i in [0,3,4,8]:
        for r,z,c in [(1.64,.12,wood),(1.43,.22,sand),(1.24,.28,'659592' if i in [0,3] else wine)]:
            disc(x,y,z,r,.1,c)
        if i == 0:
            for j in range(3):
                disc(x+.47*cos(j*2.1),y+.47*sin(j*2.1),.39,.16,.04,cream)
        elif i==3:
            disc(x,y,.38,.29,.32,sand)
            disc(x,y,.7,.73,.13,cream,'pot')
            disc(x,y,.83,.46,.1,'659592')
        else:
            for k in range(6):
                disc(x+.5*cos(k*pi/3),y+.5*sin(k*pi/3),.38,.18,.08,cream)
            disc(x,y,.38,.3,.43,gold,'pot')
            for k in range(7):
                disc(x+.16*cos(k),y+.16*sin(k),.72,.22,.26,clay if k%2 else cream,'bud')
    else:
        for a in [-1,1]:
            for b in [-1,1]:
                put(x+.72*a,y+.28*b,.11,.1,.1,.43,dark)
        put(x,y,.54,1.78,.82,.12,oak)
        put(x,y,.66,1.74,.8,.02,sand)
        if i==2:
            disc(x,y,.68,.32,.36,gold,'pot')
            for k in [-1,1]:
                disc(x+.48*k,y,.68,.24,.07,cream)
                disc(x+.48*k,y,.75,.16,.14,wood,'pot')
        elif i==7:
            for k in range(5):
                put(x-.36,y+(k-2)*.14,.69,.87,.11,.07,wood)
        elif i==6:
            put(x,y-.48,.58,.91,.12,.93,gold)
            put(x,y-.4,.63,.8,.05,.79,'98b4bd')
        else:
            for k in range(5):
                disc(x+.28*(k-2),y,.68,.24,.24 if i==5 else .35,cream if k%2 else gold,'bud' if i==5 else 'pot')
        for side in [-1,1]:
            put(x+side*.49,y+.78,.12,.48,.43,.27,dark)
            put(x+side*.49,y+.78,.39,.49,.44,.09,accent)
            put(x+side*.49,y+.98,.35,.49,.07,.47,wood)
    # Distinct shop stock, books, jars and loaves.
    put(x-1.55,y-.4,.1,.4,1.4,.68,dark)
    for k in range(8):
        put(x-1.55,y-.96+.16*k,.78,.33,.13,random.uniform(.13,.42),
            random.choice([gold,cream,accent,clay,oak]))
    if i==8:
        # Brass telescope on the terrace.
        disc(x-.86,y-.85,.11,.3,.08,gold)
        disc(x-.86,y-.85,.18,.085,.71,wood)
        for k in range(5):
            disc(x-.86+k*.15,y-.85,.84+.03*k,.23,.2,gold if k%2 else dark,'bud')
    if i in (1,4,7):
        disc(x,y-.48,1.38,.56,.08,gold)
        disc(x,y-.48,1.45,.08,.59,wood)
        for j in range(6):
            disc(x+.31*cos(j*pi/3),y-.48+.31*sin(j*pi/3),1.41,.11,.22,flame,'bud')


def manor():
    plan=json.loads((ROOT/'server/src/games/floorplan.json').read_text(encoding='utf8'))
    span=16.6/plan['size']
    def coords(u,v):
        return (u-plan['size']/2)*span,(v-plan['size']/2)*span/.8
    put(0,0,-.27,16.6,20.75,.22,dark)
    for plot,style in zip(plan['rooms'],[3,0,1,2,4,8,7,5]):
        a,b,c,d=plot['rect']
        cx,cy=coords((a+c)/2,(b+d)/2)
        before=set(scene.objects)
        room(style,0,0)
        sx,sy=(c-a)*span/3.88,(d-b)*span/(3.05*.8)
        for obj in set(scene.objects)-before:
            obj.location.x=cx+obj.location.x*sx
            obj.location.y=-cy+obj.location.y*sy
            obj.scale.x*=sx
            obj.scale.y*=sy
    dx,dy=plan['pitch']
    for r,row in enumerate(plan['rows']):
        for col,tile in enumerate(row):
            if tile!='1': continue
            x,y=coords(plan['origin'][0]+col*dx,plan['origin'][1]+r*dy)
            put(x,y,-.045,dx*span-.012,dy*span/.8-.012,.045,sand)
            put(x,y,0,.068,.068,.012,dark,angle=pi/4)
    for i in range(9):
        for side in [-1,1]:
            tree(side*7.96,i*2.2-9,.85)
            lamp(side*7.66,i*2.2-8.5,0)


def village():
    put(0,0,-.35,28,18,.32,plum)
    for i in range(28):
        a=2*pi*i/28
        x,y=10.4*cos(a),6.15*sin(a)
        h=random.uniform(.95,1.95)
        put(x,y,0,1.65,1.67,h,random.choice([oak,wood,'743546']))
        put(x,y,h,2.94,2.94,1.16,random.choice([wine,'65283b',clay]),'roof',pi/4)
        if i%3==0:
            put(x+.55,y+.26,h,.28,.29,.98,wood)
            put(x+.55,y+.26,h+.98,.37,.37,.12,sand)
        for sign in [-1,1]:
            for dx in [-.78,0,.78]:
                put(x+dx,y+sign*.84,0,.085,.08,h,dark)
            for z in [.22,h-.12]:
                put(x,y+sign*.84,z,1.68,.08,.08,dark)
            for off in [-.45,.45]:
                put(x+off,y+sign*.84,.47,.26,.065,.45,flame)
                put(x+sign*.84,y+off,.55,.06,.27,.36,flame)
        if i%2:
            tree(.85*x,.84*y,1.5)
        else:
            disc(.83*x,.83*y,0,.21,1.35,wood)
            lamp(.83*x,.83*y,1.35)
    for r,z,c in [(18,0,dark),(17.7,.1,oak),(17.35,.16,gold),(17.24,.21,wood),(16.62,.26,sand),(16.52,.28,plum),(15.94,.29,'613049'),(15.84,.3,'492039')]:
        put(0,.5,z,r,r*.645,.08,c,'disc')
    for i in range(44):
        a=2*pi*i/44
        disc(8.16*cos(a),.5+5.26*sin(a),.385,.125,.05,gold,'bud')
    for i in range(36):
        a=2*pi*i/36
        put(7.65*cos(a),.5+4.94*sin(a),.39,.24,.24,.025,'a65a39',angle=pi/4-a)
    for r,c in [(6.64,'71364b'),(6.54,'492039'),(5.8,'703349'),(5.72,'492039')]:
        put(0,.5,.39+(6.64-r)*.035,r,r*.82,.008,c,'disc')


def export(name):
    bpy.context.view_layer.update()
    # Keep shared Blender topology once. Quantize dimensions and placement in millimetres.
    parts, instances = {}, []
    for obj in scene.objects:
        mesh=obj.data
        kind=obj.name.split('.')[0]
        if kind not in parts:
            mesh.calc_loop_triangles()
            parts[kind]=[[[round(a,5) for a in v.co] for v in mesh.vertices],
                         [list(t.vertices) for t in mesh.loop_triangles]]
        instances.append([kind,mesh.materials[0].name,*[round(v,4) for v in (*obj.location,*obj.scale,obj.rotation_euler.z)]])
    (OUT/(name+'.json')).write_text(json.dumps(dict(parts=parts,instances=instances),separators=(',',':')))
    # Render a matching board for phones without a usable GL context.
    camera=bpy.data.cameras.new('Overview')
    cam=bpy.data.objects.new('Overview',camera)
    scene.collection.objects.link(cam)
    scene.camera=cam
    camera.type='ORTHO'
    camera.ortho_scale=16.6 if name=='manor' else 21
    cam.location=(0,-15,20)
    cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
    sun=bpy.data.lights.new('Warm key','SUN')
    sun.energy=2.5
    sun.angle=.24
    key=bpy.data.objects.new('Warm key',sun)
    scene.collection.objects.link(key)
    key.rotation_euler=(radians(24),radians(-28),radians(12))
    scene.world.color=(.48,.36,.32)
    scene.world.use_nodes=False
    scene.render.engine='CYCLES'
    scene.cycles.samples=5
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.view_settings.view_transform='Standard'
    scene.render.resolution_x=1280
    scene.render.resolution_y=1280 if name=='manor' else 640
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.filepath=str(OUT/(name+'.jpg'))
    # Match the fixed projection of the Three.js viewer, including the backdrop.
    art = bpy.data.images.load(str(OUT / ('palace.jpg' if name=='manor' else 'sky.jpg')))
    art.pack()
    bpy.ops.mesh.primitive_plane_add(size=45,location=(0,0,-4))
    backdrop=bpy.context.object
    backdrop.data.materials.append(material(dark))
    for mat in list(materials.values()):
        nodes=mat.node_tree.nodes
        links=mat.node_tree.links
        for old in list(nodes):
            if old.type in ('TEX_COORD','TEX_IMAGE'):
                nodes.remove(old)
        coords=nodes.new('ShaderNodeTexCoord')
        photo=nodes.new('ShaderNodeTexImage')
        photo.image=art
        links.new(coords.outputs['Window'],photo.inputs['Vector'])
        shader=nodes.get('Principled BSDF')
        links.new(photo.outputs['Color'],shader.inputs['Base Color'])
        links.new(photo.outputs['Color'],shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=.52
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(SOURCE/(name+'.blend')),compress=True)
    bpy.ops.render.render(write_still=True)


if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError('Use a new background factory scene')
for name,build in [('manor',manor),('village',village)]:
    start()
    build()
    export(name)

