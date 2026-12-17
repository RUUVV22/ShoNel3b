"""Blender 4.5: blender -b -t 4 --factory-startup -P scripts/build-detectives.py"""
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from math import pi, sin, cos
from pathlib import Path
import json

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
output = {}
ink, boots, brass, linen = '231927', '3d2520', 'efb658', 'fff1cf'
cast = [
    ('SALIM','ad3024','a65935','2b1b19'),
    ('ZAINAB','7740b2','d78958','231b24'),
    ('NABIL','007f88','b16a42','2e2022'),
    ('HIND','ec8416','be7750','45231c'),
    ('OM_YAZAN','b4316a','975439','493838'),
    ('FARIS','407038','974827','211d20'),
]

# Cross sections describe a tailored garment or a body part in metres.
def loft(color, rings, sides=12, pleat=0):
    start=len(vertices)
    for z,rx,ry,*centre in rings:
        x,y=centre or (0,0)
        for i in range(sides):
            a=2*pi*i/sides
            r=1+pleat*(-1)**i
            vertices.append((x+rx*cos(a)*r,y+ry*sin(a)*r,z))
            shades.append(color)
    for j in range(len(rings)-1):
        a=start+j*sides
        for i in range(sides):
            u,v=a+i,a+(i+1)%sides
            faces.append((u,v,v+sides,u+sides))
    last=len(vertices)-sides
    faces.append(tuple(reversed(range(start,start+sides))))
    faces.append(tuple(range(last,last+sides)))

def oval(color,x,y,z,a,b,c,n=10):
    loft(color,[(z+c*sin(t),a*cos(t),b*cos(t),x,y)
                for t in (-1.52,-.93,-.46,0,.46,.93,1.52)],n)

def cord(color, a, b, radius):
    start=len(vertices)
    direction=(Vector(b)-Vector(a)).normalized()
    x=direction.orthogonal().normalized()*radius
    y=direction.cross(x)
    for p in (a,b):
        for i in range(6):
            t=i*pi/3
            vertices.append(tuple(Vector(p)+cos(t)*x+sin(t)*y))
            shades.append(color)
    for i in range(6):
        u,v=start+i,start+(i+1)%6
        faces.append((u,v,v+6,u+6))

