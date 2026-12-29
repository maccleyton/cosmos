/**
 * Efeitos 3D compartilhados pelo jogo e pelos laboratórios do portal:
 * céu nebular procedural, nuvens volumétricas, nuvens de estrelas, rochas irregulares.
 */
import {
  MeshBuilder,
  StandardMaterial,
  ShaderMaterial,
  Effect,
  Color3,
  Color4,
  Vector3,
  Mesh,
  Constants,
  VertexBuffer,
  VertexData
} from '@babylonjs/core';

const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- Céu nebular ---------- */
Effect.ShadersStore.cosmosSkyVertexShader = `
  precision highp float;
  attribute vec3 position;
  uniform mat4 worldViewProjection;
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = worldViewProjection * vec4(position, 1.0);
  }
`;
Effect.ShadersStore.cosmosSkyFragmentShader = `
  precision highp float;
  varying vec3 vDir;
  uniform float time;
  uniform vec3 tint;
  uniform float strength;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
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
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return v;
  }
  void main() {
    vec3 d = normalize(vDir);
    float t = time * 0.008;
    float warp = fbm(d * 2.2 + t);
    float cloud = fbm(d * 3.1 + warp * 1.6 - t);
    float band = exp(-pow(d.y * 2.4 + (warp - 0.5) * 1.3, 2.0));
    vec3 base = vec3(0.006, 0.010, 0.026);
    vec3 neb = mix(tint, vec3(0.16, 0.24, 0.55), smoothstep(0.35, 0.7, warp));
    float dens = smoothstep(0.42, 0.82, cloud);
    vec3 col = base + neb * dens * (0.10 + 0.22 * band) * strength;
    // Estrelas distantes com cintilação
    vec3 cell = floor(d * 190.0);
    float h = hash(cell);
    if (h > 0.9935) {
      float r = length(fract(d * 190.0) - 0.5);
      float tw = 0.65 + 0.35 * sin(time * 1.7 + h * 900.0);
      col += vec3(0.9, 0.93, 1.0) * smoothstep(0.55, 0.0, r) * tw * 0.7 * strength;
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createNebulaSky(scene, glowLayer, tintHex = '#5b3aa8') {
  const sky = MeshBuilder.CreateSphere('nebulaSky', { diameter: 400, segments: 24, sideOrientation: 1 }, scene);
  const mat = new ShaderMaterial('nebulaSkyMat', scene, 'cosmosSky', {
    attributes: ['position'],
    uniforms: ['worldViewProjection', 'time', 'tint', 'strength']
  });
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mat.setFloat('strength', 1);
  mat.setColor3('tint', Color3.FromHexString(tintHex));
  sky.material = mat;
  sky.infiniteDistance = true;
  sky.isPickable = false;
  if (glowLayer) glowLayer.addExcludedMesh(sky);

  let time = 0;
  const current = Color3.FromHexString(tintHex);
  const target = current.clone();
  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);
    time += dt;
    Color3.LerpToRef(current, target, Math.min(1, dt * 1.6), current);
    mat.setFloat('time', time);
    mat.setColor3('tint', current);
  });
  return {
    mesh: sky,
    setTint(hex) { target.copyFrom(Color3.FromHexString(hex)); },
    setVisible(v) { sky.setEnabled(v); }
  };
}

/* ---------- Sprites 3D fixos: seguem posição, rotação e escala do nó pai ---------- */
Effect.ShadersStore.cosmosSpriteVertexShader = `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  attribute vec2 uv2;
  attribute vec4 color;
  uniform mat4 world;
  uniform mat4 view;
  uniform mat4 projection;
  varying vec2 vUV;
  varying vec4 vColor;
  varying float vSeed;
  void main() {
    vec4 center = view * world * vec4(position, 1.0);
    float scale = length(world[0].xyz);
    float a = uv2.y;
    vec2 c = uv - 0.5;
    c = mat2(cos(a), sin(a), -sin(a), cos(a)) * c;
    center.xy += c * uv2.x * scale;
    vUV = uv;
    vColor = color;
    vSeed = a;
    gl_Position = projection * center;
  }
