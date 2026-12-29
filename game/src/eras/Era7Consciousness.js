import {
  MeshBuilder,
  StandardMaterial,
  Color3,
  Color4,
  Vector3,
  ParticleSystem
} from '@babylonjs/core';
import { buildLivingEarth, createCelestialMaterial } from '../core/ProceduralMaterials.js';

const COMPOSITIONS = {
  ice: { label: 'Gelo / Cometa', density: 900, color: '#7dd3fc', emissive: '#38bdf8' },
  rock: { label: 'Rocha Silicatada', density: 3000, color: '#d97706', emissive: '#f59e0b' },
  iron: { label: 'Ferro-Níquel', density: 7900, color: '#cbd5e1', emissive: '#ef4444' }
};

/**
 * ERA VII — Extinção & Evolução da Consciência (66 Ma -> Hoje)
 *
 * FASE 1 — SIMULADOR PARAMÉTRICO DO METEORO DA TERRA (Chicxulub):
 *   O jogador configura Massa/Diâmetro (1–25 km), Composição (Gelo, Rocha, Ferro-Níquel),
 *   Ângulo (15°–90°) e Velocidade (12–70 km/s) e lança o meteoro contra a Terra 3D.
 *   Energia efetiva E = 0.5 * m * v² * sin(θ) em Milhões de Megatons (MMT):
 *   - < 15 MMT: Desintegração atmosférica -> FALHA (Dinossauros dominam para sempre).
 *   - 15–250 MMT: Janela de Chicxulub -> SUCESSO! Libera os 6 Marcos da Consciência!
 *   - > 250 MMT: Esterilização Planetária -> FALHA (Oceanos evaporam, Terra vira magma).
 *
 * FASE 2 — DESPERTAR DA CONSCIÊNCIA:
 *   Acender os 6 Marcos Evolutivos ao redor da Terra antes que a resiliência da biosfera acabe.
 */
import { createRelicMesh, createRock } from '../core/Fx.js';
export class Era7Consciousness {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.phase = 'meteor_setup'; // 'meteor_setup' | 'meteor_flying' | 'consciousness' | 'done' | 'failed'
    this.meteorParams = {
      diameterKm: 10,
      composition: 'rock',
      angleDeg: 60,
      velocityKms: 22
    };

    this.meteorProgress = 0;
    this.meteorStartPos = new Vector3(11, 7, 0);
    this.meteorImpactPos = new Vector3(1.7, 0.4, 0);

    this.awakenedCount = 0;
    this.totalSteps = 7; // 1 Impacto de Chicxulub + 6 Marcos da Consciência
    this.stability = 100;
    this.shockwaveScale = 0.1;

    this.nodes = [];
    this.synapses = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(20, Math.PI / 2.25);

    // Terra Viva 3D multi-camada (continentes em relevo, oceanos especulares, nuvens e atmosfera Fresnel)
    this.livingEarth = buildLivingEarth(this.scene, 'livingEarth', 3.7, this.root, '#38bdf8');
    this.earth = this.livingEarth.mesh;
    this.earthMat = this.earth.material;
    this.earth.isPickable = false;

    // Onda de choque de impacto na Terra (invisível até o impacto)
    this.impactShock = this.engine.createOrbitRing('meteor_shock', 1.9, '#f59e0b', this.root, 0.18, 0.0);
    this.impactShock.isPickable = false;

    // Meteoro 3D parametrizável com relevo e crateras reais
    this.meteor = createRock(this.scene, 'earthMeteor', 0.62, this.root, 4, 0.36);
    this.meteorMat = createCelestialMaterial(this.scene, 'meteorMat_rock', 'rock', '#d97706');
    this.meteor.material = this.meteorMat;
    this.meteor.scaling.set(1.25, 0.88, 1.05);
    this.meteor.parent = this.root;
    this.meteor.isPickable = false;

