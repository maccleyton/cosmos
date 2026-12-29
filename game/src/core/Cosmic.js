/**
 * Cenas cosmológicas de aspecto astronômico: galáxias como sprites, teia cósmica
 * feita de partículas, expansão acelerada (fluxo de Hubble), fundo de micro-ondas
 * e superfície estelar animada.
 */
import {
  MeshBuilder,
  ShaderMaterial,
  Effect,
  Color3,
  Color4,
  Vector3,
  Mesh,
  VertexData,
  DynamicTexture,
  StandardMaterial,
  Constants
} from '@babylonjs/core';
import { createSpriteCloud } from './Fx.js';

const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const gv = (s) => new Vector3(gauss() * s, gauss() * s, gauss() * s);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const col = (hex, a = 1) => {
  const c = Color3.FromHexString(hex);
  return new Color4(c.r, c.g, c.b, a);
};

const NOISE = `
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.07 + 7.1; a *= 0.5; }
    return v;
  }
`;

/* ---------- Galáxias: cada sprite desenha núcleo e braços, com inclinação própria ---------- */
const GALAXY_FRAGMENT = `
  precision highp float;
  varying vec2 vUV;
  varying vec4 vColor;
  varying float vSeed;
  void main() {
    vec2 p = (vUV - 0.5) * 2.0;
    float squash = 0.32 + 0.68 * fract(vSeed * 7.13);
    p.y /= squash;
    float r = length(p);
    if (r > 1.0) discard;
    float spiral = step(0.3, fract(vSeed * 3.7));
    float arms = 0.5 + 0.5 * cos(2.0 * atan(p.y, p.x) - 10.0 * r + vSeed * 5.0);
    float core = exp(-r * r * 26.0);
    float disk = exp(-r * 3.4) * mix(0.75, 0.25 + 1.15 * arms * arms, spiral) * (1.0 - r);
    vec3 c = mix(vColor.rgb, vec3(1.0, 0.93, 0.78), core);
    gl_FragColor = vec4(c, vColor.a * clamp(core * 1.3 + disk * 1.5, 0.0, 1.0));
  }
`;
Effect.ShadersStore.cosmosGalaxyFragmentShader = GALAXY_FRAGMENT;

function galaxyMaterial(scene, name) {
  const mat = new ShaderMaterial(name, scene, { vertex: 'cosmosSprite', fragment: 'cosmosGalaxy' }, {
    attributes: ['position', 'uv', 'uv2', 'color'],
    uniforms: ['world', 'view', 'projection'],
    needAlphaBlending: true
  });
  mat.alphaMode = Constants.ALPHA_ADD;
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  return mat;
}

export function createGalaxyField(scene, name, parent, items) {
  const mesh = createSpriteCloud(scene, name, parent, items);
  mesh.material.dispose();
  mesh.material = galaxyMaterial(scene, `${name}_gal`);
  return mesh;
}

const GALAXY_TINTS = ['#9cc4ff', '#b9d3ff', '#ffd9a0', '#ffc27a', '#d8b4fe'];

/* ---------- Teia cósmica: matéria empurrada para fora dos vazios ---------- */
/**
 * Sorteia centros de vazios e desloca cada partícula para longe do vazio mais próximo,
 * até as paredes e arestas entre eles (como nas simulações de estrutura em grande escala).
 * A cor e o tamanho vêm da densidade local: filamentos violeta, nós dourados.
 */
const webCache = new Map();

export function createCosmicWeb(scene, name, parent, options) {
  const { dust, gas, galaxies } = cosmicWebData(options);
  createSpriteCloud(scene, `${name}_gas`, parent, gas, true);
  createSpriteCloud(scene, `${name}_dust`, parent, dust);
  createGalaxyField(scene, `${name}_galaxies`, parent, galaxies);
}

