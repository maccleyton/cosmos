import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';

/**
 * ERA I — O Big Bang e a Inflação (t = 0 -> 10^-32 s)
 *
 * FASE 1 — O VÁCUO QUÂNTICO (Início do Big Bang):
 *   Começa na escuridão absoluta (estrelas apagadas). O jogador injeta energia de Planck
 *   clicando na Singularidade (ou no botão de Energia) até entrar na Zona Crítica (68%–92%)
 *   e aciona "DETONAR BIG BANG".
 *   - > 100%: FALHA — Big Crunch Instantâneo!
 *   - Detonar < 68%: FALHA — Vácuo Estéril (energia insuficiente para inflação)!
 *
 * FASE 2 — QUEBRA DE SIMETRIA & INFLAÇÃO:
 *   Após o clarão do Big Bang, surgem 4 Orbes das Forças Fundamentais e 2 Anomalias de Antimatéria.
 *   Capture as 4 forças antes que a Estabilidade Cósmica chegue a 0%, evitando a Antimatéria (-35%)!
 */
import { createRelicMesh } from '../core/Fx.js';
import { spikyGeometry } from './hazardHelper.js';
export class Era1BigBang {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.phase = 'vacuum'; // 'vacuum' | 'symmetry' | 'done' | 'failed'
    this.planckEnergy = 0; // 0..100
    this.stability = 100; // 0..100 na fase 2
    this.forcesUnlocked = 0;
    this.totalSteps = 5; // 1 Big Bang + 4 Forças
    this.shockwaveScale = 0.1;

    this.orbs = [];
    this.hazards = [];
    this.rings = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(13, Math.PI / 2.25);
    this.engine.setStarfieldVisible(false);

    // Ponto Zero (Singularidade no Vácuo Quântico)
    this.singularity = MeshBuilder.CreateSphere('singularity', { diameter: 0.75, segments: 32 }, this.scene);
    const coreMat = new StandardMaterial('singularityMat', this.scene);
    coreMat.emissiveColor = new Color3(0.65, 0.78, 1.0);
    coreMat.diffuseColor = new Color3(1.0, 1.0, 1.0);
    this.singularity.material = coreMat;
    this.singularity.parent = this.root;
    this.singularity.metadata = {
      interactive: true,
      type: 'singularity',
      label: 'Ponto Zero — Clique para injetar Energia de Planck!'
    };

    // Onda de choque do Big Bang (invisível até a detonação)
    this.shockwave = this.engine.createOrbitRing('bigbang_shock', 1.5, '#fff3c4', this.root, 0.22, 0.0);
    this.shockwave.isPickable = false;

    // Flutuações sutis do vácuo quântico
    const ps = new ParticleSystem('vacuumFluctuations', 300, this.scene);
    ps.particleTexture = this.engine.particleTex;
    ps.emitter = this.singularity;
    ps.createSphereEmitter(1.1);
    ps.color1 = new Color4(0.45, 0.72, 1.0, 0.55);
    ps.color2 = new Color4(0.95, 0.78, 0.35, 0.45);
    ps.colorDead = new Color4(0.1, 0.1, 0.3, 0);
    ps.minSize = 0.04;
    ps.maxSize = 0.14;
    ps.minLifeTime = 0.4;
    ps.maxLifeTime = 1.0;
    ps.emitRate = 45;
    ps.minEmitPower = 0.2;
    ps.maxEmitPower = 0.9;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    this.vacuumPs = ps;
    this.particles.push(ps);

