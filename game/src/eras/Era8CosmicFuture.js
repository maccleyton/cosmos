import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';
import { createRelicMesh } from '../core/Fx.js';
import { createHazardMesh } from './hazardHelper.js';
import { createAtmosphereShell, createRadialDiskMesh } from '../core/ProceduralMaterials.js';

/**
 * ERA VIII — O Futuro Cósmico (10^10 -> 10^100+ anos)
 * Vitória: Coletar os 6 Fótons de Memória da Existência antes que a Entropia / Evaporação de Hawking apague tudo (~26 s).
 * Perigos: 2 Singularidades de Entropia (vermelho-escuras) — clicar consome 30% da Memória Cósmica!
 * Falha: Esquecimento Entrópico (Morte Térmica sem preservação da memória).
 */
export class Era8CosmicFuture {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.collected = 0;
    this.totalSteps = 6;
    this.stability = 100;
    this.ended = false;
    this.memories = [];
    this.hazards = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(21, Math.PI / 2.45);

    this.eventHorizon = MeshBuilder.CreateSphere('eventHorizon', { diameter: 3.6, segments: 42 }, this.scene);
    const bhMat = new StandardMaterial('bhMat', this.scene);
    bhMat.diffuseColor = Color3.Black();
    bhMat.emissiveColor = Color3.Black();
    bhMat.specularColor = Color3.Black();
    this.eventHorizon.material = bhMat;
    this.eventHorizon.parent = this.root;
    this.eventHorizon.isPickable = false;

    // Halo de Lente Gravitacional (Fresnel dourado intenso na borda da sombra!)
    this.lensShell = createAtmosphereShell(this.scene, 'bhLensShell', 3.85, '#fef08a', this.eventHorizon, 4.2, 1.35);

    this.photonRing = this.engine.createOrbitRing('photonRing', 2.08, '#fef08a', this.root, 0.09, 0.92);
    this.photonRing.rotation.x = Math.PI / 2.15;

    // Disco de Acreção Espiral Relativístico 512px
    this.accretionInner = createRadialDiskMesh(this.scene, 'accretionSpiral', 12.8, 'accretion', '#f59e0b', this.root);
    this.accretionInner.rotation.x = 0.08;
    this.accretionOuter = this.engine.createOrbitRing('accretionOuter', 6.2, '#818cf8', this.root, 0.06, 0.32);

    const ps = new ParticleSystem('hawkingDisk', 900, this.scene);
    ps.particleTexture = this.engine.particleTex;
    ps.emitter = Vector3.Zero();
    ps.createCylinderEmitter(7.5, 0.4, 0.7, 0);
    ps.color1 = new Color4(1.0, 0.75, 0.3, 0.75);
    ps.color2 = new Color4(0.55, 0.45, 1.0, 0.65);
    ps.colorDead = new Color4(0.25, 0.15, 0.6, 0);
    ps.minSize = 0.09;
    ps.maxSize = 0.28;
    ps.minLifeTime = 1.4;
    ps.maxLifeTime = 3.2;
    ps.emitRate = 200;
    ps.minEmitPower = 0.15;
    ps.maxEmitPower = 0.6;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    this.particles.push(ps);

    const pillars = [
      { name: 'Memória I: Matéria', color: '#f5b942', radius: 4.5, angle: 0.2, speed: 0.62, y: 0.6 },
      { name: 'Memória II: Estrelas', color: '#38bdf8', radius: 5.5, angle: 1.25, speed: -0.52, y: -0.7 },
      { name: 'Memória III: Planetas', color: '#f97316', radius: 6.4, angle: 2.3, speed: 0.48, y: 0.8 },
      { name: 'Memória IV: Vida', color: '#10b981', radius: 7.2, angle: 3.4, speed: -0.44, y: -0.6 },
      { name: 'Memória V: Consciência', color: '#a855f7', radius: 8.1, angle: 4.5, speed: 0.38, y: 0.9 },
      { name: 'Memória VI: Compreensão', color: '#fef08a', radius: 9.0, angle: 5.5, speed: -0.34, y: -0.5 }
    ];

    pillars.forEach((p, idx) => {
      const orb = createRelicMesh(this.scene, `memory_${idx}`, 0.68);
      const mat = new StandardMaterial(`memMat_${idx}`, this.scene);
      const col = Color3.FromHexString(p.color);
      mat.emissiveColor = col.scale(0.55);
      mat.diffuseColor = col;
      orb.material = mat;
      orb.parent = this.root;
      orb.metadata = {
        interactive: true,
        type: 'memory',
        index: idx,
        collected: false,
        pillar: p,
        label: `Preservar ${p.name}`
      };
      this.memories.push(orb);
    });