/** Calcula (uma única vez por configuração) as partículas da teia; pode ser chamado em tempo ocioso. */
export function cosmicWebData({ radius = 5.2, voids = 46, count = 20000, boost = 1 } = {}) {
  const cacheKey = `${radius}|${voids}|${count}|${boost}`;
  if (webCache.has(cacheKey)) return webCache.get(cacheKey);
  const centers = [];
  for (let tries = 0; centers.length < voids && tries < 6000; tries++) {
    const q = new Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).scale(radius * 1.25);
    if (centers.every((v) => Vector3.Distance(v, q) > radius * 0.36)) centers.push(q);
  }
  // Aritmética direta (sem criar vetores) para a troca de cena não engasgar
  const C = new Float64Array(centers.length * 3);
  centers.forEach((v, i) => { C[i * 3] = v.x; C[i * 3 + 1] = v.y; C[i * 3 + 2] = v.z; });
  let a = 0, b = 0, da = 0, db = 0, dc = 0;
  const nearest = (x, y, z) => {
    da = db = dc = Infinity;
    for (let i = 0; i < C.length; i += 3) {
      const dx = x - C[i], dy = y - C[i + 1], dz = z - C[i + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < da) { dc = db; db = da; b = a; da = d; a = i; }
      else if (d < db) { dc = db; db = d; b = i; }
      else if (d < dc) dc = d;
    }
    da = Math.sqrt(da); db = Math.sqrt(db); dc = Math.sqrt(dc);
  };

  const points = [];
  while (points.length < count) {
    let x = rand(-1, 1), y = rand(-1, 1), z = rand(-1, 1);
    if (x * x + y * y + z * z > 1) continue;
    x *= radius; y *= radius; z *= radius;
    const pull = Math.random() < 0.9 ? rand(0.82, 1) : rand(0.3, 0.7);
    for (let it = 0; it < 3; it++) {
      // afasta do vazio mais próximo (até a parede)...
      nearest(x, y, z);
      let ux = x - C[a], uy = y - C[a + 1], uz = z - C[a + 2];
      let k = ((db - da) * 0.55 * pull) / (Math.hypot(ux, uy, uz) || 1);
      x += ux * k; y += uy * k; z += uz * k;
      // ...e, dentro da parede, até a aresta entre três vazios
      nearest(x, y, z);
      let ax = C[b] - C[a], ay = C[b + 1] - C[a + 1], az = C[b + 2] - C[a + 2];
      const len = Math.hypot(ax, ay, az) || 1;
      ax /= len; ay /= len; az /= len;
      ux = x - (C[a] + C[b]) / 2; uy = y - (C[a + 1] + C[b + 1]) / 2; uz = z - (C[a + 2] + C[b + 2]) / 2;
      const along = ux * ax + uy * ay + uz * az;
      ux -= ax * along; uy -= ay * along; uz -= az * along;
      k = ((dc - (da + db) / 2) * 0.6 * pull) / (Math.hypot(ux, uy, uz) || 1);
      x += ux * k; y += uy * k; z += uz * k;
    }
    const spread = Math.random() < 0.68 ? 0.08 : 0.3; // miolo denso e halo difuso
    x += gauss() * spread; y += gauss() * spread; z += gauss() * spread;
    // campo suave de distorção: curva os filamentos para não parecerem arestas retas
    const wx = x + 0.34 * Math.sin(y * 1.35 + z * 0.6) + 0.14 * Math.sin(z * 3.1 + 1.7);
    const wy = y + 0.34 * Math.sin(z * 1.2 + wx * 0.7 + 2.1) + 0.14 * Math.sin(wx * 2.9);
    const wz = z + 0.34 * Math.sin(wx * 1.45 + wy * 0.5 + 4.2) + 0.14 * Math.sin(wy * 3.3 + 0.6);
    if (Math.hypot(wx, wy, wz) < radius * 1.08) points.push(new Vector3(wx, wy, wz));
  }

  const cell = radius / 17;
  const key = (p) => `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)},${Math.floor(p.z / cell)}`;
  const bins = new Map();
  points.forEach((p) => bins.set(key(p), (bins.get(key(p)) || 0) + 1));
  const sorted = points.map((p) => bins.get(key(p))).sort((x, y) => x - y);
  const q = (f) => sorted[Math.floor(f * (sorted.length - 1))];
  const mid = q(0.55), high = q(0.9), peak = q(0.975);

  const dust = [], gas = [], galaxies = [];
  points.forEach((pos) => {
    const n = bins.get(key(pos));
    if (n >= peak) {
      dust.push({ pos, color: col(pick(['#ffe0a8', '#ffc680', '#fff3d6']), rand(0.3, 0.6)), size: rand(0.045, 0.1) });
      if (Math.random() < 0.07) galaxies.push({ pos, color: col(pick(GALAXY_TINTS), 0.95), size: rand(0.2, 0.46) });
      if (Math.random() < 0.016) gas.push({ pos, color: col('#e8a45a', 0.08), size: rand(0.6, 1.1) });
    } else if (n >= high) {
      dust.push({ pos, color: col(pick(['#c9a7ff', '#a9b8ff', '#e2c8ff']), rand(0.3, 0.6)), size: rand(0.035, 0.085) });
      if (Math.random() < 0.02) galaxies.push({ pos, color: col(pick(GALAXY_TINTS), 0.85), size: rand(0.14, 0.28) });
      if (Math.random() < 0.02) gas.push({ pos, color: col('#6b4fd8', 0.055), size: rand(0.5, 1.0) });
    } else {
      dust.push({ pos, color: col(n >= mid ? '#7a5fe0' : '#3f56b8', n >= mid ? rand(0.3, 0.55) : rand(0.14, 0.3)), size: rand(0.028, 0.065) });
    }
  });

  dust.forEach((d) => { d.color.a = Math.min(1, d.color.a * 1.45 * boost); d.size *= 1.15 * boost; });
  gas.forEach((g) => { g.color.a *= 1.35; });

  const data = { dust, gas, galaxies };
  webCache.set(cacheKey, data);
  return data;
}

