import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';
import { createMoleculeMesh } from '../core/Fx.js';
import { createHazardMesh } from './hazardHelper.js';
import {
  createCelestialMaterial,
  createCloudMaterial,
  createAtmosphereShell
} from '../core/ProceduralMaterials.js';

/**
 * ERA VI — Origem da Vida na Terra (4,0 -> 3,5 bilhões de anos atrás)
 * Vitória: Sintetizar os 6 blocos moleculares para montar a Dupla Hélice de DNA 3D antes da esterilização (~28 s).
 * Perigos: 2 Pulses de Radiação UV Intensa (vermelhos) — clicar rompe ligações orgânicas (-28% integridade).
 * Falha: Terra Estéril / Química Quebrada.
 */
export class Era6OriginOfLife {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.blocksDone = 0;
    this.totalSteps = 6;
    this.stability = 100;
    this.ended = false;
    this.molecules = [];
    this.dnaPairs = [];
    this.hazards = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(18, Math.PI / 2.25);

    this.earth = MeshBuilder.CreateSphere('primitiveEarth', { diameter: 3.8, segments: 36 }, this.scene);
    this.earthMat = createCelestialMaterial(this.scene, 'primEarthMat', 'earth', '#10b981');
    this.earth.material = this.earthMat;
    this.earth.parent = this.root;
    this.earth.isPickable = false;

    this.clouds = MeshBuilder.CreateSphere('primClouds', { diameter: 3.9, segments: 32 }, this.scene);
    this.clouds.material = createCloudMaterial(this.scene, 'primCloudMat', '#e2e8f0');
    this.clouds.parent = this.earth;
    this.clouds.isPickable = false;

    this.atmo = createAtmosphereShell(this.scene, 'earthAtmo', 4.15, '#10b981', this.earth, 3.2, 0.75);
    this.atmoMat = this.atmo.material;

    this.dnaRoot = MeshBuilder.CreateBox('dnaAnchor', { size: 0.01 }, this.scene);
    this.dnaRoot.isVisible = false;
    this.dnaRoot.parent = this.root;
    this.dnaRoot.position.set(4.6, 0, 0);

    // Esqueletos helicoidais contínuos da Dupla Hélice de DNA 3D
    const strandA = [], strandB = [];
    for (let s = 0; s <= 48; s++) {
      const t = s / 48;
      const y = (t - 0.5) * 7.4;
      const ang = t * 11 * 0.58;
      strandA.push(new Vector3(Math.cos(ang) * 1.05, y, Math.sin(ang) * 1.05));
      strandB.push(new Vector3(-Math.cos(ang) * 1.05, y, -Math.sin(ang) * 1.05));
    }
    const tubeA = MeshBuilder.CreateTube('dnaStrandA', { path: strandA, radius: 0.055, tessellation: 10 }, this.scene);
    const tubeB = MeshBuilder.CreateTube('dnaStrandB', { path: strandB, radius: 0.055, tessellation: 10 }, this.scene);
    const stMatA = new StandardMaterial('dnaStMatA', this.scene);
    const stMatB = new StandardMaterial('dnaStMatB', this.scene);
    stMatA.emissiveColor = new Color3(0.08, 0.72, 0.52);
    stMatB.emissiveColor = new Color3(0.22, 0.72, 0.96);
    tubeA.material = stMatA;
    tubeB.material = stMatB;
    tubeA.parent = this.dnaRoot;
    tubeB.parent = this.dnaRoot;
    tubeA.isPickable = false;
    tubeB.isPickable = false;