    // Trilha de fogo do meteoro
    this.meteorTrail = new ParticleSystem('meteorTrail', 350, this.scene);
    this.meteorTrail.particleTexture = this.engine.particleTex;
    this.meteorTrail.emitter = this.meteor;
    this.meteorTrail.createSphereEmitter(0.35);
    this.meteorTrail.color1 = new Color4(1.0, 0.65, 0.18, 0.9);
    this.meteorTrail.color2 = new Color4(1.0, 0.25, 0.08, 0.75);
    this.meteorTrail.colorDead = new Color4(0.3, 0.1, 0.05, 0);
    this.meteorTrail.minSize = 0.12;
    this.meteorTrail.maxSize = 0.38;
    this.meteorTrail.minLifeTime = 0.25;
    this.meteorTrail.maxLifeTime = 0.65;
    this.meteorTrail.emitRate = 90;
    this.meteorTrail.minEmitPower = 0.2;
    this.meteorTrail.maxEmitPower = 0.8;
    this.meteorTrail.blendMode = ParticleSystem.BLENDMODE_ADD;
    this.meteorTrail.start();
    this.particles.push(this.meteorTrail);

    // Linha de trajetória 3D (atualizada conforme ângulo)
    this.trajectoryLine = null;

    this.updateMeteorParams(this.meteorParams);
    this.hooks.setMeteorPanel(true, this.meteorParams, this.computeImpactMetrics());
    this.hooks.onStability(100, 'Calibração de Impacto');
    this.hooks.onProgress(
      0,
      this.totalSteps,
      'FASE 1: Configure Massa, Composição, Ângulo e Velocidade do Meteoro de Chicxulub e clique em LANÇAR METEORO!'
    );
  }

  /**
   * Calcula massa (kg) e energia efetiva de impacto (em Milhões de Megatons de TNT — MMT)
   */
  computeImpactMetrics() {
    const { diameterKm, composition, angleDeg, velocityKms } = this.meteorParams;
    const comp = COMPOSITIONS[composition] || COMPOSITIONS.rock;
    const radiusM = (diameterKm * 1000) / 2;
    const volumeM3 = (4 / 3) * Math.PI * Math.pow(radiusM, 3);
    const massKg = volumeM3 * comp.density;
    const vMs = velocityKms * 1000;
    const sinAngle = Math.sin((angleDeg * Math.PI) / 180);

    // Energia cinética efetiva (Joules) -> Megatons TNT (1 MT = 4.184e15 J) -> Milhões de MT (MMT)
    const energyJ = 0.5 * massKg * vMs * vMs * sinAngle;
    const energyMMT = energyJ / (4.184e15 * 1e6);

    let zone = 'critica';
    let zoneLabel = 'Janela de Chicxulub (Extinção Seletiva)';
    if (energyMMT < 15) {
      zone = 'fraca';
      zoneLabel = 'Impacto Fraco (Explosão Atmosférica)';
    } else if (energyMMT > 250) {
      zone = 'cataclisma';
      zoneLabel = 'Cataclisma Extremo (Esterilização Global)';
    }

    return {
      massKg,
      energyMMT,
      zone,
      zoneLabel,
      compLabel: comp.label
    };
  }

  updateMeteorParams(partial) {
    if (this.phase !== 'meteor_setup') return;
    this.meteorParams = { ...this.meteorParams, ...partial };

    const { diameterKm, composition, angleDeg } = this.meteorParams;
    const comp = COMPOSITIONS[composition] || COMPOSITIONS.rock;

    // Atualiza escala irregular de asteroide e material 3D realista com bump map
    const visualScale = 0.45 + (diameterKm / 25) * 1.45;
    this.meteor.scaling.set(visualScale * 1.25, visualScale * 0.86, visualScale * 1.04);
    if (this.lastCompKey !== composition) {
      this.lastCompKey = composition;
      if (this.meteor.material) this.meteor.material.dispose();
      this.meteorMat = createCelestialMaterial(this.scene, `meteorMat_${composition}`, 'rock', comp.color);
      this.meteorMat.emissiveColor = Color3.FromHexString(comp.emissive).scale(0.22);
      this.meteor.material = this.meteorMat;
    }

    // Atualiza posição inicial e trajetória conforme o ângulo (15° rasante -> 90° vertical)
    const rad = (angleDeg * Math.PI) / 180;
    const dist = 11.5;
    // Ponto de impacto na superfície da Terra (raio 1.8)
    this.meteorImpactPos = new Vector3(Math.cos(rad * 0.5) * 1.8, Math.sin(rad * 0.5) * 1.8, 0);
    // Direção de aproximação inclinada pelo ângulo de incidência
    const approachDir = new Vector3(Math.cos(rad), Math.sin(rad), 0.18).normalize();
    this.meteorStartPos = this.meteorImpactPos.add(approachDir.scale(dist));
    this.meteor.position.copyFrom(this.meteorStartPos);

    // Atualiza tubo visual de trajetória
    if (this.trajectoryLine) {
      this.trajectoryLine.material.dispose();
      this.trajectoryLine.dispose();
    }
    this.trajectoryLine = MeshBuilder.CreateTube('meteorTraj', {
      path: [this.meteorStartPos, this.meteorImpactPos],
      radius: 0.04,
      tessellation: 8
    }, this.scene);
    const tMat = new StandardMaterial('trajMat', this.scene);
    tMat.emissiveColor = Color3.FromHexString(comp.emissive);
    tMat.alpha = 0.45;
    tMat.disableLighting = true;
    this.trajectoryLine.material = tMat;
    this.trajectoryLine.parent = this.root;
    this.trajectoryLine.isPickable = false;

    this.hooks.setMeteorPanel(true, this.meteorParams, this.computeImpactMetrics());
  }

  launchMeteor() {
    if (this.phase !== 'meteor_setup') return;
    this.phase = 'meteor_flying';
    this.meteorProgress = 0;
    this.hooks.setMeteorPanel(false, this.meteorParams, this.computeImpactMetrics());
    this.hooks.onPulse();
    this.meteorTrail.emitRate = 280;
    this.hooks.onProgress(0, this.totalSteps, 'Meteoro em rota de colisão com a Terra...');
  }

  _resolveImpact() {
    const metrics = this.computeImpactMetrics();
    const { energyMMT, zone, compLabel } = metrics;
    const { diameterKm, angleDeg, velocityKms } = this.meteorParams;

    this.meteor.isVisible = false;
    this.meteorTrail.stop();
    if (this.trajectoryLine) this.trajectoryLine.isVisible = false;

    const specsSummary = `(${diameterKm} km, ${compLabel}, ${angleDeg}°, ${velocityKms} km/s → ${energyMMT.toFixed(1)} milhões de Megatons TNT)`;

    if (zone === 'fraca') {
      // EFEITO 1: Desintegração atmosférica -> Falha evolutiva
      this.engine.spawnBurst(this.meteorImpactPos, '#38bdf8', 110, 6.5);
      this.engine.triggerShake(0.45, 0.35);
      this.phase = 'failed';
      this.hooks.onEraFail(
        'IMPACTO INSUFICIENTE — ERA DOS DINOSSAUROS ETERNA',
        `O meteoro se fragmentou na alta atmosfera ${specsSummary}. Sem a extinção K-Pg, os grandes répteis continuaram dominando a Terra e os mamíferos nunca evoluíram até a consciência humana. Tente aumentar a massa, velocidade ou densidade!`
      );
      return;
    }

    if (zone === 'cataclisma') {
      // EFEITO 3: Esterilização Planetária -> Terra inteira vira magma incandescente!
      this.earthMat.emissiveColor = new Color3(1.0, 0.18, 0.04);
      this.earthMat.diffuseColor = new Color3(0.65, 0.08, 0.02);
      this.impactShock.material.emissiveColor = new Color3(1.0, 0.15, 0.08);
      this.impactShock.material.alpha = 0.95;
      this.engine.spawnBurst(this.meteorImpactPos, '#ef4444', 300, 14.0);
      this.engine.spawnBurst(Vector3.Zero(), '#f97316', 220, 12.0);
      this.engine.triggerShake(2.0, 1.3);
      this.phase = 'failed';
      this.hooks.onEraFail(
        'ESTERILIZAÇÃO PLANETÁRIA TOTAL',
        `Energia cataclísmica extrema ${specsSummary}! O impacto fundiu a crosta terrestre e vaporizou todos os oceanos, extinguindo 100% da vida complexa. Reduza a massa, velocidade ou mude a composição para atingir a janela de Chicxulub (15–250M MT)!`
      );
      return;
    }

    // EFEITO 2: JANELA DE CHICXULUB -> Sucesso histórico! Libera a Fase 2 (Consciência)
    this.impactShock.material.emissiveColor = new Color3(1.0, 0.72, 0.22);
    this.impactShock.material.alpha = 0.9;
    this.engine.spawnBurst(this.meteorImpactPos, '#f59e0b', 220, 10.5);
    this.engine.spawnBurst(this.meteorImpactPos, '#fef08a', 140, 8.0);
    this.engine.triggerShake(1.35, 0.85);
    this.hooks.onBigBangDetonated();

    this.phase = 'consciousness';
    this.lastImpactMMT = energyMMT;
    this._spawnConsciousnessNodes();

    this.hooks.onStability(100, 'Resiliência da Biosfera');
    this.hooks.onProgress(
      1,
      this.totalSteps,
      `IMPACTO DE CHICXULUB (${energyMMT.toFixed(1)}M MT)! O caminho para os mamíferos abriu — desperte agora os 6 Marcos da Consciência!`
    );
  }

  _spawnConsciousnessNodes() {
    this.crownRing = this.engine.createOrbitRing('mind_crown', 5.8, '#fbbf24', this.root, 0.04, 0.3);
    this.crownRing.rotation.x = 0.25;

    const milestones = [
      { name: 'Recuperação Pós-Impacto', color: '#10b981', angle: 0, y: -1.7 },
      { name: 'Radiação dos Mamíferos', color: '#34d399', angle: Math.PI / 3, y: -0.8 },
      { name: 'Primatas & Cérebro Social', color: '#38bdf8', angle: (2 * Math.PI) / 3, y: 0.2 },
      { name: 'Linguagem & Fogo', color: '#a855f7', angle: Math.PI, y: 1.1 },
      { name: 'Ciência & Telescópios', color: '#f5b942', angle: (4 * Math.PI) / 3, y: 1.9 },
      { name: 'Consciência Cósmica (Hoje)', color: '#fef08a', angle: (5 * Math.PI) / 3, y: 2.6 }
    ];

    milestones.forEach((m, idx) => {
      const r = 5.8;
      const pos = new Vector3(Math.cos(m.angle) * r, m.y, Math.sin(m.angle) * r);

      const node = createRelicMesh(this.scene, `mind_node_${idx}`, 0.75);
      const mat = new StandardMaterial(`mindMat_${idx}`, this.scene);
      const col = Color3.FromHexString(m.color);
      mat.emissiveColor = col.scale(0.65);
      mat.diffuseColor = col;
      node.material = mat;
      node.position = pos;
      node.parent = this.root;

      const beam = MeshBuilder.CreateTube(`synapse_${idx}`, {
        path: [Vector3.Zero(), pos],
        radius: 0.045,
        tessellation: 8
      }, this.scene);
      const bMat = new StandardMaterial(`synMat_${idx}`, this.scene);
      bMat.emissiveColor = col;
      bMat.alpha = 0.16;
      bMat.disableLighting = true;
      beam.material = bMat;
      beam.parent = this.root;
      beam.isPickable = false;

      node.metadata = {
        interactive: true,
        type: 'mindNode',
        index: idx,
        awakened: false,
        milestone: m,
        beam,
        basePos: pos.clone(),
        label: `Despertar Marco: ${m.name}`
      };

      this.nodes.push(node);
      this.synapses.push(beam);
    });
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.phase !== 'consciousness') return;
    if (meta.type !== 'mindNode' || meta.awakened) return;

    meta.awakened = true;
    meta.interactive = false;
    this.awakenedCount++;
    this.stability = Math.min(100, this.stability + 10);

    this.engine.spawnBurst(mesh.getAbsolutePosition(), meta.milestone.color, 75, 5.8);
    this.hooks.onInteract(this.awakenedCount, this.totalSteps);

    mesh.material.emissiveColor = Color3.FromHexString(meta.milestone.color).scale(1.4);
    mesh.scaling.setAll(1.3);
    meta.beam.material.alpha = 0.85;
    if (this.crownRing) this.crownRing.material.alpha = 0.3 + (this.awakenedCount / 6) * 0.65;

    if (this.awakenedCount >= 6) {
      this.phase = 'done';
      this.hooks.onProgress(this.totalSteps, this.totalSteps, 'CONSCIÊNCIA DESPERTA! A poeira de estrelas agora contempla 13,8 bilhões de anos de história!');
      this.hooks.onEraComplete(
        'Da janela precisa de Chicxulub à consciência humana: o universo finalmente olha para si mesmo.',
        { stability: this.stability, meteorEnergyMMT: this.lastImpactMMT }
      );
    } else {
      this.hooks.onProgress(
        1 + this.awakenedCount,
        this.totalSteps,
        `${meta.milestone.name} desperto! (${this.awakenedCount}/6)`
      );
    }
  }

  update(dt, elapsed) {
    this.livingEarth.animate(dt);

    if (this.phase === 'meteor_setup') {
      this.meteor.rotation.x += dt * 1.4;
      this.meteor.rotation.y += dt * 1.1;
      return;
    }

    if (this.phase === 'meteor_flying') {
      // Velocidade visual proporcional à velocidade configurada (12–70 km/s)
      const speedFactor = 0.55 + (this.meteorParams.velocityKms / 70) * 1.45;
      this.meteorProgress = Math.min(1, this.meteorProgress + dt * speedFactor);
      this.meteor.position = Vector3.Lerp(this.meteorStartPos, this.meteorImpactPos, this.meteorProgress);
      this.meteor.rotation.x += dt * 5;
      this.meteor.rotation.y += dt * 4;

      if (this.meteorProgress >= 1) {
        this._resolveImpact();
      }
      return;
    }

    if (this.impactShock.material.alpha > 0) {
      this.shockwaveScale += dt * 7.5;
      this.impactShock.scaling.setAll(this.shockwaveScale);
      this.impactShock.material.alpha = Math.max(0, this.impactShock.material.alpha - dt * 0.75);
    }

    if (this.phase === 'consciousness') {
      this.stability = Math.max(0, this.stability - dt * 3.8);
      this.hooks.onStability(this.stability, 'Resiliência da Biosfera');
      if (this.stability <= 0) {
        this.phase = 'failed';
        this.hooks.onEraFail(
          'INVERNO DE IMPACTO PROLONGADO',
          'A biosfera pós-Chicxulub não conseguiu se recuperar a tempo. As linhagens mamíferas pereceram antes de desenvolver inteligência complexa.'
        );
        return;
      }
    }

    if (this.crownRing) this.crownRing.rotation.y += dt * 0.22;

    this.nodes.forEach((node, idx) => {
      const { awakened, basePos } = node.metadata;
      node.position.y = basePos.y + Math.sin(elapsed * 2.0 + idx) * 0.25;
      node.rotation.y += dt * (awakened ? 2.2 : 0.8);
      if (!awakened) node.scaling.setAll(1.0 + Math.sin(elapsed * 4.2 + idx) * 0.1);
    });
  }

  dispose() {
    this.hooks.setMeteorPanel(false, this.meteorParams, this.computeImpactMetrics());
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