    // Mostra o painel de ignição do Big Bang no HUD
    this.hooks.setBigBangPanel(true, 0);
    this.hooks.onStability(100, 'Vácuo Quântico');
    this.hooks.onProgress(0, this.totalSteps, 'FASE 1: Clique no Ponto Zero (ou no botão abaixo) para carregar Energia de Planck até 68%–92% e DETONE o Big Bang!');
  }

  /**
   * Chamado pelo clique no Ponto Zero 3D ou pelo botão "Injetar Energia" do HUD
   */
  injectPlanckEnergy() {
    if (this.phase !== 'vacuum') return;

    this.planckEnergy += 14 + Math.random() * 5;
    this.hooks.onPulse();
    this.engine.spawnBurst(Vector3.Zero(), '#7dd3fc', 25, 2.8);

    if (this.planckEnergy > 100) {
      this._triggerFail(
        'BIG CRUNCH INSTANTÂNEO',
        'A densidade de energia ultrapassou o limite crítico de Planck (> 100%)! A gravidade esmagou a singularidade de volta ao nada antes que o espaço-tempo pudesse inflar.'
      );
      return;
    }

    this.hooks.setBigBangPanel(true, this.planckEnergy);
    if (Math.round(this.planckEnergy) >= 68 && Math.round(this.planckEnergy) <= 92) {
      this.hooks.onProgress(0, this.totalSteps, 'ZONA CRÍTICA ATINGIDA! Clique agora em "DETONAR BIG BANG" antes que a energia decaia ou sobrecarregue!');
    }
  }

  /**
   * Chamado pelo botão "DETONAR BIG BANG" do HUD
   */
  detonateBigBang() {
    if (this.phase !== 'vacuum') return;

    // Julga o mesmo valor inteiro que o painel mostra (67,6 aparece como 68% e deve valer 68%)
    const energy = Math.round(this.planckEnergy);

    if (energy < 68) {
      this._triggerFail(
        'VÁCUO ESTÉRIL (INFLAÇÃO ABORTADA)',
        `Energia de Planck insuficiente (${energy}%). Sem atingir a densidade crítica (68%–92%), o campo inflaton nunca despertou e o universo permaneceu escuro e vazio.`
      );
      return;
    }

    if (energy > 92) {
      this._triggerFail(
        'BIG CRUNCH INSTANTÂNEO',
        `Sobrecarga crítica (${energy}%)! A gravidade primordial superou a expansão e colapsou o cosmos em menos de 10⁻⁴³ segundos.`
      );
      return;
    }

    // SUCESSO NA IGNIÇÃO DO BIG BANG!
    this.phase = 'symmetry';
    this.hooks.setBigBangPanel(false, 100);
    this.hooks.onBigBangDetonated(this.planckEnergy);

    // Efeitos viscerais 3D
    this.engine.setStarfieldVisible(true);
    this.engine.setCameraTargetRadius(17.5, Math.PI / 2.3);
    this.engine.triggerShake(1.6, 1.1);
    this.engine.spawnBurst(Vector3.Zero(), '#fffbeb', 280, 15.0);
    this.engine.spawnBurst(Vector3.Zero(), '#f5b942', 200, 12.0);
    this.engine.spawnBurst(Vector3.Zero(), '#38bdf8', 150, 10.0);

    this.singularity.scaling.setAll(2.6);
    this.singularity.material.emissiveColor = new Color3(1.0, 0.86, 0.45);
    this.singularity.metadata.interactive = false;
    this.shockwave.material.alpha = 0.9;
    this.vacuumPs.emitRate = 220;
    this.vacuumPs.maxEmitPower = 3.6;

    // Cria anéis de geometria sagrada, 4 Orbes de Força e 2 Anomalias de Antimatéria
    this._spawnSymmetryPhase();

    this.hooks.onProgress(
      1,
      this.totalSteps,
      'BIG BANG DETONADO! Agora separe os 4 Orbes das Forças Fundamentais — EVITE as 2 Anomalias de Antimatéria (vermelhas)!'
    );
  }

  _spawnSymmetryPhase() {
    const ringConfigs = [
      { r: 3.6, rx: 0.4, rz: 0.2, color: '#f5b942' },
      { r: 5.2, rx: -0.6, rz: 0.5, color: '#38bdf8' },
      { r: 6.8, rx: 0.8, rz: -0.4, color: '#a855f7' }
    ];
    ringConfigs.forEach((cfg, idx) => {
      const ring = this.engine.createOrbitRing(`bb_ring_${idx}`, cfg.r, cfg.color, this.root, 0.04, 0.42);
      ring.rotation.x = cfg.rx;
      ring.rotation.z = cfg.rz;
      this.rings.push(ring);
    });

    const forceSpecs = [
      { name: 'Força Gravitacional', color: '#f5b942', radius: 4.6, angle: 0, speed: 0.72, yAmp: 0.9 },
      { name: 'Força Nuclear Forte', color: '#34d399', radius: 5.5, angle: Math.PI * 0.5, speed: -0.82, yAmp: 1.2 },
      { name: 'Força Nuclear Fraca', color: '#a855f7', radius: 6.3, angle: Math.PI, speed: 0.68, yAmp: -1.1 },
      { name: 'Força Eletromagnética', color: '#38bdf8', radius: 7.0, angle: Math.PI * 1.5, speed: -0.75, yAmp: 0.85 }
    ];

    forceSpecs.forEach((spec, idx) => {
      const orb = createRelicMesh(this.scene, `force_${idx}`, 0.82);
      const mat = new StandardMaterial(`forceMat_${idx}`, this.scene);
      const col = Color3.FromHexString(spec.color);
      mat.emissiveColor = col.scale(0.55);
      mat.diffuseColor = col;
      orb.material = mat;
      orb.parent = this.root;
      orb.metadata = {
        interactive: true,
        type: 'force',
        index: idx,
        label: `Separar Força: ${spec.name}`,
        unlocked: false,
        spec
      };
      this.orbs.push(orb);
    });

    // 2 Anomalias de Antimatéria (PERIGO! Clicar drena 35% de estabilidade)
    const hazardSpecs = [
      { radius: 5.1, angle: 0.85, speed: 1.05, yAmp: 1.4 },
      { radius: 6.5, angle: 3.9, speed: -0.95, yAmp: -1.3 }
    ];
    hazardSpecs.forEach((spec, idx) => {
      const haz = spikyGeometry(this.scene, `antimatter_${idx}`, 0.56);
      const mat = new StandardMaterial(`antiMat_${idx}`, this.scene);
      mat.emissiveColor = new Color3(0.95, 0.08, 0.16);
      mat.diffuseColor = new Color3(0.4, 0.02, 0.05);
      haz.material = mat;
      haz.parent = this.root;
      haz.metadata = {
        interactive: true,
        type: 'antimatter',
        spec,
        label: '⚠ ANOMALIA DE ANTIMATÉRIA — NÃO CLIQUE! (-35% Estabilidade)'
      };
      this.hazards.push(haz);
    });
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.phase === 'done' || this.phase === 'failed') return;

    if (meta.type === 'singularity' && this.phase === 'vacuum') {
      this.injectPlanckEnergy();
      return;
    }

    if (meta.type === 'antimatter' && this.phase === 'symmetry') {
      this.stability = Math.max(0, this.stability - 35);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#ef4444', 80, 6.5);
      this.engine.triggerShake(1.0, 0.45);
      this.hooks.onHazardHit('Aniquilação de Antimatéria! −35% de Estabilidade Cósmica!');
      this.hooks.onStability(this.stability, 'Estabilidade Inflacionária');
      if (this.stability <= 0) {
        this._triggerFail(
          'ANIQUILAÇÃO MATÉRIA-ANTIMATÉRIA',
          'A assimetria primordial foi destruída! Matéria e antimatéria aniquilaram-se por completo, deixando apenas um banho frio de radiação sem átomos ou estrelas.'
        );
      }
      return;
    }

    if (meta.type === 'force' && !meta.unlocked && this.phase === 'symmetry') {
      meta.unlocked = true;
      meta.interactive = false;
      this.forcesUnlocked++;
      this.stability = Math.min(100, this.stability + 10);

      this.engine.spawnBurst(mesh.getAbsolutePosition(), meta.spec.color, 75, 5.8);
      this.hooks.onInteract(this.forcesUnlocked, this.totalSteps);

      mesh.scaling = new Vector3(1.42, 1.42, 1.42);
      mesh.material.emissiveColor = new Color3(1, 0.98, 0.86);

      if (this.forcesUnlocked >= 4) {
        this.phase = 'done';
        this.hazards.forEach((h) => { h.isVisible = false; h.metadata.interactive = false; });
        this.hooks.onProgress(this.totalSteps, this.totalSteps, 'INFLAÇÃO ESTABILIZADA! As 4 forças fundamentais governam o espaço-tempo!');
        this.hooks.onEraComplete(
          'Você detonou o Big Bang na janela crítica de Planck e separou as 4 Forças Fundamentais.',
          { stability: this.stability, planckEnergy: this.planckEnergy }
        );
      } else {
        this.hooks.onProgress(
          1 + this.forcesUnlocked,
          this.totalSteps,
          `${meta.spec.name} separada! Restam ${4 - this.forcesUnlocked} forças.`
        );
      }
    }
  }

  _triggerFail(title, reason) {
    if (this.phase === 'failed') return;
    this.phase = 'failed';
    this.hooks.setBigBangPanel(false, this.planckEnergy);
    this.engine.triggerShake(1.4, 0.8);
    this.hooks.onEraFail(title, reason);
  }

  update(dt, elapsed) {
    if (this.phase === 'vacuum') {
      // Decaimento suave da energia quântica para exigir ritmo e precisão
      if (this.planckEnergy > 0) {
        this.planckEnergy = Math.max(0, this.planckEnergy - dt * 7.5);
        this.hooks.setBigBangPanel(true, this.planckEnergy);
      }
      const scale = 0.75 + (this.planckEnergy / 100) * 2.1 + Math.sin(elapsed * 8) * 0.08;
      this.singularity.scaling.setAll(scale);

      // Cor muda de azul frio -> dourado na zona crítica (68–92) -> vermelho perigo (>92)
      if (Math.round(this.planckEnergy) > 92) {
        this.singularity.material.emissiveColor = new Color3(1.0, 0.2, 0.15);
      } else if (Math.round(this.planckEnergy) >= 68) {
        this.singularity.material.emissiveColor = new Color3(1.0, 0.86, 0.35);
      } else {
        this.singularity.material.emissiveColor = new Color3(0.45, 0.76, 1.0);
      }
      return;
    }

    if (this.phase === 'symmetry') {
      // Estabilidade decai (~24s total)
      this.stability = Math.max(0, this.stability - dt * 4.2);
      this.hooks.onStability(this.stability, 'Estabilidade Inflacionária');

      if (this.stability <= 0) {
        this._triggerFail(
          'COLAPSO INFLACIONÁRIO',
          'O tempo de coerência quântica esgotou antes que as quatro forças fossem estabilizadas. O espaço-tempo rasgou-se em flutuações caóticas.'
        );
        return;
      }
    }

    // Animação pós-Big Bang
    if (this.shockwave.material.alpha > 0) {
      this.shockwaveScale += dt * 11;
      this.shockwave.scaling.setAll(this.shockwaveScale);
      this.shockwave.material.alpha = Math.max(0, this.shockwave.material.alpha - dt * 0.75);
    }

    const pulse = 2.2 + Math.sin(elapsed * 4) * 0.14;
    this.singularity.scaling.setAll(pulse);

    this.rings.forEach((ring, i) => {
      ring.rotation.y += dt * (0.4 + i * 0.2);
      ring.rotation.x += dt * (0.14 * (i % 2 === 0 ? 1 : -1));
    });

    this.orbs.forEach((orb) => {
      const { spec, unlocked } = orb.metadata;
      const r = unlocked ? spec.radius * 1.15 : spec.radius;
      const a = spec.angle + elapsed * spec.speed;
      orb.position.set(Math.cos(a) * r, Math.sin(elapsed * 1.7 + spec.angle) * spec.yAmp, Math.sin(a) * r);
      orb.rotation.y += dt * 1.9;
    });

    this.hazards.forEach((haz, idx) => {
      if (!haz.isVisible) return;
      const { spec } = haz.metadata;
      const a = spec.angle + elapsed * spec.speed;
      haz.position.set(Math.cos(a) * spec.radius, Math.cos(elapsed * 2.3 + idx) * spec.yAmp, Math.sin(a) * spec.radius);
      haz.rotation.x += dt * 3.0;
      haz.rotation.y += dt * 2.6;
    });
  }

  dispose() {
    this.engine.setStarfieldVisible(true);
    this.hooks.setBigBangPanel(false, 0);
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
