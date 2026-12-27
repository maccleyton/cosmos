import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';
import { createHazardMesh } from './hazardHelper.js';

/**
 * ERA II — Nucleossíntese Primordial (1 s -> 20 min)
 * Vitória: Forjar 6 núcleos primordiais antes que o plasma esfrie demais (~26 s).
 * Perigos: 2 Pósitrons/Antipartículas (vermelhos) — clicar causa aniquilação (-28% estabilidade térmica).
 * Falha: Congelamento Nuclear (universo composto apenas de Hidrogênio sem Hélio suficiente).
 */
export class Era2Nucleosynthesis {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.fusedCount = 0;
    this.totalSteps = 6;
    this.stability = 100;
    this.ended = false;
    this.freePairs = [];
    this.formedNuclei = [];
    this.hazards = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(17, Math.PI / 2.25);

    this.engine.createOrbitRing('nuc_ring_1', 6.5, '#fb7185', this.root, 0.03, 0.25);
    this.engine.createOrbitRing('nuc_ring_2', 3.2, '#f5b942', this.root, 0.025, 0.35);

    const ps = new ParticleSystem('plasmaPhotons', 500, this.scene);
    ps.particleTexture = this.engine.particleTex;
    ps.emitter = Vector3.Zero();
    ps.createSphereEmitter(7.5);
    ps.color1 = new Color4(1.0, 0.45, 0.52, 0.65);
    ps.color2 = new Color4(1.0, 0.85, 0.4, 0.55);
    ps.colorDead = new Color4(0.3, 0.7, 1.0, 0);
    ps.minSize = 0.06;
    ps.maxSize = 0.2;
    ps.minLifeTime = 0.8;
    ps.maxLifeTime = 1.9;
    ps.emitRate = 120;
    ps.minEmitPower = 0.5;
    ps.maxEmitPower = 1.8;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    this.particles.push(ps);

    const targets = [
      'Deutério (²H)',
      'Hélio-3 (³He)',
      'Hélio-4 (⁴He) #1',
      'Deutério (²H) #2',
      'Hélio-4 (⁴He) #2',
      'Lítio-7 (⁷Li)'
    ];

    targets.forEach((name, idx) => {
      const angle = (idx / targets.length) * Math.PI * 2;
      const radius = 5.0 + (idx % 2) * 1.8;

      const container = MeshBuilder.CreateSphere(`pair_hit_${idx}`, { diameter: 1.75, segments: 18 }, this.scene);
      const hitMat = new StandardMaterial(`pairHitMat_${idx}`, this.scene);
      hitMat.emissiveColor = new Color3(0.98, 0.65, 0.32);
      hitMat.alpha = 0.24;
      hitMat.wireframe = true;
      container.material = hitMat;
      container.parent = this.root;
      container.metadata = {
        interactive: true,
        type: 'nucleonPair',
        index: idx,
        targetName: name,
        label: `Fundir Núcleo: ${name}`,
        angle,
        radius,
        speed: idx % 2 === 0 ? 0.52 : -0.46,
        yOffset: (idx % 3 - 1) * 1.4,
        fused: false
      };

      const proton = MeshBuilder.CreateSphere(`p_${idx}`, { diameter: 0.62, segments: 16 }, this.scene);
      const pMat = new StandardMaterial(`pMat_${idx}`, this.scene);
      pMat.emissiveColor = new Color3(1.0, 0.72, 0.25);
      proton.material = pMat;
      proton.parent = container;
      proton.position.set(-0.34, 0.1, 0);

      const neutron = MeshBuilder.CreateSphere(`n_${idx}`, { diameter: 0.62, segments: 16 }, this.scene);
      const nMat = new StandardMaterial(`nMat_${idx}`, this.scene);
      nMat.emissiveColor = new Color3(0.25, 0.82, 1.0);
      neutron.material = nMat;
      neutron.parent = container;
      neutron.position.set(0.34, -0.1, 0);

      this.freePairs.push({ container, proton, neutron });
    });

    // 2 Pósitrons/Antipartículas (PERIGO: evitar clicar!)
    this.hazards.push(
      createHazardMesh(this.scene, this.root, 'positron_0', '⚠ PÓSITRON INSTÁVEL — EVITE! (-28% Temperatura)', 5.6, 0.9, 0.92, 1.5, 'avoid'),
      createHazardMesh(this.scene, this.root, 'positron_1', '⚠ PÓSITRON INSTÁVEL — EVITE! (-28% Temperatura)', 6.6, 4.1, -0.88, -1.3, 'avoid')
    );

