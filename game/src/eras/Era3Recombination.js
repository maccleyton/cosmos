import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';
import { createHazardMesh } from './hazardHelper.js';
import { createNebulaPuff } from '../core/Fx.js';

/**
 * ERA III — Recombinação e a Primeira Luz (380.000 anos)
 * Vitória: Capturar 7 elétrons livres azuis antes que a estabilidade de resfriamento zere (~28 s).
 * Perigos: 2 Fótons Ionizantes de Alta Energia (vermelhos) — clicar reioniza o plasma (-30% estabilidade).
 * Falha: Plasma Eterno / Universo Opaco.
 */
export class Era3Recombination {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.capturedCount = 0;
    this.totalSteps = 7;
    this.stability = 100;
    this.ended = false;
    this.electrons = [];
    this.nuclei = [];
    this.hazards = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(18, Math.PI / 2.3);

    this.fogSphere = MeshBuilder.CreateSphere('primordialFog', { diameter: 24, segments: 24, sideOrientation: 1 }, this.scene);
    this.fogMat = new StandardMaterial('primordialFogMat', this.scene);
    this.fogMat.emissiveColor = new Color3(0.95, 0.56, 0.22);
    this.fogMat.alpha = 0.07;
    this.fogMat.disableLighting = true;
    this.fogSphere.material = this.fogMat;
    this.fogSphere.parent = this.root;
    this.fogSphere.isPickable = false;
    this.fogCloud = createNebulaPuff(this.scene, 'fogPuffs', this.root, {
      radius: 8, colors: ['#f59e0b', '#ea580c', '#fbbf24'], count: 150, alpha: 0.11, stretch: [1.2, 0.8, 1.2]
    });

    this.cmbParticles = new ParticleSystem('cmbPhotons', 800, this.scene);
    this.cmbParticles.particleTexture = this.engine.particleTex;
    this.cmbParticles.emitter = Vector3.Zero();
    this.cmbParticles.createSphereEmitter(9.5);
    this.cmbParticles.color1 = new Color4(1.0, 0.72, 0.3, 0.7);
    this.cmbParticles.color2 = new Color4(0.3, 0.78, 1.0, 0.75);
    this.cmbParticles.colorDead = new Color4(0.2, 0.6, 1.0, 0);
    this.cmbParticles.minSize = 0.12;
    this.cmbParticles.maxSize = 0.32;
    this.cmbParticles.minLifeTime = 1.0;
    this.cmbParticles.maxLifeTime = 2.4;
    this.cmbParticles.emitRate = 240;
    this.cmbParticles.minEmitPower = 0.2;
    this.cmbParticles.maxEmitPower = 0.8;
    this.cmbParticles.blendMode = ParticleSystem.BLENDMODE_ADD;
    this.cmbParticles.start();
    this.particles.push(this.cmbParticles);

    for (let i = 0; i < this.totalSteps; i++) {
      const a = (i / this.totalSteps) * Math.PI * 2;
      const dist = i === 0 ? 0 : 4.8;
      const nucleusPos = new Vector3(Math.cos(a) * dist, (i % 3 - 1) * 1.3, Math.sin(a) * dist);

      const nuc = MeshBuilder.CreateSphere(`atom_nuc_${i}`, { diameter: 0.75, segments: 18 }, this.scene);
      const nMat = new StandardMaterial(`atomNucMat_${i}`, this.scene);
      nMat.emissiveColor = new Color3(1.0, 0.78, 0.35);
      nuc.material = nMat;
      nuc.position = nucleusPos;
      nuc.parent = this.root;
      nuc.isPickable = false;

      const orbitRing = this.engine.createOrbitRing(`atom_orbit_${i}`, 1.35, '#38bdf8', nuc, 0.025, 0.12);
      orbitRing.rotation.x = 0.4 + i * 0.35;
      orbitRing.rotation.z = i * 0.25;
      orbitRing.isPickable = false;

      this.nuclei.push({ mesh: nuc, ring: orbitRing });

      const el = MeshBuilder.CreateSphere(`electron_${i}`, { diameter: 0.96, segments: 16 }, this.scene);
      const eMat = new StandardMaterial(`elMat_${i}`, this.scene);
      eMat.emissiveColor = new Color3(0.22, 0.85, 1.0);
      eMat.diffuseColor = new Color3(0.6, 0.95, 1.0);
      el.material = eMat;
      el.parent = this.root;
      el.metadata = {
        interactive: true,
        type: 'electron',
        index: i,
        label: `Capturar Elétron Livre #${i + 1}`,
        captured: false,
        phase: i * 1.15,
        wanderRadius: 6.2 + (i % 2) * 1.4
      };
      this.electrons.push(el);
    }

