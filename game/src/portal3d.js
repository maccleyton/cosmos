import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  Color3,
  Color4,
  HemisphericLight,
  DirectionalLight,
  PointLight,
  GlowLayer,
  DefaultRenderingPipeline,
  ImageProcessingConfiguration,
  MeshBuilder,
  Mesh,
  StandardMaterial,
  ParticleSystem,
  DynamicTexture,
  TransformNode
} from '@babylonjs/core';
import {
  createCelestialMaterial,
  createAtmosphereShell,
  createRadialDiskMesh,
  buildLivingStar,
  buildLivingEarth
} from './core/ProceduralMaterials.js';
import { createCosmicWeb, cosmicWebData, createGalaxyField, createHubbleFlow, createCmbSphere, createLabel } from './core/Cosmic.js';
import { createSpriteCloud, createNebulaSky, createNebulaPuff, createSpiralGalaxy, createRock, createStream, spawnShockwave } from './core/Fx.js';

function makeGlowTex(scene, name) {
  const tex = new DynamicTexture(name, 128, scene, false);
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(255,244,210,0.82)');
  g.addColorStop(0.68, 'rgba(150,200,255,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  tex.update();
  tex.hasAlpha = true;
  return tex;
}

class MiniStage3D {
  constructor(canvas, radius = 14) {
    this.canvas = canvas;
    this.engine = new Engine(canvas, true, { antialias: true, preserveDrawingBuffer: false });
    this.scene = new Scene(this.engine);
    this.scene.clearColor = new Color4(0.015, 0.022, 0.052, 1);

    this.camera = new ArcRotateCamera('cam', -Math.PI / 2, Math.PI / 2.38, radius, Vector3.Zero(), this.scene);
    this.camera.attachControl(canvas, true);
    this.camera.lowerRadiusLimit = 5;
    this.camera.upperRadiusLimit = 34;
    this.camera.wheelDeltaPercentage = 0.02;
    this.camera.panningSensibility = 0;

    // Iluminação 3D cinematográfica de 3 pontos (Key solar + Fill suave + Rim azul)
    const hemi = new HemisphericLight('hemi', new Vector3(0, 1, 0), this.scene);
    hemi.intensity = 0.26;
    hemi.groundColor = new Color3(0.02, 0.03, 0.08);

    const sunKey = new DirectionalLight('sunKey', new Vector3(-0.75, -0.45, 0.55), this.scene);
    sunKey.intensity = 2.3;
    sunKey.diffuse = new Color3(1.0, 0.95, 0.86);

    this.light = new PointLight('rimLight', new Vector3(12, 6, -12), this.scene);
    this.light.intensity = 1.1;
    this.light.diffuse = new Color3(0.45, 0.75, 1.0);

    this.glow = new GlowLayer('glow', this.scene, { mainTextureFixedSize: 256, blurKernelSize: 42 });
    this.glow.intensity = 0.5;

    try {
      this.pipeline = new DefaultRenderingPipeline('stageHDR', true, this.scene, [this.camera]);
      this.pipeline.fxaaEnabled = true;
      this.pipeline.bloomEnabled = true;
      this.pipeline.bloomThreshold = 0.76;
      this.pipeline.bloomWeight = 0.32;
      this.pipeline.bloomKernel = 48;
      this.pipeline.imageProcessingEnabled = true;
      this.pipeline.imageProcessing.toneMappingEnabled = true;
      this.pipeline.imageProcessing.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
      this.pipeline.imageProcessing.contrast = 1.15;
      this.pipeline.imageProcessing.exposure = 1.06;
    } catch {
      // Fallback gracioso em GPUs mobile antigas
    }

    this.tex = makeGlowTex(this.scene, 'ptex');
    this.sky = createNebulaSky(this.scene, this.glow, '#4c2f9e');

    // Fundo estelar 3D interno para profundidade e paralaxe real ao orbitar!
    const bgStars = new ParticleSystem('stageStars', 320, this.scene);
    bgStars.particleTexture = this.tex;
    bgStars.emitter = Vector3.Zero();
    bgStars.createSphereEmitter(26, 0.35);
    bgStars.minSize = 0.06;
    bgStars.maxSize = 0.22;
    bgStars.minLifeTime = 9999;
    bgStars.maxLifeTime = 9999;
    bgStars.emitRate = 0;
    bgStars.manualEmitCount = 280;
    bgStars.minEmitPower = 0;
    bgStars.maxEmitPower = 0;
    bgStars.color1 = new Color4(0.95, 0.9, 0.78, 0.85);
    bgStars.color2 = new Color4(0.55, 0.82, 1.0, 0.8);
    bgStars.blendMode = ParticleSystem.BLENDMODE_ADD;
    bgStars.start();
    this.root = null;
    this.particles = [];
    this.updater = null;
    this.elapsed = 0;
    this.visible = true;

    const io = new IntersectionObserver((entries) => {
      this.visible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.02 });
    io.observe(canvas);

    this.engine.runRenderLoop(() => {
      if (!this.visible) return;
      const dt = Math.min(this.engine.getDeltaTime() / 1000, 0.05);
      this.elapsed += dt;
      this.camera.alpha += dt * 0.14;
      if (this.root && this.intro < 1) {
        this.intro = Math.min(1, this.intro + dt / 0.8);
        const k = this.intro - 1;
        this.root.scaling.setAll(Math.max(0.02, 1 + 2.3 * k * k * k + 1.3 * k * k));
      }
      if (this.updater) this.updater(dt, this.elapsed);
      this.scene.render();
    });

    window.addEventListener('resize', () => this.engine.resize());
  }

  clear() {
    this.updater = null;
    this.particles.forEach((p) => p.dispose(false)); // false: a textura é compartilhada pelo palco
    this.particles = [];
    if (this.root) {
      this.root.getChildMeshes(false).forEach((m) => {
        if (m.material) m.material.dispose(false, true);
        m.dispose();
      });
      this.root.dispose();
    }
    this.root = new TransformNode('stageRoot', this.scene);
    this.intro = 0;
    this.camera.target = Vector3.Zero();
  }

  ring(name, r, hex, thickness = 0.04, alpha = 0.55, parent = this.root) {
    const t = MeshBuilder.CreateTorus(name, { diameter: r * 2, thickness, tessellation: 64 }, this.scene);
    const m = new StandardMaterial(name + '_m', this.scene);
    const c = Color3.FromHexString(hex);
    m.emissiveColor = c;
    m.diffuseColor = c;
    m.alpha = alpha;
    m.disableLighting = true;
    t.material = m;
    t.parent = parent;
    return t;
  }

  mat(name, hex, alpha = 1, wireframe = false) {
    const m = new StandardMaterial(name, this.scene);
    const c = Color3.FromHexString(hex);
    m.emissiveColor = wireframe ? c.scale(0.85) : c.scale(0.32);
    m.diffuseColor = c;
    m.specularColor = new Color3(0.45, 0.45, 0.45);
    m.specularPower = 28;
    m.alpha = alpha;
    m.wireframe = wireframe;
    return m;
  }

  celestial(name, kind, hex, map) {
    return createCelestialMaterial(this.scene, name, kind, hex, map);
  }

  /** Esfera incandescente com halo (núcleos de explosões e objetos compactos). */
  glowOrb(name, diameter, hex, halo = 1.35, parent = this.root) {
    const orb = MeshBuilder.CreateSphere(name, { diameter, segments: 28 }, this.scene);
    const m = new StandardMaterial(`${name}_m`, this.scene);
    m.emissiveColor = Color3.FromHexString(hex);
    m.disableLighting = true;
    orb.material = m;
    orb.parent = parent;
    createAtmosphereShell(this.scene, `${name}_halo`, diameter * halo, hex, orb, 2.0, 1.1);
    return orb;
  }

  blackHole(name, diameter, lensHex = '#fef08a') {
    const bh = MeshBuilder.CreateSphere(name, { diameter, segments: 36 }, this.scene);
    const m = new StandardMaterial(`${name}_m`, this.scene);
    m.diffuseColor = Color3.Black();
    m.specularColor = Color3.Black();
    bh.material = m;
    bh.parent = this.root;
    createAtmosphereShell(this.scene, `${name}_lens`, diameter * 1.09, lensHex, bh, 4.0, 1.35);
    return bh;
  }

  ps(name, count, color1, color2, emitRate = 140, radius = 3.5, power = 1.2) {
    const p = new ParticleSystem(name, count, this.scene);
    p.particleTexture = this.tex;
    p.emitter = Vector3.Zero();
    p.createSphereEmitter(radius);
    p.color1 = color1;
    p.color2 = color2;
    p.colorDead = new Color4(0.1, 0.1, 0.25, 0);
    p.minSize = 0.09;
    p.maxSize = 0.3;
    p.minLifeTime = 0.9;
    p.maxLifeTime = 2.2;
    p.emitRate = emitRate;
    p.minEmitPower = power * 0.35;
    p.maxEmitPower = power;
    p.blendMode = ParticleSystem.BLENDMODE_ADD;
    p.start();
    this.particles.push(p);
    return p;
  }
}

/* ============================================================================
   1. ESTRUTURAS DO UNIVERSO (13,8 bi | 93 bi al | ~2 tri)
   ============================================================================ */
const OBSERVABLE_WEB = { radius: 4.5, voids: 40, count: 14000, boost: 1.2 };

export function mountStructuresStage(canvas) {
  const stage = new MiniStage3D(canvas, 15.5);
  // prepara as teias enquanto o navegador está ocioso, para a primeira troca ser imediata
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
  idle(() => { cosmicWebData(); idle(() => cosmicWebData(OBSERVABLE_WEB)); });

  function show(mode) {
    stage.clear();
    const { scene, root } = stage;

    const faceCamera = (offset = 0) => { root.rotation.y = -stage.camera.alpha - Math.PI / 2 + offset; };

    if (mode === 'age') {
      // Linha do tempo em forma de funil: Big Bang → fundo de micro-ondas → primeiras estrelas → galáxias
      stage.camera.radius = 15;
      const width = (t) => 0.12 + 2.4 * (1 - Math.exp(-t * 9)) + 1.5 * Math.pow(Math.max(0, t - 0.55) / 0.45, 2);
      const X = (t) => (t - 0.5) * 11.5;
      const grid = [];
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        grid.push(Array.from({ length: 70 }, (_, n) => {
          const t = n / 69;
          return new Vector3(X(t), Math.cos(a) * width(t), Math.sin(a) * width(t));
        }));
      }
      for (let n = 1; n <= 11; n++) {
        const t = n / 11;
        grid.push(Array.from({ length: 49 }, (_, k) => {
          const a = (k / 48) * Math.PI * 2;
          return new Vector3(X(t), Math.cos(a) * width(t), Math.sin(a) * width(t));
        }));
      }
      const lines = MeshBuilder.CreateLineSystem('ageGrid', { lines: grid }, scene);
      lines.color = Color3.FromHexString('#5b7bd6');
      lines.alpha = 0.22;
      lines.parent = root;

      const cmb = [], matter = [], galaxies = [];
      const inSlice = (t, fill = 0.95) => {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * width(t) * fill;
        return new Vector3(X(t) + (Math.random() - 0.5) * 0.12, Math.cos(a) * r, Math.sin(a) * r);
      };
      const tone = (hex, a) => Color4.FromColor3(Color3.FromHexString(hex), a);
      for (let i = 0; i < 900; i++) {
        const hex = ['#ffb347', '#ff7a3d', '#ffd27a', '#3fb8c9'][Math.floor(Math.random() * 4)];
        cmb.push({ pos: inSlice(0.14), color: tone(hex, 0.55), size: 0.07 + Math.random() * 0.13 });
      }
      for (let i = 0; i < 1800; i++) {
        const t = 0.17 + Math.random() * 0.83;
        matter.push({ pos: inSlice(t), color: tone(t < 0.34 ? '#7a4fd0' : '#8fb4ff', t < 0.34 ? 0.16 : 0.55), size: 0.035 + Math.random() * (t < 0.34 ? 0.3 : 0.07) });
      }
      for (let i = 0; i < 230; i++) {
        const t = 0.38 + Math.pow(Math.random(), 0.7) * 0.62;
        const hex = ['#9cc4ff', '#ffd9a0', '#d8b4fe'][Math.floor(Math.random() * 3)];
        galaxies.push({ pos: inSlice(t), color: tone(hex, 0.95), size: 0.12 + t * t * 0.42 * Math.random() + 0.06 });
      }
      createSpriteCloud(scene, 'ageCmb', root, cmb);
      createSpriteCloud(scene, 'ageMatter', root, matter);
      createGalaxyField(scene, 'ageGalaxies', root, galaxies);
      const flash = createSpriteCloud(scene, 'bang', root, [
        { pos: new Vector3(X(0), 0, 0), color: new Color4(1, 0.85, 0.55, 0.85), size: 2.2 },
        { pos: new Vector3(X(0), 0, 0), color: new Color4(1, 1, 0.95, 1), size: 0.8 }
      ]);
      [['Big Bang', 0.0, -2.7], ['380 mil anos', 0.17, 3.1], ['1ªs estrelas', 0.42, -3.25], ['Hoje: 13,8 bi', 0.9, 4.55]]
        .forEach(([text, t, y], i) => { createLabel(scene, `ageLbl${i}`, text, root, 0.36).position.set(X(t), y, 0); });

      stage.updater = (dt, el) => {
        faceCamera(Math.sin(el * 0.28) * 0.42 - 0.18);
        flash.visibility = 0.85 + Math.sin(el * 6) * 0.15;
      };
    } else if (mode === 'diameter') {
      // Universo observável: nós no centro, a teia em volta e a radiação de fundo como limite
      stage.camera.radius = 15.5;
      createCmbSphere(scene, 'obs_cmb', root, 10.4);
      const inner = new TransformNode('obs_web', scene);
      inner.parent = root;
      createCosmicWeb(scene, 'obs', inner, OBSERVABLE_WEB);
      const marker = stage.ring('obs_here', 0.34, '#fff1b8', 0.03, 0.95);
      createLabel(scene, 'obs_lbl', 'Você está aqui', root, 0.34).position.set(0, -0.95, 0);
      createLabel(scene, 'obs_lbl2', 'Raio ≈ 46,5 bilhões de anos-luz', root, 0.36).position.set(0, -5.45, 0);
      stage.updater = (dt, el) => {
        inner.rotation.y += dt * 0.07;
        marker.rotation.x = Math.PI / 2 + Math.sin(el) * 0.3;
        marker.scaling.setAll(1 + Math.sin(el * 3) * 0.12);
      };
    } else {
      stage.camera.radius = 14.5;
      createCosmicWeb(scene, 'gal', root);
      stage.updater = (dt) => { root.rotation.y += dt * 0.05; };
    }
  }

  show('age');
  return { show };
}

