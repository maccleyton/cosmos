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
import { createCelestialMaterial, createAtmosphereShell } from '../core/ProceduralMaterials.js';

/**
 * ERA IV — Primeiras Estrelas e Supernovas (100 Ma -> 1 bi de anos)
 * Vitória: Acender 4 nuvens moleculares e detonar a Supernova antes do colapso gravitacional (~26 s).
 * Perigos: 2 Bolsões de Matéria Escura Instável (vermelhos) — clicar drena 30% de equilíbrio estelar.
 * Falha: Colapso Silencioso em Buraco Negro (nenhum carbono/oxigênio/ferro espalhado!).
 */
export class Era4FirstStars {
  constructor({ engine, scene, root, eraData, hooks }) {
    this.engine = engine;
    this.scene = scene;
    this.root = root;
    this.eraData = eraData;
    this.hooks = hooks;

    this.ignitedStars = 0;
    this.totalSteps = 5;
    this.stability = 100;
    this.supernovaTriggered = false;
    this.ended = false;
    this.shockwaveScale = 0.1;
    this.clouds = [];
    this.hazards = [];
    this.particles = [];
  }

  init() {
    this.engine.setCameraTargetRadius(20, Math.PI / 2.3);

    this.giantStar = MeshBuilder.CreateSphere('pop3_giant', { diameter: 2.9, segments: 36 }, this.scene);
    this.giantMat = createCelestialMaterial(this.scene, 'pop3GiantMat', 'star', '#6366f1');
    this.giantStar.material = this.giantMat;
    this.giantStar.parent = this.root;
    this.giantCorona = createAtmosphereShell(this.scene, 'pop3Corona', 3.45, '#818cf8', this.giantStar, 2.2, 0.85);
    this.giantStar.metadata = {
      interactive: true,
      type: 'supergiant',
      label: 'Supergigante População III (Aguardando 4 Estrelas)'
    };

    this.shockwave = this.engine.createOrbitRing('supernova_shock', 2.0, '#f5b942', this.root, 0.16, 0.0);
    this.shockwave.isPickable = false;

    const cloudSpecs = [
      { name: 'Nuvem Primordial Alpha', pos: new Vector3(-6.2, 1.5, 2.2), color: '#60a5fa' },
      { name: 'Nuvem Primordial Beta', pos: new Vector3(5.8, -1.2, 3.0), color: '#818cf8' },
      { name: 'Nuvem Primordial Gamma', pos: new Vector3(4.5, 2.2, -5.2), color: '#38bdf8' },
      { name: 'Nuvem Primordial Delta', pos: new Vector3(-5.0, -1.8, -4.8), color: '#c084fc' }
    ];

    cloudSpecs.forEach((spec, idx) => {
      const cloud = MeshBuilder.CreateIcoSphere(`cloud_${idx}`, { radius: 1.35, subdivisions: 2 }, this.scene);
      const cMat = new StandardMaterial(`cloudMat_${idx}`, this.scene);
      cMat.emissiveColor = new Color3(0.42, 0.22, 0.65);
      cMat.alpha = 0.06;
      cloud.visibility = 0; // volume de clique; o que se vê é o gás
      cloud.material = cMat;
      cloud.position = spec.pos.clone();
      cloud.parent = this.root;
      cloud.metadata = {
        interactive: true,
        type: 'cloud',
        index: idx,
        ignited: false,
        spec,
        label: `Colapso Gravitacional: ${spec.name}`
      };
      cloud.metadata.puff = createNebulaPuff(this.scene, `molPuff_${idx}`, cloud, {
        radius: 1.25, colors: [spec.color, '#7c3aed', '#1d4ed8'], count: 55, alpha: 0.2
      });
      this.clouds.push(cloud);
    });

    this.hazards.push(
      createHazardMesh(this.scene, this.root, 'dm_0', '⚠ ANOMALIA GRAVITACIONAL — EVITE! (-30% Equilíbrio)', 4.5, 0.5, 0.95, 1.8, 'avoid'),
      createHazardMesh(this.scene, this.root, 'dm_1', '⚠ ANOMALIA GRAVITACIONAL — EVITE! (-30% Equilíbrio)', 6.8, 3.6, -0.82, -1.6, 'avoid')
    );

    const ps = new ParticleSystem('nebulaDust', 600, this.scene);
    ps.particleTexture = this.engine.particleTex;
    ps.emitter = Vector3.Zero();
    ps.createSphereEmitter(10);
    ps.color1 = new Color4(0.6, 0.3, 0.95, 0.45);
    ps.color2 = new Color4(0.25, 0.65, 1.0, 0.45);
    ps.colorDead = new Color4(0.1, 0.1, 0.3, 0);
    ps.minSize = 0.25;
    ps.maxSize = 0.65;
    ps.minLifeTime = 1.6;
    ps.maxLifeTime = 3.2;
    ps.emitRate = 90;
    ps.minEmitPower = 0.1;
    ps.maxEmitPower = 0.45;
    ps.blendMode = ParticleSystem.BLENDMODE_ADD;
    ps.start();
    this.particles.push(ps);

    this.hooks.onStability(100, 'Equilíbrio Hidrostático');
    this.hooks.onProgress(0, this.totalSteps, 'Acenda as 4 Nuvens Moleculares e detone a Supernova antes que a estrela colapse em silêncio!');
  }