/* ---------- Energia escura: galáxias se afastam cada vez mais depressa e avermelham ---------- */
Effect.ShadersStore.cosmosHubbleVertexShader = `
  precision highp float;
  attribute vec3 position; // direção
  attribute vec2 uv;
  attribute vec2 uv2;      // x = tamanho, y = fase e orientação
  attribute vec4 color;
  uniform mat4 world;
  uniform mat4 view;
  uniform mat4 projection;
  uniform float time;
  varying vec2 vUV;
  varying vec4 vColor;
  varying float vSeed;
  void main() {
    float life = fract(uv2.y / 6.2831853 + time * 0.055);
    float r = 0.55 * exp(life * 2.5); // expansão exponencial
    vec4 center = view * world * vec4(position * r, 1.0);
    vec2 c = uv - 0.5;
    float a = uv2.y;
    c = mat2(cos(a), sin(a), -sin(a), cos(a)) * c;
    center.xy += c * uv2.x * (0.45 + life * 0.9) * length(world[0].xyz);
    vUV = uv;
    vSeed = uv2.y;
    vColor = vec4(mix(color.rgb, vec3(1.0, 0.32, 0.18), smoothstep(0.35, 1.0, life)),
                  color.a * smoothstep(0.0, 0.16, life) * (1.0 - smoothstep(0.72, 1.0, life)));
    gl_Position = projection * center;
  }
`;

function animateTime(scene, mesh, mat) {
  let t = 0;
  const obs = scene.onBeforeRenderObservable.add(() => {
    t += Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);
    mat.setFloat('time', t);
  });
  mesh.onDisposeObservable.add(() => scene.onBeforeRenderObservable.remove(obs));
}

export function createHubbleFlow(scene, name, parent, count = 520) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const dir = new Vector3(gauss(), gauss(), gauss()).normalize();
    items.push({ pos: dir.scale(rand(0.8, 1.2)), color: col(pick(['#9cc4ff', '#cfe0ff', '#b9a0ff']), 0.95), size: rand(0.18, 0.62) });
  }
  const mesh = createSpriteCloud(scene, name, parent, items);
  mesh.material.dispose();
  const mat = new ShaderMaterial(`${name}_mat`, scene, { vertex: 'cosmosHubble', fragment: 'cosmosGalaxy' }, {
    attributes: ['position', 'uv', 'uv2', 'color'],
    uniforms: ['world', 'view', 'projection', 'time'],
    needAlphaBlending: true
  });
  mat.alphaMode = Constants.ALPHA_ADD;
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mesh.material = mat;
  animateTime(scene, mesh, mat);
  return mesh;
}

/* ---------- Esfera da radiação cósmica de fundo (flutuações de temperatura) ---------- */
Effect.ShadersStore.cosmosCmbVertexShader = `
  precision highp float;
  attribute vec3 position;
  attribute vec3 normal;
  uniform mat4 world;
  uniform mat4 worldViewProjection;
  uniform vec3 eye;
  varying vec3 vDir;
  varying float vFacing;
  void main() {
    vec3 wp = (world * vec4(position, 1.0)).xyz;
    vec3 n = normalize(mat3(world) * normal);
    vFacing = dot(n, normalize(eye - wp));
    vDir = normalize(position);
    gl_Position = worldViewProjection * vec4(position, 1.0);
  }
`;
Effect.ShadersStore.cosmosCmbFragmentShader = `
  precision highp float;
  varying vec3 vDir;
  varying float vFacing;
  ${NOISE}
  void main() {
    float n = fbm(vDir * 9.0) * 0.65 + fbm(vDir * 23.0) * 0.35;
    float t = smoothstep(0.34, 0.62, n);
    vec3 c = mix(vec3(0.05, 0.16, 0.55), vec3(0.1, 0.55, 0.65), smoothstep(0.0, 0.45, t));
    c = mix(c, vec3(1.0, 0.72, 0.25), smoothstep(0.55, 0.9, t));
    c = mix(c, vec3(0.9, 0.22, 0.08), smoothstep(0.88, 1.0, t));
    float rim = pow(1.0 - abs(vFacing), 2.0);
    float a = vFacing < 0.0 ? 0.2 : 0.02 + rim * 0.75; // fundo visível, frente transparente
    gl_FragColor = vec4(c, a);
  }
`;