    this.hazards.push(
      createHazardMesh(this.scene, this.root, 'ent_0', '⚠ SINGULARIDADE DE ENTROPIA — EVITE! (-30% Memória)', 5.0, 0.9, 1.05, 1.3, 'avoid'),
      createHazardMesh(this.scene, this.root, 'ent_1', '⚠ SINGULARIDADE DE ENTROPIA — EVITE! (-30% Memória)', 7.6, 4.1, -0.95, -1.2, 'avoid')
    );

    this.hooks.onStability(100, 'Coerência antes da Morte Térmica');
    this.hooks.onProgress(0, this.totalSteps, 'Colete os 6 Fótons de Memória antes da Morte Térmica! Evite as Singularidades de Entropia vermelhas!');
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.ended) return;

    if (meta.type === 'avoidHazard') {
      this.stability = Math.max(0, this.stability - 30);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#ef4444', 80, 6.2);
      this.engine.triggerShake(0.95, 0.45);
      this.hooks.onHazardHit('Dissipação Entrópica! −30% de Coerência!');
      this.hooks.onStability(this.stability, 'Coerência antes da Morte Térmica');
      if (this.stability <= 0) this._fail();
      return;
    }

    if (meta.type !== 'memory' || meta.collected) return;

    meta.collected = true;
    meta.interactive = false;
    this.collected++;
    this.stability = Math.min(100, this.stability + 8);

    this.engine.spawnBurst(mesh.getAbsolutePosition(), meta.pillar.color, 95, 7.0);
    this.hooks.onInteract(this.collected - 1, this.totalSteps);
    mesh.isVisible = false;

    const ratio = this.collected / this.totalSteps;
    this.eventHorizon.scaling.setAll(1 - ratio * 0.25);
    this.photonRing.scaling.setAll(1 + ratio * 0.35);

    if (this.collected >= this.totalSteps) {
      this.ended = true;
      this.hazards.forEach((h) => { h.isVisible = false; h.metadata.interactive = false; });
      const ending = this.hooks.getCosmicEnding ? this.hooks.getCosmicEnding(this.stability) : null;
      const burstColor = ending ? ending.colorHex : '#fef08a';
      this.engine.triggerShake(1.2, 0.8);
      this.hooks.onBigBangDetonated();
      this.engine.spawnBurst(Vector3.Zero(), burstColor, 280, 14.5);
      this.engine.spawnBurst(Vector3.Zero(), '#818cf8', 160, 11.0);
      this.hooks.onProgress(this.totalSteps, this.totalSteps, `DESTINO SELADO: ${ending ? ending.title : 'CRÔNICA ETERNIZADA!'}`);
      this.hooks.onEraComplete(
        ending ? ending.summary : 'Você preservou toda a memória do universo antes da Evaporação de Hawking!',
        { stability: this.stability, ending }
      );
    } else {
      this.hooks.onProgress(this.collected, this.totalSteps, `${meta.pillar.name} eternizada! (${this.collected}/${this.totalSteps})`);
    }
  }

  _fail() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onEraFail(
      'ESQUECIMENTO ENTRÓPICO (MORTE TÉRMICA)',
      'A Segunda Lei da Termodinâmica prevaleceu antes que os registros cósmicos fossem preservados. O universo mergulhou no equilíbrio térmico máximo — silêncio absoluto sem memória.'
    );
  }

  update(dt, elapsed) {
    if (!this.ended) {
      this.stability = Math.max(0, this.stability - dt * 3.8);
      this.hooks.onStability(this.stability, 'Coerência antes da Morte Térmica');
      if (this.stability <= 0) {
        this._fail();
        return;
      }
    }

    this.accretionInner.rotation.y += dt * 0.9;
    this.accretionOuter.rotation.y -= dt * 0.45;
    this.photonRing.rotation.z += dt * 0.5;

    this.memories.forEach((orb, idx) => {
      if (orb.metadata.collected) return;
      const { pillar } = orb.metadata;
      const a = pillar.angle + elapsed * pillar.speed;
      orb.position.set(
        Math.cos(a) * pillar.radius,
        pillar.y + Math.sin(elapsed * 2.1 + idx) * 0.45,
        Math.sin(a) * pillar.radius
      );
      orb.rotation.y += dt * 2.4;
      orb.rotation.x += dt * 1.4;
    });

    this.hazards.forEach((h, idx) => {
      if (!h.isVisible) return;
      const m = h.metadata;
      const a = m.angle + elapsed * m.speed;
      h.position.set(Math.cos(a) * m.radius, Math.sin(elapsed * 2.2 + idx) * m.yAmp, Math.sin(a) * m.radius);
      h.rotation.x += dt * 3.2;
      h.rotation.y += dt * 2.6;
    });
  }

  dispose() {
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