`;
Effect.ShadersStore.cosmosSpriteFragmentShader = `
  precision highp float;
  varying vec2 vUV;
  varying vec4 vColor;
  varying float vSeed;
  uniform float puff;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  void main() {
    float d = length(vUV - 0.5) * 2.0;
    if (d > 1.0) discard;
    float a = pow(1.0 - d, puff > 0.5 ? 1.4 : 1.8);
    if (puff > 0.5) {
      vec2 q = vUV * 3.5 + vSeed * 4.0;
      float n = noise(q) * 0.65 + noise(q * 2.3) * 0.35;
      a *= smoothstep(0.18, 0.85, n) * 1.7;
    } else {
      a *= 1.6;
    }
    gl_FragColor = vec4(vColor.rgb, vColor.a * a);
  }
`;

function staticCloud(scene, name, parent, count, puff, place, size) {
  const positions = [], uvs = [], uv2s = [], colors = [], indices = [];
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = 0; i < count; i++) {
    const p = place(i);
    const s = p.size ?? rand(size[0], size[1]), angle = rand(0, Math.PI * 2);
    for (const [u, v] of corners) {
      positions.push(p.pos.x, p.pos.y, p.pos.z);
      uvs.push(u, v);
      uv2s.push(s, angle);
      colors.push(p.color.r, p.color.g, p.color.b, p.color.a);
    }
    const o = i * 4;
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const mesh = new Mesh(name, scene);
  const data = new VertexData();
  Object.assign(data, { positions, uvs, uvs2: uv2s, colors, indices });
  data.applyToMesh(mesh);

  const mat = new ShaderMaterial(`${name}_mat`, scene, 'cosmosSprite', {
    attributes: ['position', 'uv', 'uv2', 'color'],
    uniforms: ['world', 'view', 'projection', 'puff'],
    needAlphaBlending: true
  });
  mat.setFloat('puff', puff ? 1 : 0);
  mat.alphaMode = Constants.ALPHA_ADD;
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mesh.material = mat;
  mesh.hasVertexAlpha = true;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.parent = parent;
  return mesh;
}

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const rgba = (hex, a) => {
  const c = Color3.FromHexString(hex);
  return new Color4(c.r, c.g, c.b, a);
};

/** Sprites com posição, cor e tamanho próprios: items = [{ pos, color, size }] */
export function createSpriteCloud(scene, name, parent, items, puff = false) {
  return staticCloud(scene, name, parent, items.length, puff, (i) => items[i], [0.1, 0.1]);
}

/** Nuvem de gás volumétrica (nebulosas, nuvens moleculares, caudas) */
export function createNebulaPuff(scene, name, parent, { radius = 2, colors = ['#8b5cf6', '#38bdf8'], count = 70, alpha = 0.16, stretch = [1, 0.75, 1] } = {}) {
  return staticCloud(scene, name, parent, count, true, () => ({
    pos: new Vector3(gauss() * radius * stretch[0], gauss() * radius * stretch[1], gauss() * radius * stretch[2]),
    color: rgba(colors[Math.floor(Math.random() * colors.length)], alpha * rand(0.55, 1))
  }), [radius * 0.55, radius * 1.25]);
}

/** Galáxia espiral com milhares de estrelas e braços logarítmicos */
export function createSpiralGalaxy(scene, name, parent, { radius = 6, arms = 2, count = 3200 } = {}) {
  const inner = rgba('#ffe9b0', 0.9), outer = rgba('#6fa8ff', 0.85), knot = rgba('#ff7ab8', 0.9);
  return staticCloud(scene, name, parent, count, false, (i) => {
    const t = Math.pow(Math.random(), 0.8);
    const r = 0.25 + t * radius;
    const spread = 0.16 + (1 - t) * 0.5;
    const a = ((i % arms) / arms) * Math.PI * 2 + Math.log(r + 0.6) * 2.5 + gauss() * spread * 1.6;
    const color = Math.random() < 0.035 && t > 0.3 ? knot : Color4.Lerp(inner, outer, Math.min(1, t * 1.25));
    return {
      pos: new Vector3(Math.cos(a) * r + gauss() * 0.22, gauss() * (0.12 + (1 - t) * 0.45), Math.sin(a) * r + gauss() * 0.22),
      color
    };
  }, [0.06, 0.2]);
}

/** Rocha irregular com facetas (asteroides, núcleo de cometa, cinturões) */
export function createRock(scene, name, radius, parent, detail = 3, roughness = 0.34) {
  const mesh = MeshBuilder.CreateIcoSphere(name, { radius, subdivisions: detail, updatable: true }, scene);
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind);
  const seed = rand(1, 100);
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i] / radius, y = pos[i + 1] / radius, z = pos[i + 2] / radius;
    const n = Math.sin(x * 3.1 + seed) * Math.sin(y * 3.7 + seed * 2) * Math.sin(z * 2.9 + seed * 3)
      + 0.45 * Math.sin(x * 7.3 + seed) * Math.sin(y * 6.1) * Math.sin(z * 8.2 + seed);
    const k = 1 + n * roughness;
    pos[i] *= k; pos[i + 1] *= k; pos[i + 2] *= k;
  }
  const normals = [];
  VertexData.ComputeNormals(pos, mesh.getIndices(), normals);
  mesh.updateVerticesData(VertexBuffer.PositionKind, pos);
  mesh.updateVerticesData(VertexBuffer.NormalKind, normals);
  mesh.refreshBoundingInfo();
  mesh.parent = parent;
  return mesh;
}

/** Anel de onda de choque que expande e se dissipa uma única vez */
export function spawnShockwave(scene, position, hex = '#f5b942', maxScale = 9, duration = 0.9) {
  const ring = MeshBuilder.CreateTorus('shockFx', { diameter: 1, thickness: 0.035, tessellation: 72 }, scene);
  const mat = new StandardMaterial('shockFxMat', scene);
  mat.emissiveColor = Color3.FromHexString(hex);
  mat.disableLighting = true;
  ring.material = mat;
  ring.position.copyFrom(position);
  ring.rotation.x = rand(-0.5, 0.5);
  ring.isPickable = false;
  let t = 0;
  const obs = scene.onBeforeRenderObservable.add(() => {
    t += Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05) / duration;
    const e = 1 - Math.pow(1 - Math.min(1, t), 3);
    ring.scaling.setAll(0.4 + e * maxScale);
    mat.alpha = 0.85 * (1 - t);
    if (t >= 1) {
      scene.onBeforeRenderObservable.remove(obs);
      ring.dispose(false, true);
    }
  });
}

/* ---------- Jatos, caudas e vento: fluxo contínuo de sprites animado na GPU ---------- */
Effect.ShadersStore.cosmosStreamVertexShader = `
  precision highp float;
  attribute vec3 position; // direção * alcance
  attribute vec2 uv;
  attribute vec2 uv2;      // x = tamanho, y = fase
  attribute vec4 color;
  uniform mat4 world;
  uniform mat4 view;
  uniform mat4 projection;
  uniform float time;
  uniform float speed;
  varying vec2 vUV;
  varying vec4 vColor;
  void main() {
    float life = fract(time * speed + uv2.y);
    vec4 center = view * world * vec4(position * life, 1.0);
    center.xy += (uv - 0.5) * uv2.x * (0.55 + life * 1.1) * length(world[0].xyz);
    vUV = uv;
    vColor = vec4(color.rgb, color.a * smoothstep(0.0, 0.08, life) * (1.0 - life));
    gl_Position = projection * center;
  }
