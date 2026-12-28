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
    this.glow.intensity = 0.58;

    try {
      this.pipeline = new DefaultRenderingPipeline('stageHDR', true, this.scene, [this.camera]);
      this.pipeline.fxaaEnabled = true;
      this.pipeline.bloomEnabled = true;
      this.pipeline.bloomThreshold = 0.64;
      this.pipeline.bloomWeight = 0.42;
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
      if (this.updater) this.updater(dt, this.elapsed);
      this.scene.render();
    });

    window.addEventListener('resize', () => this.engine.resize());
  }

  clear() {
    this.updater = null;
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
    if (this.root) {
      this.root.getChildMeshes(false).forEach((m) => {
        if (m.material) m.material.dispose();
        m.dispose();
      });
      this.root.dispose();
    }
    this.root = new TransformNode('stageRoot', this.scene);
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

  celestial(name, kind, hex) {
    return createCelestialMaterial(this.scene, name, kind, hex);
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
export function mountStructuresStage(canvas) {
  const stage = new MiniStage3D(canvas, 15.5);

  function show(mode) {
    stage.clear();
    const { scene, root } = stage;

    if (mode === 'age') {
      stage.camera.radius = 16;
      const rings = [];
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const x = (t - 0.5) * 11;
        const r = 0.35 + Math.pow(t, 0.55) * 3.1 + (t > 0.72 ? Math.pow(t - 0.72, 2) * 5.0 : 0);
        const col = t < 0.15 ? '#fff3c4' : t < 0.45 ? '#f5b942' : t < 0.75 ? '#38bdf8' : '#a855f7';
        const ring = stage.ring(`exp_${i}`, r, col, 0.055, 0.75);
        ring.rotation.z = Math.PI / 2;
        ring.position.x = x;
        rings.push(ring);
      }
      const origin = MeshBuilder.CreateSphere('bb_origin', { diameter: 0.95, segments: 24 }, scene);
      origin.material = stage.mat('bb_o_m', '#fff7d6');
      origin.position.x = -5.5;
      origin.parent = root;

      stage.updater = (dt, el) => {
        origin.scaling.setAll(1 + Math.sin(el * 5) * 0.14);
        rings.forEach((r, idx) => { r.rotation.x += dt * (0.3 + idx * 0.03); });
      };
    } else if (mode === 'diameter') {
      stage.camera.radius = 15.5;
      const outer = MeshBuilder.CreateSphere('obs_outer', { diameter: 9.2, segments: 28 }, scene);
      outer.material = stage.mat('obs_o_m', '#38bdf8', 0.16, true);
      outer.parent = root;

      const mid = MeshBuilder.CreateSphere('obs_mid', { diameter: 6.0, segments: 24 }, scene);
      mid.material = stage.mat('obs_m_m', '#a855f7', 0.18, true);
      mid.parent = root;

      const core = MeshBuilder.CreateSphere('obs_core', { diameter: 1.0, segments: 20 }, scene);
      core.material = stage.mat('obs_c_m', '#f5b942');
      core.parent = root;

      const eq = stage.ring('obs_eq', 4.7, '#f5b942', 0.05, 0.7);
      const mer = stage.ring('obs_mer', 4.7, '#38bdf8', 0.04, 0.55);
      mer.rotation.x = Math.PI / 2;

      stage.updater = (dt) => {
        outer.rotation.y += dt * 0.14;
        mid.rotation.y -= dt * 0.22;
        eq.rotation.y += dt * 0.18;
      };
    } else {
      // Teia Cósmica Realista 3D: aglomerados galácticos com halos Fresnel + filamentos curvos orgânicos + gás intergaláctico
      stage.camera.radius = 15.5;
      const nodes = [];
      for (let i = 0; i < 22; i++) {
        const theta = (i / 22) * Math.PI * 2 * 2.4;
        const phi = Math.acos(1 - 2 * ((i + 0.5) / 22));
        const rad = 2.2 + (i % 4) * 1.15;
        const pos = new Vector3(
          rad * Math.sin(phi) * Math.cos(theta),
          rad * Math.cos(phi),
          rad * Math.sin(phi) * Math.sin(theta)
        );
        const colHex = i % 3 === 0 ? '#fde68a' : i % 2 === 0 ? '#f5b942' : '#7dd3fc';
        const d = 0.24 + (i % 3) * 0.1;
        const core = MeshBuilder.CreateSphere(`gal_n_${i}`, { diameter: d, segments: 16 }, scene);
        core.material = stage.celestial(`gnm_${i}`, 'star', colHex);
        core.position = pos;
        core.parent = root;
        createAtmosphereShell(scene, `gal_halo_${i}`, d * 2.6, colHex, core, 2.2, 0.9);
        nodes.push(pos);
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dist = Vector3.Distance(nodes[i], nodes[j]);
          if (dist < 4.3) {
            const mid = Vector3.Center(nodes[i], nodes[j]).scale(0.84);
            const curve = [];
            for (let s = 0; s <= 12; s++) {
              const t = s / 12;
              const it = 1 - t;
              curve.push(
                nodes[i].scale(it * it)
                  .add(mid.scale(2 * it * t))
                  .add(nodes[j].scale(t * t))
              );
            }
            const coreFil = MeshBuilder.CreateTube(`fil_${i}_${j}`, { path: curve, radius: 0.018, tessellation: 6 }, scene);
            coreFil.material = stage.mat(`fm_${i}_${j}`, '#c084fc', 0.55);
            coreFil.parent = root;
            const gasSheath = MeshBuilder.CreateTube(`filg_${i}_${j}`, { path: curve, radius: 0.065, tessellation: 6 }, scene);
            gasSheath.material = stage.mat(`fgm_${i}_${j}`, '#6366f1', 0.12);
            gasSheath.parent = root;
          }
        }
      }
      stage.ps('webDust', 480, new Color4(0.68, 0.42, 0.98, 0.45), new Color4(0.35, 0.78, 1.0, 0.4), 95, 5.2, 0.25);
      stage.updater = (dt) => { root.rotation.y += dt * 0.16; };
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

  function buildCosmicWeb(count = 22) {
    const { scene, root } = stage;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const a = i * 1.95;
      const r = 2.0 + (i % 4) * 1.3;
      const p = new Vector3(Math.cos(a) * r, ((i % 5) - 2) * 1.35, Math.sin(a) * r);
      const colHex = i % 3 === 0 ? '#fde68a' : '#38bdf8';
      const node = MeshBuilder.CreateSphere(`cw_${i}`, { diameter: 0.28, segments: 14 }, scene);
      node.material = stage.celestial(`cwm_${i}`, 'star', colHex);
      node.position = p;
      node.parent = root;
      createAtmosphereShell(scene, `cwh_${i}`, 0.72, colHex, node, 2.2, 0.85);
      pts.push(p);
    }
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (Vector3.Distance(pts[i], pts[j]) < 4.4) {
          const mid = Vector3.Center(pts[i], pts[j]).scale(0.84);
          const curve = [];
          for (let s = 0; s <= 10; s++) {
            const t = s / 10, it = 1 - t;
            curve.push(pts[i].scale(it * it).add(mid.scale(2 * it * t)).add(pts[j].scale(t * t)));
          }
          const t = MeshBuilder.CreateTube(`cf_${i}_${j}`, { path: curve, radius: 0.02, tessellation: 6 }, scene);
          t.material = stage.mat(`cfm_${i}_${j}`, '#c084fc', 0.55);
          t.parent = root;
          const g = MeshBuilder.CreateTube(`cfg_${i}_${j}`, { path: curve, radius: 0.07, tessellation: 6 }, scene);
          g.material = stage.mat(`cfgm_${i}_${j}`, '#6366f1', 0.13);
          g.parent = root;
        }
      }
    }
    stage.ps('cwDust', 450, new Color4(0.68, 0.42, 0.98, 0.45), new Color4(0.35, 0.78, 1.0, 0.4), 90, 5.0, 0.25);
    stage.updater = (dt) => { root.rotation.y += dt * 0.2; };
  }

  function show(id) {
    stage.clear();
    const { scene, root } = stage;
    stage.camera.radius = 14.5;

    switch (id) {
      // ==================== CORPOS CELESTES (15) ====================
      case 'estrelas': {
        // Todos os tipos espectrais lado a lado em escala comparativa: Supergigante Azul -> Gigante Vermelha -> Sol -> Anã Vermelha -> Anã Branca -> Anã Marrom
        stage.camera.radius = 17.5;
        const specs = [
          { x: -5.4, d: 3.1, col: '#60a5fa' }, // Supergigante Azul (O/B)
          { x: -2.0, d: 2.5, col: '#ef4444' }, // Gigante Vermelha (M)
          { x: 0.9, d: 1.45, col: '#f5b942' }, // Anã Amarela (Sol - G)
          { x: 2.9, d: 0.95, col: '#f97316' }, // Anã Vermelha (M)
          { x: 4.4, d: 0.52, col: '#f8fafc' }, // Anã Branca
          { x: 5.7, d: 0.72, col: '#7c2d12' }  // Anã Marrom
        ];
        const stars = specs.map((s, i) => {
          const st = buildLivingStar(scene, `st_${i}`, s.d, s.col, root);
          st.mesh.position.x = s.x;
          return st;
        });
        stage.updater = (dt, el) => {
          stars.forEach((st) => st.animate(dt, el));
        };
        break;
      }

      case 'pilares-criacao': {
        const specs = [
          { x: -2.2, h: 6.4, r: 0.85, col: '#a855f7' },
          { x: 0, h: 8.2, r: 1.05, col: '#38bdf8' },
          { x: 2.3, h: 5.2, r: 0.78, col: '#f5b942' }
        ];
        specs.forEach((s, i) => {
          const colM = MeshBuilder.CreateCylinder(`pil_${i}`, { height: s.h, diameterTop: s.r * 0.72, diameterBottom: s.r * 1.48, tessellation: 18 }, scene);
          colM.material = stage.mat(`pilm_${i}`, s.col, 0.6);
          colM.position.set(s.x, (s.h - 6.5) * 0.35, 0);
          colM.parent = root;
          const egg = MeshBuilder.CreateSphere(`egg_${i}`, { diameter: 0.42, segments: 12 }, scene);
          egg.material = stage.mat(`eggm_${i}`, '#fff8dc');
          egg.position.set(s.x, s.h * 0.52 + (s.h - 6.5) * 0.35, 0);
          egg.parent = root;
        });
        stage.ps('pilPs', 650, new Color4(0.68, 0.34, 0.98, 0.6), new Color4(0.22, 0.76, 1.0, 0.55), 130, 4.2, 0.35);
        stage.updater = (dt) => { root.rotation.y += dt * 0.16; };
        break;
      }

      case 'nebulosas': {
        const clouds = [
          { pos: new Vector3(-1.4, 0.5, 0.3), r: 2.3, col: '#a855f7' },
          { pos: new Vector3(1.5, -0.4, -0.4), r: 2.0, col: '#38bdf8' },
          { pos: new Vector3(0, 0.2, 0.9), r: 1.6, col: '#f59e0b' }
        ];
        clouds.forEach((c, i) => {
          const m = MeshBuilder.CreateIcoSphere(`neb_${i}`, { radius: c.r, subdivisions: 2 }, scene);
          m.material = stage.mat(`nm_${i}`, c.col, 0.3);
          m.position = c.pos;
          m.parent = root;
        });
        for (let i = 0; i < 10; i++) {
          const st = MeshBuilder.CreateSphere(`yso_${i}`, { diameter: 0.24, segments: 10 }, scene);
          st.material = stage.mat(`ym_${i}`, '#fff8dc');
          st.position.set((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.0, (Math.random() - 0.5) * 3.0);
          st.parent = root;
        }
        stage.ps('nebPs', 700, new Color4(0.68, 0.34, 0.98, 0.65), new Color4(0.22, 0.76, 1.0, 0.6), 140, 4.4, 0.4);
        stage.updater = (dt) => { root.rotation.y += dt * 0.18; };
        break;
      }

      case 'galaxias': {
        const bulge = MeshBuilder.CreateSphere('bulge', { diameter: 2.0, segments: 24 }, scene);
        bulge.material = stage.mat('bm', '#fff3c4');
        bulge.scaling.y = 0.55;
        bulge.parent = root;
        for (let i = 0; i < 110; i++) {
          const arm = i % 2;
          const t = i / 110;
          const r = 1.0 + t * 5.8;
          const a = arm * Math.PI + t * 5.4 + (Math.random() - 0.5) * 0.35;
          const st = MeshBuilder.CreateSphere(`gs_${i}`, { diameter: 0.12 + (1 - t) * 0.14, segments: 6 }, scene);
          st.material = stage.mat(`gsm_${i}`, t < 0.35 ? '#fde68a' : t < 0.7 ? '#38bdf8' : '#a855f7');
          st.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.35, Math.sin(a) * r);
          st.parent = root;
        }
        root.rotation.x = 0.45;
        stage.updater = (dt) => { root.rotation.y += dt * 0.32; };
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
        moon.material = stage.celestial('mm', 'rock', '#cbd5e1');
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
          { x: -5.2, d: 0.9, col: '#e06c38', kind: 'rock' },
          { x: -3.2, d: 1.2, col: '#38bdf8', kind: 'earth' },
          { x: -0.4, d: 2.55, col: '#d97706', kind: 'gas' },
          { x: 3.0, d: 2.0, col: '#facc15', kind: 'gas', rings: true },
          { x: 5.8, d: 1.45, col: '#22d3ee', kind: 'gas' }
        ];
        const planets = pSpecs.map((p, i) => {
          const m = MeshBuilder.CreateSphere(`pl_${i}`, { diameter: p.d, segments: 28 }, scene);
          m.material = stage.celestial(`plm_${i}`, p.kind, p.col);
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
          { r: 2.8, d: 0.48, col: '#eab308', kind: 'gas', sp: 1.3 },
          { r: 4.1, d: 0.68, col: '#38bdf8', kind: 'earth', sp: 0.95, hab: true },
          { r: 5.5, d: 0.54, col: '#e06c38', kind: 'rock', sp: 0.72 },
          { r: 7.4, d: 1.15, col: '#d97706', kind: 'gas', sp: 0.45 }
        ];
        const ms = orbs.map((o, i) => {
          stage.ring(`so_${i}`, o.r, o.hab ? '#10b981' : '#f5b942', o.hab ? 0.045 : 0.022, o.hab ? 0.62 : 0.3);
          const p = MeshBuilder.CreateSphere(`sp_${i}`, { diameter: o.d, segments: 22 }, scene);
          p.material = stage.celestial(`spm_${i}`, o.kind, o.col);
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
        const nuc = MeshBuilder.CreateIcoSphere('cometNuc', { radius: 0.65, subdivisions: 1 }, scene);
        nuc.material = stage.mat('cnm', '#e0f2fe');
        nuc.position.x = -3.0;
        nuc.parent = root;
        const ionTail = MeshBuilder.CreateCylinder('ionTail', { height: 8.5, diameterTop: 1.6, diameterBottom: 0.15, tessellation: 16 }, scene);
        ionTail.material = stage.mat('itm', '#38bdf8', 0.45);
        ionTail.rotation.z = -Math.PI / 2;
        ionTail.position.x = 1.4;
        ionTail.parent = root;
        const dustTail = MeshBuilder.CreateCylinder('dustTail', { height: 7.5, diameterTop: 2.1, diameterBottom: 0.25, tessellation: 16 }, scene);
        dustTail.material = stage.mat('dtm', '#fde68a', 0.28);
        dustTail.rotation.z = -Math.PI / 2 + 0.18;
        dustTail.position.set(1.0, 0.75, 0);
        dustTail.parent = root;
        stage.updater = (dt) => { nuc.rotation.x += dt * 1.4; nuc.rotation.y += dt * 1.1; };
        break;
      }

      case 'asteroides-meteoros': {
        const rock = MeshBuilder.CreatePolyhedron('astMain', { type: 2, size: 1.45 }, scene);
        rock.material = stage.celestial('arm', 'rock', '#a8a29e');
        rock.scaling.set(1.3, 0.85, 1.0);
        rock.parent = root;
        const fire = stage.ps('metFire', 450, new Color4(1.0, 0.55, 0.12, 0.9), new Color4(1.0, 0.2, 0.05, 0.7), 160, 1.1, 2.8);
        fire.direction1 = new Vector3(4, 1.5, 0);
        fire.direction2 = new Vector3(5, -1.5, 0);
        stage.updater = (dt) => { rock.rotation.x += dt * 1.2; rock.rotation.y += dt * 1.6; };
        break;
      }

      case 'cinturao-asteroides': {
        const star = MeshBuilder.CreateSphere('cbSun', { diameter: 1.8, segments: 20 }, scene);
        star.material = stage.mat('cbsm', '#f5b942');
        star.parent = root;
        const rocks = [];
        for (let i = 0; i < 65; i++) {
          const a = (i / 65) * Math.PI * 2 + Math.random() * 0.2;
          const r = 4.0 + Math.random() * 2.2;
          const rk = MeshBuilder.CreatePolyhedron(`cr_${i}`, { type: 1, size: 0.16 + Math.random() * 0.2 }, scene);
          rk.material = stage.mat(`crm_${i}`, i % 3 === 0 ? '#cbd5e1' : '#a8a29e');
          rk.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 0.7, Math.sin(a) * r);
          rk.parent = root;
          rocks.push(rk);
        }
        stage.updater = (dt) => {
          root.rotation.y += dt * 0.35;
          rocks.forEach((r) => { r.rotation.x += dt * 1.5; });
        };
        break;
      }

      case 'disco-protoplanetario': {
        const pStar = MeshBuilder.CreateSphere('pStar', { diameter: 1.8, segments: 24 }, scene);
        pStar.material = stage.mat('psm', '#fff3c4');
        pStar.parent = root;
        const d1 = stage.ring('pd1', 3.0, '#f59e0b', 0.45, 0.65);
        d1.scaling.y = 0.12;
        const d2 = stage.ring('pd2', 5.0, '#d97706', 0.55, 0.42);
        d2.scaling.y = 0.1;
        const jet = MeshBuilder.CreateCylinder('hhJet', { height: 11, diameterTop: 0.7, diameterBottom: 0.1, tessellation: 14 }, scene);
        jet.material = stage.mat('hhm', '#38bdf8', 0.45);
        jet.parent = root;
        stage.updater = (dt) => { d1.rotation.y += dt * 1.1; d2.rotation.y -= dt * 0.55; };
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
        const gal = MeshBuilder.CreateSphere('hgGal', { diameter: 1.6, segments: 20 }, scene);
        gal.material = stage.mat('hggm', '#fde68a');
        gal.scaling.y = 0.32;
        gal.parent = root;
        const disk = stage.ring('hgDisk', 2.5, '#f5b942', 0.24, 0.68);
        disk.scaling.y = 0.16;
        const halo = MeshBuilder.CreateSphere('hgHalo', { diameter: 8.2, segments: 24 }, scene);
        halo.material = stage.mat('hghm', '#38bdf8', 0.22, true);
        halo.parent = root;
        stage.updater = (dt) => { halo.rotation.y += dt * 0.2; disk.rotation.y += dt * 0.9; };
        break;
      }

      case 'teia-cosmica': {
        buildCosmicWeb(24);
        break;
      }

      // ==================== FENÔMENOS CÓSMICOS (11) ====================
      case 'supernova': {
        const core = MeshBuilder.CreateSphere('snC', { diameter: 1.1, segments: 20 }, scene);
        core.material = stage.mat('snCm', '#ffffff');
        core.parent = root;
        const shock1 = stage.ring('snS1', 2.2, '#f5b942', 0.22, 0.8);
        const shock2 = stage.ring('snS2', 3.4, '#38bdf8', 0.18, 0.65);
        shock2.rotation.x = 0.8;
        stage.ps('snPs', 900, new Color4(1.0, 0.78, 0.25, 0.9), new Color4(0.25, 0.78, 1.0, 0.75), 240, 1.2, 4.8);
        stage.updater = (dt, el) => {
          const s = 0.6 + ((el * 0.6) % 1) * 2.2;
          shock1.scaling.setAll(s);
          shock2.scaling.setAll(0.6 + ((el * 0.6 + 0.5) % 1) * 2.2);
          shock1.rotation.y += dt;
        };
        break;
      }

      case 'kilonova': {
        // Duas estrelas de nêutrons espiralando + ondas gravitacionais + nuvem de ouro
        const n1 = MeshBuilder.CreateSphere('kn1', { diameter: 0.95, segments: 20 }, scene);
        const n2 = MeshBuilder.CreateSphere('kn2', { diameter: 0.95, segments: 20 }, scene);
        n1.material = stage.mat('knm1', '#7dd3fc');
        n2.material = stage.mat('knm2', '#a855f7');
        n1.parent = root;
        n2.parent = root;
        const gw1 = stage.ring('gw1', 3.2, '#f5b942', 0.06, 0.65);
        const gw2 = stage.ring('gw2', 5.0, '#fbbf24', 0.05, 0.42);
        stage.ps('knGold', 600, new Color4(1.0, 0.82, 0.22, 0.85), new Color4(0.68, 0.35, 0.98, 0.7), 160, 1.5, 3.2);
        stage.updater = (dt, el) => {
          const a = el * 4.5;
          const r = 1.25 + Math.sin(el * 2) * 0.35;
          n1.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
          n2.position.set(-Math.cos(a) * r, 0, -Math.sin(a) * r);
          gw1.scaling.setAll(0.8 + ((el * 0.7) % 1) * 1.4);
          gw2.scaling.setAll(0.8 + ((el * 0.7 + 0.5) % 1) * 1.4);
        };
        break;
      }

      case 'hipernova': {
        const core = MeshBuilder.CreateSphere('hnC', { diameter: 1.8, segments: 24 }, scene);
        core.material = stage.mat('hnCm', '#fef08a');
        core.parent = root;
        const grb = MeshBuilder.CreateCylinder('grbJet', { height: 15, diameterTop: 1.6, diameterBottom: 0.15, tessellation: 16 }, scene);
        grb.material = stage.mat('grbm', '#c084fc', 0.65);
        grb.parent = root;
        const shell = MeshBuilder.CreateSphere('hnSh', { diameter: 5.5, segments: 22 }, scene);
        shell.material = stage.mat('hnShm', '#fb7185', 0.24, true);
        shell.parent = root;
        stage.ps('hnPs', 950, new Color4(1.0, 0.3, 0.5, 0.9), new Color4(0.75, 0.4, 1.0, 0.85), 260, 1.4, 5.5);
        stage.updater = (dt, el) => {
          shell.scaling.setAll(0.85 + Math.sin(el * 3) * 0.2);
          shell.rotation.y += dt * 0.8;
        };
        break;
      }

      case 'vento-solar': {
        const sun = MeshBuilder.CreateSphere('vsSun', { diameter: 2.8, segments: 24 }, scene);
        sun.material = stage.mat('vssm', '#f5b942');
        sun.position.x = -3.8;
        sun.parent = root;
        const planet = MeshBuilder.CreateSphere('vsP', { diameter: 1.3, segments: 20 }, scene);
        planet.material = stage.mat('vspm', '#38bdf8');
        planet.position.x = 3.2;
        planet.parent = root;
        const shield = stage.ring('vsMag', 1.35, '#10b981', 0.06, 0.72, planet);
        shield.rotation.y = Math.PI / 2;
        const ps = stage.ps('vsPs', 650, new Color4(1.0, 0.82, 0.3, 0.85), new Color4(0.22, 0.8, 1.0, 0.65), 200, 1.2, 5.2);
        ps.emitter = new Vector3(-2.6, 0, 0);
        ps.direction1 = new Vector3(6, 1.6, 1.2);
        ps.direction2 = new Vector3(6, -1.6, -1.2);
        stage.updater = (dt) => { planet.rotation.y += dt * 0.8; };
        break;
      }

      case 'ejecao-coronal': {
        const sun = MeshBuilder.CreateSphere('cmeSun', { diameter: 3.4, segments: 28 }, scene);
        sun.material = stage.mat('cmesm', '#f97316');
        sun.position.x = -2.8;
        sun.parent = root;
        const loop = stage.ring('cmeLoop', 2.4, '#ef4444', 0.24, 0.82);
        loop.position.x = 0.4;
        const bubble = MeshBuilder.CreateIcoSphere('cmeBub', { radius: 1.6, subdivisions: 2 }, scene);
        bubble.material = stage.mat('cmebm', '#fb7185', 0.42);
        bubble.parent = root;
        stage.updater = (dt, el) => {
          const t = (el * 0.55) % 1;
          bubble.position.x = -1.0 + t * 6.5;
          bubble.scaling.setAll(0.6 + t * 1.4);
          loop.rotation.z += dt * 0.6;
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
        const target = MeshBuilder.CreateSphere('rcEarth', { diameter: 2.2, segments: 24 }, scene);
        target.material = stage.mat('rcem', '#2563eb');
        target.parent = root;
        const rays = [];
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2;
          const start = new Vector3(Math.cos(ang) * 7, (Math.random() - 0.5) * 5, Math.sin(ang) * 7);
          const end = new Vector3(Math.cos(ang) * 1.2, (Math.random() - 0.5) * 1.2, Math.sin(ang) * 1.2);
          const ray = MeshBuilder.CreateTube(`cr_${i}`, { path: [start, end], radius: 0.035, tessellation: 6 }, scene);
          ray.material = stage.mat(`crm_${i}`, i % 2 === 0 ? '#fef08a' : '#38bdf8', 0.75);
          ray.parent = root;
          rays.push(ray);
        }
        stage.updater = (dt, el) => {
          root.rotation.y += dt * 0.35;
          rays.forEach((r, i) => { r.material.alpha = 0.25 + Math.abs(Math.sin(el * 4 + i)) * 0.75; });
        };
        break;
      }

      case 'blazares': {
        // Jato relativístico apontado quase direto para o observador!
        const bh = MeshBuilder.CreateSphere('blzBH', { diameter: 2.2, segments: 24 }, scene);
        const bm = new StandardMaterial('blzM', scene);
        bm.diffuseColor = Color3.Black();
        bm.emissiveColor = Color3.Black();
        bh.material = bm;
        bh.parent = root;
        const disk = stage.ring('blzD', 3.4, '#f59e0b', 0.32, 0.78);
        disk.rotation.x = Math.PI / 2;
        const jet = MeshBuilder.CreateCylinder('blzJet', { height: 14, diameterTop: 2.4, diameterBottom: 0.2, tessellation: 18 }, scene);
        jet.material = stage.mat('blzJm', '#7dd3fc', 0.62);
        jet.rotation.x = Math.PI / 2;
        jet.parent = root;
        stage.ps('blzPs', 700, new Color4(0.4, 0.85, 1.0, 0.9), new Color4(1.0, 0.9, 0.5, 0.85), 220, 1.0, 6.0);
        stage.updater = (dt) => { disk.rotation.z += dt * 1.8; };
        break;
      }

      case 'colisao-corpos': {
        // Colisão Terra + Theia com anel de detritos incandescentes
        const p1 = MeshBuilder.CreateSphere('colP1', { diameter: 2.8, segments: 32 }, scene);
        p1.material = stage.celestial('cp1m', 'earth', '#38bdf8');
        p1.parent = root;
        const p2 = MeshBuilder.CreateSphere('colP2', { diameter: 1.5, segments: 24 }, scene);
        p2.material = stage.celestial('cp2m', 'rock', '#ef4444');
        p2.parent = root;
        const debris = stage.ring('colDeb', 3.5, '#f97316', 0.22, 0.65);
        stage.ps('colPs', 650, new Color4(1.0, 0.5, 0.1, 0.9), new Color4(1.0, 0.85, 0.35, 0.8), 180, 1.6, 3.6);
        stage.updater = (dt, el) => {
          const t = (el * 0.45) % 1;
          p2.position.set(5.2 * (1 - t) + 1.4, 1.2 * (1 - t), 0);
          debris.rotation.y += dt * 1.1;
          debris.scaling.setAll(0.5 + t * 1.0);
        };
        break;
      }

      case 'disco-acrecao':
      default: {
        const core = MeshBuilder.CreateSphere('accC', { diameter: 1.75, segments: 28 }, scene);
        core.material = stage.celestial('accm', 'star', '#e0f2fe');
        core.parent = root;
        const spiral = createRadialDiskMesh(scene, 'accSpiral', 11.5, 'accretion', '#f59e0b', root);
        spiral.rotation.x = 0.1;
        stage.updater = (dt) => {
          spiral.rotation.y += dt * 1.6;
          core.rotation.y += dt * 0.8;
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

    if (key === 'energia-escura') {
      const shells = [];
      for (let i = 0; i < 3; i++) {
        const sp = MeshBuilder.CreateSphere(`de_${i}`, { diameter: 3.5 + i * 2.4, segments: 18 }, scene);
        sp.material = stage.mat(`dem_${i}`, '#a855f7', 0.24 - i * 0.05, true);
        sp.parent = root;
        shells.push(sp);
      }
      stage.ps('dePs', 600, new Color4(0.66, 0.33, 0.97, 0.85), new Color4(0.5, 0.55, 1.0, 0.65), 160, 2.0, 4.4);
      stage.updater = (dt, el) => {
        shells.forEach((s, idx) => {
          s.scaling.setAll(1 + ((el * 0.35 + idx * 0.33) % 1) * 0.55);
          s.rotation.y += dt * 0.2;
        });
      };
    } else if (key === 'materia-escura') {
      const core = MeshBuilder.CreateSphere('dm_gal', { diameter: 1.5, segments: 20 }, scene);
      core.material = stage.mat('dm_gm', '#fde68a');
      core.scaling.y = 0.35;
      core.parent = root;
      const disk = stage.ring('dm_disk', 2.4, '#f5b942', 0.22, 0.65);
      disk.scaling.y = 0.18;
      const halo = MeshBuilder.CreateSphere('dm_halo', { diameter: 7.8, segments: 24 }, scene);
      halo.material = stage.mat('dm_hm', '#38bdf8', 0.22, true);
      halo.parent = root;
      stage.ps('dmPs', 550, new Color4(0.22, 0.74, 0.97, 0.75), new Color4(0.4, 0.5, 1.0, 0.5), 130, 4.0, 0.4);
      stage.updater = (dt) => { halo.rotation.y += dt * 0.22; disk.rotation.y += dt * 0.9; };
    } else if (key === 'materia-barionica') {
      const nuc = MeshBuilder.CreateSphere('bar_nuc', { diameter: 1.9, segments: 24 }, scene);
      nuc.material = stage.mat('bar_nm', '#f5b942');
      nuc.parent = root;
      const orbits = [
        { r: 3.4, rx: 0.4, rz: 0.2, speed: 2.2 },
        { r: 4.2, rx: -0.7, rz: 0.6, speed: -1.8 },
        { r: 5.0, rx: 0.9, rz: -0.5, speed: 1.5 }
      ];
      const electrons = orbits.map((o, idx) => {
        const ring = stage.ring(`bo_${idx}`, o.r, '#fde68a', 0.035, 0.48);
        ring.rotation.x = o.rx;
        ring.rotation.z = o.rz;
        const el = MeshBuilder.CreateSphere(`be_${idx}`, { diameter: 0.48, segments: 14 }, scene);
        el.material = stage.mat(`bem_${idx}`, '#38bdf8');
        el.parent = ring;
        return { el, r: o.r, speed: o.speed, phase: idx * 2.1 };
      });
      stage.updater = (dt, t) => {
        electrons.forEach((e) => {
          const a = t * e.speed + e.phase;
          e.el.position.set(Math.cos(a) * e.r, 0, Math.sin(a) * e.r);
        });
      };
    } else if (key === 'teia-cosmica') {
      const pts = [];
      for (let i = 0; i < 20; i++) {
        const a = i * 1.9;
        const r = 2.0 + (i % 4) * 1.25;
        const p = new Vector3(Math.cos(a) * r, ((i % 5) - 2) * 1.4, Math.sin(a) * r);
        const colHex = i % 3 === 0 ? '#fde68a' : '#38bdf8';
        const node = MeshBuilder.CreateSphere(`tw_${i}`, { diameter: 0.28, segments: 14 }, scene);
        node.material = stage.celestial(`twm_${i}`, 'star', colHex);
        node.position = p;
        node.parent = root;
        createAtmosphereShell(scene, `twh_${i}`, 0.74, colHex, node, 2.2, 0.85);
        pts.push(p);
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          if (Vector3.Distance(pts[i], pts[j]) < 4.5) {
            const mid = Vector3.Center(pts[i], pts[j]).scale(0.84);
            const curve = [];
            for (let s = 0; s <= 10; s++) {
              const t = s / 10, it = 1 - t;
              curve.push(pts[i].scale(it * it).add(mid.scale(2 * it * t)).add(pts[j].scale(t * t)));
            }
            const t = MeshBuilder.CreateTube(`tf_${i}_${j}`, { path: curve, radius: 0.02, tessellation: 6 }, scene);
            t.material = stage.mat(`tfm_${i}_${j}`, '#c084fc', 0.55);
            t.parent = root;
            const g = MeshBuilder.CreateTube(`tfg_${i}_${j}`, { path: curve, radius: 0.07, tessellation: 6 }, scene);
            g.material = stage.mat(`tfgm_${i}_${j}`, '#6366f1', 0.13);
            g.parent = root;
          }
        }
      }
      stage.ps('twDust', 420, new Color4(0.68, 0.42, 0.98, 0.45), new Color4(0.35, 0.78, 1.0, 0.4), 85, 5.0, 0.25);
      stage.updater = (dt) => { root.rotation.y += dt * 0.2; };
    } else {
      const matter = MeshBuilder.CreateSphere('mat_p', { diameter: 1.2, segments: 20 }, scene);
      matter.material = stage.mat('mat_pm', '#f5b942');
      matter.parent = root;
      const anti = MeshBuilder.CreateSphere('ant_p', { diameter: 1.2, segments: 20 }, scene);
      anti.material = stage.mat('ant_pm', '#ef4444');
      anti.parent = root;
      const ring = stage.ring('ann_ring', 3.2, '#fb7185', 0.04, 0.55);
      stage.updater = (dt, el) => {
        const r = 1.3 + Math.abs(Math.sin(el * 1.4)) * 2.2;
        const a = el * 2.6;
        matter.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        anti.position.set(-Math.cos(a) * r, 0, -Math.sin(a) * r);
        ring.scaling.setAll(0.6 + (r / 3.5) * 0.6);
      };
    }
  }

  show('energia-escura');
  return { show };
}