/* ============================================================================
   2. CATÁLOGO 3D COMPLETO: 15 CORPOS CELESTES + 11 FENÔMENOS CÓSMICOS
   ============================================================================ */
export function mountPhenomenaStage(canvas) {
  const stage = new MiniStage3D(canvas, 14.5);

  function buildCosmicWeb() {
    const { scene, root } = stage;
    createCosmicWeb(scene, 'cw', root);
    stage.updater = (dt) => { root.rotation.y += dt * 0.05; };
  }

  function show(id) {
    stage.clear();
    const { scene, root } = stage;
    stage.camera.radius = 14.5;

    switch (id) {
      // ==================== CORPOS CELESTES (15) ====================
      case 'estrelas': {
        // Em ordem de tamanho (escala comprimida para caberem juntas), sempre de frente para a câmera
        stage.camera.radius = 15.5;
        const specs = [
          { x: -4.6, d: 3.5, col: '#5b9dff', name: 'Supergigante azul', y: -3.15, opt: { cells: 9, spots: 0.15, activity: 1.3 } },
          { x: -1.25, d: 2.7, col: '#f0442e', name: 'Gigante vermelha', y: 2.45, opt: { cells: 3.2, spots: 0.35, activity: 0.9 } },
          { x: 1.45, d: 1.55, col: '#ffb02e', name: 'Sol (anã amarela)', y: -2.0, opt: { cells: 9, spots: 0.9 } },
          { x: 3.25, d: 1.0, col: '#ff6a2a', name: 'Anã vermelha', y: 1.6, opt: { cells: 5, spots: 1, activity: 1.4 } },
          { x: 4.55, d: 0.42, col: '#dbe8ff', name: 'Anã branca', y: -1.25, opt: { cells: 8, spots: 0, activity: 0.3 } },
          { x: 5.55, d: 0.72, col: '#8a3418', name: 'Anã marrom', y: 2.5, opt: { cells: 2.4, spots: 0.5, activity: 0.15 } }
        ];
        const stars = specs.map((s, i) => {
          const st = buildLivingStar(scene, `st_${i}`, s.d, s.col, root, s.opt);
          st.mesh.position.x = s.x;
          createLabel(scene, `stl_${i}`, s.name, root, 0.33).position.set(s.x, s.y, 0);
          return st;
        });
        stage.updater = (dt, el) => {
          root.rotation.y = -stage.camera.alpha - Math.PI / 2 + Math.sin(el * 0.25) * 0.1;
          stars.forEach((st) => st.animate(dt, el));
        };
        break;
      }

      case 'pilares-criacao': {
        // Colunas de poeira escura e gás com bordas iluminadas
        const specs = [
          { x: -2.3, h: 5.6, r: 0.75 },
          { x: 0.1, h: 7.4, r: 0.95 },
          { x: 2.3, h: 4.4, r: 0.68 }
        ];
        specs.forEach((s, i) => {
          const steps = 9;
          for (let k = 0; k < steps; k++) {
            const t = k / (steps - 1);
            const x = s.x + Math.sin(t * 4 + i * 2) * 0.32;
            const y = -3.4 + t * s.h;
            const r = s.r * (1.25 - t * 0.55 + (k === steps - 1 ? 0.22 : 0));
            createNebulaPuff(scene, `pil_${i}_${k}`, root, { radius: r, colors: ['#b45309', '#92400e', '#7c2d92'], count: 26, alpha: 0.2 }).position.set(x, y, 0);
          }
          createNebulaPuff(scene, `pilTip_${i}`, root, { radius: 0.5, colors: ['#fde68a', '#67e8f9'], count: 22, alpha: 0.28 }).position.set(s.x + Math.sin(4 + i * 2) * 0.32, -3.2 + s.h, 0);
        });
        createNebulaPuff(scene, 'pilBg', root, { radius: 4.2, colors: ['#0e7490', '#1d4ed8', '#0f766e'], count: 80, alpha: 0.08, stretch: [1.2, 1, 0.5] }).position.set(0, 0.4, 1.4);
        stage.updater = (dt, el) => { root.rotation.y = -stage.camera.alpha - Math.PI / 2 + Math.sin(el * 0.35) * 0.4; };
        break;
      }

      case 'nebulosas': {
        const clouds = [
          { pos: new Vector3(-1.6, 0.6, 0.3), r: 2.1, col: ['#a855f7', '#ec4899'] },
          { pos: new Vector3(1.7, -0.5, -0.4), r: 1.9, col: ['#38bdf8', '#14b8a6'] },
          { pos: new Vector3(0.1, 0.1, 0.9), r: 1.4, col: ['#f59e0b', '#ef4444'] }
        ];
        clouds.forEach((c, i) => {
          createNebulaPuff(scene, `neb_${i}`, root, { radius: c.r, colors: c.col, count: 90, alpha: 0.14 }).position = c.pos;
        });
        for (let i = 0; i < 10; i++) {
          const st = MeshBuilder.CreateSphere(`yso_${i}`, { diameter: 0.14, segments: 10 }, scene);
          st.material = stage.mat(`ym_${i}`, '#fff8dc');
          st.material.emissiveColor = new Color3(1, 0.97, 0.86);
          st.position.set((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.0, (Math.random() - 0.5) * 3.0);
          st.parent = root;
        }
        stage.ps('nebPs', 300, new Color4(0.68, 0.34, 0.98, 0.5), new Color4(0.22, 0.76, 1.0, 0.45), 60, 4.4, 0.3);
        stage.updater = (dt) => { root.rotation.y += dt * 0.18; };
        break;
      }

      case 'galaxias': {
        createSpiralGalaxy(scene, 'spiral', root, { radius: 6.2, arms: 2, count: 3600 });
        createNebulaPuff(scene, 'galCore', root, { radius: 0.9, colors: ['#ffe9b0', '#fbbf24'], count: 40, alpha: 0.2, stretch: [1, 0.45, 1] });
        createNebulaPuff(scene, 'galGas', root, { radius: 4.2, colors: ['#3b82f6', '#8b5cf6'], count: 90, alpha: 0.05, stretch: [1, 0.08, 1] });
        root.rotation.x = -0.42;
        stage.updater = (dt) => { root.rotation.y -= dt * 0.22; };
        break;
      }

      case 'constelacoes': {
        // Constelação de Órion em 3D real (estrelas em profundidades Z distintas!)
        const orion = [
          { pos: new Vector3(-2.6, 3.2, -1.8), col: '#ef4444', d: 0.52 }, // Betelgeuse
          { pos: new Vector3(2.2, 2.7, 1.2), col: '#bae6fd', d: 0.42 },   // Bellatrix
          { pos: new Vector3(-1.0, 0.2, 0.5), col: '#38bdf8', d: 0.36 },  // Alnitak
          { pos: new Vector3(0.0, 0.0, -0.8), col: '#7dd3fc', d: 0.40 },  // Alnilam
          { pos: new Vector3(1.0, -0.2, 1.5), col: '#38bdf8', d: 0.36 },  // Mintaka
          { pos: new Vector3(-2.1, -3.2, 0.9), col: '#e0f2fe', d: 0.38 }, // Saiph
          { pos: new Vector3(2.5, -3.0, -1.5), col: '#60a5fa', d: 0.54 }  // Rigel
        ];
        orion.forEach((s, i) => {
          const m = MeshBuilder.CreateSphere(`cst_${i}`, { diameter: s.d, segments: 14 }, scene);
          m.material = stage.mat(`cstm_${i}`, s.col);
          m.position = s.pos;
          m.parent = root;
        });
        const edges = [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]];
        edges.forEach(([a, b], i) => {
          const line = MeshBuilder.CreateTube(`cl_${i}`, { path: [orion[a].pos, orion[b].pos], radius: 0.032, tessellation: 6 }, scene);
          line.material = stage.mat(`clm_${i}`, '#f5b942', 0.65);
          line.parent = root;
        });
        stage.updater = (dt) => { root.rotation.y += dt * 0.25; };
        break;
      }

      case 'luas': {
        const earthObj = buildLivingEarth(scene, 'hostP', 3.4, root, '#38bdf8');
        stage.ring('moonOrb', 4.7, '#94a3b8', 0.025, 0.42);
        const moon = MeshBuilder.CreateSphere('moon', { diameter: 1.25, segments: 28 }, scene);
        moon.material = stage.celestial('mm', 'rock', '#cbd5e1', 'moon');
        moon.parent = root;
        stage.updater = (dt, el) => {
          earthObj.animate(dt);
          moon.position.set(Math.cos(el * 1.05) * 4.7, 0.3 * Math.sin(el), Math.sin(el * 1.05) * 4.7);
          moon.rotation.y += dt * 0.7;
        };
        break;
      }

      case 'planetas': {
        // Todos os tipos: Rochoso, Oceânico, Gigante Gasoso, Gigante com Anéis, Gigante de Gelo
        stage.camera.radius = 17.5;
        const pSpecs = [
          { x: -5.2, d: 0.9, col: '#e06c38', kind: 'rock', map: 'mars' },
          { x: -3.2, d: 1.2, col: '#38bdf8', kind: 'earth' },
          { x: -0.4, d: 2.55, col: '#d97706', kind: 'gas', map: 'jupiter' },
          { x: 3.0, d: 2.0, col: '#facc15', kind: 'gas', rings: true, map: 'saturn' },
          { x: 5.8, d: 1.45, col: '#22d3ee', kind: 'gas', map: 'neptune' }
        ];
        const planets = pSpecs.map((p, i) => {
          const m = MeshBuilder.CreateSphere(`pl_${i}`, { diameter: p.d, segments: 28 }, scene);
          m.material = stage.celestial(`plm_${i}`, p.kind, p.col, p.map);
          m.position.x = p.x;
          m.parent = root;
          if (p.rings) {
            const r = createRadialDiskMesh(scene, 'satR', p.d * 2.55, 'saturn', '#fde68a', m);
            r.rotation.x = 0.36;
          }
          return m;
        });
        stage.updater = (dt) => { planets.forEach((p) => { p.rotation.y += dt * 0.7; }); };
        break;
      }

      case 'sistema-planetario': {
        stage.camera.radius = 18;
        const sunObj = buildLivingStar(scene, 'ssSun', 2.2, '#f5b942', root);
        const orbs = [
          { r: 2.8, d: 0.48, col: '#eab308', kind: 'gas', sp: 1.3, map: 'venus' },
          { r: 4.1, d: 0.68, col: '#38bdf8', kind: 'earth', sp: 0.95, hab: true },
          { r: 5.5, d: 0.54, col: '#e06c38', kind: 'rock', sp: 0.72, map: 'mars' },
          { r: 7.4, d: 1.15, col: '#d97706', kind: 'gas', sp: 0.45, map: 'jupiter' }
        ];
        const ms = orbs.map((o, i) => {
          stage.ring(`so_${i}`, o.r, o.hab ? '#10b981' : '#f5b942', o.hab ? 0.045 : 0.022, o.hab ? 0.62 : 0.3);
          const p = MeshBuilder.CreateSphere(`sp_${i}`, { diameter: o.d, segments: 22 }, scene);
          p.material = stage.celestial(`spm_${i}`, o.kind, o.col, o.map);
          p.parent = root;
          return { p, o, a: i * 1.5 };
        });
        stage.updater = (dt, el) => {
          sunObj.animate(dt, el);
          ms.forEach(({ p, o, a }) => {
            const ang = a + el * o.sp;
            p.position.set(Math.cos(ang) * o.r, 0, Math.sin(ang) * o.r);
            p.rotation.y += dt * 1.2;
          });
        };
        break;
      }

      case 'cometas': {
        const nuc = createRock(scene, 'cometNuc', 0.55, root, 4, 0.3);
        nuc.material = stage.mat('cnm', '#cbd5e1');
        nuc.position.x = -3.2;
        createNebulaPuff(scene, 'coma', root, { radius: 0.75, colors: ['#e0f2fe', '#67e8f9'], count: 34, alpha: 0.18, stretch: [1, 1, 1] }).position.x = -3.2;
        createStream(scene, 'ionTail', root, { direction: new Vector3(1, 0, 0), spread: 0.025, length: 9.5, colors: ['#38bdf8', '#7dd3fc'], count: 900, speed: 0.4 }).position.x = -3.2;
        createStream(scene, 'dustTail', root, { direction: new Vector3(1, 0.28, 0), spread: 0.085, length: 8, colors: ['#fde68a', '#fbbf24'], count: 800, speed: 0.22, alpha: 0.5 }).position.x = -3.2;
        stage.updater = (dt) => { nuc.rotation.x += dt * 0.7; nuc.rotation.y += dt * 0.55; };
        break;
      }

      case 'asteroides-meteoros': {
        const rock = createRock(scene, 'astMain', 1.6, root, 5, 0.34);
        rock.material = stage.celestial('arm', 'rock', '#a8a29e');
        rock.scaling.set(1.3, 0.85, 1.0);
        const small = [0, 1, 2, 3, 4].map((i) => {
          const r = createRock(scene, `astS_${i}`, 0.22 + i * 0.05, root, 3, 0.4);
          r.material = stage.mat(`astSm_${i}`, '#a8a29e');
          r.position.set(1.8 + i * 0.9, Math.sin(i * 2.3) * 1.5, Math.cos(i * 1.7) * 1.2);
          return r;
        });
        createStream(scene, 'metFire', root, { direction: new Vector3(1, 0.05, 0), spread: 0.1, length: 8, colors: ['#f97316', '#ef4444', '#fbbf24'], count: 800, size: [0.2, 0.7], speed: 0.6, alpha: 0.55 });
        stage.updater = (dt) => {
          rock.rotation.x += dt * 0.6;
          rock.rotation.y += dt * 0.8;
          small.forEach((r, i) => { r.rotation.x += dt * (1 + i * 0.3); r.rotation.z += dt; });
        };
        break;
      }

      case 'cinturao-asteroides': {
        const star = buildLivingStar(scene, 'cbSun', 1.8, '#f5b942', root);
        const rocks = [];
        for (let i = 0; i < 65; i++) {
          const a = (i / 65) * Math.PI * 2 + Math.random() * 0.2;
          const r = 4.0 + Math.random() * 2.2;
          const rk = createRock(scene, `cr_${i}`, 0.13 + Math.random() * 0.2, root, 2, 0.45);
          rk.material = stage.mat(`crm_${i}`, i % 3 === 0 ? '#cbd5e1' : '#a8a29e');
          rk.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.7, Math.sin(a) * r);
          rocks.push(rk);
        }
        createNebulaPuff(scene, 'beltDust', root, { radius: 5, colors: ['#a8a29e', '#d6d3d1'], count: 110, alpha: 0.035, stretch: [1, 0.05, 1] });
        stage.updater = (dt, el) => {
          star.animate(dt, el);
          root.rotation.y += dt * 0.35;
          rocks.forEach((r) => { r.rotation.x += dt * 1.5; });
        };
        break;
      }

      case 'disco-protoplanetario': {
        const pStar = buildLivingStar(scene, 'pStar', 1.7, '#fbbf24', root);
        const disk = createRadialDiskMesh(scene, 'ppDisk', 11.5, 'saturn', '#f59e0b', root);
        const dust = createNebulaPuff(scene, 'ppDust', root, { radius: 4.6, colors: ['#f59e0b', '#b45309', '#fde68a'], count: 160, alpha: 0.06, stretch: [1, 0.06, 1] });
        [-1, 1].forEach((d) => {
          createStream(scene, `ppJet_${d}`, root, { direction: new Vector3(0, d, 0), spread: 0.02, length: 5.5, colors: ['#38bdf8', '#bae6fd'], count: 380, speed: 0.7 });
        });
        stage.camera.beta = Math.PI / 2.9;
        stage.updater = (dt, el) => {
          pStar.animate(dt, el);
          disk.rotation.y += dt * 0.5;
          dust.rotation.y += dt * 0.65;
        };
        break;
      }

      case 'estrela-neutrons': {
        // Estrela de Nêutrons / Pulsar / Magnetar / Pulsar de Milissegundos
        const ns = MeshBuilder.CreateSphere('nsCore', { diameter: 1.7, segments: 28 }, scene);
        ns.material = stage.mat('nsm', '#7dd3fc');
        ns.parent = root;
        const beam = MeshBuilder.CreateCylinder('nsBeam', { height: 13, diameterTop: 1.4, diameterBottom: 0.1, tessellation: 16 }, scene);
        beam.material = stage.mat('nsbm', '#38bdf8', 0.55);
        beam.rotation.z = 0.52;
        beam.parent = ns;
        for (let i = 0; i < 4; i++) {
          const mag = stage.ring(`mag_${i}`, 2.9 + i * 0.55, i % 2 === 0 ? '#a855f7' : '#38bdf8', 0.035, 0.5, ns);
          mag.rotation.y = (i / 4) * Math.PI;
          mag.rotation.x = Math.PI / 2;
        }
        stage.updater = (dt) => { ns.rotation.y += dt * 5.2; };
        break;
      }

      case 'buraco-negro-quasar': {
        const bh = MeshBuilder.CreateSphere('bhQ', { diameter: 2.9, segments: 36 }, scene);
        const bhM = new StandardMaterial('bhQM', scene);
        bhM.diffuseColor = Color3.Black();
        bhM.emissiveColor = Color3.Black();
        bhM.specularColor = Color3.Black();
        bh.material = bhM;
        bh.parent = root;
        createAtmosphereShell(scene, 'bhLens', 3.12, '#fef08a', bh, 4.0, 1.35);
        const photon = stage.ring('phQ', 1.65, '#fef08a', 0.08, 0.92);
        photon.rotation.x = Math.PI / 2.15;
        const disk = createRadialDiskMesh(scene, 'bhSpiralDisk', 11.2, 'accretion', '#f59e0b', root);
        disk.rotation.x = 0.08;
        const jet = MeshBuilder.CreateCylinder('qJet', { height: 14, diameterTop: 0.95, diameterBottom: 0.12, tessellation: 18 }, scene);
        jet.material = stage.mat('qjm', '#38bdf8', 0.5);
        jet.rotation.z = 0.25;
        jet.parent = root;
        stage.updater = (dt) => { disk.rotation.y += dt * 1.25; photon.rotation.z += dt * 0.6; };
        break;
      }

      case 'halos-gravitacionais': {
        // Galáxia visível imersa num halo muito maior de matéria escura
        const gal = createSpiralGalaxy(scene, 'hgGal', root, { radius: 2.6, arms: 3, count: 1500 });
        const inner = createNebulaPuff(scene, 'hgHalo', root, { radius: 2.3, colors: ['#38bdf8', '#6366f1'], count: 110, alpha: 0.075, stretch: [1, 1, 1] });
        createAtmosphereShell(scene, 'hgEdge', 8.6, '#38bdf8', root, 4.5, 0.3);
        stage.updater = (dt, el) => {
          gal.rotation.y += dt * 0.35;
          inner.rotation.y -= dt * 0.08;
          inner.scaling.setAll(1 + Math.sin(el * 0.8) * 0.05);
        };
        break;
      }

      case 'teia-cosmica': {
        buildCosmicWeb();
        break;
      }

      // ==================== FENÔMENOS CÓSMICOS (11) ====================
      case 'supernova': {
        const core = stage.glowOrb('snC', 0.9, '#fff7d6', 1.8);
        const hot = createNebulaPuff(scene, 'snHot', root, { radius: 1.5, colors: ['#fde68a', '#fb923c', '#f43f5e'], count: 130, alpha: 0.2, stretch: [1, 1, 1] });
        const cold = createNebulaPuff(scene, 'snCold', root, { radius: 2.1, colors: ['#38bdf8', '#818cf8', '#a855f7'], count: 110, alpha: 0.13, stretch: [1, 0.9, 1] });
        createStream(scene, 'snRays', root, { direction: new Vector3(0.01, 0, 0), spread: 60, length: 0.055, colors: ['#fde68a', '#fb923c', '#7dd3fc'], count: 900, size: [0.07, 0.24], speed: 0.4 });
        let last = 1;
        stage.updater = (dt, el) => {
          const t = (el * 0.22) % 1;
          if (t < last) spawnShockwave(scene, Vector3.Zero(), '#fde68a', 11, 1.6);
          last = t;
          const e = 1 - Math.pow(1 - t, 3);
          hot.scaling.setAll(0.25 + e * 1.35);
          cold.scaling.setAll(0.2 + e * 1.6);
          hot.rotation.y += dt * 0.2;
          cold.rotation.y -= dt * 0.12;
          core.scaling.setAll(1 + Math.max(0, 0.25 - t) * 4 + Math.sin(el * 14) * 0.04);
        };
        break;
      }

      case 'kilonova': {
        // Duas estrelas de nêutrons espiralando até a fusão + ondas gravitacionais + ouro ejetado
        const n1 = stage.glowOrb('kn1', 0.75, '#7dd3fc', 1.6);
        const n2 = stage.glowOrb('kn2', 0.75, '#c084fc', 1.6);
        const waves = [0, 1, 2, 3].map((i) => stage.ring(`gw${i}`, 2.2, '#fbbf24', 0.035, 0.6));
        const gold = createNebulaPuff(scene, 'knGold', root, { radius: 1.6, colors: ['#fbbf24', '#f59e0b', '#a855f7'], count: 120, alpha: 0.19, stretch: [1.2, 0.6, 1.2] });
        let phase = 0;
        let last = 0;
        stage.updater = (dt, el) => {
          const t = (el * 0.2) % 1;
          const merged = t > 0.72;
          const r = merged ? 0 : 1.9 * Math.pow(1 - t / 0.72, 0.6) + 0.12;
          phase += dt * (2.2 + (merged ? 6 : t * 9));
          n1.position.set(Math.cos(phase) * r, 0, Math.sin(phase) * r);
          n2.position.set(-Math.cos(phase) * r, 0, -Math.sin(phase) * r);
          if (merged && last <= 0.72) spawnShockwave(scene, Vector3.Zero(), '#fde68a', 10, 1.4);
          last = t;
          gold.scaling.setAll(merged ? 0.3 + (t - 0.72) * 6 : 0.05);
          gold.rotation.y += dt * 0.5;
          waves.forEach((w, i) => {
            const k = (el * 0.45 + i / 4) % 1;
            w.scaling.setAll(0.4 + k * 2.4);
            w.material.alpha = 0.7 * (1 - k);
          });
        };
        break;
      }

      case 'hipernova': {
        const star = buildLivingStar(scene, 'hnStar', 1.9, '#fef08a', root);
        const shell = createNebulaPuff(scene, 'hnShell', root, { radius: 1.9, colors: ['#fb7185', '#c084fc', '#f472b6'], count: 150, alpha: 0.15, stretch: [1, 1, 1] });
        [1, -1].forEach((sign) => {
          createStream(scene, `grb${sign}`, root, { direction: new Vector3(0, sign, 0), spread: 0.035, length: 8, colors: ['#ffffff', '#e9d5ff', '#c084fc'], count: 900, size: [0.1, 0.42], speed: 0.9 });
        });
        stage.updater = (dt, el) => {
          star.animate(dt, el);
          shell.scaling.setAll(0.7 + ((el * 0.18) % 1) * 1.1);
          shell.rotation.y += dt * 0.5;
          root.rotation.z = 0.2;
        };
        break;
      }

      case 'vento-solar': {
        const sunV = buildLivingStar(scene, 'vsSun', 2.8, '#f5b942', root);
        sunV.mesh.position.x = -3.8;
        const earthV = buildLivingEarth(scene, 'vsP', 1.3, root, '#38bdf8');
        const planet = earthV.mesh;
        planet.position.x = 3.2;
        const shield = stage.ring('vsMag', 1.35, '#10b981', 0.06, 0.72, planet);
        shield.rotation.y = Math.PI / 2;
        createStream(scene, 'vsWind', root, { direction: new Vector3(1, 0, 0), spread: 0.13, length: 8.5, colors: ['#fbbf24', '#fde68a', '#38bdf8'], count: 1100, size: [0.08, 0.26], speed: 0.45 }).position.x = -2.8;
        stage.updater = (dt, el) => { sunV.animate(dt, el); earthV.animate(dt); };
        break;
      }

      case 'ejecao-coronal': {
        const sunC = buildLivingStar(scene, 'cmeSun', 3.4, '#f97316', root);
        sunC.mesh.position.x = -2.8;
        const loop = stage.ring('cmeLoop', 2.4, '#ef4444', 0.24, 0.82);
        loop.position.x = 0.4;
        const bubble = createNebulaPuff(scene, 'cmeBub', root, { radius: 1.3, colors: ['#fb7185', '#f97316', '#fbbf24'], count: 80, alpha: 0.17 });
        stage.updater = (dt, el) => {
          const t = (el * 0.55) % 1;
          bubble.position.x = -1.0 + t * 6.5;
          bubble.scaling.setAll(0.6 + t * 1.4);
          loop.rotation.z += dt * 0.6;
          sunC.animate(dt, el);
        };
        break;
      }

      case 'campos-magneticos': {
        const body = MeshBuilder.CreateSphere('magBody', { diameter: 2.2, segments: 24 }, scene);
        body.material = stage.mat('mbm', '#38bdf8');
        body.parent = root;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = stage.ring(`mfield_${i}`, 2.5, i % 2 === 0 ? '#a855f7' : '#38bdf8', 0.04, 0.68);
          r.rotation.y = a;
          r.rotation.x = Math.PI / 2;
          r.position.set(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6);
        }
        stage.updater = (dt) => { root.rotation.y += dt * 0.35; };
        break;
      }

      case 'radiacao': {
        // Ondas eletromagnéticas transversais 3D em diferentes comprimentos de onda
        const colors = ['#ef4444', '#f59e0b', '#10b981', '#38bdf8', '#a855f7'];
        const waves = colors.map((col, wIdx) => {
          const pts = [];
          const freq = 0.7 + wIdx * 0.45;
          for (let i = 0; i <= 40; i++) {
            const x = (i / 40 - 0.5) * 10;
            pts.push(new Vector3(x, (wIdx - 2) * 1.3 + Math.sin(x * freq) * 0.5, Math.cos(x * freq) * 0.35));
          }
          const tube = MeshBuilder.CreateTube(`wave_${wIdx}`, { path: pts, radius: 0.06, tessellation: 8 }, scene);
          tube.material = stage.mat(`wm_${wIdx}`, col);
          tube.parent = root;
          return tube;
        });
        stage.updater = (dt, el) => {
          waves.forEach((w, i) => { w.position.y = Math.sin(el * 2.5 + i) * 0.18; });
        };
        break;
      }

      case 'raios-cosmicos': {
        // Partículas ultrarrelativísticas chegando de todas as direções
        const earth = buildLivingEarth(scene, 'rcEarth', 2.4, root, '#38bdf8');
        for (let i = 0; i < 16; i++) {
          const y = 1 - (2 * (i + 0.5)) / 16;
          const a = i * 2.399963;
          const d = new Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y * 0.7, Math.sin(a) * Math.sqrt(1 - y * y));
          createStream(scene, `cr_${i}`, root, { direction: d, spread: 0.006, length: 7, colors: [i % 2 ? '#7dd3fc' : '#fef08a'], count: 70, size: [0.07, 0.2], speed: -(0.55 + (i % 4) * 0.12) });
        }
        const aura = stage.ring('rcMag', 1.75, '#10b981', 0.035, 0.6);
        aura.rotation.x = 0.35;
        stage.updater = (dt, el) => {
          earth.animate(dt);
          root.rotation.y += dt * 0.12;
          aura.scaling.setAll(1 + Math.sin(el * 3) * 0.04);
        };
        break;
      }

      case 'blazares': {
        // Jato relativístico apontado quase direto para o observador!
        const bh = stage.blackHole('blzBH', 1.7, '#7dd3fc');
        const aim = new TransformNode('blzAim', scene);
        aim.parent = root;
        const disk = createRadialDiskMesh(scene, 'blzDisk', 8.4, 'accretion', '#f59e0b', aim);
        [1, -1].forEach((sign) => {
          createStream(scene, `blzJet${sign}`, aim, { direction: new Vector3(0, sign, 0), spread: 0.07, length: 8, colors: ['#ffffff', '#7dd3fc', '#818cf8'], count: 1000, size: [0.1, 0.46], speed: 0.75 });
        });
        stage.updater = (dt, el) => {
          // eixo do jato oscila em torno da direção da câmera
          aim.rotation.x = 1.0 + Math.sin(el * 0.4) * 0.15;
          aim.rotation.y = -stage.camera.alpha - Math.PI / 2 + 0.5 + Math.sin(el * 0.3) * 0.2;
          disk.rotation.y += dt * 1.6;
          bh.rotation.y += dt;
        };
        break;
      }

      case 'colisao-corpos': {
        // Colisão Terra + Theia com detritos incandescentes que formam a Lua
        const p1 = buildLivingEarth(scene, 'colP1', 2.8, root, '#38bdf8');
        const p2 = MeshBuilder.CreateSphere('colP2', { diameter: 1.5, segments: 28 }, scene);
        p2.material = stage.celestial('cp2m', 'rock', '#ef4444', 'mars');
        p2.parent = root;
        const belt = new TransformNode('colBelt', scene);
        belt.parent = root;
        belt.rotation.x = 0.25;
        const rockMat = stage.mat('colRockM', '#f97316');
        for (let i = 0; i < 90; i++) {
          const rock = createRock(scene, `colR${i}`, 0.05 + Math.random() * 0.14, belt, 2, 0.4);
          rock.material = rockMat;
          const a = Math.random() * Math.PI * 2;
          const r = 2.3 + Math.random() * 1.6;
          rock.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.35, Math.sin(a) * r);
        }
        const fire = createNebulaPuff(scene, 'colFire', root, { radius: 0.8, colors: ['#fde68a', '#fb923c', '#ef4444'], count: 90, alpha: 0.24, stretch: [1, 1, 1] });
        fire.position.set(1.35, 0.15, 0);
        let last = 0;
        stage.updater = (dt, el) => {
          const t = (el * 0.22) % 1;
          const hit = t > 0.45;
          const k = Math.min(1, t / 0.45);
          p1.animate(dt);
          root.rotation.y = -stage.camera.alpha - Math.PI / 2 + 0.3; // aproximação vista de lado
          p2.setEnabled(!hit);
          p2.position.set(1.9 + 4.6 * (1 - k * k), 0.2 + 1.6 * (1 - k), 0);
          if (hit && last <= 0.45) spawnShockwave(scene, fire.position, '#fb923c', 9, 1.3);
          last = t;
          fire.setEnabled(hit);
          fire.scaling.setAll(0.4 + (t - 0.45) * 3.4);
          belt.setEnabled(hit);
          belt.scaling.setAll(0.45 + Math.min(0.55, Math.max(0, t - 0.45) * 2.4));
          belt.rotation.y += dt * 1.1;
        };
        break;
      }

      case 'disco-acrecao':
      default: {
        const bh = stage.blackHole('accC', 2.0);
        const spiral = createRadialDiskMesh(scene, 'accSpiral', 11.5, 'accretion', '#f59e0b', root);
        spiral.rotation.x = 0.1;
        createStream(scene, 'accHot', spiral, { direction: new Vector3(1, 0, 0), spread: 60, length: 0.035, colors: ['#fff7d6', '#fbbf24'], count: 300, size: [0.05, 0.16], speed: -0.3 });
        stage.updater = (dt) => {
          spiral.rotation.y += dt * 1.6;
          bh.rotation.y += dt * 0.8;
        };
        break;
      }
    }
  }

  show('estrelas');
  return { show };
}