    this.hooks.onStability(100, 'Janela Térmica de Fusão');
    this.hooks.onProgress(0, this.totalSteps, 'Funda os 6 pares de prótons e nêutrons ANTES que o plasma esfrie! Evite os pósitrons vermelhos!');
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.ended) return;

    if (meta.type === 'avoidHazard') {
      this.stability = Math.max(0, this.stability - 28);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#ef4444', 70, 6);
      this.engine.triggerShake(0.9, 0.4);
      this.hooks.onHazardHit('Aniquilação com Pósitron! −28% de Janela Térmica!');
      this.hooks.onStability(this.stability, 'Janela Térmica de Fusão');
      if (this.stability <= 0) {
        this._fail();
      }
      return;
    }

    if (meta.type !== 'nucleonPair' || meta.fused) return;

    meta.fused = true;
    meta.interactive = false;
    this.fusedCount++;
    this.stability = Math.min(100, this.stability + 8);

    const pos = mesh.getAbsolutePosition().clone();
    this.engine.spawnBurst(pos, '#f5b942', 60, 5.5);
    this.engine.spawnBurst(pos, '#38bdf8', 40, 4.0);
    this.hooks.onInteract(this.fusedCount - 1, this.totalSteps);

    const pairObj = this.freePairs[meta.index];
    pairObj.proton.position.set(-0.18, 0.08, 0);
    pairObj.neutron.position.set(0.18, -0.08, 0);
    pairObj.container.material.wireframe = false;
    pairObj.container.material.alpha = 0.28;
    pairObj.container.material.emissiveColor = new Color3(1.0, 0.84, 0.35);
    this.formedNuclei.push(pairObj.container);

    if (this.fusedCount >= this.totalSteps) {
      this.ended = true;
      this.hazards.forEach((h) => { h.isVisible = false; h.metadata.interactive = false; });
      this.hooks.onProgress(this.totalSteps, this.totalSteps, 'Nucleossíntese concluída! 75% Hidrogênio, 25% Hélio e traços de Lítio forjados!');
      this.hooks.onEraComplete('Você forjou os primeiros núcleos atômicos dentro da janela crítica de 20 minutos!');
    } else {
      this.hooks.onProgress(this.fusedCount, this.totalSteps, `${meta.targetName} forjado! (${this.fusedCount}/${this.totalSteps})`);
    }
  }

  _fail() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onEraFail(
      'CONGELAMENTO NUCLEAR (DESERTO DE HIDROGÊNIO)',
      'O universo expandiu e esfriou abaixo de 10⁸ K antes que núcleos de Hélio suficientes fossem fundidos. Sem a proporção primordial de elementos, a química estelar futura foi comprometida.'
    );
  }

  update(dt, elapsed) {
    if (!this.ended) {
      this.stability = Math.max(0, this.stability - dt * 3.8);
      this.hooks.onStability(this.stability, 'Janela Térmica de Fusão');
      if (this.stability <= 0) {
        this._fail();
        return;
      }
    }

    this.freePairs.forEach(({ container, proton, neutron }, idx) => {
      const meta = container.metadata;
      if (!meta.fused) {
        const a = meta.angle + elapsed * meta.speed;
        container.position.set(
          Math.cos(a) * meta.radius,
          meta.yOffset + Math.sin(elapsed * 2.2 + idx) * 0.7,
          Math.sin(a) * meta.radius
        );
        container.rotation.y += dt * 2.2;
      } else {
        const stableIdx = this.formedNuclei.indexOf(container);
        const angle = (stableIdx / Math.max(1, this.formedNuclei.length)) * Math.PI * 2 + elapsed * 0.45;
        const target = new Vector3(Math.cos(angle) * 2.1, Math.sin(angle * 2) * 0.65, Math.sin(angle) * 2.1);
        container.position = Vector3.Lerp(container.position, target, dt * 3.5);
        proton.scaling.setAll(1.05 + Math.sin(elapsed * 4 + idx) * 0.06);
        neutron.scaling.setAll(1.05 + Math.cos(elapsed * 4 + idx) * 0.06);
      }
    });

    this.hazards.forEach((h, idx) => {
      if (!h.isVisible) return;
      const m = h.metadata;
      const a = m.angle + elapsed * m.speed;
      h.position.set(Math.cos(a) * m.radius, Math.sin(elapsed * 2.4 + idx) * m.yAmp, Math.sin(a) * m.radius);
      h.rotation.x += dt * 3;
      h.rotation.y += dt * 2.5;
    });
  }

  dispose() {
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