`;
Effect.ShadersStore.cosmosStreamFragmentShader = `
  precision highp float;
  varying vec2 vUV;
  varying vec4 vColor;
  void main() {
    float d = length(vUV - 0.5) * 2.0;
    if (d > 1.0) discard;
    gl_FragColor = vec4(vColor.rgb, vColor.a * pow(1.0 - d, 1.5) * 1.6);
  }
`;

export function createStream(scene, name, parent, { direction, spread = 0.1, length = 7, colors = ['#38bdf8'], count = 500, size = [0.12, 0.4], speed = 0.35, alpha = 0.75 } = {}) {
  const dir = direction.normalizeToNew();
  const mesh = staticCloud(scene, name, parent, count, false, () => ({
    pos: dir.add(new Vector3(gauss(), gauss(), gauss()).scale(spread * 2)).scale(length * rand(0.6, 1)),
    color: rgba(colors[Math.floor(Math.random() * colors.length)], alpha)
  }), size);
  // Fase aleatória por sprite (os 4 vértices compartilham a mesma)
  const uv2 = mesh.getVerticesData(VertexBuffer.UV2Kind);
  for (let i = 0; i < uv2.length; i += 8) {
    const phase = Math.random();
    for (let v = 0; v < 4; v++) uv2[i + v * 2 + 1] = phase;
  }
  mesh.setVerticesData(VertexBuffer.UV2Kind, uv2);
  mesh.material.dispose();
  const mat = new ShaderMaterial(`${name}_streamMat`, scene, 'cosmosStream', {
    attributes: ['position', 'uv', 'uv2', 'color'],
    uniforms: ['world', 'view', 'projection', 'time', 'speed'],
    needAlphaBlending: true
  });
  mat.alphaMode = Constants.ALPHA_ADD;
  mat.backFaceCulling = false;
  mat.disableDepthWrite = true;
  mat.setFloat('speed', speed);
  mesh.material = mat;
  let time = 0;
  const obs = scene.onBeforeRenderObservable.add(() => {
    time += Math.min(scene.getEngine().getDeltaTime() / 1000, 0.05);
    mat.setFloat('time', time);
  });
  mesh.onDisposeObservable.add(() => scene.onBeforeRenderObservable.remove(obs));
  return mesh;
}

/* ---------- Peças colecionáveis: cada uma é uma única malha (clique e visibilidade preservados) ---------- */
export function createMoleculeMesh(scene, name, size = 0.72) {
  const parts = [MeshBuilder.CreateSphere(`${name}_c`, { diameter: size * 0.95, segments: 18 }, scene)];
  const dirs = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]];
  dirs.forEach((d, i) => {
    const dir = Vector3.FromArray(d).normalize();
    const atom = MeshBuilder.CreateSphere(`${name}_a${i}`, { diameter: size * 0.55, segments: 14 }, scene);
    atom.position = dir.scale(size * 0.95);
    const bond = MeshBuilder.CreateTube(`${name}_b${i}`, { path: [Vector3.Zero(), atom.position], radius: size * 0.09, tessellation: 8 }, scene);
    parts.push(atom, bond);
  });
  const mesh = Mesh.MergeMeshes(parts, true, true);
  mesh.name = name;
  return mesh;
}

export function createRelicMesh(scene, name, size = 0.68) {
  const parts = [MeshBuilder.CreateSphere(`${name}_c`, { diameter: size * 0.9, segments: 20 }, scene)];
  [[0, 0], [Math.PI / 2, 0.5], [Math.PI / 3, -0.9]].forEach(([x, z], i) => {
    const ring = MeshBuilder.CreateTorus(`${name}_r${i}`, { diameter: size * (1.55 + i * 0.22), thickness: size * 0.07, tessellation: 48 }, scene);
    ring.rotation.set(x, 0, z);
    parts.push(ring);
  });
  const mesh = Mesh.MergeMeshes(parts, true, true);
  mesh.name = name;
  return mesh;
}