    for (let i = 0; i < 12; i++) {
      const y = (i - 5.5) * 0.65;
      const angle = i * 0.58;
      const r = 1.05;

      const left = MeshBuilder.CreateSphere(`dna_l_${i}`, { diameter: 0.34, segments: 12 }, this.scene);
      const right = MeshBuilder.CreateSphere(`dna_r_${i}`, { diameter: 0.34, segments: 12 }, this.scene);
      const bar = MeshBuilder.CreateCylinder(`dna_b_${i}`, { height: r * 2, diameter: 0.1 }, this.scene);

      const mL = new StandardMaterial(`dnaML_${i}`, this.scene);
      const mR = new StandardMaterial(`dnaMR_${i}`, this.scene);
      const mB = new StandardMaterial(`dnaMB_${i}`, this.scene);
      mL.emissiveColor = new Color3(0.08, 0.22, 0.2);
      mR.emissiveColor = new Color3(0.08, 0.22, 0.2);
      mB.emissiveColor = new Color3(0.1, 0.18, 0.22);
      mL.alpha = 0.25;
      mR.alpha = 0.25;
      mB.alpha = 0.2;

      left.material = mL;
      right.material = mR;
      bar.material = mB;

      left.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      right.position.set(-Math.cos(angle) * r, y, -Math.sin(angle) * r);
      bar.position.set(0, y, 0);
      bar.rotation.z = Math.PI / 2;
      bar.rotation.y = -angle;

      left.parent = this.dnaRoot;
      right.parent = this.dnaRoot;
      bar.parent = this.dnaRoot;
      left.isPickable = false;
      right.isPickable = false;
      bar.isPickable = false;

      this.dnaPairs.push({ left, right, bar });
    }

    const molSpecs = [
      { name: 'Água Primordial (H₂O)', color: '#38bdf8', angle: 0.3, radius: 5.5, y: 1.6 },
      { name: 'Cadeias de Carbono (C)', color: '#f5b942', angle: 1.35, radius: 6.0, y: -1.4 },
      { name: 'Aminoácidos (Proteínas)', color: '#10b981', angle: 2.4, radius: 5.6, y: 1.2 },
      { name: 'Membrana Lipídica', color: '#a855f7', angle: 3.45, radius: 6.2, y: -1.1 },
      { name: 'Nucleotídeos (RNA/DNA)', color: '#34d399', angle: 4.5, radius: 5.5, y: 1.8 },
      { name: 'Energia Celular (ATP)', color: '#fbbf24', angle: 5.55, radius: 6.1, y: -1.5 }
    ];

    molSpecs.forEach((spec, idx) => {
      const mol = createMoleculeMesh(this.scene, `mol_${idx}`, 0.72);
      const mat = new StandardMaterial(`molMat_${idx}`, this.scene);
      const col = Color3.FromHexString(spec.color);
      mat.emissiveColor = col.scale(0.42);
      mat.diffuseColor = col;
      mol.material = mat;
      mol.parent = this.root;
      mol.metadata = {
        interactive: true,
        type: 'molecule',
        index: idx,
        collected: false,
        spec,
        label: `Sintetizar Bloco da Vida: ${spec.name}`
      };
      this.molecules.push(mol);
    });

    this.hazards.push(
      createHazardMesh(this.scene, this.root, 'uv_0', '⚠ RADIAÇÃO UV ESTERILIZANTE — EVITE! (-28% Integridade)', 5.8, 0.8, 0.9, 1.7, 'avoid'),
      createHazardMesh(this.scene, this.root, 'uv_1', '⚠ RADIAÇÃO UV ESTERILIZANTE — EVITE! (-28% Integridade)', 6.6, 3.9, -0.85, -1.6, 'avoid')
    );

    const ps = new ParticleSystem('bioSparks', 450, this.scene);
    ps.particleTexture = this.engine.particleTex;
    ps.emitter = this.earth;
    ps.createSphereEmitter(2.4);
    ps.color1 = new Color4(0.06, 0.85, 0.58, 0.7);
    ps.color2 = new Color4(0.22, 0.78, 1.0, 0.6);
    ps.colorDead = new Color4(0.1, 0.4, 0.3, 0);
    ps.minSize = 0.08;
    ps.maxSize = 0.22;
    ps.minLifeTime = 1.0;
    ps.maxLifeTime = 2.4;
    ps.emitRate = 75;
    ps.minEmitPower = 0.4;
    ps.maxEmitPower = 1.3;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    this.particles.push(ps);

