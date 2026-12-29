import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';
import { createHazardMesh } from './hazardHelper.js';
import {
  buildLivingStar,
  createCelestialMaterial,
  createCloudMaterial,
  createAtmosphereShell,
  createRadialDiskMesh
} from '../core/ProceduralMaterials.js';

/**
 * ERA V — Nascimento do Sistema Solar (9,2 bi de anos / há 4,6 bi)
 * Vitória: Consolidar os 5 planetas em órbita antes que o disco protoplanetário colapse (~28 s).
 * Mecânica de Defesa: 2 Planetesimais Errantes (laranja-fogo) drenam estabilidade enquanto ativos —
 * clique neles para destruí-los e ganhar +14% de estabilidade orbital!
 * Falha: Órbitas Caóticas / Terra Ejetada para o Espaço Interestelar.
 */
export class Era5SolarSystem {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.formedCount = 0;
    this.totalSteps = 5;
    this.stability = 100;
    this.ended = false;
    this.planets = [];
    this.asteroids = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(24, Math.PI / 2.6);

    this.livingSun = buildLivingStar(this.scene, 'protoSun', 3.2, '#f59e0b', this.root);
    this.sun = this.livingSun.mesh;
    this.sun.isPickable = false;

    const ps = new ParticleSystem('protoDisk', 700, this.scene);
    ps.particleTexture = this.engine.particleTex;
    ps.emitter = Vector3.Zero();
    ps.createCylinderEmitter(11.5, 0.35, 0.85, 0);
    ps.color1 = new Color4(1.0, 0.78, 0.35, 0.5);
    ps.color2 = new Color4(0.65, 0.75, 0.95, 0.4);
    ps.colorDead = new Color4(0.3, 0.35, 0.6, 0);
    ps.minSize = 0.08;
    ps.maxSize = 0.24;
    ps.minLifeTime = 2.0;
    ps.maxLifeTime = 4.0;
    ps.emitRate = 120;
    ps.minEmitPower = 0.05;
    ps.maxEmitPower = 0.15;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    this.particles.push(ps);

    const specs = [
      { name: 'Vênus', map: 'venus', radius: 3.6, size: 0.84, speed: 0.85, color: '#eab308', kind: 'gas', angle: 0.4 },
      { name: 'Terra (Zona Habitável)', radius: 5.2, size: 1.04, speed: 0.68, color: '#38bdf8', kind: 'earth', angle: 2.0, habitable: true },
      { name: 'Marte', map: 'mars', radius: 6.8, size: 0.80, speed: 0.55, color: '#e06c38', kind: 'rock', angle: 3.5 },
      { name: 'Júpiter', map: 'jupiter', radius: 9.0, size: 1.65, speed: 0.36, color: '#d97706', kind: 'gas', angle: 5.0 },
      { name: 'Saturno', map: 'saturn', radius: 11.4, size: 1.36, speed: 0.28, color: '#facc15', kind: 'gas', angle: 1.2, hasRings: true }
    ];

    specs.forEach((spec, idx) => {
      const orbitRing = this.engine.createOrbitRing(
        `solar_orbit_${idx}`,
        spec.radius,
        spec.habitable ? '#10b981' : '#f5b942',
        this.root,
        spec.habitable ? 0.045 : 0.025,
        0.18
      );
      orbitRing.isPickable = false;

      const mesh = MeshBuilder.CreateSphere(`planet_${idx}`, { diameter: spec.size, segments: 24 }, this.scene);
      const mat = new StandardMaterial(`planetMat_${idx}`, this.scene);
      const col = Color3.FromHexString(spec.color);
      mat.emissiveColor = col.scale(0.45);
      mat.diffuseColor = col;
      mat.wireframe = true;
      mesh.material = mat;
      mesh.parent = this.root;

      let saturnRing = null;
      if (spec.hasRings) {
        saturnRing = createRadialDiskMesh(this.scene, 'saturnRings', spec.size * 2.55, 'saturn', '#fde68a', mesh);
        saturnRing.rotation.x = 0.38;
        saturnRing.visibility = 0.35;
      }

      mesh.metadata = {
        interactive: true,
        type: 'planet',
        index: idx,
        formed: false,
        spec,
        orbitRing,
        saturnRing,
        label: `Consolidar Órbita: ${spec.name}`
      };
      this.planets.push(mesh);
    });

    // 2 Asteroides Errantes que drenam estabilidade orbital até serem interceptados!
    this.asteroids.push(
      createHazardMesh(this.scene, this.root, 'rogue_0', '🔥 ASTEROIDE ERRANTE — CLIQUE PARA DESTRUIR (+14% Estabilidade)', 6.0, 1.0, 1.15, 1.2, 'defend'),
      createHazardMesh(this.scene, this.root, 'rogue_1', '🔥 ASTEROIDE ERRANTE — CLIQUE PARA DESTRUIR (+14% Estabilidade)', 8.2, 4.2, -1.05, -1.2, 'defend')
    );