for idx,(name,coat,skin,hair) in enumerate(cast):
    vertices,faces,shades=[],[],[]
    dress=idx in (1,3,4)
    trim=brass if idx!=2 else linen
    for side in (-1,1):
        x=.105*side
        y=.062*side
        oval(boots,x,y-.044,.064,.073,.144,.065)
        loft(ink,[(.087,.079,.088,x,y),(.19,.064,.067,x,y),
                  (.48,.088,.092,x,-.044),(.56,.083,.093,x,-.05),
                  (.79,.105,.119,x*.86,0),(1.01,.099,.113,x*.84,0)])
    if dress:
        hem=(.34,.30,.39)[idx//2]
        loft(coat,[(.105,hem,.243),(.22,hem*.964,.234),(.63,.259,.19),
                   (.94,.207,.155),(1.14,.15,.12)],32,.042)
        loft(trim,[(.143,hem+.006,.252),(.171,hem+.002,.25)],32,.042)
    else:
        loft(coat,[(.69 if idx==0 else .88,.254,.176),(.95,.225,.155),(1.16,.18,.13)])
    waist=.158 if dress else .185
    loft(coat,[(.955,.218,.149),(1.12,waist,.13),(1.23,waist+.012,.14),
               (1.37,.229,.154),(1.438,.241,.124),(1.48,.154,.106),(1.49,.082,.08)],18)
    loft(boots,[(1.094,waist+.016,.139),(1.156,waist+.014,.14)])
    oval(brass,0,-.142,1.122,.043,.009,.029)
    loft(skin,[(1.425,.072,.068),(1.58,.064,.069)])
    loft(linen,[(1.451,.123,.11),(1.507,.091,.094)])
    for side in (-1,1):
        cord(trim,(side*.121,-.102,1.466),(0,-.168,1.268),.012)
        if idx in (0,5):
            cord(boots,(side*.137,-.093,1.446),(side*.014,-.166,1.26),.026)
            cord(trim,(side*.168,-.108,1.425),(side*.256,-.051,1.389),.013)
        elbow=side*(.343 if side==1 else .288)
        wrist=side*(.179 if idx%2==0 else .241) if side==1 else -.251
        # One arm bent inward at the belt, the other resting at the side.
        z=1.021 if side==1 else .861
        y=-.197 if side==1 else -.074
        loft(coat,[(z,.057,.057,wrist,y),(z+.07,.064,.069,wrist+.018*side,y+.024),
                   (1.145,.073,.081,elbow,.008),(1.208,.074,.078,elbow,.018),
                   (1.366,.087,.094,side*.222,0),(1.433,.061,.078,side*.207,0),
                   (1.451,.013,.019,side*.195,0)])
        loft(trim,[(z,.06,.061,wrist,y),(z+.03,.063,.066,wrist+.008*side,y+.01)])
        oval(skin,wrist,y-.014,z-.06,.042,.046,.082)
        oval(skin,wrist-side*.036,y-.04,z-.052,.019,.022,.043,7)
    for z in (1.19,1.24,1.29):
        oval(brass,0,-.148,z,.012,.012,.012,6)
    # Sculpt the jaw, brow and hairline separately to keep a clean profile.
    loft(skin,[(1.513,.044,.053,0,-.058),(1.543,.081,.092,0,-.031),
               (1.61,.113,.113,0,-.015),(1.685,.115,.115),(1.739,.098,.095),
               (1.767,.038,.04)],16)
    oval(skin,0,-.129,1.608,.021,.026,.038,8)
    for side in (-1,1):
        oval(skin,side*.11,0,1.61,.022,.026,.039,8)
        cord(hair,(side*.025,-.124,1.658),(side*.084,-.091,1.654),.008)
        oval(ink,side*.052,-.113,1.638,.013,.008,.008,6)
    oval(hair,0,.055,1.655,.124,.116,.134)
    oval(hair,0,.002,1.728,.126,.135,.082)
    if idx==0:
        loft(coat,[(1.705,.136,.14),(1.836,.109,.11),(1.85,.098,.10)],16)
        cord(ink,(0,0,1.854),(.139,.018,1.812),.012)
        cord(ink,(.139,.018,1.812),(.148,.018,1.675),.014)
        oval(hair,0,-.124,1.574,.076,.022,.017)
    elif idx==1:
        oval(hair,0,.146,1.759,.099,.107,.108)
        loft(trim,[(1.707,.131,.144),(1.727,.133,.144)],16)
    elif idx==2:
        loft(linen,[(1.697,.135,.144),(1.78,.142,.15),(1.825,.162,.162),(1.868,.116,.11),(1.88,.024,.025)],20,.05)
        loft(linen,[(.683,.204,.03,0,-.153),(1.12,.162,.024,0,-.136),(1.36,.116,.017,0,-.152)])
    elif idx==3:
        for i in range(12):
            a=i*pi/6
            oval(hair,.105*cos(a),.029+.105*sin(a),1.734+.031*sin(3*a),.07,.075,.079,8)
        for side in (-1,1):
            oval(trim,side*.126,-.027,1.55,.017,.017,.04)
    elif idx==4:
        oval(coat,0,.091,1.576,.179,.155,.266)
        loft(linen,[(1.71,.151,.154),(1.755,.157,.16),(1.82,.091,.121),(1.84,.022,.03)],18)
        for side in (-1,1):
            cord(linen,(side*.127,-.052,1.723),(side*.129,-.105,1.48),.039)
    else:
        loft(boots,[(1.69,.184,.197),(1.71,.195,.21),(1.718,.135,.137),(1.819,.117,.129),(1.832,.094,.10)],20)
        loft(brass,[(1.724,.139,.143),(1.754,.134,.14)])
        oval(hair,0,-.069,1.534,.101,.075,.067)
        cord(boots,(-.178,-.105,1.435),(.16,-.167,1.06),.027)

    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.validate()
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj.location.x=idx-2.5
    for hexcode in dict.fromkeys(shades):
        mat=bpy.data.materials.get(hexcode) or bpy.data.materials.new(hexcode)
        mat.diffuse_color=[(n/255)**2.2 for n in bytes.fromhex(hexcode)]+[1]
        mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth=True
        face.material_index=mesh.materials.find(shades[face.vertices[0]])
    mesh.calc_loop_triangles()
    # Bake contact shading into the figures once rather than casting mobile
    # shadow maps for every player at every step.
    bvh=BVHTree.FromPolygons(vertices,faces)
    lighting=[]
    for vertex in mesh.vertices:
        n=vertex.normal
        u=n.orthogonal().normalized()
        v=n.cross(u)
        total=0
        for ray in range(12):
            a=ray*2.4
            direction=(n+(u*cos(a)+v*sin(a))*(.2+.14*ray)).normalized()
            distance=bvh.ray_cast(vertex.co+n*.002,direction,.17)[3]
            if distance is not None:
                total+=1-distance/.17
        lighting.append(round(100-65*total/12))
    output[name]=dict(
        light=lighting,
        xyz=[round(n*1000) for v in mesh.vertices for n in v.co],
        triangles=[i for face in mesh.loop_triangles for i in face.vertices],
        palette=list(dict.fromkeys(shades)),
        colors=[mesh.materials.find(c) for c in shades])
(root/'assets/tabletops/detectives.json').write_text(json.dumps(output,separators=(',',':')))
(root/'output/blender').mkdir(parents=True,exist_ok=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'output/blender/detectives.blend'))