    this.hooks.onStability(100, 'Integridade Bioquímica');
    this.hooks.onProgress(0, this.totalSteps, 'Sintetize os 6 Blocos Moleculares antes que a radiação UV desintegre a química primordial!');
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.ended) return;

    if (meta.type === 'avoidHazard') {
      this.stability = Math.max(0, this.stability - 28);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#ef4444', 75, 6);
      this.engine.triggerShake(0.85, 0.38);
      this.hooks.onHazardHit('Quebra de cadeias por Radiação UV! −28% de Integridade!');
      this.hooks.onStability(this.stability, 'Integridade Bioquímica');
      if (this.stability <= 0) this._fail();
      return;
    }

    if (meta.type !== 'molecule' || meta.collected) return;

    meta.collected = true;
    meta.interactive = false;
    this.blocksDone++;
    this.stability = Math.min(100, this.stability + 8);

    this.engine.spawnBurst(mesh.getAbsolutePosition(), meta.spec.color, 70, 5.5);
    this.hooks.onInteract(this.blocksDone - 1, this.totalSteps);
    mesh.isVisible = false;

    const startIdx = (this.blocksDone - 1) * 2;
    for (let k = startIdx; k < Math.min(startIdx + 2, this.dnaPairs.length); k++) {
      const pair = this.dnaPairs[k];
      pair.left.material.emissiveColor = new Color3(0.08, 0.92, 0.62);
      pair.right.material.emissiveColor = new Color3(0.22, 0.82, 1.0);
      pair.bar.material.emissiveColor = new Color3(0.98, 0.8, 0.32);
      pair.left.material.alpha = 1.0;
      pair.right.material.alpha = 1.0;
      pair.bar.material.alpha = 0.9;
    }

    const progress = this.blocksDone / this.totalSteps;
    this.earthMat.emissiveColor = new Color3(0.02, 0.06 + progress * 0.14, 0.1 + progress * 0.14);

    if (this.blocksDone >= this.totalSteps) {
      this.ended = true;
      this.hazards.forEach((h) => { h.isVisible = false; h.metadata.interactive = false; });
      this.hooks.onProgress(this.totalSteps, this.totalSteps, 'BIOGÊNESE! A Dupla Hélice replica-se — a química tornou-se biologia!');
      this.hooks.onEraComplete('Você despertou a primeira célula viva (LUCA) e protegeu a química da vida.');
    } else {
      this.hooks.onProgress(this.blocksDone, this.totalSteps, `${meta.spec.name} integrado ao código da vida! (${this.blocksDone}/${this.totalSteps})`);
    }
  }

  _fail() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onEraFail(
      'TERRA ESTÉRIL (QUÍMICA QUEBRADA)',
      'A radiação ultravioleta e os impactos primordiais romperam os polímeros orgânicos antes que a replicação celular emergisse. A Terra permaneceu um mundo oceânico silencioso e sem vida.'
    );
  }

  update(dt, elapsed) {
    if (!this.ended) {
      this.stability = Math.max(0, this.stability - dt * 3.6);
      this.hooks.onStability(this.stability, 'Integridade Bioquímica');
      if (this.stability <= 0) {
        this._fail();
        return;
      }
    }

    this.earth.rotation.y += dt * 0.24;
    if (this.clouds) this.clouds.rotation.y += dt * 0.08;
    this.dnaRoot.rotation.y += dt * 1.15;

    this.molecules.forEach((mol, idx) => {
      if (mol.metadata.collected) return;
      const { spec } = mol.metadata;
      const a = spec.angle + elapsed * 0.45;
      mol.position.set(
        Math.cos(a) * spec.radius,
        spec.y + Math.sin(elapsed * 2.0 + idx) * 0.55,
        Math.sin(a) * spec.radius
      );
      mol.rotation.y += dt * 1.9;
      mol.rotation.x += dt * 1.1;
    });

    this.hazards.forEach((h, idx) => {
      if (!h.isVisible) return;
      const m = h.metadata;
      const a = m.angle + elapsed * m.speed;
      h.position.set(Math.cos(a) * m.radius, Math.cos(elapsed * 2.3 + idx) * m.yAmp, Math.sin(a) * m.radius);
      h.rotation.x += dt * 3.0;
      h.rotation.y += dt * 2.4;
    });
  }

  dispose() {
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
