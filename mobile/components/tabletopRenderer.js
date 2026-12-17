import {Asset} from 'expo-asset';
// Blender's Z-up world is retained. One mesh per environment, with flat vertex
// colours, shared topology in the bundle and no permanent animation loop.
const boards = {
  manor: () => require('../../assets/tabletops/manor.json'),
  village: () => require('../../assets/tabletops/village.json'),
};
export function createTabletop(canvas, gl, board, refresh, fail) {
  const THREE = require('three');
  const renderer = new THREE.WebGLRenderer({canvas, context:gl, antialias:true, alpha:false});
  const {parts, instances} = boards[board]();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x351326);
  const positions = [], colors = [];
  const color = new THREE.Color();
  for (const [kind, hex, x,y,z, w,d,h, a] of instances) {
    const [vertices, faces] = parts[kind];
    const c = Math.cos(a), s = Math.sin(a);
    color.set('#'+hex);
    if (hex === 'ffcf68') color.multiplyScalar(1.8);
    for (const face of faces) {
      for (const index of face) {
        const [u,v,t] = vertices[index];
        positions.push(x+w*u*c-d*v*s, y+w*u*s+d*v*c, z+h*t);
        const shade = t < 0 && h > .15 ? .72 : 1;
        colors.push(color.r*shade,color.g*shade,color.b*shade);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const manor=board==='manor';
  const asset=Asset.fromModule(manor?require('../../assets/tabletops/palace.jpg'):require('../../assets/midnight/table.jpg'));
  let disposed=false;
  const texture=new THREE.Texture();
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  function ready(image) {
    if(disposed)return;
    texture.image=image;
    texture.needsUpdate=true;
    paint.needsUpdate=true;
    refresh();
  }
  if(gl.endFrameEXP)asset.downloadAsync().then(a=>ready({localUri:a.localUri,width:a.width,height:a.height})).catch(fail);
  else new THREE.ImageLoader().load(asset.uri,ready,undefined,fail);
  // Orthographic camera projection. Each wall and furnishing receives the
  // same baked lighting as the surrounding environment at its world position.
  const paint=new THREE.MeshStandardMaterial({map:texture,roughness:.78,emissiveMap:texture,
    emissive:0xffffff,emissiveIntensity:.94,color:0x494949});
  const model = new THREE.Mesh(geometry,paint);
  scene.add(model);
  const shell=new THREE.BoxGeometry(58,58,58);
  const sky=new THREE.MeshBasicMaterial({map:texture,side:THREE.BackSide,depthWrite:false});
  const skybox=new THREE.Mesh(shell,sky);
  skybox.renderOrder=-1;
  scene.add(skybox);
  function project(mesh,w,h){
    const points=mesh.attributes.position;
    const uv=new Float32Array(points.count*2);
    for(let i=0;i<points.count;i++){
      uv[i*2]=.5+points.getX(i)/w;
      uv[i*2+1]=.5+(.8*points.getY(i)+.6*points.getZ(i))/h;
    }
    mesh.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  }
  let extent=0;
  const lamps=[];
  for(const [x,y] of manor?[[-2.25,4],[2.25,4],[-2.25,0],[2.25,0],[0,-5]]:[[-8,1],[8,1],[0,-3]]){
    const light=new THREE.PointLight(0xffa348,6,3,1.5);
    light.position.set(x,y,1.7);
    lamps.push(light);
    scene.add(light);
  }
  // Bake the stationary key light on first render only. Native Expo GL uses
  // vertex shading so that it never needs a second framebuffer.
  if (!gl.endFrameEXP) {
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    model.receiveShadow=true;
    model.castShadow=true;
  }
  const key = new THREE.DirectionalLight(0xffe4c0,2.45);
  key.position.set(-9,-7,16);
  key.castShadow=renderer.shadowMap.enabled;
  Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:40});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024,1024);
  key.shadow.normalBias=.025;
  key.shadow.bias=-.0004;
  scene.add(key,new THREE.AmbientLight(0xffe4ea,1.44));
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
  camera.up.set(0,0,1);
  const pieces = new THREE.Group();
  // Draw the detectives after the palace so the baked walls never clip a pawn.
  const pawnScene=new THREE.Scene();
  const pawnLight=new THREE.DirectionalLight(0xffebd1,2.4);
  pawnLight.position.set(-5,-8,12);
  pawnScene.add(pieces,pawnLight,new THREE.AmbientLight(0xfff7f0,1.6));
  const figures=new Map();
  const cloth=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72});
  const base=new THREE.CylinderGeometry(.294,.31,.074,32);
  base.rotateX(Math.PI/2);
  const ring=new THREE.TorusGeometry(.303,.029,8,36);
  ring.translate(0,0,.04);
  function figure(character){
    if(!figures.has(character)){
      const source=require('../../assets/tabletops/detectives.json')[character];
      const mesh=new THREE.BufferGeometry();
      const palette=source.palette.map(hex=>new THREE.Color('#'+hex).toArray());
      mesh.setAttribute('position',new THREE.Float32BufferAttribute(source.xyz,3));
      mesh.setAttribute('color',new THREE.Float32BufferAttribute(source.colors.flatMap((i,v)=>palette[i].map(c=>c*source.light[v]/100)),3));
      mesh.setIndex(source.triangles);
      mesh.computeVertexNormals();
      // Lean the miniature towards the viewer so its face reads from overhead.
      mesh.scale(.00071,.00071,.00071);
      mesh.rotateZ(['SALIM','HIND','FARIS'].includes(character) ? .32 : -.32);
      mesh.rotateX(-.56);
      figures.set(character,mesh);
    }
    return figures.get(character);
  }
  const edgeLight=new THREE.DirectionalLight(0xffde97,2.6);
  edgeLight.position.set(6,6,4);
  pawnScene.add(edgeLight);
  const rim=new THREE.DirectionalLight(0xb3cfff,.65);
  rim.position.set(4,9,6);
  scene.add(rim);
  // Lantern dust above the board and starlight in the open night sky.
  const motes=new THREE.BufferGeometry();
  const xyz=[];
  for(let i=0;i<110;i++){
    const u=Math.sin(87*i+5)*.5+.5,v=Math.sin(39*i)*.5+.5;
    xyz.push((u-.5)*(manor?15:12),manor?v*11-8:v*1.6+1.7,manor?2.8:3);
  }
  motes.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  const glints=new THREE.PointsMaterial({size:1.7,transparent:true,depthWrite:false,
    color:manor?0xffcd71:0xfff4d4,blending:THREE.AdditiveBlending});
  const sparks=new THREE.Points(motes,glints);
  scene.add(sparks);
  const materials = new Map();
  function enamel(tint){
    if(!materials.has(tint))materials.set(tint,new THREE.MeshLambertMaterial({color:tint}));
    return materials.get(tint);
  }
  const shadow=new THREE.CircleGeometry(.325,36);
  const shade=new THREE.MeshBasicMaterial({color:0x170d08,transparent:true,opacity:.48,depthWrite:false});
  const actors=new Map();
  function actor(p){
    let group=actors.get(p.character);
    if(!group){
      group=new THREE.Group();
      const disk=new THREE.Mesh(base,enamel(p.color));
      const frame=new THREE.Mesh(ring,enamel('#ffca44'));
      const body=new THREE.Mesh(figure(p.character),cloth);
      body.position.z=.04;
      const contact=new THREE.Mesh(shadow,shade);
      contact.position.set(.024,-.036,-.05);
      group.add(disk,frame,body,contact);
      actors.set(p.character,group);
    }
    group.children[1].material=enamel(p.active?'#ffda55':p.color);
    group.position.set(p.x,p.y,.01+(p.lift||0));
    pieces.add(group);
  }
  return {
    draw({width,height,zoom=1,focusX=0,focusY=0,tokens=[],night=false}) {
      if (!width || !height || !texture.image) return false;
      const size = (board === 'manor' ? 16.6 : 21) / zoom;
      const span=manor?16.6:21;
      const h=span*height/width;
      if(h!==extent){
        project(geometry,span,h);
        project(shell,span,h);
        extent=h;
      }
      const time=Date.now()/1000;
      sparks.position.x=manor?Math.sin(time*.6)*.09:0;
      sparks.position.z=manor?Math.cos(time)*.08:0;
      glints.opacity=(manor?.32:.62)+.16*Math.sin(time*2.4);
      lamps.forEach((light,i)=>light.intensity=6+2*Math.sin(time*3+i*2)+Math.sin(time*7+i));
      sky.color.set(night?0xaab9ee:0xffffff);
      const half = size/2;
      camera.left=-half;
      camera.right=half;
      camera.top=half*height/width;
      camera.bottom=-camera.top;
      camera.position.set(focusX,focusY-15,20);
      camera.lookAt(focusX,focusY,0);
      camera.updateProjectionMatrix();
      pieces.clear();
      for(const p of tokens)actor(p);
      key.color.set(night?0xb09acc:0xffe4c0);
      renderer.setSize(width,height,false);
      renderer.render(scene,camera);
      if(tokens.length){
        renderer.autoClear=false;
        renderer.clearDepth();
        renderer.render(pawnScene,camera);
        renderer.autoClear=true;
      }
      gl.endFrameEXP?.();
      return true;
    },
    dispose() {
      for (const item of [geometry,paint,base,ring,cloth,shade,shadow,...figures.values(),...materials.values()]) item.dispose();
      motes.dispose(); glints.dispose(); disposed=true; texture.dispose(); shell.dispose(); sky.dispose();
      key.shadow.dispose();
      // Three's WebGLAnimation expects a browser-style global even if the
      // app uses demand rendering. The native view owns the GL context.
      if (typeof self !== 'undefined') renderer.dispose();
    },
  };
}