  onMeshClick(mesh) {
    const meta = mesh.metadata;
    if (!meta || this.ended) return;

    if (meta.type === 'avoidHazard') {
      this.stability = Math.max(0, this.stability - 30);
      this.engine.spawnBurst(mesh.getAbsolutePosition(), '#ef4444', 75, 6);
      this.engine.triggerShake(0.95, 0.42);
      this.hooks.onHazardHit('Perturbação Gravitacional! −30% de Equilíbrio Hidrostático!');
      this.hooks.onStability(this.stability, 'Equilíbrio Hidrostático');
      if (this.stability <= 0) this._fail();
      return;
    }

    if (meta.type === 'cloud' && !meta.ignited) {
      meta.ignited = true;
      meta.interactive = false;
      this.ignitedStars++;
      this.stability = Math.min(100, this.stability + 10);

      this.engine.spawnBurst(mesh.position, meta.spec.color, 70, 5.5);
      this.hooks.onInteract(this.ignitedStars - 1, this.totalSteps);

      mesh.scaling.setAll(0.68);
      mesh.material.dispose();
      mesh.visibility = 1;
      meta.puff.dispose();
      mesh.material = createCelestialMaterial(this.scene, `ignitedStar_${meta.index}`, 'star', meta.spec.color);

      if (this.ignitedStars === 4) {
        this.giantStar.material.emissiveColor = new Color3(0.55, 0.85, 1.0);
        this.giantStar.metadata.label = 'DETONAR SUPERNOVA (Forjar Carbono, Oxigênio e Ferro!)';
        this.hooks.onProgress(4, this.totalSteps, 'Estrelas acesas! Agora clique na SUPERGIGANTE CENTRAL para detonar a Supernova!');
      } else {
        this.hooks.onProgress(this.ignitedStars, this.totalSteps, `${meta.spec.name} acendeu em fusão estelar! (${this.ignitedStars}/4)`);
      }
      return;
    }

    if (meta.type === 'supergiant') {
      if (this.ignitedStars < 4) {
        this.hooks.onPulse();
        this.hooks.onToast('Acenda primeiro as 4 nuvens moleculares ao redor!');
        return;
      }
      if (!this.supernovaTriggered) {
        this.supernovaTriggered = true;
        this.ended = true;
        meta.interactive = false;
        this.hazards.forEach((h) => { h.isVisible = false; h.metadata.interactive = false; });

        this.engine.triggerShake(1.4, 0.9);
        this.hooks.onBigBangDetonated(); // flash luminoso + boom
        this.engine.spawnBurst(Vector3.Zero(), '#f5b942', 200, 12);
        this.engine.spawnBurst(Vector3.Zero(), '#38bdf8', 150, 10);
        this.engine.spawnBurst(Vector3.Zero(), '#fb7185', 120, 9);

        this.giantStar.scaling.setAll(0.45);
        this.giantStar.material.emissiveColor = new Color3(1, 1, 1);
        this.shockwave.material.alpha = 0.85;

        this.hooks.onProgress(this.totalSteps, this.totalSteps, 'SUPERNOVA! Carbono, Oxigênio, Silício e Ferro semeados na galáxia!');
        this.hooks.onEraComplete('Você acendeu o fim da Idade das Trevas e forjou a poeira de estrelas que dará origem aos planetas e à vida.');
      }
    }
  }

  _fail() {
    if (this.ended) return;
    this.ended = true;
    this.hooks.onEraFail(
      'COLAPSO EM BURACO NEGRO SILENCIOSO',
      'O núcleo estelar perdeu equilíbrio hidrostático e colapsou diretamente em um buraco negro sem explodir em supernova. Os elementos pesados ficaram presos para sempre — nenhum planeta rochoso poderá nascer.'
    );
  }

  update(dt, elapsed) {
    if (!this.ended) {
      this.stability = Math.max(0, this.stability - dt * 3.8);
      this.hooks.onStability(this.stability, 'Equilíbrio Hidrostático');
      if (this.stability <= 0) {
        this._fail();
        return;
      }
    }

    this.clouds.forEach((c, idx) => {
      if (!c.metadata.ignited) {
        c.rotation.y += dt * 0.45;
        c.scaling.setAll(1.0 + Math.sin(elapsed * 2.2 + idx) * 0.08);
      } else {
        c.scaling.setAll(0.62 + Math.sin(elapsed * 5 + idx) * 0.05);
      }
    });

    if (!this.supernovaTriggered) {
      if (this.giantMat && this.giantMat.diffuseTexture) {
        this.giantMat.diffuseTexture.uOffset += dt * 0.03;
      }
      const pulse = this.ignitedStars === 4
        ? 1.15 + Math.sin(elapsed * 9) * 0.12
        : 1.0 + Math.sin(elapsed * 2.5) * 0.04;
      this.giantStar.scaling.setAll(pulse);
    } else {
      this.shockwaveScale = Math.min(7.5, this.shockwaveScale + dt * 4.2);
      this.shockwave.scaling.setAll(this.shockwaveScale);
      this.shockwave.rotation.x += dt * 0.6;
      this.shockwave.rotation.y += dt * 0.8;
    }

    this.hazards.forEach((h, idx) => {
      if (!h.isVisible) return;
      const m = h.metadata;
      const a = m.angle + elapsed * m.speed;
      h.position.set(Math.cos(a) * m.radius, Math.sin(elapsed * 2.1 + idx) * m.yAmp, Math.sin(a) * m.radius);
      h.rotation.x += dt * 3;
      h.rotation.y += dt * 2.4;
    });
  }

  dispose() {
    this.particles.forEach((p) => p.dispose());
    this.particles = [];
  }
}
