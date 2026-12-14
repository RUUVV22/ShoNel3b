// Blender's Z-up world is retained. One mesh per environment, with flat vertex
// colours, shared topology in the bundle and no permanent animation loop.
const boards = {
  manor: () => require('../../assets/tabletops/manor.json'),
  village: () => require('../../assets/tabletops/village.json'),
};
export function createTabletop(canvas, gl, board) {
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
  const paint = new THREE.MeshLambertMaterial({vertexColors:true});
  const model = new THREE.Mesh(geometry,paint);
  scene.add(model);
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
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,65);
  camera.up.set(0,0,1);
  const pieces = new THREE.Group();
  scene.add(pieces);
  const base = new THREE.LatheGeometry([[.28,0],[.28,.09],[.19,.13],[.12,.42],[.2,.51],[.05,.56]]
    .map(pair=>new THREE.Vector2(...pair)),12);
  base.rotateX(Math.PI/2);
  const head = new THREE.SphereGeometry(.155,12,8);
  head.translate(0,0,.68);
  const materials = new Map();
  function pawn(part, tint, x, y) {
    if (!materials.has(tint)) materials.set(tint,new THREE.MeshLambertMaterial({color:tint}));
    const mesh = new THREE.Mesh(part,materials.get(tint));
    mesh.position.set(x,y,.09);
    pieces.add(mesh);
  }
  return {
    draw({width,height,zoom=1,focusX=0,focusY=0,tokens=[],night=false}) {
      if (!width || !height) return;
      const size = (board === 'manor' ? 16.6 : 21) / zoom;
      const half = size/2;
      camera.left=-half;
      camera.right=half;
      camera.top=half*height/width;
      camera.bottom=-camera.top;
      camera.position.set(focusX,focusY-15,20);
      camera.lookAt(focusX,focusY,0);
      camera.updateProjectionMatrix();
      pieces.clear();
      for (const p of tokens) {
        pawn(base,p.color,p.x,p.y);
        pawn(head,p.active?'#f2b529':'#fff0cf',p.x,p.y);
      }
      key.color.set(night?0xb09acc:0xffe4c0);
      renderer.setSize(width,height,false);
      renderer.render(scene,camera);
      gl.endFrameEXP?.();
    },
    dispose() {
      for (const item of [geometry,paint,base,head,...materials.values()]) item.dispose();
      key.shadow.dispose();
      // Three's WebGLAnimation expects a browser-style global even if the
      // app uses demand rendering. The native view owns the GL context.
      if (typeof self !== 'undefined') renderer.dispose();
    },
  };
}