    this.hooks.onStability(100, 'Estabilidade Orbital');
    this.hooks.onProgress(0, this.totalSteps, 'Esculpa os 5 mundos e destrua os Asteroides Errantes laranja-fogo antes que desestabilizem as órbitas!');
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.ended) return;

    if (meta.type === 'defendHazard' && meta.active) {
      meta.active = false;
      meta.interactive = false;
      mesh.isVisible = false;
      this.stability = Math.min(100, this.stability + 14);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#fb923c', 80, 6.5);
      this.hooks.onInteract(2, this.totalSteps);
      this.hooks.onToast('Asteroide Errante interceptado! +14% de Estabilidade Orbital!');
      return;
    }

    if (meta.type !== 'planet' || meta.formed) return;

    meta.formed = true;
    meta.interactive = false;
    this.formedCount++;
    this.stability = Math.min(100, this.stability + 9);

    this.engine.spawnBurst(mesh.getAbsolutePosition(), meta.spec.color, 70, 5.2);
    this.hooks.onInteract(this.formedCount - 1, this.totalSteps);

    // Substitui o wireframe do embrião por material planetário realista 512px com relevo/nuvens!
    mesh.material.dispose();
    mesh.material = createCelestialMaterial(this.scene, `realPlanet_${meta.index}`, meta.spec.kind, meta.spec.color, meta.spec.map);
    if (meta.spec.habitable) {
      const clouds = MeshBuilder.CreateSphere('earthClouds', { diameter: meta.spec.size * 1.03, segments: 24 }, this.scene);
      clouds.material = createCloudMaterial(this.scene, 'earthCloudMat');
      clouds.parent = mesh;
      clouds.isPickable = false;
      createAtmosphereShell(this.scene, 'earthAtmoRim', meta.spec.size * 1.1, '#38bdf8', mesh, 3.2, 0.85);
    }
    meta.orbitRing.material.alpha = meta.spec.habitable ? 0.65 : 0.42;
    if (meta.saturnRing) meta.saturnRing.visibility = 1.0;

    if (this.formedCount >= this.totalSteps) {
      this.ended = true;
      this.asteroids.forEach((a) => { a.isVisible = false; a.metadata.interactive = false; });
      this.hooks.onProgress(this.totalSteps, this.totalSteps, 'Sistema Solar estabilizado! A Terra brilha na Zona Habitável com água líquida!');
      this.hooks.onEraComplete('Nosso lar cósmico foi formado há 4,6 bilhões de anos em órbitas estáveis!');
    } else {
      this.hooks.onProgress(this.formedCount, this.totalSteps, `${meta.spec.name} formado! (${this.formedCount}/${this.totalSteps})`);
    }
  }

  _fail() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onEraFail(
      'ÓRBITAS CAÓTICAS (TERRA EJETADA)',
      'As perturbações gravitacionais e impactos de planetesimais desestabilizaram o disco protoplanetário. A Terra foi arremessada para o espaço interestelar gelado, longe do calor do Sol.'
    );
  }

  update(dt, elapsed) {
    if (!this.ended) {
      const activeAsteroids = this.asteroids.filter((a) => a.metadata.active).length;
      const drain = 2.6 + activeAsteroids * 1.4; // Asteroides ativos drenam mais rápido!
      this.stability = Math.max(0, this.stability - dt * drain);
      this.hooks.onStability(this.stability, 'Estabilidade Orbital');
      if (this.stability <= 0) {
        this._fail();
        return;
      }
    }

    this.livingSun.animate(dt, elapsed);
    this.planets.forEach((p) => {
      const { spec, formed } = p.metadata;
      const a = spec.angle + elapsed * spec.speed;
      p.position.set(Math.cos(a) * spec.radius, 0, Math.sin(a) * spec.radius);
      p.rotation.y += dt * (formed ? 1.2 : 2.5);
      p.scaling.setAll(!formed ? 1.1 + Math.sin(elapsed * 5 + spec.angle) * 0.12 : 1.0);
    });

    this.asteroids.forEach((ast, idx) => {
      if (!ast.isVisible) return;
      const m = ast.metadata;
      const a = m.angle + elapsed * m.speed;
      ast.position.set(Math.cos(a) * m.radius, Math.sin(elapsed * 2.5 + idx) * m.yAmp, Math.sin(a) * m.radius);
      ast.rotation.x += dt * 3.2;
      ast.rotation.y += dt * 2.8;
    });
  }

  dispose() {
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