export function createCmbSphere(scene, name, parent, diameter) {
  const mesh = MeshBuilder.CreateSphere(name, { diameter, segments: 48 }, scene);
  const mat = new ShaderMaterial(`${name}_mat`, scene, 'cosmosCmb', {
    attributes: ['position', 'normal'],
    uniforms: ['world', 'worldViewProjection', 'eye'],
    needAlphaBlending: true
  });
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mesh.material = mat;
  mesh.parent = parent;
  mesh.isPickable = false;
  const obs = scene.onBeforeRenderObservable.add(() => mat.setVector3('eye', scene.activeCamera.globalPosition));
  mesh.onDisposeObservable.add(() => scene.onBeforeRenderObservable.remove(obs));
  return mesh;
}

/* ---------- Superfície estelar: granulação em convecção, manchas e escurecimento de borda ---------- */
Effect.ShadersStore.cosmosStarVertexShader = `
  precision highp float;
  attribute vec3 position;
  attribute vec3 normal;
  uniform mat4 world;
  uniform mat4 worldViewProjection;
  uniform vec3 eye;
  varying vec3 vPos;
  varying float vMu;
  void main() {
    vec3 wp = (world * vec4(position, 1.0)).xyz;
    vMu = dot(normalize(mat3(world) * normal), normalize(eye - wp));
    vPos = normalize(position);
    gl_Position = worldViewProjection * vec4(position, 1.0);
  }
`;
Effect.ShadersStore.cosmosStarFragmentShader = `
  precision highp float;
  varying vec3 vPos;
  varying float vMu;
  uniform float time;
  uniform float cells;
  uniform float spots;
  uniform vec3 base;
  uniform vec3 dark;
  uniform vec3 hot;
  ${NOISE}
  void main() {
    vec3 p = vPos * cells;
    float warp = fbm(p * 0.6 + time * 0.09);
    float g = fbm(p + warp * 1.9 - time * 0.13);
    float fine = noise(p * 3.4 + time * 0.5);
    float heat = smoothstep(0.28, 0.72, g) * 0.82 + fine * 0.18;
    vec3 c = mix(dark, base, smoothstep(0.05, 0.55, heat));
    c = mix(c, hot, smoothstep(0.55, 0.98, heat));
    float spot = smoothstep(0.64, 0.74, fbm(vPos * 2.3 + 3.7 + time * 0.008)) * spots;
    c = mix(c, dark * 0.35, spot);
    float mu = clamp(vMu, 0.0, 1.0);
    c *= 0.38 + 0.78 * pow(mu, 0.55);                    // escurecimento de borda
    c += base * pow(1.0 - mu, 3.0) * 0.55;               // cromosfera
    gl_FragColor = vec4(c, 1.0);
  }
`;
Effect.ShadersStore.cosmosCoronaVertexShader = `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 world;
  uniform mat4 view;
  uniform mat4 projection;
  uniform float size;
  varying vec2 vUV;
  void main() {
    vec4 center = view * world * vec4(0.0, 0.0, 0.0, 1.0);
    center.xy += (uv - 0.5) * size * length(world[0].xyz);
    vUV = uv;
    gl_Position = projection * center;
  }
`;
Effect.ShadersStore.cosmosCoronaFragmentShader = `
  precision highp float;
  varying vec2 vUV;
  uniform float time;
  uniform vec3 base;
  uniform float activity;
  ${NOISE}
  void main() {
    vec2 p = (vUV - 0.5) * 2.0;
    float r = length(p) * 2.1; // 1.0 = borda da estrela
    if (r > 2.1 || r < 0.93) discard;
    vec2 d = p / max(length(p), 1e-4);
    float flame = fbm(vec3(d * 5.0, r * 2.2 - time * 0.35));
    float wisps = fbm(vec3(d * 11.0 + 4.0, r * 4.0 - time * 0.6));
    float halo = exp(-(r - 1.0) * 4.2);
    float rays = smoothstep(0.4, 0.8, flame) * exp(-(r - 1.0) * 2.2);
    float prom = smoothstep(0.62, 0.82, wisps) * exp(-(r - 1.0) * 6.5);
    float a = (halo * 0.62 + (rays * 0.55 + prom * 0.9) * activity) * smoothstep(0.93, 1.0, r) * smoothstep(2.1, 1.5, r);
    gl_FragColor = vec4(mix(base, vec3(1.0), halo * 0.3), a);
  }
`;