/* ============================================================================
   3. COMPOSIÇÃO DO UNIVERSO EM 3D
   ============================================================================ */
export function mountCompositionStage(canvas) {
  const stage = new MiniStage3D(canvas, 14.5);

  function show(key) {
    stage.clear();
    const { scene, root } = stage;

    const tone = (hex, a) => Color4.FromColor3(Color3.FromHexString(hex), a);
    const dir = () => new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();

    if (key === 'energia-escura') {
      // Expansão acelerada: as galáxias se afastam cada vez mais depressa e avermelham (redshift)
      stage.camera.radius = 13.5;
      createHubbleFlow(scene, 'deFlow', root);
      const grids = [0, 1, 2].map((i) => {
        const sp = MeshBuilder.CreateSphere(`de_${i}`, { diameter: 2, segments: 8 }, scene);
        sp.material = stage.mat(`dem_${i}`, '#7c5cff', 0.1, true);
        sp.parent = root;
        return sp;
      });
      stage.updater = (dt, el) => {
        root.rotation.y += dt * 0.04;
        grids.forEach((g, i) => {
          const life = (el * 0.055 + i / 3) % 1;
          g.scaling.setAll(0.55 * Math.exp(life * 2.5));
          g.material.alpha = Math.sin(life * Math.PI) * 0.045;
        });
      };
    } else if (key === 'materia-escura') {
      // Galáxia visível mergulhada num halo muito maior, que não emite luz (representado em azul)
      createSpiralGalaxy(scene, 'dm_gal', root, { radius: 3.1, arms: 2, count: 1700 });
      const halo = [];
      for (let i = 0; i < 3600; i++) {
        const r = 0.6 + Math.pow(Math.random(), 1.5) * 5.2;
        halo.push({ pos: dir().scale(r), color: tone(Math.random() < 0.5 ? '#2f7de0' : '#5b5fe0', 0.34), size: 0.05 + Math.random() * 0.1 });
      }
      const haloGas = Array.from({ length: 90 }, () => ({ pos: dir().scale(Math.random() * 4.2), color: tone('#2b57c4', 0.05), size: 1.2 + Math.random() * 1.6 }));
      const haloNode = new TransformNode('dm_halo', scene);
      haloNode.parent = root;
      createSpriteCloud(scene, 'dm_haloGas', haloNode, haloGas, true);
      createSpriteCloud(scene, 'dm_haloDust', haloNode, halo);
      root.rotation.x = -0.55;
      stage.updater = (dt) => {
        root.getChildMeshes(true, (m) => m.name === 'dm_gal').forEach((m) => { m.rotation.y += dt * 0.22; });
        haloNode.rotation.y -= dt * 0.04;
      };
    } else if (key === 'materia-barionica') {
      // Matéria comum: nuvem de gás, estrelas e um planeta
      stage.camera.radius = 13;
      createNebulaPuff(scene, 'bar_gas', root, { radius: 3.4, colors: ['#be4bd6', '#e0567a', '#3f8fe0'], count: 90, alpha: 0.045 });
      const sun = buildLivingStar(scene, 'bar_sun', 2.3, '#ffb02e', root);
      const giant = buildLivingStar(scene, 'bar_blue', 1.0, '#6aa8ff', root);
      giant.mesh.position.set(-3.6, 1.7, 1.2);
      const orbit = new TransformNode('bar_orbit', scene);
      orbit.parent = root;
      const earth = buildLivingEarth(scene, 'bar_earth', 0.9, orbit);
      const path = stage.ring('bar_path', 3.4, '#7d9be0', 0.012, 0.28);
      path.parent = root;
      stage.updater = (dt, t) => {
        sun.animate(dt, t);
        giant.animate(dt, t);
        earth.animate?.(dt, t);
        (earth.mesh || earth.root)?.position.set(Math.cos(t * 0.45) * 3.4, 0, Math.sin(t * 0.45) * 3.4);
        root.rotation.y += dt * 0.06;
      };
    } else if (key === 'teia-cosmica') {
      createCosmicWeb(scene, 'tw', root);
      stage.updater = (dt) => { root.rotation.y += dt * 0.05; };
    } else {
      // Aniquilação: partícula e antipartícula espiralam, colidem e viram dois fótons gama
      stage.camera.radius = 13;
      const body = (name, hex) => {
        const node = new TransformNode(name, scene);
        node.parent = root;
        createSpriteCloud(scene, `${name}_glow`, node, [
          { pos: Vector3.Zero(), color: tone(hex, 0.45), size: 2.1 },
          { pos: Vector3.Zero(), color: tone(hex, 1), size: 0.8 },
          { pos: Vector3.Zero(), color: new Color4(1, 1, 1, 0.9), size: 0.3 }
        ]);
        return node;
      };
      const matter = body('mat_p', '#f5b942');
      const anti = body('ant_p', '#e14bd0');
      const trail = (name, hex, sign) => {
        const items = Array.from({ length: 150 }, (_, i) => {
          const u = i / 150, r = 0.25 + u * 4.3, a = u * 9;
          return { pos: new Vector3(Math.cos(a) * r * sign, 0, Math.sin(a) * r * sign), color: tone(hex, 0.45 * (1 - u * 0.6)), size: 0.05 + 0.06 * (1 - u) };
        });
        return createSpriteCloud(scene, name, root, items);
      };
      trail('mat_tr', '#f5b942', 1);
      trail('ant_tr', '#e14bd0', -1);
      const photons = [1, -1].map((sign) => createStream(scene, `gamma${sign}`, root, {
        direction: new Vector3(0.25 * sign, sign, 0), spread: 0.015, length: 6.5,
        colors: ['#e9fbff', '#8be9fd'], count: 260, size: [0.1, 0.24], speed: 0.9, alpha: 0.9
      }));
      const flash = createSpriteCloud(scene, 'ann_flash', root, [{ pos: Vector3.Zero(), color: new Color4(0.9, 0.96, 1, 1), size: 3.6 }]);
      let previous = 0;
      root.rotation.x = -0.7;
      stage.updater = (dt, el) => {
        const cycle = (el % 4) / 4; // 0 → 0,72 aproximação; depois, fótons
        const u = Math.max(0, 1 - cycle / 0.72);
        const r = 0.25 + u * 4.3, a = u * 9;
        matter.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        anti.position.set(-Math.cos(a) * r, 0, -Math.sin(a) * r);
        const burst = cycle >= 0.72;
        matter.getChildMeshes().forEach((m) => m.setEnabled(!burst));
        anti.getChildMeshes().forEach((m) => m.setEnabled(!burst));
        photons.forEach((p) => p.setEnabled(burst));
        flash.visibility = burst ? Math.max(0, 1 - (cycle - 0.72) / 0.18) : 0;
        flash.setEnabled(burst);
        if (burst && previous < 0.72) spawnShockwave(scene, Vector3.Zero(), '#bdefff', 7, 0.9);
        previous = cycle;
      };
    }
  }

  show('energia-escura');
  return { show };
}