    this.hazards.push(
      createHazardMesh(this.scene, this.root, 'ion_0', '⚠ FÓTON IONIZANTE — NÃO CLIQUE! (-30% Estabilidade)', 6.0, 1.4, 1.1, 2.0, 'avoid'),
      createHazardMesh(this.scene, this.root, 'ion_1', '⚠ FÓTON IONIZANTE — NÃO CLIQUE! (-30% Estabilidade)', 7.0, 4.6, -1.0, -1.8, 'avoid')
    );

    this.hooks.onStability(100, 'Equilíbrio de Desacoplamento');
    this.hooks.onProgress(0, this.totalSteps, 'Capture os 7 Elétrons azuis para dissipar a névoa! Evite os Fótons Ionizantes vermelhos!');
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.ended) return;

    if (meta.type === 'avoidHazard') {
      this.stability = Math.max(0, this.stability - 30);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#ef4444', 75, 6);
      this.engine.triggerShake(0.9, 0.4);
      this.hooks.onHazardHit('Reionização violenta! −30% de Equilíbrio!');
      this.hooks.onStability(this.stability, 'Equilíbrio de Desacoplamento');
      if (this.stability <= 0) this._fail();
      return;
    }

    if (meta.type !== 'electron' || meta.captured) return;

    meta.captured = true;
    meta.interactive = false;
    this.capturedCount++;
    this.stability = Math.min(100, this.stability + 7);

    this.engine.spawnBurst(mesh.getAbsolutePosition(), '#38bdf8', 65, 5.5);
    this.hooks.onInteract(this.capturedCount - 1, this.totalSteps);

    mesh.scaling.setAll(0.55);
    const atom = this.nuclei[meta.index];
    atom.ring.material.alpha = 0.68;

    const clarity = this.capturedCount / this.totalSteps;
    this.fogMat.alpha = Math.max(0.0, 0.07 * (1 - clarity));
    this.fogCloud.scaling.setAll(1 + clarity * 1.6);
    if (clarity >= 1) this.fogCloud.dispose();
    this.cmbParticles.minEmitPower = 0.4 + clarity * 4.5;
    this.cmbParticles.maxEmitPower = 1.2 + clarity * 7.5;

    if (this.capturedCount >= this.totalSteps) {
      this.ended = true;
      this.hazards.forEach((h) => { h.isVisible = false; h.metadata.interactive = false; });
      this.hooks.onProgress(this.totalSteps, this.totalSteps, 'HAJA LUZ! O universo tornou-se transparente — o Fundo Cósmico viaja livre!');
      this.hooks.onEraComplete('Você completou a Recombinação! A primeira luz livre agora cruza o cosmos.');
    } else {
      this.hooks.onProgress(this.capturedCount, this.totalSteps, `Átomo estabilizado! Transparência cósmica: ${Math.round(clarity * 100)}%`);
    }
  }

  _fail() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onEraFail(
      'UNIVERSO OPACO (PLASMA ETERNO)',
      'A reionização impediu que os elétrons permanecessem ligados aos núcleos. A luz ficou presa na névoa primordial e as estrelas nunca puderam brilhar.'
    );
  }

  update(dt, elapsed) {
    if (!this.ended) {
      this.stability = Math.max(0, this.stability - dt * 3.5);
      this.hooks.onStability(this.stability, 'Equilíbrio de Desacoplamento');
      if (this.stability <= 0) {
        this._fail();
        return;
      }
    }

    this.electrons.forEach((el) => {
      const meta = el.metadata;
      const atom = this.nuclei[meta.index];
      if (!meta.captured) {
        const t = elapsed * 1.25 + meta.phase;
        el.position.set(
          Math.cos(t) * meta.wanderRadius,
          Math.sin(t * 1.5) * 2.6,
          Math.sin(t * 0.9) * meta.wanderRadius
        );
      } else {
        const orbitAngle = elapsed * 3.4 + meta.phase;
        const center = atom.mesh.position;
        const target = new Vector3(
          center.x + Math.cos(orbitAngle) * 1.35,
          center.y + Math.sin(orbitAngle) * 0.55,
          center.z + Math.sin(orbitAngle) * 1.35
        );
        el.position = Vector3.Lerp(el.position, target, dt * 8);
      }
    });

    if (!this.fogCloud.isDisposed()) this.fogCloud.rotation.y += dt * 0.12;

    this.nuclei.forEach((n, i) => {
      n.ring.rotation.y += dt * (0.6 + i * 0.08);
    });

    this.hazards.forEach((h, idx) => {
      if (!h.isVisible) return;
      const m = h.metadata;
      const a = m.angle + elapsed * m.speed;
      h.position.set(Math.cos(a) * m.radius, Math.cos(elapsed * 2.2 + idx) * m.yAmp, Math.sin(a) * m.radius);
      h.rotation.x += dt * 3.2;
      h.rotation.y += dt * 2.8;
    });
  }

  dispose() {
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