const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;

export function createStarBody(scene, name, diameter, hexColor, parent, { cells, spots, activity } = {}) {
  const base = Color3.FromHexString(hexColor);
  // estrelas frias são mais escuras; as quentes tendem ao branco no centro das células
  const white = new Color3(1, 1, 0.96);
  const hot = Color3.Lerp(base, white, 0.45 + lum(base) * 0.4).scale(1.08);
  const dark = new Color3(base.r * 0.62, base.g * 0.36, base.b * (base.b > base.r ? 0.8 : 0.28));

  const star = MeshBuilder.CreateSphere(name, { diameter, segments: 48 }, scene);
  const mat = new ShaderMaterial(`${name}_surf`, scene, 'cosmosStar', {
    attributes: ['position', 'normal'],
    uniforms: ['world', 'worldViewProjection', 'eye', 'time', 'cells', 'spots', 'base', 'dark', 'hot']
  });
  mat.setFloat('cells', cells ?? 3.5 + diameter * 2.6);
  mat.setFloat('spots', spots ?? 0.75);
  mat.setColor3('base', base);
  mat.setColor3('dark', dark);
  mat.setColor3('hot', hot);
  star.material = mat;
  star.parent = parent;

  const corona = MeshBuilder.CreatePlane(`${name}_corona`, { size: 1 }, scene);
  const cmat = new ShaderMaterial(`${name}_coronaMat`, scene, 'cosmosCorona', {
    attributes: ['position', 'uv'],
    uniforms: ['world', 'view', 'projection', 'size', 'time', 'base', 'activity'],
    needAlphaBlending: true
  });
  cmat.alphaMode = Constants.ALPHA_ADD;
  cmat.backFaceCulling = false;
  cmat.disableDepthWrite = true;
  cmat.setFloat('size', diameter * 2.1);
  cmat.setFloat('activity', activity ?? 1);
  cmat.setColor3('base', base);
  corona.material = cmat;
  corona.parent = star;
  corona.isPickable = false;
  corona.alwaysSelectAsActiveMesh = true;

  scene.effectLayers?.forEach((layer) => {
    layer.addExcludedMesh?.(star);
    layer.addExcludedMesh?.(corona);
  });

  let time = rand(0, 40);
  const obs = scene.onBeforeRenderObservable.add(() => {
    time += Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);
    mat.setFloat('time', time);
    cmat.setFloat('time', time);
    if (scene.activeCamera) mat.setVector3('eye', scene.activeCamera.globalPosition);
  });
  star.onDisposeObservable.add(() => scene.onBeforeRenderObservable.remove(obs));
  return { mesh: star, corona };
}

/* ---------- Rótulo de texto sempre voltado para a câmera ---------- */
export function createLabel(scene, name, text, parent, height = 0.34) {
  const probe = document.createElement('canvas').getContext('2d');
  const font = '600 40px Inter, system-ui, sans-serif';
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 44;
  const tex = new DynamicTexture(name, { width: w, height: 68 }, scene, true);
  tex.hasAlpha = true;
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, 68);
  ctx.fillStyle = 'rgba(6, 10, 26, 0.78)';
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect?.(2, 2, w - 4, 64, 30);
  ctx.fill();
  ctx.stroke();
  ctx.font = font;
  ctx.fillStyle = '#f4f7ff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, 36);
  tex.update();
  const h = height * 1.45;
  const plane = MeshBuilder.CreatePlane(name, { width: (h * w) / 68, height: h }, scene);
  const mat = new StandardMaterial(`${name}_mat`, scene);
  mat.emissiveTexture = tex;
  mat.opacityTexture = tex;
  mat.disableLighting = true;
  mat.disableDepthWrite = true;
  plane.material = mat;
  plane.billboardMode = Mesh.BILLBOARDMODE_ALL;
  plane.renderingGroupId = 1;
  plane.parent = parent;
  plane.isPickable = false;
  scene.effectLayers?.forEach((layer) => layer.addExcludedMesh?.(plane));
  return plane;
}
