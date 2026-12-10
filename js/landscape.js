/** 连续地形、程序化地表与河流。策略坐标隐藏于写实地貌之下。 */
import T from './vendor/three.js';

export const WORLD = { width: 1700, depth: 990, stepX: 20, stepZ: Math.sqrt(3) * 10 };
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function random(seed = 147) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash(x, z) { const a = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return a - Math.floor(a); }
export function noise(x, z) {
  const a = Math.floor(x), b = Math.floor(z), u = smooth(0, 1, x - a), v = smooth(0, 1, z - b);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(a, b), hash(a + 1, b), u), T.MathUtils.lerp(hash(a, b + 1), hash(a + 1, b + 1), u), v);
}
export function fbm(x, z) {
  let v = 0, a = .5;
  for (let i = 0; i < 5; i++) { v += noise(x, z) * a; x = x * 2.03 + 11.2; z = z * 2.03 + 7.8; a *= .5; }
  return v;
}
export function hexWorld(col, row) { return { x: (col + (row % 2 ? .5 : 0) + .5) * 20, z: row * WORLD.stepZ + 11.547 }; }
export function riverZ(x, north = false) {
  const c = x / 20 - .5;
  let r;
  if (north) {
    r = c < 30 ? 20 - (30 - c) / 3 : c < 48 ? 21 + Math.sin((c - 30) * .3) * 2 : 20 - (c - 48) / 4;
  } else {
    const middle = 42 + Math.sin((c - 36) * .22) * 1.2;
    r = c < 36 ? 42 - (36 - c) * .28 : c < 55 ? middle : T.MathUtils.lerp(middle, 37, smooth(55, 72, c));
  }
  return r * WORLD.stepZ + 11.547;
}
export function riverWidth(x, north = false) { return north ? 6 + Math.sin(x * .018) * 2 : 11 + Math.sin(x * .014) * 3; }
export function riverDistance(x, z) {
  let d = Infinity;
  if (x > 420 && x < 1660) d = Math.abs(z - riverZ(x)) - riverWidth(x);
  if (x > 230 && x < 1480) d = Math.min(d, Math.abs(z - riverZ(x, true)) - riverWidth(x, true));
  return d;
}
function rawHeight(x, z) {
  const n = fbm(x * .009, z * .009);
  const base = 5 + n * 9 + noise(x * .04, z * .04) * 1.8;
  const ridge = (cx, cz, sx, sz, strength) => Math.exp(-(((x - cx) / sx) ** 2) - ((z - cz) / sz) ** 2) * strength;
  const rough = fbm(x * .013, z * .013);
  const mountains = ridge(360, 515, 260, 62, 115) + ridge(575, 624, 64, 130, 110) + ridge(855, 272, 42, 155, 115) + ridge(110, 640, 90, 260, 95) + ridge(500, 140, 320, 80, 90) + ridge(400, 900, 260, 70, 90);
  let h = base + mountains * (.30 + rough * .8) + Math.max(0, mountains - 20) * (noise(x * .031, z * .031) - .45) * .07;
  const d = riverDistance(x, z);
  h = T.MathUtils.lerp(-2.2, h, smooth(-6, 40, d));
  return h;
}
export class Landscape {
  constructor(scene, cities) {
    this.scene = scene;
    this.cities = cities.map(c => { const p = hexWorld(c.col,c.row); return { ...p, h:Math.max(7,rawHeight(p.x,p.z)) }; });
    this.time = { value: 0 };
    // 全部静态地貌集中挂在一个根节点下，渲染器可一次性冻结它们的矩阵更新。
    this.root = new T.Group();
    this.root.name = 'landscape';
    this.scene.add(this.root);
    this.ground = this.buildGround();
    this.buildRivers();
    this.buildVegetation();
    this.buildRoads(cities);
  }
  height(x, z) {
    let h = rawHeight(x, z);
    for (const c of this.cities) {
      const d = Math.hypot(x - c.x, z - c.z);
      if (d < 43) h = T.MathUtils.lerp(c.h, h, smooth(20, 43, d));
    }
    return h;
  }
  buildGround() {
    const geo = new T.PlaneGeometry(WORLD.width, WORLD.depth, 480, 288);
    geo.rotateX(-Math.PI / 2);
    geo.translate(WORLD.width / 2, 0, WORLD.depth / 2);
    const p = geo.attributes.position, colors = new Float32Array(p.count * 3), c = new T.Color();
    const green = new T.Color('#667351'), moss = new T.Color('#434f38'), rock = new T.Color('#777668'), sand = new T.Color('#a69a73');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = this.height(x, z);
      p.setY(i, h);
      const slope = Math.hypot(this.height(x + 2, z) - h, this.height(x, z + 2) - h);
      c.copy(green).lerp(moss, fbm(x * .017, z * .017));
      c.lerp(rock, clamp((slope - 1) * .19 + Math.max(0, h - 38) / 105, 0, .94));
      c.lerp(sand, (1 - smooth(2, 30, riverDistance(x, z))) * .35);
      c.multiplyScalar(.92 + noise(x * .09, z * .09) * .14);
      c.toArray(colors, i * 3);
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .97, metalness: 0 });
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTerrainPosition;');
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrainPosition = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vTerrainPosition;
        float groundHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float groundNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(groundHash(i),groundHash(i+vec2(1,0)),f.x),mix(groundHash(i+vec2(0,1)),groundHash(i+vec2(1,1)),f.x),f.y);}
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vTerrainPosition.xz;
        float grain = groundNoise(p*3.1)*.5+groundNoise(p*9.7)*.3+groundNoise(p*.47)*.2;
        float strata = sin(vTerrainPosition.y*3.6+groundNoise(p*.12)*7.0)*.05;
        diffuseColor.rgb *= .79+grain*.36+strata;
        // 连续草土变化，避免规则田垄与分块取整形成棋盘视觉。
        float pasture = groundNoise(p*.071+vec2(groundNoise(p*.02)*4.0));
        diffuseColor.rgb *= .94+pasture*.12;
      `);
    };
    const mesh = new T.Mesh(geo, material);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.root.add(mesh);
    return mesh;
  }
  buildRivers() {
    const mat = new T.MeshStandardMaterial({ color: '#435f5b', roughness: .42, metalness: .18, transparent: true, opacity: .97 });
    mat.onBeforeCompile = shader => {
      shader.uniforms.uRiverTime = this.time;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld;');
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWaterWorld = position;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWaterWorld; uniform float uRiverTime;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        float a = sin(vWaterWorld.x*.48+vWaterWorld.z*.73+uRiverTime*.6)+sin(vWaterWorld.x*.91-vWaterWorld.z*.39-uRiverTime*.3)*.4;
        float b = cos(vWaterWorld.x*.65-vWaterWorld.z*.58-uRiverTime*.4);
        normal = normalize(normal + vec3(a*.025,b*.018,a*.013));
      `);
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float w=sin(vWaterWorld.x*.46+vWaterWorld.z*1.17+uRiverTime*.5)+sin(vWaterWorld.z*.81-vWaterWorld.x*.6-uRiverTime*.3)*.4;
        diffuseColor.rgb*=.98+w*.035;
      `);
    };
    for (const north of [false, true]) {
      const start = north ? 230 : 420, end = north ? 1480 : 1660, vertices = [], uv = [], indices = [], N = 600;
      for (let i = 0; i <= N; i++) {
        const x = start + (end - start) * i / N, z = riverZ(x, north), w = riverWidth(x, north) + 2;
        vertices.push(x, -1.5, z - w, x, -1.5, z + w);
        uv.push(i / N, 0, i / N, 1);
        if (i < N) { const k = i * 2; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(indices); g.computeVertexNormals();
      const m = new T.Mesh(g, mat); this.root.add(m);
    }
  }
  buildVegetation() {
    const rng = random(822), placements = [], stones = [];
    for (let i = 0; i < 21500; i++) {
      const x = rng() * WORLD.width, z = rng() * WORLD.depth, y = this.height(x, z);
      if (riverDistance(x, z) < 14 || this.cities.some(c => Math.hypot(c.x - x, c.z - z) < 34)) continue;
      const slope = Math.abs(this.height(x + 2, z) - y);
      if (y > 55 && rng() < .10) { stones.push({ x, y, z, s: .55 + rng() * 1.25 }); continue; }
      if (slope > 4 || y > 115 || noise(x * .024, z * .024) < .47 || rng() < .22) continue;
      placements.push({ x, y, z, s: .72 + rng() * 1.2 });
    }
    // 细叶冠层使用带透明裁切的交叉叶簇，每株八组，保留真实剪影而非低模球团。
    const leafCanvas = document.createElement('canvas'); leafCanvas.width = leafCanvas.height = 256;
    const lc = leafCanvas.getContext('2d'), leafRng = random(913);
    for (let i = 0; i < 2800; i++) {
      const a = leafRng()*Math.PI*2, edge = .78+.12*Math.sin(a*5.0)+.1*Math.sin(a*9.0+2), radius = Math.sqrt(leafRng())*edge, px = 128+Math.cos(a)*radius*115, py = 125+Math.sin(a)*radius*105;
      const light = Math.floor(92+leafRng()*55+(1-py/256)*33);
      lc.fillStyle = `rgb(${Math.floor(light*.86)},${light},${Math.floor(light*.58)})`;
      lc.beginPath(); lc.ellipse(px,py,1.6+leafRng()*3,1+leafRng()*2,leafRng()*Math.PI,0,Math.PI*2); lc.fill();
    }
    const leafTex = new T.CanvasTexture(leafCanvas); leafTex.colorSpace = T.SRGBColorSpace; leafTex.anisotropy=4;
    const crownGeo = new T.PlaneGeometry(4.7,4.5), trunkGeo = new T.CylinderGeometry(.10,.24,4.6,6);
    const leaves = new T.InstancedMesh(crownGeo, new T.MeshStandardMaterial({ map:leafTex,alphaTest:.42,side:T.DoubleSide,roughness:1, color:'#f0ead4' }), placements.length*8);
    const trunks = new T.InstancedMesh(trunkGeo,new T.MeshStandardMaterial({color:'#665a40',roughness:1}),placements.length);
    const dummy = new T.Object3D(), color = new T.Color();
    placements.forEach((v,i)=>{
      dummy.rotation.set(0,0,0);dummy.position.set(v.x,v.y+2.1*v.s,v.z);dummy.scale.setScalar(v.s);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
      for(let k=0;k<8;k++){
        const a=k*2.4, radius=k<2?.25:1.15;
        dummy.position.set(v.x+Math.cos(a)*radius*v.s,v.y+(k<2?5:3.5+Math.sin(k)*.4)*v.s,v.z+Math.sin(a)*radius*v.s);
        dummy.scale.set(v.s*(.92+rng()*.25),v.s*(.92+rng()*.25),v.s*(.92+rng()*.25));dummy.rotation.set((rng()-.5)*.16,a,(rng()-.5)*.15);dummy.updateMatrix();leaves.setMatrixAt(i*8+k,dummy.matrix);
        color.setHSL(.17+rng()*.04,.10+rng()*.08,.80+rng()*.12);leaves.setColorAt(i*8+k,color);
      }
    });
    leaves.castShadow=true;leaves.receiveShadow=false;
    this.root.add(leaves,trunks);
    const stoneGeo = new T.IcosahedronGeometry(1, 2), sp = stoneGeo.attributes.position;
    for (let i=0;i<sp.count;i++) { const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i),s=.78+noise(x*4+7,z*4+y)*.42;sp.setXYZ(i,x*s,y*s,z*s); }
    stoneGeo.computeVertexNormals();
    const rocks = new T.InstancedMesh(stoneGeo, new T.MeshStandardMaterial({ color: '#77796b', roughness: 1 }), stones.length);
    stones.forEach((v, i) => { dummy.position.set(v.x, v.y - .4, v.z); dummy.scale.set(v.s, v.s * .66, v.s * .8); dummy.rotation.set(rng(), rng(), rng()); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix); });
    rocks.receiveShadow = true; this.root.add(rocks);
  }
  buildRoads(cities) {
    const links = [['jiangling', 'xiangyang'], ['xiangyang', 'xuchang'], ['xuchang', 'luoyang'], ['luoyang', 'changan'], ['xuchang', 'xiapi'], ['xiapi', 'jianye']];
    const material = new T.MeshStandardMaterial({ color: '#b2a17a', roughness: 1, transparent: true, opacity: .48, depthWrite: false });
    for (const [a, b] of links) {
      const ca = cities.find(c => c.id === a), cb = cities.find(c => c.id === b), A = hexWorld(ca.col, ca.row), B = hexWorld(cb.col, cb.row);
      const points = [], indices = [];
      for (let i = 0; i <= 100; i++) {
        const t = i / 100, x = T.MathUtils.lerp(A.x, B.x, t) + Math.sin(t * Math.PI * 4) * 3, z = T.MathUtils.lerp(A.z, B.z, t);
        const dx = B.x - A.x, dz = B.z - A.z, len = Math.hypot(dx, dz), w = 1.3;
        for (const s of [-1, 1]) { const px = x + s * dz / len * w, pz = z - s * dx / len * w; points.push(px, this.height(px, pz) + .22, pz); }
        if (i < 100) { const k = i * 2; indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(points, 3)); g.setIndex(indices); g.computeVertexNormals(); this.root.add(new T.Mesh(g, material));
    }
  }
}
